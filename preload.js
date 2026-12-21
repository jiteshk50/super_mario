const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopUpdater", {
  getVersion: () => ipcRenderer.invoke("updater:get-version"),
  checkForUpdates: () => ipcRenderer.invoke("updater:check"),
  downloadAndInstall: (assetUrl, assetName) =>
    ipcRenderer.invoke("updater:download-and-install", { assetUrl, assetName }),
  onProgress: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on("updater:progress", listener);
    return () => ipcRenderer.removeListener("updater:progress", listener);
  },
});
