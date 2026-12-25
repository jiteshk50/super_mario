/* One shared simulation. Only allocate a WebGL context when requested. */
window.GameGraphics = (() => {
    const classic = "Classic 8-bit", depth = "Cinematic 2.5D";
    const key = "graphics.mode.v1";
    let mode = classic, quality = "Auto", renderer, game;
    try {
        if (localStorage.getItem(key) === depth) mode = depth;
        quality = localStorage.getItem(key + ".quality") || quality;
    } catch (_) {}

    const panel = document.createElement("dialog");
    panel.id = "graphics-menu";
    panel.innerHTML = '<h2>Graphics</h2><div class="modes"></div>' +
        '<label>3D resolution <select><option>Auto</option><option>Low</option><option>High</option></select></label>' +
        '<form method="dialog"><button>Done</button></form>';
    document.body.append(panel);
    const select = panel.querySelector("select");
    select.value = quality;
    select.onchange = () => {
        quality = select.value;
        try { localStorage.setItem(key + ".quality", quality); } catch (_) {}
        refresh();
    };

    const splash = document.querySelector("#intro-splash .intro-content");
    const strip = document.createElement("div");
    strip.className = "modes";
    if (splash) {
        splash.append(strip);
        splash.parentNode.removeAttribute("aria-hidden");
    }
    function sync() {
        for (const button of document.querySelectorAll(".modes button")) {
            button.setAttribute("aria-pressed", button.textContent === mode);
        }
    }
    function choose(value) {
        mode = value;
        try { localStorage.setItem(key, mode); } catch (_) {}
        sync();
        if (mode === classic && renderer) {
            renderer.dispose();
            renderer = null;
        }
        refresh();
    }
    function refresh() {
        if (game && game.GamesRunner.getPaused() && !draw(game)) {
            game.PixelDrawer.refillGlobalCanvas();
        }
    }
    for (const parent of [strip, panel.querySelector(".modes")]) {
        for (const value of [classic, depth]) {
            const button = document.createElement("button");
            button.textContent = value;
            button.onclick = () => choose(value);
            parent.append(button);
        }
    }
    sync();
    // Poll only while a selector is visible. D-pad selects, A confirms the dialog.
    let lastButton = -1;
    function pollSelector() {
        if (!panel.open && !strip.isConnected) return;
        const pad = navigator.getGamepads && Array.from(navigator.getGamepads()).find(Boolean);
        const pressed = pad ? [14,15,0,1].find(i => pad.buttons[i]?.pressed) : undefined;
        if (pressed !== lastButton) {
            if (pressed === 14 || pressed === 15) {
                choose(pressed === 14 ? classic : depth);
            } else if (panel.open && (pressed === 0 || pressed === 1)) {
                panel.close();
            }
            lastButton = pressed;
        }
        requestAnimationFrame(pollSelector);
    }
    requestAnimationFrame(pollSelector);
    function fallback(error) {
        console.warn("3D rendering unavailable", error);
        choose(classic);
        const toast = document.createElement("div");
        toast.id = "graphics-warning";
        toast.setAttribute("role", "status");
        toast.textContent = "3D unavailable · Using Classic 8-bit";
        (panel.open ? panel : document.body).append(toast);
        setTimeout(() => toast.remove(), 5000);
    }
    function draw(gs) {
        game = gs;
        if (mode !== depth) return false;
        try {
            if (!renderer) renderer = createLandscape();
            renderer.draw(gs, quality);
            return true;
        } catch (error) {
            fallback(error);
            return false;
        }
    }
    function open() {
        if (!game || panel.open || document.querySelector("#intro-splash,#continue-modal")) return;
        const runner = game.GamesRunner;
        const playing = !runner.getPaused();
        if (playing) runner.pause();
        panel.onclose = () => { if (playing && runner.getPaused()) runner.play(); };
        panel.showModal();
        requestAnimationFrame(pollSelector);
        panel.querySelector('[aria-pressed="true"]').focus();
    }
    window.addEventListener("keydown", event => {
        if (event.key === "F8") {
            event.preventDefault();
            if (!event.repeat) choose(mode === classic ? depth : classic);
        }
        if (panel.open || strip.isConnected) {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                if (event.target !== select) {
                    event.preventDefault();
                    choose(event.key === "ArrowLeft" ? classic : depth);
                }
            }
            event.stopPropagation();
        }
    }, true);
    return { draw, open, get mode() { return mode; } };
})();
