// ===== Áudio: tudo sintetizado com Web Audio (música, motor e efeitos) =====
const A = { on: true, ctx: null, vm: .7, vs: .8 };
function audioInit() {
  if (A.ctx) { if (A.ctx.state !== 'running') A.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = A.ctx = new C();
  const G_ = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
  A.comp = c.createDynamicsCompressor(); A.comp.threshold.value = -14; A.comp.ratio.value = 5; A.comp.release.value = .18; A.master = G_(A.on ? 1 : 0, c.destination); A.comp.connect(A.master);
  A.out = G_(0, A.comp); A.mus = G_(0, A.comp); A.veh = G_(1, A.out); // veh: sons contínuos dos karts
  // eco leve para a melodia
  const dl = c.createDelay(1), fb = G_(.3, dl); dl.delayTime.value = .24; dl.connect(fb); dl.connect(A.mus); A.echo = G_(.28, dl);
  const nb = A.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  drillInit();
  volumes(); A.next = c.currentTime + .08; A.st = 0; setInterval(musicTick, 40);
}
function volumes() { if (!A.ctx) return; const t = A.ctx.currentTime; A.master.gain.setTargetAtTime(A.on ? 1 : 0, t, .02); A.mus.gain.setTargetAtTime(A.vm * .95, t, .02); A.out.gain.setTargetAtTime(A.vs * .95, t, .02); }
function loopNoise(type, fr, q) { const c = A.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.nb; s.loop = true; f.type = type; f.frequency.value = fr; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(A.veh); s.start(0, Math.random()); return { g, f }; }
// ---- blocos de efeito ----
function tone(f, d, { t = 0, type = 'square', v = .2, to, out, a = .004 } = {}) { if (!A.ctx) return; const c = A.ctx, o = c.createOscillator(), g = c.createGain(), s = out ? t : c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(g).connect(out || A.out); o.start(s); o.stop(s + d + .02); return g; }
function noise(d, v = .2, fr = 1500, t = 0, out, { to, q = 1, type = 'bandpass', a = .003 } = {}) { if (!A.ctx) return; const c = A.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), w = out ? t : c.currentTime + t; s.buffer = A.nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(fr, w); if (to) f.frequency.exponentialRampToValueAtTime(to, w + d); g.gain.setValueAtTime(.0001, w); g.gain.linearRampToValueAtTime(v, w + a); g.gain.exponentialRampToValueAtTime(.0008, w + d); s.connect(f).connect(g).connect(out || A.out); s.start(w, Math.random()); s.stop(w + d + .02); }
const arp = (n, gap, d, o) => n.forEach((f, i) => tone(f, d, { ...o, t: i * gap }));
function drillInit() { // motorzinho: zumbido agudo contínuo, só abre enquanto dispara
  const c = A.ctx, g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = 0; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.2; A.dr = { g, o: [['sawtooth', 620, .3], ['square', 1245, .12]].map(([t, h, v]) => { const o = c.createOscillator(), q = c.createGain(); o.type = t; o.frequency.value = h; q.gain.value = v; o.connect(q).connect(f); o.start(); return o; }) }; f.connect(g).connect(A.veh);
}
function drill(on, bite) { if (!A.ctx) return; const t = A.ctx.currentTime; A.dr.g.gain.setTargetAtTime(on ? .34 : 0, t, .04); A.dr.o[0].frequency.setTargetAtTime(bite ? 430 : 640, t, .05); A.dr.o[1].frequency.setTargetAtTime(bite ? 870 : 1290, t, .05); }
const SFX = {
  ui: () => { tone(660, .07, { v: .16, type: 'triangle' }); tone(990, .09, { t: .05, v: .16, type: 'triangle' }); },
  jato: () => { noise(.09, .42, 3800, 0, 0, { to: 1500, q: .8 }); tone(900, .05, { to: 300, type: 'sine', v: .16 }); },
  pasta: () => { noise(.22, .9, 900, 0, 0, { to: 220, q: .6 }); tone(190, .2, { to: 60, type: 'triangle', v: .6 }); tone(520, .1, { t: .03, to: 160, type: 'sine', v: .3 }); },
  foto: () => { tone(1760, .28, { to: 880, type: 'sawtooth', v: .16 }); tone(2640, .22, { to: 1320, type: 'sine', v: .22 }); noise(.12, .3, 6000); },
  bomba: () => { tone(240, .18, { to: 90, type: 'square', v: .28 }); noise(.1, .5, 700); },
  quica: () => tone(700, .05, { to: 400, type: 'triangle', v: .16 }),
  boom: () => { noise(.7, 1.1, 700, 0, 0, { to: 110, q: .5 }); tone(130, .5, { to: 34, type: 'sine', v: .9 }); for (let i = 0; i < 7; i++) tone(400 + Math.random() * 800, .09, { t: .08 + i * .05, to: 1600, type: 'sine', v: .14 }); },
  seco: () => tone(190, .05, { v: .12 }),
  hit: () => tone(1250, .035, { v: .1, type: 'triangle' }), crit: () => { tone(1700, .05, { v: .16, type: 'triangle' }); tone(2300, .07, { t: .03, v: .13, type: 'triangle' }); },
  limpo: () => { for (let i = 0; i < 4; i++) tone(480 + i * 210, .08, { t: i * .035, to: 900 + i * 260, type: 'sine', v: .2 }); noise(.16, .3, 2600, 0, 0, { to: 700 }); },
  ai: () => { noise(.16, .6, 500, 0, 0, { q: .6 }); tone(210, .22, { to: 80, type: 'sawtooth', v: .3 }); },
  escudo: () => tone(1500, .12, { to: 800, type: 'triangle', v: .22 }),
  pulo: () => tone(230, .13, { to: 460, type: 'sine', v: .2 }), cai: () => { tone(110, .12, { to: 45, type: 'sine', v: .4 }); noise(.08, .22, 350); }, passo: () => noise(.045, .11, 420),
  pega: () => { tone(988, .08, { v: .16 }); tone(1319, .22, { t: .07, v: .16 }); }, troca: () => { noise(.05, .25, 2500); tone(500, .05, { t: .04, v: .1, type: 'triangle' }); },
  arma: () => arp([523, 659, 784, 1047, 1319], .07, .22, { v: .18 }), fio: () => { tone(300, .3, { to: 1900, type: 'sawtooth', v: .12 }); noise(.25, .25, 4500); },
  onda: () => { arp([392, 392, 587], .16, .3, { v: .2, type: 'sawtooth' }); tone(98, .8, { type: 'triangle', v: .4 }); },
  cospe: () => { tone(300, .2, { to: 130, type: 'sawtooth', v: .13 }); noise(.15, .25, 800); },
  chefe: () => { arp([98, 92, 87, 82], .28, .5, { type: 'sawtooth', v: .3 }); noise(1.4, .4, 200, 0, 0, { q: .5 }); setTimeout(() => SFX.laugh(), 900); },
  laugh: () => { for (let i = 0; i < 5; i++) { const f = 165 - i * 12; tone(f, .13, { t: i * .16, to: f * .78, type: 'sawtooth', v: .28, a: .02 }); tone(f * 4.1, .1, { t: i * .16, to: f * 3.2, type: 'triangle', v: .12, a: .02 }); noise(.05, .16, 1100, i * .16); } },
  soco: () => { tone(90, .55, { to: 28, type: 'sine', v: 1 }); noise(.45, .9, 260, 0, 0, { to: 80, q: .5 }); },
  win: () => { arp([523, 523, 523, 659, 784, 659, 784, 1047], .13, .34, { v: .22 }); arp([262, 330, 392, 523], .26, .5, { v: .2, type: 'triangle' }); noise(2.6, .25, 1000, .2, 0, { q: .5, a: .3 }); },
  lose: () => { arp([440, 415, 392, 330], .28, .5, { type: 'sawtooth', v: .16 }); setTimeout(() => SFX.laugh(), 1100); }
};

// ---- música: 8 compassos por pista; graus em semitons, '.' = pausa ----
const L_ = s => s.split('|').map(b => b.trim().split(/\s+/).map(x => x === '.' ? null : +x)), SONGS = {
  menu: { bpm: 96, key: -3, st: 'soft', ch: [[0, 1], [8, 0], [3, 0], [10, 0], [0, 1], [8, 0], [5, 1], [7, 0]], l: L_('12 . . 15 . 14 12 7 | 8 . . 12 . . . . | 10 . . 15 . 17 15 14 | 14 . . 10 . . . . | 12 . . 19 . 17 15 14 | 15 . . 12 . . . . | 17 . 15 . 14 . 12 . | 11 . 14 . 19 . . .') },
  campinas: { bpm: 146, key: -3, st: 'rock', ch: [[0, 1], [0, 1], [8, 0], [10, 0], [0, 1], [3, 0], [5, 1], [7, 0]], l: L_('12 . 12 15 . 12 19 . | 17 15 12 . 10 12 . . | 20 . 19 15 . 12 15 . | 17 . 14 10 . 14 17 . | 24 . 22 19 . 15 12 . | 15 . 19 22 . 19 15 . | 17 20 . 17 15 . 12 . | 14 . 11 14 19 . . .') },
  araras: { bpm: 138, key: 0, st: 'dance', ch: [[0, 1], [10, 0], [8, 0], [7, 0], [0, 1], [10, 0], [5, 1], [7, 0]], l: L_('7 . 12 . 15 . 14 12 | 14 . 10 . 17 . . . | 15 . 12 . 20 . 19 15 | 14 . 11 . 7 . . . | 19 . 15 . 24 . 22 19 | 17 . 14 . 22 . 20 17 | 20 . 17 . 15 14 12 . | 11 14 17 . 19 . . .') },
  limeira: { bpm: 152, key: 2, st: 'rock', ch: [[0, 1], [5, 1], [10, 0], [3, 0], [8, 0], [5, 1], [7, 0], [0, 1]], l: L_('19 . 15 12 . 15 19 . | 20 . 17 12 . 17 20 . | 22 . 17 14 . 17 22 . | 19 . 15 10 . 15 . . | 24 . 20 15 . 20 24 . | 20 19 17 . 15 14 12 . | 14 . 17 . 19 . 23 . | 24 . 19 . 12 . . .') },
  sertao: { bpm: 126, key: 2, st: 'forro', ch: [[0, 1], [0, 1], [5, 0], [0, 1], [10, 0], [5, 0], [7, 1], [0, 1]], l: L_('12 . 15 17 19 . 17 15 | 21 . 19 17 19 . . . | 21 . 17 21 24 . 21 17 | 19 17 15 14 12 . . . | 22 . 17 22 26 . 22 17 | 21 . 17 21 24 21 17 . | 19 22 19 . 17 15 14 10 | 12 . 7 10 12 . . .') },
  chefe: { bpm: 158, key: -5, st: 'rock', ch: [[0, 1], [1, 0], [0, 1], [6, 0], [0, 1], [8, 0], [1, 0], [7, 0]], l: L_('12 12 . 12 . 13 12 . | 13 . 17 13 . 20 . . | 12 12 . 15 . 18 19 . | 18 . 22 18 . 13 . . | 24 . 23 24 . 19 15 . | 20 . 24 20 . 15 12 . | 13 17 20 25 . 20 17 13 | 19 . 14 11 7 . . .') }
};

function musicTick() {
  if (!A.ctx) return; const c = A.ctx, now = c.currentTime; if (G.state === 'pause' || !A.on || c.state !== 'running') { A.next = Math.max(A.next, now + .06); return; }
  const id = G.state === 'menu' || G.state === 'result' ? 'menu' : G.boss ? 'chefe' : LEVELS[G.li].id; if (A.song !== id) { A.song = id; A.st = 0; A.next = Math.max(now + .06, A.next); } if (A.next < now - .3) A.next = now + .06;
  const S = SONGS[id], last = !!(G.boss && G.boss.fase > 1), d = 60 / (S.bpm * (last ? 1.16 : 1)) / 4, K = S.key + (last ? 1 : 0), hz = n => 261.63 * 2 ** ((n + K) / 12), O = A.mus;
  while (A.next < now + .16) {
    const s = A.st % 16, bar = (A.st >> 4) % 8, sec = (A.st >> 7) % 3, t = A.next, soft = S.st === 'soft', [r, mi] = S.ch[bar], tri = [r, r + (mi ? 3 : 4), r + 7], low = n => hz(n > 6 ? n - 36 : n - 24);
    const kick = () => tone(150, .16, { t, to: 42, type: 'sine', v: .85, out: O }), snare = (v = .5) => { noise(.15, v, 1900, t, O, { q: .6 }); tone(210, .09, { t, to: 130, type: 'triangle', v: v * .6, out: O }); }, hat = (v, l = .035) => noise(l, v, 8500, t, O, { type: 'highpass', q: .5 }), bass = (n, l) => { tone(low(n), l, { t, type: 'triangle', v: .62, out: O }); tone(low(n), l * .8, { t, type: 'sawtooth', v: .13, out: O }); }, stab = (l, v) => tri.forEach(n => tone(hz(n), l, { t, type: 'sawtooth', v, out: O, a: .008 }));
    if (S.st === 'rock') { if (s === 0 || s === 8 || s === 10) kick(); if (s === 4 || s === 12) snare(); if (bar === 7 && s > 11) snare(.35); if (s % 2 === 0) hat(s % 4 === 2 ? .24 : .13); if (s % 2 === 0) bass(s === 14 ? r + 7 : s % 8 === 6 ? r + 12 : r, d * 1.8); if (s % 4 === 2) stab(d * 1.3, .055); }
    else if (S.st === 'baiao') { if (s === 0 || s === 6 || s === 8) kick(); if (s === 4 || s === 12) snare(.28); if (s === 3 || s === 11) snare(.4); hat(s % 4 === 2 ? .34 : .11, s % 4 === 2 ? .12 : .03); if ([0, 6, 8, 14].includes(s)) bass(s === 6 || s === 14 ? r + 7 : r, d * 2.4); if ([2, 5, 10, 13].includes(s)) stab(d * 1.6, .06); }
    else if (S.st === 'forro') { if ([0, 3, 8, 11].includes(s)) kick(); if (s === 6 || s === 14) { noise(.05, .5, 2600, t, O, { q: .8 }); tone(330, .06, { t, to: 220, type: 'triangle', v: .3, out: O }); } tone(5200, s % 4 === 2 ? .2 : .035, { t, type: 'triangle', v: s % 4 === 2 ? .1 : .05, out: O }); hat(s % 4 === 2 ? .2 : .08, s % 4 === 2 ? .1 : .025); if ([0, 3, 8, 11].includes(s)) bass(s === 3 || s === 11 ? r + 7 : r, d * 2.2); if ([2, 6, 10, 13].includes(s)) stab(d * 1.5, .06); }
    else if (S.st === 'dance') { if (s % 4 === 0) kick(); if (s % 8 === 4) snare(.42); if (s % 4 === 2) hat(.32, .09); else hat(.09); if (s % 4 !== 0) bass(s % 4 === 3 ? r + 12 : r, d * .95); if ([0, 3, 6, 11].includes(s)) stab(d * 1.2, .05); }
    else { if (s === 0 || s === 10) kick(); if (s === 8) snare(.2); if (s % 4 === 2) hat(.12); if (s % 8 === 0) bass(r, d * 6); if (s === 0) tri.forEach(n => tone(hz(n), d * 15, { t, type: 'triangle', v: .09, out: O, a: .12 })); }
    if (soft || sec === 1) tone(hz([...tri, tri[1] + 12][(s * 3) % 4] + 12), d * 1.1, { t, type: 'triangle', v: soft ? .07 : .1, out: O });
    if (s % 2 === 0) { const L = S.l[bar], n = L[s / 2]; if (n !== null && !(sec === 1 && bar % 2 && !soft)) { let h = 1; while (s / 2 + h < 8 && L[s / 2 + h] === null && h < 3) h++; const D = d * 2 * h * .95, f = hz(n); for (const X_ of [O, A.echo]) tone(f, D, { t, type: soft ? 'triangle' : 'square', v: soft ? .24 : .15, out: X_, a: .01 }); tone(f * 1.006, D, { t, type: 'sawtooth', v: soft ? .04 : .085, out: O, a: .01 }); if (sec === 2) tone(f / 2, D, { t, type: 'square', v: .07, out: O }); } }
    A.next += d; A.st++;
  }
}
document.addEventListener('visibilitychange', () => { if (A.ctx) document.hidden ? A.ctx.suspend() : A.ctx.resume(); });
