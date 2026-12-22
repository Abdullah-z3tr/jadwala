import { useEffect, useRef, useState } from 'react';
import { Choice, Icon, IconButton, Sheet, Step, calm, cx, useLoop } from './ui.jsx';
import { HABIT, REASON, dateText, timeText } from './text.js';
import { DAY, HABITS, REASONS, dayKey } from './logic.js';
import { clamp, mix, smooth } from './thread.js';
import { Art, burst } from './sketch.jsx';
import { thumb } from './stage.jsx';

const WHY = { health: 'heart', money: 'coin', family: 'home', fitness: 'shoe', freedom: 'birds' };
const line = P => 'M' + P.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

/* ---------- the cut-down curve, drawn with the same thread ---------- */
const COUNT = 60, shape = { now: f => f < .05 ? 1 - f / .05 : 0, steady: f => 1 - f, strong: f => f <= .25 ? 1 - 2 * f : .5 * (1 - (f - .25) / .75) };
function Cut({ kind }) {
  const path = useRef(null), dot = useRef(null), cur = useRef(null), t = useRef(0), at = v => [288 - v[0] * 276, 106 - v[1] * 88];
  if (!cur.current) cur.current = Array.from({ length: COUNT + 1 }, (_, i) => shape[kind](i / COUNT));
  useEffect(() => { t.current = 0; }, [kind]);
  useLoop((_, dt) => {
    const c = cur.current, k = calm() ? 1 : 1 - Math.exp(-dt * 8);
    for (let i = 0; i <= COUNT; i++) c[i] += (shape[kind](i / COUNT) - c[i]) * k;
    path.current.setAttribute('d', line(c.map((v, i) => at([i / COUNT, v]))));
    t.current += dt; const T = t.current % 5.2, f = calm() ? 1 : smooth((T - .5) / 2.9), i = Math.min(COUNT - 1, Math.floor(f * COUNT)), [x, y] = at([f, mix(c[i], c[i + 1], f * COUNT - i)]);
    dot.current.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); dot.current.style.opacity = calm() ? 1 : Math.min(smooth(T / .35), 1 - smooth((T - 4.6) / .5));
  });
  return <figure className="cut" aria-hidden="true"><svg viewBox="0 0 300 120"><path className="base" d="M288 106H12" /><path ref={path} /><path className="goal-flag" d="M12 104V76M12 77c5-3 9 3 15 0v10c-6 3-10-3-15 0" /><g ref={dot}><circle r="6.500" className="ball" /></g></svg>
    <figcaption><span>البداية</span><span>{kind === 'now' ? 'بعدها' : 'آخر يوم'}</span></figcaption></figure>;
}

/* ---------- start or edit the plan ---------- */
const near = t => Math.round(t / 9e5) * 9e5;
export function StartWindow({ s, patch, finish, close, closing }) {
  const [old] = useState(s.plan), [step, go] = useState(0), [back, setBack] = useState(false), [err, setErr] = useState(''), [swap, setSwap] = useState(false);
  const [p, set] = useState(() => ({ method: old ? old.method : 'now', days: old ? old.days : 14, pace: old ? old.pace : 'steady', reasons: old ? old.reasons : [], when: old ? 'keep' : 'now', at: near(Date.now()), fill: true }));
  const cur = useRef(p), put = o => { setErr(''); cur.current = { ...cur.current, ...o }; set(cur.current); }, head = useRef(null), first = useRef(true), [made, setMade] = useState(null);
  useEffect(() => { if (first.current) { first.current = false; return; } if (head.current) head.current.focus({ preventScroll: true }); }, [step]);
  const turn = n => { setBack(n < step); setErr(''); go(n); };
  const now = Date.now(), early = p.when === 'pick' && dayKey(p.at) < dayKey(now);
  const next = () => {
    if (step === 1 && !p.reasons.length) return setErr('اختر سبب واحد على الأقل.');
    if (step < 2) return turn(step + 1);
    const start = p.when === 'keep' ? old.start : p.when === 'now' ? Date.now() : p.at;
    finish({ method: p.method, days: p.days, pace: p.pace, reasons: p.reasons, start }, early && p.fill); setMade(start); turn(3);
  };
  const reason = id => { const r = cur.current.reasons; if (r.includes(id)) return put({ reasons: r.filter(x => x !== id) }); if (r.length === 3) return setErr('ثلاثة تكفي. شيل واحد لو تبي تبدّل.'); put({ reasons: REASONS.filter(x => x === id || r.includes(x)) }); };
  const move = ms => put({ at: clamp(cur.current.at + ms, near(now) - 365 * DAY, near(now) + 60 * DAY) });
  const H = p => <h2 ref={head} tabIndex="-1" data-focus {...p} />;
  const done = () => close(() => 'plan');
  return <Sheet label={old ? 'عدّل خطتي' : 'ابدأ خطتي'} full className="start" closing={closing} onClose={step === 3 ? done : () => close()}>
    <div className="sheet-top">
      {step > 0 && step < 3 ? <IconButton n="back" label="السؤال اللي قبله" onClick={() => turn(step - 1)} /> : <span className="icon" />}
      <div className="walk" role="img" aria-label={`الخطوة ${step + 1} من 4`}><i style={{ '--p': step / 3 }} /></div>
      <IconButton n="close" label="إغلاق" onClick={step === 3 ? done : () => close()} />
    </div>
    <div key={step} className={cx('sheet-body', back ? 'from-right' : 'from-left')}>
      {step === 0 && <>
        {H({ children: `كيف تبي تترك ${HABIT[s.habit].the}؟` })}
        <p className="aside">{swap ? 'اختر عادتك، وكم تصرف عليها في اليوم.' : 'عادتك أو مصروفك غير؟'}{!swap && <button type="button" className="link press" onClick={() => setSwap(true)}>غيّرهم</button>}</p>
        {swap && <div className="swap-box enter">
          <Choice className="habits" label="العادة" items={HABITS.map(id => ({ id, label: HABIT[id].name, art: <img src={thumb(id)} alt="" className="habit-pic" /> }))} value={s.habit} onPick={habit => patch({ habit })} />
          <div className="stepper"><span>المصروف اليومي</span><div><Step n="minus" label="أقل" onStep={() => patch(o => ({ daily: Math.max(5, o.daily - 1) }))} /><output aria-live="polite">{s.daily}<Sar /></output><Step n="plus" label="أكثر" onStep={() => patch(o => ({ daily: Math.min(100, o.daily + 1) }))} /></div></div>
        </div>}
        <Choice className="two" label="طريقة الترك" items={[{ id: 'now', label: 'مرة وحدة', hint: 'توقف من وقت البداية' }, { id: 'gradual', label: 'بالتدريج', hint: 'تنزل كل يوم شوي' }]} value={p.method} onPick={method => put({ method })} />
        <div className="fold" data-open={p.method === 'gradual' ? 1 : 0} inert={p.method !== 'gradual'}><div>
          <div className="ask"><p id="qDays">على كم يوم؟</p>
          <Choice className="slim" labelledBy="qDays" items={[{ id: 14, label: '14 يوم' }, { id: 30, label: '30 يوم' }]} value={p.days} onPick={days => put({ days })} /></div>
          <div className="ask"><p id="qPace">وبأي سرعة؟</p>
          <Choice className="slim" labelledBy="qPace" items={[{ id: 'steady', label: 'ثابت وهادي' }, { id: 'strong', label: 'بداية قوية' }]} value={p.pace} onPick={pace => put({ pace })} /></div>
        </div></div>
        <Cut kind={p.method === 'now' ? 'now' : p.pace} />
      </>}
      {step === 1 && <>
        {H({ children: 'عشان وش تبي تترك؟' })}
        <p className="aside">اختر من سبب إلى ثلاثة. نذكّرك فيها وقت الرغبة.</p>
        <div className="reasons" role="group" aria-label="أسبابك">{REASONS.map(id => <button key={id} type="button" className="pick press" aria-pressed={p.reasons.includes(id)} onClick={() => reason(id)}><span><Art n={WHY[id]} className="draw" />{REASON[id]}</span><Icon n="check" /></button>)}</div>
      </>}
      {step === 2 && <>
        {H({ children: 'متى تبدأ؟' })}
        {old && <p className="aside">لو غيّرت البداية، العدّاد والمبلغ ينحسبون من الوقت الجديد.</p>}
        <Choice className="one" label="وقت البداية" items={[...(old ? [{ id: 'keep', label: 'نفس بدايتي' }] : []), { id: 'now', label: 'الحين' }, { id: 'pick', label: 'وقت ثاني' }]} value={p.when} onPick={when => put({ when })} />
        <div className="fold" data-open={p.when === 'pick' ? 1 : 0} inert={p.when !== 'pick'}><div>
          <div className="stepper"><span>اليوم</span><div><Step n="minus" label="اليوم اللي قبله" onStep={() => move(-DAY)} /><output aria-live="polite">{dateText(p.at)}</output><Step n="plus" label="اليوم اللي بعده" onStep={() => move(DAY)} /></div></div>
          <div className="stepper"><span>الساعة</span><div><Step n="minus" label="قبل بربع ساعة" onStep={() => move(-9e5)} /><output aria-live="polite">{timeText(p.at)}</output><Step n="plus" label="بعد بربع ساعة" onStep={() => move(9e5)} /></div></div>
          {early && <button type="button" role="checkbox" aria-checked={p.fill} className="tick press enter" onClick={() => put({ fill: !p.fill })}><i><Icon n="check" /></i>التزمت كل الأيام من وقتها</button>}
        </div></div>
      </>}
      {step === 3 && <div className="hello">
        <Breath won={false} />
        {H({ children: old ? 'حفظنا التعديل' : made > now + 6e4 ? 'خطتك جاهزة' : 'بدأت خطتك' })}
        <p>{made > now + 6e4 ? `موعدنا ${dateText(made)}، الساعة ${timeText(made)}. لين وقتها خذ راحتك.` : 'آخر كل يوم اضغط «التزمت اليوم». ولو جاتك رغبة، زرها قدامك تحت.'}</p>
      </div>}
    </div>
    <div className="sheet-foot"><p className="err" role="alert">{err}</p><button type="button" className="primary press" onClick={step === 3 ? done : next}>{step === 3 ? 'ودّني للوحة' : step === 2 ? (old ? 'احفظ خطتي' : 'ابدأ خطتي') : 'التالي'}</button></div>
  </Sheet>;
}

/* ---------- craving window ---------- */
function Breath({ won }) {
  const path = useRef(null), dot = useRef(null), rays = useRef(null), st = useRef({ a: 12, won: 0, end: 0 });
  useLoop((t, dt) => {
    const q = st.current, W = 320, y0 = 74, still = calm(), T = t % 10, goal = won ? 0 : still ? 10 : 5 + 17 * (T < 4 ? smooth(T / 4) : 1 - smooth((T - 4) / 6));
    q.a += (goal - q.a) * (1 - Math.exp(-dt * (won ? 9 : 3))); if (won) q.won = Math.min(1, q.won + dt / 1.05);
    const yAt = x => y0 + q.a * Math.sin(x / 46 - (still ? 0 : t * .9)), P = [], r = 27, e = smooth(q.won);
    for (let x = W + 400; x >= W / 2; x -= 6) P.push([x, yAt(x)]);
    let bx = W / 2, by = yAt(W / 2);
    if (won && !still) { for (let i = 0; i <= 48; i++) { const a = i / 48 * e * Math.PI * 2; P.push([W / 2 - r * Math.sin(a), by - r + r * Math.cos(a)]); } const a = e * Math.PI * 2; bx = W / 2 - r * Math.sin(a); by = by - r + r * Math.cos(a); if (e < 1) P.push(null); P.push([W / 2, yAt(W / 2)]); }
    for (let x = W / 2 - 6; x >= -400; x -= 6) P.push([x, yAt(x)]);
    const cut = P.indexOf(null); path.current.setAttribute('d', cut < 0 ? line(P) : line(P.slice(0, cut)) + line(P.slice(cut + 1)));
    dot.current.setAttribute('transform', `translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
    if (won && q.won === 1) q.end += dt; burst(rays.current, W / 2, yAt(W / 2) - r, still || !won || q.won < 1 ? 9 : q.end, 36, 12);
  });
  return <svg className="breath" viewBox="0 0 320 110" aria-hidden="true"><path ref={path} /><path ref={rays} className="green-line" /><g ref={dot}><circle r="15" className="halo" /><circle r="8" className="ball" /></g></svg>;
}
