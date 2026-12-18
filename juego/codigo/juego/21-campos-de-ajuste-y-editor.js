/* =====================================================================
   EDITOR — tú ajustas el juego sin gastar usos de Claude
   Golpes, combos, lobo, enemigos, cámara, movimiento y arena con controles simples.
   Se aplica al instante, se puede deshacer y se guarda en el navegador (no se borra con las versiones nuevas).
   ===================================================================== */
const MOV_FIELDS = [['speed', 'Velocidad al correr', 4, 13], ['jump', 'Fuerza del salto', 6, 18], ['grav', 'Gravedad (más = cae más rápido)', 12, 45], ['wr', 'Duración de la carrera por la pared (s)', 0.4, 3], ['sens', 'Sensibilidad de la cámara al arrastrar', 0.3, 2.5]];
const MJ_FIELDS = [['camDist', 'Distancia de la cámara (×; más = más lejos)', 0.6, 1.8], ['camFight', 'Distancia extra de la cámara en guardia/pelea (×, se multiplica con la anterior)', 0.6, 1.8], ['fov', 'Ángulo de visión extra (grados; más = se ve más)', -15, 20],
  ['dogDist', 'Distancia a la que el lobo te sigue (×; menos = más pegado a ti)', 0.4, 2.5], ['dogSpeed', 'Velocidad del lobo al seguirte (×)', 0.6, 1.8], ['dogVoice', 'Cuánto ladra y hace ruidos el lobo (0 = nada, 1 = normal, 2 = el doble)', 0, 2.5],
  ['monkDmg', 'Daño de todos los golpes del niño (×)', 0.2, 4], ['monkHurt', 'Daño que recibe el niño (×; 0 = invencible)', 0, 3], ['waves', 'Cantidad de oleadas de la arena', 1, 15], ['extraFoes', 'Bandidos extra en cada oleada', 0, 5]];
const FOE_FIELDS = [['hp', 'Vida', 5, 400], ['speed', 'Velocidad al moverse', 0.8, 8], ['dmg', 'Daño que hace al niño', 0, 60], ['tele', 'Duración de su señal antes de atacar (s; más = más fácil reaccionar)', 0.25, 2.5], ['reach', 'Alcance de su ataque (m)', 0.8, 14]];
const MJ_INT = { waves: 1, extraFoes: 1, agg: 1 };
const ORIG_FOES = {}; for (const t in ETYPES) { ORIG_FOES[t] = {}; for (const [f] of FOE_FIELDS) ORIG_FOES[t][f] = ETYPES[t][f]; }
const MJ_DEF_HIT = { stun: 0, lunge: 0, stopM: 1, kb: 0, dmg: 0, reach: 1.2, arc: 0.6 };
const MEJ = { undo: [], hist: [] };

const mjN = v => Math.round(v * 1000) / 1000;
const mjLabel = (arr, k) => { const r = arr.find(x => x[0] === k); return r ? r[1] : k; };
const MJ_GOLPE = DATA_TIME.map(r => [r[0], r[1], r[2], r[3], r[5] || 'def', r[6]]).concat(DATA_HIT.map(r => [r[0], r[1], r[2], r[3], 'def']));
function mjGolpeVal(k, f) {
  const row = MJ_GOLPE.find(r => r[0] === f); if (!row) return undefined;
  if (row[4] === 'atk') { const v = ATK[k] && ATK[k][f]; return v !== undefined ? +v : row[5]; }
  const D = ATKDEF[defKeyOf(k)] || {}; return D[f] !== undefined ? +D[f] : (MJ_DEF_HIT[f] !== undefined ? MJ_DEF_HIT[f] : 0);
}

/* ---------- aplicar un cambio ---------- */
const mjChainTxt = a => a.length > 6 ? a.slice(0, 5).map(tlName).join(' › ') + ' … (' + a.length + ' golpes)' : a.map(tlName).join(' › ');
function mjSet(path, val) {
  const okMove = k => !!ATK[k] && !!ATKDEF[defKeyOf(k)];
  if (path === 'cadena' || path === 'aereo') {
    if (!Array.isArray(val)) throw 'la lista no vino bien';
    const ids = val.map(String).filter(okMove);
    if (path === 'cadena') { if (ids.length < 2) throw 'combo muy corto'; const from = mjChainTxt(FLOW_CHAIN); FLOW_CHAIN.length = 0; FLOW_CHAIN.push(...ids.slice(0, 30)); return ['Combo en el suelo', from, mjChainTxt(FLOW_CHAIN)]; }
    if (ids.length !== 3) throw 'el combo aéreo necesita 3 golpes'; const from = JUG_CHAIN.map(tlName).join(' › '); JUG_CHAIN.length = 0; JUG_CHAIN.push(...ids); return ['Combo en el aire', from, JUG_CHAIN.map(tlName).join(' › ')];
  }
  const p = String(path).split('.'), num = Number(val);
  if (!isFinite(num)) throw 'valor no numérico';
  const cl = (a, b, k) => { let v = clamp(num, a, b); if (MJ_INT[k]) v = Math.round(v); return v; };
  if (p[0] === 'mov' && p.length === 2) { const r = MOV_FIELDS.find(x => x[0] === p[1]); if (!r) throw 'campo desconocido'; const from = PS[p[1]]; PS[p[1]] = cl(r[2], r[3], p[1]); return [r[1], from, PS[p[1]]]; }
  if (p[0] === 'combate' && p.length === 2) { const r = TUNE_FIELDS.find(x => x[0] === p[1]); if (!r) throw 'campo desconocido'; const from = TUNE[p[1]]; TUNE[p[1]] = cl(r[2], r[3], p[1]); return [r[1], from, TUNE[p[1]]]; }
  if (p[0] === 'mundo' && p.length === 2) { const r = MJ_FIELDS.find(x => x[0] === p[1]); if (!r) throw 'campo desconocido'; const from = MJ[p[1]]; MJ[p[1]] = cl(r[2], r[3], p[1]); return [r[1].replace(/ \(.*$/, ''), from, MJ[p[1]]]; }
  if (p[0] === 'enemigo' && p.length === 3) { const T = ETYPES[p[1]], r = FOE_FIELDS.find(x => x[0] === p[2]); if (!T || !r) throw 'enemigo desconocido'; const from = T[p[2]]; T[p[2]] = cl(r[2], r[3], p[2]); return [T.name + ' · ' + r[1].replace(/ \(.*$/, ''), from, T[p[2]]]; }
  if (p[0] === 'golpe' && p.length === 3) {
    const k = p[1], r = MJ_GOLPE.find(x => x[0] === p[2]); if (!okMove(k) || !r) throw 'golpe desconocido';
    const from = mjGolpeVal(k, p[2]), v = cl(r[2], r[3], p[2]);
    if (r[4] === 'atk') ATK[k][p[2]] = v; else ATKDEF[defKeyOf(k)][p[2]] = v;
    TL.edited[k] = 1; return [tlName(k) + ' · ' + r[1].replace(/ \(.*$/, ''), from, v];
  }
  if (p[0] === 'pose' && p.length === 4) {
    const [, k, ph, j] = p; if (!okMove(k) || !TPH[ph] || !KEY_GROUP[j]) throw 'pose desconocida';
    const K = ATK[k]; if (ph === 'f' && !K.f) K.f = {}; const m = K[ph], rg = RANGE[j] || [-3.2, 3.2];
    const from = m[j] !== undefined ? m[j] : (ph === 'f' && K.s[j] !== undefined ? K.s[j] : 0);
    m[j] = clamp(num, rg[0], rg[1]); TL.edited[k] = 1;
    const jl = JOINTS[KEY_GROUP[j]][0] + ': ' + JOINTS[KEY_GROUP[j]][1].find(x => x[0] === j)[1].toLowerCase();
    return [tlName(k) + ' · ' + TPH[ph].toLowerCase() + ' · ' + jl, from, m[j]];
  }
  throw 'ruta desconocida';
}

/* ---------- guardar / cargar / deshacer ---------- */
function mjFoeDiff() { const o = {}; for (const t in ETYPES) for (const [f] of FOE_FIELDS) if (ETYPES[t][f] !== ORIG_FOES[t][f]) (o[t] = o[t] || {})[f] = ETYPES[t][f]; return o; }
function mjMjDiff() { const o = {}; for (const k in MJ_DEF) if (MJ[k] !== MJ_DEF[k]) o[k] = MJ[k]; return o; }
function mjStore() { try { localStorage.setItem('hm-mejoras', JSON.stringify({ v: 1, mj: mjMjDiff(), foes: mjFoeDiff(), hist: MEJ.hist.slice(0, 20) })); } catch (e) {} }
function mjAfter() {
  phaseStats(); try { syncSliders(); } catch (e) {} try { localStorage.setItem('pk-params3', JSON.stringify(PS)); } catch (e) {}
  if (!ARENA.on) ARENA.waves = MJ.waves;
  tlStore(); mjStore();
}
function mjLoad() {
  let o = null; try { o = JSON.parse(localStorage.getItem('hm-mejoras') || 'null'); } catch (e) {}
  if (!o || typeof o !== 'object') return;
  for (const [k, v] of Object.entries(o.mj || {})) if (k in MJ_DEF && typeof v === 'number' && isFinite(v)) { const r = MJ_FIELDS.find(x => x[0] === k); MJ[k] = r ? clamp(v, r[2], r[3]) : v; }
  for (const [t, fs] of Object.entries(o.foes || {})) if (ETYPES[t] && fs) for (const [f, v] of Object.entries(fs)) { const r = FOE_FIELDS.find(x => x[0] === f); if (r && typeof v === 'number' && isFinite(v)) ETYPES[t][f] = clamp(v, r[2], r[3]); }
  if (Array.isArray(o.hist)) MEJ.hist = o.hist.filter(h => h && typeof h.t === 'string').slice(0, 20);
  ARENA.waves = MJ.waves;
}
mjLoad();
function mjSnap() {
  const atk = {}, def = {}; for (const k of tlAll()) { atk[k] = ATK[k]; def[defKeyOf(k)] = ATKDEF[defKeyOf(k)]; }
  const foes = {}; for (const t in ETYPES) { foes[t] = {}; for (const [f] of FOE_FIELDS) foes[t][f] = ETYPES[t][f]; }
  return JSON.stringify({ ps: PS, tune: TUNE, mj: MJ, foes, atk, def, chain: FLOW_CHAIN, jug: JUG_CHAIN, edited: TL.edited });
}
function mjRestore(s) {
  const o = JSON.parse(s);
  Object.assign(PS, o.ps); Object.assign(TUNE, o.tune); Object.assign(MJ, o.mj);
  for (const t in o.foes) if (ETYPES[t]) Object.assign(ETYPES[t], o.foes[t]);
  for (const k in o.atk) ATK[k] = o.atk[k]; for (const k in o.def) ATKDEF[k] = o.def[k];
  FLOW_CHAIN.length = 0; FLOW_CHAIN.push(...o.chain); JUG_CHAIN.length = 0; JUG_CHAIN.push(...o.jug);
  for (const k in TL.edited) delete TL.edited[k]; Object.assign(TL.edited, o.edited);
  mjAfter();
}
function mjUndoStore() { try { localStorage.setItem('hm-mejoras-undo', JSON.stringify(MEJ.undo.slice(-6))); } catch (e) {} }
try { const u = JSON.parse(localStorage.getItem('hm-mejoras-undo') || '[]'); if (Array.isArray(u)) MEJ.undo = u.filter(x => typeof x === 'string'); } catch (e) {}
function mjUndo() {
  if (!MEJ.undo.length) { edStatus('No hay nada que deshacer'); return; }
  mjRestore(MEJ.undo.pop()); mjUndoStore(); edRender(); edStatus('Deshecho: volvió como estaba', 'ok');
}
function mjResetAll() {
  MEJ.undo.push(mjSnap()); mjUndoStore();
  Object.assign(PS, DEF); Object.assign(TUNE, TUNE_DEF); Object.assign(MJ, MJ_DEF);
  for (const t in ETYPES) Object.assign(ETYPES[t], ORIG_FOES[t]);
  for (const k of BASE_MOVES) { if (ORIG.atk[k]) ATK[k] = JSON.parse(JSON.stringify(ORIG.atk[k])); const d = defKeyOf(k); if (ORIG.def[d]) ATKDEF[d] = JSON.parse(JSON.stringify(ORIG.def[d])); delete TL.edited[k]; }
  FLOW_CHAIN.length = 0; FLOW_CHAIN.push(...ORIG.chain); JUG_CHAIN.length = 0; JUG_CHAIN.push(...ORIG.jug);
  try { localStorage.removeItem('pk-params3'); } catch (e) {}
  mjAfter(); edRender(); edStatus('Todo volvió a como venía (puedes deshacerlo con Deshacer)', 'ok');
}
function mjExport() {
  const mov = {}; for (const [k] of MOV_FIELDS) if (PS[k] !== DEF[k]) mov[k] = PS[k];
  return 'Human — mis cambios del Editor (pégalo en el chat con Claude para dejarlos fijos en el juego):\n' + JSON.stringify({ taller: tlSave(), mejoras: { mov, mundo: mjMjDiff(), enemigos: mjFoeDiff() } });
}


const mjEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* ---------- interfaz del editor ---------- */
const ED = { tab: 'golpes', move: 'cross', foe: 'bandido', editing: false, saveT: null, resetArm: 0, auto: true, slow: false };
const ED_TABS = [['golpes', 'Golpes'], ['combos', 'Combos'], ['lobo', 'Lobo'], ['enemigos', 'Enemigos'], ['camara', 'Cámara'], ['mov', 'Movimiento'], ['arena', 'Arena']];
const edF = (arr, k) => arr.find(r => r[0] === k);
const edMov = k => { const r = edF(MOV_FIELDS, k); return ['mov.' + k, r[1], r[2], r[3]]; };
const edTune = (k, lab) => { const r = edF(TUNE_FIELDS, k); return ['combate.' + k, lab || r[1], r[2], r[3]]; };
const edMj = (k, lab) => { const r = edF(MJ_FIELDS, k); return ['mundo.' + k, lab || r[1], r[2], r[3]]; };
const ED_ROWS = {
  lobo: () => [edMj('dogDist', 'Distancia al seguirte (menos = más pegado a ti)'), edMj('dogSpeed', 'Velocidad al seguirte'), edMj('dogVoice', 'Cuánto ladra (0 = nada · 1 = normal · 2 = el doble)')],
  camara: () => [edMj('camDist', 'Distancia de la cámara'), edMj('camFight', 'Distancia extra al pelear'), edMj('fov', 'Ángulo de visión (más = se ve más)'), edTune('shake', 'Temblor al golpear'), edMov('sens')],
  mov: () => [edMov('speed'), edMov('jump'), edMov('grav'), edMov('wr'), edTune('dodge'), edTune('lungeSp'), edTune('reach'), edTune('reachHi')],
  arena: () => [edMj('waves'), edMj('extraFoes'), edMj('monkDmg', 'Daño de tus golpes (×)'), edMj('monkHurt', 'Daño que recibes (× · 0 = invencible)'), edTune('tele'), edTune('agg'), edTune('stop'), edTune('rhythm'), edTune('rhythmMax')],
  enemigos: () => FOE_FIELDS.map(([f, l, a, b]) => ['enemigo.' + ED.foe + '.' + f, l, a, b]),
  golpes: () => [['vel.' + ED.move, 'Velocidad (100 % = como venía)', 50, 200]].concat(['dmg', 'reach', 'kb', 'stun', 'arc', 'drive', 'pre', 'snap', 'hold', 'hitAt', 'stopM', 'lunge'].map(f => { const r = edF(MJ_GOLPE, f); return ['golpe.' + ED.move + '.' + f, r[1], r[2], r[3]]; })),
};
const ED_POSE = [['alto', 'Más alto', 'Más bajo'], ['estira', 'Más estirado', 'Más doblado'], ['giro', 'Más giro de cadera', 'Menos giro'], ['incl', 'Más inclinado', 'Más erguido'], ['baja', 'Cuerpo más abajo', 'Cuerpo más arriba']];

function edBaseKey(k) { return TL.custom[k] ? TL.custom[k].base : k; }
function edBaseDur(k) { const d = ORIG.def[defKeyOf(edBaseKey(k))]; return d ? d.dur : (ATKDEF[defKeyOf(k)] || { dur: 0.4 }).dur; }
function edGet(path) {
  const p = path.split('.');
  if (p[0] === 'mov') return PS[p[1]]; if (p[0] === 'combate') return TUNE[p[1]]; if (p[0] === 'mundo') return MJ[p[1]];
  if (p[0] === 'enemigo') return ETYPES[p[1]][p[2]]; if (p[0] === 'golpe') return mjGolpeVal(p[1], p[2]);
  if (p[0] === 'vel') return Math.round(edBaseDur(p[1]) / ATKDEF[defKeyOf(p[1])].dur * 100);
}
function edDefault(path) {
  const p = path.split('.');
  if (p[0] === 'mov') return DEF[p[1]]; if (p[0] === 'combate') return TUNE_DEF[p[1]]; if (p[0] === 'mundo') return MJ_DEF[p[1]];
  if (p[0] === 'enemigo') return ORIG_FOES[p[1]][p[2]]; if (p[0] === 'vel') return 100;
  if (p[0] === 'golpe') { const k = p[1], r = edF(MJ_GOLPE, p[2]); if (TL.custom[k] || !r) return undefined; if (r[4] === 'atk') { const v = ORIG.atk[k] && ORIG.atk[k][p[2]]; return v !== undefined ? v : r[5]; } const D = ORIG.def[defKeyOf(k)] || {}; return D[p[2]] !== undefined ? D[p[2]] : MJ_DEF_HIT[p[2]]; }
}
function edStep(path, a, b) { const f = path.split('.').pop(); if (MJ_INT[f] || f === 'dmg' || path.startsWith('vel.') || (f === 'hp')) return 1; const s = (b - a) / 100; const m = Math.pow(10, Math.floor(Math.log10(s))); return +(Math.round(s / m) * m).toPrecision(2); }
const edFmt = (path, v) => path.startsWith('vel.') ? Math.round(v) + ' %' : String(mjN(v));
const edChanged = path => { const d = edDefault(path), v = edGet(path); return d !== undefined && Math.abs(v - d) > 1e-6; };

function edRowHTML([path, label, a, b]) {
  const v = edGet(path), st = edStep(path, a, b), ch = edChanged(path);
  return '<div class="edrow' + (ch ? ' ch' : '') + '" data-p="' + path + '"><div class="edlab"><span>' + mjEsc(label) + '</span><output>' + edFmt(path, v) + '</output><button type="button" class="edrs" data-rs="' + path + '" title="Como venía" aria-label="Volver a como venía"' + (ch ? '' : ' hidden') + '>↺</button></div>' +
    '<div class="edsl"><button type="button" class="edpm" data-pm="-1" aria-label="Menos">−</button><input type="range" min="' + a + '" max="' + b + '" step="' + st + '" value="' + v + '" aria-label="' + mjEsc(label) + '"><button type="button" class="edpm" data-pm="1" aria-label="Más">+</button></div></div>';
}
function edChips(list, cur, attr) { return '<div class="edchips">' + list.map(([k, n]) => '<button type="button" class="edchip' + (k === cur ? ' on' : '') + '" ' + attr + '="' + k + '">' + mjEsc(n) + '</button>').join('') + '</div>'; }
function edRender() {
  const body = $('#edBody'); if (!body || $('#editor').hidden) return;
  $('#edTabs').innerHTML = ED_TABS.map(([k, n]) => '<button type="button" class="edtab' + (k === ED.tab ? ' on' : '') + '" data-tab="' + k + '">' + n + '</button>').join('');
  let h = '';
  if (ED.tab === 'golpes') {
    if (!ATK[ED.move] || !ATKDEF[defKeyOf(ED.move)]) ED.move = 'cross';
    h += '<p class="edtip">Elige un golpe y muévelo a tu gusto. Al soltar se prueba solo contra el muñeco.</p>';
    h += edChips(tlAll().map(k => [k, tlName(k)]), ED.move, 'data-mv');
    h += '<div class="edtest"><button type="button" class="btn edgo" data-act="test">▶ Probar golpe</button><label><input type="checkbox" id="edAuto"' + (ED.auto ? ' checked' : '') + '> Probar al soltar</label><label><input type="checkbox" id="edSlow"' + (ED.slow ? ' checked' : '') + '> Cámara lenta</label></div>';
    h += '<div class="edsec">Forma del golpe</div><div class="edpose">' + ED_POSE.map(([k, a, b]) => '<button type="button" class="btn" data-pose="' + k + '" data-s="1">' + a + '</button><button type="button" class="btn" data-pose="' + k + '" data-s="-1">' + b + '</button>').join('') + '</div>';
    h += '<div class="edsec">Fuerza y tiempos</div>' + ED_ROWS.golpes().map(edRowHTML).join('');
  } else if (ED.tab === 'combos') {
    h += '<p class="edtip">El orden de los golpes al apretar Golpe seguido en el suelo, y los 3 golpes del combo en el aire.</p><div class="edsec">Combo en el suelo</div><div class="edcl">' +
      FLOW_CHAIN.map((k, i) => '<div class="edcm"><span>' + (i + 1) + '. ' + mjEsc(tlName(k)) + '</span><button type="button" data-cm="up:' + i + '" aria-label="Subir">↑</button><button type="button" data-cm="dn:' + i + '" aria-label="Bajar">↓</button><button type="button" data-cm="rm:' + i + '" aria-label="Quitar">✕</button></div>').join('') + '</div>' +
      '<div class="edtest"><select id="edAdd">' + tlAll().filter(k => !AIR_KINDS[k]).map(k => '<option value="' + k + '">' + mjEsc(tlName(k)) + '</option>').join('') + '</select><button type="button" class="btn" data-cm="add">Añadir al final</button><button type="button" class="btn edgo" data-cm="test">▶ Probar combo</button></div>' +
      '<div class="edsec">Combo en el aire (después del lanzador)</div><div class="edtest">' + [0, 1, 2].map(i => '<select data-jug="' + i + '">' + tlAll().map(k => '<option value="' + k + '"' + (JUG_CHAIN[i] === k ? ' selected' : '') + '>' + mjEsc(tlName(k)) + '</option>').join('') + '</select>').join('') + '</div>';
  } else if (ED.tab === 'enemigos') {
    h += edChips(Object.keys(ETYPES).map(t => [t, ETYPES[t].name]), ED.foe, 'data-foe') + ED_ROWS.enemigos().map(edRowHTML).join('');
  } else h += ED_ROWS[ED.tab]().map(edRowHTML).join('');
  body.innerHTML = h;
}
function edRefreshRow(path) {
  const row = document.querySelector('#edBody .edrow[data-p="' + path + '"]'); if (!row) return;
  const v = edGet(path), ch = edChanged(path); row.querySelector('output').textContent = edFmt(path, v); row.querySelector('input').value = v;
  row.classList.toggle('ch', ch); row.querySelector('.edrs').hidden = !ch;
}
function edStatus(txt, kind) { const s = $('#edSt'); if (!s) return; s.textContent = txt || ''; s.className = 'edst' + (kind ? ' ' + kind : ''); clearTimeout(edStatus.t); if (txt) edStatus.t = setTimeout(() => { s.textContent = ''; }, 3500); }
function edBegin() { if (!ED.editing) { MEJ.undo.push(mjSnap()); if (MEJ.undo.length > 40) MEJ.undo.shift(); ED.editing = true; } }
function edEnd() { ED.editing = false; }
function edSaveSoon() { clearTimeout(ED.saveT); ED.saveT = setTimeout(() => { mjAfter(); mjUndoStore(); edStatus('Guardado ✓', 'ok'); }, 450); }
function edApply(path, v) {
  edBegin();
  try { if (path.startsWith('vel.')) { const k = path.slice(4); mjSet('golpe.' + k + '.dur', edBaseDur(k) * 100 / clamp(v, 50, 200)); } else mjSet(path, v); }
  catch (e) { edStatus('No se pudo cambiar: ' + e, 'warn'); return; }
  if (path.startsWith('mov.')) phaseStats();
  edRefreshRow(path); edSaveSoon();
}
function edTest(k) {
  if (ARENA.on) { edStatus('Durante la arena no se puede usar el muñeco: termina la pelea y prueba', 'warn'); return; }
  if (TL.on || !ATK[k]) return; TL.move = k; TL.speed = ED.slow ? 0.45 : 1; tlTest();
}
function edLimb(k) { const e = EFF[k] || EFF[edBaseKey(k)] || 'hR'; return e === 'hL' ? ['L', 'arm'] : (e === 'kR' || e === 'fR') ? ['R', 'leg'] : e === 'h2' ? ['B', 'arm'] : ['R', 'arm']; }
function edPose(k, act, sg) {
  const K = ATK[k]; if (!K) return;
  edBegin(); const [side, limb] = edLimb(k), sides = side === 'B' ? ['L', 'R'] : [side], phs = ['s'].concat(K.f ? ['f'] : []);
  let n = 0;
  const add = (ph, j, d) => { const m = K[ph]; if (!m) return; const cur = m[j] !== undefined ? m[j] : (ph === 'f' && K.s[j] !== undefined ? K.s[j] : 0); mjSet('pose.' + k + '.' + ph + '.' + j, cur + d); n++; };
  const mul = (ph, j, f) => { const m = K[ph]; if (m && m[j] !== undefined && Math.abs(m[j]) > 0.02) { mjSet('pose.' + k + '.' + ph + '.' + j, m[j] * f); n++; } };
  if (act === 'alto') for (const ph of phs) for (const s of sides) add(ph, (limb === 'arm' ? 'sh' : 'th') + s, -0.18 * sg);
  else if (act === 'estira') for (const ph of phs) for (const s of sides) limb === 'arm' ? add(ph, 'el' + s, 0.25 * sg) : add(ph, 'kn' + s, -0.25 * sg);
  else if (act === 'giro') for (const ph of ['w'].concat(phs)) { mul(ph, 'pelY', 1 + 0.25 * sg); mul(ph, 'spY', 1 + 0.25 * sg); }
  else if (act === 'incl') for (const ph of phs) add(ph, 'spX', 0.1 * sg);
  else if (act === 'baja') for (const ph of ['w'].concat(phs)) add(ph, 'rootY', -0.05 * sg);
  edEnd();
  if (!n) { MEJ.undo.pop(); edStatus('Este golpe casi no usa esa parte del cuerpo', 'warn'); return; }
  edSaveSoon(); edStatus(tlName(k) + ': ' + edF(ED_POSE, act)[sg > 0 ? 1 : 2].toLowerCase(), 'ok');
  if (ED.auto) edTest(k);
}
function edChain(op) {
  const [cmd, si] = op.split(':'), i = +si;
  if (cmd === 'test') { if (ARENA.on) { edStatus('Durante la arena no se puede usar el muñeco', 'warn'); return; } TL.speed = ED.slow ? 0.45 : 1; tlChainTest(); return; }
  edBegin();
  if (cmd === 'add') { const k = $('#edAdd').value; if (FLOW_CHAIN.length < 30 && ATK[k]) FLOW_CHAIN.push(k); }
  else if (cmd === 'rm') { if (FLOW_CHAIN.length > 2) FLOW_CHAIN.splice(i, 1); else edStatus('El combo necesita al menos 2 golpes', 'warn'); }
  else if (cmd === 'up' && i > 0) FLOW_CHAIN.splice(i - 1, 0, FLOW_CHAIN.splice(i, 1)[0]);
  else if (cmd === 'dn' && i < FLOW_CHAIN.length - 1) FLOW_CHAIN.splice(i + 1, 0, FLOW_CHAIN.splice(i, 1)[0]);
  edEnd(); edSaveSoon(); edRender();
}
function edFit() {                               // tamaño según lo que de verdad se ve en pantalla (no depende de vh)
  const el = $('#editor'); if (!el || el.hidden) return;
  const vv = window.visualViewport, H = Math.round(vv ? vv.height : innerHeight), W = Math.round(vv ? vv.width : innerWidth), land = W > H;
  el.classList.toggle('land', land); el.style.maxHeight = Math.max(200, Math.round(land ? H - 12 : Math.min(H * 0.5, 470))) + 'px';
}
addEventListener('resize', edFit); if (window.visualViewport) visualViewport.addEventListener('resize', edFit);
function edOpen() {
  if (TL.on) tallerClose();
  for (const id of ['#panel', '#prog', '#notes', '#petsPanel', '#movesPanel']) { const p = $(id); if (p) p.hidden = true; }
  $('#editor').hidden = false; ED.open = true; document.documentElement.classList.add('ed-on'); edFit(); edRender(); $('#edBody').scrollTop = 0; flash('Editor abierto', '#9ffff2');
}
function edClose() { $('#editor').hidden = true; ED.open = false; document.documentElement.classList.remove('ed-on'); clearTimeout(ED.saveT); mjAfter(); mjUndoStore(); ED.resetArm = 0; $('#edReset').textContent = 'Volver al original'; }
{
  const toggle = () => { if ($('#editor').hidden) edOpen(); else edClose(); };
  $('#bEditor').addEventListener('click', toggle);
  const alt = $('#bEditor2'); if (alt) alt.addEventListener('click', () => { const p = $('#panel'); if (p) p.hidden = true; edOpen(); });
  $('#edClose').addEventListener('click', edClose);
  const body = $('#edBody');
  $('#edTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; ED.tab = b.dataset.tab; edRender(); body.scrollTop = 0; });
  body.addEventListener('input', e => { const t = e.target; if (t.type !== 'range') return; edApply(t.closest('.edrow').dataset.p, +t.value); });
  body.addEventListener('change', e => {
    const t = e.target;
    if (t.type === 'range') { edEnd(); if (ED.tab === 'golpes' && ED.auto) edTest(ED.move); }
    else if (t.id === 'edAuto') ED.auto = t.checked; else if (t.id === 'edSlow') ED.slow = t.checked;
    else if (t.dataset.jug !== undefined) { edBegin(); JUG_CHAIN[+t.dataset.jug] = t.value; edEnd(); edSaveSoon(); }
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mv) { ED.move = b.dataset.mv; edRender(); if (ED.auto) edTest(ED.move); }
    else if (b.dataset.foe) { ED.foe = b.dataset.foe; edRender(); }
    else if (b.dataset.pm) { const row = b.closest('.edrow'), inp = row.querySelector('input'), p = row.dataset.p; const st = +inp.step, big = Math.max(st, Math.round((+inp.max - +inp.min) / 40 / st) * st); edApply(p, clamp(+inp.value + (+b.dataset.pm) * big, +inp.min, +inp.max)); edEnd(); if (ED.tab === 'golpes' && ED.auto) edTest(ED.move); }
    else if (b.dataset.rs) { const p = b.dataset.rs, d = edDefault(p); if (d !== undefined) { edApply(p, d); edEnd(); } }
    else if (b.dataset.pose) edPose(ED.move, b.dataset.pose, +b.dataset.s);
    else if (b.dataset.cm) edChain(b.dataset.cm);
    else if (b.dataset.act === 'test') edTest(ED.move);
  });
  $('#edUndo').addEventListener('click', () => { edEnd(); mjUndo(); });
  $('#edReset').addEventListener('click', e => {
    if (!ED.resetArm) { ED.resetArm = 1; e.currentTarget.textContent = 'Toca otra vez para confirmar'; setTimeout(() => { ED.resetArm = 0; const b = $('#edReset'); if (b) b.textContent = 'Volver al original'; }, 3000); return; }
    ED.resetArm = 0; e.currentTarget.textContent = 'Volver al original'; mjResetAll();
  });
  $('#edCopy').addEventListener('click', async () => {
    const txt = mjExport(); let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (err) { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (_) {} t.remove(); }
    edStatus(ok ? 'Copiado: pégalo en el chat con Claude para dejarlo fijo en el juego' : 'No se pudo copiar', ok ? 'ok' : 'warn');
  });
  addEventListener('keydown', e => { if (e.code === 'Escape' && !$('#editor').hidden) edClose(); });
}


/* ---------- toque robusto para botones ----------
   En algunos celulares (o dentro de la app) el "click" de los botones no llega.
   Al levantar el dedo sobre un botón (sin haber arrastrado), lo activamos nosotros
   y descartamos el click nativo repetido si después igual llega. */
{
  const T = { x: 0, y: 0, b: null, synth: null, t: 0 };
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; T.b = e.target.closest && e.target.closest('button, summary'); T.x = e.clientX; T.y = e.clientY; }, true);
  addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse') return; const b = e.target.closest && e.target.closest('button, summary');
    if (!b || b !== T.b || b.disabled || Math.hypot(e.clientX - T.x, e.clientY - T.y) > 12) { T.b = null; return; }
    T.b = null; T.synth = b; T.t = performance.now(); T.ux = e.clientX; T.uy = e.clientY; b.click();
  }, true);
  addEventListener('click', e => {
    if (!e.isTrusted || !T.synth) return;
    // el click nativo que llega después del nuestro se descarta aunque el botón ya se haya redibujado
    if (performance.now() - T.t < 700 && Math.hypot(e.clientX - T.ux, e.clientY - T.uy) < 40) { e.stopImmediatePropagation(); e.preventDefault(); }
    T.synth = null;
  }, true);
}
{ const b = $('#bEdT'); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); });
  b.addEventListener('pointerup', e => { e.preventDefault(); b.classList.remove('down'); if ($('#editor').hidden) edOpen(); else edClose(); });
  b.addEventListener('pointercancel', () => b.classList.remove('down')); }
