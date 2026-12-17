try {   // Escenario 1 · ronda 2: la copa, construir, juegos, foto y poderes (28 nov 2026)
/* 68 mirador arriba del tronco (trepa el tronco anclándote; arriba la copa se vuelve transparente y la cámara se abre) · 69 casita en el árbol
   (✋ en el mirador, 2 palitos por etapa: piso → paredes → techo) · 70 hamaca entre el árbol y un poste · 71 refugio junto al tronco caído
   (4 palitos) · 72 sentarse en la copa a mirar el horizonte (cámara tranquila) · 73 recorrido con cronómetro: cuerda → barra → copa → fogata
   · 74 desafíos · 75 cometa · 76 tocar el tocón: con ritmo parejo los animales se acercan · 77 dibujar en la tierra (con un palito)
   · 78 modo foto (sin botones, filtros, guardar) · 79–82 poderes: viento (empuja hojas y objetos), tierra (hace crecer plantas y flores),
   fuego (enciende la fogata, seca el suelo), agua (lluvia chica que riega y apaga).
   Botón ⭐ (bajo 🌦): cuaderno, desafíos, recorrido, poder elegido, cometa y foto. Botón ✨ (abajo a la izquierda) usa el poder.
   Modo liviano automático si el teléfono va lento (self.HM_LITE: menos pasto, lluvia y flores). Se guarda en hm-esc3. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const say = (t, c) => { try { flash(t, c || '#b8e39a'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const E = () => self.HM_ESC, CL = () => self.HM_CLIMA || { night: 0, hour: 12, wet: 0, rainK: 0 }, VA = () => self.HM_VIDA_ARBOL, V2 = () => self.HM_VIDA2;
  const here = () => { const e = E(); return !!(e && e.S.built && inLab() && e.inside()); };
  const paused = () => !!(self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on);
  const SV = Object.assign({ casita: 0, refugio: null, dibujos: [], best: 0, retos: {}, cnt: {}, poder: 'viento' }, (() => { try { return JSON.parse(localStorage.getItem('hm-esc3') || '{}'); } catch (e) { return {}; } })());
  let saveT = 0; const save = () => { saveT = 1; };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const glow = (col, s) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); m.scale.setScalar(s); return m; };
  const wood = new T.MeshLambertMaterial({ color: 0x8a6440 }), wood2 = new T.MeshLambertMaterial({ color: 0x6b4a33 }), leafM = new T.MeshLambertMaterial({ color: 0x5d8f45, flatShading: true });
  let nid = 0; const col = (x, y, z, w, h, d, o) => { const e = E(), b = { min: V(e.EX + x - w / 2, e.LY + y, e.EZ + z - d / 2), max: V(e.EX + x + w / 2, e.LY + y + h, e.EZ + z + d / 2), id: 98000 + (nid++), lab: 1, esc: 1, inv: true }; if (o) Object.assign(b, o); boxes.push(b); return b; };
  const box = (w, h, d, m, x, y, z, parent) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; (parent || scene).add(o); return o; };

  /* =============== 74 · desafíos =============== */
  const RETOS = [['frutos', '🍎 Junta 10 frutos', 10], ['piramide', '📦 Derriba la pirámide en 3 tiros', 1], ['copa', '🌳 Sube a la copa en menos de 20 s', 1], ['saltos', '🪨 Una piedra con 5 saltos', 1], ['luciernaga', '✨ Atrapa 3 luciérnagas', 3], ['zorro', '🦊 Quédate cerca del zorro sin asustarlo', 1], ['pez', '🎣 Pesca un pez', 1], ['recorrido', '⏱ Recorrido en menos de 60 s', 1]];
  self.HM_RETO = (k, n) => {
    if (k === 'fruto') k = 'frutos'; if (k === 'saltos') { if ((n || 0) < 5) return; n = 1; }
    const R = RETOS.find(r => r[0] === k); if (!R || SV.retos[k]) return; SV.cnt[k] = (SV.cnt[k] || 0) + (n && k !== 'saltos' ? 1 : 1); save();
    if (SV.cnt[k] >= R[2]) { SV.retos[k] = Date.now(); save(); say('🏆 Desafío cumplido: ' + R[1].slice(2), '#ffd54a'); try { const c = SFX.ctx; if (c) { const t = c.currentTime; [523, 659, 784, 1047].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.08); g.gain.exponentialRampToValueAtTime(0.06, t + i * 0.08 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.5); o.connect(g); g.connect(SFX.out || c.destination); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.6); }); } } catch (e) {} }
  };

  /* =============== montar =============== */
  const X = { built: false }; let MIR = null, HAM = null, STUMP = null, START = null, RINGS = [], KITE = null;
  function build() {
    const e = E(); if (!e || !e.S.built || X.built || !VA()) return; X.built = true; const cx = e.EX, cz = e.EZ, LY = e.LY;
    // 68 · mirador arriba del tronco
    MIR = { g: new T.Group(), y: 10.12 }; MIR.g.position.set(cx, LY + 10, cz); scene.add(MIR.g);
    box(2.3, 0.12, 2.3, wood, 0, 0.06, 0, MIR.g); for (const [x, z] of [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]]) box(0.08, 0.7, 0.08, wood2, x, 0.45, z, MIR.g);
    MIR.b = col(0, 10, 0, 2.3, 0.12, 2.3); MIR.stage = []; casitaDraw();
    // 70 · hamaca entre el árbol y un poste
    { const A = V(cx - 0.75, LY + 1.45, cz + 0.45), Bp = V(cx - 3.8, LY + 1.45, cz + 2.3); box(0.22, 2.1, 0.22, wood2, Bp.x - cx, 1.05, Bp.z - cz, null).position.set(Bp.x, LY + 1.05, Bp.z); col(Bp.x - cx, 0, Bp.z - cz, 0.24, 2.1, 0.24);
      const N = 16, pts = []; for (let i = 0; i <= N; i++) { const u = i / N; pts.push(A.clone().lerp(Bp, u).add(V(0, -Math.sin(u * Math.PI) * 0.62, 0))); }
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.24, 8, false), new T.MeshLambertMaterial({ color: 0xd8b06a, side: T.DoubleSide })); m.castShadow = true; scene.add(m);
      HAM = { m, mid: pts[N / 2].clone(), A, B: Bp, on: false, sw: 0 }; }
    // 76 · tocón
    { const p = V(cx + 3.2, LY, cz - 5); const m = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 0.55, 12), wood2); m.position.set(p.x, LY + 0.275, p.z); m.castShadow = true; scene.add(m); const top = new T.Mesh(new T.CircleGeometry(0.42, 16), new T.MeshLambertMaterial({ color: 0xc8a070 })); top.rotation.x = -Math.PI / 2; top.position.set(p.x, LY + 0.552, p.z); scene.add(top); col(p.x - cx, 0, p.z - cz, 0.8, 0.55, 0.8); STUMP = { p, hits: [] }; }
    // 73 · piedra de salida del recorrido y aros
    { const p = V(cx + 1.6, LY, cz - 8); const m = new T.Mesh(new T.CylinderGeometry(0.4, 0.45, 0.12, 10), new T.MeshLambertMaterial({ color: 0x9a948c, emissive: 0x332a10 })); m.position.set(p.x, LY + 0.06, p.z); scene.add(m); const gl = glow(0xffd54a, 1.2); gl.position.set(p.x, LY + 0.3, p.z); scene.add(gl); START = { p, m, gl, run: false, t0: 0, i: 0, noGround: false, nearT: false };
      const B0 = e.TREE.branches[0], B1 = e.TREE.branches[1], F = self.HM_FOGATA;
      const PTS = [V(cx + B1.dx * 2.6, LY + 3.9, cz + B1.dz * 2.6), V(cx + B0.dx * 2.4, LY + 2.6, cz), V(cx, LY + 10.9, cz), F ? F.pos.clone().add(V(0, 1, 0)) : V(cx + 6, LY + 1, cz + 8)];
      const rg = new T.TorusGeometry(0.75, 0.06, 8, 28); PTS.forEach((p2, i) => { const m2 = new T.Mesh(rg, new T.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0 })); m2.position.copy(p2); scene.add(m2); RINGS.push(m2); }); }
    // 71 · refugio guardado · 77 · dibujos guardados
    if (SV.refugio) refugioMesh(SV.refugio); for (const d of SV.dibujos) drawMesh(d);
  }
  function casitaDraw() {
    for (const o of MIR.stage) MIR.g.remove(o); MIR.stage = []; const s = SV.casita, add = o => { MIR.stage.push(o); return o; };
    if (s >= 1) for (const z of [-1.1, 1.1]) add(box(2.2, 0.06, 0.06, wood, 0, 0.75, z, MIR.g));
    if (s >= 2) { add(box(0.06, 0.9, 2.2, wood, -1.1, 0.55, 0, MIR.g)); add(box(2.2, 0.9, 0.06, wood, 0, 0.55, -1.1, MIR.g)); }
    if (s >= 3) { const r = add(new T.Mesh(new T.ConeGeometry(1.8, 1.0, 4), leafM)); r.position.y = 1.65; r.rotation.y = Math.PI / 4; MIR.g.add(r); }
  }
  function refugioMesh(p) { const e = E(), g = new T.Group(); g.position.set(e.EX + p.x, e.LY, e.EZ + p.z); g.rotation.y = p.a; scene.add(g); for (let i = 0; i < 6; i++) { const s = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 2.2, 5), wood2); s.position.set(-1.2 + i * 0.48, 0.75, -0.45); s.rotation.x = -0.75; g.add(s); } const roof = new T.Mesh(new T.PlaneGeometry(2.8, 2.1), new T.MeshLambertMaterial({ color: 0x5d8f45, side: T.DoubleSide })); roof.position.set(0, 0.8, -0.5); roof.rotation.x = -0.75 - Math.PI / 2; g.add(roof); X.ref = g; }
  const SKETCH = [g => { g.beginPath(); g.arc(32, 32, 14, 0, 6.3); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.moveTo(32 + Math.cos(a) * 19, 32 + Math.sin(a) * 19); g.lineTo(32 + Math.cos(a) * 27, 32 + Math.sin(a) * 27); } g.stroke(); },
    g => { g.beginPath(); g.ellipse(32, 38, 11, 9, 0, 0, 6.3); for (const [x, y] of [[18, 22], [27, 16], [37, 16], [46, 22]]) { g.moveTo(x + 5, y); g.arc(x, y, 5, 0, 6.3); } g.stroke(); },
    g => { g.beginPath(); g.moveTo(32, 50); g.bezierCurveTo(6, 30, 18, 8, 32, 22); g.bezierCurveTo(46, 8, 58, 30, 32, 50); g.stroke(); },
    g => { g.beginPath(); for (let a = 0; a < 14; a += 0.25) g.lineTo(32 + Math.cos(a) * a * 2, 32 + Math.sin(a) * a * 2); g.stroke(); },
    g => { g.beginPath(); g.moveTo(8, 48); g.lineTo(24, 22); g.lineTo(34, 36); g.lineTo(44, 18); g.lineTo(58, 48); g.closePath(); g.stroke(); }];
  const sketchTex = SKETCH.map(f => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = 'rgba(58,40,24,.85)'; g.lineWidth = 3; g.lineCap = 'round'; f(g); return new T.CanvasTexture(c); });
  function drawMesh(d) { const e = E(), m = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({ map: sketchTex[d.k % sketchTex.length], transparent: true, depthWrite: false })); m.rotation.set(-Math.PI / 2, 0, d.a); m.position.set(e.EX + d.x, e.LY + 0.016, e.EZ + d.z); scene.add(m); }

  /* =============== 73 · recorrido =============== */
  const HUD = document.createElement('div'); HUD.id = 'recHud'; HUD.hidden = true; document.body.appendChild(HUD);
  function recTick(dt, now) {
    const S = START; if (!S) return; S.gl.material.opacity = S.run ? 0 : 0.5 + 0.3 * Math.sin(now * 3);
    RINGS.forEach((m, i) => { m.material.opacity = S.run ? (i === S.i ? 0.95 : i > S.i ? 0.3 : 0) : 0; m.rotation.y += dt; m.visible = m.material.opacity > 0.01; });
    if (!S.run) { HUD.hidden = true; return; }
    const t = now - S.t0, c = pl.pos.clone().add(V(0, 0.9, 0)); HUD.hidden = false; HUD.textContent = '⏱ ' + t.toFixed(1).replace('.', ',') + ' s · aro ' + (S.i + 1) + '/' + RINGS.length + (SV.best ? ' · récord ' + SV.best.toFixed(1).replace('.', ',') + ' s' : '');
    if (RINGS[S.i] && RINGS[S.i].position.distanceTo(c) < 1.7) { S.i++; try { const C = SFX.ctx; if (C) { const o = C.createOscillator(), g = C.createGain(), t0 = C.currentTime; o.frequency.value = 660 + S.i * 110; g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3); o.connect(g); g.connect(SFX.out || C.destination); o.start(t0); o.stop(t0 + 0.35); } } catch (e) {}
      if (S.i >= RINGS.length) { S.run = false; const rec = !SV.best || t < SV.best; if (rec) SV.best = t; save(); say('¡Recorrido completo! ' + t.toFixed(1).replace('.', ',') + ' s' + (rec ? ' · ¡récord!' : ''), '#ffd54a'); if (t < 60) self.HM_RETO('recorrido'); } }
    if (t > 240) { S.run = false; say('Recorrido cancelado'); }
  }

  /* =============== 75 · cometa =============== */
  function kiteTick(dt, now) {
    if (!SV.cometa || !here()) { if (KITE) KITE.g.visible = KITE.line.visible = false; return; }
    if (!KITE) { const g = new T.Group(); const sh = new T.Shape(); sh.moveTo(0, 0.55); sh.lineTo(0.35, 0); sh.lineTo(0, -0.7); sh.lineTo(-0.35, 0); sh.closePath(); g.add(new T.Mesh(new T.ShapeGeometry(sh), new T.MeshLambertMaterial({ color: 0xe8483a, side: T.DoubleSide, emissive: 0x401010 })));
      const tail = []; for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.PlaneGeometry(0.12, 0.07), new T.MeshLambertMaterial({ color: [0xffd54a, 0x4aa8ff][i % 2], side: T.DoubleSide })); scene.add(b); tail.push(b); } scene.add(g);
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)); const line = new T.Line(lg, new T.LineBasicMaterial({ color: 0xf4f4f4, transparent: true, opacity: 0.7 })); line.frustumCulled = false; scene.add(line); KITE = { g, tail, line, p: pl.pos.clone().add(V(0, 8, 0)) }; }
    const W = self.HM_VIENTO, k = W ? W.k : 0.4, hand = V(); armR.wr.getWorldPosition(hand);
    const want = hand.clone().add(V((W ? W.dir.x : 1) * 13, 6 + k * 9 + Math.sin(now * 0.7) * 1.2, (W ? W.dir.z : 0) * 13)).add(V(Math.sin(now * 1.3) * 1.5, 0, Math.cos(now * 1.1) * 1.5));
    KITE.p.lerp(want, Math.min(1, dt * 1.2)); KITE.g.position.copy(KITE.p); KITE.g.lookAt(hand); KITE.g.rotateZ(Math.sin(now * 2.2) * 0.3);
    KITE.tail.forEach((b, i) => { const tp = KITE.p.clone().add(V(-(W ? W.dir.x : 1) * (0.4 + i * 0.3), -0.7 - i * 0.25 + Math.sin(now * 5 + i) * 0.1, -(W ? W.dir.z : 0) * (0.4 + i * 0.3))); b.position.copy(tp); b.lookAt(camera.position); b.rotateZ(now * 4 + i); });
    const P = KITE.line.geometry.attributes.position; P.setXYZ(0, hand.x, hand.y, hand.z); P.setXYZ(1, KITE.p.x, KITE.p.y - 0.6, KITE.p.z); P.needsUpdate = true; KITE.g.visible = KITE.line.visible = true; KITE.tail.forEach(b => b.visible = true);
  }

  /* =============== 79–82 · poderes =============== */
  const POW = { cd: 0, fx: [], cloud: null };
  const PNAME = { viento: '🌬 Viento', tierra: '🌱 Tierra', fuego: '🔥 Fuego', agua: '💧 Agua' };
  for (let i = 0; i < 18; i++) { const s = glow(0xffffff, 0.5); scene.add(s); POW.fx.push({ s, t: 0, p: V(), v: V() }); }
  function burst(col, p, v, n, size) { for (let i = 0; i < n; i++) { const F = POW.fx.find(o => o.t <= 0); if (!F) break; F.t = 1; F.p.copy(p).add(V(rnd(-0.3, 0.3), rnd(-0.2, 0.3), rnd(-0.3, 0.3))); F.v.copy(v).add(V(rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1))); F.s.material.color.setHex(col); F.s.scale.setScalar(size || 0.5); } }
  function cast() {
    if (POW.cd > 0 || !here()) return; POW.cd = 1.2; const k = SV.poder, e = E(), f = V(Math.sin(pl.face), 0, Math.cos(pl.face)), at = pl.pos.clone().addScaledVector(f, 2.5), hand = V(); armR.wr.getWorldPosition(hand);
    try { AN.gest = { kind: k === 'viento' ? 'throw' : 'open', t: 0, dur: 0.6 }; } catch (er) {}
    if (k === 'viento') {
      burst(0xeaf6ff, hand, f.clone().multiplyScalar(9), 10, 0.6); const W = self.HM_VIENTO; if (W) { W.gust = 1; W.k = 1; }
      try { for (const o of HM_FIS3.F.objs) { const d = V(o.body.position.x - pl.pos.x, 0, o.body.position.z - pl.pos.z), L = d.length(); if (L < 7 && L > 0.1 && d.normalize().dot(f) > 0.4) { const kk = (1 - L / 7) * Math.min(25, 4 + o.D.m * 0.8); o.body.wakeUp(); o.body.applyImpulse(new HM_FIS3.F.C.Vec3(f.x * kk, kk * 0.35, f.z * kk), o.body.position); } } } catch (er) {}
      try { for (const L of e.LEAVES) if (L.rest > 0 && L.m.position.distanceTo(pl.pos) < 7) { L.rest = 0; L.life = 4; L.v.set(f.x * 5 + rnd(-1, 1), rnd(2, 4), f.z * 5 + rnd(-1, 1)); L.m.material.opacity = 1; } e.dropLeaf(4); e.S.shake = Math.max(e.S.shake, 0.4); } catch (er) {}
      try { for (const B of VA().BUT) if (B.p.distanceTo(pl.pos) < 8) B.tg.copy(B.p).addScaledVector(f, 6).setY(B.p.y + 1); } catch (er) {}
      if (KITE) KITE.p.y += 3;
    } else if (k === 'tierra') {
      burst(0x9fe07a, at.clone().setY(e.LY + 0.2), V(0, 3, 0), 12, 0.5); try { e.S.shake = Math.max(e.S.shake, 0.3); } catch (er) {}
      let grew = false; try { const S = VA().SAVE; for (const p of S.plants || []) if (Math.hypot(e.EX + p.x - at.x, e.EZ + p.z - at.z) < 3.5) { p.t -= 10 * 60000; grew = true; } if (grew) { VA().save(); say('La planta crece de golpe'); } } catch (er) {}
      if (!grew) { for (let i = 0; i < 9; i++) { const fl = new T.Mesh(new T.IcosahedronGeometry(0.06, 0), new T.MeshLambertMaterial({ color: [0xffe04a, 0xff7ab6, 0xffffff, 0xa98cff][i % 4], emissive: 0x222222 })); fl.position.set(at.x + rnd(-1.2, 1.2), e.LY + 0.25, at.z + rnd(-1.2, 1.2)); fl.scale.setScalar(0.01); scene.add(fl); X.blooms = (X.blooms || []).concat([{ m: fl, t: 0 }]); } say('Brotan flores a tu alrededor'); }
      try { for (const o of HM_FIS3.F.objs) if (o.kind === 'piedrita' && Math.hypot(o.body.position.x - at.x, o.body.position.z - at.z) < 4) { o.body.wakeUp(); o.body.applyImpulse(new HM_FIS3.F.C.Vec3(0, 0.9, 0), o.body.position); } } catch (er) {}
    } else if (k === 'fuego') {
      burst(0xff8a3a, hand, f.clone().multiplyScalar(6), 12, 0.55); const F = self.HM_FOGATA; if (F && F.pos.distanceTo(pl.pos) < 5 && !F.lit) { F.lit = true; F.t = 120; say('Encendiste la fogata con tu fuego'); } else say('Una llama danza en tu mano');
      try { CL().wet = Math.max(0, CL().wet - 0.25); } catch (er) {}
    } else if (k === 'agua') {
      POW.cloud = { p: at.clone().setY(e.LY + 4.5), t: 6 }; const F = self.HM_FOGATA; if (F && F.lit && F.pos.distanceTo(at) < 3.5) { F.lit = false; say('El agua apagó la fogata'); }
      try { const S = VA().SAVE; let g = false; for (const p of S.plants || []) if (Math.hypot(e.EX + p.x - at.x, e.EZ + p.z - at.z) < 3.5) { p.t -= 5 * 60000; g = true; } if (g) { VA().save(); say('Riegas la planta: crece más rápido'); } } catch (er) {}
      burst(0x7ac8ff, hand, f.clone().multiplyScalar(5), 8, 0.45);
    }
  }
  const drops = []; for (let i = 0; i < 40; i++) { const m = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.2, 3), new T.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.7 })); m.visible = false; scene.add(m); drops.push(m); }
  const cloudM = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0x8a96a8, transparent: true, opacity: 0, depthWrite: false })); cloudM.scale.set(3.4, 1.5, 1); scene.add(cloudM);
  function powTick(dt) {
    POW.cd = Math.max(0, POW.cd - dt);
    for (const F of POW.fx) { if (F.t <= 0) { F.s.visible = false; continue; } F.t -= dt * 1.4; F.v.y -= 2 * dt; F.p.addScaledVector(F.v, dt); F.s.position.copy(F.p); F.s.material.opacity = F.t * 0.9; F.s.visible = true; }
    const C = POW.cloud; if (C && C.t > 0) { C.t -= dt; cloudM.position.copy(C.p); cloudM.material.opacity = Math.min(0.8, C.t) * 0.8; drops.forEach((m, i) => { if (!m.visible || m.position.y < E().LY) { m.position.set(C.p.x + rnd(-1.4, 1.4), C.p.y - rnd(0, 0.4), C.p.z + rnd(-0.6, 0.6)); m.visible = C.t > 0.3; } m.position.y -= dt * 9; }); }
    else { cloudM.material.opacity = 0; drops.forEach(m => m.visible = false); }
    if (X.blooms) for (const b of X.blooms.slice()) { b.t += dt; b.m.scale.setScalar(Math.min(1, b.t * 2) * (b.t > 25 ? Math.max(0, 1 - (b.t - 25) / 3) : 1)); if (b.t > 28) { scene.remove(b.m); X.blooms.splice(X.blooms.indexOf(b), 1); } }
  }

  /* =============== cada parte de cada cuadro =============== */
  const ST = { miradorT: 0, leftG: null };
  function mainTick(dt, now) {
    const e = E(), cx = e.EX, cz = e.EZ, LY = e.LY, onMir = pl.pos.y > LY + 9.6 && Math.hypot(pl.pos.x - cx, pl.pos.z - cz) < 1.5;
    // 68 · la copa se vuelve transparente arriba; la cámara se abre
    const fade = pl.pos.y > LY + 7.5 && Math.hypot(pl.pos.x - cx, pl.pos.z - cz) < 4 ? 1 : 0; X.fade = lerp(X.fade || 0, fade, Math.min(1, dt * 3));
    try { for (const m of e.TREE.crown.children) { if (!m.material.transparent && X.fade > 0.01) { m.material.transparent = true; m.material.needsUpdate = true; } m.material.opacity = 1 - 0.7 * X.fade; m.material.depthWrite = X.fade < 0.3; } } catch (er) {}
    if (onMir) { ST.miradorT += dt; if (ST.miradorT > 0.5 && !ST.said) { ST.said = true; say('🔭 El mirador: todo el llano a tus pies'); try { self.HM_CUADERNO.add('mirador'); } catch (er) {} if (performance.now() / 1000 - (ST.groundT || 0) < 20) self.HM_RETO('copa'); } } else { ST.miradorT = 0; ST.said = false; }
    if (onMir || fade) { try { if (self.HM_CAMX) { self.HM_CAMX.d = (self.HM_CAMX.d || 0) + 3.5 * X.fade; self.HM_CAMX.p = (self.HM_CAMX.p || 0) + 0.08 * X.fade; } } catch (er) {} }
    // 74 · copa sin tocar el suelo
    if (pl.ground && pl.pos.y < LY + 0.2 && Math.hypot(pl.pos.x - cx, pl.pos.z - cz) < 9) ST.groundT = performance.now() / 1000;   // última vez en el suelo junto al árbol
    // 70 · hamaca: se mece
    const R = self.HM_RIDE; if (HAM && HAM.on) { if (!R || R.k !== 'acostado') HAM.on = false; else { HAM.sw += dt; const W = self.HM_VIENTO, s = Math.sin(HAM.sw * 1.1) * (0.06 + (W ? W.k * 0.06 : 0)); pl.pos.set(HAM.mid.x + s * 0.5, HAM.mid.y + 0.1, HAM.mid.z + s * 0.8); HAM.m.position.set(s * 0.5, 0, s * 0.8); } } else if (HAM) HAM.m.position.lerp(V(), Math.min(1, dt * 2));
    // 72 · mirar el horizonte desde la copa: cámara tranquila
    if (ST.view && R && R.k === 'sentado') { const f = V(Math.sin(pl.face), 0, Math.cos(pl.face)); const camP = pl.pos.clone().addScaledVector(f, -3.2).add(V(0, 2.2, 0)); camera.position.lerp(camP, Math.min(1, dt * 1.5)); camera.lookAt(pl.pos.clone().addScaledVector(f, 60).add(V(0, 4, 0))); } else ST.view = false;
    // 74 · pirámide derribada (con frutos lanzados)
    try { if (!SV.retos.piramide) { const cs = HM_FIS3.F.objs.filter(o => o.kind === 'cajita'); if (cs.length >= 6) { const top = cs.reduce((m, o) => o.body.position.y > m.body.position.y ? o : m, cs[0]); if (X.throws > 0 && top.body.position.y < LY + 0.6 && X.throws <= 3) { self.HM_RETO('piramide'); } if (X.throws > 3) X.throws = 0; } } } catch (er) {}
    // 76 · tocón: si el ritmo es parejo, los animales se acercan
    if (STUMP) { const h = STUMP.hits; if (h.length >= 6) { const d = []; for (let i = 1; i < h.length; i++) d.push(h[i] - h[i - 1]); const m = d.reduce((a, b) => a + b, 0) / d.length, v = d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length; if (m < 1.2 && Math.sqrt(v) < m * 0.25) { STUMP.hits = []; callAnimals(); } else if (h.length > 10) h.shift(); } }
  }
  function callAnimals() {
    say('El ritmo atrae a los animales', '#ffe08a'); const p = STUMP.p;
    try { const A = VA(), sq = A.SQ(); if (sq) { sq.st = 'wander'; sq.tg = p.clone().add(V(1.2, 0, 0.6)).setY(sq.p.y); sq.pause = 0; } for (const B of A.BIRDS) if (B.ground) { B.calm = true; setTimeout(() => { B.calm = false; }, 25000); B.st = 'fly'; B.t = 0; B.perch.copy(p).add(V(rnd(-1.6, 1.6), 0, rnd(-1.6, 1.6))).setY(E().LY); } if (CL().night > 0.4) for (const F of A.FLY.slice(0, 12)) F.v.add(p.clone().add(V(0, 1, 0)).sub(F.p).multiplyScalar(0.15)); } catch (e) {}
  }

  /* =============== acciones ✋ =============== */
  function regUso() {
    const U = self.HM_USO; if (!U || X.uso) return; X.uso = true;
    const busy = () => !!(self.HM_RIDE && HM_RIDE.k), e = () => E(), onMir = () => pl.pos.y > e().LY + 9.6 && Math.hypot(pl.pos.x - e().EX, pl.pos.z - e().EZ) < 1.5;
    U.add({ test: () => onMir() && !busy() && SV.casita < 3 ? 0.6 : false, label: () => '🛖 Construir casita (' + Math.min(2, (self.HM_INV ? HM_INV.sticks : 0)) + '/2 palitos)', act: () => { if (!self.HM_INV || HM_INV.sticks < 2) { say('Sube 2 palitos para seguir construyendo'); return; } HM_INV.sticks -= 2; SV.casita++; save(); casitaDraw(); say(['', 'La casita ya tiene baranda', 'La casita ya tiene paredes', '¡La casita del árbol está lista!'][SV.casita]); } });
    U.add({ test: () => onMir() && !busy() ? 0.8 : false, label: () => '🌅 Sentarse a mirar', act: () => { const W = CL(), ang = (W.hour - 6) / 12 * Math.PI; pl.face = Math.atan2(Math.cos(ang) * 0.6, 0.55); /* mirando hacia el sol */ VA().startRide('sentado'); ST.view = true; say('Te sientas a mirar el horizonte'); } });
    U.add({ test: () => { if (busy() || !HAM) return false; const d = Math.hypot(pl.pos.x - HAM.mid.x, pl.pos.z - HAM.mid.z); return d < 1.6 ? d : false; }, label: () => '🛏 Acostarse en la hamaca', act: () => { pl.pos.copy(HAM.mid).add(V(0, 0.1, 0)); pl.face = Math.atan2(HAM.B.x - HAM.A.x, HAM.B.z - HAM.A.z); HAM.on = true; HAM.sw = 0; VA().startRide('acostado'); } });
    U.add({ test: () => { if (busy() || SV.refugio || !self.HM_FIS3) return false; const t = (HM_FIS3.F.objs || []).find(o => o.kind === 'tronco'); if (!t) return false; X.log = t; const d = Math.hypot(pl.pos.x - t.body.position.x, pl.pos.z - t.body.position.z); return d < 2.2 ? 1.5 : false; }, label: () => '🏕 Armar refugio (' + Math.min(4, self.HM_INV ? HM_INV.sticks : 0) + '/4 palitos)',
      act: () => { if (!self.HM_INV || HM_INV.sticks < 4) { say('Junta 4 palitos para el refugio'); return; } HM_INV.sticks -= 4; const t = X.log.body.position, ee = e(); SV.refugio = { x: t.x - ee.EX, z: t.z - ee.EZ, a: Math.atan2(pl.pos.x - t.x, pl.pos.z - t.z) }; save(); refugioMesh(SV.refugio); say('Armaste un refugio: aquí la lluvia no te alcanza'); } });
    U.add({ test: () => { if (busy() || !STUMP) return false; const d = Math.hypot(pl.pos.x - STUMP.p.x, pl.pos.z - STUMP.p.z); return d < 1.5 ? d : false; }, label: () => '🥁 Tocar el tocón', act: () => { const t = performance.now() / 1000; STUMP.hits.push(t); try { const c = SFX.ctx; if (c) { const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime; o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + 0.18); g.gain.setValueAtTime(0.25, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25); o.connect(g); g.connect(SFX.out || c.destination); o.start(t0); o.stop(t0 + 0.3); } } catch (er) {} try { AN.gest = { kind: 'palm', t: 0, dur: 0.3 }; } catch (er) {} } });
    U.add({ test: () => { if (busy() || !START || START.run) return false; const d = Math.hypot(pl.pos.x - START.p.x, pl.pos.z - START.p.z); return d < 1.3 ? d : false; }, label: () => '⏱ Empezar recorrido', act: () => { START.run = true; START.i = 0; START.t0 = performance.now() / 1000; say('¡Ya! Cuerda → barra → copa → fogata', '#ffd54a'); } });
    U.add({ test: () => { if (busy() || !self.HM_INV || HM_INV.sticks < 1 || !pl.ground || Math.hypot(pl.vel.x, pl.vel.z) > 0.3) return false; const ee = e(); if (pl.pos.y > ee.LY + 0.2 || Math.hypot(pl.pos.x - ee.EX, pl.pos.z - ee.EZ) < 3) return false; return 3; }, label: () => '✏️ Dibujar en la tierra',
      act: () => { const ee = e(), f = V(Math.sin(pl.face), 0, Math.cos(pl.face)), d = { x: pl.pos.x + f.x * 1.1 - ee.EX, z: pl.pos.z + f.z * 1.1 - ee.EZ, a: rnd(0, 6.3), k: Math.floor(Math.random() * SKETCH.length) }; SV.dibujos = SV.dibujos.concat([d]).slice(-12); save(); drawMesh(d); say('Dibujaste en la tierra'); try { AN.gest = { kind: 'palm', t: 0, dur: 0.5 }; } catch (er) {} } });
  }
  // contar frutos lanzados (para la pirámide)
  { const wrapSpawn = () => { const F = self.HM_FIS3; if (!F || F._w) return; F._w = true; const sp = F.spawn; F.spawn = function (kind, pos, vel, q) { if (kind === 'fruto' && vel && vel.length && vel.length() > 5) X.throws = (X.throws || 0) + 1; return sp.apply(this, arguments); }; }; setTimeout(wrapSpawn, 0); X.wrapSpawn = wrapSpawn; }

  /* =============== botones ⭐ y ✨, panel y modo foto =============== */
  const css = document.createElement('style');
  css.textContent = '#escBtn{position:fixed;right:calc(8px + env(safe-area-inset-right,0px));top:calc(41vh + 216px);z-index:71;width:52px;height:46px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(14,12,22,.78);color:#fff;font-size:20px;display:none}' +
    '#escP{position:fixed;left:50%;transform:translateX(-50%);top:calc(58px + env(safe-area-inset-top,0px));z-index:73;display:none;width:min(94vw,440px);max-height:calc(100vh - 140px);overflow:auto;background:rgba(14,12,22,.95);border:1px solid rgba(255,213,74,.4);border-radius:16px;padding:12px;font:600 13px/1.3 system-ui,sans-serif;color:#ece6da}#escP.open{display:block}#escP h4{margin:10px 0 6px;color:#ffd54a;font-size:14px}#escP .r{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#escP button{all:unset;cursor:pointer;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.18)}#escP button.on{background:rgba(255,213,74,.22);border-color:#ffd54a}#escP .li{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;font-weight:500}#escP .no{opacity:.35}' +
    '#bPow{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:40;min-width:64px;height:58px;padding:0 12px;border-radius:29px;border:2px solid rgba(255,255,255,.45);background:rgba(40,24,60,.72);color:#fff;font:700 14px system-ui;display:none;touch-action:none}' +
    '#recHud{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));z-index:6;padding:5px 12px;border-radius:12px;background:rgba(14,12,22,.72);border:1px solid rgba(255,213,74,.45);font:600 13px system-ui;color:#fff;pointer-events:none}#recHud[hidden]{display:none}' +
    '#fotoBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:90;display:none;gap:6px;padding:8px;border-radius:14px;background:rgba(14,12,22,.85);font:600 13px system-ui;color:#fff}#fotoBar button{all:unset;cursor:pointer;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.2)}html.hm-foto #fotoBar{display:flex}' +
    'html.hm-foto #touch,html.hm-foto #bUse,html.hm-foto #bPow,html.hm-foto #salaBtn,html.hm-foto #zonaBtn,html.hm-foto #fisBtn,html.hm-foto #cliBtn,html.hm-foto #escBtn,html.hm-foto #bGan,html.hm-foto #bCombo,html.hm-foto #labBar,html.hm-foto #recHud,html.hm-foto .hud,html.hm-foto #toast{visibility:hidden!important}' +
    'html.hm-rep #escBtn,html.hm-rep #bPow{visibility:hidden}';
  document.head.appendChild(css);
  const eb = document.createElement('button'); eb.type = 'button'; eb.id = 'escBtn'; eb.textContent = '⭐'; eb.setAttribute('aria-label', 'Cuaderno, desafíos y poderes');
  const ep = document.createElement('div'); ep.id = 'escP';
  const pb = document.createElement('button'); pb.type = 'button'; pb.id = 'bPow';
  const fb = document.createElement('div'); fb.id = 'fotoBar';
  const FILT = [['Normal', ''], ['Cálido', 'sepia(.35) saturate(1.25) brightness(1.05)'], ['Frío', 'hue-rotate(200deg) saturate(.8) brightness(1.05)'], ['B y N', 'grayscale(1) contrast(1.1)'], ['Sueño', 'blur(1px) brightness(1.12) saturate(1.3)']];
  let fi = 0;
  function drawPanel() {
    const CUd = self.HM_CUADERNO, L = CUd ? CUd.list() : [], got = L.filter(x => x[2]).length;
    ep.innerHTML = '<h4 style="margin-top:0">✨ Poder</h4><div class="r">' + Object.keys(PNAME).map(k => `<button type="button" data-p="${k}" class="${SV.poder === k ? 'on' : ''}">${PNAME[k]}</button>`).join('') + '</div>' +
      '<div class="r"><button type="button" data-a="cometa" class="' + (SV.cometa ? 'on' : '') + '">🪁 Cometa</button><button type="button" data-a="foto">📷 Modo foto</button></div>' +
      '<h4>🏆 Desafíos</h4><div class="li">' + RETOS.map(([k, n, m]) => `<span class="${SV.retos[k] ? '' : 'no'}">${SV.retos[k] ? '✓ ' : ''}${n}${m > 1 && !SV.retos[k] ? ' (' + (SV.cnt[k] || 0) + '/' + m + ')' : ''}</span>`).join('') + '</div>' +
      (SV.best ? '<div style="margin-top:6px">⏱ Récord del recorrido: ' + SV.best.toFixed(1).replace('.', ',') + ' s</div>' : '') +
      '<h4>📒 Cuaderno (' + got + '/' + L.length + ')</h4><div class="li">' + L.map(([k, n, h]) => `<span class="${h ? '' : 'no'}">${h ? n : '❔ ' + n.slice(n.indexOf(' ') + 1).replace(/./g, (c, i) => i < 1 ? c : '·')}</span>`).join('') + '</div>';
  }
  for (const el of [eb, ep, pb, fb]) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  eb.addEventListener('click', e => { e.preventDefault(); drawPanel(); ep.classList.toggle('open'); eb.blur(); });
  ep.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) { SV.poder = b.dataset.p; save(); } const a = b.dataset.a;
    if (a === 'cometa') { SV.cometa = !SV.cometa; save(); say(SV.cometa ? 'La cometa sube con el viento' : 'Guardaste la cometa'); }
    if (a === 'foto') { ep.classList.remove('open'); document.documentElement.classList.add('hm-foto'); fi = 0; fotoDraw(); return; }
    drawPanel(); });
  pb.addEventListener('touchstart', e => { e.preventDefault(); cast(); }, { passive: false }); pb.addEventListener('mousedown', e => { e.preventDefault(); cast(); });
  addEventListener('keydown', e => { if (e.code === 'KeyQ' && !e.repeat && here()) cast(); });
  function fotoDraw() { fb.innerHTML = '<button type="button" data-f="1">🎨 ' + FILT[fi][0] + '</button><button type="button" data-s="1">💾 Guardar</button><button type="button" data-x="1">✕</button>'; renderer.domElement.style.filter = FILT[fi][1]; }
  fb.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) { fi = (fi + 1) % FILT.length; fotoDraw(); }
    if (b.dataset.x) { document.documentElement.classList.remove('hm-foto'); renderer.domElement.style.filter = ''; }
    if (b.dataset.s) { try { renderer.render(scene, camera); const c = renderer.domElement, o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d'); g.filter = FILT[fi][1] || 'none'; g.drawImage(c, 0, 0); const a = document.createElement('a'); a.href = o.toDataURL('image/jpeg', 0.92); a.download = 'human-foto.jpg'; document.body.appendChild(a); a.click(); a.remove(); say('Foto guardada (si tu navegador lo permite; si no, haz una captura de pantalla)'); } catch (er) { say('No se pudo guardar: haz una captura de pantalla'); } } });
  document.body.appendChild(eb); document.body.appendChild(ep); document.body.appendChild(pb); document.body.appendChild(fb);

  /* =============== modo liviano automático =============== */
  const LITE = { ema: 0.016, slowT: 0, on: !!self.HM_LITE };
  function liteTick(rdt) {
    LITE.ema = lerp(LITE.ema, Math.min(0.1, rdt), 0.05); LITE.slowT = LITE.ema > 0.03 ? LITE.slowT + rdt : Math.max(0, LITE.slowT - rdt);
    if (!LITE.on && LITE.slowT > 4) { LITE.on = self.HM_LITE = true; say('Modo liviano: menos pasto y lluvia para que vaya más fluido', '#cfe3ff'); try { const g = E().S.grass; if (g) g.count = Math.floor(g.count * 0.55); } catch (e) {} }
  }

  /* =============== cada cuadro =============== */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      saveT -= dt; if (saveT > 0 && saveT < 0.9) { saveT = 0; try { localStorage.setItem('hm-esc3', JSON.stringify(SV)); } catch (e) {} }
      const h = here(); eb.style.display = h ? 'block' : 'none'; pb.style.display = h ? 'block' : 'none'; if (!h) { ep.classList.remove('open'); if (document.documentElement.classList.contains('hm-foto')) { document.documentElement.classList.remove('hm-foto'); renderer.domElement.style.filter = ''; } }
      pb.textContent = PNAME[SV.poder] || '✨'; pb.style.opacity = POW.cd > 0 ? '0.5' : '1';
      const e = E(); if (!e || !e.S.built) return; if (!X.built) build(); if (!X.built) return; regUso(); if (X.wrapSpawn) X.wrapSpawn();
      for (const o of [MIR && MIR.g, HAM && HAM.m]) if (o) o.visible = h;
      if (!h || paused()) { kiteTick(dt, now); return; }
      liteTick(dt);
      const gdt = Math.min(0.05, dt) * (typeof SLOWM !== 'undefined' ? SLOWM.k : 1);
      mainTick(gdt, now); recTick(gdt, now); kiteTick(gdt, now); powTick(gdt);
    } catch (er) { console.error('Juegos y poderes', er); }
  };
  self.HM_JUEGOS = { SV, RETOS, cast, POW, START: () => START, LITE };
})();
} catch (e) { console.error('Juegos y poderes', e); }
