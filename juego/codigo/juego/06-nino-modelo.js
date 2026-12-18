/* ---------- personaje: monje atlético, torso descubierto, pantalón ancho, descalzo, collar de cuentas y bastón ---------- */
// el cuerpo se arma con volúmenes de músculo que se superponen (pectorales, abdomen, dorsales, omóplatos, bíceps,
// tríceps, cuádriceps) para que la silueta sea orgánica. Huesos: pelvis que se inclina, 3 vértebras, cuello,
// clavículas, hombros, codos, muñecas, dedos, caderas con giro, rodillas, tobillos con balanceo y dedos de los pies.
const model = new THREE.Group(); scene.add(model);
const HIP = 1.053;   // 28 nov 2026 · esqueleto de una persona promedio (Drillis y Contini, altura 1,91 sin escala → 1,72 m con la escala de 0,9): cadera 0,53 H, rodilla 0,285 H, tobillo 0,04 H, hombro 0,80 H, codo 0,62 H, muñeca 0,477 H, mentón 0,87 H
const root = new THREE.Group(); root.position.y = HIP; model.add(root);
const mSkin = new THREE.MeshStandardMaterial({ color: 0xc08a64, roughness: 0.52 });
const mSkinDk = new THREE.MeshStandardMaterial({ color: 0xa87452, roughness: 0.7 });
const mPants = new THREE.MeshStandardMaterial({ color: 0xbf6e2b, roughness: 0.88 });
const mPantsS = new THREE.MeshStandardMaterial({ color: 0xbf6e2b, roughness: 0.88, side: THREE.DoubleSide });
const mSash = new THREE.MeshStandardMaterial({ color: 0x4a3226, roughness: 0.8 });
const mDark = new THREE.MeshStandardMaterial({ color: 0x241c19, roughness: 0.6 });
const mCloth = new THREE.MeshStandardMaterial({ color: 0xe4d8bf, roughness: 0.9 });
const mWood = new THREE.MeshStandardMaterial({ color: 0x6b4527, roughness: 0.6 });
const mMetal = new THREE.MeshStandardMaterial({ color: 0xb48f4f, roughness: 0.35, metalness: 0.7 });
function part(geo, m, x, y, z, parent) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }
function grp(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function ell(rx, ry, rz, m, x, y, z, parent, seg) { seg = seg || 26; const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)); g.scale(rx, ry, rz); return part(g, m, x, y, z, parent); }
function limb(r1, r2, len, m, parent, y0) {                      // tramo que se afina, con la articulación redonda al final
  part(new THREE.CylinderGeometry(r1, r2, len, 24, 1, true), m, 0, y0 - len / 2, 0, parent);
  ell(r2, r2, r2, m, 0, y0 - len, 0, parent, 18);
}
function tube(r1, r2, len, m, parent, y0) {                       // pernera de tela que luego se deforma
  const g = new THREE.CylinderGeometry(r1, r2, len, 20, 6, true); g.translate(0, y0 - len / 2, 0);
  const o = part(g, m, 0, 0, 0, parent); o.base = g.attributes ? Float32Array.from(g.attributes.position.array) : null; o.top = y0; o.len = len;
  return o;
}
const pelvis = grp(root, 0, 0, 0);
ell(0.138, 0.11, 0.118, mPants, 0, 0.0, -0.005, pelvis);
ell(0.115, 0.08, 0.07, mPants, 0, -0.03, -0.06, pelvis);      // glúteos
const spine = grp(root, 0, 0.07, 0);                         // lumbar
ell(0.108, 0.11, 0.088, mSkin, 0, 0.085, 0, spine);                // cintura más fina: silueta en V
ell(0.072, 0.075, 0.03, mSkin, 0, 0.085, 0.07, spine);        // abdomen bajo
for (const sd of [1, -1]) ell(0.036, 0.08, 0.058, mSkin, 0.078 * sd, 0.09, 0.015, spine);   // oblicuos
ell(0.128, 0.05, 0.102, mPants, 0, 0.0, 0, spine);            // cintura del pantalón
const sash = part(new THREE.TorusGeometry(0.128, 0.022, 8, 26), mSash, 0, 0.02, 0, spine); sash.rotation.x = Math.PI / 2; sash.scale.set(1, 0.8, 1);
ell(0.032, 0.028, 0.022, mSash, 0.085, 0.015, 0.075, spine, 10);              // nudo
const tailP = grp(spine, 0.092, 0.0, 0.08);                 // cintas de la faja: cuelgan y se mueven
ell(0.022, 0.11, 0.01, mSash, 0, -0.1, 0, tailP, 12);
const spine2 = grp(spine, 0, 0.13, 0);                       // dorsal
ell(0.138, 0.12, 0.097, mSkin, 0, 0.07, -0.005, spine2);
ell(0.074, 0.07, 0.03, mSkin, 0, 0.055, 0.08, spine2);        // abdomen alto
for (const sd of [1, -1]) ell(0.05, 0.1, 0.07, mSkin, 0.11 * sd, 0.08, -0.025, spine2);  // dorsales
const chest = grp(spine2, 0, 0.12, 0);                       // pecho
const chestMesh = ell(0.18, 0.17, 0.165, mSkin, 0, 0.11, 0, chest, 22);
chestMesh.scale.set(1.0, 1, 0.8); chestMesh.geometry.scale(1.05, 1, 1);
for (const sd of [1, -1]) {
  const pc = ell(0.082, 0.064, 0.038, mSkin, 0.072 * sd, 0.14, 0.1, chest); pc.rotation.z = -0.12 * sd;   // pectorales
  ell(0.065, 0.075, 0.03, mSkin, 0.08 * sd, 0.13, -0.12, chest);                                          // omóplatos
  ell(0.012, 0.01, 0.006, mSkinDk, 0.085 * sd, 0.115, 0.133, chest, 8);
}
ell(0.192, 0.068, 0.09, mSkin, 0, 0.22, -0.01, chest);        // hombros (algo más angostos)
ell(0.11, 0.06, 0.065, mSkin, 0, 0.265, -0.03, chest);        // trapecios
for (const sd of [1, -1]) {
  ell(0.055, 0.075, 0.065, mSkin, 0.155 * sd, 0.15, -0.01, chest);                 // axila: une pecho y brazo
  const sc = ell(0.017, 0.045, 0.017, mSkin, 0.03 * sd, 0.31, 0.03, chest, 12); sc.rotation.z = 0.35 * sd; sc.rotation.x = -0.3;   // músculos del cuello
}
const neck = grp(chest, 0, 0.215, 0);                        // cuello más corto, proporción humana
part(new THREE.CylinderGeometry(0.05, 0.062, 0.09, 16), mSkin, 0, 0.02, 0, neck);
const head = grp(neck, 0, 0.095, 0);
ell(0.105, 0.115, 0.108, mSkin, 0, 0.155, -0.025, head, 22);  // nuca redondeada
ell(0.112, 0.132, 0.122, mSkin, 0, 0.14, 0, head, 22);        // cabeza rapada
ell(0.088, 0.068, 0.098, mSkin, 0, 0.065, 0.025, head);
const EYES = [];
ell(0.03, 0.007, 0.012, new THREE.MeshStandardMaterial({ color: 0x9a5a44, roughness: 0.6 }), 0, 0.082, 0.112, head, 12);   // labios
ell(0.015, 0.024, 0.02, mSkin, 0, 0.12, 0.122, head, 12);        // nariz
ell(0.04, 0.03, 0.03, mSkin, 0, 0.035, 0.085, head, 14);          // mentón
for (const sd of [1, -1]) {
  ell(0.017, 0.03, 0.02, mSkin, 0.112 * sd, 0.13, 0, head, 8);
  EYES.push(ell(0.016, 0.009, 0.008, mDark, 0.04 * sd, 0.148, 0.113, head, 8));
  const br = ell(0.026, 0.006, 0.01, mDark, 0.041 * sd, 0.172, 0.113, head, 8); br.rotation.z = -0.15 * sd;
}
function makeArm(side) {
  const clav = grp(chest, 0.03 * side, 0.165, 0);
  const sh = grp(clav, 0.18 * side, -0.009, 0); sh.rotation.order = 'ZXY';
  const dl = ell(0.072, 0.088, 0.074, mSkin, 0, -0.03, 0, sh); dl.rotation.z = 0.12 * side;   // deltoides
  limb(0.056, 0.046, 0.29, mSkin, sh, -0.01);
  ell(0.05, 0.095, 0.055, mSkin, 0, -0.15, 0.018, sh);          // bíceps
  ell(0.046, 0.1, 0.048, mSkin, 0, -0.14, -0.02, sh);        // tríceps
  const el = grp(sh, 0, -0.345, 0);
  ell(0.047, 0.045, 0.047, mSkin, 0, 0, -0.004, el, 18);         // codo redondeado
  limb(0.044, 0.031, 0.245, mSkin, el, 0.0);
  ell(0.046, 0.075, 0.048, mSkin, 0, -0.07, 0, el);            // antebrazo
  for (const y of [-0.205, -0.229, -0.253]) { const b = part(new THREE.TorusGeometry(0.037 - (y + 0.205) * 0.12, 0.0075, 6, 18), mCloth, 0, y, 0, el); b.rotation.x = Math.PI / 2; }   // vendas en la muñeca
  const wr = grp(el, 0, -0.272, 0);
  ell(0.037, 0.043, 0.023, mSkin, 0, -0.035, 0.005, wr);
  ell(0.015, 0.029, 0.015, mSkin, 0.029 * side, -0.03, 0.022, wr, 8);
  const fg = grp(wr, 0, -0.095, 0.005);
  for (let f = 0; f < 4; f++) {                                // cuatro dedos
    const c = part(new THREE.CapsuleGeometry(0.0085, 0.032 - Math.abs(f - 1.4) * 0.005, 3, 8), mSkin, (f - 1.5) * 0.0175 * side, -0.022, 0, fg);
    c.rotation.z = (f - 1.5) * 0.06 * side;
  }
  return { clav, sh, el, wr, fg, side };
}
function makeLeg(side) {
  const hip = grp(pelvis, 0.09 * side, -0.04, 0);
  ell(0.108, 0.104, 0.108, mPants, 0, 0, 0, hip);
  part(new THREE.CylinderGeometry(0.108, 0.098, L1, 18, 1, true), mPants, 0, -L1 / 2, 0, hip);   // muslo del pantalón ancho
  const kn = grp(hip, 0, -L1, 0);
  ell(0.098, 0.09, 0.1, mPants, 0, 0, 0, kn, 14);
  limb(0.046, 0.034, 0.39, mSkin, kn, 0.0);                    // canilla (se ve en el tobillo)
  const pant = tube(0.096, 0.112, 0.345, mPantsS, kn, 0.0);     // pernera ancha hasta el tobillo
  const an = grp(kn, 0, -L2, 0);
  ell(0.022, 0.02, 0.02, mSkin, 0.03 * side, -0.005, 0, an, 8);                 // tobillo
  ell(0.04, 0.038, 0.05, mSkin, 0, -0.03, -0.02, an);                           // talón
  ell(0.046, 0.029, 0.085, mSkin, 0, -0.045, 0.035, an);                        // pie descalzo
  const toe = grp(an, 0, -0.05, 0.14);
  ell(0.043, 0.02, 0.038, mSkin, -0.004 * side, -0.005, 0.02, toe, 12);
  ell(0.017, 0.017, 0.022, mSkin, -0.026 * side, -0.003, 0.045, toe, 8);        // dedo gordo
  return { hip, kn, an, toe, pant, side };
}
const armL = makeArm(1), armR = makeArm(-1), legL = makeLeg(1), legR = makeLeg(-1);
// collar de cuentas rojas con física: la parte de atrás va fija al cuello, la de adelante cuelga y se balancea
const NECK = (() => {
  const N = 34, beads = [], mat = new THREE.MeshStandardMaterial({ color: 0xb01f2a, roughness: 0.3, metalness: 0.05 });
  const geo = new THREE.SphereGeometry(0.0145, 10, 8), big = new THREE.SphereGeometry(0.022, 12, 10);
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, m = new THREE.Mesh(i === 0 ? big : geo, mat); m.castShadow = true; scene.add(m);
    beads.push({ a, pinned: Math.cos(a) < 0.15, m, p: new V3(), o: new V3(), t: new V3(), init: false });   // atrás y a los lados va fijo al cuello
  }
  return { N, beads, rest: 0.032 };
})();
const NV = new V3(), NV2 = new V3();
function neckLocal(b, v) {
  const fr = Math.max(0, Math.cos(b.a)), fp = b.pinned ? 0 : Math.pow(fr, 1.6);
  return v.set(0.096 * Math.sin(b.a) * (1 - 0.3 * fp), 0.272 - 0.2 * fp, 0.088 * Math.cos(b.a) + 0.1 * fp);   // cuelga en U sobre el pecho
}
function updateNecklace(dt) {
  if (typeof chest.localToWorld !== 'function' || dt <= 0) return;
  model.updateMatrixWorld(true);
  const B = NECK.beads, N = NECK.N, h = Math.min(dt, 1 / 30);
  for (const b of B) if (!b.init) { chest.localToWorld(neckLocal(b, b.p)); b.o.copy(b.p); b.init = true; }
  const cv = NV2.set(pl.vel.x * h, pl.vel.y * h, pl.vel.z * h);
  for (const b of B) {
    if (b.pinned) { b.o.copy(b.p); chest.localToWorld(neckLocal(b, b.p)); continue; }
    NV.copy(b.p).sub(b.o).sub(cv).multiplyScalar(0.965).add(cv);           // inercia, con roce del aire relativo al cuerpo
    b.o.copy(b.p); b.p.add(NV); b.p.y -= 9.8 * h * h;
    chest.localToWorld(neckLocal(b, b.t)); b.p.lerp(b.t, 0.07);             // vuelve a su lugar sobre el pecho
  }
  for (let it = 0; it < 8; it++) {
    for (let i = 0; i < N; i++) {
      const a = B[i], c = B[(i + 1) % N];
      NV.copy(c.p).sub(a.p); const d = NV.length() || 1e-6, diff = (d - NECK.rest) / d;
      if (a.pinned && c.pinned) continue;
      if (a.pinned) c.p.addScaledVector(NV, -diff);
      else if (c.pinned) a.p.addScaledVector(NV, diff);
      else { a.p.addScaledVector(NV, diff * 0.5); c.p.addScaledVector(NV, -diff * 0.5); }
    }
    for (const b of B) {                                                    // no atraviesa el pecho
      if (b.pinned) continue;
      chest.worldToLocal(NV.copy(b.p));
      const ex = NV.x / 0.215, ey = (NV.y - 0.11) / 0.2, ez = (NV.z - 0.005) / 0.172, l = Math.hypot(ex, ey, ez);
      if (l < 1) { NV.set(ex / l * 0.215, ey / l * 0.2 + 0.11, ez / l * 0.172 + 0.005); chest.localToWorld(NV); b.p.copy(NV); }
    }
  }
  for (const b of B) b.m.position.copy(b.p);
}
// bastón: va en la espalda; lo saca solo para atacar y lo guarda a los pocos segundos
const staff = new THREE.Group(), staffIn = grp(staff, 0, 0, 0);
part(new THREE.CylinderGeometry(0.021, 0.021, 1.66, 10), mWood, 0, 0, 0, staffIn);
for (const e of [-1, 1]) { part(new THREE.CylinderGeometry(0.027, 0.025, 0.1, 10), mMetal, 0, e * 0.82, 0, staffIn); ell(0.028, 0.02, 0.028, mMetal, 0, e * 0.875, 0, staffIn, 10); }
for (const e of [-0.13, 0.13]) part(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 10), mSash, 0, e, 0, staffIn);
function mountStaff(inHand) {
  AN.staffInHand = inHand;
  if (inHand) { armR.wr.add(staff); staff.position.set(0, -0.06, 0.02); }
  else { spine2.add(staff); staff.position.set(0, 0.13, -0.15); staff.rotation.set(0.06, 0, 0.78); staffIn.position.y = 0; }
}
const STQ = (typeof THREE.Quaternion === 'function' && typeof new THREE.Quaternion().slerp === 'function')
  ? { qd: new THREE.Quaternion(), pq: new THREE.Quaternion(), up: new V3(0, 1, 0), wp: new V3() } : null;

/* ---------- partículas de polvo ---------- */
const dustTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,225,.9)'); gr.addColorStop(1, 'rgba(255,240,225,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const dust = [];
for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); dust.push({ s, life: 0, v: new V3() }); }
let dustI = 0;
// sombra de contacto bajo los pies (lo asienta en el suelo)
const blob = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,12,10,.55)'); gr.addColorStop(1, 'rgba(20,12,10,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; scene.add(m); return m;
})();
function puff(p, n, spread) {
  for (let k = 0; k < n; k++) {
    const d = dust[dustI++ % dust.length];
    d.s.position.set(p.x + (Math.random() - .5) * spread, p.y + 0.1 + Math.random() * 0.2, p.z + (Math.random() - .5) * spread);
    d.v.set((Math.random() - .5) * 2, Math.random() * 1.2, (Math.random() - .5) * 2); d.life = 1; d.s.visible = true;
  }
}
