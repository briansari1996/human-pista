try {   // Entrega 5 · Parkour con el lobo: combos de energía (25 nov 2026)
/* Botón 🐺 (táctil, arriba de «Saltar»), tecla R o LB en el mando. El lobo aparece como proyección de energía (su misma forma,
   celeste y transparente) y hace algo distinto según el momento:
   · En el aire, sobre el vacío (no hay dónde caer o la caída es de más de 3 m): ESCALÓN ESPECTRAL — una plataforma de energía bajo
     tus pies justo donde caes; dura 1,3 s y desde ella vuelves a saltar.
   · En el aire (con suelo abajo): LOBO TRAMPOLÍN — el lobo aparece bajo tus pies y te impulsa más alto que el doble salto, con vuelta.
   · Corriendo en el suelo: LANZAMIENTO — el lobo te empuja desde atrás: sales volando hacia adelante.
   · Quieto o caminando: LOBO ANCLA — el lobo salta a la pared o columna que tienes adelante (hasta 14 m) y queda anclado; con 🪝
     te enganchas a él, quedas colgando de la cuerda y saltas desde ahí. Se va a los 8 s o cuando te sueltas.
   · Energía del vínculo (barra en el botón): cada combo gasta; se recarga pisando el suelo. Sin energía, el lobo descansa.
   · Zona del lobo en 🗺: un vacío de 11 m (escalón), una isla 3,5 m más alta (trampolín), una pista de carrera con un hueco de 9 m
     (lanzamiento) y un vacío de 20 m con una columna al lado (lobo ancla + gancho).
   Más adelante: el ave (corrientes que elevan, planear). self.HM_COMBO para pruebas. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const say = t => { try { flash(t, '#8fe9ff'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const LY = 20, LZ = 260, COST = { escalon: 30, trampolin: 35, lanzar: 30, ancla: 25 };
  const E = { en: 100, cd: 0, plats: [], wolf: null, act: null, anc: null };

  /* ---------- el lobo de energía (copia de la forma del lobo de la pista) ---------- */
  const SPM = new T.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending });
  function makeWolf() {
    if (E.wolf) return E.wolf; let D = null; try { D = PETS.find(p => p.dog); } catch (e) {}
    let g;
    if (D && D.g) { g = D.g.clone(true); g.traverse(o => { if (o.isMesh) { o.material = o.material && o.material.side === T.BackSide ? new T.MeshBasicMaterial({ visible: false }) : SPM; o.castShadow = false; } if (o.isSprite || o.isPoints || o.isLine) o.visible = false; }); }
    else { g = new T.Group(); const b = new T.Mesh(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.18, 0.55, 4, 8) : new T.BoxGeometry(0.4, 0.4, 0.8), SPM); b.rotation.x = Math.PI / 2; b.position.y = 0.45; g.add(b); }
    g.visible = false; g.position.set(0, -100, 0); g.rotation.set(0, 0, 0); scene.add(g); E.wolf = g; return g;
  }
  const W = { t: 0, dur: 0, from: V(), to: V(), face: 0, kind: '', pitch: 0 };
  function wolfShow(kind, from, to, face, dur, pitch) { const g = makeWolf(); g.visible = true; Object.assign(W, { t: 0, dur, kind, face, pitch: pitch || 0 }); W.from.copy(from); W.to.copy(to); }
  function wolfTick(dt) {
    const g = E.wolf; if (!g || !g.visible) return; W.t += dt; const u = cl(W.t / W.dur, 0, 1);
    const p = W.from.clone().lerp(W.to, Math.sin(u * Math.PI / 2)); if (W.kind === 'ancla' && u < 1) p.y += Math.sin(u * Math.PI) * 1.2;
    g.position.copy(p); g.rotation.set(W.pitch * Math.min(1, u * 2), W.face, 0);
    const fade = W.kind === 'ancla' ? (E.anc ? 1 : Math.max(0, 1 - (W.t - W.dur) / 0.3)) : (u < 0.15 ? u / 0.15 : 1 - Math.max(0, (u - 0.55) / 0.45));
    SPM.opacity = 0.55 * cl(fade, 0, 1) * (0.85 + 0.15 * Math.sin(W.t * 20));
    const k = (model.scale.x || 1) * 1.0; g.scale.setScalar(k * (W.kind === 'trampolin' ? 1 + 0.15 * Math.sin(u * Math.PI) : 1));
    if (W.kind !== 'ancla' && u >= 1) g.visible = false; if (W.kind === 'ancla' && !E.anc && W.t > W.dur + 0.3) g.visible = false;
  }

  /* ---------- escalón espectral: plataforma de energía temporal ---------- */
  const platG = new T.CylinderGeometry(0.62, 0.7, 0.08, 6), platM = new T.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending });
  function platform(p) {
    const b = { min: V(p.x - 0.62, p.y - 0.12, p.z - 0.62), max: V(p.x + 0.62, p.y, p.z + 0.62), id: boxes.length, lab: 1, temp: true };
    boxes.push(b); const m = new T.Mesh(platG, platM.clone()); m.position.set(p.x, p.y - 0.04, p.z); m.renderOrder = 995; scene.add(m);
    E.plats.push({ b, m, t: 1.3 });
  }
  function platTick(dt) { for (let i = E.plats.length - 1; i >= 0; i--) { const P0 = E.plats[i]; P0.t -= dt; P0.m.material.opacity = 0.7 * cl(P0.t / 0.4, 0, 1) * (0.8 + 0.2 * Math.sin(P0.t * 30)); P0.m.rotation.y += dt * 1.5;
    if (P0.t <= 0) { const j = boxes.indexOf(P0.b); if (j >= 0) boxes.splice(j, 1); scene.remove(P0.m); E.plats.splice(i, 1); } } }

  /* ---------- qué hace el lobo según el momento ---------- */
  function fallBelow() {   // cuánto caerías (o null si no hay nada abajo)
    try { const L = self.HM_RUTAS && HM_RUTAS.predict(); if (!L) return null; return pl.pos.y - L.p.y; } catch (e) { return null; }
  }
  function wallAhead(maxD) {
    const o = V(pl.pos.x, pl.pos.y + 1.2, pl.pos.z), f = V(Math.sin(pl.face), 0, Math.cos(pl.face)); let best = null;
    for (const b of boxes) { if (!b.id || b.temp) continue; if (b.max.y < pl.pos.y + 3.5) continue;
      let t0 = 0, t1 = maxD, nx = 0, nz = 0, ok = true;
      for (const [k, d] of [['x', f.x], ['z', f.z]]) { if (Math.abs(d) < 1e-6) { if (o[k] < b.min[k] || o[k] > b.max[k]) ok = false; continue; } let a = (b.min[k] - o[k]) / d, c = (b.max[k] - o[k]) / d, s = -1; if (a > c) { const tt = a; a = c; c = tt; s = 1; } if (a > t0) { t0 = a; nx = k === 'x' ? s : 0; nz = k === 'z' ? s : 0; } t1 = Math.min(t1, c); }
      if (!ok || t0 > t1 || t0 <= 0.3 || (!nx && !nz)) continue; if (o.y < b.min.y - 2) continue;
      if (!best || t0 < best.t) best = { t: t0, b, n: V(nx, 0, nz), p: o.clone().addScaledVector(f, t0) }; }
    return best;
  }
  function act() {
    if (!inLab() || self.HM_QUIEN === 'lobo' || (self.HM_FIS && HM_FIS.on)) return;
    if (E.cd > 0) return; const air = !pl.ground && !pl.pj && !pl.cl, hs = Math.hypot(pl.vel.x, pl.vel.z), F = V(Math.sin(pl.face), 0, Math.cos(pl.face));
    let kind = air ? (() => { const f = fallBelow(); return f === null || f > 3 ? 'escalon' : 'trampolin'; })() : hs > 2.8 ? 'lanzar' : 'ancla';
    if (pl.state === 'climb' || pl.state === 'anclado' || pl.state === 'colgado') return;
    if (self.HM_GANCHO && HM_GANCHO.G.on) kind = 'ancla';
    if (E.en < COST[kind]) { say('El lobo necesita descansar'); return; }
    const k = model.scale.x || 1;
    if (kind === 'escalon') {
      const p = pl.pos.clone().addScaledVector(V(pl.vel.x, 0, pl.vel.z), 0.09); p.y = pl.pos.y - 0.03 - Math.max(0, -pl.vel.y) * 0.03;
      platform(p); if (pl.vel.y < -2) pl.vel.y = -2;
      wolfShow('escalon', pl.pos.clone().addScaledVector(F, -2).add(V(0, 0.5, 0)), pl.pos.clone().addScaledVector(F, -0.8).add(V(0, -0.2, 0)), pl.face, 0.6);
      say('Escalón espectral');
    } else if (kind === 'trampolin') {
      const p = pl.pos.clone().add(V(0, -0.75 * k, 0)); wolfShow('trampolin', p.clone().add(V(0, -0.4, 0)), p, pl.face, 0.55);
      pl.vel.y = P.jump * 1.45; pl.vel.x *= 1.1; pl.vel.z *= 1.1; pl.trick = true; AN.flipDur = 0.62; AN.flipT = 1e-4; AN.flipDir = 1; try { setState('air'); puff(pl.pos, 6, 0.7); } catch (e) {}
      say('¡Lobo trampolín!');
    } else if (kind === 'lanzar') {
      const p = pl.pos.clone().addScaledVector(F, -0.9); wolfShow('lanzar', p.clone().addScaledVector(F, -1.5), p, pl.face, 0.5);
      pl.vel.set(F.x * 15, 9.5, F.z * 15); try { if (self.HM_PESO && HM_PESO.L) HM_PESO.L.takeoff = 15; } catch (e) {} pl.ground = false; pl.jumped = true; pl.trick = true; try { setState('air'); puff(pl.pos, 8, 0.8); } catch (e) {}
      say('¡Lanzamiento!');
    } else {
      const w = wallAhead(14); if (!w) { say('No hay pared adelante para el lobo'); return; }
      const y = Math.min(w.b.max.y - 0.6, pl.pos.y + 4.4), ap = V(w.p.x + w.n.x * 0.32, y, w.p.z + w.n.z * 0.32);
      E.anc = { p: ap, t: 8, n: w.n.clone(), used: false };
      wolfShow('ancla', pl.pos.clone().add(V(0, 0.3, 0)), ap.clone().add(V(0, -0.35, 0)), Math.atan2(w.n.x, w.n.z), 0.6, -Math.PI / 2 * 0.9);
      say('El lobo se ancla: usa 🪝');
    }
    E.en -= COST[kind]; E.cd = 0.35;
  }
  // el lobo anclado es un punto para el gancho
  const hookT = () => { const A = E.anc; if (!A) return null; return { p: A.p.clone().add(V(0, 0.15, 0)), kind: 'wolf', live: () => E.anc ? E.anc.p.clone().add(V(0, 0.15, 0)) : null, onHook: () => { A.used = true; A.t = Math.max(A.t, 4); }, onRelease: () => { E.anc = null; } }; };
  const tryHook = () => { if (self.HM_GANCHO && HM_GANCHO.addTarget) HM_GANCHO.addTarget(hookT); else setTimeout(tryHook, 500); }; tryHook();

  /* ---------- zona del lobo ---------- */
  let built = false;
  function bx(x, y, z, w, h, d, c, o) { const b = addBox(x, LY + y, LZ + z, w, h, d, c); b.lab = 1; b.zona = 3; if (o) Object.assign(b, o); return b; }
  function build() {
    if (built) return; built = true; const G1 = 0x55607a, G2 = 0x6a7a96, GO = 0xf2c14e, CY = 0x4f8aa0;
    bx(85, -1, 12, 10, 1, 10, G1);                 // salida (z 7–17)
    bx(85, -1, 31, 6, 1, 6, G2);                   // vacío de 11 m → escalón espectral
    bx(85, 2.5, 46, 6, 1, 6, CY);                  // 9 m adelante y 3,5 m más alto → trampolín
    bx(85, 2.5, 58, 4, 1, 18, G2);                 // pista de carrera (z 49–67)
    bx(85, 2, 80, 8, 1, 6, G2);                    // hueco de 9 m → lanzamiento (z 77–83)
    bx(90, -12, 98, 2, 37, 2, 0x7d6a9a);           // columna alta al lado del vacío → lobo ancla + gancho
    bx(85, 2, 110, 8, 1, 6, GO);                   // meta (z 107–113), 20 m de vacío
  }
  const ZP = () => V(85, LY + 0.05, LZ + 12);
  function putZ() { build(); pl.pos.copy(ZP()); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = 0; E.en = 100; try { setState('idle'); cam.cur.set(pl.pos.x, pl.pos.y + 1.5, pl.pos.z); cam.yaw = Math.PI; } catch (e) {} }
  const zonas = self.HM_ZONAS_EXTRA; if (zonas) zonas.push(['🐺 Zona del lobo (combos)', putZ]);
  let lastZ = false;

  /* ---------- botón, tecla, mando y energía ---------- */
  const css = document.createElement('style');
  css.textContent = '#bCombo{width:72px;height:72px;font-size:14px;right:calc(32px + env(safe-area-inset-right,0px));bottom:calc(132px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:center;flex-direction:column;line-height:1.05;overflow:hidden}' +
    '#bCombo i{position:absolute;left:0;bottom:0;height:5px;background:#8fe9ff;transition:width .15s}#bCombo.no{opacity:.45}html.hm-lobo #bCombo{display:none!important}';
  document.head.appendChild(css);
  const tb = document.getElementById('touch'); let btn = null, bar = null;
  if (tb) { btn = document.createElement('div'); btn.className = 'tbtn'; btn.id = 'bCombo'; btn.innerHTML = '🐺<span style="font-size:11px">Combo</span><i></i>'; tb.appendChild(btn); bar = btn.querySelector('i');
    btn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); act(); }, { passive: false }); btn.addEventListener('mousedown', e => { e.preventDefault(); act(); }); }
  addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat) act(); });
  let padPrev = false;
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      E.cd = Math.max(0, E.cd - dt);
      try { for (const gp of (navigator.getGamepads ? navigator.getGamepads() : []) || []) { if (!gp) continue; const b = gp.buttons[4] && gp.buttons[4].pressed; if (b && !padPrev) act(); padPrev = b; } } catch (e) {}
      if (pl.ground) E.en = Math.min(100, E.en + dt * 28);
      if (E.anc) { E.anc.t -= dt; const hooked = self.HM_GANCHO && HM_GANCHO.G.on && HM_GANCHO.G.tg && HM_GANCHO.G.tg.kind === 'wolf'; if (E.anc.t <= 0 && !hooked) { E.anc = null; } }
      platTick(dt); wolfTick(dt);
      if (bar) bar.style.width = E.en + '%'; if (btn) btn.classList.toggle('no', E.en < 25);
      if (!inLab()) return;
      if (pl.ground) lastZ = pl.pos.x > 62 && pl.pos.x < 95; if (lastZ && pl.pos.y < LY - 6) { putZ(); say('De vuelta a la salida de la zona del lobo'); }
    } catch (e) { console.error('Combo', e); }
  };
  self.HM_COMBO = { E, act, platform, wallAhead, putZ, build };
})();
} catch (e) { console.error('Combo', e); }
