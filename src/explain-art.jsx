import { clamp, mix, smooth } from './thread.js';
import { LETTERS, TRIGGER } from './text.js';

/* The six drawings behind the explainer. One line and one ball tell the whole story.
   Box is 360 x 320, time flows right to left, and every drawing is a pure function of time t, so nothing can drift or jump. */
export const N = 200, R = 10, W = 360;
const TAU = Math.PI * 2;

/* ---------- shapes of the line ---------- */
function along(P) { /* even points along a polyline */
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const out = []; let k = 0;
  for (let i = 0; i <= N; i++) { const s = i / N * L[L.length - 1]; while (k < L.length - 2 && L[k + 1] < s) k++; const t = (s - L[k]) / ((L[k + 1] - L[k]) || 1); out.push([mix(P[k][0], P[k + 1][0], t), mix(P[k][1], P[k + 1][1], t)]); }
  return out;
}
const soften = (P, w) => P.map((p, i) => { const r = Math.min(w, i, N - i); let x = 0, y = 0; for (let k = -r; k <= r; k++) { x += P[i + k][0]; y += P[i + k][1]; } return [x / (2 * r + 1), y / (2 * r + 1)]; });
export const flat = y => Array.from({ length: N + 1 }, (_, i) => [W * (1 - i / N), y]);
const curve = f => Array.from({ length: N + 1 }, (_, i) => { const x = W * (1 - i / N); return [x, f(x)]; });

/* ---------- motion ---------- */
/* something soft that was just hit: 0, quickly up to about f, then a small swing back */
export const spring = (age, f, k = 7, w = 16) => age < 0 || age > 1.3 ? 0 : f * 1.6 * Math.exp(-k * age) * Math.sin(w * age);
/* a hop: it crouches, stretches in the air, and arrives round */
export function hop(a, b, p, h) {
  const n = .2; if (p < n) return { x: a[0], y: a[1], s: .22 * Math.sin(Math.PI * p / n), air: 0 };
  const q = (p - n) / (1 - n), st = .17 * Math.abs(Math.cos(Math.PI * q)) * smooth(Math.min(q, 1 - q) / .16);
  return { x: mix(a[0], b[0], q * .75 + smooth(q) * .25), y: mix(a[1], b[1], q) - h * 4 * q * (1 - q), s: -st, air: 1 };
}
/* a list of hops [start, length, from, to, height]; tells where the ball is, and when it last landed */
function play(L, T) {
  let i = L.length - 1; while (i > 0 && T < L[i][0]) i--;
  const [t0, d, a, b, h] = L[i], p = (T - t0) / d, o = p < 0 ? { x: a[0], y: a[1], s: 0, air: 0 } : p < 1 ? hop(a, b, p, h) : { x: b[0], y: b[1], s: spring(T - t0 - d, .26, 8, 18), air: 0 };
  o.n = p >= 1 ? i : i - 1; o.age = o.n < 0 ? 9 : T - L[o.n][0] - L[o.n][1]; o.hit = o.n < 0 ? null : [L[o.n][3][0], 6, o.age, 24];
  return o;
}
const still = (x, y) => ({ x, y, s: 0, air: 0, n: -1, age: 9, hit: null });

/* ---------- drawing helpers ---------- */
const put = (e, tf, o) => { e.setAttribute('transform', tf); if (o !== undefined) e.style.opacity = o; };
const at = (x, y, r = 0, sx = 1, sy = sx) => `translate(${x.toFixed(2)} ${y.toFixed(2)})${r ? ` rotate(${r.toFixed(2)})` : ''} scale(${sx.toFixed(3)} ${sy.toFixed(3)})`;
/* draw a shape as a pen would, p 0..1 */
const pen = (e, p) => { p = smooth(p); e.style.opacity = p > 0 ? 1 : 0; e.style.strokeDasharray = p >= 1 ? 'none' : '1 1'; e.style.strokeDashoffset = 1 - p; };
/* short strokes that fly out once, age in seconds */
export const burst = (e, x, y, age, r0 = 20, n = 8) => {
  const p = age / .75; if (p <= 0 || p >= 1) { e.style.opacity = 0; return; }
  const r1 = r0 + 13 * (1 - (1 - p) ** 2), r2 = r1 + 8 * (1 - p) + .5; let d = '';
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, c = Math.cos(a), s = Math.sin(a); d += `M${(x + c * r1).toFixed(1)} ${(y + s * r1).toFixed(1)}L${(x + c * r2).toFixed(1)} ${(y + s * r2).toFixed(1)}`; }
  e.setAttribute('d', d); e.style.opacity = smooth(p / .12) * (1 - smooth((p - .45) / .55));
};
/* a soft wisp that keeps rising from a point */
const wisp = (e, x, y, h, t, o) => { let d = ''; for (let i = 0; i <= 12; i++) { const u = i / 12; d += `${i ? 'L' : 'M'}${(x + Math.sin(u * 5.5 - t * 2.3) * (.6 + 4.4 * u)).toFixed(1)} ${(y - h * u).toFixed(1)}`; } e.setAttribute('d', d); e.style.opacity = o; };
const tiltOf = (sink, x, y = () => 0) => clamp(Math.atan((sink(x + 8) + y(x + 8) - sink(x - 8) - y(x - 8)) / 16) * 57.3, -24, 24);
const Pen = ({ n, d, c }) => <path data-n={n} d={d} pathLength="1" className={c} />;
const cloud = 'M-18 0h32a8.500 8.500 0 0 0 1-17a12 12 0 0 0-22.500-4a10.500 10.500 0 0 0-10.500 21z';

/* ---------- 1: the habits, and choosing one ---------- */
const ground = 250; export const OBJ = [
  'M-21 0h42v-9h-42zM9-9v9',
  'M-8 0v-34a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v34zM-4-38v-8h8v8M-2-23h4',
  /* glass base with its water, stem, plate, bowl with two coals, and the long hose */
  'M-9.500 0h19M-9.500 0C-16-3-15-11-7-15.500C-4.500-17-4-18.500-4-21h8C4-18.500 4.500-17 7-15.500C15-11 16-3 9.500 0M-13.200-7.500c4.500-2 8.500 2 13.200 0s8.700-2 13.200 0M0-21v-4M0-25a3 3 0 1 0 0-6a3 3 0 1 0 0 6M0-31v-5.500M-11-39.500C-7-35.500 7-35.500 11-39.500zM-3-39.500c0-3-4-4-4-9.500h14c0 5.500-4 6.500-4 9.500M-5-49v-2.500h4V-49M1-49v-2.500h4V-49M4-20C13-23 21-19 20-10C19.200-2.500 26.500.500 28.500-7L33-27',
  'M-18-12a18 5 0 0 1 36 0v8a18 5 0 0 1-36 0zM-18-12a18 5 0 0 0 36 0M-6-13h12',
  'M-9-44h18l3 6v32l-3 6h-18l-3-6v-32zM-12-38h24M-12-6h24M-3-47h6',
];
const TALL = [9, 46, 51.5, 17, 47], K = 1.2, objX = i => 308 - i * 64, G = ground - 2, S0 = [348, ground - R - 1], onTop = i => [objX(i), G - TALL[i] * K - R - 1];
const PICKS = [2, 0, 4, 3, 1], C0 = 9.4, tour = k => [[.3, .62, S0, onTop(0), 34], [1.1, .62, onTop(0), onTop(1), 26], [1.9, .62, onTop(1), onTop(2), 30], [2.7, .62, onTop(2), onTop(3), 24], [3.5, .62, onTop(3), onTop(4), 26], [4.4, .95, onTop(4), onTop(k), k === 4 ? 34 : 58], [7.9, .95, onTop(k), S0, 48]];
const pickOf = t => PICKS[Math.floor(t / C0) % 5];
const PUFF = [[-21, -5, -8, 3], [0, -47, 12, 6], [33, -27, 8, 5], [0, -20, 0, 2.5], [0, -50, 3, 2.5]]; /* from x, y, drift, size */
/* a hill that travels under the line and lifts whatever stands on it */
const hill = (x, T) => { const c = 395 - (T - 5.8) * 270; return T < 5.8 || T > 7.6 ? 0 : -15 * Math.exp(-(((x - c) / 27) ** 2)) * smooth((372 - c) / 60) * smooth((c + 12) / 60); };

const habits = {
  still: 5.6, line: () => flat(ground), start: S0,
  ball: t => { const o = play(tour(pickOf(t)), t % C0); if (o.hit) o.hit[1] = 5; return o; },
  move: (x, t) => hill(x, t % C0),
  /* the ball rides on top of an object, also while the object leans */
  ride(o, sink, t) { const i = o.n < 0 || o.n > 5 ? -1 : o.n < 5 ? o.n : pickOf(t); if (o.air) return; if (i < 0) { o.y += sink(o.x); return; } const a = tiltOf(sink, objX(i)) / 57.3, h = TALL[i] * K * (1 - spring(o.age, .16, 8, 18)) + R + 1; o.x = objX(i) + Math.sin(a) * h; o.y = G + sink(objX(i)) - Math.cos(a) * h; },
  draw($, { t, a, o, sink, calm }) {
    const T = t % C0, k = pickOf(t);
    OBJ.forEach((_, i) => {
      const x = objX(i), g = $['o' + i], land = .92 + i * .8, age = i === k && T > 5 ? T - 5.35 : T - land, q = T > 8.8 ? 0 : spring(age, .16, 8, 18);
      pen($['p' + i], calm ? 1 : (a - i * .11) / .75);
      const dim = i === k ? 0 : smooth((T - 5.1) / .45) * (1 - smooth((T - 5.75 - (395 - x) / 270) / .4));
      put(g, at(x, G + sink(x), tiltOf(sink, x), K * (1 + q * .5), K * (1 - q)), 1 - .68 * dim);
      const [px, py, dx, r] = PUFF[i];
      [0, 1, 2].forEach(j => { const p = (age - j * .13) / 1.15, c = $[`f${i}${j}`]; if (p <= 0 || p >= 1 || calm) { c.style.opacity = 0; return; } c.setAttribute('cx', (px + dx * p + (j - 1) * 5 * (.4 + p)).toFixed(1)); c.setAttribute('cy', (py - 6 - 24 * p).toFixed(1)); c.setAttribute('r', (r * (.5 + p * .7)).toFixed(1)); c.style.opacity = .75 * smooth(p / .2) * (1 - smooth((p - .4) / .6)); });
    });
    wisp($.smoke, -21, -6, 24, t, .8 * smooth((a - .7) / .6));
    burst($.burst, o.x, o.y, calm ? 9 : T - 5.38, 17);
  },
  art: <>{OBJ.map((d, i) => <g key={i} data-n={'o' + i}><Pen n={'p' + i} d={d} />{i === 0 && <path data-n="smoke" />}{[0, 1, 2].map(j => <circle key={j} data-n={`f${i}${j}`} className="thin" />)}</g>)}<path data-n="burst" /></>,
};

/* ---------- 2: the money, loop after loop ---------- */
const coin = { x: 180, y: 162, r: 88 }, TURN = 3.4, pile = [46, ground - 2], purse = [320, ground - 2];
const loop = along([[W, ground], ...Array.from({ length: 97 }, (_, i) => { const a = i / 96 * TAU; return [coin.x - coin.r * Math.sin(a), coin.y + coin.r * Math.cos(a)]; }), [0, ground]]);
const disc = 'M-16-6a16 4 0 0 1 32 0v4a16 4 0 0 1-32 0zM-16-6a16 4 0 0 0 32 0';
const toss = t => { const u = (t - .8) / TURN, n = Math.floor(u), q = ((t - .8) - n * TURN - .25) / 1.6; return { n: ((n % 6) + 6) % 6, q: t < .8 ? -1 : q, out: t < .8 ? 9 : (t - .8) - n * TURN - .25 }; };
const money = {
  still: 9, line: () => loop, start: [282, ground - R - 1],
  ball(t) { const r = coin.r - R - 1; if (t < .8) { const p = t / .8; return { ...still(mix(282, coin.x, smooth(p) * .5 + p * .5), ground - R - 1), hits: [] }; } const u = (t - .8) / TURN, a = (Math.floor(u) + smooth(u % 1) * .5 + u % 1 * .5) * TAU; return { ...still(coin.x - r * Math.sin(a), coin.y + r * Math.cos(a)), a, v: .5 + 3 * (u % 1) * (1 - u % 1) }; },
  hits(t) { const c = toss(t); return c.n < 5 ? [[pile[0], 4, (c.q - 1) * 1.6, 22]] : []; },
  draw($, { t, a, o, sink, calm }) {
    const c = toss(t), land = (c.q - 1) * 1.6, k = smooth((a - .15) / .7), beat = c.n < 5 ? spring(land, .07, 6, 14) : 0;
    put($.sar, at(coin.x, coin.y + sink(coin.x), 0, mix(.8, 1, k) + beat), k);
    put($.ticks, `translate(${coin.x} ${coin.y + sink(coin.x)}) rotate(${(-t * 9).toFixed(1)})`, k * .5);
    const len = o.a === undefined ? 0 : .02 + .15 * o.v * smooth((t - .8) / .9);
    ['t1', 't2'].forEach((n, i) => { const e = $[n], l = Math.max(.001, len * (i ? .5 : 1)); e.style.strokeDasharray = `${l} 1`; put(e, `translate(${coin.x} ${coin.y + sink(coin.x)}) rotate(${(90 + (o.a || 0) * 57.2958 - l * 360).toFixed(2)})`, o.a === undefined ? 0 : .3 * smooth((t - .8) / .6)); });
    pen($.purse, calm ? 1 : (a - .5) / .8); put($.purseBox, at(purse[0], purse[1] + sink(purse[0]), tiltOf(sink, purse[0]), 1, 1 + (c.n < 5 ? spring(c.out, .12, 8, 18) : 0)), .7);
    const clear = c.n === 5 ? smooth((c.out - .1) / .6) : 0;
    for (let j = 0; j < 5; j++) { const in_ = c.n > j || (c.n === j && c.q >= 1), q = c.n === j ? spring(land, .18, 8, 18) : c.n > j && c.n < 5 ? spring(land, .05, 8, 18) : 0; put($['c' + j], at(pile[0], pile[1] + sink(pile[0]) - j * 6.5 + clear * 8, tiltOf(sink, pile[0]), 1 + q * .5, 1 - q), in_ ? 1 - clear : 0); }
    const fly = c.n < 5 && c.q > 0 && c.q < 1, q = clamp(c.q);
    put($.fly, at(mix(purse[0], pile[0], q), mix(purse[1] - 34, pile[1] - c.n * 6.5, q) - 172 * 4 * q * (1 - q), -540 * (1 - q), smooth(q / .1)), fly ? 1 : 0);
  },
  art: <><g data-n="ticks"><circle r={coin.r - 24} className="ticks" pathLength="720" /></g><g data-n="sar"><use href="#sar" x="-30" y="-34" width="60" height="67" className="fill" /></g>
    <circle data-n="t1" r={coin.r - R - 1} pathLength="1" className="tail" /><circle data-n="t2" r={coin.r - R - 1} pathLength="1" className="tail" />
    <g data-n="purseBox"><Pen n="purse" d="M-23-29h42a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5h-37a5 5 0 0 1-5-5zM-23-29a5 5 0 0 1 4-6l32-4v10M24-20h-11a5 5 0 0 0 0 11h11M13-14.500h.5" /></g>
    {[0, 1, 2, 3, 4].map(j => <path key={j} data-n={'c' + j} d={disc} className="solid" />)}<path data-n="fly" d={disc} className="solid" /></>,
};

/* ---------- 3: two ways down ---------- */
const slopeY = (x, hard) => mix(84 + 176 * smooth((306 - x) / 236), 84 + 176 * smooth((300 - x) / 30), hard);
const C2 = 9.8, A2 = [330, 84 - R - 1], B2 = [70, 260 - R - 1], dots = Array.from({ length: 8 }, (_, j) => 296 - j * 29);
const hardAt = T => T < 4.4 ? 0 : T < 5.3 ? smooth((T - 4.4) / .9) : T < 8.8 ? 1 : 1 - smooth((T - 8.8) / .9);
const ways = {
  still: 2.2, line: t => curve(x => slopeY(x, hardAt(t % C2))), start: A2,
  ball(t) {
    const T = t % C2, h = hardAt(T), on = x => ({ ...still(x, slopeY(x, h) - R - 1), v: 0 });
    if (T < .5) return { ...on(330), s: t > C2 ? spring(T + .1, .26, 8, 18) : 0 };
    if (T < 3.4) return on(mix(330, 70, smooth((T - .5) / 2.9)));
    if (T < 4.4) return on(70);
    if (T < 5.3) return hop(B2, A2, (T - 4.4) / .9, 46);
    if (T < 5.9) return { ...on(330), s: spring(T - 5.3, .26, 8, 18), hit: [330, 6, T - 5.3, 24] };
    if (T < 8.2) { const p = (T - 5.9) / 2.3, f = p => mix(330, 70, smooth(p) ** 2.4), o = on(f(p)); o.v = clamp((f(p - .01) - f(p + .01)) / 14); return o; }
    if (T < 8.8) return on(70);
    if (T < 9.7) return hop(B2, A2, (T - 8.8) / .9, 46);
    return { ...on(330), s: spring(T - 9.7, .26, 8, 18) };
  },
  draw($, { t, a, o, sink, calm }) {
    const T = t % C2, h = hardAt(T), w = T > 8.8 && T < C2 ? 1 - smooth((T - 8.8) / .5) : 1;
    dots.forEach((x, j) => { const lit = T < 4.4 ? smooth((x + 8 - o.x) / 14) : 1, e = $['d' + j]; put(e, at(x, slopeY(x, h) + 19 + sink(x), 0, .75 + .45 * lit), smooth((a - .2 - j * .05) / .4) * (.35 + .65 * lit) * (1 - (T < 8.8 ? h : 1 - (1 - h) * smooth((T - 9.2) / .5)))); });
    const got = Math.max(spring(T - 3.35, 1, 3, 9), spring(T - 8.15, 1, 3, 9)), fx = 20, fy = slopeY(fx, h) + sink(fx);
    pen($.pole, calm ? 1 : (a - .4) / .6); $.pole.setAttribute('transform', at(fx, fy - 1));
    let d = '', e = ''; for (let i = 0; i <= 8; i++) { const u = i / 8, y = Math.sin(u * 4 - t * 3.6) * u * (2.2 + 2.5 * Math.abs(got)); d += `${i ? 'L' : 'M'}${(u * 24).toFixed(1)} ${(-42 + y).toFixed(1)}`; e = `L${(u * 24).toFixed(1)} ${(-27 + y).toFixed(1)}` + e; }
    $.cloth.setAttribute('d', d + e + 'Z'); put($.cloth, at(fx, fy - 1), smooth((a - .9) / .4));
    burst($.burst, B2[0], B2[1], calm ? 9 : T > 8 ? T - 8.18 : T - 3.3, 17);
    put($.k1, at(250 + Math.sin(t * .22) * 9, 46, 0, .95), .4 * smooth((a - .2) / .8)); put($.k2, at(44 - Math.sin(t * .17) * 8, 112, 0, .7), .3 * smooth((a - .4) / .8));
    const n = calm ? 0 : h; put($.l0, `translate(118 ${(64 - 8 * n).toFixed(1)})`, smooth((a - .5) / .5) * (1 - smooth(n / .45)) * w || (T > 9.3 ? 1 - smooth(n / .45) : 0)); put($.l1, `translate(118 ${(72 - 8 * n).toFixed(1)})`, smooth((n - .55) / .45));
    const v = calm ? 0 : (o.v || 0), q = Math.atan2(slopeY(o.x - 3, h) - slopeY(o.x + 3, h), -6); $.speed.setAttribute('d', [-6, 0, 6].map((s, i) => `M${-17 - i % 2 * 5} ${s}h${(-13 * v).toFixed(1)}`).join('')); put($.speed, `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) rotate(${(q * 57.3).toFixed(1)})`, v > .15 ? smooth((v - .15) / .5) * .8 : 0);
  },
  art: <><path data-n="k1" d={cloud} /><path data-n="k2" d={cloud} />{dots.map((_, j) => <circle key={j} data-n={'d' + j} r="2.6" className="fill" />)}<Pen n="pole" d="M0 0v-44" /><path data-n="cloth" className="green" /><path data-n="speed" /><path data-n="burst" /><text data-n="l0">بالتدريج</text><text data-n="l1">مرة وحدة</text></>,
};

/* ---------- 4: a week of stamps, with one slip ---------- */
const bead = i => 327 - i * 49, rowY = 196, SLIP = 4, B3 = i => [bead(i), rowY - 17 - R - 1], S3 = [bead(0), rowY - 76], C3 = 7.2;
const days = [[-1, 1, B3(0), B3(0), 0], ...[0, 1, 2, 3, 4, 5].map(i => [.42 + i * .8, .6, B3(i), B3(i + 1), i === SLIP ? 44 : 30]), [6, 1.2, B3(6), B3(0), 66]], landed = i => i ? 1.02 + (i - 1) * .8 : 0;
const weekly = {
  still: 5.6, line: () => flat(rowY), start: S3,
  ball: t => { if (t < .55) { const p = t / .55; return { ...still(S3[0], mix(S3[1], B3(0)[1], p * p)), s: -.14 * Math.sin(Math.PI * p), air: 1 }; } return play(days, (t - .55) % C3); },
  draw($, { t, a, sink, calm }) {
    const on = t >= .55, T = on ? (t - .55) % C3 : 0, sun = calm ? .6 : clamp(T / 6.2), ang = Math.PI * sun;
    LETTERS.forEach((_, i) => {
      const x = bead(i), age = on ? T - landed(i) : -1, w = age < 0 ? 0 : smooth(age / .2) * (1 - smooth((T - 6.1 - (6 - i) * .1) / .3)), q = spring(age, i === SLIP ? .1 : .2, 8, 18), y = rowY + sink(x), show = smooth((a - i * .06) / .4), shake = i === SLIP ? spring(age, 10, 5, 22) : 0;
      put($['g' + i], at(x, y, shake, (1 + q * .6) * mix(.6, 1, show), (1 - q) * mix(.6, 1, show)), show);
      if (i !== SLIP) { $['f' + i].setAttribute('transform', `scale(${w.toFixed(3)})`); pen($['m' + i], w < .02 ? 0 : clamp((age - .06) / .3)); $['m' + i].style.opacity = w; } else { pen($['m' + i], clamp((age - .06) / .3)); $['m' + i].style.opacity = w; }
      $['r' + i].setAttribute('r', (17 + 13 * (1 - (1 - clamp(age / .7)) ** 2)).toFixed(1)); $['r' + i].style.opacity = i === SLIP || age < 0 || calm ? 0 : .7 * (1 - smooth(age / .7));
      put($['l' + i], `translate(${x} ${(rowY + 46 + sink(x) * .5).toFixed(1)})`, show * mix(.6, 1, w)); $['l' + i].style.fill = w > .5 ? 'var(--tx)' : '';
    });
    /* the sun crosses the sky once a week */
    put($.sun, at(180 + 150 * Math.cos(ang), 128 - 92 * Math.sin(ang), -t * 14, 1), (calm ? 1 : smooth(T / .7) * (1 - smooth((T - 5.6) / .6))) * .75);
    put($.k1, at(250 + Math.sin(t * .2) * 12, 74, 0, .95), smooth((a - .3) / .8)); /* the sun passes behind it */
  },
  art: <><g data-n="sun"><circle r="10" className="thin" />{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <path key={i} d="M16 0h5" transform={`rotate(${i * 45})`} />)}</g><path data-n="k1" d={cloud} className="solid far" />
    {LETTERS.map((l, i) => <g key={i} data-n={'g' + i}><circle data-n={'r' + i} className="thin" /><circle r="16" className="hole" />{i !== SLIP && <circle data-n={'f' + i} r="17" className="full-dot" />}<path data-n={'m' + i} pathLength="1" d={i === SLIP ? 'M-6 0h12' : 'M-6 .5l4.200 4.200L6.500-4.500'} className={i === SLIP ? 'dash' : 'tickmark'} /></g>)}
    {LETTERS.map((l, i) => <text key={i} data-n={'l' + i}>{l}</text>)}</>,
};

/* ---------- 5: a craving rises, you swap it, it settles ---------- */
const WHY = [ /* the four reasons, each with the thing that replaces it */
  ['M3-32l-12 18h8l-3 14 13-20h-8z', 'M-17-2h34v-5c-7-1-12-4-16-10l-6 3c-4 2-8 1-11-3zM-1-9l3-3M4-6l3-3'],
  ['M-11-16h22c0 9-4 16-11 16s-11-7-11-16zM-9-11h18', 'M-2 0v-33h4v33zM2-32h6M2-28h6M2-24h6'],
  ['M0-30a14.500 14.500 0 1 0 .01 0M0-24v9l6 4', 'M-8-30h16a2 2 0 0 1 2 2v26a2 2 0 0 1-2 2h-16a2 2 0 0 1-2-2v-26a2 2 0 0 1 2-2zM-2-4h4'],
  ['M-16-31h23v15h-13l-6 6v-6h-4zM-11-24h12M11-22h6v14h-3v5l-5-5h-12v-3', 'M-10-28h20l-3 28h-14zM-8.500-16c4-3 8 3 17 0'],
], C4 = 8.6, whyX = [316, 254, 106, 44], whyWord = [TRIGGER.stress, 'بعد القهوة', TRIGGER.bored, TRIGGER.friends], ORDER = [1, 2, 0, 3];
const swell = t => { const T = t % C4; return 5 + 43 * (T < 3 ? smooth(T / 3) : 1 - smooth((T - 3) / 3.2)); };
const waveY = (x, t) => 206 + swell(t) * smooth(Math.min(x, W - x) / 95) * Math.sin(x / 40 + t * 1.5);
const craving = {
  still: 2.4, line: t => curve(x => waveY(x, t)), start: [180, 206 - R - 1],
  ball(t) { const n = waveY(184, t) - waveY(176, t), l = n / 8, h = Math.hypot(1, l); return still(180 + (R + 1) * l / h, waveY(180, t) - (R + 1) / h); },
  draw($, { t, a, sink, calm }) {
    const T = t % C4, k = ORDER[Math.floor(t / C4) % 4], lit = smooth((T - .5) / .6) * (1 - smooth((T - 7.6) / .6)), turn = smooth((T - 4.6) / .6) * (1 - smooth((T - 7.7) / .6)), y = x => waveY(x, t);
    WHY.forEach((_, i) => {
      const me = i === k, x = whyX[i], f = me ? Math.cos(turn * Math.PI) : 1, pop = me ? spring(T - 5.2, .16, 8, 18) : 0, c = smooth((a - i * .1) / .5), z = mix(.95, 1.3, me ? lit : 0) * mix(.7, 1, c);
      put($['w' + i], at(x, y(x) + sink(x) - 2, tiltOf(sink, x, y) * .8, z * Math.max(.04, Math.abs(f)) * (1 + pop), z * (1 - pop)), c * (me ? 1 : 1 - .62 * lit));
      pen($['a' + i], calm ? 1 : (a - .1 - i * .1) / .8); $['a' + i].style.opacity = f >= 0 ? 1 : 0; $['b' + i].style.opacity = f < 0 ? 1 : 0;
    });
    ['s1', 's2'].forEach((n, i) => { const f = k === 1 ? Math.cos(turn * Math.PI) : 1; wisp($[n], (i ? 4 : -4), -21, 13, t + i * .25, f > .5 ? .7 * smooth((a - .8) / .6) : 0); });
    const bx = whyX[k]; burst($.burst, bx, y(bx) + sink(bx) - 22, calm ? 9 : T - 5.1, 28, 10);
    const word = whyWord[k]; if ($.l0.textContent !== word && lit < .05) $.l0.textContent = word;
    put($.l0, `translate(180 ${(78 - 8 * smooth((T - 4.5) / .5) + 8 * (1 - smooth((T - .5) / .6))).toFixed(1)})`, smooth((T - .5) / .6) * (1 - smooth((T - 4.5) / .4))); put($.l1, `translate(180 ${(86 - 8 * smooth((T - 4.9) / .5)).toFixed(1)})`, smooth((T - 4.9) / .5) * (1 - smooth((T - 7.5) / .6)));
  },
  art: <>{WHY.map((d, i) => <g key={i} data-n={'w' + i}><Pen n={'a' + i} d={d[0]} /><path data-n={'b' + i} d={d[1]} />{i === 1 && <><path data-n="s1" className="thin" /><path data-n="s2" className="thin" /></>}</g>)}<path data-n="burst" /><text data-n="l0" /><text data-n="l1">عدّت الرغبة</text></>,
};

/* ---------- 6: up the stairs ---------- */
const corners = []; { let x = 330, y = 276; corners.push([W, y], [x, y]); for (let i = 0; i < 5; i++) { y -= 37; corners.push([x, y]); x -= 54; corners.push([x, y]); } corners.push([0, y]); }
const stairs = soften(along(corners), 2), S5 = [346, 276 - R - 1], step = i => [303 - 54 * i, 276 - 37 * (i + 1) - R - 1];
const climb = [0, 1, 2, 3, 4].map(i => [.3 + i * .9, .66, i ? step(i - 1) : S5, step(i), 30]), up = i => .96 + i * .9;
const BADGE = [null, 'M-9-7h18v15h-18zM-9-2h18M-4-10v5M4-10v5M-3 3l2 2 4-4', 'M-11 2c4-9 7-9 11 0s7 9 11 0', 'M0 8c-14-9-9-18-3-17 2 .4 3 2.500 3 4 0-1.500 1-3.600 3-4 6-1 11 8-3 17z', 'M-8 0l5.500 6L9-6'];
const difference = {
  still: 5.2, line: () => stairs, start: S5,
  ball: t => t < 6 ? play(climb, t) : play([[-1, .5, step(4), step(4), 0], [.3, .75, step(4), step(4), 26]], (t - 6) % 2.9),
  draw($, { t, a, sink, calm }) {
    BADGE.forEach((_, i) => { const age = t - up(i), w = smooth(age / .22), z = w * (1 + spring(age, .22, 6, 15)); put($['b' + i], at(step(i)[0], step(i)[1] + R + 24 + sink(step(i)[0]) * .6, 0, z), w); if (i) pen($['p' + i], calm ? 1 : (age - .02) / .45); });
    const top = t - up(4), fx = 18, fy = 91 + sink(fx), raise = smooth(top / .8);
    pen($.pole, calm ? 1 : (a - .3) / .7); $.pole.setAttribute('transform', at(fx, fy - 1));
    let d = '', e = ''; for (let i = 0; i <= 8; i++) { const u = i / 8, y = Math.sin(u * 4 - t * 3.6) * u * 2.6; d += `${i ? 'L' : 'M'}${(u * 25).toFixed(1)} ${(-46 + y).toFixed(1)}`; e = `L${(u * 25).toFixed(1)} ${(-30 + y).toFixed(1)}` + e; }
    $.cloth.setAttribute('d', d + e + 'Z'); put($.cloth, at(fx, fy - 1 + 26 * (1 - raise)), raise);
    const again = t > 6.4 ? (t - 6) % 2.9 - 1.05 : -1; burst($.burst, step(4)[0], step(4)[1], calm ? 9 : again > 0 ? again : top, 18, 10);
    [[128, 40], [176, 74], [52, 150], [232, 96]].forEach(([x, y], i) => { const o = Math.max(0, Math.sin(t * 1.3 + i * 1.9)) * smooth(top / .8); put($['z' + i], at(x, y, t * 12, .5 + .5 * o), o * .8); });
    put($.k1, at(262 + Math.sin(t * .2) * 9, 52, 0, .9), .35 * smooth((a - .3) / .8)); put($.k2, at(70 - Math.sin(t * .17) * 8, 238, 0, .8), .25 * smooth((a - .5) / .8));
  },
  art: <><path data-n="k1" d={cloud} /><path data-n="k2" d={cloud} />{BADGE.map((d, i) => <g key={i} data-n={'b' + i}>{i ? <Pen n={'p' + i} d={d} /> : <use href="#sar" x="-9" y="-10" width="18" height="20" className="fill" />}</g>)}<Pen n="pole" d="M0 0v-48" /><path data-n="cloth" className="green" />{[0, 1, 2, 3].map(i => <path key={i} data-n={'z' + i} d="M-6 0h12M0-6v12" />)}<path data-n="burst" /></>,
};

export const SCENE_ART = [habits, money, ways, weekly, craving, difference];
