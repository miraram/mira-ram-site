// The tunnel: a seamless grid of tiles on the inside of a cylinder, flown through as the page scrolls.
// The wall is cut into square cells; some tiles take one cell, some two, some four, with no gaps between them.
// createTunnel(canvas) returns { set(p), show(on) } with p 0..1 from the mouth to the light at the far end.
import * as THREE from '../vendor/three/three.module.min.js';
import { buildAtlas, liveTiles } from './tiles.js';

const VERT = /* glsl */`
attribute vec4 aRect;        // atlas rectangle of this tile: x, y, w, h (0..1)
attribute float aLive;
uniform float uCamZ; uniform vec2 uBend;
varying vec2 vUv; varying vec4 vRect; varying float vLive, vDepth;
void main() {
  vec3 p = position;
  float d = max(0.0, uCamZ - p.z);                 // how far ahead of the camera: the tunnel curves away with distance
  p.xy += uBend * d * d;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vUv = uv; vRect = aRect; vLive = aLive; vDepth = -mv.z;
}`;
const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uAtlas, uLive;
uniform vec3 uFog; uniform float uFar, uWhite, uBlur;
varying vec2 vUv; varying vec4 vRect; varying float vLive, vDepth;
void main() {
  vec2 uv = vRect.xy + clamp(vUv, 0.004, 0.996) * vRect.zw;
  vec3 col;
  if (vLive > 0.5) col = texture2D(uLive, vRect.xy + clamp(vUv, 0.02, 0.98) * vRect.zw).rgb;
  else {                                           // speed smears the wall along the direction of travel
    float s = uBlur * vRect.w * 0.06;
    col = (texture2D(uAtlas, uv, uBlur * 1.5).rgb * 2.0 + texture2D(uAtlas, vec2(uv.x, clamp(uv.y + s, vRect.y, vRect.y + vRect.w)), uBlur * 1.5).rgb
      + texture2D(uAtlas, vec2(uv.x, clamp(uv.y - s, vRect.y, vRect.y + vRect.w)), uBlur * 1.5).rgb) * 0.25;
  }
  // a hairline between tiles, like sheets laid edge to edge
  vec2 e = min(vUv, 1.0 - vUv) / fwidth(vUv); float seam = 1.0 - smoothstep(0.0, 0.9, min(e.x, e.y));
  col = mix(col, vec3(1.0), seam * 0.55);
  float fog = smoothstep(uFar * 0.3, uFar, vDepth);
  col = mix(col, uFog, max(fog, uWhite));
  gl_FragColor = vec4(col, 1.0);
}`;

export async function createTunnel(canvas) {
  const small = Math.min(innerWidth, innerHeight) < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(new THREE.Color(0xfafafa), 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, 1, 0.05, 300);

  const atlas = await buildAtlas({ cols: 8, rows: 7, cell: small ? 256 : 384 });
  const live = liveTiles(small ? 128 : 160);
  const tex = new THREE.CanvasTexture(atlas.canvas); tex.flipY = false; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const liveTex = new THREE.CanvasTexture(live.canvas); liveTex.flipY = false;

  // lay tiles on a COLS x RINGS grid of square cells, greedily: 2x2, 2x1 and 1x2 tiles where they fit, 1x1 elsewhere
  const R = 4.2, COLS = small ? 16 : 22, CELL = 6.2832 * R / COLS, RINGS = small ? 84 : 112, LEN = RINGS * CELL;
  let s = 99; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const used = new Uint8Array(COLS * RINGS), free = (c, r) => r < RINGS && !used[r * COLS + ((c + COLS) % COLS)];
  const pos = [], uv = [], rect = [], liveA = [], idx = []; let last = -1;
  for (let r = 0; r < RINGS; r++) for (let c0 = 0; c0 < COLS; c0++) {
    if (!free(c0, r)) continue;
    let q = rnd(), w = 1, h = 1; const isLive = rnd() < 0.15; if (isLive) q = 1;      // moving pieces stay small and square
    if (q < 0.13 && free(c0 + 1, r) && free(c0, r + 1) && free(c0 + 1, r + 1) && c0 + 1 < COLS) { w = 2; h = 2; }
    else if (q < 0.24 && free(c0 + 1, r) && c0 + 1 < COLS) w = 2;
    else if (q < 0.35 && free(c0, r + 1)) h = 2;
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) used[(r + j) * COLS + c0 + i] = 1;
    let k; do { k = Math.floor(rnd() * (isLive ? 16 : atlas.count)); } while (k === last && !isLive); last = k;
    // atlas rectangle, cropped to the tile's shape (cover): wide tiles take the middle band, tall ones the middle column
    let ax = isLive ? (k % 4) * 0.25 : (k % atlas.cols) / atlas.cols, ay = isLive ? Math.floor(k / 4) * 0.25 : Math.floor(k / atlas.cols) / atlas.rows;
    let aw = isLive ? 0.25 : 1 / atlas.cols, ah = isLive ? 0.25 : 1 / atlas.rows;
    if (w > h) { ay += ah * 0.25; ah *= 0.5; } else if (h > w) { ax += aw * 0.25; aw *= 0.5; }
    const seg = w * 3, base = pos.length / 3, a0 = c0 / COLS * 6.2832, z0 = -r * CELL, flip = rnd() < 0.5;
    for (let j = 0; j <= 1; j++) for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * w / COLS * 6.2832;
      pos.push(Math.cos(a) * R, Math.sin(a) * R, z0 - j * h * CELL);
      // u runs around the wall, v runs down the tunnel; half the tiles are turned to face the other way, as on a pinboard
      uv.push(flip ? 1 - i / seg : i / seg, flip ? j : 1 - j); rect.push(ax, ay, aw, ah); liveA.push(isLive ? 1 : 0);
    }
    for (let i = 0; i < seg; i++) { const a = base + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aRect', new THREE.Float32BufferAttribute(rect, 4)); geo.setAttribute('aLive', new THREE.Float32BufferAttribute(liveA, 1)); geo.setIndex(idx);
  const U = { uAtlas: { value: tex }, uLive: { value: liveTex }, uFog: { value: new THREE.Vector3(0.98, 0.98, 0.98) }, uFar: { value: 62 }, uWhite: { value: 0 }, uBlur: { value: 0 },
    uCamZ: { value: 0 }, uBend: { value: new THREE.Vector2() } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; scene.add(mesh);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < h ? 96 : 74; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let p = 0, seen = 0, active = false, t0 = performance.now(), lastLive = 0, blur = 0;
  const ease = (x) => x * x * (3 - 2 * x);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!active) return;
    const time = (now - t0) / 1000;
    if (!still && now - lastLive > 66) { live.draw(time); liveTex.needsUpdate = true; lastLive = now; }
    const v = Math.abs(p - seen); seen += (p - seen) * 0.14;                     // eased position, and its speed for the smear
    blur += ((still ? 0 : Math.min(0.7, v * 14 + Math.max(0, seen - 0.72) * 2.0)) - blur) * 0.12;
    // the mouth is seen from above and to one side; the camera swings onto the axis as it goes in, and the tunnel straightens
    const sw = 1 - ease(Math.min(1, seen / 0.3)), z = 2.5 - seen * (LEN - 62);
    camera.position.set(sw * 2.7, sw * 1.7, z);
    camera.rotation.set(-sw * 0.34, sw * 0.46, (still ? 0 : time * 0.03) + seen * 2.6);
    const b = (1 - ease(Math.min(1, seen / 0.55))) * 0.0026;
    U.uBend.value.set(-b * 1.1 + Math.sin(seen * 9.0) * 0.0005 * (1 - seen), -b * 0.7);
    U.uCamZ.value = z; U.uBlur.value = blur; U.uWhite.value = Math.max(0, (seen - 0.84) / 0.16);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { set(v) { p = Math.min(1, Math.max(0, v)); if (still) seen = p; }, show(on) { if (on && !active) resize(); active = on; } };
}
