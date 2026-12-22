import { useEffect, useRef, useState } from 'react';
import { Icon, Rise, calm, useLoop } from './ui.jsx';
import { HABIT, letter, readyWord, steps } from './text.js';
import { STEPS } from './logic.js';
import { clamp, mix, smooth } from './thread.js';
import { sound } from './sound.js';
import { thumb } from './stage.jsx';
import { gesture } from './me.jsx';

/* Three things to get ready before the first two weeks: a box that takes the habit in, a glass that fills, a message that leaves.
   Each picture is a sheet of frames from the same table and the same light. "time" is how long the whole act takes, in seconds. */
const REEL = {
  away: { src: 'img/box.avif', n: 20, cols: 5, w: 440, h: 400, time: 2 },
  ease: { src: 'img/water.avif', n: 16, cols: 4, w: 300, h: 400, time: 1.95 },
  tell: { src: 'img/tell.avif', n: 12, cols: 4, w: 288, h: 400, time: 1.25 },
};
/* corners of the open box and of its paper label, in picture pixels (computed from the camera that took the picture) */
const RIM = [[97.3, 179], [287.9, 217.6], [337.6, 162.6]], TAG = [[131.5, 211.2], [249.1, 236.6], [134.2, 269.5]];

function frame(c, q, f, a = 1) { const { w, h, cols } = q.r; f = Math.round(clamp(f, 0, q.r.n - 1)); c.globalAlpha = a; c.drawImage(q.img, f % cols * w, Math.floor(f / cols) * h, w, h, 0, 0, w, h); c.globalAlpha = 1; }

/* the habit falls in, the box feels it, closes, and its name is written on the label */
function drawBox(c, q, t, clock) {
  const fall = clamp(t / .44), close = smooth((t - .56) / .84), name = clamp((t - 1.42) / .5), hit = t > .44 && t < .7 ? Math.sin((t - .44) / .26 * Math.PI) : 0;
  c.save(); if (hit) { c.translate(220, 330); c.scale(1 + .012 * hit, 1 - .026 * hit); c.translate(-220, -330); }
  frame(c, q, close * (q.r.n - 1));
  if (fall < 1 && q.item) {
    const it = q.item, k = 128 / Math.max(it.height, it.width * .9), sink = fall * fall, y = mix(82, 292, sink) + (t ? 0 : Math.sin(clock * 1.7) * 5), dark = smooth((sink - .25) / .5);
    c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(q.r.w, 0); c.lineTo(q.r.w, RIM[2][1]); for (const p of [...RIM].reverse()) c.lineTo(...p); c.lineTo(0, RIM[0][1]); c.closePath(); c.clip();
    c.translate(221, y); c.rotate((t ? 0 : Math.sin(clock * 1.1) * .035) + sink * .16); c.scale(k * (1 - .1 * sink), k * (1 - .1 * sink));
    c.drawImage(it, -it.width / 2, -it.height / 2); if (dark && q.shade) { c.globalAlpha = dark; c.drawImage(q.shade, -it.width / 2, -it.height / 2, it.width, it.height); } c.restore();
  }
  if (name) {
    const [o, x, y] = TAG, W = 200, H = 100; c.save(); c.transform((x[0] - o[0]) / W, (x[1] - o[1]) / W, (y[0] - o[0]) / H, (y[1] - o[1]) / H, o[0], o[1]);
    c.beginPath(); c.rect(W * (1 - name), 0, W * name, H); c.clip(); c.font = `600 ${q.name.length > 7 ? 27 : 42}px "IBM Plex Sans Arabic"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#1d3a2e'; c.fillText(q.name, W / 2, H / 2 + 3); c.restore();
  }
  c.restore();
}
/* water comes down from above, the glass fills under it */
const LEVEL = u => mix(313.4, 145.6, u);
function drawWater(c, q, t, clock, light) {
  const head = clamp(t / .2), fill = clamp((t - .16) / 1.5), tail = clamp((t - 1.62) / .2), u = fill * (q.r.n - 1), a = Math.floor(u);
  frame(c, q, a); if (u - a > .01) frame(c, q, a + 1, u - a);
  if (t <= 0 || tail >= 1) return;
  const y1 = mix(-10, LEVEL(fill) + 3, head * head), y0 = mix(-12, LEVEL(1), tail * tail), n = 18, L = [], R = []; if (y1 - y0 < 4) return;
  for (let i = 0; i <= n; i++) { const v = i / n, y = mix(y0, y1, v), wide = mix(7.5, 4.2, smooth(y / 300)), sway = Math.sin(y * .045 - clock * 21) * .9 * v; L.push([140.7 + sway - wide, y]); R.push([140.7 + sway * .6 + wide, y]); }
  const g = c.createLinearGradient(132, 0, 150, 0); (light ? [[0, 'rgba(112,178,168,.75)'], [.3, 'rgba(214,240,235,.62)'], [.62, 'rgba(150,206,197,.6)'], [1, 'rgba(96,162,152,.75)']] : [[0, 'rgba(168,222,212,.5)'], [.32, 'rgba(238,252,249,.85)'], [.6, 'rgba(158,212,202,.42)'], [1, 'rgba(206,240,233,.6)']]).forEach(s => g.addColorStop(...s));
  c.beginPath(); L.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); R.reverse().forEach(p => c.lineTo(...p)); c.closePath(); c.fillStyle = g; c.fill();
  /* where it lands: two rings and a few drops */
  if (head >= 1 && tail < .9) { const y = LEVEL(fill) + 2; c.strokeStyle = light ? 'rgba(255,255,255,.8)' : 'rgba(226,248,243,.55)'; c.lineWidth = 1.3; for (let i = 0; i < 2; i++) { const k = (clock * 1.9 + i * .5) % 1; c.globalAlpha = (1 - k) * .8; c.beginPath(); c.ellipse(140.7, y, 9 + k * 40, (9 + k * 40) * .24, 0, 0, 7); c.stroke(); }
    c.fillStyle = c.strokeStyle; for (let i = 0; i < 5; i++) { const k = (clock * 2.6 + i * .37) % 1, d = Math.sin(i * 12.9) * 26; c.globalAlpha = 1 - k; c.beginPath(); c.arc(140.7 + d * k, y - 26 * 4 * k * (1 - k) * (.5 + .5 * Math.abs(Math.cos(i * 7.1))), 1.7, 0, 7); c.fill(); } c.globalAlpha = 1; }
}
const drawPhone = (c, q, t) => { const u = smooth(t / 1.2) * (q.r.n - 1), a = Math.floor(u); frame(c, q, a); if (u - a > .02) frame(c, q, a + 1, u - a); };
const DRAW = { away: drawBox, ease: drawWater, tell: drawPhone };

/* the table: on a phone the camera moves to the thing in hand, on a wide screen the three stand together */
function Table({ at, ready, habit, pick, ended }) {
  const box = useRef(null), q = useRef(null), tell = useRef(ended); tell.current = ended;
  if (!q.current) q.current = Object.fromEntries(STEPS.map(k => [k, { k, r: REEL[k], t: ready.includes(k) ? REEL[k].time : 0, was: null }]));
  useEffect(() => {
    const o = q.current, io = new IntersectionObserver(e => { o.seen = e[e.length - 1].isIntersecting; if (o.seen && !o.asked) { o.asked = 1; STEPS.forEach(k => { const im = new Image(); im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { o[k].img = im; o[k].was = null; }); }; im.src = REEL[k].src; }); } }, { rootMargin: '700px 0px' });
    io.observe(box.current); document.fonts.load('600 40px "IBM Plex Sans Arabic"', 'دخان').then(() => { o.away.was = null; }); return () => io.disconnect();
  }, []);
  useEffect(() => { const a = q.current.away; a.name = HABIT[habit].name; a.item = a.shade = null; a.was = null; let on = true; const im = new Image(); im.onload = () => { if (!on) return; const s = document.createElement('canvas'); s.width = im.width; s.height = im.height; const c = s.getContext('2d'); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(38,20,8,.62)'; c.fillRect(0, 0, s.width, s.height); a.item = im; a.shade = s; a.was = null; }; im.src = thumb(habit); return () => { on = false; }; }, [habit]);
  useLoop((clock, dt) => {
    const o = q.current; if (!o.seen) return; const light = document.documentElement.dataset.theme === 'light';
    STEPS.forEach((k, i) => {
      const e = o[k], end = ready.includes(k) ? e.r.time : 0; if (!e.img) return; const old = e.t;
      e.t = calm() ? end : end > e.t ? Math.min(end, e.t + dt) : Math.max(end, e.t - dt * 2.1);
      if (end && old < end && e.t >= end) tell.current();
      if (k === 'away' && old < .44 && e.t >= .44 && end) sound.play('stamp');
      const idle = k === 'away' && !e.t && !calm(), key = e.t + (light ? 'l' : 'd'); if (!idle && e.was === key) return; e.was = idle ? null : key;
      const c = e.c || (e.c = box.current.children[i].querySelector('canvas').getContext('2d')), v = c.canvas, d = Math.min(2, devicePixelRatio || 1), W = Math.round(Math.max(120, v.clientWidth) * d), H = Math.round(W * e.r.h / e.r.w); if (v.width !== W) { v.width = W; v.height = H; }
      c.setTransform(W / e.r.w, 0, 0, H / e.r.h, 0, 0); c.clearRect(0, 0, e.r.w, e.r.h); DRAW[k](c, e, e.t, clock, light);
    });
  });
  return <div className="ready-table" ref={box} aria-hidden="true">
    {STEPS.map((k, i) => <div key={k} className="thing" data-t={k} data-near={i === at ? 1 : 0} data-done={ready.includes(k) ? 1 : 0} style={{ '--i': i, '--k': at - i }} onClick={() => pick(i)}><canvas width={REEL[k].w} height={REEL[k].h} /></div>)}
  </div>;
}

export function Ready({ s, habit, patch, open, say }) {
  const ready = s.ready, words = steps(habit), first = STEPS.findIndex(k => !ready.includes(k)), [at, setAt] = useState(first < 0 ? 0 : first), [copied, setCopied] = useState(false), wait = useRef(0), live = useRef(ready), text = letter(habit, s.plan ? s.plan.method === 'gradual' : false);
  live.current = ready;
  useEffect(() => () => clearTimeout(wait.current), []);
  useEffect(() => setCopied(false), [text]);
  const pick = i => { clearTimeout(wait.current); setAt(i); };
  const done = k => { clearTimeout(wait.current); patch(v => ({ ready: STEPS.filter(x => x === k || v.ready.includes(x)) })); gesture('nod'); };
  /* the camera moves on only after the act has really finished, also on a slow device */
  const ended = () => { clearTimeout(wait.current); wait.current = setTimeout(() => { const to = STEPS.findIndex(x => !live.current.includes(x)); if (to >= 0) setAt(to); else sound.play('win'); }, 420); };
  const back = k => { clearTimeout(wait.current); if (k === 'tell') setCopied(false); patch(v => ({ ready: v.ready.filter(x => x !== k) })); };
  const send = async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); done('tell'); } catch (e) { if (e.name !== 'AbortError') say('ما قدرنا نفتح المشاركة. انسخ الرسالة بنفسك.'); } return; }
    try { await navigator.clipboard.writeText(text); setCopied(true); say('نسخنا الرسالة. الصقها لصاحبك.'); } catch { say('ما قدرنا ننسخها. حدد النص وانسخه بنفسك.'); }
  };
  return <section className="ready" id="rules" aria-labelledby="rulesTitle">
    <div className="ready-head">
      <Rise as="h2" id="rulesTitle">جهّز نفسك<i className="knot side" data-k="go" data-n="rules" /></Rise>
      <Rise as="p" className="note" aria-live="polite"><span key={ready.length} className="swap">{readyWord(ready.length)}</span></Rise>
    </div>
    <Rise className="ready-stage"><Table at={at} ready={ready} habit={habit} pick={pick} ended={ended} /></Rise>
    <ol className="ready-list">{STEPS.map((k, i) => {
      const w = words[k], on = at === i, ok = ready.includes(k);
      return <Rise as="li" key={k} data-open={on ? 1 : 0} data-ok={ok ? 1 : 0}>
        <i className="knot" data-k="go" data-n={'r' + i} /><span className="ready-bead" aria-hidden="true"><Icon n="check" /></span>
        <h3><button type="button" aria-expanded={on} aria-controls={'step-' + k} id={'step-b-' + k} onClick={() => pick(i)}>{w.t}{ok && <span className="sr-only">، تم</span>}</button></h3>
        <div className="fold" data-open={on ? 1 : 0} id={'step-' + k} role="region" aria-labelledby={'step-b-' + k}><div className="ready-two">
          {/* both states share one place, so nothing on the page moves when a step is done */}
          <div inert={ok}><p>{w.x}</p>{k === 'tell' && <blockquote>{text}</blockquote>}
            <div className="ready-act">{k !== 'tell' ? <button type="button" className="primary press" onClick={() => done(k)}>{w.go}</button>
              : <><button type="button" className="primary press" onClick={() => copied ? done(k) : send()}>{copied ? 'أرسلتها' : w.go}</button>{!copied && <button type="button" className="quiet press" onClick={() => done(k)}>خبّرته بنفسي</button>}</>}</div></div>
          <div inert={!ok}><p>{w.ok}</p><div className="ready-act"><button type="button" className="quiet press" onClick={() => back(k)}>تراجع</button></div></div>
        </div></div>
      </Rise>;
    })}</ol>
    {ready.length === 3 && !s.plan && <div className="ready-end enter"><button type="button" className="primary press" data-own onClick={() => open('start')}>ابدأ خطتي</button></div>}
  </section>;
}
