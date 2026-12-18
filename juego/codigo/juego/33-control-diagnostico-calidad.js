/* ---------- StudioHuman (tercera parte): control del juego, accesorios, objetos que hacen cosas, calidad y diagnóstico ----------
   · Control: velocidad, salto, gravedad, cámara, el lobo, combate, enemigos de la Arena, luz interior, experiencia y habilidades.
   · Accesorios del niño, del lobo (y del cachorro) y de las personas sombra.
   · Trampolines, anillos de luz y cristales que dan luz.
   · Calidad automática (si el teléfono va lento, baja la resolución) y un registro de errores que Claude puede leer. */
const HMJ = (() => {
  const num = (v, d, a, b) => (typeof v === 'number' && isFinite(v)) ? Math.max(a, Math.min(b, v)) : d;
  const hex = (v, d) => { if (typeof v === 'number' && isFinite(v)) return v; if (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v)) return parseInt(v.replace('#', ''), 16); return d; };

  /* ===== diagnóstico: los errores quedan anotados (y, si se puede, en la nube del artefacto para que Claude los lea) ===== */
  const DG = { errs: [], seen: new Map(), t0: performance.now(), fps: [], writes: 0, timer: 0, db: null, phase: '' };
  function note(e, where) {
    try {
      const m = String((e && (e.stack || e.message)) || e || '?').replace(/\s+/g, ' ').slice(0, 420), key = m.slice(0, 140);
      if (DG.seen.has(key)) { DG.seen.get(key).n++; return; }
      const it = { m, w: where || '', s: Math.round((performance.now() - DG.t0) / 1000), n: 1 }; DG.seen.set(key, it); DG.errs.push(it); if (DG.errs.length > 12) DG.errs.shift();
      send(4000);
    } catch (_) {}
  }
  self.HM_ERR = note;
  addEventListener('error', e => note(e.error || e.message, 'global'));
  addEventListener('unhandledrejection', e => note(e.reason, 'promesa'));
  function send(wait) {
    clearTimeout(DG.timer);
    DG.timer = setTimeout(async () => {
      if (DG.writes >= 8) return;
      try {
        if (!DG.db) { if (!window.claude || typeof window.claude.use !== 'function') return; DG.db = await window.claude.use('db'); if (!DG.db) return; }
        DG.writes++;
        const fps = DG.fps.slice(-8), body = { ver: SAVE_VER, t: Date.now(), ua: navigator.userAgent.slice(0, 200), scr: innerWidth + 'x' + innerHeight + '@' + (devicePixelRatio || 1), pr: renderer.getPixelRatio(), q: Q.mode, fps, sh: renderer.shadowMap.enabled,
          perf: (() => { try { const i = renderer.info, P = self.HM_PERF || {}; return { calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures, prog: (i.programs || []).length, objs: (() => { let n = 0; scene.traverse(() => n++); return n; })(), cpuMs: P.n ? +(P.u / P.n).toFixed(1) : null, drawMs: P.n ? +(P.r / P.n).toFixed(1) : null }; } catch (e) { return null; } })(),
          phase: (() => { try { return STORY.phase(); } catch (e) { return '?'; } })(), wolf: (() => { try { const D = PETS.find(p => p.dog); return D ? { tamed: !!D.tamed, ctrl: !!D.hmCtrl } : null; } catch (e) { return null; } })(), errs: DG.errs,
          cls: document.documentElement.className.slice(0, 160), btn: [...document.querySelectorAll('#touch .tbtn')].filter(b => b.getBoundingClientRect().width > 0).map(b => b.id).join(' '),
          pup: (() => { try { const g = STORY.pupRig().g; return g ? [g.position.x, g.position.y, g.position.z].map(v => +v.toFixed(1)) : null; } catch (e) { return null; } })(), moved: DG.moved || 0 };
        await DG.db.doc('studio/diag').set({ json: JSON.stringify(body), t: body.t });
      } catch (e) {}
    }, wait || 3000);
  }
  setTimeout(() => send(10), 25000);                                       // un reporte de salud a los 25 s (fps, fase, errores)
  { const b = document.getElementById('stStart'); if (b) b.addEventListener('click', () => {    // y otro a los 12 s de empezar el prólogo (¿se mueve el cachorro?)
    let last = null; const iv = setInterval(() => { try { const g = STORY.pupRig().g; if (g) { if (last) DG.moved = (DG.moved || 0) + Math.hypot(g.position.x - last[0], g.position.z - last[1]); last = [g.position.x, g.position.z]; } } catch (e) {} }, 500);
    setTimeout(() => { clearInterval(iv); send(10); }, 12000); }); }

  /* ===== calidad: si va lento, baja la resolución sola ===== */
  const DPR = Math.min(devicePixelRatio || 1, 2), Q = { mode: 'auto', auto: Math.min(DPR, isTouch ? 1.3 : 2), acc: 0, n: 0, slow: 0, fast: 0, shadows: true };
  try { if (localStorage.getItem('hm-q-sh') === '0') Q.shadows = false; } catch (e) {}   // rendimiento: si un equipo necesitó apagar sombras, lo recuerda
  try { const a = +localStorage.getItem('hm-q-auto'); if (a >= 0.6 && a <= 2) Q.auto = Math.min(a, Q.auto); } catch (e) {}
  function prFor() { return Q.mode === 'alta' ? Math.min(DPR, 2) : Q.mode === 'media' ? Math.min(DPR, 1.2) : Q.mode === 'baja' ? Math.min(DPR, 0.85) : Q.auto; }
  function applyQuality() {
    const pr = prFor(); if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) renderer.setPixelRatio(pr);
    const sh = Q.mode !== 'baja' && (Q.mode !== 'auto' || Q.shadows);
    if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  }
  function qualityTick(rdt) {
    if (document.hidden || rdt <= 0) return;
    Q.acc += rdt; Q.n++;
    if (Q.acc < 2.5) return;
    const fps = Q.n / Q.acc; Q.acc = 0; Q.n = 0; DG.fps.push(Math.round(fps)); if (DG.fps.length > 30) DG.fps.shift();
    if (Q.mode !== 'auto') return;
    if (fps < 27) { Q.slow++; Q.fast = 0; } else if (fps > 52) { Q.fast++; Q.slow = 0; } else { Q.slow = 0; Q.fast = 0; }
    // rendimiento: escalera para bajar → primero resolución hasta 1,0; luego sombras; recién después resolución hasta 0,75
    if (Q.slow >= 1 && Q.auto > 1.0) { Q.auto = Math.max(1.0, +(Q.auto - 0.2).toFixed(2)); Q.slow = 0; applyQuality(); try { localStorage.setItem('hm-q-auto', String(Q.auto)); } catch (e) {} }
    else if (Q.slow >= 1 && Q.shadows) { Q.shadows = false; Q.slow = 0; applyQuality(); try { localStorage.setItem('hm-q-sh', '0'); } catch (e) {} }
    else if (Q.slow >= 1 && Q.auto > 0.75) { Q.auto = Math.max(0.75, +(Q.auto - 0.15).toFixed(2)); Q.slow = 0; applyQuality(); try { localStorage.setItem('hm-q-auto', String(Q.auto)); } catch (e) {} }
    else if (Q.fast >= 3 && !Q.shadows && Q.auto >= 1.0) { Q.shadows = true; Q.fast = 0; applyQuality(); try { localStorage.removeItem('hm-q-sh'); } catch (e) {} }
    else if (Q.fast >= 3 && Q.auto < Math.min(DPR, isTouch ? 1.6 : 2)) { Q.auto = Math.min(Math.min(DPR, isTouch ? 1.6 : 2), +(Q.auto + 0.15).toFixed(2)); Q.fast = 0; applyQuality(); try { localStorage.setItem('hm-q-auto', String(Q.auto)); } catch (e) {} }
  }

  /* ===== control del juego ===== */
  const B = { PS: Object.assign({}, PS), MJ: Object.assign({}, MJ), TUNE: Object.assign({}, TUNE), DOG: Object.assign({}, PET_SPECIES.dog), FOE: {} };
  for (const t in ETYPES) { B.FOE[t] = {}; for (const [f] of FOE_FIELDS) B.FOE[t][f] = ETYPES[t][f]; }
  const ROUND = { waves: 1, extraFoes: 1, agg: 1 };
  function applyJuego(J) {
    J = J && typeof J === 'object' ? J : {};
    const g = (o, k) => o && typeof o[k] === 'number' && isFinite(o[k]) ? o[k] : undefined;
    for (const [k, , a, b] of MOV_FIELDS) { const v = g(J.mov, k); PS[k] = v !== undefined ? Math.max(a, Math.min(b, v)) : B.PS[k]; }
    try { phaseStats(); } catch (e) {}
    for (const [k, , a, b] of MJ_FIELDS) { let v = g(J.mj, k); if (v !== undefined) { v = Math.max(a, Math.min(b, v)); if (ROUND[k]) v = Math.round(v); } MJ[k] = v !== undefined ? v : B.MJ[k]; }
    if (!ARENA.on) ARENA.waves = MJ.waves;
    for (const [k, , a, b] of TUNE_FIELDS) { let v = g(J.combate, k); if (v !== undefined) { v = Math.max(a, Math.min(b, v)); if (ROUND[k]) v = Math.round(v); } TUNE[k] = v !== undefined ? v : B.TUNE[k]; }
    for (const t in ETYPES) for (const [f, , a, b] of FOE_FIELDS) { const v = g(J.enemigos && J.enemigos[t], f); ETYPES[t][f] = v !== undefined ? Math.max(a, Math.min(b, v)) : B.FOE[t][f]; }
    const L = J.lobo || {}, dog = PET_SPECIES.dog;
    dog.walk = B.DOG.walk * num(L.vel, 1, 0.5, 2.2); dog.run = B.DOG.run * num(L.vel, 1, 0.5, 2.2);
    dog.jumpUp = B.DOG.jumpUp * num(L.salto, 1, 0.5, 2.5); dog.jumpDown = B.DOG.jumpDown * num(L.salto, 1, 0.5, 2.5); dog.jumpFar = B.DOG.jumpFar * num(L.lejos, 1, 0.5, 2.5);
    self.HM_WOLFAB = { bite: num(L.mordida, 1, 0.3, 3), dash: num(L.embestida, 1, 0.3, 2.5), all: L.todas === true };
    if (self.HM_WPK) { const K = J.loboParkour || {}, W = self.HM_WPK; W.reach = num(K.alcance, 1, 0.5, 1.8); W.glow = num(K.brillo, 1, 0.2, 2.5); W.assist = num(K.ayuda, 1, 0, 1.6); W.marker = K.sinPunto !== true; W.autoVault = K.sinAuto !== true; W.on = K.apagado !== true; }   // parkour del lobo (StudioHuman)
    self.HM_LUZ = num(J.luz, 1, 0, 3); self.HM_XP = num(J.xp, 1, 0.25, 5); self.HM_TRAMP = num(J.tramp, 1, 0.4, 2.5);
    const H = J.habil || {}; for (const k of ['parkour', 'acro', 'combat', 'luz']) if (H[k] === true) LEARN[k] = true;
    Q.mode = ['auto', 'alta', 'media', 'baja'].includes(J.calidad) ? J.calidad : 'auto'; applyQuality();
    self.HM_JUEGO = J; try { if (self.HM_SKREF) self.HM_SKREF(); } catch (e) {}
  }

  /* ===== accesorios ===== */
  const MAT_CACHE = new Map();
  const CH = () => { try { return STORY.chars(); } catch (e) { return null; } };
  function charMat(cu) {
    return (c, o) => {
      o = o || {}; const key = cu + ':' + c + ':' + (o.glow ? 1 : 0) + (o.clear ? 1 : 0) + (o.side || 0); if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
      const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, emissive: o.glow ? c : 0x000000, emissiveIntensity: o.glow ? 0.75 : 0, transparent: !!o.clear, opacity: o.clear ? 0.62 : 1, side: o.side === 2 ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !o.clear });
      if (o.glow) m.userData.noSplit = true; else { const C = CH(); if (C) { try { WORLD.splitPatch(m, cu === 'k' ? C.CUk : C.CUw); } catch (e) {} } }
      MAT_CACHE.set(key, m); return m;
    };
  }
  self.HM_CHARMAT = charMat;   // HC11: los adornos usan los mismos materiales de luz y sombra
  const ACC = { kid: [], wolf: [], pup: [], sig: '' };
  function clearAcc(arr) { for (const g of arr) if (g.parent) g.parent.remove(g); arr.length = 0; }
  function addAcc(arr, parent, kind, color, mat, A) {
    if (!parent || !kind) return; const g = HMACC.build(kind, color, mat, A); if (!g) return;
    parent.add(g); arr.push(g); const C = CH(); if (C && C.addOutlines) try { C.addOutlines(g); } catch (e) {}
  }
  function applyAcc(p) {
    const N = (p && p.look && p.look.nino && p.look.nino.acc) || {}, L = (p && p.look && p.look.lobo && p.look.lobo.acc) || {};
    const sig = JSON.stringify([N, L]); if (sig === ACC.sig) return; ACC.sig = sig;
    clearAcc(ACC.kid); clearAcc(ACC.wolf); clearAcc(ACC.pup);
    const mk = charMat('k'), mw = charMat('w'), col = (o, k) => hex(o[k + 'C'], undefined);
    addAcc(ACC.kid, head, N.cabeza, col(N, 'cabeza'), mk, { cy: 0.14, r: 0.125 });
    addAcc(ACC.kid, chest, N.cuello, col(N, 'cuello'), mk, {});
    addAcc(ACC.kid, chest, N.espalda, col(N, 'espalda'), mk, {});
    const D = PETS.find(q => q.dog), pr = (() => { try { return STORY.pupRig().PJ; } catch (e) { return null; } })();
    for (const [R, arr] of [[D, ACC.wolf], [pr, ACC.pup]]) {
      if (!R || !R.head) continue;
      if (R.hm3d) continue;                                        // el lobo 3D va sin accesorios
      const X3 = R.hm3d || null, hold3 = (par, q) => { if (!q || !par) return par; const h = new THREE.Group(); h.position.fromArray(q.p); h.scale.setScalar(q.s); par.add(h); arr.push(h); return h; };   // lobo 3D: los accesorios van en soportes a su medida
      addAcc(arr, hold3(R.head, X3 && X3.accHead), L.cabeza, col(L, 'cabeza'), mw, { cy: 0.022, r: 0.068 });
      addAcc(arr, hold3(R.front, X3 && X3.accNeck), L.cuello, col(L, 'cuello'), mw, { ny: 0.075, nr: 0.062, tilt: -0.6, front: true });
      if (L.lomo) { const holder = new THREE.Group(); holder.position.set(0, 0.01, 0); if (X3) { holder.position.fromArray(X3.accLomo.p); holder.scale.setScalar(X3.accLomo.s); } (R.body || R.front).add(holder); arr.push(holder); const g = HMACC.build(L.lomo, col(L, 'lomo'), mw, { wx: 0.6, wy: 0.1, wz: 0.03, ws: 0.55 }); if (g) { holder.add(g); const C = CH(); if (C && C.addOutlines) try { C.addOutlines(g); } catch (e) {} } }
    }
  }
  // personas sombra con accesorio (de su mismo material de sombra: al liberarlas se vuelven luz con todo)
  const SACC = new Map(); let sAccSig = '';
  function applyShadowAcc(AN0) {
    const a = (AN0 && AN0.person) || {}, kind = a.acc || '', c = hex(a.accC, undefined), sig = kind + ':' + c;
    let SB = null; try { SB = STORY.sombras().list; } catch (e) {} if (!SB) return;
    if (sig === sAccSig && [...SACC.keys()].every(s => SB.includes(s))) { for (const s of SB) if (s.type === 'person' && !SACC.has(s) && kind) put(s); return; }
    sAccSig = sig; for (const [s, g] of SACC) if (g.parent) g.parent.remove(g); SACC.clear();
    if (!kind) return;
    for (const s of SB) if (s.type === 'person') put(s);
    function put(s) {
      const pick = kind === 'mezcla' ? ['sombrero', 'capucha', 'bufanda', 'farol', ''][Math.floor(Math.abs(Math.sin((s.seed || 1) * 91.7)) * 5)] : kind; if (!pick) { SACC.set(s, new THREE.Group()); return; }
      const sm = (cc, o) => o && o.glow ? new THREE.MeshBasicMaterial({ color: c !== undefined ? c : cc }) : s.mt;   // de sombra: al liberarla, también se vuelve luz
      const par = pick === 'farol' ? s.arms[0].el : pick === 'bufanda' ? s.spine : s.head;
      const g = HMACC.build(pick, c, sm, pick === 'farol' ? { fx: 0, fy: -0.36, fz: 0.03 } : pick === 'bufanda' ? { ny: 0.53, nr: 0.11 } : { cy: 0.06, r: 0.16 });
      if (g) { par.add(g); SACC.set(s, g); }
    }
  }

  /* ===== objetos que hacen algo ===== */
  const PROPS = typeof HM_PROPS === 'object' ? HM_PROPS : { tramp: [], rings: [], lights: [] };
  if (PROPS.lights.length) {                                                 // los cristales dan luz: las sombras no se acercan y tu luz interior se recarga
    const orig = WORLD.litAt;
    WORLD.litAt = (x, z) => { let l = orig(x, z); for (const L of PROPS.lights) { const d = Math.hypot(x - L.x, z - L.z); if (d < L.r) l = Math.max(l, 1 - smooth((d - L.r * 0.55) / (L.r * 0.45))); } return l; };
  }
  function propsTick(dt, now) {
    if (!PROPS.tramp.length && !PROPS.rings.length && !PROPS.lights.length) return;
    const pro = (() => { try { return STORY.phase() === 'pup' || STORY.phase() === 'intro'; } catch (e) { return false; } })();
    for (const L of PROPS.lights) L.cr.rotation.y += dt * 0.6, L.cr.position.y = L.base + Math.sin(now * 1.3 + L.x) * 0.06;
    for (const T of PROPS.tramp) { T.t = Math.max(0, T.t - dt); T.pad.scale.y = 1 - 0.6 * Math.sin(Math.PI * Math.min(1, T.t / 0.25)); }
    for (const R of PROPS.rings) { R.ring.rotation.z += dt * 0.8; if (R.cd > 0) { R.cd -= dt; if (R.cd <= 0) { R.ring.visible = R.g2.visible = true; } } }
    if (pro) return;
    // trampolín: al pisarlo te lanza (con voltereta si ya sabes acrobacias)
    for (const T of PROPS.tramp) {
      if (pl.ground && Math.hypot(pl.pos.x - T.x, pl.pos.z - T.z) < T.r && Math.abs(pl.pos.y - T.top) < 0.25 && pl.vel.y <= 0.5) {
        try { jump(false); } catch (e) {}
        pl.vel.y = Math.max(pl.vel.y, 17 * T.pow * (self.HM_TRAMP || 1)); T.t = 0.25;
        if (HMA(4)) { AN.flipDur = airTimeFor(pl.vel.y) * 0.82; AN.flipT = 1e-4; }
        try { sfx('whoosh', 0.5); } catch (e) {}
      }
      const D = PETS.find(q => q.dog);
      if (D && D.hmCtrl && !D.jump && !D.leap && Math.hypot(D.pos.x - T.x, D.pos.z - T.z) < T.r && Math.abs(D.pos.y - T.top) < 0.25) {
        const f = 3.5 * T.pow, to = new V3(D.pos.x + Math.sin(D.face) * f, NAV.hAt(D.pos.x + Math.sin(D.face) * f, D.pos.z + Math.cos(D.face) * f), D.pos.z + Math.cos(D.face) * f);
        try { petJump(D, to, 0.9 * T.pow, () => { D.landT = 0.2; }, T.top + 3.5 * T.pow * (self.HM_TRAMP || 1)); } catch (e) {} T.t = 0.25;
      }
    }
    // anillos de luz: atraviésalos (el niño o el lobo)
    const D = PETS.find(q => q.dog);
    for (const R of PROPS.rings) {
      if (R.cd > 0) continue;
      const hit = (x, y, z) => Math.hypot(x - R.x, y - R.y, z - R.z) < R.r * 0.95;
      if (hit(pl.pos.x, pl.pos.y + 0.9, pl.pos.z) || (D && D.hmCtrl && hit(D.pos.x, D.pos.y + 0.3, D.pos.z))) {
        R.cd = 25; R.ring.visible = R.g2.visible = false;
        try { addXP(6); } catch (e) {} try { spiritAdd(8); } catch (e) {} try { sfx('perfect', 0.45); } catch (e) {}
        try { STORY.fx().burst(R.x, R.y - 0.4, R.z, 0xffd27a, 24, 1.2); } catch (e) {}
        try { flash('Anillo de luz · +6', '#ffd27a'); } catch (e) {}
      }
    }
  }

  /* ===== cada cuadro ===== */
  self.HM_FRAME = (rdt, now) => {
    qualityTick(rdt);
    try { propsTick(Math.min(0.05, rdt), now); } catch (e) { note(e, 'objetos'); }
    try {
      const hs = Math.hypot(pl.vel.x, pl.vel.z); for (const g of ACC.kid) HMACC.tick(g, hs, !pl.ground, now);
      const D = PETS.find(q => q.dog); if (D) for (const g of ACC.wolf) HMACC.tick(g, D.speed || 0, !!D.jump, now);
      for (const g of ACC.pup) HMACC.tick(g, 2, false, now);
    } catch (e) {}
  };

  /* ===== sonido: volumen general, música, ambiente, historia, efectos, pasos, voces y el tono del lobo ===== */
  let SV = null;
  function applySound(Sd) {
    Sd = Sd && typeof Sd === 'object' ? Sd : {};
    const v = (k, a, b) => num(Sd[k], 1, a, b);
    SV = { general: Sd.silencio === true ? 0 : v('general', 0, 1.5), musica: v('musica', 0, 3), ambiente: v('ambiente', 0, 3), historia: v('historia', 0, 2.5), efectos: v('efectos', 0, 2.5), pasos: v('pasos', 0, 2.5), voces: v('voces', 0, 2.5), tono: v('musicaTono', 0.5, 2) };
    self.HM_WPITCH = v('loboTono', 0.6, 1.6); self.HM_SNDB = v('musicaBrillo', 0.4, 3);
    self.HM_SND = () => {
      try { const A = STORY.audio(); if (A && A.ctx) { const t = A.ctx.currentTime, set = (n, val) => { if (n) n.gain.setTargetAtTime(val, t, 0.08); };
        set(A.master, 0.85 * SV.general); set(A.mus, SV.musica); set(A.amb, SV.ambiente); set(A.fx, SV.historia); for (const o of A.osc || []) o.o.frequency.setTargetAtTime(o.f * SV.tono, t, 0.2); } } catch (e) {}
      try { if (SFX.ctx && SFX.mo) { const t = SFX.ctx.currentTime; SFX.mo.gain.setTargetAtTime(SV.general, t, 0.08); SFX.out.gain.setTargetAtTime(SV.efectos, t, 0.08); SFX.sout.gain.setTargetAtTime(SV.pasos, t, 0.08); SFX.vout.gain.setTargetAtTime(SV.voces, t, 0.08); } } catch (e) {}
    };
    self.HM_SND();
  }

  /* ===== carácter y nombre del lobo ===== */
  function applyWolfChar(L) {
    const D = PETS.find(q => q.dog); if (!D || !D.pers) return;
    if (!D._pers0) D._pers0 = Object.assign({}, D.pers);
    const C = (L && L.caracter) || {};
    for (const k of ['bold', 'play', 'vocal']) D.pers[k] = typeof C[k] === 'number' && isFinite(C[k]) ? Math.max(0, Math.min(1, C[k])) : D._pers0[k];
    if (L && typeof L.nombre === 'string' && L.nombre.trim()) D.petName = L.nombre.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
  }

  /* ===== aplicar ===== */
  function apply(p) {
    try { applySound(p && p.sonido); } catch (e) { note(e, 'sonido'); }
    try { applyWolfChar(p && p.look && p.look.lobo); } catch (e) { note(e, 'carácter'); }
    try { applyJuego(p && p.juego); } catch (e) { note(e, 'juego'); }
    try { applyAcc(p); } catch (e) { note(e, 'accesorios'); }
    try { applyShadowAcc(p && p.mundo && p.mundo.animales); } catch (e) { note(e, 'sombras'); }
  }
  self.HM_EXTRA3 = apply;
  try { const D0 = typeof HMD !== 'undefined' ? HMD : null; apply(D0 && D0.M.on ? D0.M.pack : null); } catch (e) { note(e, 'arranque'); }   // sin Studio (17 dic 2026): lo original
  setTimeout(() => { try { renderer.compile(scene, camera); } catch (e) {} }, 400);   // prepara los materiales mientras ves la portada (el inicio no se traba)
  return { apply, Q, DG, note };
})();

} catch (e) { console.error('StudioHuman', e); }
try {   // StudioHuman 5: habilidades con niveles y el palo
/* ---------- StudioHuman 5 · habilidades con niveles (se suben practicando) + el palo del niño y su forma de pelear ----------
   Cada habilidad empieza en Nv 1 (lo que puede un niño, o un cachorro) y llega a Nv 5. Se sube usándola: correr sube Correr,
   pegar con el palo sube Bastón, morder sube Mordida… El «techo» (hasta qué nivel se puede llegar) lo levantan los focos de luz.
   Algunas habilidades hay que despertarlas primero: Trepar y Luz con la primera Semilla, Acrobacia con el foco 1, etc.
   El niño no sabe pelear: encuentra un palo junto al templo y se defiende como puede. Con práctica, el palo se vuelve bastón. */
const HMSK = (() => {
  const KEY = 'hm-skills', $i = id => document.getElementById(id);
  const DEF = {
    run:   { n: 'Correr', who: 'n', th: [150, 500, 1200, 2500], d: ['Trote de niño', 'Aguantas mejor el paso', 'Corres con soltura', 'Rápido y liviano', 'Corres como el viento'] },
    jump:  { n: 'Saltar', who: 'n', th: [20, 60, 140, 280], d: ['Saltito corto', 'Un poco más alto', 'Buen salto', 'Salto firme y alto', 'Saltas como un gato'] },
    climb: { n: 'Trepar', who: 'n', th: [12, 36, 80, 160], lock: 'la primera Semilla', d: ['Subes cornisas y pasas obstáculos', 'Saltos de precisión', 'Corres por los muros', 'Saltas de pared a pared', 'Los muros te sostienen más tiempo'] },
    acro:  { n: 'Acrobacia', who: 'n', th: [12, 36, 80, 160], lock: 'el foco 1 en Nv 1', d: ['Esquivar y deslizarte', 'Salto cargado (mantén Saltar)', 'Segundo salto en el aire y rueda', 'Volteretas · esquivas más seguido', 'Esquivas casi sin pausa'] },
    staff: { n: 'Bastón', who: 'n', th: [10, 30, 70, 140], lock: 'un palo (junto al templo)', d: ['Un palo: un golpe torpe a dos manos', 'Combo de dos: barrido y golpe', 'Combo de tres con estocada · te lanzas al objetivo · se abre la Arena', 'Patada con pértiga, golpe en caída y remate con salto', 'Bastón de luz: cadena de cinco y onda al cerrar'] },
    luz:   { n: 'Luz interior', who: 'n', th: [4, 12, 28, 55], lock: 'la primera Semilla', d: ['Un pulso corto que aturde', 'El pulso llega más lejos', 'Gasta menos luz', 'Más lejos todavía', 'Un pulso amplio que casi no cansa'] },
    wagi:  { n: 'Agilidad', who: 'l', th: [20, 60, 140, 280], lock: 'ganarte al lobo', d: ['Corre y salta como cachorro', 'Más rápido', 'Salta más alto y más lejos', 'Rápido de verdad', 'Nadie lo alcanza'] },
    bite:  { n: 'Mordida', who: 'l', th: [5, 15, 35, 70], lock: 'el foco 1 en Nv 2', d: ['Mordisco de cachorro', 'Muerde más fuerte', 'Muerde y sacude', 'Mordida que quiebra', 'Colmillos de luz'] },
    dash:  { n: 'Embestida', who: 'l', th: [6, 18, 40, 80], lock: 'el foco 2 en Nv 1', d: ['Un pique corto', 'Pique más largo', 'Se recupera antes', 'Pique largo y veloz', 'Un rayo'] },
    bond:  { n: 'Vínculo', who: 'l', th: [60, 200, 500, 1000], lock: 'ganarte al lobo', d: ['El hilo es corto', 'Pueden alejarse un poco más', 'El hilo cede más', 'Lejos, pero juntos', 'El hilo casi no tira'] }
  };
  const ORDER = ['run', 'jump', 'climb', 'acro', 'staff', 'luz', 'wagi', 'bite', 'dash', 'bond'];
  let st = { v: SAVE_VER, xp: {}, palo: false, told: {}, seen: { run: 1, jump: 1 } };
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.v === SAVE_VER) st = Object.assign(st, o); } catch (e) {}
  let dirty = 0; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} dirty = 0; };
  const J = () => self.HM_JUEGO || {}, wolfD = () => PETS.find(p => p.dog);
  const all = () => !!J().habTodo;
  const unlocked = k => {
    if (all()) return true;
    if (k === 'run' || k === 'jump') return true; if (k === 'staff') return !!st.palo;
    if (k === 'climb') return !!LEARN.parkour; if (k === 'luz') return !!LEARN.luz; if (k === 'acro') return !!LEARN.acro;
    const D = wolfD(); if (k === 'wagi' || k === 'bond') return !!(D && D.tamed);
    if (k === 'bite') return (self.HM_WOLFUNL || 0) >= 1 || !!(self.HM_WOLFAB && self.HM_WOLFAB.all); if (k === 'dash') return (self.HM_WOLFUNL || 0) >= 2 || !!(self.HM_WOLFAB && self.HM_WOLFAB.all);
    return false;
  };
  const cap = () => all() ? 5 : clamp(self.HM_SKCAP || 2, 1, 5);
  const raw = k => { const x = st.xp[k] || 0, th = DEF[k].th; let l = 1; for (const t of th) if (x >= t) l++; return l; };
  const lv = k => all() ? 5 : unlocked(k) ? Math.min(cap(), Math.max(raw(k), clamp(Math.round(J()['hab_' + k] || 0), 0, 5))) : 0;
  const A5 = (k, arr) => arr[clamp(lv(k), 1, 5) - 1];
  function mult() {
    const K = self.HM_SKM = {
      speed: A5('run', [0.84, 0.88, 0.92, 0.96, 1]), jump: A5('jump', [0.88, 0.91, 0.94, 0.97, 1]), wr: lv('climb') >= 5 ? 1.3 : 1,
      dodgeCd: A5('acro', [0.85, 0.6, 0.4, 0.25, 0.15]), staffDmg: A5('staff', [0.75, 0.9, 1.05, 1.3, 1.6]), handDmg: A5('staff', [0.6, 0.8, 1, 1.2, 1.4]),
      luzR: A5('luz', [5, 6.2, 6.2, 7.6, 9]), luzCost: A5('luz', [14, 14, 11, 11, 8]),
      wSpeed: A5('wagi', [0.92, 0.97, 1.02, 1.07, 1.12]), wJump: A5('wagi', [0.94, 0.98, 1.03, 1.07, 1.12]),
      biteK: A5('bite', [1, 1.25, 1.5, 1.8, 2.2]), dashK: A5('dash', [1, 1.1, 1.1, 1.25, 1.4]), dashCd: A5('dash', [1.3, 1.3, 0.95, 0.95, 0.7]), bond: (clamp(lv('bond'), 1, 5) - 1) * 1.3
    };
    try { phaseStats(); } catch (e) {}
    if (lv('staff') >= 3 || all()) LEARN.combat = true;
    if (all()) { LEARN.parkour = LEARN.acro = LEARN.luz = true; self.HM_WOLFUNL = 2; }
    return K;
  }
  let lastLv = {};
  function check(k, quiet) {
    const l = lv(k), seen = st.seen[k] || 0; lastLv[k] = l;
    if (all()) return;                                                 // «todas al máximo» del Studio es solo para probar: no anuncia ni guarda
    if (l < seen) { st.seen[k] = l; return; }
    if (l === seen) return;
    st.seen[k] = l; mult(); dirty++;
    if (quiet) return;
    try { STORY.fuente().apply(true); } catch (e) {}
    try { flash((seen === 0 ? 'Nueva habilidad · ' : '') + (DEF[k].who === 'l' ? 'Lobo · ' : '') + DEF[k].n + ' · Nv ' + l + ' — ' + DEF[k].d[l - 1], '#ffd27a'); sfx('land', 0.2); } catch (e) {}
    try { const F = STORY.fx(), P0 = DEF[k].who === 'l' && wolfD() ? wolfD().pos : pl.pos; F.burst(P0.x, P0.y + 1, P0.z, 0xfff3c4, 26, 1.4); F.bell(784, 0.05); F.bell(1047, 0.04, 0.12); if (seen > 0) F.bell(1318, 0.04, 0.24); } catch (e) {}
    if (seen > 0) { try { addXP(40 * l); } catch (e) {} }
    if (k === 'staff') lookStaff();
    save(); refreshPanel();
  }
  function add(k, a) {
    if (!DEF[k] || !unlocked(k) || !(a > 0)) return;
    st.xp[k] = (st.xp[k] || 0) + a * clamp(J().habXp === undefined ? 1 : J().habXp, 0.1, 10); dirty += a;
    if (raw(k) > cap() && !st.told[k + cap()]) { st.told[k + cap()] = 1; try { flash(DEF[k].n + ' ya está para subir · le falta más luz (sube el foco)', '#c9b4ff'); } catch (e) {} }
    check(k);
  }
  self.HM_SKX = add; self.HM_SKL = lv;
  let booted = false;
  self.HM_SKREF = () => { for (const k of ORDER) check(k, !booted); booted = true; mult(); classes(); };   // la primera vez (al cargar la partida) no anuncia nada

  /* ----- el palo ----- */
  const stick = (() => { try {
    const g = new THREE.Group(), s = WORLD.TEMPLE.seat; g.position.set(s.x + 1.3, 0.06, s.z + 6.4);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 1.25, 7), WORLD.worldMat(0x7a5632)); m.rotation.z = Math.PI / 2; m.rotation.y = 0.5; m.castShadow = true; g.add(m);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.26, 5), WORLD.worldMat(0x7a5632)); tw.position.set(0.2, 0.05, 0.08); tw.rotation.set(0.9, 0.5, 1.1); g.add(tw);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: WORLD.GLOW_TEX, color: 0xffe2a0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(1.5); gl.position.y = 0.25; g.add(gl);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 14, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.16, depthWrite: false, fog: false })); beam.position.y = 7; g.add(beam);
    scene.add(g); g.visible = false; return { g, gl };
  } catch (e) { return null; } })();
  const tips = [];
  function lookStaff() {                                               // el arma crece con el nivel: palo tosco → bastón → bastón de luz
    try {
      const L = lv('staff'); staff.visible = L > 0; if (!L) return;
      const ch = staffIn.children; staff.scale.setScalar(L >= 5 ? 1 : L >= 3 ? 0.94 : 0.84);
      ch.forEach((c, i) => { if (i >= 1 && i <= 4) c.visible = L >= 5; else if (i >= 5 && i <= 6) c.visible = L >= 3; });
      if (!tips.length) for (const y of [0.85, -0.85]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: WORLD.GLOW_TEX, color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.45); s.position.y = y; staffIn.add(s); tips.push(s); }
      for (const s of tips) s.visible = L >= 5;
    } catch (e) {}
  }
  function takeStick() {
    if (st.palo) return; st.palo = true; save(); if (stick) stick.g.visible = false; lookStaff(); mult(); classes(); lastLv.staff = lv('staff');
    try { flash('Tienes un palo · ' + (isTouch ? 'botón Golpe' : 'tecla F o clic'), '#ffd27a'); sfx('land', 0.25); STORY.fx().burst(pl.pos.x, pl.pos.y + 1, pl.pos.z, 0xffe2a0, 16, 1); } catch (e) {}
    try { STORY.say('No sabes pelear. Pero con un palo, al menos puedes defenderte.', 4.2); STORY.say('Las sombras avisan antes de lanzarse: apártate y pega cuando fallen. Cuando caigan de rodillas, remátalas.', 5.4); } catch (e) {}
  }

  /* ----- cómo pelea el niño con el palo: la cadena depende del nivel ----- */
  ATKDEF.sSmash  = { set: 'staff', dur: 0.6,  hitAt: 0.55, reach: 1.7, arc: 0.7,  dmg: 12, kb: 4.5, lunge: 1.8 };
  ATKDEF.sSweep  = { set: 'staff', dur: 0.48, hitAt: 0.5,  reach: 1.9, arc: 1.25, dmg: 9,  kb: 3.4, lunge: 2 };
  ATKDEF.sThrust = { set: 'staff', dur: 0.42, hitAt: 0.5,  reach: 2.25, arc: 0.45, dmg: 11, kb: 6,  lunge: 3, name: 'Estocada' };
  ATKDEF.sVault  = { set: 'staff', dur: 0.62, hitAt: 0.55, reach: 2.0, arc: 0.8,  dmg: 14, kb: 7.5, lunge: 2.4, kick: true, name: 'Patada con pértiga' };
  ATKDEF.sAir    = { set: 'staff', dur: 0.52, hitAt: 0.5,  reach: 1.9, arc: 1.1,  dmg: 15, kb: 5,   name: 'Golpe en caída' };
  ATKDEF.sFin    = { set: 'staff', dur: 0.7,  hitAt: 0.58, reach: 2.0, arc: 1.2,  dmg: 30, kb: 2,   name: 'Remate' };
  const ANIMK = { sSmash: 'smash', sSweep: 'sweep', sThrust: 'thrust', sVault: 'vault', sAir: 'air', sFin: 'smash' };
  const CHAIN = [null, ['sSmash'], ['sSweep', 'sSmash'], ['sSweep', 'sThrust', 'sSmash'], ['sSweep', 'sThrust', 'sVault', 'sSmash'], ['sSweep', 'sThrust', 'sSweep', 'sVault', 'sSmash']];
  const DURK = [1, 1.3, 1.14, 1.04, 0.98, 0.88];
  const CK = { ci: 0, last: 0 };
  self.HM_ATK = (set, n) => {
    if (ENEMIES.some(E => E.alive && Math.hypot(E.pos.x - pl.pos.x, E.pos.z - pl.pos.z) < 13) && LEARN.combat) return false;   // en la Arena: el estilo del todo (manos y pies)
    const L = lv('staff');
    if (!L) { learnMsg('No tienes con qué defenderte · busca un palo junto al templo'); AN.atkQ = null; AN.atkNext = null; return true; }
    if (COMBAT.hurtT > 0) return true;
    const air = !pl.ground; if (air && (pl.airAtk || L < 4)) { AN.atkQ = null; AN.atkNext = null; return true; }
    const reach = 1.9 + L * 0.65, T = pickTarget(COMBAT.inp, air ? reach + 1.5 : reach), chain = CHAIN[L], now = performance.now() / 1000;
    if (now - CK.last > 1.3) CK.ci = 0; CK.last = now;
    let key, chainEnd = false;
    if (T && T.S && T.down) key = 'sFin';
    else if (air) { key = 'sAir'; pl.airAtk = true; }
    else { const i = CK.ci % chain.length; key = chain[i]; chainEnd = chain.length > 1 && i === chain.length - 1; CK.ci++; }
    startCombatAttack(key, T, { n, anim: ANIMK[key], set: 'staff', chainEnd, wave: chainEnd && L >= 5, finName: key === 'sFin' ? 'Remate' : chainEnd && L >= 2 ? 'Cierre de combo' : undefined });
    AN.atk.dur *= DURK[L] * (key === 'sFin' && L < 3 ? 1.15 : 1);
    if (key === 'sFin' && L >= 4 && pl.ground) { pl.vel.y = 4.4; pl.ground = false; setState('air'); }          // remate con salto
    if (!T) { const fx = Math.sin(pl.face), fz = Math.cos(pl.face), f = air ? 0 : (ATKDEF[key].lunge || 2) * (L < 2 ? 0.5 : 1); pl.vel.x += fx * f; pl.vel.z += fz * f; }
    return true;
  };
  self.HM_HOLD = () => lv('staff') > 0 && (AN.combatT || 0) > 0;

  /* ----- práctica: lo que haces sube lo que usas ----- */
  const CL = { climb: 1, wallclimb: 1, wallrun: 1.5, vault: 1, mantle: 1, hang: 0.5, walljump: 1.5, precision: 1.5 }, AC = { dodge: 1, roll: 1, slide: 1, flip: 1, cartwheel: 1.5 };
  let prevState = '', wasG = true, bondT = 0, clsT = 0;
  self.HM_SKST = s => { if (s === prevState) return; prevState = s; if (CL[s]) add('climb', CL[s]); if (AC[s]) add('acro', AC[s]); };
  function classes() {
    const R = document.documentElement.classList;
    R.toggle('hm-noatk', !(lv('staff') > 0 || LEARN.combat)); R.toggle('hm-nododge', !LEARN.acro); R.toggle('hm-nocombat', !LEARN.combat);
    if (stick) stick.g.visible = !st.palo && !all();
  }
  function tick(dt, now) {
    const play = (() => { try { const p = STORY.phase(); return p === 'kid' || p === 'final' || p === 'end'; } catch (e) { return false; } })();
    if (!play) return;
    const hs = Math.hypot(pl.vel.x, pl.vel.z), ctrl = document.documentElement.classList.contains('hm-wolf');
    if (!ctrl) {
      if (pl.ground && hs > 2.2 && (pl.state === 'run' || pl.state === 'idle' || pl.state === 'sprint')) add('run', hs * dt);
      if (wasG && !pl.ground && pl.vel.y > 3.5) add('jump', 1);
      wasG = pl.ground;
    }
    const D = wolfD();
    if (D && D.tamed && D.inWorld) { const d = D.pos.distanceTo(pl.pos); if (d < 7) { bondT += dt; if (bondT > 1) { add('bond', bondT); bondT = 0; } } }
    if (stick && stick.g.visible) { stick.gl.material.opacity = 0.4 + 0.2 * Math.sin(now * 3); if (!ctrl && Math.hypot(pl.pos.x - stick.g.position.x, pl.pos.z - stick.g.position.z) < 1.7 && Math.abs(pl.pos.y - stick.g.position.y) < 1.6) takeStick(); }
    if (tips.length && tips[0].visible) for (const s of tips) s.material.opacity = 0.5 + 0.25 * Math.sin(now * 5) + (AN.atk ? 0.25 : 0);
    if ((clsT -= dt) <= 0) { clsT = 0.5; classes(); if (dirty > 0) save(); let ch = false; for (const k of ORDER) { const p = lastLv[k]; check(k); if (lastLv[k] !== p) ch = true; } if (ch) mult(); lookStaff(); }
  }
  { const prev = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prev) prev(dt, now); try { tick(dt, now); } catch (e) {} }; }

  /* ----- panel: dentro de Progreso ----- */
  function panel() {
    const c = cap(); let h = '<h2>Habilidades</h2><div class="sub">Se suben <b>practicando</b>. El techo ahora es <b>Nv ' + c + '</b>: sube con los focos de luz.</div>';
    for (const who of ['n', 'l']) {
      h += '<div class="skwho">' + (who === 'n' ? 'El niño' : 'El lobo') + '</div><ul class="sklist">';
      for (const k of ORDER) { const d = DEF[k]; if (d.who !== who) continue; const l = lv(k), r = raw(k), x = st.xp[k] || 0, a = r > 1 ? d.th[r - 2] : 0, b = d.th[r - 1], pr = !l ? 0 : r >= 5 ? 1 : clamp((x - a) / (b - a), 0, 1), capd = l > 0 && r > l;
        h += '<li class="' + (l ? '' : 'sklock') + '"><div class="skrow"><b>' + d.n + '</b><span class="skpips">' + [1, 2, 3, 4, 5].map(i => '<i class="' + (i <= l ? 'on' : i <= c ? '' : 'cap') + '"></i>').join('') + '</span></div>'
          + '<small>' + (l ? d.d[l - 1] : 'Dormida · se despierta con ' + d.lock) + '</small>'
          + (l && l < 5 ? '<div class="skbar"><i style="width:' + Math.round((capd ? 1 : pr) * 100) + '%"></i></div><small class="sknext">' + (capd ? 'Lista para subir: falta más luz (techo Nv ' + c + ')' : 'Nv ' + (l + 1) + ': ' + d.d[l]) + '</small>' : '') + '</li>'; }
      h += '</ul>';
    }
    return h;
  }
  self.HM_SKPANEL = panel;
  function refreshPanel() { try { const C = $i('fuProg'); if (C && !C.closest('[hidden]')) C.innerHTML = STORY.fuente().panel(); } catch (e) {} }
  for (const k of ORDER) lastLv[k] = lv(k);
  mult(); lookStaff(); classes();
  return { st, lv, add, cap, mult, panel, takeStick, DEF, lookStaff, stick };
})();

} catch (e) { console.error('StudioHuman habilidades', e); }
try {   // StudioHuman 5: estilo visual
/* ---------- StudioHuman 5 · estilo visual: color, viñeta, grano, barras de cine, tonos del dibujo y contornos (pestaña Visual) ----------
   Todo es barato para el celular: capas encima del juego y unos pocos valores del dibujo. Si no tocas nada, queda como siempre
   (solo una viñeta suave nueva). */
const HMV = (() => {
  const num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const hexS = (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d;
  const mk = (id, css) => { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;' + css; (canvas.parentNode || document.body).insertBefore(e, canvas.nextSibling); } return e; };
  const vig = mk('hmVig', ''), tint = mk('hmTint', 'mix-blend-mode:soft-light;display:none;'), grain = mk('hmGrain', 'mix-blend-mode:overlay;display:none;');
  const bars = [mk('hmBarT', 'bottom:auto;height:0;background:#000;z-index:4;transition:height .5s;'), mk('hmBarB', 'top:auto;height:0;background:#000;z-index:4;transition:height .5s;')];
  try { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), d = g.createImageData(96, 96); for (let i = 0; i < d.data.length; i += 4) { const v = 90 + Math.random() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); grain.style.backgroundImage = 'url(' + c.toDataURL() + ')'; } catch (e) {}
  const G0 = (() => { try { const d = WORLD.gradMap.image.data; return [d[0], d[4]]; } catch (e) { return [95, 175]; } })();
  const OUT0 = (() => { try { return WORLD.OUT.color.getHex(); } catch (e) { return 0x110c1b; } })();
  function apply(V) {
    V = V && typeof V === 'object' ? V : {};
    const vg = num(V.vineta, 0.28, 0, 1); vig.style.background = vg > 0.01 ? 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) ' + Math.round(62 - vg * 22) + '%, rgba(6,3,14,' + (vg * 0.85).toFixed(3) + ') 100%)' : 'none';
    const sat = num(V.sat, 1, 0, 2), con = num(V.contraste, 1, 0.6, 1.6), bri = num(V.brillo, 1, 0.6, 1.5), hue = num(V.tono, 0, -180, 180), sep = num(V.sepia, 0, 0, 1);
    const f = []; if (Math.abs(sat - 1) > 0.01) f.push('saturate(' + sat.toFixed(2) + ')'); if (Math.abs(con - 1) > 0.01) f.push('contrast(' + con.toFixed(2) + ')'); if (Math.abs(bri - 1) > 0.01) f.push('brightness(' + bri.toFixed(2) + ')'); if (Math.abs(hue) > 0.5) f.push('hue-rotate(' + Math.round(hue) + 'deg)'); if (sep > 0.01) f.push('sepia(' + sep.toFixed(2) + ')');
    canvas.style.filter = f.join(' ');
    const tk = num(V.tinteF, 0, 0, 1); tint.style.display = tk > 0.01 ? 'block' : 'none'; tint.style.background = hexS(V.tinte, '#ffb070'); tint.style.opacity = tk.toFixed(2);
    const gr = num(V.grano, 0, 0, 1); grain.style.display = gr > 0.01 ? 'block' : 'none'; grain.style.opacity = (gr * 0.35).toFixed(3);
    const bh = num(V.barras, 0, 0, 1) * 9; for (const b of bars) b.style.height = bh ? bh.toFixed(1) + 'vh' : '0';
    try { const d = WORLD.gradMap.image.data, a = Math.round(num(V.tonoSombra, G0[0], 20, 200)), m = Math.round(Math.max(a, num(V.tonoMedio, G0[1], 60, 250))); d[0] = d[1] = d[2] = a; d[4] = d[5] = d[6] = m; WORLD.gradMap.needsUpdate = true; } catch (e) {}
    try { const k = num(V.contorno, 1, 0, 2.5); for (const o of WORLD.OUTS) { o.visible = k > 0.02; if (k > 0.02) o.scale.setScalar(1 + o.userData.hk * k); } WORLD.OUT.color.set(hexS(V.contornoC, '#' + OUT0.toString(16).padStart(6, '0'))); } catch (e) {}
    self.HM_SPEEDK = num(V.lineas, 1, 0, 2);
  }
  const prev = self.HM_EXTRA3; self.HM_EXTRA3 = p => { if (prev) prev(p); try { apply(p && p.visual); } catch (e) {} };
  try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); apply(localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' ? p.visual : null); } catch (e) { apply(null); }
  return { apply };
})();
self.HM_HMV = HMV;   // v15: «Comparar» lo apaga y lo vuelve a poner
} catch (e) { console.error('StudioHuman visual', e); }
/* ---------- bucle ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 79 : 69; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
mountStaff(false); staff.visible = false;   // sin bastón
resetRun();
let lastT = performance.now(), hudT = 0, shownState = '';
function frame(t) {
  requestAnimationFrame(frame);                                          // primero: aunque algo falle más abajo, el juego sigue andando
  const rdt = Math.max(0, Math.min(0.25, (t - lastT) / 1000)), dt = Math.min(0.05, rdt); lastT = t; self.HM_RDT = rdt;
  const now = t / 1000, pt0 = performance.now();
  try {
    slowStep(dt); let gdt = dt * SLOWM.k; if (HIT.stop > 0) { HIT.stop -= dt; gdt = dt * 0.06; }   // pausa de impacto: el golpe se siente
    const stS = STORY.pre(dt, now);                     // historia: prólogo, escenas y pausas
    if (stS === 0) {
      if (gdt > 0) update(gdt);
      if (!isFinite(pl.pos.x + pl.pos.y + pl.pos.z + pl.vel.x + pl.vel.y + pl.vel.z)) resetRun();
      updateCamera(dt, now);
      animate(gdt, now);
      updatePets(gdt, now);
      updateFoe(gdt, now); combatStep(gdt, now); updateFloats(gdt, now); updatePhase(gdt, now);
    } else if (stS === 2) { animate(gdt, now); updatePets(gdt, now); }
    else if (stS === 3) animate(gdt, now);
    STORY.post(dt, now);
  } catch (err) { console.error(err); if (self.HM_ERR) self.HM_ERR(err, 'cuadro'); }
  try { if (self.HM_FRAME) self.HM_FRAME(rdt, now); } catch (err) {}
  const pt1 = performance.now();
  try { renderer.render(scene, camera); } catch (err) { console.error(err); if (self.HM_ERR) self.HM_ERR(err, 'dibujo'); }
  { const P = self.HM_PERF || (self.HM_PERF = { u: 0, r: 0, n: 0 }), pt2 = performance.now(); if (P.n >= 120) { P.u *= 0.5; P.r *= 0.5; P.n *= 0.5; } P.u += pt1 - pt0; P.r += pt2 - pt1; P.n++; }   // rendimiento: medidor
  try {
  try { combatHUD(dt); } catch (err) { console.error(err); }
  hudT -= dt;
  if (hudT <= 0) {
    hudT = 0.05;
    $('#timer').textContent = fmt(run.time);
    const lbl = AN.atk ? 'Ataque' : pl.state === 'idle' && AN.sit > 0.5 ? 'Descansando' : (LABEL[pl.state] || pl.state);
    if (lbl !== shownState) { shownState = lbl; $('#state').textContent = lbl; $('#state').style.color = (pl.state === 'run' || pl.state === 'idle' || pl.state === 'air') ? 'var(--ink)' : 'var(--accent)'; }
  }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('#toast').classList.remove('show'); }
  if (xpPopT > 0) { xpPopT -= dt; if (xpPopT <= 0) { xpPopN = 0; drawXP(); } }
  } catch (err) { console.error(err); if (self.HM_ERR) self.HM_ERR(err, 'pantalla'); }
}
requestAnimationFrame(frame);
// (el cierre del juego está en 34-fin.js: así los módulos de después ven todo lo de arriba)
