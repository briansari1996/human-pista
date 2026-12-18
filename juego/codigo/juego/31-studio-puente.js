/* ---------- StudioHuman: lo que creas en el Studio llega al juego como datos (aspecto, animaciones, golpes y el lobo) ----------
   El juego no cambia su código cuando editas: lee un "paquete" (JSON) guardado por el Studio y lo aplica encima de lo suyo.
   Si algo del paquete falta o está mal, el juego usa lo original. Se actualiza en vivo (misma pestaña, otra pestaña o la nube). */
const HMD = (() => {
  const KEY = 'hm-studio-pack', ONK = 'hm-studio-on', BC = 'hm-studio';
  const SLOTS = ['quieto', 'caminar', 'trotar', 'correr', 'guardia', 'aire', 'meditar', 'sentado', 'voltereta', 'giro', 'lateral', 'muro', 'escalar', 'deslizar', 'esquivar', 'impulso', 'aterrizar'];
  const WSLOTS = ['quieto', 'caminar', 'trotar', 'correr', 'aire', 'sentado', 'echado', 'olfatear', 'aullar', 'morder', 'embestir'];
  const ACRO = { voltereta: 'flipT', giro: 'spinT', lateral: 'sideT' };   // acrobacias: su tiempo sale del propio truco (0→1)
  const LOCO = { caminar: 1, trotar: 1, correr: 1 };
  // pose de descanso del niño: es la misma base del Studio (con ella se calcula el modo «sumar encima»)
  const REST = { rootY: HIP, rootX: 0, rootZ: 0, rootSx: 0, rootSz: 0, pelY: 0, pelZ: 0, spX: 0.04, spY: 0, spZ: 0, hdX: 0, hdY: 0, hdZ: 0, shrug: 0, breath: 0,
    thL: 0, knL: 0.05, ftL: -0.05, thR: 0, knR: 0.05, ftR: -0.05, shL: 0.05, elL: -0.2, szL: 0.1, shR: 0.05, elR: -0.2, szR: -0.1,
    wrL: -0.12, wrR: -0.12, toL: 0, toR: 0, abL: 0.04, abR: -0.04, syL: 0, syR: 0, twL: 0.07, twR: -0.07, rlL: 0, rlR: 0, kvL: 0, kvR: 0, ptX: 0.05, fgL: 0.35, fgR: 0.35, cvL: 0, cvR: 0 };
  const M = { pack: null, on: true, rev: -1, W: {}, T: {}, WW: {}, WT: {}, db: null, dbRef: null, dbRev: -1, lastMsg: 0 };
  try { M.on = localStorage.getItem(ONK) !== '0'; } catch (e) {}
  const ok = o => !!o && typeof o === 'object' && o.app === 'StudioHuman';
  const hex = (v, d) => { if (typeof v === 'number' && isFinite(v)) return v; if (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v)) return parseInt(v.replace('#', ''), 16); return d; };
  const num = (v, d, a, b) => (typeof v === 'number' && isFinite(v)) ? Math.max(a, Math.min(b, v)) : d;
  const EASE = { lin: u => u, smooth: u => u * u * (3 - 2 * u), in: u => u * u, out: u => 1 - (1 - u) * (1 - u), step: () => 0,
  back: u => { const t = u - 1; return 1 + t * t * (2.70158 * t + 1.70158); }, snap: u => 1 - Math.pow(1 - u, 4),   // v11: se pasa y vuelve · golpe seco
  bounce: u => { const n = 7.5625, d = 2.75; return u < 1 / d ? n * u * u : u < 2 / d ? n * (u -= 1.5 / d) * u + 0.75 : u < 2.5 / d ? n * (u -= 2.25 / d) * u + 0.9375 : n * (u -= 2.625 / d) * u + 0.984375; } }; EASE.curva = EASE.smooth;   // HC13 · A8   // v11: rebote

  /* ----- lo original, para poder volver atrás en cualquier momento ----- */
  const O = {
    skin: mSkin.color.getHex(), skinDk: mSkinDk.color.getHex(), hair: mHairK.color.getHex(), eyes: mDark.color.getHex(), sash: mSash.color.getHex(), cloth: mCloth.color.getHex(),
    HPH: HPH.map(f => ({ sc: f.sc, head: f.head, hair: f.hair, pants: f.pants, band: f.band, beads: f.beads })),
    WPH: WPH.map(f => ({ fur: f.fur.slice(), ruff: f.ruff, eye: f.eye })),
    clav: armL.clav.position.x, shx: armL.sh.position.x, chestX: chestMesh.scale.x,
    atk: JSON.parse(JSON.stringify(ATK)), def: JSON.parse(JSON.stringify(ATKDEF)), chain: FLOW_CHAIN.slice(), jug: JUG_CHAIN.slice(),
    cheek: null
  };
  // grosor de brazos y piernas: se escala cada pieza (no el hueso) para que nada se deforme al doblar
  const meshesOf = g => g.children.filter(o => o.isMesh);
  const THICK = { arm: [], leg: [] };
  for (const A of [armL, armR]) for (const g of [A.sh, A.el]) for (const m of meshesOf(g)) THICK.arm.push({ m, x: m.scale.x, z: m.scale.z });
  for (const L of [legL, legR]) for (const g of [L.hip, L.kn]) for (const m of meshesOf(g)) THICK.leg.push({ m, x: m.scale.x, z: m.scale.z });
  // materiales del lobo que no tienen nombre (pulsera y cuentas): se buscan por su color original
  const WOLF = { band: [], bead: [], ok: false };
  function wolfMats() {
    if (WOLF.ok) return; const D = PETS.find(p => p.dog); if (!D) return;
    D.g.traverse(o => { if (!o.isMesh || !o.material || !o.material.color) return; const h = o.material.color.getHex(); if (h === 0xc0392b && !WOLF.band.includes(o.material)) WOLF.band.push(o.material); if (h === 0x2bb5a5 && !WOLF.bead.includes(o.material)) WOLF.bead.push(o.material); });
    WOLF.ok = true;
  }

  /* ----- leer el paquete ----- */
  function readLocal() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return ok(o) ? o : null; } catch (e) { return null; } }
  function counts(p) {
    if (!p) return { anim: 0, golpes: 0, look: false };
    const anim = Object.values(p.anim || {}).filter(c => c && c.on !== false && Array.isArray(c.keys) && c.keys.length).length;
    const golpes = Object.keys((p.golpes && p.golpes.atk) || {}).length;
    const L = p.look || {}, look = !!(L.nino && Object.keys(L.nino).length > 1) || !!(L.lobo && Object.keys(L.lobo).length > 1);
    const W = p.mundo || {}, mundo = (W.props && W.props.length) || (W.amb && Object.keys(W.amb).length) || (W.animales && Object.keys(W.animales).length) ? 1 : 0;
    return { anim, golpes, look, mundo };
  }

  /* ----- aspecto: el niño (por fase) y el lobo (por fase) ----- */
  function applyLook() {
    const p = M.on && M.pack ? M.pack : null, N = (p && p.look && p.look.nino) || {}, Lb = (p && p.look && p.look.lobo) || {};
    const skin = hex(N.piel, O.skin);
    mSkin.color.setHex(skin);
    try { BAND.show(N.panoleta === true); } catch (e) {}                 // la pañoleta ya no va (salvo que la actives en el Studio)
    mSkinDk.color.setHex(N.piel !== undefined ? new THREE.Color(skin).multiplyScalar(0.86).getHex() : O.skinDk);
    mHairK.color.setHex(hex(N.pelo, O.hair)); mDark.color.setHex(hex(N.ojos, O.eyes));
    mSash.color.setHex(hex(N.faja, O.sash)); mCloth.color.setHex(hex(N.vendas, O.cloth));
    for (const e of PH_MATS) { if (e.m === mSkin) e.c = mSkin.color.getHex(); else if (e.m === mSkinDk) e.c = mSkinDk.color.getHex(); else if (e.m === mSash) e.c = mSash.color.getHex(); else if (e.m === mCloth) e.c = mCloth.color.getHex(); }
    const ck = self.HM_CHEEK; if (ck) { if (O.cheek === null) O.cheek = { c: ck.color.getHex(), a: ck.opacity }; ck.color.setHex(hex(N.mejilla, O.cheek.c)); ck.opacity = num(N.mejillaA, O.cheek.a, 0, 0.9); }
    const sh = num(N.hombros, 1, 0.85, 1.15);
    for (const [A, sd] of [[armL, 1], [armR, -1]]) { A.clav.position.x = O.clav * sh * sd; A.sh.position.x = O.shx * sh * sd; }
    chestMesh.scale.x = O.chestX * num(N.torso, 1, 0.85, 1.2);
    const ta = num(N.brazos, 1, 0.75, 1.35), tl = num(N.piernas, 1, 0.8, 1.3);
    for (const t of THICK.arm) t.m.scale.set(t.x * ta, t.m.scale.y, t.z * ta);
    for (const t of THICK.leg) t.m.scale.set(t.x * tl, t.m.scale.y, t.z * tl);
    const F = Array.isArray(N.fases) ? N.fases : [];
    HPH.forEach((f, i) => {
      const o = O.HPH[i], u = F[i] || {};
      f.sc = num(u.sc, o.sc, 0.4, 1.3); f.head = num(u.head, o.head, 0.7, 1.9); f.hair = num(u.hair, o.hair, 0, 1);
      f.pants = hex(u.pants, o.pants); f.band = hex(u.band, o.band); f.beads = typeof u.beads === 'boolean' ? u.beads : o.beads;
    });
    try { if (PH.i >= 0) phaseApply(PH.i, true); } catch (e) {}
    // lobo
    const WF = Array.isArray(Lb.fases) ? Lb.fases : [];
    WPH.forEach((f, i) => {
      const o = O.WPH[i], u = WF[i] || {};
      const viv = num(u.viv, 1, 0.3, 3); f.fur = [0, 1, 2].map(k => vivid(hex(u.fur && u.fur[k], o.fur[k]), viv));   // v9b: viveza del color f.ruff = num(u.ruff, o.ruff, 0.3, 2.2); f.eye = num(u.eye, o.eye, 0, 2.5);
      const ec = u.ojos !== undefined ? u.ojos : Lb.ojos; if (ec !== undefined) f.eyeC = hex(ec, undefined); else delete f.eyeC;
    });
    wolfMats();
    for (const m of WOLF.band) m.color.setHex(hex(Lb.pulsera, 0xc0392b));
    for (const m of WOLF.bead) m.color.setHex(hex(Lb.cuentas, 0x2bb5a5));
    const D = PETS.find(q => q.dog);
    if (D) { try { wolfLook(D); petApplyGrowth(D); } catch (e) {} }
    pupScale();
  }
  // tamaño, orejas, cola y cabeza del lobo (se llama después de su crecimiento normal)
  const wolfF = (Lb, ph) => { const F = (Lb.fases && Lb.fases[ph]) || {}; return (k, d, a, b) => num(F['f_' + k] !== undefined ? F['f_' + k] : Lb[k], d, a, b); };   // cada fase puede tener sus propias proporciones
  function wolfScale(P, ph) {
    if (!P || !P.dog) return;
    const Lb = (M.on && M.pack && M.pack.look && M.pack.look.lobo) || {}; ph = ph | 0;
    const g = wolfF(Lb, ph), tam = g('tam', 1, 0.6, 1.6), ore = g('orejas', 1, 0.5, 1.8), col = g('cola', 1, 0.5, 1.8), cab = g('cabeza', 1, 0.75, 1.4), man = g('manos', 1, 0.6, 1.6);
    if (P.legs) for (const L of P.legs) if (L.paw) L.paw.scale.multiplyScalar(man);
    if (P.hm3d && P.hm3d.zk) { const F = (Lb.fases && Lb.fases[ph]) || {}; P.hm3d.zk.value.set(num(F.mk_claro, 1, 0, 1.6), num(F.mk_oscuro, 1, 0, 1.6)); }
    if (self.HM_WPH !== ph) { self.HM_WPH = ph; if (self.HM_RESHAPE) try { self.HM_RESHAPE(); } catch (e) {} }
    P.g.scale.multiplyScalar(tam); P.head.scale.multiplyScalar(cab);
    for (const e of P.ears) e.scale.multiplyScalar(ore);
    if (P.tail && P.tail[0]) P.tail[0].scale.setScalar(col);
  }
  const PUP0 = { done: false, head: null, ears: [], tail: null };
  function pupScale() {                                   // el cachorro del prólogo es una copia del lobo: lleva las mismas proporciones
    const S = STORY.pupRig && STORY.pupRig(); if (!S || !S.PJ || !S.PJ.head) return;
    const PJ = S.PJ;
    if (!PUP0.done) { PUP0.done = true; PUP0.head = PJ.head.scale.x; PUP0.ears = (PJ.ears || []).map(e => e.scale.x); PUP0.tail = PJ.tail && PJ.tail[0] ? PJ.tail[0].scale.x : 1; }
    const Lb = (M.on && M.pack && M.pack.look && M.pack.look.lobo) || {};
    const g = wolfF(Lb, 0);
    PJ.head.scale.setScalar(PUP0.head * g('cabeza', 1, 0.75, 1.4));
    (PJ.ears || []).forEach((e, i) => e.scale.setScalar(PUP0.ears[i] * g('orejas', 1, 0.5, 1.8)));
    if (PJ.tail && PJ.tail[0]) PJ.tail[0].scale.setScalar(PUP0.tail * g('cola', 1, 0.5, 1.8));
  }

  /* ----- golpes: las poses de preparación, golpe y seguimiento, con sus tiempos ----- */
  function applyGolpes() {
    for (const k of Object.keys(ATK)) delete ATK[k]; Object.assign(ATK, JSON.parse(JSON.stringify(O.atk)));
    for (const k of Object.keys(ATKDEF)) delete ATKDEF[k]; Object.assign(ATKDEF, JSON.parse(JSON.stringify(O.def)));
    FLOW_CHAIN.length = 0; FLOW_CHAIN.push(...O.chain); JUG_CHAIN.length = 0; JUG_CHAIN.push(...O.jug);
    const G = M.on && M.pack && M.pack.golpes;
    if (G && G.atk) { try { tlLoad({ atk: G.atk, def: G.def || {}, chain: G.chain, jug: G.jug }); } catch (e) {} }
  }

  /* ----- evaluar una animación (fotogramas clave con suavizado) en el instante u (0..1) ----- */
  /* variantes: cada vuelta del movimiento elige una (sin repetir la anterior) y entra mezclándose; además la fuerza cambia un poco en cada vuelta */
  function evalV(C, u, base, field) {
    const S = Array.isArray(C.sets) && C.sets.length > 1 ? C.sets : null, va = num(C.varA, 0, 0, 1);
    if (!S && !va) return evalClip(C, u, base, field);
    if (S && !C._lk) { C._lk = 1; S[Math.min(S.length - 1, Math.max(0, C.vi | 0))] = C.keys; }
    if (field !== 'b') { const lu = C._lu; C._lu = u; const wrap = lu !== undefined && u < lu - 0.4;   // Creator v3.2: cambia de versión cada «vEvery» vueltas
      if (wrap) C._wc = (C._wc || 0) + 1;
      if (wrap && C._vi !== undefined && C._wc % Math.max(1, C.vEvery | 0 || 1)) { C._pv = C._vi; C._pa = C._amp || 1; }
      else if (C._vi === undefined || wrap) { C._pv = C._vi || 0; C._pa = C._amp || 1; let i = 0; if (S) { i = Math.floor(Math.random() * S.length); if (i === C._pv) i = (i + 1) % S.length; } C._vi = i; C._amp = 1 + (Math.random() * 2 - 1) * va * 0.45; } }
    const sub = i => { if (!S) return C; const sc = C._sc || (C._sc = []); return sc[i] || (sc[i] = { keys: Array.isArray(S[i]) && S[i].length ? S[i] : C.keys, loop: C.loop }); };
    const a = evalClip(sub(C._vi || 0), u, base, field), k0 = Math.min(1, u / 0.22), k = k0 * k0 * (3 - 2 * k0), bs = j => (base && base[j] !== undefined ? base[j] : 0);
    let out = a;
    if (S && C._pv !== C._vi && k < 1) { const b = evalClip(sub(C._pv || 0), u, base, field); out = {}; for (const j in a) out[j] = (b[j] !== undefined ? b[j] : bs(j)) * (1 - k) + a[j] * k; for (const j in b) if (!(j in out)) out[j] = b[j] * (1 - k) + bs(j) * k; }
    if (va && field !== 'b' && (C.mode || 'add') !== 'adj') { const amp = (C._pa || 1) * (1 - k) + (C._amp || 1) * k; if (out === a) out = Object.assign({}, a); for (const j in out) out[j] = bs(j) + (out[j] - bs(j)) * amp; }
    return out;
  }
  function evalPJ(K, u, J, base, field, loop) {                 // v11: cada articulación con sus propios fotogramas (línea de tiempo por articulación)
    const out = {};
    for (const j of J) {
      let a = null, b = null, first = null, last = null;
      for (const k of K) { const P = k[field] || k.p; if (P[j] === undefined) continue; if (!first) first = k; last = k; if (k.t <= u) a = k; else if (!b) b = k; }
      if (!first) { out[j] = base[j] || 0; continue; }
      let ta, tb;
      if (!a) { if (loop && last !== first) { a = last; ta = a.t - 1; } else { a = first; ta = a.t; } } else ta = a.t;
      if (!b) { if (loop && last !== first) { b = first; tb = b.t + 1; } else { b = a; tb = ta; } } else tb = b.t;
      const span = tb - ta, x = span > 1e-6 ? Math.max(0, Math.min(1, (u - ta) / span)) : 0, ez = (a.e && a.e[j]) || a.ease, e = HM_CURVA.of(EASE, a, ez)(x);
      const va = (a[field] || a.p)[j], vb = (b[field] || b.p)[j]; out[j] = va + (vb - va) * e;
    }
    return out;
  }
  function evalClip(C, u, base, field) {
    field = field || 'p';
    const K = C._sorted || (C._sorted = C.keys.filter(k => k && typeof k.t === 'number' && k.p).sort((a, b) => a.t - b.t));
    const out = {}; if (!K.length) return out;
    const J = C._j || (C._j = Array.from(new Set(K.flatMap(k => Object.keys(k.p)))));
    const loop = C.loop !== false;
    if (C.pj) return evalPJ(K, u, J, base || {}, field, loop);
    let a = null, b = null, ta = 0, tb = 1;
    if (K.length === 1) { a = b = K[0]; }
    else {
      for (let i = 0; i < K.length; i++) if (K[i].t <= u) a = K[i];
      for (let i = K.length - 1; i >= 0; i--) if (K[i].t > u) b = K[i];
      if (!a) { if (loop) { a = K[K.length - 1]; ta = a.t - 1; } else a = K[0]; }
      else ta = a.t;
      if (!b) { if (loop) { b = K[0]; tb = b.t + 1; } else b = K[K.length - 1]; }
      else tb = b.t;
    }
    const span = tb - ta, x = span > 1e-6 ? Math.max(0, Math.min(1, (u - ta) / span)) : 0, e = HM_CURVA.of(EASE, a, a.ease)(x);
    const pa = a[field] || a.p, pb = b[field] || b.p;
    for (const j of J) { const va = pa[j] !== undefined ? pa[j] : base[j] || 0, vb = pb[j] !== undefined ? pb[j] : base[j] || 0; out[j] = va + (vb - va) * e; }
    return out;
  }
  const clipOK = C => !!C && C.on !== false && Array.isArray(C.keys) && C.keys.length > 0;
  const step = (W, k, target, dt, rate) => (W[k] = (W[k] || 0) + (target - (W[k] || 0)) * (1 - Math.exp(-dt * (rate || 10))));

  /* ----- el niño: se mezcla encima de la animación del juego, justo antes de los resortes ----- */
  function pose(q, s, hs, dt, now) {
    if (!M.on || !M.pack || !M.pack.anim || dt <= 0) return;
    const A = phAnim(M.pack.anim, 'nino', typeof PH !== 'undefined' ? PH.i | 0 : 0), t = {}, ground = pl.ground;   // v9b: animación propia de la fase del niño
    const moving = ground && (s === 'run' || s === 'runcharge' || (s === 'prejump' && hs > 0.5));
    if (moving) { const r = AN.run, ww = 1 - smooth(r / 0.5), wr = smooth((r - 0.5) / 0.5); t.caminar = ww; t.correr = wr; t.trotar = Math.max(0, 1 - ww - wr); }
    if (s === 'idle' && ground) {
      const sit = AN.sitT || 0, med = AN.medT >= 0 ? smooth(AN.medT / 0.8) : 0;
      if (pl.guard) t.guardia = 1; else { t.quieto = (1 - sit) * (1 - med); t.sentado = sit; t.meditar = med; }
    }
    if (s === 'air' && !(AN.flipT > 0 || AN.spinT > 0 || AN.sideT > 0 || AN.trk)) t.aire = 1;
    // parkour y acrobacias
    if (AN.flipT > 0) t.voltereta = 1; else if (AN.spinT > 0 || AN.trk) t.giro = 1; if (AN.sideT > 0) t.lateral = 1;
    if (s === 'wallrun') t.muro = 1;
    if (s === 'wallclimb' || s === 'climb' || s === 'wallslide') t.escalar = 1;
    if (s === 'slide') t.deslizar = 1;
    if (s === 'dodge' || s === 'roll') t.esquivar = 1;
    if (s === 'runcharge' || s === 'prejump' || s === 'charge' || s === 'skid') t.impulso = 1;
    if (ground && (AN.land || 0) > 0.04 && s !== 'slide') { t.aterrizar = Math.min(1, AN.land * 1.6); M.landMax = Math.max(M.landMax || 0, AN.land); } else M.landMax = 0;
    const busy = !!AN.atk;
    const XU = {}; let XK = [];   // Entrega 6: movimientos nuevos (gancho, barra, mortal con giro, de pared, apoyado…) que avisa juego/40
    if (self.HM_SLOTX) try { const X = self.HM_SLOTX(); for (const k in X) { t[k] = X[k][0]; if (X[k][1] !== undefined && X[k][1] !== null) XU[k] = X[k][1]; } XK = Object.keys(X); } catch (e) {}
    for (const k of XK.length ? SLOTS.concat(XK.filter(x => !SLOTS.includes(x))) : SLOTS) {
      const C = A['nino.' + k], want = clipOK(C) && !busy ? (t[k] || 0) * num(C.mix, 1, 0, (C.mode || 'add') === 'rep' ? 1 : 2) : 0, prev = M.W[k] || 0;
      const w = step(M.W, k, want, dt, 9);
      if (w < 0.002) { M.T[k] = 0; continue; }
      const dur = num(C.dur, 1, 0.05, 30);
      let u;
      if (XU[k] !== undefined) u = XU[k];
      else if (LOCO[k] && C.sync !== false) u = (((AN.phase / (Math.PI * 2)) % 1) + 1 + num(C.off, 0, -1, 1)) % 1;
      else if (k === 'aire') { const at = AN.airT || 0; u = C.loop ? (at / dur) % 1 : Math.min(1, at / dur); }
      else if (ACRO[k]) u = k === 'giro' && AN.trk ? Math.min(1, AN.trk.t / (AN.trk.dur || 0.7)) : Math.min(1, AN[ACRO[k]] || 0);
      else if (k === 'aterrizar') u = Math.min(1, 1 - (AN.land || 0) / Math.max(0.05, M.landMax || 1));
      else { if (prev < 0.002) M.T[k] = 0; M.T[k] = (M.T[k] || 0) + dt * num(C.speed, 1, 0.1, 4) / dur; u = C.pp ? (M.T[k] % 2 < 1 ? M.T[k] % 2 : 2 - M.T[k] % 2) : C.loop === false ? Math.min(1, M.T[k]) : M.T[k] % 1; }   // v10: ida y vuelta
      const v = evalV(C, u, REST, 'p'), m = C.mode || 'add', vb = m === 'adj' ? evalV(C, u, REST, 'b') : null;
      for (const j in v) {
        if (!(j in q)) continue;
        if (m === 'adj') q[j] += (v[j] - (vb[j] !== undefined ? vb[j] : v[j])) * w;          // ajustar: solo tus diferencias sobre el movimiento del juego
        else if (m === 'add') q[j] += (v[j] - (REST[j] || 0)) * w;                         // sumar: lo que te alejas de la pose de descanso
        else q[j] += (v[j] - q[j]) * w;                                                    // reemplazar
      }
      if (Array.isArray(C.capas)) for (const L of C.capas.slice(0, 3)) {                  // HC10 · capas: otro movimiento se suma encima (respirar + correr)
        const C2 = L && A['nino.' + L.k]; if (!clipOK(C2) || C2 === C) continue; const tk = 'L:' + k + ':' + L.k;
        M.T[tk] = (M.T[tk] || 0) + dt * num(C2.speed, 1, 0.1, 4) / num(C2.dur, 1, 0.05, 30); const v2 = evalV(C2, M.T[tk] % 1, REST, 'p'), lw = w * num(L.w, 0.5, 0, 1.5);
        for (const j in v2) if (j in q) q[j] += (v2[j] - (REST[j] || 0)) * lw;
      }
      if (Array.isArray(C.ev) && self.HM_ANX) try { HM_ANX.ev('nino', k, C, u, w); } catch (e) {}   // HC10 · momentos: pasos y caras
    }
  }

  /* ----- el lobo (y el cachorro del prólogo): capas que se suman encima de su movimiento natural ----- */
  function vivid(hx, k) { if (!(k > 0) || k === 1) return hx; const c = new THREE.Color(hx), h = {}; c.getHSL(h); c.setHSL(h.h, Math.min(1, h.s * k), clamp(h.l + (k - 1) * (0.5 - h.l) * 0.12, 0, 1)); return c.getHex(); }
  function phAnim(A, who, ph) {                            // v9b: 'lobo.correr@2' = la animación de correr solo para la fase 2; si no hay, vale la general
    if (!A) return {};
    if (!Object.prototype.hasOwnProperty.call(A, '__ph')) Object.defineProperty(A, '__ph', { value: {}, writable: true, enumerable: false, configurable: true });
    const key = who + ph; if (A.__ph[key]) return A.__ph[key];
    const R = Object.assign({}, A);
    for (const k in A) { const m = /^(nino|lobo)\.(\w+)@(\d+)$/.exec(k); if (m && m[1] === who && +m[3] === ph && clipOK(A[k])) R[m[1] + '.' + m[2]] = A[k]; }
    return (A.__ph[key] = R);
  }
  function hmAdd(o, ax, v) {                               // suma una rotación sin acumularla cuadro a cuadro
    if (!o) return; const u = o.userData, k = 'hm' + ax, prev = u[k] || 0, set = u[k + 's'];
    if (set !== undefined && o.rotation[ax] === set) o.rotation[ax] -= prev;
    o.rotation[ax] += v; u[k] = v; u[k + 's'] = o.rotation[ax];
  }
  function hmAddY(o, v) {
    if (!o) return; const u = o.userData, prev = u.hmpy || 0, set = u.hmpys;
    if (set !== undefined && o.position.y === set) o.position.y -= prev;
    o.position.y += v; u.hmpy = v; u.hmpys = o.position.y;
  }
  function wolf(R, ph01, dt, now, hs, air) {
    const A = phAnim((M.on && M.pack && M.pack.anim) || {}, 'lobo', R.dog ? (self.HM_WPH | 0) : 0), any = WSLOTS.some(k => clipOK(A['lobo.' + k]));   // v9b: animación propia de la fase del lobo
    if (!any && !(R.hmBite > 0) && !(R.hmDashT > 0) && !R.hmUsed && !R.hmLeg) return; R.hmUsed = any || R.hmBite > 0 || R.hmDashT > 0;
    const o = {};
    if (any && dt > 0) {
      const t = {};
      if (air) t.aire = 1;
      else if (clipOK(A['lobo.trotar'])) { const wq = 1 - smooth(hs / 0.6), wr = smooth((hs - 3.6) / 1.4), wt = smooth((hs - 1.6) / 1) * (1 - wr); t.quieto = wq; t.correr = wr * (1 - wq); t.trotar = wt * (1 - wq); t.caminar = Math.max(0, 1 - wq - t.correr - t.trotar); }
      else { const wq = 1 - smooth(hs / 0.6), wr = smooth((hs - 2.4) / 1.8); t.quieto = wq; t.correr = wr * (1 - wq); t.caminar = Math.max(0, 1 - wq - t.correr); }
      const act = R.act && R.act.kind;
      if ((R.sit || 0) > 0.05) { t.sentado = Math.min(1, R.sit); t.quieto = (t.quieto || 0) * (1 - R.sit); }
      if ((R.lie || 0) > 0.05 || R.sleep) { t.echado = R.sleep ? 1 : Math.min(1, R.lie); t.quieto = (t.quieto || 0) * (1 - t.echado); t.sentado = (t.sentado || 0) * (1 - t.echado); }
      if ((R.sniffW || 0) > 0.05) t.olfatear = R.sniffW;
      if (act === 'howl') t.aullar = 1;
      if ((R.hmBite || 0) > 0) t.morder = 1;
      if ((R.hmDashT || 0) > 0) t.embestir = 1;
      for (const k of WSLOTS) {
        const C = A['lobo.' + k], want = clipOK(C) ? (t[k] || 0) * num(C.mix, 1, 0, 2) : 0, prev = R.hmW && R.hmW[k] || 0;
        R.hmW = R.hmW || {}; R.hmT = R.hmT || {};
        const w = step(R.hmW, k, want, dt, 8);
        if (w < 0.002) { R.hmT[k] = 0; continue; }
        const dur = num(C.dur, 1, 0.05, 30);
        let u;
        if ((k === 'caminar' || k === 'trotar' || k === 'correr') && C.sync !== false && ph01 !== null) u = (((ph01 + num(C.off, 0, -1, 1)) % 1) + 1) % 1;
        else { if (prev < 0.002) R.hmT[k] = 0; R.hmT[k] += dt * num(C.speed, 1, 0.1, 4) / dur; u = C.pp ? (R.hmT[k] % 2 < 1 ? R.hmT[k] % 2 : 2 - R.hmT[k] % 2) : C.loop === false ? Math.min(1, R.hmT[k]) : R.hmT[k] % 1; }   // v10: ida y vuelta
        const v = evalV(C, u, {});
        for (const j in v) o[j] = (o[j] || 0) + v[j] * w;
        if (Array.isArray(C.capas)) for (const L of C.capas.slice(0, 3)) {                // HC10 · capas
          const C2 = L && A['lobo.' + L.k]; if (!clipOK(C2) || C2 === C) continue; const tk = 'L:' + k + ':' + L.k;
          R.hmT[tk] = (R.hmT[tk] || 0) + dt * num(C2.speed, 1, 0.1, 4) / num(C2.dur, 1, 0.05, 30); const v2 = evalV(C2, R.hmT[tk] % 1, {}), lw = w * num(L.w, 0.5, 0, 1.5);
          for (const j in v2) o[j] = (o[j] || 0) + v2[j] * lw;
        }
        if (Array.isArray(C.ev) && self.HM_ANX) try { HM_ANX.ev('lobo', k, C, u, w, R); } catch (e) {}
      }
    }
    if ((R.hmBite || 0) > 0 && dt > 0) {                     // mordida (cuando lo manejas): el cuello se estira y la cabeza muerde
      R.hmBite = Math.max(0, R.hmBite - dt); const b = Math.sin(Math.PI * (1 - R.hmBite / 0.32));
      if (!clipOK(A['lobo.morder'])) { o.nx = (o.nx || 0) - 0.45 * b; o.hx = (o.hx || 0) + 0.35 * b; o.bx = (o.bx || 0) + 0.12 * b; o.ex = (o.ex || 0) - 0.4 * b; o.p0u = (o.p0u || 0) - 0.3 * b; o.p1u = (o.p1u || 0) - 0.3 * b; }
    }
    if ((R.hmDashT || 0) > 0 && dt > 0) { R.hmDashT = Math.max(0, R.hmDashT - dt); if (!clipOK(A['lobo.embestir'])) { o.bh = (o.bh || 0) - 0.35; o.ex = (o.ex || 0) - 0.6; o.tx = (o.tx || 0) - 0.4; o.hx = (o.hx || 0) + 0.15; } }
    const g = j => o[j] || 0;
    hmAdd(R.body, 'x', g('bx')); hmAdd(R.body, 'y', g('by')); hmAdd(R.body, 'z', g('bz')); hmAddY(R.body, g('bh') * 0.12 + (R.hmLeg || 0));   // v9: patas más largas = cuerpo más alto
    hmAdd(R.front, 'x', g('fx')); hmAdd(R.rear, 'x', g('rx')); hmAdd(R.front, 'z', g('fz')); hmAdd(R.rear, 'y', g('ry')); hmAdd(R.front, 'y', g('fy')); hmAdd(R.rear, 'z', g('rz')); hmAdd(R.neck, 'z', g('nz'));
    hmAdd(R.neck, 'x', g('nx')); hmAdd(R.neck, 'y', g('ny'));
    hmAdd(R.head, 'x', g('hx')); hmAdd(R.head, 'y', g('hy')); hmAdd(R.head, 'z', g('hz'));
    (R.ears || []).forEach((e, i) => { hmAdd(e, 'y', g('ey') * (i % 2 ? 1 : -1)); hmAdd(e, 'x', g('ex') + g(i % 2 ? 'er' : 'el')); hmAdd(e, 'z', g('ez') * (i % 2 ? 1 : -1)); });
    const T = R.tail || []; if (T[0]) { hmAdd(T[0], 'x', g('tx')); hmAdd(T[0], 'y', g('ty')); }
    for (let i = 1; i < T.length; i++) { hmAdd(T[i], 'x', g('tc') / Math.max(1, T.length - 1) + (i >= T.length - 2 ? g('tp') / 2 : 0)); hmAdd(T[i], 'y', g('ts') * Math.sin(i / (T.length - 1) * Math.PI * 2) * 0.5); }   // v9: punta y forma de S
    (R.legs || []).forEach((L, i) => { hmAdd(L.up, 'x', g('p' + i + 'u')); hmAdd(L.lo, 'x', g('p' + i + 'l')); hmAdd(L.paw, 'x', g('p' + i + 'p')); hmAdd(L.up, 'y', g('p' + i + 't')); hmAdd(L.up, 'z', g('p' + i + 's') * (Math.sign(L.up.position.x) || (i % 2 ? -1 : 1))); });   // v9: muñeca y apertura
    if (self.HM_FP) { try { const PL = M.on && M.pack && M.pack.look && M.pack.look.lobo && M.pack.look.lobo.puntos; if (PL && PL.length) HM_FP.apply(HM_FP.rigMeshes(R), R, PL, g); } catch (e) {} }   // v13: puntos libres
  }

  /* ----- aplicar un paquete nuevo ----- */
  function apply(p, why) {
    if (p !== undefined) { M.pack = p; M.rev = p ? (p.rev || 0) : -1; }
    if (M.pack && M.pack.anim) { for (const C of Object.values(M.pack.anim)) if (C) { delete C._sorted; delete C._j; } if (M.pack.anim.__ph) M.pack.anim.__ph = {}; }
    applyLook(); applyGolpes(); drawUI();
    if (self.HM_EXTRA) { try { self.HM_EXTRA(M.on ? M.pack : null, why); } catch (e) { console.error(e); } }   // forma, mundo y animales (segunda parte)
    if (self.HM_EXTRA3) { try { self.HM_EXTRA3(M.on ? M.pack : null, why); } catch (e) { console.error(e); } }   // control del juego y accesorios (tercera parte)
    if (why === 'live') { const now = performance.now(); if (now - M.lastMsg > 1500) { M.lastMsg = now; try { flash('HumanCreator · cambios aplicados', '#9ffff2'); } catch (e) {} } }
  }
  function setOn(v) { M.on = !!v; try { localStorage.setItem(ONK, M.on ? '1' : '0'); } catch (e) {} apply(undefined); try { flash(M.on ? 'Tus creaciones: activadas' : 'Juego original (tus creaciones en pausa)', '#9ffff2'); } catch (e) {} }
  function incoming(p, why) { if (self.HM_NOLIVE) return; if (!ok(p)) return; if ((p.rev || 0) === M.rev && M.pack) return; apply(p, why); }

  /* ----- botones del juego ----- */
  function drawUI() {
    const c = counts(M.pack), b = document.getElementById('bHmOn'), i = document.getElementById('hmInfo');
    if (b) b.textContent = 'Mis creaciones: ' + (M.on ? 'sí' : 'no');
    if (i) i.textContent = !M.pack ? 'Todavía no hay nada creado en el Studio.' : (c.look ? 'Personaje editado · ' : '') + (c.mundo ? 'Mundo editado · ' : '') + c.anim + (c.anim === 1 ? ' animación' : ' animaciones') + ' · ' + c.golpes + ' golpe' + (c.golpes === 1 ? '' : 's') + (M.on ? '' : ' (en pausa)');
  }
  function openStudio() { try { localStorage.setItem('hm-studio-from', 'game'); } catch (e) {} location.href = 'creator.html'; }
  for (const id of ['bHmStudio', 'stStudio', 'bHmStudio2']) { const el = document.getElementById(id); if (el) el.addEventListener('click', openStudio); }
  { const el = document.getElementById('bHmOn'); if (el) el.addEventListener('click', () => setOn(!M.on)); }

  /* ----- en vivo: otra pestaña del Studio, el mismo navegador o la nube ----- */
  addEventListener('storage', e => { if (e.key === KEY) incoming(readLocal(), 'live'); if (e.key === ONK) { M.on = e.newValue !== '0'; apply(undefined); } });
  try { const ch = new BroadcastChannel(BC); ch.onmessage = e => { if (e.data && e.data.type === 'pack') incoming(readLocal() || e.data.pack, 'live'); }; } catch (e) {}
  addEventListener('pageshow', () => { const p = readLocal(); if (p && (p.rev || 0) !== M.rev) incoming(p, 'live'); });
  (async () => {                                           // nube (si el visor la ofrece): lo que guardas en el Studio desde otro aparato
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return;
      const db = await window.claude.use('db'); if (!db) return;
      M.db = db; M.dbRef = db.doc('studio/pack');
      M.dbRef.onSnapshot(snap => {
        try {
          if (!snap.exists) return; const d = snap.data() || {}, p = JSON.parse(d.json || 'null');
          if (!ok(p) || self.HM_FIJA) return; const loc = readLocal();
          if (!loc || (p.t || 0) > (loc.t || 0)) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} incoming(p, 'live'); }
        } catch (e) {}
      }, () => {});
    } catch (e) {}
  })();

  /* ----- arranque ----- */
  self.HM_POSE = pose; self.HM_WSCALE = wolfScale; self.HM_WOLF = wolf;
  self.HM_PACKREF = { get: () => M.pack, set: p => { M.pack = p; M.rev = p ? (p.rev || 0) : -1; }, db: () => M.db, on: () => M.on, setOn: v => { M.on = !!v; }, REST, LOCO, ACRO };   // Creator en la pista: edita el mismo paquete en vivo
  M.pack = readLocal(); M.rev = M.pack ? (M.pack.rev || 0) : -1;
  apply(undefined);
  if (M.pack && M.on) { const c = counts(M.pack); if (c.anim || c.golpes || c.look || c.mundo) setTimeout(() => { try { flash('HumanCreator activo', '#9ffff2'); } catch (e) {} }, 1200); }
  return { M, apply, setOn, evalClip, REST, counts };
})();
