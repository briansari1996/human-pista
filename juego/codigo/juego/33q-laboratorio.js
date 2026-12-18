try {   // Laboratorio de movimiento (Tanda 1): una pista en el cielo para probar animaciones sin jugar la historia
/* · Botón «🧪 Laboratorio» en la pantalla de inicio y en Ajustes; también ?lab=1 en la dirección (lo usa el Creator).
   · Pista flotante a 20 m de altura y 260 m al norte, fuera del anillo del mundo y tras la niebla (el suelo del juego ignora cajas sobre 40 m): carril de carrera de 60 m, escalera, vallas, cornisa para trepar,
     muro largo para correr por la pared y un hueco con una plataforma al otro lado. Si caes, vuelves al inicio.
   · Barra: Antes/Después (motor de animación), cámara lenta ×1 · ×½ · ×¼, cámara libre o de lado, Niño/Lobo,
     Notas (catálogo de movimientos con 1–5 estrellas, se copian para pegarlas en el chat) y Salir. */
const LAB = (() => {
  const Y = 20, Z0 = 260, X0 = 0, S = { on: false, slow: 1, side: false, kk: 1, back: null };
  const MOVS = [['caminar', 'Caminar'], ['trotar', 'Trotar'], ['correr', 'Correr'], ['arrancar', 'Arrancar y frenar'], ['girar', 'Girar'], ['saltar', 'Saltar'], ['aterrizar', 'Aterrizar'],
    ['escalones', 'Escalones'], ['trepar', 'Trepar'], ['pared', 'Correr por la pared'], ['rodar', 'Rodar y esquivar'], ['golpes', 'Golpes'], ['reposo', 'Quieto (reposo)'],
    ['ninja', 'Anclaje ninja (árboles y muros)'], ['columpio', 'Columpio en barras'], ['vertical', 'Carrera vertical por troncos'], ['picada', 'Picada desde el anclaje'], ['libre', 'Carrera libre'], ['preciso', 'Salto preciso (punto)'], ['doble', 'Doble salto'], ['equilibrio', 'Postes y viga'], ['agarre', 'Agarre al borde'], ['caidas', 'Aterrizajes (rodilla, rodada, héroe)'],
    ['lobo_andar', 'Lobo: andar'], ['lobo_trote', 'Lobo: trote'], ['lobo_galope', 'Lobo: galope'], ['lobo_salto', 'Lobo: salto']].filter(m => !(self.HM_PISTA && m[0] === 'golpes'));   // Modo Pista: sin golpes en las notas
  const say = t => { try { flash(t, '#f2c14e'); } catch (e) {} };
  let built = false; const LBOX = [];
  function box(x, y, z, w, h, d, c) { const b = addBox(X0 + x, Y + y, Z0 + z, w, h, d, c); b.lab = 1; LBOX.push(b); return b; }
  function build() {
    if (built) return; built = true;
    const G = 0x5a6478, G2 = 0x6c7890, W = 0x8a7a68, R = 0xb3382c;
    box(0, -1, 30, 26, 1, 66, G);                                       // piso principal (z -3 a 63)
    for (let i = 0; i < 12; i++) box(0, -0.99, -2 + i * 5.5, 2.4, 0.01, 0.12, 0xf2c14e);   // marcas cada 5,5 m en el carril central (para medir zancadas)
    for (let i = 0; i < 6; i++) box(-7, 0, 8 + i * 0.6, 4, 0.22 * (i + 1), 0.6, G2);          // escalera que sube…
    box(-7, 0, 12.6 + 2, 4, 1.32, 4, G2);                                                       // …descanso arriba…
    for (let i = 0; i < 6; i++) box(-7, 0, 17.2 + i * 0.6, 4, 0.22 * (6 - i), 0.6, G2);        // …y baja
    for (let i = 0; i < 5; i++) box(7, 0, 10 + i * 6, 3.6, 0.5, 0.25, W);                      // vallas bajas (saltarlas o pasarlas apoyando las manos)
    box(7, 0, 44, 4, 1.35, 3, G2); box(7, 0, 50, 4, 2.2, 3, G2);                                // cornisas para trepar (1,35 m y 2,2 m)
    box(12.6, 0, 30, 0.8, 4.5, 40, W);                                                           // muro largo: correr por la pared
    box(-12.6, 0, 30, 0.8, 1, 66, G); box(0, 0, -3.2, 26, 1, 0.6, G);                          // barandas para no caerse
    box(0, -1, 70, 12, 1, 8, R);                                                                 // hueco de 3,5 m y plataforma roja del otro lado
    box(-6.5, -1, 66.5, 1, 1, 1, G); box(6.5, -1, 66.5, 1, 1, 1, G);
    // Tanda 3 · circuito de parkour en el carril izquierdo (sobre el piso): bajo → medio → alto → postes → viga
    const C = 0x7d6a9a, PO = 0xa58a5c;
    box(-7, 0, 26, 3, 0.6, 0.4, W);                                     // bajo (vault)
    box(-7, 0, 30, 3, 1.1, 0.5, W);                                     // medio (kong)
    box(-7, 0, 35, 4, 2.0, 3, C);                                       // alto (subir corriendo)
    box(-7, 0, 40.5, 0.5, 1.0, 0.5, PO); box(-7, 0, 43.1, 0.5, 1.3, 0.5, PO); box(-7, 0, 45.7, 0.5, 1.6, 0.5, PO);   // postes: saltos precisos
    box(-7, 0, 52.5, 0.4, 0.9, 8, PO);                                  // viga angosta: equilibrio
    box(-3.2, 0, 52, 0.8, 4.5, 10, W);                                  // muro en el carril: correr por la pared desde la viga
    // circuito de huecos detrás de la plataforma roja (si caes, vuelves a la plataforma roja)
    box(0, -1, 79.5, 3, 1, 3, G2);                                      // hueco de 4 m
    box(0, -1.4, 84, 0.5, 2, 0.5, PO); box(0, -0.9, 87, 0.5, 2, 0.5, PO);   // dos postes (0,6 y 1,1 m)
    box(0, -0.6, 92, 4, 1, 4, G2);                                      // plataforma
    box(0, -0.6, 98.5, 0.4, 1, 7, PO);                                  // viga sobre el vacío
    box(0, -1, 107, 6, 1, 6, 0xf2c14e);                                 // meta dorada
    // Tanda 4 · bosque ninja (carril derecho, z 38–62): troncos en zigzag para anclarse y saltar de árbol en árbol
    // Tanda 4.2 · barras para columpiarse (carril central, en alto: se pasa por debajo caminando)
    [47, 50.5, 54].forEach(z => { const b = box(0, 2.3, z, 4, 0.12, 0.12, 0xd9c48a); b.bar = true; });
    box(-1.6, 0, 44.5, 3.2, 1.1, 1.2, W);                               // un cajón para saltar a la primera barra
    [[3.5, 38, 6], [9, 42.5, 6.5], [3.5, 47, 7], [9.5, 51.5, 6], [4, 56, 7.5], [9, 60.5, 6.5]].forEach(([x, z, h]) => { const b = box(x, 0, z, 0.62, h, 0.62, 0x5c4232); b.tree = true; });
  }
  const P0 = () => new V3(X0, Y + 0.05, Z0 + 2);
  const START = () => { try { if (self.HM_LAB_START) { const p = self.HM_LAB_START(); if (p) return p; } } catch (e) {} return P0(); };   // mapa desde cero: empieza en la sala de pruebas (42)
  function put(p) {
    pl.pos.copy(p); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.face = 0; pl.ground = true; try { setState('idle'); } catch (e) {}
    try { cam.cur.set(p.x, p.y + 1.5, p.z); cam.yaw = Math.PI; cam.pitch = 0.28; } catch (e) {}
    try { const D = wolf(); if (D && D.pos) { D.pos.set(p.x + 1.6, p.y, p.z + 0.8); if (D.vel) D.vel.set(0, 0, 0); } } catch (e) {}
  }
  function enter() {
    if (!self.HM_SOLO_SALA) build(); if (!S.on) S.back = pl.pos.clone(); S.on = true; put(START()); ui(); if (!self.HM_SOLO_SALA) say('Laboratorio de movimiento');
  }
  // en el Laboratorio el lobo siempre se puede manejar (aunque en la historia todavía no confíe en ti); al salir vuelve todo como estaba
  function labWolf() {
    const D = PETS.find(p => p.dog); if (!D || self.HMX.HMC.on) return;
    if (!S.wb) S.wb = { tamed: D.tamed, inWorld: D.inWorld }; D.tamed = true; D.inWorld = true; D.carried = false;
    if (D.pos.distanceTo(pl.pos) > 6) D.pos.set(pl.pos.x + 1.2, pl.pos.y, pl.pos.z - 0.5);
  }
  function exit() { try { if (self.HMX.HMC.on) self.HMX.swap(false); const D = PETS.find(p => p.dog); if (D && S.wb) { D.tamed = S.wb.tamed; D.inWorld = S.wb.inWorld; } S.wb = null; } catch (e) {}
    S.on = false; S.slow = 1; S.side = false; if (S.back) put(S.back); ui(); }
  // cámara lenta sin romper la del combate: la del juego sigue su curso y encima se multiplica la del Laboratorio
  try { const ss0 = slowStep; slowStep = function (dt) { SLOWM.k = S.kk; ss0(dt); S.kk = SLOWM.k; SLOWM.k = S.kk * (S.on ? S.slow : 1); }; } catch (e) {}
  function frame(dt) {
    if (!S.on) return;
    if (pl.ground && pl.pos.z > Z0 + 66 && pl.pos.y > Y - 1.2) S.ck = 1;                 // ya llegó a la plataforma roja: si cae, vuelve ahí
    if (pl.ground && pl.pos.z < Z0 + 63) S.ck = 0;
    if (pl.pos.y < Y - 8 && self.HM_SOLO_SALA) { put(START()); say('De vuelta a la sala'); }
    else if (pl.pos.y < Y - 8) { if (S.ck) { put(new V3(X0, Y + 0.05, Z0 + 72)); say('De vuelta a la plataforma roja'); } else { put(P0()); say('De vuelta al inicio'); } }   // te caíste
    if (S.side) { try { const want = pl.face + Math.PI / 2; let d = want - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 5); } catch (e) {} }
  }
  /* ---------- notas ---------- */
  const NK = 'hm-lab-notas';
  const notas = () => { try { return JSON.parse(localStorage.getItem(NK) || '{}'); } catch (e) { return {}; } };
  const setNota = (k, v) => { const n = notas(); n[k] = v; try { localStorage.setItem(NK, JSON.stringify(n)); } catch (e) {} };
  /* ---------- barra ---------- */
  const css = document.createElement('style');
  css.textContent = `#labBar{position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top,0px));z-index:60;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:calc(100vw - 20px);padding:6px;border-radius:14px;background:rgba(14,12,22,.82);border:1px solid rgba(242,193,78,.35);font:600 13px/1 system-ui,sans-serif;color:#ece6da}
#labBar[hidden]{display:none!important}#labBar b{align-self:center;padding:0 6px;color:#f2c14e;letter-spacing:.06em}
#labBar button{all:unset;cursor:pointer;padding:8px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.18);white-space:nowrap}
#labBar button.on{background:#f2c14e;color:#15121c;border-color:#f2c14e}
#labNotes{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));z-index:61;width:min(420px,calc(100vw - 20px));max-height:70vh;overflow:auto;padding:12px;border-radius:14px;background:rgba(14,12,22,.94);border:1px solid rgba(242,193,78,.35);color:#ece6da;font:14px system-ui,sans-serif}
#labNotes[hidden]{display:none!important}#labNotes .r{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.08)}
#labNotes .st button{all:unset;cursor:pointer;font-size:20px;padding:0 2px;color:#5a5466}#labNotes .st button.y{color:#f2c14e}#labNotes .ft{display:flex;gap:8px;margin-top:10px}#labNotes .ft button{all:unset;cursor:pointer;padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2)}`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'labBar'; bar.hidden = true; document.body.appendChild(bar);
  const nb = document.createElement('div'); nb.id = 'labNotes'; nb.hidden = true; document.body.appendChild(nb);
  function ui() {
    bar.hidden = !S.on; if (!S.on) { nb.hidden = true; return; }
    const mot = self.HM_MOTOR ? HM_MOTOR.on : true;
    bar.innerHTML = '<b>LAB</b>' +
      `<button data-a="mot" class="${mot ? 'on' : ''}">${mot ? 'Motor nuevo' : 'Antes'}</button>` +
      [1, 0.5, 0.25].map(v => `<button data-a="slow" data-v="${v}" class="${S.slow === v ? 'on' : ''}">×${v === 1 ? '1' : v === 0.5 ? '½' : '¼'}</button>`).join('') +
      `<button data-a="cam" class="${S.side ? 'on' : ''}">${S.side ? 'Cámara de lado' : 'Cámara libre'}</button>` +
      (self.HM_PK ? `<button data-a="lect" class="${HM_PK.CFG.labels ? 'on' : ''}">Lectura</button><button data-a="libre" class="${HM_PK.CFG.fr ? 'on' : ''}">${HM_PK.CFG.fr ? 'Libre auto' : 'Libre no'}</button>` : '') +
      '<button data-a="who">Niño / Lobo</button><button data-a="ini">Al inicio</button><button data-a="notas">Notas</button><button data-a="exit">Salir</button>';
  }
  function notesUI() {
    const n = notas();
    nb.innerHTML = '<div style="font-weight:700;margin-bottom:6px">Notas de los movimientos (1 a 5)</div>' +
      MOVS.map(([k, t]) => `<div class="r"><span>${t}</span><span class="st">${[1, 2, 3, 4, 5].map(v => `<button data-k="${k}" data-v="${v}" class="${(n[k] || 0) >= v ? 'y' : ''}">★</button>`).join('')}</span></div>`).join('') +
      '<div class="ft"><button data-a="copy">Copiar para el chat</button><button data-a="close">Cerrar</button></div><div id="labCp" style="margin-top:8px;font-size:12px;opacity:.75"></div>';
  }
  function texto() { const n = notas(), m = self.HM_MOTOR ? HM_MOTOR.stats() : {}; return 'Notas del Laboratorio (motor ' + (m.on ? 'nuevo' : 'apagado') + '):\n' + MOVS.map(([k, t]) => '· ' + t + ': ' + (n[k] ? '★'.repeat(n[k]) + ' (' + n[k] + '/5)' : 'sin nota')).join('\n'); }
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (a === 'mot' && self.HM_MOTOR) { HM_MOTOR.setOn(!HM_MOTOR.on); say(HM_MOTOR.on ? 'Motor nuevo' : 'Animación de antes'); }
    if (a === 'slow') S.slow = +b.dataset.v;
    if (a === 'cam') S.side = !S.side;
    if (a === 'who') { try { labWolf(); self.HMX.swap(); } catch (er) {} }
    if (a === 'lect' && self.HM_PK) { HM_PK.CFG.labels = !HM_PK.CFG.labels; say(HM_PK.CFG.labels ? 'Lectura de obstáculos' : 'Sin etiquetas'); }
    if (a === 'libre' && self.HM_PK) { HM_PK.setCfg('fr', !HM_PK.CFG.fr); say(HM_PK.CFG.fr ? 'Carrera libre automática' : 'Carrera libre apagada'); }
    if (a === 'ini') put(START());
    if (a === 'notas') { nb.hidden = !nb.hidden; if (!nb.hidden) notesUI(); }
    if (a === 'exit') exit();
    ui(); try { canvas.focus({ preventScroll: true }); } catch (er) {}
  });
  nb.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { setNota(b.dataset.k, +b.dataset.v); notesUI(); return; }
    if (b.dataset.a === 'close') nb.hidden = true;
    if (b.dataset.a === 'copy') { const t = texto(); const done = ok => { const c = document.getElementById('labCp'); if (c) c.textContent = ok ? 'Copiado. Pégalo en el chat.' : t; }; try { navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); } catch (er) { done(false); } }
  });
  /* ---------- botones de entrada ---------- */
  function start() { const sk = document.getElementById('stSkip'), it = document.getElementById('stIntro'); if (it && !it.hidden && sk) sk.click(); setTimeout(enter, 250); }
  { const sk = document.getElementById('stSkip'); if (sk) { sk.hidden = false; sk.textContent = 'Saltar el prólogo'; }
    const it = document.querySelector('#stIntro .in'); if (it && sk) { const lb = document.createElement('button'); lb.className = 'btn'; lb.id = 'stLab'; lb.type = 'button'; lb.textContent = '🧪 Laboratorio de movimiento'; lb.addEventListener('click', start); sk.after(lb); } }
  function setUI() { const P = document.getElementById('panel'); if (!P || document.getElementById('labGo')) return; const b = document.createElement('button'); b.id = 'labGo'; b.className = 'btn'; b.type = 'button'; b.textContent = '🧪 Laboratorio de movimiento'; b.style.cssText = 'margin:8px 0;width:100%'; b.addEventListener('click', () => { enter(); try { document.getElementById('panel').hidden = true; } catch (e) {} }); P.appendChild(b); }
  setTimeout(setUI, 500);
  try { if (/[?&]lab=1/.test(location.search)) setTimeout(start, 600); } catch (e) {}
  return { labWolf, enter, exit, frame, S, notas, texto };
})();
self.HM_LAB = LAB;
const prevFLab = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevFLab) prevFLab(dt, now); try { LAB.frame(dt); } catch (e) {} };
} catch (e) { console.error('Laboratorio', e); }
