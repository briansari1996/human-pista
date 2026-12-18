/* =====================================================================
   TALLER DE MOVIMIENTOS (v2): para pulir golpes, combos y la sensación del combate sin tocar código.
   - El monje queda arriba de la pantalla, congelado en la pose. Toca un punto del cuerpo y arrastra para moverlo,
     o usa los deslizadores con botones finos − / +.
   - Tres poses por golpe: preparación, golpe (contacto) y seguimiento. Tiempos, curva del golpe, peso del cuerpo y efectos.
   - Deshacer / rehacer, espejo izquierda ↔ derecha, copiar pose entre fases, ajustes rápidos (rápido, pesado, elástico).
   - Cadena de combo ordenable, combo aéreo y «Probar cadena» contra el muñeco.
   - Se guarda en el navegador (no se borra con las versiones nuevas). «Copiar código» para dejarlo fijo en el juego.
   ===================================================================== */
const TUNE_DEF = { lungeSp: 30, reach: 8.5, reachHi: 12, dodge: 1, rhythm: 0.025, rhythmMax: 0.4, stop: 1, shake: 1, tele: 1, agg: 0 };
const TUNE = Object.assign({}, TUNE_DEF);
const JUG_CHAIN = ['aKnee', 'aKick', 'aFlip'];
const AIR_KINDS = { fly: 1, aKnee: 1, aKick: 1, aFlip: 1, air: 1 };
const MOVE_NAMES = { jab: 'Jab', cross: 'Directo', hook: 'Gancho', elbow: 'Codazo', palm: 'Palmas del todo', upper: 'Gancho al cielo', counter: 'Contraataque',
  kick: 'Patada circular', teep: 'Patada frontal', spin: 'Patada giratoria', lowSweep: 'Barrida', bkick: 'Patada atrás', knee: 'Rodillazo', stomp: 'Golpe al suelo',
  fly: 'Patada voladora', aKnee: 'Rodillazo aéreo', aKick: 'Patada en el aire', aFlip: 'Patada en tijera', air: 'Azote (aéreo)', smash: 'Onda del todo', thrust: 'Empuje del todo' };
const DEF_OF = { air: 'slam', smash: 'onda', thrust: 'empuje' };
const defKeyOf = k => DEF_OF[k] || k;
const BASE_MOVES = Object.keys(MOVE_NAMES);
const ATK_FIELDS = ['kick', 'two', 'flip', 'yawSpin', 'twR', 'hold', 'snap', 'drive', 'pre'];
const ORIG = { atk: {}, def: {}, chain: FLOW_CHAIN.slice(), jug: JUG_CHAIN.slice() };
for (const k of BASE_MOVES) { if (ATK[k]) ORIG.atk[k] = JSON.parse(JSON.stringify(ATK[k])); const d = defKeyOf(k); if (ATKDEF[d]) ORIG.def[d] = JSON.parse(JSON.stringify(ATKDEF[d])); }
const TL = { on: false, testing: false, move: 'cross', phase: 's', group: 'brazoR', u: 0.5, play: false, speed: 0.5, custom: {}, edited: {}, tab: 'pose', saveT: 0, confirmT: 0,
  undo: [], redo: [], editing: false, sel: null, drag: null, camD: 3.6, mini: false, chainRun: null };
const TPH = { w: 'Preparación', s: 'Golpe', f: 'Seguimiento' };
const JOINTS = {
  torso: ['Torso', [['spX', 'Inclinar adelante'], ['spY', 'Girar'], ['spZ', 'Inclinar al lado'], ['pelY', 'Cadera: girar'], ['pelZ', 'Cadera: ladear']]],
  cabeza: ['Cabeza', [['hdX', 'Arriba / abajo'], ['hdY', 'Girar'], ['hdZ', 'Ladear']]],
  cuerpo: ['Cuerpo', [['rootY', 'Altura (agacharse)'], ['rootSz', 'Avanzar el cuerpo'], ['rootZ', 'Inclinación lateral']]],
  brazoL: ['Brazo izq.', [['shL', 'Hombro: subir adelante'], ['szL', 'Hombro: abrir'], ['syL', 'Hombro: girar'], ['elL', 'Codo'], ['wrL', 'Muñeca']]],
  brazoR: ['Brazo der.', [['shR', 'Hombro: subir adelante'], ['szR', 'Hombro: abrir'], ['syR', 'Hombro: girar'], ['elR', 'Codo'], ['wrR', 'Muñeca']]],
  piernaL: ['Pierna izq.', [['thL', 'Cadera: pierna adelante'], ['abL', 'Pierna: abrir'], ['twL', 'Pierna: girar'], ['knL', 'Rodilla'], ['ftL', 'Tobillo']]],
  piernaR: ['Pierna der.', [['thR', 'Cadera: pierna adelante'], ['abR', 'Pierna: abrir'], ['twR', 'Pierna: girar'], ['knR', 'Rodilla'], ['ftR', 'Tobillo']]],
};
const KEY_GROUP = {}; for (const g in JOINTS) for (const [k] of JOINTS[g][1]) KEY_GROUP[k] = g;
const RANGE = { rootY: [-0.6, 0.4], rootSz: [-0.4, 0.4], rootZ: [-1, 1], elL: [-2.9, 0.1], elR: [-2.9, 0.1], knL: [-0.1, 2.6], knR: [-0.1, 2.6], wrL: [-1.4, 1.4], wrR: [-1.4, 1.4] };
// puntos del cuerpo que se pueden tocar y arrastrar: [nombre, hueso, tecla vertical, tecla horizontal]
const PINS = [['Cabeza', head, 'hdX', 'hdY'], ['Pecho', chest, 'spX', 'spY'], ['Cadera', pelvis, 'rootY', 'rootSz'],
  ['Hombro izq.', armL.sh, 'shL', 'szL'], ['Codo izq.', armL.el, 'elL', 'syL'], ['Mano izq.', armL.wr, 'wrL', null],
  ['Hombro der.', armR.sh, 'shR', 'szR'], ['Codo der.', armR.el, 'elR', 'syR'], ['Mano der.', armR.wr, 'wrR', null],
  ['Cadera izq.', legL.hip, 'thL', 'abL'], ['Rodilla izq.', legL.kn, 'knL', 'twL'], ['Pie izq.', legL.an, 'ftL', null],
  ['Cadera der.', legR.hip, 'thR', 'abR'], ['Rodilla der.', legR.kn, 'knR', 'twR'], ['Pie der.', legR.an, 'ftR', null]];
const PIN_SPR = PINS.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0x9ffff2, transparent: true, depthTest: false, depthWrite: false, opacity: 0.9 })); s.scale.setScalar(0.09); s.visible = false; s.renderOrder = 20; scene.add(s); return s; });
const REACH_RING = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32), new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
REACH_RING.rotation.x = -Math.PI / 2; REACH_RING.visible = false; scene.add(REACH_RING);
const PIN_EFF = { hL: 'Mano izq.', hR: 'Mano der.', h2: 'Mano der.', eR: 'Codo der.', kR: 'Rodilla der.', fR: 'Pie der.' };
const DATA_TIME = [['dur', 'Duración total (s)', 0.2, 1.4, 0.01, 'def'], ['hitAt', 'Momento del contacto', 0.25, 0.7, 0.01, 'def'], ['twR', 'Fin de la preparación', 0.3, 0.9, 0.01, 'atk', 0.6],
  ['hold', 'Contacto sostenido', 0, 0.35, 0.01, 'atk', 0.14], ['snap', 'Rebote del golpe (se pasa y vuelve)', 0, 3, 0.05, 'atk', 1.4], ['drive', 'Peso del cuerpo hacia el golpe', 0, 2.5, 0.05, 'atk', 1], ['pre', 'Carga hacia atrás', 0, 2.5, 0.05, 'atk', 1]];
const DATA_HIT = [['reach', 'Alcance (m)', 0.6, 2.6, 0.05], ['arc', 'Ancho del golpe', 0.2, 3, 0.05], ['dmg', 'Daño', 0, 40, 1], ['kb', 'Empuje al enemigo', 0, 12, 0.1], ['stun', 'Aturdimiento (s)', 0, 2, 0.05], ['lunge', 'Paso adelante sin objetivo', 0, 6, 0.1], ['stopM', 'Pausa del impacto ×', 0, 3, 0.05]];
const TUNE_FIELDS = [['lungeSp', 'Velocidad al volar entre enemigos', 12, 45, 1], ['reach', 'Distancia máxima del vuelo', 4, 14, 0.5], ['reachHi', 'Distancia con combo x5', 6, 18, 0.5], ['dodge', 'Fuerza de la esquiva', 0.5, 1.8, 0.05],
  ['rhythm', 'Aceleración por golpe del combo', 0, 0.06, 0.005], ['rhythmMax', 'Aceleración máxima', 0, 0.8, 0.05], ['stop', 'Pausa del impacto (todos)', 0, 2.5, 0.05], ['shake', 'Temblor de cámara', 0, 2.5, 0.05],
  ['tele', 'Tiempo de las señales (más = más fácil)', 0.6, 1.8, 0.05], ['agg', 'Enemigos atacando a la vez (extra)', -1, 2, 1]];
const PRESETS = { rapido: ['Rápido', { dur: 0.28, hitAt: 0.4, hold: 0.08, snap: 1.8, drive: 0.8 }], pesado: ['Pesado', { dur: 0.6, hitAt: 0.55, hold: 0.2, snap: 0.6, drive: 1.6, pre: 1.6 }], elastico: ['Elástico', { snap: 2.6, hold: 0.1, drive: 1.2 }], seco: ['Seco', { snap: 0.2, hold: 0.22 }] };

function tlAll() { return BASE_MOVES.concat(Object.keys(TL.custom)).filter(k => ATK[k]); }
function tlName(k) { return TL.custom[k] ? TL.custom[k].name : MOVE_NAMES[k] || k; }
const tlK = () => ATK[TL.move], tlD = () => ATKDEF[defKeyOf(TL.move)] || ATKDEF.cross;
function tlPhaseMap(create) { const K = tlK(); if (TL.phase === 'f' && !K.f && create) K.f = {}; return TL.phase === 'w' ? K.w : TL.phase === 's' ? K.s : (K.f || {}); }
function tlSave() {
  const out = { v: 2, atk: {}, def: {}, custom: TL.custom, chain: FLOW_CHAIN.slice(), jug: JUG_CHAIN.slice(), tune: {} };
  for (const k of Object.keys(TL.edited).concat(Object.keys(TL.custom))) { if (ATK[k]) out.atk[k] = ATK[k]; const d = defKeyOf(k); if (ATKDEF[d]) out.def[d] = ATKDEF[d]; }
  for (const k in TUNE) if (TUNE[k] !== TUNE_DEF[k]) out.tune[k] = TUNE[k];
  return out;
}
function tlStore() { try { localStorage.setItem('hm-taller', JSON.stringify(tlSave())); } catch (e) {} }
function tlLoad(o) {
  if (!o || typeof o !== 'object') return false;
  for (const [k, c] of Object.entries(o.custom || {})) if (/^mi\d+$/.test(k) && c && ATK[c.base || 'cross']) { TL.custom[k] = { name: String(c.name || k).slice(0, 24), base: c.base }; EFF[k] = EFF[c.base] || 'hR'; if (AIR_KINDS[c.base]) AIR_KINDS[k] = 1; }
  for (const [k, v] of Object.entries(o.atk || {})) if (v && v.w && v.s && (ATK[k] || TL.custom[k])) {
    ATK[k] = { w: Object.assign({}, v.w), s: Object.assign({}, v.s) }; if (v.f) ATK[k].f = Object.assign({}, v.f);
    for (const f of ATK_FIELDS) if (v[f] !== undefined) ATK[k][f] = v[f];
    if (!TL.custom[k]) TL.edited[k] = 1;
  }
  for (const [k, v] of Object.entries(o.def || {})) if (v && typeof v.dur === 'number') ATKDEF[k] = Object.assign({ set: 'hand' }, ATKDEF[k] || {}, v);
  const ok = k => !!ATK[k] && !!ATKDEF[defKeyOf(k)];
  if (Array.isArray(o.chain) && o.chain.filter(ok).length) { FLOW_CHAIN.length = 0; FLOW_CHAIN.push(...o.chain.filter(ok)); }
  if (Array.isArray(o.jug) && o.jug.length === 3 && o.jug.every(ok)) { JUG_CHAIN.length = 0; JUG_CHAIN.push(...o.jug); }
  for (const [k, v] of Object.entries(o.tune || {})) if (k in TUNE_DEF && typeof v === 'number' && isFinite(v)) TUNE[k] = v;
  return true;
}
try { tlLoad(JSON.parse(localStorage.getItem('hm-taller') || 'null')); } catch (e) {}

/* ---------- deshacer / rehacer ---------- */
function tlSnap() { return JSON.stringify({ m: TL.move, a: ATK[TL.move], d: ATKDEF[defKeyOf(TL.move)] }); }
function tlPush() { TL.undo.push(tlSnap()); if (TL.undo.length > 60) TL.undo.shift(); TL.redo.length = 0; }
function tlRestore(snap) { const o = JSON.parse(snap); TL.move = o.m; ATK[o.m] = o.a; ATKDEF[defKeyOf(o.m)] = o.d; TL.edited[o.m] = 1; tlDirty(); tlRender(); }
function tlUndo() { if (!TL.undo.length) return; TL.redo.push(tlSnap()); tlRestore(TL.undo.pop()); }
function tlRedo() { if (!TL.redo.length) return; TL.undo.push(tlSnap()); tlRestore(TL.redo.pop()); }
function tlEditStart() { if (!TL.editing) { tlPush(); TL.editing = true; } }
function tlEditEnd() { TL.editing = false; }

/* ---------- vista previa: el monje congelado en la pose del golpe ---------- */
function tlTimes() { const D = tlD(), K = tlK(), h = clamp(D.hitAt, 0.28, 0.7), hold = K.hold !== undefined ? K.hold : 0.14; return { h, tw: h * (K.twR || 0.6), hold }; }
function tlPreviewAtk() { const k = TL.move, D = tlD(); AN.atk = { n: 1, set: 'hand', kind: k, def: D, key: defKeyOf(k), t: TL.u * D.dur, dur: D.dur, hitAt: D.hitAt, hit: true, preview: true }; }
function tallerTick(dt) {                       // se llama desde la simulación del parque mientras el taller está abierto
  pl.vel.set(0, 0, 0);
  if (TL.play) { TL.u += dt * TL.speed / tlD().dur; if (TL.u > 1.25) TL.u = 0; const r = $('#tkU'); if (r) r.value = Math.min(1, TL.u); }
  if (AIR_KINDS[TL.move]) { pl.pos.y = Math.max(pl.pos.y, TL.baseY + 1.2); pl.ground = false; } else if (TL.baseY !== undefined) { pl.pos.y = TL.baseY; pl.ground = true; }
  tlPreviewAtk();
  if ((TL.saveT -= dt) <= 0 && TL.dirty) { TL.dirty = false; tlStore(); $('#tkOut').value = JSON.stringify(tlSave()); }
}
function tlView() {                              // encuadre: el monje arriba (teléfono) o a la izquierda (pantalla grande) para que el panel no lo tape
  const W = innerWidth, H = innerHeight, wide = W >= 900;
  if (typeof ED !== 'undefined' && ED.open) { if (W > H) camera.setViewOffset(W, H, W * 0.2, 0, W, H); else camera.setViewOffset(W, H, 0, -H * 0.25, W, H); }
  else if (TL.on || TL.testing) { if (wide) camera.setViewOffset(W, H, 210, 0, W, H); else camera.setViewOffset(W, H, 0, TL.mini ? 0 : H * 0.24, W, H); }
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();
}
function tlMarkers() {                           // puntos del cuerpo y punto de contacto
  const on = TL.on && !TL.play; if (on) model.updateMatrixWorld(true);
  const eff = PIN_EFF[EFF[TL.move]] || '';
  PINS.forEach(([n, bone], i) => {
    const s = PIN_SPR[i]; s.visible = on; if (!on) return;
    bone.getWorldPosition(s.position);
    const sel = TL.sel === i, ef = n === eff;
    s.material.color.setHex(sel ? 0xffb35c : ef ? 0xff6a4a : 0x9ffff2); s.scale.setScalar(sel ? 0.14 : ef ? 0.12 : 0.085);
  });
  REACH_RING.visible = TL.on; if (TL.on) { const D = tlD(), r = D.reach || 1.2; REACH_RING.position.set(pl.pos.x + Math.sin(pl.face) * r, (TL.baseY || pl.pos.y) + 0.03, pl.pos.z + Math.cos(pl.face) * r); }
}
function tallerOpen() {
  if (ARENA.on) { tip('Termina o deja la pelea de la arena antes de abrir el taller'); return; }
  TL.on = true; TL.baseY = pl.pos.y; setState('idle'); pl.vel.set(0, 0, 0); AN.atk = null; cam.yaw = pl.face + Math.PI * 0.72; cam.pitch = 0.15;
  document.documentElement.classList.add('taller-on'); $('#taller').hidden = false; tlPhase(TL.phase); tlRender();
  if (!TL.helped) { TL.helped = true; try { if (!localStorage.getItem('hm-taller-help')) { $('#tkHelp').hidden = false; localStorage.setItem('hm-taller-help', '1'); } } catch (e) {} }
}
function tallerClose() {
  TL.on = false; TL.play = false; TL.testing = false; TL.chainRun = null; AN.atk = null; TL.sel = null; if (TL.baseY !== undefined) { pl.pos.y = TL.baseY; pl.ground = true; }
  document.documentElement.classList.remove('taller-on'); $('#taller').hidden = true; tlStore(); tlMarkers(); tlView();
}
function tlPhase(p) { TL.phase = p; const { h, tw, hold } = tlTimes(); TL.u = p === 'w' ? tw : p === 's' ? h + Math.min(0.05, hold * 0.5) : Math.min(0.98, h + hold + 0.03); TL.play = false; }
function tlPlaceAtDummy() {
  const fx = Math.sin(FOE.face || 0), fz = Math.cos(FOE.face || 0);
  pl.pos.set(FOE.pos.x + fx * 1.6, FOE.pos.y + 0.01, FOE.pos.z + fz * 1.6); pl.vel.set(0, 0, 0); pl.face = Math.atan2(-fx, -fz); TL.baseY = pl.pos.y;
  return { dummy: true, pos: FOE.pos, sc: 1, d: 1.6, dx: -fx, dz: -fz };
}
function tlTest() {                              // prueba el golpe contra el muñeco
  const k = TL.move, D = tlD(); if (!D) return;
  TL.on = false; TL.testing = true; TL.play = false; AN.atk = null;
  const T = tlPlaceAtDummy();
  if (AIR_KINDS[k]) { pl.vel.y = 8.5; pl.ground = false; setState('air'); } else setState('idle');
  setTimeout(() => { startCombatAttack(defKeyOf(k), T, { anim: k }); if (TL.speed < 1) slowmo(D.dur / TL.speed + 0.2, TL.speed); }, AIR_KINDS[k] ? 180 : 30);
}
function tlChainTest() {                         // golpea al muñeco con toda la cadena de combo, en orden
  TL.on = false; TL.testing = true; TL.play = false; AN.atk = null; FLOW.i = 0;
  tlPlaceAtDummy(); setState('idle'); TL.chainRun = { i: 0, wait: 0.2 };
}
function tlTestStep() {
  const C = TL.chainRun;
  if (C && TL.testing) {
    const K = AN.atk, free = !K || (K.u !== undefined && K.u > Math.min(0.8, (K.hitAt || 0.45) + 0.16));
    if ((C.wait -= 1 / 60) <= 0 && free && C.i < FLOW_CHAIN.length && C.i < 12) {
      const k = FLOW_CHAIN[C.i++], T = { dummy: true, pos: FOE.pos, sc: 1, d: Math.hypot(FOE.pos.x - pl.pos.x, FOE.pos.z - pl.pos.z) };
      T.dx = (FOE.pos.x - pl.pos.x) / (T.d || 1); T.dz = (FOE.pos.z - pl.pos.z) / (T.d || 1);
      startCombatAttack(defKeyOf(k), T, { anim: k }); if (TL.speed < 1) slowmo(0.8, TL.speed);
    }
    if (C.i >= Math.min(FLOW_CHAIN.length, 12) && !AN.atk) TL.chainRun = null;
    return;
  }
  if (TL.testing && !AN.atk && pl.ground && (TL.testT = (TL.testT || 0) + 1) > 20) { TL.testing = false; TL.testT = 0; if (!$('#taller').hidden) { TL.on = true; TL.baseY = pl.pos.y; tlPhase(TL.phase); } }
}
function tallerFrame() { tlView(); tlMarkers(); }

/* ---------- herramientas de pose ---------- */
const MIRROR_NEG = { spY: 1, spZ: 1, pelY: 1, pelZ: 1, hdY: 1, hdZ: 1, rootZ: 1, rootSx: 1 };
function tlMirror() {                            // pasa la pose de un lado al otro (por ejemplo, un golpe con la otra mano)
  tlPush(); const K = tlK();
  for (const ph of ['w', 's', 'f']) {
    const P = K[ph]; if (!P) continue; const o = {};
    for (const k in P) {
      const m = /^(sh|sz|sy|el|wr|th|ab|tw|kn|ft|to|cv|rl|kv)(L|R)$/.exec(k);
      if (m) { const nk = m[1] + (m[2] === 'L' ? 'R' : 'L'); o[nk] = /^(sz|sy|ab|tw|rl|kv)$/.test(m[1]) ? -P[k] : P[k]; }
      else o[k] = MIRROR_NEG[k] ? -P[k] : P[k];
    }
    K[ph] = o;
  }
  EFF[TL.move] = { hL: 'hR', hR: 'hL' }[EFF[TL.move]] || EFF[TL.move];
  TL.edited[TL.move] = 1; tlDirty(); tlRender(); tip('Pose pasada al otro lado');
}
function tlCopyTo(ph) { tlPush(); const K = tlK(), src = tlPhaseMap(false); K[ph] = Object.assign({}, src); TL.edited[TL.move] = 1; tlDirty(); tip('Pose copiada a ' + TPH[ph].toLowerCase()); }
function tlInherit(k) { const K = tlK(); if (TL.phase === 'f') return K.s[k] !== undefined ? K.s[k] : K.w[k]; if (TL.phase === 's') return K.w[k]; return undefined; }   // lo que hereda de la fase anterior
function tlSetKey(k, v) { const P = tlPhaseMap(true), r = RANGE[k] || [-3.2, 3.2]; P[k] = clamp(v, r[0], r[1]); TL.edited[TL.move] = 1; tlDirty(); }
// tocar y arrastrar un punto del cuerpo
addEventListener('pointerdown', e => {
  if (!TL.on || e.target !== canvas) return;
  let best = -1, bd = 34; model.updateMatrixWorld(true);
  PINS.forEach(([, bone], i) => { bone.getWorldPosition(_ew); const s = cToScreen(_ew.x, _ew.y, _ew.z); if (s.behind) return; const d = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (d < bd) { bd = d; best = i; } });
  if (best < 0) return;
  e.stopPropagation(); e.preventDefault(); TL.play = false; tlPush();
  const [n, , kv, kh] = PINS[best], P = tlPhaseMap(true);
  TL.sel = best; TL.group = KEY_GROUP[kv]; const iv = k => P[k] !== undefined ? P[k] : (tlInherit(k) !== undefined ? tlInherit(k) : 0);
  TL.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, kv, kh, v0: iv(kv), h0: kh ? iv(kh) : 0, n };
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  tlRender(); tip(n + ': arrastra arriba/abajo' + (kh ? ' y a los lados' : ''), 1.6);
}, true);
addEventListener('pointermove', e => {
  const G = TL.drag; if (!G || e.pointerId !== G.id) return; e.stopPropagation();
  const k = /^root/.test(G.kv) ? 0.004 : 0.012, dy = e.clientY - G.y, dx = e.clientX - G.x;
  tlSetKey(G.kv, G.v0 + dy * k); if (G.kh) tlSetKey(G.kh, G.h0 + dx * (/^root/.test(G.kh) ? 0.004 : 0.012));
  tlSyncRows();
}, true);
const tlDragEnd = e => { if (TL.drag && e.pointerId === TL.drag.id) { e.stopPropagation(); TL.drag = null; tlRender(); } };
addEventListener('pointerup', tlDragEnd, true); addEventListener('pointercancel', tlDragEnd, true);

/* ---------- interfaz del taller ---------- */
const tlFmt = v => (v >= 0 ? '+' : '') + v.toFixed(2);
function tlDirty() { TL.dirty = true; TL.saveT = 0.6; }
function tlSyncRows() { const P = tlPhaseMap(false); for (const el of document.querySelectorAll('#tkJoints input[data-j]')) { const j = el.dataset.j; if (P[j] !== undefined) { el.value = P[j]; const row = el.closest('.tkrow'); row.classList.remove('base'); row.querySelector('output').textContent = tlFmt(P[j]); } } }
function tlRow(id, label, val, min, max, step, attr, isBase, fmt) {
  return '<div class="tkrow' + (isBase ? ' base' : '') + '"><label for="' + id + '">' + label + '<output>' + (isBase ? (isBase === 'h' ? 'hereda ' + fmt(val) : 'base') : fmt(val)) + '</output></label><div class="tkline"><button type="button" class="mini" data-step="-1" data-for="' + id + '" aria-label="Menos">−</button><input type="range" id="' + id + '" ' + attr + ' min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"><button type="button" class="mini" data-step="1" data-for="' + id + '" aria-label="Más">+</button></div></div>';
}
function tlRender() {
  const k = TL.move, K = tlK(), D = tlD(), P = tlPhaseMap(false);
  const sel = $('#tkMove'), opt = m => '<option value="' + m + '">' + escH(tlName(m)) + (TL.edited[m] ? ' •' : '') + '</option>';
  sel.innerHTML = '<optgroup label="En el suelo">' + tlAll().filter(m => !AIR_KINDS[m] && !TL.custom[m]).map(opt).join('') + '</optgroup>'
    + '<optgroup label="En el aire">' + tlAll().filter(m => AIR_KINDS[m] && !TL.custom[m]).map(opt).join('') + '</optgroup>'
    + (Object.keys(TL.custom).length ? '<optgroup label="Mis golpes">' + Object.keys(TL.custom).map(opt).join('') + '</optgroup>' : '');
  sel.value = k;
  $('#tkUndo').disabled = !TL.undo.length; $('#tkRedo').disabled = !TL.redo.length;
  for (const b of document.querySelectorAll('#tkPhase .seg')) b.classList.toggle('on', b.dataset.p === TL.phase);
  for (const b of document.querySelectorAll('#tkTabs .seg')) b.classList.toggle('on', b.dataset.t === TL.tab);
  for (const s of document.querySelectorAll('.tksec')) s.hidden = s.dataset.t !== TL.tab;
  $('#taller').classList.toggle('mini', TL.mini); $('#tkMini').textContent = TL.mini ? 'Abrir' : 'Achicar';
  $('#tkU').value = Math.min(1, TL.u); $('#tkPlay').textContent = TL.play ? 'Pausa' : 'Reproducir'; $('#tkSpeed').value = String(TL.speed);
  $('#tkSelName').textContent = TL.sel !== null ? 'Tocaste: ' + PINS[TL.sel][0] : 'Toca un punto del cuerpo y arrástralo, o usa los deslizadores';
  $('#tkGroups').innerHTML = Object.entries(JOINTS).map(([g, [n]]) => '<button type="button" class="chip' + (g === TL.group ? ' on' : '') + '" data-g="' + g + '">' + n + '</button>').join('');
  $('#tkJoints').innerHTML = JOINTS[TL.group][1].map(([j, n]) => { const has = P[j] !== undefined, inh = tlInherit(j), r = RANGE[j] || [-3.2, 3.2], v = has ? P[j] : (inh !== undefined ? inh : 0); return tlRow('tj_' + j, n + (has ? '' : ' '), v, r[0], r[1], 0.01, 'data-j="' + j + '"', has ? false : (inh !== undefined ? 'h' : true), tlFmt).replace('</div></div>', '<button type="button" class="mini" data-clear="' + j + '" title="Volver a la pose base">↺</button></div></div>'); }).join('');
  $('#tkCopy3').innerHTML = Object.keys(TPH).filter(p => p !== TL.phase).map(p => '<button type="button" class="btn sm" data-copy="' + p + '">Copiar a ' + TPH[p].toLowerCase() + '</button>').join('');
  $('#tkTime').innerHTML = DATA_TIME.map(([f, n, a, b, st, where, dv]) => { const v = where === 'def' ? +D[f] : (K[f] !== undefined ? K[f] : dv); return tlRow('tt2_' + f, n, v, a, b, st, 'data-tf="' + f + '" data-w="' + where + '"', false, x => (+x).toFixed(2)); }).join('');
  $('#tkPresets').innerHTML = Object.entries(PRESETS).map(([id, [n]]) => '<button type="button" class="btn sm" data-pre="' + id + '">' + n + '</button>').join('');
  $('#tkHit').innerHTML = DATA_HIT.map(([f, n, a, b, st]) => { const v = D[f] !== undefined ? +D[f] : f === 'stopM' ? 1 : 0; return tlRow('th2_' + f, n, v, a, b, st, 'data-hf="' + f + '"', false, x => (+x).toFixed(st < 1 ? 2 : 0)); }).join('')
    + '<div class="tkchk"><label><input type="checkbox" id="tdDown"' + (D.down ? ' checked' : '') + '> Derriba</label><label><input type="checkbox" id="tdKick"' + (K.kick ? ' checked' : '') + '> Es patada</label><label><input type="checkbox" id="tdSpin"' + (K.yawSpin ? ' checked' : '') + '> Giro completo</label><label><input type="checkbox" id="tdSlow"' + (D.slow ? ' checked' : '') + '> Cámara lenta al conectar</label></div>';
  $('#tkName').value = TL.custom[k] ? TL.custom[k].name : ''; $('#tkNameRow').hidden = !TL.custom[k];
  $('#tkChain').innerHTML = FLOW_CHAIN.map((m, i) => '<div class="chl"><span>' + (i + 1) + '. ' + escH(tlName(m)) + '</span><button type="button" class="mini" data-cm="' + i + ':-1" aria-label="Antes">◀</button><button type="button" class="mini" data-cm="' + i + ':1" aria-label="Después">▶</button><button type="button" class="mini" data-ci="' + i + '" aria-label="Quitar">×</button></div>').join('');
  $('#tkAddSel').innerHTML = tlAll().filter(m => !AIR_KINDS[m]).map(m => '<option value="' + m + '"' + (m === k ? ' selected' : '') + '>' + escH(tlName(m)) + '</option>').join('');
  $('#tkJug').innerHTML = JUG_CHAIN.map((m, i) => '<label>Golpe ' + (i + 1) + ' <select data-ji="' + i + '">' + tlAll().filter(x => AIR_KINDS[x] && x !== 'air' && x !== 'fly').map(x => '<option value="' + x + '"' + (x === m ? ' selected' : '') + '>' + escH(tlName(x)) + '</option>').join('') + '</select></label>').join('') + '<span class="sub">El cuarto golpe siempre es el azote contra el piso.</span>';
  $('#tkTune').innerHTML = TUNE_FIELDS.map(([f, n, a, b, st]) => tlRow('tt_' + f, n, TUNE[f], a, b, st, 'data-t="' + f + '"', false, x => (+x).toFixed(st < 0.01 ? 3 : st < 1 ? 2 : 0))).join('');
  $('#tkOut').value = JSON.stringify(tlSave());
}
function tlApplyInput(t) {
  const out = t.closest('.tkrow') && t.closest('.tkrow').querySelector('output'), v = +t.value, st = +t.step;
  const fmt = x => (st < 0.01 ? x.toFixed(3) : st < 1 ? x.toFixed(2) : x.toFixed(0));
  if (t.dataset.j) { tlSetKey(t.dataset.j, v); t.closest('.tkrow').classList.remove('base'); if (out) out.textContent = tlFmt(v); }
  else if (t.dataset.tf) { if (t.dataset.w === 'def') tlD()[t.dataset.tf] = v; else tlK()[t.dataset.tf] = v; TL.edited[TL.move] = 1; if (out) out.textContent = v.toFixed(2); tlDirty(); }
  else if (t.dataset.hf) { tlD()[t.dataset.hf] = v; TL.edited[TL.move] = 1; if (out) out.textContent = fmt(v); tlDirty(); }
  else if (t.dataset.t) { TUNE[t.dataset.t] = v; if (out) out.textContent = fmt(v); tlDirty(); }
}
{
  const P = $('#taller');
  $('#bTaller').addEventListener('click', () => { if ($('#taller').hidden) tallerOpen(); else tallerClose(); });
  $('#tkMove').addEventListener('change', e => { TL.move = e.target.value; TL.sel = null; tlPhase(TL.phase); tlRender(); });
  $('#tkName').addEventListener('input', e => { const c = TL.custom[TL.move]; if (c) { c.name = e.target.value.slice(0, 24) || TL.move; tlDirty(); } });
  P.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { tlPhase(b.dataset.p); tlRender(); }
    else if (b.dataset.t) { TL.tab = b.dataset.t; tlRender(); }
    else if (b.dataset.g) { TL.group = b.dataset.g; tlRender(); }
    else if (b.dataset.step) { const inp = $('#' + b.dataset.for); if (!inp) return; tlPush(); inp.value = clamp(+inp.value + (+b.dataset.step) * Math.max(+inp.step, inp.dataset.j ? 0.05 : +inp.step), +inp.min, +inp.max); tlApplyInput(inp); }
    else if (b.dataset.clear) { tlPush(); delete tlPhaseMap(false)[b.dataset.clear]; TL.edited[TL.move] = 1; tlDirty(); tlRender(); }
    else if (b.dataset.copy) tlCopyTo(b.dataset.copy);
    else if (b.dataset.pre) { tlPush(); const [, v] = PRESETS[b.dataset.pre], K = tlK(), D = tlD(); for (const f in v) { if (f === 'dur' || f === 'hitAt') D[f] = v[f]; else K[f] = v[f]; } TL.edited[TL.move] = 1; tlDirty(); tlRender(); tip('Ajuste «' + PRESETS[b.dataset.pre][0] + '» aplicado · pruébalo en el muñeco'); }
    else if (b.dataset.ci !== undefined) { if (FLOW_CHAIN.length > 1) FLOW_CHAIN.splice(+b.dataset.ci, 1); tlDirty(); tlRender(); }
    else if (b.dataset.cm) { const [i, d] = b.dataset.cm.split(':').map(Number), j = i + d; if (j >= 0 && j < FLOW_CHAIN.length) { [FLOW_CHAIN[i], FLOW_CHAIN[j]] = [FLOW_CHAIN[j], FLOW_CHAIN[i]]; tlDirty(); tlRender(); } }
    else if (b.id === 'tkClose') tallerClose();
    else if (b.id === 'tkMini') { TL.mini = !TL.mini; tlRender(); }
    else if (b.id === 'tkHelpBtn') $('#tkHelp').hidden = !$('#tkHelp').hidden;
    else if (b.id === 'tkUndo') tlUndo();
    else if (b.id === 'tkRedo') tlRedo();
    else if (b.id === 'tkPlay') { TL.play = !TL.play; tlRender(); }
    else if (b.id === 'tkTest') tlTest();
    else if (b.id === 'tkChainTest') tlChainTest();
    else if (b.id === 'tkMirror') tlMirror();
    else if (b.id === 'tkSide' || b.id === 'tkFront' || b.id === 'tkBack') { cam.yaw = pl.face + (b.id === 'tkSide' ? Math.PI / 2 : b.id === 'tkFront' ? 0 : Math.PI); cam.pitch = 0.15; }
    else if (b.id === 'tkZin' || b.id === 'tkZout') TL.camD = clamp(TL.camD + (b.id === 'tkZin' ? -0.5 : 0.5), 2, 7);
    else if (b.id === 'tkDup') {
      let n = 1; while (TL.custom['mi' + n]) n++; const key = 'mi' + n, base = TL.custom[TL.move] ? TL.custom[TL.move].base : TL.move;
      ATK[key] = JSON.parse(JSON.stringify(ATK[TL.move])); ATKDEF[key] = Object.assign(JSON.parse(JSON.stringify(tlD())), { name: '' });
      TL.custom[key] = { name: 'Mi ' + tlName(TL.move).toLowerCase(), base }; EFF[key] = EFF[TL.move] || EFF[base] || 'hR'; if (AIR_KINDS[base]) AIR_KINDS[key] = 1;
      TL.move = key; TL.tab = 'tiempo'; tlDirty(); tlRender(); tip('Golpe duplicado: ponle nombre y ajústalo');
    }
    else if (b.id === 'tkReset') {
      tlPush();
      if (TL.custom[TL.move]) { const k = TL.move; delete ATK[k]; delete ATKDEF[k]; delete TL.custom[k]; for (let i = FLOW_CHAIN.length - 1; i >= 0; i--) if (FLOW_CHAIN[i] === k) FLOW_CHAIN.splice(i, 1); TL.move = 'cross'; TL.undo.length = 0; }
      else { ATK[TL.move] = JSON.parse(JSON.stringify(ORIG.atk[TL.move])); const d = defKeyOf(TL.move); if (ORIG.def[d]) ATKDEF[d] = JSON.parse(JSON.stringify(ORIG.def[d])); delete TL.edited[TL.move]; }
      tlPhase(TL.phase); tlDirty(); tlRender();
    }
    else if (b.id === 'tkAdd') { FLOW_CHAIN.push($('#tkAddSel').value); tlDirty(); tlRender(); }
    else if (b.id === 'tkChainReset') { FLOW_CHAIN.length = 0; FLOW_CHAIN.push(...ORIG.chain); JUG_CHAIN.length = 0; JUG_CHAIN.push(...ORIG.jug); tlDirty(); tlRender(); }
    else if (b.id === 'tkTuneReset') { Object.assign(TUNE, TUNE_DEF); tlDirty(); tlRender(); }
    else if (b.id === 'tkCopy') { const t = $('#tkOut'); t.value = JSON.stringify(tlSave()); const done = () => { $('#tkMsg').textContent = 'Código copiado. Pégalo en el chat para dejarlo fijo en el juego.'; }; try { navigator.clipboard.writeText(t.value).then(done, () => { t.focus(); t.select(); $('#tkMsg').textContent = 'Selecciona el texto y cópialo.'; }); } catch (err) { t.focus(); t.select(); } }
    else if (b.id === 'tkImport') { let ok = false; try { ok = tlLoad(JSON.parse($('#tkIn').value)); } catch (err) {} $('#tkMsg').textContent = ok ? 'Cambios cargados.' : 'Ese código no se pudo leer. Revisa que esté completo.'; if (ok) { tlDirty(); tlRender(); } }
    else if (b.id === 'tkWipe') {
      if (TL.confirmT < nowS()) { TL.confirmT = nowS() + 3; b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { b.textContent = 'Borrar todos mis cambios'; }, 3000); return; }
      try { localStorage.removeItem('hm-taller'); } catch (err) {}
      for (const k of Object.keys(TL.custom)) { delete ATK[k]; delete ATKDEF[k]; } TL.custom = {}; TL.edited = {}; TL.undo.length = 0; TL.redo.length = 0;
      for (const k in ORIG.atk) ATK[k] = JSON.parse(JSON.stringify(ORIG.atk[k])); for (const k in ORIG.def) ATKDEF[k] = JSON.parse(JSON.stringify(ORIG.def[k]));
      FLOW_CHAIN.length = 0; FLOW_CHAIN.push(...ORIG.chain); JUG_CHAIN.length = 0; JUG_CHAIN.push(...ORIG.jug); Object.assign(TUNE, TUNE_DEF);
      TL.move = 'cross'; b.textContent = 'Borrar todos mis cambios'; $('#tkMsg').textContent = 'Todo volvió a como venía.'; tlPhase(TL.phase); tlRender();
    }
  });
  P.addEventListener('input', e => { const t = e.target; if (t.type === 'range' && (t.dataset.j || t.dataset.tf || t.dataset.hf || t.dataset.t)) { tlEditStart(); tlApplyInput(t); } else if (t.id === 'tkU') { TL.u = +t.value; TL.play = false; $('#tkPlay').textContent = 'Reproducir'; } });
  P.addEventListener('change', e => {
    const t = e.target, K = tlK(), D = tlD();
    if (t.type === 'range') { tlEditEnd(); tlRender(); return; }
    if (t.id === 'tkSpeed') TL.speed = +t.value;
    else if (t.id === 'tdDown') { tlPush(); D.down = t.checked; TL.edited[TL.move] = 1; tlDirty(); }
    else if (t.id === 'tdKick') { tlPush(); K.kick = t.checked; D.kick = t.checked; TL.edited[TL.move] = 1; tlDirty(); }
    else if (t.id === 'tdSpin') { tlPush(); K.yawSpin = t.checked; TL.edited[TL.move] = 1; tlDirty(); }
    else if (t.id === 'tdSlow') { tlPush(); D.slow = t.checked; TL.edited[TL.move] = 1; tlDirty(); }
    else if (t.dataset.ji !== undefined) { JUG_CHAIN[+t.dataset.ji] = t.value; tlDirty(); }
  });
  addEventListener('keydown', e => { if (!TL.on || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return; if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? tlRedo() : tlUndo(); } else if (e.code === 'Space') { e.preventDefault(); TL.play = !TL.play; tlRender(); } });
}
