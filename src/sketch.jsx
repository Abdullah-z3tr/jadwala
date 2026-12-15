import { useEffect, useRef } from 'react';
import { calm, cx, useLoop } from './ui.jsx';
import { OBJ } from './explain-art.jsx';
import { BACK } from './text.js';
import { LAND, landY } from './thread.js';

/* Small drawings in the thread's own line. Box is 32 x 32 unless said otherwise. */
export const ART = {
  heart: 'M16 26.500C8 20.500 5 16 5 11.600a5.600 5.600 0 0 1 11-1.600a5.600 5.600 0 0 1 11 1.600C27 16 24 20.500 16 26.500z',
  home: 'M4.500 15.500L16 6l11.500 9.500M7.500 13.200V26h17V13.200M13 26v-7.500h6V26',
  shoe: 'M4 22.500v-9.500c3 2 6 1 7-2l8.500 7c3 1.800 8.500 1 8.500 6H5.500A1.500 1.500 0 0 1 4 22.500zM13.800 13.300l-2 2.200M17 16l-2 2.200',
  birds: 'M2.500 12c4-2.600 7.500-.500 10 4.500c2.200-5 6-7.200 10.500-5M17.500 23c2.500-1.800 4.500-.500 6 2.500c1.200-3 3.200-4.300 6-3.200',
  clock: 'M27 16a11 11 0 1 1-22 0a11 11 0 0 1 22 0zM16 9.500V16l4.500 3',
  wind: 'M4 12.500h14.500a3.800 3.800 0 1 0-3.800-3.800M4 17.500h20a3.600 3.600 0 1 1-3.600 3.600M4 22.500h8.500a2.800 2.800 0 1 1-2.800 2.800',
  moon: 'M26 19.500A11 11 0 1 1 13 5.500a8.800 8.800 0 0 0 13 14zM23 6.500v5M20.500 9h5',
  wave: 'M2.500 14c3.500-4.500 7-4.500 10.500 0s7 4.500 10.500 0c1.800-2.300 3.600-3.400 6-3.400M2.500 21.500c3.500-4.500 7-4.500 10.500 0s7 4.500 10.500 0c1.800-2.300 3.600-3.400 6-3.400',
  coin: 'M27 16a11 11 0 1 1-22 0a11 11 0 0 1 22 0z',
  phone: 'M11.500 4h9A2.500 2.500 0 0 1 23 6.500v19a2.500 2.500 0 0 1-2.500 2.500h-9A2.500 2.500 0 0 1 9 25.500v-19A2.500 2.500 0 0 1 11.500 4zM14.500 24.500h3',
  laptop: 'M8.500 7h15A1.500 1.500 0 0 1 25 8.500V21H7V8.500A1.500 1.500 0 0 1 8.500 7zM3 21h26l-1.200 3.200a1.500 1.500 0 0 1-1.400 .8H5.600a1.500 1.500 0 0 1-1.400-.8z',
  car: 'M4 22v-5.500l3-1.500 3.500-6h10.500l4.500 6 3 1.500V22h-3M19 22h-6.500M7 22H4M7 22a2.800 2.800 0 1 0 5.600 0a2.800 2.800 0 1 0-5.600 0M19.400 22a2.800 2.800 0 1 0 5.600 0a2.800 2.800 0 1 0-5.600 0M7.500 15h17.500M16 9v6',
  kaaba: 'M4.500 9L16 5l11.500 4v14.500L16 28L4.500 23.500zM4.500 9L16 13.200L27.500 9M16 13.200V28M4.500 12.800L16 17l11.500-4.200M4.500 14.800L16 19l11.500-4.200M20 26.300v-5.200l3.200-1.200V25',
  plane: 'M28.500 5.200c-1.700-1.700-4-1.200-5.500.3l-5 5L5.500 7L3.500 9l10 6l-4.800 5l-4-.600L3 21l5 3l3 5l1.600-1.700l-.600-4L17 18.500l6 10l2-2L21.500 14l5-5c1.500-1.500 3.200-2.600 2-3.800z',
  peaks: 'M2.500 26L11.500 9l5.500 10M13 26l7.500-12L29.500 26zM2.500 26H13M8.800 14.200l2.200 1.800 2.600-2.600M27 8.500a2.800 2.800 0 1 1-5.600 0a2.800 2.800 0 0 1 5.600 0z',
  weights: 'M11 16h10M11 9.500v13M7 11.500v9M21 9.500v13M25 11.500v9M4 14.500v3M28 14.500v3M11 9.500H9A2 2 0 0 0 7 11.500M11 22.500H9A2 2 0 0 1 7 20.500M21 9.500h2a2 2 0 0 1 2 2M21 22.500h2a2 2 0 0 0 2-2',
  game: 'M10 9h12c4 0 6.500 5 7.500 11.500c.500 4-3.500 5-5.500 2L21.500 19h-11L8 22.500c-2 3-6 2-5.500-2C3.500 14 6 9 10 9zM10.500 12v4M8.500 14h4M20.500 12.300v.1M23.300 14.300v.1',
  growth: 'M4 27h24M7.500 27v-6M13.500 27V17.500M19.500 27v-9M25.500 27V12M5 14.500l7.500-6 6 3.500L27 4.500M21.800 4.200L27 4.500l.200 5.200',
  pen: 'M5 25.500l1.600-6.500L21 4.600a2.600 2.600 0 0 1 3.700 0l1.700 1.700a2.600 2.600 0 0 1 0 3.700L12 24.400zM18.500 7.100l5.400 5.400M16 27h12',
  brush: 'M3.500 18.500h25.500v4.200H5.600a2.100 2.100 0 0 1-2.100-2.100zM18.500 18.500v-5.500M21.500 18.500v-5.500M24.500 18.500v-5.500M27.500 18.500v-5.500M18 9.500c1.500-3 3.200 1.500 5-1s2.700 0 4-1.800',
  fruit: 'M16 11c-3.200-2.600-10.500-2-10.500 6.200c0 6 4 10.300 7.200 10.300c1.300 0 2-.600 3.300-.600s2 .600 3.300 .600c3.200 0 7.200-4.300 7.200-10.300C26.500 9 19.200 8.400 16 11zM16 11c-.200-3 .600-5.200 3-7M16.200 8.500c-1.800-3-4.600-3.600-7-3c.800 2.600 3.800 4 7 3',
  beads: 'M14.45 2.60a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M18.63 3.65a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M21.37 6.57a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M21.98 10.69a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M20.72 15.06a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M18.42 18.69a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M15.78 20.73a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M13.12 20.73a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M10.48 18.69a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M8.18 15.06a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M6.92 10.69a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M7.53 6.57a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M10.27 3.65a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M16 22.600v2.600M14.600 25.200h2.800l1 5M14.600 25.200l-1 5M16 25.200v5',
  dishes: 'M27.500 16a11.500 11.500 0 1 1-23 0a11.500 11.500 0 0 1 23 0zM22 16a6 6 0 1 1-12 0a6 6 0 0 1 12 0zM14 14.200a3 3 0 0 1 2.400-1',
  drawer: 'M5 5.500h22v19.500H5zM5 15.200h22M13.500 10.300h5M13.500 20h5M8 25v2.500M24 25v2.500',
  gum: 'M11.500 10.500h9a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500h-9A1.500 1.500 0 0 1 10 20v-8a1.500 1.500 0 0 1 1.500-1.500zM10 14.200L3.500 10.500l1.500 5.500-1.500 5.500L10 17.800M22 14.200l6.500-3.700-1.500 5.500 1.500 5.500-6.500-3.700M15 10.500l-2 11M19.500 10.500l-2 11',
  book: 'M16 9c-3-2.500-7-3-11.500-2.500v17c4.500-.500 8.500 0 11.500 2.500c3-2.500 7-3 11.500-2.500v-17C23 6 19 6.500 16 9zM16 9v17M8 11.500c1.800 0 3.200.300 4.500 1M8 15.500c1.800 0 3.200.300 4.500 1',
  cards: 'M6.500 10.500l9.500-2.800l4.800 16.500l-9.500 2.800zM18 9.200l.600-3.700l10 1.800l-2.900 16.900l-4.600-.800M13.400 14.500c-1.400-1-3.200.100-2.600 1.900c.300 1 1.900 1.700 3.500 2c1-1.200 2-2.700 1.700-3.700c-.500-1.700-2.500-1.700-2.600-.200z',
  bowl: 'M4.500 15.500h23c0 6-5 10.500-11.500 10.500S4.500 21.500 4.500 15.500zM8 15.500a2.600 2.600 0 0 1 5-1.200M12.500 12.500a2.800 2.800 0 0 1 5.500-.300M17.500 14.300a2.800 2.800 0 0 1 5.500 1.200',
};
export const Art = ({ n, className }) => <svg viewBox="0 0 32 32" aria-hidden="true" className={cx('art', className)}><path d={ART[n]} pathLength="1" />{n === 'coin' && <use href="#sar" x="10.500" y="9.800" width="11" height="12.300" className="solid-fill" />}</svg>;

/* the strip that never stops: what comes back to you. It rolls a little faster while the page is being scrolled */
export function Strip() {
  const box = useRef(null), track = useRef(null), q = useRef({ rate: 1, y: 0, hold: 0, seen: false, anim: null });
  useEffect(() => {
    const o = q.current, el = track.current; o.y = scrollY;
    if (calm()) return;
    const start = () => { const w = el.scrollWidth / 2, t = o.anim ? (o.anim.currentTime || 0) / o.len : 0; if (o.anim) o.anim.cancel(); o.len = w / 42 * 1000; o.anim = el.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${w}px,0,0)` }], { duration: o.len, iterations: Infinity }); o.anim.currentTime = (t % 1) * o.len; if (!o.seen) o.anim.pause(); };
    const ro = new ResizeObserver(start); ro.observe(el); document.fonts.ready.then(start);
    const io = new IntersectionObserver(e => { o.seen = e[e.length - 1].isIntersecting; if (o.anim) o.seen ? o.anim.play() : o.anim.pause(); }); io.observe(box.current);
    return () => { ro.disconnect(); io.disconnect(); if (o.anim) o.anim.cancel(); };
  }, []);
  useLoop((_, dt) => {
    const o = q.current, v = Math.abs(scrollY - o.y) / Math.max(dt, .008); o.y = scrollY; if (!o.seen || !o.anim) return;
    const want = (o.hold ? .4 : 1) + Math.min(3.2, v / 520), r = o.rate + (want - o.rate) * (1 - Math.exp(-dt * (want > o.rate ? 5 : 2.4)));
    if (Math.abs(r - o.rate) > .0004) { o.rate = r; o.anim.playbackRate = Math.max(.0001, r); }
  });
  const hold = v => () => { q.current.hold = v; };
  return <div className="strip" ref={box} aria-hidden="true" onPointerEnter={hold(1)} onPointerLeave={hold(0)} onPointerCancel={hold(0)}>
    <div className="strip-track" ref={track}>{[0, 1].map(g => <div key={g} className="strip-set">{[...BACK, ...BACK].map(([n, w], i) => <span key={i} style={{ '--i': i % 5 }}><Art n={n} />{w}</span>)}</div>)}</div>
  </div>;
}

/* ---------- the sky over the first screen follows the visitor's own clock ---------- */
export function Sky({ now, className }) {
  const d = new Date(now), h = d.getHours() + d.getMinutes() / 60, day = h >= 5.5 && h < 18.2;
  return <div className={cx('sky far', className)} data-depth="-.14" aria-hidden="true"><svg viewBox="0 0 96 72" key={day ? 'd' : 'n'}>
    {day ? <><g className="rays"><path d="M60 15v-6M60 53v-6M41 31h-6M85 31h-6M46.600 17.600l-4.200-4.200M77.600 48.600l-4.200-4.200M73.400 17.600l4.200-4.200M42.400 48.600l4.200-4.200" /></g><circle cx="60" cy="31" r="11" /><path className="drift" d="M14 60h27a7.200 7.200 0 0 0 .8-14.300a10 10 0 0 0-18.800-3.300A8.800 8.800 0 0 0 14 60z" /></>
      : <><path d="M76 40A21 21 0 1 1 52 12.500A16.800 16.800 0 0 0 76 40z" />{[[16, 22], [84, 14], [26, 56]].map(([x, y], i) => <path key={i} className="blink" style={{ '--i': i }} d={`M${x} ${y - 4}v8M${x - 4} ${y}h8`} />)}</>}
  </svg></div>;
}

/* ---------- the receipt hangs from its top edge and sways a little when the page moves ---------- */
export function useSway(ref) {
  const q = useRef({ a: 0, v: 0, y: 0, px: 0, seen: true });
  useEffect(() => {
    if (calm()) return; const o = q.current; o.y = scrollY;
    const io = new IntersectionObserver(e => { o.seen = e[e.length - 1].isIntersecting; }); io.observe(ref.current);
    const mv = e => { if (e.pointerType === 'mouse') o.px = e.clientX / innerWidth - .5; }, tap = () => { o.v += o.a >= 0 ? 9 : -9; }, el = ref.current;
    addEventListener('pointermove', mv, { passive: true }); el.addEventListener('pointerdown', tap); return () => { io.disconnect(); removeEventListener('pointermove', mv); el.removeEventListener('pointerdown', tap); };
  }, []);
  useLoop((_, dt) => {
    const o = q.current; if (calm() || !ref.current) return; const s = (scrollY - o.y) / Math.max(dt, .008); o.y = scrollY; if (!o.seen) return;
    const f = Math.max(-95, Math.min(95, s * .05)) + o.px * 46; o.v += (-62 * o.a - 5.2 * o.v + f) * dt; o.a += o.v * dt;
    if (Math.abs(o.a - (o.shown || 0)) > .004) { o.shown = o.a; ref.current.style.transform = `rotate(${o.a.toFixed(3)}deg)`; }
  });
}
const BARS = (() => { let x = 0, s = 7; const out = []; while (x < 234) { s = (s * 73 + 41) % 101; const w = 1.4 + s % 4 * 1.1; out.push([x, w]); x += w + 1.8 + s % 3 * 1.3; } return out; })();
export const Barcode = () => <svg className="barcode" viewBox={`0 0 ${BARS[BARS.length - 1][0] + BARS[BARS.length - 1][1]} 26`} preserveAspectRatio="none" aria-hidden="true">{BARS.map(([x, w], i) => <rect key={i} x={x.toFixed(1)} width={w.toFixed(1)} height="26" />)}</svg>;

/* ---------- a pile that grows with the daily amount ---------- */
const DISC = 'M-25-9a25 6.500 0 0 1 50 0v7a25 6.500 0 0 1-50 0zM-25-9a25 6.500 0 0 0 50 0', LEAN = [0, 2.2, -1.4, 1.1, -2.4, .6, 1.9, -1.2, 2.5, -.4, -2, 1.5, .2, -1.6, 2.1, -.8];
export const Pile = ({ n }) => <svg className="pile" viewBox="-34 -138 68 148" aria-hidden="true">{LEAN.map((x, i) => <g key={i} data-on={i < n ? 1 : 0}><path d={DISC} transform={`translate(${x} ${-i * 8})`} /></g>)}</svg>;

/* the same five objects as in the explainer */
const FIT = ['-26 -34 52 36', '-26 -48 52 50', '-17 -56 52 58', '-24 -26 48 26', '-26 -50 52 52'];
/* the shisha of the explainer has too many small parts for a button, so this one keeps only what says shisha: water, stem, plate, bowl, coal, hose */
const SHISHA = 'M-10 0h20c4-3.500 6-7 5-11C14-15.500 6-17 4.500-22h-9C-6-17-14-15.500-15-11C-16-7-14-3.500-10 0zM-14.500-8c5-2.700 9.500 2.700 14.500 0s9.500-2.700 14.500 0M0-22v-12M-4.500-28h9M-12.500-34h25M-4-34c0-3.500-4.500-4-4.500-11h17c0 7-4.500 7.500-4.500 11M-4.500-45c0-5 9-5 9 0M5-20C14-24 22-19 21-9.500C20.500-1.500 28 .500 29.500-7L33-25M0-52c-2-2 2-3 0-5';
export const HabitArt = ({ i }) => <svg viewBox={FIT[i]} className="habit-art" aria-hidden="true"><path d={i === 2 ? SHISHA : OBJ[i] + (i === 0 ? 'M-19-14c-4-4 3-6 0-11' : '')} pathLength="1" vectorEffect="non-scaling-stroke" /></svg>;

/* ---------- a cairn (رجم), the heap of stones that marks a desert track. One more stone at every real step, and a slip never takes one away ---------- */
const STONES = [
  ['M-41 0C-47-9-38-17-22-18C-6-20 18-20 31-17C44-14 46-5 40 0z', 0], ['M-33 0C-37-8-28-14-14-15C2-17 20-16 29-12C36-8 35-3 31 0z', 2], ['M-25 0C-30-8-22-15-9-16C6-17 19-15 25-10C29-5 28-2 25 0z', -3],
  ['M-23 0C-26-6-19-11-8-12C6-13 17-11 22-7C25-3 23-1 21 0z', 3], ['M-17 0C-21-7-14-13-4-13C7-14 15-11 18-6C20-3 19-1 17 0z', -1], ['M-15 0C-18-5-11-10-2-10C7-11 13-8 15-5C17-2 15-1 14 0z', 2],
  ['M-11 0C-15-6-9-11-1-11C6-11 11-8 12-5C13-2 12-1 11 0z', -1], ['M-9 0C-12-4-7-8 0-9C6-9 9-6 10-4C11-2 10-1 9 0z', 1], ['M-7 0C-9-4-5-8 0-8C5-8 7-5 8-3C8-1 7 0 6 0z', -1],
], RISE = [18.5, 15.5, 16, 12.5, 13.5, 10.5, 11.2, 8.8, 8], STEPS = [1, 2, 3, 5, 7, 14, 30, 90, 365];
export const stonesFor = days => STEPS.filter(n => days >= n).length;
export function Cairn({ days, beat, className }) {
  const n = stonesFor(days); let y = 0;
  return <svg className={cx('cairn', className)} viewBox="-62 -124 124 130" preserveAspectRatio="xMinYMax meet" aria-hidden="true"><path className="soil" d="M-60 1C-40-1-20 2 2 1C24 0 42 2 60 0" />
    {n === 0 && <path className="hint" d={STONES[0][0]} />}
    <g key={beat} className={beat ? 'settle' : undefined}>{STONES.map(([d, x], i) => { const at = y; y -= RISE[i]; return <g key={i} data-on={i < n ? 1 : 0} data-top={i === n - 1 ? 1 : 0}><path d={d} transform={`translate(${x} ${at})`} /></g>; })}</g>
  </svg>;
}
/* short strokes around something that was just stamped */
export const Spark = () => <svg className="spark" viewBox="-40 -40 80 80" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <path key={i} d="M0-23v-9" pathLength="1" transform={`rotate(${i * 45 + 22})`} />)}</svg>;

/* ---------- one drawing for each rule, 104 x 68. The thread's dot wakes them up as it arrives ---------- */
const glass = x => `M${x - 11} 26l3 34h16l3-34z`, bubble = 'M8 12h40a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H26l-9 8v-8H8a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6z';
const SCENE = {
  away: <><path d="M82 34h15v26H82z" /><path d="M86 34v-5M90 34v-7M94 34v-5" style={{ '--w': 1 }} /><path className="run" d="M80 27C70 2 38 2 28 24" /><path d="M7 34h36v26H7zM7 34l-6 9M43 34l6 9M20 34v6h10v-6" style={{ '--w': 2 }} /></>,
  ease: <><path d="M96 32A19 19 0 1 1 74 6.500A15 15 0 0 0 96 32z" /><path className="float" d="M45 14h8l-8 9h8" style={{ '--w': 2 }} /><path className="float" d="M35 3h5l-5 6h5" style={{ '--w': 3, '--i': 1 }} /><path d={glass(20)} style={{ '--w': 1 }} /><path className="sip" d="M10.500 38c3-2.500 6-2.500 9.500 0s6.500 2.500 9.500 0" style={{ '--w': 2 }} /></>,
  tell: <><path d={bubble} transform="translate(49 -8)" /><path d={bubble} transform="matrix(-.82 0 0 .82 48 18)" style={{ '--w': 1 }} /><g className="dots"><circle cx="66" cy="18" r="2.300" /><circle cx="77" cy="18" r="2.300" style={{ '--i': 1 }} /><circle cx="88" cy="18" r="2.300" style={{ '--i': 2 }} /></g><path d="M17 39l6 6 11-12" style={{ '--w': 3 }} /></>,
  near: <><path d="M78 60V24c0-5 4-5 4-10V6h10v8c0 5 4 5 4 10v36zM82 6h10M78 34h18" /><path d={glass(44)} style={{ '--w': 1 }} /><path className="sip" d="M34.500 38c3-2.500 6-2.500 9.500 0s6.500 2.500 9.500 0" style={{ '--w': 2 }} /><path className="run" d="M27 42H8M14 35l-7 7 7 7" /></>,
  swap: <><path d={glass(80)} /><path className="sip" d="M70.500 36c3-2.500 6-2.500 9.500 0s6.500 2.500 9.500 0" style={{ '--w': 1 }} /><g className="dots"><circle cx="77" cy="52" r="1.800" /><circle cx="83" cy="46" r="1.800" style={{ '--i': 1 }} /><circle cx="79" cy="41" r="1.400" style={{ '--i': 2 }} /></g><path d="M50 44A17 17 0 1 1 16 44A17 17 0 1 1 50 44zM33 31v26M21.700 37.500l22.600 13M44.300 37.500l-22.600 13" style={{ '--w': 2 }} /><path d="M84 26l7-18h7" style={{ '--w': 3 }} /></>,
};
export const Scene = ({ n }) => <svg className="scene" viewBox="0 0 104 68" aria-hidden="true">{mark(SCENE[n])}</svg>;
/* every path in a scene is pen-drawn, so give them all the same length */
const mark = node => ({ ...node, props: { ...node.props, children: [].concat(node.props.children).map((c, i) => ({ ...c, key: String(i), props: c.type === 'path' ? { ...c.props, ...(c.props.className === 'run' ? {} : { pathLength: '1' }) } : c.props })) } });

/* ---------- recovery path: what each stage feels like, 112 x 44, drawn from right to left ---------- */
const STAGE_ART = {
  m20: <><path d="M110 24h-8l-3-8-6 22-6-34-5 28-3-8h-9l-3-6-4 12-4-6H2" pathLength="1" /></>,
  h12: <><path d="M96 40c-8 0-13-6-13-13C83 18 96 5 96 5s13 13 13 22c0 7-5 13-13 13z" pathLength="1" /><g className="rise-out"><circle cx="70" cy="30" r="5" /><circle cx="55" cy="18" r="3.600" style={{ '--i': 1 }} /><circle cx="42" cy="27" r="2.600" style={{ '--i': 2 }} /><circle cx="30" cy="14" r="2" style={{ '--i': 3 }} /></g></>,
  w2: <><path d="M86 3v13M86 16l-5 5M86 16l5 5M80 14c-8 2-13 13-13 25 7 3 15 1 16-5 .6-5 0-14-3-20zM92 14c8 2 13 13 13 25-7 3-15 1-16-5-.6-5 0-14 3-20z" pathLength="1" className="lungs" /><path d="M54 14c-6-4-10 4-16 0s-10 4-16 0M54 25c-6-4-10 4-16 0s-10 4-16 0-8 3-12 1" pathLength="1" style={{ '--w': 2 }} /></>,
  mo1: <><path d="M110 12H62a7 7 0 1 1 7-7" pathLength="1" transform="translate(0 4)" /><path d="M110 24H32a6.500 6.500 0 1 0 6.500 6.500" pathLength="1" style={{ '--w': 1 }} /><path d="M110 33H74a5 5 0 1 0 5 5" pathLength="1" style={{ '--w': 2 }} /></>,
  y1: <><path d="M90 41C76 31 70 23 70 15.500a10 10 0 0 1 20-3a10 10 0 0 1 20 3C110 23 104 31 90 41z" pathLength="1" className="pulse" /><path d="M81 20l7 7 12-13" pathLength="1" style={{ '--w': 2 }} /><path d="M54 22h-9M50.500 17v10M34 12h-6M31 9v6M36 33h-7M32.500 29.500v7" pathLength="1" style={{ '--w': 3 }} /></>,
};
export const StageArt = ({ id }) => <svg className="stage-art" viewBox="0 0 112 46" aria-hidden="true">{STAGE_ART[id]}</svg>;

/* ---------- questions: a bubble that asks, and nods once an answer is open ---------- */
export const AskArt = ({ open }) => <svg className="ask-art" viewBox="0 0 120 104" data-open={open ? 1 : 0} aria-hidden="true">
  <path d="M22 6h76a14 14 0 0 1 14 14v42a14 14 0 0 1-14 14H58L38 95V76H22A14 14 0 0 1 8 62V20A14 14 0 0 1 22 6z" pathLength="1" />
  <g className="q"><path d="M72 30a12 12 0 1 0-12 12v8" pathLength="1" /><path d="M60 60v.5" pathLength="1" /></g><path className="y" d="M44 42l11 12 22-25" pathLength="1" />
</svg>;

/* ---------- the end of the page: the thread becomes the ground ---------- */
const stand = u => ({ right: `${(1 - u) * 100}%`, bottom: `${LAND - landY(u)}px` });
export function Land() {
  return <div className="land" aria-hidden="true">
    <i className="knot" data-k="ground" />
    <svg className="hills far" data-depth=".05" viewBox="0 0 400 90" preserveAspectRatio="none"><path d="M0 78C40 70 62 40 96 34C126 29 140 62 172 66C204 70 224 30 262 18C296 8 318 46 344 58C366 68 386 66 400 62" /><path d="M0 60C28 52 44 62 70 70C110 82 130 48 168 44C206 40 236 72 280 76C326 80 356 44 400 34" style={{ opacity: .55 }} /></svg>
    <svg className="flock far" data-depth="-.1" viewBox="0 0 120 50"><g className="fly"><path d="M8 24c7-5 13-1 17 7c4-8 11-13 19-9" /></g><g className="fly" style={{ '--i': 1 }}><path d="M62 12c5-4 9-1 12 5c3-6 8-9 14-6" /></g><g className="fly" style={{ '--i': 2 }}><path d="M72 38c4-3 7-1 10 4c2-5 6-7 11-5" /></g></svg>
    <svg className="prop palm" style={stand(.13)} viewBox="-40 -92 80 94"><path d="M-3 0C-7-22-5-44 3-62M5 0C1-22 1-44 6-61M-5-14l8-3M-6-28l8-3M-4-42l7-2" /><g className="leaves"><path d="M4-62C-6-78-24-80-36-68M4-62C-12-68-28-58-32-44M4-62C16-80 32-78 38-64M4-62C22-66 34-54 36-42M4-62C2-76 6-86 14-90M4-62C-2-74-8-84-18-88" /></g></svg>
    <svg className="prop tent" style={stand(.27)} viewBox="-46 -52 92 54"><path d="M-40 0L0-40L40 0zM0-40L-9 0M0-40L9 0M0-40v-9" /><path className="cloth" d="M0-49c5-3 8 2 13 0v7c-5 2-8-3-13 0" /></svg>
    <svg className="prop rock" style={stand(.575)} viewBox="-30 -52 60 54"><path d={STONES[4][0]} transform="scale(1.15)" /><path d={STONES[6][0]} transform="translate(2 -15.500) scale(1.2)" /><path d={STONES[7][0]} transform="translate(-1 -28.500)" className="top" /></svg>
  </div>;
}

/* ---------- drawings used inside the windows, 32 x 32 ---------- */
Object.assign(ART, {
  stress: 'M18 3.500L7.500 18h8L13.500 28.500L24.500 13h-8z',
  meal: 'M5 13h18v5a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8zM23 14.500h2a3.500 3.500 0 0 1 0 7h-2.500M10.500 9.500c-2-2.500 2-3.500 0-6M16.500 9.500c-2-2.500 2-3.500 0-6',
  bored: ART.clock,
  friends: 'M5 6h13a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-7l-4 4v-4H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM25 12h2a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-1v4l-4.500-4H15a3 3 0 0 1-3-2.500',
  sun: 'M22 16a6 6 0 1 1-12 0a6 6 0 0 1 12 0zM16 5.500V3M16 29v-2.500M5.500 16H3M29 16h-2.500M8.600 8.600L6.800 6.800M25.200 25.200l-1.800-1.800M23.400 8.600l1.800-1.800M6.800 25.200l1.800-1.800',
  walk: 'M17 6.500a2.500 2.500 0 1 0 .1 0M15 13l-4.500 3.500M15 12.500l2 7.500 4 8M16.800 19.500L11 28M15.500 13.500l3.500 4 4 1',
  glass: 'M8 5h16l-2.500 23h-11zM9.200 14c2.300-1.800 4.500-1.800 6.800 0s4.500 1.800 6.800 0',
});
