import { useEffect, useRef, useState } from 'react';
import { Choice, Icon, IconButton, Rise, Sar, Sheet, Step, calm, cx, useLoop } from './ui.jsx';
import { HABIT, REASON, SWAP, TRIGGER, andList, dateText, timeText } from './text.js';
import { DAY, HABITS, REASONS, TRIGGERS, clean, dayKey, looksLikeOurs, real } from './logic.js';
import { clamp, mix, smooth } from './thread.js';
import { digits, why } from './cloud.js';
import { burst } from './explain-art.jsx';
import { Art, HabitArt } from './sketch.jsx';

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
          <Choice className="habits" label="العادة" items={HABITS.map((id, i) => ({ id, label: HABIT[id].name, art: <HabitArt i={i} /> }))} value={s.habit} onPick={habit => patch({ habit })} />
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
export function CravingWindow({ plan, win, close, closing }) {
  const [why, setWhy] = useState(null), [n, setN] = useState(0), [won, setWon] = useState(false), head = useRef(null), first = useRef(true), list = why && SWAP[why][plan.habit];
  useEffect(() => { if (first.current) { first.current = false; return; } if (head.current) head.current.focus({ preventScroll: true }); }, [why, won]);
  const timer = useRef(0); useEffect(() => () => clearTimeout(timer.current), []);
  const beat = () => { if (timer.current) return; timer.current = setTimeout(() => close(), calm() ? 1300 : 1900); setWon(true); win(); };
  return <Sheet label="جاتني رغبة الحين" className="crave" closing={closing} onClose={() => close()}>
    <div className="sheet-top">{why && !won ? <IconButton n="back" label="غيّر السبب" onClick={() => setWhy(null)} /> : <span className="icon" />}<span /><IconButton n="close" label="إغلاق" onClick={() => close()} /></div>
    <p className="why">تذكّر: عشان {andList(plan.reasons.map(r => REASON[r]))}</p>
    <Breath won={won} />
    <div className="crave-body">
      {won ? <div key="won" className="enter" role="status"><h2 ref={head} tabIndex="-1">عدّت الرغبة</h2><p className="aside">كفو عليك. حسبناها لك.</p></div>
        : !why ? <div key="ask" className="enter"><h2 ref={head} tabIndex="-1" data-focus>وش سبب الرغبة الحين؟</h2>
          <div className="reasons">{TRIGGERS.map(id => <button key={id} type="button" className="pick press" onClick={() => { setN(0); setWhy(id); }}><span><Art n={id} className="draw" />{TRIGGER[id]}</span></button>)}</div></div>
        : <div key="do" className="enter"><h2 ref={head} tabIndex="-1" className="sr-only">جرّب هذا الحين</h2>
          <Art key={'a' + n} n={list[n][1]} className="draw do-art" />
          <p key={n} className="do swap" aria-live="polite">{list[n][0]}</p>
          <div className="stack"><button type="button" className="primary press" data-own onClick={beat}>كفاية، عدّت الرغبة</button>
            <button type="button" className="quiet press" onClick={() => setN((n + 1) % list.length)}>ما يناسبني الحين، وريني غيره</button></div></div>}
    </div>
  </Sheet>;
}

/* ---------- settings ---------- */
const Row = ({ title, hint, children }) => <div className="row"><div><h3>{title}</h3>{hint && <p>{hint}</p>}</div>{children}</div>;
const Switch = ({ on, label, onClick }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch press" onClick={onClick}><i /></button>;

/* ---------- the optional account ---------- */
const STATE = { ok: 'خطتك محفوظة في حسابك.', busy: 'نحفظ خطتك...', wait: 'ما فيه اتصال. نحفظها أول ما يرجع النت.', ask: 'في حسابك خطة ثانية. اختر وحدة منهم.' };
const brief = d => d.plan ? `${d.plan.method === 'now' ? 'ترك مرة وحدة' : 'ترك تدريجي'}، بدت ${dateText(d.plan.start)}، وأيام الالتزام ${Object.values(d.marks).filter(m => m === 'ok').length}` : 'بدون خطة';
function Login({ cloud, done, back }) {
  const [step, setStep] = useState('mail'), [mail, setMail] = useState(''), [code, setCode] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState(false), [left, setLeft] = useState(0), box = useRef(null);
  useEffect(() => { box.current.focus({ preventScroll: true }); }, [step]);
  useEffect(() => { if (!left) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  const run = async f => { if (busy) return; setBusy(true); setBad(''); try { await f(); } catch (e) { setBad(why(e)); setTimeout(() => box.current && box.current.focus({ preventScroll: true }), 0); } setBusy(false); };
  const send = () => run(async () => { await cloud.send(mail.trim()); setStep('code'); setLeft(60); });
  const submit = e => { e.preventDefault(); if (step === 'mail') return /^\S+@\S+\.\S+$/.test(mail.trim()) ? send() : setBad('اكتب إيميلك كامل، مثل name@example.com'); if (code.length < 6) return setBad('اكتب الرمز كامل.'); run(async () => { await cloud.verify(mail.trim(), code); done(); }); };
  return <form className="login" onSubmit={submit} noValidate>
    {step === 'mail' ? <><label htmlFor="mail">إيميلك</label>
      <input key="mail" ref={box} id="mail" type="email" dir="ltr" autoComplete="email" inputMode="email" maxLength="200" value={mail} aria-invalid={!!bad} aria-describedby="loginbad loginhint" onChange={e => { setMail(e.target.value); setBad(''); }} />
      <p className="bad" id="loginbad" role="alert">{bad}</p>
      <p id="loginhint">نرسل لك رسالة تدخل منها، بدون كلمة سر. نحفظ إيميلك وخطتك وأيامك بس، وتقدر تحذفها متى ما تبي.</p></>
    : <><label htmlFor="code">الرمز اللي وصلك على <bdi>{mail.trim()}</bdi></label>
      <input key="code" ref={box} id="code" className="code" type="text" dir="ltr" autoComplete="one-time-code" inputMode="numeric" value={code} aria-invalid={!!bad} aria-describedby="loginbad loginhint" onChange={e => { setCode(digits(e.target.value).slice(0, 10)); setBad(''); }} />
      <p className="bad" id="loginbad" role="alert">{bad}</p>
      <p id="loginhint">لو الرسالة فيها رابط، افتحه من نفس المتصفح وبتدخل على طول. ما وصلتك؟ شف البريد غير المرغوب فيه. <button type="button" className="textlink" disabled={left > 0 || busy} onClick={send}>{left > 0 ? `أرسل رسالة جديدة بعد ${left} ثانية` : 'أرسل رسالة جديدة'}</button></p></>}
    <div className="stack"><button type="submit" className="primary press" aria-disabled={busy}>{busy ? 'لحظة...' : step === 'mail' ? 'أرسل لي الرسالة' : 'دخول'}</button>
      <button type="button" className="quiet press" onClick={step === 'mail' ? back : () => { setStep('mail'); setBad(''); setCode(''); }}>{step === 'mail' ? 'رجوع' : 'غيّر الإيميل'}</button></div>
  </form>;
}
const TITLE = { login: 'حسابك', account: 'حسابك', pick: 'أي خطة نخلي؟' };

export function SettingsWindow({ s, patch, cloud, toggleDemo, replace, reset, close, closing }) {
  const [ask, setAsk] = useState(null), [msg, setMsg] = useState(''), file = useRef(null);
  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(real(s), null, 2)], { type: 'application/json' })), a = document.createElement('a');
    a.href = url; a.download = `جدولة-${dayKey(Date.now())}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); setMsg('نزّلنا لك الملف. احتفظ فيه.');
  };
  const load = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; let x = null;
    try { if (f.size < 2e6) x = JSON.parse(await f.text()); } catch {}
    if (!looksLikeOurs(x)) return setMsg('هذا مو ملف جدولة. اختر الملف اللي صدّرته من هنا.');
    const data = { ...clean(x), theme: s.theme, sound: s.sound, backup: null };
    if (real(s).plan) setAsk({ kind: 'load', data }); else { replace(data); setMsg('رجّعنا بياناتك.'); }
  };
  return <Sheet label="الإعدادات" className="settings" closing={closing} onClose={gone => ask && !gone ? setAsk(null) : close()}>
    <div className="sheet-top"><h2 tabIndex="-1" data-focus>{ask ? TITLE[ask.kind] || 'متأكد؟' : 'الإعدادات'}</h2><IconButton n="close" label="إغلاق" onClick={() => close()} /></div>
    <div className="layers">{ask && ask.kind === 'login' ? <div className="confirm enter"><Login cloud={cloud} back={() => setAsk(null)} done={() => { setAsk(null); setMsg('دخلت حسابك.'); }} /></div>
    : ask && ask.kind === 'account' ? <div className="confirm enter"><p><bdi>{cloud.email}</bdi></p><p>{STATE[cloud.state]}</p>
      <div className="stack"><button type="button" className="second press" onClick={() => { cloud.leave(); setAsk(null); setMsg('طلعت من حسابك. خطتك باقية في هذا الجهاز.'); }}>تسجيل الخروج</button>
        <button type="button" className="quiet press" onClick={() => setAsk({ kind: 'erase' })}>حذف حسابي</button>
        <button type="button" className="quiet press" onClick={() => setAsk(null)}>رجوع</button></div></div>
    : ask && ask.kind === 'erase' ? <div className="confirm enter"><p>بنحذف إيميلك وخطتك من قاعدة البيانات، وما تقدر ترجعها. والنسخة اللي في هذا الجهاز تبقى.</p>
      <div className="stack"><button type="button" className="second press" onClick={async () => { try { await cloud.erase(); setMsg('حذفنا حسابك.'); } catch (e) { setMsg(why(e)); } setAsk(null); }}>إيه، احذف حسابي</button>
        <button type="button" className="quiet press" onClick={() => setAsk(null)}>لا، خله</button></div></div>
    : ask && ask.kind === 'pick' && cloud.other ? <div className="confirm enter"><p>الخطة اللي ما تختارها تنمسح.</p>
      <div className="stack">{[[true, 'خطة هذا الجهاز', real(s)], [false, 'خطة حسابك', cloud.other]].map(([mine, name, d]) => <button key={name} type="button" className="second press acc-plan" onClick={async () => { const e = await cloud.choose(mine); setAsk(null); setMsg(e || 'تم. خطتك محفوظة في حسابك.'); }}><b>{name}</b><span>{brief(d)}</span></button>)}
        <button type="button" className="quiet press" onClick={() => setAsk(null)}>أقرر بعدين</button></div></div>
    : ask && (ask.kind === 'load' || ask.kind === 'reset') && <div className="confirm enter">
      <p>{ask.kind === 'load' ? 'بيانات الملف بتاخذ مكان بياناتك الحالية. وما تقدر ترجعها بعدين.' : cloud.email ? 'بنمسح خطتك وأيامك ورغباتك من هذا الجهاز ومن حسابك. وما تقدر ترجعها بعدين.' : 'بنمسح خطتك وأيامك ورغباتك من هذا الجهاز. وما تقدر ترجعها بعدين.'}</p>
      <div className="stack"><button type="button" className="second press" onClick={() => { if (ask.kind === 'load') { replace(ask.data); setAsk(null); setMsg('رجّعنا بياناتك.'); } else reset(); }}>{ask.kind === 'load' ? 'إيه، بدّلها' : 'إيه، امسحها'}</button>
        <button type="button" className="quiet press" onClick={() => setAsk(null)}>لا، خلها</button></div>
    </div>}
    <div className="rows" inert={!!ask} data-off={ask ? 1 : 0}>
      <Row title="المظهر"><Choice className="seg" label="المظهر" items={[{ id: 'dark', label: 'داكن', art: <Art n="moon" /> }, { id: 'light', label: 'فاتح', art: <Art n="sun" /> }]} value={s.theme} onPick={theme => patch({ theme })} /></Row>
      <Row title="الأصوات"><Switch on={s.sound} label="الأصوات" onClick={() => patch({ sound: !s.sound })} /></Row>
      <Row title="وضع التجربة" hint="10 أيام وهمية تشوف فيها اللوحة. بياناتك ترجع لما تطفيه."><Switch on={!!s.backup} label="وضع التجربة" onClick={toggleDemo} /></Row>
      <Row title="حسابك" hint={cloud.email ? STATE[cloud.state] : 'اختياري. يحفظ خطتك وتلقاها في أي جهاز.'}><button type="button" className="second press acc-btn" onClick={() => { setMsg(''); setAsk({ kind: !cloud.email ? 'login' : cloud.state === 'ask' ? 'pick' : 'account' }); }}>{!cloud.email ? 'تسجيل الدخول' : cloud.state === 'ask' ? 'اختر' : 'إدارة'}</button></Row>
      <Row title="بياناتك" hint="احفظ نسخة، أو انقلها لجهاز ثاني."><div className="duo"><button type="button" className="second press" onClick={save}>تصدير</button><button type="button" className="second press" onClick={() => file.current.click()}>استيراد</button><input ref={file} type="file" accept=".json,application/json" hidden onChange={load} /></div></Row>
      <p className="msg" role="status">{msg}</p>
      <button type="button" className="quiet press wipe" onClick={() => { setMsg(''); setAsk({ kind: 'reset' }); }}>تصفير والبدء من جديد</button>
    </div></div>
  </Sheet>;
}
