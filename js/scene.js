// The 3D scene: a below-knee prosthetic (socket, gyroid-lattice pylon, foot) drawn by ray-marching a distance field,
// and one cloud of particles that takes five forms in turn:
//   0 the prosthetic · 1 a robot's autonomous path on a field · 2 two proteins and an inhibitor · 3 viola strings · 4 a tunnel
// createScene(canvas, opts) returns a handle whose `target` the page sets (stage, x, y, scale, dim, print).
import * as THREE from '../vendor/three/three.module.min.js';

const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const C = { bone: hex('#edefea'), ink: hex('#0f1b2d'), ultra: hex('#2a3bff'), coral: hex('#ff5a6e'), haze: hex('#c9c4f2'), sun: hex('#ffd38a') };

// ---------- the distance field, once in JS (to place particles on it) and once in GLSL (to draw it) ----------
const K = 15.0;          // gyroid frequency: about three cells across the pylon
const WALL = 0.02;      // half the lattice wall
function sdRoundCone(x, y, z, r1, r2, h) {
  const b = (r1 - r2) / h, a = Math.sqrt(1 - b * b), qx = Math.hypot(x, z), k = qx * -b + y * a;
  if (k < 0) return Math.hypot(qx, y) - r1;
  if (k > a * h) return Math.hypot(qx, y - h) - r2;
  return qx * a + y * b - r1;
}
function sdRoundBox(x, y, z, bx, by, bz, r) {
  const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function legSDF(x, y, z) {
  let cone = sdRoundCone(x, y + 1.22, z, 0.24, 0.47, 1.95);
  cone = Math.max(cone, Math.abs(y + 0.245) - 0.975);
  const g = Math.sin(x * K) * Math.cos(y * K) + Math.sin(y * K) * Math.cos(z * K) + Math.sin(z * K) * Math.cos(x * K);
  let d = Math.max(cone, Math.abs(g) / K * 0.62 - WALL);
  d = Math.min(d, Math.max(cone, Math.abs(y - 0.7) - 0.035), Math.max(cone, Math.abs(y + 1.185) - 0.035));
  const so = sdRoundCone(x, y - 0.74, z, 0.5, 0.6, 0.75);
  const sock = Math.max(Math.abs(so) - 0.028, y + z * 0.22 - 1.42, 0.7 - y);
  const fy = y + 1.5 - 0.1 * Math.max(0, z - 0.45) ** 2 * 4;
  const foot = smin(Math.hypot(x, y + 1.3, z) - 0.13, sdRoundBox(x, fy, z - 0.26, 0.17, 0.035, 0.5, 0.05), 0.12);
  return Math.min(d, sock, foot);
}

const SDF_GLSL = /* glsl */`
const float K = ${K.toFixed(2)};
const float WALL = ${WALL.toFixed(4)};
float sdRoundCone(vec3 p, float r1, float r2, float h) {
  float b = (r1 - r2) / h, a = sqrt(1.0 - b * b);
  vec2 q = vec2(length(p.xz), p.y);
  float k = dot(q, vec2(-b, a));
  if (k < 0.0) return length(q) - r1;
  if (k > a * h) return length(q - vec2(0.0, h)) - r2;
  return dot(q, vec2(a, b)) - r1;
}
float sdRoundBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
// x: distance, y: material (0 lattice, 1 socket and collars, 2 foot)
vec2 map(vec3 p) {
  float cone = sdRoundCone(p - vec3(0.0, -1.22, 0.0), 0.24, 0.47, 1.95);
  cone = max(cone, abs(p.y + 0.245) - 0.975);
  float g = dot(sin(p * K), cos(p.yzx * K));
  float lat = max(cone, abs(g) / K * 0.62 - WALL);
  float col = min(max(cone, abs(p.y - 0.7) - 0.035), max(cone, abs(p.y + 1.185) - 0.035));
  float so = sdRoundCone(p - vec3(0.0, 0.74, 0.0), 0.5, 0.6, 0.75);
  float sock = max(max(abs(so) - 0.028, p.y + p.z * 0.22 - 1.42), 0.7 - p.y);
  float shell = min(col, sock);
  float toe = max(0.0, p.z - 0.45);
  vec3 pf = vec3(p.x, p.y + 1.5 - 0.4 * toe * toe, p.z - 0.26);
  float foot = smin(length(p - vec3(0.0, -1.3, 0.0)) - 0.13, sdRoundBox(pf, vec3(0.17, 0.035, 0.5), 0.05), 0.12);
  vec2 r = vec2(lat, 0.0);
  if (shell < r.x) r = vec2(shell, 1.0);
  if (foot < r.x) r = vec2(foot, 2.0);
  return r;
}`;

// ---------- particle forms ----------
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function formLeg(n, R) {
  const out = new Float32Array(n * 3);
  let i = 0, guard = 0;
  while (i < n && guard++ < n * 400) {
    const x = (R() - 0.5) * 1.4, y = -1.62 + R() * 3.16, z = -0.7 + R() * 1.7;
    if (Math.abs(legSDF(x, y, z)) < 0.012) { out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; i++; }
  }
  return out;
}

// a VEX field seen at three quarters: 6 x 6 tiles, the wall, and one autonomous run from start to park
function formPath(n, R, accent) {
  const out = new Float32Array(n * 3), S = 1.7;
  const way = [[-1.4, -1.35], [-1.35, -0.2], [-0.5, 0.45], [-0.9, 1.25], [0.2, 1.3], [0.55, 0.35], [-0.05, -0.6], [0.9, -1.1], [1.35, -0.2], [1.25, 1.2]]
    .map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(way, false, 'centripetal');
  const tilt = new THREE.Matrix4().makeRotationX(0.92).multiply(new THREE.Matrix4().makeRotationY(-0.5));
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = i / n; let acc = 0;
    if (u < 0.34) {                       // tile lines
      const line = Math.floor(R() * 7), t = (R() * 2 - 1) * S, c = -S + line * (2 * S / 6);
      R() < 0.5 ? v.set(c, 0, t) : v.set(t, 0, c);
    } else if (u < 0.46) {                // the wall
      const t = (R() * 2 - 1) * S, side = Math.floor(R() * 4), h = R() * 0.16;
      side === 0 ? v.set(-S, h, t) : side === 1 ? v.set(S, h, t) : side === 2 ? v.set(t, h, -S) : v.set(t, h, S);
    } else if (u < 0.82) {                // the run
      curve.getPoint(R(), v); v.x += (R() - 0.5) * 0.035; v.z += (R() - 0.5) * 0.035; v.y = 0.03 + R() * 0.02; acc = 1;
    } else if (u < 0.92) {                // waypoints
      const w = way[Math.floor(R() * way.length)], a = R() * 6.283, r = 0.09 + (R() < 0.5 ? 0 : 0.035);
      v.set(w.x + Math.cos(a) * r, 0.04, w.z + Math.sin(a) * r); acc = 1;
    } else {                              // the robot, parked at the end of the run
      const w = way[way.length - 1], e = 0.17, f = Math.floor(R() * 3), a = (R() * 2 - 1) * e, b = (R() * 2 - 1) * e, s = R() < 0.5 ? -e : e;
      f === 0 ? v.set(w.x + a, 0.06 + e + s, w.z + b) : f === 1 ? v.set(w.x + s, 0.06 + e + a, w.z + b) : v.set(w.x + a, 0.06 + e + b, w.z + s);
    }
    v.applyMatrix4(tilt);
    out[i * 3] = v.x; out[i * 3 + 1] = v.y - 0.1; out[i * 3 + 2] = v.z; accent[i] = acc;
  }
  return out;
}

// two folded chains (SR-B1 and DOCK4) with a small molecule in the cleft between them
function formProteins(n, R, accent) {
  const out = new Float32Array(n * 3);
  const chain = (cx, cy, cz, rad, knots) => {
    const pts = []; let p = new THREE.Vector3(cx, cy, cz);
    for (let i = 0; i < knots; i++) {
      const d = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(rad * 0.62);
      p = p.clone().add(d);
      const off = p.clone().sub(new THREE.Vector3(cx, cy, cz));
      if (off.length() > rad) p.sub(off.multiplyScalar(1.5 * (off.length() - rad) / off.length()));
      pts.push(p);
    }
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.6);
  };
  const A = chain(-0.72, 0.1, 0, 0.98, 46), B = chain(0.92, -0.12, 0.1, 0.8, 34);
  const atoms = [[0.1, 0.02, 0.25], [0.2, 0.14, 0.3], [0.02, 0.17, 0.22], [0.12, -0.13, 0.3], [0.27, -0.06, 0.24], [-0.05, -0.08, 0.28]];
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = i / n; let acc = 0;
    if (u < 0.9) {
      const c = u < 0.52 ? A : B; const t = R(); c.getPoint(t, v);
      // a ribbon: thicker where the chain coils, thin on the loops
      const w = 0.03 + 0.05 * (0.5 + 0.5 * Math.sin(t * 60));
      v.x += (R() - 0.5) * w; v.y += (R() - 0.5) * w * 2.2; v.z += (R() - 0.5) * w;
    } else {
      const a = atoms[Math.floor(R() * atoms.length)], th = R() * 6.283, ph = Math.acos(2 * R() - 1), r = 0.07;
      v.set(a[0] + r * Math.sin(ph) * Math.cos(th), a[1] + r * Math.sin(ph) * Math.sin(th), a[2] + r * Math.cos(ph)); acc = 1;
    }
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; accent[i] = acc;
  }
  return out;
}

// four strings; the shader bows them
function formStrings(n, R, accent, aux) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const s = i % 4, x = (R() * 2 - 1) * 2.3;
    out[i * 3] = x; out[i * 3 + 1] = (1.5 - s) * 0.42 + (R() - 0.5) * 0.012; out[i * 3 + 2] = (R() - 0.5) * 0.012 + (s - 1.5) * 0.12;
    aux[i] = s + 1; accent[i] = s === 1 ? 1 : 0;
  }
  return out;
}

// rings and rails running away down the view
function formTunnel(n, R, accent) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let a, z; const r = 2.1;
    if (R() < 0.55) { a = R() * 6.283; z = -34 + Math.floor(R() * 14) * 2.8; }
    else { a = Math.floor(R() * 28) / 28 * 6.283; z = -34 + R() * 39; }
    out[i * 3] = Math.cos(a) * r; out[i * 3 + 1] = Math.sin(a) * r; out[i * 3 + 2] = z;
    accent[i] = R() < 0.12 ? 1 : 0;
  }
  return out;
}

// ---------- shaders ----------
const LEG_VERT = /* glsl */`
varying vec3 vObj;
void main() { vObj = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const LEG_FRAG = /* glsl */`
precision highp float;
varying vec3 vObj;
uniform vec3 uCam;          // camera, in the model's space
uniform mat3 uRot;          // model rotation, to light it in the world
uniform float uPrint, uFade, uTime;
uniform vec3 uBone, uInk, uUltra, uCoral, uSun, uHaze;
${SDF_GLSL}
float cutY() { return mix(-1.72, 1.62, uPrint); }
vec2 scene(vec3 p) { vec2 m = map(p); m.x = max(m.x, p.y - cutY()); return m; }
vec3 normal(vec3 p) {
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(scene(p + e.xyy).x - scene(p - e.xyy).x, scene(p + e.yxy).x - scene(p - e.yxy).x, scene(p + e.yyx).x - scene(p - e.yyx).x));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  if (uFade <= 0.003 || uPrint <= 0.001) discard;
  vec3 ro = uCam, rd = normalize(vObj - uCam);
  // enter the bounding box
  vec3 bmin = vec3(-0.8, -1.7, -0.8), bmax = vec3(0.8, 1.7, 1.0);
  vec3 t0 = (bmin - ro) / rd, t1 = (bmax - ro) / rd;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  float t = max(max(tn.x, tn.y), max(tn.z, 0.0)), tEnd = min(tf.x, min(tf.y, tf.z));
  if (t > tEnd) discard;
  vec2 m; bool hit = false; vec3 p;
  for (int i = 0; i < 96; i++) {
    p = ro + rd * t; m = scene(p);
    if (m.x < 0.0012) { hit = true; break; }
    t += m.x * 0.8;
    if (t > tEnd) break;
  }
  if (!hit) discard;
  vec3 n = normal(p), nw = normalize(uRot * n), vw = normalize(uRot * -rd);
  vec3 L = normalize(vec3(-0.45, 0.8, 0.55)), L2 = normalize(vec3(0.7, 0.1, -0.5));
  float dif = clamp(dot(nw, L) * 0.6 + 0.4, 0.0, 1.0);
  float back = clamp(dot(nw, L2) * 0.5 + 0.5, 0.0, 1.0);
  float fres = pow(1.0 - clamp(dot(nw, vw), 0.0, 1.0), 3.0);
  float spec = pow(clamp(dot(reflect(-L, nw), vw), 0.0, 1.0), 28.0);
  // occlusion from the field itself
  float ao = 0.0, sc = 1.0;
  for (int i = 1; i <= 4; i++) { float h = 0.03 * float(i); ao += (h - scene(p + n * h).x) * sc; sc *= 0.6; }
  ao = clamp(1.0 - 2.4 * ao, 0.25, 1.0);
  // printed layers
  float layer = 0.93 + 0.07 * sin(p.y * 260.0);
  vec3 base;
  if (m.y < 0.5) {             // dual-tone silk filament: ultramarine turning coral as it faces the light
    float turn = smoothstep(-0.55, 0.75, dot(nw, normalize(vec3(0.75, 0.35, 0.3))));
    base = mix(uUltra, uCoral, turn);
    base = mix(base, uSun, fres * 0.55);
  } else if (m.y < 1.5) {      // bone PLA
    base = mix(uBone * 0.97, uHaze, 0.25 + 0.35 * back);
  } else {                     // carbon foot
    base = mix(uInk, uUltra, 0.12 + 0.3 * fres);
  }
  vec3 col = base * (0.42 + 0.72 * dif) * ao * layer;
  col += uHaze * 0.16 * back * ao;
  col += spec * (m.y < 1.5 ? 0.5 : 0.25) * vec3(1.0, 0.96, 0.9);
  col += fres * 0.18 * uHaze;
  // the layer being laid down glows
  float edge = smoothstep(0.07, 0.0, cutY() - p.y) * (1.0 - smoothstep(0.93, 1.0, uPrint));
  col = mix(col, uSun * 1.15, edge * 0.85);
  float a = uFade;
  if (a < 0.999 && hash(gl_FragCoord.xy + fract(uTime)) > a * 1.15) discard;
  gl_FragColor = vec4(col, 1.0);
}`;

const PT_VERT = /* glsl */`
attribute vec3 a0, a1, a2, a3, a4;
attribute vec4 aRnd, aAcc;     // aAcc: accent in forms 1..4
attribute float aAux;          // which string
uniform float uStage, uTime, uPx, uSize, uSpin;
uniform mat3 uTurn;            // the model's turn, damped away as the tunnel arrives
varying float vAcc, vFade, vNear;
void main() {
  float s = clamp(uStage, 0.0, 4.0), i = floor(min(s, 3.999)), f = s - i;
  vec3 A = i < 0.5 ? a0 : i < 1.5 ? a1 : i < 2.5 ? a2 : a3;
  vec3 B = i < 0.5 ? a1 : i < 1.5 ? a2 : i < 2.5 ? a3 : a4;
  float accA = i < 0.5 ? 0.0 : i < 1.5 ? aAcc.x : i < 2.5 ? aAcc.y : aAcc.z;
  float accB = i < 0.5 ? aAcc.x : i < 1.5 ? aAcc.y : i < 2.5 ? aAcc.z : aAcc.w;
  float w3 = clamp(1.0 - abs(s - 3.0), 0.0, 1.0), w4 = clamp(s - 3.0, 0.0, 1.0);
  // bowed strings: each sounds its own harmonic
  float amp = 0.05 + 0.035 * aAux;
  vec3 str = vec3(0.0, sin(3.14159 * aAux * (a3.x + 2.3) / 4.6) * sin(uTime * (1.3 + aAux * 0.45) + aAux) * amp, 0.0);
  if (i > 2.5) A += str * 1.0; else if (i > 1.5) B += str;
  // the tunnel runs toward the viewer
  if (i > 2.5) B.z = mod(B.z + uTime * 3.2 + 34.0, 39.0) - 34.0;
  // each particle leaves on its own beat and wanders on the way
  float t = clamp((f - aRnd.x * 0.4) / 0.6, 0.0, 1.0); t = t * t * (3.0 - 2.0 * t);
  vec3 p = mix(A, B, t);
  float mid = sin(t * 3.14159);
  vec3 wander = vec3(sin(aRnd.y * 40.0 + uTime * 0.7), cos(aRnd.z * 37.0 + uTime * 0.6), sin(aRnd.w * 31.0 - uTime * 0.5));
  p += mid * wander * (0.55 + aRnd.w * 0.9);
  p += 0.006 * wander * (1.0 - w4);                      // a held form still breathes
  vec3 turned = uTurn * p;
  p = mix(turned, p, w4 * w4 * (3.0 - 2.0 * w4));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vAcc = mix(accA, accB, t);
  vNear = clamp(-mv.z / 30.0, 0.0, 1.0);
  vFade = mix(1.0, smoothstep(0.2, 3.0, -mv.z) * (1.0 - smoothstep(22.0, 38.0, -mv.z)), w4);
  gl_PointSize = uSize * uPx * (0.75 + aRnd.z * 0.7) * (1.0 + vAcc * 0.35) * (9.0 / max(-mv.z, 0.4));
}`;

const PT_FRAG = /* glsl */`
precision highp float;
uniform float uAlpha, uDark;
uniform vec3 uInk, uUltra, uCoral, uBone, uSun, uHaze;
varying float vAcc, vFade, vNear;
void main() {
  vec2 d = gl_PointCoord - 0.5; float r = length(d);
  if (r > 0.5) discard;
  vec3 light = mix(mix(uInk, uUltra, 0.72), uCoral, vAcc);
  vec3 dark = mix(mix(uHaze, uBone, 0.4), uSun, vAcc);
  vec3 col = mix(light, dark, uDark);
  float a = smoothstep(0.5, 0.28, r) * uAlpha * vFade * mix(0.9, 1.0, vAcc);
  gl_FragColor = vec4(col, a);
}`;

// ---------- the scene ----------
export function createScene(canvas, { count, pointer } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 760;
  const N = count || (small ? 16000 : 34000);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 9);
  const group = new THREE.Group();
  scene.add(group);

  const colors = Object.fromEntries(Object.entries(C).map(([k, v]) => ['u' + k[0].toUpperCase() + k.slice(1), { value: new THREE.Vector3(...v) }]));
  const legU = { uCam: { value: new THREE.Vector3() }, uRot: { value: new THREE.Matrix3() }, uPrint: { value: 0 }, uFade: { value: 1 }, uTime: { value: 0 }, ...colors };
  const leg = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.4, 1.8).translate(0, 0, 0.1),
    new THREE.ShaderMaterial({ vertexShader: LEG_VERT, fragmentShader: LEG_FRAG, uniforms: legU, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  group.add(leg);

  const R = rng(20251), acc = [1, 2, 3, 4].map(() => new Float32Array(N)), aux = new Float32Array(N);
  const forms = [formLeg(N, R), formPath(N, R, acc[0]), formProteins(N, R, acc[1]), formStrings(N, R, acc[2], aux), formTunnel(N, R, acc[3])];
  const geo = new THREE.BufferGeometry();
  forms.forEach((f, i) => geo.setAttribute('a' + i, new THREE.BufferAttribute(f, 3)));
  geo.setAttribute('position', new THREE.BufferAttribute(forms[0], 3));
  const rnd = new Float32Array(N * 4), accAll = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { rnd[i * 4 + k] = R(); accAll[i * 4 + k] = acc[k][i]; }
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  geo.setAttribute('aAcc', new THREE.BufferAttribute(accAll, 4));
  geo.setAttribute('aAux', new THREE.BufferAttribute(aux, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
  const ptU = { uStage: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 }, uSize: { value: small ? 2.5 : 2.2 }, uAlpha: { value: 0 }, uDark: { value: 0 },
    uTurn: { value: new THREE.Matrix3() }, ...colors };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: PT_VERT, fragmentShader: PT_FRAG, uniforms: ptU, transparent: true,
    depthTest: false, depthWrite: false }));
  points.frustumCulled = false;
  scene.add(points);              // not in the group: the shader applies the turn, so the tunnel can ignore it

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target = { stage: 0, x: 0, y: 0, scale: 1, dim: 1, print: 1 };
  const now = { ...target };
  let spin = 0, spinVel = 0, last = performance.now(), time = 0, visible = true;
  const inv = new THREE.Matrix4(), turn = new THREE.Matrix4(), m3 = new THREE.Matrix3();

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, pr = Math.min(devicePixelRatio || 1, small ? 1.75 : 1.5);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    ptU.uPx.value = pr * h / 900;
  }
  addEventListener('resize', resize); resize();
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = performance.now(); });

  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (!still) time += dt;
    const k = 1 - Math.exp(-dt * 5.5);
    for (const key of ['stage', 'x', 'y', 'scale', 'dim']) now[key] += (target[key] - now[key]) * k;
    now.print = target.print;
    spinVel *= Math.exp(-dt * 1.6); spin += spinVel * dt;
    const px = pointer ? pointer.x : 0, py = pointer ? pointer.y : 0;
    const viewH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), viewW = viewH * camera.aspect;
    group.position.set(now.x * viewW * 0.5, now.y * viewH * 0.5, 0);
    group.scale.setScalar(now.scale);
    const idle = still ? 0 : time * 0.16;
    group.rotation.set(py * 0.22 + 0.06, -1.0 + idle + spin + px * 0.55, -0.05 + px * 0.04);
    group.updateMatrixWorld(true);

    // the model, lit in the world and marched in its own space
    inv.copy(group.matrixWorld).invert();
    legU.uCam.value.copy(camera.position).applyMatrix4(inv);
    turn.extractRotation(group.matrixWorld); legU.uRot.value.setFromMatrix4(turn);
    legU.uPrint.value = now.print; legU.uTime.value = time;
    legU.uFade.value = 1 - THREE.MathUtils.smoothstep(now.stage, 0.02, 0.3);
    leg.visible = legU.uFade.value > 0.003 && now.print > 0.001;

    // the particles: same turn for the first four forms; they sit where the model sits
    points.position.copy(group.position); points.scale.copy(group.scale);
    const w4 = THREE.MathUtils.clamp(now.stage - 3, 0, 1);
    points.position.multiplyScalar(1 - w4); points.scale.setScalar(THREE.MathUtils.lerp(now.scale, 1, w4));
    const settle = THREE.MathUtils.smoothstep(now.stage, 0.6, 1);       // flat forms face the viewer, with a little life from the pointer
    const e = new THREE.Euler(THREE.MathUtils.lerp(group.rotation.x, py * 0.16, settle),
      THREE.MathUtils.lerp(group.rotation.y, px * 0.3 + Math.sin(idle * 1.4) * 0.12 + spin, settle), group.rotation.z * (1 - settle));
    ptU.uTurn.value.setFromMatrix4(turn.makeRotationFromEuler(e));
    ptU.uStage.value = now.stage; ptU.uTime.value = time;
    ptU.uAlpha.value = THREE.MathUtils.smoothstep(now.stage, 0.02, 0.22) * now.dim * 0.92;
    ptU.uDark.value = THREE.MathUtils.smoothstep(now.stage, 3.3, 3.8);
    points.visible = ptU.uAlpha.value > 0.003;
    if (visible && handle.active) renderer.render(scene, camera);
    window.__frames = (window.__frames || 0) + 1;
    requestAnimationFrame(frame);
  }
  const handle = {
    target, now, renderer, active: true,
    // a click or tap on the page gives the model a push: it spins, then coasts to rest
    push(dir, strength = 5) { if (!still) spinVel += dir * strength; },
    // where the model's centre is on screen, as a fraction of the width
    get screenX() { return 0.5 + now.x * 0.5; },
  };
  requestAnimationFrame(frame);
  return handle;
}
