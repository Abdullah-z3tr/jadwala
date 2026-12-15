/* Four short recorded sounds. Off until the visitor turns them on, never louder than 30%, silent if a file is missing. */
const LEVEL = { tap: .3, stamp: .3, win: .22, open: .24 }, pool = {};
let on = false;
export const sound = {
  set(v) { on = v; if (v) for (const n in LEVEL) if (!pool[n]) { const a = pool[n] = new Audio(`sounds/${n}.mp3`); a.preload = 'auto'; a.volume = LEVEL[n]; a.onerror = () => { pool[n].bad = true; }; } },
  play(n) { const a = pool[n]; if (!on || !a || a.bad) return; try { a.currentTime = 0; const p = a.play(); if (p) p.catch(() => {}); } catch {} },
};
