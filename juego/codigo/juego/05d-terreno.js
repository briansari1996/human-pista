/* ---------- HumanCreator HC3 · terreno (colinas) y agua (lagos y ríos) ----------
   El Creator guarda una grilla de alturas y otra de agua (cada 2 m, de -90 a 90). Aquí:
   1) todo lo que ya está puesto (árboles, rocas, objetos, zonas, senderos, pasto…) se apoya a la altura nueva;
   2) las colinas se vuelven escalones de 25 cm por dentro (se suben caminando) y el suelo se deforma liso por fuera;
   3) el agua se dibuja sobre el suelo plano (llega a las piernas); 33d hace que se camine más lento y salpique.
   Sin terreno guardado no cambia nada. Se arma antes de que las mascotas calculen sus caminos. */
const HM_TERRENO = (() => { try {
  const OUT = { on: false, TER: () => 0, agua: () => false, n: 0 };
  let T = null;
  try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo && p.mundo.terreno) T = p.mundo.terreno; } catch (e) {}
  if (!T || T.n !== 91) return OUT;
  const N = 91, X0 = -90, S = 2, dec = s => { try { const b = atob(s || ''); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.length === N * N ? u : null; } catch (e) { return null; } };
  const Hu = dec(T.h), Au = dec(T.a); if (!Hu && !Au) return OUT;
  const HG = new Float32Array(N * N), AG = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { HG[i] = Hu ? Hu[i] / 10 : 0; AG[i] = Au ? Au[i] : 0; }
  for (let i = 0; i < N * N; i++) if (AG[i]) HG[i] = 0;                    // el agua queda sobre suelo plano
  const at = (G, i, j) => G[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];
  function TER(x, z) {                                                     // altura lisa (para dibujar)
    const fx = (x - X0) / S, fz = (z - X0) / S, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; if (i < -1 || j < -1 || i > N || j > N) return 0;
    return (at(HG, i, j) * (1 - u) + at(HG, i + 1, j) * u) * (1 - v) + (at(HG, i, j + 1) * (1 - u) + at(HG, i + 1, j + 1) * u) * v;
  }
  function aguaK(x, z) { const fx = (x - X0) / S, fz = (z - X0) / S, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; if (i < -1 || j < -1 || i > N || j > N) return 0; return (at(AG, i, j) * (1 - u) + at(AG, i + 1, j) * u) * (1 - v) + (at(AG, i, j + 1) * (1 - u) + at(AG, i + 1, j + 1) * u) * v; }
  const agua = (x, z) => aguaK(x, z) > 0.5;
  let any = false; for (let i = 0; i < N * N; i++) if (HG[i] > 0.04) { any = true; break; }
  const Q = 0.25, W = WORLD;
  /* 1 · apoyar lo que ya existe sobre las colinas */
  let ground = null; for (const o of scene.children) if (o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.width === 230) { ground = o; break; }
  const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3();
  if (any) {
    for (const o of scene.children) {
      if (o === ground || o.isLight || o.isCamera || o === sky || (o.userData && o.userData.noLift)) continue;
      if (o.userData && o.userData.drape) {                              // suelos de zonas y senderos: se doblan sobre el terreno
        o.updateMatrixWorld(true); const g = o.geometry, p = g.attributes.position, inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
        for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); v3.y += TER(v3.x, v3.z); v3.applyMatrix4(inv); p.setXYZ(i, v3.x, v3.y, v3.z); }
        p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); continue;
      }
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.decompose(v3, q4, s3); v3.y += TER(v3.x, v3.z); m4.compose(v3, q4, s3); o.setMatrixAt(i, m4); } o.instanceMatrix.needsUpdate = true; if (o.computeBoundingSphere) o.computeBoundingSphere(); continue; }
      const g = o.geometry; if (g) { if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere && g.boundingSphere.radius * Math.max(o.scale.x, o.scale.z) > 9) continue; }   // lo muy grande no se mueve
      o.position.y += TER(o.position.x, o.position.z);
    }
    for (const b of boxes) { if (!b.id || b.ter || b.max.x - b.min.x > 18 || b.max.z - b.min.z > 18) continue; const d = TER((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2); if (d) { b.min.y += d; b.max.y += d; } }
    try { const V = HM_VIVO; for (const L of [V.doors, V.levers, V.movers, V.checks, V.portals, V.lights]) for (const o of L) { const d = TER(o.x, o.z); o.y0 += d; if (o.top !== undefined) o.top += d; if (o.base !== undefined) o.base += d; } } catch (e) {}
    try { for (const L of HM_PROPS.lights) if (L.base !== undefined) L.base += TER(L.x, L.z); } catch (e) {}
  }
  /* 2 · colinas por dentro: escalones de 25 cm (rectángulos grandes, pocas cajas) */
  if (any) {
    const LV = new Uint8Array(N * N); let mx = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const l = Math.round(TER(X0 + i * S, X0 + j * S) / Q); LV[j * N + i] = l; if (l > mx) mx = l; }
    const used = new Uint8Array(N * N); let nb = 0;
    for (let k = 1; k <= mx && nb < 1400; k++) {
      used.fill(0);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        if (used[j * N + i] || LV[j * N + i] < k) continue;
        let w = 1; while (i + w < N && !used[j * N + i + w] && LV[j * N + i + w] >= k) w++;
        let h = 1; grow: while (j + h < N) { for (let t = 0; t < w; t++) if (used[(j + h) * N + i + t] || LV[(j + h) * N + i + t] < k) break grow; h++; }
        for (let a = 0; a < h; a++) for (let t = 0; t < w; t++) used[(j + a) * N + i + t] = 1;
        const x0 = X0 + i * S - S / 2, z0 = X0 + j * S - S / 2;
        boxes.push({ min: new V3(x0, (k - 1) * Q, z0), max: new V3(x0 + w * S, k * Q, z0 + h * S), id: boxes.length, ter: true }); nb++;
      }
    }
    OUT.n = nb;
  }
  /* 3 · el suelo: se deforma liso, con tierra en las laderas y fondo oscuro bajo el agua */
  if (ground) {
    const g = ground.geometry, p = g.attributes.position, c = g.attributes.color, col = new THREE.Color(), earth = new THREE.Color(0x7d6a4c), moss = new THREE.Color(0x5a7a3e), wet = new THREE.Color(0x26384a);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = TER(x, z), a = aguaK(x, z); if (h < 0.01 && a < 0.01) continue;
      p.setY(i, p.getY(i) + h);
      if (c) { col.fromBufferAttribute(c, i); if (h > 0.01) { const s = Math.min(1, Math.abs(TER(x + 1, z) - TER(x - 1, z)) + Math.abs(TER(x, z + 1) - TER(x, z - 1))); col.lerp(moss, Math.min(0.35, h * 0.06)).lerp(earth, s * 0.6); } if (a > 0.01) col.lerp(wet, Math.min(1, a * 1.3)); c.setXYZ(i, col.r, col.g, col.b); }
    }
    p.needsUpdate = true; if (c) c.needsUpdate = true; g.computeVertexNormals();
  }
  /* 4 · el agua: superficie con brillo que se mueve */
  let water = null;
  { const pos = [], R = 1, M = 181;                                        // grilla de 1 m: bordes más suaves
    for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) {
      const x = -90 + i * R, z = -90 + j * R; if (aguaK(x + 0.5, z + 0.5) < 0.42) continue;
      const y = 0.26; pos.push(x, y, z, x, y, z + R, x + R, y, z, x + R, y, z, x, y, z + R, x + R, y, z + R);
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const uv = new Float32Array(pos.length / 3 * 2); for (let k = 0, m = 0; k < pos.length; k += 3, m += 2) { uv[m] = pos[k] / 6; uv[m + 1] = pos[k + 2] / 6; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#7fb0d0'; x.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 90; k++) { x.strokeStyle = 'rgba(235,250,255,' + (0.15 + Math.random() * 0.35).toFixed(2) + ')'; x.lineWidth = 1 + Math.random() * 1.5; x.beginPath(); const a = Math.random() * 128, b = Math.random() * 128, l = 6 + Math.random() * 18; x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b - 3, a + l, b); x.stroke(); }
      const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      const mat = W.worldMat(0x5f93b8, { map: tex, transparent: true, opacity: 0.78, emissive: 0x0b2030 }); mat.depthWrite = false;
      water = new THREE.Mesh(g, mat); water.renderOrder = 3; water.receiveShadow = true; water.userData.noLift = 1; scene.add(water); OUT.tex = tex;
    }
  }
  Object.assign(OUT, { on: any || !!water, TER, agua, aguaK, water });
  self.HM_TER = OUT;
  return OUT;
} catch (e) { console.error('HumanCreator terreno', e); return { on: false, TER: () => 0, agua: () => false, n: 0 }; } })();
