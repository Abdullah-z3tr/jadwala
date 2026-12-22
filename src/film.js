/* The film behind the explainer: one table-top world with six stops along the thread. The green ball rolls from stop to stop and the camera goes with it. Nothing else travels, so every scene stays easy to read.
   One unit is a little less than the height of a cigarette pack as it stands here. x grows to the left, the way Arabic reads, y goes up, z goes away from the reader. No page code here. */
import { clamp, mix, smooth } from './thread.js';
import { CROP, SHEET, addSmoke, fit, inks } from './play.js';
import { createSmoke } from './smoke.js';
import { HABITS } from './logic.js';

const TAU = Math.PI * 2, BALL = .15, GAP = 9, FAR = 6.5, GO = 1.9, NF = 24, SIDE = 1.047;
const span = (t, a, b) => clamp((t - a) / (b - a)), out3 = v => 1 - (1 - clamp(v)) ** 3, swing = v => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); }, hop = (v, h) => 4 * h * v * (1 - v), fade = (t, a, b, k = .35) => smooth((t - a) / k) * (1 - smooth((t - b) / k));

/* Every picture: its file, how many pixels make one of its own units, and the pixel that stands on the table */
const PIC = { plate: { u: 255.7, x: 500, y: 180 }, stairs: { u: 222.5, x: 495.5, y: 530 }, stamp: { u: 253.5, x: 180, y: 445 }, card: { u: 438.3, x: 750, y: 300 }, push: { u: 200.4, x: 230, y: 226, w: 460, h: 340, cols: 4 }, jar: { u: 234.7, x: 150, y: 302, w: 300, h: 400, cols: 6 } };
const TURN = { cig: { u: 116.1, y: 292.6, h: 2.32, size: .56 }, vape: { u: 118, y: 317.5, h: 2.55, size: .58 }, shisha: { u: 94.7, y: 310.7, h: 3.02, size: .56 }, dzrt: { u: 115.4, y: 279.2, h: 1.72, size: .64, w: 404 }, soda: { u: 126.3, y: 309.5, h: 2.42, size: .54 } };
/* where the smoke leaves each habit, in its own units [x, y, z towards the reader], and how it behaves. One smoke pixel is a hundredth of a unit */
const FUME = {
  cig: [[.43, .1, .97], { n: 16, width: 2.4, rise: 46, life: 3.6, fold: 26, every: .1, alpha: .2 }],
  shisha: [[0, 3.0, 0], { n: 18, width: 20, rise: 26, life: 3.1, fold: 30, every: .1, alpha: .12 }],
  vape: [[0, 2.55, 0], { n: 18, width: 8, rise: 36, life: 3.2, fold: 46, every: .1, alpha: .14, puff: t => { const u = t % 4.6; return clamp(smooth(u / .3) - smooth((u - 1.5) / .8)); } }],
};
const RINGS = [1312, 1118.5, 938, 749.5, 560, 380.5, 188], SLIP = 3;

export const sceneNeeds = habit => [['plate', 'turn-' + habit], ['turn-' + habit], ['stairs'], ['card', 'stamp'], ['push'], ['jar']];

export function createFilm({ habit, daily, dark, font, sar, calm = false, asset = 'img/' }) {
  const ink = inks(dark), order = (() => { const i = HABITS.indexOf(habit); return HABITS.map((_, k) => HABITS[(i + 1 + k) % HABITS.length]); })(), bg = dark ? '20,24,22' : '244,241,234', art = {}, pics = {}, born = {}, soft = {}, still = {}, riyal = sar ? new Path2D(sar) : null;
  const V = { W: 0, H: 0, d: 1, R: { y: 0, h: 1 } }, cam = { cx: 0, s: 100, cy: 1.62, gy: 300 }, me = { x: -6, y: 0, z: 0, spin: 0, bob: 0, vb: 0, air: false, vy: 0 }, times = [0, 0, 0, 0, 0, 0], events = [], bits = [];
  const eye = { x: 0, y: 0, on: 0 }, drift = { x: 0, y: 0 }; let at = 0, prev = 0, u = 1, clock = 0, clear = .1, from = null, camFrom = null, hot = -1, fume = null, fumeOf = '', fumeAt = null, lastStamp = -1, dead = false, first = true, twang = { a: 0, t: 9, x: 0 };

  /* ---------- pictures ---------- */
  const get = name => pics[name] || (pics[name] = new Promise(ok => { const im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { art[name] = im; born[name] = clock; ok(); }); im.onerror = () => ok(); im.src = asset + (name === 'game' || name.length < 7 && CROP[name] ? name : name.startsWith('turn-') ? name : 'film-' + name) + '.avif'; }));
  const later = async i => { const list = sceneNeeds(habit); for (const n of list[i]) await get(n); };
  (async () => {
    await Promise.all([get('game').then(() => { art.sheet = art.game; }), get('plate'), get('turn-' + order[0])]);
    for (const h of [habit, ...order.slice(1)]) { if (dead) return; await get('turn-' + h); } for (const i of [1, 2, 3, 4, 5]) { if (dead) return; await later(i); }
  })();
  const ready = i => sceneNeeds(habit)[i].every(n => art[n] || n === 'turn-' + habit && i === 0 && art['turn-' + order[0]]);
  const seen = n => art[n] ? calm ? 1 : smooth((clock - born[n]) / .45) : 0;
  const blurred = (name, r) => { const k = name + r.join(); return soft[k] || (soft[k] = fit(art[name], [r[0], r[1], r[0] + r[2], r[1] + r[3]], 44)); };

  /* ---------- the camera ---------- */
  const P = (x, y, z = 0) => { const s = cam.s * FAR / (FAR + z); return [V.W / 2 - (x - cam.cx) * s, cam.gy - cam.cy * cam.s + (cam.cy - y) * s, s]; };
  const flatness = () => cam.cy / Math.hypot(cam.cy, FAR), half = () => V.W / 2 / cam.s;
  let c = null, list = [];
  const push = (z, f) => list.push([z, f]);
  const put = (img, r, sp, size, x, y, z, a = 1, k = [1, 1], turn = 0) => {
    if (a <= .004) return; const [X, Y, s] = P(x, y, z), q = s * size / sp.u; if (X + r[2] * q < -40 || X - r[2] * q > V.W + 40) return;
    c.save(); c.globalAlpha = a; c.translate(X, Y); if (turn) c.rotate(turn); c.scale(q * k[0], q * k[1]); c.drawImage(img, r[0], r[1], r[2], r[3], -sp.x, -sp.y, r[2], r[3]); c.restore();
  };
  const frame = (sp, i) => [i % sp.cols * sp.w, Math.floor(i / sp.cols) * sp.h, sp.w, sp.h];
  const shade = (x, z, r, a) => { const [X, Y, s] = P(x, 0, z), h = r * flatness(); c.globalAlpha = a; c.drawImage(dim, X - r * s, Y - h * s, r * 2 * s, h * 2 * s); };
  const pool = (x, z, r, a) => { const [X, Y, s] = P(x, 0, z), h = r * flatness(); c.globalAlpha = a; c.drawImage(ink.glow, X - r * s, Y - h * s, r * 2 * s, h * 2 * s); };
  const dim = (() => { const e = document.createElement('canvas'); e.width = e.height = 96; const x = e.getContext('2d'), g = x.createRadialGradient(48, 48, 1, 48, 48, 48); for (const [p, a] of [[0, .9], [.3, .55], [.62, .16], [1, 0]]) g.addColorStop(p, `rgba(0,0,0,${a})`); x.fillStyle = g; x.fillRect(0, 0, 96, 96); return e; })();

  /* words painted in the picture: numbers, with the official riyal symbol when it is money */
  const say = (text, x, y, z, size, { a = 1, weight = 600, money = false, colour = ink.tx, max = 74, min = 13 } = {}) => {
    if (a <= .01) return; const [X, Y, s] = P(x, y, z), px = clamp(size * s, min, max); c.save(); c.globalAlpha = a; c.shadowColor = `rgba(${bg},.9)`; c.shadowBlur = px * .5; c.fillStyle = colour; c.font = `${weight} ${px}px ${font}`; c.textBaseline = 'middle'; c.direction = 'rtl'; c.textAlign = 'left'; const w = c.measureText(text).width, sw = money && riyal ? px * .62 : 0, gap = sw ? px * .2 : 0, L = X - (w + sw + gap) / 2;
    c.fillText(text, L + sw + gap, Y); if (sw) { c.translate(L, Y - px * .37); const q = sw / 1124; c.scale(q, q); c.fill(riyal); } c.restore();
  };
  const num = n => Math.round(n).toLocaleString('en-US');

  /* ---------- small things ---------- */
  const rnd = (() => { let s = 4217; return () => { s = s * 16807 % 2147483647; return s / 2147483647; }; })();
  const puff = (x, y, z, n, kind = 'smoke', power = 1) => { if (calm) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = (.35 + rnd() * .65) * power; bits.push({ x, y, z, vx: Math.cos(a) * .5 * q, vy: Math.abs(Math.sin(a)) * .5 * q + (kind === 'smoke' ? .12 : .3) * power, r: kind === 'smoke' ? .05 + rnd() * .06 : .012 + rnd() * .012, age: 0, life: (kind === 'smoke' ? .8 : .5) + rnd() * .5, kind }); } };
  /* one habit, turned by "a" (minus: it looks to the left of the picture) */
  const thing = (h, a, x, y, z, { alpha = 1, blur = 0, scale = 1 } = {}) => {
    const T = TURN[h], name = 'turn-' + h, size = T.size * scale, fw = T.w || 300, sp = { u: T.u, x: fw / 2, y: T.y };
    if (!art[name]) { const p = art[h]; if (!p) { get(h); return; } const b = still[h] || (still[h] = fit(p, CROP[h], 340)); put(b, [0, 0, b.width, b.height], { u: b.height / T.h, x: b.width / 2, y: b.height }, size, x, y, z, alpha * seen(h) * (1 - blur)); return; }
    const f = clamp((a / SIDE + 1) / 2) * (NF - 1), i = Math.min(NF - 2, Math.floor(f)), v = f - i, r = k => [k % 6 * fw, Math.floor(k / 6) * 360, fw, 360], A = alpha * seen(name);
    if (blur > .02) { const k = Math.round(f), b = blurred(name, r(k)); put(b, [0, 0, b.width, b.height], { u: T.u * b.height / 360, x: b.width / 2, y: T.y * b.height / 360 }, size, x, y, z, A * Math.min(1, blur * 1.6)); }
    if (blur < .98) { const q = A * (1 - blur); put(art[name], r(v > .5 ? i + 1 : i), sp, size, x, y, z, q); const w = v > .5 ? 1 - v : v; if (w > .06) put(art[name], r(v > .5 ? i : i + 1), sp, size, x, y, z, q * w); }
  };
  const top = h => TURN[h].h * TURN[h].size;
  const fumes = (h, a, x, y, z, on) => { const F = FUME[h]; if (!F || calm) { if (fumeAt) fumeAt.on = 0; return; } if (fumeOf !== h) { if (on < .5) return; fumeOf = h; fume = createSmoke(F[1]); } const [fx, fy, fz] = F[0], q = TURN[h].size, ca = Math.cos(a), sa = Math.sin(a); fumeAt = { x: x - (fx * ca + fz * sa) * q, y: y + fy * q, z: z - (fz * ca - fx * sa) * q, on }; };

  /* ---------- the six stops. "ride" says where the person is and what he does, "view" where the camera looks, "draw" what stands there ---------- */
  const T0 = .8, HOLD = 1.25, SPIN = .95, STEP = HOLD + SPIN, OWN = T0 + 4 * STEP, SP = TAU / 5;
  const round = t => { if (t < T0) return -.62 * (1 - out3(t / T0)); const n = Math.min(4, Math.floor((t - T0) / STEP)), f = t - T0 - n * STEP; return n > 3 ? 4 + .05 * Math.sin((t - OWN) * .7) : n + swing((f - HOLD) / SPIN); };
  const cost = [daily, daily * 30, daily * 365], spend = t => t < 2.5 ? cost[0] * out3((t - .9) / 1.1) : t < 5.1 ? mix(cost[0], cost[1], smooth((t - 2.6) / 1.8)) : mix(cost[1], cost[2], smooth((t - 5.2) / 2.6));
  const shots = (() => { const L = []; for (let i = 0; i < 4; i++) L.push(.7 + i * .5); for (let t = 2.7; t < 5; t += .17) L.push(t); for (let t = 5.15; t < 8.2; t += .085) L.push(t); return L; })();
  const BLOCK = { rise: .3, run: .46, size: .96, z: .5 }, stepX = i => i === 0 ? -1.13 * BLOCK.size : -(.62 - .46 * (i - .5)) * BLOCK.size, stepY = i => i === 5 ? 0 : (1.5 - .3 * i) * BLOCK.size, HOPS = 3.0, HOPE = .82;
  const SZ = .97, ringX = i => -(RINGS[i] - PIC.card.x) / PIC.card.u * SZ, DAY = .86, S0 = 1.0, CZ = .5, hits = i => S0 + i * DAY + (i > SLIP ? .5 : 0) + .52, WEEK = hits(6) + .5;
  const cap = v => mix(.66, .455, v) * .64, JUMP = 2.0, FULL = 5.6;
  /* scenes 2 and 6 are the same picture on purpose: the same coins fall in the same place, first into the habit and then into the jar */
  const LEFT = .66, RIGHT = -.62, amount = (n, label, a, x0, z) => push(-2, () => { say(num(n), x0 + RIGHT, 1.12, z, .4, { a, money: true, max: 76, min: 30 }); say(label[0], x0 + RIGHT, .80, z, .14, { a: a * label[1], weight: 400, max: 26, min: 15, colour: ink.soft }); });
  const scenes = [
    { clear: () => .12, still: OWN + 1.6,
      view: () => ({ cx: 0, span: 2.86, tall: 2.02, low: .4, cy: 1.62 }),
      ride: t => ({ x: mix(-(half() + .4), -1.14, out3((t - OWN + .4) / 2)) }),
      draw: (t, x0) => {
        const p = round(t), z0 = 1.62, rho = .93, y0 = .10; push(z0 + 1.6, () => { pool(x0, z0 - .5, 2.6, dark ? .34 : .4); if (art.plate) put(art.plate, [0, 0, 1000, 350], PIC.plate, .9, x0, 0, z0, seen('plate')); });
        let best = -1, near = 9;
        order.forEach((h, j) => {
          let a = (j - p) * SP; a = Math.atan2(Math.sin(a), Math.cos(a)); const x = x0 - rho * Math.sin(a), z = z0 - rho * Math.cos(a), d = (1 - Math.cos(a)) / 2; if (Math.abs(a) < near) { near = Math.abs(a); best = j; }
          push(z, () => thing(h, a, x, y0, z, { alpha: 1 - .5 * d, blur: smooth((d - .16) / .4), scale: .95 }));
          if (near === Math.abs(a) && j === best) fumes(h, a, x, y0, z, Math.abs(a) < .16 ? 1 : 0);
        });
        if (at === 0) hot = near < .5 && t > .3 ? HABITS.indexOf(order[best]) : -1;
      } },
    { clear: () => .06, still: 9,
      view: () => ({ cx: 0, span: 2.95, tall: 2.3, low: .42, cy: 1.62 }),
      ride: () => ({ x: RIGHT }),
      draw: (t, x0) => {
        const X = x0 + LEFT, z = .35, y = top(habit), hit = .6, beat = shots.reduce((m, s) => Math.max(m, t - s - hit > 0 ? Math.exp(-(t - s - hit) * 9) : 0), 0);
        push(z + .9, () => { pool(X, z, 1.5, .3); shade(X, z, .72, dark ? .5 : .22); }); push(z, () => thing(habit, .3, X, 0, z, { scale: 1.06 * (1 - .012 * beat) }));
        fumes(habit, .3, X, 0, z, 1);
        const drop = (v, seed) => { const x = X + (seed - .5) * .42 * (1 - v * .5), yy = mix(2.5, y * .92, v * v), a = Math.min(1, v * 6) * (1 - smooth((v - .9) / .1)), r = SHEET.coin(Math.floor(((clock * 11 + seed * 10) % 10 + 10) % 10)); push(z + .3, () => art.sheet && put(art.sheet, r, { u: 120, x: 60, y: 60 }, .22, x, yy, z, a)); };
        for (let i = 0; i < shots.length; i++) { const v = (t - shots[i]) / hit; if (v > 0 && v < 1) drop(v, (i * .618) % 1); }
        const rest = t - 9; if (rest > 0 && !calm) { const k = Math.floor(rest / 1.3), v = (rest - k * 1.3) / hit; if (v < 1) drop(v, (k * .618) % 1); }
        if (at === 1 && !calm) for (let i = 0; i < shots.length; i++) { const e = shots[i] + hit * .96; if (t >= e && t - dtNow < e) { puff(X + ((i * .618) % 1 - .5) * .2, y * .95, z + .2, i < 20 ? 3 : 2, 'smoke', .9); puff(X, y * .95, z + .2, 2, 'gold', .8); } }
        const part = t < 2.6 ? 0 : t < 5.2 ? 1 : 2, chg = Math.min(1, ...[2.6, 5.2].map(q => Math.abs(t - q) / .18)); amount(spend(t), [['في اليوم', 'في الشهر', 'في السنة'][part], chg], smooth((t - .7) / .4), x0, z);
      } },
    { clear: () => .3, still: 7.6,
      view: () => ({ cx: -.05, span: 3.46, tall: 2.3, low: .46, cy: 1.62 }),
      ride: t => { let i = -1; for (let k = 0; k < 5; k++) if (t > HOPS + k * HOPE) i = k; if (i < 0) return { x: stepX(0), y: stepY(0), z: BLOCK.z };
        const v = (t - HOPS - i * HOPE) / .5, x1 = i === 4 ? 1.44 : stepX(i + 1), y1 = stepY(i + 1), y0 = stepY(i), z1 = i === 4 ? 0 : BLOCK.z; return v < 1 ? { x: mix(stepX(i), x1, v), y: mix(y0, y1, v * v) + hop(v, .17), z: mix(BLOCK.z, z1, v), air: true } : { x: x1, y: y1, z: z1 }; },
      draw: (t, x0) => {
        push(BLOCK.z + .6, () => { pool(x0, .4, 2.4, .32); if (art.stairs) put(art.stairs, [0, 0, 1000, 750], PIC.stairs, BLOCK.size, x0, 0, BLOCK.z, seen('stairs')); });
        /* all at once: one ball rolls off the front edge of the platform */
        const r = BALL, bx = -1.38, h0 = stepY(0), zf = BLOCK.z - .52 * BLOCK.size, g = 9.5, tf = Math.sqrt(2 * h0 / g), A = 1.15, fall = t - A; let y = h0, z = BLOCK.z - .1, x = bx, a = smooth((t - .35) / .3), sq = 0;
        if (fall > -.45) z = mix(BLOCK.z - .1, zf - .02, smooth((fall + .45) / .45)); if (fall > 0) { z = zf - .1 - .16 * smooth(fall / .9); const k = [[tf, 0], [.46, .26], [.3, .11], [.2, .045]]; let q = fall; if (q < tf) y = h0 - g / 2 * q * q; else { q -= tf; y = 0; let i = 1; while (i < 4 && q > k[i][0]) { q -= k[i][0]; i++; } if (i < 4) { y = hop(q / k[i][0], k[i][1]); sq = q < .07 ? .18 * (1 - q / .07) : 0; } } x = bx + .22 * smooth((fall - .5) / 1.2); }
        push(z - .01, () => { if (y < .5) shade(x0 + x, z, .24, .5 * a * (1 - y * 1.6)); orb(x0 + x, y, z, (x - bx) / r, a, sq); });
        if (at === 2 && !calm && t - dtNow < A + tf && t >= A + tf) { puff(x0 + bx, .02, zf - .15, 6, 'smoke', .7); events.push('land'); }
        const done = i => t - HOPS - (i - 1) * HOPE - .5, small = { weight: 600, max: 32, min: 15 }; push(-3, () => {
          say('مرة وحدة', x0 - 1.12, -.2, -.35, .145, { ...small, a: smooth((t - A - tf) / .35), max: 25 }); say('شوي شوي', x0 + .62, -.2, -.35, .145, { ...small, a: smooth((t - HOPS - .3) / .35), max: 25 });
          for (let i = 1; i < 5; i++) say(num(Math.max(1, daily * (5 - i) / 5)), x0 + stepX(i) + .05, stepY(i) + .17 + .1 * (1 - out3((done(i) - .32) / .4)), BLOCK.z, .15, { ...small, a: smooth((done(i) - .32) / .25), money: true });
          say('0', x0 + 1.44, .52, -.05, .28, { a: smooth((done(5) - .1) / .3), colour: ink.go, max: 50, min: 24 });
        });
      } },
    { clear: () => .5, still: WEEK + 1.5,
      view: t => { const k = swing((t - WEEK + .2) / 1.5), q = clamp((t - S0) / DAY - (t > hits(3) ? .58 : 0), 0, 6), i = Math.min(5, Math.floor(q)), x = mix(ringX(i), ringX(i + 1), smooth(q - i)), wide = V.W / Math.max(1, V.R.h) > 1.5 ? 1 : 0; return { cx: mix(x * (.72 - .3 * wide), 0, k), span: mix(2.1 + wide * .5, 3.12, k), tall: mix(1.62, 1.5, k), low: mix(.46, .36, k), cy: 4.0 }; },
      ride: t => { const q = clamp((t - S0 - .1) / DAY - (t > hits(3) ? .58 : 0), 0, 6), i = Math.min(5, Math.floor(q)), k = swing((t - WEEK) / 1.4), x = mix(ringX(i), ringX(i + 1), smooth(q - i)); return { x: mix(x * .96 - .72, 1.2, k) }; },
      draw: (t, x0) => {
        const sp = PIC.card, W = 1500, H = 600, A = seen('card'); let jolt = 0; for (let i = 0; i < 7; i++) if (i !== SLIP) { const e = t - hits(i); if (e > 0 && e < .35) jolt = -.012 * Math.exp(-e * 16) * Math.cos(e * 40); }
        push(CZ + .8, () => { pool(x0, CZ, 2.6, .34); if (!art.card) return; put(art.card, [0, 0, W, H], sp, SZ, x0, jolt, CZ, A);
          for (let i = 0; i < 7; i++) { const e = t - hits(i) - (i === SLIP ? .12 : 0); if (e < 0) continue; const l = i === 6 ? 0 : (RINGS[i] + RINGS[i + 1]) / 2, r = i === 0 ? W : (RINGS[i] + RINGS[i - 1]) / 2, v = i === SLIP ? smooth(e / .5) : 1, w = (r - l) * v; put(art.card, [r - w, H + 165, w, 255], { ...sp, x: sp.x - (r - w), y: sp.y - 165 }, SZ, x0, jolt, CZ, A * (i === SLIP ? 1 : smooth(e / .06))); } });
        /* the stamp goes from day to day. On the day of the slip it waits, and then simply goes on */
        let i = 0; while (i < 6 && t > hits(i) + .2) i++; const e = t - hits(i), p = i ? hits(i - 1) + .12 : -.2, go = clamp((t - p) / (hits(i) - .16 - p)), xa = i ? ringX(i - 1) : ringX(0) - .8, x = mix(xa, ringX(i), smooth(go)), skip = i === SLIP; let y, lean = 0;
        const lift = .42; if (e < -.16) { y = i ? mix(.0, lift, smooth(go / .5)) : lift + .3 * (1 - smooth(go)); lean = .16 * Math.sin(go * Math.PI); } else if (e < 0) y = skip ? lift : lift * (1 - ((e + .16) / .16) ** 2); else y = skip ? lift : 0; if (skip && e > -.16) lean = .07 * Math.sin(e * 16) * Math.exp(-Math.max(0, e) * 2);
        const off = swing((t - hits(6) - .25) / .9), sq = !skip && e > 0 && e < .12 ? .07 * (1 - e / .12) : 0, zz = CZ + .065; push(CZ - .4, () => { if (off >= 1 || !art.stamp) return; shade(x0 + x + off * .5, zz, .3 * (1 + y * .5), (dark ? .55 : .3) * (1 - y * .8) * (1 - off)); put(art.stamp, [0, 0, 360, 520], PIC.stamp, .36, x0 + x + off * .6, y + off * 1.5, zz, seen('stamp') * smooth((t - .25) / .35) * (1 - smooth((off - .6) / .4)), [1 + sq, 1 - sq], lean); });
        if (at === 3 && !calm) for (let k = 0; k < 7; k++) if (k !== SLIP && t >= hits(k) && t - dtNow < hits(k) && lastStamp !== k) { lastStamp = k; events.push('stamp'); puff(x0 + ringX(k), .02, zz - .1, 4, 'smoke', .5); me.vb -= 40; }
      } },
    { clear: t => t < JUMP + .2 ? 0 : .88 * smooth((t - JUMP - .2) / 1.6), still: 7.4,
      view: t => ({ cx: 0, span: mix(3.0, 2.5, smooth((t - 2.4) / 1.6)), tall: 2.1, low: .46, cy: 1.9 }),
      ride: t => { const z = .5, v = (t - JUMP + .55) / .55; if (v < 0) return { x: -1.02 + .02 * Math.sin(t * 19) * smooth((t - .5) / .6) }; if (v < 1) return { x: mix(-1.02, 0, v), y: mix(0, cap(0), v) + hop(v, .6), z: z * v, air: true };
        const p = t - JUMP; return { x: 0, y: cap(smooth(p / .13)) + .42 * smooth((p - 1.1) / 1) + .16 * breath(p - 1.4)[0], z, soft: true }; },
      draw: (t, x0) => {
        const p = t - JUMP, v = smooth(p / .13), b = breath(p - 1.4), on = smooth((p - 1.2) / .8), z = .56;
        push(5, () => { if (on > .01) { const [X, Y, s] = P(x0, me.y + BALL, z), r = (.44 + .34 * b[0]) * s; c.globalAlpha = on * (.55 + .3 * b[0]); c.drawImage(ink.glow, X - r * 1.9, Y - r * 1.9, r * 3.8, r * 3.8); c.globalAlpha = on * .9; c.strokeStyle = ink.go; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.stroke(); } });
        push(z + .7, () => { if (p > 0) for (const d of [0, .28]) { const q = (p - d) / 1.5; if (q > 0 && q < 1) { const [X, Y, s] = P(x0, .01, z), r = (.6 + 3.6 * out3(q)) * s; c.globalAlpha = (1 - q) * (d ? .35 : .8); c.strokeStyle = ink.go; c.lineWidth = mix(7, 1, q); c.beginPath(); c.ellipse(X, Y, r, r * flatness(), 0, 0, TAU); c.stroke(); } } if (art.push) put(art.push, frame(PIC.push, Math.round(v * 7)), PIC.push, .64, x0, 0, z, seen('push')); });
        if (ink.veil && !calm) push(-1.5, () => { const o = p < 0 ? 0 : out3(p / 1.5); for (let i = 0; i < 9; i++) { const a = i * 2.4 + .6, d = mix(2.6, 1.0, smooth(t / 1.7)) + o * 3.4, x = x0 + Math.cos(a) * d * 1.05, y = .72 + Math.sin(a) * d * .42 + .05 * Math.sin(clock * .8 + i), [X, Y, s] = P(x, y, -.6 + i % 3 * .5), w = (1.9 + (i % 3) * .5) * s * (1 + o * .7); c.globalAlpha = (dark ? .62 : .5) * smooth(t / 1.1) * (1 - o); if (c.globalAlpha > .01) c.drawImage(ink.veil[i % 3], X - w / 2, Y - w * .25, w, w * .5); } });
        push(-3, () => say(b[1] ? 'خذ نفس' : 'طلّعه شوي شوي', x0, -.24, -.35, .17, { a: on * b[2], weight: 600, max: 30, min: 18 }));
        if (at === 4 && !calm && t >= JUMP && t - dtNow < JUMP) events.push('press');
      } },
    { clear: t => .8 + .2 * smooth(t / 2), still: FULL + 2,
      view: () => ({ cx: 0, span: 2.95, tall: 2.3, low: .42, cy: 1.62 }),
      ride: () => ({ x: RIGHT }),
      draw: (t, x0) => {
        const X = x0 + LEFT, z = .35, k = smooth((t - 1.1) / (FULL - 1.1)), n = Math.min(11, Math.round(k * 11)), f = PIC.jar;
        push(z + .8, () => { pool(X, z, 1.7, .42); shade(X, z, .55, dark ? .4 : .2); if (art.jar) put(art.jar, frame(f, n), f, .98, X, 0, z, seen('jar')); });
        const drop = (v, seed) => { const y = mix(2.5, .22 + .72 * k, v * v), a = Math.min(1, v * 6) * (1 - smooth((v - .9) / .1)), x = X + (seed - .5) * .3 * (1 - v * .4), r = SHEET.coin(Math.floor((clock * 13 + seed * 10) % 10)); push(z + .82 - (y > 1.15 ? .9 : 0), () => art.sheet && put(art.sheet, r, { u: 120, x: 60, y: 60 }, .2, x, y, z, a)); };
        if (!calm) for (let q = .8, i = 0; q < FULL - .5; q += .115, i++) { const v = (t - q) / .62; if (v > 0 && v < 1) drop(v, (i * .618) % 1); }
        amount(cost[2] * smooth((t - .9) / (FULL - 1)), ['ترجع لك في السنة', 1], smooth((t - .7) / .5), x0, z);
        if (at === 5 && !calm && t >= FULL && t - dtNow < FULL) { events.push('full'); puff(X, 1.2, z - .1, 14, 'gold', 1.3); me.vb += 130; }
      } },
  ];
  /* in for four, out for six: how full the chest is, which half it is, and how clear the words are */
  function breath(p) { if (p < 0) return [0, 1, 0]; const q = p % 10; return q < 4 ? [smooth(q / 4), 1, Math.min(1, q / .4, (4 - q) / .3)] : [1 - smooth((q - 4) / 6), 0, Math.min(1, (q - 4) / .4, (10 - q) / .3)]; }
  ink.soft = dark ? 'rgb(172 173 163)' : 'rgb(95 96 88)';

  /* the thread lies on the table. At the week card it passes behind it */
  const road = x => 1.42 * smooth(1 - Math.abs(x - 3 * GAP) / 3.4 + .35) + .05 * Math.sin(x * 1.3);
  const aim = (i, t) => { const v = scenes[i].view(t), R = V.R, s = Math.min(V.W * .985 / v.span, R.h / v.tall); return { cx: i * GAP + v.cx, s, cy: v.cy, gy: R.y + R.h - v.low * s - (R.h - v.tall * s) * .3 }; };
  const place = (i, t) => { const r = scenes[i].ride(t), x = i * GAP + r.x; return { y: 0, ...r, x, z: road(x) + (r.z || 0) }; };
  let dtNow = 0;

  function step(dt) {
    dtNow = 0; if (!V.W) return; clock += dt; const S = scenes[at]; if (first) { Object.assign(cam, aim(0, 0)); const p = place(0, 0); me.x = p.x; me.z = p.z; first = false; }
    if (u < 1) u = Math.min(1, u + dt / GO); const go = u > .8 && (ready(at) || clock - born0 > 3.5); if (u < 1 && prev !== at && !calm) times[prev] += dt; if (go) { times[at] += dt; dtNow = dt; } const t = calm ? S.still : times[at];
    /* the camera leans a little towards the pointer */
    const e1 = 1 - Math.exp(-dt * 3.2); drift.x += ((eye.on ? eye.x : 0) - drift.x) * e1; drift.y += ((eye.on ? eye.y : 0) - drift.y) * e1;
    const to = aim(at, t), v = calm ? 1 : swing(u); if (camFrom && v < 1) { cam.cx = mix(camFrom.cx, to.cx, v); cam.s = Math.exp(mix(Math.log(camFrom.s), Math.log(to.s), v)) * (1 - .13 * Math.sin(Math.PI * v)); cam.cy = mix(camFrom.cy, to.cy, v); cam.gy = mix(camFrom.gy, to.gy, v); } else Object.assign(cam, to);
    cam.cx -= drift.x * .11; cam.cy += drift.y * .10;
    clear += (S.clear(t) - clear) * (1 - Math.exp(-dt * (at === 4 ? 2.6 : 1.1))); if (calm) clear = S.clear(t);
    /* the ball */
    const p = place(at, t), x0 = me.x, y0 = me.y, was = me.air; let { x, y, z, air } = p;
    if (from && u < 1 && !calm) { const w = swing(Math.min(1, u / .92)); x = mix(from.x, p.x, w); z = road(x) + mix(from.dz, p.z - road(p.x), w); y = 0; air = false; const a = u / .26, b = (u - .66) / .26; if (from.y > .02 && a < 1) { y = from.y * (1 - a * a) + hop(a, .22); air = true; } if (p.y > .02 && b > 0) { y = b < 1 ? p.y * b + hop(b, .42) : p.y; air = b < 1; } }
    if (dt > 0) { const vy = (y - y0) / dt; if (was && !air) { me.vb -= Math.min(230, Math.abs(me.vy) * 46); twang = { a: Math.min(.07, Math.abs(me.vy) * .012), t: 0, x }; if (y < .05) puff(x, .02, z - .05, 4, 'smoke', .45); if (u >= 1) events.push('land'); } if (!was && air) me.vb += 60; me.vy = vy; }
    me.spin += (x - x0) / BALL; me.x = x; me.y = y; me.z = z; me.air = !!air; me.soft = p.soft; me.vb += (-me.bob * 420 - me.vb * 15) * dt; me.bob += me.vb * dt; twang.t += dt;
    for (const b of bits) { b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; const q = Math.exp(-dt * (b.kind === 'smoke' ? 1.8 : 1)); b.vx *= q; b.vy = b.kind === 'smoke' ? b.vy * q + .1 * dt : b.vy - 1.6 * dt; } if (bits.length && bits[0].age > bits[0].life) for (let i = bits.length - 1; i >= 0; i--) if (bits[i].age > bits[i].life) bits.splice(i, 1);
    if (fume && fumeAt) fume.step(dt, -fumeAt.x * 100, -fumeAt.y * 100, fumeAt.on); if (clock > .5 && !ink.veil) addSmoke(ink);
  }

  /* ---------- painting ---------- */
  const back = document.createElement('canvas'), stars = Array.from({ length: 60 }, () => [rnd(), rnd() ** 1.3, .5 + rnd() * .9, rnd() * TAU]), haze = Array.from({ length: 9 }, () => [rnd(), rnd(), .8 + rnd() * .7]);
  function sky() {
    const { W, H } = V, hy = cam.gy - cam.cy * cam.s, s = cam.s, k = 1 / 7; c.globalAlpha = 1; c.fillStyle = `rgb(${bg})`; c.fillRect(0, 0, W, H);
    if (hy > -s) {
      const g = Math.max(W, H) * 1.2; c.globalAlpha = (dark ? .15 : .22) + .16 * clear; c.drawImage(ink.glow, W * .4 - g / 2, hy - g * .42, g, g * .72);
      const mr = clamp(s * .15, 14, 44), mx = W * .17 + drift.x * 8, my = Math.max(V.R.y + mr * 1.3, hy - s * 1.15); const up = smooth((clear - .22) / .6); c.globalAlpha = up; c.fillStyle = ink.moon; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); if (dark) { c.globalAlpha = .5 * up; c.drawImage(ink.glow, mx - mr * 4.5, my - mr * 4.5, mr * 9, mr * 9); c.fillStyle = ink.far; c.globalAlpha = .15 * up; for (const [a, b, r] of [[-.3, -.2, .22], [.32, .1, .3], [-.12, .42, .16]]) { c.beginPath(); c.arc(mx + a * mr, my + b * mr, r * mr, 0, TAU); c.fill(); } c.fillStyle = ink.tx; for (const [a, b, r, p] of stars) { c.globalAlpha = clear * clear * (.4 + .3 * Math.sin(clock * 1.3 + p)); const x = ((a * W + cam.cx * s * .02) % W + W) % W; c.fillRect(x, b * Math.max(0, hy - 8), r * 1.6, r * 1.6); } }
      /* the hills are far away, so they are painted small and stretched: that is what makes them soft */
      const bw = Math.ceil(W * k), bh = Math.ceil(s * 1.25 * k); if (bw > 2 && bh > 2) { if (back.width !== bw || back.height !== bh) { back.width = bw; back.height = bh; } const x = back.getContext('2d'); x.clearRect(0, 0, bw, bh); const land = (col, base, a1, a2, move, f) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, bh); for (let i = 0; i <= bw; i += 3) { const q = (W / 2 - i / k) / s + cam.cx * move; x.lineTo(i, bh * (1 - base - a1 * Math.sin(q * f) - a2 * Math.sin(q * f * 2.7 + 2))); } x.lineTo(bw, bh); x.fill(); }; land(ink.far, .5, .26, .09, .16, .9); land(ink.mid, .24, .15, .06, .30, 1.35); c.globalAlpha = 1; c.imageSmoothingQuality = 'high'; c.drawImage(back, 0, hy - s * 1.25 + 1, W, s * 1.25); c.fillStyle = ink.mid; c.fillRect(0, hy, W, s * .55); }
    }
    /* the table: lit where things happen, dark towards the reader */
    const y0 = Math.max(0, hy), y1 = Math.max(y0 + 10, cam.gy + s * 1.1), g = c.createLinearGradient(0, hy, 0, y1); const e = clamp(s * .5 / (y1 - hy), .04, .4); g.addColorStop(0, ink.near.replace(')', ' / 0)')); g.addColorStop(e, ink.near); g.addColorStop(Math.max(e + .05, .55), dark ? ink.mid : ink.near); g.addColorStop(1, `rgb(${bg})`); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, y0, W, H - y0);
    if (ink.veil && !calm && clear < .97 && hy > 0) haze.forEach(([a, b, r], i) => { const w = r * s * 3.6, room = W + w * 2, x = ((a * room + cam.cx * s * .2 + clock * (5 + i)) % room + room) % room - w; c.globalAlpha = (dark ? .34 : .36) * (1 - clear); c.drawImage(ink.veil[i % 3], x - w / 2, mix(V.R.y, hy + s * .2, b) - w * .2, w, w * .42); });
  }
  function line() {
    const W = V.W, n = 64; const seg = (from, to, a) => { if (to - from < .02) return; c.globalAlpha = a; c.beginPath(); for (let i = 0; i <= n; i++) { const x = mix(from, to, i / n), z = road(x), d = x - me.x, y = (me.y < .02 && !me.air ? -.022 * Math.exp(-((d / .3) ** 2)) : 0) + twang.a * Math.exp(-twang.t * 5) * Math.sin(twang.t * 32) * Math.exp(-(((x - twang.x) / .8) ** 2)), [X, Y] = P(x, y, z); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); };
    const h = half() * 1.35 + .4; c.strokeStyle = ink.tx; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = Math.max(2, cam.s * .017); seg(cam.cx - h, Math.min(cam.cx + h, me.x), .95); seg(Math.max(cam.cx - h, me.x), cam.cx + h, .3);
  }
  /* the ball at (x, y, z): "spin" turns it, "sq" presses it flat */
  function orb(x, y, z, spin, a = 1, sq = 0) { if (!art.sheet || a < .01) return; put(art.sheet, SHEET.ball(((Math.floor(-spin / Math.PI * 12) % 12) + 12) % 12), { u: 112, x: 56, y: 112 }, BALL * 2, x, y, z, a, [1 + sq * .8, 1 - sq]); }
  function lead() {
    const [X, Y, s] = P(me.x, me.y, me.z), raised = (at === 2 || at === 4) && me.y > .02; if (!raised) shade(me.x, me.z, .28 * (1 + me.y), .55 * (1 - clamp(me.y) * .8)); else if (!me.soft) { c.globalAlpha = .45; c.drawImage(dim, X - .2 * s, Y - .045 * s, .4 * s, .09 * s); }
    orb(me.x, me.y - (me.y < .02 && !me.air ? .022 : 0), me.z, me.spin, 1, clamp(-me.bob * .022, -.16, .26));
  }
  function draw(ctx) {
    c = ctx; if (!V.W) return; c.setTransform(V.d, 0, 0, V.d, 0, 0); list = []; sky();
    push(2.2, line); push(me.z - .02, lead);
    const h = half() + 2.2; scenes.forEach((s, i) => { if (Math.abs(i * GAP - cam.cx) < h) s.draw(calm && i === at ? s.still : times[i], i * GAP); }); if (at !== 0 && Math.abs(cam.cx - at * GAP) < 1) hot = -1;
    if (fume && fume.busy && fumeAt && !calm) push(fumeAt.z - .05, () => { const [X, Y, s] = P(0, 0, fumeAt.z); c.save(); c.globalAlpha = 1; c.translate(X, Y); c.scale(s / 100, s / 100); fume.draw(c, dark ? [214, 222, 217] : [92, 98, 93], 1); c.restore(); });
    for (const b of bits) push(b.z, () => { const [X, Y, s] = P(b.x, b.y, b.z), a = b.age / b.life; if (b.kind === 'smoke') { const r = (b.r + .16 * a) * s; c.globalAlpha = .6 * (1 - a) * Math.min(1, b.age * 14); c.drawImage(ink.puff, X - r, Y - r, r * 2, r * 2); } else { c.globalAlpha = 1 - a; c.fillStyle = ink.gold; c.beginPath(); c.arc(X, Y, b.r * s, 0, TAU); c.fill(); } });
    list.sort((a, b) => b[0] - a[0]); for (const [, f] of list) f();
    /* the picture melts into the page under the words */
    const g = c.createLinearGradient(0, V.R.y + V.R.h - 26, 0, V.R.y + V.R.h + 46); g.addColorStop(0, `rgba(${bg},0)`); g.addColorStop(1, `rgba(${bg},1)`); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, V.R.y + V.R.h - 26, V.W, V.H); const q = c.createLinearGradient(0, 0, 0, V.R.y); q.addColorStop(0, `rgba(${bg},.75)`); q.addColorStop(1, `rgba(${bg},0)`); c.fillStyle = q; c.fillRect(0, 0, V.W, V.R.y);
  }
  let born0 = 0;
  return {
    step, draw, events, get hot() { return hot; }, get at() { return at; }, times,
    size(W, H, d, R) { Object.assign(V, { W, H, d, R }); },
    go(i) { if (i === at) return; from = { x: me.x, y: me.y, dz: me.z - road(me.x) }; camFrom = { ...cam }; prev = at; at = i; u = calm ? 1 : 0; times[i] = 0; lastStamp = -1; born0 = clock; later(i); if (i !== 0 && i !== 1 && fumeAt) fumeAt.on = 0; },
    point(x, y, on) { eye.on = on ? 1 : 0; eye.px = x; eye.py = y; eye.x = x / V.W * 2 - 1; eye.y = -(y / V.H * 2 - 1); if (fume) { const [X, Y, s] = P(0, 0, fumeAt ? fumeAt.z : 0), q = fume.pointer, nx = (x - X) / s * 100, ny = (y - Y) / s * 100; q.vx = clamp((nx - q.x) * 24, -260, 260); q.vy = clamp((ny - q.y) * 24, -260, 260); q.x = nx; q.y = ny; } },
    end() { dead = true; },
  };
}
