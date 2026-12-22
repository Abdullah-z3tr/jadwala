/* «عدّها»: hop over the craving. The same small world is used twice: playing by itself inside the page, and full screen for the visitor. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, IconButton, Rise, Sar, Sheet, calm, useLoop } from './ui.jsx';
import { GAME, fmt, passedText, stoppedText, tryText } from './text.js';
import { AIR, CROP, KINDS, addSmoke, createGame, fit, inks, look, paint } from './play.js';
import { load } from './head.js';
import { sound } from './sound.js';
import { clamp } from './thread.js';

const pics = {}, pic = n => pics[n] || (pics[n] = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { delete pics[n]; no(); }; im.src = `img/${n}.avif`; }));
const isDark = () => document.documentElement.dataset.theme !== 'light';

/* the canvas with the world on it. "size" says where the ground and the cart stand for a given width and height */
function World({ game, who, size, onEvent, paused, clear, label }) {
  const cv = useRef(null), V = useRef({ W: 0, H: 0, k: 1, x: 0, y: 0, clear: 0, pose: [0, 0, 0] }), art = useRef({}), src = useRef({}), ink = useRef(null), near = useRef(false), seen = useRef(0);
  const cut = () => { const v = V.current; for (const n in CROP) if (src.current[n]) art.current[n] = fit(src.current[n], CROP[n], KINDS[n].h * v.k * v.d); };
  useEffect(() => { V.current.head = document.createElement('canvas'); V.current.head.width = 184; V.current.head.height = 212; let live = true; pic('game').then(i => { art.current.sheet = i; }, () => {}); for (const n in CROP) pic(n).then(i => { if (live) { src.current[n] = i; if (V.current.W) cut(); } }, () => {}); return () => { live = false; }; }, []);
  useEffect(() => { let live = true; load(who).then(i => { if (live) { art.current.face = i; V.current.looked = ''; } }, () => {}); return () => { live = false; }; }, [who]);
  useEffect(() => {
    const e = cv.current, set = () => { const W = e.clientWidth, H = e.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W || !H) return; e.width = Math.round(W * d); e.height = Math.round(H * d); Object.assign(V.current, { W, H, d, ...size(W, H) }); game.current.ahead = V.current.x / V.current.k; cut(); };
    set(); const ro = new ResizeObserver(set), io = new IntersectionObserver(q => { near.current = q[q.length - 1].isIntersecting; }); ro.observe(e); io.observe(e); return () => { ro.disconnect(); io.disconnect(); };
  }, []);
  useLoop((_, dt) => {
    const g = game.current, v = V.current; if (!near.current || !v.W || document.hidden) return; const dark = isDark(); if (!ink.current || ink.current.dark !== dark) { ink.current = inks(dark); if (seen.current > .4) addSmoke(ink.current); } if (seen.current <= .4 && (seen.current += dt) > .4) addSmoke(ink.current);
    if (!paused) { g.ahead = v.x / v.k; g.step(dt); } if (g.events.length) { if (onEvent) onEvent(g.events.splice(0)); else g.events.length = 0; }
    v.clear += (clear(g) - v.clear) * (1 - Math.exp(-dt * .9)); if (!paused) v.pose = look(g, v, dt);
    const c = cv.current.getContext('2d'); c.setTransform(v.d, 0, 0, v.d, 0, 0); c.imageSmoothingQuality = 'high'; paint(c, g, v, art.current, ink.current);
  });
  return <canvas ref={cv} className="world" role="img" aria-label={label} />;
}

const Breaths = ({ n }) => <p className="g-air" role="img" aria-label={`باقي لك ${n} من ${AIR}`}>{Array.from({ length: AIR }, (_, i) => <svg key={i} viewBox="0 0 32 32" data-on={i < n ? 1 : 0} aria-hidden="true"><path d="M5 11c4-4 7 3 11 0s7-3 11 0M5 17c4-4 7 3 11 0s7-3 11 0M9 23c3-3 5 2 7 0s5-2 7 0" /></svg>)}</p>;

export function Game({ s, habit, from, save, passed, close, closing }) {
  const game = useRef(null), again = useRef(0); if (!game.current) game.current = createGame({ habit });
  const [ui, setUi] = useState({ at: 'ready', n: 0, coins: 0, air: AIR, by: null, best: s.best, top: false, cheer: '', tip: '' }), [rest, setRest] = useState(false), box = useRef(null), go = useRef(null), at = useRef('ready'); at.current = ui.at;
  const events = list => { const g = game.current; let u = null; for (const [k, v] of list) {
    if (k === 'hop') sound.play('tap'); if (k === 'coin') u = { ...u, coins: g.coins }; if (k === 'glass') u = { ...u, air: g.air }; if (k === 'pass') u = { ...u, n: g.n, cheer: '' };
    if (k === 'ten') { u = { ...u, cheer: GAME.cheer[(v / 10 - 1) % GAME.cheer.length] }; sound.play('win'); }
    if (k === 'hit') { u = { ...u, air: g.air, cheer: '' }; sound.play('stamp'); if (navigator.vibrate) try { navigator.vibrate(28); } catch {} }
    if (k === 'over') { const top = g.n > s.best; again.current = performance.now() + 1100; save(g.n); setTimeout(() => setUi(o => ({ ...o, at: 'over', by: g.by, n: g.n, coins: g.coins, top: top && g.n > 0, best: Math.max(s.best, g.n), tip: tryText(g.by) })), 900); }
  } if (u) setUi(o => ({ ...o, ...u })); };
  const press = () => { const g = game.current; if (rest) { setRest(false); return; } if (g.state === 'over') return; if (g.state === 'ready') setUi(o => ({ ...o, at: 'run' })); g.press(); };
  const restart = () => { if (performance.now() < again.current) return; const old = game.current; game.current = createGame({ habit }); Object.assign(game.current, { s: old.s, Y: old.Y, v: 60, ahead: old.ahead, spin: old.spin }); game.current.start(); setUi(o => ({ ...o, at: 'run', n: 0, coins: 0, air: AIR, by: null, cheer: '', top: false })); if (box.current) box.current.focus({ preventScroll: true }); };
  useEffect(() => {
    const down = e => { if (e.repeat || !['Space', 'ArrowUp', 'Enter', 'KeyP'].includes(e.code)) return; if (e.target.closest && e.target.closest('button') && e.code !== 'ArrowUp') return; if (at.current === 'over') return; e.preventDefault(); if (e.code === 'KeyP') { if (at.current === 'run') setRest(r => !r); return; } press(); }, up = () => game.current.release(), away = () => { if (document.hidden && at.current === 'run') setRest(true); };
    addEventListener('keydown', down); addEventListener('keyup', up); document.addEventListener('visibilitychange', away); return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); document.removeEventListener('visibilitychange', away); };
  }, [rest]);
  useEffect(() => { if (ui.at !== 'over') return; const t = setTimeout(() => go.current && go.current.focus({ preventScroll: true }), 350); return () => clearTimeout(t); }, [ui.at]);
  const size = (W, H) => { const k = clamp(Math.min(W / 400, H / 700), .84, 1.42); return { k, x: W < 700 ? W - 88 * k : W * .7, y: H * (W < 700 ? .78 : .74), moon: W < 700 ? .135 : .22 }; };
  return <Sheet label="لعبة عدّها" full className="game" closing={closing} onClose={() => close()}>
    <div className="game-in" data-at={ui.at} ref={box} tabIndex="-1" data-focus onPointerDown={e => { if (e.button || e.target.closest('button')) return; e.preventDefault(); press(); }} onPointerUp={() => game.current.release()} onPointerCancel={() => game.current.release()} onContextMenu={e => e.preventDefault()}>
      <World game={game} who={s.face} size={size} onEvent={events} paused={rest} clear={g => g.state === 'ready' ? .25 : Math.min(1, g.n / 24)} label="شخصيتك تمشي على الخيط وتنط فوق العادات" />
      <div className="g-top"><div className="g-num" aria-hidden={ui.at === 'over'}><b>{ui.n}</b><span>{GAME.unit(ui.n)}</span></div>
        <div className="g-side"><Breaths n={ui.air} />{ui.at === 'run' && <IconButton n={rest ? 'play' : 'pause'} label={rest ? 'كمّل' : 'وقفة'} onClick={() => setRest(!rest)} />}<IconButton n="close" label="إغلاق" onClick={() => close()} /></div></div>
      <div className="g-card" data-on={ui.at === 'ready' ? 1 : 0} aria-hidden={ui.at !== 'ready'}><h2>عدّها</h2><p>{GAME.how}</p><p className="g-hint">{GAME.tap}</p></div>
      <p className="g-cheer" key={ui.cheer} role="status">{ui.cheer}</p>
      {rest && <div className="g-card" data-on="1"><h2>وقفة</h2><p>اضغط في أي مكان وكمّل.</p></div>}
      {ui.at === 'over' && <div className="g-card g-end" data-on="1" role="group" aria-label="النتيجة"><h2>{passedText(ui.n)}</h2><p>{ui.top ? 'هذا أعلى رقم لك.' : ui.best > 0 ? `أعلى رقم لك ${ui.best}.` : ''} {ui.coins > 0 && <>جمعت {fmt(ui.coins)}<Sar /> من اللعبة.</>}</p>
        <p className="g-tip">{stoppedText(ui.by)} {ui.tip}</p>
        <div className="g-do">{from ? <><button ref={go} type="button" className="primary press" onClick={passed}>عدّت الرغبة</button><button type="button" className="second press" onClick={restart}>مرة ثانية</button></> : <><button ref={go} type="button" className="primary press" onClick={restart}>مرة ثانية</button><button type="button" className="second press" onClick={() => close()}>خلاص</button></>}</div></div>}
    </div>
  </Sheet>;
}

/* inside the page the game plays by itself, so anyone sees at once what it is */
export function Play({ s, habit, open }) {
  const game = useRef(null); if (!game.current) game.current = createGame({ habit, auto: true });
  const size = (W, H) => { const k = clamp(W / 900, .86, 1.12); return { k, x: W < 700 ? W * .70 : W * .47, y: H - (W < 700 ? 78 : 92) * k, moon: W < 700 ? 0 : .2 }; }, still = useMemo(() => calm(), []);
  return <section id="play" className="play">
    <World game={game} who={s.face} size={size} paused={still} clear={g => .35 + .65 * Math.min(1, (g.n % 40) / 16)} label="اللعبة تلعب لحالها: الشخصية تنط فوق العادات" />
    <div className="play-in"><Rise as="h2">عدّها</Rise><Rise as="p" className="aside">{GAME.lead}</Rise>
      <Rise className="play-go"><button type="button" className="primary press" onClick={() => open('game')} data-own>العب<Icon n="play" /></button>{s.best > 0 && <span>أعلى رقم لك {s.best}</span>}</Rise></div>
  </section>;
}
