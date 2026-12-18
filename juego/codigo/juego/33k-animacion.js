try {   // HumanCreator HC10 · animación pro en el juego: caras y parpadeo, momentos de la animación (pasos con sonido, cambiar de cara), pasos automáticos
/* · animx {parp: parpadeo, auto: caras automáticas, pasos: pasos automáticos, vol}
   · En cada animación: C.ev [{t, k: 'pie'|'cara', v, d}] (se disparan al pasar por ese momento) y C.capas [{k, w}] (se suman en 31).
   · Diálogos: la parte puede llevar 'cara' (la pone el personaje que habla, en 33g). */
const HC10 = (() => {
  let PKG = null; try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman') PKG = p; } catch (e) {}
  const X = Object.assign({ parp: true, auto: true, pasos: false, vol: 0.6 }, (PKG && PKG.animx) || {});
  const ST = () => { try { return HM_HC7.dbg().STORY; } catch (e) { return null; } };
  /* ===== cara del niño ===== */
  let KR = null;
  function kidRig() { if (KR || !self.HM_EXPR || typeof EYES === 'undefined' || !EYES.length) return KR; try { KR = HM_EXPR.attach(EYES[0].parent, EYES, { blink: false, eyeK: k => { self.HM_EYEK = k; } }); /* el juego ya parpadea (17); aquí solo se apaga si lo pides */ } catch (e) { console.warn('[cara]', e); } return KR; }
  kidRig();
  const setKid = (v, d) => { const R = kidRig(); if (R) HM_EXPR.set(R, v, d); };
  /* ===== pasos: sonido según el suelo y polvo / agua / nieve ===== */
  function surface(x, z, y) {
    try { if (WORLD.inWater && WORLD.inWater(x, z)) return 'agua'; } catch (e) {}
    try { const v = self.HM_V15 && HM_V15.V; if (v && v.nieve > 0.25) return 'nieve'; } catch (e) {}
    const ter = (() => { try { return self.HM_TER && HM_TER.on ? HM_TER.TER(x, z) : 0; } catch (e) { return 0; } })();
    if (y > ter + 0.12) return 'piedra';
    return 'pasto';
  }
  function noise(dur, type, f, q, vol, f2) {
    const S = ST(), AU = S && S.audio(), c = AU && AU.ctx; if (!c || c.state !== 'running' || !AU.noise) return;
    try { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime; s.buffer = AU.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4; fl.type = type; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur); fl.Q.value = q;
      g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur); s.connect(fl); fl.connect(g); g.connect(AU.fx || AU.master); s.start(t0); s.stop(t0 + dur + 0.05); } catch (e) {}
  }
  function thud(vol, f) { const S = ST(), AU = S && S.audio(), c = AU && AU.ctx; if (!c || c.state !== 'running') return; try { const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 0.5, t0 + 0.07); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.09); o.connect(g); g.connect(AU.fx || AU.master); o.start(t0); o.stop(t0 + 0.1); } catch (e) {} }
  let lastStep = 0;
  function step(who, foot, R) {
    const now = performance.now(); if (now - lastStep < 90) return; lastStep = now;
    let x, y, z, sz = 1;
    if (who === 'lobo' && R) { x = R.pos.x; y = R.pos.y; z = R.pos.z; sz = 0.7; }
    else { const f = pl.face || 0, s = foot === 'R' ? -1 : 1; x = pl.pos.x + Math.cos(f) * 0.09 * s; z = pl.pos.z - Math.sin(f) * 0.09 * s; y = pl.pos.y; if (!pl.ground) return; }
    const k = surface(x, z, y), v = X.vol * sz;
    if (k === 'agua') { noise(0.22, 'bandpass', 700, 1.2, 0.07 * v, 2200); burst(x, y + 0.05, z, 0xbfe6ff, 7, 0.55); }
    else if (k === 'nieve') { noise(0.13, 'lowpass', 1400, 0.7, 0.06 * v); noise(0.09, 'bandpass', 3200, 2, 0.02 * v); burst(x, y + 0.03, z, 0xffffff, 4, 0.35); }
    else if (k === 'piedra') { noise(0.05, 'highpass', 2400, 0.8, 0.045 * v); thud(0.05 * v, 140); }
    else { noise(0.08, 'bandpass', 2600, 0.9, 0.035 * v); if (Math.random() < 0.6) burst(x, y + 0.03, z, 0x9a8a6a, 3, 0.3); }
  }
  const burst = (x, y, z, c, n, s) => { try { ST().fx().burst(x, y, z, c, n, s); } catch (e) {} };
  /* ===== momentos de la animación (los llama 31) ===== */
  const LU = {};
  function ev(who, k, C, u, w, R) {
    const id = who + k + (R ? R.kind || '' : ''), last = LU[id]; LU[id] = u; if (last === undefined || w < 0.35) return;
    const wrap = u < last - 0.3, hit = t => wrap ? (t > last || t <= u) : (t > last && t <= u);
    for (const E of C.ev) { if (!E || typeof E.t !== 'number' || !hit(E.t)) continue;
      if (E.k === 'pie') step(who, E.v, R);
      else if (E.k === 'cara' && who === 'nino') setKid(E.v, typeof E.d === 'number' ? E.d : 1.2); }
  }
  /* ===== cada cuadro ===== */
  const AS = { ph: 0, hurt: 0, done: 0, rf: true };
  function tick(dt) {
    const R = kidRig(); if (R) HM_EXPR.tick(R, dt); if (!X.parp) AN.blink = 0;
    if (X.pasos && pl.ground && AN.run > 0.05) { const p = AN.phase, h = Math.floor(p / Math.PI); if (h !== AS.ph) { if (Math.abs(h - AS.ph) < 3) step('nino', h % 2 ? 'R' : 'L'); AS.ph = h; } } else AS.ph = Math.floor(AN.phase / Math.PI);
    if (X.auto && R) {
      try { const S = ST().st(); if (S.hurt > AS.hurt + 0.5) setKid('miedo', 1.1); AS.hurt = S.hurt || 0; } catch (e) {}
      const med = AN.medT >= 0 && AN.medT > 0.6; if (med && R.want !== 'calma') setKid('calma', 0.4); else if (med) R.hold = 0.4;
      try { const d = HM_HC7.G.done.length; if (d > AS.done) setKid('alegre', 2.2); AS.done = d; } catch (e) {}
      try { const rf = document.getElementById('hcRF').hidden; if (!rf && AS.rf) setKid('alegre', 2.5); AS.rf = rf; } catch (e) {}
    }
  }
  return { X, ev, step, setKid, kidRig, tick, surface, get KR() { return KR; } };
})();
self.HM_ANX = HC10;
const prevF10 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF10) prevF10(dt, now); try { HC10.tick(dt); } catch (e) {} };
} catch (e) { console.error('HumanCreator animación', e); }
