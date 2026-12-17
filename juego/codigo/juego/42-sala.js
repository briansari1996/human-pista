try {   // Sala de pruebas (Movilidad · Tanda 1, 28 nov 2026)
/* Un mapa chico (30 × 30 m) y vacío para mirar las animaciones. Botón 🎯 «¿Qué quieres probar?»: pone SOLO los obstáculos de esa prueba
   (caminar y correr, saltos y mortales, caída, trepar, pared, barra, gancho, rodar y barrida, borde, lobo) y te deja en la salida.
   · Vista: Sigue · De lado · De frente. Velocidad ×1 · ×½ · ×¼ (la misma del Laboratorio).
   · ⏪ Repetir: vuelve a mostrar los últimos 5 s (cámara lenta, con la cámara grabada o girando alrededor). El juego queda en pausa.
   · El Creator, al tocar ▶ Probar mejora, abre la sala con la prueba que corresponde a la animación que estás editando (HM_CEAPI.sala).
   · Las zonas grandes siguen en 🗺. self.HM_SALA para pruebas. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const LY = 20, LZ = 260, CX = -60, CZ = LZ + 30, HALF = 15;
  const say = (t, c) => { try { flash(t, c || '#9fe0a8'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const S = { test: null, view: 'sigue', built: false, orbs: [] };
  const LIST = [], VIS = [];
  let nid = 0;

  /* ---------- cajas que se ponen y se sacan ---------- */
  function mk(x, y, z, w, h, d, col, o) {   // x, z desde el centro de la sala; y desde el piso (abajo de la caja)
    const cx = CX + x, cz = CZ + z, by = LY + y;
    const b = { min: V(cx - w / 2, by, cz - d / 2), max: V(cx + w / 2, by + h, cz + d / 2), id: 90000 + (nid++), lab: 1, zona: 9, sala: 1 };
    if (o) Object.assign(b, o);
    const geo = new T.BoxGeometry(w, h, d), m = new T.Mesh(geo, mat(col)); m.position.set(cx, by + h / 2, cz); m.castShadow = m.receiveShadow = true;
    try { m.add(new T.LineSegments(new T.EdgesGeometry(geo), edgeMat)); } catch (e) {}
    scene.add(m); boxes.push(b); LIST.push({ b, m }); return b;
  }
  function vis(o) { scene.add(o); VIS.push(o); return o; }
  function mark(x, z, w, d, col) { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: col || 0xf2c14e, transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(CX + x, LY + 0.012, CZ + z); return vis(m); }
  function cone(x, z) { const m = new T.Mesh(new T.ConeGeometry(0.22, 0.6, 12), new T.MeshBasicMaterial({ color: 0xff8a3d })); m.position.set(CX + x, LY + 0.3, CZ + z); return vis(m); }
  const orbG = new T.SphereGeometry(0.22, 16, 12), orbM = new T.MeshBasicMaterial({ color: 0xc9a8ff }), haloM = new T.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.35, depthWrite: false });
  function orb(x, y, z) { const g = new T.Group(); g.position.set(CX + x, LY + y, CZ + z); g.add(new T.Mesh(orbG, orbM), new T.Mesh(new T.SphereGeometry(0.42, 16, 12), haloM)); vis(g); S.orbs.push(g.position); }
  function clear() {
    for (const { b, m } of LIST) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); b.dead = true; scene.remove(m); try { m.geometry.dispose(); } catch (e) {} }
    LIST.length = 0; for (const o of VIS) scene.remove(o); VIS.length = 0; S.orbs.length = 0;
  }
  // el piso (queda siempre) y una cuadrícula de 1 m para medir pasos y saltos
  function base() {
    if (S.built) return; S.built = true;
    const b = addBox(CX, LY - 1, CZ, HALF * 2, 1, HALF * 2, 0x56607a); b.lab = 1; b.zona = 9;
    const gh = new T.GridHelper(HALF * 2, HALF * 2, 0x8f9bb8, 0x6c7690); gh.position.set(CX, LY + 0.006, CZ); gh.material.transparent = true; gh.material.opacity = 0.45; gh.material.depthWrite = false; scene.add(gh);
    try { if (self.HM_GANCHO) HM_GANCHO.addTarget(() => S.test ? S.orbs.map(p => ({ p: p.clone(), kind: 'orb' })) : null); } catch (e) {}
  }

  /* ---------- las pruebas ---------- */
  const W = 0x8a7a68, G2 = 0x6c7890, PU = 0x7d6a9a, GO = 0xf2c14e, BAR = 0xd9c48a;
  const TESTS = {
    libre: ['⬜', 'Sala vacía', 'Libre: muévete como quieras', [0, -12, 0], () => {}],
    recta: ['🚶', 'Caminar · trotar · correr', 'Recta de 24 m con marcas cada metro; los conos son para dar la vuelta', [0, -12, 0], () => {
      for (let z = -12; z <= 12; z++) mark(0, z, z % 5 === 0 ? 1.6 : 0.9, 0.06, z % 5 === 0 ? GO : 0xd9d2bf);
      mark(0, 0, 0.06, 24, 0x9fb0d0); cone(0, -13.2); cone(0, 13.2); cone(-6, 0); cone(6, 0); }],
    saltos: ['🤸', 'Saltos y mortales', 'Cajas de 0,5 y 1 m, y un hueco de 3 m entre dos plataformas. A los lados hay espacio para mortales', [0, -12, 0], () => {
      mk(0, 0, -7, 2, 0.5, 1, W); mk(0, 0, -3, 2, 1, 1, W); mk(0, 0, 2.5, 3, 1, 3, G2); mk(0, 0, 8.5, 3, 1, 3, GO); mark(0, 5.5, 3, 0.08, 0xff8a3d); }],
    caida: ['🪂', 'Caídas y aterrizajes', 'Escalera hasta 9 m: las marcas doradas están a 3, 6 y 9 m. Salta de lado al piso', [-5.5, -13.5, 0], () => {
      for (let i = 0; i < 18; i++) { const h = 0.5 * (i + 1); mk(-8, 0, -12 + i, 2.5, h, 1, (i + 1) % 6 === 0 ? GO : G2); } }],
    trepar: ['🧗', 'Trepar', 'Muros de 1,35 m, 2,2 m y 3,2 m', [0, -8, 0], () => { mk(-6, 0, 4, 4, 1.35, 2, G2); mk(0, 0, 4, 4, 2.2, 2, PU); mk(6, 0, 4, 4, 3.2, 2, W); }],
    pared: ['🧱', 'Pared', 'Muro largo para correr por la pared (derecha) y muro alto para el mortal de pared y apoyarse (izquierda)', [2.5, -11, 0], () => {
      mk(6, 0, 1, 0.8, 4.5, 14, W); mk(-6, 0, 6, 4, 6, 0.8, PU); }],
    barra: ['➖', 'Barra', 'Salta desde la caja y agárrate de la barra; hay tres seguidas a 2,3 m', [0, -10, 0], () => {
      mk(0, 0, -5, 3.2, 1.1, 1.2, W); [-2, 1.5, 5].forEach(z => mk(0, 2.3, z, 4, 0.12, 0.12, BAR, { bar: true })); }],
    gancho: ['🪝', 'Gancho', 'Dos anclas de luz y un muro de 9 m para subir de un tirón', [0, -10, 0], () => { orb(0, 7, -2); orb(-5, 8, 6); mk(8, 0, 6, 3, 9, 3, PU); }],
    rodar: ['🌀', 'Rodar y barrida', 'Una viga baja a 1 m para pasar por debajo con la barrida; el resto libre para rodar', [0, -10, 0], () => {
      mk(0, 1.0, 0, 4, 0.25, 0.3, BAR); mk(-2.1, 0, 0, 0.2, 1.0, 0.3, W); mk(2.1, 0, 0, 0.2, 1.0, 0.3, W); }],
    borde: ['🪑', 'Borde y apoyarse', 'Una plataforma de 1,2 m para sentarte en el borde y un muro para apoyarte (quédate quieto un rato)', [0, -6, 0], () => {
      mk(0, 0, 2, 6, 1.2, 3, G2); mk(-6, 0, 8, 4, 3, 0.6, W); }],
    lobo: ['🐺', 'Lobo', 'Cajas bajas y un hueco de 2 m a su medida', [0, -10, 0], () => { mk(0, 0, -5, 2, 0.4, 1, W); mk(0, 0, -1.5, 2, 0.8, 1, W); mk(0, 0, 3, 2.5, 0.6, 2.5, G2); mk(0, 0, 7.5, 2.5, 0.6, 2.5, GO); }]
  };
  // qué prueba corresponde a cada animación del Creator
  const FOR = { quieto: 'libre', caminar: 'recta', trotar: 'recta', correr: 'recta', aire: 'saltos', voltereta: 'saltos', giro: 'saltos', lateral: 'saltos', tornillo: 'saltos', impulso: 'saltos', combo: 'saltos',
    aterrizar: 'caida', muro: 'pared', paredFlip: 'pared', apoyado: 'borde', escalar: 'trepar', deslizar: 'rodar', esquivar: 'rodar', barra: 'barra', gancho: 'gancho', borde: 'borde' };

  function place(x, z, face) {
    const p = V(CX + x, LY + 0.05, CZ + z);
    pl.pos.copy(p); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = face || 0;
    try { setState('idle'); cam.cur.set(p.x, p.y + 1.5, p.z); cam.yaw = (face || 0) + Math.PI; cam.pitch = 0.28; } catch (e) {}
    try { const D = self.HM_CEAPI && HM_CEAPI.wolfObj ? HM_CEAPI.wolfObj() : null; if (D && D.pos) { D.pos.set(p.x + 1.6, p.y, p.z + 0.8); if (D.vel) D.vel.set(0, 0, 0); } } catch (e) {}
  }
  function go(k, quiet) {
    try { if (self.HM_ESC) HM_ESC.S.here = false; } catch (e) {}
    if (!inLab()) try { HM_LAB.enter(); } catch (e) {}
    base(); clear(); const t = TESTS[k] || TESTS.libre; S.test = TESTS[k] ? k : 'libre';
    try { t[4](); } catch (e) { console.error('Sala', e); }
    place(t[3][0], t[3][1], t[3][2]);
    if (!quiet) say(t[0] + ' ' + t[2]);
    draw();
  }
  const inSala = () => S.test && Math.abs(pl.pos.x - CX) < HALF + 3 && Math.abs(pl.pos.z - CZ) < HALF + 3;

  /* ---------- repetición de los últimos 5 s ---------- */
  const REP = { on: false, t: 0, sp: 0.5, cam: 'grab', frames: [], nodes: null, cnt: 0, chkT: 0, ang: 0 };
  const NF = 10;   // posición, giro (cuaternión) y escala por pieza
  function nodesOf() { const L = []; model.traverse(o => L.push(o)); return L; }
  function record(rdt, now) {
    if (REP.on) return;
    REP.chkT -= rdt; if (!REP.nodes || REP.chkT <= 0) { REP.chkT = 1; let n = 0; model.traverse(() => n++); if (!REP.nodes || n !== REP.cnt) { REP.nodes = nodesOf(); REP.cnt = n; REP.frames.length = 0; } }
    const N = REP.nodes, fr = REP.frames.length >= 420 ? REP.frames.shift() : { t: 0, a: null, c: new Float32Array(8) };
    if (!fr.a || fr.a.length !== N.length * NF) fr.a = new Float32Array(N.length * NF);
    fr.t = now; const A = fr.a;
    for (let i = 0, o = 0; i < N.length; i++, o += NF) { const n = N[i]; A[o] = n.position.x; A[o + 1] = n.position.y; A[o + 2] = n.position.z; A[o + 3] = n.quaternion.x; A[o + 4] = n.quaternion.y; A[o + 5] = n.quaternion.z; A[o + 6] = n.quaternion.w; A[o + 7] = n.scale.x; A[o + 8] = n.scale.y; A[o + 9] = n.scale.z; }
    const C = fr.c; C[0] = camera.position.x; C[1] = camera.position.y; C[2] = camera.position.z; C[3] = camera.quaternion.x; C[4] = camera.quaternion.y; C[5] = camera.quaternion.z; C[6] = camera.quaternion.w; C[7] = camera.fov;
    REP.frames.push(fr);
    while (REP.frames.length > 2 && now - REP.frames[0].t > 5.2) REP.frames.shift();
  }
  function applyFrame(fr) {
    const N = REP.nodes, A = fr.a; if (!N || A.length !== N.length * NF) return;
    for (let i = 0, o = 0; i < N.length; i++, o += NF) { const n = N[i]; n.position.set(A[o], A[o + 1], A[o + 2]); n.quaternion.set(A[o + 3], A[o + 4], A[o + 5], A[o + 6]); n.scale.set(A[o + 7], A[o + 8], A[o + 9]); }
    if (REP.cam === 'grab') { const C = fr.c; camera.position.set(C[0], C[1], C[2]); camera.quaternion.set(C[3], C[4], C[5], C[6]); if (Math.abs(camera.fov - C[7]) > 0.01) { camera.fov = C[7]; camera.updateProjectionMatrix(); } }
    else { model.updateMatrixWorld(true); const c = V(); model.getWorldPosition(c); c.y += 1.0; const r = 4.6; camera.position.set(c.x + Math.sin(REP.ang) * r, c.y + 1.1, c.z + Math.cos(REP.ang) * r); camera.lookAt(c); }
  }
  function repStart() {
    if (REP.frames.length < 20) { say('Todavía no hay nada grabado: muévete unos segundos'); return; }
    REP.on = true; REP.t = 0; REP.ang = Math.atan2(camera.position.x - pl.pos.x, camera.position.z - pl.pos.z); document.documentElement.classList.add('hm-rep'); repBar.hidden = false; repDraw(); panel.classList.remove('open');
  }
  function repStop() {
    REP.on = false; document.documentElement.classList.remove('hm-rep'); repBar.hidden = true;
    try { edge.jump = edge.slide = edge.hit = edge.staff = false; } catch (e) {}
  }
  function repTick(rdt) {
    const F = REP.frames, t0 = F[0].t, dur = F[F.length - 1].t - t0; REP.t += rdt * REP.sp; if (REP.t > dur) REP.t = 0;   // en bucle hasta que toques Seguir
    REP.ang += rdt * 0.35;
    const want = t0 + REP.t; let i = 1; while (i < F.length - 1 && F[i].t < want) i++;
    applyFrame(F[i]);
    const pr = repBar.querySelector('i'); if (pr) pr.style.width = (dur > 0 ? REP.t / dur * 100 : 0) + '%';
  }
  // mientras se repite, el juego queda en pausa (no se mueve ni se anima; la cámara la pone la repetición)
  { const up0 = update; update = function (dt) { if (REP.on) return; return up0(dt); }; }
  { const an0 = animate; animate = function (dt, now) { if (REP.on) return; return an0(dt, now); }; }
  try { const uc0 = updateCamera; updateCamera = function (dt, now) { if (REP.on) return; return uc0(dt, now); }; } catch (e) {}

  /* ---------- vistas ---------- */
  function setView(v) { S.view = v; try { HM_LAB.S.side = v === 'lado'; } catch (e) {} draw(); }

  /* ---------- botón 🎯 y panel ---------- */
  const css = document.createElement('style');
  css.textContent = '#salaBtn{position:fixed;right:max(8px,env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top,0px));margin-right:108px;z-index:71;min-width:46px;min-height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(14,12,22,.78);color:#fff;font-size:20px}' +
    '#salaP{position:fixed;left:50%;transform:translateX(-50%);top:calc(58px + env(safe-area-inset-top,0px));z-index:73;display:none;width:min(94vw,440px);max-height:calc(100vh - 140px);overflow:auto;background:rgba(14,12,22,.94);border:1px solid rgba(159,224,168,.35);border-radius:16px;padding:12px;font:600 13px/1.25 system-ui,sans-serif;color:#ece6da}#salaP.open{display:block}' +
    '#salaP h4{margin:0 0 8px;font-size:15px;color:#9fe0a8}#salaP .g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px}#salaP .g button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 4px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);text-align:center;font-size:11.5px}#salaP .g button b{font-size:22px;line-height:1}#salaP .g button.on{border-color:#9fe0a8;background:rgba(159,224,168,.18)}' +
    '#salaP .r{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}#salaP .r span{min-width:74px;color:#b9b2a6;font-weight:500}#salaP .r button{all:unset;cursor:pointer;padding:8px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.18)}#salaP .r button.on{background:rgba(159,224,168,.22);border-color:#9fe0a8}#salaP .big{all:unset;cursor:pointer;display:block;text-align:center;padding:11px;border-radius:12px;background:rgba(242,193,78,.18);border:1px solid rgba(242,193,78,.5);margin-top:8px}' +
    '#repBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:80;display:flex;gap:6px;align-items:center;padding:8px;border-radius:14px;background:rgba(14,12,22,.9);border:1px solid rgba(242,193,78,.45);font:600 13px system-ui;color:#fff}#repBar[hidden]{display:none}#repBar button{all:unset;cursor:pointer;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.18)}#repBar button.on{background:rgba(242,193,78,.25)}#repBar .pr{width:70px;height:5px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}#repBar .pr i{display:block;height:100%;background:#f2c14e;width:0}' +
    'html.hm-rep #touch,html.hm-rep #bGan,html.hm-rep #bCombo{visibility:hidden!important}' +
    // botones 🎯 y 🗺: columna a la derecha, bajo los botones del juego (arriba chocaban con la barra del Creator y la del Laboratorio)
    '#salaBtn,#zonaBtn{top:auto!important;bottom:auto!important;right:calc(8px + env(safe-area-inset-right,0px))!important;margin-right:0!important;width:52px;height:46px;min-width:0!important}' +
    '#salaBtn{top:41vh!important}#zonaBtn{top:calc(41vh + 54px)!important}' +
    '#zonaMenu{top:calc(41vh - 10px)!important;right:68px!important;max-height:56vh;overflow:auto}';
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'salaBtn'; btn.textContent = '🎯'; btn.setAttribute('aria-label', 'Sala de pruebas');
  const panel = document.createElement('div'); panel.id = 'salaP';
  const repBar = document.createElement('div'); repBar.id = 'repBar'; repBar.hidden = true;
  function draw() {
    const sl = (() => { try { return HM_LAB.S.slow; } catch (e) { return 1; } })();
    panel.innerHTML = '<h4>🎯 ¿Qué quieres probar?</h4><div class="g">' + Object.keys(TESTS).map(k => `<button type="button" data-t="${k}" class="${S.test === k ? 'on' : ''}"><b>${TESTS[k][0]}</b>${TESTS[k][1]}</button>`).join('') + '</div>' +
      '<div class="r"><span>Vista</span>' + [['sigue', 'Sigue'], ['lado', 'De lado'], ['frente', 'De frente']].map(([k, n]) => `<button type="button" data-v="${k}" class="${S.view === k ? 'on' : ''}">${n}</button>`).join('') + '</div>' +
      '<div class="r"><span>Velocidad</span>' + [1, 0.5, 0.25].map(v => `<button type="button" data-s="${v}" class="${sl === v ? 'on' : ''}">×${v === 1 ? '1' : v === 0.5 ? '½' : '¼'}</button>`).join('') + '</div>' +
      '<div class="r"><span>Prueba</span><button type="button" data-a="again">↺ Volver a la salida</button><button type="button" data-a="clear">🧹 Sacar obstáculos</button></div>' +
      '<button type="button" class="big" data-a="rep">⏪ Repetir los últimos 5 s</button>' + (S.extra || []).map(X => { try { return X.html(); } catch (e) { return ''; } }).join('');
  }
  function repDraw() {
    repBar.innerHTML = '<b>⏪</b><div class="pr"><i></i></div>' + [[1, '×1'], [0.5, '×½'], [0.25, '×¼']].map(([v, n]) => `<button type="button" data-rs="${v}" class="${REP.sp === v ? 'on' : ''}">${n}</button>`).join('') +
      `<button type="button" data-rc="1">${REP.cam === 'grab' ? '🎥 Grabada' : '🔄 Girando'}</button><button type="button" data-a="stop">▶ Seguir</button>`;
  }
  for (const el of [btn, panel, repBar]) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  btn.addEventListener('click', e => { e.preventDefault(); draw(); panel.classList.toggle('open'); btn.blur(); });
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { panel.classList.remove('open'); go(b.dataset.t); return; }
    if (b.dataset.v) { setView(b.dataset.v); return; }
    if (b.dataset.s) { try { HM_LAB.S.slow = +b.dataset.s; } catch (er) {} draw(); return; }
    for (const X of S.extra || []) { try { if (X.click(b)) { draw(); return; } } catch (er) {} }
    const a = b.dataset.a;
    if (a === 'again') { panel.classList.remove('open'); go(S.test || 'libre', true); }
    else if (a === 'clear') { clear(); S.test = 'libre'; say('Sala vacía'); draw(); }
    else if (a === 'rep') repStart();
  });
  repBar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rs) { REP.sp = +b.dataset.rs; repDraw(); } else if (b.dataset.rc) { REP.cam = REP.cam === 'grab' ? 'orbita' : 'grab'; repDraw(); } else if (b.dataset.a === 'stop') repStop(); });
  document.body.appendChild(btn); document.body.appendChild(panel); document.body.appendChild(repBar);
  const syncBtn = () => { btn.style.display = inLab() ? '' : 'none'; };
  // mientras entra, no se ve el mundo de atrás: la pantalla aparece recién en la sala (antes se veía otro lugar un momento)
  if (self.HM_SOLO_SALA) { const hc = document.createElement('style'); hc.id = 'salaHide'; hc.textContent = 'canvas{opacity:0!important}'; document.head.appendChild(hc); const off = () => { const e = document.getElementById('salaHide'); if (e) e.remove(); }; setTimeout(off, 6000); self.HM_SALA_SHOW = off; }

  /* ---------- cada cuadro ---------- */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      syncBtn(); if (!inLab()) { if (REP.on) repStop(); return; }
      if (self.HM_SALA_SHOW) { self.HM_SALA_SHOW(); self.HM_SALA_SHOW = null; }
      if (REP.on) { repTick(dt); return; }
      if (inSala()) {
        if (pl.pos.y < LY - 6) { const t = TESTS[S.test] || TESTS.libre; place(t[3][0], t[3][1], t[3][2]); say('De vuelta a la salida de la prueba'); }
        if (S.view === 'frente') { let d = pl.face - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 4); }
      }
      record(dt, now);
    } catch (e) {}
  };

  // 🗺: el mapa empieza de cero → solo la sala (y el Escenario 1, que suma 43)
  try { const Z = self.HM_ZONAS_EXTRA; if (Z) { if (self.HM_SOLO_SALA) Z.length = 0; Z.splice(self.HM_SOLO_SALA ? 0 : 1, 0, ['🎯 Sala de pruebas', () => go(S.test || 'libre')]); } } catch (e) {}
  // el Laboratorio empieza aquí (y si te caes fuera de todo, vuelves aquí)
  self.HM_LAB_START = () => { try { if (self.HM_ESC && HM_ESC.S.here) return HM_ESC.start(); } catch (e) {} const k = S.test || 'libre'; go(k, true); const t = TESTS[k] || TESTS.libre; return V(CX + t[3][0], LY + 0.05, CZ + t[3][1]); };
  // el Creator: ▶ Probar mejora abre la sala con la prueba de la animación que editas
  try { if (self.HM_CEAPI) HM_CEAPI.sala = (slot, who) => go(who === 'lobo' ? 'lobo' : FOR[slot] || 'libre'); } catch (e) {}
  self.HM_SALA = { S, TESTS, FOR, go, clear, REP, repStart, repStop, setView, place };
})();
} catch (e) { console.error('Sala', e); }
