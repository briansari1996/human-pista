try {   // Etapa 2 del plan «Human corra fluido y se vea mejor» (17 dic 2026) · pantalla limpia en el celular
/* Antes había ~35 botones a la vista. Ahora, en táctil:
   · A la vista: Saltar · ✦ Juntos (acción) · 🌬 Aire (habilidad) · ⇄ Cambiar · ☰ (menú y pausa).
   · Aparecen solos cuando sirven: ✋ usar (bUse), 🪝 Gancho (solo si hay dónde engancharse), Esquivar (solo colgado, para recoger la cuerda),
     Embestir (solo con el lobo), el aviso de Enter (bAct) y 🧒🐺 si no está ⇄.
   · El resto (Ajustes, Progreso, Mascotas, 🗺 zonas, 🌦 clima, ⭐ cuaderno) está en el menú ☰, que además pausa el juego.
   · Las herramientas de prueba (🎯 sala, 🎬 Creator y Clip, 🧪 física, barra del laboratorio, 🪂👊⚙, elementos viejos, combo 🐺, combate)
     vuelven todas con «🛠 Modo taller» en el menú ☰.
   No borra ni cambia ningún botón: solo los esconde con CSS mientras html tenga la clase hm-limpio.
   Apagar: menú ☰ → «Pantalla limpia: no», o ?limpio=0. Se guarda en hm-limpio y hm-taller. */
(() => {
  if (!isTouch) return;
  const H = document.documentElement;
  const qs = (() => { try { return new URLSearchParams(location.search).get('limpio'); } catch (e) { return null; } })();
  const L = { on: true, taller: false, open: false };
  try { if (localStorage.getItem('hm-limpio') === '0') L.on = false; L.taller = localStorage.getItem('hm-taller') === '1'; } catch (e) {}
  if (qs === '0') L.on = false; if (qs === '1') L.on = true;
  const OCULTOS = ['#bHit', '#bPet', '#bMed', '#bCtr', '#bFin', '#bHeal', '#bOnda', '#bEmp', '#bCDog', '#bCmd', '#bThrow', '#bSum', '#bLuz', '#bHowl', '#bBite',
    '#bSwap', '.hud.tl .tools', '#bHmStudio2', '#bTune', '#bProg', '#bPets', '#bMoves', '#bHcMis', '#bHcMapa', '#bCombo', '#fisBar', '#fisCfg',
    '#zonaBtn', '#salaBtn', '#fisBtn', '#cliBtn', '#escBtn', '#bPow', '#elBar', '#bElem', '#bDupla', '#bEsp', '#bQuieto', '#labBar', '#labNotes', '#ceBtn', '#bHcClip',
    '#hmCmp', '.thelp', '#hint', '.hud.tl .brand', '#state', '#timer', '#best', '#cmdBar'];
  const S = 'html.hm-limpio:not(.hm-taller) ';
  const css = document.createElement('style');
  css.textContent = OCULTOS.map(s => S + s).join(',') + '{display:none!important}' +
    S + '#bGan.no{display:none!important}' +                                   // gancho: solo cuando hay dónde engancharse (o ya colgado)
    'html.hm-limpio:not(.hm-taller):not(.hm-colgado) #bSlide{display:none!important}' +   // esquivar: solo colgado (mantenido = recoger la cuerda)
    'html.hm-limpio:not(.hm-taller):not(.hm-sincambio) #quienBtn{display:none!important}' +   // 🧒🐺 solo si no está ⇄
    'html.hm-limpio:not(.hm-taller):not(.hm-wolf):not(.hm-lobo) #bDash{display:none!important}' +   // embestir: solo con el lobo
    'html.hm-limpio .hud.tr{margin-top:46px}' +
    '#hmPausa{position:fixed;right:calc(10px + env(safe-area-inset-right,0px));top:calc(8px + env(safe-area-inset-top,0px));z-index:65;width:44px;height:44px;border-radius:12px;border:2px solid rgba(244,237,228,.45);background:rgba(22,20,34,.55);color:#f4ede4;font:700 22px/1 system-ui,sans-serif;display:none;align-items:center;justify-content:center;padding:0;touch-action:manipulation}' +
    'html.hm-limpio #hmPausa{display:flex}' +
    '#hmMenu{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;background:rgba(8,6,14,.62);font:600 15px/1.2 system-ui,sans-serif;color:#f4ede4}#hmMenu[hidden]{display:none!important}' +
    '#hmMenu .c{width:min(330px,calc(100vw - 28px));max-height:calc(100vh - 40px);overflow:auto;padding:16px;border-radius:18px;background:rgba(24,20,36,.96);border:1px solid rgba(242,193,78,.35);display:grid;gap:8px}' +
    '#hmMenu h2{margin:0 0 4px;font-size:18px;color:#f2c14e;text-align:center;letter-spacing:.04em}#hmMenu small{color:rgba(244,237,228,.6);font-weight:500;font-size:12px;margin-top:4px}' +
    '#hmMenu button{all:unset;box-sizing:border-box;cursor:pointer;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);text-align:left}' +
    '#hmMenu button.go{background:#f2c14e;color:#15121c;text-align:center;font-weight:800}#hmMenu .row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}#hmMenu .row button{text-align:center;padding:10px 4px;font-size:13px}' +
    '#hmMenu .op{display:flex;justify-content:space-between;align-items:center}#hmMenu .op b{color:#9dffb0;font-weight:700}';
  document.head.appendChild(css);

  const pb = document.createElement('button'); pb.type = 'button'; pb.id = 'hmPausa'; pb.textContent = '☰'; pb.setAttribute('aria-label', 'Menú y pausa'); document.body.appendChild(pb);
  const mn = document.createElement('div'); mn.id = 'hmMenu'; mn.hidden = true; mn.setAttribute('role', 'dialog'); mn.setAttribute('aria-label', 'Pausa'); document.body.appendChild(mn);
  for (const el of [pb, mn]) for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'touchmove', 'touchend']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });

  const ABRIR = [['Ajustes', '#bTune'], ['Progreso', '#bProg'], ['Mascotas', '#bPets']];
  const IR = [['🗺 Ir a una zona', '#zonaBtn'], ['🌦 Clima y hora', '#cliBtn'], ['⭐ Cuaderno y poderes', '#escBtn']];
  const si = b => b ? 'sí' : 'no';
  function draw() {
    const med = self.HM_MEDIDOR ? HM_MEDIDOR.M.modo : '0', cel = self.HM_CELULAR ? HM_CELULAR.on : false, R = self.HM_RAF;
    const cu = R ? R.modo : 'auto';
    const has = s => !!document.querySelector(s);
    mn.innerHTML = '<div class="c"><h2>Pausa</h2><button type="button" class="go" data-a="seguir">▶ Seguir</button>' +
      '<div class="row">' + ABRIR.filter(a => has(a[1])).map(a => `<button type="button" data-c="${a[1]}">${a[0]}</button>`).join('') + '</div>' +
      IR.filter(a => has(a[1])).map(a => `<button type="button" data-c="${a[1]}">${a[0]}</button>`).join('') +
      '<small>Pantalla y fluidez</small>' +
      `<button type="button" class="op" data-a="limpio"><span>Pantalla limpia</span><b>${si(L.on)}</b></button>` +
      `<button type="button" class="op" data-a="taller"><span>🛠 Modo taller (todos los botones)</span><b>${si(L.taller)}</b></button>` +
      (self.HM_CELULAR ? `<button type="button" class="op" data-a="cel"><span>Modo celular (más fluido)</span><b>${si(cel)}</b></button>` : '') +
      (R ? `<button type="button" class="op" data-a="cuadros"><span>Cuadros por segundo</span><b>${cu === 'auto' ? 'Auto' : cu + ' fijos'}</b></button>` : '') +
      (self.HM_MEDIDOR ? `<button type="button" class="op" data-a="med"><span>Medidor arriba</span><b>${med === '0' ? 'no' : med === 'min' ? 'chico' : 'sí'}</b></button>` : '') +
      '</div>';
  }
  function pausa(v) { L.open = v; mn.hidden = !v; try { if (self.HM_RAF) HM_RAF.pause = v; } catch (e) {} if (v) draw(); }
  pb.addEventListener('click', e => { e.stopPropagation(); pausa(!L.open); });
  mn.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target === mn) { pausa(false); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { const t = document.querySelector(b.dataset.c); pausa(false); if (t) setTimeout(() => { try { t.click(); } catch (er) {} }, 40); return; }
    const a = b.dataset.a;
    if (a === 'seguir') { pausa(false); return; }
    if (a === 'limpio') { L.on = !L.on; try { localStorage.setItem('hm-limpio', L.on ? '1' : '0'); } catch (er) {} cls(); if (!L.on) { pausa(false); return; } }
    if (a === 'taller') { L.taller = !L.taller; try { localStorage.setItem('hm-taller', L.taller ? '1' : '0'); } catch (er) {} cls(); }
    if (a === 'cel' && self.HM_CELULAR) HM_CELULAR.set(!HM_CELULAR.on);
    if (a === 'cuadros' && self.HM_CELULAR) { const m = HM_RAF.modo; HM_CELULAR.cuadros(m === 'auto' ? '60' : m === '60' ? '30' : 'auto'); }
    if (a === 'med' && self.HM_MEDIDOR) { const m = HM_MEDIDOR.M.modo; HM_MEDIDOR.set(m === '1' ? 'min' : m === 'min' ? '0' : '1'); }
    draw();
  });
  addEventListener('keydown', e => { if (L.open && (e.code === 'Escape' || e.code === 'Enter')) { e.stopPropagation(); pausa(false); } }, true);
  document.addEventListener('visibilitychange', () => { try { if (document.hidden && L.on && !L.open && self.HM_RAF) pausa(true); } catch (e) {} });   // al volver de otra app, el juego espera en pausa

  function cls() { H.classList.toggle('hm-limpio', L.on); H.classList.toggle('hm-taller', L.on && L.taller); }
  cls();
  // clases de contexto, cada 0,25 s (no por cuadro)
  setInterval(() => {
    try {
      if (!L.on) return;
      let col = false; try { col = !!(self.HM_GANCHO && HM_GANCHO.G.on); } catch (e) {} H.classList.toggle('hm-colgado', col);
      const c = document.getElementById('bCambio'); let sin = true;
      if (c && !c.hidden) { const cs = getComputedStyle(c); sin = cs.display === 'none' || cs.visibility === 'hidden'; }
      H.classList.toggle('hm-sincambio', sin);
    } catch (e) {}
  }, 250);
  self.HM_LIMPIO = { L, pausa, cls };
})();
} catch (e) { console.error('63-botones', e); }
