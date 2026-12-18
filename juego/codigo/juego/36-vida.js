try {   // Entrega 2 · Peso, contacto y estar vivo (25 nov 2026)
/* Va encima de animate() (17 + motor 17b + físicas 35d). Primero se arma la pose del juego, después esto la toca:
   1) Pies que tocan: quieto, cada pie se apoya en la superficie real que tiene abajo (escalón, borde, viga) con IK de dos huesos.
   2) Manos que tocan: pasando junto a una pared la mano de ese lado se apoya en ella; al frenar de frente a un muro, las dos manos
      al muro; al caer fuerte una mano toca el suelo.
   3) Mirar con intención: la cabeza (y un poco el pecho) mira hacia donde va a saltar, al borde al que se acerca, al lobo cuando
      se mueve cerca y, quieto, a cosas del lugar.
   4) Estar vivo: quieto un rato busca algo que hacer según lo que tiene cerca: apoyarse de espalda en una pared (un pie en la
      pared, brazos cruzados), sentarse en un borde alto con las piernas colgando y las manos apoyadas, o subir un pie a una caja
      baja con el brazo en la rodilla. Camina solo hasta ahí; cualquier botón o el stick lo suelta.
   5) Respiración: después de correr respira más fuerte un rato; si llegó muy cansado, se apoya con las manos en las rodillas.
   6) Al caer cerca de un borde, se tambalea (usa el tambaleo de 35d).
   Cada cosa se apaga en ⚙ Físicas (se guarda en hm-vida). Reglas: no toca nada si estás manejando al lobo, si el Creator está
   grabando la forma original (HM_FIS_PAUSE) o si está el muñeco de trapo. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const CFG = { pies: true, manos: true, mirar: true, vivo: true, resp: true };
  try { Object.assign(CFG, JSON.parse(localStorage.getItem('hm-vida') || '{}')); } catch (e) {}
  const saveCfg = () => { try { localStorage.setItem('hm-vida', JSON.stringify(CFG)); } catch (e) {} };
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const K = () => model.scale.x || 1;
  const RST = () => { try { return (self.HM_CEAPI && HM_CEAPI.REST && HM_CEAPI.REST()) || {}; } catch (e) { return {}; } };
  const wp = o => { const v = V(); o.getWorldPosition(v); return v; };
  const JS = [pelvis, spine, spine2, chest, neck, head, armL.sh, armL.el, armL.wr, armR.sh, armR.el, armR.wr, legL.hip, legL.kn, legL.an, legR.hip, legR.kn, legR.an].filter(Boolean);
  if (armL.fg) JS.push(armL.fg, armR.fg); if (legL.toe) JS.push(legL.toe, legR.toe);

  /* ---------- lo que hay cerca ---------- */
  function floorAt(x, z, y) { let h = -50; for (const b of boxes) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y + 0.35 && b.max.y > h) h = b.max.y; return h; }
  function boxUnder() { let best = null, h = -50; for (const b of boxes) if (b.id && pl.pos.x > b.min.x - 0.02 && pl.pos.x < b.max.x + 0.02 && pl.pos.z > b.min.z - 0.02 && pl.pos.z < b.max.z + 0.02 && Math.abs(b.max.y - pl.pos.y) < 0.1 && b.max.y > h) { h = b.max.y; best = b; } return best; }
  function nearWall(maxD, minTop, maxBottom) {   // la cara de caja alta más cercana (en el plano)
    let best = null; const y = pl.pos.y;
    for (const b of boxes) { if (!b.id || b.max.y < y + minTop || b.min.y > y + (maxBottom || 0.9)) continue;
      const cx = cl(pl.pos.x, b.min.x, b.max.x), cz = cl(pl.pos.z, b.min.z, b.max.z), dx = pl.pos.x - cx, dz = pl.pos.z - cz, d = Math.hypot(dx, dz);
      if (d < 1e-3 || d > maxD) continue; if (!best || d < best.d) best = { b, d, p: V(cx, y, cz), n: V(dx / d, 0, dz / d) }; }
    return best;
  }
  function ledgeNear(maxD) {   // borde de la plataforma donde estás, con caída de más de 0,8 m
    const b = boxUnder(); if (!b) return null; const y = b.max.y; let best = null;
    const E = [[V(b.min.x, y, cl(pl.pos.z, b.min.z + 0.2, b.max.z - 0.2)), V(-1, 0, 0)], [V(b.max.x, y, cl(pl.pos.z, b.min.z + 0.2, b.max.z - 0.2)), V(1, 0, 0)],
      [V(cl(pl.pos.x, b.min.x + 0.2, b.max.x - 0.2), y, b.min.z), V(0, 0, -1)], [V(cl(pl.pos.x, b.min.x + 0.2, b.max.x - 0.2), y, b.max.z), V(0, 0, 1)]];
    for (const [p, n] of E) { const d = Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z); if (d > maxD) continue;
      const o = p.clone().addScaledVector(n, 0.35); if (y - floorAt(o.x, o.z, y + 0.1) < 0.8) continue;
      if (nearWallAt(o, y)) continue; if (!best || d < best.d) best = { p, n, d, y }; }
    return best;
  }
  function nearWallAt(p, y) { for (const b of boxes) if (b.id && p.x > b.min.x - 0.1 && p.x < b.max.x + 0.1 && p.z > b.min.z - 0.1 && p.z < b.max.z + 0.1 && b.max.y > y + 0.3 && b.min.y < y + 1.5) return true; return false; }
  function lowBox(maxD) {   // caja baja (25–70 cm) para subir un pie
    let best = null; const y = pl.pos.y;
    for (const b of boxes) { if (!b.id) continue; const h = b.max.y - y; if (h < 0.22 || h > 0.72 || b.min.y > y + 0.1) continue;
      const cx = cl(pl.pos.x, b.min.x, b.max.x), cz = cl(pl.pos.z, b.min.z, b.max.z), dx = pl.pos.x - cx, dz = pl.pos.z - cz, d = Math.hypot(dx, dz);
      if (d < 1e-3 || d > maxD) continue; if (!best || d < best.d) best = { b, d, p: V(cx, b.max.y, cz), n: V(dx / d, 0, dz / d), h }; }
    return best;
  }

  /* ---------- IK de dos huesos en el mundo (conserva el giro propio de cada hueso) ---------- */
  const _q = new T.Quaternion(), _qp = new T.Quaternion();
  function rotTo(j, from, to) {
    const o = wp(j), c = from.clone().sub(o), e = to.clone().sub(o); if (c.lengthSq() < 1e-8 || e.lengthSq() < 1e-8) return;
    _q.setFromUnitVectors(c.normalize(), e.normalize()); j.parent.getWorldQuaternion(_qp);
    j.quaternion.premultiply(_qp.clone().invert().multiply(_q).multiply(_qp)); j.updateMatrixWorld(true);
  }
  function ik2(j1, j2, end, target, pole, w, keepEnd) {
    if (w <= 0.001) return; j1.updateMatrixWorld(true);
    const S0 = wp(j1), M0 = wp(j2), E0 = wp(end), L1 = S0.distanceTo(M0), L2 = M0.distanceTo(E0); if (L1 < 1e-4 || L2 < 1e-4) return;
    const q1 = j1.quaternion.clone(), q2 = j2.quaternion.clone(), qe = keepEnd ? end.getWorldQuaternion(new T.Quaternion()) : null;
    const D = target.clone().sub(S0); const d = cl(D.length(), Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.998); const dir = D.normalize();
    const ca = cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    let pp = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (pp.lengthSq() < 1e-6) pp = M0.clone().sub(S0).addScaledVector(dir, -M0.clone().sub(S0).dot(dir)); pp.normalize();
    const Mt = S0.clone().addScaledVector(dir, L1 * ca).addScaledVector(pp, L1 * sa), Tt = S0.clone().addScaledVector(dir, d);
    rotTo(j1, M0, Mt); rotTo(j2, wp(end), Tt);
    if (w < 1) { const n1 = j1.quaternion.clone(), n2 = j2.quaternion.clone(); j1.quaternion.copy(q1).slerp(n1, w); j2.quaternion.copy(q2).slerp(n2, w); j1.updateMatrixWorld(true); }
    if (qe) { end.parent.getWorldQuaternion(_qp); const want = _qp.clone().invert().multiply(qe); end.quaternion.slerp(want, w); end.updateMatrixWorld(true); }
  }
  const fwd = () => V(Math.sin(pl.face), 0, Math.cos(pl.face)), left = () => V(Math.cos(pl.face), 0, -Math.sin(pl.face));

  /* ---------- poses de reposo (valores como los del Creator, sumados al reposo del juego) ---------- */
  const MAPJ = { spX: [[spine, 'x', 0.3], [spine2, 'x', 0.35], [chest, 'x', 0.35]], spY: [[spine, 'y', 0.3], [spine2, 'y', 0.35], [chest, 'y', 0.35]], spZ: [[spine, 'z', 0.35], [spine2, 'z', 0.35], [chest, 'z', 0.3]],
    hdX: [[neck, 'x', 0.4], [head, 'x', 0.6]], hdY: [[neck, 'y', 0.4], [head, 'y', 0.6]], hdZ: [[neck, 'z', 0.4], [head, 'z', 0.6]], pelY: [[pelvis, 'y', 1]], pelZ: [[pelvis, 'z', 1]] };
  for (const [sd, A, L] of [['L', armL, legL], ['R', armR, legR]]) Object.assign(MAPJ, { ['th' + sd]: [[L.hip, 'x', 1]], ['ab' + sd]: [[L.hip, 'z', 1]], ['kn' + sd]: [[L.kn, 'x', 1]], ['ft' + sd]: [[L.an, 'x', 1]],
    ['sh' + sd]: [[A.sh, 'x', 1]], ['sz' + sd]: [[A.sh, 'z', 1]], ['el' + sd]: [[A.el, 'x', 1]], ['wr' + sd]: [[A.wr, 'x', 1]] });
  function poseTo(P, w) {
    if (w <= 0.001) return; const R = RST();
    for (const j in P) { const v = (R[j] || 0) + P[j];
      if (j === 'rootY') root.position.y += (v - root.position.y) * w; else if (j === 'rootSx') root.position.x += (v - root.position.x) * w; else if (j === 'rootZ') root.position.z += (P[j] - root.position.z) * w;
      else if (MAPJ[j]) for (const [n, ax, f] of MAPJ[j]) n.rotation[ax] += (v * f - n.rotation[ax]) * w; }
  }
  const POSE = {
    pared: { rootY: -0.03, spX: -0.1, hdX: 0.04, thL: -0.05, knL: 0.08, thR: 0.4, knR: 1.65, ftR: -0.45, abR: -0.05,
      shL: -0.55, szL: 0.5, elL: -2.05, wrL: 0.1, shR: -0.5, szR: -0.48, elR: -2.15, wrR: 0.1 },
    borde: { rootY: -0.8, spX: 0.12, hdX: 0.18, thL: -1.5, knL: 1.4, ftL: 0.25, thR: -1.45, knR: 1.55, ftR: 0.2, abL: 0.06, abR: -0.06, shL: 0.35, szL: 0.32, elL: -0.15, shR: 0.35, szR: -0.32, elR: -0.15 },
    caja: { spX: 0.38, hdX: -0.12, thL: 0.05, knL: 0.08, shL: 0.25, szL: 0.55, elL: -1.6, shR: -0.55, szR: -0.15, elR: -1.1 },
    rodillas: { rootY: -0.07, spX: 0.72, hdX: -0.45, thL: -0.38, knL: 0.55, ftL: -0.15, thR: -0.38, knR: 0.55, ftR: -0.15, shL: -0.75, shR: -0.75, elL: -0.3, elR: -0.3 } };

  /* las poses de reposo entran en la pose del juego (q) ANTES que tus animaciones del Creator (31): así lo que animes en
     «Apoyado en la pared» o «Sentado en el borde» se suma encima */
  { const hp = self.HM_POSE; self.HM_POSE = function (q) { try { const w = M.bw || 0; if (w > 0.001 && B.k && POSE[B.k]) { const R = RST(); if (R.rootY === undefined) return hp && hp.apply(this, arguments); const P0 = POSE[B.k]; for (const j in P0) if (j in q) q[j] += ((R[j] || 0) + P0[j] - q[j]) * w; } } catch (e) {} if (hp) return hp.apply(this, arguments); }; }
  /* ---------- estado ---------- */
  const M = { pv: V(), hs: 0, ex: 0, lookP: null, lookW: 0, yaw: 0, pit: 0, lkT: 2, lkPt: null, idle: 0, brT: 0, brushW: 0, brushSide: 1, wallFront: 0, landHand: 0, wasG: true, vyMin: 0, footW: 0, t: 0 };
  const B = { k: null, ph: '', t: 0, w: 0, cd: 3, pos: V(), face: 0, d: null, stick: null };
  let realMag = 0, realJump = false;
  const prevIn = self.HM_INPUT;
  self.HM_INPUT = r => {
    r = prevIn ? prevIn(r) : r; realMag = Math.hypot(r.x || 0, r.y || 0); realJump = !!(edge.jump || edge.slide);
    if (B.k && B.stick) { const s = B.stick; B.stick = null; return Object.assign({}, r, s); }
    if (B.k && (B.ph === 'turn' || B.ph === 'pose')) return Object.assign({}, r, { x: 0, y: 0 });
    return r;
  };
  const stickTo = (dx, dz, m) => { const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; return { x: (dx * rx + dz * rz) * m, y: (dx * fx + dz * fz) * m }; };
  function startB(k, d) { B.k = k; B.d = d; B.ph = 'go'; B.t = 0; B.w = 0; B.pos.copy(d.pos); B.face = d.face; }
  function endB(cd) { B.k = null; B.ph = ''; B.w = 0; B.cd = cd || 7; }

  /* ---------- todo junto, después de la pose ---------- */
  const SNAP = JS.map(() => new T.Euler()); let snapped = false; const rootP = V();
  const an0 = animate;
  animate = function (dt, now) {
    if (snapped) { JS.forEach((j, i) => j.rotation.copy(SNAP[i])); root.position.copy(rootP); snapped = false; }   // la pose del juego parte limpia
    an0(dt, now);
    try { post(dt || 0); } catch (e) { console.error('Vida', e); }
  };
  function post(dt) {
    if (dt <= 0) return; M.t += dt;
    if (self.HM_QUIEN === 'lobo' || self.HM_FIS_PAUSE || (self.HM_FIS && (HM_FIS.on || (HM_FIS.R && HM_FIS.R.blend > 0)))) { if (B.k) endB(3); return; }
    JS.forEach((j, i) => SNAP[i].copy(j.rotation)); rootP.copy(root.position); snapped = true;
    const hs = Math.hypot(pl.vel.x, pl.vel.z), k = K(), F = fwd(), Lf = left(), st = pl.state;
    // cansancio: sube corriendo rápido, baja quieto
    M.ex = cl(M.ex + (hs > 5 ? dt * 0.09 : hs > 2.5 ? dt * 0.02 : -dt * 0.07), 0, 1);
    if (!pl.ground) M.vyMin = Math.min(M.vyMin, pl.vel.y);
    const landed = pl.ground && !M.wasG; if (landed) { if (M.vyMin < -15 && CFG.manos) M.landHand = 0.5; if (CFG.vivo && self.HM_FIS && HM_FIS.CFG && HM_FIS.CFG.eq) { const o = pl.pos.clone().addScaledVector(F, 0.32); if (pl.pos.y - floorAt(o.x, o.z, pl.pos.y + 0.1) > 1 && hs < 2.5) HM_FIS.M.edgeT = 1.4; } }
    if (pl.ground) M.vyMin = 0; M.wasG = pl.ground;
    const idleNow = pl.ground && st === 'idle' && hs < 0.2 && realMag < 0.15 && !AN.atk;
    M.idle = idleNow ? M.idle + dt : 0;

    // 4) estar vivo: buscar algo que hacer
    B.cd = Math.max(0, B.cd - dt);
    if (CFG.vivo && !B.k && M.idle > 4 && B.cd <= 0 && !(AN.sitT > 0.05) && !self.HM_POSE_LOCK) {
      const op = [], W = nearWall(1.3, 1.5), Lg = ledgeNear(1.6), Bx = lowBox(1.3);
      if (W && Math.abs(W.n.y) < 0.5) op.push(['pared', { pos: W.p.clone().addScaledVector(W.n, 0.3 * k), face: Math.atan2(W.n.x, W.n.z), W }]);
      if (Lg) op.push(['borde', { pos: Lg.p.clone().addScaledVector(Lg.n, -0.32 * k), face: Math.atan2(Lg.n.x, Lg.n.z), Lg }]);
      if (Bx) op.push(['caja', { pos: Bx.p.clone().setY(pl.pos.y).addScaledVector(Bx.n, 0.42 * k), face: Math.atan2(-Bx.n.x, -Bx.n.z), Bx }]);
      if (op.length) { const [kk, d] = op[Math.floor(Math.random() * op.length)]; startB(kk, d); } else B.cd = 6;
    }
    if (M.ex > 0.85 && CFG.resp && !B.k && idleNow && M.idle > 0.3 && !self.HM_POSE_LOCK) startB('rodillas', { pos: pl.pos.clone(), face: pl.face });
    if (B.k) {
      B.t += dt; AN.idleT = 0;
      const cancel = (realMag > 0.2 || realJump) && B.ph !== 'go' ? true : (B.ph === 'go' && (realMag > 0.2 || realJump));
      if (cancel || !pl.ground || (B.ph !== 'go' && st !== 'idle')) { if (B.ph === 'pose' || B.ph === 'turn') B.ph = 'out'; else endB(5); }
      if (B.ph === 'go') { const dx = B.pos.x - pl.pos.x, dz = B.pos.z - pl.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.07 || B.k === 'rodillas') { B.ph = 'turn'; B.t = 0; } else if (B.t > 4) endB(6); else B.stick = stickTo(dx, dz, d > 0.4 ? 0.34 : 0.2); }
      if (B.ph === 'turn') { let df = B.face - pl.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
        pl.face += df * Math.min(1, dt * 7); pl.pos.x += (B.pos.x - pl.pos.x) * Math.min(1, dt * 6); pl.pos.z += (B.pos.z - pl.pos.z) * Math.min(1, dt * 6);
        if (Math.abs(df) < 0.05 && B.t > 0.15) { B.ph = 'pose'; B.t = 0; } }
      if (B.ph === 'pose') { B.w = Math.min(1, B.w + dt / 0.6); if (B.k === 'rodillas' && B.t > 2.6) B.ph = 'out'; }
      if (B.ph === 'out') { B.w = Math.max(0, B.w - dt / 0.35); if (B.w <= 0) endB(B.k === 'rodillas' ? 12 : 8); }
    }
    const bw = B.k ? sm(B.w) : 0; M.bw = bw;
    if (bw > 0) {
      if (B.k === 'borde' && B.d.Lg) { const n = B.d.Lg.n, tgtP = B.d.Lg.p.clone().addScaledVector(n, -0.14 * k); if (B.ph === 'pose') { pl.pos.x += (tgtP.x - pl.pos.x) * Math.min(1, dt * 3); pl.pos.z += (tgtP.z - pl.pos.z) * Math.min(1, dt * 3); } }
    }
    model.updateMatrixWorld(true);

    // 1) pies que tocan (quieto): cada pie a su suelo real
    const footOK = CFG.pies && !self.HM_POSE_LOCK && pl.ground && (st === 'idle' || st === 'skid') && hs < 0.6 && !(B.k === 'borde' && bw > 0.1);
    M.footW = cl(M.footW + (footOK ? dt / 0.15 : -dt / 0.12), 0, 1);
    if (M.footW > 0.01) for (const [L, sd] of [[legL, 1], [legR, -1]]) {
      if (B.k === 'caja' && sd < 0 && bw > 0.05) continue;
      if (B.k === 'pared' && sd < 0 && bw > 0.05) continue;
      const a = wp(L.an), g = floorAt(a.x, a.z, pl.pos.y + 0.45); if (g < pl.pos.y - 0.3) continue;   // pie sobre el vacío: lo deja
      const want = g + SOLE * k; if (Math.abs(want - a.y) < 0.005 || want - a.y > 0.4) continue;
      ik2(L.hip, L.kn, L.an, V(a.x, want, a.z), F.clone().add(V(0, 0.2, 0)), M.footW, true);
    }
    // pie en la caja / pie en la pared (poses)
    if (bw > 0.02 && B.k === 'caja' && B.d.Bx) { const T0 = pl.pos.clone().addScaledVector(F, 0.33 * k).addScaledVector(Lf, -0.1 * k); T0.y = B.d.Bx.p.y + SOLE * k;
      ik2(legR.hip, legR.kn, legR.an, T0, F.clone().add(V(0, 0.4, 0)), bw, true); }
    if (bw > 0.02 && B.k === 'pared' && B.d.W) { const T0 = B.d.W.p.clone().addScaledVector(B.d.W.n, 0.07 * k).addScaledVector(Lf, -0.12 * k); T0.y = pl.pos.y + 0.42 * k;
      ik2(legR.hip, legR.kn, legR.an, T0, F.clone().add(V(0, 0.3, 0)), bw, false); }

    // 2) manos que tocan
    if (CFG.manos && !self.HM_POSE_LOCK) {
      // pasando junto a una pared: la mano de ese lado se apoya
      let wantBrush = 0, Wb = null;
      if (pl.ground && (st === 'run' || st === 'idle') && hs > 1.2 && hs < 7.5 && !B.k) { Wb = nearWall(0.62 * k + 0.15, 1.3, 1.2); if (Wb && Math.abs(Wb.n.dot(F)) < 0.55) wantBrush = 1; }
      M.brushW = cl(M.brushW + (wantBrush ? dt / 0.18 : -dt / 0.25), 0, 1);
      if (Wb && wantBrush) { M.brushSide = Wb.n.dot(Lf) < 0 ? 1 : -1; M.brushP = Wb.p.clone().addScaledVector(Wb.n, 0.035 * k).addScaledVector(F, 0.22 * k); M.brushP.y = pl.pos.y + 1.28 * k; M.brushN = Wb.n.clone(); }
      if (M.brushW > 0.01 && M.brushP) { const A = M.brushSide > 0 ? armL : armR; ik2(A.sh, A.el, A.wr, M.brushP, V(0, -1, 0).addScaledVector(F, -0.6), sm(M.brushW) * 0.9, false); }
      // frenó de frente a un muro: las dos manos al muro
      if (M.hs > 3 && hs < 1 && pl.ground) { const Wf = nearWall(0.75 * k + 0.2, 1.3, 1.2); if (Wf && Wf.n.dot(F) < -0.7) { M.wallFront = 1.3; M.wfP = Wf.p.clone(); M.wfN = Wf.n.clone(); } }
      if (M.wallFront > 0) { M.wallFront = Math.max(0, M.wallFront - dt); const w = sm(Math.min(1, M.wallFront / 0.3)) * sm(Math.min(1, (1.3 - M.wallFront) / 0.12));
        if (realMag > 0.3 || st !== 'idle' && st !== 'skid') M.wallFront = 0;
        for (const [A, sd] of [[armL, 1], [armR, -1]]) { const P0 = M.wfP.clone().addScaledVector(M.wfN, 0.03 * k).addScaledVector(Lf, 0.2 * sd * k); P0.y = pl.pos.y + 1.3 * k; ik2(A.sh, A.el, A.wr, P0, V(0, -1, 0).addScaledVector(Lf, 0.4 * sd), w, false); }
        spine.rotation.x += 0.12 * w; chest.rotation.x += 0.1 * w; }
      // caída fuerte: una mano al suelo
      if (M.landHand > 0) { M.landHand = Math.max(0, M.landHand - dt); const u = 1 - M.landHand / 0.5, w = Math.sin(Math.PI * cl(u, 0, 1)); const P0 = pl.pos.clone().addScaledVector(F, 0.38 * k).addScaledVector(Lf, -0.22 * k); P0.y = floorAt(P0.x, P0.z, pl.pos.y + 0.3) + 0.03;
        if (P0.y > pl.pos.y - 0.4) ik2(armR.sh, armR.el, armR.wr, P0, V(0, 0.2, 0).addScaledVector(Lf, -0.5), w * 0.9, false); }
      // sentado en el borde: manos apoyadas al lado de la cadera
      if (bw > 0.05 && B.k === 'borde') for (const [A, sd] of [[armL, 1], [armR, -1]]) { const P0 = wp(pelvis).addScaledVector(Lf, 0.26 * sd * k).addScaledVector(F, -0.06 * k); P0.y = pl.pos.y + 0.025; ik2(A.sh, A.el, A.wr, P0, V(0, 0, 0).addScaledVector(F, -1), bw, false); }
      // pie en la caja: el brazo derecho apoyado en la rodilla
      if (bw > 0.05 && B.k === 'caja') { const P0 = wp(legR.kn).addScaledVector(F, 0.04 * k); P0.y += 0.06 * k; ik2(armR.sh, armR.el, armR.wr, P0, V(0, -1, 0).addScaledVector(Lf, -0.5), bw * 0.85, false); }
      // muy cansado: manos en las rodillas
      if (bw > 0.05 && B.k === 'rodillas') for (const [A, L, sd] of [[armL, legL, 1], [armR, legR, -1]]) { const P0 = wp(L.kn).addScaledVector(F, 0.06 * k).addScaledVector(Lf, 0.03 * sd * k); P0.y += 0.04 * k; ik2(A.sh, A.el, A.wr, P0, V(0, -0.3, 0).addScaledVector(Lf, 0.8 * sd), bw, false); }
    }
    M.hs = hs;

    // 5) respiración después de correr
    if (CFG.resp && pl.ground && hs < 1.5 && M.ex > 0.05) { const b = Math.sin(M.t * (5 + 5 * M.ex)) * M.ex; chest.rotation.x -= 0.05 * b; spine2.rotation.x -= 0.025 * b; armL.sh.rotation.z += 0.025 * b; armR.sh.rotation.z -= 0.025 * b; head.rotation.x += 0.03 * b; }

    // 3) mirar con intención
    if (CFG.mirar) {
      let P = null, w = 0;
      const J = pl.pj && pl.pj.e ? pl.pj.e : (self.HM_PK && HM_PK.S && HM_PK.S.mk && HM_PK.S.mk.e) || null;
      if (J) { P = J.clone(); w = 0.85; }
      if (!P && pl.ground && hs > 0.5 && hs < 4) { const o = pl.pos.clone().addScaledVector(F, 1.6); if (pl.pos.y - floorAt(o.x, o.z, pl.pos.y + 0.1) > 1.2) { P = o.setY(pl.pos.y - 0.6); w = 0.7; } }   // borde que se acerca
      if (!P) { try { const D = PETS.find(p => p.dog); if (D && D.g && D.g.visible && (D.speed || 0) > 1.5 && D.g.position.distanceTo(pl.pos) < 7) { P = D.g.position.clone().add(V(0, 0.4, 0)); w = 0.6; } } catch (e) {} }
      if (!P && self.HM_LOOKAT) { try { const X = self.HM_LOOKAT(); if (X) { P = X.clone(); w = 0.75; } } catch (e) {} }   // algo que pasa cerca (mariposa, pájaro, fruto que cae…)
      if (!P && M.idle > 1.5 && !(B.k && B.k !== 'borde' && B.k !== 'pared')) {   // quieto: mira cosas del lugar
        M.lkT -= dt; if (M.lkT <= 0 || !M.lkPt) { M.lkT = 2.5 + Math.random() * 3.5; const a = pl.face + (Math.random() - 0.5) * 2.6, r = 3 + Math.random() * 6; M.lkPt = V(pl.pos.x + Math.sin(a) * r, pl.pos.y + (Math.random() < 0.3 ? 3 + Math.random() * 3 : Math.random() * 1.5), pl.pos.z + Math.cos(a) * r); }
        P = M.lkPt; w = 0.55;
      }
      M.lookW += ((P ? w : 0) - M.lookW) * Math.min(1, dt * 4);
      let ty = 0, tp = 0;
      if (P) { chest.updateMatrixWorld(true); const l = chest.worldToLocal(P.clone()), n = neck.position; const dx = l.x - n.x, dy = l.y - n.y - 0.15, dz = l.z - n.z; ty = cl(Math.atan2(dx, dz), -1.15, 1.15); tp = cl(-Math.atan2(dy, Math.hypot(dx, dz)), -0.55, 0.6); if (dz < -0.2) ty = 0; }
      M.yaw += (ty - M.yaw) * Math.min(1, dt * 5); M.pit += (tp - M.pit) * Math.min(1, dt * 5);
      const lw = M.lookW; if (lw > 0.01) { chest.rotation.y += M.yaw * 0.2 * lw; neck.rotation.y += M.yaw * 0.35 * lw; head.rotation.y += M.yaw * 0.45 * lw; neck.rotation.x += M.pit * 0.4 * lw; head.rotation.x += M.pit * 0.6 * lw; }
    }
  }

  /* ---------- interruptores en ⚙ Físicas ---------- */
  function addCfg() {
    const box = document.getElementById('fisCfg'); if (!box) return setTimeout(addCfg, 800);
    if (box.querySelector('[data-v]')) return;
    const d = document.createElement('div'); d.innerHTML = '<b style="display:block;margin-top:8px">Vida</b>' + [['pies', 'Pies que tocan el suelo'], ['manos', 'Manos que tocan paredes'], ['mirar', 'Mirar con intención'], ['vivo', 'Hacer cosas quieto (apoyarse, sentarse…)'], ['resp', 'Respirar después de correr']].map(([k, n]) => `<label><input type="checkbox" data-v="${k}" ${CFG[k] ? 'checked' : ''}>${n}</label>`).join('');
    box.appendChild(d); d.addEventListener('change', e => { const k = e.target.dataset.v; if (!k) return; CFG[k] = e.target.checked; saveCfg(); if (!CFG.vivo && B.k) endB(2); });
    const mo = new MutationObserver(() => { if (!box.contains(d)) { box.appendChild(d); } }); mo.observe(box, { childList: true });
  }
  setTimeout(addCfg, 600);
  self.HM_VIDA = { CFG, M, B, start: k => { const W = nearWall(2, 1.5), Lg = ledgeNear(2.5), Bx = lowBox(2); if (k === 'pared' && W) startB('pared', { pos: W.p.clone().addScaledVector(W.n, 0.3 * K()), face: Math.atan2(W.n.x, W.n.z), W }); if (k === 'borde' && Lg) startB('borde', { pos: Lg.p.clone().addScaledVector(Lg.n, -0.32 * K()), face: Math.atan2(Lg.n.x, Lg.n.z), Lg }); if (k === 'caja' && Bx) startB('caja', { pos: Bx.p.clone().setY(pl.pos.y).addScaledVector(Bx.n, 0.42 * K()), face: Math.atan2(-Bx.n.x, -Bx.n.z), Bx }); } };
})();
} catch (e) { console.error('Vida', e); }
