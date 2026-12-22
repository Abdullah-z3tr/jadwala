import { useEffect, useRef, useState } from 'react';
import { calm, cx, useLoop } from './ui.jsx';
import { HABIT } from './text.js';
import { HABITS } from './logic.js';
import { clamp, smooth } from './thread.js';
import { createSmoke } from './smoke.js';

/* The chosen habit, large, on the table. The pictures are 600 x 720; "at" is where the smoke leaves, in picture pixels. */
export const SMOKE = {
  cig: { at: [402, 648], n: 22, width: 4, rise: 78, life: 5.4, fold: 40, alpha: .15 },
  shisha: { at: [300, 50], n: 28, width: 40, rise: 42, life: 4.4, fold: 44, alpha: .085 },
  vape: { at: [300, 36], n: 28, width: 14, rise: 58, life: 4.2, fold: 74, alpha: .1, puff: t => { const u = t % 5.4; return clamp(smooth(u / .35) - smooth((u - 1.5) / .8)); } },
};
export const thumb = id => `img/${id}-s.avif`, big = id => `img/${id}.avif`;
export function Stage({ habit }) {
  const box = useRef(null), canvas = useRef(null), pic = useRef(null), q = useRef({ smokes: [], w: 0, h: 0, seen: false, tx: 0, x: 0 }), [show, set] = useState({ on: habit, out: null });
  if (show.on !== habit) set({ on: habit, out: show.on });
  useEffect(() => {
    const o = q.current, b = box.current, c = canvas.current, fit = () => { const d = Math.min(2, devicePixelRatio || 1); o.w = c.clientWidth; o.h = c.clientHeight; o.up = o.h - b.clientHeight; o.d = d; c.width = o.w * d; c.height = o.h * d; }, ro = new ResizeObserver(fit); ro.observe(b); fit();
    const io = new IntersectionObserver(e => { o.seen = e[e.length - 1].isIntersecting; if (o.seen && !o.asked) { o.asked = 1; HABITS.forEach(id => { new Image().src = big(id); }); } }, { rootMargin: '300px' }); io.observe(b);
    const mv = e => { const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top + o.up; o.tx = clamp((e.clientX - r.left - r.width / 2) / innerWidth * 2, -1, 1); for (const s of o.smokes) { const p = s.s.pointer; if (p.x > -9000) { p.vx = clamp((x - p.x) * 22, -260, 260); p.vy = clamp((y - p.y) * 22, -200, 200); } p.x = x; p.y = y; } };
    addEventListener('pointermove', mv, { passive: true }); return () => { ro.disconnect(); io.disconnect(); removeEventListener('pointermove', mv); };
  }, []);
  useEffect(() => { const o = q.current; o.smokes = o.smokes.filter(s => s.s.busy).map(s => ({ ...s, on: 0 })); if (SMOKE[habit] && !calm()) o.smokes.push({ s: createSmoke(SMOKE[habit]), at: SMOKE[habit].at, on: 1, late: .45 }); }, [habit]);
  useLoop((_, dt) => {
    const o = q.current; if (!o.seen || !o.w) return; const c = canvas.current.getContext('2d'), light = document.documentElement.dataset.theme === 'light', H = pic.current.clientHeight, k = H / 720, x0 = o.w / 2 - 300 * k, y0 = o.h - H;
    if (!calm()) { o.x += (o.tx - o.x) * (1 - Math.exp(-dt * 5)); pic.current.style.transform = `perspective(1100px) rotateY(${(o.x * 9).toFixed(2)}deg) translate3d(${(o.x * -5).toFixed(2)}px,0,0)`; }
    c.setTransform(o.d, 0, 0, o.d, 0, 0); c.clearRect(0, 0, o.w, o.h);
    for (const s of o.smokes) { s.late = Math.max(0, (s.late || 0) - dt); const x = x0 + s.at[0] * k, y = y0 + s.at[1] * k; s.s.step(dt, x, y, s.on && !s.late ? 1 : 0); s.s.draw(c, light ? [84, 92, 88] : [218, 226, 221], light ? 1.15 : 1); }
    if (o.smokes.length > 1 && !o.smokes[0].on && !o.smokes[0].s.busy) o.smokes.shift();
  });
  return <div className="stage-box" ref={box} role="img" aria-label={HABIT[habit].name}>
    <div className="stage-pic" ref={pic}>
      {show.out && show.out !== habit && <img key={show.out} src={big(show.out)} width="600" height="720" alt="" className="leaving" onAnimationEnd={() => set(o => ({ ...o, out: null }))} />}
      <img key={habit} src={big(habit)} width="600" height="720" alt="" className="coming" draggable="false" />
    </div>
    <canvas ref={canvas} aria-hidden="true" />
  </div>;
}
/* the five on one shelf */
export const shelfItems = () => HABITS.map(id => ({ id, label: <span>{HABIT[id].name}</span>, art: <span className="shelf-art" data-h={id}><img src={thumb(id)} alt="" draggable="false" /></span> }));
