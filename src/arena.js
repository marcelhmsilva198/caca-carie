// ===== Arenas: uma por unidade, com colisão, busca de caminho e raio =====
const LEVELS = [
  { id: 'campinas', name: 'Campinas', sub: 'Praça da fonte e vila de contêineres', A: 34, grass: 0x5f9a34, sign: 0, env: { sun: [.45, .72, .38], sunC: [2.1, 1.9, 1.55], sky: [.42, .56, .85], gnd: [.26, .25, .2], fog: [.68, .8, .95], top: [.1, .3, .78], fogD: .0026, cloud: .5 }, start: [0, 27, PI], wall: [NAVY, YEL] },
  { id: 'araras', name: 'Araras', sub: 'Caixa d’água, terraço e estacionamento', A: 36, grass: 0xb79a4e, sign: 3, env: { sun: [-.5, .55, .5], sunC: [2.5, 1.95, 1.3], sky: [.5, .55, .74], gnd: [.34, .26, .17], fog: [.92, .84, .74], top: [.16, .38, .78], fogD: .0026, cloud: .44 }, start: [0, 30, PI], wall: [YEL, NAVY] },
  { id: 'limeira', name: 'Limeira', sub: 'Alameda das palmeiras, redário e laranjal', A: 36, grass: 0x67a22c, sign: 4, env: { sun: [.3, .75, -.55], sunC: [1.75, 1.7, 1.55], sky: [.55, .62, .76], gnd: [.27, .28, .2], fog: [.77, .82, .87], top: [.33, .47, .72], fogD: .003, cloud: .3 }, start: [0, 31, PI], wall: [NAVY, WHITE] },
  { id: 'sertao', name: 'Sertão', sub: 'Arcoverde: fim de tarde de São João', A: 38, grass: 0xb9854a, sign: 14, env: { sun: [.62, .34, -.5], sunC: [2.3, 1.15, .55], sky: [.36, .3, .5], gnd: [.34, .2, .14], fog: [.86, .5, .36], top: [.14, .12, .4], fogD: .0032, cloud: .5 }, start: [0, 32, PI], wall: [0xc4532a, 0xf6ead2] }
];

function buildArena(T, li) {
  const rnd = rng(li * 991 + 17), P = pieces(rnd), A_ = T.A, W = { T, A: A_, box: [], cir: [], spawn: [], items: [], anim: [] }, mb = new MB();
  const H = (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)) - A_ - 34; return m < 0 ? 0 : (Math.sin(x * .021 + li) * Math.cos(z * .017) * .5 + .5) * 14 * sstep(0, 80, m) + m * .05; };
  { const n = 46, c = 11, x0 = -n * c / 2, g = (i, j) => H(x0 + i * c, x0 + j * c); mb.col(T.grass, 3); mb.grid(n, n, (i, j) => [x0 + i * c, g(i, j), x0 + j * c, g(i - 1, j) - g(i + 1, j), 2 * c, g(i, j - 1) - g(i, j + 1), 0, 0]); }
  // grupo: desenha a peça e converte os blocos sólidos locais para o mundo (rotação de 90 em 90 graus)
  const grp = (x, z, rot, fn, sol, y = 0) => {
    const c = Math.round(Math.cos(rot)), s = Math.round(Math.sin(rot)); if (fn) mb.at(x, y, z, rot, 0, 0, 1, fn); if (!sol) return;
    sol({
      box: (lx, lz, w, d, y1, y0 = 0, st = 0) => { const X_ = x + lx * c + lz * s, Z = z - lx * s + lz * c, a = c ? w : d, b = c ? d : w; W.box.push({ x0: X_ - a / 2, x1: X_ + a / 2, z0: Z - b / 2, z1: Z + b / 2, y0: y + y0, y1: y + y1, st }); },
      cir: (lx, lz, r, y1, y0 = 0) => W.cir.push({ x: x + lx * c + lz * s, z: z - lx * s + lz * c, r, y0: y + y0, y1: y + y1 })
    });
  };
  const N = 0, S = PI, L = PI / 2, O = -PI / 2; // frente voltada para o centro: norte, sul, oeste, leste
  const back = (side, off, fn, depth) => { const d = A_ + 3 + depth / 2; side === N ? grp(off, -d, 0, fn) : side === S ? grp(off, d, PI, fn) : side === L ? grp(-d, off, PI / 2, fn) : grp(d, off, -PI / 2, fn); };
  const pav = (x, z, w, d, c = 0xb08d70, y = .03) => mb.col(c, 2).quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [0, 1, 0], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]);
  const crate = (x, z, s = 2, y = 0, c = BLUE) => grp(x, z, 0, m => { m.col(c, 7).box(s, s, s, 0, s / 2, 0); m.col(YEL); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(.14, s + .04, .14, a * s / 2, s / 2, b * s / 2); for (let i = 0; i < 4; i++) m.at(0, s / 2, 0, i * PI / 2, 0, 0, 1, b => b.sign(s * .7, s * .7, 1, 0, 0, s / 2 + .02)); }, k => k.box(0, 0, s, s, s), y);
  const steps = (k, m, x, z, w, n, rise, run, dir, col) => { for (let i = 0; i < n; i++) { const h = (i + 1) * rise, zz = z + dir * (i + .5) * run; m.col(col).box(w, h, run, x, h / 2, zz); k && k.box(x, zz, w, run, h, 0, 1); } };
  const deck = (x, z, rot, w, d, h, col = LGREY) => grp(x, z, rot, m => { m.col(col).box(w, h, d, 0, h / 2, 0); m.col(BLUE).box(w + .1, .3, d + .1, 0, h - .3, 0); m.col(0xb89a7c, 2).quad([-w / 2, h + .02, d / 2], [w / 2, h + .02, d / 2], [w / 2, h + .02, -d / 2], [-w / 2, h + .02, -d / 2], [0, 1, 0], [0, 0], [w, 0], [w, d], [0, d]); const n = Math.round(h / .45); steps(null, m, 0, d / 2 + n * .7, 5, n, h / n, .7, -1, GREY); steps(null, m, 0, -d / 2 - n * .7, 5, n, h / n, .7, 1, GREY); }, k => { k.box(0, 0, w, d, h); const n = Math.round(h / .45); for (const q of [1, -1]) for (let i = 0; i < n; i++) k.box(0, q * (d / 2 + n * .7 - (i + .5) * .7), 5, .7, (i + 1) * h / n, 0, 1); });
  const palm = (x, z, h = 9, pt) => grp(x, z, 0, m => P.palm(m, h, pt), k => k.cir(0, 0, .55, h));
  const tree = (x, z, s = 1.2, c) => grp(x, z, 0, m => P.tree(m, s, c), k => k.cir(0, 0, .45 * s, 3));
  const hedge = (x, z, rot) => grp(x, z, rot, P.hedge, k => k.box(0, 0, 7, 1.5, 1.15));
  const pergola = (x, z, rot) => grp(x, z, rot, P.pergola, k => { for (const a of [-4, 4]) for (const b of [-2, 2]) k.cir(a, b, .2, 3.5); k.box(0, -1, 8.2, 1.6, .8); k.box(0, 0, 9, 5.4, 3.8, 3.5); });
  const car = (x, z, rot, c) => grp(x, z, rot, m => P.car(m, c), k => { k.box(0, 0, 1.95, 4.2, 1.1); k.box(0, -.2, 1.7, 2.3, 1.7); });
  const lamp = (x, z, rot) => grp(x, z, rot, P.lamp, k => k.cir(0, 0, .16, 7));

  if (T.id === 'campinas') {
    mb.col(0xb89a7c, 2).disc(17, 0, .04, 0, 40); pav(0, 24, 9, 20); pav(0, -24, 9, 20); pav(-24, 0, 20, 7); pav(24, 0, 20, 7);
    grp(0, 0, 0, P.fountain, k => { k.cir(0, 0, 7.6, 1.02); k.box(0, 1.1, 5.7, .5, 5); });
    back(N, 0, P.block, 14); back(L, 0, P.block, 14); back(S, -22, P.stand, 9); back(S, 22, P.stand, 9);
    // vila de contêineres: dá para subir a escada azul até a varanda
    grp(27, -3, O, P.vila, k => { k.box(0, 0, 24, 9, 10); k.box(0, 0, 27, 13, 11.15, 10.85); k.box(0, 5.6, 24, 2.6, 5, 4.75); for (let i = 0; i < 10; i++) k.box(11.5, 11 - i * .6, 2, .75, .45 + i * .5, 0, 1); for (const x of [6, 9]) for (const z of [5.5, 8]) k.cir(x, z, .2, 10); k.box(-5, 8, 4.3, 1.4, 1.1); });
    pergola(-20, -14, L); pergola(-20, 15, L); pergola(13, 24, S); grp(-9, -27, 0, P.bins, k => k.box(0, 0, 5.2, 1, 1.75)); grp(-28, 3, L, P.bins, k => k.box(0, 0, 5.2, 1, 1.75));
    for (const [x, z, r] of [[-12, 8, 0], [11, -14, L], [-11, -17, L], [10, 15, 0], [-26, -26, 0]]) hedge(x, z, r); for (const [x, z] of [[14, -26], [16.2, -26], [-30, 24], [-13, 25]]) crate(x, z); crate(15, -26, 1.8, 2);
    for (const [x, z] of [[-14, -6], [14, 5], [-6, 17], [7, -20], [-31, -10], [-31, 13], [30, 24], [26, -26]]) palm(x, z, 7 + rnd() * 3);
    W.items = [['kit', -20, -8], ['kit', 22, 14], ['mun', 0, 13], ['mun', -13, -26], ['flu', 20.8, -8, 5.05]];
  }
  if (T.id === 'araras') {
    pav(0, 0, 72, 9, 0xb5764e); pav(0, 0, 9, 72, 0xb5764e, .035);
    back(N, 0, P.curve, 30); back(L, -4, P.cinza, 14); back(O, 0, P.court, 18); back(S, -20, P.madeira, 12); back(S, 20, P.stand, 9);
    grp(-15, -13, 0, P.tower, k => k.cir(0, 0, 2.7, 21.5)); deck(14, -14, 0, 15, 10, 2.7);
    // estacionamento
    grp(18, 17, 0, m => { m.col(0x6a625c, 1).box(26, .08, 20, 0, .02, 0); m.col(YEL); for (let i = 0; i <= 7; i++) for (const z of [-7, 7]) m.box(.15, .03, 5, -11 + i * 3.3, .07, z); });
    for (const [x, z, r, c] of [[8.6, 10, 0, 0xf0b400], [15.2, 10, S, 0xdddddd], [25, 10, 0, 0x8c1d1d], [11.9, 24, S, 0x22252b], [21.8, 24, 0, 0x9aa1a8], [28.4, 24, S, 0xf0b400]]) car(x, z, r, c);
    deck(-18, 14, L, 12, 8, 1.35); for (const [x, z] of [[-18, 14]]) crate(x, z, 1.7, 1.35);
    pergola(-24, -27, 0); pergola(26, -28, 0); for (const [x, z, r] of [[-6, -22, L], [6, 25, L], [-27, 2.5, 0], [-9, 8, 0], [10, -4.5, 0]]) hedge(x, z, r); for (const [x, z] of [[-30, 26], [-27.8, 26], [31, -8], [-6, -31]]) crate(x, z); crate(-29, 26, 1.8, 2);
    for (const [x, z] of [[-7, 20], [7, -26], [-31, -10], [31, 2], [-7, -9], [6.5, 6], [-25, 22]]) palm(x, z, 6 + rnd() * 3); lamp(5, 14, O); lamp(-5, -16, L);
    W.items = [['kit', 14, -14, 2.72], ['kit', -28, 12], ['mun', 18, 17], ['mun', -20, -21], ['flu', -18, 10.8, 1.37]];
  }
  if (T.id === 'limeira') {
    pav(0, 0, 11, 72, 0xa98f7c); pav(0, -20, 60, 7, 0xa98f7c, .035); back(N, -8, P.main, 18); back(L, 0, P.lot, 15); back(O, 6, P.lot, 15); back(S, 20, P.stand, 9); back(S, -20, P.stand, 9);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) palm(s * 7.2, -29 + i * 7, 10 + rnd() * 3, true);
    const ham = (x, z, r) => grp(x, z, r, P.ham, k => { for (let i = 0; i < 5; i++) k.cir(-12 + i * 6, 0, .22, 3); for (let i = 0; i < 4; i++) k.box(-9 + i * 6, 0, 3.6, 1, 1.3, .8); }); ham(21, 5, 0); ham(-20, 25, 0); ham(-21, -9, 0);
    grp(24, -28, 0, P.caixa, k => { k.cir(0, 0, 1.6, 13); k.cir(0, 0, 3.4, 19.6, 13); }); deck(20, -10, L, 12, 9, 2.25); deck(-20, 8, 0, 11, 8, 1.8); crate(-20, 8, 1.8, 1.8);
    for (const [x, z] of [[-14, -2], [-29, -2], [-31, 17], [14, 14], [28, 14], [21, 21], [13, 27], [30, 28], [-14, 17], [-30, -28], [-20, -30]]) grp(x, z, 0, P.laranjeira, k => k.cir(0, 0, .45, 3));
    const ox = (x, z, y = 0) => grp(x, z, 0, m => { m.col(0x8a5a30).box(2, 1.1, 1.5, 0, .55, 0); m.col(0x6b4020).box(2.06, .1, 1.56, 0, .35, 0).box(2.06, .1, 1.56, 0, .8, 0); m.col(0xff8412, 7); for (let i = 0; i < 12; i++) m.sph(.27, .27, .27, -.72 + (i % 4) * .48, 1.18, -.45 + (i / 4 | 0) * .45, 7); }, k => k.box(0, 0, 2, 1.5, 1.3), y);
    for (const [x, z] of [[11, -26], [13.2, -26], [-12, 11], [25, 25], [-27, 20], [11, 2]]) ox(x, z); ox(12, -26, 1.25);
    car(-26, -19, L, 0xcfd3d6); car(28, -19.5, O, 0x1f3a93); for (const [x, z, r] of [[-11, -26, 0], [12, 20, L], [-10.5, -14, L]]) hedge(x, z, r);
    W.items = [['kit', 20, -10, 2.27], ['kit', -26, 22], ['mun', 0, -4], ['mun', 27, 19], ['flu', -23.5, 8, 1.82]];
  }
  if (T.id === 'sertao') {
    pav(0, 4, 13, 60, 0xa39482); pav(0, -8, 70, 9, 0xa39482, .035); back(L, 4, P.campus, 15); back(O, -6, P.estacao, 22); back(N, -26, P.cruzeiro, 34); back(N, 26, P.casas, 10); back(S, -24, P.casas, 9); back(S, 24, P.casas, 9);
    grp(0, -29, 0, P.igreja, k => { k.box(0, -1, 9, 15, 7.6); k.box(-6, 4.6, 3.4, 3.4, 12.5); });
    const casas = (x, z, r) => grp(x, z, r, P.casas, k => k.box(0, .2, 36, 7.8, 4.7)); casas(-19, 5, L); casas(19, 9, O);
    grp(20, -24, 0, P.palco, k => { k.box(0, 0, 14, 7, 1.1); k.box(0, 4.1, 5, 1.2, .55, 0, 1); k.box(0, -2.9, 5, .3, 6.3, 1.1); for (const x of [-6.6, 6.6]) for (const z of [-3, 3]) k.cir(x, z, .2, 6.4); for (const x of [-3, 0, 3]) k.cir(x, .5, .55, 3.9, 1.1); k.box(0, 0, 15.6, 8.8, 7, 6.3); });
    const bar = (x, z, r) => grp(x, z, r, P.barracas, k => { for (const a of [-7, 0, 7]) { k.box(a, 1.2, 5.4, 1, 1.2); k.box(a, .2, 6, 4, 4, 3.5); for (const u of [-2.6, 2.6]) for (const q of [-1.5, 1.6]) k.cir(a + u, q, .15, 3.5); } }); bar(-29, -20, L); bar(30, 14, O);
    for (const [x, z] of [[-9, -17], [10, -17], [0, 13], [-29, 30], [30, -11]]) { grp(x, z, 0, P.fogueira, k => k.cir(0, 0, 1.7, 2.2)); W.anim.push({ x, y: 2.6, z }); }
    for (const [x, z] of [[-20, -29], [31, 31], [-30, 12], [11, 31]]) grp(x, z, 0, P.lajedo, k => k.cir(0, 0, 3.2, 2)); grp(-10.5, 23, 0, P.boi, k => { k.box(0, -1.5, 3.2, 4.4, 2.3); k.box(0, 4.2, 3.2, 3.4, 2.4); });
    for (const [x, z] of [[-10, 31], [28, -4], [-27, -5], [8, 1], [-8, -3], [32, 24], [-33, 24]]) grp(x, z, 0, m => P.mandacaru(m, 1), k => k.cir(0, 0, 1.2, 4)); for (const [x, z] of [[7, 20], [-7, 10], [-33, -32], [33, -33]]) grp(x, z, 0, m => P.palma(m, 1.2), k => k.cir(0, 0, 1.2, 2.2));
    // bandeirinhas e balões
    for (const z of [-14, -2, 8, 18, 27]) { const Pn = u => [lerp(-14.5, 14.5, u), 8.2 - Math.sin(u * PI) * 1.9, z]; mb.col(0x5b3a26); for (const u of [0, 1]) { const p = Pn(u); mb.cyl(.13, .1, 8.4, p[0], 0, z, 6); W.cir.push({ x: p[0], z, r: .15, y0: 0, y1: 8.2 }); } const n = 26; for (let i = 0; i < n; i++) { const p = Pn(i / n), q = Pn((i + 1) / n), md = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .4, z], dn = v => [v[0], v[1] - .85, z]; mb.col(P.CAL[i % 7]); mb.quad(p, q, dn(q), md, [0, .5, 1]); mb.quad(p, md, dn(p), p, [0, .5, 1]); } for (const u of [.3, .7]) { const p = Pn(u), c = u > .5 ? [1, .3, .1] : [1, .62, .12]; mb.col(c, 5).cyl(.1, .6, .65, p[0], p[1] - 2, z, 6).cyl(.6, .1, .65, p[0], p[1] - 1.35, z, 6); } }
    W.items = [['kit', 24, -22.5, 1.12], ['kit', -31, -10], ['mun', 0, 5], ['mun', 28, 28], ['flu', -26, 27]];
  }

  // muro baixo, pórtico e horizonte
  for (let i = 0; i < 4; i++) for (let j = 0; j < A_ / 2; j++) grp(0, 0, i * PI / 2, m => { m.col(T.wall[j % 2]).box(4, 1.5, .6, -A_ + 2 + j * 4, .75, -A_ - .3); m.col(0xf4f4f0).box(4, .16, .8, -A_ + 2 + j * 4, 1.55, -A_ - .3); });
  grp(0, A_ + 2, PI, m => { m.col(GREY).box(3, 9, 1.6, -9, 4.5, 0).box(3, 9, 1.6, 9, 4.5, 0); m.col(BLUE).box(3.2, 6, 1.8, -9, 4.4, 0).box(3.2, 6, 1.8, 9, 4.4, 0); m.sign(3, 3.6, T.sign, -9, 4.8, .95).sign(3, 3.6, T.sign, 9, 4.8, .95); m.col(YEL, 7).box(24, 1.6, 3, 0, 9.8, 0); m.sign(8, 3.9, 5, 0, 8.9, 1.56); });
  for (let i = 0, c = 0; i < 700 && c < 120; i++) { const x = (rnd() - .5) * 330, z = (rnd() - .5) * 330, m = Math.max(Math.abs(x), Math.abs(z)); if (m < A_ + 40) continue; c++; mb.at(x, H(x, z), z, 0, 0, 0, 1, b => li === 3 ? P.caat(b, 1 + rnd() * .8) : P.tree(b, 1.1 + rnd(), li === 1 ? [0x6b8a2c, 0x7d8a34, 0x4f7a28][c % 3] : [0x3f7d22, 0x4c8c28, 0x35701f][c % 3])); }
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + rnd() * .1, q = 130 + rnd() * 70, x = Math.sin(a) * q, z = Math.cos(a) * q; mb.at(x, H(x, z), z, rnd() * 6.28, 0, 0, 1, m => { if (li === 3) { if (i % 3) return; const h = 30 + rnd() * 30, w = 30 + rnd() * 20; m.col([.3, .16, .1], 3).cyl(w, w * .55, h, 0, -8, 0, 9); return; } if (rnd() < (li === 1 ? .1 : .4)) { const h = 30 + rnd() * 34, w = 11 + rnd() * 5; m.col([0xe9e7e2, 0xd8d3c8, 0xc9d0d8][i % 3]).box(w, h, w, 0, h / 2 - 5, 0); for (let r = 0; r < 4; r++) m.at(0, 0, 0, r * PI / 2, 0, 0, 1, b => { b.col(0x3b4a5e, 9); for (let y = 0; y < h - 9; y += 3.2) b.box(w * .72, 1.3, .1, 0, y + 1, w / 2 + .05); }); } else { const w = 10 + rnd() * 6, h = 5; m.col([0xe8dcc6, 0xf0ebe0, 0xd8b99a][i % 3]).box(w, h + 5, 8, 0, h / 2 - 2.5, 0); m.col(0xb4532a).quad([-w / 2 - .6, h, 4.7], [w / 2 + .6, h, 4.7], [w / 2 + .6, h + 2.6, 0], [-w / 2 - .6, h + 2.6, 0], [0, 1, .5]).quad([-w / 2 - .6, h, -4.7], [w / 2 + .6, h, -4.7], [w / 2 + .6, h + 2.6, 0], [-w / 2 - .6, h + 2.6, 0], [0, 1, -.5]); } }); }

  // malha de caminhos (1 m por célula)
  const n = W.n = A_ * 2, h = W.gh = new Float32Array(n * n), st = W.gs = new Uint8Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i - A_ + .5, z = j - A_ + .5; let y = 0, s = 0; for (const b of W.box) { const r = b.st ? .1 : .6; if (b.y0 < 2.4 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && b.y1 > y) y = b.y1, s = b.st; } for (const c of W.cir) if (c.y0 < 2.4 && (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + .6) ** 2 && c.y1 > y) y = c.y1, s = 0; h[i * n + j] = y; st[i * n + j] = s; }
  W.flow = new Int32Array(n * n); const e = A_ - 3; for (const [x, z] of [[-e, -e], [e, -e], [-e, e], [e, e], [-e, 0], [e, 0], [0, -e], [-e, -e / 2], [e, -e / 2], [-e, e / 2], [e, e / 2], [-e / 2, -e], [e / 2, -e]]) if (h[(x + A_ | 0) * n + (z + A_ | 0)] < .1) W.spawn.push([x, z]);
  W.verts = mb.d.length / 12; W.mesh = mb.chunked(); return W;
}

// ---------- Colisão ----------
const STEP_UP = .65;
function groundAt(W, x, z, y, r = .3) { let g = 0; for (const b of W.box) if (b.y1 > g && b.y1 <= y + STEP_UP && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) g = b.y1; for (const c of W.cir) if (c.y1 > g && c.y1 <= y + STEP_UP && (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + r) ** 2) g = c.y1; return g; }
function pushOut(W, o, r, h) { // empurra um corpo cilíndrico para fora dos sólidos; devolve se bateu
  let hit = false; for (let it = 0; it < 2; it++) {
    for (const b of W.box) { if (b.y1 <= o.y + STEP_UP || b.y0 >= o.y + h) continue; const cx = clamp(o.x, b.x0, b.x1), cz = clamp(o.z, b.z0, b.z1), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d >= r) continue; hit = true; if (d > 1e-5) { o.x = cx + dx / d * r; o.z = cz + dz / d * r; } else { const a = [o.x - b.x0, b.x1 - o.x, o.z - b.z0, b.z1 - o.z], i = a.indexOf(Math.min(...a)); if (i === 0) o.x = b.x0 - r; else if (i === 1) o.x = b.x1 + r; else if (i === 2) o.z = b.z0 - r; else o.z = b.z1 + r; } }
    for (const c of W.cir) { if (c.y1 <= o.y + STEP_UP || c.y0 >= o.y + h) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz) || .001, R_ = r + c.r; if (d < R_) { hit = true; o.x = c.x + dx / d * R_; o.z = c.z + dz / d * R_; } }
  }
  const L = W.A - r - .1; if (Math.abs(o.x) > L) o.x = clamp(o.x, -L, L), hit = true; if (Math.abs(o.z) > L) o.z = clamp(o.z, -L, L), hit = true; return hit;
}
function ceilAt(W, x, z, y0, y1) { let c = 1e9; for (const b of W.box) if (b.y0 >= y0 - .1 && b.y0 < y1 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) c = Math.min(c, b.y0); return c; }
function rayWorld(W, o, d, max) { // distância até o primeiro sólido (ou chão)
  let t = max; if (d[1] < -1e-5) t = Math.min(t, -o[1] / d[1]);
  for (const b of W.box) { let a = 0, e = t; const s = [[o[0], d[0], b.x0, b.x1], [o[1], d[1], b.y0, b.y1], [o[2], d[2], b.z0, b.z1]]; let ok = true; for (const [p, v, l, h] of s) { if (Math.abs(v) < 1e-7) { if (p < l || p > h) { ok = false; break; } continue; } let q = (l - p) / v, w = (h - p) / v; if (q > w) { const z = q; q = w; w = z; } if (q > a) a = q; if (w < e) e = w; if (a > e) { ok = false; break; } } if (ok && a > 0 && a < t) t = a; }
  for (const c of W.cir) { const x = o[0] - c.x, z = o[2] - c.z, A2 = d[0] * d[0] + d[2] * d[2], B = x * d[0] + z * d[2], C = x * x + z * z - c.r * c.r; if (A2 < 1e-9) continue; const D = B * B - A2 * C; if (D < 0) continue; const q = (-B - Math.sqrt(D)) / A2, y = o[1] + d[1] * q; if (q > 0 && q < t && y > c.y0 && y < c.y1) t = q; else if (d[1] < 0 && o[1] > c.y1) { const k = (c.y1 - o[1]) / d[1], px = x + d[0] * k, pz = z + d[2] * k; if (k > 0 && k < t && px * px + pz * pz < c.r * c.r) t = k; } }
  return t;
}
// ---------- Caminho: ondas a partir do jogador; inimigos descem o número ----------
const FQ = new Int32Array(12000);
function flood(W, x, z) {
  const n = W.n, F = W.flow, h = W.gh, st = W.gs, s = clamp(x + W.A | 0, 0, n - 1) * n + clamp(z + W.A | 0, 0, n - 1); F.fill(1e6); F[s] = 0; let a = 0, b = 0; FQ[b++] = s;
  while (a < b) { const c = FQ[a++], i = c / n | 0, j = c % n, v = F[c] + 1; for (let k = 0; k < 4; k++) { const I = i + (k === 0) - (k === 1), J = j + (k === 2) - (k === 3); if (I < 0 || J < 0 || I >= n || J >= n) continue; const q = I * n + J; if (F[q] <= v || h[c] - h[q] > (st[c] || st[q] ? 1.25 : .6)) continue; F[q] = v; FQ[b++] = q; } }
}
function flowDir(W, x, z) { const n = W.n, F = W.flow, i = clamp(x + W.A | 0, 0, n - 1), j = clamp(z + W.A | 0, 0, n - 1), h = W.gh, c = h[i * n + j]; let b = F[i * n + j], bx = 0, bz = 0; if (b >= 1e6) return null; const ok = (I, J) => I >= 0 && J >= 0 && I < n && J < n && F[I * n + J] < 1e6 && h[I * n + J] - c < 1.25; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { if (!u && !v || !ok(i + u, j + v)) continue; if (u && v && !(ok(i + u, j) && ok(i, j + v))) continue; const f = F[(i + u) * n + j + v] + (u && v ? .4 : 0); if (f < b) { b = f; bx = u; bz = v; } } if (!bx && !bz) return null; const tx = i + bx - W.A + .5 - x, tz = j + bz - W.A + .5 - z, l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l]; }
