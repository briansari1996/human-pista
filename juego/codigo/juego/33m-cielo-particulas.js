try {   // HumanCreator HC12 · Visual: luz y clima por zona (V1), cielo editable (V2) y partículas (V3)
/* · V1: cada zona puede tener su hora, niebla, lluvia, nieve, luciérnagas, polen, brillo, luz y color de niebla (mundo.zonas[i].vz).
       Al cruzar de una zona a otra todo cambia suave. Lo que pide la Historia (clima, hora) se respeta como «lo de afuera».
   · V2: paquete.cielo {luna, aurora, fugaces, nubes}.
   · V3: paquete.particulas [{id, k, x, z, y, r, zona, c, cant, tam, vel, viento, vdir, alto, on}] → partículas que se mueven en la tarjeta gráfica. */
const HC12 = (() => {
  const CI = self.HM_CIELO, num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const hexc = (v, d) => new THREE.Color(typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const readPack = () => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' ? p : null; } catch (e) { return null; } };
  let PKG = readPack();
  const V15 = self.HM_V15, W = WORLD;
  const nightK = () => { try { return Math.max(0, Math.min(1, W.STARS.material.opacity / 0.6)); } catch (e) { return 1; } };

  /* ===================== V1 · luz y clima por zona ===================== */
  const NK = ['nieblaI', 'lluviaI', 'nieve', 'luci', 'polen', 'bloom'];
  let BASE = V15 ? Object.assign({}, V15.V) : {}, ZV = null, EFF = null, mine = false, accZ = 0;
  const cur = { luz: 1, fogK: 0 }, fogC = new THREE.Color(), fogBase = new THREE.Color(); let expBase = null, zFog = null, zHora = null;
  const rawZone = Z => { const L = (PKG && PKG.mundo && PKG.mundo.zonas) || []; return Z ? (L.find(z => z && Z.id && z.id === Z.id) || L.find(z => z && Math.abs((+z.x || 0) - Z.x) < 0.01 && Math.abs((+z.z || 0) - Z.z) < 0.01) || null) : null; };
  function zoneSet(Z) {
    const R = rawZone(Z), vz = R && R.vz && typeof R.vz === 'object' && R.vz.on !== false ? R.vz : null; ZV = vz;
    zHora = vz && typeof vz.hora === 'number' && vz.hora >= 0 ? vz.hora : null;
    zFog = vz && typeof vz.nieblaC === 'string' && /^#[0-9a-f]{6}$/i.test(vz.nieblaC) ? new THREE.Color(vz.nieblaC) : zFog;
    cur.fogTarget = vz && vz.nieblaC ? 1 : 0; cur.tr = vz && typeof vz.tr === 'number' ? Math.max(0.3, Math.min(8, vz.tr)) : 2.5;
    accZ = 1;   // aplicar enseguida
  }
  const want = k => ZV && typeof ZV[k] === 'number' ? ZV[k] : num(BASE[k], 0, 0, 2);
  for (const k of NK) cur[k] = num(BASE[k], 0, 0, 2);
  function eff() {
    const E = Object.assign({}, BASE); for (const k of NK) E[k] = Math.round(cur[k] * 1000) / 1000;
    if (zHora !== null) { E.hora = zHora; E.ciclo = 0; } return E;
  }
  let applying = false;
  function push() {
    if (!V15) return; const E = eff(), s = JSON.stringify(E); if (EFF && s === JSON.stringify(EFF)) return; EFF = E;
    applying = true; try { a0(E, 'live'); } finally { applying = false; }
  }
  // lo que otros piden (Historia, ciclo del mundo vivo) es «lo de afuera»; la zona se pone encima
  const a0 = V15 ? V15.apply : null;
  if (V15) V15.apply = function (V, why) {
    if (applying) return a0(V, why); V = V && typeof V === 'object' ? Object.assign({}, V) : {};
    if (EFF) for (const k of NK.concat(['hora', 'ciclo'])) if (V[k] === EFF[k] && BASE[k] !== EFF[k]) { if (BASE[k] === undefined) delete V[k]; else V[k] = BASE[k]; }   // no guardar lo de la zona como si fuera de afuera
    BASE = V; EFF = null; push();
  };
  // luz de la zona y color de su niebla, encima del Ambiente
  if (self.HM_AMB) { const am0 = HM_AMB.apply; HM_AMB.apply = function (A) { const r = am0.apply(this, arguments); expBase = renderer.toneMappingExposure; fogBase.copy(scene.fog.color); lightFix(true); return r; }; }
  let lastL = -1, lastF = -1;
  function lightFix(force) {
    if (expBase === null) { expBase = renderer.toneMappingExposure; fogBase.copy(scene.fog.color); }
    if (force || Math.abs(cur.luz - lastL) > 1e-4) { renderer.toneMappingExposure = expBase * cur.luz; lastL = cur.luz; }
    if (zFog && (force || Math.abs(cur.fogK - lastF) > 1e-4)) { scene.fog.color.copy(fogBase).lerp(zFog, cur.fogK * 0.85); lastF = cur.fogK; }
  }
  addEventListener('hm-zona', e => { try { zoneSet(e.detail); } catch (er) {} });
  function zoneTick(dt) {
    const k = 1 - Math.exp(-dt * 3 / (cur.tr || 2.5)); let moved = false;
    for (const q of NK) { const t = want(q); if (Math.abs(cur[q] - t) > 0.002) { cur[q] += (t - cur[q]) * k; moved = true; } else if (cur[q] !== t) { cur[q] = t; moved = true; } }
    const tl = ZV && typeof ZV.luz === 'number' ? ZV.luz : 1, tf = cur.fogTarget || 0;
    if (Math.abs(cur.luz - tl) > 1e-4) cur.luz += (tl - cur.luz) * k; else cur.luz = tl;
    if (Math.abs(cur.fogK - tf) > 1e-4) cur.fogK += (tf - cur.fogK) * k; else cur.fogK = tf;
    lightFix(false);
    accZ += dt; if ((moved || accZ >= 1) && accZ > 0.25) { accZ = 0; push(); }
  }

  /* ===================== V2 · cielo ===================== */
  const SPR = sky.children.filter(o => o.isSprite), MG = SPR.find(o => Math.abs(o.scale.x - 70) < 1), MC = SPR.find(o => Math.abs(o.scale.x - 16) < 1);
  const MR = MG ? MG.position.length() : 409;
  const mcv = document.createElement('canvas'); mcv.width = mcv.height = 128; const mtx = new THREE.CanvasTexture(mcv); mtx.encoding = THREE.sRGBEncoding;
  let SKY = CI.merge(null), skySig = '';
  // auroras: cortinas de luz que ondulan (todo en la tarjeta gráfica)
  const AV = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const AF = `uniform float uT, uK, uV; uniform vec3 uC1, uC2; varying vec2 vU;
    void main(){ float x = vU.x, y = vU.y; float w = sin(x * 31.0 + uT * 0.6 * uV + sin(x * 9.0 - uT * 0.4 * uV) * 2.2) * 0.5 + 0.5; w = pow(w, 2.2);
      float r = sin(x * 140.0 + uT * 1.3 * uV + sin(x * 23.0) * 3.0) * 0.5 + 0.5; float edge = smoothstep(0.0, 0.08, x) * smoothstep(1.0, 0.92, x);
      float v = smoothstep(0.0, 0.18, y) * pow(1.0 - y, 1.6) * (0.35 + 0.65 * w) * (0.7 + 0.3 * r) * edge; vec3 c = mix(uC1, uC2, smoothstep(0.15, 0.9, y));
      gl_FragColor = vec4(c * v * uK, 1.0); }`;
  const AU = new THREE.Group(); AU.visible = false; sky.add(AU);
  const auM = new THREE.ShaderMaterial({ vertexShader: AV, fragmentShader: AF, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uV: { value: 1 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() } } });
  for (const [th, len, y, h, r] of [[-0.55, 1.5, 120, 120, 395], [0.55, 1.1, 150, 90, 410], [-0.1, 0.9, 175, 70, 420]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 72, 1, true, th, len), auM); m.position.y = y + h / 2; m.renderOrder = -1; m.frustumCulled = false; AU.add(m);
  }
  // estrellas fugaces
  const scv = document.createElement('canvas'); scv.width = 128; scv.height = 8; { const g = scv.getContext('2d'), l = g.createLinearGradient(0, 0, 128, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.85, 'rgba(230,240,255,.9)'); l.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = l; g.fillRect(0, 2, 128, 4); }
  const stTex = new THREE.CanvasTexture(scv), SH = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: stTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0 })); m.visible = false; m.renderOrder = -1; m.frustumCulled = false; sky.add(m); SH.push({ m, t: 1, d: 1, p: new THREE.Vector3(), v: new THREE.Vector3() }); }
  let shT = 4;
  const _q = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function shoot() {
    const S = SH.find(s => s.t >= s.d); if (!S) return; const a = Math.random() * 6.283, e = 0.45 + Math.random() * 0.4, R = 380;
    S.p.set(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R);
    _q.copy(S.p).normalize(); S.v.crossVectors(_q, _up).normalize().multiplyScalar((Math.random() < 0.5 ? -1 : 1) * (150 + Math.random() * 120)); S.v.y -= 60 + Math.random() * 60;
    S.t = 0; S.d = 0.6 + Math.random() * 0.6; S.m.visible = true;
  }
  function shTick(dt) {
    for (const S of SH) { if (S.t >= S.d) { S.m.visible = false; continue; } S.t += dt; const k = S.t / S.d;
      const pos = _q.copy(S.p).addScaledVector(S.v, S.t); S.m.position.copy(pos); S.m.lookAt(sky.position);   /* sky va con la cámara */
      const L = 40 + 30 * Math.sin(Math.PI * k); S.m.scale.set(L, 1.6, 1); const sv = S.v.clone().projectOnPlane(_q.copy(pos).normalize());
      // girar el plano en su sitio para que apunte hacia donde va
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(S.m.quaternion), upv = new THREE.Vector3(0, 1, 0).applyQuaternion(S.m.quaternion); S.m.rotateZ(Math.atan2(sv.dot(upv), sv.dot(right)));
      S.m.material.opacity = Math.sin(Math.PI * Math.min(1, k)) * 0.95 * nightK(); }
  }
  function skyApply(C) {
    SKY = CI.merge(C); const sig = JSON.stringify(SKY); if (sig === skySig) return; skySig = sig; const L = SKY.luna;
    if (MG && MC) {
      const a = num(L.dir, 225, 0, 360) * Math.PI / 180, e = num(L.alt, 40, 5, 85) * Math.PI / 180, P = [Math.cos(a) * Math.cos(e) * MR, Math.sin(e) * MR, Math.sin(a) * Math.cos(e) * MR];
      const def = !C || !C.luna; if (!def) { MG.position.set(...P); MC.position.set(...P); }
      else { MG.position.set(180, 260, -260); MC.position.set(180, 260, -260); }
      const t = num(L.tam, 1, 0.3, 3); MG.scale.setScalar(70 * t * (0.6 + 0.4 * num(L.br, 1, 0, 2))); MC.scale.setScalar(16 * t * (def ? 1 : 1.25));
      MG.material.color.copy(hexc(L.c, '#e6ecff')); MG.material.opacity = Math.min(1, num(L.br, 1, 0, 2)); MG.visible = num(L.br, 1, 0, 2) > 0.01;
      if (def) { MC.material.map = null; MC.material.color.setHex(0xf4f6ff); }
      else { CI.luna(mcv.getContext('2d'), 128, num(L.fase, 0.5, 0, 1), '#ffffff'); mtx.needsUpdate = true; MC.material.map = mtx; MC.material.color.copy(hexc(L.c, '#e6ecff')).lerp(new THREE.Color(0xffffff), 0.5); }
      MC.material.transparent = true; MC.material.needsUpdate = true;
    }
    const A = SKY.aurora; auM.uniforms.uC1.value.copy(hexc(A.c1, '#5dffb0')); auM.uniforms.uC2.value.copy(hexc(A.c2, '#9a6bff')); auM.uniforms.uV.value = num(A.vel, 1, 0, 4);
    AU.rotation.y = -num(A.dir, 0, 0, 360) * Math.PI / 180; AU.scale.y = num(A.alto, 1, 0.5, 1.8);
    const N = SKY.nubes; try { const c = hexc(N.c, '#ffffff'); for (const s of W.CLOUDS.list) s.material.color.copy(c); } catch (e) {}
  }
  function skyTick(dt, now) {
    const n = nightK(), ak = num(SKY.aurora.k, 0, 0, 1.5) * n; AU.visible = ak > 0.01; auM.uniforms.uK.value = ak * 0.9; auM.uniforms.uT.value = now;
    const fk = num(SKY.fugaces.k, 0, 0, 1); if (fk > 0 && n > 0.3) { shT -= dt * fk; if (shT <= 0) { shoot(); shT = 2 + Math.random() * 10; } } shTick(dt);
    const N = SKY.nubes, nv = num(N.vel, 1, 0, 6), nk = num(N.k, 1, 0, 1.6);
    if (nv !== 1) W.CLOUDS.G.rotation.y = now * 0.0025 * nv;
    if (nk !== 1) for (const s of W.CLOUDS.list) s.material.opacity = Math.min(1, (s.userData.op || 0.6) * nk);
  }

  /* ===================== V3 · partículas ===================== */
  const PV = `uniform float uT, uSpd, uSway, uSize, uPR, uF, uH, uRot, uCirc; uniform vec3 uCen; uniform vec2 uArea, uWind; attribute vec4 seed; varying float vA, vR, vL;
    void main(){ vec2 q; if (uCirc > 0.5) { float a = seed.z * 6.2832, r = sqrt(seed.x); q = vec2(cos(a), sin(a)) * r * uArea.x; } else q = (seed.xz - 0.5) * uArea;
      float life = fract(uT * uSpd / max(0.5, uH) * (0.75 + seed.w * 0.5) + seed.w * 7.13); vec3 p = vec3(uCen.x + q.x, uCen.y, uCen.z + q.y);
      if (uF > 0.5) p.y += life * uH; else if (uF < -0.5) p.y += uH * (1.0 - life); else { p.y += 0.2 + seed.y * uH + sin(uT * 0.5 * uSpd + seed.w * 9.0) * 0.35; life = 0.5; }
      float tt = uT * (0.6 + seed.y);
      p.x += sin(tt * 0.9 + seed.w * 6.28) * uSway + uWind.x * (uF == 0.0 ? sin(uT * 0.2 + seed.w * 3.0) : life) * uH;
      p.z += cos(tt * 0.7 + seed.w * 4.0) * uSway + uWind.y * (uF == 0.0 ? cos(uT * 0.2 + seed.w * 3.0) : life) * uH;
      vL = uF == 0.0 ? 1.0 : smoothstep(0.0, 0.08, life) * smoothstep(1.0, 0.82, life);
      vA = 0.55 + 0.45 * sin(uT * (1.5 + seed.w * 2.5) + seed.w * 30.0); vR = seed.w * 6.2832 + uT * uRot * (0.5 + seed.y);
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize * uPR * (320.0 / max(0.5, -mv.z)) * (0.7 + seed.y * 0.6); }`;
  const PFR = `uniform vec3 uCol; uniform float uOp, uBlink, uShape; varying float vA, vR, vL;
    void main(){ vec2 d = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); vec2 e = vec2(c * d.x - s * d.y, s * d.x + c * d.y); float a;
      if (uShape < 0.5) { a = smoothstep(0.25, 0.0, dot(d, d)); }
      else if (uShape < 1.5) { float r = length(d); a = smoothstep(0.5, 0.0, r) * 0.5 + smoothstep(0.12, 0.0, r) + max(0.0, 1.0 - abs(e.x) * 14.0) * smoothstep(0.5, 0.0, abs(e.y)) * 0.6; }
      else if (uShape < 2.5) { vec2 k = e * vec2(2.4, 1.3); a = smoothstep(0.26, 0.18, dot(k, k)); }
      else if (uShape < 3.5) { float r = length(d); a = smoothstep(0.5, 0.42, r) * smoothstep(0.3, 0.42, r) + smoothstep(0.12, 0.0, length(d - vec2(-0.15, -0.15))) * 0.8; }
      else if (uShape < 4.5) { vec2 k = e * vec2(2.6, 1.15); float l = dot(k, k); a = smoothstep(0.26, 0.2, l + abs(e.y) * 0.25) ; }
      else { float r = length(d), ang = atan(e.y, e.x); float st = 0.22 + 0.16 * cos(ang * 5.0); a = smoothstep(st, st - 0.08, r) + smoothstep(0.1, 0.0, r); }
      a *= uOp * mix(1.0, vA, uBlink) * vL; if (a < 0.01) discard; gl_FragColor = vec4(uCol, min(1.0, a)); }`;
  let EM = [], emSig = '';
  const lite = typeof isTouch !== 'undefined' && isTouch;
  const gY = (x, z) => { try { return self.HM_TER && HM_TER.on ? HM_TER.TER(x, z) : 0; } catch (e) { return 0; } };
  function build(L) {
    for (const E of EM) { scene.remove(E.P); E.P.geometry.dispose(); E.P.material.dispose(); } EM = [];
    const ZL = (PKG && PKG.mundo && PKG.mundo.zonas) || [];
    for (const e of (Array.isArray(L) ? L : []).slice(0, 30)) {
      if (!e || e.on === false) continue; const T = CI.TIPOS[e.k] || CI.TIPOS.chispas;
      let x = num(e.x, 0, -90, 90), z = num(e.z, 0, -90, 90), area = [num(e.r, 2, 0.2, 40), 0], circ = 1, y0 = num(e.y, 0, -2, 30);
      const Z = e.zona ? ZL.find(q => q && q.id === e.zona) : null;
      if (Z) { x = num(Z.x, 0, -80, 80); z = num(Z.z, 0, -80, 80); const w = num(Z.w, 12, 2, 80); if (Z.f === 'circ') area = [w / 2, 0]; else { area = [w, num(Z.d, 12, 2, 80)]; circ = 0; } y0 += num(Z.y, 0, 0, 8); }
      else y0 += gY(x, z);
      const cant = Math.round(num(e.cant, T.cant, 5, 500) * (lite ? 0.7 : 1)), H = num(e.alto, T.alto, 0.5, 20), sp = num(e.vel, 1, 0.1, 4) * T.vel, wd = num(e.vdir, 0, 0, 360) * Math.PI / 180, wk = num(e.viento, 0, 0, 1) * 0.6;
      const g = new THREE.BufferGeometry(), s = new Float32Array(cant * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
      g.setAttribute('seed', new THREE.BufferAttribute(s, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cant * 3), 3));
      const m = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PFR, transparent: true, depthWrite: false, blending: T.add ? THREE.AdditiveBlending : THREE.NormalBlending,
        uniforms: { uT: { value: 0 }, uSpd: { value: sp }, uSway: { value: T.sway * num(e.mueve, 1, 0, 3) }, uSize: { value: num(e.tam, 1, 0.3, 4) * T.tam }, uPR: { value: 1 }, uF: { value: T.f }, uH: { value: H }, uRot: { value: T.gira },
          uCirc: { value: circ }, uCen: { value: new THREE.Vector3(x, y0, z) }, uArea: { value: new THREE.Vector2(area[0], area[1]) }, uWind: { value: new THREE.Vector2(Math.cos(wd) * wk, Math.sin(wd) * wk) },
          uCol: { value: hexc(e.c, T.c) }, uOp: { value: num(e.op, 0.9, 0.1, 1) }, uBlink: { value: T.blink }, uShape: { value: T.forma } } });
      const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = 5; P.visible = false; scene.add(P);
      EM.push({ P, x, z, rad: Math.max(area[0], area[1]) + H, e });
    }
  }
  function partTick(now) {
    const pr = renderer.getPixelRatio(), cx = camera.position.x, cz = camera.position.z;
    for (const E of EM) { const d = Math.hypot(E.x - cx, E.z - cz) - E.rad; E.P.visible = d < 75; if (!E.P.visible) continue; const u = E.P.material.uniforms; u.uT.value = now; u.uPR.value = pr; }
  }
  function partApply(p) { const L = (p && p.particulas) || [], sig = JSON.stringify([L, p && p.mundo && p.mundo.zonas]); if (sig === emSig) return; emSig = sig; build(L); }

  /* ===================== cada cuadro y en vivo ===================== */
  function tick(dt, now) { try { zoneTick(dt); } catch (e) {} try { skyTick(dt, now); } catch (e) {} try { partTick(now); } catch (e) {} }
  const prevX = self.HM_EXTRA3; self.HM_EXTRA3 = (p, why) => {
    if (prevX) prevX(p, why); if (why === 'fase') return; PKG = p || null;
    try { BASE = Object.assign({}, (p && p.visual) || {}); EFF = null; zoneSet((() => { try { return HM_ZONAS.cur || null; } catch (e) { return null; } })()); } catch (e) {}
    try { skyApply(p && p.cielo); } catch (e) { console.warn('[cielo]', e); }
    try { partApply(p); } catch (e) { console.warn('[partículas]', e); }
  };
  try { skyApply(PKG && PKG.cielo); } catch (e) { console.warn('[cielo]', e); }
  try { partApply(PKG); } catch (e) { console.warn('[partículas]', e); }
  function snap(yaw, pitch) {   // para las pruebas: una foto del cielo mirando hacia (yaw, pitch)
    const c = camera.clone(); c.position.copy(camera.position); c.rotation.set(0, 0, 0); c.rotation.order = 'YXZ'; c.rotation.y = yaw; c.rotation.x = pitch; c.updateMatrixWorld(true);
    renderer.render(scene, c); return renderer.domElement.toDataURL('image/jpeg', 0.8);
  }
  return { tick, snap, cur, eff, zoneSet, skyApply, partApply, shoot, get EM() { return EM; }, get SKY() { return SKY; }, get BASE() { return BASE; }, AU, SH, MG, MC };
})();
self.HM_HC12 = HC12;
const prevF12 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF12) prevF12(dt, now); try { HC12.tick(dt, now); } catch (e) {} };
} catch (e) { console.error('HumanCreator visual HC12', e); }
