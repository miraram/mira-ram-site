// The constellation behind the chapters: nodes joined by thin lines, drifting past as the page scrolls.
// createGraph(canvas) returns { set(p), show(on) } with p the scroll position through the chapters (0..1).
import * as THREE from '../vendor/three/three.module.min.js';

export function createGraph(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 80);
  scene.fog = new THREE.Fog(0x000000, 6, 34);   // only used for its near/far; colours stay white and fade by alpha below
  let s = 7; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const DEPTH = 150, N = innerWidth < 760 ? 90 : 170, nodes = [];
  for (let i = 0; i < N; i++) { const a = rnd() * 6.283, r = 2.6 + rnd() * 9; nodes.push(new THREE.Vector3(Math.cos(a) * r * 1.5, Math.sin(a) * r, -rnd() * DEPTH)); }
  const seg = [];
  nodes.forEach((a, i) => { nodes.map((b, j) => [a.distanceTo(b), j]).filter(([d, j]) => j !== i).sort((x, y) => x[0] - y[0]).slice(0, 2)
    .forEach(([d, j]) => { if (d < 13) seg.push(a.x, a.y, a.z, nodes[j].x, nodes[j].y, nodes[j].z); }); });
  const fade = (m) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>',
    'gl_FragColor.a *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth); gl_FragColor.a *= smoothstep(0.4, 3.0, vFogDepth);'); }; return m; };
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  const lines = new THREE.LineSegments(lg, fade(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false })));
  const pg = new THREE.BufferGeometry().setFromPoints(nodes);
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; const d = dot.getContext('2d');
  d.fillStyle = '#fff'; d.beginPath(); d.arc(32, 32, 26, 0, 7); d.fill();
  const points = new THREE.Points(pg, fade(new THREE.PointsMaterial({ color: 0xffffff, size: 0.26, map: new THREE.CanvasTexture(dot), transparent: true, opacity: 0.95, depthWrite: false, alphaTest: 0.1 })));
  // two copies end to end, so the flight can loop
  const g1 = new THREE.Group(), g2 = new THREE.Group(); g1.add(lines, points); g2.add(lines.clone(), points.clone()); g2.position.z = -DEPTH; scene.add(g1, g2);

  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let p = 0, z = 0, active = false, t0 = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); if (!active) return;
    const time = (now - t0) / 1000, want = p * DEPTH * 0.9 + (still ? 0 : time * 0.25);
    z += (want - z) * 0.08;
    camera.position.set(Math.sin(time * 0.1) * 0.5, Math.cos(time * 0.13) * 0.3, -(z % DEPTH)); camera.rotation.z = z * 0.006;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { set(v) { p = v; }, show(on) { if (on && !active) resize(); active = on; } };
}
