try {   // Movilidad · Mejora 1: marcha y carrera vivas (16 dic 2026)
/* Se suma encima de la marcha natural (17), del motor (17b) y de las físicas (35d); no reemplaza nada.
   1. Cambio de marcha gradual: caminar → trotar → correr se mezcla en ~0,8 s (antes ~0,35 s: el cambio se notaba de golpe).
      17 lee self.HM_GAITK (6 = como antes).
   2. Arrancar y parar sin cortes: la mezcla entre la pose de quieto y la de andar dura 0,32 s (antes 0,2; HM_MOTOR.blendT).
   3. Anticipación al girar: la cabeza y después el pecho miran hacia donde vas a ir ANTES de que el cuerpo gire
      (como una persona: primero mira, después dobla). Usa la dirección del stick, no la del cuerpo.
   4. Nada se repite igual: en cada paso cambian un poco el largo del braceo, la inclinación de la cabeza y del tronco
      y el ancho de los hombros (variaciones chicas que se mezclan suave de un paso a otro). Cada personaje tiene además
      un «lado preferido» leve, como las personas reales.
   5. Recuperar el aire: después de correr (más de ~2 s), al detenerse respira más hondo, los hombros suben y bajan y el
      tronco queda un poco adelante unos segundos; se apaga solo. Más fuerte mientras más rato corriste.
   6. Peso al frenar: si frena desde la carrera, el tronco sigue un poco hacia adelante y vuelve (seguimiento), en vez de
      quedar parado en seco.
   Todo se ajusta en 🎯 («🚶 Marcha viva»): encendida/apagada y cuánta variación. Se guarda en hm-marcha3.
   self.HM_MARCHA3 = { CFG, S, save } · self.HM_DBGX() para las pruebas automáticas. */
if (self.HM_PISTA) (() => {
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
  const CFG = Object.assign({ on: true, vari: 0.6 }, (() => { try { return JSON.parse(localStorage.getItem('hm-marcha3') || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('hm-marcha3', JSON.stringify(CFG)); } catch (e) {} apply(); };
  const S = { runT: 0, rec: 0, recMax: 0, look: 0, lookC: 0, cyc: -1, V0: null, V1: null, side: Math.random() < 0.5 ? -1 : 1, brake: 0, brakeV: 0, prevHs: 0, inp: null };
  self.HM_DBGX = () => ({ pl, AN, PETS, model, boxes, P, cam });   // para las pruebas automáticas

  /* ---- 1 y 2: velocidad de los cambios ---- */
  function apply() {
    self.HM_GAITK = CFG.on ? 2.6 : 6;
    try { if (self.HM_MOTOR) HM_MOTOR.blendT = CFG.on ? 0.32 : 0.2; } catch (e) {}
  }
  apply(); setTimeout(apply, 1500);

  /* ---- la dirección que pide el stick (para mirar antes de girar) ---- */
  { const prev = self.HM_INPUT; self.HM_INPUT = r => { const o = prev ? prev(r) : r; S.inp = o; return o; }; }
  function wishYaw() {
    const i = S.inp; if (!i) return null; const m = Math.hypot(i.x || 0, i.y || 0); if (m < 0.2) return null;
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    return Math.atan2(rx * i.x + fx * i.y, rz * i.x + fz * i.y);
  }
  const rnd = () => ({ arm: 1 + (Math.random() * 2 - 1) * 0.12, head: (Math.random() * 2 - 1) * 0.05, lean: (Math.random() * 2 - 1) * 0.035, twist: (Math.random() * 2 - 1) * 0.05, sh: (Math.random() * 2 - 1) * 0.04 });

  /* ---- 3 a 6: se suman a la pose antes de los resortes (HM_POSE) ---- */
  function pose(q, s, hs, dt) {
    if (!CFG.on || !(dt > 0) || self.HM_POSE_LOCK) return;
    if (self.HM_QUIEN === 'lobo') return;
    const moving = s === 'run' && pl.ground, r = AN.run || 0;
    // 3. mirar antes de girar
    const wy = moving || s === 'idle' ? wishYaw() : null;
    let d = 0; if (wy !== null) { d = wy - pl.face; d = Math.atan2(Math.sin(d), Math.cos(d)); }
    S.look = lerp(S.look, cl(d, -1.3, 1.3), 1 - Math.exp(-dt * 9));          // la cabeza llega rápido
    S.lookC = lerp(S.lookC, cl(d, -1, 1), 1 - Math.exp(-dt * 4.5));          // el pecho la sigue con retraso
    const lk = Math.abs(S.look) > 0.12 ? S.look : S.look * Math.abs(S.look) / 0.12;   // los giros chicos no se notan (no tiembla)
    q.hdY += cl(lk * 0.55, -0.6, 0.6); q.spY += cl(S.lookC * 0.16 * (1 - 0.5 * r), -0.2, 0.2);
    if (Math.abs(lk) > 0.3) q.hdZ += -0.06 * Math.sign(lk) * Math.min(1, Math.abs(lk));   // ladea apenas la cabeza hacia el giro
    // 4. variaciones por paso
    const V = CFG.vari;
    if (moving && V > 0.01) {
      const c = Math.floor((AN.phase || 0) / (Math.PI * 2));
      if (c !== S.cyc) { S.cyc = c; S.V0 = S.V1 || rnd(); S.V1 = rnd(); }
      const u = sm((((AN.phase || 0) / (Math.PI * 2)) % 1 + 1) % 1), A = S.V0, B = S.V1, mix = k => lerp(A[k], B[k], u);
      const aK = lerp(1, mix('arm'), V);
      for (const k of ['shL', 'shR']) if (k in q) q[k] *= aK;
      q.hdZ += (mix('head') + 0.02 * S.side) * V; q.spX += mix('lean') * V * (0.5 + 0.5 * r); q.spY += (mix('twist') + 0.015 * S.side) * V;
      q.cvL = (q.cvL || 0) + mix('sh') * V; q.cvR = (q.cvR || 0) - mix('sh') * V;
    }
    // 5. recuperar el aire
    if (moving && r > 0.55) { S.runT += dt; } else if (moving) S.runT = Math.max(0, S.runT - dt * 0.5);
    if (s === 'idle' && S.runT > 2) { S.recMax = cl((S.runT - 2) / 10, 0.25, 1); S.rec = 1; S.runT = 0; }
    if (s !== 'idle') { if (S.rec > 0 && moving) S.rec = Math.max(0, S.rec - dt * 1.5); }
    else S.rec = Math.max(0, S.rec - dt / (3 + 3 * S.recMax));
    if (S.rec > 0 && s === 'idle') {
      const k = sm(S.rec) * S.recMax, br = Math.sin(performance.now() / 1000 * lerp(3.2, 5.5, k));
      q.breath = Math.max(q.breath || 0, br * 1.6 * k); q.shrug = (q.shrug || 0) + 0.018 * k * (0.5 + 0.5 * br);
      q.spX += 0.12 * k; q.hdX += 0.05 * k - 0.04 * k * br; q.knL += 0.08 * k; q.knR += 0.08 * k;
    }
    // 6. peso al frenar: el tronco sigue hacia adelante y vuelve (resorte)
    const dec = (S.prevHs - hs) / dt; S.prevHs = hs;
    if (pl.ground && dec > 4 && S.prevHs + dec * dt > 2.5) S.brakeV += cl(dec * 0.012, 0, 0.6) * dt * 30;
    S.brakeV += (-90 * S.brake - 11 * S.brakeV) * dt; S.brake = cl(S.brake + S.brakeV * dt, -0.15, 0.35);
    if (Math.abs(S.brake) > 0.002) { q.spX += S.brake; q.hdX -= S.brake * 0.6; q.shL = (q.shL || 0) - S.brake * 0.8; q.shR = (q.shR || 0) - S.brake * 0.8; }
  }
  { const hp = self.HM_POSE; self.HM_POSE = function (q, s, hs, dt, now) { if (hp) hp.apply(this, arguments); try { pose(q, s, hs, dt, now); } catch (e) {} }; }

  /* ---- en el panel 🎯 ---- */
  const VAR = [[0, 'Nada'], [0.35, 'Poca'], [0.6, 'Media'], [1, 'Mucha']];
  try {
    if (self.HM_SALA && HM_SALA.S) (HM_SALA.S.extra || (HM_SALA.S.extra = [])).push({
      html: () => { const vv = VAR.reduce((b, x) => Math.abs(x[0] - CFG.vari) < Math.abs(b[0] - CFG.vari) ? x : b)[0];
        return '<h4 style="margin-top:12px">🚶 Marcha viva</h4>' +
          '<div class="r"><span>Encendida</span>' + [[1, 'Sí'], [0, 'No']].map(([v, n]) => `<button type="button" data-mv="${v}" class="${(CFG.on ? 1 : 0) === v ? 'on' : ''}">${n}</button>`).join('') + '</div>' +
          '<div class="r"><span>Variación</span>' + VAR.map(([v, n]) => `<button type="button" data-mvv="${v}" class="${vv === v ? 'on' : ''}">${n}</button>`).join('') + '</div>'; },
      click: b => { if (b.dataset.mv !== undefined) { CFG.on = b.dataset.mv === '1'; save(); return true; } if (b.dataset.mvv !== undefined) { CFG.vari = +b.dataset.mvv; save(); return true; } return false; }
    });
  } catch (e) {}
  self.HM_MARCHA3 = { CFG, S, save };
})();
} catch (e) { console.error('Marcha viva', e); }
