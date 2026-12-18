/* ---------- HumanCreator HC5 · vegetación pintada (Mundo → Vegetación) ----------
   Pasto alto, flores, arbustos, árboles chicos, rocas y hongos de luz. Cada tipo se dibuja de una sola vez (instancias):
   miles de plantas cuestan casi lo mismo que una. Rocas y árboles se pueden pisar y trepar (cajas, con tope). */
const HM_FLORA = (() => { try {
  const OUT = { n: 0, cajas: 0 };
  let F = null; try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo && p.mundo.flora && typeof p.mundo.flora.p === 'string') F = p.mundo.flora; } catch (e) {}
  if (!F) return OUT;
  let pts; try { const b = atob(F.p), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); pts = new Int16Array(u.buffer, 0, Math.floor(u.length / 6) * 3); } catch (e) { return OUT; }
  const W = WORLD, TER = self.HM_TER && HM_TER.on ? HM_TER.TER : () => 0, N = Math.min(4000, pts.length / 3);
  const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const T = [
    { n: 'pasto', g: () => { const g = new THREE.ConeGeometry(0.07, 0.75, 3); g.translate(0, 0.37, 0); return g; }, c: 0x6f9a48, wind: true, s: [0.7, 1.4], var: 0.25, many: 3 },
    { n: 'flores', g: () => { const g = new THREE.IcosahedronGeometry(0.09, 0); g.translate(0, 0.35, 0); return g; }, c: 0xffffff, wind: true, s: [0.8, 1.3], pal: [0xff8fa8, 0xffd27a, 0xb8a0ff, 0xfff4e0, 0x9ffff2] },
    { n: 'arbusto', g: () => { const g = new THREE.IcosahedronGeometry(0.6, 0); g.scale(1, 0.75, 1); g.translate(0, 0.38, 0); return g; }, c: 0x4f7a3a, wind: true, s: [0.7, 1.5], var: 0.2, shadow: true },
    { n: 'arbol', g: () => { const g = new THREE.CylinderGeometry(0.12, 0.18, 1.8, 6); g.translate(0, 0.9, 0); return g; }, c: 0x5c4232, s: [0.8, 1.4], shadow: true, crown: true, solid: 0.35 },
    { n: 'roca', g: () => { const g = new THREE.DodecahedronGeometry(0.5, 0); g.translate(0, 0.25, 0); return g; }, c: 0x8d8579, s: [0.5, 1.6], var: 0.15, shadow: true, solid: 0.8 },
    { n: 'hongo', g: () => { const g = new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.7, 1); g.translate(0, 0.28, 0); return g; }, c: 0x9ffff2, glow: true, s: [0.7, 1.5] }];
  const by = T.map(() => []); for (let i = 0; i < N; i++) { const t = pts[i * 3 + 2]; if (t >= 0 && t < T.length) by[t].push(i); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
  let cajas = 0;
  T.forEach((D, t) => {
    const L = by[t]; if (!L.length) return;
    const reps = D.many || 1, cnt = L.length * reps, mat = W.worldMat(D.c, Object.assign({ flat: true }, D.wind ? { wind: true } : {}, D.glow ? { emissive: 0x2a8a80 } : {}));
    const im = new THREE.InstancedMesh(D.g(), mat, cnt); im.castShadow = !!D.shadow; im.receiveShadow = true; im.userData.noLift = 1;
    const crown = D.crown ? new THREE.InstancedMesh((() => { const g = new THREE.IcosahedronGeometry(0.95, 0); g.scale(1, 1.15, 1); g.translate(0, 2.2, 0); return g; })(), W.worldMat(0x4f8a3a, { flat: true, wind: true }), cnt) : null;
    if (crown) { crown.castShadow = true; crown.receiveShadow = true; crown.userData.noLift = 1; }
    let k = 0;
    for (const i of L) for (let r = 0; r < reps; r++) {
      const x = pts[i * 3] / 10 + (r ? (hash(i, r) - 0.5) * 0.5 : 0), z = pts[i * 3 + 1] / 10 + (r ? (hash(i, r + 7) - 0.5) * 0.5 : 0), s = D.s[0] + (D.s[1] - D.s[0]) * hash(i, 3 + r);
      e.set((hash(i, 5) - 0.5) * (t === 4 ? 0.6 : 0.15), hash(i, 6 + r) * 6.283, (hash(i, 8) - 0.5) * (t === 4 ? 0.6 : 0.15)); q.setFromEuler(e); sc.set(s, s * (t === 0 ? 0.8 + hash(i, 9 + r) * 0.6 : 1), s); ps.set(x, TER(x, z) - (t === 4 ? 0.1 * s : 0), z);
      m4.compose(ps, q, sc); im.setMatrixAt(k, m4); if (crown) crown.setMatrixAt(k, m4);
      if (D.pal) im.setColorAt(k, col.setHex(D.pal[Math.floor(hash(i, 11) * D.pal.length)])); else if (D.var) im.setColorAt(k, col.setHex(D.c).multiplyScalar(1 - D.var + hash(i, 12) * D.var * 2));
      if (crown) crown.setColorAt(k, col.setHex(0x4f8a3a).multiplyScalar(0.8 + hash(i, 13) * 0.4));
      if (D.solid && r === 0 && cajas < 400 && s * D.solid > 0.3) { const hw = s * D.solid * (t === 3 ? 0.5 : 0.6), hh = t === 3 ? 2.6 * s : 0.5 * s; boxes.push({ min: new V3(x - hw, ps.y, z - hw), max: new V3(x + hw, ps.y + hh, z + hw), id: boxes.length }); cajas++; }
      k++;
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; scene.add(im);
    if (crown) { crown.instanceMatrix.needsUpdate = true; if (crown.instanceColor) crown.instanceColor.needsUpdate = true; crown.frustumCulled = false; scene.add(crown); }
    OUT.n += L.length;
  });
  OUT.cajas = cajas;
  return OUT;
} catch (e) { console.error('HumanCreator vegetación', e); return { n: 0, cajas: 0 }; } })();
