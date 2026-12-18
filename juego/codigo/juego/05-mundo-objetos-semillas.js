/* ---------- StudioHuman: objetos que pusiste en el mapa ----------
   Cajas, plataformas, muros, pilares, escaleras, rampas, puentes, vallas, bancos, troncos, rocas, árboles, faroles, hongos,
   y los que hacen algo: trampolines (te lanzan alto), anillos de luz (dan experiencia y energía) y cristales (dan luz: las sombras no se acercan).
   Se agregan antes de que las mascotas calculen sus caminos, así el lobo también sabe saltarlos y subirse. */
const HM_PROPS = (() => { try {
  let list = []; const GMETA = {};
  try {
    if (localStorage.getItem('hm-studio-on') !== '0') {
      const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null');
      if (p && p.app === 'StudioHuman' && p.mundo && Array.isArray(p.mundo.props)) list = p.mundo.props.slice(0, 200);
      if (p && p.app === 'StudioHuman' && p.mundo && Array.isArray(p.mundo.modelos)) for (const q of p.mundo.modelos) if (q && typeof q.id === 'string' && q.h > 0) GMETA[q.id] = q;   // v14: tus modelos 3D
    }
  } catch (e) {}
  const sig = JSON.stringify(list), OUT = { sig, n: list.length, tramp: [], rings: [], lights: [], reg: {} };
  const W = WORLD, n = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const col = (v, d) => typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? parseInt(v.replace('#', ''), 16) : typeof v === 'number' && isFinite(v) ? v : d;
  const DEFC = { caja: 0x6e4a2e, plataforma: 0x8f8b84, muro: 0xb7ad9c, pilar: 0x7d7486, tronco: 0x5c4232, roca: 0x8d8579, arbol: 0x4f8a3a, farol: 0xffd27a, escalera: 0xb7ad9c,
    rampa: 0xa89f8f, puente: 0x7a5a3e, valla: 0x8a6a42, banco: 0x6e4a2e, hongo: 0x9ffff2, trampolin: 0x9b6cff, anillo: 0xffd27a, cristal: 0x9ffff2 };
  const solid = (cx, cz, w, d, y0, h) => boxes.push({ min: new V3(cx - w / 2, y0, cz - d / 2), max: new V3(cx + w / 2, y0 + h, cz + d / 2), id: boxes.length });
  const mesh = (geo, c, x, y, z, o) => { const m = new THREE.Mesh(geo, o && o.basic ? new THREE.MeshBasicMaterial({ color: c, transparent: !!o.op, opacity: o.op || 1, depthWrite: !o.op }) : W.worldMat(c, o && o.glow ? { emissive: c } : undefined)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !(o && o.basic); scene.add(m); if (!(o && o.basic)) W.outline(m, 0.012); return m; };
  const glow = (c, x, y, z, s) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(s); g.position.set(x, y, z); scene.add(g); return g; };
  // escalones (escalera y rampa): el niño y el lobo los suben caminando
  function steps(x, z, y0, w, d, h, along, c, ramp) {
    const k = ramp ? Math.max(4, Math.min(40, Math.round(h / 0.18))) : Math.max(2, Math.min(24, Math.round(h / 0.3))), sh = h / k;
    for (let i = 0; i < k; i++) {
      const sx = along ? w / k : w, sz = along ? d : d / k, cx = along ? x - w / 2 + sx * (i + 0.5) : x, cz = along ? z : z - d / 2 + sz * (i + 0.5);
      if (!ramp) mesh(new THREE.BoxGeometry(sx, sh * (i + 1), sz), c, cx, y0 + sh * (i + 1) / 2, cz);
      solid(cx, cz, sx, sz, y0, sh * (i + 1));
    }
    if (ramp) {                                                             // la rampa se ve lisa (por dentro son escalones bajitos)
      const len = along ? w : d, ang = Math.atan2(h, len), L = Math.hypot(h, len), m = mesh(new THREE.BoxGeometry(along ? L : w, 0.12, along ? d : L), c, x, y0 + h / 2 - 0.05, z);
      if (along) m.rotation.z = ang; else m.rotation.x = -ang;
      const s2 = mesh(new THREE.BoxGeometry(along ? 0.1 : w, h, along ? d : 0.1), c, along ? x + w / 2 - 0.05 : x, y0 + h / 2, along ? z : z + d / 2 - 0.05);
    }
  }
  const DSIZE = { caja: [2, 2, 1], plataforma: [4, 4, 0.4], muro: [6, 0.5, 3], pilar: [1, 1, 4], escalera: [3, 1.5, 2], tronco: [4, 0.8, 0.8], roca: [2, 1.6, 1.2], arbol: [1, 1, 5], farol: [0.3, 0.3, 2.6],
    rampa: [4, 2, 1.5], puente: [8, 2, 0.3], valla: [5, 0.3, 1], banco: [1.8, 0.6, 0.5], hongo: [0.6, 0.6, 1.2], trampolin: [2, 2, 0.5], anillo: [2, 0.3, 2], cristal: [6, 6, 1.6] };
  const GLBD = n => (typeof n === 'number' && isFinite(n) ? n : 0) * Math.PI / 180;
  const model = (o, x, y0, z, fit, h, ry, keep, done) => {          // v14: pone tu modelo 3D (llega un momento después: se lee del aparato)
    const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = ry; scene.add(g);
    HM_GLB.fill(g, o.m, { fit, h, style: (o.est || (GMETA[o.m] || {}).est) === 'original' ? 'original' : 'dibujo', ok: () => { for (const k of keep) { scene.remove(k); const i = W.CROWNS.indexOf(k); if (i >= 0) W.CROWNS.splice(i, 1); } if (done) done(); } });
  };
  for (const o of list) {
    if (!o || typeof o !== 'object') continue;
    const mark = scene.children.length, markB = boxes.length;
    try {
      if (o.t === 'modelo') {                                           // v14: un modelo 3D tuyo (su caja la pisan y la trepan el niño y el lobo)
        const M = GMETA[o.m], x = n(o.x, 0, -82, 82), z = n(o.z, 0, -82, 82), y0 = n(o.y, 0, 0, 20); if (!M || !self.HM_GLB) continue;
        const h = n(o.h, M.h, 0.1, 40), k = h / M.h, ry = GLBD(o.ry) + (o.r === 90 ? Math.PI / 2 : 0), cs = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry));
        const w = M.w * k * cs + M.d * k * sn, d = M.w * k * sn + M.d * k * cs;
        const ph = new THREE.Mesh(new THREE.BoxGeometry(M.w * k, h, M.d * k), new THREE.MeshBasicMaterial({ color: 0xc9b4ff, transparent: true, opacity: 0.22, depthWrite: false }));
        ph.position.set(x, y0 + h / 2, z); ph.rotation.y = ry; scene.add(ph);
        model(o, x, y0, z, null, h, ry, [ph], () => { scene.remove(ph); ph.geometry.dispose(); });
        if (!o.pas) solid(x, z, Math.max(0.2, w * 0.92), Math.max(0.2, d * 0.92), y0, h);
        continue;
      }
      const t = o.t, x = n(o.x, 0, -82, 82), z = n(o.z, 0, -82, 82), y0 = n(o.y, 0, 0, 20), rot = o.r === 90;
      const DS = DSIZE[t] || [2, 2, 1]; let w = n(o.w, DS[0], 0.3, 30), d = n(o.d, DS[1], 0.3, 30); const h = n(o.h, DS[2], 0.1, 25);   // v14: las medidas que no cambiaste son las del Studio if (rot) [w, d] = [d, w];
      const c = col(o.c, DEFC[t] || 0x8f8b84);
      if (t === 'caja' || t === 'plataforma' || t === 'muro' || t === 'puente') { mesh(new THREE.BoxGeometry(w, h, d), c, x, y0 + h / 2, z); solid(x, z, w, d, y0, h); }
      else if (t === 'pilar') { const r = Math.min(w, d) / 2; mesh(new THREE.CylinderGeometry(r * 0.9, r, h, 16), c, x, y0 + h / 2, z); solid(x, z, r * 1.8, r * 1.8, y0, h); }
      else if (t === 'tronco') { const r = h / 2, len = Math.max(w, d), along = w >= d, m = mesh(new THREE.CylinderGeometry(r, r * 1.08, len, 12), c, x, y0 + r, z); if (along) m.rotation.z = Math.PI / 2; else m.rotation.x = Math.PI / 2; solid(x, z, along ? len : 2 * r, along ? 2 * r : len, y0, 2 * r); }
      else if (t === 'roca') { const m = mesh(new THREE.DodecahedronGeometry(0.5, 0), c, x, y0 + h * 0.45, z); m.scale.set(w, h, d); solid(x, z, w * 0.85, d * 0.85, y0, h * 0.9); }
      else if (t === 'arbol') {
        const s = h / 4.2; mesh(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 3 * s, 7), 0x5c4232, x, y0 + 1.5 * s, z);
        for (let k = 0; k < 3; k++) { const f = mesh(new THREE.IcosahedronGeometry((1.3 + k * 0.12) * s, 1), c, x + (k - 1) * 0.55 * s, y0 + (3.1 + k * 0.6) * s, z + (k % 2 - 0.5) * 0.6 * s); f.userData.r = 1.4 * s; W.CROWNS.push(f); }
        solid(x, z, 0.6 * s, 0.6 * s, y0, 4 * s);
      }
      else if (t === 'farol') {
        mesh(new THREE.CylinderGeometry(0.07, 0.1, h, 8), 0x3d4552, x, y0 + h / 2, z); glow(c, x, y0 + h + 0.12, z, 1.7);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: c })); b.position.set(x, y0 + h + 0.12, z); scene.add(b);
        solid(x, z, 0.24, 0.24, y0, h);
      }
      else if (t === 'escalera') steps(x, z, y0, w, d, h, !rot, c, false);
      else if (t === 'rampa') steps(x, z, y0, w, d, h, !rot, c, true);
      else if (t === 'valla') { const L = Math.max(w, d), along = w >= d, nP = Math.max(2, Math.round(L / 1.2) + 1);
        for (let i = 0; i < nP; i++) { const f = -L / 2 + L * i / (nP - 1); mesh(new THREE.BoxGeometry(0.12, h, 0.12), c, x + (along ? f : 0), y0 + h / 2, z + (along ? 0 : f)); }
        for (const yy of [0.35, 0.8]) mesh(new THREE.BoxGeometry(along ? L : 0.06, 0.08, along ? 0.06 : L), c, x, y0 + h * yy, z);
        solid(x, z, along ? L : 0.2, along ? 0.2 : L, y0, h); }
      else if (t === 'banco') { const along = w >= d; mesh(new THREE.BoxGeometry(w, 0.08, d), c, x, y0 + h - 0.04, z);
        for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) mesh(new THREE.BoxGeometry(0.08, h - 0.08, 0.08), 0x3d3530, x + s1 * (w / 2 - 0.1), y0 + (h - 0.08) / 2, z + s2 * (d / 2 - 0.08));
        mesh(new THREE.BoxGeometry(along ? w : 0.06, 0.4, along ? 0.06 : d), c, x + (along ? 0 : -d / 2 + 0.03), y0 + h + 0.2, z + (along ? -d / 2 + 0.03 : 0));
        solid(x, z, w, d, y0, h); }
      else if (t === 'hongo') { const s = h; mesh(new THREE.CylinderGeometry(0.08 * s, 0.11 * s, 0.6 * s, 10), 0xe8e0d0, x, y0 + 0.3 * s, z);
        const cap = mesh(new THREE.SphereGeometry(0.32 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y0 + 0.56 * s, z, { glow: true }); cap.scale.y = 0.75;
        glow(c, x, y0 + 0.7 * s, z, 1.2 * s); solid(x, z, 0.2 * s, 0.2 * s, y0, 0.62 * s); }
      else if (t === 'trampolin') { const r = Math.min(w, d) / 2;
        mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 24), 0x3d3530, x, y0 + h / 2, z);
        const pad = mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.04, 24), c, x, y0 + h + 0.01, z, { glow: true });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.04, 8, 28), new THREE.MeshBasicMaterial({ color: c })); ring.rotation.x = Math.PI / 2; ring.position.set(x, y0 + h + 0.03, z); scene.add(ring);
        solid(x, z, r * 1.8, r * 1.8, y0, h); OUT.tramp.push({ x, z, r: r * 0.95, top: y0 + h, pow: n(o.pow, 1, 0.4, 2.5), pad, t: 0 }); }
      else if (t === 'anillo') { const r = Math.max(0.6, Math.min(w, h) / 2), ry = y0 + Math.max(r + 0.2, 1.2);
        const ring = mesh(new THREE.TorusGeometry(r, 0.07, 10, 36), c, x, ry, z, { glow: true }); if (rot) ring.rotation.y = Math.PI / 2;
        const g2 = glow(c, x, ry, z, r * 2.6); g2.material.opacity = 0.45; OUT.rings.push({ x, y: ry, z, r, ring, g2, cd: 0 }); }
      else if (t === 'cristal') { const s = h / 1.6;
        const cr = mesh(new THREE.OctahedronGeometry(0.42 * s, 0), c, x, y0 + 0.75 * s, z, { glow: true }); cr.scale.y = 1.7;
        mesh(new THREE.CylinderGeometry(0.35 * s, 0.45 * s, 0.18 * s, 8), 0x5a5466, x, y0 + 0.09 * s, z);
        const gl = glow(c, x, y0 + 0.9 * s, z, 3.2 * s); gl.material.opacity = 0.6;
        solid(x, z, 0.6 * s, 0.6 * s, y0, 1.4 * s); OUT.lights.push({ x, z, r: n(o.w, 6, 2, 18), cr, base: y0 + 0.75 * s }); }
      if (o.m && GMETA[o.m] && self.HM_GLB && !['anillo', 'escalera', 'rampa'].includes(t)) {   // v14: se ve como tu modelo (la caja para pisar queda igual)
        const keep = scene.children.slice(mark), ry = rot ? Math.PI / 2 : 0;
        if (o.mf) model(o, x, y0, z, rot ? [d, h, w] : [w, h, d], 0, ry, keep);
        else model(o, x, y0, z, null, h, ry, keep);
      }
    } catch (e) {}
    finally {                                                            // HC4: giro libre y registro (para editar en el juego en vivo)
      try {
        const objs = scene.children.slice(mark), bx = boxes.slice(markB), cx = n(o.x, 0, -82, 82), cz = n(o.z, 0, -82, 82);
        const ry = o.t !== 'modelo' && typeof o.ry === 'number' && isFinite(o.ry) && o.ry % 360 ? o.ry * Math.PI / 180 : 0;
        if (ry) {
          const c = Math.cos(ry), s2 = Math.sin(ry);
          for (const m of objs) { const dx = m.position.x - cx, dz = m.position.z - cz; m.position.x = cx + dx * c + dz * s2; m.position.z = cz - dx * s2 + dz * c; m.rotation.y += ry; }
          for (const b of bx) { const hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2, mx = (b.min.x + b.max.x) / 2 - cx, mz = (b.min.z + b.max.z) / 2 - cz, nx = cx + mx * c + mz * s2, nz = cz - mx * s2 + mz * c, ex = Math.abs(hx * c) + Math.abs(hz * s2), ez = Math.abs(hx * s2) + Math.abs(hz * c);
            b.min.x = nx - ex; b.max.x = nx + ex; b.min.z = nz - ez; b.max.z = nz + ez; }
        }
        if (typeof o.id === 'string') { OUT.reg[o.id] = { objs, boxes: bx, x: cx, z: cz }; for (const m of objs) m.userData.hcId = o.id; }
      } catch (e) {}
    }
  }
  return OUT;
} catch (e) { console.error('StudioHuman objetos', e); return { sig: '[]', n: 0, tramp: [], rings: [], lights: [] }; } })();
const FLOATS = [];                                     // (las plataformas flotantes del parque ya no están)
function addFloat(cx, by, cz, w, h, d) { const b = addBox(cx, by, cz, w, h, d, 0x9d8ae0); FLOATS.push({ b, x: cx, y: by, z: cz, w, d, ph: Math.random() * 6 }); return b; }

/* ---------- semillas de luz: la ruta de la Parte 1 (se recogen en orden) ---------- */
const ROUTE = [
  { name: 'Semilla · la fuente', color: 0xffd27a, css: '#ffd27a', p: [4, 2.5, 36], zone: [4, 36, 8] },
  { name: 'Semilla · la avenida', color: 0xffd27a, css: '#ffd27a', p: [-32, 3.4, -7.5], zone: [-32, -7, 8] },
  { name: 'Semilla · la torre caída', color: 0xffd27a, css: '#ffd27a', p: [36.5, 8.5, 1], zone: [35, 3, 8] },
];
const orbsEl = $('#orbs');
ROUTE.forEach((r, i) => {
  const g = new THREE.Group(); g.position.set(...r.p);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: WORLD.GLOW_TEX, color: 0xffd27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(1.7);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 80, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.32, depthWrite: false, fog: false }));
  beam.position.y = 40;
  g.add(core, halo, ring, beam); scene.add(g);
  r.g = g; r.core = core; r.ring = ring; r.beam = beam;
  const o = document.createElement('span'); o.className = 'orb'; o.style.setProperty('--c', r.css); o.title = r.name; orbsEl.appendChild(o); r.el = o;
});

const L1 = 0.468, L2 = 0.475;   // 28 nov 2026 · muslo y canilla de una persona promedio (antes 0,42 y 0,41)   // muslo y canilla (piernas algo más cortas: centro de gravedad más bajo)