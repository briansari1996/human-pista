try {   // Etapa 6 (parte posible sin el computador de Sari) · aspecto, momentos en conjunto y sonido del mapa nuevo (17 dic 2026)
/* Solo actúa dentro del mapa nuevo (57). Nada cambia fuera de él.
   · ASPECTO: pasto en matas (en la tarjeta de video, un solo dibujo), piedras sueltas, musgo sobre los pilares y una niebla que se
     tiñe de morado mientras las Cumbres están en sombra y se entibia cuando el faro se enciende (vuelve a su color al salir).
     El pasto del norte también se apaga con la sombra y recupera el verde con el faro.
   · EN CONJUNTO: (1) descanso: si el niño y el lobo se quedan quietos juntos unos segundos, el lobo se sienta a tu lado y canta ♪;
     (2) celebración: cuando el faro se enciende, el lobo salta dos veces y aúlla; (3) aterrizaje juntos: si caen al suelo casi a la vez
     después de un salto largo, una onda de luz suave sale de los dos.
   · SONIDO: viento que sube con la altura (más fuerte en las Cumbres), un pulso grave cerca de las manchas de sombra,
     un acorde suave cerca del faro encendido y el grito lejano de la guardiana libre de vez en cuando.
   · 🎯 «🎨 Aspecto del mapa nuevo»: encender/apagar (hm-aspecto=0 o ?aspecto=0). self.HM_ASPECTO = { S, CFG } */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const M = () => self.HM_MAPA, FX = () => self.HM_FX2, FA = () => self.HM_FARO;
  const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
  const CFG = { on: (() => { try { return qs.get('aspecto') !== '0' && localStorage.getItem('hm-aspecto') !== '0'; } catch (e) { return true; } })() };
  const S = { built: false, deco: [], grassN: null, fogBase: null, wasHere: false, idleT: 0, sit: false, litWas: null, air: 0, landT: 0, wolfAir: 0, kidAir: 0, snd: null, cryT: 8, padT: 3, pulseT: 0 };
  const dog = () => { try { return PETS.find(p => p.dog) || null; } catch (e) { return null; } };
  const wolfOn = () => { try { return !!(self.HMX && HMX.HMC && HMX.HMC.on); } catch (e) { return false; } };
  const here = () => { const m = M(); return !!(CFG.on && m && m.S.built && m.S.here && inLab()); };

  /* ---------- aspecto ---------- */
  function freeAt(x, z) {   // ¿el punto (local) está libre para pasto? (fuera de la grieta, del templo, de pilares y del lago)
    if (Math.abs(x) < 6.5 && Math.abs(z) < 42) return false;
    if (x > 10 && x < 32 && z > -10 && z < 12) return false;
    if (x > -53 && x < -35 && z > -65 && z < -47) return false;
    if (x > -53 && x < -27 && z > 43 && z < 61) return false;
    if (x > 32 && x < 48 && z > 44 && z < 60) return false;
    return Math.abs(x) < 68 && Math.abs(z) < 68;
  }
  function build() {
    if (S.built || !M() || !M().S.built) return; S.built = true;
    const m = M(), dummy = new T.Object3D();
    const geo = new T.ConeGeometry(0.09, 0.55, 3, 1, true); geo.translate(0, 0.27, 0);
    const mk = (n, col, test) => {
      const mat = new T.MeshLambertMaterial({ color: col, side: T.DoubleSide });
      const im = new T.InstancedMesh(geo, mat, n); let k = 0, tries = 0;
      while (k < n && tries++ < n * 8) {
        const x = rnd(-68, 68), z = rnd(-68, 68); if (!freeAt(x, z) || !test(z)) continue;
        for (let j = 0; j < 3 && k < n; j++) { dummy.position.set(m.MX + x + rnd(-0.3, 0.3), m.LY + 0.01, m.MZ + z + rnd(-0.3, 0.3)); dummy.rotation.set(rnd(-0.25, 0.25), rnd(0, 6.28), rnd(-0.25, 0.25)); dummy.scale.setScalar(rnd(0.7, 1.4)); dummy.updateMatrix(); im.setMatrixAt(k++, dummy.matrix); }
      }
      im.count = k; im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; im.visible = false; scene.add(im); S.deco.push(im); return im;
    };
    mk(1500, 0x86a65a, z => z > -14);
    S.grassN = mk(900, 0x86a65a, z => z <= -14); S.grassN.userData.c0 = new T.Color(0x86a65a);
    // piedras sueltas
    const rg = new T.IcosahedronGeometry(0.35, 0), rm = new T.MeshLambertMaterial({ color: 0x8b8475, flatShading: true });
    const rocks = new T.InstancedMesh(rg, rm, 70); let k = 0;
    while (k < 70) { const x = rnd(-68, 68), z = rnd(-68, 68); if (!freeAt(x, z)) continue; dummy.position.set(m.MX + x, m.LY + 0.08, m.MZ + z); dummy.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); const s = rnd(0.5, 1.8); dummy.scale.set(s, s * rnd(0.5, 0.9), s); dummy.updateMatrix(); rocks.setMatrixAt(k++, dummy.matrix); }
    rocks.instanceMatrix.needsUpdate = true; rocks.visible = false; scene.add(rocks); S.deco.push(rocks);
    // musgo encima de los pilares y del templo (solo se ve)
    const moss = new T.MeshLambertMaterial({ color: 0x6f8a4a, flatShading: true });
    try { for (const b of boxes) if (b.mapa && (b.pilar || b.cumbre || b.techo)) { const w = b.max.x - b.min.x, d = b.max.z - b.min.z; const g = new T.Mesh(new T.BoxGeometry(w * rnd(0.55, 0.85), 0.08, d * rnd(0.5, 0.85)), moss); g.position.set((b.min.x + b.max.x) / 2 + rnd(-0.3, 0.3), b.max.y + 0.03, (b.min.z + b.max.z) / 2 + rnd(-0.3, 0.3)); g.visible = false; scene.add(g); S.deco.push(g); } } catch (e) {}
  }
  function fogTick(dt, h) {
    const f = scene.fog; if (!f) return;
    if (h && !S.wasHere) S.fogBase = f.color.clone();
    if (!h && S.wasHere && S.fogBase) { f.color.copy(S.fogBase); S.fogBase = null; }
    S.wasHere = h; if (!h || !S.fogBase) return;
    const sh = FA() ? FA().S.shade : 0, lit = FA() && FA().lit();
    const tgt = S.fogBase.clone().lerp(new T.Color(0x4a3d62), 0.45 * sh); if (lit) tgt.lerp(new T.Color(0xf0c89a), 0.15 * (1 - sh));
    f.color.lerp(tgt, Math.min(1, dt * 1.5));
    if (S.grassN) S.grassN.material.color.copy(S.grassN.userData.c0).lerp(new T.Color(0x3a3448), 0.6 * sh);
  }

  /* ---------- momentos en conjunto ---------- */
  function together(dt, now) {
    const D = dog(); if (!D || !D.pos) return; const F = FX();
    const d = Math.hypot(pl.pos.x - D.pos.x, pl.pos.z - D.pos.z), still = pl.ground && Math.hypot(pl.vel.x, pl.vel.z) < 0.25 && !wolfOn();
    // (1) descanso: quietos juntos 5 s → el lobo se sienta a tu lado
    S.idleT = still && d < 5 ? S.idleT + dt : 0;
    if (S.idleT > 5 && !S.sit) {
      S.sit = true;
      try { const L = self.HM_LOBOC; if (L && L.S) { const r = V(Math.cos(pl.face), 0, -Math.sin(pl.face)); L.S.goal = { x: pl.pos.x + r.x * 1.1, z: pl.pos.z + r.z * 1.1, t: 3, brief: true }; } } catch (e) {}
      setTimeout(() => { try { if (S.sit) { D.hold = 'sit'; D.holdT = 8; emote(D, 'n', 2.2); } } catch (e) {} }, 1200);
      try { F && F.chord([392, 494, 587], 0.9, 0.02, 0.12); } catch (e) {}
    }
    if (S.sit && S.idleT === 0) { S.sit = false; try { if (D.hold === 'sit') { D.hold = null; D.holdT = 0; } } catch (e) {} }
    // (3) aterrizaje juntos después de un salto largo
    S.kidAir = pl.ground ? 0 : S.kidAir + dt; const wg = !!(D.ground || D.onGround || (self.HM_LOBOC && HM_LOBOC.S.A && HM_LOBOC.S.A.ground));
    S.wolfAir = wg ? 0 : S.wolfAir + dt;
    if (!S.prevK && pl.ground && S.lastKidAir > 0.7) S.kLand = now; if (!S.prevW && wg && S.lastWolfAir > 0.7) S.wLand = now;
    if (S.kLand && S.wLand && Math.abs(S.kLand - S.wLand) < 0.45 && d < 6 && now - (S.bothT || 0) > 3) { S.bothT = now; try { const c = pl.pos.clone().add(D.pos).multiplyScalar(0.5); F.wave(c.add(V(0, 0.1, 0)), 0xffe3a0, 4, 0.6); F.tone(660, 0.2, 'triangle', 0.03); F.tone(880, 0.25, 'triangle', 0.025, 0.06); } catch (e) {} S.kLand = S.wLand = 0; }
    if (!pl.ground) S.lastKidAir = S.kidAir; if (!wg) S.lastWolfAir = S.wolfAir; S.prevK = pl.ground; S.prevW = wg;
    // (2) celebración cuando el faro se enciende
    const lit = !!(FA() && FA().lit()); if (S.litWas === false && lit) {
      try { const L = self.HM_LOBOC; if (L && L.S) { L.S.forceJump = true; setTimeout(() => { L.S.forceJump = true; }, 700); } } catch (e) {}
      setTimeout(() => { try { if (typeof wolfHowl === 'function') wolfHowl(D, false); } catch (e) {} howl(); }, 1500);
    }
    S.litWas = lit;
  }
  function howl() { try { const c = SFX.ctx; if (!c || SFX.on === false) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(420, t); o.frequency.linearRampToValueAtTime(690, t + 0.5); o.frequency.linearRampToValueAtTime(620, t + 1.6); o.frequency.linearRampToValueAtTime(380, t + 2.3); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4); o.connect(g); g.connect(SFX.out || c.destination); o.start(t); o.stop(t + 2.5); } catch (e) {} }

  /* ---------- sonido ---------- */
  function sndOn() {
    if (S.snd) return; try { const c = SFX.ctx; if (!c || !SFX.noise) return;
      const s = c.createBufferSource(); s.buffer = SFX.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.7; const g = c.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(SFX.out || c.destination); s.start(); S.snd = { s, f, g };
    } catch (e) {}
  }
  function sndOff() { if (!S.snd) return; try { S.snd.g.gain.setTargetAtTime(0, SFX.ctx.currentTime, 0.3); const s = S.snd.s; setTimeout(() => { try { s.stop(); } catch (e) {} }, 1200); } catch (e) {} S.snd = null; }
  function sndTick(dt, now) {
    if (!S.snd) sndOn(); if (!S.snd) return; const m = M(), c = SFX.ctx;
    const hgt = cl((pl.pos.y - m.LY) / 18, 0, 1), north = cl((m.MZ - 14 - pl.pos.z) / 30, 0, 1), W = self.HM_VIENTO ? HM_VIENTO.k : 0.4;
    const v = (0.012 + 0.03 * hgt + 0.012 * north) * (0.6 + 0.6 * W) * (SFX.on === false ? 0 : 1);
    try { S.snd.g.gain.setTargetAtTime(v, c.currentTime, 0.4); S.snd.f.frequency.setTargetAtTime(320 + 500 * hgt + 200 * Math.sin(now * 0.4), c.currentTime, 0.5); } catch (e) {}
    const F = FX(), Fa = FA(); if (!F || !Fa) return;
    // pulso grave cerca de una mancha de sombra
    if (!Fa.lit()) { let near = 99; for (const p of Fa.S.patches) if (!p.gone) near = Math.min(near, p.g.position.distanceTo(pl.pos)); S.pulseT -= dt; if (near < 9 && S.pulseT <= 0) { S.pulseT = 1.1 + near * 0.15; F.tone(58 + (9 - near) * 3, 0.5, 'sine', 0.012 + 0.03 * (1 - near / 9)); } }
    else {
      // acorde suave cerca del faro y grito lejano de la guardiana libre
      const dF = pl.pos.distanceTo(m.P.lamp); S.padT -= dt; if (dF < 30 && S.padT <= 0) { S.padT = 7 + rnd(0, 4); F.chord([262, 330, 392, 523].map(f => f * (rnd(0, 1) < 0.5 ? 1 : 1.5)), 3.2, 0.012 * (1 - dF / 30) + 0.004, 0.35); }
      S.cryT -= dt; if (S.cryT <= 0) { S.cryT = 14 + rnd(0, 12); F.tone(1250, 0.16, 'triangle', 0.012); F.tone(1050, 0.28, 'triangle', 0.01, 0.12); }
    }
  }

  /* ---------- cada cuadro ---------- */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      if (!S.built) { if (CFG.on) build(); if (!S.built) return; }
      const h = here();
      for (const o of S.deco) o.visible = h;
      fogTick(dt, h);
      if (!h) { sndOff(); S.idleT = 0; S.sit = false; return; }
      if (self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on) return;
      together(dt, now); sndTick(dt, now);
    } catch (e) { if (!S.err) { S.err = 1; console.error('Aspecto', e); } }
  };

  try {
    if (self.HM_SALA && HM_SALA.S) (HM_SALA.S.extra || (HM_SALA.S.extra = [])).push({
      html: () => '<h4 style="margin-top:12px">🎨 Aspecto del mapa nuevo</h4><div class="r"><span>Pasto, niebla, sonido y momentos en conjunto</span>' +
        `<button type="button" data-asp="1" class="${CFG.on ? 'on' : ''}">Encendido</button><button type="button" data-asp="0" class="${CFG.on ? '' : 'on'}">Apagado</button></div>`,
      click: b => { if (b.dataset.asp === undefined) return false; CFG.on = b.dataset.asp === '1'; try { localStorage.setItem('hm-aspecto', CFG.on ? '1' : '0'); } catch (e) {} return true; }
    });
  } catch (e) {}

  self.HM_ASPECTO = { S, CFG };
})();
} catch (e) { console.error('60-aspecto', e); }
