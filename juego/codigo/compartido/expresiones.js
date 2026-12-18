/* ---------- HumanCreator HC10 · expresiones de cara y parpadeo (el MISMO código en el juego y en el Creator) ----------
   Se engancha a los ojos (y cejas, si las hay) de una cabeza: alegre, triste, enojado, sorprendido, con miedo, calma (ojos cerrados).
   Agrega una boca pequeña que solo se ve con una expresión. Respeta los cambios de forma de ojos (si otro código cambia la escala, la toma como base). */
self.HM_EXPR = (() => {
  const EX = {                                               // e: alto del ojo · by: subir cejas · br: ángulo (+ = enojo) · m: boca
    neutral: { n: 'Neutral', e: 1, by: 0, br: 0, m: null },
    alegre: { n: 'Alegre', e: 0.62, by: 0.004, br: -0.08, m: 'smile' },
    triste: { n: 'Triste', e: 0.8, by: 0.002, br: -0.42, m: 'frown' },
    enojado: { n: 'Enojado', e: 0.68, by: -0.004, br: 0.45, m: 'flat' },
    sorprendido: { n: 'Sorprendido', e: 1.32, by: 0.011, br: -0.05, m: 'o' },
    miedo: { n: 'Con miedo', e: 1.2, by: 0.007, br: -0.34, m: 'wave' },
    calma: { n: 'Ojos cerrados', e: 0.1, by: 0, br: -0.1, m: 'smallsmile' }
  };
  const LIST = Object.entries(EX).map(([k, v]) => [k, v.n]);
  function mouthGeo(kind, w) {
    const T = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0] * w, p[1] * w, p[2] * w))), 16, r * w, 5, false);
    if (kind === 'o') { const g = new THREE.TorusGeometry(0.2 * w, 0.075 * w, 6, 16); return g; }
    if (kind === 'smile') return T([[-0.5, 0.12, 0], [-0.25, -0.12, 0.04], [0, -0.2, 0.05], [0.25, -0.12, 0.04], [0.5, 0.12, 0]], 0.07);
    if (kind === 'smallsmile') return T([[-0.3, 0.05, 0], [0, -0.08, 0.04], [0.3, 0.05, 0]], 0.06);
    if (kind === 'frown') return T([[-0.45, -0.12, 0], [-0.2, 0.06, 0.04], [0, 0.1, 0.05], [0.2, 0.06, 0.04], [0.45, -0.12, 0]], 0.07);
    if (kind === 'wave') return T([[-0.42, 0, 0], [-0.2, 0.07, 0.03], [0, -0.04, 0.04], [0.2, 0.07, 0.03], [0.42, 0, 0]], 0.06);
    return T([[-0.4, 0, 0], [0, 0, 0.03], [0.4, 0, 0]], 0.065);
  }
  function attach(head, eyes, o) {
    o = o || {}; if (!head || !eyes || !eyes.length) return null;
    const E = eyes.filter(Boolean), cx = E.reduce((s, e) => s + e.position.x, 0) / E.length, ey = E.reduce((s, e) => s + e.position.y, 0) / E.length, ez = E.reduce((s, e) => s + e.position.z, 0) / E.length;
    const sp = E.length > 1 ? Math.abs(E[0].position.x - E[1].position.x) : 0.08, w = sp * 0.42;
    const brows = o.brows || head.children.filter(c => c.isMesh && E.every(e => c !== e) && Math.abs(Math.abs(c.position.x) - sp / 2) < sp * 0.12 && c.position.y > ey + sp * 0.12 && c.position.y < ey + sp * 0.45);
    const mat = o.mat || (E[0].material && E[0].material.clone ? E[0].material : new THREE.MeshBasicMaterial({ color: 0x241c19 }));
    const lips = head.children.find(c => c.isMesh && Math.abs(c.position.x) < 0.002 && Math.abs(c.position.y - 0.082) < 0.004 && Math.abs(c.position.z - 0.112) < 0.004) || null;   // los labios del niño
    const M = {}; for (const k of ['smile', 'smallsmile', 'frown', 'flat', 'o', 'wave']) { const m = new THREE.Mesh(mouthGeo(k, w), mat); if (lips) m.position.set(lips.position.x, lips.position.y, lips.position.z + 0.006); else m.position.set(cx, ey - sp * (o.my || 0.62), ez + sp * (o.mz || 0.04)); m.visible = false; m.userData.noSplit = true; m.renderOrder = 2; head.add(m); M[k] = m; }
    const R = { head, eyes: E, brows: brows.map(b => ({ o: b, y0: b.position.y, r0: b.rotation.z, sd: Math.sign(b.position.x) || 1, ly: null, lr: null })), M, cur: 'neutral', want: 'neutral', k: 0, hold: 0, blink: 0, blinkT: 1.5 + Math.random() * 3, blinkOn: o.blink !== false, eyeK: o.eyeK || null, lips, lipsHid: false, lipsV: true, sp, eb: E.map(e => ({ y: e.scale.y, last: null })) };
    return R;
  }
  function set(R, expr, hold) { if (!R) return; const k = EX[expr] ? expr : 'neutral'; if (k !== R.want) { R.want = k; } R.hold = hold === undefined ? 0 : hold; }
  function tick(R, dt) {
    if (!R) return;
    if (R.hold > 0) { R.hold -= dt; if (R.hold <= 0) R.want = R.base || 'neutral'; }
    // cambiar de cara: baja la anterior y sube la nueva (rápido)
    if (R.cur !== R.want) { R.k -= dt * 7; if (R.k <= 0) { R.k = 0; R.cur = R.want; } } else R.k = Math.min(1, R.k + dt * 6);
    const X = EX[R.cur] || EX.neutral, k = R.cur === 'neutral' ? 0 : R.k;
    // parpadeo
    if (R.blinkOn && R.cur !== 'calma') { R.blinkT -= dt; if (R.blinkT <= 0) { R.blink = 0.13; R.blinkT = 2.2 + Math.random() * 3.8; if (Math.random() < 0.15) R.blinkT = 0.25; } }
    if (R.blink > 0) R.blink = Math.max(0, R.blink - dt);
    const bl = R.blink > 0 ? Math.sin(Math.PI * (R.blink / 0.13)) : 0;
    if (R.eyeK) { R.eyeK((1 + (X.e - 1) * k) * (1 - 0.9 * bl)); } else R.eyes.forEach((e, i) => { const B = R.eb[i]; if (B.last !== null && Math.abs(e.scale.y - B.last) > 1e-6) B.y = e.scale.y; const v = B.y * (1 + (X.e - 1) * k) * (1 - 0.9 * bl); e.scale.y = Math.max(B.y * 0.06, v); B.last = e.scale.y; });
    for (const b of R.brows) { const o = b.o; if (b.ly !== null && Math.abs(o.position.y - b.ly) > 1e-6) b.y0 = o.position.y; if (b.lr !== null && Math.abs(o.rotation.z - b.lr) > 1e-6) b.r0 = o.rotation.z;
      o.position.y = b.y0 + X.by * k * (R.sp / 0.08); o.rotation.z = b.r0 + X.br * k * b.sd; b.ly = o.position.y; b.lr = o.rotation.z; }
    const want = !!X.m && k > 0.05 && !(R.lips && !R.lips.visible && !R.lipsHid);   // si ocultaste la boca (Detalle), no aparece
    for (const [mk, m] of Object.entries(R.M)) { const on = want && X.m === mk; m.visible = on; if (on) m.scale.setScalar(0.4 + 0.6 * k); }
    if (R.lips) { if (want && !R.lipsHid) { R.lipsV = R.lips.visible; R.lips.visible = false; R.lipsHid = true; } else if (!want && R.lipsHid) { R.lips.visible = R.lipsV; R.lipsHid = false; } }
  }
  return { EX, LIST, attach, set, tick, mouthGeo };
})();
