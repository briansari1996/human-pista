try {   // HumanCreator HC5 · rendimiento: no dibujar lo que la niebla ya esconde, ni los contornos lejanos (casi no se notan)
const RND = (() => {
  const FAR = 1;                                                         // capa que la cámara no mira
  const C = { cut: 0, ocut: 40, scut: 72, list: [], outs: [], t: 0, hidden: 0, ohidden: 0 };
  const box = new THREE.Box3(), v = new THREE.Vector3(), cpos = new THREE.Vector3();
  let ground = null; for (const o of scene.children) if (o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.width === 230) ground = o;
  function collect() {
    for (const E of C.list) for (const m of E.meshes) m.layers.set(0); for (const O of C.outs) O.m.layers.set(0);   // al rearmar, todo vuelve a verse y el recorte decide de nuevo
    C.list = []; const outs = new Set((WORLD.OUTS || [])); const SBG = new Set(); try { for (const s of STORY.sombras().list) SBG.add(s.g); } catch (e) {}
    for (const o of scene.children) {
      if (o === ground || o === sky || o.isLight || o.isCamera || o.isInstancedMesh || (o.userData && (o.userData.noCull || o.userData.noLift))) continue;
      if (!(o.isMesh || o.isGroup || o.isSprite || o.isPoints || o.isLine)) continue;
      box.makeEmpty(); try { box.expandByObject(o); } catch (e) { continue; } if (box.isEmpty()) continue;
      const r = box.getSize(v).length() / 2; if (r > 7) continue;            // lo grande (edificios, cerros) se queda siempre
      const c = box.getCenter(new THREE.Vector3()), off = c.sub(o.position), meshes = [];
      o.traverse(m => { if ((m.isMesh || m.isSprite || m.isPoints || m.isLine) && !outs.has(m)) meshes.push(m); });
      if (meshes.length) C.list.push({ o, off, r, meshes, far: false, sb: SBG.has(o) });
    }
    C.outs = (WORLD.OUTS || []).map(m => ({ m, far: false }));
  }
  function apply(V) {
    const fog = scene.fog ? scene.fog.far : 120, want = typeof V.distDetalle === 'number' && V.distDetalle > 0 ? Math.min(V.distDetalle, fog * 1.05) : fog * 1.05;
    C.cut = want; C.ocut = typeof V.distContorno === 'number' ? Math.max(10, Math.min(200, V.distContorno)) : 40; C.t = 1;
  }
  function tick(dt) {
    C.t -= dt; if (C.t > 0) return; C.t = 0.25; cpos.copy(camera.position); let h = 0, oh = 0;
    for (const E of C.list) {
      v.copy(E.o.position).add(E.off); const far = v.distanceTo(cpos) - E.r > (E.sb ? Math.min(C.cut, C.scut) : C.cut);   // HC9: las sombras lejanas (muchas piezas animadas) se cortan antes
      if (far !== E.far) { E.far = far; for (const m of E.meshes) if (far) m.layers.set(FAR); else m.layers.set(0); }
      if (far) h++;
    }
    for (const O of C.outs) { const p = O.m.parent; if (!p) continue; p.getWorldPosition(v); const far = v.distanceTo(cpos) > C.ocut; if (far !== O.far) { O.far = far; O.m.layers.set(far ? FAR : 0); } if (far) oh++; }
    C.hidden = h; C.ohidden = oh;
  }
  /* juntar piezas que no se mueven y comparten material (por sectores de 30 m, así se siguen recortando las que no se ven) */
  function batch() {
    const cells = new Map(), OUTM = WORLD.OUT, nm = new THREE.Matrix3(), vv = new THREE.Vector3();
    for (const o of scene.children.slice()) {
      if (!o.isMesh || o.isInstancedMesh || !o.userData.st || !o.visible || Array.isArray(o.material) || o.userData.hcId) continue;
      const g = o.geometry, at = Object.keys(g.attributes).sort().join(); if (at !== 'normal,position,uv') continue;
      if (o.children.some(c => c.material !== OUTM)) continue;
      const key = o.material.uuid + '|' + Math.floor(o.position.x / 30) + '|' + Math.floor(o.position.z / 30) + '|' + (o.castShadow ? 1 : 0);
      if (!cells.has(key)) cells.set(key, []); cells.get(key).push(o);
    }
    let merged = 0, made = 0;
    const bake = (list, outl) => {
      let nv = 0, ni = 0; for (const [m] of list) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let vo = 0, io = 0;
      for (const [m, k] of list) {
        const g = m.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, n = pa.count, M = m.matrixWorld.clone(); if (outl) M.multiply(new THREE.Matrix4().makeScale(1 + k, 1 + k, 1 + k));
        nm.getNormalMatrix(M); const flip = M.determinant() < 0;
        for (let i = 0; i < n; i++) { vv.fromBufferAttribute(pa, i).applyMatrix4(M); P.set([vv.x, vv.y, vv.z], (vo + i) * 3); vv.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N.set([vv.x, vv.y, vv.z], (vo + i) * 3); U[(vo + i) * 2] = ua.getX(i); U[(vo + i) * 2 + 1] = ua.getY(i); }
        const src = g.index ? g.index.array : null, cnt = src ? src.length : n;
        for (let t = 0; t < cnt; t += 3) { const a = src ? src[t] : t, b = src ? src[t + 1] : t + 1, c = src ? src[t + 2] : t + 2; I[io++] = vo + a; I[io++] = vo + (flip ? c : b); I[io++] = vo + (flip ? b : c); }
        vo += n;
      }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere(); G.computeBoundingBox(); return G;
    };
    for (const list of cells.values()) {
      if (list.length < 2) continue;
      for (const o of list) o.updateMatrixWorld(true);
      const body = new THREE.Mesh(bake(list.map(o => [o, 0]), false), list[0].material); body.castShadow = list[0].castShadow; body.receiveShadow = true; body.userData.batch = 1; scene.add(body);
      const outs = []; for (const o of list) for (const c of o.children) if (c.material === OUTM) outs.push([o, c.userData.hk || 0.012]);
      if (outs.length) { const ol = new THREE.Mesh(bake(outs, true), OUTM); ol.userData.batch = 1; scene.add(ol); }
      for (const o of list) scene.remove(o); merged += list.length; made++;
    }
    C.merged = merged; C.made = made;
  }
  // se arma un poco después (cuando ya cargaron los modelos y el mundo vivo)
  setTimeout(() => { try { batch(); } catch (e) { console.warn('[juntar]', e); } try { collect(); } catch (e) { console.warn('[rendimiento]', e); } }, 1500);
  setTimeout(() => { try { collect(); } catch (e) {} }, 6000);
  { let n0 = 0; setInterval(() => { try { const n = scene.children.length; if (n !== n0) { n0 = n; collect(); } } catch (e) {} }, 8000); }   // HC9: también lo que aparece después (sombras de zona, jefes, personajes)
  return { C, apply, tick, collect, batch };
})();
{ let V0 = {}; try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (p && p.visual) V0 = p.visual; } catch (e) {} RND.apply(V0); }
const prevF4 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF4) prevF4(dt, now); try { RND.tick(dt); } catch (e) {} };
const prevX4 = self.HM_EXTRA3; self.HM_EXTRA3 = (p, why) => { if (prevX4) prevX4(p, why); try { RND.apply((p && p.visual) || {}); } catch (e) {} };
self.HM_RND = RND;
} catch (e) { console.error('HumanCreator rendimiento', e); }
