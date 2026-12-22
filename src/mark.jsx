/* The name itself is a small timetable: the first letter runs into a thread, and on the thread are the seven days of this week. */
import { week } from './logic.js';
import { cx } from './ui.jsx';

/* outlines of IBM Plex Sans Arabic SemiBold, 1000 units to the em, y down */
const JEEM = 'M-27 -104L0 -131L59 -131Q111 -131 154 -133Q197 -135 236 -141.5Q275 -148 314.5 -161Q354 -174 401 -197L454 -223L454 -228L298 -261L130 -303L130 -224L29 -224L29 -301Q29 -423 141 -423Q148 -423 156 -422.5Q164 -422 174.5 -420Q185 -418 200 -414.5Q215 -411 236 -405L444 -351Q489 -340 532.5 -334Q576 -328 615 -328L634 -328L634 -196L555 -196L449 -127Q384 -85 333 -59.5Q282 -34 236.5 -21Q191 -8 148.5 -4Q106 0 59 0L-27 0Z';
const REST = 'M487 0Q396 -1 355.5 -41Q315 -81 315 -159L315 -167L309 -167Q294 -104 263.5 -78.5Q233 -53 176 -53Q106 -53 69.5 -90.5Q33 -128 33 -197Q33 -272 76.5 -321Q120 -370 201 -412L310 -468L310 -522L415 -522L415 -190Q415 -157 430.5 -144Q446 -131 483 -131L514 -131L514 -27ZM204 -184Q263 -184 286.5 -197Q310 -210 310 -243L310 -371L228 -330Q174 -304 149 -284Q124 -264 124 -234Q124 -207 141.5 -195.5Q159 -184 204 -184ZM355 -603Q331 -603 315.5 -617.5Q300 -632 300 -664Q300 -697 315.5 -711.5Q331 -726 355 -726L372 -726Q396 -726 411.5 -711.5Q427 -697 427 -664Q427 -632 411.5 -617.5Q396 -603 372 -603ZM206 -603Q182 -603 166.5 -617.5Q151 -632 151 -664Q151 -697 166.5 -711.5Q182 -726 206 -726L223 -726Q247 -726 262.5 -711.5Q278 -697 278 -664Q278 -632 262.5 -617.5Q247 -603 223 -603ZM487 -104L514 -131L554 -131Q594 -131 609.5 -148Q625 -165 625 -201L625 -740L731 -740L731 -201Q731 -98 690.5 -49.5Q650 -1 554 0L487 0ZM827 109L893 109Q1021 109 1081 61.5Q1141 14 1141 -65L1141 -90L1135 -90Q1121 -44 1087.5 -21.5Q1054 1 1005 1Q924 1 879 -45Q834 -91 834 -174Q834 -224 849 -267Q864 -310 890.5 -342Q917 -374 953.5 -392Q990 -410 1033 -410Q1127 -410 1180 -332Q1233 -254 1233 -115Q1233 -31 1212 34.5Q1191 100 1149 146Q1107 192 1044.5 216Q982 240 900 240L827 240ZM1033 -131Q1074 -131 1099.5 -135.5Q1125 -140 1140 -151Q1138 -209 1105 -244Q1072 -279 1022 -279Q979 -279 952.5 -254Q926 -229 926 -191Q926 -159 948 -145Q970 -131 1012 -131ZM1427 0Q1367 0 1334 -31.5Q1301 -63 1301 -129L1301 -199L1403 -199L1403 -131L1539 -131Q1583 -131 1600.5 -140.5Q1618 -150 1618 -174Q1618 -185 1613.5 -201Q1609 -217 1601 -237L1511 -493L1622 -533L1723 -246Q1735 -211 1746.5 -189Q1758 -167 1770 -154Q1782 -141 1796.5 -136Q1811 -131 1829 -131L1858 -131L1858 -27L1831 0Q1793 0 1765 -6Q1737 -12 1715 -26Q1693 -40 1675.5 -63.5Q1658 -87 1642 -123L1638 -122Q1627 -56 1596.5 -28Q1566 0 1502 0Z';
const END = 1858, GAP = 1760, W = END + GAP + 640, R = 98, Y = -65, T = 131, A = 165, H = 22;
const STRING = `M${END - 30} 0H${END}C${END + A * .6} 0 ${END + A * .5} ${Y + H} ${END + A} ${Y + H}H${END + GAP - A}C${END + GAP - A * .5} ${Y + H} ${END + GAP - A * .6} 0 ${END + GAP - 27} 0L${END + GAP} 0V${-T}H${END + GAP - 27}C${END + GAP - A * .6} ${-T} ${END + GAP - A * .5} ${Y - H} ${END + GAP - A} ${Y - H}H${END + A}C${END + A * .5} ${Y - H} ${END + A * .6} ${-T} ${END} ${-T}H${END - 30}Z`;
const at = i => END + GAP - A * .95 - R - (GAP - A * 1.9 - 2 * R) * i / 6;

/* before there is a plan the week is empty and only today is marked */
export function Mark({ s, now, className }) {
  const days = s.plan ? week(s.plan, s.marks, now).map(d => d.mark === 'ok' ? 'ok' : d.mark === 'slip' ? 'slip' : d.today ? 'now' : 'no') : Array.from({ length: 7 }, (_, i) => i === new Date(now).getDay() ? 'now' : 'no');
  return <svg className={cx('mark', className)} viewBox={`-10 -770 ${W + 20} 1030`} aria-hidden="true" direction="ltr">
    <path d={REST} /><path d={STRING} className="mark-string" /><path d={JEEM} transform={`translate(${END + GAP} 0)`} /><circle cx={END + GAP + 318} cy="150" r="82" className="mark-dot" />
    {days.map((d, i) => <g key={i} style={{ '--i': i }}><circle cx={at(i)} cy={Y} r={d === 'ok' ? R : d === 'slip' ? R - 20 : d === 'now' ? R - 18 : R * .8} data-is={d} /></g>)}
  </svg>;
}

/* the same name on a canvas, with the beads at rest */
export function drawMark(c, x, y, w, colour, green) {
  const k = w / (W + 20), dot = (cx, cy, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); };
  c.save(); c.translate(x, y); c.scale(k, k); c.translate(10, 770); c.fillStyle = colour; c.fill(new Path2D(REST)); c.fill(new Path2D(STRING)); c.save(); c.translate(END + GAP, 0); c.fill(new Path2D(JEEM)); c.restore();
  dot(END + GAP + 318, 150, 82, green); for (let i = 0; i < 7; i++) dot(at(i), Y, R, green); c.restore();
}
