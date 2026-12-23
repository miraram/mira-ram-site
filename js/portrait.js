// The portrait: a pencil sketch drawn as a paper cut-out, and a liquid glass blob that follows the pointer anywhere
// on the stage. Over the drawing the glass shows the colour cartoon; over the background it tints the page light blue
// and frosts the big name behind it, so the letters stay readable but soft. The glass bends what is under its edge,
// splits colour slightly at the rim, carries a highlight, buds small drops and swells when pressed.
// createPortrait(canvas) returns { set({dark, on}), theme({glass, sweater, name, bg}), setName(spans), show(on) }.
import * as THREE from '../vendor/three/three.module.min.js';

const N = 8;
const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uSketch, uToon, uMask, uNameTex;
uniform vec2 uRes, uBox;          // canvas size in px; portrait size as a fraction of the canvas (w, h)
uniform float uCut;               // how much of the picture's height hangs below the bottom edge (fraction of the picture)
uniform vec3 uPts[${N}];          // blob points: x, y in canvas uv, z radius (fraction of canvas height)
uniform float uTime, uDark, uOn;
uniform vec3 uInk, uPaper, uGlass, uSweater, uNameCol, uBg;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec2 toPic(vec2 uv) { return vec2((uv.x - 0.5) / uBox.x + 0.5, uv.y / uBox.y + uCut); }
float name(vec2 uv) {             // the big name behind the glass, blurred
  float a = texture2D(uNameTex, uv).r * 2.0;
  for (int i = 0; i < 8; i++) { float an = float(i) * 0.7854; vec2 d = vec2(cos(an), sin(an)) * vec2(uRes.y / uRes.x, 1.0);
    a += texture2D(uNameTex, uv + d * 0.011).r + texture2D(uNameTex, uv + d * 0.022).r * 0.6; }
  return a / 14.8;
}
vec3 under(vec2 uv) {             // what the glass shows at a point of the stage
  vec2 q = toPic(uv); float inside = step(0.0, q.x) * step(q.x, 1.0) * step(q.y, 1.0);
  vec3 toon = texture2D(uToon, clamp(q, 0.002, 0.998)).rgb;
  float isBg = 1.0 - smoothstep(0.16, 0.34, distance(toon, vec3(0.165, 0.23, 1.0)));
  float isSw = smoothstep(0.16, 0.3, toon.r - max(toon.g, toon.b)) * (1.0 - smoothstep(0.05, 0.14, abs(toon.g - toon.b))) * (1.0 - smoothstep(0.36, 0.42, q.y));
  vec3 tc = mix(toon, uSweater * clamp(lum(toon) / 0.6, 0.0, 1.25), isSw);
  float onFig = texture2D(uMask, clamp(q, 0.002, 0.998)).r * inside;                         // the letters never show through the drawing itself
  vec3 frost = mix(mix(uBg, uGlass, 0.9), mix(uNameCol, uGlass, 0.35), name(uv) * 0.72 * (1.0 - onFig));       // tinted page, soft letters
  return mix(tc, frost, max(isBg, 1.0 - inside));
}
void main() {
  float asp = uRes.x / uRes.y;
  vec2 q = toPic(vUv);
  float inside = step(0.0, q.x) * step(q.x, 1.0) * step(q.y, 1.0);
  vec2 tq = clamp(q, 0.002, 0.998);
  vec3 sk = texture2D(uSketch, tq).rgb, toon = texture2D(uToon, tq).rgb;
  float fig = texture2D(uMask, tq).r * inside;
  float ink = smoothstep(0.03, 0.9, 1.0 - lum(sk)) * inside;
  float isSw = smoothstep(0.16, 0.3, toon.r - max(toon.g, toon.b)) * (1.0 - smoothstep(0.05, 0.14, abs(toon.g - toon.b))) * (1.0 - smoothstep(0.36, 0.42, q.y)) * fig;

  // the blob: points chasing the pointer, summed as a field; its slope gives the direction the glass bends light
  vec2 p = vec2(vUv.x * asp, vUv.y), g = vec2(0.0);
  float f = 0.0;
  for (int i = 0; i < ${N}; i++) { vec2 d = p - vec2(uPts[i].x * asp, uPts[i].y); float r2 = uPts[i].z * uPts[i].z, d2 = dot(d, d) + 1e-5; f += r2 / d2; g += -2.0 * r2 * d / (d2 * d2); }
  f += (noise(p * 4.0 + uTime * 0.35) - 0.5) * 0.5 + (noise(p * 11.0 - uTime * 0.5) - 0.5) * 0.16;
  vec2 n = g / (length(g) + 1e-4);                                   // points to the middle of the blob
  float m = smoothstep(0.97, 1.03, f) * uOn;
  float lip = (1.0 - smoothstep(1.0, 2.1, f)) * m;                   // 1 at the rim, 0 well inside

  // sketch: paper cut-out with pencil on top. When the stage darkens the drawing is dimmed, not inverted,
  // and the sweater is left white.
  vec3 col = mix(uPaper, uInk, ink);
  vec3 dim = col * vec3(0.2, 0.2, 0.21) + vec3(0.012);
  dim = mix(dim, vec3(0.3) * (1.0 - ink * 0.6), isSw);            // a shade lighter than the dimmed skin
  col = mix(col, dim, uDark);
  float a = max(fig, ink);

  // glass: the scene underneath, pushed outward at the rim like a lens, with red and blue pulled apart a little
  vec2 bend = n * lip * lip * vec2(1.0 / asp, 1.0);
  vec3 gl = vec3(under(vUv + bend * 0.046).r, under(vUv + bend * 0.040).g, under(vUv + bend * 0.034).b);
  float light = dot(n, normalize(vec2(0.55, -0.83)));               // lit from the upper left
  gl += vec3(1.0) * pow(max(light, 0.0), 3.0) * lip * 0.42;          // highlight on the lit side of the rim
  gl *= 1.0 - pow(max(-light, 0.0), 2.0) * lip * 0.22;               // and a soft shade on the other
  gl = mix(gl, vec3(1.0), smoothstep(0.55, 1.0, lip) * 0.5);         // a bright hairline right at the edge
  gl += (hash(vUv * uRes + uTime) - 0.5) * 0.025;                    // a little grain in the glass
  col = mix(col, gl * mix(1.0, 0.25, uDark), m); a = max(a, m);
  float halo = smoothstep(0.8, 1.0, f) * (1.0 - m) * uOn;            // a faint shadow where the glass sits on the page
  col = mix(col, col * 0.86, halo * a); a = max(a, halo * 0.1);
  gl_FragColor = vec4(col * a, a);
}`;

// colours go to the shader as written (no colour management: the textures are used as written too)
const raw = (h) => { const n = typeof h === 'string' ? parseInt(h.replace('#', ''), 16) : h; return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };

export function createPortrait(canvas, { sketch = 'img/sketch.jpg', toon = 'img/toon.jpg', mask = 'img/mask.png' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const load = (src) => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
  const pts = Array.from({ length: N }, () => new THREE.Vector3(0.5, 0.5, 0));
  const nameCv = document.createElement('canvas'); nameCv.width = nameCv.height = 4;
  const nameTex = new THREE.CanvasTexture(nameCv); nameTex.colorSpace = THREE.NoColorSpace; nameTex.minFilter = THREE.LinearFilter; nameTex.generateMipmaps = false;
  const U = { uSketch: { value: load(sketch) }, uToon: { value: load(toon) }, uMask: { value: load(mask) }, uNameTex: { value: nameTex }, uRes: { value: new THREE.Vector2(1, 1) }, uBox: { value: new THREE.Vector2(0.5, 0.9) },
    uCut: { value: 0.17 }, uPts: { value: pts }, uTime: { value: 0 }, uDark: { value: 0 }, uOn: { value: 1 },
    uInk: { value: raw(0x111111) }, uPaper: { value: raw(0xf6f6f2) }, uGlass: { value: raw(0xbfe3ff) }, uSweater: { value: raw(0xff5a6e) }, uNameCol: { value: raw(0x111111) }, uBg: { value: raw(0xefefed) } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FRAG, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' })));

  let active = false, W = 1, H = 1, zoom = 1;
  function layout() {
    if (!W || !H) return;
    // the picture is 3:4; on wide screens it stands about 1.14 screens tall, on phones as wide as the screen allows
    const bh = (W < H ? Math.min(0.9, (W * 1.5 * 4 / 3) / H) : 1.14) * zoom;
    U.uBox.value.set(bh * H * 0.75 / W, bh);
  }
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(W, H, false); U.uRes.value.set(W, H); layout();
  }
  addEventListener('resize', resize); resize();

  // The big name is page text behind this canvas, so the glass cannot blur it directly. A copy of the letters is drawn
  // into a small texture at the same place and size, and the glass shows a blurred version of that copy.
  function setName(spans) {
    const box = canvas.getBoundingClientRect(); if (!box.width) return;
    const k = 0.5; nameCv.width = Math.round(box.width * k); nameCv.height = Math.round(box.height * k);
    const c = nameCv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, nameCv.width, nameCv.height); c.fillStyle = '#fff';
    for (const el of spans) {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), text = el.textContent.toUpperCase();
      c.font = `${cs.fontWeight} ${fs * k}px ${cs.fontFamily}`; if ('fontStretch' in c) c.fontStretch = 'ultra-expanded';
      const m = c.measureText(text), asc = m.fontBoundingBoxAscent || fs * k * 0.9, desc = m.fontBoundingBoxDescent || fs * k * 0.25;
      const base = (r.top - box.top) * k + (r.height * k - (asc + desc)) / 2 + asc, sx = (r.width * k) / Math.max(1, m.width);
      c.save(); c.translate((r.left - box.left) * k, base); c.scale(sx, 1); c.fillText(text, 0, 0); c.restore();   // widths are matched to the page, whatever the browser's font support
    }
    nameTex.dispose(); nameTex.needsUpdate = true;        // the size changed, so the old texture storage is dropped
  }

  // pointer: where the blob wants to be. With no pointer (touch, or before the first move) it wanders on its own.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const want = { x: 0.62, y: 0.6 }; let lastMove = -1e9, size = 0, kick = 0;
  const onMove = (e) => { const r = canvas.getBoundingClientRect(); if (!r.width) return;
    want.x = (e.clientX - r.left) / r.width; want.y = 1 - (e.clientY - r.top) / r.height; lastMove = performance.now(); };
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerdown', (e) => { onMove(e); kick = 1; }, { passive: true });

  const t0 = performance.now(); let prev = t0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!active || !W) return;
    const time = (now - t0) / 1000, dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (now - lastMove > 2600 && !still) {                       // idle: drift over the face
      const bx = U.uBox.value.x, by = U.uBox.value.y;
      want.x = 0.5 + Math.sin(time * 0.55) * bx * 0.3; want.y = by * (0.5 + Math.sin(time * 0.83 + 1.3) * 0.14);
    }
    kick *= Math.exp(-dt * 3.2);                                  // a press makes the glass swell and settle
    const base = (W < H ? 0.17 : 0.27), target = base * (still ? 1 : 1 + Math.sin(time * 1.7) * 0.04 + kick * 0.45);
    size += (target - size) * Math.min(1, dt * 5);
    for (let i = 0; i < 6; i++) {                                 // a head and a tail: each point follows the one before, more slowly
      const k = Math.min(1, dt * (15 - i * 2.2)), lead = i ? pts[i - 1] : want;
      pts[i].x += (lead.x - pts[i].x) * k; pts[i].y += (lead.y - pts[i].y) * k;
      pts[i].z = size * (i ? 0.6 - i * 0.065 : 1) * 0.62;
    }
    for (let i = 6; i < N; i++) {                                 // two small drops circling the head, budding off and merging back
      const an = time * (i === 6 ? 0.9 : -0.6) + i * 2.1, rad = size * (0.72 + 0.2 * Math.sin(time * 1.3 + i)) * (still ? 0 : 1);
      pts[i].x = pts[0].x + Math.cos(an) * rad * H / W; pts[i].y = pts[0].y + Math.sin(an) * rad; pts[i].z = size * (0.2 + 0.05 * Math.sin(time * 2.1 + i));
    }
    U.uTime.value = still ? 0 : time;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return {
    // dark 0..1 dims the drawing and pulls it back a little; on 0..1 shows the glass
    set({ dark, on }) {
      if (dark != null) { U.uDark.value = dark; zoom = 1 - dark * 0.2; layout(); }
      if (on != null) U.uOn.value = on;
    },
    theme({ glass, sweater, name, bg }) { U.uGlass.value.copy(raw(glass)); U.uSweater.value.copy(raw(sweater)); U.uNameCol.value.copy(raw(name)); if (bg) U.uBg.value.copy(raw(bg)); },
    setName,
    show(v) { if (v && !active) { resize(); prev = performance.now(); } active = v; },
  };
}
