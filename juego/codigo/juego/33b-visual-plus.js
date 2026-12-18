try {   // StudioHuman 15: hora del día, clima, sol, brillo de la luz, líneas de velocidad, mirada por zona y comparar
/* ---------- v15 · Visual (tanda 6) ----------
   Todo se lee del paquete (pestaña Visual del Studio) y se puede cambiar en vivo. Si no tocas nada, el juego queda igual.
   · Hora del día: amanecer, día, atardecer o la noche de siempre; fija o con ciclo (minutos por día), con transición suave.
   · Clima con intensidad: nieve, lluvia, niebla, luciérnagas y polen (las partículas se mueven en la tarjeta gráfica: casi no cuestan).
   · Sol: dirección, altura y dureza de la sombra.  · Brillo de la luz (bloom): las luces fuertes se encienden alrededor.
   · Líneas de velocidad al correr.  · Mirada por zona (Studio → Zonas).  · Comparar: botón «Original / Mi estilo». */
const HMV15 = (() => {
  const num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  let V = {}, CMP = false;                                               // CMP: mostrando el original para comparar
  /* ===== hora del día ===== */
  const C = (h) => new THREE.Color(h);
  const W = WORLD, AMB = self.HM_AMB, SU = sky.material.uniforms;
  const T = { h: null, show: null, from: null, t0: 0, dur: 2.5 };          // la hora que se ve (con transición)
  function baseOf() {                                                     // la noche con tus ajustes de Ambiente
    const A = (AMB && AMB.last) || {}, O = AMB ? AMB.OW : null, hx = (v, d) => typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? '#' + v.replace('#', '') : typeof v === 'number' ? '#' + v.toString(16).padStart(6, '0') : '#' + d.toString(16).padStart(6, '0');
    if (!O) return null;
    return [0, hx(A.cielo1, O.top), hx(A.cielo2, O.mid), hx(A.cielo3, O.bot), hx(A.niebla, O.fog), hx(A.luna, O.sunC), num(A.lunaI, 1, 0.2, 2.5), num(A.ambiente, 1, 0.3, 2), num(A.brillo, 1, 0.6, 1.6), num(A.estrellas, 1, 0, 1.5)];
  }
  const lightFor = h => { const B = baseOf(); return !B || h === null ? null : HM_HORA.mix(B, h); };
  function ambFrom(L, h) {                                                // valores de Ambiente para esa luz (los aplica el mismo código del mundo)
    const A = Object.assign({}, (AMB && AMB.last) || {});
    if (!L) return A;
    Object.assign(A, { cielo1: L[1], cielo2: L[2], cielo3: L[3], niebla: L[4], luna: L[5], lunaI: L[6], ambiente: L[7], brillo: L[8], estrellas: L[9] });
    return A;
  }
  let lastSig = '', fog0 = null;
  function applyLight(h) {
    if (!AMB) return;
    const L = h === null ? null : lightFor(h), A = ambFrom(L, h), sig = JSON.stringify(A) + '|' + fogK();
    if (sig === lastSig) return; lastSig = sig;
    AMB.apply(A); fog0 = { near: scene.fog.near, far: scene.fog.far };
    post();
  }
  /* ===== niebla del clima y sol ===== */
  const fogK = () => CMP ? 0 : num(V.nieblaI, 0, 0, 1);
  function post() {
    if (fog0) { const k = fogK(); scene.fog.near = fog0.near * (1 - 0.85 * k); scene.fog.far = fog0.far * (1 - 0.72 * k); }
    const dir = num(V.solDir, null, 0, 360), alt = num(V.solAlt, null, 8, 88);
    if (!CMP && (dir !== null || alt !== null)) { const a = (dir === null ? 31 : dir) * Math.PI / 180, e = (alt === null ? 57 : alt) * Math.PI / 180, R = 65; self.HM_SUNOFF = [Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R]; }
    else self.HM_SUNOFF = null;
    const du = CMP ? null : num(V.solDur, null, 0, 1); sun.shadow.radius = du === null ? 1 : 1 + (1 - du) * 7;
  }
  /* ===== clima: partículas que se mueven en la tarjeta gráfica ===== */
  const PV = `uniform float uT, uFall, uSway, uSize, uPR, uLow; uniform vec3 uC, uBox; attribute vec4 seed; varying float vA;
    void main(){ vec3 p = seed.xyz * uBox; p.y -= uT * uFall * (0.7 + seed.w * 0.6); p.x += sin(uT * 0.7 + seed.w * 6.283) * uSway; p.z += cos(uT * 0.53 + seed.w * 4.0) * uSway;
      vec3 w = uC + mod(p - uC + uBox * 0.5, uBox) - uBox * 0.5; if (uLow > 0.0) w.y = 0.25 + mod(seed.y * uLow + sin(uT * 0.4 + seed.w * 9.0) * 0.6, uLow);
      vA = 0.55 + 0.45 * sin(uT * (1.5 + seed.w * 2.5) + seed.w * 30.0);
      vec4 mv = modelViewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize * uPR * (320.0 / max(0.5, -mv.z)); }`;
  const PF = `uniform vec3 uCol; uniform float uOp, uBlink; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; float a = smoothstep(0.25, 0.0, r) * uOp * mix(1.0, vA, uBlink); gl_FragColor = vec4(uCol, a); }`;
  function pts(n, o) {
    const g = new THREE.BufferGeometry(), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
    g.setAttribute('seed', new THREE.BufferAttribute(s, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uT: { value: 0 }, uFall: { value: o.fall }, uSway: { value: o.sway }, uSize: { value: o.size }, uPR: { value: 1 }, uLow: { value: o.low || 0 }, uC: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...o.box) }, uCol: { value: C(o.col) }, uOp: { value: o.op }, uBlink: { value: o.blink || 0 } } });
    const P = new THREE.Points(g, m); P.frustumCulled = false; P.visible = false; P.renderOrder = 5; P.userData.n = n; scene.add(P); return P;
  }
  const lite = typeof isTouch !== 'undefined' && isTouch;
  const FX = {
    nieve: pts(lite ? 900 : 1600, { fall: 1.3, sway: 0.5, size: 0.075, box: [44, 26, 44], col: 0xf4f8ff, op: 0.9 }),
    luci: pts(lite ? 120 : 200, { fall: 0, sway: 0.9, size: 0.11, box: [46, 3, 46], low: 2.6, col: 0xd8ff8a, op: 1, add: true, blink: 1 }),
    polen: pts(lite ? 350 : 600, { fall: -0.08, sway: 0.7, size: 0.035, box: [34, 14, 34], col: 0xffe6a8, op: 0.75, add: true, blink: 0.4 }) };
  function fxStep(dt, now) {
    const pr = renderer.getPixelRatio();
    for (const k in FX) {
      const P = FX[k], kk = CMP ? 0 : num(V[k], 0, 0, 1); P.visible = kk > 0.01; if (!P.visible) continue;
      P.geometry.setDrawRange(0, Math.round(P.userData.n * kk)); const u = P.material.uniforms; u.uT.value = now; u.uC.value.copy(camera.position); u.uPR.value = pr;
    }
    const r = CMP ? 0 : num(V.lluviaI, 0, 0, 1); if (r > 0 || BL.rain) { try { WORLD_FX.extRain = r; } catch (e) {} BL.rain = r > 0; }   // lluvia pedida desde Visual
  }
  /* ===== brillo de la luz (bloom): las luces fuertes se encienden ===== */
  // El mundo se dibuja igual que siempre; después se copia la imagen, se toman solo las partes más claras, se difuminan
  // a un cuarto del tamaño (barato) y se suman encima. Así los colores de base no cambian nada.
  const BL = { k: 0, th: 0.72, ft: null, a: null, b: null, w: 0, h: 0 };
  const QV = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const qm = (f, u, add) => new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, transparent: !!add, blending: add ? THREE.AdditiveBlending : THREE.NoBlending });
  const MB = qm('uniform sampler2D tS; uniform float uTh; varying vec2 vU; void main(){ vec3 c = texture2D(tS, vU).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114)); gl_FragColor = vec4(c * smoothstep(uTh, min(1.0, uTh + 0.2), l), 1.0); }', { tS: { value: null }, uTh: { value: 0.7 } });
  const MBl = qm('uniform sampler2D tS; uniform vec2 uD; varying vec2 vU; void main(){ vec3 c = texture2D(tS, vU).rgb * 0.227; c += (texture2D(tS, vU + uD * 1.385).rgb + texture2D(tS, vU - uD * 1.385).rgb) * 0.316; c += (texture2D(tS, vU + uD * 3.231).rgb + texture2D(tS, vU - uD * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }', { tS: { value: null }, uD: { value: new THREE.Vector2() } });
  const MC = qm('uniform sampler2D tB; uniform float uK; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(tB, vU).rgb * uK, 1.0); }', { tB: { value: null }, uK: { value: 0.6 } }, true);
  const QS = new THREE.Scene(), QC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), QM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), MB); QM.frustumCulled = false; QS.add(QM);
  const R0 = renderer.render.bind(renderer), dsz = new THREE.Vector2(), v0 = new THREE.Vector2();
  function targets() {
    renderer.getDrawingBufferSize(dsz); const w = Math.max(4, dsz.x | 0), h = Math.max(4, dsz.y | 0); if (BL.ft && BL.w === w && BL.h === h) return;
    for (const t of [BL.ft, BL.a, BL.b]) if (t) t.dispose();
    BL.ft = new THREE.FramebufferTexture(w, h, THREE.RGBAFormat); BL.a = new THREE.WebGLRenderTarget(w >> 2, h >> 2); BL.b = new THREE.WebGLRenderTarget(w >> 2, h >> 2); BL.w = w; BL.h = h;
  }
  const pass = (m, to) => { QM.material = m; renderer.setRenderTarget(to); R0(QS, QC); };
  renderer.render = function (s, c) {
    R0(s, c);
    if (s !== scene || BL.k <= 0.01 || CMP || renderer.getRenderTarget()) return;
    try {
      targets(); renderer.copyFramebufferToTexture(v0, BL.ft);
      MB.uniforms.tS.value = BL.ft; MB.uniforms.uTh.value = BL.th; pass(MB, BL.a);
      for (let i = 0; i < 2; i++) { MBl.uniforms.tS.value = BL.a.texture; MBl.uniforms.uD.value.set(1.5 / BL.a.width, 0); pass(MBl, BL.b); MBl.uniforms.tS.value = BL.b.texture; MBl.uniforms.uD.value.set(0, 1.5 / BL.a.height); pass(MBl, BL.a); }
      const ac = renderer.autoClear; renderer.autoClear = false; MC.uniforms.tB.value = BL.a.texture; MC.uniforms.uK.value = BL.k; pass(MC, null); renderer.autoClear = ac;
    } catch (e) { BL.k = 0; renderer.setRenderTarget(null); console.warn('[bloom]', e); }
  };
  /* ===== líneas de velocidad ===== */
  const SL = document.createElement('canvas'); SL.setAttribute('aria-hidden', 'true'); SL.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;display:none';
  (canvas.parentNode || document.body).insertBefore(SL, canvas.nextSibling); const SX = SL.getContext('2d');
  const lastP = new THREE.Vector3(), LN = Array.from({ length: 46 }, () => ({ a: Math.random() * 6.283, r: 0.55 + Math.random() * 0.4, l: 0.08 + Math.random() * 0.16, w: 0.6 + Math.random() * 1.6 })); let spd = 0, slOn = false;
  function speedStep(dt) {
    const k = CMP ? 0 : num(V.lineas, 0, 0, 2); const v = dt > 0 ? camera.position.distanceTo(lastP) / dt : 0; lastP.copy(camera.position);
    spd += (Math.min(30, v) - spd) * Math.min(1, dt * 6); const a = k * Math.max(0, Math.min(1, (spd - 6.5) / 5));
    if (a < 0.02) { if (slOn) { slOn = false; SL.style.display = 'none'; } return; }
    if (!slOn) { slOn = true; SL.style.display = 'block'; }
    const W2 = SL.clientWidth, H2 = SL.clientHeight; if (SL.width !== W2 || SL.height !== H2) { SL.width = W2; SL.height = H2; }
    SX.clearRect(0, 0, W2, H2); const cx = W2 / 2, cy = H2 / 2, R = Math.hypot(cx, cy);
    SX.strokeStyle = 'rgba(255,255,255,' + Math.min(0.55, 0.32 * a).toFixed(3) + ')';
    for (const L of LN) { if (Math.random() < 0.25) { L.a = Math.random() * 6.283; L.r = 0.55 + Math.random() * 0.4; } const c = Math.cos(L.a), s = Math.sin(L.a); SX.lineWidth = L.w; SX.beginPath(); SX.moveTo(cx + c * R * L.r, cy + s * R * L.r); SX.lineTo(cx + c * R * (L.r + L.l * (0.6 + a)), cy + s * R * (L.r + L.l * (0.6 + a))); SX.stroke(); }
  }
  /* ===== mirada por zona (Studio → Zonas) ===== */
  const ZT = document.createElement('div'); ZT.setAttribute('aria-hidden', 'true'); ZT.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;mix-blend-mode:soft-light;opacity:0;transition:opacity 1.6s,background 1.6s';
  (canvas.parentNode || document.body).insertBefore(ZT, canvas.nextSibling);
  let ZV = null, baseFilter = '';
  canvas.style.transition = 'filter 1.6s';
  function filt() {
    const z = CMP ? null : ZV, f = [];
    if (z) { if (Math.abs(z.s - 1) > 0.01) f.push('saturate(' + z.s.toFixed(2) + ')'); if (Math.abs(z.k - 1) > 0.01) f.push('contrast(' + z.k.toFixed(2) + ')'); if (Math.abs(z.b - 1) > 0.01) f.push('brightness(' + z.b.toFixed(2) + ')'); }
    canvas.style.filter = (CMP ? '' : baseFilter) + (f.length ? ' ' + f.join(' ') : '');
    ZT.style.opacity = z && z.t && z.tf > 0.01 ? z.tf.toFixed(2) : '0'; if (z && z.t) ZT.style.background = z.t;
  }
  addEventListener('hm-zona', e => { ZV = e.detail && e.detail.v ? e.detail.v : null; filt(); });
  /* ===== comparar: «Original» / «Mi estilo» ===== */
  const BT = document.createElement('button'); BT.type = 'button'; BT.id = 'hmCmp';
  BT.style.cssText = 'position:fixed;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 86px);z-index:40;display:none;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(13,11,20,.66);color:#f1ebe2;font:700 13px system-ui,sans-serif;letter-spacing:.04em';
  document.body.appendChild(BT);
  function setCmp(on) {
    CMP = on; BT.textContent = on ? '◐ Viendo: original' : '◑ Viendo: mi estilo';
    if (self.HM_HMV) HM_HMV.apply(on ? null : V); baseFilter = canvas.style.filter;   // el estilo de la pestaña Visual: fuera o de vuelta
    lastSig = ''; applyLight(on ? null : T.show); post(); filt();
  }
  BT.addEventListener('click', e => { e.stopPropagation(); setCmp(!CMP); });
  /* ===== aplicar lo del paquete ===== */
  function apply(V0, why) {
    V = V0 && typeof V0 === 'object' ? V0 : {};
    if (CMP && self.HM_HMV) HM_HMV.apply(null); baseFilter = canvas.style.filter;   // lo que dejó el estilo de la pestaña Visual
    BL.k = num(V.bloom, 0, 0, 1.5); BL.th = num(V.bloomUmbral, 0.72, 0.3, 1);
    const h = num(V.hora, null, 0, 24), cyc = num(V.ciclo, 0, 0, 120);
    T.cyc = cyc;
    if (why !== 'live' || T.show === undefined) { T.show = h; T.tr = null; }
    else if (h !== T.target) T.tr = { a: T.show === null ? 22 : T.show, b: h === null ? 22 : h, t0: performance.now() / 1000 };   // la noche de siempre = las 22:00
    T.target = h;
    BT.style.display = V.cmp ? 'block' : 'none'; if (!V.cmp && CMP) setCmp(false); else BT.textContent = CMP ? '◐ Viendo: original' : '◑ Viendo: mi estilo';
    lastSig = ''; applyLight(CMP ? null : T.show); post(); filt();
  }
  let acc = 0;
  function tick(dt, now) {
    fxStep(dt, now); speedStep(dt);
    if (CMP) return;
    acc += dt; if (acc < 0.2) return; const st = acc; acc = 0;
    if (T.tr) {                                                           // transición a la hora nueva (por el camino corto)
      const k = Math.min(1, (performance.now() / 1000 - T.tr.t0) / T.dur), e = k * k * (3 - 2 * k); let d = T.tr.b - T.tr.a; if (d > 12) d -= 24; if (d < -12) d += 24;
      T.show = k >= 1 ? T.target : ((T.tr.a + d * e) + 24) % 24; if (k >= 1) T.tr = null; applyLight(T.show);
    } else if (T.cyc > 0 && T.show !== null) { T.show = (T.show + st * 24 / (T.cyc * 60)) % 24; applyLight(T.show); }
  }
  const prev3 = self.HM_EXTRA3; self.HM_EXTRA3 = (p, why) => { if (prev3) prev3(p, why); try { apply(p && p.visual, why); } catch (e) { console.warn('[visual 15]', e); } };
  const prevF = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF) prevF(dt, now); try { tick(dt, now); } catch (e) {} };
  try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); apply(localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' ? p.visual : null, 'boot'); } catch (e) { apply(null, 'boot'); }
  /* ===== dentro de HumanCreator («Juego en vivo»): sin intro y con «Llevarme aquí» ===== */
  if (/[?&]embed=1/.test(location.search)) {
    document.documentElement.classList.add('hm-embed');
    const go = () => { const b = document.getElementById('stSkip') || document.getElementById('stStart'); if (b && !document.getElementById('stIntro').hidden) b.click(); };
    setTimeout(go, 400); setTimeout(go, 1500);
  }
  try { const ch = new BroadcastChannel('hm-studio'); ch.addEventListener('message', e => { const d = e.data || {}; if (d.type !== 'tp' || !isFinite(d.x) || !isFinite(d.z)) return;
    const x = Math.max(-80, Math.min(80, d.x)), z = Math.max(-80, Math.min(80, d.z)); let y = 0;
    for (const b of boxes) if (b.id && !b.inv && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y < 30) y = Math.max(y, b.max.y);
    pl.pos.set(x, y + 0.1, z); pl.vel.set(0, 0, 0); try { flash('Llegaste aquí', '#ffd27a'); } catch (_) {} }); } catch (e) {}
  self.HM_V15 = { apply, setCmp, lightFor, FX, BL, T, get V() { return V; } };
  return self.HM_V15;
})();
} catch (e) { console.error('StudioHuman visual 15', e); }
