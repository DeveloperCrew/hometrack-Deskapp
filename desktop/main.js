const { app, BrowserWindow, Menu, ipcMain, shell } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");

// Same data folder on every launch, however the app was started.
app.setPath("userData", path.join(app.getPath("appData"), "Hometrack Billing"));

const DATA_FILE = path.join(app.getPath("userData"), "data.json");
const BACKUP_DIR = path.join(app.getPath("userData"), "backups");
const serverDir = app.isPackaged ? path.join(process.resourcesPath, "server") : path.join(__dirname, "server");

let data = {};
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

function startServer(port) {
  server = spawn(process.execPath, [path.join(serverDir, "server.js")], {
    cwd: serverDir,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", PORT: String(port), HOSTNAME: "127.0.0.1" },
    stdio: "ignore",
    windowsHide: true,
  });
}

function waitForServer(url, tries = 0) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => { res.resume(); resolve(); }).on("error", () => {
      if (tries > 150) return reject(new Error("The app server did not start."));
      setTimeout(() => waitForServer(url, tries + 1).then(resolve, reject), 200);
    });
  });
}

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
  const win = new BrowserWindow({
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
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(origin)) return { action: "allow" };
    shell.openExternal(url);
    return { action: "deny" };
  });
  win.loadURL(origin);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(async () => {
    data = loadData();
    dailyBackup();
    const port = await freePort();
    origin = `http://127.0.0.1:${port}`;
    startServer(port);
    buildMenu();
    await waitForServer(origin);
    createWindow();
    app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  }).catch(() => app.quit());

  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => { if (saveTimer) saveNow(); });
  app.on("quit", () => { if (server) server.kill(); });
}
