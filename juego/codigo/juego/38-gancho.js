try {   // Entrega 4 · Gancho astral (látigo espectral) (25 nov 2026)
/* Botón 🪝 (táctil, donde estaba «Golpe»), tecla G o RB en el mando.
   · Apunta solo: busca a tu alcance (16 m) anclas de luz, barras, ramas, troncos y bordes de muros altos; el mejor (hacia donde
     mira la cámara y hacia arriba) se marca con una mira. Las entregas siguientes suman puntos (el lobo anclado) con HM_GANCHO.addTarget.
   · Tocar 🪝 = lanzar. A un ancla / barra / rama / tronco: quedas colgado de una cuerda de verdad (péndulo con gravedad, la cuerda se
     tensa, el stick da impulso hacia donde empujas). Al borde de un muro: el látigo te tira hasta el borde y trepas.
   · Colgado: 🪝 otra vez = soltarte con todo el impulso · Saltar = soltarte con impulso extra y vuelta · Esquivar (mantener) = recoger
     la cuerda y subir hacia el punto (tirón). Si tocas el suelo, se suelta solo.
   · Cuerda de energía (celeste-violeta) desde la mano; la mano y el cuerpo se alinean con la cuerda.
   · Zona del gancho en 🗺: islas sobre el vacío con anclas de luz, un muro de 11 m para subir de un tirón y una cadena de anclas.
   self.HM_GANCHO para pruebas y para el lobo (Entrega 5). */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const RANGE = 16, say = t => { try { flash(t, '#c9a8ff'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const K = () => model.scale.x || 1;
  const G = { on: false, a: V(), tg: null, L: 3, v: V(), p: V(), t: 0, throwT: 0, zip: false, cd: 0, best: null, findT: 0, press: false, held: 0, extra: [] };
  const ORBS = [];

  /* ---------- zona del gancho ---------- */
  let built = false; const LY = 20, LZ = 260;
  function bx(x, y, z, w, h, d, c, o) { const b = addBox(x, LY + y, LZ + z, w, h, d, c); b.lab = 1; b.zona = 2; if (o) Object.assign(b, o); return b; }
  const orbG = new T.SphereGeometry(0.22, 16, 12), orbM = new T.MeshBasicMaterial({ color: 0xc9a8ff }), haloM = new T.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.35, depthWrite: false });
  function orb(x, y, z) { const g = new T.Group(); g.position.set(x, LY + y, LZ + z); const s = new T.Mesh(orbG, orbM), h = new T.Mesh(new T.SphereGeometry(0.42, 16, 12), haloM); g.add(s, h); scene.add(g); ORBS.push({ p: g.position, g, h }); return g; }
  function build() {
    if (built) return; built = true;
    const G1 = 0x55607a, G2 = 0x6a7a96, GO = 0xf2c14e, WL = 0x7d6a9a;
    bx(40, -1, 84, 10, 1, 8, G1);                         // isla de salida (z 80–88)
    orb(40, 6.5, 93);                                     // sobre el primer vacío (10 m)
    bx(40, -1, 102, 8, 1, 8, G2);                         // isla 2
    orb(38, 8.5, 111.5);                                  // segundo vacío (11 m) y más alto
    bx(40, 2, 120, 6, 1, 6, G2);                          // isla 3 (3 m más arriba)
    bx(51, -1, 121, 4, 12, 4, WL);                        // muro de 11 m: lánzate a su borde y trepa
    bx(51, 11, 121, 4, 0.01, 4, GO);
    // cadena de anclas en zigzag sobre el vacío hasta la meta
    [[34, 8, 132], [46, 9, 140], [34, 9.5, 148], [46, 10, 156]].forEach(([x, y, z]) => orb(x, y, z));
    bx(40, 1, 166, 8, 1, 6, GO);                          // meta
    // barras altas para mezclar con el columpio normal
    bx(28, 5, 110, 0.12, 0.12, 4, 0xd9c48a, { bar: true }); bx(28, -1, 102, 4, 1, 4, G1);
  }
  const ZP = () => V(40, LY + 0.05, LZ + 84);
  let lastZ = false;
  const zonas = self.HM_ZONAS_EXTRA; if (zonas) zonas.push(['🪝 Zona del gancho', () => { build(); putZ(); }]);
  function putZ() { pl.pos.copy(ZP()); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = 0; try { setState('idle'); cam.cur.set(pl.pos.x, pl.pos.y + 1.5, pl.pos.z); cam.yaw = Math.PI; } catch (e) {} }

  /* ---------- objetivos ---------- */
  const grip = () => V(pl.pos.x, pl.pos.y + 1.55 * K(), pl.pos.z);
  function seeClear(a, b, skip) {   // la línea entre a y b no cruza cajas
    for (let i = 1; i < 10; i++) { const u = i / 10, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u;
      for (const bb of boxes) if (bb !== skip && bb.id && x > bb.min.x && x < bb.max.x && y > bb.min.y && y < bb.max.y && z > bb.min.z && z < bb.max.z) return false; }
    return true;
  }
  function targets() {
    const out = [], g = grip();
    for (const o of ORBS) out.push({ p: o.p.clone(), kind: 'orb' });
    for (const b of boxes) {
      if (!b.id) continue; const sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z;
      if (b.bar || (sy <= 0.35 && Math.max(sx, sz) >= 1 && Math.min(sx, sz) <= 0.35)) { const y = (b.min.y + b.max.y) / 2, p = V(cl(g.x, b.min.x + 0.1, b.max.x - 0.1), y, cl(g.z, b.min.z + 0.1, b.max.z - 0.1)); out.push({ p, kind: 'bar', b }); continue; }
      if (b.tree && !b.spider) { const y = Math.min(b.max.y - 0.4, g.y + 3.2); out.push({ p: V((b.min.x + b.max.x) / 2, y, (b.min.z + b.max.z) / 2), kind: 'tree', b }); continue; }
      if (b.spider && b.max.y - g.y > 7) continue;   // pilares altos: se usan para columpiarse (41); el borde solo cuando estás cerca de la punta
      if (b.max.y - pl.pos.y > 2.2 && sy > 1.5 && Math.min(sx, sz) > 0.6) {   // borde de muro alto
        const cx = cl(g.x, b.min.x, b.max.x), cz = cl(g.z, b.min.z, b.max.z), dx = g.x - cx, dz = g.z - cz, d = Math.hypot(dx, dz); if (d < 0.3) continue;
        const n = Math.abs(dx) > Math.abs(dz) ? V(Math.sign(dx), 0, 0) : V(0, 0, Math.sign(dz));
        const p = V(n.x ? (n.x > 0 ? b.max.x : b.min.x) : cl(g.x, b.min.x + 0.3, b.max.x - 0.3), b.max.y, n.z ? (n.z > 0 ? b.max.z : b.min.z) : cl(g.z, b.min.z + 0.3, b.max.z - 0.3));
        if (freeAt(p.x - n.x * 0.5, b.max.y + 0.02, p.z - n.z * 0.5, 1.8)) out.push({ p, kind: 'ledge', b, n });
      }
    }
    for (const f of G.extra) { try { const t = f(); if (Array.isArray(t)) out.push(...t); else if (t) out.push(t); } catch (e) {} }
    return out;
  }
  function findBest() {
    const g = grip(); let fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), best = null;
    { const hv = Math.hypot(pl.vel.x, pl.vel.z); if (!pl.ground && hv > 4) { fx = fx * 0.4 + pl.vel.x / hv * 0.6; fz = fz * 0.4 + pl.vel.z / hv * 0.6; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; } }   // en el aire y rápido: apunta hacia donde vas
    for (const t of targets()) {
      const d = t.p.distanceTo(g); if (d > (t.range || RANGE) || d < 1.2) continue;
      const dy = t.p.y - g.y; if (t.kind !== 'ledge' && dy < 0.6) continue; if (t.kind === 'ledge' && dy < -0.5) continue;
      const hx = t.p.x - g.x, hz = t.p.z - g.z, hd = Math.hypot(hx, hz) || 1, ang = Math.acos(cl((hx * fx + hz * fz) / hd, -1, 1)); if (ang > 1.4 && hd > 1.5) continue;
      if (!seeClear(g, t.p, t.b)) continue;
      const sc = ang * 1.6 + d / RANGE + (t.kind === 'orb' || t.kind === 'wolf' ? -0.35 : t.kind === 'ledge' ? 0.15 : 0) - Math.min(1, dy / 8) * 0.25 + (t.bonus || 0);
      if (!best || sc < best.sc) best = Object.assign({ sc, d }, t);
    }
    return best;
  }

  /* ---------- columpio de araña: reglas compartidas por el lanzamiento y el arco previsto (Pulido 1) ---------- */
  const OFF = () => 1.55 * K();
  function floorBelow(p) { return topUnder(p.x, p.z, p.y + 0.3, 0.2).y; }
  // el punto más bajo del arco: nunca más de 2 m bajo donde lanzaste ni a menos de 2,5 m del suelo
  function spiderMinY(p) { return Math.max(floorBelow(p) + 2.5, p.y - 2); }
  function spiderLaunch(B, p, v, ground) {
    const gp = V(p.x, p.y + OFF(), p.z), dirA = B.p.clone().sub(gp).normalize(), hv = Math.hypot(v.x, v.z), fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    let ux = hv > 1 ? v.x / hv : fx, uz = hv > 1 ? v.z / hv : fz;
    if (ground) { const hx = B.p.x - gp.x, hz = B.p.z - gp.z, hl = Math.hypot(hx, hz) || 1; v.x += hx / hl * 5; v.z += hz / hl * 5; v.y = Math.max(v.y, 10.5); }   // desde el suelo: despegue fuerte
    else { const want = 9.5; if (hv < want) { v.x += ux * (want - hv); v.z += uz * (want - hv); } v.x += ux * 2.5; v.z += uz * 2.5; v.addScaledVector(dirA, 1.5); }   // en el aire: tirón hacia adelante que llena el arco
  }
  const spiderL0 = (dist, ground) => Math.max(2, ground ? dist * 0.9 : dist * 0.97);
  function spiderLmax(a, minY) { return Math.max(4, a.y - OFF() - minY); }

  /* ---------- visual: mira y cuerda ---------- */
  const mira = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(32, 32, 22, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#ffd54a'; x.beginPath(); x.arc(32, 32, 6, 0, Math.PI * 2); x.fill();
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), color: 0xffd54a, depthTest: false, transparent: true })); s.scale.set(0.7, 0.7, 1); s.renderOrder = 999; s.visible = false; scene.add(s); return s; })();
  // Pulido 1: la cuerda es una curva de 10 tramos: cuelga si está floja, vibra al tensarse y se pone dorada en la salida perfecta
  const ropeM = new T.MeshBasicMaterial({ color: 0xb79bff, transparent: true, opacity: 0.95, depthWrite: false }), glowM = new T.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.25, depthWrite: false });
  const NSEG = 10, rope = new T.Group(), ropeGlow = new T.Group(), segG = new T.CylinderGeometry(0.022, 0.022, 1, 6, 1, true), segGG = new T.CylinderGeometry(0.06, 0.06, 1, 6, 1, true);
  for (let i = 0; i < NSEG; i++) { const a = new T.Mesh(segG, ropeM), b = new T.Mesh(segGG, glowM); a.renderOrder = 998; rope.add(a); ropeGlow.add(b); }
  rope.visible = ropeGlow.visible = false; scene.add(rope, ropeGlow);
  const _up = V(0, 1, 0), C_R = new T.Color(0xb79bff), C_G = new T.Color(0x8fe9ff), C_P = new T.Color(0xffd54a);
  function drawRope(from, to) {
    const d = to.clone().sub(from), L = d.length(); if (L < 0.01) return; const dn = d.clone().normalize();
    const side = V().crossVectors(dn, _up); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
    const sag = Math.min(1.2, (G.slack || 0) * 0.6), vib = (G.vib || 0), ph = performance.now() / 1000 * 38;
    const pt = u => from.clone().addScaledVector(d, u).add(V(0, -sag * 4 * u * (1 - u), 0)).addScaledVector(side, vib * Math.sin(Math.PI * u * 3) * Math.sin(ph) * (1 - u * 0.3));
    let a = pt(0);
    for (let i = 0; i < NSEG; i++) { const b = pt((i + 1) / NSEG), s = b.clone().sub(a), l = s.length(); if (l > 1e-4) for (const m of [rope.children[i], ropeGlow.children[i]]) { m.position.copy(a).addScaledVector(s, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(_up, s.multiplyScalar(1 / l)); } a = b; }
    rope.visible = ropeGlow.visible = true;
    const k = G.perf ? 1 : 0; ropeM.color.copy(C_R).lerp(C_P, k); glowM.color.copy(C_G).lerp(C_P, k); glowM.opacity = 0.25 + k * 0.3;
  }
  // arco previsto (puntos) antes de lanzar a un anclaje alto
  const arcPts = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 12, 0, Math.PI * 2); x.fill();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(24 * 3), 3));
    const m = new T.Points(g, new T.PointsMaterial({ size: 0.22, map: new T.CanvasTexture(c), color: 0x8fe9ff, transparent: true, opacity: 0.75, depthWrite: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; })();
  function simArc(B) {
    const p = pl.pos.clone(), v = pl.vel.clone(), ground = pl.ground, minY = spiderMinY(p); spiderLaunch(B, p, v, ground);
    const a = B.p, off = OFF(); let L = spiderL0(V(p.x, p.y + off, p.z).distanceTo(a), ground); const out = [], gr = P.grav * 0.95, h = 1 / 120;
    for (let i = 0; i < 168; i++) {
      const t = i * h; v.y -= gr * h; const q = V(p.x, p.y + off, p.z), rd = q.clone().sub(a).normalize(), tg = v.clone().addScaledVector(rd, -v.dot(rd)), tl = tg.length();
      if (tl > 0.5) v.addScaledVector(tg, (v.y < 0 ? 7 : 2.5) * h / tl); v.multiplyScalar(1 - 0.03 * h); p.addScaledVector(v, h);
      L = Math.max(spiderLmax(a, minY), L - 10 * h);
      const q2 = V(p.x, p.y + off, p.z), dd = q2.clone().sub(a), l = dd.length(); if (l > L) { dd.multiplyScalar(1 / l); p.addScaledVector(dd, L - l); const vr = v.dot(dd); if (vr > 0) v.addScaledVector(dd, -vr); }
      if (i % 7 === 0) out.push(p.clone().add(V(0, 0.9, 0)));
      if (t > 0.5 && v.y > 1.5 && out.length >= 24) break;
    }
    return out.slice(0, 24);
  }
  function showArc(B) {
    if (!B || B.kind !== 'spider') { arcPts.visible = false; return; }
    try { const pts = simArc(B), A = arcPts.geometry.attributes.position; for (let i = 0; i < 24; i++) { const q = pts[Math.min(i, pts.length - 1)]; A.setXYZ(i, q.x, q.y, q.z); } A.needsUpdate = true; arcPts.geometry.setDrawRange(0, pts.length); arcPts.visible = true; } catch (e) { arcPts.visible = false; }
  }

  /* ---------- lanzar, colgar, soltar ---------- */
  const BUSY = new Set(['anclado', 'colgado', 'climb', 'wallclimb', 'roll', 'dodge', 'slide']);
  function canFire() { return inLab() && !G.on && G.cd <= 0 && !BUSY.has(pl.state) && !(self.HM_FIS && HM_FIS.on) && self.HM_QUIEN !== 'lobo'; }
  function fire() {
    if (G.on) { release(false); return; }
    if (!canFire()) return; const B = G.best || findBest(); if (!B) { say('Nada a tu alcance'); return; }
    G.on = true; G.tg = B; G.a.copy(B.p); G.vis = B.vis ? B.vis.clone() : null; G.spider = B.kind === 'spider'; G.slowT = 0; G.unst = 0;
    { const nw = performance.now() / 1000; G.chain = !pl.ground && nw - (G.relT || 0) < 1.6 ? (G.chain || 0) + 1 : 1; if (G.chain >= 2) say('Cadena ×' + G.chain); } G.t = 0; G.throwT = 0.12; G.zip = B.kind === 'ledge'; G.p.copy(pl.pos); G.v.copy(pl.vel);
    const gp = grip(), dist = gp.distanceTo(G.a), dirA = G.a.clone().sub(gp).normalize();
    // el tirón inicial te despega y te lleva hacia el punto (antes, desde el suelo, la cuerda quedaba tensa y no avanzabas)
    if (G.spider) { G.minY = spiderMinY(pl.pos); spiderLaunch(B, G.p, G.v, pl.ground); G.vib = 0.35; try { sfx('slide', 0.18); } catch (e) {} }   // estilo araña: conservas el impulso, el arco queda en el aire
    else if (!G.zip) { G.v.addScaledVector(dirA, pl.ground ? 9 : 5); if (pl.ground) G.v.y = Math.max(G.v.y, 6); }
    else G.v.addScaledVector(dirA, 10);
    G.L = Math.max(1.2, G.zip ? dist : G.spider ? spiderL0(dist, pl.ground) : Math.min(dist * 0.82, dist - 0.6)); G.best0 = dist; G.stuckT = 0; pl.pj = null; pl.ground = false;
    try { setState('air'); sfx('jump', 0.3); } catch (e) {} if (!(G.chain >= 2)) say(G.zip ? 'Gancho: ¡arriba!' : G.spider ? 'Columpio de araña' : 'Gancho');
    if (B.onHook) try { B.onHook(); } catch (e) {}
  }
  function release(boost) {
    if (!G.on) return; G.on = false; rope.visible = ropeGlow.visible = false; G.cd = 0.25;
    const v = G.v.clone(); G.relT = performance.now() / 1000;
    // soltarte subiendo (pasado el punto más bajo) = salida perfecta: más impulso hacia adelante y arriba
    const perf = G.spider && G.perf; if (perf) { v.x *= 1.15; v.z *= 1.15; v.y += 4; try { sfx('jump', 0.5); } catch (e) {} }
    if (boost) { v.multiplyScalar(1.12); v.y = Math.max(v.y, 0) + 5.5; }
    pl.vel.copy(v); pl.ground = false; pl.state = 'air'; try { setState('air'); } catch (e) {} pl.trick = true; pl.jumped = false;   // antes «jumped» hacía caer el doble de rápido al soltar el botón de salto
    if (boost) { const hv = Math.hypot(v.x, v.z); if (hv > 0.5) pl.face = Math.atan2(v.x, v.z); AN.flipDur = 0.6; AN.flipT = 1e-4; AN.flipDir = 1; say(perf ? '¡Perfecto! + vuelta' : '¡Vuelta!'); } else if (perf) say('¡Salida perfecta!');
    if (G.tg && G.tg.onRelease) try { G.tg.onRelease(); } catch (e) {}
  }
  function ledgeArrive() {
    const B = G.tg, n = B.n, top = B.b.max.y; G.on = false; rope.visible = ropeGlow.visible = false; G.cd = 0.3;
    pl.pos.set(B.p.x + n.x * (pl.r + 0.08), top - 1.98, B.p.z + n.z * (pl.r + 0.08)); pl.vel.set(0, 0, 0);
    const ct = pl.pos.clone().addScaledVector(n, -(pl.r * 2 + 0.25)); ct.y = top + 0.01;
    if (freeAt(ct.x, ct.y, ct.z, 1.8)) startTraverse('ledge', { box: B.b, n }, pl.pos, ct, top + 0.05, 0.62, 3, 'Gancho: trepar'); else { pl.state = 'air'; setState('air'); }
  }
  function ropeUpdate(dt) {
    const inp = readInput(); G.t += dt; G.throwT = Math.max(0, G.throwT - dt);
    if (inp.jump) { release(true); return; }
    const reel = G.zip || (inp.slideHeld || G.slideHeld);
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const wx = rx * inp.x + fx * inp.y, wz = rz * inp.x + fz * inp.y;
    if (G.tg && G.tg.live) { const np = G.tg.live(); if (np) G.a.copy(np); else { release(false); return; } }
    const off = 1.55 * K(), n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n, g = P.grav * (G.spider ? 0.95 : 0.82);
    if (G.spider && !reel) { const fl = topUnder(G.a.x, G.a.z, G.a.y - 0.5).y, low = G.a.y - G.L - off; if (low < fl + 0.6) G.L = Math.max(2, G.a.y - off - fl - 0.6);   // el arco nunca raspa el suelo
      const Lm = spiderLmax(G.a, G.minY !== undefined ? G.minY : fl + 2.5); if (G.L > Lm) G.L = Math.max(Lm, G.L - 10 * dt); }   // y tampoco baja de la altura mínima: la cuerda se recoge sola
    for (let i = 0; i < n; i++) {
      if (G.throwT <= 0) {
        G.v.y -= g * h;
        { const q0 = V(G.p.x, G.p.y + off, G.p.z), rd = q0.sub(G.a).normalize(), w = V(wx, 0, wz), wr = w.dot(rd); w.addScaledVector(rd, -wr); G.v.addScaledVector(w, (G.spider ? 14 : 11) * h);
          if (G.spider) { const tg = G.v.clone().addScaledVector(rd, -G.v.dot(rd)), tl = tg.length(); if (tl > 0.5 && G.t < 2.5) G.v.addScaledVector(tg, (G.v.y < 0 ? 7 : 2.5) * h / tl); const sp = G.v.length(); if (sp > 28) G.v.multiplyScalar(28 / sp); } }   // impulso con el stick (solo de lado a lado del péndulo)
        if (reel) { const q = V(G.p.x, G.p.y + off, G.p.z), d = G.a.clone().sub(q), L = d.length(); G.L = Math.max(G.zip ? 0.4 : 0.9, Math.min(G.L, L) - (G.zip ? 22 : 7) * h); if (L > 0.01) G.v.addScaledVector(d.normalize(), (G.zip ? 42 : 12) * h); }
        G.v.multiplyScalar(1 - (G.spider ? 0.03 : 0.12) * h);
      } else G.v.y -= g * h * 0.3;
      const px = G.p.x, pz = G.p.z; G.p.addScaledVector(G.v, h);
      // la cuerda: la mano no puede alejarse más que el largo
      const q = V(G.p.x, G.p.y + off, G.p.z), d = q.clone().sub(G.a), L = d.length();
      if (G.throwT <= 0 && L > G.L) { d.multiplyScalar(1 / L); G.p.addScaledVector(d, G.L - L); const vr = G.v.dot(d); if (vr > 0) G.v.addScaledVector(d, -vr); }
      if (!freeAt(G.p.x, G.p.y + 0.05, G.p.z, 1.6)) { G.p.x = px; G.p.z = pz; G.v.x *= -0.15; G.v.z *= -0.15; }
      const fl = topUnder(G.p.x, G.p.z, G.p.y + 0.4).y;
      if (G.p.y <= fl + 0.02) { G.p.y = Math.max(G.p.y, fl);
        if (G.t > 0.45 && (G.spider ? Math.hypot(G.v.x, G.v.z) < 2 : G.v.y < -1)) { pl.pos.copy(G.p); G.v.y = 0; G.on = false; rope.visible = ropeGlow.visible = false; pl.vel.copy(G.v); pl.ground = true; try { setState('idle'); } catch (e) {} return; }   // cayó al suelo: se suelta
        // tocando el suelo con la cuerda tensa: recoge cuerda y tira para despegarte (no te quedas pegado)
        const q1 = V(G.p.x, G.p.y + off, G.p.z), d1 = G.a.clone().sub(q1), L1 = d1.length(); if (L1 > 0.01) { d1.multiplyScalar(1 / L1); G.v.addScaledVector(d1, (G.spider ? 40 : 30) * h); G.v.y = Math.max(G.v.y, G.spider ? 5 : 3); G.L = Math.min(G.L, L1 - 0.02); }
      }
    }
    pl.pos.copy(G.p); pl.vel.copy(G.v); pl.ground = false; pl.state = 'air';
    { const sp = G.v.length(), r = sp > 0.1 ? G.v.y / sp : 0; G.perf = G.spider && G.t > 0.25 && r > 0.4 && r < 0.75 && Math.hypot(G.v.x, G.v.z) > 6; }   // momento de la salida perfecta (la cuerda se pone dorada)
    { const dd0 = V(G.p.x, G.p.y + off, G.p.z).distanceTo(G.a); G.slack = Math.max(0, G.L - dd0); }
    // ¿avanza? si en 0,45 s no se acercó nada (trabado contra algo), lo resuelve: al borde trepa; si no, se suelta
    { const dd = V(G.p.x, G.p.y + off, G.p.z).distanceTo(G.a); if (dd < (G.best0 || 99) - 0.15) { G.best0 = dd; G.stuckT = 0; } else G.stuckT = (G.stuckT || 0) + dt;
      const slow = G.v.length() < 1.2; G.slowT = slow ? (G.slowT || 0) + dt : 0;   // trabado = quieto un rato (no el instante en lo alto del columpio)
      if (G.stuckT > 0.45 && (G.zip || G.slowT > 0.4)) { if (G.tg.kind === 'ledge' && dd < 3.4) { ledgeArrive(); return; } if (G.zip || dd > 1.5) { G.v.y = Math.max(G.v.y, 7); G.L = Math.max(0.9, dd - 1); G.stuckT = 0.2; if ((G.unst = (G.unst || 0) + 1) > 3) { release(false); return; } } } }
    const hv = Math.hypot(G.v.x, G.v.z); if (hv > 1) { let df = Math.atan2(G.v.x, G.v.z) - pl.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; pl.face += df * Math.min(1, dt * 6); }
    if (G.zip && G.tg.kind === 'ledge' && V(G.p.x, G.p.y + off, G.p.z).distanceTo(G.a) < 1.0) { ledgeArrive(); return; }
    if (G.zip && G.tg.kind !== 'ledge' && V(G.p.x, G.p.y + off, G.p.z).distanceTo(G.a) < 1.1) G.zip = false;
    if (G.tg.kind === 'bar' && reel && V(G.p.x, G.p.y + off, G.p.z).distanceTo(G.a) < 1.2) { release(false); }   // llega a la barra: el columpio normal la agarra
  }
  { const up0 = update; update = function (dt) { if (G.on) { try { ropeUpdate(dt); } catch (e) { console.error('Gancho', e); G.on = false; rope.visible = ropeGlow.visible = false; } return; } return up0(dt); }; }

  /* ---------- la pose: la mano en la cuerda y el cuerpo alineado con ella ---------- */
  const an0 = animate;
  animate = function (dt, now) {
    an0(dt, now);
    try {
      if (!G.on) return; model.updateMatrixWorld(true);
      const hand = V(); armR.wr.getWorldPosition(hand); const sh = V(); armR.sh.getWorldPosition(sh);
      const A = G.vis || G.a, dir = A.clone().sub(sh), L = dir.length(); dir.normalize();
      // tronco: inclinar hacia la cuerda (en el plano de avance) y un poco de lado
      const f = V(Math.sin(pl.face), 0, Math.cos(pl.face)), l = V(Math.cos(pl.face), 0, -Math.sin(pl.face));
      root.rotation.x += cl(Math.atan2(dir.dot(f), Math.max(0.2, dir.y)), -1, 1) * 0.7; root.rotation.z += cl(-Math.atan2(dir.dot(l), Math.max(0.2, dir.y)), -0.8, 0.8) * 0.5;
      model.updateMatrixWorld(true); armR.sh.getWorldPosition(sh); armL.sh.getWorldPosition(hand);
      const reach = 0.56 * K(), tR = sh.clone().addScaledVector(A.clone().sub(sh).normalize(), Math.min(reach, L));
      ik(armR, tR); if (G.spider) { const vl = V(G.v.x, 0, G.v.z); if (vl.lengthSq() > 1) { vl.normalize(); ik(armL, sh.clone().addScaledVector(vl, 0.35 * K()).add(V(0, -0.25 * K(), 0))); } } else { const tL = hand.clone().addScaledVector(A.clone().sub(hand).normalize(), Math.min(reach * 0.92, L)); tL.addScaledVector(A.clone().sub(tR).normalize(), -0.12 * K()); ik(armL, tL); }
      if (G.spider) { const up = G.v.y > 0; legL.kn.rotation.x += up ? 0.9 : 0.25; legL.hip.rotation.x -= up ? 0.7 : 0.1; legR.kn.rotation.x += up ? 0.5 : 0.9; legR.hip.rotation.x -= up ? 0.25 : -0.2; } else { legL.kn.rotation.x += 0.35; legR.kn.rotation.x += 0.6; legR.hip.rotation.x -= 0.25; }
      model.updateMatrixWorld(true); const hp = V(); armR.wr.getWorldPosition(hp);
      const from = G.throwT > 0 ? hp : hp, to = G.throwT > 0 ? hp.clone().lerp(A, 1 - G.throwT / 0.12) : A; drawRope(from, to);
    } catch (e) {}
  };
  // IK de brazo (dos huesos), para que la mano quede en la cuerda
  const _q = new T.Quaternion(), _qp = new T.Quaternion();
  const wp = o => { const v = V(); o.getWorldPosition(v); return v; };
  function rotTo(j, from, to) { const o = wp(j), c = from.clone().sub(o), e = to.clone().sub(o); if (c.lengthSq() < 1e-8 || e.lengthSq() < 1e-8) return; _q.setFromUnitVectors(c.normalize(), e.normalize()); j.parent.getWorldQuaternion(_qp); j.quaternion.premultiply(_qp.clone().invert().multiply(_q).multiply(_qp)); j.updateMatrixWorld(true); }
  function ik(A, target) {
    const S0 = wp(A.sh), M0 = wp(A.el), E0 = wp(A.wr), L1 = S0.distanceTo(M0), L2 = M0.distanceTo(E0), D = target.clone().sub(S0), d = cl(D.length(), 0.05, (L1 + L2) * 0.998), dir = D.normalize();
    const ca = cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca); let pp = V(0, -1, 0).addScaledVector(dir, dir.y); if (pp.lengthSq() < 1e-6) pp = V(0, 0, -1); pp.normalize();
    rotTo(A.sh, M0, S0.clone().addScaledVector(dir, L1 * ca).addScaledVector(pp, L1 * sa)); rotTo(A.el, wp(A.wr), S0.clone().addScaledVector(dir, d));
  }

  /* ---------- botón, tecla y mando ---------- */
  const css = document.createElement('style');
  css.textContent = '#bGan{width:72px;height:72px;font-size:14px;right:calc(120px + env(safe-area-inset-right,0px));bottom:calc(104px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:center;flex-direction:column;line-height:1.05}#bGan.on{background:rgba(185,155,255,.55)!important}#bGan.no{opacity:.45}html.hm-lobo #bGan{display:none!important}' +
    '#ganKey{position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);font:600 11px system-ui;color:rgba(255,255,255,.6);pointer-events:none;z-index:5}';
  document.head.appendChild(css);
  // mantener 🪝 = colgado; al levantar el dedo (si lo mantuviste más de 0,3 s) te sueltas, como el columpio de araña. Toque corto = como antes.
  let dnT = 0, dnOn = false; const down = () => { const was = G.on; fire(); dnOn = !was && G.on; dnT = performance.now(); }, up = () => { if (dnOn && G.on && performance.now() - dnT > 300) release(false); dnOn = false; };
  const tb = document.getElementById('touch'); let btn = null;
  if (tb) { btn = document.createElement('div'); btn.className = 'tbtn'; btn.id = 'bGan'; btn.innerHTML = '🪝<span style="font-size:11px">Gancho</span>'; tb.appendChild(btn);
    btn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); down(); }, { passive: false });
    btn.addEventListener('touchend', e => { e.preventDefault(); up(); }, { passive: false }); btn.addEventListener('mouseup', () => up());
    btn.addEventListener('mousedown', e => { e.preventDefault(); down(); }); }
  // esquivar mantenido mientras cuelgas = recoger la cuerda
  const sl = document.getElementById('bSlide'); if (sl) { sl.addEventListener('touchstart', () => { G.slideHeld = true; }, { passive: true }); sl.addEventListener('touchend', () => { G.slideHeld = false; }, { passive: true }); }
  addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat) down(); if (e.code === 'ShiftLeft' || e.code === 'KeyC') G.slideHeld = true; });
  addEventListener('keyup', e => { if (e.code === 'KeyG') up(); if (e.code === 'ShiftLeft' || e.code === 'KeyC') G.slideHeld = false; });
  let padPrev = false;
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      G.cd = Math.max(0, G.cd - dt);
      try { for (const gp of (navigator.getGamepads ? navigator.getGamepads() : []) || []) { if (!gp) continue; const b = gp.buttons[5] && gp.buttons[5].pressed; if (b && !padPrev) down(); if (!b && padPrev) up(); padPrev = b; const s = gp.buttons[1] && gp.buttons[1].pressed; if (G.on) G.slideHeld = s; } } catch (e) {}
      if (!inLab()) { mira.visible = false; arcPts.visible = false; return; }
      if (pl.ground && pl.pos.z > LZ + 78 && pl.pos.x > 15 && pl.pos.x < 61) lastZ = true; else if (pl.ground) lastZ = false;
      if (lastZ && pl.pos.y < LY - 6) { putZ(); say('De vuelta a la isla de salida'); }
      for (const o of ORBS) { const s = 1 + 0.12 * Math.sin(now / 260 + o.p.x); o.h.scale.setScalar(s); }
      G.findT -= dt; if (G.findT <= 0) { G.findT = 0.1; G.best = G.on ? null : canFire() ? findBest() : null; }
      showArc(G.on ? null : G.best); G.vib = Math.max(0, (G.vib || 0) - dt * 0.9);
      mira.visible = !!G.best && !G.on; if (G.best) { mira.position.copy(G.best.vis || G.best.p); const s = 0.5 + G.best.d * 0.03; mira.scale.set(s, s, 1); }
      if (btn) { btn.classList.toggle('on', G.on); btn.classList.toggle('no', !G.on && !G.best); }
      if (!G.on) rope.visible = ropeGlow.visible = false;
      { const want = G.on && G.spider ? Math.min(10, G.v.length() * 0.4) : 0; self.HM_FOVX = (self.HM_FOVX || 0) + (want - (self.HM_FOVX || 0)) * Math.min(1, dt * 4);
        const sw = G.on && G.spider; self.HM_CAMX = { d: sw ? 1.8 : 0, p: sw ? -0.12 : 0, follow: sw || (G.relT && performance.now() / 1000 - G.relT < 1.2 && !pl.ground) }; }   // cámara de columpio: más atrás, más baja y sigue la altura   // la cámara se abre con la velocidad del columpio
    } catch (e) {}
  };
  self.HM_GANCHO = { G, fire, release, findBest, targets, addTarget: f => G.extra.push(f), build, putZ, ORBS };
})();
} catch (e) { console.error('Gancho', e); }
