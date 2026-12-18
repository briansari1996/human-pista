  /* ----- Parkour del lobo (v9): punto de salto preciso, saltos a objetos, sobre obstáculos y encadenados -----
     · Mientras corre, el lobo "lee" el terreno delante (un abanico de 5 rayos) y elige el mejor lugar al alcance:
       un objeto o un borde más alto, o el otro lado de un hueco. Ahí aparece un punto de luz con su arco de vuelo.
     · Saltar con el punto visible = salto preciso: cae justo ahí (en objetos chicos, al centro).
     · En el aire, si todavía tiene el salto espectral, el punto se recalcula desde el aire y el segundo salto también es preciso.
     · Corriendo contra un obstáculo bajo (tronco, caja, roca) lo pasa solo, sin botón; si el obstáculo es una plataforma, se sube.
     · Todo se ajusta en StudioHuman → Juego → El lobo (alcance, ayuda al apuntar, punto visible, saltos automáticos). */
  const WPK = (() => {
    const CFG = { on: true, marker: true, autoVault: true, reach: 1, assist: 1, glow: 1 };
    self.HM_WPK = CFG;

    /* --- el punto de salto: anillo + punto + arco de puntitos (siempre visibles, por encima de todo) --- */
    const grp = new THREE.Group(); grp.visible = false; grp.renderOrder = 20; scene.add(grp);
    // v9d: más sutil → anillo fino y chico, sin punto central grande, tenue, oculto detrás de los objetos, y solo 4 puntitos cerca de donde cae
    const OP = { ring: 0.32, dot: 0.4, arc: 0.22 };
    const mk = (geo, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: op, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 20; m.frustumCulled = false; grp.add(m); return m; };
    const ring = mk(new THREE.RingGeometry(0.115, 0.13, 32), OP.ring), dot = mk(new THREE.CircleGeometry(0.028, 12), OP.dot);
    const NA = 4, arcPos = new Float32Array(NA * 3), arcGeo = new THREE.BufferGeometry(); arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPos, 3));
    const arcPts = new THREE.Points(arcGeo, new THREE.PointsMaterial({ color: 0xffe2a0, size: 0.04, transparent: true, opacity: OP.arc, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending }));
    let fade = 0;
    arcPts.frustumCulled = false; arcPts.renderOrder = 20; scene.add(arcPts); arcPts.visible = false;
    let lastStep = 0;
    ring.onBeforeRender = () => { if (performance.now() - lastStep > 160) { grp.visible = false; arcPts.visible = false; } };   // si nadie maneja al lobo, el punto se apaga solo

    /* --- cajas cercanas: se juntan una vez por búsqueda (así cada rayo no recorre el mundo entero) --- */
    let near = [];
    function gather(x, z, R) { near = []; for (const b of boxes) if (b.max.x > x - R && b.min.x < x + R && b.max.z > z - R && b.min.z < z + R) near.push(b); }
    const gAt = (x, z, y, r) => { let g = 0; for (const b of near) if (b.max.y <= y + STEP && b.max.y > g && ovl(b, x, z, r)) g = b.max.y; return g; };
    const wallL = (x, z, y0, y1) => near.some(b => b.id && b.max.y > y1 && b.min.y < y0 + 0.5 && x > b.min.x - 0.06 && x < b.max.x + 0.06 && z > b.min.z - 0.06 && z < b.max.z + 0.06);
    const roomyL = (x, y, z) => !near.some(b => b.id && b.min.y < y + 0.6 && b.max.y > y + 0.05 && x > b.min.x - 0.18 && x < b.max.x + 0.18 && z > b.min.z - 0.18 && z < b.max.z + 0.18);
    function topBox(x, z, y) { for (const b of near) if (Math.abs(b.max.y - y) < 0.02 && ovl(b, x, z, 0.01)) return b; return null; }
    function snap(T) {                                                      // en un objeto chico cae al centro; en uno grande, un poco hacia adentro del borde
      const b = topBox(T.x, T.z, T.y); if (!b) return T;
      const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z;
      if (sx < 1.5 && sz < 1.5) { T.x = (b.min.x + b.max.x) / 2; T.z = (b.min.z + b.max.z) / 2; T.small = true; }
      else { const mx = Math.min(0.3, sx / 2), mz = Math.min(0.3, sz / 2); T.x = clamp(T.x, b.min.x + mx, b.max.x - mx); T.z = clamp(T.z, b.min.z + mz, b.max.z - mz); }
      return T;
    }

    /* --- buscar el mejor lugar al alcance --- */
    const RAYS = [0, -0.24, 0.24, -0.48, 0.48];
    function scan(A, fx, fz, hs, lively, air) {
      const y0 = A.pos.y, up = air ? Math.pow(A.jumpV * 0.82, 2) / (2 * GRAV) + 0.18 : WC.maxUp(A, lively ? 1.11 : 1);
      const far = Math.min(6.5, (1.9 + hs * 0.42) * (lively ? 1.15 : 1) * CFG.reach * (A.farK || 1) * (air ? 0.8 : 1));
      gather(A.pos.x, A.pos.z, far + 1.5);
      const base = Math.atan2(fx, fz), prev = A.pkTg; let best = null, bs = -1e9;
      for (const da of RAYS) {
        const ang = base + da * CFG.assist, rx = Math.sin(ang), rz = Math.cos(ang); let gap = false;
        for (let d = 0.6; d <= far; d += 0.25) {
          const x = A.pos.x + rx * d, z = A.pos.z + rz * d;
          if (wallL(x, z, y0, y0 + up)) break;                                 // un muro más alto que el salto: ese rayo termina
          const top = gAt(x, z, y0 + up - STEP, 0.12);
          let T = null;
          if (top > y0 + 0.28) {                                                // un objeto o un borde más alto: cae encima
            const lx = x + rx * 0.32, lz = z + rz * 0.32, ly = gAt(lx, lz, top + 0.05 - STEP, 0.15);
            if (Math.abs(ly - top) < 0.05 && roomyL(lx, top, lz)) T = { x: lx, y: top, z: lz, type: 'up' };
          } else if (top < y0 - 0.6) gap = true;                                // un hueco: busca el otro lado
          else if (gap && top > y0 - 0.45 && roomyL(x + rx * 0.25, top, z + rz * 0.25)) T = { x: x + rx * 0.25, y: top, z: z + rz * 0.25, type: 'gap' };
          if (T) {
            snap(T); T.d = Math.hypot(T.x - A.pos.x, T.z - A.pos.z); T.rise = T.y - y0;
            let s = 2 - Math.abs(da) * 2.2 + (T.type === 'up' ? 0.35 + Math.min(0.6, T.rise * 0.4) : 0.25) + (T.small ? 0.2 : 0) - (T.d < 1 ? 0.6 : 0) - T.d * 0.05;
            if (prev && Math.hypot(prev.x - T.x, prev.z - T.z) < 0.5 && Math.abs(prev.y - T.y) < 0.1) s += 0.35;   // no salta de un punto a otro sin motivo
            if (s > bs) { bs = s; best = T; }
            break;
          }
        }
      }
      return best;
    }

    /* --- pasar obstáculos bajos corriendo (o subirse si es una plataforma) --- */
    function vault(A, fx, fz) {
      const y0 = A.pos.y; gather(A.pos.x, A.pos.z, 4);
      for (let d = A.r + 0.12; d <= A.r + 0.85; d += 0.12) {
        const x = A.pos.x + fx * d, z = A.pos.z + fz * d, top = gAt(x, z, y0 + 1.1 - STEP, 0.1), h = top - y0;
        if (h <= STEP + 0.02) continue;                                       // un escalón lo sube caminando
        if (h > 1.05 || !roomyL(x, top, z)) return null;                       // muy alto: para eso están las patas en el muro
        for (let e = d + 0.25; e <= d + 2.6; e += 0.2) {
          const x2 = A.pos.x + fx * e, z2 = A.pos.z + fz * e, t2 = gAt(x2, z2, top + 0.02 - STEP, 0.1);
          if (t2 < top - 0.25) {                                               // terminó el obstáculo: cae del otro lado
            const lx = x2 + fx * 0.4, lz = z2 + fz * 0.4, g = gAt(lx, lz, top - STEP, 0.15);
            if (g > y0 - 1.2 && roomyL(lx, g, lz) && !wallL(lx, lz, g, g + 0.5)) return { x: lx, y: g, z: lz, d: e + 0.4, rise: g - y0, top, kind: 'vault' };
            return null;
          }
          if (e - d > 1.4) { const lx = A.pos.x + fx * (d + 0.5), lz = A.pos.z + fz * (d + 0.5); return roomyL(lx, top, lz) ? { x: lx, y: top, z: lz, d: d + 0.5, rise: h, top, kind: 'onto' } : null; }   // es una plataforma: se sube
        }
        return null;
      }
      return null;
    }

    /* --- el salto preciso --- */
    function leap(A, T, snd, fromAir) {
      WC.startArc(A, T);
      const R = A.arc; R.pk = 1;
      if (T.kind === 'vault') { R.hh = Math.max(0.25, T.top - Math.max(R.fy, R.ty) + 0.22); R.dur = clamp(0.3 + T.d * 0.06, 0.3, 0.5); }
      else if (T.kind === 'onto') { R.hh = 0.18; R.dur = clamp(0.24 + T.rise * 0.12, 0.24, 0.4); }
      else if (T.d > 4 && !fromAir) A.flipT = 0.42;                           // un salto largo: voltereta en el aire
      A.coyote = 0; A.jbuf = 0; A.dj = !!fromAir || A.dj; A.kicks = 0; A.cut = true; A.airT = 0;
      A.jumps = (A.jumps || 0) + 1; A.pkN = (A.pkN || 0) + 1; if (T.kind) A.vaults = (A.vaults || 0) + 1;
      if (snd && snd.push) snd.push();
      try { if (!T.kind) rng(T.x, T.y, T.z, 0.1, 0.55, 0.35, 0xffe2a0, 0.6); } catch (e) {}
    }

    /* --- dibujar el punto y el arco --- */
    const arcY = (fy, ty, hh, u) => lerp(fy, ty, u) + 4 * hh * u * (1 - u);
    function draw(A, now) {
      const T = A.pkTg || A.pkLast, want = CFG.marker && A.pkTg && !A.arc && !A.wall && !A.wrun ? 1 : 0;
      if (A.pkTg) A.pkLast = A.pkTg;
      fade += (want - fade) * Math.min(1, (want ? 10 : 7) * (lastDt || 0.016));                    // aparece y se va suave, sin parpadeos
      const show = fade > 0.02 && T; grp.visible = !!show; arcPts.visible = !!show; if (!show) return;
      const gk = fade * CFG.glow; ring.material.opacity = Math.min(1, OP.ring * gk); dot.material.opacity = Math.min(1, OP.dot * gk); arcPts.material.opacity = Math.min(1, OP.arc * gk);
      const k = A.pkLerp ? 0.35 : 1; A.pkLerp = 1;
      grp.position.set(lerp(grp.position.x, T.x, k), T.y + 0.035, lerp(grp.position.z, T.z, k));
      const pul = 1 + 0.05 * Math.sin(now * 5); ring.scale.set(pul, pul, 1); dot.scale.setScalar(1);
      const col = T.type === 'gap' ? 0xcfe9ff : 0xfff0cc; ring.material.color.setHex(col); dot.material.color.setHex(col); arcPts.material.color.setHex(col);
      const hh = 0.3 + Math.max(0, T.rise) * 0.55 + T.d * 0.06;
      for (let i = 0; i < NA; i++) { const u = 0.62 + 0.3 * i / (NA - 1); /* solo el final del vuelo */ arcPos[i * 3] = lerp(A.pos.x, grp.position.x, u); arcPos[i * 3 + 1] = arcY(A.pos.y + 0.25, T.y + 0.1, hh, u); arcPos[i * 3 + 2] = lerp(A.pos.z, grp.position.z, u); }
      arcGeo.attributes.position.needsUpdate = true;
    }

    /* --- se monta encima del control del lobo (el cachorro del prólogo y el lobo del juego usan el mismo) --- */
    const baseStep = WC.step;
    let broken = 0;
    let lastDt = 0.016;
    WC.step = function (A, wx, wz, m, sp, inp, dt, now, o) {
      lastStep = performance.now(); lastDt = dt;
      if (broken > 3) return baseStep.call(this, A, wx, wz, m, sp, inp, dt, now, o);       // seguridad: si el parkour nuevo falla, el lobo sigue con el control de siempre
      try { return pkStep.call(this, A, wx, wz, m, sp, inp, dt, now, o); }
      catch (e) { broken++; A.pkTg = null; grp.visible = false; arcPts.visible = false; if (self.HM_ERR) self.HM_ERR(e, 'parkour del lobo'); return baseStep.call(this, A, wx, wz, m, sp, inp, dt, now, o); }
    };
    function pkStep(A, wx, wz, m, sp, inp, dt, now, o) {
      if (!CFG.on || !(o && o.lively)) { A.pkTg = null;   // v9d: la sombra no hace parkour
        grp.visible = false; arcPts.visible = false; return baseStep.call(this, A, wx, wz, m, sp, inp, dt, now, o); }
      o = o || {}; const lively = !!o.lively, can = o.can || { dj: lively }, snd = o.snd || {};
      const hs = Math.hypot(A.vel.x, A.vel.z), mv = m > 0.2;
      const fx = mv ? wx : hs > 0.8 ? A.vel.x / hs : Math.sin(A.face), fz = mv ? wz : hs > 0.8 ? A.vel.z / hs : Math.cos(A.face);
      const busy = !!(A.arc || A.wall || A.wrun || A.pre) || (A.daze || 0) > 0;
      const airOk = !A.ground && !busy && lively && can.dj && !A.dj && (A.airT || 0) > 0.06;
      A.pkT = (A.pkT || 0) - dt;
      if (A.pkT <= 0) {
        A.pkT = 0.08;
        const T = !busy && (mv || hs > 0.8) && (A.ground || airOk) ? scan(A, fx, fz, Math.max(hs, mv ? sp * 0.85 : 0), lively, !A.ground) : null;
        if (!T) A.pkLerp = 0; A.pkTg = T;
      }
      if (inp && inp.jump && A.pkTg && !busy && (A.ground || (A.coyote || 0) > 0 || airOk)) {   // salto preciso al punto
        const fromAir = !A.ground && !((A.coyote || 0) > 0);
        if (fromAir) { A.djN = (A.djN || 0) + 1; A.djT = 0.42; A.flipT = 0.42; try { burst(A.pos.x, A.pos.y, A.pos.z, 0xfff3c4, 8, 0.5); if (self.HM_PAD) self.HM_PAD(A.pos.x, A.pos.y, A.pos.z, A.face); } catch (e) {} }
        leap(A, A.pkTg, snd, fromAir); A.pkTg = null; A.pkT = 0.15;
        inp = Object.assign({}, inp, { jump: false });
      } else if (CFG.autoVault && lively && A.ground && !busy && mv && hs > Math.max(2.4, (A.run || 5) * 0.45) && (A.vaultCd = (A.vaultCd || 0) - dt) <= 0) {   // obstáculo bajo delante: lo pasa solo
        const V = vault(A, fx, fz); if (V) { leap(A, V, snd, false); A.vaultCd = 0.35; } else A.vaultCd = 0.05;
      }
      const r = baseStep.call(this, A, wx, wz, m, sp, inp, dt, now, o);
      draw(A, now);
      return r;
    }
    return { CFG, scan, vault };
  })();
