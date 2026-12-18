/* =====================================================================
   SISTEMA DE COMBATE · Arena del todo (v2: estilo Spider-Man)
   - Sentido del todo: antes de cada ataque aparecen señales (líneas alrededor de la cabeza del monje, marca sobre el enemigo
     y un anillo en el piso que se cierra). Amarillo = contraatacable · rojo = solo esquivar · morado = proyectil (esquivar o devolver).
   - Combate fluido: el monje vuela de un enemigo a otro; con combo alto llega más lejos y golpea más rápido.
   - Lanzador y combo aéreo: Espacio en medio del combo lanza al enemigo, lo sigues en el aire y lo azotas contra el piso.
   - Foco (3 cargas): se llena peleando bien y se gasta en remates (distintos según la situación) o en sanar.
   Usa el mismo monje, sus animaciones, la energía del todo y las mascotas del parque.
   ===================================================================== */
const angD = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const nowS = () => performance.now() / 1000;
const AC = { x: ARENA_C.x, z: ARENA_C.z, r: 8.4 };
const ARENA = { on: false, wave: 0, between: 0, startT: 0, outT: 0, best: 0, score: 0, waves: 6, told: {} };
try { const s = JSON.parse(localStorage.getItem('pk-arena2') || '{}'); ARENA.best = s.best || 0; ARENA.bestScore = s.score || 0; } catch (e) {}
const FLOW = { n: 0, t: 0, max: 2.2, best: 0, shown: -1, i: 0 };
const FOC = { v: 0, max: 300, shown: -1 };                                   // foco: 3 cargas de 100
const PHP = { v: 100, max: 100, shown: -1 };
const SLOWM = { t: 0, s: 1, k: 1 };
const CINE = { t: 0 };                                                       // cámara de remate
const COMBAT = { inp: null, ctrCd: 0, hurtT: 0, lastT: null, ctrList: null, juggle: null, lastHit: -9, dodgeCtr: null, instinctCd: 0, ghostT: 0 };
const CIN = {};
function slowmo(dur, s) { if (SLOWM.t <= 0) SLOWM.s = s; else SLOWM.s = Math.min(SLOWM.s, s); SLOWM.t = Math.max(SLOWM.t, dur); }
function slowStep(dt) { if (SLOWM.t > 0) { SLOWM.t -= dt; if (SLOWM.t <= 0) SLOWM.s = 1; } SLOWM.k += ((SLOWM.t > 0 ? SLOWM.s : 1) - SLOWM.k) * (1 - Math.exp(-dt * 12)); CINE.t -= dt; }
const phDmg = () => (HPH[Math.max(0, PH.i)] || { dmg: 1 }).dmg;
function focAdd(n) { const p0 = Math.floor(FOC.v / 100); FOC.v = clamp(FOC.v + n, 0, FOC.max); if (Math.floor(FOC.v / 100) > p0) { csfx('counter', 0.22); if (!ARENA.told.foc) { ARENA.told.foc = 1; tip(isTouch ? 'Foco cargado: botón Remate o Sanar' : 'Foco cargado: G remate · U sanar', 3.4); } } }

/* ---------- arena: piso con mandala, pilares (sirven para parkour) y columna de luz ---------- */
(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d');
  g.translate(512, 512); g.fillStyle = 'rgba(64,46,70,.55)'; g.beginPath(); g.arc(0, 0, 510, 0, 6.283); g.fill();
  for (let r = 60; r < 500; r += 54) { g.strokeStyle = 'rgba(255,238,220,.12)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.stroke(); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.strokeStyle = 'rgba(255,238,220,.08)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * 110, Math.sin(a) * 110); g.lineTo(Math.cos(a) * 500, Math.sin(a) * 500); g.stroke(); }
  g.strokeStyle = 'rgba(179,136,235,.45)'; g.lineWidth = 5;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.ellipse(Math.cos(a) * 70, Math.sin(a) * 70, 76, 30, a, 0, 6.283); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 150, 0, 6.283); g.stroke();
  g.strokeStyle = 'rgba(255,179,92,.6)'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 496, 0, 6.283); g.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.CircleGeometry(AC.r + 0.6, 64), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(AC.x, 0.012, AC.z); m.receiveShadow = true; scene.add(m);
})();
const ARENA_PAD = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.25, 48), new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
ARENA_PAD.rotation.x = -Math.PI / 2; ARENA_PAD.position.set(AC.x, 0.03, AC.z); scene.add(ARENA_PAD);
const ARENA_BEAM = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a4c, transparent: true, opacity: 0.22, depthWrite: false }));
ARENA_BEAM.position.set(AC.x, 30, AC.z); scene.add(ARENA_BEAM);
const ARENA_CAPS = ARENA_PILLARS.map(([x, z, h]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xff9a4c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); s.position.set(x, h + 0.35, z); s.scale.set(0.9, 1.1, 1); scene.add(s); return s; });

/* ---------- sonidos del combate ---------- */
function csfx(kind, vol) {
  if (!SFX.on || !SFX.ctx || !SFX.noise || SFX.ctx.state !== 'running') return;
  try {
    const c = SFX.ctx, t0 = c.currentTime + 0.005, v = vol === undefined ? 0.5 : vol, out = c.createGain(); out.connect(c.destination);
    const env = (g, a, p, e) => { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(p, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + e); };
    const noise = (f, q, type, a, e, p) => { const s = c.createBufferSource(); s.buffer = SFX.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); env(g, a, p * v, e); s.connect(fl); fl.connect(g); g.connect(out); s.start(t0); s.stop(t0 + e + 0.05); };
    const tone = (type, f0, f1, a, e, p) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + e); const g = c.createGain(); env(g, a, p * v, e); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + e + 0.05); };
    if (kind === 'hit') { noise(900, 0.8, 'lowpass', 0.003, 0.14, 0.9); tone('sine', 160, 60, 0.003, 0.16, 0.8); }
    else if (kind === 'heavy') { noise(600, 0.7, 'lowpass', 0.003, 0.3, 1); tone('sine', 120, 38, 0.003, 0.35, 1); noise(3000, 1, 'bandpass', 0.002, 0.08, 0.4); }
    else if (kind === 'whoosh') noise(1400, 1.2, 'bandpass', 0.04, 0.2, 0.35);
    else if (kind === 'counter') { tone('triangle', 1320, 1250, 0.003, 0.5, 0.35); tone('sine', 2640, 2600, 0.003, 0.35, 0.15); noise(2500, 2, 'bandpass', 0.002, 0.06, 0.5); }
    else if (kind === 'perfect') { tone('triangle', 1760, 1700, 0.003, 0.7, 0.35); tone('sine', 880, 870, 0.003, 0.7, 0.25); noise(5000, 2, 'bandpass', 0.002, 0.05, 0.4); }
    else if (kind === 'hurt') { tone('sawtooth', 220, 90, 0.005, 0.22, 0.25); noise(500, 0.7, 'lowpass', 0.003, 0.2, 0.6); }
    else if (kind === 'sense') { tone('sine', 1100, 1500, 0.004, 0.12, 0.18); tone('sine', 1650, 2200, 0.004, 0.1, 0.08); }
    else if (kind === 'red') { tone('sawtooth', 300, 280, 0.005, 0.25, 0.15); tone('sawtooth', 450, 420, 0.005, 0.25, 0.1); }
    else if (kind === 'bolt') { tone('sine', 520, 980, 0.01, 0.3, 0.2); noise(3000, 3, 'bandpass', 0.01, 0.3, 0.15); }
    else if (kind === 'gong') { tone('sine', 196, 190, 0.01, 2.2, 0.5); tone('sine', 392 * 1.01, 380, 0.01, 1.6, 0.18); }
    else if (kind === 'power') { tone('sine', 220, 660, 0.05, 0.6, 0.35); noise(800, 0.6, 'lowpass', 0.05, 0.6, 0.5); }
    else if (kind === 'block') { tone('square', 260, 240, 0.002, 0.08, 0.2); noise(1200, 1.5, 'bandpass', 0.002, 0.08, 0.4); }
    else if (kind === 'slam') { noise(400, 0.6, 'lowpass', 0.003, 0.5, 1.2); tone('sine', 90, 30, 0.003, 0.5, 1); }
  } catch (e) {}
}

/* ---------- capa 2D: líneas de velocidad, estallidos de tinta y el sentido del todo ---------- */
const FXC = $('#fx2'), FXG = FXC.getContext('2d');
const CFX = { speed: 0, cx: 0.5, cy: 0.5, hx: 0.5, hy: 0.4, bursts: [], flash: 0, col: '255,255,255', sense: [] };
const SENSE_COL = { y: '255,210,63', r: '255,75,62', p: '190,140,255' };
function impact2D(p3, big) { const v = p3.clone().project(camera); if (v.z > 1) return; CFX.bursts.push({ x: (v.x + 1) / 2, y: (1 - v.y) / 2, t: 0, big: !!big, rot: Math.random() * 6 }); if (CFX.bursts.length > 6) CFX.bursts.shift(); }
function fxResize() { const w = innerWidth, h = innerHeight, k = Math.min(1, 900 / Math.max(w, h)) * Math.min(devicePixelRatio, 1.5); FXC.width = Math.round(w * k); FXC.height = Math.round(h * k); }
addEventListener('resize', fxResize); fxResize();
function drawCFX(dt, now) {
  const W = FXC.width, H = FXC.height;
  if (CFX.flash < 0.01 && CFX.speed < 0.03 && !CFX.bursts.length && !CFX.sense.length) { if (CFX.dirty) { FXG.clearRect(0, 0, W, H); CFX.dirty = false; } return; }
  CFX.dirty = true; FXG.clearRect(0, 0, W, H);
  if (CFX.flash > 0.01) { FXG.fillStyle = 'rgba(' + CFX.col + ',' + (CFX.flash * 0.35).toFixed(3) + ')'; FXG.fillRect(0, 0, W, H); CFX.flash *= Math.exp(-dt * 10); }
  if (CFX.speed > 0.03) {
    const cx = CFX.cx * W, cy = CFX.cy * H, D = Math.hypot(W, H) * 0.62, n = Math.round(46 * CFX.speed);
    FXG.strokeStyle = 'rgba(255,246,234,' + (0.55 * CFX.speed).toFixed(3) + ')'; FXG.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r0 = D * (0.5 + Math.random() * 0.28), r1 = r0 + D * (0.12 + Math.random() * 0.28); FXG.lineWidth = (1 + Math.random() * 2.2) * (W / 900 + 0.5); FXG.beginPath(); FXG.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); FXG.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); FXG.stroke(); }
    CFX.speed *= Math.exp(-dt * 5);
  }
  // sentido del todo: rayos en zigzag que salen de la cabeza del monje hacia quien va a atacar
  const hx = CFX.hx * W, hy = CFX.hy * H, sc = W / 900 + 0.5;
  for (const S of CFX.sense) {
    const col = SENSE_COL[S.c], k = S.k, a0 = S.ang;
    FXG.strokeStyle = 'rgba(' + col + ',' + (0.35 + 0.6 * k).toFixed(3) + ')'; FXG.lineWidth = (2 + 2.5 * k) * sc; FXG.lineJoin = 'miter';
    for (const off of [-0.32, 0, 0.32]) {
      const a = a0 + off, r0 = 26 * sc, r1 = (52 + 46 * k) * sc, nx = Math.cos(a), ny = Math.sin(a), px = -ny, py = nx;
      FXG.beginPath(); FXG.moveTo(hx + nx * r0, hy + ny * r0);
      for (let i = 1; i <= 4; i++) { const r = r0 + (r1 - r0) * i / 4, z = (i % 2 ? 1 : -1) * 6 * sc * (i < 4 ? 1 : 0); FXG.lineTo(hx + nx * r + px * z, hy + ny * r + py * z); }
      FXG.stroke();
    }
    if (S.perfect) { FXG.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * Math.sin(now * 40)).toFixed(3) + ')'; FXG.lineWidth = 3 * sc; FXG.beginPath(); FXG.arc(hx, hy, 22 * sc, 0, 6.283); FXG.stroke(); }
  }
  for (const B of CFX.bursts) {
    B.t += dt; const u = B.t / (B.big ? 0.28 : 0.18); if (u >= 1) continue;
    const x = B.x * W, y = B.y * H, R = (B.big ? 120 : 70) * (W / 1000 + 0.5) * (0.5 + u), k = B.big ? 14 : 9;
    FXG.save(); FXG.translate(x, y); FXG.rotate(B.rot); FXG.globalAlpha = 1 - u; FXG.fillStyle = '#fff4e6'; FXG.beginPath();
    for (let i = 0; i < k * 2; i++) { const a = i / (k * 2) * 6.283, r = i % 2 ? R * 0.28 : R * (0.7 + 0.3 * Math.sin(i * 7.1)); FXG.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    FXG.closePath(); FXG.fill(); FXG.strokeStyle = '#1a1828'; FXG.lineWidth = 3; FXG.stroke();
    if (B.big) { FXG.fillStyle = '#ffb35c'; FXG.beginPath(); FXG.arc(0, 0, R * 0.18, 0, 6.283); FXG.fill(); }
    FXG.restore();
  }
  CFX.bursts = CFX.bursts.filter(B => B.t < 0.3);
}

/* ---------- enemigos ---------- */
// bandido: rápido, a veces encadena dos golpes (señal amarilla: contra o esquiva)
// bruto: golpes rojos que solo se esquivan; se aturde saltando sobre él
// tirador: dispara proyectiles del vacío desde lejos (señal morada: esquiva o contraataca para devolverlo)
// escudero: bloquea de frente; salta sobre él, usa la onda o el empuje para abrir su guardia
const ENEMIES = [];
const ETYPES = {
  bandido: { name: 'Bandido', hp: 40, speed: 3.8, dmg: 10, tele: 0.72, reach: 1.55, sc: 1, w: 1, sig: 'y', cloth: 0x3a3f4d, scarf: 0x9a2f2f, launch: true },
  bruto: { name: 'Bruto', hp: 110, speed: 2.6, dmg: 22, tele: 1.0, reach: 2.0, sc: 1.28, w: 1.25, red: true, sig: 'r', cloth: 0x4d3a3a, scarf: 0x6b1d1d },
  tirador: { name: 'Tirador', hp: 30, speed: 3.4, dmg: 12, tele: 1.05, reach: 9, sc: 0.95, w: 0.95, ranged: true, sig: 'p', cloth: 0x2d3b4a, scarf: 0x7c5cff, launch: true },
  escudero: { name: 'Escudero', hp: 55, speed: 3.0, dmg: 12, tele: 0.8, reach: 1.6, sc: 1.05, w: 1.08, shield: true, sig: 'y', cloth: 0x40463a, scarf: 0xc9a227, launch: true },
};
const EK = ['y', 'rx', 'rz', 'tx', 'ty', 'tz', 'hx', 'hy', 'Lsx', 'Lsz', 'Lex', 'Rsx', 'Rsz', 'Rex', 'Lhx', 'Lkx', 'Rhx', 'Rkx'];
function EPose(o) { const p = {}; for (const k of EK) p[k] = 0; p.Lsz = p.Rsz = 0.1; p.Lex = p.Rex = -0.15; return Object.assign(p, o || {}); }
const EPS = {
  guard: EPose({ y: -0.04, tx: 0.1, Lsx: -0.7, Lsz: 0.2, Lex: -1.9, Rsx: -0.4, Rsz: 0.25, Rex: -2.0, Lhx: -0.2, Lkx: 0.3, Rhx: 0.15, Rkx: 0.3 }),
  sguard: EPose({ y: -0.06, tx: 0.15, Lsx: -1.25, Lsz: -0.15, Lex: -1.2, Rsx: -0.4, Rsz: 0.25, Rex: -1.9, Lhx: -0.25, Lkx: 0.35, Rhx: 0.2, Rkx: 0.35 }),
  tele: EPose({ ty: -0.55, tx: -0.05, Rsx: 0.7, Rsz: 0.4, Rex: -1.7, Lsx: -0.9, Lex: -1.6, Lhx: -0.4, Lkx: 0.4, Rhx: 0.3, Rkx: 0.3 }),
  strike: EPose({ ty: 0.55, tx: 0.25, y: -0.08, Rsx: -1.65, Rsz: 0.05, Rex: -0.05, Lsx: -0.3, Lex: -1.8, Lhx: -0.5, Lkx: 0.45, Rhx: 0.45, Rkx: 0.2 }),
  htele: EPose({ tx: -0.25, hx: -0.3, Lsx: -2.9, Rsx: -2.9, Lsz: 0.25, Rsz: 0.25, Lex: -0.7, Rex: -0.7, Lhx: -0.15, Lkx: 0.2, Rhx: 0.1, Rkx: 0.2 }),
  hstrike: EPose({ tx: 0.65, y: -0.25, hx: 0.3, Lsx: -0.9, Rsx: -0.9, Lsz: 0.15, Rsz: 0.15, Lex: -0.2, Rex: -0.2, Lhx: -0.7, Lkx: 1.1, Rhx: 0.4, Rkx: 0.8 }),
  aim: EPose({ ty: 0.35, tx: -0.05, Rsx: -1.55, Rsz: 0.1, Rex: -0.05, Lsx: -0.6, Lex: -1.7, Lhx: -0.35, Lkx: 0.35, Rhx: 0.25, Rkx: 0.3 }),
  fire: EPose({ ty: 0.15, tx: -0.2, hx: -0.15, Rsx: -1.9, Rsz: 0.1, Rex: -0.3, Lsx: -0.5, Lex: -1.6, Lhx: -0.2, Lkx: 0.3, Rhx: 0.35, Rkx: 0.2 }),
  stag: EPose({ tx: -0.4, hx: -0.5, Lsx: -0.3, Lsz: 0.7, Rsx: -0.2, Rsz: 0.8, Lex: -0.5, Rex: -0.6, Lhx: -0.3, Lkx: 0.4, Rhx: 0.3, Rkx: 0.4 }),
  air: EPose({ tx: -0.5, hx: -0.4, Lsz: 1.1, Rsz: 1.0, Lsx: -0.8, Rsx: -0.6, Lex: -0.6, Rex: -0.5, Lhx: -0.9, Lkx: 1.2, Rhx: -0.4, Rkx: 1.6 }),
  down: EPose({ y: -0.68, rx: -1.45, Lsz: 1.2, Rsz: 1.2, Lsx: -0.3, Rsx: -0.3, Lex: -0.3, Rex: -0.4, Lhx: -0.3, Lkx: 0.6, Rhx: 0.1, Rkx: 0.3, hx: 0.25 }),
  blind: EPose({ tx: -0.2, hx: -0.3, Lsx: -2.4, Rsx: -2.2, Lsz: 0.3, Rsz: 0.3, Lex: -1.6, Rex: -1.4, Lhx: -0.2, Lkx: 0.3, Rhx: 0.2, Rkx: 0.3 }),
  dazed: EPose({ tx: 0.15, hx: 0.35, y: -0.08, Lsx: 0.2, Rsx: 0.2, Lsz: 0.3, Rsz: 0.3, Lex: -0.3, Rex: -0.3, Lhx: -0.1, Lkx: 0.35, Rhx: 0.1, Rkx: 0.35 }),
};
const EPW = EPose();
const RING_GEO = new THREE.RingGeometry(0.86, 1, 40);
const SIG_HEX = { y: 0xffd23f, r: 0xff4b3e, p: 0xbe8cff };
function makeEnemy(type, x, z) {
  const T = ETYPES[type];
  const mC = new THREE.MeshStandardMaterial({ color: T.cloth, roughness: 0.85 }), mC2 = new THREE.MeshStandardMaterial({ color: T.scarf, roughness: 0.8 });
  const mS = new THREE.MeshStandardMaterial({ color: 0x9a7356, roughness: 0.6 }), mM = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.5 });
  const g = new THREE.Group(); scene.add(g); const inner = grp(g, 0, 0, 0); inner.scale.setScalar(T.sc);
  const root = grp(inner, 0, 0.9, 0);
  ell(0.15 * T.w, 0.11, 0.12, mC, 0, 0, 0, root, 14);
  const torso = grp(root, 0, 0.06, 0);
  ell(0.145 * T.w, 0.2, 0.11, mC, 0, 0.18, 0, torso, 14);
  ell(0.19 * T.w, 0.12, 0.13, mC, 0, 0.36, 0, torso, 14);
  const band = part(new THREE.TorusGeometry(0.14 * T.w, 0.025, 8, 22), mC2, 0, 0.04, 0, torso); band.rotation.x = Math.PI / 2;
  if (type === 'bruto') { const mP = new THREE.MeshStandardMaterial({ color: 0x5b5560, metalness: 0.4, roughness: 0.5 }); for (const sd of [1, -1]) ell(0.1, 0.065, 0.1, mP, 0.22 * T.w * sd, 0.44, 0, torso, 12); }
  const head = grp(torso, 0, 0.48, 0);
  part(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 12), mS, 0, -0.01, 0, head);
  ell(0.105, 0.125, 0.115, mS, 0, 0.12, 0, head, 14);
  ell(0.112, 0.036, 0.12, mM, 0, 0.14, 0.004, head, 14);
  ell(0.112, 0.065, 0.115, mC2, 0, 0.21, -0.01, head, 14);
  const mEye = new THREE.MeshBasicMaterial({ color: type === 'bruto' ? 0xff8a6a : type === 'tirador' ? 0xd7b8ff : 0xffe2a8 });
  for (const sd of [1, -1]) ell(0.015, 0.009, 0.006, mEye, 0.04 * sd, 0.14, 0.12, head, 8);
  const A = [1, -1].map(sd => { const sh = grp(torso, 0.2 * T.w * sd, 0.4, 0); sh.rotation.order = 'ZXY'; ell(0.065, 0.07, 0.065, mC, 0, -0.01, 0, sh, 12); limb(0.052, 0.044, 0.28, mC, sh, -0.02); const el = grp(sh, 0, -0.31, 0); limb(0.044, 0.036, 0.25, mS, el, 0); ell(0.045, 0.05, 0.042, mS, 0, -0.29, 0, el, 10); return { sh, el }; });
  let shield = null, orb = null;
  if (T.shield) { shield = part(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x8a7a52, metalness: 0.5, roughness: 0.45 }), 0, -0.16, 0.12, A[0].el); shield.rotation.x = Math.PI / 2; part(new THREE.TorusGeometry(0.32, 0.025, 6, 22), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.7, roughness: 0.3 }), 0, -0.16, 0.15, A[0].el); }
  if (T.ranged) { orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xbe8cff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); orb.scale.setScalar(0.35); orb.position.set(0, -0.33, 0.02); A[1].el.add(orb); }
  const Lg = [1, -1].map(sd => { const hp = grp(root, 0.095 * sd, -0.04, 0); limb(0.085, 0.07, L1, mC, hp, 0); const kn = grp(hp, 0, -L1, 0); limb(0.065, 0.05, L2 - 0.03, mC, kn, 0); ell(0.05, 0.035, 0.1, mM, 0, -L2 + 0.02, 0.04, kn, 10); return { hp, kn }; });
  const tring = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ color: SIG_HEX[T.sig], transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); tring.rotation.x = -Math.PI / 2; tring.visible = false; scene.add(tring);
  const el = document.createElement('div'); el.className = 'emk'; el.innerHTML = '<div class="ic"></div><div class="eb"><i></i></div>'; document.body.appendChild(el);
  const hp = T.hp * (1 + 0.1 * Math.max(0, ARENA.wave - 3));
  const E = { type, T, g, root, torso, head, A, Lg, shield, orb, tring, mats: [mC, mC2, mS], el, ic: el.querySelector('.ic'), barI: el.querySelector('.eb i'), sc: T.sc,
    pos: new V3(x, 0, z), vel: new V3(), vy: 0, face: Math.atan2(AC.x - x, AC.z - z), hp, max: hp, st: 'enter', t: 0, cd: 1 + Math.random() * 2, token: false, chain: 0,
    stunT: 0, downT: 0, blindT: 0, juggleT: 0, exposedT: 0, flash: 0, dmgT: 0, orbit: Math.random() < 0.5 ? 1 : -1, ring: (T.ranged ? 6 : 3.2) + Math.random() * 1.4, ph: Math.random() * 6, deadT: 0, hitDir: 0, alive: true, uid: Math.random(), q: EPose() };
  E.g.position.copy(E.pos); ENEMIES.push(E); return E;
}
function removeEnemy(E) { scene.remove(E.g); scene.remove(E.tring); E.el.remove(); releaseToken(E); const i = ENEMIES.indexOf(E); if (i >= 0) ENEMIES.splice(i, 1); }
function enemyPose(E, tgt, dt, k) {
  const q = E.q, f = 1 - Math.exp(-(k || 18) * dt);
  for (const key of EK) q[key] += (tgt[key] - q[key]) * f;
  E.root.position.y = 0.9 + q.y; E.root.rotation.set(q.rx, 0, q.rz);
  E.torso.rotation.set(q.tx, q.ty, q.tz); E.head.rotation.set(q.hx, q.hy - q.ty * 0.6, 0);
  E.A[0].sh.rotation.set(q.Lsx, 0, q.Lsz); E.A[0].el.rotation.x = q.Lex; E.A[1].sh.rotation.set(q.Rsx, 0, -q.Rsz); E.A[1].el.rotation.x = q.Rex;
  E.Lg[0].hp.rotation.set(q.Lhx, 0, 0.1); E.Lg[0].kn.rotation.x = q.Lkx; E.Lg[1].hp.rotation.set(q.Rhx, 0, -0.1); E.Lg[1].kn.rotation.x = q.Rkx;
}
let tokens = 0;
const maxTokens = () => Math.max(1, 2 + (ARENA.wave > 3 ? 1 : 0) + TUNE.agg);
function releaseToken(E) { if (E.token) { E.token = false; tokens = Math.max(0, tokens - 1); } }
function clampArena(p, r) { const dx = p.x - AC.x, dz = p.z - AC.z, d = Math.hypot(dx, dz), m = AC.r - (r || 0.4); if (d > m) { p.x = AC.x + dx / d * m; p.z = AC.z + dz / d * m; } }
function enemyChest(E) { return new V3(E.pos.x, E.pos.y + 1.3 * E.sc, E.pos.z); }
function tgtOf(E) { const d = Math.hypot(E.pos.x - pl.pos.x, E.pos.z - pl.pos.z); return { E, pos: E.pos, sc: E.sc, down: E.st === 'down', air: E.st === 'air', d, dx: d ? (E.pos.x - pl.pos.x) / d : 0, dz: d ? (E.pos.z - pl.pos.z) / d : 1 }; }
function shieldFront(E) { if (!E.T.shield || E.exposedT > 0 || E.st === 'down' || E.st === 'air' || E.st === 'stun') return false; return Math.abs(angD(E.face, Math.atan2(pl.pos.x - E.pos.x, pl.pos.z - E.pos.z))) < 1.2; }

/* ---------- proyectiles del tirador ---------- */
const BOLTS = [];
function fireBolt(E) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xbe8cff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 })); s.scale.setScalar(0.6); scene.add(s);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0xf2e6ff })); s.add(core);
  const p = new V3(E.pos.x + Math.sin(E.face) * 0.5 * E.sc, E.pos.y + 1.35 * E.sc, E.pos.z + Math.cos(E.face) * 0.5 * E.sc);
  const tx = pl.pos.x + pl.vel.x * 0.25, tz = pl.pos.z + pl.vel.z * 0.25, ty = pl.pos.y + 1.15, d = Math.hypot(tx - p.x, ty - p.y, tz - p.z) || 1, sp = 13;
  BOLTS.push({ s, pos: p, vel: new V3((tx - p.x) / d * sp, (ty - p.y) / d * sp, (tz - p.z) / d * sp), owner: E, life: 2.2, back: false, near: false });
  csfx('bolt', 0.5);
}
function boltsStep(dt) {
  for (let i = BOLTS.length - 1; i >= 0; i--) {
    const B = BOLTS[i]; B.life -= dt; B.pos.addScaledVector(B.vel, dt); B.s.position.copy(B.pos); B.s.material.rotation += dt * 6;
    if (Math.random() < dt * 30) spark(B.pos.x, B.pos.y, B.pos.z, 0xbe8cff, 0, 0, 0, 0.3, 0.08);
    let gone = B.life <= 0 || B.pos.y < 0.05;
    const cx = pl.pos.x, cy = pl.pos.y + 1.15, cz = pl.pos.z, d = Math.hypot(B.pos.x - cx, B.pos.y - cy, B.pos.z - cz);
    if (!B.back && d < 0.75 && PHP.v > 0) {
      if (monkInvuln()) { if (pl.state === 'dodge' && !B.near) { B.near = true; perfectDodge(B.owner); } }
      else { hurtMonk({ pos: B.owner ? B.owner.pos : B.pos, T: { red: false } }, 12); gone = true; }
    }
    if (B.back && B.owner && B.owner.alive && B.pos.distanceTo(enemyChest(B.owner)) < 0.8) {
      const O = B.owner, dx = O.pos.x - pl.pos.x, dz = O.pos.z - pl.pos.z, l = Math.hypot(dx, dz) || 1;
      damageEnemy(O, 22, { kb: 6, down: true }, dx / l, dz / l); dmgNum('¡Devuelto!', new V3(O.pos.x, 2.6, O.pos.z), true); flowAdd(1); focAdd(15); gone = true;
    }
    if (gone) { sparkBurst(B.pos.x, B.pos.y, B.pos.z, 0xbe8cff, 8); scene.remove(B.s); BOLTS.splice(i, 1); }
  }
}

/* ---------- objetivos ---------- */
function combatTargets() {
  const L = [{ dummy: true, pos: FOE.pos, sc: 1, down: FOE.down > 0 }];
  for (const E of ENEMIES) if (E.alive && E.st !== 'enter') L.push({ E, pos: E.pos, sc: E.sc, down: E.st === 'down', air: E.st === 'air' });
  if (self.HM_SOMB) for (const Sb of self.HM_SOMB()) L.push({ S: Sb, pos: Sb.pos, sc: 1, down: Sb.cs === 'broken' });   // las sombras también son objetivo
  return L;
}
function combatActive() { return ENEMIES.some(E => E.alive && Math.hypot(E.pos.x - pl.pos.x, E.pos.z - pl.pos.z) < 13) || !!(self.HM_SOMBF && self.HM_SOMBF()); }
function pickTarget(inp, maxD, noDown) {
  let dx, dz; const aimed = inp && Math.hypot(inp.x, inp.y) > 0.3;
  if (aimed) { const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw); dx = rx * inp.x + fx * inp.y; dz = rz * inp.x + fz * inp.y; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
  else { dx = Math.sin(pl.face); dz = Math.cos(pl.face); }
  let best = null, bs = 1e9;
  for (const T of combatTargets()) {
    if (noDown && T.down) continue;
    if (T.dummy && FOE.down > 0 && FOE.downT < 1.6) continue;
    const ex = T.pos.x - pl.pos.x, ez = T.pos.z - pl.pos.z, d = Math.hypot(ex, ez), dy = T.pos.y - pl.pos.y;
    if (d > maxD || Math.abs(dy) > (T.air ? 4 : 2.2)) continue;
    const dot = d < 0.01 ? 1 : (ex * dx + ez * dz) / d;
    if (aimed && dot < 0.25 && d > 1.6) continue;
    let sc = d * (aimed ? (1.7 - dot) * 1.4 : (1.4 - dot * 0.6));
    if (T.down) sc += T.S ? -1.6 : 2.2; if (T.E && T.E.st === 'tele') sc -= 0.6; if (T.E && T.E === COMBAT.lastT) sc -= 0.25;
    if (sc < bs) { bs = sc; best = T; best.d = d; best.dx = d ? ex / d : 0; best.dz = d ? ez / d : 1; }
  }
  return best;
}
const FLOW_CHAIN = ['jab', 'cross', 'hook', 'kick', 'jab', 'elbow', 'knee', 'palm', 'cross', 'teep', 'spin', 'jab', 'hook', 'upper', 'lowSweep', 'cross', 'kick', 'palm'];
const ANIM_OF = { counter: 'counter', onda: 'smash', empuje: 'thrust', slam: 'air', launch: 'upper' };
function startCombatAttack(defKey, T, extra) {
  const D = ATKDEF[defKey], kind = (extra && extra.anim) || ANIM_OF[defKey] || defKey;
  const speed = 1 + Math.min(TUNE.rhythmMax, FLOW.n * TUNE.rhythm);                       // con combo alto los golpes salen más rápido
  AN.atk = Object.assign({ n: 1, set: 'hand', kind, def: D, key: defKey, t: 0, hit: false, dur: D.dur / (defKey === 'fin' ? 1 : speed), hitAt: D.hitAt, tgt: T || null }, extra || {});
  AN.atkQ = null; AN.atkNext = null;
  if (T) { if (!(extra && extra.noFace)) { pl.face = Math.atan2(T.pos.x - pl.pos.x, T.pos.z - pl.pos.z); AN.atk.face = pl.face; } if (T.E) COMBAT.lastT = T.E; }
  if (T && T.d > 3) { CFX.speed = Math.min(1, 0.4 + T.d * 0.08); csfx('whoosh', 0.5); }
  const nm = (extra && extra.finName) || D.name;
  if (nm && (defKey !== 'kick' || (T && T.d > 3))) flash(nm, defKey === 'fin' ? 'var(--spirit-hi)' : undefined);
}
function combatLunge(dt) {                                // vuela hacia el objetivo para llegar justo al golpe (también en el aire)
  const K = AN.atk; if (!K || !K.tgt || K.hit || !K.def.reach || K.noFace) return;
  const T = K.tgt, hitT = K.dur * K.hitAt; if (K.t >= hitT) return;
  const dx = T.pos.x - pl.pos.x, dz = T.pos.z - pl.pos.z, d = Math.hypot(dx, dz), want = K.def.reach * 0.82 + 0.35 * ((T.sc || 1) - 1);
  const need = Math.max(0, d - want), sp = Math.min(TUNE.lungeSp, need / Math.max(0.03, hitT - K.t));
  if (T.E && T.E.st === 'air') pl.vel.y = clamp((T.E.pos.y - 0.35 - pl.pos.y) * 9, -8, 9);   // combo aéreo: sigue la altura del enemigo
  if (need < 0.05 && pl.ground) { pl.vel.x *= 0.5; pl.vel.z *= 0.5; return; }
  pl.vel.x = dx / (d || 1) * sp; pl.vel.z = dz / (d || 1) * sp; pl.face = Math.atan2(dx, dz); K.face = pl.face;
  if (sp > 9) CFX.speed = Math.max(CFX.speed, Math.min(1, sp / 22));
  if (sp > 14 && (COMBAT.ghostT -= dt) <= 0) { COMBAT.ghostT = 0.05; spawnGhost(); }              // estela al volar entre enemigos
  if (K.key === 'fly' || (K.key === 'fin' && K.anim === 'spin')) pl.vel.y = Math.max(pl.vel.y, K.key === 'fin' && K.t < hitT * 0.6 ? 4 : 0.5);
}

/* ---------- contacto: estela del golpe y choque en el punto exacto (puño, codo, rodilla o pie) ---------- */
const EFF = { jab: 'hL', hook: 'hL', cross: 'hR', upper: 'hR', counter: 'hR', thrust: 'hR', elbow: 'eR', palm: 'h2', smash: 'h2', air: 'h2', knee: 'kR', aKnee: 'kR', kick: 'fR', spin: 'fR', fly: 'fR', stomp: 'fR', teep: 'fR', lowSweep: 'fR', bkick: 'fR', aKick: 'fR', aFlip: 'fR' };
const _ew = new V3(), _ep = new V3();
function effPos(kind, out) {
  const e = EFF[kind] || 'hR', o = e === 'hL' ? armL.wr : e === 'hR' || e === 'h2' ? armR.wr : e === 'eR' ? armR.el : e === 'kR' ? legR.kn : legR.an;
  o.getWorldPosition(out); if (e === 'h2') { armL.wr.getWorldPosition(_ew); out.lerp(_ew, 0.5); }
  return out;
}
const RING_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 26, 0, 6.283); g.stroke(); return new THREE.CanvasTexture(c); })();
const TRAILS = [], SHOCKS = [];
for (let i = 0; i < 44; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xfff1d6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.visible = false; s.renderOrder = 5; scene.add(s); TRAILS.push({ s, life: 0, L: 0.16, sz: 0.2 }); }
for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: RING_TEX, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.visible = false; s.renderOrder = 6; scene.add(s); SHOCKS.push({ s, life: 0, big: false }); }
let trailI = 0, shockI = 0;
function trailAt(p, sz, col) { const T = TRAILS[trailI = (trailI + 1) % TRAILS.length]; T.s.position.copy(p); T.life = T.L; T.sz = sz; T.s.material.color.setHex(col || 0xfff1d6); T.s.visible = true; }
function shockAt(p, big) { const S = SHOCKS[shockI = (shockI + 1) % SHOCKS.length]; S.s.position.copy(p); S.life = 1; S.big = big; S.s.visible = true; }
function contactStep(dt) {
  const K = AN.atk;
  if (K && K.set === 'hand' && EFF[K.kind] && K.u !== undefined) {
    if (!K.ws && K.u > K.tw) { K.ws = true; csfx('whoosh', ATKDEF[K.key] && ATKDEF[K.key].kick ? 0.32 : 0.2); }
    if (K.u > K.tw * 0.85 && K.u < K.h + 0.1) {                                // estela: varios puntos entre el cuadro anterior y este
      model.updateMatrixWorld(true); effPos(K.kind, _ep); const kick = !!(ATK[K.kind] && ATK[K.kind].kick), sz = kick ? 0.32 : 0.22;
      if (K.prev) for (let i = 1; i <= 3; i++) { _ew.copy(K.prev).lerp(_ep, i / 3); trailAt(_ew, sz, K.key === 'fin' ? 0x9ffff2 : 0xfff1d6); }
      K.prev = (K.prev || new V3()).copy(_ep);
    }
  }
  for (const T of TRAILS) { if (T.life <= 0) continue; T.life -= dt; const k = Math.max(0, T.life / T.L); T.s.scale.setScalar(T.sz * (0.3 + 0.7 * k)); T.s.material.opacity = 0.75 * k; if (T.life <= 0) T.s.visible = false; }
  for (const S of SHOCKS) { if (S.life <= 0) continue; S.life -= dt / (S.big ? 0.22 : 0.16); const k = Math.max(0, S.life); S.s.scale.setScalar((S.big ? 1.9 : 1.1) * (1 - k * 0.85)); S.s.material.opacity = k * 0.95; if (S.life <= 0) S.s.visible = false; }
}

/* ---------- daño a los enemigos ---------- */
function enemyHit(E, K, dx, dz) {                        // devuelve 'hit', 'block' o null
  if (!E.alive) return null;
  const D = K.def, fin = K.key === 'fin';
  const brutoBlock = E.type === 'bruto' && !(E.stunT > 0) && E.st !== 'down';
  if ((brutoBlock || shieldFront(E)) && !fin && K.key !== 'counter' && !K.power && K.key !== 'slam') {
    csfx('block', 0.7); hitSparks(enemyChest(E), 4, false); impact2D(enemyChest(E), false);
    pl.vel.x -= dx * 5; pl.vel.z -= dz * 5; dmgNum('Bloquea', new V3(E.pos.x, 2.7, E.pos.z), false); HIT.stop = Math.max(HIT.stop, 0.05);
    if (E.type === 'bruto') tipOnce('bruto', 'El bruto bloquea: salta sobre él (Espacio) para aturdirlo');
    else tipOnce('escudo', 'El escudero bloquea de frente: salta sobre él o usa la onda (H) o el empuje (Y)');
    return 'block';
  }
  const dmg = fin ? E.hp + 1 : D.dmg * phDmg() * MJ.monkDmg * (1 + Math.min(0.5, FLOW.n * 0.02)) * (E.blindT > 0 || E.exposedT > 0 ? 1.3 : 1) * (K.post ? 1.5 : 1);
  if (K.key === 'launch' && E.T.launch) { launchEnemy(E, dmg); return 'hit'; }
  if (E.st === 'air') { juggleHit(E, K, dmg, dx, dz); return 'hit'; }
  damageEnemy(E, dmg, D, dx, dz, fin);
  return 'hit';
}
function damageEnemy(E, dmg, D, dx, dz, fin) {
  const heavy = D.down || fin || dmg >= E.hp;
  E.hp -= dmg; E.flash = 1; E.dmgT = 3; releaseToken(E);
  const hp = COMBAT.impactP ? COMBAT.impactP.clone() : enemyChest(E); if (!COMBAT.impactP) { hp.x -= dx * 0.3; hp.z -= dz * 0.3; } COMBAT.impactP = null;
  hitSparks(hp, heavy ? 12 : 7, heavy); impact2D(hp, heavy); shockAt(hp, heavy);
  // reacción inmediata del cuerpo golpeado: cabeza y torso se van hacia atrás de golpe y vibra durante la pausa del impacto
  const side = Math.sin(Math.atan2(dx, dz) - E.face); E.q.tx -= heavy ? 0.7 : 0.45; E.q.hx -= heavy ? 0.8 : 0.55; E.q.rz += 0.35 * side; E.q.ty += 0.4 * side; E.q.hy += 0.5 * side;
  E.shakeEnd = nowS() + (heavy ? 0.16 : 0.1); E.shDir = Math.atan2(dx, dz);
  camera.fov -= heavy ? 4.5 : 2.2; camera.updateProjectionMatrix();
  dmgNum(fin ? '¡Remate!' : String(Math.round(dmg)), new V3(E.pos.x, E.pos.y + 2.2 * E.sc, E.pos.z), heavy);
  csfx(heavy ? 'heavy' : 'hit', heavy ? 0.8 : 0.55); HIT.stop = Math.max(HIT.stop, (fin ? 0.14 : heavy ? 0.1 : D.kick ? 0.075 : 0.058) * TUNE.stop * (D.stopM !== undefined ? D.stopM : 1)); if (D.slow) slowmo(0.22, 0.4); HIT.shake = Math.max(HIT.shake, (heavy ? 0.26 : D.kick ? 0.14 : 0.1) * TUNE.shake);
  ARENA.score += Math.round(10 * (1 + FLOW.n * 0.1) * (heavy ? 2 : 1)); addXP(heavy ? 4 : 2);
  const kb = (D.kb || 2) * (E.type === 'bruto' ? 0.4 : 1); E.vel.x += dx * kb; E.vel.z += dz * kb;
  if (E.hp <= 0) { killEnemy(E, dx, dz); return; }
  if (D.ground) { E.downT = Math.max(E.downT, 1.2); return; }
  if (heavy && E.type !== 'bruto') { E.st = 'down'; E.downT = 2.2; E.vy = Math.max(E.vy, 2.5); E.tumble = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4); }
  else if (E.type === 'bruto' && E.stunT > 0) { E.st = 'stun'; E.t = 0; }
  else if (E.st !== 'air') { E.st = 'stag'; E.t = D.stun || 0.45; E.hitDir = Math.atan2(dx, dz); }
}
function killEnemy(E, dx, dz) {
  E.alive = false; E.st = 'dead'; E.deadT = 0; E.vy = Math.max(E.vy, 3); E.vel.x += dx * 3; E.vel.z += dz * 3; releaseToken(E); E.tring.visible = false;
  ARENA.score += E.type === 'bruto' ? 250 : 80; spiritAdd(5); addXP(E.type === 'bruto' ? 20 : 8); focAdd(10);
  if (COMBAT.juggle === E) COMBAT.juggle = null;
  if (ARENA.on && ENEMIES.every(o => !o.alive)) { slowmo(0.9, 0.22); CINE.t = 1; CFX.flash = 0.6; CFX.col = '255,240,220'; }
}
// lanzador: gancho que manda al enemigo al aire y el monje salta tras él
function launchEnemy(E, dmg) {
  E.hp -= dmg; E.flash = 1; E.dmgT = 3; releaseToken(E);
  hitSparks(enemyChest(E), 8, true); impact2D(enemyChest(E), true); dmgNum(String(Math.round(dmg)), new V3(E.pos.x, 2.4, E.pos.z), true); csfx('heavy', 0.7);
  HIT.stop = Math.max(HIT.stop, 0.08); HIT.shake = Math.max(HIT.shake, 0.2);
  if (E.hp <= 0) { killEnemy(E, 0, 0); E.vy = 8; return; }
  E.st = 'air'; E.vy = 8.5; E.juggleT = 1.3; E.vel.multiplyScalar(0.2); COMBAT.juggle = E;
  pl.vel.y = 10; pl.ground = false; setState('air'); pl.airAtk = false; pl.jugN = 0; AN.airStyle = 'tuck';
  flash('¡Al aire!', 'var(--accent)'); focAdd(10); tipOnce('jug', isTouch ? 'En el aire: Golpe encadena y el cuarto lo azota contra el piso' : 'En el aire: F encadena golpes y el cuarto lo azota contra el piso');
}
function juggleHit(E, K, dmg, dx, dz) {
  const ip = COMBAT.impactP ? COMBAT.impactP.clone() : enemyChest(E); COMBAT.impactP = null;
  E.hp -= dmg; E.flash = 1; E.dmgT = 3; hitSparks(ip, 8, K.key === 'slam'); impact2D(ip, K.key === 'slam'); shockAt(ip, K.key === 'slam'); E.q.tx -= 0.5; E.q.hx -= 0.6; E.shakeEnd = nowS() + 0.1; E.shDir = Math.atan2(dx, dz); camera.fov -= 2.5; camera.updateProjectionMatrix(); HIT.stop = Math.max(HIT.stop, K.key === 'slam' ? 0.12 : 0.07); csfx(K.key === 'slam' ? 'heavy' : 'hit', 0.6);
  dmgNum(String(Math.round(dmg)), new V3(E.pos.x, E.pos.y + 2.2, E.pos.z), K.key === 'slam'); HIT.stop = Math.max(HIT.stop, 0.05); ARENA.score += Math.round(15 * (1 + FLOW.n * 0.1)); addXP(3);
  if (K.key === 'slam') { E.vy = -20; E.slam = true; E.juggleT = 0; pl.vel.y = -12; slowmo(0.25, 0.4); COMBAT.juggle = null; }
  else { E.juggleT = 1.0; E.vy = Math.max(E.vy, 1.4); E.vel.x += dx * 0.6; E.vel.z += dz * 0.6; pl.vel.y = Math.max(pl.vel.y, 1.2); }
  if (E.hp <= 0) { const s = E.slam; killEnemy(E, dx, dz); E.slam = s; }
}
function slamLand(E) {
  E.slam = false; ringPulse(E.pos.x, 0, E.pos.z, 0.3, 3.4, 0.6, 0xffb35c, 0.85); sparkBurst(E.pos.x, 0.3, E.pos.z, 0xffd98a, 16); puff(E.pos, 8, 1.2);
  CFX.flash = 0.4; CFX.col = '255,200,140'; HIT.shake = 0.4; csfx('slam', 0.9); impact2D(new V3(E.pos.x, 0.3, E.pos.z), true);
  if (E.alive) { E.st = 'down'; E.downT = 2.4; E.hp -= 12; dmgNum('12', new V3(E.pos.x, 1.2, E.pos.z), true); if (E.hp <= 0) killEnemy(E, 0, 0); }
  for (const o of ENEMIES) if (o !== E && o.alive && o.st !== 'down' && o.pos.distanceTo(E.pos) < 3) damageEnemy(o, 10, { kb: 5, down: o.type !== 'bruto' }, o.pos.x - E.pos.x, o.pos.z - E.pos.z);
  flowAdd(1);
}
function flowAdd(n) {
  if (!(n > 0)) return;
  FLOW.n += n; FLOW.t = FLOW.max; FLOW.best = Math.max(FLOW.best, FLOW.n); COMBAT.lastHit = nowS(); focAdd(7 * n);
  const c = $('#combo'); if (c) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  if (FLOW.n >= 7 && FLOW.n % 7 === 0) teamAttack();
  const R = { 10: '¡Fluido!', 20: '¡Imparable!', 35: '¡Uno con el todo!' }[FLOW.n]; if (R) { flash(R + ' x' + FLOW.n, 'var(--accent)'); csfx('perfect', 0.25); }
}
function teamAttack() {                          // ataque en equipo: con buen combo, el lobo salta sobre tu objetivo
  const D = combatPet('dog'), T = COMBAT.lastT;
  if (!D || petLv(D) < 9 || PCD.auto.team > 0 || !petFree(D) || !T || !T.alive || T.st === 'down' || T.st === 'air') return;
  PCD.auto.team = 9; petCombatGo(D, 'cTackle', T); flash('¡Ataque en equipo!', 'var(--accent)');
}
function flowBreak(whiff) {
  if (FLOW.n >= 5) { ARENA.score += FLOW.n * 15; flash((whiff ? 'Fallaste · ' : '') + 'Combo x' + FLOW.n, 'var(--ink-dim)'); }
  FLOW.n = 0; FLOW.t = 0;
}
let tipT = 0;
function tip(txt, dur) { const t = $('#tip'); if (!t) return; t.textContent = txt; t.classList.add('show'); tipT = dur || 2.8; }
function tipOnce(k, txt) { if (ARENA.told[k]) return; ARENA.told[k] = 1; tip(txt, 3.6); }

/* ---------- contra, esquiva, lanzador, salto sobre enemigos ---------- */
function catAviso() { const C = combatPet('cat'), D = combatPet('dog'); return (!!C && petLv(C) >= 7) || (!!D && petLv(D) >= 3); }   // el lobo (Nv 3) o el gato (Nv 7) te avisan
function teleWin(E) { return E.teleD || E.T.tele; }
function isPerfect(E) { return E.st === 'tele' ? E.t >= teleWin(E) * 0.55 : E.st === 'strike' && E.t < 0.12; }
function tryCounter() {
  if (COMBAT.ctrCd > 0) return;
  const win = 0.08 + (catAviso() ? 0.15 : 0);
  // devolver proyectiles que vienen hacia ti
  const bolt = BOLTS.find(B => !B.back && B.pos.distanceTo(new V3(pl.pos.x, pl.pos.y + 1.1, pl.pos.z)) < 5.5);
  if (bolt && bolt.owner) {
    const O = bolt.owner, t = enemyChest(O), d = bolt.pos.distanceTo(t) || 1; bolt.back = true; bolt.vel.set((t.x - bolt.pos.x) / d * 20, (t.y - bolt.pos.y) / d * 20, (t.z - bolt.pos.z) / d * 20); bolt.life = 2;
    startCombatAttack('counter', null); AN.atk.face = pl.face = Math.atan2(bolt.pos.x - pl.pos.x, bolt.pos.z - pl.pos.z); COMBAT.ctrList = [];
    csfx('perfect', 0.6); slowmo(0.3, 0.35); flash('¡Devuelto!', '#d8c6ff'); focAdd(20); spiritAdd(3); return;
  }
  const list = ENEMIES.filter(E => E.alive && !E.T.red && !E.T.ranged && (E.st === 'tele' || (E.st === 'strike' && E.t < win)) && Math.hypot(E.pos.x - pl.pos.x, E.pos.z - pl.pos.z) < 4.8 && Math.abs(E.pos.y - pl.pos.y) < 1.5);
  if (!list.length) {
    if (ENEMIES.some(E => E.alive && E.T.red && (E.st === 'tele' || E.st === 'strike'))) tipOnce('red', 'La señal roja no se contrarresta: esquiva (Shift)');
    COMBAT.ctrCd = 0.45; return;
  }
  list.sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos));
  const perfect = list.some(isPerfect);
  for (const E of list) { E.st = 'countered'; E.t = 0; E.chain = 0; releaseToken(E); }
  COMBAT.ctrList = list; COMBAT.ctrI = (COMBAT.ctrI || 0) + 1; startCombatAttack('counter', tgtOf(list[0]), { perfect, anim: list.length > 1 ? 'spin' : ['counter', 'elbow', 'hook', 'palm', 'teep'][COMBAT.ctrI % 5] });
  csfx(perfect ? 'perfect' : 'counter', 0.6); slowmo(perfect ? 0.5 : 0.3, perfect ? 0.25 : 0.4); CFX.flash = perfect ? 0.5 : 0.3; CFX.col = '255,224,120';
  spiritAdd(3); focAdd(perfect ? 30 : 15);
  flash((perfect ? '¡Contra perfecta!' : 'Contraataque') + (list.length > 1 ? ' x' + list.length : ''), 'var(--warn)');
}
function nearestThreat() {
  let best = null, bd = 1e9;
  for (const E of ENEMIES) if (E.alive && (E.st === 'tele' || E.st === 'strike')) { const d = E.pos.distanceTo(pl.pos); if (d < bd) { bd = d; best = { x: E.pos.x - pl.pos.x, z: E.pos.z - pl.pos.z }; } }
  for (const B of BOLTS) if (!B.back) { const d = B.pos.distanceTo(pl.pos); if (d < bd) { bd = d; best = { x: B.pos.x - pl.pos.x, z: B.pos.z - pl.pos.z }; } }
  return best;
}
// en combate, Shift esquiva siempre (cancela el golpe); sin dirección, se aparta hacia el lado de la amenaza más cercana
function combatDodge(inp) {
  AN.atk = null; AN.atkQ = null; AN.atkNext = null;
  let x = inp.x, y = inp.y;
  if (Math.hypot(x, y) < 0.25) {
    const th = nearestThreat();
    if (th) { const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), ax = th.x * rx + th.z * rz, ay = th.x * fx + th.z * fz, l = Math.hypot(ax, ay) || 1; x = -ay / l * (Math.random() < 0.5 ? 1 : -1); y = ax / l; if (Math.abs(x) < 0.3 && Math.abs(y) < 0.3) { x = 1; y = 0; } }
    else { x = 0; y = -1; }
  }
  startDodge({ x, y }, false); AN.ghostT = 0; pl.dodgeCd = 0.18;
}
function perfectDodge(E) {
  flash('¡Esquiva perfecta!', 'var(--spirit-hi)'); slowmo(0.6, 0.22); spiritAdd(6); focAdd(25); FLOW.t = FLOW.max; csfx('perfect', 0.5);
  CFX.flash = 0.25; CFX.col = '159,255,242';
  if (E && E.alive && !E.T.ranged) { COMBAT.dodgeCtr = { E, t: 1.3 }; tipOnce('postdodge', isTouch ? 'Tras esquivar justo: Golpe hace un contraataque fuerte' : 'Tras esquivar justo: F hace un contraataque fuerte'); }
}
function tryLauncher(inp) {
  if (!pl.ground || pl.state === 'climb') return false;
  const recent = AN.atk || nowS() - COMBAT.lastHit < 0.7; if (!recent) return false;
  const T = pickTarget(inp, 3, true); if (!T || T.dummy || !T.E.T.launch || shieldFront(T.E) || T.E.st === 'air') return false;
  startCombatAttack('launch', T); return true;
}
function combatPreInput(inp) {                    // se llama al principio de la simulación del parque
  if (!combatActive()) return;
  if (inp.slide && pl.state !== 'climb' && pl.state !== 'dodge' && pl.state !== 'wallrun' && (pl.dodgeCd || 0) <= 0) { combatDodge(inp); inp.slide = false; }
  else if (inp.jump && pl.ground && tryLauncher(inp)) inp.jump = false;
}
function tryEnemyVault() {
  if (!pl.ground || pl.cl || AN.atk || !combatActive()) return false;
  const fx = Math.sin(pl.face), fz = Math.cos(pl.face); let E = null, bd = 1e9;
  for (const o of ENEMIES) {
    if (!o.alive || o.st === 'down' || o.st === 'enter' || o.st === 'air' || Math.abs(o.pos.y - pl.pos.y) > 0.4) continue;
    const dx = o.pos.x - pl.pos.x, dz = o.pos.z - pl.pos.z, d = Math.hypot(dx, dz); if (d > 2.7 * o.sc) continue;
    if ((dx * fx + dz * fz) / (d || 1) < 0.2 && d > 1.2) continue; if (d < bd) { bd = d; E = o; }
  }
  if (!E) return false;
  const d = bd || 0.5, nx = (pl.pos.x - E.pos.x) / d, nz = (pl.pos.z - E.pos.z) / d, top = 1.85 * E.sc;
  const land = new V3(E.pos.x - nx * 1.5, pl.pos.y + 0.001, E.pos.z - nz * 1.5); clampArena(land, 0.4);
  if (!freeAt(land.x, land.y + 0.01, land.z, 1.8)) return false;
  const w = { box: { min: new V3(E.pos.x - 0.3, 0, E.pos.z - 0.3), max: new V3(E.pos.x + 0.3, top, E.pos.z + 0.3) }, n: new V3(nx, 0, nz) };
  const kind = Math.random() < 0.6 ? 'kong' : 'dash';
  startTraverse(kind, w, pl.pos, land, top + 0.15, E.type === 'bruto' ? 0.62 : 0.5, 4, 'Salto sobre ' + ETYPES[E.type].name.toLowerCase(), { sFace: Math.max(0.2, d - 0.3), sFar: d + 0.3 });
  pl.cl.enemy = E; pl.jbuf = 0; csfx('whoosh', 0.5); CFX.speed = Math.max(CFX.speed, 0.5);
  return true;
}
function vaultStep() {
  const C = pl.cl; if (pl.state !== 'climb' || !C || !C.enemy || C.stunned || C.t / C.dur < 0.5) return;
  C.stunned = true; const E = C.enemy; if (!E.alive) return;
  if (E.type === 'bruto') { E.stunT = 3.4; E.st = 'stun'; E.t = 0; dmgNum('Aturdido', new V3(E.pos.x, 2.9, E.pos.z), true); flash('Bruto aturdido', 'var(--spirit-hi)'); }
  else { E.st = 'stag'; E.t = 1.1; E.face += Math.PI; if (E.T.shield) { E.exposedT = 2.6; dmgNum('Guardia abierta', new V3(E.pos.x, 2.6, E.pos.z), true); } }
  releaseToken(E); flowAdd(1); focAdd(8); spiritAdd(2); csfx('counter', 0.25);
}

/* ---------- foco: remates según la situación y sanar ---------- */
const VINES = [];
function vines(E) {                                     // raíces del todo: enredaderas que suben por el enemigo
  const g = new THREE.Group(); g.position.set(E.pos.x, 0, E.pos.z); scene.add(g);
  const m = new THREE.MeshStandardMaterial({ color: 0x4f9a4a, emissive: 0x1f6b2a, emissiveIntensity: 0.7, roughness: 0.6, transparent: true });
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3 * E.sc - i * 0.012, 0.035, 6, 18), m); r.rotation.x = Math.PI / 2 + (i % 2 ? 0.25 : -0.25); r.position.y = 0.2 + i * 0.27 * E.sc; g.add(r); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283, s = new THREE.Mesh(new THREE.ConeGeometry(0.06, 1.2 * E.sc, 5), m); s.position.set(Math.cos(a) * 0.32, 0.6 * E.sc, Math.sin(a) * 0.32); s.rotation.z = Math.cos(a) * 0.2; s.rotation.x = Math.sin(a) * 0.2; g.add(s); }
  g.scale.set(1, 0.01, 1); VINES.push({ g, m, t: 0, E });
}
function vinesStep(dt) { for (let i = VINES.length - 1; i >= 0; i--) { const V = VINES[i]; V.t += dt; V.g.scale.y = Math.min(1, V.t / 0.3); V.g.position.x = V.E.pos.x; V.g.position.z = V.E.pos.z; if (V.t > 2.4) V.m.opacity = Math.max(0, 1 - (V.t - 2.4) / 0.6); if (V.t > 3) { scene.remove(V.g); VINES.splice(i, 1); } } }
function nearPillar(E) { let best = null, bd = 3.2; for (const [x, z] of ARENA_PILLARS) { const d = Math.hypot(x - E.pos.x, z - E.pos.z); if (d < bd) { bd = d; best = { x, z }; } } return best; }
function tryFinisher() {
  if (FOC.v < 100) { tip('El remate necesita una carga de Foco: golpea, contraataca y esquiva sin que te den'); return; }
  if (AN.atk && !['jab', 'cross', 'kick', 'knee', 'upper', 'spin'].includes(AN.atk.key)) return;
  const T = pickTarget(COMBAT.inp, 12); if (!T || T.dummy) { tip('No hay a quién rematar'); return; }
  const E = T.E, pet = ['dog', 'cat'].map(combatPet).find(p => p && petLv(p) >= (p.dog ? 9 : 4));
  let type;
  if (E.st === 'air' || !pl.ground) type = 'aire';
  else if (E.st === 'down') type = 'suelo';
  else if (nearPillar(E)) type = 'pilar';
  else if (pet && Math.random() < 0.5) type = 'equipo';
  else type = Math.random() < 0.5 ? 'raices' : 'giro';
  const F = { aire: ['air', 'Remate aéreo'], suelo: ['stomp', 'Remate al suelo'], pilar: ['kick', 'Contra el pilar'], equipo: ['cross', 'Remate en equipo'], raices: ['thrust', 'Raíces del todo'], giro: ['spin', 'Patada del todo'] }[type];
  FOC.v -= 100; AN.atk = null;
  if (type === 'equipo') petCombatGo(pet, 'cTackle', E);
  if (type === 'raices') { vines(E); E.st = 'stun'; E.stunT = 1.5; releaseToken(E); }
  if (type === 'aire' && pl.ground) { pl.vel.y = 9; pl.ground = false; setState('air'); }
  startCombatAttack('fin', T, { anim: F[0], finType: type, finName: F[1] });
  slowmo(0.9, 0.26); CINE.t = 1.2; CFX.speed = 1; csfx('power', 0.4);
}
function finisherHit(K) {
  const T = K.tgt && K.tgt.E; if (!T || !T.alive) return;
  const dx = T.pos.x - pl.pos.x, dz = T.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1;
  if (K.finType === 'pilar') { const P = nearPillar(T); if (P) { const l = Math.hypot(P.x - T.pos.x, P.z - T.pos.z) || 1; T.pillar = { x: P.x, z: P.z }; damageEnemy(T, T.hp + 1, { kb: 0, down: true }, dx / d, dz / d, true); T.vel.set((P.x - T.pos.x) / l * 16, 0, (P.z - T.pos.z) / l * 16); T.vy = 2; } }
  else if (K.finType === 'aire') { damageEnemy(T, T.hp + 1, { kb: 1, down: true }, dx / d, dz / d, true); T.vy = -20; T.slam = true; pl.vel.y = -10; }
  else damageEnemy(T, T.hp + 1, { kb: 3, down: true }, dx / d, dz / d, true);
  flowAdd(1); ringPulse(T.pos.x, 0, T.pos.z, 0.3, 3.5, 0.6, 0x9ffff2, 0.8); CFX.flash = 0.6; CFX.col = '159,255,242'; HIT.shake = 0.35; HIT.stop = 0.12;
}
function tryHeal() {
  if (FOC.v < 100) { tip('Sanar necesita una carga de Foco'); return; }
  if (PHP.v >= PHP.max) { tip('Ya tienes la vida llena'); return; }
  FOC.v -= 100; PHP.v = Math.min(PHP.max, PHP.v + 40); flash('+40 vida', 'var(--life)');
  ringPulse(pl.pos.x, pl.pos.y, pl.pos.z, 0.3, 2.2, 0.8, 0x7fd18b, 0.7); sparkBurst(pl.pos.x, pl.pos.y + 1, pl.pos.z, 0x7fd18b, 14); chime(659, 0.08); chime(988, 0.06, 0.15);
}
function tryPower(kind) {
  if (AN.atk || !pl.ground) return;
  const cost = kind === 'onda' ? 40 : 25;
  if (SPIRIT.v < cost) { tip('Falta energía del todo (' + cost + ') · se carga golpeando, contraatacando y meditando'); SPIRIT.glowT = 0.8; return; }
  if (kind === 'empuje') { const T = pickTarget(COMBAT.inp, 10, true); if (!T || T.dummy) { tip('No hay a quién empujar'); return; } spiritAdd(-cost); startCombatAttack('empuje', T, { power: true }); }
  else { spiritAdd(-cost); startCombatAttack('onda', null, { power: true }); }
  csfx('power', 0.45);
}
function powerHit(K) {
  if (K.key === 'onda') {
    ringPulse(pl.pos.x, pl.pos.y, pl.pos.z, 0.5, 7, 0.7, 0xb388eb, 0.8); ringPulse(pl.pos.x, pl.pos.y, pl.pos.z, 0.3, 4, 0.5, 0x9ffff2, 0.7);
    HIT.shake = 0.3; CFX.flash = 0.4; CFX.col = '179,136,235'; sparkBurst(pl.pos.x, pl.pos.y + 0.3, pl.pos.z, 0xb388eb, 20);
    for (const B of BOLTS) if (B.pos.distanceTo(pl.pos) < 6) B.life = 0;               // la onda deshace los proyectiles
    let n = 0;
    for (const E of ENEMIES) {
      if (!E.alive) continue; const dx = E.pos.x - pl.pos.x, dz = E.pos.z - pl.pos.z, d = Math.hypot(dx, dz); if (d > 6.5) continue;
      releaseToken(E); n++; if (E.T.shield) E.exposedT = 3;
      if (E.type === 'bruto') { E.stunT = 3.2; E.st = 'stun'; E.t = 0; dmgNum('Aturdido', new V3(E.pos.x, 2.9, E.pos.z), true); }
      else damageEnemy(E, 8, { kb: 9 * (1 - d / 8), down: true }, dx / (d || 1), dz / (d || 1));
    }
    if (n) flowAdd(1);
  } else if (K.key === 'empuje') {
    const T = K.tgt && K.tgt.E; if (!T || !T.alive) return;
    const dx = T.pos.x - pl.pos.x, dz = T.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1;
    T.flung = true; T.vy = 4.5; T.vel.set(dx / d * 13, 0, dz / d * 13); T.st = 'down'; T.downT = 2.4; releaseToken(T); if (T.T.shield) T.exposedT = 3;
    ringPulse(T.pos.x, 0, T.pos.z, 0.2, 2, 0.5, 0xb388eb, 0.8); sparkBurst(T.pos.x, 1.2, T.pos.z, 0xb388eb, 12);
    damageEnemy(T, 14, { kb: 0, down: true }, dx / d, dz / d); flowAdd(1);
  }
}
// golpe del monje: conecta con su objetivo (y con todos los del arco si es un golpe amplio)
function attackHit(K) {
  const D = K.def, fx = Math.sin(pl.face), fz = Math.cos(pl.face);
  if (K.power) { powerHit(K); return; }
  if (K.key === 'fin') { finisherHit(K); return; }
  if (K.key === 'counter') {
    const mult = (K.perfect ? 1.4 : 1) * (K.post ? 1.5 : 1);
    for (const E of (COMBAT.ctrList || [])) if (E.alive) { const dx = E.pos.x - pl.pos.x, dz = E.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1; damageEnemy(E, D.dmg * phDmg() * MJ.monkDmg * mult, D, dx / d, dz / d); flowAdd(1); }
    COMBAT.ctrList = null; spiritAdd(5); return;
  }
  let any = false, block = false;
  for (const T of combatTargets()) {
    const dx = T.pos.x - pl.pos.x, dz = T.pos.z - pl.pos.z, d = Math.hypot(dx, dz), dy = T.pos.y - pl.pos.y;
    if (T.S) continue;                                                   // las sombras se resuelven en la historia (CB.kidSwing)
    const main = K.tgt && (T.dummy ? K.tgt.dummy : K.tgt.E === T.E);
    if (!main && K.tgt && !D.down) continue;
    if (d > D.reach + 0.45 * T.sc + (main ? 0.45 : 0) || Math.abs(dy) > (T.air ? 2.8 : 1.6) || d < 1e-3) continue;
    const dot = (dx * fx + dz * fz) / d; if (!(dot > Math.cos(D.arc) || d < 0.8 || main)) continue;
    if (T.dummy) { if (foeHit(K, dx / d, dz / d)) { any = true; flowAdd(1); } continue; }
    model.updateMatrixWorld(true); COMBAT.impactP = effPos(K.kind, new V3());
    const r = enemyHit(T.E, K, dx / d, dz / d); COMBAT.impactP = null;
    if (r === 'hit') { any = true; flowAdd(1 + (dogBiting(T.E) ? 1 : 0)); spiritAdd(3); if (K.chainEnd && !K.ce) { K.ce = 1; slowmo(0.2, 0.4); CFX.speed = Math.max(CFX.speed, 0.6); } } else if (r === 'block') block = true;
  }
  if (!any && !block) {
    const p = pl.pos.clone(); p.x += fx * D.reach; p.z += fz * D.reach; p.y += D.kick ? 0.9 : 1.3; puff(p, 1, 0.2);
    if (K.tgt && !K.tgt.dummy && !K.tgt.S && K.set !== 'staff') flowBreak(true);
  }
}

/* ---------- vida del monje ---------- */
function monkInvuln() { return COMBAT.reviveT > 0 || pl.state === 'dodge' || (pl.state === 'climb' && pl.cl && pl.cl.enemy) || (AN.atk && (AN.atk.key === 'counter' || AN.atk.key === 'fin' || AN.atk.key === 'slam')); }
function hurtMonk(E, dmg) {
  if (PHP.v <= 0) return;
  dmg *= MJ.monkHurt;
  { const D = combatPet('dog'); if (D && abil(D, 'aura') && D.pos.distanceTo(pl.pos) < 6) dmg *= 0.8; }   // aura del lobo superior
  PHP.v = Math.max(0, PHP.v - dmg); COMBAT.hurtT = 0.35; AN.atk = null; AN.atkQ = null; AN.atkNext = null; COMBAT.dodgeCtr = null;
  const dx = pl.pos.x - E.pos.x, dz = pl.pos.z - E.pos.z, d = Math.hypot(dx, dz) || 1, k = E.T && E.T.red ? 9 : 5;
  pl.vel.x = dx / d * k; pl.vel.z = dz / d * k; pl.face = Math.atan2(-dx, -dz); AN.land = Math.max(AN.land || 0, 0.5);
  flowBreak(false); focAdd(-20); csfx('hurt', 0.6);
  { const D = combatPet('dog'); if (D) { petVoice(D, 'yelp', 0.6); for (const o of ENEMIES) if (o.alive && o.pos.distanceTo(pl.pos) < 3) o.cd = Math.max(o.cd, 1.2); } }   // el lobo ladra y los distrae HIT.shake = Math.max(HIT.shake, E.T && E.T.red ? 0.4 : 0.2); HIT.stop = Math.max(HIT.stop, 0.06); CFX.flash = 0.5; CFX.col = '255,75,62';
  hitSparks(new V3(pl.pos.x, pl.pos.y + 1.3, pl.pos.z), 6, false); document.documentElement.classList.add('hurt'); setTimeout(() => document.documentElement.classList.remove('hurt'), 260);
  if (PHP.v <= 0) {
    const D = combatPet('dog');
    if (D && petLv(D) >= 10 && !ARENA.revived) { ARENA.revived = true; slowmo(1.3, 0.3); dogRevive(D); }   // una vez por pelea, tu lobo te levanta
    else { slowmo(1.0, 0.3); setTimeout(() => arenaEnd('fail'), 900); }
  }
}
function dogRevive(D) {
  COMBAT.reviveT = 2.2; petEndAct(D); petAct(D, 'care', 3); petVoice(D, 'whine', 0.8);
  setTimeout(() => {
    if (!ARENA.on) return; PHP.v = 35; COMBAT.reviveT = 0.6; flash('¡' + (D.petName || 'Tu lobo') + ' te levantó!', 'var(--accent)');
    ringPulse(pl.pos.x, pl.pos.y, pl.pos.z, 0.3, 4.5, 0.8, 0xffc46b, 0.8); sparkBurst(pl.pos.x, pl.pos.y + 1, pl.pos.z, 0xffc46b, 18); chime(523, 0.1); chime(784, 0.08, 0.15); petBond(D, 5);
    for (const o of ENEMIES) if (o.alive) { const dx = o.pos.x - pl.pos.x, dz = o.pos.z - pl.pos.z, d = Math.hypot(dx, dz); if (d < 4.5) { releaseToken(o); o.st = 'stag'; o.t = 0.9; o.vel.x += dx / (d || 1) * 5; o.vel.z += dz / (d || 1) * 5; } }
  }, 1300);
}

/* ---------- enemigos: inteligencia por fichas (solo unos pocos atacan a la vez) ---------- */
function startTele(E, quick) {
  E.st = 'tele'; E.t = 0; E.teleD = (quick ? E.T.tele * 0.6 : E.T.tele + (catAviso() ? 0.15 : 0)) * TUNE.tele;
  csfx(E.T.red ? 'red' : 'sense', 0.4); petsOnTele(E);
  if (!ARENA.told.sense) { ARENA.told.sense = 1; tip(isTouch ? 'Señal amarilla: Contra o Esquivar · roja: solo Esquivar' : 'Señal amarilla: Q contra o Shift esquiva · roja: solo esquiva', 4); }
  const many = ENEMIES.filter(o => o.alive && o.st === 'tele').length;   // instinto: si te atacan varios a la vez, el tiempo se frena un poco
  if (many >= 2 && COMBAT.instinctCd <= 0) { COMBAT.instinctCd = 4; slowmo(0.45, 0.6); }
}
function updateEnemies(dt, now) {
  const ally = ENEMIES.filter(E => E.alive), dog = combatPet('dog');
  for (const E of ENEMIES.slice()) {
    E.t += dt; E.flash = Math.max(0, E.flash - dt * 6); E.dmgT -= dt; E.stunT -= dt; E.blindT -= dt; E.exposedT -= dt; E.juggleT -= dt;
    E.cd -= dt * (dog && dog.pos.distanceTo(E.pos) < 3 ? 0.55 : 1);
    const dx = pl.pos.x - E.pos.x, dz = pl.pos.z - E.pos.z, dist = Math.hypot(dx, dz), toP = Math.atan2(dx, dz), dyP = pl.pos.y - E.pos.y;
    const pose = EPW; let want = 0, mvx = 0, mvz = 0, k = 18;
    Object.assign(pose, E.T.shield ? EPS.sguard : EPS.guard);
    switch (E.st) {
      case 'enter': { mvx = AC.x - E.pos.x; mvz = AC.z - E.pos.z; const l = Math.hypot(mvx, mvz) || 1; mvx /= l; mvz /= l; want = E.T.speed * 1.2; E.face += angD(E.face, Math.atan2(mvx, mvz)) * Math.min(1, dt * 6); if (l < AC.r - 1.5 || E.t > 3) { E.st = 'circle'; E.t = 0; } break; }
      case 'circle': {
        E.face += angD(E.face, toP) * Math.min(1, dt * 5);
        if (PHP.v <= 0) break;
        if (E.token) {
          if (E.T.ranged) {                                          // el tirador mantiene la distancia y apunta
            if (dist < 4) { mvx = -dx / (dist || 1); mvz = -dz / (dist || 1); want = E.T.speed; }
            else if (Math.abs(dyP) < 2.5) startTele(E);
          } else {
            mvx = dx / (dist || 1); mvz = dz / (dist || 1); want = dist > E.T.reach * 0.9 ? E.T.speed * 1.4 : 0;
            if (dist < E.T.reach + 0.15 * E.sc && Math.abs(dyP) < 1.2 && E.blindT <= 0) { E.chain = !E.T.red && Math.random() < 0.35 ? 1 : 0; startTele(E); }
          }
          if (E.t > 5) { releaseToken(E); E.cd = 1 + Math.random(); E.t = 0; }
        } else {
          const ang = Math.atan2(E.pos.x - pl.pos.x, E.pos.z - pl.pos.z) + E.orbit * dt * 0.35, gx = pl.pos.x + Math.sin(ang) * E.ring, gz = pl.pos.z + Math.cos(ang) * E.ring;
          mvx = gx - E.pos.x; mvz = gz - E.pos.z; const l = Math.hypot(mvx, mvz); if (l > 0.01) { mvx /= l; mvz /= l; } want = Math.min(E.T.speed * 0.6, l * 1.5);
          if (Math.random() < dt * 0.25) E.orbit *= -1;
          if (E.cd <= 0 && tokens < maxTokens() && dist < (E.T.ranged ? 12 : 9) && Math.abs(dyP) < 2.5 && !(pl.state === 'climb' && pl.cl && pl.cl.enemy)) { E.token = true; tokens++; E.t = 0; }
        }
        break;
      }
      case 'tele': {
        E.face += angD(E.face, toP) * Math.min(1, dt * (E.T.red ? 3 : 8));
        Object.assign(pose, E.T.ranged ? EPS.aim : E.T.red ? EPS.htele : EPS.tele);
        if (E.T.ranged && E.orb) E.orb.material.opacity = Math.min(1, E.t / teleWin(E));
        if (E.t >= teleWin(E)) { E.st = 'strike'; E.t = 0; E.hitDone = false; }
        if (E.blindT > 0) { E.st = 'blind'; E.t = 0; releaseToken(E); }
        break;
      }
      case 'strike': {
        if (E.T.ranged) {
          Object.assign(pose, EPS.fire); k = 40;
          if (!E.hitDone) { E.hitDone = true; fireBolt(E); if (E.orb) E.orb.material.opacity = 0; }
          if (E.t > 0.5) { E.st = 'circle'; E.t = 0; releaseToken(E); E.cd = 2.2 + Math.random() * 1.5; }
          break;
        }
        const u = smooth(E.t / 0.14), A = E.T.red ? EPS.htele : EPS.tele, B = E.T.red ? EPS.hstrike : EPS.strike; for (const key of EK) pose[key] = A[key] + (B[key] - A[key]) * u; k = 40;
        mvx = Math.sin(E.face); mvz = Math.cos(E.face); want = E.t < 0.14 ? 4.5 : 0;
        if (!E.hitDone && E.t >= 0.12) {
          E.hitDone = true;
          if (dist < E.T.reach + 0.55 && Math.abs(angD(E.face, toP)) < 1.0 && Math.abs(dyP) < 1.2 && PHP.v > 0) {
            if (monkInvuln()) { if (pl.state === 'dodge') perfectDodge(E); }
            else hurtMonk(E, E.T.dmg);
          }
          if (E.T.red) { ringPulse(E.pos.x + Math.sin(E.face) * 1.3, 0, E.pos.z + Math.cos(E.face) * 1.3, 0.2, 2.2, 0.4, 0xff4b3e, 0.6); HIT.shake = Math.max(HIT.shake, 0.15); csfx('heavy', 0.35); }
        }
        if (E.t > (E.T.red ? 0.75 : 0.42)) {
          if (E.chain > 0 && PHP.v > 0 && dist < E.T.reach + 1.2) { E.chain--; startTele(E, true); }          // segundo golpe del bandido, más rápido
          else { E.st = 'circle'; E.t = 0; releaseToken(E); E.cd = 1.6 + Math.random() * 1.8; }
        }
        break;
      }
      case 'countered': Object.assign(pose, EPS.strike); if (E.t > 1.2) { E.st = 'circle'; E.t = 0; } break;
      case 'stag': Object.assign(pose, EPS.stag); pose.rz = 0.3 * Math.sin(E.hitDir - E.face); E.t -= 2 * dt; if (E.t <= 0 || E.t > 3) { E.st = 'circle'; E.t = 0; E.cd = Math.max(E.cd, 0.5 + Math.random()); } break;
      case 'stun': Object.assign(pose, EPS.dazed); pose.rz = 0.12 * Math.sin(now * 5); pose.hy = 0.3 * Math.sin(now * 3); if (E.stunT <= 0) { E.st = 'circle'; E.t = 0; E.cd = 0.8 + Math.random() * 0.8; } break;
      case 'blind': Object.assign(pose, EPS.blind); pose.Lsx += 0.5 * Math.sin(now * 14); pose.Rsx += 0.5 * Math.sin(now * 13 + 1); pose.ty = 0.4 * Math.sin(now * 6); want = 1.2; mvx = Math.sin(now * 2 + E.uid * 9); mvz = Math.cos(now * 2.3 + E.uid * 9); if (E.blindT <= 0) { E.st = 'circle'; E.t = 0; E.cd = 0.6 + Math.random() * 0.6; } break;
      case 'air': Object.assign(pose, EPS.air); pose.rx = -0.6 + 0.3 * Math.sin(now * 7); k = 12; break;
      case 'down': Object.assign(pose, EPS.down); E.downT -= dt; if (E.downT <= 0 && E.vy === 0) { E.st = 'getup'; E.t = 0; } break;
      case 'getup': { const u = smooth(E.t / 0.55); for (const key of EK) pose[key] = EPS.down[key] + (EPS.guard[key] - EPS.down[key]) * u; if (E.t > 0.55) { E.st = 'circle'; E.t = 0; E.cd = 0.8 + Math.random() * 1.2; } break; }
      case 'dead': Object.assign(pose, EPS.down); E.deadT += dt; break;
    }
    if (E.st !== 'tele' && E.orb) E.orb.material.opacity = 0;
    if (want > 0) { const kk = 1 - Math.exp(-dt * 8); E.vel.x += (mvx * want - E.vel.x) * kk * 0.6; E.vel.z += (mvz * want - E.vel.z) * kk * 0.6; }
    const fr = Math.exp(-dt * (E.pos.y > 0.01 ? 0.5 : (E.st === 'down' || E.st === 'dead' ? 4 : want > 0 ? 2 : 6))); E.vel.x *= fr; E.vel.z *= fr;
    E.pos.x += E.vel.x * dt; E.pos.z += E.vel.z * dt;
    // golpe contra un pilar: rebota y queda en el suelo
    if (Math.hypot(E.vel.x, E.vel.z) > 6) for (const [px, pz] of ARENA_PILLARS) { const ox = E.pos.x - px, oz = E.pos.z - pz, d = Math.hypot(ox, oz); if (d < 0.75 + 0.35 * E.sc) { E.vel.set(ox / d * 2, 0, oz / d * 2); E.pos.x = px + ox / d * (0.76 + 0.35 * E.sc); E.pos.z = pz + oz / d * (0.76 + 0.35 * E.sc); sparkBurst(E.pos.x, 1.2, E.pos.z, 0xffd98a, 14); impact2D(new V3(E.pos.x, 1.2, E.pos.z), true); HIT.shake = 0.3; csfx('slam', 0.6); if (E.alive) { E.st = 'down'; E.downT = 2.6; E.hp -= 10; dmgNum('¡Pilar!', new V3(E.pos.x, 2.2, E.pos.z), true); if (E.hp <= 0) killEnemy(E, 0, 0); } break; } }
    if (E.vy !== 0 || E.pos.y > 0) {
      E.vy -= 22 * dt * (E.st === 'air' && E.juggleT > 0 ? 0.22 : 1); E.pos.y += E.vy * dt;
      if (E.pos.y <= 0) {
        if (E.slam) slamLand(E);
        else if (E.vy < -4) { puff(E.pos, 4, 0.6); if (E.flung) { E.flung = false; for (const o of ENEMIES) if (o !== E && o.alive && o.st !== 'down' && o.pos.distanceTo(E.pos) < 1.6) damageEnemy(o, 8, { kb: 4, down: o.type !== 'bruto' }, o.pos.x - E.pos.x, o.pos.z - E.pos.z); } }
        E.pos.y = 0; E.vy = 0; if (E.st === 'air') { E.st = 'down'; E.downT = 1.6; if (COMBAT.juggle === E) COMBAT.juggle = null; }
      }
    }
    if (E.st !== 'enter' && !E.pillar) clampArena(E.pos, 0.4 * E.sc);
    if (E.alive && E.st !== 'down' && E.st !== 'air') for (const O of ally) { if (O === E || O.st === 'down' || O.st === 'air') continue; const ox = E.pos.x - O.pos.x, oz = E.pos.z - O.pos.z, d = Math.hypot(ox, oz), m = 0.55 * (E.sc + O.sc); if (d < m && d > 1e-4) { const p = (m - d) * 0.5; E.pos.x += ox / d * p; E.pos.z += oz / d * p; } }
    const hs = Math.hypot(E.vel.x, E.vel.z); E.ph += dt * (3 + hs * 2.2);
    if (hs > 0.4 && (E.st === 'circle' || E.st === 'enter' || E.st === 'blind')) { const s = Math.sin(E.ph), c = Math.cos(E.ph), kk = Math.min(1, hs / 5); pose.Lhx += -0.7 * s * kk; pose.Rhx += 0.7 * s * kk; pose.Lkx += 0.9 * Math.max(0, c) * kk; pose.Rkx += 0.9 * Math.max(0, -c) * kk; pose.tx += 0.12 * kk; }
    if (E.st === 'circle' || E.st === 'tele') pose.y += 0.01 * Math.sin(now * 2.2 + E.uid * 9);
    if (E.tumble) { E.face += E.tumble * dt; E.tumble *= Math.exp(-dt * (E.pos.y > 0.01 ? 0.8 : 7)); if (Math.abs(E.tumble) < 0.2) E.tumble = 0; }
    E.g.position.set(E.pos.x, E.pos.y - (E.st === 'dead' && E.deadT > 1.6 ? (E.deadT - 1.6) * 0.5 : 0), E.pos.z); E.g.rotation.y = E.face;
    if (E.shakeEnd && nowS() < E.shakeEnd) { const a = (Math.random() - 0.5) * 0.09; E.g.position.x += Math.sin(E.shDir) * a + (Math.random() - 0.5) * 0.03; E.g.position.z += Math.cos(E.shDir) * a + (Math.random() - 0.5) * 0.03; }
    enemyPose(E, pose, dt, k);
    for (const m of E.mats) m.emissive.setRGB(0.9 * E.flash, 0.35 * E.flash, 0.15 * E.flash);
    // anillo en el piso que se cierra: cuando se junta con el enemigo, llega el golpe (ese es el momento de la contra perfecta)
    const tele = E.alive && E.st === 'tele', R = E.tring;
    R.visible = tele; if (tele) { const u = clamp(E.t / teleWin(E), 0, 1), r = lerp(2.2, 0.55, u) * E.sc; R.position.set(E.pos.x, 0.05, E.pos.z); R.scale.set(r, r, r); R.material.opacity = 0.35 + 0.55 * u; R.material.color.setHex(isPerfect(E) && !E.T.red ? 0xffffff : SIG_HEX[E.T.sig]); }
    if (E.st === 'dead' && E.deadT > 2.6) removeEnemy(E);
  }
  if (pl.state !== 'climb') for (const E of ENEMIES) { if (!E.alive || E.st === 'down' || E.st === 'air') continue; const ex = pl.pos.x - E.pos.x, ez = pl.pos.z - E.pos.z, d = Math.hypot(ex, ez), m = 0.62 * E.sc + 0.1; if (d < m && d > 1e-4 && Math.abs(pl.pos.y - E.pos.y) < 1.6) { pl.pos.x = E.pos.x + ex / d * m; pl.pos.z = E.pos.z + ez / d * m; } }
}

/* ---------- mascotas en combate ---------- */
const PET_COMBAT = {
  dog: [[1, 'Cachorro: se esconde detrás de ti, ladra y distrae'], [3, 'Te avisa con un ladrido: más tiempo para contraatacar'], [6, 'Muerde a los derribados y los mantiene en el suelo'], [7, 'Corta los ataques que vienen por tu espalda'], [8, 'Placaje (N): derriba a tu objetivo · al bruto lo aturde'], [9, 'Ataque en equipo y combo: golpear a quien muerde suma +1'], [10, 'Si caes, te levanta una vez por pelea'], [12, 'Placaje del todo: derriba a todos alrededor · aullido que aturde (L)'], [13, 'Aura: con él cerca recibes un 20 % menos de daño'], [15, 'Aullido de luz: derriba a las sombras y te cura']],
  cat: [[1, 'Bufa cuando alguien se prepara para atacarte'], [2, 'Corta un ataque que viene por tu espalda'], [4, 'Arañazo (L): salta a la cara de un enemigo y lo ciega'], [7, 'Aviso: flechas de ataque y más tiempo para contraatacar'], [9, 'Garras del todo: el arañazo salta hasta 3 enemigos']],
  fox: [[3, 'Zancadilla: de vez en cuando derriba a un enemigo que te rodea']],
};
const PCD = { dog: 0, cat: 0, fox: 0, auto: { dog: 0, cat: 0, fox: 0, block: 0, team: 0 } };
function combatPet(kind) { return PETS.find(p => p.kind === kind && p.tamed && p.inWorld && !p.flier); }
function dogBiting(E) { const D = combatPet('dog'); return !!D && petLv(D) >= 9 && D.act && D.act.kind === 'cBite' && D.act.E === E; }
function petFree(P) { return P && !P.sleep && !P.jump && !P.hold && !P.stay && !(P.act && ['cTackle', 'cScratch', 'cBite'].includes(P.act.kind)); }
function petCombatGo(P, kind, E, extra) { if (P.act) petEndAct(P); P.hold = null; P.stay = null; P.play = null; if (P.sleep) petWake(P, false); petAct(P, kind, 8, Object.assign({ E }, extra || {})); petVoice(P, P.dog ? 'bark' : P.kind === 'fox' ? 'fyip' : 'hiss', 0.7); }
function petCombatCmd(kind) {
  const P = combatPet(kind), nm = kind === 'dog' ? 'El lobo' : 'El gato', ab = kind === 'dog' ? 'el placaje' : 'el arañazo';
  if (!P) { tip(PETS.some(p => p.kind === kind && p.tamed) ? nm + ' está en el todo · invócalo con I' : 'Primero gana la confianza del ' + (kind === 'dog' ? 'lobo' : 'gato')); return; }
  const L = petLv(P), need = kind === 'dog' ? 8 : 4;
  if (L < need) { tip((P.petName || nm) + ' aprende ' + ab + ' en el Nv ' + need + (kind === 'dog' ? ' (cuando sea joven)' : '')); return; }
  if (PCD[kind] > 0) { tip((kind === 'dog' ? 'Placaje' : 'Arañazo') + ' listo en ' + Math.ceil(PCD[kind]) + ' s'); return; }
  const T = (COMBAT.lastT && COMBAT.lastT.alive && COMBAT.lastT.st !== 'down' ? COMBAT.lastT : null) || ENEMIES.filter(E => E.alive && E.st !== 'down' && E.st !== 'enter').sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos))[0];
  if (!T) { tip('No hay enemigos cerca'); return; }
  PCD[kind] = kind === 'dog' ? (L >= 12 ? 5 : 8) : L >= 9 ? 5 : 9;
  petCombatGo(P, kind === 'dog' ? 'cTackle' : 'cScratch', T, { chain: kind === 'cat' && L >= 9 ? 2 : 0 });
  flash(kind === 'dog' ? '¡Placaje!' : '¡Arañazo!', kind === 'dog' ? 'var(--accent)' : '#6ff0e2');
}
function petsOnTele(E) {
  const Dg = combatPet('dog');
  if (Dg) {                                                     // el lobo te cuida la espalda
    const fx0 = -Math.sin(cam.yaw), fz0 = -Math.cos(cam.yaw), ex0 = E.pos.x - pl.pos.x, ez0 = E.pos.z - pl.pos.z, d0 = Math.hypot(ex0, ez0) || 1;
    if ((ex0 * fx0 + ez0 * fz0) / d0 < -0.1) {
      petVoice(Dg, 'bark', 0.7); emote(Dg, '!', 0.8);
      if (petLv(Dg) >= 7 && PCD.auto.block <= 0 && petFree(Dg) && !E.T.red && !E.T.ranged && Dg.pos.distanceTo(pl.pos) < 10) { PCD.auto.block = 8; petCombatGo(Dg, 'cScratch', E, { distract: true }); return; }
    }
  }
  const C = combatPet('cat'); if (!C) return;
  if (Math.random() < 0.6) petVoice(C, 'hiss', 0.35);
  if (petLv(C) < 2 || PCD.auto.cat > 0 || !petFree(C) || E.T.red || C.pos.distanceTo(pl.pos) > 12) return;
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), ex = E.pos.x - pl.pos.x, ez = E.pos.z - pl.pos.z, d = Math.hypot(ex, ez) || 1;
  if ((ex * fx + ez * fz) / d > -0.1) return;
  PCD.auto.cat = 7; petCombatGo(C, 'cScratch', E, { distract: true });
}
function petCombatLand(P, A) {
  const E = A.E, L = petLv(P); petEndAct(P); if (!E || !E.alive) return;
  const hitOne = (o, strong) => { releaseToken(o); if (o.type === 'bruto') { if (strong) { o.stunT = 3; o.st = 'stun'; o.t = 0; dmgNum('Aturdido', new V3(o.pos.x, 2.9, o.pos.z), true); } else { o.st = 'stag'; o.t = 0.5; } } else { if (o.T.shield) o.exposedT = 2.5; damageEnemy(o, strong ? 10 : 6, { kb: strong ? 5 : 3, down: true }, (o.pos.x - P.pos.x) || 0.01, (o.pos.z - P.pos.z) || 0.01); } };
  if (A.kind === 'cTackle') {
    hitOne(E, P.dog); flowAdd(1); spiritAdd(4); petBond(P, 2);
    if (P.dog && L >= 12) { ringPulse(E.pos.x, 0, E.pos.z, 0.3, 2.6, 0.5, 0xffc46b, 0.8); sparkBurst(E.pos.x, 0.5, E.pos.z, 0xffc46b, 14); for (const o of ENEMIES) if (o !== E && o.alive && o.pos.distanceTo(E.pos) < 2.6) hitOne(o, true); }
  } else if (A.distract) {
    if (E.st === 'tele' || E.st === 'circle') { E.st = 'stag'; E.t = 0.6; releaseToken(E); }
    dmgNum('¡Distraído!', new V3(E.pos.x, 2.4, E.pos.z), false); petBond(P, 1);
  } else {
    E.blindT = 2.6; E.st = 'blind'; E.t = 0; releaseToken(E); flowAdd(1); spiritAdd(3); petBond(P, 2);
    dmgNum('Cegado', new V3(E.pos.x, 2.5, E.pos.z), false); sparkBurst(E.pos.x, 1.9 * E.sc, E.pos.z, 0x6ff0e2, 8);
    if (A.chain > 0) { const N = ENEMIES.find(o => o.alive && o !== E && o.st !== 'down' && o.blindT <= 0 && o.pos.distanceTo(E.pos) < 6); if (N) petCombatGo(P, 'cScratch', N, { chain: A.chain - 1 }); }
  }
}
function petCombatStep(P, A, dt, st) {
  let tx = null, tz = null, want = 0;
  if (A.kind === 'cGuard') {                                    // guardia: se pone a tu espalda, del lado contrario al enemigo más cercano, y gruñe
    if (P.dog && petPhase(P) === 0) P.mood.fear = Math.max(P.mood.fear, 0.4);   // el cachorro se esconde detrás de ti, encogido
    if (!ARENA.on || !combatActive() || PHP.v <= 0) { petEndAct(P); return { tx, tz, want }; }
    let N = null, nd = 1e9; for (const E of ENEMIES) if (E.alive && E.st !== 'down') { const d = E.pos.distanceTo(pl.pos); if (d < nd) { nd = d; N = E; } }
    let ax = -Math.sin(pl.face), az = -Math.cos(pl.face); if (N) { const l = nd || 1; ax = (pl.pos.x - N.pos.x) / l; az = (pl.pos.z - N.pos.z) / l; }
    const g = new V3(pl.pos.x + ax * 1.6, 0, pl.pos.z + az * 1.6); clampArena(g, 0.4);
    const o = petGo(P, A, g.x, g.z, MONK_G.y, st.run * 0.85, 5, dt); tx = o.tx; tz = o.tz; want = o.d > 0.45 ? o.want : 0; if (o.d > 2) P.burst = 1;
    let B = null, bd = 1e9; for (const E of ENEMIES) if (E.alive) { const d = E.pos.distanceTo(P.pos); if (d < bd) { bd = d; B = E; } }
    if (B) P.lookAt = { x: B.pos.x, y: B.pos.y + 1, z: B.pos.z };
    if (want === 0 && B) { tx = B.pos.x; tz = B.pos.z; }
    if ((A.gr = (A.gr || 1) - dt) <= 0) { A.gr = 2.5 + Math.random() * 3; if (bd < 4) petVoice(P, 'grr', 0.5); }
    return { tx, tz, want };
  }
  const E = A.E;
  if (!E || !E.alive || (A.kind === 'cBite' && E.st !== 'down')) { petEndAct(P); return { tx, tz, want }; }
  P.lookAt = { x: E.pos.x, y: E.pos.y + 1, z: E.pos.z };
  const d = Math.hypot(E.pos.x - P.pos.x, E.pos.z - P.pos.z);
  if (A.kind === 'cBite') {
    if (d > 0.75) { const o = petGo(P, A, E.pos.x, E.pos.z, 0, st.run * 0.85, 6, dt); tx = o.tx; tz = o.tz; want = o.want; P.burst = 1; }
    else { tx = E.pos.x; tz = E.pos.z; want = 0; E.downT = Math.max(E.downT, 0.5); if (A.bite === undefined) { A.bite = A.t; petVoice(P, 'grr', 0.6); } if ((A.bt = (A.bt || 0) - dt) <= 0) { A.bt = 0.5; E.hp -= 3; E.flash = 0.6; E.dmgT = 3; dmgNum('3', new V3(E.pos.x, 1.0, E.pos.z), false); if (E.hp <= 0) killEnemy(E, 0, 0); } }
    if (A.t > 5 || (A.bite !== undefined && A.t - A.bite > 2.2)) petEndAct(P);
    return { tx, tz, want };
  }
  if (E.st === 'air') { want = 0; if (A.t > 3) petEndAct(P); return { tx, tz, want }; }
  if (d > 2.3) { const o = petGo(P, A, E.pos.x, E.pos.z, 0, st.run * 0.95, 6, dt); tx = o.tx; tz = o.tz; want = o.want; P.burst = 1; if (A.stuck > 3) petEndAct(P); }
  else if (!P.jump) { const l = d || 1; petJump(P, new V3(E.pos.x - (E.pos.x - P.pos.x) / l * 0.35, 0, E.pos.z - (E.pos.z - P.pos.z) / l * 0.35), 0.34, () => { P.landT = 0.2; petCombatLand(P, A); }, A.kind === 'cScratch' ? 1.5 * E.sc : 0.9); }
  if (A.t > 7) petEndAct(P);
  return { tx, tz, want };
}
function petCombatAuto(dt) {
  for (const k in PCD.auto) PCD.auto[k] -= dt; PCD.dog -= dt; PCD.cat -= dt;
  if (!ARENA.on) return;
  const D = combatPet('dog');
  if (D && combatActive() && PHP.v > 0 && !D.act && !D.jump && !D.sleep && !D.hold && !D.stay) petAct(D, 'cGuard', 999);   // sin tarea: te cubre la espalda
  if (D && petLv(D) >= 6 && PCD.auto.dog <= 0 && petFree(D)) { const T = ENEMIES.find(E => E.alive && E.st === 'down' && E.vy === 0 && E.pos.distanceTo(D.pos) < 8); if (T) { PCD.auto.dog = 4; petCombatGo(D, 'cBite', T); } }
  const F = combatPet('fox');
  if (F && petLv(F) >= 3 && PCD.auto.fox <= 0 && petFree(F)) { const T = ENEMIES.find(E => E.alive && E.type === 'bandido' && E.st === 'circle' && E.pos.distanceTo(F.pos) < 9); if (T) { PCD.auto.fox = 8; petCombatGo(F, 'cTackle', T); } }
}

/* ---------- la arena: oleadas ---------- */
// [bandidos, brutos, tiradores, escuderos]
function waveDef(n) { return [[3, 0, 0, 0], [4, 0, 1, 0], [3, 1, 1, 0], [3, 0, 1, 2], [4, 1, 2, 1], [4, 2, 2, 2]][n - 1] || [4, 2, 2, 2]; }
const WAVE_TIP = { 2: 'Llega un tirador: su señal morada avisa el disparo · esquiva o contraataca para devolverlo', 3: 'Llega un bruto: sus golpes rojos se esquivan y hay que aturdirlo saltando sobre él', 4: 'Llegan escuderos: bloquean de frente · salta sobre ellos o usa la onda o el empuje' };
function startWave(n) {
  ARENA.wave = n; const [b0, h, t, s] = waveDef(n), b = b0 + MJ.extraFoes, list = [...Array(h).fill('bruto'), ...Array(s).fill('escudero'), ...Array(b).fill('bandido'), ...Array(t).fill('tirador')]; tokens = 0;
  const base = Math.atan2(pl.pos.x - AC.x, pl.pos.z - AC.z) + Math.PI;
  list.forEach((type, i) => { const a = base + (i - (list.length - 1) / 2) * 0.55; makeEnemy(type, AC.x + Math.sin(a) * (AC.r - 0.3), AC.z + Math.cos(a) * (AC.r - 0.3)); });
  flash('Oleada ' + n + ' de ' + ARENA.waves, 'var(--accent)'); csfx('gong', 0.6);
  if (WAVE_TIP[n] && !ARENA.told['w' + n]) { ARENA.told['w' + n] = 1; setTimeout(() => tip(WAVE_TIP[n], 4.8), 1200); }
}
function arenaBegin() {
  if (!LEARN.combat) { learnMsg('La Arena se abre cuando domines el palo (Bastón Nv 3)'); return; }
  ARENA.on = true; ARENA.revived = false; ARENA.score = 0; ARENA.between = 0; ARENA.outT = 0; PHP.v = PHP.max; FLOW.n = 0; FLOW.best = 0; FOC.v = 0;
  for (const E of ENEMIES.slice()) removeEnemy(E);
  startWave(1); document.documentElement.classList.add('inarena');
  tipOnce('start', isTouch ? 'Golpe vuela entre enemigos · mira las señales antes de cada ataque' : 'F golpe (apunta con la dirección) · mira las señales: Q contra · Shift esquiva');
}
function arenaEnd(why) {
  if (!ARENA.on) return;
  ARENA.on = false; document.documentElement.classList.remove('inarena');
  for (const E of ENEMIES.slice()) { sparkBurst(E.pos.x, E.pos.y + 1, E.pos.z, 0xb388eb, 8); removeEnemy(E); }
  for (const B of BOLTS) scene.remove(B.s); BOLTS.length = 0;
  tokens = 0; flowBreak(false); COMBAT.juggle = null;
  const win = why === 'win';
  if (win) { addXP(200); spiritAdd(100); flash('¡Arena superada!', 'var(--accent)'); csfx('gong', 0.7); }
  else if (why === 'fail') { flash('Caíste', '#ff6a4a'); PHP.v = PHP.max; pl.pos.set(AC.x, 0.2, AC.z + AC.r + 2.5); pl.vel.set(0, 0, 0); pl.face = Math.PI; setState('idle'); AN.atk = null; }
  else flash('Dejaste la arena', 'var(--ink-dim)');
  const reached = win ? ARENA.waves : ARENA.wave - 1;
  ARENA.best = Math.max(ARENA.best, reached); ARENA.bestScore = Math.max(ARENA.bestScore || 0, ARENA.score);
  try { localStorage.setItem('pk-arena2', JSON.stringify({ best: ARENA.best, score: ARENA.bestScore })); } catch (e) {}
  setTimeout(() => tip('Oleadas superadas: ' + reached + ' de ' + ARENA.waves + ' · puntos ' + ARENA.score.toLocaleString('es-CL') + ' · combo máx. x' + FLOW.best, 5), 900);
  ARENA.startT = -2;
}
function arenaStep(dt, now) {
  const dc = Math.hypot(pl.pos.x - AC.x, pl.pos.z - AC.z);
  ARENA_PAD.material.opacity = ARENA.on ? 0.12 : 0.45 + 0.25 * Math.sin(now * 3);
  ARENA_BEAM.material.opacity = ARENA.on ? 0.08 : 0.2 + 0.06 * Math.sin(now * 2);
  for (const s of ARENA_CAPS) s.material.opacity = (ARENA.on ? 0.95 : 0.6) + 0.15 * Math.sin(now * 9 + s.position.x);
  if (!ARENA.on) {
    if (dc < 1.25 && pl.ground && pl.pos.y < 0.3) {
      if (ARENA.startT <= 0 && ARENA.startT > -0.5) tip('Quédate en el círculo para empezar la Arena del todo', 1.6);
      ARENA.startT += dt; if (ARENA.startT >= 1.2) { ARENA.startT = 0; arenaBegin(); }
    } else ARENA.startT = Math.min(0, ARENA.startT + dt);
    if (dc < AC.r + 4 && dc > 1.6 && !ARENA.told.intro) { ARENA.told.intro = 1; tip('Arena del todo · párate en el círculo del centro para pelear', 3); }
    return;
  }
  if (PHP.v > 0 && PHP.v < PHP.max && !combatActive()) PHP.v = Math.min(PHP.max, PHP.v + dt * 4);
  if (dc > AC.r + 5) { ARENA.outT += dt; if (ARENA.outT > 4) { arenaEnd('left'); return; } if (ARENA.outT > 0.05 && ARENA.outT < 0.07) tip('Vuelve a la arena o la pelea termina', 3); } else ARENA.outT = 0;
  if (!ENEMIES.some(E => E.alive) && PHP.v > 0) {
    if (ARENA.between <= 0) { ARENA.between = 3.2; PHP.v = Math.min(PHP.max, PHP.v + 35); if (ARENA.wave >= ARENA.waves) { arenaEnd('win'); return; } flash('Oleada superada', '#7fd18b'); ARENA.score += 150 * ARENA.wave; const D = combatPet('dog'); if (D) { if (D.act) petEndAct(D); petAct(D, 'greet', 9); } }   // el lobo celebra contigo
    ARENA.between -= dt; if (ARENA.between <= 0.001) { ARENA.between = 0; startWave(ARENA.wave + 1); }
  }
}

/* ---------- teclas y botones ---------- */
addEventListener('keydown', e => {
  if (e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  const m = { KeyQ: 'ctr', KeyG: 'fin', KeyU: 'heal', KeyH: 'onda', KeyY: 'empuje', KeyN: 'dog' }[e.code]; if (m) CIN[m] = true;
});
for (const [id, k] of [['#bCtr', 'ctr'], ['#bFin', 'fin'], ['#bHeal', 'heal'], ['#bOnda', 'onda'], ['#bEmp', 'empuje'], ['#bCDog', 'dog'], ['#bCCat', 'cat']]) {
  const el = $(id); if (!el) continue;
  el.addEventListener('pointerdown', e => { e.preventDefault(); sfxInit(); el.classList.add('down'); CIN[k] = true; });
  const u = () => el.classList.remove('down'); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u);
}
{ const b = $('#bMoves'), p = $('#movesPanel'); if (b && p) b.addEventListener('click', () => { p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); }); }

/* ---------- paso de combate ---------- */
function combatStep(dt, now) {
  COMBAT.ctrCd -= dt; COMBAT.hurtT -= dt; COMBAT.instinctCd -= dt; COMBAT.reviveT = (COMBAT.reviveT || 0) - dt; tlTestStep(); tallerFrame();
  if (COMBAT.dodgeCtr && (COMBAT.dodgeCtr.t -= dt) <= 0) COMBAT.dodgeCtr = null;
  if (CIN.ctr && (!AN.atk || !['counter', 'fin', 'slam'].includes(AN.atk.key))) tryCounter();
  if (CIN.fin) tryFinisher();
  if (CIN.heal) tryHeal();
  if (CIN.onda) tryPower('onda');
  if (CIN.empuje) tryPower('empuje');
  if (CIN.dog) petCombatCmd('dog');
  if (CIN.cat) petCombatCmd('cat');
  for (const k in CIN) delete CIN[k];
  if (FLOW.n > 0 && !AN.atk && pl.state !== 'climb' && !(COMBAT.juggle && !pl.ground)) { FLOW.t -= dt; if (FLOW.t <= 0) flowBreak(false); }
  if (pl.ground && pl.jugN) pl.jugN = 0;
  contactStep(dt); vaultStep(); arenaStep(dt, now); updateEnemies(dt, now); boltsStep(dt); vinesStep(dt); petCombatAuto(dt);
  if (AN.atk && AN.atk.key === 'fin' && Math.random() < 0.5) spark(pl.pos.x, pl.pos.y + 1, pl.pos.z, 0x9ffff2, 0, 0.6, 0, 0.5, 0.12);
}

/* ---------- interfaz ---------- */
const ARROWS = []; for (let i = 0; i < 4; i++) { const a = document.createElement('div'); a.className = 'arrow'; a.hidden = true; document.body.appendChild(a); ARROWS.push(a); }
const _cv = new V3();
function cToScreen(x, y, z) { _cv.set(x, y, z).project(camera); return { x: (_cv.x + 1) / 2 * innerWidth, y: (1 - _cv.y) / 2 * innerHeight, behind: _cv.z > 1, off: _cv.z > 1 || Math.abs(_cv.x) > 1 || Math.abs(_cv.y) > 1 }; }
const CH = { hp: -1, foc: -1, on: null, inc: null };
function combatHUD(dt) {
  const now = nowS();
  if (tipT > 0 && (tipT -= dt) <= 0) $('#tip').classList.remove('show');
  const inc = combatActive(); if (inc !== CH.inc) { CH.inc = inc; document.documentElement.classList.toggle('incombat', inc); }
  const hp = Math.round(PHP.v); if (hp !== CH.hp) { CH.hp = hp; $('#hpFill').style.width = (PHP.v / PHP.max * 100) + '%'; $('#hpNum').textContent = hp + ' / ' + PHP.max; }
  const showHp = ARENA.on || PHP.v < PHP.max; if (showHp !== CH.on) { CH.on = showHp; $('#hpM').hidden = !showHp; $('#focM').hidden = !showHp; }
  const fv = Math.round(FOC.v); if (fv !== CH.foc) { CH.foc = fv; document.querySelectorAll('#focM .pip i').forEach((i, n) => { i.style.width = clamp((FOC.v - n * 100), 0, 100) + '%'; i.parentNode.classList.toggle('full', FOC.v >= (n + 1) * 100); }); }
  const cb = $('#combo'); cb.classList.toggle('on', FLOW.n > 1); cb.classList.toggle('ready', FOC.v >= 100);
  if (FLOW.n !== FLOW.shown) { FLOW.shown = FLOW.n; $('#comboN').textContent = 'x' + FLOW.n; }
  $('#comboT').style.width = (FLOW.t / FLOW.max * 100).toFixed(0) + '%';
  for (const id of ['#bFin', '#bHeal']) { const b = $(id); if (b) b.hidden = FOC.v < 100; }
  const ai = $('#arenaInfo'); if (ai) { const txt = ARENA.on ? 'Arena · oleada ' + ARENA.wave + ' de ' + ARENA.waves + ' · ' + ENEMIES.filter(E => E.alive).length + ' en pie · ' + ARENA.score.toLocaleString('es-CL') + ' pts' : (ARENA.best ? 'Arena: récord ' + ARENA.best + ' de ' + ARENA.waves + ' oleadas' : ''); if (ai.textContent !== txt) ai.textContent = txt; }
  for (const id of ['#bOnda', '#bEmp']) { const b = $(id); if (b) b.classList.toggle('off', SPIRIT.v < (id === '#bOnda' ? 40 : 25)); }
  for (const [id, kind] of [['#bCDog', 'dog'], ['#bCCat', 'cat']]) { const b = $(id); if (!b) continue; const P = combatPet(kind); b.classList.toggle('off', !P || petLv(P) < (kind === 'dog' ? 8 : 4)); b.hidden = kind === 'cat' && SOLO.on; if (P) b.style.setProperty('--p', (1 - clamp(PCD[kind] / (kind === 'dog' ? (petLv(P) >= 12 ? 5 : 8) : petLv(P) >= 9 ? 5 : 8), 0, 1)).toFixed(2)); }
  const sense = [], hs = cToScreen(pl.pos.x, pl.pos.y + 1.85, pl.pos.z); CFX.hx = hs.x / innerWidth; CFX.hy = hs.y / innerHeight;
  for (const E of ENEMIES) {
    const s = cToScreen(E.pos.x, E.pos.y + 2.25 * E.sc, E.pos.z);
    const tele = E.alive && (E.st === 'tele' || (E.st === 'strike' && E.t < 0.12 && !E.T.ranged));
    if (tele) { const u = E.st === 'tele' ? clamp(E.t / teleWin(E), 0, 1) : 1, es = cToScreen(E.pos.x, E.pos.y + 1.3, E.pos.z); let ax = es.x - hs.x, ay = es.y - hs.y; if (es.behind) { ax = -ax; ay = -ay; } sense.push({ ang: Math.atan2(ay, ax), c: E.T.sig, k: u, perfect: isPerfect(E) && !E.T.red && !E.T.ranged }); }
    if (s.behind || !E.alive) { E.el.style.opacity = 0; continue; }
    E.el.style.opacity = 1; E.el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-100%)`;
    const cls = 'emk' + (E.dmgT > 0 ? ' dmg' : '') + (tele ? (E.T.sig === 'r' ? ' red' : E.T.sig === 'p' ? ' pur' : ' tele') : E.st === 'stun' ? ' stun' : E.st === 'blind' ? ' blind' : E.exposedT > 0 ? ' open' : '');
    if (E.el.className !== cls) E.el.className = cls;
    const ic = tele ? (E.T.sig === 'r' ? '!!' : E.T.sig === 'p' ? '◆' : '!') : E.st === 'stun' ? '✶ aturdido' : E.st === 'blind' ? 'cegado' : E.exposedT > 0 ? 'guardia abierta' : ''; if (E.ic.textContent !== ic) E.ic.textContent = ic;
    E.barI.style.width = Math.max(0, E.hp / E.max * 100) + '%';
  }
  for (const B of BOLTS) if (!B.back) { const bs = cToScreen(B.pos.x, B.pos.y, B.pos.z); let ax = bs.x - hs.x, ay = bs.y - hs.y; if (bs.behind) { ax = -ax; ay = -ay; } sense.push({ ang: Math.atan2(ay, ax), c: 'p', k: clamp(1 - B.pos.distanceTo(pl.pos) / 10, 0.2, 1) }); }
  CFX.sense = sense;
  let n = 0;
  for (const E of ENEMIES) {
    if (n >= ARROWS.length) break; if (!E.alive || E.st !== 'tele') continue;
    const s = cToScreen(E.pos.x, 1.2, E.pos.z); if (!s.off) continue;
    let vx = s.x - innerWidth / 2, vy = s.y - innerHeight / 2; if (s.behind) { vx = -vx; vy = Math.abs(vy) + innerHeight * 0.3; }
    const a = Math.atan2(vy, vx), R = Math.min(innerWidth, innerHeight) * 0.42, el = ARROWS[n++];
    el.hidden = false; el.className = 'arrow' + (E.T.sig === 'r' ? ' red' : E.T.sig === 'p' ? ' pur' : ''); el.style.opacity = catAviso() ? 1 : 0.6;
    el.style.transform = `translate(${innerWidth / 2 + Math.cos(a) * R - 13}px,${innerHeight / 2 + Math.sin(a) * R - 12}px) rotate(${a + Math.PI / 2}rad)`;
  }
  for (; n < ARROWS.length; n++) ARROWS[n].hidden = true;
  const sp = cToScreen(pl.pos.x, pl.pos.y + 1.1, pl.pos.z); CFX.cx = sp.x / innerWidth; CFX.cy = sp.y / innerHeight;
  drawCFX(dt, now);
}


/* ---------- modo compañero principal: solo el lobo (las demás quedan en pausa; se activan en Ajustes) ---------- */
const SOLO = { on: true };
try { const v = localStorage.getItem('hm-solo'); if (v !== null) SOLO.on = v === '1'; } catch (e) {}
function soloHidden(P) { return SOLO.on && P.kind !== 'dog'; }
function soloApply() {
  for (const P of PETS) {
    if (soloHidden(P)) { if (!P.soloPos) P.soloPos = P.pos.clone(); P.pos.y = -100; P.g.visible = false; for (const o of [P.tag, P.emo, P.line]) if (o) o.visible = false; }
    else if (P.soloPos) { P.pos.copy(P.soloPos); P.soloPos = null; P.g.visible = P.inWorld; }
  }
  const b = $('#bSolo'); if (b) b.textContent = 'Solo el lobo: ' + (SOLO.on ? 'sí' : 'no'); CMD.barOn = null;
}
soloApply();
if ($('#bSolo')) $('#bSolo').addEventListener('click', () => { SOLO.on = !SOLO.on; try { localStorage.setItem('hm-solo', SOLO.on ? '1' : '0'); } catch (e) {} soloApply(); flash(SOLO.on ? 'Solo te acompaña el lobo' : 'Vuelven todas las mascotas', 'var(--accent)'); });