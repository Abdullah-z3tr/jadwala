import { useEffect, useRef, useState } from 'react';
import { IconButton, Rise, calm, useLoop } from './ui.jsx';
import { WORDS } from './text.js';
import { clamp, mix, smooth } from './thread.js';

/* Words that people say to each other when it gets hard. Each one has its own line, and the line draws the meaning:
   a habit walked down the stairs, seven falls and eight rises, a long flat road with a sunrise at its end.
   The pen reaches the left edge when it is time for the next one, and starts again from the right at that very moment.
   A soft swell always runs through the line, so it never stands still, not even while the words are paused. */
const N = 120, TAU = Math.PI * 2, bell = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));
const steps = (u, n) => { const k = Math.min(u * n, n - 1e-6), i = Math.floor(k); return (i + smooth((k - i - .72) / .28)) / n; };
const toss = (u, a, b, h, y0, y1) => { const f = (u - a) / (b - a); return mix(y0, y1, f) + h * 4 * f * (1 - f); };
const FLAG = 'M0 0v-30M0-30c5-3 9 3 15 0v11c-6 3-10-3-15 0', STAR = 'M0-34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z', CHECK = 'M-6-13l4 4 8-9';
/* [shape of the line from right to left, things drawn on it as the pen passes: [where, drawing]] */
const LINE = [
  [u => .76 - .7 * steps(u, 5), [[.07, 'M-12-5v-26h24v26zM0-31v26M-12-18h24']]],
  [u => .06 + .58 * u ** 3.2, [[.95, 'M0 0c-2-9-1-17 2-26M2-26c-4-7-11-8-16-4M2-26c-7-2-12 2-13 8M2-26c5-7 12-7 16-2M2-26c7-1 11 3 12 9M2-26c0-5 1-8 3-11']]],
  [u => .1 + .24 * bell(u, .07, .03) + .42 * u + .06 * Math.sin(u * 13) * smooth((u - .12) * 4), [[.95, FLAG]]],
  [u => .08 + (.22 + .48 * u) * (1 - Math.cos(TAU * 3.5 * u)) / 2, [[.965, STAR]]],
  [u => .1 + .6 * bell(u, .4, .12) + .2 * bell(u, .64, .07) + .04 * Math.sin(u * 20) * smooth((u - .8) * 6), [[.4, FLAG]]],
  [u => .3 - .2 * Math.cos(TAU * 5 * u), [.1, .3, .5, .7, .9].map(u => [u, CHECK])],
  [u => .08 + (.34 + .28 * smooth((u - .86) / .12)) * (1 - Math.cos(TAU * 7.5 * u)) / 2, [[.97, STAR]]],
  [u => .08 + .62 * u * (.6 + .4 * Math.cos(TAU * 3 * u)), [[.66, STAR], [.965, STAR]]],
  [u => .2 + .36 * u + .15 * Math.sin(TAU * 3 * u), [[.95, FLAG]]],
  [u => u < .19 ? toss(u, 0, .19, .26, .08, .08) : u < .39 ? toss(u, .19, .39, .36, .08, .08) : u < .6 ? toss(u, .39, .6, .3, .08, .08) : toss(u, .6, 1, .42, .08, .5), [[.955, 'M-15 6h26M-11 6l3 15h12l3-15M-5 6l2 15M1 6l-1 15']]],
  [u => .1 + .5 * u + .06 * Math.sin(TAU * 5 * u), [[.93, 'M-8-18a8 8 0 1 0 16 0a8 8 0 1 0-16 0M0-31v-5M0-5v0M13-18h5M-13-18h-5M9-27l4-4M-9-27l-4-4']]],
  [u => .08 + .5 * steps(u, 7), [[.93, 'M-18 0L0-22 18 0M0-22l-5 22M0-22l5 22M0-22v-6']]],
  [u => .2 + .3 * bell(u, .84, .1), [[.16, 'M-20-15a6 6 0 1 0 12 0a6 6 0 1 0-12 0M-8-15h21M13-15v7M7-15v5'], [.84, 'M-11-3a11 11 0 0 1 22 0M0-20v-6M13-15l5-5M-13-15l-5-5M17-4h6M-17-4h-6']]],
].map(([f, marks]) => ({ y: Array.from({ length: N + 1 }, (_, i) => f(i / N)), marks }));
const LONG = WORDS.map(w => 7 + .34 * w[0].split(' ').length), dayOfYear = () => Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / 864e5);

function Drawing({ at, live, next }) {
  const box = useRef(null), size = useRef([300, 120]), q = useRef({ c: LINE[Math.max(0, at)].y.slice(), y: [], t: 0, e: 0, at: -1, out: 0, from: 0, m: {} }), el = useRef(null);
  useEffect(() => {
    const b = box.current, fit = () => { size.current = [b.clientWidth, b.clientHeight]; q.current.dirty = 1; }, ro = new ResizeObserver(fit); ro.observe(b); fit();
    el.current = Object.fromEntries([...b.querySelectorAll('[data-n]')].map(e => [e.dataset.n, e])); return () => ro.disconnect();
  }, []);
  useLoop((_, dt) => {
    const o = q.current, $ = el.current, [W, H] = size.current, still = calm(); if (!$ || !live.current.near && !o.dirty) return; o.dirty = 0;
    if (o.at !== at) { if (o.at >= 0 && !still) { o.out = 1; o.from = o.e; } o.at = at; o.e = 0; o.due = -1; o.was = o.c.slice(); o.g = 0; }
    /* the old ink runs off to the left while the line bends into its next shape and the new ink sets out */
    o.out = Math.max(0, o.out - dt / .9);
    if (still) o.e = +(at >= 0); else if (live.current.run && at >= 0) { o.e = Math.min(1, o.e + dt / LONG[at]); if (o.e === 1 && !o.out && o.due !== at) { o.due = at; next(); } }
    const goal = LINE[Math.max(0, at)].y, k = smooth(o.g = still ? 1 : Math.min(1, (o.g || 0) + dt / 1.1)), c = o.c, was = o.was || goal, y = o.y, A = still ? 0 : .027; o.t += dt;
    for (let i = 0; i <= N; i++) { c[i] = mix(was[i], goal[i], k); y[i] = c[i] + A * (Math.sin(i / N * TAU * 1.7 - o.t * 1.9) + .45 * Math.sin(i / N * TAU * 3.6 - o.t * 2.7)); }
    const X = u => W * (1 - u), Y = v => H - 8 - v * (H - 52) * 1.28, val = u => { const i = Math.min(N - 1, Math.floor(u * N)); return mix(y[i], y[i + 1], u * N - i); };
    const r = v => Math.round(v * 10) / 10, trace = (a, b) => { let d = `M${r(X(a))} ${r(Y(val(a)))}`; for (let i = Math.ceil(a * N + 1e-6); i < b * N; i++) d += `L${r(X(i / N))} ${r(Y(y[i]))}`; return d + `L${r(X(b))} ${r(Y(val(b)))}`; };
    const put = (ink, tip, a, b, show) => { const on = b - a > .002; if (on) $[ink].setAttribute('d', trace(a, b)); $[ink].style.opacity = +on; $[tip].setAttribute('transform', `translate(${X(b).toFixed(1)} ${Y(val(b)).toFixed(1)})`); $[tip].style.opacity = show; };
    $.track.setAttribute('d', trace(0, 1)); put('ink', 'tip', 0, o.e, still ? 0 : smooth(o.e * 40));
    put('old', 'oldTip', o.out ? o.from * smooth(1 - o.out) : 0, o.out ? o.from : 0, o.out ? smooth(o.out * 2 - 1) : 0);
    LINE.forEach((l, i) => l.marks.forEach(([u], j) => {
      const id = `${i}-${j}`, e = $[id], on = i === at && o.e >= u; let m = o.m[id] || 0; if (!on && !m) return;
      m = o.m[id] = still ? +on : clamp(m + (on ? dt / .8 : -dt / .4)); const p = smooth(m), x = clamp(X(u), 20, W - 20);
      e.style.opacity = p ? 1 : 0; e.style.strokeDasharray = p === 1 ? 'none' : '1 1'; e.style.strokeDashoffset = 1 - p; e.setAttribute('transform', `translate(${x.toFixed(1)} ${(Y(val(u)) - 1).toFixed(1)})`);
    }));
  }, [at]);
  return <div className="w-draw" ref={box} aria-hidden="true"><svg>
    <path data-n="track" className="w-track" /><path data-n="old" /><path data-n="ink" /><g data-n="oldTip"><circle r="4.500" /></g><g data-n="tip"><circle r="4.500" /></g>
    {LINE.map((l, i) => l.marks.map(([, d], j) => <path key={i + '-' + j} data-n={`${i}-${j}`} d={d} pathLength="1" style={{ opacity: 0 }} />))}
  </svg></div>;
}

/* every line sits in the same cell, so the section is as tall as the longest one and nothing below ever moves */
const Split = ({ text }) => { let n = 0; return text.split(' / ').map((half, h) => <span key={h} className="w-half">{half.split(' ').map((w, i) => <span key={i}><i style={{ '--w': n++ }}>{w}</i> </span>)}</span>); };
export function Words({ hop }) {
  const [a, set] = useState({ on: -1, out: -1 }), [stop, setStop] = useState(false), [said, setSaid] = useState(false), box = useRef(null), live = useRef({ near: false, seen: false, run: false }), from = useRef(null), still = calm();
  const go = (n, by) => { set(o => { const i = ((o.on + n) % WORDS.length + WORDS.length) % WORDS.length; return { on: i, out: o.on }; }); setSaid(!!by); if (hop) hop(); };
  const sync = () => { const l = live.current; l.run = l.seen && !l.stop && !document.hidden && !document.querySelector('dialog[open]'); };
  live.current.stop = stop; useEffect(sync, [stop]);
  useEffect(() => {
    const io = new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; live.current.seen = v; sync(); if (v) set(o => o.on < 0 ? { on: dayOfYear() % WORDS.length, out: -1 } : o); }, { rootMargin: '0px 0px -22% 0px' }), near = new IntersectionObserver(e => { live.current.near = e[e.length - 1].isIntersecting; }); io.observe(box.current); near.observe(box.current);
    const id = setInterval(sync, 400); document.addEventListener('visibilitychange', sync); return () => { io.disconnect(); near.disconnect(); clearInterval(id); document.removeEventListener('visibilitychange', sync); };
  }, []);
  const w = WORDS[Math.max(0, a.on)], state = i => i === a.on ? 1 : i === a.out ? 2 : 0;
  return <section className="words" id="words" aria-labelledby="wordsTitle">
    <i className="knot" data-k="curl" data-n="curl" />
    <div className="w-in" ref={box} onPointerDown={e => { from.current = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; }} onPointerCancel={() => { from.current = null; }}
      onPointerUp={e => { const f = from.current; from.current = null; if (!f) return; const dx = e.clientX - f[0]; if (Math.abs(dx) > 44 && Math.abs(dx) > 1.6 * Math.abs(e.clientY - f[1])) go(dx > 0 ? 1 : -1, true); }}>
      <h2 id="wordsTitle" className="sr-only">كلام يشد من عزمك</h2>
      <p className="sr-only" aria-live={said ? 'polite' : 'off'}>{`${w[0].replace(' / ', '، ')} ${w.slice(1).join('، ')}`}</p>
      <div className="w-stack" aria-hidden="true">{WORDS.map(([t], i) => <p key={i} data-on={state(i)}><Split text={t} /></p>)}</div>
      <i className="knot" data-k="go" data-n="words" />
      <Drawing at={a.on} live={live} next={() => go(1)} />
      <i className="knot w-out" data-k="go" data-n="wordsOut" data-rest="0" />
      <div className="w-foot">
        <div className="w-who" aria-hidden="true">{WORDS.map(([, who, role], i) => <p key={i} data-on={state(i)}><b>{who}</b>{role && <span>{role}</span>}</p>)}</div>
        <div className="w-keys">
          <IconButton n="back" label="العبارة اللي قبلها" onClick={() => go(-1, true)} />
          {!still && <IconButton n={stop ? 'play' : 'pause'} label={stop ? 'كمّل تبديل العبارات' : 'وقّف تبديل العبارات'} onClick={() => setStop(!stop)} />}
          <IconButton n="next" label="العبارة اللي بعدها" onClick={() => go(1, true)} />
        </div>
      </div>
    </div>
  </section>;
}
