try {   // Etapa 1 · «Dos que son uno»: el lazo de luz, el movimiento en conjunto y el cambio entre el niño y el lobo (17 dic 2026)
/* Del documento de diseño (etapa 1). Funciona en el modo 🧒🐺 (botón de arriba a la derecha); si estás en 🧒 o 🐺, los botones nuevos
   te pasan a 🧒🐺 solos.
   · LAZO DE LUZ: alrededor de los dos hay luz (un charco de luz bajo cada uno y un hilo de luz entre ellos). El radio crece con el
     nivel del lobo (de 9 m a 15 m). Si se alejan, el hilo se tensa, se pone violeta y tiembla, y la luz se achica. Fuera del radio
     la sombra frena a quien manejas (hasta 45 % más lento, de a poco), la pantalla se oscurece y se oye un zumbido grave.
     Así separarlos es una decisión: con «Quieto» (👋, tecla . (punto)) el otro se queda donde está; con «Ven» vuelve corriendo.
   · MOVIMIENTO EN CONJUNTO (botón ✦ Juntos, tecla I): uno solo, hace lo que toca según el momento, con el lobo de verdad:
       – quieto o caminando cerca del lobo → LOBO TRAMPOLÍN: se pone bajo tus pies y te impulsa muy alto, con vuelta;
       – corriendo cerca del lobo → LANZAMIENTO: el lobo te lanza hacia adelante, lejos;
       – en el aire → ESCALÓN DE LUZ: el lobo te tiende un escalón de luz bajo los pies y vuelves a saltar (1 por salto; 2 desde Nv 6);
       – lejos del lobo (de 6 m al borde de la luz) → ANCLA: el lobo se planta y el hilo de luz te lleva volando hasta él.
     Manejando al lobo: en el aire, escalón de luz para él; cerca del niño, el niño lo impulsa (trampolín); lejos, el niño llega
     volando por el hilo. Cada movimiento gasta luz del lazo (barra en el botón), más barato con el nivel del lobo; se recarga en el suelo
     y dentro de la luz. Encadenar movimientos sin tocar el suelo suma «×2, ×3…» y da más vínculo.
   · CAMBIO (botón ⇄, tecla X): manejas al niño o al lobo; el otro te sigue solo (la IA de 53 para el lobo, la de 32 para el niño).
     La cámara pasa de uno al otro sin salto, una chispa recorre el hilo y una marca de luz sobre la cabeza dice a quién manejas.
   · El vínculo sube jugando juntos: moverse dentro de la luz y hacer movimientos en conjunto (petBond del lobo, sus 15 niveles).
   Se apaga con localStorage 'hm-dosuno' = '0' o en 🎯 › «Dos que son uno». self.HM_DOSUNO para pruebas.
   También deja un juego de efectos para las etapas siguientes: self.HM_FX2 = { tone, chord, whoosh, hum, spark, glow, wave, beam, ray }. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const say = (t, c) => { try { flash(t, c || '#ffe9a8'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const EMBED = /[?&]embed=1/.test(location.search);
  const dog = () => { try { return PETS.find(p => p.dog) || null; } catch (e) { return null; } };
  const HX = () => self.HMX && HMX.HMC;
  const wolfOn = () => { const H = HX(); return !!(H && H.on); };
  const hd = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const CFG = { on: true, R0: 9, Rlv: 0.4, slow: 0.45 };
  try { if (localStorage.getItem('hm-dosuno') === '0') CFG.on = false; } catch (e) {}
  if (/[?&]dosuno=0/.test(location.search)) CFG.on = false;
  const S = { en: 100, cd: 0, chain: 0, chainT: 0, steps: 0, stay: false, stayP: null, lejos0: null, shadow: 0, outT: 0, light: 1, d: 0, R: 9, t: 0,
    zip: null, launch: null, bondT: 0, swapT: 0, camFrom: null, said: {}, lastWho: null, hum: null, moves: 0 };
  const COST = { trampolin: 22, lanzar: 26, escalon: 24, ancla: 20 };

  /* =============== efectos (compartidos con las etapas siguientes) =============== */
  function tone(f, len, type, vol, when) {
    try { const c = SFX.ctx; if (!c || SFX.on === false) return; const t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(SFX.out || c.destination); o.start(t); o.stop(t + len + 0.05); } catch (e) {}
  }
  const chord = (fs, len, vol, gap) => fs.forEach((f, i) => tone(f, len, 'triangle', vol || 0.045, i * (gap === undefined ? 0.07 : gap)));
  function whoosh(f0, f1, len, vol) { try { const c = SFX.ctx; if (!c || !SFX.noise) return; const t = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = SFX.noise; fl.type = 'bandpass'; fl.Q.value = 1.2; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(fl); fl.connect(g); g.connect(SFX.out || c.destination); s.start(t); s.stop(t + len + 0.05); } catch (e) {} }
  // un zumbido grave que sube y baja (la sombra): hum(k) con k de 0 a 1
  function hum(k) {
    try { const c = SFX.ctx; if (!c || SFX.on === false) return;
      if (!S.hum) { const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 46; o2.type = 'sine'; o2.frequency.value = 69.5; f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(SFX.out || c.destination); o.start(); o2.start(); S.hum = { o, o2, g }; }
      S.hum.g.gain.setTargetAtTime(cl(k, 0, 1) * 0.05, c.currentTime, 0.25);
    } catch (e) {}
  }
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.55, 'rgba(255,255,255,.35)'); r.addColorStop(0.85, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const glow = (col, s, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op === undefined ? 1 : op })); m.scale.setScalar(s); return m; };
  const FX = []; let fxReady = false;
  function fxInit() { if (fxReady) return; fxReady = true; for (let i = 0; i < 70; i++) { const s = glow(0xffffff, 0.4, 0); s.visible = false; s.renderOrder = 996; scene.add(s); FX.push({ s, t: 0, life: 1, p: V(), v: V(), g: 0, size: 0.4 }); } }
  function spark(col, p, v, n, size, life, grav, spread) {
    fxInit();
    for (let i = 0; i < n; i++) { const F = FX.find(o => o.t <= 0); if (!F) return; const sp = spread === undefined ? 1 : spread;
      F.t = F.life = (life || 0.9) * rnd(0.7, 1.2); F.p.copy(p).add(V(rnd(-0.2, 0.2) * sp, rnd(-0.1, 0.2) * sp, rnd(-0.2, 0.2) * sp)); F.v.copy(v || V()).add(V(rnd(-1, 1) * sp, rnd(-0.3, 1) * sp, rnd(-1, 1) * sp));
      F.g = grav === undefined ? 1.5 : grav; F.size = size || 0.4; F.s.material.color.setHex(col); F.s.visible = true; }
  }
  function fxTick(dt) { for (const F of FX) { if (F.t <= 0) continue; F.t -= dt; F.v.y -= F.g * dt; F.p.addScaledVector(F.v, dt); F.s.position.copy(F.p); const u = F.t / F.life; F.s.material.opacity = cl(u * 1.4, 0, 1) * 0.9; F.s.scale.setScalar(F.size * (0.6 + 0.4 * u)); if (F.t <= 0) F.s.visible = false; } }
  const RINGS = []; const ringG = new T.RingGeometry(0.85, 1, 40);
  function wave(p, col, r, life) { const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.copy(p).add(V(0, 0.05, 0)); scene.add(m); RINGS.push({ m, t: 0, life: life || 0.7, r: r || 4 }); }
  function waveTick(dt) { for (let i = RINGS.length - 1; i >= 0; i--) { const R = RINGS[i]; R.t += dt; const u = R.t / R.life; R.m.scale.setScalar(0.2 + u * R.r); R.m.material.opacity = 0.8 * (1 - u); if (u >= 1) { scene.remove(R.m); R.m.material.dispose(); RINGS.splice(i, 1); } } }
  const BEAMS = []; const beamG = new T.CylinderGeometry(0.5, 0.9, 1, 16, 1, true); beamG.translate(0, 0.5, 0);
  function beam(p, col, h, life) { const m = new T.Mesh(beamG, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.position.copy(p); m.scale.set(1, h || 14, 1); scene.add(m); BEAMS.push({ m, t: 0, life: life || 2.4 }); return m; }
  function beamTick(dt) { for (let i = BEAMS.length - 1; i >= 0; i--) { const B = BEAMS[i]; B.t += dt; const u = B.t / B.life; B.m.material.opacity = Math.sin(Math.min(1, u) * Math.PI) * 0.55; B.m.scale.x = B.m.scale.z = 1 + u * 0.6; B.m.rotation.y += dt; if (u >= 1) { scene.remove(B.m); B.m.material.dispose(); BEAMS.splice(i, 1); } } }
  // un rayo de luz recto entre dos puntos que se apaga solo
  const RAYS = []; const rayG = new T.CylinderGeometry(1, 1, 1, 6, 1, true); rayG.rotateX(Math.PI / 2); rayG.translate(0, 0, 0.5);
  function ray(a, b, col, w, life) { const m = new T.Mesh(rayG, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending })); m.renderOrder = 996; scene.add(m); const R = { m, a: a.clone(), b: b.clone(), w: w || 0.05, t: 0, life: life || 0.35 }; RAYS.push(R); placeRay(R.m, R.a, R.b, R.w); return R; }
  function placeRay(m, a, b, w) { const d = a.distanceTo(b); m.position.copy(a); m.lookAt(b); m.scale.set(w, w, Math.max(0.01, d)); }
  function rayTick(dt) { for (let i = RAYS.length - 1; i >= 0; i--) { const R = RAYS[i]; R.t += dt; const u = R.t / R.life; R.m.material.opacity = 0.9 * (1 - u); if (u >= 1) { scene.remove(R.m); R.m.material.dispose(); RAYS.splice(i, 1); } } }
  self.HM_FX2 = { tone, chord, whoosh, hum, spark, glow, wave, beam, ray, glowTex, poolTex };

  /* =============== el lazo de luz =============== */
  const LZ = { built: false };
  function lazoBuild() {
    if (LZ.built) return; LZ.built = true;
    const poolM = () => new T.MeshBasicMaterial({ map: poolTex, color: 0xffe3a0, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending });
    const pg = new T.PlaneGeometry(2, 2); pg.rotateX(-Math.PI / 2);
    LZ.pA = new T.Mesh(pg, poolM()); LZ.pB = new T.Mesh(pg, poolM()); LZ.pA.renderOrder = LZ.pB.renderOrder = 990;
    LZ.thread = new T.Mesh(rayG, new T.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending })); LZ.thread.renderOrder = 995;
    LZ.thread2 = new T.Mesh(rayG, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending })); LZ.thread2.renderOrder = 995;
    LZ.knot = glow(0xffe3a0, 0.7, 0.6);                               // el nudo de luz a mitad del hilo
    LZ.me = glow(0xfff2c8, 0.32, 0); LZ.me.renderOrder = 997;        // la marca de luz sobre quien manejas
    LZ.puls = glow(0xffffff, 0.6, 0); LZ.puls.visible = false;       // la chispa que recorre el hilo al cambiar
    for (const o of [LZ.pA, LZ.pB, LZ.thread, LZ.thread2, LZ.knot, LZ.me, LZ.puls]) { o.frustumCulled = false; scene.add(o); }
    const vg = document.createElement('div'); vg.id = 'duVig';
    vg.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at center,rgba(20,10,40,0) 38%,rgba(22,8,44,.55) 75%,rgba(8,2,18,.9) 100%)';
    document.body.appendChild(vg); LZ.vig = vg;
  }
  function lazoHide() { if (!LZ.built) return; for (const o of [LZ.pA, LZ.pB, LZ.thread, LZ.thread2, LZ.knot, LZ.me, LZ.puls]) o.visible = false; LZ.vig.style.opacity = 0; hum(0); }
  const C_LUZ = new T.Color(0xffe3a0), C_TENSO = new T.Color(0xb48cff), C_SOMBRA = new T.Color(0x5a3a8a), tmpC = new T.Color();
  function lvl(D) { try { return D ? petLv(D) : 1; } catch (e) { return 1; } }
  function lazoTick(dt, D, now) {
    lazoBuild();
    const lv = lvl(D); S.R = CFG.R0 + CFG.Rlv * Math.min(15, lv);
    const kid = pl.pos, wolf = D.pos, dy = Math.abs(kid.y - wolf.y);
    const d = Math.hypot(hd(kid, wolf), dy * 0.5); S.d = d;
    const ten = cl((d - 0.55 * S.R) / (0.45 * S.R), 0, 1);           // 0 = cómodos · 1 = al borde de la luz
    const out = d > S.R;
    S.outT = out ? S.outT + dt : Math.max(0, S.outT - dt * 3);
    S.shadow = lerp(S.shadow, out ? cl((S.outT - 0.5) / 2.5, 0, 1) : 0, 1 - Math.exp(-dt * 4));
    S.light = lerp(S.light, out ? 0.15 : 1 - ten * 0.6, 1 - Math.exp(-dt * 5));
    // charcos de luz
    const r0 = S.R * 0.32, rA = r0 * (0.55 + 0.45 * S.light) * (wolfOn() ? 0.8 : 1), rB = r0 * (0.55 + 0.45 * S.light) * (wolfOn() ? 1 : 0.8);
    tmpC.copy(C_LUZ).lerp(C_TENSO, ten).lerp(C_SOMBRA, S.shadow);
    LZ.pA.visible = LZ.pB.visible = true;
    LZ.pA.position.set(kid.x, kid.y + 0.05, kid.z); LZ.pA.scale.set(rA, 1, rA); LZ.pA.material.color.copy(tmpC); LZ.pA.material.opacity = 0.22 + 0.25 * S.light;
    LZ.pB.position.set(wolf.x, wolf.y + 0.05, wolf.z); LZ.pB.scale.set(rB, 1, rB); LZ.pB.material.color.copy(tmpC); LZ.pB.material.opacity = 0.22 + 0.25 * S.light;
    // el hilo: del pecho del niño al pecho del lobo; tenso = más fino, violeta y tiembla
    const k = (model && model.scale && model.scale.x) || 1, a = V(kid.x, kid.y + 0.95 * k, kid.z), b = V(wolf.x, wolf.y + 0.42 * ((D.growth || 1)), wolf.z);
    if (ten > 0.5) { const j = (ten - 0.5) * 0.12; a.x += rnd(-j, j); a.y += rnd(-j, j); b.x += rnd(-j, j); }
    const showT = d > 1.4;
    LZ.thread.visible = LZ.thread2.visible = showT;
    if (showT) {
      const w = lerp(0.035, 0.012, ten) * (out ? 0.6 : 1);
      placeRay(LZ.thread, a, b, w); placeRay(LZ.thread2, a, b, w * 2.6);
      LZ.thread.material.color.copy(tmpC); LZ.thread2.material.color.copy(tmpC);
      const fl = out ? 0.35 + 0.3 * Math.sin(now * 23) * Math.sin(now * 7) : 1;
      LZ.thread.material.opacity = (0.75 - 0.25 * ten) * fl; LZ.thread2.material.opacity = (0.22 - 0.1 * ten) * fl;
    }
    LZ.knot.visible = showT; if (showT) { LZ.knot.position.copy(a).lerp(b, 0.5); LZ.knot.material.color.copy(tmpC); LZ.knot.material.opacity = 0.35 + 0.35 * S.light + 0.15 * Math.sin(now * 4); LZ.knot.scale.setScalar(0.5 + 0.3 * S.light); }
    // la marca de luz sobre quien manejas (se ve fuerte justo después de cambiar y cuando están lejos)
    const me = wolfOn() ? V(wolf.x, wolf.y + 1.05 * (D.growth || 1), wolf.z) : V(kid.x, kid.y + 1.95 * k, kid.z);
    LZ.me.visible = true; LZ.me.position.copy(me).add(V(0, 0.06 * Math.sin(now * 3), 0));
    LZ.me.material.opacity = lerp(LZ.me.material.opacity, cl(S.swapT * 0.5 + (d > 6 ? 0.5 : 0), 0, 0.85), 0.12);
    // la sombra: viñeta y zumbido
    LZ.vig.style.opacity = (S.shadow * 0.95).toFixed(3);
    hum(S.shadow);
    if (out && S.outT > 0.6 && !S.said.out) { S.said.out = 1; say(S.stay ? 'Saliste de la luz: la sombra te frena · toca 👋 para que venga' : 'Saliste de la luz: la sombra te frena · vuelve con ' + (wolfOn() ? 'el niño' : 'el lobo'), '#c9b4ff'); }
    if (!out && S.outT <= 0) S.said.out = 0;
  }

  /* =============== el movimiento en conjunto =============== */
  const fwdOf = f => V(Math.sin(f), 0, Math.cos(f));
  const costOf = (k, D) => Math.round(COST[k] * Math.max(0.5, 1 - 0.035 * (lvl(D) - 1)));
  const L53 = () => self.HM_LOBOC && HM_LOBOC.S;
  function pay(k, D) { const c = costOf(k, D); if (S.en < c) { say('El lazo necesita luz · pisa el suelo un momento', '#c9b4ff'); try { if (btnJ) { btnJ.classList.add('no'); setTimeout(() => btnJ.classList.remove('no'), 300); } } catch (e) {} return false; } S.en -= c; return true; }
  function chainUp(D, kind) {
    S.chain = S.chainT > 0 ? S.chain + 1 : 1; S.chainT = 2.2; S.moves++;
    const n = S.chain; try { petBond(D, 1 + Math.min(4, n - 1)); } catch (e) {}
    try { if (self.HM_SKX) HM_SKX('wagi', 0.6); } catch (e) {}
    return n > 1 ? ' ×' + n : '';
  }
  function plat(p) {   // escalón de luz: una plataforma que dura 1,2 s (usa la del lobo de energía si está)
    try { if (self.HM_COMBO && HM_COMBO.platform) { HM_COMBO.platform(p); return; } } catch (e) {}
    const b = { min: V(p.x - 0.62, p.y - 0.12, p.z - 0.62), max: V(p.x + 0.62, p.y, p.z + 0.62), id: boxes.length, lab: 1, temp: true }; boxes.push(b);
    setTimeout(() => { const j = boxes.indexOf(b); if (j >= 0) boxes.splice(j, 1); }, 1200);
  }
  function launchKeep(dir, sp, t, keepY) { S.launch = { dir: dir.clone(), sp, t, keepY: !!keepY }; try { if (self.HM_PESO && HM_PESO.L) HM_PESO.L.takeoff = Math.max(HM_PESO.L.takeoff || 0, sp); } catch (e) {} }
  function kidAir() { return !pl.ground && !pl.pj && !pl.cl; }
  function placeWolf(D, p, face) {   // el lobo llega de un salto (está cerca): queda donde hace falta
    const from = D.pos.clone(); D.pos.set(p.x, p.y, p.z); D.g.position.copy(D.pos); if (face !== undefined) D.face = face;
    const A = L53() && L53().A; if (A) { A.vel.set(0, 0, 0); A.arc = null; A.wall = null; A.face = D.face; }
    if (from.distanceTo(p) > 0.6) { ray(from.add(V(0, 0.4, 0)), V(p.x, p.y + 0.4, p.z), 0xffe3a0, 0.09, 0.25); spark(0xffe3a0, V(p.x, p.y + 0.4, p.z), V(0, 0.6, 0), 6, 0.35, 0.5, 0, 0.5); }
  }
  function actKid(D) {
    if (pl.state === 'climb' || pl.state === 'anclado' || pl.state === 'colgado') return;
    if (self.HM_GANCHO && HM_GANCHO.G && HM_GANCHO.G.on) return;
    const d = hd(pl.pos, D.pos), hs = Math.hypot(pl.vel.x, pl.vel.z), f = fwdOf(pl.face), air = kidAir(), L = L53(), lv = lvl(D);
    if (d > S.R + 14) { say('El lazo no alcanza tan lejos · acércate al lobo', '#c9b4ff'); return; }
    let kind = d > 6 ? 'ancla' : air ? 'escalon' : hs > 3 ? 'lanzar' : 'trampolin';
    if (kind === 'escalon' && S.steps >= (lv >= 6 ? 2 : 1)) { say('Toca el suelo para otro escalón', '#c9b4ff'); return; }
    if (!pay(kind, D)) return;
    let tag = '';
    if ((kind === 'trampolin' || kind === 'lanzar') && S.stay) setStay(false, true);   // si el lobo estaba quieto, viene a ayudarte
    if (kind === 'trampolin') {
      placeWolf(D, V(pl.pos.x - f.x * 0.15, pl.pos.y, pl.pos.z - f.z * 0.15), pl.face); if (L) { L.forceJump = true; L.goal = { x: pl.pos.x, z: pl.pos.z, t: 0, brief: 0.5 }; }
      const up = P.jump * (1.7 + 0.02 * lv), sp = Math.max(3.2, hs);
      pl.vel.y = up; pl.vel.x = f.x * sp; pl.vel.z = f.z * sp; pl.ground = false; pl.jumped = true; pl.trick = true; launchKeep(f, sp, 0.45);
      try { AN.flipDur = 0.7; AN.flipT = 1e-4; AN.flipDir = 1; setState('air'); puff(pl.pos, 8, 0.8); } catch (e) {}
      try { D.landT = 0.25; petVoice(D, 'huff', 0.4); } catch (e) {}
      wave(pl.pos.clone(), 0xffe3a0, 2.6, 0.5); tone(330, 0.25, 'triangle', 0.05); tone(495, 0.35, 'triangle', 0.04, 0.08);
      tag = chainUp(D, kind); say('🐺 ¡Lobo trampolín!' + tag);
    } else if (kind === 'lanzar') {
      placeWolf(D, V(pl.pos.x - f.x * 1.0, pl.pos.y, pl.pos.z - f.z * 1.0), pl.face); if (L) { L.dashT = 1.0; L.goal = null; }
      const sp = 15 + 0.25 * lv;
      pl.vel.set(f.x * sp, 9.2, f.z * sp); pl.ground = false; pl.jumped = true; pl.trick = true; launchKeep(f, sp, 0.7);
      try { AN.flipDur = 0.8; AN.flipT = 1e-4; AN.flipDir = 1; setState('air'); puff(pl.pos, 10, 0.9); } catch (e) {}
      try { petVoice(D, D.growth > 0.9 ? 'bark' : 'yip', 0.45); } catch (e) {}
      whoosh(300, 1800, 0.7, 0.1); spark(0xffe3a0, pl.pos.clone().add(V(0, 0.6, 0)), f.clone().multiplyScalar(-3), 12, 0.4, 0.6, 0.5, 0.6);
      tag = chainUp(D, kind); say('🐺 ¡Lanzamiento!' + tag);
    } else if (kind === 'escalon') {
      S.steps++;
      const p = pl.pos.clone().addScaledVector(V(pl.vel.x, 0, pl.vel.z), 0.06); p.y = pl.pos.y - 0.05; plat(p);
      pl.vel.y = Math.max(pl.vel.y, P.jump * 1.08); pl.jumped = true; pl.trick = true;
      try { AN.flipDur = 0.5; AN.flipT = 1e-4; AN.flipDir = 1; setState('air'); } catch (e) {}
      ray(V(D.pos.x, D.pos.y + 0.45, D.pos.z), p, 0xffe3a0, 0.06, 0.4); wave(p, 0xffe3a0, 1.6, 0.45); spark(0xfff2c8, p, V(0, 1.2, 0), 10, 0.3, 0.6, 0, 0.6);
      try { petVoice(D, 'yip', 0.3); } catch (e) {} chord([523, 784], 0.3, 0.04, 0.05);
      tag = chainUp(D, kind); say('✦ Escalón de luz' + tag);
    } else {   // ancla: el lobo se planta y el hilo te lleva
      if (L) { L.goal = { x: D.pos.x, z: D.pos.z, t: 0, brief: 1.4 }; L.dashT = 0; }
      try { D.landT = 0.3; petVoice(D, 'huff', 0.45); } catch (e) {}
      S.zip = { who: 'kid', t: 0, max: cl(d / 18, 0.35, 1.0), D };
      pl.ground = false; pl.jumped = true; try { setState('air'); } catch (e) {}
      whoosh(500, 1400, 0.5, 0.08); tone(660, 0.3, 'sine', 0.04);
      tag = chainUp(D, kind); say('🐺 ¡Ancla! El hilo te lleva' + tag);
    }
  }
  function actWolf(D) {
    const H = HX(), A = H && H.A; if (!A) return;
    const d = hd(pl.pos, D.pos), f = fwdOf(A.face), lv = lvl(D);
    let kind = !A.ground ? 'escalon' : d < 4 ? 'trampolin' : d < S.R + 14 ? 'ancla' : null;
    if (!kind) { say('El niño está muy lejos', '#c9b4ff'); return; }
    if (kind === 'escalon' && S.steps >= (lv >= 6 ? 2 : 1)) { say('Toca el suelo para otro escalón', '#c9b4ff'); return; }
    if (!pay(kind, D)) return;
    let tag = '';
    if (kind === 'escalon') {
      S.steps++; const p = D.pos.clone(); p.y -= 0.04; plat(p);
      A.vel.y = Math.max(A.vel.y, (A.jumpV || 8) * 1.05); A.arc = null; A.ground = false;
      ray(V(pl.pos.x, pl.pos.y + 1, pl.pos.z), p, 0xffe3a0, 0.06, 0.4); wave(p, 0xffe3a0, 1.4, 0.45); spark(0xfff2c8, p, V(0, 1.2, 0), 8, 0.3, 0.6, 0, 0.6);
      chord([523, 784], 0.3, 0.04, 0.05); tag = chainUp(D, kind); say('✦ Escalón de luz' + tag);
    } else if (kind === 'trampolin') {
      // el niño junta las manos y lo impulsa
      pl.pos.set(D.pos.x - f.x * 0.7, pl.pos.y, D.pos.z - f.z * 0.7); pl.vel.set(0, 0, 0); try { setState('idle'); } catch (e) {}
      A.vel.set(f.x * 6, (A.jumpV || 8) * 1.6, f.z * 6); A.arc = null; A.wall = null; A.ground = false;
      try { D.hmFlip = 0; petVoice(D, 'yip', 0.45); } catch (e) {}
      wave(D.pos.clone(), 0xffe3a0, 2.4, 0.5); tone(330, 0.25, 'triangle', 0.05); tone(495, 0.35, 'triangle', 0.04, 0.08);
      tag = chainUp(D, kind); say('🧒 ¡El niño te impulsa!' + tag);
    } else {
      S.zip = { who: 'kid', t: 0, max: cl(d / 18, 0.35, 1.0), D, toWolf: true };
      pl.ground = false; pl.jumped = true; try { setState('air'); } catch (e) {}
      whoosh(500, 1400, 0.5, 0.08); tag = chainUp(D, kind); say('🧒 El niño llega por el hilo' + tag);
    }
  }
  function zipTick(dt) {
    const Z = S.zip; if (!Z) return; const D = Z.D; Z.t += dt;
    const to = V(D.pos.x, D.pos.y + 0.6, D.pos.z), from = pl.pos, dir = to.clone().sub(from), dist = dir.length();
    if (dist < 1.6 || Z.t > Z.max + 0.4 || !D.g.visible) {   // llega: salta al lado del lobo con el impulso
      const f = V(dir.x, 0, dir.z).normalize(); pl.vel.set(f.x * 5, P.jump * 0.85, f.z * 5); pl.trick = true; S.zip = null;
      try { AN.flipDur = 0.55; AN.flipT = 1e-4; AN.flipDir = 1; } catch (e) {} wave(D.pos.clone(), 0xffe3a0, 2, 0.45); return;
    }
    dir.normalize(); const sp = 22 + 6 * Math.min(1, Z.t / 0.3);
    pl.vel.set(dir.x * sp, dir.y * sp + 2.5 * Math.cos(Math.min(1, Z.t / Z.max) * Math.PI), dir.z * sp); pl.ground = false;
    try { if (self.HM_PESO && HM_PESO.L) HM_PESO.L.takeoff = Math.max(HM_PESO.L.takeoff || 0, sp); } catch (e) {}
    if (Math.random() < 0.5) spark(0xffe3a0, pl.pos.clone().add(V(0, 0.9, 0)), V(0, 0, 0), 1, 0.3, 0.4, 0, 0.2);
  }
  function launchTick(dt) {
    const Lh = S.launch; if (!Lh) return; Lh.t -= dt;
    const along = pl.vel.x * Lh.dir.x + pl.vel.z * Lh.dir.z; if (along < Lh.sp) { pl.vel.x += Lh.dir.x * (Lh.sp - along); pl.vel.z += Lh.dir.z * (Lh.sp - along); }
    try { if (self.HM_PESO && HM_PESO.L && !pl.ground) HM_PESO.L.takeoff = Math.max(HM_PESO.L.takeoff || 0, Lh.sp); } catch (e) {}
    if (Lh.t <= 0 || (pl.ground && !Lh.keepY)) S.launch = null;
  }
  const PRE = [];
  function act() {
    if (!CFG.on || !inLab() || EMBED || S.cd > 0) return;
    if (self.HM_QUIEN !== 'juntos') { toJuntos(); return; }
    const D = dog(); if (!D || !D.g || !D.g.visible) { say('El lobo todavía no está aquí'); return; }
    S.cd = 0.3;
    for (const f of PRE) { try { if (f(D)) return; } catch (e) {} }   // otras etapas pueden usar el toque primero (p. ej. golpe de luz a la guardiana)
    if (wolfOn()) actWolf(D); else actKid(D);
  }

  /* =============== cambiar entre el niño y el lobo =============== */
  function toJuntos() { try { if (self.HM_QUIENX) HM_QUIENX.setWho('juntos'); } catch (e) {} }
  function swap() {
    if (!CFG.on || !inLab() || EMBED) return;
    if (self.HM_QUIEN !== 'juntos') { toJuntos(); return; }
    const D = dog(); if (!D || !self.HMX) return;
    const was = wolfOn(), from = was ? D.pos.clone() : pl.pos.clone();
    setStay(false, true); S.zip = null;
    try { HMX.swap(!was); } catch (e) {}
    if (wolfOn() === was) return;   // no se pudo
    S.camFrom = { p: from.clone(), t: 0, dur: 0.45 }; S.swapT = 2.2;
    const to = wolfOn() ? D.pos : pl.pos; S.puls = { a: from.clone().add(V(0, 0.8, 0)), b: to.clone().add(V(0, 0.8, 0)), t: 0 };
    spark(0xfff2c8, to.clone().add(V(0, 0.8, 0)), V(0, 1, 0), 10, 0.35, 0.6, 0, 0.5); chord(wolfOn() ? [392, 523] : [523, 392], 0.25, 0.04, 0.06);
  }
  // la cámara pasa de uno al otro sin saltar
  const prevCam = self.HM_CAMPL;
  const camF = { pos: V(), vel: V(), state: 'idle', ground: true, guard: false, face: 0, h: 0.6, camY: 1.5, camK: 1 };
  self.HM_CAMPL = () => {
    const F0 = prevCam ? prevCam() : null;
    try {
      const C = S.camFrom; if (!C || !CFG.on) return F0;
      const tgt = F0 || pl, u = cl(C.t / C.dur, 0, 1), e = u * u * (3 - 2 * u);
      if (u >= 1) { S.camFrom = null; return F0; }
      camF.pos.copy(C.p).lerp(tgt.pos, e); camF.vel.copy(tgt.vel || V()); camF.state = tgt.state || 'idle'; camF.ground = tgt.ground !== false; camF.face = tgt.face || 0;
      camF.camY = tgt.camY !== undefined ? tgt.camY : 1.5; camF.camK = tgt.camK !== undefined ? tgt.camK : 1; camF.h = tgt.h || 1;
      return camF;
    } catch (e) { return F0; }
  };

  /* =============== quieto / ven =============== */
  function setStay(on, quiet) {
    if (S.stay === on) return; S.stay = on; const L = L53(), D = dog();
    if (on) {
      if (!wolfOn() && L && D) { S.stayP = { x: D.pos.x, z: D.pos.z }; L.goal = { x: D.pos.x, z: D.pos.z, t: 0, brief: 1e9, stay: true }; if (self.HM_LOBOC && S.lejos0 === null) { S.lejos0 = HM_LOBOC.CFG.lejos; HM_LOBOC.CFG.lejos = 1e9; } }
      if (!quiet) { say(wolfOn() ? '👋 El niño se queda quieto' : '👋 El lobo se queda quieto'); try { if (D && !wolfOn()) petVoice(D, 'huff', 0.3); } catch (e) {} }
    } else {
      S.stayP = null; if (L && L.goal && L.goal.stay) L.goal = null;
      if (self.HM_LOBOC && S.lejos0 !== null) { HM_LOBOC.CFG.lejos = S.lejos0; S.lejos0 = null; }
      if (!quiet) { say(wolfOn() ? '🧒 ¡Ven!' : '🐺 ¡Ven!'); if (L && !wolfOn()) L.dashT = 1.4; try { if (D && !wolfOn()) petVoice(D, 'yip', 0.4); } catch (e) {} }
    }
    drawStay();
  }
  // el niño quieto mientras manejas al lobo; la sombra frena a quien manejas
  const prevIn = self.HM_INPUT;
  const scaleIn = (r, k) => (k < 0.999 && r ? Object.assign({}, r, { x: (r.x || 0) * k, y: (r.y || 0) * k }) : r);
  self.HM_INPUT = r => {
    if (!CFG.on || !inLab() || self.HM_QUIEN !== 'juntos') return prevIn ? prevIn(r) : r;
    const k = 1 - CFG.slow * S.shadow;
    if (wolfOn()) {
      let z = prevIn ? prevIn(scaleIn(r, k)) : r;
      if ((S.stay || S.zip) && z) z = Object.assign({}, z, { x: 0, y: 0, jump: false, jumpHeld: false });
      return z;
    }
    return scaleIn(prevIn ? prevIn(r) : r, k);
  };

  /* =============== botones, teclas y el panel 🎯 =============== */
  const css = document.createElement('style');
  css.textContent =
    '#bJunto,#bCambio,#bQuieto{position:fixed;z-index:41;border-radius:50%;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;font:700 11px system-ui,sans-serif}' +
    '#bJunto{right:calc(118px + env(safe-area-inset-right,0px));bottom:calc(186px + env(safe-area-inset-bottom,0px));width:72px;height:72px;border:2px solid rgba(255,227,160,.75);background:radial-gradient(circle at 50% 40%,rgba(120,90,30,.75),rgba(30,22,10,.8))}' +
    '#bJunto b{font-size:22px;color:#ffe3a0;text-shadow:0 0 8px rgba(255,227,160,.8)}#bJunto i{position:absolute;left:0;bottom:0;height:5px;background:#ffe3a0;transition:width .15s}#bJunto.no{opacity:.45}#bJunto.down{transform:scale(.92)}' +
    '#bCambio{right:calc(32px + env(safe-area-inset-right,0px));bottom:calc(132px + env(safe-area-inset-bottom,0px));width:66px;height:66px;border:2px solid rgba(255,255,255,.4);background:rgba(20,18,32,.72);font-size:12px}#bCambio b{font-size:20px}' +
    '#bQuieto{right:calc(42px + env(safe-area-inset-right,0px));bottom:calc(210px + env(safe-area-inset-bottom,0px));width:50px;height:50px;border:2px solid rgba(201,180,255,.55);background:rgba(28,20,44,.72);font-size:10px}#bQuieto b{font-size:17px}#bQuieto.on{border-color:#c9b4ff;background:rgba(80,50,140,.75)}' +
    'html.hm-du.touch #bJunto,html.hm-du.touch #bCambio,html.hm-du.touch #bQuieto{display:flex}html.hm-du #bDupla,html.hm-du #bCombo{display:none!important}' +
    'html.hm-foto #bJunto,html.hm-foto #bCambio,html.hm-foto #bQuieto,html.hm-rep #bJunto,html.hm-rep #bCambio,html.hm-rep #bQuieto{visibility:hidden!important}' +
    '#duHud{position:fixed;left:50%;transform:translateX(-50%);top:calc(54px + env(safe-area-inset-top,0px));z-index:40;font:600 12px system-ui,sans-serif;color:#fff3d6;background:rgba(20,16,30,.55);border:1px solid rgba(255,227,160,.35);border-radius:14px;padding:3px 10px;display:none;pointer-events:none;white-space:nowrap}html.hm-du #duHud{display:block}#duHud i{display:inline-block;width:60px;height:5px;border-radius:3px;background:rgba(255,255,255,.18);margin:0 0 1px 6px;vertical-align:middle;overflow:hidden}#duHud i u{display:block;height:100%;background:#ffe3a0}';
  document.head.appendChild(css);
  const mk = (id, html, label) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.innerHTML = html; b.setAttribute('aria-label', label); document.body.appendChild(b); for (const ev of ['pointerdown', 'mousedown']) b.addEventListener(ev, e => e.stopPropagation()); return b; };
  const btnJ = mk('bJunto', '<b>✦</b>Juntos<i></i>', 'Movimiento en conjunto con el lobo'), barJ = btnJ.querySelector('i');
  const btnC = mk('bCambio', '<b>⇄</b><span>Lobo</span>', 'Cambiar entre el niño y el lobo');
  const btnQ = mk('bQuieto', '<b>👋</b><span>Quieto</span>', 'Que el otro se quede quieto o venga');
  const hud = document.createElement('div'); hud.id = 'duHud'; document.body.appendChild(hud);
  // táctil: actúa al tocar; el «click» que el navegador manda después no repite la acción
  let lastTouch = 0;
  const tap = (b, fn) => {
    b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); lastTouch = performance.now(); b.classList.add('down'); fn(); }, { passive: false });
    b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('down'); }, { passive: false });
    b.addEventListener('click', e => { e.preventDefault(); if (performance.now() - lastTouch > 700) fn(); try { canvas.focus({ preventScroll: true }); } catch (er) {} });
  };
  tap(btnJ, act); tap(btnC, swap); tap(btnQ, () => setStay(!S.stay));
  function drawStay() { btnQ.classList.toggle('on', S.stay); btnQ.querySelector('span').textContent = S.stay ? 'Ven' : 'Quieto'; btnQ.querySelector('b').textContent = S.stay ? '🫴' : '👋'; }
  addEventListener('keydown', e => {
    if (!CFG.on || e.repeat || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '') || !inLab()) return;
    if (e.code === 'KeyI' && self.HM_QUIEN === 'juntos') { e.preventDefault(); act(); }   // (T e Y los bloquea la pista)
    else if (e.code === 'Period') { e.preventDefault(); if (self.HM_QUIEN !== 'juntos') toJuntos(); else setStay(!S.stay); }
    else if (e.code === 'KeyX' && self.HM_QUIEN !== 'juntos') { /* 32 cambia con X; aquí X te deja en 🧒🐺 primero */ }
  }, true);
  try {
    if (self.HM_SALA && HM_SALA.S) (HM_SALA.S.extra || (HM_SALA.S.extra = [])).push({
      html: () => '<h4 style="margin-top:12px">✦ Dos que son uno</h4><div class="r"><span>Lazo y movimiento en conjunto</span>' +
        `<button type="button" data-du="1" class="${CFG.on ? 'on' : ''}">Encendido</button><button type="button" data-du="0" class="${CFG.on ? '' : 'on'}">Apagado</button></div>`,
      click: b => { if (b.dataset.du !== undefined) { CFG.on = b.dataset.du === '1'; try { localStorage.setItem('hm-dosuno', CFG.on ? '1' : '0'); } catch (e) {} if (!CFG.on) { lazoHide(); setStay(false, true); document.documentElement.classList.remove('hm-du'); } return true; } return false; }
    });
  } catch (e) {}

  /* =============== cada cuadro =============== */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try { fxTick(dt); waveTick(dt); beamTick(dt); rayTick(dt); } catch (e) {}   // los efectos corren siempre (los usan otras etapas)
    try {
      const D = dog(), on = CFG.on && !EMBED && inLab() && self.HM_QUIEN === 'juntos' && D && D.g && D.g.visible;
      document.documentElement.classList.toggle('hm-du', !!(CFG.on && !EMBED && inLab() && self.HM_QUIEN === 'juntos'));
      if (!on) { if (LZ.built && LZ.pA.visible) lazoHide(); if (S.stay) setStay(false, true); S.zip = null; S.launch = null; S.camFrom = null; return; }
      S.cd = Math.max(0, S.cd - dt); S.swapT = Math.max(0, S.swapT - dt); S.chainT = Math.max(0, S.chainT - dt);
      if (S.camFrom) S.camFrom.t += dt;
      const who = wolfOn() ? 'lobo' : 'nino'; if (who !== S.lastWho) { if (S.lastWho) setStay(false, true); S.lastWho = who; }
      // suelo: recarga y reinicia los escalones
      const grounded = wolfOn() ? !!(HX().A && HX().A.ground) : pl.ground;
      if (grounded) { S.steps = 0; if (S.chainT < 1.6) S.chain = 0; }
      S.en = Math.min(100, S.en + dt * (grounded ? (S.d < S.R ? 30 : 10) : (S.d < S.R * 0.55 ? 4 : 0)));
      zipTick(dt); launchTick(dt);
      // si el lobo quieto quedó muy lejos de su sitio (lo empujaron), vuelve
      if (S.stay && !wolfOn()) {
        const L = L53(); if (!S.stayP) S.stayP = { x: D.pos.x, z: D.pos.z };
        // ya llegó (o casi): su sitio es donde está; así no "lucha" por el último medio metro y el rescate no lo trae de vuelta
        if (Math.hypot(D.pos.x - S.stayP.x, D.pos.z - S.stayP.z) < 1.2) { S.stayP.x = D.pos.x; S.stayP.z = D.pos.z; }
        if (L) { L.stuck = 0; L.fallT = 0; }
        if (L && (!L.goal || !L.goal.stay || L.goal.x !== S.stayP.x || L.goal.z !== S.stayP.z)) L.goal = { x: S.stayP.x, z: S.stayP.z, t: 0, brief: 1e9, stay: true };
        if (L) { L.dashT = 0; L.sniff = null; }
      }
      lazoTick(dt, D, now);
      // la chispa del cambio recorre el hilo
      if (S.puls) { S.puls.t += dt / 0.35; const u = Math.min(1, S.puls.t); LZ.puls.visible = u < 1; LZ.puls.position.copy(S.puls.a).lerp(S.puls.b, u * u * (3 - 2 * u)); LZ.puls.material.opacity = 1 - u * 0.5; if (u >= 1) S.puls = null; }
      // el vínculo crece moviéndose juntos dentro de la luz
      const hs = wolfOn() ? (D.speed || 0) : Math.hypot(pl.vel.x, pl.vel.z);
      if (S.d < S.R * 0.6 && hs > 2) { S.bondT += dt; if (S.bondT > 6) { S.bondT = 0; try { petBond(D, 1); } catch (e) {} } }
      // botones y barra
      barJ.style.width = S.en.toFixed(0) + '%'; btnJ.classList.toggle('no', S.en < 20);
      btnC.querySelector('span').textContent = wolfOn() ? 'Niño' : 'Lobo';
      const lv = lvl(D); hud.innerHTML = (wolfOn() ? '🐺 Manejas al lobo' : '🧒 Manejas al niño') + ' · Lazo Nv ' + lv + (S.stay ? ' · 👋 quieto' : '') + '<i><u style="width:' + Math.round(S.light * 100) + '%"></u></i>';
      if (!S.said.hi) { S.said.hi = 1; say(document.documentElement.classList.contains('touch') ? '✦ Juntos: movimiento en conjunto · ⇄ cambia de personaje' : '✦ T: movimiento en conjunto · X: cambia de personaje · Y: quieto/ven', '#ffe3a0'); }
    } catch (e) { if (!S.err) { S.err = 1; console.error('Dos que son uno', e); } }
  };
  const keepFar = () => CFG.on && self.HM_QUIEN === 'juntos';
  self.HM_DOSUNO = { S, CFG, act, swap, setStay, COST, costOf, lazoTick, keepFar, PRE };
})();
} catch (e) { console.error('Dos que son uno', e); }
