/* ---------- HumanCreator HC2 · mundo vivo: objetos que hacen algo, luces y senderos ----------
   Se arman antes de que las mascotas calculen sus caminos (así los senderos cuentan y las cajas de cada objeto también).
   Lo que se mueve (puertas, plataformas, palancas, portales, puntos de control, luces) lo anima 33c en cada cuadro. */
const HM_VIVO = (() => { try {
  let P = null;
  try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo) P = p.mundo; } catch (e) {}
  const OUT = { doors: [], levers: [], movers: [], checks: [], portals: [], lights: [], flies: [], byId: {}, sendas: 0 };
  if (!P) return OUT;
  const W = WORLD, n = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const col = (v, d) => typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? parseInt(v.replace('#', ''), 16) : typeof v === 'number' && isFinite(v) ? v : d;
  const box = (cx, cz, w, d, y0, h) => { const b = { min: new V3(cx - w / 2, y0, cz - d / 2), max: new V3(cx + w / 2, y0 + h, cz + d / 2), id: boxes.length }; boxes.push(b); return b; };
  const mesh = (g, c, x, y, z, o) => { const m = new THREE.Mesh(g, o && o.basic ? new THREE.MeshBasicMaterial({ color: c, transparent: !!o.op, opacity: o.op || 1, depthWrite: !o.op, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending }) : W.worldMat(c, o && o.glow ? { emissive: c } : undefined)); m.position.set(x, y, z); if (!(o && o.basic)) { m.castShadow = m.receiveShadow = true; W.outline(m, 0.012); } scene.add(m); return m; };
  const glow = (c, x, y, z, s, op) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: c, transparent: true, opacity: op || 1, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(s); g.position.set(x, y, z); scene.add(g); return g; };
  // charco de luz en el suelo (degradé suave que se suma)
  const POOL = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; })();
  const pool = (c, x, y, z, r, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: POOL, color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.06, z); m.renderOrder = 2; scene.add(m); return m; };
  const deg = v => n(v, 0, -720, 720) * Math.PI / 180;
  for (const o of (Array.isArray(P.props) ? P.props.slice(0, 200) : [])) {
    if (!o || typeof o !== 'object') continue;
    const mark = scene.children.length, markB = boxes.length;
    const t = o.t, x = n(o.x, 0, -82, 82), z = n(o.z, 0, -82, 82), y0 = n(o.y, t === 'movil' ? 1.5 : 0, 0, 20), rot = o.r === 90, c = col(o.c, 0x8a6a42), id = typeof o.id === 'string' ? o.id : '';
    try {
      if (t === 'puerta') {                                               // se hunde en el suelo al abrirse
        let w = n(o.w, 2, 0.5, 12), d = n(o.d, 0.4, 0.15, 3); const h = n(o.h, 2.6, 0.8, 8); if (rot) [w, d] = [d, w];
        const m = mesh(new THREE.BoxGeometry(w, h, d), col(o.c, 0x8a6a42), x, y0 + h / 2, z);
        const fr = mesh(new THREE.BoxGeometry(rot ? d + 0.12 : w + 0.5, 0.25, rot ? w + 0.5 : d + 0.12), 0x4a3f3a, x, y0 + h + 0.12, z);   // dintel
        const D = { id, x, z, y0, w, d, h, m, b: box(x, z, w, d, y0, h), mode: o.modo === 'palanca' ? 'palanca' : 'auto', cierra: o.cierra !== false, k: 0, on: false, opened: false };
        OUT.doors.push(D); if (id) OUT.byId[id] = D;
      } else if (t === 'palanca') {
        const base = mesh(new THREE.BoxGeometry(0.5, 0.35, 0.5), 0x4a3f3a, x, y0 + 0.175, z), piv = new THREE.Group(); piv.position.set(x, y0 + 0.35, z); piv.rotation.y = rot ? Math.PI / 2 : 0; scene.add(piv);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.8, 8), W.worldMat(col(o.c, 0xc9a45c))); arm.position.y = 0.4; const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), W.worldMat(0xb3382c)); knob.position.y = 0.82;
        const hand = new THREE.Group(); hand.add(arm, knob); hand.rotation.z = 0.6; piv.add(hand);
        box(x, z, 0.5, 0.5, y0, 0.35);
        const L = { id, x, z, y0, hand, links: Array.isArray(o.links) ? o.links.filter(s => typeof s === 'string').slice(0, 12) : [], on: false, inside: false };
        OUT.levers.push(L); if (id) OUT.byId[id] = L;
      } else if (t === 'movil') {
        let w = n(o.w, 3, 0.6, 14), d = n(o.d, 3, 0.6, 14); const h = n(o.h, 0.4, 0.15, 3); if (rot) [w, d] = [d, w];
        const m = mesh(new THREE.BoxGeometry(w, h, d), col(o.c, 0x9d8ae0), x, y0 + h / 2, z);
        const rim = mesh(new THREE.BoxGeometry(w + 0.06, 0.05, d + 0.06), 0xffd27a, x, y0 + h + 0.005, z, { basic: true, op: 0.5 });
        const M = { id, x, z, y0, w, d, h, m, rim, b: box(x, z, w, d, y0, h), modo: ['linea', 'vertical', 'circulo'].includes(o.modo) ? o.modo : 'linea', dist: n(o.dist, 6, 0.5, 30), vel: n(o.vel, 1.5, 0.2, 8), pausa: n(o.pausa, 0.6, 0, 6), dir: deg(o.ry), act: o.act === 'palanca' ? 'palanca' : 'siempre', on: o.act !== 'palanca', t: 0, ox: 0, oy: 0, oz: 0 };
        OUT.movers.push(M); if (id) OUT.byId[id] = M;
      } else if (t === 'control') {
        const ped = mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.9, 10), 0x6a6370, x, y0 + 0.45, z), bowl = mesh(new THREE.CylinderGeometry(0.38, 0.22, 0.2, 12), 0x4a3f3a, x, y0 + 1.0, z);
        const fl = glow(col(o.c, 0xffd27a), x, y0 + 1.3, z, 0.7, 0.35); box(x, z, 0.8, 0.8, y0, 1.1);
        const C = { id, x, z, y0, fl, top: y0 + 1.1, on: false }; OUT.checks.push(C); if (id) OUT.byId[id] = C;
      } else if (t === 'portal') {
        const h = n(o.h, 3, 1.6, 8), r = h / 2 - 0.1, cc = col(o.c, 0x9ffff2), G = new THREE.Group(); G.position.set(x, y0, z); G.rotation.y = deg(o.ry) + (rot ? Math.PI / 2 : 0); scene.add(G);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 10, 40), W.worldMat(0x6a6370)); ring.position.y = h / 2; ring.castShadow = true; G.add(ring); W.outline(ring, 0.012);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(r - 0.06, 40), new THREE.MeshBasicMaterial({ color: cc, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); disc.position.y = h / 2; G.add(disc);
        const g2 = glow(cc, x, y0 + h / 2, z, h * 1.1, 0.4);
        for (const s of [-1, 1]) { const ft = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.6), W.worldMat(0x4a3f3a)); ft.position.set(s * r, 0.15, 0); G.add(ft); }
        const Pt = { id, x, z, y0, h, G, disc, g2, fx: Math.sin(G.rotation.y), fz: Math.cos(G.rotation.y), to: typeof o.to === 'string' ? o.to : '', tz: Number.isInteger(o.tz) ? o.tz : -1, cd: 0 };
        OUT.portals.push(Pt); if (id) OUT.byId[id] = Pt;
      } else if (t === 'luz') {                                            // antorcha, cristal, farol o luciérnagas
        const k = ['antorcha', 'cristal', 'farol', 'luciernagas'].includes(o.k) ? o.k : 'antorcha', cc = col(o.c, k === 'cristal' ? 0x9ffff2 : k === 'luciernagas' ? 0xd8ff8a : k === 'farol' ? 0xffd27a : 0xffa24a);
        const h = n(o.h, k === 'luciernagas' ? 1.6 : 2, 0.3, 8), r = n(o.r, 6, 1.5, 20), li = n(o.li, 1, 0.2, 2), pk = n(o.pk, k === 'antorcha' ? 0.45 : k === 'luciernagas' ? 0.6 : 0.1, 0, 1), top = y0 + h;
        const L = { x, z, y0, k, c: cc, r, li, pk, top, parts: [], pool: pool(cc, x, y0, z, r * 0.75, 0.32 * li), seed: Math.random() * 100 };
        if (k === 'antorcha') { mesh(new THREE.CylinderGeometry(0.05, 0.07, h, 7), 0x4a3426, x, y0 + h / 2, z); mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.18, 8), 0x2e2a28, x, top, z);
          L.fl = glow(cc, x, top + 0.25, z, 1.3 * li, 0.95); L.core = mesh(new THREE.ConeGeometry(0.09, 0.32, 7), 0xffe2a0, x, top + 0.22, z, { basic: true }); box(x, z, 0.2, 0.2, y0, h); }
        else if (k === 'farol') { mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 8), 0x3d4552, x, y0 + h / 2, z); L.core = mesh(new THREE.BoxGeometry(0.28, 0.34, 0.28), cc, x, top + 0.15, z, { glow: true }); L.fl = glow(cc, x, top + 0.15, z, 1.6 * li, 0.85); box(x, z, 0.24, 0.24, y0, h); }
        else if (k === 'cristal') { L.core = mesh(new THREE.OctahedronGeometry(0.32, 0), cc, x, y0 + Math.max(0.6, h * 0.5), z, { glow: true }); L.core.scale.y = 1.6; mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.16, 8), 0x5a5466, x, y0 + 0.08, z); L.fl = glow(cc, x, y0 + Math.max(0.6, h * 0.5), z, 2.4 * li, 0.6); L.base = L.core.position.y; box(x, z, 0.5, 0.5, y0, Math.max(0.9, h * 0.6)); }
        else { const N = 16; for (let i = 0; i < N; i++) { const s = glow(cc, x, top, z, 0.16, 0.95); L.parts.push({ s, a: Math.random() * 6.28, rr: 0.4 + Math.random() * 1.6, yy: (Math.random() - 0.3) * 1.2, sp: 0.4 + Math.random() * 0.8 }); } }
        OUT.lights.push(L);
        try { HM_PROPS.lights.push({ x, z, r, cr: new THREE.Object3D(), base: 0 }); } catch (e) {}   // las sombras no se acercan (como los cristales)
      }
    } catch (e) { console.warn('[vivo]', t, e); }
    if (id && scene.children.length > mark) { const objs = scene.children.slice(mark); try { HM_PROPS.reg[id] = { objs, boxes: boxes.slice(markB), x, z, vivo: OUT.byId[id] || OUT.lights[OUT.lights.length - 1] }; } catch (e) {} for (const m of objs) m.userData.hcId = id; }   // HC4: editar en vivo
  }
  /* ----- senderos: una cinta sobre el suelo; las mascotas los prefieren ----- */
  const SUELO = { tierra: 0x7a5a3e, piedra: 0x9a948a, musgo: 0x5fd8b0, arena: 0xd9c08a };
  const NX0 = -92, NC = 0.5, NW = 368, pref = new Uint8Array(NW * NW); let anyPref = false;
  for (const S of (Array.isArray(P.sendas) ? P.sendas.slice(0, 40) : [])) {
    try {
      const pts = (Array.isArray(S.p) ? S.p : []).filter(q => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1])).slice(0, 400).map(q => [n(q[0], 0, -85, 85), n(q[1], 0, -85, 85)]); if (pts.length < 2) continue;
      const w = n(S.w, 1.6, 0.4, 8), s = SUELO[S.s] ? S.s : 'tierra', c = col(S.c, SUELO[s]), hw = w / 2, pos = [], idx = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        const yy = 0.045 + (i % 2) * 0.001; pos.push(pts[i][0] - dz * hw, yy, pts[i][1] + dx * hw, pts[i][0] + dz * hw, yy, pts[i][1] - dx * hw);
        if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const mat = W.worldMat(c, s === 'musgo' ? { emissive: new THREE.Color(c).multiplyScalar(0.4).getHex() } : undefined); const mm = mat; mm.polygonOffset = true; mm.polygonOffsetFactor = -3; mm.polygonOffsetUnits = -3; mm.side = THREE.DoubleSide;
      const m = new THREE.Mesh(g, mm); m.receiveShadow = true; m.userData.drape = 1; scene.add(m);
      for (const q of [pts[0], pts[pts.length - 1]]) { const cap = new THREE.Mesh(new THREE.CircleGeometry(hw, 16), mm); cap.rotation.x = -Math.PI / 2; cap.position.set(q[0], 0.044, q[1]); cap.receiveShadow = true; cap.userData.drape = 1; scene.add(cap); }
      // celdas del mapa de caminos de las mascotas que quedan sobre el sendero
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], i0 = Math.max(0, Math.floor((Math.min(ax, bx) - hw - NX0) / NC)), i1 = Math.min(NW - 1, Math.ceil((Math.max(ax, bx) + hw - NX0) / NC)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - hw - NX0) / NC)), j1 = Math.min(NW - 1, Math.ceil((Math.max(az, bz) + hw - NX0) / NC));
        const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
        for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const px = NX0 + (k + 0.5) * NC, pz = NX0 + (j + 0.5) * NC, u = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2)); if (Math.hypot(px - ax - vx * u, pz - az - vz * u) <= hw) { pref[j * NW + k] = 1; anyPref = true; } }
      }
      OUT.sendas++;
    } catch (e) { console.warn('[sendero]', e); }
  }
  if (anyPref) self.HM_NAVPREF = pref;
  return OUT;
} catch (e) { console.error('HumanCreator mundo vivo', e); return { doors: [], levers: [], movers: [], checks: [], portals: [], lights: [], byId: {}, sendas: 0 }; } })();
