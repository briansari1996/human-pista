/* ---------- v12 · ojos y peinados (el MISMO código en el juego y en StudioHuman) ----------
   Ojos (niño y lobo): forma, inclinación, iris de color, pupila, brillo.
   Peinados del niño: se construyen con piezas suaves sobre la cabeza; color = el del pelo, volumen ajustable.
   Todo lo que no se toca queda exactamente como antes. */
self.HM_FACE = (() => {
  const EYEF = {                                              // ancho, alto, inclinación (hacia afuera)
    anime: ['Grandes (anime)', 1, 1, 0], redondos: ['Redondos', 0.85, 1.12, 0], almendrados: ['Almendrados', 1.08, 0.72, 0.16],
    rasgados: ['Rasgados', 1.15, 0.5, 0.3], grandes: ['Muy grandes', 1.25, 1.3, 0], entrecerrados: ['Entrecerrados', 1.05, 0.38, 0.05],
    tristes: ['Caídos (tristes)', 1, 0.8, -0.22], fieros: ['Fieros', 1.1, 0.6, 0.38]
  };
  const HAIR = { corto: 'Corto (el de siempre)', rapado: 'Rapado', desordenado: 'Desordenado', flequillo: 'Flequillo', coleta: 'Coleta', mono: 'Moño de monje', largo: 'Largo', puntas: 'En punta' };
  const num = (v, d, a, b) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  const hexN = (v, d) => { if (typeof v === 'number') return v; if (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v)) return parseInt(v.replace('#', ''), 16); return d; };
  const basic = c => { const m = new THREE.MeshBasicMaterial({ color: c }); m.userData.noSplit = true; return m; };
  const sph = (rx, ry, rz, mat, x, y, z, seg) => { const g = new THREE.SphereGeometry(1, seg || 14, Math.max(6, (seg || 14) - 4)); g.scale(rx, ry, rz); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; return m; };

  /* --- ojos --- */
  function eye(e, side, o, kind) {                            // e: la malla del ojo (sus hijos son los brillos)
    const u = e.userData;
    if (!u.f12) { u.f12 = { g0: e.geometry, rz: e.rotation.z, kids: e.children.map(c => ({ c, p: c.position.clone(), s: c.scale.clone() })) }; e.geometry.computeBoundingBox(); u.f12.bb = e.geometry.boundingBox.clone(); }
    const F = u.f12, S = EYEF[o.forma] || EYEF.anime, sx = S[1], sy = S[2];
    const sig = [o.forma, sx, sy].join();
    if (u.f12sig !== sig) { if (e.geometry !== F.g0) e.geometry.dispose(); e.geometry = (sx === 1 && sy === 1) ? F.g0 : F.g0.clone().scale(sx, sy, 1); u.f12sig = sig; }
    e.rotation.z = F.rz + S[3] * side;
    const br = o.brillo;
    for (const k of F.kids) { k.c.position.set(k.p.x * sx, k.p.y * sy, k.p.z); k.c.scale.copy(k.s).multiplyScalar(br); k.c.visible = br > 0.02; }
    // iris y pupila (se crean la primera vez que se piden)
    const bb = F.bb, w = (bb.max.x - bb.min.x) / 2 * sx, h = (bb.max.y - bb.min.y) / 2 * sy, zf = bb.max.z * 0.82;
    if ((o.iris !== null || o.pupila > 0) && !u.f12ir) {
      const ir = sph(1, 1, 0.25, basic(0x000000), 0, 0, zf, 16), pu = sph(1, 1, 0.25, basic(0x080808), 0, 0, zf + 0.0005, 14);
      ir.castShadow = pu.castShadow = false; ir.userData.ol = pu.userData.ol = 1; e.add(ir); e.add(pu); u.f12ir = { ir, pu };
      for (const k of F.kids) { k.c.renderOrder = 2; }      // los brillos siempre encima del iris
    }
    if (u.f12ir) {
      const { ir, pu } = u.f12ir, r = Math.min(w, h) * (kind === 'lobo' ? 0.95 : 0.78);
      ir.visible = o.iris !== null; if (ir.visible) { ir.material.color.setHex(o.iris); ir.scale.set(r * 1.0, r * 1.05, r); ir.position.z = zf; }
      pu.visible = o.pupila > 0.02; if (pu.visible) { const pr = r * 0.48 * o.pupila; pu.scale.set(kind === 'lobo' && o.forma === 'fieros' ? pr * 0.45 : pr, pr * 1.05, pr); pu.position.z = zf + 0.0006; }
    }
  }
  function opts(N, kind) {
    return { forma: EYEF[N.ojoForma] ? N.ojoForma : 'anime', brillo: num(N.brillo, 1, 0, 2.2), pupila: num(N.pupila, 0, 0, 1.6), iris: N.iris !== undefined && N.iris !== null && N.iris !== '' ? hexN(N.iris, null) : null };
  }
  /* niño: EYES = mallas de los ojos */
  function kidEyes(EYES, N) { const o = opts(N || {}, 'nino'); for (const e of EYES || []) if (e) eye(e, Math.sign(e.position.x) || 1, o, 'nino'); }
  /* lobo: ojos (ámbar) y sus pupilas oscuras */
  function wolfEyes(eyes, pupils, N) {
    const o = opts(N || {}, 'lobo'), S = EYEF[o.forma] || EYEF.anime;
    for (const e of eyes || []) if (e) eye(e, Math.sign(e.position.x) || 1, Object.assign({}, o, { pupila: 0, iris: null }), 'lobo');
    for (const p of pupils || []) if (p) {                      // la pupila del lobo: forma y tamaño
      const u = p.userData; if (!u.f12p) u.f12p = { s: p.scale.clone(), rz: p.rotation.z };
      const k = o.pupila > 0 ? o.pupila : 1; p.scale.set(u.f12p.s.x * S[1] * k * (o.forma === 'fieros' ? 0.5 : 1), u.f12p.s.y * S[2] * k, u.f12p.s.z);
      p.rotation.z = u.f12p.rz + S[3] * (Math.sign(p.position.x) || 1);
      for (const c of p.children) { const cu = c.userData; if (!cu.f12s) cu.f12s = c.scale.clone(); c.scale.copy(cu.f12s).multiplyScalar(o.brillo); c.visible = o.brillo > 0.02; }
    }
    for (const e of eyes || []) if (e && e.material && e.material.color) {   // color propio de los ojos (sin tocar el material compartido)
      const u = e.userData;
      if (o.iris !== null) { if (!u.f12m0) { u.f12m0 = e.material; e.material = e.material.clone(); } e.material.color.setHex(o.iris); }
      else if (u.f12m0) { e.material.dispose(); e.material = u.f12m0; u.f12m0 = null; }
    }
  }

  /* --- peinados --- */
  function buildHair(style, mat) {
    const G = new THREE.Group(), add = (...a) => G.add(sph(...a.slice(0, 3), mat, ...a.slice(3)));
    const cap = (y = 0.2, k = 1) => add(0.122 * k, 0.1 * k, 0.132 * k, 0, y, -0.01, 18);
    switch (style) {
      case 'rapado': add(0.118, 0.085, 0.127, 0, 0.19, -0.01, 18); break;
      case 'desordenado': cap(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, m = sph(0.035, 0.06, 0.03, mat, Math.sin(a) * 0.075, 0.27 + (i % 3) * 0.008, Math.cos(a) * 0.075 - 0.01, 10); m.rotation.set(Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7); G.add(m); } add(0.1, 0.045, 0.05, 0, 0.21, 0.098, 12); break;
      case 'flequillo': cap(); for (const x of [-0.06, -0.02, 0.02, 0.06]) { const m = sph(0.028, 0.055, 0.02, mat, x, 0.19, 0.118, 10); m.rotation.z = x * 2.5; G.add(m); } break;
      case 'coleta': cap(); add(0.1, 0.04, 0.05, 0, 0.205, 0.095, 12); add(0.032, 0.032, 0.032, 0, 0.2, -0.14, 10); { const m = sph(0.03, 0.1, 0.03, mat, 0, 0.11, -0.17, 12); m.rotation.x = 0.35; G.add(m); } break;
      case 'mono': add(0.118, 0.085, 0.127, 0, 0.19, -0.01, 18); add(0.05, 0.045, 0.05, 0, 0.29, -0.03, 14); break;
      case 'largo': cap(0.2, 1.03); add(0.1, 0.04, 0.05, 0, 0.205, 0.095, 12); add(0.125, 0.14, 0.06, 0, 0.12, -0.095, 16); for (const sd of [1, -1]) add(0.035, 0.12, 0.05, 0.105 * sd, 0.1, -0.02, 12); break;
      case 'puntas': cap(); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2, m = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.14, 8), mat); m.position.set(Math.sin(a) * 0.08, 0.27, Math.cos(a) * 0.04 - 0.05); m.rotation.set(-0.5, 0, -Math.sin(a) * 0.9); m.castShadow = true; G.add(m); } break;
      default: return null;                                     // corto: el pelo de siempre
    }
    G.traverse(o => { if (o.isMesh) o.userData.f12h = 1; });
    return G;
  }
  function kidHair(hair, N, mat) {                              // hair: el grupo del pelo (su escala y visibilidad las maneja la fase)
    if (!hair) return; const u = hair.userData, style = HAIR[N && N.peinado] ? N.peinado : 'corto', vol = num(N && N.peloVol, 1, 0.6, 1.6);
    if (!u.f12) u.f12 = { orig: hair.children.slice() };
    if (u.f12style !== style) {
      if (u.f12g) { hair.remove(u.f12g); u.f12g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); u.f12g = null; }
      const G = buildHair(style, mat || (u.f12.orig[0] && u.f12.orig[0].material));
      for (const c of u.f12.orig) c.visible = !G;
      if (G) { const P = new THREE.Group(); P.position.set(0, 0.23, -0.01); G.position.set(0, -0.23, 0.01); P.add(G); hair.add(P); u.f12g = P; }   // crece desde la coronilla (no tapa los ojos)
      u.f12style = style;
    }
    const tgt = u.f12g;
    if (tgt) tgt.scale.set(vol, 1 + (vol - 1) * 0.45, vol); else for (const c of u.f12.orig) { const cu = c.userData; if (!cu.f12s) cu.f12s = c.scale.clone(); c.scale.copy(cu.f12s).multiplyScalar(vol); }
  }
  return { EYEF, HAIR, kidEyes, wolfEyes, kidHair };
})();
