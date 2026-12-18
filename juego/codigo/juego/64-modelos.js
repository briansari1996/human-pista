try {   // Modelos y animaciones nuevas (17 dic 2026): animaciones hechas a mano para el niño, lobo nuevo y 3 edades de cada uno
/* Cómo funciona
   · Niño: el modelo 3D de siempre (33p) sigue copiando la pose del niño de piezas (HM_RIG). Encima se mezcla una animación
     hecha a mano (Quaternius, Universal Animation Library 1 y 2, CC0) elegida según lo que hace: quieto, caminar, trotar, correr,
     saltar, caer, aterrizar, rodar, barrida, golpes, recibir golpe, sentarse. Las animaciones ya vienen pasadas a su esqueleto
     (modelos/nino-anims.json, giros en Int16). Volteretas, trepar, correr por la pared, colgarse, guardia y meditar siguen
     con la pose de antes: la mezcla baja a cero con suavidad y vuelve sola.
   · Lobo: el lobo de Quaternius (modelos/lobo-glb.json, CC0) con sus animaciones (reposo, caminar, galope, salto, ataque, comer).
     Va colgado del lobo del juego (misma posición, giro y tamaño), que sigue haciendo todo lo demás invisible.
   · Edades: niño · joven · adulto y cachorro · joven · adulto, cambiando las proporciones del esqueleto (largo de piernas,
     torso, brazos, cuello; tamaño de la cabeza). En Ajustes. «Auto» deja al niño de niño y al lobo según su tamaño en el juego.
   · Ajustes: hm-anim2 (animaciones nuevas sí/no), hm-edad-nino, hm-lobo2 (lobo nuevo sí/no), hm-edad-lobo. */
const HM_MODELOS = (() => {
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const CFG = { nino3d: ls('hm-nino3d2', '1') !== '0', anim: ls('hm-anim2', '1') !== '0', edadNino: ls('hm-edad-nino', 'nino'), lobo: ls('hm-lobo2', '1') !== '0', edadLobo: ls('hm-edad-lobo', 'auto') };
  const X = { err: null };
  // los modelos vienen en base64 dentro de un .json (modelos/<nombre>-glb.json): el artifact no sirve .glb
  const getGlb = nm => fetch(BASE + nm + '-glb.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(j => { const s = atob(j.glb), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; });
  const BASE = (() => { try { return new URL('modelos/', location.href).href; } catch (e) { return 'modelos/'; } })();

  /* ---------- proporciones por edad: [ancho, largo] por hueso ---------- */
  const norm = s => String(s).replace(/^mixamorig[_:]?/i, '').replace(/[\[\]\.:\/]/g, '_').toLowerCase();
  /* 18 dic 2026 · niño nuevo: Quaternius Universal Base Characters (Superhero_Male, CC0), esqueleto estilo Unreal.
     El modelo es adulto: las edades achican desde ahí (niño: piernas, torso y brazos más cortos, cabeza más grande). */
  const L2 = (w, l) => ({ thigh_l: [w, l], thigh_r: [w, l], calf_l: [w, l], calf_r: [w, l] }), A2 = (w, l) => ({ upperarm_l: [w, l], upperarm_r: [w, l], lowerarm_l: [w, l], lowerarm_r: [w, l] });
  const EDAD_UBC = {
    nino: Object.assign({ pelvis: [0.82, 1], spine_01: [0.8, 0.84], spine_02: [0.78, 0.84], spine_03: [0.76, 0.84], neck_01: [0.8, 0.8], head: [1.3, 1.3], clavicle_l: [0.8, 0.8], clavicle_r: [0.8, 0.8],
      hand_l: [0.9, 0.86], hand_r: [0.9, 0.86], foot_l: [0.92, 0.86], foot_r: [0.92, 0.86] }, L2(0.8, 0.72), A2(0.74, 0.78)),
    joven: Object.assign({ pelvis: [0.92, 1], spine_01: [0.9, 0.93], spine_02: [0.88, 0.93], spine_03: [0.87, 0.94], neck_01: [0.9, 0.92], head: [1.1, 1.1], clavicle_l: [0.9, 0.92], clavicle_r: [0.9, 0.92] }, L2(0.9, 0.9), A2(0.86, 0.92)),
    adulto: {}
  };
  // la ropa (polera, pantalón, cinturón, zapatos) viene pintada en la textura del modelo: herramientas/hacer_nino.py
  const EDAD_NINO = {
    nino: {},
    joven: { hips: [1.06, 1.06], spine: [1.04, 1.12], spine1: [1.06, 1.12], spine2: [1.1, 1.1], neck: [1, 1.25], head: [0.9, 0.9],
      leftshoulder: [1, 1.18], rightshoulder: [1, 1.18], leftarm: [1.05, 1.16], rightarm: [1.05, 1.16], leftforearm: [1.05, 1.14], rightforearm: [1.05, 1.14], lefthand: [1.05, 1.08], righthand: [1.05, 1.08],
      leftupleg: [1.06, 1.2], rightupleg: [1.06, 1.2], leftleg: [1.05, 1.2], rightleg: [1.05, 1.2], leftfoot: [1.05, 1.1], rightfoot: [1.05, 1.1] },
    adulto: { hips: [1.12, 1.1], spine: [1.1, 1.2], spine1: [1.14, 1.2], spine2: [1.2, 1.16], neck: [1.1, 1.4], head: [0.82, 0.84],
      leftshoulder: [1.05, 1.35], rightshoulder: [1.05, 1.35], leftarm: [1.14, 1.3], rightarm: [1.14, 1.3], leftforearm: [1.12, 1.26], rightforearm: [1.12, 1.26], lefthand: [1.1, 1.14], righthand: [1.1, 1.14],
      leftupleg: [1.14, 1.36], rightupleg: [1.14, 1.36], leftleg: [1.1, 1.36], rightleg: [1.1, 1.36], leftfoot: [1.1, 1.16], rightfoot: [1.1, 1.16] }
  };
  const ALTO_NINO = { nino: 1, joven: 1.6 / 1.35, adulto: 1.78 / 1.35 };
  const leg = (w, l) => ({ frontupperleg_l: [w, l], frontupperleg_r: [w, l], frontlowerleg_l: [w, l], frontlowerleg_r: [w, l], backupperleg_l: [w, l], backupperleg_r: [w, l], backlowerleg_l: [w, l], backlowerleg_r: [w, l], backleg_l: [w, l], backleg_r: [w, l] });
  const EDAD_LOBO = {
    cachorro: Object.assign({ head: [1.4, 1.35], neck1: [1.1, 0.75], torso: [1.05, 0.8], torso2: [1.05, 0.8], torso3: [1.05, 0.85], ear1_l: [1.2, 1.25], ear1_r: [1.2, 1.25], tail1: [1.1, 0.7] }, leg(1.2, 0.8)),
    joven: Object.assign({ head: [1.12, 1.1], torso2: [1, 0.95], ear1_l: [1.05, 1.08], ear1_r: [1.05, 1.08] }, leg(1, 0.95)),
    adulto: Object.assign({ head: [1, 1], neck1: [1.1, 1.05], torso: [1.12, 1.05], torso2: [1.12, 1.05], torso3: [1.08, 1.05] }, leg(1.06, 1.04))
  };
  const ALTO_LOBO = { cachorro: 0.6, joven: 0.82, adulto: 1 };   // respecto del lobo del juego
  // alto del esqueleto (de los pies a lo más alto) en la pose de reposo
  function boneSpan(root) { root.updateMatrixWorld(true); let lo = Infinity, hi = -Infinity; const p = new THREE.Vector3(); root.traverse(o => { if (o.isBone) { o.getWorldPosition(p); lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); } }); return hi > lo ? hi - lo : 1; }
  function applyAge(bones, spec) {
    for (const b of bones) { if (!b.userData.s0) b.userData.s0 = b.scale.clone(); b.scale.copy(b.userData.s0); }
    for (const b of bones) {
      const s = spec[norm(b.name)]; if (!s) continue; const [w, l] = s;
      b.scale.x *= w; b.scale.y *= l; b.scale.z *= w;
      for (const c of b.children) if (c.isBone) { c.scale.x /= w; c.scale.y /= l; c.scale.z /= w; }
    }
  }

  /* ================= NIÑO ================= */
  const N = { data: null, loading: false, st: null, mixer: null, acts: {}, bones: [], cur: null, w: 0, last: 0, edad: null, ageK: 1, landT: 0, wasAir: false, atkN: 0, atkWas: null, hitT: 0, failed: false, fitN: 0 };
  function loadAnims() {
    if (N.loading || N.data || N.failed) return; N.loading = true;
    fetch(BASE + 'nino-anims.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { N.data = j; }).catch(e => { N.failed = true; X.err = 'niño: ' + e.message; console.warn('[modelos] animaciones del niño', e); })
      .finally(() => { N.loading = false; });
  }
  function decode(c, nb) {
    const s = atob(c.q), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    const I = new Int16Array(u8.buffer), n = c.n, out = [];
    for (let j = 0; j < nb; j++) { const v = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let a = 0; a < 4; a++) v[i * 4 + a] = I[(i * nb + j) * 4 + a] / 32767; out.push(v); }
    return out;
  }
  function setupNino(st) {
    const D = N.data, byName = new Map(); st.Rg.root.traverse(o => { if (o.isBone) byName.set(o.name, o); });
    const bones = D.bones.map(n => byName.get(n)); if (bones.some(b => !b)) { X.err = 'niño: el esqueleto no coincide (¿niño editado?)'; return false; }
    const mixer = new THREE.AnimationMixer(st.Rg.root), acts = {};
    for (const [k, c] of Object.entries(D.clips)) {
      const V = decode(c, bones.length), times = new Float32Array(c.n); for (let i = 0; i < c.n; i++) times[i] = Math.min(c.d, i / D.fps);
      const clip = new THREE.AnimationClip(k, c.d, bones.map((b, j) => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, V[j])));
      const a = mixer.clipAction(clip); a.enabled = true; a.setEffectiveWeight(0);
      if (/^(jumpStart|jumpLand|roll|jab|cross|hook|hit|spellShoot|ninjaStart|ninjaLand|pickup|death|knock|throwIt|climbUp|interact|yes)$/.test(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
      acts[k] = a;
    }
    Object.assign(N, { st, mixer, acts, bones, cur: null, w: 0, edad: null });
    return true;
  }
  function play(k, fade, speed) {
    const a = N.acts[k]; if (!a) return;
    if (speed !== undefined) a.timeScale = speed;
    if (N.cur === k) return;
    const prev = N.cur && N.acts[N.cur]; a.reset(); a.setEffectiveWeight(1); a.play();
    if (prev) prev.crossFadeTo(a, fade === undefined ? 0.22 : fade, false); else a.fadeIn(0.15);
    N.cur = k;
  }
  // qué animación toca ahora; null = la pose de antes (volteretas, trepar…)
  const g = f => { try { return f(); } catch (e) { return undefined; } };
  function choose(dt) {
    const s = g(() => pl.state), hs = g(() => Math.hypot(pl.vel.x, pl.vel.z)) || 0, vy = g(() => pl.vel.y) || 0;
    if (g(() => AN.flipT > 0 || AN.spinT > 0 || AN.sideT > 0 || AN.trk || AN.medT >= 0 || pl.guard)) return null;
    if (g(() => STORY.st().faint > 0)) return null;
    // golpes: uno distinto cada vez
    const atk = g(() => AN.atk);
    if (atk && !atk.preview) { if (atk !== N.atkWas) { N.atkWas = atk; N.atkN++; } return [['jab', 'cross', 'hook'][N.atkN % 3], 1.15]; }
    N.atkWas = null;
    if (g(() => COMBAT.hurtT > 0)) N.hitT = 0.3; N.hitT -= dt; if (N.hitT > 0) return ['hit', 1];
    if (s === 'air') { N.wasAir = true; N.landT = 0; return vy > 1.5 ? ['jumpStart', 1.4] : ['jumpLoop', 1]; }
    if (N.wasAir && g(() => pl.ground)) { N.wasAir = false; N.landT = 0.32; }
    if (s === 'slide') return ['slide', 1];
    if (s === 'roll') return ['roll', 1.25];
    if (s === 'prejump') return ['crouch', 1];
    if (s === 'charge') return ['spellIdle', 1];
    if (s === 'runcharge') return ['sprint', 1.1];
    if (s !== 'idle' && s !== 'run' && s !== 'skid') return null;
    if (N.landT > 0) { N.landT -= dt; return ['jumpLand', 1.6]; }
    if (g(() => AN.sitT > 0.5)) return ['sit', 1];
    if (s === 'skid') return ['walk', 0.8];
    if (s === 'run' || hs > 0.4) {
      if (hs < 2.6) return ['walk', Math.max(0.6, hs / 1.35)];
      if (hs < 5.8) return ['jog', Math.max(0.8, hs / 3.7)];
      return ['sprint', Math.max(0.9, hs / 6.6)];
    }
    return ['idle', 1];
  }
  const _pq = [], _pp = new THREE.Vector3();
  function overlay(st) {
    if (!CFG.anim || st !== N.st || !N.mixer) return;
    const now = performance.now(), dt = N.last ? Math.min(0.1, (now - N.last) / 1000) : 0.016; N.last = now;
    const pick = choose(dt); X.calls = (X.calls || 0) + 1; X.s = g(() => pl.state);
    const wantW = pick ? 1 : 0; N.w += (wantW - N.w) * Math.min(1, dt * (wantW ? 9 : 12));
    if (pick) play(pick[0], undefined, pick[1]);
    if (N.w < 0.01) return;
    // la pose de antes (ya puesta por HM_RIG.update) → mezcla con la animación
    const B = N.bones; for (let i = 0; i < B.length; i++) { (_pq[i] || (_pq[i] = new THREE.Quaternion())).copy(B[i].quaternion); }
    const hip = B[0]; _pp.copy(hip.position);
    N.mixer.update(dt);
    for (let i = 0; i < B.length; i++) { const q = B[i].quaternion; if (N.w < 0.999) q.copy(_pq[i].slerp(q, N.w)); }
    hip.position.copy(_pp);                                                  // la altura de la cadera la sigue poniendo el juego (plant)
    st.Rg.root.updateMatrixWorld(true);
  }
  function edadNino(st) {
    const e = EDAD_NINO[CFG.edadNino] ? CFG.edadNino : 'nino'; if (N.edad === e) return;
    const bones = []; st.Rg.root.traverse(o => { if (o.isBone) bones.push(o); });
    const T = N.ubc ? EDAD_UBC : EDAD_NINO;
    applyAge(bones, T.adulto && N.ubc ? T.adulto : T.nino); const h0 = boneSpan(st.Rg.root); applyAge(bones, T[e]); const h1 = boneSpan(st.Rg.root);
    N.ageK = ALTO_NINO[e] * h0 / Math.max(1e-3, h1); N.edad = e;
  }
  /* El niño 3D: este módulo lo carga (modelos/nino.glb) y lo cuelga del niño del juego con HM_RIG, como hacía 33p.
     El maniquí de la pista se esconde mientras está el 3D; con «Maniquí» en Ajustes vuelve todo como antes. */
  function loadBoy() {
    if (N.bLoading || N.buf || N.bFailed) return; N.bLoading = true;
    getGlb('nino')
      .then(b => { N.buf = b; }).catch(e => { N.bFailed = true; X.err = 'niño 3D: ' + e.message; }).finally(() => { N.bLoading = false; });
  }
  async function setupBoy() {
    const Rg = await HM_GLB.rigParse(N.buf.slice(0), { srgb: true });
    try { HM_GLB.toonize(Rg.root, 'dibujo'); } catch (e) {}
    N.ubc = Rg.bones.some(n => n === 'pelvis' || n === 'thigh_l');   // el niño nuevo (Quaternius base): esqueleto Unreal
    Rg.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; o.userData.man = 1; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m) m.userData.noSplit = true; }); } });   // man: el maniquí de la pista esconde todo lo demás · noSplit: sin el sombreado «mitad luz / mitad sombra» (rayas moradas)
    const R = { head, chest, pelvis, neck, armL, armR, legL, legR };
    const st = HM_RIG.attach(R, model, Rg, HM_RIG.auto(Rg.bones)); if (!st) throw new Error('sin esqueleto');
    st.k0 = 1; st.twist = true;
    if (!setupNino(st)) throw new Error('esqueleto distinto');
    N.edad = null; edadNino(st);
  }
  /* tamaño: de la cabeza a los pies, el del niño del juego (el maniquí, alto de adulto) por la edad elegida.
     Como el modelo copia la pose del juego, la proporción vale en cualquier pose; se corrige de a poco cada cuadro. */
  const REL = { nino: 0.76, joven: 0.9, adulto: 1 };
  const _h1 = new THREE.Vector3(), _h2 = new THREE.Vector3(), _h3 = new THREE.Vector3();
  function fitBoy(st) {
    const O = st.O, M = st.M; if (!O.head || !O.footL || !O.footR || !M.head || !M.footL || !M.footR) return;
    const kh = O.head.getWorldPosition(_h1).y - Math.min(O.footL.getWorldPosition(_h2).y, O.footR.getWorldPosition(_h3).y);
    const mh = M.head.getWorldPosition(_h1).y - Math.min(M.footL.getWorldPosition(_h2).y, M.footR.getWorldPosition(_h3).y);
    if (kh < 0.3 || mh < 0.05) return;                                       // acostado, volteretas: no medir
    const r = Math.max(0.6, Math.min(1.6, kh * (REL[N.edad] || 0.76) / mh));
    st.k0 *= 1 + (r - 1) * (N.fitN++ < 20 ? 1 : 0.15);
  }
  const isMine = o => { for (let x = o; x; x = x.parent) if (N.st && x === N.st.holder) return true; return false; };
  function hideMan(on) { model.traverse(o => { if (!o.userData) return; if (on) { if (o.userData.man && o.visible && !isMine(o)) { o.visible = false; o.userData.n3Hid = 1; } } else if (o.userData.n3Hid) { o.visible = true; delete o.userData.n3Hid; } }); }
  const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _hs = new THREE.Vector3();
  function plantBoy(st) {                                                    // pies donde están los del niño del juego
    const M = st.M, H = M.hips; if (!H || !M.footL || !M.footR) return;
    st.holder.getWorldScale(_hs); const myAnk = 0.085 * _hs.y; model.getWorldScale(_p2); const kidAnk = 0.074 * _p2.y;
    const my = Math.min(M.footL.getWorldPosition(_p1).y, M.footR.getWorldPosition(_p2).y) - myAnk;
    const kid = Math.min(legL.an.getWorldPosition(_p1).y, legR.an.getWorldPosition(_p2).y) - kidAnk;
    const d = kid - my; if (!isFinite(d) || Math.abs(d) < 1e-4) return;
    H.getWorldPosition(_p1); _p1.y += d; H.parent.updateMatrixWorld(true); H.position.copy(H.parent.worldToLocal(_p1)); H.updateMatrixWorld(true);
  }
  let hideT = 0;
  function frameNino(dt) {
    if (!CFG.nino3d) { if (N.st) { N.st.holder.visible = false; hideMan(false); } return; }
    if (!N.data) { loadAnims(); return; }
    if (!N.st) { if (!N.buf) { loadBoy(); return; } if (!N.busy && !N.bFailed) { N.busy = true; setupBoy().catch(e => { N.bFailed = true; X.err = 'niño 3D: ' + e.message; console.warn('[modelos] niño 3D', e); }); } return; }
    N.st.holder.visible = model.visible !== false;
    hideT -= dt; if (hideT <= 0) { hideT = 0.3; hideMan(true); }
    if (N.edad !== CFG.edadNino) { edadNino(N.st); N.fitN = 0; }
  }
  // cada cuadro, justo antes de dibujar: copia la pose del juego, mezcla la animación y planta los pies
  try { const r0 = renderer.render.bind(renderer); renderer.render = function (s, c) {
      if (s === scene && CFG.nino3d && N.st && N.st.holder.visible) { try { HM_RIG.update(N.st, model); fitBoy(N.st); overlay(N.st); plantBoy(N.st); if (HM_RIG.follow) HM_RIG.follow(N.st); } catch (e) { X.err = 'dibujo: ' + e.message; } }
      const out = r0(s, c);
      if (X.snap && s === scene) { const nm = X.snap; X.snap = null; try { if (X.near && N.st) { const cam = new THREE.PerspectiveCamera(35, renderer.domElement.width / renderer.domElement.height, 0.05, 50), p = new THREE.Vector3(); N.st.M.hips.getWorldPosition(p); cam.position.set(p.x + Math.sin(X.near) * 2.6, p.y + 0.3, p.z + Math.cos(X.near) * 2.6); cam.lookAt(p.x, p.y, p.z); r0(s, cam); } renderer.domElement.toBlob(b => { fetch('http://127.0.0.1:8768/salida/' + nm, { method: 'POST', mode: 'no-cors', body: b }); X.snapOk = nm; }, 'image/jpeg', 0.8); } catch (e) { X.err = 'foto: ' + e.message; } }   // para probar: HM_MODELOS.X.snap = 'foto.jpg'
      return out; }; } catch (e) { X.err = 'render: ' + e.message; }

  /* ================= LOBO ================= */
  const L = { buf: null, loading: false, failed: false, D: null, Rg: null, holder: null, mixer: null, acts: {}, cur: null, oldH: 0, prev: new THREE.Vector3(), has: false, vy: 0, hs: 0, edad: null, idleT: 0, hideT: 0, h0: 1 };
  function loadLobo() {
    if (L.loading || L.buf || L.failed) return; L.loading = true;
    getGlb('lobo')
      .then(b => { L.buf = b; }).catch(e => { L.failed = true; X.err = 'lobo: ' + e.message; console.warn('[modelos] lobo', e); }).finally(() => { L.loading = false; });
  }
  const mine = o => { for (let x = o; x; x = x.parent) if (x === L.holder) return true; return false; };
  function hideOld(D) { D.g.traverse(o => { if (!o.isMesh || mine(o) || !o.visible) return; o.visible = false; o.userData.lobo2Hid = 1; }); }
  function showOld(D) { D.g.traverse(o => { if (o.userData.lobo2Hid) { o.visible = true; delete o.userData.lobo2Hid; } }); }
  function measureOld(D) {
    const bb = new THREE.Box3(), b2 = new THREE.Box3(); D.g.updateMatrixWorld(true);
    D.g.traverse(o => { if (!o.isMesh || mine(o) || !o.geometry || !(o.visible || o.userData.lobo2Hid)) return; if (o.userData.ol) return; const gg = o.geometry; if (!gg.boundingBox) gg.computeBoundingBox(); b2.copy(gg.boundingBox).applyMatrix4(o.matrixWorld); bb.union(b2); });
    if (bb.isEmpty()) return 0; const s = new THREE.Vector3(); D.g.getWorldScale(s); return (bb.max.y - bb.min.y) / Math.max(1e-3, s.y);
  }
  async function setupLobo(D) {
    const Rg = await HM_GLB.rigParse(L.buf.slice(0), { srgb: true });
    for (const m of Rg.skinned) { m.bind(m.skeleton, new THREE.Matrix4()); m.castShadow = true; m.frustumCulled = false; }   // este archivo trae la malla con escala 100: se ata sin ella
    try { HM_GLB.toonize(Rg.root, 'dibujo'); } catch (e) {}
    Rg.root.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m) m.userData.noSplit = true; }); });
    const holder = new THREE.Group(); holder.name = 'lobo2'; holder.add(Rg.root);
    const mixer = new THREE.AnimationMixer(Rg.root), acts = {};
    for (const c of Rg.clips) { if (c.name.includes('|')) continue; const a = mixer.clipAction(c); if (/Jump_ToIdle|Death|Attack|HitReact/.test(c.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } acts[c.name] = a; }
    L.oldH = measureOld(D) || 0.6;
    D.g.add(holder);
    Object.assign(L, { D, Rg, holder, mixer, acts, cur: null, has: false, edad: null });
    hideOld(D);
  }
  function loboPlay(k, speed) { const a = L.acts[k]; if (!a) return; if (speed !== undefined) a.timeScale = speed; if (L.cur === k) return; const p = L.cur && L.acts[L.cur]; a.reset().play(); if (p) p.crossFadeTo(a, 0.25, false); L.cur = k; }
  function edadLobo() {
    let e = CFG.edadLobo; const auto = !EDAD_LOBO[e];
    if (auto) e = L.oldH < 0.42 ? 'cachorro' : L.oldH < 0.6 ? 'joven' : 'adulto';
    if (L.edad === e && L.auto === auto) return;
    const bones = []; L.Rg.root.traverse(o => { if (o.isBone) bones.push(o); });
    L.Rg.root.scale.setScalar(1); L.Rg.root.position.set(0, 0, 0);
    applyAge(bones, EDAD_LOBO[e]);
    const want = auto ? L.oldH : 0.62 * ALTO_LOBO[e];                       // en «Auto» mide lo mismo que el lobo del juego
    const k = want / Math.max(1e-3, boneSpan(L.Rg.root)); L.Rg.root.scale.setScalar(k); L.Rg.root.updateMatrixWorld(true);
    let lo = Infinity; const p = new THREE.Vector3(); L.Rg.root.traverse(o => { if (o.isBone) { o.getWorldPosition(p); lo = Math.min(lo, p.y); } });
    const base = new THREE.Vector3(); L.holder.getWorldPosition(base); const s = new THREE.Vector3(); L.holder.getWorldScale(s);
    L.Rg.root.position.y = -(lo - base.y) / Math.max(1e-3, s.y);            // las patas en el suelo del lobo
    L.edad = e; L.auto = auto;
  }
  function frameLobo(dt) {
    const D = g(() => PETS.find(p => p.dog)); if (!D || !D.g) return;
    if (!CFG.lobo) { if (L.holder) { showOld(L.D); L.holder.visible = false; } return; }
    if (!L.Rg) { if (!L.buf) { loadLobo(); return; } if (!L.busy) { L.busy = true; setupLobo(D).catch(e => { L.failed = true; X.err = 'lobo: ' + e.message; console.warn('[modelos] lobo', e); }); } return; }
    if (L.D !== D) { L.D = D; D.g.add(L.holder); L.oldH = measureOld(D) || L.oldH; L.edad = null; }
    L.holder.visible = D.g.visible !== false;
    L.hideT -= dt; if (L.hideT <= 0) { L.hideT = 0.3; hideOld(D); }
    // el lobo del juego se pone de pie, a la altura del suelo: el modelo nuevo va en el mismo lugar (el grupo del lobo está en sus patas)
    L.holder.position.set(0, 0, 0);
    edadLobo();
    // movimiento: medido por cuánto se movió el lobo
    const p = new THREE.Vector3(); D.g.getWorldPosition(p);
    if (L.has && dt > 0) { const v = p.clone().sub(L.prev).divideScalar(dt); L.hs += (Math.hypot(v.x, v.z) - L.hs) * Math.min(1, dt * 8); L.vy += (v.y - L.vy) * Math.min(1, dt * 10); }
    L.prev.copy(p); L.has = true;
    const low = g(() => D.body && D.rig && D.body.position.y < D.rig.H * 0.78);   // sentado o echado
    if (Math.abs(L.vy) > 1.6 && L.hs > 0.6) loboPlay('Gallop_Jump', 1);
    else if (L.hs > 2.6) loboPlay('Gallop', Math.max(0.8, L.hs / 4.2));
    else if (L.hs > 0.25) loboPlay('Walk', Math.max(0.6, L.hs / 1.15));
    else if (low) loboPlay('Idle_2_HeadLow', 1);
    else { L.idleT -= dt; if (!/^Idle|^Eating/.test(L.cur || '') || L.idleT <= 0) { L.idleT = 6 + Math.random() * 6; const r = Math.random(); loboPlay(r < 0.6 ? 'Idle' : r < 0.85 ? 'Idle_2' : 'Eating', 1); } }
    L.mixer.update(dt);
  }

  /* ---------- ajustes ---------- */
  function ui() {
    const P = document.getElementById('panel'); if (!P) return; let box = document.getElementById('modelosBox');
    if (!box) { box = document.createElement('div'); box.id = 'modelosBox'; box.style.cssText = 'display:grid;gap:8px;margin:10px 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.15)'; P.appendChild(box);
      box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, v = b.dataset.v;
        if (k === 'nino3d') { CFG.nino3d = v === '1'; lsSet('hm-nino3d2', v); if (CFG.nino3d && N.st) N.st.holder.visible = true; }
        if (k === 'anim') { CFG.anim = v === '1'; lsSet('hm-anim2', v); }
        if (k === 'edadNino') { CFG.edadNino = v; lsSet('hm-edad-nino', v); }
        if (k === 'lobo') { CFG.lobo = v === '1'; lsSet('hm-lobo2', v); if (CFG.lobo && L.holder) L.holder.visible = true; }
        if (k === 'edadLobo') { CFG.edadLobo = v; lsSet('hm-edad-lobo', v); L.edad = null; }
        ui(); try { canvas.focus(); } catch (er) {} }); }
    const row = (t, k, opts, cur) => '<div style="font-weight:700;margin-top:4px">' + t + '</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + opts.map(([v, n]) => '<button data-k="' + k + '" data-v="' + v + '" style="padding:6px 10px;border-radius:999px;border:1px solid ' + (String(cur) === v ? '#f2c14e' : 'rgba(255,255,255,.25)') + ';background:transparent;color:inherit">' + n + '</button>').join('') + '</div>';
    box.innerHTML = row('Niño', 'nino3d', [['1', 'Modelo 3D'], ['0', 'Maniquí']], CFG.nino3d ? '1' : '0') + row('Animaciones del niño', 'anim', [['1', 'Nuevas'], ['0', 'Antes']], CFG.anim ? '1' : '0') +
      row('Edad del niño', 'edadNino', [['nino', 'Niño'], ['joven', 'Joven'], ['adulto', 'Adulto']], CFG.edadNino) +
      row('Lobo', 'lobo', [['1', 'Nuevo'], ['0', 'Antes']], CFG.lobo ? '1' : '0') +
      row('Edad del lobo', 'edadLobo', [['auto', 'Auto'], ['cachorro', 'Cachorro'], ['joven', 'Joven'], ['adulto', 'Adulto']], CFG.edadLobo) +
      '<div style="opacity:.7;font-size:.85em">Animaciones y lobo: Quaternius (CC0).</div>';
  }
  setTimeout(() => { try { ui(); } catch (e) {} }, 600);
  function frame(dt) {
    try { frameNino(dt); } catch (e) { X.err = 'niño: ' + e.message; }
    try { frameLobo(dt); } catch (e) { X.err = 'lobo: ' + e.message; }
  }
  const dbg = () => ({ flip: g(() => AN.flipT), spin: g(() => AN.spinT), side: g(() => AN.sideT), trk: g(() => !!AN.trk), med: g(() => AN.medT), guard: g(() => pl.guard), faint: g(() => STORY.st().faint), atk: g(() => !!AN.atk), hurt: g(() => COMBAT.hurtT) });
  return { CFG, X, N, L, frame, ui, dbg, EDAD_NINO, EDAD_LOBO };
})();
self.HM_MODELOS = HM_MODELOS;
const prevFMod = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevFMod) prevFMod(dt, now); try { HM_MODELOS.frame(dt); } catch (e) {} };
} catch (e) { console.error('Modelos nuevos', e); }
