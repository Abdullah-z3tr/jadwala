/* The six people. One of them stays with the visitor and looks at the mouse, or at the place that was touched.
   Each person is one picture: 13 x 7 head angles, and under them the same angles with the eyes shut (only the patch around the eyes). */
import { useEffect, useRef, useState } from 'react';
import { calm, cx, goTo, useLoop } from './ui.jsx';
import { FACES, dayKey } from './logic.js';
import { ACTS, FACE, hail, talk } from './text.js';
import { H, MAX_T, MAX_U, TILT, TURN, W, drawFace, load, sheets, still } from './head.js';
import { clamp } from './thread.js';

/* ---------- where the visitor is pointing, shared by every face on the page ---------- */
export const gaze = { x: 0, y: 0, at: -1e9, touch: false, act: null, actAt: -1e9 };
const look = (x, y, touch) => { gaze.x = x; gaze.y = y; gaze.at = performance.now(); gaze.touch = touch; };
if (typeof addEventListener === 'function') {
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') look(e.clientX, e.clientY, false); }, { passive: true });
  for (const n of ['touchstart', 'touchmove']) addEventListener(n, e => { const p = e.touches[0]; if (p) look(p.clientX, p.clientY, true); }, { passive: true, capture: true });
  document.documentElement.addEventListener('mouseleave', () => { gaze.at = -1e9; });
}
/* small gestures made with the same head angles: 'nod' says yes, 'shake' says no, 'down' looks down for a moment */
export const gesture = name => { gaze.act = name; gaze.actAt = performance.now(); };
const ACT = { nod: [1.05, t => [0, -.27 * Math.sin(t * Math.PI * 4) * (1 - t) - .05 * Math.sin(t * Math.PI)]], shake: [1.1, t => [.36 * Math.sin(t * Math.PI * 4) * (1 - t * .5), -.05]], down: [1.9, t => [.05, -.34 * Math.sin(Math.min(1, t * 1.6) * Math.PI)]] };

/* live = follows the pointer. Without it, or before its picture arrives, the person simply looks at the reader */
export function Face({ who, className, target, pose, onReady }) {
  const cv = useRef(null), q = useRef({ t: 0, u: 0, vt: 0, vu: 0, blink: 2 + Math.random() * 2, shut: 0, near: true, idle: 0, it: 0, iu: 0, drawn: '' }), [on, setOn] = useState(false);
  useEffect(() => {
    let live = true; setOn(false); const o = q.current; o.img = null; o.drawn = '';
    load(who).then(im => { if (live) { o.img = im; setOn(true); for (const k in sheets) if (k !== who) delete sheets[k]; if (onReady) onReady(); } }, () => {}); return () => { live = false; };
  }, [who]);
  useEffect(() => { const io = new IntersectionObserver(e => { q.current.near = e[e.length - 1].isIntersecting; }); io.observe(cv.current); return () => io.disconnect(); }, []);
  useLoop((clock, dt) => {
    const o = q.current, e = cv.current; if (!o.img || !o.near) return; const now = performance.now(), quiet = calm(); let t = 0, u = 0, rest = 0; const own = pose && pose();
    if (!quiet) {
      const g = target ? target() : now - gaze.at < (own ? 1100 : gaze.touch ? 2400 : 5200) ? gaze : null;
      if (g) { const r = e.getBoundingClientRect(), dx = g.x - (r.left + r.width / 2), dy = g.y - (r.top + r.height * .33); t = clamp(Math.atan2(dx, 230 + r.width) * .74, -MAX_T, MAX_T); u = clamp(-Math.atan2(dy, 260 + r.width) * .6, -MAX_U, MAX_U); }
      else if (own) { [t, u, rest] = own; }
      else { /* nobody is pointing: mostly at the reader, with a short look around now and then */ o.idle -= dt; if (o.idle < 0) { const away = o.it === 0 && Math.random() < .45; o.idle = away ? .8 + Math.random() : 2.6 + Math.random() * 3; o.it = away ? (Math.random() < .5 ? -1 : 1) * (.22 + Math.random() * .3) : 0; o.iu = away ? (Math.random() - .3) * .2 : 0; } t = o.it; u = o.iu; }
      /* the resting place is always one of the real pictures, so the face is sharp when it stops */
      if (g || !own) { t = Math.round(t / TURN) * TURN; u = Math.round(u / TILT) * TILT; }
    }
    const a = ACT[gaze.act], k = a && (now - gaze.actAt) / 1000 / a[0], w = 11, ex = Math.exp(-w * dt);
    const s = (p, v, to) => { const d = p - to, c = v + w * d; return [to + (d + c * dt) * ex, (v - w * c * dt) * ex]; };
    [o.t, o.vt] = s(o.t, o.vt, t); [o.u, o.vu] = s(o.u, o.vu, u); if (Math.abs(o.t - t) < .004 && Math.abs(o.vt) < .02) { o.t = t; o.vt = 0; } if (Math.abs(o.u - u) < .004 && Math.abs(o.vu) < .02) { o.u = u; o.vu = 0; }
    let T = o.t, U = o.u; if (a && k < 1 && !quiet) { const [x, y] = a[1](k); T = clamp(T * (1 - Math.sin(k * Math.PI) * .7) + x, -MAX_T, MAX_T); U = clamp(U * (1 - Math.sin(k * Math.PI) * .7) + y, -MAX_U, MAX_U); }
    o.blink -= dt; if (o.blink < -.17) o.blink = Math.random() < .16 ? .12 : 2.2 + Math.random() * 3.6; const shut = quiet ? 0 : Math.max(rest, o.blink > 0 ? 0 : clamp(Math.min(-o.blink / .045, (.17 + o.blink) / .055)));
    const d = Math.min(3, devicePixelRatio || 1), cw = Math.min(W * 2, Math.round(e.clientWidth * d)), key = `${T.toFixed(3)} ${U.toFixed(3)} ${shut.toFixed(2)} ${cw}`; if (key === o.drawn || !cw) return; o.drawn = key;
    if (e.width !== cw) { e.width = cw; e.height = Math.round(cw * H / W); } const c = e.getContext('2d'); c.setTransform(cw / W, 0, 0, cw / W, 0, 0); c.imageSmoothingQuality = 'high'; c.clearRect(0, 0, W, H); drawFace(c, o.img, T, U, shut);
  });
  return <span className={cx('face', className)} data-on={on ? 1 : 0} aria-hidden="true"><img src={still(who)} width={W} height={H} alt="" draggable="false" /><canvas ref={cv} width={W} height={H} /></span>;
}

/* pick one of the six */
export function People({ value, onPick }) {
  const box = useRef(null), move = e => { const s = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; if (!s) return; e.preventDefault(); const n = (FACES.indexOf(value) + s + FACES.length) % FACES.length; onPick(FACES[n]); box.current.children[n].focus(); };
  return <div className="people" role="radiogroup" aria-label="شخصيتك" ref={box} onKeyDown={move}>
    {FACES.map(f => <button key={f} type="button" role="radio" aria-checked={f === value} tabIndex={f === value ? 0 : -1} className="person press" onClick={() => onPick(f)}>
      <span className="disc"><img src={still(f)} width={W} height={H} alt="" draggable="false" /></span><span>{FACE[f]}</span></button>)}
  </div>;
}

/* top left: who I am */
export const MeButton = ({ s, open }) => <button type="button" className="me-btn press" aria-label={s.name ? `حسابك يا ${s.name}` : 'حسابك وشخصيتك'} onClick={() => open('me')} data-own><Face who={s.face} /></button>;

/* bottom left: the same person, always within reach. A touch opens a short talk with what can be done now */
export function Dock({ s, now, off, open }) {
  const [down, setDown] = useState(false), [tuck, setTuck] = useState(false), cap = useRef(null), [up, setUp] = useState(''), [out, setOut] = useState(false), t = useRef(0), box = useRef(null), btn = useRef(null), live = useRef(''); live.current = up;
  const shut = back => { if (!live.current) return; clearTimeout(t.current); setOut(true); t.current = setTimeout(() => { setUp(''); setOut(false); }, calm() ? 0 : 180); if (back) btn.current.focus({ preventScroll: true }); };
  const show = k => { clearTimeout(t.current); setOut(false); setUp(k); gesture('nod'); };
  /* one short hello for each visit, only while nothing else is open */
  useEffect(() => {
    let seen = '1'; try { seen = sessionStorage.getItem('jadwala_hello'); sessionStorage.setItem('jadwala_hello', '1'); } catch {} if (seen) return;
    const a = setTimeout(() => { if (live.current || scrollY > innerHeight || document.querySelector('dialog[open]')) return; show('hello'); t.current = setTimeout(() => shut(), 4800); }, 2600); return () => clearTimeout(a);
  }, []);
  useEffect(() => { if (off) { clearTimeout(t.current); setUp(''); setOut(false); } }, [off]);
  /* the words beside the button step aside while reading down, and come back on the way up */
  useEffect(() => { let y0 = scrollY; const f = () => { const y = scrollY, d = y - y0; if (Math.abs(d) < 8) return; y0 = y; setTuck(y > 160 && d > 0); }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  /* the cap goes down first, and the help opens from that very place */
  const sos = () => { if (down) return; const r = cap.current.getBoundingClientRect(), e = document.documentElement.style; e.setProperty('--sx', (r.left + r.width / 2).toFixed(0) + 'px'); e.setProperty('--sy', (r.top + r.height * .45).toFixed(0) + 'px'); setDown(true); setTimeout(() => { open('crave'); setDown(false); }, calm() ? 0 : 150); };
  useEffect(() => {
    if (!up) return; const y0 = scrollY, away = e => { if (!box.current.contains(e.target)) shut(); }, key = e => { if (e.key === 'Escape') shut(true); }, roll = () => { if (Math.abs(scrollY - y0) > 140) shut(); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key); addEventListener('scroll', roll, { passive: true });
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); removeEventListener('scroll', roll); };
  }, [up]);
  const [line, acts] = talk(s, now, dayKey(now)), run = { start: () => open('start'), mark: () => { shut(); goTo('plan'); }, play: () => open('game'), me: () => open('me') };
  return <div className="dock" data-off={off ? 1 : 0} data-up={up ? 1 : 0} data-tuck={tuck && !up ? 1 : 0} ref={box}>
    <button ref={btn} type="button" className="buddy" aria-label={`${FACE[s.face]} معك هنا`} aria-expanded={up === 'talk'} onClick={() => up === 'talk' ? shut() : show('talk')}><Face who={s.face} /></button>
    {up && <div className="bubble" key={up} data-out={out ? 1 : 0}>
      <p>{hail(s.name, now)} {up === 'hello' ? 'اضغط علي متى ما احتجتني.' : line}</p>
      {up === 'talk' && <div className="bubble-act">{acts.map(a => <button key={a} type="button" onClick={run[a]} data-own={a === 'mark' ? undefined : ''}>{ACTS[a]}</button>)}</div>}
    </div>}
    <button type="button" className="sos" data-own data-down={down ? 1 : 0} aria-label="جاتني رغبة الحين" onClick={sos}><span className="sos-cap" ref={cap} /><span className="sos-word" aria-hidden="true"><b><i>جاتني رغبة</i></b></span></button>
  </div>;
}
