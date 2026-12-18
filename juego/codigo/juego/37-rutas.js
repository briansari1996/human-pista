try {   // Entrega 3 · Moverse con inteligencia: rutas, elegir dónde caer, ramas y barras (25 nov 2026)
/* 1) Ver dónde vas a caer: en el aire (salto libre) un aro marca dónde vas a aterrizar; si hay otra superficie cerca hacia donde
      empujas el stick, se ilumina y el salto se corrige suave para caer ahí («elegir dónde caer»).
   2) Tocar para ir: tocar una superficie en la pantalla (o hacer clic) = salto preciso a ese punto. Si no se llega de un salto, arma
      una mini-ruta de hasta 3 saltos por cajas y postes (la muestra con puntos) y la hace encadenada. Mover el stick la corta.
   3) Ramas y barras: ramas que salen de los árboles cuentan como barras (columpiarse, soltarse con vuelta); colgado, stick adelante
      + salto con poco balanceo = subirse arriba de la barra (33t) para llegar más alto. Lo que se puede usar brilla suave cerca.
   4) Zona de agilidad nueva al lado del Laboratorio (puente a la derecha, al final del carril): escalera de plataformas a una meta
      alta, bosque de ramas, escalera de barras y una torre de 12 m con escalones para probar caídas. Botón 🗺 para ir a cada zona.
   self.HM_RUTAS para pruebas. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const LY = 20, LZ = 260;   // origen del Laboratorio (33q)
  const say = t => { try { flash(t, '#7fe7ff'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);

  /* ---------- zona de agilidad ---------- */
  let built = false; const ZB = [];
  function bx(x, y, z, w, h, d, c, o) { const b = addBox(x, LY + y, LZ + z, w, h, d, c); b.lab = 1; b.zona = 1; if (o) Object.assign(b, o); ZB.push(b); return b; }
  function build() {
    if (built) return; built = true;
    const G = 0x55607a, G2 = 0x6a7a96, M = 0x8a6d4a, TR = 0x5c4232, BR = 0x7a5a3c, GO = 0xf2c14e, BAR = 0xd9c48a;
    bx(16.5, -1, 58, 7.2, 1, 3, G);                                   // puente desde el final del carril
    bx(40, -1, 40, 40, 1, 72, G);                                     // piso de la zona (x 20–60, z 4–76)
    bx(40, 0, 76.3, 40, 1, 0.6, G); bx(60.3, 0, 40, 0.6, 1, 72, G); bx(40, 0, 3.7, 40, 1, 0.6, G);   // barandas
    // A · escalera de plataformas hasta la meta (para tocar y que arme la ruta)
    [[27, 52, 0.9, 2.2], [30.5, 47.5, 1.6, 1.6], [34, 43, 2.4, 1.5], [37.5, 38.5, 3.2, 1.3], [41, 34, 4.0, 2], [44.5, 30, 4.6, 0.55], [48.5, 26, 5.2, 3]]
      .forEach(([x, z, h, s], i) => bx(x, 0, z, s, h, s, i === 6 ? GO : i === 5 ? M : G2));
    bx(33, 0, 56, 1.2, 0.6, 1.2, G2); bx(36, 0, 53, 0.5, 1.1, 0.5, M); bx(39, 0, 50, 0.5, 1.5, 0.5, M);   // camino bajo de postes
    // B · bosque de ramas (troncos para anclarse; ramas para columpiarse)
    [[27, 14], [33, 19], [39, 13], [45, 19], [51, 13]].forEach(([x, z], i) => {
      bx(x, 0, z, 0.62, 7, 0.62, TR, { tree: true });
      const s = i % 2 ? -1 : 1;
      bx(x + s * 1.0, 2.6, z, 1.4, 0.12, 0.12, BR, { bar: true, rama: true });          // rama baja
      bx(x - s * 1.0, 3.9, z + 0.05, 1.4, 0.12, 0.12, BR, { bar: true, rama: true });   // rama alta (del otro lado)
    });
    // C · escalera de barras: colgarse, subirse arriba de la barra y saltar a la siguiente
    bx(52, 0, 46, 2.4, 1.0, 1.4, G2);                                 // cajón de arranque
    [[52, 49, 2.3], [52, 52, 3.5], [52, 55, 4.7]].forEach(([x, z, y]) => bx(x, y, z, 3, 0.12, 0.12, BAR, { bar: true }));
    bx(52, 0, 59, 3, 5.5, 2.4, GO);                                   // plataforma alta al final
    // D · torre de caídas: escalones de 1,2 m (se suben trepando) hasta 12 m
    for (let i = 0; i < 10; i++) bx(57, 0, 70 - i * 1.6, 3, 1.2 * (i + 1), 1.6, i === 9 ? 0xb3382c : G2);
  }
  const ZP = () => V(22.5, LY + 0.05, LZ + 58);   // entrada de la zona
  function put(p, face) { pl.pos.copy(p); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = face || 0; try { setState('idle'); } catch (e) {} try { cam.cur.set(p.x, p.y + 1.5, p.z); } catch (e) {} R.route = null; }
  let lastZone = false;
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      if (inLab() && !built && !self.HM_SOLO_SALA) build();
      if (!inLab()) return;
      if (pl.ground) lastZone = pl.pos.x > 14.5 && pl.pos.x < 61 && pl.pos.z < LZ + 77;
      if (lastZone && pl.pos.y < LY - 6) { put(ZP(), Math.PI / 2); say('De vuelta a la zona de agilidad'); }
      tick(dt);
    } catch (e) { console.error('Rutas', e); }
  };

  /* ---------- marcadores ---------- */
  const ringG = new T.RingGeometry(0.28, 0.38, 32); ringG.rotateX(-Math.PI / 2);
  const mk = (c, o) => { const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 998; m.visible = false; scene.add(m); return m; };
  const land = mk(0x7fe7ff, 0.75), pick = mk(0xffd54a, 0.95), tapM = mk(0xffffff, 0.9);
  const dotG = new T.SphereGeometry(0.06, 8, 6), dotM = new T.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.9, depthWrite: false });
  const DOTS = []; for (let i = 0; i < 36; i++) { const d = new T.Mesh(dotG, dotM); d.visible = false; d.renderOrder = 997; scene.add(d); DOTS.push(d); }
  function showArc(list) { let n = 0; for (const J of list) for (let k = 1; k <= 9 && n < DOTS.length; k++) { const u = k / 10, p = arcAt(J, u); DOTS[n].position.copy(p).add(V(0, 0.08, 0)); DOTS[n].visible = true; n++; } for (; n < DOTS.length; n++) DOTS[n].visible = false; }
  const arcAt = (J, u) => V(J.s.x + (J.e.x - J.s.x) * u, J.s.y + J.Dy * u + 4 * J.hh * u * (1 - u), J.s.z + (J.e.z - J.s.z) * u);

  /* ---------- 1) dónde vas a caer (y elegir otro lugar) ---------- */
  function topAt(x, z, y) { let h = -50, b0 = null; for (const b of boxes) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y + 0.05 && b.max.y > h) { h = b.max.y; b0 = b; } return { y: h, b: b0 }; }
  function predict() {   // salto libre: dónde toca el suelo
    let x = pl.pos.x, y = pl.pos.y, z = pl.pos.z, vx = pl.vel.x, vy = pl.vel.y, vz = pl.vel.z; const g = P.grav, h = 1 / 60;
    for (let i = 0; i < 180; i++) { vy -= (Math.abs(vy) < 3.5 ? g * 0.55 : g) * h; const ny = y + vy * h; x += vx * h; z += vz * h;
      if (vy < 0) { const t = topAt(x, z, y); if (t.b && ny <= t.y) return { p: V(x, t.y, z), t: i * h, b: t.b }; } y = ny; if (y < LY - 12) return null; }
    return null;
  }
  const A = { on: false, choice: null, chT: 0 };
  function airTick(dt) {
    const free = !pl.ground && !pl.pj && !pl.cl && (pl.state === 'air') && !(self.HM_FIS && HM_FIS.on);
    if (!free || R.route) { land.visible = pick.visible = false; A.choice = null; return; }
    const L = predict(); if (!L) { land.visible = pick.visible = false; return; }
    land.visible = true; land.position.copy(L.p).add(V(0, 0.03, 0)); land.material.opacity = 0.45 + 0.3 * Math.sin(performance.now() / 120);
    // stick: buscar otra superficie cerca del punto de caída hacia donde empujas
    const inp = A.inp || { x: 0, y: 0 }, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const wx = rx * inp.x + fx * inp.y, wz = rz * inp.x + fz * inp.y, m = Math.hypot(wx, wz);
    let best = null;
    if (m > 0.5 && L.t > 0.18) { const ux = wx / m, uz = wz / m, reach = 0.8 + L.t * 3.2;
      for (const b of boxes) { if (!b.id || b === L.b || b.bar || b.tree) continue; const top = b.max.y; if (top > pl.pos.y + Math.max(0, pl.vel.y) * 0.25 || top < L.p.y - 2.5) continue;
        if (Math.min(b.max.x - b.min.x, b.max.z - b.min.z) < 0.3) continue;
        const cx = cl(L.p.x + ux * 1.2, b.min.x + 0.15, b.max.x - 0.15), cz = cl(L.p.z + uz * 1.2, b.min.z + 0.15, b.max.z - 0.15), dx = cx - L.p.x, dz = cz - L.p.z, d = Math.hypot(dx, dz);
        if (d < 0.35 || d > reach) continue; const dot = (dx * ux + dz * uz) / d; if (dot < 0.6) continue; const sc = d * (1.7 - dot); if (!best || sc < best.sc) best = { sc, p: V(cx, top, cz), b }; } }
    if (best) A.choice = best; else if (m < 0.3) A.choice = null;
    if (A.choice) {
      const C = A.choice; pick.visible = true; pick.position.copy(C.p).add(V(0, 0.04, 0));
      // corregir la velocidad para caer ahí: tiempo de caída hasta esa altura con la misma gravedad
      const g = P.grav * (Math.abs(pl.vel.y) < 3.5 ? 0.55 : 1), dy = C.p.y - pl.pos.y, a = -0.5 * g, bq = pl.vel.y, cq = -dy, disc = bq * bq - 4 * a * cq;
      if (disc > 0) { const t = (-bq - Math.sqrt(disc)) / (2 * a); if (t > 0.05) { const nvx = (C.p.x - pl.pos.x) / t, nvz = (C.p.z - pl.pos.z) / t, k = Math.min(1, dt * 5), lim = 14 * dt;
        pl.vel.x += cl((nvx - pl.vel.x) * k, -lim, lim); pl.vel.z += cl((nvz - pl.vel.z) * k, -lim, lim); } }
    } else pick.visible = false;
  }

  /* ---------- 2) tocar para ir (salto preciso o mini-ruta) ---------- */
  const R = { route: null, wait: 0, i: 0 };
  function rayBox(o, d, b) { let t0 = 0, t1 = 1e9, ax = -1, sgn = 0; for (const [k, i] of [['x', 0], ['y', 1], ['z', 2]]) { const inv = 1 / (d[k] || 1e-9); let a = (b.min[k] - o[k]) * inv, c = (b.max[k] - o[k]) * inv, s = -1; if (a > c) { const tt = a; a = c; c = tt; s = 1; } if (a > t0) { t0 = a; ax = i; sgn = s; } t1 = Math.min(t1, c); if (t0 > t1) return null; } return { t: t0, ax, sgn }; }
  function pickAt(cx, cy) {
    const rc = renderer.domElement.getBoundingClientRect(), nx = (cx - rc.left) / rc.width * 2 - 1, ny = -((cy - rc.top) / rc.height * 2 - 1);
    const ray = new T.Raycaster(); ray.setFromCamera({ x: nx, y: ny }, camera); const o = ray.ray.origin, d = ray.ray.direction;
    let best = null; for (const b of boxes) { if (!b.id) continue; const h = rayBox(o, d, b); if (h && h.t > 0.1 && (!best || h.t < best.t)) best = { ...h, b }; }
    if (!best) { const g = boxes.find(b => !b.id); if (g) { const h = rayBox(o, d, g); if (h) best = { ...h, b: g }; } }
    if (!best) return null; const p = o.clone().addScaledVector(d, best.t); const b = best.b;
    if (best.ax === 1 && best.sgn < 0) return { p: V(cl(p.x, b.min.x + 0.15, b.max.x - 0.15), b.max.y, cl(p.z, b.min.z + 0.15, b.max.z - 0.15)), b };   // la tapa de arriba
    // tocaste un costado: si es bajo, su tapa
    if (b.max.y - pl.pos.y < 3.4 && b.max.y - b.min.y > 0.3) return { p: V(cl(p.x, b.min.x + 0.2, b.max.x - 0.2), b.max.y, cl(p.z, b.min.z + 0.2, b.max.z - 0.2)), b };
    return null;
  }
  function hop(s, e) {   // salto preciso de s a e, si se puede y el camino está libre
    const d = Math.hypot(e.x - s.x, e.z - s.z), dy = e.y - s.y; if (d > 6.4 || dy > 2.6 || dy < -7 || d < 0.25) return null;
    const T0 = cl(0.42 + d * 0.085 + Math.max(0, dy) * 0.07, 0.46, 1.1), hh = cl(0.45 + d * 0.1, 0.55, 1.35) + Math.max(0, dy) * 0.5;
    const J = { s: s.clone(), e: e.clone(), T: T0, t: 0, Dy: dy, hh, ledge: false, box: null, n: V(0, 1, 0) };
    for (let k = 1; k < 10; k++) { const p = arcAt(J, k / 10); if (!freeAt(p.x, p.y + 0.02, p.z, 1.6)) return null; }
    return J;
  }
  function standOn(b, from) { return V(cl(from.x, b.min.x + Math.min(0.3, (b.max.x - b.min.x) / 2), b.max.x - Math.min(0.3, (b.max.x - b.min.x) / 2)), b.max.y + 0.001, cl(from.z, b.min.z + Math.min(0.3, (b.max.z - b.min.z) / 2), b.max.z - Math.min(0.3, (b.max.z - b.min.z) / 2))); }
  function route(goal) {   // búsqueda en anchura: hasta 3 saltos por tapas de cajas y postes
    const C = boxes.filter(b => b.id && !b.bar && !b.tree && Math.min(b.max.x - b.min.x, b.max.z - b.min.z) >= 0.3 && b.max.y > pl.pos.y - 7 && Math.hypot((b.min.x + b.max.x) / 2 - pl.pos.x, (b.min.z + b.max.z) / 2 - pl.pos.z) < 22 && freeAt((b.min.x + b.max.x) / 2, b.max.y + 0.02, (b.min.z + b.max.z) / 2, 1.6));
    const first = hop(pl.pos, goal.p); if (first) return [first];
    let front = [{ p: pl.pos.clone(), path: [] }];
    for (let depth = 0; depth < 3; depth++) {
      const next = [];
      for (const n of front) for (const b of C) {
        if (b === goal.b) continue; const e = standOn(b, goal.p.clone().lerp(n.p, 0.35)); const J = hop(n.p, e); if (!J) continue;
        const path = n.path.concat([J]); const fin = hop(e, goal.p); if (fin) return path.concat([fin]);
        next.push({ p: e, path, sc: e.distanceTo(goal.p) });
      }
      next.sort((a, b) => a.sc - b.sc); front = next.slice(0, 10); if (!front.length) break;
    }
    return null;
  }
  function startHop(J) {
    J.s.copy(pl.pos); J.Dy = J.e.y - pl.pos.y; J.t = 0;
    pl.pj = J; pl.ground = false; pl.jumped = true; pl.face = Math.atan2(J.e.x - pl.pos.x, J.e.z - pl.pos.z); try { setState('air'); sfx('jump', 0.4); puff(pl.pos, 3, 0.5); } catch (e) {}
  }
  function goTo(goal) {
    if (!goal) return; tapM.visible = true; tapM.position.copy(goal.p).add(V(0, 0.04, 0)); tapM.userData.t = 1.2;
    if (!pl.ground && !(self.HMX && HMX.HMC && HMX.HMC.on)) { say('Toca cuando estés en el suelo'); return; }
    if (Math.abs(goal.p.y - pl.pos.y) < 0.12 && goal.p.distanceTo(pl.pos) > 0.4) { R.walk = goal.p.clone(); R.walkT = 0; return; }   // mismo suelo: camina hasta ahí
    const r = route(goal); if (!r) { say('No llego hasta ahí'); return; }
    R.route = r; R.i = 0; R.wait = 0; showArc(r); startHop(r[0]); if (r.length > 1) say('Ruta de ' + r.length + ' saltos');
  }
  function routeTick(dt) {
    if (tapM.visible) { tapM.userData.t -= dt; tapM.material.opacity = Math.max(0, tapM.userData.t); if (tapM.userData.t <= 0) tapM.visible = false; }
    if (!R.route) return;
    if (A.realMag > 0.5) { R.route = null; showArc([]); return; }   // el stick corta la ruta
    if (pl.pj) return;
    if (pl.ground && pl.state !== 'climb') { R.wait += dt; if (R.wait > 0.07) { R.wait = 0; R.i++; if (R.i >= R.route.length) { R.route = null; showArc([]); say('Llegaste'); return; } const J = R.route[R.i]; if (J.s.distanceTo(pl.pos) > 1.2) { R.route = null; showArc([]); return; } startHop(J); } }
    else if (!pl.ground && !pl.pj && pl.state !== 'climb') { /* cayendo después de un salto: esperar */ }
  }
  // gesto: toque corto sin arrastrar sobre el juego
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; }, { passive: true });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || down.id !== e.pointerId) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (d > 12 || dt > 320 || !inLab() || !CFG.tocar || self.HM_QUIEN === 'lobo') return;
    const g = pickAt(e.clientX, e.clientY); if (g) goTo(g);
  });
  const CFG = { tocar: true, elegir: true, brillo: true };
  try { Object.assign(CFG, JSON.parse(localStorage.getItem('hm-rutas') || '{}')); } catch (e) {}
  const prevIn = self.HM_INPUT;
  self.HM_INPUT = r => { r = prevIn ? prevIn(r) : r; A.inp = { x: r.x || 0, y: r.y || 0 }; A.realMag = Math.hypot(r.x || 0, r.y || 0);
    if (R.walk) { const dx = R.walk.x - pl.pos.x, dz = R.walk.z - pl.pos.z, d = Math.hypot(dx, dz); R.walkT = (R.walkT || 0) + 1 / 60;
      if (d < 0.3 || A.realMag > 0.3 || edge.jump || R.walkT > 8) R.walk = null;
      else { const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), m = d > 2.5 ? 1 : d > 1 ? 0.62 : 0.34, ux = dx / d, uz = dz / d; return Object.assign({}, r, { x: (ux * rx + uz * rz) * m, y: (ux * fx + uz * fz) * m }); } }
    return r; };

  /* ---------- 3) lo que se puede usar brilla ---------- */
  const GL = new Map(), glM = new T.MeshBasicMaterial({ color: 0x7fe7ff, transparent: true, opacity: 0, depthWrite: false });
  function glowTick() {
    if (!CFG.brillo) { for (const m of GL.values()) m.visible = false; return; }
    const t = performance.now() / 1000;
    for (const [b, m] of GL) if (b.dead) { m.visible = false; scene.remove(m); GL.delete(b); }   // cajas que se sacaron (sala de pruebas)
    for (const b of boxes) {
      const usable = b.bar || (b.max.y - b.min.y <= 0.35 && Math.max(b.max.x - b.min.x, b.max.z - b.min.z) >= 1 && b.min.y > pl.pos.y + 0.6) || b.tree; if (!usable || !b.id) continue;
      const c = V((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2), d = c.distanceTo(pl.pos);
      let m = GL.get(b); if (!m && d < 9) { const s = b.tree ? 1.08 : 1.6; m = new T.Mesh(new T.BoxGeometry((b.max.x - b.min.x) * (b.tree ? s : 1.02) + (b.tree ? 0 : 0.06), b.tree ? 0.06 : (b.max.y - b.min.y) + 0.06, (b.max.z - b.min.z) * (b.tree ? s : 1.02) + (b.tree ? 0 : 0.06)), glM.clone()); m.renderOrder = 996; scene.add(m); GL.set(b, m); }
      if (!m) continue; m.position.copy(c); if (b.tree) m.position.y = pl.pos.y + 1.6 + Math.sin(t * 2 + c.x) * 0.15;
      const reach = Math.abs(c.y - pl.pos.y) < (b.tree ? 4 : 2.4); m.visible = d < 9; m.material.opacity = d < 9 ? (reach ? 0.35 + 0.2 * Math.sin(t * 4) : 0.12) * (1 - d / 9) : 0;
    }
  }

  function tick(dt) { if (CFG.elegir) airTick(dt); else land.visible = pick.visible = false; routeTick(dt); glowTick(); }

  /* ---------- 🗺 ir a una zona ---------- */
  const css = document.createElement('style');
  css.textContent = '#zonaBtn{position:fixed;right:max(8px,env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top,0px));margin-right:54px;z-index:71;min-width:46px;min-height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(14,12,22,.78);color:#fff;font:600 18px/1 system-ui,sans-serif}' +
    '#zonaMenu{position:fixed;right:max(8px,env(safe-area-inset-right));top:calc(58px + env(safe-area-inset-top,0px));z-index:72;display:none;flex-direction:column;gap:6px;background:rgba(14,12,22,.92);border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:8px;font:600 14px system-ui,sans-serif}#zonaMenu.open{display:flex}#zonaMenu button{min-height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:inherit;text-align:left;padding:0 12px}' +
    '#zonaMenu label{display:flex;gap:8px;align-items:center;color:#ddd;font-weight:500;font-size:13px;padding:2px}';
  document.head.appendChild(css);
  const zb = document.createElement('button'); zb.type = 'button'; zb.id = 'zonaBtn'; zb.textContent = '🗺'; zb.setAttribute('aria-label', 'Ir a una zona');
  const zm = document.createElement('div'); zm.id = 'zonaMenu';
  const ZONAS = [['🏁 Inicio del Laboratorio', () => { try { HM_LAB.enter(); } catch (e) {} }], ['🌳 Zona de agilidad', () => put(ZP(), Math.PI / 2)], ['🪜 Escalera de plataformas', () => put(V(25, LY + 0.05, LZ + 55), Math.PI * 0.8)],
    ['🌿 Bosque de ramas', () => put(V(30, LY + 0.05, LZ + 26), Math.PI)], ['➖ Escalera de barras', () => put(V(52, LY + 1.05, LZ + 46), 0)], ['🗼 Torre de caídas', () => put(V(53, LY + 0.05, LZ + 70), Math.PI / 2)]];
  self.HM_ZONAS_EXTRA = ZONAS;   // las entregas siguientes agregan las suyas aquí
  function drawMenu() { zm.innerHTML = ZONAS.map((z, i) => `<button type="button" data-z="${i}">${z[0]}</button>`).join('') + [['tocar', 'Tocar para ir (y rutas)'], ['elegir', 'Elegir dónde caer'], ['brillo', 'Brillo en lo que se usa']].map(([k, n]) => `<label><input type="checkbox" data-k="${k}" ${CFG[k] ? 'checked' : ''}>${n}</label>`).join(''); }
  for (const el of [zb, zm]) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  zb.addEventListener('click', e => { e.preventDefault(); drawMenu(); zm.classList.toggle('open'); zb.blur(); });
  zm.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const z = ZONAS[+b.dataset.z]; zm.classList.remove('open'); if (!inLab()) try { HM_LAB.enter(); } catch (er) {} if (!built && !self.HM_SOLO_SALA) build(); if (z) setTimeout(z[1], 60); });
  zm.addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; CFG[k] = e.target.checked; try { localStorage.setItem('hm-rutas', JSON.stringify(CFG)); } catch (er) {} });
  document.body.appendChild(zb); document.body.appendChild(zm);
  self.HM_RUTAS = { CFG, R, A, build, route, goTo, pickAt, predict, put, ZP, LY, LZ, bx: (...a) => bx(...a), get built() { return built; } };
})();
} catch (e) { console.error('Rutas', e); }
