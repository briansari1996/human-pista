try {   // Niño 3D · el protagonista con su modelo GLB propio (esqueleto, cara anime, venas de energía y colores por poder)
/* Cómo funciona
   · El modelo viene adentro del juego (33p-nino3d-datos.js → self.HM_NINO3D_B64) y lo lee HM_GLB.rig como cualquier GLB con esqueleto.
   · El niño de piezas (06) sigue animándose igual pero invisible: HM_RIG copia su pose a los huesos del modelo en cada cuadro.
   · Si en el Creator pusiste tu propio modelo del niño (look.nino.glb, HC13), manda el tuyo y este no se carga.
   · Material propio: bandas toon, borde de luz, oclusión horneada, contorno negro, ojos y boca, venas que fluyen y runa del hombro.
   · Poderes: HM_PODER('fuego' | 'agua' | 'tierra' | 'aire' | 'espiritu' | 'todo', fuerza) enciende las venas con el color del poder.
     Solo: los poderes del todo del combate (onda, empuje) y meditar usan Espíritu; ganar energía da un pulso; la sombra lo cubre si la luz interior se apaga.
   · Ajustes: «Niño 3D» (sí/no, hm-nino3d) y «Color de la energía» (hm-elem). */
const N3D = (() => {
  const ID = 'nino-oficial-v1';
  const ELEM = HM_N3DMAT.ELEM;
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let ON = ls('hm-nino3d', '1') !== '0', BASE_EL = ELEM[ls('hm-elem', 'todo')] ? ls('hm-elem', 'todo') : 'todo';
  // el modelo viaja adentro del juego (lo mismo hace un juego compartido con HC14)
  if (self.HM_NINO3D_B64) { self.HM_EMB = self.HM_EMB || {}; HM_EMB.glb = HM_EMB.glb || {}; if (!HM_EMB.glb[ID]) HM_EMB.glb[ID] = self.HM_NINO3D_B64; }

  /* ---------- material ---------- */
  const { U, mkMat, mkOl } = HM_N3DMAT.create();                       // material compartido con el Creator (compartido/nino3d-mat.js)

  /* ---------- montar ---------- */
  const KR = { head, chest, pelvis, neck, armL, armR, legL, legR };
  let ST = null, loading = 0, state = 'nada', hideT = 0;
  const isIn = (o, p) => { for (let x = o; x; x = x.parent) if (x === p) return true; return false; };
  const adorno = o => { for (let x = o; x && x !== model; x = x.parent) if (x.userData && (x.userData.hcAd || x.userData.kind)) return true; return false; };   // accesorios y adornos: se ven (pegados al modelo 3D)
  const keep = o => (ST && isIn(o, ST.holder)) || isIn(o, staff) || adorno(o);
  function hideKid() {                                                     // el niño de piezas queda invisible (sigue animándose); el bastón y tus adornos se ven
    model.traverse(o => { if (!o.isMesh || !o.visible) return; for (let x = o; x && x !== model; x = x.parent) if (x.userData && x.userData.hcAd) return; if (!keep(o)) { o.visible = false; o.userData.n3dHid = true; } });
  }
  function showKid() { model.traverse(o => { if (o.userData.n3dHid) { o.visible = true; delete o.userData.n3dHid; } }); }
  // Creator → Personaje → Esqueleto: el niño oficial editado (huesos y pesos nuevos), guardado en el aparato
  let edWas = '';
  // el paquete del Creator se lee aquí mismo (este bloque no ve el PKG de los otros módulos); se relee cada 1,5 s
  let edC = null, edT = -1;
  function edId() {
    const now = performance.now(); if (edT >= 0 && now - edT < 1500) return edC; edT = now; edC = null;
    try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') === '0' || !p || p.app !== 'StudioHuman') return null;
      const E = p.look && p.look.nino && p.look.nino.ed; edC = E && E.id && E.on !== false ? E.id : null; } catch (e) {}
    return edC;
  }
  function userOwn() { try { return !!(self.HM_HC13 && HM_HC13.ST); } catch (e) { return false; } }
  function detach() { if (!ST) return; try { HM_RIG.unfollow(ST); } catch (e) {} showKid(); if (ST.holder.parent) ST.holder.parent.remove(ST.holder); ST = null; state = 'nada'; }
  function setup() {
    if (self.HM_SOLO_SALA) { if (ST) detach(); return; }   // 28 nov 2026 · mapa desde cero: el personaje es el maniquí liso (35b), no el modelo 3D oscuro con venas
    if (!ON || userOwn() || ST || !self.HM_GLB || !HM_GLB.rig || !self.HM_RIG || !(self.HM_EMB && HM_EMB.glb && HM_EMB.glb[ID])) return;
    const my = ++loading; state = 'cargando'; const useId = edId(); edWas = useId || '';
    (useId ? HM_GLB.rig(useId).catch(() => HM_GLB.rig(ID)) : HM_GLB.rig(ID)).then(Rg => {
      if (my !== loading || !ON || userOwn()) return;
      let ex = null; Rg.root.traverse(o => { if (o.name === 'Nino_Protagonista' && o.userData && o.userData.extras) ex = o.userData.extras; });
      // la cara y las expresiones del niño editado (Creator → Escultor → Cara) mandan; si no, las del original
      const meta = (ex && ex.cara ? ex : null) || (() => { try { return N3D_META(); } catch (e) { return null; } })() || {};
      XP = Object.assign({}, meta.expresiones || {});
      const cara = meta.cara, runa = meta.runa_hombro;
      if (runa) U.uRune.value.fromArray(runa);
      if (cara) { U.uEyeR.value.fromArray(cara.ojo_der); U.uEyeL.value.fromArray(cara.ojo_izq); U.uMouth.value.fromArray(cara.boca); U.uEyeS.value = 0.026 * (cara.escala || 1); }
      const skins = []; Rg.root.traverse(o => { if (o.isSkinnedMesh) skins.push(o); });
      for (const m of skins) {
        const g = m.geometry, n = g.attributes.position.count;
        g.setAttribute('acol', g.attributes.color || new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.8), 3));
        for (const a of ['_ao', '_glow', '_face', '_flex']) if (!g.attributes[a]) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n).fill(a === '_ao' ? 1 : 0), 1));
        let gad = !g.attributes.color; if (!gad && n < 3000) { const C = g.attributes.color.array; let r = 0, b = 0; for (let i = 0; i < C.length; i += 3) { r += C[i]; b += C[i + 2]; } gad = b > r * 2; }   // la pulsera brillante (cian)
        m.material = mkMat(gad); m.material.userData.noSplit = true; m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;
        const ol = new THREE.SkinnedMesh(g, mkOl()); ol.frustumCulled = false; ol.castShadow = false; ol.material.userData.noSplit = true; ol.userData.n3dOl = 1; m.parent.add(ol); ol.bind(m.skeleton, m.bindMatrix);
      }
      const st = HM_RIG.attach(KR, model, Rg, HM_RIG.auto(Rg.bones)); if (!st) { state = 'error'; return; }
      st.mor = []; for (const m of skins) if (m.morphTargetDictionary) { let ol = null; m.parent.children.forEach(c => { if (c.userData.n3dOl && c.geometry === m.geometry) ol = c; }); st.mor.push({ m, ol }); }
      st.k0 = 1; st.twist = true; st.skins = skins; ST = st; state = 'listo'; hideKid(); fitT = 0;
    }).catch(e => { state = 'error'; console.warn('[niño 3D]', e); });
  }
  // los datos extra del nodo (cara y runa) se leen del JSON del GLB
  function N3D_META() {                                                  // solo decodifica el comienzo del archivo (el JSON), no los 1,2 MB
    const B = self.HM_NINO3D_B64; if (!B) return null; const raw = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
    const h = raw(B.slice(0, 32)), len = h[12] | h[13] << 8 | h[14] << 16 | h[15] << 24, need = Math.ceil((20 + len) / 3) * 4, u = raw(B.slice(0, need));
    const js = JSON.parse(new TextDecoder().decode(u.subarray(20, 20 + len))); const nd = (js.nodes || []).find(n => n.name === 'Nino_Protagonista'); return nd && nd.extras || null; }

  /* ---------- energía y poderes ---------- */
  const EN = { base: 0.55, burst: 0, el: BASE_EL, hold: 0, col: new THREE.Color(ELEM[BASE_EL][1]), want: new THREE.Color(ELEM[BASE_EL][1]) };
  function poder(el, k) {
    if (!ELEM[el]) el = 'todo'; EN.el = el; EN.want.set(ELEM[el][1]); EN.hold = 2.2; EN.burst = Math.max(EN.burst, Math.max(0.3, Math.min(1, k === undefined ? 1 : k)));
  }
  function setBase(el) { if (!ELEM[el]) return; BASE_EL = el; lsSet('hm-elem', el); if (EN.hold <= 0) EN.want.set(ELEM[el][1]); poder(el, 0.6); }
  self.HM_PODER = poder;
  // poderes del todo del combate (onda y empuje): espíritu
  try { const ph0 = powerHit; powerHit = function (K) { try { poder('espiritu', 1); } catch (e) {} return ph0.apply(this, arguments); }; } catch (e) {}
  // ganar energía: un pulso suave del color de siempre
  try { const sa0 = spiritAdd; spiritAdd = function (n) { const r = sa0.apply(this, arguments); try { if (n >= 5) { poder(EN.hold > 0 ? EN.el : BASE_EL, Math.min(0.7, 0.25 + n / 60)); cara('alegre', 1.2); } } catch (e) {} return r; }; } catch (e) {}

  /* ---------- expresiones de la cara ----------
     Cada cuadro se elige una (golpe recibido → dolor, golpear → enojado, en guardia → determinado, meditar → calma, caída larga → sorpresa,
     poca energía → cansado, ganar energía → alegre) y la cara se mezcla hacia ella: párpados, ceño, boca y pupila (shader) y, si en el
     Creator le esculpiste una forma a esa expresión, también la forma (morph target con su nombre). HM_CARA('triste', 2) la fuerza un rato. */
  let XP = {}; const CA = { name: '', t: 0, cur: 'neutral', hurtW: 0 };
  function cara(name, secs) { if (!HM_N3DMAT.EXPR[name]) return; CA.name = name; CA.t = secs === undefined ? 1.5 : secs; }
  self.HM_CARA = cara;
  function pick() {
    if (FORCE.cara) return FORCE.cara; if (CA.t > 0) return CA.name;
    let faint = false; try { const S = STORY.st(); faint = !!(S && S.faint > 0); } catch (e) {}
    if (faint) return 'dolor';
    try { if (COMBAT.hurtT > 0) { cara('dolor', 0.6); return 'dolor'; } } catch (e) {}
    try { if (pl.hitT > 0.15 && pl.hitSpeed > 5.5) { cara('dolor', 0.5); return 'dolor'; } } catch (e) {}
    try { if (AN.medT >= 0.4) return 'calma'; } catch (e) {}
    try { if (AN.atk) { cara('enojado', 0.45); return 'enojado'; } } catch (e) {}
    try { if (pl.guard) return 'determinado'; } catch (e) {}
    try { if (!pl.ground && pl.vel.y < -10) return 'sorpresa'; } catch (e) {}
    try { if (SPIRIT.v < 15) return 'cansado'; } catch (e) {}
    try { if (Math.hypot(pl.vel.x, pl.vel.z) > 7.5) return 'determinado'; } catch (e) {}
    return 'neutral';
  }
  function caraFrame(dt) {
    CA.t -= dt; const want = pick(); CA.cur = want;
    const P = Object.assign({}, HM_N3DMAT.EXPR[want] || HM_N3DMAT.EXPR.neutral, XP[want] || {});
    HM_N3DMAT.face(U, P, dt * 9);
    for (const R of (ST && ST.mor) || []) { const D = R.m.morphTargetDictionary, I = R.m.morphTargetInfluences; if (!D || !I) continue;
      for (const k in D) { const i = D[k]; I[i] += ((k === want ? 1 : 0) - I[i]) * Math.min(1, dt * 9); }
      if (R.ol && R.ol.morphTargetInfluences) for (let i = 0; i < I.length; i++) R.ol.morphTargetInfluences[i] = I[i]; }   // (son Array, no Float32Array)
  }

  /* mismo alto que el niño de piezas (la física, la cámara y las fases están hechas para él): se mide su cuerpo escondido */
  let fitT = 0; const _bx = new THREE.Box3(), _bb = new THREE.Box3(), _ws = new THREE.Vector3();
  // El alto del niño de piezas se mide solo QUIETO y en el suelo (corriendo o saltando su caja cambia y el modelo "respiraría"),
  // y se guarda en su propia medida (sin la escala de la fase). Cada cuadro: alto guardado × escala actual de la fase.
  let kidLocal = 0, kidHd = -1, kidOK = false; const _ms = new THREE.Vector3();
  function fit() {
    if (!ST) return; model.updateMatrixWorld(true); model.getWorldScale(_ms);
    let quiet = true; try { quiet = pl.ground && Math.hypot(pl.vel.x, pl.vel.z) < 0.4 && !(AN.medT >= 0); } catch (e) {}
    const hd = (() => { try { return Math.round(PH.hd * 100); } catch (e) { return 0; } })();   // la cabeza cambia de tamaño con la fase: medir otra vez
    if (!kidLocal || (quiet && (hd !== kidHd || !kidOK))) {                 // la primera medida, si no estaba quieto de pie, es provisoria
      _bx.makeEmpty();
      model.traverse(o => { if (!o.isMesh || !o.userData.n3dHid || !o.geometry) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); _bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld); _bx.union(_bb); });
      if (_bx.isEmpty()) return; const h = (_bx.max.y - _bx.min.y) / Math.max(1e-4, _ms.y); if (!(h > 0.3)) return;
      kidLocal = h; kidOK = quiet; if (quiet) kidHd = hd;
    }
    const kidH = kidLocal * _ms.y;
    ST.holder.getWorldScale(_ws); const legK = _ws.y / (ST.k0 || 1), want = kidH / (1.35 * Math.max(1e-3, legK));
    if (isFinite(want)) ST.k0 = Math.max(0.3, Math.min(2, want * N3D_TALLA));
  }
  const N3D_TALLA = 0.97;                                                  // un poco más bajo que el niño de piezas (su pelo de punta suma alto)
  /* Tanda 2 · inercia del pelo y las telas: un resorte que sigue al cuerpo con retraso (frenar, girar, saltar) y el aire
     que empuja hacia atrás al correr. Se pasa al shader como un desplazamiento por la «flexibilidad» de cada vértice (_flex). */
  const FX = { p: new THREE.Vector3(), v: new THREE.Vector3(), o: new THREE.Vector3(), ov: new THREE.Vector3(), t: new THREE.Vector3(), ok: false };
  const _fw = new THREE.Vector3(), _fqm = new THREE.Quaternion(), _fsc = new THREE.Vector3();
  function flex(dt) {
    if (!ST || !(dt > 0)) return; ST.holder.getWorldPosition(_fw);
    if (!FX.ok || _fw.distanceTo(FX.p) > 3) { FX.p.copy(_fw); FX.v.set(0, 0, 0); FX.o.set(0, 0, 0); FX.ov.set(0, 0, 0); FX.ok = true; return; }
    const v = _fw.clone().sub(FX.p).divideScalar(dt); FX.p.copy(_fw);
    const acc = v.clone().sub(FX.v).divideScalar(dt); FX.v.lerp(v, Math.min(1, dt * 20));
    acc.clampLength(0, 60);
    FX.t.copy(FX.v).multiplyScalar(-0.011); FX.t.y = Math.max(-0.03, Math.min(0.05, -FX.v.y * 0.012));   // el aire lo empuja hacia atrás; al caer, el pelo sube
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { FX.ov.addScaledVector(FX.t.clone().sub(FX.o).multiplyScalar(90).sub(FX.ov.clone().multiplyScalar(9)).addScaledVector(acc, -0.06), h); FX.o.addScaledVector(FX.ov, h); }
    FX.o.clampLength(0, 0.09);
    // al espacio de la malla (sin la escala del personaje, sin su giro)
    const m = ST.skins && ST.skins[0]; const ref = m || ST.holder; ref.getWorldQuaternion(_fqm); ref.getWorldScale(_fsc);
    U.uFlexO.value.copy(FX.o).applyQuaternion(_fqm.invert()).divideScalar(Math.max(1e-3, _fsc.y));
    U.uFlexW.value = 0.4 + Math.min(1.2, FX.v.length() / 5);
  }
  const FORCE = {};                                                      // para las pruebas: HM_NINO3D.FORCE.L = 1 (todo luz)
  let blinkT = 2.5, blinkK = 0;
  function frame(dt) {
    U.uTime.value += dt;
    if (!ON) return;
    if (!ST) { if (!loading || state === 'nada') setup(); return; }
    if (userOwn()) { detach(); return; }
    if ((edId() || '') !== edWas) { detach(); loading = 0; return; }        // cambió el niño editado ↔ original: se vuelve a armar
    hideT -= dt; if (hideT <= 0) { hideT = 0.3; hideKid(); }
    try { flex(dt); } catch (e) {}
    fit();
    // luz del mundo (sol/luna) para las bandas toon
    try { _l.copy(sun.position).sub(sun.target.position).normalize(); U.uN3Light.value.copy(_l); const k = Math.max(0.55, Math.min(1.25, 0.45 + 0.5 * sun.intensity)); U.uLk.value += (k - U.uLk.value) * Math.min(1, dt * 2); U.uTint.value.setRGB(1, 1, 1).lerp(sun.color, 0.3); } catch (e) {}
    // energía: la del espíritu + meditar
    let lv = 0.35; try { lv = 0.3 + 0.6 * Math.max(0, Math.min(1, SPIRIT.v / 100)); } catch (e) {}
    let med = false; try { med = AN.medT >= 0.4; } catch (e) {}
    if (med) { lv = Math.min(1, lv + 0.35); if (EN.hold < 0.5) { EN.want.set(ELEM.espiritu[1]); EN.hold = 0.5; } }
    EN.hold -= dt; if (EN.hold <= 0 && !med) EN.want.set(ELEM[BASE_EL][1]);
    EN.col.lerp(EN.want, Math.min(1, dt * 4)); U.uElem.value.copy(EN.col);
    EN.burst = Math.max(0, EN.burst - dt * 0.75); U.uBurst.value = EN.burst;
    U.uEnergy.value += (lv - U.uEnergy.value) * Math.min(1, dt * 2);
    // luz y sombra: la misma que la historia le pone al niño (prólogo: sombra → mitad → luz); desmayado, sombra
    try { U.uL.value = FORCE.L !== undefined ? FORCE.L : STORY.chars().CUk.uLight.value; } catch (e) {}
    let sh = 0; try { const S = STORY.st(); if (S && S.faint > 0) sh = 1; } catch (e) {}
    U.uShadow.value += (sh - U.uShadow.value) * Math.min(1, dt * 3);
    try { caraFrame(dt); } catch (e) {}
    // parpadeo
    blinkT -= dt; if (blinkT <= 0) { blinkK = 0.14; blinkT = 2.2 + Math.random() * 3.5; } if (blinkK > 0) { blinkK -= dt; U.uBlink.value = blinkK > 0 ? Math.sin((1 - blinkK / 0.14) * Math.PI) : 0; }
  }
  const _l = new THREE.Vector3();
  /* pies en el suelo: el modelo tiene piernas más cortas que el niño de piezas, así que se baja la cadera lo que haga falta
     para que las plantas queden donde están las del niño de piezas (también al saltar o agacharse) */
  const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _hs = new THREE.Vector3();
  function plant() {
    const M = ST.M, H = M.hips; if (!H || !M.footL || !M.footR) return;
    ST.holder.getWorldScale(_hs); const myAnk = 0.085 * _hs.y;                                   // tobillo del modelo: 8,5 cm sobre la planta
    model.getWorldScale(_p2); const kidAnk = 0.074 * _p2.y;                                       // tobillo del niño de piezas: 7,4 cm
    const my = Math.min(M.footL.getWorldPosition(_p1).y, M.footR.getWorldPosition(_p2).y) - myAnk;
    const kid = Math.min(legL.an.getWorldPosition(_p1).y, legR.an.getWorldPosition(_p2).y) - kidAnk;
    const d = kid - my; if (!isFinite(d) || Math.abs(d) < 1e-4) return;
    H.getWorldPosition(_p1); _p1.y += d; H.parent.updateMatrixWorld(true); H.position.copy(H.parent.worldToLocal(_p1)); H.updateMatrixWorld(true);
  }
  /* Tanda 2 · pies derechos: el niño de piezas abre las puntas y el modelo 3D ya está de pie con las piernas abiertas;
     sumados, los pies quedaban girados hacia afuera. Se deja solo un poco de apertura natural (±7°) y se respeta la inclinación. */
  const _f1 = new THREE.Vector3(), _f2 = new THREE.Vector3(), _fq = new THREE.Quaternion(), _fp = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
  function feetStraight() {
    if (!N3D_FEET) return; const M = ST.M; let face = 0; try { face = pl.face; } catch (e) { return; }
    for (const [k, sd] of [['footL', 1], ['footR', -1]]) {
      const F = M[k]; if (!F) continue; const T = F.children.find(c => c.isBone); if (!T) continue;
      F.updateMatrixWorld(true); F.getWorldPosition(_f1); T.getWorldPosition(_f2); _f2.sub(_f1);
      const hz = Math.hypot(_f2.x, _f2.z); if (hz < 0.3 * _f2.length()) continue;                 // pie casi vertical (volteretas, puntillas): no tocar
      let d = Math.atan2(_f2.x, _f2.z) - face; d = Math.atan2(Math.sin(d), Math.cos(d));
      const want = Math.max(-0.12, Math.min(0.12, d * 0.25)), delta = want - d;
      _fq.setFromAxisAngle(_up, delta); F.parent.getWorldQuaternion(_fp);
      F.getWorldQuaternion(_f1q); _f1q.premultiply(_fq); F.quaternion.copy(_fp.invert().multiply(_f1q)); F.updateMatrixWorld(true);
    }
  }
  const _f1q = new THREE.Quaternion(); let N3D_FEET = true;
  /* Tanda 2 · giro del torso: lo hace HM_RIG.update con st.twist (compartido/pulido3.js) */

  { const r0 = renderer.render.bind(renderer); renderer.render = function (s, c) {
      if (ST && ON && s === scene) { try { const H = self.HM_HC11; if (H && H.PF && H.PF.need) { H.PF.need = false; H.feet(); } HM_RIG.update(ST, model); plant(); feetStraight(); if (HM_RIG.follow) HM_RIG.follow(ST); } catch (e) {} }
      return r0(s, c); }; }
  function setOn(v) { ON = !!v; lsSet('hm-nino3d', ON ? '1' : '0'); if (!ON) { loading++; detach(); } else setup(); ui(); }
  /* ---------- ajustes: Niño 3D y color de la energía ---------- */
  function ui() {
    const P = document.getElementById('panel'); if (!P) return; let box = document.getElementById('n3dBox');
    if (!box) { box = document.createElement('div'); box.id = 'n3dBox'; box.style.cssText = 'display:grid;gap:8px;margin:10px 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.15)'; P.appendChild(box);
      box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.on) setOn(b.dataset.on === '1'); if (b.dataset.el) { setBase(b.dataset.el); ui(); } try { canvas.focus(); } catch (er) {} }); }
    box.innerHTML = '<div style="font-weight:700">Niño 3D</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' + [['1', 'Modelo 3D'], ['0', 'Piezas (antes)']].map(([v, n]) => '<button data-on="' + v + '" style="padding:6px 10px;border-radius:999px;border:1px solid ' + ((ON ? '1' : '0') === v ? '#f2c14e' : 'rgba(255,255,255,.25)') + ';background:transparent;color:inherit">' + n + '</button>').join('') + '</div>' +
      '<div style="font-weight:700;margin-top:4px">Color de la energía</div><div style="display:flex;gap:6px;flex-wrap:wrap">' +
      Object.entries(ELEM).map(([k, [n, c]]) => '<button data-el="' + k + '" style="display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;border:1px solid ' + (k === BASE_EL ? c : 'rgba(255,255,255,.25)') + ';background:transparent;color:inherit"><i style="width:10px;height:10px;border-radius:50%;background:' + c + ';box-shadow:0 0 8px ' + c + '"></i>' + n + '</button>').join('') + '</div>' +
      '<div style="opacity:.7;font-size:.85em">Los poderes del todo y meditar usan Espíritu. Cada elemento tendrá su color cuando lo uses.</div>';
  }
  setTimeout(() => { try { ui(); } catch (e) {} try { setup(); } catch (e) {} }, 400);
  return { FORCE, frame, fit, poder, setBase, setOn, ELEM, cara, get CA() { return CA; }, get ST() { return ST; }, get state() { return state; }, U };
})();
self.HM_NINO3D = N3D;
const prevF3D = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF3D) prevF3D(dt, now); try { N3D.frame(dt); } catch (e) {} };
} catch (e) { console.error('Niño 3D', e); }
