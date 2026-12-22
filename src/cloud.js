/* The optional account: a code by email, and one row per person in Supabase (table "progress").
   The key below is the public one. It is meant to be in the page: the database itself lets each person reach only their own row. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { STEPS, TRIGGERS, VERSION, clean, device, fresh, real } from './logic.js';

const URL_ = 'https://fmuxzokrtsibpbsltyve.supabase.co', PUBLIC_KEY = 'sb_publishable__e06arduJ-Fg-aNlSsERpA_d8IOEsiY';
const KEY = 'jadwala_account', ASKED = 'jadwala_login';

/* ---------- which copy is right? (no network here, covered by the tests) ---------- */
const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
/* what travels: the real data, without the look and the sounds, which belong to the device */
export const pack = s => { const { theme, sound, size, backup, ...d } = clean(real(s), false); return { ...d, marks: sorted(d.marks) }; };
const text = s => JSON.stringify(pack(s));
/* devices that signed in before a new field existed kept an older text. Read it through today's rules before comparing */
const renew = base => { if (base == null) return base; try { return text(JSON.parse(base)); } catch { return base; } };
const empty = s => text(s) === text(fresh());
const samePlan = (a, b) => !!a.plan && !!b.plan && a.plan.start === b.plan.start && a.plan.method === b.plan.method;
/* base: the text both sides had the last time they matched, or null on the first sign-in */
export function decide(base, here, there) {
  const l = text(here), r = text(there); base = renew(base);
  if (l === r) return 'same';
  if (base === null) return empty(there) ? 'push' : !here.plan && there.plan ? 'take' : samePlan(here, there) ? 'merge' : there.plan ? 'ask' : 'push';
  if (base === l) return 'take';
  if (base === r) return 'push';
  return samePlan(here, there) ? 'merge' : 'ask';
}
export const merge = (here, there) => ({ ...here, marks: sorted({ ...there.marks, ...here.marks }), wins: Math.max(here.wins, there.wins), best: Math.max(here.best || 0, there.best || 0), why: Object.fromEntries(TRIGGERS.map(k => [k, Math.max(here.why[k] || 0, there.why[k] || 0)]).filter(p => p[1])), ready: STEPS.filter(k => here.ready.includes(k) || there.ready.includes(k)) });
/* put data from the account into this device: look and sounds stay, and so does the trial mode */
export const put = (s, d) => { const mine = { ...clean(d, false), ...device(s), backup: null }; return s.backup ? { ...s, backup: mine } : mine; };
/* "٤٨٢ ١٩٣" -> "482193" */
export const digits = t => String(t).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6F0).replace(/\D/g, '');

/* ---------- storage ---------- */
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const set = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };

/* ---------- network ---------- */
class Fail extends Error { constructor(status, code) { super(code || String(status)); this.status = status; this.code = code; } }
async function call(path, { method = 'POST', body, token, headers } = {}) {
  let r; try { r = await fetch(URL_ + path, { method, headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...headers }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000) }); }
  catch { throw new Fail(0, 'offline'); }
  const t = await r.text(); let x = null; try { x = t ? JSON.parse(t) : null; } catch {}
  if (!r.ok) throw new Fail(r.status, x && (x.error_code || x.code));
  return x;
}
const session = x => ({ id: x.user.id, email: x.user.email, access: x.access_token, refresh: x.refresh_token, until: Date.now() + x.expires_in * 1000 });
export const why = e => e.status === 0 ? 'ما قدرنا نوصل للخادم. تأكد من النت وجرب مرة ثانية.'
  : e.status === 429 ? 'طلبات كثيرة على الإيميل الحين. انتظر شوي وجرب مرة ثانية.'
  : e.code === 'email_address_not_authorized' ? 'الإرسال لهذا الإيميل مو مفعّل الحين.'
  : e.code === 'otp_expired' || e.status === 403 ? 'الرمز غلط أو انتهى وقته. تأكد منه أو اطلب رمز جديد.'
  : e.code === 'email_address_invalid' || e.code === 'validation_failed' ? 'الإيميل مو مكتوب صح.' : 'صار خطأ من عندنا. جرب بعد شوي.';

/* an idea from the small box at the end of the page. Nothing about the visitor goes with it */
export const suggest = words => call('/rest/v1/rpc/send_suggestion', { body: { words } });

async function token(acc) {
  const now = get(KEY) || acc;                       /* another tab may have renewed it already */
  if (now.until - Date.now() > 60000) return now.access;
  let n; try { n = session(await call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: now.refresh } })); } catch (e) { e.ended = e.status >= 400 && e.status < 500 && e.status !== 429; throw e; }
  set(KEY, { ...now, ...n }); return n.access;
}
/* the email also carries a link. It comes back here with the session after the #. Taken only if this browser asked for it */
async function fromLink() {
  const h = new URLSearchParams(location.hash.slice(1)); if (!h.get('access_token') && !h.get('error_code')) return null;
  history.replaceState(history.state, '', location.pathname + location.search);
  const asked = get(ASKED); if (!h.get('access_token') || !asked || Date.now() - asked.at > 36e5) return null;
  const user = await call('/auth/v1/user', { method: 'GET', token: h.get('access_token') });
  if (user.email !== asked.email) return null;
  return session({ user, access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600 });
}

/* state: 'off' | 'ok' | 'busy' | 'wait' (no network, tries again) | 'ask' (two different plans) */
export function useCloud(s, setS, say) {
  const [email, setEmail] = useState(() => (get(KEY) || {}).email || ''), [state, setState] = useState(email ? 'busy' : 'off'), [other, setOther] = useState(null);
  const live = useRef(s), busy = useRef(false), again = useRef(false), asking = useRef(null); live.current = s;

  const out = useCallback(() => { set(KEY, null); set(ASKED, null); asking.current = null; setOther(null); setEmail(''); setState('off'); }, []);
  const keep = (d, at) => { const a = get(KEY); if (a) set(KEY, { ...a, base: text(d), at }); };
  const push = async (acc, d) => {
    await call('/rest/v1/progress?on_conflict=user_id', { token: await token(acc), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: { user_id: acc.id, state: pack(d) } }); keep(d);
  };
  const sync = useCallback(async () => {
    const acc = get(KEY); if (!acc || asking.current) return; if (busy.current) { again.current = true; return; }
    busy.current = true; setState('busy');
    try {
      const rows = await call('/rest/v1/progress?select=state&user_id=eq.' + acc.id, { method: 'GET', token: await token(acc) });
      const here = real(live.current), there = rows[0] && rows[0].state.v === VERSION ? clean(rows[0].state, false) : null;
      const todo = there ? decide(acc.base ?? null, here, there) : 'push';
      if (todo === 'ask') { asking.current = there; setOther(there); setState('ask'); return; }
      if (todo === 'take') { keep(there); setS(v => put(v, there)); }
      if (todo === 'merge') { const m = merge(here, there); await push(acc, m); setS(v => put(v, merge(real(v), there))); }
      if (todo === 'push') await push(acc, here);
      if (todo === 'same') keep(here);
      setState('ok');
    } catch (e) {
      if (e.ended || e.status === 401) { out(); say('انتهى تسجيل دخولك. خطتك باقية في جهازك.'); } else setState('wait');
    } finally { busy.current = false; if (again.current) { again.current = false; sync(); } }
  }, []);

  /* on opening, on coming back to the page, on getting the network back, and shortly after each change */
  useEffect(() => {
    fromLink().then(n => { if (n) enter(n); else sync(); }, () => sync());
    const f = () => { if (!document.hidden) sync(); }; document.addEventListener('visibilitychange', f); addEventListener('online', f);
    return () => { document.removeEventListener('visibilitychange', f); removeEventListener('online', f); };
  }, []);
  const now = email ? text(s) : '';
  useEffect(() => { const a = get(KEY); if (!a || a.base === now) return; const t = setTimeout(sync, 1200); return () => clearTimeout(t); }, [now]);

  const enter = n => { const old = get(KEY); set(KEY, { ...n, base: old && old.id === n.id ? old.base : null }); set(ASKED, null); setEmail(n.email); return sync(); };
  return {
    email, state, other,
    send: async to => { set(ASKED, { email: to.toLowerCase(), at: Date.now() }); await call('/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { body: { email: to, create_user: true } }); },
    verify: async (to, code) => enter(session(await call('/auth/v1/verify', { body: { type: 'email', email: to, token: code } }))),
    /* two different plans: the person picks one */
    choose: async mine => {
      const there = asking.current, acc = get(KEY); if (!there || !acc) return;
      if (mine) { try { await push(acc, real(live.current)); } catch (e) { return why(e); } } else { keep(there); setS(v => put(v, there)); }
      asking.current = null; setOther(null); sync();
    },
    leave: async () => { const a = get(KEY); out(); if (a) call('/auth/v1/logout?scope=local', { token: a.access }).catch(() => {}); },
    erase: async () => { const a = get(KEY); if (!a) return; await call('/rest/v1/rpc/delete_my_account', { token: await token(a), body: {} }); out(); },
  };
}
