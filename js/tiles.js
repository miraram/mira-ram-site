// The tunnel's walls: an atlas of square tiles drawn here to read like screenshots and photos of work in progress:
// code editors, terminals, CAD views, documents, type specimens, charts, sheet music, flat colour cards.
// Pictures listed in media/manifest.json (and img/tile-*.jpg) join them; your own videos replace the animated tiles.
const K = { white: '#ffffff', paper: '#f4f4f2', grey: '#e6e6e4', mid: '#9a9a98', black: '#0b0b0c', coal: '#17181a', ink: '#111111',
  green: '#1fb35a', purple: '#b44dff', yellow: '#f6e23c', blue: '#1b33ff', orange: '#ff6a3a', pink: '#f7a8d8', red: '#ff2d1f', brown: '#3a1c0c', cream: '#f3ead8' };
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const fill = (c, S, col) => { c.fillStyle = col; c.fillRect(0, 0, S, S); };
const mono = (c, S, px, w = 400) => { c.font = `${w} ${S * px}px "IBM Plex Mono", monospace`; };
const sans = (c, S, px, w = 500) => { c.font = `${w} ${S * px}px Inter, system-ui, sans-serif`; };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const greyLines = (c, S, x, y, w, n, col, gap = 0.034, seed = 3) => { const R = rng(seed); c.fillStyle = col;
  for (let i = 0; i < n; i++) c.fillRect(S * x, S * (y + i * gap), S * w * (i === n - 1 ? 0.4 + R() * 0.3 : 0.86 + R() * 0.14), S * 0.011); };

// ---- screens ----
function editor(c, S, lines, title) {                       // dark code editor with a tab bar and line numbers
  fill(c, S, K.coal); c.fillStyle = '#0f1011'; c.fillRect(0, 0, S, S * 0.09);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(S * (0.05 + i * 0.04), S * 0.045, S * 0.012, 0, 7); c.fill(); });
  mono(c, S, 0.03); c.fillStyle = '#8b8d91'; c.fillText(title, S * 0.2, S * 0.056);
  mono(c, S, 0.036); const pal = { k: '#c792ea', f: '#82aaff', n: '#f78c6c', s: '#c3e88d', c: '#5c6370', d: '#d6d8dc' };
  lines.forEach((row, i) => { const y = S * (0.17 + i * 0.062); c.fillStyle = '#4a4d52'; c.fillText(String(i + 1).padStart(2, ' '), S * 0.04, y);
    let x = S * 0.13; for (const [t, k] of row) { c.fillStyle = pal[k] || pal.d; c.fillText(t, x, y); x += c.measureText(t).width; } });
}
function terminal(c, S, lines, fg = '#3ddc84') {
  fill(c, S, K.black); mono(c, S, 0.034); lines.forEach((l, i) => { c.fillStyle = l[0] === '$' ? '#ffffff' : l[0] === '!' ? '#ffcf5c' : fg; c.fillText(l.replace(/^!/, ''), S * 0.06, S * (0.11 + i * 0.058)); });
}
function doc(c, S, title, seed, fig) {                      // a page of a paper: title, byline, body, sometimes a figure
  fill(c, S, K.white); c.fillStyle = K.ink; c.font = `500 ${S * 0.052}px Georgia, serif`;
  title.forEach((t, i) => c.fillText(t, S * 0.1, S * (0.15 + i * 0.065)));
  const y0 = 0.15 + title.length * 0.065; c.fillStyle = K.mid; mono(c, S, 0.024); c.fillText('M. RAM · DRAFT', S * 0.1, S * (y0 + 0.01));
  if (fig) { c.fillStyle = K.paper; c.fillRect(S * 0.1, S * (y0 + 0.05), S * 0.8, S * 0.24); fig(c, S * 0.1, S * (y0 + 0.05), S * 0.8, S * 0.24);
    greyLines(c, S, 0.1, y0 + 0.34, 0.8, Math.floor((0.92 - y0 - 0.34) / 0.034), '#c9c9c7', 0.034, seed); }
  else { greyLines(c, S, 0.1, y0 + 0.06, 0.37, Math.floor((0.9 - y0) / 0.034), '#c9c9c7', 0.034, seed); greyLines(c, S, 0.53, y0 + 0.06, 0.37, Math.floor((0.9 - y0) / 0.034), '#c9c9c7', 0.034, seed + 9); }
}
function cad(c, S, dark) {                                  // CAD viewport: toolbar, grid floor, a lattice pylon in isometric, view cube
  fill(c, S, dark ? '#1d2026' : '#eceef1'); c.fillStyle = dark ? '#2a2e36' : '#ffffff'; c.fillRect(0, 0, S, S * 0.1);
  for (let i = 0; i < 9; i++) { c.fillStyle = dark ? '#4b515c' : '#c8ccd3'; rr(c, S * (0.04 + i * 0.065), S * 0.03, S * 0.04, S * 0.04, S * 0.008); c.fill(); }
  c.strokeStyle = dark ? '#343944' : '#d5d8de'; c.lineWidth = S * 0.003;
  for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(S * (0.5 + i * 0.08 - 0.42), S * (0.78 - (i * 0.04 - 0.21) - 0.21)); c.lineTo(S * (0.5 + i * 0.08 + 0.42), S * (0.78 - (i * 0.04 + 0.21) + 0.21 - 0.42 + 0.42)); c.stroke(); }
  const col = dark ? '#8fb0ff' : '#2b4bff'; c.strokeStyle = col; c.lineWidth = S * 0.006;
  const ell = (cx, cy, rx) => { c.beginPath(); c.ellipse(S * cx, S * cy, S * rx, S * rx * 0.36, 0, 0, 7); c.stroke(); };
  ell(0.5, 0.24, 0.16); ell(0.5, 0.42, 0.12); ell(0.5, 0.7, 0.07);
  c.beginPath(); c.moveTo(S * 0.34, S * 0.24); c.lineTo(S * 0.38, S * 0.42); c.lineTo(S * 0.43, S * 0.7); c.moveTo(S * 0.66, S * 0.24); c.lineTo(S * 0.62, S * 0.42); c.lineTo(S * 0.57, S * 0.7); c.stroke();
  c.lineWidth = S * 0.0035; for (let i = 0; i < 9; i++) { const t = i / 8, y = 0.45 + t * 0.24, w = 0.12 - t * 0.05; c.beginPath();
    for (let x = -w; x <= w; x += 0.005) { const yy = y + Math.sin((x / w) * 6 + i * 1.7) * 0.012; x === -w ? c.moveTo(S * (0.5 + x), S * yy) : c.lineTo(S * (0.5 + x), S * yy); } c.stroke(); }
  c.fillStyle = dark ? '#c9ccd3' : '#22252b'; c.fillRect(S * 0.4, S * 0.74, S * 0.26, S * 0.035);
  c.strokeStyle = dark ? '#6b7280' : '#8b919c'; c.lineWidth = S * 0.004; c.strokeRect(S * 0.82, S * 0.14, S * 0.11, S * 0.11); mono(c, S, 0.024); c.fillStyle = c.strokeStyle; c.fillText('FRONT', S * 0.83, S * 0.205);
  c.fillStyle = '#ff5a3a'; c.fillText('152.4', S * 0.7, S * 0.5); c.strokeStyle = '#ff5a3a'; c.beginPath(); c.moveTo(S * 0.68, S * 0.24); c.lineTo(S * 0.68, S * 0.7); c.stroke();
}
function slicer(c, S) {                                     // print preview: stacked toolpath layers
  fill(c, S, '#202226'); const R = rng(41);
  for (let i = 0; i < 46; i++) { const t = i / 45, y = 0.86 - t * 0.66, w = 0.1 + Math.sin(t * 3.1) * 0.05 + 0.1 * (1 - t); c.strokeStyle = `hsl(${40 - t * 30}, 95%, ${52 + R() * 8}%)`; c.lineWidth = S * 0.008;
    c.beginPath(); c.ellipse(S * 0.5, S * y, S * w, S * w * 0.3, 0, 0, 7); c.stroke(); }
  mono(c, S, 0.028); c.fillStyle = '#9aa0a8'; c.fillText('LAYER 212 / 460   0.2 mm   TPU 95A', S * 0.06, S * 0.08); c.fillStyle = '#35d07f'; c.fillRect(S * 0.06, S * 0.93, S * 0.52, S * 0.012); c.fillStyle = '#3a3d43'; c.fillRect(S * 0.58, S * 0.93, S * 0.36, S * 0.012);
}
function ribbon(c, S, seed, bg = K.black) {                 // protein viewer: tubes and coils on black
  fill(c, S, bg); const R = rng(seed);
  for (const [hue, cx] of [[215, 0.36], [8, 0.66]]) { let x = cx, y = 0.5; c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 34; i++) { const nx = cx + (R() - 0.5) * 0.36, ny = 0.5 + (R() - 0.5) * 0.62; c.strokeStyle = `hsl(${hue + i * 3}, 85%, ${45 + (i % 5) * 6}%)`; c.lineWidth = S * (i % 4 === 0 ? 0.03 : 0.012);
      c.beginPath(); c.moveTo(S * x, S * y); c.quadraticCurveTo(S * (x + (R() - 0.5) * 0.2), S * (y + (R() - 0.5) * 0.2), S * nx, S * ny); c.stroke(); x = nx; y = ny; } }
  c.fillStyle = K.yellow; for (const [x, y] of [[.5, .48], [.53, .53], [.48, .55]]) { c.beginPath(); c.arc(S * x, S * y, S * 0.022, 0, 7); c.fill(); }
  mono(c, S, 0.026); c.fillStyle = '#8d9097'; c.fillText('SR-B1 · DOCK4   chain A/B', S * 0.05, S * 0.94);
}
function sheet(c, S) {                                      // spreadsheet of docking scores
  fill(c, S, K.white); c.fillStyle = '#1e7b45'; c.fillRect(0, 0, S, S * 0.08); c.fillStyle = '#f1f3f1'; c.fillRect(0, S * 0.08, S, S * 0.07);
  mono(c, S, 0.028); const R = rng(77), cols = ['ligand', 'ΔG', 'RMSD', 'H-bond'];
  c.strokeStyle = '#dcdedc'; c.lineWidth = S * 0.002;
  for (let r = 0; r < 14; r++) { const y = S * (0.15 + r * 0.06); c.beginPath(); c.moveTo(0, y); c.lineTo(S, y); c.stroke();
    cols.forEach((h, i) => { c.fillStyle = r ? (i === 1 && r < 4 ? '#1e7b45' : '#333') : '#111'; c.fillText(r ? [`L-${String(r).padStart(3, '0')}`, (-9.4 + r * 0.27 + R() * 0.1).toFixed(2), (0.6 + R() * 2).toFixed(2), String(1 + Math.floor(R() * 6))][i] : h, S * (0.05 + i * 0.24), y + S * 0.042); }); }
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(S * (0.03 + i * 0.24), S * 0.08); c.lineTo(S * (0.03 + i * 0.24), S); c.stroke(); }
}
function specimen(c, S, big, small, bg, fg, serif) {         // type specimen: one huge glyph group and a caption
  fill(c, S, bg); c.fillStyle = fg; let px = 0.6; const set = () => { c.font = serif ? `400 ${S * px}px Georgia, serif` : `600 ${S * px}px Inter, sans-serif`; };
  set(); while (c.measureText(big).width > S * 0.86 && px > 0.1) { px -= 0.02; set(); }
  c.fillText(big, S * 0.07, S * (0.5 + px * 0.34)); mono(c, S, 0.03); c.fillText(small, S * 0.07, S * 0.1);
}
function card(c, S, bg, fg, label, sub) {                    // flat colour card with a small label
  fill(c, S, bg); c.fillStyle = fg; sans(c, S, 0.05, 600); c.fillText(label, S * 0.08, S * 0.84); mono(c, S, 0.028); c.fillText(sub, S * 0.08, S * 0.9);
}
function fieldMap(c, S, t = 1, dark) {                       // robot field from above with the autonomous path
  fill(c, S, dark ? '#101113' : '#d9dadc'); const m = 0.08, w = 0.84; c.fillStyle = dark ? '#2a2c30' : '#8d9096'; c.fillRect(S * m, S * m, S * w, S * w);
  c.strokeStyle = dark ? '#3b3e44' : '#a1a4aa'; c.lineWidth = S * 0.004; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(S * (m + w * i / 6), S * m); c.lineTo(S * (m + w * i / 6), S * (m + w)); c.moveTo(S * m, S * (m + w * i / 6)); c.lineTo(S * (m + w), S * (m + w * i / 6)); c.stroke(); }
  c.strokeStyle = '#fff'; c.lineWidth = S * 0.008; c.beginPath(); c.moveTo(S * m, S * 0.5); c.lineTo(S * (m + w), S * 0.5); c.stroke();
  const pts = [[.08, .9], [.1, .45], [.38, .3], [.25, .1], [.6, .1], [.66, .42], [.48, .7], [.8, .85], [.92, .5], [.9, .12]], n = Math.min(pts.length, Math.max(2, Math.ceil(pts.length * t)));
  c.strokeStyle = '#ff3b30'; c.lineWidth = S * 0.014; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.slice(0, n).forEach(([x, y], i) => (i ? c.lineTo(S * (m + w * x), S * (m + w * y)) : c.moveTo(S * (m + w * x), S * (m + w * y)))); c.stroke();
  c.fillStyle = '#ffe14a'; pts.slice(0, n).forEach(([x, y]) => { c.beginPath(); c.arc(S * (m + w * x), S * (m + w * y), S * 0.016, 0, 7); c.fill(); });
  const [rx, ry] = pts[n - 1]; c.fillStyle = '#1b33ff'; c.fillRect(S * (m + w * rx) - S * 0.035, S * (m + w * ry) - S * 0.035, S * 0.07, S * 0.07);
}
function music(c, S, bg, fg, seed) {                         // a line of viola part: staves, alto clef, notes
  fill(c, S, bg); const R = rng(seed); c.strokeStyle = fg; c.fillStyle = fg;
  for (let s = 0; s < 3; s++) { const y0 = 0.16 + s * 0.28; c.lineWidth = S * 0.003; for (let l = 0; l < 5; l++) { c.beginPath(); c.moveTo(S * 0.06, S * (y0 + l * 0.03)); c.lineTo(S * 0.94, S * (y0 + l * 0.03)); c.stroke(); }
    c.fillRect(S * 0.07, S * y0, S * 0.012, S * 0.12); c.lineWidth = S * 0.006; c.beginPath(); c.arc(S * 0.115, S * (y0 + 0.03), S * 0.028, -1.5, 1.5); c.stroke(); c.beginPath(); c.arc(S * 0.115, S * (y0 + 0.09), S * 0.028, -1.5, 1.5); c.stroke();
    let x = 0.2; while (x < 0.9) { const y = y0 + 0.015 * Math.floor(R() * 9), up = y > y0 + 0.06; c.beginPath(); c.ellipse(S * x, S * y, S * 0.017, S * 0.012, -0.4, 0, 7); c.fill();
      c.lineWidth = S * 0.004; c.beginPath(); c.moveTo(S * (x + (up ? 0.015 : -0.015)), S * y); c.lineTo(S * (x + (up ? 0.015 : -0.015)), S * (y + (up ? -0.09 : 0.09))); c.stroke();
      if (R() < 0.3) { c.beginPath(); c.moveTo(S * x, S * (y0 - 0.02)); c.lineTo(S * x, S * (y0 + 0.14)); c.lineWidth = S * 0.002; c.stroke(); } x += 0.05 + R() * 0.05; } }
}
function wave(c, S, t = 0) {                                 // white waveform on black
  fill(c, S, K.black); c.fillStyle = '#fff'; const R = rng(5);
  for (let i = 0; i < 90; i++) { const x = i / 90, a = (0.04 + 0.4 * Math.exp(-((x - 0.5) ** 2) * 14) * (0.4 + R() * 0.6)) * (0.8 + 0.2 * Math.sin(t * 3 + i)); c.fillRect(S * (0.05 + x * 0.9), S * (0.5 - a / 2), S * 0.005, S * a); }
}
function sines(c, S, t = 0) {                                // coloured sine strings on black
  fill(c, S, K.black); ['#ffcf5c', '#ff5a6e', '#7aa2ff', '#3ddc84'].forEach((k, s) => { c.strokeStyle = k; c.lineWidth = S * 0.008; c.beginPath();
    for (let x = 0; x <= S; x += 3) { const y = S * (0.28 + s * 0.15) + Math.sin(x / S * 6.283 * (2 + s) + t * (1 + s * 0.3)) * S * 0.045; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
}
function dots(c, S, inv, seed) {                             // scatter / point cloud
  fill(c, S, inv ? K.black : K.white); c.fillStyle = inv ? '#fff' : '#111'; const R = rng(seed);
  for (let i = 0; i < 900; i++) { const a = R() * 6.283, r = Math.pow(R(), inv ? 0.5 : 1.6) * 0.44; c.fillRect(S * (0.5 + Math.cos(a) * r * (inv ? 1.1 : 1)), S * (0.5 + Math.sin(a) * r * (inv ? 0.5 : 1)), S * 0.006, S * 0.006); }
}
function browser(c, S, dark) {                               // a web page in a browser window
  fill(c, S, dark ? '#0f1114' : '#fff'); c.fillStyle = dark ? '#1c1f24' : '#eeeeec'; c.fillRect(0, 0, S, S * 0.09);
  c.fillStyle = dark ? '#2b2f36' : '#fff'; rr(c, S * 0.2, S * 0.022, S * 0.6, S * 0.046, S * 0.023); c.fill(); mono(c, S, 0.024); c.fillStyle = K.mid; c.fillText('unlimbitedprosthetics.com', S * 0.26, S * 0.054);
  c.fillStyle = dark ? '#fff' : '#111'; sans(c, S, 0.085, 600); ['A leg you can', 'download', 'and print.'].forEach((t, i) => c.fillText(t, S * 0.08, S * (0.3 + i * 0.1)));
  greyLines(c, S, 0.08, 0.6, 0.6, 3, dark ? '#3a3e46' : '#cfcfcd'); c.fillStyle = dark ? K.green : K.blue; rr(c, S * 0.08, S * 0.76, S * 0.34, S * 0.08, S * 0.04); c.fill(); c.fillStyle = '#fff'; sans(c, S, 0.03, 600); c.fillText('Request a device', S * 0.115, S * 0.81);
}
function form(c, S) {                                        // measurement form
  fill(c, S, '#f6f6f4'); c.fillStyle = '#fff'; rr(c, S * 0.1, S * 0.1, S * 0.8, S * 0.8, S * 0.03); c.fill(); c.fillStyle = '#111'; sans(c, S, 0.05, 600); c.fillText('Residual limb', S * 0.16, S * 0.22);
  ['Length  ·  mm', 'Circumference  ·  mm', 'MPT to floor  ·  mm'].forEach((t, i) => { const y = 0.3 + i * 0.15; c.fillStyle = K.mid; mono(c, S, 0.024); c.fillText(t, S * 0.16, S * y);
    c.strokeStyle = '#d6d6d4'; c.lineWidth = S * 0.004; rr(c, S * 0.16, S * (y + 0.02), S * 0.68, S * 0.075, S * 0.012); c.stroke(); c.fillStyle = '#111'; sans(c, S, 0.036); c.fillText(['142', '318', '401'][i], S * 0.19, S * (y + 0.07)); });
  c.fillStyle = K.orange; rr(c, S * 0.16, S * 0.76, S * 0.68, S * 0.08, S * 0.04); c.fill(); c.fillStyle = '#fff'; sans(c, S, 0.032, 600); c.fillText('Resize model', S * 0.4, S * 0.812);
}
function chart(c, S, dark, bars) {
  fill(c, S, dark ? K.black : K.white); const R = rng(bars ? 13 : 29), fg = dark ? '#3ddc84' : '#111'; mono(c, S, 0.026); c.fillStyle = K.mid; c.fillText(bars ? 'teams mentored / season' : 'RMSD (nm) vs time (ns)', S * 0.08, S * 0.1);
  c.strokeStyle = dark ? '#26282c' : '#e4e4e2'; c.lineWidth = S * 0.003; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(S * 0.08, S * (0.22 + i * 0.16)); c.lineTo(S * 0.92, S * (0.22 + i * 0.16)); c.stroke(); }
  if (bars) { for (let i = 0; i < 8; i++) { const h = 0.12 + i * 0.065 + R() * 0.05; c.fillStyle = i === 7 ? K.orange : fg; c.fillRect(S * (0.1 + i * 0.1), S * (0.86 - h), S * 0.07, S * h); } }
  else { c.strokeStyle = fg; c.lineWidth = S * 0.006; c.beginPath(); let y = 0.8; for (let x = 0.08; x <= 0.92; x += 0.008) { y += (0.42 - y) * 0.03 + (R() - 0.5) * 0.03; x === 0.08 ? c.moveTo(S * x, S * y) : c.lineTo(S * x, S * y); } c.stroke(); }
}
function gyroid(c, S, bg, fg, k, z) {
  fill(c, S, bg); const im = c.getImageData(0, 0, S, S), d = im.data, f = parseInt(fg.slice(1), 16);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S * k, Y = y / S * k, g = Math.sin(X) * Math.cos(Y) + Math.sin(Y) * Math.cos(z) + Math.sin(z) * Math.cos(X);
    if (Math.abs(g) < 0.22) { const i = (y * S + x) * 4; d[i] = f >> 16; d[i + 1] = (f >> 8) & 255; d[i + 2] = f & 255; } }
  c.putImageData(im, 0, 0);
}
function lamp(c, S, hue = 28) {                              // a warm glow on a dark table, standing in for a photo
  const g = c.createRadialGradient(S * 0.5, S * 0.46, S * 0.02, S * 0.5, S * 0.5, S * 0.62); g.addColorStop(0, `hsl(${hue + 18}, 100%, 88%)`); g.addColorStop(0.22, `hsl(${hue}, 95%, 62%)`); g.addColorStop(0.55, `hsl(${hue - 10}, 70%, 22%)`); g.addColorStop(1, '#120803');
  c.fillStyle = g; c.fillRect(0, 0, S, S); c.fillStyle = `hsl(${hue + 16}, 90%, 84%)`; c.beginPath(); c.ellipse(S * 0.5, S * 0.44, S * 0.2, S * 0.1, 0, 0, 7); c.fill();
  c.fillStyle = `hsl(${hue + 10}, 80%, 74%)`; c.beginPath(); c.ellipse(S * 0.5, S * 0.52, S * 0.15, S * 0.07, 0, 0, 7); c.fill();
}
function phone(c, S) {                                       // a phone screen with a results list
  fill(c, S, '#e9e9e7'); c.fillStyle = '#111'; rr(c, S * 0.27, S * 0.06, S * 0.46, S * 0.88, S * 0.06); c.fill(); c.fillStyle = '#fff'; rr(c, S * 0.29, S * 0.08, S * 0.42, S * 0.84, S * 0.045); c.fill();
  c.fillStyle = '#111'; sans(c, S, 0.04, 600); c.fillText('Volunteers', S * 0.33, S * 0.2); for (let i = 0; i < 5; i++) { const y = 0.26 + i * 0.12; c.fillStyle = ['#1b33ff', '#ff6a3a', '#1fb35a', '#b44dff', '#111'][i]; rr(c, S * 0.33, S * y, S * 0.07, S * 0.07, S * 0.015); c.fill();
    c.fillStyle = '#111'; c.fillRect(S * 0.43, S * (y + 0.015), S * 0.18, S * 0.012); c.fillStyle = '#c4c4c2'; c.fillRect(S * 0.43, S * (y + 0.043), S * 0.12, S * 0.01); }
}
function picture(c, S, img, bg = K.black) {
  fill(c, S, bg); const k = Math.max(S / img.width, S / img.height), w = img.width * k, h = img.height * k; c.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
}
const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

const PID = [[['void ', 'k'], ['drivePID', 'f'], ['(double target) {', 'd']], [['  double ', 'k'], ['kP = ', 'd'], ['0.62', 'n'], [', kD = ', 'd'], ['4.1', 'n'], [';', 'd']], [['  while ', 'k'], ['(fabs(err) > ', 'd'], ['0.5', 'n'], [') {', 'd']],
  [['    err = target - ', 'd'], ['odom', 'f'], ['.y();', 'd']], [['    out = kP*err + kD*(err-prev);', 'd']], [['    ', 'd'], ['chassis', 'f'], ['.arcade(out, ', 'd'], ['0', 'n'], [');', 'd']], [['    prev = err; ', 'd'], ['pros::delay', 'f'], ['(', 'd'], ['10', 'n'], [');', 'd']], [['  }', 'd']], [['}', 'd']],
  [['// 97 pt skills run', 'c']], [['moveTo', 'f'], ['(', 'd'], ['24', 'n'], [', ', 'd'], ['48', 'n'], [', ', 'd'], ['90', 'n'], [');', 'd']], [['intake', 'f'], ['.spin(fwd);', 'd']]];
const ODOM = [[['struct ', 'k'], ['Pose ', 'f'], ['{ double x, y, th; };', 'd']], [['Pose ', 'f'], ['update', 'f'], ['(Pose p) {', 'd']], [['  double ', 'k'], ['dL = left.', 'd'], ['delta', 'f'], ['();', 'd']], [['  double ', 'k'], ['dR = right.', 'd'], ['delta', 'f'], ['();', 'd']],
  [['  double ', 'k'], ['dTh = (dL - dR) / ', 'd'], ['TRACK', 'n'], [';', 'd']], [['  p.x += ', 'd'], ['sin', 'f'], ['(p.th) * d;', 'd']], [['  p.y += ', 'd'], ['cos', 'f'], ['(p.th) * d;', 'd']], [['  p.th += dTh;', 'd']], [['  return ', 'k'], ['p;', 'd']], [['}', 'd']], [['// distance sensor reset', 'c']], [['if ', 'k'], ['(wall.', 'd'], ['get', 'f'], ['() < ', 'd'], ['200', 'n'], [') p.x = wall.', 'd'], ['mm', 'f'], ['();', 'd']]];
const GMX = ['$ gmx mdrun -deffnm md_0_1', 'Reading file md_0_1.tpr', 'Using 8 MPI threads', 'starting mdrun "SR-B1 in water"', '50000000 steps, 100000.0 ps', '!step 21840000  remaining 03:12:44', 'Energies (kJ/mol)', '  Potential   -1.2847e+06', '  Temperature  3.0002e+02', '  Pressure     1.0131e+00', 'Writing checkpoint, step 21840000', '!performance  41.2 ns/day', '$ gmx rms -s md_0_1.tpr', 'Select group: Backbone'];
const VINA = ['$ vina --receptor dock4.pdbqt \\', '       --ligand L-014.pdbqt', 'Computing Vina grid ... done.', 'mode | affinity | rmsd l.b.', '-----+----------+----------', '   1 |   -9.4   |   0.000', '   2 |   -9.1   |   1.482', '   3 |   -8.8   |   2.207', '   4 |   -8.6   |   3.911', '   5 |   -8.2   |   2.604', 'Writing output ... done.', '$ pymol out.pdbqt sr-b1.pdb'];
const scatterFig = (c, x, y, w, h) => { const R = rng(8); c.fillStyle = '#1b33ff'; for (let i = 0; i < 60; i++) { const t = R(); c.beginPath(); c.arc(x + w * (0.06 + t * 0.88), y + h * (0.9 - t * 0.7 + (R() - 0.5) * 0.25), w * 0.008, 0, 7); c.fill(); } };
const legFig = (c, x, y, w, h) => { c.strokeStyle = '#111'; c.lineWidth = w * 0.006; for (let i = 0; i < 3; i++) { const cx = x + w * (0.22 + i * 0.28); c.beginPath(); c.moveTo(cx - w * 0.06, y + h * 0.12); c.lineTo(cx + w * 0.06, y + h * 0.12); c.lineTo(cx + w * 0.03, y + h * 0.8); c.lineTo(cx - w * 0.03, y + h * 0.8); c.closePath(); c.stroke(); c.fillStyle = '#111'; c.fillRect(cx - w * 0.04, y + h * 0.82, w * 0.11, h * 0.06); } };

// One 2D canvas holding cols x rows tiles. Returns { canvas, count, cols, rows }.
export async function buildAtlas({ cols = 8, rows = 7, cell = 384 } = {}) {
  await Promise.all([document.fonts.load('600 40px Inter'), document.fonts.load('400 20px "IBM Plex Mono"')]).catch(() => {});
  const cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = rows * cell;
  const c = cv.getContext('2d', { willReadFrequently: true }), tile = document.createElement('canvas'); tile.width = tile.height = cell;
  const t = tile.getContext('2d', { willReadFrequently: true }), S = cell;
  let extra = []; try { const m = await (await fetch('media/manifest.json')).json(); extra = (m.images || []).map((f) => 'media/' + f); } catch (e) { /* no manifest */ }
  const pics = (await Promise.all(['img/tile-viola.jpg', 'img/tile-leg.jpg', 'img/tile-protein.jpg', 'img/tile-field.jpg', ...extra].map(load))).filter(Boolean);
  const draws = [
    () => editor(t, S, PID, 'skills_auton.cpp'), () => doc(t, S, ['Inhibiting the SR-B1 /', 'DOCK4 interaction'], 4, scatterFig), () => specimen(t, S, '97', 'AUTONOMOUS · POINTS', K.white, K.ink), () => cad(t, S, false),
    () => card(t, S, K.green, '#fff', 'TPU 95A', 'foot · heel · straps'), () => terminal(t, S, GMX), () => lamp(t, S, 28), () => fieldMap(t, S, 1, false),
    () => specimen(t, S, 'Aa', 'INTER · 600', K.black, '#fff'), () => sheet(t, S), () => ribbon(t, S, 11), () => card(t, S, K.yellow, K.ink, 'Gyroid', 'lattice infill · 18%'),
    () => music(t, S, K.cream, K.ink, 3), () => slicer(t, S), () => browser(t, S, false), () => dots(t, S, true, 21),
    () => specimen(t, S, '11th', 'IN THE WORLD', K.white, K.red, true), () => card(t, S, K.purple, '#fff', 'Dragon Skin 20', 'socket liner · 6 mm'), () => editor(t, S, ODOM, 'odometry.hpp'), () => form(t, S),
    () => wave(t, S), () => doc(t, S, ['Clinician notes:', 'socket trimlines'], 15, legFig), () => chart(t, S, true, false), () => card(t, S, K.blue, '#fff', 'Onshape', 'parametric assembly v3'),
    () => gyroid(t, S, K.white, '#111111', 15, 0.6), () => terminal(t, S, VINA, '#d6d8dc'), () => specimen(t, S, 'SR-B1', 'DOCK4 · BINDING INTERFACE', K.paper, K.ink), () => cad(t, S, true),
    () => phone(t, S), () => sines(t, S), () => card(t, S, K.orange, K.ink, 'MakerNexus', 'print queue · bay 4'), () => doc(t, S, ['A parametric below-knee', 'prosthetic for local', 'fabrication'], 31),
    () => music(t, S, K.black, '#f1f1ef', 17), () => chart(t, S, false, true), () => specimen(t, S, '60M', 'PEOPLE WITH LIMB LOSS', K.black, K.yellow), () => fieldMap(t, S, 0.7, true),
    () => ribbon(t, S, 47, '#07080c'), () => card(t, S, K.pink, K.ink, 'Boost Robotics', '200+ teams'), () => browser(t, S, true), () => dots(t, S, false, 5),
    () => lamp(t, S, 12), () => specimen(t, S, 'C++', 'PID · ODOMETRY', K.white, K.blue), () => gyroid(t, S, K.black, '#ffffff', 22, 1.4), () => card(t, S, K.white, K.ink, 'Viola', 'since 2013 · alto clef'),
    () => specimen(t, S, '100', 'DEVICES · GOAL', K.red, '#fff'), () => card(t, S, K.black, '#fff', 'AlphaFold', 'Multimer · ColabFold'), () => specimen(t, S, '&', 'NEWSREADER', K.cream, K.brown, true), () => card(t, S, K.grey, K.ink, 'PLA', 'rigid shell · pylon'),
    () => lamp(t, S, 200), () => terminal(t, S, ['$ git log --oneline', 'a41f9c2 socket: wider trimline', '7be0d11 pylon: schwarz-D infill', '3c9aa70 foot: softer heel', 'e2b6f04 params: auto-resize', '19d77ab liner mold 6 mm', '$ git push origin v3'], '#9aa0a8'),
    () => card(t, S, '#111', K.green, 'GROMACS', '41.2 ns/day'), () => specimen(t, S, '3rd', 'IN CALIFORNIA', K.yellow, K.ink, true), () => chart(t, S, false, false), () => card(t, S, K.brown, K.cream, 'Philharmonic', 'San Jose Youth Symphony'),
  ];
  pics.forEach((im, i) => draws.splice(3 + i * 5, 0, () => picture(t, S, im)));
  const n = Math.min(draws.length, cols * rows);
  for (let i = 0; i < n; i++) { t.setTransform(1, 0, 0, 1, 0, 0); t.globalAlpha = 1; draws[i](); c.drawImage(tile, (i % cols) * cell, Math.floor(i / cols) * cell); }
  return { canvas: cv, count: n, cols, rows };
}

// ---- small animated interface pieces, one per live cell ----
const tri = (x) => 1 - Math.abs(((x % 2) + 2) % 2 - 1), sm = (x) => x * x * (3 - 2 * x), cl = (x) => Math.min(1, Math.max(0, x));
function uiToggle(c, S, t) {                                 // a switch flipping on and off
  fill(c, S, '#f2f2f0'); const k = sm(cl(tri(t * 0.9) * 3 - 1));
  c.fillStyle = `rgb(${200 - 169 * k}, ${200 - 21 * k}, ${205 - 115 * k})`; rr(c, S * 0.22, S * 0.36, S * 0.56, S * 0.28, S * 0.14); c.fill();
  c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = S * 0.04; c.beginPath(); c.arc(S * (0.36 + 0.28 * k), S * 0.5, S * 0.115, 0, 7); c.fill(); c.shadowBlur = 0;
  mono(c, S, 0.05); c.fillStyle = '#888'; c.fillText(k > 0.5 ? 'AUTO-RESIZE ON' : 'AUTO-RESIZE OFF', S * 0.22, S * 0.8);
}
function uiSlider(c, S, t) {                                 // a slider dragged back and forth, with its value
  fill(c, S, K.black); const k = sm(tri(t * 0.55)); c.fillStyle = '#333'; rr(c, S * 0.12, S * 0.58, S * 0.76, S * 0.03, S * 0.015); c.fill();
  c.fillStyle = K.yellow; rr(c, S * 0.12, S * 0.58, S * 0.76 * k, S * 0.03, S * 0.015); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(S * (0.12 + 0.76 * k), S * 0.595, S * 0.055, 0, 7); c.fill();
  sans(c, S, 0.26, 600); c.fillText(String(Math.round(8 + k * 32)) + '%', S * 0.12, S * 0.42); mono(c, S, 0.045); c.fillStyle = '#777'; c.fillText('INFILL DENSITY', S * 0.12, S * 0.82);
}
function uiSpinner(c, S, t) {                                // a loading ring
  fill(c, S, K.blue); c.lineWidth = S * 0.05; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(S * 0.5, S * 0.46, S * 0.2, 0, 7); c.stroke();
  const a = t * 4, len = 1 + Math.sin(t * 2.3) * 0.8; c.strokeStyle = '#fff'; c.beginPath(); c.arc(S * 0.5, S * 0.46, S * 0.2, a, a + 1.2 + len); c.stroke();
  mono(c, S, 0.05); c.fillStyle = '#fff'; c.fillText('folding…', S * 0.36, S * 0.86);
}
function uiProgress(c, S, t) {                               // a print job filling up
  fill(c, S, '#fff'); const k = (t * 0.16) % 1; sans(c, S, 0.085, 600); c.fillStyle = '#111'; c.fillText('socket_v3.stl', S * 0.1, S * 0.3);
  mono(c, S, 0.05); c.fillStyle = '#888'; c.fillText(`${Math.floor(k * 460)} / 460 layers`, S * 0.1, S * 0.42);
  c.fillStyle = '#e8e8e6'; rr(c, S * 0.1, S * 0.56, S * 0.8, S * 0.08, S * 0.04); c.fill(); c.fillStyle = K.orange; rr(c, S * 0.1, S * 0.56, S * 0.8 * Math.max(0.1, k), S * 0.08, S * 0.04); c.fill();
  sans(c, S, 0.13, 600); c.fillStyle = '#111'; c.fillText(Math.floor(k * 100) + '%', S * 0.1, S * 0.86);
}
function uiType(c, S, t) {                                   // code being typed, with a blinking caret
  fill(c, S, K.coal); const lines = ['while (err > 0.5) {', '  out = kP * err;', '  drive(out);', '}'], n = Math.floor((t * 9) % 80); let left = n; mono(c, S, 0.062);
  lines.forEach((l, i) => { const show = l.slice(0, Math.max(0, left)); left -= l.length; c.fillStyle = i % 2 ? '#82aaff' : '#d6d8dc'; c.fillText(show, S * 0.08, S * (0.26 + i * 0.15));
    if (left <= 0 && left > -l.length - 1 && Math.floor(t * 3) % 2) { c.fillStyle = '#fff'; c.fillRect(S * 0.08 + c.measureText(show).width + 2, S * (0.2 + i * 0.15), S * 0.03, S * 0.075); } });
}
function uiCount(c, S, t) {                                  // a score counting up
  fill(c, S, K.yellow); const k = sm(cl(((t * 0.3) % 1) * 1.6)); c.fillStyle = K.ink; sans(c, S, 0.5, 600); c.fillText(String(Math.round(k * 97)).padStart(2, '0'), S * 0.08, S * 0.66); mono(c, S, 0.05); c.fillText('SKILLS · POINTS', S * 0.1, S * 0.86);
}
function uiBars(c, S, t) {                                   // equaliser bars
  fill(c, S, K.black); for (let i = 0; i < 9; i++) { const h = 0.12 + 0.55 * Math.abs(Math.sin(t * (1.6 + i * 0.37) + i)); c.fillStyle = i === 4 ? K.green : '#fff'; rr(c, S * (0.1 + i * 0.09), S * (0.82 - h), S * 0.055, S * h, S * 0.02); c.fill(); }
}
function uiTabs(c, S, t) {                                   // a segmented control whose thumb slides between options
  fill(c, S, '#ecebe7'); const opts = ['PLA', 'TPU', 'PETG'], f = (t * 0.6) % 3, i0 = Math.floor(f), k = i0 + sm(cl((f - i0) * 3));
  c.fillStyle = '#d9d8d3'; rr(c, S * 0.08, S * 0.38, S * 0.84, S * 0.22, S * 0.11); c.fill(); c.fillStyle = '#fff'; rr(c, S * (0.095 + (k % 3) * 0.27), S * 0.395, S * 0.27, S * 0.19, S * 0.095); c.fill();
  sans(c, S, 0.065, 600); opts.forEach((o, i) => { c.fillStyle = Math.round(k) % 3 === i ? '#111' : '#8a8984'; c.fillText(o, S * (0.16 + i * 0.27), S * 0.515); });
}
function uiChecks(c, S, t) {                                 // a checklist ticking itself off
  fill(c, S, '#fff'); const n = Math.floor((t * 0.8) % 5); ['Scan limb', 'Resize CAD', 'Print socket', 'Fit + adjust'].forEach((l, i) => { const y = 0.2 + i * 0.19, on = i < n;
    c.fillStyle = on ? K.green : '#fff'; c.strokeStyle = on ? K.green : '#bbb'; c.lineWidth = S * 0.012; rr(c, S * 0.1, S * y, S * 0.1, S * 0.1, S * 0.025); c.fill(); c.stroke();
    if (on) { c.strokeStyle = '#fff'; c.lineWidth = S * 0.02; c.beginPath(); c.moveTo(S * 0.122, S * (y + 0.052)); c.lineTo(S * 0.143, S * (y + 0.074)); c.lineTo(S * 0.18, S * (y + 0.03)); c.stroke(); }
    sans(c, S, 0.07, 500); c.fillStyle = on ? '#aaa' : '#111'; c.fillText(l, S * 0.27, S * (y + 0.077)); });
}
function uiDial(c, S, t) {                                   // a gauge needle hunting for its target
  fill(c, S, K.purple); const a = Math.PI * (1.0 + 0.5 + 0.38 * Math.sin(t * 1.3) * Math.exp(-((t * 0.5) % 3) * 0.6) * 2); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = S * 0.04; c.beginPath(); c.arc(S * 0.5, S * 0.62, S * 0.3, Math.PI, 0); c.stroke();
  c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = S * 0.03; c.beginPath(); c.moveTo(S * 0.5, S * 0.62); c.lineTo(S * 0.5 + Math.cos(a) * S * 0.26, S * 0.62 + Math.sin(a) * S * 0.26); c.stroke(); mono(c, S, 0.05); c.fillStyle = '#fff'; c.fillText('HEADING ERR', S * 0.3, S * 0.84);
}
function uiBall(c, S, t) {                                   // a spring: a dot overshooting and settling
  fill(c, S, '#f6f4ee'); const u = (t * 0.5) % 1, y = 1 - Math.exp(-6 * u) * Math.cos(18 * u); c.strokeStyle = '#d4d2cb'; c.lineWidth = S * 0.006; c.beginPath(); c.moveTo(S * 0.1, S * 0.32); c.lineTo(S * 0.9, S * 0.32); c.stroke();
  c.strokeStyle = K.red; c.lineWidth = S * 0.012; c.beginPath(); for (let x = 0; x <= u; x += 0.01) { const yy = 1 - Math.exp(-6 * x) * Math.cos(18 * x); c.lineTo(S * (0.1 + x * 0.8), S * (0.82 - yy * 0.5)); } c.stroke();
  c.fillStyle = K.red; c.beginPath(); c.arc(S * (0.1 + u * 0.8), S * (0.82 - y * 0.5), S * 0.04, 0, 7); c.fill();
}
function uiPulse(c, S, t) {                                  // a record light with rings
  fill(c, S, K.black); for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; c.strokeStyle = `rgba(255,45,31,${1 - u})`; c.lineWidth = S * 0.012; c.beginPath(); c.arc(S * 0.5, S * 0.47, S * (0.08 + u * 0.32), 0, 7); c.stroke(); }
  c.fillStyle = K.red; c.beginPath(); c.arc(S * 0.5, S * 0.47, S * 0.08, 0, 7); c.fill(); mono(c, S, 0.05); c.fillStyle = '#fff'; const sec = Math.floor(t) % 60; c.fillText(`REC 00:${String(sec).padStart(2, '0')}`, S * 0.33, S * 0.9);
}

// Sixteen tiles that move, for the walls' "videos": drawn into one small canvas (4 x 4 cells). Your own videos replace the first ones.
export function liveTiles(cell = 160) {
  const N = 4, cv = document.createElement('canvas'); cv.width = cv.height = cell * N;
  const c = cv.getContext('2d'), tile = document.createElement('canvas'); tile.width = tile.height = cell;
  const t = tile.getContext('2d', { willReadFrequently: true }), videos = [];
  fetch('media/manifest.json').then((r) => r.json()).then((m) => (m.videos || []).slice(0, 8).forEach((f) => {
    const v = document.createElement('video'); v.src = 'media/' + f; v.muted = v.loop = v.playsInline = true; v.play().catch(() => {}); videos.push(v);
  })).catch(() => {});
  const fns = [uiToggle, uiSlider, uiSpinner, uiProgress, uiType, uiCount, uiBars, uiTabs, uiChecks, uiDial, uiBall, uiPulse,
    (c2, S, time) => fieldMap(c2, S, (time * 0.25) % 1.2, true), (c2, S, time) => sines(c2, S, time * 2), (c2, S, time) => wave(c2, S, time), (c2, S, time) => terminal(c2, S, GMX.slice(0, 5 + Math.floor(time * 2) % 9))];
  const draw = (time) => {
    for (let i = 0; i < N * N; i++) {
      const v = videos[i]; t.setTransform(1, 0, 0, 1, 0, 0); t.lineCap = 'butt'; t.shadowBlur = 0;
      if (v && v.readyState >= 2) picture(t, cell, Object.assign(v, { width: v.videoWidth, height: v.videoHeight }));
      else fns[i](t, cell, time + i * 1.7);
      c.drawImage(tile, (i % N) * cell, Math.floor(i / N) * cell);
    }
  };
  draw(0);
  return { canvas: cv, draw, n: N };
}
