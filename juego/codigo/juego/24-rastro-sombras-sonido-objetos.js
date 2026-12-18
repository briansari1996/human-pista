  /* ----- el rastro de luz: un camino tenue que guía al cachorro desde el bosque hasta la Grieta ----- */
  const TRAIL = [[-55, -55], [-51, -47], [-46, -40], [-45, -30], [-38, -28.5], [-30, -29], [-22, -26], [-16, -19], [-9, -11], [-4, -4.5], [0, 0]].map(([x, z]) => new V3(x, 0, z));
  const DOTS = [];
  for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: 0xffe2a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.scale.setScalar(0.075); scene.add(s); DOTS.push(s); }
  const WISPS = [];
  for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: 0xfff3c4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.scale.setScalar(0.09); scene.add(s); WISPS.push({ s, t: Math.random() * 6 }); }
  const CALL = { k: 0, beatT: 2, hyp: 0, wp: 1, said: 0 };
  const HUNT = { done: true };                                            // (ya no hay pelea: todos son sombra y no se atacan entre ellos)
  function callStep(dt, now) {
    const pro = S.phase === 'pup', d = Math.hypot(pup.pos.x, pup.pos.z);
    // avanza el rastro cuando el cachorro llega a cada punto
    if (pro) { const W0 = TRAIL[CALL.wp]; if (W0 && Math.hypot(W0.x - pup.pos.x, W0.z - pup.pos.z) < 3.2 && CALL.wp < TRAIL.length - 1 && LL.pass(CALL.wp)) { CALL.wp++; bell(392 + CALL.wp * 30, 0.025); } }
    const prog = CALL.wp / (TRAIL.length - 1);
    CALL.k = pro ? 0.15 + prog * 0.85 : 1;
    CALL.hyp = pro ? smooth((14 - d) / 9) : 0; LL.tick(dt, now);
    if (pro && (CALL.beatT -= dt) <= 0) { CALL.beatT = 2.4 - CALL.k; thump(0.04 + CALL.k * 0.22); }
    if (pro && CALL.wp >= 3 && CALL.said < 1 && !CALL.packTried) {
      CALL.packTried = true;
      const tall = (x, z, r) => boxes.some(b => b.id && b.max.y > 0.45 && x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r);
      const lineFree = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.5); for (let k = 0; k <= n; k++) if (tall(ax + (bx - ax) * k / n, az + (bz - az) * k / n, 0.9)) return false; return true; };
      let plan = null;
      for (const ahead of [5, 6.5, 4, 8, 3.2]) for (const flip of [1, -1]) {      // busca dónde cruzar sin atravesar nada
        if (plan) break;
        const fx = Math.sin(pup.face), fz = Math.cos(pup.face), sx = fz * flip, sz = -fx * flip;
        const ax = pup.pos.x + fx * ahead - sx * 12, az = pup.pos.z + fz * ahead - sz * 12, bx = pup.pos.x + fx * ahead + sx * 14, bz = pup.pos.z + fz * ahead + sz * 14;
        if (lineFree(ax, az, bx, bz) && lineFree(ax + fx * 2.4, az + fz * 2.4, bx + fx * 2.4, bz + fz * 2.4)) plan = { ax, az, bx, bz, fx, fz, sx, sz };
      }
      if (plan) SOMBRAS.filter(q => q.type === 'wolf').forEach((q, i) => {
        const o = i * 1.1; q.pos.set(plan.ax + plan.fx * o - plan.sx * i * 1.6, 0, plan.az + plan.fz * o - plan.sz * i * 1.6);
        q.script = { x: plan.bx + plan.fx * o, z: plan.bz + plan.fz * o, t: 16 }; q.home.set(q.script.x, 0, q.script.z); q.face = Math.atan2(plan.sx, plan.sz); q.prevFace = q.face; q.tgt = null;
      });
    }
    if (pro && CALL.wp >= 3 && CALL.said < 1) { CALL.said = 1; sayNow('Una manada de sombras cruza frente a ti. No te ven como presa: tú también eres sombra.', 4.6); }
    if (pro && CALL.wp >= 8 && CALL.said < 2) { CALL.said = 2; say('El latido se vuelve una voz. El cachorro ya no puede dejar de seguirla.', 4); }
    // puntitos en el suelo que marcan el camino hasta el siguiente tramo, encendiéndose en ola hacia adelante
    let n = 0;
    if (pro && !S.cine && S.phase === 'pupTemple') {                     // el llamado: puntitos violeta que siguen el camino hasta el niño
      const se = W.TEMPLE.seat, L = Math.hypot(se.x - pup.pos.x, se.z - pup.pos.z) || 1, way = pup.pos.z > se.z + 5, steps = Math.min(DOTS.length, way ? 15 : Math.floor(Math.min(L - 1, 20) / 1.3));
      for (let s = 1; s <= steps; s++) { const D = DOTS[n++]; let x, z;
        if (way) { z = Math.max(se.z + 3.2, pup.pos.z - s * 1.3); x = lerp(pup.pos.x, z < -4 ? W.PATHX(z) : 0, Math.min(1, s / 5)); } else { const u = s * 1.3 / L; x = lerp(pup.pos.x, se.x, u); z = lerp(pup.pos.z, se.z, u); }
        D.position.set(x, groundAt(x, z, 3.2, 0.1) + 0.12, z); D.material.color.setHex(0xc9b4ff); D.material.opacity = 0.5 * (0.45 + 0.55 * Math.max(0, Math.sin(now * 3 - n * 0.45))) * (1 - n / DOTS.length * 0.6); }
    } else if (pro && !S.cine) {
      for (const D of DOTS) D.material.color.setHex(0xffe2a0);
      let x = pup.pos.x, z = pup.pos.z;
      for (let k = CALL.wp; k < Math.min(TRAIL.length, CALL.wp + 3) && n < DOTS.length; k++) {
        const P2 = TRAIL[k], L = Math.hypot(P2.x - x, P2.z - z), steps = Math.floor(L / 1.3);
        for (let s = 1; s <= steps && n < DOTS.length; s++) { const u = s / (steps + 1), D = DOTS[n++]; D.position.set(lerp(x, P2.x, u), 0.12, lerp(z, P2.z, u)); D.material.opacity = 0.55 * (0.25 + 0.55 * CALL.k) * (0.45 + 0.55 * Math.max(0, Math.sin(now * 3 - n * 0.45))) * (1 - n / DOTS.length * 0.6); }
        x = P2.x; z = P2.z;
      }
    }
    for (; n < DOTS.length; n++) DOTS[n].material.opacity = 0;
    WISPS.forEach((w, i) => {                                            // motas que vuelan del cachorro hacia adelante por el rastro
      w.t += dt * 0.4; const u = (w.t + i / WISPS.length) % 1, T = TRAIL[Math.min(CALL.wp, TRAIL.length - 1)], on = pro && !S.cine;
      const ex = T.x - pup.pos.x, ez = T.z - pup.pos.z, el = Math.hypot(ex, ez) || 1, L = Math.min(el, 5);
      w.s.position.set(pup.pos.x + ex / el * L * u + Math.sin(u * 9 + i) * 0.35, 0.5 + Math.sin(u * Math.PI) * 0.9, pup.pos.z + ez / el * L * u + Math.cos(u * 7 + i) * 0.35);
      w.s.material.opacity = 0; w.s.visible = false;
    });
  }

  /* ----- sombras: personas y animales consumidos. Todos tienen el mismo negro que el cachorro al comienzo ----- */
  const SOMBRAS = [];
  const smokeTex = W.canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(20,8,35,.85)'); r.addColorStop(1, 'rgba(20,8,35,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const CU0 = charU();                                                   // uLight 0: todo sombra, igual que el cachorro
  const shadowMat = () => W.splitMat(0x6b6070, CU0);
  const lightMat = c => new THREE.MeshToonMaterial({ color: c, gradientMap: W.gradMap, emissive: 0x2a1f0a });
  /* andar de cuatro patas: paso, trote y galope mezclados según la velocidad, columna que se flexiona,
     cabeza que compensa el rebote, cola y orejas con resorte. Lo usan el cachorro, los ciervos y los lobos. */
  const GAIT = { walk: { off: [0.25, 0.75, 0, 0.5], duty: 0.62 }, trot: { off: [0, 0.5, 0.5, 0], duty: 0.46 }, gallop: { off: [0.58, 0.48, 0, 0.1], duty: 0.34 } };
  function legAng(u, duty, amp, fr) {
    if (u < duty) { const s = u / duty; return [lerp(-amp, amp, s), fr ? 0.04 : 0.1, 0]; }                    // apoyada: empuja hacia atrás
    const s = (u - duty) / (1 - duty), e = s * s * (3 - 2 * s), arc = Math.sin(Math.PI * s);
    return [lerp(amp, -amp * 1.08, e), arc * amp * (fr ? 1.5 : 1.25), arc * 0.9];                           // en el aire: rodilla y muñeca se doblan
  }
  function spr(R, k, target, K, C, dt) { const s = R.spg || (R.spg = {}), o = s[k] || (s[k] = { x: target, v: 0 }); const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { o.v += ((target - o.x) * K - o.v * C) * h; o.x += o.v * h; } return o.x; }
  function gaitQuad(R, A, dt, now) {
    const hs = A.hs, mv = smooth(hs / 0.6), wW = 1 - smooth((hs - 1.3) / 1.3), wG = smooth((hs - 3.9) / 1.6), wT = Math.max(0, 1 - wW - wG);
    const p = R.ph, amp = clamp(0.28 + hs * 0.11, 0.28, 0.82) * mv * (R.ampK || 1);
    R.legs.forEach((L, i) => {
      if (!L.up) return;
      let up = 0, lo = 0, curl = 0;
      for (const [G, w] of [[GAIT.walk, wW], [GAIT.trot, wT], [GAIT.gallop, wG]]) { if (w < 0.01) continue; const a = legAng((p + G.off[i]) % 1, G.duty, amp, L.fr); up += a[0] * w; lo += a[1] * w; curl += a[2] * w; }
      if (L.ru !== undefined) { if (L.fr) lo = -lo * 0.7; curl *= 0.4; }   // lobo 3D: patas cortas y manos grandes; el codo se recoge al levantar la mano
      if (A.air) { const r = A.vy > 0; up = L.fr ? (r ? -0.95 : -0.55) : (r ? 0.85 : -0.35); lo = L.fr ? (r ? 0.8 : 0.15) : (r ? -0.1 : 0.9); curl = r ? 0.6 : 0; }
      if (A.sit) { up = L.fr ? 0.15 : -1.15; lo = L.fr ? -0.05 : 1.9; curl = 0; }
      if (A.lie) { up = L.fr ? -1.3 : -1.35; lo = L.fr ? 0.2 : 2.3; curl = 0; }
      const own = L.ru !== undefined && !(A.air || A.sit || A.lie), restU = own ? L.ru : L.fr ? 0.06 : -0.16, restL = own ? L.rl : L.fr ? -0.06 : 0.32;   // el lobo 3D trae su propia postura de pie
      L.up.rotation.x = spr(R, 'u' + i, up + restU - A.land * (L.fr ? 0.25 : 0.4), 260, 24, dt);
      if (L.lo) L.lo.rotation.x = spr(R, 'l' + i, lo + restL + A.land * (L.fr ? 0.3 : 0.6), 300, 26, dt);
      if (L.paw) L.paw.rotation.x = -(L.up.rotation.x + (L.lo ? L.lo.rotation.x : 0)) * 0.8 + curl * (L.fr ? 1 : 0.7);
    });
    const tw = 2 * Math.PI * p, bob = ((wW + wT) * Math.abs(Math.sin(tw)) * 0.016 + wG * (0.5 + 0.5 * Math.sin(tw)) * 0.04) * mv;
    if (R.body) {
      R.body.position.y = R.by * (1 - A.land * 0.14 - (A.sit ? (R.sitK || 0.2) : 0) - (A.lie ? (R.lieK || 0.55) : 0) - (A.crouch || 0) * 0.22) + bob * (R.sc || 1);
      R.body.rotation.x = spr(R, 'bx', A.air ? (A.vy > 0 ? -0.1 : 0.08) : A.sit ? -0.45 : A.lie ? 0.04 : -wG * 0.06 + (A.crouch || 0) * 0.15, 90, 14, dt);
      R.body.rotation.z = spr(R, 'bz', (wW + wT) * Math.sin(tw) * 0.035 * mv - A.turn * 0.12, 80, 12, dt);
    }
    if (R.front) { R.front.rotation.x = wG * Math.sin(tw) * 0.13; R.front.rotation.y = spr(R, 'fy', A.turn * 0.3, 70, 12, dt) + Math.sin(tw) * 0.07 * mv * (1 - wG); }
    if (R.rear) { R.rear.rotation.x = -wG * Math.sin(tw) * 0.13; R.rear.rotation.y = spr(R, 'ry', -A.turn * 0.25, 70, 12, dt) - Math.sin(tw) * 0.06 * mv * (1 - wG); }
    // cuello y cabeza: compensan el rebote, miran hacia la curva y, quieto, olfatea o mira alrededor
    const idle = 1 - mv, look = Math.sin(now * 0.37 + R.seed) * 0.6 + Math.sin(now * 0.91 + R.seed * 2) * 0.25, sniff = idle * smooth(Math.sin(now * 0.23 + R.seed) * 2 - 1);
    if (R.neck) R.neck.rotation.x = spr(R, 'nx', R.nx0 + sniff * 0.55 - bob * 3 + wG * 0.12 + (A.sit ? -0.2 : 0) + (A.lie ? 0.35 : 0) + (A.headX || 0), 110, 14, dt);
    if (R.head) { R.head.rotation.x = spr(R, 'hx', R.hx0 - (R.front ? R.front.rotation.x : 0) * 0.6 + sniff * 0.35 + bob * 2, 140, 16, dt); R.head.rotation.y = spr(R, 'hy', A.turn * 0.4 + idle * look * 0.5 + (A.headY || 0), 60, 10, dt); }
    // cola: cadena con resorte (cada pieza sigue a la anterior con atraso) y ondea al moverse
    const wagF = A.wag || (hs > 0.5 ? 9 : 5), wagA = (A.wagA === undefined ? 0.18 : A.wagA) + idle * 0.05;
    R.tail.forEach((g, i) => { if (!g) return; g.rotation.y = spr(R, 'ty' + i, Math.sin(now * wagF - i * 0.75) * wagA * (0.6 + i * 0.15) - A.turn * 0.25, 120 - i * 10, 9, dt); g.rotation.x = spr(R, 'tx' + i, (i ? 0.08 : (A.air ? 0.5 : -0.1 + wG * 0.25)) + (A.tailUp || 0) * (i ? 0 : 1) - bob * 4, 90, 10, dt); });
    // orejas: se sacuden con el rebote y a veces se mueven solas
    (R.ears || []).forEach((e, i) => { if (!e) return; const fl = Math.sin(now * 0.8 + i * 2 + R.seed) > 0.97 ? 0.35 : 0; e.rotation.x = spr(R, 'e' + i, -bob * 6 + fl + (A.earsBack || 0) * 0.6, 160, 8, dt); });
  }
  function quadRig(cfg, mt) {                                            // cuadrúpedo articulado: columna en dos partes, cuello, cabeza, 3 piezas por pata, cola y orejas
    const g = new THREE.Group(); scene.add(g);
    const body = W.grp(g, 0, cfg.H, 0), front = W.grp(body, 0, 0, cfg.L * 0.3), rear = W.grp(body, 0, 0, -cfg.L * 0.3);
    W.ell(cfg.W, cfg.T, cfg.L * 0.42, mt, 0, 0.02, 0.04, front, 14, 0.02); W.ell(cfg.W * 0.92, cfg.T * 0.92, cfg.L * 0.42, mt, 0, 0.02, -0.04, rear, 14, 0.02);
    const neck = W.grp(front, 0, cfg.T * 0.4, cfg.L * 0.32); neck.rotation.x = cfg.nx;
    W.limb(cfg.nr, cfg.nl, mt, neck); neck.children[0].rotation.x = Math.PI;
    const head = W.grp(neck, 0, cfg.nl + cfg.nr, 0); head.rotation.x = -cfg.nx;
    W.ell(cfg.hr, cfg.hr * 0.9, cfg.hr * 1.1, mt, 0, 0, 0, head, 12, 0.03); W.ell(cfg.hr * 0.45, cfg.hr * 0.42, cfg.hr * cfg.snout, mt, 0, -cfg.hr * 0.2, cfg.hr * (0.6 + cfg.snout * 0.5), head, 10);
    const ears = [1, -1].map(s => { const e = W.grp(head, cfg.hr * 0.55 * s, cfg.hr * 0.7, -cfg.hr * 0.1); const c = new THREE.Mesh(new THREE.ConeGeometry(cfg.hr * 0.32, cfg.hr * cfg.ear, 4), mt); c.position.y = cfg.hr * cfg.ear * 0.45; c.scale.z = 0.55; e.add(c); e.rotation.z = -0.25 * s; return e; });
    const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => {
      const up = W.grp(f > 0 ? front : rear, cfg.W * 0.62 * s, -cfg.T * 0.35, cfg.L * 0.14 * f); W.limb(cfg.lr, cfg.ll * 0.5, mt, up);
      const lo = W.grp(up, 0, -cfg.ll * 0.55, 0); W.limb(cfg.lr * 0.75, cfg.ll * 0.42, mt, lo);
      const paw = W.grp(lo, 0, -cfg.ll * 0.5, 0); W.ell(cfg.lr * 1.1, cfg.lr * 0.6, cfg.lr * 1.5, mt, 0, -cfg.lr * 0.3, cfg.lr * 0.5, paw, 8);
      return { up, lo, paw, fr: f > 0 };
    });
    const tail = []; let par = W.grp(rear, 0, cfg.T * 0.3, -cfg.L * 0.42); par.rotation.x = cfg.tx;
    for (let i = 0; i < cfg.tn; i++) { const s = i ? W.grp(par, 0, 0, -cfg.tl) : par; W.ell(cfg.tr * (1 - i * 0.12), cfg.tr * (1 - i * 0.12), cfg.tl * 0.65, mt, 0, 0, -cfg.tl / 2, s, 8); tail.push(s); par = s; }
    return { g, body, front, rear, neck, head, ears, legs, tail, by: cfg.H, nx0: cfg.nx, hx0: -cfg.nx, seed: Math.random() * 10, ph: Math.random(), sc: cfg.H / 0.3, ampK: cfg.ampK || 1 };
  }
  const DEER = { H: 1.0, W: 0.2, T: 0.22, L: 1.1, nx: 0.75, nr: 0.07, nl: 0.42, hr: 0.11, snout: 1.6, ear: 1.1, lr: 0.045, ll: 0.95, tx: -0.3, tn: 2, tl: 0.08, tr: 0.05, ampK: 0.8 };
  const SWOLF = { H: 0.78, W: 0.24, T: 0.27, L: 1.2, nx: 0.6, nr: 0.11, nl: 0.22, hr: 0.16, snout: 1.4, ear: 0.9, lr: 0.06, ll: 0.72, tx: -2.3, tn: 5, tl: 0.11, tr: 0.07 };
  function addMarks(R, w) { const m = new THREE.Group(); R.body.add(m); m.visible = false; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.045), new THREE.MeshBasicMaterial({ color: 0xffc24a })); b.position.set((i % 2 ? 1 : -1) * w, 0.04, -0.35 + i * 0.14); b.rotation.x = 0.5; m.add(b); } return m; }
  function eyesOn(head, x, y, z, r) { const m = new THREE.MeshBasicMaterial({ color: 0xc29bff }); for (const s of [1, -1]) { W.ell(r, r * 0.7, r * 0.4, m, x * s, y, z, head, 6); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: 0xa070ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 })); gl.scale.setScalar(r * 7); gl.position.set(x * s, y, z + r); gl.userData.glow = 1; head.add(gl); } return m; }
  function makeQuad(type, x, z, R) {
    const mt = shadowMat(), cfg = type === 'deer' ? DEER : SWOLF, Q = quadRig(cfg, mt);
    if (type === 'deer') for (const s of [1, -1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.38, 5), mt); a.position.set(0.05 * s, 0.24, -0.02); a.rotation.z = -0.4 * s; Q.head.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.013, 0.2, 5), mt); b.position.set(0.12 * s, 0.34, 0.04); b.rotation.set(0.6, 0, -0.9 * s); Q.head.add(b); }
    const eyeM = eyesOn(Q.head, cfg.hr * 0.5, cfg.hr * 0.25, cfg.hr * 0.85, 0.022);
    const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false })); smoke.scale.set(2.4, 1.1, 1); smoke.position.y = 0.4; Q.g.add(smoke);
    const Sb = Object.assign(Q, { type, mt, eyeM, smoke, marks: addMarks(Q, cfg.W * 1.02), lightC: type === 'deer' ? 0xf3ead6 : 0xe9e4ee, pos: new V3(x, 0, z), home: new V3(x, 0, z), R, face: rnd() * 6.28, st: 'wander', t: rnd() * 3, tgt: null, stun: 0, kv: new V3(), sp: 0, prevFace: 0 });
    SOMBRAS.push(Sb); return Sb;
  }
  function makePerson(x, z, R) {                                         // persona: cadera, columna, cuello, hombros, codos, rodillas y tobillos
    const mt = shadowMat(), g = new THREE.Group(); scene.add(g);
    const hips = W.grp(g, 0, 0.95, 0); W.ell(0.17, 0.12, 0.12, mt, 0, 0, 0, hips, 12, 0.03);
    const spine = W.grp(hips, 0, 0.08, 0); W.ell(0.19, 0.3, 0.13, mt, 0, 0.26, 0, spine, 14, 0.03);
    const neck = W.grp(spine, 0, 0.55, 0.02); const head = W.grp(neck, 0, 0.12, 0); W.ell(0.14, 0.17, 0.15, mt, 0, 0.06, 0, head, 14, 0.04);
    const eyeM = eyesOn(head, 0.05, 0.08, 0.13, 0.022);
    const arms = [1, -1].map(s => { const sh = W.grp(spine, 0.22 * s, 0.5, 0); sh.rotation.order = 'ZXY'; W.limb(0.045, 0.26, mt, sh); const el = W.grp(sh, 0, -0.32, 0); W.limb(0.04, 0.24, mt, el); W.ell(0.045, 0.06, 0.035, mt, 0, -0.32, 0, el, 8); return { sh, el }; });
    const legs = [1, -1].map(s => { const hp = W.grp(hips, 0.1 * s, -0.05, 0); W.limb(0.06, 0.34, mt, hp); const kn = W.grp(hp, 0, -0.44, 0); W.limb(0.05, 0.34, mt, kn); const an = W.grp(kn, 0, -0.44, 0); W.ell(0.05, 0.035, 0.1, mt, 0, -0.02, 0.04, an, 8); return { hp, kn, an }; });
    const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false })); smoke.scale.set(1.6, 0.9, 1); smoke.position.y = 0.3; g.add(smoke);
    SOMBRAS.push({ type: 'person', g, hips, spine, neck, head, arms, legs, mt, eyeM, smoke, lightC: [0xe8d9bc, 0xd9c9a8, 0xeee2cc][Math.floor(rnd() * 3)], pos: new V3(x, 0, z), home: new V3(x, 0, z), R, face: rnd() * 6.28, st: 'wander', t: rnd() * 3, tgt: null, ph: rnd() * 6, stun: 0, kv: new V3(), sp: 0, seed: rnd() * 10 });
  }
  [[30, 11, 6], [37, 9, 5], [-22, -6, 5], [-29, -3, 5], [-38, -10, 5], [-45, -2, 4], [16, 18, 6], [18, -12, 5], [-8, 33, 5], [-45, 37, 5], [-52, 33, 4], [40, 37, 5], [44, 53, 4], [45, -33, 5], [57, -46, 4], [12, -50, 6], [-20, 55, 6], [62, 12, 6]].forEach(a => makePerson(...a));
  [[1, 33, 7], [8, 39, 7], [3, 43, 6], [-48, -38, 7], [-38, -58, 6], [55, 25, 7]].forEach(a => makeQuad('deer', ...a));
  [[-40, -44, 7], [-36, -42, 7], [-43, -48, 7]].forEach(a => makeQuad('wolf', ...a));      // la manada de sombra del bosque
  function poseSombra(Sb, dt, now) {
    const calm = Sb.st === 'calm', chase = Sb.st === 'chase';
    let tr = Sb.face - (Sb.prevFace === undefined ? Sb.face : Sb.prevFace); tr = Math.atan2(Math.sin(tr), Math.cos(tr)); Sb.prevFace = Sb.face;
    const turn = clamp(tr / Math.max(dt, 1e-3) * 0.25, -1, 1);
    Sb.g.position.copy(Sb.pos); Sb.g.rotation.y = Sb.face;
    if (Sb.type === 'person') {
      Sb.ph += dt * (Sb.sp * 3.3 + 0.4); const s = Math.sin(Sb.ph), c = Math.cos(Sb.ph), a = Math.min(1, Sb.sp / 1.2) * (calm ? 0.55 : 0.4), slump = calm ? 0 : 0.35;
      Sb.hips.position.y = 0.95 - Math.abs(c) * 0.025 * a - (Sb.stun > 0 ? 0.12 : 0); Sb.hips.rotation.y = s * 0.12 * a; Sb.hips.rotation.z = s * 0.05 * a;
      Sb.spine.rotation.x = slump + (chase ? 0.2 : 0) - (Sb.stun > 0 ? 0.4 : 0); Sb.spine.rotation.y = -s * 0.15 * a; Sb.spine.rotation.z = Math.sin(Sb.ph * 0.5 + Sb.seed) * (calm ? 0.02 : 0.08);
      Sb.neck.rotation.x = calm ? -0.05 : 0.3 + Math.sin(now * 0.6 + Sb.seed) * 0.15; Sb.head.rotation.y = Math.sin(now * 0.4 + Sb.seed) * 0.45; Sb.head.rotation.z = calm ? 0 : Math.sin(now * 0.9 + Sb.seed) * 0.15;
      Sb.legs.forEach((L, i) => { const sg = i ? -1 : 1, ph = s * sg; L.hp.rotation.x = -ph * a * 1.1 - (calm ? 0 : 0.1); L.kn.rotation.x = Math.max(0, c * sg) * a * 1.6 + 0.08 + (calm ? 0 : 0.15); L.an.rotation.x = -L.hp.rotation.x * 0.5 - L.kn.rotation.x * 0.6; });
      Sb.arms.forEach((A, i) => { const sg = i ? -1 : 1, reach = chase ? 1.2 : calm ? 0 : 0.35; A.sh.rotation.x = s * sg * a * 0.9 - reach; A.sh.rotation.z = sg * (calm ? 0.08 : 0.15); A.el.rotation.x = -(calm ? 0.25 : 0.55) - (chase ? 0.2 : 0) + Math.sin(now * 2 + i) * (calm ? 0 : 0.05); });
      return;
    }
    Sb.ph = (Sb.ph + dt * (0.9 + Sb.sp * (Sb.type === 'deer' ? 0.75 : 1.05))) % 1;
    gaitQuad(Sb, { hs: Sb.sp, air: false, vy: 0, land: 0, turn, crouch: Sb.stun > 0 ? 0.4 : 0, earsBack: chase ? 1 : 0, tailUp: Sb.type === 'wolf' && calm ? 0.4 : 0, wagA: Sb.type === 'wolf' && calm ? 0.3 : 0.1, headX: chase ? 0.25 : 0 }, dt, now);
  }
  /* ----- sonido: ambiente (viento, grillos, lechuza, zumbido de la Grieta), pasos, saltos, caídas y golpes ----- */
  function nz(len) { const c = AU.ctx, b = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function burstN(f, q, type, vol, len, delay, f2) {                       // ráfaga de ruido filtrado (pasos, roces, golpes)
    const c = AU.ctx; if (!c || c.state !== 'running' || vol < 0.002) return;
    try { const t0 = c.currentTime + (delay || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = AU.noiseL; fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + len); fl.Q.value = q || 0.8;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.012, len * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); s.connect(fl); fl.connect(g); g.connect(AU.fx || AU.master); s.start(t0, Math.random() * 1.5); s.stop(t0 + len + 0.02); } catch (e) {}
  }
  function tone(f, f2, vol, len, type, delay) {
    const c = AU.ctx; if (!c || c.state !== 'running' || vol < 0.002) return;
    try { const t0 = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + len); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); o.connect(g); g.connect(AU.fx || AU.master); o.start(t0); o.stop(t0 + len + 0.02); } catch (e) {}
  }
  const SND = {
    pat: (v, k) => burstN(380 + Math.random() * 260, 0.7, 'lowpass', 0.035 * v * (k || 1), 0.045),                         // pisada suave de cachorro
    pupLand: v => { burstN(170, 0.7, 'lowpass', 0.09 * v, 0.14); burstN(900, 0.6, 'bandpass', 0.025 * v, 0.1, 0.01); },
    pupPush: () => burstN(520, 0.6, 'lowpass', 0.02, 0.07),                                                                // impulso del salto (casi nada)
    breath: v => burstN(1150, 1.2, 'bandpass', 0.018 * v, 0.14),
    sniff: () => { for (let i = 0; i < 3; i++) burstN(3000, 1.5, 'highpass', 0.012, 0.05, i * 0.09); },
    whimper: () => tone(820, 1050, 0.03, 0.5, 'triangle'),
    yip: () => { tone(900, 1350, 0.05, 0.09, 'triangle'); tone(1300, 760, 0.04, 0.16, 'triangle', 0.08); },
    bonk: v => { tone(140, 60, 0.12 * v, 0.18); burstN(700, 0.7, 'lowpass', 0.05 * v, 0.1); },
    cloth: () => { burstN(1500, 0.9, 'bandpass', 0.03, 0.16, 0, 2600); burstN(620, 1, 'bandpass', 0.012, 0.18, 0.02); },
    land: v => { tone(110, 45, 0.25 * v, 0.22); burstN(900, 0.7, 'lowpass', 0.07 * v, 0.16); if (v > 0.6) burstN(2400, 0.8, 'bandpass', 0.03 * v, 0.2, 0.02); },
    knock: (type, v) => {
      if (type === 'wood') { tone(190 + Math.random() * 40, 120, 0.12 * v, 0.14); burstN(420, 2, 'bandpass', 0.08 * v, 0.08); }
      else if (type === 'metal') { tone(520, 500, 0.06 * v, 0.45); tone(1190, 1150, 0.03 * v, 0.35); burstN(300, 0.7, 'lowpass', 0.06 * v, 0.1); }
      else if (type === 'tin') { tone(1800 + Math.random() * 300, 1700, 0.04 * v, 0.2); tone(2730, 2600, 0.02 * v, 0.15); }
      else { burstN(260, 0.8, 'lowpass', 0.1 * v, 0.12); tone(95, 60, 0.05 * v, 0.1); }
    },
  };
  const AMBS = { gust: 0, crickT: 1, owlT: 14 };
  function ambInit() {
    const c = AU.ctx; if (!c || AU.wind) return;
    try {
      AU.noiseL = nz(2);
      const s = c.createBufferSource(); s.buffer = AU.noiseL; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 400; f.Q.value = 0.6;
      const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 1400;
      const g = c.createGain(); g.gain.value = 0.02; s.connect(f); f.connect(f2); f2.connect(g); g.connect(AU.amb); s.start();
      AU.wind = { f, g };
      const hg = c.createGain(); hg.gain.value = 0; hg.connect(AU.amb);
      for (const [fr, t] of [[330, 'sine'], [495.5, 'sine'], [661, 'triangle']]) { const o = c.createOscillator(); o.type = t; o.frequency.value = fr; const og = c.createGain(); og.gain.value = t === 'triangle' ? 0.25 : 0.5; o.connect(og); og.connect(hg); o.start(); }
      AU.hum = hg;
    } catch (e) {}
  }
  function ambSound(dt, now, lx, ly, lz) {
    const c = AU.ctx; if (!c || !AU.wind) return;
    const t = c.currentTime, g = 0.5 + 0.5 * Math.sin(now * 0.13) * Math.sin(now * 0.31 + 1) + 0.15 * Math.sin(now * 1.7), gust = clamp(g, 0, 1), h = clamp(ly / 8, 0, 1);
    try {
      AU.wind.f.frequency.setTargetAtTime(240 + gust * 650 + h * 250, t, 0.4);
      AU.wind.g.gain.setTargetAtTime((0.012 + gust * 0.04 + h * 0.03) * (1 - S.dawn * 0.4), t, 0.5);
      const dg = Math.hypot(lx, lz); AU.hum.gain.setTargetAtTime(0.035 / (1 + dg * 0.45) * (0.8 + 0.2 * Math.sin(now * 5)), t, 0.2);
    } catch (e) {}
    if ((AMBS.crickT -= dt) <= 0 && S.dawn < 0.7) {                      // grillos lejanos
      AMBS.crickT = 0.25 + Math.random() * 0.9; const f = 4200 + Math.random() * 1100, v = 0.004 + Math.random() * 0.004;
      for (let i = 0; i < 3; i++) tone(f, f * 0.97, v, 0.035, 'sine', i * 0.06);
    }
    if ((AMBS.owlT -= dt) <= 0 && S.dawn < 0.5) { AMBS.owlT = 18 + Math.random() * 20; tone(390, 370, 0.012, 0.35, 'sine'); tone(360, 330, 0.01, 0.55, 'sine', 0.45); }
  }

  /* ----- objetos con peso: cajas, barriles, latas y piedras que se empujan, ruedan, caen y suenan ----- */
  const PROPS = [];
  const PDEF = { crate: { r: 0.36, m: 3, roll: false, bounce: 0.12, fr: 8, snd: 'wood', hy: 0.31 }, barrel: { r: 0.32, m: 2.2, roll: false, bounce: 0.18, fr: 5, snd: 'metal', hy: 0.4 }, can: { r: 0.09, m: 0.15, roll: true, bounce: 0.45, fr: 1.3, snd: 'tin', hy: 0.08 }, rock: { r: 0.22, m: 1.4, roll: true, bounce: 0.25, fr: 2.6, snd: 'stone', hy: 0.18 } };
  const PMAT = { crate: W.worldMat(0x8a6238), barrel: W.worldMat(0x5f7a86), can: W.worldMat(0xa9b0b8), rock: W.worldMat(0x8d8579, { flat: true }) };
  function addProp(type, x, z) {
    const D = PDEF[type], geo = type === 'crate' ? new THREE.BoxGeometry(0.62, 0.62, 0.62) : type === 'barrel' ? new THREE.CylinderGeometry(0.3, 0.3, 0.8, 12) : type === 'can' ? new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10) : new THREE.DodecahedronGeometry(0.22, 0);
    const m = new THREE.Mesh(geo, PMAT[type]); m.castShadow = m.receiveShadow = true; scene.add(m); W.outline(m, type === 'can' ? 0.08 : 0.03); m.rotation.y = Math.random() * 3;
    PROPS.push({ type, D, m, pos: new V3(x, groundAt(x, z, 6, 0.2), z), vel: new V3(), ground: true, sndT: 0, ax: new V3() });
  }
  [['crate', [[-59, -41], [-58.4, -41.8], [-63.6, -44], [-48, -61.2], [-44, -46], [27.6, 9.8], [24.4, 11], [-36, -4], [-41, 43], [-47, 37.6], [-52.4, 43], [36.6, 37.2], [43, 36.8], [-30, -11]]],
   ['barrel', [[-57.6, -40.4], [-49.6, -62], [-24.2, -9.6], [-39, -2.4], [-58.4, 42.5], [-44.6, 38.6], [21, 4], [39.8, 36.6], [8.6, -16.5]]],
   ['can', [[-50, -52], [-47, -49], [-44, -42], [-41.5, -31], [-34, -27], [-22, -7], [-28, -4.8], [-35.2, -8.6], [-19.6, -3], [-43.2, 41], [-50.6, 38.4], [3, 30.5], [7.5, 31.8], [28, 4.6], [33.2, 12], [-6.5, -12.4], [12.4, -9]]],
   ['rock', [[-53, -49], [-46.2, -43.4], [-42.8, -27], [-37, -30.6], [-31.6, -26.8], [-26.2, -30.8], [-17.6, -21.4], [52, -37], [62.4, -42.6], [24.8, -45]]]
  ].forEach(([t, list]) => list.forEach(([x, z]) => addProp(t, x, z)));
  function propsStep(dt) {
    const chars = [];
    if (isPro()) chars.push({ p: pup.pos, v: pup.vel, r: 0.26, m: 1.2, who: 'pup' });
    else { chars.push({ p: pl.pos, v: pl.vel, r: 0.32, m: 2.6, who: 'kid' }); const D = wolf(); if (D && D.g.visible) chars.push({ p: D.pos, v: null, r: 0.24, m: 1.2, who: 'wolf' }); }
    for (const Sb of SOMBRAS) if (Sb.sp > 0.3 && Sb.pos.distanceTo(isPro() ? pup.pos : pl.pos) < 25) chars.push({ p: Sb.pos, v: null, r: 0.3, m: 2.5, who: 'sombra', sb: Sb });
    for (const o of PROPS) {
      const D = o.D, P0x = o.pos.x, P0z = o.pos.z; o.sndT -= dt;
      if (o.pos.distanceToSquared(isPro() ? pup.pos : pl.pos) > 1600 && o.ground && o.vel.lengthSq() < 0.01) continue;    // lejos y quieto: duerme
      o.vel.y -= 24 * dt; o.pos.addScaledVector(o.vel, dt);
      collideXZ(o.pos, D.r, o.pos.y, D.hy * 2);
      if (Math.abs(o.pos.x - P0x - o.vel.x * dt) > 1e-4) { const iv = Math.abs(o.vel.x); o.vel.x *= -D.bounce * 2; if (iv > 1.5 && o.sndT <= 0) { SND.knock(D.snd, clamp(iv / 6, 0.2, 1)); o.sndT = 0.15; } }
      if (Math.abs(o.pos.z - P0z - o.vel.z * dt) > 1e-4) { const iv = Math.abs(o.vel.z); o.vel.z *= -D.bounce * 2; if (iv > 1.5 && o.sndT <= 0) { SND.knock(D.snd, clamp(iv / 6, 0.2, 1)); o.sndT = 0.15; } }
      const g = groundAt(o.pos.x, o.pos.z, o.pos.y + 0.3, D.r * 0.7);
      o.ground = false;
      if (o.pos.y <= g) { const imp = -o.vel.y; o.pos.y = g; o.ground = true; if (imp > 1.6 && o.sndT <= 0) { SND.knock(D.snd, clamp(imp / 7, 0.2, 1)); o.sndT = 0.12; } o.vel.y = imp > 2.2 ? imp * D.bounce : 0; }
      if (o.ground) { const f = Math.exp(-D.fr * dt); o.vel.x *= f; o.vel.z *= f; }
      const rr = Math.hypot(o.pos.x, o.pos.z); if (rr > 80) { o.pos.x *= 80 / rr; o.pos.z *= 80 / rr; }
      for (const c of chars) {                                          // los personajes empujan según su peso (y el peso frena al que empuja)
        const dx = o.pos.x - c.p.x, dz = o.pos.z - c.p.z, d = Math.hypot(dx, dz), R = D.r + c.r;
        if (d >= R || d < 1e-4 || o.pos.y > c.p.y + 1.1 || o.pos.y + D.hy * 2 < c.p.y - 0.05) continue;
        const nx = dx / d, nzv = dz / d, ov = R - d, k = c.m / (c.m + D.m);
        o.pos.x += nx * ov * k; o.pos.z += nzv * ov * k;
        if (c.who === 'kid' || c.who === 'pup') { c.p.x -= nx * ov * (1 - k); c.p.z -= nzv * ov * (1 - k); }
        else if (c.who === 'wolf' || c.who === 'sombra') { c.p.x -= nx * ov * (1 - k) * 0.5; c.p.z -= nzv * ov * (1 - k) * 0.5; }
        const cv = c.v ? c.v.x * nx + c.v.z * nzv : (c.sb ? c.sb.sp : 1.5);
        if (cv > 0) {
          o.vel.x += nx * cv * k * 1.15 * dt * 20 * 0.06 + nx * cv * k * 0.4; o.vel.z += nzv * cv * k * 1.15 * dt * 20 * 0.06 + nzv * cv * k * 0.4;
          if (c.v && (c.who === 'kid' || c.who === 'pup')) { const slow = (1 - k) * 0.5; c.v.x -= nx * cv * slow; c.v.z -= nzv * cv * slow; }
          if (D.m < 0.5 && cv > 2.5) o.vel.y = Math.max(o.vel.y, 1.2 + Math.random());                  // las latas saltan al patearlas
          if (o.sndT <= 0 && cv > 2) { SND.knock(D.snd, clamp(cv / 7, 0.15, 0.8)); o.sndT = 0.25; }
        }
      }
      const hv = Math.hypot(o.vel.x, o.vel.z);
      if (D.roll && hv > 0.02) { o.ax.set(o.vel.z / hv, 0, -o.vel.x / hv); o.m.rotateOnWorldAxis(o.ax, hv * dt / D.r); }
      else if (!D.roll && hv > 0.4) o.m.rotation.y += hv * dt * 0.15;
      o.m.position.set(o.pos.x, o.pos.y + D.hy, o.pos.z);
    }
    for (let i = 0; i < PROPS.length; i++) for (let j = i + 1; j < PROPS.length; j++) {          // entre ellos
      const a = PROPS[i], b = PROPS[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, R = a.D.r + b.D.r;
      if (Math.abs(dx) > R || Math.abs(dz) > R || Math.abs(a.pos.y - b.pos.y) > 0.6) continue;
      const d = Math.hypot(dx, dz); if (d >= R || d < 1e-4) continue;
      const nx = dx / d, nzv = dz / d, ov = R - d, ka = b.D.m / (a.D.m + b.D.m);
      a.pos.x -= nx * ov * ka; a.pos.z -= nzv * ov * ka; b.pos.x += nx * ov * (1 - ka); b.pos.z += nzv * ov * (1 - ka);
      const rv = (b.vel.x - a.vel.x) * nx + (b.vel.z - a.vel.z) * nzv;
      if (rv < 0) { const j2 = -1.3 * rv / (1 / a.D.m + 1 / b.D.m); a.vel.x -= j2 / a.D.m * nx; a.vel.z -= j2 / a.D.m * nzv; b.vel.x += j2 / b.D.m * nx; b.vel.z += j2 / b.D.m * nzv; if (-rv > 1.5 && a.sndT <= 0) { SND.knock((a.D.m > b.D.m ? a : b).D.snd, clamp(-rv / 6, 0.15, 0.8)); a.sndT = 0.15; } }
    }
  }
  /* ----- saltos del cachorro: calcula el borde o el otro lado del hueco al que puede llegar, y trepa con las patas si queda justo ----- */
  function pupMaxUp() { const v = pup.jumpV * (pup.boost || 1); return v * v / (2 * GRAV) + 0.18; }
  function pupPlanJump() {
    const hs = Math.hypot(pup.vel.x, pup.vel.z), fx = hs > 0.8 ? pup.vel.x / hs : Math.sin(pup.face), fz = hs > 0.8 ? pup.vel.z / hs : Math.cos(pup.face), y0 = pup.pos.y, up = pupMaxUp(), far = (1.6 + hs * 0.35) * (pup.boost || 1);
    const roomy = (x, y, z) => !boxes.some(b => b.id && b.min.y < y + 0.6 && b.max.y > y + 0.05 && x > b.min.x - 0.18 && x < b.max.x + 0.18 && z > b.min.z - 0.18 && z < b.max.z + 0.18);
    let gapAt = -1;
    for (let d = 0.35; d <= far; d += 0.2) {
      const x = pup.pos.x + fx * d, z = pup.pos.z + fz * d, top = groundAt(x, z, y0 + up - STEP, 0.12);
      if (top > y0 + 0.28) {                                             // un borde más alto al alcance: cae justo encima
        const lx = x + fx * 0.32, lz = z + fz * 0.32, ly = groundAt(lx, lz, top + 0.05 - STEP, 0.15);
        if (Math.abs(ly - top) < 0.05 && roomy(lx, top, lz)) return { x: lx, y: top, z: lz, d: d + 0.32, rise: top - y0 };
        return null;
      }
      if (top < y0 - 0.6 && gapAt < 0) gapAt = d;                          // hay un hueco: busca el otro lado
      if (gapAt >= 0 && top > y0 - 0.3 && top <= y0 + 0.28 && roomy(x + fx * 0.25, top, z + fz * 0.25)) return { x: x + fx * 0.25, y: top, z: z + fz * 0.25, d: d + 0.25, rise: top - y0 };
    }
    return null;
  }
  function pupStartArc(T) {
    const dur = clamp(0.32 + T.d * 0.07 + Math.max(0, T.rise) * 0.12, 0.34, 0.75);
    pup.arc = { fx: pup.pos.x, fy: pup.pos.y, fz: pup.pos.z, tx: T.x, ty: T.y, tz: T.z, t: 0, dur, hh: 0.35 + Math.max(0, T.rise) * 0.55 + T.d * 0.05 };
    pup.ground = false; pup.face = Math.atan2(T.x - pup.pos.x, T.z - pup.pos.z);
  }
  function pupArcStep(dt) {
    const A = pup.arc; A.t += dt; const u = Math.min(1, A.t / A.dur);
    const px = pup.pos.x, pz = pup.pos.z, py = pup.pos.y;
    pup.pos.set(lerp(A.fx, A.tx, u), lerp(A.fy, A.ty, u) + 4 * A.hh * u * (1 - u), lerp(A.fz, A.tz, u));
    pup.vel.set((pup.pos.x - px) / Math.max(dt, 1e-4), (pup.pos.y - py) / Math.max(dt, 1e-4), (pup.pos.z - pz) / Math.max(dt, 1e-4));
    if (u >= 1) { pup.arc = null; pup.ground = true; pup.land = 0.6; pup.vel.y = 0; pup.vel.x *= 0.5; pup.vel.z *= 0.5; SND.pupLand(0.5); }
  }
  /* ----- textos, objetivo y pantallas ----- */
  function hideDummy(on) {                                              // el muñeco del combate vive junto a la Arena, nunca en la Grieta
    try { FOE.g.position.copy(FOE.pos); FOE.g.rotation.y = FOE.face; FOE.g.visible = !on; FOE.ring.visible = !on; if (FOE.bar) FOE.bar.visible = !on; } catch (e) {}
  }
  hideDummy(true);
  function sayNow(text, dur) { S.sayQ.length = 0; S.sayT = 0; S.gapT = 1; say(text, dur); }               // corta la narración pendiente: lo de ahora es más importante
  function say(text, dur) { S.sayQ.push({ text, dur: dur || Math.max(3.2, text.length * 0.065) }); }
  function setObj(t) { const o = el('stObj'); if (o) { o.textContent = t; o.hidden = !t; } }
  function growZone(i, x, z, to, dur, w) { S.zoneAnim.push({ i, from: ZONES[i].z, to, t: 0, dur }); ZONES[i].x = x; ZONES[i].y = z; ZONES[i].w = w === undefined ? 1 : w; }
  const isPro = () => S.phase === 'intro' || S.phase === 'pup' || S.phase === 'pupTemple';
  function kidFrozen(dt) { AN.medT = Math.max(AN.medT, 2.6); S.kidT = (S.kidT || 0) + dt; if (S.kidT > 2.5 && !S.kidStill) { S.kidStill = true; try { AURA.parts.forEach(q => { q.life = 0; q.sp.visible = false; }); AURA.bolts.forEach(q => { q.life = 0; q.ln.visible = false; }); AURA.ball.visible = false; } catch (e) {} } return S.kidT > 2.5 ? 4 : 3; }   // el niño medita y queda inmóvil, como una estatua de sombra
  function proHide(on) {
    document.documentElement.classList.toggle('pro', on);
    try { NECK.beads.forEach(b => { if (on) { b.wasV = b.m.visible; b.m.visible = false; } else b.m.visible = b.wasV !== false; }); } catch (e) {}
    const D = wolf(); if (D) { D.g.visible = !on && D.inWorld !== false; if (D.tag) D.tag.visible = false; if (D.emo) D.emo.visible = false; }
    if (PUPG) PUPG.visible = on;
  }
  // al cargar: el niño sombra está en el templo (aún no lo ves), el cachorro despierta en el bosque oscuro
  ZONES[0].set(0, 0, 2.2, 0.35);
  pl.pos.copy(W.TEMPLE.seat); pl.vel.set(0, 0, 0); pl.face = 0; CUk.uLight.value = 0; CUw.uLight.value = 0;
  proHide(true);
  try { if (localStorage.getItem(DONE_KEY) === '1') el('stSkip').hidden = false; } catch (e) {}
  el('stStart').addEventListener('click', () => {
    audioInit(); el('stIntro').hidden = true; S.phase = 'pup';
    openShot();
    say('Bosque del norte. Un cachorro de lobo despierta cubierto de sombra; ya no recuerda a su manada.', 5);
    say('Muy lejos, algo late. Tan suave que casi no se siente.', 4);
    say('Tiene hambre y frío. Las sombras que pasan entre los árboles huelen a su madre, pero ya no lo reconocen.', 5);
    say('Frente a él aparece un rastro de luz tenue. Es lo único tibio en todo el bosque.', 4.2);
    setObj('Sigue el rastro de luz');
    { const T = TRAIL[1]; cam.yaw = Math.atan2(pup.pos.x - T.x, pup.pos.z - T.z); pup.face = Math.atan2(T.x - pup.pos.x, T.z - pup.pos.z); } cam.pitch = 0.26; S.camInit = false;
    try { canvas.focus({ preventScroll: true }); } catch (e) {}
  });
  el('stSkip').addEventListener('click', () => {
    audioInit(); el('stIntro').hidden = true; HUNT.done = true; ZONES[0].z = 3; CUw.uLight.value = 0.5; enterPlay(true);
    try { canvas.focus({ preventScroll: true }); } catch (e) {}
  });
  el('stAgain').addEventListener('click', () => location.reload());
  el('stReadX').addEventListener('click', () => { el('stRead').hidden = true; S.reading = false; try { canvas.focus({ preventScroll: true }); } catch (e) {} });
