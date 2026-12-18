/* ---------- HumanCreator HC11 · adornos del personaje (el MISMO código en el juego y en el Creator) ----------
   · Accesorios pegados a un hueso (los de siempre o tus modelos 3D) con posición, giro y tamaño.
   · Marcas y pinturas sobre el cuerpo (tatuajes espirituales, manchas del pelaje), con brillo y latido.
   · Formas nuevas de la cara: mandíbula, mejillas, largo de la nariz y grosor del cuello.
   · Pies firmes: el punto más bajo de los pies (o patas) para apoyarlos en el suelo.
   Lista: PK.adornos [{id, who, tipo: 'acc'|'marca', hueso, forma, m (modelo 3D), c, x, y, z, rx, ry, rz, s, br (brillo), late, fase}] */
self.HM_ADORNOS = (() => {
  const T = THREE, D2R = Math.PI / 180;
  const ACC = () => { try { return HMACC; } catch (e) { return self.HMACC || null; } };   // HMACC es const (no está en self)
  const BONES = {
    nino: [['cabeza', 'Cabeza'], ['pecho', 'Pecho'], ['espalda', 'Espalda'], ['cadera', 'Cadera'], ['brazoI', 'Brazo izq.'], ['brazoD', 'Brazo der.'], ['antebrazoI', 'Antebrazo izq.'], ['antebrazoD', 'Antebrazo der.'], ['manoI', 'Mano izq.'], ['manoD', 'Mano der.'], ['piernaI', 'Muslo izq.'], ['piernaD', 'Muslo der.'], ['canillaI', 'Canilla izq.'], ['canillaD', 'Canilla der.'], ['pieI', 'Pie izq.'], ['pieD', 'Pie der.']],
    lobo: [['cabeza', 'Cabeza'], ['cuello', 'Cuello'], ['pecho', 'Pecho'], ['lomo', 'Lomo'], ['cadera', 'Cadera'], ['cola', 'Cola'], ['puntaCola', 'Punta de la cola'], ['pataDI', 'Pata delantera izq.'], ['pataDD', 'Pata delantera der.'], ['pataTI', 'Pata trasera izq.'], ['pataTD', 'Pata trasera der.']]
  };
  // dónde queda cada hueso, según el muñeco (el del juego y el del Creator usan los mismos nombres)
  function bone(who, k, R) {
    if (who === 'nino') { const m = { cabeza: R.head, pecho: R.chest, espalda: R.chest, cadera: R.pelvis, brazoI: R.armL && R.armL.sh, brazoD: R.armR && R.armR.sh, antebrazoI: R.armL && R.armL.el, antebrazoD: R.armR && R.armR.el, manoI: R.armL && R.armL.wr, manoD: R.armR && R.armR.wr,
      piernaI: R.legL && R.legL.hip, piernaD: R.legR && R.legR.hip, canillaI: R.legL && R.legL.kn, canillaD: R.legR && R.legR.kn, pieI: R.legL && R.legL.an, pieD: R.legR && R.legR.an }; return m[k] || null; }
    const L = R.legs || [], tl = R.tail || [];
    const m = { cabeza: R.head, cuello: R.neck, pecho: R.front, lomo: R.body, cadera: R.rear, cola: tl[0], puntaCola: tl[tl.length - 1], pataDI: L[0] && L[0].lo, pataDD: L[1] && L[1].lo, pataTI: L[2] && L[2].lo, pataTD: L[3] && L[3].lo }; return m[k] || null;
  }
  // punto de partida de cada hueso (para que el adorno aparezca en un buen lugar aunque no lo muevas)
  const BASE = { nino: { cabeza: [0, 0.17, 0.12], pecho: [0, 0.16, 0.13], espalda: [0, 0.16, -0.13], cadera: [0, -0.02, 0.1], brazoI: [0.05, -0.12, 0], brazoD: [-0.05, -0.12, 0], antebrazoI: [0.04, -0.12, 0], antebrazoD: [-0.04, -0.12, 0], manoI: [0, -0.07, 0], manoD: [0, -0.07, 0], piernaI: [0, -0.2, 0.1], piernaD: [0, -0.2, 0.1], canillaI: [0, -0.18, 0.06], canillaD: [0, -0.18, 0.06], pieI: [0, -0.03, 0.08], pieD: [0, -0.03, 0.08] },
    lobo: { cabeza: [0, 0.07, 0.02], cuello: [0, 0.05, 0.05], pecho: [0, -0.02, 0.1], lomo: [0, 0.1, 0], cadera: [0, 0.08, -0.05], cola: [0, 0.03, -0.05], puntaCola: [0, 0.02, -0.04], pataDI: [0.03, -0.08, 0], pataDD: [-0.03, -0.08, 0], pataTI: [0.035, -0.08, 0], pataTD: [-0.035, -0.08, 0] } };
  /* ----- marcas: dibujos de línea blanca en una textura (el color lo pone el material) ----- */
  const MARCAS = [['espiral', '🌀 Espiral'], ['rayas', '≡ Rayas'], ['punto', '● Punto'], ['luna', '☾ Luna'], ['ojo', '◉ Ojo'], ['llama', '🔥 Llama'], ['hoja', '❦ Hoja'], ['sol', '☀ Sol'], ['ondas', '≈ Ondas'], ['mancha', '▓ Mancha']];
  const TEX = {};
  function tex(k) {
    if (TEX[k]) return TEX[k]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.translate(64, 64);
    const P = () => g.beginPath();
    if (k === 'espiral') { P(); for (let a = 0; a < 15; a += 0.1) { const r = 3 + a * 3.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    else if (k === 'rayas') for (const y of [-34, -11, 12, 35]) { P(); g.moveTo(-46, y); g.quadraticCurveTo(0, y - 10, 46, y); g.stroke(); }
    else if (k === 'punto') { P(); g.arc(0, 0, 34, 0, 7); g.fill(); }
    else if (k === 'luna') { P(); g.arc(0, 0, 46, 0.6, Math.PI * 2 - 0.6); g.arc(16, 0, 34, Math.PI * 2 - 0.85, 0.85, true); g.closePath(); g.fill(); }
    else if (k === 'ojo') { P(); g.moveTo(-52, 0); g.quadraticCurveTo(0, -46, 52, 0); g.quadraticCurveTo(0, 46, -52, 0); g.stroke(); P(); g.arc(0, 0, 15, 0, 7); g.fill(); }
    else if (k === 'llama') { P(); g.moveTo(0, 54); g.bezierCurveTo(-46, 30, -30, -10, -6, -54); g.bezierCurveTo(0, -20, 30, -26, 22, -2); g.bezierCurveTo(44, 18, 26, 50, 0, 54); g.fill(); }
    else if (k === 'hoja') { P(); g.moveTo(0, 54); g.bezierCurveTo(-50, 10, -30, -40, 0, -56); g.bezierCurveTo(30, -40, 50, 10, 0, 54); g.fill(); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 4; P(); g.moveTo(0, 50); g.lineTo(0, -46); g.stroke(); }
    else if (k === 'sol') { P(); g.arc(0, 0, 20, 0, 7); g.fill(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; P(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * 52, Math.sin(a) * 52); g.stroke(); } }
    else if (k === 'ondas') for (const y of [-24, 0, 24]) { P(); for (let x = -52; x <= 52; x += 4) g.lineTo(x, y + Math.sin(x / 9) * 8); g.stroke(); }
    else { P(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = 38 + (i % 3) * 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return (TEX[k] = t);
  }
  const PLANE = new T.PlaneGeometry(1, 1);
  const num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const hex = (v, d) => typeof v === 'number' ? v : typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? parseInt(v.replace('#', ''), 16) : d;
  /* ----- armar uno ----- */
  function build(A, who, matFn, glbStyle) {
    const hatK = A.tipo !== 'marca' && who === 'nino' && A.hueso === 'cabeza', B = hatK ? [0, 0, 0] : (BASE[who] || {})[A.hueso] || [0, 0, 0], g = new T.Group();   // un sombrero ya sabe dónde va la cabeza
    g.position.set(B[0] + num(A.x, 0, -1, 1), B[1] + num(A.y, 0, -1, 1), B[2] + num(A.z, 0, -1, 1));
    g.rotation.set(num(A.rx, 0, -360, 360) * D2R, num(A.ry, 0, -360, 360) * D2R, num(A.rz, 0, -360, 360) * D2R);
    const s = num(A.s, 1, 0.1, 5); g.scale.setScalar(s); g.userData.hcAd = A.id; g.userData.noSplit = true;
    if (A.tipo === 'marca') {
      const c = new T.Color(hex(A.c, 0x9ffff2)), br = num(A.br, 0.5, 0, 1), m = new T.MeshBasicMaterial({ map: tex(A.forma || 'espiral'), color: c.clone().multiplyScalar(1 + br * 1.6), transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide, toneMapped: br < 0.05 });
      const p = new T.Mesh(PLANE, m); p.scale.setScalar(0.08); p.renderOrder = 3; p.userData.ol = 1; p.userData.noSplit = true; g.add(p); g.userData.mk = { m, c, br, late: !!A.late };
    } else if (A.forma && A.forma.startsWith('glb:')) {
      if (self.HM_GLB) HM_GLB.fill(g, A.forma.slice(4), { h: 0.25, style: glbStyle || 'dibujo', shadow: true });
    } else if (ACC()) {
      try { const k = ACC().build(A.forma || 'flor', hex(A.c, undefined), matFn, A.hueso === 'cabeza' && who === 'nino' ? {} : { cy: 0, r: 0.06 }); if (k) g.add(k); } catch (e) {}
    }
    return g;
  }
  /* ----- poner todos en un muñeco (quita los que había) ----- */
  function apply(R, who, list, matFn, ph, o) {
    o = o || {}; if (!R) return [];
    for (const g of R._hcAd || []) { if (g.parent) g.parent.remove(g); g.traverse(m => { if (m.isMesh && m.material && m.material.map && !Object.values(TEX).includes(m.material.map)) {} }); }
    R._hcAd = [];
    for (const A of (Array.isArray(list) ? list : []).slice(0, 40)) {
      if (!A || A.who !== who) continue; if (typeof A.fase === 'number' && A.fase >= 0 && ph !== undefined && A.fase !== ph) continue;
      const par = bone(who, A.hueso, R); if (!par) continue; const g = build(A, who, matFn, o.glbStyle); par.add(g); R._hcAd.push(g);
    }
    return R._hcAd;
  }
  function tick(list, t) { for (const g of list || []) { const k = g.userData.mk; if (!k || !k.late) continue; const p = 0.55 + 0.45 * Math.sin(t * 2.4 + g.id); k.m.color.copy(k.c).multiplyScalar(1 + k.br * 1.6 * p); k.m.opacity = 0.65 + 0.3 * p; } }
  /* ----- formas nuevas de la cara ----- */
  function formas(head, neck, F) {
    if (!head) return; F = F || {};
    const near = (o, x, y, z) => Math.abs(Math.abs(o.position.x) - x) < 2e-3 && Math.abs(o.position.y - y) < 2e-3 && Math.abs(o.position.z - z) < 2e-3;
    let S = head.userData.hcF; if (!S) { const hm = head.children.filter(o => o.isMesh), snap = o => o && { o, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z, py: o.position.y, pz: o.position.z };
      S = head.userData.hcF = { jaw: snap(hm.find(o => near(o, 0, 0.065, 0.025))), chin: snap(hm.find(o => near(o, 0, 0.035, 0.085))), cheeks: hm.filter(o => near(o, 0.066, 0.108, 0.093)).map(snap), nose: snap(hm.find(o => near(o, 0, 0.12, 0.122))), neck: neck ? neck.children.filter(o => o.isMesh).map(snap) : [] }; }
    const j = num(F.mandibula, 1, 0.8, 1.25), mj = num(F.mejillas, 1, 0.4, 1.8), nl = num(F.narizLargo, 1, 0.7, 1.5), cw = num(F.cuelloAncho, 1, 0.8, 1.3);
    if (S.jaw) { S.jaw.o.scale.set(S.jaw.sx * j, S.jaw.sy * (0.8 + 0.2 * j), S.jaw.sz * (0.7 + 0.3 * j) * (0.95 + 0.05 * mj)); }
    if (S.chin) { S.chin.o.scale.set(S.chin.sx * j, S.chin.sy * j, S.chin.sz * j); S.chin.o.position.y = S.chin.py - (j - 1) * 0.02; }
    for (const c of S.cheeks) c.o.scale.set(c.sx * mj, c.sy * mj, c.sz);
    if (S.nose) { S.nose.o.scale.y = S.nose.o.scale.x * nl; S.nose.o.scale.z = S.nose.o.scale.x * (0.85 + 0.15 * nl); }   // el tamaño general lo pone «Nariz»
    for (const m of S.neck) { m.o.scale.x = m.sx * cw; m.o.scale.z = m.sz * cw; }
  }
  /* ----- pies firmes: lo más bajo de unos grupos (elipsoides de los pies, rodillas y patas) ----- */
  const INF = new WeakMap(), _v = new T.Vector3();
  function lowest(groups) {
    let lo = Infinity;
    for (const G of groups) { if (!G) continue; for (const m of G.children) {
      if (!m.isMesh || !m.visible || !m.geometry || m.geometry.type !== 'SphereGeometry') continue;
      let I = INF.get(m); if (!I) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; I = { c: new T.Vector3().addVectors(b.min, b.max).multiplyScalar(0.5), r: new T.Vector3().subVectors(b.max, b.min).multiplyScalar(0.5) }; INF.set(m, I); }
      const e = m.matrixWorld.elements, cy = e[1] * I.c.x + e[5] * I.c.y + e[9] * I.c.z + e[13], ext = Math.sqrt((e[1] * I.r.x) ** 2 + (e[5] * I.r.y) ** 2 + (e[9] * I.r.z) ** 2);
      lo = Math.min(lo, cy - ext); } }
    return lo;
  }
  /* el lobo 3D (malla con esqueleto): los vértices más bajos de cada pata, movidos por sus huesos */
  const SK = new WeakMap(), _p = new T.Vector3();
  function skinOf(R) {
    if (R._hcSkin) return R._hcSkin; if (R.w3 && R.w3.mesh) return (R._hcSkin = R.w3.mesh);   // el Creator
    const now = performance.now(); if (R._hcSkT && now - R._hcSkT < 1000) return null; R._hcSkT = now;
    let m = null; const root = R.g || R.model; if (root) root.traverse(q => { if (!m && q.isSkinnedMesh && q.userData.hm3d === 1) m = q; }); return (R._hcSkin = m);
  }
  function skinLow(mesh, R) {
    let C = SK.get(mesh.geometry);
    if (!C) {
      const B = mesh.skeleton.bones, G = mesh.geometry, P = G.attributes.position, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight; C = [];
      for (const L of R.legs || []) {
        const want = new Set([B.indexOf(L.paw), B.indexOf(L.lo)].filter(i => i >= 0)), cand = [];
        for (let v = 0; v < P.count; v++) { let bi = -1, bw = 0; for (let k = 0; k < 4; k++) { const w = SW.array[v * 4 + k]; if (w > bw) { bw = w; bi = SI.array[v * 4 + k]; } } if (want.has(bi)) cand.push([P.getY(v), v]); }
        cand.sort((a, b) => a[0] - b[0]); for (const c of cand.slice(0, 14)) C.push(c[1]);
      }
      SK.set(mesh.geometry, C);
    }
    const bt = (mesh.applyBoneTransform || mesh.boneTransform).bind(mesh), P = mesh.geometry.attributes.position; let lo = Infinity;
    for (const v of C) { _p.fromBufferAttribute(P, v); bt(v, _p); _p.applyMatrix4(mesh.matrixWorld); if (_p.y < lo) lo = _p.y; }
    return lo;
  }
  function wolfLow(R) { const m = skinOf(R); if (m && visibleUp(m)) { try { return skinLow(m, R); } catch (e) {} } return lowest(wolfFeet(R)); }
  const kidFeet = R => [R.legL.an, R.legL.toe, R.legL.kn, R.legR.an, R.legR.toe, R.legR.kn].filter(Boolean);
  const wolfFeet = R => (R.legs || []).flatMap(L => [L.paw, L.lo]).filter(Boolean);
  const visibleUp = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  return { BONES, BASE, MARCAS, bone, build, apply, tick, formas, lowest, kidFeet, wolfFeet, wolfLow, skinOf, visibleUp, tex };
})();
