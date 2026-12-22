/* One window with two sides: who I am (name, person, numbers, account), and the settings of the site */
import { useEffect, useRef, useState } from 'react';
import { Choice, IconButton, Num, Sar, Sheet } from './ui.jsx';
import { dateText, hail } from './text.js';
import { clean, dayKey, device, kept, looksLikeOurs, real, reminder, saved } from './logic.js';
import { digits, why } from './cloud.js';
import { Art } from './sketch.jsx';
import { Face, People, gesture } from './me.jsx';
import { CARD_W, CARD_H, drawCard } from './card.js';

const Row = ({ title, hint, children }) => <div className="row"><div><h3>{title}</h3>{hint && <p>{hint}</p>}</div>{children}</div>;
const Switch = ({ on, label, onClick }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch press" onClick={onClick}><i /></button>;
const give = (name, type, text) => { const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); };

/* ---------- the optional account ---------- */
const STATE = { ok: 'خطتك محفوظة في حسابك.', busy: 'نحفظ خطتك...', wait: 'ما فيه اتصال. نحفظها أول ما يرجع النت.', ask: 'في حسابك خطة ثانية. اختر وحدة منهم.' };
const brief = d => d.plan ? `${d.plan.method === 'now' ? 'ترك مرة وحدة' : 'ترك تدريجي'}، بدت ${dateText(d.plan.start)}، وأيام الالتزام ${kept(d.marks)}` : 'بدون خطة';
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

/* the picture to share, drawn from the numbers at this moment */
const FILE = 'jadwala.png', blob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
function Card({ s, now, back, say }) {
  const cv = useRef(null), n = kept(s.marks), can = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], FILE, { type: 'image/png' })] });
  useEffect(() => { const font = getComputedStyle(document.body).fontFamily, sar = [...document.querySelectorAll('#sar path')].map(p => p.getAttribute('d')).join(''); document.fonts.ready.then(() => cv.current && drawCard(cv.current, { days: n, unit: some(n, 'يوم التزام', 'أيام التزام'), money: saved(s.plan, now), font, sar })); }, []);
  const save = async () => { const url = URL.createObjectURL(await blob(cv.current)), a = document.createElement('a'); a.href = url; a.download = FILE; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); say('نزّلنا لك الصورة.'); };
  const share = async () => { try { await navigator.share({ files: [new File([await blob(cv.current)], FILE, { type: 'image/png' })] }); back(); } catch (e) { if (e.name !== 'AbortError') save(); } };
  return <div className="confirm enter card-out"><canvas ref={cv} width={CARD_W} height={CARD_H} role="img" aria-label="صورة فيها أيام التزامك والمبلغ اللي وفّرته" />
    <p>ما فيها اسمك ولا نوع العادة.</p>
    <div className="stack">{can && <button type="button" className="primary press" onClick={share}>شاركها</button>}<button type="button" className={can ? 'second press' : 'primary press'} onClick={save}>نزّلها</button><No onClick={back}>رجوع</No></div></div>;
}
const WHEN = [['stress', 'توتر'], ['meal', 'بعد القهوة أو الأكل'], ['bored', 'ملل'], ['friends', 'جلسة شباب']];
/* when the cravings come: four flat bars, the longest on top */
function When({ why }) {
  const top = Math.max(...WHEN.map(([k]) => why[k] || 0)); if (!top) return null;
  return <div className="when"><h3>متى تجيك الرغبة</h3><ul>{WHEN.map(([k, t]) => [k, t, why[k] || 0]).sort((a, b) => b[2] - a[2]).map(([k, t, n]) => <li key={k}><span>{t}</span><i aria-hidden="true"><b style={{ '--s': n / top }} /></i><em>{n}</em></li>)}</ul></div>;
}

const TITLE = { card: 'صورة تشاركها', login: 'حسابك', account: 'حسابك', pick: 'أي خطة نخلي؟' }, SIDES = [['me', 'أنت'], ['set', 'الإعدادات']], HOURS = Array.from({ length: 19 }, (_, i) => i + 5), clock = h => `${h % 12 || 12}:00 ${h < 12 ? 'صباحاً' : 'مساءً'}`;
const Yes = p => <button type="button" className="second press" {...p} />, No = p => <button type="button" className="quiet press" {...p} />;
const some = (n, one, few) => n >= 3 && n <= 10 ? few : one;
/* the question that covers the window: sign in, manage the account, pick a plan, or "are you sure" */
function Ask({ ask, setAsk, setMsg, s, now, cloud, replace, reset }) {
  const back = () => setAsk(null), say = t => { back(); setMsg(t); };
  if (ask.kind === 'card') return <Card s={s} now={now} back={back} say={say} />;
  if (ask.kind === 'login') return <div className="confirm enter"><Login cloud={cloud} back={back} done={() => say('دخلت حسابك.')} /></div>;
  if (ask.kind === 'account') return <div className="confirm enter"><p><bdi>{cloud.email}</bdi></p><p>{STATE[cloud.state]}</p>
    <div className="stack"><Yes onClick={() => { cloud.leave(); say('طلعت من حسابك. خطتك باقية في هذا الجهاز.'); }}>تسجيل الخروج</Yes><No onClick={() => setAsk({ kind: 'erase' })}>حذف حسابي</No><No onClick={back}>رجوع</No></div></div>;
  if (ask.kind === 'erase') return <div className="confirm enter"><p>بنحذف إيميلك وخطتك من قاعدة البيانات، وما تقدر ترجعها. والنسخة اللي في هذا الجهاز تبقى.</p>
    <div className="stack"><Yes onClick={async () => { try { await cloud.erase(); say('حذفنا حسابك.'); } catch (e) { say(why(e)); } }}>إيه، احذف حسابي</Yes><No onClick={back}>لا، خله</No></div></div>;
  if (ask.kind === 'pick') return cloud.other ? <div className="confirm enter"><p>الخطة اللي ما تختارها تنمسح.</p>
    <div className="stack">{[[true, 'خطة هذا الجهاز', real(s)], [false, 'خطة حسابك', cloud.other]].map(([mine, name, d]) => <button key={name} type="button" className="second press acc-plan" onClick={async () => say(await cloud.choose(mine) || 'تم. خطتك محفوظة في حسابك.')}><b>{name}</b><span>{brief(d)}</span></button>)}<No onClick={back}>أقرر بعدين</No></div></div> : null;
  const load = ask.kind === 'load';
  return <div className="confirm enter"><p>{load ? 'بيانات الملف بتاخذ مكان بياناتك الحالية. وما تقدر ترجعها بعدين.' : cloud.email ? 'بنمسح خطتك وأيامك ورغباتك من هذا الجهاز ومن حسابك. وما تقدر ترجعها بعدين.' : 'بنمسح خطتك وأيامك ورغباتك من هذا الجهاز. وما تقدر ترجعها بعدين.'}</p>
    <div className="stack"><Yes onClick={() => { if (load) { replace(ask.data); say('رجّعنا بياناتك.'); } else reset(); }}>{load ? 'إيه، بدّلها' : 'إيه، امسحها'}</Yes><No onClick={back}>لا، خلها</No></div></div>;
}

export function AccountWindow({ s, now, first, patch, cloud, toggleDemo, replace, reset, present, close, closing }) {
  const [side, setSide] = useState(first), [ask, setAsk] = useState(null), [msg, setMsg] = useState(''), [name, setName] = useState(s.name), [hour, setHour] = useState(21), file = useRef(null), tabs = useRef(null), me = side === 'me';
  const load = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; let x = null;
    try { if (f.size < 2e6) x = JSON.parse(await f.text()); } catch {}
    if (!looksLikeOurs(x)) return setMsg('هذا مو ملف جدولة. اختر الملف اللي صدّرته من هنا.');
    const data = { ...clean(x), ...device(s), backup: null };
    if (real(s).plan) setAsk({ kind: 'load', data }); else { replace(data); setMsg('رجّعنا بياناتك.'); }
  };
  const go = k => { setSide(k); setMsg(''); }, turn = e => { if (!/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); const k = me ? 'set' : 'me'; go(k); tabs.current.children[k === 'me' ? 0 : 1].focus(); };
  const write = e => { const v = e.target.value.replace(/\s+/g, ' ').replace(/^ /, '').slice(0, 24); setName(v); patch({ name: v.trim() }); };
  useEffect(() => { if (s.name !== name.trim()) setName(s.name); }, [s.name]);
  useEffect(() => { if (!ask) return; const d = document.querySelector('.settings'); d.scrollTop = 0; const i = d.querySelector('.sheet-in'); if (i) i.scrollTop = 0; }, [ask]);
  return <Sheet label={me ? 'أنت' : 'الإعدادات'} className="settings" closing={closing} onClose={gone => ask && !gone ? setAsk(null) : close()}>
    <div className="sheet-top">{ask ? <h2 tabIndex="-1">{TITLE[ask.kind] || 'متأكد؟'}</h2>
      : <div className="tabs" role="tablist" aria-label="حسابك والإعدادات" ref={tabs} onKeyDown={turn}>{SIDES.map(([k, t]) => <button key={k} type="button" role="tab" id={'tab-' + k} aria-controls={'side-' + k} aria-selected={k === side} tabIndex={k === side ? 0 : -1} data-focus={k === side ? '' : undefined} onClick={() => go(k)}>{t}</button>)}</div>}
      <IconButton n="close" label="إغلاق" onClick={() => close()} /></div>
    <div className="layers">
      {ask && <Ask {...{ ask, setAsk, setMsg, s, now, cloud, replace, reset }} />}
      <div className="rows" role="tabpanel" id="side-me" aria-labelledby="tab-me" inert={!!ask || !me} data-off={ask || !me ? 1 : 0}>
        <div className="who">
          <div className="who-words"><label htmlFor="myname">اسمك</label>
            <input id="myname" type="text" maxLength="24" autoComplete="given-name" enterKeyHint="done" placeholder="اكتب اسمك" value={name} onChange={write} onBlur={() => { setName(s.name); if (s.name) gesture('nod'); }} onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }} />
            <p className="who-line">{hail(s.name, now)}</p></div>
          <Face who={s.face} key="big" />
        </div>
        <People value={s.face} onPick={face => { patch({ face }); gesture('nod'); }} />
        {s.plan && <div className="mine">
          <div><b><Num value={kept(s.marks)} /></b><span>{some(kept(s.marks), 'يوم التزام', 'أيام التزام')}</span></div>
          <div><b><Num value={saved(s.plan, now)} /><Sar /></b><span>وفّرتها</span></div>
          <div><b><Num value={s.wins} /></b><span>{some(s.wins, 'رغبة عدّت', 'رغبات عدّت')}</span></div>
        </div>}
        <When why={s.why} />
        {s.plan && kept(s.marks) > 0 && <Row title="صورة تشاركها" hint="أيامك والمبلغ اللي وفّرته، بدون اسمك."><button type="button" className="second press acc-btn" onClick={() => { setMsg(''); setAsk({ kind: 'card' }); }}>شفها</button></Row>}
        <Row title="حفظ في حساب" hint={cloud.email ? STATE[cloud.state] : 'اختياري. يحفظ خطتك واسمك وشخصيتك، وتلقاها في أي جهاز.'}><button type="button" className="second press acc-btn" onClick={() => { setMsg(''); setAsk({ kind: !cloud.email ? 'login' : cloud.state === 'ask' ? 'pick' : 'account' }); }}>{!cloud.email ? 'تسجيل الدخول' : cloud.state === 'ask' ? 'اختر' : 'إدارة'}</button></Row>
        <p className="msg" role="status">{me && msg}</p>
      </div>
      <div className="rows" role="tabpanel" id="side-set" aria-labelledby="tab-set" inert={!!ask || me} data-off={ask || me ? 1 : 0}>
        <Row title="المظهر"><Choice className="seg" label="المظهر" items={[{ id: 'dark', label: 'داكن', art: <Art n="moon" /> }, { id: 'light', label: 'فاتح', art: <Art n="sun" /> }, { id: 'auto', label: 'مثل جهازك' }]} value={s.theme} onPick={theme => patch({ theme })} /></Row>
        <Row title="حجم الكلام"><Choice className="seg sizes" label="حجم الكلام" items={[{ id: 'm', label: 'عادي' }, { id: 'l', label: 'كبير' }, { id: 'xl', label: 'أكبر' }]} value={s.size} onPick={size => patch({ size })} /></Row>
        <Row title="الأصوات"><Switch on={s.sound} label="الأصوات" onClick={() => patch({ sound: !s.sound })} /></Row>
        <Row title="تذكير يومي" hint="ينضاف لتقويم جوالك، ويذكّرك تسجّل يومك."><div className="times"><select aria-label="وقت التذكير" value={hour} onChange={e => setHour(+e.target.value)}>{HOURS.map(h => <option key={h} value={h}>{clock(h)}</option>)}</select>
          <button type="button" className="second press acc-btn" onClick={() => { give('jadwala.ics', 'text/calendar;charset=utf-8', reminder(hour, Date.now(), location.origin + location.pathname)); setMsg('نزّلنا لك التذكير. افتح الملف وأضفه للتقويم.'); }}>أضفه</button></div></Row>
        <Row title="وضع العرض" hint="للشرح قدام الناس: الكلام يكبر، والأسهم تنقلك بين الأقسام."><button type="button" className="second press acc-btn" onClick={present}>ابدأ العرض</button></Row>
        <Row title="وضع التجربة" hint="10 أيام وهمية تشوف فيها اللوحة. بياناتك ترجع لما تطفيه."><Switch on={!!s.backup} label="وضع التجربة" onClick={toggleDemo} /></Row>
        <Row title="بياناتك" hint="احفظ نسخة، أو انقلها لجهاز ثاني."><div className="duo"><button type="button" className="second press" onClick={() => { give(`جدولة-${dayKey(Date.now())}.json`, 'application/json', JSON.stringify(real(s), null, 2)); setMsg('نزّلنا لك الملف. احتفظ فيه.'); }}>تصدير</button><button type="button" className="second press" onClick={() => file.current.click()}>استيراد</button><input ref={file} type="file" accept=".json,application/json" hidden onChange={load} /></div></Row>
        <p className="msg" role="status">{!me && msg}</p>
        <button type="button" className="quiet press wipe" onClick={() => { setMsg(''); setAsk({ kind: 'reset' }); }}>تصفير والبدء من جديد</button>
      </div>
    </div>
  </Sheet>;
}
