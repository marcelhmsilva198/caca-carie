// ===== Motor 3D (WebGL2 puro, sem dependências) =====
'use strict';
const cv = document.getElementById('gl');
const gl = cv.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
if (!gl) document.getElementById('nogl').style.display = 'flex';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wrapA = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(x => Math.pow(x, 2.2));
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  // R = Ry * Rx * Rz
  trs(x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
    return new Float32Array([(a * e + b * d * f) * sx, c * f * sx, (-b * e + a * d * f) * sx, 0, (-a * f + b * d * e) * sy, c * e * sy, (b * f + a * d * e) * sy, 0, b * c * sz, -d * sz, a * c * sz, 0, x, y, z, 1]);
  },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  ortho(s, n, f) { const o = new Float32Array(16); o[0] = o[5] = 1 / s; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  look(e, t) {
    let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz); xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    return new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  }
};

// materiais: 0 fosco, 1 asfalto, 2 bloquete, 3 grama, 4 água, 5 emissivo, 6 textura, 7 brilhante, 8 areia, 9 vidro
class MB {
  constructor() { this.d = []; this.m = M4.id(); this.c = [1, 1, 1]; this.t = 0; }
  col(h, t = 0) { this.c = typeof h === 'number' ? hex(h) : h; this.t = t; return this; }
  v(x, y, z, nx, ny, nz, u = 0, v = 0) {
    const m = this.m, c = this.c; let a = m[0] * nx + m[4] * ny + m[8] * nz, b = m[1] * nx + m[5] * ny + m[9] * nz, e = m[2] * nx + m[6] * ny + m[10] * nz; const l = Math.hypot(a, b, e) || 1;
    this.d.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], a / l, b / l, e / l, c[0], c[1], c[2], u, v, this.t);
  }
  at(x, y, z, ry, rx, rz, s, fn) { const o = this.m; this.m = M4.mul(o, M4.trs(x, y, z, ry, rx, rz, s)); fn(this); this.m = o; return this; }
  quad(a, b, c, d, n, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) {
    if (!n) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; }
    for (const [p, u] of [[a, ua], [b, ub], [c, uc], [a, ua], [c, uc], [d, ud]]) this.v(p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1]); return this;
  }
  box(w, h, d, x = 0, y = 0, z = 0) {
    const a = x - w / 2, b = x + w / 2, c = y - h / 2, e = y + h / 2, f = z - d / 2, g = z + d / 2;
    this.quad([a, c, g], [b, c, g], [b, e, g], [a, e, g], [0, 0, 1]); this.quad([b, c, f], [a, c, f], [a, e, f], [b, e, f], [0, 0, -1]);
    this.quad([b, c, g], [b, c, f], [b, e, f], [b, e, g], [1, 0, 0]); this.quad([a, c, f], [a, c, g], [a, e, g], [a, e, f], [-1, 0, 0]);
    this.quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], [0, 1, 0], [a, g], [b, g], [b, f], [a, f]); return this;
  }
  grid(nu, nv, f) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = f(i, j), b = f(i + 1, j), c = f(i + 1, j + 1), d = f(i, j + 1); for (const p of [a, b, c, a, c, d]) this.v(...p); } return this; }
  sph(rx, ry, rz, x = 0, y = 0, z = 0, s = 12) {
    const q = s >> 1; return this.grid(s, q, (i, j) => { const a = i / s * 6.2832, b = j / q * Math.PI, nx = Math.sin(b) * Math.sin(a), ny = Math.cos(b), nz = Math.sin(b) * Math.cos(a); return [x + nx * rx, y + ny * ry, z + nz * rz, nx / rx, ny / ry, nz / rz]; });
  }
  rbox(w, h, d, x = 0, y = 0, z = 0, r = .16) {
    r = Math.min(r, w / 2, h / 2, d / 2); const s = 12, q = 7, g = Math.sign;
    return this.grid(s, q, (i, j) => { const a = (i + .5) / s * 6.2832, b = j / q * Math.PI; let nx = Math.sin(b) * Math.sin(a), ny = Math.cos(b), nz = Math.sin(b) * Math.cos(a); const sx = g(Math.sin(a)), sz = g(Math.cos(a)); return [x + nx * r + sx * (w / 2 - r), y + ny * r + g(ny) * (h / 2 - r), z + nz * r + sz * (d / 2 - r), nx, ny, nz]; }).lid(w, h, d, x, y, z, r);
  }
  lid(w, h, d, x, y, z, r) { for (const s of [1, -1]) { const Y = y + s * h / 2, a = w / 2 - r, b = d / 2 - r; this.quad([x - a, Y, z + b], [x + a, Y, z + b], [x + a, Y, z - b], [x - a, Y, z - b], [0, s, 0]); } return this; }
  cyl(r1, r2, h, x = 0, y = 0, z = 0, s = 12) { // r1 base, r2 topo, y = base
    const k = (r1 - r2) / h; this.grid(s, 1, (i, j) => { const a = i / s * 6.2832, r = j ? r2 : r1, u = Math.sin(a), w = Math.cos(a); return [x + u * r, y + j * h, z + w * r, u, k, w]; });
    if (r2 > 0) this.disc(r2, x, y + h, z, s); return this;
  }
  disc(r, x, y, z, s = 16, ny = 1) { for (let i = 0; i < s; i++) { const a = i / s * 6.2832, b = (i + 1) / s * 6.2832; this.v(x, y, z, 0, ny, 0, x, z); for (const e of [a, b]) this.v(x + Math.sin(e) * r, y, z + Math.cos(e) * r, 0, ny, 0, x + Math.sin(e) * r, z + Math.cos(e) * r); } return this; }
  arc(R, r, a0, a1, x = 0, y = 0, z = 0, s = 14, t = 7) { return this.grid(s, t, (i, j) => { const a = lerp(a0, a1, i / s), b = j / t * 6.2832, c = Math.cos(b), q = Math.cos(a), w = Math.sin(a); return [x + q * (R + r * c), y + w * (R + r * c), z + r * Math.sin(b), q * c, w * c, Math.sin(b)]; }); }
  sign(w, h, cell, x = 0, y = 0, z = 0) { // face +z
    const o = this.t, c = this.c; this.t = 6; this.c = [1, 1, 1]; const [u0, v0, u1, v1] = CELL(cell);
    this.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], [0, 0, 1], [u0, v1], [u1, v1], [u1, v0], [u0, v0]); this.t = o; this.c = c; return this;
  }
  tube(a, b, r, s = 6) { // cilindro entre dois pontos
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), ry = Math.atan2(d[0], d[2]), rx = Math.acos(clamp(d[1] / l, -1, 1)); return this.at(a[0], a[1], a[2], ry, rx, 0, 1, m => m.cyl(r, r, l, 0, 0, 0, s));
  }
  // agrupa triângulos em blocos para descartar o que está fora da visão
  chunked(size = 45) {
    const d = this.d, B = new Map(); for (let i = 0; i < d.length; i += 36) { const k = Math.floor((d[i] + d[i + 12] + d[i + 24]) / 3 / size) * 4096 + Math.floor((d[i + 2] + d[i + 14] + d[i + 26]) / 3 / size); let a = B.get(k); if (!a) B.set(k, a = []); a.push(i); }
    const o = new Float32Array(d.length), chunks = []; let w = 0; for (const a of B.values()) { const s = w; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of a) for (let j = 0; j < 36; j++) { const v = o[w++] = d[i + j], m = j % 12; if (m === 0) { if (v < x0) x0 = v; if (v > x1) x1 = v; } else if (m === 1) { if (v < y0) y0 = v; if (v > y1) y1 = v; } else if (m === 2) { if (v < z0) z0 = v; if (v > z1) z1 = v; } } chunks.push({ s: s / 12, n: (w - s) / 12, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 }); }
    this.d = o; const m = this.mesh(); m.chunks = chunks; return m;
  }
  mesh() {
    const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.d), gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); } gl.bindVertexArray(null); const n = this.d.length / 12; this.d = null; return { vao, n };
  }
}
const mk = fn => { const b = new MB(); fn(b); return b.mesh(); };

// ----- Atlas de texturas desenhado em canvas (4x4 células) -----
const CELL = i => { const x = i % 4, y = i >> 2, p = .004; return [x / 4 + p, y / 4 + p, (x + 1) / 4 - p, (y + 1) / 4 - p]; };
function drawShield(g, x, y, s, bg = '#232f66', fg = '#f5c814') { // s = largura
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = bg;
  g.beginPath(); g.moveTo(-50, -58); g.quadraticCurveTo(0, -66, 50, -58); g.lineTo(50, 0); g.bezierCurveTo(50, 36, 22, 54, 0, 64); g.bezierCurveTo(-22, 54, -50, 36, -50, 0); g.closePath(); g.fill();
  g.fillStyle = fg; g.beginPath(); g.moveTo(0, -50); g.bezierCurveTo(22, -22, 16, -4, 6, 16); g.lineTo(-6, 16); g.bezierCurveTo(-16, -4, -22, -22, 0, -50); g.fill();
  for (const k of [1, -1]) { g.save(); g.scale(k, 1); g.beginPath(); g.moveTo(9, 16); g.bezierCurveTo(14, -18, 44, -18, 40, 6); g.bezierCurveTo(38, 16, 28, 14, 28, 6); g.bezierCurveTo(20, 4, 20, 20, 16, 24); g.lineTo(6, 24); g.closePath(); g.fill(); g.beginPath(); g.moveTo(3, 26); g.bezierCurveTo(8, 36, 16, 38, 20, 32); g.bezierCurveTo(18, 44, 6, 42, 0, 52); g.lineTo(0, 26); g.fill(); g.restore(); }
  g.fillRect(-19, 18, 38, 6); g.restore();
}
function drawTooth(g, x, y, s, fill = '#fff', stroke = '#232f66') {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.beginPath(); g.moveTo(0, -38); g.bezierCurveTo(18, -52, 46, -46, 44, -14); g.bezierCurveTo(43, 10, 34, 18, 30, 44); g.bezierCurveTo(26, 56, 14, 52, 12, 34); g.bezierCurveTo(10, 14, -10, 14, -12, 34); g.bezierCurveTo(-14, 52, -26, 56, -30, 44); g.bezierCurveTo(-34, 18, -43, 10, -44, -14); g.bezierCurveTo(-46, -46, -18, -52, 0, -38);
  g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = 5; g.strokeStyle = stroke; g.stroke(); } g.restore();
}
const SLAB = '"Rockwell","Roboto Slab","Rockwell Nova",Georgia,serif';
function buildAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  const cell = (i, bg, fn) => { g.save(); g.beginPath(); g.rect(i % 4 * 512, (i >> 2) * 512, 512, 512); g.clip(); g.translate(i % 4 * 512, (i >> 2) * 512); g.fillStyle = bg; g.fillRect(0, 0, 512, 512); fn(); g.restore(); };
  const T = (s, x, y, px, col, w = 'bold', f = SLAB, mw = 480) => { g.font = `${w} ${px}px ${f}`; g.fillStyle = col; g.fillText(s, x, y, mw); };
  const panel = (i, sub) => cell(i, '#1f3a93', () => { drawShield(g, 256, 165, 170, '#16245c'); T('CAÇA-', 256, 312, 66, '#fff'); T('CÁRIE', 256, 386, 98, '#fff'); if (sub) { g.fillStyle = '#f5c814'; g.fillRect(90, 436, 332, 5); T(sub, 256, 472, 44, '#fff'); } });
  panel(0, ''); cell(1, '#1f3a93', () => drawShield(g, 256, 250, 330, '#16245c'));
  cell(2, '#5b2a1a', () => { g.globalAlpha = .25; for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? '#8a4a2a' : '#3a1a10'; g.fillRect(Math.random() * 512, Math.random() * 512, 40, 6); } g.globalAlpha = 1; drawShield(g, 256, 165, 170, '#3a1a10', '#e0a92e'); T('CAÇA-', 256, 325, 64, '#f0c050'); T('CÁRIE', 256, 405, 100, '#f0c050'); });
  panel(3, 'ARARAS'); panel(4, 'LIMEIRA'); panel(14, 'ARCOVERDE');
  cell(15, '#f3e2bd', () => { const K = '#1c1410'; g.strokeStyle = K; g.lineWidth = 16; g.strokeRect(16, 16, 480, 480); T('PORTAL DO', 256, 74, 50, K, '900'); T('SERTÃO', 256, 142, 92, '#b3311c', '900'); g.fillStyle = K; g.beginPath(); g.arc(370, 270, 44, 0, 7); g.fill(); g.lineWidth = 9; for (let i = 0; i < 14; i++) { const a = i * .4488; g.beginPath(); g.moveTo(370 + Math.cos(a) * 56, 270 + Math.sin(a) * 56); g.lineTo(370 + Math.cos(a) * 82, 270 + Math.sin(a) * 82); g.stroke(); } g.lineCap = 'round'; g.lineWidth = 46; const L = p => { g.beginPath(); g.moveTo(...p[0]); p.slice(1).forEach(q => g.lineTo(...q)); g.stroke(); }; L([[170, 450], [170, 230]]); g.lineWidth = 32; L([[170, 380], [100, 370], [100, 280]]); L([[170, 350], [238, 340], [238, 262]]); g.fillRect(24, 446, 464, 42); g.fillStyle = '#f3e2bd'; for (let i = 0; i < 12; i++) g.fillRect(50 + i * 36, 462, 20, 7); g.strokeStyle = '#f3e2bd'; g.lineWidth = 4; L([[164, 430], [164, 235]]); L([[178, 430], [178, 235]]); });
  cell(5, '#f5c814', () => { T('CAÇA-CÁRIE', 256, 128, 74, '#232f66', '900 italic'); T('DEFENDA O SORRISO', 256, 200, 34, '#232f66'); g.fillStyle = '#fff'; g.fillRect(0, 256, 512, 256); g.fillStyle = '#16182a'; for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, 256 + j * 32, 32, 32); });
  cell(6, '#ffd21f', () => { g.fillStyle = '#2f6bff'; g.fillRect(24, 24, 464, 464); drawTooth(g, 256, 256, 380, '#fff', '#16245c'); T('?', 256, 235, 210, '#ff3d7f', '900', 'Arial Black,Arial'); });
  cell(7, '#d8d4cb', () => { g.fillStyle = '#1f3a93'; g.fillRect(0, 330, 512, 182); g.fillStyle = '#bff0fb'; for (const [x, y, r] of [[256, 250, 150], [140, 300, 90], [370, 300, 100], [180, 150, 80], [330, 140, 90], [256, 370, 90]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#27a9dd'; for (const [x, y, r] of [[90, 130, 44], [430, 110, 50], [410, 390, 40], [120, 420, 32]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } drawShield(g, 256, 250, 170, '#1f3a93', '#bff0fb'); });
  cell(8, '#232f66', () => { g.strokeStyle = '#f5c814'; g.lineWidth = 62; g.lineJoin = 'miter'; for (const x of [70, 220, 370]) { g.beginPath(); g.moveTo(x, 80); g.lineTo(x + 90, 256); g.lineTo(x, 432); g.stroke(); } });
  const poster = (i, bg, a, b, d, fc) => cell(i, bg, () => { g.strokeStyle = fc; g.lineWidth = 12; g.strokeRect(18, 18, 476, 476); drawTooth(g, 256, 170, 200); T(a, 256, 335, 58, fc, '900', 'Arial Black,Arial', 440); T(b, 256, 400, 46, fc, 'bold', 'Arial', 440); T(d, 256, 452, 30, fc, 'bold', 'Arial', 440); });
  poster(9, '#0fb5a6', 'ESCOVE', '3x ao dia', 'e depois de comer doce!', '#fff'); poster(10, '#ff5d8f', 'FIO DENTAL', 'todo santo dia', 'até entre os do fundo', '#fff');
  cell(11, '#e9d3a0', () => { T('PROCURADO', 256, 66, 70, '#4a2a12', '900'); g.fillStyle = '#cdb27a'; g.fillRect(90, 115, 332, 270); drawTooth(g, 256, 268, 210, '#7a6238', '#2a1a0a'); g.fillStyle = '#e8b11e'; g.beginPath(); g.moveTo(180, 178); g.lineTo(170, 125); g.lineTo(215, 155); g.lineTo(256, 118); g.lineTo(297, 155); g.lineTo(342, 125); g.lineTo(332, 178); g.fill(); g.fillStyle = '#c1121f'; g.beginPath(); g.arc(228, 245, 13, 0, 7); g.arc(284, 245, 13, 0, 7); g.fill(); T('REI CÁRIE', 256, 425, 60, '#4a2a12', '900'); T('recompensa: um sorriso', 256, 475, 32, '#4a2a12'); });
  cell(12, '#fff', () => { g.fillStyle = '#ff3d7f'; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 32, 0); g.lineTo(i * 64 + 288 + 32, 512); g.lineTo(i * 64 + 288, 512); g.fill(); } });
  cell(13, '#ff7a00', () => { g.strokeStyle = '#fff36b'; g.lineWidth = 50; for (const y of [130, 290, 450]) { g.beginPath(); g.moveTo(70, y); g.lineTo(256, y - 110); g.lineTo(442, y); g.stroke(); } });
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 5);
  const ex = gl.getExtension('EXT_texture_filter_anisotropic'); if (ex) gl.texParameterf(gl.TEXTURE_2D, ex.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
}

// ----- Shaders -----
function prog(vs, fs) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u };
}
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const VS = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aU;
uniform mat4 uVP,uM,uL;out vec3 vP,vN,vC,vU,vS;void main(){vec4 w=uM*vec4(aP,1);vP=w.xyz;vN=mat3(uM)*aN;vC=aC;vU=aU;vS=(uL*vec4(w.xyz+normalize(vN)*.09,1)).xyz*.5+.5;gl_Position=uVP*w;}`;
const FS = NOISE + `in vec3 vP,vN,vC,vU,vS;out vec4 o;uniform vec3 uEye,uSun,uSunC,uSky,uGnd,uFog,uTint;uniform float uFogD,uT,uFlash,uAlpha,uLine;uniform sampler2D uTex;uniform sampler2DShadow uSh;
float line(float x,float c,float w){float a=fwidth(x);return 1.-smoothstep(w-a,w+a,abs(x-c));}
void main(){int m=int(vU.z+.5);vec3 n=normalize(vN),c=vC,V=uEye-vP;float D=length(V);V/=D;float sp=0.,near=clamp(1.-D/70.,0.,1.);
if(m==6)c=texture(uTex,vU.xy).rgb*vC;
else if(m==1){float k=ns(vP.xz*.35);c*=.86+.2*k+near*(h21(floor(vP.xz*22.))-.5)*.35;float e=line(abs(vU.x),8.35,.17);float d=line(vU.x,0.,.14)*step(.5,fract(vU.y/8.));c=mix(c,vec3(.85),e*.85*uLine);c=mix(c,vec3(.9,.56,.02),d*.9*uLine);}
else if(m==2){vec2 q=vU.xy*vec2(1.1,2.2);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q),a=fwidth(q);vec2 g=smoothstep(vec2(0.),vec2(.07)+a,f)*smoothstep(vec2(0.),vec2(.07)+a,1.-f);float j=mix(1.,g.x*g.y,clamp(1.2-max(a.x,a.y)*1.6,0.,1.));c*=(.8+.35*h21(floor(q)+floor(near*0.)))*mix(.5,1.,j);}
else if(m==3){float k=ns(vP.xz*.09),l=ns(vP.xz*.9);c*=.72+.4*k+.22*l;c*=1.+near*(h21(floor(vP.xz*9.))-.5)*.4;}
else if(m==8){c*=.9+.12*ns(vP.xz*1.7)+near*(h21(floor(vP.xz*14.))-.5)*.14;}
else if(m==4){float w=sin(vP.x*2.+uT*2.)+sin(vP.z*2.4-uT*1.7)+sin((vP.x+vP.z)*3.1+uT*2.6);n=normalize(vec3(w*.06,1.,cos(vP.x*2.2-uT)*.08));sp=1.6;c=mix(c,uSky*1.2,.35+.1*w);}
else if(m==9){vec3 r=reflect(-V,n);c=mix(c,mix(uFog*.7,uSky*1.1,clamp(r.y*2.+.4,0.,1.)),.55);sp=1.2;}
else if(m==7)sp=.9;
c*=uTint;
if(m==5){o=vec4(pow(min(c+uFlash,vec3(1)),vec3(1./2.2)),uAlpha);return;}
float nl=max(dot(n,uSun),0.),s=1.;vec2 e=abs(vS.xy-.5);
if(max(e.x,e.y)<.495&&vS.z<1.){s=0.;for(int i=0;i<4;i++)s+=texture(uSh,vec3(vS.xy+(vec2(i&1,i>>1)-.5)*.0009,vS.z-.0012));s=mix(s*.25,1.,smoothstep(.4,.495,max(e.x,e.y)));}
vec3 amb=mix(uGnd,uSky,n.y*.5+.5);vec3 L=c*(amb+uSunC*nl*s);
if(sp>0.){vec3 h=normalize(uSun+V);L+=uSunC*sp*pow(max(dot(n,h),0.),70.)*s*.6;L+=uSky*pow(1.-max(dot(n,V),0.),4.)*.35*sp;}
else if(m==0)L+=uSky*c*pow(1.-max(dot(n,V),0.),3.)*.35;
L=mix(L,uFog,1.-exp(-pow(D*uFogD,1.6)));L+=uFlash;L=L*(1.+L*.12)/(1.+L*.42);o=vec4(pow(L,vec3(1./2.2)),uAlpha);}`;
const SKYF = NOISE + `in vec2 q;out vec4 o;uniform vec3 uR,uU,uF,uTop,uFog,uSun,uSunC;uniform float uCl,uT;
void main(){vec3 d=normalize(uF+uR*q.x+uU*q.y);float y=max(d.y,0.);vec3 c=mix(uFog,uTop,pow(clamp(y*1.7,0.,1.),.55));float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,900.)*2.+pow(s,12.)*.10);
if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.5+uT*.012;float f=ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.14+ns(p*8.7)*.08;float k=smoothstep(uCl,uCl+.28,f);c=mix(c,mix(vec3(.62,.67,.76),vec3(1.12),smoothstep(uCl,uCl+.45,f)+.25*s),k*.9*smoothstep(.015,.16,d.y));}
c=c*(1.+c*.12)/(1.+c*.42);o=vec4(pow(c,vec3(1./2.2)),1);}`;
let P_main, P_sh, P_sky, P_pt, atlas, shTex, shFbo, ptBuf, ptVao; const SH = 2048;
function initGL() {
  P_main = prog(VS, FS); P_sh = prog(`layout(location=0)in vec3 aP;uniform mat4 uVP,uM;void main(){gl_Position=uVP*uM*vec4(aP,1);}`, `void main(){}`);
  P_sky = prog(`out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(q,.99999,1);}`, SKYF);
  P_pt = prog(`layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;layout(location=2)in float aS;uniform mat4 uVP;uniform vec3 uR,uU;out vec4 c;out vec2 q;void main(){int i=gl_VertexID%6;q=vec2(i==1||i==2||i==4,i==2||i==4||i==5)*2.-1.;c=aC;gl_Position=uVP*vec4(aP.xyz+(uR*q.x+uU*q.y)*aS,1);}`, `in vec4 c;in vec2 q;out vec4 o;void main(){float r=dot(q,q);if(r>1.)discard;o=vec4(c.rgb,c.a*(1.-r*r));}`);
  atlas = buildAtlas();
  shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  shFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  ptVao = gl.createVertexArray(); ptBuf = gl.createBuffer(); gl.bindVertexArray(ptVao); gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf); [[0, 4, 0], [1, 4, 16], [2, 1, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); }); gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);
}

// ----- Partículas -----
const parts = [];
function puff(x, y, z, o = {}) { if (parts.length > 900) return; const s = o.sp ?? 2, r = Math.random; parts.push({ x, y, z, vx: (o.vx || 0) + (r() - .5) * s, vy: (o.vy ?? 1) + r() * s * .5, vz: (o.vz || 0) + (r() - .5) * s, l: o.l ?? .6, L: o.l ?? .6, s: o.s ?? .3, g: o.g ?? 0, gr: o.gr ?? 0, c: o.c || [1, 1, 1], a: o.a ?? .8 }); }
function burst(x, y, z, n, o) { for (let i = 0; i < n; i++) puff(x, y, z, o); }
function stepParts(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l -= dt; if (p.l <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.gr * dt; } }

// ----- Quadro -----
const R = { list: [], vm: [], scale: 1, env: null };
const draw = (mesh, m, o) => { R.list.push({ mesh, m, tint: o?.tint, a: o?.a ?? 1, fl: o?.fl ?? 0, ns: o?.ns }); };
const ONE = [1, 1, 1], IDM = M4.id();
function renderFrame(cam, stat, t) {
  const E = R.env, dpr = Math.min(devicePixelRatio || 1, 1.5) * R.scale, w = Math.max(2, cv.clientWidth * dpr | 0), h = Math.max(2, cv.clientHeight * dpr | 0); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const f = [cam.t[0] - cam.e[0], cam.t[1] - cam.e[1], cam.t[2] - cam.e[2]], fl = Math.hypot(...f), c = [cam.e[0] + f[0] / fl * 45, cam.t[1], cam.e[2] + f[2] / fl * 45];
  const L = M4.mul(M4.ortho(72, 1, 330), M4.look([c[0] + E.sun[0] * 160, c[1] + E.sun[1] * 160, c[2] + E.sun[2] * 160], c)), q = SH / 2; L[12] += (Math.round(L[12] * q) - L[12] * q) / q; L[13] += (Math.round(L[13] * q) - L[13] * q) / q;
  const solid = R.list.filter(d => d.a >= 1), trans = R.list.filter(d => d.a < 1);
  // sombras
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P_sh.p); gl.uniformMatrix4fv(P_sh.u.uVP, false, L); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
  gl.uniformMatrix4fv(P_sh.u.uM, false, IDM); gl.bindVertexArray(stat.vao); for (const k of stat.chunks) if (Math.hypot(k.x - c[0], k.z - c[2]) < 95 + k.r) gl.drawArrays(gl.TRIANGLES, k.s, k.n);
  for (const d of solid) { if (d.ns || Math.hypot(d.m[12] - c[0], d.m[14] - c[2]) > 90) continue; gl.uniformMatrix4fv(P_sh.u.uM, false, d.m); gl.bindVertexArray(d.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, d.mesh.n); }
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const V = M4.look(cam.e, cam.t), asp = w / h, VP = M4.mul(M4.persp(cam.fov, asp, .1, 1200), V), rt = [V[0], V[4], V[8]], up = [V[1], V[5], V[9]], fw = [-V[2], -V[6], -V[10]], tn = Math.tan(cam.fov / 2);
  const u = P_main.u; gl.useProgram(P_main.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uL, false, L); gl.uniform3fv(u.uEye, cam.e); gl.uniform3fv(u.uSun, E.sun); gl.uniform3fv(u.uSunC, E.sunC); gl.uniform3fv(u.uSky, E.sky); gl.uniform3fv(u.uGnd, E.gnd); gl.uniform3fv(u.uFog, E.fog); gl.uniform1f(u.uFogD, E.fogD); gl.uniform1f(u.uT, t); gl.uniform1f(u.uLine, 1);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(u.uSh, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(u.uTex, 0);
  const D = d => { gl.uniformMatrix4fv(u.uM, false, d.m); gl.uniform3fv(u.uTint, d.tint || ONE); gl.uniform1f(u.uAlpha, d.a); gl.uniform1f(u.uFlash, d.fl); gl.bindVertexArray(d.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, d.mesh.n); };
  const tx = tn * asp, lx = Math.hypot(1, tx), ly = Math.hypot(1, tn), seen = (x, y, z, r) => { x -= cam.e[0]; y -= cam.e[1]; z -= cam.e[2]; const a = x * fw[0] + y * fw[1] + z * fw[2], b = Math.abs(x * rt[0] + y * rt[1] + z * rt[2]), e = Math.abs(x * up[0] + y * up[1] + z * up[2]); return a > -r && (b - a * tx) / lx < r && (e - a * tn) / ly < r; };
  D({ mesh: { vao: stat.vao, n: 0 }, m: IDM, a: 1, fl: 0 }); for (const k of stat.chunks) if (seen(k.x, k.y, k.z, k.r)) gl.drawArrays(gl.TRIANGLES, k.s, k.n);
  for (const d of solid) if (seen(d.m[12], d.m[13], d.m[14], 15)) D(d);
  const s = P_sky.u; gl.useProgram(P_sky.p); gl.depthFunc(gl.LEQUAL); gl.uniform3fv(s.uR, rt.map(x => x * tn * asp)); gl.uniform3fv(s.uU, up.map(x => x * tn)); gl.uniform3fv(s.uF, fw); gl.uniform3fv(s.uTop, E.top); gl.uniform3fv(s.uFog, E.fog); gl.uniform3fv(s.uSun, E.sun); gl.uniform3fv(s.uSunC, E.sunC); gl.uniform1f(s.uCl, E.cloud); gl.uniform1f(s.uT, t); gl.bindVertexArray(R.nil ||= gl.createVertexArray()); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(P_main.p); trans.forEach(D);
  if (parts.length) {
    const a = new Float32Array(parts.length * 54); let k = 0; for (const p of parts) { const al = p.a * Math.min(1, p.l / p.L * 1.6); for (let i = 0; i < 6; i++) { a[k++] = p.x; a[k++] = p.y; a[k++] = p.z; a[k++] = 1; a[k++] = p.c[0]; a[k++] = p.c[1]; a[k++] = p.c[2]; a[k++] = al; a[k++] = p.s; } }
    gl.useProgram(P_pt.p); gl.uniformMatrix4fv(P_pt.u.uVP, false, VP); gl.uniform3fv(P_pt.u.uR, rt); gl.uniform3fv(P_pt.u.uU, up); gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); gl.bindVertexArray(ptVao); gl.drawArrays(gl.TRIANGLES, 0, parts.length * 6);
  }
  gl.depthMask(true); gl.disable(gl.BLEND);
  if (R.vm.length) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P_main.p); R.vm.forEach(D); R.vm.length = 0; } // arma na mão, por cima de tudo
  R.list.length = 0;
}
