/* The smoke thread. It is measured from the page itself: every <i class="knot" data-k="..."> is a point
   it passes through, in reading order, so phone and desktop share one engine.
   data-k: source (start) | go (pass, rests there) | coin | days (the .bead of each day, one under the other) | stage (stairs) | curl (a loose loop, like a flourish of the pen) */
const NS = 'http://www.w3.org/2000/svg';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
export const mix = (a, b, t) => a + (b - a) * t;
export const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

/* the ground at the foot of the page: how far (px) the land dips below its own top, u = 0 at the left edge, 1 at the right */
export const LAND = 74, landY = u => 30 - 13 * Math.sin(u * 8.2 + .5) - 6 * Math.sin(u * 15 + 2);
/* a smooth line through points */
export function ribbon(P) {
  let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c;
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}

/* draws path commands and keeps a length table, so the dot never needs getPointAtLength */
class Pen {
  constructor(x, y) { this.x = x; this.y = y; this.len = 0; this.pts = [[x, y, 0]]; this.parts = []; this.marks = new Map(); this.cut(); }
  cut(name = '') {
    if (this.part && this.part.end === this.part.start) this.parts.pop();
    this.part = { name, d: `M${this.x.toFixed(2)} ${this.y.toFixed(2)}`, start: this.len, end: this.len, top: this.y, bot: this.y };
    this.parts.push(this.part); return this;
  }
  to(x, y) {
    this.len += Math.hypot(x - this.x, y - this.y); this.x = x; this.y = y; this.pts.push([x, y, this.len]);
    const p = this.part; p.end = this.len; p.top = Math.min(p.top, y); p.bot = Math.max(p.bot, y);
  }
  line(x, y) { this.part.d += `L${x.toFixed(2)} ${y.toFixed(2)}`; this.to(x, y); return this; }
  curve(a, b, c, d, x, y, n = 44) {
    const x0 = this.x, y0 = this.y;
    this.part.d += `C${[a, b, c, d, x, y].map(v => v.toFixed(2)).join(' ')}`;
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; this.to(u*u*u*x0 + 3*u*u*t*a + 3*u*t*t*c + t*t*t*x, u*u*u*y0 + 3*u*u*t*b + 3*u*t*t*d + t*t*t*y); }
    return this;
  }
  /* quarter turn: first along the current direction (v = leaves vertically), then across */
  bend(x, y, v) { const k = .5523, x0 = this.x, y0 = this.y; return v ? this.curve(x0, y0 + (y - y0) * k, x - (x - x0) * k, y, x, y, 10) : this.curve(x0 + (x - x0) * k, y0, x, y - (y - y0) * k, x, y, 10); }
  /* down to a point, leaving and arriving vertically. A small side step happens only at the end */
  fall(x, y, lead = 0) {
    const dx = Math.abs(x - this.x);
    if (dx < .5 || y <= this.y) return this.line(x, y);
    if (lead && y - this.y > lead && dx < 80) this.line(this.x, y - lead);
    const h = (y - this.y) * .5; return this.curve(this.x, this.y + h, x, y - h, x, y);
  }
  coin(r) {
    const cx = this.x - r, cy = this.y, R = r.toFixed(2);
    this.part.d += `A${R} ${R} 0 0 1 ${(cx - r).toFixed(2)} ${cy.toFixed(2)}A${R} ${R} 0 0 1 ${(cx + r).toFixed(2)} ${cy.toFixed(2)}`;
    for (let i = 1; i <= 96; i++) { const a = i / 96 * Math.PI * 2; this.to(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    return this;
  }
  /* once around to the left while it keeps sinking, then on its way */
  curl(r) {
    const x0 = this.x, y0 = this.y;
    for (let i = 1; i <= 72; i++) { const u = i / 72, a = u * Math.PI * 2, o = 1 - .12 * Math.sin(a / 2); this.line(x0 - r * o * (1 - Math.cos(a)), y0 + r * .9 * Math.sin(a) + r * .8 * smooth(u)); }
    return this;
  }
  stair(x, y, tread) {
    const r = Math.min(14, (this.x - x) / 2);
    this.line(this.x, tread - r).bend(this.x - r, tread, true);
    if (this.x - x > r + .5) this.line(x + r, tread);
    return this.bend(x, tread + r, false).line(x, y);
  }
  mark(n, stop) { this.marks.set(n, { len: this.len, y: this.y, stop }); return this; }
  at(len) {
    const p = this.pts; let a = 0, b = p.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; p[m][2] <= len ? a = m : b = m; }
    const t = clamp((len - p[a][2]) / ((p[b][2] - p[a][2]) || 1));
    return [mix(p[a][0], p[b][0], t), mix(p[a][1], p[b][1], t)];
  }
}

export function createThread({ page, host, dot, title }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const opt = { coin: .84, turn: 0, stage: -1 };           /* coin 0..1, coin turn in degrees, reached recovery stage */
  let W = 0, vh = 0, maxS = 1, knots = [], pen = null, keys = [], stops = [], parts = [], stages = [];
  let radius = 0, coinBox = 0, coinAt = null, turn = 0, pos = 0, last = 0, clock = 0, raf = 0, dead = false, hopAt = -1e9, hopH = 30, nearest = -1;

  const smokeSvg = svgEl('svg', { class: 'smoke' }), grad = svgEl('linearGradient', { id: 'smokeFade', gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0 });
  [[0, 1], [.62, 1], [1, 0]].forEach(([o, a]) => grad.append(svgEl('stop', { offset: o, 'stop-opacity': a })));
  const defs = svgEl('defs'), smokePath = svgEl('path', { stroke: 'url(#smokeFade)' }); defs.append(grad); smokeSvg.append(defs, smokePath); host.append(smokeSvg);
  const rim = svgEl('circle', { class: 'rim' }), ring = document.createElement('i'); dot.append(ring);
  let speed = 0, vel = 0, before = 0, moved = false, idle = 0, seenAt = 0, hits = [], fars = [];

  /* where an element really sits, ignoring the 16px it is shifted by before it appears */
  const place = el => { let x = 0, y = 0, e = el; while (e && e !== page) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y }; };
  const wide = () => innerWidth >= 860;

  function measure() {
    W = page.clientWidth; vh = innerHeight; maxS = Math.max(1, document.documentElement.scrollHeight - vh);
    knots = [...page.querySelectorAll('.knot')].filter(k => k.offsetParent).map(k => ({ el: k, k: k.dataset.k, n: k.dataset.n, ...place(k) }));
    const c = page.querySelector('[data-coin]');
    if (c) { const b = c.offsetWidth / 2, p = place(c); if (b !== coinBox) { coinBox = b; radius = 0; } coinAt = { x: p.x + b, y: p.y + c.offsetHeight / 2 }; }
    fars = [...page.querySelectorAll('.far')].filter(e => e.offsetParent).map(e => ({ el: e, mid: place(e).y + e.offsetHeight / 2, d: +e.dataset.depth }));
    const s = knots[0]; smoke.sx = s.x; smoke.sy = s.y; smoke.textTop = place(title).y;
    grad.setAttribute('y1', s.y); grad.setAttribute('y2', wide() ? 64 : 96);
    smokeSvg.setAttribute('width', W); smokeSvg.setAttribute('height', s.y);
  }
  const wantRadius = () => coinBox * mix(.8, 1, opt.coin);

  /* remember the dot as "between these two marks", so a rebuild never makes it jump */
  const where = () => {
    if (!pen) return null;
    const m = [...pen.marks]; let i = 0; while (i < m.length - 2 && m[i + 1][1].len <= pos) i++;
    return { a: m[i][0], b: m[i + 1][0], t: clamp((pos - m[i][1].len) / ((m[i + 1][1].len - m[i][1].len) || 1)) };
  };

  function draw() {
    const keep = where(); if (!radius) radius = wantRadius();
    pen = new Pen(knots[0].x, knots[0].y); pen.mark('source'); stages = []; hits = [];
    for (const q of knots.slice(1)) {
      if (q.k === 'go') { pen.fall(q.x, q.y, 120).mark(q.n, q.el.dataset.rest !== '0'); if (q.el.dataset.hit !== '1') hits.push([q.el, pen.len, q.y]); pen.cut(); }
      else if (q.k === 'ground') {
        const y = u => q.y + landY(u), r = 26, x0 = q.x - r, u0 = x0 / W; pen.fall(q.x, y(u0) - r, 90); pen.cut('land'); pen.mark('landIn').bend(x0, y(u0), true);
        for (let i = 1, n = Math.ceil(x0 / 7); i <= n; i++) { const u = u0 * (1 - i / n), x = u * W - (i === n ? 6 : 0); pen.line(x, y(u)); if (u <= .44 && !pen.marks.has('home')) pen.mark('home'); }
      }
      else if (q.k === 'curl') { pen.fall(q.x, q.y, 60).mark('curlIn').curl(wide() ? 34 : 21).mark('curlOut'); }
      else if (q.k === 'coin') { pen.fall(coinAt.x + radius, coinAt.y, coinBox + 70); pen.mark('coinIn').coin(radius).mark('coinOut'); }
      else if (q.k === 'days') { /* the week stands upright: one bead a day, and a rest at today */
        const beads = [...q.el.parentNode.querySelectorAll('.bead')].map(b => ({ y: place(b).y + b.offsetHeight / 2, today: b.dataset.today === '1' }));
        pen.fall(q.x, beads[0].y, 60).mark('weekIn'); beads.forEach(b => { pen.line(q.x, b.y); if (b.today) pen.mark('today'); }); pen.mark('weekOut'); pen.cut();
      }
      else if (q.k === 'week') {
        const lane = pen.x, y = q.y, beads = [...q.el.parentNode.querySelectorAll('.bead')].map(b => ({ x: place(b).x + b.offsetWidth / 2, today: b.dataset.today === '1' }));
        const end = beads[6].x - 2, r = clamp(end - 6, 14, 24);
        pen.cut(); pen.line(lane, y - r).mark('weekIn').bend(lane - r, y, true);
        beads.forEach(b => { pen.line(b.x, y); if (b.today) pen.mark('today'); });
        pen.line(end, y).curve(end - r * 1.33, y, end - r * 1.33, y + 2 * r, end, y + 2 * r, 20).line(lane - r, y + 2 * r).bend(lane, y + 3 * r, false).mark('weekOut'); pen.cut();
      } else if (q.k === 'stage') {
        if (!stages.length) { pen.fall(q.x, q.y, 60); pen.cut('stairs'); } else pen.stair(q.x, q.y, q.y - 46);
        pen.mark('s' + stages.length); stages.push(q);
        /* straight down past the words and the drawing of the last stage before it turns away */
        if (q.el.dataset.last) { pen.cut(); const li = q.el.closest('li'); pen.line(pen.x, place(li).y + li.offsetHeight + 14); }
      }
    }
    if (pen.part.start === pen.part.end && pen.parts.length > 1) pen.parts.pop();

    /* one small svg per stretch, so only the part on screen is repainted */
    while (parts.length < pen.parts.length) {
      const svg = svgEl('svg'), track = svgEl('path', { class: 'track' }), p = svgEl('path'), glow = svgEl('path', { class: 'glow' });
      svg.append(track, p, glow); host.append(svg); parts.push({ svg, p, track, glow });
    }
    parts.forEach((q, i) => {
      const c = pen.parts[i]; q.svg.style.display = c ? '' : 'none'; if (!c) return;
      const top = Math.floor(c.top - 6), h = Math.ceil(c.bot - c.top + 12), len = c.end - c.start;
      q.svg.style.top = top + 'px'; q.svg.setAttribute('width', W); q.svg.setAttribute('height', h); q.svg.setAttribute('viewBox', `0 ${top} ${W} ${h}`);
      q.p.setAttribute('d', c.d); q.p.setAttribute('pathLength', len.toFixed(2)); q.p.style.strokeDasharray = `${len.toFixed(2)} ${(len + 60).toFixed(2)}`;
      q.glow.setAttribute('d', c.d); q.glow.setAttribute('pathLength', len.toFixed(2)); q.lit = 0; q.glow.style.opacity = 0;
      c.name === 'stairs' ? q.track.setAttribute('d', c.d) : q.track.removeAttribute('d');
      q.start = c.start; q.len = len; q.shown = -1;
    });
    const m = pen.marks, ci = m.get('coinIn');
    if (ci) {
      const at = parts[pen.parts.findIndex(c => c.start <= ci.len && c.end > ci.len)].svg; if (rim.parentNode !== at) at.append(rim);
      const rr = radius - 8, seg = Math.PI * 2 * rr / 72;
      rim.setAttribute('cx', coinAt.x); rim.setAttribute('cy', coinAt.y); rim.setAttribute('r', rr); rim.style.strokeDasharray = `1.5 ${seg - 1.5}`; rim.style.transformOrigin = `${coinAt.x}px ${coinAt.y}px`;
    }

    /* scroll position -> length on the thread, with a rest at every stop */
    const f = vh * .56, K = [[0, 0], [vh * .04, 0]], last = 's' + (stages.length - 1), here = opt.stage >= 0 && opt.stage < stages.length ? 's' + opt.stage : null; let past = false;
    for (const [n, q] of m) {
      const s = q.y - f;
      if (n === 'source' || n === 'weekIn' || n === 'landIn') continue;
      if (n === 'coinIn') K.push([s - .2 * vh, q.len]);
      else if (n === 'curlIn') K.push([s - .1 * vh, q.len]);
      else if (n === 'curlOut') K.push([s + .08 * vh, q.len]);
      else if (n === 'coinOut') K.push([s + .13 * vh, q.len], [s + .22 * vh, q.len]);
      else if (n === 'today') { const a = m.get('weekIn'); K.push([s - .24 * vh, a.len], [s - .12 * vh, q.len], [s + .3 * vh, q.len]); }
      else if (n === 'weekOut') K.push([s + .34 * vh, q.len]);
      else if (/^s\d/.test(n)) {
        if (past) { if (n === last) K.push([s + .3 * vh, q.len]); continue; }
        if (n === here) { K.push([s - .04 * vh, q.len], [m.get(last).y - f + .1 * vh, q.len]); past = true; if (n === last) K.push([s + .12 * vh, q.len]); }
        else K.push([s - .035 * vh, q.len], [s + .035 * vh, q.len]);
      } else q.stop ? K.push([s - .05 * vh, q.len], [s + .07 * vh, q.len]) : K.push([s, q.len]);
    }
    for (let i = 1; i < K.length; i++) K[i][0] = Math.max(K[i][0], K[i - 1][0] + 1);
    for (let i = K.length - 1, cap = maxS - 2; i > 0 && cap > 0; i--, cap -= 2) K[i][0] = Math.min(K[i][0], cap);
    keys = K; stops = K.filter((k, i) => i && k[1] === K[i - 1][1]).map(k => k[1]);
    const a = keep && m.get(keep.a), b = keep && m.get(keep.b);
    pos = a && b ? mix(a.len, b.len, keep.t) : target(scrollY);
  }
  function target(s) {
    if (s <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) { const [a, la] = keys[i - 1], [b, lb] = keys[i]; return la === lb ? la : mix(la, lb, smooth((s - a) / (b - a))); }
    return keys[keys.length - 1][1];
  }

  /* ---------- smoke ---------- */
  const N = 46, push = Array.from({ length: N + 1 }, () => [0, 0]), finger = { x: -999, y: -999, on: 0 }, smoke = { sx: 0, sy: 1, textTop: 0, k: 0 };
  function puff(t, dt) {
    const { sx, sy, textTop, k } = smoke, w = wide(), live = 1 - k, P = [], low = w ? 46 : 9, high = w ? 92 : 62, shift = w ? 10 : Math.min(150, W * .36);
    for (let i = 0; i <= N; i++) {
      const u = i / N, y0 = sy * (1 - u * 1.02), open = w ? smooth(u * 1.5) : smooth((textTop - 6 - y0) / 130);
      const A = live * mix(low, high, open) * smooth(u * 4.2) * (1 + .12 * Math.sin(t * .21)), a = u * (w ? 8 : 9.5) - t * .52, b = u * (w ? 14 : 16) - t * .81 + 1.7;
      const x = sx - live * shift * open + A * (Math.sin(a) * .74 + Math.sin(b) * .26), y = y0 + A * open * .2 * Math.cos(a + .5) + A * .1 * Math.cos(b);
      const q = push[i], dx = x - finger.x, dy = y - finger.y, d = Math.hypot(dx, dy) || 1, R = w ? 150 : 110;
      const f = finger.on && d < R ? Math.pow(1 - d / R, 2) * 64 * live * smooth(u * 6) : 0, g = 1 - Math.exp(-dt * (f ? 7 : 1.8));
      q[0] += (dx / d * f - q[0]) * g; q[1] += (dy / d * f * .6 - q[1]) * g; P.push([x + q[0], y + q[1]]);
    }
    smokePath.setAttribute('d', ribbon(P));
  }
  const touch = e => { const p = e.touches ? e.touches[0] : e; if (p) { finger.x = p.clientX - page.getBoundingClientRect().left; finger.y = p.clientY + scrollY; finger.on = 1; } };
  const lift = () => { finger.on = 0; };

  /* ---------- frame ---------- */
  function paint(now) {
    const all = still.matches;
    parts.forEach((q, i) => {
      if (!pen.parts[i]) return;
      /* the ground runs ahead of the dot */ const land = pen.parts[i].name === 'land', n = all ? q.len : land ? q.len * clamp((pos - q.start) / (pen.marks.get('home').len - q.start)) : clamp(pos - q.start, 0, q.len); if (Math.abs(n - q.shown) < .05) return;
      q.shown = n; q.p.style.strokeDashoffset = (q.len - n).toFixed(2); q.p.style.visibility = n < .5 ? 'hidden' : 'visible';
    });
    /* a green light trails behind the dot while it runs, and the dot leans into its speed */
    const fast = clamp(Math.abs(speed) / 900), tail = 24 + 150 * fast, back = speed < 0 ? pos : pos - tail, on = all ? 0 : smooth((fast - .04) / .3) * .85;
    parts.forEach((q, i) => {
      if (!pen.parts[i]) return; const near = on > .01 && back < q.start + q.len && back + tail > q.start;
      if (near) { q.glow.style.strokeDasharray = `${tail.toFixed(1)} 99999`; q.glow.style.strokeDashoffset = (q.start - back).toFixed(1); q.glow.style.opacity = on.toFixed(3); q.lit = 1; } else if (q.lit) { q.lit = 0; q.glow.style.opacity = 0; }
    });
    for (let i = hits.length - 1; i >= 0; i--) if (all || pos >= hits[i][1] - 3) { hits[i][0].dataset.hit = '1'; hits.splice(i, 1); }
    const [x, y] = pen.at(pos), h = (now - hopAt) / 560; let up = 0, sx = 1, sy = 1;
    if (h >= 0 && h < 1) { up = -hopH * 4 * h * (1 - h); sy = 1 + .0054 * hopH * Math.sin(h * Math.PI * 2 + .6); sx = 2 - sy; }
    let lean = ''; if (!all && fast > .03) { const p = pen.at(pos - 3), n = pen.at(pos + 3); lean = ` rotate(${Math.atan2(n[1] - p[1], n[0] - p[0]).toFixed(3)}rad) scale(${(1 + .34 * fast).toFixed(3)},${(1 - .2 * fast).toFixed(3)})`; }
    dot.style.transform = `translate3d(${x.toFixed(2)}px,${(y + up).toFixed(2)}px,0) scale(${sx.toFixed(3)},${sy.toFixed(3)})${lean}`;
    const a = pen.marks.get('coinIn'), b = pen.marks.get('coinOut');
    if (a) { const c = all ? 1 : clamp((pos - a.len) / (b.len - a.len)); rim.style.opacity = (c * .5).toFixed(3); rim.style.transform = `rotate(${(turn + (1 - c) * -40).toFixed(2)}deg)`; }
    stages.forEach((s, i) => { const on = all || i <= opt.stage || pos >= pen.marks.get('s' + i).len - 2 ? '1' : '0'; if (s.el.parentNode.dataset.seen !== on) s.el.parentNode.dataset.seen = on; });
  }
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame); if (!pen) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016), s = scrollY, goal = target(s); last = now;
    const want = wantRadius(); if (Math.abs(want - radius) > .15) { radius = still.matches ? want : radius + (want - radius) * (1 - Math.exp(-dt * 7)); draw(); }
    if (still.matches) {
      let best = 0; stops.forEach((l, i) => { if (Math.abs(l - goal) < Math.abs(stops[best] - goal)) best = i; });
      if (best !== nearest) { nearest = best; dot.style.opacity = 0; setTimeout(() => { pos = stops[best]; dot.style.opacity = 1; }, 220); }
      turn = opt.turn; if (!frame.once) { puff(2.4, .016); frame.once = 1; }
    } else {
      /* a spring that never swings: a long way to go starts as softly as it ends */
      before = pos; const d = pos - goal, w = 9.5, e = Math.exp(-w * dt), c = vel + w * d; pos = goal + (d + c * dt) * e; vel = (vel - w * c * dt) * e; if (Math.abs(pos - goal) < .1 && Math.abs(vel) < 2) { pos = goal; vel = 0; }
      speed += ((pos - before) / Math.max(dt, .008) - speed) * (1 - Math.exp(-dt * 12)); if (Math.abs(speed) > 90) moved = true;
      if (moved && Math.abs(goal - pos) < .6 && stops.some(l => Math.abs(l - pos) < 1.5)) { moved = false; ring.animate([{ transform: 'scale(1)', opacity: .7 }, { transform: 'scale(4.2)', opacity: 0 }], { duration: 1200, easing: 'cubic-bezier(.2,.7,.3,1)' }); }
      for (const f of fars) { const off = s + vh / 2 - f.mid; if (Math.abs(off) < vh * 1.3) f.el.style.transform = `translate3d(0,${(off * f.d).toFixed(1)}px,0)`; }
      smoke.k += (smooth(s / (smoke.sy * .72)) - smoke.k) * (1 - Math.exp(-dt * 6)); turn += (opt.turn - turn) * (1 - Math.exp(-dt * 6));
      if (s < smoke.sy) { clock += dt; puff(clock, dt); }
    }
    /* the reader stopped with a drawing in view that the thread has not reached: let it draw itself, top one first */
    idle = s === seenAt && Math.abs(pos - goal) < .6 ? idle + dt : 0; seenAt = s;
    if (idle > .6) { const i = hits.findIndex(q => q[2] > s + vh * .12 && q[2] < s + vh * .84); if (i >= 0) { hits[i][0].dataset.hit = '1'; hits.splice(i, 1); idle = .2; } }
    paint(now);
  }

  /* follow every block on the page: one of them can grow while the page keeps its height */
  const watched = new WeakSet();
  const refresh = () => { if (dead) return; page.querySelectorAll('.rise, section, .fold').forEach(e => { if (!watched.has(e)) { watched.add(e); ro.observe(e); } }); measure(); draw(); };
  const on = (t, n, f) => { t.addEventListener(n, f, { passive: true }); return () => t.removeEventListener(n, f); };
  const off = [on(window, 'pointermove', touch), on(window, 'touchmove', touch), on(window, 'pointercancel', lift), on(window, 'touchend', lift), on(window, 'blur', lift), on(document.documentElement, 'mouseleave', lift), on(window, 'resize', refresh)];
  const ro = new ResizeObserver(refresh); ro.observe(page);
  refresh(); raf = requestAnimationFrame(frame);
  return {
    refresh, hop: (h = 30) => { if (!still.matches) { hopH = h; hopAt = performance.now(); } },
    set(o) { const stage = opt.stage; Object.assign(opt, o); if (o.stage !== undefined && o.stage !== stage && pen) draw(); },
    stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); off.forEach(f => f()); host.replaceChildren(); },
    get debug() { return { pos, keys, marks: [...pen.marks], maxS, radius }; },
  };
}
