try {   // Escenario 1 · suelo, sonido y cosas para hacer (28 nov 2026)
/* D · 21 huellas que se borran (más marcadas con barro o nieve) · 22 pasto que queda aplastado donde caes, te sientas o te acuestas
       · 23 flores que se abren de día y se cierran de noche (y se apartan al pasar) · 24 piedritas que se patean · 25 un arroyo que cruza
       el llano (el agua te frena un poco y salpica; hojas que flotan) y lomas en el horizonte (47) · 26 polvo al aterrizar y al derrapar
       · 27 las hojas del suelo se levantan al correr por encima (en otoño quedan más rato).
   E · 28 pasos según el suelo (pasto, barro, nieve, madera, agua) · 29 hojas que susurran con las ráfagas, crujidos al colgarte, golpe sordo
       contra el tronco · 30 sonido 3D (pájaros y arroyo suenan desde donde están: self.HM_SND3D) · 31 música suave que cambia: de noche
       más íntima, y se suma una campanita si subes al árbol o descansas a la sombra (se apaga en 🌦).
   G · 38 un tronco caído que rueda · 39 una pirámide de cajitas para derribar (lanzando frutos o pateando) · 40 fogata: ✋ recoger palitos,
       con 3 ✋ encender (luz, chispas, humo que sigue el viento; la lluvia la apaga) · 41 marcar la corteza (mantén ✋ en el árbol; se guarda)
       · 42 plantar semillas (del hueco o de los frutos): crecen con el tiempo real y se guardan.
   Todo se guarda en hm-esc (46). */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const say = (t, c) => { try { flash(t, c || '#b8e39a'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const E = () => self.HM_ESC, CL = () => self.HM_CLIMA || { night: 0, season: 'verano', wet: 0, snowK: 0, rainK: 0, CFG: { musica: true } };
  const here = () => { const e = E(); return !!(e && e.S.built && inLab() && e.inside()); };
  const paused = () => !!(self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on);
  const VA = () => self.HM_VIDA_ARBOL;
  const USO = () => self.HM_USO;
  const softTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();

  /* =============== 30 · sonido 3D =============== */
  const SND = self.HM_SND3D = {
    ready: () => !!(SFX.on && SFX.ctx),
    panner(p) { const c = SFX.ctx, n = c.createPanner(); n.panningModel = 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = 2; n.maxDistance = 60; n.rolloffFactor = 1.2; try { n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; } catch (e) { n.setPosition(p.x, p.y, p.z); } n.connect(SFX.out || c.destination); return n; },
    listen() { try { const c = SFX.ctx, L = c.listener, p = camera.position, f = V(0, 0, -1).applyQuaternion(camera.quaternion), u = V(0, 1, 0).applyQuaternion(camera.quaternion);
      if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); } } catch (e) {} }
  };
  function noiseBurst(dest, type, freq, q, gain, len, t0) { const c = SFX.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); t0 = t0 || c.currentTime; s.buffer = SFX.noise; s.playbackRate.value = rnd(0.9, 1.2); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.8; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, len * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); s.connect(f); f.connect(g); g.connect(dest || SFX.out || c.destination); s.start(t0); s.stop(t0 + len + 0.05); }
  // 28 · pasos según el suelo
  function stepSound(kind) {
    if (!SND.ready() || !SFX.noise) return; const c = SFX.ctx, t = c.currentTime;
    if (kind === 'pasto') noiseBurst(null, 'bandpass', rnd(2200, 3200), 0.7, 0.05, 0.09);
    else if (kind === 'barro') { noiseBurst(null, 'lowpass', 520, 1.2, 0.08, 0.12); noiseBurst(null, 'bandpass', 900, 4, 0.03, 0.08, t + 0.03); }
    else if (kind === 'nieve') { noiseBurst(null, 'bandpass', 1700, 1.5, 0.05, 0.07); noiseBurst(null, 'bandpass', 2100, 1.5, 0.04, 0.06, t + 0.05); }
    else if (kind === 'madera') { noiseBurst(null, 'lowpass', 320, 2, 0.1, 0.1); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 190; g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(g); g.connect(SFX.out || c.destination); o.start(t); o.stop(t + 0.1); }
    else if (kind === 'agua') { noiseBurst(null, 'bandpass', rnd(900, 1400), 1.1, 0.09, 0.18); noiseBurst(null, 'highpass', 2500, 0.7, 0.03, 0.12, t + 0.02); }
  }

  /* =============== montar =============== */
  const X = { built: false, sticks: 0, spawned: false, huellas: false };   // huellas apagadas (28 nov 2026: el usuario no quiere marcas detrás del personaje)
  let stream = null;
  function build() {
    const e = E(); if (!e || !e.S.built || X.built) return; X.built = true;
    const cx = e.EX, cz = e.EZ, LY = e.LY;
    // 21 · huellas
    const ftTex = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,1)'; g.beginPath(); g.ellipse(16, 22, 10, 18, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(16, 52, 8, 10, 0, 0, 6.3); g.fill(); return new T.CanvasTexture(c); })();
    X.prints = []; for (let i = 0; i < 60; i++) { const m = new T.Mesh(new T.PlaneGeometry(0.11, 0.25), new T.MeshBasicMaterial({ map: ftTex, color: 0x2a2014, transparent: true, opacity: 0, depthWrite: false })); m.rotation.order = 'YXZ'; m.visible = false; scene.add(m); X.prints.push({ m, t: 0, k: 0 }); }
    // 23 · flores (cabeza que abre y cierra + tallo), con el mismo empuje del pasto (uP)
    const N = 260, hg = new T.IcosahedronGeometry(0.055, 0), sg = new T.CylinderGeometry(0.006, 0.008, 0.28, 3); sg.translate(0, 0.14, 0);
    const push = m => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, e.GU); sh.vertexShader = 'uniform vec3 uP; uniform vec3 uW; uniform float uK; uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ip = vec3(0.0);
        #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xyz;
        #endif
        vec2 dp = ip.xz - uP.xz; float dl = length(dp); float pu = 1.0 - smoothstep(0.1, 0.8, dl); float hh = clamp(position.y / 0.3 + 0.6, 0.0, 1.2);
        if (dl > 0.001) transformed.xz += dp / dl * pu * hh * 0.18; transformed.xz += uW.xz * (0.03 + uK * 0.05) * hh * (0.7 + 0.3 * sin(uT * 2.0 + ip.x)); }`); }; m.customProgramCacheKey = () => 'hmflor'; return m; };
    X.fHead = new T.InstancedMesh(hg, push(new T.MeshLambertMaterial({ color: 0xffffff })), N); X.fStem = new T.InstancedMesh(sg, push(new T.MeshLambertMaterial({ color: 0x5f8a3a })), N);
    X.fPos = []; const cols = [0xffe04a, 0xff7ab6, 0xffffff, 0xa98cff, 0xff8a3d, 0x7ad0ff];
    for (let i = 0; i < N; i++) { const a = rnd(0, 6.3), r = 3 + Math.pow(Math.random(), 0.8) * 32; const p = V(cx + Math.cos(a) * r, LY, cz + Math.sin(a) * r); X.fPos.push(p); X.fHead.setColorAt(i, new T.Color(cols[i % cols.length])); }
    X.fHead.frustumCulled = X.fStem.frustumCulled = false; scene.add(X.fHead, X.fStem); X.fOpen = -1; flowersSet(1, 'primavera');
    // 25 · arroyo (agua que corre) que cruza el llano
    { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, x = cx - 38 + u * 76; pts.push(V(x, LY + 0.035, cz + 20 + Math.sin(u * 6.5) * 6 + Math.sin(u * 2.1 + 1) * 4)); }
      const wTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#7fb4d8'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); const y = i * 8 + 4; g.moveTo(0, y); for (let x = 0; x <= 64; x += 8) g.lineTo(x, y + Math.sin(x * 0.3 + i) * 2); g.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 30); return t; })();
      const pos = [], uv = [], idx = [], W = 1.25; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = b.clone().sub(a).normalize(), n = V(-d.z, 0, d.x); const p = pts[i]; pos.push(p.x + n.x * W, p.y, p.z + n.z * W, p.x - n.x * W, p.y, p.z - n.z * W); uv.push(0, i / 40, 1, i / 40); if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: wTex, color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false, side: T.DoubleSide })); scene.add(m);
      const bank = new T.Mesh(g.clone(), new T.MeshBasicMaterial({ color: 0x5a4a36, transparent: true, opacity: 0.5, depthWrite: false })); bank.scale.set(1, 1, 1); bank.position.y = -0.008; scene.add(bank);
      stream = { m, pts, W, tex: wTex, float: [] };
      for (let i = 0; i < 6; i++) { const f = new T.Mesh(new T.PlaneGeometry(0.16, 0.1), new T.MeshLambertMaterial({ color: e.leafCols[i % 4], side: T.DoubleSide })); f.rotation.x = -Math.PI / 2; scene.add(f); stream.float.push({ m: f, u: Math.random() }); } }
    // 40 · fogata (anillo de piedras)
    { const fp = V(cx + 6, LY, cz + 8); X.fire = { pos: fp, lit: false, t: 0, parts: [], smoke: [] }; self.HM_FOGATA = X.fire;
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, s = new T.Mesh(new T.IcosahedronGeometry(rnd(0.1, 0.15), 0), new T.MeshLambertMaterial({ color: 0x8a8580, flatShading: true })); s.position.set(fp.x + Math.cos(a) * 0.55, LY + 0.06, fp.z + Math.sin(a) * 0.55); scene.add(s); }
      X.fire.logs = new T.Group(); X.fire.logs.position.copy(fp); scene.add(X.fire.logs); X.fire.logs.visible = false;
      for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.6, 6), new T.MeshLambertMaterial({ color: 0x5a3d2a })); l.rotation.z = Math.PI / 2 - 0.35; l.rotation.y = i * 2.1; l.position.y = 0.12; X.fire.logs.add(l); }
      for (let i = 0; i < 4; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: [0xffb347, 0xff7a2a, 0xffe08a, 0xff5a1a][i], transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); scene.add(s); X.fire.parts.push(s); }
      for (let i = 0; i < 14; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0x777777, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); X.fire.smoke.push({ s, t: Math.random(), p: V() }); }
      X.fire.light = new T.PointLight(0xff9a4a, 0, 11, 1.6); X.fire.light.position.set(fp.x, LY + 0.8, fp.z); scene.add(X.fire.light); }
    // 41 · marcas guardadas en la corteza
    const S = VA() && VA().SAVE; if (S) { for (const mk of S.marks || []) addMark(mk, true); for (const p of S.plants || []) plantMesh(p); }
  }
  function flowersSet(openK, season) {
    const n = { primavera: 260, verano: 170, otono: 60, invierno: 0 }[season] || 170, M4 = new T.Matrix4(), q = new T.Quaternion(), s = V();
    for (let i = 0; i < X.fPos.length; i++) { const p = X.fPos[i]; s.setScalar(0.35 + 0.65 * openK); M4.compose(V(p.x, p.y + 0.3, p.z), q, s); X.fHead.setMatrixAt(i, M4); s.setScalar(1); M4.compose(p, q, s); X.fStem.setMatrixAt(i, M4); }
    X.fHead.count = X.fStem.count = Math.floor(n * (self.HM_LITE ? 0.5 : 1)); X.fHead.instanceMatrix.needsUpdate = X.fStem.instanceMatrix.needsUpdate = true; if (X.fHead.instanceColor) X.fHead.instanceColor.needsUpdate = true;
  }
  function inStream(p) { if (!stream) return false; for (let i = 0; i < stream.pts.length - 1; i++) { const a = stream.pts[i], b = stream.pts[i + 1], ab = b.clone().sub(a), t = cl((p.x - a.x) * ab.x + (p.z - a.z) * ab.z, 0, ab.x * ab.x + ab.z * ab.z) / (ab.x * ab.x + ab.z * ab.z || 1); const x = a.x + ab.x * t, z = a.z + ab.z * t; if (Math.hypot(p.x - x, p.z - z) < stream.W) return true; } return false; }
  function streamNear(p) { let best = null, bd = 1e9; for (const q of stream.pts) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } } return best; }
  self.HM_ARROYO = { inStream: p => inStream(p), near: p => streamNear(p), get pts() { return stream ? stream.pts : []; } };
  self.HM_INV = { get sticks() { return X.sticks; }, set sticks(v) { X.sticks = v; } };
  self.HM_STEP = k => stepSound(k);
  function surface() {
    const e = E(), C = CL(); if (pl.pos.y > e.LY + 0.25) return 'madera';
    if (inStream(pl.pos)) return 'agua';
    try { for (const m of self.HM_CHARCOS || []) if (m.visible && m.material.opacity > 0.2 && Math.hypot(pl.pos.x - m.position.x, pl.pos.z - m.position.z) < 1.1) return 'agua'; } catch (er) {}
    if (C.snowK > 0.35) return 'nieve'; if (C.wet > 0.35) return 'barro'; return 'pasto';
  }

  /* =============== cosas físicas del lugar (24 · 38 · 39 · palitos de 40) =============== */
  function spawnPlace() {
    const F = self.HM_FIS3, e = E(); if (!F || !F.F.world) return false; const cx = e.EX, cz = e.EZ, LY = e.LY;
    for (let i = 0; i < 14; i++) { const a = rnd(0, 6.3), r = rnd(4, 26); F.spawn('piedrita', V(cx + Math.cos(a) * r, LY + 0.2, cz + Math.sin(a) * r)); }
    const qz = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2); F.spawn('tronco', V(cx + 10, LY + 0.4, cz - 4), null, qz);
    const bx = cx - 9, bz = cz + 5; [[-0.52, 0], [0, 0], [0.52, 0], [-0.26, 1], [0.26, 1], [0, 2]].forEach(([x, row]) => F.spawn('cajita', V(bx + x, LY + 0.26 + row * 0.5, bz), null, new T.Quaternion()));
    for (let i = 0; i < 7; i++) { const a = rnd(0, 6.3), r = rnd(5, 22); F.spawn('palito', V(cx + Math.cos(a) * r, LY + 0.15, cz + Math.sin(a) * r)); }
    return true;
  }

  /* =============== 41 · marcas en la corteza =============== */
  const GLY = [g => { g.beginPath(); for (let a = 0; a < 12; a += 0.2) { const r = a * 2.2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.stroke(); },
    g => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; g.lineTo(32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24); } g.closePath(); g.stroke(); },
    g => { g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 58); g.moveTo(14, 20); g.lineTo(32, 34); g.lineTo(50, 20); g.moveTo(18, 46); g.lineTo(46, 46); g.stroke(); },
    g => { g.beginPath(); g.arc(32, 32, 22, 0, 6.3); g.moveTo(32, 14); g.lineTo(32, 50); g.moveTo(14, 32); g.lineTo(50, 32); g.stroke(); }];
  const markTex = GLY.map(f => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = 'rgba(40,24,14,.95)'; g.lineWidth = 5; g.lineCap = 'round'; f(g); return new T.CanvasTexture(c); });
  function addMark(mk, quiet) {
    const e = E(), m = new T.Mesh(new T.PlaneGeometry(0.32, 0.32), new T.MeshBasicMaterial({ map: markTex[mk.k % markTex.length], transparent: true, depthWrite: false }));
    const r = 0.66 - (mk.y - 0) * 0.016; m.position.set(e.EX + Math.sin(mk.a) * r, e.LY + mk.y, e.EZ + Math.cos(mk.a) * r); m.rotation.y = mk.a; scene.add(m); if (!quiet) say('Dejaste tu marca en el árbol', '#e8c79a');
  }
  self.HM_MARCAR = () => { const e = E(), S = VA().SAVE, a = Math.atan2(pl.pos.x - e.EX, pl.pos.z - e.EZ), mk = { a, y: cl(pl.pos.y - e.LY + 1.35, 0.6, 2.2), k: Math.floor(Math.random() * GLY.length) }; S.marks = (S.marks || []).concat([mk]).slice(-8); VA().save(); addMark(mk); try { stepSound('madera'); } catch (er) {} };

  /* =============== 42 · plantar =============== */
  const PL = [];
  function plantMesh(p) { const e = E(), g = new T.Group(); g.position.set(e.EX + p.x, e.LY, e.EZ + p.z); scene.add(g); PL.push({ p, g, stage: -1 }); }
  function plantTick() {
    for (const P of PL) {
      const min = (Date.now() - P.p.t) / 60000, st = min < 2 ? 0 : min < 10 ? 1 : min < 30 ? 2 : 3; if (st === P.stage) continue; P.stage = st;
      while (P.g.children.length) P.g.remove(P.g.children[0]);
      const bark = new T.MeshLambertMaterial({ color: 0x6b4a33 }), leaf = new T.MeshLambertMaterial({ color: 0x6aa84f, flatShading: true });
      if (st === 0) { const s = new T.Mesh(new T.ConeGeometry(0.04, 0.16, 4), leaf); s.position.y = 0.08; P.g.add(s); const d = new T.Mesh(new T.CircleGeometry(0.2, 10), new T.MeshBasicMaterial({ color: 0x4a3a28 })); d.rotation.x = -Math.PI / 2; d.position.y = 0.01; P.g.add(d); }
      else { const H = [0, 0.6, 1.4, 3][st], t = new T.Mesh(new T.CylinderGeometry(0.02 + st * 0.04, 0.04 + st * 0.06, H, 6), bark); t.position.y = H / 2; P.g.add(t); const c = new T.Mesh(new T.IcosahedronGeometry(0.18 + st * 0.35, 1), leaf); c.position.y = H + 0.1 + st * 0.15; c.castShadow = true; P.g.add(c); }
    }
  }

  /* =============== 31 · música =============== */
  const MU = { on: false, g: null, osc: [], bellT: 0, chordT: 0, ci: 0 };
  const PROG_D = [[293.7, 370, 440], [246.9, 293.7, 370], [196, 246.9, 293.7], [220, 277.2, 329.6]], PROG_N = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 196, 246.9]];
  function musicTick(dt, layer) {
    const want = here() && CL().CFG && CL().CFG.musica && SND.ready();
    if (want && !MU.on) { try { const c = SFX.ctx; MU.g = c.createGain(); MU.g.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; MU.g.connect(lp); lp.connect(SFX.out || c.destination); MU.osc = [0, 1, 2].map(() => { const o = c.createOscillator(); o.type = 'sine'; o.connect(MU.g); o.start(); return o; }); MU.on = true; MU.chordT = 0; } catch (e) {} }
    if (!want && MU.on) { try { MU.g.gain.setTargetAtTime(0, SFX.ctx.currentTime, 0.4); const o = MU.osc; setTimeout(() => o.forEach(x => { try { x.stop(); } catch (e) {} }), 1500); } catch (e) {} MU.on = false; return; }
    if (!MU.on) return; const c = SFX.ctx, n = CL().night;
    MU.chordT -= dt; if (MU.chordT <= 0) { MU.chordT = 8; MU.ci = (MU.ci + 1) % 4; const ch = (n > 0.5 ? PROG_N : PROG_D)[MU.ci]; MU.osc.forEach((o, i) => o.frequency.setTargetAtTime(ch[i] / 2, c.currentTime, 1.2)); }
    MU.g.gain.setTargetAtTime(n > 0.5 ? 0.018 : 0.026, c.currentTime, 1.5);
    if (layer) { MU.bellT -= dt; if (MU.bellT <= 0) { MU.bellT = rnd(0.5, 1.1); const ch = (n > 0.5 ? PROG_N : PROG_D)[MU.ci], f = ch[Math.floor(Math.random() * 3)] * (Math.random() < 0.5 ? 2 : 4), o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.025, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); o.connect(g); g.connect(SFX.out || c.destination); o.start(t); o.stop(t + 1.5); } }
  }

  /* =============== 29 · susurro de hojas y arroyo (bucles) =============== */
  const LOOP = { rus: null, brook: null };
  function loopStart(kind) { try { const c = SFX.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SFX.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = kind === 'rus' ? 3200 : 700; f.Q.value = kind === 'rus' ? 0.6 : 1.4; g.gain.value = 0; s.connect(f); f.connect(g);
      let pan = null; if (kind === 'brook') { pan = SND.panner(V()); g.connect(pan); } else g.connect(SFX.out || c.destination); s.start(); return { s, f, g, pan }; } catch (e) { return null; } }
  function loopsTick(now) {
    if (!SND.ready() || !SFX.noise) return; const c = SFX.ctx, e = E(), W = self.HM_VIENTO, here0 = here();
    if (here0 && !LOOP.rus) { LOOP.rus = loopStart('rus'); LOOP.brook = loopStart('brook'); }
    if (!here0 && LOOP.rus) { for (const k of ['rus', 'brook']) { try { LOOP[k].s.stop(); } catch (er) {} LOOP[k] = null; } return; }
    if (!LOOP.rus) return;
    const d = Math.hypot(pl.pos.x - e.EX, pl.pos.z - e.EZ), near = cl(1 - d / 18, 0, 1), sea = CL().season;
    LOOP.rus.g.gain.setTargetAtTime((W ? 0.01 + W.gust * 0.05 : 0.02) * near * (sea === 'invierno' ? 0.3 : 1), c.currentTime, 0.3);
    if (LOOP.brook && stream) { const q = streamNear(pl.pos); try { LOOP.brook.pan.positionX.value = q.x; LOOP.brook.pan.positionY.value = q.y; LOOP.brook.pan.positionZ.value = q.z; } catch (er) {} LOOP.brook.g.gain.setTargetAtTime(0.06 + 0.02 * Math.sin(now * 1.7), c.currentTime, 0.2); LOOP.brook.f.frequency.setTargetAtTime(650 + 150 * Math.sin(now * 2.3), c.currentTime, 0.1); }
  }

  /* =============== cada cuadro =============== */
  const ST = { dist: 0, side: 1, wasG: true, maxY: 0, shake0: 0, creakT: 0, crackT: 0, flat: [] };
  function tick(dt, now) {
    const e = E(), C = CL(), cx = e.EX, cz = e.EZ, LY = e.LY, hs = Math.hypot(pl.vel.x, pl.vel.z), sf = surface();
    // 21 · 28 · huellas y pasos
    if (pl.ground && hs > 0.4 && (pl.state === 'run' || pl.state === 'idle')) { ST.dist += hs * dt; const stride = cl(0.55 + hs * 0.06, 0.6, 1.1);
      if (ST.dist > stride) { ST.dist = 0; ST.side = -ST.side; stepSound(sf);
        if (X.huellas && sf !== 'madera' && sf !== 'agua') { const P = X.prints.find(o => o.t <= 0) || X.prints[0], f = V(pl.vel.x, 0, pl.vel.z).normalize(), r = V(f.z, 0, -f.x); P.m.position.set(pl.pos.x + r.x * 0.11 * ST.side, LY + 0.015, pl.pos.z + r.z * 0.11 * ST.side); P.m.rotation.set(-Math.PI / 2, Math.atan2(f.x, f.z), 0); P.t = 25; P.k = sf === 'nieve' ? 0.6 : sf === 'barro' ? 0.45 : 0.16; P.m.visible = true; P.m.material.color.setHex(sf === 'nieve' ? 0x8a96a8 : 0x2a2014); }
        if (sf === 'agua') try { puff(pl.pos.clone().add(V(0, 0.05, 0)), 3, 0.35); } catch (er) {} } }
    for (const P of X.prints) { if (P.t <= 0) continue; P.t -= dt; P.m.material.opacity = P.k * cl(P.t / 8, 0, 1); if (P.t <= 0) P.m.visible = false; }
    // 25 · el agua frena un poco
    if (sf === 'agua' && pl.ground && inStream(pl.pos)) { pl.vel.x *= 1 - 1.6 * dt; pl.vel.z *= 1 - 1.6 * dt; }
    if (stream) { stream.tex.offset.y -= dt * 0.6; for (const f of stream.float) { f.u = (f.u + dt * 0.008) % 1; const i = f.u * (stream.pts.length - 1), a = stream.pts[Math.floor(i)], b = stream.pts[Math.min(stream.pts.length - 1, Math.floor(i) + 1)], k = i % 1; f.m.position.set(lerp(a.x, b.x, k), LY + 0.05, lerp(a.z, b.z, k) + Math.sin(now + f.u * 30) * 0.4); f.m.rotation.z = now * 0.3 + f.u * 10; } }
    // 26 · polvo al aterrizar y al derrapar · 22 · pasto aplastado al caer
    if (!ST.wasG && pl.ground) { const drop = ST.maxY - pl.pos.y; if (drop > 0.8) { try { puff(pl.pos, Math.min(10, 2 + Math.round(drop * 2)), 0.7); } catch (er) {} flat(pl.pos.x, pl.pos.z, 0.6 + Math.min(0.8, drop * 0.12), 1); } }
    ST.wasG = pl.ground; ST.maxY = pl.ground ? pl.pos.y : Math.max(ST.maxY, pl.pos.y);
    if (pl.state === 'skid' && Math.random() < 0.6) try { puff(pl.pos, 1, 0.3); } catch (er) {}
    const R = self.HM_RIDE; if (R && (R.k === 'acostado' || R.k === 'sentado')) flat(pl.pos.x, pl.pos.z, R.k === 'acostado' ? 1.1 : 0.7, 1, true);
    { const U = e.GU && e.GU.uF && e.GU.uF.value; if (U) for (let i = 0; i < 6; i++) { const F = ST.flat[i]; if (!F) { U[i].w = 0; continue; } F.k = F.hold ? F.k : Math.max(0, F.k - dt / 25); F.hold = false; U[i].set(F.x, F.z, F.r, F.k); } }
    // 27 · hojas del suelo que se levantan al correr (en otoño quedan más rato)
    try { for (const L of e.LEAVES) { if (L.rest <= 0) continue; if (C.season === 'otono') { L.hold = (L.hold || 0) + dt; if (L.hold < 30) L.rest = Math.max(L.rest, 1.5); } const d = Math.hypot(L.m.position.x - pl.pos.x, L.m.position.z - pl.pos.z); if (hs > 3.2 && d < 1.2) { L.rest = 0; L.hold = 0; L.life = 3; L.v.set(pl.vel.x * 0.3 + rnd(-1, 1), rnd(2, 3.5), pl.vel.z * 0.3 + rnd(-1, 1)); L.m.position.y += 0.1; L.m.material.opacity = 1; } } } catch (er) {}
    // 23 · flores: abren de día, cierran de noche
    { const op = Math.round((1 - C.night) * 10) / 10, key = op + C.season; if (key !== X.fKey) { X.fKey = key; flowersSet(op, C.season); } }
    // 29 · crujido al colgarte, golpe sordo contra el tronco
    const hang = pl.state === 'colgado' || (R && (R.k === 'columpio' || R.k === 'cuerda'));
    ST.creakT -= dt; if (hang && ST.creakT <= 0 && SND.ready()) { ST.creakT = rnd(0.8, 1.8); try { const c = SFX.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(rnd(90, 130), t); o.frequency.linearRampToValueAtTime(rnd(70, 110), t + 0.35); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 400; o.connect(f); f.connect(g); g.connect(SFX.out || c.destination); o.start(t); o.stop(t + 0.45); } catch (er) {} }
    const sh = e.S.shake || 0; if (sh - ST.shake0 > 0.3 && Math.hypot(pl.pos.x - cx, pl.pos.z - cz) < 2 && SND.ready()) try { noiseBurst(null, 'lowpass', 140, 1.5, 0.18, 0.25); } catch (er) {} ST.shake0 = sh;
    // 40 · fogata
    fireTick(dt, now);
    // 31 · música (campanita arriba del árbol o descansando a la sombra)
    musicTick(dt, pl.pos.y > LY + 3 || (R && (R.k === 'sentado' || R.k === 'acostado')));
  }
  function flat(x, z, r, k, hold) {
    let F = ST.flat.find(f => f && Math.hypot(f.x - x, f.z - z) < r * 0.6); if (!F) { let i = ST.flat.length < 6 ? ST.flat.length : ST.flat.reduce((m, f, j) => f.k < ST.flat[m].k ? j : m, 0); F = ST.flat[i] = { x, z, r, k: 0 }; }
    F.x = x; F.z = z; F.r = Math.max(F.r, r); F.k = Math.max(F.k, k); if (hold) F.hold = true;
  }
  function fireTick(dt, now) {
    const F = X.fire; if (!F) return; const C = CL(), W = self.HM_VIENTO;
    if (F.lit) { F.t -= dt; if (C.rainK > 0.6) { F.lit = false; say('La lluvia apagó la fogata'); } else if (F.t <= 0) { F.lit = false; say('La fogata se apagó'); } }
    const k = F.lit ? Math.min(1, F.t / 4) : 0; F.logs.visible = F.lit || F.t > -30;
    F.parts.forEach((s, i) => { s.position.set(F.pos.x + Math.sin(now * 7 + i) * 0.06, F.pos.y + 0.25 + i * 0.12 + Math.sin(now * 11 + i * 2) * 0.05, F.pos.z + Math.cos(now * 6 + i) * 0.06); const sc = (0.5 - i * 0.08) * (0.85 + 0.25 * Math.sin(now * 13 + i * 3)); s.scale.set(sc, sc * 1.6, 1); s.material.opacity = k * (0.8 - i * 0.12); s.visible = k > 0.01; });
    F.light.intensity = k * (1.6 + 0.4 * Math.sin(now * 17) + 0.25 * Math.sin(now * 7.3)) * (0.5 + CL().night);
    for (const S of F.smoke) { S.t += dt * 0.25; if (S.t > 1) { S.t = 0; S.p.copy(F.pos).add(V(rnd(-0.1, 0.1), 0.5, rnd(-0.1, 0.1))); } S.p.y += dt * 0.9; S.p.x += (W ? W.dir.x * W.k * 1.5 : 0.2) * dt; S.p.z += (W ? W.dir.z * W.k * 1.5 : 0) * dt; S.s.position.copy(S.p); S.s.scale.setScalar(0.4 + S.t * 1.8); S.s.material.opacity = k * 0.28 * Math.sin(S.t * Math.PI); S.s.visible = k > 0.01; }
    if (F.lit && Math.random() < dt * 6) try { if (SND.ready()) noiseBurst(null, 'highpass', 3000, 0.5, 0.03, 0.03); } catch (er) {}
  }

  /* =============== acciones ✋ =============== */
  function regUso() {
    const U = USO(); if (!U || X.uso) return; X.uso = true;
    U.add({ test: () => { if (self.HM_RIDE && HM_RIDE.k) return false; let b = 1.2, f = null; try { for (const o of HM_FIS3.F.objs) if (o.kind === 'palito') { const d = Math.hypot(o.body.position.x - pl.pos.x, o.body.position.z - pl.pos.z); if (d < b) { b = d; f = o; } } } catch (e) {} X.nearStick = f; return f ? b + 0.05 : false; },
      label: () => '🪵 Recoger palito (' + X.sticks + ')', act: () => { if (!X.nearStick) return; try { HM_FIS3.remove(X.nearStick); } catch (e) {} X.sticks = Math.min(9, X.sticks + 1); say('Palitos: ' + X.sticks + (X.sticks >= 3 ? ' · ya puedes encender la fogata' : '')); } });
    U.add({ test: () => { const F = X.fire; if (!F || F.lit) return false; const d = Math.hypot(pl.pos.x - F.pos.x, pl.pos.z - F.pos.z); return d < 1.8 ? d : false; }, label: () => X.sticks >= 3 ? '🔥 Encender la fogata' : '🔥 Faltan palitos (' + X.sticks + '/3)',
      act: () => { const F = X.fire; if (X.sticks < 3) { say('Junta 3 palitos del pasto para encenderla'); return; } if (CL().rainK > 0.6) { say('Con esta lluvia no prende'); return; } X.sticks -= 3; F.lit = true; F.t = 120; say('La fogata está encendida'); } });
    U.add({ test: () => { const S = VA() && VA().SAVE; if (!S || !(S.seeds > 0) || !pl.ground || (self.HM_RIDE && HM_RIDE.k) || Math.hypot(pl.vel.x, pl.vel.z) > 0.3) return false; const e = E(), d = Math.hypot(pl.pos.x - e.EX, pl.pos.z - e.EZ); if (d < 4 || d > 37 || inStream(pl.pos) || pl.pos.y > e.LY + 0.2) return false; return 2.5; },
      label: () => '🌱 Plantar semilla (' + VA().SAVE.seeds + ')', act: () => { const S = VA().SAVE, e = E(), p = { x: pl.pos.x - e.EX + Math.sin(pl.face) * 0.6, z: pl.pos.z - e.EZ + Math.cos(pl.face) * 0.6, t: Date.now() }; S.seeds--; S.plants = (S.plants || []).concat([p]).slice(-12); VA().save(); plantMesh(p); say('Plantaste una semilla. Vuelve en unos minutos: va a crecer', '#b8e39a'); } });
  }
  // 🧪: reponer las cosas del lugar
  function addReponer() { const fp = document.getElementById('fisP'); if (!fp || fp.querySelector('[data-k="lugar"]')) return; const b = document.createElement('button'); b.type = 'button'; b.dataset.k = 'lugar'; b.textContent = '🌳 Reponer las cosas del lugar'; b.addEventListener('click', ev => { ev.stopPropagation(); X.spawned = spawnPlace(); say(X.spawned ? 'Cosas del lugar repuestas' : 'Cargando la física…'); }); fp.appendChild(b); }

  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      const e = E(); if (!e || !e.S.built) return; if (!X.built) build(); regUso(); addReponer();
      try { loopsTick(now); } catch (er) {}
      if (!here()) { try { musicTick(dt, false); } catch (er) {} if (X.fHead) X.fHead.visible = X.fStem.visible = false; return; }
      if (X.fHead) X.fHead.visible = X.fStem.visible = true;
      if (paused()) return;
      if (!X.spawned && self.HM_FIS3 && HM_FIS3.F.world) X.spawned = spawnPlace();
      SND.listen(); const gdt = Math.min(0.05, dt) * (typeof SLOWM !== 'undefined' ? SLOWM.k : 1);
      tick(gdt, now); X.pT = (X.pT || 0) - dt; if (X.pT <= 0) { X.pT = 5; plantTick(); }
    } catch (er) { console.error('Suelo y sonido', er); }
  };
})();
} catch (e) { console.error('Suelo y sonido', e); }
