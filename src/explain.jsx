import { Fragment, useEffect, useRef, useState } from 'react';
import { IconButton, Sheet, calm, useLoop } from './ui.jsx';
import { SCENES } from './text.js';
import { clamp, mix, smooth } from './thread.js';
import { N, R, SCENE_ART, flat, hop, spring } from './explain-art.jsx';

/* The stage: it melts the line from one drawing into the next, keeps the ball on it, and lets the line give way under every landing.
   Touch the drawing and a ripple runs out from your finger, lifting everything that stands on the line. */
const ripple = (x, taps, now) => taps.reduce((y, [x0, t0]) => { const a = now - t0, d = Math.abs(x - x0); return y - 13 * Math.exp(-1.5 * a) * smooth(a / .12) * Math.exp(-(((d - 230 * a) / 26) ** 2)); }, 0);
const blob = (t, roll) => { /* a round ball with a little life in its edge */
  const P = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, r = R * (1 + .045 * Math.sin(3 * (a - roll) + t * .9) + .03 * Math.sin(2 * (a - roll) - t * .7)); return [r * Math.cos(a), r * Math.sin(a)]; }), m = i => { const a = P[i % 14], b = P[(i + 1) % 14]; return `${((a[0] + b[0]) / 2).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)}`; };
  return `M${m(13)}` + P.map((p, i) => `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${m(i)}`).join('') + 'Z';
};
function Stage({ at }) {
  const path = useRef(null), ball = useRef(null), groups = useRef([]), box = useRef(null), q = useRef({ from: flat(250), at: -1, t: 0, a: 0, m: 1, roll: 0, taps: [], parts: [] });
  useLoop((now, dt) => {
    const v = q.current, s = SCENE_ART[at], quiet = calm();
    const parts = i => v.parts[i] || (v.parts[i] = Object.fromEntries([...groups.current[i].querySelectorAll('[data-n]')].map(e => [e.dataset.n, e])));
    if (v.at !== at) { v.first = v.at < 0; v.from = v.last || v.from; v.b0 = v.ballAt || { x: s.start[0], y: s.start[1], s: 0 }; v.old = v.at; v.at = at; v.t = 0; v.a = 0; v.m = quiet || v.first ? 1 : 0; }
    v.m = Math.min(1, v.m + dt / .9); if (v.m >= .82) v.t += dt; if (v.m >= .5) v.a += dt; v.clock = (v.clock || 0) + dt;
    const m = v.m, t = quiet ? s.still : v.t, live = quiet ? 0 : v.clock; v.now = now; v.taps = v.taps.filter(p => now - p[1] < 3);
    /* the ball first, because the line bends where it lands */
    const o = m < .82 ? { ...hop([v.b0.x, v.b0.y], s.start, m / .82, 54), hit: null, age: 9, n: -1 } : s.ball(t);
    const hits = quiet ? [] : [m < .82 ? null : o.hit, ...(m >= .82 && s.hits ? s.hits(t) : []), v.first || m < .82 ? null : [s.start[0], 5 * (1 - smooth(v.t / .3)), v.t, 24]].filter(Boolean);
    const sink = x => (quiet ? 0 : ripple(x, v.taps, now)) + (m >= .82 && s.move && !quiet ? s.move(x, t) : 0) + hits.reduce((y, [x0, f, age, w]) => y + spring(age, f) * Math.exp(-(((x - x0) / w) ** 2)), 0);
    if (m >= .82) { if (s.ride) s.ride(o, sink, t); else if (!o.air) o.y += sink(o.x); }
    const L = s.line(t), wave = Math.sin(m * Math.PI) * 24, ends = u => smooth(Math.min(u, 1 - u) / .14);
    const base = L.map((p, i) => { const u = i / N, e = smooth(m * 1.5 - u * .5), a = v.from[i]; return [mix(a[0], p[0], e), mix(a[1], p[1], e) + wave * ends(u) * Math.sin(u * 13 - m * 5)]; });
    /* drawn by hand: a hair of unevenness that slowly breathes */
    const l = base.map(([x, y], i) => { const k = ends(i / N); return [x + .7 * k * Math.sin(y * .07 + live * .35), y + sink(x) + .8 * k * Math.sin(x * .052 + live * .45)]; }); v.last = base;
    path.current.setAttribute('d', `M${l[0][0] + 1400} ${l[0][1].toFixed(1)}L` + l.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + `L${l[N][0] - 1400} ${l[N][1].toFixed(1)}`);
    if (v.ballAt) v.roll += (o.x - v.ballAt.x) / R * .6; v.ballAt = { x: o.x, y: o.y, s: o.s };
    const k = clamp(o.s, -.3, .34); ball.current.setAttribute('transform', `translate(${o.x.toFixed(2)} ${(o.y + (o.air ? 0 : R * k)).toFixed(2)}) scale(${(1 + k).toFixed(3)} ${(1 - k).toFixed(3)})`); ball.current.setAttribute('d', blob(live, v.roll));
    groups.current.forEach((e, i) => { const on = i === at ? (m >= .5 ? 1 : 0) : i === v.old && m < 1 ? 1 - smooth(m / .36) : 0; e.style.opacity = on; e.style.visibility = on > 0 ? 'visible' : 'hidden'; });
    if (m >= .5) s.draw(parts(at), { t, a: quiet ? 9 : v.first ? v.a : v.a, o, sink, calm: quiet });
  }, [at]);
  const touch = e => { const r = box.current.getScreenCTM(); if (r) q.current.taps = [...q.current.taps.slice(-2), [(e.clientX - r.e) / r.a, q.current.now || 0]]; };
  return <svg className="stage" ref={box} viewBox="0 0 360 320" aria-hidden="true" onClick={touch}>
    <rect x="-1400" y="-200" width="3160" height="720" fill="none" pointerEvents="all" />
    <path ref={path} />
    {SCENE_ART.map((s, i) => <g key={i} ref={e => { groups.current[i] = e; }} style={{ visibility: 'hidden' }}>{s.art}</g>)}
    <path ref={ball} className="ball" />
  </svg>;
}

export function Explain({ hasPlan, close, start, closing }) {
  const [at, set] = useState(0), [old, setOld] = useState(null), last = at === SCENES.length - 1, down = useRef(null), head = useRef(null), first = useRef(true);
  const go = n => { if (n < 0 || n >= SCENES.length || n === at) return; setOld({ i: at, up: n > at }); set(n); };
  useEffect(() => { if (first.current) { first.current = false; return; } head.current.focus({ preventScroll: true }); const t = setTimeout(() => setOld(null), 420); return () => clearTimeout(t); }, [at]);
  const words = i => <><b className="big">{SCENES[i][0].split(' ').map((w, k) => <Fragment key={k}>{k > 0 && ' '}<span className="mask"><span style={{ '--k': k }}>{w}</span></span></Fragment>)}</b><span className="mask sub"><span>{SCENES[i][1]}</span></span></>;
  return <Sheet label="شرح جدولة" full className="explain" closing={closing} onClose={() => close()}>
    <div className="show" data-at={at} style={{ '--tint': `${[0, 5, 7, 5, 8, 9][at]}%`, '--hue': at % 2 ? 'var(--tx)' : 'var(--go)' }}
      onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); go(at + 1); } if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); go(at - 1); } }}
      onPointerDown={e => { down.current = e.target.closest('button') ? null : [e.clientX, e.clientY]; }}
      onPointerUp={e => { const d = down.current; down.current = null; if (!d) return; const x = e.clientX - d[0], y = e.clientY - d[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 44) return; Math.abs(x) > Math.abs(y) ? go(at + (x > 0 ? 1 : -1)) : go(at + (y < 0 ? 1 : -1)); }}>
      <div className="show-top">
        <div className="marks" role="img" aria-label={`${at + 1} من ${SCENES.length}`}>{SCENES.map((_, i) => <i key={i} data-on={i <= at ? 1 : 0} />)}</div>
        <IconButton n="close" label="إغلاق الشرح" onClick={() => close()} />
      </div>
      <Stage at={at} />
      <div className="say">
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
