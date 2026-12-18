try {   // Entrega 6 · Acrobacias nuevas, fluidez y momentos épicos (25 nov 2026)
/* · MORTAL CON GIRO (tornillo): si al hacer un mortal en el aire empujas el stick hacia un lado (o vas muy rápido, o sales del gancho
     con vuelta), el cuerpo gira 360° sobre sí mismo mientras da la vuelta.
   · MORTAL DE PARED: corriendo hacia un muro más alto que lo que se trepa (más de 3,4 m), saltar pegado a él = patada al muro y mortal
     hacia atrás.
   · FLUIDEZ: encadenar parkour sin quedarte quieto (pasar obstáculos, correr por la pared, trepar, columpios, gancho, combos del lobo,
     mortales, saltos precisos) sube un medidor arriba de la pantalla. Con fluidez alta queda una estela de luz detrás; al llegar al
     máximo en medio de una acrobacia, cámara lenta breve (momento épico). Quieto en el suelo, baja.
   · Movimientos nuevos para el Creator (31 lee HM_SLOTX): mortal con giro, mortal de pared, columpio en barra, colgado del gancho,
     impulso del lobo, apoyado en la pared, sentado en el borde. Para grabar su forma original: hacerlos una vez en «Probar mejora».
   self.HM_ACRO para pruebas. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const say = t => { try { flash(t, '#ffd54a'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const X = { tw: null, wf: null, combo: 0, flipPrev: 0, stick: { x: 0, y: 0 }, flu: 0, fluT: 0, epicCd: 0, lastState: '', pjPrev: false, gPrev: false, enPrev: 100, slot: null, T: {} };

  // stick (para el tornillo)
  const prevIn = self.HM_INPUT; self.HM_INPUT = r => { r = prevIn ? prevIn(r) : r; X.stick = { x: r.x || 0, y: r.y || 0 }; return r; };

  /* ---------- mortal de pared: antes del cuadro del juego, si vas a saltar pegado a un muro muy alto ---------- */
  function wallAhead(maxD) {
    const f = V(Math.sin(pl.face), 0, Math.cos(pl.face)); let best = null;
    for (const b of boxes) { if (!b.id || b.temp) continue; if (b.max.y - pl.pos.y < 3.4 || b.min.y > pl.pos.y + 0.6) continue;
      const cx = cl(pl.pos.x, b.min.x, b.max.x), cz = cl(pl.pos.z, b.min.z, b.max.z), dx = cx - pl.pos.x, dz = cz - pl.pos.z, d = Math.hypot(dx, dz); if (d < 0.05 || d > maxD) continue;
      if ((dx * f.x + dz * f.z) / d < 0.75) continue; if (!best || d < best.d) best = { d, b }; }
    return best;
  }
  { const up0 = update; update = function (dt) {
    try {
      if (inLab() && self.HM_QUIEN !== 'lobo' && edge.jump && pl.ground && (pl.state === 'run' || pl.state === 'idle') && Math.hypot(pl.vel.x, pl.vel.z) > 1.5 && !pl.cl && !pl.pj) {
        const W = wallAhead(0.85 + pl.r);
        if (W) { edge.jump = false; const f = V(Math.sin(pl.face), 0, Math.cos(pl.face));
          pl.vel.set(-f.x * 5.2, P.jump * 1.12, -f.z * 5.2); pl.ground = false; pl.jumped = true; pl.trick = true; setState('air', 'Mortal de pared');
          AN.flipDur = 0.62; AN.flipDir = -1; AN.flipT = 1e-4; X.wf = { t: 0, dur: 0.62 }; try { sfx('step', 0.35); puff(pl.pos, 4, 0.6); } catch (e) {} bump(16); }
      }
    } catch (e) {}
    return up0(dt);
  }; }

  /* ---------- después de la pose: el giro del tornillo ---------- */
  const an0 = animate;
  animate = function (dt, now) {
    if (X.ry) { root.rotation.y -= X.ry; X.ry = 0; }   // el juego no vuelve a poner este giro: se quita el del cuadro anterior
    an0(dt, now);
    try {
      const f = AN.flipT || 0;
      if (f > 0 && !(X.flipPrev > 0)) {   // empezó un mortal
        const hs = Math.hypot(pl.vel.x, pl.vel.z), side = Math.abs(X.stick.x) > 0.5;
        if (!X.wf && (side || hs > 8.2 || (self.HM_GANCHO && HM_GANCHO.G.cd > 0.15))) { X.tw = { dir: side ? Math.sign(X.stick.x) : (Math.random() < 0.5 ? -1 : 1) }; say('Mortal con giro'); }
        bump(12);
      }
      if (!(f > 0)) X.tw = null;
      X.flipPrev = f;
      if (X.tw && f > 0) { X.ry = Math.PI * 2 * sm(cl(f, 0, 1)) * X.tw.dir; root.rotation.y += X.ry; }
      if (X.wf) { X.wf.t += dt; if (X.wf.t > X.wf.dur + 0.1 || pl.ground && X.wf.t > 0.2) X.wf = null; }
    } catch (e) {}
  };

  /* ---------- fluidez ---------- */
  const FL = ['climb', 'wallrun', 'wallclimb', 'colgado', 'anclado', 'wallslide'];
  function bump(n) { X.flu = Math.min(100, X.flu + n); X.fluT = 0; if (X.flu >= 95 && X.epicCd <= 0 && !pl.ground) { X.epicCd = 3.5; try { if (typeof slowmo === 'function') slowmo(0.5, 0.42); } catch (e) {} say('¡Fluidez máxima!'); } }
  const css = document.createElement('style');
  css.textContent = '#fluHud{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:70;pointer-events:none;font:700 12px system-ui;color:#fff;text-align:center;opacity:0;transition:opacity .3s}' +
    '#fluHud b{display:block;width:150px;height:6px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:3px}#fluHud i{display:block;height:100%;background:linear-gradient(90deg,#8fe9ff,#ffd54a)}html.hm-lobo #fluHud{display:none}';
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'fluHud'; hud.innerHTML = 'Fluidez<b><i></i></b>'; document.body.appendChild(hud); const hi = hud.querySelector('i');
  // estela de luz
  const NTR = 70, trG = new T.BufferGeometry(), trP = new Float32Array(NTR * 3); trG.setAttribute('position', new T.BufferAttribute(trP, 3));
  const trail = new T.Line(trG, new T.LineBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); trail.frustumCulled = false; scene.add(trail);
  let trInit = false;
  function fluTick(dt) {
    const s = pl.state, hs = Math.hypot(pl.vel.x, pl.vel.z);
    if (s !== X.lastState && FL.includes(s)) bump(14); X.lastState = s;
    const pj = !!pl.pj; if (pj && !X.pjPrev) bump(10); X.pjPrev = pj;
    const gon = !!(self.HM_GANCHO && HM_GANCHO.G.on); if (gon && !X.gPrev) bump(14); X.gPrev = gon;
    const en = self.HM_COMBO ? HM_COMBO.E.en : 100; if (en < X.enPrev - 10) { bump(16); X.combo = 0.6; } X.enPrev = en;
    X.combo = Math.max(0, X.combo - dt);
    X.fluT += dt; X.epicCd = Math.max(0, X.epicCd - dt);
    if (pl.ground && hs < 1 && X.fluT > 0.5) X.flu = Math.max(0, X.flu - dt * 45); else if (pl.ground && X.fluT > 1.2) X.flu = Math.max(0, X.flu - dt * 6);
    hud.style.opacity = X.flu > 3 && inLab() ? 1 : 0; hi.style.width = X.flu + '%';
    // estela
    const p = V(pl.pos.x, pl.pos.y + 1.0 * (model.scale.x || 1), pl.pos.z);
    if (!trInit) { for (let i = 0; i < NTR; i++) trP.set([p.x, p.y, p.z], i * 3); trInit = true; }
    trP.copyWithin(3, 0, (NTR - 1) * 3); trP.set([p.x, p.y, p.z], 0); trG.attributes.position.needsUpdate = true;
    trail.material.opacity += ((X.flu > 40 && self.HM_QUIEN !== 'lobo' ? 0.25 + 0.5 * (X.flu - 40) / 60 : 0) - trail.material.opacity) * Math.min(1, dt * 4);
  }

  /* ---------- movimientos nuevos para el Creator (31) ---------- */
  const DUR = { tornillo: 0.7, paredFlip: 0.65, barra: 1.2, gancho: 1.2, combo: 0.6, apoyado: 3, borde: 3 };
  function active() {   // { movimiento: [peso, u o null] }
    const o = {}, f = AN.flipT || 0;
    if (X.tw && f > 0) o.tornillo = [1, cl(f, 0, 1)];
    if (X.wf) o.paredFlip = [1, cl(X.wf.t / X.wf.dur, 0, 1)];
    if (pl.state === 'colgado') o.barra = [1, null];
    if (self.HM_GANCHO && HM_GANCHO.G.on) o.gancho = [1, null];
    if (X.combo > 0) o.combo = [1, cl(1 - X.combo / 0.6, 0, 1)];
    const B = self.HM_VIDA && HM_VIDA.B; if (B && B.k === 'pared' && B.w > 0) o.apoyado = [sm(B.w), null]; if (B && B.k === 'borde' && B.w > 0) o.borde = [sm(B.w), null];
    return o;
  }
  self.HM_SLOTX = () => self.HM_QUIEN === 'lobo' ? {} : active();
  // el Creator graba la forma original de estos movimientos solo mientras pasan
  function hookAPI() {
    const A = self.HM_CEAPI; if (!A) return;   // sin Creator (17 dic 2026): no hay a quién avisar if (A._acro) return; A._acro = true;
    const o = { setSlot: A.setSlot, does: A.does, liveU: A.liveU };
    A.setSlot = k => { X.slot = k; X.T[k] = 0; return o.setSlot(k); };
    A.does = k => DUR[k] ? false : o.does(k);
    A.liveU = () => { const k = X.slot; if (!DUR[k] || (A.who && A.who() === 'lobo')) return o.liveU(); const a = active()[k]; if (!a) return null; if (a[1] !== null) return a[1]; X.T[k] = (X.T[k] || 0) + 1 / 60; return (X.T[k] / DUR[k]) % 1; };
  }
  hookAPI();

  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => { if (prevF) prevF(dt, now); try { fluTick(dt); } catch (e) {} };
  self.HM_ACRO = { X, bump, active };
})();
} catch (e) { console.error('Acrobacias', e); }
