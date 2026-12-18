try {   // Bosque vertical · columpio de araña con el gancho (26 nov 2026)
/* Zona nueva en 🗺: una avenida de 200 m con pilares de 18–30 m a los dos lados, árboles gigantes con ramas altas,
   vigas cruzadas, 10 aros dorados para atravesar volando y una torre-meta con cronómetro y récord.
   · Salta y toca 🪝: el gancho se pega alto en el pilar o árbol que tienes adelante y te columpias como araña
     (conservas el impulso, ganas velocidad al bajar, el arco nunca raspa el suelo, la cámara se abre con la velocidad).
   · Mantener 🪝 = colgado; levantar el dedo = soltarte. Soltarte cuando ya vas subiendo = «salida perfecta» (más impulso).
     Saltar colgado = soltarte con vuelta. Encadenar ganchos en el aire suma «Cadena ×N».
   · La física del columpio vive en 38-gancho.js (G.spider); aquí van la zona, los puntos de anclaje y el circuito. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const LY = 20, LZ = 260, X1 = 104, X2 = 124, ZEND = 200;
  const say = t => { try { flash(t, '#8fe9ff'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const SP = [], RINGS = [];
  function bx(x, y, z, w, h, d, c, o) { const b = addBox(x, LY + y, LZ + z, w, h, d, c); b.lab = 1; b.zona = 4; if (o) Object.assign(b, o); return b; }

  /* ---------- la zona ---------- */
  let built = false;
  const leafM = () => mat(0x3f7a4a), leafM2 = () => mat(0x4f8f55);
  function canopy(x, top, z) {
    const g = new T.Group(); g.position.set(x, LY + top, LZ + z);
    [[0, 0.6, 0, 3.2], [1.8, -0.4, 0.6, 2.2], [-1.6, -0.2, -0.8, 2.4], [0.4, 2.2, 0.3, 2.1], [-0.6, -0.9, 1.7, 1.8]].forEach(([a, b, c, r], i) => {
      const m = new T.Mesh(new T.IcosahedronGeometry(r, 1), i % 2 ? leafM2() : leafM()); m.position.set(a, b, c); m.castShadow = true; g.add(m); });
    scene.add(g);
  }
  function build() {
    if (built) return; built = true;
    const F = 0x4c566c, P1 = 0x5d6b8a, P2 = 0x6f5d8a, TR = 0x5c4232, BR = 0x7a5a3a, GO = 0xf2c14e, BM = 0xd9c48a;
    bx((X1 + X2) / 2, -1, ZEND / 2, X2 - X1, 1, ZEND, F);                       // avenida (piso: si caes, aterrizas)
    for (let z = 10; z < ZEND; z += 10) bx((X1 + X2) / 2, -0.99, z, 0.3, 0.01, 2.2, GO);   // marcas en el centro
    const HL = [22, 27, 19, 30, 24, 28, 21, 26, 29, 23, 25, 20], HR = [25, 20, 28, 23, 30, 22, 27, 19, 24, 29, 21, 26];
    let i = 0;
    for (let z = 16; z < 186; z += 14, i++) {
      for (const side of [-1, 1]) {
        const zz = side < 0 ? z : z + 7; if (zz > 184) continue;
        const x = side < 0 ? X1 + 2.5 : X2 - 2.5, h = (side < 0 ? HL : HR)[i % 12];
        if (zz > 68 && zz < 124) {                                              // tramo de árboles gigantes
          const t = bx(x, 0, zz, 1.2, h, 1.2, TR, { tree: true, spider: true }); SP.push(t); canopy(x, h, zz);
          const r = bx(x - side * 2.4, h * 0.62, zz, 3.6, 0.14, 0.14, BR, { bar: true, rama: true });   // rama alta hacia la avenida
        } else { const p = bx(x, 0, zz, 3, h, 3, i % 2 ? P1 : P2, { spider: true }); SP.push(p);
          bx(x, h, zz, 3.3, 0.25, 3.3, GO); }                                   // remate dorado arriba
      }
    }
    [60, 132, 166].forEach(z => bx((X1 + X2) / 2, 14, z, X2 - X1 - 7, 0.14, 0.14, BM, { bar: true }));   // vigas cruzadas
    bx((X1 + X2) / 2, 0, 3, 8, 0.4, 5, 0x6a7a96);                              // plataforma de salida
    bx((X1 + X2) / 2, -1, 194, 10, 17, 8, P2); bx((X1 + X2) / 2, 16, 194, 10.2, 0.05, 8.2, GO);   // torre-meta (16 m)
    // aros dorados en el camino del columpio
    const rg = new T.TorusGeometry(1.35, 0.11, 8, 28), rm = new T.MeshBasicMaterial({ color: GO }), gm = new T.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.25, depthWrite: false });
    [[113, 6, 26], [117, 9, 42], [111, 7, 58], [115, 11, 74], [112, 8, 90], [116, 10, 106], [113, 7, 122], [110, 9, 140], [116, 8, 156], [114, 12, 176]].forEach(([x, y, z]) => {
      const m = new T.Mesh(rg, rm), gl = new T.Mesh(new T.TorusGeometry(1.35, 0.32, 8, 28), gm); m.add(gl); m.position.set(x, LY + y, LZ + z); scene.add(m); RINGS.push({ m, got: false }); });
  }
  const ZP = () => V((X1 + X2) / 2, LY + 0.45, LZ + 3);
  function putZ() { build(); resetRun(); pl.pos.copy(ZP()); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = 0;
    try { setState('idle'); cam.cur.set(pl.pos.x, pl.pos.y + 1.5, pl.pos.z); cam.yaw = Math.PI; } catch (e) {} }
  const zonas = self.HM_ZONAS_EXTRA; if (zonas) zonas.push(['🕷 Bosque vertical (columpio de araña)', () => { putZ(); say('Salta y toca 🪝 para columpiarte · suéltate subiendo'); }]);

  /* ---------- puntos de anclaje altos (para el gancho) ---------- */
  const grip = () => V(pl.pos.x, pl.pos.y + 1.55 * (model.scale.x || 1), pl.pos.z);
  function spiderTargets() {
    if (!SP.length || !inLab()) return null;
    const g = grip(), hv = Math.hypot(pl.vel.x, pl.vel.z); let ax = -Math.sin(cam.yaw), az = -Math.cos(cam.yaw);
    if (hv > 3) { ax = ax * 0.4 + pl.vel.x / hv * 0.6; az = az * 0.4 + pl.vel.z / hv * 0.6; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; }
    const out = [], air = !pl.ground;
    for (const b of SP) {
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2; if (Math.hypot(cx - g.x, cz - g.z) > 26 || b.max.y - g.y < 3) continue;
      // cara del pilar que mira hacia ti
      const kx = cl(g.x, b.min.x, b.max.x), kz = cl(g.z, b.min.z, b.max.z), dx = g.x - kx, dz = g.z - kz; if (Math.hypot(dx, dz) < 0.2) continue;
      const n = Math.abs(dx) > Math.abs(dz) ? V(Math.sign(dx), 0, 0) : V(0, 0, Math.sign(dz));
      const iz = g.z + az * 7, ix = g.x + ax * 7;
      const y = cl(g.y + 12 + Math.min(4, hv * 0.3), b.min.y + 4, b.max.y - 0.5); if (y - g.y < 5) continue;   // Pulido 1: mucho más alto (12–16 m sobre la mano)
      const vis = V(n.x ? (n.x > 0 ? b.max.x : b.min.x) : cl(ix, b.min.x + 0.2, b.max.x - 0.2), y, n.z ? (n.z > 0 ? b.max.z : b.min.z) : cl(iz, b.min.z + 0.2, b.max.z - 0.2));
      const p = vis.clone().addScaledVector(n, 3);              // el pivote queda afuera del pilar: el arco pasa por la avenida sin chocar
      let bonus = air ? -0.6 : -0.2;
      { const s = STK, m = Math.hypot(s.x, s.y); if (m > 0.3) { const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), wx = (rx * s.x + fx * s.y) / m, wz = (rz * s.x + fz * s.y) / m, tx = p.x - g.x, tz = p.z - g.z, tl = Math.hypot(tx, tz) || 1; bonus -= 0.55 * (wx * tx + wz * tz) / tl; } }   // el stick elige el lado (izquierda/derecha)
      out.push({ p, vis, kind: 'spider', b, bonus, range: 28 });
    }
    return out;
  }
  const STK = { x: 0, y: 0 }; { const prevIn = self.HM_INPUT; self.HM_INPUT = r => { r = prevIn ? prevIn(r) : r; STK.x = r.x || 0; STK.y = r.y || 0; return r; }; }
  const hook = () => { if (self.HM_GANCHO && HM_GANCHO.addTarget) { HM_GANCHO.addTarget(spiderTargets); return true; } return false; };
  if (!hook()) setTimeout(hook, 0);

  /* ---------- circuito: aros, cronómetro y récord ---------- */
  const R = { t0: 0, run: false, done: false, best: +(localStorage.getItem('hm-arana') || 0) || 0, n: 0 };
  function resetRun() { R.run = false; R.done = false; R.t0 = 0; R.n = 0; for (const r of RINGS) { r.got = false; r.m.visible = true; } }
  const css = document.createElement('style');
  css.textContent = '#araHud{position:fixed;left:50%;transform:translateX(-50%);top:calc(58px + env(safe-area-inset-top,0px));z-index:6;padding:5px 12px;border-radius:12px;background:rgba(14,12,22,.7);border:1px solid rgba(143,233,255,.35);font:600 13px/1.2 system-ui,sans-serif;color:#e6f9ff;pointer-events:none;white-space:nowrap}#araHud[hidden]{display:none}';
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'araHud'; hud.hidden = true; document.body.appendChild(hud);
  function chime(k) { try { if (!SFX.on || !SFX.ctx) return; const c = SFX.ctx, t0 = c.currentTime; [0, 0.07].forEach((d, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 660 * Math.pow(1.0595, k + i * 4); g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.18, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d + 0.35); o.connect(g); g.connect(SFX.out || c.destination); o.start(t0 + d); o.stop(t0 + d + 0.4); }); } catch (e) {} }   // campanita que sube de tono con cada aro
  const fmt = s => s.toFixed(1).replace('.', ',') + ' s';
  let lastZ = false, hudT = 0;
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      if (!built || !inLab()) { hud.hidden = true; return; }
      const x = pl.pos.x, z = pl.pos.z - LZ, inZ = x > X1 - 4 && x < X2 + 4 && z > -4 && z < ZEND + 4;
      if (pl.ground) lastZ = inZ;
      if (lastZ && pl.pos.y < LY - 6) { putZ(); say('De vuelta a la salida del bosque vertical'); return; }
      hud.hidden = !inZ; if (!inZ) return;
      const ts = now / 1000;
      if (!R.run && !R.done && z > 7) { R.run = true; R.t0 = ts; }
      // aros
      const c = V(pl.pos.x, pl.pos.y + 0.9, pl.pos.z);
      for (const r of RINGS) { if (r.got) continue; r.m.rotation.y = Math.sin(ts * 1.5 + r.m.position.z) * 0.25;
        if (r.m.position.distanceTo(c) < 1.5) { r.got = true; r.m.visible = false; R.n++; chime(R.n); try { puff(r.m.position.clone(), 10); } catch (e) {} say('Aro ' + R.n + '/' + RINGS.length); } }
      // meta: de pie arriba de la torre
      if (R.run && pl.ground && pl.pos.y > LY + 15.5 && z > 189) {
        R.run = false; R.done = true; const tt = ts - R.t0, rec = !R.best || tt < R.best; if (rec) { R.best = tt; try { localStorage.setItem('hm-arana', String(tt)); } catch (e) {} }
        say('¡Meta! ' + fmt(tt) + ' · aros ' + R.n + '/' + RINGS.length + (rec ? ' · ¡récord!' : '')); try { slowmo(0.8, 0.4); } catch (e) {}
      }
      if (R.done && z < 7) resetRun();   // volver a la salida = nueva vuelta
      hudT -= dt; if (hudT <= 0) { hudT = 0.1;
        const t = R.run ? ts - R.t0 : 0, G = self.HM_GANCHO && HM_GANCHO.G, sp = G && G.on ? G.v.length() : Math.hypot(pl.vel.x, pl.vel.z);
        hud.textContent = '🕷 Aros ' + R.n + '/' + RINGS.length + (R.run ? ' · ⏱ ' + fmt(t) : R.done ? ' · ✅' : ' · sal corriendo y salta') + (R.best ? ' · récord ' + fmt(R.best) : '') + ' · ' + Math.round(sp * 3.6) + ' km/h'; }
    } catch (e) {}
  };
  self.HM_ARANA = { build, putZ, SP, RINGS, R, spiderTargets };
})();
} catch (e) { console.error('Araña', e); }
