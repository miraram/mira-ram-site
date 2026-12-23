// The paper plane: one sheet of paper folded the way a real dart is folded, in real 3D.
//   1. the two top corners fold in to the centre line      2. the slanted edges fold in to the centre again (the sharp nose)
//   3. the sheet folds in half along the centre            4. the wings fold back out, level
// Every crease runs through the nose, so each half of the sheet is cut into eight wedges that turn on those creases.
// draw({ fold }) takes fold from 0 (flat sheet facing you) to 1 (finished plane seen from behind); it runs both ways.
import * as THREE from '../vendor/three/three.module.min.js';

const A = 0.5, L = 1.414, K = 0.105;                    // half width and length of the sheet (A4 proportions), keel depth at the tail
const DEG = Math.PI / 180, TW = Math.atan(K / L), NOSE = [0, L, 0];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), span = (x, a, b) => clamp((x - a) / (b - a)), ease = (x) => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function turn(p, o, k, ang) {                           // p turned by ang about the line through o along unit vector k
  const v = sub(p, o), c = Math.cos(ang), s = Math.sin(ang), kv = cross(k, v), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  return [o[0] + v[0] * c + kv[0] * s + k[0] * d * (1 - c), o[1] + v[1] * c + kv[1] * s + k[1] * d * (1 - c), o[2] + v[2] * c + kv[2] * s + k[2] * d * (1 - c)];
}
// where a ray from the nose, at angle th from the centre line, meets the edge of the half sheet
const edge = (th) => { const y = L - A / Math.tan(Math.max(th, 1e-6)); return y >= 0 ? [A, y, 0] : [L * Math.tan(th), 0, 0]; };
const ray = (th) => unit([Math.sin(th), -Math.cos(th), 0]);

// the eight wedges of a half sheet, by angle from the centre line: which folds carry each one, and how deep in the stack it ends up
const B = [0, TW, 22.5 * DEG, 45 * DEG - TW, 45 * DEG, 45 * DEG + TW, 67.5 * DEG, 90 * DEG - TW, 90 * DEG];
const KIND = [{}, { wing: 1 }, { f2: 1, wing: 1, layer: 3 }, { f2: 1, layer: 3 }, { f1: 1, f2: 1, layer: 2 }, { f1: 1, f2: 1, wing: 1, layer: 2 }, { f1: 1, wing: 1, layer: 1 }, { f1: 1, layer: 1 }];
const WEDGES = [];
for (const sd of [1, -1]) KIND.forEach((kind, i) => {
  const pts = [NOSE, edge(B[i])]; if (i === 1) pts.push([A, 0, 0]); pts.push(i === 7 ? [A, L, 0] : edge(B[i + 1]));
  WEDGES.push({ ...kind, sd, i, pts: pts.map((p) => [p[0] * sd, p[1], 0]) });
});
const AX1 = ray(45 * DEG), AX2 = ray(22.5 * DEG), AXW = ray(TW);
const flip = (k, sd) => [k[0] * sd, k[1], k[2]];

function place(w, p, a1, a2, ac, aw, lift) {            // one corner of wedge w, folded
  const sd = w.sd;
  if (w.f1) p = turn(p, NOSE, flip(AX1, sd), -sd * a1);
  if (w.f2) p = turn(p, NOSE, flip(AX2, sd), -sd * a2);
  if (w.layer) p = [p[0], p[1], p[2] + w.layer * 0.0035 * lift[w.layer]];
  if (w.wing) p = turn(p, NOSE, flip(AXW, sd), sd * aw);
  return turn(p, [0, 0, 0], [0, 1, 0], -sd * ac);
}

export function createPlane(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100); camera.position.z = 6;
  const VIEW = 2 * 6 * Math.tan(15 * DEG);              // height of the view at the sheet, in sheet units

  let nTri = 0; for (const w of WEDGES) nTri += w.pts.length - 2;
  const pos = new Float32Array(nTri * 9), col = new Float32Array(nTri * 9);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); mesh.frustumCulled = false;
  // paper edges: the outline of the sheet, and the creases (which only show once the paper bends)
  const rim = [], crease = [];
  for (const w of WEDGES) { const n = w.pts.length; for (let j = 0; j < n; j++) { const k = (j + 1) % n, outer = j > 0 && k > 0; if (outer || (w.i === 7 && k === 0)) rim.push([w, j, k]); else if (j === 0 && (w.i > 0 || w.sd > 0)) crease.push([w, j, k]); } }
  const line = (list, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.length * 6), 3));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity, depthTest: true })); m.frustumCulled = false; m.renderOrder = 2; return m; };
  const rimLine = line(rim, 0.55), creaseLine = line(crease, 0.3);
  // a soft shadow hanging under the plane while it hovers
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'), gr = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(0.5, 'rgba(0,0,0,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); shadow.renderOrder = -1;
  const group = new THREE.Group(); group.add(mesh, rimLine, creaseLine); scene.add(shadow, group);

  const LIGHT = unit([-0.4, 0.75, 0.55]), c = new THREE.Color();
  let W = 0, H = 0, on = false;
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); }

  // fold 0..1, grow 0..1 (the open sheet swelling to fill the screen), arrive 0..1 (the plane coming up out of the distance),
  // t seconds, paper [r,g,b], ahead: flying straight away from you (true) or hovering at an angle (false)
  function draw({ fold, grow = 0, arrive = 1, t = 0, paper = [250, 250, 250], ahead = false }) {
    if (!on) return; size();
    const live = ease(span(fold, 0.9, 1));
    const a1 = ease(span(fold, 0.0, 0.26)) * Math.PI, a2 = ease(span(fold, 0.22, 0.5)) * Math.PI;
    const ac = ease(span(fold, 0.48, 0.72)) * 86 * DEG, aw = ease(span(fold, 0.68, 0.9)) * 88 * DEG + Math.sin(t * 6) * 0.05 * live;
    const lift = [0, span(fold, 0.2, 0.26), span(fold, 0.44, 0.5), span(fold, 0.44, 0.5)];
    // lean back a little as soon as it starts folding so the folds have depth, then lie down into flight
    const lean = ease(span(fold, 0.02, 0.2)), fly = ease(span(fold, 0.6, 1));
    const rx = -(lean * 0.42 + fly * (ahead ? 0.86 : 0.7)), ry = fly * (ahead ? Math.sin(t * 0.8) * 0.1 : -0.62 + Math.sin(t * 0.7) * 0.14), rz = fly * Math.sin(t * 1.1) * 0.07 + lean * (1 - fly) * 0.06;
    const pose = (p) => turn(turn(turn([p[0], p[1] - L * mix(0.5, 0.42, fly), p[2]], [0, 0, 0], [1, 0, 0], rx), [0, 0, 0], [0, 0, 1], rz), [0, 0, 0], [0, 1, 0], ry);
    const flat = 1 - ease(span(fold, 0, 0.1));           // the open sheet is one even colour, so it can become the page
    let o = 0;
    for (const w of WEDGES) {
      w.at = w.pts.map((p) => pose(place(w, p, a1, a2, ac, aw, lift)));
      let n = unit(cross(sub(w.at[1], w.at[0]), sub(w.at[2], w.at[0]))); if (n[2] < 0) n = [-n[0], -n[1], -n[2]];   // the side you can see
      const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      const sh = mix(mix(0.6, 1.03, lit) - (w.layer ? 0 : 0.03 * fly), 1, flat);
      c.setRGB(Math.min(1, paper[0] / 255 * sh), Math.min(1, paper[1] / 255 * sh), Math.min(1, paper[2] / 255 * sh), THREE.SRGBColorSpace);
      for (let j = 1; j < w.at.length - 1; j++) for (const q of [w.at[0], w.at[j], w.at[j + 1]]) { pos[o] = q[0]; pos[o + 1] = q[1]; pos[o + 2] = q[2]; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; o += 3; }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    for (const [m, list] of [[rimLine, rim], [creaseLine, crease]]) { const a = m.geometry.attributes.position.array; let k = 0;
      for (const [w, i, j] of list) { for (const q of [w.at[i], w.at[j]]) { a[k++] = q[0]; a[k++] = q[1]; a[k++] = q[2] + 0.002; } } m.geometry.attributes.position.needsUpdate = true; }
    rimLine.material.opacity = 0.55 * (1 - grow) * (1 - flat * 0.75); creaseLine.material.opacity = 0.3 * (1 - flat) * (1 - grow);

    const viewW = VIEW * camera.aspect, cover = Math.max(viewW / (2 * A), VIEW / L) * 1.05, base = Math.min(1, viewW / 2.4) * 0.86;
    const s = base * mix(0.03, 1, ease(arrive)) * mix(1, cover / base, grow * grow);
    const bob = live * (1 - grow) * ease(arrive);
    group.scale.setScalar(s);
    group.position.set(Math.sin(t * 0.9) * 0.09 * bob, (Math.sin(t * 1.7) * 0.05 + Math.sin(t * 0.6) * 0.04) * bob + (1 - ease(arrive)) * (ahead ? 0 : -0.12), 0);
    shadow.visible = !ahead; shadow.material.opacity = 0.5 * fly * (1 - grow) * ease(arrive);
    shadow.scale.set(1.5 * s, 0.34 * s, 1); shadow.position.set(group.position.x + 0.05, -0.62 * s - 0.1, -0.5);
    renderer.render(scene, camera);
  }
  return { draw, show(v) { on = v; if (!v) { renderer.clear(); } } };
}
