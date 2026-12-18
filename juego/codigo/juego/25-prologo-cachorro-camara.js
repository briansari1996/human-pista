  /* ----- prólogo: el cachorro ----- */
  function prologueStep(dt, now) {
    const inp = readInput();
    if (S.phase === 'intro') return;
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    let wx = fx * inp.y + rx * inp.x, wz = fz * inp.y + rz * inp.x, m = Math.min(1, Math.hypot(inp.x, inp.y));
    if (S.phase === 'pupTemple') {                                      // el llamado del niño: lo atrae por el camino hacia el templo (suave: los obstáculos los pasas tú)
      S.callT = (S.callT || 0) + dt; const nk = LL.st.done.indexOf(false), cl = nk >= 0 ? LL.C[nk] : null;   // v9d: primero los claros
      const se = W.TEMPLE.seat, zt = pup.pos.z - 3.5, way = !cl && pup.pos.z > se.z + 6 && Math.abs(pup.pos.x - W.PATHX(pup.pos.z)) < 9;
      const tx = cl ? cl.x : way ? W.PATHX(zt) : se.x, tz = cl ? cl.z : way ? zt : se.z, sx = tx - pup.pos.x, sz = tz - pup.pos.z, d = Math.hypot(sx, sz) || 1, ds = pup.pos.distanceTo(se);
      const k = clamp(S.callT / 3, 0, 1) * (ds < 10 ? lerp(0.8, 0.35, ds / 10) : 0.3) * (0.6 + 0.4 * Math.max(0, Math.sin(now * 1.6))) * (m > 0.2 ? 0.4 : 1);
      wx = wx * (1 - k * 0.5) + sx / d * k; wz = wz * (1 - k * 0.5) + sz / d * k; m = Math.max(m, k * 0.6);
      if (!S.pathSaid && pup.pos.z < -6.5) { S.pathSaid = true; say('El camino al templo está roto: troncos, zarzas, el arroyo, la cresta de rocas. Salta.', 4.6); }
    }
    if (CALL.hyp > 0) {                                                  // hipnotizado: la luz lo arrastra
      const d = Math.hypot(pup.pos.x, pup.pos.z) || 1; wx = wx * (1 - CALL.hyp * 0.7) - pup.pos.x / d * CALL.hyp; wz = wz * (1 - CALL.hyp * 0.7) - pup.pos.z / d * CALL.hyp; m = Math.max(m, CALL.hyp * 0.5);
    }
    let inpW = inp;
    document.body.classList.toggle('hm-sombra', S.phase === 'pup');   // v9d: mientras es sombra no hay botón de saltar
    if (S.phase === 'pup') {                                             // v9d: la sombra solo deja caminar, torpe, como un zombi
      m = Math.min(m, 0.55); inpW = Object.assign({}, inp, { jump: false, jumpHeld: false, dash: false, slide: false, run: false, walk: false });
      if (m > 0.12 && !(CALL.hyp > 0.3)) { const sw = Math.sin(now * 1.35) * 0.22 + Math.sin(now * 3.1) * 0.08, c = Math.cos(sw), s2 = Math.sin(sw); const ax = wx * c - wz * s2; wz = wx * s2 + wz * c; wx = ax; }
      if (inp.jump && !S.jSaid) { S.jSaid = 1; say('La sombra le pesa en las patas. Todavía no puede saltar: solo caminar hacia la luz.', 4.2); }
    }
    const wl = Math.hypot(wx, wz) || 1; if (m < 0.12) { wx = 0; wz = 0; } else { wx /= wl; wz /= wl; }
    const lively0 = LL.lively(), walkS = lively0 ? 2.3 : 1.35, runS = pup.run * (lively0 ? 1.18 : 1);
    let wary = 0; for (const q of SOMBRAS) if (q.type === 'wolf' && q.st !== 'calm') wary = Math.max(wary, smooth((8 - Math.hypot(q.pos.x - pup.pos.x, q.pos.z - pup.pos.z)) / 4));
    const wet = pup.ground && pup.pos.y < 0.12 && W.inWater(pup.pos.x, pup.pos.z);
    const sp = (m < 0.55 ? lerp(0, walkS, m / 0.55) : lerp(walkS, runS, (m - 0.55) / 0.45)) * (CALL.hyp > 0.5 ? 0.7 : 1) * (S.phase === 'pup' ? 1 - wary * 0.45 : 1) * (wet ? 0.5 : 1);
    if (wet && Math.hypot(pup.vel.x, pup.vel.z) > 0.8 && (S.splT = (S.splT || 0) - dt) <= 0) { S.splT = 0.3; burst(pup.pos.x, 0.14, pup.pos.z, 0xcfe4ff, 4, 0.35); PUPSND.splash(0.6); }
    WC.step(pup, wx, wz, m, sp, inpW, dt, now, { lively: lively0, snd: PUPSND, can: LL.can() });
    if (pup.bump) { PJ.bump = 1; pup.bump = 0; if (lively0) SND.whimper(); }
    pup.lungeCd -= dt;
    if (S.phase === 'pup') {
      if (!S.hypSaid && CALL.hyp > 0.2) { S.hypSaid = true; SND.whimper(); say('El cachorro ya no decide: la luz lo llama y él va, como en un sueño.', 4); }
      if (Math.hypot(pup.pos.x, pup.pos.z) < 1.4) { if (!S.cine) cleanse(); else if (!S.grSaid) { S.grSaid = 1; say('La Grieta late, pero no se abre para él. Todavía le falta dominar lo que la luz le enseña: vuelve al rastro.', 5.5); } }
    }
    if (S.phase === 'pupTemple') {
      const ready = LL.all(), near = ready && pup.pos.distanceTo(W.TEMPLE.seat) < 1.9;   // v9d: primero aprende en los claros
      setAct(near ? 'Tocar' : null, near ? touchMoment : null);
      if (ready && pup.pos.distanceTo(W.TEMPLE.seat) < 1.15 && !S.cine) touchMoment();
      if (!ready && pup.pos.distanceTo(W.TEMPLE.seat) < 3 && !S.tmSaid) { S.tmSaid = 1; say('El niño no lo oye todavía. Primero tiene que aprender lo que la luz le enseña.', 4.6); }          // al llegar y tocarlo
      if (!S.cryT || (S.cryT -= dt) <= 0) { S.cryT = 3.2; const se = W.TEMPLE.seat, d = pup.pos.distanceTo(se); if (d < 90) bell(330, 0.012 + 0.03 * Math.max(0, 1 - d / 90), 0); rng(se.x, se.y + 0.3, se.z, 0.3, 7, 2.4, 0x9b6cff, 0.5); }
    }
  }
  function openShot0() {
    const T = TRAIL[1], back = Math.atan2(pup.pos.x - T.x, pup.pos.z - T.z), yaw = back + 1.35, P0 = 0.17;   // de perfil (un poco adelantada)
    const endOff = new V3(Math.sin(yaw) * Math.cos(P0), Math.sin(P0), Math.cos(yaw) * Math.cos(P0)).multiplyScalar(3.4);
    const look0 = new V3(pup.pos.x * 0.7, 2, pup.pos.z * 0.7), start = new V3(pup.pos.x - 14, 15, pup.pos.z + 6);
    camera.position.copy(start); cam.cur.copy(look0); camera.lookAt(look0);
    S.cine = { t: 0, dur: 5, kind: 'open', fn: (C) => {
      const u = smooth(C.t / C.dur), tgt = new V3(pup.pos.x, pup.pos.y + 0.5, pup.pos.z);
      C.cam = { pos: start.clone().lerp(tgt.clone().add(endOff), u), look: look0.clone().lerp(tgt, smooth(C.t / C.dur * 1.3)) };
      if (C.t >= C.dur) { cam.yaw = yaw; cam.pitch = P0; S.camInit = false; S.camD = 3.4; camIn.last = performance.now() / 1000 + 1.5; }   // se queda de perfil hasta que el cachorro empieza a andar
    } };
  }
  function openShot() {                                                 // desde muy arriba: la cámara baja en espiral hasta el cachorro
    const T = TRAIL[1], back = Math.atan2(pup.pos.x - T.x, pup.pos.z - T.z), yaw = back + 1.35, P0 = 0.2, D0 = 4.7;
    const a0 = yaw - 2.6, H0 = 46, R0 = 10, rEnd = D0 * Math.cos(P0), hEnd = D0 * Math.sin(P0) + 0.5;
    const at = (u, e) => { const a = a0 + (yaw - a0) * u, r = R0 + (rEnd - R0) * u, h = H0 + (hEnd - H0) * e; return new V3(pup.pos.x + Math.sin(a) * r, pup.pos.y + h, pup.pos.z + Math.cos(a) * r); };
    camera.position.copy(at(0, 0)); cam.cur.set(pup.pos.x, pup.pos.y, pup.pos.z); camera.lookAt(cam.cur);
    S.cine = { t: 0, dur: 5.6, kind: 'open', fn: (C) => {
      const x = Math.min(1, C.t / C.dur), u = smooth(x), e = 1 - Math.pow(1 - x, 2.4), tgt = new V3(pup.pos.x, pup.pos.y + 0.5 * x, pup.pos.z);
      C.cam = { pos: at(u, e), look: tgt };
      if (C.t >= C.dur) { cam.yaw = yaw; cam.pitch = P0; S.camInit = false; S.camD = D0; camIn.last = performance.now() / 1000 + 1.5; }
    } };
  }
  function airShot() {                                                  // al saltar el prólogo: la cámara baja desde el cielo, en espiral, hasta el niño en el templo
    const P0 = 0.3, yaw = Math.PI, D0 = 6.2, a0 = yaw + 2.4, H0 = 52, R0 = 14, rEnd = D0 * Math.cos(P0), hEnd = D0 * Math.sin(P0) + 1.4;
    const at = (u, e) => { const a = a0 + (yaw - a0) * u, r = R0 + (rEnd - R0) * u, h = H0 + (hEnd - H0) * e; return new V3(pl.pos.x + Math.sin(a) * r, pl.pos.y + h, pl.pos.z + Math.cos(a) * r); };
    camera.position.copy(at(0, 0)); cam.cur.set(pl.pos.x, pl.pos.y, pl.pos.z); camera.lookAt(cam.cur);
    S.cine = { t: 0, dur: 5.2, kind: 'air', fn: (C) => {
      const x = Math.min(1, C.t / C.dur), u = smooth(x), e = 1 - Math.pow(1 - x, 2.4); C.cam = { pos: at(u, e), look: new V3(pl.pos.x, pl.pos.y + 1.4 * x, pl.pos.z) };
      if (C.t >= C.dur) { cam.yaw = yaw; cam.pitch = P0; cam.cur.set(pl.pos.x, pl.pos.y + 1.4, pl.pos.z); camIn.last = performance.now() / 1000; }
    } };
  }
  function cleanse() {
    S.cine = { t: 0, dur: 4.5, kind: 'cleanse', fn: (C) => {
      const u = C.t / C.dur;
      pup.pos.y = Math.sin(Math.min(1, u * 1.3) * Math.PI) * 0.9; pup.vel.set(0, 0, 0);
      CUw.uLight.value = Math.max(C.l0 === undefined ? (C.l0 = CUw.uLight.value) : C.l0, smooth((u - 0.25) / 0.4));
      if (!C.f && u > 0.3) { C.f = 1; S.flash = 1; chord(392, 0.09); whoosh(0.4, 600); burst(pup.pos.x, pup.pos.y + 0.3, pup.pos.z, 0xffe2a0, 30, 1.4); rng(0, 0, 0, 0.3, 3, 1.6, 0xffd27a, 0.8); growZone(0, 0, 0, 2.6, 2, 0.35); SND.yip(); }
      C.cam = { pos: new V3(pup.pos.x + Math.cos(u * 1.6 + 0.4) * 4.2, pup.pos.y + 1.6 + u * 0.8, pup.pos.z + Math.sin(u * 1.6 + 0.4) * 4.2), look: pup.pos.clone().add(new V3(0, 0.4, 0)) };
      if (u >= 1) {
        S.phase = 'pupTemple'; pup.ground = false; pup.vel.set(0, 0, 0); CALL.hyp = 0;
        pup.lv = 2; pup.jumpV = 7.4; pup.run = 6.4; flash('El cachorro · Nv 2', '#ffd27a');
        say('La última luz del mundo es apenas un desgarro en el aire. La sombra no se le acerca; solo el cachorro, porque fue llamado.', 5.5);
        say('La luz lo limpia y despierta algo en él: ahora salta más alto y corre más rápido.', 4.2);
        say('Entonces lo oye: un llamado, lejos, en el templo. Un niño que medita inmóvil, cubierto de sombra.', 4.4);
        say('Así como lo llamó la luz, ahora lo llama él.', 3.4);
        setObj('Sigue el llamado hasta el templo'); S.callT = 0; if (LL.obj) LL.obj();
      }
    } };
  }
  function touchMoment() {
    setAct(null);
    const start = pup.pos.clone(), seat = W.TEMPLE.seat, dst = new V3(seat.x + 0.1, seat.y, seat.z + 0.75);
    S.cine = { t: 0, dur: 5.4, kind: "touch", fn: (C, dt) => {
      const u = C.t / C.dur, w = smooth(u / 0.25);
      pup.pos.lerpVectors(start, dst, w); pup.face = Math.PI; pup.ph += 0.15 * (1 - w); pup.vel.set(0, 0, 0);
      if (!C.f && u > 0.3) {
        C.f = 1; S.flash = 1.2; S.shake = 0.35; chord(294, 0.1); chord(440, 0.06); whoosh(0.5, 400); thump(0.5);
        burst(dst.x, dst.y + 0.5, dst.z, 0xffe2a0, 24, 1.5); burst(dst.x, dst.y + 0.5, dst.z, 0x9b6cff, 24, 1.5);
        rng(dst.x, dst.y, dst.z, 0.3, 6, 1.4, 0xffd27a, 0.8); rng(dst.x, dst.y, dst.z, 0.3, 5, 1.8, 0x9b6cff, 0.8);
      }
      if (u > 0.3) { const k = smooth((u - 0.3) / 0.15); CUk.uLight.value = lerp(0, 0.5, k); CUw.uLight.value = lerp(1, 0.5, k); }
      if (u > 0.62 && !C.g) { C.g = 1; growZone(0, 0, 0, 3, 2.5, 0.35); }
      if (u > 0.7 && !C.h) { C.h = 1; pup.vel.set(0, 0, 2.5); }                // el cachorro se asusta y retrocede
      if (u > 0.7) { pup.pos.z += 1.2 * dt; pup.face = Math.PI; }
      const look = seat.clone().add(new V3(0, 0.7, 0.4));
      C.cam = { pos: new V3(look.x + 2.8 - u * 1.2, look.y + 0.9 + u * 0.6, look.z + 3.4 + u * 0.8), look };
      if (u >= 1) enterPlay(false);
    } };
  }
  function enterPlay(skipped) {
    const seat = W.TEMPLE.seat, D = wolf();
    S.phase = 'kid'; S.cine = null;
    const wp = PUPG && !skipped ? PUPG.position.clone() : new V3(seat.x + 1.6, seat.y, seat.z + 1.4), wf = PUPG ? PUPG.rotation.y : Math.PI;
    proHide(false);
    pl.pos.set(seat.x, seat.y + 0.02, seat.z); pl.vel.set(0, 0, 0); pl.face = 0; pl.ground = true; setState('idle');
    cam.yaw = Math.PI; cam.pitch = 0.3; cam.cur.set(pl.pos.x, pl.pos.y + 1.5, pl.pos.z);
    if (D) {                                                              // el lobo NO te sigue todavía: desconfía
      D.tamed = false; D.trust = 0.12; BT.t = 0.12; BT.stage = 0; BT.pets = 0; BT.tameNow = false; BT.said = {}; BOND.v = 1; BOND.said = {}; D.mode = 'idle'; D.modeT = 2; D.path = null; D.act = null; D.hold = null; D.stay = null; D.inWorld = true; D.g.visible = true;
      D.pos.copy(wp); D.face = wf; D.mood.fear = 0.3;
      try { savePets(); } catch (e) {}
    }
    patchChars(); hideDummy(false);
    try { localStorage.setItem(DONE_KEY, '1'); } catch (e) {}
    el('stLuzM').hidden = false; el('stEco').hidden = false; el('stPup').hidden = true;
    if (!skipped) { say('Al tocarlo, el cachorro le dio la mitad de su luz. El niño despierta: luz y sombra, mitad y mitad.', 4.6); say('Ahora un hilo los une: si se alejan demasiado, se puede romper.', 4.2); }
    say('Para explorar juntos, primero tiene que confiar en ti. No corras cerca de él: acércate despacio y espera.', 5);
    say('Al pie del templo hay un palo. Tómalo: fuera de la luz, las sombras atacan.', 4.4);
    say('Al pie del templo hay un palo. Tómalo: fuera de la luz, las sombras atacan.', 4.6);
    setObj('Gánate la confianza del lobo');
    S.tamedSaid = false;
    FU.restore();
    if (skipped) airShot();
  }
  // cada Semilla es una bendición de la luz del todo: el niño aprende algo nuevo
  const BLESS = [
    { k: ['parkour', 'luz'], t: 'La luz del todo te bendice: ahora sabes pasar obstáculos, trepar cornisas y correr por las paredes.', t2: isTouch ? 'Y tu luz despierta: el botón Luz aleja a las sombras.' : 'Y tu luz despierta: V lanza un pulso que aleja a las sombras.' },
    { k: ['acro'], t: 'Segunda bendición: tu cuerpo se vuelve ligero. Volteretas, trucos en el aire, deslizarte y esquivar.', t2: 'Prueba saltar dos veces, o esquivar mientras corres.' },
    { k: ['combat'], t: 'Tercera bendición: aprendes a pelear con la energía del todo. Golpes, patadas y la Arena del todo.', t2: 'Ahora tus golpes purifican a las sombras.' },
  ];
  function seedFx(i) {
    const R = ROUTE[i]; if (!R) return;
    S.flash = 0.9; chord(523, 0.08); burst(R.p[0], R.p[1], R.p[2], 0xfff3c4, 40, 1.6); rng(R.p[0], R.p[1] - 0.6, R.p[2], 0.3, 6, 1.2, 0xffd27a, 0.9);
    S.luz = 100; FU.seed(i);                                             // cada Semilla es un orbe de luz (ya no libera la zona sola)
    const B = i === 0 ? BLESS[0] : null; if (B) { B.k.forEach(k => { LEARN[k] = true; }); say(B.t, 5); say(B.t2, 3.8); flash('Bendición de la luz', '#ffd27a'); }
    else say('Otra Semilla: un orbe de luz más. Llévalos de a 3 al foco de luz.', 3.6);
  }
  function allSeeds() {
    say('Ya tienes las tres Semillas. La luz que falta está más lejos: búscala en lo alto y en los Ecos.', 4.4); FU.obj();
  }
  function finale() {
    S.phase = 'end'; chord(392, 0.1); chord(587, 0.07); setObj('');
    growZone(0, 0, 0, 130, 8, 0.5);
    const sx = pl.pos.x, sz = pl.pos.z;
    S.cine = { t: 0, dur: 9, kind: 'end', fn: (C) => {
      const u = C.t / C.dur;
      S.dawn = smooth(u / 0.85);
      if (!C.f) { C.f = 1; S.flash = 1.3; whoosh(0.6, 300); burst(pl.pos.x, pl.pos.y + 0.6, pl.pos.z, 0xfff3c4, 50, 2); }
      if (!C.g && u > 0.35) { C.g = 1; chord(784, 0.06); }
      CUk.uLight.value = CUw.uLight.value = lerp(0.5, 0.62, smooth(u));
      C.cam = { pos: new V3(sx + Math.cos(u * 1.4 + 2) * (6 + u * 16), 2 + u * 14, sz + Math.sin(u * 1.4 + 2) * (6 + u * 16)), look: new V3(sx, 1 + u * 2, sz) };
      if (u >= 1 && !C.e) {
        C.e = 1; const m = Math.floor(S.time / 60), s = Math.floor(S.time % 60);
        el('stStats').innerHTML = '<span class="stchip">Tiempo <b>' + m + ':' + String(s).padStart(2, '0') + '</b></span><span class="stchip e">Ecos <b>' + S.echoes + '/' + W.ECHOES.length + '</b></span><span class="stchip">Desmayos <b>' + S.faints + '</b></span>';
        el('stEnd').hidden = false; addXP(300);
      }
    } };
  }

  /* ----- botones: pulso de luz e interactuar ----- */
  let act = null, luzEdge = false, actEdge = false;
  function setAct(label, fn) {
    act = fn || null; const b = el('bAct'), p = el('stPrompt');
    if (label) { if (b.textContent !== label) b.textContent = label; b.hidden = false; el('stPromptT').textContent = label; p.hidden = false; }
    else { b.hidden = true; p.hidden = true; }
  }
  touchBtn(el('bLuz'), () => { audioInit(); luzEdge = true; });
  touchBtn(el('bAct'), () => { audioInit(); actEdge = true; });
  addEventListener('keydown', e => {
    const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || e.repeat) return;
    if (e.code === 'KeyV') luzEdge = true;
    if (e.code === 'Enter' && tg !== 'BUTTON') actEdge = true;
  });
  function pulse() {
    const LK = self.HM_SKM || {}, LC = LK.luzCost || 12, LR = LK.luzR || 6;
    if (S.luz < LC) { flash('Te falta luz · medita o vuelve a la luz', '#c9b4ff'); return; }
    S.luz -= LC; rng(pl.pos.x, pl.pos.y, pl.pos.z, 0.4, LR, 0.55, 0xffd27a, 0.9); burst(pl.pos.x, pl.pos.y + 0.9, pl.pos.z, 0xfff3c4, 14, 1.1);
    whoosh(0.3, 700); bell(660, 0.05); S.shake = Math.max(S.shake, 0.12);
    for (const Sb of SOMBRAS) { if (Sb.st === 'freeing' || Sb.st === 'calm') continue; const d = Sb.pos.distanceTo(pl.pos); if (d < LR && Sb.cs !== 'broken') { Sb.stun = 2.6; Sb.kv.set(Sb.pos.x - pl.pos.x, 0, Sb.pos.z - pl.pos.z).setLength(6 * (1 - d / (LR + 1)) + 2); } }
    CB.pulseHit(LR);
  }
  function hurt(Sb, dmg) {
    S.luz -= dmg || 22; S.inv = 1.3; S.hurt = 1; S.shake = 0.3; thump(0.4);
    const dx = pl.pos.x - Sb.pos.x, dz = pl.pos.z - Sb.pos.z, l = Math.hypot(dx, dz) || 1;
    pl.vel.set(dx / l * 6, 4.5, dz / l * 6); pl.ground = false; try { setState('air'); } catch (e) {}
    Sb.stun = 1.2; Sb.kv.set(-dx / l * 2, 0, -dz / l * 2);
  }
  function hitSombra(Sb, from, power) {                                  // la mordida del lobo: pasa por el combate (retroceso, quiebre y remate)
    if (!Sb || Sb.st === 'calm') return;
    const dx = Sb.pos.x - from.x, dz = Sb.pos.z - from.z, d = Math.hypot(dx, dz) || 1, r = CB.damage(Sb, 2 * (power || 1) * ((self.HM_SKM || {}).biteK || 1), dx / d, dz / d, 5, 'wolf');
    if (r && r !== 'fin' && self.HM_SKX) self.HM_SKX('bite', 1);
  }
  function freeSombra(Sb) {
    if (Sb.st === 'calm') return;
    Sb.st = 'calm'; FU.freed(SOMBRAS.indexOf(Sb)); Sb.R = Math.max(4, Sb.R * 0.7); const lm = lightMat(Sb.lightC);
    Sb.g.traverse(o => { if (o.isMesh && o.material === Sb.mt) o.material = lm; });
    Sb.eyeM.color.setHex(0x5a3a1a); Sb.smoke.visible = false; Sb.g.traverse(o => { if (o.userData.glow) o.visible = false; }); if (Sb.marks) Sb.marks.visible = true;
    burst(Sb.pos.x, Sb.pos.y + 1, Sb.pos.z, Sb.type === 'person' ? 0xfff3c4 : 0xffc24a, 18, 1); bell(587 + rnd() * 200, 0.035);
    if (!S.freedSaid && S.phase !== 'end') { S.freedSaid = true; say('Por un instante recuerdan quiénes eran. Y se quedan, en paz.', 3.8); }
  }
  function updateSombras(dt, now) {
    const kidLit = W.litAt(pl.pos.x, pl.pos.z), active = S.phase === 'kid' || S.phase === 'final', lit0 = isPro();
    const K = AN.atk, newHit = K && K.hit && S.lastAtk !== K;
    if (newHit) S.lastAtk = K;
    if (newHit && active) CB.kidSwing(K);
    CB.frame(dt, now, active);
    for (let i = SOMBRAS.length - 1; i >= 0; i--) {
      const Sb = SOMBRAS[i]; Sb.t += dt; const AK = (self.HM_ANIM && self.HM_ANIM[Sb.type]) || null;
      if (!lit0 && W.litAt(Sb.pos.x, Sb.pos.z) > 0.55) freeSombra(Sb);
      if (Sb.stun > 0) { Sb.stun -= dt; Sb.pos.addScaledVector(Sb.kv, dt); Sb.kv.multiplyScalar(Math.exp(-dt * 4)); }
      const kd = Math.hypot(pl.pos.x - Sb.pos.x, pl.pos.z - Sb.pos.z);
      const cbr = CB.step(Sb, dt, now, kd, active, AK, kidLit);            // combate: prepararse, lanzarse, recuperarse, quebrada
      let tx = null, tz = null, sp = 0;
      if (Sb.st === 'calm') {
        if (!Sb.tgt || Sb.t > 7) { Sb.t = 0; const a = rnd() * 6.283, r = rnd() * Sb.R; Sb.tgt = new V3(Sb.home.x + Math.cos(a) * r, 0, Sb.home.z + Math.sin(a) * r); }
        tx = Sb.tgt.x; tz = Sb.tgt.z; sp = 0.9; if (rnd() < dt * 2) spk(Sb.pos.x, Sb.pos.y + 1.1, Sb.pos.z, 0xffc24a, 0, 0.6, 0, 1, 0.08);
      } else if (Sb.stun <= 0 && !cbr) {
        const chase = active && !S.reading && !(AK && AK.tame) && kd < (Sb.type === 'deer' ? 6.5 : 8) * (AK ? AK.chase : 1) * (Sb.chK || 1) * (self.HM_NOCHEK || 1) && kidLit < 0.5 && Math.abs(pl.pos.y - Sb.pos.y) < 2.5;
        Sb.st = chase ? 'chase' : 'wander';
        if (chase) { if (AK && AK.flee) { tx = Sb.pos.x * 2 - pl.pos.x; tz = Sb.pos.z * 2 - pl.pos.z; } else { tx = pl.pos.x; tz = pl.pos.z; } sp = (Sb.type === 'deer' ? 3.6 : Sb.type === 'wolf' ? 3.4 : 2.5) * (AK ? AK.sp : 1) * (Sb.spK || 1); if (kd < 1.3 && !(AK && AK.flee)) sp = 0; }     // ya no se te encima: se planta y ataca
        else {
          if (!Sb.tgt || Sb.t > 6 || Math.hypot(Sb.tgt.x - Sb.pos.x, Sb.tgt.z - Sb.pos.z) < 0.5) { Sb.t = 0; const a = rnd() * 6.283, r = rnd() * Sb.R; Sb.tgt = new V3(Sb.home.x + Math.cos(a) * r, 0, Sb.home.z + Math.sin(a) * r); }
          tx = Sb.tgt.x; tz = Sb.tgt.z; sp = (Sb.type === 'deer' ? 1.1 : 0.7) * (AK ? AK.sp : 1);
        }
      }
      if (Sb.script && !active) { tx = Sb.script.x; tz = Sb.script.z; sp = 2.6; if (Math.hypot(tx - Sb.pos.x, tz - Sb.pos.z) < 1 || (Sb.script.t -= dt) < 0) Sb.script = null; }
      Sb.sp = lerp(Sb.sp, sp, Math.min(1, dt * 3));
      if (tx !== null && Sb.sp > 0.05) {
        const dx = tx - Sb.pos.x, dz = tz - Sb.pos.z, l = Math.hypot(dx, dz) || 1, nx = Sb.pos.x + dx / l * Sb.sp * dt, nz = Sb.pos.z + dz / l * Sb.sp * dt;
        if (Sb.st !== 'calm' && (W.litAt(nx, nz) > 0.3 || Math.hypot(nx, nz) < 10)) { Sb.tgt = null; Sb.t = 99; } else { Sb.pos.x = nx; Sb.pos.z = nz; }
        let a = Math.atan2(dx, dz) - Sb.face; a = Math.atan2(Math.sin(a), Math.cos(a)); Sb.face += a * Math.min(1, dt * 4);
      }
      collideXZ(Sb.pos, Sb.type === 'person' ? 0.35 : 0.6, Sb.pos.y, 1.6);
      { const gd = Math.hypot(Sb.pos.x, Sb.pos.z); if (gd < 12 && gd > 1e-3) { Sb.pos.x *= 12 / gd; Sb.pos.z *= 12 / gd; if (Sb.tgt && Math.hypot(Sb.tgt.x, Sb.tgt.z) < 12) Sb.tgt = null; } }
      const rr = Math.hypot(Sb.pos.x, Sb.pos.z); if (rr > 78) { Sb.pos.x *= 78 / rr; Sb.pos.z *= 78 / rr; }
      Sb.pos.y = groundAt(Sb.pos.x, Sb.pos.z, Sb.pos.y + 0.3, 0.3);
      poseSombra(Sb, dt, now); CB.pose(Sb, dt);
    }
    // el lobo se lanza a cortar a la sombra que se acerca al niño
    const D = wolf(); S.defCd -= dt;
    if (active && D && D.tamed && D.inWorld && S.defCd <= 0 && kidLit < 0.5 && D.pos.distanceTo(pl.pos) < 12) {
      const Sb = SOMBRAS.find(s => s.st === 'chase' && s.stun <= 0 && s.pos.distanceTo(pl.pos) < 3.2);
      if (Sb) {
        S.defCd = 7; Sb.stun = 1.8; Sb.kv.set(Sb.pos.x - pl.pos.x, 0, Sb.pos.z - pl.pos.z).setLength(3.5);
        rng(Sb.pos.x, Sb.pos.y, Sb.pos.z, 0.3, 2.4, 0.6, 0xffc46b, 0.7); burst(Sb.pos.x, Sb.pos.y + 1, Sb.pos.z, 0xffc46b, 8, 0.7);
        try { petVoice(D, 'bark', 1); emote(D, '!', 1); } catch (e) {}
      }
    }
  }

  /* ----- el cachorro del prólogo: mismo lobo del juego con andar natural, saltos con impulso, choques y descansos ----- */
  function poseProlog(dt, now) {
    if (!PUPG || !isPro()) return;
    const hs = Math.hypot(pup.vel.x, pup.vel.z), air = !pup.ground && !pup.wrun, lively = LL.lively(), hyp = CALL.hyp;
    let tr = pup.face - (PJ.prevFace === undefined ? pup.face : PJ.prevFace); tr = Math.atan2(Math.sin(tr), Math.cos(tr)); PJ.prevFace = pup.face;
    const turnRate = tr / Math.max(dt, 1e-3);
    PJ.ampK = lively ? 1.08 : 0.74;
    // ritmo del paso: depende de la velocidad (sin patinar) y también avanza al girar en el lugar
    const ph0 = PJ.ph;
    if (!air && !pup.pre) PJ.ph = (PJ.ph + dt * (0.75 + hs * 0.9) * (lively ? 1 : 0.9) + Math.min(0.6, Math.abs(turnRate) * 0.05) * dt * 4 * (hs < 0.4 ? 1 : 0)) % 1;
    if (!air && (hs > 0.25 || Math.abs(turnRate) > 1.5)) { const beats = hs < 1.3 ? [0, 0.25, 0.5, 0.75] : hs < 3.9 ? [0, 0.5] : [0, 0.1, 0.5, 0.6]; for (const b of beats) { const a = (b - ph0 + 1) % 1, c = (PJ.ph - ph0 + 1) % 1; if (a > 0 && a <= c) SND.pat(clamp(hs / 4, 0.3, 1), lively ? 1 : 0.55); } }
    PJ.brT = (PJ.brT || 0) - dt; if (hs > 3.5 && PJ.brT <= 0) { PJ.brT = lively ? 0.32 : 0.5; SND.breath(lively ? 1 : 0.55); }
    // quieto: respira, olfatea, se sienta y después se echa
    PJ.idleT = (!air && hs < 0.15 && !pup.charging && !pup.pre) ? (PJ.idleT || 0) + dt : 0;
    PJ.snT = (PJ.snT || 4) - dt; if (PJ.idleT > 1 && PJ.idleT < 5 && PJ.snT <= 0) { PJ.snT = 5 + Math.random() * 5; SND.sniff(); }
    const sit = (S.cine && S.cine.kind === 'touch' && S.cine.t > 3.2) || (PJ.idleT > 5 && PJ.idleT <= 12), lie = PJ.idleT > 12 && !S.cine;
    PJ.runT = hs > 3 ? Math.min(6, (PJ.runT || 0) + dt) : Math.max(0, (PJ.runT || 0) - dt * 0.6);
    if (PJ.body) { const br = 1 + Math.sin(now * (1.6 + PJ.runT * 0.5)) * (0.012 + PJ.runT * 0.004); PJ.body.scale.set(br, br, 1); }
    // la manada de sombra cerca: se agacha y la mira pasar
    let packD = 99, packA = 0;
    for (const q of SOMBRAS) if (q.type === 'wolf' && q.st !== 'calm') { const d = Math.hypot(q.pos.x - pup.pos.x, q.pos.z - pup.pos.z); if (d < packD) { packD = d; packA = Math.atan2(q.pos.x - pup.pos.x, q.pos.z - pup.pos.z) - pup.face; } }
    const wary = S.phase === 'pup' ? smooth((8 - packD) / 4) : 0; packA = Math.atan2(Math.sin(packA), Math.cos(packA));
    // choque: la cabeza se va atrás, el cuerpo se encoge, sacude la cabeza un momento
    PJ.bump = Math.max(0, (PJ.bump || 0) - dt * 1.6); const bump = PJ.bump, shake = bump > 0.1 && bump < 0.7 ? Math.sin(now * 32) * 0.35 * bump : 0;
    // inclinación de todo el cuerpo: nariz arriba al subir, abajo al caer; un poco al acelerar o frenar; atrás al chocar
    const acc = (hs - (PJ.prevHs || 0)) / Math.max(dt, 1e-3); PJ.prevHs = hs;
    let pitch = air ? clamp(-pup.vel.y * 0.085, -0.62, 0.62) : clamp(-acc * 0.012, -0.12, 0.1);
    if (pup.pre) pitch = 0.18;                                          // se agacha de adelante para tomar impulso
    if (pup.wall) pitch = -1.15;                                        // apoyado en el muro con las patas
    pitch += -bump * 0.35 + (pup.charging ? 0.14 * (pup.chg || 0) : 0);
    PUPG.position.copy(pup.pos); PUPG.rotation.y = pup.face;
    PUPG.rotation.x = spr(PJ, 'pitch', pitch, air ? 180 : 100, air ? 15 : 13, dt) - (pup.flipT > 0 ? Math.PI * 2 * smooth(1 - pup.flipT / 0.42) : 0);   // segundo salto: una voltereta
    PUPG.rotation.z = spr(PJ, 'roll', clamp(-turnRate * 0.03, -0.18, 0.18) * smooth(hs / 2) + (pup.wrun ? pup.wrun.sd * 0.6 : 0), 80, 12, dt);
    const crouch = (pup.pre ? 0.9 : 0) + (pup.charging ? 0.85 * (pup.chg || 0) : 0) + bump * 0.6 + wary * 0.45;
    gaitIK(PJ, { sc: PUPG.scale.x || 1, freq: (0.75 + hs * 0.9) * (lively ? 1 : 0.9), hs, air, vy: pup.wall ? 1 : pup.vel.y, land: pup.land, turn: clamp(turnRate * 0.22, -1, 1), sit, lie, crouch,
      headX: (lively ? -0.1 : 0.3 - hyp * 0.45) - bump * 0.55 + (air ? clamp(pup.vel.y * 0.05, -0.35, 0.35) : 0) - wary * 0.15,
      headY: shake + wary * clamp(packA, -1, 1) * 0.9,
      earsBack: bump > 0.2 ? 1 : wary > 0.2 ? 0.9 : lively ? -0.25 : (hyp > 0.4 ? -0.6 : 0.6),
      tailUp: lively ? 0.32 : -0.4 + hyp * 0.3 - wary * 0.3, wag: lively ? 10 : 3, wagA: lively ? 0.22 : 0.03 }, dt, now);
    pup.land = Math.max(0, pup.land - dt * 3.2);
  }
  /* ----- el lobo en el juego: una capa de movimiento natural encima de su animación (cola y orejas con resorte, columna que se curva, cabeza que guía) ----- */
  const WL = { prevFace: null, prevPos: new V3(), sp: {} };
  function addRot(o, ax, v) {
    if (!o) return; const u = o.userData, key = 'ar' + ax, prev = u[key] || 0, set = u[key + 's'];
    if (set !== undefined && o.rotation[ax] === set) o.rotation[ax] -= prev;   // si nadie la tocó desde el cuadro anterior, quita lo agregado antes
    o.rotation[ax] += v; u[key] = v; u[key + 's'] = o.rotation[ax];
  }
  function wolfLayer(dt, now) {
    const D = wolf(); if (!D || !D.g.visible || dt <= 0) return;
    const f = D.face, tr0 = WL.prevFace === null ? 0 : Math.atan2(Math.sin(f - WL.prevFace), Math.cos(f - WL.prevFace)); WL.prevFace = f;
    const hs = Math.hypot(D.pos.x - WL.prevPos.x, D.pos.z - WL.prevPos.z) / dt; WL.prevPos.copy(D.pos);
    const turn = clamp(tr0 / dt * 0.22, -1, 1), R = WL;
    const tY = spr(R, 'turn', turn, 60, 11, dt), mv = smooth(hs / 1.5);
    addRot(D.front, 'y', tY * 0.22); addRot(D.rear, 'y', -tY * 0.18); addRot(D.head, 'y', tY * 0.3);
    (D.tail || []).forEach((g, i) => addRot(g, 'y', spr(R, 't' + i, Math.sin(now * (mv > 0.3 ? 11 : 6) - i * 0.8) * (0.08 + i * 0.03) * (0.5 + mv) - tY * 0.2, 110 - i * 8, 9, dt)));
    (D.ears || []).forEach((e, i) => addRot(e, 'x', spr(R, 'e' + i, Math.sin(now * 9 + i) * 0.04 * mv + (Math.sin(now * 0.7 + i * 2) > 0.97 ? 0.3 : 0), 150, 8, dt)));
    const wild = S.phase === 'kid' && !D.tamed;
    let ay = Math.atan2(pl.pos.x - D.pos.x, pl.pos.z - D.pos.z) - D.face; ay = clamp(Math.atan2(Math.sin(ay), Math.cos(ay)), -1, 1);
    const wt = spr(R, 'watch', wild ? (BT.stage < 2 ? 0.6 : 0.3) : 0, 40, 10, dt), sn = spr(R, 'sniff', wild && BT.sniff > 0 ? 1 : 0, 60, 11, dt);
    addRot(D.head, 'y', ay * wt * 0.5); addRot(D.neck, 'y', ay * wt * 0.25);
    addRot(D.neck, 'x', sn * 0.22); addRot(D.head, 'x', sn * (0.12 + Math.sin(now * 15) * 0.05));
  }
  /* ----- cámara del prólogo y de las escenas ----- */
  function storyCamera(dt) {
    const C = S.cine;
    if (C && C.cam) { const k = 1 - Math.exp(-dt * (C.kind === 'open' || C.kind === 'air' ? 6 : 3)); camera.position.lerp(C.cam.pos, k); cam.cur.lerp(C.cam.look, k); camera.lookAt(cam.cur); }
    else if (isPro()) {
      const nowS = performance.now() / 1000, hs = Math.hypot(pup.vel.x, pup.vel.z);
      if (camIn.dx || camIn.dy) { cam.yaw -= camIn.dx * 0.0055 * SENS(); cam.pitch = clamp(cam.pitch + camIn.dy * 0.0045 * SENS(), -0.2, 1.1); camIn.dx = camIn.dy = 0; camIn.last = nowS; }
      else if (S.phase !== 'intro') {                                     // se pone sola detrás del cachorro, sin tirones
        const blend = clamp((nowS - camIn.last - 0.7) / 0.9, 0, 1);
        if (blend > 0 && hs > 0.6) { let d = Math.atan2(pup.vel.x, pup.vel.z) + Math.PI - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * (1 - Math.exp(-dt * 2.2 * clamp(hs / 4, 0.3, 1) * Math.max(0.2, (1 + Math.cos(d)) / 2) * blend)); }
        if (blend > 0) cam.pitch += ((pup.ground ? 0.26 : pup.vel.y < -3 ? 0.42 : 0.3) - cam.pitch) * (1 - Math.exp(-dt * 1.5 * blend));
      }
      const look = S.camLA || (S.camLA = new V3()); look.x += ((hs > 0.4 ? pup.vel.x / hs * Math.min(1, hs * 0.18) : 0) - look.x) * Math.min(1, dt * 2.5); look.z += ((hs > 0.4 ? pup.vel.z / hs * Math.min(1, hs * 0.18) : 0) - look.z) * Math.min(1, dt * 2.5);
      const tgt = new V3(pup.pos.x + look.x, pup.pos.y + 0.55, pup.pos.z + look.z);
      if (!S.camInit) { S.camInit = true; cam.cur.copy(tgt); }
      { const G = S.camG || (S.camG = { gy: pup.pos.y }); if (pup.ground || pup.wall || pup.wrun || pup.pos.y < G.gy) G.gy += (pup.pos.y - G.gy) * Math.min(1, dt * (pup.ground ? 8 : 12));   // v9d: suelo de referencia
        const rise = Math.max(0, pup.pos.y - G.gy); tgt.y = G.gy + 0.55 + rise * (0.35 + 0.5 * smooth((rise - 1.2) / 3)); }                                                   // un salto chico casi no mueve la cámara
      cam.cur.x += (tgt.x - cam.cur.x) * Math.min(1, dt * 8); cam.cur.z += (tgt.z - cam.cur.z) * Math.min(1, dt * 8); cam.cur.y += (tgt.y - cam.cur.y) * Math.min(1, dt * 5);
      const off = new V3(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)), want = (4.7 + clamp((hs - 2) / 4, 0, 1) * 1.2) * MJ.camDist * (self.HM_CAMK || 1.22) / 1.22;
      S.camD = S.camD === undefined ? want : S.camD + (want - S.camD) * Math.min(1, dt * 2);
      let dist = S.camD;
      dist = camFit(cam.cur, off, S.camD, S.camC || (S.camC = {}), dt);   // v9d: igual que en el juego: no atraviesa ni se mete dentro
      camera.position.copy(cam.cur).addScaledVector(off, dist); camera.lookAt(cam.cur);
      sky.position.copy(camera.position); { const so = self.HM_SUNOFF; sun.position.set(pup.pos.x + (so ? so[0] : 26), so ? so[1] : 50, pup.pos.z + (so ? so[2] : 16)); } sun.target.position.copy(pup.pos);
    } else return;
    if (S.shake > 0.003) { camera.position.x += (rnd() - 0.5) * S.shake; camera.position.y += (rnd() - 0.5) * S.shake; }
    sky.position.copy(camera.position);
  }

  /* ----- marcador del objetivo ----- */
  const _mp = new V3();