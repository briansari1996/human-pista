try {   // HumanCreator HC2: puertas, palancas, plataformas móviles, puntos de control, portales y luces en cada cuadro + «Probar desde aquí»
const VV = typeof HM_VIVO === 'object' ? HM_VIVO : null;
const VIVO = (() => {
  const near = (P, o, r, dy) => Math.hypot(P.x - o.x, P.z - o.z) < r && Math.abs(P.y - (o.y0 || 0)) < (dy || 2);
  const wolf = () => { try { return PETS.find(P => P.dog) || null; } catch (e) { return null; } };
  let CP = null;
  const fx = (txt, c) => { try { flash(txt, c || '#ffd27a'); } catch (e) {} };
  function teleport(x, y, z) {
    pl.pos.set(x, y, z); pl.vel.set(0, 0, 0); try { cam.cur.set(x, y + 1.5, z); } catch (e) {}
    const D = wolf(); if (D && D.tamed && D.pos) { D.pos.set(x + 1.2, y, z + 0.6); if (D.vel) D.vel.set(0, 0, 0); }
  }
  function topAt(x, z, maxY) { let y = 0; for (const b of boxes) if (b.id && !b.inv && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y < (maxY || 40)) y = Math.max(y, b.max.y); return y; }
  function setBox(b, cx, y0, cz, w, h, d) { b.min.set(cx - w / 2, y0, cz - d / 2); b.max.set(cx + w / 2, y0 + h, cz + d / 2); }
  function tick(dt, now) {
    if (!VV) return; const p = pl.pos, D = wolf();
    // puertas: se hunden al abrirse
    for (const d of VV.doors) {
      let want = d.mode === 'auto' ? near(p, d, 3.2, 2.5) || (D && D.pos && near(D.pos, d, 3.2, 2.5)) : d.on;
      if (d.mode === 'auto' && !d.cierra && d.opened) want = true;
      d.k = Math.max(0, Math.min(1, d.k + (want ? 1 : -1) * dt / 0.7)); if (d.k > 0.99) d.opened = true;
      const lift = d.k * (d.h + 0.04); d.m.position.y = d.y0 + d.h / 2 - lift; setBox(d.b, d.x, d.y0 - lift, d.z, d.w, d.h, d.d);
    }
    // palancas: se activan al tocarlas
    for (const L of VV.levers) {
      const dd = Math.hypot(p.x - L.x, p.z - L.z), inside = dd < 1.05 && Math.abs(p.y - L.y0) < 1.7;
      if (inside && !L.inside) { L.on = !L.on; for (const id of L.links) { const T = VV.byId[id]; if (T) T.on = L.on; } fx(L.on ? 'Palanca: activada' : 'Palanca: desactivada'); try { sfx('land', 0.25); } catch (e) {} }
      if (dd > 1.6) L.inside = false; else if (inside) L.inside = true;
      L.hand.rotation.z += ((L.on ? -0.6 : 0.6) - L.hand.rotation.z) * Math.min(1, dt * 10);
    }
    // plataformas que se mueven (el niño y el lobo viajan encima)
    for (const M of VV.movers) {
      if (M.on) M.t += dt;
      const T = M.modo === 'circulo' ? 0 : M.dist / M.vel, cyc = 2 * (T + M.pausa); let ox = 0, oy = 0, oz = 0;
      if (M.modo === 'circulo') { const a = M.t * M.vel / Math.max(0.5, M.dist); ox = Math.cos(a) * M.dist - M.dist; oz = Math.sin(a) * M.dist; }
      else { let u = (M.t % cyc); u = u < M.pausa ? 0 : u < M.pausa + T ? (u - M.pausa) / T : u < 2 * M.pausa + T ? 1 : 1 - (u - 2 * M.pausa - T) / T; u = u * u * (3 - 2 * u);
        if (M.modo === 'vertical') oy = u * M.dist; else { ox = Math.sin(M.dir) * u * M.dist; oz = Math.cos(M.dir) * u * M.dist; } }
      const dx = ox - M.ox, dy = oy - M.oy, dz = oz - M.oz; if (!dx && !dy && !dz) continue;
      const top = M.y0 + M.oy + M.h, cx = M.x + M.ox, cz = M.z + M.oz, on = (Q, g) => g && Math.abs(Q.y - top) < 0.15 && Math.abs(Q.x - cx) < M.w / 2 + 0.15 && Math.abs(Q.z - cz) < M.d / 2 + 0.15;
      if (on(p, pl.ground)) p.add(new V3(dx, dy, dz));
      try { for (const Q of PETS) if (Q.pos && on(Q.pos, true)) Q.pos.add(new V3(dx, dy, dz)); } catch (e) {}
      M.ox = ox; M.oy = oy; M.oz = oz; M.m.position.set(M.x + ox, M.y0 + oy + M.h / 2, M.z + oz); M.rim.position.set(M.x + ox, M.y0 + oy + M.h + 0.005, M.z + oz);
      setBox(M.b, M.x + ox, M.y0 + oy, M.z + oz, M.w, M.h, M.d);
    }
    // puntos de control
    for (const C of VV.checks) {
      if (CP !== C && near(p, C, 1.3, 2.2)) { if (CP) { CP.on = false; } CP = C; C.on = true; fx('Punto de control ✦'); }
      const k = C.on ? 1 : 0.35; C.fl.material.opacity += (k - C.fl.material.opacity) * Math.min(1, dt * 4); C.fl.scale.setScalar((C.on ? 1.3 : 0.7) * (1 + Math.sin(now * 7 + C.x) * 0.06));
    }
    // portales
    for (const Pt of VV.portals) {
      Pt.disc.rotation.z += dt * 0.8; Pt.disc.material.opacity = 0.35 + Math.sin(now * 2 + Pt.x) * 0.1; if (Pt.cd > 0) { Pt.cd -= dt; continue; }
      if (Math.hypot(p.x - Pt.x, p.z - Pt.z) < 0.9 && p.y - Pt.y0 > -0.5 && p.y - Pt.y0 < Pt.h) {
        let to = null; const T = Pt.to && VV.byId[Pt.to];
        if (T && T.G) { to = [T.x + T.fx * 1.7, T.y0, T.z + T.fz * 1.7]; T.cd = 1.6; }
        else if (Pt.tz >= 0 && self.HM_ZONAS && HM_ZONAS.list && HM_ZONAS.list[Pt.tz]) { const Z = HM_ZONAS.list[Pt.tz]; to = [Z.x, topAt(Z.x, Z.z) + 0.05, Z.z]; }
        if (to) { Pt.cd = 1.6; teleport(to[0], Math.max(to[1], topAt(to[0], to[2], to[1] + 2.5)) + 0.05, to[2]); fx('✦'); try { document.documentElement.classList.add('hurt'); setTimeout(() => document.documentElement.classList.remove('hurt'), 160); } catch (e) {} }
      }
    }
    // luces: llama que parpadea y luciérnagas que vuelan
    for (const L of VV.lights) {
      const f = 1 - L.pk * (0.25 * (Math.sin(now * 13 + L.seed) * 0.5 + 0.5) + 0.2 * (Math.sin(now * 5.3 + L.seed * 2) * 0.5 + 0.5));
      L.pool.material.opacity = 0.32 * L.li * f; if (L.fl) L.fl.material.opacity = (L.k === 'cristal' ? 0.6 : 0.9) * f;
      if (L.core && L.k === 'antorcha') L.core.scale.set(1, 0.85 + 0.3 * f, 1);
      if (L.k === 'cristal' && L.core) { L.core.rotation.y += dt * 0.6; L.core.position.y = L.base + Math.sin(now * 1.3 + L.x) * 0.06; }
      for (const q of L.parts) { q.a += dt * q.sp; q.s.position.set(L.x + Math.cos(q.a) * q.rr, L.top + q.yy + Math.sin(now * 1.7 + q.a * 3) * 0.25, L.z + Math.sin(q.a * 1.3) * q.rr); q.s.material.opacity = 0.45 + 0.5 * (Math.sin(now * (2 + q.sp * 3) + q.a * 7) * 0.5 + 0.5); }
    }
  }
  // al caer, vuelves al último punto de control
  const resetRun0 = resetRun;
  resetRun = function () { const fell = pl.pos.y < -14; resetRun0(); if (fell && CP) { teleport(CP.x + 0.9, CP.top - 1.05, CP.z + 0.9); fx('De vuelta al punto de control'); } };
  /* ----- «Probar desde aquí» (HumanCreator → Juego en vivo) ----- */
  function estado(E) {
    try {
      if (Number.isInteger(E.fase) && E.fase >= 0 && E.fase < HPH.length) { PH.force = E.fase + 1; phaseApply(E.fase, true); }
      if (Number.isInteger(E.nivel) && E.nivel > 0) { XP.lvl = Math.min(60, E.nivel); XP.xp = 0; addXP(0); }
      if (Number.isInteger(E.lobo)) { const D = wolf(); if (D) { D.wph = Math.max(0, Math.min(4, E.lobo)); } }
      if (E.hora !== undefined && self.HM_V15) HM_V15.apply(Object.assign({}, HM_V15.V, { hora: E.hora === null ? undefined : E.hora }), 'live');
      if (isFinite(E.x) && isFinite(E.z)) teleport(E.x, topAt(E.x, E.z) + 0.1, E.z);
      fx('Probando desde aquí');
    } catch (e) { console.warn('[estado]', e); }
  }
  try { const ch = new BroadcastChannel('hm-studio'); ch.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'estado') estado(d); }); } catch (e) {}
  return { tick, estado, get CP() { return CP; } };
})();
const prevF2 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF2) prevF2(dt, now); try { VIVO.tick(Math.min(dt, 0.1), now); } catch (e) {} };
self.HM_VIVO_DBG = () => ({ VV, VIVO, resetRun: () => resetRun() });
} catch (e) { console.error('HumanCreator HC2 tick', e); }
