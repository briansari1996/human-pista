try {   // Cámara a tu gusto: distancia, altura e inclinación para cada situación (Ajustes → Cámara)
/* updateCameraFor (09) pregunta a self.HM_CAMC(quien, dt) y recibe { d, h, p, fight, fov, follow, orbit, lobo }.
   Niño: reposo, caminar, correr, aire, pelea. Lobo (cuando lo manejas): reposo y correr. Entre una y otra se mezcla según la
   velocidad, sin saltos (09 además suaviza todo). Las distancias del niño crecen solas cuando él crece (fases).
   Estilos listos: Cercana (nueva por defecto), Como antes, Lejana y Baja (cinematográfica). Se guarda en hm-cam. */
const CAMS = (() => {
  const PRE = {
    cercana: { nino: { reposo: [3.4, 1.05, 14], caminar: [3.8, 1.05, 15], correr: [4.8, 1.1, 16], aire: [5.2, 1.1, 18], pelea: [4.6, 1.1, 16] }, lobo: { reposo: [2.6, 0.55, 10], correr: [3.5, 0.6, 12] } },
    antes:   { nino: { reposo: [6.2, 1.55, 18], caminar: [6.6, 1.55, 18], correr: [8.4, 1.55, 18], aire: [8.3, 1.55, 18], pelea: [6.5, 1.55, 18] }, lobo: { reposo: [5.7, 0.8, 18], correr: [7.2, 0.8, 18] } },
    lejana:  { nino: { reposo: [5.0, 1.2, 20], caminar: [5.6, 1.2, 20], correr: [7.0, 1.25, 20], aire: [7.4, 1.25, 22], pelea: [6.0, 1.2, 20] }, lobo: { reposo: [4.0, 0.7, 16], correr: [5.0, 0.75, 16] } },
    baja:    { nino: { reposo: [3.0, 0.85, 6], caminar: [3.4, 0.85, 7], correr: [4.2, 0.9, 8], aire: [4.8, 0.95, 12], pelea: [4.2, 0.9, 8] }, lobo: { reposo: [2.2, 0.4, 4], correr: [3.0, 0.45, 6] } }
  };
  const PRE_N = { cercana: 'Cercana', antes: 'Como antes', lejana: 'Lejana', baja: 'Baja' };
  const NOM = { reposo: 'Reposo', caminar: 'Caminar', correr: 'Correr', aire: 'En el aire', pelea: 'Pelea' };
  const clone = o => JSON.parse(JSON.stringify(o));
  function fresh(k) { return Object.assign({ v: 1, preset: k, fov: 0, follow: 1, orbit: true }, clone(PRE[k])); }
  let C = fresh('cercana');
  try { const j = JSON.parse(localStorage.getItem('hm-cam') || 'null'); if (j && j.v === 1 && j.nino && j.lobo) C = Object.assign(fresh('cercana'), j); } catch (e) {}
  const save = () => { try { localStorage.setItem('hm-cam', JSON.stringify(C)); } catch (e) {} };

  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  let airW = 0;
  const OUT = { d: 4, h: 1, p: 0.3, fight: 4.6, fov: 0, follow: 1, orbit: true, lobo: false };
  function get(who, dt) {
    const lobo = who !== pl, hs = Math.hypot(who.vel.x, who.vel.z);
    airW = lerp(airW, who.ground ? 0 : 1, 1 - Math.exp(-(dt || 0.016) * 5));
    let v, k = 1;
    if (lobo) {
      const L = C.lobo; v = mix(L.reposo, L.correr, smooth(clamp((hs - 0.3) / 5.5, 0, 1)));
      if (airW > 0.01) v = mix(v, [L.correr[0] + 0.4, L.correr[1], L.correr[2] + 6], airW);
    } else {
      const N = C.nino, top = Math.max(4, P.speed * 0.9);
      v = hs < 2.8 ? mix(N.reposo, N.caminar, smooth(clamp((hs - 0.3) / 2.5, 0, 1))) : mix(N.caminar, N.correr, smooth(clamp((hs - 2.8) / (top - 2.8), 0, 1)));
      if (airW > 0.01) v = mix(v, N.aire, airW);
      if (who.guard) v = N.pelea.slice();                                   // en guardia/pelea manda su propio ajuste
      try { if (typeof PH !== 'undefined' && PH.sc) k = clamp(PH.sc / 0.57, 0.8, 2.2); } catch (e) {}   // el niño crece: la cámara también
      OUT.fight = N.pelea[0] * k;
    }
    OUT.d = v[0] * k; OUT.h = v[1] * k; OUT.p = v[2] * Math.PI / 180; OUT.fov = C.fov; OUT.follow = C.follow; OUT.orbit = C.orbit; OUT.lobo = lobo;
    if (lobo) OUT.fight = OUT.d;
    return OUT;
  }
  self.HM_CAMC = get;

  /* ---------- Ajustes → Cámara ---------- */
  let sel = 'nino.reposo';
  const css = document.createElement('style');
  css.textContent = '#camBox{display:grid;gap:10px;margin:10px 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.15)}#camBox .seg{display:flex;flex-wrap:wrap;gap:6px;align-items:center}' +
    '#camBox .seg span{opacity:.8;min-width:48px}#camBox button{padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:inherit;font:inherit;font-size:13px}' +
    '#camBox button.on{border-color:var(--accent,#f2c14e);color:var(--accent,#f2c14e)}#camBox .hint{opacity:.7;font-size:.85em}#camBox input[type=range]{width:100%}';
  document.head.appendChild(css);
  const R = (id, lab, min, max, step, val, fmt) => `<div class="row"><label for="${id}">${lab} <output id="${id}O">${fmt(val)}</output></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  const fm = v => (+v).toFixed(1) + ' m', fa = v => Math.round(v) + '°', fx = v => '×' + (+v).toFixed(2), fd = v => (v > 0 ? '+' : '') + Math.round(v) + '°';
  function ui() {
    const P0 = document.getElementById('panel'); if (!P0) return; let box = document.getElementById('camBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'camBox'; P0.appendChild(box);
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.pre) { C = Object.assign(fresh(b.dataset.pre), { fov: C.fov, follow: C.follow, orbit: C.orbit }); save(); ui(); }
        if (b.dataset.sel) { sel = b.dataset.sel; ui(); }
        if (b.dataset.orb) { C.orbit = b.dataset.orb === '1'; save(); ui(); }
        try { canvas.focus({ preventScroll: true }); } catch (er) {}
      });
      box.addEventListener('input', e => {
        const t = e.target; if (t.type !== 'range') return; const v = +t.value, [g, k] = sel.split('.'), A = C[g][k];
        if (t.id === 'camD') A[0] = v; if (t.id === 'camH') A[1] = v; if (t.id === 'camP') A[2] = v;
        if (t.id === 'camF') C.fov = v; if (t.id === 'camS') C.follow = v;
        C.preset = 'propia'; save();
        const o = document.getElementById(t.id + 'O'); if (o) o.textContent = (t.id === 'camD' || t.id === 'camH' ? fm : t.id === 'camP' ? fa : t.id === 'camF' ? fd : fx)(v);
        const pr = box.querySelectorAll('[data-pre]'); pr.forEach(x => x.classList.remove('on'));
      });
    }
    const [g, k] = sel.split('.'), A = C[g][k];
    const sb = (key, t) => `<button data-sel="${key}" class="${sel === key ? 'on' : ''}">${t}</button>`;
    box.innerHTML = '<div style="font-weight:700">Cámara</div>' +
      '<div class="seg"><span>Estilo</span>' + Object.keys(PRE).map(p => `<button data-pre="${p}" class="${C.preset === p ? 'on' : ''}">${PRE_N[p]}</button>`).join('') + '</div>' +
      '<div class="seg"><span>Niño</span>' + Object.keys(C.nino).map(n => sb('nino.' + n, NOM[n])).join('') + '</div>' +
      '<div class="seg"><span>Lobo</span>' + sb('lobo.reposo', 'Reposo') + sb('lobo.correr', 'Correr') + '</div>' +
      R('camD', 'Distancia · ' + (g === 'lobo' ? 'lobo, ' : '') + NOM[k].toLowerCase(), 1.5, 10, 0.1, A[0], fm) +
      R('camH', 'Altura de la mirada', 0.2, 2.5, 0.05, A[1], fm) +
      R('camP', 'Inclinación (0° de frente, más = desde arriba)', -10, 60, 1, A[2], fa) +
      R('camF', 'Ángulo de visión', -20, 20, 1, C.fov, fd) +
      R('camS', 'Giro automático detrás del personaje', 0, 2, 0.05, C.follow, fx) +
      '<div class="seg"><span>Quieto</span><button data-orb="1" class="' + (C.orbit ? 'on' : '') + '">Gira despacio</button><button data-orb="0" class="' + (!C.orbit ? 'on' : '') + '">Se queda fija</button></div>' +
      '<div class="hint">Elige una situación y mueve las barras; se ve al cerrar el panel. Entre situaciones la cámara se mezcla sola según la velocidad. Las distancias del niño crecen solas cuando él crece.</div>';
  }
  setTimeout(() => { try { ui(); } catch (e) {} }, 500);
  return { get C() { return C; }, PRE, ui, get };
})();
self.HM_CAM = CAMS;
} catch (e) { console.error('Cámara', e); }
