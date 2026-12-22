/* A picture to share: the days, the money, and the stones. Drawn here on the device; no name, no person, no habit on it */
import { PILE, pebble } from './board.jsx';
import { drawMark } from './mark.jsx';
import { fmt } from './text.js';
export const CARD_W = 1080, CARD_H = 1350;
const mixed = (a, b, k) => 'rgb(' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k))).join() + ')';
const BG = '#141816', TX = '#ECE7DD', GO = '#7FB59A', SEC = '#9A9A90';
export function drawCard(canvas, { days, unit, money, font, sar }) {
  canvas.width = CARD_W; canvas.height = CARD_H; const c = canvas.getContext('2d'), R = 972; c.direction = 'rtl'; c.textAlign = 'right';
  const say = (t, x, y, size, colour, weight = 600) => { c.font = `${weight} ${size}px ${font}`; c.fillStyle = colour; c.fillText(t, x, y); return c.measureText(t).width; };
  c.fillStyle = BG; c.fillRect(0, 0, CARD_W, CARD_H);
  c.fillStyle = mixed(GO, BG, .11); c.beginPath(); c.arc(366, 830, 300, 0, 7); c.fill();
  /* the slope */
  const land = x => 1130 + 34 * Math.sin(x / 330 + 2.2); c.fillStyle = mixed(GO, BG, .20); c.beginPath(); c.moveTo(0, CARD_H); for (let x = 0; x <= CARD_W; x += 12) c.lineTo(x, land(x)); c.lineTo(CARD_W, CARD_H); c.fill();
  /* one stone a day, seven stones a cairn */
  const now = days ? (days - 1) % 7 + 1 : 0, weeks = days ? Math.ceil(days / 7) - 1 : 0;
  const pile = (x, k, n, tone) => { let y = 0; for (let i = 0; i < n; i++) { const [a, b, off] = PILE[i]; c.save(); c.translate(x + off * k, land(x) + 10 * k / 4 + (y - b) * k); c.scale(k, k); c.fillStyle = tone(i); c.fill(new Path2D(pebble(a, b))); c.restore(); y -= b * 2 - .6; } };
  [[700, 2.25], [872, 1.6], [996, 1.1]].slice(0, weeks).reverse().forEach(([x, k], i, l) => pile(x, k, 7, () => mixed(GO, BG, .52 - (l.length - 1 - i) * .08)));
  pile(366, 4.1, now, i => i === now - 1 ? GO : i % 2 ? mixed(TX, BG, .50 + i * .03) : mixed(GO, BG, .46 + i * .05));
  /* words */
  drawMark(c, R - 262, 96, 262, TX, GO);
  const big = say(fmt(days), R, 430, 250, TX); say(unit, R - big - 30, 430, 62, TX);
  if (money >= 1) { const w = say(fmt(Math.floor(money)), R, 566, 104, GO); c.save(); c.translate(R - w - 86, 566 - 74); c.scale(66 / 1124, 74 / 1257); c.fillStyle = GO; c.fill(new Path2D(sar)); c.restore(); say('وفّرتها', R - w - 112, 566, 50, mixed(TX, BG, .78), 400); }
  c.textAlign = 'center'; c.direction = 'ltr'; say('jadwala-sage.vercel.app', CARD_W / 2, 1288, 36, mixed(TX, BG, .74), 400);
}
