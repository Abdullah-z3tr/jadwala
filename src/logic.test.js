import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const T = (y, m, d, h = 0, mi = 0) => +new Date(y, m - 1, d, h, mi);
const start = T(2026, 12, 1, 9), plan = (o = {}) => ({ method: 'now', days: 14, pace: 'steady', reasons: ['health'], start, habit: 'cig', daily: 25, bank: null, quit: null, ...o });
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} should be ${b}`);

test('immediate: daily amount times days from the start', () => {
  for (const n of [0, 1, 7, 30, 365]) near(L.saved(plan(), start + n * L.DAY), 25 * n);
  near(L.saved(plan(), start + L.DAY / 2), 12.5);
  assert.equal(L.saved(plan(), start - 1e6), 0);
});
test('steady: same step every day, zero on the last day, saving is the sum of daily savings', () => {
  for (const N of [14, 30]) {
    const p = plan({ method: 'gradual', days: N }), v = Array.from({ length: N }, (_, i) => L.allowed(25, p, i + 1));
    assert.equal(v[N - 1], 0);
    for (let i = 1; i < N; i++) near(v[i - 1] - v[i], 25 / N);
    near(L.saved(p, start + N * L.DAY), v.reduce((a, x) => a + 25 - x, 0));
    near(L.saved(p, start + (N + 5) * L.DAY), v.reduce((a, x) => a + 25 - x, 0) + 125);
  }
});
test('strong start: half after the first quarter, then equal steps to zero', () => {
  const p = plan({ method: 'gradual', days: 30, pace: 'strong' });
  near(L.allowed(40, p, 7.5), 20); assert.equal(L.allowed(40, p, 30), 0);
  const v = Array.from({ length: 30 }, (_, i) => L.allowed(40, p, i + 1));
  for (let i = 1; i < 30; i++) assert.ok(v[i] < v[i - 1]);
  for (let i = 10; i < 30; i++) near(v[i - 1] - v[i], v[9] - v[10]);
  assert.ok(L.saved(p, start + 10 * L.DAY) > L.saved({ ...p, pace: 'steady' }, start + 10 * L.DAY));
});
test('savings never go down, for every plan', () => {
  for (const o of [{}, { method: 'gradual' }, { method: 'gradual', pace: 'strong', days: 30 }]) {
    let last = 0; for (let h = 0; h < 24 * 45; h += 5) { const s = L.saved(plan(o), start + h * 36e5); assert.ok(s >= last); last = s; }
  }
});
test('streak: forgotten days are fine, a slip resets it, the total stays', () => {
  const m = { '2026-12-01': 'ok', '2026-12-02': 'ok', '2026-12-05': 'ok' };
  assert.equal(L.streak(m), 3); m['2026-12-06'] = 'slip'; assert.equal(L.streak(m), 0); assert.equal(L.kept(m), 3);
  m['2026-12-07'] = 'ok'; assert.equal(L.streak(m), 1); assert.equal(L.kept(m), 4); assert.equal(L.streak({}), 0);
});
test('week: Sunday first, future and pre-plan days are closed', () => {
  const t = T(2026, 12, 2, 23), w = L.week(plan(), {}, t); /* Wednesday */
  assert.equal(w[0].key, '2026-11-29'); assert.equal(new Date(T(2026, 11, 29)).getDay(), 0);
  assert.deepEqual(w.map(d => d.open), [false, false, true, true, false, false, false]); assert.equal(w[3].today, true);
});
test('limit for today', () => {
  const p = plan({ method: 'gradual', days: 14 });
  assert.deepEqual(L.limitToday(p, start), { day: 1, value: 23, done: false, last: false });
  assert.equal(L.limitToday(p, T(2026, 12, 14, 8)).last, true); assert.equal(L.limitToday(p, T(2026, 12, 14, 8)).value, 0);
  assert.equal(L.limitToday(p, T(2026, 12, 15, 8)).done, true);
  for (let d = 0; d < 13; d++) assert.ok(L.limitToday(plan({ method: 'gradual', daily: 5 }), L.addDays(start, d)).value >= 1);
});
test('recovery path: from the start when immediate, after the plan when gradual, no carbon monoxide step for vape', () => {
  assert.equal(L.stageNow('cig', plan(), start + 19 * 6e4), -1); assert.equal(L.stageNow('cig', plan(), start + 20 * 6e4), 0);
  assert.equal(L.stageNow('cig', plan(), start + 12 * 36e5), 1); assert.equal(L.stageNow('cig', plan(), start + 400 * L.DAY), 4);
  const g = plan({ method: 'gradual' }); assert.equal(L.stageNow('cig', g, start + 13 * L.DAY), -1); assert.equal(L.stageNow('cig', g, start + 14 * L.DAY + 36e5), 0);
  assert.equal(L.stagesFor('vape').length, 4); assert.equal(L.stagesFor('cig').length, 5); assert.equal(L.stageNow('vape', plan(), start + 13 * 36e5), 0);
  assert.deepEqual(L.HABITS.map(L.hasPath), [true, true, true, false, false]); assert.equal(L.stageNow('cig', null, start), -1);
});
test('editing the plan keeps the money already saved', () => {
  const now = start + 10 * L.DAY, base = { habit: 'cig', daily: 25 }, pick = { method: 'now', days: 14, pace: 'steady', reasons: ['money'], start };
  assert.equal(L.makePlan(null, pick, base, now).bank, null);
  const up = L.makePlan(plan(), pick, { habit: 'cig', daily: 40 }, now); near(L.saved(up, now), 250); near(L.saved(up, now + L.DAY), 290);
  const g = plan({ method: 'gradual' }), was = L.saved(g, now), sw = L.makePlan(g, pick, base, now);
  near(L.saved(sw, now), was); near(L.saved(sw, now + L.DAY), was + 25); assert.equal(L.quitAt(sw), now);
  const again = L.makePlan(sw, { ...pick, reasons: ['family'] }, base, now + L.DAY); near(L.saved(again, now + L.DAY), was + 25); assert.equal(L.quitAt(again), now);
  const moved = L.makePlan(plan(), { ...pick, start: start + L.DAY }, base, now); near(L.saved(moved, now), 225); assert.equal(L.quitAt(moved), start + L.DAY);
});
test('storage: broken or hostile files become a safe state', () => {
  for (const x of [null, 5, 'x', [], {}, { plan: 1, marks: [], goal: null }, { daily: 'a', years: 99, plan: { method: 'x', start: 1 } }]) assert.deepEqual(L.clean(x), L.fresh());
  const s = L.clean({ ...L.fresh(), habit: 'soda', marks: { '2026-12-01': 'ok', bad: 'ok', '2026-12-02': 'zz' }, plan: plan({ reasons: ['a', 'money'] }) });
  assert.deepEqual(s.marks, { '2026-12-01': 'ok' }); assert.deepEqual(s.plan.reasons, ['money']); assert.equal(s.habit, 'soda');
  assert.deepEqual(L.clean(JSON.parse(JSON.stringify(s))), s); assert.ok(L.looksLikeOurs(s)); assert.ok(!L.looksLikeOurs({ a: 1 }));
});
test('test mode: ten days, and the real data comes back', () => {
  const t = T(2026, 12, 15, 20), mine = { ...L.fresh(), daily: 60, wins: 2, plan: plan() }, d = L.demo(mine, t);
  assert.equal(L.streak(d.marks), 10); near(L.saved(d.plan, t), 25 * (10 + 13 / 24)); assert.equal(L.daysBetween(d.plan.start, t), 10); assert.equal(d.marks[L.dayKey(L.addDays(t, -1))], 'ok'); assert.equal(d.marks[L.dayKey(t)], undefined);
  assert.deepEqual(L.undemo({ ...d, theme: 'light' }), { ...mine, theme: 'light' }); assert.deepEqual(L.real(d), mine); assert.deepEqual(L.clean(d), d);
});
test('name, face, ready steps and the size of the words: only good values are kept', () => {
  const s = L.clean({ ...L.fresh(), name: '  عبدالله   الخنبشي واسم طويل جدا فوق الحد', face: 'cat', ready: ['tell', 'x', 'away', 'away'], size: 'huge', theme: 'auto', best: -4 });
  assert.equal(s.name.length, 24); assert.ok(s.name.startsWith('عبدالله الخنبشي')); assert.equal(s.face, 'fahd'); assert.deepEqual(s.ready, ['away', 'tell']); assert.equal(s.size, 'm'); assert.equal(s.theme, 'auto'); assert.equal(s.best, 0);
  assert.deepEqual(L.clean({ ...L.fresh(), ready: 'away', name: 5 }), L.fresh());
});
test('test mode keeps the name, the face and the best game', () => {
  const t = T(2026, 12, 15, 20), mine = { ...L.fresh(), name: 'سعد', face: 'saad', best: 12, size: 'l', ready: ['tell'] }, d = L.demo(mine, t);
  assert.equal(d.name, 'سعد'); assert.equal(d.face, 'saad'); assert.equal(d.size, 'l'); assert.deepEqual(L.clean(d), d);
  const back = L.undemo({ ...d, face: 'yaser', best: 30 }); assert.equal(back.face, 'yaser'); assert.equal(back.best, 30); assert.deepEqual(back.ready, ['tell']); assert.equal(back.plan, null);
});
/* a fixed row of numbers in place of chance, so every run is the same */
const dice = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
test('game: every road can be passed, on a phone and on a wide screen', () => {
  for (const ahead of [318, 420, 900]) for (const seed of [3, 11, 58]) {
    const g = createGame({ habit: 'shisha', random: dice(seed) }); g.ahead = ahead; g.press(); g.release();
    /* a steady player: hops a moment before each thing, and holds for the tall ones */
    for (let i = 0; i < 60 * 150 && g.state === 'run'; i++) { const o = g.list.find(q => !q.item && !q.done && q.x > g.s - 4); if (o && g.on && (o.x - g.s) / g.v < .29) { g.press(); if (o.h < 80) g.release(); } else if (g.vy <= 0) g.release(); g.step(1 / 60); }
    assert.equal(g.state, 'run', `ahead ${ahead} seed ${seed}: stopped after ${g.n} by ${g.by}`); assert.ok(g.n > 90, `only ${g.n}`);
  }
});
test('game: three hits end it, and only what was hopped over is counted', () => {
  const g = createGame({ random: dice(5) }); g.step(1); assert.equal(g.state, 'ready'); assert.equal(g.list.length, 0); g.press(); for (let i = 0; i < 60 * 30 && g.state === 'run'; i++) g.step(1 / 60);
  assert.equal(g.state, 'over'); assert.equal(g.air, 0); assert.ok(g.by); assert.ok(g.n < 8); const n = g.n; for (let i = 0; i < 200; i++) g.step(1 / 60); assert.equal(g.n, n); assert.ok(g.v < 5);
});
test('game: a slow computer moves the same way as a fast one', () => {
  const run = fps => { const g = createGame({ auto: true, random: dice(9) }); for (let i = 0; i < fps * 20; i++) g.step(1 / fps); return g; }; const a = run(120), b = run(24); assert.ok(Math.abs(a.s - b.s) < 30, `${a.s} ${b.s}`); assert.ok(Math.abs(a.n - b.n) <= 1);
});
test('causes of the craving: counted, cleaned, and named only when one leads', () => {
  assert.deepEqual(L.clean({ ...L.fresh(), why: { meal: 3, x: 9, stress: -1, bored: 'a' } }).why, { meal: 3 }); assert.equal(L.mostly({ meal: 2 }), null); assert.equal(L.mostly({ meal: 2, stress: 1 }), 'meal');
  assert.equal(L.mostly({ meal: 3, stress: 3 }), null); assert.equal(L.mostly({}), null);
  assert.deepEqual(merge(planned({ why: { meal: 2 } }), planned({ why: { meal: 1, stress: 4 } })).why, { stress: 4, meal: 2 });
});
test('reminder: the next time that hour comes, every day, in a valid calendar file', () => {
  const t = T(2026, 12, 22, 21, 30), r = L.reminder(21, t, 'https://example.com/'), lines = r.split('\r\n'); assert.ok(lines.includes('DTSTART:20261223T210000')); assert.ok(L.reminder(22, t, '').includes('DTSTART:20261222T220000'));
  assert.ok(lines.includes('RRULE:FREQ=DAILY')); assert.equal(lines[0], 'BEGIN:VCALENDAR'); assert.equal(lines[lines.length - 1], ''); assert.ok(lines.every(x => Buffer.byteLength(x) <= 75));
});
test('week: past weeks, and the limit of one day', () => {
  const t = T(2026, 12, 22, 12), p = plan({ start: T(2026, 12, 9, 9) }), w = L.week(p, { '2026-12-10': 'ok' }, t, 1);
  assert.equal(w.length, 7); assert.equal(w[0].key, '2026-12-13'); assert.ok(w.every(d => !d.today)); assert.equal(L.weeksBack(p, t), 2); assert.equal(L.week(p, { '2026-12-10': 'ok' }, t, 2).find(d => d.key === '2026-12-10').mark, 'ok');
  assert.equal(L.limitOn(plan({ method: 'gradual', days: 14, start: T(2026, 12, 9, 9) }), T(2026, 12, 22, 9)), 0);
});
test('calculator', () => assert.deepEqual(L.sums(25, 3), { month: 750, year: 9125, span: 27375 }));

/* ---------- the copy in the account ---------- */
import { decide, digits, merge, pack, put } from './cloud.js';
import { createGame } from './play.js';
const { demo, fresh, makePlan } = L;
const planned = (o = {}) => ({ ...fresh(), plan: makePlan(null, { method: 'now', days: 14, pace: 'steady', reasons: ['health'], start: 1.8e12 }, { habit: 'cig', daily: 25 }, 1.8e12), ...o });
const base = s => JSON.stringify(pack(s));
test('account: the order of keys and the look do not count as a change', () => {
  const a = planned({ marks: { '2027-01-16': 'ok', '2027-01-15': 'slip' } }), b = planned({ marks: { '2027-01-15': 'slip', '2027-01-16': 'ok' }, theme: 'light', sound: true });
  assert.equal(decide(null, a, b), 'same');
});
test('account: first sign-in never throws a plan away silently', () => {
  assert.equal(decide(null, planned(), fresh()), 'push'); assert.equal(decide(null, fresh(), planned()), 'take');
  const other = planned(); other.plan = { ...other.plan, start: 1.81e12 }; assert.equal(decide(null, planned(), other), 'ask');
  assert.equal(decide(null, planned({ wins: 1 }), planned({ wins: 4 })), 'merge');
});
test('account: later, the side that changed wins, and both changes are joined', () => {
  const old = planned(), here = planned({ marks: { '2027-01-15': 'ok' } }), there = planned({ marks: { '2027-01-16': 'ok' }, wins: 2 });
  assert.equal(decide(base(old), here, old), 'push'); assert.equal(decide(base(old), old, there), 'take'); assert.equal(decide(base(old), here, there), 'merge');
  const m = merge(here, there); assert.deepEqual(Object.keys(m.marks), ['2027-01-15', '2027-01-16']); assert.equal(m.wins, 2);
  assert.equal(decide(base(old), fresh(), there), 'ask');
});
test('account: the trial mode stays on and its pretend days never travel', () => {
  const s = demo(planned({ wins: 3 }), 1.81e12); assert.equal(pack(s).wins, 3);
  const n = put(s, planned({ wins: 9 })); assert.equal(n.wins, 7); assert.equal(n.backup.wins, 9);
});
test('account: the name, the face, the game and the steps travel. The size of the words stays', () => {
  const a = pack(planned({ name: 'سعد', face: 'saad', best: 9, ready: ['away'], size: 'xl', theme: 'auto' })); assert.equal(a.name, 'سعد'); assert.equal(a.best, 9); assert.deepEqual(a.ready, ['away']); assert.ok(!('size' in a) && !('theme' in a));
  const m = merge(planned({ best: 3, ready: ['tell'] }), planned({ best: 8, ready: ['away'] })); assert.equal(m.best, 8); assert.deepEqual(m.ready, ['away', 'tell']);
  assert.equal(put(planned({ size: 'xl' }), planned({ size: 'm' })).size, 'xl');
});
test('account: a device that synced before the new fields existed is not asked about its own plan', () => {
  const old = planned({ marks: { '2027-01-15': 'ok' } }), was = pack(old); delete was.name; delete was.face; delete was.ready; delete was.best;
  assert.equal(decide(JSON.stringify(was), planned({ marks: { '2027-01-15': 'ok', '2027-01-16': 'ok' } }), old), 'push');
  assert.equal(decide(JSON.stringify(was), old, planned({ marks: { '2027-01-15': 'ok' }, name: 'سعد' })), 'take');
});
test('account: codes typed with Arabic digits work', () => assert.equal(digits('٤٨٢ ١٩٣'), '482193'));
