var time = Date.now();

document.onreadystatechange = function (event) {
    if (event.target.readyState !== "complete") {
        return;
    }

    // Resizes on-screen touch controls via real layout dimensions so TouchPassr hitboxes and joystick angles stay exact.
    var currentTouchSize = "100%";
    var UserWrapper = null;
    var androidApp = window.Capacitor && typeof window.Capacitor.getPlatform === "function" &&
        window.Capacitor.getPlatform() === "android";
    if (androidApp) {
        // Animated sprites replace every pixel. Reuse a CPU buffer instead of
        // synchronously reading the previous frame back from the canvas.
        var originalRefill = PixelDrawr.PixelDrawr.prototype.refillThingCanvasSingle;
        var spriteBuffers = new WeakMap();
        PixelDrawr.PixelDrawr.prototype.refillThingCanvasSingle = function (thing) {
            var canvas = thing.canvas;
            if (!canvas || !canvas.width || !canvas.height ||
                thing.width < 1 || thing.height < 1 ||
                thing.sprite.length !== canvas.width * canvas.height * 4) {
                return originalRefill.call(this, thing);
            }
            var pixels = spriteBuffers.get(canvas);
            if (!pixels || pixels.width !== canvas.width || pixels.height !== canvas.height) {
                pixels = thing.context.createImageData(canvas.width, canvas.height);
                spriteBuffers.set(canvas, pixels);
            }
            pixels.data.set(thing.sprite);
            thing.context.putImageData(pixels, 0, 0);
        };
        // Pausing or changing maps can interrupt a pending sound in WebView.
        var playAudio = HTMLAudioElement.prototype.play;
        HTMLAudioElement.prototype.play = function () {
            var pending = playAudio.call(this);
            if (pending) pending.catch(function (error) {
                if (error.name !== "AbortError") console.warn("Audio playback failed", error);
            });
            return pending;
        };
    }
    var isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.maxTouchPoints > 1 && matchMedia("(pointer: coarse)").matches);
    var pausedByPortrait = false;
    if (document.getElementById("web-top-actions") || /^https?:$/.test(location.protocol)) document.documentElement.classList.add("web-game");

    function portraitBlocked() {
        return isMobile && !window.Capacitor && window.innerHeight > window.innerWidth;
    }

    function resumeWhenReady() {
        var gs = UserWrapper.GameStarter;
        if (document.querySelector("#intro-splash, #continue-modal")) return;
        if (portraitBlocked() || document.hidden) {
            pausedByPortrait = true;
            return;
        }
        pausedByPortrait = false;
        if (gs.GamesRunner.getPaused()) gs.GamesRunner.play();
        if (!gs.AudioPlayer.getTheme() || gs.AudioPlayer.getTheme().paused) gs.AudioPlayer.playTheme();
    }

    window.gameHaptics = true;
    function pulse(duration) {
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        if (window.gameHaptics && typeof navigator.vibrate === "function") {
            try { navigator.vibrate(duration); } catch (_) { /* Browser policy may block vibration. */ }
        }
    }

    function styleTouchControl(control, name) {
        var el = control.getElementInner();
        if (el.dataset.pad) return;
        el.dataset.pad = name;
        var stick = name === "Joystick";
        if (stick) {
            // Track the finger on the stick even when sprint was pressed first.
            var coordinates = control.getEventCoordinates;
            control.getEventCoordinates = function (event) {
                if (event.targetTouches && event.targetTouches.length) {
                    var finger = event.targetTouches[0];
                    return [finger.pageX, finger.pageY];
                }
                return coordinates.call(this, event);
            };
        }
        el.addEventListener("touchstart", function (event) {
            if (event.cancelable) event.preventDefault();
            if (stick) control.triggerDragger(event);
            pulse(stick ? 8 : 14);
        }, { passive: false });
        el.addEventListener("touchcancel", function (event) {
            if (stick) control.positionDraggerDisable();
            else control.onEvent("deactivated", event);
        });
        el.addEventListener("pointerdown", function (event) {
            el.setPointerCapture(event.pointerId);
            el.classList.add("pressed");
        });
        el.addEventListener("lostpointercapture", function () {
            el.classList.remove("pressed");
        });
    }

    function applyTouchControlsSize(label) {
        var percent = parseFloat(String(label).replace("%", ""));
        if (!isFinite(percent) || percent <= 0) {
            percent = 100;
        }
        currentTouchSize = Math.round(percent) + "%";
        var s = percent / 100 * Math.min(1, document.getElementById("game").clientHeight / 410, window.innerWidth / 760);

        if (!UserWrapper || !UserWrapper.GameStarter || !UserWrapper.GameStarter.TouchPasser) {
            return;
        }
        var controls = UserWrapper.GameStarter.TouchPasser.getControls();
        if (!controls) {
            return;
        }

        ["Joystick", "A", "B"].forEach(function (name) {
            if (controls[name]) styleTouchControl(controls[name], name);
        });

        // Left joystick (keep 1.2cm inward offset so Android left-edge back swipe isn't triggered)
        if (controls.Joystick) {
            var joySize = 4.3 * s;
            var joyEl = controls.Joystick.getElementInner();
            joyEl.style.width = joySize.toFixed(3) + "cm";
            joyEl.style.height = joySize.toFixed(3) + "cm";
            joyEl.style.marginLeft = "1.2cm";
            joyEl.style.marginTop = (-(0.3 + joySize)).toFixed(3) + "cm";

            var dragPos = (0.22 * joySize).toFixed(3) + "cm";
            var dragLine = joyEl.querySelector(".control-joystick-drag-line");
            if (dragLine) {
                dragLine.style.top = dragPos;
                dragLine.style.left = dragPos;
                dragLine.style.width = (0.14 * joySize).toFixed(3) + "cm";
            }
            var ticks = joyEl.querySelectorAll(".control-joystick-tick");
            for (var t = 0; t < ticks.length; t += 1) {
                ticks[t].style.width = (0.34 * s).toFixed(3) + "cm";
            }
        }

        // A & B buttons (keep consistent clearance from right/bottom edges)
        var btnSize = 1.75 * s;

        var edgeRight = 0.55;
        var edgeBottom = 0.35;
        var fontSize = Math.round(26 * s) + "px";

        if (controls.A) {
            var aEl = controls.A.getElementInner();
            aEl.style.width = btnSize.toFixed(3) + "cm";
            aEl.style.height = btnSize.toFixed(3) + "cm";
            aEl.style.fontSize = fontSize;
            aEl.style.marginLeft = (-(edgeRight + btnSize)).toFixed(3) + "cm";
            aEl.style.marginTop = (-(edgeBottom + btnSize + btnSize * 0.9)).toFixed(3) + "cm";
        }
        if (controls.B) {
            var bEl = controls.B.getElementInner();
            bEl.style.width = btnSize.toFixed(3) + "cm";
            bEl.style.height = btnSize.toFixed(3) + "cm";
            bEl.style.fontSize = fontSize;
            bEl.style.marginLeft = (-(edgeRight + btnSize + btnSize * 0.95)).toFixed(3) + "cm";
            bEl.style.marginTop = (-(edgeBottom + btnSize)).toFixed(3) + "cm";
        }
    }

    window.getTouchControlsSize = function () {
        return currentTouchSize;
    };
    window.setTouchControlsSize = applyTouchControlsSize;

    // Choose a landscape drawing buffer even when the browser opens in portrait.
    var width = window.innerWidth, height = window.innerHeight;
    if (portraitBlocked()) {
        width = window.innerHeight;
        height = window.innerWidth;
    }
    PlayMarioJas.PlayMarioJas.settings.ui.sizes.Wide.width =
        Math.max(560, Math.min(1440, Math.round(464 * width / Math.max(1, height - 36))));
    UserWrapper = new UserWrappr.UserWrappr(PlayMarioJas.PlayMarioJas.prototype.proliferate(
        {
            "GameStartrConstructor": PlayMarioJas.PlayMarioJas
        }, PlayMarioJas.PlayMarioJas.settings.ui, true));

    // Apply current (or restored localStorage) touch control size after DOM creation
    setTimeout(function () {
        applyTouchControlsSize(currentTouchSize);
    }, 0);

    console.log("Game took " + (Date.now() - time) + " milliseconds to start.");
    UserWrapper.GameStarter.UsageHelper.displayHelpMenu();

    // Keep native Android simulation time independent of the display refresh rate.
    function enableSmoothLoop(gameStarter) {
        var runner = gameStarter.GamesRunner;
        var rafId = null;
        var lastTime = 0;
        var accumulator = 0;
        var alignClock = true;

        function tick(now) {
            if (runner.getPaused()) {
                rafId = null;
                return;
            }

            var step = runner.intervalReal || (1000 / 60);
            if (androidApp || window.GameGraphics?.mode === "Cinematic 2.5D") {
                // Cover Android frames down to 15 Hz without replaying long stalls.
                var limit = androidApp ? 4 : 2;
                var elapsed = Math.max(0, Math.min(now - lastTime, step * limit));
                if (androidApp && alignClock) {
                    // Anchor to vsync, not the arbitrary time play() was called.
                    // At 120 Hz the first callback can fall exactly between ticks.
                    // Center that half-step between thresholds to avoid 1/3-frame gaps.
                    if (elapsed < step * .75) accumulator = step * .25 - elapsed;
                    else if (elapsed <= step * 1.25) accumulator = step - elapsed;
                    alignClock = false;
                }
                accumulator += elapsed;
                lastTime = now;
                // Round to the nearest tick so small variations around a frame
                // boundary don't alternate skipped draws and double updates.
                var steps = Math.min(limit, Math.floor((accumulator + (androidApp ? step * .5 : .25)) / step));
                accumulator -= steps * step;
                if (steps > 1) {
                    runner.skipIntermediateDraw = true;
                    try {
                        for (var i = 1; i < steps && !runner.getPaused(); i++) {
                            runner.runAllGames();
                        }
                    } finally {
                        runner.skipIntermediateDraw = false;
                    }
                }
                if (steps && !runner.getPaused()) {
                    runner.runAllGames();
                    if (runner.FPSAnalyzer) runner.FPSAnalyzer.measure();
                }
                if (window.reportTestFrame) window.reportTestFrame(now, steps > 0);
            } else if (step > 18 ? (now - lastTime >= step - 2.5) : (now - lastTime >= 11)) {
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
            alignClock = true;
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
                if (window.maybeShowContinuePrompt && window.maybeShowContinuePrompt()) {
                    return;
                }
                resumeWhenReady();
            }, 600);
        }

        setTimeout(finishSplash, 5000);
    })();

    // Save & Resume Progress (localStorage)
    (function setupSaveProgress() {
        var SAVE_KEY = "supermario_saved_progress";
        var promptActive = false;

        function getGs() {
            return UserWrapper ? UserWrapper.GameStarter : null;
        }

        function readSavedProgress(includeDefault) {
            try {
                var raw = localStorage.getItem(SAVE_KEY);
                if (!raw) return null;
                var data = JSON.parse(raw);
                if (!data || !data.world || data.world === "Random") return null;
                var hasMeaningfulProgress =
                    data.world !== "1-1" ||
                    (data.score && data.score > 0) ||
                    (data.coins && data.coins > 0) ||
                    (data.power && data.power > 1) ||
                    (typeof data.lives === "number" && data.lives !== 3);
                return includeDefault || hasMeaningfulProgress ? data : null;
            } catch (e) {
                return null;
            }
        }

        function writeSavedProgress() {
            var gs = getGs();
            if (document.getElementById("intro-splash") || promptActive || !gs || !gs.ItemsHolder || !gs.AreaSpawner) {
                return;
            }
            try {
                var world = gs.AreaSpawner.getMapName();
                if (!world || world === "Random") {
                    return;
                }
                var lives = Number(gs.ItemsHolder.getItem("lives"));
                if (!isFinite(lives) || lives <= 0) {
                    return;
                }
                var payload = {
                    world: String(world),
                    lives: lives,
                    score: Number(gs.ItemsHolder.getItem("score")) || 0,
                    coins: Number(gs.ItemsHolder.getItem("coins")) || 0,
                    power: Number(gs.ItemsHolder.getItem("power")) || 1
                };
                var previous = readSavedProgress(true);
                if (previous && ["world", "lives", "score", "coins", "power"].every(function (key) {
                    return previous[key] === payload[key];
                })) return;
                payload.updatedAt = Date.now();
                localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
            } catch (e) {}
        }

        function clearSavedProgress() {
            try {
                localStorage.removeItem(SAVE_KEY);
            } catch (e) {}
        }

        function hookGameStarterSave() {
            var gs = getGs();
            if (!gs || gs.__saveHooked) {
                return;
            }
            gs.__saveHooked = true;
            if (typeof gs.setMap === "function") {
                var origSetMap = gs.setMap;
                gs.setMap = function () {
                    var res = origSetMap.apply(this, arguments);
                    if (!promptActive) {
                        setTimeout(writeSavedProgress, 50);
                    }
                    return res;
                };
            }
            if (typeof gs.gameOver === "function") {
                var origGameOver = gs.gameOver;
                gs.gameOver = function () {
                    clearSavedProgress();
                    return origGameOver.apply(this, arguments);
                };
            }
        }


        hookGameStarterSave();

        setInterval(function () {
            var gs = getGs();
            if (gs && gs.GamesRunner && !gs.GamesRunner.getPaused()) {
                writeSavedProgress();
            }
        }, 2000);

        window.addEventListener("beforeunload", writeSavedProgress);
        document.addEventListener("visibilitychange", function () {
            if (document.visibilityState === "hidden") {
                writeSavedProgress();
            }
        });

        window.resetMarioProgress = function () {
            clearSavedProgress();
            var gs = getGs();
            if (gs) {
                gs.ItemsHolder.setItem("power", 1);
                gs.ItemsHolder.setItem("score", 0);
                gs.ItemsHolder.setItem("coins", 0);
                gs.gameStart();
                if (gs.GamesRunner && gs.GamesRunner.getPaused()) {
                    gs.GamesRunner.play();
                }
            }
        };

        window.maybeShowContinuePrompt = function () {
            var saved = readSavedProgress();
            if (!saved) {
                return false;
            }
            promptActive = true;

            var modal = document.createElement("div");
            modal.id = "continue-modal";
            modal.innerHTML =
                '<div class="continue-box">' +
                    '<div class="continue-title">SAVED GAME FOUND</div>' +
                    '<div class="continue-stats">' +
                        'WORLD ' + saved.world + ' &bull; LIVES ' + saved.lives + '<br>' +
                        'SCORE ' + saved.score + ' &bull; COINS ' + saved.coins +
                    '</div>' +
                    '<div class="continue-buttons">' +
                        '<button id="btn-continue-game" type="button">CONTINUE (WORLD ' + saved.world + ')</button>' +
                        '<button id="btn-new-game" type="button" class="secondary">NEW GAME</button>' +
                    '</div>' +
                '</div>';
            document.body.appendChild(modal);

            var btnContinue = document.getElementById("btn-continue-game");
            var btnNew = document.getElementById("btn-new-game");
            btnContinue.focus();

            function closeModalAndStart() {
                promptActive = false;
                if (modal.parentNode) {
                    modal.parentNode.removeChild(modal);
                }
                window.removeEventListener("keydown", onKey);
                resumeWhenReady();
            }

            btnContinue.onclick = function () {
                var gs = getGs();
                if (gs) {
                    gs.ItemsHolder.setItem("power", saved.power || 1);
                    gs.setMap(saved.world);
                    gs.ItemsHolder.setItem("lives", saved.lives || 3);
                    gs.ItemsHolder.setItem("score", saved.score || 0);
                    gs.ItemsHolder.setItem("coins", saved.coins || 0);
                }
                closeModalAndStart();
            };

            btnNew.onclick = function () {
                clearSavedProgress();
                closeModalAndStart();
            };

            function onKey(e) {
                if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "s" || e.key === "w") {
                    e.preventDefault();
                    if (document.activeElement === btnContinue) {
                        btnNew.focus();
                    } else {
                        btnContinue.focus();
                    }
                } else if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (document.activeElement === btnNew) {
                        btnNew.click();
                    } else {
                        btnContinue.click();
                    }
                }
            }
            window.addEventListener("keydown", onKey);
            return true;
        };
    })();

    // Resizing must never call setCurrentSize: that starts a new game.
    (function setupResponsiveCanvasAndLandscape() {
        var overlay = null;
        var resizeTimer = null;

        function lockLandscapeFullscreen() {
            var el = document.documentElement;
            var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
            if (req) {
                var p = req.call(el);
                if (p && typeof p.then === "function") {
                    p.then(function () {
                        if (screen.orientation && screen.orientation.lock) {
                            screen.orientation.lock("landscape").catch(function () {});
                        }
                    }).catch(function () {});
                }
            } else if (screen.orientation && screen.orientation.lock) {
                screen.orientation.lock("landscape").catch(function () {});
            }
        }

        function fitCanvas() {
            var game = document.getElementById("game");
            var canvas = game.querySelector("canvas");
            if (!canvas || !canvas.width || !canvas.height) return;
            var scale = Math.min(game.clientWidth / canvas.width, game.clientHeight / canvas.height);
            if (scale <= 0) return;
            canvas.style.setProperty("width", canvas.width * scale + "px", "important");
            canvas.style.setProperty("height", canvas.height * scale + "px", "important");
            canvas.style.position = "absolute";
            canvas.style.left = (game.clientWidth - canvas.width * scale) / 2 + "px";
            canvas.style.top = (game.clientHeight - canvas.height * scale) / 2 + "px";
            var scene = game.querySelector('canvas[data-landscape]');
            if (scene) {
                for (var key of ['width','height','left','top']) {
                    scene.style.setProperty(key, canvas.style[key], 'important');
                }
            }
        }

        function checkOrientationAndSize() {
            var gs = UserWrapper.GameStarter;
            var isPortrait = portraitBlocked();
            if (isPortrait) {
                if (!overlay) {
                    overlay = document.createElement("div");
                    overlay.id = "rotate-overlay";
                    overlay.innerHTML =
                        '<div class="rotate-icon">&#8635;</div>' +
                        '<div class="rotate-title">ROTATE TO LANDSCAPE</div>' +
                        '<div class="rotate-sub">Turn your phone sideways to play Super Mario Bros in full screen.</div>' +
                        '<button id="rotate-fs-btn" type="button">FULLSCREEN LANDSCAPE</button>';
                    document.body.appendChild(overlay);
                    var fsBtn = document.getElementById("rotate-fs-btn");
                    if (fsBtn) {
                        fsBtn.onclick = lockLandscapeFullscreen;
                    }
                }
                if (gs && gs.GamesRunner && !gs.GamesRunner.getPaused()) {
                    pausedByPortrait = true;
                    gs.GamesRunner.pause();
                }
                return;
            }

            if (overlay && overlay.parentNode) {
                overlay.parentNode.removeChild(overlay);
                overlay = null;
            }

            fitCanvas();
            applyTouchControlsSize(currentTouchSize);
            if (pausedByPortrait) resumeWhenReady();
        }

        function scheduleCheck() {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(checkOrientationAndSize, 60);
        }

        if (window.ResizeObserver) {
            new ResizeObserver(scheduleCheck).observe(document.getElementById("game"));
        }
        window.addEventListener("resize", scheduleCheck);
        window.addEventListener("orientationchange", scheduleCheck);
        document.addEventListener("fullscreenchange", scheduleCheck);
        if (window.visualViewport) window.visualViewport.addEventListener("resize", scheduleCheck);
        document.addEventListener("visibilitychange", checkOrientationAndSize);
        checkOrientationAndSize();
    })();

    // Auto-enable on-screen touch controls on mobile/tablet devices (not desktop touchscreens)
    if (isMobile && UserWrapper.GameStarter.TouchPasser) {
        setTimeout(function () {
            UserWrapper.GameStarter.TouchPasser.enable();
        }, 0);
    }

    // Make bottom bar tabs (Options, Controls, Mods!, Maps) tap-to-toggle on touchscreens and small viewports.
    // Uses data-open instead of adding a class so UserWrappr's exact `className === "control"` check keeps working.
    // Uses event delegation so it continues working even if View Mode rebuilds #controls.
    (function enableTouchControlsBar() {
        var controlsEl = document.getElementById("controls");
        if (!controlsEl) {
            return;
        }

        function closeAllControls(except) {
            var controls = controlsEl.querySelectorAll(".control");
            for (var i = 0; i < controls.length; i += 1) {
                var c = controls[i];
                if (c !== except) {
                    c.removeAttribute("data-open");
                    c.setAttribute("active", "off");
                }
            }
        }

        // Prevent UserWrappr's mouseout handler from disabling clicks inside a tap-opened drawer
        controlsEl.addEventListener("mouseout", function (ev) {
            var ctrl = ev.target && ev.target.closest ? ev.target.closest(".control") : null;
            if (ctrl && ctrl.getAttribute("data-open") === "true") {
                setTimeout(function () {
                    if (ctrl.getAttribute("data-open") === "true") {
                        ctrl.setAttribute("active", "on");
                    }
                }, 0);
            }
        });

        controlsEl.addEventListener("click", function (ev) {
            var target = ev.target;
            if (!target || !target.closest) {
                return;
            }
            var ctrl = target.closest(".control");
            if (!ctrl) {
                return;
            }

            if (target.closest("h4")) {
                ev.stopPropagation();
                var isOpen = ctrl.getAttribute("data-open") === "true";
                closeAllControls(null);
                if (!isOpen) {
                    ctrl.setAttribute("data-open", "true");
                    ctrl.setAttribute("active", "on");
                }
                return;
            }

            if (target.closest(".control-inner")) {
                ev.stopPropagation();
                if (ctrl.getAttribute("data-open") === "true" && target.closest(".maps-grid-option-range")) {
                    setTimeout(function () {
                        closeAllControls(null);
                    }, 0);
                }
            }
        });

        document.addEventListener("click", function (ev) {
            if (!controlsEl.contains(ev.target)) {
                closeAllControls(null);
            }
        });
    })();

    // Only poll the Xbox/gamepad controller while paused so Start can unpause
    var pausedRafId = null;
    function pollGamepadWhilePaused() {
        var gs = UserWrapper.GameStarter;
        if (!gs || !gs.GamesRunner || !gs.GamesRunner.getPaused()) {
            pausedRafId = null;
            return;
        }
        if (gs.DeviceLayer && !document.querySelector("#graphics-menu[open]")) {
            gs.DeviceLayer.checkNavigatorGamepads();
            gs.DeviceLayer.activateAllGamepadTriggers();
        }
        pausedRafId = window.requestAnimationFrame(pollGamepadWhilePaused);
    }

    var playPause = document.getElementById("play-pause");
    function syncPlayPause() {
        var paused = UserWrapper.GameStarter.GamesRunner.getPaused();
        playPause.classList.toggle("paused", paused);
        playPause.title = paused ? "Resume game" : "Pause game";
        playPause.setAttribute("aria-label", playPause.title);
    }
    playPause.addEventListener("click", function () {
        if (portraitBlocked() || document.querySelector("#intro-splash, #continue-modal")) return;
        var game = UserWrapper.GameStarter;
        game.keyDownPause(game);
        if (isMobile) pulse(12);
    });
    syncPlayPause();
    var origRunnerPlay = UserWrapper.GameStarter.GamesRunner.play;
    UserWrapper.GameStarter.GamesRunner.play = function () {
        origRunnerPlay.call(this);
        syncPlayPause();
    };
    var origRunnerPause = UserWrapper.GameStarter.GamesRunner.pause;
    UserWrapper.GameStarter.GamesRunner.pause = function () {
        origRunnerPause.call(this);
        syncPlayPause();
        if (pausedRafId === null) {
            pausedRafId = window.requestAnimationFrame(pollGamepadWhilePaused);
        }
    };

    // Release tracker & in-app updater (Electron + Android)
    var APP_VERSION = "1.1.2";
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
                                    await window.desktopUpdater.downloadAndInstall();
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
