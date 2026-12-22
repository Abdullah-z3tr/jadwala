/* The explainer: a short film in six stops. The picture is painted in film.js, here are the words, the buttons and the ways to move through it. */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IconButton, Sheet, calm, useLoop } from './ui.jsx';
import { SCENES } from './text.js';
import { createFilm } from './film.js';
import { sound } from './sound.js';

const NOISE = { stamp: 'stamp', press: 'tap', full: 'win' }, sar = () => [...document.querySelectorAll('#sar path')].map(p => p.getAttribute('d')).join('');

function Film({ at, habit, daily, onHot }) {
  const cv = useRef(null), room = useRef(null), film = useRef(null), q = useRef({ hot: -1, slow: 0, n: 0, d: 0 });
  useLayoutEffect(() => {
    const e = cv.current, f = film.current = createFilm({ habit, daily, dark: document.documentElement.dataset.theme !== 'light', font: getComputedStyle(document.body).fontFamily, sar: sar(), calm: calm() });
    const set = () => { const a = e.getBoundingClientRect(), b = room.current.getBoundingClientRect(), v = q.current, W = e.clientWidth, H = e.clientHeight; if (!W || !H) return; v.d = v.d || Math.min(2, devicePixelRatio || 1); const k = a.width / W || 1; e.width = Math.round(W * v.d); e.height = Math.round(H * v.d); f.size(W, H, v.d, { y: (b.top - a.top) / k, h: b.height / k }); };
    q.current.set = set; e.film = f; set(); const o = new ResizeObserver(set); o.observe(e); o.observe(room.current); return () => { o.disconnect(); f.end(); };
  }, []);
  const was = useRef(at); useEffect(() => { if (was.current === at) return; was.current = at; film.current.go(at); if (calm()) cv.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); }, [at]);
  useLoop((now, dt) => {
    const f = film.current, v = q.current; if (document.hidden) return; f.step(dt); f.draw(cv.current.getContext('2d', { alpha: false }));
    for (const e of f.events.splice(0)) if (NOISE[e]) sound.play(NOISE[e]);
    if (f.hot !== v.hot) { v.hot = f.hot; onHot(f.hot); }
    /* a slow device gets a slightly softer picture instead of a jumpy one */
    if (dt > 0) { v.slow += dt; if (++v.n === 45) { if (v.slow / 45 > .03 && v.d > 1) { v.d = Math.max(1, v.d * .75); v.set(); } v.n = v.slow = 0; } }
  });
  const point = (e, on) => { const r = cv.current.getBoundingClientRect(); film.current.point(e.clientX - r.left, e.clientY - r.top, on); };
  useEffect(() => { const box = cv.current.parentElement, move = e => point(e, true), out = e => { if (e.pointerType !== 'mouse' || !box.contains(e.relatedTarget)) point(e, false); }; box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move); box.addEventListener('pointerleave', out); return () => { box.removeEventListener('pointermove', move); box.removeEventListener('pointerdown', move); box.removeEventListener('pointerleave', out); }; }, []);
  return <><canvas ref={cv} className="film" aria-hidden="true" /><div ref={room} className="film-room" /></>;
}

export function Explain({ hasPlan, close, start, closing, habit, daily }) {
  const [at, set] = useState(0), [old, setOld] = useState(null), [hot, setHot] = useState(-1), last = at === SCENES.length - 1, down = useRef(null), head = useRef(null), first = useRef(true);
  const go = n => { if (n < 0 || n >= SCENES.length || n === at) return; setOld({ i: at, up: n > at }); set(n); };
  useEffect(() => { if (first.current) { first.current = false; return; } head.current.focus({ preventScroll: true }); const t = setTimeout(() => setOld(null), 420); return () => clearTimeout(t); }, [at]);
  /* in the first scene the name of the habit that stands in front lights up */
  const sub = i => i ? SCENES[i][1] : SCENES[0][1].split('، ').map((w, k, all) => <Fragment key={k}>{k > 0 && '، '}{k === all.length - 1 && 'أو '}<span className="film-name" data-hot={hot === k ? 1 : 0}>{w.replace(/^أو /, '')}</span></Fragment>);
  const words = i => <><b className="big">{SCENES[i][0].split(' ').map((w, k) => <Fragment key={k}>{k > 0 && ' '}<span className="mask"><span style={{ '--k': k }}>{w}</span></span></Fragment>)}</b><span className="mask sub"><span>{sub(i)}</span></span></>;
  return <Sheet label="شرح جدولة" full className="explain" closing={closing} onClose={() => close()}>
    <div className="show"
      onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(at + 1); } if (e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(at - 1); } }}
      onPointerDown={e => { down.current = e.target.closest('button') ? null : [e.clientX, e.clientY]; }}
      onPointerUp={e => { const d = down.current; down.current = null; if (!d) return; const x = e.clientX - d[0], y = e.clientY - d[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 44) return; Math.abs(x) > Math.abs(y) ? go(at + (x > 0 ? 1 : -1)) : go(at + (y < 0 ? 1 : -1)); }}>
      <Film at={at} habit={habit} daily={daily} onHot={setHot} />
      <div className="show-top">
        <div className="stops">{SCENES.map((s, i) => <button key={i} type="button" aria-label={`${i + 1} من ${SCENES.length}: ${s[0]}`} aria-current={i === at ? 'step' : undefined} data-on={i <= at ? 1 : 0} onClick={() => go(i)}><i /></button>)}</div>
        <IconButton n="close" label="إغلاق الشرح" onClick={() => close()} />
      </div>
      <div className="say">
        <div className="say-size" aria-hidden="true">{SCENES.map((_, i) => <div key={i} className="line">{words(i)}</div>)}</div>
        {old && <div className="line out" data-up={old.up ? 1 : 0} aria-hidden="true">{words(old.i)}</div>}
        <h2 key={at} ref={head} tabIndex="-1" data-focus className="line in">{words(at)}</h2>
      </div>
      <div className="show-foot">
        {at > 0 ? <button type="button" className="quiet press" onClick={() => go(at - 1)}>السابق</button> : <span />}
        {last ? <button type="button" className="primary press" data-own={hasPlan ? undefined : true} onClick={hasPlan ? () => close() : start}>{hasPlan ? 'تمام' : 'ابدأ خطتي'}</button> : <button type="button" className="primary press" onClick={() => go(at + 1)}>التالي</button>}
      </div>
    </div>
  </Sheet>;
}
