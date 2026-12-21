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

    // Auto-enable on-screen touch controls on mobile/tablet touchscreens
    if (("ontouchstart" in window || navigator.maxTouchPoints > 0) && UserWrapper.GameStarter.TouchPasser) {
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
};
