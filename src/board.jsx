/* The dashboard: the week, and under it one calm flat picture. Every committed day is a stone, every seven days a finished cairn (رجم). */
import { useState } from 'react';
import { Icon, Money, Num, Rise, Sar, cx } from './ui.jsx';
import { dateText, daysWord, goalWord, timeText } from './text.js';
import { Week } from './week.jsx';
import { kept, limitToday, saved, streak, week } from './logic.js';

/* [half width, half height, how far it sits off the middle], from the ground up */
export const PILE = [[46, 10.5, 0], [39, 9.5, 3], [35, 9, -3], [29, 8.5, 2], [25, 8, -2], [20, 7.5, 1.5], [14, 7, 0]], FAR = [[182, .60, 3], [238, .43, 1], [279, .30, 0]];
export const pebble = (a, b, k = .70) => `M${-a} 0C${-a} ${-b * k} ${-a * k} ${-b} 0 ${-b}S${a} ${-b * k} ${a} 0S${a * k} ${b} 0 ${b}S${-a} ${b * k} ${-a} 0z`, BASE = [];
{ let y = 0; for (const [, b] of PILE) { BASE.push(y - b); y -= b * 2 - .6; } }
/* the ground is one slow slope that falls away under the number */
const ground = x => 170 - 5 * Math.sin((x + 40) / 150);
const LAND = (() => { let d = 'M-40 260'; for (let x = -40; x <= 1600; x += 20) d += `L${x} ${(x < 700 ? ground(x) : ground(700)).toFixed(1)}`; return d + 'L1600 260z'; })();
function Stones({ days, beat }) {
  const [nudge, push] = useState(0);
  const now = days ? (days - 1) % 7 + 1 : 0, weeks = days ? Math.ceil(days / 7) - 1 : 0;
  return <svg className="stones" viewBox="0 0 330 200" preserveAspectRatio="xMinYMax meet" aria-hidden="true" onPointerEnter={e => { if (e.pointerType === 'mouse') push(nudge + 1); }} onPointerDown={() => push(nudge + 1)}>
    <circle className="disc" cx="112" cy="92" r="66" /><path className="soil" d={LAND} />
    {FAR.map(([x, k, dy], w) => w < weeks && <g key={w} className="far-pile" style={{ '--i': w }} transform={`translate(${x} ${ground(x) + dy}) scale(${k})`}>{PILE.map(([a, b, off], i) => <path key={i} d={pebble(a, b)} transform={`translate(${off} ${BASE[i]})`} />)}</g>)}
    <g transform={`translate(92 ${ground(92) + 4})`}><g key={beat + ' ' + nudge} className={cx('pile-now', nudge ? 'sway' : beat && 'settle')}>{now === 0 && <path className="hint" d={pebble(PILE[0][0], PILE[0][1])} transform={`translate(0 ${BASE[0]})`} />}
      {PILE.map(([a, b, off], i) => <g key={i} data-on={i < now ? 1 : 0} data-top={i === now - 1 ? 1 : 0} style={{ '--i': i }}><path d={pebble(a, b)} transform={`translate(${off} ${BASE[i]})`} /></g>)}</g></g>
  </svg>;
}

/* before there is something to count, words stand in for the zero */
const Stat = ({ label, empty, show, children, className }) => <p className={cx('sum', className)}><b className={show ? undefined : 'soon'}>{show ? children : label}</b><span>{show ? label : empty}</span></p>;
export function Board({ s, now, mark, open, endDemo }) {
  const [hit, setHit] = useState(null), stamp = (k, v) => { setHit(v === 'ok' ? { k, n: (hit ? hit.n : 0) + 1 } : null); mark(k, v); };
  const p = s.plan, on = now >= p.start, money = saved(p, now), run = streak(s.marks), today = week(p, s.marks, now).find(d => d.today), g = s.goal, share = g.price > 0 ? Math.min(1, money / g.price) : 0;
  const lim = p.method === 'gradual' && on ? limitToday(p, now) : null;
  return <section className="plan" id="plan" aria-labelledby="planTitle">
    <div className="plan-head">
      <Rise as="h2" id="planTitle">وين وصلت<i className="knot side" data-k="go" data-n="plan" /></Rise>
      {s.backup && <Rise as="p" className="aside">هذي أيام وهمية للتجربة.<button type="button" className="link press" onClick={endDemo}>رجّع بياناتي</button></Rise>}
      {!on && <Rise as="p" className="lead">خطتك تبدأ {dateText(p.start)}، الساعة {timeText(p.start)}. خذ راحتك لين وقتها.</Rise>}
    </div>
    <div className="plan-week">
      <Rise><Week plan={p} marks={s.marks} now={now} on={on} hit={hit} stamp={stamp} /></Rise>
      {on && <Rise className="act">
        <p className="sr-only" role="status">{today.mark === 'ok' ? 'ختمت اليوم' : today.mark === 'slip' ? 'سجّلنا الزلّة. يوم واحد ما يمسح اللي سويته.' : ''}</p>
        <div className="fold" data-open={today.mark === 'slip' ? 1 : 0}><div><p className="kind">ما عليك، يوم واحد ما يمسح اللي سويته. {kept(s.marks) > 0 && <>مجموعك {daysWord(kept(s.marks))}، و</>}مبلغك محفوظ. كمّل من بكرة.</p></div></div>
        {lim && today.mark !== 'slip' && <p className="limit">{lim.done ? 'خلصت خطتك التدريجية. من اليوم بدون.' : lim.last ? 'آخر يوم في خطتك، واليوم بدون.' : <>حدّك اليوم <b>{lim.value}<Sar /></b></>}</p>}
        <div className="act-row">
          {today.mark === 'ok' && <p className="done enter"><Icon n="check" />ختمت اليوم. نشوفك بكرة.</p>}
          {today.mark === 'slip' ? <button type="button" className="second press enter" onClick={() => mark(today.key, null)}>تراجع</button>
            : <button type="button" className="quiet press" onClick={() => mark(today.key, 'slip')}>زلّيت اليوم</button>}
          <button type="button" className="quiet press" onClick={() => open('start')} data-own>عدّل خطتي</button>
        </div>
      </Rise>}
      {!on && <Rise><button type="button" className="quiet press edit" onClick={() => open('start')} data-own>عدّل خطتي</button></Rise>}
    </div>
    {on && <Rise className="plan-side">
      <div className="scene">
        <Stones days={kept(s.marks)} beat={hit ? hit.n : 0} />
        <Stat className="main" label="أيام الالتزام المتتالية" empty={today.mark === 'slip' ? 'نبدأ من بكرة' : 'تبدأ مع أول ختم'} show={run > 0}><Num value={run} /></Stat>
        <p className="key">كل يوم حجر، وكل أسبوع رجم</p>
      </div>
      <div className="pair-flat">
        <Stat label="المبلغ الموفّر" empty="أول ريال في الطريق" show={money >= 1}><Money value={Math.floor(money)} /></Stat>
        <Stat label="الرغبات اللي هزمتها" empty="أول وحدة تنتظرك" show={s.wins > 0}><Num value={s.wins} /></Stat>
      </div>
      {g.price > 0 && <div className="bar-goal">
        <p><span>{g.name ? `هدفك: ${g.name}` : 'هدفك'}</span><span>{share >= 1 ? goalWord(1) : <>باقي <Money value={Math.ceil(g.price - money)} /></>}</span></p>
        <div role="progressbar" aria-label={g.name || 'هدفك'} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(share * 100)} data-full={share >= 1 ? 1 : 0}><i style={{ '--s': share }} /><b style={{ '--s': share }}><i><Sar /></i></b></div>
      </div>}
    </Rise>}
    <i className="knot out" data-k="go" data-n="planOut" data-rest="0" />
  </section>;
}
