try {   // 66 · IA que aprende (17 dic 2026): lobos que aprenden un recorrido y cuerpos que aprenden a caminar
/* La Zona IA está junto a la sala de pruebas (al norte, centro x −60, z 345, a 20 m). Se llega con el botón 🧠.
   · LOBOS QUE APRENDEN: 30 lobitos con un cerebro chico (red neuronal: 10 sentidos → 10 neuronas → 3 salidas) corren un recorrido
     de escalones, muros y huecos. No saben nada al principio: prueban, los que llegan más lejos tienen «hijos» parecidos
     (con pequeños cambios al azar) y así cada generación llega más lejos (neuroevolución). Sentidos: la altura del suelo en
     6 puntos adelante, su velocidad, si está en el suelo. Salidas: qué tan rápido correr, saltar y qué tan fuerte.
   · CUERPOS QUE APRENDEN A CAMINAR: 12 cuerpos con física de verdad (cannon-es): tronco, muslos y piernas unidos por
     articulaciones con motores. Su cerebro decide la fuerza de cada articulación según un ritmo, los ángulos y su equilibrio.
     Al principio se caen; con las generaciones aprenden a avanzar sin caerse.
   · Todo lo aprendido se guarda en este aparato (localStorage hm-ia-lobo / hm-ia-cuerpo): al volver, siguen desde ahí.
   · Solo calcula mientras estás en la zona (o si dejas «Entrenar siempre»). Velocidad ×1, ×5 o ×20 (×20 = sin mirar, lo más rápido).
   · self.HM_IA = { L, C, go, panel } */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const ZX = -60, ZY = 20, ZZ = 345, isTouch = matchMedia('(pointer: coarse)').matches;
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const say = (t, c) => { try { flash(t, c || '#b9a8ff'); } catch (e) {} };

  /* ================= cerebro: red neuronal chica y evolución ================= */
  const NN = {
    size: (I, H, O) => (I + 1) * H + (H + 1) * O,
    rand: n => Array.from({ length: n }, () => (Math.random() * 2 - 1) * 0.8),
    run(w, x, I, H, O, out) {
      const h = NN._h || (NN._h = new Float32Array(64)); let k = 0;
      for (let j = 0; j < H; j++) { let s = w[k++]; for (let i = 0; i < I; i++) s += w[k++] * x[i]; h[j] = Math.tanh(s); }
      for (let o = 0; o < O; o++) { let s = w[k++]; for (let j = 0; j < H; j++) s += w[k++] * h[j]; out[o] = Math.tanh(s); }
      return out;
    }
  };
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  // nueva generación: los mejores pasan iguales; el resto son hijos de dos de los mejores, con mutaciones
  function evolve(pop, score, keep, sigma) {
    const idx = pop.map((_, i) => i).sort((a, b) => score[b] - score[a]), elite = idx.slice(0, keep).map(i => pop[i]), out = elite.map(w => w.slice());
    while (out.length < pop.length) {
      const a = elite[(Math.random() * Math.random() * keep) | 0], b = elite[(Math.random() * keep) | 0], c = new Array(a.length);
      for (let i = 0; i < a.length; i++) { c[i] = Math.random() < 0.5 ? a[i] : b[i]; if (Math.random() < 0.15) c[i] += gauss() * sigma; if (Math.random() < 0.01) c[i] = (Math.random() * 2 - 1); }
      out.push(c);
    }
    return { pop: out, best: pop[idx[0]].slice(), bestScore: score[idx[0]] };
  }

  /* ================= la zona ================= */
  const Z = { built: false, meshes: [], boxes: [], here: false, always: false };
  const matC = c => new T.MeshStandardMaterial({ color: c, roughness: 0.85 });
  function box(x, y, z, w, h, d, col, solid) {   // x, z desde el centro de la zona; y desde el piso
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), matC(col)); m.position.set(ZX + x, ZY + y + h / 2, ZZ + z); m.castShadow = m.receiveShadow = true; scene.add(m); Z.meshes.push(m);
    if (solid !== false) { const b = { min: V(ZX + x - w / 2, ZY + y, ZZ + z - d / 2), max: V(ZX + x + w / 2, ZY + y + h, ZZ + z + d / 2), id: 97000 + Z.boxes.length, lab: 1, zona: 9, ia: 1 }; boxes.push(b); Z.boxes.push(b); }
    return m;
  }
  function label(text, x, y, z) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); g.font = 'bold 46px system-ui,sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, 512, 64);
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(10, 0.95, 1); s.position.set(ZX + x, ZY + y, ZZ + z); scene.add(s); Z.meshes.push(s);
  }
  function build() {
    if (Z.built) return; Z.built = true;
    box(0, -0.5, 0, 44, 0.5, 34, 0x3b4252);                                   // piso de la zona
    label('🐺 Lobos que aprenden', -2, 4.2, -8); label('🚶 Cuerpos que aprenden a caminar', -2, 4.2, 9);
    buildCourse(); try { C.build(); } catch (e) { console.warn('[IA cuerpos]', e); }
  }

  /* ================= LOBOS QUE APRENDEN ================= */
  // el recorrido: tramos [desde, hasta, altura] a lo largo de x (null = hueco)
  const CX0 = -20, LZ0 = -8;   // inicio del carril y su centro en z (relativos a la zona)
  const SEG = [[0, 5, 0], [5, 8, 0.5], [8, 10, 1.0], [10, 12.2, null], [12.2, 15, 1.0], [15, 16.5, 0], [16.5, 18, 1.3], [18, 20.6, null], [20.6, 23, 1.3], [23, 25, 0.6],
    [25, 28, null], [28, 30, 0.6], [30, 31, 1.8], [31, 33, 1.8], [33, 36, 0.2], [36, 38, null], [38, 42, 0.2]];
  const GOAL = 40;
  const hAt = x => { for (const s of SEG) if (x >= s[0] && x < s[1]) return s[2] === null ? -99 : s[2]; return x < 0 ? 0 : -99; };
  function buildCourse() {
    for (const [a, b, h] of SEG) { if (h === null) continue; box(CX0 + (a + b) / 2, -0.5, LZ0, b - a, h + 0.5, 4, h > 1.5 ? 0x8a6b4e : h > 0.8 ? 0x6d8a4e : 0x58705a); }
    const flag = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.4, 8), matC(0xeeeeee)); flag.position.set(ZX + CX0 + GOAL, ZY + 0.2 + 1.2, ZZ + LZ0); scene.add(flag); Z.meshes.push(flag);
    const tela = new T.Mesh(new T.PlaneGeometry(0.8, 0.5), new T.MeshBasicMaterial({ color: 0xf2c14e, side: T.DoubleSide })); tela.position.set(ZX + CX0 + GOAL + 0.4, ZY + 2.1, ZZ + LZ0); scene.add(tela); Z.meshes.push(tela);
    // los lobitos: cuerpo, cabeza y cola de cajas, uno por agente (instanciados = un solo dibujo)
    const geo = new T.BoxGeometry(0.62, 0.3, 0.26); geo.translate(0, 0.32, 0);
    const head = new T.BoxGeometry(0.24, 0.22, 0.2); head.translate(0.38, 0.48, 0);
    const g = mergeGeos([geo, head]);
    L.mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), L.N); L.mesh.castShadow = true; L.mesh.frustumCulled = false;
    for (let i = 0; i < L.N; i++) L.mesh.setColorAt(i, new T.Color(0x8b97a8));
    L.mesh.userData.noCull = true; scene.add(L.mesh); Z.meshes.push(L.mesh);
  }
  function mergeGeos(list) {
    const pos = [], nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }
  const LI = 10, LH = 10, LO = 3;
  const L = { N: isTouch ? 20 : 30, gen: 0, best: 0, bestEver: 0, hist: [], pop: null, A: [], t: 0, mesh: null, speed: 1, pause: false, champ: null, champs: [], fav: new Set(), show: false };
  { const s = ls('hm-ia-lobo', null); const n = NN.size(LI, LH, LO);
    if (s && s.pop && s.pop[0] && s.pop[0].length === n) { L.pop = s.pop.slice(0, L.N); L.gen = s.gen || 0; L.bestEver = s.bestEver || 0; L.hist = s.hist || []; L.champs = (s.champs || []).filter(c => c[1] && c[1].length === n); while (L.pop.length < L.N) L.pop.push(NN.rand(n)); }
    else L.pop = Array.from({ length: L.N }, () => NN.rand(n)); }
  function lReset() { L.t = 0; L.fav.clear(); L.A = (L.show ? L.champs.slice(-L.N).map(c => c[1]) : L.pop).map((w, i) => ({ w, x: 0.5, y: 0, vx: 0, vy: 0, gr: true, dead: false, done: false, maxX: 0, tDone: 0, z: ((i % 10) - 4.5) * 0.36 })); }
  lReset();
  const _in = new Float32Array(LI), _out = new Float32Array(LO);
  function lStep(dt) {
    const G = 24; let alive = 0;
    for (const a of L.A) {
      if (a.dead || a.done) continue; alive++;
      const S = [0.5, 1, 1.5, 2, 3, 4]; for (let i = 0; i < 6; i++) { const h = hAt(a.x + S[i]); _in[i] = h < -50 ? -1 : Math.max(-1, Math.min(1, (h - a.y) / 2)); }
      _in[6] = a.vx / 6; _in[7] = a.vy / 8; _in[8] = a.gr ? 1 : -1; _in[9] = Math.max(-1, Math.min(1, (hAt(a.x) < -50 ? -1 : 0)));
      NN.run(a.w, _in, LI, LH, LO, _out);
      const want = (_out[0] + 1) * 3.2;                                        // 0 … 6,4 m/s
      a.vx += (want - a.vx) * Math.min(1, dt * (a.gr ? 8 : 1.5));
      if (a.gr && _out[1] > 0.3) { a.vy = 5 + 4 * (_out[2] + 1) / 2; a.gr = false; }   // salto de 5 a 9 m/s hacia arriba
      a.vy -= G * dt;
      let nx = a.x + a.vx * dt, ny = a.y + a.vy * dt;
      const hn = hAt(nx + 0.3);
      if (hn > -50 && hn > a.y + 0.25 && ny < hn) { nx = a.x; a.vx = 0; }       // choca contra un escalón o muro
      const hg = hAt(nx);
      if (ny <= hg && a.y >= hg - 0.3) { ny = hg; a.vy = 0; a.gr = true; } else if (ny > hg + 0.02) a.gr = false;
      a.x = nx; a.y = ny; a.maxX = Math.max(a.maxX, a.x);
      if (a.y < -3) a.dead = true;
      if (a.x >= GOAL) { a.done = true; a.tDone = L.t; }
    }
    L.t += dt;
    if (!alive || L.t > 16) lEnd();
  }
  function lEnd() {
    if (L.show) { L.show = false; lReset(); panel(); return; }   // la carrera de campeones no cuenta: vuelve a entrenar
    const score = L.A.map((a, i) => a.maxX + (a.done ? 30 + (16 - a.tDone) * 2 : 0) - (a.dead ? 2 : 0) + (L.fav.has(i) ? 25 : 0));   // tu elegido gana puntos: casi seguro será padre
    const r = evolve(L.pop, score, Math.max(4, (L.N / 6) | 0), 0.25);
    L.pop = r.pop; L.gen++; L.best = r.bestScore; L.bestEver = Math.max(L.bestEver, r.bestScore); L.champ = r.best;
    const llegan = L.A.filter(a => a.done).length; L.hist.push([L.gen, +r.bestScore.toFixed(1), llegan]); if (L.hist.length > 200) L.hist.shift();
    if (L.gen <= 10 || L.gen % 5 === 0) { L.champs.push([L.gen, r.best]); if (L.champs.length > 30) L.champs.splice(1, 1); }   // el campeón de cada generación (la 1 se guarda siempre)
    lsSet('hm-ia-lobo', { pop: L.pop, gen: L.gen, bestEver: L.bestEver, hist: L.hist, champs: L.champs });
    if (llegan && !L.saidGoal) { L.saidGoal = true; say('🐺 ¡Un lobo de la generación ' + L.gen + ' llegó a la meta!', '#f2c14e'); }
    lReset(); panel();
  }
  const _c = new T.Color(), _m = new T.Matrix4(), _q = new T.Quaternion(), _p = V(), _s = V(1, 1, 1), _e = new T.Euler();
  function lDraw() {
    if (!L.mesh) return; let bi = 0, bx = -1; L.A.forEach((a, i) => { if (a.maxX > bx) { bx = a.maxX; bi = i; } });
    L.A.forEach((a, i) => {
      _p.set(ZX + CX0 + a.x, ZY + Math.max(-3, a.y), ZZ + LZ0 + a.z); _e.set(0, 0, a.gr ? 0 : Math.max(-0.6, Math.min(0.6, a.vy * 0.06))); _q.setFromEuler(_e);
      _s.setScalar(a.dead ? 0.001 : 1); _m.compose(_p, _q, _s); L.mesh.setMatrixAt(i, _m);
      L.mesh.setColorAt(i, _c.set(L.fav.has(i) ? 0xff5fc8 : a.done ? 0xf2c14e : L.show ? 0 : i === bi ? 0x8fe9ff : 0x8b97a8)); if (L.show && !L.fav.has(i) && !a.done) { const k = L.A.length > 1 ? i / (L.A.length - 1) : 1; _c.setRGB(1 - 0.45 * k, 0.42 + 0.5 * k, 0.42 + 0.58 * k); L.mesh.setColorAt(i, _c); }
    });
    L.mesh.instanceMatrix.needsUpdate = true; if (L.mesh.instanceColor) L.mesh.instanceColor.needsUpdate = true;
  }

  /* ================= CUERPOS QUE APRENDEN A CAMINAR (física cannon-es) ================= */
  const CI = 10, CH = 10, CO = 4, CZ0 = 9, CX1 = -18;
  const C = { N: isTouch ? 8 : 12, gen: 0, best: 0, bestEver: 0, hist: [], pop: null, M: null, world: null, bodies: [], t: 0, speed: 1, pause: false, ready: false, failed: false, loading: null, champs: [], fav: new Set(), show: false,
    build() { if (C.loading || C.ready) return; C.loading = import('https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js').then(m => { C.M = m; cSetup(); }).catch(e => { C.failed = true; console.warn('[IA] cannon-es', e); panel(); }); } };
  { const s = ls('hm-ia-cuerpo', null); const n = NN.size(CI, CH, CO);
    if (s && s.pop && s.pop[0] && s.pop[0].length === n) { C.pop = s.pop.slice(0, C.N); C.gen = s.gen || 0; C.bestEver = s.bestEver || 0; C.hist = s.hist || []; C.champs = (s.champs || []).filter(c => c[1] && c[1].length === n); while (C.pop.length < C.N) C.pop.push(NN.rand(n)); }
    else C.pop = Array.from({ length: C.N }, () => NN.rand(n)); }
  const cMat = [0xd9c7a8, 0xc4a882];
  function cSetup() {
    const K = C.M; C.world = new K.World({ gravity: new K.Vec3(0, -9.82, 0) }); C.world.allowSleep = false;
    const gm = new K.Material('suelo'), bm = new K.Material('cuerpo'); C.world.addContactMaterial(new K.ContactMaterial(gm, bm, { friction: 0.9, restitution: 0 }));
    const ground = new K.Body({ mass: 0, material: gm, shape: new K.Plane(), collisionFilterGroup: 1, collisionFilterMask: 2 }); ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0); C.world.addBody(ground);
    C.gm = gm; C.bm = bm;
    // piezas para dibujar: 5 cajas por cuerpo
    C.vis = []; for (let i = 0; i < C.N; i++) {
      const parts = [[0.5, 0.18, 0.3], [0.09, 0.4, 0.09], [0.08, 0.4, 0.08], [0.09, 0.4, 0.09], [0.08, 0.4, 0.08]].map((s, k) => { const m = new T.Mesh(new T.BoxGeometry(...s), matC(k ? cMat[1] : cMat[0])); m.castShadow = true; m.userData.noCull = true; scene.add(m); Z.meshes.push(m); return m; });
      C.vis.push(parts);
    }
    C.ready = true; cReset(); panel();
  }
  function cReset() {
    const K = C.M, w = C.world; for (const b of C.bodies) { for (const c of b.cons) w.removeConstraint(c); for (const p of b.parts) w.removeBody(p); }
    C.bodies = []; C.t = 0; C.fav.clear();
    (C.show ? C.champs.slice(-C.N).map(c => c[1]) : C.pop).forEach((wts, i) => {
      const z = (i - (C.N - 1) / 2) * 0.9, y0 = 0.95;
      const mk = (hx, hy, hz, m, x, y) => { const b = new K.Body({ mass: m, material: C.bm, shape: new K.Box(new K.Vec3(hx, hy, hz)), collisionFilterGroup: 2, collisionFilterMask: 1, linearDamping: 0.05, angularDamping: 0.1 }); b.position.set(x, y, z); w.addBody(b); return b; };
      const torso = mk(0.25, 0.09, 0.15, 3, 0, y0);
      const parts = [torso], cons = [], motors = [];
      for (const sd of [-1, 1]) {
        const th = mk(0.045, 0.2, 0.045, 0.6, 0, y0 - 0.29), sh = mk(0.04, 0.2, 0.04, 0.4, 0, y0 - 0.69);
        th.position.z = z + sd * 0.1; sh.position.z = z + sd * 0.1;
        const hip = new K.HingeConstraint(torso, th, { pivotA: new K.Vec3(0, -0.09, sd * 0.1), axisA: new K.Vec3(0, 0, 1), pivotB: new K.Vec3(0, 0.2, 0), axisB: new K.Vec3(0, 0, 1), maxForce: 60 });
        const knee = new K.HingeConstraint(th, sh, { pivotA: new K.Vec3(0, -0.2, 0), axisA: new K.Vec3(0, 0, 1), pivotB: new K.Vec3(0, 0.2, 0), axisB: new K.Vec3(0, 0, 1), maxForce: 45 });
        hip.enableMotor(); knee.enableMotor(); w.addConstraint(hip); w.addConstraint(knee);
        parts.push(th, sh); cons.push(hip, knee); motors.push(hip, knee);
      }
      C.bodies.push({ w: wts, parts, cons, motors, torso, x0: torso.position.x, fell: false, maxX: 0, out: new Float32Array(CO) });
    });
  }
  const _ci = new Float32Array(CI), _cq = { x: 0, y: 0, z: 0 };
  const angBetween = (a, b) => { const qa = a.quaternion, qb = b.quaternion; const q = qa.conjugate().mult(qb); return 2 * Math.atan2(q.z, q.w); };
  function cStep(dt) {
    const ph = C.t * Math.PI * 2 * 1.4;
    for (const B of C.bodies) {
      if (B.fell) { for (const m of B.motors) m.setMotorSpeed(0); continue; }
      const tq = B.torso.quaternion; tq.toEuler(_cq);
      _ci[0] = Math.sin(ph); _ci[1] = Math.cos(ph);
      _ci[2] = angBetween(B.parts[0], B.parts[1]) / 1.5; _ci[3] = angBetween(B.parts[1], B.parts[2]) / 1.5; _ci[4] = angBetween(B.parts[0], B.parts[3]) / 1.5; _ci[5] = angBetween(B.parts[3], B.parts[4]) / 1.5;
      _ci[6] = _cq.z; _ci[7] = (B.torso.position.y - 0.8) * 3; _ci[8] = B.torso.velocity.x / 2; _ci[9] = B.torso.angularVelocity.z / 4;
      NN.run(B.w, _ci, CI, CH, CO, B.out);
      for (let k = 0; k < 4; k++) B.motors[k].setMotorSpeed(B.out[k] * 7);
    }
    C.world.step(dt);
    C.t += dt; let alive = 0;
    for (const B of C.bodies) {
      if (B.fell) continue; const p = B.torso.position;
      B.maxX = Math.max(B.maxX, p.x - B.x0);
      if (p.y < 0.42 || !isFinite(p.y)) B.fell = true; else alive++;
    }
    if (!alive || C.t > 10) cEnd();
  }
  function cEnd() {
    if (C.show) { C.show = false; cReset(); panel(); return; }
    const score = C.bodies.map((B, i) => { const p = B.torso.position; const dx = (isFinite(p.x) ? p.x : 0) - B.x0; return dx * 1.5 + B.maxX * 0.5 + (B.fell ? -1 : 2) + Math.min(C.t, 10) * 0.05 + (C.fav.has(i) ? 6 : 0); });
    const r = evolve(C.pop, score, Math.max(3, (C.N / 4) | 0), 0.3);
    C.pop = r.pop; C.gen++; C.best = r.bestScore; C.bestEver = Math.max(C.bestEver, r.bestScore);
    C.hist.push([C.gen, +r.bestScore.toFixed(2)]); if (C.hist.length > 200) C.hist.shift();
    if (C.gen <= 10 || C.gen % 5 === 0) { C.champs.push([C.gen, r.best]); if (C.champs.length > 30) C.champs.splice(1, 1); }
    lsSet('hm-ia-cuerpo', { pop: C.pop, gen: C.gen, bestEver: C.bestEver, hist: C.hist, champs: C.champs });
    cReset(); panel();
  }
  function cDraw() {
    if (!C.ready) return;
    C.bodies.forEach((B, i) => B.parts.forEach((p, k) => { const m = C.vis[i][k]; m.position.set(ZX + CX1 + p.position.x, ZY + p.position.y, ZZ + CZ0 + p.position.z); m.quaternion.set(p.quaternion.x, p.quaternion.y, p.quaternion.z, p.quaternion.w);
      if (!k) { const n = C.bodies.length, q = n > 1 ? i / (n - 1) : 1; if (C.fav.has(i)) m.material.color.set(0xff5fc8); else if (C.show) m.material.color.setRGB(1 - 0.45 * q, 0.42 + 0.5 * q, 0.42 + 0.58 * q); else m.material.color.set(cMat[0]); } }));
    for (let i = C.bodies.length; i < C.vis.length; i++) for (const m of C.vis[i]) m.position.y = -999;   // en la carrera de campeones puede haber menos
  }

  /* ================= cada cuadro ================= */
  function near() { try { return Math.abs(pl.pos.x - ZX) < 30 && Math.abs(pl.pos.z - ZZ) < 24 && Math.abs(pl.pos.y - ZY) < 15; } catch (e) { return false; } }
  function tick(dt) {
    Z.here = Z.built && near(); if (!Z.here && !Z.always) return;
    const t0 = performance.now(), budget = isTouch ? 5 : 8;
    if (!L.pause) { const n = L.speed === 20 ? 9999 : Math.round(L.speed * Math.max(1, dt * 30)); for (let i = 0; i < n; i++) { lStep(1 / 30); if (performance.now() - t0 > budget * 0.5) break; } }
    const t1 = performance.now();
    if (C.ready && !C.pause) { const n = C.speed === 20 ? 9999 : Math.round(C.speed * Math.max(1, dt * 60)); for (let i = 0; i < n; i++) { cStep(1 / 60); if (performance.now() - t1 > budget * 0.5) break; } }
    if (Z.here) { for (const m of Z.meshes) if (!m.parent) scene.add(m); lDraw(); cDraw(); }   // la pista barre lo que nace en (0,0,0): se vuelve a poner
    Z.pT = (Z.pT || 0) - dt; if (Z.pT <= 0 && Z.here) { Z.pT = 0.5; panelLive(); }
  }

  /* ================= pantalla ================= */
  const css = document.createElement('style');
  css.textContent = '#iaBtn{position:fixed;z-index:40;right:calc(env(safe-area-inset-right,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 112px);width:46px;height:46px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(20,18,30,.72);color:#fff;font-size:22px}' +
    '#iaPan{position:fixed;z-index:41;right:calc(env(safe-area-inset-right,0px) + 64px);top:calc(env(safe-area-inset-top,0px) + 60px);width:min(330px,78vw);max-height:70vh;overflow:auto;padding:12px;border-radius:16px;background:rgba(20,18,30,.9);color:#f1ebe2;font:13px/1.35 system-ui,sans-serif;border:1px solid rgba(255,255,255,.18)}' +
    '#iaPan[hidden]{display:none}#iaPan h4{margin:8px 0 4px;font-size:14px}#iaPan button{margin:2px 3px 2px 0;padding:6px 9px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:inherit;font:inherit}#iaPan button.on{border-color:#f2c14e;color:#f2c14e}#iaPan canvas{width:100%;height:46px;display:block;margin-top:4px}';
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'iaBtn'; btn.type = 'button'; btn.textContent = '🧠'; btn.title = 'IA que aprende'; document.body.appendChild(btn);
  const pan = document.createElement('div'); pan.id = 'iaPan'; pan.hidden = true; document.body.appendChild(pan);
  btn.addEventListener('click', () => { pan.hidden = !pan.hidden; panel(); try { canvas.focus(); } catch (e) {} });
  function go() {
    build();
    try { pl.pos.set(ZX + CX0 - 4, ZY + 0.05, ZZ); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = Math.PI / 2; } catch (e) {}
    try { setState('idle'); cam.cur.set(pl.pos.x, pl.pos.y + 1.5, pl.pos.z); cam.yaw = Math.PI / 2 + Math.PI; cam.pitch = 0.32; } catch (e) {}   // mirando a lo largo de los dos carriles
    try { const D = PETS.find(p => p.dog); if (D) { D.pos.set(ZX + CX0 - 2, ZY + 0.05, ZZ + 1.5); D.g.position.copy(D.pos); } } catch (e) {}
    say('🧠 Zona IA: mira cómo aprenden', '#b9a8ff');
  }
  const graph = (H, k) => { if (!H.length) return ''; const c = document.createElement('canvas'); c.width = 300; c.height = 46; const g = c.getContext('2d'); const vs = H.map(h => h[1]), mx = Math.max(1e-3, ...vs), mn = Math.min(0, ...vs);
    g.strokeStyle = k; g.lineWidth = 2; g.beginPath(); H.forEach((h, i) => { const x = i / Math.max(1, H.length - 1) * 296 + 2, y = 44 - (h[1] - mn) / (mx - mn || 1) * 40; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); return c.toDataURL(); };
  function panelLive() {
    const a = document.getElementById('iaLv'); if (!a) return;
    const vivos = L.A.filter(x => !x.dead && !x.done).length, lejos = Math.max(...L.A.map(x => x.maxX));
    if (L.show) a.textContent = '🏁 Carrera de campeones · ' + L.t.toFixed(1) + ' s · llegaron ' + L.A.filter(x => x.done).length; else
    a.textContent = 'Lobos · gen ' + L.gen + ' · ' + L.t.toFixed(1) + ' s · vivos ' + vivos + ' · más lejos ' + lejos.toFixed(1) + ' m de ' + GOAL;
    const b = document.getElementById('iaCv'); if (b) b.textContent = C.show ? '🏁 Carrera de campeones · ' + C.t.toFixed(1) + ' s · de pie ' + C.bodies.filter(x => !x.fell).length : C.ready ? 'Cuerpos · gen ' + C.gen + ' · ' + C.t.toFixed(1) + ' s · de pie ' + C.bodies.filter(x => !x.fell).length + ' · mejor avance ' + Math.max(0, ...C.bodies.map(x => x.maxX)).toFixed(2) + ' m' : C.failed ? 'No se pudo cargar la física' : 'Cargando la física…';
  }
  // la carrera de campeones: corren juntos los mejores de cada generación guardada (rojo = los primeros, celeste = los últimos)
  const champBtn = (k, o) => { const c = o.champs.slice(-o.N); return c.length < 2 ? '<div style="opacity:.6;margin-top:4px">🏁 La carrera de campeones se abre desde la generación 2.</div>' :
    '<div style="margin-top:4px"><button data-a="' + k + '" class="' + (o.show ? 'on' : '') + '">🏁 Carrera de campeones</button> gen ' + c[0][0] + ' → ' + c[c.length - 1][0] + ' <span style="opacity:.7">(🔴 viejos → 🔵 nuevos)</span></div>'; };
  function panel() {
    if (pan.hidden) return;
    const sp = (k, v, o) => '<button data-a="' + k + '" data-v="' + v + '" class="' + (o.speed === v ? 'on' : '') + '">×' + v + '</button>';
    pan.innerHTML = '<b>🧠 IA que aprende</b><div style="opacity:.75">Aprenden solas por prueba y error (neuroevolución). Lo aprendido se guarda en este aparato.</div>' +
      '<button data-a="go">Ir a la Zona IA</button><button data-a="always" class="' + (Z.always ? 'on' : '') + '">Entrenar siempre</button>' +
      '<div style="margin:6px 0;padding:7px;border-radius:10px;background:rgba(255,95,200,.12)">👆 <b>Tú también entrenas:</b> toca un lobo o un cuerpo que se mueva como te gusta. Se pone rosado y será padre de la próxima generación. Míralos en ×1.</div>' +
      '<h4>🐺 Lobos que aprenden un recorrido</h4><div id="iaLv"></div><div>Generación ' + L.gen + ' · mejor puntaje ' + L.best.toFixed(1) + ' (récord ' + L.bestEver.toFixed(1) + ')</div>' +
      (L.hist.length ? '<img alt="" src="' + graph(L.hist, '#8fe9ff') + '" style="width:100%;height:46px">' : '') +
      sp('lsp', 1, L) + sp('lsp', 5, L) + sp('lsp', 20, L) + '<button data-a="lpause">' + (L.pause ? '▶ Seguir' : '⏸ Pausa') + '</button><button data-a="lreset">Olvidar todo</button>' + champBtn('lshow', L) +
      '<h4>🚶 Cuerpos que aprenden a caminar</h4><div id="iaCv"></div><div>Generación ' + C.gen + ' · mejor puntaje ' + C.best.toFixed(2) + ' (récord ' + C.bestEver.toFixed(2) + ')</div>' +
      (C.hist.length ? '<img alt="" src="' + graph(C.hist, '#f2c14e') + '" style="width:100%;height:46px">' : '') +
      sp('csp', 1, C) + sp('csp', 5, C) + sp('csp', 20, C) + '<button data-a="cpause">' + (C.pause ? '▶ Seguir' : '⏸ Pausa') + '</button><button data-a="creset">Olvidar todo</button>' + champBtn('cshow', C);
    panelLive();
  }
  pan.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, v = +b.dataset.v;
    if (a === 'go') go();
    if (a === 'always') { Z.always = !Z.always; if (Z.always) build(); }
    if (a === 'lsp') L.speed = v; if (a === 'csp') C.speed = v;
    if (a === 'lshow') { L.show = !L.show; L.speed = 1; L.pause = false; lReset(); if (L.show) say('🏁 Corren los campeones: mira cómo mejoró cada generación', '#8fe9ff'); }
    if (a === 'cshow' && C.ready) { C.show = !C.show; C.speed = 1; C.pause = false; cReset(); if (C.show) say('🏁 Caminan los campeones: de los primeros intentos a los últimos', '#f2c14e'); }
    if (a === 'lpause') L.pause = !L.pause; if (a === 'cpause') C.pause = !C.pause;
    if (a === 'lreset' && confirm('¿Borrar lo que aprendieron los lobos y empezar de cero?')) { const n = NN.size(LI, LH, LO); L.pop = Array.from({ length: L.N }, () => NN.rand(n)); L.gen = 0; L.best = L.bestEver = 0; L.hist = []; L.champs = []; L.show = false; L.saidGoal = false; lsSet('hm-ia-lobo', null); lReset(); }
    if (a === 'creset' && confirm('¿Borrar lo que aprendieron los cuerpos y empezar de cero?')) { const n = NN.size(CI, CH, CO); C.pop = Array.from({ length: C.N }, () => NN.rand(n)); C.gen = 0; C.best = C.bestEver = 0; C.hist = []; C.champs = []; C.show = false; lsSet('hm-ia-cuerpo', null); if (C.ready) cReset(); }
    panel(); try { canvas.focus(); } catch (er) {}
  });
  /* tocar para elegir: el lobo o cuerpo más cerca del dedo (en pantalla) queda como favorito */
  function pick(cx, cy) {
    if (!Z.here) return false; const r = renderer.domElement.getBoundingClientRect(); let best = null, bd = 48 * 48;
    const test = (x, y, z, f) => { _p.set(x, y, z).project(camera); if (_p.z > 1) return; const sx = r.left + (_p.x + 1) / 2 * r.width, sy = r.top + (1 - _p.y) / 2 * r.height, d = (sx - cx) ** 2 + (sy - cy) ** 2; if (d < bd) { bd = d; best = f; } };
    L.A.forEach((a, i) => { if (!a.dead) test(ZX + CX0 + a.x, ZY + a.y + 0.35, ZZ + LZ0 + a.z, () => { if (L.fav.has(i)) L.fav.delete(i); else { L.fav.add(i); say('💗 Elegiste este lobo: será padre de la próxima generación', '#ff8fd8'); } }); });
    if (C.ready) C.bodies.forEach((B, i) => { const p = B.torso.position; test(ZX + CX1 + p.x, ZY + p.y, ZZ + CZ0 + p.z, () => { if (C.fav.has(i)) C.fav.delete(i); else { C.fav.add(i); say('💗 Elegiste este cuerpo: será padre de la próxima generación', '#ff8fd8'); } }); });
    if (best) { best(); return true; } return false;
  }
  { let down = null; const dom = renderer.domElement;
    dom.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; }, true);
    dom.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 12 && performance.now() - down[2] < 450) { try { pick(e.clientX, e.clientY); } catch (er) {} } down = null; }, true); }
  self.HM_IA = { L, C, Z, go, panel, build, pick, NN, evolve };
  const prevF = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF) prevF(dt, now); try { tick(Math.min(dt, 0.1)); } catch (e) { if (!Z.err) { Z.err = 1; console.error('IA', e); } } };
})();
} catch (e) { console.error('66-ia', e); }
