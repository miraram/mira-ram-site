// Home: the scroll drives everything. Intro text, then one long ride (tunnel -> a paper plane that unfolds into
// the portrait page -> message -> signature), then the Editions: in "Expo mode" the page lies on a road that curves
// away over a black blueprint; in "Simple mode" it reads as a plain page.
import { grain } from '../kit/grain.js';
import { createTunnel } from './tunnel.js';
import { createPortrait } from './portrait.js';
import { createPlane } from './plane.js';
import { createGraph } from './graph.js';
import { createScene } from './scene.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), span = (x, a, b) => clamp((x - a) / (b - a)), ease = (x) => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
const safe = (fn, what) => { try { return fn(); } catch (e) { console.warn(what + ' unavailable:', e); return null; } };
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ride = $('#ride'), hero = $('#hero'), sig = $('#sig'), lab = $('.msg .lab'), words = $$('.msg .say span'), nameSpans = $$('.name span');
const tunnelCv = $('#tunnel');
const editions = $('#work'), bar = $('#bar'), chapters = $$('.chapter'), cover = $('.cover'), side = $$('.side a'), body = $('.ed-body'), stage = $('.chapters');
if (matchMedia('(hover: none)').matches) { $('.hint-m').textContent = 'Touch to reveal'; const tp = $('.tap'); if (tp) tp.textContent = 'Tap the plane'; }
safe(() => grain($('#grain'), { amount: 0.9, size: 260, scale: 1.3 }), 'Grain');

const portrait = safe(() => createPortrait($('#portrait')), 'Portrait');
const graph = safe(() => createGraph($('#graph')), 'Graph');
let tunnel = null;
createTunnel($('#tunnel')).then((t) => { tunnel = t; update(); }).catch((e) => console.warn('Tunnel unavailable:', e));

// ---- colour themes for the portrait stage: the big name, and the sweater that shows through the glass ----
const GLASS = '#bfe3ff';
const THEMES = [
  { id: 'mono', label: 'Black', name: '#111111', sweater: '#ff5a6e', bg: '#efefed', mono: true },
  { id: 'cobalt', label: 'Cobalt + coral', name: '#2a3bff', sweater: '#ff5a6e' },
  { id: 'tangerine', label: 'Tangerine + cobalt', name: '#ff5a1f', sweater: '#2a3bff' },
  { id: 'forest', label: 'Forest + butter', name: '#0d6b4f', sweater: '#ffd23f' },
  { id: 'magenta', label: 'Magenta + mint', name: '#d6177a', sweater: '#19c79a' },
  { id: 'lilac', label: 'Lilac + tomato', name: '#a996ff', sweater: '#ff4d2e' },
];
const swatches = $('#themes');
function setTheme(id) {
  const t = THEMES.find((x) => x.id === id) || THEMES[0];
  hero.style.setProperty('--name', t.name); hero.classList.toggle('mono', !!t.mono);
  if (portrait) portrait.theme({ glass: GLASS, sweater: t.sweater, name: t.name, bg: t.bg || '#edefea' });
  $$('button', swatches).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === t.id)));
  store.set('mira-theme3', t.id);
}
THEMES.forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = t.id; b.title = b.ariaLabel = t.label;
  b.style.background = `linear-gradient(135deg, ${t.name} 0 50%, ${t.sweater} 50% 100%)`; b.addEventListener('click', () => setTheme(t.id)); swatches.append(b); });
setTheme(store.get('mira-theme3'));

// ---- the paper plane at the end of the tunnel: it hovers, and unfolds into the page when pressed (or scrolled past) ----
const flight = $('#flight'), planeBtn = $('#plane');
// The plane itself is drawn in 3D by plane.js: a sheet that really folds. The button is only the place you press.
const planeCv = document.createElement('canvas'); planeCv.id = 'planeCv'; planeCv.setAttribute('aria-hidden', 'true'); flight.prepend(planeCv);
const plane = safe(() => createPlane(planeCv), 'Plane');
let flightOn = false, unfold = 0, grow = 0, arrive = 0, opening = true;   // opening: the first page folding up, before the tunnel
function drawPlane(now) {
  if (flightOn) requestAnimationFrame(drawPlane);
  if (!plane) return;
  const paper = opening ? [250, 250, 250] : hero.classList.contains('mono') ? [239, 239, 237] : [237, 239, 234];
  plane.draw({ fold: 1 - unfold, grow, arrive, t: still ? 0 : now / 1000, paper, ahead: opening });
}
// pressing the plane plays the rest of the transition by itself, by carrying the scroll to the portrait page
let auto = 0;
function glide(to, ms) {
  if (still) { scrollTo(0, to); return; }
  const from = scrollY, t0 = performance.now(), id = ++auto;
  // while it plays, the wheel and touch are held: leftover trackpad momentum used to cancel the unfolding at once
  const hold = (e) => e.preventDefault(), opts = { passive: false };
  const stop = () => { auto++; removeEventListener('wheel', hold, opts); removeEventListener('touchmove', hold, opts); };
  addEventListener('wheel', hold, opts); addEventListener('touchmove', hold, opts);
  (function step(now) { if (id !== auto) return; const k = clamp((now - t0) / ms); scrollTo(0, mix(from, to, k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k))); if (k < 1) requestAnimationFrame(step); else stop(); })(t0);
}
const rideAt = (f) => ride.getBoundingClientRect().top + scrollY + innerHeight * 11.5 * f;      // the ride is 12.5 screens long when open
// Until the plane is pressed the page ends at the plane: nothing unfolds by scrolling alone.
let opened = false;
function open() { if (opened) return; opened = true; document.documentElement.classList.remove('locked'); if (expo) measure(); update(); }
document.documentElement.classList.add('locked');
// Pressing the plane plays the unfolding on a clock, not on the scroll, so nothing about the scroll can break it:
// the plane opens flat, the sheet grows over the screen, and only then does the page move on to the portrait.
let playing = false;
function unfoldNow() {
  if (playing) return; playing = true; flight.classList.remove('ready');
  const hold = (e) => e.preventDefault(), opts = { passive: false }; addEventListener('wheel', hold, opts); addEventListener('touchmove', hold, opts);
  const t0 = performance.now(), ms = still ? 1 : 3200;
  (function step(now) {
    const k = clamp((now - t0) / ms); arrive = 1; unfold = span(k, 0, 0.72); grow = ease(span(k, 0.66, 1));
    if (k < 1) { requestAnimationFrame(step); return; }
    drawPlane(now); open(); scrollTo({ top: rideAt(0.69), behavior: 'instant' });
    playing = false; removeEventListener('wheel', hold, opts); removeEventListener('touchmove', hold, opts); update();
  })(t0);
}
planeBtn.addEventListener('click', unfoldNow);
planeBtn.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') unfoldNow(); });   // a tap on a moving target does not always become a click

// ---- Editions, Expo mode: every heading, row of cards and note becomes a strip of road ----
const items = $$('.ch-head, .card, .notes, .foot, .last-out', stage);
const wide = () => innerWidth >= 900 && matchMedia('(pointer: fine)').matches;
const LEAD = 300, A0 = 80, A1 = 4;                    // where on the road you read; how flat the ground lies near you and far away (degrees)
let expo = false, road = null, blueprint = null, leads = null, ground = null, strips = [], total = 0;
const modeBtn = $('#mode');

// The ground's side view: nearly flat under you, sweeping up like a ramp into the distance. That curve is what makes
// the road flare out towards the bottom of the screen. Positions along it are worked out once.
const STEP = 10, U0 = -3000, U1 = 9000, PY = [], PZ = [];
{ const angle = (u) => mix(A0, A1, ease(span(u, -900, 1900))) * Math.PI / 180; let y = 0, z = 0; const i0 = -U0 / STEP;
  PY[i0] = PZ[i0] = 0;
  for (let i = i0 + 1; i <= (U1 - U0) / STEP; i++) { const a = angle(U0 + (i - 0.5) * STEP); y -= Math.cos(a) * STEP; z -= Math.sin(a) * STEP; PY[i] = y; PZ[i] = z; }
  y = z = 0; for (let i = i0 - 1; i >= 0; i--) { const a = angle(U0 + (i + 0.5) * STEP); y += Math.cos(a) * STEP; z += Math.sin(a) * STEP; PY[i] = y; PZ[i] = z; } }
const at = (u) => { const f = clamp((u - U0) / STEP, 0, PY.length - 1.001), i = Math.floor(f), k = f - i; return [mix(PY[i], PY[i + 1], k), mix(PZ[i], PZ[i + 1], k)]; };

function nodes(label, seed) {                           // the little node map that lies on the road beside each chapter title
  let s = seed * 7919 + 13; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pts = Array.from({ length: 13 }, () => [40 + r() * 320, 20 + r() * 220]); let out = '';
  pts.forEach(([x, y], i) => { out += `<line x1="200" y1="130" x2="${x.toFixed(0)}" y2="${y.toFixed(0)}"/>`; if (i % 3 === 0) { const [a, b] = pts[(i + 5) % 13]; out += `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${a.toFixed(0)}" y2="${b.toFixed(0)}" opacity=".5"/>`; } });
  pts.forEach(([x, y], i) => { out += i % 4 === 1 ? `<rect x="${(x - 9).toFixed(0)}" y="${(y - 9).toFixed(0)}" width="18" height="18" fill="#fff" stroke="none"/>` : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6" fill="#fff" stroke="none"/>`; });
  return `<svg class="nodes" viewBox="0 0 400 260" aria-hidden="true">${out}<rect x="193" y="123" width="14" height="14" fill="#fff" stroke="none"/><rect x="${188 - label.length * 7.4}" y="119" width="${label.length * 7.4 + 14}" height="22" fill="#1d2ad1" stroke="none"/><text x="${195 - label.length * 7.4}" y="135">${label}</text></svg>`;
}
function backdrop() {                                   // fixed behind the ground: long sweeping arcs
  let g = '';
  g += `<path d="M330 -40Q120 330 -60 520" stroke-width="2.4" opacity=".55"/><path d="M1010 60Q1120 330 1420 560" stroke-width="2.6" opacity=".6"/><path d="M1130 -20Q1250 240 1480 380" opacity=".25"/><path d="M420 -30Q240 250 -40 380" opacity=".22"/>`;
  return `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="1.1">${g}</g><text x="560" y="262">y(t) = A · sin(ωt + φ)</text></svg>`;
}
// Small isometric line drawings that stand on the ground beside the road, each with a dimension, like notes on a blueprint.
const iso = (x, y, z) => [(x - y) * 0.866, (x + y) * 0.5 - z];
const pth = (pts, close = true) => 'M' + pts.map((p) => iso(...p).map((v) => v.toFixed(1)).join(' ')).join('L') + (close ? 'z' : '');
const box = (x, y, z, w, d, h) => pth([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]) + pth([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]]) + pth([[x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]]);
const rectTop = (x, y, z, w, d) => pth([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]]);          // a rectangle lying flat
const rectFront = (x, y, z, w, h) => pth([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]]);        // on a face that looks down-left
const rectSide = (x, y, z, d, h) => pth([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]]);         // on a face that looks down-right
const seg = (...pts) => pth(pts, false);
const ring = (x, y, z, r) => { const [X, Y] = iso(x, y, z), a = (r * 1.2247).toFixed(1), b = (r * 0.7071).toFixed(1); return `M${(X - r * 1.2247).toFixed(1)} ${Y.toFixed(1)}a${a} ${b} 0 1 0 ${(r * 2.4494).toFixed(1)} 0a${a} ${b} 0 1 0 ${(-r * 2.4494).toFixed(1)} 0`; };
const tube = (x, y, z, r, h, r2 = r) => {               // an upright cylinder, or a cone when the top radius differs
  const [X, Y] = iso(x, y, z), [, Y2] = iso(x, y, z + h), a = r * 1.2247, a2 = r2 * 1.2247;
  return ring(x, y, z + h, r2) + `M${(X - a).toFixed(1)} ${Y.toFixed(1)}a${a.toFixed(1)} ${(r * 0.7071).toFixed(1)} 0 0 0 ${(a * 2).toFixed(1)} 0` + `M${(X - a).toFixed(1)} ${Y.toFixed(1)}L${(X - a2).toFixed(1)} ${Y2.toFixed(1)}M${(X + a).toFixed(1)} ${Y.toFixed(1)}L${(X + a2).toFixed(1)} ${Y2.toFixed(1)}`;
};
const rows = (q, n, inset = 0.14) => { let d = ''; for (let i = 1; i <= n; i++) { const t = i / (n + 1), e = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u), l = e(q[0], q[3], t), r = e(q[1], q[2], t); d += seg(e(l, r, inset), e(l, r, 1 - inset * (1 + (i % 3) * 0.9))); } return d; };
const lattice = (x, y, z, w, d, n) => { let o = ''; for (let i = 1; i < n; i++) o += seg([x + w * i / n, y, z], [x + w * i / n, y + d, z]) + seg([x, y + d * i / n, z], [x + w, y + d * i / n, z]); return o; };
// Each sketch: [main lines, fine detail, dashed hidden lines, dimensions as [from, to, label]]
const SKETCH = [
  () => {                                               // desk: laptop with a page on screen, drawers, mug, lamp
    const scr = [[20, 12, 47], [60, 12, 47], [60, 5, 76], [20, 5, 76]];
    return [box(0, 0, 40, 104, 56, 4) + box(4, 4, 0, 4, 4, 40) + box(4, 48, 0, 4, 4, 40) + box(66, 6, 10, 34, 46, 30) + box(20, 14, 44, 40, 28, 2) + pth(scr) + tube(80, 34, 44, 5.5, 10) + tube(94, 10, 44, 5, 2) + seg([94, 10, 46], [94, 10, 68], [84, 18, 78]) + tube(84, 18, 72, 9, 7, 3),
      rows(scr, 5) + lattice(23, 17, 46, 34, 14, 6) + rectTop(31, 33, 46, 18, 7) + rectFront(69, 52, 27, 28, 10) + rectFront(69, 52, 13, 28, 11) + seg([80, 52, 32], [86, 52, 32]) + seg([80, 52, 18], [86, 52, 18]) + ring(80, 34, 52, 3.5) + rectSide(100, 12, 14, 36, 22),
      seg([4, 4, 0], [100, 4, 0]) + seg([4, 4, 0], [4, 52, 0]),
      [[[0, 62, 40], [104, 62, 40], '1.2 m'], [[110, 0, 0], [110, 0, 44], '0.7 m']]];
  },
  () => {                                               // 3D printer: frame, gantry, bed, spool, a part half printed
    return [box(0, 0, 0, 70, 70, 7) + seg([4, 4, 7], [4, 4, 84], [66, 4, 84], [66, 4, 7]) + seg([4, 66, 7], [4, 66, 84], [66, 66, 84], [66, 66, 7]) + seg([4, 4, 84], [4, 66, 84]) + seg([66, 4, 84], [66, 66, 84]) + box(14, 14, 16, 42, 42, 3) + box(4, 30, 58, 62, 5, 5) + box(30, 28, 50, 10, 9, 9) + tube(35, 32.5, 44, 1.6, 6, 3) + tube(35, 4, 88, 12, 6) + tube(35, 35, 19, 7, 16, 5),
      lattice(14, 14, 19, 42, 42, 6) + ring(35, 4, 94, 5) + ring(35, 35, 23, 6.5) + ring(35, 35, 27, 6) + ring(35, 35, 31, 5.5) + rectFront(8, 70, 1.5, 18, 4) + seg([30, 70, 3.5], [40, 70, 3.5]) + seg([35, 4, 88], [35, 20, 62], [35, 30, 60]) + seg([4, 4, 30], [4, 66, 30]) + seg([66, 4, 30], [66, 66, 30]),
      seg([35, 35, 19], [35, 35, 7]),
      [[[0, 76, 0], [70, 76, 0], '0.4 m'], [[76, 70, 0], [76, 70, 84], '0.5 m']]];
  },
  () => {                                               // competition robot: chassis, wheels, arm, sensor, a field tile under it
    const wheel = (x, y) => box(x, y, 2, 6, 14, 14);
    return [box(-10, -10, 0, 90, 76, 1) + box(4, 8, 9, 58, 40, 12) + wheel(-3, 6) + wheel(-3, 34) + wheel(62, 6) + wheel(62, 34) + box(14, 16, 21, 30, 22, 9) + seg([30, 28, 30], [30, 28, 62], [58, 28, 74]) + seg([33, 28, 30], [33, 28, 60], [60, 28, 71]) + box(56, 24, 70, 12, 9, 5) + tube(18, 40, 30, 3, 5),
      lattice(-10, -10, 1, 90, 76, 5) + rectSide(68, 8, 5, 10, 8) + rectSide(68, 36, 5, 10, 8) + rectFront(8, 48, 12, 16, 6) + rectFront(30, 48, 12, 26, 6) + ring(30, 28, 46, 2.4) + ring(30, 28, 62, 2.4) + rows([[16, 18, 30], [42, 18, 30], [42, 36, 30], [16, 36, 30]], 3, 0.1) + seg([58, 28, 74], [70, 28, 80]) + seg([58, 28, 74], [70, 28, 68]),
      seg([4, 8, 9], [4, 8, 0]) + seg([62, 8, 9], [62, 8, 0]),
      [[[4, 56, 9], [62, 56, 9], '0.45 m'], [[86, 28, 0], [86, 28, 74], '0.4 m']]];
  },
  () => {                                               // printed below-knee leg: socket, lattice pylon, foot, on a stand
    let lat = ''; for (let i = 0; i < 6; i++) lat += seg([24 - 4.5, 20, 30 + i * 6], [24 + 4.5, 20, 36 + i * 6]) + seg([24 + 4.5, 20, 30 + i * 6], [24 - 4.5, 20, 36 + i * 6]);
    return [box(0, 0, 0, 52, 40, 4) + box(10, 6, 4, 34, 26, 8) + pth([[10, 32, 12], [44, 32, 12], [40, 26, 18], [14, 26, 18]]) + tube(24, 20, 18, 4.5, 48) + tube(24, 20, 66, 6, 4) + tube(24, 20, 70, 9, 34, 14),
      lat + ring(24, 20, 78, 9.8) + ring(24, 20, 88, 11.4) + ring(24, 20, 96, 12.7) + ring(24, 20, 104, 11) + rectFront(4, 40, 0.8, 14, 2.4) + seg([14, 6, 12], [40, 6, 12]) + seg([44, 10, 12], [44, 28, 12]),
      seg([24, 20, 18], [24, 20, 4]),
      [[[58, 40, 0], [58, 40, 104], '0.5 m'], [[10, 44, 4], [44, 44, 4], '0.24 m']]];
  },
  () => {                                               // music stand with a score, and a viola case leaning beside it
    const sheet = [[6, 30, 62], [46, 30, 62], [46, 22, 92], [6, 22, 92]];
    return [seg([26, 26, 0], [26, 26, 64]) + seg([26, 26, 8], [8, 40, 0]) + seg([26, 26, 8], [44, 40, 0]) + seg([26, 26, 8], [26, 6, 0]) + pth(sheet) + seg([4, 31, 60], [48, 31, 60]) + box(60, 4, 0, 22, 60, 12) + pth([[60, 4, 12], [82, 4, 12], [82, 64, 12], [60, 64, 12]]),
      rows(sheet, 9, 0.08) + seg([26, 26, 62], [26, 26, 92]) + seg([66, 64, 3], [66, 64, 9]) + seg([76, 64, 3], [76, 64, 9]) + rectSide(82, 26, 4, 12, 4) + seg([60, 34, 12], [82, 34, 12]) + ring(71, 18, 12, 7) + ring(71, 48, 12, 9) + seg([71, 25, 12], [71, 39, 12]),
      seg([8, 40, 0], [44, 40, 0]),
      [[[52, 30, 0], [52, 30, 92], '1.1 m'], [[60, 70, 0], [82, 70, 0], '0.3 m']]];
  },
  () => {                                               // workstation: monitor with two folded shapes on it, keyboard, tower
    const scr = [[4, 12, 22], [66, 12, 22], [66, 12, 62], [4, 12, 62]];
    return [box(22, 4, 0, 26, 16, 2) + box(32, 9, 2, 6, 5, 18) + pth(scr) + pth(scr.map(([x, , z]) => [x, 9, z])) + seg([4, 12, 62], [4, 9, 62]) + seg([66, 12, 62], [66, 9, 62]) + seg([66, 12, 22], [66, 9, 22]) + box(8, 30, 0, 50, 16, 2) + box(78, 2, 0, 18, 40, 46) + tube(68, 40, 0, 4, 2),
      lattice(10, 32, 2, 46, 12, 7) + seg([12, 12, 34], [18, 12, 46], [26, 12, 38], [30, 12, 50], [36, 12, 40]) + seg([14, 12, 30], [22, 12, 36], [28, 12, 30], [34, 12, 34]) + seg([46, 12, 36], [50, 12, 46], [56, 12, 40], [60, 12, 48]) + ring(42, 12, 40, 1.6) + rectSide(96, 8, 30, 28, 10) + rectSide(96, 8, 18, 28, 8) + seg([96, 12, 8], [96, 32, 8]) + ring(96, 36, 42, 1.5) + rows([[6, 12, 24], [64, 12, 24], [64, 12, 28], [6, 12, 28]], 1, 0.05),
      seg([22, 4, 0], [48, 4, 0]),
      [[[4, 50, 0], [58, 50, 0], '0.6 m'], [[102, 42, 0], [102, 42, 46], '0.45 m']]];
  },
  () => {                                               // shipping: stacked boxes with tape and labels, and a plant
    const leaf = (a, r, h) => { const x = 74 + Math.cos(a) * r, y = 22 + Math.sin(a) * r; return seg([74, 22, 22], [74 + Math.cos(a) * r * 0.5, 22 + Math.sin(a) * r * 0.5, 22 + h * 0.8], [x, y, 22 + h]) + seg([74, 22, 22], [74 + Math.cos(a + 0.5) * r * 0.5, 22 + Math.sin(a + 0.5) * r * 0.5, 22 + h * 0.6], [x, y, 22 + h]); };
    return [box(0, 0, 0, 46, 46, 34) + box(6, 6, 34, 30, 30, 24) + box(14, 12, 58, 16, 16, 12) + tube(74, 22, 0, 8, 22, 11) + leaf(0.4, 14, 26) + leaf(2.2, 16, 30) + leaf(3.9, 12, 34) + leaf(5.3, 15, 22),
      seg([23, 0, 34], [23, 46, 34], [23, 46, 0]) + seg([21, 6, 58], [21, 36, 58], [21, 36, 34]) + rectFront(28, 46, 12, 14, 10) + rows([[28, 46, 12], [42, 46, 12], [42, 46, 22], [28, 46, 22]], 3, 0.12) + rectSide(46, 8, 18, 14, 8) + rectFront(10, 36, 40, 10, 7) + ring(74, 22, 18, 10.3) + seg([22, 12, 70], [22, 28, 70]),
      seg([0, 0, 0], [46, 0, 0]),
      [[[0, 52, 0], [46, 52, 0], '0.4 m'], [[52, 46, 0], [52, 46, 34], '0.3 m'], [[88, 22, 0], [88, 22, 22], '0.1 m']]];
  },
];
function sketch(k) {
  const [main, fine, hidden, dims] = SKETCH[k]();
  let d = '', t = '';
  for (const [a, b, label] of dims) {                    // a dimension line with end ticks and its measurement
    const [x0, y0] = iso(...a), [x1, y1] = iso(...b), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * 3, ny = (x1 - x0) / l * 3;
    d += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}M${(x0 - nx).toFixed(1)} ${(y0 - ny).toFixed(1)}L${(x0 + nx).toFixed(1)} ${(y0 + ny).toFixed(1)}M${(x1 - nx).toFixed(1)} ${(y1 - ny).toFixed(1)}L${(x1 + nx).toFixed(1)} ${(y1 + ny).toFixed(1)}`;
    t += `<text x="${((x0 + x1) / 2 + 4).toFixed(1)}" y="${((y0 + y1) / 2 + 9).toFixed(1)}">${label}</text>`;
  }
  return `<svg class="doo" viewBox="-70 -110 200 200" aria-hidden="true"><path d="${main}"/><path class="fine" d="${fine}"/><path class="hid" d="${hidden}"/><path class="dim" d="${d}"/>${t}</svg>`;
}
function buildRoad() {
  road = document.createElement('div'); road.className = 'road';
  blueprint = document.createElement('div'); blueprint.className = 'blueprint'; blueprint.innerHTML = backdrop();
  ground = document.createElement('canvas'); ground.className = 'ground'; ground.setAttribute('aria-hidden', 'true');
  leads = document.createElement('div'); leads.className = 'leads'; leads.innerHTML = '<svg aria-hidden="true"><path/><path/></svg>';
  const home = (el) => { const ph = document.createComment('home'); el.before(ph); el._home = ph; };
  items.forEach(home);
  chapters.forEach((ch, ci) => {
    const strip = (cls, els) => {
      const el = document.createElement('section'); el.className = 'strip ' + cls;
      for (const k of ['chap', 'chap2', 'acc']) el.style.setProperty('--' + k, ch.dataset[k]);
      el.innerHTML = '<span class="tick l"></span><span class="tick r"></span><div class="in"></div>';
      road.append(el); const s = { el, ch, els, inner: el.lastChild, top: 0, h: 0 }; strips.push(s); return s;
    };
    const title = $('.ch-head h2', ch), name = title.textContent.trim();
    // the title gets real thickness (copies of the letters stacked behind the face) and a shadow that lies on the ground
    title.innerHTML = `<span class="face">${name}</span>` + Array.from({ length: 7 }, (_, i) => `<span class="ex" style="--i:${i + 1}" aria-hidden="true">${name}</span>`).join('') + `<span class="sh" aria-hidden="true">${name}</span>`;
    const h = strip('s-head', [$('.ch-head', ch)]);
    h.el.insertAdjacentHTML('afterbegin', `${nodes(side[ci] ? side[ci].textContent.trim() : name, ci + 1)}<span class="edge l">${side[ci] ? side[ci].textContent.trim() : ''}</span><span class="edge r">${side[ci] ? side[ci].textContent.trim() : ''}</span>`);
    let pair = [];
    const flush = () => { if (pair.length) strip('s-row', pair); pair = []; };
    for (const c of $$('.card', ch)) { if (c.classList.contains('wide')) { flush(); strip('s-row one', [c]); } else { pair.push(c); if (pair.length === 2) flush(); } }
    flush();
    for (const sel of ['.notes', '.foot', '.last-out']) { const el = $(sel, ch); if (el) strip('s-note', [el]); }
  });
  // sketches on the ground at both sides, further out on some strips than others
  strips.forEach((s, i) => { for (const side of ['l', 'r']) { if ((i + (side === 'l' ? 0 : 1)) % 2 && !s.el.classList.contains('s-head')) continue;
    s.el.insertAdjacentHTML('afterbegin', sketch((i * 3 + (side === 'l' ? 0 : 4)) % SKETCH.length)); const d = s.el.firstChild; d.classList.add(side); d.style.setProperty('--x', `${90 + ((i * 97 + (side === 'l' ? 0 : 53)) % 5) * 85}px`); d.style.setProperty('--s', `${250 + (i * 37 % 4) * 45}px`); } });
  // each card gets a label standing at the edge of the road, like a callout on a drawing
  strips.forEach((s) => s.els.forEach((c, i) => { if (!c.classList.contains('card')) return; const p = document.createElement('p'); p.className = 'call ' + (s.els.length > 1 && i === 0 ? 'l' : 'r'); p.textContent = $('h3', c).textContent.trim(); s.el.append(p); c._call = p; }));
}
function measure() {
  let y = 0;
  for (const s of strips) { s.top = y; s.h = s.el.offsetHeight; y += s.h; s.rgb = [1, 3, 5].map((k) => parseInt(s.ch.dataset.chap.slice(k, k + 2), 16)); s.el.style.setProperty('--t', `${-s.top}px`); s.el.querySelectorAll('.tick').forEach((t) => { t.textContent = String(Math.round(s.top / 50) * 50); });
    s.els.forEach((c) => { if (c._call) c._call.style.top = `${c.offsetTop + 30}px`; }); }
  total = y; body.style.height = `${total - LEAD + 260 + innerHeight}px`;
}
function setMode(on, keep = true) {
  const at0 = keep ? currentItem() : -1;
  expo = on && wide(); editions.classList.toggle('expo', expo);
  if (expo) {
    if (!road) buildRoad();
    stage.append(blueprint, ground, road, leads); strips.forEach((s) => s.els.forEach((el) => s.inner.append(el))); measure();
  } else if (road) {
    items.forEach((el) => el._home.after(el)); road.remove(); blueprint.remove(); leads.remove(); ground.remove(); body.style.height = '';
  }
  modeBtn.querySelector('span').textContent = expo ? 'Simple mode' : 'Expo mode'; modeBtn.setAttribute('aria-pressed', String(expo));
  if (at0 >= 0) goItem(at0, 'auto');
  update();
}
const bodyTop = () => body.getBoundingClientRect().top + scrollY;
const stripOf = (el) => strips.find((s) => s.els.includes(el));
function currentItem() {
  if (body.getBoundingClientRect().top > innerHeight * 0.5) return -1;
  if (expo) { const ref = scrollY - bodyTop() + LEAD - 120, s = strips.find((x) => x.top + x.h > ref) || strips[strips.length - 1]; return items.indexOf(s.els[0]); }
  let best = 0; items.forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight * 0.4) best = i; }); return best;
}
function goItem(i, behavior = 'smooth') {
  let y;
  if (expo) { const s = stripOf(items[i]); y = bodyTop() + s.top + (s.el.classList.contains('s-head') ? s.h + 220 : Math.min(s.h, 420)) - LEAD; }
  else y = items[i].getBoundingClientRect().top + scrollY - 80;
  scrollTo({ top: y, behavior: still ? 'auto' : behavior });
}
modeBtn.addEventListener('click', () => { setMode(!expo); store.set('mira-mode', expo ? 'expo' : 'simple'); });
document.addEventListener('click', (e) => {              // chapter links work in both modes
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  if (a.getAttribute('href') !== '#top') open();
  const ch = chapters.find((c) => '#' + c.id === a.getAttribute('href')); if (!ch || !expo) return;
  e.preventDefault(); goItem(items.indexOf($('.ch-head', strips.find((s) => s.ch === ch).el))); history.replaceState(null, '', a.getAttribute('href'));
});

// The ground itself is painted on a canvas: the road as one smooth curved ribbon, and graph paper bending away on
// both sides. Each point of the ground is put on screen with the same perspective the page's 3D strips use.
function paintGround(ref, vh, Y0) {
  const w = stage.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
  if (ground.width !== Math.round(w * dpr) || ground.height !== Math.round(vh * dpr)) { ground.width = Math.round(w * dpr); ground.height = Math.round(vh * dpr); }
  const g = ground.getContext('2d'), cs = getComputedStyle(stage), P = parseFloat(cs.perspective) || 900, [ox, oy] = cs.perspectiveOrigin.split(' ').map(parseFloat);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, vh);
  const half = strips[0].el.offsetWidth / 2, cx = w / 2, FAR = 5200, NEAR = -1400, D = 20, OUT = 2600;
  const pt = (u, x) => { const [by, bz] = at(u), k = P / (P - Math.min(bz, P - 60)); return [ox + (cx + x - ox) * k, oy + (Y0 + by - oy) * k]; };
  const fogAt = (u) => clamp((u - 1500) / 3400);
  // graph paper: lines across the ground every 50 units of road, heavier every 250, and lines running with the road
  g.lineWidth = 1;
  for (let pos = Math.ceil((ref - FAR) / 50) * 50; pos <= ref - NEAR; pos += 50) {
    const u = ref - pos, big = pos % 250 === 0, a = (big ? 0.34 : 0.14) * (1 - fogAt(u) * 0.8);
    g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.beginPath();
    for (const sd of [-1, 1]) { const p = pt(u, sd * half), q = pt(u, sd * (half + OUT)); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); }
    g.stroke();
  }
  for (let x = 50; x <= OUT; x += 50) {
    const big = x % 250 === 0;
    for (const sd of [-1, 1]) for (let u = FAR; u > NEAR; u -= 200) {     // in short runs so the lines can fade with distance
      g.strokeStyle = `rgba(255,255,255,${((big ? 0.34 : 0.14) * (1 - fogAt(u - 100) * 0.8)).toFixed(3)})`; g.beginPath();
      for (let v = u; v >= u - 200; v -= D) { const p = pt(v, sd * (half + x)); if (v === u) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }
      g.stroke();
    }
  }
  // the road, far to near, in the colour of whichever chapter lies there
  let si = strips.length - 1;
  for (let u = FAR; u > NEAR; u -= D) {
    const pos = ref - u + D / 2; if (pos < 0 || pos > total) continue;
    while (si > 0 && strips[si].top > pos) si--; while (si < strips.length - 1 && strips[si].top + strips[si].h < pos) si++;
    const f = fogAt(u) * 0.7, c = strips[si].rgb.map((v) => Math.round(v * (1 - f)));
    const a = pt(u, -half), b = pt(u, half), d = pt(u - D, half), e = pt(u - D, -half);
    g.fillStyle = g.strokeStyle = `rgb(${c.join(',')})`; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath(); g.fill(); g.stroke();
  }
  // a bright hairline along both edges of the road
  for (const sd of [-1, 1]) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); let first = true;
    for (let u = FAR; u > NEAR; u -= D) { const pos = ref - u; if (pos < 0 || pos > total) continue; const p = pt(u, sd * half); if (first) { g.moveTo(p[0], p[1]); first = false; } else g.lineTo(p[0], p[1]); }
    g.stroke(); }
}

function drive() {                                       // place every strip on the curve for the current scroll
  const vh = innerHeight, ref = scrollY - bodyTop() + LEAD, Y0 = vh * 0.66; let cur = strips[0]; const seen = [];
  for (const s of strips) {
    const ub = ref - (s.top + s.h), ut = ref - s.top, [ty, tz] = at(ut);
    if (tz > 780 || ub > 5200) { s.el.style.visibility = 'hidden'; continue; }
    if (s.top + s.h * 0.4 < ref) cur = s;
    const [by, bz] = at(ub), len = Math.hypot(ty - by, tz - bz), a = Math.atan2(bz - tz, by - ty) * 180 / Math.PI, fog = clamp((ub - 1500) / 3400);
    s.el.style.visibility = 'visible'; s.el.style.setProperty('--a', a.toFixed(2) + 'deg');
    s.el.style.transform = `translate3d(0, ${(Y0 + by - s.h).toFixed(1)}px, ${bz.toFixed(1)}px) rotateX(${a.toFixed(2)}deg) scaleY(${(len / s.h).toFixed(4)})`;
    s.el.style.setProperty('--fog', (fog * 70).toFixed(1) + '%'); s.el.style.setProperty('--wo', (1 - fog * 0.75).toFixed(2));
    if (ub < 700 && ut > -500) seen.push(s);
  }
  paintGround(ref, vh, Y0);
  // thin lines from the index to the cards in front of you, as on a marked-up drawing
  const dot = $(`.side a[href="#${cur.ch.id}"] i`), paths = $$('path', leads), box = stage.getBoundingClientRect();
  const cards = seen.flatMap((s) => s.els.filter((c) => c.classList.contains('card')).slice(0, 1)).map((c) => $('h3', c).getBoundingClientRect()).filter((r) => r.top > vh * 0.2 && r.top < vh * 0.92).slice(-2);
  paths.forEach((p, i) => { const r = cards[i];
    if (!r || !dot) { p.setAttribute('d', ''); return; }
    const d = dot.getBoundingClientRect(), x0 = d.right + 4 - box.left, y0 = d.top + d.height / 2 - box.top, x1 = r.left - 10 - box.left, y1 = r.top + r.height / 2 - box.top;
    p.setAttribute('d', `M${x0.toFixed(0)} ${y0.toFixed(0)}C${(x0 + (x1 - x0) * 0.45).toFixed(0)} ${y0.toFixed(0)} ${(x0 + (x1 - x0) * 0.4).toFixed(0)} ${y1.toFixed(0)} ${x1.toFixed(0)} ${y1.toFixed(0)}`); });
  return cur.ch;
}

// The ride, as fractions of its full scroll length:
//   0 .. .085  the first page shrinks to a sheet, folds into a paper plane and flies into the tunnel
//   .065 .. .40 through the tunnel            .38 .. .43  out into white, then a stretch of empty white
//   .455 .. .50 the paper plane flies up      .51         it waits here: the page goes no further until it is pressed
//   pressed: .51 .. .58 it unfolds            .56 .. .62  the sheet fills the screen
//   .60 .. .67 the name and the portrait arrive on the sheet   .67 .. .78  the portrait, yours to play with
//   .78 .. .87 the stage darkens and the drawing pulls back
//   .81 .. .92 the message, word by word      .91 .. .98  the signature
let named = false;
function update() {
  const vh = innerHeight, r = ride.getBoundingClientRect(), p = clamp(-r.top / (vh * 11.5));
  const near = r.top < vh * 1.2 && r.bottom > -vh * 0.2;
  const land = ease(span(p, 0.61, 0.67)), dark = ease(span(p, 0.78, 0.87)), show = span(p, 0.6, 0.63);
  if (tunnel) { tunnel.set(span(p, 0.085, 0.42)); tunnel.show(near && p < 0.44); }
  tunnelCv.style.visibility = p < 0.44 ? 'visible' : 'hidden';
  opening = p < 0.3;
  if (playing) { /* the clock owns the plane */ } else if (opening) { grow = 1 - span(p, 0, 0.022); unfold = 1 - span(p, 0.018, 0.075); arrive = 1 - span(p, 0.078, 0.105); }   // the first page shrinks to a sheet, folds, and flies in
  else { arrive = span(p, 0.455, 0.5); unfold = span(p, 0.515, 0.58); grow = span(p, 0.56, 0.62); }
  const fly = playing || (near && (p < 0.105 || (p > 0.45 && p < 0.64)));
  flight.style.visibility = fly ? 'visible' : 'hidden'; if (plane) plane.show(fly); flight.classList.toggle('ready', p > 0.495 && p < 0.52); planeBtn.style.pointerEvents = opening ? 'none' : '';
  if (fly && !flightOn) { flightOn = true; requestAnimationFrame(drawPlane); } else if (!fly) flightOn = false;
  hero.style.visibility = show > 0 ? 'visible' : 'hidden';
  hero.style.setProperty('--d', dark.toFixed(3)); hero.style.setProperty('--land', land.toFixed(3)); hero.style.setProperty('--in', show.toFixed(3));
  hero.classList.toggle('open', land >= 1); hero.classList.toggle('play', land >= 1 && dark < 0.2);
  if (portrait) {
    portrait.show(near && show > 0); portrait.set({ dark, on: land * (1 - span(p, 0.78, 0.85)) });
    if (land >= 1 && !named) { named = true; portrait.setName(nameSpans); }
  }
  lab.style.opacity = span(p, 0.8, 0.83);
  const w = span(p, 0.81, 0.92) * words.length;
  words.forEach((el, i) => { el.style.opacity = clamp(w - i, 0.0, 1); });
  sig.style.clipPath = `inset(-60% ${((1 - ease(span(p, 0.91, 0.98))) * 110 - 10).toFixed(1)}% -60% -10%)`;

  // Editions: the chapter in front sets the colours, the index dot and the bar
  const e = editions.getBoundingClientRect(), inBody = body.getBoundingClientRect();
  let cur = null;
  if (expo) { cur = drive(); if (inBody.top > vh * 0.6) cur = null; }
  else for (const c of chapters) if (c.getBoundingClientRect().top < vh * 0.55) cur = c;
  if (graph) { graph.show(!expo && e.top < vh && e.bottom > 0); graph.set(clamp(-e.top / Math.max(1, e.height - vh))); }
  if (cur && editions.dataset.cur !== cur.id) {
    editions.dataset.cur = cur.id;
    for (const k of ['chap', 'chap2', 'acc']) editions.style.setProperty('--' + k, cur.dataset[k]);
    side.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id));
  }
  bar.classList.toggle('dark', cover.getBoundingClientRect().bottom < 30);
  modeBtn.classList.toggle('show', e.top < vh * 0.5 && e.bottom > vh * 0.5 && wide());
}
let queued = false;
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', () => { named = false; if (expo && !wide()) setMode(false); else if (expo) measure(); ask(); });
// Expo is the default on a wide screen with a mouse; Simple on phones, with reduced motion, or if chosen before
setMode(store.get('mira-mode') ? store.get('mira-mode') === 'expo' : !still, false);
if (location.hash && location.hash !== '#top') open();
document.fonts.ready.then(() => { named = false; if (expo) measure(); update(); });
if (location.hash && expo) { const ch = chapters.find((c) => '#' + c.id === location.hash); if (ch) requestAnimationFrame(() => goItem(items.indexOf($('.ch-head', strips.find((s) => s.ch === ch).el)), 'auto')); }

// Live models inside the cards: built when first seen, drawn only while on screen.
const POSE = [{ stage: 0, x: 0, y: 0, scale: 1.2 }, { stage: 1, x: 0, y: 0, scale: 1.15 }, { stage: 2, x: 0, y: 0, scale: 1.4 }];
const io = new IntersectionObserver((list) => list.forEach((en) => {
  const box = en.target;
  if (en.isIntersecting && !box.scene3d) box.scene3d = safe(() => {
    const s = createScene($('canvas', box), { count: innerWidth < 760 ? 9000 : 18000 });
    Object.assign(s.target, POSE[+box.dataset.form]); Object.assign(s.now, s.target);
    box.addEventListener('pointerdown', (ev) => { const b = box.getBoundingClientRect(); s.push(ev.clientX - b.left < b.width / 2 ? 1 : -1, 4.5); });
    return s;
  }, '3D model');
  if (box.scene3d) box.scene3d.active = en.isIntersecting;
}), { rootMargin: '120px' });
$$('.live').forEach((el) => io.observe(el));

// the name in the top-left corner always returns to the very start
for (const a of document.querySelectorAll('a.home')) a.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', location.pathname); scrollTo({ top: 0, behavior: 'instant' }); });

// ---- the loop: past the last section the first page rises again, and landing on it returns to the real start ----
{
  const loop = document.createElement('div'); loop.className = 'loop'; loop.id = 'loop'; loop.setAttribute('aria-hidden', 'true'); loop.inert = true;
  const copy = $('#intro').cloneNode(true); copy.removeAttribute('id'); loop.append(copy);
  $('#work').after(loop);
  let armed = true;
  addEventListener('scroll', () => {
    const top = loop.getBoundingClientRect().top;
    if (top > innerHeight * 0.5) armed = true;
    else if (armed && top <= 1 && loop.offsetHeight) { armed = false; scrollTo({ top: 0, behavior: 'instant' }); }
  }, { passive: true });
}
