const { app, BrowserWindow, Menu, ipcMain, shell, dialog } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");

// Same data folder on every launch, however the app was started.
app.setPath("userData", path.join(app.getPath("appData"), "Hometrack Billing"));

const LOG_FILE = path.join(app.getPath("userData"), "app.log");
const DATA_FILE = path.join(app.getPath("userData"), "data.json");
const BACKUP_DIR = path.join(app.getPath("userData"), "backups");
const serverDir = app.isPackaged ? path.join(process.resourcesPath, "server") : path.join(__dirname, "server");

function log(msg) {
  try {
    fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
    fs.appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${msg}\n`);
  } catch { /* logging must never crash the app */ }
}

let data = {};
let win = null;
let serverOutput = "";
let serverExit = null;
let saveTimer = null;
let server = null;
let origin = "";

/* ---------- local data store (one JSON file, written atomically) ---------- */

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function loadData() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) return {};
  try {
    return readJson(DATA_FILE);
  } catch {
    // Damaged file: keep it for inspection and fall back to the newest backup.
    fs.renameSync(DATA_FILE, DATA_FILE + `.damaged-${Date.now()}`);
    const backups = fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith(".json")).sort().reverse();
    for (const b of backups) {
      try {
        return readJson(path.join(BACKUP_DIR, b));
      } catch { /* try the next one */ }
    }
    return {};
  }
}

function dailyBackup() {
  if (!fs.existsSync(DATA_FILE)) return;
  const day = new Date().toISOString().slice(0, 10);
  const target = path.join(BACKUP_DIR, `data-${day}.json`);
  if (!fs.existsSync(target)) fs.copyFileSync(DATA_FILE, target);
  const all = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith("data-")).sort();
  for (const old of all.slice(0, Math.max(0, all.length - 30))) fs.rmSync(path.join(BACKUP_DIR, old), { force: true });
}

function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, DATA_FILE);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 150);
}

ipcMain.on("store:snapshot", (e) => { e.returnValue = data; });
ipcMain.on("store:set", (_e, key, value) => { data[key] = value; scheduleSave(); });
ipcMain.on("store:remove", (_e, key) => { delete data[key]; scheduleSave(); });
ipcMain.on("store:clear", () => { data = {}; scheduleSave(); });

/* ---------- the bundled Next.js server ---------- */

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

function preflight() {
  const need = ["server.js", path.join(".next", "server"), path.join(".next", "static"), path.join("node_modules", "next")];
  return need.filter((n) => !fs.existsSync(path.join(serverDir, n)));
}

function startServer(port) {
  log(`starting server: ${process.execPath} ${path.join(serverDir, "server.js")} on port ${port}`);
  server = spawn(process.execPath, [path.join(serverDir, "server.js")], {
    cwd: serverDir,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", PORT: String(port), HOSTNAME: "127.0.0.1" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  const collect = (chunk) => {
    const text = chunk.toString();
    serverOutput = (serverOutput + text).slice(-4000);
    log("server: " + text.trim());
  };
  server.stdout.on("data", collect);
  server.stderr.on("data", collect);
  server.on("error", (e) => { serverExit = `could not start (${e.message})`; log("server " + serverExit); });
  server.on("exit", (code, signal) => { serverExit = `exited (code ${code}, signal ${signal})`; log("server " + serverExit); });
}

function waitForServer(url) {
  const deadline = Date.now() + 90000;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      if (serverExit) return reject(new Error("The app server stopped: " + serverExit));
      if (Date.now() > deadline) return reject(new Error("The app server did not respond within 90 seconds."));
      const req = http.get(url, (res) => { res.resume(); resolve(); });
      req.on("error", () => setTimeout(attempt, 250));
      req.setTimeout(2000, () => req.destroy());
    };
    attempt();
  });
}

const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const page = (body) =>
  "data:text/html;charset=utf-8," +
  encodeURIComponent(`<!doctype html><meta charset="utf-8"><body style="font-family:system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#fff;color:#0f172a"><div style="max-width:720px;padding:32px">${body}</div>`);

const loadingPage = () => page("<h2>Hometrack Billing</h2><p>Starting up&hellip;</p>");
const errorPage = (err, missing) =>
  page(`<h2>Hometrack Billing could not start</h2>
    <p>${esc(err.message)}</p>
    ${missing.length ? `<p>Missing files: <code>${esc(missing.join(", "))}</code></p>` : ""}
    ${serverOutput ? `<pre style="white-space:pre-wrap;background:#f1f5f9;padding:12px;border-radius:8px;font-size:12px">${esc(serverOutput)}</pre>` : ""}
    <p>Details were saved to:<br><code>${esc(LOG_FILE)}</code></p>
    <p>Send this screen or that file to support. <b>File &rarr; Open data folder</b> opens the folder.</p>`);

/* ---------- window and menu ---------- */

function buildMenu() {
  const mac = process.platform === "darwin";
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: "appMenu" }] : []),
    {
      label: "File",
      submenu: [
        { label: "Open data folder", click: () => shell.openPath(app.getPath("userData")) },
        { type: "separator" },
        { role: mac ? "close" : "quit" },
      ],
    },
    { role: "editMenu" },
    { role: "viewMenu" },
    { role: "windowMenu" },
  ]));
}

function createWindow() {
  const w = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 650,
    title: "Hometrack Billing",
    backgroundColor: "#ffffff",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (origin && url.startsWith(origin)) return { action: "allow" };
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  w.webContents.on("did-fail-load", (_e, code, desc, url) => {
    if (code === -3 || !origin || !url.startsWith(origin)) return; // -3 = navigation cancelled
    log(`page failed to load: ${desc} (${code})`);
    w.loadURL(errorPage(new Error(`The page failed to load: ${desc}`), []));
  });
  return w;
}

async function boot() {
  win = createWindow();
  win.loadURL(loadingPage());
  let missing = [];
  try {
    missing = preflight();
    if (missing.length) throw new Error("The installation is incomplete.");
    const port = await freePort();
    origin = `http://127.0.0.1:${port}`;
    startServer(port);
    await waitForServer(origin);
    await win.loadURL(origin);
    log("app loaded");
  } catch (err) {
    log("startup failed: " + (err && err.stack ? err.stack : err));
    if (win && !win.isDestroyed()) win.loadURL(errorPage(err, missing));
  }
}

process.on("uncaughtException", (err) => {
  log("uncaught: " + (err && err.stack ? err.stack : err));
  dialog.showErrorBox("Hometrack Billing", String(err && err.message ? err.message : err));
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > 1_000_000) fs.renameSync(LOG_FILE, LOG_FILE + ".old");
    } catch { /* ignore */ }
    log(`--- start v${app.getVersion()} ${process.platform} ${process.arch} packaged=${app.isPackaged} ---`);
    data = loadData();
    dailyBackup();
    buildMenu();
    await boot();
    app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) boot(); });
  }).catch((err) => {
    log("fatal: " + (err && err.stack ? err.stack : err));
    dialog.showErrorBox("Hometrack Billing could not start", String(err && err.message ? err.message : err));
    app.quit();
  });

  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => { if (saveTimer) saveNow(); });
  app.on("quit", () => { if (server) server.kill(); });
}
