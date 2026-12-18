/* ---------- v13 · puntos libres: tus propios puntos de animación en cualquier parte del lobo 3D (el MISMO código en el juego y en StudioHuman) ----------
   Cada punto se pega a un hueso (cabeza, cuello, pecho, cola, una pata…) con un desplazamiento y un radio. Lo que esté dentro del radio se gira,
   se mueve y se agranda con suavidad (más fuerte en el centro). Se anima como cualquier articulación: claves q{i}x, q{i}y, q{i}z (girar),
   q{i}l, q{i}u, q{i}f (mover a un lado, arriba, adelante) y q{i}s (tamaño). La deformación se hace en la tarjeta gráfica, después del esqueleto. */
self.HM_FP = (() => {
  const MAX = 8;
  const ANCH = { head: 'Cabeza', neck: 'Cuello', front: 'Pecho', body: 'Cuerpo', rear: 'Grupa', ear0: 'Oreja izq.', ear1: 'Oreja der.', tail1: 'Cola (base)', tail3: 'Cola (mitad)', tail5: 'Cola (punta)',
    up0: 'Hombro izq.', lo0: 'Codo izq.', paw0: 'Mano izq.', up1: 'Hombro der.', lo1: 'Codo der.', paw1: 'Mano der.', up2: 'Muslo izq.', lo2: 'Corvejón izq.', paw2: 'Pie izq.', up3: 'Muslo der.', lo3: 'Corvejón der.', paw3: 'Pie der.' };
  const anchorOf = (R, a) => { if (!R || !a) return null; if (R[a] && R[a].isObject3D) return R[a]; let m = /^ear(\d)$/.exec(a); if (m) return (R.ears || [])[+m[1]] || null; m = /^tail(\d)$/.exec(a); if (m) { const T = R.tail || []; return T[Math.min(+m[1], T.length - 1)] || null; }
    m = /^(up|lo|paw)(\d)$/.exec(a); if (m) { const L = (R.legs || [])[+m[2]]; return L ? L[m[1]] : null; } return null; };
  const num = (v, d, a, b) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  function defs(list) { return (Array.isArray(list) ? list : []).slice(0, MAX).filter(d => d && ANCH[d.a]).map(d => ({ a: d.a, n: String(d.n || ''), o: [0, 1, 2].map(i => num(d.o && d.o[i], 0, -0.6, 0.6)), r: num(d.r, 0.06, 0.01, 0.4) })); }
  const GLSL = `
uniform vec4 uFpC[${MAX}]; uniform vec4 uFpA[${MAX}]; uniform vec4 uFpT[${MAX}]; uniform int uFpN;
vec3 hmFp(vec3 p) {
  for (int i = 0; i < ${MAX}; i++) { if (i >= uFpN) break;
    vec3 c = uFpC[i].xyz; float r = uFpC[i].w, d = length(p - c); if (d >= r) continue;
    float w = 1.0 - d / r; w = w * w * (3.0 - 2.0 * w);
    vec3 q = (p - c) * (1.0 + (uFpT[i].w - 1.0) * w); float an = uFpA[i].w * w;
    if (abs(an) > 1e-5) { vec3 ax = uFpA[i].xyz; float cs = cos(an), sn = sin(an); q = q * cs + cross(ax, q) * sn + ax * dot(ax, q) * (1.0 - cs); }
    p = c + q + uFpT[i].xyz * w;
  }
  return p;
}
`;
  function patch(mat) {                                       // agrega la deformación al material (una vez)
    if (!mat || mat.userData.fpU) return;
    const U = mat.userData.fpU = { uFpC: { value: new Float32Array(MAX * 4) }, uFpA: { value: new Float32Array(MAX * 4) }, uFpT: { value: new Float32Array(MAX * 4) }, uFpN: { value: 0 } };
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(mat, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL)
        .replace('#include <project_vertex>', 'vec4 hmW = modelMatrix * vec4( transformed, 1.0 );\nhmW.xyz = hmFp( hmW.xyz );\nvec4 mvPosition = viewMatrix * hmW;\ngl_Position = projectionMatrix * mvPosition;');
    };
    mat.customProgramCacheKey = () => (key ? key.call(mat) : '') + '|hmfp';
    mat.needsUpdate = true;
  }
  function bind(mesh) {                                       // cada malla lleva su propio estado (aunque compartan material)
    if (!mesh || mesh.userData.fpB) return; mesh.userData.fpB = 1;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]; mats.forEach(patch);
    const prev = mesh.onBeforeRender;
    mesh.onBeforeRender = function (r, s, c, g, m, gr) {
      if (prev) prev.call(this, r, s, c, g, m, gr);
      const S = this.userData.fpS, U = m && m.userData.fpU; if (!U) return;
      if (S && S.n) { U.uFpC.value.set(S.C); U.uFpA.value.set(S.A); U.uFpT.value.set(S.T); U.uFpN.value = S.n; } else U.uFpN.value = 0;
      m.uniformsNeedUpdate = true;
    };
  }
  const _q = new THREE.Quaternion(), _ql = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  function compute(R, list, val) {                            // posición, giro y movimiento de cada punto en el mundo
    const D = defs(list), S = { n: 0, C: new Float32Array(MAX * 4), A: new Float32Array(MAX * 4), T: new Float32Array(MAX * 4) };
    D.forEach((d, i) => {
      const A = anchorOf(R, d.a); if (!A) return;
      A.updateWorldMatrix(true, false); A.getWorldScale(_s); A.getWorldQuaternion(_q);
      const k = (Math.abs(_s.x) + Math.abs(_s.y) + Math.abs(_s.z)) / 3, j = S.n;
      _v.set(d.o[0], d.o[1], d.o[2]).applyMatrix4(A.matrixWorld); S.C.set([_v.x, _v.y, _v.z, d.r * k], j * 4);
      _e.set(val('q' + i + 'x'), val('q' + i + 'y'), val('q' + i + 'z')); _ql.setFromEuler(_e);
      _qi.copy(_q).invert(); const qw = _q.clone().multiply(_ql).multiply(_qi); if (qw.w < 0) { qw.x = -qw.x; qw.y = -qw.y; qw.z = -qw.z; qw.w = -qw.w; }
      const ang = 2 * Math.acos(Math.min(1, qw.w)), sn = Math.sqrt(Math.max(1e-12, 1 - qw.w * qw.w));
      S.A.set(ang > 1e-5 ? [qw.x / sn, qw.y / sn, qw.z / sn, ang] : [1, 0, 0, 0], j * 4);
      _v.set(val('q' + i + 'l'), val('q' + i + 'u'), val('q' + i + 'f')).applyQuaternion(_q).multiplyScalar(k);
      S.T.set([_v.x, _v.y, _v.z, 1 + val('q' + i + 's')], j * 4);
      S.n++;
    });
    return S;
  }
  function apply(meshes, R, list, val) {
    const ms = (meshes || []).filter(Boolean); if (!ms.length) return;
    const has = Array.isArray(list) && list.length;
    if (!has) { for (const m of ms) if (m.userData.fpS) m.userData.fpS = null; return; }
    const S = compute(R, list, val || (() => 0)); for (const m of ms) { bind(m); m.userData.fpS = S; }
  }
  /* juego: busca las mallas 3D del lobo (las que siguen al esqueleto) de un rig */
  function rigMeshes(R) {
    if (R.fpM && R.fpM.every(m => m.parent)) return R.fpM;
    let n = R.head || R.body; if (!n) return []; while (n.parent && n.parent.type !== 'Scene') n = n.parent;
    const out = []; n.traverse(o => { if (o.isSkinnedMesh && o.userData.hm3d) out.push(o); }); return (R.fpM = out);
  }
  return { MAX, ANCH, anchorOf, defs, apply, rigMeshes, compute };
})();
