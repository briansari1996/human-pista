try {   // Parkour fluido estilo Spider-Man (1) · Tanda 3 del plan de animación: el mundo se vuelve parkour
/* Va encima del parkour que ya existía (07 vallas, cornisas, salto preciso, trucos; 16 simulación) sin reemplazarlo:
   3.1 Lectura de obstáculos: cada caja se clasifica sola por su forma (bajo, medio, alto, muro, viga, poste, plataforma, escalón)
       y queda marcada con lo que se puede hacer ahí. Funciona con lo que pongas en el Creator. Los huecos se leen al correr.
   3.2 Carrera libre: corriendo a fondo (stick al máximo un instante, o Shift en teclado) el niño pasa solo lo que tiene adelante:
       salta los huecos con arco exacto, sube cornisas sin chocar, entra a correr por la pared si el muro viene en diagonal,
       y conserva la velocidad entre un movimiento y otro (cadena). Al soltar, vuelve el control normal.
   3.3 Salto preciso mejorado: punto de caída con arco (como el del lobo) mientras cargas o corres libre; también apunta a postes
       y vigas angostas (cae al centro y se equilibra); si un salto queda corto, se agarra del borde y sube.
   3.4 Doble salto natural: recoge las piernas, aro de energía bajo los pies, brazos que suben, un instante suspendido arriba;
       hacia atrás = mortal atrás. El lobo: su salto espectral también queda suspendido un instante en la cima.
   3.5 Aterrizajes según la caída: suave, de rodillas, rodada si viene rápido, y pose heroica (rodilla y mano al suelo) si cae alto.
   3.6 Cámara de parkour: en carrera libre se aleja un poco para ver lo que viene.
   Ajustes → Parkour: carrera libre automática o apagada, y el punto de salto visible o no.  self.HM_PK para el Laboratorio y las pruebas. */
const PK = (() => {
  const LS = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === '1'; } catch (e) { return d; } };
  const CFG = { fr: LS('hm-pk-fr', true), mark: LS('hm-pk-mk', true), labels: false };
  const S = { fr: false, frT: 0, chain: 0, chainT: 0, inSp: 0, peak: -1e9, dj: null, hero: null, bal: null, narrow: null, prevS: 'idle', mk: null, mkT: 0, slowT: 0, last: '', camK: 1, stats: { gaps: 0, catches: 0, narrow: 0, heroes: 0, rolls: 0, backflips: 0, chainMax: 0 } };
  const _v = new V3();

  /* ---------- 3.1 lectura de obstáculos ---------- */
  const INFO = new WeakMap(); let infoN = -1;
  const NOMBRE = { arbol: 'Árbol', escalon: 'Escalón', bajo: 'Bajo', medio: 'Medio', alto: 'Alto', muro: 'Muro', viga: 'Viga', poste: 'Poste', plataforma: 'Plataforma' };
  const HACER = { arbol: ['anclarse', 'trepar a saltos', 'saltar a otro árbol'], escalon: ['pisar'], bajo: ['vault', 'saltar encima'], medio: ['kong', 'dash', 'subir'], alto: ['trepar corriendo', 'salto preciso'],
    muro: ['correr por la pared', 'anclarse (mantén salto)', 'rebote'], viga: ['equilibrio', 'salto preciso'], poste: ['salto preciso', 'equilibrio'], plataforma: ['salto preciso', 'trepar'] };
  function floorUnder(b) {                                      // lo que tiene debajo (otra caja o el suelo)
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2; let f = b.min.y > 0.05 ? -2 : 0;
    for (const o of boxes) if (o !== b && o.max.y <= b.min.y + 0.05 && o.max.y > f && cx > o.min.x && cx < o.max.x && cz > o.min.z && cz < o.max.z) f = o.max.y;
    return f < -1 ? b.min.y : f;
  }
  function classify(b) {
    let I = INFO.get(b); if (I) return I;
    const w = Math.min(b.max.x - b.min.x, b.max.z - b.min.z), L = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), h = b.max.y - floorUnder(b);
    let k;
    if (b.tree) k = 'arbol';
    else if (h < 0.3) k = 'escalon';
    else if (w < 0.8 && L < 0.8) k = 'poste';
    else if (w < 0.8 && L >= 5 && h < 2.5) k = 'viga';                         // larga y angosta (una valla de 3 m es «bajo» o «medio»)
    else if (h < 0.75) k = 'bajo';
    else if (h < 1.45) k = w > 1.9 ? 'plataforma' : 'medio';
    else if (h < 2.45) k = w > 1.9 ? 'plataforma' : 'alto';
    else k = L >= 2 ? 'muro' : 'alto';
    I = { k, h: +h.toFixed(2), w: +w.toFixed(2), L: +L.toFixed(2), hacer: HACER[k] };
    INFO.set(b, I); return I;
  }
  const narrowBox = b => b && b.id && Math.min(b.max.x - b.min.x, b.max.z - b.min.z) < 0.8;
  function boxUnder(x, z, y) {
    let top = -1e9, best = null;
    for (const b of boxes) if (x + 0.05 > b.min.x && x - 0.05 < b.max.x && z + 0.05 > b.min.z && z - 0.05 < b.max.z && b.max.y <= y + 0.06 && b.max.y > top) { top = b.max.y; best = b; }
    return best;
  }
  // rayo hacia adelante: primera cara de caja con altura en [dhMin, dhMax] (como probeAhead pero con rango)
  function rayAhead(dir, dist, dhMin, dhMax) {
    const px = pl.pos.x, pz = pl.pos.z, y0 = pl.pos.y; let best = null;
    for (const b of boxes) {
      if (!b.id) continue; const dh = b.max.y - y0; if (dh < dhMin || dh > dhMax || b.min.y > y0 + 0.3) continue;
      const mnx = b.min.x - pl.r, mxx = b.max.x + pl.r, mnz = b.min.z - pl.r, mxz = b.max.z + pl.r;
      let t0 = 0, t1 = dist, nx = 0, nz = 0, ok = true;
      if (Math.abs(dir.x) < 1e-6) { if (px < mnx || px > mxx) ok = false; }
      else { let a = (mnx - px) / dir.x, c = (mxx - px) / dir.x, sn = -1; if (a > c) { const t = a; a = c; c = t; sn = 1; } if (a > t0) { t0 = a; nx = sn; nz = 0; } t1 = Math.min(t1, c); }
      if (ok && Math.abs(dir.z) < 1e-6) { if (pz < mnz || pz > mxz) ok = false; }
      else if (ok) { let a = (mnz - pz) / dir.z, c = (mxz - pz) / dir.z, sn = -1; if (a > c) { const t = a; a = c; c = t; sn = 1; } if (a > t0) { t0 = a; nx = 0; nz = sn; } t1 = Math.min(t1, c); }
      if (!ok || t0 > t1 || t0 <= 0 || (!nx && !nz)) continue;
      if (!best || t0 < best.d) best = { box: b, n: new V3(nx, 0, nz), d: t0, dot: -(dir.x * nx + dir.z * nz) };
    }
    return best;
  }

  /* ---------- 3.3 salto preciso: también a postes y vigas angostas ---------- */
  function narrowTarget(charge) {
    if (!HMP(2) || pl.state !== 'air' || pl.cl || pl.pj) return;
    const hs = Math.hypot(pl.vel.x, pl.vel.z); let dx, dz;
    if (hs > 1.2) { dx = pl.vel.x / hs; dz = pl.vel.z / hs; } else if (pl.aimMag > 0.2) { dx = pl.aim.x; dz = pl.aim.z; } else return;
    const maxD = 3.2 + hs * 0.42 + 2.5 * (charge || 0), py = pl.pos.y; let best = null, bs = 1e9;
    for (const b of boxes) {
      if (!narrowBox(b)) continue;
      const dy = b.max.y - py; if (dy < -2.6 || dy > 2.4) continue;
      const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z, cx0 = (b.min.x + b.max.x) / 2, cz0 = (b.min.z + b.max.z) / 2;
      // viga: el punto de la línea central más cercano a la dirección del salto; poste: el centro
      let ex = cx0, ez = cz0;
      if (sx >= 0.8) ex = clamp(pl.pos.x + dx * Math.abs(cz0 - pl.pos.z) / Math.max(0.2, Math.abs(dz)), b.min.x + 0.3, b.max.x - 0.3);
      if (sz >= 0.8) ez = clamp(pl.pos.z + dz * Math.abs(cx0 - pl.pos.x) / Math.max(0.2, Math.abs(dx)), b.min.z + 0.3, b.max.z - 0.3);
      let vx = ex - pl.pos.x, vz = ez - pl.pos.z; const d = Math.hypot(vx, vz); if (d < 0.9 || d > maxD) continue;
      const dot = (vx * dx + vz * dz) / d; if (dot < 0.75) continue;
      if (!freeAt(ex, b.max.y + 0.01, ez, 1.8)) continue;
      const sc = d * (1.6 - dot) + Math.abs(dy) * 0.2; if (sc < bs) { bs = sc; best = { b, ex, ez, ey: b.max.y + 0.001, d, dy, vx: vx / d, vz: vz / d }; }
    }
    if (!best) return;
    const T = clamp(0.44 + best.d * 0.085 + Math.max(0, best.dy) * 0.07, 0.48, 1.05), Dy = best.ey - py, hh = clamp(0.5 + best.d * 0.1, 0.6, 1.3) + Math.max(0, Dy) * 0.5;
    for (let k = 1; k < 9; k++) { const u = k / 10, x = lerp(pl.pos.x, best.ex, u), z = lerp(pl.pos.z, best.ez, u), y = py + Dy * u + 4 * hh * u * (1 - u); if (!freeAt(x, y + 0.02, z, 1.7)) return; }
    pl.pj = { s: pl.pos.clone(), e: new V3(best.ex, best.ey, best.ez), T, t: 0, Dy, hh, ledge: false, box: best.b, n: new V3(0, 1, 0), narrow: true };
    pl.face = Math.atan2(best.vx, best.vz); flash(classify(best.b).k === 'poste' ? 'Salto al poste' : 'Salto a la viga');
  }
  { const pp0 = planPrecision; planPrecision = function (c) { pp0(c); try { if (!pl.pj) narrowTarget(c); } catch (e) {} if (pl.pj) markChain('preciso'); }; }

  // vista previa del salto (sin saltar): mismo cálculo, con el estado devuelto tal cual
  function preview(c) {
    const s0 = pl.state, pj0 = pl.pj, f0 = pl.face, fl = flash, vy = pl.vel.y, ch = S.chain, ct = S.chainT; let r = null;
    pl.state = 'air'; pl.pj = null; flash = () => {}; S.noChain = true;
    try { planPrecision(c); r = pl.pj; } catch (e) {}
    S.noChain = false; pl.pj = pj0; pl.state = s0; pl.face = f0; pl.vel.y = vy; flash = fl; S.chain = ch; S.chainT = ct;
    return r;
  }
  /* marcador: aro + punto + arco de puntitos del color de la energía */
  const MK = (() => {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const mat = op => new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.2, 36), mat(0.55)), dot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), mat(0.7));
    ring.rotation.x = dot.rotation.x = -Math.PI / 2; g.add(ring, dot);
    const NA = 7, pos = new Float32Array(NA * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffe2a0, size: 0.06, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; pts.visible = false; scene.add(pts);
    let a = 0, col = ''; const UPV = new V3(0, 1, 0);
    function show(J, dt, now) {
      a = lerp(a, J ? 1 : 0, 1 - Math.exp(-dt * 12)); g.visible = pts.visible = a > 0.02; if (!g.visible) return;
      const c = ecol(); if (c !== col) { col = c; ring.material.color.set(c); dot.material.color.set(c); pts.material.color.set(c); }
      if (J) {
        g.position.set(J.e.x, J.e.y + 0.03, J.e.z); const p = 1 + 0.08 * Math.sin(now * 6);
        if (J.anc) { g.quaternion.setFromUnitVectors(UPV, new V3(J.anc.n.x, 0, J.anc.n.z)); g.position.addScaledVector(J.anc.n, -0.3); g.position.y += 0.35; } else g.quaternion.identity();   // en un tronco o muro el aro queda de pie sobre la superficie
        ring.scale.setScalar(p * (J.narrow ? 0.8 : 1)); dot.scale.setScalar(J.ledge ? 0.6 : 1);
        for (let i = 0; i < NA; i++) { const u = 0.3 + 0.7 * (i + 1) / (NA + 1); pos[i * 3] = lerp(J.s.x, J.e.x, u); pos[i * 3 + 2] = lerp(J.s.z, J.e.z, u); pos[i * 3 + 1] = J.s.y + J.Dy * u + 4 * J.hh * u * (1 - u) + 0.4; }
        geo.attributes.position.needsUpdate = true;
      }
      ring.material.opacity = 0.55 * a; dot.material.opacity = 0.7 * a; pts.material.opacity = 0.45 * a;
    }
    return { show };
  })();
  function ecol() { try { const N = self.HM_NINO3D, k = localStorage.getItem('hm-elem') || 'todo'; return ((N && N.ELEM && (N.ELEM[k] || N.ELEM.todo)) || [0, '#f2c14e'])[1]; } catch (e) { return '#f2c14e'; } }

  /* aro de energía bajo los pies (doble salto) */
  const RINGS = [];
  function ringFx(p, big) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.2, 32), new THREE.MeshBasicMaterial({ color: ecol(), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y - 0.02, p.z); scene.add(m); RINGS.push({ m, t: 0, d: big ? 0.5 : 0.36, s: big ? 3.2 : 2.4 });
  }
  function ringsStep(dt) {
    for (let i = RINGS.length - 1; i >= 0; i--) { const R = RINGS[i]; R.t += dt; const u = R.t / R.d;
      if (u >= 1) { scene.remove(R.m); R.m.geometry.dispose(); R.m.material.dispose(); RINGS.splice(i, 1); continue; }
      R.m.scale.setScalar(1 + R.s * smooth(u)); R.m.material.opacity = 0.85 * (1 - u); }
  }

  /* ---------- 3.4 doble salto natural ---------- */
  { const dt0 = doTrick; doTrick = function (inp) {
    if (!HMA(3)) return dt0(inp);
    AN.flipDir = 1; const ix = inp.x, iy = inp.y, im = Math.hypot(ix, iy);
    if (im > 0.4 && iy < -0.4 && Math.abs(ix) < Math.abs(iy) * 1.2) {          // tirar el stick hacia atrás: mortal atrás
      pl.jbuf = 0; pl.trick = false; pl.jumped = false; pl.trickN = (pl.trickN || 0) + 1; AN.trk = null; AN.cart = false;
      AN.flipDur = 0.62; AN.flipT = 1e-4; AN.flipDir = -1; pl.vel.x *= 0.55; pl.vel.z *= 0.55; flash('Mortal atrás'); addXP(7); S.stats.backflips++;
    } else dt0(inp);
    if (!pl.pj) pl.vel.y = Math.max(pl.vel.y, P.jump * 0.74);                   // segundo impulso de verdad (antes 5 m/s: se sentía débil)
    S.dj = { t: 0, h: 0 }; ringFx(pl.pos, false); puff(pl.pos, 3, 0.35); markChain('doble');
  }; }

  /* ---------- 3.2 carrera libre ---------- */
  function markChain(k) {
    if (S.noChain) return;
    S.chain = S.chainT > 0 ? S.chain + 1 : 1; S.chainT = 1.6; S.last = k; S.stats.chainMax = Math.max(S.stats.chainMax, S.chain);
  }
  // hueco adelante: busca el borde y el otro lado; si está al alcance, salta con arco exacto justo en el borde
  function gapJump(dir, hs) {
    const y0 = pl.pos.y, reach = 1.0 + hs * 0.14; let edge = -1;
    for (let s = 0.25; s <= reach; s += 0.15) { const g = topUnder(pl.pos.x + dir.x * s, pl.pos.z + dir.z * s, y0 + 0.3, 0.05).y; if (g < y0 - 0.7) { edge = s; break; } }
    if (edge < 0 || edge > 0.3 + hs * 0.045) return false;                      // todavía no llega al borde
    const gEdge = topUnder(pl.pos.x + dir.x * (edge + 0.2), pl.pos.z + dir.z * (edge + 0.2), y0 + 0.3, 0.05).y;
    const far = edge + 2.2 + hs * 0.55;
    for (let s = edge + 0.6; s <= far; s += 0.2) {
      const x = pl.pos.x + dir.x * s, z = pl.pos.z + dir.z * s, g = topUnder(x, z, y0 + 1.2, 0.12).y;
      if (g > y0 - 1.4 && g > gEdge + 0.5) {                                   // el otro lado (más alto que el fondo del hueco)
        const ex = pl.pos.x + dir.x * (s + 0.35), ez = pl.pos.z + dir.z * (s + 0.35), eg = topUnder(ex, ez, y0 + 1.2, 0.12).y;
        if (Math.abs(eg - g) > 0.05 || !freeAt(ex, g + 0.01, ez, 1.8)) return false;
        const D = s + 0.35, T = clamp(D / Math.max(hs, 5.5), 0.38, 1.0), Dy = g - y0, hh = clamp(0.45 + D * 0.07, 0.5, 1.1) + Math.max(0, Dy) * 0.5;
        for (let k = 1; k < 10; k++) { const u = k / 10, y = y0 + Dy * u + 4 * hh * u * (1 - u); if (!freeAt(lerp(pl.pos.x, ex, u), y + 0.02, lerp(pl.pos.z, ez, u), 1.7)) return false; }
        pl.pj = { s: pl.pos.clone(), e: new V3(ex, g + 0.001, ez), T, t: 0, Dy, hh, ledge: false, box: null, n: new V3(0, 1, 0) };
        pl.ground = false; pl.jbuf = 0; pl.coyote = 0; pl.jumped = false; pl.trick = true; pl.h = 1.8; pl.vel.y = 4;
        AN.airStyle = D > 4.2 ? 'long' : 'leap'; pl.face = Math.atan2(dir.x, dir.z);
        setState('air', D > 4.2 ? 'Salto largo' : 'Salto de hueco'); puff(pl.pos, 3, 0.5); sfx('step', 0.2);
        S.stats.gaps++; markChain('hueco'); return true;
      }
    }
    return false;
  }
  function freeRun(dt, hs) {
    const inp = { m: pl.wantMag || 0 }, shift = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const fast = pl.ground && (pl.state === 'run') && hs > P.speed * 0.72 && inp.m > 0.85;
    S.frT = (shift && inp.m > 0.3) || fast ? S.frT + dt : (pl.ground && pl.state !== 'climb' ? 0 : S.frT);
    const on = CFG.fr && LEARN.parkour && (S.frT > 0.22 || (shift && inp.m > 0.3)) && inp.m > 0.3 && !pl.guard && !AN.atk;
    if (on !== S.fr) { S.fr = on; hud(); }
    if (!on || !pl.ground || pl.state !== 'run' || hs < 3) return false;
    _v.set(pl.vel.x / hs, 0, pl.vel.z / hs);
    if (gapJump(_v, hs)) return true;
    // muro mediano adelante: sube corriendo sin chocar (antes esperaba al choque)
    const A = rayAhead(_v, 0.45 + hs * 0.09, 1.45, 2.45);
    if (A && A.dot > 0.7) { const w = { box: A.box, n: A.n }; if (tryMantle(w, 2.45, 0.6)) { markChain('cornisa'); return true; } }
    // muro alto en diagonal: un saltito y la carrera por pared del juego hace el resto
    if (HMP(3) && hs > 4.5) {
      const W = rayAhead(_v, 1.3 + hs * 0.06, 2.45, 99);
      if (W && W.dot > 0.2 && W.dot < 0.75 && W.d < 1.0 + hs * 0.05 && W.box.id !== pl.lastWall) { jump(false); pl.vel.y = P.jump * 0.62; flash('Carrera por la pared'); markChain('pared'); return true; }
    }
    return false;
  }

  /* ---------- HUD de la carrera libre ---------- */
  const pill = document.createElement('div'); pill.id = 'pkFr'; pill.hidden = true;
  pill.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:40;padding:5px 12px;border-radius:999px;background:rgba(18,15,26,.6);border:1px solid rgba(242,193,78,.55);color:#f2c14e;font:600 12px/1.2 system-ui,sans-serif;letter-spacing:.06em;pointer-events:none;transition:opacity .2s';
  document.body.appendChild(pill);
  let hudTxt = '';
  function hud() { const t = S.fr ? 'CARRERA LIBRE' + (S.chain > 1 && S.chainT > 0 ? ' · CADENA ×' + S.chain : '') : ''; if (t === hudTxt) return; hudTxt = t; pill.textContent = t; pill.hidden = !t; }

  /* ---------- simulación: antes y después de update() del juego ---------- */
  { const up0 = update; update = function (dt) {
    if (!(dt > 0)) return up0(dt);
    const g0 = pl.ground, s0 = pl.state, hs0 = Math.hypot(pl.vel.x, pl.vel.z);
    let took = false;
    try {
      if (!TL.on) took = freeRun(dt, hs0);
      // 3.3 agarre: un salto que queda corto contra un borde (sin tener que empujar el stick hacia el muro)
      if (!took && LEARN.parkour && pl.state === 'air' && !pl.pj && !pl.cl && pl.vel.y < 0.5 && hs0 > 1.5) {
        const w = probeWall(0.3);
        if (w) { const into = -(pl.vel.x * w.n.x + pl.vel.z * w.n.z) / hs0, dh = w.box.max.y - pl.pos.y;
          if (into > 0.75 && dh > 0.9 && dh < 2.3 && tryMantle(w, 2.3, 0.42, dh > 1.45 ? 'Agarre al borde' : 'Subir')) { S.stats.catches++; markChain('agarre'); took = true; } }
      }
      // 3.4 suspensión en la cima del doble salto
      if (S.dj && pl.state === 'air' && !pl.pj && Math.abs(pl.vel.y) < 1.8 && S.dj.h < 0.24) { pl.vel.y += P.grav * 0.32 * dt; S.dj.h += dt; }
    } catch (e) {}
    up0(dt);                                                                    // el juego sigue su cuadro normal (la travesía o el arco ya quedaron puestos)
    try { after(dt, g0, s0, hs0); } catch (e) {}
  }; }
  function after(dt, g0, s0, hs0) {
    const hs = Math.hypot(pl.vel.x, pl.vel.z);
    if (!pl.ground) S.peak = Math.max(S.peak, pl.pos.y);
    // cadena: velocidad que se conserva al salir de una travesía (valla, cornisa) en carrera libre
    if (s0 !== 'climb' && pl.state === 'climb') { S.inSp = Math.max(hs0, pl.hitSpeed || 0); if (!S.noChain) markChain('travesia'); }
    if (s0 === 'climb' && pl.state !== 'climb' && S.fr && S.inSp > 3) {
      const k = Math.max(hs, S.inSp * 0.97), fx = Math.sin(pl.face), fz = Math.cos(pl.face);
      if (hs < k) { pl.vel.x = fx * k; pl.vel.z = fz * k; }
    }
    if (s0 !== 'wallrun' && pl.state === 'wallrun') markChain('pared');
    if (S.chainT > 0) { S.chainT -= dt; if (S.chainT <= 0) S.chain = 0; }
    if (pl.ground && hs < P.speed * 0.4) S.chainT = Math.min(S.chainT, 0.3);
    hud();
    // 3.5 aterrizajes según la caída
    if (!g0 && pl.ground && pl.state !== 'dodge') {
      const drop = S.peak > -1e8 ? S.peak - pl.pos.y : 0; S.peak = -1e9; S.dj = null;
      const under = boxUnder(pl.pos.x, pl.pos.z, pl.pos.y);
      if (narrowBox(under)) {                                                     // poste o viga: cae al centro y se equilibra
        pl.vel.x *= 0.1; pl.vel.z *= 0.1; if (pl.state === 'run') setState('idle');
        S.bal = { t: 0, a: clamp(0.6 + drop * 0.15, 0.6, 1.2), sd: Math.random() < 0.5 ? 1 : -1 }; flash('Equilibrio'); S.stats.narrow++; markChain('equilibrio');
      } else if (drop > 3.4 && hs < 3.2 && pl.state !== 'roll' && pl.state !== 'slide') {   // caída alta casi en el lugar: pose heroica
        S.hero = { t: 0 }; pl.vel.x *= 0.15; pl.vel.z *= 0.15; setState('idle'); flash('Aterrizaje de héroe'); S.stats.heroes++;
        puff(pl.pos, 8, 0.9); ringFx(pl.pos, true); try { if (self.HM_SHAKE) self.HM_SHAKE(0.12); } catch (e) {}
      } else if (drop > 2.4 && hs > P.speed * 0.55 && LEARN.acro && pl.state !== 'roll' && pl.state !== 'slide') {   // rápido: rueda y sigue corriendo
        setState('roll', 'Rodar'); S.stats.rolls++; markChain('rodar');
      } else if (drop > 2.4) AN.land = Math.max(AN.land || 0, clamp(0.85 + (drop - 2.4) * 0.2, 0.85, 1.2));   // de rodillas: absorbe más
    }
    if (pl.ground) S.peak = -1e9;
    if (S.dj) { S.dj.t += dt; if (S.dj.t > 1.6) S.dj = null; }
    if (S.hero) { S.hero.t += dt; if (S.hero.t < 0.42) { pl.vel.x *= 0.6; pl.vel.z *= 0.6; } else if (S.hero.t < 0.7 && (pl.wantMag || 0) > 0.5) S.hero.t = 0.7; if (S.hero.t > 0.95 || !pl.ground) S.hero = null; }
    if (S.bal) { S.bal.t += dt; if (S.bal.t > 1.1) S.bal = null; }
    S.narrow = pl.ground && narrowBox(boxUnder(pl.pos.x, pl.pos.z, pl.pos.y)) ? 1 : 0;
    // 3.6 cámara: un poco más lejos en carrera libre (y más en el aire), vuelve suave
    const want = S.fr ? (pl.ground ? 1.1 : 1.16) : 1;
    S.camK = lerp(S.camK, want, 1 - Math.exp(-dt * 2)); pl.camK = S.camK;
  }

  /* ---------- cada cuadro: marcador, aros, etiquetas ---------- */
  function frame(dt, now) {
    ringsStep(dt);
    let J = null;
    if (CFG.mark && HMP(2) && !TL.on) {
      if (pl.pj) J = pl.pj;
      else if (pl.state === 'charge' || pl.state === 'runcharge' || (S.fr && pl.ground && pl.state === 'run')) {
        S.mkT -= dt; if (S.mkT <= 0) { S.mkT = 0.12; S.mk = preview(pl.state === 'run' ? 0 : pl.chg || 0); }
        J = S.mk;
      } else S.mk = null;
    }
    if (S.ext) { try { const e = S.ext(); if (e) J = e; } catch (er) {} }       // Tanda 4 (ninja): el anclaje muestra su propio punto
    MK.show(J, dt, now);
    labels(dt);
  }
  /* etiquetas de lectura (Laboratorio → «Lectura»): qué ve el juego en cada obstáculo cercano */
  const LBL = new Map(); let lblT = 0;
  function labels(dt) {
    if (!CFG.labels) { if (LBL.size) { for (const [, s] of LBL) { scene.remove(s); s.material.map.dispose(); s.material.dispose(); } LBL.clear(); } return; }
    lblT -= dt; if (lblT > 0) return; lblT = 0.6;
    const keep = new Set();
    for (const b of boxes) {
      if (!b.id) continue; const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      if (Math.hypot(cx - pl.pos.x, cz - pl.pos.z) > 22 || Math.abs(b.max.y - pl.pos.y) > 8) continue;
      const I = classify(b); if (I.k === 'escalon') continue; keep.add(b);
      if (LBL.has(b)) continue;
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
      x.fillStyle = 'rgba(18,15,26,.72)'; x.beginPath(); x.roundRect ? x.roundRect(2, 2, 252, 60, 14) : x.rect(2, 2, 252, 60); x.fill();
      x.fillStyle = '#f2c14e'; x.font = 'bold 26px system-ui,sans-serif'; x.fillText(NOMBRE[I.k] + ' · ' + I.h + ' m', 14, 30);
      x.fillStyle = '#e8e2f0'; x.font = '18px system-ui,sans-serif'; x.fillText(I.hacer.join(' · '), 14, 54);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
      sp.scale.set(1.6, 0.4, 1); sp.position.set(cx, b.max.y + 0.45, cz); sp.renderOrder = 30; scene.add(sp); LBL.set(b, sp);
      if (LBL.size > 40) break;
    }
    for (const [b, s] of LBL) if (!keep.has(b)) { scene.remove(s); s.material.map.dispose(); s.material.dispose(); LBL.delete(b); }
  }

  /* ---------- poses encima de las del juego (antes de los resortes) ---------- */
  function pose(q, s, hs, dt, now) {
    if (!(AN.flipT > 0)) AN.flipDir = 1;
    // mortal atrás: la voltereta gira al revés
    if (AN.flipT > 0 && AN.flipDir < 0) { q.rootX = -Math.abs(q.rootX || 0); q.hdX -= 0.3 * Math.sin(Math.PI * AN.flipT); }
    // doble salto: recoge las piernas (0–0,1 s), empuja hacia abajo y sube los brazos (0,1–0,35 s)
    if (S.dj && s === 'air' && S.dj.t < 0.4) {
      const t = S.dj.t, flip = AN.flipT > 0 || AN.sideT > 0 ? 0.35 : 1;
      const a = Math.sin(Math.PI * clamp(t / 0.12, 0, 1)) * (t < 0.12 ? 1 : 0), b = Math.sin(Math.PI * clamp((t - 0.08) / 0.32, 0, 1));
      const TU = { thL: -1.8, knL: 2.35, thR: -1.7, knR: 2.4, shL: 0.45, shR: 0.45, elL: -0.4, elR: -0.4, spX: 0.4 };
      const PU = { thL: -0.15, knL: 0.2, ftL: 0.75, thR: 0.1, knR: 0.35, ftR: 0.75, shL: -2.55, shR: -2.45, elL: -0.25, elR: -0.3, szL: 0.35, szR: -0.35, spX: -0.12, hdX: -0.25 };
      for (const k in TU) q[k] = lerp(q[k], TU[k], a * flip);
      for (const k in PU) q[k] = lerp(q[k], PU[k], b * flip * (1 - a));
    }
    // pose heroica: rodilla y mano al suelo, mirada arriba, después se levanta
    if (S.hero) {
      const t = S.hero.t, e = smooth(clamp(t / 0.1, 0, 1)) * (1 - smooth(clamp((t - 0.55) / 0.4, 0, 1)));
      const H = { rootY: q.rootY - 0.66, thL: -1.5, knL: 1.85, ftL: -0.15, thR: 0.25, knR: 2.25, ftR: 0.95, toR: 0.6, spX: 0.62, spZ: -0.06, hdX: -0.7,
        shR: -0.4, szR: -0.18, elR: -0.05, wrR: -1.35, fgR: -0.3, shL: 0.8, szL: 0.7, elL: -0.3, wrL: 0.3, fgL: 0.9 };   // mano derecha al suelo, la izquierda atrás
      for (const k in H) if (q[k] !== undefined || k === 'toR') q[k] = lerp(q[k] || 0, H[k], e);
    }
    // equilibrio en postes y vigas: brazos abiertos; al caer se tambalea y se estabiliza
    if ((S.narrow || S.bal) && (s === 'idle' || s === 'run' || s === 'walk' || s === 'jog')) {
      const w = S.narrow ? 1 : 0.5, B = S.bal, a = B ? B.a * Math.exp(-B.t * 3.2) : 0, sd = B ? B.sd : 1, ph = B ? B.t : now;
      q.szL = lerp(q.szL, 1.25, w); q.szR = lerp(q.szR, -1.25, w); q.shL = lerp(q.shL, -0.25, w * 0.8); q.shR = lerp(q.shR, -0.25, w * 0.8); q.elL = lerp(q.elL, -0.2, w); q.elR = lerp(q.elR, -0.2, w);
      q.spZ = (q.spZ || 0) + 0.04 * Math.sin(now * 2.1) * w + 0.22 * a * sd * Math.sin(ph * 13);
      q.szL += 0.35 * a * Math.sin(ph * 11); q.szR += 0.35 * a * Math.sin(ph * 11 + 1.3);
      q.hdZ = (q.hdZ || 0) - 0.15 * a * sd * Math.sin(ph * 13);
      if (a > 0.05) { const L = sd > 0 ? 'L' : 'R'; q['th' + L] -= 0.5 * a; q['kn' + L] += 0.9 * a; }   // una pierna se levanta para equilibrar
      q.knL += 0.12 * w; q.knR += 0.12 * w; q.rootY -= 0.04 * w;
    }
  }
  { const hp = self.HM_POSE; self.HM_POSE = function (q, s, hs, dt, now) { if (hp) hp.apply(this, arguments); try { pose(q, s, hs, dt, now); } catch (e) {} }; }

  /* ---------- lobo: el salto espectral queda suspendido un instante en la cima ---------- */
  let wolfOk = false;
  function wolfHook() {
    if (wolfOk) return; let W = null; try { W = STORY.wc(); } catch (e) {} if (!W || !W.WC || !W.WC.step) return;
    wolfOk = true; const st0 = W.WC.step;
    W.WC.step = function (A, wx, wz, m, sp, inp, dt) {
      if (A && A.dj && !A.ground && !A.arc && !A.wall && !A.wrun && Math.abs(A.vel.y) < 2 && (A.djHang || 0) < 0.22 && dt > 0) { A.vel.y += 24 * 0.38 * dt; A.djHang = (A.djHang || 0) + dt; }
      if (A && (A.ground || !A.dj)) A.djHang = 0;
      return st0.apply(this, arguments);
    };
  }

  /* ---------- Laboratorio: con todo el parkour aprendido mientras estás ahí ---------- */
  let labBak = null;
  { const sk0 = self.HM_SKL; if (sk0) self.HM_SKL = k => (self.HM_LAB && HM_LAB.S.on && (k === 'climb' || k === 'acro')) ? 5 : sk0(k); }
  function labSkills() {
    const on = !!(self.HM_LAB && HM_LAB.S.on);
    if (on && !labBak) { labBak = { p: LEARN.parkour, a: LEARN.acro }; LEARN.parkour = true; LEARN.acro = true; }
    if (!on && labBak) { LEARN.parkour = labBak.p; LEARN.acro = labBak.a; labBak = null; }
  }

  /* ---------- Ajustes → Parkour ---------- */
  function setCfg(k, v) { CFG[k] = !!v; try { localStorage.setItem(k === 'fr' ? 'hm-pk-fr' : 'hm-pk-mk', v ? '1' : '0'); } catch (e) {} ui(); }
  function ui() {
    const P0 = document.getElementById('panel'); if (!P0) return; let box = document.getElementById('pkBox');
    if (!box) { box = document.createElement('div'); box.id = 'pkBox'; box.style.cssText = 'display:grid;gap:8px;margin:10px 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.15)'; P0.appendChild(box);
      box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setCfg(b.dataset.k, b.dataset.v === '1'); try { canvas.focus(); } catch (er) {} }); }
    const btn = (k, v, t) => '<button data-k="' + k + '" data-v="' + v + '" style="padding:6px 10px;border-radius:999px;border:1px solid ' + ((CFG[k] ? '1' : '0') === v ? '#f2c14e' : 'rgba(255,255,255,.25)') + ';background:transparent;color:inherit">' + t + '</button>';
    box.innerHTML = '<div style="font-weight:700">Parkour</div><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span style="opacity:.8">Carrera libre</span>' + btn('fr', '1', 'Automática') + btn('fr', '0', 'Apagada') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span style="opacity:.8">Punto de salto</span>' + btn('mark', '1', 'Visible') + btn('mark', '0', 'Oculto') + '</div>' +
      '<div style="opacity:.7;font-size:.85em">Carrera libre: corriendo a fondo (o con Shift) el niño salta huecos, sube cornisas y corre por las paredes solo, sin frenar.</div>';
  }
  setTimeout(() => { try { ui(); } catch (e) {} }, 450);

  function tick(dt, now) { labSkills(); wolfHook(); frame(dt, now); }
  const stats = () => Object.assign({ chain: S.chain, fr: S.fr }, S.stats);
  return { CFG, S, tick, classify, learn: () => [LEARN.parkour, LEARN.acro, self.HM_SKL ? HM_SKL('climb') : -1, self.HM_SKL ? HM_SKL('acro') : -1], preview, rayAhead, stats, setCfg, ui, get info() { return boxes.filter(b => b.id).map(b => Object.assign({ id: b.id }, classify(b))); } };
})();
self.HM_PK = PK;
const prevFPk = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevFPk) prevFPk(dt, now); try { PK.tick(dt, now); } catch (e) {} };
} catch (e) { console.error('Parkour fluido', e); }
