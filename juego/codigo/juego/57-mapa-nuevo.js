try {   // Etapa 3 · boceto del mapa nuevo (17 dic 2026)
/* Un boceto con cajas del mapa del documento de diseño: un solo mapa conectado y no muy grande (140 × 140 m), en el aire del laboratorio,
   a 300 m al oeste de la sala (centro x −300, z 320, a 20 m de altura). Es para probar recorridos, no el aspecto final.
   · Al medio, La Grieta: un tajo de 8 m de ancho y 5 m de hondo (más hondo, la red del laboratorio te saca antes). Se cruza por una viga caída (antena vieja), por barras de mono
     o lanzado por el lobo (✦ Juntos lejos del lobo = lanzar). Se sale por rocas en escalera dentro del tajo.
   · Al este, el templo: base, seis columnas (anclarse y trepar: tree), dos techos para correr, barras bajo los techos (bar),
     escalera de rocas por detrás para subir al techo, altar al centro (la etapa 5 lo usa) y un poste de farol para el Farero.
   · Al norte, Cumbres de antenas: pilares de roca que suben de 2 en 2 m hasta la cumbre a 16 m, con antenas muertas (postes para
     anclarse y trepar) y dos pasos largos: el primero se cruza columpiándose en dos barras o planeando sobre una corriente de aire,
     el segundo trepando una antena alta o subiendo por otra corriente. Arriba, el faro apagado (la etapa 4 lo usa).
   · Al sur, lugares marcados para después: Lagos (agua), Bosque de raíces (tierra) y Fábrica (fuego); al oeste el Corazón de la sombra.
     Restos del mundo de antes: un auto bajo musgo, pantallas apagadas, cables entre postes.
   · Puntos de control: el inicio, el techo del templo, el pilar grande y la cumbre. Si caes fuera del mapa vuelves al último.
   · 🗺 → «🏔 Mapa nuevo (boceto)». Se apaga en 🎯 «🏔 Mapa nuevo», con localStorage hm-mapa=0 o ?mapa=0.
   · self.HM_MAPA = { S, CFG, MX, MZ, LY, go, inside, P, ck } — P tiene los puntos que usan las etapas 4 y 5 (faro, altar, farol, grieta). */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const LY = 20, MX = -300, MZ = 320, HALF = 70;
  const say = t => { try { flash(t, '#cfe3ff'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
  const CFG = { on: (() => { try { return qs.get('mapa') !== '0' && localStorage.getItem('hm-mapa') !== '0'; } catch (e) { return true; } })() };
  const S = { built: false, here: false, ck: null, ckName: '', labels: [], fall: 0, seen: {} };

  // colores del boceto: cada cosa con su color, para leer el recorrido de un vistazo
  const C = { suelo: 0x6f7d5a, suelo2: 0x66744f, roca: 0x8a7e6c, rocaO: 0x5f564a, grieta: 0x2b2a30, piedra: 0xb7ad98, piedraO: 0x938a77,
    metal: 0x7d8790, metalO: 0x59626b, barra: 0x3a3f46, musgo: 0x5d6b4a, musgo2: 0x6f7f58, pantalla: 0x1c2128, agua: 0x4a86b0,
    raiz: 0x6a4a33, fabrica: 0x77777f, sombra: 0x241c30, faro: 0xd9cfa6, altar: 0xc9b98f };
  function bx(x, y, z, w, h, d, c, o) { const b = addBox(MX + x, LY + y, MZ + z, w, h, d, c); b.lab = 1; b.mapa = 1; b.mesh = scene.children[scene.children.length - 1]; if (o) Object.assign(b, o); return b; }
  const W = (x, z, y) => V(MX + x, LY + (y || 0), MZ + z);   // del boceto al mundo

  /* ---------- letreros que flotan (texto en una imagen) ---------- */
  function label(text, x, y, z, sub) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(16,20,28,.55)'; g.beginPath(); if (g.roundRect) g.roundRect(8, 20, 496, 120, 28); else g.rect(8, 20, 496, 120); g.fill();
    g.fillStyle = '#f3efe2'; g.font = 'bold 52px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, sub ? 66 : 80);
    if (sub) { g.fillStyle = '#c9d3e6'; g.font = '34px system-ui,sans-serif'; g.fillText(sub, 256, 112); }
    const tx = new T.CanvasTexture(cv); const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }));
    sp.scale.set(8, 2.5, 1); sp.position.copy(W(x, z, y)); sp.renderOrder = 990; sp.visible = false; scene.add(sp); S.labels.push(sp); return sp;
  }

  /* ---------- un poste de antena (tronco para anclarse y trepar) con travesaños ---------- */
  function antena(x, z, y0, h, bars) {
    bx(x, y0, z, 0.5, h, 0.5, C.metal, { tree: true, antena: 1 });
    (bars || []).forEach(([dy, len, eje]) => bx(x, y0 + dy, z, eje === 'z' ? 0.14 : len, 0.14, eje === 'z' ? len : 0.14, C.barra, { bar: true }));
    // platillo viejo (solo se ve)
    const m = new T.Mesh(new T.CylinderGeometry(0.9, 0.2, 0.35, 12), new T.MeshLambertMaterial({ color: C.metalO, flatShading: true }));
    m.position.copy(W(x + 0.45, z, y0 + h - 1.2)); m.rotation.z = -1.0; scene.add(m);
  }

  function build() {
    if (S.built) return; S.built = true;
    /* --- suelo: dos mitades con La Grieta al medio --- */
    bx(-37, -1, 0, 66, 1, 140, C.suelo); bx(37, -1, 0, 66, 1, 140, C.suelo2);
    bx(0, -1, -55, 8, 1, 30, C.suelo); bx(0, -1, 55, 8, 1, 30, C.suelo);
    /* --- La Grieta: fondo, paredes y salidas --- */
    bx(0, -6, 0, 8, 1, 80, C.grieta);
    bx(-5, -6, 0, 2, 5, 80, C.rocaO); bx(5, -6, 0, 2, 5, 80, C.rocaO); bx(0, -6, -41, 8, 5, 2, C.rocaO); bx(0, -6, 41, 8, 5, 2, C.rocaO);
    [[-2.6, 25, 1], [2.6, -25, -1]].forEach(([x, z, s]) => { bx(x, -5, z, 2.4, 1.7, 3, C.roca); bx(x, -5, z + 3 * s, 2.4, 3.3, 3, C.roca); });
    // cruces: viga (antena caída), barras de mono, postes con cable
    bx(0, -0.4, -18, 9.2, 0.4, 0.45, C.metal, { viga: 1 });
    bx(-6, 0, 12, 0.6, 5, 0.6, C.metal, { tree: true }); bx(6, 0, 12, 0.6, 5, 0.6, C.metal, { tree: true });
    [-2.6, 0, 2.6].forEach(x => bx(x, 3.6, 12, 0.14, 0.14, 2.6, C.barra, { bar: true }));
    bx(-5.4, 4.6, 12, 0.6, 0.14, 0.14, C.barra); bx(5.4, 4.6, 12, 0.6, 0.14, 0.14, C.barra);
    /* --- el templo (este) --- */
    bx(20, 0, 0, 16, 0.8, 16, C.piedra);                                   // base
    bx(20, 0, 8.8, 6, 0.4, 1.6, C.piedraO);                                // escalón de entrada
    for (const x of [13.5, 20, 26.5]) for (const z of [-6.5, 6.5]) bx(x, 0.8, z, 1, 6.2, 1, C.piedraO, { tree: true, columna: 1 });
    bx(20, 7, -5, 17, 0.6, 6, C.piedra, { techo: 1 }); bx(20, 7, 5, 17, 0.6, 6, C.piedra, { techo: 1 });   // dos techos para correr
    [15, 20, 25].forEach(x => bx(x, 6.5, 0, 0.14, 0.14, 4.2, C.barra, { bar: true }));                      // barras entre los techos
    bx(20, 0.8, 0, 2.4, 1, 1.4, C.altar, { altar: 1 });                                                       // altar
    [[30, -4, 1.4], [30, -1, 2.8], [30, 2, 4.2], [30, 5, 5.6]].forEach(([x, z, h]) => bx(x, 0, z, 2, h, 2, C.roca));   // escalera al techo
    bx(10, 0, 11, 0.4, 3.2, 0.4, C.metal); bx(10.45, 3, 11, 1.1, 0.12, 0.12, C.metal);                        // poste del farol (Farero)
    /* --- Cumbres de antenas (norte) --- */
    const pil = [[20, -19, 6, 2], [20, -27, 5, 4], [13, -33, 5, 6], [13, -40.5, 5, 8], [4, -48, 7, 10], [-13, -52, 7, 8], [-26, -60, 5, 12]];
    pil.forEach(([x, z, s, h], i) => { bx(x, 0, z, s, h, s, i % 2 ? C.roca : C.rocaO, { pilar: i + 1 }); });
    bx(-44, 0, -56, 12, 16, 12, C.rocaO, { cumbre: 1 });                                                     // la cumbre
    // paso largo 1 (pilar grande → pilar 6): dos barras para columpiarse o planear sobre la corriente
    antena(-2, -45.5, 0, 13, [[11.2, 3, 'z']]); antena(-6.5, -50.5, 0, 12, [[10.4, 3, 'z']]);
    // paso 2 (pilar 6 → pilar 7): una antena en medio para anclarse
    antena(-20, -57, 0, 15, [[12.2, 2.4, 'x']]);
    // paso 3 (pilar 7 → cumbre): antena alta junto a la cumbre para trepar, o corriente
    antena(-36.6, -61, 0, 20, [[14, 2, 'z'], [17.5, 2, 'x']]);
    // el faro apagado en la cumbre: poste, travesaños y la lámpara (la etapa 4 la enciende)
    bx(-44, 16, -56, 1.2, 9, 1.2, C.metal, { tree: true, faro: 1 }); bx(-44, 20, -56, 4, 0.14, 0.14, C.barra, { bar: true }); bx(-44, 23, -56, 0.14, 0.14, 4, C.barra, { bar: true });
    S.lamp = bx(-44, 25, -56, 2.2, 1.6, 2.2, C.faro, { faroLamp: 1 });
    // bosque de antenas muertas (algunas para jugar, otras de paisaje)
    [[-56, -42, 16], [-60, -64, 20], [-30, -40, 11], [-50, -30, 13], [30, -50, 15], [40, -34, 10], [-14, -66, 18]].forEach(([x, z, h], i) => antena(x, z, 0, h, i % 2 ? [[h - 3, 2.2, 'x']] : []));
    // atajo: una corriente junto al primer pilar sube a una cornisa del pilar 3
    bx(16.8, 4.6, -33, 1.4, 0.4, 3, C.roca);
    /* --- sur: lugares para después --- */
    bx(-40, 0, 52, 24, 0.06, 16, C.agua);                                                                     // Lagos
    [[-3, 52], [3, 56], [-2, 61]].forEach(([x, z], i) => { bx(x - 1.6, 0, z, 0.7, 3.4 + i, 0.7, C.raiz, { tree: true }); bx(x + 1.6, 0, z, 0.7, 3.4 + i, 0.7, C.raiz, { tree: true }); bx(x, 3.2 + i, z, 3.9, 0.3, 0.7, C.raiz); });   // arcos de raíces
    bx(40, 0, 54, 14, 5, 10, C.fabrica); bx(46, 5, 50, 2, 9, 2, C.metalO); bx(34, 0, 46, 3, 2.2, 3, C.metalO);   // Fábrica
    bx(-58, 0, -6, 9, 0.06, 9, C.sombra);                                                                     // Corazón de la sombra
    /* --- restos del mundo de antes --- */
    bx(-20, 0, 20, 4.2, 1.4, 2, C.musgo); bx(-20, 1.4, 20, 2.4, 0.7, 1.8, C.musgo2);                          // auto bajo musgo
    bx(-26, 0, 2, 3, 2, 0.25, C.pantalla); bx(-30, 0, -6, 2.4, 1.6, 0.25, C.pantalla); bx(-24, 0, -12, 0.25, 1.8, 2.6, C.pantalla);   // pantallas apagadas
    bx(-16, 0, -28, 0.4, 4.5, 0.4, C.metal); bx(-16, 0, -36, 0.4, 4.5, 0.4, C.metal); bx(-16, 4.1, -32, 0.12, 0.12, 8, C.barra, { bar: true });   // cable entre postes
    /* --- letreros --- */
    label('La Grieta', 0, 6, 0, 'cruza: viga · barras · lanzado');
    label('Templo', 20, 11, 0, 'columnas, techos y cuerdas');
    label('Cumbres de antenas', 4, 16, -48, 'salta, planea, sube');
    label('Faro apagado', -44, 30, -56, 'la guardiana espera');
    label('Lagos', -40, 4, 52, 'después · agua');
    label('Bosque de raíces', 0, 9, 56, 'después · tierra');
    label('Fábrica', 40, 16, 54, 'después · fuego');
    label('Corazón de la sombra', -58, 4, -6, 'después');
    /* --- corrientes de aire (las del aire, etapa 2) --- */
    const A = self.HM_AIRE; if (A && A.addCol) {
      A.addCol(MX - 4.5, MZ - 50, LY, 16, 3.2, inside);       // paso largo 1
      A.addCol(MX - 33, MZ - 58, LY, 22, 3, inside);          // pilar 7 → cumbre
      A.addCol(MX + 26, MZ - 26, LY, 8, 1.8, inside);         // atajo al pilar 3
    }
    // puntos de control
    S.cks = [
      { n: 'el inicio', x: -14, z: 8, y: 0, r: 4, face: Math.PI / 2 },
      { n: 'el techo del templo', x: 20, z: 5, y: 7.6, r: 6, face: 0 },
      { n: 'el pilar grande', x: 4, z: -48, y: 10, r: 3.5, face: -Math.PI / 2 },
      { n: 'la cumbre', x: -44, z: -52, y: 16, r: 6, face: Math.PI }
    ];
    S.ck = S.cks[0];
  }

  const inside = () => Math.abs(pl.pos.x - MX) < HALF + 6 && Math.abs(pl.pos.z - MZ) < HALF + 6;
  function place(ck) {
    const c = ck || S.ck || S.cks[0], p = W(c.x, c.z, c.y + 0.05);
    pl.pos.copy(p); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = c.face;
    try { setState('idle'); cam.cur.set(p.x, p.y + 1.5, p.z); cam.yaw = c.face + Math.PI; cam.pitch = 0.3; } catch (e) {}
    try { const D = self.HM_CEAPI && HM_CEAPI.wolfObj ? HM_CEAPI.wolfObj() : null; if (D && D.pos) { D.pos.set(p.x - 1.4, p.y, p.z + 0.9); if (D.vel) D.vel.set(0, 0, 0); } } catch (e) {}
  }
  function go(ck) {
    if (!CFG.on) { say('🏔 El mapa nuevo está apagado · enciéndelo en 🎯'); return; }
    S.here = true; if (!inLab()) try { HM_LAB.enter(); } catch (e) {}
    build(); place(typeof ck === 'string' ? S.cks.find(c => c.n === ck) : null);
    say('🏔 Mapa nuevo (boceto) · la Grieta al medio, el templo al este y las Cumbres al norte');
  }

  function ckTick() {
    if (!pl.ground) return;
    for (const c of S.cks) if (c !== S.ck && Math.hypot(pl.pos.x - (MX + c.x), pl.pos.z - (MZ + c.z)) < c.r && Math.abs(pl.pos.y - (LY + c.y)) < 0.6) {
      S.ck = c; say('📍 Punto de control: ' + c.n);
      if (c.n === 'la cumbre' && !S.seen.cumbre) { S.seen.cumbre = 1; try { const F = self.HM_FX2; if (F) F.chord([523, 659, 784], 0.12); } catch (e) {} }
    }
  }

  /* ---------- cada cuadro ---------- */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      if (!S.built) return;
      const ins = inLab() && inside(); if (pl.ground || ins) S.here = ins;   // si saltas fuera del borde sigues «aquí» hasta tocar suelo
      const on = inLab() && S.here;
      for (const sp of S.labels) sp.visible = on && sp.position.distanceTo(pl.pos) < 70;
      if (!on) return;
      if (self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on) return;
      ckTick();
      if (pl.pos.y < LY - 6) { place(); S.here = true; say('De vuelta a ' + S.ck.n); }
      // la lámpara del faro late apagada, como esperando
      if (S.lampM === undefined) { S.lampM = S.lamp && S.lamp.mesh || null; if (S.lampM) { S.lampM.material = S.lampM.material.clone(); } }
      if (S.lampM && !(self.HM_FARO && HM_FARO.lit && HM_FARO.lit())) { const k = 0.25 + 0.15 * Math.sin(now * 1.4); if (S.lampM.material.emissive) S.lampM.material.emissive.setRGB(k * 0.4, k * 0.35, k * 0.25); }
    } catch (e) { if (!S.err) { S.err = 1; console.error('Mapa', e); } }
  };

  try { const Z = self.HM_ZONAS_EXTRA; if (Z && CFG.on) Z.unshift(['🏔 Mapa nuevo (boceto)', () => go()]); } catch (e) {}
  try {
    if (self.HM_SALA && HM_SALA.S) (HM_SALA.S.extra || (HM_SALA.S.extra = [])).push({
      html: () => '<h4 style="margin-top:12px">🏔 Mapa nuevo (boceto)</h4><div class="r"><span>Grieta, templo y Cumbres</span>' +
        `<button type="button" data-mp="1" class="${CFG.on ? 'on' : ''}">Encendido</button><button type="button" data-mp="0" class="${CFG.on ? '' : 'on'}">Apagado</button></div>` +
        (CFG.on ? '<div class="r"><span>Ir a</span>' + ['el inicio', 'el techo del templo', 'el pilar grande', 'la cumbre'].map(n => `<button type="button" data-mpgo="${n}">${n}</button>`).join('') + '</div>' : ''),
      click: b => {
        if (b.dataset.mp !== undefined) { CFG.on = b.dataset.mp === '1'; try { localStorage.setItem('hm-mapa', CFG.on ? '1' : '0'); } catch (e) {} const Z = self.HM_ZONAS_EXTRA; if (Z) { const i = Z.findIndex(z => z[0].startsWith('🏔')); if (CFG.on && i < 0) Z.unshift(['🏔 Mapa nuevo (boceto)', () => go()]); if (!CFG.on && i >= 0) Z.splice(i, 1); } return true; }
        if (b.dataset.mpgo !== undefined) { go(); place(S.cks.find(c => c.n === b.dataset.mpgo)); S.ck = S.cks.find(c => c.n === b.dataset.mpgo) || S.ck; return true; }
        return false;
      }
    });
  } catch (e) {}

  self.HM_MAPA = { S, CFG, MX, MZ, LY, HALF, go, place, inside, build, W,
    P: { faro: W(-44, -56, 16), lamp: W(-44, -56, 25.8), altar: W(20, 0, 1.8), farol: W(10.9, 11, 3), grieta: W(0, 0, 0), templo: W(20, 0, 0.8), cumbre: W(-44, -52, 16), inicio: W(-14, 8, 0) },
    ck: () => S.ck };
})();
} catch (e) { console.error('57-mapa-nuevo', e); }
