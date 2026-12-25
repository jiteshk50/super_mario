// Appended only to the local test APK after Capacitor copies the web assets.
(() => {
    let start, previous, count = 0, longest = 0, meter;
    let callbacks = 0;
    window.reportTestFrame = (now, drawn) => {
        callbacks++;
        if (!drawn) return;
        if (!meter) {
            meter = document.createElement('div');
            meter.style.cssText = 'position:fixed;top:42px;right:8%;z-index:9999;background:#000a;color:white;padding:3px 6px;font:12px monospace;pointer-events:none';
            document.body.appendChild(meter);
        }
        if (previous === undefined || now - previous > 500) {
            start = previous = now;
            callbacks = count = longest = 0;
            return;
        }
        count++;
        longest = Math.max(longest, now - previous);
        previous = now;
        if (now - start < 1000) return;
        meter.textContent = Math.round(count * 1000 / (now - start)) + ' FPS | max ' + Math.round(longest) + ' ms | ' + Math.round(callbacks * 1000 / (now - start)) + ' rAF/s';
        start = now;
        callbacks = count = longest = 0;
    };
})();
