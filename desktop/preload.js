const { contextBridge, ipcRenderer } = require("electron");

// Whole data set is loaded once; reads are instant, writes go to the file in the background.
const cache = ipcRenderer.sendSync("store:snapshot") || {};
const copy = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

contextBridge.exposeInMainWorld("hometrackDesktop", {
  get: (key) => copy(cache[key]),
  set: (key, value) => {
    cache[key] = copy(value);
    ipcRenderer.send("store:set", key, copy(value));
  },
  remove: (key) => {
    delete cache[key];
    ipcRenderer.send("store:remove", key);
  },
  clear: () => {
    for (const k of Object.keys(cache)) delete cache[k];
    ipcRenderer.send("store:clear");
  },
});
