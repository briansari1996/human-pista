  /* ===== v7 · El llamado: el cachorro antes del niño =====
     Una chispa lo marca al despertar. En el camino a la Grieta hay tres claros de piedra donde la bendición le enseña algo
     que un lobo no sabe hacer, y que tiene que dominar practicando antes de que la Grieta lo reciba:
       1 · Salto espectral   (una base de luz aparece bajo sus patas en el aire)
       2 · Correr por la pared
       3 · Luz que purifica  (plantas marchitas y animales de sombra; hay que soltarla en el momento justo)                       */
  const LL = (() => {
    const NEED = [3, 3, 6], NAME = ['Salto espectral', 'Correr por la pared', 'Luz que purifica'], GATE = [8, 7, 6];   // v9d: los claros quedan entre la Grieta y el templo: se aprende DESPUÉS de liberarse
    const st = { bless: false, at: -1, un: [false, false, false], n: [0, 0, 0], done: [false, false, false], t: 0, tries: 0, said: {}, cd: 0, grT: 0, weak: 0 };
    const tall = (x, z, r) => boxes.some(b => b.id && b.max.y > 0.4 && x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r);
    function clearSpot(x, z, r) {                                          // un lugar despejado cerca del punto del rastro
      for (let d = 0; d <= 9; d += 1.5) for (let k = 0; k < (d ? 10 : 1); k++) { const a = k / 10 * 6.283, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!tall(px, pz, r)) return [px, pz]; }
      return [x, z];
    }
    const glowS = (col, sc) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); s.scale.setScalar(sc); scene.add(s); return s; };
    const stoneM = new THREE.MeshStandardMaterial({ color: 0x6f6a80, roughness: 0.95 }), runeM = new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.25 });
    const C = [], BEAM = [];
    GATE.forEach((wp, k) => {
      const T = TRAIL[wp], [x, z] = clearSpot(T.x, T.z, k === 1 ? 5.2 : 3.6); C.push({ x, z }); TRAIL[wp].x = x; TRAIL[wp].z = z;
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + k, m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + (i % 3) * 0.05, 0), stoneM); m.position.set(x + Math.cos(a) * 3.1, 0.1, z + Math.sin(a) * 3.1); m.rotation.set(i, i * 2, 0); m.castShadow = true; scene.add(m); }
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.85, 3.0, 40), runeM.clone()); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.03, z); scene.add(ring);
      const b = glowS(0xffe2a0, 1.2); b.scale.set(0.5, 7, 1); b.position.set(x, 3.4, z); b.material.opacity = 0; BEAM.push({ b, ring });
    });
    /* --- 1 · luciérnagas altas: solo se alcanzan con el salto espectral --- */
    const h1 = pup.jumpV * pup.jumpV / (2 * GRAV), MOTES = [];
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.4, s = glowS(0xfff3c4, 0.3); s.visible = false; MOTES.push({ s, x: C[0].x + Math.cos(a) * 1.9, z: C[0].z + Math.sin(a) * 1.9, y: h1 * 1.28 + 0.62, t: 0, a }); }
    /* --- la base fantasma del salto espectral --- */
    const PADS = [];
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      const r = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 24), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      d.rotation.x = r.rotation.x = -Math.PI / 2; g.add(d, r); g.visible = false; scene.add(g); PADS.push({ g, d, r, t: 9 }); }
    self.HM_PAD = (x, y, z) => { const P = PADS.reduce((a, b) => b.t > a.t ? b : a); P.t = 0; P.g.position.set(x, y - 0.04, z); P.g.visible = true; P.g.scale.setScalar(0.6); };
    /* --- 2 · el muro de las runas --- */
    let WALL = null;
    { const c = C[1], L = 9, H = 2.9, wz = c.z - 2.3; addBox(c.x, 0, wz, L, H, 0.8, COL.dark); WALL = { x0: c.x - L / 2, x1: c.x + L / 2, z: wz + 0.4, H, marks: [] };
      for (let i = 0; i < 6; i++) { const s = glowS(0xffe2a0, 0.22); s.position.set(c.x - L / 2 + 1 + i * 1.4, 0.9 + 0.35 * Math.sin(i * 1.3), wz + 0.46); s.material.opacity = 0; WALL.marks.push(s); } }
    /* --- 3 · el claro marchito: plantas y animales de sombra --- */
    const deadM = new THREE.MeshStandardMaterial({ color: 0x2a2433, roughness: 1 }), liveM = [0x5fae5a, 0x7cc46a, 0x4f9a62].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: c, emissiveIntensity: 0.22 }));
    const petalM = [0xff8fb5, 0xffd27a, 0xc9b4ff].map(c => new THREE.MeshBasicMaterial({ color: c })), shadeM = new THREE.MeshStandardMaterial({ color: 0x17121f, roughness: 1 }), furM = new THREE.MeshStandardMaterial({ color: 0xcdbfae, roughness: 0.9, emissive: 0x554433, emissiveIntensity: 0.25 });
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xb388eb });
    const PLANTS = [], CRIT = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3, r = 1.8 + (i % 2) * 2.4, g = new THREE.Group(); g.position.set(C[2].x + Math.cos(a) * r, 0, C[2].z + Math.sin(a) * r);
      const parts = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.1 + k * 0.03, 0.5 + (k % 2) * 0.25, 5), deadM); m.position.set(Math.cos(k * 1.7) * 0.16, 0.22, Math.sin(k * 1.7) * 0.16); m.rotation.set(Math.sin(k) * 0.5, 0, Math.cos(k * 2) * 0.5); m.castShadow = true; g.add(m); parts.push(m); }
      const fl = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), petalM[(i + k) % 3]); m.position.set(Math.cos(k * 2.1) * 0.2, 0.5 + k * 0.08, Math.sin(k * 2.1) * 0.2); m.visible = false; g.add(m); fl.push(m); }
      scene.add(g); PLANTS.push({ g, parts, fl, ok: false, k: 0, i }); }
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), shadeM), head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), shadeM);
      body.scale.set(0.85, 0.8, 1.2); body.position.y = 0.15; head.position.set(0, 0.27, 0.17); g.add(body, head); const ears = [];
      for (const sd of [1, -1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 5), shadeM); e.position.set(0.045 * sd, 0.42, 0.14); g.add(e); ears.push(e); const y = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), eyeM); y.position.set(0.05 * sd, 0.3, 0.255); g.add(y); }
      const a = i / 4 * 6.283; g.position.set(C[2].x + Math.cos(a) * 2.2, 0, C[2].z + Math.sin(a) * 2.2); g.visible = false; scene.add(g);
      CRIT.push({ g, body, head, ears, ok: false, a, hop: Math.random(), x: g.position.x, z: g.position.z, tx: g.position.x, tz: g.position.z, wait: 1 + i * 0.6 }); }
    const PULSE = glowS(0xfff3c4, 1); PULSE.material.opacity = 0; const RINGP = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); RINGP.rotation.x = -Math.PI / 2; scene.add(RINGP);
    const MARK = glowS(0xffe2a0, 0.12); MARK.material.opacity = 0;                // la marca de luz en la frente
    const all = () => st.done[0] && st.done[1] && st.done[2];
    const light = v => { CUw.uLight.value = Math.max(CUw.uLight.value, v); };
    const objTxt = () => { if (S.phase !== 'pupTemple') return; const k = st.at; if (all()) setObj('Sigue el llamado hasta el templo'); else if (k < 0 || st.done[k]) setObj('Ve a la columna de luz · ' + NAME[st.done.indexOf(false)]); else if (k >= 0 && st.un[k] && !st.done[k]) setObj(NAME[k] + ' · ' + Math.min(st.n[k], NEED[k]) + ' / ' + NEED[k]); else setObj('Sigue el rastro de luz'); };
    function unlock(k) {
      st.un[k] = true; light(0.2 + k * 0.1); S.flash = 0.7; chord(392 + k * 60, 0.08); whoosh(0.35, 700); SND.yip(); burst(pup.pos.x, pup.pos.y + 0.3, pup.pos.z, 0xffe2a0, 22, 1.2); rng(pup.pos.x, pup.pos.y, pup.pos.z, 0.3, 3.2, 1.2, 0xffd27a, 0.8);
      flash(NAME[k], '#ffd27a');
      if (k === 0) { sayNow('La marca de su frente arde. Bajo sus patas, en pleno aire, aparece un suelo de luz.', 4.6); say(isTouch ? 'Salto espectral: en el aire, toca Saltar otra vez. Atrapa las luciérnagas.' : 'Salto espectral: en el aire, Espacio otra vez. Atrapa las luciérnagas.', 5); }
      if (k === 1) { sayNow('Las runas del muro se encienden bajo sus patas: la piedra lo sostiene como si fuera suelo.', 4.6); say('Correr por la pared: corre junto al muro, salta hacia él y sigue corriendo. Saltar de nuevo lo impulsa lejos.', 5.5); }
      if (k === 2) { sayNow('La luz ya no cabe dentro de él. Late: crece y se encoge, como una respiración.', 4.4); say((isTouch ? 'Toca Luz' : 'Pulsa Enter') + ' cuando el anillo esté más grande y brillante. Si la sueltas antes, se le escapa.', 5.5); }
      objTxt();
    }
    function master(k) {
      st.done[k] = true; chord(523, 0.09); chord(659, 0.06); bell(784, 0.03); S.flash = 0.5; flash(NAME[k] + ' · dominado', '#b8ffb0'); burst(pup.pos.x, pup.pos.y + 0.4, pup.pos.z, 0xb8ffb0, 26, 1.3);
      if (k === 0) sayNow('Ya no lo piensa: salta, y el aire le responde. El rastro vuelve a encenderse.', 4.4);
      if (k === 1) sayNow('Lo que era un muro ahora es un camino. Queda una lección, la más difícil.', 4.4);
      if (k === 2) { sayNow('El claro respira otra vez. Su manada sigue siendo sombra; todavía no puede con tanto. Pero ya sabe que se puede.', 6); say('Ahora sí: el llamado del templo se oye claro.', 3.6); for (const P of PLANTS) if (!P.ok) purify(P, true); for (const Q of CRIT) if (!Q.ok) freeCrit(Q); }
      st.at = -1; objTxt();
    }
    function purify(P, quiet) { P.ok = true; P.k = 0.001; P.parts.forEach((m, j) => { m.material = liveM[(P.i + j) % 3]; }); for (const f of P.fl) f.visible = true; burst(P.g.position.x, 0.4, P.g.position.z, 0xb8ffb0, 10, 0.7); if (!quiet) bell(660 + P.i * 40, 0.03); }
    function freeCrit(Q) { Q.ok = true; Q.body.material = furM; Q.head.material = furM; for (const e of Q.ears) e.material = furM; burst(Q.g.position.x, 0.3, Q.g.position.z, 0xfff3c4, 12, 0.8); SND.yip(); Q.wait = 0; }
    function firePulse() {
      if (st.cd > 0 || !st.un[2] || S.cine) return; st.cd = 1.1;
      const k = 0.5 + 0.5 * Math.sin(st.t * 3.3), good = k > 0.72, R = good ? 2.7 : 1.2, x = pup.pos.x, z = pup.pos.z;
      rng(x, pup.pos.y, z, 0.3, R, good ? 0.9 : 0.5, good ? 0xfff3c4 : 0x9b8fb8, good ? 0.9 : 0.5); burst(x, pup.pos.y + 0.3, z, good ? 0xfff3c4 : 0x9b8fb8, good ? 18 : 6, good ? 1.2 : 0.6); S.flash = good ? 0.35 : 0;
      if (good) { chord(440, 0.07); whoosh(0.3, 900); } else { thump(0.12); SND.whimper(); st.weak++; if (st.weak === 1 || st.weak === 4) sayNow('Se le escapó: la soltó cuando estaba encogida. Espera a que el anillo esté grande.', 4.2); }
      let got = 0;
      for (const P of PLANTS) if (!P.ok && Math.hypot(P.g.position.x - x, P.g.position.z - z) < R) { purify(P); got++; }
      for (const Q of CRIT) if (!Q.ok && Q.g.visible && Math.hypot(Q.g.position.x - x, Q.g.position.z - z) < R) { freeCrit(Q); got++; }
      for (const q of SOMBRAS) if (Math.hypot(q.pos.x - x, q.pos.z - z) < R + 1) q.stun = Math.max(q.stun || 0, good ? 3 : 1);   // las sombras retroceden ante la luz
      if (got) { st.n[2] += got; if (!st.said.p1) { st.said.p1 = 1; say('Donde toca la luz, lo marchito recuerda su color.', 3.6); } if (st.n[2] >= NEED[2] && !st.done[2]) master(2); else objTxt(); }
    }
    function tick(dt, now) {
      st.t += dt; st.cd = Math.max(0, st.cd - dt);
      for (const P of PADS) { if (!P.g.visible) continue; P.t += dt; const u = P.t / 0.7; if (u >= 1) { P.g.visible = false; continue; } P.g.scale.setScalar(0.6 + u * 0.9); P.d.material.opacity = 0.5 * (1 - u); P.r.material.opacity = 0.9 * (1 - u); }
      const pro = S.phase === 'pupTemple';                                // v9d: las lecciones son después de la Grieta (antes, la sombra no deja aprender)
      BEAM.forEach((B, k) => { const on = pro && st.bless && !st.done[k] && (k === 0 || st.done[k - 1]); B.b.material.opacity = lerp(B.b.material.opacity, on ? 0.22 + 0.1 * Math.sin(now * 2 + k) : 0, Math.min(1, dt * 2)); B.ring.material.opacity = lerp(B.ring.material.opacity, on ? 0.4 : st.done[k] ? 0.12 : 0.05, Math.min(1, dt * 2)); });
      for (const P of PLANTS) if (P.k > 0 && P.k < 1) { P.k = Math.min(1, P.k + dt * 1.6); const s = 1 + 0.35 * Math.sin(P.k * Math.PI); P.g.scale.setScalar(s); }
      MARK.material.opacity = st.bless && isPro() && PJ.head ? 0.55 + 0.25 * Math.sin(now * 3) : 0;
      if (MARK.material.opacity > 0) { PJ.head.getWorldPosition(MARK.position); MARK.position.y += 0.07; }
      if (!pro) { for (const M of MOTES) M.s.visible = false; for (const s of WALL.marks) s.material.opacity = 0; PULSE.material.opacity = 0; RINGP.material.opacity = 0; if (S.phase !== 'pupTemple') for (const Q of CRIT) Q.g.visible = Q.ok && isPro(); return; }
      // la chispa: al empezar a andar
      if (!st.bless && !S.cine) { st.bless = true; S.blessT = 0; light(0.1); S.flash = 0.5; chord(330, 0.07); burst(pup.pos.x, pup.pos.y + 0.5, pup.pos.z, 0xffe2a0, 16, 1); SND.yip();
        say('Una chispa de la Grieta se le queda en la frente. No quema. Pesa, como una promesa.', 5); say('Libre de la sombra, por fin puede aprender. Tres columnas de luz marcan dónde.', 4.6); objTxt(); }
      // llegar a cada claro
      for (let k = 0; k < 3; k++) {
        if (st.done[k] || (k > 0 && !st.done[k - 1])) continue;
        const d = Math.hypot(pup.pos.x - C[k].x, pup.pos.z - C[k].z);
        if (st.at !== k && d < 4.2 && st.bless) { st.at = k; st.grT = 0; st.j0 = pup.jumps || 0; st.p0 = pup.plants || 0;
          if (k === 0) say('Un claro de piedras viejas. Arriba flotan luciérnagas de luz. El cachorro salta... y no llega.', 5);
          if (k === 1) say('Un muro de runas le corta el paso al rastro. Liso, alto. Ningún lobo sube por ahí.', 4.6);
          if (k === 2) { say('Aquí la sombra se comió todo: las plantas están negras y unos animalitos sin color lo miran, quietos.', 5.2); for (const Q of CRIT) Q.g.visible = true; } }
        if (st.at === k && !st.un[k]) { st.grT += dt; const tried = k === 0 ? (pup.jumps || 0) > st.j0 && pup.ground : k === 1 ? (pup.plants || 0) > st.p0 : st.grT > 3.5; if ((tried && st.grT > 1.2) || st.grT > 9) unlock(k); }
        break;
      }
      // 1 · luciérnagas
      const m0 = st.un[0] && !st.done[0] || (st.at === 0 && !st.done[0]);
      for (const M of MOTES) { M.t = Math.max(0, M.t - dt); M.s.visible = m0 && M.t <= 0; if (!M.s.visible) continue; M.s.position.set(M.x + Math.sin(now * 0.8 + M.a) * 0.25, M.y + Math.sin(now * 1.7 + M.a * 2) * 0.1, M.z + Math.cos(now * 0.7 + M.a) * 0.25);
        if (st.un[0] && pup.dj && Math.hypot(pup.pos.x - M.s.position.x, pup.pos.z - M.s.position.z) < 0.75 && pup.pos.y > h1 * 1.12 && pup.pos.y + 0.75 > M.y) { M.t = 2.5; st.n[0]++; bell(700 + st.n[0] * 60, 0.035); burst(M.s.position.x, M.s.position.y, M.s.position.z, 0xfff3c4, 12, 0.8); if (st.n[0] >= NEED[0]) master(0); else objTxt(); } }
      // 2 · el muro
      const w1 = st.at === 1 || (st.un[1] && !st.done[1]); for (const s of WALL.marks) s.material.opacity = lerp(s.material.opacity, w1 ? (st.un[1] ? 0.75 : 0.25) * (0.6 + 0.4 * Math.sin(now * 3 + s.position.x)) : 0, Math.min(1, dt * 3));
      if (st.un[1] && !st.done[1]) { const n = (pup.wrunN || 0) - (st.w0 === undefined ? (st.w0 = pup.wrunN || 0) : st.w0); if (n !== st.n[1]) { st.n[1] = n; bell(620 + n * 70, 0.035); if (n >= NEED[1]) master(1); else objTxt(); } }
      // 3 · la luz
      const p3 = st.un[2] && !S.cine, k3 = 0.5 + 0.5 * Math.sin(st.t * 3.3);
      PULSE.material.opacity = p3 ? 0.1 + 0.3 * k3 : 0; RINGP.material.opacity = p3 ? 0.15 + 0.6 * k3 * k3 : 0;
      if (p3) { PULSE.position.set(pup.pos.x, pup.pos.y + 0.3, pup.pos.z); PULSE.scale.setScalar(0.5 + 1.1 * k3); RINGP.position.set(pup.pos.x, pup.pos.y + 0.05, pup.pos.z); RINGP.scale.setScalar(0.35 + 0.9 * k3); RINGP.material.color.setHex(k3 > 0.72 ? 0xfff3c4 : 0x9b8fb8); }
      if (p3 && !(CALL.hyp > 0.2)) setAct('Luz', firePulse); else if (st.un[2] && act === firePulse) setAct(null);
      for (const Q of CRIT) { if (!Q.g.visible) continue; Q.wait -= dt;
        if (Q.wait <= 0) { Q.wait = Q.ok ? 0.5 + Math.random() : 2 + Math.random() * 3; const a = Math.random() * 6.283, r = Q.ok ? 1.2 + Math.random() * 1.5 : 1.5 + Math.random() * 2.5, cx = Q.ok ? pup.pos.x : C[2].x, cz = Q.ok ? pup.pos.z : C[2].z; Q.tx = cx + Math.cos(a) * r; Q.tz = cz + Math.sin(a) * r; }
        const dx = Q.tx - Q.x, dz = Q.tz - Q.z, d = Math.hypot(dx, dz), sp = Q.ok ? 2.6 : 0.8;
        if (d > 0.1) { Q.x += dx / d * Math.min(d, sp * dt); Q.z += dz / d * Math.min(d, sp * dt); Q.hop += dt * (Q.ok ? 7 : 3.2); Q.g.rotation.y = Math.atan2(dx, dz); }
        Q.g.position.set(Q.x, d > 0.1 ? Math.abs(Math.sin(Q.hop)) * (Q.ok ? 0.22 : 0.08) : 0, Q.z); }
    }
    return { st, C, NEED, NAME, tick, all, pass: () => true, lively: () => S.phase !== 'pup', can: () => S.phase === 'pup' ? { dj: false, wall: false, wrun: false } : S.phase === 'pupTemple' ? { dj: st.un[0], wall: st.un[1], wrun: st.un[1] } : { dj: true, wall: true, wrun: true }, obj: () => objTxt(), /* v9d: sombra = solo caminar */ firePulse, MOTES, PLANTS, CRIT, WALL, h1 };
  })();

  /* ===== v7 · andar de animal: las patas pisan donde deben =====
     Sobre la pose base (cabeza, cola, orejas), las cuatro patas se resuelven por cinemática inversa: cada pie queda plantado en el
     suelo mientras el cuerpo avanza y se levanta en arco para el paso siguiente. Caminata de cuatro tiempos, trote en diagonales y
     galope con el lomo que se recoge y se estira. En el aire la pose sigue la velocidad vertical: se estira al subir, se recoge
     arriba y busca el suelo con las manos al caer. */
  function gaitIK(R, A, dt, now) {
    gaitQuad(R, A, dt, now);
    const K = R.ik; if (!K || !R.body) return;
    R.ikW = lerp(R.ikW === undefined ? 1 : R.ikW, (A.sit || A.lie) ? 0 : 1, Math.min(1, dt * 6)); const w = R.ikW; if (w < 0.02) return;
    const hs = A.hs, sc = A.sc || 1, v = hs / sc, mv = smooth(hs / 0.5), wW = 1 - smooth((hs - 1.3) / 1.3), wG = smooth((hs - 3.9) / 1.6), wT = Math.max(0, 1 - wW - wG), p = R.ph, tw = 2 * Math.PI * p, f = Math.max(0.6, A.freq || 2);
    const B = R.body, Lg0 = K.legs[0].a + K.legs[0].b, air = !!A.air;
    // tronco: al galope cabecea y el lomo se recoge y se estira; al arrancar o frenar se inclina
    const acc = clamp(((hs - (R.hsP === undefined ? hs : R.hsP)) / Math.max(dt, 1e-3)) * 0.02, -0.14, 0.14); R.hsP = hs; R.accS = lerp(R.accS || 0, acc, Math.min(1, dt * 5));
    const flex = air ? 0 : wG * 0.2 * Math.sin(tw + 0.5) * mv;
    if (R.front) R.front.rotation.x = lerp(R.front.rotation.x, flex, w); if (R.rear) R.rear.rotation.x = lerp(R.rear.rotation.x, -flex, w);
    if (!air) { B.rotation.x += (wG * 0.08 * Math.sin(tw + 1.4) * mv - R.accS) * w; B.position.y += (wG * 0.1 * Math.sin(tw - 0.6) - 0.05 * (wT + wW * 0.5) * mv) * Lg0 * w; }
    const bp = B.rotation.x, by = B.position.y, k = clamp((A.vy || 0) / 5, -1, 1), rise = Math.max(0, k), fall = Math.max(0, -k), apex = 1 - Math.abs(k);
    K.legs.forEach((Lk, i) => {
      const L = R.legs[i]; if (!L || !L.up || !L.lo) return;
      const fr = L.fr, par = fr ? R.front : R.rear, pr = par ? par.rotation.x : 0, hz = (par ? par.position.z : 0) + Lk.z, Lg = Lk.a + Lk.b;
      let tu, tl, pawX;
      if (air) {                                                             // sube estirado, arriba se recoge, cae buscando el suelo con las manos
        const U = fr ? [-0.89, 0.74, -0.75, 1.15, -0.5, 0.1] : [0.69, 0.22, -0.7, 1.55, -0.5, 1.2];
        tu = U[0] * rise + U[2] * apex + U[4] * fall; tl = U[1] * rise + U[3] * apex + U[5] * fall; pawX = 0.5 * rise + 0.2 * apex - (fr ? 0.5 : 0.1) * fall;
        tu = spr(R, 'iu' + i, tu, 200, 22, dt); tl = spr(R, 'il' + i, tl, 200, 22, dt);
      } else {
        let tz = 0, ty = 0, toe = 0; const smax = Lg * 1.0;
        for (const [G, wg, lift, lead] of [[GAIT.walk, wW, 0.2, 0.03], [GAIT.trot, wT, 0.3, 0.02], [GAIT.gallop, wG, 0.42, fr ? 0.26 : -0.1]]) {
          if (wg < 0.01) continue; const u = (p + G.off[i]) % 1, sl = Math.min(smax, v * G.duty / f); let z, y, t2;
          if (u < G.duty) { const s = u / G.duty; z = sl * (0.5 - s); y = 0; t2 = 0.3 * smooth((s - 0.75) / 0.25); }                       // apoyado: el pie no se mueve respecto del suelo
          else { const s = (u - G.duty) / (1 - G.duty), e = s * s * (3 - 2 * s); z = sl * (e - 0.5); y = Math.sin(Math.PI * Math.pow(s, 0.85)) * lift * Lg; t2 = 0.75 * Math.sin(Math.PI * Math.min(1, s * 1.5)) - 0.3 * smooth((s - 0.7) / 0.3); }
          tz += (z + lead * Lg) * wg; ty += y * wg; toe += t2 * wg;
        }
        tz *= mv; ty *= mv; toe *= mv;
        const hy = Lk.y * Math.cos(bp) - hz * Math.sin(bp), hzz = Lk.y * Math.sin(bp) + hz * Math.cos(bp);          // la cadera con el cabeceo del tronco
        const dz = hz + tz + (fr ? 0.004 : 0.008) - hzz, dy = K.pawH + ty - (by + hy), th = bp + pr;
        const y2 = dy * Math.cos(th) + dz * Math.sin(th), z2 = -dy * Math.sin(th) + dz * Math.cos(th), q = petIK(z2, y2, Lk.a, Lk.b, Lk.kn);
        tu = spr(R, 'iu' + i, q[0], 520, 40, dt); tl = spr(R, 'il' + i, q[1], 520, 40, dt); pawX = -(th + tu + tl) + toe;
      }
      L.up.rotation.x = lerp(L.up.rotation.x, tu, w); L.lo.rotation.x = lerp(L.lo.rotation.x, tl, w); if (L.paw) L.paw.rotation.x = lerp(L.paw.rotation.x, air ? pawX : pawX, w);
    });
    // orejas atrás y cola al viento cuando corre; cola arriba al subir, abajo al caer
    const sw = smooth((hs - 2.2) / 2.5);
    if (R.ears) for (const e of R.ears) e.rotation.x += (0.55 * sw + 0.3 * rise * (air ? 1 : 0)) * w;
    if (R.tail && R.tail[0]) { R.tail[0].rotation.x += (air ? 0.5 * rise - 0.5 * fall : 0.3 * sw) * w; for (let i = 1; i < R.tail.length; i++) R.tail[i].rotation.x += (air ? -0.1 * k : -0.06 * sw) * w; }
  }
  self.HM_DBG = () => ({ S, pup, LL, CALL, cam, camera, boxes, PJ, scene, pl, renderer, ZN: typeof HM_ZONAS !== 'undefined' ? HM_ZONAS : null, EYES: typeof EYES !== 'undefined' ? EYES : null, HAIR: typeof BAND !== 'undefined' ? BAND.hair : null });   // para las pruebas automáticas (herramientas/probar-juego.py)
  return { pre, post, allSeeds, llamado: () => LL, fuente: () => FU, fauna: () => FA, combate: () => CB, say: (t, d) => say(t, d), seedsTaken: () => S.seeds, pupRig: () => ({ g: PUPG, PJ }), wc: () => ({ WC, snd: PUPSND, groundAt }), audio: () => AU, phase: () => S.phase, sombras: () => ({ list: SOMBRAS, makeQuad, makePerson }), chars: () => ({ CUk, CUw, addOutlines }), fx: () => ({ burst, bell }), hitSombra, freeSombra, st: () => S, hurt: (Sb, d) => hurt(Sb, d) };
})();

try {   // StudioHuman: si algo de esto fallara, el juego sigue igual