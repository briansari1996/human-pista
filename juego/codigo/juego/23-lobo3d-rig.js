  /* ===== el lobo en 3D =====
     La malla del cachorro (20 000 triángulos) va con esqueleto sobre el MISMO rig del lobo: los huesos son los nodos del rig,
     así que todas las animaciones del juego (andar, saltar, sentarse, cola, orejas, mirada) la mueven sin tocar nada.
     Los pivotes del rig se reubican en la anatomía del modelo. El pelaje se pinta por zonas con los colores del lobo (StudioHuman los cambia).
     Si algo falla, todo vuelve atrás y queda el lobo de piezas. Se apaga en StudioHuman → Aspecto → Lobo → «Modelo 3D». */
  const W3D = (() => {
    const D = wolf(); if (!D || !D.dog || !D.rig || typeof HM_W3D === 'undefined' || !THREE.SkinnedMesh || !THREE.Skeleton) return null;
    try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (p && p.app === 'StudioHuman' && localStorage.getItem('hm-studio-on') !== '0' && p.look && p.look.lobo && p.look.lobo.modelo3d === false) return null; } catch (e) {}
    const M = HM_W3D, undo = [], hidden = [], added = [], legs0 = D.legs.map(L => ({ a: L.a, b: L.b, J: L.J })), R0 = D.rig, len0 = D.legLen, OLS = [], OLK = { value: M.ol }, ZK = { value: new THREE.Vector2(1, 1) };
    let geoScaled = false;
    const snap = o => { if (o) undo.push([o, o.position.clone(), o.rotation.clone(), o.scale.clone()]); };
    try {
      /* --- 1. geometría: posiciones, zonas de color, pesos e índices empaquetados --- */
      const raw = atob(M.b64), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
      const nv = M.nv, nt = M.nt; if (u8.length !== nv * 17 + nt * 6) throw new Error('datos del modelo incompletos');
      const dv = new DataView(u8.buffer), pos = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint16Array(nt * 3);
      for (let i = 0; i < nv * 3; i++) pos[i] = M.mn[i % 3] + dv.getUint16(i * 2, true) / 65535 * M.sz[i % 3];
      let o = nv * 6; const zone = u8.slice(o, o + nv * 3); o += nv * 3;
      for (let i = 0; i < nv * 4; i++) si[i] = u8[o + i]; o += nv * 4;
      for (let i = 0; i < nv * 4; i++) sw[i] = u8[o + i] / 255; o += nv * 4;
      for (let i = 0; i < nt * 3; i++) idx[i] = dv.getUint16(o + i * 2, true);
      let geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('zone', new THREE.BufferAttribute(zone, 3, true));
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
      if (self.HM_LIVIANO) try { self.HM_W3BASE = geo; const lv = HM_LIVIANO.level((() => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' ? p : null; } catch (e) { return null; } })()); geo = HM_LIVIANO.apply(geo, lv); self.HM_W3LV = lv; } catch (e) { console.warn('[lobo liviano]', e); }   // HC13 · P7
      /* --- 2. huesos = nodos del rig --- */
      const node = n => n === 'front' ? D.front : n === 'rear' ? D.rear : n === 'neck' ? D.neck : n === 'head' ? D.head : n.startsWith('ear') ? D.ears[+n.slice(3)] : n.startsWith('tail') ? D.tail[+n.slice(4)]
        : n.startsWith('up') ? D.legs[+n.slice(2)].up : n.startsWith('lo') ? D.legs[+n.slice(2)].lo : n.startsWith('paw') ? D.legs[+n.slice(3)].paw : null;
      const bones = M.bones.map(node); if (bones.some(b => !b) || M.inv.length !== bones.length) throw new Error('el rig del lobo no coincide');
      const inv = M.inv.map(a => new THREE.Matrix4().fromArray(a));
      /* --- 3. el rig se acomoda al modelo (alturas, largos de pata, cuello, orejas, cola) --- */
      [D.body, D.front, D.rear, D.neck, D.head, D.tongue].concat(D.ears, D.tail, D.eyes).forEach(snap); D.legs.forEach(L => { snap(L.up); snap(L.lo); snap(L.paw); });
      const R = Object.assign({}, R0, { H: M.H, gF: M.gF, gH: M.gH, jF: M.jF.slice(), jH: M.jH.slice(), up: M.up.slice(), lo: M.lo.slice(), paw: [R0.paw[0], M.pawH / 1.3, R0.paw[2]], neck: M.neck.slice(), stride: [0.42, 0.19] });
      const keep = new Set(D.eyes.concat([D.tongue])), band = [];
      D.g.traverse(q => {
        if (!q.isMesh) return; const h = q.material && q.material.color ? q.material.color.getHex() : -1;
        if (h === 0xc0392b || h === 0x2bb5a5 || h === 0xd4a73c) { band.push(q); snap(q); return; }
        if (keep.has(q) || (q.parent && keep.has(q.parent))) return;
        hidden.push(q);
      });
      const fur = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }); fur.userData.hm3d = 1;
      W.splitPatch(fur, CUw);
      const sp = fur.onBeforeCompile, mats = D.mats;
      fur.onBeforeCompile = (sh, rr) => {
        if (sp) sp(sh, rr);
        sh.uniforms.uFA = { value: mats[0].color }; sh.uniforms.uFB = { value: mats[1].color }; sh.uniforms.uFC = { value: mats[2].color }; sh.uniforms.uFD = { value: mats[3].color }; sh.uniforms.uZK = ZK;
        sh.vertexShader = 'attribute vec3 zone;\nvarying vec3 vZone;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone = zone;');
        sh.fragmentShader = 'uniform vec3 uFA;\nuniform vec3 uFB;\nuniform vec3 uFC;\nuniform vec3 uFD;\nuniform vec2 uZK;\nvarying vec3 vZone;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(mix(mix(uFA, uFB, clamp(vZone.x * uZK.x, 0.0, 1.0)), uFC, clamp(vZone.y * uZK.y, 0.0, 1.0)), uFD, vZone.z);');
      };
      fur.customProgramCacheKey = () => 'hm3d-fur';
      const om = new THREE.MeshBasicMaterial({ color: 0x110c1b, side: THREE.BackSide }); if (W.OUT && W.OUT.color) om.color = W.OUT.color; om.userData.noSplit = true;
      om.onBeforeCompile = sh => { sh.uniforms.uOlK = OLK; sh.vertexShader = 'uniform float uOlK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * uOlK;'); };
      om.customProgramCacheKey = () => 'hm3d-ol';
      const mk = (mat, tag) => { const s = new THREE.SkinnedMesh(geo, mat); s.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); s.frustumCulled = false; s.userData.ol = 1; s.userData.hm3d = tag; s.raycast = () => {}; return s; };
      const mesh = mk(fur, 1), ol = mk(om, 2); mesh.castShadow = true;
      /* ---- a partir de aquí se toca el lobo ---- */
      D.rig = R; D.legLen = R.H; D.body.position.y = R.H; D.front.position.z = R.gF; D.rear.position.z = R.gH;
      D.neck.position.set(0, R.neck[0], R.neck[1]); D.neck.rotation.x = R.neck[2]; D.head.position.set(0, M.NL, 0); D.head.rotation.x = -R.neck[2];
      D.ears.forEach((e, i) => { e.position.fromArray(M.ear[i]); e.rotation.z = -M.earZ * (i ? -1 : 1); });
      D.legs.forEach(L => { const k = L.fr ? 0 : 1; L.J = L.fr ? R.jF : R.jH; L.a = R.up[k]; L.b = R.lo[k]; L.up.position.set(L.J[0] * L.sd, L.J[1], L.J[2]); L.lo.position.set(0, -L.a, 0); L.paw.position.set(0, -L.b, 0); });
      D.tail.forEach((t, i) => { if (M.tail[i]) t.position.fromArray(M.tail[i]); });
      for (const q of hidden) { q.visible = false; q.userData.ol = 1; q.userData.hm3dHide = 1; }
      // ojos del juego (ámbar, con brillo y parpadeo) en las cuencas del modelo; lengua bajo el hocico
      const E0 = M.eye;
      D.eyes.forEach((e, i) => { const q = E0[i < 2 ? 0 : 1], pu = i % 2 ? 0.0065 : 0, ry = q[3]; e.position.set(q[0] + Math.sin(ry) * pu, q[1], q[2] + Math.cos(ry) * pu); e.rotation.y = ry; });   // cada ojo en su cuenca (la cara del modelo no es simétrica)
      if (D.tongue) D.tongue.position.fromArray(M.mouth);
      // la pulsera roja, a la medida de la pata nueva
      const L0 = D.legs[0], kb = M.bandR / (0.03 * 0.62), by = -L0.b * 0.7;
      for (const q of band) { if (q.geometry && q.geometry.type === 'TorusGeometry') { q.position.y = by; q.scale.set(kb, kb, 1.8); } else { q.position.set(q.position.x * kb, by, q.position.z * kb); q.scale.setScalar(1.8); } }
      D.g.add(mesh); D.g.add(ol); added.push(mesh, ol); OLS.push(ol);
      D.mats.push(fur);
      for (const e of D.eyes) e.geometry.scale(1.35, 1.35, 1.1); if (D.tongue) D.tongue.geometry.scale(1.7, 1.5, 1.5); geoScaled = true;
      // el grosor del contorno sigue al ajuste global de StudioHuman
      if (W.OUTS) W.OUTS.push({ userData: { hk: 1 }, set visible(v) { for (const q of OLS) q.visible = v; }, get visible() { return OLS[0] ? OLS[0].visible : true; }, scale: { setScalar(v) { OLK.value = M.ol * Math.max(0, v - 1); } } });
      const rest = D.legs.map(L => petIK(0.004, -(R.H + L.J[1] - M.pawH), L.a, L.b, L.fr ? -1 : 1));
      for (const q of band) q.visible = false;                                // sin accesorios: la pulsera no va en el modelo 3D
      D.hm3d = { zk: ZK, mouth: M.mouth, nose: M.nose, accHead: { p: [0, 0.0275, 0.09], s: 1.84 }, accNeck: { p: [0, -0.012, -0.087], s: 1.87 }, accLomo: { p: [0, -0.01, 0], s: 1.4 } };
      try { petApplyGrowth(D); } catch (e) {}                              // proporciones de cría ya suavizadas para este modelo
      return {
        on: true, mesh, ol, fur, OLK,
        // la copia del prólogo necesita su propio esqueleto (el clon comparte el del original)
        clone(root, map, PJ) {
          try {
            root.traverse(q => { if (!q.isSkinnedMesh || !q.userData.hm3d || !q.skeleton) return; const bs = q.skeleton.bones.map(map); if (bs.some(b => !b)) return; q.bind(new THREE.Skeleton(bs, q.skeleton.boneInverses), new THREE.Matrix4()); q.frustumCulled = false; q.raycast = () => {}; if (q.userData.hm3d === 2) OLS.push(q); });
            if (PJ) { PJ.hm3d = D.hm3d; PJ.sitK = 0.14; PJ.lieK = 0.38; (PJ.legs || []).forEach((L, i) => { if (rest[i]) { L.ru = rest[i][0]; L.rl = rest[i][1]; } }); }
          } catch (e) { console.warn('[lobo 3D] copia del prólogo', e); }
        }
      };
    } catch (e) {
      console.warn('[lobo 3D] no se pudo montar; queda el lobo de piezas', e);
      try {
        for (const [q, p, r, s] of undo) { q.position.copy(p); q.rotation.copy(r); q.scale.copy(s); }
        D.rig = R0; D.legLen = len0; D.legs.forEach((L, i) => { L.a = legs0[i].a; L.b = legs0[i].b; L.J = legs0[i].J; });
        for (const q of hidden) { if (q.userData.hm3dHide) { q.visible = true; q.userData.ol = 0; q.userData.hm3dHide = 0; } }
        if (D.tongue) D.tongue.visible = false;
        for (const q of added) if (q.parent) q.parent.remove(q);
        const k = D.mats.findIndex(m => m.userData && m.userData.hm3d); if (k >= 0) D.mats.splice(k, 1);
        if (geoScaled) { for (const e of D.eyes) e.geometry.scale(1 / 1.35, 1 / 1.35, 1 / 1.1); if (D.tongue) D.tongue.geometry.scale(1 / 1.7, 1 / 1.5, 1 / 1.5); }
        D.hm3d = null;
      } catch (e2) {}
      return null;
    }
  })();
  /* ----- estilo anime: ojos grandes con brillo, mejillas sonrosadas; el lobo con la mirada más viva ----- */
  (() => {
    const hiM = new THREE.MeshBasicMaterial({ color: 0xf4f6ff }); hiM.userData.noSplit = true;
    const hl = (p, x, y, z, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), hiM); m.position.set(x, y, z); m.userData.ol = 1; p.add(m); return m; };
    for (const e of EYES) { e.geometry.scale(1.5, 1.85, 1.15); e.position.y -= 0.003; hl(e, 0.0065, 0.0065, 0.0062, 0.0042); hl(e, -0.0075, -0.0062, 0.006, 0.0022); }
    const head = EYES[0] && EYES[0].parent;
    if (head) { const bl = new THREE.MeshBasicMaterial({ color: 0xff8f9c, transparent: true, opacity: 0.3, depthWrite: false }); for (const sd of [1, -1]) { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(0.019, 0.0085, 0.004); const m = new THREE.Mesh(g, bl); m.position.set(0.066 * sd, 0.108, 0.093); m.rotation.y = 0.6 * sd; m.userData.ol = 1; head.add(m); } self.HM_CHEEK = bl; }
    const D = wolf();
    if (D && D.eyes) D.eyes.forEach((e, i) => { if (i % 2 === 0) e.geometry.scale(1.3, 1.3, 1.05); else { e.geometry.scale(1.25, 1.2, 1.05); hl(e, 0.0028, 0.0042, 0.0036, 0.0028); } });
  })();
  addOutlines(model);
  // el cachorro del prólogo es una copia exacta del lobo del juego (mismas piezas y materiales), movida por el jugador
  let PUPG = null; const PJ = {};
  (() => {
    const D = wolf(); if (!D) return;
    addOutlines(D.g); patchChars();
    PUPG = D.g.clone(true); scene.add(PUPG); PUPG.visible = true;
    const a = [], b = []; D.g.traverse(o => a.push(o)); PUPG.traverse(o => b.push(o));
    const map = o => b[a.indexOf(o)];
    PJ.body = map(D.body); PJ.head = map(D.head); PJ.neck = map(D.neck); PJ.by = D.body ? D.body.position.y : 0.3;
    PJ.legs = (D.legs || []).map(L => ({ up: map(L.up), lo: map(L.lo), fr: L.fr }));
    PJ.tail = (D.tail || []).map(map); PJ.front = map(D.front); PJ.rear = map(D.rear); PJ.ears = (D.ears || []).map(map);
    (D.legs || []).forEach((L, i) => { PJ.legs[i].paw = map(L.paw); });
    PJ.nx0 = D.neck ? D.neck.rotation.x : 0; PJ.hx0 = D.head ? D.head.rotation.x : 0; PJ.seed = 1.7; PJ.ph = 0; PJ.sc = 1;
    if (W3D) W3D.clone(PUPG, map, PJ);
    PJ.ik = { pawH: D.rig.paw[1] * 1.3, legs: D.legs.map(L => ({ a: L.a, b: L.b, y: L.J[1], z: L.J[2], kn: L.fr ? -1 : 1 })) };   // datos para plantar las patas
  })();
  const pup = { pos: new V3(-55, 0, -55), vel: new V3(), face: Math.atan2(55, 55), ground: true, coyote: 0, jbuf: 0, ph: 0, land: 0, r: 0.24, h: 0.6, hp: 5, lv: 1, lunge: 0, lungeCd: 0, inv: 0, jumpV: 6.2, run: 3.5, hit: new Set() };
