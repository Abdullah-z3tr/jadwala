/* Jadwala v2, look-and-motion sample. The thread is measured from the page itself:
   every <i class="knot"> is a point it must pass through, so phone and desktop share one engine. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = $('#page'), thread = $('#thread'), me = $('#me'), bar = $('#bar');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const mix = (a, b, t) => a + (b - a) * t;
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- the pen: draws commands and keeps a length table for the dot ---------- */
  class Pen {
    constructor(x, y) { this.x = x; this.y = y; this.len = 0; this.pts = [[x, y, 0]]; this.parts = []; this.marks = {}; this.cut(); }
    cut() {
      if (this.part) this.part.end = this.len;
      this.part = { d: `M${this.x.toFixed(2)} ${this.y.toFixed(2)}`, start: this.len, end: this.len, top: this.y, bot: this.y };
      this.parts.push(this.part); return this;
    }
    to(x, y) {
      this.len += Math.hypot(x - this.x, y - this.y); this.x = x; this.y = y; this.pts.push([x, y, this.len]);
      const p = this.part; p.end = this.len; p.top = Math.min(p.top, y); p.bot = Math.max(p.bot, y);
    }
    line(x, y) { this.part.d += `L${x.toFixed(2)} ${y.toFixed(2)}`; this.to(x, y); return this; }
    curve(a, b, c, d, x, y, n = 48) {
      const x0 = this.x, y0 = this.y;
      this.part.d += `C${[a, b, c, d, x, y].map(v => v.toFixed(2)).join(' ')}`;
      for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; this.to(u*u*u*x0 + 3*u*u*t*a + 3*u*t*t*c + t*t*t*x, u*u*u*y0 + 3*u*u*t*b + 3*u*t*t*d + t*t*t*y); }
      return this;
    }
    /* down to a point, leaving and arriving vertically */
    fall(x, y) { const h = (y - this.y) * .5; return Math.abs(x - this.x) < .5 ? this.line(x, y) : this.curve(this.x, this.y + h, x, y - h, x, y); }
    /* one full turn, entered at its right side while moving down */
    coin(r) {
      const cx = this.x - r, cy = this.y, R = r.toFixed(2);
      this.part.d += `A${R} ${R} 0 0 1 ${(cx - r).toFixed(2)} ${cy.toFixed(2)}A${R} ${R} 0 0 1 ${(cx + r).toFixed(2)} ${cy.toFixed(2)}`;
      for (let i = 1; i <= 96; i++) { const a = i / 96 * Math.PI * 2; this.to(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
      return this;
    }
    stair(x, y, tread) {
      const r = Math.min(14, (this.x - x) / 2), k = r * .45, x0 = this.x;
      this.line(x0, tread - r).curve(x0, tread - k, x0 - k, tread, x0 - r, tread, 10);
      if (x0 - x > 2 * r) this.line(x + r, tread);
      return this.curve(x + k, tread, x, tread + k, x, tread + r, 10).line(x, y);
    }
    mark(n) { this.marks[n] = { len: this.len, y: this.y }; return this; }
    at(len) {
      const p = this.pts; let a = 0, b = p.length - 1;
      while (b - a > 1) { const m = (a + b) >> 1; p[m][2] <= len ? a = m : b = m; }
      const t = clamp((len - p[a][2]) / ((p[b][2] - p[a][2]) || 1));
      return [mix(p[a][0], p[b][0], t), mix(p[a][1], p[b][1], t)];
    }
  }

  /* ---------- layout ---------- */
  let W = 0, vh = 0, maxS = 0, spots = {}, stages = [], pen, keys = [], parts = [], rim;
  let radius = 0, wantRadius = 0, coinMax = 116;
  const isWide = () => innerWidth >= 860;

  function measure() {
    const o = page.getBoundingClientRect();
    W = o.width; vh = innerHeight; maxS = Math.max(1, document.documentElement.scrollHeight - vh);
    spots = {}; stages = [];
    $$('.knot').forEach(k => {
      if (k.offsetParent === null) return;
      const r = k.getBoundingClientRect(), p = { x: r.left - o.left, y: r.top - o.top, el: k };
      k.dataset.k === 'stage' ? stages.push(p) : spots[k.dataset.k] = p;
    });
    coinMax = $('.coin').offsetWidth / 2;
    wantRadius = coinMax * mix(.8, 1, (daily.value - 5) / 95);
    if (!radius) radius = wantRadius;
    const h = $('h1').getBoundingClientRect();
    smoke.textTop = h.top - o.top;
    smoke.sx = spots.source.x; smoke.sy = spots.source.y;
    const f = $('#fade'); f.setAttribute('y1', smoke.sy); f.setAttribute('y2', isWide() ? 64 : 96);
    const s = $('#smoke'); s.setAttribute('width', W); s.setAttribute('height', smoke.sy); s.style.top = 0;
  }

  const where = () => { /* remember the dot as "mark + share", so a rebuild never makes it jump */
    if (!pen) return null;
    const m = Object.entries(pen.marks).sort((a, b) => a[1].len - b[1].len); let i = 0;
    while (i < m.length - 2 && m[i + 1][1].len <= pos) i++;
    return { a: m[i][0], b: m[i + 1][0], t: (pos - m[i][1].len) / ((m[i + 1][1].len - m[i][1].len) || 1) };
  };

  function draw() {
    const keep = where(), s = spots;
    pen = new Pen(s.source.x, s.source.y);
    pen.mark('source');
    if (s.calcIn) { pen.fall(s.calcIn.x, s.calcIn.y).mark('calcIn'); pen.cut(); }
    const cx = s.coin.x, cy = s.coin.y, ex = cx + radius;
    if (Math.abs(pen.x - ex) > 1 && s.calcIn) pen.line(pen.x, cy - coinMax - 70).fall(ex, cy); else pen.fall(ex, cy);
    if (!s.calcIn) pen.cut();
    pen.mark('coinIn').coin(radius).mark('coinOut');
    pen.fall(s.calcOut.x, s.calcOut.y).mark('calcOut'); pen.cut();
    if (stages.length) {
      if (s.pathIn) pen.fall(s.pathIn.x, s.pathIn.y).mark('pathIn');
      pen.fall(stages[0].x, stages[0].y).mark('s0'); pen.cut();
      for (let i = 1; i < stages.length; i++) pen.stair(stages[i].x, stages[i].y, stages[i].y - 46).mark('s' + i);
      pen.cut();
    }
    pen.fall(s.end.x, s.end.y).mark('end');

    /* one small svg per stretch, so only the part on screen is repainted */
    while (parts.length < pen.parts.length) {
      const svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
      svg.append(p); thread.append(svg); parts.push({ svg, p, shown: -1 });
    }
    parts.forEach((q, i) => {
      const c = pen.parts[i]; q.svg.style.display = c ? '' : 'none'; if (!c) return;
      const top = Math.floor(c.top - 6), h = Math.ceil(c.bot - c.top + 12), len = c.end - c.start;
      q.svg.style.top = top + 'px'; q.svg.setAttribute('width', W); q.svg.setAttribute('height', h); q.svg.setAttribute('viewBox', `0 ${top} ${W} ${h}`);
      q.p.setAttribute('d', c.d); q.p.setAttribute('pathLength', len.toFixed(2)); q.p.style.strokeDasharray = `${len} ${len + 60}`;
      q.start = c.start; q.len = len; q.shown = -1;
    });
    if (!rim) { rim = document.createElementNS(NS, 'circle'); rim.setAttribute('class', 'rim'); }
    const host = parts[pen.parts.findIndex(c => c.start <= pen.marks.coinIn.len && c.end > pen.marks.coinIn.len)].svg;
    if (rim.parentNode !== host) host.append(rim);
    const rr = radius - 8, ticks = 72, seg = Math.PI * 2 * rr / ticks;
    rim.setAttribute('cx', cx); rim.setAttribute('cy', cy); rim.setAttribute('r', rr); rim.style.strokeDasharray = `1.5 ${seg - 1.5}`;

    /* scroll position -> length on the thread, with a rest at every stop */
    const f = vh * .56, K = [], m = pen.marks;
    const stop = (n, before, after) => { const y = m[n].y - f; K.push([y - before * vh, m[n].len], [y + after * vh, m[n].len]); };
    K.push([0, 0], [vh * .04, 0]);
    if (m.calcIn) stop('calcIn', .05, .1);
    K.push([m.coinIn.y - f - .2 * vh, m.coinIn.len], [m.coinOut.y - f + .13 * vh, m.coinOut.len], [m.coinOut.y - f + .22 * vh, m.coinOut.len]);
    if (m.pathIn) stop('pathIn', .05, .07);
    stages.forEach((_, i) => stop('s' + i, .035, .035));
    stop('end', .02, 0);
    for (let i = 1; i < K.length; i++) K[i][0] = Math.max(K[i][0], K[i - 1][0] + 1);
    for (let i = K.length - 1, cap = maxS - 2; i > 0; i--, cap -= 2) K[i][0] = Math.min(K[i][0], cap);
    keys = K;
    if (keep && m[keep.a] && m[keep.b]) pos = mix(m[keep.a].len, m[keep.b].len, keep.t); else pos = target(scrollY);
  }
  const target = s => {
    if (s <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) {
      const [a, la] = keys[i - 1], [b, lb] = keys[i];
      return la === lb ? la : mix(la, lb, smooth((s - a) / (b - a)));
    }
    return keys[keys.length - 1][1];
  };

  /* ---------- smoke ---------- */
  const N = 46, push = Array.from({ length: N + 1 }, () => [0, 0]), finger = { x: -999, y: -999, on: 0 };
  const smoke = { sx: 0, sy: 0, textTop: 0, k: 0, el: $('#smokePath') };
  function puff(t, dt) {
    const { sx, sy, textTop, k } = smoke, wide = isWide(), live = 1 - k, P = [];
    const low = wide ? 46 : 9, high = wide ? 92 : 62, shift = wide ? 10 : Math.min(150, W * .36);
    for (let i = 0; i <= N; i++) {
      const u = i / N, y0 = sy * (1 - u * 1.02);
      const open = wide ? smooth(u * 1.5) : smooth((textTop - 6 - y0) / 130);
      const A = live * mix(low, high, open) * smooth(u * 4.2) * (1 + .12 * Math.sin(t * .21));
      const a = u * (wide ? 8 : 9.5) - t * .52, b = u * (wide ? 14 : 16) - t * .81 + 1.7;
      let x = sx - live * shift * open + A * (Math.sin(a) * .74 + Math.sin(b) * .26);
      let y = y0 + A * open * .2 * Math.cos(a + .5) + A * .1 * Math.cos(b);
      const q = push[i], dx = x - finger.x, dy = y - finger.y, d = Math.hypot(dx, dy) || 1, R = wide ? 150 : 110;
      const f = finger.on && d < R ? Math.pow(1 - d / R, 2) * 64 * live * smooth(u * 6) : 0, g = 1 - Math.exp(-dt * (f ? 7 : 1.8));
      q[0] += (dx / d * f - q[0]) * g; q[1] += (dy / d * f * .6 - q[1]) * g;
      P.push([x + q[0], y + q[1]]);
    }
    let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
    for (let i = 0; i < N; i++) {
      const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    smoke.el.setAttribute('d', d);
  }
  const touchAt = e => { const p = e.touches ? e.touches[0] : e; if (!p) return; finger.x = p.clientX - page.getBoundingClientRect().left; finger.y = p.clientY + scrollY; finger.on = 1; };
  addEventListener('pointermove', touchAt, { passive: true });
  addEventListener('touchmove', touchAt, { passive: true });
  ['pointerleave', 'pointercancel', 'touchend', 'blur'].forEach(n => addEventListener(n, () => finger.on = 0, { passive: true }));
  document.documentElement.addEventListener('mouseleave', () => finger.on = 0);

  /* ---------- frame ---------- */
  let pos = 0, last = 0, clock = 0, turn = 0;
  function paint() {
    const all = still.matches;
    parts.forEach((q, i) => {
      if (!pen.parts[i]) return;
      const n = all ? q.len : clamp(pos - q.start, 0, q.len); if (Math.abs(n - q.shown) < .05) return;
      q.shown = n; q.p.style.strokeDashoffset = (q.len - n).toFixed(2); q.p.style.visibility = n < .5 ? 'hidden' : 'visible';
    });
    const [x, y] = pen.at(pos); me.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
    const a = pen.marks.coinIn.len, b = pen.marks.coinOut.len, c = all ? 1 : clamp((pos - a) / (b - a));
    rim.style.opacity = (c * .5).toFixed(3);
    rim.style.transform = `rotate(${(turn + (1 - c) * -40).toFixed(2)}deg)`; rim.style.transformOrigin = `${spots.coin.x}px ${spots.coin.y}px`;
    stages.forEach((s, i) => s.el.parentNode.classList.toggle('seen', all || pos >= pen.marks['s' + i].len - 2));
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const s = scrollY, goal = target(s);
    if (Math.abs(wantRadius - radius) > .15) { radius += (wantRadius - radius) * (1 - Math.exp(-dt * 7)); draw(); }
    if (still.matches) { pos = goal; smoke.k = smooth(s / (vh * .7)); if (!frame.once) { puff(2.4, .016); frame.once = 1; } }
    else {
      const d = goal - pos; pos = Math.abs(d) < .2 ? goal : pos + d * (1 - Math.exp(-dt * 6.5));
      const want = smooth(s / (smoke.sy * .72)); smoke.k += (want - smoke.k) * (1 - Math.exp(-dt * 6));
      if (s < smoke.sy) { clock += dt; puff(clock, dt); }
    }
    const t = (daily.value - 25) * 1.8; turn += (t - turn) * (1 - Math.exp(-dt * 6));
    paint(); requestAnimationFrame(frame);
  }

  /* ---------- calculator ---------- */
  const daily = $('#daily'), years = $('#years'), fmt = n => Math.round(n).toLocaleString('en-US');
  const shown = {};
  function count(el, to) {
    const c = shown[el.id] || (shown[el.id] = { v: +el.textContent.replace(/,/g, '') });
    cancelAnimationFrame(c.r); if (still.matches) { c.v = to; el.textContent = fmt(to); return; }
    const from = c.v, t0 = performance.now();
    const go = n => { const t = clamp((n - t0) / 480), e = 1 - Math.pow(1 - t, 3); c.v = mix(from, to, e); el.textContent = fmt(c.v); if (t < 1) c.r = requestAnimationFrame(go); };
    c.r = requestAnimationFrame(go);
  }
  const yearWord = n => n === 1 ? 'سنة وحدة' : n === 2 ? 'سنتين' : n <= 10 ? n + ' سنين' : n + ' سنة';
  function sums() {
    const d = +daily.value, y = +years.value;
    $('#dailyOut').textContent = d; $('#yearsOut').textContent = yearWord(y); $('#rYearsL').textContent = 'في ' + yearWord(y);
    daily.setAttribute('aria-valuetext', d + ' ريال'); years.setAttribute('aria-valuetext', yearWord(y));
    daily.style.setProperty('--f', (d - 5) / 95 * 100 + '%'); years.style.setProperty('--f', (y - 1) / 19 * 100 + '%');
    $$('[data-q]').forEach(b => b.classList.toggle('sel', +b.dataset.q === d));
    count($('#rMonth'), d * 30); count($('#rYear'), d * 365); count($('#rYears'), d * 365 * y);
    wantRadius = coinMax * mix(.8, 1, (d - 5) / 95);
  }
  daily.oninput = years.oninput = sums;
  $$('[data-q]').forEach(b => b.onclick = () => { daily.value = b.dataset.q; tap(); sums(); });

  const habits = $$('[data-habit]');
  function habit(h) {
    habits.forEach(b => { const on = b.dataset.habit === h; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    /* nothing is inhaled with pouches or soft drinks, and no health body gives them a recovery timeline */
    const noSmoke = h === 'soda' || h === 'dzrt';
    $('#organ').textContent = noSmoke ? 'جسمك' : 'الرئتين';
    $('#path').hidden = $('#linkPath').hidden = noSmoke;
    $('#pathNote').hidden = h === 'cig';
    $('[data-stage=co]').hidden = h === 'vape';
    $$('#stairs li:not([hidden])').forEach((li, i) => li.style.setProperty('--i', i));
    if (pen) { measure(); draw(); }
  }
  habits.forEach((b, i) => {
    b.onclick = () => { tap(); habit(b.dataset.habit); };
    b.onkeydown = e => { const s = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; if (!s) return; e.preventDefault(); const n = habits[(i + s + habits.length) % habits.length]; n.focus(); n.click(); };
  });

  /* ---------- sound, theme, notice ---------- */
  const tapS = new Audio('../site/assets/sfx/tap.mp3'); tapS.preload = 'none'; tapS.volume = .3;
  let loud = false; const tap = () => { if (loud) { tapS.currentTime = 0; tapS.play().catch(() => {}); } };
  $('#sound').onclick = e => { loud = !loud; const b = e.currentTarget; b.setAttribute('aria-pressed', loud); b.setAttribute('aria-label', loud ? 'إيقاف الأصوات' : 'تشغيل الأصوات'); tap(); };
  $('#theme').onclick = e => { tap(); const r = document.documentElement, light = r.dataset.theme !== 'light'; r.dataset.theme = light ? 'light' : 'dark'; $('meta[name=theme-color]').content = light ? '#F4F1EA' : '#141816'; $('meta[name=color-scheme]').content = light ? 'light' : 'dark'; e.currentTarget.setAttribute('aria-label', light ? 'التبديل إلى الوضع الداكن' : 'التبديل إلى الوضع الفاتح'); };
  let tt; $$('[data-soon]').forEach(b => b.onclick = () => { tap(); const t = $('#toast'); t.textContent = 'نافذة البداية تجي بعد ما تعتمد هذي العينة.'; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); });

  /* ---------- bar and reveals ---------- */
  let prev = 0;
  const onScroll = () => {
    const s = scrollY; bar.classList.toggle('down', s > 24);
    if (s < 80) bar.classList.remove('tuck'); else if (Math.abs(s - prev) > 6) bar.classList.toggle('tuck', s > prev);
    prev = s;
    const mid = s + innerHeight * .5;
    $$('.links a').forEach(a => { const t = $(a.getAttribute('href')), on = t && !t.hidden && t.offsetTop <= mid && t.offsetTop + t.offsetHeight > mid; a.classList.toggle('here', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', onScroll, { passive: true });
  bar.addEventListener('focusin', () => bar.classList.remove('tuck'));
  const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => { e.target.style.setProperty('--d', i); e.target.classList.add('in'); io.unobserve(e.target); }), { rootMargin: '0px 0px -12% 0px' });

  habit('cig'); sums();
  const rebuild = () => { measure(); draw(); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    rebuild(); onScroll(); $$('.rise').forEach(e => io.observe(e)); requestAnimationFrame(frame);
    new ResizeObserver(() => { radius = 0; rebuild(); }).observe(page);
    addEventListener('resize', rebuild);
  });
  window.__t = { get pos() { return pos; }, target, get keys() { return keys; }, get pen() { return pen; }, get spots() { return spots; } };
})();
