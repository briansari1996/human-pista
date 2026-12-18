/* ---------- ruta y HUD ---------- */
const run = { next: 0, time: 0, started: false, done: false, best: null };
try { const b = parseFloat(localStorage.getItem('pk-best')); if (b > 0) run.best = b; } catch (e) {}
function fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); }
function refreshOrbs() {
  ROUTE.forEach((r, i) => {
    const taken = i < run.next, next = i === run.next;
    r.el.className = 'orb' + (taken ? ' on' : '') + (next && !run.done ? ' next' : '');
    r.g.visible = !taken; r.beam.visible = next;
    r.core.material.emissiveIntensity = next ? 1.1 : 0.35;
  });
  $('#best').textContent = 'Mejor: ' + (run.best ? fmt(run.best) : '—');
}
function resetRun() {
  pl.pj = null; pl.cl = null; pl.sideDodge = null;
  NECK.beads.forEach(b => { b.init = false; }); if (AN.atk) AN.atk = null; AN.atkQ = false;
  pl.pos.copy(START); pl.vel.set(0, 0, 0); pl.h = 1.8; pl.face = 0; setState('idle'); pl.lastWall = -1;
  cam.yaw = Math.PI; cam.pitch = 0.32; cam.cur.set(0, 1.7, 0);
  run.next = STORY.seedsTaken(); run.time = 0; run.started = false; run.done = run.next >= ROUTE.length;
  $('#done').hidden = true; refreshOrbs();
}
let toastT = 0;
function flash(txt, color) { const t = $('#toast'); t.textContent = txt; t.style.color = color || 'var(--ink)'; t.classList.add('show'); toastT = 0.8; }
// experiencia: se gana con el parkour, los orbes y los golpes
const XP = { lvl: 1, xp: 0 };
try { Object.assign(XP, JSON.parse(localStorage.getItem('pk-xp') || '{}')); } catch (e) {}
const xpNeed = l => 100 + l * 50;
const XP_STATE = { wallrun: 10, climb: 5, wallclimb: 4, slide: 4, dodge: 3, roll: 2 };
let xpPopT = 0, xpPopN = 0;
function addXP(n) {
  n = Math.max(0, Math.round(n * (self.HM_XP || 1)));                    // StudioHuman: multiplicador de experiencia
  XP.xp += n; xpPopN += n; xpPopT = 1.2;
  while (XP.xp >= xpNeed(XP.lvl)) { XP.xp -= xpNeed(XP.lvl); XP.lvl++; flash('¡Nivel ' + XP.lvl + '!', 'var(--accent)'); setTimeout(() => phaseCheck(false), 1200); }
  try { localStorage.setItem('pk-xp', JSON.stringify(XP)); } catch (e) {}
  drawXP();
}
function drawXP() {
  $('#xpLvl').textContent = 'Nv ' + XP.lvl + (typeof PH === 'object' ? ' · ' + HPH[PH.i].name : ''); $('#xpNum').textContent = XP.xp + ' / ' + xpNeed(XP.lvl);
  $('#xpFill').style.width = (XP.xp / xpNeed(XP.lvl) * 100).toFixed(1) + '%';
  const pp = $('#xpPop'); if (xpPopN) pp.textContent = '+' + xpPopN + ' EXP'; pp.classList.toggle('show', xpPopT > 0);
}
/* ---------- fases del protagonista: de niño a ser espíritu, según el nivel (cambio físico y de poder) ---------- */
const HPH = [
  { name: 'Niño',        lv: 1,  sc: 0.57, head: 1.52, mus: 0, hair: 1,   beads: false, pants: 0x5f8a58, band: 0xb3382c, bandE: 0,   sp: 0.88, jp: 0.9,  dmg: 0.6,  aura: 0 },
  { name: 'Aprendiz',    lv: 5,  sc: 0.76, head: 1.24, mus: 0.35, hair: 0.7, beads: false, pants: 0x8a6a42, band: 0xc23a2c, bandE: 0,   sp: 0.93, jp: 0.94, dmg: 0.8,  aura: 0 },
  { name: 'Joven monje', lv: 10, sc: 0.9,  head: 1.08, mus: 0.7, hair: 0,   beads: true,  pants: 0xbf6e2b, band: 0xc8302a, bandE: 0,   sp: 0.97, jp: 0.97, dmg: 1,    aura: 0 },
  { name: 'Maestro',     lv: 15, sc: 1,    head: 1,    hair: 0,   beads: true,  pants: 0xbf6e2b, band: 0x9e1f22, bandE: 0.12, sp: 1,   jp: 1,    dmg: 1.25, aura: 0.35 },
  { name: 'Ser espíritu', lv: 20, sc: 1.03, head: 1,   hair: 0,   beads: true,  pants: 0xbf6e2b, band: 0x9ffff2, bandE: 1,   sp: 1.06, jp: 1.07, dmg: 1.6,  aura: 1, spirit: true, glide: true }
];
const PH = { i: -1, force: 0, sc: 1, hd: 1, t: 0, ghostT: 0 };
try { PH.force = +(localStorage.getItem('pk-phase') || 0) || 0; } catch (e) {}
// pañoleta: banda alrededor de la cabeza, nudo atrás y dos puntas que ondean
const mBand = new THREE.MeshStandardMaterial({ color: 0xb3382c, roughness: 0.75, emissive: 0x000000 });
const mHairK = new THREE.MeshStandardMaterial({ color: 0x17110f, roughness: 0.55 });
const BAND = (() => {
  const band = part(new THREE.TorusGeometry(0.119, 0.021, 8, 30), mBand, 0, 0.19, 0, head); band.rotation.x = Math.PI / 2 - 0.12; band.scale.set(1, 1.07, 1.25);
  const knot = ell(0.036, 0.03, 0.026, mBand, 0, 0.2, -0.128, head, 12);                    // nudo
  const tails = [-1, 1].map(sd => {
    const g = grp(head, 0.018 * sd, 0.2, -0.14);
    const a = part(new THREE.BoxGeometry(0.04, 0.13, 0.008), mBand, 0, -0.065, 0, g);
    const g2 = grp(g, 0, -0.13, 0); part(new THREE.BoxGeometry(0.034, 0.11, 0.007), mBand, 0, -0.055, 0, g2);
    return { g, g2, sd, a: 0.3, v: 0, b: 0, bv: 0 };
  });
  const hair = grp(head, 0, 0, 0);                                                            // pelo de niño bajo la pañoleta
  ell(0.122, 0.1, 0.132, mHairK, 0, 0.2, -0.01, hair, 18);
  ell(0.1, 0.04, 0.05, mHairK, 0, 0.205, 0.095, hair, 14);                                    // flequillo
  for (const sd of [1, -1]) ell(0.03, 0.06, 0.05, mHairK, 0.105 * sd, 0.15, -0.01, hair, 10);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0x9ffff2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  aura.scale.set(2.2, 2.8, 1); scene.add(aura);
  return { band, knot, tails, hair, aura, on: false, show(v) { this.on = !!v; band.visible = knot.visible = this.on; for (const T of tails) T.g.visible = this.on; } };
})();
BAND.show(false);
const PH_MATS = [mSkin, mSkinDk, mPants, mPantsS, mSash, mCloth].map(m => ({ m, c: m.color && m.color.getHex ? m.color.getHex() : 0 }));
function phaseIdx() { if (PH.force > 0) return PH.force - 1; return 0; let i = 0; HPH.forEach((f, k) => { if (XP.lvl >= f.lv) i = k; }); return i; }
function phaseStats() { const f = HPH[Math.max(0, PH.i)], K = self.HM_SKM || {}; P.speed = PS.speed * f.sp * (K.speed || 1); P.jump = PS.jump * f.jp * (K.jump || 1); P.grav = PS.grav; P.wr = PS.wr * (K.wr || 1); P.sens = PS.sens; }
function phaseApply(i, quiet) {
  const f = HPH[i], up = i > PH.i, first = PH.i < 0; PH.i = i;
  if (first) { PH.sc = f.sc; PH.hd = f.head; try { model.scale.setScalar(PH.sc); } catch (e) {} }                          // al cargar, el niño ya parte con su tamaño (antes se veía encogerse de adulto a niño)
  try {
    mPants.color.setHex(f.pants); mPantsS.color.setHex(f.pants);
    mBand.color.setHex(f.band); if (mBand.emissive) { mBand.emissive.setHex(f.band); mBand.emissiveIntensity = f.bandE; }
    for (const { m, c } of PH_MATS) {
      const sp = !!f.spirit;
      if (m.transparent !== sp) { m.transparent = sp; m.needsUpdate = true; }
      m.opacity = sp ? 0.8 : 1;
      if (m !== mPants && m !== mPantsS && m.color) m.color.setHex(c);
      if (m.emissive) { m.emissive.setHex(sp ? 0x4a3aa0 : 0x000000); m.emissiveIntensity = sp ? 0.55 : 1; }
    }
  } catch (e) {}
  BAND.hair.visible = f.hair > 0; BAND.hair.scale.set(1, 0.6 + 0.4 * f.hair, 1);
  NECK.beads.forEach(b => { b.m.visible = f.beads; });
  phaseStats(); drawXP(); if (self.HM_PHASE) { try { self.HM_PHASE(i); } catch (e) {} }
  const o = $('#oPhase'); if (o) o.textContent = PH.force ? f.name : 'según nivel (' + f.name + ')';
  if (!quiet) {
    PH.t = 1.4; flash((up ? 'Evoluciona: ' : 'Fase: ') + f.name, '#9ffff2');
    try { sparkBurst(pl.pos.x, pl.pos.y + 1, pl.pos.z, 0x9ffff2, 34); ringPulse(pl.pos.x, pl.pos.y, pl.pos.z, 0.3, 3.4, 1.2, 0xb388eb, 0.75); chime(523, 0.09); chime(784, 0.08, 0.16); chime(1047, 0.07, 0.32); } catch (e) {}
  }
}
function phaseCheck(quiet) { const i = phaseIdx(); if (i !== PH.i) phaseApply(i, quiet); }
function updatePhase(dt, now) {
  const f = HPH[PH.i], hs = Math.hypot(pl.vel.x, pl.vel.z);
  PH.sc += (f.sc - PH.sc) * Math.min(1, dt * 2.5); PH.hd += (f.head - PH.hd) * Math.min(1, dt * 2.5);
  model.scale.setScalar(PH.sc); { const hs = self.HM_HEADS; if (hs) head.scale.set(PH.hd * hs.x, PH.hd * hs.y, PH.hd * hs.z); else head.scale.setScalar(PH.hd); }
  // puntas de la pañoleta: el viento las levanta al correr y al caer, y flamean
  const wind = clamp(hs * 0.11, 0, 1.25) + clamp(-pl.vel.y * 0.05, -0.25, 0.6);
  for (const T of BAND.tails) {
    const fl = Math.sin(now * 15 + T.sd * 1.7) * 0.14 * clamp(hs / 5, 0.15, 1);
    T.v += ((0.22 + wind + fl - T.a) * 70 - T.v * 9) * dt; T.a += T.v * dt;
    T.bv += ((wind * 0.45 + fl * 1.6 - T.b) * 90 - T.bv * 10) * dt; T.b += T.bv * dt;
    T.g.rotation.x = T.a; T.g.rotation.z = T.sd * (0.18 + 0.1 * fl); T.g2.rotation.x = T.b;
  }
  // aura y estela: más fuerte en las fases altas y al evolucionar
  PH.t = Math.max(0, PH.t - dt);
  const A = BAND.aura, k = f.aura * (0.22 + 0.06 * Math.sin(now * 3)) + 0.7 * Math.sin(Math.PI * Math.min(1, PH.t / 1.4));
  A.visible = k > 0.01; A.material.opacity = Math.max(0, k); A.position.set(pl.pos.x, pl.pos.y + 0.95 * PH.sc, pl.pos.z); A.scale.set(2.2 * PH.sc, 2.8 * PH.sc, 1);
  if (f.spirit && hs > 5.5 && (PH.ghostT -= dt) <= 0) { PH.ghostT = 0.11; spawnGhost(); }
}
{ const sl = $('#sPhase'); if (sl) { sl.value = PH.force; sl.addEventListener('input', e => { PH.force = +e.target.value; try { localStorage.setItem('pk-phase', String(PH.force)); } catch (_) {} phaseCheck(false); }); } }
phaseCheck(true);
drawXP();
const LABEL = { climb: 'Parkour', runcharge: 'Cargando', dodge: 'Esquivar', charge: 'Cargar salto', prejump: 'Saltar', skid: 'Frenar', idle: 'Quieto', run: 'Correr', air: 'En el aire', wallrun: 'Wall-run', wallclimb: 'Subir pared', climb: 'Trepar', slide: 'Deslizar', roll: 'Rodar', wallslide: 'Resbalar en pared' };

/* ---------- simulación ---------- */
const tmpWish = new V3();
function update(dt) {
  const inp = readInput();
  if (TL.on) { tallerTick(dt); return; }                   // taller abierto: el monje queda congelado en la pose que editas
  updateAttack(dt, inp);
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  tmpWish.set(rx * inp.x + fx * inp.y, 0, rz * inp.x + fz * inp.y);
  let mag = Math.min(1, tmpWish.length()); if (mag > 0.001) tmpWish.normalize();
  pl.wantMove = mag > 0.15 || inp.jump; pl.wantMag = mag;
  const wish = tmpWish;
  pl.jbuf = inp.jump ? 0.14 : pl.jbuf - dt;
  pl.sbuf = inp.slide ? 0.25 : pl.sbuf - dt;
  if (AN.rising && AN.sitT > 0.45) { mag = 0; tmpWish.set(0, 0, 0); pl.jbuf = 0; pl.sbuf = 0; }   // desde sentado: se impulsa y sale corriendo apenas tiene los pies debajo
  pl.dodgeCd = (pl.dodgeCd || 0) - dt; pl.slowT = (pl.slowT || 0) - dt;
  pl.wjCd -= dt; pl.coyote -= dt; pl.hitT -= dt; if (pl.hitT <= 0) pl.hitSpeed = 0;
  pl.t += dt;
  const g = P.grav;
  let hs = Math.hypot(pl.vel.x, pl.vel.z);

  if (pl.state === 'climb') {
    const C = pl.cl; C.t += dt; const u = Math.min(1, C.t / C.dur);
    pl.pos.copy(traversePos(C, u));
    if (u >= 1) {
      pl.pos.copy(C.ct); pl.vel.copy(C.n).multiplyScalar(-C.exitSp);
      const gu = topUnder(pl.pos.x, pl.pos.z, pl.pos.y + 0.05);
      pl.ground = pl.pos.y - gu.y < 0.06; pl.lastWall = -1;
      if (!pl.ground) setState('air'); else if (pl.wantMove) setState('run'); else { pl.vel.multiplyScalar(0.3); setState('idle'); }
      AN.land = C.kind === 'kong' || C.kind === 'dash' || C.kind === 'reverse' ? 0.45 : 0.25; puff(pl.pos, 3, 0.4); pl.cl = null;
    }
    return;
  }

  if (pl.state === 'dodge') {
    const D = pl.dodge; D.t += dt; const u = clamp(D.t / D.dur, 0, 1);
    if ((D.dir === 'left' || D.dir === 'right') && !D.air && pl.jbuf > 0 && D.t > 0.05) cartwheel(D.dir);   // esquiva lateral + salto: voltereta lateral
    else {
    const fx = Math.sin(pl.face), fz = Math.cos(pl.face), lx = Math.cos(pl.face), lz = -Math.sin(pl.face);
    {
      const spd = ((D.dir === 'fwd' ? 18 : D.dir === 'back' ? 14.5 : 16.5) * (D.air ? 1.12 : 1) * (combatActive() ? TUNE.dodge : 1)) * Math.pow(1 - u, 1.7) + 1.4;   // dash más largo
      const dx = D.dir === 'fwd' ? fx : D.dir === 'back' ? -fx : D.dir === 'left' ? lx : -lx, dz = D.dir === 'fwd' ? fz : D.dir === 'back' ? -fz : D.dir === 'left' ? lz : -lz;
      pl.vel.x = dx * spd; pl.vel.z = dz * spd;
    }
    if (D.air) pl.vel.y = lerp(pl.vel.y, 0.6, 1 - Math.exp(-dt * 18)); else pl.vel.y -= g * dt;   // en el aire queda suspendido durante el dash
    if (D.t >= D.dur) {
      pl.sideDodge = (D.dir === 'left' || D.dir === 'right') && !D.air ? { dir: D.dir, t: 0.22 } : null;
      if (D.air) { pl.vel.x *= 0.55; pl.vel.z *= 0.55; }
      else if (D.dir === 'fwd') { pl.vel.x = fx * P.speed * 0.9; pl.vel.z = fz * P.speed * 0.9; } else { pl.vel.x *= 0.25; pl.vel.z *= 0.25; }
      if (pl.ground) { AN.land = 0.3; pl.slowT = 0.25; }                              // termina con una pequeña frenada suave
      setState(pl.ground ? (Math.hypot(pl.vel.x, pl.vel.z) > 0.4 ? 'run' : 'idle') : 'air');
    } else if (D.t >= D.dur && !pl.ground) setState('air');
    }
  } else if (pl.ground) {
    if (pl.state === 'slide') {
      const sp = Math.max(0, hs - 4.5 * dt);
      let dx = hs > 0.01 ? pl.vel.x / hs : Math.sin(pl.face), dz = hs > 0.01 ? pl.vel.z / hs : Math.cos(pl.face);
      if (mag > 0) { dx += wish.x * 1.6 * dt; dz += wish.z * 1.6 * dt; const l = Math.hypot(dx, dz); dx /= l; dz /= l; }
      pl.vel.x = dx * sp; pl.vel.z = dz * sp;
      if (Math.random() < 0.5) puff(pl.pos, 1, 0.4);
      if ((sp < 3.2 || pl.t > 1.0) && canStand()) { pl.h = 1.8; if (sp > 0.3) AN.start = 0.6; setState(sp > 0.3 ? 'run' : 'idle'); }   // se levanta con impulso
    } else if (pl.state === 'skid') {
      // derrape: frena con el pie adelante; si empujas hacia atrás, gira en seco y sale disparado
      const vx = hs > 0.01 ? pl.vel.x / hs : 0, vz = hs > 0.01 ? pl.vel.z / hs : 0;
      const dotw = mag > 0.2 ? wish.x * vx + wish.z * vz : 0;
      if (mag > 0.2 && dotw > 0.3) setState('run');
      else {
        const sp = Math.max(0, hs - 26 * dt); pl.vel.x = vx * sp; pl.vel.z = vz * sp;
        if (Math.random() < 0.7) puff(pl.pos.clone().add(new V3(Math.sin(pl.face) * 0.4, 0, Math.cos(pl.face) * 0.4)), 1, 0.2);
        if (sp < 1.8) {
          if (mag > 0.2) { pl.vel.x = wish.x * 4; pl.vel.z = wish.z * 4; AN.start = 1; setState('run'); }
          else setState('idle');
        }
      }
    } else {
      if (AN.petT > 0 && mag > 0.3) { AN.petT = 0; AN.start = 1; }                     // se levanta de acariciar y sale corriendo
      if (AN.land > 0.6 && mag > 0.3 && pl.state === 'idle') AN.start = Math.max(AN.start, AN.land);   // desde el aterrizaje agachado
      const tgt = (pl.state === 'charge' || AN.petT > 0 || (pl.state === 'prejump' && hs < 2)) ? 0 : Math.min(speedFor(mag), pl.guard ? 4.2 : 99) * (AN.atk ? 0.3 : 1);   // en guardia se desplaza a paso de combate
      const slowing = mag > 0.12 && tgt < hs - 1;                       // pasa de correr a trotar o caminar: frena en un cuarto de segundo
      const a = AN.atk ? 12 : pl.slowT > 0 ? 6 : pl.state === 'roll' ? 25 : slowing ? 15 : (mag > 0 ? (AN.start > 0.7 ? 24 : 60) : 45);   // primeros 0,2 s: carga el impulso
      if (pl.state === 'run' && hs > P.speed * 0.72 && pl.t > 0.25 && !pl.guard && !AN.atk) {
        const dotw = mag > 0.2 ? (wish.x * pl.vel.x + wish.z * pl.vel.z) / hs : 1;
        if (mag < 0.15 || dotw < -0.5) { setState('skid'); }
      }
      if (pl.state === 'roll' && hs > tgt) approachH(pl.vel.x, pl.vel.z, 0, dt);
      else approachH(wish.x * tgt, wish.z * tgt, a, dt);
      if (pl.state === 'roll') { if (pl.t > 0.42) setState('run'); }
      else if (pl.sbuf > 0 && pl.dodgeCd <= 0) {
        pl.sbuf = 0;
        const fwdIn = mag > 0.2 && hs > 0.1 ? (wish.x * pl.vel.x + wish.z * pl.vel.z) / hs : 1;
        if ((pl.state === 'run' || pl.state === 'runcharge') && hs > P.speed * 0.6 && fwdIn > 0.5) { pl.h = 0.95; const k = Math.max(hs, P.speed * 1.15) / hs; pl.vel.x *= k; pl.vel.z *= k; setState('slide'); puff(pl.pos, 4, 0.5); sfx('slide', 0.18); }
        else startDodge(inp);                                         // quieto o cambiando de dirección: esquiva
      }
      else if (pl.state !== 'skid' && pl.state !== 'prejump' && pl.state !== 'charge' && pl.state !== 'runcharge') setState(hs > 0.4 ? 'run' : 'idle');
      // valla baja: subir al vuelo
      if (pl.state === 'run' && mag > 0.5 && hs > 2.6 && !pl.guard && !AN.atk) { const A = probeAhead(wish, 0.55 + hs * 0.13); if (A && tryVault(A, hs, A.d)) return; }   // ve la valla antes y la pasa sin frenar
      if (pl.state !== 'skid' && (pl.state === 'run' || pl.state === 'idle') && mag > 0.5 && !AN.atk) {
        const w = probeWall();
        if (w && -wish.dot(w.n) > 0.5) { const dh = w.box.max.y - pl.pos.y; if (dh <= 1.45 ? tryVault(w, hs, 0) : (hs > 3 && dh <= 2.45 && tryMantle(w, 2.45, 0.6))) return; }   // muro mediano: sube corriendo y se agarra del borde
      }
    }
    if (pl.sideDodge) { pl.sideDodge.t -= dt; if (pl.sideDodge.t <= 0) pl.sideDodge = null; else if (pl.jbuf > 0 && pl.state !== 'dodge') cartwheel(pl.sideDodge.dir); }
    if (pl.state === 'prejump') { if (pl.t >= pl.prepT) { if (inp.jumpHeld && hs < 2) { pl.chg = 0; setState('charge'); } else jump(false); } }
    else if (pl.state === 'charge') {                                // mantener quieto: carga el salto
      pl.chg = clamp(pl.t / 0.75, 0, 1);
      if (mag > 0.2) { pl.aim.copy(wish); pl.aimMag = mag; } else pl.aimMag = 0;
      if (pl.chg > 0.6 && Math.random() < 0.15) puff(pl.pos, 1, 0.8);
      if (!inp.jumpHeld) chargedJump();
    }
    else if (pl.jbuf > 0 && pl.state === 'slide') { if (canStand()) { jump(true); pl.jumped = false; pl.vel.y = P.jump * 0.72; AN.flipDur = airTimeFor(pl.vel.y) * 0.88; AN.flipT = 1e-4; addXP(12); } }   // sale de la barrida con voltereta
    else if (pl.state === 'runcharge') {                            // corriendo con el salto apretado: carga sin dejar de correr
      pl.chg = clamp(pl.t / 0.8, 0, 1);
      if (!inp.jumpHeld) { if (pl.t < 0.14) { jump(false); pl.jumped = false; } else runChargedJump(); }
    }
    else if (pl.jbuf > 0 && pl.state === 'run' && hs > P.speed * 0.5) { pl.jbuf = 0; pl.chg = 0; setState('runcharge'); }
    else if (pl.jbuf > 0) { pl.jbuf = 0; pl.prepT = hs > 4 ? 0.05 : 0.085; setState('prejump'); }   // se agacha un instante antes de saltar
    pl.vel.y -= g * dt;
  } else if (pl.pj) {
    // salto preciso: sigue el arco calculado hasta el borde
    const J = pl.pj; J.t += dt; const u = Math.min(1, J.t / J.T);
    const x = lerp(J.s.x, J.e.x, u), z = lerp(J.s.z, J.e.z, u), y = J.s.y + J.Dy * u + 4 * J.hh * u * (1 - u);
    pl.vel.set((x - pl.pos.x) / dt, (y - pl.pos.y) / dt, (z - pl.pos.z) / dt);
    if (u >= 1) {
      pl.pj = null;
      if (J.ledge) {
        pl.pos.set(x, y, z); const top = J.box.max.y, ct = pl.pos.clone().addScaledVector(J.n, -(pl.r * 2 + 0.25)); ct.y = top + 0.01;
        if (freeAt(ct.x, ct.y, ct.z, 1.8)) { startTraverse('ledge', { box: J.box, n: J.n }, pl.pos, ct, top + 0.05, 0.62, 3, 'Trepar cornisa'); return; }
        pl.vel.set(0, -1, 0);
      } else pl.vel.y = Math.min(pl.vel.y, -1.5);
    }
    if (pl.sbuf > 0 && (pl.airDash || 0) > 0 && pl.dodgeCd <= 0 && AN.flipT === 0) { pl.sbuf = 0; pl.airDash--; startDodge(inp, true); }
    else if (pl.jbuf > 0 && pl.trick && AN.flipT === 0 && !(AN.spinT > 0) && !(AN.sideT > 0) && !AN.trk) doTrick(inp);
  } else {
    if (!['air', 'wallslide', 'wallrun', 'wallclimb'].includes(pl.state)) setState('air');
    const w = probeWall();
    // cerca de un muro alto corriendo en paralelo: se pega a él para correr por la pared
    if (!w && pl.state === 'air' && pl.wjCd <= 0 && pl.vel.y > -5) {
      const w2 = probeWall(0.85);
      if (w2 && w2.box.id !== pl.lastWall && w2.box.max.y - pl.pos.y > 1.5) {
        const tx = -w2.n.z, tz = w2.n.x, along = Math.abs(pl.vel.x * tx + pl.vel.z * tz), into = -(pl.vel.x * w2.n.x + pl.vel.z * w2.n.z);
        if (along > 4.5 && into < 3) { const k = (3 - into) * Math.min(1, dt * 8); pl.vel.x -= w2.n.x * k; pl.vel.z -= w2.n.z * k; }
      }
    }
    if (pl.state === 'wallrun') {
      if (!w || w.n.dot(pl.wallN) < 0.9 || pl.t >= P.wr) {
        if (w && pl.t >= P.wr) { pl.vel.x += w.n.x * 2; pl.vel.z += w.n.z * 2; }
        else if (!w && pl.t > 0.12) { pl.vel.y = Math.max(pl.vel.y, 4.2); pl.vel.x += pl.wallT.x * 1.2; pl.vel.z += pl.wallT.z * 1.2; AN.airStyle = 'leap'; flash('Salto final'); }   // se acaba el muro: salta hacia adelante en vez de caer
        setState('air');
      } else {
        pl.vel.x = pl.wallT.x * pl.wrSpeed - w.n.x; pl.vel.z = pl.wallT.z * pl.wrSpeed - w.n.z;
        pl.vel.y -= g * (0.08 + 0.4 * (pl.t / P.wr)) * dt;
        if (Math.random() < 0.35) puff(pl.pos.clone().addScaledVector(w.n, -0.35).setY(pl.pos.y + 0.3), 1, 0.2);
        if (pl.jbuf > 0) wallJump(w, true);
        else if (pl.vel.y < 1 && -wish.dot(w.n) * mag > 0.6 && tryMantle(w, 2.3, 0.38, 'Trepar')) return;
      }
    } else if (pl.state === 'wallclimb') {
      if (!w || pl.t > 0.5) setState('air');
      else {
        pl.vel.x = -w.n.x; pl.vel.z = -w.n.z; pl.vel.y -= g * 0.55 * dt;
        if (tryMantle(w, 2.3, 0.36, 'Trepar')) return;
        if (pl.jbuf > 0) wallJump(w, false);
      }
    }
    if (pl.state === 'air' && pl.sbuf > 0 && (pl.airDash || 0) > 0 && pl.dodgeCd <= 0 && AN.flipT === 0) { pl.sbuf = 0; pl.airDash--; startDodge(inp, true); }   // dash aéreo (uno por salto)
    if (pl.state === 'air' || pl.state === 'wallslide') {
      const tgt = Math.max(P.speed, hs) * mag;
      if (mag > 0) approachH(wish.x * tgt, wish.z * tgt, 16, dt);
      const hang = pl.state === 'air' && Math.abs(pl.vel.y) < 3.5 ? 0.55 : 1;   // flota un instante en la cima (y durante la patada con bastón)
      pl.vel.y -= g * hang * dt;
      if (pl.jumped && !inp.jumpHeld && pl.vel.y > 0) pl.vel.y -= g * 1.5 * dt;
      if (pl.vel.y < 0) pl.jumped = false;
      if (HPH[PH.i].glide && inp.jumpHeld && pl.state === 'air' && pl.vel.y < -1.6) pl.vel.y = lerp(pl.vel.y, -1.6, 1 - Math.exp(-dt * 10));   // ser espíritu: flota al mantener salto
      let sliding = false;
      if (w) {
        const into = -wish.dot(w.n) * mag;
        const tall = w.box.max.y - pl.pos.y > 1.2;
        if (into > 0.2 && tryMantle(w, 2.3, 0.38, 'Trepar')) return;
        if (pl.jbuf > 0 && pl.wjCd <= 0 && pl.coyote <= 0 && tall && HMP(4)) wallJump(w, false);
        else if (tall && HMP(3) && w.box.id !== pl.lastWall && pl.wjCd <= 0) {
          const tx = -w.n.z, tz = w.n.x, along = pl.vel.x * tx + pl.vel.z * tz;
          const pre = Math.max(hs, pl.hitSpeed);
          if (Math.abs(along) > 4.2 && pl.vel.y > -7) {
            const s = Math.sign(along);
            pl.wallN.copy(w.n); pl.wallT.set(tx * s, 0, tz * s); pl.wrSpeed = clamp(Math.abs(along), P.speed * 0.82, P.speed * 1.02);   // conserva el impulso
            pl.vel.y = clamp(pl.vel.y, 1.4, 2.6); pl.lastWall = w.box.id; setState('wallrun');   // sube poco: corre por la pared, no la escala
          } else if (into > 0.55 && pre > 5 && pl.vel.y > -3) {
            pl.vel.y = Math.max(pl.vel.y, 8.5); pl.lastWall = w.box.id; setState('wallclimb');
          }
        }
        if ((pl.state === 'air' || pl.state === 'wallslide') && into > 0.3 && pl.vel.y < -3 && tall) { pl.vel.y = -3; sliding = true; }
      }
      if (pl.state === 'air' || pl.state === 'wallslide') setState(sliding ? 'wallslide' : 'air');
      if (pl.jbuf > 0 && pl.coyote > 0) jump(false);
      else if (pl.jbuf > 0 && pl.state === 'air' && pl.trick && AN.flipT === 0 && !(AN.spinT > 0) && !(AN.sideT > 0) && !AN.trk) doTrick(inp);   // segundo salto: truco
    }
  }

  // integrar con colisiones
  hs = Math.hypot(pl.vel.x, pl.vel.z);
  const steps = Math.max(1, Math.ceil(Math.max(hs, Math.abs(pl.vel.y)) * dt / 0.2));
  const wasGround = pl.ground; grounded = false; pl.landVy = 0;
  for (let i = 0; i < steps; i++) { moveAxis('x', pl.vel.x * dt / steps); moveAxis('z', pl.vel.z * dt / steps); moveAxis('y', pl.vel.y * dt / steps); }
  pl.ground = grounded;
  if (pl.ground || pl.state === 'wallrun') { pl.airDash = 1; pl.trick = true; pl.airAtk = false; }
  if (wasGround && !pl.ground && pl.state === 'prejump') jump(false);
  else if (wasGround && !pl.ground && pl.state === 'runcharge') runChargedJump();
  else if (wasGround && !pl.ground && pl.vel.y <= 0 && (pl.state === 'run' || pl.state === 'idle' || pl.state === 'runcharge')) {
    let top = -2; for (const b of boxes) if (pl.pos.x + pl.r > b.min.x && pl.pos.x - pl.r < b.max.x && pl.pos.z + pl.r > b.min.z && pl.pos.z - pl.r < b.max.z && b.max.y <= pl.pos.y + 0.01 && b.max.y > top) top = b.max.y;
    const drop = pl.pos.y - top;
    if (drop < 0.5) { pl.pos.y = top + 1e-3; pl.ground = true; pl.vel.y = 0; }            // escalón: baja apoyando el pie, sin caer
    else if (pl.state === 'run' && hs > 3 && drop < 4) { pl.vel.y = Math.min(4.2, 1.8 + drop * 0.8); pl.jumped = false; AN.airStyle = 'leap'; pl.coyote = 0.12; setState('air'); }   // borde: un saltito al bajar
    else { pl.coyote = 0.12; setState('air'); }
  }
  else if (wasGround && !pl.ground) { if (pl.vel.y <= 0) pl.coyote = 0.12; if (!['air', 'dodge'].includes(pl.state)) { if (pl.state === 'slide') pl.h = canStand() ? 1.8 : pl.h; setState('air'); } }
  if (!wasGround && pl.ground && pl.state !== 'dodge') {
    pl.pj = null;
    pl.lastWall = -1;
    if (pl.landVy < -3) sfx('land', Math.min(0.5, -pl.landVy / 28));
    if (pl.landVy < -6) AN.land = Math.min(1.35, -pl.landVy / 16);   // a mayor caída, más absorbe
    const longL = AN.airStyle === 'long';
    AN.stagT = longL || pl.landVy < -9 ? 0.2 : 0; AN.stagLead = AN.lead || 1; AN.softDur = longL ? 0.3 : 0.16;   // un pie toca primero y el otro llega después   // recibe la caída suave
    const hsn = Math.hypot(pl.vel.x, pl.vel.z);
    if (pl.sbuf > 0 && hsn > P.speed * 0.6 && LEARN.acro) { pl.sbuf = 0; pl.h = 0.95; setState('slide'); }
    else if (pl.landVy < -19 && hsn > 3) setState('roll', 'Rodar');
    else setState(hsn > 0.4 ? 'run' : 'idle');
    puff(pl.pos, pl.landVy < -10 ? 6 : 2, 0.6);
  }
  if (pl.pos.y < -15) resetRun();

  // facing
  let want = null;
  if (AN.atk && AN.atk.face !== undefined) want = AN.atk.face;                    // mira al enemigo mientras golpea
  else if (pl.guard && pl.ground && !['dodge', 'slide', 'climb', 'wallrun', 'wallclimb', 'wallslide'].includes(pl.state)) want = Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw));   // en guardia mira hacia adelante (la cámara)
  else if (pl.state === 'wallrun') want = Math.atan2(pl.wallT.x, pl.wallT.z);
  else if (pl.state === 'wallclimb' || pl.state === 'wallslide') { const w = probeWall(); if (w) want = Math.atan2(-w.n.x, -w.n.z); }
  else if (pl.state === 'charge') { if (pl.aimMag > 0) want = Math.atan2(pl.aim.x, pl.aim.z); }
  else if (pl.state === 'dodge') { /* mantiene la orientación */ }
  else if (pl.state === 'climb') { /* lo fija la travesía */ }
  else if (AN.sideT > 0 && AN.cart) { /* rueda lateral: sigue mirando al frente */ }
  else if (hs > 0.6) want = Math.atan2(pl.vel.x, pl.vel.z);
  if (want !== null) { let d = want - pl.face; d = Math.atan2(Math.sin(d), Math.cos(d)); pl.face += d * Math.min(1, dt * (pl.ground ? 14 : 8)); }

  // ruta
  if (!run.started && !run.done && pl.pos.distanceTo(START) > 2.2) run.started = true;
  if (run.started && !run.done) run.time += dt;
  const nx = ROUTE[run.next];
  if (nx && !run.done) {
    const c = new V3(pl.pos.x, pl.pos.y + pl.h / 2, pl.pos.z);
    if (c.distanceTo(nx.g.position) < 1.7) {
      run.next++; flash(nx.name, nx.css); addXP(50);
      if (run.next >= ROUTE.length) finish();
      refreshOrbs();
    }
  }
}
function finish() {
  addXP(200);
  run.done = true;
  const t = run.time, rec = !run.best || t < run.best;
  if (rec) { run.best = t; try { localStorage.setItem('pk-best', String(t)); } catch (e) {} }
  $('#doneTime').textContent = fmt(t);
  $('#doneBest').textContent = rec ? '¡Nuevo récord!' : 'Récord: ' + fmt(run.best);
  STORY.allSeeds();                                    // las tres semillas: a meditar en la Grieta
}
