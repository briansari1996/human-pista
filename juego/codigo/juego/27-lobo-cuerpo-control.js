  /* ----- StudioHuman 5 · el cuerpo del lobo: un solo control para el cachorro del prólogo y para el lobo cuando lo manejas -----
     · Arranca, frena y gira con más soltura; en el aire conserva el impulso y se deja corregir.
     · El salto se calcula mirando el terreno: si hay un borde al alcance cae justo encima; si hay un hueco busca el otro lado
       (y nunca atraviesa un muro para llegar). Si no hay nada, salta libre hacia donde apuntas.
     · Ya sin oscuridad: mantener Saltar = salto más alto; contra un muro se apoya con las patas y resbala despacio; si alcanza el
       borde trepa; si aprietas Saltar apoyado, se impulsa (doble salto de muro); y en el aire tiene un segundo salto. */
  const WC = (() => {
    const maxUp = (A, k) => { const v = A.jumpV * (k || 1); return v * v / (2 * GRAV) + 0.18; };
    const roomy = (x, y, z) => !boxes.some(b => b.id && b.min.y < y + 0.6 && b.max.y > y + 0.05 && x > b.min.x - 0.18 && x < b.max.x + 0.18 && z > b.min.z - 0.18 && z < b.max.z + 0.18);
    const wallAt = (x, z, y0, y1) => boxes.some(b => b.id && b.max.y > y1 && b.min.y < y0 + 0.5 && x > b.min.x - 0.06 && x < b.max.x + 0.06 && z > b.min.z - 0.06 && z < b.max.z + 0.06);
    const squeezed = A => boxes.some(b => { if (!b.id || b.max.y <= A.pos.y + STEP || b.min.y >= A.pos.y + A.h) return false; const qx = clamp(A.pos.x, b.min.x, b.max.x), qz = clamp(A.pos.z, b.min.z, b.max.z); return Math.hypot(A.pos.x - qx, A.pos.z - qz) < A.r - 0.03; });
    const angTo = (a, b) => { const d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); };
    function plan(A, fx, fz, hs, lively) {
      const y0 = A.pos.y, up = maxUp(A, lively ? 1.11 : 1), far = (1.6 + hs * 0.38) * (lively ? 1.1 : 1) * (A.farK || 1);
      let gapAt = -1;
      for (let d = 0.35; d <= far; d += 0.2) {
        const x = A.pos.x + fx * d, z = A.pos.z + fz * d;
        if (wallAt(x, z, y0, y0 + up)) return null;                              // un muro más alto que el salto: no se atraviesa
        const top = groundAt(x, z, y0 + up - STEP, 0.12);
        if (top > y0 + 0.28) {                                                  // un borde más alto al alcance: cae justo encima
          const lx = x + fx * 0.32, lz = z + fz * 0.32, ly = groundAt(lx, lz, top + 0.05 - STEP, 0.15);
          if (Math.abs(ly - top) < 0.05 && roomy(lx, top, lz)) return { x: lx, y: top, z: lz, d: d + 0.32, rise: top - y0 };
          return null;
        }
        if (top < y0 - 0.6 && gapAt < 0) gapAt = d;                              // hay un hueco: busca el otro lado
        if (gapAt >= 0 && top > y0 - 0.3 && top <= y0 + 0.28 && roomy(x + fx * 0.25, top, z + fz * 0.25)) return { x: x + fx * 0.25, y: top, z: z + fz * 0.25, d: d + 0.25, rise: top - y0 };
      }
      return null;
    }
    function startArc(A, T) {
      const dur = clamp(0.3 + T.d * 0.075 + Math.max(0, T.rise) * 0.12, 0.3, 0.75);
      A.arc = { fx: A.pos.x, fy: A.pos.y, fz: A.pos.z, tx: T.x, ty: T.y, tz: T.z, t: 0, dur, hh: 0.3 + Math.max(0, T.rise) * 0.55 + T.d * 0.06 };
      A.ground = false; A.wall = null; A.face = Math.atan2(T.x - A.pos.x, T.z - A.pos.z);
    }
    function arcStep(A, dt, m, snd) {
      const R = A.arc; R.t += dt; const u = Math.min(1, R.t / R.dur), px = A.pos.x, pz = A.pos.z, py = A.pos.y;
      A.pos.set(lerp(R.fx, R.tx, u), lerp(R.fy, R.ty, u) + 4 * R.hh * u * (1 - u), lerp(R.fz, R.tz, u));
      A.vel.set((A.pos.x - px) / Math.max(dt, 1e-4), (A.pos.y - py) / Math.max(dt, 1e-4), (A.pos.z - pz) / Math.max(dt, 1e-4));
      if (u >= 1) { A.arc = null; A.ground = true; A.land = 0.55; A.vel.y = 0; const k = m > 0.3 ? 0.9 : 0.45; A.vel.x *= k; A.vel.z *= k; A.dj = false; A.kicks = 0; A.airT = 0; if (snd.land) snd.land(0.5); }
    }
    function wallNormal(A, fx, fz) {                                           // el muro que tiene delante (alto: no se sube de un paso)
      let best = null, bd = -0.25;
      for (const b of boxes) {
        if (!b.id || b.inv || b.bush) continue; if (b.max.y < A.pos.y + 0.62 || b.min.y > A.pos.y + A.h) continue;
        const qx = clamp(A.pos.x, b.min.x, b.max.x), qz = clamp(A.pos.z, b.min.z, b.max.z), dx = A.pos.x - qx, dz = A.pos.z - qz, d = Math.hypot(dx, dz);
        if (d > A.r + 0.1 || d < 1e-4) continue;
        const nx = dx / d, nz = dz / d, dot = nx * fx + nz * fz;
        if (dot < bd) { bd = dot; best = { nx, nz, top: b.max.y, bot: b.min.y }; }
      }
      return best;
    }
    function sideWall(A, fx, fz) {                                             // un muro alto al costado, casi paralelo a la carrera
      let best = null, bd = 9;
      for (const b of boxes) {
        if (!b.id || b.inv || b.bush || b.tree) continue; if (b.max.y < A.pos.y + 0.9 || b.min.y > A.pos.y + 0.3) continue;
        const qx = clamp(A.pos.x, b.min.x, b.max.x), qz = clamp(A.pos.z, b.min.z, b.max.z), dx = A.pos.x - qx, dz = A.pos.z - qz, d = Math.hypot(dx, dz);
        if (d > A.r + 0.24 || d < 1e-4 || d >= bd) continue;
        const nx = dx / d, nz = dz / d, dot = nx * fx + nz * fz; if (dot > 0.25 || dot < -0.74) continue;
        let tx = fx - nx * dot, tz = fz - nz * dot; const tl = Math.hypot(tx, tz); if (tl < 0.3) continue; tx /= tl; tz /= tl;
        if (Math.abs(nx) > 0.2 && Math.abs(nz) > 0.2) continue;                  // solo caras planas (no esquinas)
        bd = d; best = { nx, nz, tx, tz, top: b.max.y, sd: (tx * nz - tz * nx) > 0 ? 1 : -1 };
      }
      return best;
    }
    function launch(A, wx, wz, m, sp, lively, snd) {
      A.coyote = 0; A.jbuf = 0; if (snd.push) snd.push();
      const hs = Math.hypot(A.vel.x, A.vel.z), mv = m > 0.2, fx = mv ? wx : hs > 0.8 ? A.vel.x / hs : Math.sin(A.face), fz = mv ? wz : hs > 0.8 ? A.vel.z / hs : Math.cos(A.face);
      const T = (mv || hs > 0.8) ? plan(A, fx, fz, Math.max(hs, mv ? sp * 0.85 : 0), lively) : null;
      A.dj = false; A.kicks = 0; A.cut = false; A.airT = 0; A.jumps = (A.jumps || 0) + 1;
      if (T) { startArc(A, T); return; }
      A.vel.y = A.jumpV; A.ground = false;
      if (mv) { const v = Math.max(hs, sp * 0.92); A.vel.x = fx * v; A.vel.z = fz * v; }                     // sale con impulso hacia donde apuntas
    }
    function step(A, wx, wz, m, sp, inp, dt, now, o) {
      o = o || {}; const lively = !!o.lively, snd = o.snd || {}, can = o.can || { dj: lively, wall: lively, wrun: lively };
      A.daze = Math.max(0, (A.daze || 0) - dt); A.wallCd = Math.max(0, (A.wallCd || 0) - dt); A.djT = Math.max(0, (A.djT || 0) - dt); A.flipT = Math.max(0, (A.flipT || 0) - dt); A.bumpCd = (A.bumpCd || 0) - dt;
      if (A.daze > 0) sp *= 0.3;
      if (inp.jump) A.jbuf = 0.16;
      A.held = !!inp.jumpHeld; A.charging = false;
      // ----- saltar -----
      if (A.jbuf > 0 && A.ground && !A.arc && !A.pre && A.daze <= 0) { A.jbuf = 0; A.pre = { t: lively ? 0.04 : 0.09 }; }
      if (A.pre) { A.pre.t -= dt; if (!lively) { A.vel.x *= Math.exp(-dt * 6); A.vel.z *= Math.exp(-dt * 6); } if (A.pre.t <= 0) { A.pre = null; launch(A, wx, wz, m, sp, lively, snd); } }
      else if (A.jbuf > 0 && !A.ground && !A.arc) {
        if (A.coyote > 0) launch(A, wx, wz, m, sp, lively, snd);                 // justo al salir del borde todavía puede saltar
        else if (A.wrun) {                                                    // corriendo por la pared: se impulsa hacia afuera y arriba
          const R = A.wrun; A.wrun = null; A.wallCd = 0.3; A.jbuf = 0; A.cut = true; A.djT = 0.3; A.airT = 0.1;
          A.vel.x = R.nx * 3.4 + R.tx * R.sp * 0.85; A.vel.z = R.nz * 3.4 + R.tz * R.sp * 0.85; A.vel.y = A.jumpV * 0.96; A.face = Math.atan2(A.vel.x, A.vel.z);
          if (snd.push) snd.push(); burst(A.pos.x - R.nx * A.r, A.pos.y + 0.2, A.pos.z - R.nz * A.r, 0xffe2a0, 7, 0.5);
        }
        else if (A.wall && can.wall && (A.kicks || 0) < 2) {                       // apoyado en el muro: se impulsa con las patas
          const Wl = A.wall, toward = m > 0.3 && (wx * Wl.nx + wz * Wl.nz) < -0.3;
          A.wall = null; A.wallCd = 0.26; A.jbuf = 0; A.kicks = (A.kicks || 0) + 1; A.djT = 0.34; A.cut = true; A.kickN = (A.kickN || 0) + 1;
          if (toward) { A.vel.x = Wl.nx * 1.0; A.vel.z = Wl.nz * 1.0; A.vel.y = A.jumpV * 1.04; }             // hacia arriba, pegado al muro: para alcanzar el borde
          else { const tx = m > 0.3 ? wx : 0, tz = m > 0.3 ? wz : 0; A.vel.x = Wl.nx * 3.7 + tx * 1.5; A.vel.z = Wl.nz * 3.7 + tz * 1.5; A.vel.y = A.jumpV * 0.94; A.face = Math.atan2(A.vel.x, A.vel.z); }
          if (snd.push) snd.push(); burst(A.pos.x - Wl.nx * A.r, A.pos.y + 0.25, A.pos.z - Wl.nz * A.r, 0xffe2a0, 7, 0.5);
        }
        else if (can.dj && !A.dj && !A.wall && (A.airT || 0) > 0.09) {           // salto espectral: una base de luz aparece bajo las patas
          A.dj = true; A.jbuf = 0; A.djT = 0.42; A.flipT = 0.42; A.cut = true; A.djN = (A.djN || 0) + 1; A.vel.y = A.jumpV * 0.82;
          if (m > 0.2) { const v = Math.max(Math.hypot(A.vel.x, A.vel.z), sp * 0.9); A.vel.x = wx * v; A.vel.z = wz * v; }
          if (snd.push) snd.push(); rng(A.pos.x, A.pos.y - 0.05, A.pos.z, 0.15, 1.1, 0.4, 0xffe2a0, 0.7); burst(A.pos.x, A.pos.y, A.pos.z, 0xfff3c4, 8, 0.5); if (self.HM_PAD) self.HM_PAD(A.pos.x, A.pos.y, A.pos.z, A.face);
        }
      }
      A.jbuf = Math.max(0, (A.jbuf || 0) - dt); A.inv = Math.max(0, (A.inv || 0) - dt);
      // ----- avanzar -----
      if (!A.wall && !A.wrun) { const k = Math.min(1, (A.ground ? (lively ? 15 : 8) : (m > 0.12 ? (lively ? 6.5 : 4.5) : 1.2)) * dt); A.vel.x += (wx * sp - A.vel.x) * k; A.vel.z += (wz * sp - A.vel.z) * k; }
      if (A.arc) arcStep(A, dt, m, snd);
      else if (A.wrun) {                                                         // carrera por la pared: avanza pegado al muro, sube un poco y va cayendo
        const R = A.wrun, dur = 1.25; R.t += dt; const u = R.t / dur;
        A.vel.x = R.tx * R.sp; A.vel.z = R.tz * R.sp; A.vel.y = lerp(2.5, -2.3, u);
        A.pos.x += A.vel.x * dt - R.nx * 0.6 * dt; A.pos.z += A.vel.z * dt - R.nz * 0.6 * dt; A.pos.y += A.vel.y * dt; collideXZ(A.pos, A.r, A.pos.y, A.h);
        A.face += angTo(Math.atan2(R.tx, R.tz), A.face) * Math.min(1, dt * 14); A.airT = (A.airT || 0) + dt;
        if (R.t >= 0.4 && !R.cnt) { R.cnt = 1; A.wrunN = (A.wrunN || 0) + 1; }
        if ((R.fxT = (R.fxT || 0) - dt) <= 0) { R.fxT = 0.09; burst(A.pos.x - R.nx * A.r, A.pos.y + 0.05, A.pos.z - R.nz * A.r, 0xffe2a0, 2, 0.3); if (snd.land) snd.land(0.14); }
        const g = groundAt(A.pos.x, A.pos.z, A.pos.y, A.r * 0.7), still = sideWall(A, R.tx, R.tz), away = m > 0.3 && (wx * R.nx + wz * R.nz) > 0.55;
        if (A.pos.y <= g + 0.02) { A.pos.y = g; A.vel.y = 0; A.ground = true; A.wrun = null; A.land = 0.3; A.wallCd = 0.2; A.dj = false; A.kicks = 0; }
        else if (u >= 1 || !still || away) { A.wrun = null; A.wallCd = 0.35; A.vel.x += R.nx * 1.3; A.vel.z += R.nz * 1.3; if (!still) A.vel.y = Math.max(A.vel.y, 1.2); }
      }
      else if (A.wall) {                                                         // apoyado con las patas: sube un poco con el envión, después resbala despacio
        const Wl = A.wall; Wl.t += dt; A.vel.x = A.vel.z = 0;
        A.vel.y = Wl.t < 0.1 ? A.vel.y - GRAV * 0.55 * dt : A.vel.y + (-(lively ? 1.2 : 2.3) - A.vel.y) * Math.min(1, dt * 7);
        A.pos.y += A.vel.y * dt; A.face += angTo(Math.atan2(-Wl.nx, -Wl.nz), A.face) * Math.min(1, dt * 16);
        const g = groundAt(A.pos.x, A.pos.z, A.pos.y, A.r * 0.7), reach = Wl.top - A.pos.y, away = m > 0.3 && (wx * Wl.nx + wz * Wl.nz) > 0.4;
        if (reach < 0.62 && reach > 0.02 && roomy(A.pos.x - Wl.nx * (A.r + 0.36), Wl.top, A.pos.z - Wl.nz * (A.r + 0.36))) { startArc(A, { x: A.pos.x - Wl.nx * (A.r + 0.36), y: Wl.top, z: A.pos.z - Wl.nz * (A.r + 0.36), d: 0.5, rise: reach }); A.climbs = (A.climbs || 0) + 1; }   // alcanza el borde: trepa
        else if (A.pos.y <= g + 0.02 && A.vel.y <= 0) { A.pos.y = g; A.vel.y = 0; A.ground = true; A.wall = null; A.land = 0.35; A.wallCd = 0.25; A.dj = false; A.kicks = 0; if (snd.land) snd.land(0.3); }
        else if (Wl.t > (lively ? 0.8 : 0.32) || away || Wl.bot > A.pos.y + A.h) {                                // se suelta: se empuja apenas y cae girando
          A.wall = null; A.wallCd = 0.4; A.vel.x = Wl.nx * 1.5 + (away ? wx * 1.4 : 0); A.vel.z = Wl.nz * 1.5 + (away ? wz * 1.4 : 0); A.vel.y = Math.min(A.vel.y, -0.3);
        }
      } else {
        const bx = A.pos.x, bz = A.pos.z, hs0 = Math.hypot(A.vel.x, A.vel.z);
        A.pos.x += A.vel.x * dt; A.pos.z += A.vel.z * dt;
        collideXZ(A.pos, A.r, A.pos.y, A.h); collideXZ(A.pos, A.r, A.pos.y, A.h);
        if (squeezed(A)) { A.pos.x = bx; A.pos.z = bz; }                          // entre dos cosas no cabe: no se cuela por las rendijas
        const moved = Math.hypot(A.pos.x - bx, A.pos.z - bz), blockK = hs0 * dt > 1e-5 ? moved / (hs0 * dt) : 1;
        if (A.ground && !lively && hs0 > Math.max(2.3, A.run * 0.65) && A.bumpCd <= 0 && blockK < 0.35) {      // todavía torpe: choca de frente y rebota un poco
          A.bumpCd = 0.9; A.bump = 1; A.daze = 0.45; A.pre = null; A.vel.x *= -0.45; A.vel.z *= -0.35; A.land = 0.5; S.shake = Math.max(S.shake, 0.08); if (snd.bonk) snd.bonk(clamp(hs0 / 7, 0.3, 0.8));
        }
        else if (A.ground && blockK < 0.85 && dt > 1e-4) { A.vel.x = (A.pos.x - bx) / dt; A.vel.z = (A.pos.z - bz) / dt; }   // contra algo: la velocidad es la real (no corre en el lugar)
        if (!A.ground) {
          const fx2 = hs0 > 0.6 ? A.vel.x / hs0 : Math.sin(A.face), fz2 = hs0 > 0.6 ? A.vel.z / hs0 : Math.cos(A.face);
          if (m > 0.2 || hs0 > 1) {                                             // contra un borde bajo: trepa con las patas
            const top = groundAt(A.pos.x + fx2 * (A.r + 0.14), A.pos.z + fz2 * (A.r + 0.14), A.pos.y + 0.6 - STEP, 0.12);
            if (top > A.pos.y + 0.12 && top - A.pos.y < 0.6 && roomy(A.pos.x + fx2 * (A.r + 0.3), top, A.pos.z + fz2 * (A.r + 0.3))) { startArc(A, { x: A.pos.x + fx2 * (A.r + 0.3), y: top, z: A.pos.z + fz2 * (A.r + 0.3), d: 0.5, rise: top - A.pos.y }); A.climbs = (A.climbs || 0) + 1; }
          }
          if (!A.arc && can.wrun && hs0 > 2.2 && A.wallCd <= 0 && A.vel.y > -7 && (A.airT || 0) > 0.05 && m > 0.3) {   // un muro al costado: corre por la pared
            const Ws = sideWall(A, fx2, fz2);
            if (Ws && groundAt(A.pos.x, A.pos.z, A.pos.y, A.r * 0.7) < A.pos.y - 0.12) { A.wrun = Object.assign(Ws, { t: 0, sp: Math.max(hs0, sp * 0.95) }); A.wall = null; if (snd.land) snd.land(0.2); }
          }
          if (!A.arc && !A.wrun && blockK < 0.55 && hs0 > 1.2 && A.wallCd <= 0 && A.vel.y > -10) {                       // un muro alto: se apoya con las patas
            const Wn = wallNormal(A, fx2, fz2);
            if (Wn) { A.wall = { nx: Wn.nx, nz: Wn.nz, top: Wn.top, bot: Wn.bot, t: 0 }; A.vel.x = A.vel.z = 0; A.vel.y = clamp(A.vel.y * 0.5, -1.6, 3.2); A.plants = (A.plants || 0) + 1; if (snd.land) snd.land(0.22); }
          }
        }
        const rr = Math.hypot(A.pos.x, A.pos.z); if (rr > 80 && !(self.HM_LAB && self.HM_LAB.S.on)) { A.pos.x *= 80 / rr; A.pos.z *= 80 / rr; }
        const g = groundAt(A.pos.x, A.pos.z, A.pos.y, A.r * 0.7);
        if (A.ground && !A.arc) { if (g < A.pos.y - 0.35) { A.ground = false; A.coyote = 0.12; A.vel.y = 0; A.airT = 0; A.dj = false; A.kicks = 0; A.cut = true; } else { A.pos.y = g; A.vel.y = 0; } }
        if (!A.ground && !A.arc && !A.wall && !A.wrun) {
          if (lively && !A.held && !A.cut && A.vel.y > 2.4 && (A.airT || 0) > 0.07) { A.vel.y *= 0.76; A.cut = true; }   // soltar pronto = salto corto
          const gk = lively && A.held && !A.cut && A.vel.y > 0 ? 0.8 : 1;                                                // mantener = salto más alto
          const vy0 = A.vel.y; A.vel.y = Math.max(-22, A.vel.y - GRAV * gk * dt); A.pos.y += A.vel.y * dt; A.coyote = (A.coyote || 0) - dt; A.airT = (A.airT || 0) + dt;
          if (vy0 > 0) for (const b of boxes) {                                  // techo: no lo atraviesa
            if (!b.id || b.min.y < A.pos.y + A.h - 0.5 || b.min.y > A.pos.y + A.h) continue;
            if (A.pos.x > b.min.x - A.r * 0.7 && A.pos.x < b.max.x + A.r * 0.7 && A.pos.z > b.min.z - A.r * 0.7 && A.pos.z < b.max.z + A.r * 0.7) { A.pos.y = b.min.y - A.h - 0.01; A.vel.y = Math.min(0, A.vel.y); break; }
          }
          const g2 = groundAt(A.pos.x, A.pos.z, A.pos.y, A.r * 0.7);
          if (A.pos.y <= g2 && A.vel.y <= 0) { A.land = Math.min(1, -A.vel.y / 12); A.pos.y = g2; A.vel.y = 0; A.ground = true; A.dj = false; A.kicks = 0; if (snd.land) snd.land(clamp(A.land, 0.25, 1)); }
        }
      }
      const hs = Math.hypot(A.vel.x, A.vel.z);
      if (hs > 0.3 && !A.arc && !A.wall && !A.wrun) A.face += angTo(Math.atan2(A.vel.x, A.vel.z), A.face) * Math.min(1, dt * (lively ? 14 : 12));
      return hs;
    }
    return { step, plan, maxUp, startArc, sideWall };
  })();
  const PUPSND = { push: () => SND.pupPush(), land: v => SND.pupLand(v), bonk: v => SND.bonk(v), splash: v => burstN(1500, 0.8, 'bandpass', 0.045 * (v || 1), 0.24, 0, 480) };
