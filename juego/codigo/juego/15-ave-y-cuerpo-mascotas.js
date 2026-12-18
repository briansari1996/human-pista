/* ---------- ave espiritual: vuela contigo, se posa en tu hombro, explora desde el cielo ---------- */
const BIRD_PERCHES = [{ x: 9, y: 2.2, z: -10 }, { x: -6, y: 1.5, z: -7 }, { x: 11, y: 1, z: 2 }, { x: -13, y: 5, z: 18.8 }];   // donde se posa cuando todavía es salvaje
function makeBird(kind, x, z) {
  const S = PET_SPECIES[kind], E = (rx, ry, rz, m, x, y, z, p) => ell(rx, ry, rz, m, x, y, z, p, 12);
  const mA = new THREE.MeshStandardMaterial({ color: 0x9db8ff, roughness: 0.6 }), mB = new THREE.MeshStandardMaterial({ color: 0xf4f5ff, roughness: 0.7 });
  const mC = new THREE.MeshStandardMaterial({ color: 0x6f84d8, roughness: 0.6 }), mD = new THREE.MeshStandardMaterial({ color: 0x1c1a26, roughness: 0.3 });
  const mBeak = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.5 }), mGlow = new THREE.MeshStandardMaterial({ color: 0x9ffff2, emissive: 0x40e0d0, emissiveIntensity: 0.9, roughness: 0.4 });
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; scene.add(g);
  const body = grp(g, 0, 0.1, 0);
  E(0.058, 0.056, 0.1, mB, 0, 0, 0, body); E(0.05, 0.04, 0.075, mA, 0, 0.022, -0.03, body);       // pecho blanco, lomo azul
  const head = grp(body, 0, 0.066, 0.07);
  E(0.04, 0.038, 0.042, mB, 0, 0, 0, head); E(0.03, 0.022, 0.032, mA, 0, 0.022, -0.006, head);    // cabeza con capucha azul
  const beak = part(new THREE.ConeGeometry(0.011, 0.034, 6), mBeak, 0, -0.004, 0.05, head); beak.rotation.x = Math.PI / 2;
  const eyes = []; for (const sd of [1, -1]) eyes.push(E(0.008, 0.009, 0.006, mD, 0.026 * sd, 0.008, 0.026, head));
  for (let i = 0; i < 3; i++) { const c = part(new THREE.ConeGeometry(0.006, 0.05, 4), mGlow, 0, 0.04, -0.006 - i * 0.012, head); c.rotation.x = -0.7 - i * 0.25; }   // penacho de luz
  const wings = [];
  for (const sd of [1, -1]) {
    const w = grp(body, 0.045 * sd, 0.028, 0.02); w.rotation.order = 'YXZ';
    E(0.075, 0.008, 0.04, mA, 0.07 * sd, 0, -0.01, w); E(0.05, 0.006, 0.032, mC, 0.13 * sd, 0, -0.024, w); E(0.03, 0.005, 0.022, mGlow, 0.175 * sd, 0, -0.03, w);   // ala con punta luminosa
    wings.push({ g: w, sd });
  }
  const tail = grp(body, 0, 0.012, -0.09), tf = [];
  for (let i = -1; i <= 1; i++) { const f = grp(tail, 0, 0, 0); f.rotation.y = i * 0.22; E(0.013, 0.004, 0.06, mA, 0, 0, -0.055, f); E(0.01, 0.004, 0.02, mGlow, 0, 0, -0.11, f); tf.push(f); }
  const legG = grp(body, 0, -0.04, 0.01);
  for (const sd of [1, -1]) part(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 5), mBeak, 0.02 * sd, -0.03, 0, legG);
  const feet = grp(body, 0, -0.1, 0.01);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: S.color })); line.visible = false; scene.add(line);
  const emo = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoTex('!'), transparent: true, depthWrite: false, opacity: 0 })); emo.visible = false; emo.renderOrder = 6; scene.add(emo);
  const sv = PETSAVE[kind] || {}, r = () => Math.random(), c01 = v => Math.max(0, Math.min(1, v));
  const pers = sv.pers || { bold: c01(r() * 0.6 + 0.1), play: c01(r() * 0.7 + 0.2), vocal: c01(r() * 0.6 + 0.4), tone: 0.9 + r() * 0.2 };
  const sk = Object.assign({}, SKILL0[kind]); if (sv.sk) for (const k in sk) { const v = +sv.sk[k]; if (v >= 0 && v <= 1) sk[k] = v; }
  const tagCv = document.createElement('canvas'); tagCv.width = 256; tagCv.height = 64;
  const tagTex = new THREE.CanvasTexture(tagCv), tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthWrite: false, opacity: 0 }));
  tag.scale.set(0.56, 0.14, 1); tag.visible = false; tag.renderOrder = 6; scene.add(tag);
  const p0 = BIRD_PERCHES[0];
  const P = { kind, noun: S.noun, name: 'el ' + S.noun, dog: false, flier: true, g, body, head, eyes, ears: [], legs: [], tail: [], tf, wings, legG, feet, chest: body, neck: head, tongue: null, legLen: 0.14, sc: 1, rig: null, spr: {}, growth: 1, line, emo,
    pos: new V3(sv.tamed ? x : p0.x, sv.tamed ? 0 : p0.y, sv.tamed ? z : p0.z), vel: new V3(), face: r() * 6.28, speed: 0, want: 0, mode: 'follow', modeT: 2, fs: 'perch', goalB: { x: p0.x, y: p0.y, z: p0.z, perch: 'box' }, wildI: 0, wildT: 15,
    trust: sv.trust || 0, tamed: !!sv.tamed, petCd: 0, sit: 0, lie: 0, fleeT: 0, pers, pitch: pers.tone, dirty: !sv.pers, saveT: 2,
    mood: { energy: typeof sv.en === 'number' ? Math.max(0.5, sv.en) : 0.9, affection: typeof sv.aff === 'number' ? sv.aff : (sv.tamed ? 0.5 : 0.2), curiosity: 0.3, fear: 0, excite: 0 },
    act: null, actCd: 2, sleep: false, lookAt: null, emoK: '', emoT: 0, emoD: 1, barkCd: 0, voiceT: 4 + r() * 4, awayT: 0, petT: 0, blinkT: 2, blink: 0, blinkSlow: 0, purr: 0,
    petName: typeof sv.name === 'string' ? sv.name.replace(/[\u0000-\u001f<>]/g, '').slice(0, 14) : '', skills: sk, learned: Object.fromEntries(Object.keys(sk).filter(k => sv.ln && sv.ln[k]).map(k => [k, 1])),
    tag, tagCv, tagTex, tagA: 0, tagT: 0, cmdQ: null, hold: null, stay: null, holdT: 0, rewardT: 0, rewardCmd: '', tiltT: 0, tiltW: 0, lookAway: 0, lookSide: 1, lookAtBall: 0, barkT: 0, holdD: 0,
    bond: typeof sv.bond === 'number' && sv.bond >= 0 ? sv.bond : 0, rank: Object.fromEntries(Object.entries(sv.rank || {}).filter(([k, v]) => typeof v === 'number' && v >= 1 && v <= 3)),
    pts: typeof sv.pts === 'number' ? Math.max(0, Math.min(15, Math.floor(sv.pts))) : 0, wph: typeof sv.wph === 'number' ? Math.max(0, Math.min(4, Math.floor(sv.wph))) : 0, carried: false, carryT: 0, howlCd: 0, wIdleCd: 8, inWorld: sv.inWorld !== false, sel: sv.sel !== false, mats: [mA, mB, mC, mBeak], glowM: mGlow,
    spiritCd: 0, spiritT: 0, spiritW: 0, spiritS: 0, moteT: 0, ether: null, climbing: false, climbW: 0, summonT: 0, medW: 0, medGlowT: 0, sleepW: 0, stranded: false, path: null,
    flapPh: 0, foldW: 1, peckT: 0, hopT: 0, turnS: 0, prevFace: 0,
    need: { food: typeof sv.food === 'number' ? sv.food : 1, clean: typeof sv.clean === 'number' ? sv.clean : 1 }, wet: 0, routineCd: 5, shakeT: 0 };
  petTagDraw(P); P.growth = petGrowthTo(P); petApplyGrowth(P); g.visible = P.inWorld;
  PETS.push(P); return P;
}
const _bv3 = new V3();
function birdShoulder(out) {                     // arriba del hombro izquierdo del monje
  if (typeof armL !== 'undefined' && armL.sh && armL.sh.isObject3D === true) { armL.sh.getWorldPosition(out); out.y += 0.07; return out; }
  const fx = Math.sin(pl.face), fz = Math.cos(pl.face); return out.set(pl.pos.x + fz * 0.2, pl.pos.y + 1.48, pl.pos.z - fx * 0.2);
}
function birdGoal(P, x, y, z, perch, ref) { const G = P.goalB; G.x = x; G.y = y; G.z = z; G.perch = perch || null; G.ref = ref || null; }
function birdAround(P, now, mhs) {                // vuela a tu lado: un poco atrás, a la derecha y arriba, con un vaivén suave
  const fx = Math.sin(pl.face), fz = Math.cos(pl.face), ahead = mhs > 4 ? 0.8 : -0.4, s = 1.1 + 0.25 * Math.sin(now * 0.7);
  birdGoal(P, pl.pos.x + fx * ahead - fz * s, Math.max(pl.pos.y, MONK_G.y) + 1.9 + 0.25 * Math.sin(now * 1.3), pl.pos.z + fz * ahead + fx * s);
}
function birdUpdate(P, dt, now, C) {
  const M = P.mood, dx = pl.pos.x - P.pos.x, dz = pl.pos.z - P.pos.z, dist = Math.hypot(dx, dz), mhs = C.mhs;
  P.petCd -= dt; P.emoT -= dt; P.actCd -= dt; P.voiceT -= dt; P.fleeT -= dt; P.petT = Math.max(0, P.petT - dt); P.tagT -= dt; P.rewardT = Math.max(0, P.rewardT - dt);
  P.tiltT -= dt; P.lookAway -= dt; P.barkT -= dt; P.spiritCd -= dt; P.spiritT -= dt; P.medGlowT -= dt; P.routineCd -= dt; P.peckT -= dt; P.hopT -= dt; P.shakeT -= dt; P.blinkSlow = Math.max(0, P.blinkSlow - dt);
  { const gT = petGrowthTo(P); if (Math.abs(P.growth - gT) > 1e-3 || P.summonT > 0) { P.growth += (gT - P.growth) * Math.min(1, dt * 1.2); if (Math.abs(P.growth - gT) < 0.002) P.growth = gT; P.summonT = Math.max(0, P.summonT - dt); petApplyGrowth(P); } }
  petMood(P, dt, dist, true);
  const sheltered = shelteredAt(P.pos.x, P.pos.y, P.pos.z) || (P.fs === 'perch' && P.goalB.perch === 'shoulder');
  if (P.tamed) petNeeds(P, dt, sheltered); else if (WORLD_FX.rain > 0.05 && !sheltered) P.wet = Math.min(1, P.wet + dt * 0.05 * WORLD_FX.rain); else P.wet = Math.max(0, P.wet - dt * 0.01);
  if (P.cmdQ && (P.cmdQ.t -= dt) <= 0) { const c = P.cmdQ.cmd; P.cmdQ = null; const [t, ok] = petDoCommand(P, c); if (t) sayAdd(P, t, ok); }
  for (const e of C.events) if (e.k === 'land' && e.v < -14 && dist < 6 && P.fs === 'perch' && P.goalB.perch !== 'shoulder') { P.fs = 'fly'; P.vel.set(0, 2.5, 0); petVoice(P, 'tweet', 0.6); if (!P.tamed) P.trust = Math.max(0, P.trust - 0.08); }
  // la onda de calma: domestica al salvaje y llama a meditar al domesticado
  if (!(AN.medT >= 0)) P.medCall = 0;
  else if (!P.medCall && MED.waveR > 0 && dist <= MED.waveR + 0.3) {
    P.medCall = 1; P.medDelay = 0.5 + Math.random() * 0.6; P.medGlowT = 1.6; ringPulse(P.pos.x, P.pos.y, P.pos.z, 0.1, 0.7, 0.9, 0x6ff0e2, 0.45);
    if (!P.tamed) { P.trust = Math.min(1, P.trust + 0.14); emote(P, 'n', 1.2); petVoice(P, 'tweet', 0.5); }
  }
  if (P.medCall === 1 && (P.medDelay -= dt) <= 0) { P.medCall = 2; if (P.tamed && abil(P, 'medit') && !(P.act && ['medit', 'fetch', 'scout'].includes(P.act.kind))) { P.hold = null; petAct(P, 'medit', 9999); } }
  if (!P.tamed) {
    if (AN.medT >= 1 && dist < 12) P.trust = Math.min(1, P.trust + dt * 0.045);      // se acerca a quien medita
    else if (dist < 6 && mhs < 0.8) P.trust = Math.min(1, P.trust + dt * 0.006);
    if (dist < 4.5 && mhs > 4.5 && P.fleeT <= 0) { P.trust = Math.max(0, P.trust - 0.06); P.fleeT = 2.5; P.wildT = 0; petVoice(P, 'tweet', 0.6); }
    if (P.trust >= 1) {
      P.tamed = true; M.affection = Math.max(M.affection, 0.45); flash('¡El ave espiritual te acompaña!', '#9ffff2'); addXP(30); heart(new V3(P.pos.x, P.pos.y + 0.4, P.pos.z), 5); petVoice(P, 'song', 0.8);
      sayAdd(P, '', true, 'Ponle nombre en Mascotas · medita y entrénala para que suba de nivel'); petTameSlot(P); savePets();
    }
  }
  // lluvia: se acurruca en tu hombro (si ya sabe) o bajo un techo
  if (WORLD_FX.rain > 0.3 && !sheltered && !P.act && !P.hold && !P.stay && !P.sleep) { const s = shelterFor(P); if (P.tamed && abil(P, 'hombro')) petAct(P, 'shelter', 120, { bird: 'shoulder' }); else if (s) petAct(P, 'shelter', 120, { s }); }
  if (P.tamed) routineCheck(P, dist, C.monkIdle, sheltered);
  if (P.tamed && !P.act && !P.sleep && M.energy < 0.22 && C.monkIdle && (MEV.idleT || 0) > 6) petAct(P, 'gosleep', 30, { spot: FAV.bird });
  // ---- a dónde ir
  const A = P.act; P.lookAt = null;
  if (P.sleep) { if (M.energy > 0.97 || (dist < 3 && mhs > 3) || (P.tamed && dist > 12 && mhs > 1)) { P.sleep = false; P.fs = 'fly'; petVoice(P, 'tweet', 0.5); } }
  else if (A) birdAct(P, A, dt, now, C, dist);
  else if (P.hold || P.stay) { if (P.fs === 'fly') { const h = NAV.hAt(P.pos.x, P.pos.z); birdGoal(P, P.pos.x, h, P.pos.z, 'ground'); } if (!P.stay && ((P.holdT -= dt) <= 0 || dist > 9)) P.hold = null; }
  else if (P.tamed) {
    const idle = (MEV.idleT || 0) > 1.5 && mhs < 0.6 && pl.ground;
    if (!idle && abil(P, 'hombro') && pl.ground && mhs < 4.6 && pl.state !== 'slide' && pl.state !== 'roll') birdGoal(P, 0, 0, 0, 'shoulder');
    else if (!idle) birdAround(P, now, mhs);
    else {
      if ((P.modeT -= dt) <= 0) {                                       // quieto: elige dónde estar un rato (hombro, suelo, una caja o el lomo de otra mascota)
        P.modeT = 6 + Math.random() * 9; const o = [];
        if (abil(P, 'hombro')) o.push('shoulder', 'shoulder');
        o.push('ground');
        const Q = PETS.find(q => q !== P && q.tamed && q.inWorld && !q.flier && q.speed < 0.3 && Math.hypot(q.pos.x - pl.pos.x, q.pos.z - pl.pos.z) < 5);
        if (Q && abil(P, 'hombro')) o.push('back');
        P.idleK = o[Math.floor(Math.random() * o.length)]; P.idleRef = P.idleK === 'back' ? Q : null;
        if (P.idleK === 'back') { flash('Combo · Jinete', '#ffd98a'); petBond(P, 1); petBond(Q, 1); }
      }
      if (P.idleK === 'shoulder') birdGoal(P, 0, 0, 0, 'shoulder');
      else if (P.idleK === 'back' && P.idleRef && P.idleRef.inWorld && P.idleRef.speed < 3 && !P.idleRef.sleep) birdGoal(P, 0, 0, 0, 'back', P.idleRef);
      else { const fx = Math.sin(pl.face + 0.6), fz = Math.cos(pl.face + 0.6), gx = pl.pos.x + fx * 1.0, gz = pl.pos.z + fz * 1.0; birdGoal(P, gx, NAV.hAt(gx, gz), gz, 'ground'); }
    }
    const plumas = abil(P, 'plumas') && P.fs === 'fly' && mhs > 4 && dist < 5;     // plumas de luz: volando a tu lado mientras corres carga energía
    if (plumas) { spiritAdd([0.3, 0.5, 0.8][rank(P, 'plumas') - 1] * dt); if (Math.random() < dt * 10) spark(P.pos.x, P.pos.y + 0.1, P.pos.z, 0x9ffff2, 0, -0.2, 0, 0.8, 0.04); }
    if (P.voiceT <= 0 && Math.random() < dt * 0.05 * (0.4 + P.pers.vocal)) { petVoice(P, Math.random() < 0.3 ? 'song' : 'tweet', 0.5); P.voiceT = 7; }
  } else {                                                              // salvaje: va de un posadero a otro
    if ((P.wildT -= dt) <= 0) { P.wildT = 12 + Math.random() * 14; P.wildI = (P.wildI + 1 + Math.floor(Math.random() * (BIRD_PERCHES.length - 1))) % BIRD_PERCHES.length; }
    const W = BIRD_PERCHES[P.wildI];
    if (AN.medT >= 1 && P.trust > 0.45 && dist < 14) { const fx = Math.sin(pl.face), fz = Math.cos(pl.face), gx = pl.pos.x + fx * 1.6, gz = pl.pos.z + fz * 1.6; birdGoal(P, gx, NAV.hAt(gx, gz), gz, 'ground'); P.lookAt = { x: pl.pos.x, y: pl.pos.y + 1, z: pl.pos.z }; }   // curiosa, baja a verte meditar
    else birdGoal(P, W.x, W.y, W.z, 'box');
    if (P.voiceT <= 0 && Math.random() < dt * 0.08) { petVoice(P, 'tweet', 0.4); P.voiceT = 6; }
  }
  // ---- movimiento
  const G = P.goalB;
  if (G.perch === 'shoulder') { birdShoulder(_bv3); G.x = _bv3.x; G.y = _bv3.y; G.z = _bv3.z; }
  else if (G.perch === 'back' && G.ref) { G.x = G.ref.pos.x - Math.sin(G.ref.face) * 0.03; G.z = G.ref.pos.z - Math.cos(G.ref.face) * 0.03; G.y = G.ref.pos.y + (G.ref.legLen + 0.06) * G.ref.growth; }
  else if (G.perch === 'hand') { const fx = Math.sin(pl.face), fz = Math.cos(pl.face); G.x = pl.pos.x + fx * 0.48 + fz * 0.1; G.y = pl.pos.y + 1.12; G.z = pl.pos.z + fz * 0.48 - fx * 0.1; }
  const gd = Math.hypot(G.x - P.pos.x, G.y - P.pos.y, G.z - P.pos.z);
  if (P.fs === 'perch') {
    const moving = G.perch === 'shoulder' ? (!pl.ground || mhs > 5.2) : G.perch === 'back' ? G.ref && G.ref.speed > 3.2 : false;
    if (!G.perch || gd > 0.45 || moving) { P.fs = 'fly'; P.vel.set(Math.sin(P.face) * 0.5, 2.2, Math.cos(P.face) * 0.5); P.flapPh = 0; }
    else { const k = G.perch === 'shoulder' || G.perch === 'back' || G.perch === 'hand' ? 1 : 1 - Math.exp(-dt * 12); P.pos.x += (G.x - P.pos.x) * k; P.pos.y += (G.y - P.pos.y) * k; P.pos.z += (G.z - P.pos.z) * k; P.vel.set(0, 0, 0); }
  } else {
    let ty = G.y; const hd = Math.hypot(G.x - P.pos.x, G.z - P.pos.z);
    if (hd > 2.5) { let hmax = 0; for (let i = 1; i <= 4; i++) { const u = i / 4; hmax = Math.max(hmax, NAV.hAt(P.pos.x + (G.x - P.pos.x) * Math.min(1, u * 3 / hd), P.pos.z + (G.z - P.pos.z) * Math.min(1, u * 3 / hd))); } ty = Math.max(ty, hmax + 1.2); }   // por encima de lo que hay adelante
    const ex = G.x - P.pos.x, ey = ty - P.pos.y, ez = G.z - P.pos.z, d = Math.hypot(ex, ey, ez) || 1;
    const maxV = Math.max(5.2, mhs + 2.6) * (0.6 + 0.4 * P.growth) * (P.tamed ? 0.85 + 0.15 * petAgi(P) : 1);
    const sp = Math.min(maxV, d * (G.perch ? 2.4 : 1.7) + (G.perch ? 0.15 : 0.4));
    const k = 1 - Math.exp(-dt * (G.perch ? 5 : 3.5));
    P.vel.x += (ex / d * sp - P.vel.x) * k; P.vel.y += (ey / d * sp - P.vel.y) * k; P.vel.z += (ez / d * sp - P.vel.z) * k;
    P.pos.addScaledVector(P.vel, dt);
    const floor = NAV.hAt(P.pos.x, P.pos.z) + (G.perch && gd < 1 ? 0 : 0.25); if (P.pos.y < floor) { P.pos.y = floor; if (P.vel.y < 0) P.vel.y = 0; }
    if (G.perch && gd < 0.1) { P.fs = 'perch'; P.pos.set(G.x, G.y, G.z); P.vel.set(0, 0, 0); P.landT = 0.3; }
    const hv = Math.hypot(P.vel.x, P.vel.z); if (hv > 0.25) P.face += Math.atan2(Math.sin(Math.atan2(P.vel.x, P.vel.z) - P.face), Math.cos(Math.atan2(P.vel.x, P.vel.z) - P.face)) * Math.min(1, dt * 8);
  }
  if (P.fs === 'perch' && !P.act && dist < 6 && G.perch !== 'shoulder') { let d = Math.atan2(dx, dz) - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 3); }
  if (G.perch === 'shoulder' && P.fs === 'perch') P.face = pl.face;
  if (G.perch === 'back' && P.fs === 'perch' && G.ref) P.face = G.ref.face;
  P.speed = Math.hypot(P.vel.x, P.vel.y, P.vel.z); P.mode = P.fs === 'fly' ? 'fly' : 'follow';
  if (P.sleep) P.fs = P.fs;                                            // dormida no se mueve (sigue posada)
  birdPose(P, dt, now);
  return P.fs === 'perch' && G.perch !== 'shoulder' ? dist : (G.perch === 'shoulder' && P.fs === 'perch' ? 0.9 : 99);
}
function birdAct(P, A, dt, now, C, dist) {
  const end = () => petEndAct(P), mx = pl.pos.x, mz = pl.pos.z, fx = Math.sin(pl.face), fz = Math.cos(pl.face); A.t += dt; A.t2 = (A.t2 || 0) + dt;
  switch (A.kind) {
    case 'come': birdGoal(P, 0, 0, 0, abil(P, 'hombro') ? 'shoulder' : 'hand'); if (A.then === 'paw') { petAct(P, 'paw', 3.2); break; } if (P.fs === 'perch' || A.t > 12) end(); break;
    case 'paw':                                                            // «La pata»: se posa en tu mano
      if (!A.g) { A.g = 1; if (C.monkIdle) AN.gest = { kind: 'palm', t: 0, dur: A.dur + 0.4 }; }
      birdGoal(P, 0, 0, 0, 'hand'); if (P.fs === 'perch' && !A.on) { A.on = A.t; petVoice(P, 'tweet', 0.6); }
      if (A.t > A.dur + 1.5 || (A.on && A.t - A.on > 2.5)) end();
      break;
    case 'spin': {                                                         // «Gira»: un rizo en el aire sobre tu cabeza
      const u = Math.min(1, A.t / 1.8), a = u * Math.PI * 2, cy = pl.pos.y + 2.5;
      birdGoal(P, mx + fx * Math.sin(a) * 1.3, cy - Math.cos(a) * 1.3, mz + fz * Math.sin(a) * 1.3); P.fs = 'fly';
      if (A.t > 2.2) { end(); petVoice(P, 'tweet', 0.6); }
      break;
    }
    case 'speak':                                                          // «Habla»: canta; con Canto sereno calma a las demás
      if (!A.s) {
        A.s = 1; petVoice(P, 'song', 0.9); emote(P, 'n', 1.6);
        if (abil(P, 'canto')) for (const Q of PETS) if (Q !== P && Q.inWorld && Math.hypot(Q.pos.x - P.pos.x, Q.pos.z - P.pos.z) < 12) { Q.mood.fear = 0; Q.mood.affection = Math.min(1, Q.mood.affection + 0.02); Q.blinkSlow = 1; petBond(Q, 0.5); }
      }
      if (A.t > A.dur) end();
      break;
    case 'fetch': {                                                        // trae la pelota volando, en sus patas
      const B = BALL, mine = B.st === 'mouth' && B.owner === P;
      if (!mine && (B.st === 'hand' || (B.st === 'mouth' && B.owner !== P))) { end(); break; }
      if (!mine) { birdGoal(P, B.pos.x, B.pos.y + 0.13, B.pos.z); P.fs = 'fly'; if (Math.hypot(B.pos.x - P.pos.x, B.pos.y + 0.1 - P.pos.y, B.pos.z - P.pos.z) < 0.22 && Math.hypot(B.vel.x, B.vel.y, B.vel.z) < 7) petGrabBall(P); }
      else {
        A.ph = 'ret'; birdGoal(P, mx + fx * 0.3, pl.pos.y + 1.45, mz + fz * 0.3);
        if (Math.hypot(P.goalB.x - P.pos.x, P.goalB.y - P.pos.y, P.goalB.z - P.pos.z) < 0.3) {
          ballFree(); if (!ballReal()) B.pos.set(P.pos.x, P.pos.y - 0.1, P.pos.z); B.vel.set(0, -0.5, 0);
          petLearn(P, 'busca', 0.04); P.rewardT = 4; P.rewardCmd = 'busca'; petBond(P, 3); emote(P, 'n', 1.1); addXP(3); sayAdd(P, 'te trajo la pelota volando', true); end();
        }
      }
      if (A.t > 30) end();
      break;
    }
    case 'medit': {                                                        // medita contigo: se posa frente a ti y se esponja
      if (!(AN.medT >= 0)) { end(); petVoice(P, 'tweet', 0.4); break; }
      const gx = mx + fx * 0.75 - fz * 0.35, gz = mz + fz * 0.75 + fx * 0.35; birdGoal(P, gx, NAV.hAt(gx, gz), gz, 'ground');
      if (P.fs === 'perch' && !A.arr) { A.arr = A.t; A.lieAt = A.t + 0.8; P.blinkSlow = 1; }
      if (A.arr) P.face = Math.atan2(mx - P.pos.x, mz - P.pos.z);
      break;
    }
    case 'scout': {                                                        // vuelo explorador: sube, vuela al orbe y lo marca con una columna de luz
      const R = ROUTE[A.orb]; if (!R || run.done) { end(); BEAMS.want = 0; break; }
      const op = R.g ? R.g.position : { x: R.p[0], y: R.p[1], z: R.p[2] };
      if (A.ph === 'up') { birdGoal(P, P.pos.x, Math.max(P.pos.y, op.y) + 6, P.pos.z); P.fs = 'fly'; if (A.t2 > 1.2) { A.ph = 'go'; A.t2 = 0; petVoice(P, 'song', 0.7); } }
      else if (A.ph === 'go') { birdGoal(P, op.x, op.y + 2.6, op.z); if (Math.hypot(op.x - P.pos.x, op.z - P.pos.z) < 2.2) { A.ph = 'circle'; A.t2 = 0; BEAMS.x = op.x; BEAMS.z = op.z; BEAMS.top = op.y + 8; BEAMS.want = 1; sayAdd(P, 'marca el orbe ' + (R.name || '') + ' desde el cielo', true); if (rank(P, 'vuelo') >= 3) { revealSendas(op.x, op.y, op.z, 15, 0); } } }
      else if (A.ph === 'circle') { const a = now * 1.6; birdGoal(P, op.x + Math.cos(a) * 1.8, op.y + 2.2, op.z + Math.sin(a) * 1.8); if (A.t2 > ([6, 9, 12][rank(P, 'vuelo') - 1] || 6) + (A.lead ? 4 : 0)) { A.ph = 'back'; A.t2 = 0; BEAMS.want = 0; petBond(P, 2); } }
      else { birdAround(P, now, C.mhs); if (dist < 4 || A.t2 > 25) end(); }
      if (A.t > 60) { end(); BEAMS.want = 0; }
      break;
    }
    case 'shelter':
      if (A.bird === 'shoulder') birdGoal(P, 0, 0, 0, 'shoulder');
      else { const S = A.s; birdGoal(P, S.x, S.y, S.z, 'ground'); }
      if (WORLD_FX.rain < 0.12) { end(); P.shakeT = 0.6; petShakeDry(P); }
      break;
    case 'eat': {                                                          // picotea en el borde del plato
      const s = eatSlot(P, A.ph === 'drink'); birdGoal(P, s.x, 0.09, s.z, 'ground');
      if (P.fs === 'perch') { if ((A.snd = (A.snd || 0) - dt) <= 0) { A.snd = 0.35; P.peckT = 0.15; petVoice(P, 'crunch', 0.25); } if (A.ph !== 'drink' && A.t2 > 4) { A.ph = 'drink'; A.t2 = 0; P.need.food = 1; } else if (A.ph === 'drink' && A.t2 > 2) { end(); emote(P, 'n', 1); } }
      if (A.t > 40) end();
      break;
    }
    case 'groom': if (A.t > A.dur) { P.need.clean = Math.min(1, P.need.clean + 0.6); end(); } break;
    case 'gosleep': { const F = A.spot; birdGoal(P, F.x, F.y, F.z, 'box'); if (P.fs === 'perch' && Math.hypot(F.x - P.pos.x, F.z - P.pos.z) < 0.3) { end(); P.sleep = true; } if (A.t > 30) end(); break; }
    default: end();
  }
}
function birdPose(P, dt, now) {
  const fly = P.fs === 'fly', hv = Math.hypot(P.vel.x, P.vel.z), A = P.act;
  P.foldW += ((fly ? 0 : 1) - P.foldW) * Math.min(1, dt * 10);
  const glide = fly && hv > 4 && P.vel.y <= 0.2 ? 1 : 0;
  P.flapPh += dt * (fly ? (glide ? 5 : 14 + 4 * Math.max(0, P.vel.y)) : 0);
  const flap = fly ? (glide ? 0.25 + 0.15 * Math.sin(P.flapPh) : 0.2 + 0.8 * Math.sin(P.flapPh)) : 0;
  const preen = A && A.kind === 'groom', medit = A && A.kind === 'medit' && A.arr;
  P.medW += ((medit ? 1 : 0) - P.medW) * Math.min(1, dt * 1.5); P.sleepW = (P.sleepW || 0) + ((P.sleep ? 1 : 0) - (P.sleepW || 0)) * Math.min(1, dt * 1.5);
  for (const W of P.wings) {
    const sd = W.sd; W.g.rotation.y = sd * (0.35 + 1.03 * P.foldW) + (preen && sd > 0 ? 0.3 * Math.sin(now * 6) : 0);
    W.g.rotation.z = sd * (flap * (1 - P.foldW) + 0.06 * P.foldW + (P.shakeT > 0 ? 0.4 * Math.sin(now * 40) : 0));
  }
  let d = P.face - P.prevFace; d = Math.atan2(Math.sin(d), Math.cos(d)); P.prevFace = P.face; P.turnS += ((dt > 0 ? d / dt : 0) - P.turnS) * Math.min(1, dt * 6);
  const pitch = fly ? Math.max(-0.6, Math.min(0.5, -P.vel.y * 0.08 + hv * 0.03)) : 0, bank = fly ? Math.max(-0.7, Math.min(0.7, -P.turnS * 0.12)) : 0;
  if (!fly && P.hopT <= 0 && !P.sleep && !medit && !A && Math.random() < dt * 0.25 && P.goalB.perch === 'ground') P.hopT = 0.3;
  const hop = P.hopT > 0 ? Math.sin(Math.PI * (P.hopT / 0.3)) * 0.04 : 0;
  if (!fly && P.peckT <= 0 && !P.sleep && !medit && Math.random() < dt * 0.35 && P.goalB.perch === 'ground') P.peckT = 0.18;
  P.g.position.set(P.pos.x, P.pos.y + hop, P.pos.z); P.g.rotation.set(pitch, P.face, bank);
  P.body.position.y = 0.1 - 0.02 * P.medW - 0.02 * P.sleepW; P.body.scale.setScalar(1 + 0.08 * P.medW + 0.1 * P.sleepW + 0.12 * WORLD_FX.rain * (P.fs === 'perch' ? 1 : 0));   // se esponja al meditar, dormir o con frío
  P.legG.rotation.x = fly ? 1.2 : 0; P.legG.visible = P.goalB.perch !== 'shoulder' || fly;
  let hy = 0, hx = 0;
  if (P.lookAt) { hy = Math.atan2(P.lookAt.x - P.pos.x, P.lookAt.z - P.pos.z) - P.face; hy = Math.atan2(Math.sin(hy), Math.cos(hy)); hy = Math.max(-1.2, Math.min(1.2, hy)); }
  else if (!fly) hy = 0.5 * Math.sin(now * 0.8 + P.pers.tone * 9) * (1 - P.medW);
  if (P.sleep) hy = 2.4;                                                  // duerme con la cabeza bajo el ala
  if (preen) { hy = 1.9 * Math.sign(Math.sin(now * 0.7) + 0.01); hx = 0.5; }
  if (P.peckT > 0) hx = 0.9 * Math.sin(Math.PI * P.peckT / 0.18);
  P.head.rotation.set(petSp(P, 'bhx', hx + 0.15 * P.medW, 160, 16, dt), petSp(P, 'bhy', hy, 120, 14, dt), (P.tiltT > 0 ? 0.4 : 0));
  P.tf.forEach((f, i) => { f.rotation.y = (i - 1) * (0.22 + 0.25 * (P.landT > 0 || (fly && P.speed < 2) ? 1 : 0)); f.rotation.x = fly ? -0.1 : 0.15; });
  P.landT = Math.max(0, (P.landT || 0) - dt);
  if ((P.blinkT -= dt) <= 0) { P.blink = 0.12; P.blinkT = 2 + Math.random() * 4; } P.blink = Math.max(0, P.blink - dt);
  const ey = P.sleep ? 0.1 : P.blink > 0 ? 0.15 : 1 - 0.7 * P.medW - 0.8 * (P.blinkSlow > 0 ? Math.sin(Math.PI * P.blinkSlow) : 0); for (const e of P.eyes) e.scale.y = ey;
  // brillo: lado espiritual, onda de calma y meditación
  const lv = petLv(P), base = lv >= 10 ? 0.35 : lv >= 9 ? 0.2 : 0; P.medGl = (P.medGl || 0) + ((P.medGlowT > 0 ? 1 : 0) - (P.medGl || 0)) * Math.min(1, dt * 3);
  const gl = base + 0.22 * P.medGl + P.medW * (0.08 + 0.05 * Math.sin((AN.medT || 0) * 1.1));
  if (Math.abs(gl - P.spiritS) > 0.008) { P.spiritS = gl; for (const m of P.mats) { m.emissive.setHex(0x40e0d0); m.emissiveIntensity = gl; } }
  P.glowM.emissiveIntensity = 0.7 + 0.3 * Math.sin(now * 2.5) + gl;
  if ((base || fly && lv >= 9) && (P.moteT -= dt) <= 0) { P.moteT = fly ? 0.06 : 0.5; spark(P.pos.x, P.pos.y + 0.1, P.pos.z, 0x9ffff2, 0, fly ? -0.1 : 0.3, 0, 0.9, 0.04); }
}
function petTameSlot(P) {                        // si ya te acompañan dos, la recién domesticada espera en el todo
  if (PETS.filter(p => p !== P && p.tamed && p.inWorld).length >= SUMMON.slots) {
    P.toTodoT = 3.5; setTimeout(() => flash((P.petName || 'Tu ' + P.noun) + ' espera en el todo · invócalo desde Mascotas', '#b388eb'), 2500);
  }
}
// panel de mascotas: una pestaña por mascota. Se arma solo cuando cambia algo importante (para no perder lo que escribes)
// y cada cuarto de segundo se actualizan los números
const PET_UI = { t: 0, sig: '', tab: '', open: { hab: true, ord: false, nom: false } };
const ROMAN = ['', 'I', 'II', 'III'];
function drawPetPanel() {
  const el = $('#petList'); if (!el) return;
  if (!PET_UI.tab || !PETS.find(p => p.kind === PET_UI.tab)) PET_UI.tab = (PETS.find(p => p.tamed) || PETS[0]).kind;
  const sig = PET_UI.tab + '|' + PETS.map(P => [P.kind, P.tamed ? 1 : 0, P.petName, petLv(P), P.wph || 0, wolfReady(P) ? 1 : 0, P.carried ? 1 : 0, P.pts || 0, JSON.stringify(P.rank || {}), P.inWorld ? 1 : 0, P.sel !== false ? 1 : 0].join(':')).join('|') + '|' + (SPIRIT.v >= SUMMON.call ? 1 : 0) + (SPIRIT.v >= SUMMON.cost ? 1 : 0);
  const ae = document.activeElement, typing = !!ae && ae.tagName === 'INPUT' && typeof el.contains === 'function' && el.contains(ae) === true;
  if (PET_UI.sig !== sig && !typing) {
    PET_UI.sig = sig;
    const tabs = PETS.length < 2 ? '' : '<div class="ptabs" role="tablist">' + PETS.map(P => '<button class="ptab' + (P.kind === PET_UI.tab ? ' on' : '') + '" type="button" role="tab" aria-selected="' + (P.kind === PET_UI.tab) + '" data-tab="' + P.kind + '">'
      + '<span class="pti ' + P.kind + '"></span><span>' + escH(P.petName || (P.noun[0].toUpperCase() + P.noun.slice(1))) + '</span><em>' + (P.tamed ? 'Nv ' + petLv(P) : 'salvaje') + '</em>' + (P.tamed ? '<b class="psel' + (P.sel !== false ? ' on' : '') + '" title="' + (P.sel !== false ? 'Se invoca con el grupo' : 'No se invoca con el grupo') + '">✦</b>' : '') + (P.pts > 0 ? '<i class="dot" title="Tiene puntos para mejorar"></i>' : '') + '</button>').join('') + '</div>';
    const P = PETS.find(p => p.kind === PET_UI.tab), lv = petLv(P), ph = PHASES[P.kind][petPhase(P)], sp = petPhase(P) === 4;
    let h = '<div class="pcard pview" data-k="' + P.kind + '">';
    // cabecera: anillo de nivel, nombre, fase y ánimo
    h += '<div class="phero"><div class="lvring' + (sp ? ' spi' : '') + '"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="trk"/><circle cx="22" cy="22" r="19" class="val" data-f="ring" pathLength="100" stroke-dasharray="0 100"/></svg><b>' + (P.tamed ? lv : '–') + '</b><small>' + (P.tamed ? 'nivel' : '') + '</small></div>'
      + '<div class="phtxt"><div class="pnm2">' + escH(P.petName || (P.noun[0].toUpperCase() + P.noun.slice(1))) + '</div>'
      + '<div class="chips"><span class="ch' + (sp ? ' spi' : '') + '">' + (P.tamed ? ph : PHASES[P.kind][0] + ' salvaje') + '</span><span class="ch mood" data-f="mood"></span>' + (P.tamed && !P.inWorld ? '<span class="ch away">en el todo</span>' : '') + '</div>'
      + '<div class="pxp" data-f="xpv"></div></div></div>';
    if (P.tamed && P.pts > 0) h += '<div class="ppts">✦ ' + P.pts + (P.pts > 1 ? ' puntos' : ' punto') + ' para mejorar habilidades · elige abajo</div>';
    if (P.tamed && PETS.length > 1) h += '<label class="pselrow"><input type="checkbox" id="sel-' + P.kind + '" data-a="sel"' + (P.sel !== false ? ' checked' : '') + '> Se invoca y vuelve con el grupo (botón Invocar · tecla I)</label>';
    if (P.tamed) h += '<div class="pacts">' + (P.inWorld ? '<button class="btn" type="button" data-a="call"' + (SPIRIT.v < SUMMON.call ? ' disabled' : '') + '>Llamar a tu lado · ' + SUMMON.call + '</button><button class="btn" type="button" data-a="away">Enviar al todo</button>'
      : '<button class="btn pwb" type="button" data-a="call"' + (SPIRIT.v < SUMMON.cost ? ' disabled' : '') + '>Invocar · ' + SUMMON.cost + ' de energía</button>') + '</div>';
    // estado: tres medidores compactos
    const meter = (f, l) => '<div class="mt"><div class="ml">' + l + '<span data-f="' + f + 'v"></span></div><div class="pbar"><i data-f="' + f + '"></i></div></div>';
    h += '<div class="pstats">' + meter('en', 'Energía') + (P.tamed ? meter('af', 'Cariño') : meter('tr', 'Confianza')) + meter('cu', 'Curiosidad') + (P.tamed ? meter('fo', 'Comida') + meter('cl', 'Aseo') + meter('wt', 'Mojado') : '') + '</div>';
    h += '<div class="sub ptraits" data-f="sub"></div>';
    if (P.dog && P.tamed) {                                                // las 5 fases del lobo
      const cur = petPhase(P), rdy = wolfReady(P), nxt = WPH[cur + 1];
      h += '<div class="wphase"><div class="wtrack">' + WPH.map((W, i) => '<div class="ws' + (i < cur ? ' past' : i === cur ? ' now' : '') + (i >= 3 ? ' spi' : '') + (i === cur + 1 && rdy ? ' rdy' : '') + '"><i></i><b>' + W.n + '</b><small>Nv ' + W.lv + '</small></div>').join('') + '</div>'
        + '<div class="sub wdesc" style="margin-bottom:4px">' + WPH[cur].d + '</div>'
        + (rdy ? '<div class="ppts wrdy">✦ Listo para ser ' + nxt.n.toLowerCase() + ': medita con él (M) y la luz del todo lo hará crecer</div>' : nxt ? '<div class="sub wnext">Será ' + nxt.n.toLowerCase() + ' en el Nv ' + nxt.lv + '</div>' : '<div class="sub wnext">Llegó a su forma final</div>') + '</div>';
    }
    if (P.tamed && FAV[P.kind]) { const F = favSpot(P); h += '<div class="sub pfav">Duerme en ' + F.name + ' · come en el rincón de los platos, junto a la salida</div>'; }
    if (P.tamed) {
      // habilidades: camino de 10 niveles y la lista
      const L = LEVELS[P.kind], next = L.findIndex((a, i) => lv < i + 1);
      h += '<details class="psec" data-s="hab"' + (PET_UI.open.hab ? ' open' : '') + '><summary>Habilidades <em>' + Math.min(lv, L.length) + ' / ' + L.length + '</em></summary>'
        + '<div class="lvtrack" aria-hidden="true" style="grid-template-columns:repeat(' + L.length + ',minmax(0,1fr))">' + L.map((A, i) => '<i class="' + (lv >= i + 1 ? 'on' : '') + (A.spirit ? ' spi' : '') + (i === next ? ' nx' : '') + '">' + (i + 1) + '</i>').join('') + '</div><ul class="hab">'
        + L.map((A, i) => {
          const on = lv >= i + 1, r = on && A.up ? rank(P, A.id) : 0, can = on && A.up && r < 3 && P.pts > 0;
          if (!on && i !== next) return '<li class="off' + (A.spirit ? ' spi' : '') + '"><span class="hn">Nv ' + (i + 1) + ' · ' + A.n + '</span></li>';
          return '<li class="' + (on ? 'on' : 'nx') + (A.spirit ? ' spi' : '') + '"><div class="hh"><span class="hn">' + (on ? '' : 'Próximo · ') + 'Nv ' + (i + 1) + ' · ' + A.n + '</span>'
            + (A.up && on ? '<span class="pips" title="Rango ' + ROMAN[r] + '">' + [1, 2, 3].map(k => '<i class="' + (k <= r ? 'on' : '') + '"></i>').join('') + '</span>' : '') + '</div>'
            + '<div class="hd">' + A.d + (A.up && on ? '<br><b>' + ROMAN[r] + ':</b> ' + A.up[r - 1] + (r < 3 ? ' · <span class="nxr">' + ROMAN[r + 1] + ': ' + A.up[r] + '</span>' : '') : '') + '</div>'
            + (can ? '<button class="btn up" type="button" data-a="up" data-id="' + A.id + '">Mejorar a ' + ROMAN[r + 1] + ' · 1 punto</button>' : '') + '</li>';
        }).join('') + '</ul></details>';
      // órdenes que sabe
      h += '<details class="psec" data-s="ord"' + (PET_UI.open.ord ? ' open' : '') + '><summary>Órdenes <em>' + CMDS.filter(c => c[0] !== 'libre' && cmdOK(P, c[0])).length + ' / 8</em></summary><div class="ords">'
        + CMDS.filter(c => c[0] !== 'libre').map(([k, l]) => cmdOK(P, k) ? '<div class="od"><span>' + l + '</span><div class="pbar"><i data-f="s-' + k + '"></i></div><em data-f="l-' + k + '"></em></div>' : '<div class="od off"><span>' + l + '</span><small>Nv ' + CMD_LV[P.kind][k] + '</small></div>').join('') + '</div></details>';
      // nombre
      h += '<details class="psec" data-s="nom"' + (PET_UI.open.nom || !P.petName ? ' open' : '') + '><summary>Nombre</summary><div class="pnm"><input class="pin" id="pin-' + P.kind + '" type="text" maxlength="14" autocomplete="off" spellcheck="false" aria-label="Nombre" placeholder="Ponle un nombre" value="' + escH(P.petName) + '"><button class="btn" type="button" data-a="name">Nombrar</button><button class="btn" type="button" data-a="idea">Idea</button></div></details>';
    } else h += '<div class="sub">' + ({ dog: 'Acércate con calma y acarícialo (<b>E</b>) para ganarte su confianza.', cat: 'Es tímido: quédate quieto cerca, acarícialo (<b>E</b>) y muéstrale acrobacias desde lejos.', fox: 'Vive junto a su tronco hueco, en el rincón del fondo (al este de la salida). Es muy desconfiado: acércate despacio, quédate quieto y medita cerca; huye si corres.', bird: 'Se posa arriba del muro bajo, junto a los platos. Medita cerca (<b>M</b>): la onda de calma la acerca y termina posándose en tu hombro.' }[P.kind] || '') + '</div>';
    if (P.tamed && PETS.length > 1) {
      const mine = COMBOS.filter(C => C.a === P.kind || C.b === P.kind);
      h += '<details class="psec" data-s="cmb"' + (PET_UI.open.cmb ? ' open' : '') + '><summary>Combos</summary><ul class="hab">' + mine.map(C => { const ok = comboReady(C), o = PETS.find(q => q.kind === (C.a === P.kind ? C.b : C.a)); return '<li class="' + (ok ? 'on' : 'off') + '"><div class="hh"><span class="hn">' + C.n + '</span></div><div class="hd">' + C.d + (ok ? ' · tecla K' : ' · necesita ' + (o ? (o.petName || 'al ' + o.noun) : 'otra mascota') + ' a tu lado y sus dones') + '</div></li>'; }).join('')
        + COMBOS_PASSIVE.map(C => '<li class="on"><div class="hh"><span class="hn">' + C.n + '</span></div><div class="hd">' + C.d + '</div></li>').join('') + '</ul></details>';
    }
    h += '</div>';
    el.innerHTML = tabs + h + '<div class="sub psocial" data-f="social"></div>'
      + '<details class="psec help" data-s="ayuda"><summary>Cómo funciona</summary><div class="sub phelp">' + (isTouch ? '<b>Órdenes</b> abre la barra (aullar y llevarlo en hombros también están ahí) · mantén <b>Lanzar</b> para tirar la pelota más lejos.' : '<b>1–9</b> órdenes · <b>T</b> pelota · <b>O</b> olfato · <b>L</b> aullar juntos · <b>P</b> llevarlo en los hombros. El lobo está siempre contigo: el vínculo no deja que se separen.')
      + ' Sube de nivel meditando juntos (<b>M</b>), practicando órdenes, jugando, llevándolo en hombros y premiándolo con una caricia (<b>E</b>) justo después de obedecer. Cada nivel da un punto para mejorar habilidades. Tiene 5 fases: es cachorro bastante tiempo (Nv 1–5); cuando llega al nivel de la fase siguiente queda <b>listo para crecer</b> y cambia en un rito al meditar con él.</div></details>';
  }
  const q = (root, f) => root.querySelector('[data-f="' + f + '"]');
  const P = PETS.find(p => p.kind === PET_UI.tab), card = P && el.querySelector('.pcard[data-k="' + P.kind + '"]');
  if (card) {
    const set = (f, v) => { const i = q(card, f), s = q(card, f + 'v'); if (i) i.style.width = (v * 100).toFixed(0) + '%'; if (s) s.textContent = Math.round(v * 100); };
    const m = q(card, 'mood'); if (m) m.textContent = P.inWorld ? petMoodWord(P) : 'descansa';
    const sb = q(card, 'sub'); if (sb) sb.textContent = petTraits(P);
    set('en', P.mood.energy); if (P.tamed) set('af', P.mood.affection); else set('tr', P.trust); set('cu', P.mood.curiosity);
    if (P.need) { set('fo', P.need.food); set('cl', P.need.clean); set('wt', P.wet || 0); }
    const lv = petLv(P), b = P.bond || 0, T = plvOf(P), nx = T[lv + 1], pr = P.tamed ? (nx ? (b - T[lv]) / (nx - T[lv]) : 1) : P.trust;
    const ring = q(card, 'ring'); if (ring) ring.setAttribute('stroke-dasharray', (pr * 100).toFixed(1) + ' 100');
    const xv = q(card, 'xpv'); if (xv) xv.textContent = !P.tamed ? 'Confianza ' + Math.round(P.trust * 100) + ' %' : nx ? Math.floor(b) + ' / ' + nx + ' de experiencia para el Nv ' + (lv + 1) : 'Nivel máximo';
    if (P.tamed) for (const k in P.skills) { const i = q(card, 's-' + k), l = q(card, 'l-' + k); if (i) i.style.width = (P.skills[k] * 100).toFixed(0) + '%'; if (l) l.textContent = P.learned[k] ? '★' : Math.round(P.skills[k] * 100) + '%'; }
  }
  const so = q(el, 'social'); if (so) so.textContent = (PETS.length > 1 ? 'Se llevan entre ellos ' + Math.round(PET_SOCIAL.v * 100) + ' % · ' : '') + 'Energía del todo ' + Math.round(SPIRIT.v) + ' / ' + SPIRIT.max;
}
function updatePets(dt, now) {
  if (pl.ground && pl.state !== 'climb') MONK_G.copy(pl.pos);
  navBudget = isTouch ? 1 : 2;                     // como mucho dos búsquedas de camino por cuadro (una en el teléfono)
  const monkGround = pl.ground ? pl.pos.y : pl.pos.y - Math.max(0, AN.gDist), mhs = Math.hypot(pl.vel.x, pl.vel.z), monkIdle = mhs < 0.6;
  const events = monkEvents();
  if (AN.faceTo != null) {                           // al hablarles, el monje se gira hacia ellas (con pasitos)
    if (mhs > 0.6 || !pl.ground) AN.faceTo = null;
    else { let d = AN.faceTo - pl.face; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 0.03) AN.faceTo = null; else pl.face += d * Math.min(1, dt * 7); }
  }
  let runStart = false;                                // el monje estaba quieto y salió corriendo
  if (mhs < 1.5) { MEV.idleT = (MEV.idleT || 0) + dt; if (MEV.idleT > 1.5) MEV.armed = true; } else { MEV.idleT = 0; if (MEV.armed && mhs > 4.5) { runStart = true; MEV.armed = false; } }
  let near = null, nearD = 1e9;
  const BC = { mhs, monkIdle, monkGround, events };
  for (const P of PETS) {
    if (P.toTodoT > 0 && (P.toTodoT -= dt) <= 0) petDismiss(P);           // recién domesticada sin lugar: se va al todo
    if (P.light) P.light.visible = P.inWorld && !soloHidden(P);
    if (!P.inWorld || soloHidden(P)) continue;                              // descansa en el todo (o en pausa: modo solo el lobo)
    if (P.flier) { const d = birdUpdate(P, dt, now, BC); if (d < 1.7 && d < nearD) { near = P; nearD = d; } continue; }   // el ave tiene su propio vuelo
    { const gT = petGrowthTo(P);                                            // crece de a poco cuando cambia de fase; aparece al invocarla
      if (Math.abs(P.growth - gT) > 1e-3 || P.summonT > 0) { P.growth += (gT - P.growth) * Math.min(1, dt * 1.2); if (Math.abs(P.growth - gT) < 0.002) P.growth = gT; P.summonT = Math.max(0, P.summonT - dt); petApplyGrowth(P); } }
    P.spiritCd -= dt; P.spiritT -= dt; P.howlCd -= dt; P.tiredCd -= dt; P.tripT -= dt; P.wobT -= dt; P.burst = 0; P.medGlowT = (P.medGlowT || 0) - dt; P.routineCd -= dt; P.shakeT -= dt; P.rainSoon = (P.rainSoon || 0) - dt; P.fireCd = (P.fireCd || 0) - dt; P.giftCd = (P.giftCd || 30) - dt;
    const st = petStats(P), M = P.mood;
    const dx = pl.pos.x - P.pos.x, dz = pl.pos.z - P.pos.z, dist = Math.hypot(dx, dz), sameLevel = Math.abs(monkGround - P.pos.y) < 0.6;
    P.petCd -= dt; P.modeT -= dt; P.fleeT -= dt; P.dartT = (P.dartT || 0) - dt; P.strT = (P.strT || 0) - dt;
    P.navT -= dt; P.navCd -= dt; P.hopCd -= dt; P.landT = Math.max(0, P.landT - dt);
    P.emoT -= dt; P.actCd -= dt; P.barkCd -= dt; P.voiceT -= dt; P.scaredT += dt; P.petT = Math.max(0, P.petT - dt); P.blinkSlow = Math.max(0, P.blinkSlow - dt);
    P.rewardT = Math.max(0, P.rewardT - dt); P.tiltT -= dt; P.lookAway -= dt; P.lookAtBall -= dt; P.tagT -= dt; P.barkT -= dt; P.batT -= dt; P.stepV = 0;
    // ánimo y reacciones a lo que hace el monje
    petMood(P, dt, dist, sameLevel);
    for (const e of events) petReact(P, e, dist, sameLevel, st);
    if (P.careIn > 0 && (P.careIn -= dt) <= 0 && !P.sleep) petAct(P, 'care', 3.4);
    if (P.cmdQ && (P.cmdQ.t -= dt) <= 0) { const c = P.cmdQ.cmd; P.cmdQ = null; const [t, ok] = petDoCommand(P, c); if (t) sayAdd(P, t, ok); }   // le llega la orden
    const sheltered = shelteredAt(P.pos.x, P.pos.y, P.pos.z); petNeeds(P, dt, sheltered);
    if (!(AN.medT >= 0)) { P.medCall = 0; P.medDelay = 0; }
    else if (!P.tamed && !P.medCall && MED.waveR > 0 && dist <= MED.waveR && dist < 11) { P.medCall = 2; P.trust = Math.min(0.999, P.trust + 0.08); emote(P, 'n', 1); ringPulse(P.pos.x, P.pos.y, P.pos.z, 0.1, 0.8, 0.9, 0xb388eb, 0.4); }   // la calma también acerca a los salvajes
    else if (!P.medCall && MED.waveR > 0 && dist <= MED.waveR && dist < 11 && P.tamed && abil(P, 'medit') && sameLevel) {   // la onda de calma la alcanza
      P.medCall = 1; P.medDelay = 0.7 + Math.random() * 0.9; P.medGlowT = 1.6; P.lookAway = 0; P.play = null;
      ringPulse(P.pos.x, P.pos.y, P.pos.z, 0.1, 0.9 * P.growth + 0.3, 0.9, P.dog ? 0xffc46b : 0x6ff0e2, 0.45); emote(P, 'n', 1.2);
      if (P.dog) petVoice(P, 'sigh', 0.5); else P.blinkSlow = 1;
    }
    if (P.medCall === 1 && !P.sleep) { if (P.act && P.act.kind !== 'medit' && ['sniff', 'rub', 'watch', 'shake'].includes(P.act.kind)) petEndAct(P); }
    if (P.medCall === 1 && (P.medDelay -= dt) <= 0) {                  // tras un instante se levanta y va hacia ti, sin apuro
      P.medCall = 2;
      if (!P.climbing && !P.ether && !P.sleep && !P.stay && !P.jump && M.fear < 0.3 && !(P.act && ['medit', 'fetch', 'track', 'vision', 'come', 'climb'].includes(P.act.kind))) { P.hold = null; P.play = null; petAct(P, 'medit', 9999); }
    }
    // confianza
    if (!P.tamed && sameLevel) {
      if (dist < 2.4 && mhs < 1.5) P.trust = Math.min(1, P.trust + dt * (P.dog ? 0.05 : 0.03));
      if (dist < 3.5 && mhs > 5 && P.fleeT <= 0 && P.mode !== 'perched') {
        P.trust = Math.max(0, P.trust - 0.08); P.fleeT = 1.3; P.mode = 'flee'; P.play = null; P.path = null; P.act = null; M.fear = Math.max(M.fear, 0.4);
        if (P.voiceT <= 0) { petVoice(P, P.dog ? 'bark' : 'hiss', 0.6); P.voiceT = 3; }
      }
      if (P.trust >= 1) { P.tamed = true; P.mode = 'follow'; P.path = null; P.act = null; M.affection = Math.max(M.affection, 0.45); petTameSlot(P); flash('¡El ' + P.noun + ' te sigue!', '#ff8fb5'); sayAdd(P, '', true, 'Ponle nombre en Mascotas y dale órdenes' + (isTouch ? ' con el botón Órdenes' : ' con las teclas 1–9')); addXP(30); heart(new V3(P.pos.x, P.pos.y + 0.6, P.pos.z), 5); petVoice(P, P.dog ? 'bark' : 'chirp'); savePets(); }
    }
    if (dist < 1.7 && Math.abs(monkGround - P.pos.y) < 1.7 && dist < nearD) { near = P; nearD = dist; }
    // te extrañó: si estuviste lejos un rato y vuelves, sale a recibirte
    if (P.tamed) { if ((dist > 14 && P.speed < 1) || P.stranded) P.awayT += dt; else if (P.awayT > 6 && dist < 9 && sameLevel && !P.act && !P.sleep && !P.jump && !P.hold && !P.stay && M.fear < 0.3) { petAct(P, 'greet', 9); P.awayT = 0; } else if (dist < 9) P.awayT = 0; }
    // sueño: si está cansado y tranquilo, se echa a dormir; se despierta si pasas corriendo o descansó lo suficiente
    if (P.sleep) {
      if (P.emoT <= 0) emote(P, 'z', 2.4);
      if (M.energy > 0.97 || (dist < 2.6 && mhs > 3) || (P.tamed && dist > 9 && mhs > 1.5)) petWake(P, false);
    } else {
      const calm = P.speed < 0.2 && !P.jump && !P.leap && !P.act && !P.play && M.fear < 0.2 && !P.stranded && (P.mode === 'idle' || P.mode === 'follow' || P.mode === 'perched') && (!P.tamed || monkIdle);
      P.drowsyT = calm && M.energy < (P.dog ? 0.2 * (P.tamed ? WPH[petPhase(P)].nap : 1) : 0.32) ? P.drowsyT + dt : 0;
      if (P.drowsyT > 3) {                                                  // con sueño: si su lugar favorito está cerca, va a dormir ahí
        const F = P.tamed ? favSpot(P) : null;
        if (F && Math.hypot(F.x - P.pos.x, F.z - P.pos.z) > 1 && Math.hypot(F.x - P.pos.x, F.z - P.pos.z) < 32) { petAct(P, 'gosleep', 30, { spot: F }); P.drowsyT = 0; }
        else if (P.carried) P.drowsyT = 0;
        else if (P.dog) { petAct(P, 'circle', 1.3 + Math.random() * 0.8); P.drowsyT = 0; }
        else { P.sleep = true; P.drowsyT = 0; P.path = null; }
      }
    }
    // el mundo: lluvia (refugio), fuego (miedo o calor) y rutinas (comer, acicalarse, regalos)
    if (!P.sleep && !P.jump && !P.climbing && !P.ether && M.fear < 0.5) {
      const busy = P.act && ['shelter', 'medit', 'fetch', 'track', 'vision', 'dig', 'climb', 'chasePet', 'come'].includes(P.act.kind);
      if ((WORLD_FX.rain > (P.kind === 'cat' ? 0.2 : 0.35) || (P.rainSoon > 0 && rainHates(P))) && rainHates(P) && !sheltered && !busy && !(P.stay && P.kind !== 'cat')) {
        const S = shelterFor(P); if (S) { if (P.stay && P.tamed) sayAdd(P, 'no aguanta la lluvia y corre a refugiarse', false); P.hold = null; P.stay = null; P.play = null; petAct(P, 'shelter', 150, { s: S }); if (P.tamed && P.voiceT <= 0) { petVoice(P, P.dog ? 'whine' : 'meow', 0.5); P.voiceT = 4; } }
      } else if (WORLD_FX.rain > 0.35 && P.dog && !rainHates(P) && !busy && Math.random() < dt * 0.15 * P.pers.play) { M.excite = Math.min(1, M.excite + 0.4); if (!P.act && !P.hold && !P.stay) P.play = { kind: 'zoom', t: 0, dur: 2.5, a0: Math.atan2(P.pos.z - pl.pos.z, P.pos.x - pl.pos.x), dir: 1 }; sparkBurst(P.pos.x, P.pos.y, P.pos.z, 0x9fc4ff, 6); }   // al lobo juguetón le encanta la lluvia
      if (P.dog && P.wet > 0.45 && !P.act && Math.random() < dt * 0.25) { P.shakeT = 0.75; petShakeDry(P); }
      const Fn = fireNear(P.pos.x, P.pos.z, P.pos.y);
      if (Fn && P.fireCd <= 0) {
        if (Fn.d < 2 && !fireCalm(P) && !(P.act && ['avoidFire', 'shelter', 'eat'].includes(P.act.kind))) { P.fireCd = 2.5; petAct(P, 'avoidFire', 1.6, { f: Fn.f }); emote(P, '!', 1); if (P.kind === 'cat') M.fear = Math.max(M.fear, 0.32); else if (P.dog && Math.random() < 0.5) petVoice(P, 'bark', 0.5); }
        else if (P.wet > 0.3 && WORLD_FX.rain < 0.15 && Fn.d < 25 && fireCalm(P) && !P.act && !P.hold && !P.stay && (!P.tamed || monkIdle || dist < 14)) { P.fireCd = 30; petAct(P, 'warm', 50, { f: Fn.f }); }
      }
      routineCheck(P, dist, monkIdle, sheltered);
      if (P.kind === 'fox' && abil(P, 'regalos') && P.giftCd <= 0 && !P.act && !P.hold && !P.stay && monkIdle && dist < 6 && (MEV.idleT || 0) > 5 && Math.random() < dt * 0.05) {   // regalo del zorro
        const a = Math.random() * 6.28, k = NAV.near(P.pos.x + Math.cos(a) * 7, P.pos.z + Math.sin(a) * 7, P.pos.y, 3);
        if (k >= 0) { petAct(P, 'gift', 30, { ph: 'go', x: NAV.cx(k), z: NAV.cz(k), t2: 0 }); P.giftCd = 90 + Math.random() * 60; }
      }
    }
    if (P.gemM) P.gemM.visible = !!P.gem;
    // camino pendiente: se calcula si queda presupuesto en este cuadro
    if (P.wantPath && navBudget > 0 && P.navCd <= 0 && !P.jump && !P.leap) {
      navBudget--; P.wantPath = false; P.navCd = 0.35;
      const res = NAV.find(P.pos.x, P.pos.z, P.pos.y, P.goal.x, P.goal.z, P.goal.y, st, isTouch ? 3500 : 6000);   // en el teléfono, búsquedas más cortas
      P.path = res ? NAV.waypoints(res) : null; P.pi = 0; P.partial = !res || (!res.reached && (!res.exhausted || res.bestD < 4)); P.reached = !!res && res.reached;   // lejos pero sin descartar: avanza hacia allá y vuelve a buscar
      if (P.path && !P.path.length) P.path = null;
      P.navT = P.partial ? 2.5 : res && res.exhausted ? 0.8 : 1.3; P.best = 1e9; P.stuckT = 0;
    }
    // comportamiento: tx/tz = hacia dónde avanzar ahora (por el camino o directo); want = velocidad deseada
    let tx = null, tz = null, want = 0; P.lookAt = null;
    const tiredK = lerp(0.78, 1, clamp(M.energy / 0.3, 0, 1));             // cansado, corre menos
    const wasPace = P.mode === 'pace';
    if (P.jump || P.leap) { /* en el aire o tomando impulso */ }
    else if (P.hmCtrl) { tx = P.hmCtrl.tx; tz = P.hmCtrl.tz; want = P.hmCtrl.want; P.lookAt = null; P.mode = 'follow'; }   // lo manejas tú
    else if (P.sleep) { want = 0; }
    else if (!P.dog && M.fear > 0.3) {                                     // erizado: se queda mirándote y toma distancia
      P.lookAt = { x: pl.pos.x, y: pl.pos.y + 1, z: pl.pos.z };
      if (P.scaredT > 0.6 && dist < 3.4) { const l = dist || 1; tx = P.pos.x - dx / l * 2; tz = P.pos.z - dz / l * 2; want = 2.3; }
    }
    else if (P.dog && M.fear > 0.3 && P.scaredT < 0.6) { want = 0; P.lookAt = { x: pl.pos.x, y: pl.pos.y + 1, z: pl.pos.z }; }   // se encoge un instante
    else if (P.hold || P.stay) {                                          // obedece: sentado, echado o esperando donde le dijiste
      const S = P.stay; P.play = null;
      if (P.act && !CMD_HOLD_OK[P.act.kind]) petEndAct(P);
      if (P.act) { const r = petActStep(P, dt, st, dist, mhs, monkIdle); tx = r.tx; tz = r.tz; want = r.want; }
      else {
        P.lookAt = { x: pl.pos.x, y: pl.pos.y + 1.1, z: pl.pos.z };
        let back = false;
        if (S) {
          S.t += dt; const dS = Math.hypot(S.x - P.pos.x, S.z - P.pos.z);
          if (dS > 0.55 && !P.jump && !P.leap && Math.abs(S.y - P.pos.y) < 0.4) { tx = S.x; tz = S.z; want = Math.min(1.5, 0.4 + dS * 1.5); back = true; }   // lo movieron de su sitio: vuelve
          if (dist > 4) S.away = true;
          if (S.away && dist < 3 && mhs < 3) {                            // volviste y no se movió: ¡bien!
            P.stay = null; P.holdT = 1.5; petLearn(P, 'quieto', S.ball ? 0.09 : 0.05); petBond(P, S.ball ? 5 : 4); P.rewardT = 4; P.rewardCmd = 'quieto';
            M.affection = Math.min(1, M.affection + 0.02); P.dirty = true; emote(P, 'n', 1.3); heart(new V3(P.pos.x, P.pos.y + P.legLen + 0.3, P.pos.z), 2); addXP(S.ball ? 8 : 5);
            sayAdd(P, S.ball ? 'aguantó sin ir por la pelota' : 'te esperó', true); petVoice(P, P.dog ? 'yip' : 'chirp', 0.7);
          } else if (S.t > S.max) {                                         // se cansó de esperar
            P.stay = null; P.hold = null; petAct(P, 'come', 20); emote(P, '?', 1); sayAdd(P, 'se cansó de esperar y va contigo', false);
          } else if (S.away && dist > 5 && P.voiceT <= 0 && Math.random() < dt * 0.25) { petVoice(P, P.dog ? 'whine' : 'meow', 0.5); P.voiceT = 5; }   // te llama desde lejos
        } else if ((P.holdT -= dt) <= 0 || dist > Math.max(7, P.holdD + 2) || (mhs > 3.5 && dist > 2.5)) { P.hold = null; P.holdD = 0; }
        if (!back && P.hold) { let d = Math.atan2(dx, dz) - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 1.1 && dist > 0.5) { tx = pl.pos.x; tz = pl.pos.z; want = 0; } }   // se acomoda para mirarte
      }
    }
    else if (P.mode === 'perched') {
      if (P.modeT <= 0 || (P.tamed && (dist > 4.5 || mhs > 2)) || (!P.tamed && dist < 2.5 && mhs > 4)) { if (P.tamed) P.mode = 'follow'; else petWander(P); }   // el camino de vuelta incluye el salto hacia abajo
    } else if (P.mode === 'toPerch') {
      const t = petSteer(P);
      if (t) { tx = t.x; tz = t.z; want = 2.4; }
      else if (!P.wantPath && !P.leap) { if (Math.abs(P.pos.y - P.perchY) < 0.25) { P.mode = 'perched'; P.modeT = 5 + Math.random() * 4; } else { P.mode = P.tamed ? 'follow' : 'idle'; P.modeT = 1; } }
      if (P.modeT < -10 || (P.tamed && mhs > 2)) { P.mode = P.tamed ? 'follow' : 'idle'; P.path = null; }
    } else if (P.act && P.tamed && mhs > 3.5 && !['care', 'greet', 'watch', 'come', 'fetch', 'track', 'vision', 'climb', 'shelter', 'dig', 'chasePet', 'gift', 'cTackle', 'cScratch', 'cBite', 'cGuard', 'howl', 'tired', 'mouse'].includes(P.act.kind)) { petEndAct(P); P.actCd = 0.5; }   // sales corriendo: deja lo que hacía y te sigue
    else if (P.act) { const r = petActStep(P, dt, st, dist, mhs, monkIdle); tx = r.tx; tz = r.tz; want = r.want * tiredK; }
    else if (P.play) {
      // el lobo juega: reverencia de juego, saltitos o vueltas corriendo alrededor del monje
      P.play.t += dt;
      if (P.play.kind === 'zoom') { const a = P.play.a0 + P.play.t * 2.4 * P.play.dir; tx = pl.pos.x + Math.cos(a) * 2.6; tz = pl.pos.z + Math.sin(a) * 2.6; want = 6.2 * tiredK; P.path = null; }
      if (P.play.t > P.play.dur || mhs > 2.5) P.play = null;
    } else if (P.mode === 'flee' && P.fleeT > 0) { const l = dist || 1; tx = P.pos.x - dx / l * 3; tz = P.pos.z - dz / l * 3; want = P.dog ? 4 : 5; }
    else if (P.ether) {                                                    // paso etéreo: va directo hacia ti, atravesando lo que haya
      P.ether.t += dt; tx = MONK_G.x; tz = MONK_G.z; want = Math.min(st.run * 1.15, 1 + dist * 2);
      if ((dist < 1.3 && Math.abs(MONK_G.y - P.pos.y) < 0.5) || P.ether.t > 10) { P.ether = null; P.spiritT = 0.4; P.path = null; P.goalSet = false; P.wantPath = true; P.stuckN = 0; }
    }
    else if (P.tamed) {
      // corriendo: el lobo va a tu lado, a tu ritmo (si el lado está libre); si no, te sigue por el camino que pueda
      let paced = false;
      if (P.dog && abil(P, 'pace') && !P.partial && M.energy > 0.15 && mhs > 3.4 && dist < 9 && Math.abs(MONK_G.y - P.pos.y) < 0.5 && pl.pos.y - MONK_G.y < 3) {
        const ux = pl.vel.x / mhs, uz = pl.vel.z / mhs;
        for (let tries = 0; tries < 2 && !paced; tries++) {
          const sd = P.paceSide, ox = pl.pos.x + uz * sd * 1.05 + ux * 0.25, oz = pl.pos.z - ux * sd * 1.05 + uz * 0.25;
          if (NAV.okAt(ox, oz, P.pos.y) && NAV.okAt(ox + ux * 1.2, oz + uz * 1.2, P.pos.y) && NAV.lineOK(P.pos.x, P.pos.z, ox, oz, P.pos.y)) {
            const ex = ox - P.pos.x, ez = oz - P.pos.z, along = ex * ux + ez * uz;
            if (Math.hypot(ex, ez) < 8) { tx = ox + ux * 1.6; tz = oz + uz * 1.6; want = clamp(mhs + along * 2.2, 0, st.run * (1.05 + 0.15 * rank(P, 'pace'))) * tiredK; paced = true; P.mode = 'pace'; P.path = null; P.stranded = false; }
          } else P.paceSide = -P.paceSide;
        }
      }
      if (!paced) {
        if (wasPace) { P.navT = 0; P.goalSet = false; }
        P.mode = 'follow';
        const side = P.dog ? -1 : P.kind === 'fox' ? -0.35 : 1, back = P.kind === 'fox' ? 2.3 : 1.3, fx = Math.sin(pl.face), fz = Math.cos(pl.face), close = lerp(1.2, 0.8, M.affection) * (P.dog ? MJ.dogDist * (P.tamed ? WPH[petPhase(P)].close : 1) : 1);   // más cariño, más cerca · el zorro va atrás, al medio
        const sx = MONK_G.x - fx * back * close + fz * 1.2 * close * side, sz = MONK_G.z - fz * back * close - fx * 1.2 * close * side;
        let k = NAV.near(sx, sz, MONK_G.y, 3); if (k < 0) k = NAV.near(MONK_G.x, MONK_G.z, MONK_G.y, 5);
        if (k >= 0) petPlanTo(P, NAV.cx(k), NAV.cz(k), NAV.h[k]); else petPlanTo(P, MONK_G.x, MONK_G.z, MONK_G.y);
        const t = petSteer(P), rem = P.path ? petRemaining(P) : Math.hypot(P.goal.x - P.pos.x, P.goal.z - P.pos.z);
        const lx = k >= 0 ? NAV.cx(k) : MONK_G.x, lz = k >= 0 ? NAV.cz(k) : MONK_G.z, dLive = Math.hypot(lx - P.pos.x, lz - P.pos.z);
        if (t) {
          tx = t.x; tz = t.z;
          if (!P.partial && k >= 0 && P.pi === P.path.length - 1 && !P.path[P.pi].jump && Math.abs(NAV.h[k] - P.path[P.pi].y) < 0.4 && Math.hypot(lx - t.x, lz - t.z) < 4) { tx = lx; tz = lz; }   // último tramo: apunta a donde estás ahora, no a donde estabas
          const far = Math.max(rem, dLive);
          want = Math.min(far > 3.5 ? st.run * (1 + clamp((dLive - 2.5) / 5, 0, 0.45)) * tiredK : st.walk, 0.6 + far * 2.2) * (P.dog ? MJ.dogSpeed : 1);   // si quedó lejos, acelera para alcanzarte
        }
        else if (!P.wantPath && !P.leap && rem > 1.0 && P.navT <= 0) P.wantPath = true;
        P.stranded = P.partial && (!P.path || rem < 0.6);                   // no puede llegar hasta ti: espera abajo mirándote
        if ((P.stranded || P.stuckN >= 2) && (P.dog ? petPhase(P) >= 3 : petLv(P) >= 9) && dist > 2.5 && dist < 40 && M.fear < 0.3 && petSpiritMove(P, st)) { P.stranded = false; }   // forma del todo: salta, trepa o atraviesa
        if (P.dog && petPhase(P) === 0 && !P.carried && !P.act && M.energy < 0.12 && dist > 4 && mhs > 2 && P.tiredCd <= 0) { P.tiredCd = 40; petAct(P, 'tired', 45); }
        if (P.stranded && P.voiceT <= 0 && dist < 14) { petVoice(P, P.dog ? 'whine' : 'meow', 0.8); P.voiceT = 4 + Math.random() * 4; if (P.dog) emote(P, '?', 1); }   // te llama
        // si no avanza, busca otro camino; si sigue atascado (o quedó muy lejos) y no lo estás viendo, aparece junto a ti
        if (P.path) { if (rem < P.best - 0.25) { P.best = rem; P.stuckT = 0; } else if ((P.stuckT += dt) > 2.5) { P.stuckT = 0; P.stuckN++; P.wantPath = true; P.navT = 0; } }
        else P.stuckN = 0;
        if ((P.stuckN >= 3 || dist > 45) && P.reached && !P.wantPath && k >= 0 && Math.hypot(P.goal.x - NAV.cx(k), P.goal.z - NAV.cz(k)) < 1.5 && Math.abs(P.goal.y - NAV.h[k]) < 0.4 && !P.leap && petOffscreen(P)) { P.pos.set(NAV.cx(k), NAV.h[k], NAV.cz(k)); P.path = null; P.stuckN = 0; P.vy = 0; P.wantPath = true; }
        if (!t && !P.leap && monkIdle && !(AN.medT >= 0) && dist < 3.5 && !P.stranded && P.actCd <= 0 && M.energy > 0.25) {   // (mientras meditas, se calman)   // a tu lado y tranquilo: hace cosas suyas
          if (P.dog && P.tamed && wolfIdle(P, dt)) {}
          else if (P.dog && Math.random() < dt * 0.3 * (0.4 + P.pers.play) * (P.tamed ? WPH[petPhase(P)].play : 1)) { const kk = ['bow', 'zoom', 'hop'][Math.floor(Math.random() * 3)]; P.play = { kind: kk, t: 0, dur: kk === 'zoom' ? 3.5 : 1.4, a0: Math.atan2(P.pos.z - pl.pos.z, P.pos.x - pl.pos.x), dir: Math.random() < 0.5 ? -1 : 1 }; }
          else if (!P.dog && M.affection > 0.45 && Math.random() < dt * 0.025) petAct(P, 'rub', 4.5);
          else if (M.curiosity > 0.7 && Math.random() < dt * 0.35) petSniff(P);
          else if ((abil(P, 'alto') || abil(P, 'explora')) && Math.random() < dt * (P.dog ? 0.035 : 0.06) * (0.6 + petAgi(P))) petGoPerch(P, 6);   // se sube a las cosas
          else if ((abil(P, 'explora') || (!P.dog && abil(P, 'pelota'))) && BALL.st === 'free' && BALL.rest && Math.hypot(BALL.pos.x - P.pos.x, BALL.pos.z - P.pos.z) < 7 && Math.random() < dt * 0.06 * (0.4 + P.pers.play)) petStartFetch(P, false);   // juega solo con la pelota (el lobo te la trae)
          if (!P.dog && Math.random() < dt * 0.05) P.strT = 1.8;
          if (!P.dog && P.voiceT <= 0 && Math.random() < dt * 0.04 * (0.4 + P.pers.vocal)) { petVoice(P, Math.random() < 0.6 ? 'meow' : 'chirp', 0.6); P.voiceT = 6; }   // te conversa
        }
      }
    } else {
      const BB = P.dog && self.HM_BOND, curious = (P.dog || P.trust > 0.1) && dist < (BB ? BB.reach : P.dog ? 5 : 3.5) && dist > (BB ? BB.comfort : 1.2) && mhs < (BB ? BB.calm : 1.5) && sameLevel;   // el lobo es curioso; el gato, más tímido
      if (dist < 2.6 && mhs < 1.5 && sameLevel && P.mode === 'walk' && !curious && !(BB && (BB.comfort > 50 || dist < BB.comfort - 0.4))) { P.mode = 'idle'; P.modeT = 3; P.path = null; }
      if (curious) { tx = pl.pos.x; tz = pl.pos.z; want = dist > (BB ? BB.comfort + 0.25 : 1.5) ? (BB ? BB.speed : 0.9) : 0; P.mode = 'curious'; P.path = null; }
      else if (P.mode === 'walk') {
        const t = petSteer(P);
        if (t) { tx = t.x; tz = t.z; want = (P.dog ? 1.3 : 1.0) * tiredK; }
        else if (!P.wantPath && !P.leap) { P.mode = 'idle'; P.modeT = 2 + Math.random() * 4; if (!P.dog && Math.random() < 0.4) P.strT = 1.8; }
        if (P.modeT < -12) { P.mode = 'idle'; P.modeT = 2; P.path = null; }
      }
      else if (P.mode !== 'idle') { P.mode = 'idle'; P.modeT = 1.5; }      // terminó de huir o de curiosear
      else if (P.modeT <= 0 && !P.sleep) { if (M.curiosity > 0.7 && petSniff(P)) {} else if (!(!P.dog && Math.random() < 0.4 && petGoPerch(P))) petWander(P); }
      if (P.dog && P.trust > 0.35 && dist < 3 && mhs < 0.6 && !P.play && Math.random() < dt * 0.2) P.play = { kind: 'bow', t: 0, dur: 1.3, a0: 0, dir: 1 };
      if (!P.dog && P.mode === 'walk' && Math.random() < dt * 0.35) P.dartT = 0.45;   // el gato da carreritas rápidas
      if (P.dartT > 0 && want > 0) want = 3.8;
    }
    if (P.lookAtBall > 0 && BALL.st === 'free' && !(P.act && P.act.kind === 'fetch')) P.lookAt = BALL.pos;
    if (P.medCall === 1 && !P.sleep) P.lookAt = { x: pl.pos.x, y: pl.pos.y + 1, z: pl.pos.z };   // la onda la alcanzó: te mira   // sigue la pelota con la mirada
    // el lobo invita al gato a jugar cuando los dos están tranquilos y cerca
    if (P.dog && !P.act && !P.play && !P.sleep && !P.jump && !P.hold && !P.stay && !(AN.medT >= 0) && P.actCd <= 0 && mhs < 1 && M.energy > 0.4 && M.fear < 0.2) {
      const C = PETS.find(o => o.kind === 'cat' && o.inWorld);
      if (C && C.inWorld && !C.act && !C.sleep && !C.jump && !C.hold && !C.stay && Math.hypot(C.pos.x - P.pos.x, C.pos.z - P.pos.z) < 4.5 && Math.abs(C.pos.y - P.pos.y) < 0.4 && Math.random() < dt * (0.02 + 0.07 * P.pers.play + 0.08 * M.excite)) petAct(P, 'bowCat', 2, { other: C });
    }
    // si el monje viene corriendo directo hacia una mascota que lo sigue, ella salta a un lado
    if (P.tamed && P.mode !== 'pace' && !P.jump && !P.leap && !P.sleep && P.hopCd <= 0 && mhs > 4.5 && dist < 1.4 && sameLevel) {
      const vx = pl.vel.x / mhs, vz = pl.vel.z / mhs;
      if (-(dx * vx + dz * vz) / (dist || 1) > 0.55) {
        let px = vz, pz = -vx; if (-dx * px - dz * pz < 0) { px = -px; pz = -pz; }
        const hx = P.pos.x + px, hz = P.pos.z + pz;
        if (NAV.okAt(hx, hz, P.pos.y)) { petJump(P, new V3(hx, petGround(hx, hz, P.pos.y), hz), 0.3, () => { P.landT = 0.15; }); P.hopCd = 1.2; P.path = null; P.wantPath = true; }
      }
    }
    // impulso antes de un salto del camino: se agacha, apunta y salta (por encima de la valla si la hay)
    if (P.leap) {
      const L = P.leap; L.t += dt;
      let d = Math.atan2(L.p.x - P.pos.x, L.p.z - P.pos.z) - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 14);
      if (L.t >= 0.14) {
        const p = L.p, dd = Math.hypot(p.x - P.pos.x, p.z - P.pos.z), base = Math.max(P.pos.y, p.y); P.leap = null;
        petJump(P, new V3(p.x, p.y, p.z), 0.28 + 0.1 * dd + 0.07 * Math.abs(p.y - P.pos.y) + 0.08 * Math.max(0, (p.over || 0) - base), () => { P.pi++; P.landT = 0.2; }, p.over);
      }
    }
    P.want = want;
    { const tgt = (P.jump || P.leap || P.tripT > 0) ? 0 : want;                            // acelera de a poco: camina, trota y recién después corre; frena más rápido
      const up = ((P.dog ? 1.8 : 2.2) + (P.dog ? 0.4 : 0.5) * P.speed) * (1 + clamp((dist - 3) / 5, 0, 0.9)) * (0.75 + 0.45 * petAgi(P)) * (1 + 2.2 * (P.burst || 0)) * (P.hmCtrl ? 1.8 : 1), down = P.tripT > 0 ? 12 : P.dog ? 7 : 9;   // si quedó lejos, arranca con más ganas
      P.speed = tgt > P.speed ? Math.min(tgt, P.speed + up * dt) : Math.max(tgt, P.speed - down * dt); }
    if (!P.jump && !P.climbing && !P.ether && !P.sleep && !P.hmCtrl && P.speed > 2.2 && P.tripT <= 0 && Math.random() < dt * 0.22 * (1 - petAgi(P)) ** 2) {   // de cría corre torpe: a veces se tropieza
      P.tripT = 0.75; P.tripSd = Math.random() < 0.5 ? -1 : 1; petVoice(P, P.dog ? 'yelp' : 'chirp', 0.35);
    }
    // girar hacia el destino o hacia el monje; si el giro es grande, frena para no dar vueltas alrededor del punto
    let align = 1;
    if (P.jump || P.leap || P.sleep) { /* la orientación la fija el salto o está durmiendo */ }
    else if (tx !== null && Math.hypot(tx - P.pos.x, tz - P.pos.z) > 0.05) {
      let d = Math.atan2(tx - P.pos.x, tz - P.pos.z) - P.face; d = Math.atan2(Math.sin(d), Math.cos(d));
      P.face += d * Math.min(1, dt * (P.dog ? 7 : 10) * (0.65 + 0.55 * petAgi(P))); align = Math.max(0.2, Math.cos(Math.min(Math.abs(d), 1.4)));
    } else if (dist < 5 && !P.hmCtrl && !(P.act && (P.act.kind === 'sniff' || P.act.kind === 'spin'))) { let d = Math.atan2(dx, dz) - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 1.5); }
    if (!P.jump && !P.leap && !P.hmCtrl && P.speed > 0.05) { const s = P.speed * align * dt; P.pos.x += Math.sin(P.face) * s; P.pos.z += Math.cos(P.face) * s; }
    // altura: arco del salto, o pisar el suelo con caída real si pierde el apoyo
    if (P.jump) {
      const J = P.jump; J.t += dt; const u = clamp(J.t / J.dur, 0, 1);
      P.pos.set(lerp(J.fx, J.to.x, u), lerp(J.fy, J.to.y, u) + 4 * J.hh * u * (1 - u), lerp(J.fz, J.to.z, u));
      if (u >= 1) { P.jump = null; P.pos.copy(J.to); P.vy = 0; if (Math.random() < 0.55 * (1 - petAgi(P)) && !P.climbing) P.wobT = 0.5; if (J.onLand) J.onLand(); }   // de cría a veces aterriza tambaleándose
    } else if (P.ether) { P.pos.y += (MONK_G.y - P.pos.y) * Math.min(1, dt * 2.5); P.vy = 0; }   // paso etéreo: flota a través de todo
    else if (P.climbing) { P.vy = 0; }
    else if (P.hmCtrl) { P.vy = 0; }                                       // lo manejas tú: su cuerpo lo mueve el control del lobo
    else {
      petCollide(P, st.radius);
      const gy = petGround(P.pos.x, P.pos.z, P.pos.y);
      if (gy < P.pos.y - 0.02) { P.vy -= 22 * dt; P.pos.y = Math.max(gy, P.pos.y + P.vy * dt); if (P.pos.y <= gy) { if (P.vy < -4) P.landT = 0.2; P.vy = 0; } }
      else { P.vy = 0; P.pos.y = lerp(P.pos.y, gy, 1 - Math.exp(-dt * 18)); }
    }
    if (P.carried) wolfCarryStep(P, dt);
    if (P.jump && P.act && P.act.kind === 'fetch' && P.act.air && BALL.st === 'free') {   // atrapa la pelota en el aire
      const m = (P.legLen + 0.1) * P.growth, mo = 0.27 * P.growth, d = Math.hypot(BALL.pos.x - (P.pos.x + Math.sin(P.face) * mo), BALL.pos.y - (P.pos.y + m), BALL.pos.z - (P.pos.z + Math.cos(P.face) * mo));
      if (d < 0.4) { P.act.air = false; petGrabBall(P); emote(P, 'n', 1.2); sayAdd(P, '¡la atrapó en el aire!', true); addXP(4); petBond(P, 2); }
    }
    // poses
    const A = P.act, still = P.speed < 0.2 && !P.jump && !P.leap;
    const k3 = 1 - Math.exp(-dt * 3), k6 = 1 - Math.exp(-dt * 6), k10 = 1 - Math.exp(-dt * 10);
    P.sleepW = lerp(P.sleepW, P.sleep ? 1 : 0, 1 - Math.exp(-dt * 1.5));
    const cmdSit = !P.sleep && !P.jump && P.speed < 0.35 && !(A && A.kind === 'spin') && (P.hold === 'sit' || (A && (A.kind === 'paw' || A.kind === 'howl' || A.kind === 'tired' || (A.kind === 'fetch' && (A.ph === 'drop' || A.ph === 'done')) || (A.kind === 'come' && A.arr) || (A.kind === 'track' && A.ph === 'arrive') || (A.kind === 'vision' && A.ph !== 'go' && A.ph !== 'follow') || (A.kind === 'groom' && P.groomK !== 'tail') || ((A.kind === 'shelter' || A.kind === 'warm') && A.arr))));
    const cmdDown = P.hold === 'down' && !P.sleep && !P.jump && P.speed < 0.35 && !A;
    P.sit = lerp(P.sit, !P.climbing && (cmdSit || (still && !P.sleep && P.mode !== 'flee' && !(P.play && P.play.kind !== 'zoom') && P.strT <= 0 && !(A && (A.kind === 'sniff' || A.kind === 'bowCat' || A.kind === 'swat' || A.kind === 'shake' || A.kind === 'spin' || A.kind === 'fetch' || A.kind === 'climb' || A.kind === 'tailchase' || A.kind === 'mouse' || A.kind === 'mark' || A.kind === 'wakeup' || (A.kind === 'sentinel' && P.wph >= 3))) && P.archW < 0.3)) ? 1 : 0, cmdSit ? k6 : k3);
    P.climbW = lerp(P.climbW, P.climbing ? 1 : 0, 1 - Math.exp(-dt * 12));
    P.lie = lerp(P.lie, cmdDown || (A && A.kind === 'medit' && A.arr && A.t > (A.lieAt || 0) && P.speed < 0.3) || (A && (A.kind === 'shelter' || A.kind === 'warm') && A.arr && A.t > (A.lieAt || 0) && P.speed < 0.3) || (A && A.kind === 'groom' && P.groomK === 'tail' && P.speed < 0.3) || still && !P.stranded && !cmdSit && (P.sleep || (!P.dog && P.modeT > 3 && P.mode !== 'perched' && !A)) ? 1 : 0, 1 - Math.exp(-dt * 2));
    P.bowW = lerp(P.bowW || 0, (P.play && P.play.kind === 'bow') || (A && A.kind === 'bowCat') ? 1 : 0, k6);
    P.hopW = lerp(P.hopW || 0, P.play && P.play.kind === 'hop' ? 1 : 0, k6);
    P.strW = lerp(P.strW || 0, P.strT > 0 ? 1 : 0, 1 - Math.exp(-dt * 4));
    P.airW = lerp(P.airW || 0, P.jump || P.hmAir ? 1 : 0, 1 - Math.exp(-dt * 14));
    P.crW = lerp(P.crW, P.leap ? 1 : 0, 1 - Math.exp(-dt * 22));                 // se agacha para tomar impulso
    P.archW = lerp(P.archW, !P.dog && M.fear > 0.25 ? Math.min(1, M.fear * 1.4) : 0, k10);   // gato erizado
    P.cowerW = lerp(P.cowerW, (P.dog && M.fear > 0.3) || (A && A.kind === 'back') ? 1 : 0, k10);   // lobo encogido
    P.sniffW = lerp(P.sniffW, A && ((A.kind === 'sniff' && A.arr) || (A.kind === 'track' && A.ph === 'sniff') || (A.kind === 'gift' && A.ph === 'dig') || (A.kind === 'mark' && A.ph === 'sniff') || (A.kind === 'mouse' && A.ph === 'dig')) ? 1 : 0, k6);
    P.eatW = lerp(P.eatW, A && A.kind === 'eat' && (A.ph === 'eat' || A.ph === 'drink') ? 1 : 0, k6);                 // cabeza en el plato
    P.groomW = lerp(P.groomW, A && A.kind === 'groom' && A.t > 0.4 ? 1 : 0, k6); if (!(A && A.kind === 'groom')) P.groomK = P.groomK || groomKind(P);
    P.digW = lerp(P.digW, A && ((A.kind === 'dig' && A.ph === 'dig') || (A.kind === 'gift' && A.ph === 'dig') || (A.kind === 'mouse' && A.ph === 'dig')) ? 1 : 0, k10);
    P.scrW = lerp(P.scrW || 0, A && A.kind === 'mark' && A.ph === 'scr' ? 1 : 0, k10);   // escarba hacia atrás con las patas traseras   // escarba con las patas delanteras
    P.medW = lerp(P.medW, A && A.kind === 'medit' && A.arr && A.t > (A.lieAt || 0) ? 1 : 0, 1 - Math.exp(-dt * 1.2));   // entra en meditación de a poco
    P.rubW = lerp(P.rubW, A && A.kind === 'rub' ? 1 : 0, k6);
    P.watchW = lerp(P.watchW, A && A.kind === 'watch' ? 1 : 0, k6);
    P.wigW = lerp(P.wigW, P.dog && ((A && A.kind === 'greet' && A.arr) || (M.excite > 0.55 && P.speed < 0.6)) ? 1 : 0, k6);   // menea todo el cuerpo
    P.lickW = lerp(P.lickW, P.dog && A && A.kind === 'care' && dist < 1.1 ? 1 : 0, k6);
    P.pantW = lerp(P.pantW, P.dog && !P.sleep && (M.energy < 0.4 || P.ranT > 0) && P.speed < 4 && !(A && A.kind === 'medit') ? 1 : 0, k3);
    P.alert = lerp(P.alert, (A && (A.kind === 'watch' || A.kind === 'sniff' || A.kind === 'bowCat' || A.kind === 'track' || A.kind === 'vision' || A.kind === 'sentinel' || A.kind === 'mouse' || A.kind === 'howl')) || M.curiosity > 0.6 || M.excite > 0.4 ? 1 : 0, k6);
    P.earFlat = lerp(P.earFlat, Math.max(P.archW, P.cowerW, A && A.kind === 'swat' ? 1 : 0), k10);
    P.stalkW = lerp(P.stalkW, A && (A.kind === 'fetch' || A.kind === 'mouse') && A.ph === 'stalk' ? 1 : 0, k6);                  // gato agazapado ante la pelota
    P.pawW = lerp(P.pawW, A && ((A.kind === 'paw' && A.t > 0.45 && A.t < A.dur - 0.35) || (A.kind === 'track' && A.ph === 'point' && A.t2 > 0.25)) ? 1 : 0, k6);        // levanta la pata
    P.tiltW = lerp(P.tiltW, P.tiltT > 0 ? 1 : 0, k6);                                                    // ladea la cabeza: no entendió
    const swat = A && A.kind === 'swat' ? Math.sin(Math.PI * clamp(A.t / 0.45, 0, 1)) : P.batT > 0 ? Math.sin(Math.PI * clamp(1 - P.batT / 0.4, 0, 1)) : 0;
    const shake = A && A.kind === 'shake' ? Math.sin(Math.PI * clamp(A.t / A.dur, 0, 1)) : P.shakeT > 0 ? Math.sin(Math.PI * clamp(1 - P.shakeT / 0.75, 0, 1)) : 0;
    const ld = P.landT > 0 ? Math.sin(Math.PI * P.landT / 0.2) : 0;               // amortigua al caer
    const ju = P.jump ? clamp(P.jump.t / P.jump.dur, 0, 1) : P.hmAir ? P.hmJu || 0.5 : 0.5;
    // ---------- cuerpo articulado ----------
    // marcha con pies plantados (paso, trote y galope según la velocidad); la cadencia sale del largo del paso, no de un reloj fijo
    const R = P.rig, sz = R.H / 0.3, v = (P.jump || P.hmAir ? 0 : Math.max(P.speed, P.stepV)) / P.growth, stride = R.stride[0] + R.stride[1] * v;
    if (v > 0.02) P.phase += dt * Math.PI * 2 * v / stride;
    const ph = P.phase, amp = clamp(v / 0.5, 0, 1);
    const wGal = smooth((v - (P.dog ? 4.4 : 3.6)) / 1.6); let wWalk = Math.min(1 - smooth((v - (P.dog ? 1.5 : 1.8)) / 1.3), 1 - wGal), wTrot = Math.max(0, 1 - wWalk - wGal);
    if (!P.dog) { wWalk += wTrot * 0.7; wTrot *= 0.3; }                    // el gato casi no trota: pasa de caminar a galopar
    let dFace = P.face - P.prevFace; dFace = Math.atan2(Math.sin(dFace), Math.cos(dFace)); P.prevFace = P.face;
    P.turnS = lerp(P.turnS, dt > 0 ? clamp(dFace / dt, -4, 4) : 0, 1 - Math.exp(-dt * 6));
    // tronco: rebote del paso, balanceo, espalda que se flexiona al galopar y se curva al doblar
    let by = R.H + amp * (wWalk * 0.006 * Math.cos(2 * ph) + wTrot * 0.014 * Math.cos(2 * ph) + wGal * 0.028 * Math.sin(ph)) * sz;
    by += (by - R.H) * 1.3 * Math.max(0, (1 - P.growth) / 0.45);                 // la cría rebota más al andar
    let bp = amp * wGal * 0.07 * Math.sin(ph + 1.3), bz = 0, byaw = 0, broll = amp * wWalk * 0.025 * Math.sin(ph) - P.turnS * v * 0.012;
    let flex = amp * wGal * 0.17 * Math.sin(ph), bendF = P.turnS * 0.07, bendR = -P.turnS * 0.06;
    const sitB = P.sit * (1 - P.lie), hop = P.hopW * Math.abs(Math.sin(now * 7)) * 0.07 * sz;
    by = lerp(by, R.H * (P.dog ? 0.66 : 0.6), sitB); bp = lerp(bp, P.dog ? -0.5 : -0.62, sitB); bz -= 0.03 * sz * sitB;   // sentado sobre las patas traseras
    by = lerp(by, R.H * 0.42, P.lie); bp = lerp(bp, 0.02, P.lie);                                                      // echado
    by -= R.H * (0.12 * P.bowW + 0.2 * P.crW + 0.18 * P.cowerW + 0.1 * ld + 0.1 * P.strW) - R.H * 0.12 * P.archW - hop;
    bp += 0.4 * P.bowW + 0.3 * P.strW + 0.1 * P.cowerW + 0.14 * P.sniffW - 0.05 * P.crW;
    by -= R.H * 0.24 * P.stalkW; bp += 0.08 * P.stalkW; broll -= 0.06 * P.pawW;
    by -= R.H * 0.12 * P.digW; bp += 0.3 * P.digW + 0.12 * P.eatW + 0.14 * P.scrW; broll += (P.groomK === 'scratch' ? 0.14 : 0) * P.groomW;
    { const wg = A && (A.kind === 'fetch' || A.kind === 'mouse') && A.ph === 'stalk' && A.wig > 0 ? P.stalkW : 0; bendR += Math.sin(now * 24) * 0.25 * wg; byaw += Math.sin(now * 24) * 0.05 * wg; }   // menea el trasero antes de saltar
    byaw += Math.sin(now * 15) * 0.2 * P.wigW; bendF += Math.sin(now * 15) * 0.16 * P.wigW; bendR -= Math.sin(now * 15) * 0.16 * P.wigW;   // menea todo el cuerpo
    broll += Math.sin(now * 38) * 0.3 * shake + 0.16 * P.rubW;
    { const tw = P.tripT > 0 ? Math.sin(Math.PI * clamp(1 - P.tripT / 0.75, 0, 1)) : 0, wb = P.wobT > 0 ? P.wobT / 0.5 : 0;   // tropiezo y aterrizaje tambaleante
      by -= R.H * 0.32 * tw; bp += 0.55 * tw; broll += 0.4 * tw * P.tripSd + Math.sin((0.5 - P.wobT) * 28) * 0.2 * wb;
      if (P.jump && P.jump.twist) broll += P.jump.twist * Math.PI * 2 * smooth(clamp(P.jump.t / P.jump.dur, 0, 1)); }
    bp += P.hmPitch || 0;   // giro en el aire
    broll = lerp(broll, P.dog ? 1.15 : 0.85, P.sleepW); by = lerp(by, R.H * 0.36, P.sleepW);                         // duerme de lado
    if (!P.dog) { bendF += 0.55 * P.sleepW; bendR -= 0.55 * P.sleepW; }                                             // el gato se enrosca
    const fRx = flex + 0.28 * P.archW, rRx = -flex - 0.28 * P.archW;                                                  // lomo arqueado
    P.body.position.set(0, by, bz); P.body.rotation.set(bp, byaw, broll);
    P.front.rotation.set(fRx, bendF, 0); P.rear.rotation.set(rRx, bendR, 0);
    P.chest.scale.set(1 + 0.03 * Math.sin(now * (P.sleep ? 1.6 : 13)) * (P.sleepW + 0.6 * P.pantW), 1 + 0.04 * Math.sin(now * (P.sleep ? 1.6 : 13)) * (P.sleepW + 0.6 * P.pantW) + 0.2 * P.archW, 1);
    // patas: cada una busca su punto en el suelo y se dobla para llegar (cinemática inversa)
    const pawH = R.paw[1] * 1.3, gaits = [[PET_GAITS.walk, wWalk], [PET_GAITS.trot, wTrot], [PET_GAITS.gallop, wGal]];
    const air = ju < 0.3 ? 0 : ju < 0.7 ? 1 : 2, airK = ju < 0.3 ? smooth(ju / 0.3) : ju < 0.7 ? 1 : smooth((ju - 0.7) / 0.3);
    P.legs.forEach((L, i) => {
      const fr = L.fr, sd = L.sd, J = L.J;
      let tx = J[0] * sd * 0.95, tz = (fr ? R.gF : R.gH) + J[2] + (fr ? 0.01 : 0.02) * sz, ty = pawH, sw = 0;
      for (const [G, w] of gaits) {
        if (w < 0.001) continue;
        const u = ((ph / (Math.PI * 2) + G.off[i]) % 1 + 1) % 1, S = Math.min(G.D * stride * amp, 1.4 * (L.a + L.b));   // el paso nunca más largo de lo que da la pata
        if (u < G.D) tz += w * (S / 2 - S * u / G.D);
        else { const t = (u - G.D) / (1 - G.D); tz += w * (-S / 2 + S * smooth(t)); ty += w * G.lift * sz * Math.sin(Math.PI * t) * amp; sw += w * Math.sin(Math.PI * t); }
      }
      if (fr) tz += sz * (0.2 * P.lie + 0.12 * P.bowW + 0.18 * P.strW) + sz * 0.02 * sitB;
      else { tz += sz * (0.1 * sitB + 0.1 * P.lie + 0.03 * P.crW - 0.05 * P.strW); tx += sd * 0.035 * sz * P.lie; }
      if (i === 0 && swat > 0) { tz += 0.12 * sz * swat; ty += 0.1 * sz * swat; }        // zarpazo
      if (P.groomW > 0.01 && P.groomK === 'lick' && i === 0) { tz += 0.09 * sz * P.groomW; ty += (0.15 + 0.015 * Math.sin(now * 9)) * sz * P.groomW; }   // se lame la pata
      if (P.groomW > 0.01 && P.groomK === 'scratch' && i === 2) { tz += 0.1 * sz * P.groomW; ty += (0.07 + 0.03 * Math.sin(now * 30)) * sz * P.groomW; }   // se rasca la oreja con la pata de atrás
      if (P.scrW > 0.01 && !fr) { const s2 = Math.max(0, Math.sin(now * 22 + (i === 2 ? 0 : Math.PI))); tz -= 0.1 * sz * s2 * P.scrW; ty += 0.045 * sz * s2 * P.scrW; }   // patea la tierra hacia atrás
      if (P.digW > 0.01 && fr) { const s2 = Math.max(0, Math.sin(now * 24 + (i ? Math.PI : 0))); ty += 0.06 * sz * s2 * P.digW; tz += (0.05 * s2 - 0.02) * sz * P.digW; }
      if (i === 0 && P.pawW > 0.01) { tz += 0.1 * sz * P.pawW; ty += (0.11 + 0.012 * Math.sin(now * 9)) * sz * P.pawW; }   // te da la pata
      ty += hop;
      // punto del suelo → marco de la pata
      let p = petInvE([tx, ty - by, tz - bz], bp, byaw, broll); p[2] -= fr ? R.gF : R.gH; p = petInvE(p, fr ? fRx : rRx, fr ? bendF : bendR, 0);
      const dx = p[0] - J[0] * sd, dy = p[1] - J[1], dz = p[2] - J[2];
      let [tu, tl] = petIK(dz, -Math.hypot(dy, dx), L.a, L.b, fr ? -1 : 1), ab = clamp(Math.atan2(dx, -dy), -0.8, 0.8);
      // en el aire: estira para despegar, recoge y se prepara para caer
      if (P.airW > 0.01) {
        const A3 = fr ? [[-0.9, 0.5], [-0.6, 1.4], [-0.5, 0.05]] : [[0.9, 0.2], [-0.7, 1.3], [-0.1, 0.6]];
        const a0 = A3[Math.max(0, air - 1)], a1 = A3[air], au = air === 0 ? A3[0][0] : lerp(a0[0], a1[0], airK), al = air === 0 ? A3[0][1] : lerp(a0[1], a1[1], airK);
        tu = lerp(tu, au, P.airW); tl = lerp(tl, al, P.airW); ab *= 1 - P.airW;
      }
      if (P.sleepW > 0.01) {                                                     // dormido: patas sueltas (el gato, recogidas)
        const M2 = P.dog ? (fr ? [-0.7, 0.5] : [-0.5, 0.9]) : (fr ? [-1.0, 1.6] : [-1.2, 1.8]);
        tu = lerp(tu, M2[0], P.sleepW); tl = lerp(tl, M2[1], P.sleepW); ab *= 1 - P.sleepW;
      }
      const pitch = bp + (fr ? fRx : rRx) + tu + tl;
      L.up.rotation.set(tu, 0, ab); L.lo.rotation.x = tl;
      L.paw.rotation.x = lerp(-pitch + sw * (fr ? 0.9 : 0.6) * amp, 0.4, P.sleepW);   // la almohadilla queda plana y se curva al levantar
    });
    P.g.rotation.z = lerp(P.g.rotation.z, P.play && P.play.kind === 'zoom' ? -0.22 * P.play.dir : 0, k6);   // se inclina al correr en círculos
    // cabeza: mira lo que le interesa (a ti, la acrobacia, al otro, lo que olfatea); si quedó abajo sin poder subir, levanta la vista
    let hy = 0, hx = 0;
    if (P.lookAt) {
      const lx = P.lookAt.x - P.pos.x, lz = P.lookAt.z - P.pos.z; hy = Math.atan2(lx, lz) - P.face; hy = Math.atan2(Math.sin(hy), Math.cos(hy)); hy = clamp(hy, -1.1, 1.1);
      hx = clamp(Math.atan2(P.lookAt.y - (P.pos.y + 0.4), Math.max(0.4, Math.hypot(lx, lz))), -0.5, 0.9);
    } else if (dist < 6 && !P.sleep) { hy = Math.atan2(dx, dz) - P.face; hy = Math.atan2(Math.sin(hy), Math.cos(hy)); hy = clamp(hy, -0.9, 0.9); }
    if (P.stranded && dist < 9) hx = clamp(Math.atan2(monkGround - P.pos.y, Math.max(dist, 0.5)), 0, 0.9);
    if (P.lookAway > 0 && !P.sleep) { hy = 0.95 * P.lookSide; hx = P.dog ? -0.1 : 0.25; }   // no te hace caso: mira para otro lado
    P.headY = lerp(P.headY, hy * (1 - P.sleepW), 1 - Math.exp(-dt * 4));
    P.headX = lerp(P.headX, hx * (1 - P.sniffW), 1 - Math.exp(-dt * 3));
    // cuello y cabeza reparten el giro; la cabeza compensa la inclinación del cuerpo para mantenerse estable
    const NB = R.neck[2], bobV = dt > 0 ? (by - P.prevBy) / dt : 0; P.prevBy = by;
    const gk = P.groomK, gw = P.groomW;
    const nX = NB - 0.4 * P.headX + 0.75 * P.sniffW + 0.8 * P.eatW + 0.5 * P.digW + (gk === 'lick' ? 0.35 : gk === 'tail' ? 0.25 : 0) * gw + 0.35 * P.cowerW + 0.45 * P.sleepW + 0.25 * P.archW - 0.45 * (bp + fRx);
    const hX = -NB - 0.6 * P.headX - 0.55 * (bp + fRx) + 0.25 * P.sniffW + (0.2 + 0.09 * Math.sin(now * 12)) * P.eatW + (gk === 'lick' ? 0.25 + 0.12 * Math.sin(now * 10) : 0) * gw + 0.06 * Math.sin(now * 22) * P.sniffW + 0.25 * Math.sin(now * 13) * P.lickW + 0.3 * P.sleepW + 0.2 * P.cowerW - 0.25 * (P.barkT > 0 && P.barkT < 0.22 ? Math.sin(Math.PI * P.barkT / 0.22) : 0);
    P.neck.rotation.set(petSp(P, 'nx', nX, 90, 13, dt), petSp(P, 'ny', 0.4 * P.headY + (P.dog ? 0 : 0.9 * P.sleepW) + (gk === 'tail' ? 1.25 : gk === 'lick' ? 0.25 : 0) * gw, 90, 13, dt), 0);
    P.head.rotation.set(petSp(P, 'hx', hX, 140, 15, dt), petSp(P, 'hy', 0.6 * P.headY + (P.dog ? 0 : 0.12 * Math.sin(now * 0.9) * (1 - P.watchW)), 140, 15, dt),
      0.22 * P.watchW * Math.sin(now * 0.7) + (P.dog ? 0.38 : 0.3) * P.tiltW + (gk === 'scratch' ? 0.35 * gw : 0) + 0.25 * Math.sin(now * 38) * shake + (P.dog ? 0.12 * Math.sin(now * 1.3) * sitB : 0));
    // orejas: atentas, gachas con miedo; las del lobo se paran atentas
    P.ears.forEach((e, i) => {
      const sd = i ? -1 : 1;
      if (P.floppy) { e.rotation.z = sd * (0.22 + 0.3 * P.earFlat - 0.1 * P.alert + 0.15 * P.sleepW); e.rotation.x = petSp(P, 'ex' + i, -0.35 * P.alert + 0.45 * P.earFlat + clamp(bobV * 0.35, -0.6, 0.6), 55, 4.5, dt); }
      else { e.rotation.z = petSp(P, 'ez' + i, -sd * (0.12 + 1.0 * P.earFlat), 160, 16, dt); e.rotation.x = petSp(P, 'ex' + i, -0.25 * P.alert + 0.8 * P.earFlat + 0.2 * P.sleepW, 160, 16, dt); }
    });
    // ojos: parpadeo normal, parpadeo lento del gato (señal de cariño) y cerrados al dormir
    if ((P.blinkT -= dt) <= 0) { P.blink = 0.12; P.blinkT = 2.5 + Math.random() * 4; }
    P.blink = Math.max(0, P.blink - dt);
    const slow = P.blinkSlow > 0 ? Math.sin(Math.PI * P.blinkSlow) : 0, eyeY = P.sleepW > 0.5 ? 0.12 : P.blink > 0 ? 0.15 : 1 - 0.85 * slow;
    for (const e of P.eyes) e.scale.y = Math.min(eyeY, 1 - 0.7 * P.medW);                 // meditando: ojos entornados
    if (P.medW > 0.01) P.chest.scale.y += 0.05 * Math.sin((AN.medT || 0) * 1.1) * P.medW;   // respira a tu ritmo
    { const lv = petLv(P), base = P.dog ? WPH[petPhase(P)].glow : lv >= 10 ? 0.28 : lv >= 9 ? 0.15 : 0, sw = P.ether || P.climbing || P.spiritT > 0 ? 1 : 0;   // lado espiritual: brillo suave; en los poderes se vuelve luz
      P.spiritW = lerp(P.spiritW, sw, k6); P.medGl = lerp(P.medGl || 0, P.medGlowT > 0 ? 1 : 0, k3);
      const gl = base + 0.6 * P.spiritW + (base ? 0.06 * Math.sin(now * 2.2) : 0) + 0.22 * P.medGl + P.medW * (0.07 + 0.05 * Math.sin((AN.medT || 0) * 1.1));   // la onda la ilumina y medita con un brillo que respira
      if (Math.abs(gl - P.spiritS) > 0.008) {
        P.spiritS = gl; const op = 1 - 0.45 * P.spiritW, tr = op < 0.99;
        for (const m of P.mats) { m.emissive.setHex(P.dog ? 0xffb347 : 0x40e0d0); m.emissiveIntensity = gl; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = op; }
      }
      if ((base || sw) && (P.moteT -= dt) <= 0) { P.moteT = sw ? 0.04 : 0.5; spark(P.pos.x + (Math.random() - 0.5) * 0.4 * P.growth, P.pos.y + Math.random() * 0.45 * P.growth, P.pos.z + (Math.random() - 0.5) * 0.4 * P.growth, P.dog ? 0xffc46b : 0x6ff0e2, 0, 0.3, 0, sw ? 0.7 : 1.1, sw ? 0.06 : 0.04); } }
    if (P.eyeMat) {                                                                          // ojos del gato que se encienden en la visión
      P.glow = lerp(P.glow, A && A.kind === 'vision' && A.ph !== 'go' ? 1 : SP.t > 0 ? 0.35 : 0, k3);
      if (Math.abs(P.glow - P.glowS) > 0.01) { P.glowS = P.glow; P.eyeMat.emissive.setHex(0x40e0d0); P.eyeMat.emissiveIntensity = 1.8 * P.glow; }
    }
    if (P.tongue) { const tg = Math.max(P.pantW, P.lickW); P.tongue.visible = tg > 0.05; P.tongue.scale.set(1, 1, 0.4 + 0.8 * tg + 0.15 * Math.sin(now * 14) * P.pantW); }
    // cola por segmentos con inercia: el lobo la lleva alta y la menea según su ánimo (entre las patas si tiene miedo);
    // el gato la lleva en signo de pregunta, mueve la punta cuando mira algo y la esponja si se asusta
    const happy = (P.tamed ? 0.5 + 0.5 * M.affection : P.trust) * (1 - P.cowerW), nT = P.tail.length;
    P.wag += dt * (P.dog ? 5 + 7 * happy + 6 * (P.bowW + P.hopW) + 8 * M.excite + 5 * P.wigW : 1.6 + 1.5 * P.strW + 6 * P.watchW);
    for (let i = 0; i < nT; i++) {
      const seg = P.tail[i]; let rx, ry;
      if (P.dog) {
        rx = i === 0 ? 0.08 + 0.4 * happy + 0.25 * P.alert - 1.4 * P.cowerW - 0.8 * P.sleepW - 0.3 * P.lie : 0.08 - 0.05 * i * (1 - P.cowerW);
        ry = Math.sin(P.wag - i * 0.55) * (0.12 + 0.3 * happy + 0.25 * M.excite + 0.2 * P.bowW) * (1 - 0.8 * P.sleepW) * (0.6 + 0.2 * i);
      } else {
        rx = i === 0 ? 0.95 - 1.0 * P.lie - 0.45 * P.cowerW + 0.25 * P.archW - 0.5 * P.sleepW : (0.16 - 0.035 * i) * (1 - P.lie) - (i >= nT - 2 ? 0.5 * (1 - P.archW) * (1 - P.lie) : 0);
        ry = Math.sin(P.wag * 0.7 - i * 0.6) * 0.12 * (1 - P.watchW) + (i >= nT - 3 ? Math.sin(now * 9 - i) * 0.35 * P.watchW : 0) + 0.3 * Math.max(P.lie, P.sleepW);
      }
      ry -= P.turnS * 0.05 * (i + 1) * (P.dog ? 1 : 0.6);                       // al doblar, la cola queda atrás un instante
      if (!P.dog && P.stalkW > 0.01) { if (i === 0) rx -= 0.85 * P.stalkW; if (i >= nT - 3) ry += Math.sin(now * 16 - i) * 0.3 * P.stalkW; }   // cola baja y la punta inquieta al acechar
      seg.rotation.x = petSp(P, 'tx' + i, rx, 75 - i * 5, 9, dt); seg.rotation.y = petSp(P, 'ty' + i, ry, 75 - i * 5, 9, dt);
      if (!P.dog) seg.scale.setScalar(1 + 0.7 * P.archW);
    }
    if (P.dog && !P.sleep && P.voiceT <= 0 && dist < 10 && M.fear < 0.3) {   // el lobo se hace notar según su ánimo
      const A2 = P.act, k = M.excite > 0.35 ? (Math.random() < 0.6 ? 'yip' : 'bark') : A2 && A2.kind === 'sniff' ? 'huff' : A2 && (A2.kind === 'chase' || A2.kind === 'bowCat') ? 'grr' : M.energy < 0.3 ? 'sigh' : ['huff', 'whine', 'yip', 'huff'][Math.floor(Math.random() * 4)];
      petVoice(P, k, k === 'whine' ? 0.45 : 0.8); P.voiceT = (5 + Math.random() * 6) * (1.4 - 0.8 * P.pers.vocal) / Math.max(0.5, MJ.dogVoice);
    }
    if (P.dog && P.lie > 0.6 && !P.lieOn) { P.lieOn = true; if (Math.random() < 0.7) petVoice(P, 'sigh', 0.8); } else if (P.lie < 0.3) P.lieOn = false;   // suspira al echarse
    if (P.dog && P.tamed && runStart && dist < 7 && !P.sleep && Math.random() < 0.4 + 0.5 * P.pers.vocal) { petVoice(P, 'bark'); M.excite = Math.min(1, M.excite + 0.3); }   // sales corriendo: ¡vamos!
    // sonidos continuos: jadeo del lobo, ronroneo del gato
    if (P.pantW > 0.6 && (P.pantT -= dt) <= 0) { petVoice(P, 'pant', 0.7); P.pantT = 0.3 + Math.random() * 0.06; }
    if (P.kind === 'cat') {
      const pr = (P.petT > 0 ? 1 : 0) * (M.fear > 0.2 ? 0 : 1);           // ronronea solo mientras lo acaricias
      P.purr = lerp(P.purr, pr, k3); petPurr(P, P.purr);
    }
    // guardado de vez en cuando (cariño y energía)
    if ((P.saveT -= dt) <= 0) { P.saveT = 5; if (P.dirty) savePets(); }
  }
  // descansar juntos los une
  { const D = PETS.find(o => o.dog && o.inWorld), C = PETS.find(o => o.kind === 'cat' && o.inWorld);
    if (D && C && D.lie > 0.6 && C.lie > 0.6 && Math.hypot(D.pos.x - C.pos.x, D.pos.z - C.pos.z) < 2.5) { PET_SOCIAL.v = Math.min(1, PET_SOCIAL.v + 0.003 * dt); D.dirty = true; } }
  // cuerpos sólidos: no atraviesan al monje ni se encima una sobre la otra
  for (let i = 0; i < PETS.length; i++) {
    const A = PETS[i]; if (A.jump || !A.inWorld || A.climbing || A.ether || A.flier) continue;
    const ra = petStats(A).radius;
    { const ex = A.pos.x - pl.pos.x, ez = A.pos.z - pl.pos.z, d = Math.hypot(ex, ez), m = pl.r + ra;
      if (d < m && d > 1e-4 && Math.abs(monkGround - A.pos.y) < 0.6) { A.pos.x = pl.pos.x + ex / d * m; A.pos.z = pl.pos.z + ez / d * m; petCollide(A, ra); } }
    for (let j = i + 1; j < PETS.length; j++) {
      const B = PETS[j]; if (B.jump || !B.inWorld || B.climbing || B.ether || B.flier || Math.abs(A.pos.y - B.pos.y) > 0.4) continue;
      const rb = petStats(B).radius, ex = B.pos.x - A.pos.x, ez = B.pos.z - A.pos.z, d = Math.hypot(ex, ez), m = ra + rb + 0.06;
      if (d < m && d > 1e-4) { const k = (m - d) / 2 / d; A.pos.x -= ex * k; A.pos.z -= ez * k; B.pos.x += ex * k; B.pos.z += ez * k; petCollide(A, ra); petCollide(B, rb); }
    }
  }
  for (const P of PETS) {
    if (!P.inWorld || soloHidden(P)) continue;
    if (P.light) { const W = WPH[petPhase(P)]; P.light.position.set(P.pos.x, P.pos.y + 0.7 * P.growth, P.pos.z); P.light.intensity = W.light * (0.85 + 0.15 * Math.sin(now * 2.1)) * (1 - 0.5 * P.sleepW); }
    if (P.dog && abil(P, 'aura') && P.speed > 1.2 && !P.jump && !P.carried && (P.prT -= dt) <= 0) { P.prT = 0.2; P.prSd = -P.prSd; const fx = Math.sin(P.face), fz = Math.cos(P.face); printAdd(P.pos.x + fz * 0.09 * P.prSd * P.growth, P.pos.y, P.pos.z - fx * 0.09 * P.prSd * P.growth, P.face, false, 2.6, 1.3 * P.growth); }   // huellas de luz
    if (!P.flier) { P.g.position.copy(P.pos); P.g.rotation.y = P.face; P.g.rotation.x = -Math.PI / 2 * Math.max(P.climbW, (P.hmWallW || 0) * 0.78) + (P.hmFlip || 0); drawPetPath(P); }
    // nombre sobre la cabeza: cerca de ti o cuando le das una orden
    { const on = !!P.petName && (P.tagT > 0 || (Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z) < 5 && !P.sleep)), T = P.tag;
      P.tagA = lerp(P.tagA, on ? 1 : 0, 1 - Math.exp(-dt * 6)); T.visible = P.tagA > 0.02;
      if (T.visible) { T.material.opacity = P.tagA; T.position.set(P.pos.x, P.pos.y + (P.legLen + 0.36) * P.sc * P.growth - 0.12 * P.sleepW, P.pos.z); } }
    // globo sobre la cabeza
    const E = P.emo, show = P.emoT > 0;
    if (show) {
      const u = 1 - P.emoT / Math.max(0.01, P.emoD), a = Math.min(1, u * 6, P.emoT * 4);
      E.visible = true; E.material.opacity = a; E.scale.setScalar(0.3 + 0.05 * Math.sin(Math.min(1, u * 4) * Math.PI));
      E.position.set(P.pos.x, P.pos.y + (P.legLen + 0.42) * P.sc * P.growth + 0.05 * Math.sin(now * 3) - 0.12 * P.sleepW + 0.16 * P.tagA, P.pos.z);
    } else E.visible = false;
  }
  ballStep(dt); cmdUI(dt); spiritStep(dt, now); worldStep(dt, now);
  // corazones
  for (const h of HEARTS) { if (h.life <= 0) continue; h.life -= dt / 1.1; h.sp.position.addScaledVector(h.v, dt); h.sp.material.opacity = Math.max(0, h.life); h.sp.scale.setScalar(0.18 + (1 - h.life) * 0.08); if (h.life <= 0) h.sp.visible = false; }
  // acariciar
  const prompt = $('#petP'), pb = $('#bPet');
  if (near && pl.ground && !['slide', 'dodge', 'air'].includes(pl.state)) {
    const pct = Math.round(near.trust * 100), mood = '<span class="pm">' + petMoodWord(near) + '</span>';
    prompt.hidden = false;
    const who = escH(petA(near)); prompt.innerHTML = near.tamed ? '<b>E</b> · ' + (near.rewardT > 0 ? 'Premiar ' : 'Acariciar ') + who + ' · ' + mood : '<b>E</b> · Acariciar ' + who + '<span class="tr"><i style="width:' + pct + '%"></i></span> ' + mood;
    pb.hidden = false;
    if (petPress && near.petCd <= 0) {
      const M = near.mood;
      near.petCd = 1.2; AN.medT = -1; pl.vel.x = pl.vel.z = 0; if (!near.flier) { AN.petT = 1.2; pl.face = Math.atan2(near.pos.x - pl.pos.x, near.pos.z - pl.pos.z); }
      if (near.sleep) petWake(near, true);
      if (!near.tamed) near.trust = Math.min(1, near.trust + (near.dog ? 0.22 : 0.18));
      else { M.affection = Math.min(1, M.affection + 0.06 * (1 - 0.5 * M.affection)); near.dirty = true; }
      M.fear = Math.min(M.fear, 0.1);
      if (near.tamed) { petReward(near); petBond(near, 0.5); }
      if (near.tamed && near.need && near.need.food < 0.35 && SPIRIT.v >= 5) { spiritAdd(-5); near.need.food = Math.min(1, near.need.food + 0.5); petVoice(near, 'crunch', 0.6); sayAdd(near, 'come de tu mano un bocado del todo', true); }   // dar de comer                                        // premio justo después de obedecer
      if (!near.tamed && near.mode !== 'perched' && near.mode !== 'toPerch') { near.mode = 'idle'; near.modeT = 3; near.path = null; }
      if (near.act && near.act.kind !== 'rub') near.act = null;
      near.fleeT = 0; near.petT = 3.5;
      if (near.dog) { if (!near.jump && !near.leap) near.play = { kind: 'hop', t: 0, dur: 1.0, a0: 0, dir: 1 }; M.excite = Math.min(1, M.excite + 0.4); petVoice(near, Math.random() < 0.55 ? 'yip' : 'huff', 0.8); near.voiceT = Math.max(near.voiceT, 3); }   // el lobo salta de alegría
      else if (Math.random() < 0.5) near.blinkSlow = 1;                                  // el gato ronronea y parpadea lento
      heart(new V3(near.pos.x, near.pos.y + near.legLen + 0.3, near.pos.z), 2); addXP(2); savePets();
    }
  } else { prompt.hidden = true; pb.hidden = true; }
  petPress = false;
  // panel de ánimo
  if ((PET_UI.t -= dt) <= 0) { PET_UI.t = 0.25; const pp = $('#petsPanel'); if (pp && !pp.hidden) drawPetPanel(); }
}
makePet('dog', 6, 5);
// el gato, el zorro y el ave quedan fuera del juego por ahora (su código sigue aquí para cuando vuelvan): solo el lobo te acompaña
// órdenes: teclado (1–9, Tab, T), barra de órdenes, botones táctiles y panel de nombres
addEventListener('keydown', e => {
  const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') return;
  const k = e.code;
  if (k === 'Tab') { if (tg === 'BUTTON' || tg === 'A') return; e.preventDefault(); if (!e.repeat) cycleTarget(); return; }
  if (e.repeat) return;
  const m = /^(Digit|Numpad)([0-9])$/.exec(k);
  if (m) { const n = +m[2]; petCommand(n === 0 ? 'libre' : CMDS[n - 1][0]); }
  if (k === 'KeyT') chargeStart();
  if (k === 'KeyO') usePower('olfato');
  if (k === 'KeyL') howlCmd();                                       // aullar juntos
  if (k === 'KeyP') carryToggle();                                   // llevar al cachorro en los hombros
});
addEventListener('keyup', e => { if (e.code === 'KeyT') chargeEnd(); });
addEventListener('blur', () => { CMD.charge = -1; });
$('#cmdBar').addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-cmd]'); if (!b) return;
  const c = b.dataset.cmd; if (c === '_t') cycleTarget(); else if (c === '_howl') howlCmd(); else if (c === '_carry') carryToggle(); else if (c === '_summon') summonGroup(); else if (c.startsWith('_combo_')) useCombo(c.slice(7)); else if (c[0] === '_') usePower(c.slice(1)); else petCommand(c);
  try { b.blur(); canvas.focus({ preventScroll: true }); } catch (_) {}
});
$('#bCmd').addEventListener('click', () => { CMD.open = !CMD.open; $('#cmdBar').classList.toggle('open', CMD.open); $('#bCmd').classList.toggle('on', CMD.open); });
touchBtn($('#bThrow'), () => chargeStart(), () => chargeEnd());
touchBtn($('#bSum'), () => summonGroup());
$('#petList').addEventListener('click', e => {
  const tb = e.target.closest && e.target.closest('[data-tab]'); if (tb) { PET_UI.tab = tb.dataset.tab; PET_UI.sig = ''; drawPetPanel(); return; }
  const b = e.target.closest && e.target.closest('[data-a]'); if (!b) return;
  const card = b.closest('.pcard'), P = card && PETS.find(p => p.kind === card.dataset.k), inp = card && card.querySelector('.pin'), a = b.dataset.a; if (!P) return;
  if (a === 'sel') { P.sel = !!b.checked; savePets(); PET_UI.sig = ''; CMD.barOn = null; drawPetPanel(); return; }
  if (a === 'up') { petUpgrade(P, b.dataset.id); drawPetPanel(); return; }
  if (a === 'call') { petSummon(P); PET_UI.sig = ''; drawPetPanel(); return; }
  if (a === 'away') { petDismiss(P); drawPetPanel(); return; }
  if (!inp) return;
  if (a === 'idea') { inp.value = petNameIdea(P); inp.focus(); }
  else if (setPetName(P, inp.value)) { PET_UI.sig = ''; canvas.focus(); drawPetPanel(); }
});
$('#petList').addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.s) PET_UI.open[d.dataset.s] = d.open; }, true);
$('#petList').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.classList || !e.target.classList.contains('pin')) return;
  const card = e.target.closest('.pcard'), P = card && PETS.find(p => p.kind === card.dataset.k);
  if (P && setPetName(P, e.target.value)) { PET_UI.sig = ''; canvas.focus(); drawPetPanel(); }
});
try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => PETS.forEach(petTagDraw)); } catch (e) {}
