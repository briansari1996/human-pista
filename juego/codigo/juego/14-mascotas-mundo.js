/* ---------- el mundo de las mascotas: lluvia, fuego, refugios, rutinas, combos y los poderes del zorro y del ave ---------- */
// WORLD_FX es la interfaz para otros módulos: pueden sumar fuegos ({x, y, z}) o fijar la lluvia (0 a 1) y las mascotas reaccionan
const WORLD_FX = { fires: [{ x: 6.5, y: 0.55, z: -15 }, { x: -6.5, y: 0.55, z: -15 }, { x: 3.2, y: 2.95, z: -21.8 }], rain: 0 };
const SHELTERS = [{ x: 22, z: 5, y: 0, r: 1.4, name: 'el refugio junto a la salida' }, { x: -24, z: 52, y: 0, r: 1.4, name: 'el refugio del muro' }, { x: 0, z: 28, y: 0, r: 0.9, name: 'el portal' }];
const HOME = { food: { x: 4.9, z: -5.2 }, water: { x: 6.1, z: -5.2 } };      // rincón de las mascotas: platos de comida y agua
const FAV = {                                                                  // lugar favorito para dormir de cada especie
  dog: { x: 4.4, y: 0, z: -7.3, name: 'su cojín, junto a los platos' },
  cat: { x: -6, y: 1.5, z: -7, name: 'arriba de la piedra, cerca de la salida', low: { x: 6.5, y: 0, z: -7.3, name: 'el cojín chico, junto a los platos' } },
  fox: { x: 36, y: 0, z: -24, name: 'su tronco hueco, en el rincón del fondo' },
  bird: { x: 9, y: 2.2, z: -10, name: 'su nido, arriba del muro bajo' },
};
const VEINS = [[-15, -15], [25, -15], [30, 25], [-30, 10], [-30, 70], [25, 75], [12, 40], [-15, 40], [35, 55], [-35, -25]].map(([x, z]) => ({ x, z, ready: 0 }));   // vetas de energía enterradas (las encuentra el zorro)
// --- adornos: platos, cojines, nido, tronco del zorro y brasas
(() => {
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o || {}));
  const add = (geo, m, x, y, z, rx, ry) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; if (ry) o.rotation.y = ry; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const bowl = new THREE.CylinderGeometry(0.2, 0.15, 0.09, 18, 1, true), base = new THREE.CircleGeometry(0.2, 18);
  add(bowl, M(0xc0392b, { side: THREE.DoubleSide }), HOME.food.x, 0.045, HOME.food.z); add(base, M(0x7a4a2a), HOME.food.x, 0.07, HOME.food.z, -Math.PI / 2);   // comida
  add(bowl, M(0x2a7fb8, { side: THREE.DoubleSide }), HOME.water.x, 0.045, HOME.water.z); add(base, M(0x6fc3e8, { roughness: 0.1, metalness: 0.2 }), HOME.water.x, 0.075, HOME.water.z, -Math.PI / 2);   // agua
  add(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 24), M(0x8e5bb5), FAV.dog.x, 0.05, FAV.dog.z);                 // cojín del lobo
  add(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 20), M(0x1fa39a), FAV.cat.low.x, 0.04, FAV.cat.low.z);         // cojín chico
  add(new THREE.CylinderGeometry(0.3, 0.32, 0.06, 20), M(0x1fa39a), FAV.cat.x, FAV.cat.y + 0.03, FAV.cat.z);     // manta arriba de la piedra
  const log = add(new THREE.CylinderGeometry(0.5, 0.55, 1.8, 16, 1, true), M(0x6b4a2f, { side: THREE.DoubleSide }), FAV.fox.x, 0.42, FAV.fox.z, 0, 0.6); log.rotation.z = Math.PI / 2;   // tronco hueco
  add(new THREE.TorusGeometry(0.22, 0.07, 8, 18), M(0x8a6a43), FAV.bird.x, FAV.bird.y + 0.05, FAV.bird.z, Math.PI / 2);   // nido
  for (const f of WORLD_FX.fires) { add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), M(0x3a2a24, { emissive: 0xff5a1a, emissiveIntensity: 0.6 }), f.x, f.y + 0.02, f.z); }
})();
// --- fuego: llamas que titilan y chispas que suben
const FLAMES = [];
for (const f of WORLD_FX.fires) for (let i = 0; i < 6; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: i % 2 ? 0xffb347 : 0xff6a1a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  s.renderOrder = 4; scene.add(s); FLAMES.push({ s, f, k: i, ph: Math.random() * 6.28 });
}
function fireStep(dt, now) {
  for (const F of FLAMES) {
    const f = F.f, far = Math.hypot(f.x - camera.position.x, f.z - camera.position.z) > 70; F.s.visible = !far; if (far) continue;
    const fl = 0.75 + 0.25 * Math.sin(now * (9 + F.k) + F.ph) * Math.sin(now * 5.3 + F.k), a = F.k / 6 * 6.283 + now * 0.7;
    F.s.position.set(f.x + Math.cos(a) * 0.08, f.y + 0.12 + 0.07 * F.k * fl * (1 - 0.5 * WORLD_FX.rain), f.z + Math.sin(a) * 0.08);
    F.s.scale.set(0.34 * fl * (1 - F.k * 0.07), 0.5 * fl * (1 - F.k * 0.06), 1); F.s.material.opacity = 0.75 * (1 - 0.35 * WORLD_FX.rain);
  }
  for (const f of WORLD_FX.fires) if (Math.random() < dt * 4 && Math.hypot(f.x - camera.position.x, f.z - camera.position.z) < 40) spark(f.x + (Math.random() - 0.5) * 0.3, f.y + 0.3, f.z + (Math.random() - 0.5) * 0.3, 0xffa040, (Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.6, (Math.random() - 0.5) * 0.3, 1.1, 0.035);
}
function fireNear(x, z, y) { let best = null, bd = 1e9; for (const f of WORLD_FX.fires) { if (Math.abs((f.y || 0) - (y || 0)) > 2.5) continue; const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } } return best ? { f: best, d: bd } : null; }
function fireCalm(P) { return P.tamed && ((P.dog ? petPhase(P) >= 1 : petLv(P) >= 5) || abil(P, 'equilibrio') || (P.dog && P.pers.bold > 0.7)); }   // de cría le teme al fuego; con nivel se echa a su lado
// --- lluvia: chaparrones de vez en cuando (o cuando otro módulo la pide)
const RAIN = { v: 0, want: 0, nextT: 240 + Math.random() * 150, durT: 0, warned: false, force: null, snd: null, lit: null };
const RAIN_N = isTouch ? 420 : 900;
const RAIN_GEO = new THREE.BufferGeometry(); RAIN_GEO.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
const RAIN_MESH = new THREE.LineSegments(RAIN_GEO, new THREE.LineBasicMaterial({ color: 0xc7d6ff, transparent: true, opacity: 0, depthWrite: false }));
RAIN_MESH.frustumCulled = false; RAIN_MESH.visible = false; RAIN_MESH.renderOrder = 7; scene.add(RAIN_MESH);
let rainInit = false;
function shelteredAt(x, y, z) { for (const b of boxes) if (b.id && b.min.y > y + 0.25 && b.min.y < y + 4.5 && x > b.min.x - 0.15 && x < b.max.x + 0.15 && z > b.min.z - 0.15 && z < b.max.z + 0.15) return true; return false; }
function rainStep(dt, now) {
  if (RAIN.force !== null) RAIN.want = RAIN.force ? 1 : 0;
  else if (RAIN.durT > 0) { RAIN.want = 1; if ((RAIN.durT -= dt) <= 0) { RAIN.nextT = 300 + Math.random() * 240; RAIN.warned = false; } }
  else {
    RAIN.want = 0;
    if ((RAIN.nextT -= dt) <= 12 && !RAIN.warned) {                       // el ave vigía la presiente
      RAIN.warned = true; const B = PETS.find(p => p.flier && p.inWorld && abil(p, 'vigia'));
      if (B) { flash((B.petName || 'Tu ave') + ' presiente lluvia', '#9ad8e8'); petAct(B, 'speak', 2.6, { n: 3 }); for (const P of PETS) if (P.inWorld && !P.flier) P.rainSoon = 12; }
    }
    if (RAIN.nextT <= 0) RAIN.durT = 45 + Math.random() * 45;
  }
  RAIN.v += (RAIN.want - RAIN.v) * Math.min(1, dt * 0.3); if (RAIN.v < 0.002) RAIN.v = 0;
  WORLD_FX.rain = Math.max(RAIN.v, WORLD_FX.extRain || 0);                    // extRain: lluvia pedida por otro módulo
  const v = WORLD_FX.rain, on = v > 0.01; RAIN_MESH.visible = on;
  const a = RAIN_GEO.attributes.position, A = a.array, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  if (on) {
    if (!rainInit) { rainInit = true; for (let i = 0; i < RAIN_N; i++) { const x = cx + (Math.random() - 0.5) * 36, y = cy + Math.random() * 22 - 6, z = cz + (Math.random() - 0.5) * 36; A.set([x, y, z, x + 0.06, y + 0.5, z + 0.02], i * 6); } }
    const fall = 19 * dt, wx = 1.2 * dt;
    for (let i = 0; i < RAIN_N; i++) {
      const o = i * 6; A[o + 1] -= fall; A[o + 4] -= fall; A[o] += wx; A[o + 3] += wx;
      if (A[o + 1] < cy - 8 || Math.abs(A[o] - cx) > 20 || Math.abs(A[o + 2] - cz) > 20) { const x = cx + (Math.random() - 0.5) * 36, y = cy + 10 + Math.random() * 6, z = cz + (Math.random() - 0.5) * 36; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = x + 0.06; A[o + 4] = y + 0.5; A[o + 5] = z + 0.02; }
    }
    a.needsUpdate = true; RAIN_MESH.material.opacity = 0.42 * Math.min(1, v * 1.4);
  }
  // luz más gris y cielo nublado mientras llueve
  if (typeof sun !== 'undefined' && sun && sun.isLight === true) {
    if (!RAIN.lit) { const H = scene.children.find(o => o.isHemisphereLight === true); RAIN.lit = { sun: sun.intensity, H, h: H ? H.intensity : 0, fog: scene.fog ? scene.fog.color.clone() : null, sky: typeof sky !== 'undefined' && sky.material && sky.material.uniforms ? ['top', 'mid', 'bot'].map(k => sky.material.uniforms[k].value.clone()) : null, grey: new THREE.Color(0x7d8494) }; }
    const L = RAIN.lit, k = v * 0.55;
    sun.intensity = L.sun * (1 - k); if (L.H) L.H.intensity = L.h * (1 - 0.35 * k);
    if (L.fog) scene.fog.color.copy(L.fog).lerp(L.grey, k);
    if (L.sky) ['top', 'mid', 'bot'].forEach((n, i) => sky.material.uniforms[n].value.copy(L.sky[i]).lerp(L.grey, k * (i === 0 ? 0.6 : 1)));
  }
  // sonido de lluvia (ruido filtrado)
  if (SFX.on && SFX.ctx && SFX.ctx.state === 'running' && (v > 0.01 || RAIN.snd)) {
    try {
      if (!RAIN.snd) {
        const c = SFX.ctx, b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.4; const g = c.createGain(); g.gain.value = 0;
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(); RAIN.snd = g;
      }
      RAIN.snd.gain.setTargetAtTime(0.09 * v, SFX.ctx.currentTime, 0.4);
    } catch (e) {}
  } else if (RAIN.snd && !SFX.on) { try { RAIN.snd.gain.value = 0; } catch (e) {} }
}
function shelterFor(P) {                         // el refugio más cercano y un lugar libre adentro
  let best = null, bd = 1e9;
  for (const s of SHELTERS) { const d = Math.hypot(s.x - P.pos.x, s.z - P.pos.z); if (d < bd && d < 45) { bd = d; best = s; } }
  if (!best) return null;
  const i = PETS.indexOf(P), a = i * 1.7 + 0.4, x = best.x + Math.cos(a) * best.r * 0.55, z = best.z + Math.sin(a) * best.r * 0.55;
  return { x, z, y: best.y, s: best };
}
function rainHates(P) {                           // ¿le molesta la lluvia ahora?
  if (P.kind === 'cat' || P.kind === 'fox') return true;
  if (P.flier) return true;
  return P.mood.energy < 0.35 || (P.wet > 0.6 && P.pers.play < 0.55);
}
// --- necesidades: comida y aseo; se mojan con la lluvia y se secan al fuego
function petNeeds(P, dt, sheltered) {
  const N = P.need;
  N.food = Math.max(0, N.food - dt / 480 * (1 + 0.6 * Math.min(1, P.speed / 5)));
  N.clean = Math.max(0, N.clean - dt / 900 - (P.wet > 0.2 ? dt / 300 : 0));
  const f = fireNear(P.pos.x, P.pos.z, P.pos.y);
  if (WORLD_FX.rain > 0.05 && !sheltered) P.wet = Math.min(1, P.wet + dt * 0.07 * WORLD_FX.rain);
  else P.wet = Math.max(0, P.wet - dt * (f && f.d < 2.6 ? 0.07 : 0.006));
  if (Math.abs(P.wet - (P.wetS || 0)) > 0.02) {                       // mojado se ve más oscuro
    P.wetS = P.wet;
    for (const m of P.mats) { if (!m.userData.c0) m.userData.c0 = m.color.clone(); m.color.copy(m.userData.c0).multiplyScalar(1 - 0.38 * P.wet); }
  }
  if (P.wet > 0.3 && Math.random() < dt * 3 * P.wet) spark(P.pos.x + (Math.random() - 0.5) * 0.3 * P.growth, P.pos.y + 0.15 * P.growth, P.pos.z + (Math.random() - 0.5) * 0.3 * P.growth, 0x9fc4ff, 0, -0.8, 0, 0.4, 0.025);   // gotitas
}
function petShakeDry(P) { P.wet = Math.max(0, P.wet - 0.3); sparkBurst(P.pos.x, P.pos.y + 0.2 * P.growth, P.pos.z, 0x9fc4ff, 10); }
// --- rutinas: comer, acicalarse, dormir en su lugar favorito
function favSpot(P) {
  const F = FAV[P.kind]; if (!F) return null;
  if (P.kind === 'cat' && petStats(P).jumpUp < F.y + 0.05) return F.low;                    // de gatito todavía no alcanza la piedra
  return F;
}
function eatSlot(P, w) { const B = w ? HOME.water : HOME.food, a = ['dog', 'cat', 'fox', 'bird'].indexOf(P.kind) * 1.6 + (w ? 0.8 : 0) - 1.6, r = P.flier ? 0.18 : 0.32 + 0.18 * P.growth; return { x: B.x + Math.sin(a) * r, z: B.z + Math.cos(a) * r, bx: B.x, bz: B.z }; }
function routineCheck(P, dist, monkIdle, sheltered) {             // decide si es momento de alguna rutina (solo si está tranquila)
  if (P.act || P.hold || P.stay || P.sleep || P.jump || P.ether || P.climbing || !P.tamed) return;
  if (P.routineCd > 0) return;
  const idleLong = (MEV.idleT || 0) > 4 || AN.medT >= 0, homeD = Math.hypot(HOME.food.x - P.pos.x, HOME.food.z - P.pos.z);
  if (P.need.food < 0.4 && idleLong && homeD < 45 && WORLD_FX.rain < 0.3 && !(AN.medT >= 0)) { petAct(P, 'eat', 40, { ph: 'go', t2: 0 }); P.routineCd = 8; return; }
  if (P.need.clean < 0.55 && monkIdle && dist < 8 && Math.random() < 0.25) { petAct(P, 'groom', 5 + Math.random() * 2, { t2: 0 }); P.routineCd = 10; return; }
  P.routineCd = 1.5;
}
function groomKind(P) { return P.flier ? 'preen' : P.dog ? 'scratch' : P.kind === 'fox' ? 'tail' : 'lick'; }
// --- combos entre mascotas
const COMBOS = [
  { id: 'rastro', a: 'dog', b: 'cat', need: [['dog', 'olfato'], ['cat', 'vision']], n: 'Rastro revelado', d: 'El lobo rastrea el orbe y el gato revela su senda al llegar', key: 'K' },
  { id: 'mirada', a: 'bird', b: 'cat', need: [['bird', 'vuelo'], ['cat', 'vision']], n: 'Mirada alta', d: 'El ave marca el orbe desde el cielo y el gato revela su senda', key: 'K' },
  { id: 'vetas', a: 'dog', b: 'fox', need: [['dog', 'olfato'], ['fox', 'excavar']], n: 'Cacería de vetas', d: 'El lobo huele la veta y el zorro la desentierra: 50 % más energía', key: 'K' },
];
const COMBOS_PASSIVE = [
  { n: 'Coro del todo', d: 'Si meditan dos a tu lado, la sintonía llega antes y cargan un 15 % más' },
  { n: 'Persecución', d: 'Dos que juegan a la pelota se la roban y se persiguen antes de traértela' },
  { n: 'Jinete', d: 'El ave se sube al lomo de otra mascota cuando descansan o caminan' },
];
function petOf(kind) { return PETS.find(p => p.kind === kind && p.tamed && p.inWorld); }
function comboReady(C) { const A = petOf(C.a), B = petOf(C.b); return !!A && !!B && C.need.every(([k, ab]) => abil(petOf(k), ab)); }
function comboCost(C) { const A = petOf(C.a), B = petOf(C.b); if (C.id === 'vetas') return POWER.olfato.cost(A); return Math.max(10, (C.a === 'dog' ? POWER.olfato.cost(A) : POWER.vuelo.cost(A)) + POWER.vision.cost(B) - 10); }
function useCombo(id) {
  const C = id ? COMBOS.find(c => c.id === id) : COMBOS.find(comboReady); if (!C) { flash('No hay combos disponibles con las mascotas que te acompañan', '#b388eb'); return; }
  if (!comboReady(C)) { flash(C.n + ': necesitas a las dos mascotas a tu lado y sus dones', '#b388eb'); return; }
  const A = petOf(C.a), B = petOf(C.b), cost = comboCost(C);
  if (SPIRIT.v < cost) { flash('Te falta energía del todo (' + cost + ')', '#b388eb'); SPIRIT.glowT = 0.8; return; }
  if (C.id !== 'vetas' && (run.done || !ROUTE[run.next])) { flash('Ya no quedan orbes', '#b388eb'); return; }
  for (const P of [A, B]) { if (P.sleep) petWake(P, false); P.hold = null; P.stay = null; P.play = null; P.tagT = 4; }
  if (C.id === 'vetas') {
    const V = veinFor(B, 45); if (!V) { flash('No huelen ninguna veta cerca', '#b388eb'); return; }
    spiritAdd(-cost); petAct(A, 'sniff', 14, { lookAt: null, vein: V }); petPlanTo(A, V.x, V.z, 0, true);
    petAct(B, 'dig', 30, { ph: 'go', v: V, t2: 0, combo: 1.5 }); V.ready = 1e9;
  } else {
    spiritAdd(-cost);
    if (C.id === 'rastro') petAct(A, 'track', 120, { ph: 'sniff', orb: run.next, t2: 0, dd: 0, side: 1, cost: 0 });
    else petAct(A, 'scout', 40, { ph: 'up', orb: run.next, t2: 0 });
    petAct(B, 'vision', 60, { ph: 'follow', t2: 0, cost: 0, lead: A, dur2: 1.5 });
  }
  flash('Combo · ' + C.n, '#ffd98a'); sayAdd(A, '', true, 'Combo · ' + C.n + ': ' + C.d); CMD.sayT = 4; chime(523, 0.08); chime(659, 0.07, 0.12); chime(784, 0.06, 0.24);
  petBond(A, 3); petBond(B, 3);
}
// --- poderes del zorro: hocico (excavar vetas) y regalos
function veinFor(P, R) { let best = null, bd = R; for (const V of VEINS) { if (V.ready > 0) continue; const d = Math.hypot(V.x - P.pos.x, V.z - P.pos.z); if (d < bd) { bd = d; best = V; } } return best; }
const ORBLETS = [];
for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xb388eb, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.visible = false; s.renderOrder = 5; scene.add(s); ORBLETS.push({ s, t: 1, a: new V3(), n: 0, col: 0 }); }
function orbletTo(x, y, z, n, col) { const O = ORBLETS.find(o => o.t >= 1) || ORBLETS[0]; O.t = 0; O.a.set(x, y, z); O.n = n; O.s.material.color.setHex(col || 0xb388eb); O.s.visible = true; }
function orbletStep(dt) {
  for (const O of ORBLETS) {
    if (O.t >= 1) continue; O.t += dt / 1.3; const u = Math.min(1, O.t), e = u * u * (3 - 2 * u), hx = pl.pos.x, hy = pl.pos.y + 1.1, hz = pl.pos.z;
    O.s.position.set(O.a.x + (hx - O.a.x) * e, O.a.y + (hy - O.a.y) * e + Math.sin(Math.PI * u) * 1.2, O.a.z + (hz - O.a.z) * e);
    O.s.scale.setScalar(0.22 + 0.08 * Math.sin(u * 12)); O.s.material.opacity = 0.9;
    if (Math.random() < dt * 20) spark(O.s.position.x, O.s.position.y, O.s.position.z, 0xb388eb, 0, 0.2, 0, 0.5, 0.04);
    if (O.t >= 1) { O.s.visible = false; spiritAdd(O.n); ringPulse(pl.pos.x, pl.pos.y, pl.pos.z, 0.3, 1.6, 0.7, 0xb388eb, 0.6); chime(880, 0.06); flash('+' + Math.round(O.n) + ' energía del todo', '#b388eb'); }
  }
  for (const V of VEINS) if (V.ready > 0) V.ready -= dt;
  const F = PETS.find(p => p.kind === 'fox' && p.inWorld && abil(p, 'vetas'));     // olfato de vetas: brillan en el suelo cerca del zorro
  if (F && Math.random() < dt * 6) for (const V of VEINS) if (V.ready <= 0 && Math.hypot(V.x - F.pos.x, V.z - F.pos.z) < 15 && Math.random() < 0.3) spark(V.x + (Math.random() - 0.5) * 0.6, 0.05, V.z + (Math.random() - 0.5) * 0.6, 0xb388eb, 0, 0.5, 0, 1, 0.05);
}
// --- vuelo explorador del ave: una columna de luz sobre el orbe
const BEAM = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x9ffff2, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
BEAM.visible = false; BEAM.renderOrder = 3; scene.add(BEAM);
const BEAMS = { a: 0, want: 0, x: 0, z: 0, top: 0 };
function beamStep(dt, now) { BEAMS.a += (BEAMS.want - BEAMS.a) * Math.min(1, dt * 2); BEAM.visible = BEAMS.a > 0.01; if (BEAM.visible) { BEAM.position.set(BEAMS.x, BEAMS.top / 2, BEAMS.z); BEAM.scale.set(1, BEAMS.top, 1); BEAM.material.opacity = 0.22 * BEAMS.a * (0.8 + 0.2 * Math.sin(now * 3)); } }
function worldStep(dt, now) { fireStep(dt, now); rainStep(dt, now); orbletStep(dt); beamStep(dt, now); }