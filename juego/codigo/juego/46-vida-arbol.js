try {   // Escenario 1 · el árbol vivo, los animales y el personaje en el lugar (28 nov 2026)
/* Ideas del documento «human-ideas-escenario1»:
   A · árbol: 1 la copa respira (brillo que late, más de noche) · 2 raíces que se iluminan al pisarlas · 3 marcas de agarre en la corteza
       · 4 columpio de cuerda y tabla (✋ subirse; el stick da impulso; Saltar = salir volando) · 5 nido con pájaros · 6 frutos: ✋ recoger,
       ✋ lanzar, mantener ✋ = comer (a veces dejan semilla) · 7 hueco en el tronco con un secreto · 8 cambia con la estación (lo manda 47)
       · 9 la rama más alta y delgada se quiebra si te cuelgas mucho rato y vuelve a crecer.
   B · animales: 10 mariposas (de día, huyen de ti) y luciérnagas (de noche, van a la luz) · 11 pájaros que se posan, picotean, huyen,
       se van al sacudir el árbol y cantan (sonido 3D) · 12 ardilla que corre al árbol y trepa · 13 saltamontes que saltan del pasto.
   F · personaje: 32 mira lo que pasa cerca · 33 quieto un rato: se sienta apoyado en el tronco o se acuesta en el pasto · 34 se sacude
       si le caen hojas · 35 roza el pasto con las manos al caminar · 36 a la sombra del árbol se relaja.
   G · 37 cuerda para trepar colgando de una rama (✋ agarrarse, stick arriba/abajo, Saltar = soltarse).
   H · 43 ✋ tocar el árbol: orbes de luz y un eco · 44 de noche la sombra avanza desde el borde y el árbol protege un círculo de luz
       · 45 partículas de esencia que van hacia el árbol.
   Botón ✋ (contextual, abajo al centro; tecla E): aparece solo cuando hay algo que hacer. Lo usan también 48 (palitos, fogata, marcas,
   plantar). self.HM_USO, self.HM_RIDE, self.HM_LOOKAT, self.HM_POSE_LOCK. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const say = (t, c) => { try { flash(t, c || '#b8e39a'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const E = () => self.HM_ESC, CL = () => self.HM_CLIMA;
  const night = () => { try { return CL().night; } catch (e) { return 0; } }, day = () => 1 - night();
  const here = () => { const e = E(); return !!(e && e.S.built && inLab() && e.inside()); };
  const paused = () => !!(self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on);
  const SAVE = Object.assign({ seeds: 0, secret: false, marks: [], plants: [] }, (() => { try { return JSON.parse(localStorage.getItem('hm-esc') || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('hm-esc', JSON.stringify(SAVE)); } catch (e) {} };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const glow = (col, s, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op === undefined ? 1 : op })); m.scale.setScalar(s); return m; };
  const trunkC = () => { const e = E(); return V(e.EX, e.LY, e.EZ); };
  const hDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const RST = () => { try { return (self.HM_CEAPI && HM_CEAPI.REST && HM_CEAPI.REST()) || {}; } catch (e) { return {}; } };

  /* =============== botón ✋ (acción según lo que tengas cerca) =============== */
  const USO = self.HM_USO = { list: [], cur: null, add(o) { this.list.push(o); } };
  const css = document.createElement('style');
  css.textContent = '#bUse{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:40;min-width:64px;height:64px;padding:0 14px;border-radius:32px;border:2px solid rgba(255,255,255,.5);background:rgba(20,40,24,.72);color:#fff;font:700 14px system-ui,sans-serif;display:none;align-items:center;gap:6px;touch-action:none}#bUse.on{display:flex}#bUse b{font-size:22px}' +
    '#escVig{position:fixed;inset:0;pointer-events:none;z-index:4;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(8,4,18,.85) 100%);opacity:0;transition:opacity .4s}' +
    'html.hm-rep #bUse{visibility:hidden}';
  document.head.appendChild(css);
  const ub = document.createElement('button'); ub.type = 'button'; ub.id = 'bUse'; document.body.appendChild(ub);
  const vig = document.createElement('div'); vig.id = 'escVig'; document.body.appendChild(vig);
  let uT = 0, uDown = false;
  const uPress = () => { uDown = true; uT = performance.now(); }, uRel = () => { if (!uDown) return; uDown = false; const long = performance.now() - uT > 550; const c = USO.cur; if (c) try { c.act(long); } catch (e) { console.error('Uso', e); } };
  ub.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); uPress(); }, { passive: false });
  ub.addEventListener('touchend', e => { e.preventDefault(); uRel(); }, { passive: false });
  ub.addEventListener('mousedown', e => { e.preventDefault(); uPress(); }); ub.addEventListener('mouseup', () => uRel());
  addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat) uPress(); }); addEventListener('keyup', e => { if (e.code === 'KeyE') uRel(); });
  function usoTick() {
    let best = null, bs = 1e9; if (here() && !paused()) for (const o of USO.list) { let s = false; try { s = o.test(); } catch (e) {} if (s !== false && s !== null && s < bs) { bs = s; best = o; } }
    USO.cur = best; ub.classList.toggle('on', !!best); if (best) { const L = best.label(); if (ub.dataset.l !== L) { ub.dataset.l = L; const i = L.indexOf(' '); ub.innerHTML = '<b>' + L.slice(0, i) + '</b>' + L.slice(i + 1); } }
  }

  /* =============== poses propias (encima del juego, antes que tus animaciones del Creator) =============== */
  const PZ = { k: null, w: 0, add: {} };   // k: pose completa; add: capas que se suman
  const POSES = {
    columpio: { rootY: -0.72, spX: -0.05, hdX: 0.05, thL: -1.45, knL: 1.35, ftL: 0.2, thR: -1.45, knR: 1.35, ftR: 0.2, shL: -2.55, szL: 0.28, elL: -0.55, shR: -2.55, szR: -0.28, elR: -0.55 },
    cuerda: { rootY: 0, spX: 0.05, thL: -0.7, knL: 1.0, ftL: 0.3, thR: -0.35, knR: 0.6, ftR: 0.3, shL: -2.75, szL: 0.12, elL: -0.5, shR: -2.75, szR: -0.12, elR: -0.5 },
    sentado: { rootY: -0.86, spX: -0.2, hdX: 0.12, thL: -1.35, knL: 1.1, ftL: 0.25, thR: -1.25, knR: 0.35, ftR: 0.1, abL: 0.12, abR: -0.1, shL: 0.15, szL: 0.42, elL: -0.45, shR: 0.05, szR: -0.4, elR: -0.7 },
    acostado: { rootY: -0.93, rootX: -1.52, spX: 0, hdX: -0.2, thL: -0.05, knL: 0.15, thR: -0.75, knR: 1.35, ftR: 0.3, abL: 0.08, abR: -0.05, shL: -2.85, szL: 0.55, elL: -2.2, shR: -2.85, szR: -0.55, elR: -2.2 }
  };
  { const hp = self.HM_POSE; self.HM_POSE = function (q) {
      try {
        const R = RST();
        if (PZ.w > 0.001 && PZ.k && POSES[PZ.k] && R.rootY !== undefined) { const P = POSES[PZ.k], w = PZ.w; for (const j in P) if (j in q || j === 'rootX') q[j] = (q[j] || 0) + ((R[j] || 0) + P[j] - (q[j] || 0)) * w; if (PZ.dyn) PZ.dyn(q, w); }
        for (const k in PZ.add) { const A = PZ.add[k]; if (!A || !(A.w > 0.001)) continue; for (const j in A.d) if (j in q) q[j] += A.d[j] * A.w; }
      } catch (e) {}
      if (hp) return hp.apply(this, arguments); }; }
  const addLayer = (k, d, wTarget, dt, rate) => { const A = PZ.add[k] || (PZ.add[k] = { w: 0, d }); A.d = d; A.w += (wTarget - A.w) * Math.min(1, dt * (rate || 3)); };

  /* =============== montar (en cuanto el escenario existe) =============== */
  const S = { built: false, t: 0 };
  let swing = null, rope = null, hollowP = null, marks = [], roots = [], crown = null, nest = null, brk = null;
  function build() {
    const e = E(); if (!e || !e.S.built || S.built) return; S.built = true;
    const TR = e.TREE, g = TR.g; crown = TR.crown; roots = g.children.slice(1, 6);
    for (const r of roots) { r.material = r.material.clone(); r.material.emissive = new T.Color(0); }
    for (const m of crown.children) { m.material.emissive = new T.Color(0); m.userData.c0 = m.material.color.clone(); m.userData.s0 = m.scale.clone(); }
    // 3 · marcas de agarre (se encienden en el lado que te mira)
    for (let i = 0; i < 6; i++) { const s = glow(0xffe6a8, 0.22, 0); scene.add(s); marks.push(s); }
    // 4 · columpio en la primera rama
    { const B = TR.branches[0], hx = e.EX + B.dx * (0.45 + 2.0), hy = e.LY + B.y - 0.04, hz = e.EZ, L = 2.72;
      const G = new T.Group(); G.position.set(hx, hy, hz); scene.add(G);
      const rM = new T.MeshLambertMaterial({ color: 0xcdb48a });
      for (const sx of [-0.27, 0.27]) { const r = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, L, 5), rM); r.position.set(sx, -L / 2, 0); G.add(r); }
      const seat = new T.Mesh(new T.BoxGeometry(0.66, 0.05, 0.26), new T.MeshLambertMaterial({ color: 0x8a6440 })); seat.position.y = -L; seat.castShadow = true; G.add(seat);
      swing = { G, L, th: 0, w: 0, hx, hy, hz }; }
    // 37 · cuerda para trepar en la segunda rama
    { const B = TR.branches[1], tx = e.EX + B.dx * (0.45 + 2.15), tz = e.EZ + B.dz * (0.45 + 2.15), ty = e.LY + B.y - 0.05, L = B.y - 0.5;
      const G = new T.Group(); G.position.set(tx, ty, tz); scene.add(G);
      const m = new T.Mesh(new T.CylinderGeometry(0.03, 0.035, L, 6), new T.MeshLambertMaterial({ color: 0xb89b6a })); m.position.y = -L / 2; G.add(m);
      const knot = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), m.material); knot.position.y = -L; G.add(knot);
      rope = { G, L, ax: 0, az: 0, vx: 0, vz: 0, tx, ty, tz }; }
    // 5 · nido en la tercera rama (con dos huevitos)
    { const B = TR.branches[2]; nest = new T.Group(); nest.position.set(B.dx * B.L * 0.72, 0.13, B.dz * B.L * 0.72); B.piv.add(nest);
      nest.add(new T.Mesh(new T.TorusGeometry(0.14, 0.06, 6, 12), new T.MeshLambertMaterial({ color: 0x7a5a3a }))); nest.children[0].rotation.x = Math.PI / 2;
      for (const s of [-0.04, 0.05]) { const egg = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshLambertMaterial({ color: 0xcfe6f0 })); egg.position.set(s, 0.02, 0.01); egg.scale.y = 1.3; nest.add(egg); } }
    // 7 · hueco en el tronco (mira hacia la salida)
    { const h = new T.Mesh(new T.CircleGeometry(0.17, 16), new T.MeshBasicMaterial({ color: 0x1a120c })); h.scale.y = 1.5; h.position.set(e.EX, e.LY + 1.45, e.EZ - 0.66); h.rotation.y = Math.PI; scene.add(h); hollowP = h.position.clone(); }
    // 9 · la rama alta (la cuarta) se puede quebrar
    brk = { B: TR.branches[3], hang: 0, broken: false, t: 0, g: 1 };
    buildFauna(); buildSpirit();
  }

  /* =============== 1 · 2 · 3 · 8 · el árbol =============== */
  const SEAS = { primavera: [0x6aa84f, 0x7cbf5a, 0x5d9c47, 0x8fcf6a], verano: [0x4e8a3e, 0x5d9c47, 0x447a37, 0x6aa84f], otono: [0xd98a2b, 0xc4552a, 0xe0b13a, 0xa8642a], invierno: [0x6d7f62, 0x7d8c72, 0x5f6e58, 0x8a9a80] };
  const flowers = [];
  function treeTick(dt, now) {
    const e = E(), c = trunkC(), d = hDist(pl.pos, c), n = night();
    // 1 · respira
    const br = 0.5 + 0.5 * Math.sin(now * 0.7), gl = 0.035 + 0.045 * br + n * (0.1 + 0.08 * br) + (S.touchT || 0) * 0.35;
    const sea = (CL() && CL().season) || 'verano', cols = SEAS[sea] || SEAS.verano, snow = (CL() && CL().snowK) || 0;
    crown.children.forEach((m, i) => {
      if (m.userData.flower) return;
      m.material.color.lerp(new T.Color(cols[i % 4]).lerp(new T.Color(0xf4f7fb), snow * 0.65), Math.min(1, dt * 0.5));
      m.material.emissive.setRGB(0.12 * gl, 0.45 * gl, 0.28 * gl);
      const s0 = m.userData.s0, k = sea === 'invierno' ? 0.45 : 1; m.scale.lerp(V(s0.x * k, s0.y * k, s0.z * k), Math.min(1, dt * 0.4));
    });
    try { e.leafCols.splice(0, 4, ...cols); } catch (er) {}
    // flores en primavera
    if (!flowers.length) for (let i = 0; i < 14; i++) { const f = new T.Mesh(new T.IcosahedronGeometry(0.16, 0), new T.MeshLambertMaterial({ color: [0xffb3d1, 0xffffff, 0xffd1e6][i % 3], emissive: 0x331522 })); const a = rnd(0, 6.28), r = rnd(1.6, 3.4); f.position.set(Math.cos(a) * r, rnd(-0.8, 2.6), Math.sin(a) * r); f.userData.flower = 1; crown.add(f); flowers.push(f); }
    for (const f of flowers) { const want = sea === 'primavera' ? 1 : 0.001; f.scale.setScalar(lerp(f.scale.x, want, Math.min(1, dt * 0.6))); f.visible = f.scale.x > 0.02; }
    // otoño: caen muchas más hojas
    if (sea === 'otono' && Math.random() < dt * 1.5) try { e.dropLeaf(1); } catch (er) {}
    // 2 · raíces
    const rk = cl((2.2 - d) / 1.2, 0, 1) * (pl.ground ? 1 : 0.3); S.rootK = lerp(S.rootK || 0, rk, Math.min(1, dt * 4));
    for (const r of roots) r.material.emissive.setRGB(0.55 * S.rootK, 0.42 * S.rootK, 0.16 * S.rootK);
    // 3 · marcas de agarre en el lado que te mira
    const mk = cl((3.6 - d) / 1.2, 0, 1); const dir = V(pl.pos.x - c.x, 0, pl.pos.z - c.z).normalize();
    marks.forEach((s, i) => { const side = (i % 2 ? 1 : -1) * 0.18, rt = V(dir.z, 0, -dir.x); s.position.set(c.x + dir.x * 0.72 + rt.x * side, c.y + 0.9 + i * 1.05, c.z + dir.z * 0.72 + rt.z * side); s.material.opacity = mk * (0.55 + 0.3 * Math.sin(now * 3 + i)); s.visible = mk > 0.01; });
    S.touchT = Math.max(0, (S.touchT || 0) - dt * 0.5);
  }

  /* =============== 9 · la rama que se quiebra =============== */
  function branchTick(dt) {
    const b = brk; if (!b) return; const B = b.B;
    if (b.broken) { b.t += dt; if (b.t > 60) { b.broken = false; b.g = 0; if (!boxes.includes(B.b)) { B.b.dead = false; boxes.push(B.b); } B.piv.visible = true; say('La rama volvió a crecer'); } return; }
    if (b.g < 1) { b.g = Math.min(1, b.g + dt / 3); B.piv.scale.setScalar(Math.max(0.05, b.g)); }
    const e = E(), bx = e.EX + B.dx * (0.45 + B.L / 2), bz = e.EZ + B.dz * (0.45 + B.L / 2), hang = pl.state === 'colgado' && Math.hypot(pl.pos.x - bx, pl.pos.z - bz) < B.L * 0.6 + 0.6 && Math.abs(pl.pos.y + 2 - (e.LY + B.y)) < 0.8;
    b.hang = hang ? b.hang + dt : Math.max(0, b.hang - dt);
    if (hang && b.hang > 2.5 && Math.random() < dt * 2) { try { sfx('step', 0.35); } catch (er) {} if (e.S) e.S.shake = Math.max(e.S.shake, 0.3); }   // cruje
    if (b.hang > 4.2) {
      b.broken = true; b.t = 0; b.hang = 0; pl.sbuf = 0.3;   // el juego te suelta (como apretar Esquivar)
      const i = boxes.indexOf(B.b); if (i >= 0) boxes.splice(i, 1); B.b.dead = true; B.piv.visible = false;
      try { const F = self.HM_FIS3; if (F && F.F.world) for (let k = 0; k < 3; k++) F.spawn('palito', V(bx + rnd(-0.6, 0.6), e.LY + B.y, bz + rnd(-0.6, 0.6))); } catch (er) {}
      try { e.dropLeaf(14); e.S.shake = 1; sfx('land', 0.5); } catch (er) {}
      say('¡Crac! La rama se quebró');
    }
  }

  /* =============== columpio, cuerda, sentarse y acostarse (te toman el control) =============== */
  const RIDE = self.HM_RIDE = { k: null, t: 0, h: 0, out: 0 };
  function camWish(inp) { const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw); return { x: rx * inp.x + fx * inp.y, z: rz * inp.x + fz * inp.y, m: Math.min(1, Math.hypot(inp.x, inp.y)) }; }
  function seatPos() { const s = swing; return V(s.hx, s.hy - s.L * Math.cos(s.th), s.hz + s.L * Math.sin(s.th)); }
  function ropePt(h) { const r = rope, k = (r.L - h) / r.L; return V(r.tx + Math.sin(r.ax) * (r.L - h), r.ty - (r.L - h) * Math.cos(Math.hypot(r.ax, r.az)), r.tz + Math.sin(r.az) * (r.L - h)); }
  function startRide(k) {
    if (k === 'columpio') swing.w += pl.vel.z * 0.08;   // si llegas corriendo, ya parte meciéndose
    RIDE.k = k; RIDE.t = 0; RIDE.out = 0; RIDE.topSaid = false; PZ.k = k; pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null;
    if (k === 'cuerda') RIDE.h = cl(pl.pos.y + 1.95 - (rope.ty - rope.L), 1.55, rope.L - 0.2);
  }
  function endRide(jump) {
    const k = RIDE.k; RIDE.k = null; RIDE.out = 1;
    if (k === 'columpio') { const s = swing, v = V(0, s.L * s.w * Math.sin(s.th), s.L * s.w * Math.cos(s.th)); pl.vel.copy(v); if (jump) { pl.vel.y += 4.5; pl.vel.z *= 1.15; } }
    if (k === 'cuerda') { const w = camWish({ x: 0, y: 1 }); pl.vel.set(rope.vx * 2 + (jump ? w.x * 4 : 0), jump ? 6 : 0, rope.vz * 2 + (jump ? w.z * 4 : 0)); }
    if (k === 'columpio' || k === 'cuerda') { pl.ground = false; pl.state = 'air'; try { setState('air'); } catch (e) {} if (jump) { AN.flipDur = 0.6; AN.flipT = 1e-4; AN.flipDir = 1; } }
    else { pl.ground = true; try { setState('idle'); } catch (e) {} }
  }
  function rideUpdate(dt) {
    const inp = readInput(), w = camWish(inp); RIDE.t += dt;
    if (RIDE.k === 'columpio') {
      const s = swing, pump = w.m > 0.3 ? Math.sign(s.w || 1) * 2.2 * w.m : 0;
      if (inp.jump) { endRide(true); return; }
      const p = seatPos(); pl.pos.set(p.x, p.y - 0.25, p.z); pl.face = 0; S.rideWind = s.w;
    } else if (RIDE.k === 'cuerda') {
      if (inp.jump) { endRide(true); return; }
      RIDE.h = cl(RIDE.h + inp.y * 1.3 * dt, 1.55, rope.L - 0.15); /* stick adelante = subir, atrás = bajar */ RIDE.climb = (RIDE.climb || 0) + Math.abs(inp.y) * dt * 5;
      rope.vx += inp.x * 0.6 * dt * Math.cos(cam.yaw); rope.vz -= inp.x * 0.6 * dt * Math.sin(cam.yaw);
      const p = ropePt(RIDE.h); const back = V(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)).multiplyScalar(0.18);
      pl.pos.set(p.x + back.x, p.y - 1.95, p.z + back.z); pl.face = Math.atan2(-back.x, -back.z);
      if (RIDE.h >= rope.L - 0.2 && inp.y > 0.5 && !RIDE.topSaid) { RIDE.topSaid = true; say('Arriba de la cuerda: Saltar para soltarte'); }
    } else {   // sentado / acostado: cualquier movimiento te levanta
      if (inp.jump || w.m > 0.35 || inp.slide) { endRide(false); return; }
    }
    pl.vel.set(0, 0, 0); pl.ground = true; pl.state = 'idle';
  }
  try { const up0 = update; update = function (dt) { if (paused()) return up0(dt); if (RIDE.k && here()) { try { rideUpdate(dt); } catch (e) { console.error('Ride', e); RIDE.k = null; } return; } if (RIDE.k) RIDE.k = null; return up0(dt); }; } catch (e) {}
  function swingTick(dt) {
    const s = swing; if (!s) return; const W = self.HM_VIENTO;
    let pump = 0; if (RIDE.k === 'columpio') { const inp = { x: 0, y: 0 }; try { const st = S.stick || inp; const m = Math.min(1, Math.hypot(st.x, st.y)); if (m > 0.3) pump = Math.sign(s.w || 1) * 2.4 * m; } catch (e) {} }
    else { const p = seatPos(); if (Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) < 0.55 && Math.abs(pl.pos.y + 0.8 - p.y) < 0.9) s.w += pl.vel.z * 0.15 * dt * 6; }   // lo empujas al pasar
    const n = 3, h = dt / n; for (let i = 0; i < n; i++) { s.w += (-(14 / s.L) * Math.sin(s.th) - 0.18 * s.w + pump * Math.cos(s.th) + (W ? W.k * 0.25 * Math.sin(W.t * 1.3) : 0)) * h; s.th = cl(s.th + s.w * h, -1.25, 1.25); }
    s.G.rotation.x = -s.th;
    // cuerda: péndulo suave con el viento
    const r = rope; if (r) { const k = 9.8 / r.L; r.vx += (-k * r.ax - 0.4 * r.vx + (W ? W.dir.x * W.k * 0.15 : 0)) * dt; r.vz += (-k * r.az - 0.4 * r.vz + (W ? W.dir.z * W.k * 0.15 : 0)) * dt; r.ax += r.vx * dt; r.az += r.vz * dt; r.G.rotation.set(r.az, 0, -r.ax); }
  }
  { const prevIn = self.HM_INPUT; self.HM_INPUT = r => { r = prevIn ? prevIn(r) : r; S.stick = { x: r.x || 0, y: r.y || 0 }; return r; }; }
  // la pose dinámica de cada uno
  PZ.dyn = (q, w) => {
    if (PZ.k === 'columpio' && swing) { const f = cl(swing.w * 0.6, -1, 1); q.knL -= Math.max(0, f) * 0.9 * w; q.knR -= Math.max(0, f) * 0.9 * w; q.knL += Math.max(0, -f) * 0.4 * w; q.knR += Math.max(0, -f) * 0.4 * w; q.spX -= f * 0.25 * w; }
    if (PZ.k === 'cuerda') { const c = Math.sin(RIDE.climb || 0); q.shL += c * 0.3 * w; q.shR -= c * 0.3 * w; q.elL += c * 0.25 * w; q.elR -= c * 0.25 * w; q.knL += Math.max(0, c) * 0.3 * w; q.knR += Math.max(0, -c) * 0.3 * w; }
  };

  /* =============== B · animales =============== */
  const BUT = [], FLY = [], BIRDS = [], HOP = []; let SQ = null;
  function wingMesh(col, w, h) { const g = new T.PlaneGeometry(w, h); g.translate(w / 2, 0, 0); return new T.Mesh(g, new T.MeshLambertMaterial({ color: col, side: T.DoubleSide, emissive: new T.Color(col).multiplyScalar(0.25) })); }
  function buildFauna() {
    const c = trunkC();
    // 10 · mariposas
    for (let i = 0; i < 10; i++) { const g = new T.Group(), col = [0xffd54a, 0xff8ac0, 0x8fd3ff, 0xffffff, 0xff9a3c][i % 5]; const a = wingMesh(col, 0.07, 0.06), b = wingMesh(col, 0.07, 0.06); b.scale.x = -1; g.add(a, b); scene.add(g);
      const p = V(c.x + rnd(-18, 18), c.y + rnd(0.4, 1.6), c.z + rnd(-18, 18)); g.position.copy(p); BUT.push({ g, a, b, p, tg: p.clone(), ph: rnd(0, 6), rest: 0 }); }
    // 10 · luciérnagas
    for (let i = 0; i < 40; i++) { const s = glow(0xd8ff8a, 0.16, 0); scene.add(s); FLY.push({ s, p: V(c.x + rnd(-12, 12), c.y + rnd(0.4, 3), c.z + rnd(-12, 12)), v: V(), ph: rnd(0, 6) }); }
    // 11 · pájaros: lugares donde se posan (puntas de ramas, nido, suelo)
    const e = E(), PER = e.TREE.branches.map(B => V(e.EX + B.dx * (0.45 + B.L * 0.85), e.LY + B.y + 0.12, e.EZ + B.dz * (0.45 + B.L * 0.85)));
    for (let i = 0; i < 6; i++) { const g = new T.Group(), body = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), new T.MeshLambertMaterial({ color: [0x4a5a7a, 0x8a5a3a, 0x3a3a44][i % 3] })); body.scale.set(1, 0.9, 1.5); g.add(body);
      const head = new T.Mesh(new T.SphereGeometry(0.045, 8, 6), body.material); head.position.set(0, 0.05, 0.08); g.add(head); const beak = new T.Mesh(new T.ConeGeometry(0.015, 0.04, 4), new T.MeshLambertMaterial({ color: 0xf2c14e })); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.045, 0.13); g.add(beak);
      const wl = wingMesh(body.material.color.getHex(), 0.13, 0.07), wr = wingMesh(body.material.color.getHex(), 0.13, 0.07); wr.scale.x = -1; g.add(wl, wr); scene.add(g);
      const perch = i < 4 ? PER[i % PER.length].clone().add(V(rnd(-0.2, 0.2), 0, rnd(-0.2, 0.2))) : V(c.x + rnd(-8, 8), c.y, c.z + rnd(-8, 8));
      g.position.copy(perch); BIRDS.push({ g, wl, wr, perch, home: perch.clone(), st: 'perch', t: rnd(0, 5), v: V(), ang: rnd(0, 6), ground: i >= 4, chirp: rnd(2, 8) }); }
    // 12 · ardilla
    { const g = new T.Group(), m = new T.MeshLambertMaterial({ color: 0x9a5a2a }); const body = new T.Mesh(new T.SphereGeometry(0.09, 8, 6), m); body.scale.set(0.9, 0.85, 1.5); body.position.y = 0.09; g.add(body);
      const head = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), m); head.position.set(0, 0.15, 0.12); g.add(head);
      const tail = new T.Mesh(new T.TorusGeometry(0.09, 0.04, 6, 10, Math.PI * 1.3), m); tail.position.set(0, 0.2, -0.13); tail.rotation.y = Math.PI / 2; g.add(tail); scene.add(g);
      SQ = { g, p: V(c.x + 6, c.y, c.z + 4), st: 'wander', tg: null, t: 0, climb: 0 }; g.position.copy(SQ.p); }
    // 13 · saltamontes
    for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.BoxGeometry(0.05, 0.04, 0.1), new T.MeshLambertMaterial({ color: 0x6fae3a })); m.visible = false; scene.add(m); HOP.push({ m, t: 0, a: V(), b: V(), hops: 0 }); }
  }
  function faunaTick(dt, now) {
    const c = trunkC(), dk = day(), nk = night(), e = E();
    // mariposas
    for (const B of BUT) {
      B.g.visible = dk > 0.3; if (!B.g.visible) continue;
      const dP = B.p.distanceTo(pl.pos.clone().add(V(0, 1, 0)));
      if (dP < 2.6) { B.tg.copy(B.p).add(B.p.clone().sub(pl.pos).setY(0).normalize().multiplyScalar(4)).setY(c.y + rnd(1, 2.2)); B.rest = 0; }
      else if (B.p.distanceTo(B.tg) < 0.3) { if (Math.random() < 0.3) { B.rest = rnd(1.5, 3.5); B.tg.y = c.y + 0.25; } else B.tg.set(c.x + rnd(-20, 20), c.y + rnd(0.4, 1.8), c.z + rnd(-20, 20)); }
      B.rest -= dt; const sp = B.rest > 0 && B.p.y < c.y + 0.35 ? 0 : (dP < 2.6 ? 3 : 1.1);
      const d = B.tg.clone().sub(B.p); if (d.length() > 0.01) B.p.addScaledVector(d.normalize(), Math.min(d.length(), sp * dt));
      B.p.y += Math.sin(now * 5 + B.ph) * 0.003; B.g.position.copy(B.p); if (sp > 0) B.g.rotation.y = Math.atan2(d.x, d.z);
      const fl = sp > 0 ? Math.sin(now * 22 + B.ph) * 1.1 : 0.4 + Math.sin(now * 2 + B.ph) * 0.3; B.a.rotation.z = fl; B.b.rotation.z = -fl;
    }
    // luciérnagas: van a la luz (la fogata, o tú)
    const fire = self.HM_FOGATA && HM_FOGATA.lit ? HM_FOGATA.pos : null;
    for (const F of FLY) {
      const vis = nk > 0.35; F.s.visible = vis; if (!vis) continue;
      const tg = fire && F.p.distanceTo(fire) < 18 ? fire.clone().add(V(Math.sin(now + F.ph) * 1.5, 1 + Math.sin(now * 0.7 + F.ph), Math.cos(now * 1.1 + F.ph) * 1.5)) : null;
      F.v.add(V(rnd(-1, 1), rnd(-0.6, 0.6), rnd(-1, 1)).multiplyScalar(dt * 1.5)); if (tg) F.v.add(tg.sub(F.p).multiplyScalar(dt * 0.15));
      if (F.p.distanceTo(c) > 16) F.v.add(c.clone().setY(c.y + 1.5).sub(F.p).multiplyScalar(dt * 0.02));
      F.v.multiplyScalar(1 - dt * 0.8); F.p.addScaledVector(F.v, dt); F.p.y = cl(F.p.y, c.y + 0.3, c.y + 4);
      F.s.position.copy(F.p); F.s.material.opacity = nk * Math.max(0, Math.sin(now * 2.2 + F.ph * 3)) ** 2;
    }
    // pájaros
    const shake = e.S.shake || 0;
    for (const B of BIRDS) {
      if (B.ground) { const nightNow = nk > 0.6; if (nightNow !== !!B.sleep) { B.sleep = nightNow; B.perch.copy(nightNow ? V(c.x + rnd(-1, 1), c.y + 3.5, c.z + rnd(-1, 1)) : B.home); if (B.st === 'perch') { B.st = 'fly'; B.t = 0.5; B.r = 8; } } }   // de noche duermen en el árbol
      B.t -= dt; const dP = B.g.position.distanceTo(pl.pos);
      if (B.st === 'perch') {
        B.g.position.lerp(B.perch, Math.min(1, dt * 4)); B.wl.rotation.z = 0.15; B.wr.rotation.z = -0.15;
        if (B.ground && !B.sleep) { B.g.rotation.x = Math.sin(now * 6 + B.ang) > 0.85 ? 0.6 : 0; if (B.t < 0) { B.t = rnd(1, 3); B.perch.add(V(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4))); B.g.rotation.y = rnd(0, 6.3); } }   // picotea y da saltitos
        if ((B.ground && !B.sleep && dP < (B.calm || (self.HM_TRUST && HM_TRUST.pajaro >= 3) ? 1 : 3.5)) || (!B.ground && shake > 0.3) || (dP < 2 && !B.ground)) { B.st = 'fly'; B.t = rnd(6, 12); B.v.set(rnd(-1, 1), 3, rnd(-1, 1)); B.r = rnd(10, 22); B.ang = Math.atan2(B.g.position.z - c.z, B.g.position.x - c.x); try { birdSound(B.g.position, true); } catch (er) {} }
        B.chirp -= dt; if (B.chirp < 0 && dk > 0.5) { B.chirp = rnd(3, 9); try { birdSound(B.g.position, false); } catch (er) {} }
      } else {
        B.ang += dt * 0.6; const tg = B.t > 0 ? V(c.x + Math.cos(B.ang) * B.r, c.y + 9 + Math.sin(now * 0.5 + B.r) * 2, c.z + Math.sin(B.ang) * B.r) : B.perch.clone().add(V(0, 0.05, 0));
        const d = tg.clone().sub(B.g.position), L = d.length(); B.v.lerp(d.normalize().multiplyScalar(Math.min(7, L * 2 + 1)), Math.min(1, dt * 2)); B.g.position.addScaledVector(B.v, dt);
        B.g.rotation.set(0, Math.atan2(B.v.x, B.v.z), 0); const fl = Math.sin(now * 26 + B.ang * 5) * 0.9; B.wl.rotation.z = fl; B.wr.rotation.z = -fl;
        if (B.t <= 0 && B.ground && !B.calm && !(self.HM_TRUST && HM_TRUST.pajaro >= 3) && B.perch.distanceTo(pl.pos) < 5) B.t = rnd(3, 6);   // sigues cerca de donde comía: da otra vuelta
        if (B.t <= 0 && L < 0.25) { B.st = 'perch'; B.t = rnd(2, 5); }
      }
    }
    // ardilla
    if (SQ) {
      const s = SQ; s.g.visible = dk > 0.25; s.t -= dt; const dP = hDist(s.p, pl.pos);
      if (s.st === 'wander') { if (!s.tg || hDist(s.p, s.tg) < 0.2) { s.tg = V(c.x + rnd(-12, 12), c.y, c.z + rnd(-12, 12)); s.pause = rnd(0.5, 2.5); } if ((s.pause -= dt) < 0) { const d = s.tg.clone().sub(s.p).setY(0); s.p.addScaledVector(d.normalize(), Math.min(hDist(s.p, s.tg), 2.2 * dt)); s.g.rotation.y = Math.atan2(d.x, d.z); s.g.position.y = s.p.y + Math.abs(Math.sin(now * 14)) * 0.05; } if (dP < (self.HM_TRUST && HM_TRUST.ardilla >= 3 ? 1.2 : 5)) s.st = 'run'; }
      if (s.st === 'run') { const d = c.clone().sub(s.p).setY(0), L = d.length(); if (L > 0.75) { s.p.addScaledVector(d.normalize(), Math.min(L - 0.7, 5 * dt)); s.g.rotation.y = Math.atan2(d.x, d.z); } else { s.st = 'climb'; s.climb = 0; s.t = rnd(5, 9); } }
      if (s.st === 'climb') { s.climb = Math.min(3.6, s.climb + 2.5 * dt); s.g.rotation.x = -Math.PI / 2 * Math.min(1, s.climb); if (s.t < 0 && dP > 6) { s.climb -= 3 * dt; if (s.climb <= 0) { s.st = 'wander'; s.g.rotation.x = 0; } } }
      s.g.position.set(s.p.x, c.y + (s.st === 'climb' ? s.climb : 0) + (s.st === 'wander' ? s.g.position.y - c.y : 0), s.p.z);
    }
    // saltamontes: salen del pasto cuando caminas
    const hs = Math.hypot(pl.vel.x, pl.vel.z);
    if (pl.ground && hs > 1.2 && dk > 0.3 && hDist(pl.pos, c) < 36 && Math.random() < dt * 0.9) { const H = HOP.find(o => o.t <= 0); if (H) { const a = rnd(0, 6.3); H.a.set(pl.pos.x + Math.cos(a) * 0.6, c.y, pl.pos.z + Math.sin(a) * 0.6); H.b.copy(H.a).add(V(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4)); H.t = 1; H.hops = 2; H.m.visible = true; H.m.rotation.y = -a + Math.PI / 2; } }
    for (const H of HOP) { if (H.t <= 0) continue; H.t -= dt * 2.2; const u = 1 - Math.max(0, H.t); H.m.position.lerpVectors(H.a, H.b, u); H.m.position.y = c.y + 0.03 + Math.sin(u * Math.PI) * 0.5; if (H.t <= 0) { if (--H.hops > 0) { H.a.copy(H.b); H.b.add(H.b.clone().sub(H.a).setY(0).normalize().multiplyScalar(1.3).add(V(rnd(-0.5, 0.5), 0, rnd(-0.5, 0.5)))); H.t = 1; } else H.m.visible = false; } }
  }
  // 30 · canto 3D (lo comparte 48: self.HM_SND3D)
  function birdSound(p, alarm) {
    const A = self.HM_SND3D; if (!A || !A.ready()) return; const c = SFX.ctx, t0 = c.currentTime, pan = A.panner(p), n = alarm ? 4 : 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), t = t0 + i * (alarm ? 0.07 : 0.13), f = alarm ? 3200 : rnd(2400, 3800); o.type = 'sine';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (alarm ? 0.8 : rnd(1.15, 1.4)), t + 0.08); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(alarm ? 0.05 : 0.035, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g); g.connect(pan); o.start(t); o.stop(t + 0.12); }
  }

  /* =============== H · lo espiritual =============== */
  const ORBS = [], WISP = [], MOTE = []; let ring = null;
  function buildSpirit() {
    const c = trunkC();
    for (let i = 0; i < 12; i++) { const s = glow(0xbfe9ff, 0.3, 0); s.visible = false; scene.add(s); ORBS.push({ s, t: 0, a: 0, r: 0 }); }
    for (let i = 0; i < 36; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0x0a0612, transparent: true, depthWrite: false, opacity: 0 })); s.scale.set(rnd(5, 9), rnd(3, 5), 1); scene.add(s); WISP.push({ s, a: i / 36 * Math.PI * 2 + rnd(-0.08, 0.08), ph: rnd(0, 6) }); }
    for (let i = 0; i < 40; i++) { const s = glow(0xfff2b0, 0.09, 0); scene.add(s); MOTE.push({ s, a: rnd(0, 6.3), r: rnd(6, 30), y: rnd(0.3, 4) }); }
    ring = new T.Mesh(new T.RingGeometry(0.2, 14, 48), new T.MeshBasicMaterial({ map: glowTex, color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); ring.rotation.x = -Math.PI / 2; ring.position.set(c.x, c.y + 0.03, c.z); scene.add(ring);
  }
  const ECOS = ['El árbol guarda la luz que el mundo olvidó.', 'Algo antiguo te reconoce.', 'Bajo la corteza, un latido lento.', 'Las raíces llegan más lejos de lo que ves.', 'Aquí la sombra no entra.'];
  function touchTree() {
    if ((S.touchCd || 0) > 0) return; S.touchCd = 6; S.touchT = 1; try { if (self.HM_ONTOUCH) HM_ONTOUCH(); } catch (er) {} const e = E(); e.S.shake = Math.max(e.S.shake, 0.25);
    ORBS.forEach((o, i) => { o.t = 1; o.a = i / ORBS.length * Math.PI * 2; o.r = 0.9; o.s.visible = true; });
    say(ECOS[Math.floor(Math.random() * ECOS.length)], '#cfe9ff'); try { slowmo(1.2, 0.6); } catch (er) {}
    try { const c = SFX.ctx; if (c) { const t0 = c.currentTime; [523, 659, 784, 1047].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + i * 0.09); g.gain.exponentialRampToValueAtTime(0.05, t0 + i * 0.09 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 1.6); o.connect(g); g.connect(SFX.out || c.destination); o.start(t0 + i * 0.09); o.stop(t0 + 2); }); } } catch (er) {}
  }
  function spiritTick(dt, now) {
    const c = trunkC(), nk = night(); S.touchCd = Math.max(0, (S.touchCd || 0) - dt);
    for (const o of ORBS) { if (o.t <= 0) { o.s.visible = false; continue; } o.t -= dt / 3; const u = 1 - o.t; o.a += dt * 1.8; const r = o.r * (1 - u * 0.4); o.s.position.set(c.x + Math.cos(o.a) * r, c.y + 0.6 + u * 9, c.z + Math.sin(o.a) * r); o.s.material.opacity = Math.sin(Math.PI * Math.min(1, u * 1.2)); }
    // 44 · la sombra avanza de noche; el árbol protege un círculo de luz
    S.shR = lerp(S.shR || 38, nk > 0.55 ? 22 : 40, Math.min(1, dt * 0.05));   // llano de 80 m: la sombra parte en el borde (40) y se cierra a 22
    for (const w of WISP) { const r = S.shR + Math.sin(now * 0.4 + w.ph) * 2.5; w.s.position.set(c.x + Math.cos(w.a + Math.sin(now * 0.05 + w.ph) * 0.03) * r, c.y + 1.2 + Math.sin(now * 0.6 + w.ph) * 0.4, c.z + Math.sin(w.a) * r); w.s.material.opacity = cl((nk - 0.45) * 2, 0, 0.8); w.s.visible = nk > 0.45; }
    if (ring) ring.material.opacity = cl((nk - 0.35) * 1.4, 0, 0.55) * (0.85 + 0.15 * Math.sin(now * 0.9));
    const out = hDist(pl.pos, c) > S.shR - 3 ? cl((nk - 0.5) * 2, 0, 1) : 0; S.vig = lerp(S.vig || 0, out * 0.85, Math.min(1, dt * 1.5)); vig.style.opacity = here() ? S.vig.toFixed(3) : '0';
    if (out > 0.5 && !S.vigSaid) { S.vigSaid = true; say('La sombra está cerca. Vuelve a la luz del árbol', '#c9a8ff'); } if (out < 0.1) S.vigSaid = false;
    // 45 · esencia que va hacia el árbol
    for (const m of MOTE) { m.r -= dt * (0.6 + nk * 0.6); m.a += dt * 0.25; if (m.r < 1.2) { m.r = rnd(18, 32); m.y = rnd(0.3, 4); m.a = rnd(0, 6.3); } m.s.position.set(c.x + Math.cos(m.a) * m.r, c.y + m.y + Math.sin(now + m.a) * 0.2 + (32 - m.r) * 0.08, c.z + Math.sin(m.a) * m.r); m.s.material.opacity = (0.15 + nk * 0.7) * cl(m.r / 4, 0, 1) * (0.6 + 0.4 * Math.sin(now * 3 + m.a * 7)); }
  }

  /* =============== F · el personaje en el lugar =============== */
  function lookTarget() {
    if (!here()) return null; let best = null, bd = 7; const F = V(Math.sin(pl.face), 0, Math.cos(pl.face)), hp = pl.pos.clone().add(V(0, 1.5, 0));
    const consider = p => { const d = p.distanceTo(hp); if (d < bd && d > 0.8) { const dir = p.clone().sub(hp).setY(0).normalize(); if (dir.dot(F) > -0.3) { bd = d; best = p; } } };
    for (const B of BUT) if (B.g.visible) consider(B.g.position);
    for (const B of BIRDS) consider(B.g.position);
    if (SQ && SQ.g.visible) consider(SQ.g.position);
    try { for (const o of self.HM_FIS3.F.objs) if (o.kind === 'fruto' && o.body.velocity.y < -1) consider(V(o.body.position.x, o.body.position.y, o.body.position.z)); } catch (e) {}
    return best;
  }
  self.HM_LOOKAT = lookTarget;
  function charTick(dt, now) {
    const c = trunkC(), d = hDist(pl.pos, c), hs = Math.hypot(pl.vel.x, pl.vel.z), dk = day(), idle = (() => { try { return HM_VIDA.M.idle || 0; } catch (e) { return 0; } })();
    const vidaBusy = (() => { try { return !!HM_VIDA.B.k; } catch (e) { return false; } })();
    // 33 · quieto un buen rato: se sienta en el tronco o se acuesta en el pasto
    if (!RIDE.k && pl.ground && pl.state === 'idle' && hs < 0.2 && !vidaBusy && idle > 7) {
      if (d < 1.9) { const n = V(pl.pos.x - c.x, 0, pl.pos.z - c.z).normalize(); pl.pos.set(c.x + n.x * 1.02, pl.pos.y, c.z + n.z * 1.02); pl.face = Math.atan2(n.x, n.z); startRide('sentado'); say('Se sienta a la sombra del árbol'); }
      else if (idle > 12 && d < 37) { startRide('acostado'); say('Se acuesta en el pasto'); }
    }
    // poses completas: fundido
    const want = RIDE.k ? 1 : 0; PZ.w += (want - PZ.w) * Math.min(1, dt * (RIDE.k ? 3 : 4)); if (!RIDE.k && PZ.w < 0.01) PZ.k = null;
    self.HM_POSE_LOCK = !!RIDE.k || PZ.w > 0.05;
    // 34 · se sacude si le caen hojas encima (árbol sacudido y tú debajo)
    const e = E(); if (!RIDE.k && pl.ground && hs < 1 && d < 4 && (e.S.shake || 0) > 0.5 && !(S.shakeT > 0) && Math.random() < dt * 3) S.shakeT = 0.9;
    S.shakeT = Math.max(0, (S.shakeT || 0) - dt); const sh = S.shakeT > 0 ? Math.sin(now * 28) : 0;
    addLayer('sacudir', { spZ: 0.08 * sh, hdZ: 0.18 * sh, hdY: 0.12 * sh, shrug: 0.05, shL: 0.12 * sh, shR: -0.12 * sh }, S.shakeT > 0 ? 1 : 0, dt, 10);
    // 35 · roza el pasto al caminar despacio
    addLayer('pasto', { szL: 0.2, szR: -0.2, elL: -0.12, elR: -0.12, wrL: 0.35, wrR: 0.35, fgL: -0.2, fgR: -0.2 }, (pl.ground && hs > 0.6 && hs < 3.2 && d < 36 && !RIDE.k) ? 0.8 : 0, dt, 3);
    // 36 · a la sombra del árbol se relaja
    addLayer('sombra', { spX: 0.06, shrug: -0.03, hdX: 0.06, hdZ: 0.05, szL: -0.05, szR: 0.05, elL: -0.1, elR: -0.1, pelZ: 0.03 }, (pl.ground && hs < 0.3 && d < 6.5 && dk > 0.5 && !RIDE.k) ? 1 : 0, dt, 1);
  }

  /* =============== acciones ✋ =============== */
  const HOLD = { fruit: null, mesh: null };
  USO.add({ test: () => { if (RIDE.k || !swing) return false; const p = seatPos(); const dd = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z); return dd < 1.3 && pl.ground ? dd : false; }, label: () => '🪢 Columpiarse', act: () => startRide('columpio') });
  USO.add({ test: () => { if (RIDE.k || !rope) return false; const p = ropePt(1.5), dd = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z); return dd < 1.1 ? dd : false; }, label: () => '🧗 Trepar la cuerda', act: () => startRide('cuerda') });
  USO.add({ test: () => RIDE.k === 'cuerda' || RIDE.k === 'columpio' ? 0 : false, label: () => '⬇️ Soltarse', act: () => endRide(false) });
  USO.add({ test: () => (RIDE.k === 'sentado' || RIDE.k === 'acostado') ? 0 : false, label: () => '🧍 Pararse', act: () => endRide(false) });
  USO.add({ test: () => { if (RIDE.k || !hollowP) return false; const dd = pl.pos.distanceTo(hollowP.clone().setY(pl.pos.y)); return dd < 1.4 ? dd - 0.2 : false; }, label: () => '🕳 Mirar en el hueco',
    act: () => { if (!SAVE.secret) { SAVE.secret = true; SAVE.seeds++; save(); const s = glow(0xfff0a0, 0.5, 1); s.position.copy(hollowP).add(V(0, 0, -0.2)); scene.add(s); setTimeout(() => scene.remove(s), 2500); say('Encontraste una semilla del árbol. Puedes plantarla en el pasto', '#ffe08a'); }
      else say(['Está vacío… por ahora.', 'Huele a tierra mojada.', 'Algo pequeño se movió adentro.'][Math.floor(Math.random() * 3)]); } });
  USO.add({ test: () => { if (RIDE.k) return false; const dd = hDist(pl.pos, trunkC()); return dd < 1.5 ? dd + 0.4 : false; }, label: () => '🌳 Tocar · mantén: marcar', act: long => { if (long && self.HM_MARCAR) self.HM_MARCAR(); else touchTree(); } });
  // 6 · frutos: recoger, lanzar, comer
  USO.add({ test: () => { if (HOLD.fruit || RIDE.k) return false; let b = 1.2, f = null; try { for (const o of HM_FIS3.F.objs) if (o.kind === 'fruto') { const d = Math.hypot(o.body.position.x - pl.pos.x, o.body.position.z - pl.pos.z); if (d < b && o.body.position.y < pl.pos.y + 1) { b = d; f = o; } } } catch (e) {} S.nearFruit = f; return f ? b : false; },
    label: () => '🍎 Recoger', act: () => { const o = S.nearFruit; if (!o) return; try { HM_FIS3.remove(o); } catch (e) {} HOLD.fruit = true; try { if (self.HM_RETO) HM_RETO('fruto'); } catch (er) {} HOLD.mesh = new T.Mesh(new T.SphereGeometry(0.11, 12, 8), new T.MeshLambertMaterial({ color: 0xd9483b })); armR.wr.add(HOLD.mesh); HOLD.mesh.position.set(0, -0.1, 0.03); HOLD.mesh.scale.setScalar(1 / (model.scale.x || 1)); } });
  USO.add({ test: () => HOLD.fruit && !RIDE.k ? 0.1 : false, label: () => '🍎 Lanzar · mantén: comer',
    act: long => { const m = HOLD.mesh; if (m && m.parent) m.parent.remove(m); HOLD.fruit = false; HOLD.mesh = null;
      if (long) { say('¡Rico! Recuperas energía'); if (Math.random() < 0.6) { SAVE.seeds++; save(); say('Te quedó una semilla para plantar', '#ffe08a'); } return; }
      try { const p = V(); armR.wr.getWorldPosition(p); const f = V(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)); HM_FIS3.spawn('fruto', p.add(f.clone().multiplyScalar(0.3)), f.multiplyScalar(13).add(V(0, 4.5, 0))); } catch (e) {} } });

  /* =============== cada cuadro =============== */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      usoTick();
      const e = E(); if (!e || !e.S.built) { vig.style.opacity = '0'; return; }
      if (!S.built) build();
      if (!here()) { vig.style.opacity = '0'; if (RIDE.k) RIDE.k = null; self.HM_POSE_LOCK = false; return; }
      if (paused()) return;
      const gdt = Math.min(0.05, dt) * (typeof SLOWM !== 'undefined' ? SLOWM.k : 1);
      treeTick(gdt, now); branchTick(gdt); swingTick(gdt); faunaTick(gdt, now); spiritTick(gdt, now); charTick(gdt, now);
    } catch (er) { console.error('Vida del árbol', er); }
  };
  self.HM_VIDA_ARBOL = { S, SAVE, save, RIDE, PZ, POSES, BUT, BIRDS, FLY, HOLD, SQ: () => SQ, touchTree, startRide, endRide, glow, glowTex, addLayer, seatPos };
})();
} catch (e) { console.error('Vida del árbol', e); }
