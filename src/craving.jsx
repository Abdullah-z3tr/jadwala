/* The hard moment. One press and the help has already started: the person breathes with the visitor inside a loop of the thread.
   Nothing is asked first. What caused it is an optional question for afterwards. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, IconButton, Sheet, calm, cx, useLoop } from './ui.jsx';
import { HUSH, REASON, SWAP, TRIGGER, andList, anyIdea } from './text.js';
import { TRIGGERS, mostly } from './logic.js';
import { clamp, mix, smooth } from './thread.js';
import { Art, burst } from './sketch.jsx';

const IN = 4, OUT = 6, ROUND = IN + OUT, TIMES = 5, WAYS = [['breathe', 'wind'], ['do', 'shoe'], ['play', 'game'], ['tell', 'phone']];
const full = t => { const p = t % ROUND; return p < IN ? smooth(p / IN) : 1 - smooth((p - IN) / OUT); };
const CX = 180, CY = 196, R = 126;

export function Craving({ s, habit, cause, win, play, won: after, close, closing }) {
  const lead = mostly(s.why), [mode, setMode] = useState(after ? 'won' : 'breathe'), [why, setWhy] = useState(lead), [n, setN] = useState(0), [put, setPut] = useState(null), [msg, setMsg] = useState(''), [done, setDone] = useState(0);
  const box = useRef(null), ring = useRef(null), geo = useRef({ lane: 344, top: -60, end: 480 }), path = useRef(null), ball = useRef(null), me = useRef(null), air = useRef(null), rays = useRef(null), head = useRef(null), q = useRef({ t: 0, a: Math.PI / 2, r: R, w: 0, big: 0, n: 0 }), won = mode === 'won';
  const list = useMemo(() => why ? SWAP[why][habit] : anyIdea(habit), [why, habit]), idea = list[n % list.length];
  /* the thread keeps to the edge of the screen on a phone and runs between the two halves on a wide one, whatever the size of the loop */
  useEffect(() => {
    const f = () => { if (!ring.current) return; const r = ring.current.getBoundingClientRect(), k = r.width / 360 || 1, h = innerHeight; geo.current = { lane: innerWidth < 860 ? (innerWidth - 11 - r.left) / k : 352, top: -r.top / k - 30, end: (h - r.top) / k + 30 }; };
    const ro = new ResizeObserver(f); ro.observe(ring.current); ro.observe(box.current); const t = setTimeout(f, 700); return () => { ro.disconnect(); clearTimeout(t); };
  }, []);
  useLoop((_, dt) => {
    const { lane: X, top, end } = geo.current, o = q.current, still = calm(); o.t += dt; const p = o.t % ROUND, b = still ? .5 : won ? .55 : full(o.t); o.big += (b - o.big) * (1 - Math.exp(-dt * 9)); const r = o.r = R + 17 * (o.big - .5);
    path.current.setAttribute('d', `M${X.toFixed(1)} ${top.toFixed(0)}V20C${X.toFixed(1)} 100 ${CX + r} 112 ${CX + r} ${CY}A${r} ${r} 0 0 1 ${CX - r} ${CY}A${r} ${r} 0 0 1 ${CX + r} ${CY}C${CX + r} 286 ${X.toFixed(1)} 292 ${X.toFixed(1)} 372V${end.toFixed(0)}`);
    let x, y, show = 1;
    if (won) { /* the dot leaves the loop and goes on its way */ if (!o.w) { o.a0 = o.a; o.a1 = Math.ceil((o.a + .4) / (2 * Math.PI)) * 2 * Math.PI; } o.w += dt; const u = still ? 2 : o.w / .7, k = clamp((o.w - .7) / .8), e = k * k * .5 + k * .5;
      if (u < 1) { const a = mix(o.a0, o.a1, u * u * (1.6 - .6 * u)); x = CX + r * Math.cos(a); y = CY + r * Math.sin(a); } else { const c = 1 - e, B = (p0, p1, p2, p3) => c * c * c * p0 + 3 * c * c * e * p1 + 3 * c * e * e * p2 + e * e * e * p3; x = B(CX + r, CX + r, X, X); y = B(CY, 286, 292, 372) + Math.max(0, o.w - 1.5) * 250; show = y > end - 40 ? 0 : 1; }
      burst(rays.current, CX, CY, still || o.w < .7 ? 9 : o.w - .7, r + 13, 15);
    } else { const f = still ? 1 : p < IN ? smooth(p / IN) : 1 + smooth((p - IN) / OUT); o.a = Math.PI / 2 + Math.PI * f; x = CX + r * Math.cos(o.a); y = CY + r * Math.sin(o.a); }
    ball.current.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); ball.current.style.opacity = show; me.current.style.transform = `translate(-50%,-50%) scale(${(r / R).toFixed(4)})`; air.current.style.transform = `scale(${(won ? 1 : mix(.3, 1, o.big)).toFixed(4)})`;
    const inn = p < IN ? '1' : '0'; if (box.current.dataset.in !== inn) box.current.dataset.in = inn; const k = Math.min(TIMES, Math.floor(o.t / ROUND)); if (k !== o.n && !won) { o.n = k; setDone(k); }
  });
  const first = useRef(true); useEffect(() => { if (first.current) { first.current = false; return; } if (head.current) head.current.focus({ preventScroll: true }); }, [mode]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 5000); return () => clearTimeout(t); }, [msg]);
  const pick = k => { setWhy(why === k ? null : k); setN(0); };
  const log = k => { cause(k, put); setPut(k); };
  const pass = () => { if (won) return; win(); if (why && mode === 'do') log(why); setMode('won'); };
  const tell = async () => {
    const text = HUSH.tell(habit); if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); } catch {} return; }
    try { await navigator.clipboard.writeText(text); setMsg('نسخنا لك رسالة جاهزة. الصقها لصاحبك.'); } catch { setMsg(text); }
  };
  const go = k => k === 'play' ? play() : k === 'tell' ? tell() : setMode(k), most = mostly(s.why);
  return <Sheet label="جاتني رغبة الحين" full className="hush" closing={closing} onClose={() => close()}>
    <div className="hush-in" data-mode={mode} data-in="1" ref={box}>
      <div className="hush-top"><p>{s.plan ? <>تذكّر: عشان {andList(s.plan.reasons.map(r => REASON[r]))}</> : 'أنا معك لين تعدّي.'}</p><IconButton n="close" label="إغلاق" onClick={() => close()} /></div>
      <div className="hush-stage" aria-hidden="true"><div ref={ring}>
        <svg viewBox="0 0 360 400"><path ref={path} className="hush-line" pathLength="1" /><path ref={rays} className="hush-rays" /></svg>
        <div className="hush-me" ref={me}><i ref={air} />{won && <Icon n="check" />}</div>
        <svg viewBox="0 0 360 400"><g ref={ball}><circle r="15" className="halo" /><circle r="8" className="ball" /></g></svg></div></div>
      <div className="hush-say">
        <div className="hush-breath" inert={mode !== 'breathe'} data-on={mode === 'breathe' ? 1 : 0}><h2 tabIndex="-1" data-focus ref={mode === 'breathe' ? head : null} className="sr-only">{HUSH.how}</h2>
          <p className="hush-word" aria-hidden="true"><span>{HUSH.in}</span><span>{HUSH.out}</span></p>
          <p className="hush-count" role="img" aria-label={`${done} من ${TIMES}`}>{Array.from({ length: TIMES }, (_, i) => <i key={i} data-on={i < done ? 1 : 0} />)}</p>
          <p className="hush-more" data-on={done >= TIMES || msg ? 1 : 0} role="status">{msg || (done >= TIMES ? 'كمّل، أو جرّب شي ثاني من تحت.' : '')}</p></div>
        <div className="hush-do" inert={mode !== 'do'} data-on={mode === 'do' ? 1 : 0}>
          <h2 tabIndex="-1" ref={mode === 'do' ? head : null} className="sr-only">شي تسويه الحين</h2>
          <div className="hush-idea" key={(why || 'any') + n}><Art n={idea[1]} className="draw" /><p aria-live="polite">{idea[0]}</p></div>
          <button type="button" className="second press" onClick={() => setN(n + 1)}>غيّرها</button>
          <div className="hush-why" role="group" aria-label="وش الوضع عندك الحين؟">{TRIGGERS.map(k => <button key={k} type="button" className="press" aria-pressed={why === k} onClick={() => pick(k)}>{TRIGGER[k]}</button>)}</div></div>
        <div className="hush-won" inert={!won} data-on={won ? 1 : 0}>
          <h2 tabIndex="-1" ref={won ? head : null}>عدّت، كفو عليك.</h2>
          <p className="aside">{s.wins > 1 ? `هذي الرغبة رقم ${s.wins} اللي تعدّيها.` : 'هذي أول رغبة تعدّيها هنا.'}</p>
          {(!put || !why || mode !== 'won') && <p className="hush-ask">{HUSH.ask}</p>}
          <div className="hush-why" role="group" aria-label={HUSH.ask}>{TRIGGERS.map(k => <button key={k} type="button" className="press" aria-pressed={put === k} onClick={() => put !== k && log(k)}>{TRIGGER[k]}</button>)}</div>
          <p className="hush-more" data-on={put ? 1 : 0} role="status">{!put ? '' : most ? `أكثر رغباتك تجي ${HUSH.most[most]}. جهّز بديلك قبلها.` : 'حفظناها لك.'}</p></div>
      </div>
      <div className="hush-ways" inert={won} data-off={won ? 1 : 0}>{WAYS.map(([k, art]) => <button key={k} type="button" className="press" aria-pressed={k === mode ? true : k === 'breathe' || k === 'do' ? false : undefined} onClick={() => go(k)}><span><Art n={art} /></span>{HUSH.ways[k]}</button>)}</div>
      <button type="button" className={cx('primary press hush-main')} data-own={won ? undefined : ''} onClick={won ? () => close() : pass}>{won ? 'تمام' : HUSH.passed}</button>
    </div>
  </Sheet>;
}
