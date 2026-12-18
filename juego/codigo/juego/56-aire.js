try {   // 17 dic 2026 · Etapa 2 del plan nuevo: el AIRE, primer elemento del niño, con tres niveles que se ven
/* El aire es el primer elemento (lo da el primer faro, etapa 4; mientras tanto viene encendido en la pista para probarlo).
   Tres niveles visibles, cada uno con su color, su sonido y su forma de moverse:
   · Nv 1 SOPLIDO (celeste pálido): un soplo que empuja cosas livianas y, en el aire, un impulso corto hacia arriba (1 por salto).
   · Nv 2 RÁFAGA (celeste): un golpe de viento que empuja fuerte y, en el aire, un dash hacia adelante (2 por salto).
   · Nv 3 TORNADO (azul con blanco): un remolino que te levanta (y al lobo y las cosas cerca), en el aire otra vez (3 por salto).
   PLANEO: mantén el salto mientras caes → planeas. Cuánto dura y qué tan lento caes sube con el nivel.
   CORRIENTES: columnas de aire en el Escenario 1; planeando dentro, subes.
   El nivel sube usando el aire (soplos y planeo). En 🎯 se puede elegir el nivel para probar o apagarlo.
   Botón 🌬 (abajo a la derecha, a la izquierda de Deslizar), tecla K. Si manejas al lobo, 🌬 es su salto de viento.
   self.HM_AIRE = { SV, CFG, use, grant, setLv, glide } */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const say = (t, c) => { try { flash(t, c || '#bfefff'); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const EMBED = /[?&]embed=1/.test(location.search);
  const FX = () => self.HM_FX2 || null;
  const dog = () => { try { return PETS.find(p => p.dog) || null; } catch (e) { return null; } };
  const HX = () => self.HMX && HMX.HMC;
  const wolfOn = () => { const H = HX(); return !!(H && H.on); };
  const fwdOf = a => V(Math.sin(a), 0, Math.cos(a));
  const CFG = { on: true };
  try { if (localStorage.getItem('hm-aire-on') === '0') CFG.on = false; } catch (e) {}
  if (/[?&]aire=0/.test(location.search)) CFG.on = false;
  // guardado: nivel, experiencia y si ya lo tienes (en la pista viene puesto para probar)
  const SV = Object.assign({ lv: 1, xp: 0, got: true }, (() => { try { return JSON.parse(localStorage.getItem('hm-aire') || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('hm-aire', JSON.stringify(SV)); } catch (e) {} };
  const LV = [null,
    { n: 'Soplido', col: 0xbfefff, css: '#bfefff', air: 1, glideT: 2.2, fall: 3.0, push: 5, cost: 0 },
    { n: 'Ráfaga', col: 0x7fd8ff, css: '#7fd8ff', air: 2, glideT: 4.5, fall: 2.1, push: 11, cost: 0 },
    { n: 'Tornado', col: 0x4fb8ff, css: '#9fd6ff', air: 3, glideT: 9, fall: 1.3, push: 16, cost: 0 }];
  const XPN = [0, 0, 45, 140];   // experiencia para llegar al nivel 2 y al 3
  const S = { airUses: 0, cd: 0, glide: false, gT: 0, gLeft: 0, airT: 0, tor: 0, torP: null, dash: 0, dashDir: null, aura: [], cols: [], pend: [], built: false, xpT: 0, lastWho: '' };
  const active = () => CFG.on && SV.got && !EMBED && inLab();
  const L = () => LV[cl(SV.lv | 0, 1, 3)];
  const jumpHeld = () => { try { return keys.has('Space') || jumpHeldTouch; } catch (e) { return false; } };

  /* =============== aspecto: aura que gira (1, 2 o 3 luces según el nivel) y corrientes =============== */
  function build() {
    if (S.built || !FX()) return; S.built = true; const F = FX();
    for (let i = 0; i < 3; i++) { const g = F.glow(0xbfefff, 0.35, 0); g.renderOrder = 995; scene.add(g); S.aura.push(g); }
    S.trail = []; for (let i = 0; i < 2; i++) { const g = F.glow(0xbfefff, 0.9, 0); g.renderOrder = 995; scene.add(g); S.trail.push(g); }
    // corrientes de aire en el Escenario 1: columnas que suben (planeando dentro, subes)
    const E = self.HM_ESC; if (E) for (const [x, z] of [[14, -8], [-15, 6], [5, 21]]) addCol(E.EX + x, E.EZ + z, E.LY, 18, 2.2, null);
    for (const q of S.pend) addCol.apply(null, q); S.pend.length = 0;
  }
  /* una columna de aire; here() dice en qué zona se ve (sin here: el Escenario 1). Otras etapas la usan: HM_AIRE.addCol */
  function addCol(x, z, y0, h, r, here) {
    if (!S.built) { S.pend.push([x, z, y0, h, r, here]); return; }
    const m = new T.Mesh(new T.CylinderGeometry(r * 0.73, r * 0.95, h, 20, 1, true), new T.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.1, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    m.position.set(x, y0 + h / 2, z); m.visible = false; scene.add(m);
    const base = new T.Mesh(new T.RingGeometry(r * 0.55, r, 32), new T.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.25, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    base.rotation.x = -Math.PI / 2; base.position.set(x, y0 + 0.06, z); base.visible = false; scene.add(base);
    S.cols.push({ m, base, x, z, y0, h, r, here: here || null, t: Math.random() * 3 });
  }
  function auraTick(dt, now) {
    const lv = SV.lv, c = L().col, on = active() && !wolfOn();
    S.aura.forEach((g, i) => {
      const show = on && i < lv; g.visible = show; if (!show) return;
      const a = now * (1.6 + lv * 0.5) + i * Math.PI * 2 / lv, r = 0.55 + 0.1 * lv;
      g.position.set(pl.pos.x + Math.sin(a) * r, pl.pos.y + 0.5 + Math.sin(now * 2.3 + i) * 0.25 + i * 0.25, pl.pos.z + Math.cos(a) * r);
      g.material.color.setHex(c); g.material.opacity = 0.35 + 0.25 * Math.sin(now * 5 + i) + (S.glide ? 0.3 : 0); g.scale.setScalar(0.28 + 0.06 * lv);
    });
    // estela de planeo: dos luces detrás de las manos
    const f = fwdOf(pl.face), r = V(Math.cos(pl.face), 0, -Math.sin(pl.face));
    S.trail.forEach((g, i) => { g.visible = on && S.glide; if (!g.visible) return; const s = i ? 1 : -1; g.position.set(pl.pos.x + r.x * s * 0.55 - f.x * 0.6, pl.pos.y + 1.1, pl.pos.z + r.z * s * 0.55 - f.z * 0.6); g.material.color.setHex(c); g.material.opacity = 0.55; g.scale.set(0.5, 0.5, 0.5); });
    for (const C of S.cols) { const show = active() && (C.here ? !!C.here() : !!(self.HM_ESC && HM_ESC.S.built && HM_ESC.inside && HM_ESC.inside())); C.m.visible = C.base.visible = show; if (!show) continue; C.t += dt; C.m.rotation.y += dt * 1.4; C.m.material.opacity = 0.07 + 0.04 * Math.sin(C.t * 2); C.base.scale.setScalar(1 + 0.12 * Math.sin(C.t * 3));
      if (Math.random() < dt * 6 && FX()) FX().spark(0xdff6ff, V(C.x + rnd(-1.2, 1.2), C.y0 + rnd(0, 4), C.z + rnd(-1.2, 1.2)), V(0, 6, 0), 1, 0.22, 2.2, -0.5, 0.3); }
  }

  /* =============== experiencia y niveles =============== */
  function addXp(n) {
    if (SV.lv >= 3) return; SV.xp += n; let up = false;
    while (SV.lv < 3 && SV.xp >= XPN[SV.lv + 1]) { SV.lv++; up = true; }
    if (up) levelUp(); save();
  }
  function levelUp() {
    const F = FX(), c = L().col; say('🌬 ¡El aire crece! Nivel ' + SV.lv + ': ' + L().n, L().css);
    if (F) { F.wave(pl.pos.clone(), c, 5, 0.9); F.wave(pl.pos.clone().add(V(0, 0.6, 0)), 0xffffff, 3, 0.6); F.beam(pl.pos.clone(), c, 12, 1.8); F.spark(c, pl.pos.clone().add(V(0, 1, 0)), V(0, 4, 0), 24, 0.5, 1.2, -0.3, 1.4); F.chord([523, 659, 784, 1047], 0.6, 0.045, 0.09); }
  }
  function setLv(n) { SV.lv = cl(n | 0, 1, 3); SV.xp = XPN[SV.lv]; save(); }
  function grant(quiet) { if (SV.got) return; SV.got = true; SV.lv = Math.max(1, SV.lv); save(); if (!quiet) { say('🌬 Ahora tienes el aire · botón 🌬', '#bfefff'); levelUp(); } }

  /* =============== el poder: 🌬 =============== */
  function physObjs() { try { return (self.HM_FIS3 && HM_FIS3.F && HM_FIS3.F.objs) || []; } catch (e) { return []; } }
  function pushCone(p, f, reach, power, up) {
    let n = 0;
    for (const o of physObjs()) { const b = o.body; if (!b) continue; const v = V(b.position.x - p.x, 0, b.position.z - p.z), d = v.length(); if (d > reach || d < 0.05) continue;
      v.normalize(); if (v.dot(f) < (up ? -1 : 0.35)) continue; const m = o.D ? o.D.m || 5 : 5, k = power * (1 - d / reach) / Math.sqrt(Math.max(0.5, m)) * 4;
      try { b.wakeUp(); b.velocity.x += v.x * k; b.velocity.z += v.z * k; b.velocity.y += (up ? k * 0.9 : k * 0.25); n++; } catch (e) {} }
    try { if (self.HM_ESC && HM_ESC.dropLeaf && Math.hypot(p.x - HM_ESC.EX, p.z - HM_ESC.EZ) < 12) HM_ESC.dropLeaf(Math.min(5, Math.round(power / 2))); } catch (e) {}   // cerca del árbol, el viento le saca hojas
    return n;
  }
  function airFx(p, f, kind) {
    const F = FX(); if (!F) return; const c = L().col;
    if (kind === 'soplo') { F.spark(c, p.clone().add(V(0, 1, 0)).addScaledVector(f, 0.6), f.clone().multiplyScalar(7).add(V(0, 0.5, 0)), 14, 0.35, 0.5, 0, 0.5); F.whoosh(900, 2200, 0.35, 0.07); F.tone(880, 0.18, 'sine', 0.03); }
    if (kind === 'rafaga') { F.spark(c, p.clone().add(V(0, 0.9, 0)), f.clone().multiplyScalar(13), 22, 0.45, 0.55, 0, 0.8); F.wave(p.clone(), c, 4, 0.5); F.whoosh(400, 2600, 0.5, 0.1); F.tone(660, 0.25, 'triangle', 0.035); }
    if (kind === 'tornado') { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; F.spark(i % 3 ? c : 0xffffff, p.clone().add(V(Math.sin(a) * 1.4, 0.2 + i * 0.12, Math.cos(a) * 1.4)), V(Math.cos(a) * 3, 7, -Math.sin(a) * 3), 1, 0.45, 1.0, -0.5, 0.2); }
      F.wave(p.clone(), c, 5, 0.7); F.wave(p.clone(), 0xffffff, 3, 0.5); F.beam(p.clone(), c, 9, 1.2); F.whoosh(200, 1800, 1.0, 0.12); F.chord([392, 587, 784], 0.5, 0.035, 0.06); }
    if (kind === 'impulso') { F.wave(p.clone(), c, 2.2, 0.4); F.spark(c, p.clone(), V(0, -4, 0), 10, 0.35, 0.45, 0, 0.6); F.whoosh(700, 1900, 0.3, 0.07); }
  }
  function use() {
    if (!active()) return; if (S.cd > 0) return; const lv = SV.lv, cfg = L();
    try { if (window.HM_DOSUNO && HM_DOSUNO.S && HM_DOSUNO.S.zip) return; } catch (e) {}
    if (wolfOn()) { wolfWind(); return; }
    if (pl.state === 'climb' || pl.state === 'anclado' || pl.state === 'colgado' || pl.pj || pl.cl) return;
    const f = fwdOf(pl.face), air = !pl.ground; S.cd = 0.28;
    if (air) {
      if (S.airUses >= cfg.air) { say('🌬 Toca el suelo para recuperar el aire', '#bfefff'); return; }
      S.airUses++;
      if (lv === 1) { pl.vel.y = Math.max(pl.vel.y, P.jump * 0.95); S.lift = { t: 0.2, v: 8 }; airFx(pl.pos.clone(), f, 'impulso'); say('🌬 Soplido'); }
      else if (lv === 2) { const sp = 16; pl.vel.x = f.x * sp; pl.vel.z = f.z * sp; pl.vel.y = Math.max(pl.vel.y, 4.5); S.dash = 0.32; S.dashDir = f.clone(); keep(sp); airFx(pl.pos.clone(), f, 'rafaga'); say('🌬 ¡Ráfaga!', cfg.css); }
      else { tornado(true); }
      pl.jumped = true; pl.trick = true; try { setState('air'); AN.flipDur = 0.55; AN.flipT = 1e-4; AN.flipDir = 1; } catch (e) {}
      addXp(3); return;
    }
    // en el suelo
    if (lv === 1) { const n = pushCone(pl.pos, f, cfg.push, 4); airFx(pl.pos.clone(), f, 'soplo'); try { AN.gest = { kind: 'throw', t: 0, dur: 0.5 }; } catch (e) {} say(n ? '🌬 Soplido · moviste ' + n : '🌬 Soplido'); }
    else if (lv === 2) { const n = pushCone(pl.pos, f, cfg.push, 9); const sp = 14; pl.vel.x = f.x * sp; pl.vel.z = f.z * sp; S.dash = 0.28; S.dashDir = f.clone(); keep(sp); airFx(pl.pos.clone(), f, 'rafaga'); say(n ? '🌬 ¡Ráfaga! · moviste ' + n : '🌬 ¡Ráfaga!', cfg.css); }
    else tornado(false);
    addXp(3);
  }
  function keep(sp) { try { if (self.HM_PESO && HM_PESO.L) HM_PESO.L.takeoff = Math.max(HM_PESO.L.takeoff || 0, sp); } catch (e) {} }
  function tornado(inAir) {
    const cfg = L(); S.tor = inAir ? 0.95 : 1.1; S.torP = pl.pos.clone(); pl.ground = false; pl.jumped = true; pl.trick = true; pl.vel.y = Math.max(pl.vel.y, inAir ? 11 : 14); pl.vel.x *= 0.5; pl.vel.z *= 0.5; try { setState('air'); } catch (e) {}
    pushCone(pl.pos, fwdOf(pl.face), 7, cfg.push * 0.7, true); airFx(pl.pos.clone(), fwdOf(pl.face), 'tornado');
    try { AN.spinDur = 0.9; AN.spinT = 1e-4; } catch (e) {}
    // el lobo cerca sube contigo
    const D = dog(), A = self.HM_LOBOC && HM_LOBOC.S && HM_LOBOC.S.A;
    if (D && A && Math.hypot(D.pos.x - pl.pos.x, D.pos.z - pl.pos.z) < 6 && D.g && D.g.visible) { A.vel.y = Math.max(A.vel.y || 0, 11); A.ground = false; say('🌪 ¡Tornado! El lobo sube contigo', cfg.css); }
    else say('🌪 ¡Tornado!', cfg.css);
  }
  // si manejas al lobo: salto de viento (una vez por salto, más alto con el nivel)
  function wolfWind() {
    const H = HX(), A = H && H.A; if (!A) return; if (!A.ground && S.airUses >= 1) return; S.cd = 0.3; S.airUses++;
    A.vel.y = Math.max(A.vel.y || 0, (A.jumpV || 8) * (1.05 + 0.12 * SV.lv)); A.ground = false; A.arc = null;
    const D = dog(); if (D) airFx(D.pos.clone(), fwdOf(D.face || 0), 'impulso'); try { petVoice(D, 'yip', 0.35); } catch (e) {} say('🐺🌬 Salto de viento'); addXp(2);
  }

  /* =============== planeo y corrientes =============== */
  function glideTick(dt) {
    const cfg = L(); const air = !pl.ground && !pl.pj && !pl.cl && pl.state !== 'climb' && pl.state !== 'colgado' && pl.state !== 'anclado';
    if (!air) { S.airT = 0; if (S.glide) endGlide(); S.gLeft = cfg.glideT; S.airUses = 0; return; }
    S.airT += dt;
    const want = jumpHeld() && S.airT > 0.22 && pl.vel.y < -0.5 && S.gLeft > 0 && S.tor <= 0;
    if (want && !S.glide) { S.glide = true; S.gT = 0; const F = FX(); if (F) { F.whoosh(1200, 500, 0.6, 0.05); F.tone(988, 0.2, 'sine', 0.025); } }
    if (S.glide && (!want)) endGlide();
    if (!S.glide) return;
    S.gT += dt; S.gLeft -= dt; S.xpT += dt; if (S.xpT > 1) { S.xpT = 0; addXp(1); }
    // cae lento y sigue adelante (o hacia donde empujas)
    pl.vel.y = Math.max(pl.vel.y, -cfg.fall);
    const f = fwdOf(pl.face), hs = Math.hypot(pl.vel.x, pl.vel.z), sp = Math.max(hs, 6 + SV.lv * 1.6);
    pl.vel.x = lerp(pl.vel.x, f.x * sp, 1 - Math.exp(-dt * 2.5)); pl.vel.z = lerp(pl.vel.z, f.z * sp, 1 - Math.exp(-dt * 2.5)); keep(sp);
    for (const C of S.cols) if (C.m.visible && Math.hypot(pl.pos.x - C.x, pl.pos.z - C.z) < C.r && pl.pos.y < C.y0 + C.h + 2) { pl.vel.y = Math.min(9, pl.vel.y + dt * (24 + SV.lv * 6)); S.gLeft = Math.min(cfg.glideT, S.gLeft + dt * 2); }
    if (Math.random() < dt * 10 && FX()) FX().spark(cfg.col, pl.pos.clone().add(V(0, 1.1, 0)), V(-pl.vel.x * 0.2, 0.3, -pl.vel.z * 0.2), 1, 0.3, 0.5, 0, 0.4);
  }
  function endGlide() { S.glide = false; }
  // corriente sin planear: igual te levanta un poco (Nv 2 y 3)
  function colsTick(dt) { if (S.glide || pl.ground || SV.lv < 2) return; for (const C of S.cols) if (C.m.visible && Math.hypot(pl.pos.x - C.x, pl.pos.z - C.z) < C.r && pl.pos.y < C.y0 + C.h) pl.vel.y = Math.min(7, pl.vel.y + dt * 14); }
  function dashTick(dt) {
    if (S.dash > 0) { S.dash -= dt; const d = S.dashDir; if (d) { const sp = Math.max(Math.hypot(pl.vel.x, pl.vel.z), 13); pl.vel.x = d.x * sp; pl.vel.z = d.z * sp; keep(sp); } if (Math.random() < dt * 30 && FX()) FX().spark(L().col, pl.pos.clone().add(V(0, 0.9, 0)), V(0, 0.4, 0), 1, 0.4, 0.35, 0, 0.3); }
    if (S.tor > 0) { S.tor -= dt; if (S.torP && FX() && Math.random() < dt * 40) { const a = rnd(0, Math.PI * 2), r = rnd(0.6, 1.6); FX().spark(Math.random() < 0.3 ? 0xffffff : L().col, V(pl.pos.x + Math.sin(a) * r, pl.pos.y + rnd(-0.5, 1.5), pl.pos.z + Math.cos(a) * r), V(Math.cos(a) * 4, 3, -Math.sin(a) * 4), 1, 0.35, 0.5, 0, 0.2); }
      if (S.tor > 0.4) pl.vel.y = Math.max(pl.vel.y, 9); }
    if (S.lift && S.lift.t > 0) { S.lift.t -= dt; pl.vel.y = Math.max(pl.vel.y, S.lift.v); }
  }

  /* =============== botón, tecla, panel y HUD =============== */
  const css = document.createElement('style');
  css.textContent =
    '#bAire{position:fixed;z-index:41;right:calc(204px + env(safe-area-inset-right,0px));bottom:calc(24px + env(safe-area-inset-bottom,0px));width:64px;height:64px;border-radius:50%;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;touch-action:none;user-select:none;-webkit-user-select:none;font:700 11px system-ui,sans-serif;border:2px solid rgba(191,239,255,.7);background:radial-gradient(circle at 50% 40%,rgba(40,90,120,.75),rgba(10,24,36,.82))}' +
    '#bAire b{font-size:21px}#bAire.down{transform:scale(.92)}#bAire.lv2{border-color:#7fd8ff;box-shadow:0 0 10px rgba(127,216,255,.5)}#bAire.lv3{border-color:#4fb8ff;box-shadow:0 0 16px rgba(120,200,255,.8)}#bAire .pp{display:flex;gap:3px;margin-top:2px}#bAire .pp u{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.25)}#bAire .pp u.f{background:#bfefff}' +
    'html.hm-aire.touch #bAire{display:flex}html.hm-foto #bAire,html.hm-rep #bAire{visibility:hidden!important}' +
    '#aiHud{position:fixed;left:50%;transform:translateX(-50%);top:calc(80px + env(safe-area-inset-top,0px));z-index:40;font:600 11px system-ui,sans-serif;color:#dff6ff;background:rgba(10,24,36,.5);border:1px solid rgba(191,239,255,.35);border-radius:12px;padding:2px 9px;display:none;pointer-events:none;white-space:nowrap}html.hm-aire #aiHud{display:block}#aiHud i{display:inline-block;width:46px;height:4px;margin-left:6px;border-radius:2px;background:rgba(255,255,255,.15);vertical-align:middle;overflow:hidden}#aiHud i u{display:block;height:100%;background:#bfefff}';
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'bAire'; btn.setAttribute('aria-label', 'Usar el aire'); btn.innerHTML = '<b>🌬</b><span>Aire</span><div class="pp"><u></u><u></u><u></u></div>'; document.body.appendChild(btn);
  for (const ev of ['pointerdown', 'mousedown']) btn.addEventListener(ev, e => e.stopPropagation());
  let lastTouch = 0;
  btn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); lastTouch = performance.now(); btn.classList.add('down'); use(); }, { passive: false });
  btn.addEventListener('touchend', e => { e.preventDefault(); btn.classList.remove('down'); }, { passive: false });
  btn.addEventListener('click', e => { e.preventDefault(); if (performance.now() - lastTouch > 700) use(); try { canvas.focus({ preventScroll: true }); } catch (er) {} });
  addEventListener('keydown', e => { if (e.code === 'KeyK' && !e.repeat && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '') && active()) { e.preventDefault(); use(); } });
  const hud = document.createElement('div'); hud.id = 'aiHud'; document.body.appendChild(hud);
  let drawT = 0;
  function draw() {
    const cfg = L(); btn.className = 'lv' + SV.lv; btn.querySelectorAll('.pp u').forEach((u, i) => u.classList.toggle('f', i < SV.lv));
    btn.querySelector('span').textContent = wolfOn() ? 'Viento' : cfg.n;
    const nx = SV.lv < 3 ? Math.round(100 * (SV.xp - XPN[SV.lv]) / (XPN[SV.lv + 1] - XPN[SV.lv])) : 100;
    const g = S.glide ? ' · planeando' : '';
    hud.innerHTML = '🌬 Aire Nv ' + SV.lv + ' · ' + cfg.n + g + '<i><u style="width:' + cl(S.glide ? 100 * S.gLeft / cfg.glideT : nx, 0, 100) + '%;background:' + cfg.css + '"></u></i>';
  }
  try {
    if (self.HM_SALA && HM_SALA.S) (HM_SALA.S.extra || (HM_SALA.S.extra = [])).push({
      html: () => '<h4 style="margin-top:12px">🌬 Aire (elemento)</h4><div class="r"><span>Poder de aire y planeo</span>' +
        `<button type="button" data-ai="1" class="${CFG.on ? 'on' : ''}">Encendido</button><button type="button" data-ai="0" class="${CFG.on ? '' : 'on'}">Apagado</button></div>` +
        '<div class="r"><span>Nivel para probar</span>' + [1, 2, 3].map(n => `<button type="button" data-ailv="${n}" class="${SV.lv === n ? 'on' : ''}">${n} ${LV[n].n}</button>`).join('') + '</div>',
      click: b => {
        if (b.dataset.ai !== undefined) { CFG.on = b.dataset.ai === '1'; try { localStorage.setItem('hm-aire-on', CFG.on ? '1' : '0'); } catch (e) {} return true; }
        if (b.dataset.ailv !== undefined) { setLv(+b.dataset.ailv); SV.got = true; save(); return true; }
        return false;
      }
    });
  } catch (e) {}

  /* =============== cada cuadro =============== */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      const on = active(); document.documentElement.classList.toggle('hm-aire', on);
      if (!S.built && on) build();
      if (!S.built) return;
      auraTick(dt, now);
      if (!on) { S.glide = false; S.dash = 0; S.tor = 0; return; }
      const who = wolfOn() ? 'lobo' : 'nino'; if (who !== S.lastWho) { S.lastWho = who; S.airUses = 0; S.glide = false; }
      S.cd = Math.max(0, S.cd - dt);
      if (wolfOn()) { const A = HX() && HX().A; if (A && A.ground) S.airUses = 0; }
      else { glideTick(dt); colsTick(dt); dashTick(dt); }
      drawT -= dt; if (drawT <= 0) { drawT = 0.15; draw(); }
      if (SV.lv > 1 && Math.random() < dt * 0.4 * SV.lv && FX() && !wolfOn()) FX().spark(L().col, pl.pos.clone().add(V(rnd(-0.4, 0.4), rnd(0.2, 1.6), rnd(-0.4, 0.4))), V(0, 0.8, 0), 1, 0.2, 0.8, -0.2, 0.2);
    } catch (e) { if (!S.err) { S.err = 1; console.error('Aire', e); } }
  };
  self.HM_AIRE = { SV, CFG, S, use, grant, setLv, LV, glide: () => S.glide, active, addCol };
})();
} catch (e) { console.error('Aire', e); }
