try {   // 54 · El Claro de los elementos: la dupla con el lobo, el control de los elementos y el poder espiritual (16 dic 2026)
/* El primer mapa: un claro chico (20 m) pero lleno de cosas, dentro del Escenario 1 (al suroeste del árbol grande). El juego empieza aquí.
   · El lugar: camino de piedras desde el árbol, arco de entrada (se puede subir), 8 piedras de canto (se trepan; ✋ = una nota),
     la Piedra del espíritu al medio, 4 santuarios, estanque con juncos, nenúfares y piedras para cruzar, zarzas que esconden un cofre,
     tronco para sentarse, anillo de hongos, faroles que se encienden de noche, pila de piedras, polen que flota, rayos de luz.
   · Santuarios (cada uno se despierta controlando su elemento; despertarlo deja usar ese elemento con el lobo):
     🌬 Viento: haz girar el molino con viento · 🌱 Tierra: sube a la roca alta (pilar de tierra o salto en dupla) ·
     🔥 Fuego: enciende los 3 braseros antes de que se apaguen · 💧 Agua: llena la pila de piedra.
   · Elementos (barra de 4 a la izquierda, teclas 1–4): tocar ✨ = golpe rápido (el de 50); MANTENER ✨ (o Q) = controlarlo:
     viento levanta y lleva objetos (al soltar los lanza) y en el aire te sostiene · tierra levanta un pilar donde miras (se pisa) ·
     fuego lanza una llama (braseros, fogata, zarzas) · agua lanza un chorro (llena, apaga, riega, empuja). Gasta esencia (se recarga sola).
   · Dupla con el lobo (botón 🐾, tecla T; modo 🧒🐺): según el momento → Salto en dupla (cerca y quieto/caminando), Carga en dupla
     (corriendo a su lado), ¡Ven! (lejos). Mantener = ¡Busca!: el lobo olfatea y cava donde hay algo enterrado. ✋ junto a él = acariciar.
     Correr juntos un rato = Ritmo de manada (más rápido). Con un santuario despierto, la dupla toma ese elemento (viento: planeo,
     tierra: onda al caer, fuego: estela que enciende, agua: estela que llena y apaga).
   · Poder espiritual (la cima): la barra 💠 se llena con lo que haces en el claro (tope 60 % hasta despertar los 4 santuarios).
     Llena → botón 🌕 (tecla V): 20 s en los que controlas todo — los objetos flotan a tu alrededor y obedecen a tus elementos,
     el cielo se despeja, la fogata se enciende, los árboles se mecen, los animales se calman, caes despacio y corres más; el lobo brilla.
   · Arreglos de movimiento: los lanzamientos (lobo, dupla) ya no se frenan en el aire (44 limitaba al despegue).
   Se guarda en hm-claro. self.HM_CLARO para pruebas. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), sm = x => x * x * (3 - 2 * x);
  const say = (t, c) => { try { flash(t, c || '#ffe9a8'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const E = () => self.HM_ESC, CL = () => self.HM_CLIMA || { night: 0, weather: 'despejado', wet: 0 }, VA = () => self.HM_VIDA_ARBOL, J = () => self.HM_JUEGOS;
  const EMBED = /[?&]embed=1/.test(location.search);
  const paused = () => !!(self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on);
  const here = () => { const e = E(); return !!(e && e.S.built && inLab() && e.inside()); };
  const dog = () => { try { return PETS.find(p => p.dog) || null; } catch (e) { return null; } };
  const duo = () => { const D = dog(); return self.HM_QUIEN === 'juntos' && D && D.g && D.g.visible ? D : null; };
  const hd = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const fwd = () => V(Math.sin(pl.face), 0, Math.cos(pl.face));
  const LC = () => self.HM_LOBOC && HM_LOBOC.S;
  const SV = Object.assign({ shr: {}, found: {}, zarza: false, cofre: false, esp: 0, vin: 0, el: 'viento', canto: false, hongos: -1, v: 0 }, (() => { try { return JSON.parse(localStorage.getItem('hm-claro') || '{}'); } catch (e) { return {}; } })());
  let saveT = 0; const save = () => { saveT = 0.6; };
  const ELS = ['viento', 'tierra', 'fuego', 'agua'];
  const EI = { viento: '🌬', tierra: '🌱', fuego: '🔥', agua: '💧' }, EN = { viento: 'Viento', tierra: 'Tierra', fuego: 'Fuego', agua: 'Agua' };
  const EC = { viento: 0xdff4ff, tierra: 0x9fe07a, fuego: 0xff8a3a, agua: 0x5ab8ff, esp: 0xffe9a8 };
  const allShr = () => ELS.every(k => SV.shr[k]);
  const nShr = () => ELS.filter(k => SV.shr[k]).length;

  /* =============== sonido =============== */
  function tone(f, len, type, vol, when) {
    try { const c = SFX.ctx; if (!c || SFX.on === false) return; const t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(SFX.out || c.destination); o.start(t); o.stop(t + len + 0.05); } catch (e) {}
  }
  const chord = (fs, len, vol, gap) => fs.forEach((f, i) => tone(f, len, 'triangle', vol || 0.045, i * (gap === undefined ? 0.07 : gap)));
  const NOTES = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];   // escala pentatónica para las piedras de canto
  function whoosh(f0, f1, len, vol) { try { const c = SFX.ctx; if (!c || !SFX.noise) return; const t = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = SFX.noise; fl.type = 'bandpass'; fl.Q.value = 1.2; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(fl); fl.connect(g); g.connect(SFX.out || c.destination); s.start(t); s.stop(t + len + 0.05); } catch (e) {} }

  /* =============== partículas (un solo grupo de destellos para todo) =============== */
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const glow = (col, s, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op === undefined ? 1 : op })); m.scale.setScalar(s); return m; };
  const FX = []; for (let i = 0; i < 90; i++) { const s = glow(0xffffff, 0.4, 0); s.visible = false; scene.add(s); FX.push({ s, t: 0, life: 1, p: V(), v: V(), g: 0, size: 0.4 }); }
  function spark(col, p, v, n, size, life, grav, spread) {
    for (let i = 0; i < n; i++) { const F = FX.find(o => o.t <= 0); if (!F) return; const sp = spread === undefined ? 1 : spread;
      F.t = F.life = (life || 0.9) * rnd(0.7, 1.2); F.p.copy(p).add(V(rnd(-0.2, 0.2) * sp, rnd(-0.1, 0.2) * sp, rnd(-0.2, 0.2) * sp)); F.v.copy(v || V()).add(V(rnd(-1, 1) * sp, rnd(-0.3, 1) * sp, rnd(-1, 1) * sp));
      F.g = grav === undefined ? 1.5 : grav; F.size = size || 0.4; F.s.material.color.setHex(col); F.s.visible = true; }
  }
  function fxTick(dt) { for (const F of FX) { if (F.t <= 0) continue; F.t -= dt; F.v.y -= F.g * dt; F.p.addScaledVector(F.v, dt); F.s.position.copy(F.p); const u = F.t / F.life; F.s.material.opacity = cl(u * 1.4, 0, 1) * 0.9; F.s.scale.setScalar(F.size * (0.6 + 0.4 * u)); if (F.t <= 0) F.s.visible = false; } }
  // columna de luz (al despertar un santuario, al activar el espíritu)
  const BEAMS = []; const beamG = new T.CylinderGeometry(0.5, 0.9, 1, 16, 1, true); beamG.translate(0, 0.5, 0);
  function beam(p, col, h, life) { const m = new T.Mesh(beamG, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.position.copy(p); m.scale.set(1, h || 14, 1); scene.add(m); BEAMS.push({ m, t: 0, life: life || 2.4 }); }
  function beamTick(dt) { for (let i = BEAMS.length - 1; i >= 0; i--) { const B = BEAMS[i]; B.t += dt; const u = B.t / B.life; B.m.material.opacity = Math.sin(Math.min(1, u) * Math.PI) * 0.55; B.m.scale.x = B.m.scale.z = 1 + u * 0.6; B.m.rotation.y += dt; if (u >= 1) { scene.remove(B.m); BEAMS.splice(i, 1); } } }
  // anillo que se abre en el suelo (onda)
  const RINGS = []; const ringG = new T.RingGeometry(0.85, 1, 40);
  function wave(p, col, r, life) { const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.copy(p).add(V(0, 0.05, 0)); scene.add(m); RINGS.push({ m, t: 0, life: life || 0.7, r: r || 4 }); }
  function waveTick(dt) { for (let i = RINGS.length - 1; i >= 0; i--) { const R = RINGS[i]; R.t += dt; const u = R.t / R.life; R.m.scale.setScalar(0.2 + u * R.r); R.m.material.opacity = 0.8 * (1 - u); if (u >= 1) { scene.remove(R.m); RINGS.splice(i, 1); } } }

  /* =============== el lugar =============== */
  const X = { built: false, C: null, stones: [], shrines: {}, lanterns: [], shrooms: [], reeds: [], pads: [], grass: [], digs: [], pillars: [], ribbons: [], chimes: [] };
  let nid = 0;
  const M = {
    stone: new T.MeshLambertMaterial({ color: 0x8d8a83, flatShading: true }), stone2: new T.MeshLambertMaterial({ color: 0x77736c, flatShading: true }), moss: new T.MeshLambertMaterial({ color: 0x5f7f45, flatShading: true }),
    wood: new T.MeshLambertMaterial({ color: 0x7a5636, flatShading: true }), wood2: new T.MeshLambertMaterial({ color: 0x5a3d2a, flatShading: true }), metal: new T.MeshLambertMaterial({ color: 0x4a4540, flatShading: true }),
    reed: new T.MeshLambertMaterial({ color: 0x7c9a4a, side: T.DoubleSide }), pad: new T.MeshLambertMaterial({ color: 0x4f8c3a, side: T.DoubleSide }), bramble: new T.MeshLambertMaterial({ color: 0x4d5f2e, flatShading: true }),
    thorn: new T.MeshLambertMaterial({ color: 0x6b4a2e, flatShading: true }), cloth: new T.MeshLambertMaterial({ color: 0xd8483a, side: T.DoubleSide }), cloth2: new T.MeshLambertMaterial({ color: 0xe8c45a, side: T.DoubleSide }),
    cap: new T.MeshLambertMaterial({ color: 0xd9e4ff, emissive: 0x000000 }), stem: new T.MeshLambertMaterial({ color: 0xf0e6d2 }),
    water: new T.MeshLambertMaterial({ color: 0x2f6f8f, transparent: true, opacity: 0.82, emissive: 0x0a1a24 })
  };
  const rough = (geo, k) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const s = 1 + (Math.sin(p.getX(i) * 12.9 + p.getY(i) * 7.3 + p.getZ(i) * 5.1) * 0.5) * k; p.setXYZ(i, p.getX(i) * s, p.getY(i), p.getZ(i) * s); } geo.computeVertexNormals(); return geo; };
  const W = (x, z) => V(X.C.x + x, X.C.y, X.C.z + z);   // del claro al mundo
  function col(x, y, z, w, h, d, o) { const b = { min: V(X.C.x + x - w / 2, X.C.y + y, X.C.z + z - d / 2), max: V(X.C.x + x + w / 2, X.C.y + y + h, X.C.z + z + d / 2), id: 97000 + (nid++), lab: 1, esc: 1, inv: true, claro: 1 }; if (o) Object.assign(b, o); boxes.push(b); return b; }
  const mesh = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
  // glifos (uno por piedra de canto y por elemento)
  function glyphTex(k) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath();
    const L = [() => { g.arc(32, 32, 16, 0, 6.3); g.moveTo(32, 8); g.lineTo(32, 56); }, () => { g.moveTo(14, 50); g.lineTo(32, 12); g.lineTo(50, 50); g.moveTo(22, 36); g.lineTo(42, 36); }, () => { g.moveTo(32, 10); g.bezierCurveTo(10, 30, 54, 34, 32, 56); }, () => { for (let i = 0; i < 3; i++) { g.moveTo(12, 18 + i * 14); g.quadraticCurveTo(32, 8 + i * 14, 52, 18 + i * 14); } },
      () => { g.moveTo(32, 10); g.lineTo(52, 32); g.lineTo(32, 54); g.lineTo(12, 32); g.closePath(); g.moveTo(32, 24); g.lineTo(32, 40); }, () => { g.arc(32, 32, 8, 0, 6.3); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.moveTo(32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14); g.lineTo(32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24); } },
      () => { g.moveTo(14, 14); g.lineTo(50, 50); g.moveTo(50, 14); g.lineTo(14, 50); g.moveTo(32, 8); g.lineTo(32, 20); }, () => { g.moveTo(16, 48); g.lineTo(16, 16); g.lineTo(48, 16); g.lineTo(48, 48); g.moveTo(26, 30); g.arc(32, 32, 6, 3.14, 9.4); }][k % 8];
    L(); g.stroke(); const t = new T.CanvasTexture(c); return t; }

  function build() {
    const e = E(); if (!e || !e.S.built || X.built) return; X.built = true;
    const C = X.C = V(e.EX - 20, e.LY, e.EZ - 22), LY = e.LY;
    // suelo: musgo y un anillo de piedritas
    { const g = new T.Mesh(new T.CircleGeometry(10.6, 56), new T.MeshLambertMaterial({ color: 0x587a40 })); g.rotation.x = -Math.PI / 2; g.position.set(C.x, LY + 0.011, C.z); g.receiveShadow = true; scene.add(g); X.floor = g;
      const g2 = new T.Mesh(new T.RingGeometry(1.6, 3.2, 48), new T.MeshLambertMaterial({ color: 0x6f6a5e })); g2.rotation.x = -Math.PI / 2; g2.position.set(C.x, LY + 0.014, C.z); g2.receiveShadow = true; scene.add(g2);
      const pg = new T.IcosahedronGeometry(0.12, 0); for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2 + rnd(-0.03, 0.03), r = 10.4 + rnd(-0.25, 0.25), m = mesh(pg, i % 3 ? M.stone : M.stone2, C.x + Math.cos(a) * r, LY + 0.05, C.z + Math.sin(a) * r); m.scale.set(rnd(0.7, 1.6), rnd(0.5, 1), rnd(0.7, 1.6)); m.rotation.y = rnd(0, 6); } }
    // camino de piedras desde la salida del árbol hasta la entrada (este)
    { const A = V(e.EX - 1.5, 0, e.EZ - 9), B = W(11.2, 0); const n = Math.floor(hd(A, B) / 1.15); const sg = new T.CylinderGeometry(1, 1.08, 0.12, 8);
      for (let i = 0; i <= n; i++) { const u = i / n, p = V(lerp(A.x, B.x, u), 0, lerp(A.z, B.z, u)), side = Math.sin(u * 9) * 0.5; const m = mesh(sg, i % 2 ? M.stone : M.stone2, p.x + side * 0.4 + rnd(-0.1, 0.1), LY + 0.04, p.z + side * 0.3 + rnd(-0.1, 0.1)); m.scale.set(rnd(0.3, 0.42), 1, rnd(0.28, 0.4)); m.rotation.y = rnd(0, 3); } }
    // arco de entrada (se puede subir encima)
    { const ax = 10.2; for (const s of [-1, 1]) { mesh(rough(new T.BoxGeometry(0.55, 2.8, 0.55, 2, 4, 2), 0.06), M.stone, C.x + ax, LY + 1.4, C.z + s * 1.4); col(ax, 0, s * 1.4, 0.55, 2.8, 0.55); }
      const top = mesh(rough(new T.BoxGeometry(0.75, 0.42, 3.8, 2, 1, 4), 0.04), M.stone2, C.x + ax, LY + 3.0, C.z); top.rotation.x = 0.03; col(ax, 2.8, 0, 0.75, 0.42, 3.8);
      const moss = mesh(new T.BoxGeometry(0.8, 0.06, 3.0), M.moss, C.x + ax, LY + 3.23, C.z + 0.2);
      const lan = glow(0xffc76a, 0.9, 0.2); lan.position.set(C.x + ax - 0.05, LY + 2.45, C.z); scene.add(lan); X.lanterns.push({ s: lan, ph: 0.3, base: 0.9 });
      const cord = mesh(new T.CylinderGeometry(0.01, 0.01, 0.35, 4), M.wood2, C.x + ax, LY + 2.65, C.z); cord.castShadow = false;
      const cage = mesh(new T.OctahedronGeometry(0.13, 0), M.metal, C.x + ax, LY + 2.42, C.z); cage.castShadow = false; X.archLan = cage; }
    // 8 piedras de canto alrededor (se trepan; ✋ = una nota)
    const HS = [1.7, 2.4, 1.9, 2.8, 1.6, 2.2, 2.6, 2.0];
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * Math.PI * 2, r = 7.8, x = Math.cos(a) * r, z = Math.sin(a) * r, h = HS[i];
      const geo = rough(new T.BoxGeometry(0.95, h, 0.7, 2, 5, 2), 0.09); const m = mesh(geo, i % 2 ? M.stone : M.stone2, C.x + x, LY + h / 2, C.z + z); m.rotation.y = rnd(-0.1, 0.1);
      col(x, 0, z, 0.95, h, 0.7);
      const cap = mesh(new T.BoxGeometry(1.0, 0.07, 0.75), M.moss, C.x + x, LY + h + 0.02, C.z + z); cap.castShadow = false;
      const gm = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), new T.MeshBasicMaterial({ map: glyphTex(i), color: 0x9fe8ff, transparent: true, opacity: 0.12, depthWrite: false, blending: T.AdditiveBlending }));
      const inward = V(-x, 0, -z).normalize(); gm.position.set(C.x + x + inward.x * 0.4, LY + h * 0.62, C.z + z + inward.z * 0.4); gm.lookAt(gm.position.clone().add(inward)); scene.add(gm);
      X.stones.push({ i, x, z, h, m, gm, lit: 0, note: NOTES[i] });
      if (i % 3 === 0) { const rb = new T.Mesh(new T.PlaneGeometry(0.12, 1.1, 1, 6), i % 2 ? M.cloth2 : M.cloth); rb.geometry.translate(0, -0.55, 0); rb.position.set(C.x + x, LY + h - 0.05, C.z + z + 0.36); scene.add(rb); X.ribbons.push({ m: rb, ph: rnd(0, 6), p0: rb.geometry.attributes.position.array.slice() }); }
    }
    // la Piedra del espíritu (centro): tarima, monolito, 4 cuencos de los elementos y el cristal
    { mesh(rough(new T.CylinderGeometry(1.35, 1.5, 0.36, 10), 0.03), M.stone2, C.x, LY + 0.18, C.z); col(0, 0, 0, 2.4, 0.36, 2.4);
      const mono = mesh(rough(new T.BoxGeometry(0.7, 1.7, 0.7, 2, 4, 2), 0.05), M.stone, C.x, LY + 0.36 + 0.85, C.z); col(0, 0.36, 0, 0.7, 1.7, 0.7); X.mono = mono;
      X.sockets = {}; ELS.forEach((k, i) => { const a = i / 4 * Math.PI * 2 + Math.PI / 4, s = mesh(new T.SphereGeometry(0.11, 12, 8), new T.MeshBasicMaterial({ color: 0x333333 }), C.x + Math.cos(a) * 0.48, LY + 1.55, C.z + Math.sin(a) * 0.48); s.castShadow = false; const gl = glow(EC[k], 0.6, 0); gl.position.copy(s.position); scene.add(gl); X.sockets[k] = { s, gl }; });
      const cr = new T.Mesh(new T.OctahedronGeometry(0.32, 0), new T.MeshLambertMaterial({ color: 0xfff4d0, emissive: 0xffd77a, emissiveIntensity: 0.9, transparent: true, opacity: 0.95 })); cr.position.set(C.x, LY + 2.75, C.z); cr.scale.setScalar(0.001); scene.add(cr); X.crystal = cr;
      const cg = glow(0xffe9a8, 2.2, 0); cg.position.copy(cr.position); scene.add(cg); X.crystalGlow = cg; }
    // 🌬 santuario del viento: molino en un poste alto y campanitas
    { const p = V(-5.6, 0, -3.4), g = new T.Group(); g.position.set(C.x + p.x, LY, C.z + p.z); scene.add(g);
      mesh(new T.CylinderGeometry(0.12, 0.16, 3.4, 7), M.wood, 0, 1.7, 0, g); col(p.x, 0, p.z, 0.32, 3.4, 0.32);
      const hub = new T.Group(); hub.position.set(0, 3.25, 0.2); g.add(hub);
      for (let b = 0; b < 4; b++) { const bl = new T.Group(); bl.rotation.z = b * Math.PI / 2; hub.add(bl); const sail = mesh(new T.BoxGeometry(0.22, 1.25, 0.02), b % 2 ? M.cloth2 : M.cloth, 0.08, 0.68, 0, bl); sail.rotation.y = 0.35; mesh(new T.BoxGeometry(0.04, 1.3, 0.04), M.wood2, 0, 0.65, 0, bl); }
      mesh(new T.SphereGeometry(0.09, 8, 6), M.metal, 0, 0, 0, hub);
      const arm = mesh(new T.BoxGeometry(0.9, 0.05, 0.05), M.wood2, 0.45, 2.7, 0, g);
      for (let c = 0; c < 3; c++) { const ch = new T.Group(); ch.position.set(0.25 + c * 0.25, 2.68, 0); g.add(ch); const tube = mesh(new T.CylinderGeometry(0.025, 0.025, 0.32 + c * 0.08, 6), M.metal, 0, -0.22 - c * 0.04, 0, ch); X.chimes.push({ g: ch, sw: 0, v: 0, f: [1175, 1397, 1568][c], cd: 0 }); }
      const orb = glow(EC.viento, 1.1, 0.15); orb.position.set(C.x + p.x, LY + 3.25, C.z + p.z + 0.25); scene.add(orb);
      X.shrines.viento = { p: W(p.x, p.z), g, hub, spin: 0, w: 0, acc: 0, orb }; }
    // 🌱 santuario de la tierra: roca alta con la esfera arriba
    { const p = V(-1.2, 0, -6.3), h = 3.8; const m = mesh(rough(new T.BoxGeometry(1.7, h, 1.7, 3, 6, 3), 0.08), M.stone2, C.x + p.x, LY + h / 2, C.z + p.z); col(p.x, 0, p.z, 1.7, h, 1.7);
      mesh(new T.CylinderGeometry(0.9, 0.95, 0.08, 10), M.moss, C.x + p.x, LY + h + 0.03, C.z + p.z);
      for (let k = 0; k < 4; k++) { const v = mesh(new T.CylinderGeometry(0.02, 0.03, 1.4, 4), M.reed, C.x + p.x + (k - 1.5) * 0.4, LY + h - 0.5, C.z + p.z + 0.87); v.rotation.z = (k - 1.5) * 0.1; v.castShadow = false; }   // enredaderas
      const ped = mesh(new T.CylinderGeometry(0.14, 0.2, 0.4, 8), M.stone, C.x + p.x, LY + h + 0.25, C.z + p.z);
      const orb = glow(EC.tierra, 1.0, 0.2); orb.position.set(C.x + p.x, LY + h + 0.7, C.z + p.z); scene.add(orb);
      X.shrines.tierra = { p: W(p.x, p.z), top: LY + h, orb, onT: 0 }; }
    // 🔥 santuario del fuego: tres braseros
    { const P3 = [[3.1, -4.1], [5.7, -3.8], [4.5, -6.3]], L = [];
      for (const [x, z] of P3) { const g = new T.Group(); g.position.set(C.x + x, LY, C.z + z); scene.add(g);
        for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, leg = mesh(new T.CylinderGeometry(0.035, 0.05, 0.8, 5), M.metal, Math.cos(a) * 0.22, 0.4, Math.sin(a) * 0.22, g); leg.rotation.z = Math.cos(a) * 0.15; leg.rotation.x = -Math.sin(a) * 0.15; }
        mesh(new T.CylinderGeometry(0.36, 0.2, 0.22, 10, 1, true), M.metal, 0, 0.88, 0, g).material.side = T.DoubleSide;
        mesh(new T.CylinderGeometry(0.3, 0.3, 0.06, 8), M.wood2, 0, 0.84, 0, g);
        col(x, 0, z, 0.6, 0.98, 0.6);
        const f1 = glow(0xff8a3a, 0.9, 0), f2 = glow(0xffd27a, 0.5, 0); f1.position.set(C.x + x, LY + 1.15, C.z + z); f2.position.set(C.x + x, LY + 1.05, C.z + z); scene.add(f1, f2);
        L.push({ p: W(x, z).add(V(0, 0.9, 0)), lit: 0, f1, f2 }); }
      X.shrines.fuego = { p: W(4.4, -4.7), br: L, perm: false }; }
    // 💧 santuario del agua: pila de piedra junto al estanque
    { const p = V(-5.0, 0, 3.6); const g = new T.Group(); g.position.set(C.x + p.x, LY, C.z + p.z); scene.add(g);
      mesh(rough(new T.CylinderGeometry(0.75, 0.55, 0.7, 12, 1), 0.04), M.stone, 0, 0.35, 0, g); col(p.x, 0, p.z, 1.4, 0.7, 1.4);
      const wat = mesh(new T.CircleGeometry(0.62, 20), M.water.clone(), 0, 0.12, 0, g); wat.rotation.x = -Math.PI / 2; wat.castShadow = false;
      const lotus = new T.Group(); lotus.position.set(0, 0.72, 0); lotus.scale.setScalar(0.001); g.add(lotus);
      for (let k = 0; k < 7; k++) { const pe = mesh(new T.SphereGeometry(0.12, 6, 4), new T.MeshLambertMaterial({ color: 0xffd6ea, emissive: 0x402030 }), Math.cos(k / 7 * 6.28) * 0.1, 0.03, Math.sin(k / 7 * 6.28) * 0.1, lotus); pe.scale.set(0.6, 0.35, 1.4); pe.rotation.y = -k / 7 * 6.28; pe.castShadow = false; }
      const orb = glow(EC.agua, 1.0, 0.15); orb.position.set(C.x + p.x, LY + 1.25, C.z + p.z); scene.add(orb);
      X.shrines.agua = { p: W(p.x, p.z), g, wat, lotus, lvl: SV.shr.agua ? 1 : 0, orb };
      // el estanque: agua, juncos, nenúfares y piedras para cruzar
      const pc = V(-2.2, 0, 6.6), pond = mesh(new T.CircleGeometry(2.3, 32), M.water, C.x + pc.x, LY + 0.03, C.z + pc.z); pond.rotation.x = -Math.PI / 2; pond.castShadow = false; X.pond = { p: W(pc.x, pc.z), r: 2.3, m: pond };
      const rim = mesh(new T.RingGeometry(2.25, 2.6, 32), new T.MeshLambertMaterial({ color: 0x5b5a44 }), C.x + pc.x, LY + 0.02, C.z + pc.z); rim.rotation.x = -Math.PI / 2; rim.castShadow = false;
      for (let k = 0; k < 26; k++) { const a = rnd(0, 6.28), r = rnd(2.2, 2.9); if (Math.abs(Math.atan2(Math.sin(a - 1.3), Math.cos(a - 1.3))) < 0.4) continue; const rg = new T.Group(); rg.position.set(C.x + pc.x + Math.cos(a) * r, LY, C.z + pc.z + Math.sin(a) * r); scene.add(rg);
        for (let q = 0; q < 3; q++) { const re = mesh(new T.ConeGeometry(0.025, rnd(0.8, 1.5), 3), M.reed, rnd(-0.08, 0.08), 0.5, rnd(-0.08, 0.08), rg); re.castShadow = false; re.rotation.z = rnd(-0.12, 0.12); }
        if (k % 4 === 0) { const tip = mesh(new T.CylinderGeometry(0.035, 0.035, 0.18, 6), M.wood2, 0, 1.15, 0, rg); tip.castShadow = false; }
        X.reeds.push({ g: rg, ph: rnd(0, 6), bend: 0 }); }
      const padG = new T.CircleGeometry(0.32, 12, 0.3, 5.9); for (let k = 0; k < 9; k++) { const a = rnd(0, 6.28), r = rnd(0.4, 1.9), m = mesh(padG, M.pad, C.x + pc.x + Math.cos(a) * r, LY + 0.045, C.z + pc.z + Math.sin(a) * r); m.rotation.x = -Math.PI / 2; m.rotation.z = rnd(0, 6); m.castShadow = false; m.scale.setScalar(rnd(0.6, 1.2)); X.pads.push({ m, ph: rnd(0, 6), y0: m.position.y }); }
      for (const [x, z] of [[-3.4, 5.2], [-2.6, 6.2], [-1.6, 7.0], [-0.7, 7.9]]) { mesh(rough(new T.CylinderGeometry(0.34, 0.4, 0.3, 8), 0.05), M.stone, C.x + x, LY + 0.15, C.z + z); col(x, 0, z, 0.6, 0.3, 0.6); } }
    // zarzas que esconden un cofre (se queman con fuego)
    { const p = V(5.2, 0, 4.8); mesh(rough(new T.DodecahedronGeometry(1.1, 0), 0.1), M.stone2, C.x + 6.6, LY + 0.7, C.z + 3.6).scale.set(1, 1.3, 1); col(6.6, 0, 3.6, 1.8, 1.9, 1.8);
      mesh(rough(new T.DodecahedronGeometry(1.0, 0), 0.1), M.stone, C.x + 4.0, LY + 0.6, C.z + 6.6).scale.set(1, 1.2, 1); col(4.0, 0, 6.6, 1.7, 1.7, 1.7);
      const zg = new T.Group(); zg.position.set(C.x + p.x, LY, C.z + p.z); scene.add(zg); zg.rotation.y = -Math.PI / 4;
      for (let k = 0; k < 14; k++) { const b = mesh(new T.IcosahedronGeometry(rnd(0.28, 0.45), 0), k % 3 ? M.bramble : M.thorn, rnd(-1.1, 1.1), rnd(0.25, 1.3), rnd(-0.15, 0.15), zg); b.scale.y = rnd(0.7, 1.2); }
      for (let k = 0; k < 10; k++) { const t = mesh(new T.ConeGeometry(0.03, 0.18, 3), M.thorn, rnd(-1.2, 1.2), rnd(0.2, 1.4), rnd(-0.35, 0.35), zg); t.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); t.castShadow = false; }
      X.zarza = { g: zg, p: W(p.x, p.z), burn: 0, b: SV.zarza ? null : col(p.x, 0, p.z, 2.0, 1.5, 2.0) }; if (SV.zarza) zg.visible = false;
      const ch = new T.Group(); ch.position.set(C.x + 6.1, LY, C.z + 6.1); ch.rotation.y = -Math.PI / 4 + Math.PI; scene.add(ch);
      mesh(new T.BoxGeometry(0.7, 0.4, 0.45), M.wood, 0, 0.2, 0, ch); const lid = new T.Group(); lid.position.set(0, 0.4, -0.22); ch.add(lid); mesh(new T.BoxGeometry(0.72, 0.12, 0.47), M.wood2, 0, 0.06, 0.22, lid);
      for (const s of [-1, 1]) mesh(new T.BoxGeometry(0.05, 0.42, 0.47), M.metal, s * 0.28, 0.21, 0, ch);
      if (SV.cofre) lid.rotation.x = -1.6; X.cofre = { g: ch, lid, p: W(6.1, 6.1), open: SV.cofre ? 1 : 0 }; }
    // tronco para sentarse, anillo de hongos, pila de piedras, faroles
    { const lg = mesh(new T.CylinderGeometry(0.26, 0.28, 2.3, 9), M.wood, C.x + 2.8, LY + 0.26, C.z + 2.6); lg.rotation.z = Math.PI / 2; col(2.8, 0, 2.6, 2.3, 0.5, 0.5); X.bench = W(2.8, 2.6);
      for (const s of [-1, 1]) { const ring = mesh(new T.CircleGeometry(0.25, 9), new T.MeshLambertMaterial({ color: 0xc9a274 }), C.x + 2.8 + s * 1.152, LY + 0.26, C.z + 2.6); ring.rotation.y = s * Math.PI / 2; ring.castShadow = false; } }
    { const hc = V(-7.3, 0, 1.2); X.ring = W(hc.x, hc.z); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = hc.x + Math.cos(a) * 1.15, z = hc.z + Math.sin(a) * 1.15, s = rnd(0.7, 1.3), g = new T.Group(); g.position.set(C.x + x, LY, C.z + z); g.scale.setScalar(s); scene.add(g);
        mesh(new T.CylinderGeometry(0.03, 0.04, 0.16, 5), M.stem, 0, 0.08, 0, g).castShadow = false; const cp = mesh(new T.SphereGeometry(0.09, 8, 5, 0, 6.3, 0, 1.6), M.cap, 0, 0.16, 0, g); cp.castShadow = false;
        const gl = glow(0x9fd8ff, 0.35, 0); gl.position.set(C.x + x, LY + 0.2 * s, C.z + z); scene.add(gl); X.shrooms.push({ gl, ph: rnd(0, 6) }); } }
    { const cp = V(7.2, 0, -1.6), sz = [0.34, 0.27, 0.21, 0.14]; let y = 0; X.cairn = { p: W(cp.x, cp.z), m: [], down: false };
      sz.forEach((r, k) => { const m = mesh(rough(new T.DodecahedronGeometry(r, 0), 0.05), k % 2 ? M.stone : M.stone2, C.x + cp.x + rnd(-0.03, 0.03), LY + y + r * 0.8, C.z + cp.z); m.scale.y = 0.65; y += r * 1.25; X.cairn.m.push(m); }); }
    for (const a of [0.55, 1.5, 2.6, 3.6, 4.4, 5.5]) { const r = 9.3, x = Math.cos(a) * r, z = Math.sin(a) * r; mesh(new T.CylinderGeometry(0.05, 0.06, 1.1, 5), M.wood2, C.x + x, LY + 0.55, C.z + z); const box = mesh(new T.BoxGeometry(0.2, 0.24, 0.2), M.metal, C.x + x, LY + 1.2, C.z + z); box.castShadow = false;
      const s = glow(0xffc46a, 0.8, 0.1); s.position.set(C.x + x, LY + 1.2, C.z + z); scene.add(s); X.lanterns.push({ s, ph: rnd(0, 6), base: 0.8 }); }
    // matas de pasto alto en el borde (se mecen con el viento y se apartan al pasar)
    for (let k = 0; k < 34; k++) { const a = rnd(0, 6.28), r = rnd(8.6, 10.3), g = new T.Group(); g.position.set(C.x + Math.cos(a) * r, LY, C.z + Math.sin(a) * r); scene.add(g);
      for (let q = 0; q < 5; q++) { const b = mesh(new T.ConeGeometry(0.035, rnd(0.6, 1.0), 3), M.reed, rnd(-0.12, 0.12), 0.35, rnd(-0.12, 0.12), g); b.castShadow = false; b.rotation.z = rnd(-0.25, 0.25); b.rotation.x = rnd(-0.25, 0.25); }
      X.grass.push({ g, ph: rnd(0, 6), bend: V() }); }
    // tres lugares con algo enterrado (el lobo los encuentra)
    [[-8.4, -4.4, 'semilla', '🌰 Semilla de luz'], [6.6, 1.8, 'colmillo', '🦷 Colmillo antiguo'], [-2.8, -8.8, 'piedra', '🪨 Piedra que canta']].forEach(([x, z, k, n]) => { const s = glow(0xbfa8ff, 0.5, 0); s.position.set(C.x + x, LY + 0.1, C.z + z); scene.add(s); X.digs.push({ k, n, p: W(x, z), s }); });
    // polen que flota y rayos de luz
    { const N = 60, g = new T.BufferGeometry(), P = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = rnd(0, 6.28), r = rnd(0, 9.5); P[i * 3] = C.x + Math.cos(a) * r; P[i * 3 + 1] = LY + rnd(0.3, 3.5); P[i * 3 + 2] = C.z + Math.sin(a) * r; }
      g.setAttribute('position', new T.BufferAttribute(P, 3)); const pts = new T.Points(g, new T.PointsMaterial({ color: 0xfff2b0, size: 0.07, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts); X.pollen = { pts, P, ph: Array.from({ length: N }, () => rnd(0, 6)) }; }
    X.rays = []; for (const [x, z] of [[-2, -1.5], [3, 1]]) { const m = new T.Mesh(new T.CylinderGeometry(0.6, 1.6, 12, 12, 1, true), new T.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.position.set(C.x + x, LY + 6, C.z + z); m.rotation.z = 0.25; scene.add(m); X.rays.push(m); }
    // los santuarios ya despiertos se ven despiertos
    for (const k of ELS) if (SV.shr[k]) wakeLook(k, true);
    try { if (self.HM_GANCHO && HM_GANCHO.addTarget) HM_GANCHO.addTarget(() => here() && X.crystal && allShr() ? [{ p: X.crystal.position.clone().add(V(0, 0.6, 0)), kind: 'orb' }] : null); } catch (e) {}
    regUso();
  }

  /* =============== santuarios =============== */
  function wakeLook(k, quiet) {
    const S0 = X.shrines[k], so = X.sockets && X.sockets[k]; if (so) { so.s.material.color.setHex(EC[k]); so.gl.material.opacity = 0.85; }
    if (k === 'fuego' && S0) { S0.perm = true; for (const b of S0.br) b.lit = 999; }
    if (k === 'agua' && S0) { S0.lvl = 1; }
    if (S0 && S0.orb) S0.orb.material.opacity = 0.9;
  }
  function wake(k) {
    if (SV.shr[k]) return; SV.shr[k] = Date.now(); save(); wakeLook(k);
    const S0 = X.shrines[k], p = S0.p.clone().setY(X.C.y); beam(p, EC[k], 16, 2.6); wave(p, EC[k], 6, 1); spark(EC[k], p.clone().add(V(0, 1, 0)), V(0, 3, 0), 24, 0.6, 1.4, -0.5, 1.6);
    chord({ viento: [784, 988, 1175], tierra: [262, 330, 392], fuego: [440, 554, 659], agua: [523, 659, 784] }[k], 1.6, 0.05, 0.12);
    addEsp(20, true); const n = nShr();
    say(EI[k] + ' Despertaste el santuario del ' + EN[k] + ' (' + n + '/4) · ahora el lobo también lo usa', '#ffe9a8');
    if (n === 4) setTimeout(() => { beam(X.C.clone(), EC.esp, 22, 3.5); wave(X.C.clone(), EC.esp, 10, 1.4); chord([392, 523, 659, 784, 1047], 2.4, 0.05, 0.15); say('🌕 Los 4 elementos despiertan la Piedra del espíritu: tu poder espiritual ya puede llenarse por completo', '#fff1b8'); }, 1500);
  }
  // los elementos que usas avisan aquí (quickCast, control continuo, dupla)
  function elemAt(k, p, amt) {
    if (!X.built) return; const S = X.shrines;
    if (k === 'viento' && S.viento && hd(p, S.viento.p) < 7.5) S.viento.w = Math.min(14, S.viento.w + amt * 9);
    if (k === 'fuego') { for (const b of S.fuego.br) if (b.p.distanceTo(p) < 1.9 && b.lit < 30) { if (b.lit <= 0) { tone(220, 0.4, 'sawtooth', 0.02); whoosh(300, 1400, 0.5, 0.06); } b.lit = 30; }
      if (S.fuego.br.every(b => b.lit > 0)) wake('fuego');
      const Z = X.zarza; if (Z && !SV.zarza && hd(p, Z.p) < 2.4) { Z.burn += amt; spark(0xff7a2a, Z.p.clone().setY(X.C.y + 0.8), V(0, 2, 0), 3, 0.5, 0.8, -0.8, 1.4); if (Z.burn > 1.2) burnZarza(); }
      const F = self.HM_FOGATA; if (F && !F.lit && F.pos.distanceTo(p) < 2.5) { F.lit = true; F.t = 120; say('🔥 Encendiste la fogata'); } }
    if (k === 'agua') { const A = S.agua; if (A && !SV.shr.agua && hd(p, A.p) < 2.4) { A.lvl = Math.min(1, A.lvl + amt * 0.28); spark(EC.agua, A.p.clone().setY(X.C.y + 0.8), V(0, 1.5, 0), 2, 0.35, 0.6); if (A.lvl >= 1) wake('agua'); }
      for (const b of S.fuego.br) if (!S.fuego.perm && b.lit > 0 && b.p.distanceTo(p) < 1.8) b.lit = 0;
      const F = self.HM_FOGATA; if (F && F.lit && F.pos.distanceTo(p) < 2.5) { F.lit = false; say('💧 El agua apagó la fogata'); } }
    if (k === 'tierra' && S.tierra) { /* la roca se despierta al subir; tierra cerca la hace vibrar */ S.tierra.onT = Math.max(S.tierra.onT, 0.05); }
  }
  function burnZarza() { const Z = X.zarza; SV.zarza = true; save(); if (Z.b) { const i = boxes.indexOf(Z.b); if (i >= 0) boxes.splice(i, 1); Z.b.dead = true; Z.b = null; } Z.gone = 1; spark(0xff6a20, Z.p.clone().setY(X.C.y + 0.7), V(0, 3, 0), 30, 0.7, 1.2, -1, 2); whoosh(200, 2400, 1.2, 0.1); say('🔥 Las zarzas se queman: hay algo escondido detrás'); addEsp(6); }

  /* =============== energía: esencia (elementos) y espíritu =============== */
  const EL = { ess: 100, hold: false, holdT: 0, held: [], pillar: null, cd: 0, last: 0, tint: 0, tintK: 'viento' };
  function addEsp(n, force) { const cap = allShr() ? 100 : 60; const before = SV.esp; SV.esp = Math.min(cap, SV.esp + n); if (!allShr() && SV.esp >= 60 && before < 60 && !force) say('💠 Tu espíritu no puede crecer más hasta despertar los 4 santuarios', '#cfe3ff'); if (SV.esp >= 100 && before < 100) { say('🌕 Tu espíritu está lleno: toca 🌕 (V) para despertarlo', '#fff1b8'); chord([523, 659, 784, 1047], 1.4, 0.04, 0.1); } save(); }
  function addVin(n) { SV.vin = Math.min(100, SV.vin + n); save(); }

  /* =============== elementos: golpe rápido y control (mantener) =============== */
  function syncPoder() { try { const j = J(); if (j && j.SV) j.SV.poder = SV.el; } catch (e) {} }
  function quickCast() {
    const j = J(); if (!j || !here()) return; syncPoder(); const before = j.POW ? j.POW.cd : 0; if (before > 0) return;
    if (EL.ess < 10 && !SP.on) { say('Sin esencia: espera un momento'); return; }
    j.cast(); if (!SP.on) EL.ess -= 10; const f = fwd(), at = pl.pos.clone().addScaledVector(f, 2.6).add(V(0, 0.9, 0));
    elemAt(SV.el, at, 1.0); elemAt(SV.el, pl.pos.clone().addScaledVector(f, 1.4).add(V(0, 0.9, 0)), 0.6); addEsp(1.5); EL.tint = 2.5; EL.tintK = SV.el;
    if (SP.on) spiritBlast(SV.el);
  }
  const hand = () => { const h = V(); try { armR.wr.getWorldPosition(h); } catch (e) { h.copy(pl.pos).add(V(0, 1.2, 0)); } return h; };
  function physObjs() { try { return (self.HM_FIS3 && HM_FIS3.F && HM_FIS3.F.objs) || []; } catch (e) { return []; } }
  function controlTick(dt) {
    const k = SV.el, f = fwd(), h = hand(), cost = SP.on ? 0 : 16 * dt;
    if (EL.ess <= 0 && !SP.on) { endControl(); say('Sin esencia'); return; }
    EL.ess = Math.max(0, EL.ess - cost); EL.tint = 2; EL.tintK = k; addEsp(dt * 0.6);
    try { AN.gest = { kind: 'open', t: 0.1, dur: 0.6 }; } catch (e) {}
    const aim = pl.pos.clone().addScaledVector(f, 2.6).add(V(0, 1.3, 0));
    if (k === 'viento') {
      spark(EC.viento, h, f.clone().multiplyScalar(5).add(V(0, 0.5, 0)), 1, 0.35, 0.5, 0);
      const objs = physObjs(), C3 = self.HM_FIS3 && HM_FIS3.F.C; let n = 0;
      for (const o of objs) { const b = o.body; if (!b || !C3) continue; const d = V(b.position.x - pl.pos.x, 0, b.position.z - pl.pos.z), L = d.length(); const heavy = o.D && o.D.m > 25;
        if (L > (SP.on ? 16 : 7) || (heavy && !SP.on) || (L > 1 && d.normalize().dot(f) < (SP.on ? -2 : 0.2))) continue;
        const slot = n++, ang = performance.now() / 600 + slot * 2.1, tg = aim.clone().add(V(Math.cos(ang) * (0.7 + slot * 0.25), Math.sin(ang * 1.3) * 0.4 + slot * 0.15, Math.sin(ang) * (0.7 + slot * 0.25)));
        b.wakeUp(); const vx = (tg.x - b.position.x) * 5, vy = (tg.y - b.position.y) * 5, vz = (tg.z - b.position.z) * 5, lim = 9;
        b.velocity.set(cl(vx, -lim, lim), cl(vy, -lim, lim), cl(vz, -lim, lim)); if (b.angularVelocity) b.angularVelocity.set(1, 2, 0.5);
        if (!EL.held.includes(o)) EL.held.push(o); if (n >= (SP.on ? 14 : 5)) break; }
      try { const e = E(); for (const L2 of e.LEAVES) if (L2.rest > 0 && L2.m.position.distanceTo(pl.pos) < 6) { L2.rest = 0; L2.life = 3; L2.v.set(f.x * 3 + rnd(-1, 1), rnd(2, 4), f.z * 3 + rnd(-1, 1)); L2.m.material.opacity = 1; } } catch (e) {}
      if (!pl.ground && pl.vel.y < -1.2) pl.vel.y = -1.2;   // te sostiene en el aire
      const W0 = self.HM_VIENTO; if (W0) { W0.gust = Math.max(W0.gust, 0.8); }
      elemAt('viento', aim, dt * 2.2);
      if (Math.random() < dt * 3) whoosh(500, 1600, 0.5, 0.03);
    } else if (k === 'tierra') {
      if (!EL.pillar) { const gp = pl.pos.clone().addScaledVector(f, 2.2); const e = E(); gp.y = e ? e.LY : pl.pos.y;
        if (X.pillars.length >= 3) sinkPillar(X.pillars[0]);
        const m = new T.Mesh(rough(new T.CylinderGeometry(0.62, 0.75, 1, 7, 3), 0.1), M.stone2); m.position.set(gp.x, gp.y, gp.z); m.castShadow = m.receiveShadow = true; scene.add(m);
        const b = { min: V(gp.x - 0.55, gp.y - 1, gp.z - 0.55), max: V(gp.x + 0.55, gp.y, gp.z + 0.55), id: 97900 + Math.floor(Math.random() * 99), lab: 1, esc: 1, claro: 1 }; boxes.push(b);
        EL.pillar = { m, b, h: 0, base: gp.y, t: 14, sink: 0 }; X.pillars.push(EL.pillar); whoosh(120, 400, 0.6, 0.08); try { E().S.shake = Math.max(E().S.shake, 0.2); } catch (e) {} }
      const Pi = EL.pillar, maxH = SP.on ? 5 : 3.2; Pi.h = Math.min(maxH, Pi.h + dt * 2.6); Pi.b.max.y = Pi.base + Pi.h; Pi.b.min.y = Pi.base - 0.2; Pi.m.scale.y = Math.max(0.02, Pi.h + 0.2); Pi.m.position.y = Pi.base + (Pi.h - 0.2) / 2;
      // si estás encima, te levanta con él
      if (Math.hypot(pl.pos.x - Pi.m.position.x, pl.pos.z - Pi.m.position.z) < 0.7 && pl.pos.y < Pi.base + Pi.h + 0.05 && pl.pos.y > Pi.base + Pi.h - 0.6) { pl.pos.y = Pi.base + Pi.h; if (pl.vel.y < 0) pl.vel.y = 0; }
      if (Math.random() < dt * 8) spark(0x9a8a70, V(Pi.m.position.x, Pi.base + 0.1, Pi.m.position.z), V(0, 1, 0), 2, 0.35, 0.6, 3, 1.2);
      elemAt('tierra', Pi.m.position, dt);
    } else if (k === 'fuego') {
      for (let i = 0; i < 2; i++) spark(i ? 0xffd27a : 0xff6a20, h, f.clone().multiplyScalar(rnd(5, 8)).add(V(0, rnd(0.2, 1), 0)), 1, rnd(0.35, 0.6), 0.55, -1.5, 0.4);
      for (const s of [1.2, 2.4, 3.6]) elemAt('fuego', pl.pos.clone().addScaledVector(f, s).add(V(0, 0.9, 0)), dt * 2);
      try { const c = CL(); c.wet = Math.max(0, (c.wet || 0) - dt * 0.1); } catch (e) {}
      if (Math.random() < dt * 4) whoosh(600, 300, 0.4, 0.04);
    } else if (k === 'agua') {
      for (let i = 0; i < 2; i++) spark(EC.agua, h, f.clone().multiplyScalar(rnd(5, 6.5)).add(V(0, rnd(2, 3), 0)), 1, 0.3, 0.8, 9, 0.25);
      const land = pl.pos.clone().addScaledVector(f, 3.4).add(V(0, 0.5, 0)); elemAt('agua', land, dt * 2.2);
      for (const o of physObjs()) { const b = o.body; if (!b) continue; if (Math.hypot(b.position.x - land.x, b.position.z - land.z) < 1.6 && (!o.D || o.D.m < 20)) { b.wakeUp(); b.velocity.x += f.x * dt * 8; b.velocity.z += f.z * dt * 8; } }
      try { const S2 = VA() && VA().SAVE; let g = false; for (const p of (S2 && S2.plants) || []) { const e = E(); if (Math.hypot(e.EX + p.x - land.x, e.EZ + p.z - land.z) < 2) { p.t -= dt * 30000; g = true; } } if (g) VA().save(); } catch (e) {}
      if (Math.random() < dt * 5) whoosh(1800, 900, 0.3, 0.03);
    }
  }
  function sinkPillar(P0) { if (!P0 || P0.sink) return; P0.sink = 1; }
  function pillarTick(dt) {
    for (let i = X.pillars.length - 1; i >= 0; i--) { const Pi = X.pillars[i]; if (Pi === EL.pillar) continue; Pi.t -= dt; if (Pi.t <= 0) Pi.sink = 1;
      if (Pi.sink) { Pi.h -= dt * 2.5; Pi.b.max.y = Pi.base + Math.max(0, Pi.h); Pi.m.scale.y = Math.max(0.02, Pi.h + 0.2); Pi.m.position.y = Pi.base + (Pi.h - 0.2) / 2;
        if (Pi.h <= -0.2) { const j = boxes.indexOf(Pi.b); if (j >= 0) boxes.splice(j, 1); Pi.b.dead = true; scene.remove(Pi.m); X.pillars.splice(i, 1); } } }
  }
  function startControl() { if (!here() || EL.hold) return; if (EL.ess < 8 && !SP.on) { say('Sin esencia: espera un momento'); return; } EL.hold = true; EL.holdT = 0; EL.held = []; }
  function endControl() {
    if (!EL.hold) return; EL.hold = false;
    if (SV.el === 'viento' && EL.held.length) { const f = fwd(); for (const o of EL.held) { try { o.body.wakeUp(); o.body.velocity.set(f.x * (SP.on ? 16 : 11), 3, f.z * (SP.on ? 16 : 11)); } catch (e) {} } whoosh(400, 2400, 0.5, 0.08); say('🌬 ¡Lanzados!'); }
    EL.held = []; if (EL.pillar) { EL.pillar.t = SP.on ? 20 : 14; EL.pillar = null; }
  }

  /* =============== la dupla con el lobo =============== */
  const DU = { cd: 0, launch: null, glide: 0, quake: false, trail: 0, trailK: null, pack: 0, packOn: false, packK: 1, dig: null, wasGround: true, aura: null };
  const infuse = () => { const k = SV.el; return SV.shr[k] && (EL.ess >= 12 || SP.on) ? k : null; };
  function payInfuse(k) { if (k && !SP.on) EL.ess -= 12; if (k) { EL.tint = 3; EL.tintK = k; } }
  function wolfAura(D) {
    if (!DU.aura) { DU.aura = glow(0xffffff, 2.4, 0); DU.aura2 = glow(0xffffff, 1.2, 0); scene.add(DU.aura, DU.aura2); }
    const k = SP.on ? 'esp' : EL.tint > 0 && SV.shr[EL.tintK] ? EL.tintK : null, a = DU.aura, a2 = DU.aura2;
    const op = k ? (SP.on ? 0.55 + 0.15 * Math.sin(performance.now() / 160) : Math.min(1, EL.tint) * 0.45) : 0;
    a.material.opacity = lerp(a.material.opacity, op, 0.15); a2.material.opacity = a.material.opacity * 0.8; a.visible = a2.visible = a.material.opacity > 0.01;
    if (k) { a.material.color.setHex(EC[k]); a2.material.color.setHex(k === 'esp' ? 0xffffff : EC[k]); }
    if (D && a.visible) { a.position.copy(D.g.position).add(V(0, 0.55, 0)); a2.position.copy(D.g.position).add(V(0, 0.75, 0.2)); if (k && Math.random() < 0.3) spark(EC[k], D.g.position.clone().add(V(rnd(-0.4, 0.4), rnd(0.3, 0.9), rnd(-0.4, 0.4))), V(0, 0.8, 0), 1, 0.25, 0.6, -0.3, 0.3); }
  }
  function dupla(long) {
    if (!here() || DU.cd > 0) return;
    let D = duo();
    if (!D) { try { if (self.HM_QUIENX) HM_QUIENX.setWho('juntos'); } catch (e) {} D = duo(); if (!D) { say('El lobo todavía no está aquí'); return; } say('🐺 El lobo viene contigo'); return; }
    const L = LC(), d = hd(D.pos, pl.pos), hs = Math.hypot(pl.vel.x, pl.vel.z), f = fwd();
    DU.cd = 0.8;
    if (long) { // ¡Busca!
      const left = X.digs.filter(g => !SV.found[g.k]); let best = null, bd = 32; for (const g of left) { const dd = hd(g.p, D.pos); if (dd < bd) { bd = dd; best = g; } }
      if (!best) { say('🐺 Olfatea… no queda nada enterrado por aquí'); if (L) { L.sniff = { x: pl.pos.x + rnd(-4, 4), z: pl.pos.z + rnd(-4, 4), t: 0 }; } return; }
      if (L) { L.goal = { x: best.p.x, z: best.p.z, dig: best, t: 0 }; } DU.dig = best; say('🐺 ¡Busca! El lobo sigue un olor…'); try { petVoice(D, 'yip', 0.4); } catch (e) {} addVin(2); return; }
    if (d > 7) { if (L) { L.goal = null; L.dashT = 1.2; } say('🐺 ¡Ven!'); try { petVoice(D, 'yip', 0.4); } catch (e) {} return; }
    const k = infuse();
    if (pl.ground && hs > 3.5 && d < 4.5) { // carga en dupla
      payInfuse(k); DU.launch = { dir: f.clone(), sp: 13.5, t: 0.55, keepY: true }; pl.vel.x = f.x * 13.5; pl.vel.z = f.z * 13.5; pl.trick = true;
      if (L) L.dashT = 0.9; DU.trail = 1.0; DU.trailK = k; try { puff(pl.pos, 8, 0.8); } catch (e) {} whoosh(300, 1600, 0.6, 0.09);
      for (const o of physObjs()) { const b = o.body; if (!b) continue; const v = V(b.position.x - pl.pos.x, 0, b.position.z - pl.pos.z), Lv = v.length(); if (Lv < 6 && v.normalize().dot(f) > 0.5) { b.wakeUp(); const kk = Math.min(30, 6 + (o.D ? o.D.m : 5) * 0.9) * (1 - Lv / 7); b.applyImpulse(new HM_FIS3.F.C.Vec3(f.x * kk, kk * 0.4, f.z * kk), b.position); } }
      say(k ? EI[k] + ' ¡Carga en dupla de ' + EN[k] + '!' : '🐾 ¡Carga en dupla!'); addVin(3); addEsp(3); return;
    }
    if (d < 4.5) { // salto en dupla: el lobo se pone bajo tus pies y te impulsa
      payInfuse(k); const up = P.jump * (k === 'viento' ? 1.9 : 1.6) * (SP.on ? 1.15 : 1);
      if (L) { L.forceJump = true; L.goal = { x: pl.pos.x, z: pl.pos.z, t: 0, brief: 0.6 }; }
      pl.vel.y = up; pl.vel.x = f.x * Math.max(3.2, hs); pl.vel.z = f.z * Math.max(3.2, hs); pl.ground = false; pl.jumped = true; pl.trick = true;
      DU.launch = { dir: f.clone(), sp: Math.max(3.2, hs), t: 0.5 }; try { AN.flipDur = 0.7; AN.flipT = 1e-4; AN.flipDir = 1; setState('air'); puff(pl.pos, 8, 0.8); } catch (e) {}
      if (k === 'viento') DU.glide = 2.2; if (k === 'tierra') DU.quake = true; if (k === 'fuego' || k === 'agua') { DU.trail = 1.2; DU.trailK = k; }
      wave(pl.pos.clone(), k ? EC[k] : 0xffe9a8, 2.5, 0.5); tone(330, 0.25, 'triangle', 0.05); tone(495, 0.35, 'triangle', 0.04, 0.08);
      say(k ? EI[k] + ' ¡Salto en dupla de ' + EN[k] + '!' : '🐾 ¡Salto en dupla!'); addVin(3); addEsp(3); return;
    }
    if (L) { L.goal = null; L.dashT = 0.8; } say('🐺 ¡Aquí!');
  }
  function digTick(dt) {
    const L = LC(), D = duo(); if (!L || !L.goal || !D) return; const G = L.goal; G.t += dt;
    if (G.brief !== undefined) { if (G.t > G.brief) L.goal = null; return; }
    if (G.dig && hd(D.pos, G) < 0.9) { G.digT = (G.digT || 0) + dt; D.headX = lerp(D.headX || 0, 0.7, 0.2); if (Math.random() < dt * 12) try { puff(D.pos.clone().add(V(Math.sin(D.face) * 0.4, 0, Math.cos(D.face) * 0.4)), 1, 0.3); } catch (e) {}
      if (G.digT > 1.6) { const g = G.dig; SV.found[g.k] = Date.now(); save(); g.s.material.opacity = 0; spark(0xbfa8ff, g.p.clone().add(V(0, 0.4, 0)), V(0, 2.5, 0), 18, 0.5, 1.2, 0.5, 1); chord([659, 784, 988], 1, 0.045, 0.09);
        say('🐺 El lobo desenterró: ' + g.n + ' (' + Object.keys(SV.found).length + '/' + X.digs.length + ')', '#e0d4ff'); addEsp(8); addVin(4); L.goal = null; DU.dig = null; try { petVoice(D, 'yip', 0.5); } catch (e) {} } }
    if (G.t > 20) L.goal = null;
  }

  /* =============== poder espiritual =============== */
  const SP = { on: false, t: 0, dur: 20, speedK: 1.22, spd: false };
  function spiritOn() {
    if (SP.on || !here()) return; if (!allShr()) { say('💠 Despierta los 4 santuarios del claro para liberar tu espíritu (' + nShr() + '/4)', '#cfe3ff'); return; }
    if (SV.esp < 100) { say('💠 Tu espíritu todavía no está lleno (' + Math.floor(SV.esp) + '%)', '#cfe3ff'); return; }
    SP.on = true; SP.t = 0; SV.esp = 0; save(); EL.ess = 100;
    if (!SP.spd) { P.speed *= SP.speedK; SP.spd = true; }
    beam(pl.pos.clone(), EC.esp, 24, 3); wave(pl.pos.clone(), EC.esp, 14, 1.6); spark(EC.esp, pl.pos.clone().add(V(0, 1, 0)), V(0, 3, 0), 40, 0.7, 1.6, -0.6, 2.5);
    chord([196, 262, 330, 392, 523, 659, 784], 3, 0.05, 0.12); whoosh(200, 3000, 2, 0.08);
    say('🌕 PODER ESPIRITUAL · durante 20 s controlas todo: los objetos, el viento, el fuego, el agua y la tierra te obedecen', '#fff1b8');
    try { const c = CL(); if (c.weather && c.weather !== 'despejado') { c.weather = 'despejado'; c.wT = 200; setTimeout(() => say('☀️ El cielo te obedece y se despeja', '#fff1b8'), 1400); } } catch (e) {}
    try { const F = self.HM_FOGATA; if (F && !F.lit) { F.lit = true; F.t = 120; } } catch (e) {}
    try { const e = E(); e.S.shake = 1; e.dropLeaf(12); } catch (e) {}
    try { const A = VA(); for (const B of A.BIRDS || []) { B.calm = true; setTimeout(() => { B.calm = false; }, 40000); } } catch (e) {}
    try { const B = self.HM_BOSQUE; if (B && B.X) for (const t of B.X.trees || []) t.shake = 1; } catch (e) {}
    document.documentElement.classList.add('hm-esp');
  }
  function spiritOff() { if (!SP.on) return; SP.on = false; if (SP.spd) { P.speed /= SP.speedK; SP.spd = false; } document.documentElement.classList.remove('hm-esp'); endControl(); say('El poder espiritual se calma… vuelve a llenarlo en el claro', '#cfe3ff'); chord([784, 659, 523, 392], 1.6, 0.04, 0.12); }
  function spiritBlast(k) {
    const f = fwd(); wave(pl.pos.clone(), EC[k], 9, 0.9);
    for (const o of physObjs()) { const b = o.body; if (!b) continue; const v = V(b.position.x - pl.pos.x, 0, b.position.z - pl.pos.z), L = v.length(); if (L > 16) continue; b.wakeUp();
      const dir = k === 'viento' ? f.clone() : k === 'tierra' ? V(0, 1, 0) : v.normalize(); const kk = 10 * (1 - L / 18);
      b.velocity.set(b.velocity.x + dir.x * kk, b.velocity.y + (k === 'tierra' ? 9 : 3) * (1 - L / 18), b.velocity.z + dir.z * kk); }
    if (k === 'fuego') { for (const b of X.shrines.fuego.br) b.lit = Math.max(b.lit, 30); if (X.zarza && !SV.zarza && hd(pl.pos, X.zarza.p) < 10) burnZarza(); }
    if (k === 'agua') { try { const c = CL(); if (c.weather === 'despejado') { c.weather = 'lluvia'; c.wT = 40; say('🌧 Llamaste a la lluvia', '#cfe3ff'); } else { c.weather = 'despejado'; c.wT = 200; say('☀️ Detuviste la lluvia', '#fff1b8'); } } catch (e) {} }
    if (k === 'viento') { const W0 = self.HM_VIENTO; if (W0) { W0.gust = 1; W0.k = 1; } try { E().S.shake = 1; E().dropLeaf(10); } catch (e) {} }
    if (k === 'tierra') { try { E().S.shake = 0.8; } catch (e) {} for (let i = 0; i < 12; i++) spark(0x9fe07a, pl.pos.clone().add(V(rnd(-4, 4), 0.2, rnd(-4, 4))), V(0, 2, 0), 1, 0.4, 1.4, -0.3, 0.5); }
  }
  function spiritTick(dt) {
    SP.t += dt; if (SP.t >= SP.dur || !here()) { spiritOff(); return; }
    const left = SP.dur - SP.t;
    // todo lo que está cerca flota despacio a tu alrededor
    if (!(EL.hold && SV.el === 'viento')) for (const o of physObjs()) { const b = o.body; if (!b) continue; const L = Math.hypot(b.position.x - pl.pos.x, b.position.z - pl.pos.z); if (L > 14) continue;
      b.wakeUp(); const tgY = X.C.y + 1.2 + Math.sin(SP.t * 1.5 + b.id) * 0.5 + (o.D && o.D.m > 25 ? 0.2 : 0.9); b.velocity.y = lerp(b.velocity.y, (tgY - b.position.y) * 2.2, 0.12); b.velocity.x *= 0.97; b.velocity.z *= 0.97; if (b.angularVelocity) b.angularVelocity.set(0.3, 0.6, 0.2); }
    if (!pl.ground && pl.vel.y < -3) pl.vel.y = -3;   // caes despacio
    if (Math.random() < dt * 14) spark(Math.random() < 0.5 ? EC.esp : 0xffffff, pl.pos.clone().add(V(Math.cos(SP.t * 4) * 0.8, 1 + Math.sin(SP.t * 3) * 0.6, Math.sin(SP.t * 4) * 0.8)), V(0, 1, 0), 1, 0.35, 0.9, -0.5, 0.3);
    const vg = document.getElementById('espVig'); if (vg) vg.style.opacity = String(0.55 + 0.25 * Math.sin(SP.t * 3) * (left < 4 ? left / 4 : 1));
  }

  /* =============== ✋ acciones en el claro =============== */
  let canto = null;   // la melodía de la Piedra del espíritu
  function regUso() {
    const U = self.HM_USO; if (!U || X.uso) return; X.uso = true;
    const busy = () => !!(self.HM_RIDE && HM_RIDE.k);
    // acariciar al lobo
    U.add({ test: () => { const D = duo(); if (!D || busy()) return false; const d = hd(D.pos, pl.pos); return d < 1.9 && Math.abs(D.pos.y - pl.pos.y) < 0.8 ? d * 0.6 : false; }, label: () => '🐾 Acariciar al lobo',
      act: () => { const D = duo(); if (!D) return; D.face = Math.atan2(pl.pos.x - D.pos.x, pl.pos.z - D.pos.z); pl.face = Math.atan2(D.pos.x - pl.pos.x, D.pos.z - pl.pos.z); try { AN.gest = { kind: 'palm', t: 0, dur: 0.8 }; } catch (e) {}
        for (let i = 0; i < 5; i++) spark(0xff8fb8, D.g.position.clone().add(V(0, 1, 0)), V(0, 1.5, 0), 1, 0.35, 1.2, -0.4, 0.5); try { petVoice(D, 'yip', 0.3); } catch (e) {} addVin(4); addEsp(2);
        say(['🐺 El lobo cierra los ojos y mueve la cola', '🐺 Se apoya en tu pierna', '🐺 Te lame la mano', '🐺 Se echa a tus pies, tranquilo'][Math.floor(Math.random() * 4)] + ' · vínculo ' + Math.floor(SV.vin) + '%', '#ffd6e6'); } });
    // piedras de canto
    U.add({ test: () => { if (!X.built || busy()) return false; let b = null, bd = 1.4; for (const s of X.stones) { const d = Math.hypot(pl.pos.x - (X.C.x + s.x), pl.pos.z - (X.C.z + s.z)); if (d < bd) { bd = d; b = s; } } X.nearStone = b; return b ? bd : false; },
      label: () => '🎵 Tocar la piedra', act: () => touchStone(X.nearStone) });
    // la Piedra del espíritu: escuchar el canto
    U.add({ test: () => !X.built || busy() || hd(pl.pos, X.C) > 2.2 ? false : 1.2, label: () => SV.canto ? '💠 La piedra vibra contigo' : nShr() >= 2 ? '🎶 Escuchar el canto de la piedra' : '💠 Tocar la Piedra del espíritu (' + nShr() + '/4)',
      act: () => { if (SV.canto) { addEsp(1); spark(EC.esp, X.C.clone().add(V(0, 2.4, 0)), V(0, 1, 0), 8, 0.4, 1); tone(523, 1, 'sine', 0.04); return; }
        if (nShr() < 2) { say('💠 La piedra duerme. Cuatro cuencos vacíos: viento, tierra, fuego y agua. Despierta los santuarios del claro', '#cfe3ff'); tone(196, 1.4, 'sine', 0.05); return; }
        const seq = []; while (seq.length < 5) { const i = Math.floor(Math.random() * 8); if (seq[seq.length - 1] !== i) seq.push(i); } canto = { seq, i: 0, t: 0, play: 0, playT: 0 }; say('🎶 Escucha… y repite el canto tocando las piedras', '#e0d4ff'); } });
    // sentarse en el tronco
    U.add({ test: () => { if (!X.built || busy() || !VA()) return false; const d = hd(pl.pos, X.bench); return d < 1.3 ? d + 0.3 : false; }, label: () => '🪵 Sentarse en el tronco',
      act: () => { pl.pos.set(X.bench.x, X.C.y, X.bench.z - 0.45); pl.face = Math.PI; try { VA().startRide('sentado'); } catch (e) {} say('Te sientas. El claro respira a tu alrededor'); addEsp(2); } });
    // el cofre de raíz
    U.add({ test: () => { if (!X.built || busy() || !SV.zarza || SV.cofre) return false; const d = hd(pl.pos, X.cofre.p); return d < 1.5 ? d : false; }, label: () => '🧰 Abrir el cofre de raíz',
      act: () => { SV.cofre = true; save(); X.cofre.open = 0.001; spark(0xffe9a8, X.cofre.p.clone().add(V(0, 0.6, 0)), V(0, 2.5, 0), 22, 0.5, 1.3, 0.2, 1); chord([523, 659, 784, 1047], 1.2, 0.05, 0.1); EL.ess = 100; addEsp(12); say('🧰 Dentro: una pluma de luz. Tu esencia se llena y tu espíritu crece', '#ffe9a8'); } });
    // la pila de piedras
    U.add({ test: () => { if (!X.built || busy() || X.cairn.down) return false; const d = hd(pl.pos, X.cairn.p); return d < 1.4 ? d + 0.2 : false; }, label: () => '🪨 Empujar la pila de piedras',
      act: () => { X.cairn.down = true; const f = fwd(); X.cairn.m.forEach((m, i) => { m.visible = false; try { if (self.HM_FIS3 && HM_FIS3.F && HM_FIS3.F.ready !== false) HM_FIS3.spawn('piedrita', m.position.clone(), V(f.x * 2 + rnd(-1, 1), 1 + i * 0.4, f.z * 2 + rnd(-1, 1))); } catch (e) {} }); tone(150, 0.2, 'triangle', 0.06); tone(120, 0.25, 'triangle', 0.05, 0.12); setTimeout(() => { X.cairn.down = false; X.cairn.m.forEach(m => m.visible = true); }, 90000); } });
    // el anillo de hongos (de noche)
    U.add({ test: () => { if (!X.built || busy() || CL().night < 0.5) return false; const d = hd(pl.pos, X.ring); return d < 1 ? 0.4 : false; }, label: () => '🍄 Quedarte en el anillo de hongos',
      act: () => { const day = Math.floor(((CL().days || 0))); if (SV.hongos === day) { say('🍄 Los hongos ya te saludaron esta noche'); return; } SV.hongos = day; save(); for (let i = 0; i < 24; i++) spark(0x9fd8ff, X.ring.clone().add(V(rnd(-1.2, 1.2), rnd(0.2, 1.8), rnd(-1.2, 1.2))), V(0, 0.6, 0), 1, 0.3, 2.5, -0.15, 0.4); chord([880, 1047, 1319], 1.6, 0.035, 0.2); addEsp(6); say('🍄 Luces pequeñas bailan contigo dentro del anillo', '#cfe3ff'); } });
    // beber del estanque
    U.add({ test: () => { if (!X.built || busy() || !X.pond) return false; const d = hd(pl.pos, X.pond.p); return d < X.pond.r + 0.9 && d > X.pond.r - 0.6 ? 1.6 : false; }, label: () => '💧 Beber del estanque',
      act: () => { try { AN.gest = { kind: 'palm', t: 0, dur: 0.8 }; } catch (e) {} EL.ess = Math.min(100, EL.ess + 35); spark(EC.agua, X.pond.p.clone().add(V(0, 0.2, 0)), V(0, 1, 0), 6, 0.3, 0.7); say('💧 Agua fresca: recuperas esencia'); } });
  }
  function touchStone(s) {
    if (!s) return; s.lit = 1; tone(s.note, 1.6, 'sine', 0.06); tone(s.note * 2, 1.0, 'sine', 0.015); spark(0x9fe8ff, s.gm.position, V(0, 0.8, 0), 4, 0.3, 0.8, -0.3, 0.3);
    try { AN.gest = { kind: 'palm', t: 0, dur: 0.4 }; } catch (e) {}
    if (canto && canto.play >= canto.seq.length) { if (s.i === canto.seq[canto.i]) { canto.i++; if (canto.i >= canto.seq.length) { SV.canto = true; save(); canto = null; addEsp(15); chord([523, 659, 784, 1047, 1319], 2, 0.05, 0.1); wave(X.C.clone(), 0x9fe8ff, 8, 1.2); say('🎶 Repetiste el canto: las piedras te reconocen', '#e0d4ff'); } }
      else { canto = null; tone(150, 0.5, 'sawtooth', 0.03); say('🎶 Esa no era. Vuelve a escuchar en la Piedra del espíritu'); } }
  }
  function cantoTick(dt) {
    if (!canto) return; canto.t += dt;
    if (canto.play < canto.seq.length) { canto.playT -= dt; if (canto.playT <= 0) { const s = X.stones[canto.seq[canto.play]]; s.lit = 1.2; tone(s.note, 1.2, 'sine', 0.06); canto.play++; canto.playT = 0.75; } }
    else if (canto.t > 45) { canto = null; say('🎶 El canto se perdió en el viento'); }
  }

  /* =============== cada cuadro: el lugar vivo =============== */
  function placeTick(dt, now) {
    const W0 = self.HM_VIENTO || { k: 0.4, gust: 0, dir: V(1, 0, 0) }, night = CL().night || 0;
    // molino
    const Sv = X.shrines.viento; if (Sv) { const base = 0.8 + W0.k * 2.2; Sv.w = lerp(Sv.w, base, Math.min(1, dt * 0.35)); Sv.spin += Sv.w * dt; Sv.hub.rotation.z = Sv.spin;
      Sv.acc = Sv.w > 6.5 ? Sv.acc + dt : Math.max(0, Sv.acc - dt * 0.5); if (Sv.acc > 2.2) wake('viento'); Sv.orb.material.opacity = SV.shr.viento ? 0.7 + 0.2 * Math.sin(now * 2) : 0.12 + Math.min(0.6, Sv.acc * 0.25); }
    for (const c of X.chimes) { c.v += (-c.sw * 18 + (Math.sin(now * 2 + c.f) * W0.k * 3 + W0.gust * 2) - c.v * 2) * dt; c.sw += c.v * dt; c.g.rotation.z = c.sw * 0.4; c.cd -= dt;
      if (Math.abs(c.v) > 1.4 && c.cd <= 0 && hd(pl.pos, Sv.p) < 18) { c.cd = 0.6; tone(c.f, 1.4, 'sine', 0.012 + Math.min(0.02, Math.abs(c.v) * 0.004)); } }
    // roca de la tierra: despierta al pararte arriba
    const St = X.shrines.tierra; if (St) { const on = hd(pl.pos, St.p) < 0.95 && pl.pos.y > St.top - 0.25 && pl.ground; St.onT = on ? St.onT + dt : Math.max(0, St.onT - dt);
      if (St.onT > 0.7) wake('tierra'); St.orb.material.opacity = SV.shr.tierra ? 0.7 + 0.2 * Math.sin(now * 1.7) : 0.15 + 0.1 * Math.sin(now * 2) + St.onT * 0.6; St.orb.position.y = St.top + 0.7 + Math.sin(now * 1.3) * 0.08; }
    // braseros
    const Sf = X.shrines.fuego; if (Sf) for (const b of Sf.br) { if (!Sf.perm && b.lit > 0) { b.lit -= dt; if (b.lit <= 0) tone(160, 0.3, 'sine', 0.02); } const on = b.lit > 0, fl = on ? 0.75 + 0.25 * Math.sin(now * 17 + b.p.x) * Math.sin(now * 11 + b.p.z) : 0;
      b.f1.material.opacity = lerp(b.f1.material.opacity, on ? 0.9 * fl : 0, 0.3); b.f2.material.opacity = b.f1.material.opacity; b.f1.scale.setScalar(0.8 + fl * 0.4); b.f1.position.y = X.C.y + 1.15 + Math.sin(now * 9 + b.p.x) * 0.04;
      if (on && Math.random() < dt * 6) spark(0xff8a3a, b.p.clone().add(V(0, 0.25, 0)), V((W0.dir.x || 0) * W0.k, 1.4, (W0.dir.z || 0) * W0.k), 1, 0.25, 0.8, -0.8, 0.15);
      if (!Sf.perm && on && b.lit < 6 && b.lit > 0) { /* avisa que se apaga */ b.f2.material.opacity *= 0.5 + 0.5 * Math.sin(now * 20); } }
    // pila de agua
    const Sa = X.shrines.agua; if (Sa) { Sa.wat.position.y = 0.12 + Sa.lvl * 0.5; Sa.wat.material.opacity = 0.35 + Sa.lvl * 0.5; Sa.lotus.scale.setScalar(Math.max(0.001, lerp(Sa.lotus.scale.x, SV.shr.agua ? 1 : 0.001, 0.03))); Sa.lotus.rotation.y += dt * 0.2; Sa.orb.material.opacity = SV.shr.agua ? 0.6 + 0.2 * Math.sin(now * 1.5) : 0.1 + Sa.lvl * 0.5; }
    // la Piedra del espíritu y su cristal
    if (X.crystal) { const k = allShr() ? 1 : 0; X.crystal.scale.setScalar(lerp(X.crystal.scale.x, k ? 1 : 0.001, 0.02)); X.crystal.rotation.y += dt * (SP.on ? 3 : 0.8); X.crystal.position.y = X.C.y + 2.75 + Math.sin(now * 1.2) * 0.12;
      X.crystalGlow.material.opacity = k ? 0.35 + SV.esp / 100 * 0.4 + (SP.on ? 0.3 : 0) : nShr() * 0.05; X.crystalGlow.scale.setScalar(2 + SV.esp / 50 + (SP.on ? 1.5 : 0)); }
    for (const k of ELS) { const so = X.sockets[k]; if (so && SV.shr[k]) so.gl.material.opacity = 0.6 + 0.25 * Math.sin(now * 2 + ELS.indexOf(k)); }
    // glifos de las piedras
    for (const s of X.stones) { s.lit = Math.max(0, s.lit - dt * 0.8); s.gm.material.opacity = 0.1 + night * 0.25 + s.lit * 0.8 + (SP.on ? 0.4 : 0) + (SV.canto ? 0.12 : 0); }
    // cintas, juncos, pasto alto (con el viento; se apartan al pasar)
    for (const R of X.ribbons) { const a = R.m.geometry.attributes.position, P0 = R.p0; for (let i = 0; i < a.count; i++) { const y = P0[i * 3 + 1], u = -y / 1.1; a.setZ(i, P0[i * 3 + 2] + Math.sin(now * 5 + R.ph - u * 4) * 0.12 * u * (0.3 + W0.k) + W0.k * 0.35 * u); } a.needsUpdate = true; }
    for (const G of [...X.reeds, ...X.grass]) { const dx = G.g.position.x - pl.pos.x, dz = G.g.position.z - pl.pos.z, d = Math.hypot(dx, dz), push = d < 0.9 ? (0.9 - d) / 0.9 : 0;
      const sw = Math.sin(now * 1.8 + G.ph) * 0.06 * (0.4 + W0.k) + W0.k * 0.1; G.g.rotation.z = lerp(G.g.rotation.z, -W0.dir.x * sw + (d > 0.01 ? -dx / d * push * 0.6 : 0), 0.2); G.g.rotation.x = lerp(G.g.rotation.x, W0.dir.z * sw + (d > 0.01 ? dz / d * push * 0.6 : 0), 0.2); }
    for (const Pd of X.pads) { Pd.m.position.y = Pd.y0 + Math.sin(now * 1.3 + Pd.ph) * 0.008; Pd.m.rotation.z += dt * 0.03 * Math.sin(Pd.ph); }
    // faroles y hongos de noche
    for (const L of X.lanterns) L.s.material.opacity = night * (0.75 + 0.2 * Math.sin(now * 7 + L.ph) * Math.sin(now * 3.1 + L.ph)) * L.base + 0.04;
    for (const H of X.shrooms) H.gl.material.opacity = night * (0.5 + 0.4 * Math.sin(now * 1.3 + H.ph)) + (SP.on ? 0.3 : 0);
    // lo enterrado: brilla apenas (más de noche, con el espíritu o cuando el lobo olfatea cerca)
    for (const g of X.digs) g.s.material.opacity = SV.found[g.k] ? 0 : 0.04 + night * 0.18 + (SP.on ? 0.5 : 0) + 0.05 * Math.sin(now * 2 + g.p.x);
    // el cofre se abre
    if (X.cofre && X.cofre.open > 0 && X.cofre.open < 1) { X.cofre.open = Math.min(1, X.cofre.open + dt * 1.5); X.cofre.lid.rotation.x = -1.6 * sm(X.cofre.open); }
    // zarzas que se queman
    const Z = X.zarza; if (Z && Z.gone && Z.g.visible) { Z.gone += dt; Z.g.scale.setScalar(Math.max(0.01, 1 - (Z.gone - 1) * 0.8)); if (Math.random() < 0.5) spark(0xff6a20, Z.p.clone().add(V(rnd(-1, 1), rnd(0.3, 1.2), rnd(-0.5, 0.5))), V(0, 1.5, 0), 1, 0.4, 0.7, -1, 0.3); if (Z.gone > 2.3) Z.g.visible = false; }
    // polen y rayos de luz
    if (X.pollen) { const P = X.pollen.P, ph = X.pollen.ph; for (let i = 0; i < ph.length; i++) { P[i * 3] += (Math.sin(now * 0.4 + ph[i]) * 0.15 + W0.dir.x * W0.k * 0.25) * dt; P[i * 3 + 1] += Math.sin(now * 0.7 + ph[i] * 2) * 0.08 * dt; P[i * 3 + 2] += (Math.cos(now * 0.37 + ph[i]) * 0.15 + W0.dir.z * W0.k * 0.25) * dt;
        if (Math.hypot(P[i * 3] - X.C.x, P[i * 3 + 2] - X.C.z) > 10.5) { const a = rnd(0, 6.28), r = rnd(0, 6); P[i * 3] = X.C.x + Math.cos(a) * r; P[i * 3 + 2] = X.C.z + Math.sin(a) * r; } }
      X.pollen.pts.geometry.attributes.position.needsUpdate = true; X.pollen.pts.material.opacity = 0.5 + night * 0.4; X.pollen.pts.material.color.setHex(night > 0.5 ? 0xb8ffcf : 0xfff2b0); }
    const sun = (1 - night) * (CL().weather === 'despejado' ? 1 : 0.25); for (const [i, m] of X.rays.entries()) m.material.opacity = sun * (0.05 + 0.025 * Math.sin(now * 0.6 + i * 2));
    if (X.archLan) X.archLan.rotation.y += dt * 0.5 * W0.k;
  }

  /* =============== movimiento: lanzamientos, planeo, manada, estelas =============== */
  function moveTick(dt) {
    // los lanzamientos no se frenan en el aire (44 frenaba al ritmo del despegue)
    const Lh = DU.launch; if (Lh) { Lh.t -= dt; const along = pl.vel.x * Lh.dir.x + pl.vel.z * Lh.dir.z; if (along < Lh.sp) { pl.vel.x += Lh.dir.x * (Lh.sp - along); pl.vel.z += Lh.dir.z * (Lh.sp - along); } if (Lh.t <= 0 || (pl.ground && !Lh.keepY && Lh.t < 0.4)) DU.launch = null; }
    try { if (self.HM_PESO && HM_PESO.L && !pl.ground && DU.launch) HM_PESO.L.takeoff = Math.max(HM_PESO.L.takeoff || 0, DU.launch.sp); } catch (e) {}
    if (DU.glide > 0) { DU.glide -= dt; if (!pl.ground && pl.vel.y < -1.6) pl.vel.y = lerp(pl.vel.y, -1.6, 0.3); if (!pl.ground && Math.random() < dt * 20) spark(EC.viento, pl.pos.clone().add(V(rnd(-0.4, 0.4), 0.6, rnd(-0.4, 0.4))), V(-pl.vel.x * 0.2, 0.3, -pl.vel.z * 0.2), 1, 0.3, 0.5, 0, 0.2); if (pl.ground) DU.glide = 0; }
    if (DU.quake && pl.ground && !DU.wasGround) { DU.quake = false; wave(pl.pos.clone(), EC.tierra, 6, 0.8); try { E().S.shake = Math.max(E().S.shake, 0.6); } catch (e) {} tone(70, 0.6, 'sine', 0.12);
      for (const o of physObjs()) { const b = o.body; if (!b) continue; const v = V(b.position.x - pl.pos.x, 0, b.position.z - pl.pos.z), L = v.length(); if (L < 6 && L > 0.1) { b.wakeUp(); v.normalize(); const kk = (1 - L / 6) * 8; b.velocity.set(b.velocity.x + v.x * kk, b.velocity.y + 5 * (1 - L / 6), b.velocity.z + v.z * kk); } }
      for (let i = 0; i < 10; i++) spark(0x9fe07a, pl.pos.clone().add(V(rnd(-2.5, 2.5), 0.1, rnd(-2.5, 2.5))), V(0, 1.5, 0), 1, 0.35, 1.2, -0.2, 0.3); }
    if (pl.ground && DU.quake && DU.wasGround) DU.quake = false;
    DU.wasGround = pl.ground;
    // estela elemental de la dupla (fuego enciende, agua llena y apaga): la deja el lobo y el chico
    if (DU.trail > 0 && DU.trailK) { DU.trail -= dt; const D = duo(); const ps = [pl.pos.clone().add(V(0, 0.5, 0))]; if (D) ps.push(D.g.position.clone().add(V(0, 0.5, 0)));
      for (const p of ps) { if (Math.random() < 0.7) spark(EC[DU.trailK], p, V(0, 0.6, 0), 1, 0.45, 0.7, -0.3, 0.3); elemAt(DU.trailK, p.clone().add(V(0, 0.4, 0)), dt * 3); } }
    // ritmo de manada: corres al lado del lobo un rato → más rápido
    const D = duo(); const hs = Math.hypot(pl.vel.x, pl.vel.z);
    const togeth = D && pl.ground && hs > 4 && hd(D.pos, pl.pos) < 3.2 && (D.speed || 0) > 3;
    DU.pack = togeth ? DU.pack + dt : Math.max(0, DU.pack - dt * 2);
    if (!DU.packOn && DU.pack > 1.3) { DU.packOn = true; P.speed *= 1.12; say('🐾 Ritmo de manada', '#ffe9a8'); addVin(1); }
    if (DU.packOn && (DU.pack <= 0.2 || !D)) { DU.packOn = false; P.speed /= 1.12; }
    if (DU.packOn && Math.random() < dt * 10) spark(0xffe9a8, pl.pos.clone().add(V(rnd(-0.3, 0.3), 0.3, rnd(-0.3, 0.3))), V(-pl.vel.x * 0.15, 0.4, -pl.vel.z * 0.15), 1, 0.25, 0.45, 0, 0.1);
    if (DU.packOn) { DU.packT = (DU.packT || 0) + dt; if (DU.packT > 4) { DU.packT = 0; addVin(1); addEsp(1); } }
  }

  /* =============== interfaz =============== */
  const css = document.createElement('style');
  css.textContent =
    '#bPow{display:none!important}' +
    '#elBar{position:fixed;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(214px + env(safe-area-inset-bottom,0px));z-index:41;display:none;gap:6px;align-items:center}#elBar.on{display:flex}' +
    '#elBar button{all:unset;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:19px;background:rgba(14,12,22,.7);border:2px solid rgba(255,255,255,.22);cursor:pointer;position:relative}#elBar button.on{border-color:#ffe9a8;background:rgba(80,60,20,.75);box-shadow:0 0 10px rgba(255,233,168,.6)}#elBar button.lk::after{content:"";position:absolute;right:-1px;bottom:-1px;width:9px;height:9px;border-radius:50%;background:#ffd54a;border:1px solid #111}' +
    '#bElem{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:41;min-width:68px;height:58px;padding:0 12px;border-radius:29px;border:2px solid rgba(255,255,255,.45);background:rgba(40,24,60,.75);color:#fff;font:700 14px system-ui;display:none;align-items:center;gap:6px;touch-action:none;overflow:hidden}#bElem.on{display:flex}#bElem b{font-size:22px}#bElem small{display:block;font-size:9px;opacity:.75;font-weight:600}#bElem i{position:absolute;left:0;bottom:0;height:4px;background:#9fe8ff;transition:width .2s}#bElem.hold{border-color:#ffe9a8;box-shadow:0 0 16px rgba(255,233,168,.7)}' +
    '#bDupla{position:fixed;right:calc(118px + env(safe-area-inset-right,0px));bottom:calc(186px + env(safe-area-inset-bottom,0px));z-index:41;width:66px;height:66px;border-radius:50%;border:2px solid rgba(255,233,168,.6);background:rgba(40,30,14,.72);color:#fff;font:700 11px system-ui;display:none;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;touch-action:none}#bDupla.on{display:flex}#bDupla b{font-size:22px}#bDupla.cd{opacity:.5}' +
    '#bEsp{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(266px + env(safe-area-inset-bottom,0px));z-index:41;width:60px;height:60px;border-radius:50%;border:2px solid #ffe9a8;background:radial-gradient(circle,#fff6d0 0%,#e8b64a 60%,#6a4a10 100%);color:#2a1a00;font:800 26px system-ui;display:none;align-items:center;justify-content:center;animation:hmEspP 1.2s ease-in-out infinite;touch-action:none}#bEsp.on{display:flex}@keyframes hmEspP{0%,100%{box-shadow:0 0 8px 2px rgba(255,233,168,.6)}50%{box-shadow:0 0 22px 8px rgba(255,233,168,.95)}}' +
    '#claroHud{position:fixed;left:calc(14px + env(safe-area-inset-left,0px));top:calc(58px + env(safe-area-inset-top,0px));z-index:6;display:none;flex-direction:column;gap:4px;padding:7px 10px;border-radius:12px;background:rgba(14,12,22,.62);border:1px solid rgba(255,233,168,.3);font:600 11.5px/1.15 system-ui;color:#f3ece0;pointer-events:none;min-width:150px}#claroHud.on{display:flex}#claroHud .r{display:flex;align-items:center;gap:6px}#claroHud .bar{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}#claroHud .bar i{display:block;height:100%}#claroHud .sh{letter-spacing:2px}' +
    '#espVig{position:fixed;inset:0;pointer-events:none;z-index:4;background:radial-gradient(ellipse at center,rgba(255,240,190,0) 50%,rgba(255,214,120,.42) 100%);opacity:0;transition:opacity .5s}html:not(.hm-esp) #espVig{opacity:0!important}' +
    'html.hm-foto #elBar,html.hm-foto #bElem,html.hm-foto #bDupla,html.hm-foto #bEsp,html.hm-foto #claroHud,html.hm-rep #elBar,html.hm-rep #bElem,html.hm-rep #bDupla,html.hm-rep #bEsp,html.hm-rep #claroHud{visibility:hidden!important}';
  document.head.appendChild(css);
  const elBar = document.createElement('div'); elBar.id = 'elBar';
  const bE = document.createElement('button'); bE.type = 'button'; bE.id = 'bElem';
  const bD = document.createElement('button'); bD.type = 'button'; bD.id = 'bDupla'; bD.innerHTML = '<b>🐾</b>Dupla'; bD.setAttribute('aria-label', 'Acción en dupla con el lobo (mantener: ¡Busca!)');
  const bS = document.createElement('button'); bS.type = 'button'; bS.id = 'bEsp'; bS.textContent = '🌕'; bS.setAttribute('aria-label', 'Despertar el poder espiritual');
  const hud = document.createElement('div'); hud.id = 'claroHud';
  const vig = document.createElement('div'); vig.id = 'espVig';
  for (const el of [elBar, bE, bD, bS, hud, vig]) document.body.appendChild(el);
  for (const el of [elBar, bE, bD, bS]) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  function drawEl() { elBar.innerHTML = ELS.map((k, i) => `<button type="button" data-k="${k}" class="${SV.el === k ? 'on' : ''}${SV.shr[k] ? ' lk' : ''}" aria-label="${EN[k]}${SV.shr[k] ? ' (santuario despierto)' : ''} · tecla ${i + 1}">${EI[k]}</button>`).join(''); }
  function pickEl(k) { if (!ELS.includes(k)) return; SV.el = k; save(); syncPoder(); drawEl(); say(EI[k] + ' ' + EN[k] + ' · toca para un golpe, mantén para controlarlo', '#e0f2ff'); }
  elBar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickEl(b.dataset.k); });
  drawEl();
  // ✨: tocar = golpe rápido · mantener = controlar
  let eDown = 0, eHeld = false;
  const ePress = () => { eDown = performance.now(); eHeld = false; }, eRel = () => { if (!eDown) return; const long = eHeld; eDown = 0; eHeld = false; if (long) endControl(); else quickCast(); };
  bE.addEventListener('touchstart', e => { e.preventDefault(); ePress(); }, { passive: false }); bE.addEventListener('touchend', e => { e.preventDefault(); eRel(); }, { passive: false }); bE.addEventListener('touchcancel', () => eRel());
  bE.addEventListener('mousedown', e => { e.preventDefault(); ePress(); }); addEventListener('mouseup', () => { if (eDown) eRel(); });
  // Q: 50 ya lanza el golpe al apretar; aquí, mantener = controlar
  let qDown = 0; addEventListener('keydown', e => { if (!here()) return; if (e.code === 'KeyQ' && !e.repeat) { qDown = performance.now(); syncPoder(); setTimeout(() => { try { const j = J(); if (j && j.POW && j.POW.cd > 1.0) { elemAt(SV.el, pl.pos.clone().addScaledVector(fwd(), 2.4).add(V(0, 0.9, 0)), 1); addEsp(1.5); EL.tint = 2.5; EL.tintK = SV.el; if (!SP.on) EL.ess = Math.max(0, EL.ess - 10); if (SP.on) spiritBlast(SV.el); } } catch (er) {} }, 0); }
    if (/^Digit[1-4]$/.test(e.code) && !e.repeat) pickEl(ELS[+e.code.slice(5) - 1]);
    if (e.code === 'KeyT' && !e.repeat) { tDown = performance.now(); }
    if (e.code === 'KeyV' && !e.repeat) spiritOn(); });
  addEventListener('keyup', e => { if (e.code === 'KeyQ') { qDown = 0; endControl(); } if (e.code === 'KeyT' && tDown) { dupla(performance.now() - tDown > 500); tDown = 0; } });
  let tDown = 0, dDown = 0;
  const dPress = () => { dDown = performance.now(); }, dRel = () => { if (!dDown) return; dupla(performance.now() - dDown > 500); dDown = 0; };
  bD.addEventListener('touchstart', e => { e.preventDefault(); dPress(); }, { passive: false }); bD.addEventListener('touchend', e => { e.preventDefault(); dRel(); }, { passive: false });
  bD.addEventListener('mousedown', e => { e.preventDefault(); dPress(); }); bD.addEventListener('mouseup', e => { e.preventDefault(); dRel(); });
  bS.addEventListener('touchstart', e => { e.preventDefault(); spiritOn(); }, { passive: false }); bS.addEventListener('mousedown', e => { e.preventDefault(); spiritOn(); });
  let hudT = 0;
  function uiTick(dt, h) {
    for (const el of [elBar, bE, hud]) el.classList.toggle('on', h);
    bD.classList.toggle('on', h); bS.classList.toggle('on', h && (SP.on || (allShr() && SV.esp >= 100)));
    if (!h) return;
    const held = eDown && performance.now() - eDown > 280; if (held && !eHeld) { eHeld = true; startControl(); }
    if (qDown && performance.now() - qDown > 280 && !EL.hold) startControl();
    bE.classList.toggle('hold', EL.hold); bD.classList.toggle('cd', DU.cd > 0);
    const lbl = EI[SV.el] + '|' + Math.round(EL.ess / 5) + '|' + (SP.on ? 1 : 0); if (bE.dataset.l !== lbl) { bE.dataset.l = lbl; bE.innerHTML = '<b>' + EI[SV.el] + '</b><span>' + EN[SV.el] + '<small>' + (SP.on ? 'sin límite' : 'mantén = controlar') + '</small></span><i style="width:' + EL.ess + '%"></i>'; }
    hudT -= dt; if (hudT <= 0) { hudT = 0.25;
      const sh = ELS.map(k => SV.shr[k] ? EI[k] : '◌').join('');
      hud.innerHTML = '<div class="r"><span>💠</span><div class="bar"><i style="width:' + (SP.on ? (1 - SP.t / SP.dur) * 100 : SV.esp) + '%;background:' + (SP.on ? '#fff1b8' : allShr() ? 'linear-gradient(90deg,#9fe8ff,#ffe9a8)' : '#9fb8d8') + '"></i></div><span>' + (SP.on ? Math.ceil(SP.dur - SP.t) + ' s' : Math.floor(SV.esp) + '%') + '</span></div>' +
        '<div class="r"><span>🐾</span><div class="bar"><i style="width:' + SV.vin + '%;background:#ffb7d0"></i></div></div><div class="r sh">' + sh + '<span style="letter-spacing:0;opacity:.7;margin-left:4px">' + (DU.packOn ? '· manada' : duo() ? '' : '· 🐺 lejos') + '</span></div>'; }
  }

  /* =============== llegar al claro =============== */
  function startPos() { return W(11.6, 0).add(V(0, 0.05, 0)); }
  function faceIn() { try { pl.face = -Math.PI / 2; cam.yaw = pl.face + Math.PI; cam.pitch = 0.26; cam.cur.set(pl.pos.x, pl.pos.y + 1.5, pl.pos.z); } catch (e) {} }
  function goClaro(quiet) {
    if (!inLab()) try { HM_LAB.enter(); } catch (e) {}
    const e = E(); if (!e) return; try { e.build(); e.S.here = true; } catch (er) {} build();
    const p = startPos(); pl.pos.copy(p); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; try { setState('idle'); } catch (er) {} faceIn();
    try { if (self.HM_LOBOC && duo()) HM_LOBOC.near(); } catch (er) {}
    if (!quiet) say('✨ El Claro de los elementos', '#ffe9a8');
  }
  try { const Z = self.HM_ZONAS_EXTRA; if (Z) Z.unshift(['✨ Claro de los elementos', () => goClaro()]); } catch (e) {}
  // el juego empieza en el claro (el Creator sigue usando la sala de pruebas)
  try { const st0 = self.HM_LAB_START; self.HM_LAB_START = () => {
      if (EMBED || (self.HM_SALA && HM_SALA.S.test && !(self.HM_ESC && HM_ESC.S.here) && SV.v)) return st0 ? st0() : null;
      try { const e = E(); if (e) { e.start(); build(); setTimeout(faceIn, 30); if (!SV.v) { SV.v = 1; save(); setTimeout(intro, 1600); } return startPos(); } } catch (er) { console.error('Claro', er); }
      return st0 ? st0() : null; }; } catch (e) {}
  function intro() { say('✨ El Claro de los elementos. Cuatro santuarios duermen: despiértalos con tus elementos y con tu lobo', '#ffe9a8'); setTimeout(() => say('🐾 Toca 🐾 cerca del lobo para saltar juntos · mantén ✨ para controlar un elemento', '#e0f2ff'), 4200); }
  // el lobo te acompaña desde el comienzo (una vez; después manda el botón 🧒/🧒🐺/🐺)
  if (!EMBED) setTimeout(() => { try { if (!localStorage.getItem('hm-claro-lobo')) { localStorage.setItem('hm-claro-lobo', '1'); if (self.HM_QUIENX && self.HM_QUIEN === 'nino') HM_QUIENX.setWho('juntos', true); } } catch (e) {} }, 2600);

  /* =============== cada cuadro =============== */
  try { const up0 = update; update = function (dt) { const r = up0(dt); try { if (X.built && inLab() && !paused()) moveTick(Math.min(0.05, dt)); } catch (e) { if (!X.errM) { X.errM = 1; console.error('Claro · movimiento', e); } } return r; }; } catch (e) { console.error('Claro', e); }
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      saveT -= dt; if (saveT > 0 && saveT < 0.3) { saveT = 0; try { localStorage.setItem('hm-claro', JSON.stringify(SV)); } catch (e) {} }
      const e = E(); if (!e || !e.S.built) { uiTick(dt, false); return; } if (!X.built) build(); if (!X.built) return; regUso();
      const h = here() && !paused(); uiTick(dt, h);
      if (paused()) return;
      const gdt = Math.min(0.05, dt) * (typeof SLOWM !== 'undefined' ? SLOWM.k : 1);
      fxTick(gdt); beamTick(gdt); waveTick(gdt); pillarTick(gdt);
      if (!h) { if (EL.hold) endControl(); if (SP.on) spiritOff(); return; }
      DU.cd = Math.max(0, DU.cd - gdt); EL.tint = Math.max(0, EL.tint - gdt);
      if (!EL.hold && !SP.on) EL.ess = Math.min(100, EL.ess + gdt * (6 + (SV.shr[SV.el] ? 3 : 0)));
      if (EL.hold) controlTick(gdt);
      if (SP.on) spiritTick(gdt);
      placeTick(gdt, now); cantoTick(gdt); digTick(gdt); wolfAura(duo());
      // estar en el claro también alimenta el espíritu (despacio)
      if (hd(pl.pos, X.C) < 10.5) addEspQuiet(gdt * 0.15);
    } catch (er) { if (!X.err) { X.err = 1; console.error('Claro', er); } }
  };
  function addEspQuiet(n) { const cap = allShr() ? 100 : 60; if (SV.esp < cap) { const b = SV.esp; SV.esp = Math.min(cap, SV.esp + n); if (SV.esp >= 100 && b < 100) { say('🌕 Tu espíritu está lleno: toca 🌕 (V) para despertarlo', '#fff1b8'); } if (Math.floor(SV.esp) !== Math.floor(b)) save(); } }
  self.HM_CLARO = { SV, X, EL, DU, SP, build, goClaro, wake, dupla, spiritOn, spiritOff, quickCast, startControl, endControl, pickEl, elemAt, addEsp };
})();
} catch (e) { console.error('Claro', e); }
