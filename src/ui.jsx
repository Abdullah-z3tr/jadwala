import { useEffect, useLayoutEffect, useRef } from 'react';
import { fmt } from './text.js';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const cx = (...a) => a.filter(Boolean).join(' ');
export const goTo = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); };

/* ---------- appear once when scrolled to ---------- */
const seen = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
  e.target.style.setProperty('--d', i); e.target.dataset.in = '1'; seen.unobserve(e.target); e.target.dispatchEvent(new Event('seen'));
}), { rootMargin: '0px 0px -10% 0px' });
export function Rise({ as: T = 'div', className, ...p }) {
  const r = useRef(null);
  useEffect(() => { const e = r.current; if (!seen) { e.dataset.in = '1'; return; } seen.observe(e); return () => seen.unobserve(e); }, []);
  return <T ref={r} className={cx('rise', className)} {...p} />;
}

/* ---------- a number that counts to its value ---------- */
export function Num({ value }) {
  const el = useRef(null), shown = useRef(value), first = useRef(fmt(value)), raf = useRef(0), met = useRef(false);
  const run = (from, to) => {
    cancelAnimationFrame(raf.current);
    if (calm() || Math.round(from) === Math.round(to)) { shown.current = to; el.current.textContent = fmt(to); return; }
    const t0 = performance.now();
    const go = n => { const t = Math.min(1, Math.max(0, (n - t0) / 520)), e = 1 - (1 - t) ** 3; shown.current = from + (to - from) * e; if (el.current) el.current.textContent = fmt(shown.current); if (t < 1) raf.current = requestAnimationFrame(go); };
    raf.current = requestAnimationFrame(go);
  };
  useEffect(() => {
    const host = el.current.closest('.rise'); if (!host || host.dataset.in) { met.current = true; return; }
    const hi = () => { met.current = true; run(shown.current * .55, value); }; host.addEventListener('seen', hi, { once: true }); return () => host.removeEventListener('seen', hi);
  }, [value]);
  useEffect(() => { if (met.current) run(shown.current, value); else { shown.current = value; el.current.textContent = fmt(value); } }, [value]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return <span ref={el}>{first.current}</span>;
}

export const Sar = () => <svg className="sar" role="img" aria-label="ريال"><use href="#sar" /></svg>;
export const Money = ({ value }) => <span className="whitespace-nowrap"><Num value={value} /><Sar /></span>;

/* ---------- icons: one line style ---------- */
const ICON = {
  sound: <><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" /><path className="on" d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.800a7.400 7.400 0 0 1 0 10.400" /><path className="off" d="M16 9.800l4.400 4.400M20.400 9.800L16 14.200" /></>,
  tune: <><path d="M3.500 8h8.200M16.300 8h4.200M3.500 16h4.200M12.300 16h8.200" /><circle cx="14" cy="8" r="2.300" /><circle cx="10" cy="16" r="2.300" /></>,
  close: <path d="M6.500 6.500l11 11M17.500 6.500l-11 11" />,
  back: <path d="M10 6.500l5.500 5.500-5.500 5.500" />,
  next: <path d="M14 6.500L8.500 12l5.500 5.500" />,
  pause: <path d="M9.200 7v10M14.800 7v10" />,
  play: <path d="M16 6.500v11l-8.500-5.500z" />,
  down: <path d="M6.500 10l5.500 5.500L17.500 10" />,
  check: <path d="M5.500 12.500l4.300 4.300L18.500 8" />,
  plus: <path d="M12 6v12M6 12h12" />,
  minus: <path d="M6 12h12" />,
  send: <path d="M4 12.200L19.500 5l-4 14-4.300-5.600zM11.200 13.400L19.500 5" />,
};
export const Icon = ({ n, className }) => <svg viewBox="0 0 24 24" aria-hidden="true" className={cx('icon-svg', className)}>{ICON[n]}</svg>;
export const IconButton = ({ n, label, className, ...p }) => <button type="button" aria-label={label} className={cx('icon press', className)} {...p}><Icon n={n} /></button>;

/* ---------- pick one, or up to max ---------- */
export function Choice({ items, value, onPick, label, className, item = '', labelledBy }) {
  const box = useRef(null);
  const move = e => {
    const s = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; if (!s) return; e.preventDefault();
    const i = items.findIndex(x => x.id === value), n = items[(Math.max(0, i) + s + items.length) % items.length]; onPick(n.id); box.current.children[items.indexOf(n)].focus();
  };
  const any = items.some(x => x.id === value);
  return <div ref={box} role="radiogroup" aria-label={label} aria-labelledby={labelledBy} className={className} onKeyDown={move}>
    {items.map((x, i) => <button key={x.id} type="button" role="radio" aria-checked={x.id === value} tabIndex={x.id === value || (!any && i === 0) ? 0 : -1} onClick={() => onPick(x.id)} className={cx('pick press', item)}>
      {x.art}{x.hint ? <><b>{x.label}</b><span className="hint">{x.hint}</span></> : x.label}
    </button>)}
  </div>;
}

/* ---------- windows ---------- */
export function Sheet({ label, full, closing, onClose, className, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current, root = document.documentElement; d.showModal(); root.classList.add('locked'); const bar = full ? innerWidth - Math.round(d.getBoundingClientRect().width) : 0;
    /* a full window also covers the strip of the scroll bar, and the page behind it does not move */
    if (bar > 0 && bar < 40) { root.style.setProperty('--sb', bar + 'px'); root.classList.add('bare'); }
    const f = d.querySelector('[data-focus]'); if (f) f.focus({ preventScroll: true });
    return () => { root.classList.remove('locked', 'bare'); if (d.open) d.close(); };
  }, []);
  return <dialog ref={ref} aria-label={label} data-out={closing ? '1' : undefined} className={cx('sheet', full && 'full', className)}
    onCancel={e => { if (e.target === ref.current) { e.preventDefault(); onClose(); } }} onClose={e => { if (e.target === ref.current) onClose(true); }}
    onClick={e => { if (!full && e.target === ref.current) onClose(); }}>
    <div className="sheet-in">{children}</div>
  </dialog>;
}

/* press once, or hold to run */
export function Step({ label, n, onStep }) {
  const t = useRef(0), held = useRef(false), go = useRef(onStep); go.current = onStep;
  const stop = () => clearTimeout(t.current);
  useEffect(() => stop, []);
  const hold = () => { held.current = false; const again = ms => { t.current = setTimeout(() => { held.current = true; go.current(); again(90); }, ms); }; again(450); };
  return <button type="button" aria-label={label} className="step press" onPointerDown={hold} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={e => e.preventDefault()}
    onClick={() => { if (!held.current) onStep(); held.current = false; }}><Icon n={n} /></button>;
}

/* ---------- an animation loop tied to a component ---------- */
export function useLoop(fn, deps = []) {
  const f = useRef(fn); f.current = fn;
  useLayoutEffect(() => { let id, last = performance.now(), dead = false; const go = n => { if (dead) return; const dt = Math.min(.05, Math.max(0, (n - last) / 1000)); last = n; f.current(n / 1000, dt); id = requestAnimationFrame(go); }; id = requestAnimationFrame(go); return () => { dead = true; cancelAnimationFrame(id); }; }, deps);
}
