/* ---------- v14 · modelos 3D propios (GLB / glTF): el MISMO código en el juego y en StudioHuman ----------
   Lector propio (sin librerías): lee el archivo, junta las piezas que comparten material (menos llamadas de dibujo = más fluido),
   apoya el modelo en el suelo (su base queda en y = 0, centrado) y lo guarda en el aparato (IndexedDB, no ocupa el guardado normal).
   Soporta: .glb y .gltf de un solo archivo, texturas PNG/JPG/WebP dentro del archivo, colores por vértice, transparencias, doble cara,
   tiras y abanicos de triángulos, datos "sparse" y cuantizados. No soporta (avisa): compresión Draco/Meshopt, archivos aparte.
   Los modelos con esqueleto se muestran quietos (en su pose de origen). */
self.HM_GLB = (() => {
  const DBN = 'hm-glb', ST = 'm', MAXB = 40 * 1024 * 1024;
  /* ----- guardar en el aparato ----- */
  let dbp = null;
  const idb = () => dbp || (dbp = new Promise((res, rej) => {
    try { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST, { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }
    catch (e) { rej(e); }
  }).catch(e => { dbp = null; throw e; }));
  const tx = (mode, fn) => idb().then(db => new Promise((res, rej) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q ? q.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort')); }));
  const save = rec => tx('readwrite', s => s.put(rec));
  const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const rec = id => { const E = self.HM_EMB && HM_EMB.glb && HM_EMB.glb[id]; if (E) return Promise.resolve({ id, buf: typeof E === 'string' ? (HM_EMB.glb[id] = unb64(E)) : E }); return tx('readonly', s => s.get(id)); };   // HC14: un juego compartido trae sus modelos adentro
  const ids = () => tx('readonly', s => s.getAllKeys());
  const del = id => { drop(id); return tx('readwrite', s => s.delete(id)); };

  /* ----- leer el archivo ----- */
  const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const NMAX = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
  const copyT = (T, buf, off, n) => { const o = new T(n); new Uint8Array(o.buffer).set(new Uint8Array(buf, off, n * T.BYTES_PER_ELEMENT)); return o; };
  function b64(uri) { const s = atob(uri.slice(uri.indexOf(',') + 1)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  function split(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    if (buf.byteLength >= 12 && dv.getUint32(0, true) === 0x46546C67) {               // 'glTF' binario
      if (dv.getUint32(4, true) !== 2) throw new Error('Solo se aceptan modelos glTF 2.0');
      let off = 12, json = null, bin = null;
      while (off + 8 <= buf.byteLength) {
        const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true), st = off + 8;
        if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(u8.subarray(st, st + len)));
        else if (type === 0x004E4942) bin = buf.slice(st, st + len);
        off = st + len + ((4 - len % 4) % 4);
      }
      if (!json) throw new Error('El archivo GLB no trae datos');
      return { json, bin };
    }
    let txt = ''; try { txt = new TextDecoder().decode(u8); } catch (e) {}
    if (!/^\s*\{/.test(txt)) throw new Error('No es un archivo GLB ni glTF');
    return { json: JSON.parse(txt), bin: null };
  }
  function acc(G, i) {
    const a = G.j.accessors[i]; if (!a) throw new Error('Datos incompletos en el modelo');
    const T = CT[a.componentType], n = NC[a.type] || 1, cnt = a.count | 0, es = T.BYTES_PER_ELEMENT; let out;
    if (a.bufferView === undefined) out = new T(cnt * n);
    else {
      const bv = G.j.bufferViews[a.bufferView], buf = G.bufs[bv.buffer], base = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || 0;
      if (!buf) throw new Error('Al modelo le faltan datos');
      if (!stride || stride === es * n) out = copyT(T, buf, base, cnt * n);
      else {
        out = new T(cnt * n); const dv = new DataView(buf), get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
        for (let k = 0; k < cnt; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](base + k * stride + c * es, true);
      }
    }
    if (a.sparse && a.sparse.count) {
      const S = a.sparse, IT = CT[S.indices.componentType], ib = G.j.bufferViews[S.indices.bufferView], vb = G.j.bufferViews[S.values.bufferView];
      const idx = copyT(IT, G.bufs[ib.buffer], (ib.byteOffset || 0) + (S.indices.byteOffset || 0), S.count), val = copyT(T, G.bufs[vb.buffer], (vb.byteOffset || 0) + (S.values.byteOffset || 0), S.count * n);
      for (let k = 0; k < S.count; k++) for (let c = 0; c < n; c++) out[idx[k] * n + c] = val[k * n + c];
    }
    return { arr: out, n, norm: !!a.normalized, ct: a.componentType };
  }
  function f32(A) {                                                    // todo a números con decimales (más simple de juntar)
    if (A.arr instanceof Float32Array) return A.arr;
    const o = new Float32Array(A.arr.length), k = A.norm && NMAX[A.ct] ? 1 / NMAX[A.ct] : 1;
    for (let i = 0; i < o.length; i++) o[i] = A.norm ? Math.max(-1, A.arr[i] * k) : A.arr[i];
    return o;
  }
  const lin2s = v => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  function geo(G, p) {
    const ex = p.extensions || {};
    if (ex.KHR_draco_mesh_compression) throw new Error('El modelo viene comprimido con Draco. Expórtalo de nuevo sin compresión');
    const mode = p.mode === undefined ? 4 : p.mode; if (mode !== 4 && mode !== 5 && mode !== 6) { G.warn.add('Se omitieron líneas y puntos'); return null; }
    const A = p.attributes || {}; if (A.POSITION === undefined) return null;
    const g = new THREE.BufferGeometry(), pos = f32(acc(G, A.POSITION)), nv = pos.length / 3;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (A.NORMAL !== undefined) g.setAttribute('normal', new THREE.BufferAttribute(f32(acc(G, A.NORMAL)), 3));
    if (A.TEXCOORD_0 !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(f32(acc(G, A.TEXCOORD_0)), 2));
    if (A.COLOR_0 !== undefined) {
      const C = acc(G, A.COLOR_0), src = f32(Object.assign({}, C, { norm: C.ct !== 5126 ? true : C.norm })), c3 = new Float32Array(nv * 3), lin = G.srgb;
      for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { const v = src[i * C.n + k]; c3[i * 3 + k] = lin ? v : lin2s(v); }
      g.setAttribute('color', new THREE.BufferAttribute(c3, 3));
    }
    for (const k in A) if (k[0] === '_') { try { const C = acc(G, A[k]); g.setAttribute(k.toLowerCase(), new THREE.BufferAttribute(f32(Object.assign({}, C, { norm: C.ct !== 5126 ? true : C.norm })), C.n)); } catch (e) {} }   // Niño 3D: datos propios (_AO oclusión, _GLOW venas, _FACE cara)
    let ix = null;
    if (p.indices !== undefined) { const I = acc(G, p.indices).arr; ix = I instanceof Uint32Array ? I : (nv > 65535 ? Uint32Array.from(I) : Uint16Array.from(I)); }
    if (mode !== 4) {                                                // tiras y abanicos → triángulos
      const src = ix || Array.from({ length: nv }, (_, i) => i), out = [];
      for (let i = 2; i < src.length; i++) { if (mode === 5) { if (i % 2) out.push(src[i - 1], src[i - 2], src[i]); else out.push(src[i - 2], src[i - 1], src[i]); } else out.push(src[0], src[i - 1], src[i]); }
      ix = nv > 65535 ? Uint32Array.from(out) : Uint16Array.from(out);
    }
    if (ix) g.setIndex(new THREE.BufferAttribute(ix, 1));
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  }
  const WRAP = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };
  function tex(G, ref, color) {
    if (!ref || ref.index === undefined) return null;
    const key = ref.index + '|' + color; if (G.tc[key]) return G.tc[key];
    const T = G.j.textures && G.j.textures[ref.index]; if (!T) return null;
    const e = T.extensions || {}, src = T.source !== undefined ? T.source : e.EXT_texture_webp ? e.EXT_texture_webp.source : e.KHR_texture_basisu ? null : undefined;
    const I = src !== undefined && src !== null && G.j.images ? G.j.images[src] : null; if (!I) { G.warn.add('Una textura no se pudo leer'); return null; }
    let blob = null;
    if (I.bufferView !== undefined) { const bv = G.j.bufferViews[I.bufferView]; blob = new Blob([new Uint8Array(G.bufs[bv.buffer], bv.byteOffset || 0, bv.byteLength)], { type: I.mimeType || 'image/png' }); }
    else if (I.uri && /^data:/.test(I.uri)) blob = new Blob([b64(I.uri)], { type: (/^data:([^;,]+)/.exec(I.uri) || [])[1] || 'image/png' });
    else { G.warn.add('Hay texturas en archivos aparte (usa .glb)'); return null; }
    const t = new THREE.Texture(); t.flipY = false; if (color && G.srgb) t.encoding = THREE.sRGBEncoding;
    const S = T.sampler !== undefined && G.j.samplers ? G.j.samplers[T.sampler] || {} : {};
    t.wrapS = WRAP[S.wrapS] || THREE.RepeatWrapping; t.wrapT = WRAP[S.wrapT] || THREE.RepeatWrapping;
    if (S.magFilter === 9728) t.magFilter = THREE.NearestFilter;
    G.waits.push(new Promise(res => {
      const url = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { t.image = im; t.needsUpdate = true; URL.revokeObjectURL(url); res(); };
      im.onerror = () => { URL.revokeObjectURL(url); G.warn.add('Una textura no se pudo abrir'); res(); };
      im.src = url;
    }));
    G.nTex++; return (G.tc[key] = t);
  }
  function mat(G, i, vc) {
    const key = i + '|' + (vc ? 1 : 0); if (G.mc[key]) return G.mc[key];
    const m = (i !== undefined && G.j.materials && G.j.materials[i]) || {}, P = m.pbrMetallicRoughness || {}, ex = m.extensions || {}, f = P.baseColorFactor || [1, 1, 1, 1];
    const M = ex.KHR_materials_unlit ? new THREE.MeshBasicMaterial() : new THREE.MeshStandardMaterial({
      metalness: Math.min(0.35, P.metallicFactor === undefined ? 1 : P.metallicFactor),         // sin reflejos del cielo, el metal se vería negro
      roughness: Math.max(0.45, P.roughnessFactor === undefined ? 1 : P.roughnessFactor) });
    M.color.setRGB(f[0], f[1], f[2]); if (!G.srgb) M.color.convertLinearToSRGB();
    M.map = tex(G, P.baseColorTexture, true);
    if (M.emissive) { const e = m.emissiveFactor || [0, 0, 0]; M.emissive.setRGB(e[0], e[1], e[2]); if (!G.srgb) M.emissive.convertLinearToSRGB(); M.emissiveMap = tex(G, m.emissiveTexture, true); if (M.emissiveMap && !(e[0] + e[1] + e[2])) M.emissive.setRGB(1, 1, 1); }
    if (m.alphaMode === 'BLEND') { M.transparent = true; M.opacity = f[3]; M.depthWrite = f[3] > 0.95; }
    else if (m.alphaMode === 'MASK') M.alphaTest = m.alphaCutoff === undefined ? 0.5 : m.alphaCutoff;
    if (m.doubleSided) M.side = THREE.DoubleSide;
    M.vertexColors = !!vc; M.name = m.name || '';
    G.nMat++; return (G.mc[key] = M);
  }
  function node(G, ni, depth) {
    const N = G.j.nodes[ni], o = new THREE.Group(); if (!N || depth > 64) return o;
    if (N.matrix) new THREE.Matrix4().fromArray(N.matrix).decompose(o.position, o.quaternion, o.scale);
    else { if (N.translation) o.position.fromArray(N.translation); if (N.rotation) o.quaternion.fromArray(N.rotation); if (N.scale) o.scale.fromArray(N.scale); }
    if (N.skin !== undefined) G.rig = true;
    if (N.mesh !== undefined) {
      const ME = G.j.meshes[N.mesh];
      for (const [pi, p] of (ME.primitives || []).entries()) {
        const k = N.mesh + ':' + pi; let g = G.gc[k]; if (g === undefined) g = G.gc[k] = geo(G, p); if (!g) continue;
        const m = new THREE.Mesh(g, mat(G, p.material, !!g.attributes.color)); o.add(m); G.nMesh++;
      }
    }
    for (const c of N.children || []) o.add(node(G, c, depth + 1));
    return o;
  }
  /* junta todas las piezas que usan el mismo material en una sola (con su posición ya aplicada) */
  function merge(root) {
    root.updateMatrixWorld(true);
    const groups = new Map(), nm = new THREE.Matrix3();
    root.traverse(o => { if (o.isMesh) { if (!groups.has(o.material)) groups.set(o.material, []); groups.get(o.material).push(o); } });
    const out = new THREE.Group();
    for (const [M, list] of groups) {
      let nv = 0, ni = 0; const hasUV = list.some(o => o.geometry.attributes.uv), hasC = list.some(o => o.geometry.attributes.color);
      for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), UV = hasUV ? new Float32Array(nv * 2) : null, C = hasC ? new Float32Array(nv * 3).fill(1) : null, IX = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let vo = 0, io = 0; const v = new THREE.Vector3();
      for (const o of list) {
        const g = o.geometry, pa = g.attributes.position, na = g.attributes.normal, n = pa.count, mw = o.matrixWorld, flip = mw.determinant() < 0; nm.getNormalMatrix(mw);
        for (let i = 0; i < n; i++) {
          v.fromBufferAttribute(pa, i).applyMatrix4(mw); P[(vo + i) * 3] = v.x; P[(vo + i) * 3 + 1] = v.y; P[(vo + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); Nn[(vo + i) * 3] = v.x; Nn[(vo + i) * 3 + 1] = v.y; Nn[(vo + i) * 3 + 2] = v.z;
        }
        if (UV && g.attributes.uv) UV.set(g.attributes.uv.array.subarray(0, n * 2), vo * 2);
        if (C && g.attributes.color) C.set(g.attributes.color.array.subarray(0, n * 3), vo * 3);
        const src = g.index ? g.index.array : null, cnt = src ? src.length : n;
        for (let k = 0; k < cnt; k += 3) {
          const a = src ? src[k] : k, b = src ? src[k + 1] : k + 1, c = src ? src[k + 2] : k + 2;
          IX[io++] = vo + a; IX[io++] = vo + (flip ? c : b); IX[io++] = vo + (flip ? b : c);
        }
        vo += n;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
      if (UV) g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      g.setIndex(new THREE.BufferAttribute(IX.subarray(0, io), 1));
      if (C && !M.vertexColors) { M.vertexColors = true; M.needsUpdate = true; }
      const m = new THREE.Mesh(g, M); m.castShadow = true; m.receiveShadow = true; m.userData.glb = 1; out.add(m);
    }
    return out;
  }
  /* lee un archivo (ArrayBuffer) → { g: grupo listo (base en el suelo), meta } */
  async function parse(buf, o) {
    if (!buf || !buf.byteLength) throw new Error('El archivo está vacío');
    if (buf.byteLength > MAXB) throw new Error('El archivo es muy grande (máximo 40 MB)');
    const { json, bin } = split(buf);
    const req = (json.extensionsRequired || []).filter(e => !['KHR_materials_unlit', 'KHR_mesh_quantization', 'EXT_texture_webp', 'KHR_texture_transform', 'KHR_materials_emissive_strength'].includes(e));
    if (req.includes('KHR_draco_mesh_compression')) throw new Error('El modelo viene comprimido con Draco. Expórtalo de nuevo sin compresión');
    if (req.includes('EXT_meshopt_compression')) throw new Error('El modelo viene comprimido (Meshopt). Expórtalo de nuevo sin compresión');
    if (req.length) throw new Error('El modelo usa funciones que todavía no se leen: ' + req.join(', '));
    const bufs = (json.buffers || []).map((b, i) => !b.uri ? (i === 0 ? bin : null) : /^data:/.test(b.uri) ? b64(b.uri) : null);
    if ((json.buffers || []).some((b, i) => !bufs[i])) throw new Error('El .gltf usa archivos aparte. Súbelo como .glb (un solo archivo)');
    const G = { j: json, bufs, srgb: !(o && o.srgb === false), warn: new Set(), tc: {}, mc: {}, gc: {}, waits: [], nTex: 0, nMat: 0, nMesh: 0 };
    const sc = json.scenes ? json.scenes[json.scene || 0] || json.scenes[0] : null, roots = sc ? sc.nodes || [] : (json.nodes || []).map((_, i) => i).filter(i => !(json.nodes || []).some(N => (N.children || []).includes(i)));
    const raw = new THREE.Group(); for (const r of roots) raw.add(node(G, r, 0));
    await Promise.all(G.waits);
    const g = merge(raw);
    raw.traverse(x => { if (x.isMesh) x.geometry.dispose(); });
    const bb = new THREE.Box3().setFromObject(g); if (bb.isEmpty()) throw new Error('El modelo no tiene piezas que se puedan ver');
    const c = bb.getCenter(new THREE.Vector3()); for (const m of g.children) m.geometry.translate(-c.x, -bb.min.y, -c.z);
    const sz = bb.getSize(new THREE.Vector3()); let tris = 0, verts = 0; for (const m of g.children) { tris += m.geometry.index.count / 3; verts += m.geometry.attributes.position.count; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
    const r3 = v => Math.round(v * 1000) / 1000;
    return { g, meta: { w: r3(sz.x), h: r3(sz.y), d: r3(sz.z), tris, verts, mats: g.children.length, texs: G.nTex, piezas: G.nMesh, warn: [...G.warn], kb: Math.round(buf.byteLength / 1024), rig: !!G.rig, anims: (json.animations || []).length, clips: (json.animations || []).map((a, i) => String(a.name || 'Animación ' + (i + 1)).slice(0, 40)) } };
  }
  /* ----- HC13 · P6: modelos CON esqueleto (huesos, piel y sus animaciones) ----- */
  async function rigParse(buf, o) {
    const { json, bin } = split(buf);
    const bufs = (json.buffers || []).map((b, i) => !b.uri ? (i === 0 ? bin : null) : /^data:/.test(b.uri) ? b64(b.uri) : null);
    const G = { j: json, bufs, srgb: !(o && o.srgb === false), warn: new Set(), tc: {}, mc: {}, gc: {}, waits: [], nTex: 0, nMat: 0, nMesh: 0 };
    const J = json.nodes || [], isJoint = new Set(); for (const S of json.skins || []) for (const j of S.joints || []) isJoint.add(j);
    const names = new Map(), used = new Set(), OBJ = [];
    J.forEach((N, i) => { let n = String(N.name || (isJoint.has(i) ? 'hueso' : 'nodo') + i).replace(/[\[\]\.:\/]/g, '_'); while (used.has(n)) n += '_'; used.add(n); names.set(i, n); });
    const mk = i => { const N = J[i]; const o = isJoint.has(i) ? new THREE.Bone() : new THREE.Group(); o.name = names.get(i); o.userData.gi = i; if (N.extras) o.userData.extras = N.extras;
      if (N.matrix) new THREE.Matrix4().fromArray(N.matrix).decompose(o.position, o.quaternion, o.scale);
      else { if (N.translation) o.position.fromArray(N.translation); if (N.rotation) o.quaternion.fromArray(N.rotation); if (N.scale) o.scale.fromArray(N.scale); }
      OBJ[i] = o; for (const c of N.children || []) o.add(mk(c)); return o; };
    const sc = json.scenes ? json.scenes[json.scene || 0] || json.scenes[0] : null, roots = sc ? sc.nodes || [] : J.map((_, i) => i).filter(i => !J.some(N => (N.children || []).includes(i)));
    const root = new THREE.Group(); for (const r of roots) root.add(mk(r));
    root.updateMatrixWorld(true); const skinned = [];
    J.forEach((N, i) => {
      if (N.mesh === undefined) return; const ME = json.meshes[N.mesh], S = N.skin !== undefined ? json.skins[N.skin] : null;
      for (const p of ME.primitives || []) {
        const g = geo(G, p); if (!g) continue; const A = p.attributes || {}; let m;
        if (p.targets && p.targets.length) {                                    // formas extra (expresiones de la cara): se mezclan con morphTargetInfluences
          try { g.morphAttributes.position = p.targets.map(t => new THREE.BufferAttribute(t.POSITION !== undefined ? f32(acc(G, t.POSITION)) : new Float32Array(g.attributes.position.count * 3), 3)); g.morphTargetsRelative = true; } catch (e) { delete g.morphAttributes.position; }
        }
        if (S && A.JOINTS_0 !== undefined && A.WEIGHTS_0 !== undefined) {
          const ji = acc(G, A.JOINTS_0).arr, wa = acc(G, A.WEIGHTS_0), w = f32(Object.assign({}, wa, { norm: wa.ct !== 5126 ? true : wa.norm }));
          g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(ji), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
          const bones = S.joints.map(j => OBJ[j]), ibm = S.inverseBindMatrices !== undefined ? f32(acc(G, S.inverseBindMatrices)) : null;
          const inv = bones.map((b, k) => ibm ? new THREE.Matrix4().fromArray(ibm, k * 16) : new THREE.Matrix4().copy(b.matrixWorld).invert());
          m = new THREE.SkinnedMesh(g, mat(G, p.material, !!g.attributes.color)); m.frustumCulled = false; OBJ[i].add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones, inv), m.matrixWorld); skinned.push(m);
        } else { m = new THREE.Mesh(g, mat(G, p.material, !!g.attributes.color)); OBJ[i].add(m); }
        m.castShadow = true; m.receiveShadow = true; G.nMesh++;
        if (g.morphAttributes.position) { m.updateMorphTargets(); const tn = ME.extras && ME.extras.targetNames; if (tn) { m.morphTargetDictionary = {}; tn.forEach((n, k) => { m.morphTargetDictionary[n] = k; }); } }
      }
    });
    await Promise.all(G.waits);
    // animaciones del archivo
    const clips = (json.animations || []).map((A, ai) => {
      const tracks = [];
      for (const ch of A.channels || []) {
        const T = ch.target || {}, ob = OBJ[T.node], S = A.samplers[ch.sampler]; if (!ob || !S || T.path === 'weights') continue;
        const tin = f32(acc(G, S.input)), tout = f32(acc(G, S.output)), n = T.path === 'rotation' ? 4 : 3; let vals = tout;
        if (S.interpolation === 'CUBICSPLINE') { vals = new Float32Array(tin.length * n); for (let k = 0; k < tin.length; k++) for (let c = 0; c < n; c++) vals[k * n + c] = tout[(k * 3 + 1) * n + c]; }
        const nm = ob.name + '.' + (T.path === 'translation' ? 'position' : T.path === 'rotation' ? 'quaternion' : 'scale');
        const Tr = T.path === 'rotation' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack; const tr = new Tr(nm, Array.from(tin), Array.from(vals)); if (S.interpolation === 'STEP') tr.setInterpolation(THREE.InterpolateDiscrete); tracks.push(tr);
      }
      return new THREE.AnimationClip(String(A.name || 'Animación ' + (ai + 1)), -1, tracks);
    });
    const bb = new THREE.Box3(); root.updateMatrixWorld(true); root.traverse(q => { if (q.isMesh) { q.geometry.computeBoundingBox(); bb.union(q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld)); } });
    const bones = []; root.traverse(q => { if (q.isBone) bones.push(q.name); });
    return { root, clips, skinned, bones, h: Math.max(0.01, bb.max.y - bb.min.y), minY: bb.min.y };
  }
  const RIGB = new Map();
  function rig(id) { if (!RIGB.has(id)) RIGB.set(id, rec(id).then(R => { if (!R || !R.buf) throw new Error('falta'); return R.buf; }).catch(e => { RIGB.delete(id); throw e; })); return RIGB.get(id).then(b => rigParse(b, { srgb: API.srgb })); }
  const MIX = new Set();                                                 // los modelos con animación que se están moviendo
  function tick(dt) { for (const M of MIX) { if (M.dead && M.dead()) { MIX.delete(M); continue; } M.m.update(dt); } }
  function toonize(root, style) { if (style !== 'dibujo') return; const map = new Map(); root.traverse(o => { if (!o.isMesh) return; const s = o.material; if (!map.has(s)) { const m = (API.toon || toonDef)({ color: s.color.getHex(), map: s.map || null, emissive: s.emissive ? s.emissive.getHex() : 0, emissiveMap: s.emissiveMap || null, transparent: s.transparent, opacity: s.opacity, side: s.side }); if (s.map && !m.map) { m.map = s.map; m.needsUpdate = true; } m.vertexColors = s.vertexColors; m.alphaTest = s.alphaTest; map.set(s, m); } o.material = map.get(s); }); }
  /* ----- modelos cargados (una vez cada uno; las copias comparten forma y material) ----- */
  const CACHE = new Map(), STY = new Map();
  function load(id) {
    if (!CACHE.has(id)) CACHE.set(id, rec(id).then(R => { if (!R || !R.buf) throw new Error('falta'); return parse(R.buf, { srgb: API.srgb }); }).catch(e => { CACHE.delete(id); throw e; }));
    return CACHE.get(id);
  }
  function drop(id) {
    const P = CACHE.get(id); CACHE.delete(id);
    for (const k of [...STY.keys()]) if (k.startsWith(id + '|')) STY.delete(k);
    if (P) P.then(T => T.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); const m = o.material; if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); } })).catch(() => {});
  }
  // estilo «dibujo»: el mismo sombreado de caricatura del juego (el juego cambia API.toon por su material del mundo)
  const toonDef = o => { const m = new THREE.MeshToonMaterial({ color: o.color, map: o.map, emissive: o.emissive, emissiveMap: o.emissiveMap, transparent: o.transparent, opacity: o.opacity, side: o.side }); return m; };
  function styled(id, T, style) {
    if (style !== 'dibujo') return T.g;
    const k = id + '|' + style; if (STY.has(k)) return STY.get(k);
    const map = new Map(), g = T.g.clone();
    g.traverse(o => { if (!o.isMesh) return; const s = o.material; if (!map.has(s)) {
      const m = (API.toon || toonDef)({ color: s.color.getHex(), map: s.map || null, emissive: s.emissive ? s.emissive.getHex() : 0, emissiveMap: s.emissiveMap || null, transparent: s.transparent, opacity: s.opacity, side: s.side });
      if (s.map && !m.map) { m.map = s.map; m.needsUpdate = true; }
      m.vertexColors = s.vertexColors; m.alphaTest = s.alphaTest; if (s.transparent) m.depthWrite = s.depthWrite; map.set(s, m); }
      o.material = map.get(s); });
    STY.set(k, g); return g;
  }
  /* pone el modelo dentro de "parent": h = alto en metros, o fit = [ancho, alto, fondo] para estirarlo a una caja */
  function fill(parent, id, o) {
    o = o || {};
    return load(id).then(T => {
      if (o.dead && o.dead()) return null;
      if (T.meta.rig && T.meta.anims && o.anim !== false) return rig(id).then(Rg => {   // HC13: con esqueleto y animación → se mueve
        if (o.dead && o.dead()) return null; const g = new THREE.Group(), M = T.meta; toonize(Rg.root, o.style || 'dibujo');
        const k = o.fit ? null : (o.h || M.h) / Math.max(1e-3, Rg.h); if (o.fit) Rg.root.scale.set(o.fit[0] / Math.max(1e-3, M.w), o.fit[1] / Math.max(1e-3, M.h), o.fit[2] / Math.max(1e-3, M.d)); else Rg.root.scale.setScalar(k);
        Rg.root.position.y = -Rg.minY * Rg.root.scale.y; g.add(Rg.root); Rg.root.traverse(m => { if (m.isMesh) { m.castShadow = o.shadow !== false; m.receiveShadow = true; } });
        const mx = new THREE.AnimationMixer(Rg.root), ci = Math.max(0, Rg.clips.findIndex(c => o.clip && c.name === o.clip)); if (Rg.clips[ci]) mx.clipAction(Rg.clips[ci]).play();
        MIX.add({ m: mx, dead: () => !g.parent || (o.dead && o.dead()) }); g.userData.rig = Rg; parent.add(g); if (o.ok) o.ok(g, M); return g;
      });
      const g = styled(id, T, o.style || 'dibujo').clone(), M = T.meta;
      if (o.fit) g.scale.set(o.fit[0] / Math.max(1e-3, M.w), o.fit[1] / Math.max(1e-3, M.h), o.fit[2] / Math.max(1e-3, M.d));
      else g.scale.setScalar((o.h || M.h) / Math.max(1e-3, M.h));
      g.traverse(m => { if (m.isMesh) { m.castShadow = o.shadow !== false; m.receiveShadow = true; } });
      parent.add(g); if (o.ok) o.ok(g, M); return g;
    }).catch(e => { if (o.fail) o.fail(e); return null; });
  }
  const newId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const prime = (id, T) => CACHE.set(id, Promise.resolve(T));          // recién leído: no hay que volver a leerlo
  const API = { parse, load, fill, drop, save, rec, ids, del, newId, styled, prime, rig, rigParse, tick, MIX, toonize, srgb: true, toon: null, MAXB };
  return API;
})();
