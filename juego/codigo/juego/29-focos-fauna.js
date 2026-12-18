  /* ----- Los focos de luz (StudioHuman 5) ---------------------------------------------------------------------------------
     La Zona 1 tiene 4 ciudades. Cada ciudad se libera con 3 focos de luz, de uno en uno: el siguiente foco recién aparece
     cuando el anterior está listo (Nv 3). Ahora se juega la Ciudad A; las otras tres quedan anunciadas en el panel.
     · Reúnes orbes de luz (las 3 Semillas, cada Eco, cada 3 sombras liberadas y los orbes que aparecen en lo alto).
     · De a 3 orbes, el foco activo sube de nivel (1 → 3) y su luz se agranda. Cada nivel deja algo: una habilidad nueva,
       algo para el lobo o un techo más alto para todas las habilidades (que se suben practicando).
     · El foco 1 es la Grieta. Los focos 2 y 3 aparecen a una distancia pareja dentro de la ciudad (se mueven desde
       StudioHuman → Mundo → Mapa → Focos de luz).
     · Con los 3 focos en Nv 3: medita en la Grieta, amanece y la Ciudad A queda liberada. El progreso queda guardado. */
  const FU = (() => {
    const KEY = 'hm-fuente';
    const PK = (() => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo && Array.isArray(p.mundo.focos)) ? p.mundo.focos : []; } catch (e) { return []; } })();
    const pkXZ = (i, x, z) => { const q = PK[i]; return q && isFinite(q.x) && isFinite(q.z) && Math.hypot(q.x, q.z) < 74 && Math.hypot(q.x, q.z) > 16 ? [+q.x, +q.z] : [x, z]; };
    const CITIES = ['Ciudad A', 'Ciudad B', 'Ciudad C', 'Ciudad D'];
    const F2 = pkXZ(0, 8, 36), F3 = pkXZ(1, 33, 4.5);
    const FOCOS = [
      { n: 'la Grieta', x: 0, z: 0, R: [3, 14, 22, 30], give: ['Acrobacia: aprendes a esquivar y a deslizarte (lo demás llega practicando).', 'El lobo aprende a Morder · tus habilidades ya pueden llegar a Nv 3.', 'Tu luz interior aguanta más lejos de la luz · aparece el segundo foco.'] },
      { n: 'la plaza de la fuente', x: F2[0], z: F2[1], R: [0, 11, 18, 26], give: ['El lobo aprende a Embestir.', 'Tus habilidades ya pueden llegar a Nv 4.', 'El hilo entre ustedes se hace más fuerte · aparece el tercer foco.'] },
      { n: 'la torre caída', x: F3[0], z: F3[1], R: [0, 11, 18, 26], give: ['Luz plena: tu luz interior dura el doble.', 'Tus habilidades ya pueden llegar a Nv 5 (maestría).', 'La Ciudad A está lista para amanecer.'] }
    ];
    let st = { v: SAVE_VER, f: [0, 0, 0], orbs: 0, seeds: 0, echo: [], fr: [], spawns: [], city: 0 };
    try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.v === SAVE_VER && Array.isArray(o.f)) st = Object.assign(st, o); } catch (e) {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
    const total = () => st.f[0] + st.f[1] + st.f[2];
    const cur = () => st.f[0] < 3 ? 0 : st.f[1] < 3 ? 1 : st.f[2] < 3 ? 2 : -1;          // el foco que toca ahora (-1 = los tres listos)
    const shown = i => i === 0 || st.f[i - 1] >= 3;                                     // un foco aparece cuando el anterior está listo
    const glowM = c => new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

    /* los focos 2 y 3: un pedestal con tres anillos (uno por nivel) y un cristal; no se ven hasta que les toca */
    const stoneM = new THREE.MeshStandardMaterial({ color: 0x8d8579, roughness: 0.9 });
    FOCOS.forEach((T, i) => {
      if (i === 0) return;
      const g = new THREE.Group(); g.position.set(T.x, 0, T.z); scene.add(g);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.22, 16), stoneM); base.position.y = 0.11; base.receiveShadow = true; g.add(base);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.9, 8), stoneM); ped.position.y = 0.67; ped.castShadow = ped.receiveShadow = true; g.add(ped);
      const rings = [0, 1, 2].map(k => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.62 + k * 0.3, 0.035, 6, 28), new THREE.MeshBasicMaterial({ color: 0x5a3f88 })); r.rotation.x = Math.PI / 2; r.position.y = 0.24; g.add(r); return r; });
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0x6b4aa0 })); cr.position.y = 1.6; cr.scale.y = 1.5; g.add(cr);
      const halo = new THREE.Sprite(glowM(0x9b6cff)); halo.position.y = 1.6; halo.scale.setScalar(1.6); halo.material.opacity = 0.35; g.add(halo);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 70, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xc9b4ff, transparent: true, opacity: 0, depthWrite: false, fog: false })); beam.position.y = 36; g.add(beam);
      try { W.outline(ped, 0.012); } catch (e) {}
      const box = { min: new V3(T.x - 0.5, 0, T.z - 0.5), max: new V3(T.x + 0.5, 1.12, T.z + 0.5), id: boxes.length, foco: true }; boxes.push(box);   // el pedestal es sólido
      const low = { min: new V3(T.x - 1.5, 0, T.z - 1.5), max: new V3(T.x + 1.5, 0.22, T.z + 1.5), id: boxes.length, foco: true }; boxes.push(low);
      Object.assign(T, { g, cr, halo, beam, rings, box, low, hintT: 0 });
    });
    function paint() {
      const c = cur();
      FOCOS.forEach((T, i) => {
        if (i === 0) return; const on = shown(i), lv = st.f[i], act = c === i;
        T.g.visible = on; T.box.max.y = on ? 1.12 : -1; T.low.max.y = on ? 0.22 : -1;                                // mientras no aparece, no estorba
        T.rings.forEach((r, k) => r.material.color.setHex(lv > k ? 0xffd27a : 0x5a3f88));
        T.cr.material.color.setHex(lv >= 3 ? 0xfff3c4 : lv > 0 ? 0xffe2a0 : 0xc9b4ff); T.halo.material.color.setHex(lv > 0 ? 0xffd27a : 0x9b6cff);
        T.halo.material.opacity = lv >= 3 ? 0.95 : lv > 0 ? 0.7 : 0.5; T.halo.scale.setScalar(1.6 + lv * 0.6); T.beam.material.color.setHex(lv > 0 ? 0xffd27a : 0xc9b4ff); T.beam.material.opacity = act ? 0.26 : lv >= 3 ? 0.14 : 0.1;
      });
    }

    /* orbes que aparecen en lo alto (muros, techos, ruinas) alrededor del foco, más allá de su luz: hay que llegar */
    const VIS = [];
    function mkOrb(s) {
      const g = new THREE.Group(); g.position.set(s.x, s.y, s.z); scene.add(g);
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
      const halo = new THREE.Sprite(glowM(0xffd27a)); halo.scale.setScalar(1.4);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 40, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.2, depthWrite: false, fog: false })); beam.position.y = 20;
      g.add(core, halo, beam); VIS.push({ s, g, core });
    }
    function spawnOrbs(n, cx0, cz0, rMin, rMax) {
      const cand = [];
      for (const b of boxes) {
        if (!b.id || b.tree || b.inv || b.bush || b.foco) continue;
        const w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y; if (w < 1.2 || d < 1.2 || w > 24 || d > 24 || h < 0.8 || h > 5.6) continue;
        const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, r = Math.hypot(cx - cx0, cz - cz0); if (r < rMin || r > rMax || Math.hypot(cx, cz) > 74) continue;
        if (boxes.some(o => o !== b && o.id && o.min.y < h + 2.2 && o.max.y > h + 0.05 && cx > o.min.x - 0.4 && cx < o.max.x + 0.4 && cz > o.min.z - 0.4 && cz < o.max.z + 0.4)) continue;   // algo encima
        if (st.spawns.some(s => !s.t && Math.hypot(s.x - cx, s.z - cz) < 8) || ROUTE.some(R => Math.hypot(R.p[0] - cx, R.p[2] - cz) < 8) || FOCOS.some(T => Math.hypot(T.x - cx, T.z - cz) < 5)) continue;
        cand.push({ x: +cx.toFixed(2), y: +(h + 1).toFixed(2), z: +cz.toFixed(2), a: Math.atan2(cz - cz0, cx - cx0) });
      }
      for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [cand[k], cand[j]] = [cand[j], cand[k]]; }
      const got = [];
      for (const c of cand) { if (got.length >= n) break; if (got.some(o => Math.abs(Math.atan2(Math.sin(o.a - c.a), Math.cos(o.a - c.a))) < 0.9)) continue; got.push(c); }   // repartidos alrededor
      for (const c of cand) { if (got.length >= n) break; if (!got.includes(c)) got.push(c); }
      for (let k = 0; got.length < n && k < 80; k++) { const a = rnd() * 6.283, r = rMin + rnd() * (rMax - rMin), x = cx0 + Math.cos(a) * r, z = cz0 + Math.sin(a) * r;   // si no hay dónde, en el suelo de la zona oscura
        if (Math.hypot(x, z) < 72 && !W.inWater(x, z) && !boxes.some(b => b.id && x > b.min.x - 0.6 && x < b.max.x + 0.6 && z > b.min.z - 0.6 && z < b.max.z + 0.6)) got.push({ x: +x.toFixed(2), y: 1, z: +z.toFixed(2) }); }
      for (const c of got) { const s = { x: c.x, y: c.y, z: c.z, t: 0 }; st.spawns.push(s); mkOrb(s); }
      save();
    }

    /* ganar orbes */
    function gain(n, why) {
      st.orbs += n; save(); hud();
      try { flash('+' + n + ' orbe' + (n === 1 ? '' : 's') + ' de luz · ' + why, '#ffd27a'); } catch (e) {}
      bell(784, 0.04); bell(988, 0.03, 0.12);
      const c = cur(); if (st.orbs === 3 && c >= 0) say('Ya tienes 3 orbes. Llévalos al foco de luz: ' + FOCOS[c].n + '.', 3.8);
      obj();
    }
    function tickPick() {
      const D = wolf(), C = new V3(pl.pos.x, pl.pos.y + pl.h / 2, pl.pos.z);
      for (const v of VIS) {
        if (v.s.t) continue;
        const near = C.distanceTo(v.g.position) < 1.6 || (D && D.hmCtrl && Math.hypot(D.pos.x - v.s.x, D.pos.z - v.s.z) < 1.3 && Math.abs(D.pos.y + 0.4 - v.s.y) < 1.4);
        if (!near) continue;
        v.s.t = 1; v.g.visible = false; burst(v.s.x, v.s.y, v.s.z, 0xfff3c4, 24, 1.2); rng(v.s.x, v.s.y - 0.6, v.s.z, 0.2, 3, 1, 0xffd27a, 0.8); try { addXP(30); } catch (e) {}
        gain(1, 'en lo alto');
      }
    }

    /* lo que da cada nivel de cada foco */
    function apply(quiet) {
      const T = total(), K = self.HM_SKM || {};
      if (st.seeds > 0) { LEARN.parkour = true; LEARN.luz = true; }
      if (st.f[0] >= 1) LEARN.acro = true;
      self.HM_FULUZ = st.f[2] >= 1 ? 0.5 : st.f[0] >= 3 ? 0.75 : 1;
      self.HM_WOLFUNL = (st.f[0] >= 2 ? 1 : 0) + (st.f[1] >= 1 ? 1 : 0); self.HM_WOLFK = 1;
      self.HM_SKCAP = 2 + (T >= 2 ? 1 : 0) + (T >= 5 ? 1 : 0) + (T >= 8 ? 1 : 0);
      const b = (st.f[1] >= 3 ? 3 : 0) + (K.bond || 0); BOND.soft = 7 + b; BOND.warn = 10 + b * 1.3; BOND.max = 12 + b * 1.6;
      paint(); hud(); if (!quiet) obj();
      try { if (self.HM_SKREF) self.HM_SKREF(); } catch (e) {}
    }
    function levelUp(i) {
      const T = FOCOS[i]; if (!T || cur() !== i || st.orbs < 3) return;
      st.orbs -= 3; st.f[i]++; save(); setAct(null); const lv = st.f[i], R = T.R[lv];
      growZone(i, T.x, T.z, R, 3.5, i ? 0.85 : 0.5);
      S.flash = 1; S.shake = 0.25; chord(i ? 523 : 392, 0.09); chord(i ? 659 : 587, 0.06); whoosh(0.5, 500);
      burst(T.x, 1.2, T.z, 0xfff3c4, 50, 2.2); rng(T.x, 0.3, T.z, 0.5, R, 2.2, 0xffd27a, 0.8);
      try { flash('Foco ' + (i + 1) + ' · ' + T.n + ' · Nv ' + lv + '/3', '#ffd27a'); addXP(150); } catch (e) {}
      say(T.give[lv - 1], 5);
      apply();
      if (lv >= 3 && i < 2) { const N = FOCOS[i + 1]; say('El foco ' + (i + 2) + ' despierta en ' + N.n + '. Busca su haz de luz violeta.', 4.8); burst(N.x, 1.4, N.z, 0xc9b4ff, 30, 1.6); bell(523, 0.05, 0.4); }
      if (lv < 3 || i < 2) spawnOrbs(3, T.x, T.z, R + 3, R + 30);
      readyCheck();
    }
    function readyCheck() {
      if (cur() < 0 && S.phase === 'kid') {
        S.phase = 'final';
        say('Los tres focos arden. La luz ya alcanza toda la ciudad. Falta un último paso.', 4.4);
        say(isTouch ? 'Vuelve a la Grieta y, quieto, toca Meditar.' : 'Vuelve a la Grieta y, quieto, medita (M).', 4.4);
        setObj('Medita en la Grieta · amanece la Ciudad A');
      }
    }
    function act() {                                                      // botón de acción junto al foco que toca
      if (S.phase !== 'kid' && S.phase !== 'final') return null;
      const c = cur(); if (c < 0) return null; const T = FOCOS[c], d = Math.hypot(pl.pos.x - T.x, pl.pos.z - T.z), now = performance.now() / 1000;
      if (d > (c === 0 ? 4.5 : 3.4)) return null;
      if (st.orbs >= 3) return [c === 0 || st.f[c] > 0 ? 'Dar 3 orbes al foco' : 'Encender el foco de luz', () => levelUp(c)];
      if (c > 0 && now - T.hintT > 6) { T.hintT = now; try { flash('Este foco necesita 3 orbes de luz (tienes ' + st.orbs + ')', '#c9b4ff'); } catch (e) {} }
      return null;
    }
    function obj() {                                                      // el objetivo siguiente, siempre claro
      if (S.phase !== 'kid') return; const D = wolf(); if (D && !D.tamed) return;
      const c = cur(); if (c < 0) return; const T = FOCOS[c];
      if (st.orbs >= 3) setObj('Lleva 3 orbes al foco ' + (c + 1) + ': ' + T.n + ' · Nv ' + st.f[c] + '/3');
      else setObj('Reúne orbes de luz (' + st.orbs + '/3) · foco ' + (c + 1) + ' de 3' + (run.next < 3 ? ' · Semillas ' + run.next + '/3' : ''));
    }
    function hud() {
      const c = cur(), L = el('stFuL'), O = el('stFuO'); if (L) L.textContent = c < 0 ? '3/3 ✓' : (c + 1) + '/3 · Nv ' + st.f[c]; if (O) O.textContent = st.orbs;
      const C = el('fuProg'); if (C && !C.closest('[hidden]')) C.innerHTML = panel();
    }
    function panel() {
      const ok = b => b ? '<b class="fuok">✓</b>' : '<b class="funo">·</b>', c = cur();
      const row = (b, t, u, cls) => '<li' + (cls ? ' class="' + cls + '"' : '') + '>' + ok(b) + '<span>' + t + '<small>' + u + '</small></span></li>';
      let h = '<h2>Zona 1 · ' + CITIES[0] + '</h2><div class="sub">Focos de luz <b>' + st.f.filter(v => v >= 3).length + '/3</b> · llevas <b>' + st.orbs + '</b> orbe' + (st.orbs === 1 ? '' : 's') + ' · techo de habilidades <b>Nv ' + (self.HM_SKCAP || 2) + '</b></div>';
      h += '<div class="fucities">' + CITIES.map((n, i) => '<span class="' + (i === 0 ? (S.phase === 'end' ? 'done' : 'on') : 'lock') + '">' + n + (i === 0 ? (S.phase === 'end' ? ' ✓' : '') : ' · más adelante') + '</span>').join('') + '</div><ul class="fulist">';
      h += row(st.seeds > 0, 'Primera Semilla', 'Trepar (parkour) y tu Luz interior');
      FOCOS.forEach((T, i) => {
        if (!shown(i)) { h += row(false, 'Foco ' + (i + 1) + ' · todavía duerme', 'aparece cuando el foco ' + i + ' llegue a Nv 3', 'fulock'); return; }
        h += '<li class="fuhead"><span>Foco ' + (i + 1) + ' · ' + T.n + (c === i ? ' <em>ahora</em>' : '') + '</span></li>';
        T.give.forEach((g, k) => { h += row(st.f[i] > k, 'Nv ' + (k + 1) + ' (3 orbes)', g); });
      });
      h += row(S.phase === 'end', 'El amanecer de la Ciudad A', 'con los tres focos en Nv 3, medita en la Grieta') + '</ul>';
      h += '<div class="sub">Orbes: las 3 Semillas, cada Eco que escuchas, cada 3 sombras liberadas y los que aparecen en lo alto alrededor del foco cuando su luz crece.</div>';
      try { if (self.HM_SKPANEL) h += self.HM_SKPANEL(); } catch (e) {}
      return h;
    }
    function restore() {                                                  // al volver a jugar: todo como lo dejaste
      FOCOS.forEach((T, i) => { if (st.f[i] > 0) growZone(i, T.x, T.z, T.R[st.f[i]], 2, i ? 0.85 : 0.5); });
      if (st.seeds > run.next) { run.next = Math.min(st.seeds, ROUTE.length); S.seeds = run.next; if (run.next >= ROUTE.length) run.done = true; try { refreshOrbs(); } catch (e) {} }
      for (const s of st.spawns) if (!s.t) mkOrb(s);
      W.ECHOES.forEach((E, i) => { if (st.echo[i]) { E.done = true; S.echoes++; try { E.sp.material.opacity = 0.35; } catch (e) {} } }); try { el('stEcoN').textContent = S.echoes; } catch (e) {}
      apply(true); const f = el('stFu'); if (f) f.hidden = false;
    }
    paint();
    return {
      st, apply, restore, act, obj, hud, panel, FOCOS, cur, total,
      seed(i) { st.seeds = Math.max(st.seeds, i + 1); save(); gain(1, 'Semilla'); if (i === 0) apply(true); },
      echoOrb(i) { if (i < 0 || st.echo[i]) return; st.echo[i] = 1; save(); gain(1, 'Eco'); },
      freed(i) { if (i < 0 || st.fr.includes(i)) return; st.fr.push(i); save(); if (st.fr.length % 3 === 0) gain(1, '3 sombras liberadas'); },   // cada sombra cuenta una sola vez (aunque recargues)
      tick(dt, now) {
        FOCOS.forEach((T, i) => { if (!i || !T.g.visible) return; T.cr.rotation.y += dt * 0.7; T.cr.position.y = 1.6 + Math.sin(now * 1.4 + T.x) * 0.06; T.rings.forEach((r, k) => { r.rotation.z += dt * (0.3 + k * 0.2) * (k % 2 ? -1 : 1); }); });
        for (const v of VIS) if (!v.s.t) { v.core.rotation.y += dt * 1.5; v.g.position.y = v.s.y + Math.sin(now * 2 + v.s.x) * 0.08; }
        if (S.phase === 'kid' || S.phase === 'final') tickPick();
      }
    };
  })();
  { const b = el('bProg'); if (b) b.addEventListener('click', () => { const C = el('fuProg'); if (C) C.innerHTML = FU.panel(); }); }
  let FA = null; try { FA = (() => {

    const CF = (() => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo && p.mundo.fauna && typeof p.mundo.fauna === 'object') ? p.mundo.fauna : {}; } catch (e) { return {}; } })();
    const mult = k => typeof CF[k] === 'number' && isFinite(CF[k]) ? clamp(CF[k], 0, 2.5) : 1, cnt = (k, base) => Math.round(base * mult(k) * (isTouch ? 0.8 : 1));
    const vol = mult('sonido'), R = Math.random, TAU = Math.PI * 2;
    const mats = {}, mat = c => mats[c] || (mats[c] = W.worldMat(c)), flat = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c, side: THREE.DoubleSide }, o || {}));
    const ell = (rx, ry, rz, m, x, y, z, p, seg) => { const g = new THREE.SphereGeometry(1, seg || 8, 6); g.scale(rx, ry, rz); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
    const grp = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); p.add(g); return g; };
    const actors = () => { const L = []; if (isPro()) L.push({ p: pup.pos, v: Math.hypot(pup.vel.x, pup.vel.z), wolf: true }); else { L.push({ p: pl.pos, v: Math.hypot(pl.vel.x, pl.vel.z) }); const D = wolf(); if (D && D.g.visible) L.push({ p: D.pos, v: D.speed || 0, wolf: true, ctrl: !!D.hmCtrl }); } return L; };
    const nearest = (x, y, z, L) => { let bd = 1e9, b = null; for (const a of L) { const d = Math.hypot(a.p.x - x, (a.p.y - y) * 0.6, a.p.z - z); if (d < bd) { bd = d; b = a; } } return { d: bd, a: b }; };
    const freeXZ = (x, z, pad) => Math.hypot(x, z) < 78 && !W.inWater(x, z) && !boxes.some(b => b.id && x > b.min.x - pad && x < b.max.x + pad && z > b.min.z - pad && z < b.max.z + pad);
    const hearD = () => { const a = isPro() ? pup.pos : pl.pos; return a; };
    const say3 = (x, z, fn) => { if (vol <= 0) return; const a = hearD(), d = Math.hypot(a.x - x, a.z - z); if (d < 26) fn(vol * (1 - d / 26)); };

    /* ===== perchas: copas de árboles, techos, postes y algunos lugares en el suelo ===== */
    const PERCH = [];
    for (const p of W.PERCH) PERCH.push({ x: p[0], y: p[1], z: p[2], hi: true });
    for (const b of boxes) { if (!b.id || b.tree || b.inv || b.bush || b.rock) continue; const w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y; if (h < 1.6 || h > 12 || w < 0.5 || d < 0.5) continue;
      if (boxes.some(o => o !== b && o.id && o.min.y < h + 1 && o.max.y > h + 0.05 && (b.min.x + b.max.x) / 2 > o.min.x && (b.min.x + b.max.x) / 2 < o.max.x && (b.min.z + b.max.z) / 2 > o.min.z && (b.min.z + b.max.z) / 2 < o.max.z)) continue;
      PERCH.push({ x: b.min.x + 0.25 + R() * Math.max(0, w - 0.5), y: h, z: R() < 0.5 ? b.min.z + 0.2 : b.max.z - 0.2, hi: h > 2.4 }); }
    for (const [x, z] of [[2, 30], [9, 34], [-4, 38], [-20, -5], [-34, -6.5], [14, 14], [-9, 9], [20, -8], [-14, 30], [36, 22], [5, -44], [-3, -56]]) if (freeXZ(x, z, 0.3)) PERCH.push({ x, y: 0, z, hi: false });

    /* ===== pájaros ===== */
    const WINGG = new THREE.PlaneGeometry(0.15, 0.085), BIRDS = [], BC = [0xc94a3a, 0x3f7fc0, 0xe0b23a, 0x6aa04a, 0x8f6ad0, 0xd9d2c4, 0x2f3340];
    function mkBird(i) {
      const g = new THREE.Group(), s = 0.85 + R() * 0.5, c = BC[i % BC.length], m = mat(c), md = mat(0x2a2733); scene.add(g); g.scale.setScalar(s);
      const body = grp(g, 0, 0.07, 0); ell(0.05, 0.05, 0.085, m, 0, 0, 0, body); ell(0.036, 0.036, 0.04, m, 0, 0.045, 0.07, body);
      const bk = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.035, 4), mat(0xe0a630)); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.04, 0.12); body.add(bk);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.008, 0.09), md); tail.position.set(0, 0.005, -0.1); tail.rotation.x = 0.25; body.add(tail);
      const wings = [1, -1].map(sd => { const w = grp(body, 0.03 * sd, 0.02, 0), pm = new THREE.Mesh(WINGG, mats.wing || (mats.wing = W.worldMat(0x3a3644, { side: THREE.DoubleSide }))); pm.rotation.x = -Math.PI / 2; pm.position.set(0.075 * sd, 0, -0.01); w.add(pm); return w; });
      return { g, body, wings, i, st: 'perch', P: null, t: R() * 6, idle: 4 + R() * 12, from: new V3(), to: new V3(), dur: 1, u: 0, face: R() * TAU, hop: 0, pk: 0 };
    }
    function pickPerch(B, far, nearP) {
      let best = null, bs = 1e9;
      for (let k = 0; k < 14; k++) { const P = PERCH[Math.floor(R() * PERCH.length)]; if (!P || P.used || P === B.P) continue; const d = Math.hypot(P.x - B.g.position.x, P.z - B.g.position.z); if (far && d < far) continue; const sc = nearP ? Math.hypot(P.x - nearP.x, P.z - nearP.z) + (P.hi ? 0 : 6) : Math.abs(d - (far ? far + 8 : 14)) + R() * 6; if (sc < bs) { bs = sc; best = P; } }
      return best;
    }
    function birdFly(B, P, scared) {
      if (!P) return; if (B.P) B.P.used = false; B.P = P; P.used = true; B.st = 'fly'; B.u = 0; B.from.copy(B.g.position); B.to.set(P.x, P.y, P.z);
      const d = B.from.distanceTo(B.to); B.dur = clamp(d / (scared ? 9 : 6.5), 0.7, 7); B.arc = 1.2 + d * 0.12 + (scared ? 1.2 : 0); B.face = Math.atan2(B.to.x - B.from.x, B.to.z - B.from.z);
    }
    { const nB = cnt('pajaros', 18); for (let i = 0; i < nB && PERCH.length > 3; i++) { const B = mkBird(i), P = pickPerch(B) || PERCH[i % PERCH.length]; B.P = P; P.used = true; B.g.position.set(P.x, P.y, P.z); BIRDS.push(B); } }
    function birds(dt, now, L) {
      for (const B of BIRDS) {
        const p = B.g.position, cam = camera.position.distanceTo(p); B.g.visible = cam < 70; B.t += dt;
        if (B.st === 'perch') {
          const N = nearest(p.x, p.y, p.z, L), scare = N.d < (B.P && B.P.hi ? 2.6 : 4.6) + (N.a && N.a.v > 3 ? 1.4 : 0);
          if (scare) { birdFly(B, pickPerch(B, 12), true); say3(p.x, p.z, v => { for (let k = 0; k < 4; k++) burstN(2600, 1.2, 'bandpass', 0.014 * v, 0.045, k * 0.06); });
            for (const O of BIRDS) if (O !== B && O.st === 'perch' && O.g.position.distanceTo(p) < 7 && R() < 0.8) { O.t = 0; O.idle = 0.08 + R() * 0.3; O.scared = true; } continue; }   // la bandada entera levanta vuelo
          if (B.t > B.idle) { B.t = 0; B.idle = 5 + R() * 16; if (B.scared || R() < 0.5) { birdFly(B, pickPerch(B, B.scared ? 10 : 0), B.scared); B.scared = false; continue; } B.pk = 1.2; B.face += (R() - 0.5) * 2.4; }
          B.pk = Math.max(0, B.pk - dt); B.hop = Math.max(0, B.hop - dt * 5); if (R() < dt * 0.5) B.hop = 1;
          B.g.rotation.y += Math.atan2(Math.sin(B.face - B.g.rotation.y), Math.cos(B.face - B.g.rotation.y)) * Math.min(1, dt * 9);
          B.body.rotation.x = B.pk > 0 ? Math.max(0, Math.sin(B.pk * 14)) * 0.7 : Math.sin(now * 2 + B.i) * 0.05; B.body.position.y = 0.07 + Math.sin(B.hop * Math.PI) * 0.05;
          B.wings[0].rotation.z = -1.25; B.wings[1].rotation.z = 1.25;                                                   // alas plegadas
          if (cam < 22 && R() < dt * 0.09 && W.litAt(p.x, p.z) > 0.5) say3(p.x, p.z, v => { const f = 2300 + R() * 1400; tone(f, f * 1.25, 0.012 * v, 0.07, 'sine'); tone(f * 1.2, f * 0.9, 0.01 * v, 0.09, 'sine', 0.09); if (R() < 0.5) tone(f * 1.1, f * 1.4, 0.009 * v, 0.06, 'sine', 0.2); });
        } else {
          B.u = Math.min(1, B.u + dt / B.dur); const e = smooth(B.u);
          p.set(lerp(B.from.x, B.to.x, e), lerp(B.from.y, B.to.y, e) + Math.sin(Math.PI * B.u) * B.arc, lerp(B.from.z, B.to.z, e));
          B.g.rotation.y = B.face; const fl = Math.sin(now * 30 + B.i) * 0.95; B.wings[0].rotation.z = fl * (B.u > 0.85 ? 1.2 : 1); B.wings[1].rotation.z = -fl * (B.u > 0.85 ? 1.2 : 1);
          B.body.rotation.x = B.u < 0.2 ? -0.5 : B.u > 0.8 ? -0.4 : 0.08; B.body.position.y = 0.07;
          if (B.u >= 1) { B.st = 'perch'; B.t = 0; B.idle = 3 + R() * 10; B.hop = 1; }
        }
      }
    }

    /* ===== conejos ===== */
    const RAB = [];
    function mkRabbit(i, x, z) {
      const g = new THREE.Group(), c = [0xb39676, 0xd8d0c2, 0x8a7a6a, 0xe9e2d6][i % 4], m = mat(c); scene.add(g);
      const body = grp(g, 0, 0.11, 0); ell(0.085, 0.085, 0.13, m, 0, 0, 0, body, 10); ell(0.07, 0.075, 0.08, m, 0, 0.01, -0.07, body, 8);
      const head = grp(body, 0, 0.07, 0.13); ell(0.055, 0.055, 0.065, m, 0, 0, 0, head, 8);
      const ears = [1, -1].map(sd => { const e = grp(head, 0.025 * sd, 0.045, -0.015); ell(0.016, 0.07, 0.024, m, 0, 0.06, 0, e, 6); e.rotation.z = -0.18 * sd; return e; });
      ell(0.035, 0.035, 0.035, mat(0xf4f0e8), 0, 0.02, -0.15, body, 6);
      return { g, body, head, ears, home: new V3(x, 0, z), pos: new V3(x, 0, z), face: R() * TAU, st: 'idle', t: R() * 4, idle: 1.5 + R() * 4, hu: 1, hd: 0.3, hx: 0, hz: 0, hh: 0.1, hopFrom: new V3(x, 0, z), up: 0, gone: 0, i };
    }
    { const homes = [[14, 22], [-8, 24], [20, -10], [-22, 12], [50, 18], [-30, 30], [9, -42], [-13, -47], [30, 26], [-60, 4], [16, 56], [58, -18]], nR = cnt('conejos', 9);
      for (let i = 0, k = 0; k < nR && i < 60; i++) { const H = homes[i % homes.length], x = H[0] + (R() - 0.5) * 7, z = H[1] + (R() - 0.5) * 7; if (!freeXZ(x, z, 0.5)) continue; RAB.push(mkRabbit(k++, x, z)); } }
    function hopTo(Q, dx, dz, dist, dur, h) { const l = Math.hypot(dx, dz) || 1; Q.hopFrom.copy(Q.pos); Q.hx = dx / l * dist; Q.hz = dz / l * dist; Q.hu = 0; Q.hd = dur; Q.hh = h; Q.face = Math.atan2(dx, dz); }
    function rabbits(dt, now, L) {
      for (const Q of RAB) {
        if (Q.gone > 0) { Q.gone -= dt; if (Q.gone <= 0) { Q.pos.copy(Q.home); Q.g.visible = true; Q.st = 'idle'; Q.hu = 1; burst(Q.pos.x, 0.15, Q.pos.z, 0xd8c8a8, 5, 0.3); } continue; }
        const cam = camera.position.distanceTo(Q.pos); Q.g.visible = cam < 60; Q.t += dt;
        const N = nearest(Q.pos.x, Q.pos.y, Q.pos.z, L), danger = N.d < (N.a && N.a.wolf ? 6.5 : 4.2) + (N.a && N.a.v > 3 ? 1.5 : 0);
        if (danger && Q.st !== 'flee') { Q.st = 'flee'; Q.up = 0; say3(Q.pos.x, Q.pos.z, v => burstN(700, 0.8, 'lowpass', 0.03 * v, 0.06)); }
        if (Q.st === 'flee' && N.d > 11) { Q.st = 'idle'; Q.t = 0; Q.idle = 1 + R() * 2; }
        if (Q.hu < 1) {                                                         // en medio de un salto
          Q.hu = Math.min(1, Q.hu + dt / Q.hd); const e = Q.hu, y0 = groundAt(Q.pos.x, Q.pos.z, Q.pos.y + 0.3, 0.12);
          Q.pos.x = Q.hopFrom.x + Q.hx * e; Q.pos.z = Q.hopFrom.z + Q.hz * e; collideXZ(Q.pos, 0.14, Q.pos.y, 0.3);
          const rr = Math.hypot(Q.pos.x, Q.pos.z); if (rr > 77) { Q.pos.x *= 77 / rr; Q.pos.z *= 77 / rr; }
          Q.pos.y = y0 + Math.sin(Math.PI * e) * Q.hh;
          if (Q.hu >= 1) { Q.pos.y = groundAt(Q.pos.x, Q.pos.z, Q.pos.y + 0.3, 0.12); if (cam < 14) say3(Q.pos.x, Q.pos.z, v => burstN(420, 0.7, 'lowpass', 0.012 * v, 0.04)); }
        } else if (Q.st === 'flee') {
          if (N.a && N.a.ctrl && N.d < 1.1) {                                   // el lobo casi lo alcanza: se mete en su madriguera
            Q.gone = 14 + R() * 10; Q.g.visible = false; burst(Q.pos.x, 0.15, Q.pos.z, 0xd8c8a8, 10, 0.5); try { flash('¡Casi! Se metió en su madriguera', '#ffd27a'); } catch (e) {} if (self.HM_SKX) self.HM_SKX('wagi', 1.5); continue; }
          const ax = Q.pos.x - (N.a ? N.a.p.x : 0), az = Q.pos.z - (N.a ? N.a.p.z : 0), l = Math.hypot(ax, az) || 1, zig = Math.sin(now * 3 + Q.i) * 0.7; let dx = ax / l - az / l * zig, dz = az / l + ax / l * zig;
          if (W.inWater(Q.pos.x + dx * 1.2, Q.pos.z + dz * 1.2) || !freeXZ(Q.pos.x + dx * 0.9, Q.pos.z + dz * 0.9, 0.05)) { const t = dx; dx = -dz; dz = t; }
          hopTo(Q, dx, dz, 0.95 + R() * 0.3, 0.2, 0.16);
        } else {
          if (Q.t > Q.idle) { Q.t = 0; Q.idle = 1.2 + R() * 4.5; const k = R();
            if (k < 0.55) { let tx = Q.home.x + (R() - 0.5) * 9 - Q.pos.x, tz = Q.home.z + (R() - 0.5) * 9 - Q.pos.z; if (W.inWater(Q.pos.x + tx * 0.2, Q.pos.z + tz * 0.2)) { tx = -tx; tz = -tz; } hopTo(Q, tx, tz, 0.4 + R() * 0.35, 0.3, 0.1); Q.idle = 0.35 + R() * 0.5 + (R() < 0.4 ? 2 : 0); }
            else if (k < 0.75) Q.up = 2 + R() * 2;                                // se para en dos patas a mirar
          }
          Q.up = Math.max(0, Q.up - dt);
        }
        Q.g.position.copy(Q.pos); Q.g.rotation.y += Math.atan2(Math.sin(Q.face - Q.g.rotation.y), Math.cos(Q.face - Q.g.rotation.y)) * Math.min(1, dt * 14);
        const air = Q.hu < 1 ? Math.sin(Math.PI * Q.hu) : 0, upK = Q.up > 0 ? Math.min(1, Q.up * 3, 1) : 0;
        Q.body.rotation.x = lerp(Q.body.rotation.x, upK ? -0.75 : air ? (Q.hu < 0.5 ? -0.35 : 0.3) : Math.sin(now * 7 + Q.i) * 0.03, Math.min(1, dt * 12)); Q.body.position.y = 0.11 + upK * 0.05;
        Q.head.rotation.x = upK ? 0.5 : Q.st === 'idle' && Q.hu >= 1 ? 0.35 + Math.sin(now * 9 + Q.i) * 0.12 : 0;   // come
        Q.ears.forEach((e, k) => { e.rotation.x = (Q.st === 'flee' ? -1.0 : -0.15 + (Math.sin(now * 0.9 + Q.i * 3 + k * 2) > 0.94 ? 0.5 : 0)) + air * -0.4; });
      }
    }

    /* ===== ardillas: del suelo al tronco ===== */
    const SQ = [];
    { const trees = boxes.filter(b => b.tree && b.max.y > 3.4 && Math.hypot((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2) < 70 && Math.hypot((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2) > 12), nS = cnt('ardillas', 5);
      for (let i = 0; i < nS && trees.length; i++) { const T = trees[Math.floor(R() * trees.length)], g = new THREE.Group(), m = mat(i % 2 ? 0x9a5a34 : 0x6e625c); scene.add(g);
        const b = grp(g, 0, 0.06, 0); ell(0.04, 0.045, 0.075, m, 0, 0, 0, b); ell(0.032, 0.032, 0.038, m, 0, 0.03, 0.075, b); const tl = grp(b, 0, 0.02, -0.07); ell(0.035, 0.085, 0.04, m, 0, 0.07, -0.02, tl);
        SQ.push({ g, b, tl, cx: (T.min.x + T.max.x) / 2, cz: (T.min.z + T.max.z) / 2, r: (T.max.x - T.min.x) / 2 + 0.05, top: Math.min(T.max.y * 0.7, 4.2), a: R() * TAU, h: 0, out: 0.5 + R() * 1.5, st: 'ground', t: R() * 5, i }); } }
    function squirrels(dt, now, L) {
      for (const Q of SQ) {
        const N = nearest(Q.cx, 0, Q.cz, L), cam = Math.hypot(camera.position.x - Q.cx, camera.position.z - Q.cz); Q.g.visible = cam < 45; Q.t += dt;
        if (Q.st === 'ground') { if (N.d < 5.5) { Q.st = 'up'; Q.out = 0; } else if (Q.t > 3) { Q.t = 0; Q.a += (R() - 0.5) * 2; Q.out = 0.4 + R() * 1.6; } }
        else if (Q.st === 'up') { Q.h = Math.min(Q.top, Q.h + dt * 3.2); Q.a += dt * 2.6; if (Q.h >= Q.top) { Q.st = 'peek'; Q.t = 0; } }
        else if (Q.st === 'peek') { if (N.d > 9 && Q.t > 4) Q.st = 'down'; }
        else { Q.h = Math.max(0, Q.h - dt * 2.4); Q.a -= dt * 2; if (Q.h <= 0) { Q.st = 'ground'; Q.t = 0; Q.out = 0.6 + R(); } }
        const onT = Q.h > 0.02 || Q.st === 'up', rr = onT ? Q.r : Q.r + (Q.cur = lerp(Q.cur || 0.8, Q.out, Math.min(1, dt * 2)));
        Q.g.position.set(Q.cx + Math.cos(Q.a) * rr, Q.h, Q.cz + Math.sin(Q.a) * rr); Q.g.rotation.y = onT ? Math.atan2(-Math.cos(Q.a), -Math.sin(Q.a)) : -Q.a + Math.sin(now * 0.7 + Q.i) * 0.8;
        Q.b.rotation.x = onT ? (Q.st === 'down' ? Math.PI / 2 : -Math.PI / 2) * (Q.st === 'peek' ? 0.8 : 1) : (Math.sin(now * 1.1 + Q.i) > 0.5 ? -0.6 : 0); Q.tl.rotation.x = -0.3 + Math.sin(now * 6 + Q.i) * 0.25;
      }
    }

    /* ===== mariposas (en la luz) y polillas (en la sombra): siempre hay algunas cerca de ti ===== */
    const BF = [], BFC = [0xffd34d, 0xff8fb5, 0x8fd6ff, 0xfff6e0, 0xffa24a];
    { const nF = cnt('mariposas', 14), wg = new THREE.PlaneGeometry(0.09, 0.11);
      for (let i = 0; i < nF; i++) { const g = new THREE.Group(), m = flat(BFC[i % BFC.length], { transparent: true, opacity: 0.95 }); scene.add(g);
        const w = [1, -1].map(sd => { const h = grp(g, 0, 0, 0), p = new THREE.Mesh(wg, m); p.position.x = 0.05 * sd; p.rotation.x = -Math.PI / 2; h.add(p); return h; });
        BF.push({ g, w, m, c: new V3(0, 1, 0), ph: R() * 9, r: 0.6 + R() * 1.4, sp: 0.6 + R() * 0.8, t: 99, lit: 1, i }); } }
    function butterflies(dt, now, L) {
      const a = L[0].p;
      for (const Q of BF) {
        Q.t += dt; const d = Math.hypot(Q.c.x - a.x, Q.c.z - a.z);
        if ((d > 30 && Q.t > 2) || Q.t > 40) { const an = R() * TAU, r = 6 + R() * 14, x = a.x + Math.cos(an) * r, z = a.z + Math.sin(an) * r; if (freeXZ(x, z, 0.4)) { Q.c.set(x, groundAt(x, z, 2, 0.2) + 0.5 + R() * 0.9, z); Q.t = 0; Q.lit = W.litAt(x, z) > 0.5 ? 1 : 0; Q.m.color.setHex(Q.lit ? BFC[Q.i % BFC.length] : 0x8f7fc0); Q.m.opacity = Q.lit ? 0.95 : 0.55; } }
        const t = now * Q.sp + Q.ph; Q.g.position.set(Q.c.x + Math.sin(t) * Q.r + Math.sin(t * 2.3) * 0.25, Q.c.y + Math.sin(t * 1.7) * 0.3 + Math.sin(t * 5) * 0.06, Q.c.z + Math.cos(t * 0.8) * Q.r);
        Q.g.rotation.y = Math.atan2(Math.cos(t) * Q.r, -Math.sin(t * 0.8) * 0.8 * Q.r); const fl = Math.abs(Math.sin(now * (Q.lit ? 13 : 19) + Q.ph)) * 1.25; Q.w[0].rotation.z = fl; Q.w[1].rotation.z = -fl;
      }
    }

    /* ===== peces y ranas ===== */
    const FISH = [], FROG = [];
    { const fm = mat(0x3b4a5c), nP = cnt('peces', 7), w = W.WATER[0];
      for (let i = 0; i < nP; i++) { const g = new THREE.Group(); scene.add(g); ell(0.035, 0.03, 0.11, fm, 0, 0, 0, g, 6); const tl = grp(g, 0, 0, -0.1); ell(0.008, 0.035, 0.04, fm, 0, 0, -0.03, tl, 4);
        const pond = i >= nP - 2 || !w; FISH.push({ g, tl, pond, x: pond ? 4 : w.x0 + 2 + R() * (w.x1 - w.x0 - 4), z: pond ? 36 : (w.z0 + w.z1) / 2 + (R() - 0.5) * 2.6, dir: R() < 0.5 ? 1 : -1, sp: 0.5 + R() * 0.6, a: R() * TAU, t: R() * 9, jump: 0, i }); }
      const gm = mat(0x5f9a3f), nF = cnt('ranas', 5);
      if (w) for (let i = 0; i < nF; i++) { const g = new THREE.Group(); scene.add(g); const b = ell(0.06, 0.045, 0.07, gm, 0, 0.04, 0, g, 8); ell(0.02, 0.02, 0.02, mat(0xe8e0a0), 0.03, 0.085, 0.04, g, 5); ell(0.02, 0.02, 0.02, mat(0xe8e0a0), -0.03, 0.085, 0.04, g, 5);
        let x = 0, z = 0; for (let k = 0; k < 30; k++) { x = w.x0 + 3 + R() * (w.x1 - w.x0 - 6); z = (i % 2 ? w.z0 - 0.5 : w.z1 + 0.5); if (Math.abs(x - W.PATHX(z)) > 2.5 && freeXZ(x, z, 0.3)) break; }
        FROG.push({ g, b, hx: x, hz: z, x, z, st: 'sit', t: R() * 8, u: 0, i }); g.position.set(x, 0, z); g.rotation.y = i % 2 ? 0 : Math.PI; } }
    function water(dt, now, L) {
      const w = W.WATER[0];
      for (const F of FISH) {
        F.t += dt; const N = nearest(F.x, 0, F.z, L), fast = N.d < 2.2 ? 3.2 : 1;
        if (F.pond) { F.a += dt * F.sp * 0.8 * fast; F.x = 4 + Math.cos(F.a) * 1.7; F.z = 36 + Math.sin(F.a) * 1.7; F.g.rotation.y = -F.a; F.g.position.set(F.x, 0.38, F.z); }
        else { F.x += F.dir * F.sp * fast * dt; if (F.x > w.x1 - 1.5) F.dir = -1; else if (F.x < w.x0 + 1.5) F.dir = 1; if (fast > 1 && N.a) F.dir = F.x > N.a.p.x ? 1 : -1;
          if (F.jump > 0) { F.jump -= dt; const u = 1 - F.jump / 0.7; F.g.position.set(F.x, 0.02 + Math.sin(Math.PI * u) * 0.42, F.z + Math.sin(F.t) * 0.3); F.g.rotation.set(-Math.cos(Math.PI * u) * 1.1 * F.dir, F.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0); if (F.jump <= 0) { burst(F.x, 0.1, F.z, 0xcfe4ff, 5, 0.35); say3(F.x, F.z, v => PUPSND.splash(0.5 * v)); } }
          else { F.g.position.set(F.x, 0.02, F.z + Math.sin(F.t * 0.9 + F.i) * 0.5); F.g.rotation.set(0, F.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0); if (R() < dt * 0.035) { F.jump = 0.7; burst(F.x, 0.1, F.z, 0xcfe4ff, 4, 0.3); } } }
        F.tl.rotation.y = Math.sin(now * 9 * F.sp * fast + F.i) * 0.6; F.g.visible = camera.position.distanceTo(F.g.position) < 40;
      }
      for (const Q of FROG) {
        Q.t += dt; const N = nearest(Q.x, 0, Q.z, L);
        if (Q.st === 'sit') { Q.b.scale.y = 1 + Math.max(0, Math.sin(now * 5 + Q.i)) * (Q.croak > 0 ? 0.35 : 0.05); Q.croak = Math.max(0, (Q.croak || 0) - dt);
          if (N.d < 2.6) { Q.st = 'jump'; Q.u = 0; say3(Q.x, Q.z, v => tone(520, 300, 0.02 * v, 0.07, 'triangle')); }
          else if (Q.t > 7 + Q.i) { Q.t = 0; Q.croak = 1.2; say3(Q.x, Q.z, v => { tone(210, 170, 0.022 * v, 0.11, 'square'); tone(215, 165, 0.02 * v, 0.12, 'square', 0.22); }); } }
        else if (Q.st === 'jump') { Q.u = Math.min(1, Q.u + dt / 0.5); Q.x = Q.hx; Q.z = lerp(Q.hz, (w.z0 + w.z1) / 2 + (Q.hz < (w.z0 + w.z1) / 2 ? -0.7 : 0.7), Q.u); Q.g.position.set(Q.x, Math.sin(Math.PI * Q.u) * 0.45, Q.z);
          if (Q.u >= 1) { Q.st = 'hid'; Q.t = 0; Q.g.visible = false; burst(Q.x, 0.1, Q.z, 0xcfe4ff, 6, 0.4); say3(Q.x, Q.z, v => PUPSND.splash(0.5 * v)); } }
        else if (Q.t > 7 && N.d > 6) { Q.st = 'sit'; Q.t = 0; Q.x = Q.hx; Q.z = Q.hz; Q.g.visible = true; Q.g.position.set(Q.x, 0, Q.z); }
      }
    }

    /* ===== búhos: te siguen con la mirada ===== */
    const OWL = [];
    { const hi = PERCH.filter(p => p.hi && p.y > 3.2 && p.y < 9 && !p.used), nO = cnt('buhos', 2), want = [[-52, -46], [3, -66], [30, -20]];
      for (let i = 0; i < nO && hi.length; i++) { const T = want[i % want.length]; let P = hi[0], bd = 1e9; for (const p of hi) { const d = Math.hypot(p.x - T[0], p.z - T[1]); if (d < bd && !p.used) { bd = d; P = p; } } P.used = true;
        const g = new THREE.Group(), m = mat(0x8a7560); scene.add(g); g.position.set(P.x, P.y, P.z); ell(0.1, 0.14, 0.09, m, 0, 0.14, 0, g, 10); const head = grp(g, 0, 0.3, 0); ell(0.095, 0.085, 0.085, m, 0, 0, 0, head, 10);
        const em = new THREE.MeshBasicMaterial({ color: 0xffd27a }), eyes = [1, -1].map(sd => ell(0.026, 0.026, 0.012, em, 0.038 * sd, 0.01, 0.078, head, 8)); for (const sd of [1, -1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 4), m); t.position.set(0.06 * sd, 0.09, 0); head.add(t); }
        OWL.push({ g, head, eyes, t: R() * 10, bl: 0, i }); } }
    function owls(dt, now, L) {
      for (const O of OWL) { const p = O.g.position, a = L[0].p, d = Math.hypot(a.x - p.x, a.z - p.z); O.g.visible = camera.position.distanceTo(p) < 60; O.t += dt;
        const want = d < 24 ? Math.atan2(a.x - p.x, a.z - p.z) : Math.sin(now * 0.2 + O.i) * 1.2; O.head.rotation.y += Math.atan2(Math.sin(want - O.head.rotation.y), Math.cos(want - O.head.rotation.y)) * Math.min(1, dt * 3);
        O.bl = Math.max(0, O.bl - dt); if (R() < dt * 0.25) O.bl = 0.16; for (const e of O.eyes) e.scale.y = O.bl > 0 ? 0.1 : 1;
        if (O.t > 16 + O.i * 5) { O.t = 0; say3(p.x, p.z, v => { tone(430, 400, 0.03 * v, 0.28, 'sine'); tone(390, 350, 0.03 * v, 0.4, 'sine', 0.42); }); } }
    }

    /* ===== una bandada que cruza el cielo cada tanto ===== */
    const FLOCK = { t: 18 + R() * 20, on: false, list: [], u: 0, from: new V3(), to: new V3() };
    { const tex = W.canvasTex(64, 32, (g, w, h) => { g.strokeStyle = '#1a1626'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 8); g.quadraticCurveTo(20, 2, 32, 20); g.quadraticCurveTo(44, 2, 60, 8); g.stroke(); });
      if (mult('bandadas') > 0) for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.85 })); s.visible = false; s.scale.set(2.2, 1.1, 1); scene.add(s); FLOCK.list.push(s); } }
    function flock(dt, now) {
      if (!FLOCK.list.length) return;
      if (!FLOCK.on) { if ((FLOCK.t -= dt) <= 0) { const a = R() * TAU, c = isPro() ? pup.pos : pl.pos; FLOCK.on = true; FLOCK.u = 0; FLOCK.from.set(c.x + Math.cos(a) * 130, 38 + R() * 16, c.z + Math.sin(a) * 130); FLOCK.to.set(c.x - Math.cos(a + 0.5) * 130, 40 + R() * 16, c.z - Math.sin(a + 0.5) * 130); FLOCK.list.forEach(s => { s.visible = true; }); } return; }
      FLOCK.u += dt / 22; const dx = FLOCK.to.x - FLOCK.from.x, dz = FLOCK.to.z - FLOCK.from.z, l = Math.hypot(dx, dz) || 1, px = -dz / l, pz = dx / l;
      FLOCK.list.forEach((s, i) => { const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, back = row * 3.2; s.position.set(lerp(FLOCK.from.x, FLOCK.to.x, FLOCK.u) - dx / l * back + px * sd * row * 2.6, lerp(FLOCK.from.y, FLOCK.to.y, FLOCK.u) + Math.sin(now * 1.3 + i) * 0.6, lerp(FLOCK.from.z, FLOCK.to.z, FLOCK.u) - dz / l * back + pz * sd * row * 2.6); s.scale.y = 1.1 * (0.35 + 0.65 * Math.abs(Math.sin(now * 6 + i * 0.7))); });
      if (FLOCK.u >= 1) { FLOCK.on = false; FLOCK.t = (35 + R() * 45) / Math.max(0.3, mult('bandadas')); FLOCK.list.forEach(s => { s.visible = false; }); }
    }

    let acc = 0;
    function tick(dt, now) {
      if (dt <= 0) return; const L = actors(); if (!L.length) return;
      birds(dt, now, L); rabbits(dt, now, L); butterflies(dt, now, L); flock(dt, now);
      acc += dt; squirrels(dt, now, L); water(dt, now, L); owls(dt, now, L);
    }
        { const VD = (() => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' && p.mundo && p.mundo.vida && typeof p.mundo.vida === 'object') ? p.mundo.vida : {}; } catch (e) { return {}; } })();                                                // StudioHuman: tamaño y color de cada animal
      const lookF = (list, key) => { const v = VD[key + '_s'], sz = typeof v === 'number' && isFinite(v) ? Math.min(2.5, Math.max(0.4, v)) : 1, c = VD[key + '_c']; for (const Q of list || []) { const g = Q && (Q.g || (Q.isObject3D ? Q : null)); if (!g || !g.scale) continue;
        if (sz !== 1) g.scale.multiplyScalar(sz); if (typeof c === 'number') { let main = null; g.traverse(o => { if (!main && o.isMesh && o.material && o.material.color) main = o.material; }); if (main) { const nm = mat(c); g.traverse(o => { if (o.isMesh && o.material === main) o.material = nm; }); } } } };
      try { lookF(BIRDS, 'pajaros'); lookF(RAB, 'conejos'); lookF(SQ, 'ardillas'); lookF(BF, 'mariposas'); lookF(FISH, 'peces'); lookF(FROG, 'ranas'); lookF(OWL, 'buhos'); } catch (e) {} }
    return { tick, BIRDS, RAB, SQ, BF, FISH, FROG, OWL, PERCH, FLOCK };
  })(); } catch (e) { console.error('fauna', e); }