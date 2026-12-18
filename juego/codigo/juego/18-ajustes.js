/* ---------- ajustes ---------- */
const sliders = [['sSpeed', 'oSpeed', 'speed', v => v + ' m/s'], ['sJump', 'oJump', 'jump', v => v.toFixed(1)], ['sGrav', 'oGrav', 'grav', v => v + ' m/s²'], ['sWr', 'oWr', 'wr', v => v.toFixed(1) + ' s'], ['sSens', 'oSens', 'sens', v => v.toFixed(1) + '×']];
function syncSliders() { for (const [s, o, key, f] of sliders) { $('#' + s).value = PS[key]; $('#' + o).textContent = f(+PS[key]); } phaseStats(); }
for (const [s, o, key, f] of sliders) {
  $('#' + s).addEventListener('input', e => { PS[key] = +e.target.value; $('#' + o).textContent = f(PS[key]); phaseStats(); try { localStorage.setItem('pk-params3', JSON.stringify(PS)); } catch (_) {} });
}
syncSliders();
$('#bTune').addEventListener('click', () => { const p = $('#panel'); p.hidden = !p.hidden; $('#prog').hidden = true; $('#notes').hidden = true; $('#bTune').setAttribute('aria-expanded', String(!p.hidden)); });
// progreso de cada punto según la visión del juego (lo actualizamos juntos en cada revisión; null = sin evaluar)
const PROGRESS = [
  ['Correr y caminar', 90],
  ['Saltos', null],
  ['Parkour sobre obstáculos', null],
  ['Paredes', null],
  ['Deslizar y esquivar', null],
  ['Reposo', null],
  ['Acrobacias', null],
  ['Mascotas', 75],
  ['Poderes de energía', null],
  ['Combate: golpes, combos y combo aéreo', 72],
  ['Combate: animación y contacto de los golpes', 70],
  ['Lobo: compañero en combate', 55],
  ['Taller de movimientos', 78],
  ['Combate: fluidez y agilidad', 55],
  ['Combate: señales del sentido del todo', 60],
  ['Combate: contra y esquiva', 60],
  ['Combate: remates', 55],
  ['Combate: poderes del todo', 35],
  ['Combate: enemigos', 50],
  ['Combate: mascotas', 35],
  ['Combate: sensación de impacto', 55],
];
$('#progList').innerHTML = PROGRESS.map(([n, v]) => '<div class="pitem"><div class="pl">' + n + (v == null ? '<span class="na">sin evaluar</span>' : '<span>' + v + ' %</span>') + '</div><div class="pbar"><i style="width:' + (v || 0) + '%"></i></div></div>').join('');
$('#bSnd').textContent = 'Sonido: ' + (SFX.on ? 'sí' : 'no');
$('#bTestLv').addEventListener('click', () => { testLevelUp(); canvas.focus(); });
$('#bTestEn').addEventListener('click', () => { spiritAdd(100); canvas.focus(); });
$('#bTestRain').addEventListener('click', () => { RAIN.force = !(RAIN.force === true || (RAIN.force === null && RAIN.want > 0)); $('#bTestRain').textContent = RAIN.force ? 'Prueba: parar la lluvia' : 'Prueba: lluvia'; if (!RAIN.force) { RAIN.force = null; RAIN.durT = 0; RAIN.nextT = 300; } canvas.focus(); });
$('#bTestNeed').addEventListener('click', () => { for (const P of PETS) if (P.need) { P.need.food = 0.2; P.need.clean = 0.3; P.routineCd = 0; } canvas.focus(); });
$('#bPath').addEventListener('click', () => { showPetPaths = !showPetPaths; $('#bPath').textContent = 'Rutas de mascotas: ' + (showPetPaths ? 'sí' : 'no'); });
$('#bSnd').addEventListener('click', () => { SFX.on = !SFX.on; sfxInit(); $('#bSnd').textContent = 'Sonido: ' + (SFX.on ? 'sí' : 'no'); try { localStorage.setItem('pk-sfx', SFX.on ? '1' : '0'); } catch (e) {} });
let NOTES = []; try { NOTES = JSON.parse(localStorage.getItem('pk-notes') || '[]') || []; } catch (e) {}
let noteCtx = '';
function noteContext() {
  const hs = Math.hypot(pl.vel.x, pl.vel.z), mode = hs < 0.3 ? 'quieto' : hs < 2.6 ? 'caminando' : hs < 5 ? 'trotando' : 'corriendo';
  return (LABEL[pl.state] || pl.state) + (hs < 0.3 ? '' : ' · ' + mode + ' a ' + hs.toFixed(1) + ' m/s') + (pl.guard ? ' · en guardia' : '') + (AN.fat > 0.4 ? ' · cansado' : '') + ' · ' + PETS.map(p => (p.petName ? p.petName + ' (' + p.noun + ')' : p.noun) + ' ' + petMoodWord(p)).join(', ');
}
function drawNotes() { $('#noteList').innerHTML = NOTES.map(n => '<li>' + n.t.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])) + '<small>' + n.c + '</small></li>').join(''); }
drawNotes();
$('#bNote').addEventListener('click', () => { const p = $('#notes'); p.hidden = !p.hidden; $('#panel').hidden = true; $('#prog').hidden = true; noteCtx = noteContext(); $('#noteMsg').textContent = 'Momento: ' + noteCtx; if (!p.hidden) $('#noteTxt').focus(); });
$('#noteSave').addEventListener('click', () => { const t = $('#noteTxt').value.trim(); if (!t) { $('#noteMsg').textContent = 'Escribe algo antes de guardar.'; return; } NOTES.push({ t, c: noteCtx || noteContext() }); try { localStorage.setItem('pk-notes', JSON.stringify(NOTES)); } catch (e) {} $('#noteTxt').value = ''; drawNotes(); $('#noteMsg').textContent = 'Nota guardada (' + NOTES.length + ').'; });
$('#noteCopy').addEventListener('click', () => { const txt = NOTES.map((n, i) => (i + 1) + '. ' + n.t + ' (' + n.c + ')').join('\n'); if (!txt) { $('#noteMsg').textContent = 'Todavía no hay notas.'; return; }
  const done = () => { $('#noteMsg').textContent = 'Notas copiadas: pégalas en el chat.'; };
  try { navigator.clipboard.writeText(txt).then(done, () => { $('#noteTxt').value = txt; $('#noteTxt').select(); $('#noteMsg').textContent = 'Copia el texto seleccionado.'; }); } catch (e) { $('#noteTxt').value = txt; $('#noteTxt').select(); } });
$('#noteClear').addEventListener('click', () => { if ($('#noteClear').dataset.sure) { NOTES = []; try { localStorage.removeItem('pk-notes'); } catch (e) {} drawNotes(); delete $('#noteClear').dataset.sure; $('#noteClear').textContent = 'Borrar'; $('#noteMsg').textContent = 'Notas borradas.'; } else { $('#noteClear').dataset.sure = '1'; $('#noteClear').textContent = '¿Seguro?'; } });
$('#bPets').addEventListener('click', () => { const p = $('#petsPanel'); p.hidden = !p.hidden; $('#panel').hidden = true; $('#prog').hidden = true; $('#notes').hidden = true; $('#bPets').setAttribute('aria-expanded', String(!p.hidden)); if (!p.hidden) drawPetPanel(); });
for (const id of ['#bTune', '#bProg', '#bNote']) $(id).addEventListener('click', () => { $('#petsPanel').hidden = true; $('#bPets').setAttribute('aria-expanded', 'false'); });
$('#bProg').addEventListener('click', () => { const p = $('#prog'); p.hidden = !p.hidden; $('#panel').hidden = true; $('#notes').hidden = true; $('#bProg').setAttribute('aria-expanded', String(!p.hidden)); });
$('#bDefaults').addEventListener('click', () => { Object.assign(PS, DEF); syncSliders(); try { localStorage.removeItem('pk-params3'); } catch (_) {} });
$('#bReset').addEventListener('click', () => { resetRun(); canvas.focus(); });
$('#bAgain').addEventListener('click', () => { resetRun(); canvas.focus(); });
