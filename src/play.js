/* «عدّها»: the rules of the small game, and how it is painted. The person rolls along the thread in a little cart and hops over the five habits.
   One unit is one pixel at scale 1. The world runs to the left, the way Arabic does. No page code here, so the rules can be tested. */
import { clamp } from './thread.js';
import { drawFace } from './head.js';
import { tint, veils } from './smoke.js';

const TAU = Math.PI * 2, UP = 2645, HELD = 1794, DOWN = 2530, HOP = 800, STEP = 1 / 120;
export const AIR = 3, WHEEL = 17;
export const KINDS = { cig: { w: 52, h: 64 }, vape: { w: 26, h: 86 }, shisha: { w: 60, h: 98 }, dzrt: { w: 40, h: 47 }, soda: { w: 34, h: 68 } };
export const hill = x => 15 * Math.sin(x * .0041) + 8 * Math.sin(x * .0097 + 1.3);
const slope = x => .0615 * Math.cos(x * .0041) + .0776 * Math.cos(x * .0097 + 1.3);

export function createGame({ habit = 'cig', auto = false, random = Math.random } = {}) {
  const g = {
    state: auto ? 'run' : 'ready', auto, t: 0, s: 0, v: auto ? 220 : 90, Y: hill(0), vy: 0, on: true, hold: false, want: 0, free: 0, n: 0, coins: 0, air: AIR, safe: 0, by: null, over: 0,
    list: [], bits: [], next: 0, ahead: 330, since: 0, last: '', spin: 0, tilt: 0, bob: 0, vb: 0, twang: { a: 0, t: 9, x: 0 }, hurt: 9, glad: 9, events: [],
    start() { if (g.state !== 'ready') return; g.state = 'run'; g.next = g.s + Math.max(g.ahead + 60, 430); },
    press() { if (g.state === 'ready') g.start(); if (g.state === 'run') { g.want = .14; g.hold = true; } },
    release() { g.hold = false; },
    step(dt) { let left = Math.min(dt, .1); while (left > 1e-6) { tick(Math.min(STEP, left)); left -= STEP; } },
  };
  if (auto) g.next = 260;
  const pickKind = () => { const all = Object.keys(KINDS), bag = [...all, habit, habit].filter(k => k !== g.last); return g.last = bag[Math.floor(random() * bag.length)]; };
  const puff = (x, y, n, kind, power = 1) => { for (let i = 0; i < n; i++) { const a = random() * TAU, q = (.3 + random() * .7) * power; g.bits.push({ x, y, vx: Math.cos(a) * 62 * q, vy: Math.sin(a) * 46 * q + (kind === 'smoke' ? 26 : 60) * power, r: kind === 'smoke' ? 6 + random() * 7 : 1.6 + random() * 1.8, age: 0, life: kind === 'smoke' ? .9 + random() * .7 : .45 + random() * .35, kind }); } };
  const speed = () => g.auto ? 250 : Math.min(288 + 5 * g.n, 505, Math.max(330, g.ahead / .74));

  function add() {
    const run = speed(), hard = Math.min(1, g.n / 60), x = g.next, kind = pickKind(); let end = x;
    g.list.push({ x, kind, seed: random(), ...KINDS[kind] });
    /* two small ones close together, once the first ten are behind */
    if (g.n > 11 && (kind === 'dzrt' || kind === 'soda') && random() < .4) { end = x + 46; g.list.push({ x: end, kind: 'dzrt', seed: random(), ...KINDS.dzrt }); }
    if (random() < .55) for (const i of [-1, 0, 1]) g.list.push({ x: (x + end) / 2 + i * 46, y: i ? 150 : 162, kind: 'coin', seed: random(), item: true });
    const gap = run * 1.09 + 44 + random() * run * (.95 - .4 * hard), mid = end + gap / 2;
    if (g.air < AIR && g.since > 3 && random() < .55) { g.since = 0; g.list.push({ x: mid, y: 82, kind: 'glass', seed: random(), item: true }); }
    else if (random() < .4) for (const i of [-1, 0, 1]) g.list.push({ x: mid + i * 34, y: 70, kind: 'coin', seed: random(), item: true });
    g.next = end + gap;
  }
  function tick(h) {
    g.t += h; g.hurt += h; g.glad += h; g.twang.t += h; if (g.state === 'over') g.over += h; const run = g.state === 'run';
    g.v += ((run ? speed() : g.state === 'ready' ? 90 : 0) - g.v) * (1 - Math.exp(-h * (g.state === 'over' ? 2.4 : 2.8))); g.s += g.v * h; g.spin += g.v * h / WHEEL; if (g.safe > 0) g.safe -= h;
    if (run) while (g.next < g.s + g.ahead + 90) add();
    /* the page's own copy of the game plays by itself */
    if (g.auto && g.on) { const o = g.list.find(q => !q.item && q.x > g.s + 8); if (o) { const lead = (o.x - g.s) / g.v; if (lead < .31) { g.want = .1; g.hold = o.h > 80; } } }
    /* up and down */
    g.want -= h; const ground = hill(g.s); if (g.on) g.free = .07; else g.free -= h;
    if (g.want > 0 && g.free > 0) { g.vy = HOP + (g.on ? slope(g.s) * g.v * .5 : 0); g.on = false; g.free = 0; g.want = 0; g.vb -= 70; g.events.push(['hop']); }
    if (g.on) g.Y = ground;
    else { g.vy -= (g.vy > 0 ? (g.hold ? HELD : UP) : DOWN) * h; g.Y += g.vy * h; if (g.Y <= ground && g.vy < 0) { const hit = -g.vy; g.Y = ground; g.vy = 0; g.on = true; g.vb -= hit * .16; g.twang = { a: Math.min(15, hit * .018), t: 0, x: g.s }; puff(g.s, ground + 3, 3, 'smoke', .35); g.events.push(['land']); } }
    g.tilt += ((g.on ? Math.atan(slope(g.s)) : clamp(g.vy * .00022, -.14, .16)) - g.tilt) * (1 - Math.exp(-h * 12)); g.vb += (-g.bob * 420 - g.vb * 17) * h; g.bob += g.vb * h;
    /* what is met on the way */
    for (const o of g.list) {
      const dx = o.x - g.s, up = g.Y - hill(o.x);
      if (o.item) { if (!o.got && Math.abs(dx) < 27 && o.y > up + 8 && o.y < up + 134 && run) { o.got = .001; if (o.kind === 'coin') { g.coins++; puff(o.x, hill(o.x) + o.y, 5, 'gold'); g.events.push(['coin']); } else { g.air = Math.min(AIR, g.air + 1); puff(o.x, hill(o.x) + o.y, 8, 'go'); g.glad = 0; g.events.push(['glass']); } } if (o.got) o.got += h * 4; continue; }
      const half = 17 + o.w * .3;
      if (run && !o.hit && !o.done && Math.abs(dx) < half && up < o.h * .78 && g.safe <= 0) {
        o.hit = true; g.air--; g.safe = 1.7; g.v *= .42; g.hurt = 0; g.by = o.kind; g.vb -= 120; puff(o.x, hill(o.x) + o.h * .5, 15, 'smoke', 1.5); g.events.push(['hit', o.kind]);
        if (g.air <= 0) { g.state = 'over'; g.hold = false; g.events.push(['over']); }
      }
      if (!o.done && dx < -half) { o.done = true; o.fade = 0; puff(o.x, hill(o.x) + o.h * .45, 5, 'smoke', .8); if (!o.hit && run) { g.n++; g.since++; g.events.push(['pass']); if (g.n % 10 === 0) { g.glad = 0; g.events.push(['ten', g.n]); } } }
      if (o.done || o.hit) o.fade = (o.fade || 0) + h * 2.1;
      else if ((o.kind === 'vape' || o.kind === 'shisha') && dx < g.ahead) { o.due = (o.due || .1) - h; if (o.due < 0) { o.due = .16; g.bits.push({ x: o.x + (o.kind === 'shisha' ? 0 : 1), y: hill(o.x) + o.h, vx: -4 + random() * 8, vy: 30 + random() * 12, r: 3 + random() * 2.5, age: 0, life: 1.2 + random() * .5, kind: 'smoke' }); } }
    }
    for (const b of g.bits) { b.age += h; b.x += b.vx * h; b.y += b.vy * h; const k = Math.exp(-h * (b.kind === 'smoke' ? 2.2 : 1.2)); b.vx *= k; b.vy = b.kind === 'smoke' ? b.vy * k + 14 * h : b.vy - 190 * h; }
    if (g.bits.length && g.bits[0].age > g.bits[0].life) g.bits = g.bits.filter(b => b.age < b.life); if (g.list.length && g.list[0].x < g.s - 420) g.list = g.list.filter(o => o.x > g.s - 420);
    if (g.events.length > 40) g.events.splice(0, 20);
  }
  return g;
}

/* ---------- the picture ---------- */
const seeded = (() => { let s = 77; return () => { s = s * 16807 % 2147483647; return s / 2147483647; }; })();
const STARS = Array.from({ length: 54 }, () => [seeded(), seeded() ** 1.4 * .62, .5 + seeded() * .9, seeded() * TAU]), HAZE = Array.from({ length: 10 }, (_, i) => [seeded(), .16 + seeded() * .66, .8 + seeded() * .7, .1 + seeded() * .32, i > 7]);
const blob = rgb => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); for (const [p, a] of [[0, .62], [.35, .36], [.7, .1], [1, 0]]) g.addColorStop(p, `rgb(${rgb} / ${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; };
/* the page's own colours, and the soft round shapes made from them */
export function inks(dark) {
  const bg = dark ? [20, 24, 22] : [244, 241, 234], tx = dark ? [236, 231, 221] : [28, 31, 29], go = [127, 181, 154], m = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), css = a => `rgb(${a.join(' ')})`;
  const smoke = dark ? [150, 158, 153] : [120, 124, 118];
  return { dark, tx: css(tx), go: css(go), far: css(m(bg, m(tx, go, .45), dark ? .055 : .06)), mid: css(m(bg, m(tx, go, .5), dark ? .095 : .11)), near: css(m(bg, m(tx, go, .55), dark ? .14 : .17)), smoke: smoke.join(' '), puff: blob(smoke.join(' ')), glow: blob(go.join(' ')), moon: css(m(bg, tx, dark ? .86 : .12)), gold: dark ? '#E2BE72' : '#B98F3E' };
}
/* the hanging smoke is made a little later, so it never holds the page back */
export const addSmoke = ink => { if (!ink.veil) ink.veil = veils().map(v => tint(v, ink.smoke)); };
/* a sharp copy at the size it is shown */
export function fit(img, [x0, y0, x1, y1], h) { const k = h / (y1 - y0), c = document.createElement('canvas'); let w = x1 - x0, t = y1 - y0, from = img, sx = x0, sy = y0; while (t > h * 2) { const n = document.createElement('canvas'); n.width = Math.ceil(w / 2); n.height = Math.ceil(t / 2); const q = n.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(from, sx, sy, w, t, 0, 0, n.width, n.height); from = n; sx = sy = 0; w = n.width; t = n.height; } c.width = Math.max(1, Math.round((x1 - x0) * k)); c.height = Math.max(1, Math.round(h)); const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(from, sx, sy, w, t, 0, 0, c.width, c.height); return c; }
/* where things are inside img/game.avif */
export const SHEET = { ball: i => [i * 112, 0, 112, 112], coin: i => [i * 120, 112, 120, 120], glass: [1216, 112, 96, 120], cart: [0, 232, 264, 148] };
/* the part of each habit picture that holds the object */
export const CROP = { cig: [55, 101, 532, 693], vape: [217, 35, 384, 613], shisha: [103, 40, 505, 701], dzrt: [77, 37, 520, 559], soda: [136, 37, 464, 694] };

/* the person in the cart on the rolling ball, standing on (0, 0). "o" holds the spin of the ball and the spring of the seat */
export function rider(c, art, V, o) {
  const sq = clamp(o.bob * .012, -.16, .12), b = SHEET.ball(((Math.floor(-o.spin / Math.PI * 12) % 12) + 12) % 12), cw = 80, ch = cw * 148 / 264, rim = -ch + ch * .19; c.save(); c.drawImage(art.sheet, ...b, -WHEEL, -WHEEL * 2, WHEEL * 2, WHEEL * 2);
  c.translate(0, -WHEEL * 1.62); c.scale(1 - sq * .7, 1 + sq); c.drawImage(art.sheet, ...SHEET.cart, -cw / 2, -ch, cw, ch);
  if (art.face) {
    const f = V.head, x = f.getContext('2d'); if (V.looked !== V.pose.join()) { V.looked = V.pose.join(); x.clearRect(0, 0, 184, 212); drawFace(x, art.face, ...V.pose); }
    c.save(); c.beginPath(); c.rect(-70, rim - 160, 140, 160); c.ellipse(0, rim, cw * .415, 3.4, 0, 0, Math.PI); c.clip(); const fw = 76, fh = fw * 212 / 184; c.translate(0, rim + clamp(-o.bob * .32, -9, 9)); c.rotate(clamp(-o.vb * .0004, -.08, .08)); c.drawImage(f, -fw / 2, -fh * 187 / 212, fw, fh); c.restore();
  }
  c.restore();
}

export function paint(c, g, V, art, ink) {
  const { W, H, k, x: X, y: G } = V, wx = x => X - (x - g.s) * k, clear = V.clear, T = g.t; c.clearRect(0, 0, W, H);
  /* sky */
  const gw = Math.max(W, H) * 1.15; c.globalAlpha = (ink.dark ? .13 : .2) + .12 * clear; c.drawImage(ink.glow, W * .32 - gw / 2, G - gw * .42, gw, gw * .7);
  const mx = W * .2, my = Math.min(G - 230 * k, H * V.moon), mr = 23 * k; if (V.moon && my > mr * 1.4) { c.globalAlpha = .28 + .72 * clear; c.fillStyle = ink.moon; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); if (ink.dark) { c.globalAlpha = .16 + .3 * clear; const q = mr * 7; c.drawImage(ink.glow, mx - q / 2, my - q / 2, q, q); c.fillStyle = ink.far; c.globalAlpha = .16; for (const [a, b, r] of [[-.3, -.2, .22], [.32, .1, .3], [-.12, .42, .16]]) { c.beginPath(); c.arc(mx + a * mr, my + b * mr, r * mr, 0, TAU); c.fill(); } } }
  if (ink.dark) { c.fillStyle = ink.tx; for (const [a, b, r, p] of STARS) { c.globalAlpha = clear * (.35 + .3 * Math.sin(T * 1.3 + p)); const x = ((a * W + g.s * .012 * k) % W + W) % W; c.fillRect(x, b * G, r * 1.5, r * 1.5); } }
  /* hills, one behind the other */
  const land = (colour, base, big, small, move, f) => { c.globalAlpha = 1; c.fillStyle = colour; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 14; x += 14) { const q = (W - x) / k + g.s * move; c.lineTo(x, G + (base - big * Math.sin(q * f) - small * Math.sin(q * f * 2.7 + 2)) * k); } c.lineTo(W, H); c.fill(); };
  land(ink.far, -6, 46, 16, .10, .0052); land(ink.mid, 32, 30, 11, .24, .0071);
  const haze = front => { if (!ink.veil || clear > .985) return; HAZE.forEach(([a, b, r, m, f], i) => { if (f !== front) return; const w = r * 620 * k, span = W + w * 2, x = ((a * span + (g.s * m * k + T * (7 + i) * k)) % span + span) % span - w; c.globalAlpha = (ink.dark ? .30 : .34) * (1 - clear) * (front ? .7 : 1); c.drawImage(ink.veil[i % 3], x - w / 2, b * G - w * .22, w, w * (.40 + .05 * Math.sin(T * .3 + i))); }); }; haze(false);
  land(ink.near, 78, 17, 7, .46, .0093);
  /* the thread. It gives a little under the cart and shakes when the cart lands */
  const q = g.twang, dip = g.on ? 4.5 : 0, bend = x => (dip * Math.exp(-(((x - g.s) / 44) ** 2))) + q.a * Math.exp(-q.t * 5.5) * Math.sin(q.t * 34) * Math.exp(-(((x - q.x) / 130) ** 2)), gy = x => G - (hill(x) - bend(x)) * k;
  c.globalAlpha = 1; c.strokeStyle = ink.tx; c.lineWidth = 2.2; c.lineJoin = 'round'; c.beginPath(); for (let x = -10; x <= W + 10; x += 6) { const y = gy(g.s + (X - x) / k); x < -9 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
  /* the habits stand on it */
  for (const o of g.list) {
    const x = wx(o.x); if (x < -90 * k || x > W + 90 * k) continue; const y = gy(o.x);
    if (o.item) { const s = o.kind === 'coin', got = o.got || 0; if (got > 1) continue; const h = (s ? 27 : 40) * k * (1 + got * .5), yy = G - (hill(o.x) + o.y + (s ? 0 : 4 * Math.sin(T * 2.4 + o.seed * 9)) + got * 26) * k; c.globalAlpha = 1 - got; if (!art.sheet) continue; const r = s ? SHEET.coin(Math.floor((T * 9 + o.seed * 10) % 10)) : SHEET.glass, w = h * r[2] / r[3]; c.drawImage(art.sheet, ...r, x - w / 2, yy - h / 2, w, h); continue; }
    const pic = art[o.kind], f = o.fade || 0; if (!pic || f >= 1) continue; const h = o.h * k, w = h * pic.width / pic.height; c.save(); c.translate(x, y + 3 * k); c.rotate(-Math.atan(slope(o.x)) * -1 + (o.hit ? -.5 * f : 0)); c.globalAlpha = 1 - f; c.scale(1 + f * .16, 1 - f * .22); c.drawImage(pic, -w / 2, -h, w, h); c.restore();
  }
  /* the cart, the person in it and the ball under it */
  if (art.sheet) {
    const blink = g.safe > 0 && g.state === 'run' && Math.floor(g.safe * 11) % 2 ? .45 : 1; c.save(); c.translate(X, G - (g.Y - (g.on ? bend(g.s) : 0)) * k); c.scale(k, k); c.rotate(g.tilt); c.globalAlpha = blink; rider(c, art, V, g); c.restore();
  }
  for (const b of g.bits) { const x = wx(b.x), y = G - b.y * k, a = b.age / b.life; if (x < -40 || x > W + 40) continue; if (b.kind === 'smoke') { const r = (b.r + 22 * a) * k; c.globalAlpha = .62 * (1 - a) * Math.min(1, b.age * 14); c.drawImage(ink.puff, x - r, y - r, r * 2, r * 2); } else { c.globalAlpha = 1 - a; c.fillStyle = b.kind === 'gold' ? ink.gold : ink.go; c.beginPath(); c.arc(x, y, b.r * k, 0, TAU); c.fill(); } }
  haze(true); c.globalAlpha = 1;
}

/* where the person looks: ahead at the next thing, up at a coin, down while in the air. dt in seconds; keeps its own speed so nothing jumps */
export function look(g, V, dt) {
  const o = V.eye || (V.eye = { t: 0, u: 0 }); let t = 0, u = 0, shut = 0;
  if (g.state === 'run') { const n = g.list.find(q => q.x > g.s + 14 && !q.got && q.x < g.s + 330); t = -.40; u = -.02; if (n) { u = clamp(((n.item ? n.y : n.h * .5) - 92 - (g.Y - hill(g.s))) / 330, -.30, .28); t = -.24 - .26 * clamp((n.x - g.s) / 220); } }
  else if (g.state === 'ready') t = -.17 * Math.max(0, Math.sin(g.t * .7)); else u = -.09 * Math.exp(-g.over * .8);
  if (g.hurt < .8) { t += .34 * Math.sin(g.hurt * 21) * (1 - g.hurt / .8); u -= .1; } if (g.glad < .8) u -= .24 * Math.sin(g.glad / .8 * TAU * 1.5) * (1 - g.glad / .8);
  const e = 1 - Math.exp(-dt * 13); o.t += (t - o.t) * e; o.u += (u - o.u) * e; const p = g.t % 3.7; shut = g.hurt < .42 ? 1 : g.glad < .5 ? 1 : p < .15 ? 1 - Math.abs(p - .075) / .075 : 0;
  return [Math.round(o.t * 90) / 90, Math.round(o.u * 90) / 90, Math.round(shut * 5) / 5];
}
