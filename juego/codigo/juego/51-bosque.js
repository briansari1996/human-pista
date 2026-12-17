try {   // Escenario 1 · bosquecito simple alrededor del árbol (28 nov 2026)
/* 14 árboles chicos de tres tipos (redondo, pino y abedul blanco), 5 troncos caídos, 7 tocones cortados, 5 rocas, 18 arbustos y hongos
   (brillan un poco de noche). Lugares fijos (siempre igual), lejos del arroyo, de la salida y de las cosas del árbol grande.
   · Troncos de los árboles: se pueden usar para anclarse (tree). Troncos caídos, tocones y rocas: se pisan, se saltan y suenan a madera.
   · Copas y arbustos se mecen con el viento y cambian con la estación (otoño amarillo y naranja, invierno pelado y con nieve; el pino
     siempre verde). Si chocas un árbol corriendo, se sacude.
   · Todas sus cajas llevan inv (la cámara las atraviesa) y entran a la física cuando carga (las pelotas rebotan en ellos). */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const E = () => self.HM_ESC, CL = () => self.HM_CLIMA || { season: 'verano', snowK: 0, night: 0 };
  const here = () => { const e = E(); return !!(e && e.S.built && inLab() && e.inside()); };
  let sd = 1234; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280, rr = (a, b) => a + r() * (b - a);
  const X = { built: false, trees: [], bushes: [], shrooms: [], cols: [], phys: false };
  // lo que hay que respetar (relativo al árbol grande)
  const KEEP = [[0, 0, 7], [0, -10, 3], [1.6, -8, 2], [3.2, -5, 2], [-3.8, 2.3, 2.5], [6, 8, 3], [-9, 5, 3], [10, -4, 3.5], [-6, -4, 2], [4, -7, 2], [9, 3, 2], [-3, 8, 2], [-11, 2, 2], [2, 12, 2], [13, -9, 2], [-8, -12, 2], [-20, -22, 11.5], [-3.5, -12.5, 2], [-5.3, -15.8, 2], [-7.2, -19.2, 2]];   // 54 · el Claro de los elementos y su camino de piedras
  function free(x, z, pad) {
    const e = E(); if (Math.abs(x) > 36 || Math.abs(z) > 36) return false;
    for (const [a, b, rad] of KEEP) if (Math.hypot(x - a, z - b) < rad + pad) return false;
    try { const p = V(e.EX + x, e.LY, e.EZ + z); if (self.HM_ARROYO && (HM_ARROYO.inStream(p) || HM_ARROYO.inStream(p.clone().add(V(pad + 1, 0, 0))) || HM_ARROYO.inStream(p.clone().add(V(-pad - 1, 0, 0))) || HM_ARROYO.inStream(p.clone().add(V(0, 0, pad + 1))) || HM_ARROYO.inStream(p.clone().add(V(0, 0, -pad - 1))))) return false; } catch (er) {}
    for (const o of X.cols) if (Math.hypot(x - o.x, z - o.z) < pad + o.r) return false;
    return true;
  }
  function spot(rMin, rMax, pad) { for (let t = 0; t < 60; t++) { const a = rr(0, 6.283), d = rr(rMin, rMax), x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, pad)) return [x, z]; } return null; }
  function col(x, y, z, w, h, d, o) { const e = E(), b = { min: V(e.EX + x - w / 2, e.LY + y, e.EZ + z - d / 2), max: V(e.EX + x + w / 2, e.LY + y + h, e.EZ + z + d / 2), id: 99000 + X.cols.length, lab: 1, esc: 1, inv: true }; if (o) Object.assign(b, o); boxes.push(b); X.cols.push({ x, z, r: Math.max(w, d) / 2, b }); return b; }
  const M = { bark: new T.MeshLambertMaterial({ color: 0x6b4a33, flatShading: true }), bark2: new T.MeshLambertMaterial({ color: 0x5a3d2a, flatShading: true }), birch: new T.MeshLambertMaterial({ color: 0xe8e2d6, flatShading: true }),
    ring: new T.MeshLambertMaterial({ color: 0xc9a274 }), rock: new T.MeshLambertMaterial({ color: 0x8a857e, flatShading: true }), pine: new T.MeshLambertMaterial({ color: 0x2f5a35, flatShading: true }),
    stem: new T.MeshLambertMaterial({ color: 0xf0e6d2 }), cap: new T.MeshLambertMaterial({ color: 0xc0463a, emissive: 0x000000 }), cap2: new T.MeshLambertMaterial({ color: 0xd9a24a, emissive: 0x000000 }) };
  const SEAS = { primavera: [0x6aa84f, 0x7cbf5a, 0x8fcf6a], verano: [0x4e8a3e, 0x5d9c47, 0x447a37], otono: [0xd98a2b, 0xe0b13a, 0xc4552a], invierno: [0x7d8c72, 0x8a9a80, 0x6d7f62] };
  const blob = (rad, c) => { const m = new T.Mesh(new T.IcosahedronGeometry(rad, 1), new T.MeshLambertMaterial({ color: c, flatShading: true })); m.castShadow = true; return m; };

  function build() {
    const e = E(); if (!e || !e.S.built || X.built || !self.HM_ARROYO || !HM_ARROYO.pts.length) return; X.built = true; const LY = e.LY;
    // árboles
    for (let i = 0; i < 14; i++) {
      const p = spot(11, 35, 2.2); if (!p) continue; const [x, z] = p, kind = i % 5 === 0 ? 'pino' : i % 4 === 1 ? 'abedul' : 'redondo';
      const H = kind === 'pino' ? rr(5, 8) : rr(3.6, 6), g = new T.Group(); g.position.set(e.EX + x, LY, e.EZ + z); scene.add(g);
      const tr = new T.Mesh(new T.CylinderGeometry(0.16, 0.26, H * (kind === 'pino' ? 0.5 : 0.75), 7), kind === 'abedul' ? M.birch : M.bark); tr.position.y = H * (kind === 'pino' ? 0.25 : 0.375); tr.castShadow = true; g.add(tr);
      const crown = new T.Group(); crown.position.y = kind === 'pino' ? H * 0.3 : H * 0.72; g.add(crown); const blobs = [];
      if (kind === 'pino') { for (let k = 0; k < 4; k++) { const c = new T.Mesh(new T.ConeGeometry(1.5 - k * 0.3, 1.8, 8), M.pine); c.position.y = k * 1.0 + 0.6; c.castShadow = true; crown.add(c); } }
      else { const n = kind === 'abedul' ? 3 : 4; for (let k = 0; k < n; k++) { const b = blob(rr(0.9, 1.4) * (kind === 'abedul' ? 0.8 : 1), SEAS.verano[k % 3]); b.position.set(rr(-0.7, 0.7), rr(0, 1.1), rr(-0.7, 0.7)); crown.add(b); blobs.push(b); b.userData.s0 = b.scale.clone(); } }
      col(x, 0, z, 0.5, H * (kind === 'pino' ? 0.9 : 0.8), 0.5, { tree: true, bosque: 1 });
      X.trees.push({ g, crown, blobs, kind, ph: r() * 6, shake: 0, x, z });
    }
    // troncos caídos (alineados a los ejes para que su caja calce)
    for (let i = 0; i < 5; i++) { const L = rr(2.8, 4.6), rad = rr(0.25, 0.34), p = spot(8, 34, L / 2 + 0.6); if (!p) continue; const [x, z] = p, alongX = r() < 0.5;
      const m = new T.Mesh(new T.CylinderGeometry(rad, rad * 1.08, L, 9), M.bark); m.rotation.z = alongX ? Math.PI / 2 : 0; m.rotation.x = alongX ? 0 : Math.PI / 2; m.position.set(e.EX + x, LY + rad, e.EZ + z); m.castShadow = true; scene.add(m);
      for (const s of [-1, 1]) { const c = new T.Mesh(new T.CircleGeometry(rad * 0.95, 9), M.ring); c.position.set(e.EX + x + (alongX ? s * L / 2 * 1.001 : 0), LY + rad, e.EZ + z + (alongX ? 0 : s * L / 2 * 1.001)); c.rotation.y = alongX ? s * Math.PI / 2 : (s > 0 ? 0 : Math.PI); scene.add(c); }
      col(x, 0, z, alongX ? L : rad * 2, rad * 2, alongX ? rad * 2 : L); }
    // tocones cortados
    for (let i = 0; i < 7; i++) { const p = spot(6, 35, 1); if (!p) continue; const [x, z] = p, rad = rr(0.28, 0.45), h = rr(0.3, 0.6);
      const m = new T.Mesh(new T.CylinderGeometry(rad, rad * 1.15, h, 9), M.bark2); m.position.set(e.EX + x, LY + h / 2, e.EZ + z); m.castShadow = true; scene.add(m); const t = new T.Mesh(new T.CircleGeometry(rad, 10), M.ring); t.rotation.x = -Math.PI / 2; t.position.set(e.EX + x, LY + h + 0.002, e.EZ + z); scene.add(t);
      col(x, 0, z, rad * 1.8, h, rad * 1.8); shrooms(x + rad * 1.2, z, 3); }
    // rocas
    for (let i = 0; i < 5; i++) { const p = spot(9, 35, 1.4); if (!p) continue; const [x, z] = p, s = rr(0.5, 0.85); const m = new T.Mesh(new T.IcosahedronGeometry(s, 0), M.rock); m.scale.set(1.2, 0.75, 1); m.rotation.y = r() * 6; m.position.set(e.EX + x, LY + s * 0.55, e.EZ + z); m.castShadow = true; scene.add(m); col(x, 0, z, s * 2, s * 1.1, s * 1.8); }
    // arbustos (solo se ven)
    for (let i = 0; i < 18; i++) { const p = spot(7, 36, 0.8); if (!p) continue; const [x, z] = p, g = new T.Group(); g.position.set(e.EX + x, LY, e.EZ + z); scene.add(g); const blobs = [];
      for (let k = 0; k < 3; k++) { const b = blob(rr(0.35, 0.6), SEAS.verano[k % 3]); b.position.set(rr(-0.4, 0.4), rr(0.25, 0.45), rr(-0.4, 0.4)); g.add(b); blobs.push(b); } X.bushes.push({ g, blobs, ph: r() * 6, x, z }); X.cols.push({ x, z, r: 0.6 }); }
    // hongos junto a los árboles
    for (const t of X.trees) shrooms(t.x + rr(-0.8, 0.8), t.z + rr(-0.8, 0.8), 2 + Math.floor(r() * 3));
  }
  function shrooms(x, z, n) { const e = E(); for (let k = 0; k < n; k++) { const g = new T.Group(); g.position.set(e.EX + x + rr(-0.35, 0.35), e.LY, e.EZ + z + rr(-0.35, 0.35)); const s = rr(0.6, 1.2); const st = new T.Mesh(new T.CylinderGeometry(0.018 * s, 0.022 * s, 0.09 * s, 5), M.stem); st.position.y = 0.045 * s; g.add(st); const cp = new T.Mesh(new T.SphereGeometry(0.05 * s, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), r() < 0.5 ? M.cap : M.cap2); cp.position.y = 0.085 * s; g.add(cp); scene.add(g); X.shrooms.push(g); } }

  // las cajas entran a la física cuando carga
  function physAdd() { const F = self.HM_FIS3; if (X.phys || !F || !F.F.world) return; X.phys = true; const C = F.F.C; for (const o of X.cols) { if (!o.b) continue; const b = o.b, hx = (b.max.x - b.min.x) / 2, hy = (b.max.y - b.min.y) / 2, hz = (b.max.z - b.min.z) / 2; const s = new C.Body({ mass: 0, material: F.F.mats.mG }); s.addShape(new C.Box(new C.Vec3(hx, hy, hz))); s.position.set(b.min.x + hx, b.min.y + hy, b.min.z + hz); F.F.world.addBody(s); } }

  const _c = new T.Color();
  function tick(dt, now) {
    const e = E(), C = CL(), W = self.HM_VIENTO, k = W ? W.k : 0.4, sea = C.season || 'verano', cols = SEAS[sea] || SEAS.verano, snow = C.snowK || 0, hs = Math.hypot(pl.vel.x, pl.vel.z);
    for (const t of X.trees) {
      const dP = Math.hypot(pl.pos.x - (e.EX + t.x), pl.pos.z - (e.EZ + t.z)); if (dP < 0.75 && hs > 2.5) t.shake = 1; t.shake = Math.max(0, t.shake - dt * 1.2);
      const sw = Math.sin(now * 1.4 + t.ph) * (0.015 + k * 0.035) + Math.sin(now * 12 + t.ph) * 0.05 * t.shake;
      t.crown.rotation.z = -(W ? W.dir.x : 1) * (0.02 + k * 0.04) + sw; t.crown.rotation.x = (W ? W.dir.z : 0) * (0.02 + k * 0.04) + sw * 0.6;
      if (t.kind === 'pino') { t.crown.children.forEach(c => c.material.color.setHex(0x2f5a35).lerp(_c.set(0xeef2f6), snow * 0.5)); continue; }
      const want = sea === 'invierno' ? 0.35 : 1, tint = t.kind === 'abedul' && sea === 'otono' ? [0xf0c03a, 0xe8b030, 0xf4d050] : cols;
      t.blobs.forEach((b, i) => { b.material.color.lerp(_c.set(tint[i % 3]).lerp(new T.Color(0xf4f7fb), snow * 0.6), Math.min(1, dt * 0.5)); const s0 = b.userData.s0; b.scale.lerp(V(s0.x * want, s0.y * want, s0.z * want), Math.min(1, dt * 0.4)); });
    }
    for (const b of X.bushes) { b.g.rotation.z = Math.sin(now * 1.7 + b.ph) * (0.02 + k * 0.05); const dP = Math.hypot(pl.pos.x - (e.EX + b.x), pl.pos.z - (e.EZ + b.z)); if (dP < 0.9 && hs > 0.5) b.g.rotation.x = Math.sin(now * 18) * 0.12; else b.g.rotation.x *= 0.9;
      b.blobs.forEach((m, i) => m.material.color.lerp(_c.set(cols[i % 3]).lerp(new T.Color(0xf4f7fb), snow * 0.7), Math.min(1, dt * 0.5))); }
    const glowK = (C.night || 0) * 0.5; M.cap.emissive.setRGB(0.35 * glowK, 0.08 * glowK, 0.25 * glowK); M.cap2.emissive.setRGB(0.3 * glowK, 0.22 * glowK, 0.05 * glowK);
  }

  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      const e = E(); if (!e || !e.S.built) return; if (!X.built) build(); if (!X.built) return; physAdd();
      if (!here() || (self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on)) return;
      tick(Math.min(0.05, dt), now);
    } catch (er) { console.error('Bosque', er); }
  };
  self.HM_BOSQUE = X;
})();
} catch (e) { console.error('Bosque', e); }
