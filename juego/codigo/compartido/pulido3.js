/* ---------- HumanCreator HC13 · Pulido III (el MISMO código en el juego y en el Creator) ----------
   · HM_CURVA: curvas de suavidad dibujadas a mano (dos tiradores, como en los programas de animación).
   · HM_RIG: mover un personaje 3D con esqueleto (GLB) con la animación del niño: encuentra sus huesos por el nombre y los gira igual.
   · HM_LIVIANO: simplifica el lobo 3D (menos triángulos) sin romper su piel ni sus colores. */
self.HM_CURVA = (() => {
  const C = new Map();
  // curva de Bézier de (0,0) a (1,1) con tiradores (x1,y1) y (x2,y2); y puede pasarse de 0..1 (se pasa y vuelve)
  function bez(cv) {
    const a = Array.isArray(cv) && cv.length === 4 ? cv.map(v => +v || 0) : [0.42, 0, 0.58, 1], k = a.join(',');
    if (C.has(k)) return C.get(k);
    const [x1, y1, x2, y2] = [Math.max(0, Math.min(1, a[0])), a[1], Math.max(0, Math.min(1, a[2])), a[3]];
    const bx = t => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t, by = t => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
    const dx = t => 3 * (1 - t) * (1 - t) * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t * t * (1 - x2);
    const f = x => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 8; i++) { const d = dx(t), e = bx(t) - x; if (Math.abs(e) < 1e-5) break; if (Math.abs(d) < 1e-6) break; t = Math.max(0, Math.min(1, t - e / d)); }
      let lo = 0, hi = 1; if (Math.abs(bx(t) - x) > 1e-4) { for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (bx(t) < x) lo = t; else hi = t; } } return by(t); };
    if (C.size > 200) C.clear(); C.set(k, f); return f;
  }
  // las suavidades con nombre, como curva para empezar a editar
  const FROM = { smooth: [0.42, 0, 0.58, 1], lin: [0.33, 0.33, 0.67, 0.67], in: [0.55, 0, 1, 0.45], out: [0, 0.55, 0.45, 1], snap: [0.1, 0.8, 0.2, 1], back: [0.34, 1.56, 0.64, 1], bounce: [0.2, 1.3, 0.5, 0.9], step: [1, 0, 1, 0] };
  const fromEase = n => (FROM[n] || FROM.smooth).slice();
  // la función de suavidad de un fotograma (con su curva si es «a mano»)
  const of = (EASE, a, name) => name === 'curva' ? bez(a && a.cv) : (EASE[name] || EASE.smooth);
  return { bez, fromEase, of, FROM };
})();

self.HM_RIG = (() => {
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  // nombre del hueso → [parte, lado]
  function part(name) {
    const raw = String(name || ''), n = raw.replace(/^mixamorig\d*[:_]?/i, '').replace(/^(j_bip_|def[-_]|bip0?1[\s_]?|cc_base_|b_)/i, '');
    let side = '';
    if (/^(left|l[_.\s])/i.test(n) || /(left|[_.\s]l)$/i.test(n) || /[_.]l[_.]/i.test(n) || /^Left/.test(n)) side = 'L';
    else if (/^(right|r[_.\s])/i.test(n) || /(right|[_.\s]r)$/i.test(n) || /[_.]r[_.]/i.test(n) || /^Right/.test(n)) side = 'R';
    const b = n.toLowerCase().replace(/left|right/g, '').replace(/(^|[_.\s])(l|r)([_.\s]|$)/g, '$1$3').replace(/[^a-z0-9]/g, '');
    if (/toe|finger|thumb|index|middle|ring|pinky|eye|jaw|tongue|twist|roll|end$|top$|nub|ik|pole|target|ctrl/.test(b)) return null;
    if (/^(hips?|pelvis|root?hips)$/.test(b) || b === 'cog') return ['hips', ''];
    if (/^(neck)\d?$/.test(b)) return ['neck', ''];
    if (/^head$/.test(b)) return ['head', ''];
    if (/^(spine|chest|upperchest|torso)\d?$/.test(b)) return [/chest|spine[23]/.test(b) ? 'chest' : 'spine', ''];
    if (!side) return null;
    if (/(fore|lower)arm|elbow/.test(b)) return ['forearm', side];
    if (/hand|wrist/.test(b)) return ['hand', side];
    if (/(upper)?arm/.test(b)) return ['arm', side];
    if (/upleg|thigh|upperleg/.test(b)) return ['thigh', side];
    if (/foot|ankle/.test(b)) return ['foot', side];
    if (/leg|shin|calf|lowerleg|knee/.test(b)) return ['shin', side];
    return null;
  }
  const KEYS = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'forearmL', 'handL', 'armR', 'forearmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
  const KN = { hips: 'Cadera', spine: 'Espalda', chest: 'Pecho', neck: 'Cuello', head: 'Cabeza', armL: 'Brazo izq.', forearmL: 'Antebrazo izq.', handL: 'Mano izq.', armR: 'Brazo der.', forearmR: 'Antebrazo der.', handR: 'Mano der.',
    thighL: 'Muslo izq.', shinL: 'Pierna izq.', footL: 'Pie izq.', thighR: 'Muslo der.', shinR: 'Pierna der.', footR: 'Pie der.' };
  function auto(names) {                                                   // empareja solo por el nombre (Mixamo, Blender, VRM, Unreal…)
    const M = {};
    for (const nm of names) { const p = part(nm); if (!p) continue; const k = p[0] + p[1]; if (k === 'spine' && M.spine) { M.chest = M.chest || nm; continue; } if (k === 'chest' && M.chest) continue; if (!M[k]) M[k] = nm; }
    if (M.spine && !M.chest) { const i = names.indexOf(M.spine); const nx = names.slice(i + 1).find(n => { const p = part(n); return p && (p[0] === 'spine' || p[0] === 'chest'); }); if (nx) M.chest = nx; }
    return M;
  }
  /* nuestro personaje: dónde están sus articulaciones (cualquier rig del niño: juego o Creator) */
  function ours(R) {
    return { hips: R.pelvis, chest: R.chest, neck: R.neck || R.head, head: R.head, armL: R.armL.sh, forearmL: R.armL.el, handL: R.armL.wr, armR: R.armR.sh, forearmR: R.armR.el, handR: R.armR.wr,
      thighL: R.legL.hip, shinL: R.legL.kn, footL: R.legL.an, toeL: R.legL.toe, thighR: R.legR.hip, shinR: R.legR.kn, footR: R.legR.an, toeR: R.legR.toe };
  }
  // hueso → [desde, hasta] en nuestro personaje (la dirección que debe tener)
  const DIR = { spine: ['hips', 'chest'], chest: ['chest', 'neck'], neck: ['neck', 'head'], armL: ['armL', 'forearmL'], forearmL: ['forearmL', 'handL'], handL: ['forearmL', 'handL'], armR: ['armR', 'forearmR'], forearmR: ['forearmR', 'handR'], handR: ['forearmR', 'handR'],
    thighL: ['thighL', 'shinL'], shinL: ['shinL', 'footL'], footL: ['footL', 'toeL'], thighR: ['thighR', 'shinR'], shinR: ['shinR', 'footR'], footR: ['footR', 'toeR'] };
  const ORDER = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'forearmL', 'handL', 'armR', 'forearmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
  /* prepara un modelo con esqueleto para seguir a nuestro rig R. host = el grupo del personaje (se cuelga de él). */
  function attach(R, host, Rg, map) {
    const B = {}; Rg.root.traverse(o => { if (o.isBone || o.isObject3D) B[o.name] = B[o.name] || o; });
    const M = {}; for (const k of KEYS) if (map && map[k] && B[map[k]] && B[map[k]].isBone) M[k] = B[map[k]];
    if (!M.hips) return null;
    const holder = new THREE.Group(); holder.add(Rg.root); host.add(holder);
    // descanso: rotación de cada hueso respecto del personaje y hacia dónde apunta
    holder.updateMatrixWorld(true); const rest = {}, hq = Q(), inv = Q();
    host.getWorldQuaternion(hq); inv.copy(hq).invert();
    for (const k in M) { const b = M[k]; const wq = b.getWorldQuaternion(Q()); rest[k] = { lq: b.quaternion.clone(), rel: inv.clone().multiply(wq), lp: b.position.clone() }; }
    // la pieza «hija» que marca hacia dónde apunta cada hueso del modelo
    const childOf = k => { const b = M[k]; const want = { spine: 'chest', chest: 'neck', neck: 'head', armL: 'forearmL', forearmL: 'handL', armR: 'forearmR', forearmR: 'handR', thighL: 'shinL', shinL: 'footL', thighR: 'shinR', shinR: 'footR' }[k];
      if (want && M[want]) { let c = M[want]; while (c && c.parent !== b) c = c.parent; if (c) return c; }
      return b.children.find(c => c.isBone) || null; };
    const CH = {}; for (const k in M) CH[k] = childOf(k);
    // tamaño: largo de la pierna del modelo vs. la nuestra
    const legLen = (a, b, c) => a && b && c ? a.getWorldPosition(V()).distanceTo(b.getWorldPosition(V())) + b.getWorldPosition(V()).distanceTo(c.getWorldPosition(V())) : 0;
    const gl = legLen(M.thighL, M.shinL, M.footL) || legLen(M.thighR, M.shinR, M.footR) || Rg.h * 0.48;
    // columna: todos los huesos de la espalda entre la cadera y el cuello (Spine, Spine1, Spine2 en Mixamo) para repartir la curva
    let chain = []; if (M.spine && M.neck) { for (let x = M.neck.parent; x && x !== M.hips; x = x.parent) { chain.unshift(x); if (x === M.spine) break; } if (chain[0] !== M.spine) chain = []; }
    const chainQ = chain.map(b => b.quaternion.clone());
    const O = ours(R), st = { R, M, rest, CH, holder, Rg, gl, k: 1, O, hs0: host.getWorldScale(V()).y, chain: chain.length > 1 ? chain : null, chainQ, bend: 1 };
    return st;
  }
  const _a = V(), _b = V(), _c = V(), _d = V(), _q = Q(), _q2 = Q(), _pq = Q(), _hq = Q();
  function update(st, host) {
    const { M, rest, CH, holder, O } = st; if (!O.hips) return;
    // tamaño según el largo de la pierna de ahora (cambia con la fase)
    const ol = O.thighL && O.shinL && O.footL ? O.thighL.getWorldPosition(_a).distanceTo(O.shinL.getWorldPosition(_b)) + _b.distanceTo(O.footL.getWorldPosition(_c)) : 0;
    host.getWorldScale(_d); const k = ol > 0 && st.gl > 0 ? ol / st.gl * (st.hs0 || 1) / Math.max(1e-4, _d.y) * (st.k0 || 1) : 1; holder.scale.setScalar(k); holder.updateMatrixWorld(true);
    host.getWorldQuaternion(_hq);
    for (const key of ORDER) {
      const b = M[key]; if (!b) continue; const r = rest[key]; b.quaternion.copy(r.lq);
      if (key === 'hips' || key === 'head') {                              // orientación completa: igual que la nuestra
        const src = O[key]; if (!src) continue; src.getWorldQuaternion(_q); _q2.copy(_hq).multiply(r.rel);   // descanso en el mundo
        const relOurs = _q.premultiply(_pq.copy(_hq).invert());           // nuestra rotación respecto del personaje
        const want = _pq.copy(_hq).multiply(relOurs).multiply(r.rel);       // mundo deseado
        b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(want));
        if (key === 'hips') { src.getWorldPosition(_a); b.parent.updateMatrixWorld(true); b.position.copy(b.parent.worldToLocal(_a)); }
        b.updateMatrixWorld(true); continue;
      }
      const D = DIR[key], c = CH[key], f = O[D[0]], t = O[D[1]]; if (!c || !f || !t) continue;
      b.updateMatrixWorld(true); f.getWorldPosition(_a); t.getWorldPosition(_b); _b.sub(_a); if (_b.lengthSq() < 1e-8) continue; _b.normalize();
      b.getWorldPosition(_c); c.getWorldPosition(_d); _d.sub(_c); if (_d.lengthSq() < 1e-10) continue; _d.normalize();
      _q.setFromUnitVectors(_d, _b); b.getWorldQuaternion(_q2); _q.multiply(_q2);   // girar lo justo para apuntar igual
      b.parent.getWorldQuaternion(_pq); b.quaternion.copy(_pq.invert().multiply(_q)); b.updateMatrixWorld(true);
      if (st.twist && key === 'chest' && O.chest) twistTo(b, c, O.chest);   // Niño 3D: también el giro de los hombros (antes del brazo)
      if (key === 'chest' && st.chain && st.bend) spineCurve(st);
    }
  }
  /* Curva de la espalda repartida: nuestro personaje dobla el torso en una sola articulación; el modelo tiene 3 huesos de columna.
     Se toma cómo quedó orientado el pecho (lo de arriba de la columna), se vuelve la columna al descanso y esa misma vuelta se
     reparte en partes iguales entre todos sus huesos: el pecho termina igual (hombros, brazos y cabeza no cambian) y la cintura
     se curva suave en vez de quebrarse en un punto. */
  const _s1 = Q(), _s2 = Q(), _s3 = Q(), _sI = Q();
  function spineCurve(st) {
    const C = st.chain, n = C.length, last = C[n - 1];
    last.updateMatrixWorld(true); last.getWorldQuaternion(_s1);                                  // cómo debe terminar arriba
    for (let i = 0; i < n; i++) C[i].quaternion.copy(st.chainQ[i]); C[0].updateMatrixWorld(true);
    last.getWorldQuaternion(_s2);                                                                // arriba en descanso
    _s3.copy(_s1).multiply(_s2.invert());                                                        // la vuelta total (en el mundo)
    if (_s3.w < 0) { _s3.x = -_s3.x; _s3.y = -_s3.y; _s3.z = -_s3.z; _s3.w = -_s3.w; }
    _sI.identity().slerp(_s3, 1 / n);                                                            // un pedazo igual por hueso
    for (const b of C) { b.getWorldQuaternion(_s1); _s1.premultiply(_sI); b.parent.getWorldQuaternion(_s2); b.quaternion.copy(_s2.invert().multiply(_s1)); b.updateMatrixWorld(true); }
  }
  // gira el hueso alrededor de su propio eje para que su eje X (los hombros) quede como el del nuestro
  const _tx = V(), _ty = V(), _tz = V(), _tq = Q(), _tw = Q(), _tp = Q();
  function twistTo(b, c, src) {
    b.getWorldPosition(_tx); c.getWorldPosition(_tz); _tz.sub(_tx); if (_tz.lengthSq() < 1e-10) return; _tz.normalize();
    src.getWorldQuaternion(_tq); _tx.set(1, 0, 0).applyQuaternion(_tq); b.getWorldQuaternion(_tw); _ty.set(1, 0, 0).applyQuaternion(_tw);
    _tx.addScaledVector(_tz, -_tx.dot(_tz)); _ty.addScaledVector(_tz, -_ty.dot(_tz)); if (_tx.lengthSq() < 1e-6 || _ty.lengthSq() < 1e-6) return; _tx.normalize(); _ty.normalize();
    const ang = Math.atan2(_tz.dot(_ty.clone().cross(_tx)), _ty.dot(_tx)); if (Math.abs(ang) < 1e-3 || Math.abs(ang) > 1.4) return;
    _tq.setFromAxisAngle(_tz, ang); _tw.premultiply(_tq); b.parent.getWorldQuaternion(_tp); b.quaternion.copy(_tp.invert().multiply(_tw)); b.updateMatrixWorld(true);
  }
  /* Accesorios y adornos sobre el modelo 3D: siguen colgados de las articulaciones del muñeco (así su editor y su guardado no
     cambian), pero cada cuadro se dibujan pegados al hueso del modelo que corresponde: mismo lugar, giro y tamaño relativos que
     tendrían sobre el muñeco. Se reconocen por userData.hcAd (adornos) o userData.kind (accesorios). */
  const _fm = new THREE.Matrix4(), _fl = new THREE.Matrix4(), _fp = new THREE.Matrix4(), _fq = Q(), _fv = V(), _fs = V(), _fw = V();
  const isAd = o => !!(o.userData && (o.userData.hcAd || o.userData.kind));
  // tamaño de cada parte del modelo respecto de la del muñeco (la cabeza del muñeco es más grande: un sombrero hecho para ella quedaría enorme)
  const SEG = { chest: ['chest', 'neck'], neck: ['neck', 'head'], armL: ['armL', 'forearmL'], forearmL: ['forearmL', 'handL'], armR: ['armR', 'forearmR'], forearmR: ['forearmR', 'handR'], thighL: ['thighL', 'shinL'], shinL: ['shinL', 'footL'], thighR: ['thighR', 'shinR'], shinR: ['shinR', 'footR'] };
  const _ra = V(), _rb = V();
  const dd = (a, b) => a.getWorldPosition(_ra).distanceTo(b.getWorldPosition(_rb));
  function headTop(P) { let y = 0; for (const c of P.children) { if (!c.isMesh || isAd(c) || !c.geometry) continue; if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); y = Math.max(y, c.position.y + c.geometry.boundingBox.max.y * c.scale.y); } return y; }
  function ratio(st, key, P, B) {
    const { M, O, CH } = st; let r = 1;
    if (key === 'head') { const T = B.children.find(c => c.isBone); if (T) { if (st.hTop === undefined) st.hTop = headTop(P); P.getWorldScale(_fw); const lp = st.hTop * _fw.y; if (lp > 1e-4) r = dd(B, T) / lp; } }
    else if (SEG[key]) { const [a, b] = SEG[key]; if (O[a] && O[b] && CH[key]) { const lp = dd(O[a], O[b]); if (lp > 1e-4) r = dd(B, CH[key]) / lp; } }
    return Math.max(0.4, Math.min(1.6, r));
  }
  function follow(st) {
    const { M, rest, O } = st; if (!O) return; st.fol = st.fol || new Set(); const seen = new Set();
    for (const k in O) {
      const P = O[k], key = k === 'toeL' || k === 'toeR' ? null : k, B = key && M[key]; if (!P || !B || !rest[key]) continue;
      for (const o of P.children) {
        if (!isAd(o)) continue; seen.add(o);
        B.updateMatrixWorld(true); B.getWorldPosition(_fv); B.getWorldQuaternion(_fq); _fq.multiply(_q2.copy(rest[key].rel).invert());   // el hueso, con el giro de descanso del muñeco
        P.getWorldScale(_fs); _fs.multiplyScalar(ratio(st, key, P, B)); _fm.compose(_fv, _fq, _fs);
        _fl.compose(o.position, o.quaternion, o.scale); _fp.copy(P.matrixWorld).invert();
        o.matrix.copy(_fp).multiply(_fm).multiply(_fl); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; o.updateMatrixWorld(true);
      }
    }
    for (const o of st.fol) if (!seen.has(o)) o.matrixAutoUpdate = true;          // ya no está (se borró o cambió de hueso)
    st.fol = seen;
  }
  function unfollow(st) { if (st && st.fol) for (const o of st.fol) { o.matrixAutoUpdate = true; o.updateMatrix(); } }
  return { part, auto, KEYS, KN, attach, update, ours, follow, unfollow, isAd };
})();

self.HM_LIVIANO = (() => {
  // junta vértices cercanos que se mueven con el mismo hueso: menos triángulos, la misma forma y los mismos colores
  function simplify(geo, target) {
    const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, I = geo.index; if (!P || !I) return geo;
    const nv = P.count, nt = I.count / 3; if (!(target > 0) || target >= nt) return geo;
    const dom = new Uint16Array(nv); for (let v = 0; v < nv; v++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW ? SW.array[v * 4 + k] : 0; if (w > bw) { bw = w; bi = SI ? SI.array[v * 4 + k] : 0; } } dom[v] = bi; }
    geo.computeBoundingBox(); const bb = geo.boundingBox, mn = bb.min;
    const pass = cell => {
      const cl = new Map(), rep = new Int32Array(nv), cx = new Float64Array(0); const sum = new Map();
      for (let v = 0; v < nv; v++) { const k = dom[v] + ':' + Math.floor((P.getX(v) - mn.x) / cell) + ':' + Math.floor((P.getY(v) - mn.y) / cell) + ':' + Math.floor((P.getZ(v) - mn.z) / cell);
        let c = cl.get(k); if (!c) { c = { vs: [], x: 0, y: 0, z: 0 }; cl.set(k, c); } c.vs.push(v); c.x += P.getX(v); c.y += P.getY(v); c.z += P.getZ(v); }
      for (const c of cl.values()) { const n = c.vs.length, mx = c.x / n, my = c.y / n, mz = c.z / n; let best = c.vs[0], bd = Infinity; for (const v of c.vs) { const d = (P.getX(v) - mx) ** 2 + (P.getY(v) - my) ** 2 + (P.getZ(v) - mz) ** 2; if (d < bd) { bd = d; best = v; } } for (const v of c.vs) rep[v] = best; }
      const out = [], seen = new Set();
      for (let t = 0; t < nt; t++) { const a = rep[I.array[t * 3]], b = rep[I.array[t * 3 + 1]], c = rep[I.array[t * 3 + 2]]; if (a === b || b === c || a === c) continue;
        const s = [a, b, c].sort((x, y) => x - y).join(','); if (seen.has(s)) continue; seen.add(s); out.push(a, b, c); }
      return out;
    };
    const size = Math.max(bb.max.x - mn.x, bb.max.y - mn.y, bb.max.z - mn.z);
    let lo = size / 2000, hi = size / 15, best = null;
    for (let i = 0; i < 14; i++) { const mid = Math.sqrt(lo * hi), o = pass(mid); if (o.length / 3 > target) lo = mid; else { hi = mid; best = o; } }
    if (!best) best = pass(hi);
    // quitar los vértices que ya no se usan (más liviano en la tarjeta gráfica)
    const used = new Int32Array(nv).fill(-1); let n = 0; for (const v of best) if (used[v] < 0) used[v] = n++;
    const g = new THREE.BufferGeometry();
    for (const [name, A] of Object.entries(geo.attributes)) { const sz = A.itemSize, src = A.array, dst = new src.constructor(n * sz); for (let v = 0; v < nv; v++) if (used[v] >= 0) for (let c = 0; c < sz; c++) dst[used[v] * sz + c] = src[v * sz + c]; g.setAttribute(name, new THREE.BufferAttribute(dst, sz, A.normalized)); }
    const ix = n > 65535 ? new Uint32Array(best.length) : new Uint16Array(best.length); for (let i = 0; i < best.length; i++) ix[i] = used[best[i]];
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.liviano = { de: nt, a: ix.length / 3 };
    return g;
  }
  const NIV = { normal: 1, liviano: 0.5, muy: 0.25 };
  const level = p => { try { const v = p && p.look && p.look.lobo && p.look.lobo.liviano; return NIV[v] ? v : 'normal'; } catch (e) { return 'normal'; } };
  function apply(geo, lev) { const k = NIV[lev] || 1; if (k >= 1) return geo; const nt = geo.index.count / 3; return simplify(geo, Math.round(nt * k)); }
  return { simplify, apply, level, NIV };
})();
