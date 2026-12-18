/* Retarget de animaciones entre esqueletos distintos (Human · Pista).
   Toma un clip de un esqueleto fuente (UAL de Quaternius: Rigify o Unreal) y lo "hornea" en el esqueleto destino
   (el niño: huesos Mixamo). Trabaja en espacio mundo: cada hueso destino gira lo mismo que gira su par fuente
   respecto de su pose de referencia (T-pose en los dos), así que no importa cómo estén orientados los huesos. */
self.HM_RETARGET = (() => {
  const norm = s => String(s).replace(/^mixamorig[_:]?/i, '').replace(/^DEF-/, '').replace(/[\[\]\.:\/]/g, '_').toLowerCase();
  const SIDE = (l, r) => [['l', l], ['r', r]];
  // destino (Mixamo, normalizado) → fuente por familia de esqueleto (normalizado)
  const MAPS = {
    rigify: Object.assign({ hips: 'hips', spine: 'spine_001', spine1: 'spine_002', spine2: 'spine_003', neck: 'neck', head: 'head' },
      ...SIDE('L', 'R').map(([s, S]) => ({ [`${s === 'l' ? 'left' : 'right'}shoulder`]: `shoulder_${S.toLowerCase()}`, [`${s === 'l' ? 'left' : 'right'}arm`]: `upper_arm_${S.toLowerCase()}`, [`${s === 'l' ? 'left' : 'right'}forearm`]: `forearm_${S.toLowerCase()}`, [`${s === 'l' ? 'left' : 'right'}hand`]: `hand_${S.toLowerCase()}`, [`${s === 'l' ? 'left' : 'right'}upleg`]: `thigh_${S.toLowerCase()}`, [`${s === 'l' ? 'left' : 'right'}leg`]: `shin_${S.toLowerCase()}`, [`${s === 'l' ? 'left' : 'right'}foot`]: `foot_${S.toLowerCase()}`, [`${s === 'l' ? 'left' : 'right'}toebase`]: `toe_${S.toLowerCase()}` }))),
    unreal: Object.assign({ hips: 'pelvis', spine: 'spine_01', spine1: 'spine_02', spine2: 'spine_03', neck: 'neck_01', head: 'head' },
      ...SIDE('l', 'r').map(([s]) => ({ [`${s === 'l' ? 'left' : 'right'}shoulder`]: `clavicle_${s}`, [`${s === 'l' ? 'left' : 'right'}arm`]: `upperarm_${s}`, [`${s === 'l' ? 'left' : 'right'}forearm`]: `lowerarm_${s}`, [`${s === 'l' ? 'left' : 'right'}hand`]: `hand_${s}`, [`${s === 'l' ? 'left' : 'right'}upleg`]: `thigh_${s}`, [`${s === 'l' ? 'left' : 'right'}leg`]: `calf_${s}`, [`${s === 'l' ? 'left' : 'right'}foot`]: `foot_${s}`, [`${s === 'l' ? 'left' : 'right'}toebase`]: `ball_${s}` })))
  };
  // destino con nombres estilo Unreal (Quaternius Universal Base Characters): pelvis → hips, thigh_l → leftupleg, …
  const TOMIX = Object.fromEntries(Object.entries(MAPS.unreal).map(([m, u]) => [u, m]));
  function bonesOf(root) { const m = new Map(); root.traverse(o => { if (o.isBone) m.set(norm(o.name), o); }); return m; }
  function family(srcBones) { return srcBones.has('pelvis') ? 'unreal' : 'rigify'; }
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3();
  const wq = (o, out) => o.getWorldQuaternion(out);

  /* src: { root, clips } con el clip de referencia en T-pose (nombre restClip); tgt: { root } en su pose de reposo (T-pose).
     Devuelve una función bake(clip, fps) → AnimationClip para el destino. */
  function make(src, tgt, o) {
    o = o || {};
    const SB = bonesOf(src.root), TB = bonesOf(tgt.root), fam = family(SB), MAP = MAPS[fam];
    const pairs = [];                                                          // en orden de jerarquía del destino
    tgt.root.traverse(b => { if (!b.isBone) return; let k = norm(b.name); if (!MAP[k] && TOMIX[k]) k = TOMIX[k]; const s = MAP[k] && SB.get(MAP[k]); if (s) pairs.push({ t: b, s, k }); });
    const srcMix = new THREE.AnimationMixer(src.root);
    // pose de referencia de la fuente: el clip en T-pose (A_TPose) en su primer cuadro
    const restClip = src.clips.find(c => c.name === (o.restClip || 'A_TPose'));
    const pose = (clip, t) => { srcMix.stopAllAction(); const a = srcMix.clipAction(clip); a.reset().play(); srcMix.setTime(t); src.root.updateMatrixWorld(true); };
    if (restClip) pose(restClip, 0); else src.root.updateMatrixWorld(true);
    const sRest = new Map(pairs.map(p => [p, wq(p.s, new THREE.Quaternion())]));
    // el destino se pone en la MISMA pose que la referencia de la fuente (p. ej. brazos abajo → T-pose):
    // cada hueso de una cadena gira para apuntar a su hijo en la misma dirección que su par fuente
    const bind = new Map(pairs.map(p => [p, p.t.quaternion.clone()]));
    const CH = { leftshoulder: 'leftarm', leftarm: 'leftforearm', leftforearm: 'lefthand', rightshoulder: 'rightarm', rightarm: 'rightforearm', rightforearm: 'righthand',
      leftupleg: 'leftleg', leftleg: 'leftfoot', leftfoot: 'lefttoebase', rightupleg: 'rightleg', rightleg: 'rightfoot', rightfoot: 'righttoebase' };
    if (o.matchPose !== false) {
      const byK = new Map(pairs.map(p => [p.k, p])), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), r = new THREE.Quaternion(), pw = new THREE.Quaternion();
      for (const p of pairs) {
        const ch = byK.get(CH[p.k]); if (!ch) continue;
        tgt.root.updateMatrixWorld(true);
        p.s.getWorldPosition(a); ch.s.getWorldPosition(b); const want = b.sub(a).normalize();
        p.t.getWorldPosition(c); ch.t.getWorldPosition(d); const have = d.sub(c).normalize();
        if (want.lengthSq() < 0.5 || have.lengthSq() < 0.5) continue;
        r.setFromUnitVectors(have, want);
        p.t.getWorldQuaternion(_q).premultiply(r);
        p.t.parent.getWorldQuaternion(pw).invert(); p.t.quaternion.copy(pw.multiply(_q));
      }
    }
    tgt.root.updateMatrixWorld(true);
    const tRest = new Map(pairs.map(p => [p, wq(p.t, new THREE.Quaternion())]));
    const tRestLocal = bind;
    for (const p of pairs) p.t.quaternion.copy(bind.get(p)); tgt.root.updateMatrixWorld(true);
    // alto de cadera en reposo, para escalar el desplazamiento del cuerpo
    const hipS = pairs.find(p => p.k === 'hips'); const sH0 = new THREE.Vector3(), tH0 = new THREE.Vector3();
    if (hipS) { hipS.s.getWorldPosition(sH0); hipS.t.getWorldPosition(tH0); }
    const tRootInv = new THREE.Matrix4().copy(tgt.root.matrixWorld).invert();
    const ratio = hipS ? Math.max(1e-3, tH0.y - new THREE.Vector3().setFromMatrixPosition(tgt.root.matrixWorld).y) / Math.max(1e-3, sH0.y - new THREE.Vector3().setFromMatrixPosition(src.root.matrixWorld).y) : 1;
    const hipPos0 = hipS ? hipS.t.position.clone() : null;

    function bake(clip, fps) {
      fps = fps || 30; const n = Math.max(2, Math.round(clip.duration * fps) + 1);
      const times = new Float32Array(n), Q = pairs.map(() => new Float32Array(n * 4)), H = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const t = Math.min(clip.duration, i / fps); times[i] = t; pose(clip, t);
        for (let j = 0; j < pairs.length; j++) {
          const p = pairs[j];
          // delta del hueso fuente en mundo respecto de su T-pose, aplicado a la T-pose del destino
          wq(p.s, _q).multiply(_q2.copy(sRest.get(p)).invert());
          const tw = _q.multiply(tRest.get(p));
          // a local: se resuelve con la rotación mundo del padre del destino ya horneada en este cuadro
          p.t.parent.updateWorldMatrix(true, false); p.t.parent.getWorldQuaternion(_q2).invert();
          p.t.quaternion.copy(_q2.multiply(tw)); p.t.updateMatrixWorld(true);
          p.t.quaternion.toArray(Q[j], i * 4);
        }
        if (hipS && o.move !== false) {                                         // subir/bajar la cadera (y avanzar si el clip lo hace)
          hipS.s.getWorldPosition(_v).sub(sH0).multiplyScalar(ratio);
          const local = hipS.t.parent.worldToLocal(tH0.clone().add(_v));
          if (o.inPlace !== false) { const l0 = hipS.t.parent.worldToLocal(tH0.clone()); local.x = l0.x; local.z = l0.z; }
          local.toArray(H, i * 3);
        }
      }
      // deja el destino en reposo
      for (const p of pairs) p.t.quaternion.copy(tRestLocal.get(p)); if (hipS) hipS.t.position.copy(hipPos0);
      const tracks = pairs.map((p, j) => new THREE.QuaternionKeyframeTrack(p.t.name + '.quaternion', times, Q[j]));
      if (hipS && o.move !== false) tracks.push(new THREE.VectorKeyframeTrack(hipS.t.name + '.position', times, H));
      return new THREE.AnimationClip(clip.name, clip.duration, tracks);
    }
    return { bake, pairs, family: fam, ratio };
  }
  return { make, norm, MAPS };
})();
