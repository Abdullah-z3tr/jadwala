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
test('calculator', () => assert.deepEqual(L.sums(25, 3), { month: 750, year: 9125, span: 27375 }));

/* ---------- the copy in the account ---------- */
import { decide, digits, merge, pack, put } from './cloud.js';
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
test('account: codes typed with Arabic digits work', () => assert.equal(digits('٤٨٢ ١٩٣'), '482193'));
