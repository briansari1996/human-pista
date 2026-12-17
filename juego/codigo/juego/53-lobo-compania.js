try {   // Movilidad · Mejora 4: el lobo te acompaña (16 dic 2026)
/* Modo «🧒🐺 juntos» del botón de arriba a la derecha (35e): manejas al chico y el lobo va contigo, con SU cuerpo y SU parkour
   (el mismo control del lobo que usas cuando lo manejas: WC.step de 27, con el parkour de 27b, el anclaje ninja de 33t y la
   suspensión de 33r), pero guiado por una pequeña IA programada en vez del stick:
   · Camina, trota y corre a tu lado (elige un lado y se queda en él); si vas rápido, a veces se adelanta un poco.
   · Si te subes a algo (cajón, tronco, rama baja) salta detrás de ti; si se atasca contra algo, salta para pasar.
   · Si saltas corriendo cerca de él, a veces salta contigo.
   · Si quedas muy arriba (anclado en un árbol, en el mirador), espera abajo mirando hacia arriba en vez de intentar seguirte.
   · Si te quedas quieto, se sienta a tu lado; al rato sale a olfatear cerca y vuelve.
   · Si queda muy lejos, cae al vacío o se traba mucho rato, aparece a tu lado con un destello de luz (es un ser de luz).
   Este es el «cerebro de respaldo» del lobo: cuando llegue la IA viajera (Ollama), ella decidirá las intenciones (a dónde ir,
   qué mirar) y esto seguirá moviendo el cuerpo.
   self.HM_LOBOC = { S, near, CFG } */
if (self.HM_PISTA) (() => {
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const S = { on: false, A: null, side: 1, stuck: 0, jcd: 0, tries: 0, idle: 0, sniff: null, sniffCd: 4, fallT: 0, statT: 0, lastD: 0, plJump: false, wasOn: false, lead: 0, leadT: 0, hs: 0 };
  const CFG = { lado: 1.5, atras: 0.5, lejos: 22 };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const dog = () => { try { return PETS.find(p => p.dog) || null; } catch (e) { return null; } };
  const active = () => inLab() && self.HM_QUIEN === 'juntos' && !(self.HMX && HMX.HMC && HMX.HMC.on);

  function actor(D) {
    const st = petStats(D), g = cl(D.growth || 1, 0.5, 1.3), K = self.HM_SKM || {};
    const A = S.A || (S.A = { pos: D.pos, vel: new V3(), face: D.face, ground: true, coyote: 0, jbuf: 0, land: 0 });
    A.pos = D.pos; A.r = Math.max(0.2, st.radius); A.h = 0.62 * g; A.run = st.run * (K.wSpeed || 1); A.walk = st.walk;
    A.jumpV = Math.sqrt(2 * 24 * Math.max(0.8, st.jumpUp * 1.12)) * (K.wJump || 1); A.farK = Math.max(1, st.jumpFar / 1.5) * (K.wJump || 1);
    return A;
  }
  function burst(p) { try { STORY.fx().burst(p.x, p.y + 0.4, p.z, 0xffe9a8, 14, 0.7); } catch (e) {} try { puff(p, 4, 0.4); } catch (e) {} }
  // aparece a tu lado (al activar, o si quedó muy lejos / cayó / se trabó)
  function near(fx) {
    const D = dog(); if (!D) return;
    const f = pl.face, rx = Math.cos(f), rz = -Math.sin(f);
    D.pos.set(pl.pos.x - rx * S.side * CFG.lado - Math.sin(f) * 0.8, pl.pos.y + 0.05, pl.pos.z - rz * S.side * CFG.lado - Math.cos(f) * 0.8);
    D.g.position.copy(D.pos); D.face = f;
    if (S.A) { S.A.vel.set(0, 0, 0); S.A.face = f; S.A.ground = false; S.A.arc = null; S.A.wall = null; }
    S.stuck = 0; S.fallT = 0; S.tries = 0; if (fx !== false) burst(D.pos);
  }

  function step(dt) {
    const D = dog(), on = active() && D;
    if (!on) {
      if (S.wasOn && D && !(self.HMX && HMX.HMC && HMX.HMC.on)) D.hmCtrl = null;   // vuelve a su vida normal de mascota
      S.wasOn = false; return;
    }
    if (!S.wasOn) { S.wasOn = true; try { if (HM_LAB.labWolf) HM_LAB.labWolf(); } catch (e) {} D.tamed = true; near(); }
    D.g.visible = true; D.inWorld = true; D.tamed = true; D.sleep = false; if (D.line) D.line.visible = false;   // la línea punteada de su camino (de la vida de mascota) no se usa aquí
    D.path = null; D.wantPath = false;   // 16 dic 2026 · arreglo: esto quedaba dentro del comentario de arriba y no se ejecutaba
    const C = D.hmCtrl || (D.hmCtrl = { tx: null, tz: null, want: 0 });
    if (D.jump || D.leap) return;                               // un salto que lleva el juego (trampolín): no tocar
    S.statT -= dt; const A = S.statT <= 0 || !S.A ? (S.statT = 1, actor(D)) : S.A;
    const now = performance.now() / 1000;
    // ---- a dónde ir ----
    const f = pl.face, fx = Math.sin(f), fz = Math.cos(f), rx = Math.cos(f), rz = -Math.sin(f);   // (rx, rz) = izquierda del chico
    const phs = Math.hypot(pl.vel.x, pl.vel.z), dyP = pl.pos.y - A.pos.y;
    const toPx = pl.pos.x - A.pos.x, toPz = pl.pos.z - A.pos.z, dp = Math.hypot(toPx, toPz);
    // el lado: el que ya tiene (cambia solo si queda claramente del otro lado)
    const sideNow = -(toPx * rx + toPz * rz) >= 0 ? -1 : 1;   // (rx, rz) apunta a la izquierda del chico; side +1 = derecha
    if (dp > 1 && sideNow !== S.side && Math.abs(toPx * rx + toPz * rz) > 1.2) S.side = sideNow;   // 16 dic 2026 · arreglo: también estaba dentro del comentario (el lobo nunca cambiaba de lado)
    S.leadT -= dt; if (S.leadT <= 0) { S.leadT = 3 + Math.random() * 4; S.lead = phs > 3 && Math.random() < 0.45 ? 1 : 0; }
    const ahead = phs > 0.8 ? lerp(-CFG.atras, 1.3, S.lead) + 0.12 * phs : -1.0;
    let tx = pl.pos.x - rx * S.side * CFG.lado + fx * ahead, tz = pl.pos.z - rz * S.side * CFG.lado + fz * ahead;
    const high = dyP > 2.4;                                     // quedaste muy arriba: espera abajo
    if (high) { tx = pl.pos.x - rx * S.side * 1.2; tz = pl.pos.z - rz * S.side * 1.2; }
    // quieto un rato: a olfatear cerca y volver
    S.idle = phs < 0.2 && pl.ground ? S.idle + dt : 0;
    if (S.idle > 6) { S.sniffCd -= dt; if (!S.sniff && S.sniffCd <= 0) { const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 3; S.sniff = { x: pl.pos.x + Math.sin(a) * r, z: pl.pos.z + Math.cos(a) * r, t: 0 }; S.sniffCd = 7 + Math.random() * 6; } }
    else { S.sniff = null; S.sniffCd = Math.min(S.sniffCd, 3); }
    if (S.sniff) { S.sniff.t += dt; tx = S.sniff.x; tz = S.sniff.z; if (S.sniff.t > 6) S.sniff = null; }
    // 54 · órdenes de la dupla: S.goal = ir a un punto (buscar y cavar, ponerse bajo tus pies), S.dashT = correr a fondo a tu lado
    if (S.dashT > 0) { S.dashT -= dt; if (!S.goal) { tx = pl.pos.x - rx * S.side * 1.1 + fx * (phs > 3 ? 3.5 : 0.6); tz = pl.pos.z - rz * S.side * 1.1 + fz * (phs > 3 ? 3.5 : 0.6); } }
    if (S.goal) { tx = S.goal.x; tz = S.goal.z; S.sniff = null; S.idle = 0; }
    const dx = tx - A.pos.x, dz = tz - A.pos.z, d = Math.hypot(dx, dz);
    // ---- cuánto correr ----
    let m = 0, sp = 0, wx = 0, wz = 0;
    const stop = d < (S.goal ? 0.5 : S.hs > 0.5 ? 0.35 : 0.7);
    if (!stop) {
      wx = dx / d; wz = dz / d;
      const want = S.goal || S.dashT > 0 ? A.run * 1.25 : S.sniff ? A.walk * 1.1 : phs + d * 1.3;         // alcanza al chico y después iguala su paso
      sp = cl(want, A.walk * 0.6, A.run * (S.dashT > 0 || S.goal ? 1.45 : 1.12)); m = cl(sp / Math.max(0.1, A.run), 0.15, 1);
    }
    // ---- saltar ----
    S.jcd -= dt; const inp = { x: 0, y: 0, jump: false, jumpHeld: false, slide: false, hit: false, attack: false };
    const plJumped = !pl.ground && S.plJump === false && pl.vel.y > 3; S.plJump = !pl.ground;
    const moving = m > 0.15 && A.ground;
    S.stuck = moving && S.hs < 0.35 * sp ? S.stuck + dt : Math.max(0, S.stuck - dt * 2);
    let jump = false;
    if (A.ground && S.jcd <= 0) {
      if (!high && dyP > 0.4 && dp < 4.5) jump = true;                       // te subiste a algo: va detrás
      else if (S.stuck > 0.45) jump = true;                                  // algo lo frena: lo salta
      else if (plJumped && dp < 3.5 && phs > 2 && Math.random() < 0.5) jump = true;   // saltas corriendo: a veces salta contigo
      else if (high && dp < 2 && Math.random() < dt * 0.25 && S.tries < 3) { jump = true; S.tries++; }   // intenta alcanzarte (pocas veces)
    }
    if (S.forceJump) { S.forceJump = false; if (A.ground) jump = true; }   // 54 · salto en dupla: salta contigo
    if (jump) { inp.jump = true; inp.jumpHeld = true; S.jcd = 0.75; S.stuck = 0; try { petVoice(D, D.growth > 0.9 ? 'huff' : 'yip', 0.3); } catch (e) {} }
    if (!high) S.tries = 0;
    // ---- mover el cuerpo con el control del lobo ----
    let S0 = null; try { S0 = STORY.wc(); } catch (e) {} if (!S0) return;
    const wasG = A.ground;
    const hs = S0.WC.step(A, wx, wz, m, sp, inp, dt, now, { lively: true, snd: S0.snd });
    S.hs = hs || 0;
    D.face = A.face; D.speed = S.hs; C.tx = null; C.tz = null; C.want = S.hs; D.vy = 0;
    D.hmAir = !A.ground; D.hmJu = A.wall ? 0.12 : A.arc ? cl(A.arc.t / A.arc.dur, 0, 1) : A.vel.y > 1.5 ? 0.16 : A.vel.y > -1.5 ? 0.5 : 0.86;
    D.hmPitch = lerp(D.hmPitch || 0, A.ground || A.wall ? 0 : cl(-A.vel.y * 0.055, -0.45, 0.5), 1 - Math.exp(-dt * 12));
    D.hmWallW = lerp(D.hmWallW || 0, A.wall ? 1 : 0, 1 - Math.exp(-dt * 16));
    D.hmFlip = A.flipT > 0 ? -Math.PI * 2 * smooth(1 - A.flipT / 0.42) : 0;
    if (A.ground && !wasG) D.landT = 0.2;
    A.land = Math.max(0, (A.land || 0) - dt * 3.2);
    // quieto y cerca: mira al chico (y si estás arriba, mira hacia arriba)
    if (stop && !S.sniff) { let a = Math.atan2(toPx, toPz) - A.face; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 0.5) A.face += cl(a, -2.5 * dt, 2.5 * dt); D.face = A.face;
      D.headY = lerp(D.headY || 0, 0, 0.1); if (high) D.headX = lerp(D.headX || 0, -0.6, 1 - Math.exp(-dt * 3)); }
    // ---- rescate: muy lejos, cayó o trabado mucho rato → aparece a tu lado ----
    S.fallT = A.pos.y < pl.pos.y - 6 && !high ? S.fallT + dt : 0;
    if (Math.hypot(pl.pos.x - A.pos.x, pl.pos.z - A.pos.z) > CFG.lejos || S.fallT > 1.5 || (S.stuck > 2.5 && !high)) near();
  }
  try { const up0 = update; update = function (dt) { const r = up0(dt); try { step(dt); } catch (e) { if (!S.err) { S.err = 1; console.error('Lobo compañía', e); } } return r; }; } catch (e) { console.error('Lobo compañía', e); }
  self.HM_LOBOC = { S, near, CFG };
})();
} catch (e) { console.error('Lobo compañía', e); }
