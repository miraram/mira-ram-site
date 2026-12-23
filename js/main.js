// Home page: the hero's effect ladder (kit/), the scroll that carries the 3D model from form to form, the skills drum.
import { createHero, ready, follower, ease, bloom, lerp, part, reducedMotion } from '../kit/hero.js';
import { paper } from '../kit/paper.js';
import { grain } from '../kit/grain.js';
import { createScene } from './scene.js';

const $ = (id) => document.getElementById(id);
const phone = () => innerWidth < 760;

grain($('grain'), { amount: 1, size: 300, scale: 1.4 });

// ---------- the model ----------
const canvas = $('gl');
const ptr = follower(canvas, { sway: 0.5, period: 9, pose: [0.3, -0.2] });
let scene = null;
try { scene = createScene(canvas, { pointer: ptr }); }
catch (err) { console.warn('3D scene unavailable:', err); document.documentElement.classList.add('no-gl'); }

// where the model sits for each section: [stage, x, y, scale, dim] on a wide screen, then on a phone
const PLACE = {
  top:      { wide: [0, 0.5, -0.02, 1.22, 1], phone: [0, 0.24, -0.05, 0.7, 1] },
  about:    { wide: [0, -0.44, 0, 1.1, 1],     phone: [0, 0, 0.2, 0.74, 1] },
  unlimb:   { wide: [0, 0.42, 0.02, 1.42, 1],    phone: [0, 0, 0.2, 0.86, 1] },
  vex:      { wide: [1, -0.42, 0, 1.0, 1],     phone: [1, 0, 0.22, 0.6, 1] },
  research: { wide: [2, 0.4, 0, 1.12, 1],      phone: [2, 0, 0.22, 0.66, 1] },
  earlier:  { wide: [3, -0.44, 0, 0.74, 1],    phone: [3, 0, 0.24, 0.5, 1] },
  skills:   { wide: [3, 0, 0.62, 1.2, 0],      phone: [3, 0, 0.7, 0.5, 0] },
  contact:  { wide: [4, 0, 0, 1, 1],           phone: [4, 0, 0, 1, 1] },
};
const marks = Object.keys(PLACE).map((id) => ({ id, el: $(id) }));
function measure() { for (const m of marks) { const r = m.el.getBoundingClientRect(); m.c = r.top + scrollY + r.height / 2; } }
const smooth = (t) => { t = Math.min(1, Math.max(0, (t - 0.22) / 0.56)); return t * t * (3 - 2 * t); };
function place() {
  const mid = scrollY + innerHeight / 2, key = phone() ? 'phone' : 'wide';
  let i = 0;
  while (i < marks.length - 2 && mid > marks[i + 1].c) i++;
  const a = PLACE[marks[i].id][key], b = PLACE[marks[i + 1].id][key];
  const t = smooth((mid - marks[i].c) / (marks[i + 1].c - marks[i].c));
  const v = a.map((x, k) => lerp(x, b[k], t));
  if (scene) Object.assign(scene.target, { stage: v[0], x: v[1], y: v[2], scale: v[3], dim: v[4] });
  document.body.classList.toggle('dark', v[0] > 3.5);
  document.body.classList.toggle('scrolled', scrollY > innerHeight * 0.6);
  drum(mid);
}
addEventListener('scroll', place, { passive: true });
addEventListener('resize', () => { measure(); layoutDrum(); place(); });

// a click or tap anywhere that isn't a link gives the model a push
addEventListener('pointerdown', (e) => {
  if (!scene || e.target.closest('a, button')) return;
  scene.push(e.clientX / innerWidth < scene.screenX ? 1 : -1, 4.5);
});
(function tick(now) { ptr.tick(now); requestAnimationFrame(tick); })(performance.now());

// ---------- the skills drum: each group is a ring of words turning with the scroll ----------
const rings = [...document.querySelectorAll('.ring')].map((el) => ({ el, words: JSON.parse(el.dataset.words) }));
function layoutDrum() {
  const target = 2 * Math.PI * Math.min(innerWidth * 0.5, 620), gap = phone() ? 24 : 44;
  for (const ring of rings) {
    ring.el.textContent = '';
    const probe = ring.words.map((w) => { const s = document.createElement('span'); s.textContent = w; ring.el.append(s); return s; });
    const widths = probe.map((s) => s.offsetWidth);
    // each ring takes the radius at which a whole number of turns of its list closes exactly, nearest the target
    const once = widths.reduce((a, b) => a + b + gap, 0), reps = Math.max(1, Math.round(target / once)), circ = once * reps;
    ring.r = circ / (2 * Math.PI);
    ring.el.textContent = '';
    let at = 0;
    for (let r = 0; r < reps; r++) ring.words.forEach((w, i) => {
      const s = document.createElement('span'); s.textContent = w;
      if (r) s.setAttribute('aria-hidden', 'true');
      const centre = at + widths[i] / 2; at += widths[i] + gap;
      s.style.transform = `translate(-50%, -50%) rotateY(${centre / circ * 360}deg) translateZ(${ring.r}px)`;
      ring.el.append(s);
    });
  }
}
function drum(mid) {
  const box = $('skills').getBoundingClientRect(), t = (mid - (box.top + scrollY)) / box.height;   // 0..1 through the section
  rings.forEach((ring, i) => {
    const turn = (i % 2 ? -1 : 1) * (t - 0.5) * (70 + i * 14) + i * 23;
    ring.el.style.transform = `translateZ(${-ring.r}px) rotateY(${reducedMotion ? i * 23 : turn}deg)`;
  });
}

// chapter titles uncover as they arrive
const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } },
  { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// ---------- the hero's ladder: a clean page, then light, then the print ----------
const SKY = { fit: 'cover', speed: 0, colors: ['#edefea', '#d9d5f4', '#f6c9c4', '#8f9bff'], colorBack: '#2a3bff', shape: 'corners', softness: 1,
  intensity: 0.32, noise: 0.2, scale: 1.2, rotation: 205, offsetX: 0.12, offsetY: 0.02 };
await paper($('paint'), 'grain-gradient', SKY);
const RAYS = { fit: 'cover', scale: 1.15, offsetX: 0.42, offsetY: -0.72, colorBack: '#00000000', colorBloom: '#ffd38a',
  colors: ['#fff1d0cc', '#ffd38a99', '#ffffff80'], density: 0.3, spotty: 0.28, midSize: 0.18, midIntensity: 0.7, intensity: 1, bloom: 0.5, speed: 0.35 };
const rays = await paper($('rays'), 'god-rays', { ...RAYS, intensity: 0 }, { preset: 'Linear' });

const effects = [
  { name: 'Grainy gradient', dur: 0.95, ease: ease.soft, apply: (p) => bloom($('paint'), 0.9, 0.05, p, 900) },
  { name: 'God rays', dur: 1.1, ease: ease.soft, apply(p) { $('rays').style.opacity = part(p, 0, 0.3); rays.set({ intensity: lerp(0, RAYS.intensity, p) }); } },
  { name: '3D print', dur: 2.2, ease: ease.inOut, apply(p) { if (scene) scene.target.print = p; } },
];
const ladder = createHero(effects);

layoutDrum(); measure(); place();
await ready();
measure(); layoutDrum(); place();
ladder.play({ delay: 0.7, gap: 0.5 });
