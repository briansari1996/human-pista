/* ---------- animación del personaje ---------- */
const AN = { phase: 0, run: 0, land: 0, prevFace: 0, bank: 0, acc: 0, prevHs: 0,
  idleT: 0, sit: 0, fid: null, nextFid: 5, w: 0, wSide: 1, wT: 3, look: 0, lookTgt: 0, lookX: 0, lookXTgt: 0, lookT: 2,
  stance: [false, false], start: 0, fat: 0, sitT: 0, rising: false, prevState: 'idle', sitFid: 'relax', sitFidT: 7, sitW: { relax: 1, hug: 0, lookup: 0, lean: 0, legsOut: 0, cross: 0 }, target: null, tgtT: 0, lkY: 0, lkX: 0, lkOn: 0, lastFid: '', petT: 0, medT: -1, ball: 0, staffInHand: false, swapT: 0, swapTo: false, swapDur: 0.5, holdT: 0, atk: null, atkQ: false, atkNext: false, slideSide: 1, gDist: 0, airStyle: 'tuck', flipT: 0, gT: 0, sideT: 0, trk: null, clYaw: 0, atkYaw: 0, hik: null, spinTurns: 1, spinDur: 0.5 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// resortes: cada articulación sigue su objetivo con algo de inercia, así el cuerpo no se ve rígido
const SPR = {};
function spr(name, target, k, c, dt) {
  const st = SPR[name] || (SPR[name] = { x: target, v: 0 });
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++) { st.v += ((target - st.x) * k - st.v * c) * h; st.x += st.v * h; }
  return st.x;
}
// cinemática inversa de pierna (muslo 0.44 m, canilla 0.43 m) en el plano de avance
const SOLE = 0.07;
// punto más bajo de la pierna (rodilla, talón, pie y dedos) para una pose dada, con la misma jerarquía que el modelo
function legLow(q, side) {
  const S = side > 0 ? 'L' : 'R', E = (x, y, z) => { const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    return [[cy * cz, -cy * sz, sy], [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy], [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy]]; };   // Euler XYZ
  const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])), ap = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  let M = E(q.rootX || 0, 0, q.rootZ || 0), p = [0, q.rootY, 0], low = 9;
  const go = (o, r) => { const w = ap(M, o); p = [p[0] + w[0], p[1] + w[1], p[2] + w[2]]; M = mul(M, r); };
  const at = (c, r) => { const w = ap(M, c); low = Math.min(low, p[1] + w[1] - Math.sqrt((M[1][0] * r[0]) ** 2 + (M[1][1] * r[1]) ** 2 + (M[1][2] * r[2]) ** 2)); };
  go([0, 0, 0], E(q.ptX || 0, q.pelY || 0, q.pelZ || 0)); go([0.09 * side, -0.04, 0], E((q['th' + S] || 0) - (q.ptX || 0), q['tw' + S] || 0, q['ab' + S] || 0));
  go([0, -L1, 0], E(q['kn' + S] || 0, 0, q['kv' + S] || 0)); at([0, 0, 0], [0.098, 0.09, 0.1]);
  go([0, -L2, 0], E(q['ft' + S] || 0, 0, q['rl' + S] || 0)); at([0, -0.03, -0.02], [0.04, 0.038, 0.05]); at([0, -0.045, 0.035], [0.046, 0.029, 0.085]);
  go([0, -0.045, 0.1], E(q['to' + S] || 0, 0, 0)); at([-0.004 * side, -0.005, 0.02], [0.043, 0.02, 0.038]);
  return low;
}
function legIK(dz, dy) {
  let len = Math.hypot(dz, dy); const max = (L1 + L2) * 0.999;
  if (len > max) { dz *= max / len; dy *= max / len; len = max; }
  len = Math.max(len, 0.3);
  const th0 = Math.atan2(-dz, -dy);
  const a = Math.acos(clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1));
  const kn = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - len * len) / (2 * L1 * L2), -1, 1));
  return [th0 - a, kn];
}
// trayectoria del pie: apoyo (pegado al suelo) + vuelo (arco), con talón al pisar y punta al despegar
function gait(u, D, S, H, r, zc) {
  if (u < D) {
    const t = u / D;
    return { z: zc + S / 2 - S * t, y: 0, pitch: lerp(-0.28, 0.14, r) * Math.pow(1 - t, 4) + lerp(0.55, 0.82, r) * smooth((t - 0.7) / 0.3), stance: true, t };   // empuje con la punta
  }
  const t = (u - D) / (1 - D);
  return { z: zc - S / 2 + S * Math.pow(smooth(t), lerp(1.1, 1.55, r)) + S * 0.09 * r * Math.sin(Math.PI * smooth((t - 0.5) / 0.5)), y: H * Math.sin(Math.PI * Math.pow(t, lerp(1, 0.6, r))), pitch: 0.55 * Math.pow(1 - t, 2) - 0.3 * Math.pow(t, 3), stance: false, t };
}
/* ---------- Marcha natural (23 nov 2026) ----------
   Hecha desde cero con las curvas de la marcha humana (ciclo desde que pisa el pie izquierdo):
   caminar: apoyo 60 %, el talón pisa con la punta arriba, pie plano al 12 %, el talón se despega cerca del 45 % y la punta empuja hasta el 60 %;
   en el vuelo la rodilla se dobla ~60° al principio (el pie queda atrás y arriba) y se estira antes de pisar. Cadera: el centro sube en el apoyo
   simple y baja en el doble apoyo (±2 cm), se corre ~2,5 cm hacia la pierna de apoyo, gira ±4° y cae del lado de la pierna en el aire.
   Tronco casi recto (3°), gira al revés de la cadera; brazos de péndulo (+20° adelante, −15° atrás) con el codo algo doblado, opuestos a la pierna.
   correr: apoyo 27 %, pisa con el pie casi plano bajo el cuerpo, el punto más bajo es a mitad del apoyo y el más alto en el vuelo;
   la rodilla del vuelo se dobla ~110°, el muslo sube ~55°, el tronco se inclina ~11°, codos a ~90° y brazos ±40°.
   Usa los mismos tiempos de apoyo y recorrido de pie que el motor (los pies no patinan) y la altura del suelo bajo cada pie. */
/* Ritmo del Creator (23 nov 2026): pack.anim['nino.caminar|trotar|correr'].rit (0,5–1,8) cambia cuántos pasos por segundo da
   a la misma velocidad (más ritmo = pasos más cortos y seguidos). Se mezcla según caminar → trotar → correr. */
function ritmo(r) {
  let A = null; try { const p = self.HM_PACKREF && HM_PACKREF.get(); A = p && p.anim; } catch (e) {} if (!A) return 1;
  const g = k => { const c = A['nino.' + k]; return c && c.on !== false && c.rit ? clamp(+c.rit, 0.5, 1.8) : 1; };
  return r < 0.5 ? lerp(g('caminar'), g('trotar'), r / 0.5) : lerp(g('trotar'), g('correr'), (r - 0.5) / 0.5);
}
const marcha2 = () => { if (self.HM_MARCHA === undefined) { let v = 2; try { if (localStorage.getItem('hm-marcha') === '1') v = 1; } catch (e) {} self.HM_MARCHA = v; } return self.HM_MARCHA !== 1; };
function natGait(q, o) {
  const { u, r, D, S, ca, KSC, footH, start, acc, hs } = o, sr = smooth(r), TAU = Math.PI * 2, zc = lerp(-0.05, -0.12, sr);   // pisa algo más cerca del cuerpo que la marcha anterior
  const Lr = (L1 + L2) * lerp(0.993, 0.985, sr);
  // pie (tobillo) en el plano de avance: z adelante, y altura sobre el suelo, pitch del pie (+ = punta abajo)
  const foot = uu => {
    if (uu < D) { const t = uu / D, z = zc + S / 2 - S * t;
      const heelOff = 0.5;                                                              // v3: el talón se levanta antes (se ve el «arriba» sobre la punta)                                            // desde aquí se levanta el talón
      const strike = lerp(-0.42, -0.06, sr) * Math.pow(1 - smooth(t / lerp(0.2, 0.25, sr)), 1);   // punta arriba al pisar (correr: casi plano)
      const push = lerp(1.1, 1.0, sr) * Math.pow(smooth((t - heelOff) / (1 - heelOff)), 1.4);    // el talón sube y la punta empuja
      const pitch = strike + push;
      return { z, y: Math.max(0, pitch) * 0.1, pitch, stance: true, t };              // al subir el talón, el tobillo sube (gira sobre la punta)
    }
    const t = (uu - D) / (1 - D);
    const H = lerp(0.23, 0.42, sr) * clamp(hs / (2.2 * KSC / 0.57), 0.55, 1);         // altura del tobillo en el vuelo
    const z = zc - S / 2 + S * Math.pow(smooth(t), lerp(1.3, 1.65, sr)) + S * 0.06 * sr * Math.sin(Math.PI * smooth((t - 0.45) / 0.55));
    const y = H * Math.sin(Math.PI * Math.pow(t, lerp(0.62, 0.55, sr))) + lerp(1.1, 1.0, sr) * 0.1 * Math.pow(1 - t, 3);
    const pitch = lerp(1.1, 1.0, sr) * Math.pow(1 - smooth(t / 0.35), 2) + lerp(-0.42, -0.06, sr) * smooth((t - 0.55) / 0.45);   // la punta se recoge y antes de pisar sube (igual que al pisar)
    return { z, y, pitch, stance: false, t };
  };
  const fL = foot(u), fR = foot((u + 0.5) % 1);
  fL.y += footH(fL, 1); fR.y += footH(fR, -1);
  // altura de la cadera: caminar = sube en el apoyo simple; correr = baja a mitad del apoyo y sube en el vuelo
  const hHigh = HIP - 0.075, A = 0.035, cP = D / 2;
  const reach = f => Math.sqrt(Math.max(0.01, Lr * Lr - f.z * f.z)) + SOLE + f.y;
  // caminar v3 (con la referencia de animación: pisar → abajo → paso → arriba): lo más bajo justo después de pisar (la rodilla recibe el peso),
  // lo más alto cuando el pie de atrás empuja sobre la punta
  const hph = (u * 2) % 1, hc = Math.cos(TAU * (hph - 0.15));
  let hipW = HIP - 0.066 - 0.022 * hc;
  for (const f of [fL, fR]) if (f.stance) hipW = Math.min(hipW, reach(f) + 0.03 * (1 - smooth(f.t / 0.15)));   // al pisar puede quedar un poquito estirado (el talón)
  hipW = Math.max(hipW, HIP - 0.11);
  let hipR = hHigh - A * Math.cos(TAU * 2 * (u - cP));                                   // correr: más bajo a mitad del apoyo, más alto en el vuelo
  { const bell = c => { let d = Math.abs(u - c) % 1; d = Math.min(d, 1 - d); return Math.exp(-(d * d) / 0.012); };   // baja antes de pisar (sin golpe de cadera al aterrizar)
    const atC = hHigh - A * Math.cos(TAU * 2 * cP), rc = Math.sqrt(Math.max(0.01, Lr * Lr - Math.pow(zc + S / 2, 2))) + SOLE + 0.05 * sr, dC = Math.max(0, atC - rc);
    hipR -= dC * (bell(0) + bell(0.5)); }
  let hip = lerp(hipW, hipR, smooth(clamp(r * 1.6, 0, 1)));                              // con fase de vuelo (trote y carrera) manda la curva de correr
  for (const f of [fL, fR]) if (f.stance && f.t < lerp(1, 0.5, sr)) hip = Math.min(hip, reach(f) + 0.05 * sr * (1 - smooth(f.t / 0.2)));   // el pie que pisa siempre alcanza el suelo
  hip = Math.max(hip, HIP - 0.11 - 0.2 * sr);
  hip -= 0.26 * start * start;
  q.rootY = hip + 0.04;
  const leg = (f, S2) => { const [th, kn] = legIK(f.z * ca, SOLE + f.y - hip); q['th' + S2] = th - 0.3 * start; q['kn' + S2] = kn + 0.6 * start; const flat = -(th + kn) + f.pitch * ca;
    q['ft' + S2] = f.stance ? flat : lerp(flat, 0.12, Math.pow(Math.sin(Math.PI * f.t), 0.7));   // en el vuelo el pie sigue a la canilla (tobillo relajado), no queda plano
    q['to' + S2] = f.stance ? -Math.max(0, f.pitch) * 1.25 : lerp(0.1, 0.2, sr) * (1 - smooth(f.t / 0.4)); };
  leg(fL, 'L'); leg(fR, 'R');
  // cadera y tronco
  const c1 = Math.cos(TAU * u);                                                          // +1: pie izq. adelante (pisa)
  q.pelY = -lerp(0.09, 0.13, sr) * c1 + (q.pelY_extra || 0);                             // la cadera del pie que va adelante, adelante
  q.spY = -q.pelY * lerp(1.45, 1.5, sr) + (q.pelY_extra || 0) * 0.5;                     // los hombros al revés
  const swL = fL.stance ? 0 : Math.sin(Math.PI * fL.t), swR = fR.stance ? 0 : Math.sin(Math.PI * fR.t);
  q.pelZ = (swR - swL) * lerp(0.075, 0.035, sr);                                         // cae la cadera del lado de la pierna en el aire
  q.spZ = -q.pelZ * 0.55; q.hdZ = -q.spZ * 0.6 + 0.02 * Math.sin(TAU * u) * (1 - sr);
  q.rootSx = lerp(0.024, 0.007, sr) * Math.cos(TAU * (u - D / 2));                       // el peso va a la pierna de apoyo (máximo a mitad del apoyo)
  q.spX = lerp(0.055, 0.2, sr) * clamp(hs / 4, lerp(1, 0.5, sr), 1) + 0.025 * hc * (1 - sr) + 0.6 * (acc || 0) + 0.6 * start;   // tronco casi recto caminando, inclinado corriendo
  q.ptX = lerp(0.04, 0.12, sr);
  // brazos: péndulo desde el hombro, opuesto a la pierna, con un poco de retraso
  const lag = lerp(0.04, 0.02, sr), w = Math.cos(TAU * (u - lag));                      // w > 0: brazo izq. atrás (pierna izq. adelante)
  const aF = lerp(0.52, 0.75, sr) * clamp(hs / 1.3, 0.6, 1), aB = lerp(0.42, 0.55, sr) * clamp(hs / 1.3, 0.6, 1);   // v3: brazos más amplios   // camina lento = brazos más quietos
  const arm = (ww, S2, sd) => { const fwd = Math.max(0, -ww), bk = Math.max(0, ww);
    q['sh' + S2] = bk * aB - fwd * aF - 0.08 * sr;
    q['el' + S2] = -(lerp(0.22, 1.45, sr) + lerp(0.5, 0.4, sr) * fwd - lerp(0.15, 0.25, sr) * bk);   // adelante doblado, atrás casi recto   // el codo se cierra adelante y se abre atrás
    q['sz' + S2] = sd * (lerp(0.13, 0.16, sr) - lerp(0.04, 0.1, sr) * fwd);            // separados del cuerpo; corriendo la mano va hacia el centro
    q['sy' + S2] = -sd * 0.08 * sr * fwd;
    q['wr' + S2] = lerp(-0.1, 0.1, sr) + 0.2 * bk - 0.1 * fwd; q['fg' + S2] = lerp(0.4, 1.0, sr); };
  arm(w, 'L', 1); arm(-w, 'R', -1);
}
const FIDGETS = [['stretch'], ['look'], ['shake'], ['neck'], ['shoulders'], ['sigh'], ['crossArms'], ['hips'],
  ['crossLegs', 'crossArms'], ['crossLegs', 'hips'], ['scratch'], ['shade'], ['armSwing'], ['crossArms'], ['shade'], ['stepAdjust'], ['toeTap', 'hips'], ['stepAdjust', 'crossArms'], ['heelRaise'], ['staffTap'], ['staffLean'], ['staffTap'], ['bounce'], ['meditate'], ['bounce'], ['meditate']];
const ATK = {
  sweep: { w: { spY: 0.65, pelY: 0.25, shR: -0.9, szR: -1.3, elR: -0.5, syR: 0.4, shL: -0.6, szL: 0.4, elL: -1.2, hdY: -0.3 },
           s: { spY: -0.75, pelY: -0.3, shR: -1.3, szR: -0.2, elR: -0.15, syR: -0.6, shL: 0.3, szL: 0.9, elL: -0.4, hdY: 0.2 } },
  smash: { two: true, w: { spX: -0.25, shR: -2.85, szR: -0.2, elR: -0.6, shL: -2.7, szL: 0.2, elL: -0.7, hdX: -0.2, syR: 0, syL: 0 },
           s: { spX: 0.55, shR: -1.1, szR: -0.15, elR: -0.15, shL: -1.05, szL: 0.15, elL: -0.2, hdX: -0.3 } },
  thrust: { w: { spY: 0.45, pelY: 0.2, shR: 0.55, szR: -0.35, elR: -1.9, shL: -0.9, szL: 0.5, elL: -0.9, syR: 0.3 },
            s: { spY: -0.35, pelY: -0.2, spX: 0.25, shR: -1.45, szR: -0.05, elR: -0.05, shL: 0.5, szL: 0.6, elL: -0.3, syR: 0 } },
  vault: { two: true, w: { spX: 0.25, hdX: -0.3, shL: -2.45, szL: 0.12, elL: -0.55, shR: -2.3, szR: -0.12, elR: -0.6, thL: -0.35, knL: 0.9, thR: 0.1, knR: 0.7 },
           s: { spX: -0.6, hdX: 0.35, shL: -2.95, shR: -2.95, elL: -0.15, elR: -0.15, thL: -1.75, knL: 0.15, thR: -1.9, knR: 0.1, ftL: 0.6, ftR: 0.6, abL: 0.15, abR: -0.15 } },   // se cuelga del bastón y patea con las dos piernas
  jab: { w: { shL: -0.95, szL: 0.15, elL: -1.95, shR: -0.85, szR: -0.15, elR: -1.95, spY: 0.12, hdX: -0.1, wrL: 0, wrR: 0 },
         s: { shL: -1.5, szL: -0.08, elL: -0.1, syL: 0.2, spY: -0.38, pelY: -0.12, hdY: 0.25, shR: -0.85, elR: -2.0, szR: -0.18, cvL: 0.06 } },
  cross: { w: { shL: -0.95, elL: -1.95, szL: 0.15, shR: -0.9, elR: -1.95, szR: -0.15, spY: -0.22 },
           s: { shR: -1.5, szR: 0.08, elR: -0.1, syR: -0.2, spY: 0.55, pelY: 0.28, hdY: -0.35, shL: -0.75, elL: -2.05, szL: 0.25, ftR: 0.35, twR: -0.35, knR: 0.25, cvR: 0.06 } },
  kick: { kick: true, w: { thR: -1.2, knR: 2.1, abR: -0.35, pelY: 0.3, spZ: -0.12, shL: -0.9, elL: -1.9, shR: -0.5, elR: -1.6, knL: 0.3 },
          s: { thR: -1.45, knR: 0.12, abR: -0.8, twR: -0.55, ftR: 0.55, pelY: 0.85, spY: -0.35, spZ: -0.38, rootZ: -0.18, hdZ: 0.25, hdY: -0.4, shL: -0.8, elL: -1.9, shR: 0.35, szR: -0.55, elR: -0.6, knL: 0.35, thL: 0.05, twL: 0.5 } },
  spin: { kick: true, yawSpin: true, w: { thR: -0.6, knR: 1.6, spX: 0.25, shL: -0.7, elL: -1.8, shR: -0.6, elR: -1.8, knL: 0.45 },
          s: { thR: -1.0, knR: 0.08, abR: -1.25, ftR: 0.6, spZ: -0.5, rootZ: -0.3, spX: 0.15, hdZ: 0.35, shL: -0.4, szL: 0.9, elL: -0.8, shR: 0.3, szR: -0.9, elR: -0.4, knL: 0.4, thL: -0.05 } },
  fly: { kick: true, w: { thL: -1.7, knL: 2.2, thR: -1.5, knR: 2.2, shL: -1.6, shR: -1.6, elL: -1.2, elR: -1.2, spX: 0.3 },
         s: { thR: -1.35, knR: 0.05, ftR: 0.5, thL: -0.5, knL: 2.1, spX: -0.2, hdX: 0.15, shL: 0.35, shR: 0.45, szL: 0.7, szR: -0.7, elL: -0.5, elR: -0.5 } },
  counter: { w: { shL: -1.75, szL: -0.35, elL: -1.65, shR: -0.9, elR: -2.0, szR: -0.15, spY: -0.35, pelY: -0.1 },
             s: { shR: -1.55, szR: 0.05, elR: -0.08, syR: -0.2, spY: 0.6, pelY: 0.3, hdY: -0.3, shL: -0.8, elL: -2.0, szL: 0.3, ftR: 0.35, twR: -0.35, knR: 0.25 } },
  knee: { kick: true, w: { thR: -0.6, knR: 1.4, shL: -1.4, shR: -1.4, elL: -1.4, elR: -1.4, spX: -0.1 },
          s: { thR: -1.75, knR: 2.3, spX: 0.35, hdX: 0.2, shL: -1.2, shR: -1.2, elL: -1.6, elR: -1.6, thL: 0.05 } },
  upper: { w: { shR: 0.3, szR: -0.3, elR: -2.0, spY: -0.35, spX: 0.25, knL: 0.8, knR: 0.8, thL: -0.45, thR: -0.45, rootY: -0.18, shL: -0.9, elL: -1.9 },
           s: { shR: -2.75, szR: -0.1, elR: -1.0, spY: 0.45, spX: -0.3, hdX: -0.3, knL: 0.15, knR: 0.15, thL: 0, thR: 0, rootY: 0.05, shL: -0.7, elL: -2.0 } },
  stomp: { kick: true, w: { thR: -1.5, knR: 1.9, shL: -0.6, shR: -0.6, szL: 0.6, szR: -0.6, elL: -1, elR: -1 },
           s: { thR: -0.35, knR: 0.4, thL: 0.4, knL: 0.8, spX: 0.45, hdX: 0.3, rootY: -0.2, shL: 0.5, shR: 0.5, szL: 0.4, szR: -0.4, elL: -0.4, elR: -0.4 } },
  hook: { w: { shL: -0.6, szL: 0.9, elL: -1.9, syL: 0.3, spY: 0.5, pelY: 0.2, shR: -0.9, elR: -1.95, szR: -0.15, hdY: -0.1 },
          s: { shL: -1.45, szL: 0.55, elL: -1.55, syL: -0.6, spY: -0.8, pelY: -0.38, hdY: 0.3, shR: -0.85, elR: -2.0, szR: -0.2, twL: 0.3, ftL: 0.2, knL: 0.3 } },
  elbow: { w: { shR: -0.5, szR: -0.9, elR: -2.6, spY: -0.5, pelY: -0.2, shL: -0.9, elL: -1.9, szL: 0.15 },
           s: { shR: -1.4, szR: -0.5, elR: -2.75, syR: 0.7, spY: 0.85, pelY: 0.38, hdY: -0.35, shL: -0.7, elL: -2.0, szL: 0.3, ftR: 0.35, twR: -0.35, knR: 0.25, rootY: -0.05 } },
  palm: { two: true, w: { shL: -0.35, shR: -0.35, elL: -2.35, elR: -2.35, szL: 0.25, szR: -0.25, spX: -0.18, spY: 0.25, thL: -0.2, knL: 0.45, rootY: -0.05, rootSz: -0.08 },
          s: { shL: -1.45, shR: -1.5, elL: -0.08, elR: -0.1, szL: 0.06, szR: -0.06, wrL: -0.95, wrR: -0.95, spX: 0.32, spY: 0, hdX: 0.1, thL: -0.65, knL: 0.75, thR: 0.38, knR: 0.08, ftR: 0.45, rootY: -0.15, rootSz: 0.2 } },
  teep: { kick: true, w: { thR: -1.5, knR: 2.05, spX: -0.2, shL: -0.9, elL: -1.9, shR: -0.8, elR: -1.9, knL: 0.35 },
          s: { thR: -1.55, knR: 0.04, ftR: 0.6, spX: -0.38, hdX: 0.15, knL: 0.25, shL: -0.6, shR: -0.5, szL: 0.55, szR: -0.55, elL: -1.4, elR: -1.4, rootSz: 0.1 } },
  lowSweep: { kick: true, yawSpin: true, w: { rootY: -0.34, thL: -0.9, knL: 1.9, thR: -0.3, knR: 1.2, spX: 0.4, shL: -0.2, szL: 0.9, shR: -0.4, szR: -0.6 },
              s: { rootY: -0.42, thR: -1.2, knR: 0.1, abR: -1.1, ftR: 0.4, thL: -1.1, knL: 2.2, spX: 0.5, szL: 1.2, szR: -1.0, elL: -0.4, elR: -0.4, shL: 0.3, shR: 0.3 } },
  bkick: { kick: true, w: { thR: -1.2, knR: 2.2, spX: 0.4, hdY: -0.6, spY: -0.3, knL: 0.45 },
           s: { thR: 1.15, knR: 0.08, ftR: 0.5, spX: 0.8, hdX: -0.35, hdY: -0.95, spY: -0.4, knL: 0.35, shL: -0.4, shR: -0.4, szL: 0.75, szR: -0.75, rootSz: 0.08 } },
  aKnee: { kick: true, w: { thR: -0.4, knR: 1.0, thL: -1.0, knL: 1.6, shL: -1.6, shR: -1.6, elL: -1.3, elR: -1.3, spX: -0.2 },
           s: { thR: -1.95, knR: 2.4, thL: 0.25, knL: 0.5, spX: 0.4, hdX: 0.25, shL: -1.3, shR: -1.3, elL: -1.75, elR: -1.75 } },
  aKick: { kick: true, w: { thL: -1.6, knL: 1.8, thR: -0.2, knR: 1.5, spX: 0.2, szL: 0.8, szR: -0.8 },
           s: { thL: 0.45, knL: 0.3, thR: -1.65, knR: 0.04, ftR: 0.6, spX: -0.38, hdX: 0.15, szL: 1.15, szR: -1.05, elL: -0.4, elR: -0.4, shL: 0.2, shR: 0.2 } },
  aFlip: { kick: true, flip: -1, w: { thL: -1.4, knL: 2.0, thR: -1.0, knR: 1.8, spX: 0.3, shL: -1.2, shR: -1.2, elL: -1.0, elR: -1.0 },
           s: { thR: -2.45, knR: 0.04, ftR: 0.6, thL: -0.4, knL: 1.3, spX: -0.5, szL: 1.2, szR: -1.2, elL: -0.3, elR: -0.3, shL: 0.4, shR: 0.4 } },
  air: { two: true, w: { spX: -0.3, shR: -2.9, szR: -0.2, elR: -0.5, shL: -2.8, szL: 0.2, elL: -0.6, hdX: -0.25, thL: -1.4, knL: 2.0, thR: -1.2, knR: 2.1 },
         s: { spX: 0.7, shR: -0.9, elR: -0.1, shL: -0.85, elL: -0.15, hdX: -0.2, thL: -0.9, knL: 1.0, thR: -0.3, knR: 0.6 } }
};
// energía de la meditación: partículas que suben suaves y pequeños rayos que chispean
const AURA = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(235,225,255,1)'); gr.addColorStop(0.4, 'rgba(190,160,255,.6)'); gr.addColorStop(1, 'rgba(160,120,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c), parts = [], bolts = [];
  for (let i = 0; i < 46; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xc9b4ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    sp.visible = false; scene.add(sp); parts.push({ sp, life: 0, ang: 0, r: 0, y: 0, vy: 0 });
  }
  const canLine = typeof THREE.BufferGeometry === 'function' && typeof new THREE.BufferGeometry().setFromPoints === 'function';
  if (canLine) for (let i = 0; i < 4; i++) {
    const geo = new THREE.BufferGeometry().setFromPoints([new V3(), new V3(), new V3(), new V3(), new V3()]);
    const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe2d6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    ln.visible = false; scene.add(ln); bolts.push({ ln, life: 0 });
  }
  const ball = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xdcd0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  ball.visible = false; scene.add(ball);
  return { parts, bolts, acc: 0, boltT: 0, ball, bw: new V3(), bw2: new V3() };
})();
function updateAura(dt, now) {
  const a = AN.aura || 0;
  AURA.acc += dt * 9 * a;                                          // al comienzo el poder es débil: apenas visible
  const bl = AN.ball || 0;
  if (bl > 0.01 && typeof armL.wr.getWorldPosition === 'function') {
    armL.wr.getWorldPosition(AURA.bw); armR.wr.getWorldPosition(AURA.bw2); AURA.bw.add(AURA.bw2).multiplyScalar(0.5);
    AURA.ball.position.copy(AURA.bw); AURA.ball.visible = true;
    AURA.ball.material.opacity = 0.35 * bl * (0.8 + 0.2 * Math.sin(now * 7)); AURA.ball.scale.setScalar(0.09 + 0.02 * Math.sin(now * 5));
  } else AURA.ball.visible = false;
  while (AURA.acc >= 1) {
    AURA.acc -= 1;
    const p = AURA.parts.find(o => o.life <= 0); if (!p) break;
    AURA.ph = (AURA.ph || 0) + 0.45; AURA.arm = ((AURA.arm || 0) + 1) % 2;
    p.life = 1; p.ang = AURA.ph + AURA.arm * Math.PI; p.r = 0.5; p.y = 0.04; p.vy = 0.5 + Math.random() * 0.12;   // dos brazos de espiral que suben
    p.sz = 0.05 + Math.random() * 0.07; p.sp.visible = true;
  }
  for (const p of AURA.parts) {
    if (p.life <= 0) continue;
    p.life -= dt / 2.6; p.y += p.vy * dt; p.ang += dt * 2.4; p.r = Math.max(0.1, 0.5 - p.y * 0.2);   // gira y se cierra al subir
    p.sp.position.set(pl.pos.x + Math.cos(p.ang) * p.r, pl.pos.y + p.y, pl.pos.z + Math.sin(p.ang) * p.r);
    const f = Math.sin(Math.PI * Math.max(0, p.life)); p.sp.material.opacity = 0.3 * f; p.sp.scale.setScalar(p.sz * (0.7 + 0.5 * f));
    if (p.life <= 0) p.sp.visible = false;
  }
  AURA.boltT -= dt;
  if (a > 0.7 && Math.random() < 0.5 && AURA.boltT <= 0 && AURA.bolts.length) {
    AURA.boltT = 0.25 + Math.random() * 0.45;
    const B = AURA.bolts.find(o => o.life <= 0);
    if (B) {
      const pa = B.ln.geometry.attributes.position, ang = Math.random() * Math.PI * 2, r0 = 0.25 + Math.random() * 0.2, y0 = 0.9 + Math.random() * 0.7;
      for (let i = 0; i < 5; i++) {
        const t = i / 4, rr = r0 + t * 0.12;
        pa.setXYZ(i, pl.pos.x + Math.cos(ang + t * 0.5) * rr + (Math.random() - 0.5) * 0.05, pl.pos.y + y0 + t * 0.18 + (Math.random() - 0.5) * 0.05, pl.pos.z + Math.sin(ang + t * 0.5) * rr + (Math.random() - 0.5) * 0.05);
      }
      pa.needsUpdate = true; B.life = 1; B.ln.visible = true;
    }
  }
  for (const B of AURA.bolts) { if (B.life <= 0) continue; B.life -= dt / 0.14; B.ln.material.opacity = Math.max(0, B.life) * 0.3 * Math.max(a, 0.3); if (B.life <= 0) B.ln.visible = false; }
}
const RHAND = { crossArms: 1, hips: 1, scratch: 1, shade: 1, stretch: 1, armSwing: 1 };
const HOLD = { crossArms: 1, hips: 1, crossLegs: 1, shade: 1, scratch: 1, staffLean: 1, bounce: 1, meditate: 1 };
function fidEnv(F, type) {
  const T = F.t, u = T / F.dur;
  if (type === 'tired') return Math.min(1, u * 7) * (u > 0.65 ? smooth((1 - u) / 0.35) : 1);
  if (HOLD[type]) return smooth(T / 0.8) * smooth((F.dur - T) / 0.8);
  return Math.pow(Math.sin(Math.PI * u), 0.7);
}
function applyFidget(q, type, e, T, u, dir, b) {
  const mix = (k, v) => { q[k] = lerp(q[k], v, e); };
  if (type === 'tired') {
    const hipT = HIP - 0.04 - 0.17, [tth, tkn] = legIK(0.06, SOLE - hipT);
    mix('rootY', hipT + 0.04); mix('rootSx', 0); mix('pelZ', 0);
    mix('thL', tth); mix('knL', tkn); mix('ftL', -(tth + tkn)); mix('thR', tth + 0.12); mix('knR', tkn); mix('ftR', -(tth + 0.12 + tkn));
    mix('spX', 0.85 + b * 0.03); mix('hdX', -0.6); mix('shL', -0.5); mix('shR', -0.5); mix('elL', -0.25); mix('elR', -0.25);
    mix('szL', 0.04); mix('szR', -0.04); mix('shrug', 0.02 + Math.max(0, b) * 0.012);
  } else if (type === 'stretch') {
    mix('shL', -2.9); mix('shR', -2.9); mix('elL', -0.15); mix('elR', -0.15); mix('szL', 0.3); mix('szR', -0.3);
    mix('wrL', 0.6); mix('wrR', 0.6); mix('fgL', -0.3); mix('fgR', -0.3); mix('spX', -0.18); mix('hdX', -0.35); mix('rootY', HIP + 0.02); mix('ftL', 0.3); mix('ftR', 0.3); mix('toL', -0.4); mix('toR', -0.4);
  } else if (type === 'look') {
    mix('spY', 0.45 * dir); mix('hdY', 0.8 * dir); mix('hdX', 0.1); mix('pelY', 0.1 * dir);
  } else if (type === 'shake') {
    mix('thR', -0.35); mix('knR', 0.75 + 0.25 * Math.sin(T * 22)); mix('ftR', 0.4 * Math.sin(T * 18));
    mix('szL', 0.25); mix('szR', -0.25); mix('hdX', 0.25); mix('wrL', 0.3 * Math.sin(T * 20)); mix('wrR', 0.3 * Math.sin(T * 20 + 1));
  } else if (type === 'neck') {
    const a = Math.PI * 2 * u * 1.5;
    mix('hdZ', 0.3 * Math.sin(a)); mix('hdX', 0.25 * Math.cos(a));
  } else if (type === 'shoulders') {
    const a = Math.PI * 2 * u * 2;
    mix('shrug', 0.045 * Math.max(0, Math.sin(a))); mix('shL', 0.25 * Math.sin(a + 1)); mix('shR', 0.25 * Math.sin(a + 1));
  } else if (type === 'sigh') {
    // inhala profundo (pecho y hombros arriba) y suelta el aire (cabeza y hombros caen)
    const inh = smooth(u / 0.4), exh = smooth((u - 0.45) / 0.35);
    mix('shrug', 0.05 * inh * (1 - exh) - 0.012 * exh); mix('spX', -0.1 * inh * (1 - exh) + 0.1 * exh);
    mix('hdX', -0.2 * inh * (1 - exh) + 0.28 * exh); q.breath += 2.5 * inh * (1 - exh) * e;
  } else if (type === 'crossArms') {
    mix('shL', -0.42); mix('szL', 0.02); mix('syL', -1.15); mix('elL', -2.0); mix('wrL', 0);
    mix('shR', -0.52); mix('szR', -0.02); mix('syR', 1.15); mix('elR', -1.9); mix('wrR', 0); mix('shrug', 0.012); mix('spX', -0.03); mix('fgL', 0.55); mix('fgR', 0.55);
  } else if (type === 'hips') {
    mix('shL', 0.35); mix('szL', 0.5); mix('syL', -1.25); mix('elL', -1.75); mix('wrL', 0.35);
    mix('shR', 0.35); mix('szR', -0.5); mix('syR', 1.25); mix('elR', -1.75); mix('wrR', 0.35); mix('spX', -0.05);
  } else if (type === 'crossLegs') {
    // cruza la pierna derecha por delante apoyando la punta, todo el peso en la izquierda
    mix('rootSx', 0.045); mix('pelZ', 0.07); mix('abL', 0.02); mix('thL', 0); mix('knL', 0.06); mix('ftL', -0.05);
    mix('abR', 0.21); mix('thR', -0.14); mix('knR', 0.32); mix('ftR', 0.5); mix('toR', -0.35);
  } else if (type === 'scratch') {
    mix('shR', -2.3); mix('szR', -0.45); mix('syR', 0.4); mix('elR', -2.2); mix('wrR', -0.3 + 0.35 * Math.sin(T * 14)); mix('fgR', 0.9 + 0.5 * Math.sin(T * 14));
    mix('hdZ', 0.16); mix('hdX', 0.12); mix('spZ', 0.05);
  } else if (type === 'shade') {
    // mano en la frente mirando a lo lejos, recorre el horizonte
    mix('shR', -2.1); mix('szR', -0.2); mix('syR', 0.9); mix('elR', -2.4); mix('wrR', 0.4); mix('fgR', -0.05);
    mix('hdX', -0.12); mix('hdY', 0.6 * Math.sin(T * 0.7) * dir); mix('spY', 0.22 * Math.sin(T * 0.7) * dir);
    mix('rootY', HIP - 0.005); mix('shL', 0.1); mix('szL', 0.14);
  } else if (type === 'armSwing') {
    // suelta los brazos balanceándolos adelante y atrás, con rebote de rodillas
    const sw = Math.sin(T * 4.2);
    mix('shL', -0.2 + 0.85 * sw); mix('shR', -0.2 + 0.85 * sw); mix('elL', -0.35); mix('elR', -0.35); mix('wrL', 0.3); mix('wrR', 0.3);
    const bo = 0.5 + 0.5 * Math.sin(T * 8.4);
    mix('rootY', HIP - 0.015 - 0.04 * bo); mix('knL', 0.1 + 0.12 * bo); mix('knR', 0.1 + 0.12 * bo); mix('thL', -0.06 * bo); mix('thR', -0.06 * bo);
    mix('fgL', 0.1); mix('fgR', 0.1);
  } else if (type === 'stepAdjust') {
    // reacomoda los pies: levanta uno, lo apoya, luego el otro
    const l1 = Math.sin(Math.PI * clamp(u / 0.4, 0, 1)), l2 = Math.sin(Math.PI * clamp((u - 0.45) / 0.4, 0, 1));
    q.rootSx += (0.05 * l1 - 0.05 * l2) * e; q.pelZ += (0.08 * l1 - 0.08 * l2) * e;
    q.thR -= 0.32 * l1 * e; q.knR += 0.65 * l1 * e; q.ftR += 0.25 * l1 * e; q.twR -= 0.15 * l1 * e;
    q.thL -= 0.28 * l2 * e; q.knL += 0.6 * l2 * e; q.ftL += 0.25 * l2 * e; q.twL += 0.15 * l2 * e;
  } else if (type === 'toeTap') {
    // golpea el suelo con la punta del pie, el talón queda apoyado
    const tap = Math.max(0, Math.sin(T * 9));
    mix('rootSx', 0.04); mix('pelZ', 0.06); mix('thR', -0.2); mix('knR', 0.28);
    q.ftR -= (0.15 + 0.4 * tap) * e; q.toR += 0.2 * tap * e;
  } else if (type === 'bounce') {
    // saltitos de boxeador calentando: rebota en puntas, cambia el peso y lleva la guardia arriba
    const hop = Math.abs(Math.sin(T * 5.6)), sw = Math.sin(T * 5.6);
    q.rootY = lerp(q.rootY, HIP - 0.08 + 0.05 * hop, e); q.rootSx += 0.03 * sw * e; q.pelZ += 0.04 * sw * e; q.spZ -= 0.03 * sw * e;
    q.knL = lerp(q.knL, 0.28 + 0.16 * (1 - hop), e); q.knR = lerp(q.knR, 0.28 + 0.16 * (1 - hop), e);
    q.ftL += 0.35 * e * (0.6 + 0.4 * hop); q.ftR += 0.35 * e * (0.6 + 0.4 * hop); q.toL -= 0.35 * e; q.toR -= 0.35 * e;
    mix('shL', -0.55 + 0.06 * Math.sin(T * 11)); mix('szL', 0.25); mix('elL', -2.1); mix('syL', -0.3);
    mix('shR', -0.75 + 0.06 * Math.sin(T * 11 + 1)); mix('szR', -0.25); mix('elR', -2.15); mix('syR', 0.3);
    mix('fgL', 1.25); mix('fgR', 1.25); mix('spX', 0.12); mix('hdX', 0.08); q.cvL += 0.04 * e; q.cvR += 0.04 * e;
    q.spY += 0.08 * Math.sin(T * 2.8) * e;
  } else if (type === 'meditate') {
    // medita de pie: rodillas suaves, espalda recta, manos juntas frente al pecho, respiración lenta; aparece una energía sutil
    mix('rootSx', 0); mix('pelZ', 0); mix('spZ', 0); mix('hdZ', 0); mix('rootY', HIP - 0.06);
    mix('abL', 0.03); mix('abR', -0.03); mix('knL', 0.16); mix('knR', 0.16); mix('thL', -0.05); mix('thR', -0.05);
    mix('spX', -0.03); mix('hdX', 0.2); mix('hdY', 0); mix('spY', 0);
    mix('shL', -0.5); mix('szL', 0.22); mix('syL', -0.95); mix('elL', -1.95); mix('wrL', -0.15); mix('fgL', 0);
    mix('shR', -0.5); mix('szR', -0.22); mix('syR', 0.95); mix('elR', -1.95); mix('wrR', -0.15); mix('fgR', 0);
    q.breath += 1.6 * Math.sin(T * 1.1) * e; q.shrug += 0.01 * Math.sin(T * 1.1) * e;
    AN.aura = Math.max(AN.aura || 0, e * smooth((T - 0.8) / 1.2) * 0.8);
  } else if (type === 'heelRaise') {
    // se para en puntas un par de veces, como activando las pantorrillas
    const up = Math.max(0, Math.sin(T * 4));
    q.rootY += 0.07 * up * e; q.ftL += 0.55 * up * e; q.ftR += 0.55 * up * e; q.toL -= 0.6 * up * e; q.toR -= 0.6 * up * e;
    q.knL = lerp(q.knL, 0.06, e * up); q.knR = lerp(q.knR, 0.06, e * up); q.shrug += 0.01 * up * e;
  }
}
// objeto más cercano con el que se puede interactuar: próximo orbe, bordes para trepar, vallas y muros
function groundDist() {                      // distancia al suelo en el punto donde va a caer
  const px = pl.pos.x + pl.vel.x * 0.15, pz = pl.pos.z + pl.vel.z * 0.15; let top = -2;
  for (const b of boxes) if (px + pl.r > b.min.x && px - pl.r < b.max.x && pz + pl.r > b.min.z && pz - pl.r < b.max.z && b.max.y <= pl.pos.y + 0.05 && b.max.y > top) top = b.max.y;
  return pl.pos.y - top;
}
function findLookTarget() {
  const hx = pl.pos.x, hy = pl.pos.y + 1.65, hz = pl.pos.z, fx = Math.sin(pl.face), fz = Math.cos(pl.face);
  let best = null, bd = 1e9;
  const consider = (x, y, z, bonus, maxD) => {
    const dx = x - hx, dz = z - hz, dy = y - hy, hd = Math.hypot(dx, dz), d = Math.hypot(hd, dy);
    if (d < 0.9 || d > maxD) return;
    const fwd = hd > 0.01 ? (dx * fx + dz * fz) / hd : 1;
    if (fwd < -0.3) return;                                        // no gira la cabeza hacia atrás
    const score = d * (1.45 - fwd * 0.45) - bonus;
    if (score < bd) { bd = score; best = { x, y, z, score }; }
  };
  const nx = ROUTE[run.next]; if (nx && !run.done) consider(nx.g.position.x, nx.g.position.y, nx.g.position.z, 3.5, 16);
  for (const P of PETS) { if (!P.inWorld) continue; const before = best; consider(P.pos.x, P.pos.y + 0.35, P.pos.z, 2.8 + (P.speed > 2 ? 1.5 : 0), 9); if (best !== before) best.pet = P; }   // las mascotas llaman su atención
  for (const b of boxes) {
    if (b.id === 0) continue;
    const rise = b.max.y - pl.pos.y, cx = clamp(hx, b.min.x, b.max.x), cz = clamp(hz, b.min.z, b.max.z);
    if (rise > 0.4 && rise < 3.6) consider(cx, b.max.y, cz, 0, 10);                 // borde o valla
    else if (rise >= 3.6) consider(cx, pl.pos.y + 1.7, cz, -1, 5);                  // muro para wall-run
  }
  return best;
}
function animate(dt, now) {
  updateGhosts(dt);
  AN.aura = (AN.aura || 0) * Math.exp(-dt * 3); updateAura(dt, now);
  { const gd = pl.ground ? 0 : Math.max(0, AN.gDist), sc = 1 + gd * 0.35;
    blob.position.set(pl.pos.x, pl.pos.y - gd + 0.015, pl.pos.z); blob.scale.set(sc, sc, sc); blob.material.opacity = 1 / (1 + gd * 1.2); }
  // escalones: al subir, el cuerpo no salta de golpe; además mira si viene un escalón adelante para levantar el pie
  if (pl.ground && AN.lastY !== undefined && pl.state !== 'climb') { const dy = pl.pos.y - AN.lastY; if (Math.abs(dy) > 0.04 && Math.abs(dy) < 0.55) AN.stepOff -= dy; }   // sube y baja escalones con suavidad
  AN.lastY = pl.pos.y; AN.stepOff = (AN.stepOff || 0) * Math.exp(-dt * 11);
  model.position.copy(pl.pos); model.position.y += AN.stepOff;
  { let up = 0; if (pl.ground && Math.hypot(pl.vel.x, pl.vel.z) > 0.5) { const fx = Math.sin(pl.face), fz = Math.cos(pl.face);
      for (const d of [0.45, 0.8]) { const px = pl.pos.x + fx * d, pz = pl.pos.z + fz * d;
        for (const b of boxes) if (b.id && px > b.min.x && px < b.max.x && pz > b.min.z && pz < b.max.z) { const h = b.max.y - pl.pos.y; if (h > 0.04 && h < 0.5) up = Math.max(up, h); } } }
    AN.stepUp = lerp(AN.stepUp || 0, up, 1 - Math.exp(-dt * 10)); }
  // borde adelante: mira el suelo antes de bajar y, si está quieto al borde de una caída, se balancea
  { let drop = 0; if (pl.ground) { const fx = Math.sin(pl.face), fz = Math.cos(pl.face);
      for (const d of [0.35, 0.7]) { const x = pl.pos.x + fx * d, z = pl.pos.z + fz * d; let h = 0;
        for (const b of boxes) if (b.id && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= pl.pos.y + 0.5 && b.max.y > h) h = b.max.y;
        if (pl.pos.y - h > 0.6) { drop = d < 0.5 ? 1 : Math.max(drop, 0.6); break; } } }
    AN.dropAhead = lerp(AN.dropAhead || 0, drop, 1 - Math.exp(-dt * 6)); }
  AN.stumT = Math.max(0, (AN.stumT || 0) - dt); AN.stumCd = (AN.stumCd || 0) - dt;
  const hs = Math.hypot(pl.vel.x, pl.vel.z), s = pl.state;
  if (s === 'slide' && AN.prevState !== 'slide') AN.slideSide = AN.staffInHand ? 1 : -AN.slideSide;
  AN.atkYaw = AN.atk && ATK[AN.atk.kind] && ATK[AN.atk.kind].yawSpin ? Math.PI * 2 * smooth((AN.atk.t / AN.atk.dur - 0.06) / 0.58) : 0;   // patada giratoria: vuelta completa
  if (s !== 'climb') AN.clYaw = 0;
  model.rotation.y = (AN.spinT > 0 ? Math.PI * 2 * (AN.spinTurns || 1) * smooth(AN.spinT) : 0) + AN.atkYaw + AN.clYaw + pl.face + spr('slYaw', s === 'slide' ? 0.85 * AN.slideSide * (1 - 0.6 * clamp(1 - (hs - 3.2) / Math.max(0.5, P.speed * 1.15 - 3.2), 0, 1)) : 0, 120, 20, dt);   // barrida de lado
  // sacar o guardar el bastón (por encima del hombro)
  const busy = s === 'climb' || s === 'wallclimb' || s === 'wallslide';
  const wantHand = !busy && AN.sitT === 0 && (AN.holdT > 0 || !!(AN.atk && AN.atk.set === 'staff'));
  if (AN.swapT === 0 && wantHand !== AN.staffInHand) { if (busy || s === 'slide') mountStaff(wantHand); else { AN.swapT = 1e-4; AN.swapTo = wantHand; AN.swapDur = wantHand ? 0.22 : 0.5; } }
  if (AN.swapT > 0) { const pv = AN.swapT; AN.swapT += dt / AN.swapDur; if (pv < 0.5 && AN.swapT >= 0.5) mountStaff(AN.swapTo); if (AN.swapT >= 1) AN.swapT = 0; }
  let dFace = pl.face - AN.prevFace; dFace = Math.atan2(Math.sin(dFace), Math.cos(dFace)); AN.prevFace = pl.face;
  const turn = dt > 0 ? dFace / dt : 0;
  AN.bank = lerp(AN.bank, pl.ground ? clamp(-turn * hs * 0.016, -0.4, 0.4) : 0, 1 - Math.exp(-dt * 8));
  AN.cutT = Math.max(0, (AN.cutT || 0) - dt);
  if (pl.ground && s === 'run' && hs > 3 && Math.abs(turn) > 4 && AN.cutT === 0) { AN.cutT = 0.3; AN.cutSide = Math.sign(turn); puff(pl.pos, 3, 0.4); }   // giro cerrado: planta el pie de afuera
  const acc = dt > 0 ? (hs - AN.prevHs) / dt : 0; AN.prevHs = hs;
  AN.acc = lerp(AN.acc, pl.ground ? clamp(acc * (acc < 0 ? 0.03 : 0.014), -0.42, 0.22) : 0, 1 - Math.exp(-dt * 6));   // al frenar se endereza y echa el cuerpo atrás
  AN.land = Math.max(0, AN.land - dt * 1.9); AN.stagT = Math.max(0, (AN.stagT || 0) - dt);
  AN.gDist = groundDist();
  AN.airT = (s === 'air' || (s === 'dodge' && pl.dodge.air)) ? (AN.airT || 0) + dt : 0;
  if (AN.flipT > 0) { AN.flipT += dt / (AN.flipDur || 0.6); if (AN.flipT >= 1 || s !== 'air') AN.flipT = 0; }
  if (AN.spinT > 0) { AN.spinT += dt / (AN.spinDur || 0.5); if (AN.spinT >= 1 || s !== 'air') AN.spinT = 0; }
  if (AN.sideT > 0) { AN.sideT += dt / (AN.sideDur || 0.6); if (AN.sideT >= 1 || s !== 'air') AN.sideT = 0; }
  if (AN.trk) { AN.trk.t += dt; if (AN.trk.t >= AN.trk.dur || s !== 'air') AN.trk = null; }
  const moving = s === 'run' || s === 'runcharge' || s === 'wallrun' || s === 'wallclimb' || (s === 'prejump' && hs > 0.5);
  { const thr = clamp(1.35 * Math.max(0.3, model.scale.x || 1) / 0.57, 1.2, 2.2);   // Tanda 3.5: caminar→trotar según el tamaño (para el niño chico 1,8 m/s ya es trote)
    AN.run = lerp(AN.run, (s === 'wallrun' || s === 'wallclimb') ? 1 : clamp((hs - thr) / Math.max(2.5, P.speed * 0.85 - thr), 0, 1), 1 - Math.exp(-dt * (self.HM_GAITK || 6))); }   // 16 dic 2026: HM_GAITK (52-marcha-viva) = qué tan rápido cambia de caminar a trotar y a correr

  // reposo: contador, cambios de peso, mirada, gestos y sentarse
  if (s === 'idle' && pl.ground) AN.idleT += dt; else { AN.idleT = 0; AN.fid = null; AN.nextFid = 2.5 + Math.random() * 1.5; }
  if (pl.wantMove) AN.idleT = 0;
  if (medPress) { medPress = false; if (s === 'idle' && pl.ground) { AN.medT = 0; AN.fid = null; } }
  if (AN.medT >= 0) { if (s !== 'idle' || pl.wantMove) { if (pl.wantMove && AN.medT > 0.8) AN.start = 1; AN.medT = -1; } else AN.medT += dt; }
  const sitting = AN.idleT > 22 && AN.medT < 0 && !pl.guard;
  if (sitting) { AN.rising = false; AN.sitT = Math.min(1, AN.sitT + dt / 1.8); }
  else if (AN.sitT > 0) { AN.rising = true; AN.sitT = Math.max(0, AN.sitT - dt / (pl.wantMove ? 0.32 : 0.55)); if (pl.wantMove) AN.start = 1; if (AN.sitT === 0) AN.rising = false; }
  AN.sit = AN.sitT;
  // arranque con impulso y cansancio después de correr mucho
  if (s === 'run' && (AN.prevState === 'idle' || AN.prevState === 'climb') && pl.wantMove) {
    const k = smooth(clamp((speedFor(pl.wantMag || 1) - 2.5) / Math.max(1, P.speed - 2.5), 0, 1));
    AN.start = Math.max(AN.start, k);                               // salida explosiva solo si va a correr
    if (k < 0.5) { AN.wstart = 1; AN.wside = AN.backLeg === 'L' ? 1 : -1; }   // al empezar a caminar: primero carga el peso en una pierna
  }
  AN.wstart = Math.max(0, (AN.wstart || 0) - dt * 3);
  AN.start = Math.max(0, AN.start - dt * 1.5);
  if (s === 'run' && AN.run > 0.8) AN.fat = Math.min(1, AN.fat + dt * 0.07); else AN.fat = Math.max(0, AN.fat - dt * (s === 'idle' ? 0.06 : 0.02));
  if (s === 'idle' && AN.prevState !== 'idle' && AN.fat > 0.55) AN.fid = { types: ['tired'], t: 0, dur: 2.2 + AN.fat * 2.5, dir: 1 };
  if (s === 'run') AN.runHs = Math.max(hs, (AN.runHs || 0) - dt * 6);
  if (s === 'idle' && (AN.prevState === 'run' || AN.prevState === 'skid') && (AN.runHs || 0) > 0.8) { AN.stopT = 0.5; AN.stopLeg = AN.backLeg || 'L'; AN.stopK = AN.prevState === 'skid' ? 0.6 : clamp(AN.runHs / 4, 0.4, 1); if (AN.prevState === 'run') pl.slowT = 0.18; }   // frena con pasos cortos
  AN.stopT = Math.max(0, (AN.stopT || 0) - dt);
  AN.prevState = s;
  // gestos sentado
  if (AN.sitT >= 1) { AN.sitFidT -= dt; if (AN.sitFidT <= 0) { const o = ['relax', 'hug', 'lookup', 'lean', 'legsOut', 'cross'].filter(x => x !== AN.sitFid); AN.sitFid = o[Math.floor(Math.random() * o.length)]; AN.sitFidT = 5 + Math.random() * 5; } }
  else if (AN.sitT === 0) AN.sitFid = 'relax';
  for (const k in AN.sitW) AN.sitW[k] = lerp(AN.sitW[k], k === AN.sitFid ? 1 : 0, 1 - Math.exp(-dt * 1.4));
  AN.wT -= dt; if (AN.wT <= 0) { AN.wSide *= -1; AN.wT = 3.5 + Math.random() * 3; }
  AN.w = lerp(AN.w, AN.wSide, 1 - Math.exp(-dt * 1.0));
  AN.lookT -= dt; if (AN.lookT <= 0) { AN.lookTgt = (Math.random() * 2 - 1) * 0.7; AN.lookXTgt = (Math.random() * 2 - 1) * 0.15; AN.lookT = 2 + Math.random() * 3; }
  AN.look = lerp(AN.look, AN.lookTgt, 1 - Math.exp(-dt * 1.6)); AN.lookX = lerp(AN.lookX, AN.lookXTgt, 1 - Math.exp(-dt * 1.6));
  if (s === 'idle' && AN.idleT < 19 && AN.medT < 0 && !pl.guard && !AN.fid && AN.idleT > AN.nextFid) {
    let types; do { types = FIDGETS[Math.floor(Math.random() * FIDGETS.length)]; }
    while (types.join() === AN.lastFid || (AN.staffInHand ? types.some(t => RHAND[t]) : types[0].startsWith('staff')));
    AN.lastFid = types.join();
    const hold = types.some(t => HOLD[t]);
    const long = types[0] === 'bounce' || types[0] === 'meditate';
    AN.fid = { types, t: 0, dur: long ? 6 + Math.random() * 3 : hold ? 4.5 + Math.random() * 2.5 : 3 + Math.random() * 0.8, dir: Math.random() < 0.5 ? -1 : 1 };
  }
  // mirada: busca el objeto interactivo más cercano
  AN.tgtT -= dt;
  if (AN.tgtT <= 0) {                                               // sostiene la mirada un rato y después busca otra cosa interesante
    const nt = findLookTarget(), same = nt && AN.target && Math.hypot(nt.x - AN.target.x, nt.z - AN.target.z) < 0.5;
    if (!AN.target || !nt || same || (AN.holdLook || 0) <= 0 || nt.score < AN.target.score - 2) { if (!same) AN.holdLook = 1.2 + Math.random() * 1.2; if (Math.random() < 0.5) AN.blinkT = Math.min(AN.blinkT || 1, 0.05); AN.target = nt; }
    AN.tgtT = 0.2;
  }
  AN.holdLook = (AN.holdLook || 0) - dt;
  if (AN.target && AN.target.pet) { const P = AN.target.pet; AN.target.x = P.pos.x; AN.target.y = P.pos.y + 0.35; AN.target.z = P.pos.z; }   // sigue a la mascota con la vista
  let lkY = 0, lkX = 0;
  if (AN.target) {
    const t = AN.target, dx = t.x - pl.pos.x, dz = t.z - pl.pos.z, dy = t.y - (pl.pos.y + 1.65);
    let yaw = Math.atan2(dx, dz) - pl.face; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    lkY = clamp(yaw, -1.2, 1.2); lkX = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.7, 0.55);
  }
  const lkK = 1 - Math.exp(-dt * 3.2);
  AN.lkY = lerp(AN.lkY, lkY, lkK); AN.lkX = lerp(AN.lkX, lkX, lkK); AN.lkOn = lerp(AN.lkOn, AN.target ? 1 : 0, lkK);
  if (AN.fid) { AN.fid.t += dt; if (AN.fid.t > AN.fid.dur) { AN.fid = null; AN.nextFid = AN.idleT + 1.5 + Math.random() * 2.5; } }

  const q = { rootY: HIP, rootX: 0, rootZ: AN.bank, rootSx: 0, rootSz: 0, pelY: 0, pelZ: 0, spX: 0.04, spY: 0, spZ: 0, hdX: 0, hdY: 0, hdZ: 0, shrug: 0, breath: 0,
    thL: 0, knL: 0.05, ftL: -0.05, thR: 0, knR: 0.05, ftR: -0.05,
    shL: 0.05, elL: -0.2, szL: 0.1, shR: 0.05, elR: -0.2, szR: -0.1,
    wrL: -0.12, wrR: -0.12, toL: 0, toR: 0, abL: 0.04, abR: -0.04, syL: 0, syR: 0, twL: 0.07, twR: -0.07, rlL: 0, rlR: 0, kvL: 0, kvR: 0, ptX: 0.05, fgL: 0.35, fgR: 0.35, cvL: 0, cvR: 0 };

  if (moving && s !== 'wallclimb') {
    // marcha con pies plantados: caminar (r=0) ↔ correr (r=1)
    const r = AN.run, wr = s === 'wallrun', jog = wr ? 0 : Math.sin(Math.PI * clamp((r - 0.12) / 0.66, 0, 1));   // trote: velocidad intermedia
    const fat = s === 'run' ? AN.fat : 0;
    const latW = pl.guard ? clamp(Math.abs(AN.mvL || 0) / Math.max(0.3, Math.hypot(AN.mvF === undefined ? 1 : AN.mvF, AN.mvL || 0)), 0, 1) : 0;   // en guardia, cuánto va de lado
    const m2 = !wr && marcha2(), stepLen = (m2 ? lerp(0.7, 2.2, r) : lerp(0.74, 2.35, r)) / ritmo(r) * (wr ? 1.35 : 1) * (1 - 0.04 * jog) * (1 - 0.12 * fat) * (1 - 0.12 * latW);   // de lado: pasos espaciados de combate   // cansado: zancada más corta   // pasos más largos = ritmo más pausado; el trote tiene pasos más cortos y rápidos
    const sp = Math.max(hs, 1.4);
    const KSC = Math.max(0.3, model.scale.x || 1);                // motor v1: el niño chico (fase Niño ×0,57) da pasos más cortos y más seguidos;
    AN.phase += dt * Math.PI * sp / (stepLen * KSC);              // antes la zancada era de adulto y el pie avanzaba solo el 57 % de lo que avanzaba el cuerpo (patinaba)
    const D = m2 ? lerp(0.6, 0.22, smooth(clamp(r * 1.6, 0, 1))) : lerp(0.6, 0.27, r) * (wr ? 0.8 : 1);               // fracción del ciclo con el pie en el suelo
    const S = hs * D * 2 * stepLen / sp;                           // recorrido del pie = lo que avanza el cuerpo (en la medida del muñeco: × KSC en el mundo)
    const H = lerp(0.16, 0.52, r) * clamp(hs / (3 * KSC / 0.57), 0.7, 1) * (wr ? 1.3 : 1) * (1 - 0.25 * latW) + 1.3 * (AN.stepUp || 0);   // levanta más el pie si viene un escalón; de lado, pies rasantes
    const zc = lerp(0.03, -0.09, r);
    const u = ((AN.phase / (Math.PI * 2)) % 1 + 1) % 1;
    const gL = gait(u, D, S, H, r, zc), gR = gait((u + 0.5) % 1, D, S, H, r, zc);
    let hip = HIP - 0.04 - 0.19 * r;                           // al correr baja el centro de gravedad
    // cada pie busca la altura del suelo donde pisa (escalones arriba y abajo)
    const fX = Math.sin(pl.face), fZ = Math.cos(pl.face), baseY = pl.pos.y + (AN.stepOff || 0);
    const footH = (g, side) => { const x = pl.pos.x + (fX * g.z + fZ * 0.09 * side) * KSC, z = pl.pos.z + (fZ * g.z - fX * 0.09 * side) * KSC; let h = 0;
      for (const b of boxes) if (b.id && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= pl.pos.y + 0.5 && b.max.y > h) h = b.max.y;
      return clamp(h - baseY, -0.5, 0.5); };
    gL.y += pl.ground ? footH(gL, 1) : 0; gR.y += pl.ground ? footH(gR, -1) : 0;
    for (const g of [gL, gR]) if (g.stance) hip = Math.min(hip, Math.sqrt(Math.pow((L1 + L2) * 0.985, 2) - g.z * g.z) + SOLE + Math.min(0, g.y));
    hip = Math.max(hip, HIP - 0.04 - lerp(0.07, 0.3, r));       // con zancada larga no hundir tanto la cadera
    if (pl.guard) hip -= 0.11;                                     // en guardia: rodillas flectadas, centro de gravedad bajo y firme
    for (const g of [gL, gR]) if (g.stance) hip -= lerp(0.012, 0.04, r) * Math.sin(Math.PI * g.t);   // la rodilla absorbe el peso al pisar
    if (!gL.stance && !gR.stance) hip += 0.03 * r + 0.035 * jog;    // fase de vuelo al correr; el trote rebota más
    hip += 0.025 * jog * Math.abs(Math.cos(AN.phase)) + 0.5 * (AN.stepUp || 0) * 0.3;
    AN.backLeg = gL.z < gR.z ? 'L' : 'R';
    q.rootY = hip + 0.04;
    // dirección del paso respecto a donde mira: adelante normal; de lado = pasos laterales; atrás = retrocede
    { const vf = pl.vel.x * Math.sin(pl.face) + pl.vel.z * Math.cos(pl.face), vl = pl.vel.x * Math.cos(pl.face) - pl.vel.z * Math.sin(pl.face), hv = Math.max(0.3, Math.hypot(vf, vl)), kk = 1 - Math.exp(-dt * 10);
      AN.mvF = lerp(AN.mvF === undefined ? 1 : AN.mvF, hs > 0.3 ? vf / hv : 1, kk); AN.mvL = lerp(AN.mvL || 0, hs > 0.3 ? vl / hv : 0, kk); }
    const mvn = Math.hypot(AN.mvF, AN.mvL) || 1, ca = AN.mvF / mvn, sa = AN.mvL / mvn;
    [q.thL, q.knL] = legIK(gL.z * ca, SOLE + gL.y - hip); q.ftL = -(q.thL + q.knL) + gL.pitch * ca;
    [q.thR, q.knR] = legIK(gR.z * ca, SOLE + gR.y - hip); q.ftR = -(q.thR + q.knR) + gR.pitch * ca;
    q.toL = gL.stance ? -Math.max(0, gL.pitch) * 1.2 : 0.15; q.toR = gR.stance ? -Math.max(0, gR.pitch) * 1.2 : 0.15;   // los dedos se doblan al despegar
    // piernas en 3D: la que va en el aire se abre y gira hacia afuera; la de apoyo rueda el tobillo y la rodilla se mete un poco
    const legX = (g, sd) => {
      const ph = Math.sin(Math.PI * g.t);
      return g.stance
        ? { ab: sd * (0.02 + 0.03 * ph * (1 - r)), tw: sd * (0.05 - 0.05 * ph), rl: sd * 0.14 * Math.exp(-g.t * 6) * lerp(0.5, 1, r), kv: -sd * 0.05 * ph }
        : { ab: sd * (0.03 + lerp(0.05, 0.03, r) * ph), tw: sd * (0.07 + 0.08 * ph), rl: -sd * 0.08 * ph, kv: sd * 0.03 * ph };
    };
    const xL = legX(gL, 1), xR = legX(gR, -1);
    q.abL = xL.ab; q.twL = xL.tw; q.rlL = xL.rl; q.kvL = xL.kv; q.abR = xR.ab; q.twR = xR.tw; q.rlR = xR.rl; q.kvR = xR.kv;
    // pasos laterales: el pie que se abre va hacia afuera; el que se junta solo se acerca, nunca cruza al otro
    { const aL = Math.atan2(gL.z * sa, 0.85), aR = Math.atan2(gR.z * sa, 0.85);
      q.abL += aL > 0 ? aL * 1.15 : aL * 0.3; q.abR += aR < 0 ? aR * 1.15 : aR * 0.3;
      q.abL += 0.14 * latW; q.abR -= 0.14 * latW;                   // en guardia, base un poco más ancha
      q.twL += 0.12 * latW; q.twR -= 0.12 * latW;
      if (latW > 0.05) { const mx = lerp(0.62, 0.5, latW); q.abL = Math.min(q.abL, mx); q.abR = Math.max(q.abR, -mx); } }   // tope para que la zancada lateral no se abra de más                 // puntas algo hacia afuera, como un peleador
    q.abL -= 0.05 * r * (1 - latW); q.abR += 0.05 * r * (1 - latW);                          // corriendo los pies caen casi en línea; caminando, base más ancha   // pasos laterales: la pierna se abre hacia el lado
    q.pelY_extra = 0.3 * sa;
    q.ptX = lerp(0.05, 0.17, r);                                   // al correr la pelvis se inclina adelante
    const half = Math.max(S / 2, 0.05);
    const zLn = clamp((gL.z - zc) / half, -1, 1), zRn = clamp((gR.z - zc) / half, -1, 1);
    const uA = (u - lerp(0.05, 0.025, r) + 1) % 1, gLa = gait(uA, D, S, H, r, zc), gRa = gait((uA + 0.5) % 1, D, S, H, r, zc);   // Tanda 3.5: el brazo llega un poco después que la pierna
    const zLa = clamp((gLa.z - zc) / half, -1, 1), zRa = clamp((gRa.z - zc) / half, -1, 1);
    const armA = lerp(0.5, 1.0, r) * clamp(S / 0.8, 0.5, 1.1) * (1 + 1.2 * AN.start), elB = lerp(0.45, 1.45, smooth(clamp(r * 1.6, 0, 1))) + 0.3 * AN.start + 0.12 * jog;   // péndulo amplio desde el hombro, codo cerca de 90°
    const armC = -0.12 * r;                                        // corriendo, el arco del brazo se corre adelante (el torso ya va inclinado)
    q.shL = -zRa * armA + armC; q.shR = -zLa * armA + armC;        // brazo contrario a la pierna
    const bkF = lerp(0.75, 0.62, r);
    if (q.shL > 0) q.shL *= bkF; if (q.shR > 0) q.shR *= bkF;      // hacia atrás el codo no pasa mucho de la espalda
    const fwdL = Math.max(0, -q.shL) / Math.max(armA, 0.01), fwdR = Math.max(0, -q.shR) / Math.max(armA, 0.01);
    const bkL = Math.max(0, q.shL) / Math.max(armA, 0.01), bkR = Math.max(0, q.shR) / Math.max(armA, 0.01);
    q.elL = -(elB + 0.35 * r * fwdL - 0.15 * r * bkL); q.elR = -(elB + 0.35 * r * fwdR - 0.15 * r * bkR);   // el codo se cierra un poco adelante y se abre un poco atrás
    { const wW = 1 - smooth(clamp(r * 2.2, 0, 1));                       // Tanda 3.5 caminar (referencia): adelante el codo ~35°, atrás casi recto
      q.elL = lerp(q.elL, -(0.14 + 0.55 * fwdL), wW); q.elR = lerp(q.elR, -(0.14 + 0.55 * fwdR), wW);
      q.szL = lerp(q.szL, 0.07 - 0.06 * fwdL + 0.03 * bkL, wW); q.szR = lerp(q.szR, -(0.07 - 0.06 * fwdR + 0.03 * bkR), wW); q.fgL = lerp(q.fgL, 0.4, wW); q.fgR = lerp(q.fgR, 0.4, wW); }
    q.szL = lerp(0.08, 0.12, r) - 0.1 * r * fwdL + 0.04 * bkL; q.szR = -(lerp(0.08, 0.12, r) - 0.1 * r * fwdR + 0.04 * bkR);   // las manos dibujan un óvalo: adentro al ir adelante, afuera al ir atrás
    q.syL = -0.1 * r * fwdL; q.syR = 0.1 * r * fwdR;
    q.pelY = -0.5 * (zLn - zRn) * lerp(0.1, 0.17, r);             // la cadera acompaña a la pierna
    q.pelY += q.pelY_extra || 0;
    q.spY = -q.pelY * 1.4;                                         // el pecho gira al revés
    const swL = gL.stance ? 0 : Math.sin(Math.PI * gL.t), swR = gR.stance ? 0 : Math.sin(Math.PI * gR.t);
    q.pelZ = (swR - swL) * lerp(0.07, 0.04, r);                    // cae la cadera del lado de la pierna en el aire
    q.spZ = -q.pelZ * 0.6;
    const stL = gL.stance ? Math.sin(Math.PI * gL.t) : 0, stR = gR.stance ? Math.sin(Math.PI * gR.t) : 0;
    q.spY *= lerp(1.0, 2.1, r * r);                                    // torsión marcada: un hombro adelante y el otro atrás, opuestos a la cadera
    q.spZ += (stL - stR) * lerp(0.05, 0.02, r);                    // el torso se ladea sobre la pierna de apoyo
    q.cvL = 0.08 * fwdL * lerp(0.15, 1, r) - 0.03 * stL; q.cvR = 0.08 * fwdR * lerp(0.15, 1, r) - 0.03 * stR;   // el hombro sube con el brazo que va adelante
    q.hdZ = -q.spZ * 0.5;                                          // la cabeza se mantiene nivelada
    q.breath = Math.sin(AN.phase) * 0.6 * r;
    q.rootSx = (stL - stR) * lerp(0.03, 0.012, r);                 // vaivén lateral: la cadera dibuja un ocho con el rebote
    q.spX = lerp(0.02, 0.74, r) * clamp(hs / 4, 0.4, 1) * (1 - 0.35 * jog) + AN.acc + 0.9 * AN.start;   // carrera inclinada; trote más erguido
    // salida explosiva: se hunde, se inclina y empuja
    q.rootY -= 0.26 * AN.start * AN.start; q.knL += 0.6 * AN.start; q.knR += 0.6 * AN.start; q.thL -= 0.3 * AN.start; q.thR -= 0.3 * AN.start;
    q.wrL = 0.05 + 0.15 * r + 0.25 * zRa; q.wrR = 0.05 + 0.15 * r + 0.25 * zLa; q.fgL = q.fgR = lerp(0.45, 1.15, r);   // la muñeca acompaña el vaivén
    if (m2) natGait(q, { u, r, D, S, stepLen, zc, ca, KSC, footH, start: AN.start, acc: AN.acc, hs });   // Marcha natural (23 nov 2026): reemplaza la marcha anterior (sigue en self.HM_MARCHA = 1)
    if (fat > 0) {                                                    // cansancio: hombros sueltos, brazos más bajos, cabeza algo caída y respiración agitada
      q.shL *= 1 - 0.25 * fat; q.shR *= 1 - 0.25 * fat; q.elL += 0.3 * fat; q.elR += 0.3 * fat; q.fgL -= 0.5 * fat; q.fgR -= 0.5 * fat;
      q.hdX += 0.12 * fat; q.spX += 0.06 * fat; q.shrug -= 0.01 * fat; q.breath = Math.sin(now * 7) * 1.8 * fat;
    }
    // curva continua: inclinado hacia adentro, los pies cruzan un poco hacia el centro y la cabeza mira la salida de la curva
    { const bk = AN.bank / 0.4 * (1 - latW); q.abL -= 0.12 * bk; q.abR -= 0.12 * bk; q.hdY += clamp(turn * 0.06, -0.3, 0.3); q.spZ -= 0.08 * bk; }
    // variedad en carreras largas: mira hacia atrás, se acomoda la faja o suelta los hombros
    if (s === 'run' && r > 0.6) { AN.runT = (AN.runT || 0) + dt; if (!AN.runVar && AN.runT > (AN.runNext || 7)) { AN.runVar = { type: ['look', 'sash', 'loose'][Math.floor(Math.random() * 3)], t: 0, dir: Math.random() < 0.5 ? -1 : 1 }; AN.runT = 0; AN.runNext = 6 + Math.random() * 5; } }
    else AN.runT = 0;
    if (AN.runVar) {
      const V = AN.runVar; V.t += dt; const dur = V.type === 'loose' ? 0.8 : 0.9, e = Math.sin(Math.PI * clamp(V.t / dur, 0, 1));
      if (V.type === 'look') { q.hdY += 0.95 * V.dir * e; q.spY += 0.25 * V.dir * e; }
      else if (V.type === 'sash') { q.shR = lerp(q.shR, 0.15, e); q.szR = lerp(q.szR, -0.05, e); q.syR = lerp(q.syR, 0.9, e); q.elR = lerp(q.elR, -1.6, e); q.hdX += 0.2 * e; }
      else { const sh = Math.sin(V.t * 26) * e; q.shL += 0.25 * sh; q.shR -= 0.25 * sh; q.wrL += 0.5 * sh; q.wrR -= 0.5 * sh; q.shrug += 0.02 * e; }
      if (V.t > dur || s !== 'run') AN.runVar = null;
    }
    const lkW = lerp(0.95, 0.45, r);                                 // caminando mira alrededor con más libertad
    q.hdX = -q.spX * 0.75 + Math.min(AN.lkX * lerp(0.6, 0.4, r) * AN.lkOn, 0.1) * (1 - 0.6 * Math.max(AN.dropAhead || 0, Math.min(1, (AN.stepUp || 0) * 3))) + 0.04 * Math.sin(2 * AN.phase) * (1 - r) + 0.3 * (AN.dropAhead || 0) + 0.25 * Math.min(1, (AN.stepUp || 0) * 3);   // mira el suelo antes de un escalón o un borde q.hdY = clamp(turn * 0.08 + AN.lkY * lkW * AN.lkOn, -0.85, 0.85) - 0.6 * q.spY;
    q.spY += AN.lkY * 0.15 * (1 - r) * AN.lkOn;                     // el torso acompaña la mirada al caminar
    { const br = Math.sin(now * lerp(2.2, 4.5, r)); q.shrug += 0.009 * br * (1 - 0.5 * r); q.cvL += 0.02 * br * (1 - r); q.cvR += 0.02 * br * (1 - r); q.breath = Math.max(q.breath, br * lerp(0.8, 1.4, r)); }  // mira la curva y lo que viene; el cuello compensa la torsión
    if (AN.wstart > 0) { const w = Math.sin(Math.PI * (1 - AN.wstart)); q.rootSx += 0.035 * AN.wside * w; q.pelZ += 0.05 * AN.wside * w; q.spX += 0.06 * w; }   // primer paso: traslada el peso antes de avanzar
    // giro cerrado: el pie de afuera se planta, el cuerpo baja y se inclina hacia adentro, la cabeza mira la nueva dirección
    if (AN.cutT > 0) {
      const w = Math.sin(Math.PI * (1 - AN.cutT / 0.3)), sd = AN.cutSide;       // sd > 0: gira a la izquierda
      q.rootY -= 0.09 * w; q.rootZ -= 0.25 * sd * w; q.spY += 0.28 * sd * w; q.hdY += 0.35 * sd * w; q.pelY -= 0.12 * sd * w;
      if (sd > 0) { q.abR -= 0.35 * w; q.knR += 0.3 * w; q.knL += 0.25 * w; q.szR -= 0.4 * w; }
      else { q.abL += 0.35 * w; q.knL += 0.3 * w; q.knR += 0.25 * w; q.szL += 0.4 * w; }
    }
    // polvo en cada pisada al correr
    [gL, gR].forEach((g, i) => {
      if (g.stance && !AN.stance[i]) {
        // pisar mal un borde: si el pie cae justo sobre un cambio de altura, trastabilla y se recupera
        if (pl.ground && hs > 2.2 && AN.stumCd <= 0 && s === 'run') {
          const fx2 = Math.sin(pl.face), fz2 = Math.cos(pl.face), sd2 = i === 0 ? 0.09 : -0.09, x0 = pl.pos.x + (fx2 * g.z + fz2 * sd2) * KSC, z0 = pl.pos.z + (fz2 * g.z - fx2 * sd2) * KSC;
          const hAt = (x, z) => { let h = 0; for (const b of boxes) if (b.id && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= pl.pos.y + 0.5 && b.max.y > h) h = b.max.y; return h; };
          const ha = hAt(x0 + fx2 * 0.1, z0 + fz2 * 0.1), hb = hAt(x0 - fx2 * 0.1, z0 - fz2 * 0.1);
          if (Math.abs(ha - hb) > 0.15 && Math.random() < 0.55) { AN.stumT = 0.45; AN.stumLeg = i; AN.stumCd = 1.6; pl.vel.x *= 0.82; pl.vel.z *= 0.82; }
        }
        const sx = Math.sin(pl.face), cz = Math.cos(pl.face), side = i === 0 ? 0.1 : -0.1;
        if (s === 'run' && r > 0.5) puff(new V3(pl.pos.x + (sx * g.z + cz * side) * KSC, pl.pos.y, pl.pos.z + (cz * g.z - sx * side) * KSC), 1, 0.1);
        // peso: cada pisada sacude el torso, la cabeza y los hombros, y la cadera se hunde
        const kI = lerp(0.35, 1, r);
        if (pl.ground) sfx('step', (0.05 + 0.13 * r) * (s === 'wallrun' ? 0.7 : 1));
        if (SPR.s3x) { SPR.s3x.v += 1.1 * kI; SPR.s2x.v += 0.6 * kI; SPR.rootY.v -= 0.45 * kI; SPR.hdX.v -= 0.5 * kI; }
        if (SPR.cvL) { SPR.cvL.v -= 0.5 * kI; SPR.cvR.v -= 0.5 * kI; }
        if (SPR.shL) { SPR.shL.v += (i === 0 ? 0.3 : -0.3) * kI; SPR.shR.v += (i === 0 ? -0.3 : 0.3) * kI; }
      }
      AN.stance[i] = g.stance;
    });
    if (s === 'wallrun') {
      const side = -(pl.wallN.x * Math.cos(pl.face) - pl.wallN.z * Math.sin(pl.face));
      q.rootZ = side * 0.4; q.spZ = -side * 0.14; q.hdZ = -side * 0.2; q.hdY += side * 0.1;   // los pies en la pared, el cuerpo bien separado          // el cuerpo se separa de la pared, los pies quedan hacia ella
      const touch = Math.sin(AN.phase) * 0.12;                                     // la mano se desliza con cada paso
      q.spX += 0.12; q.hdX -= 0.05; q.cvL += 0.05; q.cvR += 0.05; q.shrug += 0.01;   // esfuerzo: hombros arriba y torso adelante
      if (side > 0) { q.shL = -0.45 + touch; q.szL = 1.45; q.elL = -0.3; q.syL = -0.3; q.wrL = -0.9; q.fgL = -0.25; q.szR -= 0.35; q.abL += 0.12; }
      else { q.shR = -0.45 + touch; q.szR = -1.45; q.elR = -0.3; q.syR = 0.3; q.wrR = -0.9; q.fgR = -0.25; q.szL += 0.35; q.abR -= 0.12; }
      if (Math.random() < 0.25) puff(pl.pos.clone().addScaledVector(pl.wallN, -0.32).setY(pl.pos.y + 1.3), 1, 0.08);
    }
  } else if (s === 'wallclimb') {
    AN.phase += dt * 11; const sw = Math.sin(AN.phase);
    q.thL = -0.9 + sw * 0.5; q.knL = 1.2 - sw * 0.4; q.thR = -0.9 - sw * 0.5; q.knR = 1.2 + sw * 0.4;
    q.shL = -2.6 + sw * 0.35; q.shR = -2.6 - sw * 0.35; q.elL = q.elR = -0.35; q.spX = -0.05; q.hdX = -0.35;
  } else if (s === 'skid') {
    const k = clamp(hs / 8, 0, 1), hipS = HIP - 0.04 - 0.24 - 0.08 * k;
    q.rootY = hipS + 0.04; q.rootZ = 0.08 * k;
    [q.thL, q.knL] = legIK(0.75 * k + 0.25, SOLE - hipS); q.ftL = -(q.thL + q.knL) - 0.45; q.toL = 0;   // pie adelante, talón clavado
    [q.thR, q.knR] = legIK(-0.32, SOLE - hipS); q.ftR = -(q.thR + q.knR) + 0.35; q.toR = -0.5;
    q.abL = 0.12; q.abR = -0.14;
    q.spX = -0.18 - 0.28 * k; q.hdX = 0.4 * k + 0.1;
    q.shL = -1.3; q.shR = -0.7; q.elL = -0.6; q.elR = -1.1; q.szL = 0.85; q.szR = -0.7; q.wrL = 0.4; q.wrR = 0.3;
    q.pelY = -0.22; q.spY = 0.3; q.spZ = -0.08;
  } else if (s === 'air') {
    // vuelo ágil: despega, recoge las piernas en la cima, las estira al caer y las prepara para posarse suave
    const vy = pl.vel.y, gd = AN.gDist;
    if (AN.airT <= dt * 1.5) { AN.fallS = 0; AN.reachS = 0; AN.lead = AN.backLeg === 'L' ? -1 : 1; }   // pie que tocará primero
    AN.fallS = lerp(AN.fallS || 0, smooth(clamp(-vy / 7, 0, 1)), 1 - Math.exp(-dt * 7));                    // fases que se funden, sin saltos de pose
    const lg = AN.airStyle === 'long', rd = Math.max(lg ? 3.4 : 2.6, -vy * (lg ? 0.5 : 0.26));   // más rápido cae, antes empieza a buscar el suelo
    AN.reachS = lerp(AN.reachS || 0, vy < 0 ? smooth(clamp((rd - gd) / (rd * (lg ? 0.9 : 0.78)), 0, 1)) : 0, 1 - Math.exp(-dt * (lg ? 6 : 8)));
    const fall = AN.fallS, reach = AN.reachS, apex = 1 - smooth(clamp(Math.abs(vy) / 4, 0, 1));
    const P1 = AN.airStyle === 'leap'
      ? { thL: -1.3, knL: 0.3, ftL: 0.5, thR: 0.6, knR: 1.1, ftR: 0.6, shL: 0.5, shR: -1.5, elL: -0.4, elR: -0.6, szL: 0.5, szR: -0.35, spX: 0.12, hdX: -0.15 }   // zancada en el aire
      : { thL: -1.6, knL: 2.15, ftL: 0.45, thR: -1.4, knR: 2.25, ftR: 0.5, shL: -0.7, shR: -0.7, elL: -1.1, elR: -1.1, szL: 0.45, szR: -0.45, spX: 0.38, hdX: -0.25 }; // recogido
    const P2 = { thL: -0.3, knL: 0.15, ftL: 0.65, thR: 0.05, knR: 0.35, ftR: 0.7, shL: -0.35, shR: -0.2, elL: -0.35, elR: -0.4, szL: 1.15, szR: -1.05, spX: -0.04, hdX: 0.15 };   // estirado, brazos abiertos
    const P3 = { thL: -0.45, knL: 0.35, ftL: 0.3, thR: -0.3, knR: 0.3, ftR: 0.35, shL: -0.7, shR: -0.6, elL: -0.45, elR: -0.45, szL: 0.85, szR: -0.8, spX: 0.05, hdX: 0.4 };   // piernas estiradas hacia el suelo, brazos abiertos    // listo para posarse
    for (const k in P1) q[k] = lerp(lerp(P1[k], P2[k], fall), P3[k], reach);
    q.spX -= 0.12 * apex * (1 - reach); q.shrug += 0.02 * apex; q.cvL = q.cvR = 0.1 * apex + 0.06 * (1 - fall);   // en la cima abre el pecho y sube los hombros
    q.spY = 0.12 * Math.sin(now * 3.1) * (1 - reach); q.pelY = -q.spY * 0.5;
    const wv = Math.sin(now * 4.2) * (0.3 * fall + 0.12) * (1 - reach);          // brazos que equilibran en el aire
    q.shL += wv; q.shR -= wv * 0.8; q.szL += 0.15 * Math.cos(now * 4.2) * fall; q.szR -= 0.15 * Math.cos(now * 4.2 + 0.6) * fall;
    q.toL = q.toR = 0.25 * (1 - reach); q.wrL = q.wrR = 0.3 + 0.2 * Math.sin(now * 4.2 + 1); q.fgL = q.fgR = 0.1;
    q.abL = 0.06 + 0.1 * fall; q.abR = -0.06 - 0.1 * fall; q.ptX = 0.1 - 0.12 * fall;
    // en caídas largas pedalea suave en el aire, piernas y brazos en contrafase
    const cy = smooth((AN.airT - 0.45) / 0.3) * clamp((gd - 2) / 2, 0, 1) * (1 - reach);
    if (cy > 0) {
      AN.airPh = (AN.airPh || 0) + dt * 6.5; const a = Math.sin(AN.airPh), c2 = Math.cos(AN.airPh);
      q.thL += 0.35 * cy * a; q.thR -= 0.35 * cy * a; q.knL += 0.45 * cy * Math.max(0, c2); q.knR += 0.45 * cy * Math.max(0, -c2);
      q.shL -= 0.3 * cy * a; q.shR += 0.3 * cy * a; q.twL = 0.07 + 0.08 * cy * a; q.twR = -0.07 + 0.08 * cy * a;
    }
    // comprime el cuerpo: acerca las rodillas al pecho y junta los brazos, después se abre para caer
    const cmp = smooth((AN.airT - 0.08) / 0.22) * (1 - smooth(fall * 1.4 - 0.3)) * (1 - reach) * (AN.flipT > 0 || AN.airStyle === 'long' ? 0 : 1);
    const TU = { thL: -1.95, knL: 2.4, thR: -1.85, knR: 2.45, ftL: 0.45, ftR: 0.45, spX: 0.45, hdX: -0.15, shL: -0.75, shR: -0.75, elL: -1.5, elR: -1.5,
      szL: 0.15, szR: -0.15, abL: 0.08, abR: -0.08, fgL: 1.1, fgR: 1.1, cvL: 0.06, cvR: 0.06 };
    for (const k in TU) q[k] = lerp(q[k], TU[k], cmp * (AN.airStyle === 'leap' ? 0.75 : 1));
    const jw = Math.sin(now * 5.5), jw2 = Math.cos(now * 4.1), live = (1 - reach) * (AN.airStyle === 'long' ? 0.3 : 1);
    q.thL += 0.22 * jw * live; q.thR -= 0.22 * jw * live; q.knL += 0.15 * jw2 * live; q.knR -= 0.15 * jw2 * live;   // piernas que se acomodan en el aire
    q.shL -= 0.25 * jw * live; q.shR += 0.25 * jw * live; q.elL -= 0.15 * jw2 * live; q.elR += 0.15 * jw2 * live;
    q.spY += 0.1 * jw * live; q.spZ += 0.05 * jw2 * live; q.rootX = 0.16 * cmp;
    if (AN.airStyle === 'long') {
      // salto largo: pedalea con las piernas y rema con los brazos hacia adelante, y al final estira las dos piernas al frente
      const w = smooth((AN.airT - 0.12) / 0.2) * (1 - reach);
      AN.lph = (AN.lph || 0) + dt * 4.5; const a = Math.sin(AN.lph), c2 = Math.cos(AN.lph);
      const LJ = { thL: -1.85 - 0.18 * a, knL: 1.5 + 0.15 * c2, thR: -1.75 + 0.18 * a, knR: 1.45 - 0.15 * c2, ftL: -0.25, ftR: -0.25, toL: -0.2, toR: -0.2,   // compacto: rodillas al pecho, pies al frente
        shL: -1.15 - 0.35 * a, shR: -1.15 + 0.35 * a, elL: -0.6, elR: -0.6, szL: 0.25, szR: -0.25, spX: 0.38 + 0.04 * c2, hdX: -0.35, spY: 0.08 * a, pelY: -0.05 * a, cvL: 0.06, cvR: 0.06 };
      for (const k in LJ) q[k] = lerp(q[k], LJ[k], w);
      // aterrizaje de experto: mira el suelo, estira la pierna que llega primero con la punta del pie abajo,
      // la otra queda recogida un poco atrás y los brazos se abren para equilibrar
      let LL = { thL: -0.6, knL: 0.22, ftL: 0.8, toL: -0.15, abL: 0.05, thR: 0.12, knR: 1.0, ftR: 0.6, toR: -0.1, abR: -0.08,
        shL: -0.55, shR: -1.0, elL: -0.55, elR: -0.75, szL: 0.8, szR: -0.6, spX: 0.24, hdX: 0.38, spY: -0.1, pelY: 0.08 };
      if ((AN.lead || 1) < 0) LL = mirrorPose(LL);
      const rr = Math.max(smooth(reach), 0.45 * smooth(clamp(-vy / 6, 0, 1)));   // apenas empieza a bajar ya se va preparando
      for (const k in LL) q[k] = lerp(q[k], LL[k], rr);
    }
    const tk = 1 - smooth(AN.airT / 0.3);                          // impulso de despegue (más largo = más suave)
    if (tk > 0) {
      q.shL = lerp(q.shL, -1.9, tk); q.shR = lerp(q.shR, -1.6, tk); q.elL = lerp(q.elL, -0.4, tk); q.elR = lerp(q.elR, -0.5, tk);
      q.thL = lerp(q.thL, -1.35, tk); q.knL = lerp(q.knL, 1.9, tk); q.thR = lerp(q.thR, 0.4, tk); q.knR = lerp(q.knR, 0.15, tk); q.ftR = lerp(q.ftR, 0.7, tk);
      q.spX = lerp(q.spX, 0.05, tk); q.hdX = lerp(q.hdX, -0.2, tk);
    }
    if (AN.spinT > 0) {                                           // giro: brazos al pecho y piernas juntas mientras rota
      const e = Math.sin(Math.PI * AN.spinT);
      const G = { shL: -0.4, shR: -0.4, elL: -2.1, elR: -2.1, szL: 0.1, szR: -0.1, syL: -0.5, syR: 0.5, thL: -0.3, knL: 0.4, thR: -0.25, knR: 0.35, abL: 0, abR: 0, spX: 0.05, hdX: 0.1 };
      for (const k in G) q[k] = lerp(q[k], G[k], e);
    }
    if (AN.flipT > 0) {                                           // voltereta: se recoge, gira y se abre para caer
      const u = AN.flipT, tuck = Math.sin(Math.PI * Math.min(1, u * 1.15));
      const F = { thL: -2.05, knL: 2.45, thR: -1.95, knR: 2.5, ftL: 0.4, ftR: 0.4, spX: 0.65, hdX: 0.5, shL: -1.35, shR: -1.35, elL: -1.5, elR: -1.5, szL: 0.25, szR: -0.25, fgL: 1.1, fgR: 1.1 };
      for (const k in F) q[k] = lerp(q[k], F[k], tuck);
      q.rootX = Math.PI * 2 * smooth(u);
    }
    if (AN.sideT > 0) {                                           // mortal lateral o rueda: gira hacia el costado
      const u = AN.sideT, tk = Math.sin(Math.PI * Math.min(1, u * 1.1));
      const SF = AN.cart ? { thL: -2.0, knL: 2.4, thR: -1.9, knR: 2.45, abL: 0.12, abR: -0.12, ftL: 0.5, ftR: 0.5, shL: -1.0, shR: -1.0, elL: -1.7, elR: -1.7, szL: 0.35, szR: -0.35, spX: 0.5, hdX: 0.25, fgL: 1.2, fgR: 1.2 }   // sideflip: rodillas al pecho, se abraza las piernas
        : { thL: -1.9, knL: 2.3, thR: -1.8, knR: 2.35, shL: -0.9, shR: -0.9, elL: -1.6, elR: -1.6, szL: 0.5, szR: -0.5, spX: 0.45, hdX: 0.2 };
      for (const k in SF) q[k] = lerp(q[k], SF[k], tk);
      q.rootZ = AN.sideDir * Math.PI * 2 * smooth(u);
    }
    if (AN.trk) {                                                 // split en el aire o mariposa (cuerpo casi horizontal girando)
      const e = Math.sin(Math.PI * clamp(AN.trk.t / AN.trk.dur, 0, 1));
      const TP = AN.trk.kind === 'split' ? { thL: -0.55, knL: 0.08, thR: -0.55, knR: 0.08, abL: 1.25, abR: -1.25, ftL: 0.7, ftR: 0.7, toL: -0.3, toR: -0.3, shL: -0.6, shR: -0.6, szL: 1.2, szR: -1.2, elL: -0.1, elR: -0.1, spX: 0.25, hdX: -0.1, fgL: 0.1, fgR: 0.1 }
        : { rootX: 1.05, thL: -0.25, knL: 0.15, thR: 0.75, knR: 0.35, abL: 0.35, abR: -0.35, ftL: 0.6, ftR: 0.6, shL: -0.2, shR: -0.2, szL: 1.4, szR: -1.4, elL: -0.2, elR: -0.2, spX: -0.1, hdX: -0.6, fgL: 0.1, fgR: 0.1 };
      for (const k in TP) q[k] = lerp(q[k], TP[k], e);
    }
  } else if (s === 'wallslide') {
    q.shL = -2.4; q.shR = -2.1; q.elL = -0.4; q.elR = -0.5;
    q.thL = -0.7; q.knL = 1.0; q.thR = 0.05; q.knR = 0.35; q.spX = -0.05; q.hdX = -0.3;
  } else if (s === 'slide') {
    // barrida de lado: cuerpo girado, pierna de adelante estirada, la otra recogida debajo,
    // una mano roza el suelo y el otro brazo arriba para equilibrar; la cabeza mira hacia donde va
    const SL = { rootY: 0.3 + Math.sin(now * 38) * 0.005, rootX: -0.58, rootZ: -0.6, spX: 0.35, spY: -0.4, spZ: 0.18, hdX: 0.15, hdY: -0.85, hdZ: 0.1, pelY: 0, pelZ: 0, ptX: 0.1,
      thR: -0.95 - 0.35 * (1 - smooth(pl.t / 0.2)), knR: 0.25, ftR: -0.3, abR: -0.55, twR: -0.2, toR: -0.2,   // patada de entrada y talón que roza
      thL: -0.15, knL: 2.25, ftL: 0.45, abL: 0.25, twL: 0.55, toL: 0,
      shL: 0.2, szL: 1.05, elL: -0.1, wrL: 0.7, fgL: -0.25, syL: 0,
      shR: -1.45, szR: -0.6, elR: -0.55, fgR: 0.3, syR: 0, wrR: 0.1 };
    const NEG = { rootZ: 1, spY: 1, spZ: 1, hdY: 1, hdZ: 1, pelY: 1, pelZ: 1 };
    const sd = AN.slideSide;
    for (const k in SL) {
      if (sd > 0) { q[k] = SL[k]; continue; }
      const last = k[k.length - 1], base = k.slice(0, -1);
      if ((last === 'L' || last === 'R') && /^(th|kn|ft|ab|tw|to|sh|sz|el|wr|fg|sy)$/.test(base)) {
        const o = base + (last === 'L' ? 'R' : 'L'), flip = /^(ab|tw|sz|sy)$/.test(base) ? -1 : 1;
        q[o] = SL[k] * flip;
      } else q[k] = NEG[k] ? -SL[k] : SL[k];
    }
    const sw = Math.sin(now * 7), sw2 = Math.cos(now * 5.3);
    q.spY += 0.07 * sw * sd; q.spX += 0.05 * sw2; q.hdZ += 0.04 * sw;                 // el torso se acomoda mientras desliza
    if (sd > 0) { q.shR += 0.18 * sw; q.szR -= 0.12 * sw2; q.cvL = 0.12; q.wrL += 0.15 * sw2; }   // brazo libre equilibra; hombro de apoyo empuja
    else { q.shL += 0.18 * sw; q.szL += 0.12 * sw2; q.cvR = 0.12; q.wrR += 0.15 * sw2; }
    q.knR += 0.08 * Math.sin(now * 23); q.knL += 0.08 * Math.sin(now * 23 + 1);         // piernas absorben el roce del suelo
    const endP = smooth(clamp(1 - (hs - 3.2) / Math.max(0.5, P.speed * 1.15 - 3.2), 0, 1));
    const UP = { rootY: 0.55, rootX: -0.12, rootZ: -0.15 * sd, spX: 0.55, hdX: -0.1, hdY: -0.3 * sd };
    for (const k in UP) q[k] = lerp(q[k], UP[k], endP * 0.8);
    if (Math.random() < 0.4) puff(pl.pos.clone().add(new V3(Math.cos(pl.face) * 0.35 * sd, 0, -Math.sin(pl.face) * 0.35 * sd)), 1, 0.15);
  } else if (s === 'climb' && pl.cl) {
    const C = pl.cl, u = clamp(C.t / C.dur, 0, 1);
    let hw = 0, hL = null, hR = null;
    if (C.kind === 'ledge' || C.kind === 'runup') {
      const r0 = C.kind === 'runup' ? 0.18 : 0, v = clamp((u - r0) / (1 - r0), 0, 1);
      if (u < r0) {                                                    // dos pasos por el muro antes de agarrarse
        const k = u / r0, st = Math.sin(k * Math.PI * 2);
        q.thL = -1.3 + 0.4 * st; q.knL = 1.4; q.thR = -0.2 - 0.6 * st; q.knR = 0.9; q.ftL = q.ftR = 0.2;
        q.shL = lerp(-1.2, -2.6, k); q.shR = lerp(-1.6, -2.7, k); q.elL = q.elR = -0.5; q.spX = 0.15; q.hdX = -0.5;
      } else {
        // colgado con los pies en la pared → tirón con las rodillas al pecho → rodilla arriba del borde → se para
        const grab = smooth(v / 0.12), pull = smooth((v - 0.12) / 0.43), mount = smooth((v - 0.5) / 0.38), stand = smooth((v - 0.86) / 0.14);
        q.spX = lerp(lerp(-0.05, 0.35, pull), 0.75, mount) * (1 - stand) + 0.08 * stand; q.hdX = lerp(-0.55, 0.05, pull) * (1 - stand);
        q.thL = lerp(lerp(-0.35, -1.0, pull), -0.3, mount); q.knL = lerp(lerp(0.75, 1.5, pull), 0.5, mount);
        q.thR = lerp(lerp(lerp(-0.2, -1.2, pull), -1.9, mount), -0.1, stand); q.knR = lerp(lerp(lerp(0.6, 1.7, pull), 2.3, mount), 0.15, stand);
        q.ftL = 0.3; q.ftR = 0.25; q.abL = 0.08; q.abR = -0.08;
        q.rootY = HIP + 0.04 - 0.16 * mount * (1 - stand);
        q.shrug += 0.025 * pull * (1 - mount); q.cvL += 0.06 * (1 - mount); q.cvR += 0.06 * (1 - mount);
        q.fgL = q.fgR = lerp(1.0, 0.3, mount); q.wrL = q.wrR = lerp(-0.2, -0.95, mount);
        q.shL = q.shR = -2.6;                                          // de respaldo; las manos las coloca la cinemática inversa
        hw = grab * (1 - smooth((v - 0.8) / 0.14)); hL = { along: C.sFace + 0.08 }; hR = { along: C.sFace + 0.08 };
      }
    } else if (C.kind === 'step') {                                    // apoya una mano, sube un pie y se para arriba
      const st = smooth((u - 0.55) / 0.45);
      q.thR = lerp(-1.6, -0.1, st); q.knR = lerp(1.9, 0.15, st); q.ftR = lerp(0.2, -0.05, st);
      q.thL = lerp(0.4, -0.05, st); q.knL = lerp(0.55, 0.12, st); q.ftL = lerp(0.6, -0.05, st);
      q.spX = lerp(0.55, 0.1, st); q.hdX = -0.25; q.shR = -0.5; q.szR = -0.6; q.elR = -0.5; q.wrL = -0.9; q.fgL = 0.3;
      q.rootY = HIP - 0.08 * (1 - st);
      hw = Math.sin(Math.PI * clamp(u / 0.7, 0, 1)); hL = { along: C.sFace + 0.12 };
    } else {
      const uF = C.sFace / C.sTot, uR = Math.min(0.95, C.sFar / C.sTot);
      const take = smooth((u - (uF - 0.16)) / 0.14), rel = smooth((u - uR) / 0.14), over = take * (1 - rel), land = smooth((u - uR - 0.04) / Math.max(0.1, 1 - uR - 0.04));
      const TK = { thL: -1.15, knL: 1.35, thR: 0.35, knR: 0.35, ftR: 0.6, shL: -1.3, shR: -1.1, elL: -0.5, elR: -0.6, spX: 0.3, hdX: -0.25 };   // despegue: rodilla arriba, brazos adelante
      for (const k in TK) q[k] = lerp(q[k], TK[k], (1 - take) * smooth(u / 0.1));
      let V;
      if (C.kind === 'speed') {                                        // una mano en el borde, piernas juntas pasan por el costado
        V = { rootY: HIP - 0.3, rootZ: -0.42, rootSx: -0.06, spZ: -0.22, spX: 0.25, thL: -1.55, knL: 1.75, thR: -1.4, knR: 1.15, abL: -0.42, abR: -0.75, twL: -0.3, twR: -0.4,
          ftL: 0.45, ftR: 0.55, shR: -0.9, szR: -1.15, elR: -0.35, hdZ: 0.25, hdX: -0.2, fgL: 0.3, wrL: -0.8 };
        hL = { along: (C.sFace + C.sFar) * 0.5 - 0.1 };
      } else if (C.kind === 'lazy') {                                  // de costado: una pierna pasa primero y la otra después
        const tr = smooth((u - uF) / (uR - uF + 0.1));
        V = { rootY: HIP - 0.3, rootZ: -0.3, spZ: -0.12, spX: 0.05, thR: -1.55, knR: 0.25, abR: -0.4, ftR: 0.55, thL: lerp(0.3, -1.45, tr), knL: lerp(1.3, 0.4, tr), abL: -0.3,
          shR: -1.6, szR: -0.95, elR: -0.3, hdY: -0.7, hdX: -0.15, wrL: -0.8, fgL: 0.3 };
        AN.clYaw = 0.85 * C.side * over; hL = { along: (C.sFace + C.sFar) * 0.5 };
      } else if (C.kind === 'kong') {                                  // se lanza de cabeza, apoya las dos manos y pasa las piernas recogidas entre los brazos
        V = { rootY: HIP - 0.55, rootX: 0.65, spX: 0.35, hdX: -0.75, thL: -2.1, knL: 2.35, thR: -2.0, knR: 2.4, ftL: 0.5, ftR: 0.5, abL: 0.12, abR: -0.12, wrL: -1.0, wrR: -1.0, fgL: 0.2, fgR: 0.2 };
        hL = { along: C.sFace + 0.12 }; hR = { along: C.sFace + 0.12 };
      } else if (C.kind === 'dash') {                                  // pies primero, las manos empujan desde atrás
        V = { rootY: HIP - 0.6, rootX: -0.55, spX: -0.15, hdX: 0.35, thL: -1.7, knL: 0.35, thR: -1.55, knR: 0.5, ftL: 0.65, ftR: 0.65, abL: 0.1, abR: -0.1, wrL: -1.1, wrR: -1.1, fgL: 0.2, fgR: 0.2 };
        hL = { along: (C.sFace + C.sFar) * 0.5 + 0.15 }; hR = { along: (C.sFace + C.sFar) * 0.5 + 0.15 };
      } else {                                                         // reverse: gira 360° apoyando una mano
        V = { rootY: HIP - 0.4, thL: -1.65, knL: 1.95, thR: -1.55, knR: 1.85, abL: 0.25, abR: -0.25, shL: -0.85, shR: -0.85, elL: -1.2, elR: -1.2, spX: 0.3, hdX: -0.2, ftL: 0.4, ftR: 0.4 };
        AN.clYaw = Math.PI * 2 * C.side * smooth((u - uF + 0.12) / (uR - uF + 0.3));
        hL = { along: C.sFace + 0.15 };
      }
      if (C.side < 0 && (C.kind === 'speed' || C.kind === 'lazy')) { V = mirrorPose(V); hR = hL; hL = null; }
      for (const k in V) q[k] = lerp(q[k], V[k], over);
      const LD = { thL: -0.75, knL: 0.8, thR: 0.25, knR: 0.5, spX: 0.3, hdX: -0.1, shL: -0.9, shR: 0.3, elL: -0.9, elR: -0.8 };   // cae corriendo
      for (const k in LD) q[k] = lerp(q[k], LD[k], land);
      hw = take * (1 - smooth((u - (uF + uR) * 0.5 - 0.06) / 0.1)) * (C.kind === 'reverse' ? 1 - smooth((u - uF) / 0.12) : 1);
    }
    AN.hik = { w: hw, L: hL, R: hR };
  } else if (s === 'dodge') {
    const D = pl.dodge, u = clamp(D.t / D.dur, 0, 1);
    {
      const go = smooth(u / 0.12) * (1 - smooth((u - 0.72) / 0.28));
      let P;
      if (D.dir === 'fwd') P = { rootY: HIP - 0.36, rootX: 0.12, ptX: 0.3, spX: 1.15, hdX: -0.9, thL: -1.3, knL: 1.25, thR: 0.75, knR: 0.55, ftR: 0.65, toR: -0.45,
          shL: 0.72, shR: 0.72, szL: 0.3, szR: -0.3, elL: -0.4, elR: -0.4, wrL: -0.6, wrR: -0.6, fgL: -0.2, fgR: -0.2, cvL: 0.1, cvR: 0.1 };   // dash con brazos atrás
      else {
        P = { rootY: HIP - 0.38, rootZ: -0.62, rootSx: 0.07, spZ: 0.38, spX: 0.35, spY: -0.35, hdZ: -0.35, pelZ: -0.14,
          thL: -0.95, knL: 1.75, abL: 0.55, thR: -0.1, knR: 0.12, abR: -0.78, toR: -0.45,
          shL: -0.6, szL: 1.0, elL: -1.5, syL: -0.2, shR: -1.2, szR: 0.1, elR: -1.9, syR: 0.4, fgL: 1, fgR: 1, cvL: 0.12 };            // esquiva a la izquierda
        if (D.dir === 'right') P = mirrorPose(P);
      }
      if (D.dir === 'back') P = { rootY: HIP - 0.36, rootX: -0.1, ptX: 0.12, spX: 0.6, hdX: -0.45, thL: -1.05, knL: 1.6, thR: 0.7, knR: 0.6, ftR: 0.55, toR: -0.5, abL: 0.16, abR: -0.16,
          shL: -1.2, szL: 0.6, elL: -1.4, syL: -0.25, shR: -1.3, szR: -0.6, elR: -1.5, syR: 0.25, fgL: 1, fgR: 1, cvL: 0.08, cvR: 0.08 };   // dash atrás: bajo, en guardia
      for (const k in P) q[k] = lerp(q[k], P[k], go);
      const pu = Math.sin(Math.PI * u) * (D.dir === 'fwd' ? 0.4 : 1); q.shL += 0.2 * pu; q.shR += 0.2 * pu; q.spY += 0.1 * pu * (D.dir === 'right' ? -1 : 1);   // el cuerpo acompaña el impulso
      if (D.air) { q.knL += 0.55 * go; q.knR += 0.55 * go; q.thL -= 0.45 * go; q.thR -= 0.35 * go; }                     // en el aire recoge las piernas
      q.ftL = lerp(q.ftL, -(q.thL + q.knL) * 0.9, go); if (P.ftR === undefined) q.ftR = lerp(q.ftR, -(q.thR + q.knR) * 0.9, go);
    }
  } else if (s === 'roll') {
    const u = clamp(pl.t / 0.42, 0, 1);
    q.rootX = u * Math.PI * 2; q.rootY = HIP - Math.sin(u * Math.PI) * 0.5;
    q.thL = q.thR = -1.9; q.knL = q.knR = 2.3; q.spX = 0.7; q.hdX = 0.4;
    q.shL = q.shR = -1.3; q.elL = q.elR = -1.4;
  } else {
    const stopU = AN.stopT > 0 ? 1 - AN.stopT / 0.5 : -1;
    // de pie en reposo: respira, carga el peso en una pierna y luego en la otra, mira alrededor
    AN.breathPh = (AN.breathPh || 0) + dt * (1.3 + 2.4 * AN.fat);
    const ba = 1 + 2.5 * AN.fat, b = Math.sin(AN.breathPh) * ba, w = AN.w, wl = Math.max(0, w), wr = Math.max(0, -w);
    q.breath = b;
    // postura de guardia: rodillas flectadas, pies separados, un pie adelantado y un rebote suave al ritmo de la respiración
    AN.bobPh = (AN.bobPh || 0) + dt * (3 + 1.5 * AN.fat);       // rebote continuo, como un atleta listo
    const bob = Math.sin(AN.bobPh) * 0.5 + 0.5;
    const hipG = HIP - 0.04 - 0.045 - bob * 0.045 - Math.abs(w) * 0.008;
    q.rootY = hipG + 0.04;
    q.rootSx = w * 0.04; q.pelZ = w * 0.06; q.spZ = -w * 0.045; q.hdZ = w * 0.03; q.pelY = -0.12; q.spY = 0.1;
    [q.thL, q.knL] = legIK(0.1, SOLE - hipG); [q.thR, q.knR] = legIK(-0.07, SOLE - hipG);
    q.thL -= wr * 0.07; q.knL += wr * 0.16; q.thR -= wl * 0.07; q.knR += wl * 0.16;     // la pierna sin peso se relaja
    q.ftL = -(q.thL + q.knL); q.ftR = -(q.thR + q.knR); q.abL = 0.1; q.abR = -0.1;
    q.rlL = -w * 0.06; q.rlR = -w * 0.06; q.twL = 0.12; q.twR = -0.16; q.ptX = 0.07; q.kvL = -wl * 0.04; q.kvR = wr * 0.04;   // tobillos y rodillas siguen el peso
    q.spX = 0.04 + b * 0.012 + bob * 0.025; q.shrug = b * 0.008 + bob * 0.006;
    if (stopU >= 0) {                                               // al frenar: el pie de atrás da un paso corto para cuadrarse y luego el otro, un ajuste mínimo
      const k = AN.stopK || 1, s1 = Math.sin(Math.PI * clamp(stopU / 0.55, 0, 1)) * k, s2 = Math.sin(Math.PI * clamp((stopU - 0.45) / 0.55, 0, 1)) * k * 0.5;
      const a = AN.stopLeg === 'L' ? 'L' : 'R', o = a === 'L' ? 'R' : 'L';
      q['th' + a] -= 0.38 * s1; q['kn' + a] += 0.7 * s1; q['ft' + a] += 0.25 * s1; q['th' + o] -= 0.25 * s2; q['kn' + o] += 0.45 * s2;
      q.spX -= 0.1 * s1 * k; q.rootY -= 0.03 * (s1 + s2); q.rootSx += (a === 'L' ? -0.03 : 0.03) * s1; q.shL += 0.12 * s1; q.shR -= 0.12 * s1;
    }
    q.shL = (q.shL || 0) * 0 + 0.02 + b * 0.015 + wl * 0.04 + 0.03 * Math.sin(now * 0.8) + (stopU >= 0 ? 0.12 * Math.sin(Math.PI * clamp(stopU / 0.55, 0, 1)) : 0); q.shR = 0.04 - b * 0.015 + wr * 0.04 + 0.03 * Math.sin(now * 0.7 + 2);    // brazos relajados, con un vaivén leve
    q.rootZ += 0.012 * Math.sin(now * 0.55); q.cvL = 0.02 * Math.sin(now * 0.5); q.cvR = 0.02 * Math.sin(now * 0.5 + 1.5); q.hdX += 0.02 * Math.sin(now * 0.7);
    q.elL = -0.32 - bob * 0.06; q.elR = -0.28 - bob * 0.06; q.szL = 0.13; q.szR = -0.13; q.syL = -0.1; q.syR = 0.1; q.wrL = q.wrR = 0.08; q.fgL = q.fgR = 0.45;
    q.hdY = lerp(AN.look, AN.lkY * 0.75, 0.8 * AN.lkOn); q.hdX = lerp(AN.lookX, AN.lkX * 0.9, 0.8 * AN.lkOn); q.spY += AN.lkY * 0.25 * AN.lkOn; q.hdX -= q.spX * 0.6;
    const F = AN.fid;
    if (F) { for (const type of F.types) applyFidget(q, type, fidEnv(F, type), F.t, F.t / F.dur, F.dir, b); }
    AN.ball = 0;
    if (AN.medT >= 0) {
      // meditación: primero una danza corta moviendo las manos alrededor de una pequeña bola de energía, luego la pose
      const T = AN.medT, dw = 0, pw = smooth(T / 0.9), ang = T * 2.2;   // simple: junta las manos y medita
      const DN = { shL: -0.75 + 0.22 * Math.sin(ang), elL: -1.45 + 0.25 * Math.cos(ang), szL: 0.2, syL: -0.6 + 0.2 * Math.cos(ang), wrL: -0.3 + 0.3 * Math.sin(ang * 1.3), fgL: 0.15,
        shR: -0.75 - 0.22 * Math.sin(ang), elR: -1.45 - 0.25 * Math.cos(ang), szR: -0.2, syR: 0.6 - 0.2 * Math.cos(ang), wrR: -0.3 - 0.3 * Math.sin(ang * 1.3), fgR: 0.15,
        spY: 0.12 * Math.sin(ang * 0.5), pelZ: 0.04 * Math.sin(ang * 0.5), rootSx: 0.025 * Math.sin(ang * 0.5), hdX: 0.35, hdY: 0.1 * Math.sin(ang * 0.5), rootY: HIP - 0.07 - 0.02 * Math.sin(ang) };
      for (const k in DN) q[k] = lerp(q[k], DN[k], dw);
      AN.ball = dw * smooth((T - 0.4) / 0.8);
      if (pw > 0) applyFidget(q, 'meditate', pw, T, 0, 1, b);
    }
  }

  // sentarse en el suelo después de un rato quieto
  if (AN.sitT > 0) {
    const t = AN.sitT, b = Math.sin(now * 1.2);
    const hipQ = 0.46, [qth, qkn] = legIK(0.17, SOLE - hipQ);
    const SQUAT = { rootY: hipQ + 0.04, rootSz: -0.05, rootSx: 0, rootZ: 0, pelZ: 0, pelY: 0, spX: 0.6, spY: 0, spZ: 0, hdX: -0.45, hdY: 0, hdZ: 0,
      thL: qth, knL: qkn, ftL: -(qth + qkn), thR: qth + 0.12, knR: qkn, ftR: -(qth + 0.12 + qkn),
      shL: -0.75, elL: -0.6, szL: 0.2, shR: 0.55, elR: -0.1, szR: -0.35, shrug: 0, syL: 0, syR: 0, abL: 0.1, abR: -0.1, toL: -0.2, toR: -0.2, wrL: 0.5, wrR: 0.3 };
    const SIT = { rootY: 0.14, rootSz: -0.55, twL: 0.12, twR: -0.12, rootSx: 0, rootZ: 0, pelZ: 0, pelY: 0, spX: -0.45 + b * 0.015, spY: AN.look * 0.25, spZ: 0,
      hdX: 0.35 + lerp(AN.lookX, AN.lkX, 0.6 * AN.lkOn), hdY: lerp(AN.look * 0.9, AN.lkY, 0.6 * AN.lkOn), hdZ: 0, breath: b,
      thL: -1.95, knL: 0.81, ftL: 1.05, thR: -1.6, knR: 0.1, ftR: -0.1,
      shL: 0.65, elL: -0.05, szL: 0.32, shR: 0.65, elR: -0.05, szR: -0.32, shrug: 0.02, syL: 0, syR: 0, abL: 0.1, abR: -0.1, toL: 0, toR: 0, wrL: 0.9, wrR: 0.9 };
    const VAR = {
      hug: { rootSz: -0.45, spX: 0.25, hdX: 0.1, thR: -1.95, knR: 0.81, ftR: 1.05, shL: -1.1, shR: -1.1, elL: -1.5, elR: -1.5, szL: 0.02, szR: -0.02 },
      lookup: { spX: -0.85, hdX: -0.55, hdY: 0, shL: 1.0, shR: 1.0, rootSz: -0.62 },
      legsOut: { rootY: 0.155, rootSz: -0.6, thL: -1.55, knL: 0.05, ftL: -0.25, thR: -1.55, knR: 0.05, ftR: -0.25, abL: 0.05, abR: -0.05,
        spX: 0.55, hdX: -0.15, shL: -1.45, shR: -1.45, elL: -0.15, elR: -0.15, szL: 0.06, szR: -0.06, wrL: 0.3, wrR: 0.3 },
      cross: { rootSz: -0.35, rootY: 0.14, thL: 0.15, twL: 2.25, abL: -1.74, knL: 2.03, ftL: -0.3, thR: 0.15, twR: -2.25, abR: 1.74, knR: 2.03, ftR: -0.3,   // piernas cruzadas: muslos afuera, canillas cruzadas adelante (calculado para que nada atraviese el piso)
        spX: 0.12, hdX: 0.05, shL: -0.35, shR: -0.35, elL: -0.9, elR: -0.9, szL: 0.2, szR: -0.2, wrL: 0.2, wrR: 0.2 },
      lean: { rootZ: -0.1, spZ: 0.12, shR: 0.55, szR: -0.12, shL: -0.35, elL: -1.0, szL: 0.2, thR: -1.75, knR: 0.45, ftR: 0.6 }
    };
    for (const v in VAR) { const wv = AN.sitW[v]; if (wv > 0.001) for (const k in VAR[v]) SIT[k] += (VAR[v][k] - SIT[k]) * wv; }
    let from, to, k;
    if (t < 0.4) { from = Object.assign({}, q); to = SQUAT; k = smooth(t / 0.4); }
    else { from = SQUAT; to = SIT; k = smooth((t - 0.4) / 0.6); }
    for (const key in to) q[key] = lerp(from[key] !== undefined ? from[key] : q[key], to[key], k);
    const low = Math.min(legLow(q, 1), legLow(q, -1));                  // si un pie o una rodilla quedara bajo el piso, sube el cuerpo lo justo
    if (low < 0.006) q.rootY += 0.006 - low;
  }

  if (s === 'runcharge') {                                         // carga corriendo: se agacha y lleva los brazos atrás
    const c = smooth(pl.chg || 0);
    q.rootY -= 0.11 * c; q.knL += 0.28 * c; q.knR += 0.28 * c; q.thL -= 0.1 * c; q.thR -= 0.1 * c; q.spX += 0.2 * c; q.shL += 0.3 * c; q.shR += 0.3 * c; q.hdX -= 0.15 * c;
  }
  if (AN.petT > 0) {                                               // se agacha y acaricia con la mano derecha
    AN.petT = Math.max(0, AN.petT - dt);
    const e = Math.sin(Math.PI * clamp(1 - AN.petT / 1.2, 0, 1)) ** 0.6, st = Math.sin(now * 9);
    const hipP = HIP - 0.04 - 0.36, [p1, k1] = legIK(0.14, SOLE - hipP), [p2, k2] = legIK(-0.1, SOLE - hipP);
    const PP = { rootY: hipP + 0.04, rootSx: 0, pelZ: 0, thL: p1, knL: k1, ftL: -(p1 + k1), thR: p2, knR: k2, ftR: -(p2 + k2) + 0.3, toR: -0.4, abL: 0.15, abR: -0.15,
      spX: 0.65, hdX: 0.15, hdY: 0, shR: -1.2 + 0.18 * st, szR: -0.1, elR: -0.35, wrR: 0.3 + 0.15 * st, fgR: 0.1, shL: -0.3, szL: 0.35, elL: -0.9, fgL: 0.4 };
    for (const k in PP) q[k] = lerp(q[k], PP[k], e);
  }
  // preparación del salto: se agacha, brazos atrás
  if (s === 'prejump') {
    const pk = clamp(pl.t / pl.prepT, 0, 1);
    q.rootY -= 0.24; q.thL -= 0.4; q.thR -= 0.4; q.knL += 0.85; q.knR += 0.85; q.ftL -= 0.4; q.ftR -= 0.4;
    q.spX += 0.4; q.hdX -= 0.3; q.shL = 0.75 + 0.2 * pk; q.shR = 0.75 + 0.2 * pk; q.elL = q.elR = -0.35; q.szL = 0.2; q.szR = -0.2;
  }
  // cargar salto: se hunde casi hasta el suelo con una mano apoyada, mira hacia donde va a saltar
  if (s === 'charge') {
    const c = smooth(pl.chg || 0), tr = Math.sin(now * 38) * 0.004 * c;
    const hipC = HIP - 0.04 - lerp(0.26, 0.47, c);
    q.rootY = hipC + 0.04 + tr; q.rootSx = 0; q.rootZ = 0; q.pelZ = 0; q.pelY = 0; q.ptX = 0.25;
    const [a1, k1] = legIK(0.16, SOLE - hipC), [a2, k2] = legIK(-0.12, SOLE - hipC);
    q.thL = a1; q.knL = k1; q.ftL = -(a1 + k1); q.thR = a2; q.knR = k2; q.ftR = -(a2 + k2) + 0.25 * c; q.toR = -0.4 * c;
    q.abL = 0.18; q.abR = -0.18; q.twL = 0.2; q.twR = -0.2;
    q.spX = 0.55 + 0.35 * c; q.spY = 0; q.spZ = 0; q.hdX = -0.6 - 0.3 * c; q.hdY = 0; q.hdZ = 0;
    q.shL = -(q.spX + 0.25); q.szL = 0.3; q.elL = -0.1; q.wrL = 0.9 * c; q.fgL = -0.3; q.syL = 0;   // mano apoyada en el suelo
    q.shR = 0.5 + 0.3 * c; q.szR = -0.4; q.elR = -0.35; q.syR = 0;
    q.breath = Math.sin(now * 6) * 1.5 * c;
  }
  // trastabilleo: el cuerpo se va adelante, los brazos se abren, la rodilla cede y se recupera
  if (AN.stumT > 0 && s === 'run') {
    const u = 1 - AN.stumT / 0.45, w = Math.sin(Math.PI * u), sd = AN.stumLeg === 0 ? 1 : -1;
    q.spX += 0.45 * w; q.hdX -= 0.3 * w; q.rootY -= 0.08 * w; q.rootZ += 0.12 * Math.sin(u * Math.PI * 2) * sd;
    q.shL -= 1.0 * w; q.szL += 0.6 * w; q.shR -= 0.8 * w; q.szR -= 0.7 * w; q.fgL -= 0.6 * w; q.fgR -= 0.6 * w;
    if (sd > 0) q.knL += 0.5 * w; else q.knR += 0.5 * w;
  }
  // al borde de una caída: se echa atrás, abre los brazos y a ratos se tambalea
  if (s === 'idle' && (AN.dropAhead || 0) > 0.5 && AN.medT < 0 && AN.sitT === 0) {
    const e = smooth((AN.dropAhead - 0.5) * 2), wob = Math.max(0, Math.sin(now * 0.9)) ** 3, sw = Math.sin(now * 7);
    q.spX -= 0.15 * e; q.hdX += 0.35 * e; q.rootSx -= 0; q.ptX -= 0.05 * e;
    q.szL += (0.25 + 0.9 * wob) * e; q.szR -= (0.25 + 0.9 * wob) * e; q.shL -= 0.4 * wob * e * (1 + 0.3 * sw); q.shR -= 0.4 * wob * e * (1 - 0.3 * sw);
    q.rootZ += 0.06 * wob * sw * e; q.spZ -= 0.08 * wob * sw * e;
  }
  // guardia de combate: puños arriba, rodillas flexionadas y un rebote ligero
  if (pl.guard && !['dodge', 'slide', 'air', 'climb', 'wallrun', 'wallclimb', 'wallslide', 'roll'].includes(s)) {
    const gb = Math.abs(Math.sin(now * 5.2));
    // manos arriba y abiertas, palmas hacia adelante: la izquierda adelantada, la derecha cerca del mentón; codos cerrados protegiendo las costillas
    const GU = { shL: -1.0, szL: 0.16, elL: -1.5, syL: -0.18, wrL: -0.6, fgL: 0.15, shR: -0.78, szR: -0.14, elR: -1.85, syR: 0.2, wrR: -0.48, fgR: 0.2 };
    for (const k in GU) q[k] = lerp(q[k], GU[k], 0.9);
    q.spX += 0.14; q.hdX -= 0.12; q.cvL += 0.05; q.cvR += 0.05; q.shrug += 0.01;   // torso algo adelante, mentón abajo, hombros arriba
    if (s === 'idle') {                                               // quieto en guardia: bien agachado, base ancha, peso en la planta del pie
      const dTh = -0.38, dKn = 0.74;
      q.rootY -= 0.13 + 0.025 * gb; q.knL += dKn; q.knR += dKn; q.thL += dTh; q.thR += dTh;
      q.abL += 0.1; q.abR -= 0.1; q.ftL += -(dTh + dKn) + 0.08; q.ftR += -(dTh + dKn) + 0.08;
    }
  }
  // bastón en la mano derecha
  if (AN.staffInHand && AN.sitT === 0 && !['slide', 'climb', 'wallclimb', 'wallslide', 'roll', 'skid', 'charge', 'dodge'].includes(s)) {
    if (moving || s === 'air') { q.shR = 0.55 + 0.08 * Math.sin(AN.phase); q.elR = -0.55; q.szR = -0.12; q.syR = 0.5; q.wrR = 0.2; }   // mano atrás, a la altura de la cadera
    else {
      q.shR = -0.32; q.elR = -0.75; q.szR = -0.28; q.syR = 0.3;
      if (AN.holdT > 0 && AN.holdT < 0.6) { q.shR = -1.15; q.elR = -0.45; q.szR = -0.3; q.syR = 0; }   // brazo adelante para la floritura
      const F = AN.fid;
      if (F && F.types[0] === 'staffTap') { const e = fidEnv(F, 'staffTap'); q.shR -= 0.22 * Math.max(0, Math.sin(F.t * 5)) * e; q.hdX += 0.15 * e; }
      if (F && F.types[0] === 'staffLean') { const e = fidEnv(F, 'staffLean'); q.shR = lerp(q.shR, -0.55, e); q.elR = lerp(q.elR, -1.1, e); q.szR = lerp(q.szR, -0.45, e); q.rootSx = lerp(q.rootSx, -0.05, e); q.spZ = lerp(q.spZ, -0.12, e); q.pelZ = lerp(q.pelZ, -0.08, e); }
    }
    q.fgR = 1.3;
  }
  // poses de ataque: anticipación (se carga atrás) → golpe rápido que se pasa un poco → contacto sostenido → recuperación
  AN.atkFlip = false;
  if (AN.atk && ATK[AN.atk.kind] && (AN.atk.set === 'hand' || AN.staffInHand)) {
    const A = AN.atk, K = ATK[A.kind], u = clamp(A.t / A.dur, 0, 1), h = clamp(A.hitAt || 0.45, 0.28, 0.7), tw = h * (K.twR || 0.6), hold = K.hold !== undefined ? K.hold : 0.14, SN = K.snap !== undefined ? K.snap : 1.4;
    const wind = smooth(u / tw), x = clamp((u - tw) / (h - tw), 0, 1), strike = x <= 0 ? 0 : 1 + (SN + 1) * Math.pow(x - 1, 3) + SN * Math.pow(x - 1, 2);
    const rec = smooth((u - h - hold) / Math.max(0.1, 1 - h - hold)), fol = K.f ? smooth((u - h) / Math.max(0.05, hold + 0.06)) : 0;
    const keys = new Set([...Object.keys(K.w), ...Object.keys(K.s), ...Object.keys(K.f || {})]);
    for (const k of keys) {
      const b = q[k], dl = k === 'rootY' || k === 'rootSz' || k === 'rootSx';
      const w = K.w[k] !== undefined ? (dl ? b + K.w[k] : K.w[k]) : b;
      const st = K.s[k] !== undefined ? (dl ? b + K.s[k] : K.s[k]) : w;
      let v = lerp(b, w, wind) + (st - w) * strike;
      if (K.f) { const fv = K.f[k] !== undefined ? (dl ? b + K.f[k] : K.f[k]) : st; v += (fv - st) * fol; }   // seguimiento: lo que hace el cuerpo después del contacto
      q[k] = lerp(v, b, rec * 0.92);
    }
    const drive = clamp(strike, 0, 1.1) * (1 - rec) * (K.drive !== undefined ? K.drive : 1), pre = wind * (1 - clamp(strike, 0, 1)) * (K.pre !== undefined ? K.pre : 1);
    if (pl.ground) {
      if (!K.kick) { q.rootSz += 0.13 * drive; q.rootY -= 0.07 * drive; q.knL += 0.3 * drive; q.knR += 0.22 * drive; q.thL -= 0.22 * drive; q.thR += 0.12 * drive; q.ftR += 0.25 * drive; q.spX += 0.1 * drive; }
      else { q.rootY -= 0.04 * drive; q.knL += 0.22 * drive; }
      q.rootSz -= 0.06 * pre; q.rootY -= 0.03 * pre; q.spX -= 0.06 * pre;          // se carga hacia atrás antes de soltar
    } else q.spX += 0.12 * drive;
    if (K.flip) { const a0 = tw * 0.5, f = smooth((u - a0) / (0.92 - a0)); if (u > a0 && u < 0.97) { AN.atkFlip = true; q.rootX = K.flip * Math.PI * 2 * f; } }
    if (AN.atk.set === 'hand') q.fgL = q.fgR = 1.45; else { q.fgR = 1.35; if (K.two) q.fgL = 1.2; }
    A.u = u; A.tw = tw; A.h = h;
  }
  if (COMBAT.hurtT > 0) { const e = smooth(COMBAT.hurtT / 0.35); q.spX -= 0.45 * e; q.hdX -= 0.55 * e; q.shL += 0.35 * e; q.shR += 0.35 * e; q.szL += 0.5 * e; q.szR -= 0.5 * e; q.elL -= 0.5 * e; q.elR -= 0.5 * e; q.knL += 0.3 * e; q.knR += 0.3 * e; q.rootY -= 0.06 * e; q.rootSz -= 0.1 * e; }   // recibe el golpe: se dobla hacia atrás
  if (AN.swapT > 0) {
    const e = Math.sin(Math.PI * AN.swapT);
    q.shR = lerp(q.shR, -2.75, e); q.szR = lerp(q.szR, -0.35, e); q.elR = lerp(q.elR, -1.9, e); q.syR = lerp(q.syR, 0.5, e); q.fgR = lerp(q.fgR, 1.0, e);
    q.hdY = lerp(q.hdY, -0.25, e); q.spY = lerp(q.spY, -0.15, e);
  }
  // gestos al dar órdenes y al lanzar la pelota (con la mano libre: la derecha, o la izquierda si lleva el bastón)
  if ((AN.gest || CMD.charge >= 0) && !['climb', 'slide', 'roll', 'wallrun', 'wallclimb', 'wallslide', 'dodge'].includes(s)) {
    const G = AN.gest, ar = {}, bd = {}; let e = 0;
    if (G && G.kind === 'throw') {                                     // brazo atrás → latigazo adelante → acompaña
      const u = G.t, a = smooth(u / 0.17), f = smooth((u - 0.17) / 0.4); e = Math.min(1, (G.dur - u) / 0.22);
      ar.sh = lerp(lerp(1.25, -1.75, a), -0.35, f); ar.el = lerp(-1.7, -0.12, a); ar.sz = lerp(-0.45, -0.15, a); ar.sy = lerp(0.5, -0.25, a); ar.wr = lerp(0.5, -0.45, a); ar.fg = u < 0.17 ? 1.1 : 0.1;
      bd.spY = lerp(-0.35, 0.32, a) * (1 - 0.7 * f); bd.spX = 0.22 * Math.sin(Math.PI * Math.min(1, u / 0.45)); bd.hdY = -0.5 * bd.spY;
    } else if (CMD.charge >= 0) {                                      // cargando: lleva la pelota atrás y gira el torso
      const c = Math.min(1, CMD.charge); e = Math.min(1, CMD.charge * 5);
      ar.sh = 0.9 + 0.4 * c; ar.el = -1.6 - 0.15 * c; ar.sz = -0.45; ar.sy = 0.5; ar.wr = 0.5; ar.fg = 1.1;
      bd.spY = -0.35 * c; bd.hdY = 0.18 * c; bd.spX = -0.05 * c;
    } else if (G) {
      const u = G.t / G.dur; e = Math.max(0, Math.min(1, G.t / 0.15, (G.dur - G.t) / 0.25));
      switch (G.kind) {
        case 'beckon': Object.assign(ar, { sh: -0.85, sz: -0.12, el: -0.35 - 0.95 * Math.max(0, Math.sin(G.t * 10)), sy: 0.6, wr: 0.35, fg: 0.25 }); break;   // «ven»: llama con la mano
        case 'down': Object.assign(ar, { sh: -1.05 + 0.45 * smooth(u * 1.6), sz: -0.2, el: -0.3, sy: 0, wr: -0.5, fg: 0 }); bd.spX = 0.12; break;              // «sentado»: palma hacia abajo
        case 'lie': Object.assign(ar, { sh: -0.95 + 0.6 * smooth(u * 1.5), sz: -0.2, el: -0.25, sy: 0, wr: -0.55, fg: 0 }); bd.spX = 0.3; bd.hdX = 0.12; break;  // «échate»: baja la mano hasta el suelo
        case 'palm': Object.assign(ar, { sh: -1.42, sz: -0.12, el: -0.12, sy: 0.25, wr: -1.0, fg: 0 }); break;                                                // «quieto»: palma adelante
        case 'open': Object.assign(ar, { sh: -0.45, sz: -1.0, el: -0.25, sy: 0, wr: -0.2, fg: 0 }); bd.hdX = -0.1; break;                                     // «libre»: abre los brazos
        case 'circle': Object.assign(ar, { sh: -1.05 + 0.22 * Math.sin(G.t * 9), sz: -0.15 + 0.22 * Math.cos(G.t * 9), el: -0.3, sy: 0.2, wr: 0, fg: 0.6 }); break;   // «gira»: dibuja un círculo
        case 'point': Object.assign(ar, { sh: -1.45, sz: -0.2, el: -0.05, sy: 0.1, wr: 0, fg: 0.9 }); bd.spX = 0.08; break;                                   // «busca»: señala
        case 'talk': Object.assign(ar, { sh: -0.55, sz: -0.2, el: -2.0, sy: 0.4, wr: 0.2, fg: 0.3 }); bd.hdX = -0.12; break;                                 // «habla»: mano a la boca
      }
    }
    if (e > 0) {
      const Lh = !!AN.staffInHand, side = Lh ? 'L' : 'R', mir = Lh ? -1 : 1;
      for (const k in ar) q[k + side] = lerp(q[k + side], (k === 'sz' || k === 'sy') ? ar[k] * mir : ar[k], e);
      if (G && G.kind === 'open' && !(CMD.charge >= 0)) { const o = Lh ? 'R' : 'L'; for (const k in ar) q[k + o] = lerp(q[k + o], (k === 'sz' || k === 'sy') ? -ar[k] * mir : ar[k], e); }
      for (const k in bd) q[k] += (k === 'spY' || k === 'hdY' ? bd[k] * mir : bd[k]) * e;
    }
  }
  if (AN.gest && (AN.gest.t += dt) >= AN.gest.dur) AN.gest = null;
  // giro en el lugar o muy lento: da pasitos en vez de rotar sobre los pies quietos
  { const turning = pl.ground && (s === 'idle' || (s === 'run' && hs < 1.6)) && Math.abs(turn) > 1.3 && AN.sitT === 0;
    AN.tsW = lerp(AN.tsW || 0, turning ? 1 : 0, 1 - Math.exp(-dt * (turning ? 14 : 6)));
    if (AN.tsW > 0.02) {
      AN.tsPh = (AN.tsPh || 0) + dt * 10; const w = AN.tsW, l1 = Math.max(0, Math.sin(AN.tsPh)), l2 = Math.max(0, -Math.sin(AN.tsPh)), sg = Math.sign(turn);
      q.thL -= 0.32 * l1 * w; q.knL += 0.6 * l1 * w; q.ftL += 0.2 * l1 * w; q.thR -= 0.32 * l2 * w; q.knR += 0.6 * l2 * w; q.ftR += 0.2 * l2 * w;
      q.twL += 0.25 * sg * l1 * w; q.twR += 0.25 * sg * l2 * w; q.rootSx += 0.025 * (l2 - l1) * w; q.rootY -= 0.03 * w; q.hdY += 0.25 * sg * w; q.spY += 0.1 * sg * w;
    }
  }
  // amortiguar el aterrizaje
  if (AN.land > 0 && s !== 'roll' && s !== 'slide' && s !== 'climb') {
    const a = AN.land;
    q.rootY -= a * 0.38; q.thL -= a * 0.65; q.thR -= a * 0.65; q.knL += a * 1.3; q.knR += a * 1.3;
    q.ftL -= a * 0.6; q.ftR -= a * 0.6; q.spX += a * 0.45; q.shL -= a * 0.4; q.shR -= a * 0.4;
    q.szL += a * 0.4; q.szR -= a * 0.4; q.abL += a * 0.1; q.abR -= a * 0.1;
    q.kvL -= a * 0.08; q.kvR += a * 0.08; q.rlL += a * 0.1; q.rlR -= a * 0.1; q.fgL -= a * 0.35; q.fgR -= a * 0.35; q.ptX += a * 0.15;
    const big = smooth((a - 0.85) / 0.4);                             // caída grande: se agacha mucho y apoya una mano en el suelo
    const st = AN.stagT > 0 ? smooth(AN.stagT / 0.2) : 0;
    if (st > 0) {                                                     // el pie de adelante recibe el peso; el de atrás baja un instante después
      const ld = AN.stagLead > 0, T = ld ? 'R' : 'L', Lp = ld ? 'L' : 'R', sd = ld ? 1 : -1;
      q['kn' + T] += (0.55 - 0.5 * a) * st; q['th' + T] += 0.35 * st; q['ft' + T] += 0.45 * st;
      q['kn' + Lp] += 0.18 * a * st; q.spZ -= 0.06 * sd * st; q.rootSx = (q.rootSx || 0) + 0.03 * sd * st;
    }
    if (big > 0) { q.rootY -= 0.12 * big; q.spX += 0.35 * big; q.shR = lerp(q.shR, -(q.spX + 0.35), big); q.szR = lerp(q.szR, -0.25, big); q.elR = lerp(q.elR, -0.15, big); q.wrR = lerp(q.wrR, -1.2, big); q.fgR = lerp(q.fgR, -0.3, big); q.hdX -= 0.4 * big; }
  }

  { const hp = self.HM_POSE; if (hp) { try { hp(q, s, hs, dt, now); } catch (e) {} } }   // StudioHuman: tus animaciones encima de las del juego
  // aplicar con resortes (piernas firmes, torso y brazos más sueltos)
  // en el aire y al aterrizar los resortes son más suaves, así los saltos no se ven bruscos
  AN.gT = pl.ground ? (AN.gT || 0) + dt : 0;
  const soft = 1 - smooth(AN.gT / (AN.softDur || 0.16));
  let LEG = [lerp(900, 380, soft), lerp(56, 36, soft)], ARM = [lerp(170, 120, soft), lerp(15, 13, soft)], ELB = [110, 10], TRK = [lerp(125, 95, soft), 14], HED = [120, 14], RT = [lerp(560, 340, soft), lerp(42, 34, soft)], ROT = [200, 25];
  AN.hard = AN.atk && AN.atk.set === 'hand' ? 1 : Math.max(0, (AN.hard || 0) - dt * 6);   // golpe: resortes firmes para que el brazo y la pierna lleguen y se sientan secos
  const HD = AN.hard, HB = (a, b) => [lerp(a[0], b[0], HD), lerp(a[1], b[1], HD)];
  if (HD > 0) { LEG = HB(LEG, [1700, 78]); ARM = HB(ARM, [1500, 66]); ELB = HB(ELB, [1700, 70]); TRK = HB(TRK, [1000, 56]); HED = HB(HED, [700, 44]); RT = HB(RT, [1300, 64]); ROT = HB(ROT, [1400, 66]); }
  const SP1 = HB([220, 20], [1100, 58]), SP3 = HB([92, 11], [800, 48]), HD3 = HB([90, 11], [600, 40]), WRS = HB([70, 8], [700, 44]), FGS = HB([160, 15], [900, 55]);
  if (s !== 'roll' && SPR.rootY) { q.spX += clamp(-SPR.rootY.v * 0.07, -0.12, 0.12); q.hdX -= clamp(-SPR.rootY.v * 0.05, -0.1, 0.1); }
  const A = (n, v, c) => spr(n, v, c[0], c[1], dt);
  if (s === 'roll') { root.rotation.x = q.rootX; SPR.rootX = { x: q.rootX, v: 0 }; root.position.y = q.rootY; SPR.rootY = { x: q.rootY, v: 0 }; }
  else if (AN.flipT > 0 || AN.atkFlip) { root.rotation.x = q.rootX; SPR.rootX = { x: q.rootX, v: 0 }; root.position.y = A('rootY', q.rootY, RT); }
  else {
    if (SPR.rootX && SPR.rootX.x > Math.PI) SPR.rootX.x -= Math.PI * 2;
    if (SPR.rootX && SPR.rootX.x < -Math.PI) SPR.rootX.x += Math.PI * 2;
    root.rotation.x = A('rootX', q.rootX, ROT); root.position.y = A('rootY', q.rootY, RT);
  }
  if (AN.sideT > 0) { root.rotation.z = q.rootZ; SPR.rootZ = { x: q.rootZ, v: 0 }; }
  else { if (SPR.rootZ && SPR.rootZ.x > Math.PI) SPR.rootZ.x -= Math.PI * 2; if (SPR.rootZ && SPR.rootZ.x < -Math.PI) SPR.rootZ.x += Math.PI * 2; root.rotation.z = A('rootZ', q.rootZ, ROT); }
  root.position.x = A('rootSx', q.rootSx, ROT); root.position.z = A('rootSz', q.rootSz, ROT);
  if (AN.sideT > 0) { const th = root.rotation.z, pr = 0.35; root.position.x += pr * Math.sin(th); root.position.y += pr * (1 - Math.cos(th)); }   // gira en torno al centro del cuerpo
  if (AN.flipT > 0 || AN.atkFlip) { const th = root.rotation.x, pr = 0.3; root.position.y += pr * (1 - Math.cos(th)); root.position.z -= pr * Math.sin(th); }   // gira en torno al centro del cuerpo
  const ptX = A('ptX', q.ptX, [400, 38]);
  pelvis.rotation.x = ptX; pelvis.rotation.y = A('pelY', q.pelY, [600, 45]); pelvis.rotation.z = A('pelZ', q.pelZ, [600, 45]);
  // columna en 3 tramos: cada uno sigue con un poco más de retraso (efecto de látigo)
  spine.rotation.set(A('s1x', q.spX, SP1) * 0.3, A('s1y', q.spY, SP1) * 0.3, A('s1z', q.spZ, SP1) * 0.35);
  spine2.rotation.set(A('s2x', q.spX, TRK) * 0.35, A('s2y', q.spY, TRK) * 0.35, A('s2z', q.spZ, TRK) * 0.35);
  chest.rotation.set(A('s3x', q.spX, SP3) * 0.35, A('s3y', q.spY, SP3) * 0.35, A('s3z', q.spZ, SP3) * 0.3);
  neck.rotation.set(A('nkx', q.hdX, HED) * 0.4, A('nky', q.hdY, HED) * 0.4, A('nkz', q.hdZ, HED) * 0.4);
  head.rotation.set(A('hdX', q.hdX, HD3) * 0.6, A('hdY', q.hdY, HD3) * 0.6, A('hdZ', q.hdZ, HD3) * 0.6);
  AN.blinkT = (AN.blinkT === undefined ? 2 : AN.blinkT) - dt;          // parpadea cada pocos segundos (más seguido si mira a otro lado)
  if (AN.blinkT <= 0) { AN.blink = 0.13; AN.blinkT = 2 + Math.random() * 3.5; }
  AN.blink = Math.max(0, (AN.blink || 0) - dt); { const bs = (AN.blink > 0 ? 0.12 : 1) * (self.HM_EYES || 1) * (self.HM_EYEK || 1); /* HC10: la cara achica o agranda el ojo */ for (const e of EYES) e.scale.y = bs; }
  chestMesh.scale.y = 1 + q.breath * 0.022; chestMesh.scale.z = 0.82 * (self.HM_CHESTZ || 1) * (1 + q.breath * 0.025);
  const shrug = A('shrug', q.shrug, ARM) * 4;
  armL.clav.rotation.z = shrug + A('cvL', q.cvL, ARM); armR.clav.rotation.z = -(shrug + A('cvR', q.cvR, ARM));   // hombros independientes
  legL.hip.rotation.x = A('thL', q.thL, LEG) - ptX; legL.kn.rotation.x = A('knL', q.knL, LEG); legL.an.rotation.x = A('ftL', q.ftL, LEG);
  legR.hip.rotation.x = A('thR', q.thR, LEG) - ptX; legR.kn.rotation.x = A('knR', q.knR, LEG); legR.an.rotation.x = A('ftR', q.ftR, LEG);
  legL.toe.rotation.x = A('toL', q.toL, LEG); legR.toe.rotation.x = A('toR', q.toR, LEG);
  legL.hip.rotation.z = A('abL', q.abL, ROT); legR.hip.rotation.z = A('abR', q.abR, ROT);
  armL.sh.rotation.x = A('shL', q.shL, ARM); armL.el.rotation.x = A('elL', q.elL, ELB); armL.sh.rotation.z = A('szL', q.szL, ARM);
  armR.sh.rotation.x = A('shR', q.shR, ARM); armR.el.rotation.x = A('elR', q.elR, ELB); armR.sh.rotation.z = A('szR', q.szR, ARM);
  armL.sh.rotation.y = A('syL', q.syL, ARM); armR.sh.rotation.y = A('syR', q.syR, ARM);
  if (s === 'climb' && pl.cl && AN.hik && AN.hik.w > 0.01) applyHandIK(AN.hik, pl.cl);   // manos apoyadas exacto en el borde
  if (s === 'dodge' && AN.plantW > 0) {                       // mano plantada: el brazo sigue exacto al punto de apoyo
    const w = AN.plantW; armL.sh.rotation.x = lerp(armL.sh.rotation.x, q.shL, w); armL.sh.rotation.z = lerp(armL.sh.rotation.z, q.szL, w); armL.sh.rotation.y = lerp(armL.sh.rotation.y, q.syL, w); armL.el.rotation.x = lerp(armL.el.rotation.x, q.elL, w);
  }
  { const cf = lerp(0.08, 0.3, AN.run); armL.clav.rotation.y = armL.sh.rotation.x * cf; armR.clav.rotation.y = -armR.sh.rotation.x * cf; }   // la clavícula acompaña al brazo
  armL.wr.rotation.x = A('wrL', q.wrL, WRS); armR.wr.rotation.x = A('wrR', q.wrR, WRS);           // muñecas sueltas
  legL.hip.rotation.y = A('twL', q.twL, ROT); legR.hip.rotation.y = A('twR', q.twR, ROT);       // giro de la pierna, puntas afuera
  legL.an.rotation.z = A('rlL', q.rlL, [500, 40]); legR.an.rotation.z = A('rlR', q.rlR, [500, 40]); // tobillo rueda al apoyar
  legL.kn.rotation.z = A('kvL', q.kvL, ROT); legR.kn.rotation.z = A('kvR', q.kvR, ROT);
  armL.fg.rotation.x = A('fgL', q.fgL, FGS); armR.fg.rotation.x = A('fgR', q.fgR, FGS);
  // perneras anchas: se van hacia atrás con la velocidad, flamean y se abren al caer
  const sp9 = Math.min(1, hs / 9), airF = s === 'air' ? smooth(clamp(-pl.vel.y / 8, 0, 1)) : 0;
  for (const L of [legL, legR]) {
    const T = L.pant; if (!T.base) continue;
    const pa = T.geometry.attributes.position, b = T.base;
    for (let i = 0; i < pa.count; i++) {
      const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], t = clamp((T.top - y) / T.len, 0, 1), ang = Math.atan2(z, x);
      const rs = 1 + 0.18 * airF * t + 0.05 * sp9 * t * Math.sin(now * 11 + ang * 2 + L.side * 1.7);
      pa.setXYZ(i, x * rs, y + 0.03 * airF * t, z * rs - 0.07 * sp9 * t * t);
    }
    pa.needsUpdate = true; T.geometry.computeVertexNormals();
  }
  updateNecklace(dt);
  tailP.rotation.x = A('tlx', clamp(hs * 0.1, 0, 0.55) + (s === 'air' ? 0.5 * smooth(clamp(-pl.vel.y / 8, 0, 1)) : 0) + 0.12 * Math.sin(now * 8.5) * Math.min(1, hs / 6), [40, 5]);
  tailP.rotation.z = A('tlz', 0.12 + 0.1 * Math.sin(now * 6.1) * Math.min(1, hs / 6) - 0.25 * root.rotation.z, [40, 5]);
  if (!AN.staffInHand && AN.swapT === 0) {                         // en la espalda se mece con los pasos y los saltos
    staff.rotation.z = 0.78 + A('stz', clamp((SPR.rootY ? -SPR.rootY.v : 0) * 0.08, -0.14, 0.14) + 0.035 * Math.sin(AN.phase) * AN.run, [70, 6]);
    staff.rotation.x = 0.06 + A('stx', clamp(-AN.acc * 0.6, -0.15, 0.15) + (s === 'air' ? -0.08 : 0), [60, 6]);
  }
  // bastón en la mano: apoyado en el suelo al estar quieto, atrás y abajo al correr
  if (STQ && AN.staffInHand) {
    const yaw = model.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
    let d, inner;
    if (AN.atk && AN.atk.set === 'staff') {
      const k = AN.atk.kind, u = clamp(AN.atk.t / AN.atk.dur, 0, 1), wind = smooth(u / 0.35), strike = smooth((u - 0.35) / 0.22);
      if (k === 'sweep') { const an = yaw + lerp(lerp(0, -2.1, wind), 1.25, strike); d = new V3(Math.sin(an), -0.12, Math.cos(an)); inner = 0.55; }
      else if (k === 'vault') {                                    // bastón clavado adelante, las manos arriba
        d = new V3(-fx * 0.45, 1, -fz * 0.45).normalize(); armR.wr.getWorldPosition(STQ.wp);
        const gy = pl.pos.y - (pl.ground ? 0 : Math.max(0, AN.gDist));
        inner = clamp(0.83 - (STQ.wp.y - gy) / d.y, -0.9, 0.9);
      }
      else if (k === 'thrust') { d = new V3(fx, -0.08, fz); inner = lerp(lerp(0.1, -0.3, wind), 0.75, strike); }
      else {
        const dn = k === 'air' ? 0.85 : 0.45, up = new V3(fx * 0.15, 1, fz * 0.15), w0 = new V3(-fx * 0.5, 0.85, -fz * 0.5), w1 = new V3(fx * 0.85, -dn, fz * 0.85);
        d = up.lerp(w0, wind).lerp(w1, strike); inner = 0.5;
      }
    } else if (AN.holdT > 0 && AN.holdT < 0.6 && s === 'idle') { const ang = (0.6 - AN.holdT) / 0.6 * Math.PI * 3; d = new V3(fx * Math.sin(ang), Math.cos(ang), fz * Math.sin(ang)); inner = 0; }   // lo hace girar antes de guardarlo
    else if (s === 'slide') { d = new V3(fx * 0.3, 1, fz * 0.3); inner = 0; }
    else if (moving || s === 'air' || s === 'skid' || s === 'dodge') { const lx = Math.cos(yaw), lz = -Math.sin(yaw); d = new V3(lx * 0.5 - fx * 0.3, 0.8, lz * 0.5 - fz * 0.3); inner = 0.48; }   // tomado de un extremo, cruzado por la espalda hacia arriba
    else {
      armR.wr.getWorldPosition(STQ.wp);
      d = new V3(-Math.cos(yaw) * 0.1 + fx * 0.08, 1, Math.sin(yaw) * 0.1 + fz * 0.08);
      inner = clamp(0.86 - (STQ.wp.y - pl.pos.y), -0.15, 0.4);
    }
    d.normalize(); STQ.qd.setFromUnitVectors(STQ.up, d);
    staff.parent.getWorldQuaternion(STQ.pq); STQ.pq.invert().multiply(STQ.qd);
    staff.quaternion.slerp(STQ.pq, 1 - Math.exp(-dt * (AN.atk || AN.holdT < 0.6 ? 45 : 14)));
    staffIn.position.y = lerp(staffIn.position.y, inner, 1 - Math.exp(-dt * 6));
  }
  // polvo
  for (const d of dust) {
    if (d.life <= 0) continue;
    d.life -= dt * 1.8; d.s.position.addScaledVector(d.v, dt);
    const sc = 0.35 + (1 - d.life) * 0.7; d.s.scale.set(sc, sc, sc);
    d.s.material.opacity = Math.max(0, d.life) * 0.5; if (d.life <= 0) d.s.visible = false;
  }
  // marcadores
  ROUTE.forEach((r, i) => {
    r.core.rotation.y += dt * 1.4; r.core.rotation.x += dt * 0.6;
    r.ring.rotation.y = now * 0.9 + i; r.ring.rotation.x = Math.PI / 2 + Math.sin(now + i) * 0.3;
    r.g.position.y = r.p[1] + Math.sin(now * 2 + i) * 0.12;
  });
}
