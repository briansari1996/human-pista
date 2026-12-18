/* ---------- ánimo, carácter y reacciones ---------- */
// lo que hace el monje se convierte en sucesos que las mascotas ven: acrobacias, saltos y caídas fuertes
const MEV = { st: 'idle', gr: true, minVy: 0, flip: false, spin: false };
const TRICK = { wallrun: 0.8, wallclimb: 0.5, climb: 0.35, roll: 0.7, slide: 0.45, dodge: 0.3 };
function monkEvents() {
  const out = [], s = pl.state;
  if (s !== MEV.st) {
    if (TRICK[s]) out.push({ k: 'trick', s: TRICK[s] });
    if (s === 'air' && MEV.gr && pl.vel.y > 2) out.push({ k: 'jump', s: AN.airStyle === 'long' ? 0.6 : 0.3 });
    MEV.st = s;
  }
  const fl = AN.flipT > 0, sp = AN.spinT > 0;
  if (fl && !MEV.flip) out.push({ k: 'trick', s: 1 });
  if (sp && !MEV.spin) out.push({ k: 'trick', s: 0.9 });
  MEV.flip = fl; MEV.spin = sp;
  if (!pl.ground) MEV.minVy = Math.min(MEV.minVy, pl.vel.y);
  else if (!MEV.gr) { out.push({ k: 'land', v: MEV.minVy }); MEV.minVy = 0; }
  MEV.gr = pl.ground;
  return out;
}
function petMoodWord(P) {
  const M = P.mood;
  if (P.sleep) return 'dormido';
  if (M.fear > 0.35) return 'asustado';
  if (P.act && P.act.kind === 'fetch') return 'jugando';
  const ak = P.act && P.act.kind;
  if (ak === 'eat') return 'comiendo'; if (ak === 'groom') return 'acicalándose'; if (ak === 'shelter') return 'refugiado'; if (ak === 'warm') return 'secándose al fuego';
  if (ak === 'dig') return 'excavando'; if (ak === 'gift') return 'buscando un regalo'; if (ak === 'scout') return 'explorando'; if (ak === 'chasePet') return 'persiguiendo';
  if (P.wet > 0.5) return 'mojado'; if (P.need && P.need.food < 0.25 && P.tamed) return 'con hambre';
  if (P.flier && P.fs === 'fly' && !P.act) return 'volando';
  if (P.act && P.act.kind === 'medit') return P.act.arr ? 'meditando' : 'viene a meditar';
  if (P.act && P.act.kind === 'track') return 'rastreando';
  if (P.act && P.act.kind === 'vision') return 'mirando lejos';
  if (P.climbing || (P.act && P.act.kind === 'climb')) return 'trepando';
  if (P.ether) return 'hecho luz';
  if (P.stay) return 'esperando';
  if (P.hold) return P.hold === 'down' ? 'echado' : 'sentado';
  if (!P.tamed && P.trust < 0.3) return 'desconfiado';
  if (P.stranded) return 'preocupado';
  if (M.energy < 0.25) return 'cansado';
  if (M.excite > 0.5) return P.dog ? 'emocionado' : 'juguetón';
  if (P.act && P.act.kind === 'watch') return 'atento';
  if (P.act && (P.act.kind === 'rub' || P.act.kind === 'greet')) return 'cariñoso';
  if (M.curiosity > 0.65 || (P.act && P.act.kind === 'sniff')) return 'curioso';
  if (P.tamed && M.affection > 0.7) return 'feliz';
  return P.tamed ? 'contento' : 'tranquilo';
}
function petAct(P, kind, dur, extra) {
  if (P.hmCtrl && kind !== 'howl') return;                                   // mientras lo manejas, no hace cosas por su cuenta           // acciones cortas con principio y fin: mirar, saludar, olfatear, jugar...
  P.climbing = false; P.act = Object.assign({ kind, t: 0, dur }, extra || {}); P.path = null; P.play = null; P.goalSet = false; P.navT = 0;
  if (P.mode === 'toPerch' || P.mode === 'perched') P.mode = P.tamed ? 'follow' : 'idle';
}
function petEndAct(P) { P.climbing = false; P.actCd = (P.act && P.act.kind === 'back' ? 12 : 1.5) + Math.random() * 2.5; P.act = null; P.goalSet = false; P.navT = 0; P.path = null; }
function petMood(P, dt, dist, lvl) {
  const M = P.mood, v = P.speed;
  M.energy = clamp(M.energy - (0.0003 * v * v + (P.dog ? 0.0006 : 0.0012)) * dt * (P.dog && P.tamed ? WPH[petPhase(P)].stam : 1) + (P.carried ? 0.03 * dt : P.act && P.act.kind === 'tired' ? 0.015 * dt : 0) + (P.sleep ? 0.05 * dt : P.lie > 0.6 ? 0.012 * dt : 0), 0, 1);
  M.excite = Math.max(0, M.excite - dt * 0.18);
  M.fear = Math.max(0, M.fear - dt * (0.17 + 0.2 * P.pers.bold));
  const idle = v < 0.3 && !P.act && !P.sleep && !P.jump;
  M.curiosity = clamp(M.curiosity + (idle ? (P.dog ? 0.02 : 0.014) * (0.6 + 0.6 * P.pers.play) * (M.energy > 0.3 ? 1 : 0.3) : -0.002) * dt, 0, 1);
  if (P.tamed) {
    const a0 = M.affection;
    if (dist < 3 && lvl) M.affection += 0.0007 * dt;                          // estar cerca suma de a poco
    if (dist < 5 && (AN.aura || 0) > 0.4) M.affection += 0.01 * dt;           // meditar juntos los une
    if (dist > 25) M.affection -= 0.0006 * dt;                                 // si lo dejas solo mucho rato, se enfría un poco
    M.affection = clamp(M.affection, 0, 1); if (M.affection !== a0) P.dirty = true;
  }
  if (v > 4) P.ranT = 4; else P.ranT = Math.max(0, P.ranT - dt);
}
function petWake(P, startled) {
  if (!P.sleep) return;
  P.sleep = false; P.drowsyT = 0; P.emoT = Math.min(P.emoT, 0.2);
  if (!startled) { if (P.dog) petAct(P, 'wakeup', 2.4); else P.strT = 1.8; }   // el lobo se estira, bosteza y se sacude; el gato se estira
}
function petScare(P, k, dist) {                  // caída fuerte cerca: el gato se eriza y salta atrás; el lobo se encoge y luego va a verte
  const M = P.mood; M.fear = Math.max(M.fear, k); P.scaredT = 0; emote(P, '!', 1.1);
  if (!P.tamed) P.trust = Math.max(0, P.trust - 0.1 * k);
  P.act = null; P.play = null; P.hold = null; P.stay = null; if (P.mode === 'toPerch') P.mode = P.tamed ? 'follow' : 'idle';
  if (P.dog) {
    petVoice(P, 'yelp', 0.8);
    if (P.tamed) P.careIn = 0.75; else { P.mode = 'flee'; P.fleeT = 1.2; }
  } else {
    petVoice(P, 'hiss', 0.85);
    if (P.tamed) M.affection = Math.max(0, M.affection - 0.03 * k);
    if (!P.jump && !P.leap) {
      const l = dist || 1, hx = P.pos.x + (P.pos.x - pl.pos.x) / l * 1.1, hz = P.pos.z + (P.pos.z - pl.pos.z) / l * 1.1;
      const L = NAV.leap(P.pos.x, P.pos.z, P.pos.y, hx, hz, petStats(P), 2);
      if (L) { const f = P.face; petJump(P, new V3(hx, L.y, hz), 0.3, () => { P.landT = 0.2; }, L.over); P.face = f; }   // salta hacia atrás sin darte la espalda
    }
  }
}
function petJumpWith(P, st, dist, lvl) {         // el lobo salta contigo: calcula dónde vas a caer tú y cae a tu lado
  if (P.jump || P.leap || P.sleep || P.hold || P.stay || P.mood.energy < 0.12 || !lvl || dist > 4.5) return;
  if (!(P.mode === 'pace' || dist < 3)) return;
  const vx = pl.vel.x, vz = pl.vel.z, hv = Math.hypot(vx, vz), T = clamp(airTimeFor(Math.max(pl.vel.y, 4)) * 0.75, 0.35, 0.8);
  if (hv < 1) {                                                              // tú saltas en el lugar: él también, de alegría
    petJump(P, P.pos.clone(), 0.4, () => { P.landT = 0.2; }, P.pos.y + 0.15);
    if (P.barkCd <= 0 && Math.random() < 0.5 + 0.4 * P.pers.vocal) { petVoice(P, 'yip'); P.barkCd = 1; }
    return;
  }
  for (const k of [1, 0.7, 0.45]) {
    const x1 = P.pos.x + vx * T * k, z1 = P.pos.z + vz * T * k, L = NAV.leap(P.pos.x, P.pos.z, P.pos.y, x1, z1, st, st.jumpFar + hv * 0.4);
    if (L) {
      petJump(P, new V3(x1, L.y, z1), T * Math.max(0.6, k), () => { P.landT = 0.2; P.speed = hv; }, L.over);
      P.mood.excite = Math.min(1, P.mood.excite + 0.2); return;
    }
  }
}
function petReact(P, e, dist, lvl, st) {
  const M = P.mood;
  if (P.sleep) { if (e.k === 'land' && e.v < -12 && dist < 9) { petWake(P, true); petScare(P, 0.6, dist); } return; }
  if (e.k === 'land') {
    const hard = -e.v;
    if (hard > 15 && dist < 7) petScare(P, clamp((hard - 10) / 8, 0.5, 1) * (1.15 - 0.55 * P.pers.bold), dist);
    else if (hard > 10 && dist < 4 && !P.dog) { M.fear = Math.max(M.fear, 0.28); emote(P, '!', 0.7); }   // solo un respingo
    return;
  }
  if (e.k === 'trick' || (e.k === 'jump' && e.s > 0.5)) {
    if (dist > 14 || M.fear > 0.35) return;
    M.curiosity = Math.min(1, M.curiosity + 0.15 * e.s);
    if (!P.dog) {                                                          // el gato se queda mirando la acrobacia
      const busy = P.jump || P.leap || P.mode === 'toPerch' || (P.act && P.act.kind !== 'watch' && P.act.kind !== 'sniff');
      if (!busy) {
        const was = P.act && P.act.kind === 'watch';
        petAct(P, 'watch', 2.6, { s: Math.max(e.s, was ? P.act.s : 0), n: (was ? P.act.n : 0) + 1 });
        if (!was) emote(P, '!', 0.7);
      }
      if (!P.tamed && dist > 2.5) P.trust = Math.min(0.999, P.trust + 0.035 * e.s);   // lo impresionas de lejos; la caricia sella la amistad
    } else {
      M.excite = Math.min(1, M.excite + 0.35 * e.s);
      if (P.barkCd <= 0 && dist < 12 && Math.random() < 0.45 + 0.45 * P.pers.vocal) { petVoice(P, e.s > 0.7 ? 'bark' : 'yip'); P.barkCd = 1.2; }
    }
  }
  if (e.k === 'jump' && P.dog && P.tamed) petJumpWith(P, st, dist, lvl);
}
function petSniff(P) {                           // algo interesante cerca: el próximo orbe, la base de un muro o un rincón
  const opts = [];
  const nx = ROUTE[run.next];
  if (nx && !run.done && Math.hypot(nx.p[0] - P.pos.x, nx.p[2] - P.pos.z) < 14) opts.push({ x: nx.p[0], z: nx.p[2], look: { x: nx.p[0], y: nx.p[1], z: nx.p[2] }, w: 2 });
  for (const b of boxes) if (b.id && b.min.y < 0.1) {
    const qx = clamp(P.pos.x, b.min.x - 0.45, b.max.x + 0.45), qz = clamp(P.pos.z, b.min.z - 0.45, b.max.z + 0.45), d = Math.hypot(qx - P.pos.x, qz - P.pos.z);
    if (d > 1.5 && d < 8) opts.push({ x: qx, z: qz, w: 1 });
  }
  const kr = NAV.randomGround(P.pos.x, P.pos.z, 2, 6); if (kr >= 0) opts.push({ x: NAV.cx(kr), z: NAV.cz(kr), w: 0.6 });
  if (!opts.length) return false;
  let r = Math.random() * opts.reduce((s, o) => s + o.w, 0), o = opts[0];
  for (const q of opts) { r -= q.w; if (r <= 0) { o = q; break; } }
  const k = NAV.near(o.x, o.z, P.pos.y, 3); if (k < 0) return false;
  petAct(P, 'sniff', 14, { lookAt: o.look || null }); petPlanTo(P, NAV.cx(k), NAV.cz(k), NAV.h[k], true); emote(P, '?', 1);
  return true;
}
function catAnswer(Cat, Dog) {                   // el gato responde a la invitación del lobo: juega a que lo persigan o le da un zarpazo
  if (Cat.sleep || Cat.jump || Cat.leap || Cat.mode === 'perched' || Cat.mood.fear > 0.3) { petEndAct(Dog); return; }
  if (Cat.mood.energy > 0.35 && Math.random() < 0.2 + 0.55 * PET_SOCIAL.v + 0.25 * Cat.pers.play) {
    const l = Math.hypot(Cat.pos.x - Dog.pos.x, Cat.pos.z - Dog.pos.z) || 1;
    const k = NAV.near(Cat.pos.x + (Cat.pos.x - Dog.pos.x) / l * 4, Cat.pos.z + (Cat.pos.z - Dog.pos.z) / l * 4, Cat.pos.y, 4);
    if (k >= 0) {
      petAct(Cat, 'run', 4); petPlanTo(Cat, NAV.cx(k), NAV.cz(k), NAV.h[k], true); petVoice(Cat, 'chirp');
      petAct(Dog, 'chase', 3.2, { other: Cat }); petVoice(Dog, 'grr', 0.8, 0.2); PET_SOCIAL.v = Math.min(1, PET_SOCIAL.v + 0.04); return;
    }
  }
  petAct(Cat, 'swat', 0.9, { other: Dog }); if (PET_SOCIAL.v < 0.25) petVoice(Cat, 'hiss', 0.55);
  petAct(Dog, 'back', 0.9, { other: Cat }); PET_SOCIAL.v = Math.max(0, PET_SOCIAL.v - 0.015);
}
function petActStep(P, dt, st, dist, mhs, monkIdle) {
  const A = P.act, M = P.mood; A.t += dt;
  let tx = null, tz = null, want = 0; const mx = pl.pos.x, mz = pl.pos.z, end = () => petEndAct(P);
  const walkTo = sp => { const t = petSteer(P); if (t) { tx = t.x; tz = t.z; want = sp; return false; } return !P.wantPath && !P.leap; };
  switch (A.kind) {
    case 'watch':                                                          // mira la acrobacia; si fue buena, parpadea lento y trina
      P.lookAt = { x: mx, y: pl.pos.y + 1.2, z: mz };
      if (A.t > A.dur || dist > 18 || (P.tamed && dist > 7 && mhs > 3)) {
        if (A.s >= 0.7 || A.n >= 2) { P.blinkSlow = 1; petVoice(P, 'chirp', 0.8); emote(P, 'n', 1.2); if (P.tamed) { M.affection = Math.min(1, M.affection + 0.015); P.dirty = true; } }
        end();
      }
      break;
    case 'care':                                                           // el lobo va a ver si estás bien: se acerca, gime y te lame
      P.lookAt = { x: mx, y: pl.pos.y + 1.0, z: mz };
      if (dist > 0.95) { tx = mx; tz = mz; want = Math.min(st.run * 0.8, 1 + dist * 2); }
      else if (!A.w) { A.w = 1; petVoice(P, 'whine'); }
      if (A.t > A.dur || dist > 12) end();
      break;
    case 'greet':                                                          // vuelves después de un rato: corre a recibirte
      P.lookAt = { x: mx, y: pl.pos.y + 1.0, z: mz };
      if (!A.arr && dist > 1.15) { tx = mx; tz = mz; want = Math.min(st.run * (P.dog ? 1.1 : 0.6), 1 + dist * 2.5); }
      else if (!A.arr) {
        A.arr = A.t; petBond(P, 1); emote(P, 'n', 1.4); heart(new V3(P.pos.x, P.pos.y + P.legLen + 0.35, P.pos.z), 3);
        if (P.dog) { petVoice(P, 'bark'); petVoice(P, 'bark', 0.8, 0.25); petVoice(P, 'yip', 0.7, 0.55); M.excite = 1; } else petVoice(P, 'chirp');
        M.affection = Math.min(1, M.affection + 0.02); P.dirty = true;
      }
      if (A.arr && A.t - A.arr > (P.dog ? 1.6 : 0.7)) { end(); if (!P.dog && monkIdle) petAct(P, 'rub', 4.5); else if (P.dog) P.play = { kind: 'hop', t: 0, dur: 1.0, a0: 0, dir: 1 }; }
      if (A.t > 9) end();
      break;
    case 'rub': {                                                          // el gato da vueltas frotándose en tus piernas
      if (!monkIdle || A.t > A.dur || dist > 3) { end(); break; }
      A.a = A.a === undefined ? Math.atan2(P.pos.z - mz, P.pos.x - mx) : A.a + dt * 1.15;
      tx = mx + Math.cos(A.a) * 0.62; tz = mz + Math.sin(A.a) * 0.62; want = Math.min(0.95, 0.3 + Math.hypot(tx - P.pos.x, tz - P.pos.z) * 2);
      break;
    }
    case 'sniff':                                                          // va a algo que le llamó la atención y lo olfatea
      if (!A.arr) { if (walkTo(P.dog ? 1.5 : 1.1)) { A.arr = A.t; if (P.dog) petVoice(P, 'sniff', 0.8); } }
      else { if (A.lookAt) P.lookAt = A.lookAt; if (P.dog && A.t - A.arr > 1.1 && !A.s2) { A.s2 = 1; petVoice(P, 'sniff', 0.7); } if (A.t - A.arr > 2.4) { M.curiosity = Math.max(0, M.curiosity - 0.6); end(); } }
      if (A.t > A.dur || (P.tamed && dist > 9)) end();
      break;
    case 'bowCat': {                                                       // el lobo invita al gato a jugar
      const C = A.other; tx = C.pos.x; tz = C.pos.z; want = 0;
      P.lookAt = { x: C.pos.x, y: C.pos.y + 0.2, z: C.pos.z };
      if (A.t > 0.3 && !A.y) { A.y = 1; petVoice(P, 'yip', 0.7); }
      if (A.t > 1.3) catAnswer(C, P);
      else if (Math.hypot(C.pos.x - P.pos.x, C.pos.z - P.pos.z) > 6) end();
      break;
    }
    case 'chase': {                                                        // lo persigue un rato
      const C = A.other, d = Math.hypot(C.pos.x - P.pos.x, C.pos.z - P.pos.z);
      tx = C.pos.x; tz = C.pos.z; want = Math.min(4.6, st.run * 0.7);
      if (d < 0.75 && Math.abs(C.pos.y - P.pos.y) < 0.4) { emote(P, 'n', 1); emote(C, 'n', 1); PET_SOCIAL.v = Math.min(1, PET_SOCIAL.v + 0.03); M.excite = 1; end(); }   // ¡te pillé!
      else if (A.t > A.dur || (A.t > 0.8 && (!C.act || C.act.kind !== 'run'))) end();
      break;
    }
    case 'run':                                                            // el gato escapa jugando y a veces se sube a algo
      if (walkTo(4.2) || A.t > A.dur) { end(); if (Math.random() < 0.5) petGoPerch(P); }
      break;
    case 'swat': { const D = A.other; tx = D.pos.x; tz = D.pos.z; want = 0; P.lookAt = { x: D.pos.x, y: D.pos.y + 0.25, z: D.pos.z }; if (A.t > A.dur) end(); break; }
    case 'back': {                                                         // el lobo retrocede con las orejas gachas
      const D = A.other, l = Math.hypot(P.pos.x - D.pos.x, P.pos.z - D.pos.z) || 1;
      tx = P.pos.x + (P.pos.x - D.pos.x) / l; tz = P.pos.z + (P.pos.z - D.pos.z) / l; want = A.t < 0.6 ? 1.3 : 0; P.lookAt = { x: D.pos.x, y: D.pos.y, z: D.pos.z };
      if (A.t > A.dur) end(); break;
    }
    case 'come': {                                                         // «ven»: llega hasta quedar frente a ti y (si lo sabe bien) se sienta
      P.lookAt = { x: mx, y: pl.pos.y + 1.1, z: mz };
      if (!A.arr) {
        const l = dist || 1, gx = mx + (P.pos.x - mx) / l * 0.8, gz = mz + (P.pos.z - mz) / l * 0.8, d0 = Math.hypot(gx - P.pos.x, gz - P.pos.z);
        const o = petGo(P, A, gx, gz, MONK_G.y, Math.min(st.run * (P.dog ? 0.95 : 0.75), 0.5 + d0 * 1.8), 4, dt); tx = o.tx; tz = o.tz; want = o.want;
        if (o.d < 0.3 || (dist < 1.05 && Math.abs(MONK_G.y - P.pos.y) < 0.6)) { A.arr = A.t; if (P.dog) M.excite = Math.min(1, M.excite + 0.2); }
        if (A.stuck > 2.5) { end(); emote(P, '?', 1.3); petVoice(P, P.dog ? 'whine' : 'meow', 0.6); sayAdd(P, 'no encuentra cómo llegar hasta ti', false); }
      } else {
        tx = mx; tz = mz; want = 0;
        if (A.then === 'paw') { P.hold = 'sit'; petAct(P, 'paw', 2.8); break; }
        if (A.t - A.arr > 0.25) { end(); if (P.dog || petSkill(P, 'ven') > 0.45) { P.hold = 'sit'; P.holdT = 4; } }
      }
      if (A.t > A.dur) end();
      break;
    }
    case 'paw':                                                            // «la pata»: sentado, levanta la pata y tú se la tomas
      P.lookAt = { x: mx, y: pl.pos.y + 0.9, z: mz }; tx = mx; tz = mz; want = 0;
      if (!A.m && A.t > 0.4) {
        A.m = 1;
        if (monkIdle && dist < 1.8 && pl.ground && !(AN.petT > 0)) { AN.petT = 1.2; AN.medT = -1; pl.face = Math.atan2(P.pos.x - mx, P.pos.z - mz); AN.faceTo = null; }
        if (!P.dog) petVoice(P, 'chirp', 0.5); else if (Math.random() < 0.5) petVoice(P, 'huff', 0.6);
      }
      if (A.t > A.dur) { end(); P.hold = P.hold || 'sit'; P.holdT = Math.max(P.holdT || 0, 2); }
      break;
    case 'spin': {                                                         // «gira»: una vuelta completa en el lugar
      if (A.f0 === undefined) { A.f0 = P.face; A.dir = Math.random() < 0.5 ? 1 : -1; }
      const u = Math.min(1, A.t / A.dur); P.face = A.f0 + A.dir * Math.PI * 2 * u * u * (3 - 2 * u); want = 0; P.stepV = 1.4;
      if (A.t > A.dur) { P.face = A.f0; end(); if (P.dog && Math.random() < 0.6) petVoice(P, 'yip', 0.6); else if (!P.dog) petVoice(P, 'chirp', 0.45); }
      break;
    }
    case 'speak':                                                          // «habla»: ladra o maúlla un par de veces mirándote
      P.lookAt = { x: mx, y: pl.pos.y + 1.2, z: mz }; tx = mx; tz = mz; want = 0;
      A.i = A.i || 0; if (A.nt === undefined) A.nt = 0.15;
      if (A.t > A.nt && A.i < A.n) { petVoice(P, P.dog ? 'bark' : 'meow', 0.9); A.i++; A.nt = A.t + (P.dog ? 0.42 : 0.75); }
      if (A.t > A.dur || (A.i >= A.n && A.t > A.nt)) end();
      break;
    case 'fetch': {                                                        // juego de la pelota
      const B = BALL, mine = B.st === 'mouth' && B.owner === P;
      if (!mine && A.ph !== 'drop' && A.ph !== 'done') {
        if (B.st === 'hand') { end(); break; }                             // la recogiste tú
        if (B.st === 'mouth') { end(); if (P.dog) petVoice(P, 'whine', 0.45); else { P.lookAway = 1.2; P.lookSide = 1; } break; }   // el otro llegó primero
      }
      const dB = Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z), dyB = B.pos.y - P.pos.y;
      const mo = P.dog ? 0.3 : 0.2, dM = Math.hypot(B.pos.x - (P.pos.x + Math.sin(P.face) * mo), B.pos.z - (P.pos.z + Math.cos(P.face) * mo));
      A.t2 = (A.t2 || 0) + dt;
      switch (A.ph) {
        case 'wait': P.lookAt = B.pos; if (A.t > A.wait) { A.ph = 'chase'; A.t2 = 0; } break;
        case 'chase': {
          P.lookAt = B.pos; P.burst = 1;                                      // sale disparado
          const aim = ballAim(P), sp = st.run * (P.dog ? 0.95 : 0.8) * Math.min(1, 0.35 + dB / 2.5);
          const o = petGo(P, A, aim.x, aim.z, petGround(aim.x, aim.z, Math.max(P.pos.y, B.pos.y) + 0.3), sp, 3, dt); tx = o.tx; tz = o.tz; want = o.want;
          const slow = Math.hypot(B.vel.x, B.vel.y, B.vel.z) < 9;
          if (B.ground) A.airTried = 0;
          if ((P.dog ? abil(P, 'vuelo') : rank(P, 'pelota') >= 3) && !B.ground && B.vel.y < 2.5 && !A.airTried && !P.jump) {   // salta y la atrapa en el aire
            const mh = (P.legLen + 0.1) * P.growth; let t = 0, bx = 0, bz = 0, hd = 0, rise = 0;
            for (let tt = 0.14; tt <= 0.6; tt += 0.04) {                    // busca el instante en que la pelota pasa a una altura y distancia que alcanza saltando
              const x = B.pos.x + B.vel.x * tt, z = B.pos.z + B.vel.z * tt, r = B.pos.y + B.vel.y * tt - 7 * tt * tt - P.pos.y, d = Math.hypot(x - P.pos.x, z - P.pos.z);
              if (r > mh + 0.12 && r < mh + st.jumpUp * 1.3 && d < Math.min(st.jumpFar * 2, 0.6 + (P.speed + 2) * tt)) { t = tt; bx = x; bz = z; hd = d; rise = r; break; }
            }
            if (t) {
              const l = hd || 1, lx = bx + (bx - P.pos.x) / l * 0.3, lz = bz + (bz - P.pos.z) / l * 0.3, gy = petGround(lx, lz, P.pos.y + 0.3);
              if (Math.abs(gy - P.pos.y) < 0.4 && NAV.okAt(lx, lz, gy)) { A.airTried = 1; A.air = true; petJump(P, new V3(lx, gy, lz), t * 2, () => { P.landT = 0.2; A.air = false; }, P.pos.y + rise - mh - 0.3); break; }
            }
          }
          A.closeT = dB < 0.5 && Math.abs(dyB) < 0.5 ? (A.closeT || 0) + dt : 0;            // pegada a un muro o en un rincón: estira el cuello y la saca igual
          if (P.dog) { if (((dM < 0.2 || dB < 0.22) && dyB > -0.15 && dyB < 0.6 && slow) || A.closeT > 1.2) { petGrabBall(P); break; } }   // la atrapa (también en el aire, si pasa a su altura)
          else if (dB < (A.bats ? 0.9 : 1.2) && Math.abs(dyB) < 0.45 && (B.rest || B.ground)) { A.ph = 'stalk'; A.t2 = 0; A.wig = 0; }
          if (A.stuck > 2.5 && !A.barked) { A.barked = 1; petVoice(P, P.dog ? 'bark' : 'meow', 0.8); emote(P, '?', 1.4); }
          if (A.stuck > 6 || A.t > 30) { end(); B.lostT = 5; sayAdd(P, 'no puede llegar a la pelota', false); }
          break;
        }
        case 'stalk': {                                                    // el gato se agazapa, se acerca despacio y menea el trasero
          P.lookAt = B.pos; tx = B.pos.x; tz = B.pos.z; P.path = null;
          if (dB > 1.6 || Math.abs(dyB) > 0.5 || A.t2 > 8) { A.ph = 'chase'; A.t2 = 0; break; }
          if (dB > (A.bats ? 0.5 : 0.62)) { want = A.bats ? 1.1 : 0.5; A.wig = 0; }
          else {
            want = 0; A.wig += dt;
            if (A.wig > (A.bats ? 0.3 : 0.75)) {                            // ¡salta!
              const l = dB || 1, lx = B.pos.x - (B.pos.x - P.pos.x) / l * 0.12, lz = B.pos.z - (B.pos.z - P.pos.z) / l * 0.12, gy = petGround(lx, lz, P.pos.y + 0.3);
              if (Math.abs(gy - P.pos.y) < 0.4 && NAV.okAt(lx, lz, P.pos.y)) { petJump(P, new V3(lx, gy, lz), P.kind === 'fox' ? 0.5 : 0.3, () => { P.landT = 0.2; petBat(P); }, P.pos.y + (P.kind === 'fox' ? 0.75 : 0.12)); A.ph = 'pounce'; A.t2 = 0; }
              else if (dB < 0.65) petBat(P);                                 // no hay lugar para saltar: zarpazo desde donde está
              else { A.ph = 'chase'; A.t2 = 0; }
            }
          }
          break;
        }
        case 'pounce': if (!P.jump && A.t2 > 0.6) { A.ph = 'chase'; A.t2 = 0; } break;   // por si el aterrizaje no llegó a decidir nada
        case 'keep': {                                                     // el lobo da vueltas a tu alrededor con la pelota: «¡a que no me la quitas!»
          A.a0 += dt * 1.9 * A.dir; tx = mx + Math.cos(A.a0) * 3; tz = mz + Math.sin(A.a0) * 3; want = st.run * 0.7; P.path = null;
          if (A.t2 > 2.5 || !NAV.okAt(tx, tz, P.pos.y) || Math.abs(MONK_G.y - P.pos.y) > 0.5) { A.ph = 'ret'; A.t2 = 0; }
          break;
        }
        case 'ret': {                                                      // te la trae
          P.lookAt = { x: mx, y: pl.pos.y + 1, z: mz };
          const l = dist || 1, gx = mx + (P.pos.x - mx) / l * 0.75, gz = mz + (P.pos.z - mz) / l * 0.75, d0 = Math.hypot(gx - P.pos.x, gz - P.pos.z);
          const o = petGo(P, A, gx, gz, MONK_G.y, Math.min(st.run * 0.85, 0.6 + d0 * 1.6), 4, dt); tx = o.tx; tz = o.tz; want = o.want;
          const nearYou = o.d < 0.3 || (dist < 1.05 && Math.abs(MONK_G.y - P.pos.y) < 0.6);
          const tired = !P.dog && Math.random() < dt * 0.25 * (1 - petSkill(P, 'busca'));   // el gato a veces la deja a medio camino
          if (nearYou || A.stuck > 4 || A.t > 40 || tired) { A.ph = 'drop'; A.t2 = 0; A.half = !nearYou; }
          break;
        }
        case 'drop':                                                       // se sienta frente a ti y la suelta
          tx = mx; tz = mz; want = 0; P.lookAt = { x: mx, y: pl.pos.y + 1.1, z: mz };
          if (A.t2 > 0.45 && mine) {
            ballFree(); if (!ballReal()) B.pos.set(P.pos.x + Math.sin(P.face) * mo, P.pos.y + P.legLen * 0.8, P.pos.z + Math.cos(P.face) * mo);
            const l = Math.hypot(mx - B.pos.x, mz - B.pos.z) || 1; B.vel.set((mx - B.pos.x) / l * 0.7, 0.5, (mz - B.pos.z) / l * 0.7);
            if (A.half) { sayAdd(P, 'la dejó a medio camino', false); B.lostT = 0; }
            else {
              petLearn(P, 'busca', 0.04); P.rewardT = 4; P.rewardCmd = 'busca'; petBond(P, 3); emote(P, 'n', 1.1); addXP(3);
              M.affection = Math.min(1, M.affection + 0.01); P.dirty = true; sayAdd(P, 'te trajo la pelota', true);
              if (P.dog && Math.random() < 0.5) petVoice(P, 'yip', 0.6, 0.2);
            }
            A.ph = 'done'; A.t2 = 0;
          } else if (!mine && A.t2 > 0.2) { A.ph = 'done'; A.t2 = 0; }
          break;
        case 'done':                                                       // espera sentado el próximo lanzamiento
          tx = mx; tz = mz; want = 0;
          if (A.t2 > 0.8) { end(); if (!A.half) { P.hold = 'sit'; P.holdT = 3.5; } }
          break;
        default: end();
      }
      if (A.t > A.dur) end();
      break;
    }
    case 'medit': {                                                        // medita contigo: se echa a tu lado mirando hacia donde miras tú
      if (!(AN.medT >= 0)) { end(); if (P.dog && P.howlAfter) { P.howlAfter = false; wolfHowl(P, false); } else if (P.dog) petAct(P, 'wakeup', 2.4); else P.strT = 1.8; break; }   // terminaste: se estira (tras el rito, aúlla)
      const fx = Math.sin(pl.face), fz = Math.cos(pl.face), sd = P.dog ? 1 : -1, fw = P.kind === 'fox' ? 1.05 : 0.3, sw = P.kind === 'fox' ? 0.45 : 0.95 * Math.max(1, 0.55 + 0.5 * P.growth);   // el lobo grande se echa un poco más lejos   // el zorro, adelante a la izquierda
      const gx = mx + fz * sw * sd + fx * fw, gz = mz - fx * sw * sd + fz * fw;
      if (!A.arr) {
        const d0 = Math.hypot(gx - P.pos.x, gz - P.pos.z), o = petGo(P, A, gx, gz, MONK_G.y, Math.min(st.walk * 0.75, 0.25 + d0 * 0.7), 4, dt); tx = o.tx; tz = o.tz; want = o.want;   // camina tranquila y frena suave
        P.lookAt = { x: mx, y: pl.pos.y + 0.9, z: mz };
        if (o.d < 0.3 || A.stuck > 3 || (A.t > 12 && dist < 2.5)) { A.arr = A.t; A.lieAt = A.t + 1.1; if (!P.dog) P.blinkSlow = 1; else petVoice(P, 'sigh', 0.5); }   // primero se sienta, después se echa
        if (A.t > 25) end();
      } else {
        want = 0; P.lookAt = null;
        let d = pl.face - P.face; d = Math.atan2(Math.sin(d), Math.cos(d));
        if (Math.abs(d) > 0.25) { tx = P.pos.x + fx; tz = P.pos.z + fz; }                   // se acomoda mirando hacia donde miras
        if (Math.hypot(gx - P.pos.x, gz - P.pos.z) > 1.4 * Math.max(1, P.growth)) { A.arr = 0; A.t = 0; }        // te moviste un poco: se reacomoda
        if (P.dog && wolfReady(P) && A.t > (A.lieAt || 0) + 3.5 && P.medW > 0.6) wolfGrow(P);   // el rito: meditando juntos, crece
      }
      break;
    }
    case 'track': {                                                        // olfato: rastrea el próximo orbe y te guía
      if (run.done || !ROUTE[run.next]) { end(); break; }
      if (A.orb !== run.next) { emote(P, 'n', 1.4); petVoice(P, 'bark', 0.8); petVoice(P, 'yip', 0.7, 0.3); petBond(P, 3); sayAdd(P, '¡lo encontraron juntos!', true); end(); break; }
      const orb = ROUTE[A.orb], op = orb.g ? orb.g.position : { x: orb.p[0], y: orb.p[1], z: orb.p[2] };
      A.t2 += dt;
      switch (A.ph) {
        case 'sniff': {                                                    // nariz al suelo, da una vuelta corta
          const a = A.t * 2.4; tx = P.pos.x + Math.cos(a) * 0.6; tz = P.pos.z + Math.sin(a) * 0.6; want = 0.55;
          if (A.t2 > 0.6) { A.t2 = 0; petVoice(P, 'sniff', 0.7); }
          if (A.t > 1.8) {
            A.goal = orbBase(A.orb); if (!A.goal) { end(); break; }
            A.ph = 'point'; A.t2 = 0;
            if (rank(P, 'olfato') >= 3) trailAll(P, A.goal);
            const res = NAV.find(P.pos.x, P.pos.z, P.pos.y, A.goal.x, A.goal.z, A.goal.y, st, 4000), W = res && NAV.waypoints(res);
            const w = W && W.find(q => Math.hypot((q.jump ? q.lx : q.x) - P.pos.x, (q.jump ? q.lz : q.z) - P.pos.z) > 1.2) || A.goal;
            A.px = w.jump ? w.lx : w.x; A.pz = w.jump ? w.lz : w.z;
          }
          break;
        }
        case 'point':                                                      // se queda de muestra: pata arriba, cola tiesa, mirando hacia allá
          tx = A.px; tz = A.pz; want = 0; P.lookAt = { x: op.x, y: op.y, z: op.z };
          if (A.t2 > 0.5 && !A.b) { A.b = 1; petVoice(P, 'bark', 0.9); emote(P, '!', 1); ringPulse(P.pos.x, P.pos.y, P.pos.z, 0.2, 2.2, 0.9, 0xffc46b, 0.6); }
          if (A.t2 > 1.5) { A.ph = 'lead'; A.t2 = 0; }
          break;
        case 'lead': {                                                     // te guía; si te quedas atrás, te espera
          const near = dist < 4.5, sp = near && mhs > 2 ? Math.min(st.run * 0.9, mhs + 1.5) : st.run * 0.42;
          const o = petGo(P, A, A.goal.x, A.goal.z, A.goal.y, sp, 3, dt); tx = o.tx; tz = o.tz; want = o.want;
          if (!P.jump && P.speed > 0.3) {                                   // huellas de luz, una por paso
            A.dd += P.speed * dt;
            if (A.dd > 0.4) { A.dd = 0; A.side = -A.side; const fx = Math.sin(P.face), fz = Math.cos(P.face); printAdd(P.pos.x + fz * 0.07 * A.side * P.growth, P.pos.y, P.pos.z - fx * 0.07 * A.side * P.growth, P.face, false, rank(P, 'olfato') >= 2 ? 50 : 25, P.growth); }
          }
          if (o.d < 0.6) { A.ph = 'arrive'; A.t2 = 0; break; }
          if (dist > 11) { A.ph = 'wait'; A.t2 = 0; }
          if (A.stuck > 4) { end(); emote(P, '?', 1.4); petVoice(P, 'whine', 0.6); spiritAdd(A.cost / 2); sayAdd(P, 'perdió el rastro (te devuelve la mitad de la energía)', false); }
          break;
        }
        case 'wait':                                                       // se da vuelta y te espera moviendo la cola
          tx = mx; tz = mz; want = 0; P.lookAt = { x: mx, y: pl.pos.y + 1, z: mz }; M.excite = Math.max(M.excite, 0.5);
          if (A.t2 > 2.5 && !A.wb) { A.wb = 1; petVoice(P, 'bark', 0.8); }
          if (dist < 6) { A.ph = 'lead'; A.t2 = 0; A.wb = 0; }
          if (A.t2 > 30) end();
          break;
        case 'arrive':                                                     // llegó: se sienta mirando el orbe y te avisa
          tx = op.x; tz = op.z; want = 0; P.lookAt = { x: op.x, y: op.y, z: op.z };
          if (!A.b2 && A.t2 > 0.3) { A.b2 = 1; petVoice(P, 'bark', 0.9); petVoice(P, 'bark', 0.8, 0.3); emote(P, 'n', 1.5); petBond(P, 2); ringPulse(P.pos.x, P.pos.y, P.pos.z, 0.3, 3, 1.2, 0xffc46b, 0.6); sayAdd(P, 'encontró el camino al orbe ' + orb.name, true); }
          if (A.t2 > 6 || (dist > 12 && A.t2 > 3)) end();
          break;
        default: end();
      }
      if (A.t > A.dur) end();
      break;
    }
    case 'vision': {                                                       // visión: sube a lo alto, mira lejos y revela las sendas
      switch (A.ph) {
        case 'follow': {                                                   // combo: sigue al que rastrea (o al ave) y revela al llegar
          const L = A.lead, la = L && L.act;
          if (!L || !la || !['track', 'scout'].includes(la.kind)) { A.ph = 'go'; A.t2 = 0; break; }
          const lx = L.pos.x, lz = L.pos.z, o = petGo(P, A, lx, lz, NAV.hAt(lx, lz), Math.min(st.run * 0.8, 0.5 + Math.hypot(lx - P.pos.x, lz - P.pos.z)), 3, dt); tx = o.tx; tz = o.tz; want = o.d > 2.5 ? o.want : 0;
          if ((la.kind === 'track' && la.ph === 'arrive') || (la.kind === 'scout' && la.ph === 'circle' && o.d < 6)) { A.ph = 'go'; A.t2 = 0; }
          break;
        }
        case 'go': {
          if (A.pr === undefined) { const pr = findPerch(P); A.pr = pr && Math.hypot(pr.x - P.pos.x, pr.z - P.pos.z) < 10 ? pr : null; }
          if (!A.pr) { A.ph = 'gaze'; A.t2 = 0; break; }
          const o = petGo(P, A, A.pr.x, A.pr.z, A.pr.y, 2.8, 2.5, dt); tx = o.tx; tz = o.tz; want = o.want;
          if ((o.d < 0.4 && Math.abs(P.pos.y - A.pr.y) < 0.3) || A.stuck > 2 || A.t > 9) { A.ph = 'gaze'; A.t2 = 0; }
          break;
        }
        case 'gaze': {                                                     // barre el horizonte con la mirada, los ojos se encienden
          A.t2 += dt; want = 0; const a = P.face + Math.sin(A.t2 * 2.4) * 0.9;
          P.lookAt = { x: P.pos.x + Math.sin(a) * 6, y: P.pos.y + 2.2, z: P.pos.z + Math.cos(a) * 6 };
          if (A.t2 > 1.7) {
            revealSendas(P.pos.x, P.pos.y, P.pos.z, ([15, 25, 40][rank(P, 'vision') - 1] || 15) * (A.dur2 || 1), abil(P, 'ecos') ? [3, 5, 8][rank(P, 'ecos') - 1] : 0);
            petVoice(P, 'chirp', 0.8); petBond(P, 2); sayAdd(P, 'revela las sendas ocultas', true); A.ph = 'watch'; A.t2 = 0;
          }
          break;
        }
        case 'watch': A.t2 += dt; want = 0; P.lookAt = { x: mx, y: pl.pos.y + 1, z: mz }; if (A.t2 > 3.5) end(); break;
        default: end();
      }
      if (A.t > A.dur) end();
      break;
    }
    case 'climb': {                                                        // garras del todo: corre al pie del muro, lo trepa con garras de luz y sube
      const c = A.c, o = c.ox, q = c.oz, fx = (c.x + c.nx) / 2 - o * (petStats(P).radius + 0.02), fz = (c.z + c.nz) / 2 - q * (petStats(P).radius + 0.02);
      A.t2 += dt;
      if (A.ph === 'go') {
        const r = petGo(P, A, fx, fz, c.y, st.run * 0.8, 3, dt); tx = r.tx; tz = r.tz; want = r.want;
        if (r.d < 0.6) { A.ph = 'up'; A.t2 = 0; P.pos.x = (c.x + c.nx) / 2 - o * 0.04; P.pos.z = (c.z + c.nz) / 2 - q * 0.04; P.face = Math.atan2(o, q); P.climbing = true; P.spiritT = 99; P.speed = 0; sparkBurst(P.pos.x, P.pos.y + 0.2, P.pos.z, 0x6ff0e2, 8); }
        if (A.stuck > 2.5 || A.t > 10) end();
      } else if (A.ph === 'up') {                                           // sube por la pared (el cuerpo gira 90°: las patas pisan el muro)
        want = 0; P.face = Math.atan2(o, q); P.stepV = 2.2;
        P.pos.y = Math.min(c.ny, P.pos.y + 2.4 * dt);
        if (Math.random() < dt * 8) spark(P.pos.x - o * 0.05, P.pos.y + 0.1, P.pos.z - q * 0.05, 0x6ff0e2, 0, -0.3, 0, 0.6, 0.05);
        if (P.pos.y >= c.ny - 0.02) { A.ph = 'top'; A.t2 = 0; P.climbing = false; P.pos.y = c.ny + 0.02; petJump(P, new V3(c.nx, c.ny, c.nz), 0.25, () => { P.landT = 0.15; }, c.ny + 0.05); }
      } else if (A.ph === 'top' && !P.jump) { P.spiritT = 0.4; end(); P.path = null; P.wantPath = true; }
      if (A.t > A.dur) { P.climbing = false; P.spiritT = 0.3; end(); }
      break;
    }
    case 'eat': {                                                          // va a los platos, come, toma agua y vuelve
      const s = eatSlot(P, A.ph === 'drink');
      if (A.ph === 'go' || A.ph === 'goW') {
        const o = petGo(P, A, s.x, s.z, 0, Math.min(st.run * 0.55, 0.5 + Math.hypot(s.x - P.pos.x, s.z - P.pos.z) * 1.2), 4, dt); tx = o.tx; tz = o.tz; want = o.want;
        if (o.d < 0.22) { A.ph = A.ph === 'go' ? 'eat' : 'drink'; A.t2 = 0; }
        if (A.stuck > 4 || A.t > 40) end();
      } else {
        A.t2 += dt; tx = s.bx; tz = s.bz; want = 0;
        if ((A.snd = (A.snd || 0) - dt) <= 0) { A.snd = A.ph === 'eat' ? 0.5 : 0.35; petVoice(P, A.ph === 'eat' ? 'crunch' : 'lap', 0.5); }
        if (A.ph === 'eat' && A.t2 > 5.5) { P.need.food = 1; A.ph = 'goW'; A.t2 = 0; M.affection = Math.min(1, M.affection + 0.01); }
        else if (A.ph === 'drink' && A.t2 > 3) { end(); P.routineCd = 4; if (P.need.clean < 0.8) petAct(P, 'groom', 4, { t2: 0 }); emote(P, 'n', 1); }
      }
      break;
    }
    case 'groom':                                                          // se acicala: el gato se lame, el lobo se rasca, el zorro se peina la cola
      want = 0; A.t2 += dt; P.groomK = groomKind(P);
      if (A.t2 > 1 && !A.s) { A.s = 1; if (P.dog) petVoice(P, 'huff', 0.4); }
      if (A.t > A.dur) { P.need.clean = Math.min(1, P.need.clean + 0.6); end(); if (P.dog || P.kind === 'fox') { P.shakeT = 0.75; petShakeDry(P); } }
      break;
    case 'gosleep': {                                                      // con sueño: va a su lugar favorito a dormir
      const F = A.spot, o = petGo(P, A, F.x, F.z, F.y, Math.min(st.walk, 0.5 + Math.hypot(F.x - P.pos.x, F.z - P.pos.z)), 4, dt); tx = o.tx; tz = o.tz; want = o.want;
      if (A.t > 1 && !A.y) { A.y = 1; petVoice(P, P.dog ? 'sigh' : 'chirp', 0.4); }
      if ((o.d < 0.3 && Math.abs(P.pos.y - F.y) < 0.3) || A.stuck > 4 || A.t > 30) { end(); if (P.dog) petAct(P, 'circle', 1.3 + Math.random() * 0.8); else { P.sleep = true; P.drowsyT = 0; P.path = null; } }
      break;
    }
    case 'shelter': {                                                      // llueve: corre al refugio y espera ahí mirando la lluvia
      const S = A.s;
      if (!A.arr) {
        const o = petGo(P, A, S.x, S.z, S.y, P.kind === 'cat' ? st.run * 0.75 : st.run * 0.55, 4, dt); tx = o.tx; tz = o.tz; want = o.want;
        if (o.d < 0.3 || (shelteredAt(P.pos.x, P.pos.y, P.pos.z) && o.d < 1.2)) { A.arr = A.t; A.lieAt = A.t + 4; }
        if (A.stuck > 5) end();
      } else {
        want = 0; if (Math.random() < dt * 0.3) P.lookAt = { x: P.pos.x + Math.sin(P.face) * 4, y: P.pos.y + 2, z: P.pos.z + Math.cos(P.face) * 4 };
        if (P.wet > 0.25 && !A.sh && (P.dog || P.kind === 'fox')) { A.sh = 1; P.shakeT = 0.75; petShakeDry(P); }   // ya a cubierto: se sacude
        if (P.voiceT <= 0 && Math.random() < dt * 0.1) { petVoice(P, P.dog ? 'whine' : 'meow', 0.35); P.voiceT = 8; }
      }
      if (WORLD_FX.rain < 0.12) { end(); if (P.wet > 0.15) { if (P.dog || P.kind === 'fox') { P.shakeT = 0.75; petShakeDry(P); } else petAct(P, 'groom', 4, { t2: 0 }); } }
      break;
    }
    case 'warm': {                                                         // se seca junto al fuego, echado de cara a las llamas
      const f = A.f, l = Math.hypot(P.pos.x - f.x, P.pos.z - f.z) || 1, gx = f.x + (A.ox || (P.pos.x - f.x) / l) * 1.25, gz = f.z + (A.oz || (P.pos.z - f.z) / l) * 1.25;
      if (A.ox === undefined) { A.ox = (P.pos.x - f.x) / l; A.oz = (P.pos.z - f.z) / l; }
      if (!A.arr) { const o = petGo(P, A, gx, gz, 0, st.walk, 4, dt); tx = o.tx; tz = o.tz; want = o.want; if (o.d < 0.3) { A.arr = A.t; A.lieAt = A.t + 1.5; emote(P, 'n', 1.2); } if (A.stuck > 4) end(); }
      else { want = 0; tx = f.x; tz = f.z; P.lookAt = { x: f.x, y: f.y + 0.3, z: f.z }; if (P.kind === 'cat') P.petT = Math.max(P.petT, 0.3); }   // el gato ronronea al calor
      if ((A.arr && P.wet < 0.04 && A.t - A.arr > 6) || A.t > 45 || WORLD_FX.rain > 0.3) end();
      break;
    }
    case 'avoidFire': {                                                    // de cría le teme al fuego: se aleja mirándolo
      const f = A.f, l = Math.hypot(P.pos.x - f.x, P.pos.z - f.z) || 1; tx = P.pos.x + (P.pos.x - f.x) / l * 2; tz = P.pos.z + (P.pos.z - f.z) / l * 2; want = 2.2; P.lookAt = { x: f.x, y: f.y + 0.3, z: f.z };
      if (l > 3 || A.t > A.dur) end();
      break;
    }
    case 'dig': {                                                          // hocico de zorro: va a la veta, excava y desentierra energía
      const V = A.v;
      if (A.ph === 'go') { const o = petGo(P, A, V.x, V.z, 0, st.run * 0.7, 3, dt); tx = o.tx; tz = o.tz; want = o.want; P.lookAt = { x: V.x, y: 0, z: V.z }; if (o.d < 0.45) { A.ph = 'dig'; A.t2 = 0; } if (A.stuck > 5 || A.t > 25) { end(); V.ready = 0; sayAdd(P, 'no llega a la veta', false); } }
      else if (A.ph === 'dig') {
        A.t2 += dt; tx = V.x; tz = V.z; want = 0;
        if (Math.random() < dt * 14) spark(P.pos.x + Math.sin(P.face) * 0.2, P.pos.y + 0.05, P.pos.z + Math.cos(P.face) * 0.2, 0x7a5a3a, -Math.sin(P.face) * 1.2 + (Math.random() - 0.5), 1.2, -Math.cos(P.face) * 1.2 + (Math.random() - 0.5), 0.6, 0.05);
        if ((A.snd = (A.snd || 0) - dt) <= 0) { A.snd = 0.3; petVoice(P, 'dig', 0.5); }
        if (A.t2 > 2.6) {
          const n = ([15, 22, 30][rank(P, 'excavar') - 1] || 15) * (A.combo || 1); V.ready = 240;
          orbletTo(V.x, 0.4, V.z, n); sparkBurst(V.x, 0.2, V.z, 0xb388eb, 14); ringPulse(V.x, 0, V.z, 0.2, 1.8, 0.9, 0xb388eb, 0.7);
          petVoice(P, 'fyip', 0.7); emote(P, 'n', 1.2); petBond(P, 2); P.need.clean = Math.max(0, P.need.clean - 0.25); sayAdd(P, 'desenterró energía del todo' + (A.combo ? ' (combo)' : ''), true); end();
        }
      }
      break;
    }
    case 'gift': {                                                         // regalo del zorro: se aleja, escarba y te trae una piedrita con energía
      if (A.ph === 'go') { const o = petGo(P, A, A.x, A.z, 0, st.walk * 1.2, 3, dt); tx = o.tx; tz = o.tz; want = o.want; if (o.d < 0.4) { A.ph = 'dig'; A.t2 = 0; } if (A.stuck > 3 || A.t > 15) end(); }
      else if (A.ph === 'dig') { A.t2 += dt; want = 0; if (Math.random() < dt * 10) spark(P.pos.x, P.pos.y + 0.05, P.pos.z, 0x7a5a3a, (Math.random() - 0.5), 1, (Math.random() - 0.5), 0.5, 0.04); if (A.t2 > 1.3) { A.ph = 'back'; A.t2 = 0; P.gem = true; } }
      else if (A.ph === 'back') {
        const l = dist || 1, gx = mx + (P.pos.x - mx) / l * 0.8, gz = mz + (P.pos.z - mz) / l * 0.8, o = petGo(P, A, gx, gz, MONK_G.y, st.walk * 1.4, 4, dt); tx = o.tx; tz = o.tz; want = o.want; P.lookAt = { x: mx, y: pl.pos.y + 1, z: mz };
        if (o.d < 0.3 || dist < 1.1) { P.gem = false; orbletTo(P.pos.x, P.pos.y + 0.3, P.pos.z, 3, 0xffd98a); emote(P, 'n', 1.4); sayAdd(P, 'te trajo un regalo', true); petBond(P, 1); end(); P.hold = 'sit'; P.holdT = 2.5; }
        if (A.t > 30) { P.gem = false; end(); }
      }
      break;
    }
    case 'chasePet': {                                                     // persecución: corre tras la que tiene la pelota y se la roba
      const O = A.other; if (!O || !O.inWorld || BALL.owner !== O) { end(); break; }
      tx = O.pos.x; tz = O.pos.z; want = Math.min(st.run * 0.85, 1 + Math.hypot(O.pos.x - P.pos.x, O.pos.z - P.pos.z) * 3); P.burst = 1; P.lookAt = { x: O.pos.x, y: O.pos.y + 0.3, z: O.pos.z };
      if (Math.hypot(O.pos.x - P.pos.x, O.pos.z - P.pos.z) < 0.55 && Math.abs(O.pos.y - P.pos.y) < 0.4) {   // ¡se la robó!
        const sw = (A.swaps || 0) + 1, OA = O.act; end(); if (OA && OA.kind === 'fetch') petEndAct(O);
        petAct(P, 'fetch', 45, { ph: 'chase', ok: false, bats: 0, stuck: 0, t2: 0 }); petGrabBall(P, sw); emote(P, 'n', 1); petVoice(P, P.dog ? 'yip' : 'chirp', 0.6);
        PET_SOCIAL.v = Math.min(1, PET_SOCIAL.v + 0.03);
      }
      if (A.t > 10) end();
      break;
    }
    case 'shake': if (A.t > A.dur) end(); break;                            // se sacude al despertar
    case 'howl': {                                                         // aúlla: se sienta, levanta el hocico al cielo y canta
      want = 0; const up = A.t > 0.3 && A.t < A.dur - 0.35;
      P.lookAt = { x: P.pos.x + Math.sin(P.face) * 0.5, y: P.pos.y + (up ? 5 : 0.5), z: P.pos.z + Math.cos(P.face) * 0.5 };
      if (up) P.barkT = 0.15;
      if (A.t > 0.35 && !A.v) { A.v = 1; petVoice(P, A.ph === 0 ? 'howlCub' : 'howl', 1); }
      if (A.t > 0.9 && !A.fx) { A.fx = 1; wolfHowlFx(P, A); }
      if (A.t > A.dur) end();
      break;
    }
    case 'tailchase': {                                                    // cachorro: persigue su cola dando vueltas y termina mareado
      const a = P.face + 1.3 * A.dir; tx = P.pos.x + Math.sin(a) * 0.6; tz = P.pos.z + Math.cos(a) * 0.6; want = 1.7;
      P.lookAt = { x: P.pos.x + Math.sin(P.face + 2.3 * A.dir) * 0.5, y: P.pos.y + 0.1, z: P.pos.z + Math.cos(P.face + 2.3 * A.dir) * 0.5 };
      if ((A.snd = (A.snd || 0) - dt) <= 0) { A.snd = 0.6 + Math.random() * 0.5; petVoice(P, Math.random() < 0.5 ? 'yip' : 'grr', 0.4); }
      if (A.t > A.dur) { end(); P.wobT = 0.5; emote(P, '?', 1.2); }
      break;
    }
    case 'mouse': {                                                        // salto del ratón: oye algo en el pasto, se agazapa y salta encima con el hocico
      P.lookAt = { x: A.x, y: P.pos.y, z: A.z };
      if (A.ph === 'stalk') { want = 0; tx = A.x; tz = A.z; P.mood.curiosity = Math.max(P.mood.curiosity, 0.7);
        if (A.t > 1.5) { A.ph = 'air'; const gy = petGround(A.x, A.z, P.pos.y + 0.3); petJump(P, new V3(A.x, gy, A.z), 0.55, () => { P.landT = 0.25; A.ph = 'dig'; A.t2 = 0; }, Math.max(P.pos.y, gy) + 0.55 * Math.max(0.8, P.growth)); petVoice(P, 'huff', 0.4); } }
      else if (A.ph === 'dig') { want = 0; A.t2 += dt;
        if (Math.random() < dt * 10) spark(P.pos.x + Math.sin(P.face) * 0.2 * P.growth, P.pos.y + 0.05, P.pos.z + Math.cos(P.face) * 0.2 * P.growth, 0x7a5a3a, (Math.random() - 0.5), 1.1, (Math.random() - 0.5), 0.5, 0.04);
        if (A.t2 > 1.1) { end(); if (Math.random() < 0.35) { emote(P, 'n', 1); petBond(P, 0.5); } else { emote(P, '?', 1); P.tiltT = 1; } } }
      if (A.t > 7) end();
      break;
    }
    case 'mark': {                                                         // marca su territorio: olfatea y escarba hacia atrás con las patas traseras
      want = 0; A.t2 += dt;
      if (A.ph === 'sniff') { if (!A.s) { A.s = 1; petVoice(P, 'sniff', 0.5); } if (A.t2 > 1.4) { A.ph = 'scr'; A.t2 = 0; } }
      else {
        if (Math.random() < dt * 16) spark(P.pos.x - Math.sin(P.face) * 0.3 * P.growth, P.pos.y + 0.05, P.pos.z - Math.cos(P.face) * 0.3 * P.growth, 0x7a5a3a, -Math.sin(P.face) * 1.5 + (Math.random() - 0.5), 1, -Math.cos(P.face) * 1.5 + (Math.random() - 0.5), 0.6, 0.05);
        if ((A.snd = (A.snd || 0) - dt) <= 0) { A.snd = 0.28; petVoice(P, 'dig', 0.35); }
        if (A.t2 > 1.3) { end(); petVoice(P, 'huff', 0.5); }
      }
      if (A.t > A.dur) end();
      break;
    }
    case 'sentinel': {                                                     // centinela: se pone de guardia detrás de ti y vigila hacia afuera
      const bk = 1.5 * Math.max(1, P.growth), bx = mx - Math.sin(pl.face) * bk, bz = mz - Math.cos(pl.face) * bk;
      if (!A.arr) { const o = petGo(P, A, bx, bz, MONK_G.y, st.walk, 4, dt); tx = o.tx; tz = o.tz; want = o.want; if (o.d < 0.35) { A.arr = 1; A.t2 = 0; } if (A.stuck > 3) end(); }
      else {
        want = 0; A.t2 += dt; const a = pl.face + Math.PI + Math.sin(A.t2 * 0.55) * 0.9;
        tx = P.pos.x + Math.sin(pl.face + Math.PI); tz = P.pos.z + Math.cos(pl.face + Math.PI);
        P.lookAt = { x: P.pos.x + Math.sin(a) * 6, y: P.pos.y + 0.6, z: P.pos.z + Math.cos(a) * 6 }; P.mood.curiosity = Math.max(P.mood.curiosity, 0.65);
        if (Math.random() < dt * 0.12) petVoice(P, 'huff', 0.35);
      }
      if (A.t > A.dur || (MEV.idleT || 0) < 1) end();
      break;
    }
    case 'circle':                                                         // da vueltas sobre sí mismo antes de echarse a dormir
      { const a = P.face + 1.4; tx = P.pos.x + Math.sin(a) * 0.4; tz = P.pos.z + Math.cos(a) * 0.4; want = 0.9; }
      if (A.t > A.dur) { end(); P.sleep = true; P.drowsyT = 0; P.path = null; petVoice(P, 'sigh', 0.6); }
      break;
    case 'wakeup':                                                         // al despertar: se estira hacia adelante, bosteza y se sacude
      want = 0;
      if (!A.s) { A.s = 1; P.strT = 1.3; }
      if (A.t > 0.3 && A.t < 1.1) { P.barkT = 0.15; P.lookAt = { x: P.pos.x + Math.sin(P.face), y: P.pos.y + 2, z: P.pos.z + Math.cos(P.face) }; if (!A.y) { A.y = 1; petVoice(P, 'sigh', 0.5); } }
      if (A.t > 1.5 && !A.k) { A.k = 1; P.shakeT = 0.75; }
      if (A.t > A.dur) end();
      break;
    case 'tired': {                                                        // cachorro agotado: se sienta, gime y te espera
      want = 0; P.lookAt = { x: mx, y: pl.pos.y + 1, z: mz };
      if ((A.snd = (A.snd || 0) - dt) <= 0) { A.snd = 3.5 + Math.random() * 2; petVoice(P, 'whine', 0.6); emote(P, 'z', 1.4); }
      if (!A.msg && A.t > 0.8) { A.msg = 1; tip(petN(P) + ' está agotado · ' + (abil(P, 'hombros') ? 'acércate y llévalo en tus hombros (P)' : 'vuelve por él'), 3.5); }
      if (dist < 1.6 || P.mood.energy > 0.45 || A.t > A.dur) end();
      break;
    }
    case 'cTackle': case 'cScratch': case 'cBite': case 'cGuard': { const r = petCombatStep(P, A, dt, st); tx = r.tx; tz = r.tz; want = r.want; break; }   // combate
    default: end();
  }
  return { tx, tz, want };
}