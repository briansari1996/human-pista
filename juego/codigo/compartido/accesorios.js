/* ---------- StudioHuman: accesorios (el mismo código arma lo que ves en el Studio y lo que aparece en el juego) ----------
   build(tipo, color, mat, escala) devuelve un grupo listo para colgar de la cabeza, el pecho o el lomo.
   mat(color, {glow, clear}) lo pone cada lado (el juego usa sus materiales de luz y sombra; el Studio, los suyos). */
const HMACC = (() => {
  const T = THREE, TAU = Math.PI * 2;
  const LIST = {
    nino: {
      cabeza: [['sombrero', 'Sombrero de paja'], ['capucha', 'Capucha'], ['corona', 'Corona de luz'], ['gafas', 'Gafas de vuelo'], ['orejas', 'Orejas de lobo'], ['flor', 'Flor'], ['cinta', 'Cinta de luz']],
      cuello: [['bufanda', 'Bufanda'], ['medallon', 'Medallón'], ['collarLuz', 'Collar de luz']],
      espalda: [['capa', 'Capa'], ['mochila', 'Mochila'], ['alas', 'Alas de luz'], ['baston', 'Bastón'], ['farol', 'Farolito']]
    },
    lobo: {
      cabeza: [['corona', 'Corona de luz'], ['flor', 'Flor'], ['cuerno', 'Cuerno de luz']],
      cuello: [['panuelo', 'Pañuelo'], ['collar', 'Collar con campana'], ['bufanda', 'Bufanda']],
      lomo: [['manta', 'Manta'], ['alforjas', 'Alforjas'], ['alas', 'Alas de luz']]
    },
    sombra: [['sombrero', 'Sombrero'], ['capucha', 'Capucha'], ['bufanda', 'Bufanda'], ['farol', 'Farolito'], ['mezcla', 'Un poco de todo']]
  };
  const DEFC = { sombrero: 0xd9b25f, capucha: 0x4a3f6b, corona: 0xffd27a, gafas: 0x7a5232, orejas: 0x8a8580, flor: 0xff8fb5, cinta: 0x9ffff2, bufanda: 0xb3382c, medallon: 0xd4a73c, collarLuz: 0x9ffff2,
    capa: 0x6b3fa0, mochila: 0x8a6a42, alas: 0xc9b4ff, baston: 0x6e4a2e, farol: 0xffd27a, cuerno: 0xfff3c4, panuelo: 0xb3382c, collar: 0x2bb5a5, manta: 0x2f5d8a, alforjas: 0x8a6a42 };
  const GLOW = { corona: 1, cinta: 1, collarLuz: 1, alas: 1, cuerno: 1, farol: 1 };
  const darker = (c, k) => { const o = new T.Color(c); o.multiplyScalar(k); return o.getHex(); };
  function mesh(geo, m, x, y, z, p) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }
  const ell = (rx, ry, rz, m, x, y, z, p, seg) => { const g = new T.SphereGeometry(1, seg || 12, Math.round((seg || 12) * 0.75)); g.scale(rx, ry, rz); return mesh(g, m, x, y, z, p); };
  /* where: 'cabeza' (centro y radio de la cabeza), 'cuello'/'espalda' (pecho), 'lomo' (cuerpo del lobo) */
  function build(kind, color, mat, A) {
    A = A || {}; const g = new T.Group(), sway = [], c = typeof color === 'number' ? color : DEFC[kind] !== undefined ? DEFC[kind] : 0xffffff;
    const m1 = mat(c, { glow: !!GLOW[kind] }), m2 = mat(darker(c, 0.6), {}), gold = mat(0xd4a73c, {}), lite = mat(0xfff3c4, { glow: true });
    const cy = A.cy !== undefined ? A.cy : 0.14, r = A.r || 0.125, s = r / 0.125;   // cabeza: centro y radio (el niño: 0,14 · 12,5 cm)
    g.userData.kind = kind;
    switch (kind) {
      /* --- cabeza --- */
      case 'sombrero': { const b = mesh(new T.CylinderGeometry(0.24 * s, 0.25 * s, 0.012 * s, 28), m1, 0, cy + 0.098 * s, 0, g); b.rotation.x = -0.08;
        mesh(new T.CylinderGeometry(0.108 * s, 0.124 * s, 0.09 * s, 22), m1, 0, cy + 0.14 * s, -0.004, g); const t = mesh(new T.TorusGeometry(0.122 * s, 0.012 * s, 6, 24), m2, 0, cy + 0.112 * s, -0.004, g); t.rotation.x = Math.PI / 2; break; }
      case 'capucha': { const geo = new T.SphereGeometry(0.148 * s, 18, 12, 0, TAU, 0, Math.PI * 0.62); const h = mesh(geo, mat(c, { side: 2 }), 0, cy + 0.012 * s, -0.016 * s, g); h.scale.set(1.04, 1.08, 1.1); h.rotation.x = -0.32;
        const tip = mesh(new T.ConeGeometry(0.05 * s, 0.12 * s, 8), m1, 0, cy + 0.03 * s, -0.16 * s, g); tip.rotation.x = -2.2; break; }
      case 'corona': { const t = mesh(new T.TorusGeometry(0.1 * s, 0.009 * s, 6, 26), m1, 0, cy + 0.125 * s, -0.005, g); t.rotation.x = Math.PI / 2;
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, k = mesh(new T.ConeGeometry(0.012 * s, (i % 2 ? 0.04 : 0.06) * s, 5), m1, Math.sin(a) * 0.1 * s, cy + (0.15 + (i % 2 ? 0 : 0.01)) * s, Math.cos(a) * 0.1 * s - 0.005, g); k.rotation.z = -Math.sin(a) * 0.25; k.rotation.x = Math.cos(a) * 0.25; } break; }
      case 'gafas': { const t = mesh(new T.TorusGeometry(0.124 * s, 0.009 * s, 6, 26), m2, 0, cy + 0.07 * s, 0, g); t.rotation.x = Math.PI / 2 - 0.2;
        for (const sd of [1, -1]) { const l = mesh(new T.CylinderGeometry(0.032 * s, 0.032 * s, 0.024 * s, 16), m1, 0.045 * sd * s, cy + 0.085 * s, 0.1 * s, g); l.rotation.x = Math.PI / 2 - 0.35; const gl = mesh(new T.CylinderGeometry(0.024 * s, 0.024 * s, 0.026 * s, 16), mat(0x9ffff2, { glow: true }), 0.045 * sd * s, cy + 0.085 * s, 0.101 * s, g); gl.rotation.x = Math.PI / 2 - 0.35; } break; }
      case 'orejas': for (const sd of [1, -1]) { const e = mesh(new T.ConeGeometry(0.042 * s, 0.11 * s, 4), m1, 0.07 * sd * s, cy + 0.125 * s, -0.01 * s, g); e.rotation.z = -0.35 * sd; e.rotation.y = Math.PI / 4; e.scale.z = 0.55;
        const i2 = mesh(new T.ConeGeometry(0.026 * s, 0.07 * s, 4), mat(0xffb3a7, {}), 0.07 * sd * s, cy + 0.118 * s, 0.002 * s, g); i2.rotation.z = -0.35 * sd; i2.rotation.y = Math.PI / 4; i2.scale.z = 0.4; } break;
      case 'flor': { const p = new T.Group(); p.position.set(0.098 * s, cy + 0.07 * s, 0.045 * s); p.rotation.set(0.2, 0.9, 0.3); g.add(p);
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ell(0.016 * s, 0.01 * s, 0.006 * s, m1, Math.cos(a) * 0.018 * s, Math.sin(a) * 0.018 * s, 0, p, 8).rotation.z = a; } ell(0.011 * s, 0.011 * s, 0.008 * s, gold, 0, 0, 0.004 * s, p, 8); break; }
      case 'cinta': { const t = mesh(new T.TorusGeometry(0.121 * s, 0.01 * s, 6, 28), m1, 0, cy + 0.06 * s, 0, g); t.rotation.x = Math.PI / 2 - 0.15; const k = ell(0.02 * s, 0.014 * s, 0.01 * s, m1, 0, cy + 0.075 * s, 0.118 * s, g, 8); k.userData.glow = 1; break; }
      case 'cuerno': { const h = mesh(new T.ConeGeometry(0.014 * s, 0.09 * s, 8), m1, 0, cy + 0.07 * s, 0.03 * s, g); h.rotation.x = 0.35; break; }
      /* --- cuello (en el pecho del niño: la base del cuello está a 28 cm) --- */
      case 'bufanda': { const ny = A.ny !== undefined ? A.ny : 0.285, rr = A.nr || 0.082, t = mesh(new T.TorusGeometry(rr, rr * 0.4, 8, 20), m1, 0, ny, 0.004, g); t.rotation.x = Math.PI / 2 + (A.tilt || 0);
        const tl = new T.Group(); tl.position.set(rr * 0.6, ny - rr * 0.2, A.front ? rr * 0.9 : -rr * 0.9); g.add(tl); mesh(new T.BoxGeometry(rr * 0.6, rr * 2.6, rr * 0.18), m1, 0, -rr * 1.2, 0, tl);
        const st = mesh(new T.BoxGeometry(rr * 0.62, rr * 0.12, rr * 0.2), m2, 0, -rr * 2.3, 0, tl); st.userData.ol = 0; tl.rotation.x = A.front ? -0.25 : 0.25; sway.push({ o: tl, ax: 'x', k: A.front ? -1 : 1, base: tl.rotation.x }); break; }
      case 'medallon': { const t = mesh(new T.TorusGeometry(0.105, 0.004, 6, 30), gold, 0, 0.258, 0.02, g); t.rotation.x = Math.PI / 2 - 0.42;
        const d = mesh(new T.CylinderGeometry(0.03, 0.03, 0.008, 18), m1, 0, 0.17, 0.152, g); d.rotation.x = Math.PI / 2 - 0.25; mesh(new T.SphereGeometry(0.012, 10, 8), lite, 0, 0.17, 0.158, g); break; }
      case 'collarLuz': { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, fr = Math.max(0, Math.cos(a)), fp = Math.cos(a) < 0.15 ? 0 : Math.pow(fr, 1.6); mesh(new T.SphereGeometry(i % 3 ? 0.011 : 0.016, 8, 6), i % 3 ? m1 : lite, 0.1 * Math.sin(a) * (1 - 0.3 * fp), 0.27 - 0.16 * fp, 0.09 * Math.cos(a) + 0.085 * fp, g); } break; }
      case 'panuelo': { const ny = A.ny || 0.075, t = mesh(new T.TorusGeometry(0.062, 0.012, 6, 18), m1, 0, ny, 0.085, g); t.rotation.x = 0.95;
        const tri = mesh(new T.ConeGeometry(0.055, 0.085, 3), m1, 0, ny - 0.05, 0.13, g); tri.rotation.set(Math.PI + 0.35, 0, 0); tri.scale.z = 0.35; sway.push({ o: tri, ax: 'x', k: -0.6, base: tri.rotation.x }); break; }
      case 'collar': { const ny = A.ny || 0.075, t = mesh(new T.TorusGeometry(0.06, 0.009, 6, 18), m1, 0, ny, 0.085, g); t.rotation.x = 0.95; mesh(new T.SphereGeometry(0.016, 10, 8), gold, 0, ny - 0.045, 0.135, g); break; }
      /* --- espalda del niño (pecho: atrás está en z ≈ -0,14) --- */
      case 'capa': { const p = new T.Group(); p.position.set(0, 0.27, -0.13); g.add(p); const cp = mesh(new T.BoxGeometry(0.36, 0.66, 0.014), mat(c, { side: 2 }), 0, -0.33, -0.012, p); cp.geometry.translate(0, 0, 0);
        mesh(new T.BoxGeometry(0.38, 0.03, 0.03), m2, 0, 0, 0.004, p); p.rotation.x = 0.16; sway.push({ o: p, ax: 'x', k: 1, base: 0.16, cape: true }); break; }
      case 'mochila': { mesh(new T.BoxGeometry(0.24, 0.28, 0.12), m1, 0, 0.1, -0.21, g); mesh(new T.BoxGeometry(0.25, 0.09, 0.13), m2, 0, 0.22, -0.212, g); mesh(new T.BoxGeometry(0.16, 0.1, 0.03), m2, 0, 0.03, -0.28, g);
        for (const sd of [1, -1]) { const st = mesh(new T.BoxGeometry(0.03, 0.3, 0.012), m2, 0.09 * sd, 0.15, 0.12, g); st.rotation.x = -0.1; const st2 = mesh(new T.BoxGeometry(0.03, 0.04, 0.24), m2, 0.09 * sd, 0.29, -0.03, g); st2.rotation.x = 0.2; } break; }
      case 'alas': { const wm = mat(c, { glow: true, clear: true, side: 2 }); for (const sd of [1, -1]) { const p = new T.Group(); p.position.set(0.06 * sd * (A.wx || 1), (A.wy !== undefined ? A.wy : 0.18), A.wz !== undefined ? A.wz : -0.15); g.add(p);
          const w1 = ell(0.2 * (A.ws || 1), 0.075 * (A.ws || 1), 0.008, wm, 0.17 * sd * (A.ws || 1), 0.06 * (A.ws || 1), 0, p, 14); w1.rotation.z = 0.45 * sd; const w2 = ell(0.13 * (A.ws || 1), 0.05 * (A.ws || 1), 0.007, wm, 0.12 * sd * (A.ws || 1), -0.03 * (A.ws || 1), 0, p, 12); w2.rotation.z = 0.1 * sd;
          p.rotation.y = -0.45 * sd; sway.push({ o: p, ax: 'z', k: sd, base: 0, wing: true }); } break; }
      case 'baston': { const b = mesh(new T.CylinderGeometry(0.012, 0.014, 1.15, 8), m1, 0, 0.08, -0.18, g); b.rotation.z = 0.62; mesh(new T.SphereGeometry(0.03, 12, 10), lite, -0.33, 0.55, -0.18, g); break; }
      case 'farol': { const p = new T.Group(); p.position.set(A.fx !== undefined ? A.fx : 0.12, A.fy !== undefined ? A.fy : 0.05, A.fz !== undefined ? A.fz : -0.2); g.add(p);
        mesh(new T.CylinderGeometry(0.006, 0.006, 0.12, 6), m2, 0, 0.06, 0, p); const box = mesh(new T.CylinderGeometry(0.035, 0.04, 0.07, 6), m2, 0, -0.02, 0, p); box.userData.ol = 0;
        mesh(new T.SphereGeometry(0.026, 12, 10), lite, 0, -0.02, 0, p).userData.glow = 1; sway.push({ o: p, ax: 'x', k: 1.4, base: 0 }); break; }
      /* --- lomo del lobo --- */
      case 'manta': { const geo = new T.SphereGeometry(1, 18, 10, 0, TAU, 0, Math.PI * 0.42); const b = mesh(geo, mat(c, { side: 2 }), 0, 0.02, 0, g); b.scale.set(0.085, 0.085, 0.14);
        const st = mesh(new T.TorusGeometry(0.075, 0.006, 6, 20), m2, 0, 0.03, 0.05, g); st.rotation.y = Math.PI / 2; st.scale.set(1, 1.05, 0.95); break; }
      case 'alforjas': { for (const sd of [1, -1]) { const bx = mesh(new T.BoxGeometry(0.035, 0.065, 0.1), m1, 0.083 * sd, 0.02, -0.02, g); bx.rotation.z = 0.12 * sd; mesh(new T.BoxGeometry(0.037, 0.02, 0.102), m2, 0.086 * sd, 0.05, -0.02, g); }
        mesh(new T.BoxGeometry(0.17, 0.012, 0.05), m2, 0, 0.1, -0.02, g); break; }
      default: return null;
    }
    g.userData.sway = sway; return g;
  }
  // movimiento suave: capa y bufanda se levantan al correr; las alas aletean
  function tick(g, speed, air, now) {
    if (!g || !g.userData.sway) return;
    for (const S of g.userData.sway) {
      if (S.wing) { S.o.rotation[S.ax] = S.k * (0.12 * Math.sin(now * (air ? 9 : 2.2)) + (air ? 0.25 : 0)); continue; }
      const lift = Math.min(1, speed / 8) * (S.cape ? 1.05 : 0.7) + (air ? 0.3 : 0), wob = Math.sin(now * (4 + speed)) * 0.06 * (0.3 + Math.min(1, speed / 6));
      S.o.rotation[S.ax] = S.base + S.k * (lift + wob);
    }
  }
  return { LIST, DEFC, build, tick };
})();
