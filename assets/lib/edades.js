/* Edades de un personaje con esqueleto: se cambian las proporciones escalando huesos a lo largo (eje Y del hueso)
   y a lo ancho, compensando a los hijos para que no hereden el ancho. Las animaciones solo giran huesos,
   así que las proporciones se mantienen mientras se mueve. */
self.HM_EDADES = (() => {
  const norm = s => String(s).replace(/^mixamorig[_:]?/i, '').replace(/[\[\]\.:\/]/g, '_').toLowerCase();
  // [ancho, largo] por hueso (nombres normalizados). Lo que no está queda igual.
  const NINO = {
    nino: {},
    joven: { hips: [1.06, 1.06], spine: [1.04, 1.12], spine1: [1.06, 1.12], spine2: [1.1, 1.1], neck: [1, 1.25], head: [0.9, 0.9],
      leftshoulder: [1, 1.18], rightshoulder: [1, 1.18], leftarm: [1.05, 1.16], rightarm: [1.05, 1.16], leftforearm: [1.05, 1.14], rightforearm: [1.05, 1.14], lefthand: [1.05, 1.08], righthand: [1.05, 1.08],
      leftupleg: [1.06, 1.2], rightupleg: [1.06, 1.2], leftleg: [1.05, 1.2], rightleg: [1.05, 1.2], leftfoot: [1.05, 1.1], rightfoot: [1.05, 1.1] },
    adulto: { hips: [1.12, 1.1], spine: [1.1, 1.2], spine1: [1.14, 1.2], spine2: [1.2, 1.16], neck: [1.1, 1.4], head: [0.82, 0.84],
      leftshoulder: [1.05, 1.35], rightshoulder: [1.05, 1.35], leftarm: [1.14, 1.3], rightarm: [1.14, 1.3], leftforearm: [1.12, 1.26], rightforearm: [1.12, 1.26], lefthand: [1.1, 1.14], righthand: [1.1, 1.14],
      leftupleg: [1.14, 1.36], rightupleg: [1.14, 1.36], leftleg: [1.1, 1.36], rightleg: [1.1, 1.36], leftfoot: [1.1, 1.16], rightfoot: [1.1, 1.16] }
  };
  const leg = (w, l) => ({ frontupperleg_l: [w, l], frontupperleg_r: [w, l], frontlowerleg_l: [w, l], frontlowerleg_r: [w, l], backupperleg_l: [w, l], backupperleg_r: [w, l], backlowerleg_l: [w, l], backlowerleg_r: [w, l], backleg_l: [w, l], backleg_r: [w, l] });
  const LOBO = {
    cachorro: Object.assign({ head: [1.4, 1.35], neck1: [1.1, 0.75], torso: [1.05, 0.8], torso2: [1.05, 0.8], torso3: [1.05, 0.85], ear1_l: [1.2, 1.25], ear1_r: [1.2, 1.25], tail1: [1.1, 0.7] }, leg(1.2, 0.8)),
    joven: Object.assign({ head: [1.12, 1.1], torso2: [1, 0.95], ear1_l: [1.05, 1.08], ear1_r: [1.05, 1.08] }, leg(1, 0.95)),
    adulto: Object.assign({ head: [1, 1], neck1: [1.1, 1.05], torso: [1.12, 1.05], torso2: [1.12, 1.05], torso3: [1.08, 1.05] }, leg(1.06, 1.04))
  };
  // tamaño total de cada edad (multiplica el alto del modelo)
  const TALLA = { nino: 1, joven: 1, adulto: 1, cachorro: 0.55, lobojoven: 0.82, loboadulto: 1 };
  function apply(root, spec) {
    const bones = []; root.traverse(o => { if (o.isBone) bones.push(o); });
    for (const b of bones) { if (!b.userData.s0) b.userData.s0 = b.scale.clone(); b.scale.copy(b.userData.s0); }
    for (const b of bones) {
      const s = spec[norm(b.name)]; if (!s) continue;
      const [w, l] = s; b.scale.multiply(new THREE.Vector3(w, l, w));
      for (const c of b.children) if (c.isBone) c.scale.multiply(new THREE.Vector3(1 / w, 1 / l, 1 / w));
    }
    root.updateMatrixWorld(true);
  }
  /* Pone el modelo de pie en el suelo (y=0) con el alto pedido, medido por los huesos en la pose de reposo
     (pies: el hueso más bajo; cabeza: el más alto). Se llama después de apply(). */
  function fit(root, alto) {
    root.updateMatrixWorld(true);
    let lo = Infinity, hi = -Infinity; const p = new THREE.Vector3();
    root.traverse(o => { if (o.isBone) { o.getWorldPosition(p); lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); } });
    if (!(hi > lo)) return 1;
    const k = alto / (hi - lo); root.scale.multiplyScalar(k); root.updateMatrixWorld(true);
    lo = Infinity; root.traverse(o => { if (o.isBone) { o.getWorldPosition(p); lo = Math.min(lo, p.y); } });
    root.position.y -= lo; root.updateMatrixWorld(true);
    return k;
  }
  const ALTO = { nino: 1.35, joven: 1.6, adulto: 1.78, cachorro: 0.34, lobojoven: 0.55, loboadulto: 0.72 };
  return { apply, fit, NINO, LOBO, TALLA, ALTO, norm };
})();
