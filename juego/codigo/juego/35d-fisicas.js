try {   // Físicas del personaje (23 nov 2026): inercia y peso, muñeco de trapo al caer, equilibrio y empujones
/* Va encima de animate() (17 + motor 17b): primero se arma la pose del juego y después esto le suma la física.
   1) Inercia y peso: la aceleración del cuerpo (frenar, arrancar, girar, aterrizar) mueve resortes del tronco, la cabeza,
      los brazos y la cadera; la camisa se arrastra con la velocidad y flamea (HM_MANIQUI.SHU, shader de 'compartido/maniqui.js').
   2) Muñeco de trapo: si cae muy fuerte (landVy < −24 ≈ 9 m) o choca de frente contra algo corriendo rápido, el cuerpo pasa a
      partículas con gravedad, rebote y roce (verlet, 15 puntos unidos por barras); cuando se queda quieto se levanta solo.
   3) Equilibrio: en vigas y postes angostos abre los brazos y se tambalea; al llegar despacio a un borde alto se tambalea
      con los brazos dando vueltas; un empujón (o un choque mediano) lo hace trastabillar y dar pasos para no caerse.
   Botones en la pista: 🪂 Lanzar (para probar el trapo), 👊 Empujar, ⚙ (encender o apagar cada física; se guarda en hm-fis). */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const CFG = { in: true, rag: true, eq: true };
  try { Object.assign(CFG, JSON.parse(localStorage.getItem('hm-fis') || '{}')); } catch (e) {}
  const saveCfg = () => { try { localStorage.setItem('hm-fis', JSON.stringify(CFG)); } catch (e) {} };
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const SH = self.HM_MANIQUI && HM_MANIQUI.SHU;
  const JOINTS = [root, pelvis, spine, spine2, chest, neck, head, armL.clav, armL.sh, armL.el, armL.wr, armR.clav, armR.sh, armR.el, armR.wr, legL.hip, legL.kn, legL.an, legR.hip, legR.kn, legR.an].filter(Boolean);
  if (armL.fg) JOINTS.push(armL.fg, armR.fg); if (legL.toe) JOINTS.push(legL.toe, legR.toe);
  const BUSY = new Set(['climb', 'wallrun', 'wallclimb', 'anclado', 'colgado', 'roll', 'dodge', 'slide']);

  /* ---------- resortes ---------- */
  const SP = {};
  const spring = (k, tgt, w, z, dt) => { const s = SP[k] || (SP[k] = { x: 0, v: 0 }); const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;   // resorte hacia tgt (frecuencia w, amortiguación z)
    for (let i = 0; i < n; i++) { s.v += (w * w * (tgt - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; } return s.x; };
  const kick = (k, v) => { const s = SP[k] || (SP[k] = { x: 0, v: 0 }); s.v += v; };
  const M = { pv: V(), a: V(), hs: 0, vyMin: 0, wasG: true, bal: { x: 0, z: 0 }, edgeT: 0, edgeCd: 0, stag: 0, wind: V(), t: 0, pushN: 0, pushT: 0 };

  /* ---------- suelo y cajas ---------- */
  function floorAt(x, z, y) { let h = -50; for (const b of boxes) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y + 0.35 && b.max.y > h) h = b.max.y; return h; }
  function boxUnder() { let best = null, h = -50; for (const b of boxes) if (b.id && pl.pos.x > b.min.x - 0.05 && pl.pos.x < b.max.x + 0.05 && pl.pos.z > b.min.z - 0.05 && pl.pos.z < b.max.z + 0.05 && Math.abs(b.max.y - pl.pos.y) < 0.12 && b.max.y > h) { h = b.max.y; best = b; } return best; }

  /* ---------- 2) muñeco de trapo ---------- */
  const R = { on: false, t: 0, still: 0, blend: 0, P: [], L: [], E0: null, rest: 0, floor: 0 };
  const PN = ['pel', 'chest', 'head', 'shL', 'elL', 'wrL', 'shR', 'elR', 'wrR', 'hipL', 'knL', 'anL', 'hipR', 'knR', 'anR'];
  const RAD = { head: 0.11, chest: 0.12, pel: 0.11, anL: 0.05, anR: 0.05, wrL: 0.045, wrR: 0.045 };
  const wp = o => { const v = V(); o.getWorldPosition(v); return v; };
  function ragStart(vel, why) {
    if (R.on || !CFG.rag) return;
    model.updateMatrixWorld(true);
    R.E0 = JOINTS.map(j => j.rotation.clone()); R.rp0 = root.position.clone();
    const src = { pel: root, chest, shL: armL.sh, elL: armL.el, wrL: armL.wr, shR: armR.sh, elR: armR.el, wrR: armR.wr, hipL: legL.hip, knL: legL.kn, anL: legL.an, hipR: legR.hip, knR: legR.kn, anR: legR.an };
    R.P = PN.map(n => { const p = n === 'head' ? head.localToWorld(V(0, 0.1, 0)) : wp(src[n]); const pr = p.clone().addScaledVector(vel, -1 / 120); return { n, p, pr, r: RAD[n] || 0.06 }; });
    const I = {}; PN.forEach((n, i) => I[n] = i);
    // giro al caer: las partes de arriba van un poco más rápido (se va de cara o de espalda según la velocidad)
    const fw = V(vel.x, 0, vel.z); if (fw.lengthSq() > 0.01) fw.normalize();
    for (const q of R.P) { const up = q.p.y - R.P[0].p.y; q.pr.addScaledVector(fw, -up * 0.04 * Math.min(1, Math.hypot(vel.x, vel.z) / 6)); q.pr.x += (Math.random() - 0.5) * 0.01; q.pr.z += (Math.random() - 0.5) * 0.01; }
    const link = (a, b, k) => R.L.push({ a: I[a], b: I[b], d: R.P[I[a]].p.distanceTo(R.P[I[b]].p), k: k || 1 });
    R.L = [];
    [['pel', 'chest'], ['chest', 'head'], ['chest', 'shL'], ['chest', 'shR'], ['shL', 'shR'], ['shL', 'elL'], ['elL', 'wrL'], ['shR', 'elR'], ['elR', 'wrR'],
      ['pel', 'hipL'], ['pel', 'hipR'], ['hipL', 'hipR'], ['hipL', 'knL'], ['knL', 'anL'], ['hipR', 'knR'], ['knR', 'anR'],
      ['hipL', 'chest'], ['hipR', 'chest'], ['shL', 'pel'], ['shR', 'pel'], ['shL', 'head', 0.6], ['shR', 'head', 0.6], ['hipL', 'shR', 0.8], ['hipR', 'shL', 0.8]].forEach(([a, b, k]) => link(a, b, k));
    // topes blandos para que codos y rodillas no se doblen del todo (distancia mínima hombro–muñeca y cadera–tobillo)
    R.MIN = [[I.shL, I.wrL, 0.28], [I.shR, I.wrR, 0.28], [I.hipL, I.anL, 0.42], [I.hipR, I.anR, 0.42]];
    R.on = true; R.t = 0; R.still = 0; R.blend = 0; R.why = why;
    try { if (self.HM_HC11) { R.pfWas = HM_HC11.PF.on; HM_HC11.PF.on = false; } } catch (e) {}
    try { sfx('land', 0.5); puff(pl.pos, 8, 0.8); } catch (e) {}
    pl.vel.set(0, 0, 0);
  }
  function ragStep(dt) {
    const G = 26, n = 2, h = dt / n;
    for (let s = 0; s < n; s++) {
      for (const q of R.P) { const v = q.p.clone().sub(q.pr).multiplyScalar(0.995); q.pr.copy(q.p); q.p.add(v); q.p.y -= G * h * h; }
      for (let it = 0; it < 7; it++) {
        for (const L of R.L) { const A = R.P[L.a].p, B = R.P[L.b].p, d = B.clone().sub(A), len = d.length() || 1e-6, f = (len - L.d) / len * 0.5 * L.k; A.addScaledVector(d, f); B.addScaledVector(d, -f); }
        for (const [a, b, m] of R.MIN) { const A = R.P[a].p, B = R.P[b].p, d = B.clone().sub(A), len = d.length() || 1e-6; if (len < m) { const f = (len - m) / len * 0.5; A.addScaledVector(d, f); B.addScaledVector(d, -f); } }
        for (const q of R.P) {
          const fl = floorAt(q.p.x, q.p.z, q.p.y + q.r) + q.r;
          if (q.p.y < fl) { q.p.y = fl; const fr = 0.12, vy = q.p.y - q.pr.y; q.pr.x += (q.p.x - q.pr.x) * fr; q.pr.z += (q.p.z - q.pr.z) * fr; if (vy < 0) q.pr.y = q.p.y + vy * 0.25; }   // roce y un pequeño rebote
          for (const b of boxes) { if (!b.id) continue; const p = q.p;   // no atravesar paredes
            if (p.x > b.min.x - q.r && p.x < b.max.x + q.r && p.z > b.min.z - q.r && p.z < b.max.z + q.r && p.y > b.min.y && p.y < b.max.y - 0.06) {
              const dx1 = p.x - (b.min.x - q.r), dx2 = (b.max.x + q.r) - p.x, dz1 = p.z - (b.min.z - q.r), dz2 = (b.max.z + q.r) - p.z, m = Math.min(dx1, dx2, dz1, dz2);
              if (m === dx1) p.x -= dx1; else if (m === dx2) p.x += dx2; else if (m === dz1) p.z -= dz1; else p.z += dz2; } }
        }
      }
    }
    let ke = 0; for (const q of R.P) ke += q.p.distanceToSquared(q.pr); ke /= R.P.length * h * h;
    R.t += dt; R.still = ke < 0.25 ? R.still + dt : 0;
    if ((R.still > 0.7 && R.t > 1.2) || R.t > 5) ragEnd();
  }
  const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _m = new T.Matrix4(), _v = V(), DOWN = V(0, -1, 0), UPV = V(0, 1, 0);
  function aim(j, target, rest) {   // gira la articulación j para que su hijo apunte al punto target (en el mundo)
    j.parent.updateWorldMatrix(true, false); j.parent.getWorldQuaternion(_q);
    const o = wp(j), d = target.clone().sub(o); if (d.lengthSq() < 1e-8) return; d.normalize().applyQuaternion(_q.clone().invert());
    j.quaternion.setFromUnitVectors(rest || DOWN, d); j.updateWorldMatrix(false, false);
  }
  function ragPose() {
    const P = {}; for (const q of R.P) P[q.n] = q.p;
    // tronco rígido: base con la cadera (izq. − der.) y la columna (pecho − pelvis)
    const up = P.chest.clone().sub(P.pel).normalize(), x = P.hipL.clone().sub(P.hipR); x.addScaledVector(up, -x.dot(up)).normalize();
    const z = V().crossVectors(x, up).normalize(); _m.makeBasis(x, up, z); _q.setFromRotationMatrix(_m);
    model.updateMatrixWorld(true); model.getWorldQuaternion(_q2); const inv = _q2.clone().invert();
    root.quaternion.copy(inv.multiply(_q)); root.position.copy(model.worldToLocal(P.pel.clone()));
    for (const j of [pelvis, spine, spine2, chest]) j.quaternion.identity();
    neck.quaternion.identity(); root.updateMatrixWorld(true);
    aim(neck, P.head, UPV); head.quaternion.identity();
    for (const [A, s] of [[armL, 'L'], [armR, 'R']]) { A.clav.quaternion.identity(); aim(A.sh, P['el' + s]); aim(A.el, P['wr' + s]); A.wr.rotation.set(0.3, 0, 0); if (A.fg) A.fg.rotation.set(0.6, 0, 0); }
    for (const [Lg, s] of [[legL, 'L'], [legR, 'R']]) { aim(Lg.hip, P['kn' + s]); aim(Lg.kn, P['an' + s]); Lg.an.rotation.set(0.35, 0, 0); if (Lg.toe) Lg.toe.rotation.set(0, 0, 0); }
  }
  function ragEnd() {
    const P0 = R.P[0].p, rw = wp(root); R.on = false; R.blend = 1;
    R.Q = JOINTS.map(j => j.quaternion.clone()); R.RP = root.position.clone();
    const fy = floorAt(P0.x, P0.z, P0.y + 0.5);
    pl.pos.set(P0.x, Math.max(fy, -14), P0.z); pl.vel.set(0, 0, 0); model.position.copy(pl.pos);
    model.updateMatrixWorld(true); R.RP = model.worldToLocal(rw);
    AN.land = 1.3;
  }

  /* ---------- 3) empujones ---------- */
  function push(dir, f) {
    if (R.on) return; f = f || 1; const d = dir.clone().setY(0); if (d.lengthSq() < 1e-4) d.set(Math.sin(pl.face), 0, Math.cos(pl.face)); d.normalize();
    const now = performance.now() / 1000; M.pushN = now - M.pushT < 1.6 ? M.pushN + 1 : 1; M.pushT = now;
    if (CFG.rag && (f > 1.8 || M.pushN >= 3)) { M.pushN = 0; ragStart(V(d.x * 7 * f, 3, d.z * 7 * f), 'empujón'); return; }
    if (!CFG.eq) { pl.vel.x += d.x * 3 * f; pl.vel.z += d.z * 3 * f; return; }
    const fx = Math.sin(pl.face), fz = Math.cos(pl.face), lf = d.x * fx + d.z * fz, ll = d.x * fz - d.z * fx;   // en el marco del cuerpo
    kick('st_x', lf * 6 * f); kick('st_z', -ll * 6 * f); M.stag = 1.1;
    pl.vel.x += d.x * 3.2 * f; pl.vel.z += d.z * 3.2 * f;   // da pasos para no caerse
    try { sfx('step', 0.2); } catch (e) {}
  }

  /* ---------- todo junto, después de la pose del juego ---------- */
  const an0 = animate;
  animate = function (dt, now) {
    if ((R.on || R.blend > 0) && R.E0) { JOINTS.forEach((j, i) => j.rotation.copy(R.E0[i])); root.position.copy(R.rp0); }   // la pose del juego parte limpia
    an0(dt, now);
    try { post(dt || 0); } catch (e) { console.error('Físicas', e); }
  };
  function post(dt) {
    if (dt <= 0) return; M.t += dt;
    const paused = !!self.HM_FIS_PAUSE;   // el Creator graba la forma original: sin físicas
    // aceleración del cuerpo (suavizada)
    const a = pl.vel.clone().sub(M.pv).multiplyScalar(1 / Math.max(dt, 1e-3)); M.pv.copy(pl.vel);
    a.x = cl(a.x, -45, 45); a.y = cl(a.y, -60, 60); a.z = cl(a.z, -45, 45); M.a.lerp(a, 1 - Math.exp(-dt * 18));
    const hs = Math.hypot(pl.vel.x, pl.vel.z), fx = Math.sin(pl.face), fz = Math.cos(pl.face);
    const aF = M.a.x * fx + M.a.z * fz, aL = M.a.x * fz - M.a.z * fx;
    // detectar caídas fuertes y choques
    if (!pl.ground) M.vyMin = Math.min(M.vyMin, pl.vel.y);
    if (!paused && !R.on && R.blend <= 0) {
      if (pl.ground && !M.wasG && M.vyMin < -24 && CFG.rag) ragStart(V(pl.vel.x, M.vyMin * 0.45, pl.vel.z), 'caída');
      else if (M.hs > 8.8 && hs < M.hs * 0.3 && (pl.state === 'run' || pl.state === 'idle' || pl.state === 'air') && CFG.rag && M.wasG === pl.ground) ragStart(M.pv0.clone().multiplyScalar(-0.3).setY(2.5), 'choque');
      else if (M.hs > 5.5 && hs < M.hs * 0.35 && (pl.state === 'run' || pl.state === 'idle') && M.wasG === pl.ground && pl.ground) push(M.pv0.clone().multiplyScalar(-1), 0.7);
    }
    if (pl.ground) M.vyMin = 0; M.wasG = pl.ground; M.hs = hs; M.pv0 = (M.pv0 || V()).copy(pl.vel);

    // muñeco de trapo
    if (R.on) { pl.vel.set(0, 0, 0); ragStep(dt); if (R.on) { ragPose(); const P0 = R.P[0].p; pl.pos.set(P0.x, Math.max(-14, floorAt(P0.x, P0.z, P0.y + 0.3)), P0.z); } shirt(dt, V(), 0.4); return; }
    if (R.blend > 0) {   // se levanta: de la pose del trapo a la del juego
      R.blend = Math.max(0, R.blend - dt / 0.9); const w = sm(R.blend);
      JOINTS.forEach((j, i) => { j.quaternion.slerp(R.Q[i], w); });
      root.position.lerp(R.RP, w);
      if (R.blend <= 0) { JOINTS.forEach((j, i) => j.rotation.copy(R.E0[i])); R.E0 = null; try { if (self.HM_HC11 && R.pfWas !== undefined) HM_HC11.PF.on = R.pfWas; } catch (e) {} }
      shirt(dt, V(), 0.2); return;
    }
    if (paused) { shirt(dt, V(), 0); return; }

    // 1) inercia y peso: el tronco, la cabeza y los brazos siguen al cuerpo con retraso
    let tP = 0, tR = 0, hP = 0, hR = 0, aS = 0, aZ = 0, dip = 0, side = 0;
    if (CFG.in) {
      const busy = BUSY.has(pl.state) || AN.flipT > 0;
      const g = busy ? 0.25 : 1;
      tP = spring('tP', cl(-aF * 0.01, -0.3, 0.35) * g, 9, 0.42, dt);           // al frenar el tronco sigue hacia adelante y vuelve (y al arrancar se queda atrás)
      tR = spring('tR', cl(aL * 0.006, -0.2, 0.2) * g, 8, 0.5, dt);             // en las curvas se va un poco hacia afuera
      hP = spring('hP', cl(-aF * 0.007, -0.22, 0.22) * g, 7, 0.3, dt);          // la cabeza llega después y oscila un poco
      hR = spring('hR', cl(aL * 0.005, -0.15, 0.15) * g, 7, 0.35, dt);
      aS = spring('aS', cl(-aF * 0.02, -0.5, 0.6) * g, 6, 0.28, dt);            // los brazos se van adelante al frenar
      aZ = spring('aZ', pl.ground ? cl((M.a.y - 25) * 0.004, 0, 0.4) : 0, 9, 0.3, dt);   // al aterrizar los brazos rebotan hacia afuera
      dip = spring('dip', pl.ground ? -cl((M.a.y - 25) * 0.0008, 0, 0.05) : 0, 13, 0.45, dt);   // la cadera se hunde un poco más y rebota
      side = spring('side', cl(-aL * 0.0012, -0.03, 0.03) * g, 8, 0.5, dt);
    }
    // 3) equilibrio
    let bx = 0, bz = 0, wind = 0;
    if (CFG.eq) {
      const sx = spring('st_x', 0, 6, 0.32, dt), sz = spring('st_z', 0, 6, 0.32, dt); bx += sx * 0.25; bz += sz * 0.25; M.stag = Math.max(0, M.stag - dt);
      wind = Math.min(1, M.stag * 1.2) * Math.min(1, Math.hypot(sx, sz) * 1.8);
      const b = pl.ground ? boxUnder() : null, narrow = b && Math.min(b.max.x - b.min.x, b.max.z - b.min.z) < 0.55 && b.max.y > 0.5;
      const nw = spring('narrow', narrow ? 1 : 0, 6, 1, dt) ;
      if (nw > 0.02) {   // viga o poste: se tambalea (ruido suave) y abre los brazos para recuperar
        const n1 = Math.sin(M.t * 2.3) * 0.6 + Math.sin(M.t * 3.7 + 1.3) * 0.4, n2 = Math.sin(M.t * 1.7 + 0.5);
        bz += nw * 0.08 * n1 * (1 - 0.5 * Math.min(1, hs / 4)); bx += nw * 0.03 * n2;
        const up = nw * (0.9 - 0.3 * Math.min(1, hs / 4));
        armL.sh.rotation.z += up; armR.sh.rotation.z -= up; armL.el.rotation.x += 0.25 * nw; armR.el.rotation.x += 0.25 * nw;
        armL.sh.rotation.z += bz * 4 * nw; armR.sh.rotation.z += bz * 4 * nw;   // un brazo sube y el otro baja contra el tambaleo
      }
      // borde alto adelante y va despacio: se tambalea con los brazos dando vueltas
      M.edgeCd = Math.max(0, M.edgeCd - dt);
      if (pl.ground && hs < 1.6 && M.edgeT <= 0 && M.edgeCd <= 0 && pl.state !== 'climb') {
        const ex = pl.pos.x + fx * 0.42, ez = pl.pos.z + fz * 0.42, ahead = floorAt(ex, ez, pl.pos.y + 0.1);
        if (pl.pos.y - ahead > 1.2) { M.edgeT = 1.4; M.edgeCd = 4; }
      }
      if (M.edgeT > 0) { M.edgeT -= dt; const e = Math.sin(Math.PI * cl(M.edgeT / 1.4, 0, 1)), w = M.t * 9;
        bx += e * (0.12 + 0.05 * Math.sin(w * 0.5));
        armL.sh.rotation.x += e * (-1.4 + 0.9 * Math.sin(w)); armR.sh.rotation.x += e * (-1.4 + 0.9 * Math.sin(w + 1.2));
        armL.sh.rotation.z += e * 0.5; armR.sh.rotation.z -= e * 0.5; head.rotation.x += e * 0.3; }
      if (wind > 0.05) { const w = M.t * 11; armL.sh.rotation.x += wind * (-0.9 + 0.7 * Math.sin(w)); armR.sh.rotation.x += wind * (-0.9 + 0.7 * Math.sin(w + 2)); armL.sh.rotation.z += wind * 0.7; armR.sh.rotation.z -= wind * 0.7; }
    }
    // sumar a la pose
    const P = tP + bx, Rr = tR + bz;
    spine.rotation.x += P * 0.35; spine2.rotation.x += P * 0.35; chest.rotation.x += P * 0.3;
    spine.rotation.z += Rr * 0.35; spine2.rotation.z += Rr * 0.35; chest.rotation.z += Rr * 0.3;
    neck.rotation.x += hP * 0.4 - P * 0.3; head.rotation.x += hP * 0.6 - P * 0.3; neck.rotation.z += hR * 0.4 - Rr * 0.3; head.rotation.z += hR * 0.6 - Rr * 0.3;
    armL.sh.rotation.x += -aS; armR.sh.rotation.x += -aS; armL.sh.rotation.z += aZ; armR.sh.rotation.z -= aZ; armL.el.rotation.x -= aS * 0.6; armR.el.rotation.x -= aS * 0.6;
    root.position.y += dip; root.position.x += side - bz * 0.15;
    shirt(dt, M.a, Math.min(1, hs / 8));
  }
  // la camisa: se arrastra contra la velocidad (con un poco de retraso) y flamea más cuanto más rápido va
  function shirt(dt, acc, sp) {
    if (!SH) return; if (!CFG.in) { SH.uWind.value.set(0, 0, 0); SH.uFlut.value = 0; return; }
    const v = pl.vel, tgt = V(-v.x * 0.0045 - acc.x * 0.0012, Math.max(-0.03, -v.y * 0.0035) - acc.y * 0.0006, -v.z * 0.0045 - acc.z * 0.0012);
    if (R.on) tgt.set(0, -0.01, 0);
    if (tgt.length() > 0.055) tgt.setLength(0.055);
    M.wind.lerp(tgt, 1 - Math.exp(-dt * 7)); SH.uWind.value.copy(M.wind);
    SH.uFlut.value = 0.002 + 0.013 * sp + (pl.ground ? 0 : 0.006); SH.uTime.value = M.t;
  }

  /* ---------- botones de prueba en la pista ---------- */
  const css = document.createElement('style');
  css.textContent = `#fisBar{position:fixed;right:max(8px,env(safe-area-inset-right));top:calc(56px + env(safe-area-inset-top,0px));z-index:70;display:flex;flex-direction:column;gap:6px;font:600 13px/1 system-ui,sans-serif}
#fisBar button{min-width:46px;min-height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(14,12,22,.78);color:#fff;font:inherit;font-size:18px}
#fisBar button:active{transform:scale(.94)}#fisCfg{display:none;position:fixed;right:64px;top:calc(56px + env(safe-area-inset-top,0px));z-index:70;background:rgba(14,12,22,.9);border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:8px;color:#fff;font:600 13px/1.2 system-ui,sans-serif}
#fisCfg.open{display:block}#fisCfg label{display:flex;gap:8px;align-items:center;padding:6px 2px}#fisCfg input{width:20px;height:20px}`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'fisBar';
  bar.innerHTML = '<button type="button" data-f="lanzar" aria-label="Lanzar hacia arriba (probar el muñeco de trapo)">🪂</button><button type="button" data-f="empujar" aria-label="Empujar">👊</button><button type="button" data-f="cfg" aria-label="Físicas">⚙</button>';
  const box = document.createElement('div'); box.id = 'fisCfg';
  const drawCfg = () => { box.innerHTML = '<b>Físicas</b>' + [['in', 'Inercia y peso (y la camisa)'], ['rag', 'Muñeco de trapo al caer'], ['eq', 'Equilibrio y empujones']].map(([k, n]) => `<label><input type="checkbox" data-k="${k}" ${CFG[k] ? 'checked' : ''}>${n}</label>`).join(''); };
  drawCfg(); document.body.appendChild(bar); document.body.appendChild(box);
  const stop = e => { e.stopPropagation(); };
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) { bar.addEventListener(ev, stop, { passive: true }); box.addEventListener(ev, stop, { passive: true }); }
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault();
    const f = b.dataset.f;
    if (f === 'lanzar' && !R.on && R.blend <= 0) { pl.vel.y = 27; pl.vel.x += Math.sin(pl.face) * 3; pl.vel.z += Math.cos(pl.face) * 3; pl.ground = false; try { setState('air'); } catch (e2) {} M.vyMin = 0; }
    if (f === 'empujar') { const a = pl.face + Math.PI + (Math.random() - 0.5) * 2.4; push(V(Math.sin(a), 0, Math.cos(a)), 1); }
    if (f === 'cfg') box.classList.toggle('open');
    b.blur();
  });
  box.addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; CFG[k] = e.target.checked; saveCfg(); if (!CFG.rag && R.on) ragEnd(); });
  // mientras está en el suelo hecho trapo, no se mueve con el control
  const prevIn = self.HM_INPUT;
  self.HM_INPUT = r => { r = prevIn ? prevIn(r) : r; if (R.on || R.blend > 0.4) { edge.jump = false; edge.slide = false; return Object.assign({}, r, { x: 0, y: 0 }); } return r; };
  self.HM_FIS = { CFG, push, rag: v => ragStart(v || V(0, -5, 0), 'prueba'), get on() { return R.on; }, M, R };
})();
} catch (e) { console.error('Físicas', e); }
