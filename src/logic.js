/* All the money, days and storage rules. No screen code here, so it can be tested on its own. */
export const KEY = 'jadwala_v2', VERSION = 2, DAY = 864e5;
export const HABITS = ['cig', 'vape', 'shisha', 'dzrt', 'soda'];
export const REASONS = ['health', 'money', 'family', 'fitness', 'freedom'];
export const TRIGGERS = ['stress', 'meal', 'bored', 'friends'];

export const fresh = () => ({ v: VERSION, theme: 'dark', sound: false, habit: 'cig', daily: 25, years: 3, goal: { name: '', price: 0 }, plan: null, marks: {}, wins: 0, backup: null });

/* ---------- days ---------- */
const two = n => String(n).padStart(2, '0');
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const midnight = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
export const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return +d; };
/* calendar days between two moments, safe when a clock change makes a day 23 or 25 hours */
export const daysBetween = (a, b) => Math.round((midnight(b) - midnight(a)) / DAY);

/* ---------- money ---------- */
/* what the plan allows on day d of N (d starts at 1) */
export function allowed(S, plan, d) {
  if (plan.method === 'now') return 0;
  const N = plan.days;
  if (d >= N) return 0;
  if (d < 1) return S;
  if (plan.pace === 'steady') return S * (1 - d / N);
  const q = N / 4;
  return d <= q ? S * (1 - .5 * d / q) : S * .5 * (1 - (d - q) / (N - q));
}
/* saved from the start until t. It grows through the day and equals the day-by-day sum at each full day */
export function savedSinceStart(S, plan, t) {
  const gone = (t - plan.start) / DAY;
  if (gone <= 0) return 0;
  if (plan.method === 'now') return S * gone;
  const full = Math.floor(gone); let sum = 0;
  for (let d = 1; d <= Math.min(full, plan.days); d++) sum += S - allowed(S, plan, d);
  if (full > plan.days) sum += S * (full - plan.days);
  return sum + (gone - full) * (S - allowed(S, plan, full + 1));
}
/* "bank" is the money saved before the person changed the amount or the method */
export function saved(plan, t) {
  if (!plan) return 0;
  if (!plan.bank) return savedSinceStart(plan.daily, plan, t);
  return plan.bank.sum + Math.max(0, savedSinceStart(plan.daily, plan, t) - savedSinceStart(plan.daily, plan, plan.bank.at));
}
export const limitToday = (plan, t) => {
  const d = daysBetween(plan.start, t) + 1, v = allowed(plan.daily, plan, d);
  return { day: d, value: v === 0 ? 0 : Math.max(1, Math.round(v)), done: d > plan.days, last: d === plan.days };
};
/* the moment the recovery path starts counting */
export const quitAt = plan => plan.quit || (plan.method === 'now' ? plan.start : plan.start + plan.days * DAY);

export const sums = (daily, years) => ({ month: daily * 30, year: daily * 365, span: daily * 365 * years });

/* ---------- stamps ---------- */
export const kept = marks => Object.values(marks).filter(m => m === 'ok').length;
/* a forgotten day does not break the streak; only "I slipped" does */
export function streak(marks) {
  const slips = Object.keys(marks).filter(k => marks[k] === 'slip').sort(), last = slips[slips.length - 1] || '';
  return Object.keys(marks).filter(k => marks[k] === 'ok' && k > last).length;
}
/* Sunday to Saturday */
export function week(plan, marks, t) {
  const sun = addDays(midnight(t), -new Date(t).getDay()), today = dayKey(t), first = dayKey(plan.start);
  return Array.from({ length: 7 }, (_, i) => {
    const key = dayKey(addDays(sun, i));
    return { key, i, mark: marks[key] || null, today: key === today, open: key <= today && key >= first };
  });
}

/* ---------- recovery path ---------- */
const MIN = 6e4, HOUR = 36e5;
export const STAGES = [
  { id: 'm20', after: 20 * MIN }, { id: 'h12', after: 12 * HOUR, smokeOnly: true },
  { id: 'w2', after: 14 * DAY }, { id: 'mo1', after: 30 * DAY }, { id: 'y1', after: 365 * DAY },
];
export const hasPath = habit => habit === 'cig' || habit === 'vape' || habit === 'shisha';
export const stagesFor = habit => STAGES.filter(s => !(s.smokeOnly && habit === 'vape'));
export const stageNow = (habit, plan, t) => {
  if (!plan || t < quitAt(plan)) return -1;
  let n = -1; stagesFor(habit).forEach((s, i) => { if (t - quitAt(plan) >= s.after) n = i; }); return n;
};

/* ---------- plan ---------- */
export function makePlan(old, pick, base, t) {
  const p = { method: pick.method, days: pick.days, pace: pick.pace, reasons: pick.reasons, start: pick.start, habit: base.habit, daily: base.daily, bank: null, quit: null };
  if (!old || old.start !== pick.start) return p;          /* new plan, or a new start date: count again from there */
  const same = old.method === p.method && (p.method === 'now' || (old.days === p.days && old.pace === p.pace)) && old.daily === p.daily;
  if (same) return { ...p, bank: old.bank, quit: old.quit };
  if (t <= p.start) return p;
  p.bank = { sum: saved(old, t), at: t };
  if (p.method === 'now') p.quit = old.method === 'now' ? old.quit : Math.min(t, quitAt(old));
  return p;
}

/* ---------- storage ---------- */
const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) && v >= a && v <= b ? v : d;
const one = (v, list, d) => list.includes(v) ? v : d;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
function cleanPlan(p) {
  p = obj(p);
  const start = num(p.start, 9e11, 9e12, 0); if (!start || !['now', 'gradual'].includes(p.method)) return null;
  const why = Array.isArray(p.reasons) ? REASONS.filter(r => p.reasons.includes(r)).slice(0, 3) : [];
  const bank = obj(p.bank), at = num(bank.at, 9e11, 9e12, 0);
  return { method: p.method, days: one(p.days, [14, 30], 14), pace: one(p.pace, ['steady', 'strong'], 'steady'), reasons: why.length ? why : ['health'], start,
    habit: one(p.habit, HABITS, 'cig'), daily: Math.round(num(p.daily, 5, 100, 25)), bank: at ? { sum: num(bank.sum, 0, 1e8, 0), at } : null, quit: num(p.quit, 9e11, 9e12, 0) || null };
}
/* turns anything (old save, edited file) into a safe state */
export function clean(x, deep = true) {
  x = obj(x); const f = fresh(), g = obj(x.goal), marks = {};
  for (const [k, v] of Object.entries(obj(x.marks)).slice(0, 4000)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && (v === 'ok' || v === 'slip')) marks[k] = v;
  return { v: VERSION, theme: one(x.theme, ['dark', 'light'], f.theme), sound: x.sound === true, habit: one(x.habit, HABITS, f.habit),
    daily: Math.round(num(x.daily, 5, 100, f.daily)), years: Math.round(num(x.years, 1, 20, f.years)),
    goal: { name: typeof g.name === 'string' ? g.name.slice(0, 40) : '', price: Math.round(num(g.price, 0, 1e7, 0)) },
    plan: cleanPlan(x.plan), marks, wins: Math.round(num(x.wins, 0, 1e6, 0)), backup: deep && x.backup ? clean(x.backup, false) : null };
}
export const looksLikeOurs = x => !!x && typeof x === 'object' && x.v === VERSION && 'marks' in x && 'daily' in x;

/* ten pretend days. The real data waits in "backup" and comes back when the mode is turned off */
export function demo(s, t) {
  const start = addDays(midnight(t), -10) + Math.round((t - midnight(t)) * .35), marks = {};   /* ten days and some hours ago */
  for (let i = 0; i < 10; i++) marks[dayKey(addDays(start, i))] = 'ok';
  const { backup, ...mine } = s;
  return { ...fresh(), theme: s.theme, sound: s.sound, goal: { name: 'سفرة مع الأهل', price: 600 }, marks, wins: 7,
    plan: { method: 'now', days: 14, pace: 'steady', reasons: ['health', 'money', 'family'], start, habit: 'cig', daily: 25, bank: null, quit: null }, backup: { ...mine, backup: null } };
}
export const undemo = s => s.backup ? { ...s.backup, theme: s.theme, sound: s.sound, backup: null } : s;
/* what goes into the exported file: always the real data */
export const real = s => undemo(s);
