try {   // HumanCreator HC11 · personaje pro y lobo: pies firmes, adornos (accesorios en huesos y marcas), guardarropa por fase, formas nuevas, personalidad y voz del lobo
const HC11 = (() => {
  const readPack = () => { try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); return localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman' ? p : null; } catch (e) { return null; } };
  let PKG = readPack();
  const AD = self.HM_ADORNOS, num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const CH = () => { try { return HM_HC7.dbg().STORY.chars(); } catch (e) { return null; } };
  const dog = () => PETS.find(q => q.dog);
  /* ===================== pies firmes (niño y lobo) ===================== */
  const PF = { kid: 0, wolf: new Map(), need: false, t: performance.now(), on: true };
  const KR = { legL, legR };
  const NOFIX = new Set(['climb', 'wallrun', 'wallclimb', 'roll', 'air']);
  function feet() {
    const now = performance.now(), dt = Math.min(0.1, (now - PF.t) / 1000); PF.t = now;
    const on = PF.on && !(PKG && PKG.animx && PKG.animx.pies === false);
    // el niño
    try {
      let want = 0;
      if (on && pl.ground && !NOFIX.has(pl.state) && !(AN.flipT > 0) && !AN.atkFlip && model.visible) {
        model.updateMatrixWorld(true); const low = AD.lowest(AD.kidFeet(KR));
        if (isFinite(low)) { const fix = pl.pos.y - low; want = fix > 0 ? Math.min(fix, 0.35) : ((pl.state === 'idle' || pl.state === 'run') && fix > -0.035 ? fix : 0); }
      }
      PF.kid = want > PF.kid ? want : PF.kid + (want - PF.kid) * (1 - Math.exp(-dt * 12));   // subir enseguida, bajar suave
      if (Math.abs(PF.kid) > 1e-4) { model.position.y += PF.kid; model.updateMatrixWorld(true); }
    } catch (e) {}
    // el lobo (y los otros animales con patas)
    for (const P of PETS) {
      if (!P.inWorld || P.flier || !P.legs) continue; let want = 0;
      try {
        if (on && !P.jump && !P.carried && !(P.climbW > 0.05) && !(P.hmWallW > 0.05) && !P.hmFlip && P.g.visible) {
          P.g.updateMatrixWorld(true); const low = AD.wolfLow(P);
          if (isFinite(low)) { const fix = P.pos.y - low; want = fix > 0 ? Math.min(fix, 0.3) : (fix > -0.03 && P.speed < 4 ? fix : 0); }
        }
        let f = PF.wolf.get(P) || 0; f = want > f ? want : f + (want - f) * (1 - Math.exp(-dt * 12)); PF.wolf.set(P, f);
        if (Math.abs(f) > 1e-4) { P.g.position.y += f; P.g.updateMatrixWorld(true); }
      } catch (e) {}
    }
    if (self.HM_FTLOG) try { HM_FTLOG(KR, model, PETS, AN, pl); } catch (e) {}   // para las pruebas automáticas
  }
  { const r0 = renderer.render.bind(renderer); renderer.render = function (s, c) { if (PF.need) { PF.need = false; try { feet(); } catch (e) {} } return r0(s, c); }; }   // después de posar, antes de dibujar

  /* ===================== adornos: accesorios en huesos y marcas ===================== */
  const KID = { head, chest, pelvis, armL, armR, legL, legR };
  let ADK = [], ADW = [], adSig = '', wDog = null;
  const matK = (c, o) => { try { return self.HM_CHARMAT ? HM_CHARMAT('k')(c, o) : new THREE.MeshStandardMaterial({ color: c }); } catch (e) { return new THREE.MeshStandardMaterial({ color: c }); } };
  const matW = (c, o) => { try { return self.HM_CHARMAT ? HM_CHARMAT('w')(c, o) : new THREE.MeshStandardMaterial({ color: c }); } catch (e) { return new THREE.MeshStandardMaterial({ color: c }); } };
  const kidPh = () => { try { return PH.i | 0; } catch (e) { return 0; } }, wolfPh = () => self.HM_WPH | 0;
  function outfit(who, ph) { const R = PKG && PKG.ropero, A = PKG && PKG.roperoFase && PKG.roperoFase[who]; if (!Array.isArray(R) || !A) return null; const id = A[ph]; return id ? R.find(o => o && o.id === id) || null : null; }
  function adornosFor(who, ph) { const O = outfit(who, ph); const L = O && Array.isArray(O.adornos) ? O.adornos : (PKG && PKG.adornos) || []; return L.filter(a => a && a.who === who); }
  function applyAd(force) {
    const kp = kidPh(), wp = wolfPh(), D = dog(), sig = JSON.stringify([PKG && PKG.adornos, PKG && PKG.ropero, PKG && PKG.roperoFase, kp, wp, !!D]);
    if (!force && sig === adSig && D === wDog) return; adSig = sig; wDog = D;
    try { ADK = AD.apply(KID, 'nino', adornosFor('nino', kp), matK, kp); const C = CH(); if (C && C.addOutlines) for (const g of ADK) if (!g.userData.mk) C.addOutlines(g); } catch (e) { console.warn('[adornos niño]', e); }
    try { if (D) { ADW = AD.apply(D, 'lobo', adornosFor('lobo', wp), matW, wp); const C = CH(); if (C && C.addOutlines) for (const g of ADW) if (!g.userData.mk) C.addOutlines(g); } } catch (e) { console.warn('[adornos lobo]', e); }
  }
  /* guardarropa por fase: cambia el aspecto al cambiar de fase (si le pusiste un conjunto) */
  let lastPh = '';
  function wardrobe() {
    if (!PKG || !PKG.roperoFase) return; const k = kidPh() + ':' + wolfPh(); if (k === lastPh) return; const first = !lastPh; lastPh = k;
    const Ok = outfit('nino', kidPh()), Ow = outfit('lobo', wolfPh()); if (!Ok && !Ow) { if (!first) try { HMD.apply(PKG, 'fase'); } catch (e) {} return; }
    try { const p = JSON.parse(JSON.stringify(PKG)); p.look = p.look || {}; if (Ok && Ok.look && Ok.look.nino) p.look.nino = Ok.look.nino; if (Ow && Ow.look && Ow.look.lobo) p.look.lobo = Ow.look.lobo; p.rev = (p.rev || 0) + 0.5; HMD.apply(p, 'fase'); if (!first) flash('Guardarropa: ' + ((Ok || Ow || {}).n || 'conjunto de la fase'), '#9ffff2'); } catch (e) { console.warn('[guardarropa]', e); }
  }
  /* formas nuevas de la cara */
  const shape = p => { try { AD.formas(head, neck, p && p.look && p.look.nino && p.look.nino.forma); } catch (e) {} };

  /* ===================== personalidad y voz del lobo ===================== */
  const PERS = { curioso: { bold: 0.6, play: 0.5, vocal: 0.5 }, protector: { bold: 0.95, play: 0.3, vocal: 0.55 }, jugueton: { bold: 0.55, play: 0.95, vocal: 0.75 } };
  let persT = 4, still = 0;
  function voz(p) { const V = p && p.look && p.look.lobo && p.look.lobo.voz; self.HM_LVOZ = V && typeof V === 'object' ? V : null; }
  function persTick(dt) {
    const L = PKG && PKG.look && PKG.look.lobo, k = L && L.personalidad, D = dog(); if (!k || !PERS[k] || !D || !D.tamed || !D.inWorld) return;
    if (D.pers && !D._hcP) { D._hcP = 1; for (const q in PERS[k]) if (!(L.caracter && typeof L.caracter[q] === 'number')) D.pers[q] = PERS[k][q]; }
    still = Math.hypot(pl.vel.x, pl.vel.z) < 0.4 ? still + dt : 0;
    persT -= dt; if (persT > 0 || D.act || D.sleep || D.jump || D.hmCtrl) return; persT = 3 + Math.random() * 4;
    const far = num(L.lejos, 1, 0.3, 2.5), dist = Math.hypot(D.pos.x - pl.pos.x, D.pos.z - pl.pos.z);
    if (k === 'protector') {
      let near = null; try { for (const s of HM_HC7.dbg().STORY.sombras().list) if (s.st !== 'calm' && s.st !== 'gone' && Math.hypot(s.pos.x - pl.pos.x, s.pos.z - pl.pos.z) < 9) { near = s; break; } } catch (e) {}
      if (near) { petAct(D, 'watch', 2.2); petVoice(D, 'grr', 0.9); persT = 2.5; return; }
      if (dist > 3.5 * far) { D.mode = 'follow'; return; }
      if (Math.random() < 0.35) petAct(D, 'watch', 2.5);
    } else if (k === 'curioso') {
      if (still > 3 && Math.random() < 0.6) { const kk = NAV.randomGround(pl.pos.x, pl.pos.z, 2, 3 + 6 * far); if (kk >= 0) { petPlanTo(D, NAV.cx(kk), NAV.cz(kk), NAV.h[kk], true); D.mode = 'walk'; D.modeT = 0; persT = 5; return; } }
      if (Math.random() < 0.5) petAct(D, 'sniff', 2.4);
    } else if (k === 'jugueton') {
      if (dist < 6 && Math.random() < 0.5) petAct(D, Math.random() < 0.5 ? 'spin' : 'run', 1.4); else if (still > 2 && Math.random() < 0.4) { petAct(D, 'greet', 1.6); petVoice(D, 'bark', 0.7); }
      if (still > 4 && Math.random() < 0.35) { const kk = NAV.randomGround(pl.pos.x, pl.pos.z, 2, 2 + 4 * far); if (kk >= 0) { petPlanTo(D, NAV.cx(kk), NAV.cz(kk), NAV.h[kk], false); D.mode = 'walk'; D.modeT = 0; } }
    }
  }
  /* ===================== cada cuadro y en vivo ===================== */
  let t = 0;
  function tick(dt, now) { PF.need = true; t += dt; try { wardrobe(); applyAd(false); } catch (e) {} AD.tick(ADK, now); AD.tick(ADW, now); try { persTick(dt); } catch (e) {} }
  const prevX = self.HM_EXTRA3; self.HM_EXTRA3 = (p, why) => { if (prevX) prevX(p, why); if (why === 'fase') { shape(p); return; } PKG = p || null; shape(p); voz(p); const D = dog(); if (D) D._hcP = 0; lastPh = ''; applyAd(true); };
  shape(PKG); voz(PKG); setTimeout(() => applyAd(true), 600);
  // escuchar la voz del lobo desde el Creator
  try { const ch = new BroadcastChannel('hm-studio'); ch.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'hc11voz') { const D = dog(); if (D) { if (d.voz) self.HM_LVOZ = d.voz; petVoice(D, d.kind, 1); } } }); } catch (e) {}
  return { PF, feet, applyAd, tick, KID, get ADK() { return ADK; }, get ADW() { return ADW; } };
})();
self.HM_HC11 = HC11;
const prevF11 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF11) prevF11(dt, now); try { HC11.tick(dt, now); } catch (e) {} };
} catch (e) { console.error('HumanCreator personaje', e); }
