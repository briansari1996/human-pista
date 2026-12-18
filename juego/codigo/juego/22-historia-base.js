/* ---------- historia de la Parte 1: el cachorro sombra, la Grieta, el templo, las sombras, los ecos y el amanecer ---------- */
// prólogo: manejas al cachorro de lobo (todavía sombra) hasta la Grieta; se limpia y toca al niño sombra del templo.
// desde ahí juegas con el niño de siempre (todos sus movimientos, combate y el lobo con sus niveles), mitad luz y mitad sombra.
const STORY = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const rnd = Math.random, W = WORLD, ZONES = W.ZONES, SENS = () => (typeof P === 'object' && P.sens) || 1;
  const DONE_KEY = 'hm-grieta-pro';
  const S = { phase: 'intro', cine: null, seeds: 0, echoes: 0, faints: 0, time: 0, luz: 100, inv: 0, flash: 0, hurt: 0, shake: 0, faint: 0, faintTp: false, finalMed: 0, dawn: 0, zoneAnim: [], sayQ: [], sayT: 0, gapT: 1, reading: false, defCd: 0, medHint: false, lastAtk: null, patchT: 0, freedSaid: false, fade: 0 };
  ZONES[0].set(0, 0, 5, 1);
  const el = id => document.getElementById(id);
  const wolf = () => PETS.find(p => p.kind === 'dog');

  /* ----- audio propio: un dron que se abre con la luz ----- */
  const AU = { ctx: null };
  function audioInit() {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = AU.ctx = new C();
      AU.master = c.createGain(); AU.master.gain.value = 0.85; AU.master.connect(c.destination);
      AU.fx = c.createGain(); AU.fx.connect(AU.master); AU.amb = c.createGain(); AU.amb.connect(AU.master); AU.mus = c.createGain(); AU.mus.connect(AU.master); AU.osc = [];
      AU.lp = c.createBiquadFilter(); AU.lp.type = 'lowpass'; AU.lp.frequency.value = 260; AU.dg = c.createGain(); AU.dg.gain.value = 0.045;
      for (const [f, t] of [[55, 'sawtooth'], [82.6, 'sawtooth'], [110.3, 'triangle']]) { const o = c.createOscillator(); o.type = t; o.frequency.value = f; o.connect(AU.lp); o.start(); AU.osc.push({ o, f }); }
      AU.lp.connect(AU.dg); AU.dg.connect(AU.mus);
      const b = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); AU.noise = b;
      ambInit(); if (self.HM_SND) self.HM_SND();
    } catch (e) { AU.ctx = null; }
  }
  function bell(f, vol, delay) {
    const c = AU.ctx; if (!c || c.state !== 'running') return;
    try { const t0 = c.currentTime + 0.01 + (delay || 0); for (const [m, g] of [[1, 1], [2.01, 0.32], [3.02, 0.12]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(vol * g, t0 + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2); o.connect(a); a.connect(AU.fx || AU.master); o.start(t0); o.stop(t0 + 2.3); } } catch (e) {}
  }
  function whoosh(vol, f) {
    const c = AU.ctx; if (!c || c.state !== 'running' || !AU.noise) return;
    try { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime; s.buffer = AU.noise; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f || 900, t0); fl.frequency.exponentialRampToValueAtTime((f || 900) * 2.5, t0 + 0.35); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.45); s.connect(fl); fl.connect(g); g.connect(AU.fx || AU.master); s.start(t0); s.stop(t0 + 0.5); } catch (e) {}
  }
  function thump(vol) {
    const c = AU.ctx; if (!c || c.state !== 'running') return;
    try { const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(120, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + 0.3); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.35); o.connect(g); g.connect(AU.fx || AU.master); o.start(t0); o.stop(t0 + 0.4); } catch (e) {}
  }
  const chord = (base, v) => [1, 1.25, 1.5, 2].forEach((k, i) => bell(base * k, v, i * 0.12));

  /* ----- efectos: chispas, anillos e hilo luz-sombra ----- */
  const SPK = [];
  for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); s.visible = false; scene.add(s); SPK.push({ s, life: 0, L: 1, v: new V3(), sz: 0.1 }); }
  let spkI = 0;
  function spk(x, y, z, col, vx, vy, vz, L, sz) { const p = SPK[spkI = (spkI + 1) % SPK.length]; p.life = p.L = L; p.sz = sz; p.v.set(vx, vy, vz); p.s.position.set(x, y, z); p.s.material.color.setHex(col); p.s.visible = true; }
  function burst(x, y, z, col, n, sp) { sp = sp || 1; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = (0.4 + rnd() * 1.2) * sp; spk(x, y + rnd() * 0.4, z, col, Math.cos(a) * r, (0.6 + rnd() * 1.6) * sp, Math.sin(a) * r, 0.7 + rnd() * 0.7, 0.08 + rnd() * 0.08); } }
  const RG = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); RG.push({ m, t: 1, dur: 1, r0: 1, r1: 2, a: 0.7 }); }
  function rng(x, y, z, r0, r1, dur, col, a) { const R = RG.find(o => o.t >= 1) || RG[0]; Object.assign(R, { t: 0, dur, r0, r1, a: a || 0.7 }); R.m.position.set(x, y + 0.06, z); R.m.material.color.setHex(col); R.m.visible = true; }
  const BEADS = [];
  for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: i % 2 ? 0x9b6cff : 0xffd27a })); s.visible = false; scene.add(s); BEADS.push(s); }

  /* ----- colisiones simples para el cachorro del prólogo (usan las mismas cajas del mundo) ----- */
  const STEP = 0.45, GRAV = 24;
  const ovl = (b, x, z, r) => { const qx = clamp(x, b.min.x, b.max.x), qz = clamp(z, b.min.z, b.max.z); return (x - qx) * (x - qx) + (z - qz) * (z - qz) < r * r; };
  // HC9 · rendimiento: las sombras y el cachorro solo revisan las cajas cercanas (cuadrícula de 4 m; las grandes y las plataformas que se mueven, siempre)
  const NG = { m: new Map(), big: [], t: 0, n: -1, st: 0, out: [] };
  function ngBuild() {
    NG.m.clear(); NG.big.length = 0; const dyn = new Set(); try { for (const M of HM_VIVO.movers) dyn.add(M.b); } catch (e) {}
    for (const b of boxes) { const w = b.max.x - b.min.x, d = b.max.z - b.min.z; if (!(w <= 24 && d <= 24) || dyn.has(b)) { NG.big.push(b); continue; }
      for (let i = Math.floor(b.min.x / 4); i <= Math.floor(b.max.x / 4); i++) for (let j = Math.floor(b.min.z / 4); j <= Math.floor(b.max.z / 4); j++) { const k = i * 4096 + j; let L = NG.m.get(k); if (!L) NG.m.set(k, L = []); L.push(b); } }
    NG.n = boxes.length; NG.t = performance.now();
  }
  function nearBoxes(x, z, r) {
    if (boxes.length !== NG.n || performance.now() - NG.t > 1500) ngBuild();
    const o = NG.out; o.length = 0; const st = ++NG.st; for (const b of NG.big) o.push(b);
    for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++) { const L = NG.m.get(i * 4096 + j); if (L) for (const b of L) if (b._q !== st) { b._q = st; o.push(b); } }
    return o;
  }
  self.HM_NEAR = nearBoxes;
  function groundAt(x, z, y, r) { let g = 0; for (const b of nearBoxes(x, z, (r || 0) + 0.1)) if (b.max.y <= y + STEP && b.max.y > g && ovl(b, x, z, r)) g = b.max.y; return g; }
  function collideXZ(p, r, y, h) {
    for (const b of nearBoxes(p.x, p.z, r + 0.1)) {
      if (b.max.y <= y + STEP || b.min.y >= y + h) continue;
      const qx = clamp(p.x, b.min.x, b.max.x), qz = clamp(p.z, b.min.z, b.max.z);
      let dx = p.x - qx, dz = p.z - qz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = qx + dx / d * r; p.z = qz + dz / d * r; }
      else { const o = [p.x - b.min.x, b.max.x - p.x, p.z - b.min.z, b.max.z - p.z], m = Math.min(...o); if (m === o[0]) p.x = b.min.x - r; else if (m === o[1]) p.x = b.max.x + r; else if (m === o[2]) p.z = b.min.z - r; else p.z = b.max.z + r; }
    }
  }

  /* ----- el niño sombra encogido y el cachorro sombra (solo para el prólogo) ----- */
  const charU = () => ({ uInv: { value: new THREE.Matrix4() }, uLight: { value: 0 } });
  /* ----- el niño y el lobo son siempre los mismos: los modelos del juego, con contorno de dibujo y mitad luz / mitad sombra ----- */
  const CUk = charU(), CUw = charU();
  function addOutlines(root) {
    const list = []; root.traverse(o => { if (o.isMesh && !o.userData.ol && o.material && !Array.isArray(o.material) && o.material.side !== THREE.BackSide && !o.material.transparent && o.geometry) list.push(o); });
    for (const o of list) { o.geometry.computeBoundingSphere(); const r = (o.geometry.boundingSphere && o.geometry.boundingSphere.radius) || 0.1; const ol = W.outline(o, clamp(0.011 / r, 0.025, 0.14)); ol.userData.ol = 1; o.userData.ol = 1; }
  }
  function patchChars() {
    model.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.side !== THREE.BackSide) W.splitPatch(o.material, CUk); });
    const D = wolf(); if (D) D.g.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.side !== THREE.BackSide) W.splitPatch(o.material, CUw); });
  }