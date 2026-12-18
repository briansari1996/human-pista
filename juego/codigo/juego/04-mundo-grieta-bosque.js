/* ---------- mundo: la Grieta (la última luz), el templo y las ruinas cubiertas por la naturaleza ---------- */
// el suelo jugable es plano (y = 0) para que el parkour, las mascotas y la navegación funcionen igual que siempre;
// los cerros solo se ven en el borde. Fuera de la luz el mundo se ve gris y morado; dentro, con todos sus colores.
const boxes = [];
// lo que el niño sabe hacer: al comienzo nada; la luz del todo se lo va enseñando (cada Semilla es una bendición)
const LEARN = { parkour: false, acro: false, combat: false, luz: false, msgT: 0 };
const HMA = n => LEARN.acro && (!self.HM_SKL || self.HM_SKL('acro') >= n), HMP = n => LEARN.parkour && (!self.HM_SKL || self.HM_SKL('climb') >= n);   // niveles de Acrobacia y de Trepar
function learnMsg(t) { const n = performance.now(); if (n - LEARN.msgT < 2500) return; LEARN.msgT = n; try { flash(t, '#c9b4ff'); } catch (e) {} }
const edgeMat = new THREE.LineBasicMaterial({ color: 0x2a2633, transparent: true, opacity: 0.38 });
const COL = { stone: 0xd2c4b2, wall: 0x9fb0c8, dark: 0x77718a, pad: 0xf2cf6a };
const mats = {};
function mat(c) { return mats[c] || (mats[c] = WORLD.worldMat(c)); }
boxes.push({ min: new V3(-150, -2, -150), max: new V3(150, 0, 150), id: 0 });
function addBox(cx, by, cz, w, h, d, col) {
  const b = { min: new V3(cx - w / 2, by, cz - d / 2), max: new V3(cx + w / 2, by + h, cz + d / 2), id: boxes.length };
  const geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat(col));
  m.position.set(cx, by + h / 2, cz); m.castShadow = m.receiveShadow = true;
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
  scene.add(m); boxes.push(b); return b;
}
const WORLD = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  let seed = 1337; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const U = { uT: { value: 0 }, uZones: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, 0, 0)) } };
  const ZONES = U.uZones.value;
  const gradMap = new THREE.DataTexture(new Uint8Array([95, 95, 95, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  gradMap.minFilter = gradMap.magFilter = THREE.NearestFilter; gradMap.needsUpdate = true;
  const WP = `
vec4 wpq = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wpq = instanceMatrix * wpq;
#endif
vWP = (modelMatrix * wpq).xyz;`;
  const WIND = `
#ifdef USE_INSTANCING
  float wph = instanceMatrix[3].x * 0.55 + instanceMatrix[3].z * 0.45;
  transformed.x += sin(uT * 1.8 + wph) * 0.18 * max(position.y, 0.0);
  transformed.z += cos(uT * 1.3 + wph) * 0.1 * max(position.y, 0.0);
#endif
`;
  const LITFRAG = `
  float lit = 0.0, ring = 0.0;
  for (int i = 0; i < 5; i++) {
    vec4 zn = uZones[i];
    if (zn.z < 0.05) continue;
    float dz = length(vWP.xz - zn.xy);
    lit = max(lit, 1.0 - smoothstep(zn.z - 3.5, zn.z + 0.8, dz));
    ring = max(ring, exp(-abs(dz - zn.z) * 1.3) * zn.w);
  }
  vec3 cc = gl_FragColor.rgb;
  float gy = dot(cc, vec3(0.3, 0.59, 0.11));
  vec3 shw = mix(vec3(gy), cc, 0.4) * vec3(0.5, 0.56, 0.8) + vec3(0.01, 0.015, 0.035);
  cc = max(mix(vec3(gy), cc, 1.14), vec3(0.0));
  float vein = smoothstep(0.82, 1.0, sin(vWP.x * 0.9 + sin(vWP.z * 0.7 + uT * 0.25) * 2.0) * sin(vWP.z * 0.8 - uT * 0.15));
  shw += vec3(0.42, 0.2, 0.75) * vein * 0.06;
  gl_FragColor.rgb = mix(shw, cc, lit) + vec3(1.0, 0.8, 0.45) * ring * 0.32 * (1.0 - lit * 0.6);
`;
  function worldMat(color, o) {
    o = o || {};
    const m = new THREE.MeshToonMaterial({ color, gradientMap: gradMap, map: o.map || null, emissive: o.emissive || 0x000000, transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity, side: o.side || THREE.FrontSide });
    if (o.flat) m.flatShading = true;
    const wind = !!o.wind;
    m.onBeforeCompile = sh => {
      sh.uniforms.uT = U.uT; sh.uniforms.uZones = U.uZones;
      sh.vertexShader = 'uniform float uT;\nvarying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', (wind ? WIND : '') + '#include <project_vertex>\n' + WP);
      sh.fragmentShader = 'uniform float uT;\nuniform vec4 uZones[5];\nvarying vec3 vWP;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + LITFRAG);
    };
    m.customProgramCacheKey = () => wind ? 'world-wind' : 'world';
    return m;
  }
  // mitad luz y mitad sombra según el eje lateral del personaje (uLight 0 = todo sombra, 0.5 = mitad, 1 = todo luz)
  const SPLIT_FRAG = `#include <dithering_fragment>
      float edgeS = (0.5 - uLight) * 4.0;
      float sdS = vCP.x + 0.022 * sin(vCP.y * 18.0 + uT * 3.0) + 0.012 * sin(vCP.z * 31.0 - uT * 5.0);
      float LhS = smoothstep(edgeS - 0.012, edgeS + 0.012, sdS);
      vec3 shdS = vec3(0.045, 0.03, 0.085) + vec3(0.5, 0.22, 0.95) * 0.38 * pow(abs(sin(vCP.y * 22.0 + vCP.z * 9.0 + uT * 1.6)), 22.0);
      #ifdef CEL_LIT
      shdS += vec3(0.42, 0.28, 0.95) * celRim * 0.24;
      #endif
      vec3 ltS = gl_FragColor.rgb * 1.04 + vec3(0.05, 0.035, 0.0);
      float seamS = exp(-abs(sdS - edgeS) * 55.0) * step(0.02, uLight) * step(uLight, 0.98);
      gl_FragColor.rgb = mix(shdS, ltS, LhS) + vec3(1.0, 0.86, 0.55) * seamS;`;
  // sombreado de anime: la luz directa se corta en dos tonos limpios (luz / sombra fría), la ambiente se aplana un poco
  // y una línea de luz de luna recorre el borde de la figura. Se calcula antes del mapeo de tonos, sobre la luz real de la escena.
  const CEL = `float celRim = 0.0;
#ifdef CEL_LIT
  {
    vec3 albT = material.diffuseColor;
    vec3 albD = max(albT, vec3(0.0001));
    const vec3 LWc = vec3(0.3, 0.59, 0.11);
    vec3 dI = reflectedLight.directDiffuse / albD;
    vec3 iI = reflectedLight.indirectDiffuse / albD;
    float Ld = dot(dI, LWc);
    float Lm = 0.5;
    float rimL = 0.55;
    #if NUM_DIR_LIGHTS > 0
      Lm = max(dot(directionalLights[0].color, LWc) * RECIPROCAL_PI, 0.05);
      rimL = 0.35 + 0.65 * smoothstep(0.2, -0.4, dot(normal, directionalLights[0].direction));
    #endif
    float kC = smoothstep(0.08, 0.16, Ld / Lm);
    vec3 dC = dI * (max(Ld, Lm * 0.66) / max(Ld, 0.0001)) * kC;
    float Li = dot(iI, LWc);
    vec3 iC = mix(iI, iI * ((Li * 0.5 + 0.18) / max(Li, 0.0001)), 0.5) * mix(vec3(0.84, 0.9, 1.16), vec3(0.85), kC);
    float rimV = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    celRim = smoothstep(0.62, 0.7, rimV);
    vec3 spc = reflectedLight.directSpecular;
    vec3 spC = spc * (0.35 + 1.4 * smoothstep(0.05, 0.09, dot(spc, LWc)));
    gl_FragColor.rgb = albT * (dC + iC) + spC + reflectedLight.indirectSpecular + totalEmissiveRadiance + vec3(0.6, 0.72, 1.0) * celRim * rimL * 0.2;
  }
#endif
`;
  function splitPatch(m, CU) {
    if (!m || m.userData.noSplit || m.userData.split === CU) return;
    m.userData.split = CU;
    m.onBeforeCompile = sh => {
      sh.uniforms.uT = U.uT; sh.uniforms.uInv = CU.uInv; sh.uniforms.uLight = CU.uLight;
      sh.vertexShader = 'uniform mat4 uInv;\nvarying vec3 vCP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCP = (uInv * modelMatrix * vec4(transformed, 1.0)).xyz;');
      const lit = m.isMeshStandardMaterial || m.isMeshToonMaterial;
      sh.fragmentShader = (lit ? '#define CEL_LIT\n' : '') + 'uniform float uLight;\nuniform float uT;\nvarying vec3 vCP;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', CEL + '#include <tonemapping_fragment>').replace('#include <dithering_fragment>', SPLIT_FRAG);
    };
    m.customProgramCacheKey = () => 'split2-' + m.type;
    m.needsUpdate = true;
  }
  function splitMat(color, CU) { const m = new THREE.MeshToonMaterial({ color, gradientMap: gradMap }); splitPatch(m, CU); return m; }
  const OUT = new THREE.MeshBasicMaterial({ color: 0x110c1b, side: THREE.BackSide });
  const OUTS = [];
  function outline(m, k) { const o = new THREE.Mesh(m.geometry, OUT); o.scale.setScalar(1 + k); o.userData.hk = k; OUTS.push(o); m.add(o); return o; }
  function grp(p, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
  function ell(rx, ry, rz, mt, x, y, z, p, seg, out) { seg = seg || 16; const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)); g.scale(rx, ry, rz); const m = new THREE.Mesh(g, mt); m.position.set(x, y, z); m.castShadow = true; p.add(m); if (out) outline(m, out); return m; }
  function limb(r, len, mt, p, out) { const g = new THREE.CapsuleGeometry(r, len, 4, 10); g.translate(0, -len / 2 - r * 0.3, 0); const m = new THREE.Mesh(g, mt); m.castShadow = true; p.add(m); if (out) outline(m, out); return m; }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
  const GLOW_TEX = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

  // cielo de noche (se aclara al final), niebla morada y luces frías
  const SKYN = { top: new THREE.Color(0x050a1f), mid: new THREE.Color(0x1f3a68), bot: new THREE.Color(0x1d2a46) };
  const FOGC = 0x1d2a46;
  const SKYD = { top: new THREE.Color(0x3a4c99), mid: new THREE.Color(0xf09e85), bot: new THREE.Color(0xffc78c) };
  try { sky.material.uniforms.top.value.copy(SKYN.top); sky.material.uniforms.mid.value.copy(SKYN.mid); sky.material.uniforms.bot.value.copy(SKYN.bot); } catch (e) {}
  scene.fog = new THREE.Fog(FOGC, 30, 110);
  const HEMI = scene.children.find(o => o.isHemisphereLight === true);
  if (HEMI) { HEMI.color.setHex(0x9fb2e8); HEMI.groundColor.setHex(0x2c2c3c); HEMI.intensity = 1.0; }
  sun.color.setHex(0xc4d2ff); sun.intensity = 1.05;                       // luz de luna
  { const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xe6ecff, transparent: true, depthWrite: false, fog: false })); moon.scale.setScalar(70); moon.position.set(180, 260, -260); moon.renderOrder = -1; sky.add(moon); const core = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xf4f6ff, fog: false, depthWrite: false })); core.scale.setScalar(16); core.position.copy(moon.position); sky.add(core); }
  renderer.toneMappingExposure = 1.1;
  const CLOUDS = (() => {
    const tex = canvasTex(256, 112, (g, w, h) => {
      const blobs = [[60, 70, 34], [100, 52, 42], [148, 48, 46], [190, 62, 36], [128, 76, 40], [84, 82, 28], [176, 84, 26]];
      const path = (dx, dy) => { g.beginPath(); for (const [x, y, r] of blobs) { g.moveTo(x + dx + r, y + dy); g.arc(x + dx, y + dy, r, 0, 6.283); } };
      g.filter = 'blur(1.5px)';
      path(0, 0); g.fillStyle = '#33497a'; g.fill();
      g.globalCompositeOperation = 'source-atop';
      path(7, 9); g.fillStyle = '#243663'; g.fill();                      // la panza en sombra
      const lg = g.createLinearGradient(0, 8, 0, 60); lg.addColorStop(0, 'rgba(200,214,255,.95)'); lg.addColorStop(1, 'rgba(200,214,255,0)');
      path(0, 0); g.fillStyle = lg; g.fill();                               // el borde de arriba, con luz de luna
      g.globalCompositeOperation = 'destination-out'; const fd = g.createLinearGradient(0, h - 26, 0, h); fd.addColorStop(0, 'rgba(0,0,0,0)'); fd.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fd; g.fillRect(0, 0, w, h);
    });
    const G = new THREE.Group(), list = [];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283 + rnd() * 0.4, r = 330 + rnd() * 40, y = 60 + rnd() * 70, s = 120 + rnd() * 90;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.55 + rnd() * 0.3 }));
      sp.position.set(Math.cos(a) * r, y, Math.sin(a) * r); sp.scale.set(s, s * 0.44, 1); sp.userData.op = sp.material.opacity; G.add(sp); list.push(sp);
    }
    sky.add(G); return { G, list };
  })();
  const GLINTS = [];
  const STARS = (() => {
    const n = 500, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, y = 0.08 + rnd() * 0.92, r = Math.sqrt(1 - y * y); p[i * 3] = Math.cos(a) * r * 450; p[i * 3 + 1] = y * 450; p[i * 3 + 2] = Math.sin(a) * r * 450; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd8ccff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false, depthWrite: false }));
    s.frustumCulled = false; scene.add(s);
    const gt = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 10); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      for (const [w, hh] of [[64, 3], [3, 64]]) { const l = g.createLinearGradient(32 - w / 2, 32 - hh / 2, 32 + w / 2, 32 + hh / 2); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(32 - w / 2, 32 - hh / 2, w, hh); } });
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.283, y = 0.2 + rnd() * 0.75, rr = Math.sqrt(1 - y * y), gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: i % 3 ? 0xe8eeff : 0xc9d6ff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      gl.position.set(Math.cos(a) * rr * 430, y * 430, Math.sin(a) * rr * 430); gl.userData = { s: 5 + rnd() * 7, f: 0.6 + rnd() * 1.8, ph: rnd() * 6.283 }; s.add(gl); GLINTS.push(gl);
    }
    return s;
  })();

  // terreno: plano donde se juega, cerros alrededor
  function H(x, z) { const r = Math.hypot(x, z); return smooth((r - 84) / 16) * 18 + smooth((r - 80) / 18) * 3 + (r > 84 ? 0.9 * Math.sin(x * 0.2) * Math.cos(z * 0.17) : 0); }
  const onRoad = (x, z) => Math.abs(z + 6) < 3.6 && x < -14 && x > -56;
  const onPlaza = (x, z) => Math.hypot(x - 4, z - 36) < 8.5;
  const TDZ = -43;                                                        // cuánto se alejó el templo hacia el norte (ahora queda al fondo del mapa)
  const PATHX = z => { const u = clamp((-z - 4) / 54, 0, 1); return Math.sin(u * Math.PI * 2.5) * 6.5 * Math.sin(u * Math.PI); };   // el camino al templo serpentea
  const WATER = [{ x0: -14, x1: 26, z0: -27.2, z1: -22.8 }];             // el arroyo que cruza el camino
  const inWater = (x, z) => WATER.some(w => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1);
  const onPath = (x, z) => Math.abs(x - PATHX(z)) < 1.3 && z < -2 && z > -17 + TDZ;
  const ARENA = { x: -26, z: 24 };
  (() => {
    const S = 230, N = isTouch ? 130 : 170, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), road = new THREE.Color(0x4f6a3a), dry = new THREE.Color(0x7a6a48), green = new THREE.Color(0x8fae4c), forestC = new THREE.Color(0x34492c), dirtC = new THREE.Color(0x6e5a40);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z) - 0.01);
      const n = 0.5 + 0.5 * Math.sin(x * 0.37 + Math.cos(z * 0.29) * 2) * Math.sin(z * 0.41);
      if (onRoad(x, z)) c.setHex(Math.abs(z + 6) < 0.12 && Math.floor(x) % 3 ? 0x8b8a7a : 0x4c4c55).lerp(road, n * 0.35);
      else if (onPlaza(x, z)) c.setHex(0xa79f8d).lerp(road, n * 0.3);
      else if (onPath(x, z)) c.setHex(0x9b8061);
      else if (inWater(x, z)) c.setHex(0x26384a);
      else if (Math.hypot(x, z) < 2.2) c.setHex(0x6a5a44);
      else { c.setHex(0x5f8f3e).lerp(green, n).lerp(dry, smooth((Math.hypot(x, z) - 76) / 10) * 0.6);
        const fk = smooth(1 - Math.hypot(x + 55, z + 50) / 29); if (fk > 0) c.lerp(forestC, fk * (0.55 + 0.25 * n));                 // bosque viejo: musgo oscuro y hojarasca
        if (z < -2 && z > -17 + TDZ) { const pk = smooth(1 - (Math.abs(x - PATHX(z)) - 1.3) / 1.6); if (pk > 0) c.lerp(dirtC, pk * 0.5); }
        for (const w of WATER) { const bk = smooth(1 - Math.max(w.z0 - z, z - w.z1, w.x0 - x, x - w.x1) / 1.4); if (bk > 0) c.lerp(dirtC, bk * 0.6); } }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = worldMat(0xffffff); m.vertexColors = true;
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
  })();
  // borde del mundo: muros invisibles en círculo (los cerros los tapan)
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, x = Math.cos(a) * 90, z = Math.sin(a) * 90; boxes.push({ min: new V3(x - 7, 0, z - 7), max: new V3(x + 7, 12, z + 7), id: boxes.length, inv: true }); }

  // cajas del mundo con estilo dibujo: material con luz/sombra y contorno
  function wBox(cx, cz, w, d, h, mt, o) {
    o = o || {};
    const y0 = o.y0 || 0, sink = o.y0 !== undefined ? 0 : 0.3;
    const geo = new THREE.BoxGeometry(w, h + sink, d), m = new THREE.Mesh(geo, mt);
    m.position.set(cx, y0 - sink + (h + sink) / 2, cz); m.castShadow = m.receiveShadow = true; if (!o.dyn) m.userData.st = 1; scene.add(m);   // st: no se mueve (HC5 lo junta con sus vecinos)
    if (o.out !== false) outline(m, o.out || 0.012);
    if (o.solid !== false) boxes.push({ min: new V3(cx - w / 2, y0, cz - d / 2), max: new V3(cx + w / 2, y0 + h, cz + d / 2), id: boxes.length });
    return m;
  }
  function wCyl(x, z, r, h, mt, o) {                 // cilindro visible; choca como una caja cuadrada
    o = o || {};
    const y0 = o.y0 || 0;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.rt !== undefined ? o.rt : r, r, h, o.seg || 16), mt);
    m.position.set(x, y0 + h / 2, z); m.castShadow = m.receiveShadow = true; if (!o.dyn) m.userData.st = 1; scene.add(m);
    if (o.out !== false) outline(m, o.out || 0.03);
    if (o.solid !== false) { const s = (o.cr || r) * 0.9; boxes.push({ min: new V3(x - s, y0, z - s), max: new V3(x + s, y0 + h, z + s), id: boxes.length }); }
    return m;
  }
  const overlaps = (b, x, z, r) => { const qx = clamp(x, b.min.x, b.max.x), qz = clamp(z, b.min.z, b.max.z); return (x - qx) * (x - qx) + (z - qz) * (z - qz) < r * r; };
  const M = {
    stone: worldMat(0xb7ad9c), stoneDk: worldMat(0x7d7486), moss: worldMat(0x5f8a3a), vine: worldMat(0x4f7d33),
    lacquer: worldMat(0xa83c2c), roofM: worldMat(0x3d4552), wood: worldMat(0x6e4a2e), bark: worldMat(0x5c4232),
    rust: worldMat(0x8a5a3a), carA: worldMat(0x6f8fa6), carB: worldMat(0xb98a4a), metal: worldMat(0x8c8f98),
    leafA: worldMat(0x4f8a3a, { flat: true }), leafB: worldMat(0x6aa04a, { flat: true }), leafC: worldMat(0x3d7246, { flat: true }),
    rope: worldMat(0xe7d3a1), paper: worldMat(0xf2ede0), water: worldMat(0x4a8fb0, { transparent: true, opacity: 0.85 }), rock: worldMat(0x8d8579, { flat: true }),
  };
  const winTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#9d9a94'; g.fillRect(0, 0, w, h);
    for (let y = 10; y < h - 10; y += 30) for (let x = 10; x < w - 10; x += 28) {
      g.fillStyle = rnd() < 0.18 ? '#1b1a22' : '#3a3f4a'; g.fillRect(x, y, 16, 20);
      if (rnd() < 0.3) { g.strokeStyle = '#6f7380'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y + 20); g.stroke(); }
    }
    g.strokeStyle = 'rgba(70,110,50,.9)'; g.lineWidth = 5;
    for (let i = 0; i < 7; i++) { let x = rnd() * w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y < h; y += 16) { x += (rnd() - 0.5) * 12; g.lineTo(x, y); } g.stroke(); }
  });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  function bldMat(w, h) { const t = winTex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 6))); return worldMat(0xffffff, { map: t }); }
  function building(cx, cz, w, d, h, o) {
    const b = wBox(cx, cz, w, d, h, bldMat(Math.max(w, d), h), o);
    wBox(cx, cz, w + 0.15, d + 0.15, 0.25, M.moss, { y0: h - 0.1, solid: false, out: false });
    if (rnd() < 0.7) wBox(cx + (rnd() - 0.5) * w * 0.6, cz + d / 2 + 0.06, 0.6 + rnd() * 1.2, 0.12, h * (0.4 + rnd() * 0.5), M.vine, { solid: false, out: false });
    return b;
  }

  // la Grieta
  const GRIETA = {};
  (() => {                                   // la Grieta: un desgarro pequeño en el espacio, flotando, no más grande que el cachorro
    const rift = new THREE.Group(); rift.position.set(0, 0.62, 0); scene.add(rift); GRIETA.rift = rift;
    const pts = []; for (let i = 0; i <= 12; i++) { const y = -0.36 + 0.72 * i / 12, w = 0.07 * Math.pow(Math.sin(Math.PI * i / 12), 0.7) + (i % 2 ? 0.025 : 0); pts.push([w, y]); }
    const slit = k => { const sh = new THREE.Shape(); pts.forEach(([w, y], i) => (i ? sh.lineTo(w * k + (i % 3 - 1) * 0.012, y * k) : sh.moveTo(w * k, y * k))); for (let i = pts.length - 1; i >= 0; i--) { const [w, y] = pts[i]; sh.lineTo(-w * k * (0.8 + (i % 3) * 0.15), y * k); } return sh; };
    const outer = new THREE.Mesh(new THREE.ShapeGeometry(slit(1.9)), new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); rift.add(outer);
    const core = new THREE.Mesh(new THREE.ShapeGeometry(slit(1)), new THREE.MeshBasicMaterial({ color: 0xfff3c4, side: THREE.DoubleSide })); core.position.z = 0.002; rift.add(core); GRIETA.glow = core; GRIETA.outer = outer;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xffd27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); halo.scale.set(1.4, 1.9, 1); rift.add(halo); GRIETA.col = halo;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), new THREE.MeshBasicMaterial({ map: GLOW_TEX, color: 0xffcf86, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; scene.add(disc);
    const L = new THREE.PointLight(0xffcf86, 1.6, 9, 1.8); L.position.set(0, 0.7, 0); scene.add(L); GRIETA.light = L;
    const n = 40, p = new Float32Array(n * 3), sp = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = (rnd() - 0.5) * 0.5; p[i * 3 + 1] = rnd() * 3; p[i * 3 + 2] = (rnd() - 0.5) * 0.5; sp[i] = 0.25 + rnd() * 0.5; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const motes = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW_TEX, color: 0xffe2a0, size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    motes.frustumCulled = false; scene.add(motes); GRIETA.motes = motes; GRIETA.sp = sp; GRIETA.top = 3;
  })();

  // el templo, sus faroles y el árbol sagrado
  const TEMPLE = { seat: new V3(0, 2.4, -20.6) };
  (() => {
    const B0 = boxes.length, C0 = scene.children.length;                  // todo lo del templo se arma y luego se corre al norte
    wBox(0, -25, 14, 10, 2.4, M.stone, { y0: 0 });
    for (let i = 0; i < 8; i++) wBox(0, -17 - i * 0.4, 5, 0.4, 0.3 * (i + 1), M.stone, { y0: 0, out: 0.005 });
    for (const [x, z] of [[-3.6, -23.4], [3.6, -23.4], [-3.6, -27.6], [3.6, -27.6], [-1.4, -23.4], [1.4, -23.4]]) wCyl(x, z, 0.24, 3.2, M.lacquer, { y0: 2.4 });
    wBox(0, -25.5, 9.4, 6.6, 0.35, M.roofM, { y0: 5.6 });
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.3, 4), M.roofM); pyr.rotation.y = Math.PI / 4; pyr.scale.z = 0.72; pyr.position.set(0, 7.1, -25.5); pyr.castShadow = true; scene.add(pyr); outline(pyr, 0.015);
    for (const [hw, hd, y0, y1] of [[3.1, 2.2, 5.95, 6.7], [1.9, 1.35, 6.7, 7.4], [0.8, 0.6, 7.4, 8.05]]) boxes.push({ min: new V3(-hw, y0, -25.5 - hd), max: new V3(hw, y1, -25.5 + hd), id: boxes.length });
    wBox(0, -25.5, 2, 0.3, 0.3, M.lacquer, { y0: 8.15, solid: false });
    wBox(0, -27.2, 2.2, 1, 1, M.wood, { y0: 2.4 });
    TEMPLE.lamp = ell(0.14, 0.18, 0.14, new THREE.MeshBasicMaterial({ color: 0x7b5aa8 }), 0, 3.6, -27.2, scene, 12);
    for (const s of [-1, 1]) {
      wBox(3.4 * s, -15.6, 0.7, 0.7, 0.6, M.stoneDk);
      wCyl(3.4 * s, -15.6, 0.16, 0.8, M.stone, { y0: 0.6, solid: false });
      wBox(3.4 * s, -15.6, 0.62, 0.62, 0.5, M.stone, { y0: 1.4, solid: false });
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.4, 4), M.stoneDk); cap.rotation.y = Math.PI / 4; cap.position.set(3.4 * s, 2.1, -15.6); scene.add(cap); boxes.push({ min: new V3(3.4 * s - 0.31, 0.6, -15.91), max: new V3(3.4 * s + 0.31, 2.25, -15.29), id: boxes.length });
    }
    wCyl(0, -35, 1.4, 9, M.bark, { rt: 0.9, out: 0.02 });
    const rope = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.12, 8, 30), M.rope); rope.rotation.x = Math.PI / 2; rope.position.set(0, 2.6, -35); scene.add(rope);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.5), M.paper); p.position.set(Math.cos(a) * 1.36, 2.25, -35 + Math.sin(a) * 1.36); p.lookAt(0, 2.25, -35); p.rotateY(Math.PI); scene.add(p); }
    for (const [x, y, z, r, m] of [[0, 10, -35, 4.6, M.leafA], [-3.2, 8.6, -33.5, 3.2, M.leafB], [3.4, 8.8, -36, 3.4, M.leafC], [0.8, 12.4, -36.5, 3.2, M.leafB], [-2.2, 11, -37.5, 3, M.leafA]]) {
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); f.position.set(x, y, z); f.castShadow = true; scene.add(f); outline(f, 0.02);
    }
    // braseros (los usa el fuego de las mascotas) y un refugio junto a la Grieta para la lluvia
    for (const [x, y, z] of [[6.5, 0, -15], [-6.5, 0, -15], [3.2, 2.4, -21.8]]) wBox(x, z, 0.7, 0.7, 0.55, M.stoneDk, { y0: y });
    for (let i = B0; i < boxes.length; i++) { boxes[i].min.z += TDZ; boxes[i].max.z += TDZ; }
    for (let i = C0; i < scene.children.length; i++) scene.children[i].position.z += TDZ;
    TEMPLE.seat.z += TDZ;
    for (const [ox, oz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) wCyl(-15 + ox, -9 + oz, 0.13, 2.4, M.wood);
    wBox(-15, -9, 4.8, 4.8, 0.22, M.wood, { y0: 2.4 });
    wBox(-15, -9, 5.2, 5.2, 0.12, M.moss, { y0: 2.62, solid: false, out: false });
  })();

  // zona A: la torre caída (este)
  (() => {
    wBox(26.5, 9, 1.4, 1.4, 1.1, M.wood);
    building(29.5, 8, 3, 4, 2.6);
    building(33, 7, 3, 4, 4.2);
    building(36.5, 5, 3, 3.6, 5.8);
    building(36.5, 1, 4, 4, 7.4);
    building(42, 10, 5, 6, 9, { out: 0.008 });
    building(25, -2, 4, 5, 6.5);
    building(41, -6, 6, 4, 11, { out: 0.006 });
    const an = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 9, 8), M.metal); an.rotation.z = Math.PI / 2 - 0.06; an.position.set(28, 0.35, 13.5); an.castShadow = true; scene.add(an); outline(an, 0.05);
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5), M.metal); r.position.set(25 + i * 2, 0.6, 13.5); r.rotation.x = Math.PI / 2; scene.add(r); }
    const dish = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 8, 0, 6.283, 0, 1.1), worldMat(0x9a9da6, { side: THREE.DoubleSide })); dish.position.set(32.8, 0.7, 13.5); dish.rotation.z = -1.2; scene.add(dish);
    boxes.push({ min: new V3(31.9, 0, 12.6), max: new V3(33.5, 1.2, 14.4), id: boxes.length });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 6), M.metal); pole.position.set(23, 2.2, 6); pole.rotation.z = 0.4; scene.add(pole);
  })();

  // zona B: la avenida (oeste)
  const BILL = {};
  (() => {
    const busTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#c8a24a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2c3440'; for (let x = 12; x < w - 20; x += 30) g.fillRect(x, 10, 22, 22); g.fillStyle = '#8a6a2a'; g.fillRect(0, 46, w, 6); g.strokeStyle = 'rgba(70,110,50,.9)'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(rnd() * w, h); g.lineTo(rnd() * w, 0); g.stroke(); } });
    wBox(-32, -7.5, 9, 2.6, 2.3, worldMat(0xffffff, { map: busTex }));
    wBox(-32, -7.5, 9.1, 2.7, 0.2, M.moss, { y0: 2.2, solid: false, out: false });
    wBox(-38.6, -7.5, 3.8, 1.8, 1.15, M.carA);
    wBox(-41.4, -7.5, 1, 1, 0.6, M.wood);
    wBox(-21, -4.2, 3.8, 1.8, 1.2, M.carB);
    wBox(-45.5, -5, 3.8, 1.8, 1.25, M.carA);
    wBox(-26.5, -3.5, 3.6, 1.7, 0.9, M.rust);
    for (const [x, z, w, d, h] of [[-20, -16, 6, 5, 7], [-28, -17, 7, 5, 10], [-37, -16.5, 7, 5, 8], [-46, -16, 6, 5, 11], [-33, 5.5, 7, 5, 9], [-43, 5, 7, 5, 7]]) building(x, z, w, d, h, { out: 0.008 });
    for (const x of [-28.4, -23.6]) wCyl(x, -12.8, 0.14, 6.2, M.metal, { out: 0.05 });
    wBox(-26, -12.8, 6.4, 0.35, 3.4, M.stoneDk, { y0: 3, solid: false });
    const scrT = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#0c0a14'; g.fillRect(0, 0, w, h);
      g.font = '700 46px "Saira Condensed", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#7d5bd0'; g.fillText('CONÉCTATE', w / 2, 62);
      g.font = '500 20px "Saira Condensed", sans-serif'; g.fillStyle = '#5a4790'; g.fillText('no mires arriba', w / 2, 96);
      g.strokeStyle = 'rgba(200,190,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 10); g.lineTo(120, 70); g.lineTo(90, 128); g.moveTo(120, 70); g.lineTo(200, 40); g.stroke();
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: scrT, transparent: true }));
    scr.position.set(-26, 4.7, -12.6); scene.add(scr); BILL.scr = scr;
    for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5, 6), M.metal); p.position.set(-18 - i * 9, 2.3, i % 2 ? -10 : -1.8); p.rotation.z = (i % 2 ? -1 : 1) * 0.25; p.castShadow = true; scene.add(p); }
  })();

  // zona C: el parque y la fuente (sur)
  (() => {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.1, 0.42, 28), M.stone); basin.position.set(4, 0.21, 36); basin.receiveShadow = basin.castShadow = true; scene.add(basin); outline(basin, 0.01);
    boxes.push({ min: new V3(1.8, 0, 33.8), max: new V3(6.2, 0.42, 38.2), id: boxes.length });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.05, 28), M.water); w.position.set(4, 0.44, 36); scene.add(w);
    wCyl(4, 36, 0.55, 1.2, M.stoneDk, { y0: 0.42, rt: 0.42 });
    wBox(10, 40.5, 1.4, 1.4, 1, M.stoneDk);
    const st = grp(scene, 10, 1, 40.5); st.rotation.y = -0.6;
    ell(0.28, 0.5, 0.2, M.stone, 0, 0.6, 0, st, 14, 0.04); ell(0.17, 0.2, 0.18, M.stone, 0, 1.25, 0.08, st, 14, 0.05);
    ell(0.08, 0.28, 0.08, M.stone, 0.16, 0.75, 0.2, st, 10); ell(0.08, 0.28, 0.08, M.stone, -0.16, 0.75, 0.2, st, 10);
    const ph = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.02), new THREE.MeshBasicMaterial({ color: 0x5a6fb0 })); ph.position.set(0, 0.95, 0.38); ph.rotation.x = -0.6; st.add(ph);
    for (const [x, z, r] of [[-2, 30, 0.6], [10, 31, -0.6], [-2.5, 42, 2.4]]) { const b = grp(scene, x, 0, z); b.rotation.y = r; const s = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.5), M.wood); s.position.y = 0.45; b.add(s); const bk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.08), M.wood); bk.position.set(0, 0.75, -0.22); b.add(bk); }
  })();

  // ---- zonas nuevas: bosque oscuro, barranco, viaducto, estación de tren y tejados ----
  function logX(x, z, len, r) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, len, 9), M.bark); m.rotation.z = Math.PI / 2; m.position.set(x, r, z); m.castShadow = true; scene.add(m); outline(m, 0.03); boxes.push({ min: new V3(x - len / 2, 0, z - r), max: new V3(x + len / 2, r * 2, z + r), id: boxes.length }); }
  function logZ(x, z, len, r) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, len, 9), M.bark); m.rotation.x = Math.PI / 2; m.position.set(x, r, z); m.castShadow = true; scene.add(m); outline(m, 0.03); boxes.push({ min: new V3(x - r, 0, z - len / 2), max: new V3(x + r, r * 2, z + len / 2), id: boxes.length }); }
  function cabin(x, z, broken) {
    wBox(x, z, 4.2, 3.6, 2.6, M.wood);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.6, 4), broken ? M.moss : M.roofM); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.85; roof.position.set(x, 3.4, z); roof.castShadow = true; scene.add(roof); outline(roof, 0.02);
    boxes.push({ min: new V3(x - 1.55, 2.6, z - 1.3), max: new V3(x + 1.55, 3.15, z + 1.3), id: boxes.length }); boxes.push({ min: new V3(x - 0.8, 3.15, z - 0.65), max: new V3(x + 0.8, 3.7, z + 0.65), id: boxes.length });
    wBox(x, z + 1.82, 0.9, 0.1, 1.7, M.stoneDk, { y0: 0, solid: false, out: false });
    wBox(x - 2.4, z - 0.6, 0.9, 0.9, 0.9, M.wood);                       // leña: escalón para subir al techo
  }
  (() => {                                                                 // bosque oscuro (noroeste)
    cabin(-61, -44, false); cabin(-46, -64, true); cabin(-68, -57, true);
    logX(-52, -50, 5, 0.38); logZ(-58, -36, 4.5, 0.35); logX(-40, -46, 6, 0.42); logZ(-66, -48, 3.5, 0.3); logX(-49, -40, 3.5, 0.32);
    const stones = [[-56, -56, 1.2], [-54.6, -57.6, 1.9], [-53, -59.4, 2.6]]; stones.forEach(([x, z, h]) => wBox(x, z, 1.4, 1.4, h, M.rock));
  })();
  (() => {                                                                 // barranco de rocas: dos crestas con huecos (se pueden escalar)
    for (let i = 0; i < 7; i++) {
      const x = -49 + i * 4.1, h1 = 2.6 + ((i * 37) % 5) * 0.6, h2 = 2.2 + ((i * 53) % 5) * 0.7;
      if (i !== 3) wBox(x, -34, 3.6, 2.2, h1, M.rock, { out: 0.01 });
      if (i !== 5) wBox(x + 1.2, -23, 3.6, 2.2, h2, M.rock, { out: 0.01 });
    }
    for (const [x, z, s] of [[-40, -29, 0.7], [-33, -27, 0.9], [-45, -26, 0.6], [-28, -30, 0.8]]) wBox(x, z, s * 1.6, s * 1.6, s * 1.2, M.rock);
  })();
  (() => {                                                                 // viaducto caído (noreste): pilares y tramos a distintas alturas
    const deck = worldMat(0x8f8b84);
    for (let i = 0; i < 7; i++) wBox(26 + i * 7, -40, 1.4, 2.4, i === 4 ? 3.4 : 5.5, M.stoneDk, { out: 0.008 });
    for (let i = 0; i < 6; i++) { if (i === 2) continue; const y = i === 3 || i === 4 ? 3.4 : 5.5; wBox(29.5 + i * 7, -40, 6.4, 5, 0.6, deck, { y0: y, out: 0.006 }); }
    wBox(29.5 + 2 * 7 - 2.4, -40.6, 1.6, 3, 0.6, deck, { y0: 4.2 });      // pedazo suelto en el hueco
    [[21.5, -40, 1.2], [21.5, -37.6, 2.4], [23.6, -37.6, 3.6], [24.5, -40, 4.8]].forEach(([x, z, h]) => wBox(x, z, 2, 2, h, M.rock));
    for (const [x, z, h] of [[33, -46, 1.4], [40, -34, 2], [55, -46, 1.6], [60, -34, 2.6]]) wBox(x, z, 2.6, 2.6, h, M.rock);
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5), M.metal); p.position.set(27 + i * 9, 6.6, -42.4); p.rotation.z = (i % 2 ? 0.3 : -0.2); scene.add(p); }   // barandas dobladas
  })();
  (() => {                                                                 // estación de tren (suroeste)
    const st = worldMat(0xa49a88), wag = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#5d7d8c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e2630'; for (let x = 10; x < w - 16; x += 26) g.fillRect(x, 12, 18, 20); g.fillStyle = '#c8a24a'; g.fillRect(0, 40, w, 5); g.strokeStyle = 'rgba(70,110,50,.9)'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(rnd() * w, h); g.lineTo(rnd() * w, 0); g.stroke(); } });
    wBox(-48, 40, 22, 4, 1.0, st);
    for (let i = 0; i < 5; i++) wCyl(-57 + i * 4.5, 40, 0.12, 2.6, M.metal, { y0: 1.0 });
    wBox(-48, 40, 22, 4.6, 0.25, M.roofM, { y0: 3.6 });
    for (const z of [45, 46.6]) wBox(-44, z, 34, 0.12, 0.08, M.metal, { solid: false, out: false });
    const wm = worldMat(0xffffff, { map: wag });
    wBox(-55, 45.8, 8.5, 2.6, 2.8, wm); wBox(-44, 45.8, 8.5, 2.6, 2.8, wm); wBox(-33.5, 46.4, 8.5, 2.6, 2.4, M.rust);
    wBox(-37, 36, 1.2, 1.2, 6.5, M.stoneDk); wBox(-37, 36, 2.2, 2.2, 0.3, M.metal, { y0: 6.5 });
    [[-39.2, 36, 1.3], [-39.2, 33.8, 2.6], [-37, 33.6, 3.9], [-34.8, 33.8, 5.2]].forEach(([x, z, h]) => wBox(x, z, 1.6, 1.6, h, M.wood));
  })();
  (() => {                                                                 // barrio de tejados (sureste): correr de techo en techo
    const H6 = [3, 4.2, 3.6, 5, 3.2, 4.4];
    [[34, 40], [40, 40], [46, 40], [34, 47], [40, 47], [46, 47]].forEach(([x, z], i) => { building(x, z, 4.5, 5, H6[i]); if (i % 2) wBox(x + 1.2, z - 1.4, 0.6, 0.6, 0.9, M.stoneDk, { y0: H6[i] }); });
    [[31, 37, 1.1], [31, 43.6, 2.1]].forEach(([x, z, h]) => wBox(x, z, 1.4, 1.4, h, M.wood));
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 6, 4), M.metal); c.rotation.z = Math.PI / 2; c.position.set(37 + i * 6 - 3, 5.2 - i * 0.4, 43.5); scene.add(c); }   // cables caídos entre casas
  })();
  // árboles, rocas, pasto y flores
  const CROWNS = [], MIST = [], GLINTW = [], WATERM = [], PERCH = [];
  (() => {
    /* ---------- StudioHuman 5 · el bosque vivo: muchas especies de árboles, sotobosque, el camino roto al templo y los choques que faltaban ----------
       Todo lo sólido se crea antes que los árboles (así le dejan espacio) y antes de que las mascotas calculen sus caminos.
       Cada árbol son 2 o 3 piezas (tronco + copa unida + contorno): hay más árboles y más variados, pero se dibujan menos piezas que antes. */
    const BQ = (() => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo && p.mundo.bosque && typeof p.mundo.bosque === 'object') ? p.mundo.bosque : {}; } catch (e) { return {}; } })();
    const bq = (k, d, a, b) => typeof BQ[k] === 'number' && isFinite(BQ[k]) ? clamp(BQ[k], a, b) : d;
    const solidBox = (x0, y0, z0, x1, y1, z1, extra) => { const b = Object.assign({ min: new V3(Math.min(x0, x1), y0, Math.min(z0, z1)), max: new V3(Math.max(x0, x1), y1, Math.max(z0, z1)), id: boxes.length }, extra || {}); boxes.push(b); return b; };
    const LM = { leafD: worldMat(0x2f5f4a, { flat: true }), leafE: worldMat(0x9fbf4a, { flat: true }), leafF: worldMat(0x7aa85a, { flat: true }), leafP: worldMat(0xf2a7c0, { flat: true }), leafW: worldMat(0xfbe3ea, { flat: true }),
      birch: worldMat(0xd9d4c4), barkDk: worldMat(0x3a2c26), thorn: worldMat(0x33254a, { flat: true }), mossy: worldMat(0x4c7a3a, { flat: true }) };

    /* ----- choques que faltaban: bancos, estatua, antena y postes caídos, faroles ----- */
    try {
      for (const [x, z, w, d] of [[-2, 30, 1.7, 1.1], [10, 31, 1.7, 1.1], [-2.5, 42, 1.3, 1.6]]) solidBox(x - w / 2, 0, z - d / 2, x + w / 2, 0.5, z + d / 2);        // bancos de la plaza
      solidBox(9.65, 1, 40.15, 10.35, 2.5, 40.85);                                                                                                                  // la estatua sobre su pedestal
      solidBox(23.5, 0, 13.25, 32.5, 0.58, 13.75);                                                                                                                  // la antena caída
      solidBox(22.1, 0, 5.8, 23.9, 0.5, 6.2); solidBox(23.6, 0.5, 5.85, 24.1, 4.2, 6.15);                                                                            // poste doblado
      for (let i = 0; i < 4; i++) { const x = -18 - i * 9, z = i % 2 ? -10 : -1.8; solidBox(x - 0.16, 0, z - 0.16, x + 0.16, 4.4, z + 0.16); }                       // postes de la avenida
    } catch (e) { console.error('bosque · choques', e); }

    /* ----- el camino al templo: ya no es recto ni fácil (troncos, zarzas, el arroyo, la cresta, el puente roto y el atrio) ----- */
    const PATHOBS = [];
    try {
      const px = z => PATHX(z), spikeG = new THREE.ConeGeometry(0.16, 0.7, 5), spikes = [];
      const hedge = (cx, cz, w, d, h) => { wBox(cx, cz, w, d, h, LM.thorn, { out: 0.01 }); const n = Math.max(3, Math.round(w * d * 1.3)); for (let i = 0; i < n; i++) spikes.push([cx + (rnd() - 0.5) * w * 0.9, h + 0.22, cz + (rnd() - 0.5) * d * 0.9, (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9, 0.8 + rnd() * 0.8]); };
      // 1 · troncos caídos
      logX(px(-10), -10, 6.2, 0.36); logX(px(-12.6) + 1.6, -12.7, 4.2, 0.3);
      wBox(px(-10) - 4.4, -10.5, 1.7, 1.6, 1.3, M.rock); wBox(px(-10) + 4.6, -9.6, 1.9, 1.6, 1.6, M.rock);
      // 2 · el paso de las zarzas (un pasillo angosto con un escalón de piedra)
      for (const z of [-15.2, -18.4]) { hedge(px(z) - 3.1, z, 2.2, 3, 1.0); hedge(px(z) + 3.1, z, 2.2, 3, 1.15); }
      wBox(px(-16.8), -16.8, 2.4, 1.1, 0.5, M.rock);
      // 3 · el arroyo: piedras para cruzar saltando y un puente de tablas roto más al este
      for (const [dx, z, r] of [[0.7, -23.3, 0.62], [-0.8, -24.5, 0.56], [0.5, -25.7, 0.6], [-0.5, -26.9, 0.58]]) wCyl(px(z) + dx, z, r, 0.3, M.rock, { seg: 8, out: 0.02, cr: r });
      wBox(12, -23.3, 2.2, 1.3, 0.55, M.wood); wBox(12, -26.7, 2.2, 1.3, 0.55, M.wood); wBox(11.2, -25, 0.5, 0.5, 0.5, M.wood);
      for (const w of WATER) {
        const wm = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0, w.z1 - w.z0), M.water); wm.rotation.x = -Math.PI / 2; wm.position.set((w.x0 + w.x1) / 2, 0.06, (w.z0 + w.z1) / 2); wm.receiveShadow = true; scene.add(wm); WATERM.push(wm);
        for (let i = 0; i < 16; i++) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xcfe4ff, transparent: true, opacity: 0.22, depthWrite: false })); g.scale.set(0.5 + rnd() * 0.5, 0.12, 1); g.position.set(w.x0 + rnd() * (w.x1 - w.x0), 0.1, w.z0 + 0.4 + rnd() * (w.z1 - w.z0 - 0.8)); g.userData = { x0: w.x0, x1: w.x1, sp: 0.5 + rnd() * 0.7 }; scene.add(g); GLINTW.push(g); }
        for (const e of [w.x0 - 0.6, w.x1 + 0.6]) { wBox(e, (w.z0 + w.z1) / 2, 2.2, w.z1 - w.z0 + 1.6, 1.1 + rnd() * 0.5, M.rock); }                                         // rocas que cierran las puntas
      }
      // 4 · la cresta de rocas: se sube y se baja por escalones de piedra
      { const cx = px(-32.4), row = [];
        for (let x = -18; x <= 8; x += 3.25) if (Math.abs(x - cx) > 2.6) row.push(x);
        row.forEach((x, i) => wBox(x, -32.4 + ((i * 7) % 3 - 1) * 0.3, 3.3, 2.5, 1.9 + ((i * 37) % 5) * 0.28, M.rock, { out: 0.01 }));
        wBox(cx, -30.3, 4.2, 1.25, 0.6, M.rock); wBox(cx, -31.5, 4.2, 1.25, 1.2, M.rock); wBox(cx, -32.7, 4.2, 1.3, 1.75, M.rock); wBox(cx, -33.9, 4.2, 1.2, 1.15, M.rock); wBox(cx, -35.05, 4.2, 1.15, 0.55, M.rock); }
      // 5 · el puente roto: dos tramos de piedra con un hueco y zarzas a los lados
      { const cx = -4.2;
        wBox(cx, -37.9, 2.2, 0.85, 0.4, M.stoneDk); wBox(cx, -39.3, 2.6, 2.1, 0.95, M.stone); wBox(cx + 1, -43.5, 2.6, 2.3, 0.95, M.stone); wBox(cx + 1.6, -45.1, 2.2, 0.85, 0.4, M.stoneDk);
        hedge(-10.1, -41.4, 9.6, 3.2, 0.95); hedge(2.2, -41.4, 8.6, 3.2, 1.05); }
      // 6 · el portal y el atrio: muro bajo con el paso tapado por una columna caída
      { const zt = -49;
        for (const s of [-1, 1]) wCyl(2.5 * s, zt, 0.24, 4.3, M.lacquer, { out: 0.03 });
        wBox(0, zt, 6.8, 0.45, 0.36, M.lacquer, { y0: 4.3 }); wBox(0, zt, 5.6, 0.3, 0.26, M.lacquer, { y0: 3.6, solid: false });
        wBox(-7.4, -52.6, 10.4, 0.8, 0.9, M.stone); wBox(7.4, -52.6, 10.4, 0.8, 0.9, M.stone); logX(0, -52.6, 4.6, 0.4); }
      if (spikes.length) { const im = new THREE.InstancedMesh(spikeG, LM.thorn, spikes.length), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new V3(), sc = new V3();
        spikes.forEach((s, i) => { e.set(s[3], rnd() * 6, s[4]); q.setFromEuler(e); mx.compose(p.set(s[0], s[1], s[2]), q, sc.setScalar(s[5])); im.setMatrixAt(i, mx); }); im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.frustumCulled = false; im.userData.sot = 1; scene.add(im); }
      PATHOBS.push([px(-10), -10], [px(-17), -17], [px(-25), -25], [px(-32.4), -32.4], [-3.6, -41.4], [0, -52.6]);
    } catch (e) { console.error('bosque · camino', e); }

    /* ----- geometrías compartidas y copas unidas ----- */
    const TG = { trunk: new THREE.CylinderGeometry(0.22, 0.32, 3, 7), ico: new THREE.IcosahedronGeometry(1, 1), ico0: new THREE.IcosahedronGeometry(1, 0), branch: new THREE.CylinderGeometry(0.04, 0.09, 1, 5), stump: new THREE.CylinderGeometry(0.4, 0.5, 0.55, 8) };
    function mergeGeo(parts) {                                             // parts: [geo, x, y, z, sx, sy, sz, rx, ry, rz] → una sola geometría (o null si no se puede)
      try {
        const P = [], N = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new V3(), sc = new V3();
        for (const [g0, x, y, z, sx, sy, sz, rx, ry, rz] of parts) {
          const g = g0.index ? g0.toNonIndexed() : g0.clone();
          e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); m.compose(v.set(x, y, z), q, sc.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz)); g.applyMatrix4(m);
          const p = g.attributes.position && g.attributes.position.array, n = g.attributes.normal && g.attributes.normal.array;
          if (!p || !p.length || !n || n.length !== p.length) return null;
          for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
        }
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); out.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
        return out;
      } catch (err) { return null; }
    }
    const cone = (r, h) => new THREE.ConeGeometry(r, h, 7);
    // cada copa se arma alrededor de su centro (cy): el contorno crece parejo y la cámara sabe cuándo está dentro
    const CROWN = {
      pine: { cy: 4.6, r: 1.6, g: mergeGeo([0, 1, 2].map(k => [cone(1.5 - k * 0.38, 1.9), 0, (3.2 + k * 1.4) - 4.6, 0, 1, 1, 1, 0, k * 1.1, 0])), fb: cone(1.5, 4.6) },
      fir: { cy: 4.4, r: 1.3, g: mergeGeo([0, 1, 2, 3, 4].map(k => [cone(1.25 - k * 0.21, 1.6), 0, (2.3 + k * 1.02) - 4.4, 0, 1, 1, 1, 0, k * 0.9, 0])), fb: cone(1.2, 5.6) },
      oak: [0, 1, 2].map(v => ({ cy: 3.7, r: 2.3, g: mergeGeo([[TG.ico, 0, 0.2, 0, 1.75, 1.5, 1.7], [TG.ico, -1.05 + v * 0.2, -0.45, 0.5, 1.25, 1.1, 1.2, 0, 1, 0], [TG.ico, 1.0, -0.3 + v * 0.15, -0.6 + v * 0.3, 1.3, 1.15, 1.25, 0, 2, 0], [TG.ico, 0.15 * v, 1.15, -0.2, 1.15, 0.95, 1.1, 0, 3, 0]]), fb: TG.ico, fs: 1.9 })),
      birch: [0, 1].map(v => ({ cy: 4.3, r: 1.5, g: mergeGeo([[TG.ico, 0, 0.5, 0, 1.0, 1.15, 1.0], [TG.ico, -0.7, -0.35, 0.3 + v * 0.3, 0.8, 0.85, 0.8, 0, 1, 0], [TG.ico, 0.65, -0.1, -0.4, 0.85, 0.9, 0.8, 0, 2, 0], [TG.ico, 0.1, 1.25, 0.1 - v * 0.3, 0.7, 0.75, 0.7, 0, 4, 0]]), fb: TG.ico, fs: 1.2 })),
      willow: { cy: 2.9, r: 2.6, g: mergeGeo([[TG.ico, 0, 0.5, 0, 2.3, 1.2, 2.3]].concat([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = i / 9 * 6.283 + 0.3, rr = 1.75 + (i % 3) * 0.18; return [TG.ico0, Math.cos(a) * rr, -0.75 - (i % 2) * 0.25, Math.sin(a) * rr, 0.36, 1.45 + (i % 3) * 0.2, 0.36, 0, a, 0]; }))), fb: TG.ico, fs: 2.2 },
      poplar: { cy: 4.4, r: 1.1, g: mergeGeo([[TG.ico, 0, 0, 0, 0.95, 2.9, 0.95], [TG.ico, 0.1, 2.4, 0, 0.55, 1.2, 0.55, 0, 2, 0]]), fb: TG.ico, fs: 1.2, fy: 2.6 },
      blossom: { cy: 3.3, r: 2.2, g: mergeGeo([[TG.ico, 0, 0.25, 0, 1.4, 1.05, 1.4], [TG.ico, -1.15, -0.2, 0.4, 1.05, 0.85, 1.0, 0, 1, 0], [TG.ico, 1.1, -0.1, -0.45, 1.1, 0.9, 1.0, 0, 2, 0], [TG.ico, 0.2, -0.25, 1.1, 0.95, 0.8, 0.9, 0, 3, 0], [TG.ico, -0.2, 0.1, -1.1, 1.0, 0.85, 0.95, 0, 4, 0]]), fb: TG.ico, fs: 1.8 },
      giant: { cy: 5.6, r: 3.6, g: mergeGeo([[TG.ico, 0, 0.6, 0, 2.6, 2.0, 2.6], [TG.ico, -1.9, -0.6, 0.8, 1.9, 1.5, 1.8, 0, 1, 0], [TG.ico, 1.8, -0.4, -1.0, 2.0, 1.5, 1.9, 0, 2, 0], [TG.ico, 0.4, -0.7, 1.9, 1.7, 1.35, 1.6, 0, 3, 0], [TG.ico, -0.5, -0.3, -1.9, 1.8, 1.4, 1.7, 0, 4, 0], [TG.ico, 0.2, 2.0, 0, 1.6, 1.25, 1.6, 0, 5, 0]]), fb: TG.ico, fs: 3 },
      bush: { cy: 0.5, r: 0.9, g: mergeGeo([[TG.ico0, 0, 0, 0, 0.62, 0.5, 0.62], [TG.ico0, 0.42, -0.12, 0.2, 0.42, 0.36, 0.42, 0, 1, 0], [TG.ico0, -0.38, -0.1, -0.22, 0.45, 0.38, 0.45, 0, 2, 0]]), fb: TG.ico0, fs: 0.62 },
      dead: [0, 1].map(v => ({ g: mergeGeo([[TG.trunk, 0, 1.5, 0, 0.9, 1.0, 0.9], [TG.branch, 0.5, 3.1, 0, 2.2, 1.6, 2.2, 0, 0, -0.75], [TG.branch, -0.55, 2.7 + v * 0.3, 0.1, 2.0, 1.5, 2.0, 0, 0, 0.85], [TG.branch, 0.05, 3.5, -0.4, 1.7, 1.5, 1.7, -0.6, 0, 0.1], [TG.branch, 1.1, 3.75, 0, 1.1, 1.0, 1.1, 0, 0, -0.25 - v * 0.3], [TG.branch, -1.15, 3.35 + v * 0.3, 0.1, 1.1, 0.9, 1.1, 0, 0, 0.3]]) })),
    };
    const TRL = [[-55, -55], [-51, -47], [-46, -40], [-45, -30], [-38, -28.5], [-30, -29], [-22, -26], [-16, -19], [-9, -11], [-4, -4.5], [0, 0]];   // el rastro de luz del cachorro: se deja despejado
    const nearTrail = (x, z, r) => { for (let i = 0; i < TRL.length - 1; i++) { const ax = TRL[i][0], az = TRL[i][1], bx = TRL[i + 1][0] - ax, bz = TRL[i + 1][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1); if (Math.hypot(x - ax - bx * t, z - az - bz * t) < (r || 1.8)) return true; } return false; };
    const spots = [], PERCH0 = [];
    const KEEP = [[0, 0, 10], [0, -25 + TDZ, 11.5], [0, -35 + TDZ, 6], [33, 5, 10], [4, 36, 9.5], [ARENA.x, ARENA.z, 12.5], [-12, 18, 4], [-15, -9, 4], [-55, -55, 6], [-36, -28.5, 5], [47, -40, 6], [-46, 42, 13], [40, 43.5, 10], [0, -49, 4]];
    const blocked = (x, z, pad) => KEEP.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || onRoad(x, z) || (Math.abs(z + 6) < 5 && x < -12) || (z < -2 && z > -17 + TDZ && Math.abs(x - PATHX(z)) < 2.7) || inWater(x, z) || nearTrail(x, z) || boxes.some(b => b.id && !b.inv && overlaps(b, x, z, pad || 1.5));
    const VDF = (() => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo && p.mundo.vida && typeof p.mundo.vida === 'object') ? p.mundo.vida : {}; } catch (e) { return {}; } })(), FLK = { oak: 'roble', pine: 'pino', fir: 'abeto', birch: 'abedul', willow: 'sauce', poplar: 'alamo', blossom: 'cerezo', dead: 'seco', giant: 'gigante' }, FLM = {};
    const flMat = c => FLM[c] || (FLM[c] = worldMat(c, { flat: true }));
    const GLBU = (() => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (!self.HM_GLB || localStorage.getItem('hm-studio-on') === '0' || !p || p.app !== 'StudioHuman' || !p.mundo) return {};   // v14: árboles que cambiaste por tu modelo 3D
      const ok = new Map((p.mundo.modelos || []).filter(q => q && q.h > 0).map(q => [q.id, q])), U = p.mundo.glbUse || {}, out = {};
      for (const k in U) { const q = U[k]; if (q && ok.has(q.m)) out[k] = { m: q.m, k: typeof q.k === 'number' && isFinite(q.k) ? Math.max(0.2, Math.min(3, q.k)) : 1, est: ok.get(q.m).est === 'original' ? 'original' : 'dibujo' }; }
      return out; } catch (e) { return {}; } })();
    if (self.HM_GLB) HM_GLB.toon = o => worldMat(o.color, o);   // los modelos «dibujo» usan el mismo material del mundo (luz y sombra de la historia)
    function tree(kind, x, z, s, o) {
      o = o || {};
      const GU = GLBU[FLK[kind]], mark0 = scene.children.length;
      const fk = FLK[kind], fv = (a, d, lo, hi) => { const v = VDF[fk + '_' + a]; return typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };   // StudioHuman: forma y color de cada especie
      s *= fv('s', 1, 0.5, 1.8); const cw = fv('w', 1, 0.5, 1.8), cc = VDF[fk + '_c'], tc = VDF[fk + '_t'];
      const th = kind === 'pine' ? 1.5 : kind === 'fir' ? 1.75 : kind === 'birch' ? 1.4 : kind === 'poplar' ? 1.25 : kind === 'willow' ? 0.9 : kind === 'blossom' ? 0.85 : kind === 'giant' ? 1.5 : 1;
      const tw = kind === 'fir' ? 0.75 : kind === 'birch' ? 0.55 : kind === 'poplar' ? 0.7 : kind === 'willow' ? 1.35 : kind === 'giant' ? 2.4 : 1;
      let q = 0.3 * s * Math.max(0.75, tw);
      if (kind === 'dead') {
        const D = CROWN.dead[spots.length % 2], m = new THREE.Mesh(D.g || TG.trunk, typeof tc === 'number' ? flMat(tc) : LM.barkDk); m.position.set(x, D.g ? 0 : 1.5 * s, z); m.scale.setScalar(s); m.rotation.y = rnd() * 6.28; m.castShadow = true; scene.add(m); if (!GU) m.userData.st = 1;   // HC5: tronco quieto (se junta)
        PERCH0.push([x + 0.3 * s, 4.1 * s, z]);
      } else {
        const tr = new THREE.Mesh(TG.trunk, typeof tc === 'number' ? flMat(tc) : kind === 'birch' ? LM.birch : kind === 'blossom' || kind === 'willow' ? LM.barkDk : M.bark); tr.scale.set(s * tw, s * th, s * tw); tr.position.set(x, 1.5 * s * th, z); tr.castShadow = true; if (kind === 'birch') tr.rotation.z = (rnd() - 0.5) * 0.14; scene.add(tr); if (!GU) tr.userData.st = 1;   // HC5: tronco quieto (se junta)
        const C = Array.isArray(CROWN[kind]) ? CROWN[kind][spots.length % CROWN[kind].length] : CROWN[kind];
        const mats = { pine: [M.leafC], fir: [LM.leafD], oak: [M.leafA, M.leafB, M.leafC], birch: [LM.leafE, M.leafB], willow: [LM.leafF], poplar: [M.leafC, M.leafA], blossom: [LM.leafP, LM.leafW, LM.leafP], giant: [M.leafA, M.leafC] }[kind];
        const k = kind === 'giant' ? 1 : s, f = new THREE.Mesh(C.g || C.fb, typeof cc === 'number' ? flMat(cc) : mats[spots.length % mats.length]);
        if (!C.g) f.scale.setScalar((C.fs || 1) * k); else f.scale.setScalar(k); f.scale.x *= cw; f.scale.z *= cw;
        f.position.set(x, (C.g ? C.cy : (C.fy || C.cy)) * (kind === 'giant' ? 1 : s) * (kind === 'giant' ? 1.25 : 1), z); f.rotation.y = rnd() * 6.28; f.castShadow = true; scene.add(f); outline(f, 0.03); f.userData.r = C.r * k; CROWNS.push(f);
        if (kind === 'giant') for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + rnd(), r = new THREE.Mesh(TG.branch, M.bark); r.scale.set(5, 2.4, 5); r.position.set(x + Math.cos(a) * 0.85, 0.75, z + Math.sin(a) * 0.85); r.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75); scene.add(r); }   // raíces
        if (kind === 'fir' || kind === 'pine' || kind === 'poplar') { if (spots.length % 4 === 0) PERCH0.push([x, (kind === 'fir' ? 7.6 : kind === 'pine' ? 7.1 : 7.4) * s, z]); }
        else if (spots.length % 5 === 0) PERCH0.push([x, (C.cy + C.r * 0.55) * k, z]);
      }
      solidBox(x - q, 0, z - q, x + q, (kind === 'giant' ? 3.1 : 4) * s * th, z + q, { tree: true });
      if (GU) {                                                              // v14: tu modelo en lugar del árbol (el árbol de siempre queda de respaldo hasta que carga)
        const keep = scene.children.slice(mark0), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 6.283; scene.add(g);
        HM_GLB.fill(g, GU.m, { h: 6 * s * th * GU.k, style: GU.est, ok: () => { for (const k of keep) { scene.remove(k); const i = CROWNS.indexOf(k); if (i >= 0) CROWNS.splice(i, 1); } } });
      }
    }
    const WT = { oak: bq('roble', 1, 0, 2.5), pine: bq('pino', 1, 0, 2.5), fir: bq('abeto', 1, 0, 2.5), birch: bq('abedul', 1, 0, 2.5), willow: bq('sauce', 1, 0, 2.5), dead: bq('seco', 1, 0, 2.5), poplar: bq('alamo', 1, 0, 2.5), blossom: bq('cerezo', 1, 0, 2.5) };
    const DENS = bq('densidad', 1, 0.3, 1.6), UNDER = bq('sotobosque', 1, 0, 1.6);
    const pick = W0 => { let t = 0; for (const k in W0) t += W0[k] * (WT[k] === undefined ? 1 : WT[k]); if (t <= 0) return 'oak'; let r = rnd() * t; for (const k in W0) { r -= W0[k] * (WT[k] === undefined ? 1 : WT[k]); if (r <= 0) return k; } return 'oak'; };
    const sizeOf = () => { const k = rnd(); return k < 0.14 ? 1.7 + rnd() * 0.7 : k < 0.3 ? 0.55 + rnd() * 0.25 : 0.8 + rnd() * 0.75; };
    const place = (kind, x, z, s, minD, pad) => { if (Math.hypot(x, z) > 80 || blocked(x, z, pad) || spots.some(t => Math.hypot(t[0] - x, t[1] - z) < minD)) return false; spots.push([x, z, kind]); tree(kind, x, z, s); return true; };
    try {
      // árboles con lugar propio: gigantes del bosque viejo, sauces del arroyo, cerezos del templo y de la plaza, álamos de la avenida
      for (const [x, z] of [[-62, -51], [-49, -57], [-57, -40], [-44, -49]]) place('giant', x, z, 1, 5, 2.4);
      if (WT.willow > 0) for (const [x, z, s] of [[-11.5, -20.6, 1.15], [-9.5, -29.8, 1], [5.5, -29.6, 1.2], [16.5, -20.6, 1.05], [22, -29.4, 0.95], [-13, -30.2, 1.1], [8.2, -20.2, 0.9]]) place('willow', x, z, s, 3.4, 1.2);
      if (WT.blossom > 0) for (const [x, z, s] of [[-7.5, -55.5, 0.95], [7.5, -55.5, 1.05], [-10.5, -60, 1.1], [10.5, -60.5, 1], [-5.5, -47, 0.85], [6, -46.6, 0.9], [-5, 44.5, 0.9], [13.5, 33, 1], [-3.6, 27.5, 0.85]]) place('blossom', x, z, s, 3, 1.2);
      if (WT.poplar > 0) for (let x = -15; x > -56; x -= 5.5) for (const z of [-0.7, -11.4]) place('poplar', x + (rnd() - 0.5), z + (rnd() - 0.5) * 0.5, 0.95 + rnd() * 0.5, 3, 1.1);
      // el bosque viejo (noroeste): denso y oscuro
      let tries = 0, n0 = spots.length;
      while (spots.length - n0 < Math.round(62 * DENS) && tries++ < 3000) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 27, x = -55 + Math.cos(a) * r, z = -50 + Math.sin(a) * r; place(pick({ fir: 3, pine: 2.4, oak: 1.8, dead: 1, birch: 0.7 }), x, z, sizeOf() * 1.08, 2.5); }
      // el abedular (entre el camino del templo y el viaducto)
      tries = 0; n0 = spots.length;
      while (spots.length - n0 < Math.round(18 * DENS) && tries++ < 1500) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 15, x = 24 + Math.cos(a) * r, z = -19 + Math.sin(a) * r; place(pick({ birch: 5, oak: 1, poplar: 0.5 }), x, z, 0.8 + rnd() * 0.7, 2.7); }
      // el resto del mapa: mezclado; en la orilla, más árboles secos y pinos
      tries = 0; n0 = spots.length;
      while (spots.length - n0 < Math.round(84 * DENS) && tries++ < 5000) {
        const a = rnd() * 6.283, r = 9 + rnd() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r;
        place(r > 62 ? pick({ dead: 2.2, pine: 2, fir: 1.6, oak: 1 }) : pick({ oak: 3.4, pine: 1.6, birch: 1.3, poplar: 0.8, dead: 0.8, fir: 0.9, blossom: 0.22 }), x, z, sizeOf(), 3.4);
      }
    } catch (e) { console.error('bosque · árboles', e); }
    for (const p of PERCH0) PERCH.push(p);

    /* ----- sotobosque: arbustos y tocones (sólidos), helechos, hongos que brillan, juncos, troncos caídos, niebla baja y rayos de luna ----- */
    try {
      const near = (k) => { const T = spots[Math.floor(rnd() * spots.length)] || [0, 20]; const a = rnd() * 6.283, r = 0.9 + rnd() * (k || 2.6); return [T[0] + Math.cos(a) * r, T[1] + Math.sin(a) * r]; };
      const free = (x, z, pad) => Math.hypot(x, z) < 80 && Math.hypot(x, z) > 7 && !onRoad(x, z) && !onPath(x, z) && !onPlaza(x, z) && !inWater(x, z) && !nearTrail(x, z, 1.5) && !(z < -2 && z > -17 + TDZ && Math.abs(x - PATHX(z)) < 2.4) && Math.hypot(x - ARENA.x, z - ARENA.z) > 11 && !boxes.some(b => b.id && !b.inv && overlaps(b, x, z, pad));
      for (const [x, z, len, r, ax] of [[-58, -62, 5, 0.4, 0], [-70, -40, 4.2, 0.34, 1], [-35, -52, 4.6, 0.36, 0], [18, -30.5, 4.4, 0.34, 1], [31, -17, 3.8, 0.3, 0], [-20, 62, 5, 0.38, 0], [58, 20, 4.2, 0.34, 1], [-64, 14, 4.6, 0.36, 1]]) if (free(x, z, 2.6)) (ax ? logZ : logX)(x, z, len, r);
      let made = 0; for (let t = 0; t < 400 && made < Math.round(15 * UNDER); t++) { const [x, z] = near(3); if (!free(x, z, 0.9)) continue; const r = 0.3 + rnd() * 0.22, h = 0.35 + rnd() * 0.4; wCyl(x, z, r, h, M.bark, { rt: r * 0.86, seg: 8, out: 0.03, cr: r }); const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.02, 8), LM.ring || (LM.ring = worldMat(0xb89868))); top.position.set(x, h + 0.011, z); scene.add(top); made++; }
      const B = CROWN.bush; made = 0;
      for (let t = 0; t < 600 && made < Math.round(26 * UNDER); t++) { const [x, z] = t % 3 ? near(3.2) : [(rnd() - 0.5) * 150, (rnd() - 0.5) * 150]; if (!free(x, z, 1.1)) continue;
        const s = 0.85 + rnd() * 0.6, m = new THREE.Mesh(B.g || B.fb, [M.leafA, LM.leafD, M.leafC, LM.mossy][made % 4]); m.scale.setScalar(B.g ? s : s * B.fs); m.position.set(x, 0.42 * s, z); m.rotation.y = rnd() * 6.28; m.castShadow = true; scene.add(m); outline(m, 0.04);
        solidBox(x - 0.42 * s, 0, z - 0.42 * s, x + 0.42 * s, 0.72 * s, z + 0.42 * s, { bush: true }); made++; }
      // helechos (se mecen con el viento) y juncos del arroyo
      { const fN = Math.round((isTouch ? 320 : 520) * UNDER), fg = new THREE.ConeGeometry(0.42, 0.34, 6); fg.translate(0, 0.17, 0);
        if (fN > 0) { const im = new THREE.InstancedMesh(fg, worldMat(0xffffff, { wind: true, flat: true }), fN), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V3(), ps = new V3(), c = new THREE.Color(), up = new V3(0, 1, 0); let n = 0;
          for (let t = 0; t < fN * 5 && n < fN; t++) { const [x, z] = near(2.8); if (!free(x, z, 0.25)) continue; ps.set(x, -0.02, z); q.setFromAxisAngle(up, rnd() * 6.28); const s = 0.7 + rnd() * 0.9; sc.set(s, s * (0.7 + rnd() * 0.7), s); mx.compose(ps, q, sc); im.setMatrixAt(n, mx); im.setColorAt(n, c.setHSL(0.27 + rnd() * 0.08, 0.5, 0.2 + rnd() * 0.14)); n++; }
          im.count = n; im.frustumCulled = false; im.userData.sot = 1; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); } }
      { const rN = 150, rg = new THREE.ConeGeometry(0.035, 1, 4); rg.translate(0, 0.5, 0);
        const im = new THREE.InstancedMesh(rg, worldMat(0x6f8a4a, { wind: true }), rN), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V3(), ps = new V3(); let n = 0;
        for (const w of WATER) for (let t = 0; t < rN * 3 && n < rN; t++) { const x = w.x0 + rnd() * (w.x1 - w.x0), z = (rnd() < 0.5 ? w.z0 : w.z1) + (rnd() - 0.5) * 0.9; if (Math.abs(x - PATHX(z)) < 2.2 || Math.abs(x - 12) < 1.6 || boxes.some(b => b.id && !b.inv && overlaps(b, x, z, 0.1))) continue; ps.set(x, 0, z); const s = 0.7 + rnd() * 0.7; sc.set(1 + rnd(), s, 1 + rnd()); mx.compose(ps, q, sc); im.setMatrixAt(n++, mx); }
        im.count = n; im.frustumCulled = false; im.userData.sot = 1; im.instanceMatrix.needsUpdate = true; scene.add(im); }
      // hongos luminosos en racimos, al pie de los árboles del bosque y de la orilla oscura
      { const mN = Math.round((isTouch ? 110 : 170) * bq('hongos', 1, 0, 2)), cap = new THREE.SphereGeometry(0.1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
        if (mN > 0) { const im = new THREE.InstancedMesh(cap, new THREE.MeshBasicMaterial({ color: 0xffffff }), mN), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V3(), ps = new V3(), c = new THREE.Color(), COLS = [0x9ffff2, 0x7fd8ff, 0xc9b4ff, 0x9ffff2, 0xb8ffb0]; let n = 0;
          const darkSpots = spots.filter(t => Math.hypot(t[0] + 55, t[1] + 50) < 30 || Math.hypot(t[0], t[1]) > 58);
          for (let t = 0; t < 400 && n < mN && darkSpots.length; t++) { const T = darkSpots[Math.floor(rnd() * darkSpots.length)], a0 = rnd() * 6.283, k = 3 + Math.floor(rnd() * 4), col = COLS[t % COLS.length];
            for (let i = 0; i < k && n < mN; i++) { const a = a0 + (rnd() - 0.5) * 1.2, r = 0.5 + rnd() * 0.5, x = T[0] + Math.cos(a) * r, z = T[1] + Math.sin(a) * r, s = 0.6 + rnd() * 1.1; ps.set(x, 0.05 + s * 0.06, z); sc.set(s, s * 0.8, s); mx.compose(ps, q, sc); im.setMatrixAt(n, mx); im.setColorAt(n, c.setHex(col)); n++; }
            if (t % 4 === 0) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: col, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(1.3); g.position.set(T[0] + Math.cos(a0) * 0.7, 0.2, T[1] + Math.sin(a0) * 0.7); scene.add(g); } }
          im.count = n; im.frustumCulled = false; im.userData.sot = 1; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); } }
      // niebla baja que se mueve entre los troncos y rayos de luna que se cuelan
      { const k = bq('niebla', 1, 0, 2);
        for (let i = 0; i < Math.round((isTouch ? 8 : 14) * k); i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 26, sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0x8fa3d0, transparent: true, opacity: 0.07 + rnd() * 0.05, depthWrite: false })); sp.scale.set(9 + rnd() * 6, 2.4 + rnd() * 1.4, 1); sp.position.set(-55 + Math.cos(a) * r, 0.9 + rnd() * 0.9, -50 + Math.sin(a) * r); sp.userData = { x: sp.position.x, z: sp.position.z, ph: rnd() * 6.28, op: sp.material.opacity }; scene.add(sp); MIST.push(sp); }
        const sg = new THREE.CylinderGeometry(0.25, 1.5, 15, 8, 1, true), sm = new THREE.MeshBasicMaterial({ color: 0xbfd0ff, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
        for (let i = 0; i < Math.round(7 * Math.min(1.3, k)); i++) { const a = rnd() * 6.283, r = 4 + rnd() * 20, m = new THREE.Mesh(sg, sm); m.position.set(-55 + Math.cos(a) * r, 7.2, -50 + Math.sin(a) * r); m.rotation.set(0.16, 0, 0.22); scene.add(m); } }
    } catch (e) { console.error('bosque · sotobosque', e); }
    const gN = isTouch ? 5000 : 8500, gGeo = new THREE.ConeGeometry(0.06, 0.5, 3); gGeo.translate(0, 0.25, 0);
    const grass = new THREE.InstancedMesh(gGeo, worldMat(0xffffff, { wind: true }), gN), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V3(), ps = new V3(), c = new THREE.Color(), up = new V3(0, 1, 0);
    let n = 0;
    for (let t = 0; t < gN * 3 && n < gN; t++) {
      const x = (rnd() - 0.5) * 168, z = (rnd() - 0.5) * 168;
      if (Math.hypot(x, z) > 81 || Math.hypot(x, z) < 6 || onRoad(x, z) || onPlaza(x, z) || onPath(x, z) || inWater(x, z) || Math.hypot(x - ARENA.x, z - ARENA.z) < 9 || boxes.some(b => b.id && !b.inv && overlaps(b, x, z, 0.1))) continue;
      ps.set(x, -0.02, z); q.setFromAxisAngle(up, rnd() * 6.28); const s = 0.6 + rnd() * 0.9; sc.set(s, s * (0.7 + rnd() * 0.8), s);
      mx.compose(ps, q, sc); grass.setMatrixAt(n, mx); grass.setColorAt(n, c.setHSL(0.24 + rnd() * 0.07, 0.5, 0.32 + rnd() * 0.16)); n++;
    }
    grass.count = n; grass.frustumCulled = false; grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true; scene.add(grass);
    const fN = 900, flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), worldMat(0xffffff), fN), FC = [0xfff6e0, 0xffd34d, 0xff8fb5, 0xa98bff, 0x8fd6ff];
    let k = 0;
    for (let t = 0; t < fN * 4 && k < fN; t++) {
      const x = (rnd() - 0.5) * 164, z = (rnd() - 0.5) * 164;
      if (Math.hypot(x, z) > 79 || Math.hypot(x, z) < 7 || onRoad(x, z) || onPath(x, z) || inWater(x, z) || boxes.some(b => b.id && !b.inv && overlaps(b, x, z, 0.1))) continue;
      ps.set(x, 0.32, z); q.identity(); sc.setScalar(0.8 + rnd() * 0.6); mx.compose(ps, q, sc); flowers.setMatrixAt(k, mx); flowers.setColorAt(k, c.setHex(FC[k % FC.length])); k++;
    }
    flowers.count = k; flowers.frustumCulled = false; flowers.instanceMatrix.needsUpdate = true; if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true; scene.add(flowers);
    for (let i = 0; i < 60; i++) { const a = rnd() * 6.283, r = 11 + rnd() * 69, x = Math.cos(a) * r, z = Math.sin(a) * r; if (onRoad(x, z) || onPath(x, z) || nearTrail(x, z, 1.6) || Math.hypot(x - ARENA.x, z - ARENA.z) < 11 || boxes.some(b => b.id && !b.inv && overlaps(b, x, z, 1))) continue; const s = 0.3 + rnd() * 0.5, m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), M.rock); m.position.set(x, s * 0.3, z); m.rotation.set(rnd() * 3, rnd() * 3, 0); m.castShadow = true; scene.add(m); if (s > 0.4 && !inWater(x, z)) boxes.push({ min: new V3(x - s * 0.66, 0, z - s * 0.66), max: new V3(x + s * 0.66, s * 1.02, z + s * 0.66), id: boxes.length, rock: true }); }
  })();

  // ecos del pasado (historia escondida)
  const glyphTex = canvasTex(64, 64, g => { g.strokeStyle = '#c9b4ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 6); g.lineTo(58, 32); g.lineTo(32, 58); g.lineTo(6, 32); g.closePath(); g.stroke(); g.beginPath(); g.arc(32, 32, 8, 0, 6.283); g.fillStyle = '#e9e0ff'; g.fill(); });
  const ECHOES = [
    { pos: new V3(-26, 0, -11.2), text: 'Un anuncio que nunca se apagó del todo. Repite la misma palabra desde hace años: «Conéctate». Debajo, más pequeño, alguien escribió: «no mires arriba».' },
    { pos: new V3(27, 0, 12.2), text: 'Antes, cada barrio tenía una torre como esta. Llevaba millones de voces por segundo, pero ninguna llegaba al corazón de nadie.' },
    { pos: new V3(9, 0, 39.2), text: 'Una estatua de alguien mirando su teléfono. Nadie recuerda su cara. Todos recuerdan la pantalla.' },
    { pos: new V3(36.5, 6.1, -40), text: 'Una autopista que unía ciudades enteras. Iban tan rápido que nadie veía el bosque que atravesaban.' },
    { pos: new V3(-50, 1, 40), text: 'Un andén. En los asientos quedaron marcas de miles de personas esperando, todas mirando hacia abajo, ninguna hacia el cielo.' },
  ];
  ECHOES.forEach(E => { E.sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex, transparent: true, depthWrite: false })); E.sp.scale.setScalar(0.5); E.sp.position.copy(E.pos).add(new V3(0, 1.9, 0)); scene.add(E.sp); E.done = false; });

  const AMB = (() => {                                                     // luciérnagas cerca del suelo y motas de sombra que flotan
    const mk = (n, col, sz, op) => { const p = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 78; b[i * 3] = Math.cos(a) * r; b[i * 3 + 1] = 0.4 + rnd() * 2.6; b[i * 3 + 2] = Math.sin(a) * r; } p.set(b); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW_TEX, color: col, size: sz, transparent: true, opacity: op, depthWrite: false, blending: col === 0x2a1440 ? THREE.NormalBlending : THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts); return { pts, b, n }; };
    return { fire: mk(isTouch ? 220 : 380, 0xd8ff9a, 0.16, 0.85), dark: mk(isTouch ? 160 : 260, 0x2a1440, 0.5, 0.55) };
  })();
  function ambStep(now) {
    CLOUDS.G.rotation.y = now * 0.0025;
    for (const m of MIST) { const u = m.userData; m.position.x = u.x + Math.sin(now * 0.07 + u.ph) * 3.2; m.position.z = u.z + Math.cos(now * 0.05 + u.ph * 1.7) * 2.6; m.material.opacity = u.op * (0.7 + 0.3 * Math.sin(now * 0.3 + u.ph)); }
    for (const g of GLINTW) { const u = g.userData; g.position.x += u.sp * 0.016; if (g.position.x > u.x1) g.position.x = u.x0; g.material.opacity = 0.12 + 0.14 * Math.abs(Math.sin(now * 1.7 + u.sp * 9)); }
    const so = STARS.material.opacity / 0.8;
    for (const g of GLINTS) { const u = g.userData, k = 0.55 + 0.45 * Math.sin(now * u.f + u.ph); g.scale.setScalar(u.s * (0.6 + 0.5 * k)); g.material.opacity = k * so; }
    for (const [A, sp, amp] of [[AMB.fire, 0.6, 0.5], [AMB.dark, 0.25, 0.9]]) { const p = A.pts.geometry.attributes.position.array, b = A.b; for (let i = 0; i < A.n; i++) { const k = i * 3, t = now * sp + i; p[k] = b[k] + Math.sin(t * 0.7) * amp; p[k + 1] = b[k + 1] + Math.sin(t * 1.3) * amp * 0.4; p[k + 2] = b[k + 2] + Math.cos(t * 0.6) * amp; } A.pts.geometry.attributes.position.needsUpdate = true; }
  }
  function litAt(x, z) { let lit = 0; for (const zn of ZONES) { if (zn.z < 0.05) continue; const d = Math.hypot(x - zn.x, z - zn.y); lit = Math.max(lit, 1 - smooth((d - (zn.z - 3.5)) / 4.3)); } return lit; }
  return { PATHX, WATER, inWater, PERCH, MIST, OUT, OUTS, CROWNS, ambStep, U, ZONES, worldMat, splitMat, splitPatch, gradMap, outline, grp, ell, limb, canvasTex, GLOW_TEX, GRIETA, TEMPLE, BILL, ECHOES, ARENA, litAt, SKY: { n: SKYN, d: SKYD }, FOGC, CLOUDS, HEMI, STARS };
})();
const ARENA_C = { x: WORLD.ARENA.x, z: WORLD.ARENA.z };
const ARENA_PILLARS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = (22.5 + i * 45) * Math.PI / 180; return [ARENA_C.x + Math.cos(a) * 10, ARENA_C.z + Math.sin(a) * 10, [2.2, 3.4, 4.6, 2.8, 4.0, 5.2, 3.0, 3.8][i]]; });
ARENA_PILLARS.forEach(([x, z, h]) => addBox(x, 0, z, 1.3, h, 1.3, COL.dark));