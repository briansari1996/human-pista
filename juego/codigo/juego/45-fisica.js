try {   // Escenario 1 · física real (Entrega 5, 28 nov 2026)
/* Motor de física probado (cannon-es, se carga desde el mismo CDN que three.js; si falla, usa cannon.js clásico).
   · Funciona en el Escenario 1: el suelo y el árbol (tronco y ramas) son sólidos para la física.
   · El personaje es un cuerpo que empuja: lo que toca se mueve según su peso (una pelota sale volando, una caja grande apenas se corre).
     Al caer fuerte cerca de algo, la onda lo empuja.
   · El viento (HM_VIENTO) empuja lo liviano.
   · El árbol: si lo sacudes, caen frutos que ruedan (hasta 10 a la vez; se van solos después de un rato).
   · Botón 🧪 (solo en el escenario): soltar pelota, caja grande, caja chica, viga, piedra; «🧹» saca todo. Las cajas y la viga
     se pueden pisar y trepar (su caja de colisión sigue al objeto).
   · Cielo de día en el escenario (vuelve al de la sala al salir). self.HM_FIS3 para pruebas y para la entrega 6 (objetos). */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const say = t => { try { flash(t, '#b8e39a'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const ESC = () => self.HM_ESC;
  const F = { C: null, world: null, loading: null, failed: false, objs: [], player: null, mats: {}, fruits: 0, wasG: true, maxY: 0, nid: 0 };
  const GRAV = 22;

  /* ---------- cargar el motor ---------- */
  function load() {
    if (F.C || F.loading || F.failed) return F.loading;
    F.loading = import('https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js').then(m => { F.C = m; F.es = true; init(); })
      .catch(() => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/cannon@0.6.2/build/cannon.min.js'; s.onload = () => { if (self.CANNON) { F.C = self.CANNON; F.es = false; init(); ok(); } else no(); }; s.onerror = no; document.head.appendChild(s); }))
      .catch(e => { F.failed = true; console.error('Física', e); say('No se pudo cargar la física (sin internet)'); })
      .finally(() => { F.loading = null; });
    return F.loading;
  }
  function init() {
    const C = F.C, E = ESC(); if (!E) return;
    const w = new C.World(); w.gravity.set(0, -GRAV, 0); try { w.broadphase = new C.SAPBroadphase(w); } catch (e) {} w.allowSleep = true;
    try { w.solver.iterations = 8; } catch (e) {}
    const mG = new C.Material('suelo'), mO = new C.Material('objeto'), mB = new C.Material('pelota');
    w.addContactMaterial(new C.ContactMaterial(mG, mO, { friction: 0.5, restitution: 0.18 }));
    w.addContactMaterial(new C.ContactMaterial(mO, mO, { friction: 0.45, restitution: 0.12 }));
    w.addContactMaterial(new C.ContactMaterial(mG, mB, { friction: 0.35, restitution: 0.72 }));
    w.addContactMaterial(new C.ContactMaterial(mO, mB, { friction: 0.3, restitution: 0.6 }));
    F.mats = { mG, mO, mB }; F.world = w;
    // suelo
    const g = new C.Body({ mass: 0, material: mG }); g.addShape(new C.Plane()); g.quaternion.setFromAxisAngle(new C.Vec3(1, 0, 0), -Math.PI / 2); g.position.set(E.EX, E.LY, E.EZ); w.addBody(g);
    // el árbol: sus cajas de colisión (tronco y ramas) también son sólidas para los objetos
    for (const b of boxes) if (b.esc && b.arbol) {
      const hx = (b.max.x - b.min.x) / 2, hy = (b.max.y - b.min.y) / 2, hz = (b.max.z - b.min.z) / 2;
      const s = new C.Body({ mass: 0, material: mG }); s.addShape(new C.Box(new C.Vec3(hx, hy, hz))); s.position.set(b.min.x + hx, b.min.y + hy, b.min.z + hz); w.addBody(s);
    }
    // el personaje: dos esferas (piernas y pecho) que empujan; la de abajo queda sobre los pies para no empujar lo que pisas
    const P = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: mO });
    P.addShape(new C.Sphere(0.4), new C.Vec3(0, 0.6, 0)); P.addShape(new C.Sphere(0.36), new C.Vec3(0, 1.3, 0)); w.addBody(P); F.player = P;
    say('Física lista');
  }

  /* ---------- objetos ---------- */
  const TYPES = {
    pelota: { n: '⚽ Pelota', m: 0.45, mk: C => new C.Sphere(0.35), geo: () => new T.SphereGeometry(0.35, 20, 14), col: 0xf2c14e, mat: 'mB', area: 0.38, solid: false },
    caja: { n: '📦 Caja grande', m: 18, mk: C => new C.Box(new C.Vec3(0.5, 0.5, 0.5)), geo: () => new T.BoxGeometry(1, 1, 1), col: 0xa0784e, area: 1, solid: true },
    cajita: { n: '🧊 Caja chica', m: 3, mk: C => new C.Box(new C.Vec3(0.25, 0.25, 0.25)), geo: () => new T.BoxGeometry(0.5, 0.5, 0.5), col: 0xc29a62, area: 0.25, solid: false },
    viga: { n: '🪵 Viga', m: 25, mk: C => new C.Box(new C.Vec3(1.5, 0.2, 0.2)), geo: () => new T.BoxGeometry(3, 0.4, 0.4), col: 0x7a5a3a, area: 1.2, solid: true },
    piedra: { n: '🪨 Piedra', m: 40, mk: C => new C.Sphere(0.45), geo: () => new T.IcosahedronGeometry(0.47, 0), col: 0x8a8580, area: 0.6, solid: true },
    piedrita: { n: 'Piedrita', m: 0.3, mk: C => new C.Sphere(0.07), geo: () => new T.IcosahedronGeometry(0.075, 0), col: 0x9a948c, area: 0.02, solid: false },
    palito: { n: 'Palito', m: 0.2, mk: C => new C.Box(new C.Vec3(0.3, 0.025, 0.025)), geo: () => new T.BoxGeometry(0.6, 0.05, 0.05), col: 0x8a6a45, area: 0.03, solid: false },
    tronco: { n: '🪵 Tronco', m: 60, mk: C => C.Cylinder && F.es ? new C.Cylinder(0.33, 0.33, 3, 10) : new C.Box(new C.Vec3(0.3, 1.5, 0.3)), geo: () => new T.CylinderGeometry(0.33, 0.33, 3, 10), col: 0x6b4a33, area: 1, solid: true },
    fruto: { n: 'Fruto', m: 0.15, mk: C => new C.Sphere(0.11), geo: () => new T.SphereGeometry(0.11, 12, 8), col: 0xd9483b, mat: 'mB', area: 0.04, solid: false, life: 25 }
  };
  const GEO = {};
  function spawn(kind, pos, vel, quat) {
    if (!F.world) return null; const C = F.C, D = TYPES[kind]; if (!D) return null;
    if (F.objs.length >= 70) remove(F.objs.find(o => o.kind !== 'caja' && o.kind !== 'viga') || F.objs[0]);
    const b = new C.Body({ mass: D.m, material: F.mats[D.mat || 'mO'] }); b.addShape(D.mk(C)); b.position.set(pos.x, pos.y, pos.z);
    b.linearDamping = kind === 'pelota' ? 0.12 : 0.05; b.angularDamping = kind === 'pelota' ? 0.15 : 0.3;
    if (quat) b.quaternion.set(quat.x, quat.y, quat.z, quat.w); else b.quaternion.setFromAxisAngle(new C.Vec3(0, 1, 0), Math.random() * Math.PI * 2);
    if (vel) b.velocity.set(vel.x, vel.y, vel.z);
    try { b.sleepSpeedLimit = 0.15; b.sleepTimeLimit = 0.8; } catch (e) {}
    F.world.addBody(b);
    const m = new T.Mesh(GEO[kind] || (GEO[kind] = D.geo()), new T.MeshLambertMaterial({ color: D.col, flatShading: kind === 'piedra' })); m.castShadow = m.receiveShadow = true;
    if (kind === 'caja' || kind === 'cajita' || kind === 'viga') { try { m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry), edgeMat)); } catch (e) {} }
    scene.add(m);
    const o = { kind, body: b, mesh: m, D, t: 0, box: null };
    if (D.solid) { o.box = { min: V(), max: V(), id: 96000 + (F.nid++), lab: 1, esc: 1, phys: o, inv: true }; boxes.push(o.box); }
    F.objs.push(o); sync(o); return o;
  }
  function remove(o) {
    if (!o) return; try { F.world.removeBody(o.body); } catch (e) {} scene.remove(o.mesh);
    if (o.box) { const i = boxes.indexOf(o.box); if (i >= 0) boxes.splice(i, 1); o.box.dead = true; }
    const i = F.objs.indexOf(o); if (i >= 0) F.objs.splice(i, 1); if (o.kind === 'fruto') F.fruits--;
  }
  function clearAll() { for (const o of F.objs.slice()) remove(o); F.fruits = 0; }
  function sync(o) {
    const b = o.body; o.mesh.position.set(b.position.x, b.position.y, b.position.z); o.mesh.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    if (o.box) { try { b.updateAABB(); const A = b.aabb; o.box.min.set(A.lowerBound.x, A.lowerBound.y, A.lowerBound.z); o.box.max.set(A.upperBound.x, A.upperBound.y, A.upperBound.z); } catch (e) {} }
  }
  function front(d, up) { const f = V(Math.sin(pl.face), 0, Math.cos(pl.face)); return pl.pos.clone().addScaledVector(f, d).add(V(0, up, 0)); }

  /* ---------- cada paso ---------- */
  const _f = { x: 0, y: 0, z: 0 };
  function step(gdt) {
    const C = F.C, w = F.world, E = ESC(), W = self.HM_VIENTO;
    // el personaje
    const P = F.player; P.position.set(pl.pos.x, pl.pos.y, pl.pos.z); P.velocity.set(pl.vel.x, pl.vel.y, pl.vel.z);
    // empujar algo pesado te frena según su peso (caja grande ≈ a paso lento)
    for (const o of F.objs) { if (!o.box || !pl.ground) continue; const B = o.box, px = cl(pl.pos.x, B.min.x, B.max.x), pz = cl(pl.pos.z, B.min.z, B.max.z), dx = px - pl.pos.x, dz = pz - pl.pos.z, d = Math.hypot(dx, dz);
      if (d > pl.r + 0.12 || pl.pos.y > B.max.y - 0.2 || pl.pos.y + 1.6 < B.min.y || d < 1e-4) continue;
      const into = (pl.vel.x * dx + pl.vel.z * dz) / d; if (into <= 0) continue;
      const vmax = cl(4 / o.D.m, 0.1, 1) * P.speed; if (into > vmax) { const k = (into - vmax) / d; pl.vel.x -= dx * k; pl.vel.z -= dz * k; }
      try { o.body.wakeUp(); } catch (e) {} o.body.velocity.x += dx / d * Math.min(into, vmax) * 0.5; o.body.velocity.z += dz / d * Math.min(into, vmax) * 0.5; }
    P.velocity.set(pl.vel.x, pl.vel.y, pl.vel.z);
    // viento sobre lo liviano
    if (W) for (const o of F.objs) { const k = W.k * o.D.area * 2.2; if (k * 3 < o.D.m * 0.5 && o.kind !== 'pelota' && o.kind !== 'fruto') continue; const fv = new C.Vec3(W.dir.x * k, 0, W.dir.z * k); o.body.applyForce(fv, o.body.position); if (o.body.sleepState) try { o.body.wakeUp(); } catch (e) {} }
    // al caer fuerte, la onda empuja lo que está cerca
    if (!F.wasG && pl.ground) { const drop = F.maxY - pl.pos.y; if (drop > 1.5) for (const o of F.objs) { const dx = o.body.position.x - pl.pos.x, dz = o.body.position.z - pl.pos.z, d = Math.hypot(dx, dz); if (d < 3.2 && d > 0.01) { const k = Math.min(10, drop * 1.6) * (1 - d / 3.2) * Math.min(1, o.D.m); try { o.body.wakeUp(); } catch (e) {} o.body.applyImpulse(new C.Vec3(dx / d * k, k * 0.8, dz / d * k), o.body.position); } } }
    F.wasG = pl.ground; F.maxY = pl.ground ? pl.pos.y : Math.max(F.maxY, pl.pos.y);
    // frutos del árbol si lo sacudes
    try { const S = E.S; if (S.shake > 0.3 && F.fruits < 10 && Math.random() < S.shake * gdt * 3) { const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 2.6; const o = spawn('fruto', V(E.EX + Math.cos(a) * r, E.LY + 8.2 + Math.random() * 1.5, E.EZ + Math.sin(a) * r)); if (o) F.fruits++; } } catch (e) {}
    w.step(1 / 60, gdt, 3);
    for (const o of F.objs.slice()) { o.t += gdt; sync(o); if ((o.D.life && o.t > o.D.life) || o.body.position.y < E.LY - 30) remove(o); }
  }

  /* ---------- cielo de día en el escenario ---------- */
  const DAY = { top: new T.Color(0x4f93d6), mid: new T.Color(0x9fcbe8), bot: new T.Color(0xe6eedd), fog: new T.Color(0xc9dde6) };
  const SK = { saved: null, k: 0 };
  function skyTick(dt, here) {
    try {
      const U = sky.material.uniforms, H = scene.children.find(o => o.isHemisphereLight);
      if (here && !SK.saved) SK.saved = { top: U.top.value.clone(), mid: U.mid.value.clone(), bot: U.bot.value.clone(), fog: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far, h: H ? H.intensity : 0, s: sun.intensity, sc: sun.color.clone() };
      if (!SK.saved) return;
      SK.k = cl(SK.k + (here ? dt : -dt) * 0.8, 0, 1); const k = SK.k * SK.k * (3 - 2 * SK.k), O = SK.saved;
      const D = self.HM_CLIMA && HM_CLIMA.sky ? HM_CLIMA.sky() : { top: DAY.top, mid: DAY.mid, bot: DAY.bot, fog: DAY.fog, near: 55, far: 240, hemi: 0.95, sun: 1.35 };   // el clima (47) manda el cielo según la hora y el tiempo
      U.top.value.copy(O.top).lerp(D.top, k); U.mid.value.copy(O.mid).lerp(D.mid, k); U.bot.value.copy(O.bot).lerp(D.bot, k);
      scene.fog.color.copy(O.fog).lerp(D.fog, k); scene.fog.near = O.near + (D.near - O.near) * k; scene.fog.far = O.far + (D.far - O.far) * k;
      if (H) H.intensity = O.h + (D.hemi - O.h) * k; sun.intensity = O.s + (D.sun - O.s) * k; if (D.sunCol) sun.color.copy(O.sc).lerp(D.sunCol, k); else sun.color.copy(O.sc);
      if (!here && SK.k <= 0) SK.saved = null;
    } catch (e) {}
  }

  /* ---------- botón 🧪 ---------- */
  const css = document.createElement('style');
  css.textContent = '#fisBtn{position:fixed;right:calc(8px + env(safe-area-inset-right,0px));top:calc(41vh + 108px);z-index:71;width:52px;height:46px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(14,12,22,.78);color:#fff;font-size:20px;display:none}' +
    '#fisP{position:fixed;right:68px;top:calc(41vh + 40px);z-index:73;display:none;flex-direction:column;gap:6px;background:rgba(14,12,22,.94);border:1px solid rgba(184,227,154,.4);border-radius:14px;padding:10px;font:600 13px system-ui,sans-serif;color:#eee}#fisP.open{display:flex}#fisP b{color:#b8e39a;font-size:13px}#fisP button{all:unset;cursor:pointer;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.16)}' +
    'html.hm-rep #fisBtn{visibility:hidden}';
  document.head.appendChild(css);
  const fb = document.createElement('button'); fb.type = 'button'; fb.id = 'fisBtn'; fb.textContent = '🧪'; fb.setAttribute('aria-label', 'Probar la física');
  const fp = document.createElement('div'); fp.id = 'fisP';
  fp.innerHTML = '<b>🧪 Soltar frente a ti</b>' + ['pelota', 'caja', 'cajita', 'viga', 'piedra'].map(k => `<button type="button" data-k="${k}">${TYPES[k].n}</button>`).join('') + '<button type="button" data-k="x">🧹 Sacar todo</button>';
  for (const el of [fb, fp]) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  fb.addEventListener('click', e => { e.preventDefault(); fp.classList.toggle('open'); fb.blur(); });
  fp.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
    if (k === 'x') { clearAll(); say('Escenario limpio'); fp.classList.remove('open'); return; }
    if (!F.world) { say(F.failed ? 'La física no cargó' : 'Cargando la física…'); load(); return; }
    spawn(k, front(2.4, k === 'viga' ? 1.2 : 1.6)); });
  document.body.appendChild(fb); document.body.appendChild(fp);

  /* ---------- cada cuadro ---------- */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      const E = ESC(), on = inLab() && E && E.S.built && E.inside();
      fb.style.display = on ? 'block' : 'none'; if (!on) fp.classList.remove('open');
      skyTick(dt, !!on);
      if (!on) return;
      if (!F.world) { load(); return; }
      if (self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on) return;
      const gdt = Math.min(0.05, dt) * (typeof SLOWM !== 'undefined' ? SLOWM.k : 1); if (gdt > 0) step(gdt);
    } catch (e) { console.error('Física', e); }
  };
  self.HM_FIS3 = { F, TYPES, load, spawn, remove, clearAll, front };
})();
} catch (e) { console.error('Física', e); }
