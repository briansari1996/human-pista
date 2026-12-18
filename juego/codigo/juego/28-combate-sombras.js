  /* ----- StudioHuman 5 · combate con las sombras: más ágil, más real, con combos y remates -----
     · Cada sombra tiene «sombra» (vida) según lo que es; cada golpe la hace retroceder y corta su ataque.
     · Las sombras ya no dañan por rozarte: se preparan (se echan atrás, les brillan los ojos, un aro en el suelo) y se lanzan.
       Si te apartas o esquivas a tiempo, quedan abiertas: el golpe siguiente vale doble.
     · Cuando se les acaba la sombra no desaparecen: quedan QUEBRADAS, de rodillas. Ahí va el remate (otro golpe, tu Luz o la
       mordida del lobo) y se purifican. Si tardas, se rehacen.
     · Los golpes seguidos arman combo; el último golpe de la cadena pega más fuerte. */
  const CB = (() => {
    const HP = { person: 6, wolf: 8, deer: 5 };
    const AT = { person: { range: 1.9, wind: 0.55, sp: 5.6, dur: 0.28, rec: 0.95, dmg: 14, hit: 0.95 }, wolf: { range: 3.0, wind: 0.42, sp: 9, dur: 0.3, rec: 0.85, dmg: 16, hit: 1.0 }, deer: { range: 5.2, wind: 0.7, sp: 11, dur: 0.48, rec: 1.35, dmg: 22, hit: 1.15 } };
    const JK = (k, d) => { const J = self.HM_JUEGO; return J && typeof J[k] === 'number' && isFinite(J[k]) ? J[k] : d; };
    const maxHp = Sb => { const AK = (self.HM_ANIM && self.HM_ANIM[Sb.type]) || null; return HP[Sb.type] * (AK && AK.hp ? AK.hp / 2 : 1) * clamp(JK('sombraVida', 1), 0.3, 4) * (Sb.hpK || 1) * (self.HM_DIF ? HM_DIF.hp : 1); };
    const SK = (k, a) => { try { if (self.HM_SKX) self.HM_SKX(k, a); } catch (e) {} };
    const C = { combo: 0, comboT: 0, best: 0, said: {}, wolfCd: 0, freed: 0 };
    const tall = Sb => Sb.type === 'person' ? 2.05 : Sb.type === 'deer' ? 1.9 : 1.25;
    const canFight = () => !!(self.HM_SKL && self.HM_SKL('staff') > 0) || LEARN.combat;
    const hitSnd = (k, heavy) => { tone(heavy ? 120 : 170, 55, 0.16 * k, 0.16); burstN(heavy ? 900 : 1500, 0.8, 'bandpass', 0.09 * k, 0.09); if (heavy) burstN(300, 0.7, 'lowpass', 0.1 * k, 0.16, 0.01); };

    /* barra de sombra sobre la cabeza (solo cuando ya recibió un golpe) */
    const right = new V3();
    function bar(Sb) {
      if (!Sb.bar) { const mk = c => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.renderOrder = 20; s.visible = false; scene.add(s); return s; }; Sb.bar = { bg: mk(0x1a1426), fg: mk(0xc9a6ff), t: 0 }; Sb.bar.bg.material.opacity = 0.75; try { Sb.bar.fg.center.set(0, 0.5); } catch (e) {} }
      return Sb.bar;
    }
    function drawBar(Sb, dt, now) {
      const B = Sb.bar; if (!B) return; B.t = Math.max(0, B.t - dt);
      const on = Sb.st !== 'calm' && (B.t > 0 || Sb.cs === 'broken'); B.bg.visible = B.fg.visible = on; if (!on) return;
      const w = 0.9, y = Sb.pos.y + tall(Sb) * (Sb.g.scale.y || 1) + 0.25, k = Sb.cs === 'broken' ? 1 : clamp(Sb.hp / maxHp(Sb), 0, 1);
      try { const e = camera.matrixWorld.elements; right.set(e[0], e[1], e[2]); } catch (e) { right.set(1, 0, 0); }
      B.bg.position.set(Sb.pos.x, y, Sb.pos.z); B.bg.scale.set(w + 0.06, 0.13, 1);
      B.fg.position.set(Sb.pos.x - right.x * w / 2, y - right.y * w / 2, Sb.pos.z - right.z * w / 2); B.fg.scale.set(Math.max(0.001, w * k), 0.075, 1);
      B.fg.material.color.setHex(Sb.cs === 'broken' ? (Math.sin(now * 12) > 0 ? 0xfff3c4 : 0xffc24a) : Sb.open > 0 ? 0xffe2a0 : 0xc9a6ff); B.bg.material.opacity = B.fg.material.opacity = Sb.cs === 'broken' ? 0.95 : Math.min(1, B.t * 1.5) * 0.9;
    }

    function damage(Sb, dmg, nx, nz, kb, src) {                           // un golpe (bastón, mano, mordida): devuelve 'hit' | 'break' | 'fin'
      if (!Sb || Sb.st === 'calm') return null;
      if (Sb.cs === 'broken') { finish(Sb, src); return 'fin'; }
      if (Sb.hp === undefined) Sb.hp = Sb.hpMax = maxHp(Sb);
      const open = Sb.open > 0; if (open) { dmg *= 2; Sb.open = 0; }
      Sb.hp -= dmg; Sb.hitT = 0.2; Sb.cs = null; bar(Sb).t = 4;
      Sb.stun = Math.max(Sb.stun, 0.34 + Math.min(0.9, dmg * 0.2)); Sb.kv.set(nx || 0, 0, nz || 0); if (Sb.kv.lengthSq() < 1e-6) Sb.kv.set(0, 0, 1); Sb.kv.setLength(Math.min(9, (kb || 4) * 1.15));
      burst(Sb.pos.x, Sb.pos.y + tall(Sb) * 0.55, Sb.pos.z, open ? 0xffe2a0 : 0xc9b4ff, 6 + Math.round(dmg * 2), 0.9); hitSnd(clamp(0.45 + dmg * 0.2, 0.5, 1.2), dmg > 2.4 || open);
      if (Sb.hp <= 0) {
        Sb.hp = 0; Sb.cs = 'broken'; Sb.brk = 5.5; Sb.stun = 5.5; Sb.kv.multiplyScalar(0.45);
        rng(Sb.pos.x, Sb.pos.y + 0.1, Sb.pos.z, 0.2, 1.8, 0.6, 0xffd27a, 0.9); bell(988, 0.04); bell(1318, 0.03, 0.09);
        if (!C.said.brk) { C.said.brk = 1; say('La sombra se quiebra y queda de rodillas. Remátala: un golpe más, tu Luz o la mordida del lobo.', 5); }
        return 'break';
      }
      return 'hit';
    }
    function finish(Sb, src) {                                             // el remate: la purifica
      if (!Sb || Sb.st === 'calm') return;
      Sb.cs = null; Sb.stun = 0; Sb.kv.set(0, 0, 0); C.freed++;
      S.flash = Math.max(S.flash, 0.55); S.shake = Math.max(S.shake, 0.22); try { HIT.stop = Math.max(HIT.stop, 0.09); slowmo(0.28, 0.35); } catch (e) {}
      burst(Sb.pos.x, Sb.pos.y + 1, Sb.pos.z, 0xfff3c4, 34, 1.9); rng(Sb.pos.x, Sb.pos.y + 0.1, Sb.pos.z, 0.3, 4.2, 0.9, 0xffd27a, 0.9); chord(659, 0.07); bell(1318, 0.05, 0.1); thump(0.5);
      freeSombra(Sb); S.luz = Math.min(100, S.luz + 9); try { addXP(22); } catch (e) {}
      try { flash(src === 'wolf' ? 'Remate del lobo' : src === 'luz' ? 'Remate de luz' : 'Remate · sombra liberada', '#ffd27a'); } catch (e) {}
      SK(src === 'wolf' ? 'bite' : src === 'luz' ? 'luz' : 'staff', 3);
    }
    function kidSwing(K) {                                                 // el golpe del niño conecta: a todas las sombras dentro del arco
      const def = K.def || {}, staff = K.set === 'staff', M = self.HM_SKM || {}, reach = (def.reach || 1.6) + (staff ? 0.25 : 0), arc = Math.cos(def.arc === undefined ? 0.7 : Math.min(3.1, def.arc + 0.25)), fx = Math.sin(pl.face), fz = Math.cos(pl.face);
      let n = 0, brk = 0, fin = 0;
      for (const Sb of SOMBRAS) {
        if (Sb.st === 'calm') continue;
        const dx = Sb.pos.x - pl.pos.x, dz = Sb.pos.z - pl.pos.z, d = Math.hypot(dx, dz), body = Sb.type === 'person' ? 0.4 : 0.65; if (d > reach + body || Math.abs(Sb.pos.y - pl.pos.y) > 1.9) continue;
        const main = K.tgt && K.tgt.S === Sb, dot = d < 1e-3 ? 1 : (dx * fx + dz * fz) / d; if (!(dot > arc || d < 0.9 || main)) continue;
        const dmg = (def.dmg || 10) / 10 * (staff ? (M.staffDmg || 1) : (M.handDmg || 1) * 1.1) * (K.chainEnd ? 1.5 : 1) * (C.combo >= 6 ? 1.2 : 1);
        const r = damage(Sb, dmg, dx / (d || 1), dz / (d || 1), (def.kb || 4) * (K.chainEnd ? 1.4 : 1), 'kid'); if (!r) continue; n++; if (r === 'break') brk++; if (r === 'fin') fin++;
      }
      if (n) {
        C.combo += n; C.comboT = 2.4; C.best = Math.max(C.best, C.combo); try { flowAdd(n); } catch (e) {}
        try { HIT.stop = Math.max(HIT.stop, K.chainEnd || brk ? 0.075 : 0.04); HIT.shake = Math.max(HIT.shake, K.chainEnd ? 0.3 : 0.16); } catch (e) {}
        if (!fin) SK('staff', n * (K.chainEnd ? 1.5 : 1));
        if (K.wave) wave(K);
      } else if (K.set === 'staff') burstN(900, 0.6, 'bandpass', 0.03, 0.12, 0, 400);   // al aire: silba
      return n;
    }
    function wave(K) {                                                    // bastón de luz: al cerrar la cadena suelta una onda
      rng(pl.pos.x, pl.pos.y + 0.1, pl.pos.z, 0.4, 3.6, 0.5, 0xffe2a0, 0.9); whoosh(0.25, 800);
      for (const Sb of SOMBRAS) { if (Sb.st === 'calm' || Sb.cs === 'broken') continue; const dx = Sb.pos.x - pl.pos.x, dz = Sb.pos.z - pl.pos.z, d = Math.hypot(dx, dz); if (d < 3.6 && d > 0.01 && !(K.tgt && K.tgt.S === Sb)) damage(Sb, 0.8 * ((self.HM_SKM || {}).staffDmg || 1), dx / d, dz / d, 5, 'kid'); }
    }
    function pulseHit(R) {                                                // la Luz: remata a las quebradas y aturde al resto
      let n = 0; for (const Sb of SOMBRAS) { if (Sb.st === 'calm') continue; const d = Sb.pos.distanceTo(pl.pos); if (d > R) continue; n++; if (Sb.cs === 'broken') finish(Sb, 'luz'); else { Sb.cs = null; Sb.open = 2.6; bar(Sb).t = 3; } }
      if (n) SK('luz', 1); return n;
    }
    function step(Sb, dt, now, kd, active, AK, kidLit) {                    // estados de combate de una sombra; true = este cuadro se mueve por aquí
      if (Sb.st === 'calm') { if (Sb.bar) drawBar(Sb, dt, now); Sb.cs = null; return false; }
      Sb.hitT = Math.max(0, (Sb.hitT || 0) - dt); Sb.atkCd = (Sb.atkCd || 0) - dt; Sb.open = Math.max(0, (Sb.open || 0) - dt);
      if (Sb.bar) drawBar(Sb, dt, now);
      const A = AT[Sb.type] || AT.person;
      if (Sb.cs === 'broken') {
        Sb.brk -= dt; Sb.stun = Math.max(Sb.stun, 0.25);
        if ((Sb.brkFx = (Sb.brkFx || 0) - dt) <= 0) { Sb.brkFx = 0.7; rng(Sb.pos.x, Sb.pos.y + 0.08, Sb.pos.z, 0.25, 1.3, 0.6, 0xffd27a, 0.55); }
        if (Sb.brk <= 0) { Sb.cs = null; Sb.hp = maxHp(Sb) * 0.35; Sb.stun = 0.5; Sb.atkCd = 1; burst(Sb.pos.x, Sb.pos.y + 1, Sb.pos.z, 0x6b4aa0, 14, 1); if (!C.said.re) { C.said.re = 1; say('Si tardas, la sombra se rehace.', 3); } }
        return true;
      }
      if (!active || Sb.stun > 0 || (AK && (AK.flee || AK.tame))) { if (Sb.cs) Sb.cs = null; return false; }
      const dx = pl.pos.x - Sb.pos.x, dz = pl.pos.z - Sb.pos.z, dy = Math.abs(pl.pos.y - Sb.pos.y);
      if (Sb.cs === 'wind') {                                              // se prepara: mira al niño, se echa atrás
        Sb.ct -= dt; let a = Math.atan2(dx, dz) - Sb.face; a = Math.atan2(Math.sin(a), Math.cos(a)); Sb.face += a * Math.min(1, dt * 9);
        if (kd > A.range * 1.9 || kidLit > 0.5) { Sb.cs = null; Sb.atkCd = 0.6; return false; }
        if (Sb.ct <= 0) { const l = Math.hypot(dx, dz) || 1; Sb.cs = 'lunge'; Sb.ct = A.dur; Sb.lx = dx / l * A.sp; Sb.lz = dz / l * A.sp; Sb.hitDone = false; Sb.face = Math.atan2(dx, dz); burstN(700, 0.8, 'bandpass', 0.05, 0.16, 0, 1600); }
        return true;
      }
      if (Sb.cs === 'lunge') {                                             // se lanza en línea recta: se puede esquivar
        Sb.ct -= dt; Sb.pos.x += Sb.lx * dt; Sb.pos.z += Sb.lz * dt;
        if (!Sb.hitDone && kd < A.hit && dy < 1.4) {
          Sb.hitDone = true; const dodging = pl.state === 'dodge' || pl.state === 'roll' || (AN.ghostT || 0) > 0;
          if (dodging || S.inv > 0) { if (dodging) { Sb.open = 2.2; bar(Sb).t = 3; Sb.cs = 'rec'; Sb.ct = A.rec + 0.5; try { flash('¡Esquiva! · queda abierta', '#ffe2a0'); slowmo(0.22, 0.4); } catch (e) {} bell(1175, 0.04); SK('acro', 2); S.luz = Math.min(100, S.luz + 3); return true; } }
          else { hurt(Sb, A.dmg * clamp(JK('sombraFuerza', 1), 0.2, 3) * (Sb.dmgK || 1) * (self.HM_DIF ? HM_DIF.dmg : 1) * (self.HM_NOCHEK || 1)); C.combo = 0; try { flowBreak(false); } catch (e) {} Sb.cs = 'rec'; Sb.ct = A.rec; return true; }
        }
        if (Sb.ct <= 0) { Sb.cs = 'rec'; Sb.ct = A.rec; if (!Sb.hitDone) Sb.open = Math.max(Sb.open, 0.9); }     // falló: un instante abierta
        return true;
      }
      if (Sb.cs === 'rec') { Sb.ct -= dt; if (Sb.ct <= 0) { Sb.cs = null; Sb.atkCd = 0.5 + rnd() * 0.9; } return true; }
      if (Sb.st === 'chase' && kd < A.range && Sb.atkCd <= 0 && dy < 1.5 && kidLit < 0.5 && !S.reading && S.faint <= 0) {
        let busy = 0; for (const o of SOMBRAS) if (o !== Sb && (o.cs === 'wind' || o.cs === 'lunge')) busy++;
        if (busy < 2) { Sb.cs = 'wind'; Sb.ct = A.wind * clamp(JK('sombraAviso', 1), 0.4, 2.5); rng(Sb.pos.x, Sb.pos.y + 0.06, Sb.pos.z, A.hit * 0.3, A.hit * 1.1, Sb.ct, 0xb06cff, 0.7); tone(300, 620, 0.035, Sb.ct * 0.9, 'sawtooth'); return true; }
        Sb.atkCd = 0.25;
      }
      return false;
    }
    function pose(Sb, dt) {                                               // encima de la pose normal: se echa atrás al prepararse, se inclina al lanzarse, de rodillas si está quebrada
      const want = Sb.st === 'calm' ? 0 : Sb.cs === 'wind' ? -0.3 : Sb.cs === 'lunge' ? 0.42 : Sb.cs === 'broken' ? 0.5 : Sb.hitT > 0 ? -0.22 : 0;
      Sb.cbx = lerp(Sb.cbx || 0, want, Math.min(1, dt * 14)); Sb.g.rotation.x = Sb.cbx;
      if (Sb.cs === 'broken') Sb.g.position.y = Sb.pos.y - 0.22 * (Sb.type === 'person' ? 1 : 0.5);
      try { if (Sb.st !== 'calm' && Sb.eyeM) { if (Sb.eye0 === undefined) Sb.eye0 = Sb.eyeM.color.getHex(); Sb.eyeM.color.setHex(Sb.cs === 'wind' ? 0xffffff : Sb.cs === 'broken' ? 0xffd27a : Sb.eye0); } } catch (e) {}
    }
    function frame(dt, now, active) {
      C.comboT -= dt; if (C.comboT <= 0 && C.combo) C.combo = 0;
      for (let i = 0; i < SOMBRAS.length; i++) {                           // no se enciman entre ellas
        const a = SOMBRAS[i]; if (a.st === 'calm') continue;
        for (let j = i + 1; j < SOMBRAS.length; j++) { const b = SOMBRAS[j]; if (b.st === 'calm') continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d < 0.95 && d > 1e-3) { const p = (0.95 - d) * 0.5; a.pos.x -= dx / d * p; a.pos.z -= dz / d * p; b.pos.x += dx / d * p; b.pos.z += dz / d * p; } }
      }
      const D = wolf(); C.wolfCd -= dt;                                    // el lobo, por su cuenta, remata a una sombra quebrada cercana
      if (active && D && D.tamed && D.inWorld && !D.hmCtrl && C.wolfCd <= 0 && (self.HM_WOLFUNL || 0) >= 1) {
        const Sb = SOMBRAS.find(s => s.cs === 'broken' && s.brk < 4.2 && s.pos.distanceTo(D.pos) < 7);
        if (Sb) { C.wolfCd = 5; try { petVoice(D, 'bark', 1); emote(D, '!', 1); D.pos.set(lerp(D.pos.x, Sb.pos.x, 0.7), D.pos.y, lerp(D.pos.z, Sb.pos.z, 0.7)); } catch (e) {} finish(Sb, 'wolf'); }
      }
    }
    const targets = () => { if (S.phase !== 'kid' && S.phase !== 'final' && S.phase !== 'end') return []; const L = []; for (const Sb of SOMBRAS) if (Sb.st !== 'calm' && Sb.pos.distanceTo(pl.pos) < 14) L.push(Sb); return L; };
    const hot = () => (S.phase === 'kid' || S.phase === 'final') && canFight() && SOMBRAS.some(Sb => Sb.st !== 'calm' && (Sb.st === 'chase' || Sb.cs) && Sb.pos.distanceTo(pl.pos) < 9);
    self.HM_SOMB = targets; self.HM_SOMBF = hot;
    return { damage, finish, kidSwing, pulseHit, step, pose, frame, C, maxHp, targets, hot };
  })();