(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const css = document.createElement('style');
  css.textContent = `
  .hero{position:relative;overflow:hidden}
  .hero>.wrap{position:relative;z-index:1}
  #fx3d{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:pan-y}
  .hero-grid{pointer-events:none}.hero-grid a,.hero-grid p,.hero-grid h1{pointer-events:auto}
  @media(max-width:900px){#fx3d{opacity:.3}}
  .p-card,.ach-card,.edu-card,.project-feature{background-image:radial-gradient(420px circle at var(--mx,-999px) var(--my,-999px),rgba(79,124,255,.14),transparent 60%)}`;
  document.head.append(css);

  // Cards: light follows the cursor, small cards tilt in 3D
  if (fine) document.querySelectorAll('.p-card,.ach-card,.edu-card,.project-feature').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px');
      if (calm || el.classList.contains('project-feature')) return;
      el.style.transition = 'transform .12s';
      el.style.transform = `perspective(900px) rotateX(${(.5 - y / r.height) * 8}deg) rotateY(${(x / r.width - .5) * 8}deg) translateY(-4px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transition = el.style.transform = '';
      el.style.removeProperty('--mx'); el.style.removeProperty('--my');
    });
  });

  // Buttons lean toward the cursor
  if (fine && !calm) document.querySelectorAll('.hero-actions .btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
    });
    b.addEventListener('pointerleave', () => b.style.transform = '');
  });

  // Hero: a 3D torus knot made of points; drag to spin
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const c = document.createElement('canvas');
  c.id = 'fx3d'; c.setAttribute('aria-hidden', 'true'); hero.prepend(c);
  const g = c.getContext('2d'), pts = [];
  for (let i = 0; i < 360; i++) for (let j = 0; j < 5; j++) {
    const t = i / 360 * Math.PI * 2, a = j / 5 * Math.PI * 2 + t * 6;
    const R = 2 + Math.cos(3 * t);
    pts.push([R * Math.cos(2 * t) + .32 * Math.cos(a) * Math.cos(2 * t),
              R * Math.sin(2 * t) + .32 * Math.cos(a) * Math.sin(2 * t),
              Math.sin(3 * t) + .32 * Math.sin(a), i / 360]);
  }
  let w, h, ry = 0, rx = .5, vx = 0, px = null, tilt = 0, on = true, raf;
  function draw() {
    g.clearRect(0, 0, w, h);
    const wide = w > 900, cx = w * (wide ? .76 : .5), cy = h * .5;
    const s = Math.min(w * (wide ? .07 : .13), h * .11);
    const sy = Math.sin(ry), cyw = Math.cos(ry), sx = Math.sin(rx + tilt), cxw = Math.cos(rx + tilt);
    for (const [x, y, z, t] of pts) {
      const X = x * cyw - z * sy, Z = x * sy + z * cyw;
      const Y = y * cxw - Z * sx, D = y * sx + Z * cxw;
      const k = 9 / (9 + D);
      g.globalAlpha = Math.max(.12, Math.min(1, (k - .65) * 1.7));
      g.fillStyle = t % .5 < .25 ? '#4f7cff' : '#22d3ee';
      g.fillRect(cx + X * s * k, cy + Y * s * k, 2 * k, 2 * k);
    }
  }
  function loop() {
    ry += .003 + vx; vx *= .94; draw();
    raf = on && !calm && !document.hidden ? requestAnimationFrame(loop) : 0;
  }
  const start = () => { if (!raf) loop(); };
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0); draw();
  }
  new ResizeObserver(size).observe(c);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) start(); }).observe(c);
  document.addEventListener('visibilitychange', start);
  c.addEventListener('pointerdown', e => { px = e.clientX; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => {
    if (px !== null) { vx = (e.clientX - px) * .002; px = e.clientX; if (calm) { ry += vx; draw(); } }
    if (!calm) tilt = (e.clientY / innerHeight - .5) * .6;
  });
  c.addEventListener('pointerup', () => px = null);
  c.addEventListener('pointercancel', () => px = null);
})();
