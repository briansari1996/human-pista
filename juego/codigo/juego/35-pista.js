try {   // Modo Pista (nov 2026): solo personajes, habilidades y movimientos en una pista limpia
/* Qué hace (sin borrar nada del código del mundo, la historia ni el combate: queda listo para volver a encenderlo):
   · La pantalla de inicio es una sola: «Entrar a la pista». Se salta el prólogo y entras directo al Laboratorio.
   · Saca de la escena todo lo que armaron los módulos del mundo (marcado por 03p-pista-marca) y deja en la lista de
     choques solo el piso y las piezas de la pista: menos dibujo y menos cálculo.
   · Sin combate: sin enemigos, sin sombras, sin muñeco de práctica, sin golpes ni poderes de pelea.
   · Historia en pausa: sin narración, sin objetivos, sin luz interior que se gaste, sin focos, fauna, misiones ni mapa.
   · Todas las habilidades de movimiento al máximo (niño y lobo) y el lobo siempre de tu lado, para probar todo de una. */
if (self.HM_PISTA) (() => {
  const ST = self.HM_PISTA_ST || {}, html = document.documentElement; html.classList.add('pista');
  const wolfP = () => PETS.find(p => p.dog);
  /* ---------- 1 · fuera el mundo ---------- */
  function sweep() {
    let n = 0;
    for (const o of scene.children.slice()) {
      const u = o.userData || {};
      if (!u.pistaMundo || o.isSprite || o.isPoints || (!o.visible && !o.isLight)) continue;   // los efectos (chispas, partículas) y lo que está guardado invisible se quedan
      scene.remove(o); n++;
    }
    return n;
  }
  function prune() {   // choques: solo el piso base y la pista
    const keep = boxes.filter(b => b.id === 0 || b.lab);
    if (keep.length !== boxes.length) { boxes.length = 0; for (const b of keep) boxes.push(b); }
  }
  // lo que el Creator arma después de cargar (objetos, vegetación, terreno) no queda marcado: al entrar a la pista se saca
  // todo lo sólido (con sombra, o vegetación por instancias) que siga en la zona del mundo viejo (la pista está a 260 m al norte)
  function sweepOld() {
    let n = 0; const solid = o => { let s = false; o.traverse(m => { if (m.isMesh && (m.castShadow || m.receiveShadow)) s = true; }); return s; };
    for (const o of scene.children.slice()) {
      if (o === sky || o.isLight || o.isCamera || o.isSprite || o.isPoints || !o.visible || o.userData.noCull) continue;
      if (Math.abs(o.position.x) > 200 || o.position.z > 200) continue;
      if (PETS.some(p => p.g === o) || o === model) continue;
      if (o.isInstancedMesh || solid(o)) { scene.remove(o); n++; }
    }
    return n;
  }
  let swept = sweep();   // una sola vez, al cargar: antes de que 33f junte mallas (1,5 s)
  /* ---------- 2 · sin combate ---------- */
  try { updateFoe = function () {}; } catch (e) {}
  try { ENEMIES.length = 0; } catch (e) {}
  self.HM_SOMBF = () => false; self.HM_SOMB = () => [];
  const BLOCK = new Set(['KeyF', 'KeyJ', 'KeyE', 'KeyQ', 'KeyG', 'KeyU', 'KeyH', 'KeyY', 'KeyN', 'KeyV', 'KeyT', 'KeyO', 'KeyL', 'KeyP', 'KeyB', 'Tab']);
  const blocked = e => !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') && (BLOCK.has(e.code) || /^(Digit|Numpad)[0-9]$/.test(e.code));
  addEventListener('keydown', e => { if (blocked(e)) { e.stopImmediatePropagation(); if (e.code === 'Tab') e.preventDefault(); } }, true);
  addEventListener('keyup', e => { if (blocked(e)) e.stopImmediatePropagation(); }, true);
  /* ---------- 3 · habilidades de movimiento al máximo ---------- */
  { const wrap = v => Object.assign({}, v && typeof v === 'object' ? v : {}, { habTodo: true });   // «todas al máximo»: no anuncia ni guarda
    let J = wrap(self.HM_JUEGO);
    try { Object.defineProperty(self, 'HM_JUEGO', { configurable: true, get: () => J, set: v => { J = wrap(v); } }); } catch (e) {}
    try { if (self.HM_SKREF) self.HM_SKREF(); } catch (e) {}
    const sk0 = self.HM_SKL; if (sk0) self.HM_SKL = k => (k === 'staff' || k === 'luz' || k === 'bite' || k === 'dash') ? 0 : sk0(k);   // lo de pelear queda en 0
  }
  const learn = () => { LEARN.parkour = LEARN.acro = true; LEARN.combat = false; };
  learn();
  /* ---------- 4 · historia en pausa ---------- */
  function quiet() {
    for (const k of ['HM_HC6', 'HM_HC7', 'HM_HC8', 'HM_HC9']) { const H = self[k]; if (H && typeof H.tick === 'function' && !H.tick.pista) { const f = () => {}; f.pista = 1; H.tick = f; } }   // personajes, misiones, retos, mapa
    try { const F = ST.FU && ST.FU(); if (F && !F.pista) { F.pista = 1; F.tick = () => {}; F.act = () => null; F.obj = () => {}; } } catch (e) {}       // focos y orbes
    try { const A = ST.FA && ST.FA(); if (A && !A.pista) { A.pista = 1; A.tick = () => {}; } } catch (e) {}                                            // fauna
  }
  quiet(); setTimeout(quiet, 800);
  /* ---------- 5 · entrar a la pista ---------- */
  let inside = false;
  function go() {
    if (inside) return; inside = true;
    try { const sk = document.getElementById('stSkip'); if (sk) sk.click(); } catch (e) {}   // salta el prólogo (y enciende el audio: viene de tu toque)
    try { const S = ST.S && ST.S(); if (S) { S.cine = null; S.tamedSaid = true; } } catch (e) {}
    try { HM_LAB.enter(); } catch (e) { console.error('pista', e); }
    try { HM_LAB.labWolf(); const D = wolfP(); if (D) { D.tamed = true; D.trust = 1; D.inWorld = true; D.carried = false; D.g.visible = true; } } catch (e) {}
    prune(); try { if (ST.hideDummy) ST.hideDummy(true); } catch (e) {}
    setTimeout(() => { try { swept += sweepOld(); prune(); } catch (e) { console.error('pista', e); } }, 400);   // cuando el niño y el lobo ya están en la pista
    try { const it = document.getElementById('stIntro'); if (it) it.hidden = true; canvas.focus({ preventScroll: true }); } catch (e) {}
  }
  { const IN = document.querySelector('#stIntro .in');
    if (IN) {
      const studio = document.getElementById('stStudio'), skip = document.getElementById('stSkip');
      IN.innerHTML = '<h1>HUMAN</h1><div class="sub2">Pista de movimiento</div>' +
        '<p>El niño y el lobo, con todas sus habilidades, en una pista para probar desplazamiento: parkour, paredes, anclaje ninja, barras, postes y saltos precisos.</p>' +
        '<button class="btn go" id="ptGo" type="button">Entrar a la pista</button>' +
        '<div class="ctl">Celular: izquierda mover · derecha cámara · Saltar (mantén: salto cargado y anclaje) · Esquivar: rodar y deslizar<br>PC: WASD mover · Espacio saltar · Shift esquivar · Ctrl caminar · Z trote · X niño/lobo</div>';
      if (studio) studio.remove();   // 17 dic 2026: solo juego, sin Creator
      if (skip) { skip.hidden = true; IN.appendChild(skip); }
      document.getElementById('ptGo').addEventListener('click', go);
    }
    const br = document.querySelector('.hud.tl .brand'); if (br) br.innerHTML = 'Human<small>Pista de movimiento</small>';
  }
  self.HM_JUGAR = !/[?&]creator=1/.test(location.search);   // la pista sola es para jugar; el Creator principal (index.html) la abre por dentro con ?embed=1   // el Creator es lo principal: sin ?jugar=1 entra solo (sin pantalla de inicio)
  try { if (!self.HM_JUGAR || /[?&](lab|embed)=1/.test(location.search)) { const it = document.getElementById('stIntro'); if (it && !self.HM_JUGAR) it.style.visibility = 'hidden'; setTimeout(go, 700); } } catch (e) {}   // el Creator (Laboratorio y vista en vivo) entra solo
  // si algo pide «reiniciar la carrera», vuelves al inicio de la pista
  try { const rr = resetRun; resetRun = function () { rr(); try { if (inside && self.HM_LAB) HM_LAB.enter(); } catch (e) {} }; } catch (e) {}
  /* ---------- 6 · pantalla: solo lo de moverse ---------- */
  const css = document.createElement('style');
  css.textContent = ['#stSay', '#stPrompt', '#stMark', '#bAct', '#stObj', '#stPup', '#stEco', '#stFu', '#stLuzM', '#stBond', '#stTrust', '#stBondV', '#stVig', '#stHurt',
    '.hud.tl .xp', '#spirit', '#hpM', '#focM', '#arenaInfo', '#timer', '#best', '#orbs', '#combo', '#petP', '#cmdSay', '#cmdBar', '#petsPanel', '#prog', '#fuProg', '#bProg', '#bPets', '#bMoves', '#hint', '#done',
    '#bHit', '#bPet', '#bMed', '#bCtr', '#bFin', '#bHeal', '#bOnda', '#bEmp', '#bCDog', '#bCmd', '#bThrow', '#bSum', '#bLuz', '#bHowl', '#bBite', '#bDash',
    '[id^="hc"]', '[id^="bHc"]', '#zonaBan', '#n3dBox', '#stLab', '#labGo', '#labBar [data-a="exit"]', '#stEnd'].map(s => 'html.pista ' + s).join(',') + '{display:none!important}';
  document.head.appendChild(css);
  /* ---------- 7 · cada cuadro ---------- */
  function frame() {
    learn();
    const S = ST.S && ST.S();
    if (S) { S.luz = 100; S.faint = 0; S.inv = 0; if (S.sayQ && S.sayQ.length) S.sayQ.length = 0; if (inside && S.cine && S.cine.kind === 'air') S.cine = null; }
    try { const SB = ST.SOMBRAS && ST.SOMBRAS(); if (SB && SB.length) SB.length = 0; } catch (e) {}
    try { if (ENEMIES.length) ENEMIES.length = 0; } catch (e) {}
    if (!inside) return;
    try { const D = wolfP(); if (D && D.pos.y < 12) { D.pos.set(pl.pos.x + 1.2, pl.pos.y + 0.2, pl.pos.z - 0.5); if (D.vel) D.vel.set(0, 0, 0); } } catch (e) {}   // el lobo nunca se pierde en el vacío
  }
  const prevFP = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevFP) prevFP(dt, now); try { frame(dt, now); } catch (e) {} };
  self.HM_PISTA_DBG = () => ({ inside, sacados: swept, boxes: boxes.length, escena: scene.children.length });
})();
} catch (e) { console.error('Modo Pista', e); }
