// Project pages: a grainy sky in the header, and the 3D model held in the form that belongs to the project
// (<body data-form="0|1|2">: the prosthetic, the autonomous path, the proteins).
import { follower, ready } from '../kit/hero.js';
import { paper } from '../kit/paper.js';
import { grain } from '../kit/grain.js';
import { createScene } from './scene.js';

const $ = (id) => document.getElementById(id);
grain($('grain'), { amount: 1, size: 300, scale: 1.4 });
await paper($('paint'), 'grain-gradient', { fit: 'cover', speed: 0, colors: ['#edefea', '#e1def5', '#f6d3cf', '#c3c6fb'], colorBack: '#b9bcfa',
  shape: 'corners', softness: 1, intensity: 0.32, noise: 0.2, scale: 1.2, rotation: 205, offsetX: 0.12, offsetY: 0.02 });

const canvas = $('gl'), form = +document.body.dataset.form || 0;
const ptr = follower(canvas, { sway: 0.5, period: 9, pose: [0.3, -0.2] });
try {
  const scene = createScene(canvas, { pointer: ptr });
  const set = () => {
    const phone = innerWidth < 760, s = [1.15, 0.95, 1.05][form], ps = [0.66, 0.5, 0.56][form];
    Object.assign(scene.target, phone ? { stage: form, x: 0, y: 0.42, scale: ps } : { stage: form, x: 0.46, y: 0, scale: s });
    Object.assign(scene.now, scene.target);
  };
  set(); addEventListener('resize', set);
  addEventListener('pointerdown', (e) => { if (!e.target.closest('a, button')) scene.push(e.clientX / innerWidth < scene.screenX ? 1 : -1, 4.5); });
  (function tick(now) { ptr.tick(now); requestAnimationFrame(tick); })(performance.now());
} catch (err) { console.warn('3D scene unavailable:', err); }
await ready();
