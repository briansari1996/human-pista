  /* ----- la confianza del lobo: tres pasos (se acostumbra a ti, te huele, se deja tocar) ----- */
  const BT = { t: 0.12, stage: 0, sniff: 0, sniffCd: 0, scareCd: 0, backCd: 0, hold: 0, pets: 0, tameNow: false, sndT: 0, scared: 0, pressed: 0, moved: 0, early: 0, tip: '', said: {} };
  const STAGES = ['Desconfía', 'Curioso', 'Se deja tocar'];
  const HMB = { comfort: 3, base: 3, reach: 7.5, calm: 0.9, speed: 0.7,
    wander(P) {                                                       // pasea cerca del niño, de su propio lado (atado por el vínculo)
      const a0 = Math.atan2(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z), c = Math.min(HMB.base, 6);
      for (let i = 0; i < 8; i++) { const a = a0 + (rnd() - 0.5) * 2.2, r = c + 0.5 + rnd() * 3, k = NAV.randomGround(pl.pos.x + Math.sin(a) * r, pl.pos.z + Math.cos(a) * r, 0, 0.6); if (k >= 0) { petPlanTo(P, NAV.cx(k), NAV.cz(k), NAV.h[k], true); P.mode = 'walk'; P.modeT = 0; return true; } }
      return false;
    } };
  function wolfBack(D, r) {                                           // se aparta unos pasos, sin dejar de mirarte
    const dx = D.pos.x - pl.pos.x, dz = D.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1;
    try { const k = NAV.randomGround(pl.pos.x + dx / d * r, pl.pos.z + dz / d * r, 0, 0.7); if (k >= 0) { petPlanTo(D, NAV.cx(k), NAV.cz(k), NAV.h[k], true); D.mode = 'walk'; D.modeT = 0; D.play = null; } } catch (e) {}
    BT.hold = 1.6;
  }
  function trustStep(D, dt, now) {
    const dx = pl.pos.x - D.pos.x, dz = pl.pos.z - D.pos.z, d = Math.hypot(dx, dz), ks = Math.hypot(pl.vel.x, pl.vel.z), med = AN.medT >= 0.4, same = Math.abs(pl.pos.y - D.pos.y) < 1.6;
    for (const k of ['scareCd', 'sniffCd', 'backCd', 'hold', 'sndT']) BT[k] -= dt;
    for (const k of ['scared', 'pressed', 'moved', 'early']) BT[k] = Math.max(0, BT[k] - dt);
    const t0 = BT.t, st0 = BT.stage;
    // correr cerca lo asusta
    if (ks > 4.4 && d < 5.5 && same && BT.scareCd <= 0) {
      BT.scareCd = 2.4; BT.scared = 2.6; BT.t = Math.max(0.04, BT.t - 0.06); BT.sniff = 0; D.mood.fear = Math.max(D.mood.fear, 0.45);
      if (d > 3.4) wolfBack(D, d + 2.5);
      try { petVoice(D, BT.stage === 0 ? 'grr' : 'yelp', 0.55); } catch (e) {}
    }
    // la calma lo acerca: quedarse quieto cerca, o meditar, le da confianza
    const cap = BT.stage === 0 ? 1 : BT.stage === 1 ? 0.6 : 0.9;
    if (BT.scared <= 0 && same && BT.t < cap) {
      const g = med && d < 11 ? 0.05 : ks < 0.35 && d < 8 ? (d < 4.5 ? 0.032 : 0.016) : 0;
      BT.t = Math.min(cap, BT.t + g * dt);
    }
    // entrar a su espacio de golpe cuando todavía no confía: retrocede
    const comfort = BT.stage === 0 ? lerp(4.2, 2.6, BT.t / 0.35) - (med ? 1 : 0) : BT.stage === 1 ? 1.25 : 1.0;
    if (BT.stage === 0 && d < comfort - 0.7 && ks > 1.0 && BT.backCd <= 0 && same) { wolfBack(D, comfort + 1.2); BT.backCd = 2.6; BT.pressed = 2.6; BT.t = Math.max(0.04, BT.t - 0.02); try { petVoice(D, 'huff', 0.5); } catch (e) {} }
    // te huele la mano: hay que quedarse quieto
    if (BT.stage === 1) {
      if (d < 1.7 && ks < 0.5 && same && BT.sniffCd <= 0) {
        BT.sniff += dt; if (BT.sndT <= 0) { BT.sndT = 0.8; try { petVoice(D, 'sniff', 0.8); } catch (e) {} }
        if (BT.sniff > 2.4) { BT.sniff = 0; BT.sniffCd = 3; BT.t += 0.17; bell(587, 0.03); try { heart(new V3(D.pos.x, D.pos.y + 0.55, D.pos.z), 2); } catch (e) {} }
      } else if (BT.sniff > 0.4 && ks > 1.2) { BT.sniff = 0; BT.sniffCd = 2; BT.moved = 2.6; BT.t = Math.max(0.36, BT.t - 0.04); wolfBack(D, 2.6); try { petVoice(D, 'huff', 0.5); } catch (e) {} }
      else BT.sniff = Math.max(0, BT.sniff - dt * 0.6);
    } else BT.sniff = 0;
    // si ya confía un poco y tú esperas quieto, viene él (aunque se haya distraído olfateando por ahí)
    BT.waitT = BT.stage >= 1 && ks < 0.4 && d > 2 && same && BT.hold <= 0 ? (BT.waitT || 0) + dt : 0;
    if (BT.waitT > 2.2 && D.mode !== 'curious' && D.mode !== 'flee') {
      BT.waitT = 0;
      try { if (D.sleep) petWake(D, false); D.act = null; const a = Math.atan2(D.pos.x - pl.pos.x, D.pos.z - pl.pos.z), k = NAV.randomGround(pl.pos.x + Math.sin(a) * 1.3, pl.pos.z + Math.cos(a) * 1.3, 0, 0.6); if (k >= 0) { petPlanTo(D, NAV.cx(k), NAV.cz(k), NAV.h[k], true); D.mode = 'walk'; D.modeT = 0; } } catch (e) {}
    }
    BT.stage = BT.t >= 0.75 ? 2 : BT.t >= 0.35 ? 1 : 0;
    if (BT.stage > st0) {
      if (BT.stage === 1 && !BT.said.s1) { BT.said.s1 = 1; sayNow('Ya no te tiene tanto miedo. Quédate quieto: viene a olerte.', 4); emote(D, '?', 1.4); bell(523, 0.03); }
      if (BT.stage === 2 && !BT.said.s2) { BT.said.s2 = 1; sayNow(isTouch ? 'Confía en ti. Toca Acariciar.' : 'Confía en ti. Acarícialo con E.', 4); chord(392, 0.025); try { heart(new V3(D.pos.x, D.pos.y + 0.6, D.pos.z), 3); } catch (e) {} }
    }
    if (BT.t > t0 && rnd() < dt * 5) spk(D.pos.x + (rnd() - 0.5) * 0.4, D.pos.y + 0.45, D.pos.z + (rnd() - 0.5) * 0.4, 0xffd27a, 0, 0.45, 0, 1.1, 0.07);
    // cuerpo: encogido y atento mientras desconfía
    if (BT.stage === 0 && d < 5) D.mood.fear = Math.max(D.mood.fear, 0.33); else if (BT.stage > 0) D.mood.fear = Math.min(D.mood.fear, 0.15);
    // lo que hace por su cuenta (lo usa el lobo del juego): a qué distancia se queda, desde dónde se acerca, qué tan quieto tienes que estar
    HMB.comfort = BT.hold > 0 ? 99 : comfort; HMB.base = comfort; HMB.reach = BT.stage === 0 ? (med ? 10 : 7.5) : 10; HMB.calm = BT.stage === 0 ? 0.9 : 0.7; HMB.speed = BT.stage === 0 ? 0.7 : 0.9;
    self.HM_BOND = HMB;
    // si quedó más cerca de lo que tolera, se aparta solo un poco (sin castigo)
    BT.closeT = BT.stage === 0 && d < comfort - 0.9 && same && BT.hold <= 0 && D.mode !== 'walk' && D.mode !== 'flee' ? (BT.closeT || 0) + dt : 0;
    if (BT.closeT > 1.2) { BT.closeT = 0; wolfBack(D, comfort + 0.4); BT.hold = 0.8; }
    D.trust = BT.tameNow ? 1 : Math.min(BT.t, 0.95);
    // qué hacer ahora
    BT.tip = BT.early > 0 ? 'Todavía no se deja tocar · deja que te huela'
      : BT.scared > 0 ? 'Correr cerca lo asusta · camina despacio'
      : BT.pressed > 0 ? 'Muy rápido · deja que él se acerque'
      : BT.moved > 0 ? 'Te moviste · quédate quieto mientras te huele'
      : BT.stage === 0 ? (d > 7 ? 'Acércate caminando, sin correr' : ks > 0.35 ? 'Ahora quédate quieto' : med ? 'Meditar lo calma · se acerca' : 'Quieto… se acostumbra a ti · o medita (' + (isTouch ? 'Meditar' : 'M') + ')')
      : BT.stage === 1 ? (BT.sniff > 0 ? 'Te está oliendo… no te muevas' : d > 1.8 ? 'Espera quieto: viene a olerte' : 'Quieto…')
      : (d > 1.7 ? 'Acércate despacio' : BT.pets ? 'Una vez más…' : isTouch ? 'Toca Acariciar' : 'Acarícialo con E');
  }
  function petGate() {                                                // acariciarlo antes de que confíe: se aparta
    if (S.phase !== 'kid' || !petPress) return;
    const D = wolf(); if (!D || D.tamed || !D.inWorld) return;
    if (Math.hypot(pl.pos.x - D.pos.x, pl.pos.z - D.pos.z) > 1.75 || D.petCd > 0 || !pl.ground) return;
    if (BT.stage < 2) {
      petPress = false; D.petCd = 1.4; BT.early = 2.6; BT.t = Math.max(0.04, BT.t - 0.03); wolfBack(D, 2.4);
      try { petVoice(D, BT.stage === 0 ? 'grr' : 'huff', 0.55); } catch (e) {}
      if (!BT.said.early) { BT.said.early = 1; sayNow('Todavía no se deja tocar. Primero deja que se acostumbre a ti y te huela.', 4); }
    } else { BT.pets++; BT.t = Math.min(1, BT.t + 0.06); if (BT.pets >= 2) BT.tameNow = true; }
  }

  /* ----- el vínculo: niño y lobo no pueden separarse; si se alejan demasiado, el hilo se tensa y se puede romper ----- */
  const BOND = { soft: 7, warn: 10, max: 12, v: 1, d: 0, ten: 0, warnK: 0, beat: 0, creak: 0, pullCd: 0, whineCd: 0, stuckT: 0, breaks: 0, said: {}, sig: '' };
  const C_G = new THREE.Color(0xffd27a), C_V = new THREE.Color(0x9b6cff), C_R = new THREE.Color(0xff4d6d), C_DF = new THREE.Color(0xe8a989), C_DC = new THREE.Color(0xffc8a8);
  function bondBreak(D) {
    BOND.breaks++; BOND.v = 1; BOND.warnK = 0;
    S.flash = 0.9; S.hurt = 1; S.shake = 0.35; thump(0.5); tone(220, 90, 0.06, 0.9, 'sawtooth');
    burst(pl.pos.x, pl.pos.y + 0.9, pl.pos.z, 0xff6b8a, 16, 1); burst(D.pos.x, D.pos.y + 0.4, D.pos.z, 0x9b6cff, 16, 1);
    if (!D.tamed) { BT.t = Math.max(0.05, BT.t - 0.12); BT.stage = BT.t >= 0.75 ? 2 : BT.t >= 0.35 ? 1 : 0; }
    sayNow('El vínculo casi se rompe. La Grieta vuelve a unirlos… no te alejes tanto de él.', 4.6);
    S.faint = 1.6; S.faintTp = false;
  }
  function bondStep(D, dt, now) {
    if (self.HM_LAB && HM_LAB.S.on) {                                     // Laboratorio: sin hilo; el lobo aparece al lado si quedó lejos
      const keep = !!(self.HM_DOSUNO && HM_DOSUNO.keepFar && HM_DOSUNO.keepFar());   // 17 dic 2026 · con "Dos que son uno" el lazo de luz manda (el lobo puede quedarse quieto lejos; su propio rescate lo trae)
      if (!keep && (Math.hypot(pl.pos.x - D.pos.x, pl.pos.z - D.pos.z) > 8 || Math.abs(pl.pos.y - D.pos.y) > 4)) { D.inWorld = true; D.g.visible = true; D.pos.set(pl.pos.x + 1.6, pl.pos.y, pl.pos.z + 0.8); if (D.vel) D.vel.set(0, 0, 0); D.path = null; }
      BOND.d = 0; BOND.ten = 0; return;
    }
    if (!D.inWorld || !D.g.visible) { D.inWorld = true; D.g.visible = true; D.pos.set(pl.pos.x - Math.sin(pl.face) * 1.4, pl.pos.y, pl.pos.z - Math.cos(pl.face) * 1.4); D.path = null; D.mode = D.tamed ? 'follow' : 'idle'; }
    const dx = pl.pos.x - D.pos.x, dz = pl.pos.z - D.pos.z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, (pl.pos.y - D.pos.y) * 0.3);
    BOND.d = d; BOND.ten = clamp((d - BOND.soft) / (BOND.max - BOND.soft), 0, 1.5); BOND.pullCd -= dt; BOND.whineCd -= dt;
    const errand = D.tamed && !!D.act;                                     // fue a buscar la pelota o algo que le pediste: el hilo se estira y vuelve con él
    // el niño: cada paso hacia afuera cuesta más; en el límite el hilo no lo deja seguir y lo devuelve
    if (dh > BOND.soft) {
      const ux = dx / dh, uz = dz / dh, out = pl.vel.x * ux + pl.vel.z * uz;
      if (out > 0) { const k = clamp(Math.pow((dh - BOND.soft) / (BOND.max - BOND.soft), 1.5), 0, 1); pl.vel.x -= ux * out * k; pl.vel.z -= uz * out * k; }
      if (dh > BOND.max && !errand) { const c = Math.min(dh - BOND.max, 3 * dt + (dh - BOND.max) * Math.min(1, dt * 6)); pl.pos.x -= ux * c; pl.pos.z -= uz * c; collideXZ(pl.pos, 0.3, pl.pos.y, 1.1); }
    }
    // el lobo: si todavía no confía igual siente el hilo y vuelve hacia ti; si confía, te sigue (y si se queda atascado, la luz lo trae)
    if (!D.tamed && d > BOND.soft + 0.5 && BOND.pullCd <= 0 && D.mode !== 'flee') {
      try { if (D.sleep) petWake(D, true); const k = NAV.randomGround(pl.pos.x, pl.pos.z, 2.5, 4.5); if (k >= 0) { petPlanTo(D, NAV.cx(k), NAV.cz(k), NAV.h[k], true); D.mode = 'walk'; D.modeT = 0; } } catch (e) {}
      BOND.pullCd = 2.2; if (BOND.whineCd <= 0) { BOND.whineCd = 5; try { petVoice(D, 'whine', 0.55); } catch (e) {} }
    }
    BOND.stuckT = D.tamed && !D.stay && d > BOND.warn ? BOND.stuckT + dt : 0;
    if (BOND.stuckT > 2.5 && pl.ground) { BOND.stuckT = 0; burst(D.pos.x, D.pos.y + 0.3, D.pos.z, 0xc9b4ff, 10, 0.7); D.pos.set(pl.pos.x - Math.sin(pl.face) * 1.2, pl.pos.y, pl.pos.z - Math.cos(pl.face) * 1.2); D.path = null; burst(D.pos.x, D.pos.y + 0.3, D.pos.z, 0xffe2a0, 10, 0.7); }
    // tensión: el hilo aguanta un rato fuera del límite seguro, después se rompe
    const wk = clamp((d - BOND.warn) / (BOND.max - BOND.warn), 0, 1.5);
    if (d > BOND.warn && !errand) BOND.v = Math.max(0, BOND.v - dt * (0.06 + 0.16 * wk));
    else BOND.v = Math.min(1, BOND.v + dt * (d < BOND.soft ? 0.2 : 0.06));
    BOND.warnK = lerp(BOND.warnK, d > BOND.warn && !errand ? 1 : 0, 1 - Math.exp(-dt * 6));
    if (BOND.ten > 0.25) { BOND.creak -= dt; if (BOND.creak <= 0) { BOND.creak = 1.1 - Math.min(1, BOND.ten) * 0.5; tone(95 + BOND.ten * 40, 70, 0.012 + 0.03 * Math.min(1, BOND.ten), 0.5, 'sawtooth'); } }
    if (d > BOND.warn && !errand) { BOND.beat -= dt; if (BOND.beat <= 0) { BOND.beat = 0.85 - 0.35 * Math.min(1, wk); tone(80, 40, 0.14 + 0.1 * wk, 0.16); tone(70, 38, 0.1 + 0.08 * wk, 0.16, 'sine', 0.2); } S.shake = Math.max(S.shake, 0.03 * wk); }
    if (d > BOND.soft + 1 && !BOND.said.soft) { BOND.said.soft = 1; say(D.tamed ? 'El hilo se tensa. No te alejes de tu lobo.' : 'El hilo de luz te frena: sin su confianza no puedes alejarte de él.', 4); }
    if (d > BOND.warn && !BOND.said.warn) { BOND.said.warn = 1; sayNow(D.stay ? 'Le pediste que se quede · vuelve con él o llámalo con Órdenes.' : 'El vínculo se está rompiendo · vuelve con él.', 3.8); }
    if (BOND.v <= 0) bondBreak(D);
  }
  function bondHud(play, now, dt) {
    const D = wolf(), on = play && !!D && !S.cine, wild = on && S.phase === 'kid' && !D.tamed;
    const bE = el('stBond'), tE = el('stTrust'), vE = el('stBondV');
    if (bE.hidden === on) bE.hidden = !on;
    if (tE.hidden === wild) tE.hidden = !wild;
    if (vE) vE.style.opacity = on ? (BOND.warnK * (0.5 + 0.25 * Math.sin(now * 9))).toFixed(2) : '0';
    if (!on) return;
    const st = BOND.d < BOND.soft ? 0 : BOND.d < BOND.warn ? 1 : 2;
    const sig = Math.round(BOND.v * 50) + '|' + Math.round(BOND.d) + '|' + st + (wild ? '|' + Math.round(BT.t * 50) + '|' + BT.stage + '|' + BT.tip : '');
    if (sig === BOND.sig) return; BOND.sig = sig;
    el('stBondF').style.width = (BOND.v * 100).toFixed(0) + '%';
    el('stBondS').textContent = ['Firme', 'Tenso', '¡Se rompe!'][st];
    el('stBondN').textContent = Math.round(BOND.d) + ' / ' + BOND.max + ' m';
    bE.classList.toggle('tense', st === 1); bE.classList.toggle('warn', st === 2);
    if (wild) { el('stTrustF').style.width = (BT.t * 100).toFixed(0) + '%'; el('stTrustS').textContent = STAGES[BT.stage]; el('stTrustT').textContent = BT.tip; }
  }
  // botones: aparecen recién cuando el niño aprende a usarlos
  const LRN_BTN = { acro: ['bSlide'], combat: ['bHit'], luz: ['bLuz'] };
  function learnButtons() {
    const h = document.documentElement;
    for (const k of ['parkour', 'acro', 'combat', 'luz']) {
      const on = !!LEARN[k]; if (h.classList.contains('lrn-' + k) === on) continue;
      h.classList.toggle('lrn-' + k, on);
      if (on && S.phase !== 'intro') for (const id of LRN_BTN[k] || []) { const b = el(id); if (b) { b.classList.remove('lrn-pop'); void b.offsetWidth; b.classList.add('lrn-pop'); setTimeout(() => b.classList.remove('lrn-pop'), 2600); } }
    }
  }

  function objective() {
    if (S.phase === 'pup') return null;                                  // en el prólogo guía el rastro de luz, no un marcador
    if (S.phase === 'final') return new V3(0, 0.6, 0);
    if (S.phase === 'pupTemple') return W.TEMPLE.seat.clone().add(new V3(0, 0.6, 0));
    if (S.phase === 'kid' && wolf() && !wolf().tamed) return wolf().pos.clone().add(new V3(0, 0.6, 0));
    if (S.phase === 'kid') { const R = ROUTE[run.next]; return R ? R.g.position : null; }
    return null;
  }
  function updateMark() {
    const mk = el('stMark'), o = objective(); if (!o || S.cine || S.reading) { mk.hidden = true; return; }
    const from = isPro() ? pup.pos : pl.pos, d = o.distanceTo(from);
    _mp.copy(o).project(camera); let x = _mp.x, y = _mp.y; const behind = _mp.z > 1;
    if (behind) { x = -x; y = -y; }
    const m = 0.84, off = behind || Math.abs(x) > m || Math.abs(y) > m;
    if (off) { const k = m / Math.max(Math.abs(x), Math.abs(y), 1e-3); x *= k; y *= k; }
    mk.hidden = d < 2.5 && !off;
    mk.style.left = ((x + 1) / 2 * innerWidth) + 'px'; mk.style.top = ((1 - y) / 2 * innerHeight) + 'px';
    const a = el('stArw'); a.hidden = !off; if (off) a.style.transform = 'rotate(' + Math.atan2(x, y) + 'rad)';
    el('stMarkD').textContent = Math.round(d) + ' m';
  }

  /* ----- antes de la simulación del juego: 0 = juego normal · 1 = pausado · 2 = solo animación · 3 = prólogo (solo se anima el niño) ----- */
  function pre(dt, now) {
    W.U.uT.value = now;
    for (let i = S.zoneAnim.length - 1; i >= 0; i--) { const Z = S.zoneAnim[i]; Z.t += dt; ZONES[Z.i].z = lerp(Z.from, Z.to, smooth(Z.t / Z.dur)); if (Z.t >= Z.dur) S.zoneAnim.splice(i, 1); }
    if (S.phase !== 'intro') S.time += dt;
    if (S.cine) { const C = S.cine, op = C.kind === 'open' || C.kind === 'air';
      C.t += op ? Math.min(0.12, self.HM_RDT || dt) : dt;                                       // la toma de apertura va con el reloj real: en un teléfono lento no se alarga
      if (op && C.t > 0.5 && C.t < C.dur - 0.3 && (Math.hypot(touchMove.x, touchMove.y) > 0.3 || edge.jump || jumpHeldTouch || keys.size > 0)) C.t += Math.min(0.12, self.HM_RDT || dt) * 1.7;   // ¿quieres jugar ya? la cámara baja más rápido (pero baja)
      if (C.t > C.dur + 4) C.t = C.dur;                                                           // seguro: ninguna escena se queda pegada
      C.fn(C, dt); if (S.cine === C && C.t >= C.dur) S.cine = null; if (isPro()) { pl.pos.copy(W.TEMPLE.seat); for (const p of PETS) p.g.visible = false; hideDummy(true); if (C.kind === 'open' && S.faint <= 0) prologueStep(dt, now); } return S.phase === 'end' || C.kind === 'air' ? 2 : isPro() ? kidFrozen(dt) : 1; }
    if (isPro()) { pl.pos.copy(W.TEMPLE.seat); pl.vel.set(0, 0, 0); for (const p of PETS) p.g.visible = false; hideDummy(true); if (S.faint <= 0) prologueStep(dt, now); return kidFrozen(dt); }
    if (S.phase === 'end') return 2;
    if (S.faint > 0 || S.reading) return 1;
    petGate();
    return 0;
  }
  /* ----- después de la simulación: mundo vivo, sombras, luz interior, ecos, HUD ----- */
  function post(dt, now) {
    try { FU.tick(dt, now); } catch (e) {} try { if (FA) FA.tick(dt, now); } catch (e) { if (!self.__faErr) { self.__faErr = 1; console.error('fauna', e); } }
    { const h = document.documentElement, pr = isPro(); if (h.classList.contains('pro') !== pr) h.classList.toggle('pro', pr); if (isTouch && !h.classList.contains('touch')) h.classList.add('touch'); }
    const play = S.phase === 'kid' || S.phase === 'final';
    { const L = isPro() ? pup.pos : pl.pos; ambSound(dt, now, L.x, L.y, L.z); }
    if (S.phase !== 'intro') propsStep(Math.min(dt, 1 / 30));
    if (!isPro() && S.phase !== 'end') {                                   // saltos, caídas y choques del niño
      if (S.kg === undefined) S.kg = pl.ground;
      if (!pl.ground) S.kvy = Math.min(S.kvy || 0, pl.vel.y);
      if (S.kg && !pl.ground && pl.vel.y > 3) SND.cloth();
      if (!S.kg && pl.ground) { const v = clamp(-(S.kvy || 0) / 16, 0, 1); if (v > 0.15) { SND.land(v); if (v > 0.65) S.shake = Math.max(S.shake, 0.1 * v); } S.kvy = 0; }
      S.kg = pl.ground; S.bkCd = (S.bkCd || 0) - dt;
      if (pl.hitT > 0.15 && pl.hitSpeed > 5.5 && S.bkCd <= 0 && pl.ground) { S.bkCd = 0.8; SND.bonk(clamp(pl.hitSpeed / 9, 0.3, 1)); S.shake = Math.max(S.shake, 0.12); pl.hitSpeed = 0; }
    }
    callStep(dt, now); W.ambStep(now); if (S.phase === 'kid' || S.phase === 'final' || S.phase === 'end') wolfLayer(dt, now);
    { const hw = self.HM_WOLF, D = wolf(); if (hw && D && D.g.visible && !isPro()) { try { hw(D, (D.phase || 0) / (Math.PI * 2), dt, now, D.speed || 0, !!D.jump); } catch (e) {} } }   // StudioHuman: animaciones del lobo
    W.GRIETA.rift.lookAt(camera.position.x, 0.62, camera.position.z);
    { const D = wolf(); if (S.phase === 'kid' && D && D.tamed && !S.tamedSaid) { S.tamedSaid = true; say('El lobo te huele la mano y se queda. Desde ahora caminan juntos.', 4); say('El vínculo los acompaña, pero sigue teniendo un límite: no te alejes de él.', 4.4); say('Busca orbes de luz (las Semillas, los Ecos y la luz que aparece en lo alto) y llévalos de a 3 al foco de luz (el primero es la Grieta). La sombra te consume: vuelve a la luz o medita.', 5.5); self.HM_BOND = null; burst(D.pos.x, D.pos.y + 0.4, D.pos.z, 0xffd27a, 18, 0.9); chord(392, 0.03); FU.obj(); } }
    // semillas recogidas por la ruta del juego
    while (S.seeds < run.next) seedFx(S.seeds++);
    // luz interior: la sombra la consume; la luz y la meditación la devuelven
    if (play && !S.cine && S.faint <= 0 && !S.reading) {
      const kl = W.litAt(pl.pos.x, pl.pos.z), med = AN.medT >= 0;
      S.luz = clamp(S.luz + (kl > 0.5 ? (med ? 34 : 16) : med ? 7 : -1.5 * (self.HM_LUZ === undefined ? 1 : self.HM_LUZ) * (self.HM_FULUZ || 1) * (self.HM_DIF ? HM_DIF.luz : 1)) * dt, 0, 100);
      S.inv = Math.max(0, S.inv - dt);
      if (luzEdge) { if (LEARN.luz) pulse(); else learnMsg('Todavía no sabes usar tu luz'); }
      if (S.luz <= 0) { S.faint = 1.6; S.faints++; S.faintTp = false; say('La sombra te venció por ahora. La Grieta te trae de vuelta.', 3.5); }
      // el hilo entre los dos: alejarse del lobo cuesta cada vez más
      const D = wolf();
      if (D) { if (S.phase === 'kid' && !D.tamed) trustStep(D, dt, now); else self.HM_BOND = null; if (S.faint <= 0) bondStep(D, dt, now); }
      // ecos
      let lab = null, fn = null;
      for (const E of W.ECHOES) if (Math.hypot(E.pos.x - pl.pos.x, E.pos.z - pl.pos.z) < 2.3 && Math.abs(pl.pos.y - E.pos.y) < 2) { lab = E.done ? 'Volver a escuchar' : 'Escuchar eco'; fn = () => { el('stReadT').textContent = E.text; el('stRead').hidden = false; S.reading = true; if (!E.done) { E.done = true; S.echoes++; el('stEcoN').textContent = S.echoes; bell(392, 0.05); bell(494, 0.04, 0.2); E.sp.material.opacity = 0.35; addXP(25); FU.echoOrb(W.ECHOES.indexOf(E)); } }; break; }
      { const F = FU.act(); if (F && !lab) { lab = F[0]; fn = F[1]; } }   // la Fuente y los altares
      setAct(lab, fn);
      // meditar en la Grieta con las tres semillas
      if (S.phase === 'final') {
        const nearG = Math.hypot(pl.pos.x, pl.pos.z) < 4.5;
        if (nearG && !S.medHint) { S.medHint = true; flash(isTouch ? 'Quieto · toca Meditar' : 'Quieto · M para meditar', '#ffd27a'); }
        if (nearG && AN.medT > 0.3) { S.finalMed += dt; if (rnd() < dt * 20) spk(pl.pos.x + (rnd() - 0.5), pl.pos.y + rnd() * 1.4, pl.pos.z + (rnd() - 0.5), 0xfff3c4, 0, 1.2, 0, 1, 0.1); if (S.finalMed > 2.6) finale(); }
        else S.finalMed = Math.max(0, S.finalMed - dt);
      }
    } else if (!isPro()) setAct(null);
    if (actEdge && act) act();
    luzEdge = actEdge = false;
    // desmayo: fundido, vuelve a la Grieta
    if (S.faint > 0) {
      S.faint -= dt; S.fade = clamp((1.6 - S.faint) * 2, 0, 1);
      if (S.faint <= 0.6 && !S.faintTp) { S.faintTp = true; pl.pos.set(1.5, 0.2, 3); pl.vel.set(0, 0, 0); try { setState('idle'); } catch (e) {} S.luz = 100; S.inv = 2; const D = wolf(); if (D && D.inWorld) { D.pos.set(2.6, 0, 3.4); D.path = null; } cam.yaw = Math.PI; }
      if (S.faint <= 0) S.fade = 0;
    }
    // mundo vivo
    updateSombras(dt, now);
    if (isPro()) {
    }
    poseProlog(dt, now);
    { const hw = self.HM_WOLF; if (hw && PUPG && isPro()) { try { hw(PJ, PJ.ph || 0, dt, now, Math.hypot(pup.vel.x, pup.vel.z), !pup.ground); } catch (e) {} } }   // StudioHuman: el cachorro del prólogo
    const G = W.GRIETA, mp = G.motes.geometry.attributes.position;
    for (let i = 0; i < mp.count; i++) { let y = mp.getY(i) + G.sp[i] * dt; if (y > 3) y = 0; mp.setY(i, y); }
    mp.needsUpdate = true;
    G.light.intensity = 1.5 + Math.sin(now * 2.4) * 0.4 + Math.sin(now * 5.7) * 0.12; G.outer.material.opacity = 0.35 + Math.sin(now * 3.1) * 0.12; G.rift.scale.set(1 + Math.sin(now * 7) * 0.05, 1 + Math.sin(now * 2.3) * 0.04, 1);
    G.col.material.opacity = 0.7 + Math.sin(now * 1.2) * 0.2;
    G.glow.material.color.setHSL(0.12, 1, 0.82 + Math.sin(now * 2.4) * 0.08);
    W.BILL.scr.material.opacity = 0.75 + (rnd() < 0.05 ? -0.5 : 0) + Math.sin(now * 13) * 0.05;
    W.TEMPLE.lamp.material.color.setHex(isPro() && S.phase !== 'pupTemple' ? 0x7b5aa8 : 0xffd27a);
    for (const E of W.ECHOES) E.sp.position.y = E.pos.y + 1.9 + Math.sin(now * 2 + E.pos.x) * 0.1;
    for (const p of SPK) { if (p.life <= 0) continue; p.life -= dt; p.v.y -= 1.2 * dt; p.s.position.addScaledVector(p.v, dt); const k = Math.max(0, p.life / p.L); p.s.material.opacity = k; p.s.scale.setScalar(p.sz * (0.6 + k)); if (p.life <= 0) p.s.visible = false; }
    for (const R of RG) { if (R.t >= 1) continue; R.t += dt / R.dur; const u = Math.min(1, R.t), r = lerp(R.r0, R.r1, 1 - (1 - u) * (1 - u)); R.m.scale.setScalar(r); R.m.material.opacity = R.a * (1 - u); if (R.t >= 1) R.m.visible = false; }
    // hilo luz-sombra entre el niño y su lobo
    const D = wolf(), tOn = (play || S.phase === 'end') && D && D.inWorld && D.g.visible;
    if (tOn) {
      const a = new V3(pl.pos.x, pl.pos.y + 0.9, pl.pos.z), b = new V3(D.pos.x, D.pos.y + 0.35 * (D.growth || 1), D.pos.z), td = a.distanceTo(b), ten = clamp((td - 6) / 5, 0, 1);
      const bt = clamp((td - BOND.soft) / (BOND.max - BOND.soft), 0, 1), wn = td > BOND.warn, tk = D.tamed ? 1 : 0.4 + 0.6 * BT.t;
      BEADS.forEach((s, i) => { s.visible = td > 1.2; if (!s.visible) return; const u = (i + 1) / (BEADS.length + 1); s.position.lerpVectors(a, b, u); s.position.y -= Math.sin(u * Math.PI) * 0.4 * (1 - ten) - Math.sin(now * 6 + i) * 0.03 * (1 + bt * 3); s.scale.setScalar(0.12 + ten * 0.1 + Math.sin(now * 5 + i) * 0.02);
        s.material.color.copy(i % 2 ? C_V : C_G).lerp(C_R, bt * 0.85); s.material.opacity = (0.3 + ten * 0.55) * tk * (wn ? 0.55 + 0.45 * Math.sin(now * 26 + i * 1.7) : 1); });
    } else BEADS.forEach(s => { s.visible = false; });
    // mitad luz, mitad sombra: el niño y el lobo
    if ((S.patchT -= dt) <= 0) { S.patchT = 1; patchChars(); }
    if (!isPro()) {
      model.updateMatrixWorld(true); CUk.uInv.value.copy(model.matrixWorld).invert();
      if (D) { D.g.updateMatrixWorld(true); CUw.uInv.value.copy(D.g.matrixWorld).invert(); }
    }
    // amanecer al final
    if (S.dawn > 0) {
      const u = sky.material.uniforms, n = W.SKY.n, d = W.SKY.d;
      u.top.value.copy(n.top).lerp(d.top, S.dawn); u.mid.value.copy(n.mid).lerp(d.mid, S.dawn); u.bot.value.copy(n.bot).lerp(d.bot, S.dawn);
      scene.fog.color.setHex(W.FOGC).lerp(C_DF, S.dawn); for (const c of W.CLOUDS.list) { c.material.color.setRGB(1, 1, 1).lerp(C_DC, S.dawn); c.material.opacity = c.userData.op * (1 + S.dawn * 0.3); } scene.fog.far = 100 + S.dawn * 90;
      if (W.HEMI) W.HEMI.intensity = 0.95 + S.dawn * 0.35; sun.intensity = 1 + S.dawn * 0.4; W.STARS.material.opacity = 0.8 * (1 - S.dawn);
    }
    if (AU.ctx && AU.lp) AU.lp.frequency.setTargetAtTime((self.HM_SNDB || 1) * (240 + (S.seeds / 3 * 0.6 + S.dawn * 0.4 + (isPro() ? 0 : 0.08)) * 1500), AU.ctx.currentTime, 0.6);
    storyCamera(dt);
    for (const c of W.CROWNS) { const v = camera.position.distanceTo(c.position) > c.userData.r + 0.5; if (c.visible !== v) c.visible = v; }
    W.STARS.position.copy(camera.position);
    S.shake *= Math.exp(-dt * 10);
    // HUD
    const sayEl = el('stSay');
    if (S.sayT > 0) { S.sayT -= dt; if (S.sayT <= 0) { sayEl.classList.remove('on'); S.gapT = 0; } }
    else if (S.sayQ.length) { S.gapT += dt; if (S.gapT > 0.5) { const s = S.sayQ.shift(); sayEl.textContent = s.text; sayEl.classList.add('on'); S.sayT = s.dur; } }
    el('stFlash').style.opacity = clamp(S.flash, 0, 1).toFixed(2); S.flash = Math.max(0, S.flash - dt * 1.6);
    el('stHurt').style.opacity = clamp(S.hurt, 0, 1).toFixed(2); S.hurt = Math.max(0, S.hurt - dt * 1.8);
    el('stFade').style.opacity = S.fade.toFixed(2);
    const from = isPro() ? pup.pos : pl.pos, shd = 1 - W.litAt(from.x, from.z);
    el('stVig').style.opacity = (CALL.hyp > 0.05 ? CALL.hyp * 0.8 : play ? shd * 0.7 : shd * 0.3).toFixed(2);
    const lz = Math.round(S.luz); if (lz !== S.lzShown) { S.lzShown = lz; el('stLuzF').style.width = lz + '%'; el('stLuzN').textContent = lz + ' / 100'; el('stLuzM').classList.toggle('low', lz < 25); }
    el('bLuz').hidden = !play || !LEARN.luz;
    el('stPup').hidden = true;
    el('stVig').classList.toggle('gold', CALL.hyp > 0.05);
    model.visible = !(S.inv > 0 && Math.floor(now * 14) % 2);
    bondHud(play, now, dt);
    learnButtons();
    { const v = isPro() ? pup.vel : pl.vel, k = S.cine || S.phase === 'intro' ? 0 : clamp((Math.hypot(v.x, v.y, v.z) - 9.5) / 5, 0, 1); S.slK = lerp(S.slK || 0, k, 1 - Math.exp(-dt * 8));
      const sp = el('stSpeed'); if (sp) { sp.style.opacity = (S.slK * 0.5).toFixed(2); if (S.slK > 0.02) sp.style.transform = 'rotate(' + (rnd() * 8).toFixed(1) + 'deg)'; } }
    updateMark();
  }