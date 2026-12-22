/* Presenting mode, for explaining the site to a room: bigger words, one bar with a sentence for each part,
   and the arrows (or a clicker) go from part to part. The last stop is a code the room can open on their phones */
import { useEffect, useRef, useState } from 'react';
import { IconButton, calm, cx } from './ui.jsx';

export const LINK = 'https://jadwala-sage.vercel.app';
/* the code of LINK, 29 x 29 squares. Made once, and read back by a scanner before it was put here */
const CODE = 'M0 0h7v1H0zM8 0h1v1H8zM10 0h1v1H10zM15 0h2v1H15zM18 0h3v1H18zM22 0h7v1H22zM0 1h1v1H0zM6 1h1v1H6zM8 1h3v1H8zM14 1h2v1H14zM17 1h2v1H17zM20 1h1v1H20zM22 1h1v1H22zM28 1h1v1H28zM0 2h1v1H0zM2 2h3v1H2zM6 2h1v1H6zM11 2h1v1H11zM13 2h3v1H13zM18 2h1v1H18zM20 2h1v1H20zM22 2h1v1H22zM24 2h3v1H24zM28 2h1v1H28zM0 3h1v1H0zM2 3h3v1H2zM6 3h1v1H6zM8 3h2v1H8zM11 3h2v1H11zM16 3h2v1H16zM20 3h1v1H20zM22 3h1v1H22zM24 3h3v1H24zM28 3h1v1H28zM0 4h1v1H0zM2 4h3v1H2zM6 4h1v1H6zM13 4h1v1H13zM17 4h3v1H17zM22 4h1v1H22zM24 4h3v1H24zM28 4h1v1H28zM0 5h1v1H0zM6 5h1v1H6zM10 5h1v1H10zM12 5h1v1H12zM14 5h1v1H14zM17 5h1v1H17zM19 5h1v1H19zM22 5h1v1H22zM28 5h1v1H28zM0 6h7v1H0zM8 6h1v1H8zM10 6h1v1H10zM12 6h1v1H12zM14 6h1v1H14zM16 6h1v1H16zM18 6h1v1H18zM20 6h1v1H20zM22 6h7v1H22zM8 7h1v1H8zM10 7h2v1H10zM13 7h2v1H13zM17 7h1v1H17zM19 7h1v1H19zM0 8h1v1H0zM2 8h2v1H2zM5 8h3v1H5zM12 8h3v1H12zM16 8h3v1H16zM22 8h1v1H22zM25 8h1v1H25zM27 8h2v1H27zM1 9h5v1H1zM9 9h2v1H9zM12 9h1v1H12zM15 9h2v1H15zM18 9h2v1H18zM21 9h4v1H21zM28 9h1v1H28zM1 10h1v1H1zM4 10h1v1H4zM6 10h1v1H6zM8 10h1v1H8zM11 10h2v1H11zM14 10h2v1H14zM24 10h1v1H24zM26 10h2v1H26zM0 11h5v1H0zM7 11h2v1H7zM10 11h1v1H10zM13 11h3v1H13zM18 11h6v1H18zM28 11h1v1H28zM0 12h1v1H0zM4 12h1v1H4zM6 12h6v1H6zM16 12h2v1H16zM23 12h1v1H23zM25 12h2v1H25zM2 13h1v1H2zM4 13h1v1H4zM9 13h5v1H9zM17 13h1v1H17zM19 13h1v1H19zM22 13h1v1H22zM26 13h3v1H26zM3 14h2v1H3zM6 14h1v1H6zM8 14h1v1H8zM11 14h1v1H11zM14 14h1v1H14zM18 14h4v1H18zM26 14h3v1H26zM1 15h1v1H1zM3 15h1v1H3zM5 15h1v1H5zM8 15h1v1H8zM12 15h2v1H12zM15 15h1v1H15zM19 15h3v1H19zM23 15h2v1H23zM27 15h1v1H27zM0 16h1v1H0zM2 16h1v1H2zM4 16h5v1H4zM18 16h1v1H18zM20 16h2v1H20zM23 16h3v1H23zM27 16h1v1H27zM2 17h1v1H2zM4 17h1v1H4zM7 17h1v1H7zM9 17h1v1H9zM11 17h3v1H11zM17 17h1v1H17zM20 17h1v1H20zM23 17h1v1H23zM25 17h3v1H25zM0 18h1v1H0zM4 18h3v1H4zM9 18h2v1H9zM12 18h1v1H12zM20 18h2v1H20zM23 18h2v1H23zM26 18h1v1H26zM3 19h1v1H3zM5 19h1v1H5zM9 19h1v1H9zM12 19h1v1H12zM15 19h3v1H15zM20 19h2v1H20zM23 19h1v1H23zM26 19h1v1H26zM1 20h1v1H1zM4 20h3v1H4zM8 20h2v1H8zM13 20h1v1H13zM15 20h3v1H15zM19 20h8v1H19zM8 21h2v1H8zM11 21h5v1H11zM17 21h2v1H17zM20 21h1v1H20zM24 21h5v1H24zM0 22h7v1H0zM8 22h1v1H8zM11 22h1v1H11zM13 22h1v1H13zM18 22h3v1H18zM22 22h1v1H22zM24 22h2v1H24zM27 22h1v1H27zM0 23h1v1H0zM6 23h1v1H6zM8 23h1v1H8zM12 23h1v1H12zM16 23h1v1H16zM20 23h1v1H20zM24 23h2v1H24zM27 23h1v1H27zM0 24h1v1H0zM2 24h3v1H2zM6 24h1v1H6zM11 24h2v1H11zM14 24h4v1H14zM20 24h5v1H20zM26 24h1v1H26zM28 24h1v1H28zM0 25h1v1H0zM2 25h3v1H2zM6 25h1v1H6zM8 25h1v1H8zM10 25h1v1H10zM12 25h6v1H12zM19 25h1v1H19zM23 25h3v1H23zM27 25h1v1H27zM0 26h1v1H0zM2 26h3v1H2zM6 26h1v1H6zM8 26h1v1H8zM12 26h1v1H12zM14 26h1v1H14zM16 26h1v1H16zM19 26h1v1H19zM23 26h1v1H23zM26 26h1v1H26zM28 26h1v1H28zM0 27h1v1H0zM6 27h1v1H6zM12 27h4v1H12zM19 27h2v1H19zM22 27h1v1H22zM25 27h1v1H25zM27 27h1v1H27zM0 28h7v1H0zM8 28h1v1H8zM12 28h1v1H12zM14 28h1v1H14zM16 28h1v1H16zM18 28h4v1H18zM23 28h2v1H23zM27 28h1v1H27z';
const STOPS = [
  ['top', 'جدولة', 'يساعدك تخفف أو تترك عادة وحدة، وتشوف فلوسك ترجع لك.'],
  ['calc', 'الحاسبة', 'اختر العادة وحرّك المبلغ، وتشوف كم يروح منك في السنة.'],
  ['plan', 'لوحتك', 'كل يوم تلتزم فيه تختمه، وتزيد حجرة، ويزيد المبلغ اللي وفّرته.'],
  ['rules', 'جهّز نفسك', 'ثلاث أشياء تسويها مرة وحدة، وتخفف عليك أول الأيام.'],
  ['play', 'جاتك رغبة؟', 'الزر الأحمر يمشي معك لين تعدّي، ومعه لعبة تشغل يدك.'],
  ['path', 'مسار التعافي', 'وش يصير في جسمك من أول 20 دقيقة لين 15 سنة.'],
  ['words', 'كلام يثبّتك', 'عبارات قصيرة تتبدّل لحالها.'],
  ['faq', 'صح ولا غلط؟', 'اسأل الحاضرين قبل ما تضغط، وكل جواب تحته مصدره.'],
  ['code', 'جرّبه من جوالك', 'صوّر الرمز بالكاميرا ويفتح لك الموقع.'],
];
const free = e => !e.target.closest('input,textarea,select,[role=radio],[role=tab],[role=slider]');
export function Show({ trial, end, ball }) {
  const [at, setAt] = useState(0), box = useRef(null), stops = STOPS.filter(s => s[0] === 'code' || document.getElementById(s[0])), i = Math.min(at, stops.length - 1), [id, title, say] = stops[i], live = useRef(null);
  const go = n => { const k = Math.max(0, Math.min(stops.length - 1, n)); if (k !== i) setAt(k); };
  live.current = { go, i, end };
  useEffect(() => { if (id === 'code') return; const e = document.getElementById(id); if (!e) return;
    const t = setTimeout(() => { scrollTo({ top: id === 'top' ? 0 : (e.querySelector('h2') || e).getBoundingClientRect().top + scrollY - Math.max(90, innerHeight * .14), behavior: calm() ? 'auto' : 'smooth' }); ball(); }, at ? 0 : 350); return () => clearTimeout(t); }, [id]);
  useEffect(() => {
    document.documentElement.dataset.show = '1'; box.current.focus({ preventScroll: true });
    const key = e => {
      if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || !free(e)) return; const l = live.current;
      const step = { ArrowLeft: 1, PageDown: 1, ArrowRight: -1, PageUp: -1 }[e.key] || (e.key === ' ' && !e.target.closest('button,a') ? 1 : 0);
      if (step) { e.preventDefault(); l.go(l.i + step); } else if (e.key === 'Escape') { e.preventDefault(); l.end(); }
    };
    addEventListener('keydown', key); return () => { delete document.documentElement.dataset.show; removeEventListener('keydown', key); };
  }, []);
  return <>
    <div className="code-wall" data-on={id === 'code' ? 1 : 0} aria-hidden={id !== 'code'}>
      <svg viewBox="-3 -3 35 35" role="img" aria-label={'رمز يفتح ' + LINK}><path d={CODE} shapeRendering="crispEdges" /></svg>
      <p dir="ltr">{LINK.slice(8)}</p>
    </div>
    <div className="stage-bar" role="region" aria-label="وضع العرض" tabIndex="-1" ref={box}>
      <div className="stage-bar-line" aria-hidden="true"><i style={{ '--s': i / (stops.length - 1) }} /></div>
      <div className="stage-bar-in">
        <div className="stage-bar-words" aria-live="polite"><b key={'t' + id}>{title}</b><p key={id}>{say}{id === 'plan' && trial && ' هذي أيام وهمية للشرح.'}</p></div>
        <div className="stage-bar-keys">
          <IconButton n="back" label="القسم اللي قبله" aria-disabled={i === 0} onClick={() => go(i - 1)} />
          <IconButton n="next" label="القسم اللي بعده" className={cx('forward', i === stops.length - 1 && 'spent')} aria-disabled={i === stops.length - 1} onClick={() => go(i + 1)} />
          <button type="button" className="second press" onClick={end}>إنهاء</button>
        </div>
      </div>
    </div>
  </>;
}
