/* ---------- v13 · detalle de los modelos (el MISMO código en el juego y en StudioHuman) ----------
   · Facetado: superficie suave o en caras planas (estilo low-poly).
   · Detalle del niño: cada pieza redonda se rehace con más o menos caras (menos = el juego va más rápido).
   · Ocultar piezas del niño: cejas, nariz, boca, orejas (se reconocen por su lugar en la cabeza, igual en el juego y en el Studio). */
self.HM_DETAIL = (() => {
  const PIEZAS = { cejas: 'Cejas', nariz: 'Nariz', boca: 'Boca', orejas: 'Orejas' };
  const near = (o, x, y, z, t = 2.5e-3) => Math.abs(Math.abs(o.position.x) - x) < t && Math.abs(o.position.y - y) < t && Math.abs(o.position.z - z) < t;
  const FIND = { cejas: o => near(o, 0.041, 0.172, 0.113), nariz: o => near(o, 0, 0.12, 0.122), boca: o => near(o, 0, 0.082, 0.112), orejas: o => near(o, 0.112, 0.13, 0) };
  const num = (v, d, a, b) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  function facetas(root, on) {                                // caras planas: cada triángulo con su propia normal (sirve con cualquier material, también el lobo 3D)
    if (!root) return;
    root.traverse(o => {
      if (!o.isMesh || !o.geometry || o.userData.f12 || o.base) return; const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m.isMeshBasicMaterial || m.side === THREE.BackSide) return;
      const u = o.userData;
      if (on) { if (u.dtFg && o.geometry === u.dtFg) return; if (!(o.isSkinnedMesh || /^(Sphere|Cylinder|Box|Torus|Cone|Capsule|Lathe|Circle|Dodecahedron|Icosahedron|Octahedron|Tetrahedron)Geometry$/.test(o.geometry.type))) return;   // las piezas que el juego mueve por dentro (telas) no se tocan
        const src = o.geometry, g = src.index ? src.toNonIndexed() : src.clone(); const pa = g.attributes.position && g.attributes.position.array; if (!pa || !pa.every(Number.isFinite)) { g.dispose(); return; }   // piezas raras: se quedan como están
        g.computeVertexNormals(); u.dtFsrc = src; u.dtFg = g; o.geometry = g; }
      else if (u.dtFg && o.geometry === u.dtFg) { o.geometry = u.dtFsrc; u.dtFg.dispose(); u.dtFg = null; }
    });
  }
  function detalle(root, k) {                                  // rehace las esferas con k veces sus caras
    if (!root) return; k = num(k, 1, 0.4, 2); const u = root.userData; if (u.dtK === k) return; u.dtK = k;
    root.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || o.userData.f12 || o.userData.f12h || o.base) return;
      const g0 = o.userData.dtG0 || (o.userData.dtFg && o.geometry === o.userData.dtFg ? o.userData.dtFsrc : o.geometry), P = g0.parameters; if (g0.type !== 'SphereGeometry' || !P) return;
      if (!o.userData.dtG0) { o.userData.dtG0 = g0; g0.computeBoundingBox(); }
      if (k === 1) { if (o.geometry !== g0) { o.geometry.dispose(); o.geometry = g0; } return; }
      const bb = g0.boundingBox, sx = (bb.max.x - bb.min.x) / 2, sy = (bb.max.y - bb.min.y) / 2, sz = (bb.max.z - bb.min.z) / 2, c = new THREE.Vector3(); bb.getCenter(c);
      const g = new THREE.SphereGeometry(1, Math.max(5, Math.round(P.widthSegments * k)), Math.max(4, Math.round(P.heightSegments * k)), P.phiStart, P.phiLength, P.thetaStart, P.thetaLength);
      g.scale(sx / (P.radius || 1) * (P.radius || 1), sy, sz); g.translate(c.x, c.y, c.z);
      if (o.geometry !== g0) o.geometry.dispose(); o.geometry = g;
    });
  }
  function ocultar(head, list) {                               // head: la cabeza del niño
    if (!head) return; const L = Array.isArray(list) ? list : [];
    for (const o of head.children) { if (!o.isMesh) continue; let hide = false; for (const k of L) if (FIND[k] && FIND[k](o)) hide = true; if (o.userData.dtH !== hide) { o.userData.dtH = hide; o.visible = !hide; } }
  }
  function kid(root, head, N) { N = N || {}; try { detalle(root, N.detalle); facetas(root, !!N.facetas); ocultar(head, N.ocultar); } catch (e) { console.warn('[detalle]', e); } }
  function wolf(root, L) { L = L || {}; try { facetas(root, !!L.facetas); } catch (e) { console.warn('[detalle lobo]', e); } }
  return { PIEZAS, kid, wolf, facetas, detalle, ocultar };
})();
