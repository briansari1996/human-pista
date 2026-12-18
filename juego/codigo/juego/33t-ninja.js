try {   // Tanda 4 · Ninja: anclarse con energía en los pies (árboles y muros) y lanzarse con maroma hacia un objetivo
/* NIÑO
   · Árboles: al llegar en el aire a un tronco se queda pegado (energía en los pies, del color del elemento).
   · Muros: mantén apretado el salto al tocarlo («juntar energía»); si no, sigue el deslizamiento y el rebote de siempre.
   · Anclado: el punto de salto muestra a dónde irá según el stick (otro árbol o muro, una cornisa, un poste, el suelo).
       salto            → se lanza con maroma hacia ese objetivo (o, si no hay, hacia donde apunte el stick)
       stick al tronco  → trepa a saltos por el tronco; cerca de la cima sube a la copa
       deslizar         → se suelta
     La energía dura ~2,6 s; después se va resbalando despacio. Encadenar árbol → árbol no tiene límite.
   LOBO (cuando lo manejas): lo mismo con sus patas de luz: se pega a los árboles (y a los muros manteniendo salto)
   y desde ahí salta con voltereta hacia el siguiente objetivo.
   self.HM_NINJA para el Laboratorio y las pruebas. */
const NJ = (() => {
  const HOLD = 2.6, ST = { sticks: 0, leaps: 0, hops: 0, tops: 0, wolfSticks: 0, wolfLeaps: 0 };
  const _v = new V3(), UP = new V3(0, 1, 0);
  let A = null, cd = 0, lastBox = null, ghost = null;
  const isAnchor = b => b && b.id && !b.inv && !b.bush && (b.tree || (b.max.y - b.min.y > 2.2 && Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > 0.9));
  const ecol = () => { try { const N = self.HM_NINO3D, k = localStorage.getItem('hm-elem') || 'todo'; return ((N && N.ELEM && (N.ELEM[k] || N.ELEM.todo)) || [0, '#f2c14e'])[1]; } catch (e) { return '#f2c14e'; } };

  /* punto de anclaje en la cara de una caja más cercana a (px, pz), a la altura y; devuelve la posición del cuerpo (a r de la cara) */
  function facePoint(b, px, pz, y, r) {
    const qx = clamp(px, b.min.x, b.max.x), qz = clamp(pz, b.min.z, b.max.z), dx = px - qx, dz = pz - qz;
    if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4) return null;
    let n, x, z;
    if (Math.abs(dx) >= Math.abs(dz)) { n = new V3(Math.sign(dx), 0, 0); x = dx > 0 ? b.max.x : b.min.x; z = clamp(pz, b.min.z + 0.12, b.max.z - 0.12); }
    else { n = new V3(0, 0, Math.sign(dz)); z = dz > 0 ? b.max.z : b.min.z; x = clamp(px, b.min.x + 0.12, b.max.x - 0.12); }
    const yy = clamp(y, b.min.y + 0.5, b.max.y - 1.0); if (yy < b.min.y + 0.4) return null;
    return { p: new V3(x + n.x * (r + 0.08), yy, z + n.z * (r + 0.08)), n, box: b };
  }
  /* busca el mejor anclaje (árbol o muro) hacia dir desde from; except = la caja donde está */
  function findAnchor(from, dir, r, maxD, except, freeFn) {
    let best = null, bs = 1e9;
    for (const b of boxes) {
      if (!isAnchor(b) || b === except) continue;
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2; if (Math.abs(cx - from.x) > maxD + 3 || Math.abs(cz - from.z) > maxD + 3) continue;
      const F = facePoint(b, from.x, from.z, from.y + 0.5, r); if (!F) continue;
      const vx = F.p.x - from.x, vz = F.p.z - from.z, d = Math.hypot(vx, vz); if (d < 1.4 || d > maxD) continue;
      const dot = (vx * dir.x + vz * dir.z) / d; if (dot < 0.62) continue;
      if (-(vx * F.n.x + vz * F.n.z) / d < 0.35) continue;                     // la cara tiene que mirarte (no anclarse de canto)
      const dy = F.p.y - from.y; if (dy > 3.2 || dy < -4) continue;
      const sc = d * (1 + (1 - dot) * 1.5) + Math.abs(dy) * 0.3 + (b.tree ? 0 : 2.5);   // el más cercano en la dirección del stick; los árboles primero
      if (sc >= bs) continue;
      const hh = clamp(0.5 + d * 0.09 + Math.max(0, dy) * 0.55, 0.6, 2.2); let ok = true;
      if (freeFn) for (let k = 1; k < 9; k++) { const u = k / 10, y = from.y + dy * u + 4 * hh * u * (1 - u); if (!freeFn(lerp(from.x, F.p.x, u), y, lerp(from.z, F.p.z, u))) { ok = false; break; } }
      if (!ok) continue; bs = sc; best = Object.assign(F, { d, dy, hh });
    }
    return best;
  }
  const kidFree = (x, y, z) => freeAt(x, y + 0.02, z, 1.6);

  /* ---------- efectos: aro de energía pegado a la superficie bajo los pies ---------- */
  function glowMesh() {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.17, 28), new THREE.MeshBasicMaterial({ color: ecol(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.visible = false; scene.add(m); return m;
  }
  const G = { m: null, a: 0 };
  function glow(dt, now, on, p, n, y, energy) {
    if (!G.m) G.m = glowMesh();
    G.a = lerp(G.a, on ? 1 : 0, 1 - Math.exp(-dt * 10)); G.m.visible = G.a > 0.02; if (!G.m.visible) return;
    if (on) { G.m.position.set(p.x - n.x * 0.4, y, p.z - n.z * 0.4); G.m.quaternion.setFromUnitVectors(new V3(0, 0, 1), n); G.m.material.color.set(ecol()); }
    G.m.scale.setScalar(1 + 0.12 * Math.sin(now * 9)); G.m.material.opacity = G.a * (0.35 + 0.55 * energy);
  }

  /* ---------- NIÑO: anclarse ---------- */
  function stick(box, n, p, how) {
    A = { box, n: n.clone(), p: p.clone(), t: 0, y0: p.y, how }; ST.sticks++; CH.n++;
    pl.pj = null; pl.cl = null; pl.vel.set(0, 0, 0); pl.ground = false; pl.trick = true; pl.airDash = 1;
    pl.face = Math.atan2(-n.x, -n.z); pl.state = 'anclado'; pl.t = 0; AN.flipT = 0; AN.trk = null;
    try { puff(new V3(p.x - n.x * 0.35, p.y + 0.2, p.z - n.z * 0.35), 5, 0.4); sfx('step', 0.25); } catch (e) {}
    flash(box.tree ? 'Anclado al árbol' : 'Anclado al muro'); try { if (self.HM_PK) HM_PK.S.chain = (HM_PK.S.chainT > 0 ? HM_PK.S.chain : 0) + 1, HM_PK.S.chainT = 2.4; } catch (e) {}
  }
  function release(state) {
    lastBox = A ? A.box : null; A = null; cd = 0.3; pl.state = 'air'; setState(state || 'air');
  }
  // objetivo desde el anclaje según el stick (lo mismo para el punto y para el salto)
  function aimDir(wish, mag) {
    const n = A.n; let dx = n.x, dz = n.z;
    if (mag > 0.3) { const into = wish.x * -n.x + wish.z * -n.z; if (into < 0.8) { dx = wish.x; dz = wish.z; const k = dx * n.x + dz * n.z; if (k < 0) { dx -= n.x * k * 1.05; dz -= n.z * k * 1.05; } const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; } else return null; }
    return _v.set(dx, 0, dz).clone();
  }
  function planFrom(dir) {
    // 1) otro árbol o muro
    const F = findAnchor(pl.pos, dir, pl.r, 9.5, A.box, kidFree);
    if (F) return { kind: 'anc', F };
    // 2) una cornisa, un poste o el suelo (el mismo salto preciso del juego, desde el aire)
    const s0 = pl.state, v0 = pl.vel.clone(), f0 = pl.face, fl = flash;
    pl.state = 'air'; pl.pj = null; pl.vel.set(dir.x * 6.5, 0, dir.z * 6.5); flash = () => {};
    try { if (self.HM_PK) HM_PK.S.noChain = true; planPrecision(0.7); } catch (e) {}
    try { if (self.HM_PK) HM_PK.S.noChain = false; } catch (e) {}
    const J = pl.pj; pl.pj = null; pl.state = s0; pl.vel.copy(v0); pl.face = f0; flash = fl;
    return J ? { kind: 'pj', J } : null;
  }
  function leap(wish, mag) {
    const into = mag > 0.3 ? wish.x * -A.n.x + wish.z * -A.n.z : 0;
    if (into >= 0.8) {                                                           // stick hacia el tronco: trepar
      const B = A, top = B.box.max.y;
      if (top - pl.pos.y < 2.6) {                                                // cerca de la cima: sube arriba (la copa del árbol o el borde del muro)
        release('air'); pl.pos.copy(B.p);
        if (tryMantle({ box: B.box, n: B.n }, 2.7, 0.6, B.box.tree ? 'A la copa' : 'Arriba')) { ST.tops++; return; }
        stick(B.box, B.n, B.p, 'otra vez'); return;                                // no cabe arriba: sigue anclado
      }
      const ny = Math.min(B.p.y + 1.9, top - 1.0);
      if (ny > B.p.y + 0.4) { release('air'); pl.pj = { s: pl.pos.clone(), e: new V3(B.p.x, ny, B.p.z), T: 0.36, t: 0, Dy: ny - pl.pos.y, hh: 0.25, ledge: false, box: null, n: UP.clone(), anc: { box: B.box, n: B.n } }; flash('Trepar'); ST.hops++; AN.airStyle = 'leap'; return; }
      return;
    }
    if (!A) return;
    const dir = aimDir(wish, mag) || A.n.clone(), P = planFrom(dir);
    release('air'); ST.leaps++;
    if (P && P.kind === 'anc') {
      const F = P.F, T = clamp(0.42 + F.d * 0.07 + Math.max(0, F.dy) * 0.06, 0.45, 1.05);
      pl.pj = { s: pl.pos.clone(), e: F.p.clone(), T, t: 0, Dy: F.dy, hh: F.hh, ledge: false, box: null, n: UP.clone(), anc: { box: F.box, n: F.n } };
      flash(F.box.tree ? 'Salto al árbol' : 'Salto al muro');
    } else if (P) { pl.pj = P.J; flash(P.J.ledge ? 'Salto a la cornisa' : 'Salto preciso'); }
    else { pl.vel.set(dir.x * 7.2, P0j() * 0.86, dir.z * 7.2); flash('Salto ninja'); }
    pl.face = Math.atan2(dir.x, dir.z);
    AN.flipDur = 0.55; AN.flipT = 1e-4; AN.flipDir = 1; AN.airStyle = 'leap';
    chainSlow();
    try { puff(pl.pos, 4, 0.45); sfx('step', 0.3); } catch (e) {}
    try { addXP(4); } catch (e) {}
  }
  const P0j = () => P.jump;

  /* ---------- Tanda 4.2 · cadena ninja: desde el 3.er anclaje seguido sin tocar el suelo, un instante en cámara lenta ---------- */
  const CH = { n: 0, w: 0 };
  function chainSlow(wolf) { const n = wolf ? CH.w : CH.n; if (n >= 3) { try { if (typeof slowmo === 'function') slowmo(0.32, 0.45); } catch (e) {} if (n === 3 || n % 5 === 0) flash('Cadena ninja ×' + n); } }

  /* ---------- Tanda 4.2 · picada: atacar desde el anclaje (cae en arco sobre el enemigo más cercano hacia donde apuntas) ---------- */
  let DV = null;
  function foes() {
    const L = [];
    try { if (typeof ENEMIES !== 'undefined') for (const E of ENEMIES) if (E.alive && E.pos) L.push(E.pos); } catch (e) {}
    try { if (typeof FOE !== 'undefined' && FOE.pos && !(FOE.down > 0)) L.push(FOE.pos); } catch (e) {}
    return L;
  }
  function diveAttack(wish, mag) {
    const dir = aimDir(wish, mag) || A.n.clone(); let best = null, bs = 1e9;
    for (const p of foes()) { const dx = p.x - pl.pos.x, dz = p.z - pl.pos.z, d = Math.hypot(dx, dz); if (d < 1 || d > 12 || p.y > pl.pos.y + 1) continue;
      const dot = (dx * dir.x + dz * dir.z) / d; if (dot < -0.2) continue; const sc = d * (1.6 - dot); if (sc < bs) { bs = sc; best = { p, d, dx: dx / d, dz: dz / d }; } }
    let ex, ez;
    if (best) { ex = best.p.x - best.dx * 0.9; ez = best.p.z - best.dz * 0.9; } else { ex = pl.pos.x + dir.x * 4; ez = pl.pos.z + dir.z * 4; }
    const ey = topUnder(ex, ez, pl.pos.y + 0.5, 0.1).y, Dy = ey - pl.pos.y, D = Math.hypot(ex - pl.pos.x, ez - pl.pos.z);
    for (let k = 2; k < 9; k++) { const u = k / 10; if (!freeAt(lerp(pl.pos.x, ex, u), pl.pos.y + Dy * u + 4 * 0.35 * u * (1 - u) + 0.02, lerp(pl.pos.z, ez, u), 1.4)) { leap(wish, mag); return; } }
    release('air');
    pl.pj = { s: pl.pos.clone(), e: new V3(ex, ey + 0.001, ez), T: clamp(0.32 + D * 0.035, 0.34, 0.7), t: 0, Dy, hh: 0.35, ledge: false, box: null, n: UP.clone(), dive: true };
    pl.face = Math.atan2(ex - pl.pos.x, ez - pl.pos.z); DV = { t: 0, foe: !!best }; ST.dives = (ST.dives || 0) + 1;
    flash(best ? 'Picada ninja' : 'Caída ninja'); try { sfx('step', 0.35); } catch (e) {}
  }
  function diveLand() {
    const foe = DV && DV.foe; DV = null;
    try { puff(pl.pos, 10, 1.0); sfx('land', 0.6); } catch (e) {}
    try { if (self.HM_PK) HM_PK.S.camK = 0.92; } catch (e) {}
    if (foe) { pl.airAtk = false; try { startAttack('hand', 1); } catch (e) {} }
    else { AN.land = Math.max(AN.land || 0, 1.0); }
  }

  /* ---------- Tanda 4.2 · carrera vertical: corriendo contra un tronco, sube corriendo y queda anclado arriba ---------- */
  let V = null;
  function startVrun(box, n, hs) {
    const F = facePoint(box, pl.pos.x, pl.pos.z, pl.pos.y + 1, pl.r); if (!F) return false;
    const y1 = Math.min(pl.pos.y + 2.1 + hs * 0.16, box.max.y - 1.0); if (y1 < pl.pos.y + 1.2) return false;
    V = { box, n: F.n, x: F.p.x, z: F.p.z, y0: pl.pos.y, y1, t: 0, dur: clamp(0.32 + (y1 - pl.pos.y) * 0.06, 0.4, 0.62) };
    pl.pj = null; pl.ground = false; pl.vel.set(0, 0, 0); pl.face = Math.atan2(-F.n.x, -F.n.z); pl.state = 'wallclimb'; pl.t = 0; ST.vruns = (ST.vruns || 0) + 1;
    flash('Carrera vertical'); try { puff(pl.pos, 4, 0.4); } catch (e) {} return true;
  }
  function vrunUpdate(dt) {
    readInput(); V.t += dt; const u = Math.min(1, V.t / V.dur), e = 1 - (1 - u) * (1 - u);
    pl.pos.set(V.x, lerp(V.y0, V.y1, e), V.z); pl.vel.set(0, (V.y1 - V.y0) / V.dur * (1 - u) * 2, 0); pl.ground = false; pl.state = 'wallclimb'; pl.t += dt; AN.run = 1;
    if (u >= 1) { const B = V; V = null; stick(B.box, B.n, new V3(B.x, B.y1, B.z), 'carrera'); }
  }

  /* ---------- Tanda 4.2 · columpio en barras y ramas ----------
     Cualquier caja delgada y horizontal en alto (≤ 35 cm de grosor, ≥ 1 m de largo) es una barra: en el aire, al pasar con
     las manos a su alcance se agarra y se balancea (el stick hacia adelante/atrás le da impulso). Salto = se suelta con la
     velocidad del balanceo y una vuelta (adelante o atrás según el lado); deslizar = se deja caer. */
  let SW = null, swCd = 0, swLast = null;
  const RC = 0.8, HIPH = () => HIP * Math.max(0.3, model.scale.x || 1);
  function barAxis(b) {
    if (!b || !b.id || b.tree) return null; const sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z;
    if (sy > 0.35) return null; if (sx >= 1 && sz <= 0.35) return 'x'; if (sz >= 1 && sx <= 0.35) return 'z'; return null;
  }
  function tryGrab() {
    if (swCd > 0 || pl.pj || pl.state !== 'air' || pl.vel.y > 4) return false;
    for (const b of boxes) {
      const ax = barAxis(b); if (!ax || (b === swLast && swCd > -0.4)) continue;
      const by = (b.min.y + b.max.y) / 2, dy = by - pl.pos.y; if (dy < 0.85 || dy > 1.95) continue;
      const along = ax === 'x' ? pl.pos.x : pl.pos.z, lo = ax === 'x' ? b.min.x : b.min.z, hi = ax === 'x' ? b.max.x : b.max.z; if (along < lo + 0.15 || along > hi - 0.15) continue;
      const c = ax === 'x' ? (b.min.z + b.max.z) / 2 : (b.min.x + b.max.x) / 2, perp = (ax === 'x' ? pl.pos.z : pl.pos.x) - c; if (Math.abs(perp) > 0.65) continue;
      if (topUnder(ax === 'x' ? along : c, ax === 'x' ? c : along, b.min.y - 0.05).y > b.min.y - 1.3) continue;   // tiene que estar en alto
      const vp = ax === 'x' ? pl.vel.z : pl.vel.x, sg = Math.abs(vp) > 0.3 ? Math.sign(vp) : (perp !== 0 ? -Math.sign(perp) : 1);
      const f = ax === 'x' ? new V3(0, 0, sg) : new V3(sg, 0, 0);
      SW = { b, ax, by, c, along, f, th: Math.asin(clamp(perp * sg / RC, -0.9, 0.9)), w: clamp(vp * sg / RC, -6, 6), t: 0 };
      pl.pj = null; pl.vel.set(0, 0, 0); pl.ground = false; pl.state = 'colgado'; pl.t = 0; pl.face = Math.atan2(f.x, f.z); AN.flipT = 0; AN.trk = null;
      ST.swings = (ST.swings || 0) + 1; CH.n++; flash('Columpio'); try { sfx('step', 0.25); } catch (e) {}
      return true;
    }
    return false;
  }
  function swingPos() {
    const S = SW, hx = (S.ax === 'x' ? S.along : S.c) + S.f.x * Math.sin(S.th) * RC, hz = (S.ax === 'x' ? S.c : S.along) + S.f.z * Math.sin(S.th) * RC;
    pl.pos.set(hx + (S.cf || 0) * S.f.x, S.by - Math.cos(S.th) * RC - HIPH() + (S.cy || 0), hz + (S.cf || 0) * S.f.z);
  }
  // las manos tienen que quedar en la barra: se mide dónde quedaron (después de la pose) y se corrige el cuerpo poco a poco
  const _ha = new V3(), _hb = new V3();
  function handFix(dt) {
    if (!SW || SW.t < 0.05) return; model.updateMatrixWorld(true); armL.wr.getWorldPosition(_ha); armR.wr.getWorldPosition(_hb); _ha.add(_hb).multiplyScalar(0.5);
    const along = SW.ax === 'x' ? _ha.z : _ha.x, ef = (SW.c - along) * (SW.ax === 'x' ? SW.f.z : SW.f.x), ey = SW.by - 0.02 - _ha.y, k = Math.min(1, dt * 12);
    SW.cf = clamp((SW.cf || 0) + ef * k, -0.7, 0.7); SW.cy = clamp((SW.cy || 0) + ey * k, -0.7, 0.7);
  }
  function swingUpdate(dt) {
    const inp = readInput(); if (TL.on) { tallerTick(dt); return; }
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const wx = rx * inp.x + fx * inp.y, wz = rz * inp.x + fz * inp.y, pump = clamp(wx * SW.f.x + wz * SW.f.z, -1, 1);
    pl.jbuf = inp.jump ? 0.14 : pl.jbuf - dt; pl.sbuf = inp.slide ? 0.25 : pl.sbuf - dt; SW.t += dt; pl.t += dt;
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let k = 0; k < n; k++) {
      // péndulo + impulso: empujar con el stick en el sentido del balanceo le da energía (como al columpiarse de verdad)
      const push = pump * 7 * (Math.sign(SW.w) === Math.sign(pump) || Math.abs(SW.w) < 0.3 ? 1 : 0.5) * Math.cos(SW.th);
      SW.w += (-(16 / RC) * Math.sin(SW.th) - 0.35 * SW.w + push) * h; SW.w = clamp(SW.w, -7.5, 7.5);
      SW.th += SW.w * h; if (Math.abs(SW.th) > 1.75) { SW.th = Math.sign(SW.th) * 1.75; SW.w *= -0.2; }
    }
    swingPos(); pl.vel.set(0, 0, 0); pl.ground = false; pl.state = 'colgado';
    if (pl.sbuf > 0) { pl.sbuf = 0; dropSwing(false); return; }
    // Entrega 3: colgado casi quieto, stick hacia adelante + salto = subirse arriba de la barra (para llegar más alto)
    if (pl.jbuf > 0 && SW.t > 0.25 && pump > 0.55 && Math.abs(SW.th) < 0.6 && Math.abs(SW.w) < 2.4) { pl.jbuf = 0; if (muscleUp()) return; }
    if (pl.jbuf > 0 && SW.t > 0.12) { pl.jbuf = 0; dropSwing(true); }
  }
  function muscleUp() {
    const S = SW, top = S.b.max.y, ct = S.ax === 'x' ? new V3(S.along, top + 0.01, S.c) : new V3(S.c, top + 0.01, S.along);
    if (!freeAt(ct.x, ct.y + 0.02, ct.z, 1.8)) return false;
    SW = null; swLast = S.b; swCd = 0.6; ST.muscleUps = (ST.muscleUps || 0) + 1;
    return startTraverse('ledge', { box: S.b, n: S.f.clone().negate() }, pl.pos, ct, top + 0.05, 0.72, 0, 'Subir a la barra');
  }
  function dropSwing(jumped) {
    const S = SW; SW = null; swLast = S.b; swCd = 0.35;
    const vt = S.w * RC * (jumped ? 1.35 : 1), cx = Math.cos(S.th), sy = Math.sin(S.th);
    pl.vel.set(S.f.x * cx * vt, sy * vt + (jumped ? 4.2 : 0), S.f.z * cx * vt); pl.state = 'air'; setState('air'); pl.trick = true; pl.jumped = !!jumped;
    if (jumped) { const fwd = vt >= 0; pl.face = Math.atan2(S.f.x * (fwd ? 1 : -1), S.f.z * (fwd ? 1 : -1)); AN.flipDur = 0.6; AN.flipT = 1e-4; AN.flipDir = 1; flash(Math.abs(vt) > 4 ? 'Vuelta al soltarse' : 'Soltarse'); chainSlow(); ST.swingJumps = (ST.swingJumps || 0) + 1; }
  }

  /* el cuadro de simulación mientras está anclado (en vez del update normal) */
  function anchoredUpdate(dt) {
    const inp = readInput(); if (TL.on) { tallerTick(dt); return; }
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const wish = new V3(rx * inp.x + fx * inp.y, 0, rz * inp.x + fz * inp.y); let mag = Math.min(1, wish.length()); if (mag > 0.001) wish.normalize();
    pl.wantMove = mag > 0.15; pl.wantMag = mag; A.wish = wish; A.mag = mag;
    pl.jbuf = inp.jump ? 0.14 : pl.jbuf - dt; pl.sbuf = inp.slide ? 0.25 : pl.sbuf - dt; pl.t += dt; A.t += dt;
    if (A.t > HOLD) A.p.y -= dt * Math.min(2.4, (A.t - HOLD) * 1.6);         // se acaba la energía: resbala
    const g = topUnder(A.p.x, A.p.z, A.p.y + 0.05).y;
    if (A.p.y - g < 0.05 || A.p.y < A.box.min.y + 0.2) { A.p.y = Math.max(A.p.y, g); pl.pos.copy(A.p); release('air'); return; }
    pl.pos.copy(A.p); pl.vel.set(0, 0, 0); pl.ground = false; pl.face = Math.atan2(-A.n.x, -A.n.z);
    if (pl.sbuf > 0) { pl.sbuf = 0; release('air'); pl.vel.set(0, -1, 0); flash('Soltarse'); return; }
    A.hb = inp.hit ? 0.25 : (A.hb || 0) - dt;                                      // el ataque queda guardado un instante (si llega justo al anclarse)
    if (A.hb > 0 && A.t > 0.1) { A.hb = 0; diveAttack(wish, mag); return; }
    if (pl.jbuf > 0 && A.t > 0.1) { pl.jbuf = 0; leap(wish, mag); }
  }
  // punto de salto mientras está anclado (lo dibuja el marcador del parkour)
  let prevT = 0, prevJ = null;
  function ext() {
    if (!A) return null;
    const now = performance.now(); if (now - prevT < 110) return prevJ; prevT = now;
    const wish = A.wish || new V3(), mag = A.mag || 0, into = mag > 0.3 ? wish.x * -A.n.x + wish.z * -A.n.z : 0;
    if (into >= 0.8) return (prevJ = null);
    const dir = aimDir(wish, mag) || A.n.clone(), P = planFrom(dir);
    prevJ = !P ? null : P.kind === 'anc' ? { s: pl.pos.clone(), e: P.F.p.clone(), Dy: P.F.dy, hh: P.F.hh, anc: { n: P.F.n } } : P.J;
    return prevJ;
  }

  /* update: entrar al anclaje, o hacer el cuadro anclado */
  { const up0 = update; update = function (dt) {
    if (!(dt > 0)) return up0(dt);
    let wolfOn = false; try { wolfOn = !!(self.HMX && self.HMX.HMC.on); } catch (e) {}
    if (wolfOn) { if (A) { A = null; pl.state = 'air'; } return up0(dt); }          // manejando al lobo: el cuadro es del lobo
    if (wolfOn && (V || SW)) { V = null; SW = null; }
    if (A) { try { anchoredUpdate(dt); } catch (e) { A = null; pl.state = 'air'; } return; }
    if (V) { try { vrunUpdate(dt); } catch (e) { V = null; pl.state = 'air'; } return; }
    if (SW) { try { swingUpdate(dt); } catch (e) { SW = null; pl.state = 'air'; } return; }
    cd -= dt; swCd -= dt; const pj0 = pl.pj, hsIn = Math.hypot(pl.vel.x, pl.vel.z);
    up0(dt);
    try {
      if (pj0 && pj0.dive && !pl.pj && DV) diveLand();
      if (pl.ground) { CH.n = 0; swLast = null; }
      if (!LEARN.parkour) return;
      // carrera vertical: corriendo de frente contra un tronco
      if (pl.ground && pl.state === 'run' && hsIn > 3.5 && cd <= 0) {
        const w = probeWall(0.45);
        if (w && w.box.tree && -(pl.vel.x * w.n.x + pl.vel.z * w.n.z) > Math.max(0.5, hsIn * 0.7) && w.box.max.y - pl.pos.y > 2.8 && startVrun(w.box, w.n, hsIn)) return;
        const w2 = w || probeWall(0.45); if (w2 && w2.box.tree && (tmpWish.x * -w2.n.x + tmpWish.z * -w2.n.z) > 0.8 && pl.wantMag > 0.6 && w2.box.max.y - pl.pos.y > 2.8 && startVrun(w2.box, w2.n, Math.max(hsIn, 4))) return;
      }
      if (pl.ground) { lastBox = null; return; }
      if (tryGrab()) return;
      // llegó con un salto a un anclaje (árbol o muro)
      if (pj0 && pj0.anc && !pl.pj && (pl.state === 'air' || pl.state === 'wallslide')) {
        const F = facePoint(pj0.anc.box, pl.pos.x, pl.pos.z, pl.pos.y, pl.r);
        if (F) { stick(pj0.anc.box, F.n, new V3(F.p.x, pl.pos.y, F.p.z), 'salto'); return; }
      }
      if (cd > 0 || pl.pj || !(pl.state === 'air' || pl.state === 'wallslide')) return;
      const w = probeWall(0.3); if (!w || !isAnchor(w.box)) return;
      if (w.box === lastBox && pl.vel.y > -3) return;                              // recién soltado de ese mismo
      if (w.box.max.y - pl.pos.y < 1.3) return;                                    // casi en la cima: mejor la cornisa
      const hs = Math.hypot(pl.vel.x, pl.vel.z), into = hs > 0.01 ? -(pl.vel.x * w.n.x + pl.vel.z * w.n.z) : 0;
      const held = keys.has('Space') || (typeof jumpHeldTouch !== 'undefined' && jumpHeldTouch);
      const wantIn = pl.wantMag > 0.4 && (tmpWish.x * -w.n.x + tmpWish.z * -w.n.z) > 0.4;
      if (w.box.tree && hs > 4.5 && pl.vel.y > -2 && into > hs * 0.6 && w.box.max.y - pl.pos.y > 3 && startVrun(w.box, w.n, hs)) return;
      if ((w.box.tree && (into > 0.6 || wantIn)) || (!w.box.tree && held && (into > 0.3 || wantIn || pl.state === 'wallslide'))) {
        const F = facePoint(w.box, pl.pos.x, pl.pos.z, pl.pos.y, pl.r);
        if (F) stick(w.box, F.n, new V3(F.p.x, pl.pos.y, F.p.z), 'toque');
      }
    } catch (e) {}
  }; }

  /* pose anclado: agazapado contra la superficie, pies apoyados con energía, una mano en el tronco, mirando hacia el objetivo */
  function pose(q, s, hs, dt, now) {
    if (s !== 'anclado' || !A) return;
    const t = A.t, e = smooth(clamp(t / 0.12, 0, 1)), br = Math.sin(now * 2.4) * 0.02, sl = A.t > HOLD ? 1 : 0;
    let look = 0; if (A.mag > 0.3) { const d = aimDir(A.wish, A.mag); if (d) { let y = Math.atan2(d.x, d.z) - pl.face; look = Math.atan2(Math.sin(y), Math.cos(y)); } }
    const K = { rootY: HIP - 0.3 + br, rootX: -0.32, thL: -1.55, knL: 1.65, ftL: -0.55, thR: -1.3, knR: 1.45, ftR: -0.5, abL: 0.28, abR: -0.22,
      spX: 0.38, spZ: 0, hdX: -0.35 - 0.1 * sl, shR: -1.75, szR: -0.15, elR: -0.35, wrR: -0.6, fgR: 0.3, shL: 0.35 - 0.6 * sl, szL: 0.95, elL: -0.45, wrL: 0.3, fgL: 0.6 };
    for (const k in K) q[k] = lerp(q[k] === undefined ? 0 : q[k], K[k], e);
    q.hdY = clamp(look, -1.3, 1.3) * 0.8; q.spY = clamp(look, -1.3, 1.3) * 0.3;
    q.breath = (q.breath || 0) + br;
  }
  function pose2(q, s, hs, dt, now) {
    if (s === 'colgado' && SW) {                                           // colgado: brazos arriba, el cuerpo sigue el péndulo, piernas que acompañan
      const w = SW.w, e = smooth(clamp(SW.t / 0.1, 0, 1));
      const K = { shL: -3.0, shR: -3.0, szL: 0.12, szR: -0.12, elL: -0.12, elR: -0.12, wrL: 0.1, wrR: 0.1, fgL: 1.2, fgR: 1.2, spX: -0.05, hdX: -0.15,
        thL: -0.25 - 0.45 * clamp(-w / 6, 0, 1) + 0.25 * clamp(w / 6, 0, 1), thR: -0.15 - 0.5 * clamp(-w / 6, 0, 1) + 0.3 * clamp(w / 6, 0, 1),
        knL: 0.35 + 0.6 * clamp(-w / 6, 0, 1), knR: 0.25 + 0.7 * clamp(-w / 6, 0, 1), ftL: 0.5, ftR: 0.5, rootY: HIP };
      for (const k in K) q[k] = lerp(q[k] === undefined ? 0 : q[k], K[k], e);
      q.rootX = -SW.th;
    }
    if (DV && pl.pj && pl.pj.dive && s === 'air') {                         // picada: patada voladora, una pierna estirada
      const K = { thL: -1.35, knL: 0.08, ftL: 0.4, thR: -0.55, knR: 1.95, ftR: 0.6, spX: 0.15, shL: 0.7, shR: -0.6, szL: 0.6, szR: -0.5, elL: -0.4, elR: -1.2, hdX: 0.1 };
      for (const k in K) q[k] = K[k];
      q.rootX = -0.35;
    }
  }
  { const hp = self.HM_POSE; self.HM_POSE = function (q, s, hs, dt, now) { if (hp) hp.apply(this, arguments); try { pose(q, s, hs, dt, now); pose2(q, s, hs, dt, now); } catch (e) {} }; }

  /* ---------- LOBO ---------- */
  let wolfOk = false;
  function wolfHook() {
    if (wolfOk) return; let W = null; try { W = STORY.wc(); } catch (e) {} if (!W || !W.WC || !W.WC.step) return;
    wolfOk = true; const st0 = W.WC.step;
    W.WC.step = function (Aw, wx, wz, m, sp, inp, dt, now, o) {
      if (!Aw || !(dt > 0) || !(o && o.lively)) return st0.apply(this, arguments);
      try {
        Aw.njCd = (Aw.njCd || 0) - dt;
        if (Aw.vrun) {                                                             // carrera vertical del lobo por el tronco
          const R = Aw.vrun; R.t += dt; const u = Math.min(1, R.t / R.dur), e = 1 - (1 - u) * (1 - u);
          Aw.pos.set(R.x, lerp(R.y0, R.y1, e), R.z); Aw.vel.set(0, 0, 0); Aw.ground = false; Aw.arc = null; Aw.wall = { nx: R.n.x, nz: R.n.z, box: R.box }; Aw.face = Math.atan2(-R.n.x, -R.n.z);
          if (u >= 1) { Aw.vrun = null; Aw.anc = { box: R.box, n: R.n.clone(), p: Aw.pos.clone(), t: 0 }; CH.w++; ST.wolfSticks++; }
          return 0;
        }
        if (Aw.ground) CH.w = 0;
        if (Aw.anc) {                                                              // anclado: quieto en la superficie
          const N = Aw.anc; N.t += dt; if (inp.jump) Aw.jbuf = 0.16; else Aw.jbuf = (Aw.jbuf || 0) - dt;
          if (N.t > HOLD) N.p.y -= dt * Math.min(2.4, (N.t - HOLD) * 1.6);
          const g = topUnder(N.p.x, N.p.z, N.p.y + 0.05).y;
          if (N.p.y - g < 0.05) { Aw.pos.copy(N.p); Aw.anc = null; Aw.wall = null; Aw.ground = true; Aw.njCd = 0.3; return 0; }
          Aw.pos.copy(N.p); Aw.vel.set(0, 0, 0); Aw.ground = false; Aw.arc = null; Aw.wall = { nx: N.n.x, nz: N.n.z, box: N.box }; Aw.face = Math.atan2(-N.n.x, -N.n.z); Aw.dj = false; Aw.kicks = 0;
          if (Aw.jbuf > 0 && N.t > 0.1) {
            Aw.jbuf = 0; let dx = N.n.x, dz = N.n.z;
            if (m > 0.3 && (wx * -N.n.x + wz * -N.n.z) < 0.55) { dx = wx; dz = wz; const k = dx * N.n.x + dz * N.n.z; if (k < 0) { dx -= N.n.x * k * 1.05; dz -= N.n.z * k * 1.05; } const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
            const wfree = (x, y, z) => freeAt(x, y + 0.02, z, 0.6);
            const F = findAnchor(Aw.pos, new V3(dx, 0, dz), Aw.r || 0.3, 9, N.box, wfree);
            Aw.anc = null; Aw.wall = null; Aw.njCd = 0.3; Aw.njLast = N.box; ST.wolfLeaps++;
            if (F) { Aw.arc = { fx: Aw.pos.x, fy: Aw.pos.y, fz: Aw.pos.z, tx: F.p.x, ty: F.p.y, tz: F.p.z, t: 0, dur: clamp(0.4 + F.d * 0.065, 0.42, 0.95), hh: F.hh, anc: { box: F.box, n: F.n } }; }
            else { Aw.vel.set(dx * 6.5, (Aw.jumpV || 9) * 0.9, dz * 6.5); }
            Aw.face = Math.atan2(dx, dz); Aw.flipT = 0.42; Aw.cut = true; Aw.airT = 0.1; chainSlow(true);
            try { STORY.fx().burst(Aw.pos.x - N.n.x * 0.3, Aw.pos.y + 0.3, Aw.pos.z - N.n.z * 0.3, 0xffe2a0, 8, 0.5); } catch (e) {}
          }
          return 0;
        }
        // termina un arco hacia un anclaje: se pega en vez de "aterrizar" en el aire
        if (Aw.arc && Aw.arc.anc && Aw.arc.t + dt >= Aw.arc.dur) {
          const R = Aw.arc; Aw.arc = null; Aw.pos.set(R.tx, R.ty, R.tz);
          Aw.anc = { box: R.anc.box, n: R.anc.n.clone(), p: Aw.pos.clone(), t: 0 }; ST.wolfSticks++; CH.w++; return 0;
        }
      } catch (e) { Aw.anc = null; }
      const r = st0.apply(this, arguments);
      try {   // tocar un árbol en el aire (o un muro manteniendo salto) → anclarse
        if (!Aw.ground && !Aw.arc && !Aw.anc && Aw.njCd <= 0 && !Aw.wrun) {
          const rr = (Aw.r || 0.3) + 0.18;
          for (const b of boxes) {
            if (!isAnchor(b) || (b === Aw.njLast && Aw.vel.y > -3)) continue;
            if (Aw.pos.y + 0.3 < b.min.y || b.max.y - Aw.pos.y < 1.1) continue;
            const qx = clamp(Aw.pos.x, b.min.x, b.max.x), qz = clamp(Aw.pos.z, b.min.z, b.max.z); if (Math.hypot(Aw.pos.x - qx, Aw.pos.z - qz) > rr) continue;
            if (!b.tree && !inp.jumpHeld) continue;
            const F = facePoint(b, Aw.pos.x, Aw.pos.z, Aw.pos.y, Aw.r || 0.3); if (!F) continue;
            Aw.anc = { box: b, n: F.n, p: new V3(F.p.x, Aw.pos.y, F.p.z), t: 0 }; Aw.wall = { nx: F.n.x, nz: F.n.z, box: b }; ST.wolfSticks++; CH.w++;
            try { STORY.fx().burst(F.p.x - F.n.x * 0.3, Aw.pos.y + 0.2, F.p.z - F.n.z * 0.3, 0xffe2a0, 6, 0.4); } catch (e) {}
            break;
          }
        }
        if (Aw.ground) Aw.njLast = null;
        // carrera vertical: el lobo corriendo de frente contra un tronco
        if (Aw.ground && !Aw.anc && !Aw.vrun && Aw.njCd <= 0) {
          const hs = Math.hypot(Aw.vel.x, Aw.vel.z);
          if (hs > 3.5) for (const b of boxes) {
            if (!b.tree || b.max.y - Aw.pos.y < 3) continue;
            const qx = clamp(Aw.pos.x, b.min.x, b.max.x), qz = clamp(Aw.pos.z, b.min.z, b.max.z), dd = Math.hypot(Aw.pos.x - qx, Aw.pos.z - qz); if (dd > (Aw.r || 0.3) + 0.3 || dd < 1e-4) continue;
            const nx = (Aw.pos.x - qx) / dd, nz = (Aw.pos.z - qz) / dd; if (-(Aw.vel.x * nx + Aw.vel.z * nz) < hs * 0.7) continue;
            const F = facePoint(b, Aw.pos.x, Aw.pos.z, Aw.pos.y + 1, Aw.r || 0.3); if (!F) continue;
            const y1 = Math.min(Aw.pos.y + 2.2 + hs * 0.15, b.max.y - 1.0);
            Aw.vrun = { box: b, n: F.n, x: F.p.x, z: F.p.z, y0: Aw.pos.y, y1, t: 0, dur: clamp(0.32 + (y1 - Aw.pos.y) * 0.06, 0.4, 0.62) }; ST.wolfVruns = (ST.wolfVruns || 0) + 1;
            break;
          }
        }
      } catch (e) {}
      return r;
    };
  }

  function tick(dt, now) {
    wolfHook(); try { handFix(dt); } catch (e) {}
    if (A) glow(dt, now, true, A.p, A.n, A.p.y + 0.3, clamp(1 - (A.t - HOLD) / 1.2, 0, 1)); else glow(dt, now, false);
    try { if (self.HM_PK) HM_PK.S.ext = A ? ext : null; } catch (e) {}
  }
  const wolf = () => { try { return self.HMX.HMC.A; } catch (e) { return null; } }, swap = () => { try { self.HMX.swap(); } catch (e) {} };
  // prueba: un lobo de juguete por el mismo paso de física del lobo (con el anclaje encima)
  function testWolf(x, y, z, vx, vy, vz) { wolfHook(); return { pos: new V3(x, y, z), vel: new V3(vx, vy, vz), face: 0, ground: false, r: 0.3, h: 0.6, jumpV: 9, run: 6, coyote: 0, jbuf: 0, land: 0, airT: 0.3, farK: 1 }; }
  function testStep(Aw, inp, wx, wz, m) { return STORY.wc().WC.step(Aw, wx || 0, wz || 0, m || 0, 6, inp || {}, 1 / 60, performance.now() / 1000, { lively: true, snd: {} }); }
  function dbgHands() { const a = new V3(), b = new V3(); model.updateMatrixWorld(true); armL.wr.getWorldPosition(a); armR.wr.getWorldPosition(b); const m = a.add(b).multiplyScalar(0.5); return SW ? { mano: [+m.y.toFixed(2), +(SW.ax === 'x' ? m.z : m.x).toFixed(2)], barra: [+SW.by.toFixed(2), +SW.c.toFixed(2)], th: +SW.th.toFixed(2) } : null; }
  return { tick, ST, CH, dbgHands, get A() { return A; }, get SW() { return SW; }, get V() { return V; }, findAnchor, facePoint, isAnchor, wolf, swap, testWolf, testStep };
})();
self.HM_NINJA = NJ;
const prevFNj = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevFNj) prevFNj(dt, now); try { NJ.tick(dt, now); } catch (e) {} };
} catch (e) { console.error('Ninja', e); }
