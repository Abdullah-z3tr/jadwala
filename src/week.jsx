import { useLayoutEffect, useRef, useState } from 'react';
import { Icon, IconButton, Sar, cx } from './ui.jsx';
import { countWeek, dateText, dayMonth, dayName, rangeText, weekName } from './text.js';
import { week, weeksBack } from './logic.js';

/* The week as a real timetable on paper: a row for each day, its name, its date, and what happened on it, in words.
   The sheet is punched down its side, and the thread runs behind it through the holes. */
const SAY = { ok: 'ملتزم', slip: 'زلّة', miss: 'بدون ختم', now: 'اليوم', next: 'بكرة', later: 'لسّا', before: 'قبل بدايتك' };
export function Week({ plan, marks, now, stamp, hit, on }) {
  const [view, setView] = useState({ back: 0, way: '' }), max = weeksBack(plan, now), at = Math.min(view.back, max), days = week(plan, marks, now, at), limits = plan.method === 'gradual';
  const kept = days.filter(d => d.mark === 'ok').length, open = days.filter(d => d.open).length, sheet = useRef(null), go = n => setView({ back: at + n, way: n > 0 ? 'past' : 'next' });
  /* the holes are punched at the pitch of the rows, and only where a whole one fits */
  useLayoutEffect(() => {
    const e = sheet.current, set = () => {
      const r = e.querySelector('tbody').rows, box = e.getBoundingClientRect(), top = r[0].getBoundingClientRect().top - box.top, h = r[1].getBoundingClientRect().top - r[0].getBoundingClientRect().top; if (!(h > 0)) return;
      const c = top + h / 2, first = c - Math.floor((c - 22) / h) * h, last = c + Math.floor((box.height - 22 - c) / h) * h;
      for (const [k, v] of [['row', h], ['first', first - h / 2], ['head', Math.max(0, first - h / 2)], ['foot', Math.max(0, box.height - last - h / 2)]]) e.style.setProperty('--' + k, v.toFixed(2) + 'px');
    };
    set(); const ro = new ResizeObserver(set); ro.observe(e); return () => ro.disconnect();
  }, [at]);
  return <div className="sched">
    <i className="knot" data-k="days" />
    <div className="sheet-paper" ref={sheet} data-hit={hit ? hit.n % 2 : undefined}>
      <div className="sched-top">
        <div><h3 id="weekTitle">{weekName(at)}</h3><p>{rangeText(days[0].at, days[6].at)}</p></div>
        {max > 0 && <div className="sched-nav"><IconButton n="back" label="الأسبوع اللي قبله" disabled={at >= max} onClick={() => go(1)} /><IconButton n="next" label="الأسبوع اللي بعده" disabled={at === 0} onClick={() => go(-1)} /></div>}
      </div>
      <table aria-labelledby="weekTitle" data-limits={limits ? 1 : 0}>
        <thead className="sr-only"><tr><th scope="col">اليوم</th>{limits && <th scope="col">حدّك</th>}<th scope="col">الحالة</th></tr></thead>
        <tbody key={at} className={view.way}>{days.map(d => { const name = dateText(d.at), fresh = hit && hit.k === d.key && d.mark === 'ok';
          return <tr key={d.key} data-is={d.is} data-today={d.today ? 1 : 0} aria-current={d.today ? 'date' : undefined}>
            <th scope="row"><i className="bead" data-today={d.today ? 1 : 0} aria-hidden="true"><Icon n="check" /></i><b>{dayName(d.at)}</b><small aria-hidden="true">{d.date}</small><span className="sr-only">{dayMonth(d.at)}</span></th>
            {limits && <td className="d-lim">{d.limit === null ? '' : d.limit === 0 ? 'بدون' : <span>{d.limit}<Sar /></span>}</td>}
            <td>
              {d.is === 'ok' ? <button key={fresh ? 'f' + hit.n : 'o'} type="button" data-own className={cx('ink', fresh && 'fresh')} aria-label={`${name}: ملتزم. اضغط لو تبي تشيل الختم`} onClick={() => stamp(d.key, null)}><span>{SAY.ok}</span></button>
                : d.is === 'slip' ? <button type="button" data-own className="pencil" aria-label={`${name}: زلّة. اضغط لو تبي تشيلها`} onClick={() => stamp(d.key, null)}>{SAY.slip}<svg viewBox="0 0 48 8" aria-hidden="true"><path d="M46 4c-4-3-7 3-11 0s-7 3-11 0-7 3-11 0-7 3-11 0" /></svg></button>
                : d.is === 'now' && on ? <button type="button" data-own className="primary press" onClick={() => stamp(d.key, 'ok')}>التزمت اليوم</button>
                : d.is === 'miss' ? <button type="button" data-own className="slot" aria-label={`${name}: بدون ختم. اضغط لو كنت ملتزم`} onClick={() => stamp(d.key, 'ok')}>{SAY.miss}</button>
                : <span className="soon-word">{SAY[d.is]}</span>}
            </td></tr>; })}</tbody>
      </table>
      <p className="sched-sum"><b>{open ? countWeek(kept, open) : 'أول أيامك في هذا الجدول قريب.'}</b>{open > 0 && <span>اضغط أي يوم فات لو تبي تعدّله.</span>}</p>
    </div>
  </div>;
}
