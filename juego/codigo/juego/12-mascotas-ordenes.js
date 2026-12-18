/* ---------- adiestramiento (etapa C): órdenes, nombres y el juego de la pelota ---------- */
// cada orden es una habilidad que la mascota sabe en parte (0 a 1). Obedece según lo que sabe, su cariño, su ánimo y su carácter.
// practicar la mejora; premiarla con una caricia (E) justo después de que obedece la mejora mucho más.
const CMDS = [['ven', 'Ven'], ['sentado', 'Sentado'], ['quieto', 'Quieto'], ['echate', 'Échate'], ['busca', 'Busca'], ['habla', 'Habla'], ['pata', 'La pata'], ['gira', 'Gira'], ['libre', 'Libre']];
const CMD_LABEL = Object.fromEntries(CMDS);
const SKILL0 = {                                   // lo que ya sabe cada especie al domesticarla (el gato, bastante menos)
  dog: { ven: 0.5, sentado: 0.45, quieto: 0.2, echate: 0.25, busca: 0.5, habla: 0.3, pata: 0.05, gira: 0.05 },
  cat: { ven: 0.3, sentado: 0.25, quieto: 0.1, echate: 0.2, busca: 0.15, habla: 0.35, pata: 0.02, gira: 0.02 },
  fox: { ven: 0.25, sentado: 0.2, quieto: 0.05, echate: 0.15, busca: 0.45, habla: 0.3, pata: 0.03, gira: 0.08 },
  bird: { ven: 0.4, sentado: 0.35, quieto: 0.2, echate: 0.2, busca: 0.3, habla: 0.6, pata: 0.1, gira: 0.15 },
};
const PET_NAMES = { dog: ['Luna', 'Kira', 'Alba', 'Nilo', 'Bruma', 'Aki', 'Ceniza', 'Lumo'], fox: ['Ámbar', 'Rufo', 'Canelo', 'Kitsu', 'Brasa', 'Zaro', 'Otoño', 'Lumi'], bird: ['Celeste', 'Pío', 'Brisa', 'Iris', 'Lumen', 'Nube', 'Aura', 'Zafiro'], cat: ['Michi', 'Nala', 'Simón', 'Mía', 'Pelusa', 'Tom', 'Kiwi', 'Salem'] };
const CMD_HOLD_OK = { paw: 1, spin: 1, speak: 1, watch: 1 };   // lo que puede hacer sin dejar de estar sentado o esperando
const CMD_GEST = { ven: 'beckon', sentado: 'down', echate: 'lie', quieto: 'palm', busca: 'point', habla: 'talk', gira: 'circle', libre: 'open' };
const CMD = { target: 'both', word: '', lines: [], sayT: 0, charge: -1, shown: '', barOn: null, open: false, chW: -1 };
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function petN(P) { return P.petName || ('El ' + P.noun); }
function petA(P) { return P.petName ? 'a ' + P.petName : 'al ' + P.noun; }
function petSkill(P, c) { return P.skills && c in P.skills ? P.skills[c] : 1; }
// etiqueta con el nombre sobre la cabeza
function petTagDraw(P) {
  const c = P.tagCv, x = c && c.getContext && c.getContext('2d'); if (!x) return;
  x.clearRect(0, 0, 256, 64);
  if (P.petName) {
    x.font = '700 34px "Saira Condensed", "Arial Narrow", sans-serif';
    const w = Math.min(248, (+x.measureText(P.petName).width || 60) + 30), l = 128 - w / 2, t = 10, h = 46, r = 14;
    x.fillStyle = 'rgba(22,20,34,.66)'; x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); x.fill();
    x.fillStyle = P.dog ? '#ffb35c' : '#9ad8e8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(P.petName, 128, 34);
  }
  if (P.tagTex) P.tagTex.needsUpdate = true;
}
function setPetName(P, v) {
  v = String(v || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  if (!v || !P.tamed) return false;
  P.petName = v; petTagDraw(P); P.tagT = 4; savePets();
  flash('Ahora se llama ' + v, '#ff8fb5'); emote(P, 'n', 1.2); petVoice(P, P.dog ? 'yip' : 'chirp', 0.7);
  return true;
}
function petNameIdea(P) {
  const taken = PETS.map(o => o.petName), L = PET_NAMES[P.kind].filter(n => !taken.includes(n));
  return L[Math.floor(Math.random() * L.length)] || PET_NAMES[P.kind][0];
}
// aprende: cada intento suma un poco (más si salió bien); al pasar el 70 % la orden queda aprendida
function petLearn(P, cmd, k) {
  if (!P.skills || !(cmd in P.skills)) return;
  const s0 = P.skills[cmd], s = Math.min(1, s0 + k * (1 - s0)); P.skills[cmd] = s; P.dirty = true;
  if (s0 < 0.7 && s >= 0.7 && !P.learned[cmd]) {
    P.learned[cmd] = 1; flash('¡' + petN(P) + ' aprendió «' + CMD_LABEL[cmd] + '»!', '#ffd98a'); addXP(20); emote(P, 'n', 1.5);
    heart(new V3(P.pos.x, P.pos.y + P.legLen + 0.35, P.pos.z), 4); petBond(P, 10); savePets();
  }
}
function petReward(P) {                          // caricia justo después de obedecer: «¡muy bien!»
  if (P.rewardT <= 0 || !P.rewardCmd) return false;
  petLearn(P, P.rewardCmd, 0.07); P.rewardT = 0; addXP(3); petBond(P, 2);
  sayAdd(P, '¡muy bien!', true, '¡Muy bien, ' + (P.petName || P.noun) + '!');
  return true;
}
function petObeys(P, cmd) {
  const M = P.mood, s = petSkill(P, cmd);
  if (s < 0.12 && Math.random() < 0.8) return 'confused';
  let p = (0.12 + 0.8 * s) * (0.55 + 0.45 * M.affection);
  p *= 1 - 0.6 * M.fear;
  if (M.energy < 0.2 && (cmd === 'busca' || cmd === 'gira' || cmd === 'ven' || cmd === 'habla')) p *= 0.6;   // cansado
  if (M.excite > 0.6 && (cmd === 'quieto' || cmd === 'sentado' || cmd === 'echate')) p *= 0.75;           // muy entusiasmado para quedarse quieto
  if (P.act && P.act.kind === 'sniff') p *= 0.75;                                                          // distraído olfateando
  if (cmd === 'busca') p *= 0.7 + 0.5 * P.pers.play;
  if (!P.dog) p *= 0.65 + 0.35 * M.affection;                                                              // el gato obedece cuando quiere
  return Math.random() < Math.min(0.97, p + 0.1) ? 'ok' : 'no';
}
// línea de órdenes en pantalla: «Toby, sentado» y lo que hizo cada una
function sayAdd(P, txt, ok, whole) {
  if (CMD.sayT <= 0) { CMD.word = ''; CMD.lines = []; }
  CMD.lines = CMD.lines.filter(l => l.k !== P.kind); CMD.lines.push({ k: P.kind, t: whole || (petN(P) + ' ' + txt), ok: !!ok });
  CMD.sayT = Math.max(CMD.sayT, 2.8); CMD.shown = '';
}
function petCommand(cmd) {
  if (!PETS.some(p => p.tamed)) { flash('Primero gánate su confianza', '#ff8fb5'); return; }
  if (!PETS.some(p => p.tamed && p.inWorld)) { flash('Están en el todo · invócalas con I', '#b388eb'); return; }
  const all = PETS.filter(P => P.tamed && (CMD.target === 'both' || P.kind === CMD.target)), list = all.filter(P => P.inWorld), monkFree = !['climb', 'slide', 'roll', 'wallrun', 'wallclimb', 'wallslide', 'dodge'].includes(pl.state);
  if (monkFree && CMD_GEST[cmd] && !(cmd === 'busca' && BALL.st === 'hand')) AN.gest = { kind: CMD_GEST[cmd], t: 0, dur: cmd === 'gira' ? 1.2 : cmd === 'ven' ? 1.1 : 0.9 };
  CMD.word = (list.length === 1 && list[0].petName ? list[0].petName + ', ' : '') + CMD_LABEL[cmd].toLowerCase(); CMD.lines = []; CMD.sayT = 3; CMD.shown = '';
  if (cmd === 'busca' && BALL.st === 'hand') { throwBall(0.6); return; }   // «busca» con la pelota en la mano: la lanza
  // si estás quieto, te giras hacia a quien le hablas
  const near = list.filter(P => Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z) < 15);
  if (near.length && Math.hypot(pl.vel.x, pl.vel.z) < 0.6 && pl.ground && !(AN.petT > 0)) {
    let x = 0, z = 0; for (const P of near) { x += P.pos.x; z += P.pos.z; }
    x = x / near.length - pl.pos.x; z = z / near.length - pl.pos.z; if (Math.hypot(x, z) > 0.4) AN.faceTo = Math.atan2(x, z);
  }
  for (const P of list) {
    const d = Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z);
    if (d > 28) { sayAdd(P, 'está muy lejos para oírte', false); continue; }
    P.cmdQ = { cmd, t: 0.2 + Math.random() * 0.35 + (P.dog ? 0 : 0.2) + d * 0.015 };   // un instante para reaccionar (el gato se toma su tiempo)
  }
}
function cycleTarget() {
  const o = ['both', ...PETS.filter(p => p.tamed && p.inWorld).map(p => p.kind)], i = o.indexOf(CMD.target); CMD.target = o[(i + 1) % o.length];
  const P = PETS.find(p => p.kind === CMD.target); if (P) P.tagT = 2.5; else for (const p of PETS) p.tagT = 2.5;
  CMD.barOn = null;                                 // vuelve a dibujar la barra
}
function targetLabel() {
  if (CMD.target === 'both') return PETS.filter(p => p.tamed && p.inWorld).length === 2 ? 'Ambos' : 'Todos';
  const P = PETS.find(p => p.kind === CMD.target); return P ? (P.petName || (P.noun[0].toUpperCase() + P.noun.slice(1))) : '—';
}
// lo que hace una mascota cuando le llega la orden; devuelve [texto, obedeció]
function petDoCommand(P, cmd) {
  const dist = Math.hypot(pl.pos.x - P.pos.x, pl.pos.z - P.pos.z);
  P.tagT = 4;
  if (!P.tamed) { if (P.trust > 0.3) { P.tiltT = 1.4; emote(P, '?', 1.2); } return ['todavía no confía en ti', false]; }
  if (P.sleep) { if (cmd === 'ven' || cmd === 'libre' || Math.random() < 0.35) petWake(P, false); else { P.tiltT = 0.6; return ['está dormido', false]; } }
  if (P.mood.fear > 0.35) return ['está asustado', false];
  if (!cmdOK(P, cmd)) { P.tiltT = 1.5; emote(P, '?', 1.3); return ['todavía es muy ' + (petPhase(P) ? 'joven' : 'pequeño') + ' para «' + CMD_LABEL[cmd] + '» (Nv ' + CMD_LV[P.kind][cmd] + ')', false]; }
  if (cmd === 'libre') {
    const had = !!(P.hold || P.stay); P.hold = null; P.stay = null;
    if (P.act && (P.act.kind === 'come' || P.act.kind === 'paw')) petEndAct(P);
    P.mood.excite = Math.min(1, P.mood.excite + 0.3); emote(P, 'n', 0.9);
    if (P.dog) { petVoice(P, 'yip', 0.7); if (had && !P.act && Math.random() < 0.6) P.play = { kind: 'hop', t: 0, dur: 1.0, a0: 0, dir: 1 }; } else if (Math.random() < 0.5) petVoice(P, 'chirp', 0.5);
    return [had ? 'queda libre' : 'ya andaba libre', true];
  }
  if (cmd === 'busca' && BALL.st !== 'free') return [BALL.st === 'mouth' ? (BALL.owner === P ? 'ya la tiene' : 've que el otro la tiene') : 'no ve ninguna pelota', false];
  const r = petObeys(P, cmd);
  if (r === 'confused') {
    P.tiltT = 1.5; emote(P, '?', 1.3); petLearn(P, cmd, 0.015);
    if (Math.random() < 0.45) petVoice(P, P.dog ? 'whine' : 'meow', 0.45, 0.2);
    return ['no entiende «' + CMD_LABEL[cmd] + '» todavía', false];
  }
  if (r === 'no') {
    P.lookAway = 1.5; P.lookSide = Math.random() < 0.5 ? -1 : 1; petLearn(P, cmd, 0.008);
    if (!P.dog && Math.random() < 0.4) petVoice(P, 'huff', 0.4);
    return [P.dog ? (P.mood.excite > 0.6 ? 'está muy entusiasmado para hacerte caso' : 'se hace el distraído') : (P.mood.affection < 0.55 ? 'te ignora' : 'lo piensa… y no'), false];
  }
  petLearn(P, cmd, 0.03); P.rewardT = 4; P.rewardCmd = cmd; petBond(P, 1);
  const H = () => { if (P.act && !CMD_HOLD_OK[P.act.kind]) petEndAct(P); P.play = null; P.path = null; };
  switch (cmd) {
    case 'ven':
      P.hold = null; P.stay = null; P.play = null;
      if (dist < 1.3) { if (P.act) petEndAct(P); P.hold = 'sit'; P.holdT = 3; return ['ya está a tu lado', true]; }
      petAct(P, 'come', 20); if (P.dog) petVoice(P, 'yip', 0.6, 0.1);
      return [dist > 8 ? 'viene corriendo' : 'viene', true];
    case 'sentado': H(); P.hold = 'sit'; P.holdD = dist; P.holdT = 6 + 10 * petSkill(P, 'sentado'); return ['se sienta', true];
    case 'echate': H(); P.hold = 'down'; P.holdD = dist; P.holdT = 8 + 14 * petSkill(P, 'echate'); return ['se echa', true];
    case 'quieto':
      H(); if (!P.hold) P.hold = 'sit';
      P.stay = { x: P.pos.x, y: P.pos.y, z: P.pos.z, t: 0, max: 15 + 60 * petSkill(P, 'quieto'), away: false, ball: false };
      return ['se queda esperando', true];
    case 'busca': petStartFetch(P, true); return ['va por la pelota', true];
    case 'habla': petAct(P, 'speak', 2.6, { n: 1 + (Math.random() < 0.5 ? 1 : 0) + (P.pers.vocal > 0.6 ? 1 : 0) }); return [{ dog: 'ladra', cat: 'maúlla', fox: 'chilla', bird: 'canta' }[P.kind] || 'habla', true];
    case 'pata':
      if (dist > 1.6) { P.hold = null; P.stay = null; petAct(P, 'come', 20, { then: 'paw' }); return [P.flier ? 'vuela hacia tu mano' : 'se acerca a darte la pata', true]; }
      P.stay = null; P.hold = P.flier ? null : 'sit'; petAct(P, 'paw', P.flier ? 3.2 : 2.8); return [P.flier ? 'se posa en tu mano' : 'te da la pata', true];
    case 'gira': petAct(P, 'spin', 1.3); return ['da una vuelta', true];
  }
  return ['', false];
}
// ir a un punto: directo si está cerca y a la vista; si no, por el camino de la navegación
const PGO = { tx: null, tz: null, want: 0, d: 0 };
function petGo(P, A, x, z, y, sp, near, dt) {
  const d = Math.hypot(x - P.pos.x, z - P.pos.z), o = PGO; o.d = d; o.tx = null; o.tz = null; o.want = 0;
  if (d < near && Math.abs(y - P.pos.y) < 0.35 && NAV.lineOK(P.pos.x, P.pos.z, x, z, P.pos.y)) { o.tx = x; o.tz = z; o.want = sp; P.path = null; P.goalSet = false; A.stuck = 0; return o; }
  const k = NAV.near(x, z, y, 2); petPlanTo(P, k >= 0 ? NAV.cx(k) : x, k >= 0 ? NAV.cz(k) : z, k >= 0 ? NAV.h[k] : y);
  const t = petSteer(P);
  if (t) { o.tx = t.x; o.tz = t.z; o.want = sp; } else if (!P.wantPath && !P.leap && P.navT <= 0) P.wantPath = true;
  if (P.partial && !P.wantPath && (!P.path || petRemaining(P) < 0.6)) A.stuck = (A.stuck || 0) + dt; else A.stuck = 0;   // no hay forma de llegar
  return o;
}
/* pelota de tenis: rebota en el suelo y en las cajas, rueda y se frena. Se lanza con T (mantén para más fuerza) */
const BALL = (() => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshStandardMaterial({ color: 0xcfe23c, roughness: 0.75 }));
  mesh.castShadow = true; scene.add(mesh);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.005, 4, 22), new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.7 })); seam.rotation.x = 0.6; mesh.add(seam);
  return { mesh, st: 'hand', pos: new V3(0, 1, 0), vel: new V3(), owner: null, r: 0.055, rest: false, ground: false, restT: 0, sinceT: 0, lostT: 0, pend: null, hand: '', ax: new V3() };
})();
function ballReal() { return BALL.mesh.isObject3D === true; }
function ballAttach(parent, x, y, z, s) { if (ballReal() && parent && parent.isObject3D === true) { parent.add(BALL.mesh); BALL.mesh.position.set(x, y, z); BALL.mesh.rotation.set(0, 0, 0); BALL.mesh.scale.setScalar(s || 1); } }
function ballToHand() {
  const B = BALL; B.st = 'hand'; B.owner = null; B.vel.set(0, 0, 0); B.pend = null; B.rest = false; B.lostT = 0; B.hand = '';
  for (const P of PETS) if (P.act && P.act.kind === 'fetch') petEndAct(P);
}
function ballFree() {                             // la suelta donde está
  const B = BALL;
  if (ballReal()) { const m = B.mesh; m.updateWorldMatrix(true, false); scene.attach(m); B.pos.copy(m.position); m.scale.setScalar(1); }
  B.st = 'free'; B.owner = null; B.restT = 0; B.sinceT = 0; B.rest = false; B.ground = false; B.hand = '';
}
function ballAim(P) {                             // dónde va a caer (para correr hacia allá y no detrás de la pelota)
  const B = BALL, p = B.pos, v = B.vel;
  if (B.rest || (B.ground && Math.hypot(v.x, v.z) < 1.2)) return p;
  const c = p.y - (P.pos.y + B.r); let t = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 28 * Math.max(0, c)))) / 14; t = Math.min(t, 2.5) + 0.2;
  return { x: clamp(p.x + v.x * t, -80, 80), y: P.pos.y, z: clamp(p.z + v.z * t, -80, 80) };
}
function throwBall(pw) {
  const B = BALL; if (B.st !== 'hand' || B.pend) return false;
  if (['climb', 'wallrun', 'wallclimb', 'wallslide', 'slide', 'roll', 'dodge'].includes(pl.state)) return false;
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);           // hacia donde mira la cámara
  if (Math.hypot(pl.vel.x, pl.vel.z) < 0.6 && pl.ground) { pl.face = Math.atan2(fx, fz); AN.faceTo = null; }
  B.pend = { t: 0.17, pw: clamp(pw, 0.1, 1), fx, fz }; AN.gest = { kind: 'throw', t: 0, dur: 0.62 };
  return true;
}
function releaseBall(T) {
  const B = BALL; ballFree();
  if (!ballReal()) B.pos.set(pl.pos.x + T.fx * 0.35, pl.pos.y + 1.55, pl.pos.z + T.fz * 0.35);
  const sp = lerp(5, 14, T.pw), a = lerp(0.62, 0.5, T.pw);
  B.vel.set(T.fx * sp * Math.cos(a) + pl.vel.x * 0.6, sp * Math.sin(a) + Math.max(0, pl.vel.y) * 0.5, T.fz * sp * Math.cos(a) + pl.vel.z * 0.6);
  sfx('slide', 0.12); petsSeeThrow();
}
function petStartFetch(P, ok) {
  P.stay = null; P.hold = null; P.play = null;
  petAct(P, 'fetch', 45, { ph: 'wait', wait: (P.dog ? (abil(P, 'vuelo') ? 0.04 : 0.12) : 0.35) + Math.random() * (0.25 - 0.18 * petAgi(P)), ok, bats: 0, stuck: 0 });
  P.mood.excite = Math.min(1, P.mood.excite + (P.dog ? 0.45 : 0.25));
  if (P.dog && Math.random() < 0.6) petVoice(P, 'yip', 0.7, 0.1);
}
function petsSeeThrow() {                         // cada una decide si sale corriendo (o si se aguanta, si le dijiste «quieto»)
  for (const P of PETS) {
    if (!P.tamed || !P.inWorld || P.sleep || P.mood.fear > 0.35 || P.climbing || P.ether) continue;
    if (Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z) > 22) continue;
    if (!cmdOK(P, 'busca')) { P.lookAtBall = 2.5; continue; }        // todavía no juega a la pelota: solo la mira
    const tg = CMD.target === 'both' || CMD.target === P.kind;
    if (P.stay) {
      if (petObeys(P, 'quieto') === 'ok') { P.stay.ball = true; P.lookAtBall = 3; P.tagT = 3; continue; }   // se muere de ganas, pero espera
      P.stay = null; P.hold = null; sayAdd(P, 'no aguantó y salió tras la pelota', false);
    } else if (P.hold) {                          // sentado o echado: casi siempre se queda, pero la sigue con la mirada
      if (petObeys(P, P.hold === 'down' ? 'echate' : 'sentado') === 'ok' || !tg) { P.lookAtBall = 3; P.holdT = Math.max(P.holdT, 3); continue; }
      P.hold = null;
    }
    const r = tg ? petObeys(P, 'busca') : 'no';
    const go = r === 'ok' || (r === 'no' && Math.random() < (P.dog ? 0.5 : 0.15 + 0.3 * P.pers.play) * (tg ? 1 : 0.5));   // el lobo a veces sale igual
    if (go) petStartFetch(P, r === 'ok');
    else { P.lookAtBall = 2.5; if (r === 'confused') { P.tiltT = 1.4; emote(P, '?', 1.2); } }
  }
}
function petGrabBall(P, swaps) {
  const B = BALL; B.st = 'mouth'; B.owner = P; B.vel.set(0, 0, 0); B.rest = false; B.lostT = 0;
  if (P.flier) ballAttach(P.feet, 0, 0, 0, 1 / P.growth);
  else ballAttach(P.head, 0, P.hm3d ? P.hm3d.mouth[1] - 0.02 : P.dog ? -0.042 : -0.03, P.hm3d ? P.hm3d.nose[2] : P.dog ? 0.112 : P.kind === 'fox' ? 0.075 : 0.058, 1 / (P.growth * (P.head.scale.x || 1)));
  P.mood.excite = 1; const A = P.act;
  if (A && A.kind === 'fetch' && !P.flier) {
    const Q = PETS.find(o => o !== P && o.inWorld && o.tamed && !o.flier && cmdOK(o, 'busca') && o.act && o.act.kind === 'fetch' && Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) < 9);
    if (Q && (swaps || 0) < 3 && Math.random() < (abil(P, 'ladron') || abil(Q, 'ladron') ? 0.9 : 0.25 + 0.4 * PET_SOCIAL.v)) {   // combo persecución: el otro la quiere robar
      A.ph = 'keep'; A.t2 = -1.5; A.stuck = 0; A.a0 = Math.atan2(P.pos.z - pl.pos.z, P.pos.x - pl.pos.x); A.dir = Math.random() < 0.5 ? -1 : 1;
      petAct(Q, 'chasePet', 10, { other: P, swaps: swaps || 0 }); emote(P, 'n', 1); if (!swaps) { flash('Combo · Persecución', '#ffd98a'); petBond(P, 1); petBond(Q, 1); }
      return;
    }
    const keep = P.dog && Math.random() < 0.5 * (1 - petSkill(P, 'busca')) * (0.5 + P.pers.play);   // a veces juega a que no se la quites
    A.ph = keep ? 'keep' : 'ret'; A.t2 = 0; A.stuck = 0; A.a0 = Math.atan2(P.pos.z - pl.pos.z, P.pos.x - pl.pos.x); A.dir = Math.random() < 0.5 ? -1 : 1;
    if (keep) { emote(P, 'n', 1); petVoice(P, 'grr', 0.5); }
  }
}
function petBat(P) {                              // el gato cae sobre la pelota y le da un zarpazo (o se la lleva)
  const A = P.act, B = BALL; if (!A || A.kind !== 'fetch' || B.st !== 'free') return;
  if (Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z) > 0.55) { A.ph = 'chase'; return; }   // falló
  A.bats++;
  if (A.bats >= 2 && Math.random() < 0.2 + 0.8 * petSkill(P, 'busca')) { petGrabBall(P); return; }
  if (A.bats >= 3 && Math.random() < 0.4) { petEndAct(P); P.lookAway = 2; P.lookSide = 1; P.strT = 1.8; if (A.ok) sayAdd(P, 'se aburrió de la pelota', false); return; }
  const a = P.face + (Math.random() - 0.5) * 1.8, s = 1.4 + Math.random() * 2.2;
  B.vel.set(Math.sin(a) * s, 0.9 + Math.random() * 1.2, Math.cos(a) * s); B.rest = false; B.restT = 0; B.ground = false;
  P.batT = 0.4; A.ph = 'stalk'; A.t2 = 0; A.wig = 0;
  if (Math.random() < 0.35) petVoice(P, 'chirp', 0.45);
}
function ballStep(dt) {
  const B = BALL, p = B.pos, v = B.vel, r = B.r;
  if (B.pend && (B.pend.t -= dt) <= 0) { const T = B.pend; B.pend = null; releaseBall(T); }
  if (B.st === 'hand') {
    const side = AN.staffInHand ? 'L' : 'R';                    // en la mano libre
    if (B.hand !== side && typeof armR !== 'undefined') { ballAttach((side === 'L' ? armL : armR).wr, 0, -0.078, 0.034); B.hand = side; }
    p.set(pl.pos.x, pl.pos.y + 1.0, pl.pos.z);
    return;
  }
  if (B.st === 'mouth') {
    const O = B.owner; if (!O) { ballToHand(); return; }
    p.set(O.pos.x + Math.sin(O.face) * (O.dog ? 0.3 : 0.2), O.pos.y + O.legLen + 0.05, O.pos.z + Math.cos(O.face) * (O.dog ? 0.3 : 0.2));
    if (!O.act || O.act.kind !== 'fetch') { const q = p.clone(); ballFree(); if (!ballReal()) p.copy(q); v.set(Math.sin(O.face) * 0.4, 0.4, Math.cos(O.face) * 0.4); }   // dejó el juego (una orden, un susto): la suelta
    return;
  }
  // libre: gravedad, rebotes y roce
  B.sinceT += dt;
  if (!B.rest) {
    const sp = Math.hypot(v.x, v.y, v.z), n = Math.min(6, Math.max(1, Math.ceil(sp * dt / 0.04))), h = dt / n;
    B.ground = false;
    for (let i = 0; i < n; i++) {
      v.y -= 14 * h; p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
      if (p.y < r) { p.y = r; if (v.y < 0) { v.y = -v.y * 0.52; if (v.y < 0.7) v.y = 0; v.x *= 0.62; v.z *= 0.62; } B.ground = true; }
      for (const b of boxes) {
        if (!b.id || p.x < b.min.x - r || p.x > b.max.x + r || p.y < b.min.y - r || p.y > b.max.y + r || p.z < b.min.z - r || p.z > b.max.z + r) continue;
        const qx = Math.max(b.min.x, Math.min(p.x, b.max.x)), qy = Math.max(b.min.y, Math.min(p.y, b.max.y)), qz = Math.max(b.min.z, Math.min(p.z, b.max.z));
        let nx = p.x - qx, ny = p.y - qy, nz = p.z - qz, d = Math.hypot(nx, ny, nz), push;
        if (d >= r) continue;
        if (d > 1e-6) { nx /= d; ny /= d; nz /= d; push = r - d; }
        else {                                              // el centro quedó adentro: sale por la cara más cercana
          const o = [p.x - b.min.x, b.max.x - p.x, p.y - b.min.y, b.max.y - p.y, p.z - b.min.z, b.max.z - p.z]; let m = 0;
          for (let j = 1; j < 6; j++) if (o[j] < o[m]) m = j;
          nx = m === 0 ? -1 : m === 1 ? 1 : 0; ny = m === 2 ? -1 : m === 3 ? 1 : 0; nz = m === 4 ? -1 : m === 5 ? 1 : 0; push = o[m] + r;
        }
        p.x += nx * push; p.y += ny * push; p.z += nz * push;
        const vn = v.x * nx + v.y * ny + v.z * nz;
        if (vn < 0) {
          const e = ny > 0.7 ? 0.52 : 0.45; v.x -= nx * vn * (1 + e); v.y -= ny * vn * (1 + e); v.z -= nz * vn * (1 + e);
          if (ny > 0.7) { if (v.y < 0.7) v.y = 0; v.x *= 0.62; v.z *= 0.62; }
        }
        if (ny > 0.7) B.ground = true;
      }
      if (p.x < -80 || p.x > 80) { p.x = clamp(p.x, -80, 80); v.x *= -0.5; }
      if (p.z < -80 || p.z > 80) { p.z = clamp(p.z, -80, 80); v.z *= -0.5; }
    }
    if (B.ground) { const f = Math.exp(-dt * 4); v.x *= f; v.z *= f; }                 // rueda y se frena
    const hv = Math.hypot(v.x, v.z);
    if (B.ground && hv < 0.1 && Math.abs(v.y) < 0.01) { v.set(0, 0, 0); B.rest = true; }
    if (ballReal()) { B.mesh.position.copy(p); if (B.ground && hv > 0.02) { B.ax.set(v.z / hv, 0, -v.x / hv); B.mesh.rotateOnWorldAxis(B.ax, hv * dt / r); } }
    if (!isFinite(p.x + p.y + p.z) || p.y < -5) { ballToHand(); flash('La pelota vuelve a tu mano'); return; }
  }
  const busy = PETS.some(P => P.act && P.act.kind === 'fetch');
  B.restT = B.rest && !busy ? B.restT + dt : 0;
  if (B.lostT > 0 && (B.lostT -= dt) <= 0 && !busy) { ballToHand(); flash('La pelota vuelve a tu mano'); return; }
  if (B.restT > 25 || Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) > 70) { ballToHand(); flash('La pelota vuelve a tu mano'); return; }
  // la recoges al pasar cerca
  if (B.sinceT > 0.7 && Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 0.95 && p.y > pl.pos.y - 0.4 && p.y < pl.pos.y + 1.9 && Math.hypot(v.x, v.y, v.z) < 6) { ballToHand(); sfx('step', 0.3); }
}
// mando: cruceta = ven / sentado / quieto / lanzar (mantener); LB cambia a quién; RB = libre
const PADC = { prev: [] };
function padCommands(gp) {
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), pr = PADC.prev, now = [];
  for (const i of [4, 5, 6, 7, 8, 12, 13, 14, 15]) now[i] = b(i);
  // (Select ya no invoca: el lobo está siempre contigo)                          // botón Vista/Select: invocar o llamar
  if (now[6] && !pr[6]) usePower('olfato');                   // gatillos: olfato (LT) y visión (RT)
  if (now[7] && !pr[7]) usePower('vision');
  if (now[12] && !pr[12]) petCommand('ven');
  if (now[13] && !pr[13]) petCommand('sentado');
  if (now[14] && !pr[14]) petCommand('quieto');
  if (now[4] && !pr[4]) cycleTarget();
  if (now[5] && !pr[5]) petCommand('libre');
  if (now[15] && !pr[15]) chargeStart();
  if (!now[15] && pr[15]) chargeEnd();
  PADC.prev = now;
}
function chargeStart() { if (BALL.st === 'hand' && !BALL.pend) CMD.charge = 0; else if (BALL.st === 'free') petCommand('busca'); }
function chargeEnd() { if (CMD.charge >= 0) { const c = CMD.charge; CMD.charge = -1; throwBall(Math.max(0.12, Math.min(1, c))); } }
// barra de órdenes, línea de lo que dijiste y medidor de fuerza
function cmdUI(dt) {
  if (CMD.charge >= 0) CMD.charge = Math.min(1.2, CMD.charge + dt / 0.8);
  const ch = CMD.charge >= 0 ? Math.min(1, CMD.charge) : -1;
  if (Math.abs(ch - CMD.chW) > 0.01) { const el = $('#charge'); if (el) { el.hidden = ch < 0; const i = el.querySelector('i'); if (i) i.style.width = Math.round(Math.max(0, ch) * 100) + '%'; } CMD.chW = ch; }
  const tamed = PETS.some(p => p.tamed), pw = Object.keys(POWER).map(k => { const P = PETS.find(p => p.kind === POWER[k].pet); if (!P || !P.tamed || !P.inWorld || !abil(P, POWER[k].ab)) return null; const c = POWER[k].cost(P); return [k, c, SPIRIT.v >= c]; }).filter(Boolean);
  const tg = PETS.filter(p => p.tamed && (CMD.target === 'both' || p.kind === CMD.target)), cmds = CMDS.filter(([k]) => tg.some(p => cmdOK(p, k)));
  const sel = summonSel(), sOut = sel.filter(p => !p.inWorld).length, call = sel.length ? (sOut ? 'i' + sOut : 'v' + sel.length) : '';
  const anyIn = PETS.some(p => p.tamed && p.inWorld);
  const W0 = wolfPet(), wolfChips = W0 && W0.tamed && W0.inWorld ? (abil(W0, 'aullido') ? '<button class="chip pw" type="button" data-cmd="_howl"><kbd>L</kbd>Aullar</button>' : '') + (abil(W0, 'hombros') && petPhase(W0) === 0 ? '<button class="chip pw" type="button" data-cmd="_carry"><kbd>P</kbd>' + (W0.carried ? 'Bajarlo' : 'En hombros') + '</button>' : '') : '';
  const want = wolfChips + '|' + tamed + '|' + anyIn + '|' + CMD.target + '|' + COMBOS.filter(comboReady).map(C => C.id + comboCost(C)).join() + '|' + PETS.map(p => p.petName).join(',') + '|' + pw.map(x => x.join(':')).join(',') + '|' + cmds.length + '|' + call;
  if (CMD.barOn !== want) {
    CMD.barOn = want; const bar = $('#cmdBar');
    if (bar) {
      bar.classList.toggle('on', tamed);
      bar.innerHTML = (!anyIn ? '' : cmds.map(([k, l]) => '<button class="chip" type="button" data-cmd="' + k + '"><kbd>' + (k === 'libre' ? '0' : CMDS.findIndex(c => c[0] === k) + 1) + '</kbd>' + l + '</button>').join('')
        + '<button class="chip tgt" type="button" data-cmd="_t"><kbd>Tab</kbd>Para: ' + escH(targetLabel()) + '</button>')
        + pw.map(([k, c, ok]) => '<button class="chip pw' + (ok ? '' : ' low') + '" type="button" data-cmd="_' + k + '" title="' + (ok ? '' : 'Falta energía del todo') + '"><kbd>' + POWER[k].key + '</kbd>' + POWER[k].label + ' · ' + c + '</button>').join('')
        + wolfChips + COMBOS.filter(comboReady).map(C => '<button class="chip pw combo" type="button" data-cmd="_combo_' + C.id + '" title="' + escH(C.d) + '"><kbd>K</kbd>' + C.n + ' · ' + comboCost(C) + '</button>').join('')
        + (call ? '<button class="chip pw sum" type="button" data-cmd="_summon"><kbd>I</kbd>' + (sOut ? '✦ Invocar ' + sOut + ' · ' + sOut * SUMMON.cost : '✦ Al todo (' + sel.length + ')') + '</button>' : '');
    }
    const bs = $('#bSum'); if (bs) { bs.hidden = !sel.length; bs.textContent = sOut ? 'Invocar' : 'Al todo'; bs.classList.toggle('back', !sOut); }
    const bc = $('#bCmd'); if (bc) bc.hidden = !anyIn; const bt = $('#bThrow'); if (bt) bt.hidden = !anyIn;   // órdenes y pelota solo con una mascota invocada
  }
  if (CMD.sayT > 0) CMD.sayT -= dt;
  const s = CMD.sayT > 0 ? (CMD.word ? '<b>«' + escH(CMD.word) + '»</b>' : '') + CMD.lines.map(l => '<span class="' + (l.ok ? 'ok' : 'no') + '">' + escH(l.t) + '</span>').join('') : '';
  if (s !== CMD.shown) { CMD.shown = s; const el = $('#cmdSay'); if (el) { el.innerHTML = s; el.hidden = !s; } }
}