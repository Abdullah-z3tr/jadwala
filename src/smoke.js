/* Real smoke, drawn live. Two dozen filaments leave one point and are carried by a slowly turning wind:
   straight and close together at first, then they fold into veils and thin out. The pointer stirs the air. */
const P = new Uint8Array(512); { let s = 9; const a = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const G = Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * 6.2832), Math.sin(i / 16 * 6.2832)]);
/* smooth 2D noise with a moving third axis: the gradients themselves turn */
function noise(x, y, t) {
  const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, f = u * u * u * (u * (u * 6 - 15) + 10), g = v * v * v * (v * (v * 6 - 15) + 10);
  const d = (i, j) => { const h = P[(P[(X + i) & 255] + Y + j) & 511], q = G[h & 15], c = Math.cos(t * (.6 + (h >> 4) * .05)), s = Math.sin(t * (.6 + (h >> 4) * .05)); return (q[0] * c - q[1] * s) * (u - i) + (q[0] * s + q[1] * c) * (v - j); };
  const a = d(0, 0), b = d(1, 0), c = d(0, 1), e = d(1, 1), m = a + (b - a) * f; return m + (c + (e - c) * f - m) * g;
}
export function createSmoke({ n = 24, width = 3, rise = 58, life = 4.4, every = .075, spread = 1, fold = 46, alpha = .1, puff = null } = {}) {
  let rows = [], t = 0, due = 0; const pointer = { x: -1e4, y: 0, vx: 0, vy: 0 }, U = Array.from({ length: n }, (_, k) => k / (n - 1) * 2 - 1);
  return {
    pointer, clear() { rows = []; },
    get busy() { return rows.length > 0; },
    /* x, y: the source. on: 0..1 how much smoke leaves it now */
    step(dt, x, y, on = 1) {
      t += dt; due -= dt; const p = puff ? puff(t) : 1, go = on * p;
      if (due <= 0) { due = Math.max(0, due + every); const w = width * (.8 + .2 * Math.sin(t * 1.7)) * (puff ? .4 + .6 * p : 1); rows.unshift({ age: 0, on: go > .03 ? go : 0, turn: t * 1.35 + 1.1 * Math.sin(t * .47), p: U.map(u => [x + u * w / 2, y + u * u * w * .12]) }); }
      const s1 = 1 / 118, s2 = 1 / 46, e = 1.5;
      for (const r of rows) {
        r.age += dt; const k = r.age / life, up = rise * (1.12 - .5 * k), wild = Math.min(1, Math.max(0, (r.age - .2) / 1.4)) * spread;
        for (const q of r.p) {
          const a = q[0], b = q[1], w1 = 5200 * wild, w2 = 820 * wild * wild;
          const n1 = noise(a * s1, b * s1 + t * .12, t * .55), n2 = noise(a * s2 + 40, b * s2 + t * .2, t * .8);
          const vx = (noise(a * s1, (b + e) * s1 + t * .12, t * .55) - n1) / e * w1 + (noise(a * s2 + 40, (b + e) * s2 + t * .2, t * .8) - n2) / e * w2 * 1.6;
          const vy = -(noise((a + e) * s1, b * s1 + t * .12, t * .55) - n1) / e * w1 * .55 - (noise((a + e) * s2 + 40, b * s2 + t * .2, t * .8) - n2) / e * w2 * 1.3;
          const dx = a - pointer.x, dy = b - pointer.y, d2 = dx * dx + dy * dy, f = d2 < 6400 ? Math.exp(-d2 / 1500) : 0;
          q[0] += (vx + pointer.vx * f * .55) * dt; q[1] += (vy - up + pointer.vy * f * .35) * dt;
        }
      }
      while (rows.length && rows[rows.length - 1].age > life) rows.pop();
      pointer.vx *= Math.exp(-dt * 5); pointer.vy *= Math.exp(-dt * 5);
    },
    draw(c, colour = [214, 222, 217], power = 1) {
      const m = rows.length; if (m < 3) return; c.lineJoin = 'round'; c.lineCap = 'round';
      /* the filaments are the threads of one veil that turns as it climbs: they part, and close again */
      const X = rows.map(r => { const a = r.age / life, w = fold * spread * a ** 1.35; return U.map((u, k) => { const s = r.turn + u * 1.35 + a * 4.6; return [r.p[k][0] + u * w * Math.sin(s), r.p[k][1] + u * w * .2 * Math.cos(s * 1.2)]; }); });
      /* how thick the smoke is at each height, as one gradient, so a filament has no joints */
      const mid = X.map(r => r[n >> 1][1]), y0 = mid[0], y1 = Math.min(...mid) - 1, dim = [], S = 16;
      for (let i = 0; i <= S; i++) { const y = y0 + (y1 - y0) * i / S; let j = 0; while (j < m - 2 && mid[j + 1] > y) j++; const f = Math.min(1, Math.max(0, (mid[j] - y) / ((mid[j] - mid[j + 1]) || 1))), a = (rows[j].age + (rows[j + 1].age - rows[j].age) * f) / life, on = rows[j].on + (rows[j + 1].on - rows[j].on) * f; dim.push(Math.min(1, a * 11) * Math.max(0, 1 - a) ** 1.5 * on); }
      for (const [w, a, skip] of [[11, .13, 3], [3.6, .36, 2], [1.1, 1, 1]]) {
        const grad = c.createLinearGradient(0, y0, 0, y1); dim.forEach((d, i) => grad.addColorStop(i / S, `rgba(${colour[0]},${colour[1]},${colour[2]},${(d * a * alpha * power).toFixed(4)})`));
        c.strokeStyle = grad; c.lineWidth = w;
        for (let k = (skip - 1) >> 1; k < n; k += skip) { c.beginPath(); c.moveTo(X[0][k][0], X[0][k][1]); for (let j = 1; j < m - 1; j++) { const u = X[j][k], v = X[j + 1][k]; c.quadraticCurveTo(u[0], u[1], (u[0] + v[0]) / 2, (u[1] + v[1]) / 2); } c.stroke(); }
      }
    },
  };
}

/* Hanging smoke, made once: a few torn veils as see-through pictures. "tint" gives them the colour of the page */
let made = null;
export function veils() {
  if (made) return made; const W = 288, H = 144; made = [3.1, 11.7, 23.9].map(k => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = i / W, v = j / H, ex = 1 - (u * 2 - 1) ** 2, ey = 1 - (v * 2 - 1) ** 2, edge = ex * ex * ey * ey; if (edge < .004) continue;
      const p = u * 3.4 + k, q = v * 2.1 + k * .7, a = noise(p, q, k) * 1.5, b = noise(p + 5.2, q + 1.3, k + 2) * 1.2, n = noise(p + a, q * 1.6 + b, k) + .5 * noise((p + a) * 2.1, (q * 1.7 + b) * 2.1, k + 1) + .25 * noise((p + b) * 4.3, (q * 1.9 + a) * 4.3, k + 3), t = Math.min(1, Math.max(0, (n + .30) / .85)), s = t * t * (3 - 2 * t);
      const o = (j * W + i) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255 * s * Math.min(1, edge * 1.7);
    }
    x.putImageData(im, 0, 0); return c;
  }); return made;
}
export const tint = (from, rgb) => { const c = document.createElement('canvas'); c.width = from.width; c.height = from.height; const x = c.getContext('2d'); x.drawImage(from, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = rgb[0] === '#' ? rgb : `rgb(${rgb})`; x.fillRect(0, 0, c.width, c.height); return c; };
