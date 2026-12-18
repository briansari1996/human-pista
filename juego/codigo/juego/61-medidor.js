try {   // Etapa 0 del plan «Human corra fluido y se vea mejor» (17 dic 2026) · medidor en pantalla
/* Una línea chica arriba al centro con lo que cuesta cada cuadro, para comparar antes y después en el celular:
   fps · cuadros lentos (más de 50 ms) en los últimos 10 s · cpu y dibujo en ms (HM_PERF) · llamadas de dibujo · triángulos · resolución.
   Tocarlo lo achica (solo fps) o lo agranda. En el celular viene encendido; en el PC, apagado.
   Apagar o prender: menú ☰ (63-botones) o ?medidor=0 / ?medidor=1. Se guarda en hm-medidor ('1', 'min' o '0'). */
(() => {
  const KEY = 'hm-medidor';
  const qs = (() => { try { return new URLSearchParams(location.search).get('medidor'); } catch (e) { return null; } })();
  let modo = (() => { try { return localStorage.getItem(KEY); } catch (e) { return null; } })();
  if (qs === '0' || qs === '1') modo = qs;
  if (modo !== '1' && modo !== 'min' && modo !== '0') modo = isTouch ? '1' : '0';
  const css = document.createElement('style');
  css.textContent = '#hmMed{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 6px);z-index:70;padding:4px 9px;border-radius:9px;background:rgba(10,8,16,.62);color:#e8f6ea;font:600 11px/1.25 ui-monospace,Menlo,Consolas,monospace;white-space:nowrap;pointer-events:auto;cursor:pointer;user-select:none;-webkit-user-select:none}' +
    '#hmMed[hidden]{display:none!important}#hmMed b{color:#9dffb0}#hmMed b.m{color:#ffd27a}#hmMed b.b{color:#ff8f8f}html.hm-taller #hmMed{top:calc(env(safe-area-inset-top,0px) + 56px)}';
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'hmMed'; el.title = 'Medidor de fluidez · toca para achicar'; document.body.appendChild(el);
  const M = { fr: 0, t: 0, fps: 0, slow: [], last: '', modo };
  const save = () => { try { localStorage.setItem(KEY, M.modo); } catch (e) {} };
  function show() { el.hidden = M.modo === '0'; M.last = ''; }
  el.addEventListener('click', e => { e.stopPropagation(); M.modo = M.modo === 'min' ? '1' : 'min'; save(); show(); draw(); });
  for (const ev of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  const col = f => f >= 50 ? '' : f >= 28 ? 'm' : 'b';
  function draw() {
    if (M.modo === '0') return;
    const now = performance.now(); while (M.slow.length && now - M.slow[0] > 10000) M.slow.shift();
    let txt;
    if (M.modo === 'min') txt = '<b class="' + col(M.fps) + '">' + M.fps + ' fps</b>';
    else {
      const P = self.HM_PERF || { u: 0, r: 0, n: 0 }, n = Math.max(1, P.n);
      let calls = 0, tris = 0; try { calls = renderer.info.render.calls; tris = renderer.info.render.triangles; } catch (e) {}
      let pr = 1; try { pr = renderer.getPixelRatio(); } catch (e) {}
      const R = self.HM_RAF, cap = R && R.fpsMax ? ' · tope ' + R.fpsMax : '';
      txt = '<b class="' + col(M.fps) + '">' + M.fps + ' fps</b> · lentos ' + M.slow.length + cap +
        '<br>cpu ' + (P.u / n).toFixed(1) + ' · dib ' + (P.r / n).toFixed(1) + ' ms · ' + calls + ' llam · ' + (tris / 1000).toFixed(0) + 'k tri · ' + pr.toFixed(2) + 'x';
    }
    if (txt !== M.last) { M.last = txt; el.innerHTML = txt; }
  }
  show();
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      M.fr++; const rdt = self.HM_RDT || dt; if (rdt > 0.05 && rdt < 0.25) M.slow.push(performance.now());
      const t = performance.now(); if (!M.t) M.t = t;
      if (t - M.t >= 500) { M.fps = Math.round(M.fr * 1000 / (t - M.t)); M.fr = 0; M.t = t; draw(); }
    } catch (e) {}
  };
  self.HM_MEDIDOR = { M, set(m) { if (m === '1' || m === 'min' || m === '0') { M.modo = m; save(); show(); draw(); } } };
})();
} catch (e) { console.error('61-medidor', e); }
