/* ---------- ataques: F = golpes de mano y patadas, Q = bastón; en el aire, patada voladora o golpe descendente (uno por salto) ---------- */
const ATTACKS_ON = !self.HM_PISTA;   // Modo Pista: sin golpes
const ATKDEF = {
  jab:    { set: 'hand', dur: 0.3,  hitAt: 0.45, reach: 1.25, arc: 0.55, dmg: 6,  kb: 2.2, lunge: 2.2 },
  cross:  { set: 'hand', dur: 0.36, hitAt: 0.47, reach: 1.35, arc: 0.55, dmg: 9,  kb: 3,   lunge: 2.8 },
  kick:   { set: 'hand', dur: 0.5,  hitAt: 0.5,  reach: 1.65, arc: 0.8,  dmg: 13, kb: 4.5, lunge: 2.4, kick: true, name: 'Patada' },
  spin:   { set: 'hand', dur: 0.68, hitAt: 0.62, reach: 1.75, arc: 0.9,  dmg: 18, kb: 7,   lunge: 2.8, kick: true, down: true, name: 'Patada giratoria' },
  fly:    { set: 'hand', dur: 0.5,  hitAt: 0.42, reach: 1.75, arc: 0.85, dmg: 15, kb: 7,   kick: true, down: true, name: 'Patada voladora' },
  knee:   { set: 'hand', dur: 0.42, hitAt: 0.46, reach: 1.1,  arc: 0.6,  dmg: 12, kb: 2.5, kick: true, name: 'Rodillazo' },
  upper:  { set: 'hand', dur: 0.46, hitAt: 0.5,  reach: 1.2,  arc: 0.6,  dmg: 14, kb: 2,   launch: 5, stun: 0.8, name: 'Gancho al cielo' },
  stomp:  { set: 'hand', dur: 0.5,  hitAt: 0.52, reach: 1.0,  arc: 1.3,  dmg: 15, kb: 0.5, kick: true, ground: true, name: 'Golpe al suelo' },
  counter:{ set: 'hand', dur: 0.52, hitAt: 0.5,  reach: 1.4,  arc: 1.2,  dmg: 14, kb: 5,   down: true },
  fin:    { set: 'hand', dur: 0.8,  hitAt: 0.62, reach: 1.5,  arc: 1.0,  dmg: 30, kb: 3,   down: true, kick: true, name: 'Remate' },
  onda:   { set: 'hand', dur: 0.7,  hitAt: 0.5,  name: 'Onda del todo' },
  launch: { set: 'hand', dur: 0.42, hitAt: 0.5,  reach: 1.25, arc: 0.8,  dmg: 10, kb: 0.5, name: 'Lanzador' },
  slam:   { set: 'hand', dur: 0.45, hitAt: 0.45, reach: 1.7,  arc: 1.5,  dmg: 18, kb: 2,   down: true, name: 'Azote' },
  hook:   { set: 'hand', dur: 0.36, hitAt: 0.47, reach: 1.2,  arc: 0.8,  dmg: 10, kb: 2.6 },
  elbow:  { set: 'hand', dur: 0.34, hitAt: 0.45, reach: 1.0,  arc: 0.8,  dmg: 11, kb: 3 },
  palm:   { set: 'hand', dur: 0.48, hitAt: 0.5,  reach: 1.35, arc: 0.9,  dmg: 15, kb: 7,   down: true, name: 'Palmas del todo' },
  teep:   { set: 'hand', dur: 0.44, hitAt: 0.48, reach: 1.7,  arc: 0.6,  dmg: 12, kb: 6,   stun: 0.7, kick: true },
  lowSweep:{ set: 'hand', dur: 0.55, hitAt: 0.5, reach: 1.8,  arc: 2.6,  dmg: 12, kb: 2,   down: true, kick: true, name: 'Barrida' },
  bkick:  { set: 'hand', dur: 0.42, hitAt: 0.45, reach: 1.6,  arc: 0.9,  dmg: 14, kb: 6,   kick: true, name: 'Patada atrás' },
  aKnee:  { set: 'hand', dur: 0.34, hitAt: 0.45, reach: 1.2,  arc: 1.0,  dmg: 10, kb: 1,   kick: true },
  aKick:  { set: 'hand', dur: 0.36, hitAt: 0.45, reach: 1.5,  arc: 1.0,  dmg: 11, kb: 1,   kick: true },
  aFlip:  { set: 'hand', dur: 0.5,  hitAt: 0.55, reach: 1.6,  arc: 1.2,  dmg: 13, kb: 1,   kick: true, name: 'Patada en tijera' },
  empuje: { set: 'hand', dur: 0.6,  hitAt: 0.45, name: 'Empuje del todo' },
};
const COMBO = { hand: ['jab', 'cross', 'kick', 'spin'] };
function updateAttack(dt, inp) {
  COMBAT.inp = inp; combatPreInput(inp);
  {                                                                   // guardia automática: cerca del enemigo o peleando
    const F = FOE, fd = Math.hypot(F.pos.x - pl.pos.x, F.pos.z - pl.pos.z);
    const near = (!(F.down > 0) && Math.abs(F.pos.y - pl.pos.y) < 2 && fd < (pl.guard ? 7.5 : 5.5)) || combatActive();
    AN.combatT = near || AN.atk ? 1.6 : Math.max(0, (AN.combatT || 0) - dt);
    pl.guard = AN.combatT > 0;
  }
  const can = !['climb', 'wallclimb', 'wallslide', 'wallrun', 'slide', 'roll', 'charge', 'dodge'].includes(pl.state) && AN.sitT === 0 && !pl.pj;
  const want = inp.hit ? 'hand' : null;
  if (ATTACKS_ON && want && can) {
    if (!AN.atk) AN.atkQ = want;
    else if (AN.atk.t > AN.atk.dur * 0.15) AN.atkNext = want;          // se puede encadenar antes: el siguiente golpe queda en cola
  }
  if (!can) { AN.atk = null; AN.atkQ = null; AN.atkNext = null; }
  if (AN.atk) {
    const K = AN.atk; K.t += dt; combatLunge(dt);
    if (!K.hit && K.t >= K.dur * K.hitAt) { K.hit = true; attackHit(K); }
    if (K.t >= K.dur * (AN.atkNext ? Math.min(0.8, (K.hitAt || 0.45) + 0.16) : 1)) {                      // el siguiente golpe del combo entra antes de terminar el anterior
      const nx = AN.atkNext; AN.atk = null; AN.atkNext = null;
      if (nx) startAttack(nx, nx === K.set ? K.n + 1 : 1);
    }
  } else if (AN.atkQ === 'hand') { AN.atkQ = null; startAttack('hand', 1); }
  AN.holdT = self.HM_HOLD && self.HM_HOLD() ? 1 : 0;                    // en guardia, el palo se queda en la mano
}
function foeAim(maxD) {                                               // el enemigo cercano delante del monje
  const F = FOE; if (F.down > 0 && F.downT < 1.8) return null;
  const dx = F.pos.x - pl.pos.x, dz = F.pos.z - pl.pos.z, d = Math.hypot(dx, dz), dy = F.pos.y - pl.pos.y;
  if (d > maxD || Math.abs(dy) > 1.8 || d < 1e-3) return null;
  const dot = (dx * Math.sin(pl.face) + dz * Math.cos(pl.face)) / d;
  if (dot < (d < 2 ? -0.2 : 0.35)) return null;
  return { d, dx: dx / d, dz: dz / d };
}
function startAttack(set, n) {
  if (self.HM_ATK && self.HM_ATK(set, n)) return;                       // el palo del niño (StudioHuman 5)
  if (!LEARN.combat) { learnMsg('Todavía no sabes pelear · la luz te enseñará'); AN.atkQ = null; AN.atkNext = null; return; }                     // golpe fluido: elige objetivo y técnica según la distancia y el estado del enemigo
  if (COMBAT.hurtT > 0) return;
  const air = !pl.ground, J = COMBAT.juggle && COMBAT.juggle.alive && COMBAT.juggle.st === 'air' ? COMBAT.juggle : null;
  if (air && J && Math.hypot(J.pos.x - pl.pos.x, J.pos.z - pl.pos.z) < 5) {      // combo aéreo: tres golpes y el cuarto lo azota contra el piso
    const i = pl.jugN || 0, key = i < 3 ? JUG_CHAIN[i] : 'slam'; pl.jugN = i + 1;
    startCombatAttack(defKeyOf(key), tgtOf(J), { n, juggle: true, anim: key }); return;
  }
  if (air && pl.airAtk) return;                                       // un solo ataque aéreo por salto (salvo en el combo aéreo)
  const DC = COMBAT.dodgeCtr;
  if (DC && DC.E.alive && !air && DC.E.pos.distanceTo(pl.pos) < 7) {   // tras una esquiva perfecta: contraataque fuerte
    COMBAT.dodgeCtr = null; COMBAT.ctrList = [DC.E]; DC.E.st = 'countered'; DC.E.t = 0; releaseToken(DC.E);
    startCombatAttack('counter', tgtOf(DC.E), { n, post: true }); flash('Contra tras esquiva', 'var(--spirit-hi)'); return;
  }
  const reach = combatActive() ? (FLOW.n >= 5 ? TUNE.reachHi : TUNE.reach) : 4.2;          // con combo alto vuela más lejos entre enemigos
  const T = pickTarget(COMBAT.inp, air ? 7 : reach);
  if (!air && T && !T.dummy && T.d < 2.3 && (T.dx * Math.sin(pl.face) + T.dz * Math.cos(pl.face)) < -0.35) { startCombatAttack('bkick', T, { n, noFace: true }); return; }   // enemigo pegado a la espalda: patada atrás sin girarse
  let key;
  if (air) key = 'fly';
  else if (T && T.down && !T.dummy) key = 'stomp';
  else if (T && T.d > 4.5) key = Math.random() < 0.5 ? 'kick' : 'fly';
  else { key = FLOW_CHAIN[FLOW.i++ % FLOW_CHAIN.length]; if (key === COMBAT.lastKey) key = FLOW_CHAIN[FLOW.i++ % FLOW_CHAIN.length]; }
  const chainEnd = !air && T && !T.dummy && FLOW.n >= 5 && (FLOW.n + 1) % 6 === 0;   // cada sexto golpe: remate de cadena, más pesado
  if (chainEnd) key = ['palm', 'spin', 'teep', 'upper', 'lowSweep'][Math.floor(FLOW.n / 6) % 5];
  COMBAT.lastKey = key;
  if (key === 'fly') { pl.airAtk = true; if (pl.ground) { pl.vel.y = 5.5; pl.ground = false; setState('air'); } }
  startCombatAttack(defKeyOf(key), T, { n, anim: key, chainEnd });
  if (!T) { const fx = Math.sin(pl.face), fz = Math.cos(pl.face), f = air ? 0 : ((ATKDEF[defKeyOf(key)] || {}).lunge || 2.5); pl.vel.x += fx * f; pl.vel.z += fz * f; }
}
/* ---------- esquivas: a los lados con imagen residual, dash adelante y flic-flac atrás con una mano ---------- */
function startDodge(inp, air) {
  if (!LEARN.acro) { learnMsg('Todavía no sabes esquivar'); return; }
  const m = Math.hypot(inp.x, inp.y);
  let dir = air ? 'fwd' : 'back';                 // en el aire, sin dirección: dash adelante
  if (m > 0.25) dir = Math.abs(inp.x) > Math.abs(inp.y) ? (inp.x > 0 ? 'right' : 'left') : (inp.y > 0 ? 'fwd' : 'back');
  if (m > 0.25) pl.face = Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw));   // se orienta hacia donde mira la cámara
  const vy = 0;
  const dur = air ? 0.3 : dir === 'fwd' ? 0.28 : dir === 'back' ? 0.3 : 0.32;
  pl.dodge = { dir, t: 0, dur, air: !!air }; pl.pj = null;
  pl.dodgeCd = dur + ((self.HM_SKM && self.HM_SKM.dodgeCd) || 0.15); pl.h = 1.8; pl.jbuf = 0;
  if (vy) { pl.vel.y = vy; pl.ground = false; }
  AN.ghostT = 0;
  setState('dodge', air ? 'Dash aéreo' : dir === 'back' ? 'Dash atrás' : dir === 'fwd' ? 'Dash' : 'Esquiva');
  puff(pl.pos, 4, 0.5);
}
const GHOSTS = [];
function spawnGhost() {
  if (typeof model.clone !== 'function' || GHOSTS.length > 12) return;
  const mat = new THREE.MeshBasicMaterial({ color: 0xb388eb, transparent: true, opacity: 0.42, depthWrite: false });
  const g = model.clone(true);
  g.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
  scene.add(g); GHOSTS.push({ g, mat, life: 1 });
}
function updateGhosts(dt) {
  for (let i = GHOSTS.length - 1; i >= 0; i--) {
    const G = GHOSTS[i]; G.life -= dt * 2.4; G.mat.opacity = Math.max(0, G.life) * 0.42;
    if (G.life <= 0) { scene.remove(G.g); G.mat.dispose(); GHOSTS.splice(i, 1); }
  }
}
function mirrorPose(P) {                         // pasa una pose del lado izquierdo al derecho
  const NEG = { rootZ: 1, rootSx: 1, spY: 1, spZ: 1, hdY: 1, hdZ: 1, pelY: 1, pelZ: 1 }, out = {};
  for (const k in P) {
    const last = k[k.length - 1], base = k.slice(0, -1);
    if ((last === 'L' || last === 'R') && /^(th|kn|ft|ab|tw|to|sh|sz|el|wr|fg|sy|rl|kv|cv)$/.test(base)) {
      out[base + (last === 'L' ? 'R' : 'L')] = P[k] * (/^(ab|tw|sz|sy|rl|kv)$/.test(base) ? -1 : 1);
    } else out[k] = NEG[k] ? -P[k] : P[k];
  }
  return out;
}
// el stick gradúa la velocidad: apenas movido camina, a medias trota, a fondo corre
function speedFor(m) {
  // Tanda 3.5: caminar y trotar según el tamaño del cuerpo (la tabla era de adulto: con el niño chico caminar ya era casi trotar)
  let k = 1; try { k = clamp((model.scale.x || 1) / 0.92, 0.62, 1); } catch (e) {}
  const kj = Math.sqrt(k), slow = typeof marcha2 === 'function' && marcha2() ? 0.75 : 1, T = [[0.12, 1.2 * k * slow], [0.45, 2.1 * k * slow],   // marcha natural: caminar más pausado (ciclo de ~1 s)
    [0.55, Math.min(3.7 * kj, P.speed)], [0.8, Math.min(4.4 * kj, P.speed)], [0.92, P.speed], [1.01, P.speed]];
  if (m < T[0][0]) return 0;
  for (let i = 1; i < T.length; i++) if (m <= T[i][0]) { const [a0, v0] = T[i - 1], [a1, v1] = T[i]; return lerp(v0, v1, smooth((m - a0) / (a1 - a0))); }
  return P.speed;
}
function approachH(tx, tz, a, dt) {
  const dx = tx - pl.vel.x, dz = tz - pl.vel.z, d = Math.hypot(dx, dz), m = Math.max(0, a * dt);
  if (d <= m || d < 1e-6) { pl.vel.x = tx; pl.vel.z = tz; } else { pl.vel.x += dx / d * m; pl.vel.z += dz / d * m; }
}

/* ---------- combate: enemigo de práctica que solo recibe golpes ---------- */
const HIT = { stop: 0, shake: 0 };
const FOE = (() => {
  const g = new THREE.Group(); scene.add(g);
  const mC = new THREE.MeshStandardMaterial({ color: 0x3a3f4d, roughness: 0.85 });
  const mC2 = new THREE.MeshStandardMaterial({ color: 0x7a2f2f, roughness: 0.8 });
  const mS = new THREE.MeshStandardMaterial({ color: 0x9a7356, roughness: 0.6 });
  const mM = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.5 });
  const rootF = grp(g, 0, 0.9, 0);
  ell(0.15, 0.11, 0.12, mC, 0, 0, 0, rootF);
  const torso = grp(rootF, 0, 0.06, 0);
  ell(0.145, 0.2, 0.11, mC, 0, 0.18, 0, torso);
  ell(0.19, 0.12, 0.13, mC, 0, 0.36, 0, torso);
  const band = part(new THREE.TorusGeometry(0.14, 0.025, 8, 22), mC2, 0, 0.04, 0, torso); band.rotation.x = Math.PI / 2;
  const headF = grp(torso, 0, 0.48, 0);
  part(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 12), mS, 0, -0.01, 0, headF);
  ell(0.105, 0.125, 0.115, mS, 0, 0.12, 0, headF);
  ell(0.112, 0.036, 0.12, mM, 0, 0.14, 0.004, headF);               // antifaz
  ell(0.112, 0.065, 0.115, mC2, 0, 0.21, -0.01, headF);             // pañuelo en la cabeza
  const mEye = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
  for (const sd of [1, -1]) ell(0.015, 0.009, 0.006, mEye, 0.04 * sd, 0.14, 0.12, headF, 8);
  const arm = sd => {
    const sh = grp(torso, 0.2 * sd, 0.4, 0); sh.rotation.order = 'ZXY';
    ell(0.065, 0.07, 0.065, mC, 0, -0.01, 0, sh); limb(0.052, 0.044, 0.28, mC, sh, -0.02);
    const el = grp(sh, 0, -0.31, 0); limb(0.044, 0.036, 0.25, mS, el, 0); ell(0.045, 0.05, 0.042, mS, 0, -0.29, 0, el);
    return { sh, el };
  };
  const leg = sd => {
    const hp = grp(rootF, 0.095 * sd, -0.04, 0); limb(0.085, 0.07, L1, mC, hp, 0);
    const kn = grp(hp, 0, -L1, 0); limb(0.065, 0.05, L2 - 0.03, mC, kn, 0); ell(0.05, 0.035, 0.1, mM, 0, -L2 + 0.02, 0.04, kn);
    return { hp, kn };
  };
  const A = [arm(1), arm(-1)], Lg = [leg(1), leg(-1)];
  let bar = null, bctx = null, btex = null;
  try {
    const c = document.createElement('canvas'); c.width = 128; c.height = 20; bctx = c.getContext('2d'); btex = new THREE.CanvasTexture(c);
    bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: btex, transparent: true, depthWrite: false, opacity: 0 })); bar.scale.set(1.1, 0.17, 1); scene.add(bar);
  } catch (e) { bar = null; }
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.75, 48), new THREE.MeshBasicMaterial({ color: 0xb5473a, transparent: true, opacity: 0.5, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const home = new V3(-12, 0, 18);
  ring.position.set(home.x, 0.02, home.z);
  return { g, root: rootF, torso, head: headF, A, Lg, mats: [mC, mC2, mS, mM], bar, bctx, btex, ring, home, pos: home.clone(), vel: new V3(), face: 0.08, hp: 100, max: 100,
    hitT: 0, hitSide: 0, hitBack: 0, down: 0, downT: 0, flash: 0, barT: 0, t: 0, ground: true, combo: 0, comboT: 0, walk: 0 };
})();
function drawFoeBar() {
  const c = FOE.bctx; if (!c) return;
  c.clearRect(0, 0, 128, 20); c.fillStyle = 'rgba(20,16,28,.85)'; c.fillRect(0, 0, 128, 20);
  const k = Math.max(0, FOE.hp / FOE.max); c.fillStyle = k > 0.35 ? '#ffb35c' : '#f46036'; c.fillRect(3, 3, 122 * k, 14);
  FOE.btex.needsUpdate = true;
}
drawFoeBar();
// números de daño que suben y se desvanecen
const DMGN = [];
for (let i = 0; i < 6; i++) {
  try {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const t = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); sp.scale.set(0.9, 0.45, 1); sp.visible = false; scene.add(sp);
    DMGN.push({ sp, c, t, life: 0 });
  } catch (e) {}
}
let dmgI = 0;
function dmgNum(n, p, big) {
  const D = DMGN[dmgI++ % Math.max(1, DMGN.length)]; if (!D) return;
  const g = D.c.getContext('2d'); g.clearRect(0, 0, 128, 64);
  g.font = '800 ' + (big ? 46 : 38) + 'px "Saira Condensed", sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(20,12,10,.8)';
  g.strokeText(n, 64, 48); g.fillStyle = big ? '#ffd98a' : '#fff4e6'; g.fillText(n, 64, 48); D.t.needsUpdate = true;
  D.sp.position.set(p.x + (Math.random() - 0.5) * 0.3, p.y, p.z); D.life = 1; D.sp.visible = true;
}
// chispas del impacto
const HSPARKS = [];
{
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.35, 'rgba(255,200,120,.8)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const tx = new THREE.CanvasTexture(c);
  for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.visible = false; scene.add(s); HSPARKS.push({ s, v: new V3(), life: 0, big: 1 }); }
}
let hsparkI = 0;
function hitSparks(p, n, big) {
  for (let k = 0; k < n; k++) { const S = HSPARKS[hsparkI++ % HSPARKS.length]; S.s.position.copy(p); S.v.set((Math.random() - 0.5) * 5, Math.random() * 3.5, (Math.random() - 0.5) * 5); S.life = 1; S.big = big ? 1.6 : 1; S.s.visible = true; }
}
function foeHit(K, dirX, dirZ) {
  const F = FOE, d = K.def;
  if (F.down > 0 && F.downT < 1.6 && !d.down) return false;            // en el suelo: solo los golpes fuertes cuentan
  const dm = Math.round(d.dmg * HPH[PH.i].dmg); F.hp -= dm; F.flash = 1; F.barT = 3.5; drawFoeBar();
  F.combo = F.comboT > 0 ? F.combo + 1 : 1; F.comboT = 1.2;
  const fx = Math.sin(F.face), fz = Math.cos(F.face), lx = Math.cos(F.face), lz = -Math.sin(F.face);
  F.hitBack = -(dirX * fx + dirZ * fz); F.hitSide = dirX * lx + dirZ * lz; F.hitT = 1;   // de dónde vino el golpe
  F.vel.x += dirX * d.kb; F.vel.z += dirZ * d.kb;
  const heavy = !!d.down || F.hp <= 0;
  if (heavy) { F.down = 1e-4; F.downT = 0; F.vel.x += dirX * 2; F.vel.z += dirZ * 2; F.vel.y = 2.5; F.ground = false; }
  const hp = new V3(F.pos.x - dirX * 0.25, F.pos.y + (d.kick ? 1.0 : 1.35), F.pos.z - dirZ * 0.25);
  hitSparks(hp, heavy ? 10 : 6, heavy); puff(hp, heavy ? 4 : 2, 0.3);
  dmgNum(String(dm), new V3(F.pos.x, F.pos.y + 2.0, F.pos.z), heavy);
  HIT.stop = heavy ? 0.1 : 0.055; HIT.shake = Math.max(HIT.shake, heavy ? 0.22 : 0.1);
  sfx('land', heavy ? 0.5 : 0.3); addXP(heavy ? 6 : 3);
  if (F.combo >= 3 && F.combo % 3 === 0) flash('Combo x' + F.combo, '#ffb35c');
  if (F.hp <= 0) flash('¡Derribado!', '#ffb35c');
  return true;
}
function updateFoe(dt, now) {
  const F = FOE; F.t += dt; F.comboT -= dt;
  const rr = 0.35;
  const blocked = (x, z) => boxes.some(b => b.id && x + rr > b.min.x && x - rr < b.max.x && z + rr > b.min.z && z - rr < b.max.z && F.pos.y + 1.7 > b.min.y && F.pos.y + 0.3 < b.max.y);
  const nx = F.pos.x + F.vel.x * dt, nz = F.pos.z + F.vel.z * dt;
  if (!blocked(nx, F.pos.z)) F.pos.x = nx; else F.vel.x *= -0.3;
  if (!blocked(F.pos.x, nz)) F.pos.z = nz; else F.vel.z *= -0.3;
  let top = -2; for (const b of boxes) if (F.pos.x + rr > b.min.x && F.pos.x - rr < b.max.x && F.pos.z + rr > b.min.z && F.pos.z - rr < b.max.z && b.max.y <= F.pos.y + 0.05 && b.max.y > top) top = b.max.y;
  if (!F.ground || F.pos.y > top + 0.01) { F.vel.y -= P.grav * dt; F.pos.y += F.vel.y * dt; }
  if (F.pos.y <= top) { if (!F.ground && F.vel.y < -4) puff(F.pos, 4, 0.6); F.pos.y = top; F.vel.y = 0; F.ground = true; } else F.ground = false;
  const fr = Math.exp(-dt * (F.ground ? 5.5 : 0.8)); F.vel.x *= fr; F.vel.z *= fr;
  if (F.pos.y < -10) { F.pos.copy(F.home); F.vel.set(0, 0, 0); }
  // se queda en el suelo un rato y se levanta; si se quedó sin vida, vuelve con la vida llena
  if (F.down > 0) { F.downT += dt; if (F.downT > 2.2) { F.down = 0; if (F.hp <= 0) { F.hp = F.max; drawFoeBar(); F.barT = 2; } } }
  // pasivo: te mira cuando estás cerca y vuelve despacio a su lugar
  const dx = pl.pos.x - F.pos.x, dz = pl.pos.z - F.pos.z, dist = Math.hypot(dx, dz);
  F.walk = 0;
  if (!F.down && F.hitT < 0.3) {
    if (dist < 12) { let d = Math.atan2(dx, dz) - F.face; d = Math.atan2(Math.sin(d), Math.cos(d)); F.face += d * Math.min(1, dt * 3); }
    const hx = F.home.x - F.pos.x, hz = F.home.z - F.pos.z, hd = Math.hypot(hx, hz);
    if (hd > 0.6 && F.ground && F.comboT < -1) { F.pos.x += hx / hd * Math.min(hd, 1.2 * dt); F.pos.z += hz / hd * Math.min(hd, 1.2 * dt); F.walk = 1; }
  }
  F.hitT = Math.max(0, F.hitT - dt * 3); F.flash = Math.max(0, F.flash - dt * 6); F.barT -= dt;
  // pose: guardia que respira, retrocede al recibir y cae si el golpe es fuerte
  const b = Math.sin(F.t * 2.2), h = smooth(F.hitT), wk = F.walk ? Math.sin(F.t * 9) : 0;
  let dn = 0; if (F.down > 0) dn = F.downT < 1.6 ? smooth(F.downT / 0.35) : 1 - smooth((F.downT - 1.6) / 0.6);
  const fall = F.hitBack >= 0 ? -1 : 1;                                // cae de espaldas si el golpe vino de frente
  F.g.position.copy(F.pos); F.g.rotation.y = F.face;
  F.root.rotation.x = lerp(0.06 - 0.32 * h * F.hitBack, fall * 1.45, dn); F.root.rotation.z = -0.3 * h * F.hitSide * (1 - dn);
  F.root.position.y = lerp(0.88 + 0.012 * b - 0.06 * h, 0.22, dn);
  F.torso.rotation.x = 0.08 - 0.25 * h * F.hitBack + 0.2 * dn * fall; F.torso.rotation.z = -0.2 * h * F.hitSide;
  F.head.rotation.x = -0.45 * h * F.hitBack; F.head.rotation.z = -0.3 * h * F.hitSide;
  const [aL, aR] = F.A, [lL, lR] = F.Lg, gu = 1 - Math.max(h, dn);
  aL.sh.rotation.x = lerp(0.1, -0.9, gu) - 0.8 * h * (1 - dn); aL.sh.rotation.z = 0.2 + 0.6 * h + 0.9 * dn; aL.el.rotation.x = lerp(-0.3, -1.9, gu);
  aR.sh.rotation.x = lerp(0.1, -0.7, gu) - 0.6 * h * (1 - dn); aR.sh.rotation.z = -0.2 - 0.6 * h - 0.9 * dn; aR.el.rotation.x = lerp(-0.3, -1.95, gu);
  lL.hp.rotation.x = -0.25 * (1 - dn) + 0.35 * wk; lL.kn.rotation.x = 0.4 * (1 - dn) + 0.3 * Math.max(0, wk) + 0.5 * dn;
  lR.hp.rotation.x = 0.1 * (1 - dn) - 0.35 * wk; lR.kn.rotation.x = 0.3 * (1 - dn) + 0.3 * Math.max(0, -wk) + 0.2 * dn;
  lL.hp.rotation.z = 0.12; lR.hp.rotation.z = -0.12;
  const fl = F.flash; for (const m of F.mats) if (m.emissive && typeof m.emissive.setRGB === 'function') m.emissive.setRGB(0.9 * fl, 0.35 * fl, 0.15 * fl);
  if (F.bar) { F.bar.position.set(F.pos.x, F.pos.y + 2.15 - 1.3 * dn, F.pos.z); F.bar.material.opacity = clamp(F.barT, 0, 1) * 0.95; }
  F.ring.material.opacity = 0.32 + 0.14 * Math.sin(now * 2);
  // no se puede atravesar
  if (!F.down) {
    const ex = pl.pos.x - F.pos.x, ez = pl.pos.z - F.pos.z, ed = Math.hypot(ex, ez), dy = pl.pos.y - F.pos.y;
    if (ed < 0.72 && ed > 1e-4 && dy > -1.6 && dy < 1.6) { pl.pos.x = F.pos.x + ex / ed * 0.72; pl.pos.z = F.pos.z + ez / ed * 0.72; }
  }
  for (const D of DMGN) { if (D.life <= 0) continue; D.life -= dt * 1.3; D.sp.position.y += dt * 0.9; D.sp.material.opacity = clamp(D.life * 1.6, 0, 1); if (D.life <= 0) D.sp.visible = false; }
  for (const S of HSPARKS) { if (S.life <= 0) continue; S.life -= dt * 3.2; S.v.y -= 9 * dt; S.s.position.addScaledVector(S.v, dt); const sc = 0.25 * S.big * Math.max(0, S.life) + 0.05; S.s.scale.set(sc, sc, sc); S.s.material.opacity = Math.max(0, S.life); if (S.life <= 0) S.s.visible = false; }
}
// plataformas flotantes: cristal de energía debajo y un brillo suave
const FLOATFX = FLOATS.map(F => {
  const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0xc9b4ff, emissive: 0x6a4cff, emissiveIntensity: 0.9, flatShading: true }));
  cr.position.set(F.x, F.y - 0.5, F.z); scene.add(cr);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xb9a2ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 }));
  gl.position.set(F.x, F.y - 0.25, F.z); gl.scale.set(F.w * 1.3, 0.8, 1); scene.add(gl);
  return { F, cr, gl };
});
function updateFloats(dt, now) {
  for (const X of FLOATFX) { X.cr.rotation.y += dt * 1.2; X.cr.position.y = X.F.y - 0.5 + Math.sin(now * 1.6 + X.F.ph) * 0.08; X.gl.material.opacity = 0.26 + 0.1 * Math.sin(now * 2 + X.F.ph); }
}
