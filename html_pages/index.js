var time = Date.now();

document.onreadystatechange = function (event) {
    if (event.target.readyState !== "complete") {
        return;
    }

    var UserWrapper = new UserWrappr.UserWrappr(PlayMarioJas.PlayMarioJas.prototype.proliferate(
        {
            "GameStartrConstructor": PlayMarioJas.PlayMarioJas
        }, PlayMarioJas.PlayMarioJas.settings.ui, true));

    console.log("PlayMario took " + (Date.now() - time) + " milliseconds to start.");
    UserWrapper.GameStarter.UsageHelper.displayHelpMenu();

    // Upgrade GamesRunner to a VSync-aligned requestAnimationFrame loop with fixed-timestep accumulator
    // so frame pacing is smooth on 60Hz, 120Hz, and 144Hz+ displays.
    function enableSmoothLoop(gameStarter) {
        var runner = gameStarter.GamesRunner;
        var rafId = null;
        var lastTime = 0;
        var accumulator = 0;

        function tick(now) {
            if (runner.getPaused()) {
                rafId = null;
                return;
            }

            var step = runner.intervalReal || (1000 / 60);
            // Only throttle on high-refresh-rate (>60Hz) displays; never skip normal 60Hz VSync frames
            if (step > 18 ? (now - lastTime >= step - 2.5) : (now - lastTime >= 11)) {
                lastTime = now;
                runner.runAllGames();
                if (runner.FPSAnalyzer) {
                    runner.FPSAnalyzer.measure();
                }
            }

            if (!runner.getPaused()) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                rafId = null;
            }
        }

        runner.upkeep = function () {
            if (this.paused) {
                return;
            }
            if (this.upkeepNext) {
                this.upkeepCanceller(this.upkeepNext);
                this.upkeepNext = null;
            }
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
            }
            lastTime = performance.now();
            accumulator = 0;
            this.runAllGames();
            if (this.FPSAnalyzer) {
                this.FPSAnalyzer.measure();
            }
            rafId = window.requestAnimationFrame(tick);
        };

        var originalPause = runner.pause.bind(runner);
        runner.pause = function () {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
            originalPause();
        };

        // Restart the active loop with the VSync-aligned upkeep
        if (!runner.getPaused()) {
            runner.upkeep();
        }
    }

    enableSmoothLoop(UserWrapper.GameStarter);

    // 5-second animated intro splash screen
    (function runIntroSplash() {
        var splash = document.getElementById("intro-splash");
        var textEl = document.getElementById("intro-animated-text");
        var gs = UserWrapper.GameStarter;
        if (!splash) {
            return;
        }

        // Freeze game loop silently during the 5-second intro without triggering pause SFX
        if (gs && gs.GamesRunner) {
            gs.GamesRunner.paused = true;
            if (gs.GamesRunner.upkeepNext) {
                gs.GamesRunner.upkeepCanceller(gs.GamesRunner.upkeepNext);
                gs.GamesRunner.upkeepNext = null;
            }
        }

        if (textEl) {
            var message = "MADE WITH LOVE FOR ATHARV & MORUTPLAB";
            var colors = ["#e52521", "#049cd8", "#fbd000", "#43b047"];
            var colorIndex = 0;
            var charDelayIndex = 0;
            var words = message.split(" ");
            for (var w = 0; w < words.length; w += 1) {
                var wordSpan = document.createElement("span");
                wordSpan.className = "intro-word";
                var word = words[w];
                for (var i = 0; i < word.length; i += 1) {
                    var span = document.createElement("span");
                    span.className = "intro-char";
                    span.textContent = word[i];
                    span.style.color = colors[colorIndex % colors.length];
                    span.style.animationDelay = (0.45 + charDelayIndex * 0.045) + "s";
                    colorIndex += 1;
                    charDelayIndex += 1;
                    wordSpan.appendChild(span);
                }
                charDelayIndex += 1;
                textEl.appendChild(wordSpan);
            }
        }

        // Populate colorful in-game top-right dedication text
        var topDedication = document.getElementById("top-dedication");
        if (topDedication && !topDedication.hasChildNodes()) {
            var topMsg = "MADE WITH LOVE FOR ATHARV & MORUTPLAB";
            var topColors = ["#e52521", "#049cd8", "#fbd000", "#43b047"];
            var topColorIdx = 0;
            for (var j = 0; j < topMsg.length; j += 1) {
                var ch2 = topMsg[j];
                var s2 = document.createElement("span");
                if (ch2 === " ") {
                    s2.innerHTML = "&nbsp;";
                } else {
                    s2.textContent = ch2;
                    s2.style.color = topColors[topColorIdx % topColors.length];
                    topColorIdx += 1;
                }
                topDedication.appendChild(s2);
            }
        }

        var finished = false;
        function finishSplash() {
            if (finished) {
                return;
            }
            finished = true;
            splash.classList.add("fade-out");
            setTimeout(function () {
                if (splash.parentNode) {
                    splash.parentNode.removeChild(splash);
                }
                if (gs && gs.GamesRunner && gs.GamesRunner.getPaused()) {
                    gs.GamesRunner.play();
                }
                if (gs && gs.AudioPlayer && (!gs.AudioPlayer.getTheme() || gs.AudioPlayer.getTheme().paused)) {
                    gs.AudioPlayer.playTheme();
                }
            }, 600);
        }

        setTimeout(finishSplash, 5000);
    })();

    function fitGameToViewport() {
        var gs = UserWrapper.GameStarter;
        if (!gs || !gs.ItemsHolder) {
            return;
        }
        var hud = gs.ItemsHolder.getContainer();
        if (hud) {
            hud.style.width = "100%";
        }
    }

    fitGameToViewport();
    window.addEventListener("resize", fitGameToViewport);

    // Auto-enable on-screen touch controls on mobile/tablet devices (not desktop touchscreens)
    if (/android|iphone|ipad|ipod/i.test(navigator.userAgent) && UserWrapper.GameStarter.TouchPasser) {
        setTimeout(function () {
            UserWrapper.GameStarter.TouchPasser.enable();
        }, 0);
    }

    // Only poll the Xbox/gamepad controller while paused so Start can unpause
    var pausedRafId = null;
    function pollGamepadWhilePaused() {
        var gs = UserWrapper.GameStarter;
        if (!gs || !gs.GamesRunner || !gs.GamesRunner.getPaused()) {
            pausedRafId = null;
            return;
        }
        if (gs.DeviceLayer) {
            gs.DeviceLayer.checkNavigatorGamepads();
            gs.DeviceLayer.activateAllGamepadTriggers();
        }
        pausedRafId = window.requestAnimationFrame(pollGamepadWhilePaused);
    }

    var origRunnerPause = UserWrapper.GameStarter.GamesRunner.pause;
    UserWrapper.GameStarter.GamesRunner.pause = function () {
        origRunnerPause.call(this);
        if (pausedRafId === null) {
            pausedRafId = window.requestAnimationFrame(pollGamepadWhilePaused);
        }
    };

    // Release tracker & in-app updater (Electron + Android)
    var APP_VERSION = "1.0.3";
    var REPO_API_URL = "https://api.github.com/repos/jiteshk50/super_mario/releases/latest";

    function compareSemver(a, b) {
        var pa = String(a).replace(/^v/i, "").split(".").map(function (n) { return parseInt(n, 10) || 0; });
        var pb = String(b).replace(/^v/i, "").split(".").map(function (n) { return parseInt(n, 10) || 0; });
        for (var i = 0; i < Math.max(pa.length, pb.length); i += 1) {
            var na = pa[i] || 0;
            var nb = pb[i] || 0;
            if (na > nb) return 1;
            if (na < nb) return -1;
        }
        return 0;
    }

    function showUpdateBanner(message, buttons) {
        var existing = document.getElementById("update-banner");
        if (existing) {
            existing.remove();
        }
        var banner = document.createElement("div");
        banner.id = "update-banner";
        var msgEl = document.createElement("div");
        msgEl.textContent = message;
        banner.appendChild(msgEl);

        if (buttons && buttons.length) {
            var actions = document.createElement("div");
            actions.className = "update-actions";
            buttons.forEach(function (btnInfo) {
                var btn = document.createElement("button");
                btn.textContent = btnInfo.label;
                if (btnInfo.secondary) {
                    btn.className = "secondary";
                }
                btn.onclick = function () {
                    btnInfo.onClick(banner, msgEl, btn);
                };
                actions.appendChild(btn);
            });
            banner.appendChild(actions);
        }
        document.body.appendChild(banner);
        return banner;
    }

    async function fetchReleaseInfo() {
        if (window.desktopUpdater) {
            return window.desktopUpdater.checkForUpdates();
        }
        var res = await fetch(REPO_API_URL, { headers: { Accept: "application/vnd.github+json" } });
        if (!res.ok) {
            throw new Error("HTTP " + res.status);
        }
        var release = await res.json();
        var latestVersion = String(release.tag_name || "").replace(/^v/i, "");
        var isAndroid = /android/i.test(navigator.userAgent);
        var assets = Array.isArray(release.assets) ? release.assets : [];
        var asset = isAndroid
            ? assets.find(function (a) { return a.name.toLowerCase().endsWith(".apk"); })
            : null;
        return {
            updateAvailable: compareSemver(latestVersion, APP_VERSION) > 0,
            currentVersion: APP_VERSION,
            latestVersion: latestVersion,
            releaseUrl: release.html_url || "https://github.com/jiteshk50/super_mario/releases",
            assetUrl: asset ? asset.browser_download_url : null,
            assetName: asset ? asset.name : null
        };
    }

    window.checkMarioUpdates = async function (manual) {
        if (manual) {
            showUpdateBanner("Checking for updates...", []);
        }
        try {
            var info = await fetchReleaseInfo();
            if (!info.updateAvailable) {
                if (manual) {
                    var b = showUpdateBanner("Up to date (v" + info.currentVersion + ")", [
                        { label: "OK", secondary: true, onClick: function (el) { el.remove(); } }
                    ]);
                    setTimeout(function () { if (b.parentNode) b.remove(); }, 3500);
                }
                return;
            }

            showUpdateBanner(
                "Update v" + info.latestVersion + " available (current v" + info.currentVersion + ")",
                [
                    {
                        label: "Install",
                        onClick: async function (banner, msgEl, btn) {
                            if (window.desktopUpdater && info.assetUrl) {
                                btn.disabled = true;
                                btn.textContent = "Downloading...";
                                var off = window.desktopUpdater.onProgress(function (p) {
                                    msgEl.textContent = "Downloading v" + info.latestVersion + ": " + p.percent + "%";
                                });
                                try {
                                    await window.desktopUpdater.downloadAndInstall(info.assetUrl, info.assetName);
                                    msgEl.textContent = "Installer launched!";
                                } catch (err) {
                                    msgEl.textContent = "Update failed: " + err.message;
                                    btn.disabled = false;
                                    btn.textContent = "Retry";
                                } finally {
                                    off();
                                }
                            } else {
                                window.open(info.assetUrl || info.releaseUrl, "_blank");
                                banner.remove();
                            }
                        }
                    },
                    {
                        label: "Later",
                        secondary: true,
                        onClick: function (banner) { banner.remove(); }
                    }
                ]
            );
        } catch (err) {
            if (manual) {
                showUpdateBanner("Could not check updates (offline?)", [
                    { label: "OK", secondary: true, onClick: function (el) { el.remove(); } }
                ]);
            }
        }
    };

    // Silent background check 2s after launch (never blocks offline play)
    setTimeout(function () { window.checkMarioUpdates(false); }, 2000);
};
