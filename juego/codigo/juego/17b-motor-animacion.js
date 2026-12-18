/* ---------- Motor de animación v1 (Tanda 1 del plan de animación) ----------
   Va encima de animate() (17), después de que la pose se aplicó con resortes. Todo se puede apagar para comparar
   (HM_MOTOR.on = false, o el interruptor «Antes / después» del Laboratorio).
   1. Pies anclados: mientras un pie está apoyado (AN.stance de gait), su tobillo queda clavado en el suelo y la pierna
      se resuelve con IK (muslo y rodilla). Sin esto el resorte de la pierna llega tarde y el pie patina. Entra y sale suave.
   2. Mirada estable: al correr y saltar la cabeza compensa la inclinación del cuerpo y el rebote (como un animal o un atleta).
   3. Transiciones sin cortes: cuando cambia el estado, la diferencia entre la pose de antes y la nueva se reparte en ~0,2 s
      (inercialización) en vez de saltar, también al empezar y terminar rodadas, volteretas y animaciones del Creator.
   4. Medición: HM_MOTOR.stats() da cuánto patinan los pies y cuántos saltos bruscos hubo (para el Laboratorio y las pruebas). */
const MOTOR = (() => {
  const M = { on: true, lock: true, gaze: true, blend: true, loose: true, gazeK: 0.45, blendT: 0.2, looseG: 0.5 };
  try { const v = localStorage.getItem('hm-motor'); if (v === '0') M.on = false; } catch (e) {}
  const legs = [legL, legR], LOCK = [{ w: 0, p: new V3(), on: false }, { w: 0, p: new V3(), on: false }];
  const _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _d = new V3();
  const ST = { slide: 0, slideN: 0, pops: 0, frames: 0 };
  const LOCK_STATES = { walk: 1, run: 1, jog: 1 };                       // solo andando: quieto los pies ya están firmes (y al girar en el lugar no deben quedar clavados)

  /* ---- IK de pierna por CCD: rodilla (bisagra en x, 0–2,6 rad) y cadera (giro libre) ---- */
  const _t = new V3(), _qa = new THREE.Quaternion(), _e1 = new V3(), _e2 = new V3(), _pw = new V3(), _qd = new THREE.Quaternion(), _qp = new THREE.Quaternion();
  function ccd(L, target) {
    for (let it = 0; it < 6; it++) {
      // rodilla: en su espacio, girar sobre x para acercar el tobillo al objetivo
      L.hip.updateMatrixWorld(true);
      L.an.getWorldPosition(_e1); L.kn.worldToLocal(_e1); _e2.copy(target); L.kn.worldToLocal(_e2);
      const a1 = Math.atan2(_e1.z, -_e1.y), a2 = Math.atan2(_e2.z, -_e2.y);
      L.kn.rotation.x = clamp(L.kn.rotation.x - (a2 - a1), 0.02, 2.6);
      // cadera: girar todo para que el tobillo apunte al objetivo (en el espacio de la pelvis)
      L.hip.updateMatrixWorld(true);
      L.hip.getWorldPosition(_pw); L.an.getWorldPosition(_e1);
      _e1.sub(_pw).normalize(); _e2.copy(target).sub(_pw).normalize();
      _qd.setFromUnitVectors(_e1, _e2); L.hip.parent.getWorldQuaternion(_qp);
      const qd = _qp.clone().invert().multiply(_qd).multiply(_qp);       // el giro del mundo, llevado al espacio del padre
      L.hip.quaternion.premultiply(qd);
      L.hip.updateMatrixWorld(true); L.an.getWorldPosition(_e1);
      if (_e1.distanceToSquared(target) < 1e-6) break;
    }
  }
  /* ---- contacto con histéresis: el apoyo del ciclo (AN.stance) parpadea un cuadro en los bordes; un pie suelta solo
     si deja de apoyar 2 cuadros seguidos o sube más de 4 cm sobre donde pisó ---- */
  const CT = [{ c: false, off: 0, y: 0 }, { c: false, off: 0, y: 0 }];
  function contact(s) {
    for (let i = 0; i < 2; i++) {
      const C = CT[i], raw = pl.ground && !!AN.stance[i] && LOCK_STATES[s] !== undefined; legs[i].an.getWorldPosition(_a);
      if (raw) { if (!C.c) C.y = _a.y; C.c = true; C.off = 0; }
      else if (C.c) { C.off++; if (C.off >= 2 || _a.y - C.y > 0.04 || !pl.ground || LOCK_STATES[s] === undefined) C.c = false; }
    }
  }
  /* ---- 1. pies anclados ---- */
  function footLock(dt, s) {
    const can = M.lock && pl.ground && LOCK_STATES[s] !== undefined && !(AN.flipT > 0) && !(AN.sideT > 0) && !AN.atk;
    for (let i = 0; i < 2; i++) {
      const L = legs[i], K = LOCK[i], st = can && CT[i].c;
      L.an.getWorldPosition(_a);
      if (st && !K.on) { K.on = true; K.p.copy(_a); K.w = 1; }           // tocó el suelo: aquí queda (de inmediato: el pie ya está ahí)
      if (!st) K.on = false;
      K.w = clamp(K.w + (K.on ? dt / 0.06 : -dt / 0.1), 0, 1);            // se suelta suave al despegar
      if (K.w <= 0) continue;
      if (_d.set(_a.x - K.p.x, 0, _a.z - K.p.z).length() > 0.35) { K.on = false; K.w = 0; continue; }   // giro brusco o teletransporte: soltar
      // objetivo: el tobillo en el punto anclado (x, z) a la altura que ya tiene. IK por CCD en 3D (cadera libre + rodilla bisagra),
      // así también resuelve el giro de la pelvis y las puntas hacia afuera; el pie conserva su ángulo en el mundo.
      const w = smooth(K.w);
      _t.set(lerp(_a.x, K.p.x, w), _a.y, lerp(_a.z, K.p.z, w));
      L.an.getWorldQuaternion(_qa);
      ccd(L, _t);
      L.an.parent.getWorldQuaternion(_q2); L.an.quaternion.copy(_q2.invert().multiply(_qa));
      if (M.debug) { L.hip.updateMatrixWorld(true); L.an.getWorldPosition(_d); K.err = Math.hypot(_d.x - K.p.x, _d.z - K.p.z); }
    }
  }

  /* ---- 2. mirada estable ---- */
  function gaze(dt, s) {
    const k = M.gaze && (s === 'run' || s === 'walk' || s === 'jog' || s === 'air' || s === 'skid') && !(AN.flipT > 0) && !AN.atkFlip && !(AN.sideT > 0) ? M.gazeK : 0;
    M._gk = lerp(M._gk || 0, k, 1 - Math.exp(-dt * 6)); if (M._gk < 0.01) return;
    head.updateMatrixWorld(true); head.getWorldQuaternion(_q); _d.set(0, 0, 1).applyQuaternion(_q);
    const pitch = Math.asin(clamp(-_d.y, -1, 1)) - (AN.lkX || 0) * 0.6;   // lo que la cabeza mira hacia abajo (sin contar cuando mira algo a propósito)
    head.rotation.x -= clamp(pitch, -0.6, 0.6) * M._gk;
    const roll = Math.asin(clamp(new V3(1, 0, 0).applyQuaternion(_q).y, -1, 1));   // y endereza la cabeza si el cuerpo se ladea
    head.rotation.z -= clamp(roll, -0.4, 0.4) * M._gk * 0.6;
  }

  /* ---- 3. transiciones sin cortes (inercialización) ---- */
  const BONES = () => [root, pelvis, spine, spine2, chest, neck, head, armL.sh, armL.el, armL.wr, armR.sh, armR.el, armR.wr, legL.hip, legL.kn, legL.an, legR.hip, legR.kn, legR.an];
  let LIST = null, prevQ = null, offQ = null, offT = 0, lastS = '', prevPos = null, offP = null;
  function snapshot() { if (!LIST) LIST = BONES(); return LIST.map(b => b.quaternion.clone()); }
  function inertia(dt, s) {
    if (!LIST) LIST = BONES();
    const changed = s !== lastS || (AN.flipT > 0) !== !!M._flip || !!AN.atk !== !!M._atk || (AN.sideT > 0) !== !!M._side;
    M._flip = AN.flipT > 0; M._atk = !!AN.atk; M._side = AN.sideT > 0; lastS = s;
    if (M.blend && changed && prevQ) {                                    // la pose del cuadro anterior → diferencia con la nueva
      offQ = LIST.map((b, i) => _q2.copy(b.quaternion).invert().premultiply(prevQ[i]).clone());   // off = prev · nueva⁻¹
      offP = prevPos ? prevPos.clone().sub(root.position) : null; offT = M.blendT;
      if (offQ.some(q => 2 * Math.acos(Math.min(1, Math.abs(q.w))) > 0.25)) ST.pops++;
    }
    if (offQ && offT > 0) {
      const u = offT / M.blendT, k = u * u * (3 - 2 * u);                   // se apaga con curva suave
      LIST.forEach((b, i) => { _q.identity().slerp(offQ[i], k); b.quaternion.premultiply(_q); });
      if (offP && offP.length() < 0.6) root.position.addScaledVector(offP, k);
      offT -= dt; if (offT <= 0) { offQ = null; offP = null; }
    }
    prevQ = LIST.map((b, i) => (prevQ && prevQ[i] ? prevQ[i].copy(b.quaternion) : b.quaternion.clone()));
    prevPos = (prevPos || new V3()).copy(root.position);
  }

  /* ---- 5. soltura (Tanda 3.5): el antebrazo y la mano no son rígidos; siguen al hombro con un poco de retraso ----
     Si el hombro acelera hacia adelante, el antebrazo se queda atrás (el codo se abre) y después lo alcanza y pasa de largo
     (se cierra): un resorte por brazo movido por la aceleración del hombro. La mano hace lo mismo un poco más suelta.
     Se apaga en golpes (deben verse secos), al trepar con las manos apoyadas y al esquivar con mano plantada. */
  const LZ = [{ p: 0, w: 0, f: 0, v: 0 }, { p: 0, w: 0, f: 0, v: 0 }], arms = [armL, armR];
  function loose(dt, s) {
    const off = !M.loose || (AN.hard || 0) > 0.2 || AN.atk || s === 'climb' || (s === 'dodge' && AN.plantW > 0) || s === 'wallclimb';
    const G = M.looseG * lerp(1, 0.55, AN.run || 0);
    for (let i = 0; i < 2; i++) {
      const A = arms[i], Z = LZ[i], x = A.sh.rotation.x, w = (x - Z.p) / dt, a = clamp((w - Z.w) / dt, -400, 400);
      Z.p = x; Z.w = w;
      if (off) { Z.f *= 0.8; Z.v = 0; } else {
        const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
        for (let k = 0; k < n; k++) { Z.v += (-150 * Z.f - 12 * Z.v - G * a) * h; Z.f += Z.v * h; }
      }
      const f = clamp(Z.f, -0.25, 0.25);
      A.el.rotation.x = Math.min(-0.02, A.el.rotation.x + f);                     // el codo nunca se dobla al revés
      A.wr.rotation.x += f * 0.7;
    }
  }

  /* ---- medición: cuánto se mueve un pie apoyado (debería ser 0) ---- */
  const MP = [new V3(), new V3()], MS = [false, false];
  function measure(dt, s) {
    ST.frames++;
    for (let i = 0; i < 2; i++) { legs[i].an.getWorldPosition(_a); const st = CT[i].c;
      if (st && MS[i] && dt > 0) { ST.slide += Math.hypot(_a.x - MP[i].x, _a.z - MP[i].z); ST.slideN += dt; }
      MS[i] = st; MP[i].copy(_a); }
  }
  function post(dt, now) {
    if (!(dt > 0)) return; const s = pl.state;
    if (M.on) {
      try { inertia(dt, s); } catch (e) {}
      model.updateMatrixWorld(true); contact(s);
      try { footLock(dt, s); } catch (e) {}
      try { gaze(dt, s); } catch (e) {}
      try { loose(dt, s); } catch (e) {}
    } else { prevQ = null; offQ = null; LOCK[0].w = LOCK[1].w = 0; LOCK[0].on = LOCK[1].on = false; model.updateMatrixWorld(true); contact(s); }
    model.updateMatrixWorld(true); measure(dt, s);
  }
  function setOn(v) { M.on = !!v; try { localStorage.setItem('hm-motor', M.on ? '1' : '0'); } catch (e) {} }
  const stats = () => ({ on: M.on, patina_cm_s: ST.slideN > 0 ? +(ST.slide / ST.slideN * 100).toFixed(2) : 0, cortes: ST.pops, cuadros: ST.frames });
  const reset = () => { ST.slide = ST.slideN = ST.pops = ST.frames = 0; };
  const dbg = () => LOCK.map(k => ({ on: k.on, w: +k.w.toFixed(2), err: +(k.err || 0).toFixed(3), tz: +(k.tz || 0).toFixed(2), ty: +(k.ty || 0).toFixed(2) }));
  return { M, post, setOn, stats, reset, dbg, get on() { return M.on; } };
})();
self.HM_MOTOR = MOTOR;
{ const an0 = animate; animate = function (dt, now) { an0(dt, now); try { MOTOR.post(dt, now); } catch (e) {} }; }
