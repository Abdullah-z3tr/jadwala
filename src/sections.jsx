import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { Choice, Icon, IconButton, Money, Num, Rise, Sar, cx } from './ui.jsx';
import { FAQ, HABIT, LETTERS, NOTES, STAGE, covers, dateText, daysWord, goalWord, rules, timeText, yearWord } from './text.js';
import { Art, AskArt, Barcode, Cairn, Land, HabitArt, Pile, Scene, Sky, Spark, StageArt, useSway } from './sketch.jsx';
import { mix } from './thread.js';
import { HABITS, hasPath, kept, limitToday, quitAt, saved, stageNow, stagesFor, streak, sums, week } from './logic.js';

export const goTo = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };

/* ---------- top bar ---------- */
export function Bar({ s, habit, patch, open }) {
  const [st, set] = useState({ down: false, tuck: false, here: '' }), prev = useRef(0);
  useEffect(() => {
    const f = () => {
      const y = scrollY, mid = y + innerHeight * .5; let here = '';
      for (const id of ['calc', 'plan', 'path']) { const e = document.getElementById(id); if (e && e.offsetTop <= mid && e.offsetTop + e.offsetHeight > mid) here = id; }
      const moved = Math.abs(y - prev.current) > 6, up = y < prev.current; if (moved) prev.current = y;
      set(o => { const n = { down: y > 24, tuck: y < 80 ? false : moved ? !up : o.tuck, here }; return n.down === o.down && n.tuck === o.tuck && n.here === o.here ? o : n; });
    };
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, []);
  const link = (id, text, act) => <button type="button" aria-current={st.here === id ? 'true' : undefined} onClick={act || (() => goTo(id))}>{text}</button>;
  return <header className="bar" data-down={st.down ? 1 : 0} data-tuck={st.tuck ? 1 : 0} onFocus={() => set(o => o.tuck ? { ...o, tuck: false } : o)}>
    <div className="bar-row">
      <button type="button" className="logo press" aria-label="جدولة، شرح الموقع" onClick={() => open('explain')} data-own>جدولة</button>
      <nav className="links" aria-label="أقسام الموقع">
        {link('calc', 'الحاسبة')}
        {link('plan', 'خطتي', s.plan ? null : () => open('start'))}
        {hasPath(habit) && link('path', 'مسار التعافي')}
      </nav>
      <div className="tools">
        <IconButton n="sound" label={s.sound ? 'إيقاف الأصوات' : 'تشغيل الأصوات'} aria-pressed={s.sound} className="speaker" onClick={() => patch({ sound: !s.sound })} />
        <IconButton n="tune" label="الإعدادات" onClick={() => open('settings')} data-own />
      </div>
    </div>
  </header>;
}

/* ---------- hero ---------- */
/* days : hours : minutes. Units that are still zero stay out until they have something to say */
function Clock({ plan, now }) {
  if (!plan) return <p className="r-time">جاهز تبدأ؟</p>;
  const wait = now < plan.start, m = Math.floor(Math.abs(now - plan.start) / 6e4), v = [Math.floor(m / 1440), Math.floor(m / 60) % 24, m % 60], from = v.findIndex(x => x > 0);
  if (from < 0) return <p className="r-time">{wait ? 'تبدأ الحين' : 'بدأت الحين'}</p>;
  const cells = [['يوم', 'أيام'], ['ساعة', 'ساعات'], ['دقيقة', 'دقائق']].map(([one, few], i) => [v[i], v[i] >= 3 && v[i] <= 10 ? few : one]).slice(from), head = wait ? 'تبدأ بعد' : 'من بدايتك';
  return <div className="r-clock" role="timer" aria-label={`${head} ${cells.map(c => c.join(' ')).join(' و')}`}>
    <p>{head}</p>
    <div aria-hidden="true">{cells.map(([n, unit], i) => <Fragment key={i + from}>{i > 0 && <i>:</i>}<span className="clock-cell"><b>{i ? String(n).padStart(2, '0') : n}</b><small>{unit}</small></span></Fragment>)}</div>
  </div>;
}
/* the line on the receipt keeps changing. All lines share one cell, so the paper never changes size */
function Note({ body }) {
  const list = NOTES(body), [at, set] = useState({ on: 0, out: -1 }), box = useRef(null), held = useRef(false);
  useEffect(() => {
    let seen = true; const io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }); io.observe(box.current);
    const id = setInterval(() => { if (seen && !held.current && !document.hidden && !document.querySelector('dialog[open]')) set(a => ({ on: (a.on + 1) % list.length, out: a.on })); }, 3800);
    return () => { clearInterval(id); io.disconnect(); };
  }, []);
  return <div className="r-note" ref={box} onPointerEnter={e => { held.current = e.pointerType === 'mouse'; }} onPointerLeave={() => { held.current = false; }}>
    <p className="sr-only">{list[0]}</p>
    <div aria-hidden="true">{list.map((t, i) => <span key={i} data-on={i === at.on ? 1 : i === at.out ? 2 : 0}>{t}</span>)}</div>
  </div>;
}
export function Hero({ s, habit, now, open }) {
  const paper = useRef(null); useSway(paper);
  return <section className="hero" id="top" aria-labelledby="title" data-plan={s.plan ? 1 : 0}>
    <Sky now={now} />
    <div className="hero-text">
      <Rise as="h1" id="title">وقف تدفع فلوسك <span key={HABIT[habit].pay} className="swap">{HABIT[habit].pay}..</span> واستثمرها في نفسك</Rise>
      {!s.plan && <Rise as="p" className="lead">تحسب كم تصرف، وتختار طريقتك، وتمشي معها يوم بيوم.</Rise>}
      <Rise className="cta">
        <i className="knot" data-k="source" />
        {s.plan ? <button type="button" className="primary press" onClick={() => goTo('plan')}>شف وين وصلت</button>
          : <button type="button" className="primary press" onClick={() => open('start')} data-own>ابدأ خطتي في 30 ثانية</button>}
      </Rise>
    </div>
    <Rise className="receipt-wrap">
      <div className="receipt" ref={paper}>
        <Note body={hasPath(habit) ? 'الرئتين' : 'جسمك'} />
        <dl><div><dt>الحالة</dt><dd>قيد الإلغاء</dd></div><div><dt>المستفيد</dt><dd>أنت</dd></div></dl>
        <Clock plan={s.plan} now={now} />
        <Barcode />
      </div>
    </Rise>
  </section>;
}

/* ---------- calculator ---------- */
const digits = t => t.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
function Slider({ label, value, text, min, max, onChange, children }) {
  const id = useId();
  return <Rise className="field">
    <label htmlFor={id}>{label}</label><output htmlFor={id}>{children}</output>
    <input id={id} type="range" min={min} max={max} step="1" value={value} aria-valuetext={text} style={{ '--f': `${(value - min) / (max - min) * 100}%` }} onChange={e => onChange(+e.target.value)} />
    <span className="marks" style={{ '--f': `${(value - min) / (max - min) * 100}%`, '--n': 19 }} aria-hidden="true" />
  </Rise>;
}
/* things that cost about the same, one after the other. The closest price comes first whenever the amount changes */
function Covers({ year }) {
  const list = covers(year), id = list.map(t => t[0]).join('|'), [at, set] = useState({ id, on: 0, out: null }), box = useRef(null), on = at.id === id ? at.on : 0, seen = useRef(false);
  if (at.id !== id) set({ id, on: 0, out: null });
  useEffect(() => {
    const io = new IntersectionObserver(e => { seen.current = e[e.length - 1].isIntersecting; }); io.observe(box.current);
    const t = setInterval(() => { if (seen.current && !document.hidden && !document.querySelector('dialog[open]')) set(a => ({ ...a, on: (a.on + 1) % a.id.split('|').length, out: a.id.split('|')[a.on] })); }, 4200);
    return () => { io.disconnect(); clearInterval(t); };
  }, [id]);
  const item = (t, gone) => <div key={t[0]} className={cx('cover', gone && 'gone')} aria-hidden={gone || undefined}><Art n={t[1]} className="draw" /><p>{t[0]}</p></div>, old = at.out && list.find(t => t[0] === at.out && t !== list[on]);
  return <Rise className="covers"><p>مبلغ السنة يكفي تقريباً:</p><div ref={box}>{old && item(old, true)}{item(list[on])}</div></Rise>;
}
export function Calc({ s, patch, update, open }) {
  const r = sums(s.daily, s.years), p = s.plan, off = p && (p.daily !== s.daily || p.habit !== s.habit), goal = g => patch(o => ({ goal: { ...o.goal, ...g } }));
  return <section className="calc" id="calc" aria-labelledby="calcTitle">
    <div className="controls">
      <Rise as="h2" id="calcTitle">وش تبي تخفف؟<i className="knot side phone-only" data-k="go" data-n="calc" /></Rise>
      <Rise><Choice className="habits" labelledBy="calcTitle" items={HABITS.map((id, i) => ({ id, label: HABIT[id].name, art: <HabitArt i={i} /> }))} value={s.habit} onPick={habit => patch({ habit })} /></Rise>
      <Slider label="كم تصرف في اليوم؟" value={s.daily} min={5} max={100} text={`${s.daily} ريال في اليوم`} onChange={daily => patch({ daily })}>{s.daily}<Sar /></Slider>
      <Rise className="quick" role="group" aria-label="مبالغ سريعة">{[15, 25, 40].map(n => <button key={n} type="button" className="pick press" aria-label={`${n} ريال في اليوم`} aria-pressed={s.daily === n} onClick={() => patch({ daily: n })}>{n}</button>)}</Rise>
      <Slider label="على كم سنة نحسبها؟" value={s.years} min={1} max={20} text={yearWord(s.years)} onChange={years => patch({ years })}>{yearWord(s.years)}</Slider>
    </div>
    <div className="results">
      <Rise className="coin" data-coin=""><i className="knot" data-k="coin" /><p className="sum"><b><Money value={r.year} /></b><span>في السنة</span></p><Pile n={Math.round(mix(1, 16, (s.daily - 5) / 95))} /></Rise>
      <Rise className="pair">
        <p className="sum"><b><Money value={r.month} /></b><span>في الشهر</span></p>
        <p className="sum"><b><Money value={r.span} /></b><span>في {yearWord(s.years)}</span></p>
      </Rise>
      <Covers year={r.year} />
      <Rise className="goal">
        <label htmlFor="goalName">وش الشي اللي ودك تجمّع له؟ <span className="whitespace-nowrap text-sec">(اختياري)</span></label>
        <div>
          <input id="goalName" type="text" maxLength="40" autoComplete="off" placeholder="سفرة مع الأهل" value={s.goal.name} onChange={e => goal({ name: e.target.value })} />
          <span className="price"><input type="text" inputMode="numeric" autoComplete="off" aria-label="كم سعره بالريال؟" placeholder="سعره" value={s.goal.price || ''} onChange={e => goal({ price: Math.min(1e7, +digits(e.target.value).slice(0, 8)) })} /><Sar /></span>
        </div>
      </Rise>
      {!p && <Rise><button type="button" className="primary press" onClick={() => open('start')} data-own>ابدأ بهذي الأرقام</button></Rise>}
      {off && <div className="notice enter"><p>الحاسبة تغيّرت عن خطتك.</p><button type="button" className="second press" onClick={update}>حدّث خطتي</button></div>}
      <i className="knot" data-k="go" data-n="calcOut" data-rest="0" />
    </div>
  </section>;
}

/* ---------- dashboard ---------- */
/* before there is something to count, words stand in for the zero */
const Stat = ({ label, empty, show, children, className }) => <p className={cx('sum', className)}><b className={show ? undefined : 'soon'}>{show ? children : label}</b><span>{show ? label : empty}</span></p>;
export function Board({ s, now, mark, open, endDemo }) {
  const [hit, setHit] = useState(null), stamp = (k, v) => { setHit(v === 'ok' ? { k, n: (hit ? hit.n : 0) + 1 } : null); mark(k, v); };
  const p = s.plan, on = now >= p.start, money = saved(p, now), run = streak(s.marks), days = week(p, s.marks, now), today = days.find(d => d.today), g = s.goal, share = g.price > 0 ? Math.min(1, money / g.price) : 0;
  const lim = p.method === 'gradual' && on ? limitToday(p, now) : null;
  return <section className="plan" id="plan" aria-labelledby="planTitle">
    <Rise as="h2" id="planTitle">وين وصلت<i className="knot side" data-k="go" data-n="plan" /></Rise>
    {s.backup && <Rise as="p" className="aside">هذي أيام وهمية للتجربة.<button type="button" className="link press" onClick={endDemo}>رجّع بياناتي</button></Rise>}
    {on ? <Rise className="stats">
      <Stat className="main" label="أيام الالتزام المتتالية" empty={today.mark === 'slip' ? 'نبدأ من بكرة' : 'تبدأ مع أول ختم'} show={run > 0}><Num value={run} /></Stat>
      <Cairn days={kept(s.marks)} beat={hit ? hit.n : 0} />
      <Stat label="المبلغ الموفّر" empty="أول ريال في الطريق" show={money >= 1}><Money value={Math.floor(money)} /></Stat>
      <Stat label="الرغبات اللي هزمتها" empty="أول وحدة تنتظرك" show={s.wins > 0}><Num value={s.wins} /></Stat>
    </Rise> : <Rise as="p" className="lead">خطتك تبدأ {dateText(p.start)}، الساعة {timeText(p.start)}. خذ راحتك لين وقتها.</Rise>}
    {on && g.price > 0 && <Rise className="bar-goal">
      <p><span>{g.name ? `هدفك: ${g.name}` : 'هدفك'}</span><span>{goalWord(share)}</span></p>
      <div role="progressbar" aria-label={g.name || 'هدفك'} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(share * 100)} data-full={share >= 1 ? 1 : 0}><i style={{ '--s': Math.max(.012, share) }} /><b style={{ '--s': share }}><i /></b><svg viewBox="0 0 22 30" aria-hidden="true"><path d="M4 29V2" /><path className="cloth" d="M4 3c5-3 9 3 15 0v11c-6 3-10-3-15 0" /></svg></div>
    </Rise>}
    <Rise className="week" role="group" aria-label="أيام هذا الأسبوع">
      <i className="knot" data-k="week" />
      {days.map(d => <button key={d.key} type="button" disabled={!d.open} data-mark={d.mark || ''} data-today={d.today ? 1 : 0} onClick={() => stamp(d.key, d.mark ? null : 'ok')} data-own
        className="day" aria-pressed={d.mark === 'ok'} aria-label={`${dateText(+new Date(d.key + 'T12:00'))}، ${d.mark === 'ok' ? 'ملتزم' : d.mark === 'slip' ? 'زلّة' : d.open ? 'بدون ختم' : 'مقفل'}`}>
        <span aria-hidden="true">{LETTERS[d.i]}</span><i className="bead" data-today={d.today ? 1 : 0}><Icon n="check" /></i>{hit && hit.k === d.key && d.mark === 'ok' && <Spark key={hit.n} />}
      </button>)}
    </Rise>
    {on && <Rise className="act">
      <p className="sr-only" role="status">{today.mark === 'ok' ? 'ختمت اليوم' : today.mark === 'slip' ? 'سجّلنا الزلّة. يوم واحد ما يمسح اللي سويته.' : ''}</p>
      <div className="fold" data-open={today.mark === 'slip' ? 1 : 0}><div><p className="kind">ما عليك، يوم واحد ما يمسح اللي سويته. {kept(s.marks) > 0 && <>مجموعك {daysWord(kept(s.marks))}، و</>}مبلغك محفوظ. كمّل من بكرة.</p></div></div>
      {lim && today.mark !== 'slip' && <p className="limit">{lim.done ? 'خلصت خطتك التدريجية. من اليوم بدون.' : lim.last ? 'آخر يوم في خطتك، واليوم بدون.' : <>حدّك اليوم <b>{lim.value}<Sar /></b></>}</p>}
      <div className="act-row">
        {today.mark === 'ok' ? <p className="done enter"><Icon n="check" />ختمت اليوم. نشوفك بكرة.</p>
          : today.mark === 'slip' ? null
          : <button type="button" className="primary press" onClick={() => stamp(today.key, 'ok')} data-own>التزمت اليوم<Icon n="check" /></button>}
        {today.mark === 'slip' ? <button type="button" className="second press enter" onClick={() => mark(today.key, null)}>تراجع</button>
          : <button type="button" className="quiet press" onClick={() => mark(today.key, 'slip')}>زلّيت اليوم</button>}
      </div>
    </Rise>}
    <Rise><button type="button" className="quiet press edit" onClick={() => open('start')} data-own>عدّل خطتي</button></Rise>
    <i className="knot out" data-k="go" data-n="planOut" data-rest="0" />
  </section>;
}

/* ---------- rules ---------- */
export function Rules({ habit }) {
  return <section className="rules" id="rules" aria-labelledby="rulesTitle">
    <Rise as="h2" id="rulesTitle">3 قواعد ذهبية لأول أسبوعين<i className="knot side phone-only" data-k="go" data-n="rules" /></Rise>
    <ol>{rules(habit).map(([t, x], i) => <Rise as="li" key={i}><i className="knot" data-k="go" data-n={'r' + i} /><span className="no" aria-hidden="true">0{i + 1}</span><Scene n={(habit === 'soda' ? ['near', 'swap', 'tell'] : ['away', 'ease', 'tell'])[i]} /><div><h3>{t}</h3><p>{x}</p></div></Rise>)}</ol>
  </section>;
}

/* ---------- recovery path ---------- */
export function Path({ habit, plan, now }) {
  const list = stagesFor(habit), at = stageNow(habit, plan, now), soon = plan && now < quitAt(plan);
  return <section className="path" id="path" aria-labelledby="pathTitle">
    <div className="path-head">
      <Rise as="h2" id="pathTitle">وش يصير في جسمك بعد ما توقف؟<i className="knot side" data-k="go" data-n="path" /></Rise>
      {soon && <Rise as="p" className="note">مسارك يبدأ {dateText(quitAt(plan))}{plan.method === 'gradual' ? '، بعد آخر يوم في خطتك.' : '.'}</Rise>}
      {habit !== 'cig' && <Rise as="p" className="note">المراحل مبنية على ترك السجائر، وممكن تختلف معك.</Rise>}
    </div>
    <ol className="stairs">{list.map((x, i) => <li key={x.id} style={{ '--i': i }} data-passed={i <= at ? 1 : 0} aria-current={i === at ? 'step' : undefined}>
      <i className="knot halt" data-k="stage" data-last={i === list.length - 1 ? 1 : undefined} />
      <Rise><h3>{STAGE[x.id][0]}{i === at && <em>أنت هنا</em>}</h3><p>{STAGE[x.id][1]}</p><StageArt id={x.id} /></Rise>
    </li>)}</ol>
  </section>;
}

/* ---------- questions ---------- */
export function Faq() {
  const [at, set] = useState(-1);
  return <section className="faq" id="faq" aria-labelledby="faqTitle">
    <Rise className="faq-head"><h2 id="faqTitle">أسئلة تجي على بالك<i className="knot side phone-only" data-k="go" data-n="faq" /></h2><AskArt open={at >= 0} /></Rise>
    <div className="faq-list">
      <i className="knot wide-only" data-k="go" data-n="faqTop" />
      {FAQ.map(([q, a], i) => <Rise key={i} className="qa" data-open={at === i ? 1 : 0}>
        <h3><button type="button" aria-expanded={at === i} aria-controls={'a' + i} id={'q' + i} onClick={() => set(at === i ? -1 : i)}><span>{q}</span><Icon n="down" /></button></h3>
        <div className="fold" id={'a' + i} role="region" aria-labelledby={'q' + i}><div><p>{a}</p></div></div>
      </Rise>)}
      <i className="knot out wide-only" data-k="go" data-n="faqOut" data-rest="0" />
    </div>
  </section>;
}

export function Foot() {
  return <footer className="foot">
    <i className="knot" data-k="go" data-n="end" />
    <Rise as="p" className="promise">بياناتك محفوظة في جهازك، وما ننقلها إلا لو سجلت دخول عشان تحفظها في حسابك</Rise>
    <Rise as="p">أداة دعم سلوكي مبنية على معلومات منظمة الصحة العالمية وهيئة الصحة البريطانية، ولا تغني عن الطبيب أو عيادة الإقلاع عن التدخين</Rise>
    <Rise as="p" className="by"><span>تصميم: عبدالله الخنبشي</span><i aria-hidden="true"> | </i><span>فكرة وإشراف: عبدالإله جبريل</span></Rise>
    <Land />
  </footer>;
}
