/* the head pictures: 13 x 7 angles for each person, and the same angles with the eyes shut */
import { EYES } from './eyes.js';
import { clamp } from './thread.js';

export const NX = 13, NY = 7, W = 184, H = 212, PW = 84, PH = 44, TURN = .11, TILT = .115, MAX_T = 6 * TURN, MAX_U = 3 * TILT;
export const still = who => `img/me-${who}-s.avif`;
export const sheets = {};
export const load = who => sheets[who] || (sheets[who] = new Promise((ok, no) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { im.ready = 1; ok(im); }); im.onerror = () => { delete sheets[who]; no(); }; im.src = `img/me-${who}.avif`; }));

/* draws one pose, mixing the nearest pictures. "shut" 0..1 closes the eyes */
export function drawFace(c, img, turn, tilt, shut = 0) {
  const fx = clamp(turn / TURN + 6, 0, NX - 1), fy = clamp(3 - tilt / TILT, 0, NY - 1), i = Math.min(NX - 2, Math.floor(fx)), j = Math.min(NY - 2, Math.floor(fy)), u = fx - i, v = fy - j; let sum = 0, best = 0, bi = 0, bj = 0;
  for (const [a, b, w] of [[i, j, (1 - u) * (1 - v)], [i + 1, j, u * (1 - v)], [i, j + 1, (1 - u) * v], [i + 1, j + 1, u * v]].sort((p, q) => q[2] - p[2])) {
    if (w < .03) continue; if (w > best) { best = w; bi = a; bj = b; }
    sum += w; c.globalAlpha = w / sum; c.drawImage(img, a * W, b * H, W, H, 0, 0, W, H);
  }
  if (shut > .02) { const k = bj * NX + bi; c.globalAlpha = shut; c.drawImage(img, bi * PW, NY * H + bj * PH, PW, PH, EYES[k * 2], EYES[k * 2 + 1], PW, PH); }
  c.globalAlpha = 1; c.clearRect(0, 0, W, 5);   /* the first rows keep a trace of the picture above */
}
