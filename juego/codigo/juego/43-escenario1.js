try {   // Escenario 1 · el comienzo del mapa nuevo (28 nov 2026)
/* Un llano vacío de 80 × 80 m con un árbol grande al medio. Es la base de la primera parte del juego: desde aquí se va llenando.
   · Viento (self.HM_VIENTO): dirección que cambia despacio y ráfagas. Lo usan el pasto, el árbol, las hojas y el sonido; después lo usarán la física y los objetos.
   · El árbol: tronco para anclarte y trepar (tree), cuatro ramas para colgarte y columpiarte (bar + rama). Se mece con el viento; si lo tocas,
     te cuelgas, caes cerca o le tiras el gancho, se sacude y suelta hojas; la rama de la que cuelgas se dobla un poco.
   · Pasto que se mueve con el viento (en la tarjeta de video, no gasta), hojas que caen y se quedan un rato en el suelo, sonido de viento.
   · 🗺 → «🌳 Escenario 1». self.HM_ESC para pruebas. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const LY = 20, LZ = 260, EX = 300, EZ = LZ + 60, HALF = 28;   // 17 dic 2026 · mapa chico: 56 × 56 m (antes 80 × 80, y antes 160 × 160): el árbol, el claro y el arroyo
  const say = t => { try { flash(t, '#b8e39a'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const S = { built: false, here: false, shake: 0, hang: null };

  /* ---------- viento ---------- */
  const W = self.HM_VIENTO = { dir: V(1, 0, 0.35).normalize(), k: 0.4, base: 0.35, gust: 0, t: 0, ang: 0.34 };
  function windTick(dt) {
    W.t += dt;
    const n = Math.sin(W.t * 0.31) * 0.5 + Math.sin(W.t * 0.73 + 1.3) * 0.3 + Math.sin(W.t * 1.9 + 0.4) * 0.2;   // ráfagas: varias ondas lentas juntas
    W.gust = Math.max(0, n); W.k = Math.min(1, W.base + W.gust * 0.55);
    W.ang = 0.34 + Math.sin(W.t * 0.05) * 0.35; W.dir.set(Math.cos(W.ang), 0, Math.sin(W.ang));
  }

  /* ---------- colisiones (invisibles: lo que se ve es el árbol dibujado) ---------- */
  let nid = 0;
  function col(x, y, z, w, h, d, o) { const cx = EX + x, cz = EZ + z, by = LY + y; const b = { min: V(cx - w / 2, by, cz - d / 2), max: V(cx + w / 2, by + h, cz + d / 2), id: 95000 + (nid++), lab: 1, esc: 1, inv: true }; /* inv: la cámara las atraviesa (si no, las ramas la tiraban encima del personaje y lo cortaban) */ if (o) Object.assign(b, o); boxes.push(b); return b; }

  /* ---------- el árbol ---------- */
  const TREE = { g: null, crown: null, branches: [], trunkB: null };
  const barkM = new T.MeshLambertMaterial({ color: 0x6b4a33, flatShading: true }), barkM2 = new T.MeshLambertMaterial({ color: 0x5a3d2a, flatShading: true });
  const leafCols = [0x4e8a3e, 0x5d9c47, 0x447a37, 0x6aa84f];
  function blob(r, c) { const m = new T.Mesh(new T.IcosahedronGeometry(r, 1), new T.MeshLambertMaterial({ color: c, flatShading: true })); m.castShadow = true; return m; }
  function buildTree() {
    const g = new T.Group(); g.position.set(EX, LY, EZ); scene.add(g); TREE.g = g;
    const trunk = new T.Mesh(new T.CylinderGeometry(0.5, 0.78, 10, 9), barkM); trunk.position.y = 5; trunk.castShadow = trunk.receiveShadow = true; g.add(trunk);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, r = new T.Mesh(new T.ConeGeometry(0.32, 1.6, 5), barkM2); r.position.set(Math.cos(a) * 0.75, 0.35, Math.sin(a) * 0.75); r.rotation.z = -Math.cos(a) * 1.1; r.rotation.x = Math.sin(a) * 1.1; g.add(r); }   // raíces
    TREE.trunkB = col(0, 0, 0, 1.3, 10, 1.3, { tree: true, arbol: 1 });
    // ramas: [dirección x, dirección z, altura, largo]
    [[1, 0, 3.4, 2.8], [0, -1, 4.8, 2.6], [0, 1, 6.1, 2.4], [-1, 0, 7.3, 2.2]].forEach(([dx, dz, y, L]) => {
      const piv = new T.Group(); piv.position.set(dx * 0.45, y, dz * 0.45); g.add(piv);
      const br = new T.Mesh(new T.CylinderGeometry(0.11, 0.2, L, 7), barkM); br.rotation.z = dx ? -dx * Math.PI / 2 : 0; br.rotation.x = dz ? dz * Math.PI / 2 : 0; br.position.set(dx * L / 2, 0, dz * L / 2); br.castShadow = true; piv.add(br);
      const tip = new T.Group(); tip.position.set(dx * L, 0.25, dz * L); piv.add(tip);
      const a = blob(0.9, leafCols[0]), b2 = blob(0.65, leafCols[2]); a.position.set(0, 0.35, 0); b2.position.set(dx * 0.4 + dz * 0.5, 0.75, dz * 0.4 - dx * 0.5); tip.add(a, b2);
      const cb = col(dx * (0.45 + L / 2 + 0.15), y - 0.07, dz * (0.45 + L / 2 + 0.15), dx ? L - 0.3 : 0.14, 0.14, dz ? L - 0.3 : 0.14, { bar: true, rama: true, arbol: 1 });
      TREE.branches.push({ piv, dx, dz, y, L, b: cb, bend: 0 });
    });
    // copa
    const crown = new T.Group(); crown.position.y = 9.2; g.add(crown); TREE.crown = crown;
    [[0, 0.8, 0, 3.2], [2.2, 0, 0.6, 2.4], [-2.0, 0.2, -0.9, 2.5], [0.6, 2.4, 0.3, 2.2], [-0.8, -0.6, 2.1, 2.1], [0.9, -0.5, -2.2, 2.0], [-2.4, 1.2, 1.2, 1.7], [2.0, 1.6, -1.3, 1.6]]
      .forEach(([x, y, z, r], i) => { const m = blob(r, leafCols[i % 4]); m.position.set(x, y, z); crown.add(m); });
    // sombra suave bajo el árbol
    const sh = new T.Mesh(new T.CircleGeometry(6, 32), new T.MeshBasicMaterial({ color: 0x1f2a18, transparent: true, opacity: 0.22, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(EX, LY + 0.015, EZ); scene.add(sh);
  }

  /* ---------- pasto que se mueve con el viento ---------- */
  const GU = { uT: { value: 0 }, uW: { value: V(1, 0, 0) }, uK: { value: 0.4 }, uP: { value: V(0, -999, 0) }, uF: { value: [0, 1, 2, 3, 4, 5].map(() => new T.Vector4(0, 0, 1, 0)) } };   // uF: pasto aplastado (x, z, radio, fuerza) — lo maneja 48
  function buildGrass() {
    const N = 2200, geo = new T.ConeGeometry(0.045, 0.55, 3, 1, true); geo.translate(0, 0.275, 0);
    const m = new T.MeshLambertMaterial({ color: 0x86ad5c, side: T.DoubleSide });
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, GU);
      sh.vertexShader = 'uniform float uT; uniform vec3 uW; uniform float uK; uniform vec3 uP; uniform vec4 uF[6];\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float hh = clamp(position.y / 0.55, 0.0, 1.0); vec3 ip = vec3(0.0);
          #ifdef USE_INSTANCING
          ip = instanceMatrix[3].xyz;
          #endif
          float ph = uT * 2.3 + ip.x * 0.37 + ip.z * 0.29; float s = (0.25 + uK) * (0.55 + 0.45 * sin(ph)) + 0.12 * sin(uT * 7.0 + ip.x);
          transformed.x += uW.x * s * hh * hh * 0.32; transformed.z += uW.z * s * hh * hh * 0.32; transformed.y -= s * hh * hh * 0.05;
          vec2 dp = ip.xz - uP.xz; float dl = length(dp); float pu = (1.0 - smoothstep(0.15, 0.95, dl)) * step(abs(ip.y - uP.y), 1.2);   // el pasto se aparta donde pisas
          if (dl > 0.001) { transformed.xz += dp / dl * pu * hh * 0.38; transformed.y -= pu * hh * 0.22; }
          for (int i = 0; i < 6; i++) { vec2 df = ip.xz - uF[i].xy; float fl = uF[i].w * (1.0 - smoothstep(uF[i].z * 0.55, uF[i].z, length(df))); transformed.y *= 1.0 - 0.8 * fl; transformed.x += df.x * fl * hh * 0.25; transformed.z += df.y * fl * hh * 0.25; } }`); };
    const im = new T.InstancedMesh(geo, m, N), M4 = new T.Matrix4(), q = new T.Quaternion(), sc = V();
    let k = 0; for (let i = 0; i < N * 3 && k < N; i++) {
      const a = Math.random() * Math.PI * 2, r = 2.2 + Math.pow(Math.random(), 0.7) * 34, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(z + 10) < 1.5 && Math.abs(x) < 1.5) continue;   // la salida queda limpia
      const s = 0.6 + Math.random() * 0.9; sc.set(s, s * (0.7 + Math.random() * 0.8), s); M4.compose(V(EX + x, LY, EZ + z), q, sc); im.setMatrixAt(k++, M4);
    }
    im.count = k; im.frustumCulled = false; scene.add(im); S.grass = im;
  }

  /* ---------- hojas que caen ---------- */
  const LEAVES = []; const leafG = new T.PlaneGeometry(0.16, 0.11);
  function buildLeaves() { for (let i = 0; i < 48; i++) { const m = new T.Mesh(leafG, new T.MeshLambertMaterial({ color: leafCols[i % 4], side: T.DoubleSide, transparent: true })); m.visible = false; scene.add(m); LEAVES.push({ m, v: V(), life: 0, rest: 0, sp: Math.random() * 6 }); } }
  function dropLeaf(n) {
    for (const L of LEAVES) { if (n <= 0) break; if (L.life > 0 || L.rest > 0) continue; n--;
      const a = Math.random() * Math.PI * 2, r = Math.random() * 3.6; L.m.position.set(EX + Math.cos(a) * r, LY + 8 + Math.random() * 3, EZ + Math.sin(a) * r); L.v.set(0, -0.6, 0); L.life = 12; L.m.visible = true; L.m.material.opacity = 1; }
  }
  function leavesTick(dt) {
    for (const L of LEAVES) {
      if (L.rest > 0) { L.rest -= dt; L.m.material.opacity = Math.min(1, L.rest / 1.5); if (L.rest <= 0) L.m.visible = false; continue; }
      if (L.life <= 0) continue; L.life -= dt; L.sp += dt;
      const p = L.m.position; L.v.x += (W.dir.x * W.k * 2.2 - L.v.x) * dt * 1.2; L.v.z += (W.dir.z * W.k * 2.2 - L.v.z) * dt * 1.2; L.v.y = -0.7 + Math.sin(L.sp * 3.1) * 0.35;
      p.x += (L.v.x + Math.sin(L.sp * 2.3) * 0.6) * dt; p.z += (L.v.z + Math.cos(L.sp * 1.7) * 0.6) * dt; p.y += L.v.y * dt;
      L.m.rotation.set(Math.sin(L.sp * 2.7) * 1.2, L.sp * 1.3, Math.cos(L.sp * 2.1) * 1.2);
      if (p.y <= LY + 0.02 || L.life <= 0) { p.y = LY + 0.02; L.m.rotation.set(-Math.PI / 2, 0, L.sp); L.life = 0; L.rest = 5; }
    }
  }

  /* ---------- sonido del viento ---------- */
  const SND = { src: null, g: null, f: null };
  function sndOn() {
    try { if (SND.src || !SFX.on || !SFX.ctx || !SFX.noise) return; const c = SFX.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = SFX.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.7; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(SFX.out || c.destination); s.start(); Object.assign(SND, { src: s, g, f }); } catch (e) {}
  }
  function sndOff() { try { if (SND.src) { SND.src.stop(); SND.src.disconnect(); } } catch (e) {} SND.src = null; }
  function sndTick() { if (!SND.src) return; try { const c = SFX.ctx.currentTime; SND.g.gain.setTargetAtTime(0.015 + W.k * 0.05, c, 0.4); SND.f.frequency.setTargetAtTime(300 + W.k * 380, c, 0.5); } catch (e) {} }

  /* ---------- armar, entrar ---------- */
  function build() {
    if (S.built) return; S.built = true;
    const gb = addBox(EX, LY - 1, EZ, HALF * 2, 1, HALF * 2, 0x6f8f4e); gb.lab = 1; gb.esc = 1;   // el llano
    buildTree(); buildGrass(); buildLeaves();
  }
  const START = () => V(EX, LY + 0.05, EZ - 10);
  function start() { build(); S.here = true; return START(); }
  function place() {
    const p = START(); pl.pos.copy(p); pl.vel.set(0, 0, 0); pl.pj = null; pl.cl = null; pl.ground = true; pl.face = 0;
    try { setState('idle'); cam.cur.set(p.x, p.y + 1.5, p.z); cam.yaw = Math.PI; cam.pitch = 0.3; } catch (e) {}
    try { const D = self.HM_CEAPI && HM_CEAPI.wolfObj ? HM_CEAPI.wolfObj() : null; if (D && D.pos) { D.pos.set(p.x + 1.6, p.y, p.z + 0.8); if (D.vel) D.vel.set(0, 0, 0); } } catch (e) {}
  }
  function go() {
    S.here = true; if (!inLab()) try { HM_LAB.enter(); } catch (e) {}
    build(); place(); sndOn(); say('🌳 Escenario 1 · un llano y un árbol. Desde aquí empieza el mapa nuevo');
  }
  const inside = () => Math.abs(pl.pos.x - EX) < HALF + 5 && Math.abs(pl.pos.z - EZ) < HALF + 5;

  /* ---------- el árbol reacciona ---------- */
  function treeTick(dt, now) {
    const t = now, c = V(EX, 0, EZ), dx = pl.pos.x - c.x, dz = pl.pos.z - c.z, dh = Math.hypot(dx, dz), st = pl.state;
    // ¿lo estás tocando?
    if (dh < 1.25 && pl.pos.y < LY + 10 && Math.hypot(pl.vel.x, pl.vel.z) > 2.5) S.shake = Math.max(S.shake, 0.55);   // chocas o pasas rozando
    if ((st === 'anclado' || st === 'wallclimb' || st === 'vrun') && dh < 2) S.shake = Math.max(S.shake, 0.4);
    if (pl.ground && (S.wasAir || 0) > 0.5 && dh < 5) S.shake = Math.max(S.shake, 0.35);   // caes cerca: tiembla el suelo
    S.wasAir = pl.ground ? 0 : (S.wasAir || 0) + dt;
    try { const G = self.HM_GANCHO && HM_GANCHO.G; if (G && G.on && Math.hypot(G.a.x - c.x, G.a.z - c.z) < 5) S.shake = Math.max(S.shake, 0.25 + Math.min(0.4, G.v.length() * 0.03)); } catch (e) {}
    // ¿de qué rama cuelgas? (la más cercana a las manos)
    let hangB = null; if (st === 'colgado' || st === 'swing') { const hy = pl.pos.y + 1.9; let best = 1.6; for (const B of TREE.branches) { const bx = EX + B.dx * (0.45 + B.L / 2), bz = EZ + B.dz * (0.45 + B.L / 2), d = Math.hypot(pl.pos.x - bx, pl.pos.z - bz) + Math.abs(hy - (LY + B.y)) * 0.5; if (d < best + B.L * 0.4) { best = d; hangB = B; } } }
    for (const B of TREE.branches) {
      const want = B === hangB ? 0.09 : 0; B.bend += (want - B.bend) * Math.min(1, dt * 6);
      const sw = Math.sin(t * 1.7 + B.y) * 0.025 * W.k + Math.sin(t * 9 + B.y * 2) * 0.03 * S.shake;
      // doblar hacia abajo = girar alrededor del eje perpendicular a la rama
      B.piv.rotation.z = B.dx ? -B.dx * (B.bend + sw) : sw * 0.5; B.piv.rotation.x = B.dz ? B.dz * (B.bend + sw) : sw * 0.5;
    }
    if (hangB) S.shake = Math.max(S.shake, 0.22);
    // la copa: el viento la inclina y la mece; la sacudida la hace temblar
    const lean = 0.025 + W.k * 0.05, osc = Math.sin(t * 1.3) * 0.02 * (0.4 + W.k) + Math.sin(t * 0.47 + 1) * 0.012;
    const shx = Math.sin(t * 13) * 0.05 * S.shake, shz = Math.cos(t * 11) * 0.05 * S.shake;
    if (TREE.crown) { TREE.crown.rotation.z = -W.dir.x * (lean + osc) + shx; TREE.crown.rotation.x = W.dir.z * (lean + osc) + shz; }
    // hojas: más con viento fuerte y al sacudir
    S.leafAcc = (S.leafAcc || 0) + dt * (0.15 + W.gust * 0.8 + S.shake * 14);
    if (S.leafAcc > 1) { const n = Math.floor(S.leafAcc); S.leafAcc -= n; dropLeaf(n); }
    S.shake = Math.max(0, S.shake - dt * 0.9);
  }

  /* ---------- cada cuadro ---------- */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      windTick(dt); GU.uT.value = now; GU.uW.value.copy(W.dir); GU.uK.value = W.k; GU.uP.value.copy(pl.pos);
      if (!S.built || !inLab()) { sndOff(); return; }
      if (self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on) return;
      const here = inside(); if (pl.ground) S.here = here;
      if (here) { sndOn(); sndTick(); if (pl.pos.y < LY - 6) { place(); say('De vuelta al árbol'); } } else sndOff();
      treeTick(dt, now); leavesTick(dt);
    } catch (e) {}
  };

  try { const Z = self.HM_ZONAS_EXTRA; if (Z) Z.push(['🌳 Escenario 1', go]); } catch (e) {}
  self.HM_ESC = { S, W, TREE, go, start, place, inside, build, EX, EZ, LY, LEAVES, GU, leafCols, dropLeaf, HALF };
})();
} catch (e) { console.error('Escenario 1', e); }
