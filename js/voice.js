/* A spoken sentence turning into its spectrogram.
   Both halves come from the same clip of synthesized speech: the envelope below
   is its loudness (200 values a second), and voice-spectrogram.webp is its mel
   spectrogram (25 ms window, 96 bands, 60 Hz to 8 kHz). */
(() => {
    const canvas = document.getElementById('voice');
    if (!canvas) return;

    const DURATION = 4.678;
    const WORDS = [["Hi", 0.0], ["I'm", 0.716], ["Hassan", 0.927], ["I", 1.976], ["teach", 2.096], ["machines", 2.503], ["to", 3.083], ["listen", 3.253]];
    const ENVELOPE = Uint8Array.from(atob('AAADCA0ICwwMEQ4TFBQUGBAUSzdRQW9udJuhpajd5JDjR/ha1sc/6yHDxBHXaYK2CsaRR58aqI9HixmUdXh4TIBDZkhubFRbWH0oeCCBK2ktbC1iJHEkYEJuXV5qaFolZhMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABZFJHQwn0fmUNBMyEypP6ZOgTBhLVQmURYrCi4OLgwuDC0LLBkoHSMZHwYAAAkHCg0ZGhcjHxsiIiQXLypqa2uSLZA2uFGtfdGrqr68m5qko1qISpE3eTOCNmc5d3YzZidxOV5bHVcpOTUdLS4nNyMoMjllQjtSWkI6Qzo7SRF4M6KrGf9MTccJskwuiRA4Nw44DTU3DTg2DDMJECoHISAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFkQidTCeOeJMykXGRaVCmStqG14aUhU3CgAAAAAAAAAAAAAAFxkcLjo5IiIYEkRHVmhsh5Kqv326s5ajmZuVXI2HanxUdmo9WjdKAAAAAAAAAAAADxIXFRgbKCklJjcdHB8eGh4XFw8SDSwsLycrJy4rK2tDnlnmx6y5NpI9MxYjLCgqMTlDYEhBTX5JMkpNMjgpNh4cTVxfb2+KWaVOxHa1mqydnJN5iFF7L3QlZy1PKT8uMUFDQ0NDQ0M8QyBEFUMURwxHCzsIJxYjECkULh0oGioUHRAeFxUPEBEREQAAAAAAAAAAAhkUHjo5NCIiEwxdLIk+2U7tyqOUVFYSNgYACSMQKhIzEkAXTSJlOGOAgH1+o2ajbee2z+LhubnHx6WlsbBniUSQNnA2YFwWOBogLS4vNyMoNDllNjtaS0I4QzZKJSp4DqOsTfgdyMoVuzk1igU4Nw44Djg4DTglDDMKJyoIISAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='), (c) => c.charCodeAt(0));

    const ctx = canvas.getContext('2d');
    const button = document.getElementById('voiceToggle');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const picture = new Image();
    let width = 0, height = 0, time = 2.95, last = 0, frame = 0;
    let playing = !calm, visible = false;

    const loudness = (s) => ENVELOPE[Math.floor((((s % DURATION) + DURATION) % DURATION) / DURATION * ENVELOPE.length)] / 255;

    const draw = () => {
        if (!width) return;
        const speed = Math.max(150, width * 0.27);
        const line = Math.round(width * 0.62);
        const floor = height - 52;
        const at = (s) => line + (s - time) * speed;

        ctx.fillStyle = '#161b45';
        ctx.fillRect(0, 0, width, height);

        /* Already heard: the spectrogram, with each word under its own sound */
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, line, height);
        ctx.clip();
        ctx.font = '600 16px "Mona Sans", system-ui, sans-serif';
        const loop = Math.floor(time / DURATION);
        for (let n = loop; at((n + 1) * DURATION) > 0; n--) {
            const start = n * DURATION;
            if (picture.complete && picture.naturalWidth) ctx.drawImage(picture, at(start), 0, DURATION * speed + 1, floor);
            for (const [word, offset] of WORDS) {
                const age = time - start - offset;
                if (age <= 0) continue;
                ctx.fillStyle = `rgba(255,255,255,${Math.min(1, age / 0.2)})`;
                ctx.fillText(word, at(start + offset), height - 20);
            }
        }
        ctx.restore();

        /* Still to come: the sound wave. Bars are fixed in time, so they glide. */
        const gap = 6 / speed, mid = floor / 2;
        ctx.fillStyle = '#8fc7b6';
        for (let k = Math.ceil(time / gap); at(k * gap) < width; k++) {
            const h = Math.max(3, loudness(k * gap) * floor * 0.72);
            ctx.beginPath();
            ctx.roundRect(at(k * gap) - 1.5, mid - h / 2, 3, h, 1.5);
            ctx.fill();
        }

        /* The moment of conversion */
        const now = loudness(time);
        ctx.fillStyle = `rgba(255,255,255,${0.1 + now * 0.2})`;
        ctx.fillRect(line - 5, 0, 10, floor);
        ctx.fillStyle = '#fff';
        ctx.fillRect(line - 1, 0, 2, floor);
    };

    const tick = (t) => {
        time += Math.min(0.05, (t - last) / 1000) * 0.8;
        if (time > DURATION * 3) time -= DURATION * 2;
        last = t;
        draw();
        frame = requestAnimationFrame(tick);
    };
    const update = () => {
        cancelAnimationFrame(frame);
        button.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
        button.classList.toggle('paused', !playing);
        if (playing && visible) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };

    button.addEventListener('click', () => { playing = !playing; update(); });
    const watcher = new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); });
    watcher.observe(canvas);
    const sizer = new ResizeObserver(() => {
        const ratio = Math.min(2, devicePixelRatio || 1);
        width = canvas.clientWidth; height = canvas.clientHeight;
        canvas.width = width * ratio; canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        draw();
    });
    sizer.observe(canvas);
    picture.onload = draw;
    picture.src = canvas.dataset.src;
    document.fonts?.ready.then(draw);
    time += DURATION;
    update();
})();
