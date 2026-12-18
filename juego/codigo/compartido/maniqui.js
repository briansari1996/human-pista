/* ---------- HM_MANIQUI: el personaje nuevo (maniquí tonificado + camisa tropical abierta) ----------
   El mismo código en el juego (pista) y en el Creator. Se monta sobre las articulaciones que ya existen
   (model, root, pelvis, spine, spine2, chest, neck, head, armL/armR {sh, el, wr, fg}, legL/legR {hip, kn, an, toe}),
   así todas las animaciones siguen funcionando igual. Las piezas viejas no se borran: se esconden (hideOld).
   Viene del visor «Human · Personaje nuevo». */
const HM_MANIQUI = (() => {
  const T = THREE;
  const GRAD = new T.DataTexture(new Uint8Array([175, 175, 175, 255, 225, 225, 225, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);   // 28 nov 2026 · sombras más suaves (antes la cara de sombra quedaba casi negra) GRAD.minFilter = GRAD.magFilter = T.NearestFilter; GRAD.needsUpdate = true;
  const OLU = { uW: { value: 0.008 } };
  const OL = new T.ShaderMaterial({ uniforms: OLU, side: T.BackSide,
    vertexShader: 'attribute vec3 onorm; uniform float uW; void main(){ vec3 p = position + onorm * uW; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }',
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.055,0.05,0.06,1.0); }' });
  const WOOD = 0xe4d0b4, WOODJ = 0xcdb08c;   // maniquí claro; la luz propia (emissive) evita que se vea negro de noche o a contraluz
  const MAN = new T.MeshToonMaterial({ color: WOOD, gradientMap: GRAD, emissive: new T.Color(WOOD).multiplyScalar(0.32) }), MANJ = new T.MeshToonMaterial({ color: WOODJ, gradientMap: GRAD, emissive: new T.Color(WOODJ).multiplyScalar(0.3) });
  // sin el sombreado de la historia («mitad luz / mitad sombra» de 04/22: dejaba el cuerpo casi negro con rayas moradas)
  MAN.userData.noSplit = MANJ.userData.noSplit = true;
  function smoothN(g) {
    const p = g.attributes.position, n = g.attributes.normal, acc = new Map(), keys = [];
    for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4); keys.push(k); const a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
    const out = new Float32Array(p.count * 3);
    keys.forEach((k, i) => { const a = acc.get(k), l = Math.hypot(a[0], a[1], a[2]) || 1; out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l; });
    g.setAttribute('onorm', new T.BufferAttribute(out, 3));
  }
  function superEll(rx, ry, rz, e, tt, tb) {
    const g = new T.SphereGeometry(1, 22, 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      x = Math.sign(x) * Math.pow(Math.abs(x), e); y = Math.sign(y) * Math.pow(Math.abs(y), e); z = Math.sign(z) * Math.pow(Math.abs(z), e);
      const k = y > 0 ? 1 + ((tt || 1) - 1) * y : 1 + ((tb || 1) - 1) * -y; p.setXYZ(i, x * rx * k, y * ry, z * rz * k);
    }
    return g;
  }
  function egg(rx, ry, rz) { const g = new T.SphereGeometry(1, 26, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0 ? 1 - 0.2 * -y : 1 + 0.03 * y; p.setXYZ(i, p.getX(i) * rx * k, y * ry, p.getZ(i) * rz * k); } return g; }
  const prof = (P, t) => { for (let i = 0; i < P.length - 1; i++) { const [t0, v0] = P[i], [t1, v1] = P[i + 1]; if (t <= t1) { const u = (t - t0) / (t1 - t0 || 1), q = u * u * (3 - 2 * u); return v0 + (v1 - v0) * q; } } return P[P.length - 1][1]; };
  function limb(len, R, o) {
    o = o || {}; const N = 24, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N, end = Math.sqrt(Math.min(1, Math.min(t, 1 - t) / 0.07)); pts.push(new T.Vector2(Math.max(0.002, prof(R, t) * (0.55 + 0.45 * end)), -t * len)); }
    const g = new T.LatheGeometry(pts, 20), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = Math.min(1, Math.max(0, -y / len)), r = Math.hypot(x, z) || 1, nz = z / r;
      if (o.front && nz > 0) z += prof(o.front, t) * nz * nz; if (o.back && nz < 0) z -= prof(o.back, t) * nz * nz;
      p.setXYZ(i, x * (o.sx || 1), y, z * (o.sz || 1));
    }
    return g;
  }
  const ball = r => new T.SphereGeometry(r, 16, 12);
  /* camisa tropical */
  const PRINTS = { turquesa: { n: 'Turquesa', base: '#1fb5a8', leaf: '#0e7d6d', flower: '#ff5fa2', mid: '#ffd54a' }, rosa: { n: 'Rosa', base: '#ff7ab6', leaf: '#16936c', flower: '#ffe14d', mid: '#ff8a2a' }, noche: { n: 'Noche', base: '#1c1b2c', leaf: '#2fc4b8', flower: '#ff4f8b', mid: '#ffe14d' } };
  const TEX = {};
  function printTex(k) {
    if (TEX[k]) return TEX[k]; const P = PRINTS[k] || PRINTS.turquesa;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = P.base; g.fillRect(0, 0, 256, 256);
    let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const wrap = (fn, x, y) => { for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) fn(x + dx, y + dy); };
    for (let i = 0; i < 16; i++) { const x = rnd() * 256, y = rnd() * 256, a = rnd() * 6.28, L = 26 + rnd() * 18;
      wrap((px, py) => { g.save(); g.translate(px, py); g.rotate(a); g.fillStyle = P.leaf; g.beginPath(); g.ellipse(0, 0, L, L * 0.32, 0, 0, 6.29); g.fill(); g.strokeStyle = P.base; g.lineWidth = 2; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); for (let q = -2; q <= 2; q++) { g.moveTo(q * L * 0.35, 0); g.lineTo(q * L * 0.35 + L * 0.2, -L * 0.28); g.moveTo(q * L * 0.35, 0); g.lineTo(q * L * 0.35 + L * 0.2, L * 0.28); } g.stroke(); g.restore(); }, x, y); }
    for (let i = 0; i < 11; i++) { const x = rnd() * 256, y = rnd() * 256, r = 9 + rnd() * 8, a = rnd() * 6.28;
      wrap((px, py) => { g.fillStyle = P.flower; for (let q = 0; q < 5; q++) { const b = a + q * 1.2566; g.beginPath(); g.ellipse(px + Math.cos(b) * r, py + Math.sin(b) * r, r * 0.85, r * 0.55, b, 0, 6.29); g.fill(); } g.fillStyle = P.mid; g.beginPath(); g.arc(px, py, r * 0.42, 0, 6.29); g.fill(); }, x, y); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.sRGBEncoding !== undefined) t.encoding = T.sRGBEncoding; return (TEX[k] = t);
  }
  const SHIRT = new T.MeshToonMaterial({ color: 0xffffff, gradientMap: GRAD, side: T.DoubleSide });
  const BTN = new T.MeshToonMaterial({ color: 0xf4efe2, gradientMap: GRAD });
  /* Físicas de la camisa (23 nov 2026): cada punto tiene «aflex» (0 = cosido al cuerpo, 1 = borde suelto). En el mundo se corre con
     SHU.uWind (lo que arrastra la velocidad y la inercia, lo calcula juego/35d-fisicas) y flamea con uFlut. Sin 35d queda quieta. */
  const SHU = { uWind: { value: new T.Vector3() }, uFlut: { value: 0 }, uTime: { value: 0 } };
  const FLEXV = 'uniform vec3 uWind; uniform float uFlut; uniform float uTime; attribute float aflex;\n' +
    'vec3 hmFlex(vec3 wp){ float f = aflex; vec3 o = uWind * f; o += vec3(sin(uTime*13.0 + wp.y*31.0 + wp.x*17.0), sin(uTime*9.0 + wp.z*23.0)*0.5, cos(uTime*11.0 + wp.y*27.0 - wp.z*13.0)) * uFlut * f * f; return wp + o; }\n';
  function flexMat(m) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, SHU);
      sh.vertexShader = FLEXV + sh.vertexShader.replace('#include <project_vertex>', 'vec4 hmW = modelMatrix * vec4(transformed, 1.0); hmW.xyz = hmFlex(hmW.xyz); vec4 mvPosition = viewMatrix * hmW; gl_Position = projectionMatrix * mvPosition;'); };
    m.customProgramCacheKey = () => 'hmflex'; return m; }
  flexMat(SHIRT); flexMat(BTN); SHIRT.userData.noSplit = BTN.userData.noSplit = true;
  const OLS = new T.ShaderMaterial({ uniforms: Object.assign({ uW: OLU.uW }, SHU), side: T.BackSide,
    vertexShader: FLEXV + 'attribute vec3 onorm; uniform float uW; void main(){ vec3 p = position + onorm * uW; vec4 w = modelMatrix * vec4(p,1.0); w.xyz = hmFlex(w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.055,0.05,0.06,1.0); }' });
  // cuánto se suelta cada punto: más abajo y más cerca de la abertura de adelante = más suelto
  function setFlex(g, fn) { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = Math.max(0, Math.min(1, fn(p.getX(i), p.getY(i), p.getZ(i)))); g.setAttribute('aflex', new T.BufferAttribute(a, 1)); return g; }
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const shellFlex = (yTop, yBot, gap, k, kEdge) => (x, y, z) => { const low = sm(yTop, yBot, y), ph = Math.abs(Math.atan2(x, z)), edge = 1 - sm(gap, gap + 0.9, ph); return low * (k + kEdge * edge); };
  function shell(P, gap, sx, sz, seg, rep) {
    const g = new T.LatheGeometry(P.map(([y, r]) => new T.Vector2(r, y)), seg || 12, gap, Math.PI * 2 - gap * 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * sx, p.getY(i), p.getZ(i) * sz);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (rep || 3), uv.getY(i) * 1.2);
    return g;
  }
  function build(R, o) {
    o = o || {}; const ghost = o.ghost || null, list = [], shirt = [];
    const add = (geo, mat, parent, x, y, z, rx, ry, rz, smooth, isShirt) => {
      const g = smooth ? geo : (geo.index ? geo.toNonIndexed() : geo); g.computeVertexNormals(); if (!ghost) smoothN(g);
      const m = new T.Mesh(g, ghost || mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = !ghost; m.userData.man = 1; m.userData.ol = 1;   // ol: ya tiene su contorno (22 no le pone otro)
      if (isShirt && !g.attributes.aflex) setFlex(g, () => 0);
      if (!ghost) { const ol = new T.Mesh(g, isShirt ? OLS : OL); ol.userData.man = 1; m.add(ol); }
      parent.add(m); list.push(m); if (isShirt) shirt.push(m); return m;
    };
    const S = (geo, mat, p, x, y, z, rx, ry, rz) => add(geo, mat, p, x, y, z, rx, ry, rz, true);
    const { pelvis, spine, spine2, chest, neck, head, armL, armR, legL, legR } = R;
    /* Maniquí liso (28 nov 2026): solo la forma del cuerpo, sin músculos marcados, sin cara y sin ropa.
       Proporciones de una persona promedio (Drillis y Contini): ver el esqueleto en juego/06-nino-modelo.js. */
    // tronco
    S(superEll(0.145, 0.1, 0.105, 0.62, 1.02, 0.8), MAN, pelvis, 0, -0.03, 0);                          // pelvis
    for (const sd of [1, -1]) S(superEll(0.068, 0.072, 0.058, 0.8), MAN, pelvis, 0.056 * sd, -0.06, -0.06);   // glúteos (solo volumen)
    S(superEll(0.078, 0.05, 0.066, 0.9), MANJ, spine, 0, 0.02, 0);                                     // cintura
    S(superEll(0.115, 0.085, 0.085, 0.68, 1.08, 0.92), MAN, spine, 0, 0.1, 0);                         // abdomen
    S(superEll(0.14, 0.09, 0.098, 0.6, 1.08, 0.95), MAN, spine2, 0, 0.07, 0);                          // costillas bajas
    S(superEll(0.165, 0.125, 0.108, 0.56, 1.12, 0.84), MAN, chest, 0, 0.085, 0);                       // pecho
    S(superEll(0.12, 0.05, 0.065, 0.8, 0.7, 1), MAN, chest, 0, 0.19, -0.03);                           // base del cuello y hombros
    // cuello y cabeza (sin rasgos)
    S(limb(0.135, [[0, 0.056], [0.5, 0.052], [1, 0.062]]), MAN, neck, 0, 0.11, 0);
    S(egg(0.086, 0.124, 0.104), MAN, head, 0, 0.1, 0.005);
    S(superEll(0.084, 0.09, 0.07, 0.85), MAN, head, 0, 0.12, -0.04);                                   // nuca
    // brazos y manos
    for (const A of [armL, armR]) {
      const s = A.sh.position.x >= 0 ? 1 : -1;
      S(ball(0.05), MANJ, A.sh, 0, -0.005, 0);
      S(superEll(0.066, 0.085, 0.07, 0.8, 1, 0.62), MAN, A.sh, 0.008 * s, -0.035, 0);                // hombro
      S(limb(0.30, [[0, 0.053], [0.2, 0.055], [0.45, 0.05], [0.75, 0.042], [1, 0.037]], { sx: 0.94 }), MAN, A.sh, 0, -0.04, 0);
      S(ball(0.036), MANJ, A.el, 0, 0, 0);
      S(limb(0.255, [[0, 0.043], [0.18, 0.047], [0.4, 0.042], [0.8, 0.031], [1, 0.028]], { sx: 1.1, sz: 0.86 }), MAN, A.el, 0, -0.01, 0);
      S(ball(0.026), MANJ, A.wr, 0, 0, 0);
      S(superEll(0.043, 0.05, 0.021, 0.7, 1, 0.92), MAN, A.wr, 0, -0.05, 0.004);                       // palma
      if (A.fg) S(superEll(0.039, 0.045, 0.019, 0.7, 1, 0.82), MAN, A.fg, 0, -0.035, -0.002);         // dedos juntos (se doblan con fg)
      S(limb(0.055, [[0, 0.014], [0.5, 0.013], [1, 0.01]]), MAN, A.wr, 0.036 * s, -0.035, 0.014, -0.3, 0, 0.5 * s);   // pulgar
    }
    // piernas y pies
    for (const L of [legL, legR]) {
      S(ball(0.07), MANJ, L.hip, 0, 0, 0);
      S(limb(0.43, [[0, 0.085], [0.22, 0.088], [0.55, 0.072], [0.85, 0.055], [1, 0.048]], { sz: 1.04 }), MAN, L.hip, 0, -0.03, 0);
      S(ball(0.046), MANJ, L.kn, 0, 0, 0);
      S(limb(0.435, [[0, 0.052], [0.22, 0.058], [0.6, 0.042], [1, 0.032]], { back: [[0, 0], [0.24, 0.014], [0.62, 0]] }), MAN, L.kn, 0, -0.03, 0);
      S(ball(0.03), MANJ, L.an, 0, 0, 0);
      S(superEll(0.045, 0.032, 0.1, 0.7, 1, 0.9), MAN, L.an, 0, -0.046, 0.05);                         // pie
      S(superEll(0.036, 0.03, 0.035, 0.8), MAN, L.an, 0, -0.05, -0.03);                                // talón
      if (L.toe) S(superEll(0.041, 0.02, 0.04, 0.7), MAN, L.toe, 0, -0.012, 0.025);                     // dedos del pie
    }
    // camisa abierta: guardada para más adelante; solo si se pide (o.camisa)
    if (!ghost && o.camisa) {
      SHIRT.map = printTex(o.print || 'turquesa');
      const C = (geo, p, x, y, z, rx, ry, rz, fl) => { const gg = geo.index ? geo.toNonIndexed() : geo; if (fl) setFlex(gg, fl); return add(gg, SHIRT, p, x, y, z, rx, ry, rz, false, true); };
      C(shell([[0.0, 0.165], [0.12, 0.18], [0.22, 0.19], [0.275, 0.15]], 0.42, 1.06, 0.7), chest, 0, 0, 0, 0, 0, 0, shellFlex(0.2, 0.0, 0.42, 0, 0.18));
      C(shell([[-0.005, 0.168], [0.145, 0.17]], 0.5, 1.07, 0.73), spine2, 0, 0, 0, 0, 0, 0, shellFlex(0.3, -0.005, 0.5, 0.05, 0.3));
      C(shell([[-0.135, 0.182], [-0.05, 0.172], [0.145, 0.168]], 0.62, 1.07, 0.74, 12), spine, 0, 0, 0, 0, 0, 0, shellFlex(0.3, -0.135, 0.62, 0.45, 0.55));
      C(shell([[0.235, 0.085], [0.29, 0.078]], 0.55, 1, 0.85, 10, 1), chest, 0, 0, -0.005);
      for (const sd of [1, -1]) {
        const lp = new T.Group(); lp.position.set(0.065 * sd, 0.255, 0.07); lp.rotation.set(-0.55, 0.35 * sd, -0.55 * sd); chest.add(lp);
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 0.075 * sd, -0.01, -0.02, 0.02 * sd, -0.13, 0.015, 0, 0, 0.012, 0.075 * sd, -0.01, -0.008, 0.02 * sd, -0.13, 0.027]), 3));
        g.setIndex(sd > 0 ? [0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5] : [0, 1, 2, 3, 5, 4, 0, 4, 1, 0, 3, 4, 1, 5, 2, 1, 4, 5, 2, 3, 0, 2, 5, 3]);
        g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0.5, 1, 0, 0, 1, 0, 0.5, 1]), 2));
        C(g, lp);
      }
      [[chest, 0.03, 0.42, 0.172, 1.06, 0.7], [chest, 0.13, 0.42, 0.181, 1.06, 0.7], [spine2, 0.06, 0.5, 0.169, 1.07, 0.73], [spine, 0.08, 0.62, 0.169, 1.07, 0.74], [spine, -0.04, 0.62, 0.174, 1.07, 0.74]]
        .forEach(([g, y, gap, r, sx, sz]) => { const a = gap + 0.06; const fv = g === spine ? sm(0.3, -0.135, y) * 1.0 : g === spine2 ? sm(0.3, -0.005, 0.06) * 0.35 : sm(0.2, 0, y) * 0.18, bg = new T.CylinderGeometry(0.009, 0.009, 0.006, 8).toNonIndexed(); setFlex(bg, () => fv);
          add(bg, BTN, g, -Math.sin(a) * r * sx, y, Math.cos(a) * r * sz + 0.004, Math.PI / 2 - 0.2, 0, 0, false, true); });
      for (const A of [armL, armR]) {
        const s = A.sh.position.x >= 0 ? 1 : -1, sl = new T.CylinderGeometry(0.083, 0.094, 0.18, 9, 1, true); sl.translate(0, -0.08, 0);
        const uv = sl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * 0.6);
        C(sl, A.sh, 0.006 * s, 0, 0, 0, 0, 0, (x, y) => sm(-0.02, -0.17, y) * 0.3); C(new T.CylinderGeometry(0.096, 0.096, 0.022, 9, 1, true), A.sh, 0.006 * s, -0.17, 0, 0, 0, 0, () => 0.3);
      }
    }
    const model = R.model;
    function hideOld() { model.traverse(x => { if ((x.isMesh || x.isLine || x.isSprite || x.isPoints) && !x.userData.man && x.visible) x.visible = false; }); }
    hideOld();
    return { list, hideOld, setCamisa: v => shirt.forEach(m => m.visible = !!v), setPrint: k => { SHIRT.map = printTex(k); SHIRT.needsUpdate = true; } };
  }
  return { build, PRINTS, SHU, OLU, MAN, MANJ };
})();
self.HM_MANIQUI = HM_MANIQUI;
