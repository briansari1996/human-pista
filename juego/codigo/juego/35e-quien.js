try {   // Probar de a uno (23 nov 2026): en la pista se prueba solo el chico o solo el lobo; el Creator también anima al lobo
/* self.HM_QUIEN: 'nino' (por defecto: el lobo queda fuera, invisible) o 'lobo' (manejas al lobo y el chico queda fuera).
   Se guarda en localStorage 'hm-quien'. Botón 🧒/🐺 arriba a la derecha en la pista.
   Para el Creator (index.html) completa HM_CEAPI: setWho, wolfObj (el lobo de esta pista, para copiar su forma), y cuando
   se anima al lobo: setSlot / does / setAuto / liveU / capture trabajan con el lobo
   (capture = giros de cuerpo, pecho, grupa, cuello, cabeza, orejas, cola y patas + posición del cuerpo + tamaño). */
if (self.HM_PISTA) (() => {
  const Q = { who: 'nino', slot: 'quieto', auto: false, T: 0, airT: 0, dir: 1, zA: 0, jt: 0 };
  try { const w = localStorage.getItem('hm-quien'); if (w === 'lobo' || w === 'nino' || w === 'juntos') Q.who = w; } catch (e) {}
  const EMBED = /[?&]embed=1/.test(location.search);
  if (EMBED) Q.who = 'nino';   // el Creator dice a quién
  const dog = () => { try { return PETS.find(p => p.dog) || null; } catch (e) { return null; } };
  const SLW = { quieto: [3, true], caminar: [1, true], trotar: [0.7, true], correr: [0.5, true], aire: [0.8, false], sentado: [2, true], echado: [3, true], olfatear: [1.5, true], aullar: [2, false], morder: [0.4, false], embestir: [0.5, false] };
  const LOCOW = { caminar: 0.3, trotar: 0.6, correr: 1 };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  function setWho(w, quiet) {
    w = w === 'lobo' ? 'lobo' : w === 'juntos' ? 'juntos' : 'nino'; Q.who = w; self.HM_QUIEN = w;   // 16 dic 2026: 'juntos' = manejas al chico y el lobo te acompaña (53-lobo-compania)
    if (!EMBED) try { localStorage.setItem('hm-quien', w); } catch (e) {}
    try {
      const D = dog(), X = self.HMX;
      if (w === 'lobo') { if (self.HM_LAB && HM_LAB.labWolf) HM_LAB.labWolf(); if (D) { D.g.visible = true; D.tamed = true; D.inWorld = true; D.g.position.set(pl.pos.x + 1.2, pl.pos.y, pl.pos.z + 0.5); } if (X && X.HMC && !X.HMC.on) X.swap(true); }
      else { if (X && X.HMC && X.HMC.on) X.swap(false); if (w === 'juntos' && D) { D.g.visible = true; D.tamed = true; D.inWorld = true; try { if (self.HM_LOBOC) HM_LOBOC.near(); } catch (e) {} } }
    } catch (e) {}
    drawBtn(); if (!quiet) try { flash(w === 'lobo' ? 'Probando al lobo' : w === 'juntos' ? 'El chico y el lobo, juntos' : 'Probando al chico', '#ffd54a'); } catch (e) {}
  }
  // cada cuadro: el que no se prueba queda fuera de vista
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      const D = dog(); Q.T += dt * (self.HM_LAB ? HM_LAB.S.slow : 1);
      if (Q.who === 'nino') { if (D && D.g) D.g.visible = false;
        // todo lo que el lobo deja fuera de su cuerpo: huellas de luz, «?» / «!» y nombre, su camino y su luz (se veían flotando y parpadeando detrás del chico)
        if (D) { for (const k of ['emo', 'tag', 'line']) if (D[k]) D[k].visible = false; if (D.light) D.light.intensity = 0; }
        try { for (const p of PRINTS) if (p.life > 0 || p.m.visible) { p.life = 0; p.m.visible = false; } } catch (e) {}
      }
      else if (Q.who === 'lobo') {
        model.visible = false;
        const X = self.HMX; Q.sw = (Q.sw || 0) - dt; if (X && X.HMC && !X.HMC.on && inLab() && Q.sw <= 0) { Q.sw = 1.5; try { if (HM_LAB.labWolf) HM_LAB.labWolf(); X.swap(true); } catch (e) {} }
        if (D) { if (D.jump) Q.airT += dt; else Q.airT = 0; }
        if (Q.auto && D) autoTick(dt, D);
      }
    } catch (e) {}
  };
  // el lobo hace solo el movimiento elegido (para grabar su forma original)
  function autoTick(dt, D) {
    Q.jt += dt;
    if (Q.slot === 'aire' && !D.jump && Q.jt > 1.6) { edge.jump = true; Q.jt = 0; }
  }
  const prevIn = self.HM_INPUT;
  self.HM_INPUT = r => {
    if (Q.who === 'lobo' && Q.auto && inLab()) {
      const D = dog(), m = LOCOW[Q.slot];
      if (D && m) {
        if (D.g.position.z > Q.zA + 15) Q.dir = -1; else if (D.g.position.z < Q.zA + 1) Q.dir = 1;
        const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
        r = Object.assign({}, r, { x: Q.dir * rz * m, y: Q.dir * fz * m });
      } else r = Object.assign({}, r, { x: 0, y: 0 });
    }
    return prevIn ? prevIn(r) : r;
  };
  // lo que el Creator lee del lobo
  const JW = D => [D.body, D.front, D.rear, D.neck, D.head, ...(D.ears || []), ...(D.tail || []), ...(D.legs || []).flatMap(L => [L.up, L.lo, L.paw])].filter(Boolean);
  function liveUW() {
    const D = dog(); if (!D) return null; const k = Q.slot, C = pk(), c = C && C['lobo.' + k], def = SLW[k] || [1, true], dur = (c && c.dur) || def[0], sp = D.speed || 0;
    if (LOCOW[k]) return !D.jump && sp > 0.35 ? ((((D.phase || 0) / (Math.PI * 2)) % 1 + 1 + ((c && c.off) || 0)) % 1) : null;
    if (k === 'quieto') return !D.jump && sp < 0.35 ? (Q.T / dur) % 1 : null;
    if (k === 'aire') return D.jump ? Math.min(1, Q.airT / dur) : null;
    return (Q.T / dur) % 1;   // lo demás: el lobo quieto, se le suma tu animación (vista aproximada)
  }
  const pk = () => { try { const p = self.HM_PACKREF && HM_PACKREF.get(); return p && p.anim; } catch (e) { return null; } };
  // botón en la pista
  const css = document.createElement('style');
  css.textContent = '#quienBtn{position:fixed;right:max(8px,env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top,0px));z-index:71;min-width:46px;min-height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(14,12,22,.78);color:#fff;font:600 18px/1 system-ui,sans-serif}html.hm-lobo #fisBar{display:none}';
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'quienBtn';
  function drawBtn() { btn.textContent = Q.who === 'lobo' ? '🐺' : Q.who === 'juntos' ? '🧒🐺' : '🧒'; btn.setAttribute('aria-label', Q.who === 'lobo' ? 'Probando al lobo · tocar para el chico' : Q.who === 'juntos' ? 'El chico con el lobo · tocar para probar solo al lobo' : 'Probando al chico · tocar para que el lobo te acompañe'); document.documentElement.classList.toggle('hm-lobo', Q.who === 'lobo'); }
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) btn.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  btn.addEventListener('click', e => { e.preventDefault(); setWho(Q.who === 'nino' ? 'juntos' : Q.who === 'juntos' ? 'lobo' : 'nino'); btn.blur(); });   // 🧒 → 🧒🐺 → 🐺 → 🧒
  document.body.appendChild(btn); drawBtn();
  const t0 = performance.now(); const go = () => { if (inLab() && dog()) setWho(Q.who, true); else if (performance.now() - t0 < 10000) setTimeout(go, 400); }; setTimeout(go, 1200);
  // completar la API del Creator
  const A = self.HM_CEAPI;
  if (A) {
    const o = { setSlot: A.setSlot, does: A.does, setAuto: A.setAuto, liveU: A.liveU, capture: A.capture, home: A.home };
    Object.assign(A, {
      setWho: w => setWho(w, true), who: () => Q.who, wolfObj: () => dog(), wolfReady: () => !!(dog() && inLab()),
      setSlot: k => { if (Q.who === 'lobo') { if (SLW[k]) { Q.slot = k; Q.T = 0; } } else o.setSlot(k); },
      does: k => Q.who === 'lobo' ? !!SLW[k] : o.does(k),
      setAuto: on => { if (Q.who === 'lobo') { Q.auto = !!on; const D = dog(); Q.zA = D ? D.g.position.z : 0; self.HM_FIS_PAUSE = !!on; o.setAuto(false); } else { Q.auto = false; o.setAuto(on); } },
      liveU: () => Q.who === 'lobo' ? liveUW() : o.liveU(),
      capture: () => { if (Q.who !== 'lobo') return o.capture(); const D = dog(); if (!D) return null;
        return { r: [].concat(...JW(D).map(j => [j.rotation.x, j.rotation.y, j.rotation.z])), rp: [D.body.position.x, D.body.position.y, D.body.position.z], s: D.g.scale.x }; },
      home: () => { o.home(); if (Q.who === 'lobo') setTimeout(() => setWho('lobo', true), 300); }
    });
  }
  self.HM_QUIENX = { Q, setWho, JW };
  self.HM_QUIEN = Q.who;
})();
} catch (e) { console.error('Probar de a uno', e); }
