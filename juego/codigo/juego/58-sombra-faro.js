try {   // Etapa 4 · la sombra y el primer faro, con la guardiana halcón (17 dic 2026)
/* En el mapa nuevo (57), las Cumbres de antenas están tomadas por la sombra hasta que se enciende su faro.
   · SOMBRA: las Cumbres se ven apagadas (los colores se oscurecen) y hay 14 manchas de sombra sobre pilares y suelo.
     Una mancha se purifica si el niño o el lobo la pisan con el lazo entero (los dos dentro de la luz). Sin el lazo, la sombra te empuja.
   · LA GUARDIANA: un halcón de sombra duerme sobre la lámpara del faro. Despierta cuando subes cerca, vuela en círculos y se lanza
     en picada sobre quien manejas: muévete cuando se lance (una línea morada marca dónde cae). Si falla, queda atrapada en el suelo
     unos segundos: toca ✦ Juntos cerca de ella con el lobo dentro de la luz y el lazo la golpea con luz. Tres golpes y se libera.
     Si te alcanza te empuja (no hay vida que perder; si caes, vuelves al punto de control).
   · EL FARO: la guardiana libre vuela a la lámpara y el faro se enciende: la sombra se va de las Cumbres en una onda, vuelven los
     colores, el 👁 espíritu sube a 1 y el aire crece al nivel 2 (Ráfaga). Queda guardado (hm-faro1).
   · 🎯 «🗼 Sombra y primer faro»: encender/apagar la etapa y «Apagar el faro otra vez» para volver a probar. localStorage hm-faro=0 o ?faro=0.
   · self.HM_FARO = { S, SV, CFG, lit, light, reset, hawk } · self.HM_ESPIRITU = { SV, add } (👁, lo usan las etapas siguientes). */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
  const say = (t, c) => { try { flash(t, c || '#d9c8ff'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const M = () => self.HM_MAPA, FX = () => self.HM_FX2, DU = () => self.HM_DOSUNO;
  const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
  const CFG = { on: (() => { try { return qs.get('faro') !== '0' && localStorage.getItem('hm-faro') !== '0'; } catch (e) { return true; } })(), hp: 3 };
  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return d; } };
  const SV = load('hm-faro1', { lit: false, pur: [] });
  const SP = self.HM_ESPIRITU = { SV: load('hm-espiritu', { lv: 0 }), add(n, why) { SP.SV.lv = Math.max(0, SP.SV.lv + n); try { localStorage.setItem('hm-espiritu', JSON.stringify(SP.SV)); } catch (e) {} if (n > 0) say('👁 Tu espíritu sube a ' + SP.SV.lv + (why ? ' · ' + why : ''), '#ffe9a8'); } };
  const save = () => { try { localStorage.setItem('hm-faro1', JSON.stringify(SV)); } catch (e) {} };
  const S = { built: false, patches: [], tinted: [], shade: SV.lit ? 0 : 1, light: null, hawk: null, said: {}, wave: -1, near: false };
  const wolfOn = () => { try { return !!(self.HMX && HMX.HMC && HMX.HMC.on); } catch (e) { return false; } };
  const dog = () => { try { return PETS.find(p => p.dog) || null; } catch (e) { return null; } };
  const lazoOk = (pad) => { const D = DU(); if (!D || !D.S) return true; return D.S.d <= D.S.R + (pad || 0); };
  const here = () => { const m = M(); return !!(CFG.on && m && m.S.built && m.S.here && inLab()); };
  const L = (x, z, y) => M().W(x, z, y);

  /* ---------- la sombra: oscurecer las Cumbres y poner manchas ---------- */
  const SHADE = new T.Color(0x2a2238);
  const PATCH_AT = [[20, -19, 2], [20, -27, 4], [13, -33, 6], [13, -40.5, 8], [4, -48, 10], [-13, -52, 8], [-26, -60, 12], [-42, -54, 16], [-47, -59, 16],
    [8, -30, 0], [-6, -40, 0], [-24, -46, 0], [-34, -66, 0], [26, -44, 0]];
  function build() {
    if (S.built || !M() || !M().S.built || !FX()) return; S.built = true;
    const m = M(), F = FX();
    // los colores de las Cumbres (todo lo del mapa al norte de z −14): materiales propios para poder oscurecerlos
    try { for (const b of boxes) if (b.mapa && b.mesh && b.min.z < m.MZ - 14 && !b.faroLamp) { b.mesh.material = b.mesh.material.clone(); S.tinted.push({ m: b.mesh, c0: b.mesh.material.color.clone() }); } } catch (e) {}
    // manchas
    const pm = new T.MeshBasicMaterial({ map: F.poolTex, color: 0x140c22, transparent: true, opacity: 0.85, depthWrite: false });
    PATCH_AT.forEach(([x, z, y], i) => {
      const g = new T.Group(); g.position.copy(L(x, z, y + 0.04)); scene.add(g);
      const disc = new T.Mesh(new T.CircleGeometry(1.9, 28), pm.clone()); disc.rotation.x = -Math.PI / 2; g.add(disc);
      const w = []; for (let k = 0; k < 3; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: F.glowTex, color: 0x3a2458, transparent: true, opacity: 0.7, depthWrite: false })); s.scale.setScalar(0.9); g.add(s); w.push(s); }
      S.patches.push({ i, g, disc, w, k: SV.lit || SV.pur.includes(i) ? 0 : 1, gone: SV.lit || SV.pur.includes(i), ph: Math.random() * 6 });
    });
    S.patches.forEach(p => { p.g.visible = !p.gone; });
    // luz del faro (apagada hasta que se encienda)
    S.light = new T.PointLight(0xffe9b0, 0, 60, 1.6); S.light.position.copy(m.P.lamp); scene.add(S.light);
    S.halo = F.glow(0xffe9b0, 6, 0); S.halo.position.copy(m.P.lamp); S.halo.renderOrder = 994; scene.add(S.halo);
    buildHawk();
    if (SV.lit) setLit(true); else tint(1);
  }
  function tint(k) {
    for (const t of S.tinted) { t.m.material.color.copy(t.c0).lerp(SHADE, 0.55 * k); }
  }

  /* ---------- la guardiana halcón ---------- */
  function buildHawk() {
    const F = FX(), g = new T.Group(); scene.add(g);
    const dark = new T.MeshLambertMaterial({ color: 0x2b1d3f, emissive: 0x1a0a2c, flatShading: true }), dark2 = new T.MeshLambertMaterial({ color: 0x3d2a57, emissive: 0x150822, flatShading: true });
    const body = new T.Mesh(new T.SphereGeometry(0.5, 10, 8), dark); body.scale.set(0.85, 0.75, 1.6); g.add(body);
    const head = new T.Mesh(new T.SphereGeometry(0.33, 10, 8), dark2); head.position.set(0, 0.28, 0.78); g.add(head);
    const beak = new T.Mesh(new T.ConeGeometry(0.11, 0.34, 6), new T.MeshLambertMaterial({ color: 0x8a7a50, flatShading: true })); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.22, 1.12); g.add(beak);
    const tail = new T.Mesh(new T.BoxGeometry(0.7, 0.06, 0.8), dark2); tail.position.set(0, 0.02, -0.95); g.add(tail);
    const wings = [-1, 1].map(s => { const piv = new T.Group(); piv.position.set(0.3 * s, 0.12, 0.05); g.add(piv); const w = new T.Mesh(new T.BoxGeometry(2.3, 0.06, 0.95), dark); w.position.x = 1.15 * s; piv.add(w); const tip = new T.Mesh(new T.BoxGeometry(1.0, 0.05, 0.6), dark2); tip.position.x = 2.6 * s; tip.position.z = -0.12; piv.add(tip); return piv; });
    const eyes = [-1, 1].map(s => { const e = F.glow(0xc06bff, 0.32, 1); e.position.set(0.15 * s, 0.36, 0.98); e.renderOrder = 997; g.add(e); return e; });
    const aura = F.glow(0x5a2a8a, 3.4, 0.45); aura.renderOrder = 993; g.add(aura);
    g.scale.setScalar(1.15);
    const m = M(), perch = m.P.lamp.clone().add(V(0, 1.0, 0));
    g.position.copy(perch);
    S.hawk = { g, wings, eyes, aura, mats: [dark, dark2], st: SV.lit ? 'free' : 'sleep', t: 0, hp: CFG.hp, ang: 0, cd: 2, from: V(), to: V(), flap: 0, perch, vel: V(), hitT: 0 };
  }
  function hawkLight() {   // se vuelve de luz
    const H = S.hawk; if (!H) return;
    H.mats[0].color.setHex(0xf3ead2); H.mats[0].emissive.setHex(0x5a4a20); H.mats[1].color.setHex(0xffffff); H.mats[1].emissive.setHex(0x6a5a30);
    H.eyes.forEach(e => e.material.color.setHex(0xffe9a8)); H.aura.material.color.setHex(0xffe9b0); H.aura.material.blending = T.AdditiveBlending; H.aura.material.opacity = 0.5;
  }
  const summit = () => { const m = M(); const c = m.P.cumbre; return Math.abs(pl.pos.x - (m.MX - 44)) < 6.5 && Math.abs(pl.pos.z - (m.MZ - 56)) < 6.5 && pl.pos.y > c.y - 0.8; };
  function face(H, dir) { if (dir.lengthSq() < 1e-6) return; H.g.rotation.y = Math.atan2(dir.x, dir.z); H.g.rotation.x = -Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) * 0.7; }
  function hawkTick(dt, now) {
    const H = S.hawk, m = M(), F = FX(); if (!H) return;
    H.t += dt; H.cd = Math.max(0, H.cd - dt); H.hitT = Math.max(0, H.hitT - dt);
    const top = m.P.faro.y, ctr = m.P.faro;
    let flapK = 1;
    if (H.st === 'sleep') {
      H.g.position.copy(H.perch); H.g.rotation.set(0, Math.sin(now * 0.3) * 0.4, 0); flapK = 0.05;
      const dh = Math.hypot(pl.pos.x - ctr.x, pl.pos.z - ctr.z);
      if (dh < 24 && pl.pos.y > m.LY + 9) { H.st = 'wake'; H.t = 0; say('🦅 La guardiana de las Cumbres despierta', '#d9c8ff'); scream(); }
    } else if (H.st === 'wake') {
      H.g.position.y = H.perch.y + H.t * 4; flapK = 2;
      if (H.t > 1.3) { H.st = 'circle'; H.t = 0; H.cd = 1.5; if (!S.said.how) { S.said.how = 1; say('Cuando se lance, muévete. Si falla, queda atrapada: ✦ Juntos cerca de ella'); } }
    } else if (H.st === 'circle' || H.st === 'rise') {
      H.ang += dt * 0.75; const tgt = V(ctr.x + Math.cos(H.ang) * 10, top + 9 + Math.sin(now * 0.7), ctr.z + Math.sin(H.ang) * 10);
      const k = H.st === 'rise' ? 2.2 : 4; const dir = tgt.clone().sub(H.g.position); H.g.position.addScaledVector(dir, Math.min(1, dt * k)); face(H, V(-Math.sin(H.ang), 0, Math.cos(H.ang)));
      if (H.st === 'rise' && (dir.length() < 3 || H.t > 1.6)) { H.st = 'circle'; H.t = 0; }
      if (H.st === 'circle' && H.cd <= 0 && summit()) { H.st = 'aim'; H.t = 0; H.from.copy(H.g.position); }
    } else if (H.st === 'aim') {
      // se cuelga sobre ti, la línea marca dónde caerá
      const p = pl.pos, side = V(p.x - ctr.x, 0, p.z - ctr.z); if (side.lengthSq() < 0.5) side.set(1, 0, 0); side.normalize();
      const want = V(p.x + side.x * 7, p.y + 7, p.z + side.z * 7); H.g.position.lerp(want, Math.min(1, dt * 3)); face(H, p.clone().sub(H.g.position)); flapK = 1.6;
      if (H.t < 0.75) H.to.set(p.x, Math.max(top, p.y), p.z);   // el último cuarto de segundo ya no te sigue: hay tiempo para moverse
      if (Math.random() < dt * 14 && F) F.ray(H.g.position.clone(), H.to.clone().add(V(0, 0.1, 0)), 0x9a4ad8, 0.05, 0.12);
      H.eyes.forEach(e => e.scale.setScalar(0.32 + 0.25 * Math.sin(H.t * 18)));
      if (H.t > 1.0) { H.st = 'dive'; H.t = 0; H.from.copy(H.g.position); try { F.whoosh(300, 1400, 0.5, 0.06); F.tone(220, 0.25, 'sawtooth', 0.03); } catch (e) {} }
    } else if (H.st === 'dive') {
      const dir = H.to.clone().sub(H.g.position), d = dir.length(); flapK = 0.1;
      H.g.position.addScaledVector(dir.normalize(), Math.min(d, 24 * dt)); face(H, dir);
      const hp = pl.pos.clone().add(V(0, 0.9, 0));
      if (H.g.position.distanceTo(hp) < 1.45 && H.hitT <= 0) { hitKid(H); H.st = 'rise'; H.t = 0; H.cd = 2.6; }
      else if (d < 0.25) { H.st = 'stuck'; H.t = 0; H.g.position.y = top + 0.35; say('¡Quedó atrapada! ✦ Juntos cerca de ella, con el lobo en la luz', '#ffe3a0'); if (F) { F.wave(H.g.position.clone(), 0x7a4ab8, 3, 0.6); F.tone(110, 0.4, 'sawtooth', 0.04); } }
    } else if (H.st === 'stuck') {
      flapK = 0.35; H.g.rotation.x = 0; H.g.position.y = top + 0.35 + Math.abs(Math.sin(H.t * 9)) * 0.08;
      if (Math.random() < dt * 10 && F) F.spark(0x5a2a8a, H.g.position.clone(), V(0, 1.5, 0), 1, 0.3, 0.8, -0.5, 0.7);
      if (H.t > 3.6) { H.st = 'rise'; H.t = 0; H.cd = 1.8; say('Se soltó · espera la próxima picada'); }
    } else if (H.st === 'freed') {
      const tgt = m.P.lamp.clone().add(V(0, 2.4, 0)); H.g.position.lerp(tgt, Math.min(1, dt * 1.6)); face(H, tgt.clone().sub(H.g.position)); flapK = 1.4;
      if (H.t > 1.6 && !SV.lit) light();
    } else if (H.st === 'free') {
      H.ang += dt * 0.5; const tgt = V(ctr.x + Math.cos(H.ang) * 14, top + 14 + Math.sin(now * 0.5) * 2, ctr.z + Math.sin(H.ang) * 14);
      H.g.position.lerp(tgt, Math.min(1, dt * 1.2)); face(H, V(-Math.sin(H.ang), 0, Math.cos(H.ang))); flapK = 0.6;
    }
    H.flap += dt * (5 + 6 * flapK); const a = Math.sin(H.flap) * 0.65 * Math.min(1, flapK) + (H.st === 'dive' ? -0.9 : 0.1);
    H.wings[0].rotation.z = a; H.wings[1].rotation.z = -a;
    H.aura.material.opacity = H.st === 'free' || H.st === 'freed' ? 0.45 : 0.35 + 0.15 * Math.sin(now * 3);
  }
  function scream() { try { const F = FX(); F.tone(1180, 0.18, 'sawtooth', 0.035); F.tone(980, 0.3, 'sawtooth', 0.03, 0.12); F.whoosh(2000, 600, 0.4, 0.04); } catch (e) {} }
  function hitKid(H) {
    H.hitT = 1.2; const dir = pl.pos.clone().sub(H.from); dir.y = 0; if (dir.lengthSq() < 0.01) dir.set(1, 0, 0); dir.normalize();
    pl.vel.set(dir.x * 7.5, 6, dir.z * 7.5); pl.ground = false; pl.pj = null; pl.cl = null; try { setState('air'); } catch (e) {}
    say('¡Te alcanzó! Muévete apenas veas la línea', '#ffb4b4'); scream();
    try { FX().spark(0x5a2a8a, pl.pos.clone().add(V(0, 1, 0)), V(0, 2, 0), 14, 0.4, 0.8, 1, 1); } catch (e) {}
  }
  // ✦ Juntos cerca de la guardiana atrapada = golpe de luz
  function strike(D) {
    const H = S.hawk; if (!here() || !H || H.st !== 'stuck') return false;
    if (pl.pos.distanceTo(H.g.position) > 5.5) return false;
    if (!lazoOk(2)) { say('El lobo tiene que estar dentro de la luz para golpearla'); return true; }
    const F = FX(), a = pl.pos.clone().add(V(0, 1.1, 0)), b = D && D.pos ? D.pos.clone().add(V(0, 0.6, 0)) : a, h = H.g.position.clone();
    if (F) { F.ray(a, h, 0xfff2c8, 0.12, 0.5); F.ray(b, h, 0xffe3a0, 0.12, 0.5); F.wave(h, 0xffe3a0, 4, 0.7); F.spark(0xffe9b0, h, V(0, 3, 0), 22, 0.45, 1, 0.3, 1.2); F.chord([392, 523, 659], 0.6, 0.05, 0.05); }
    H.hp--; H.st = 'rise'; H.t = 0; H.cd = 2.4;
    if (H.hp <= 0) { H.st = 'freed'; H.t = 0; hawkLight(); say('🦅 La guardiana se libera de la sombra', '#ffe9a8'); if (F) F.chord([523, 659, 784, 1047], 1.2, 0.05, 0.1); }
    else say('¡Luz! Le quedan ' + H.hp + ' golpe' + (H.hp > 1 ? 's' : ''), '#ffe3a0');
    return true;
  }
  try { DU() && DU().PRE && DU().PRE.push(strike); } catch (e) {}

  /* ---------- el faro se enciende ---------- */
  function setLit(quiet) {
    SV.lit = true; S.wave = quiet ? 999 : 0; const H = S.hawk; if (H) { H.st = 'free'; hawkLight(); }
    if (quiet) { S.shade = 0; tint(0); S.patches.forEach(p => { p.k = 0; p.gone = true; p.g.visible = false; }); }
    try { const lm = M().S.lamp && M().S.lamp.mesh; if (lm) { if (!lm.userData.own) { lm.material = lm.material.clone(); lm.userData.own = 1; } lm.material.color.setHex(0xfff3c4); if (lm.material.emissive) lm.material.emissive.setHex(0xffd98a); } } catch (e) {}
  }
  function light() {
    if (SV.lit) return; setLit(false); save();
    const F = FX(), m = M(), p = m.P.lamp;
    say('🗼 El faro de las Cumbres se enciende · la sombra se va', '#ffe9a8');
    if (F) { F.beam(p.clone(), 0xffe9b0, 40, 3); F.wave(p.clone(), 0xffe9b0, 30, 2.2); F.wave(m.P.faro.clone(), 0xffffff, 18, 1.6); F.chord([392, 523, 659, 784, 1047], 2.2, 0.05, 0.12); F.spark(0xffe9b0, p.clone(), V(0, 6, 0), 40, 0.6, 2, 1, 3); }
    setTimeout(() => { SP.add(1, 'el primer faro'); }, 1600);
    setTimeout(() => { try { const A = self.HM_AIRE; if (A) { A.grant(true); if (A.SV.lv < 2) { A.setLv(2); say('🌬 El aire crece: Nivel 2 · Ráfaga (dos usos en el aire, corrientes sin planear)', '#bfefff'); } } } catch (e) {} }, 3200);
    try { if (self.HM_HIST1 && HM_HIST1.onFaro) setTimeout(() => HM_HIST1.onFaro(), 4800); } catch (e) {}
  }
  function reset() {
    SV.lit = false; SV.pur = []; save(); S.shade = 1; S.wave = -1; tint(1);
    S.patches.forEach(p => { p.k = 1; p.gone = false; p.g.visible = true; p.disc.material.opacity = 0.85; p.g.scale.setScalar(1); });
    const H = S.hawk; if (H) { H.st = 'sleep'; H.hp = CFG.hp; H.mats[0].color.setHex(0x2b1d3f); H.mats[0].emissive.setHex(0x1a0a2c); H.mats[1].color.setHex(0x3d2a57); H.mats[1].emissive.setHex(0x150822); H.eyes.forEach(e => e.material.color.setHex(0xc06bff)); H.aura.material.color.setHex(0x5a2a8a); H.aura.material.blending = T.NormalBlending; }
    try { const lm = M().S.lamp && M().S.lamp.mesh; if (lm) { lm.material.color.setHex(0xd9cfa6); if (lm.material.emissive) lm.material.emissive.setHex(0x000000); } } catch (e) {}
    if (S.light) S.light.intensity = 0; if (S.halo) S.halo.material.opacity = 0;
  }

  /* ---------- manchas: purificar con el lazo, empujar sin él ---------- */
  function patchTick(dt, now) {
    const F = FX(), D = dog(), ok = lazoOk(0);
    for (const p of S.patches) {
      if (p.gone) continue;
      const c = p.g.position;
      p.w.forEach((s, k) => { const a = now * 0.8 + p.ph + k * 2.1; s.position.set(Math.cos(a) * 0.9, 0.4 + Math.sin(now * 1.3 + k) * 0.25, Math.sin(a) * 0.9); });
      const inP = q => q && Math.hypot(q.x - c.x, q.z - c.z) < 2.1 && Math.abs(q.y - c.y) < 2;
      const kidIn = inP(pl.pos), wolfIn = D && inP(D.pos);
      if ((kidIn || wolfIn) && ok) {
        p.k -= dt / 0.8;
        if (Math.random() < dt * 20 && F) F.spark(0xffe3a0, c.clone().add(V(rnd(-1.2, 1.2), 0.2, rnd(-1.2, 1.2))), V(0, 2.5, 0), 1, 0.3, 0.9, -0.3, 0.4);
        if (p.k <= 0) { p.gone = true; p.g.visible = false; if (!SV.pur.includes(p.i)) { SV.pur.push(p.i); save(); } if (F) { F.wave(c.clone(), 0xffe3a0, 3, 0.5); F.chord([659 + SV.pur.length * 20, 880], 0.35, 0.035, 0.05); } say('✨ Sombra purificada · ' + SV.pur.length + '/' + S.patches.length); }
      } else if (kidIn && !ok && !wolfOn()) {
        const away = V(pl.pos.x - c.x, 0, pl.pos.z - c.z); if (away.lengthSq() < 0.01) away.set(1, 0, 0); away.normalize();
        pl.vel.x = pl.vel.x * 0.6 + away.x * 4; pl.vel.z = pl.vel.z * 0.6 + away.z * 4;
        if (!S.said.push || now - S.said.push > 6) { S.said.push = now; say('La sombra te empuja · purifícala con el lobo dentro de la luz'); }
      } else p.k = Math.min(1, p.k + dt * 0.3);
      const k = cl(p.k, 0, 1); p.g.scale.setScalar(0.4 + 0.6 * k); p.disc.material.opacity = 0.85 * k;
    }
  }
  // la onda de luz cuando se enciende el faro: apaga las manchas según la distancia al faro
  function waveTick(dt) {
    if (S.wave < 0 || S.wave > 200) return; S.wave += dt * 26; const F = FX(), c = M().P.faro;
    for (const p of S.patches) if (!p.gone && p.g.position.distanceTo(c) < S.wave) { p.gone = true; p.g.visible = false; if (F) F.spark(0xffe9b0, p.g.position.clone(), V(0, 3, 0), 8, 0.4, 1, 0.2, 1); }
    S.shade = Math.max(0, 1 - S.wave / 90); tint(S.shade);
    if (S.wave > 120) S.wave = 999;
  }

  /* ---------- HUD ---------- */
  const css = document.createElement('style');
  css.textContent = '#faHud{position:fixed;left:50%;transform:translateX(-50%);top:calc(106px + env(safe-area-inset-top,0px));z-index:40;font:600 11px system-ui,sans-serif;color:#f1e6ff;background:rgba(24,14,36,.55);border:1px solid rgba(201,180,255,.35);border-radius:12px;padding:2px 9px;display:none;pointer-events:none;white-space:nowrap}#faHud b{color:#ffe9a8}';
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'faHud'; document.body.appendChild(hud);
  let drawT = 0;
  function draw(show) {
    hud.style.display = show ? 'block' : 'none'; if (!show) return;
    const H = S.hawk, pur = S.patches.filter(p => p.gone).length;
    const hp = H ? (SV.lit ? 'libre' : '●'.repeat(Math.max(0, H.hp)) + '○'.repeat(CFG.hp - Math.max(0, H.hp))) : '';
    hud.innerHTML = '<b>👁 ' + SP.SV.lv + '</b> · ' + (SV.lit ? '🗼 faro encendido' : '✨ sombras ' + pur + '/' + S.patches.length + ' · 🦅 ' + hp);
  }

  /* ---------- cada cuadro ---------- */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      if (!CFG.on) { if (hud.style.display !== 'none') draw(false); return; }
      if (!S.built) { build(); if (!S.built) return; }
      const h = here();
      if (S.light) { const want = SV.lit ? 2.2 + Math.sin(now * 2) * 0.2 : 0; S.light.intensity = lerp(S.light.intensity, want, Math.min(1, dt * 2)); }
      if (S.halo) S.halo.material.opacity = SV.lit ? 0.55 + Math.sin(now * 2) * 0.1 : 0;
      waveTick(dt);
      drawT -= dt; if (drawT <= 0) { drawT = 0.2; draw(h); }
      if (!h) return;
      if (self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on) return;
      if (!SV.lit) patchTick(dt, now);
      hawkTick(dt, now);
      // en las Cumbres sin faro: un zumbido grave suave (el de la sombra del lazo, si no está sonando ya)
      if (!SV.lit && !S.said.cumbres && pl.pos.z < M().MZ - 16) { S.said.cumbres = 1; say('🌑 Las Cumbres están en sombra · purifica las manchas con el lobo y sube al faro'); }
    } catch (e) { if (!S.err) { S.err = 1; console.error('Faro', e); } }
  };

  try {
    if (self.HM_SALA && HM_SALA.S) (HM_SALA.S.extra || (HM_SALA.S.extra = [])).push({
      html: () => '<h4 style="margin-top:12px">🗼 Sombra y primer faro</h4><div class="r"><span>Sombra en las Cumbres y la guardiana</span>' +
        `<button type="button" data-fa="1" class="${CFG.on ? 'on' : ''}">Encendido</button><button type="button" data-fa="0" class="${CFG.on ? '' : 'on'}">Apagado</button></div>` +
        `<div class="r"><span>${SV.lit ? 'El faro está encendido' : 'El faro está apagado'}</span><button type="button" data-fareset="1">Apagar el faro otra vez</button><button type="button" data-falit="1">Encenderlo ya</button></div>`,
      click: b => {
        if (b.dataset.fa !== undefined) { CFG.on = b.dataset.fa === '1'; try { localStorage.setItem('hm-faro', CFG.on ? '1' : '0'); } catch (e) {} if (!CFG.on && S.built) { tint(0); S.patches.forEach(p => p.g.visible = false); if (S.hawk) S.hawk.g.visible = false; } else if (CFG.on && S.built) { tint(S.shade); S.patches.forEach(p => p.g.visible = !p.gone); if (S.hawk) S.hawk.g.visible = true; } return true; }
        if (b.dataset.fareset !== undefined) { if (S.built) reset(); else { SV.lit = false; SV.pur = []; save(); } say('🗼 El faro se apagó · las Cumbres vuelven a la sombra'); return true; }
        if (b.dataset.falit !== undefined) { if (S.built) { if (S.hawk) { S.hawk.hp = 0; } light(); } else { SV.lit = true; save(); } return true; }
        return false;
      }
    });
  } catch (e) {}

  self.HM_FARO = { S, SV, CFG, lit: () => !!SV.lit, light, reset, strike, hawk: () => S.hawk };
})();
} catch (e) { console.error('58-sombra-faro', e); }
