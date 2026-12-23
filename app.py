import json
import mimetypes
import os
import re
from pathlib import Path

from flask import Flask, Response, send_file, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "html_pages"
ICON_PATH = BASE_DIR / "build" / "icon.png"

# Ensure consistent MIME types for audio and font assets across platforms
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")
mimetypes.add_type("font/ttf", ".ttf")
mimetypes.add_type("application/vnd.ms-fontobject", ".eot")
mimetypes.add_type("application/manifest+json", ".webmanifest")

# Browser-only runtime fixes injected into index.html (leaves desktop/Android files untouched):
# 1. Force CPU-backed 2D canvases so PlayMario's getImageData/putImageData sprite blits
#    avoid expensive GPU<->CPU readback stalls (especially on hybrid-GPU laptops).
# 2. Unlock & resume background music on the first user gesture to satisfy browser
#    autoplay policies (Chrome/Edge/Firefox/Safari block audio.play() until interaction).
# 3. Top-right action buttons: Fullscreen toggle + PWA Install button.
WEB_COMPAT_HEAD = """<meta name="theme-color" content="#000000" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="/pwa-icon.png" />
    <style>
        #web-top-actions {
            position: fixed;
            top: 68px;
            right: 16px;
            z-index: 9500;
            display: flex;
            align-items: center;
            gap: 8px;
            opacity: 0.9;
            transition: opacity 0.15s ease;
        }
        @media (max-height: 480px) {
            #web-top-actions {
                top: 72px;
                right: 12px;
            }
        }
        #web-top-actions:hover {
            opacity: 1;
        }
        #web-top-actions button {
            font-family: 'Press Start', monospace;
            font-size: 9px;
            padding: 6px 9px;
            color: #000000;
            background: #ffcc33;
            border: 2px outset #ffe082;
            border-radius: 5px;
            cursor: pointer;
            box-shadow: 0 3px 10px rgba(0, 0, 0, 0.65);
            user-select: none;
            -webkit-user-select: none;
            white-space: nowrap;
        }
        #web-top-actions button:hover {
            background: #ffd95e;
        }
        #web-top-actions button:active {
            border-style: inset;
        }
        #web-top-actions button.secondary {
            background: rgba(20, 20, 20, 0.88);
            color: #ffffff;
            border-color: #ffcc33;
        }
        #web-top-actions button.secondary:hover {
            background: rgba(45, 45, 45, 0.95);
        }
        #web-top-actions #web-fullscreen-btn {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 30px;
            height: 28px;
            padding: 0;
        }
        #web-top-actions #web-fullscreen-btn svg {
            width: 16px;
            height: 16px;
            display: block;
            pointer-events: none;
        }
        #web-top-actions #web-fullscreen-btn::after {
            content: attr(data-tooltip);
            position: absolute;
            top: calc(100% + 6px);
            right: 0;
            padding: 4px 7px;
            font-family: 'Press Start', monospace;
            font-size: 8px;
            color: #ffffff;
            background: rgba(0, 0, 0, 0.92);
            border: 1px solid #ffcc33;
            border-radius: 4px;
            white-space: nowrap;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.15s ease;
        }
        #web-top-actions #web-fullscreen-btn:hover::after,
        #web-top-actions #web-fullscreen-btn:focus-visible::after {
            opacity: 1;
        }
        #pwa-install-tip {
            position: fixed;
            top: 104px;
            right: 16px;
            z-index: 9500;
            max-width: 280px;
            font-family: 'Press Start', monospace;
            font-size: 9px;
            line-height: 1.6;
            color: #ffffff;
            background: rgba(0, 0, 0, 0.92);
            border: 2px solid #ffcc33;
            border-radius: 5px;
            padding: 8px 10px;
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.7);
        }
    </style>
    <script>
(function () {
    // 1. CPU-backed 2D canvases for smooth 60fps sprite blitting
    var origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, options) {
        if (type === "2d") {
            options = Object.assign({ willReadFrequently: true }, options);
        }
        return origGetContext.call(this, type, options);
    };

    // 2. Swallow autoplay promise rejections safely
    var origPlay = HTMLMediaElement.prototype.play;
    if (origPlay) {
        HTMLMediaElement.prototype.play = function () {
            var res = origPlay.apply(this, arguments);
            if (res && typeof res.catch === "function") {
                res.catch(function () {});
            }
            return res;
        };
    }

    function isInstalledMode() {
        return (
            window.matchMedia("(display-mode: standalone)").matches ||
            window.matchMedia("(display-mode: fullscreen)").matches ||
            window.navigator.standalone === true
        );
    }

    // Unlock audio on the first user gesture
    var events = ["pointerdown", "keydown", "touchstart", "click"];
    function removeAudioListeners() {
        for (var i = 0; i < events.length; i += 1) {
            window.removeEventListener(events[i], unlockAudio, true);
        }
    }
    function unlockAudio() {
        var gs = window.FSM;
        if (!gs || !gs.AudioPlayer) {
            return;
        }
        if (gs.GamesRunner && gs.GamesRunner.getPaused()) {
            return;
        }
        var ap = gs.AudioPlayer;
        if (ap.getMuted()) {
            removeAudioListeners();
            return;
        }
        var theme = ap.getTheme();
        if (!theme) {
            ap.playTheme();
            theme = ap.getTheme();
            if (theme && !theme.paused) {
                removeAudioListeners();
            }
            return;
        }
        if (theme.paused) {
            var p = origPlay ? origPlay.call(theme) : theme.play();
            if (p && typeof p.then === "function") {
                p.then(removeAudioListeners).catch(function () {});
                return;
            }
        }
        if (!theme.paused) {
            removeAudioListeners();
        }
    }
    for (var i = 0; i < events.length; i += 1) {
        window.addEventListener(events[i], unlockAudio, { capture: true, passive: true });
    }

    // 3. Service Worker registration & top-right action buttons (Fullscreen + Install App)
    if ("serviceWorker" in navigator) {
        window.addEventListener("load", function () {
            navigator.serviceWorker.register("/sw.js").catch(function () {});
        });
    }

    var deferredPrompt = null;
    function showTip(message) {
        var existing = document.getElementById("pwa-install-tip");
        if (existing) {
            existing.remove();
        }
        var tip = document.createElement("div");
        tip.id = "pwa-install-tip";
        tip.textContent = message;
        tip.onclick = function () { tip.remove(); };
        document.body.appendChild(tip);
        setTimeout(function () {
            if (tip.parentNode) {
                tip.remove();
            }
        }, 5000);
    }

    function ensureTopActions() {
        var container = document.getElementById("web-top-actions");
        if (!container) {
            container = document.createElement("div");
            container.id = "web-top-actions";
            document.body.appendChild(container);
        }

        // Fullscreen toggle button
        var fsSupported = Boolean(
            document.documentElement.requestFullscreen ||
            document.documentElement.webkitRequestFullscreen ||
            document.documentElement.msRequestFullscreen
        );
        if (fsSupported && !document.getElementById("web-fullscreen-btn")) {
            var fsBtn = document.createElement("button");
            fsBtn.id = "web-fullscreen-btn";
            fsBtn.type = "button";
            fsBtn.className = "secondary";

            var ENTER_FS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
            var EXIT_FS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';

            function updateFsLabel() {
                var isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
                var label = isFs ? "Exit fullscreen" : "Fullscreen";
                fsBtn.innerHTML = isFs ? EXIT_FS_ICON : ENTER_FS_ICON;
                fsBtn.title = label;
                fsBtn.setAttribute("aria-label", label);
                fsBtn.setAttribute("data-tooltip", label);
            }

            fsBtn.addEventListener("click", function (ev) {
                ev.stopPropagation();
                var isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
                if (isFs) {
                    var exitFn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
                    if (exitFn) {
                        var ex = exitFn.call(document);
                        if (ex && typeof ex.catch === "function") {
                            ex.catch(function () {});
                        }
                    }
                } else {
                    var el = document.documentElement;
                    var reqFn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
                    if (reqFn) {
                        var rq = reqFn.call(el);
                        if (rq && typeof rq.then === "function") {
                            rq.then(function () {
                                if (screen.orientation && screen.orientation.lock) {
                                    screen.orientation.lock("landscape").catch(function () {});
                                }
                            }).catch(function () {});
                        } else if (rq && typeof rq.catch === "function") {
                            rq.catch(function () {});
                        }
                    }
                }
                fsBtn.blur();
            });

            document.addEventListener("fullscreenchange", updateFsLabel);
            document.addEventListener("webkitfullscreenchange", updateFsLabel);
            updateFsLabel();
            container.appendChild(fsBtn);
        }

        // PWA Install button (hidden when already installed)
        if (!isInstalledMode() && !document.getElementById("pwa-install-btn")) {
            var btn = document.createElement("button");
            btn.id = "pwa-install-btn";
            btn.type = "button";
            btn.textContent = "Install App";
            btn.title = "Install Super Mario Bros as an app";
            btn.addEventListener("click", async function (ev) {
                ev.stopPropagation();
                if (deferredPrompt) {
                    btn.disabled = true;
                    try {
                        deferredPrompt.prompt();
                        var choice = await deferredPrompt.userChoice;
                        if (choice && choice.outcome === "accepted") {
                            btn.remove();
                        }
                    } finally {
                        deferredPrompt = null;
                        btn.disabled = false;
                    }
                    return;
                }
                var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
                showTip(
                    isIOS
                        ? "Tap Share, then 'Add to Home Screen' to install."
                        : "Open your browser menu and choose 'Install app' or 'Add to Home Screen'."
                );
            });
            container.appendChild(btn);
        }
    }

    window.addEventListener("beforeinstallprompt", function (ev) {
        ev.preventDefault();
        deferredPrompt = ev;
        ensureTopActions();
    });

    window.addEventListener("appinstalled", function () {
        deferredPrompt = null;
        var btn = document.getElementById("pwa-install-btn");
        if (btn) {
            btn.remove();
        }
        var tip = document.getElementById("pwa-install-tip");
        if (tip) {
            tip.remove();
        }
    });

    document.addEventListener("DOMContentLoaded", ensureTopActions);
})();
</script>"""

SERVICE_WORKER_JS = """const CACHE_NAME = "supermario-web-v4";
const PRECACHE_URLS = ["/", "/manifest.webmanifest", "/pwa-icon.png", "/assets/atharv-morutplab.png", "/Fonts/pressstart2p-webfont.woff", ...__GAME_FILES__];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );

});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("supermario-web-") && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin || event.request.headers.has("range")) {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
"""

app = Flask(__name__, static_folder=None)


@app.route("/health")
def health():
    return {"status": "ok"}


@app.route("/manifest.webmanifest")
def manifest():
    data = {
        "name": "Super Mario Bros",
        "short_name": "Super Mario",
        "description": "Play Super Mario Bros offline in fullscreen.",
        "start_url": "/",
        "scope": "/",
        "display": "fullscreen",
        "orientation": "landscape",
        "background_color": "#000000",
        "theme_color": "#000000",
        "icons": [
            {
                "src": "/pwa-icon.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "any maskable",
            }
        ],
    }
    response = Response(json.dumps(data, indent=2), mimetype="application/manifest+json")
    response.headers["Cache-Control"] = "no-cache"
    return response


@app.route("/sw.js")
def service_worker():
    html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
    scripts = re.findall(r'<script src="([^"]+)"', html)
    scripts.extend(re.findall(r'<link href="([^"]+)" rel="stylesheet"', html))
    files = ["/" + src for src in scripts]
    worker = SERVICE_WORKER_JS.replace("__GAME_FILES__", json.dumps(files))
    response = Response(worker, mimetype="application/javascript")
    response.headers["Cache-Control"] = "no-cache"
    response.headers["Service-Worker-Allowed"] = "/"
    return response


@app.route("/pwa-icon.png")
def pwa_icon():
    return send_file(ICON_PATH, mimetype="image/png", max_age=86400)


@app.route("/")
def index():
    html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
    if "<head>" in html:
        html = html.replace("<head>", "<head>\n    " + WEB_COMPAT_HEAD, 1)
    response = Response(html, mimetype="text/html; charset=utf-8")
    response.headers["Cache-Control"] = "no-cache"
    return response


@app.route("/<path:filename>")
def static_files(filename: str):
    if filename.endswith((".js", ".css", ".html")):
        response = send_from_directory(WEB_DIR, filename, max_age=0)
        response.headers["Cache-Control"] = "no-cache"
        return response
    return send_from_directory(WEB_DIR, filename, max_age=3600)


if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    app.run(host=host, port=port, debug=debug, threaded=True)
