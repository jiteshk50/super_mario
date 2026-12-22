const { app, BrowserWindow, ipcMain, net, shell } = require("electron");
const fs = require("fs");
const path = require("path");

// Keep frame pacing smooth across platforms
app.commandLine.appendSwitch("disable-renderer-backgrounding");
if (process.platform === "linux") {
  // PlayMario's 2D canvas hits a slow GPU/XWayland path on Linux hybrid GPUs (~41fps);
  // software 2D canvas keeps it locked at 60fps while preserving GPU compositing.
  app.commandLine.appendSwitch("disable-accelerated-2d-canvas");
} else {
  app.commandLine.appendSwitch("enable-gpu-rasterization");
}

const GITHUB_REPO = "jiteshk50/super_mario";

function compareVersions(a, b) {
  const pa = String(a).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

function pickAssetForPlatform(assets) {
  if (!Array.isArray(assets)) return null;
  if (process.platform === "win32") {
    return assets.find((a) => a.name.toLowerCase().endsWith(".exe")) || null;
  }
  if (process.platform === "darwin") {
    return assets.find((a) => a.name.toLowerCase().endsWith(".dmg")) || null;
  }
  if (process.platform === "linux") {
    return (
      assets.find((a) => a.name.toLowerCase().endsWith(".appimage")) ||
      assets.find((a) => a.name.toLowerCase().endsWith(".deb")) ||
      null
    );
  }
  return null;
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const request = net.request({
      method: "GET",
      url,
      headers: {
        "User-Agent": `SuperMarioDesktop/${app.getVersion()}`,
        Accept: "application/vnd.github+json",
      },
    });
    let body = "";
    request.on("response", (response) => {
      response.on("data", (chunk) => {
        body += chunk.toString();
      });
      response.on("end", () => {
        if (response.statusCode >= 200 && response.statusCode < 300) {
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err);
          }
        } else {
          reject(new Error(`HTTP ${response.statusCode}`));
        }
      });
    });
    request.on("error", reject);
    request.end();
  });
}

function downloadFile(url, destPath, onProgress) {
  return new Promise((resolve, reject) => {
    const request = net.request({
      method: "GET",
      url,
      headers: { "User-Agent": `SuperMarioDesktop/${app.getVersion()}` },
    });
    request.on("response", (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        const redirectUrl = Array.isArray(response.headers.location)
          ? response.headers.location[0]
          : response.headers.location;
        downloadFile(redirectUrl, destPath, onProgress).then(resolve).catch(reject);
        return;
      }
      if (response.statusCode < 200 || response.statusCode >= 300) {
        reject(new Error(`Download failed with HTTP ${response.statusCode}`));
        return;
      }
      const totalBytes = parseInt(response.headers["content-length"] || "0", 10) || 0;
      let receivedBytes = 0;
      const fileStream = fs.createWriteStream(destPath);
      response.on("data", (chunk) => {
        receivedBytes += chunk.length;
        fileStream.write(chunk);
        if (onProgress && totalBytes > 0) {
          onProgress(Math.round((receivedBytes / totalBytes) * 100));
        }
      });
      response.on("end", () => {
        fileStream.end(() => resolve(destPath));
      });
      response.on("error", (err) => {
        fileStream.close();
        reject(err);
      });
    });
    request.on("error", reject);
    request.end();
  });
}

let mainWindow = null;

function createWindow() {
  const win = new BrowserWindow({
    fullscreen: true,
    autoHideMenuBar: true,
    backgroundColor: "#000000",
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  mainWindow = win;
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, "html_pages", "index.html"));

  win.once("ready-to-show", () => {
    win.show();
    win.focus();
  });

  // Keyboard shortcuts for fullscreen toggling
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") {
      return;
    }

    if (input.key === "F11" || (input.alt && input.key === "Enter")) {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    } else if (input.key === "Escape" && win.isFullScreen()) {
      event.preventDefault();
      win.setFullScreen(false);
    }
  });
}

ipcMain.handle("updater:get-version", () => app.getVersion());

ipcMain.handle("updater:check", async () => {
  const currentVersion = app.getVersion();
  const release = await fetchJson(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
  const latestVersion = String(release.tag_name || "").replace(/^v/i, "");
  const updateAvailable = compareVersions(latestVersion, currentVersion) > 0;
  const asset = pickAssetForPlatform(release.assets);
  return {
    updateAvailable,
    currentVersion,
    latestVersion,
    releaseUrl: release.html_url || `https://github.com/${GITHUB_REPO}/releases`,
    assetUrl: asset ? asset.browser_download_url : null,
    assetName: asset ? asset.name : null,
  };
});

ipcMain.handle("updater:download-and-install", async (_event, { assetUrl, assetName }) => {
  if (!assetUrl || !assetName) {
    throw new Error("No installer asset available for this platform.");
  }
  const destPath = path.join(app.getPath("downloads"), path.basename(assetName));
  await downloadFile(assetUrl, destPath, (percent) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("updater:progress", { percent });
    }
  });

  if (process.platform === "linux" && destPath.toLowerCase().endsWith(".appimage")) {
    fs.chmodSync(destPath, 0o755);
  }

  const openError = await shell.openPath(destPath);
  if (openError) {
    throw new Error(openError);
  }
  if (process.platform === "win32") {
    setTimeout(() => app.quit(), 800);
  }
  return { destPath };
});

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
