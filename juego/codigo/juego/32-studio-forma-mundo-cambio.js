/* ---------- StudioHuman (segunda parte): forma del cuerpo, el mundo (ambiente y animales) y cambiar entre el niño y el lobo ---------- */
const HMX = (() => {
  const hex = (v, d) => { if (typeof v === 'number' && isFinite(v)) return v; if (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v)) return parseInt(v.replace('#', ''), 16); return d; };
  const num = (v, d, a, b) => (typeof v === 'number' && isFinite(v)) ? Math.max(a, Math.min(b, v)) : d;
  const near3 = (o, x, y, z) => Math.abs(o.position.x - x) < 2e-3 && Math.abs(o.position.y - y) < 2e-3 && Math.abs(o.position.z - z) < 2e-3;
  const snap = o => ({ o, px: o.position.x, py: o.position.y, pz: o.position.z, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z });
  const cylOrSphere = m => m.geometry && /Sphere|Cylinder|Capsule/.test(m.geometry.type || '');

  /* ===== forma del niño: piezas de la cara, cuello, cintura, cadera, largo de brazos, manos y pies ===== */
  const B = { headM: head.children.filter(o => o.isMesh) };
  B.nose = B.headM.find(o => near3(o, 0, 0.12, 0.122));
  B.ears = B.headM.filter(o => Math.abs(Math.abs(o.position.x) - 0.112) < 2e-3 && Math.abs(o.position.y - 0.13) < 2e-3);
  B.brows = B.headM.filter(o => Math.abs(Math.abs(o.position.x) - 0.041) < 2e-3 && Math.abs(o.position.y - 0.172) < 2e-3);
  B.eyes = EYES.map(snap); B.browS = B.brows.map(snap);
  B.neckY = neck.position.y; B.neckM = neck.children.filter(o => o.isMesh).map(snap);
  B.waist = spine.children.filter(o => o.isMesh).map(snap); B.hips = pelvis.children.filter(o => o.isMesh).map(snap);
  B.legX = legL.hip.position.x;
  B.armSeg = [armL, armR].map(A => ({ A, up: A.sh.children.filter(o => o.isMesh).map(snap), lo: A.el.children.filter(o => o.isMesh).map(snap), elY: A.el.position.y, wrY: A.wr.position.y }));
  // musculatura: de niño el torso es liso y los brazos delgados; los músculos aparecen con las fases (y con «Musculatura» del Studio)
  const MUS = (() => {
    const L = [], add = (par, test, k) => { for (const o of par.children) if (o.isMesh && test(o)) L.push(Object.assign({ o, sx: 1, sy: 1, sz: 1 }, k)); };
    const at = (x, y, z) => o => Math.abs(Math.abs(o.position.x) - x) < 2e-3 && Math.abs(o.position.y - y) < 2e-3 && Math.abs(o.position.z - z) < 2e-3;
    add(spine, at(0, 0.085, 0.07), { all: 0 }); add(spine, at(0.078, 0.09, 0.015), { all: 0.55 });               // abdomen bajo y oblicuos
    add(spine2, at(0, 0.055, 0.08), { all: 0 }); add(spine2, at(0.11, 0.08, -0.025), { all: 0.5 });              // abdomen alto y dorsales
    add(chest, at(0.072, 0.14, 0.1), { kx: 0.9, ky: 0.9, kz: 0.3 }); add(chest, at(0.08, 0.13, -0.12), { all: 0.45 });   // pectorales y omóplatos
    add(chest, at(0, 0.22, -0.01), { kx: 0.86, ky: 0.85, kz: 0.9 }); add(chest, at(0, 0.265, -0.03), { all: 0.55 });     // hombros y trapecios
    add(chest, at(0.155, 0.15, -0.01), { all: 0.72 }); add(chest, at(0.03, 0.31, 0.03), { all: 0.3 });           // axilas y músculos del cuello
    for (const A of [armL, armR]) { add(A.sh, at(0, -0.03, 0), { arm: 1, all: 0.76 }); add(A.sh, at(0, -0.15, 0.018), { arm: 1, kx: 0.6, ky: 1, kz: 0.6 }); add(A.sh, at(0, -0.14, -0.02), { arm: 1, kx: 0.62, ky: 1, kz: 0.62 }); add(A.el, at(0, -0.07, 0), { arm: 1, kx: 0.7, ky: 1, kz: 0.7 }); }
    return L;
  })();
  let musF = 1, musArm = 1;
  function muscles() {
    const m0 = HPH[Math.max(0, PH.i)].mus, m = clamp((m0 === undefined ? 1 : m0) + (musF - 1), 0, 1.3);
    for (const q of MUS) {
      const kx = q.all !== undefined ? q.all : q.kx, ky = q.all !== undefined ? q.all : q.ky, kz = q.all !== undefined ? q.all : q.kz, ta = q.arm ? musArm : 1;
      q.o.scale.set(q.sx * lerp(kx, 1, m) * ta, q.sy * lerp(ky, 1, m), q.sz * lerp(kz, 1, m) * ta); q.o.visible = lerp(Math.min(kx, kz), 1, m) > 0.12;
    }
  }
  self.HM_PHASE = () => muscles();
  function shapeNino(F, N0) {
    F = F || {}; musF = num(F.musculo, 1, 0, 2); musArm = num(N0 && N0.brazos, 1, 0.75, 1.35);
    const hx = num(F.cabezaAncho, 1, 0.8, 1.25), hy = num(F.cabezaAlto, 1, 0.8, 1.25), hz = num(F.cabezaFondo, 1, 0.8, 1.25);
    self.HM_HEADS = (hx !== 1 || hy !== 1 || hz !== 1) ? { x: hx, y: hy, z: hz } : null;
    const eo = num(F.ojos, 1, 0.6, 1.6), es = num(F.ojosSep, 1, 0.75, 1.3);
    for (const e of B.eyes) { e.o.scale.set(e.sx * eo, e.sy * eo, e.sz * eo); e.o.position.x = e.px * es; } self.HM_EYES = eo;
    if (self.HM_FACE) { try { HM_FACE.kidEyes(EYES, N0 || {}); HM_FACE.kidHair(BAND.hair, N0 || {}, mHairK); } catch (e) { console.warn('[ojos/pelo]', e); } }   // v12: forma de ojos y peinado
    if (self.HM_DETAIL) HM_DETAIL.kid(typeof model !== 'undefined' ? model : null, EYES[0] && EYES[0].parent, N0 || {});   // v13: facetado, detalle y piezas ocultas   // (el parpadeo del juego usa este tamaño)
    for (const b of B.browS) { b.o.position.x = b.px * es; b.o.scale.x = b.sx * (0.8 + 0.2 * eo); }
    if (B.nose) B.nose.scale.setScalar(num(F.nariz, 1, 0.5, 1.8));
    for (const e of B.ears) e.scale.setScalar(num(F.orejas, 1, 0.5, 1.8));
    const nk = num(F.cuello, 1, 0.7, 1.5); neck.position.y = B.neckY * (0.55 + 0.45 * nk); for (const m of B.neckM) m.o.scale.y = m.sy * nk;
    self.HM_CHESTZ = num(F.pecho, 1, 0.8, 1.3);
    const wa = num(F.cintura, 1, 0.75, 1.3); for (const m of B.waist) { m.o.scale.x = m.sx * wa; m.o.scale.z = m.sz * (0.5 + 0.5 * wa); m.o.position.x = m.px * wa; }
    const hp = num(F.cadera, 1, 0.8, 1.3); for (const m of B.hips) m.o.scale.x = m.sx * hp; legL.hip.position.x = B.legX * hp; legR.hip.position.x = -B.legX * hp;
    const al = num(F.brazosLargo, 1, 0.82, 1.2);
    for (const S of B.armSeg) {
      for (const m of S.up.concat(S.lo)) { m.o.position.y = m.py * al; if (cylOrSphere(m.o)) m.o.scale.y = m.sy * al; }
      S.A.el.position.y = S.elY * al; S.A.wr.position.y = S.wrY * al;
      S.A.wr.scale.setScalar(num(F.manos, 1, 0.7, 1.5));
    }
    for (const L of [legL, legR]) L.an.scale.setScalar(num(F.pies, 1, 0.7, 1.5));
    muscles();
  }
  /* ===== forma del lobo (y del cachorro del prólogo, que es una copia) ===== */
  function wolfRigs() { const D = PETS.find(p => p.dog), S = STORY.pupRig ? STORY.pupRig() : null, out = []; if (D) out.push(D); if (S && S.PJ && S.PJ.head) out.push(S.PJ); return out; }
  const WB = new Map();
  function wolfBase(R) {
    if (WB.has(R)) return WB.get(R);
    const hm = (R.head ? R.head.children : []).filter(o => o.isMesh);
    const muzzle = hm.filter(o => Math.abs(o.position.x) < 2e-3 && o.position.z > 0.045 && o.position.y > -0.04 && o.position.y < 0.04).map(snap);
    const body = (R.body ? R.body.children : []).filter(o => o.isMesh).map(snap);
    const legs = (R.legs || []).flatMap(L => [L.up, L.lo].filter(Boolean).flatMap(g => g.children.filter(o => o.isMesh).map(snap)));
    const b = { muzzle, body, legs, fz: R.front ? R.front.position.z : 0, rz: R.rear ? R.rear.position.z : 0 };
    WB.set(R, b); return b;
  }
  const PUP0 = { largoPatas: 1.08, cuello: 1.06, ancho: 0.92, largoCola: 1.05 };   // v9b: el cachorro con cuerpo más de lobo real (igual que en StudioHuman)
  function sclMul(o, kx, ky, kz) {                          // v9b: multiplica la escala sin acumular
    if (!o) return; const u = o.userData, s = o.scale, w = u.v9dw, k = u.v9dk;
    const bx = w && s.x === w[0] && s.y === w[1] && s.z === w[2] ? [s.x / k[0], s.y / k[1], s.z / k[2]] : [s.x, s.y, s.z];
    s.set(bx[0] * kx, bx[1] * ky, bx[2] * kz); u.v9dk = [kx, ky, kz]; u.v9dw = [s.x, s.y, s.z];
  }
  function deformWolf(R, d0) {                              // v9b: estirar y deformar cada parte (igual que en StudioHuman)
    const K = new Map(), mul = (o, x, y, z) => { if (!o) return; const c = K.get(o) || [1, 1, 1]; K.set(o, [c[0] * x, c[1] * y, c[2] * z]); };
    const P = p => [d0('d_' + p + '_x'), d0('d_' + p + '_y'), d0('d_' + p + '_z')], inv = v => v.map(x => 1 / x), T = R.tail || [], legs = R.legs || [], ears = R.ears || [];
    const cab = P('cabeza'), cue = P('cuello'), pe = P('pecho'), gr = P('grupa'), pd = P('patasD'), pt = P('patasT'), co = P('cola'), or = P('orejas');
    mul(R.head, ...cab); mul(R.neck, ...cue); mul(R.head, ...inv(cue));
    mul(R.front, ...pe); mul(R.neck, ...inv(pe)); mul(R.rear, ...gr); if (T[0]) mul(T[0], ...inv(gr));
    for (const Lg of legs) { if (Lg.fr) { mul(Lg.up, ...inv(pe)); mul(Lg.up, ...pd); } else { mul(Lg.up, ...inv(gr)); mul(Lg.up, ...pt); } }
    if (T[0]) mul(T[0], ...co); for (const e of ears) mul(e, ...or);
    for (const o of [R.head, R.neck, R.front, R.rear, T[0], ...legs.map(l => l.up), ...ears]) if (o) { const k = K.get(o) || [1, 1, 1]; sclMul(o, k[0], k[1], k[2]); }
  }
  function sclPos(o, k) {                                    // v9: escala una posición sin acumular (si el rig se reacomoda, toma la nueva base)
    const u = o.userData; if (!u.v9w || !o.position.equals(u.v9w)) u.v9b = o.position.clone();
    o.position.copy(u.v9b).multiplyScalar(k); u.v9w = o.position.clone();
  }
  function shapeLobo(L) {
    L = L || {};
    const mz = num(L.hocico, 1, 0.7, 1.45); self.HM_RESHAPE = () => shapeLobo(L);
    wolfRigs().forEach((R, ri) => {
      const wph = ri === 0 && R.dog ? (self.HM_WPH || 0) : 0, F = (L.fases && L.fases[wph]) || {}, ef = (k, a, b2) => num(F['f_' + k] !== undefined ? F['f_' + k] : L[k] !== undefined ? L[k] : wph === 0 ? PUP0[k] : 1, 1, a, b2), bl = ef('cuerpo', 0.7, 1.8), lt = ef('patas', 0.75, 1.4);   // por fase
      const b = wolfBase(R);
      for (const m of b.muzzle) { m.o.position.z = m.pz * mz; m.o.scale.z = m.sz * mz; }
      if (R.front) R.front.position.z = b.fz * bl; if (R.rear) R.rear.position.z = b.rz * bl;
      if (R.hm3d && R.legs) for (const Lg of R.legs) if (Lg.up) Lg.up.scale.set(lt, 1, lt);   // lobo 3D: el grosor de las patas va por los huesos
      for (const m of b.body) m.o.scale.z = m.sz * bl;
      for (const m of b.legs) { m.o.scale.x = m.sx * lt; m.o.scale.z = m.sz * lt; }
      // v9: largo de patas, cuello y cola, y ancho del cuerpo (también por fase)
      const ll = ef('largoPatas', 0.7, 1.8), nk = ef('cuello', 0.7, 1.8), an = ef('ancho', 0.7, 1.5), tl = ef('largoCola', 0.5, 1.8);   // v12: rangos más amplios
      for (const Lg of (R.legs || [])) { if (Lg.up) Lg.up.scale.y = ll; if (Lg.paw) Lg.paw.scale.y = Lg.paw.scale.x / ll; }
      if (R.head) sclPos(R.head, nk); (R.tail || []).forEach((t, i) => { if (i) sclPos(t, tl); });
      if (R.body) R.body.scale.x = an; if (R.neck) R.neck.scale.set(1 / an, 1, 1);
      deformWolf(R, k => ef(k, 0.4, 2.2));
      if (self.HM_DETAIL) { let n = R.head || R.body; while (n && n.parent && n.parent.type !== 'Scene') n = n.parent; HM_DETAIL.wolf(n, L); }   // v13
      if (self.HM_FACE && R.eyes) { try { HM_FACE.wolfEyes(R.eyes.filter((e, i) => i % 2 === 0), R.eyes.filter((e, i) => i % 2 === 1), L); } catch (e) { console.warn('[ojos lobo]', e); } }   // v12
      const L0 = (R.legs || [])[0]; R.hmLeg = L0 && L0.lo ? (L0.lo.position.length() + (L0.paw ? L0.paw.position.length() : L0.lo.position.length() * 0.9)) * (ll - 1) : 0;
    });
  }

  /* ===== el mundo: cielo, niebla, luna, pasto, hojas, la Grieta y la lluvia (en vivo) ===== */
  const W = WORLD, U = sky.material.uniforms;
  const OW = { top: U.top.value.getHex(), mid: U.mid.value.getHex(), bot: U.bot.value.getHex(), fog: scene.fog.color.getHex(), near: scene.fog.near, far: scene.fog.far,
    sunC: sun.color.getHex(), sunI: sun.intensity, hemi: W.HEMI ? W.HEMI.intensity : 1, exp: renderer.toneMappingExposure, stars: W.STARS.material.opacity,
    clouds: W.CLOUDS.list.map(c => c.userData.op), skyN: { top: W.SKY.n.top.getHex(), mid: W.SKY.n.mid.getHex(), bot: W.SKY.n.bot.getHex() }, FOGC: W.FOGC,
    grieta: W.GRIETA.light.color.getHex(), halo: W.GRIETA.col.material.color.getHex(), outer: W.GRIETA.outer.material.color.getHex() };
  const INST = []; scene.traverse(o => { if (o.isInstancedMesh && !o.userData.sot) INST.push({ o, n: o.count, c: o.material.color.getHex() }); });
  INST.sort((a, b) => b.n - a.n);                                            // el más grande es el pasto; el siguiente, las flores
  const LEAF = []; for (const c of W.CROWNS) if (c.material && !LEAF.some(l => l.m === c.material)) LEAF.push({ m: c.material, c: c.material.color.getHex() });
  function applyWorld(A) {
    A = A || {};
    const t3 = (k, d) => hex(A[k], d);
    U.top.value.setHex(t3('cielo1', OW.top)); U.mid.value.setHex(t3('cielo2', OW.mid)); U.bot.value.setHex(t3('cielo3', OW.bot));
    W.SKY.n.top.setHex(t3('cielo1', OW.skyN.top)); W.SKY.n.mid.setHex(t3('cielo2', OW.skyN.mid)); W.SKY.n.bot.setHex(t3('cielo3', OW.skyN.bot));
    const fog = t3('niebla', OW.fog); scene.fog.color.setHex(fog); W.FOGC = A.niebla !== undefined ? fog : OW.FOGC;
    const fd = num(A.nieblaDist, 1, 0.4, 3); scene.fog.near = OW.near * fd; scene.fog.far = OW.far * fd;
    sun.color.setHex(t3('luna', OW.sunC)); sun.intensity = OW.sunI * num(A.lunaI, 1, 0.2, 2.5);
    if (W.HEMI) W.HEMI.intensity = OW.hemi * num(A.ambiente, 1, 0.3, 2);
    renderer.toneMappingExposure = OW.exp * num(A.brillo, 1, 0.6, 1.6);
    W.STARS.material.opacity = OW.stars * num(A.estrellas, 1, 0, 1.5);
    W.CLOUDS.list.forEach((c, i) => { c.userData.op = Math.min(1, OW.clouds[i] * num(A.nubes, 1, 0, 1.6)); c.material.opacity = c.userData.op; });
    if (INST[0]) { INST[0].o.count = Math.round(INST[0].n * num(A.pasto, 1, 0, 1)); INST[0].o.material.color.setHex(t3('pastoC', INST[0].c)); }
    if (INST[1]) INST[1].o.count = Math.round(INST[1].n * num(A.flores, 1, 0, 1));
    const lc = A.hojas !== undefined ? new THREE.Color(hex(A.hojas, 0x4f8a3a)) : null;
    LEAF.forEach((l, i) => { if (!lc) l.m.color.setHex(l.c); else l.m.color.copy(lc).multiplyScalar([1, 1.18, 0.82][i % 3]); });
    const gc = t3('grieta', OW.grieta); W.GRIETA.light.color.setHex(gc); W.GRIETA.col.material.color.setHex(A.grieta !== undefined ? gc : OW.halo); W.GRIETA.outer.material.color.setHex(A.grieta !== undefined ? gc : OW.outer);
    RAIN.force = A.lluvia === 'nunca' ? false : A.lluvia === 'siempre' ? true : null;
    const L = RAIN.lit;                                                     // la lluvia guarda la luz "seca" para volver a ella: se la actualizamos
    if (L) { L.sun = sun.intensity; if (L.H) L.h = L.H.intensity; if (L.fog) L.fog.copy(scene.fog.color); if (L.sky) ['top', 'mid', 'bot'].forEach((k, i) => L.sky[i].copy(U[k].value)); }
  }

  /* ===== animales del mundo: personas sombra, ciervos y la manada de lobos ===== */
  const SB = STORY.sombras ? STORY.sombras() : null, AT = { person: 18, deer: 6, wolf: 3 }; let NESTS = null;
  if (SB) for (const s of SB.list) { s.R0 = s.R; s.lightC0 = s.lightC; }
  function applyAnimals(AN0, boot) {
    if (!SB) return;
    const cfg = {};
    for (const t of ['person', 'deer', 'wolf']) {
      const a = (AN0 && AN0[t]) || {};
      cfg[t] = { sp: num(a.sp, 1, 0.3, 2.5), chase: num(a.chase, 1, 0, 2.5), tame: !!a.tame, roam: num(a.roam, 1, 0.3, 3), sc: num(a.sc, 1, 0.5, 1.8), flee: !!a.huyen, hp: Math.round(num(a.vida, 2, 1, 8)) };
      if (boot && a.n !== undefined) {                                       // cantidad: se ajusta al abrir el juego
        const want = Math.round(num(a.n, AT[t], 0, AT[t] * 3)), mine = SB.list.filter(s => s.type === t);
        for (let i = mine.length - 1; i >= want; i--) { const s = mine[i]; scene.remove(s.g); SB.list.splice(SB.list.indexOf(s), 1); }
        for (let i = mine.length; i < want; i++) { const src = mine[i % Math.max(1, mine.length)] || { home: new V3(t === 'wolf' ? -40 : 20, 0, t === 'wolf' ? -44 : 30), R: 6 }, a2 = Math.random() * 6.283, r = 2 + Math.random() * 4;
          try { const x = src.home.x + Math.cos(a2) * r, z = src.home.z + Math.sin(a2) * r; if (t === 'person') SB.makePerson(x, z, src.R0 || 5); else SB.makeQuad(t, x, z, src.R0 || 6); const n = SB.list[SB.list.length - 1]; n.R0 = n.R; n.lightC0 = n.lightC; } catch (e) {} }
      }
    }
    if (boot && Array.isArray(NESTS) && NESTS.length) for (const N of NESTS.slice(0, 40)) {      // nidos: grupos nuevos donde los pusiste en el mapa
      const t = ['person', 'deer', 'wolf'].includes(N && N.t) ? N.t : null; if (!t) continue;
      const x = num(N.x, 0, -78, 78), z = num(N.z, 0, -78, 78), R = num(N.R, 6, 2, 20), k = Math.round(num(N.n, 3, 1, 12));
      if (Math.hypot(x, z) < 12) continue;                                // la Grieta las aleja: no se puede anidar ahí
      for (let i = 0; i < k; i++) { const a2 = Math.random() * 6.283, r = Math.random() * R * 0.6; try { if (t === 'person') SB.makePerson(x + Math.cos(a2) * r, z + Math.sin(a2) * r, R); else SB.makeQuad(t, x + Math.cos(a2) * r, z + Math.sin(a2) * r, R); const s = SB.list[SB.list.length - 1]; s.R0 = s.R; s.lightC0 = s.lightC; s.nest = true; } catch (e) {} }
    }
    self.HM_ANIM = cfg;
    for (const s of SB.list) {
      const a = (AN0 && AN0[s.type]) || {}, c = cfg[s.type]; if (!c) continue;
      if (s.st !== 'calm') {
        if (s.hmC0 === undefined && s.mt && s.mt.color) s.hmC0 = s.mt.color.getHex();
        if (s.mt && s.mt.color) s.mt.color.setHex(a.color !== undefined ? hex(a.color, s.hmC0) : s.hmC0);
        if (s.smoke) { if (s.smoke0 === undefined) s.smoke0 = s.smoke.material.opacity; s.smoke.material.opacity = s.smoke0 * num(a.humo, 1, 0, 2); s.smoke.visible = num(a.humo, 1, 0, 2) > 0.02; }
      }
      s.g.scale.setScalar(c.sc); if (s.st !== 'calm') s.R = (s.R0 || s.R) * c.roam;
      s.lightC = a.luz !== undefined ? hex(a.luz, s.lightC0) : s.lightC0;
      if (s.st !== 'calm' && s.eyeM && s.eyeM.color) s.eyeM.color.setHex(hex(a.ojos, 0xc29bff));
    }
  }

  /* ===== objetos del mapa: se colocan al abrir el juego (las mascotas tienen que conocer el camino) ===== */
  let propSig = typeof HM_PROPS === 'object' ? HM_PROPS.sig : '[]';

  /* ===== cambiar entre el niño y el lobo ===== */
  const HMC = { on: false, jumpCd: 0, stuck: 0, lastD: 0, follow: false, t: performance.now(), biteCd: 0, dashCd: 0, req: {}, fake: { pos: new V3(), vel: new V3(), state: 'idle', ground: true, guard: false, face: 0, h: 0.6, camY: 0.8, camK: 0.8 } };
  const wolfD = () => PETS.find(p => p.dog);
  const phaseNow = () => STORY.phase ? STORY.phase() : '';
  function canSwap() { const D = wolfD(), ph = phaseNow(); return !!D && D.tamed && D.inWorld !== false && !D.carried && (ph === 'kid' || ph === 'final') && !ARENA.on; }
  function swap(force) {
    const want = force !== undefined ? !!force : !HMC.on;
    if (want && !canSwap()) { const D = wolfD(); try { flash(!D || !D.tamed ? 'El lobo todavía no confía en ti' : D.carried ? 'Bájalo de tus hombros primero' : ARENA.on ? 'En la Arena peleas tú' : 'Ahora no se puede', '#c9b4ff'); } catch (e) {} return; }
    if (want === HMC.on) return;
    HMC.on = want; const D = wolfD();
    if (D) {
      if (HMC.on) { D.sleep = false; D.hold = null; D.stay = null; D.play = null; D.path = null; D.wantPath = false; D.inWorld = true; D.g.visible = true; if (D.act) petEndAct(D); D.hmCtrl = { tx: null, tz: null, want: 0 }; HMC.follow = false; HMC.biteCd = HMC.dashCd = 0; }
      else { D.hmCtrl = null; D.goalSet = false; D.navT = 0; D.mode = 'follow'; D.hmAir = false; D.hmPitch = 0; D.hmWallW = 0; D.hmFlip = 0; }
      HMC.A = null;
    }
    document.documentElement.classList.toggle('hm-wolf', HMC.on);
    swapLabel();
    try { flash(HMC.on ? 'Ahora eres el lobo' : 'Vuelves a ser el niño', '#ffd27a'); } catch (e) {}
  }
  function swapLabel() { const b = document.getElementById('bSwap'); if (b) b.textContent = (HMC.on ? 'Ser el niño' : 'Ser el lobo') + (document.documentElement.classList.contains('touch') ? '' : ' · X'); }
  // el cuerpo del lobo cuando lo manejas: el mismo control del cachorro (impulso real, saltos calculados, apoyo en muros y doble salto)
  function actor(D) {
    const st = petStats(D), g = clamp(D.growth || 1, 0.5, 1.3), K = self.HM_SKM || {};
    const A = HMC.A || (HMC.A = { pos: D.pos, vel: new V3(), face: D.face, ground: true, coyote: 0, jbuf: 0, land: 0 });
    A.pos = D.pos; A.r = Math.max(0.2, st.radius); A.h = 0.62 * g; A.run = st.run * (K.wSpeed || 1);
    A.jumpV = Math.sqrt(2 * 24 * Math.max(0.8, st.jumpUp * 1.12)) * (K.wJump || 1); A.farK = Math.max(1, st.jumpFar / 1.5) * (K.wJump || 1);
    return A;
  }
  const AB = () => self.HM_WOLFAB || { bite: 1, dash: 1 };
  const canAb = k => { const id = k === 'bite' ? 'mordida' : 'embestida'; if (self.HM_ABBLK && self.HM_ABBLK.has(id)) return false; if (self.HM_ABX && self.HM_ABX.has(id)) return true; return canAb0(k); };
  const canAb0 = k => !!(self.HM_WOLFAB && self.HM_WOLFAB.all) || (self.HM_WOLFUNL || 0) >= (k === 'bite' ? 1 : 2);   // se ganan con las fuentes nuevas
  function bite(D) {                                       // Morder: el lobo muerde hacia adelante; a las sombras las aturde y, con dos mordidas, las libera
    if (HMC.biteCd > 0 || !canAb('bite')) return; HMC.biteCd = 0.55; D.hmBite = 0.32;
    const k = AB().bite, fx = Math.sin(D.face), fz = Math.cos(D.face), reach = 1.7 * Math.sqrt(k) * Math.max(0.7, D.growth || 1);
    if (HMC.A && HMC.A.ground) { HMC.A.vel.x += fx * 2.2; HMC.A.vel.z += fz * 2.2; }
    try { petVoice(D, D.growth > 0.9 ? 'bark' : 'yip', 0.55); } catch (e) {}
    let n = 0;
    try { for (const s of STORY.sombras().list) { if (s.st === 'calm') continue; const dx = s.pos.x - D.pos.x, dz = s.pos.z - D.pos.z, d = Math.hypot(dx, dz); if (d < reach && (dx * fx + dz * fz) / (d || 1) > 0.15) { STORY.hitSombra(s, D.pos, k); n++; } } } catch (e) {}
    try { STORY.fx().burst(D.pos.x + fx * 0.6, D.pos.y + 0.35, D.pos.z + fz * 0.6, n ? 0xffd27a : 0xc9b4ff, n ? 14 : 6, 0.6); } catch (e) {}
  }
  function dash(D, dx, dz) {                               // Embestir: un pique corto y muy rápido
    if (HMC.dashCd > 0 || !canAb('dash')) return; const SKm = self.HM_SKM || {}, k = AB().dash * (SKm.dashK || 1); HMC.dashCd = SKm.dashCd || 1.1; HMC.dashT = 0.38 * Math.sqrt(k); D.hmDashT = HMC.dashT;
    HMC.dashDir = { x: dx, z: dz }; if (self.HM_SKX) self.HM_SKX('dash', 1);
    try { puff(D.pos, 5, 0.5); } catch (e) {} try { sfx('whoosh', 0.35); } catch (e) {}
  }
  function drive(r) {                                    // el jugador maneja al lobo; el niño lo sigue solo
    const D = wolfD(), now = performance.now(), dt = Math.min(0.05, (now - HMC.t) / 1000); HMC.t = now;
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    let wx = rx * r.x + fx * r.y, wz = rz * r.x + fz * r.y, m = Math.min(1, Math.hypot(wx, wz)); const st = petStats(D), C = D.hmCtrl || (D.hmCtrl = {}), A = actor(D);
    if (m > 0.12) { const l = Math.hypot(wx, wz); wx /= l; wz /= l; } else { wx = 0; wz = 0; m = 0; }
    D.sleep = false; D.hold = null; D.stay = null; D.play = null; D.path = null; D.inWorld = true; D.g.visible = true; if (D.act && D.act.kind !== 'howl') petEndAct(D);
    HMC.biteCd -= dt; HMC.dashCd -= dt;
    const dirX = m > 0.12 ? wx : Math.sin(A.face), dirZ = m > 0.12 ? wz : Math.cos(A.face);
    if (r.hit || HMC.req.bite) bite(D);
    if (r.slide || HMC.req.dash) dash(D, dirX, dirZ);
    HMC.req = {};
    if (D.jump || D.leap) { A.vel.set(0, 0, 0); A.arc = null; A.wall = null; A.ground = true; A.face = D.face; D.hmAir = false; }   // un salto de trampolín: lo lleva el juego
    else {
      let S0 = null; try { S0 = STORY.wc(); } catch (e) {}
      let sp = m < 0.55 ? lerp(0, st.walk * 1.4, m / 0.55) : lerp(st.walk * 1.4, A.run, (m - 0.55) / 0.45);
      if (HMC.dashT > 0) { HMC.dashT -= dt; wx = HMC.dashDir.x; wz = HMC.dashDir.z; m = 1; sp = A.run * 1.65 * AB().dash; }
      try { if (A.ground && A.pos.y < 0.12 && WORLD.inWater(A.pos.x, A.pos.z)) { sp *= 0.55; if (Math.hypot(A.vel.x, A.vel.z) > 1 && (HMC.splT = (HMC.splT || 0) - dt) <= 0) { HMC.splT = 0.3; STORY.fx().burst(A.pos.x, 0.14, A.pos.z, 0xcfe4ff, 4, 0.35); S0.snd.splash(0.6); } } } catch (e) {}
      const wasG = A.ground, j0 = A.jumps || 0, d0 = A.djN || 0, k0 = A.kickN || 0;
      const hs = S0 ? S0.WC.step(A, wx, wz, m, sp, r, dt, now / 1000, { lively: true, snd: S0.snd }) : 0;
      D.face = A.face; D.speed = hs; C.tx = null; C.tz = null; C.want = hs; D.vy = 0;
      D.hmAir = !A.ground; D.hmJu = A.wall ? 0.12 : A.arc ? clamp(A.arc.t / A.arc.dur, 0, 1) : A.vel.y > 1.5 ? 0.16 : A.vel.y > -1.5 ? 0.5 : 0.86;
      D.hmPitch = lerp(D.hmPitch || 0, A.ground || A.wall ? 0 : clamp(-A.vel.y * 0.055, -0.45, 0.5), 1 - Math.exp(-dt * 12));
      D.hmWallW = lerp(D.hmWallW || 0, A.wall ? 1 : 0, 1 - Math.exp(-dt * 16));
      D.hmFlip = A.flipT > 0 ? -Math.PI * 2 * smooth(1 - A.flipT / 0.42) : 0;
      if (A.ground && !wasG) D.landT = 0.2;
      A.land = Math.max(0, (A.land || 0) - dt * 3.2);
      const SK = self.HM_SKX; if (SK) { if (A.ground) SK('wagi', hs * dt * 0.02); if ((A.jumps || 0) > j0) SK('wagi', 0.4); if ((A.djN || 0) > d0 || (A.kickN || 0) > k0) SK('wagi', 0.8); }
      if ((A.jumps || 0) > j0) { try { petVoice(D, 'huff', 0.35); } catch (e) {} }
    }
    // el niño: va hacia el lobo, se detiene cerca, salta si el lobo subió o si se atasca
    const z = { x: 0, y: 0, jump: false, slide: false, jumpHeld: false, attack: false, hit: false };
    const dx = D.pos.x - pl.pos.x, dz = D.pos.z - pl.pos.z, d = Math.hypot(dx, dz);
    HMC.follow = HMC.follow ? d > 1.6 : d > 2.7;
    if (d > 38 && pl.ground) { pl.pos.set(D.pos.x - Math.sin(D.face) * 2, D.pos.y + 0.2, D.pos.z - Math.cos(D.face) * 2); pl.vel.set(0, 0, 0); }   // quedó muy lejos: aparece detrás del lobo
    if (!HMC.follow || pl.state === 'climb') { HMC.stuck = 0; HMC.lastD = d; return z; }
    const ux = dx / d, uz = dz / d, mm = clamp((d - 1.3) / 4.2, 0.32, 1);
    z.x = (rx * ux + rz * uz) * mm; z.y = (fx * ux + fz * uz) * mm;
    HMC.jumpCd -= dt; HMC.stuck = HMC.lastD - d < 0.003 ? HMC.stuck + dt : 0; HMC.lastD = d;
    if (HMC.jumpCd <= 0 && pl.ground && ((D.pos.y - pl.pos.y > 0.45 && d < 3.4) || HMC.stuck > 0.7)) { z.jump = true; z.jumpHeld = true; HMC.jumpCd = 1; HMC.stuck = 0; }
    return z;
  }
  self.HM_INPUT = r => { if (!HMC.on) return r; if (!canSwap()) { swap(false); return r; } return drive(r); };
  self.HM_CAMPL = () => {
    if (!HMC.on) return null; const D = wolfD(); if (!D) return null; const F = HMC.fake, sp = D.speed || 0, g = D.growth || 1, A = HMC.A;
    F.pos.copy(D.pos); if (A && !D.jump) F.vel.copy(A.vel); else F.vel.set(Math.sin(D.face) * sp, D.jump ? 2 : 0, Math.cos(D.face) * sp);
    F.ground = A && !D.jump ? A.ground : !D.jump; F.state = A && A.wall ? 'wallslide' : !F.ground ? 'air' : sp > 0.3 ? 'run' : 'idle'; F.face = D.face;
    F.camY = 0.3 + 0.5 * g; F.camK = 0.7 + 0.3 * g; return F;
  };
  addEventListener('keydown', e => { if (e.code === 'KeyX' && !e.repeat && !/INPUT|TEXTAREA/.test(e.target.tagName)) swap(); });
  { const b = document.getElementById('bSwap'); if (b) { swapLabel(); b.addEventListener('click', e => { e.preventDefault(); swap(); try { canvas.focus({ preventScroll: true }); } catch (err) {} }); } }
  { const b = document.getElementById('bHowl'); if (b) b.addEventListener('pointerdown', e => { e.preventDefault(); try { howlCmd(); } catch (err) {} }); }
  for (const [id, k] of [['bBite', 'bite'], ['bDash', 'dash']]) { const b = document.getElementById(id); if (b) b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); HMC.req[k] = true; }); if (b) for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('down')); }
  setInterval(() => { const b = document.getElementById('bSwap'); if (b) b.hidden = !(HMC.on || canSwap()); if (HMC.on && !canSwap()) swap(false); const h = document.documentElement; h.classList.toggle('hm-nobite', !canAb('bite')); h.classList.toggle('hm-nodash', !canAb('dash')); }, 400);

  /* ===== aplicar ===== */
  function apply(p, why) {
    const N = (p && p.look && p.look.nino) || {}, L = (p && p.look && p.look.lobo) || {}, Wd = (p && p.mundo) || {};
    shapeNino(N.forma, N); shapeLobo(L);
    NESTS = Wd.nidos;
    applyWorld(Wd.amb); if (self.HM_AMB) HM_AMB.last = Wd.amb || null; applyAnimals(Wd.animales, why === 'boot');
    const sig = JSON.stringify(Array.isArray(Wd.props) ? Wd.props.slice(0, 200) : []);
    if (why === 'live' && sig !== propSig) { propSig = sig; try { flash('Objetos del mapa: se ven al volver a abrir el juego', '#9ffff2'); } catch (e) {} }
  }
  self.HM_EXTRA = apply;
  self.HM_AMB = { apply: applyWorld, OW, last: null };   // v15: la hora del día y el clima la vuelven a aplicar
  try { const D0 = typeof HMD !== 'undefined' ? HMD : null; apply(D0 && D0.M.on ? D0.M.pack : null, 'boot'); } catch (e) { console.error(e); }   // sin Studio (17 dic 2026): lo original
  return { swap, HMC, apply, MUS };
})();
self.HMX = HMX;                                                            // para módulos en otros bloques (Laboratorio, ninja)
