try {   // Etapa 5 · la historia de la primera parte, con el Farero (17 dic 2026)
/* Corre en el mapa nuevo (57) y usa la sombra y el faro (58). 🗺 → «📖 Primera parte (historia)».
   Pasos (se guardan en hm-hist1, se puede seguir donde quedaste):
   0 prólogo: tarjetas sobre el mundo que se apagó; en el templo, el niño toca el altar y la sombra se mezcla con él;
     el Farero llega con su lámpara y la aleja.
   1 despertar: el niño despierta en el fondo de la Grieta con el cachorro. Salir con ✦ Juntos (trampolín) y probar ⇄ (cambiar).
   2 el Farero en el templo: habla con él (acércate). Les pide encender el faro de las Cumbres y guardar las chispas en su lámpara.
   3 las Cumbres: purificar la sombra y liberar a la guardiana (58). El aire duerme hasta el faro (se devuelve al salir de la historia).
   4 el faro encendido: el Farero llega a la cumbre y se lleva la chispa del faro en su lámpara (pista del giro: es el aliado traidor).
   5 vuelta a la Grieta: el capullo de sombra del fondo se abre; sale el primer ser liberado y te da la primera cuenta del collar 📿.
   6 fin de la primera parte.
   · Diálogos en una caja abajo (toca para seguir; también avanzan solos). Objetivo arriba (#h1Obj) y un haz de luz donde ir.
   · 🎯 «📖 Primera parte»: encendido/apagado, empezar de nuevo, saltar al siguiente paso, salir de la historia. hm-hist=0 o ?hist=0.
   · self.HM_HIST1 = { S, SV, CFG, start, next, exit, onFaro, dlg, COLLAR } */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const say = (t, c) => { try { flash(t, c || '#ffe9c4'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const M = () => self.HM_MAPA, FX = () => self.HM_FX2, FA = () => self.HM_FARO, AI = () => self.HM_AIRE;
  const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
  const CFG = { on: (() => { try { return qs.get('hist') !== '0' && localStorage.getItem('hm-hist') !== '0'; } catch (e) { return true; } })() };
  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return d; } };
  const SV = load('hm-hist1', { beat: -1, swapped: 0 });
  const COLLAR = self.HM_COLLAR = { SV: load('hm-collar', { beads: 0 }), add() { COLLAR.SV.beads++; try { localStorage.setItem('hm-collar', JSON.stringify(COLLAR.SV)); } catch (e) {} } };
  const save = () => { try { localStorage.setItem('hm-hist1', JSON.stringify(SV)); } catch (e) {} };
  const S = { on: false, run: [], dq: [], dT: 0, far: null, cocoon: null, beacon: null, goal: null, said: {}, outT: 0, aireWas: null, seq: 0 };
  const wolfOn = () => { try { return !!(self.HMX && HMX.HMC && HMX.HMC.on); } catch (e) { return false; } };
  const dog = () => { try { return PETS.find(p => p.dog) || null; } catch (e) { return null; } };
  const W = (x, z, y) => M().W(x, z, y);

  /* ---------- interfaz: tarjetas, diálogo, objetivo ---------- */
  const css = document.createElement('style');
  css.textContent = [
    '#h1Card{position:fixed;inset:0;z-index:70;background:#07060c;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:28px;opacity:0;pointer-events:none;transition:opacity .9s}',
    '#h1Card.on{opacity:1;pointer-events:auto}#h1Card p{font:500 19px/1.45 "Cormorant Garamond",Georgia,serif;color:#efe6d2;text-align:center;max-width:560px;margin:0;opacity:0;transition:opacity 1s}#h1Card p.v{opacity:1}#h1Card small{position:absolute;bottom:calc(22px + env(safe-area-inset-bottom,0px));font:600 12px system-ui,sans-serif;color:#9d94b8}',
    '#h1Dlg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(108px + env(safe-area-inset-bottom,0px));z-index:60;width:min(92vw,520px);background:rgba(14,12,22,.82);border:1px solid rgba(255,227,160,.35);border-radius:16px;padding:10px 14px 12px;color:#f6efe0;font:500 15px/1.4 system-ui,sans-serif;display:none;box-shadow:0 6px 24px rgba(0,0,0,.35)}',
    '#h1Dlg b{display:block;font:700 12px system-ui,sans-serif;letter-spacing:.04em;color:#ffd98a;margin-bottom:3px;text-transform:uppercase}#h1Dlg i{position:absolute;right:12px;bottom:6px;font:600 11px system-ui;color:#a59cc0;font-style:normal}',
    '#h1Obj{position:fixed;left:50%;transform:translateX(-50%);top:calc(130px + env(safe-area-inset-top,0px));z-index:40;font:600 12px system-ui,sans-serif;color:#fff6e0;background:rgba(40,28,10,.55);border:1px solid rgba(255,217,138,.4);border-radius:12px;padding:3px 10px;display:none;pointer-events:none;max-width:92vw;white-space:normal;text-align:center}'
  ].join('');
  document.head.appendChild(css);
  const card = document.createElement('div'); card.id = 'h1Card'; document.body.appendChild(card);
  const dlgEl = document.createElement('div'); dlgEl.id = 'h1Dlg'; document.body.appendChild(dlgEl);
  const objEl = document.createElement('div'); objEl.id = 'h1Obj'; document.body.appendChild(objEl);
  function showCard(lines, onDone) {
    card.innerHTML = lines.map(l => '<p>' + l + '</p>').join('') + '<small>toca para seguir</small>'; card.classList.add('on');
    const ps = [...card.querySelectorAll('p')]; let i = 0, done = false, tm = null;
    const step = () => { if (done) return; if (i < ps.length) { ps[i++].classList.add('v'); tm = setTimeout(step, 2600); } else finish(); };
    const finish = () => { if (done) return; done = true; clearTimeout(tm); card.classList.remove('on'); card.onclick = null; setTimeout(() => { if (onDone) onDone(); }, 700); };
    card.onclick = () => { clearTimeout(tm); if (i < ps.length) step(); else finish(); };
    setTimeout(step, 500);
  }
  // diálogo: dlg([[quién, texto], ...], alTerminar)
  function dlg(lines, onDone) { S.dq.push(...lines.map(l => ({ who: l[0], t: l[1] }))); if (onDone) S.dq.push({ fn: onDone }); if (!S.cur) nextLine(); }
  function nextLine() {
    while (S.dq.length && S.dq[0].fn) { const f = S.dq.shift().fn; try { f(); } catch (e) { console.error('Historia', e); } }
    const L = S.dq.shift(); S.cur = L || null;
    if (!L) { dlgEl.style.display = 'none'; return; }
    dlgEl.innerHTML = (L.who ? '<b>' + L.who + '</b>' : '') + L.t + '<i>toca ▸</i>'; dlgEl.style.display = 'block';
    S.dT = Math.max(3.6, L.t.length * 0.065);
    try { const F = FX(); if (F && L.who === 'Farero') F.tone(330, 0.12, 'triangle', 0.02); } catch (e) {}
  }
  dlgEl.addEventListener('click', e => { e.stopPropagation(); nextLine(); });
  function setGoal(text, where) { S.goal = { text, where: where || null }; objEl.textContent = '🎯 ' + text; }

  /* ---------- el Farero ---------- */
  function buildFarero() {
    const g = new T.Group(); scene.add(g);
    const robe = new T.Mesh(new T.ConeGeometry(0.55, 1.7, 10), new T.MeshLambertMaterial({ color: 0x3b4a5c, flatShading: true })); robe.position.y = 0.85; g.add(robe);
    const chest = new T.Mesh(new T.CylinderGeometry(0.22, 0.3, 0.5, 8), new T.MeshLambertMaterial({ color: 0x4a5c70, flatShading: true })); chest.position.y = 1.6; g.add(chest);
    const head = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), new T.MeshLambertMaterial({ color: 0xc9a27e, flatShading: true })); head.position.y = 1.98; g.add(head);
    const hood = new T.Mesh(new T.ConeGeometry(0.29, 0.55, 10), new T.MeshLambertMaterial({ color: 0x2c3846, flatShading: true })); hood.position.y = 2.17; g.add(hood);
    const beard = new T.Mesh(new T.ConeGeometry(0.13, 0.3, 7), new T.MeshLambertMaterial({ color: 0xd9d2c4, flatShading: true })); beard.rotation.x = Math.PI; beard.position.set(0, 1.78, 0.14); g.add(beard);
    const staff = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 2.3, 6), new T.MeshLambertMaterial({ color: 0x6b4a33 })); staff.position.set(0.45, 1.15, 0.15); g.add(staff);
    const arm = new T.Mesh(new T.BoxGeometry(0.1, 0.55, 0.1), new T.MeshLambertMaterial({ color: 0x3b4a5c })); arm.position.set(-0.32, 1.45, 0.22); arm.rotation.x = -0.9; g.add(arm);
    const lamp = new T.Group(); lamp.position.set(-0.36, 1.18, 0.5); g.add(lamp);
    const frame = new T.Mesh(new T.BoxGeometry(0.2, 0.26, 0.2), new T.MeshLambertMaterial({ color: 0x8a7a50, emissive: 0x3a2a08 })); lamp.add(frame);
    const F = FX(); const glow = F ? F.glow(0xffd58a, 1.2, 0.9) : null; if (glow) { glow.renderOrder = 995; lamp.add(glow); }
    const pt = new T.PointLight(0xffd58a, 1.1, 9, 1.8); lamp.add(pt);
    g.visible = false;
    S.far = { g, lamp, glow, pt, base: V(), t: 0, sparks: 0 };
  }
  function farAt(x, z, y, puff) {
    const f = S.far; if (!f) return; f.base.copy(W(x, z, y)); f.g.position.copy(f.base); f.g.visible = true;
    if (puff) try { const F = FX(); F.wave(f.base.clone().add(V(0, 0.1, 0)), 0xffd58a, 3, 0.6); F.spark(0xffd58a, f.base.clone().add(V(0, 1, 0)), V(0, 2, 0), 16, 0.4, 1, 0.5, 1); } catch (e) {}
  }
  function farTick(dt, now) {
    const f = S.far; if (!f || !f.g.visible) return; f.t += dt;
    f.g.position.y = f.base.y + Math.sin(now * 1.6) * 0.03;
    const dx = pl.pos.x - f.g.position.x, dz = pl.pos.z - f.g.position.z; if (Math.hypot(dx, dz) < 14) { const want = Math.atan2(dx, dz); let d = want - f.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.g.rotation.y += d * Math.min(1, dt * 3); }
    if (f.glow) { const k = 1 + 0.12 * Math.sin(now * 5) + Math.min(0.8, f.sparks * 0.25); f.glow.scale.setScalar(1.2 * k); }
  }

  /* ---------- capullo de sombra en la Grieta (el primer ser liberado) ---------- */
  function buildCocoon() {
    const F = FX(), g = new T.Group(); g.position.copy(W(0, -8, -5)); scene.add(g);
    const shell = new T.Mesh(new T.SphereGeometry(0.75, 12, 10), new T.MeshLambertMaterial({ color: 0x221830, emissive: 0x12081e, flatShading: true })); shell.scale.set(1, 1.3, 1); shell.position.y = 0.9; g.add(shell);
    const inner = F ? F.glow(0xffe9b0, 1.2, 0) : null; if (inner) { inner.position.y = 0.95; inner.renderOrder = 995; g.add(inner); }
    const being = new T.Group(); being.visible = false; g.add(being);
    if (F) { const core = F.glow(0xfff2c8, 0.9, 1); core.renderOrder = 996; being.add(core); [-1, 1].forEach(s => { const w = F.glow(0xbfefff, 0.6, 0.8); w.position.set(0.35 * s, 0.1, 0); w.scale.set(0.7, 0.35, 1); w.renderOrder = 996; being.add(w); }); }
    S.cocoon = { g, shell, inner, being, st: 'closed', t: 0 };
  }
  function cocoonTick(dt, now) {
    const c = S.cocoon; if (!c) return; c.t += dt; const F = FX();
    const lit = FA() && FA().lit();
    if (c.st === 'closed') { c.shell.scale.set(1 + Math.sin(now * 1.5) * 0.03, 1.3, 1); if (c.inner) c.inner.material.opacity = lit ? 0.4 + 0.3 * Math.sin(now * 3) : 0.08; }
    if (c.st === 'open') {
      c.shell.scale.multiplyScalar(Math.max(0, 1 - dt * 2)); if (c.shell.scale.x < 0.05) c.shell.visible = false;
      c.being.visible = true; c.being.position.set(Math.sin(now * 1.3) * 0.5, 1.4 + Math.sin(now * 2.1) * 0.25 + Math.min(1.5, c.t * 0.6), Math.cos(now * 1.1) * 0.4);
      c.being.children.forEach((w, i) => { if (i) w.material.opacity = 0.6 + 0.3 * Math.sin(now * 14 + i); });
      if (Math.random() < dt * 8 && F) F.spark(0xfff2c8, c.g.position.clone().add(c.being.position), V(0, 0.6, 0), 1, 0.2, 0.9, -0.2, 0.3);
    }
  }
  function cocoonReset() { const c = S.cocoon; if (!c) return; c.st = 'closed'; c.t = 0; c.shell.visible = true; c.shell.scale.set(1, 1.3, 1); c.being.visible = false; }

  /* ---------- un haz de luz donde ir ---------- */
  function buildBeacon() {
    const m = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 34, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    m.visible = false; m.renderOrder = 992; scene.add(m); S.beacon = m;
  }

  /* ---------- el aire duerme hasta el faro (solo dentro de la historia) ---------- */
  function lockAir() { const A = AI(); if (!A || (FA() && FA().lit())) return; if (S.aireWas === null) S.aireWas = A.SV.got; A.SV.got = false; }
  function unlockAir() { const A = AI(); if (A && S.aireWas !== null) { A.SV.got = S.aireWas || A.SV.got; S.aireWas = null; try { localStorage.setItem('hm-aire', JSON.stringify(A.SV)); } catch (e) {} } }
  // si una recarga dejó guardado el aire dormido, se despierta (solo la historia lo duerme, y solo mientras juegas)
  try { const A = AI(); if (A && A.SV.got === false) { A.SV.got = true; localStorage.setItem('hm-aire', JSON.stringify(A.SV)); } } catch (e) {}

  /* ---------- los pasos ---------- */
  function ensure() { const m = M(); if (!m) return false; m.build(); if (!S.far) buildFarero(); if (!S.cocoon) buildCocoon(); if (!S.beacon) buildBeacon(); return true; }
  function putKid(x, z, y, face) { M().place({ x, z, y, face }); }
  function setBeat(b) {
    SV.beat = b; save(); S.said = {}; S.seq++;
    const m = M(), F = FA();
    S.goal = null; objEl.style.display = 'none';
    if (b === 0) {
      lockAir(); farAt(20, 9, 0.4); S.far.g.visible = false;
      putKid(20, 2.4, 0.8, Math.PI);
      showCard(['Antes, el mundo hablaba con luces: pantallas, antenas, cables.', 'Un día las luces se apagaron, y la sombra subió desde la Grieta.', 'Un niño y un cachorro de lobo llegaron al templo buscando refugio.'], () => {
        const seq = S.seq;
        dlg([['', 'El altar brilla apagado, como si llamara.']], () => {
          if (seq !== S.seq) return;
          try { const X = FX(), a = m.P.altar.clone(); X.wave(a, 0x5a2a8a, 9, 1.2); X.spark(0x3a1a5a, a, V(0, 3, 0), 40, 0.6, 1.4, -0.5, 2); X.hum && X.tone(70, 1.2, 'sawtooth', 0.05); } catch (e) {}
          setTimeout(() => {
            if (seq !== S.seq) return;
            farAt(20, 9, 0.4, true);
            try { const X = FX(); X.wave(S.far.base.clone().add(V(0, 1, 0)), 0xffd58a, 12, 1.4); X.chord([392, 494, 587], 1, 0.04); } catch (e) {}
            dlg([['Farero', '¡Atrás, sombra! Este niño no es tuyo.'], ['', 'La sombra se metió en el niño. Ahora es mitad luz y mitad sombra.'], ['Farero', 'Tranquilo, pequeño. Duerme. Te llevaré abajo, donde la sombra no llega.']], () => { if (seq === S.seq) showCard(['…'], () => { if (seq === S.seq) setBeat(1); }); });
          }, 1400);
        });
      });
    } else if (b === 1) {
      lockAir(); S.far.g.visible = false; putKid(0, -6, -5, 0);
      try { self.HM_QUIENX && HM_QUIENX.setWho('juntos'); } catch (e) {}
      dlg([['Farero', '(desde arriba) Despierta. Estás en la Grieta. Sube con tu lobo: júntense y salten.']]);
      setGoal('Sal de la Grieta: toca ✦ Juntos junto al lobo para el trampolín (o trepa las rocas)', W(2.6, -22, -5));
    } else if (b === 2) {
      lockAir(); farAt(10.8, 10, 0);
      setGoal('Habla con el Farero junto al templo (acércate)', S.far.base.clone());
    } else if (b === 3) {
      lockAir(); farAt(10.8, 10, 0);
      setGoal('Sube a las Cumbres (al norte) y enciende el faro · purifica las sombras con el lobo cerca', m.P.faro.clone());
    } else if (b === 4) {
      unlockAir(); farAt(-39.5, -51.5, 16, true);
      dlg([['Farero', '¡Lo lograron! Miren cómo vuelve el color a las Cumbres.'], ['Farero', 'La chispa del faro… dénmela. Mi lámpara la cuidará, como cuido todas.']], () => {
        try { const X = FX(), f = S.far; for (let i = 0; i < 6; i++) setTimeout(() => X.ray(m.P.lamp.clone(), f.lamp.getWorldPosition(V()), 0xffe9b0, 0.08, 0.5), i * 160); f.sparks = (f.sparks || 0) + 1; X.chord([523, 659], 0.6, 0.04); } catch (e) {}
        dlg([['', 'La chispa entra en la lámpara del Farero. La llama crece.'], ['Farero', 'Bien. Ahora vuelvan a la Grieta: algo despertó allá abajo.']], () => { S.said.g4 = 1; setGoal('Vuelve a la Grieta (desde la cumbre puedes planear)', W(0, -8, -5)); });
      });
    } else if (b === 5) {
      unlockAir(); farAt(-7, -6, 0, true);
      setGoal('Baja al fondo de la Grieta, junto al capullo que brilla', W(0, -8, -5));
    } else if (b === 6) {
      unlockAir(); objEl.style.display = 'none';
    }
    if (S.goal) objEl.style.display = 'block';
  }
  function next() { if (SV.beat < 6) setBeat(SV.beat + 1); }
  function start(fresh) {
    if (!CFG.on) { say('📖 La historia está apagada · enciéndela en 🎯'); return; }
    const m = M(); if (!m) return; if (!m.CFG.on) { m.CFG.on = true; }
    m.go(); if (!ensure()) return; S.on = true;
    if (fresh || SV.beat < 0 || SV.beat >= 6) {
      try { if (FA()) FA().reset(); if (self.HM_ESPIRITU) { HM_ESPIRITU.SV.lv = 0; localStorage.setItem('hm-espiritu', JSON.stringify(HM_ESPIRITU.SV)); } } catch (e) {}
      cocoonReset(); setBeat(0);
    } else { const b = SV.beat; if (b === 4 && !(FA() && FA().lit())) setBeat(3); else setBeat(b); }
  }
  function exit() { S.on = false; unlockAir(); objEl.style.display = 'none'; dlgEl.style.display = 'none'; S.dq.length = 0; S.cur = null; if (S.beacon) S.beacon.visible = false; card.classList.remove('on'); say('📖 Saliste de la historia · puedes seguir después desde 🗺'); }
  function onFaro() { if (S.on && SV.beat === 3) setBeat(4); }

  /* ---------- cada cuadro: revisar objetivos ---------- */
  function beatTick(dt, now) {
    const m = M(), b = SV.beat;
    if (b === 1) {
      const out = pl.ground && pl.pos.y > m.LY - 0.3 && !wolfOn();
      S.outT = out ? S.outT + dt : 0;
      if (!S.said.out && S.outT > 0.4) { S.said.out = 1; dlg([['Farero', 'Bien hecho. Ahora prueba esto: toca ⇄ para manejar al lobo.']]); setGoal('Toca ⇄ para manejar al lobo un momento'); }
      if (S.said.out && !S.said.sw && wolfOn()) { S.said.sw = 1; setGoal('Muévete con el lobo y toca ⇄ otra vez para volver al niño'); }
      if (S.said.sw && !wolfOn()) { S.said.back = (S.said.back || 0) + dt; if (S.said.back > 0.5) setBeat(2); }
    } else if (b === 2) {
      if (!S.said.talk && !wolfOn() && pl.pos.distanceTo(S.far.g.position) < 3.6) {
        S.said.talk = 1;
        dlg([['Farero', 'Soy el Farero. Cuido las pocas luces que quedan.'], ['Farero', 'La sombra tomó las Cumbres de antenas, al norte. Allá arriba hay un faro apagado y una guardiana que lo cuida.'],
          ['Farero', 'Ustedes dos juntos tienen luz. Purifiquen la sombra y enciendan ese faro.'], ['Farero', 'Y cada chispa que encuentren, tráiganmela. En mi lámpara nada se pierde.']], () => setBeat(3));
      }
    } else if (b === 4) {
      const lx = pl.pos.x - m.MX, lz = pl.pos.z - m.MZ;
      if (S.said.g4 && Math.abs(lx) < 7 && Math.abs(lz) < 40 && pl.pos.y < m.LY + 3) setBeat(5);
    } else if (b === 5) {
      const c = S.cocoon, cp = c.g.position;
      if (c.st === 'closed' && Math.hypot(pl.pos.x - cp.x, pl.pos.z - cp.z) < 3.2 && pl.pos.y < m.LY - 3) {
        c.st = 'open'; c.t = 0;
        try { const X = FX(); X.wave(cp.clone().add(V(0, 1, 0)), 0xfff2c8, 6, 1); X.chord([659, 784, 988, 1319], 1.4, 0.045, 0.1); } catch (e) {}
        dlg([['', 'El capullo se abre. Adentro dormía un ser pequeño, hecho de luz.'], ['Ser de luz', 'Gracias… la sombra me tenía dormido desde que se apagaron las antenas.'],
          ['Ser de luz', 'Toma. Es la primera cuenta de tu collar. Cada faro que enciendas despertará a otro como yo.']], () => {
          COLLAR.add(); say('📿 Primera cuenta del collar', '#ffe9a8');
          try { const X = FX(); X.spark(0xffe9a8, pl.pos.clone().add(V(0, 1.2, 0)), V(0, 2, 0), 20, 0.4, 1.2, 0.5, 1); } catch (e) {}
          dlg([['Farero', '(desde arriba) Una cuenta… guárdala bien. Las chispas, en cambio, guárdenlas conmigo.']], () => {
            setBeat(6);
            showCard(['Fin de la primera parte.', 'Quedan otros faros apagados: los Lagos, el Bosque de raíces, la Fábrica.', 'Y el Farero sigue juntando chispas.'], () => {});
          });
        });
      }
    }
    // el haz donde ir
    const bc = S.beacon; if (bc) { const g = S.goal && S.goal.where; bc.visible = !!g && !S.cur; if (g) { bc.position.set(g.x, g.y + 17, g.z); bc.material.opacity = 0.12 + 0.05 * Math.sin(now * 2.4); } }
  }

  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      if (S.cur) { S.dT -= dt; if (S.dT <= 0) nextLine(); }
      if (!S.on || !CFG.on) return;
      const m = M(); if (!m || !m.S.built) return;
      if (!inLab() || !m.S.here) { objEl.style.display = 'none'; if (S.beacon) S.beacon.visible = false; return; }
      if (S.goal) objEl.style.display = 'block';
      if (SV.beat >= 0 && SV.beat < 4) lockAir();
      farTick(dt, now); cocoonTick(dt, now); beatTick(dt, now);
    } catch (e) { if (!S.err) { S.err = 1; console.error('Historia1', e); } }
  };

  try { const Z = self.HM_ZONAS_EXTRA; if (Z && CFG.on) Z.unshift(['📖 Primera parte (historia)', () => start(false)]); } catch (e) {}
  try {
    if (self.HM_SALA && HM_SALA.S) (HM_SALA.S.extra || (HM_SALA.S.extra = [])).push({
      html: () => '<h4 style="margin-top:12px">📖 Primera parte (historia)</h4><div class="r"><span>Historia con el Farero</span>' +
        `<button type="button" data-hi="1" class="${CFG.on ? 'on' : ''}">Encendida</button><button type="button" data-hi="0" class="${CFG.on ? '' : 'on'}">Apagada</button></div>` +
        (CFG.on ? `<div class="r"><span>Paso ${Math.max(0, SV.beat)} de 6</span><button type="button" data-hgo="new">Empezar de nuevo</button><button type="button" data-hgo="next">Saltar al siguiente paso</button><button type="button" data-hgo="exit">Salir de la historia</button></div>` : ''),
      click: b => {
        if (b.dataset.hi !== undefined) { CFG.on = b.dataset.hi === '1'; try { localStorage.setItem('hm-hist', CFG.on ? '1' : '0'); } catch (e) {} if (!CFG.on && S.on) exit(); const Z = self.HM_ZONAS_EXTRA; if (Z) { const i = Z.findIndex(z => z[0].startsWith('📖')); if (CFG.on && i < 0) Z.unshift(['📖 Primera parte (historia)', () => start(false)]); if (!CFG.on && i >= 0) Z.splice(i, 1); } return true; }
        if (b.dataset.hgo === 'new') { start(true); return true; }
        if (b.dataset.hgo === 'next') { if (!S.on) start(false); S.dq.length = 0; S.cur = null; dlgEl.style.display = 'none'; card.classList.remove('on'); if (SV.beat === 3 && FA() && !FA().lit()) { FA().light(); } else next(); return true; }
        if (b.dataset.hgo === 'exit') { exit(); return true; }
        return false;
      }
    });
  } catch (e) {}

  self.HM_HIST1 = { S, SV, CFG, start, next, exit, onFaro, dlg, setBeat, COLLAR };
})();
} catch (e) { console.error('59-historia1', e); }
