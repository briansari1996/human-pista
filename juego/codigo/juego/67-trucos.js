try {   // 67 · Taller de trucos (18 dic 2026): eliges un truco, sus fantasmas lo practican y el campeón lo hace con tu personaje
/* Está al este de la Zona IA (x −34 … −18, z 345). Se abre con el botón 🎯.
   · Trucos: 🧗 Subir la pared (muro de 4,4 m: hay que correr, pisar la pared y agarrarse del borde),
             ↩️ Salto desde la pared (rebotar en el muro alto para alcanzar el balcón que queda atrás),
             🦘 Salto largo (un foso de 4,6 m: hay que tomar vuelo y saltar justo en el borde).
   · Cada fantasma tiene un cerebro chico (10 sentidos → 12 neuronas → 4 decisiones: cuánto correr, saltar,
     pisar la pared o impulsarse de ella hacia atrás, subir cuando cuelga). Su cuerpo se mueve con poses automáticas
     (correr, saltar, pisar la pared, colgar, subir): la IA decide QUÉ y CUÁNDO, la animación pone el CÓMO.
   · Tú participas: tocas al fantasma que lo hace más bonito (queda rosado y será padre), ves la carrera de campeones,
     y con «Que lo haga mi personaje» tu personaje repite lo que aprendió el campeón, con sus animaciones de verdad.
   · Lo aprendido se guarda en el aparato: localStorage hm-truco-<truco>. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const IA = self.HM_IA; if (!IA || !IA.NN) return;
  const { NN, evolve } = IA;
  const OX = -34, OY = 20, OZ = 345, PZ = OZ + 7.5, isTouch = matchMedia('(pointer: coarse)').matches;
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const say = (t, c) => { try { flash(t, c || '#9fe0ff'); } catch (e) {} };
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ================= los trucos ================= */
  // blocks: [desde x, hasta x, alto] (columnas sólidas); pit: [desde, hasta] (foso de 1,5 m); goal: top de un bloque o pasar una x
  const TRICKS = {
    pared: { name: '🧗 Subir la pared', tip: 'Corre, pisa la pared para subir y agárrate del borde. Después sube.', blocks: [[8, 10, 4.4]], goal: { type: 'top', b: 0 } },
    rebote: { name: '↩️ Salto desde la pared', tip: 'El balcón está muy alto para saltar. Pisa el muro del fondo, impúlsate hacia atrás y agarra el borde del balcón.', blocks: [[-1.5, 0.2, 4.4], [3.4, 4.4, 6.5]], x0: 0.8, goal: { type: 'top', b: 0 } },   // el balcón queda atrás de la salida
    largo: { name: '🦘 Salto largo', tip: 'Toma vuelo y salta justo en el borde. Si saltas antes o lento, caes al foso.', blocks: [], pit: [8, 12.6], goal: { type: 'past', x: 13.4 } }
  };
  const KEYS = Object.keys(TRICKS);
  const NI = 10, NH = 12, NO = 4, SIZE = NN.size(NI, NH, NO), N = isTouch ? 10 : 14, TMAX = 8;
  const TR = { k: ls('hm-truco-sel', 'pared'), S: {}, built: null, objs: [], bx: [], here: false, always: false, speed: 1, pause: false, play: null, meshes: [] };
  if (!TRICKS[TR.k]) TR.k = 'pared';
  function state(k) {
    if (TR.S[k]) return TR.S[k];
    const s = ls('hm-truco-' + k, null), S = { gen: 0, best: 0, bestEver: 0, hist: [], champs: [], pop: null, A: [], t: 0, fav: new Set(), show: false, logros: 0 };
    if (s && s.pop && s.pop[0] && s.pop[0].length === SIZE) { Object.assign(S, { gen: s.gen || 0, bestEver: s.bestEver || 0, hist: s.hist || [], champs: (s.champs || []).filter(c => c[1] && c[1].length === SIZE), logros: s.logros || 0 }); S.pop = s.pop.slice(0, N); }
    else S.pop = [];
    while (S.pop.length < N) S.pop.push(NN.rand(SIZE));
    TR.S[k] = S; reset(k); return S;
  }
  const save = k => { const S = TR.S[k]; lsSet('hm-truco-' + k, { pop: S.pop, gen: S.gen, bestEver: S.bestEver, hist: S.hist, champs: S.champs, logros: S.logros }); };

  /* ================= la física de un fantasma (2D: avanza en x, sube en y) ================= */
  const R = 0.25, G = 24;
  const mkAgent = (w, i, K) => ({ w, i, x: (K && K.x0) || 0, y: 0, vx: 0, vy: 0, dir: 1, gr: true, mode: 'move', wall: null, wallSide: 0, vin: 0, used: {}, kicks: 0, kickCd: 0, stepT: 0, hangT: 0, mT: 0, ledge: null, t: 0, done: false, dead: false, tDone: 0, best: 0, maxX: 0, touched: 0, ph: 0, pose: null });
  function reset(k) { const S = TR.S[k]; S.t = 0; S.fav.clear(); S.A = (S.show ? S.champs.slice(-N).map(c => c[1]) : S.pop).map((w, i) => mkAgent(w, i, TRICKS[k])); }
  function gAt(K, x) { for (const b of K.blocks) if (x >= b[0] - 0.05 && x <= b[1] + 0.05) return b[2]; if (K.pit && x > K.pit[0] && x < K.pit[1]) return -1.5; return 0; }
  function moveX(a, K, nx) {
    a.wall = null;
    for (let k = 0; k < K.blocks.length; k++) {
      const b = K.blocks[k]; if (a.y >= b[2] - 0.02) continue;
      if (nx + R > b[0] && nx - R < b[1]) { if (a.x <= b[0]) { nx = b[0] - R; a.wall = k; a.wallSide = 1; } else if (a.x >= b[1]) { nx = b[1] + R; a.wall = k; a.wallSide = -1; } }
    }
    if (K.pit && a.y < -0.02) { if (nx - R < K.pit[0]) nx = K.pit[0] + R; if (nx + R > K.pit[1]) nx = K.pit[1] - R; }
    return nx;
  }
  const _i = new Float32Array(NI), _o = new Float32Array(NO);
  function brain(a, K) {
    let d = 12, h = 0;
    for (const b of K.blocks) { const face = a.dir > 0 ? b[0] : b[1], dd = (face - a.x) * a.dir; if (dd > -0.3 && dd < d && b[2] > a.y + 0.05) { d = dd; h = b[2] - a.y; } }
    if (K.pit && a.y > -0.05) { const e = a.dir > 0 ? K.pit[0] : K.pit[1], dd = (e - a.x) * a.dir; if (dd > -0.3 && dd < d) { d = dd; h = -1.5; } }
    const gb = K.goal.type === 'top' ? K.blocks[K.goal.b] : null, gx = gb ? (gb[0] + gb[1]) / 2 : K.goal.x, gy = gb ? gb[2] : 0;
    _i[0] = Math.min(1, d / 6); _i[1] = h / 4; _i[2] = a.y / 4; _i[3] = a.vx * a.dir / 7; _i[4] = a.vy / 8; _i[5] = a.gr ? 1 : -1;
    _i[6] = a.wall !== null && a.wallSide === a.dir ? 1 : -1; _i[7] = a.mode === 'hang' ? 1 : -1; _i[8] = cl((gx - a.x) * a.dir / 6, -1, 1); _i[9] = cl((gy - a.y) / 4, -1, 1);
    return NN.run(a.w, _i, NI, NH, NO, _o);
  }
  function finish(a, K) {
    if (a.y < -0.6) a.dead = true;
    const gl = K.goal;
    if (gl.type === 'top') {
      const b = K.blocks[gl.b];
      if (a.x > b[0] - 1.8 && a.x < b[1] + 1.8) a.best = Math.max(a.best, Math.min(a.y + 2.1, b[2] + 0.6));
      if (a.gr && a.mode === 'move' && a.x >= b[0] - 0.05 && a.x <= b[1] + 0.05 && Math.abs(a.y - b[2]) < 0.05) { a.done = true; a.tDone = a.t; }
    } else {
      if (a.y > -0.05) a.maxX = Math.max(a.maxX, a.x);
      if (a.gr && a.x >= gl.x && a.y > -0.05) { a.done = true; a.tDone = a.t; }
    }
  }
  function stepA(a, K, dt) {
    if (a.done || a.dead) return;
    a.t += dt; a.kickCd -= dt; a.stepT -= dt;
    const o = brain(a, K);
    if (a.mode === 'hang') {
      a.hangT += dt;
      if (o[3] > 0) { a.mode = 'climb'; a.mT = 0; a.cx0 = a.x; a.cy0 = a.y; }
      else if (o[2] < -0.3 || a.hangT > 2.5) { const kick = o[2] < -0.3; a.mode = 'move'; if (kick) { a.dir = -a.dir; a.vx = 4 * a.dir; a.vy = 6; a.kicks++; } else { a.vx = 0; a.vy = 0; } }
      return finish(a, K);
    }
    if (a.mode === 'climb') {
      a.mT += dt; const u = Math.min(1, a.mT / 0.6), b = K.blocks[a.ledge], tx = a.dir > 0 ? b[0] + 0.35 : b[1] - 0.35;
      a.x = a.cx0 + (tx - a.cx0) * u; a.y = a.cy0 + (b[2] - a.cy0) * Math.min(1, u * 1.4);
      if (u >= 1) { a.y = b[2]; a.mode = 'move'; a.gr = true; a.vx = 0; a.vy = 0; }
      return finish(a, K);
    }
    const want = (o[0] + 1) / 2 * 7.2;
    if (a.gr) { a.vx += (want * a.dir - a.vx) * Math.min(1, dt * 6); a.ph += Math.abs(a.vx) * dt * 2.3; if (o[1] > 0.3) { a.vy = 8.5; a.gr = false; } }
    else a.vx += (want * a.dir - a.vx) * Math.min(1, dt * 0.7);
    let facing = a.wall !== null && a.wallSide === a.dir;
    if (facing) {
      a.touched |= 1 << a.wall;
      if (o[2] > 0.3 && !a.used[a.wall]) { a.used[a.wall] = 1; a.vy = Math.max(a.vy, 3.5 + 0.7 * a.vin); a.gr = false; a.stepT = 0.4; }   // pisa la pared y sube (más rápido llega, más sube)
      else if (!a.gr && o[2] < -0.3 && a.kickCd <= 0 && a.kicks < 4) { a.dir = -a.dir; a.vx = 6 * a.dir; a.vy = Math.max(a.vy, 7.5); a.kicks++; a.kickCd = 0.3; a.wall = null; a.stepT = 0; facing = false; }   // se impulsa hacia atrás
    }
    if (facing && !a.gr) {   // se agarra del borde si la mano llega
      const b = K.blocks[a.wall], hand = a.y + 2.1;
      if (a.vy < 4 && hand >= b[2] && hand <= b[2] + 0.6) { a.mode = 'hang'; a.hangT = 0; a.ledge = a.wall; a.y = b[2] - 2.0; a.vx = a.vy = 0; return finish(a, K); }
    }
    a.vy -= G * dt; if (facing && a.vy < -3) a.vy = -3;   // resbala por la pared
    const prev = a.wall, v0 = a.vx; let nx = moveX(a, K, a.x + a.vx * dt);
    if (a.wall !== null) { if (prev === null) a.vin = Math.abs(v0); if (Math.sign(a.vx) === a.wallSide) a.vx = 0; }
    a.x = nx;
    let ny = a.y + a.vy * dt; const g = gAt(K, a.x);
    if (ny <= g && a.y >= g - 0.35) { ny = g; if (a.vy < 0) a.vy = 0; a.gr = true; } else if (ny > g + 0.02 || ny < g - 0.35) a.gr = false;
    a.y = ny;
    finish(a, K);
  }
  function score(a, K) {
    let s = (a.dead ? -2 : 0) + (a.done ? 30 + (TMAX - a.tDone) * 2 : 0);
    if (K.goal.type === 'top') { const b = K.blocks[K.goal.b]; s += a.best * 3 - Math.abs(a.x - (b[0] + b[1]) / 2) * 0.15; for (let k = 0; k < K.blocks.length; k++) if (a.touched & (1 << k)) s += 1; if (K.blocks.length > 1 && a.kicks) s += 1.5; }
    else s += a.maxX;
    return s;
  }
  const label = a => a.dead ? 'dead' : a.done && a.gr ? 'idle' : a.mode === 'hang' ? 'hang' : a.mode === 'climb' ? 'climb' : a.gr ? (Math.abs(a.vx) > 0.4 ? 'run' : 'idle') : a.stepT > 0 ? 'step' : 'air';
  // vuelve a correr un cerebro solo y guarda cada cuadro (la física no tiene azar: sale igual que cuando lo hizo)
  function rollout(w, K) { const a = mkAgent(w, 0, K), f = []; for (let i = 0; i < TMAX * 30 && !a.done && !a.dead; i++) { stepA(a, K, 1 / 30); f.push([a.x, a.y, a.dir, label(a), a.vx, a.vy]); } return { f, done: a.done, t: a.t }; }

  function genStep() {
    const k = TR.k, K = TRICKS[k], S = TR.S[k]; let alive = 0;
    for (const a of S.A) { stepA(a, K, 1 / 30); if (!a.done && !a.dead) alive++; }
    S.t += 1 / 30;
    if (!alive || S.t > TMAX) genEnd();
  }
  function genEnd() {
    const k = TR.k, K = TRICKS[k], S = TR.S[k];
    if (S.show) { S.show = false; reset(k); panel(); return; }
    const sc = S.A.map((a, i) => score(a, K) + (S.fav.has(i) ? 15 : 0));
    const lo = S.A.filter(a => a.done).length;
    const r = evolve(S.pop, sc, Math.max(3, (N / 4) | 0), 0.25);
    S.pop = r.pop; S.gen++; S.best = r.bestScore; S.bestEver = Math.max(S.bestEver, r.bestScore);
    S.hist.push([S.gen, +r.bestScore.toFixed(1), lo]); if (S.hist.length > 200) S.hist.shift();
    if (S.gen <= 10 || S.gen % 5 === 0 || (lo && !S.logros)) { S.champs.push([S.gen, r.best]); if (S.champs.length > 30) S.champs.splice(1, 1); }
    if (lo && !S.logros) say('🎉 ¡Un fantasma logró «' + K.name + '» en la generación ' + S.gen + '! Ya se lo puedes pedir a tu personaje.', '#f2c14e');
    S.logros += lo; save(k); reset(k); panel();
  }

  /* ================= el lugar ================= */
  const matC = c => new T.MeshStandardMaterial({ color: c, roughness: 0.85 });
  function add(m) { m.userData.noCull = true; scene.add(m); TR.objs.push(m); return m; }
  function solid(x0, x1, y0, y1, z0, z1, col) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, m = new T.Mesh(new T.BoxGeometry(w, h, d), matC(col)); m.position.set(OX + x0 + w / 2, OY + y0 + h / 2, z0 + d / 2); m.castShadow = m.receiveShadow = true; add(m);
    const b = { min: V(OX + x0, OY + y0, z0), max: V(OX + x1, OY + y1, z1), id: 98000 + TR.bx.length, lab: 1, zona: 9, truco: 1 }; boxes.push(b); TR.bx.push(b);
  }
  function sign(text) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); g.font = 'bold 46px system-ui,sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, 512, 64);
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(10, 0.95, 1); s.position.set(OX + 6, OY + 7.4, OZ - 6); add(s);
  }
  function clearCourse() {
    for (const m of TR.objs) { scene.remove(m); try { m.geometry.dispose(); } catch (e) {} }
    for (const b of TR.bx) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); b.dead = true; }
    TR.objs = []; TR.bx = [];
  }
  function buildCourse() {
    const K = TRICKS[TR.k]; if (TR.built === TR.k) return; clearCourse(); TR.built = TR.k;
    const z0 = OZ - 7, z1 = OZ + 9.5;
    if (K.pit) { solid(-5, K.pit[0], -0.5, 0, z0, z1, 0x4a5568); solid(K.pit[0], K.pit[1], -2, -1.5, z0, z1, 0x2d3340); solid(K.pit[1], 17, -0.5, 0, z0, z1, 0x4a5568); }
    else solid(-5, 17, -0.5, 0, z0, z1, 0x4a5568);
    K.blocks.forEach((b, i) => solid(b[0], b[1], 0, b[2], z0, z1, i === K.goal.b ? 0x6d8a4e : 0x8a6b4e));
    const gx = K.goal.type === 'top' ? (K.blocks[K.goal.b][0] + K.blocks[K.goal.b][1]) / 2 : K.goal.x, gy = K.goal.type === 'top' ? K.blocks[K.goal.b][2] : 0;
    const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.2, 8), matC(0xeeeeee)); pole.position.set(OX + gx, OY + gy + 1.1, OZ - 6.4); add(pole);
    const tela = new T.Mesh(new T.PlaneGeometry(0.8, 0.5), new T.MeshBasicMaterial({ color: 0xf2c14e, side: T.DoubleSide })); tela.position.set(OX + gx + 0.4, OY + gy + 1.95, OZ - 6.4); add(tela);
    const lane = new T.Mesh(new T.PlaneGeometry(22, 1.1), new T.MeshBasicMaterial({ color: 0xff8fd8, transparent: true, opacity: 0.18, depthWrite: false })); lane.rotation.x = -Math.PI / 2; lane.position.set(OX + 6, OY + 0.015, PZ); add(lane);
    sign(K.name + ' · tu carril es el rosado');
  }

  /* ================= los fantasmas: 6 piezas por instancias, con poses automáticas ================= */
  const PARTS = [['torso', [0.34, 0.55, 0.22]], ['head', [0.24, 0.26, 0.24]], ['armL', [0.09, 0.62, 0.09]], ['armR', [0.09, 0.62, 0.09]], ['legL', [0.12, 0.82, 0.12]], ['legR', [0.12, 0.82, 0.12]]];
  const G6 = { root: new T.Object3D() }, IM = [];
  function buildGhosts() {
    if (IM.length) return;
    const piv = { torso: [0, 1.17, 0], head: [0, 1.6, 0], armL: [0, 1.4, 0.21], armR: [0, 1.4, -0.21], legL: [0, 0.88, 0.09], legR: [0, 0.88, -0.09] };
    for (const [n, s] of PARTS) {
      const g = new T.BoxGeometry(...s); if (n !== 'torso' && n !== 'head') g.translate(0, -s[1] / 2 + 0.03, 0);
      const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.9 }), N); m.castShadow = true; m.frustumCulled = false; m.userData.noCull = true;
      for (let i = 0; i < N; i++) m.setColorAt(i, new T.Color(0x9fb4c8));
      scene.add(m); IM.push(m); TR.meshes.push(m);
      const o = new T.Object3D(); o.position.set(...piv[n]); G6.root.add(o); G6[n] = o;
    }
  }
  const POSES = {   // piernas, brazos (+ = hacia adelante), inclinación del cuerpo
    idle: [0.05, -0.05, 0.12, -0.12, 0], air: [1.0, -0.25, 2.5, 2.2, 0.1], fall: [0.45, 0.05, 1.4, 1.1, 0],
    step: [1.5, -0.35, 2.9, 2.6, -0.1], hang: [0.3, 0.12, 3.05, 3.05, 0], climb: [1.6, 0.25, 1.7, 1.9, 0.75], dead: [0.2, -0.2, 0.4, -0.3, -1.4]
  };
  const _c = new T.Color();
  function poseOf(a) {
    const l = label(a);
    if (l === 'run') { const s = Math.sin(a.ph * Math.PI); return [0.95 * s, -0.95 * s, -0.8 * s, 0.8 * s, 0.25]; }
    if (l === 'air') return a.vy > 0 ? POSES.air : POSES.fall;
    return POSES[l] || POSES.idle;
  }
  function drawGhosts(S) {
    if (!IM.length) return;
    let bi = -1, bs = -1e9; S.A.forEach((a, i) => { const s = a.best * 3 + a.maxX + (a.done ? 50 : 0); if (s > bs) { bs = s; bi = i; } });
    for (let i = 0; i < N; i++) {
      const a = S.A[i];
      if (!a) { for (const m of IM) { G6.root.position.set(0, -999, 0); G6.root.updateMatrixWorld(true); m.setMatrixAt(i, G6.root.matrixWorld); } continue; }
      const p = poseOf(a); a.pose = a.pose || p.slice(); for (let k = 0; k < 5; k++) a.pose[k] += (p[k] - a.pose[k]) * 0.35;
      const lz = OZ + (i - (N - 1) / 2) * 0.8, hangX = a.mode === 'hang' ? -a.dir * 0.05 : 0;
      G6.root.position.set(OX + a.x + hangX, OY + a.y + (a.dead ? -0.7 : 0), lz); G6.root.rotation.set(0, a.dir > 0 ? 0 : Math.PI, -a.pose[4]);
      G6.legL.rotation.z = a.pose[0]; G6.legR.rotation.z = a.pose[1]; G6.armL.rotation.z = a.pose[2]; G6.armR.rotation.z = a.pose[3];
      G6.root.updateMatrixWorld(true);
      if (S.fav.has(i)) _c.set(0xff5fc8); else if (a.done) _c.set(0xf2c14e); else if (S.show) { const q = S.A.length > 1 ? i / (S.A.length - 1) : 1; _c.setRGB(1 - 0.45 * q, 0.42 + 0.5 * q, 0.42 + 0.58 * q); } else _c.set(i === bi ? 0x8fe9ff : 0x9fb4c8);
      IM.forEach((m, k) => { m.setMatrixAt(i, G6[PARTS[k][0]].matrixWorld); m.setColorAt(i, _c); });
    }
    for (const m of IM) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  /* ================= tu personaje repite lo que aprendió el campeón ================= */
  const MAP = { run: 'run', idle: 'idle', air: 'air', step: 'wallclimb', hang: 'wallclimb', climb: 'wallclimb', dead: 'air' };
  function playChamp() {
    const S = state(TR.k), K = TRICKS[TR.k], w = S.champs.length ? S.champs[S.champs.length - 1][1] : S.pop[0];
    const r = rollout(w, K); if (!r.f.length) return;
    go(true); TR.play = { f: r.f, t: 0, z: PZ, hold: 0 };
    say(r.done ? '▶ Tu personaje hace «' + K.name + '» como lo aprendió el campeón (' + r.t.toFixed(1) + ' s)' : '▶ El campeón todavía no lo logra: así lo intenta por ahora', r.done ? '#f2c14e' : '#9fe0ff');
  }
  function playTick(dt) {
    const P = TR.play; P.t += dt; const fi = P.t * 30, i = Math.min(P.f.length - 1, fi | 0), j = Math.min(P.f.length - 1, i + 1), u = Math.min(1, fi - (fi | 0));
    const a = P.f[i], b = P.f[j];
    pl.pos.set(OX + a[0] + (b[0] - a[0]) * u, OY + a[1] + (b[1] - a[1]) * u, P.z); pl.vel.set(a[4], a[5], 0);
    pl.face = a[2] > 0 ? Math.PI / 2 : -Math.PI / 2; pl.ground = a[3] === 'run' || a[3] === 'idle';
    const st = MAP[a[3]] || 'air'; if (pl.state !== st) setState(st);
    if (i >= P.f.length - 1) { P.hold += dt; if (P.hold > 0.8) { TR.play = null; pl.vel.set(0, 0, 0); pl.ground = true; setState('idle'); } }
  }
  try { const _upd = update; update = function (dt) { if (TR.play) { try { playTick(dt); } catch (e) { TR.play = null; console.warn('[trucos] repetir', e); } return; } return _upd.apply(this, arguments); }; }
  catch (e) { console.warn('[trucos] no pude tomar el control del personaje', e); }

  /* ================= cada cuadro ================= */
  function near() { try { return Math.abs(pl.pos.x - (OX + 6)) < 26 && Math.abs(pl.pos.z - OZ) < 20 && Math.abs(pl.pos.y - OY) < 15; } catch (e) { return false; } }
  function tick(dt) {
    if (!TR.built) return;
    TR.here = near(); if (!TR.here && !TR.always) return;
    const S = state(TR.k);
    if (!TR.pause) { const t0 = performance.now(), budget = isTouch ? 5 : 8, n = TR.speed === 20 ? 9999 : Math.round(TR.speed * Math.max(1, dt * 30)); for (let i = 0; i < n; i++) { genStep(); if (performance.now() - t0 > budget) break; } }
    if (TR.here) { for (const m of TR.meshes.concat(TR.objs)) if (!m.parent) scene.add(m); drawGhosts(TR.S[TR.k]); }
    TR.pT = (TR.pT || 0) - dt; if (TR.pT <= 0 && TR.here) { TR.pT = 0.5; live(); }
  }

  /* ================= pantalla ================= */
  const css = document.createElement('style');
  css.textContent = '#trBtn{position:fixed;z-index:40;right:calc(env(safe-area-inset-right,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 164px);width:46px;height:46px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(20,18,30,.72);color:#fff;font-size:22px}' +
    '#trPan{position:fixed;z-index:41;right:calc(env(safe-area-inset-right,0px) + 64px);top:calc(env(safe-area-inset-top,0px) + 60px);width:min(340px,80vw);max-height:72vh;overflow:auto;padding:12px;border-radius:16px;background:rgba(20,18,30,.92);color:#f1ebe2;font:13px/1.35 system-ui,sans-serif;border:1px solid rgba(255,255,255,.18)}' +
    '#trPan[hidden]{display:none}#trPan h4{margin:8px 0 4px;font-size:14px}#trPan button{margin:2px 3px 2px 0;padding:6px 9px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:inherit;font:inherit}#trPan button.on{border-color:#f2c14e;color:#f2c14e}#trPan button.big{display:block;width:100%;margin:6px 0;padding:9px;background:rgba(242,193,78,.16);border-color:#f2c14e}';
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'trBtn'; btn.type = 'button'; btn.textContent = '🤸'; btn.title = 'Taller de trucos'; document.body.appendChild(btn);
  /* 18 dic 2026 · 🧠 y 🤸 no van a una altura fija (quedaban tapados por la columna de arriba): forman una segunda columna
     a la izquierda de la columna del medio (🎯 🗺 🧪 🌦), a su misma altura, en cualquier pantalla. */
  function ubicar() {
    const mine = [document.getElementById('iaBtn'), btn].filter(Boolean), W = innerWidth, H = innerHeight;
    let top = Infinity, left = W;
    for (const el of document.body.querySelectorAll('button,a,div')) {
      if (mine.includes(el) || el.id === 'iaPan' || el.id === 'trPan') continue;
      const r = el.getBoundingClientRect(); if (r.width < 30 || r.width > 90 || r.height < 30 || r.height > 90 || r.right < W - 70) continue;
      const cs = getComputedStyle(el); if (cs.position !== 'fixed' && cs.position !== 'absolute' || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
      left = Math.min(left, r.left);
      if (r.top > H * 0.3 && r.top < H * 0.7) top = Math.min(top, r.top);   // la columna del medio
    }
    if (!isFinite(top)) top = H * 0.41;
    const right = Math.max(10, W - left + 8);
    mine.forEach((el, i) => { el.style.top = (top + i * 54) + 'px'; el.style.right = right + 'px'; });
  }
  ubicar(); addEventListener('resize', () => setTimeout(ubicar, 150)); setInterval(ubicar, 2000);
  const pan = document.createElement('div'); pan.id = 'trPan'; pan.hidden = true; document.body.appendChild(pan);
  btn.addEventListener('click', () => { pan.hidden = !pan.hidden; if (!pan.hidden) { const o = document.getElementById('iaPan'); if (o) o.hidden = true; } panel(); try { canvas.focus(); } catch (e) {} });
  function go(quiet) {
    buildGhosts(); buildCourse(); state(TR.k);
    try { pl.pos.set(OX - 3, OY + 0.05, PZ); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = Math.PI / 2; setState('idle'); } catch (e) {}
    try { cam.cur.set(pl.pos.x, pl.pos.y + 1.5, pl.pos.z); cam.yaw = -0.8; cam.pitch = 0.22; } catch (e) {}   // en diagonal: mira hacia la pared, con tu carril y los fantasmas delante
    if (!quiet) say('🎯 Taller de trucos: ' + TRICKS[TR.k].name, '#9fe0ff');
  }
  const graph = (H, k) => { if (H.length < 2) return ''; const c = document.createElement('canvas'); c.width = 300; c.height = 46; const g = c.getContext('2d'); const vs = H.map(h => h[1]), mx = Math.max(...vs), mn = Math.min(...vs);
    g.strokeStyle = k; g.lineWidth = 2; g.beginPath(); H.forEach((h, i) => { const x = i / (H.length - 1) * 296 + 2, y = 44 - (h[1] - mn) / (mx - mn || 1) * 40; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    g.fillStyle = '#f2c14e'; H.forEach((h, i) => { if (h[2]) g.fillRect(i / (H.length - 1) * 296, 0, 2, 4); }); return '<img alt="" src="' + c.toDataURL() + '" style="width:100%;height:46px">'; };
  function live() {
    const e = document.getElementById('trLv'); if (!e) return; const S = TR.S[TR.k]; if (!S) return;
    const vivos = S.A.filter(a => !a.done && !a.dead).length, lo = S.A.filter(a => a.done).length;
    e.textContent = (S.show ? '🏁 Carrera de campeones' : 'Generación ' + (S.gen + 1) + ' practicando') + ' · ' + S.t.toFixed(1) + ' s · intentando ' + vivos + ' · lo lograron ' + lo;
  }
  function panel() {
    if (pan.hidden) return;
    const S = state(TR.k), K = TRICKS[TR.k], c = S.champs.slice(-N);
    const sp = v => '<button data-a="sp" data-v="' + v + '" class="' + (TR.speed === v ? 'on' : '') + '">×' + v + '</button>';
    pan.innerHTML = '<b>🎯 Taller de trucos</b><div style="opacity:.8">Elige un truco. Sus fantasmas lo practican: al principio no saben nada y aprenden por prueba y error. La IA decide qué hacer y cuándo; las poses salen solas.</div>' +
      '<h4>1 · El truco</h4>' + KEYS.map(k => '<button data-a="k" data-v="' + k + '" class="' + (TR.k === k ? 'on' : '') + '">' + TRICKS[k].name + '</button>').join('') +
      '<div style="opacity:.75;margin-top:3px">' + K.tip + '</div><button data-a="go" class="big">Ir a practicar</button>' +
      '<h4>2 · Mira cómo aprende</h4><div id="trLv"></div><div>Generaciones: ' + S.gen + ' · mejor puntaje ' + S.best.toFixed(1) + ' (récord ' + S.bestEver.toFixed(1) + ') · logros ' + S.logros + '</div>' + graph(S.hist, '#8fe9ff') +
      sp(1) + sp(5) + sp(20) + '<button data-a="pause">' + (TR.pause ? '▶ Seguir' : '⏸ Pausa') + '</button><button data-a="always" class="' + (TR.always ? 'on' : '') + '">Entrenar siempre</button>' +
      '<div style="margin:6px 0;padding:7px;border-radius:10px;background:rgba(255,95,200,.12)">👆 <b>Tú eliges el estilo:</b> toca al fantasma que lo hace más bonito. Se pone rosado y será padre de la próxima generación. Celeste = el que va mejor, dorado = lo logró.</div>' +
      '<h4>3 · Que lo haga tu personaje</h4>' + (c.length >= 2 ? '<button data-a="show" class="' + (S.show ? 'on' : '') + '">🏁 Carrera de campeones</button> gen ' + c[0][0] + ' → ' + c[c.length - 1][0] + ' <span style="opacity:.7">(🔴 viejos → 🔵 nuevos)</span>' : '<div style="opacity:.6">🏁 La carrera de campeones se abre desde la generación 2.</div>') +
      '<button data-a="play" class="big">▶ Que lo haga mi personaje</button><div style="opacity:.6">Tu personaje repite lo que hizo el campeón, en el carril rosado, con sus animaciones. También puedes intentarlo tú en la misma pista.</div>' +
      '<button data-a="reset" style="margin-top:8px">Olvidar este truco</button>';
    live();
  }
  pan.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
    if (a === 'k') { TR.k = v; lsSet('hm-truco-sel', v); state(v); if (TR.built) { buildCourse(); go(); } }
    if (a === 'go') go();
    if (a === 'sp') TR.speed = +v;
    if (a === 'pause') TR.pause = !TR.pause;
    if (a === 'always') { TR.always = !TR.always; if (TR.always) { buildGhosts(); buildCourse(); } }
    if (a === 'show') { const S = state(TR.k); S.show = !S.show; TR.speed = 1; TR.pause = false; reset(TR.k); if (S.show) say('🏁 Corren los campeones: de los primeros intentos a los últimos', '#8fe9ff'); }
    if (a === 'play') playChamp();
    if (a === 'reset' && confirm('¿Borrar lo que aprendieron los fantasmas en «' + TRICKS[TR.k].name + '»?')) { lsSet('hm-truco-' + TR.k, null); delete TR.S[TR.k]; state(TR.k); }
    panel(); try { canvas.focus(); } catch (er) {}
  });
  /* tocar un fantasma para elegirlo */
  const _p = V();
  function pick(cx, cy) {
    if (!TR.here || !IM.length) return false; const S = TR.S[TR.k]; if (!S) return false;
    const r = renderer.domElement.getBoundingClientRect(); let best = -1, bd = 48 * 48;
    S.A.forEach((a, i) => { if (a.dead) return; _p.set(OX + a.x, OY + a.y + 1.1, OZ + (i - (N - 1) / 2) * 0.8).project(camera); if (_p.z > 1) return; const sx = r.left + (_p.x + 1) / 2 * r.width, sy = r.top + (1 - _p.y) / 2 * r.height, d = (sx - cx) ** 2 + (sy - cy) ** 2; if (d < bd) { bd = d; best = i; } });
    if (best < 0) return false;
    if (S.fav.has(best)) S.fav.delete(best); else { S.fav.add(best); say('💗 Elegiste este fantasma: será padre de la próxima generación', '#ff8fd8'); }
    return true;
  }
  { let down = null; const dom = renderer.domElement;
    dom.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; }, true);
    dom.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 12 && performance.now() - down[2] < 450) { try { pick(e.clientX, e.clientY); } catch (er) {} } down = null; }, true); }

  self.HM_TRUCOS = { TR, TRICKS, go, panel, rollout, playChamp, state, genStep };
  const prevF = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF) prevF(dt, now); try { tick(Math.min(dt, 0.1)); } catch (e) { if (!TR.err) { TR.err = 1; console.error('trucos', e); } } };
})();
} catch (e) { console.error('67-trucos', e); }
