try {   // Etapa 1 del plan «Human corra fluido y se vea mejor» (17 dic 2026) · fluidez en el celular
/* Solo en táctil y apagable (menú ☰ o ?celular=0; se guarda en hm-celular). No borra nada: envuelve y se puede deshacer.
   1. Ritmo parejo de cuadros (HM_RAF): en pantallas de 90–120 Hz el juego queda en 60 fijos en vez de saltar entre 70 y 90;
      si igual no alcanza (menos de 40 fps por varios segundos) baja solo a 30 fijos. Menú ☰ → Cuadros: Auto · 60 · 30.
      HM_RAF también sirve para la pausa del menú ☰ (detiene el juego y el dibujo mientras el menú está abierto).
   2. Resolución tope 1,25 (antes podía subir a 1,6 con DPR 3,25 → casi el doble de píxeles que pintar).
   3. Sombras solo del niño, el lobo y las mascotas (el resto ya no proyecta; el suelo sigue recibiendo sombra).
   4. Contornos solo cerca (18 m en vez de 40) y detalle lejano hasta 85 m.
   5. Sin filtro CSS sobre el canvas (contraste/brillo por zona): en el celular obliga a recomponer toda la pantalla cada cuadro.
   6. Prepara los shaders al entrar (renderer.compile) para que no se trabe la primera vez que aparece algo. */
(() => {
  /* ---------- 1. ritmo de cuadros y pausa ---------- */
  const nRAF = window.requestAnimationFrame.bind(window), nCAF = window.cancelAnimationFrame.bind(window);
  const R = self.HM_RAF = { pause: false, k: 1, iv: 1000 / 60, hz: 60, fpsMax: 0, modo: 'auto', lento: false };
  const Q = new Map(); let nid = 5e7, pend = false, lastRun = -1e9, lastTick = 0, wantedNext = false;
  const ivs = [];
  function tick(t) {
    pend = false;
    if (wantedNext && lastTick && t > lastTick) { const d = t - lastTick; if (d > 4 && d < 40) { ivs.push(d); if (ivs.length > 40) ivs.shift(); } }
    lastTick = t; wantedNext = false;
    if (R.pause) { if (Q.size) { pend = true; setTimeout(() => nRAF(tick), 120); } return; }
    if (R.k > 1 && t - lastRun < R.k * R.iv - R.iv * 0.5) { if (Q.size) { pend = true; wantedNext = true; nRAF(tick); } return; }
    lastRun = t;
    const cbs = [...Q.values()]; Q.clear();
    for (const cb of cbs) { try { cb(t); } catch (e) { setTimeout(() => { throw e; }); } }
    if (Q.size && !pend) { pend = true; wantedNext = true; nRAF(tick); }
  }
  window.requestAnimationFrame = cb => { const id = nid++; Q.set(id, cb); if (!pend) { pend = true; wantedNext = true; nRAF(tick); } return id; };
  window.cancelAnimationFrame = id => { if (Q.has(id)) Q.delete(id); else nCAF(id); };
  function setK() {
    if (ivs.length >= 12) { const s = ivs.slice().sort((a, b) => a - b); R.iv = s[s.length >> 1]; R.hz = Math.round(1000 / R.iv); }
    let k = 1;
    if (ON) {
      if (R.modo === '30' || (R.modo === 'auto' && R.lento)) k = Math.max(1, Math.round(R.hz / 30));
      else if (R.modo === '60' || R.modo === 'auto') k = Math.max(1, Math.round(R.hz / 60));
    }
    R.k = k; R.fpsMax = k > 1 ? Math.round(R.hz / k) : 0;
  }

  /* ---------- encendido ---------- */
  const qs = (() => { try { return new URLSearchParams(location.search).get('celular'); } catch (e) { return null; } })();
  let ON = isTouch; try { const v = localStorage.getItem('hm-celular'); if (v === '0') ON = false; if (v === '1') ON = true; } catch (e) {}
  if (qs === '0') ON = false; if (qs === '1') ON = true;
  try { const m = localStorage.getItem('hm-cuadros'); if (m === 'auto' || m === '60' || m === '30') R.modo = m; } catch (e) {}

  /* ---------- 2. resolución ---------- */
  const CAP = 1.25; const sp0 = renderer.setPixelRatio.bind(renderer); let want = renderer.getPixelRatio();
  const eff = r => ON ? Math.min(r, CAP) : r;
  renderer.setPixelRatio = r => { want = r; const v = eff(r); if (Math.abs(renderer.getPixelRatio() - v) > 0.001) sp0(v); };
  const applyPR = () => { const v = eff(want); if (Math.abs(renderer.getPixelRatio() - v) > 0.001) sp0(v); };

  /* ---------- 3. sombras solo de los personajes ---------- */
  const offS = new Set();
  function chars() {
    const S = new Set(); try { if (model) S.add(model); } catch (e) {}
    try { for (const p of PETS) if (p && p.g) S.add(p.g); } catch (e) {}
    return S;
  }
  function shadowPass() {
    if (!ON) return; const keep = chars();
    for (const top of scene.children) {
      if (keep.has(top) || top.isLight) continue;
      let skin = false; top.traverse(o => { if (o.isSkinnedMesh) skin = true; }); if (skin) continue;   // personajes 3D con esqueleto
      top.traverse(o => { if (o.castShadow && (o.isMesh || o.isInstancedMesh)) { o.castShadow = false; offS.add(o); } });
    }
  }
  function shadowBack() { for (const o of offS) o.castShadow = true; offS.clear(); }

  /* ---------- 4. contornos y detalle lejano ---------- */
  const OC = 18, CUT = 85;
  function cuts() { if (!ON) return; try { const C = HM_RND.C; if (C.ocut > OC) C.ocut = OC; if (C.cut > CUT) C.cut = CUT; } catch (e) {} }
  const prevX = self.HM_EXTRA3; self.HM_EXTRA3 = (p, why) => { if (prevX) prevX(p, why); try { cuts(); } catch (e) {} };   // los Ajustes vuelven a calcularlos: se vuelve a poner el tope

  /* ---------- 5. filtro CSS ---------- */
  const css = document.createElement('style'); css.textContent = 'html.hm-cel canvas#c{filter:none!important}'; document.head.appendChild(css);

  /* ---------- 6. shaders listos antes ---------- */
  let compiled = 0;
  function warm() { if (!ON) return; try { renderer.compile(scene, camera); compiled++; } catch (e) {} }

  function apply() {
    document.documentElement.classList.toggle('hm-cel', ON);
    applyPR(); if (ON) { shadowPass(); cuts(); } else { shadowBack(); try { HM_RND.apply((JSON.parse(localStorage.getItem('hm-studio-pack') || 'null') || {}).visual || {}); } catch (e) {} }
    setK();
  }
  apply();
  setTimeout(warm, 1800);
  try { const go = document.getElementById('ptGo'); if (go) go.addEventListener('click', () => setTimeout(() => { shadowPass(); warm(); }, 1600)); } catch (e) {}

  /* revisiones periódicas: lo que aparece después (zonas, mapa nuevo) y si el equipo no alcanza 60 */
  let n0 = -1, acc = 0, fr = 0, low = 0, high = 0;
  setInterval(() => { try { if (ON) { const n = scene.children.length; if (n !== n0) { n0 = n; shadowPass(); } } } catch (e) {} }, 2000);
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      cuts(); fr++; acc += self.HM_RDT || dt;
      if (acc >= 2) {
        const fps = fr / acc; fr = 0; acc = 0; setK();
        if (ON && R.modo === 'auto') {
          if (!R.lento && R.hz >= 55 && fps < 40) { if (++low >= 3) { R.lento = true; low = 0; setK(); } } else low = 0;   // 6 s seguidos bajo 40 → 30 fijos (hasta recargar)
        }
      }
    } catch (e) {}
  };

  self.HM_CELULAR = {
    get on() { return ON; },
    set(v) { ON = !!v; try { localStorage.setItem('hm-celular', ON ? '1' : '0'); } catch (e) {} apply(); },
    cuadros(m) { if (m === 'auto' || m === '60' || m === '30') { R.modo = m; R.lento = false; try { localStorage.setItem('hm-cuadros', m); } catch (e) {} setK(); } },
    info: () => ({ on: ON, k: R.k, hz: R.hz, fpsMax: R.fpsMax, lento: R.lento, pr: renderer.getPixelRatio(), sombrasApagadas: offS.size, compilado: compiled })
  };
})();
} catch (e) { console.error('62-celular', e); }
