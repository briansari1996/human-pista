/* ---------- jugador ---------- */
const START = new V3(0, 0.2, 0);
const pl = {
  pos: START.clone(), vel: new V3(), h: 1.8, r: 0.35, ground: true, state: 'idle', t: 0,
  coyote: 0, jbuf: 0, sbuf: 0, wjCd: 0, lastWall: -1, hitSpeed: 0, hitT: 0,
  wallN: new V3(), wallT: new V3(), wrSpeed: 0, face: 0, landVy: 0, jumped: false,
  cs: new V3(), ct: new V3(), cdur: 0.35, exitV: new V3(), climbLabel: ''
};
pl.aim = new V3(); pl.aimMag = 0; pl.chg = 0;
pl.pj = null; pl.cl = null; pl.airAtk = false; pl.sideDodge = null;
function ov(b, x, y, z, h) { return x + pl.r > b.min.x && x - pl.r < b.max.x && y + h > b.min.y && y < b.max.y && z + pl.r > b.min.z && z - pl.r < b.max.z; }
function freeAt(x, y, z, h) { for (const b of boxes) if (ov(b, x, y, z, h)) return false; return true; }
let grounded = false;
function moveAxis(ax, d) {
  if (!d) return;
  pl.pos[ax] += d;
  for (const b of boxes) {
    if (!ov(b, pl.pos.x, pl.pos.y, pl.pos.z, pl.h)) continue;
    if (ax === 'y') {
      if (d < 0) { pl.pos.y = b.max.y; if (pl.vel.y < pl.landVy) pl.landVy = pl.vel.y; pl.vel.y = 0; grounded = true; }
      else { pl.pos.y = b.min.y - pl.h - 1e-4; pl.vel.y = Math.min(0, pl.vel.y); }
    } else {
      const rise = b.max.y - pl.pos.y;
      if (pl.ground && rise > 0 && rise <= 0.45 && freeAt(pl.pos.x, b.max.y + 1e-3, pl.pos.z, pl.h)) { pl.pos.y = b.max.y + 1e-3; continue; }
      pl.hitSpeed = Math.max(pl.hitSpeed, Math.hypot(pl.vel.x, pl.vel.z)); pl.hitT = 0.2;
      pl.pos[ax] = d > 0 ? b.min[ax] - pl.r - 1e-4 : b.max[ax] + pl.r + 1e-4;
      pl.vel[ax] = 0;
    }
  }
}
function probeWall(eIn) {
  const p = pl.pos, r = pl.r, e = eIn || 0.14; let best = null;
  for (const b of boxes) {
    if (b.id === 0) continue;
    if (!(b.min.y < p.y + pl.h - 0.2 && b.max.y > p.y + 0.4)) continue;
    const inZ = p.z + r > b.min.z + 0.05 && p.z - r < b.max.z - 0.05;
    const inX = p.x + r > b.min.x + 0.05 && p.x - r < b.max.x - 0.05;
    let n = null;
    if (inZ && Math.abs((p.x - r) - b.max.x) < e) n = new V3(1, 0, 0);
    else if (inZ && Math.abs(b.min.x - (p.x + r)) < e) n = new V3(-1, 0, 0);
    else if (inX && Math.abs((p.z - r) - b.max.z) < e) n = new V3(0, 0, 1);
    else if (inX && Math.abs(b.min.z - (p.z + r)) < e) n = new V3(0, 0, -1);
    if (n && (!best || b.max.y > best.box.max.y)) best = { box: b, n };
  }
  return best;
}
function canStand() { return freeAt(pl.pos.x, pl.pos.y, pl.pos.z, 1.8); }
function setState(s, label) {
  if (self.HM_SKST) { try { self.HM_SKST(s); } catch (e) {} }
  if (pl.state === s) return;
  pl.state = s; pl.t = 0;
  if (XP_STATE[s]) addXP(XP_STATE[s]);
  if (label) flash(label);
}
/* ---------- parkour: cornisas, distintas formas de pasar obstáculos y saltos precisos entre obstáculos cercanos ---------- */
function topUnder(x, z, maxY, r) {            // la superficie más alta bajo ese punto, sin pasar de maxY
  r = r === undefined ? pl.r : r; let top = -2, id = -1;
  for (const b of boxes) if (x + r > b.min.x && x - r < b.max.x && z + r > b.min.z && z - r < b.max.z && b.max.y <= maxY + 0.01 && b.max.y > top) { top = b.max.y; id = b.id; }
  return { y: top, id };
}
// travesía: el cuerpo sigue una trayectoria fija (sin chocar) y la animación se arma según la técnica
function startTraverse(kind, w, cs, ct, peak, dur, exitSp, label, o) {
  o = o || {};
  const n = w.n.clone(), sTot = Math.max(0.3, Math.hypot(ct.x - cs.x, ct.z - cs.z));
  pl.cl = { kind, cs: cs.clone(), ct: ct.clone(), peak, dur, exitSp, n, top: w.box.max.y, side: Math.random() < 0.5 ? 1 : -1, t: 0,
    sFace: o.sFace !== undefined ? o.sFace : pl.r + 0.06, sFar: o.sFar !== undefined ? o.sFar : sTot, sTot };
  pl.cs.copy(cs); pl.ct.copy(ct); pl.cdur = dur; pl.h = 1.8; pl.pj = null;
  pl.vel.set(0, 0, 0); pl.face = Math.atan2(-n.x, -n.z);
  setState('climb', label); sfx('step', 0.15);
  return true;
}
function traversePos(C, u) {
  if (C.kind === 'ledge' || C.kind === 'runup') {
    // agarre · tirón (sube el pecho al borde) · rodilla arriba y avanza · se para
    const r0 = C.kind === 'runup' ? 0.18 : 0, hang = C.top - 1.98, ys = Math.max(C.cs.y, hang);
    let y, h = 0;
    if (u < r0) y = lerp(C.cs.y, ys, smooth(u / r0));
    else {
      const v = (u - r0) / (1 - r0), grab = r0 > 0 ? 1 : smooth(v / 0.12), pull = smooth((v - 0.12) / 0.43), mount = smooth((v - 0.5) / 0.38);
      y = lerp(lerp(lerp(C.cs.y, ys, grab), C.top - 0.62, pull), C.ct.y, mount); h = mount;
    }
    return new V3(lerp(C.cs.x, C.ct.x, h), y, lerp(C.cs.z, C.ct.z, h));
  }
  if (C.kind === 'step') {                     // subida apoyando una mano y un pie
    const e = smooth(clamp((u - 0.22) / 0.78, 0, 1));
    const y = u < 0.55 ? lerp(C.cs.y, C.peak, smooth(u / 0.55)) : lerp(C.peak, C.ct.y, smooth((u - 0.55) / 0.45));
    return new V3(lerp(C.cs.x, C.ct.x, e), y, lerp(C.cs.z, C.ct.z, e));
  }
  // vaults: avanza parejo, sube antes del borde, cruza por encima y baja al otro lado
  const s = u * C.sTot, rise = smooth(s / Math.max(0.35, C.sFace + 0.1)), fall = smooth((s - C.sFar) / Math.max(0.3, C.sTot - C.sFar));
  const y = lerp(lerp(C.cs.y, C.peak, rise), C.ct.y, fall) + 0.08 * Math.sin(Math.PI * clamp((s - C.sFace) / Math.max(0.1, C.sFar - C.sFace), 0, 1));
  return new V3(lerp(C.cs.x, C.ct.x, u), y, lerp(C.cs.z, C.ct.z, u));
}
// cornisa o subida: según la altura se sube apoyando una mano, corre por el muro y se agarra, o trepa desde colgado
function tryMantle(w, reach, dur, label) {
  const top = w.box.max.y, dh = top - pl.pos.y;
  if (dh < 0.3 || dh > reach) return false;
  const tgt = pl.pos.clone().addScaledVector(w.n, -(pl.r * 2 + 0.25)); tgt.y = top + 0.01;
  if (!freeAt(tgt.x, tgt.y, tgt.z, 1.8)) return false;
  const sp = Math.max(Math.hypot(pl.vel.x, pl.vel.z), pl.hitSpeed);
  const kind = dh > 1.45 ? (pl.ground && sp > 3 ? 'runup' : 'ledge') : 'step';
  if (!LEARN.parkour && (kind !== 'step' || dh > 1.0)) return false;   // al comienzo el niño solo sube cornisas bajas                  // trepar cornisas: lo enseña la primera bendición
  const d = kind === 'step' ? clamp(0.3 + dh * 0.12, 0.3, 0.46) : kind === 'runup' ? 0.68 : clamp(0.62 + (dh - 1.45) * 0.08, 0.62, 0.8);
  return startTraverse(kind, w, pl.pos, tgt, top + 0.05, d, Math.min(Math.max(sp, 3), P.speed * 0.8), label || (kind === 'step' ? 'Subir' : 'Trepar cornisa'));
}
// mira adelante: primer obstáculo bajo en esa dirección (para empezar el vault antes de chocar)
function probeAhead(dir, dist) {
  const px = pl.pos.x, pz = pl.pos.z, y0 = pl.pos.y; let best = null;
  for (const b of boxes) {
    if (!b.id) continue;
    const dh = b.max.y - y0; if (dh < 0.3 || dh > 1.45 || b.min.y > y0 + 0.3) continue;
    const mnx = b.min.x - pl.r, mxx = b.max.x + pl.r, mnz = b.min.z - pl.r, mxz = b.max.z + pl.r;
    let t0 = 0, t1 = dist, nx = 0, nz = 0, ok = true;
    if (Math.abs(dir.x) < 1e-6) { if (px < mnx || px > mxx) ok = false; }
    else { let a = (mnx - px) / dir.x, c = (mxx - px) / dir.x, sn = -1; if (a > c) { const t = a; a = c; c = t; sn = 1; } if (a > t0) { t0 = a; nx = sn; nz = 0; } t1 = Math.min(t1, c); }
    if (ok && Math.abs(dir.z) < 1e-6) { if (pz < mnz || pz > mxz) ok = false; }
    else if (ok) { let a = (mnz - pz) / dir.z, c = (mxz - pz) / dir.z, sn = -1; if (a > c) { const t = a; a = c; c = t; sn = 1; } if (a > t0) { t0 = a; nx = 0; nz = sn; } t1 = Math.min(t1, c); }
    if (!ok || t0 > t1 || t0 <= 0 || (!nx && !nz)) continue;
    if (-(dir.x * nx + dir.z * nz) < 0.55) continue;                // solo si va más o menos de frente
    if (!best || t0 < best.d) best = { box: b, n: new V3(nx, 0, nz), d: t0 };
  }
  return best;
}
// valla o muro bajo: lo pasa por encima con una técnica distinta según la altura, la velocidad y un poco de azar
function tryVault(w, hs, dEntry) {
  if (!LEARN.parkour) return dEntry < 0.25 ? tryMantle(w, 1.45, 0.3) : false;
  const b = w.box, top = b.max.y, dh = top - pl.pos.y;
  if (dh < 0.3 || dh > 1.45) return false;
  const depth = w.n.x !== 0 ? b.max.x - b.min.x : b.max.z - b.min.z;
  if (depth > 1.9 || hs < 2.6) return dEntry < 0.25 ? tryMantle(w, 1.45, 0.3) : false;   // ancho o va lento: se sube encima
  const dir = new V3(-w.n.x, 0, -w.n.z);
  const sFace = dEntry + pl.r, sFar = sFace + depth, land = pl.pos.clone().addScaledVector(dir, dEntry + depth + pl.r * 2 + 0.45 + hs * 0.08);
  const g = topUnder(land.x, land.z, top - 0.05);
  if (pl.pos.y - g.y > 2.6 || !freeAt(land.x, g.y + 0.01, land.z, 1.8)) return dEntry < 0.25 ? tryMantle(w, 1.45, 0.3) : false;
  const mid = pl.pos.clone().addScaledVector(dir, (sFace + sFar) / 2);
  if (!freeAt(mid.x, top + 0.02, mid.z, 1.0)) return false;
  land.y = g.y + 0.001;
  const rnd = Math.random(); let kind;
  if (dh < 0.75) kind = rnd < 0.5 ? 'speed' : rnd < 0.82 ? 'lazy' : 'reverse';
  else if (hs > P.speed * 0.8) kind = rnd < 0.45 ? 'kong' : rnd < 0.75 ? 'dash' : rnd < 0.9 ? 'speed' : 'reverse';
  else kind = rnd < 0.45 ? 'speed' : rnd < 0.8 ? 'lazy' : 'kong';
  if (kind === pl.lastVault && Math.random() < 0.65) kind = { speed: 'lazy', lazy: 'kong', kong: 'dash', dash: 'speed', reverse: 'kong' }[kind];   // varía para no repetir
  pl.lastVault = kind;
  const sTot = Math.hypot(land.x - pl.pos.x, land.z - pl.pos.z), sp = Math.max(hs, 5.5) * (kind === 'kong' ? 1.05 : 1);
  const clear = { speed: -0.22, lazy: -0.15, kong: 0.12, dash: 0, reverse: 0 }[kind];
  const names = { speed: 'Speed vault', lazy: 'Lazy vault', kong: 'Kong vault', dash: 'Dash vault', reverse: 'Reverse vault' };
  return startTraverse(kind, w, pl.pos, land, top + clear, clamp(sTot / sp, 0.36, 0.75), Math.max(hs * (kind === 'kong' ? 1.06 : 0.97), 4), names[kind], { sFace, sFar });
}
// salto preciso: si al saltar hay un obstáculo cercano adelante, calcula el arco para caer justo pasando el borde
// (o colgado de la cornisa si es muy alto). Solo con obstáculos cercanos entre sí.
function planPrecision(charge) {
  if (!HMP(2)) return;                                           // saltos de precisión: Trepar Nv 2
  if (pl.state !== 'air' || pl.cl) return;
  const hs = Math.hypot(pl.vel.x, pl.vel.z); let dx, dz;
  if (hs > 1.2) { dx = pl.vel.x / hs; dz = pl.vel.z / hs; }
  else if (pl.aimMag > 0.2) { dx = pl.aim.x; dz = pl.aim.z; }
  else return;
  const maxD = 3.2 + hs * 0.42 + 2.5 * (charge || 0), py = pl.pos.y, under = topUnder(pl.pos.x, pl.pos.z, py + 0.05, 0.05);
  let best = null, bs = 1e9;
  for (const b of boxes) {
    if (!b.id || b.id === under.id) continue;
    const w = b.max.x - b.min.x, dp = b.max.z - b.min.z; if (Math.min(w, dp) < 0.8) continue;   // muros finos: esos se pasan con vault
    const top = b.max.y, dy = top - py; if (dy < -4 || dy > 3.35) continue;
    const cx = clamp(pl.pos.x, b.min.x, b.max.x), cz = clamp(pl.pos.z, b.min.z, b.max.z);
    let vx = cx - pl.pos.x, vz = cz - pl.pos.z; const d = Math.hypot(vx, vz);
    if (d < 0.9 || d > maxD) continue;
    if (Math.abs(dy) < 0.35 && d < 1.8) continue;                      // eso se pasa caminando
    const dot = (vx * dx + vz * dz) / d; if (dot < 0.8) continue;
    vx /= d; vz /= d;
    // cara del borde por donde llega
    const n = cx <= b.min.x + 1e-4 ? new V3(-1, 0, 0) : cx >= b.max.x - 1e-4 ? new V3(1, 0, 0) : cz <= b.min.z + 1e-4 ? new V3(0, 0, -1) : new V3(0, 0, 1);
    const along = n.x !== 0 ? w : dp;
    if (dy <= 1.45 && along < 1.55 && under.y < 0.3) continue;          // valla baja y angosta desde el suelo: se salta por encima o se pasa con vault
    if (dy < 0.5 && under.y < 0.3) continue;                            // desde el suelo solo hacia arriba
    let ex, ez, ey, ledge = false;
    if (dy > 2.4) { ledge = true; ex = cx + n.x * (pl.r + 0.08); ez = cz + n.z * (pl.r + 0.08); ey = top - 1.98; if (!freeAt(ex, ey, ez, 1.8)) continue; }
    else {
      const ins = Math.min(0.55, Math.min(w, dp) * 0.5 - 0.05);
      ex = clamp(cx + vx * ins, b.min.x + 0.25, b.max.x - 0.25); ez = clamp(cz + vz * ins, b.min.z + 0.25, b.max.z - 0.25); ey = top + 0.001;
      if (!freeAt(ex, ey + 0.01, ez, 1.8)) continue;
    }
    const score = d * (1.6 - dot) + Math.abs(dy) * 0.25 + (ledge ? 1.2 : 0);
    if (score < bs) { bs = score; best = { b, ex, ey, ez, d, dy, ledge, n, vx, vz }; }
  }
  if (!best) return;
  const T = clamp(0.42 + best.d * 0.085 + Math.max(0, best.dy) * 0.07, 0.46, 1.05);
  const Dy = best.ey - py, hh = (best.ledge ? 0.3 : clamp(0.45 + best.d * 0.1, 0.55, 1.3)) + Math.max(0, Dy) * 0.5;
  for (let k = 1; k < 10; k++) {                                       // la trayectoria tiene que estar libre
    const u = k / 10, x = lerp(pl.pos.x, best.ex, u), z = lerp(pl.pos.z, best.ez, u), y = py + Dy * u + 4 * hh * u * (1 - u);
    if (!freeAt(x, y + 0.02, z, 1.7)) return;
  }
  pl.pj = { s: pl.pos.clone(), e: new V3(best.ex, best.ey, best.ez), T, t: 0, Dy, hh, ledge: best.ledge, box: best.b, n: best.n };
  pl.face = Math.atan2(best.vx, best.vz);
  if (best.ledge) flash('A la cornisa'); else if (best.d > 2.2 || Math.abs(best.dy) > 0.9) flash('Salto preciso');
}
// rueda lateral en el aire: saltar justo después (o durante) una esquiva hacia el lado
function cartwheel(dir) {
  if (!HMA(3)) return;
  const s = dir === 'left' ? 1 : -1, lx = Math.cos(pl.face) * s, lz = -Math.sin(pl.face) * s;
  pl.vel.x = lx * 4.4; pl.vel.z = lz * 4.4; pl.vel.y = P.jump * 0.7;   // más pausada: menos hacia el lado, más arriba
  pl.ground = false; pl.jbuf = 0; pl.jumped = false; pl.trick = false; pl.sideDodge = null; pl.pj = null; pl.coyote = 0; pl.h = 1.8;
  setState('air', 'Voltereta lateral'); AN.airStyle = 'tuck';
  AN.sideDir = -s; AN.sideDur = airTimeFor(pl.vel.y) * 0.9; AN.sideT = 1e-4; AN.cart = true;
  addXP(8); puff(pl.pos, 3, 0.4);
}
// segundo salto en el aire: truco según hacia dónde empujas el stick
function doTrick(inp) {
  if (!HMA(3)) { pl.jbuf = 0; return; }
  pl.jbuf = 0; pl.trick = false; pl.jumped = false; if (!pl.pj) pl.vel.y = Math.max(pl.vel.y, 5);
  const ix = inp.x, iy = inp.y, im = Math.hypot(ix, iy); pl.trickN = (pl.trickN || 0) + 1;
  AN.spinTurns = 1; AN.spinDur = 0.5; AN.trk = null; AN.cart = false;
  let kind;
  if (im > 0.4 && Math.abs(ix) > Math.abs(iy) * 1.2) kind = 'side';
  else if (im > 0.4 && iy > 0) kind = pl.trickN % 2 ? 'mortal' : 'tornillo';
  else kind = ['giro', 'split', 'mariposa', 'doble'][pl.trickN % 4];
  if (kind === 'mortal') { AN.flipDur = 0.55; AN.flipT = 1e-4; flash('Mortal'); }
  else if (kind === 'tornillo') { AN.flipDur = 0.72; AN.flipT = 1e-4; AN.spinDur = 0.72; AN.spinT = 1e-4; flash('Tornillo'); }
  else if (kind === 'side') { AN.sideDir = ix > 0 ? 1 : -1; AN.sideDur = 0.6; AN.sideT = 1e-4; flash('Mortal lateral'); }
  else if (kind === 'giro') { AN.spinT = 1e-4; flash('Giro'); }
  else if (kind === 'doble') { AN.spinTurns = 2; AN.spinDur = 0.75; AN.spinT = 1e-4; flash('Giro doble'); }
  else if (kind === 'split') { AN.trk = { kind, t: 0, dur: 0.6 }; flash('Split'); }
  else { AN.trk = { kind: 'mariposa', t: 0, dur: 0.7 }; AN.spinDur = 0.7; AN.spinT = 1e-4; flash('Mariposa'); }
  addXP(kind === 'tornillo' || kind === 'mariposa' || kind === 'doble' ? 8 : 5);
}
// cinemática inversa del brazo (brazo 0,32 m, antebrazo + mano 0,335 m) en el plano de avance del torso
function armIK(z, y) {
  const A = 0.32, B = 0.335, mx = (A + B) * 0.995; let d = Math.hypot(z, y);
  if (d > mx) { z *= mx / d; y *= mx / d; d = mx; } d = Math.max(d, 0.12);
  const th = Math.atan2(-z, -y), al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), be = Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  return [th + al, -(Math.PI - be)];
}
// manos plantadas en el borde: calcula el hombro con las rotaciones reales de la columna y lleva la mano al punto
function applyHandIK(H, C) {
  let z = root.position.z, y = root.position.y, a = root.rotation.x;
  const seg = (len, rot) => { z += len * Math.sin(a); y += len * Math.cos(a); a += rot; };
  seg(0.06, spine.rotation.x); seg(0.14, spine2.rotation.x); seg(0.12, chest.rotation.x); seg(0.23, 0);
  const yaw = model.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), mp = model.position;
  for (const [arm, T, sd] of [[armL, H.L, 1], [armR, H.R, -1]]) {
    if (!T) continue;
    const wx = C.cs.x - C.n.x * T.along, wz = C.cs.z - C.n.z * T.along, wy = C.top + 0.02;
    const tz = (wx - mp.x) * fx + (wz - mp.z) * fz - z, ty = wy - mp.y - y;
    const lz = -ty * Math.sin(a) + tz * Math.cos(a), ly = ty * Math.cos(a) + tz * Math.sin(a);
    const [sh, el] = armIK(lz, ly);
    arm.sh.rotation.x = lerp(arm.sh.rotation.x, sh, H.w); arm.el.rotation.x = lerp(arm.el.rotation.x, el, H.w);
    arm.sh.rotation.z = lerp(arm.sh.rotation.z, 0.06 * sd, H.w * 0.7); arm.sh.rotation.y = lerp(arm.sh.rotation.y, 0, H.w * 0.7);
  }
}
function airTimeFor(vy) {                     // tiempo de vuelo hasta volver a la misma altura (incluye la flotación en la cima)
  const g = P.grav, h = 3.5, gh = g * 0.55;
  return vy > h ? 2 * (vy - h) / g + 2 * h / gh : 2 * vy / gh;
}
function jump(long) {
  if (tryEnemyVault()) return;
  AN.airStyle = Math.hypot(pl.vel.x, pl.vel.z) > P.speed * 0.78 ? 'leap' : 'tuck';
  pl.vel.y = P.jump * (long ? 0.92 : 1);
  if (long) { pl.vel.x *= 1.15; pl.vel.z *= 1.15; }
  pl.ground = false; pl.jbuf = 0; pl.coyote = 0; pl.jumped = true; pl.h = 1.8;
  setState('air', long ? 'Voltereta' : null);
  puff(pl.pos, 3, 0.5);
  if (!long) planPrecision(0);
}
// salto cargado desde quieto: más alto y, si apuntas con el stick, salta con precisión hacia ese lado
function chargedJump() {
  if (!HMA(2)) { jump(false); return; }
  if (tryEnemyVault()) return;
  const c = pl.chg || 0;
  pl.vel.y = P.jump * lerp(1, 1.42, c);
  if (pl.aimMag > 0.2) { const d = lerp(2.5, 7.5, c) * pl.aimMag; pl.vel.x = pl.aim.x * d; pl.vel.z = pl.aim.z * d; }
  pl.ground = false; pl.jbuf = 0; pl.coyote = 0; pl.jumped = false; pl.h = 1.8;
  AN.airStyle = c > 0.4 && pl.aimMag > 0.2 ? 'long' : 'tuck';
  setState('air', c > 0.6 ? 'Gran salto' : null);
  puff(pl.pos, 4 + Math.round(c * 6), 0.4 + c * 0.6);
  if (c > 0.3) addXP(Math.round(10 * c));
  planPrecision(c);
}
function runChargedJump() {
  if (!HMA(2)) { jump(false); return; }                   // salto largo cargado en carrera
  if (tryEnemyVault()) return;
  const c = smooth(pl.chg || 0);
  pl.vel.y = P.jump * lerp(1, 1.28, c); pl.vel.x *= lerp(1, 1.45, c); pl.vel.z *= lerp(1, 1.45, c);
  pl.ground = false; pl.jbuf = 0; pl.coyote = 0; pl.jumped = false; pl.h = 1.8;
  AN.airStyle = c > 0.3 ? 'long' : 'leap'; setState('air', c > 0.5 ? 'Salto largo' : null);
  puff(pl.pos, 3 + Math.round(c * 5), 0.5); if (c > 0.3) addXP(Math.round(8 * c));
  planPrecision(c);
}
function wallJump(w, fromRun) {
  addXP(8);
  AN.airStyle = 'tuck';
  const along = fromRun ? pl.wallT.clone().multiplyScalar(pl.wrSpeed * 0.85) : new V3(pl.vel.x, 0, pl.vel.z).multiplyScalar(0.4);
  pl.vel.set(w.n.x * 7.5 + along.x, P.jump * 0.98, w.n.z * 7.5 + along.z);
  pl.jbuf = 0; pl.wjCd = 0.22; pl.lastWall = w.box.id; pl.jumped = true;
  setState('air', 'Salto de pared');
  puff(pl.pos.clone().addScaledVector(w.n, -0.3).setY(pl.pos.y + 0.6), 4, 0.3);
}