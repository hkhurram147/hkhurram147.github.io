(() => {
    const root = document.documentElement;
    const $ = (id) => document.getElementById(id);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Theme */
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const paintMeta = () => { themeMeta.content = getComputedStyle(root).getPropertyValue('--bg').trim(); };
    paintMeta();
    $('themeToggle').addEventListener('click', () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        root.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
        paintMeta();
    });

    /* Header and mobile menu */
    const header = $('siteHeader');
    const nav = $('siteNav');
    const menuBtn = $('menuBtn');
    const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const setMenu = (open) => {
        nav.classList.toggle('open', open);
        menuBtn.setAttribute('aria-expanded', open);
        menuBtn.textContent = open ? 'Close' : 'Menu';
    };
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', (e) => { if (!header.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });

    /* Reveal on scroll */
    const revealer = new IntersectionObserver((entries) => {
        for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-r]').forEach((el) => revealer.observe(el));

    /* Highlight the section being read */
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const spy = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (!e.isIntersecting) continue;
            const id = e.target.id === 'research' ? 'projects' : e.target.id;
            links.forEach((a) => a.getAttribute('href') === '#' + id
                ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
        }
    }, { rootMargin: '-45% 0px -50% 0px' });
    if (links.length) document.querySelectorAll('main > section[id]').forEach((s) => spy.observe(s));

    document.querySelectorAll('.footer-year').forEach((el) => { el.textContent = new Date().getFullYear(); });

    /* ---- L1 k-center demo ----
       Objective: place 3 centres to minimise the largest L1 distance from any
       point to its nearest centre. In L1 a "ball" is a diamond. */
    const svg = $('lab');
    if (!svg) return;

    const W = 640, H = 564, NS = 'http://www.w3.org/2000/svg';
    const COLOURS = ['#8fc7b6', '#ff6473', '#c9d2ff'];

    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const points = [];
    for (const [cx, cy, spread, n] of [[175, 180, 150, 22], [475, 195, 135, 16], [335, 410, 112, 10]]) {
        for (let i = 0; i < n; i++) {
            const u = (rnd() * 2 - 1) * spread, v = (rnd() * 2 - 1) * spread;
            points.push([Math.round(cx + (u + v) / 2), Math.round(cy + (u - v) / 2)]);
        }
    }
    const l1 = (p, c) => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]);

    /* Exact optimum. Rotating 45 degrees turns diamonds into squares, and for
       three or fewer covering squares one can always sit in a corner of the
       bounding box, so trying corners recursively is exhaustive. */
    const cover = (pts, r, k) => {
        if (!pts.length) return [];
        const us = pts.map((p) => p[0]), vs = pts.map((p) => p[1]);
        const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
        if (k === 1) return u1 - u0 <= 2 * r + 1e-9 && v1 - v0 <= 2 * r + 1e-9 ? [[(u0 + u1) / 2, (v0 + v1) / 2]] : null;
        for (const u of [u0 + r, u1 - r]) for (const v of [v0 + r, v1 - r]) {
            const rest = cover(pts.filter((p) => Math.max(Math.abs(p[0] - u), Math.abs(p[1] - v)) > r + 1e-9), r, k - 1);
            if (rest) return [[u, v], ...rest];
        }
        return null;
    };
    const rotated = points.map(([x, y]) => [x + y, x - y]);
    let lo = 0, hi = W + H;
    while (hi - lo > 1e-4) { const mid = (lo + hi) / 2; if (cover(rotated, mid, 3)) hi = mid; else lo = mid; }
    const best = hi;
    const optimum = cover(rotated, best, 3).map(([u, v]) => [(u + v) / 2, (u - v) / 2]);
    optimum.sort((a, b) => a[0] - b[0]);

    const el = (tag, attrs, parent = svg) => {
        const n = document.createElementNS(NS, tag);
        for (const k in attrs) n.setAttribute(k, attrs[k]);
        parent.append(n);
        return n;
    };
    const clipId = 'labClip';
    el('rect', { width: W, height: H, rx: 14 }, el('clipPath', { id: clipId }));
    el('rect', { width: W, height: H, rx: 14, fill: '#161b45' });
    const layer = el('g', { 'clip-path': `url(#${clipId})` });
    const balls = COLOURS.map((c) => el('path', { class: 'ball', fill: c, stroke: c }, layer));
    const reach = el('path', { class: 'reach-line' }, layer);
    const dots = points.map(([cx, cy]) => el('circle', { cx, cy, r: 5.5 }, layer));
    const handles = COLOURS.map((c, i) => {
        const g = el('g', { class: 'centre', tabindex: 0, role: 'button', 'aria-label': `Centre ${i + 1}. Use the arrow keys to move it.` });
        el('circle', { r: 30, fill: 'transparent' }, g);
        el('path', { class: 'ring', d: 'M0-23 23 0 0 23-23 0z' }, g);
        el('path', { d: 'M0-14 14 0 0 14-14 0z', fill: c, stroke: '#161b45', 'stroke-width': 3 }, g);
        return g;
    });

    const read = $('labRead'), solveBtn = $('labSolve');
    let centres = [[110, 330], [390, 90], [520, 400]];
    let frame = 0;

    const draw = () => {
        let radius = 0, far = null;
        points.forEach((p, i) => {
            let k = 0;
            for (let j = 1; j < 3; j++) if (l1(p, centres[j]) < l1(p, centres[k])) k = j;
            const d = l1(p, centres[k]);
            if (d > radius) { radius = d; far = [p, centres[k]]; }
            dots[i].setAttribute('fill', COLOURS[k]);
        });
        centres.forEach(([x, y], i) => {
            balls[i].setAttribute('d', `M${x} ${y - radius}L${x + radius} ${y}L${x} ${y + radius}L${x - radius} ${y}Z`);
            handles[i].setAttribute('transform', `translate(${x} ${y})`);
        });
        reach.setAttribute('d', `M${far[1][0]} ${far[1][1]}H${far[0][0]}V${far[0][1]}`);
        const over = Math.round((radius / best - 1) * 100);
        const solved = radius - best < 0.01;
        read.textContent = solved ? 'Best possible placement' : over < 1 ? 'Within 1% of the best possible' : `${over}% larger than the best possible`;
        solveBtn.disabled = solved;
    };

    const solve = () => {
        cancelAnimationFrame(frame);
        if (calm) { centres = optimum.map((c) => [...c]); draw(); return; }
        /* Send each centre to the target that keeps total travel shortest */
        const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
        const cost = (o) => o.reduce((s, t, i) => s + l1(centres[i], optimum[t]), 0);
        const order = orders.reduce((a, b) => (cost(b) < cost(a) ? b : a));
        const from = centres.map((c) => [...c]), t0 = performance.now();
        const step = (now) => {
            const t = Math.min(1, Math.max(0, (now - t0) / 1300)), e = 1 - (1 - t) ** 3;
            centres = from.map((c, i) => c.map((v, a) => (t === 1 ? optimum[order[i]][a] : v + (optimum[order[i]][a] - v) * e)));
            draw();
            if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
    };

    let touched = false;
    const place = (i, x, y) => {
        touched = true;
        cancelAnimationFrame(frame);
        centres[i] = [Math.max(16, Math.min(W - 16, x)), Math.max(16, Math.min(H - 16, y))];
        draw();
    };
    handles.forEach((g, i) => {
        g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); e.preventDefault(); g.focus({ preventScroll: true }); });
        g.addEventListener('pointermove', (e) => {
            if (!g.hasPointerCapture(e.pointerId)) return;
            const b = svg.getBoundingClientRect();
            place(i, (e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height);
        });
        g.addEventListener('keydown', (e) => {
            const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
            if (!d) return;
            e.preventDefault();
            place(i, centres[i][0] + d[0], centres[i][1] + d[1]);
        });
    });
    solveBtn.addEventListener('click', () => { touched = true; solve(); });
    draw();

    /* Solve itself once when first seen, unless the visitor got there first */
    const once = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        once.disconnect();
        setTimeout(() => { if (!touched) solve(); }, calm ? 0 : 900);
    }, { threshold: 0.6 });
    once.observe(svg);
})();
