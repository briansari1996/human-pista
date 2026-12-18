try {   // Escenario 1 · ronda 2: más animales, el lugar que recuerda, el agua y el cuaderno (28 nov 2026)
/* 49 búho de noche que te sigue con la cabeza · 50 conejos con madrigueras · 51 ranas que croan y saltan al agua · 52 peces que huyen de tu
   sombra · 53 abejas en las flores (zumbido 3D) · 54 zorro que visita el claro al amanecer (si corres huye; si te acercas lento, se queda)
   55 rocío al amanecer · 56 arcoíris después de la lluvia · 57 remolinos de hojas en las ráfagas · 58 telarañas que se ven con rocío o a
   contraluz · 59 el árbol susurra de noche si lo tocas · 60 el lugar recuerda: cenizas de la fogata y caminos que más pisas
   61 piedras que saltan en el arroyo · 62 beber agua · 63 pescar · 64 puente de troncos (4 palitos)
   65 darles frutos a la ardilla y a los pájaros (confianza: dejan de huir) · 66 frasco de luciérnagas = linterna · 67 cuaderno de colección.
   self.HM_CUADERNO, self.HM_TRUST, self.HM_RETO (lo define 50; aquí solo se avisa). Se guarda en hm-esc2. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const say = (t, c) => { try { flash(t, c || '#b8e39a'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const E = () => self.HM_ESC, CL = () => self.HM_CLIMA || { night: 0, hour: 12, season: 'verano', wet: 0, rainK: 0 }, VA = () => self.HM_VIDA_ARBOL;
  const here = () => { const e = E(); return !!(e && e.S.built && inLab() && e.inside()); };
  const paused = () => !!(self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on);
  const reto = (k, n) => { try { if (self.HM_RETO) HM_RETO(k, n); } catch (e) {} };
  const SV = Object.assign({ cuaderno: {}, trust: { ardilla: 0, pajaro: 0 }, ash: [], path: {}, bridge: null }, (() => { try { return JSON.parse(localStorage.getItem('hm-esc2') || '{}'); } catch (e) { return {}; } })());
  let saveT = 0; const save = () => { saveT = 1; };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const glow = (col, s, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op === undefined ? 1 : op })); m.scale.setScalar(s); return m; };
  const SND = () => self.HM_SND3D, sndOk = () => !!(SND() && SND().ready() && SFX.noise);
  function tone(f0, f1, len, type, gain, dest, t0) { const c = SFX.ctx, o = c.createOscillator(), g = c.createGain(); t0 = t0 || c.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + len); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.03, len * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); o.connect(g); g.connect(dest || SFX.out || c.destination); o.start(t0); o.stop(t0 + len + 0.05); }

  /* =============== 67 · cuaderno =============== */
  const NAMES = { mariposa: '🦋 Mariposa', luciernaga: '✨ Luciérnaga', pajaro: '🐦 Pájaro', ardilla: '🐿 Ardilla', saltamontes: '🦗 Saltamontes', buho: '🦉 Búho', conejo: '🐇 Conejo', rana: '🐸 Rana', pez: '🐟 Pez', abeja: '🐝 Abeja', zorro: '🦊 Zorro',
    primavera: '🌸 Primavera', verano: '☀️ Verano', otono: '🍂 Otoño', invierno: '❄️ Invierno', lluvia: '🌧 Lluvia', tormenta: '⛈ Tormenta', nieve: '🌨 Nieve', niebla: '🌫 Niebla', arcoiris: '🌈 Arcoíris', rocio: '💧 Rocío', remolino: '🌀 Remolino',
    flor_amarilla: '🌼 Flor amarilla', flor_rosada: '🌸 Flor rosada', flor_blanca: '🤍 Flor blanca', flor_lila: '💜 Flor lila', flor_naranja: '🧡 Flor naranja', flor_celeste: '🩵 Flor celeste', pesca: '🎣 Primer pez', mirador: '🔭 La copa del árbol', secreto: '🕳 El secreto del hueco' };
  const CU = self.HM_CUADERNO = { NAMES, has: k => !!SV.cuaderno[k], add(k) { if (!NAMES[k] || SV.cuaderno[k]) return; SV.cuaderno[k] = Date.now(); save(); say('📒 Nuevo en el cuaderno: ' + NAMES[k], '#ffe08a'); }, list: () => Object.keys(NAMES).map(k => [k, NAMES[k], !!SV.cuaderno[k]]) };
  const TR = self.HM_TRUST = SV.trust;

  /* =============== montar =============== */
  const X = { built: false };
  let OWL = null, FOX = null; const RAB = [], FROG = [], FISH = [], BEE = [], WEB = [], DEW = [], DEV = { on: false, p: V(), v: V(), t: 0, parts: [] };
  function mat(c, o) { return new T.MeshLambertMaterial(Object.assign({ color: c }, o || {})); }
  function build() {
    const e = E(); if (!e || !e.S.built || X.built || !self.HM_ARROYO || !HM_ARROYO.pts.length) return; X.built = true;
    const cx = e.EX, cz = e.EZ, LY = e.LY, TRb = e.TREE.branches;
    // 49 · búho en la rama alta
    { const g = new T.Group(), m = mat(0x7a6a58); const body = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), m); body.scale.set(1, 1.3, 0.95); g.add(body);
      const head = new T.Group(); head.position.y = 0.2; g.add(head); head.add(new T.Mesh(new T.SphereGeometry(0.1, 10, 8), m));
      for (const s of [-0.045, 0.045]) { const ey = glow(0xffc84a, 0.07, 1); ey.position.set(s, 0.01, 0.085); head.add(ey); const ear = new T.Mesh(new T.ConeGeometry(0.025, 0.07, 4), m); ear.position.set(s * 1.3, 0.09, 0); head.add(ear); }
      const B = TRb[2]; g.position.set(cx + B.dx * (0.45 + B.L * 0.45), LY + B.y + 0.16, cz + B.dz * (0.45 + B.L * 0.45)); scene.add(g); OWL = { g, head, home: g.position.clone(), st: 'perch', t: 0, hoot: rnd(6, 14) }; }
    // 50 · conejos y madrigueras
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6, r = rnd(14, 26), hp = V(cx + Math.cos(a) * r, LY, cz + Math.sin(a) * r); if (HM_ARROYO.inStream(hp)) hp.z -= 6;
      const hole = new T.Mesh(new T.CircleGeometry(0.22, 14), new T.MeshBasicMaterial({ color: 0x2a1e14 })); hole.rotation.x = -Math.PI / 2; hole.position.set(hp.x, LY + 0.012, hp.z); scene.add(hole);
      const g = new T.Group(), m = mat(0xb8a68e); const b = new T.Mesh(new T.SphereGeometry(0.1, 8, 6), m); b.scale.set(0.9, 0.85, 1.25); b.position.y = 0.09; g.add(b); const h = new T.Mesh(new T.SphereGeometry(0.065, 8, 6), m); h.position.set(0, 0.16, 0.1); g.add(h);
      for (const s of [-0.025, 0.025]) { const ear = new T.Mesh(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.014, 0.08, 3, 6) : new T.CylinderGeometry(0.014, 0.014, 0.1, 5), m); ear.position.set(s, 0.25, 0.08); ear.rotation.x = -0.25; g.add(ear); }
      const tail = new T.Mesh(new T.SphereGeometry(0.035, 6, 5), mat(0xf4efe6)); tail.position.set(0, 0.1, -0.12); g.add(tail); g.position.copy(hp); g.visible = false; scene.add(g);
      RAB.push({ g, hole: hp, p: hp.clone(), st: 'in', t: rnd(1, 6), tg: null }); }
    // 51 · ranas en la orilla · 52 · peces en el arroyo
    const P = HM_ARROYO.pts;
    for (let i = 0; i < 4; i++) { const q = P[6 + i * 8], q2 = P[7 + i * 8], d = q2.clone().sub(q).normalize(), n = V(-d.z, 0, d.x), side = i % 2 ? 1 : -1, bank = q.clone().addScaledVector(n, side * 1.45).setY(LY);
      const g = new T.Group(), m = mat(0x5f9a3a); const b = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), m); b.scale.set(1.2, 0.7, 1.3); b.position.y = 0.04; g.add(b); for (const s of [-0.03, 0.03]) { const ey = new T.Mesh(new T.SphereGeometry(0.015, 6, 4), mat(0x1a1a1a)); ey.position.set(s, 0.08, 0.04); g.add(ey); }
      g.position.copy(bank); g.rotation.y = Math.atan2(-n.x * side, -n.z * side); scene.add(g); FROG.push({ g, bank, water: q.clone().setY(LY + 0.03), st: 'bank', t: 0, croak: rnd(1, 6) }); }
    for (let i = 0; i < 7; i++) { const f = new T.Mesh(new T.SphereGeometry(0.06, 6, 4), new T.MeshBasicMaterial({ color: 0x2a3a44, transparent: true, opacity: 0.55, depthWrite: false })); f.scale.set(0.5, 0.25, 1.6); scene.add(f); FISH.push({ m: f, u: Math.random(), sp: rnd(0.004, 0.009), off: rnd(-0.6, 0.6), flee: 0 }); }
    // 53 · abejas
    for (let i = 0; i < 8; i++) { const g = new T.Group(); const b = new T.Mesh(new T.SphereGeometry(0.022, 6, 4), mat(0xf2c14e)); b.scale.z = 1.5; g.add(b); const s = new T.Mesh(new T.SphereGeometry(0.023, 6, 4), mat(0x1a1a1a)); s.scale.set(0.95, 0.95, 0.5); s.position.z = -0.01; g.add(s); scene.add(g); BEE.push({ g, p: V(cx + rnd(-10, 10), LY + 0.4, cz + rnd(-10, 10)), tg: V(), ph: rnd(0, 6) }); }
    // 54 · zorro
    { const g = new T.Group(), m = mat(0xd07030), w = mat(0xf4efe6); const b = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), m); b.scale.set(0.8, 0.75, 1.7); b.position.y = 0.32; g.add(b);
      const h = new T.Group(); h.position.set(0, 0.44, 0.3); g.add(h); const hd = new T.Mesh(new T.SphereGeometry(0.1, 8, 6), m); h.add(hd); const sn = new T.Mesh(new T.ConeGeometry(0.05, 0.14, 6), w); sn.rotation.x = Math.PI / 2; sn.position.z = 0.11; h.add(sn);
      for (const s of [-0.05, 0.05]) { const ear = new T.Mesh(new T.ConeGeometry(0.035, 0.09, 4), m); ear.position.set(s, 0.09, 0); h.add(ear); }
      const tail = new T.Mesh(new T.SphereGeometry(0.09, 8, 6), m); tail.scale.set(0.7, 0.7, 2.2); tail.position.set(0, 0.32, -0.38); tail.rotation.x = 0.5; g.add(tail); const tt = new T.Mesh(new T.SphereGeometry(0.05, 6, 4), w); tt.position.set(0, 0.22, -0.56); g.add(tt);
      const legs = []; for (const [x, z] of [[-0.07, 0.15], [0.07, 0.15], [-0.07, -0.15], [0.07, -0.15]]) { const L = new T.Mesh(new T.CylinderGeometry(0.02, 0.018, 0.24, 5), mat(0x3a2a1a)); L.position.set(x, 0.12, z); g.add(L); legs.push(L); }
      g.visible = false; scene.add(g); FOX = { g, h, legs, st: 'off', p: V(), tg: V(), t: 0, calm: 0, day: -1 }; }
    // 55 · rocío (puntitos que brillan)
    { const n = 160, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), r = rnd(1.5, 12); p.set([Math.cos(a) * r, 0.08 + Math.random() * 0.25, Math.sin(a) * r], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
      X.dew = new T.Points(g, new T.PointsMaterial({ map: glowTex, color: 0xeaf6ff, size: 0.09, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); X.dew.frustumCulled = false; scene.add(X.dew); }
    // 56 · arcoíris
    { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'); ['#ff3b3b', '#ff9a2a', '#ffe04a', '#4ad66a', '#4aa8ff', '#5a4aff', '#a84aff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, 8 + i * 7, 4, 7); });
      const ring = new T.Mesh(new T.RingGeometry(70, 82, 64, 1, 0, Math.PI), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
      const uv = ring.geometry.attributes.uv, pos = ring.geometry.attributes.position; for (let i = 0; i < uv.count; i++) { const r = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, 0.5, (r - 70) / 12); } ring.position.set(cx, LY - 10, cz + 140); scene.add(ring); X.rainbow = ring; }
    // 57 · remolino
    for (let i = 0; i < 22; i++) { const m = new T.Mesh(new T.PlaneGeometry(0.15, 0.1), new T.MeshLambertMaterial({ color: e.leafCols[i % 4], side: T.DoubleSide })); m.visible = false; scene.add(m); DEV.parts.push({ m, a: rnd(0, 6.3), h: rnd(0, 3), r: rnd(0.3, 1.2) }); }
    // 58 · telarañas
    { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); g.stroke(); } for (let r = 8; r < 62; r += 7) { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, rr = r * (0.92 + 0.08 * Math.sin(i * 3)); i ? g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr) : g.moveTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } g.stroke(); }
      const tex = new T.CanvasTexture(c); [[0, 0.7], [1, 0.55], [3, 0.6]].forEach(([bi, s]) => { const B = TRb[bi], m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
        m.position.set(cx + B.dx * 0.9, LY + B.y - s * 0.45, cz + B.dz * 0.9); m.rotation.y = Math.atan2(B.dz, -B.dx) + Math.PI / 2; scene.add(m); WEB.push(m); }); }
    // 60 · cenizas guardadas y caminos marcados
    X.ashM = new T.MeshBasicMaterial({ color: 0x2a2622, transparent: true, opacity: 0.55, depthWrite: false }); for (const a of SV.ash) ashMesh(a);
    X.pathIM = new T.InstancedMesh(new T.PlaneGeometry(2.1, 2.1), new T.MeshBasicMaterial({ color: 0x8a7350, transparent: true, opacity: 0.22, depthWrite: false }), 400); X.pathIM.count = 0; X.pathIM.frustumCulled = false; scene.add(X.pathIM); pathDraw();
    // 64 · puente guardado
    if (SV.bridge) bridgeMesh(SV.bridge);
  }
  function ashMesh(a) { const e = E(), m = new T.Mesh(new T.CircleGeometry(0.5, 16), X.ashM); m.rotation.x = -Math.PI / 2; m.position.set(e.EX + a.x, e.LY + 0.018, e.EZ + a.z); scene.add(m); }
  function pathDraw() {
    const e = E(), M4 = new T.Matrix4(), q = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), s = V(1, 1, 1); let n = 0;
    for (const k in SV.path) { const c = SV.path[k]; if (c < 40 || n >= 400) continue; const [i, j] = k.split(',').map(Number), w = cl((c - 40) / 160, 0.15, 1); s.set(w, w, 1); M4.compose(V(e.EX - 40 + i * 2 + 1, e.LY + 0.014, e.EZ - 40 + j * 2 + 1), q, s); X.pathIM.setMatrixAt(n++, M4); }
    X.pathIM.count = n; X.pathIM.instanceMatrix.needsUpdate = true;
  }

  /* =============== animales =============== */
  function animalsTick(dt, now) {
    const e = E(), C = CL(), cx = e.EX, cz = e.EZ, LY = e.LY, nk = C.night, dk = 1 - nk, hs = Math.hypot(pl.vel.x, pl.vel.z), sea = C.season;
    // búho
    if (OWL) { const g = OWL.g; g.visible = nk > 0.4; if (g.visible) { const d = pl.pos.clone().sub(g.position); OWL.head.rotation.y = lerp(OWL.head.rotation.y, cl(Math.atan2(d.x, d.z) - g.rotation.y, -2.2, 2.2), Math.min(1, dt * 3)); if (g.position.distanceTo(pl.pos) < 12) CU.add('buho');
      OWL.hoot -= dt; if (OWL.hoot < 0 && sndOk()) { OWL.hoot = rnd(7, 16); const pan = SND().panner(g.position); tone(420, 380, 0.35, 'sine', 0.05, pan); tone(400, 360, 0.5, 'sine', 0.05, pan, SFX.ctx.currentTime + 0.45); } } }
    // conejos
    for (const R of RAB) {
      R.t -= dt; const dP = Math.hypot(pl.pos.x - R.p.x, pl.pos.z - R.p.z);
      if (R.st === 'in') { R.g.visible = false; if (R.t < 0 && dk > 0.3 && Math.hypot(pl.pos.x - R.hole.x, pl.pos.z - R.hole.z) > 6) { R.st = 'out'; R.p.copy(R.hole); R.tg = null; R.t = rnd(8, 20); } continue; }
      R.g.visible = true; if (dP < 8) CU.add('conejo');
      const scared = (hs > 3 && dP < 7) || dP < 2.2;
      if (scared || R.t < 0 || dk < 0.25) { const d = R.hole.clone().sub(R.p).setY(0), L = d.length(); if (L < 0.2) { R.st = 'in'; R.t = rnd(4, 9); continue; } R.p.addScaledVector(d.normalize(), Math.min(L, 6 * dt)); R.g.rotation.y = Math.atan2(d.x, d.z); }
      else { if (!R.tg || Math.hypot(R.p.x - R.tg.x, R.p.z - R.tg.z) < 0.2) { R.tg = R.hole.clone().add(V(rnd(-4, 4), 0, rnd(-4, 4))); R.pause = rnd(0.5, 3); } if ((R.pause -= dt) < 0) { const d = R.tg.clone().sub(R.p).setY(0); R.p.addScaledVector(d.normalize(), Math.min(d.length(), 1.6 * dt)); R.g.rotation.y = Math.atan2(d.x, d.z); } }
      R.g.position.set(R.p.x, LY + Math.abs(Math.sin(now * 9 + R.hole.x)) * 0.08, R.p.z);
    }
    // ranas
    for (const F of FROG) {
      const dP = Math.hypot(pl.pos.x - F.bank.x, pl.pos.z - F.bank.z);
      if (F.st === 'bank') { F.g.visible = true; F.g.position.copy(F.bank); if (dP < 2.5) { F.st = 'jump'; F.t = 0; try { if (sndOk()) SND().panner && tone(900, 300, 0.12, 'triangle', 0.03, SND().panner(F.bank)); } catch (er) {} CU.add('rana'); }
        F.croak -= dt; if (F.croak < 0 && nk > 0.35 && sndOk()) { F.croak = rnd(1.2, 4); const pan = SND().panner(F.bank); for (let k = 0; k < 3; k++) tone(rnd(160, 220), 120, 0.09, 'sawtooth', 0.025, pan, SFX.ctx.currentTime + k * 0.12); } }
      else if (F.st === 'jump') { F.t += dt * 2; const u = Math.min(1, F.t); F.g.position.lerpVectors(F.bank, F.water, u); F.g.position.y = LY + Math.sin(u * Math.PI) * 0.4; if (u >= 1) { F.st = 'gone'; F.t = rnd(6, 10); F.g.visible = false; try { puff(F.water, 3, 0.2); } catch (er) {} } }
      else { F.t -= dt; if (F.t < 0 && dP > 4) F.st = 'bank'; }
    }
    // peces
    const P = HM_ARROYO.pts;
    for (const f of FISH) { const i = f.u * (P.length - 1), a = P[Math.floor(i)], b = P[Math.min(P.length - 1, Math.floor(i) + 1)], k = i % 1, x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k);
      const dP = Math.hypot(pl.pos.x - x, pl.pos.z - z); if (dP < 2 && f.flee <= 0) { f.flee = 1; if (dP < 3) CU.add('pez'); } f.flee = Math.max(0, f.flee - dt);
      f.u = (f.u + (f.sp + f.flee * 0.03) * dt * (f.off > 0 ? 1 : -1) + 1) % 1; const d = V(b.x - a.x, 0, b.z - a.z).normalize();
      f.m.position.set(x + -d.z * f.off * 0.8, LY + 0.012, z + d.x * f.off * 0.8); f.m.rotation.y = Math.atan2(d.x, d.z) + (f.off > 0 ? 0 : Math.PI) + Math.sin(now * 8 + f.u * 40) * 0.25; f.m.visible = sea !== 'invierno' || C.snowK < 0.5; }
    // abejas (primavera y verano, de día, cerca de las flores)
    const beeOn = dk > 0.5 && (sea === 'primavera' || sea === 'verano') && C.rainK < 0.3;
    let nearBee = null, nb = 1e9;
    for (const B of BEE) { B.g.visible = beeOn; if (!beeOn) continue; if (B.p.distanceTo(B.tg) < 0.15 || !B.tg.lengthSq()) B.tg.set(pl.pos.x + rnd(-9, 9), LY + rnd(0.3, 0.7), pl.pos.z + rnd(-9, 9));
      const d = B.tg.clone().sub(B.p); B.p.addScaledVector(d.normalize(), Math.min(d.length(), 1.8 * dt)); B.p.y += Math.sin(now * 13 + B.ph) * 0.004; B.g.position.copy(B.p); B.g.rotation.y = Math.atan2(d.x, d.z); const dd = B.p.distanceTo(pl.pos); if (dd < nb) { nb = dd; nearBee = B; } }
    if (beeOn && nb < 6) CU.add('abeja');
    buzz(beeOn && nearBee ? nearBee.p : null, nb);
    // zorro al amanecer
    if (FOX) { const F = FOX, h = C.hour;
      if (F.st === 'off') { F.g.visible = false; if (h > 5.6 && h < 8 && F.day !== C.days) { F.day = C.days; F.st = 'in'; const a = rnd(0, 6.3); F.p.set(cx + Math.cos(a) * 38, LY, cz + Math.sin(a) * 38); const q = HM_ARROYO.near(V(cx, LY, cz)); F.tg.set(q.x + rnd(-3, 3), LY, q.z + 1.6); F.t = 0; } }
      else { F.g.visible = true; const dP = Math.hypot(pl.pos.x - F.p.x, pl.pos.z - F.p.z);
        if (F.st !== 'flee' && hs > 3 && dP < 12) { F.st = 'flee'; const a = Math.atan2(F.p.z - pl.pos.z, F.p.x - pl.pos.x); F.tg.set(cx + Math.cos(a) * 45, LY, cz + Math.sin(a) * 45); }
        let sp = F.st === 'flee' ? 7 : F.st === 'in' ? 1.8 : F.st === 'out' ? 1.6 : 0;
        if (F.st === 'in' && Math.hypot(F.p.x - F.tg.x, F.p.z - F.tg.z) < 0.3) { F.st = 'drink'; F.t = rnd(8, 14); }
        if (F.st === 'drink') { F.t -= dt; F.h.rotation.x = 0.6 + Math.sin(now * 3) * 0.1; if (dP < 6 && hs < 1.5) { F.h.rotation.x = 0; F.g.rotation.y = Math.atan2(pl.pos.x - F.p.x, pl.pos.z - F.p.z); F.calm += dt; if (F.calm > 3 && !F.saidCalm) { F.saidCalm = true; say('El zorro te mira con calma', '#ffcf9a'); CU.add('zorro'); reto('zorro'); } } if (F.t < 0) { F.st = 'out'; const a = rnd(0, 6.3); F.tg.set(cx + Math.cos(a) * 45, LY, cz + Math.sin(a) * 45); } }
        if (sp > 0) { const d = F.tg.clone().sub(F.p).setY(0), L = d.length(); if (L < 0.4) { if (F.st !== 'in') { F.st = 'off'; F.calm = 0; F.saidCalm = false; } } else { F.p.addScaledVector(d.normalize(), Math.min(L, sp * dt)); F.g.rotation.y = Math.atan2(d.x, d.z); F.h.rotation.x = 0; } F.legs.forEach((L2, i) => L2.rotation.x = Math.sin(now * sp * 3 + i * Math.PI * (i % 3 ? 1 : 0)) * 0.5); }
        if (dP < 14) CU.add('zorro'); F.g.position.set(F.p.x, LY, F.p.z); } }
    // 65 · confianza: los que confían se acercan cuando te quedas quieto
    try { const A = VA(); const sq = A.SQ(); if (sq && TR.ardilla >= 3 && sq.st === 'wander' && hs < 0.3 && Math.random() < dt * 0.3) sq.tg = pl.pos.clone().add(V(rnd(-1, 1), 0, rnd(-1, 1))).setY(sq.p.y); if (TR.pajaro >= 3) for (const B of A.BIRDS) if (B.ground && !B.sleep && B.st === 'perch' && hs < 0.3 && Math.random() < dt * 0.15) B.perch.copy(pl.pos).add(V(rnd(-1.5, 1.5), 0, rnd(-1.5, 1.5))).setY(LY); } catch (er) {}
    // cuaderno: lo que se ve
    try { const A = VA(); for (const B of A.BUT) if (B.g.visible && B.g.position.distanceTo(pl.pos) < 4) { CU.add('mariposa'); break; } for (const F of A.FLY) if (F.s.visible && F.s.material.opacity > 0.3 && F.s.position.distanceTo(pl.pos) < 4) { CU.add('luciernaga'); break; } for (const B of A.BIRDS) if (B.g.position.distanceTo(pl.pos) < 5) { CU.add('pajaro'); break; } const sq = A.SQ(); if (sq && sq.g.visible && sq.p.distanceTo(pl.pos) < 6) CU.add('ardilla'); if (hs > 1.2) CU.add('saltamontes'); } catch (er) {}
    CU.add(sea); if (['lluvia', 'tormenta', 'nieve', 'niebla'].includes(C.weather)) CU.add(C.weather);
  }
  const BZ = { src: null };
  function buzz(p, d) { if (!sndOk()) return; try { if (p && d < 10) { if (!BZ.src) { const c = SFX.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 230; o2.frequency.value = 7; const lf = c.createGain(); lf.gain.value = 18; o2.connect(lf); lf.connect(o.frequency); g.gain.value = 0; const pan = SND().panner(p); o.connect(g); g.connect(pan); o.start(); o2.start(); Object.assign(BZ, { src: o, o2, g, pan }); }
      try { BZ.pan.positionX.value = p.x; BZ.pan.positionY.value = p.y; BZ.pan.positionZ.value = p.z; } catch (e) {} BZ.g.gain.setTargetAtTime(0.012, SFX.ctx.currentTime, 0.2); } else if (BZ.src) { BZ.g.gain.setTargetAtTime(0, SFX.ctx.currentTime, 0.2); if (d > 14) { const s = BZ; setTimeout(() => { try { s.src.stop(); s.o2.stop(); } catch (e) {} }, 600); BZ.src = null; } } } catch (e) {} }

  /* =============== el lugar =============== */
  const PLC = { wasLit: false, rainWas: 0, rbT: 0, devCd: 10 };
  function placeTick(dt, now) {
    const e = E(), C = CL(), W = self.HM_VIENTO, LY = e.LY, h = C.hour;
    // 55 · rocío
    const dew = h > 5 && h < 9 ? Math.sin(Math.PI * (h - 5) / 4) * (1 - C.rainK) : 0; X.dew.position.set(pl.pos.x, LY, pl.pos.z); X.dew.material.opacity = dew * (0.55 + 0.35 * Math.sin(now * 3)); X.dew.visible = dew > 0.02; if (dew > 0.3) CU.add('rocio');
    // 56 · arcoíris: al parar la lluvia, de día
    if (PLC.rainWas > 0.5 && C.rainK < 0.15 && (1 - C.night) > 0.6) PLC.rbT = 70; PLC.rainWas = Math.max(C.rainK * 0.999, C.rainK > 0.5 ? 1 : PLC.rainWas * Math.exp(-dt * 0.02)); if (C.rainK > 0.5) PLC.rainWas = 1;
    PLC.rbT = Math.max(0, PLC.rbT - dt); X.rainbow.material.opacity = Math.min(0.45, PLC.rbT / 10) * (1 - C.night); X.rainbow.visible = PLC.rbT > 0; X.rainbow.lookAt(camera.position.x, X.rainbow.position.y, camera.position.z); if (PLC.rbT > 0) CU.add('arcoiris');
    // 57 · remolino
    PLC.devCd -= dt; if (!DEV.on && PLC.devCd < 0 && W && W.gust > 0.5) { DEV.on = true; DEV.t = 7; DEV.p.set(e.EX - W.dir.x * 38 + rnd(-15, 15), LY, e.EZ - W.dir.z * 38 + rnd(-15, 15)); DEV.v.set(W.dir.x * 6, 0, W.dir.z * 6); PLC.devCd = rnd(25, 50); }
    if (DEV.on) { DEV.t -= dt; DEV.p.addScaledVector(DEV.v, dt); const k = Math.min(1, DEV.t, 7 - DEV.t); for (const L of DEV.parts) { L.a += dt * (5 - L.h); L.m.visible = true; L.m.position.set(DEV.p.x + Math.cos(L.a) * L.r * (0.5 + L.h * 0.35), LY + L.h * k, DEV.p.z + Math.sin(L.a) * L.r * (0.5 + L.h * 0.35)); L.m.rotation.set(L.a, L.a * 1.3, 0); }
      if (DEV.p.distanceTo(V(pl.pos.x, LY, pl.pos.z)) < 1.8) { pl.vel.x += DEV.v.x * dt * 2; pl.vel.z += DEV.v.z * dt * 2; CU.add('remolino'); try { e.dropLeaf(1); } catch (er) {} }
      if (DEV.t <= 0) { DEV.on = false; for (const L of DEV.parts) L.m.visible = false; } }
    // 58 · telarañas: con rocío o con el sol bajo
    const back = (h > 6 && h < 9) || (h > 16.5 && h < 19) ? 0.5 : 0; for (const w of WEB) w.material.opacity = Math.min(0.6, dew * 0.7 + back * (1 - C.night)) + 0.04;
    // 60 · cenizas cuando se apaga la fogata · caminos que más pisas
    const F = self.HM_FOGATA; if (F) { if (PLC.wasLit && !F.lit) { const a = { x: F.pos.x - e.EX, z: F.pos.z - e.EZ }; if (!SV.ash.some(o => Math.hypot(o.x - a.x, o.z - a.z) < 0.3)) { SV.ash.push(a); save(); ashMesh(a); } } PLC.wasLit = F.lit; }
    if (pl.ground && Math.hypot(pl.vel.x, pl.vel.z) > 0.5) { const i = Math.floor((pl.pos.x - e.EX + 40) / 2), j = Math.floor((pl.pos.z - e.EZ + 40) / 2); if (i >= 0 && j >= 0 && i < 40 && j < 40) { const k = i + ',' + j; SV.path[k] = Math.min(400, (SV.path[k] || 0) + dt * 2); } }
    PLC.pathT = (PLC.pathT || 0) - dt; if (PLC.pathT <= 0) { PLC.pathT = 8; pathDraw(); save(); }
  }
  // 59 · de noche el árbol susurra
  const NOCHE = ['…todavía recuerdo la luz…', '…no estás solo aquí…', '…la sombra tiene hambre, pero aquí no entra…', '…las raíces cantan bajo la tierra…'];
  self.HM_ONTOUCH = () => { const C = CL(); if (C.night < 0.5) return; say(NOCHE[Math.floor(Math.random() * NOCHE.length)], '#c9b8ff'); if (!sndOk()) return; try { const c = SFX.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = SFX.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1400, t + 0.6); f.frequency.linearRampToValueAtTime(500, t + 1.4); f.frequency.linearRampToValueAtTime(1100, t + 2.2); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6); s.connect(f); f.connect(g); g.connect(SFX.out || c.destination); s.start(t); s.stop(t + 2.7); } catch (e) {} };

  /* =============== el agua: piedras, beber, pescar, puente =============== */
  const W8 = { stones: [], fish: null, drink: 0, best: 0 }, DRINK = { rootY: -0.35, spX: 0.75, hdX: 0.3, knL: 0.9, knR: 0.9, thL: -0.6, thR: -0.6, shL: -0.9, shR: -0.9, elL: -0.6, elR: -0.6 };
  const stoneG = new T.CylinderGeometry(0.06, 0.07, 0.02, 8), stoneM = new T.MeshLambertMaterial({ color: 0x8a8580 });
  function bank() { if (!self.HM_ARROYO) return null; const q = HM_ARROYO.near(pl.pos); if (!q) return null; const d = Math.hypot(pl.pos.x - q.x, pl.pos.z - q.z); return d < 3.2 ? { q, d } : null; }
  function throwStone() { const f = V(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), p = pl.pos.clone().add(V(0, 1.0, 0)).addScaledVector(f, 0.4), m = new T.Mesh(stoneG, stoneM); m.position.copy(p); scene.add(m); W8.stones.push({ m, v: f.multiplyScalar(11).add(V(0, 2.2, 0)), n: 0, life: 6 }); try { AN.gest = { kind: 'throw', t: 0, dur: 0.62 }; } catch (e) {} }
  function stonesTick(dt) {
    const LY = E().LY;
    for (const S of W8.stones.slice()) { S.life -= dt; S.v.y -= 22 * dt; S.m.position.addScaledVector(S.v, dt); S.m.rotation.y += dt * 20;
      if (S.m.position.y <= LY + 0.03) { if (HM_ARROYO.inStream(S.m.position) && S.v.length() > 3 && S.n < 9) { S.n++; S.v.y = Math.abs(S.v.y) * 0.62; S.v.x *= 0.85; S.v.z *= 0.85; S.m.position.y = LY + 0.04; try { puff(S.m.position.clone(), 2, 0.15); if (self.HM_STEP) HM_STEP('agua'); } catch (e) {} }
        else { if (S.n >= 2) { say('¡' + S.n + ' saltos!'); reto('saltos', S.n); W8.best = Math.max(W8.best, S.n); } S.life = 0; } }
      if (S.life <= 0) { scene.remove(S.m); W8.stones.splice(W8.stones.indexOf(S), 1); } }
  }
  function fishTick(dt, now) {
    const Fh = W8.fish; if (!Fh) return; Fh.t += dt; const hand = V(); armR.wr.getWorldPosition(hand);
    const L = Fh.line, P = L.geometry.attributes.position; P.setXYZ(0, hand.x, hand.y, hand.z); const bob = Fh.p.clone(); bob.y += Fh.bite > 0 ? -0.06 : Math.sin(now * 3) * 0.01; P.setXYZ(1, bob.x, bob.y, bob.z); P.needsUpdate = true; Fh.bob.position.copy(bob);
    if (Fh.bite <= 0 && Fh.t > Fh.wait) { Fh.bite = 1.3; say('¡Pica! Toca ✋'); try { if (self.HM_STEP) HM_STEP('agua'); } catch (e) {} }
    if (Fh.bite > 0) { Fh.bite -= dt; if (Fh.bite <= 0) { say('Se escapó…'); Fh.t = 0; Fh.wait = rnd(3, 8); } }
    if (Math.hypot(pl.vel.x, pl.vel.z) > 1) endFish(false);
  }
  function startFish(q) { const f = V(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), p = q.clone().setY(E().LY + 0.04); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)); const line = new T.Line(g, new T.LineBasicMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.7 })); line.frustumCulled = false; scene.add(line);
    const bob = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), new T.MeshLambertMaterial({ color: 0xff4a3a })); scene.add(bob); W8.fish = { p, line, bob, t: 0, wait: rnd(3, 8), bite: 0 }; pl.face = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z); say('Esperando que pique…'); }
  function endFish(caught) { const Fh = W8.fish; if (!Fh) return; scene.remove(Fh.line); scene.remove(Fh.bob); W8.fish = null; if (caught) { say('¡Pescaste un pez! Lo devuelves al agua', '#9fd8ff'); CU.add('pesca'); CU.add('pez'); reto('pez'); try { puff(Fh.p, 4, 0.3); } catch (e) {} } }
  function bridgeMesh(b) {
    const e = E(), g = new T.Group(); g.position.set(e.EX + b.x, e.LY, e.EZ + b.z); g.rotation.y = b.a; scene.add(g); const wm = new T.MeshLambertMaterial({ color: 0x8a6440 });
    for (let i = 0; i < 5; i++) { const pl2 = new T.Mesh(new T.BoxGeometry(1.2, 0.08, 0.3), wm); pl2.position.set(0, 0.12, -1.6 + i * 0.8); pl2.castShadow = true; g.add(pl2); }
    for (const s of [-0.62, 0.62]) { const r = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 4, 6), wm); r.rotation.x = Math.PI / 2; r.position.set(s, 0.1, 0); g.add(r); }
    const c = Math.cos(b.a), s = Math.sin(b.a), hx = Math.abs(c) * 0.6 + Math.abs(s) * 2, hz = Math.abs(s) * 0.6 + Math.abs(c) * 2; const bx = { min: V(e.EX + b.x - hx, e.LY, e.EZ + b.z - hz), max: V(e.EX + b.x + hx, e.LY + 0.16, e.EZ + b.z + hz), id: 97000, lab: 1, esc: 1, inv: true }; boxes.push(bx);
  }

  /* =============== 66 · frasco de luciérnagas =============== */
  const JAR = { n: 0, light: null, spr: null };
  function jarTick() {
    if (JAR.n > 0 && !JAR.spr) { JAR.spr = glow(0xd8ff8a, 0.35, 1); armL.wr.add(JAR.spr); JAR.spr.position.set(0, -0.12, 0); JAR.light = new T.PointLight(0xc8ff7a, 0, 7, 1.6); armL.wr.add(JAR.light); }
    if (JAR.spr) { const k = Math.min(1, JAR.n / 3); JAR.spr.visible = JAR.n > 0; JAR.spr.material.opacity = 0.5 + 0.4 * Math.sin(performance.now() / 300) ; JAR.light.intensity = JAR.n > 0 ? k * 1.4 * (0.5 + CL().night) : 0; }
  }

  /* =============== acciones ✋ =============== */
  function regUso() {
    const U = self.HM_USO; if (!U || X.uso) return; X.uso = true;
    const busy = () => !!(self.HM_RIDE && HM_RIDE.k) || !!W8.fish;
    U.add({ test: () => { if (busy() || !pl.ground) return false; const b = bank(); return b && !HM_ARROYO.inStream(pl.pos) ? 1.6 + b.d * 0.1 : false; }, label: () => '🪨 Piedra al agua · mantén: pescar', act: long => { const b = bank(); if (!b) return; if (long) startFish(b.q); else throwStone(); } });
    U.add({ test: () => W8.fish ? 0 : false, label: () => W8.fish && W8.fish.bite > 0 ? '🎣 ¡Recoger!' : '🎣 Dejar de pescar', act: () => { const Fh = W8.fish; endFish(!!(Fh && Fh.bite > 0)); } });
    U.add({ test: () => !busy() && pl.ground && self.HM_ARROYO && HM_ARROYO.inStream(pl.pos) ? 1.2 : false, label: () => '💧 Beber agua', act: () => { W8.drink = 1.6; say('Agua fresca'); try { if (self.HM_STEP) HM_STEP('agua'); } catch (e) {} } });
    U.add({ test: () => { if (busy() || SV.bridge || !self.HM_INV) return false; const b = bank(); return b && b.d < 2.2 ? 1.9 : false; }, label: () => '🌉 Construir puente (' + Math.min(4, HM_INV.sticks) + '/4 palitos)',
      act: () => { if (HM_INV.sticks < 4) { say('Junta 4 palitos para el puente'); return; } const b = bank(), e = E(), P = HM_ARROYO.pts; let k = 0, bd = 1e9; P.forEach((q, i) => { const d = q.distanceTo(b.q); if (d < bd) { bd = d; k = i; } }); const a = P[Math.max(0, k - 1)], c = P[Math.min(P.length - 1, k + 1)], ang = Math.atan2(c.x - a.x, c.z - a.z) + Math.PI / 2;
        HM_INV.sticks -= 4; SV.bridge = { x: b.q.x - e.EX, z: b.q.z - e.EZ, a: ang }; save(); bridgeMesh(SV.bridge); say('Construiste un puente sobre el arroyo'); } });
    // 65 · dar fruto (con un fruto en la mano, cerca de la ardilla o de un pájaro)
    U.add({ test: () => { const A = VA(); if (!A || !A.HOLD.fruit || busy()) return false; const sq = A.SQ(); if (sq && sq.g.visible && sq.p.distanceTo(pl.pos) < 3.2) { X.feed = 'ardilla'; return 0.05; } for (const B of A.BIRDS) if (B.ground && B.g.position.distanceTo(pl.pos) < 3.2) { X.feed = 'pajaro'; X.feedB = B; return 0.05; } return false; },
      label: () => X.feed === 'ardilla' ? '🐿 Darle el fruto' : '🐦 Darle el fruto', act: () => { const A = VA(), m = A.HOLD.mesh; if (m && m.parent) m.parent.remove(m); A.HOLD.fruit = false; A.HOLD.mesh = null; TR[X.feed] = (TR[X.feed] || 0) + 1; save();
        say(TR[X.feed] >= 3 ? (X.feed === 'ardilla' ? 'La ardilla ya confía en ti' : 'Los pájaros ya confían en ti') : (X.feed === 'ardilla' ? 'La ardilla se acerca a comer… (' + TR[X.feed] + '/3)' : 'El pájaro picotea el fruto… (' + TR[X.feed] + '/3)'), '#ffe08a');
        try { if (X.feed === 'ardilla') { const sq = A.SQ(); sq.st = 'wander'; sq.tg = pl.pos.clone().setY(sq.p.y); sq.pause = 0; } else { X.feedB.perch.copy(pl.pos).add(V(0.6, 0, 0.6)).setY(E().LY); } } catch (e) {} } });
    // 66 · atrapar luciérnagas
    U.add({ test: () => { if (busy() || CL().night < 0.4) return false; const A = VA(); for (const F of A.FLY) if (F.s.visible && F.s.position.distanceTo(pl.pos.clone().add(V(0, 1.2, 0))) < 1.6) { X.ff = F; return 0.4; } return false; }, label: () => '🫙 Atrapar luciérnaga (' + JAR.n + ')', act: () => { const F = X.ff; if (!F) return; F.p.set(1e5, -1e5, 1e5); JAR.n = Math.min(9, JAR.n + 1); reto('luciernaga'); say(JAR.n >= 3 ? 'Tu frasco ya alumbra como linterna' : 'Luciérnagas en el frasco: ' + JAR.n); setTimeout(() => { try { const e = E(); F.p.set(e.EX + rnd(-10, 10), e.LY + 1.5, e.EZ + rnd(-10, 10)); } catch (er) {} }, 60000); } });
    U.add({ test: () => JAR.n > 0 && !busy() && CL().night < 0.3 ? 3.5 : false, label: () => '🫙 Soltar las luciérnagas', act: () => { JAR.n = 0; say('Las luciérnagas vuelven al pasto'); } });
  }

  /* =============== cada cuadro =============== */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      saveT -= dt; if (saveT > 0 && saveT < 0.9) { saveT = 0; try { localStorage.setItem('hm-esc2', JSON.stringify(SV)); } catch (e) {} }
      const e = E(); if (!e || !e.S.built) return; if (!X.built) build(); if (!X.built) return; regUso();
      const h = here(); for (const o of [X.dew, X.rainbow, X.pathIM]) if (o) o.visible = h && (o !== X.dew && o !== X.rainbow ? true : o.visible);
      if (!h) { buzz(null, 99); return; } if (paused()) return;
      const gdt = Math.min(0.05, dt) * (typeof SLOWM !== 'undefined' ? SLOWM.k : 1);
      animalsTick(gdt, now); placeTick(gdt, now); stonesTick(gdt); fishTick(gdt, now); jarTick();
      // 62 · beber: se agacha un momento
      W8.drink = Math.max(0, W8.drink - gdt); try { VA().addLayer('beber', DRINK, W8.drink > 0 ? 1 : 0, gdt, 6); } catch (er) {}
      // 67 · flores del cuaderno
      try { const cols = ['flor_amarilla', 'flor_rosada', 'flor_blanca', 'flor_lila', 'flor_naranja', 'flor_celeste']; if (pl.ground && CL().season !== 'invierno' && CL().night < 0.5 && Math.hypot(pl.pos.x - e.EX, pl.pos.z - e.EZ) < 34 && Math.random() < gdt * 0.2) CU.add(cols[Math.floor(Math.random() * cols.length)]); } catch (er) {}
      try { if (VA().SAVE.secret) CU.add('secreto'); } catch (er) {}
    } catch (er) { console.error('Vida 2', er); }
  };
  self.HM_VIDA2 = { SV, CU, TR, JAR, W8, FOX: () => FOX, OWL: () => OWL };
})();
} catch (e) { console.error('Vida 2', e); }
