// ===== Caça-Cárie: armas, inimigos, chefão, controles e telas =====
const G = { state: 'menu', li: 0, diff: 1, t: 0, en: [], shots: [], bombs: [], drops: [], fx: [], worlds: [], boss: null, cam: { e: [0, 2, 0], t: [0, 2, 1], fov: 1.15 }, shake: 0 }, X = {};
const store = { get: k => { try { return JSON.parse(localStorage.getItem('cacacarie_' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('cacacarie_' + k, JSON.stringify(v)); } catch { } } };
const key = {}, touch = { x: 0, y: 0, fire: 0 }, rand = (a, b) => a + Math.random() * (b - a);
let P = null, W = null; // jogador e arena
const EYE = 1.7, PR = .5, OPT = { sens: 5 };

// ---------- Armas ----------
const svg = s => `<svg viewBox="0 0 64 40">${s}</svg>`;
const GUNS = [
  { id: 'jato', n: 'Seringa tríplice', d: 'Jato de ar e água, nunca acaba', cd: .11, dmg: 9, rng: 70, auto: 1, spread: .012, ic: svg('<path d="M6 12h30l16-6 4 4-16 8H6z" fill="#dfe6f2"/><path d="M12 18h11l-3 18H9z" fill="#aeb8cc"/><circle cx="16" cy="12" r="3" fill="#2f8fe8"/><circle cx="25" cy="12" r="3" fill="#2fc46a"/>') },
  { id: 'motor', n: 'Motorzinho', d: 'De perto, fura até Tártaro', cd: .05, dmg: 10, rng: 4.6, auto: 1, max: 160, take: 1, ic: svg('<path d="M4 26 40 14l5 8L8 34z" fill="#dfe6f2"/><rect x="40" y="6" width="14" height="14" rx="3" fill="#aeb8cc"/><path d="M47 20v14" stroke="#f5c814" stroke-width="4"/>') },
  { id: 'pasta', n: 'Lança-pasta', d: 'Espalha pasta e deixa lento', cd: .72, dmg: 9.5, n_: 10, rng: 30, spread: .075, max: 32, take: 1, ic: svg('<path d="M4 8h38l6 6v12l-6 6H4z" fill="#fff"/><path d="M4 17h40v6H4z" fill="#2aa8e8"/><path d="M8 8v24" stroke="#ff4d6a" stroke-width="5"/><rect x="48" y="13" width="11" height="14" rx="2" fill="#ff4d6a"/>') },
  { id: 'foto', n: 'Fotopolimerizador', d: 'Luz azul que atravessa a fila', cd: .62, dmg: 78, rng: 90, max: 26, take: 1, ic: svg('<path d="M6 10h28v11H20l-3 15H8z" fill="#eef2fa"/><path d="m34 12 14-4 6 5-4 5-16 3z" fill="#2b3350"/><circle cx="54" cy="12" r="5" fill="#4fc3ff"/><rect x="33" y="4" width="4" height="22" rx="2" fill="#ff8a1f"/>') },
  { id: 'bomba', n: 'Bomba de enxaguante', d: 'Quica e explode em área', cd: .85, dmg: 135, max: 10, take: 1, ic: svg('<rect x="26" y="2" width="12" height="8" rx="2" fill="#fff"/><path d="M26 10h12l7 8v16a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V18z" fill="#20c4e8"/><rect x="19" y="21" width="26" height="9" fill="#fff"/>') }
];
// malhas das armas: z para a frente, x positivo é a esquerda
const Zc = (m, r1, r2, h, x, y, z, s = 12) => m.at(x, y, z, 0, PI / 2, 0, 1, b => b.cyl(r1, r2, h, 0, 0, 0, s));
const glove = (m, x, y, z, s = 1) => { m.col(0xffffff, 7).sph(.075 * s, .085 * s, .095 * s, x, y, z, 12); for (let i = 0; i < 4; i++) m.sph(.024, .03, .045, x + .055, y + .045 - i * .032, z + .045, 7); m.sph(.026, .03, .05, x - .06, y + .03, z + .05, 7); m.at(x, y - .03, z - .07, 0, -PI / 2 - .25, 0, 1, b => b.cyl(.068, .074, .05, 0, 0, 0, 10)); m.col(0xffc414, 7).tube([x, y - .05, z - .11], [x - .12, y - .32, z - .75], .062, 9); };
function gunMeshes() {
  X.g_jato = mk(m => { m.col(0xd5dbe6, 7); Zc(m, .036, .034, .34, 0, 0, -.06); m.sph(.036, .036, .04, 0, 0, -.06, 10); m.col(0x8f9ab0, 7); Zc(m, .042, .042, .05, 0, 0, .16); m.at(0, 0, .28, 0, 0, 0, 1, b => b.tube([0, 0, 0], [0, .03, .15], .013, 8).tube([0, .03, .15], [0, .005, .25], .012, 8)); m.col(0x2f8fe8, 7).cyl(.016, .016, .02, .012, .032, .1, 10).col(0x2fc46a, 7).cyl(.016, .016, .02, -.012, .032, .05, 10); m.col(0x59627a, 7).rbox(.05, .17, .07, 0, -.1, -.01, .02); glove(m, 0, -.09, -.01); });
  X.g_motor = mk(m => { m.col(0xd5dbe6, 7); Zc(m, .03, .026, .3, 0, 0, -.04); m.col(0x8f9ab0, 7); for (let i = 0; i < 5; i++) Zc(m, .032, .032, .012, 0, 0, .0 + i * .025); m.col(0xd5dbe6, 7); m.tube([0, 0, .25], [0, .035, .38], .022, 10); m.rbox(.062, .075, .062, 0, .035, .41, .018); m.col(0xffc414, 7).cyl(.02, .02, .012, 0, .073, .41, 10); m.col(0x59627a, 7).tube([0, 0, -.05], [-.05, -.14, -.4], .02, 8); glove(m, 0, -.035, .06); });
  X.g_bur = mk(m => { m.col(0xaab2c4, 7).cyl(.008, .008, .07, 0, -.07, 0, 6); m.col(0xffd24a, 7).cyl(.004, .02, .05, 0, -.12, 0, 6); });
  X.g_pasta = mk(m => { m.col(0xffffff, 7); Zc(m, .1, .1, .36, 0, 0, -.08, 16); m.col(0x2aa8e8, 7); Zc(m, .102, .102, .06, 0, 0, .06, 16); Zc(m, .102, .102, .025, 0, 0, .15, 16); m.col(0xff4d6a, 7); Zc(m, .102, .102, .05, 0, 0, -.06, 16); m.col(0xf0f2f8, 7); Zc(m, .1, .055, .07, 0, 0, .28, 16); m.col(0xff4d6a, 7); Zc(m, .055, .06, .08, 0, 0, .35, 14); m.col(0xffffff, 7).box(.24, .02, .04, 0, 0, -.1); m.at(0, .1, .06, 0, -PI / 2, 0, 1, b => b.sign(.09, .09, 1, 0, 0, .004)); m.col(0x2b3350, 7).rbox(.05, .15, .07, 0, -.15, .0, .02); glove(m, 0, -.16, 0); });
  X.g_foto = mk(m => { m.col(0xf2f5fb, 7).rbox(.09, .1, .3, 0, 0, .04, .035); m.at(0, -.1, -.04, 0, .2, 0, 1, b => b.rbox(.06, .18, .08, 0, 0, 0, .025)); m.col(0x20273f, 7).tube([0, .005, .18], [0, .02, .32], .028, 10).tube([0, .02, .32], [0, -.005, .4], .024, 10); m.col(0x4fc3ff, 5).sph(.027, .027, .02, 0, -.006, .405, 10); m.col(0xff8a1f, 7); Zc(m, .1, .1, .008, 0, .01, .2, 20); m.col(0x20273f, 9).box(.05, .004, .08, 0, .052, .02); m.col(0x4fc3ff, 5).box(.03, .005, .02, 0, .053, .02); glove(m, 0, -.11, -.04); });
  X.g_bomba = mk(m => { m.col(0x2b3350, 7); Zc(m, .085, .085, .3, 0, 0, .06, 16); m.col(0xffc414, 7); Zc(m, .092, .092, .03, 0, 0, .33, 16); Zc(m, .092, .092, .03, 0, 0, .1, 16); m.col(0x11162c); Zc(m, .07, .07, .002, 0, 0, .362, 14); m.col(0x20c4e8, 7).cyl(.055, .055, .13, 0, .08, .02, 12).col(0xffffff, 7).cyl(.056, .056, .045, 0, .115, .02, 12).cyl(.025, .025, .035, 0, .21, .02, 10); m.col(0x2b3350, 7).rbox(.05, .15, .07, 0, -.13, .02, .02).rbox(.06, .08, .16, 0, 0, -.06, .03); glove(m, 0, -.14, .02); });
}

// ---------- Inimigos ----------
const KIND = {
  placa: { n: 'Placa', g: 1, hp: 34, v: 4.1, dmg: 9, s: .95, r: .85, pts: 100 },
  geng: { n: 'Gengivite', g: 3, hp: 24, v: 7.4, dmg: 7, s: .78, r: .7, pts: 120 },
  bafo: { n: 'Bafo', g: 2, hp: 46, v: 3.4, dmg: 11, s: .95, r: .85, pts: 160, far: 15 },
  tart: { n: 'Tártaro', g: 0, hp: 170, v: 2.7, dmg: 20, s: 1.65, r: 1.4, pts: 300 },
  doce: { n: 'Balinha', hp: 16, v: 6, dmg: 6, s: .9, r: .7, pts: 90, fly: 1 },
  rei: { n: 'Rei Cárie', hp: 1500, v: 4.6, dmg: 24, s: 2.1, r: 1.9, pts: 3000 }
};
const DIF = [{ hp: .8, dmg: .55, cap: 8, n: .8 }, { hp: 1, dmg: 1, cap: 11, n: 1 }, { hp: 1.25, dmg: 1.45, cap: 14, n: 1.25 }];
const WAVES = li => [
  { placa: 9 + li * 2, doce: li ? 3 : 0 }, { placa: 6 + li, geng: 6 + li, bafo: 2 + li },
  { placa: 5, geng: 5 + li, bafo: 4, tart: 1 + (li > 0) + (li > 2), doce: 4 + li }, { rei: 1 }
];
const TIPS = ['Escove por cerca de 2 minutos, sem fazer força demais.', 'O fio dental limpa onde a escova não alcança.', 'Bala o dia todo mantém o dente sob ataque. Melhor comer doce junto da refeição.', 'Gengiva que sangra com frequência pede avaliação do dentista.', 'Tártaro não sai em casa: só o dentista remove.'];
function initMeshes() {
  for (const c of [CHARS[0], CHARS[1], KING, ...GERMS]) c.m2 = mk(c.drv); gunMeshes();
  X.doce = mk(m => { m.col(0xff3d7f, 7).sph(.62, .62, .62, 0, 1.3, 0, 14); m.col(0xffffff, 7).arc(.6, .07, 0, 6.2832, 0, 1.3, 0, 18, 5); for (const s of [-1, 1]) m.at(s * .55, 1.3, 0, 0, 0, -s * PI / 2, 1, b => b.cyl(.08, .42, .5, 0, 0, 0, 10)); face(m, 1.42, .52, { brow: 0x3a0a1c, mouth: 0x3a0a1c, e: .17 }); });
  X.asa = mk(m => m.col(0xbfeaff, 5).sph(.55, .05, .28, .55, 0, 0, 10));
  X.unit = mk(m => m.col(0xffffff, 5).box(1, 1, 1, 0, 0, .5)); X.shadow = mk(m => m.col(0x000000, 5).disc(1, 0, 0, 0, 18)); X.ball = mk(m => m.col(0xffffff, 7).sph(1, 1, 1, 0, 0, 0, 14)); X.glow = mk(m => m.col(0xffffff, 5).sph(1, 1, 1, 0, 0, 0, 12)); X.ring = mk(m => m.col(0xffffff, 5).grid(36, 1, (i, j) => { const a = i / 36 * 6.2832, r = j ? 1 : .86; return [Math.sin(a) * r, 0, Math.cos(a) * r, 0, 1, 0]; }));
  X.bala = mk(m => { m.col(0xff3d7f, 7).sph(.42, .42, .42, 0, 0, 0, 12); m.col(0xffffff, 7); for (const s of [-1, 1]) m.at(s * .38, 0, 0, 0, 0, -s * PI / 2, 1, b => b.cyl(.06, .34, .45, 0, 0, 0, 9)); m.arc(.4, .06, 0, 6.2832, 0, 0, 0, 14, 5); });
  X.garrafa = mk(m => { m.col(0x20c4e8, 7).rbox(.3, .42, .22, 0, 0, 0, .07); m.col(0xffffff, 7).box(.31, .15, .23, 0, -.02, 0).cyl(.07, .07, .12, 0, .2, 0, 10); });
  X.kit = mk(m => { m.col(0xffffff, 7).rbox(.95, .62, .6, 0, .5, 0, .12); m.col(0x18b5a4, 7).box(.97, .16, .62, 0, .5, 0); m.at(0, 1.05, 0, 0, 0, .7, 1, b => { b.col(0x18b5a4, 7).rbox(.1, .9, .09, 0, -.1, 0, .03); b.col(0xffffff, 7).box(.12, .3, .16, 0, .32, .1); }); });
  X.mun = mk(m => { for (let i = 0; i < 4; i++) m.at(0, .55, 0, i * PI / 2, 0, 0, 1, b => b.sign(.9, .9, 6, 0, 0, .45)); for (const s of [1, -1]) m.at(0, .55, 0, 0, s * PI / 2, 0, 1, b => b.sign(.9, .9, 6, 0, 0, .45)); });
  X.flu = mk(m => { m.col(0x4fd8ff, 7); m.at(0, .7, 0, 0, 0, 0, 1, b => { b.grid(20, 5, (i, j) => { const a = i / 20 * 6.2832, r = j / 5, x = Math.sin(a) * .5 * r, y = Math.cos(a) * .55 * r - Math.max(0, -Math.cos(a)) * Math.abs(Math.sin(a) < .5 ? .1 : 0) * r; return [x, y, .16 * (1 - r * r), x, y, .6]; }); b.grid(20, 5, (i, j) => { const a = i / 20 * 6.2832, r = j / 5, x = Math.sin(a) * .5 * r, y = Math.cos(a) * .55 * r; return [x, y, -.16 * (1 - r * r), x, y, -.6]; }); b.col(0xffffff, 5).box(.07, .42, .04, -.08, 0, .16).box(.26, .07, .04, .03, .18, .16).box(.2, .07, .04, .01, .02, .16); }); });
}
function world(i = G.li) { if (!G.worlds[i]) { G.worlds.length = 0; G.worlds[i] = buildArena(LEVELS[i], i); } W = G.W = G.worlds[i]; const E = W.T.env; if (!E.ok) { const l = Math.hypot(...E.sun); E.sun = E.sun.map(x => x / l); E.ok = 1; } R.env = E; return W; }

// ---------- Fase ----------
function startLevel(li = G.li) {
  G.li = li; world(); const [x, z, yaw] = W.T.start, all = li > 0; parts.length = 0; Object.assign(G, { state: 'play', t: 0, en: [], shots: [], bombs: [], drops: [], fx: [], boss: null, fim: null, wave: -1, queue: [], rest: 2.2, kills: 0, tiros: 0, acertos: 0, score: 0, over: 0, combo: 0, comboT: 0, shake: 0, flowT: 0, spawnT: 0, dano: 0 });
  P = G.p = { x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw, pit: 0, hp: 100, fl: all ? 50 : 0, w: 0, cd: 0, has: [1, 1, all, all, all], am: GUNS.map(g => g.max ? Math.ceil(g.max * .6) : 0), air: false, rope: null, fio: 0, rec: 0, bob: 0, sw: 1, inv: 1.5, step: 0 };
  G.items = W.items.map(([k, x, z, y]) => ({ k, x, z, y: y ?? 0, off: 0 })); key.fire = touch.fire = 0; slots(); ui(); say(W.T.name, 2, 'big'); SFX.onda();
}
function nextWave() {
  G.wave++; const w = WAVES(G.li)[G.wave], D = DIF[G.diff]; G.queue = []; for (const k in w) for (let i = 0, n = k === 'rei' ? 1 : Math.round(w[k] * D.n); i < n; i++) G.queue.push(k); G.queue.sort(() => Math.random() - .5); G.spawnT = .3;
  if (G.wave === 3) { P.hp = Math.min(100, P.hp + 25); for (const i of G.items) i.off = 0; SFX.chefe(); say('O REI CÁRIE CHEGOU!', 2.6, 'warn'); } else { SFX.onda(); say(`Onda ${G.wave + 1} de 3`, 2); }
  if (G.li === 0 && G.wave > 0) { P.has[G.wave + 1] = true; const g = GUNS[G.wave + 1]; P.am[G.wave + 1] = g.max; setTimeout(() => { if (G.state === 'play') { swap(G.wave + 1); say('Nova arma: ' + g.n, 2.4); SFX.arma(); } }, G.wave === 3 ? 2700 : 2100); }
  if (G.wave > 0) for (let i = 1; i < 5; i++) if (P.has[i]) P.am[i] = Math.min(GUNS[i].max, P.am[i] + Math.ceil(GUNS[i].max * .3));
}
function spawn(k, at_) {
  const K = KIND[k], D = DIF[G.diff]; let s = at_; if (!s) { const c = W.spawn.filter(q => Math.hypot(q[0] - P.x, q[1] - P.z) > 17); s = c[Math.random() * c.length | 0] || W.spawn[0]; if (k === 'rei') s = W.spawn.slice().sort((a, b) => Math.hypot(b[0] - P.x, b[1] - P.z) - Math.hypot(a[0] - P.x, a[1] - P.z))[0]; }
  const hp = K.hp * D.hp * (k === 'rei' ? 1 + G.li * .18 : 1 + G.li * .06), e = { k, K, x: s[0] + rand(-1, 1), y: 0, z: s[1] + rand(-1, 1), vx: 0, vz: 0, vy: 0, yaw: Math.atan2(P.x - s[0], P.z - s[1]), hp, max: hp, sz: .01, at: rand(.4, 1.4), fl: 0, slow: 0, seed: Math.random() * 9, hop: 0, air: false, alt: rand(2.2, 4) };
  if (k === 'rei') { e.fase = 0; e.at = 2.5; G.boss = e; } G.en.push(e); for (let i = 0; i < 14; i++) puff(e.x + rand(-1, 1), rand(.2, 2), e.z + rand(-1, 1), { c: [.45, .2, .5], s: .5, gr: .6, l: .8, vy: 2, a: .6 }); return e;
}
const center = e => e.y + (e.k === 'rei' ? 1.5 : 1.35) * e.K.s, topY = e => e.y + (e.k === 'rei' ? 2.05 : 1.78) * e.K.s;

// ---------- Dano ----------
function hitEnemy(e, d, o = {}) {
  if (e.dead || e.fuga) return; if (o.crit) d *= 1.7; if (o.motor && e.k === 'tart') d *= 1.9; if (e.casca > 0) d *= .25; e.hp -= d; e.fl = .1; if (o.slow) e.slow = Math.max(e.slow, e.k === 'rei' ? .5 : 2.2);
  G.mark = o.crit ? .16 : .1; G.markC = !!o.crit; if (!(G.hitT > G.t - .05)) { G.hitT = G.t; o.crit ? SFX.crit() : SFX.hit(); }
  if (e.k === 'rei') { const f = e.hp < e.max * .33 ? 2 : e.hp < e.max * .66 ? 1 : 0; if (f > e.fase && e.hp > 0) { e.fase = f; e.casca = 1.6; e.at = .6; SFX.laugh(); say(f === 2 ? 'Rei Cárie furioso!' : 'Ele chamou reforço!', 1.8, 'warn'); for (let i = 0; i < 3 + G.diff; i++) spawn(f === 2 ? 'geng' : 'placa', [clamp(e.x + rand(-5, 5), -W.A + 3, W.A - 3), clamp(e.z + rand(-5, 5), -W.A + 3, W.A - 3)]); } }
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  e.dead = 1; const y = center(e), big = e.k === 'rei', c = { placa: [.5, .8, .3], geng: [1, .4, .5], bafo: [.65, .45, .9], tart: [.9, .75, .3], doce: [1, .35, .6], rei: [1, .8, .2] }[e.k];
  burst(e.x, y, e.z, big ? 90 : 22, { sp: big ? 16 : 8, vy: 3, g: 6, c: [.85, .97, 1], s: big ? .5 : .26, l: big ? 1.6 : .8 }); burst(e.x, y, e.z, 12, { sp: 6, vy: 2, g: 9, c, s: .2 }); SFX.limpo(); G.kills++; G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 2.6; G.score += Math.round(e.K.pts * (1 + Math.min(G.combo - 1, 8) * .15)); if (G.combo > 2 && !big && !G.boss) say(`Limpeza ×${G.combo}!`, .9, 'combo');
  if (big) { G.shots = []; for (const o of G.en) if (o !== e && !o.dead) { o.dead = 1; burst(o.x, center(o), o.z, 14, { sp: 7, c: [.85, .97, 1], s: .25 }); } G.over = .01; SFX.boom(); SFX.win(); G.fim = { x: e.x, y: groundAt(W, e.x, e.z, e.y), z: e.z, yaw: e.yaw, last: G.li === LEVELS.length - 1 }; say(G.fim.last ? 'O Rei Cárie ficou limpo!' : 'Rei Cárie fugiu!', 3.5); G.boss = null; return; }
  if (Math.random() < (P.hp < 45 ? .3 : .17)) G.drops.push({ k: P.hp < 60 && Math.random() < .6 ? 'kit' : 'mun', x: e.x, y: groundAt(W, e.x, e.z, e.y + .5), z: e.z, t: 14 });
}
function hurtMe(d, x, z) {
  if (P.inv > 0 || G.over) return; d *= DIF[G.diff].dmg; if (P.fl > 0) { const a = Math.min(P.fl, d * .65); P.fl -= a; d -= a; SFX.escudo(); } P.hp -= d; G.dano = .5; G.shake = Math.min(.5, G.shake + .22); P.inv = .22; SFX.ai(); const a = wrapA(Math.atan2(x - P.x, z - P.z) - P.yaw); $('#dir').style.transform = `rotate(${-a}rad)`; $('#dir').style.opacity = 1; G.dirT = .7;
  if (P.hp <= 0) { P.hp = 0; G.over = -.01; G.state = 'fim'; ui(); SFX.lose(); drill(false); setTimeout(() => G.state === 'fim' && results(false), 1500); }
}
function boom(b) { SFX.boom(); G.shake = Math.min(.5, G.shake + .3); burst(b.x, b.y + .3, b.z, 60, { sp: 15, vy: 4, g: 9, c: [.35, .88, 1], s: .42, l: .8 }); burst(b.x, b.y + .3, b.z, 24, { sp: 8, vy: 5, g: 4, c: [1, 1, 1], s: .3, l: 1 }); G.fx.push({ t: 0, d: .4, x: b.x, y: b.y + .1, z: b.z, r: 5.8, c: [.4, .9, 1] }); for (const e of G.en.slice()) { const d = Math.hypot(e.x - b.x, center(e) - b.y, e.z - b.z) - e.K.r; if (d < 5.8) { hitEnemy(e, GUNS[4].dmg * (1 - Math.max(0, d) / 9)); if (e.k !== 'rei' && !e.dead) { e.vy = 6; e.air = true; } G.acertos++; } } }

// ---------- Tiro ----------
const aimDir = (sp = 0) => { const y = P.yaw + rand(-sp, sp), p = P.pit + rand(-sp, sp); return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; };
const eye = () => [P.x, P.y + EYE, P.z];
function hitsOn(o, d, max, fat = 0) { const l = []; for (const e of G.en) { if (e.dead || e.fuga) continue; const c = [e.x - o[0], center(e) - o[1], e.z - o[2]], t = c[0] * d[0] + c[1] * d[1] + c[2] * d[2]; if (t < 0 || t > max + e.K.r) continue; const q = Math.hypot(c[0] - d[0] * t, c[1] - d[1] * t, c[2] - d[2] * t), r = e.K.r * (e.k === 'rei' ? 1 : 1) + fat * Math.min(1, t / 14); if (q < r) { const s = Math.max(.1, t - Math.sqrt(Math.max(0, e.K.r ** 2 - q * q))); if (s < max) l.push({ e, t: s, crit: o[1] + d[1] * t > topY(e) }); } } return l.sort((a, b) => a.t - b.t); }
const muzzle = () => { const g = P.gp || [0, 0, 0]; return [P.x + g[0], P.y + EYE + g[1], P.z + g[2]]; };
function stream(a, b, c, n, s) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, v = 75; for (let i = 0; i < n; i++) puff(a[0], a[1], a[2], { c, s, sp: 1.2, vx: d[0] / l * v, vy: d[1] / l * v, vz: d[2] / l * v, l: Math.min(.4, l / v) * rand(.7, 1), a: .9 }); }
function fire() {
  const w = P.w, g = GUNS[w]; if (g.max && P.am[w] < g.take) { if (P.cd <= 0) { SFX.seco(); P.cd = .3; const b = [3, 2, 4, 1, 0].find(i => P.has[i] && i !== w && (!GUNS[i].max || (P.am[i] > 0 && i !== 1))); swap(b ?? 0); } return; }
  P.cd = g.cd; if (g.max) P.am[w] -= g.take; const o = eye(), mz = muzzle(), fat = G.touch || G.pad ? .75 : .14; G.tiros++; let ok = false;
  if (g.id === 'jato') { const d = aimDir(g.spread), m = rayWorld(W, o, d, g.rng), h = hitsOn(o, d, m, fat)[0], t = h ? h.t : m, e = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; stream(mz, e, [.55, .88, 1], 4, .07); burst(...e, 4, { sp: 4, vy: 1, g: 9, c: [.7, .93, 1], s: .1, l: .35 }); if (h) hitEnemy(h.e, g.dmg, h), ok = true; SFX.jato(); P.rec = Math.max(P.rec, .25); }
  else if (g.id === 'motor') { const d = aimDir(), m = rayWorld(W, o, d, g.rng), h = hitsOn(o, d, Math.min(m, g.rng), .5)[0]; G.bite = h ? .12 : 0; if (h) { hitEnemy(h.e, g.dmg, { motor: 1, crit: h.crit }); ok = true; const t = h.t; burst(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t, 3, { sp: 8, vy: 2, g: 14, c: Math.random() < .5 ? [1, .85, .3] : [1, 1, 1], s: .08, l: .35 }); } G.shake = Math.max(G.shake, .05); }
  else if (g.id === 'pasta') { for (let i = 0; i < g.n_; i++) { const d = aimDir(g.spread), m = rayWorld(W, o, d, g.rng), h = hitsOn(o, d, m, fat * .5)[0], t = h ? h.t : m; stream(mz, [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], i % 3 ? [1, 1, 1] : i % 2 ? [.3, .7, 1] : [1, .4, .5], 1, .13); if (h) { hitEnemy(h.e, g.dmg * (t > 14 ? .6 : 1), { slow: 1, crit: h.crit }); ok = true; } if (t < g.rng) puff(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t, { c: [1, 1, 1], s: .2, sp: 1, vy: 0, g: 3, l: .9, a: 1 }); } SFX.pasta(); P.rec = 1; G.shake = Math.max(G.shake, .1); }
  else if (g.id === 'foto') { const d = aimDir(), m = rayWorld(W, o, d, g.rng), hs = hitsOn(o, d, m, fat); for (const h of hs.slice(0, 5)) { hitEnemy(h.e, g.dmg, h); ok = true; burst(o[0] + d[0] * h.t, o[1] + d[1] * h.t, o[2] + d[2] * h.t, 8, { sp: 7, c: [.4, .75, 1], s: .16, l: .4 }); } const e = [o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m]; G.fx.push({ beam: 1, t: 0, d: .2, a: mz, b: e }); burst(...e, 8, { sp: 5, c: [.4, .75, 1], s: .15, l: .4 }); SFX.foto(); P.rec = .8; }
  else { const d = aimDir(), v = 25; G.bombs.push({ x: mz[0], y: mz[1], z: mz[2], vx: d[0] * v + P.vx * .4, vy: d[1] * v + 3.5, vz: d[2] * v + P.vz * .4, t: 0, r: 0 }); SFX.bomba(); P.rec = 1; }
  if (ok) G.acertos++;
}
function swap(i) { if (!P || !P.has[i] || i === P.w) return; P.w = i; P.sw = 0; P.cd = Math.max(P.cd, .16); SFX.troca(); slots(); }
const cycle = d => { let i = P.w; do i = (i + d + 5) % 5; while (!P.has[i]); swap(i); };
function floss() {
  if (P.fio > 0 || P.rope || G.over) return; const o = eye(), d = aimDir(), m = rayWorld(W, o, d, 34), h = hitsOn(o, d, m, .5)[0]; SFX.fio();
  if (h && h.e.k !== 'rei') P.rope = { e: h.e, t: 0 }; else if (m < 33.9 && m > 2) { const q = [o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m], b = [q[0], q[1] - .6, q[2]]; P.rope = { p: b, t: 0 }; } else { P.fio = .5; P.rope = { p: [o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m], t: .8, miss: 1 }; }
}

// ---------- Controles ----------
const padSeen = new Set();
function input(dt) {
  if (G.bot) return G.bot(dt); let x = (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0) + touch.x, y = (key.KeyW ? 1 : 0) - (key.KeyS ? 1 : 0) + touch.y; const k = dt * 2.4; if (key.ArrowLeft) P.yaw += k; if (key.ArrowRight) P.yaw -= k; if (key.ArrowUp) P.pit += k * .7; if (key.ArrowDown) P.pit -= k * .7;
  let f = key.fire || touch.fire, j = key.Space || touch.jump;
  const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => { if (!q || q.mapping !== 'standard') return false; if (q.buttons.some(b => b.pressed)) padSeen.add(q.index); return padSeen.has(q.index); });
  if (p) { G.pad = true; const a = i => Math.abs(p.axes[i]) > .16 ? p.axes[i] : 0, B = i => p.buttons[i]?.pressed; x += a(0); y -= a(1); P.yaw -= a(2) * Math.abs(a(2)) * dt * 3.6; P.pit -= a(3) * Math.abs(a(3)) * dt * 2.4; if (B(7)) f = 1; if (B(0)) j = 1; const e = (i, fn) => { if (B(i) && !G['b' + i]) fn(); G['b' + i] = B(i); }; e(5, () => cycle(1)); e(4, () => cycle(-1)); e(2, floss); e(6, floss); e(9, pause); }
  const l = Math.hypot(x, y); if (l > 1) x /= l, y /= l; return { x, y, f, j, run: key.ShiftLeft || key.ShiftRight };
}
function look(dx, dy, s) { if (!P || G.state !== 'play') return; P.yaw = wrapA(P.yaw - dx * s); P.pit = clamp(P.pit - dy * s, -1.42, 1.42); }

// ---------- Simulação ----------
function stepPlayer(dt) {
  const c = input(dt); P.pit = clamp(P.pit, -1.42, 1.42); for (const n of ['cd', 'fio', 'inv']) P[n] = Math.max(0, P[n] - dt); const sp = c.run ? 11 : 8.2, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), tx = (sy * c.y - cy * c.x) * sp, tz = (cy * c.y + sy * c.x) * sp, k = 1 - Math.exp(-dt * (P.air ? 3 : 13));
  if (P.rope && !P.rope.miss && P.rope.p) { const r = P.rope, d = [r.p[0] - P.x, r.p[1] - P.y - 1, r.p[2] - P.z], l = Math.hypot(...d); r.t += dt; const v = 27; P.vx = d[0] / l * v; P.vy = d[1] / l * v; P.vz = d[2] / l * v; P.air = true; const st = l < r.l0 - .05 || r.l0 === undefined; r.st = st ? 0 : (r.st || 0) + dt; r.l0 = Math.min(r.l0 ?? 1e9, l); if (l < 1.7 || r.t > 1.7 || r.st > .12 || c.j && r.t > .25) { P.rope = null; P.fio = 2.2; P.vy = Math.max(6.5, Math.min(9, P.vy)); P.vx *= .4; P.vz *= .4; } }
  else { P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k; P.vy -= 22 * dt; if (c.j && !P.air && !P.jh) { P.vy = 8.6; P.air = true; SFX.pulo(); } if (P.rope) { const r = P.rope; r.t += dt; if (r.miss) { if (r.t > .95) P.rope = null; } else { const e = r.e, dx = P.x - e.x, dz = P.z - e.z, l = Math.hypot(dx, dz); if (e.dead || l < 3 || r.t > 1.1) { P.rope = null; P.fio = 2.2; e.slow = Math.max(e.slow, 1.2); } else { e.x += dx / l * 24 * dt; e.z += dz / l * 24 * dt; e.y = Math.max(e.y, P.y); e.slow = 1; } } } } P.jh = c.j;
  const n = Math.ceil(Math.hypot(P.vx, P.vy, P.vz) * dt / .3) || 1, q = dt / n; for (let i = 0; i < n; i++) {
    const y0 = P.y; P.x += P.vx * q; P.z += P.vz * q; P.y += P.vy * q; pushOut(W, P, PR, 1.8); if (P.vy > 0) { const h = ceilAt(W, P.x, P.z, y0 + 1.8, P.y + 1.8); if (h < P.y + 1.8) { P.y = h - 1.8; P.vy = 0; } }
    const g = groundAt(W, P.x, P.z, Math.max(y0, P.y)); if (P.y <= g || !P.air && P.y - g < .7 && P.vy <= 0) { if (P.air && P.vy < -9) { SFX.cai(); P.land = .16; } if (P.air) P.air = false; P.y = g > P.y + .02 ? Math.min(g, P.y + Math.max(.02, 9 * q)) : Math.max(g, P.y - 12 * q); P.vy = 0; } else P.air = true;
  }
  const v = Math.hypot(P.vx, P.vz); if (!P.air && v > 1) { P.bob += dt * v * 1.15; P.step += dt * v; if (P.step > 3.4) { P.step = 0; SFX.passo(); } } P.sw = Math.min(1, P.sw + dt * 4.5); P.rec *= Math.exp(-dt * 11); P.land = Math.max(0, (P.land || 0) - dt);
  const on = c.f && P.cd <= 0 && P.sw > .6 && !G.over; if (on) fire(); G.firing = c.f && !G.over; drill(G.firing && P.w === 1 && P.am[1] > 0, G.bite > 0); G.bite = Math.max(0, (G.bite || 0) - dt);
  for (const i of G.items) { if (i.off > 0) { i.off -= dt; continue; } if (Math.hypot(i.x - P.x, i.z - P.z) < 1.5 && Math.abs(i.y - P.y) < 1.8 && take(i.k)) i.off = 22; } G.drops = G.drops.filter(d => { d.t -= dt; if (Math.hypot(d.x - P.x, d.z - P.z) < 1.6 && Math.abs(d.y - P.y) < 2 && take(d.k)) return false; return d.t > 0; });
}
function take(k) { if (k === 'kit') { if (P.hp >= 100) return false; P.hp = Math.min(100, P.hp + 35); say('Escovação: +35 de sorriso', 1.1, 'info'); } else if (k === 'flu') { if (P.fl >= 100) return false; P.fl = Math.min(100, P.fl + 60); say('Flúor: +60 de proteção', 1.1, 'info'); } else { if (![1, 2, 3, 4].some(i => P.has[i] && P.am[i] < GUNS[i].max)) return false; for (let i = 1; i < 5; i++) if (P.has[i]) P.am[i] = Math.min(GUNS[i].max, P.am[i] + Math.ceil(GUNS[i].max * .35)); say('Carga para todas as armas', 1.1, 'info'); } SFX.pega(); return true; }
function shoot(e, type, dir, v, g = 0) { G.shots.push({ type, x: e.x + dir[0] * e.K.r, y: center(e), z: e.z + dir[2] * e.K.r, vx: dir[0] * v, vy: dir[1] * v, vz: dir[2] * v, g, t: 0, dmg: type === 'gas' ? e.K.dmg : 10 }); }
function toMe(e, dy = 0) { const d = [P.x - e.x, P.y + 1.1 + dy - center(e), P.z - e.z], l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l, l]; }
const sees = (e, d) => rayWorld(W, [e.x, center(e), e.z], d, d[3]) > d[3] - .6;
function stepEnemy(e, dt) {
  const K = e.K, D = toMe(e), dist = Math.hypot(P.x - e.x, P.z - e.z), boss = e.k === 'rei'; e.sz = Math.min(1, e.sz + dt * 2.4); e.fl = Math.max(0, e.fl - dt); e.slow = Math.max(0, e.slow - dt); e.casca = Math.max(0, (e.casca || 0) - dt); if (e.sz < .9) return; e.at -= dt; const q = e.slow > 0 ? .45 : 1; e.yaw = wrapA(e.yaw + wrapA(Math.atan2(P.x - e.x, P.z - e.z) - e.yaw) * (1 - Math.exp(-dt * 7)));
  if (K.fly) { const a = G.t * 1.3 + e.seed, dive = e.at < 0 && e.at > -1.1, ty = dive ? P.y + .1 : P.y + e.alt + Math.sin(G.t * 3 + e.seed) * .5, s = dive ? 11 : dist > 9 ? K.v : 1.5; e.x += (D[0] * s + Math.cos(a) * 2.6) * dt * q; e.z += (D[2] * s + Math.sin(a) * 2.6) * dt * q; e.y += clamp(ty - e.y, -7 * dt, 5 * dt); if (pushOut(W, e, .5, 1.6)) e.y += 13 * dt; if (e.at < -1.1) e.at = rand(2, 3.6); if (dist < 1.3 && Math.abs(center(e) - P.y - 1) < 1.5 && !(e.bt > G.t)) { e.bt = G.t + 1; hurtMe(K.dmg, e.x, e.z); e.at = rand(1.5, 2.5); } return; }
  if (e.air) { e.vy -= 24 * dt; e.x += e.vx * dt; e.z += e.vz * dt; const y0 = e.y; e.y += e.vy * dt; const g = groundAt(W, e.x, e.z, Math.max(y0, e.y)); if (e.y <= g && e.vy < 0) { e.y = g; e.air = false; e.vx = e.vz = 0; if (e.slam) slam(e); } pushOut(W, e, Math.min(1, K.r), 2 * K.s); return; }
  let mx = 0, mz = 0; const reach = K.r + 1.15, los = (e.lt = (e.lt || 0) - dt) < 0 ? (e.lt = .25 + Math.random() * .15, e.los = sees(e, D)) : e.los;
  if (boss) { bossBrain(e, dt, D, dist, los); if (e.air) return; }
  const hold = K.far && dist < K.far && los; if (hold) { const s = Math.sin(G.t * .7 + e.seed) > 0 ? 1 : -1; mx = -D[2] * s * .6; mz = D[0] * s * .6; if (dist < 7) mx -= D[0], mz -= D[2]; } else if (dist > reach * .8) { const f = dist < 5 && los && Math.abs(P.y - e.y) < 1 ? null : flowDir(W, e.x, e.z); if (f) [mx, mz] = f; else { const l = dist || 1; mx = (P.x - e.x) / l; mz = (P.z - e.z) / l; } }
  const run = e.k === 'geng' && dist < 9 ? 1.2 : boss ? 1 + e.fase * .18 : 1, v = K.v * q * run * (boss && e.carga > 0 ? .15 : 1), a = 1 - Math.exp(-dt * 8); e.vx += (mx * v - e.vx) * a; e.vz += (mz * v - e.vz) * a; e.x += e.vx * dt; e.z += e.vz * dt; e.hop += dt * (5 + v * 1.1) * (Math.abs(mx) + Math.abs(mz) > .1 ? 1 : .35); const r = boss ? 1.1 : .55, hit = pushOut(W, e, r, 1.8 * K.s); const mv = Math.hypot(e.x - (e.ox ?? 1e3), e.z - (e.oz ?? 1e3)); e.ox = e.x; e.oz = e.z; e.preso = (mx || mz) && !hold && dist > reach + .5 && mv < v * dt * .3 ? (e.preso || 0) + dt : Math.max(0, (e.preso || 0) - dt); if (!boss && e.preso > .6) { const a = Math.atan2(mx, mz) + rand(-1.2, 1.2); e.preso = 0; e.air = true; e.vy = 9; e.vx = Math.sin(a) * 5; e.vz = Math.cos(a) * 5; }
  const g = groundAt(W, e.x, e.z, e.y); if (g < e.y - .7) { e.air = true; e.vy = 0; } else e.y += clamp(g - e.y, -10 * dt, 7 * dt);
  if (dist < reach && Math.abs(P.y - e.y) < 1.7 * K.s + .4 && e.at < 0 && !boss) { e.at = e.k === 'tart' ? 1.5 : 1; e.bite = .3; hurtMe(K.dmg, e.x, e.z); } e.bite = Math.max(0, (e.bite || 0) - dt);
  if (K.far && e.at < 0 && dist < 32 && los) { e.at = rand(1.9, 3.1); SFX.cospe(); shoot(e, 'gas', D, 11.5); }
}
function bossBrain(e, dt, D, dist, los) {
  if (e.carga > 0) { e.carga -= dt; if (e.carga <= 0) { const T = .95; e.vx = clamp((P.x - e.x) / T, -24, 24); e.vz = clamp((P.z - e.z) / T, -24, 24); e.vy = 24 * T / 2 + (P.y - e.y) / T; e.air = true; e.slam = 1; SFX.pulo(); } return; }
  if (e.rajada > 0) { e.rt -= dt; if (e.rt <= 0) { e.rt = .17; e.rajada--; const a = Math.atan2(D[0], D[2]) + rand(-.13, .13), l = Math.hypot(D[0], D[2]); shoot(e, 'bala', [Math.sin(a) * l, D[1] + .03, Math.cos(a) * l], 17); SFX.cospe(); } }
  if (dist < e.K.r + 1.3 && Math.abs(P.y - e.y) < 4 && !(e.bt > G.t)) { e.bt = G.t + 1.1; hurtMe(e.K.dmg * .7, e.x, e.z); }
  if (e.at > 0) return; const f = e.fase, r = Math.random(); e.at = [3, 2.5, 1.9][f] * [1.25, 1, .85][G.diff];
  if (e.preso > .8 || dist > 20 && r < .5 || r < .32) { e.carga = .55; SFX.laugh(); } else if (r < .72 && los) { const n = 3 + f * 2, a0 = Math.atan2(D[0], D[2]), l = Math.hypot(D[0], D[2]); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .16; shoot(e, 'bala', [Math.sin(a) * l, D[1] + .05, Math.cos(a) * l], 16); } SFX.cospe(); } else if (los) { e.rajada = 6 + f * 3; e.rt = 0; } else e.carga = .55;
}
function slam(e) { e.slam = 0; SFX.soco(); G.shake = .5; G.fx.push({ onda: 1, t: 0, d: .75, x: e.x, y: e.y + .15, z: e.z, r: 10, c: [1, .45, .25] }); burst(e.x, e.y + .3, e.z, 34, { sp: 16, vy: 3, g: 14, c: [.7, .55, .4], s: .5, l: .8 }); }
function step(dt) {
  if (G.state !== 'play') return; G.t += dt; if (G.over) { G.over += dt; G.boss = null; if (G.fim) { const k = 1 - Math.exp(-dt * 4), f = G.fim, dx = f.x - P.x, dz = f.z - P.z; P.yaw = wrapA(P.yaw + wrapA(Math.atan2(dx, dz) - P.yaw) * k); P.pit += (Math.atan2(f.y + 1.4 - P.y - EYE, Math.max(3, Math.hypot(dx, dz))) - P.pit) * k; } if (G.over > 4.2) return results(true); }
  stepPlayer(dt); if (G.state !== 'play') return; G.flowT -= dt; if (G.flowT <= 0) { G.flowT = .35; const g = groundAt(W, P.x, P.z, P.y); flood(W, P.x, P.z); }
  if (!G.over) { if (!G.en.length && !G.queue.length) { G.rest -= dt; if (G.rest <= 0) { G.rest = 4; nextWave(); } } if (G.queue.length) { G.spawnT -= dt; if (G.spawnT <= 0 && G.en.length < DIF[G.diff].cap) { spawn(G.queue.pop()); G.spawnT = rand(.35, .9); } } }
  for (const e of G.en) if (!e.dead) stepEnemy(e, dt); for (let i = 0; i < G.en.length; i++) for (let j = i + 1; j < G.en.length; j++) { const a = G.en[i], b = G.en[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, r = (a.K.r + b.K.r) * .85; if (d < r && Math.abs(a.y - b.y) < 2) { const o = (r - d) / 2, wa = a.k === 'rei' ? .1 : 1, wb = b.k === 'rei' ? .1 : 1; a.x -= dx / d * o * wa; a.z -= dz / d * o * wa; b.x += dx / d * o * wb; b.z += dz / d * o * wb; } }
  G.en = G.en.filter(e => !e.dead);
  G.shots = G.shots.filter(s => { s.t += dt; s.vy -= s.g * dt; const l = Math.hypot(s.vx, s.vy, s.vz), d = [s.vx / l, s.vy / l, s.vz / l], m = rayWorld(W, [s.x, s.y, s.z], d, l * dt + .3); s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const gas = s.type === 'gas'; if (gas ? Math.random() < .6 : Math.random() < .3) puff(s.x, s.y, s.z, { c: gas ? [.62, .4, .85] : [1, .5, .75], s: gas ? .4 : .15, l: .5, sp: 1, vy: .2, a: .5, gr: .4 }); const n = Math.hypot(s.x - P.x, clamp(s.y - P.y - 1, -.6, .6) - (s.y - P.y - 1), s.z - P.z); if (n < (gas ? .95 : .85)) { hurtMe(s.dmg, s.x - s.vx, s.z - s.vz); burst(s.x, s.y, s.z, 10, { sp: 5, c: gas ? [.62, .4, .85] : [1, .5, .75], s: .25, l: .4 }); return false; } if (m < l * dt + .29 || s.t > 6) { burst(s.x, s.y, s.z, 8, { sp: 5, c: gas ? [.62, .4, .85] : [1, .5, .75], s: .25, l: .4 }); return false; } return true; });
  G.bombs = G.bombs.filter(b => { b.t += dt; b.r += dt * 9; b.vy -= 20 * dt; const l = Math.hypot(b.vx, b.vy, b.vz) || 1, d = [b.vx / l, b.vy / l, b.vz / l], m = rayWorld(W, [b.x, b.y, b.z], d, l * dt + .2); if (b.t > 1.7 || G.en.some(e => !e.dead && Math.hypot(e.x - b.x, center(e) - b.y, e.z - b.z) < e.K.r + .35)) { boom(b); return false; } if (m < l * dt + .19) { const y1 = groundAt(W, b.x, b.z, b.y + .1, 0); if (b.vy < 0 && b.y - y1 < Math.abs(b.vy) * dt + .35) { b.y = y1 + .2; b.vy *= -.45; b.vx *= .7; b.vz *= .7; } else { b.vx *= -.5; b.vz *= -.5; } if (l > 4) SFX.quica(); } else { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } puff(b.x, b.y, b.z, { c: [.5, .92, 1], s: .12, l: .3, sp: 1 }); return true; });
  G.fx = G.fx.filter(f => { f.t += dt; if (f.onda && !f.ok) { const r = f.r * f.t / f.d, d = Math.hypot(P.x - f.x, P.z - f.z); if (Math.abs(d - r) < 1.1 && P.y - f.y < .75) { f.ok = 1; hurtMe(18, f.x, f.z); P.vy = 7; P.air = true; } } return f.t < f.d; });
  G.comboT -= dt; for (const a of W.anim) if (Math.random() < dt * 22) puff(a.x + rand(-.4, .4), a.y + rand(-.5, .5), a.z + rand(-.4, .4), { c: Math.random() < .5 ? [1, .55, .1] : [1, .85, .3], s: .3, gr: -.3, vy: 2.5, sp: .8, l: .8 }); stepParts(dt);
}

// ---------- Desenho ----------
function drawEnemy(e, t) {
  const K = e.K, s = K.s * e.sz, boss = e.k === 'rei', h = e.air ? 0 : Math.abs(Math.sin(e.hop)), sq = boss && e.carga > 0 ? .8 : 1 - h * .06 + (e.air ? .05 : 0), y = e.y - .38 * K.s + (K.fly ? 0 : h * .28 * K.s), o = { fl: e.fl > 0 ? .4 : 0, tint: e.casca > 0 ? [1.7, 1.4, .6] : e.slow > 0 ? [1.15, 1.3, 1.5] : boss && e.fase === 2 ? [1.4, .75, .75] : null }, lean = (e.bite > 0 ? .45 : 0) + (e.vx || e.vz ? .08 : 0);
  const M = M4.trs(e.x, y, e.z, e.yaw, lean, Math.sin(e.hop) * .09, s * (2 - sq), s * sq, s * (2 - sq)); draw(K.fly ? X.doce : boss ? KING.m2 : GERMS[K.g].m2, M, o);
  if (K.fly) for (const q of [-1, 1]) draw(X.asa, M4.mul(M, M4.trs(q * .35, 1.6, -.25, q > 0 ? 0 : PI, 0, Math.sin(t * 38) * .6 * 1)), { a: .7 }); draw(X.shadow, M4.trs(e.x, groundAt(W, e.x, e.z, e.y + .3) + .05, e.z, 0, 0, 0, K.r * .95), { a: .28 });
}
function drawScene(t) {
  for (const e of G.en) drawEnemy(e, t);
  for (const i of G.items || []) if (i.off <= 0) draw(X[i.k], M4.trs(i.x, i.y + .25 + Math.sin(t * 2.5 + i.x) * .12, i.z, t * 1.4)), draw(X.ring, M4.trs(i.x, i.y + .07, i.z, 0, 0, 0, .85), { a: .5, tint: i.k === 'kit' ? [.2, 1, .7] : i.k === 'flu' ? [.3, .8, 1] : [1, .8, .1] }); for (const d of G.drops) if (d.t > 3 || Math.sin(t * 18) > 0) draw(X[d.k], M4.trs(d.x, d.y + .2, d.z, t * 2, 0, 0, .8));
  for (const s of G.shots) s.type === 'gas' ? draw(X.ball, M4.trs(s.x, s.y, s.z, 0, 0, 0, .42 + Math.sin(t * 20) * .05), { tint: [.6, .35, .85], a: .85 }) : draw(X.bala, M4.trs(s.x, s.y, s.z, t * 9, t * 7, 0, 1)); for (const b of G.bombs) draw(X.garrafa, M4.trs(b.x, b.y, b.z, b.r, b.r * .7));
  for (const f of G.fx) { const u = f.t / f.d; if (f.beam) { const d = [f.b[0] - f.a[0], f.b[1] - f.a[1], f.b[2] - f.a[2]], l = Math.hypot(...d), w = .11 * (1 - u); draw(X.unit, M4.trs(...f.a, Math.atan2(d[0], d[2]), -Math.asin(d[1] / l), 0, w, w, l), { tint: [.35, .75, 1.6], a: .95 * (1 - u), fl: .1 }); } else for (let i = 0; i < (f.onda ? 3 : 1); i++) draw(X.ring, M4.trs(f.x, f.y + i * .25, f.z, 0, 0, 0, Math.max(.1, f.r * u - i * .5)), { tint: f.c, a: 1 - u * .8 }); }
  if (G.fim && G.over > 0) { const f = G.fim, u = G.over; if (f.last) { const s = Math.min(1.8, u * 1.6); draw(CHARS[1].m2, M4.trs(f.x, f.y + Math.abs(Math.sin(u * 5)) * .7, f.z, Math.atan2(P.x - f.x, P.z - f.z) + Math.sin(u * 3) * .2, 0, 0, s)); if (Math.random() < .5) puff(f.x + rand(-2, 2), f.y + rand(0, 4), f.z + rand(-2, 2), { c: [1, .95, .5], s: .14, l: .8, vy: 1 }); } else { const y = f.y + u * u * 5; draw(KING.m2, M4.trs(f.x + u * 4, y, f.z - u * 4, u * 11, 0, u * 2, Math.max(.1, 1.5 - u * .33))); puff(f.x + u * 4, y + 1, f.z - u * 4, { c: [.9, .95, 1], s: .4, l: .7 }); } }
}
function drawGun(t) {
  const g = GUNS[P.w], v = Math.hypot(P.vx, P.vz), b = P.air ? 0 : Math.min(1, v / 8), port = innerWidth / innerHeight < 1, bx = Math.sin(P.bob * .5) * .012 * b, by = -Math.abs(Math.cos(P.bob * .5)) * .014 * b, dn = (1 - P.sw) * .3 + (P.land || 0) * .25, zap = P.w === 1 && G.firing && P.am[1] > 0 ? 1 : 0, r = P.rec;
  const V = M4.mul(M4.trs(P.x, P.y + EYE, P.z, P.yaw, -P.pit), M4.trs((port ? -.12 : -.27) + bx, -.235 + by - dn + r * .012, .5 - r * .07 + zap * .05, .05, -r * (P.w === 0 ? .05 : .16) + dn, zap ? Math.sin(t * 90) * .006 : 0, [1, 1, .74, .9, .76][P.w])); R.vm.push({ mesh: X['g_' + g.id], m: V, a: 1, fl: 0 }); if (P.w === 1) R.vm.push({ mesh: X.g_bur, m: M4.mul(V, M4.trs(0, .035, .41, zap ? t * 60 : 0)), a: 1, fl: 0 });
  const L = [[0, .005, .53], [0, -.05, .41], [0, 0, .45], [0, -.005, .42], [0, 0, .38]][P.w]; P.gp = [0, 1, 2].map(i => V[i] * L[0] + V[4 + i] * L[1] + V[8 + i] * L[2] + V[12 + i] - [P.x, P.y + EYE, P.z][i]);
  if (P.rope) { const q = P.rope, a = [P.x + Math.cos(P.yaw) * .25, P.y + 1.3, P.z - Math.sin(P.yaw) * .25], e = q.e ? [q.e.x, center(q.e), q.e.z] : q.p, d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], l = Math.hypot(...d) || 1; draw(X.unit, M4.trs(...a, Math.atan2(d[0], d[2]), -Math.asin(d[1] / l), 0, .035, .035, l), { ns: 1 }); }
}
function camera(dt, t) {
  const C = G.cam; if (G.state === 'menu') { const a = t * .06 + .5, r = W.A * .62; C.e = [Math.sin(a) * r, 7.5, Math.cos(a) * r]; C.t = [0, 3, 0]; C.fov = 1; return; }
  const s = G.shake = Math.max(0, G.shake - dt), e = [P.x, P.y + EYE + (P.air ? 0 : Math.sin(P.bob) * .025) - (P.land || 0) * .7, P.z]; if (G.state === 'fim' || P.hp <= 0) e[1] = Math.max(P.y + .5, e[1] - (G.deadT = (G.deadT || 0) + dt) * 1.4); else G.deadT = 0; const k = s * .09, y = P.yaw + rand(-k, k), p = P.pit + rand(-k, k) + P.rec * .01; C.e = e; C.t = [e[0] + Math.sin(y) * Math.cos(p), e[1] + Math.sin(p), e[2] + Math.cos(y) * Math.cos(p)]; const w = innerWidth / innerHeight; C.fov = (w < 1 ? 1.35 : 1.12) + (P.rope && P.rope.p && !P.rope.miss ? .12 : 0) + (key.ShiftLeft && Math.hypot(P.vx, P.vz) > 9 ? .05 : 0);
}
let rt = 0, last = 0, slow = .016, calm = 0, falls = 0; const DT = 1 / 90; let acc = 0;
function render(dt) {
  if (G.state !== 'pause') rt += dt; if (G.state === 'play') { acc += dt; while (acc >= DT && G.state === 'play') { step(DT); acc -= DT; } } else if (G.state === 'fim' || G.state === 'result') stepParts(dt);
  camera(dt, rt); if (G.state !== 'menu') { if (P.hp > 0 && G.state !== 'result') drawGun(rt); drawScene(rt); hud(dt); } else menuShow(rt); renderFrame(G.cam, W.mesh, rt);
}
function frame(ms) { requestAnimationFrame(frame); const raw = (ms - last) / 1000; last = ms; if (raw < .1) { slow = lerp(slow, raw, .02); calm = slow < .0185 ? calm + raw : 0; if (slow > .027 && R.scale > .6) { R.scale -= .1; slow = .018; falls++; } else if (calm > 6 && R.scale < 1 && falls < 4) { R.scale = Math.min(1, R.scale + .1); calm = 0; } } render(clamp(raw, 0, .05)); }
function menuShow(t) { // vitrine: Mandiquinho encara o Rei Cárie na frente da câmera
  const C = G.cam, a = Math.atan2(C.t[0] - C.e[0], C.t[2] - C.e[2]), f = [Math.sin(a), Math.cos(a)], r = [-f[1], f[0]], port = innerWidth / innerHeight < 1, d = port ? 9 : 8, y = C.e[1] - 2.9 + (port ? 1 : 0), at_ = (x, z) => [C.e[0] + f[0] * z + r[0] * x, C.e[2] + f[1] * z + r[1] * x], p = at_(port ? -1.3 : -1.1, d), q = at_(port ? 1.7 : 2.3, d + 1.4);
  R.vm.push({ mesh: CHARS[0].m2, m: M4.trs(p[0], y + Math.sin(t * 2) * .06, p[1], a + PI + .45, 0, 0, 1), a: 1, fl: 0 }, { mesh: KING.m2, m: M4.trs(q[0], y - .2 + Math.abs(Math.sin(t * 2.6)) * .12, q[1], a + PI - .5, 0, 0, 1.35), a: 1, fl: 0 });
}

// ---------- Interface ----------
const fmt = t => (t / 60 | 0) + ':' + String(t % 60 | 0).padStart(2, '0'), num = n => n.toLocaleString('pt-BR');
let sayT = 0; function say(s, d = 1.5, c = '') { const e = $('#msg'); e.textContent = s; e.className = c; e.style.opacity = 1; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; sayT = d; }
function ui() { document.body.dataset.s = G.state; }
function slots() { $('#slots').innerHTML = GUNS.map((g, i) => P.has[i] ? `<button data-w="${i}" class="${i === P.w ? 'on' : ''}" aria-label="${g.n}"><kbd>${i + 1}</kbd>${g.ic}<i></i></button>` : '').join(''); document.querySelectorAll('#slots button').forEach(b => b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); swap(+b.dataset.w); }); $('#gN').textContent = GUNS[P.w].n; }
const set = (id, v) => { const e = $(id); if (e._v !== v) { e._v = v; e.innerHTML = v; } };
function hud(dt) {
  if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('#msg').style.opacity = 0; } const g = GUNS[P.w]; $('#hp i').style.width = P.hp + '%'; $('#hp').classList.toggle('low', P.hp < 30); set('#hpN', String(Math.ceil(P.hp))); $('#fl i').style.width = P.fl + '%'; $('#fl').style.opacity = P.fl > 0 ? 1 : .35; set('#am', g.max ? `${P.am[P.w]}<small>/${g.max}</small>` : '∞'); $('#am').className = g.max && P.am[P.w] < g.max * .2 ? 'low' : ''; document.querySelectorAll('#slots button').forEach(b => { const w = +b.dataset.w; b.lastChild.style.width = GUNS[w].max ? P.am[w] / GUNS[w].max * 100 + '%' : '100%'; });
  const left = G.en.length + G.queue.length; set('#wv', G.over > 0 ? 'Unidade limpa!' : G.wave < 0 ? 'Prepare-se' : G.wave === 3 ? 'Chefão' : left ? `Onda ${G.wave + 1}/3 • faltam <b>${left}</b>` : 'Respire! Próxima onda chegando'); set('#sc', num(G.score)); $('#boss').style.display = G.boss ? 'block' : 'none'; if (G.boss) $('#boss i').style.width = Math.max(0, G.boss.hp / G.boss.max * 100) + '%';
  G.mark = Math.max(0, (G.mark || 0) - dt); $('#mark').style.opacity = G.mark > 0 ? 1 : 0; $('#mark').className = G.markC ? 'crit' : ''; G.dano = Math.max(0, G.dano - dt); $('#dano').style.opacity = Math.max(G.dano * 1.4, P.hp < 30 && P.hp > 0 ? .3 + Math.sin(rt * 6) * .12 : 0); G.dirT = Math.max(0, (G.dirT || 0) - dt); if (!G.dirT) $('#dir').style.opacity = 0; $('#fio').classList.toggle('ok', P.fio <= 0 && !P.rope); $('#tF').classList.toggle('off', P.fio > 0);
  const c = $('#radar'), x = c.getContext('2d'), r = 70, k = r / 34; x.clearRect(0, 0, 140, 140); x.fillStyle = 'rgba(20,26,58,.7)'; x.beginPath(); x.arc(70, 70, 68, 0, 7); x.fill(); const dot = (a, b, col, s) => { let dx = a - P.x, dz = b - P.z, u = (-dx * Math.cos(P.yaw) + dz * Math.sin(P.yaw)) * k, w = -(dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) * k; const l = Math.hypot(u, w); if (l > 62) u *= 62 / l, w *= 62 / l; x.fillStyle = col; x.beginPath(); x.arc(70 + u, 70 + w, s, 0, 7); x.fill(); }; for (const i of G.items) if (!(i.off > 0)) dot(i.x, i.z, i.k === 'kit' ? '#38e0a0' : i.k === 'flu' ? '#6fd9ff' : '#f5c814', 3.5); for (const e of G.en) dot(e.x, e.z, e.k === 'rei' ? '#ffb020' : '#ff5d7a', e.k === 'rei' ? 8 : 4.5); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(70, 61); x.lineTo(76, 77); x.lineTo(70, 73); x.lineTo(64, 77); x.fill();
}
function buildMenu() {
  $('#levels').innerHTML = LEVELS.map((l, i) => { const b = store.get('best_' + l.id + G.diff); return `<button class="card" data-i="${i}" aria-pressed="${i === G.li}"><b>${l.name}</b><small>${l.sub}</small><small class="rec">${b ? '★'.repeat(b.s) + '☆'.repeat(3 - b.s) + ' ' + num(b.p) + ' pontos' : 'Ainda contaminada'}</small></button>`; }).join(''); document.querySelectorAll('#levels button').forEach(b => b.onclick = () => { audioInit(); SFX.ui(); G.li = +b.dataset.i; world(); buildMenu(); });
  $('#diffs').innerHTML = ['Fácil', 'Normal', 'Difícil'].map((d, i) => `<button data-i="${i}" aria-pressed="${i === G.diff}">${d}</button>`).join(''); document.querySelectorAll('#diffs button').forEach(b => b.onclick = () => { audioInit(); SFX.ui(); G.diff = +b.dataset.i; store.set('dif', G.diff); buildMenu(); });
}
function lock() { if (G.touch || !cv.requestPointerLock) return; try { const p = cv.requestPointerLock(); p?.catch?.(() => { }); } catch { } }
function unlock() { try { document.exitPointerLock?.(); } catch { } }
function play(li) { audioInit(); document.activeElement?.blur(); startLevel(li); lock(); }
function pause() { if (G.state !== 'play' || G.over) return; for (const k in key) key[k] = 0; Object.assign(touch, { x: 0, y: 0, fire: 0, jump: 0 }); G.state = 'pause'; drill(false); ui(); unlock(); }
function resume() { if (G.state !== 'pause') return; audioInit(); document.activeElement?.blur(); G.state = 'play'; ui(); lock(); }
function results(win) {
  drill(false); G.state = 'result'; G.en = []; const ac = G.tiros ? Math.min(1, G.acertos / G.tiros) : 0, st = win ? 1 + (P.hp >= 50) + (G.t < 300 + G.li * 30) : 0; if (win) { G.score += Math.round(P.hp * 10 + ac * 1000 + Math.max(0, 420 - G.t) * 5); const id = 'best_' + LEVELS[G.li].id + G.diff, b = store.get(id); if (!G.bot && (!b || G.score > b.p)) store.set(id, { p: G.score, s: Math.max(st, b?.s || 0) }); } const fim = win && G.li === LEVELS.length - 1;
  $('#rT').textContent = win ? (fim ? 'O sorriso venceu!' : LEVELS[G.li].name + ' está limpa!') : 'A cárie avançou…'; $('#rS').textContent = win ? (fim ? 'O Rei Cárie virou um dente limpo e prometeu usar fio dental.' : `O Rei Cárie fugiu para ${LEVELS[G.li + 1].name === 'Sertão' ? 'o Sertão' : LEVELS[G.li + 1].name}. Vá atrás dele!`) : `Você chegou até ${G.wave === 3 ? 'o chefão' : 'a onda ' + (Math.max(0, G.wave) + 1)}. Tente de novo!`;
  $('#rE').innerHTML = win ? [0, 1, 2].map(i => `<span class="${i < st ? 'on' : ''}">★</span>`).join('') : ''; $('#rL').innerHTML = [['Pontos', num(G.score)], ['Bactérias limpas', G.kills], ['Pontaria', Math.round(ac * 100) + '%'], ['Tempo', fmt(G.t)]].map(a => `<li><span>${a[0]}</span><b>${a[1]}</b></li>`).join(''); $('#rD').innerHTML = '<b>Dica:</b> ' + TIPS[Math.random() * TIPS.length | 0]; $('#rNext').textContent = win ? (fim ? 'Jogar de novo' : 'Próxima: ' + LEVELS[G.li + 1].name) : 'Tentar de novo'; $('#rNext').onclick = () => { SFX.ui(); play(win && !fim ? G.li + 1 : G.li); }; ui(); unlock(); $('#result .dlg').scrollTop = 0;
}
function toMenu() { G.state = 'menu'; G.boss = null; G.en = []; parts.length = 0; drill(false); buildMenu(); ui(); unlock(); }
function initUI() {
  G.diff = store.get('dif') ?? 1; OPT.sens = store.get('sens') ?? 5; for (const [id, k] of [['#vM', 'vm'], ['#vS', 'vs']]) { A[k] = store.get(k) ?? A[k]; $(id).value = A[k] * 100; $(id).oninput = e => { A[k] = e.target.value / 100; store.set(k, A[k]); volumes(); }; } $('#vL').value = OPT.sens * 10; $('#vL').oninput = e => { OPT.sens = e.target.value / 10; store.set('sens', OPT.sens); }; buildMenu();
  $('#gunHelp').innerHTML = GUNS.map(g => `<li>${g.ic}<span><b>${g.n}</b> ${g.d}</span></li>`).join(''); $('#go').onclick = () => { SFX.ui(); play(G.li); }; $('#help').onclick = () => $('#helpBox').showModal(); $('#hClose').onclick = () => $('#helpBox').close(); $('#opt').onclick = $('#pOpt').onclick = () => $('#optBox').showModal(); $('#oClose').onclick = () => $('#optBox').close(); $('#sMute').onclick = mute; $('#resume').onclick = resume; $('#restart').onclick = () => play(G.li); $('#quit').onclick = $('#rMenu').onclick = toMenu; $('#pz').onclick = pause;
  document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === cv; if (!on && G.locked && G.state === 'play') pause(); G.locked = on; });
  addEventListener('mousemove', e => { if (G.state !== 'play' || G.touch) return; if (Math.abs(e.movementX) > 260 || Math.abs(e.movementY) > 260) return; look(e.movementX, e.movementY, .00045 * OPT.sens); }); addEventListener('mousedown', e => { if (G.state !== 'play' || G.touch || e.target.closest('button')) return; if (!G.locked) lock(); if (e.button === 0) key.fire = 1; if (e.button === 2) floss(); }); addEventListener('mouseup', e => { if (e.button === 0) key.fire = 0; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (G.state === 'play') cycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  addEventListener('pointerdown', audioInit, true);
  addEventListener('keydown', e => { audioInit(); if (G.state === 'play' && /Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; key[e.code] = 1; if (e.code === 'KeyM') mute(); if (G.state === 'pause' && e.code === 'KeyP') return resume(); if (G.state !== 'play') return; const n = /^Digit([1-5])$/.exec(e.code); if (n) swap(n[1] - 1); if (e.code === 'KeyE') floss(); if (e.code === 'KeyQ') cycle(1); if (e.code === 'KeyP' || e.code === 'Escape') pause(); }); addEventListener('keyup', e => key[e.code] = 0); addEventListener('blur', () => { for (const k in key) key[k] = 0; if (G.state === 'play' && !G.bot) pause(); });
  // toque: metade esquerda anda, metade direita mira
  if (matchMedia('(pointer:coarse)').matches) setTouch(); addEventListener('touchstart', setTouch, { once: true, passive: true }); const T = $('#touch'), F = {}; let mv = null; const knob = $('#knob');
  T.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); T.setPointerCapture(e.pointerId); if (e.clientX < innerWidth * .42 && mv === null) { mv = e.pointerId; F[e.pointerId] = { x: e.clientX, y: e.clientY, m: 1 }; knob.style.cssText = `opacity:1;left:${e.clientX}px;top:${e.clientY}px`; } else F[e.pointerId] = { x: e.clientX, y: e.clientY }; });
  const move = e => { const f = F[e.pointerId]; if (!f) return; if (f.m) { let x = (e.clientX - f.x) / 52, y = (e.clientY - f.y) / 52; const l = Math.hypot(x, y); if (l > 1) x /= l, y /= l; touch.x = x; touch.y = -y; knob.firstChild.style.transform = `translate(${x * 36}px,${y * 36}px)`; } else { look(e.clientX - f.x, e.clientY - f.y, .0011 * OPT.sens); f.x = e.clientX; f.y = e.clientY; } }, up = e => { const f = F[e.pointerId]; if (!f) return; delete F[e.pointerId]; if (f.m) { mv = null; touch.x = touch.y = 0; knob.style.opacity = 0; knob.firstChild.style.transform = ''; } if (f.b) f.b(); };
  T.addEventListener('pointermove', move); T.addEventListener('pointerup', up); T.addEventListener('pointercancel', up); const tb = (id, dn, upf) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); F[e.pointerId] = { x: e.clientX, y: e.clientY, b: upf }; dn(); }); b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }; tb('#tA', () => touch.fire = 1, () => touch.fire = 0); tb('#tJ', () => touch.jump = 1, () => touch.jump = 0); tb('#tF', floss); tb('#tW', () => cycle(1));
}
function setTouch() { G.touch = true; document.body.classList.add('touch'); }
function mute() { A.on = !A.on; volumes(); $('#sMute').textContent = A.on ? 'Desligar todo o som' : 'Ligar o som'; }
if (gl) { initGL(); initMeshes(); world(); initUI(); ui(); requestAnimationFrame(t => { last = t; frame(t); }); }
