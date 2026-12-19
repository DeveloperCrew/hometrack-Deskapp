// Copies the built Next.js site (from ../.next/standalone) into ./server so Electron can run and package it.
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const standalone = path.join(root, ".next", "standalone");
const out = path.join(__dirname, "server");

if (!fs.existsSync(path.join(standalone, "server.js"))) {
  console.error("Missing ../.next/standalone/server.js. Run `npm run build` in the repo root first.");
  process.exit(1);
}
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(standalone, out, { recursive: true });
fs.cpSync(path.join(root, ".next", "static"), path.join(out, ".next", "static"), { recursive: true });
fs.cpSync(path.join(root, "public"), path.join(out, "public"), { recursive: true });
console.log("Desktop server files ready.");
