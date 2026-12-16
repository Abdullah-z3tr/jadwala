import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bar, Board, Calc, Faq, Foot, Hero, Path, Rules, goTo } from './sections.jsx';
import { CravingWindow, SettingsWindow, StartWindow } from './windows.jsx';
import { Explain } from './explain.jsx';
import { Words } from './words.jsx';
import { Strip } from './sketch.jsx';
import { calm } from './ui.jsx';
import { createThread } from './thread.js';
import { sound } from './sound.js';
import { useCloud } from './cloud.js';
import { DAY, KEY, addDays, clean, dayKey, daysBetween, demo, fresh, hasPath, makePlan, stageNow, undemo } from './logic.js';

const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } };

function App() {
  const [s, setS] = useState(read), [now, setNow] = useState(Date.now), [win, setWin] = useState(null), [closing, setClosing] = useState(false), [note, setNote] = useState('');
  const page = useRef(null), host = useRef(null), dot = useRef(null), thread = useRef(null), opener = useRef(null), after = useRef(null), live = useRef({}); Object.assign(live.current, { win, closing });
  const patch = useCallback(o => setS(v => ({ ...v, ...(typeof o === 'function' ? o(v) : o) })), []);
  const p = s.plan, habit = p && p.habit === s.habit ? p.habit : s.habit, on = !!p && now >= p.start, today = dayKey(now);

  /* save, and follow changes made in another tab */
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }, [s]);
  useEffect(() => { const f = e => { if (e.key === KEY && e.newValue) { const n = read(); setS(o => JSON.stringify(o) === JSON.stringify(n) ? o : n); } }; addEventListener('storage', f); return () => removeEventListener('storage', f); }, []);
  useEffect(() => { const f = () => setNow(Date.now()), id = setInterval(f, 5000); document.addEventListener('visibilitychange', f); return () => { clearInterval(id); document.removeEventListener('visibilitychange', f); }; }, []);

  useLayoutEffect(() => {
    const r = document.documentElement; r.dataset.theme = s.theme;
    document.querySelector('meta[name=color-scheme]').content = s.theme === 'dark' ? 'dark' : 'only light';
    document.querySelector('meta[name=theme-color]').content = s.theme === 'dark' ? '#141816' : '#F4F1EA';
  }, [s.theme]);
  const heard = useRef(false); useEffect(() => { sound.set(s.sound); if (heard.current && s.sound) sound.play('tap'); heard.current = true; }, [s.sound]);
  useEffect(() => { const f = e => { const b = e.target.closest('button'); if (b && !('own' in b.dataset)) sound.play('tap'); }; document.addEventListener('click', f); return () => document.removeEventListener('click', f); }, []);

  /* thread */
  useEffect(() => { const t = thread.current = createThread({ page: page.current, host: host.current, dot: dot.current, title: document.getElementById('title') }); document.fonts.ready.then(t.refresh); return () => t.stop(); }, []);
  useEffect(() => { thread.current.set({ coin: (s.daily - 5) / 95, turn: s.daily * 1.4 + s.years * 7 }); }, [s.daily, s.years]);
  const stage = hasPath(habit) ? stageNow(habit, p, now) : -1;
  useEffect(() => { thread.current.set({ stage }); thread.current.refresh(); }, [stage, habit, !!p, on, today, s.goal.price > 0, !!s.backup]);

  /* windows: the phone's back button closes a window before it leaves the page */
  const shut = useCallback(() => {
    if (!live.current.win || live.current.closing) return; setClosing(true); live.current.closing = true;
    setTimeout(() => { setWin(null); setClosing(false); const b = opener.current, then = after.current; opener.current = after.current = null;
      requestAnimationFrame(() => { const id = then && then(); if (id) goTo(id); else if (b && b.isConnected) b.focus({ preventScroll: true }); }); }, calm() ? 120 : 260);
  }, []);
  useEffect(() => { if (history.state && history.state.win) history.replaceState(null, ''); addEventListener('popstate', shut); return () => removeEventListener('popstate', shut); }, []);
  const open = useCallback(name => { if (live.current.win) return; live.current.win = name; live.current.leaving = false; opener.current = document.activeElement; sound.play('open'); setNow(Date.now()); try { history.pushState({ win: name }, ''); } catch {} setWin(name); }, []);
  const close = useCallback(then => { if (!live.current.win || live.current.closing || live.current.leaving) return; live.current.leaving = true; /* a double tap must not go back twice */
    if (typeof then === 'function') after.current = then; if (history.state && history.state.win) { history.back(); setTimeout(() => { if (live.current.leaving) shut(); }, 500); } else shut(); }, []);

  const say = t => { setNote(t); clearTimeout(say.t); };
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(''), 3200); return () => clearTimeout(t); }, [note]);

  const finish = (pick, fill) => {
    const t = Date.now(); setNow(t);
    patch(v => {
      const moved = v.plan && v.plan.start !== pick.start, first = dayKey(pick.start), marks = moved ? Object.fromEntries(Object.entries(v.marks).filter(([k]) => k >= first)) : { ...v.marks };
      if (fill) for (let i = 0, n = daysBetween(pick.start, t); i < n; i++) { const k = dayKey(addDays(pick.start, i)); if (!marks[k]) marks[k] = 'ok'; }
      return { plan: makePlan(v.plan, pick, { habit: v.habit, daily: v.daily }, t), marks };
    });
  };
  const update = () => { const t = Date.now(); patch(v => ({ plan: makePlan(v.plan, v.plan, { habit: v.habit, daily: v.daily }, t) })); say('حدّثنا خطتك. والمبلغ اللي وفّرته محفوظ.'); };
  const mark = (k, v) => { patch(o => { const m = { ...o.marks }; if (v) m[k] = v; else delete m[k]; return { marks: m }; }); sound.play(v === 'ok' ? 'stamp' : 'tap'); if (v === 'ok' && k === today) thread.current.hop(); };
  const endDemo = () => { setS(v => undemo(v)); };
  const nod = useCallback(() => thread.current && thread.current.hop(14), []);
  const cloud = useCloud(s, setS, say);
  const bag = { s, now, habit, patch, open };

  return <>
    <div id="page" ref={page}>
      <Bar {...bag} />
      <main>
        <Hero {...bag} />
        <Strip />
        <Calc {...bag} update={update} />
        {p && <Board {...bag} mark={mark} endDemo={endDemo} />}
        <Rules habit={habit} />
        {hasPath(habit) && <Path key={habit === 'vape' ? 'v' : 's'} habit={habit} plan={p} now={now} />}
        <Words hop={nod} />
        <Faq />
      </main>
      <Foot />
      <div id="thread" ref={host} aria-hidden="true" />
      <div id="me" ref={dot} aria-hidden="true" />
    </div>
    {on && <button type="button" className="help press" data-own data-off={win ? 1 : 0} onClick={() => open('crave')}>جاتني رغبة الحين</button>}
    <div id="toast" role="status" data-on={note ? 1 : 0}>{note}</div>
    {win === 'start' && <StartWindow s={s} patch={patch} finish={finish} close={close} closing={closing} />}
    {win === 'crave' && p && <CravingWindow plan={p} win={() => { patch(v => ({ wins: v.wins + 1 })); sound.play('win'); }} close={close} closing={closing} />}
    {win === 'settings' && <SettingsWindow s={s} patch={patch} cloud={cloud} toggleDemo={() => { const was = !!s.backup; setNow(Date.now()); setS(v => v.backup ? undemo(v) : demo(v, Date.now())); if (!was) close(() => 'plan'); }} replace={x => setS(x)} reset={() => { setS(v => ({ ...fresh(), theme: v.theme, sound: v.sound })); close(() => 'top'); }} close={close} closing={closing} />}
    {win === 'explain' && <Explain hasPlan={!!p} close={close} closing={closing} start={() => { sound.play('open'); setWin('start'); }} />}
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
