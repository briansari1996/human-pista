try {   // Creator de movimiento (nov 2026): una sola pantalla, encima de la pista, con el juego corriendo
/* Qué hace:
   · Eliges un movimiento (caminar, correr, mortal, muro…), lo ves en vivo en la pista y lo ajustas por partes del cuerpo.
   · Lo que cambias se suma encima del motor del juego (pies anclados, escalones, resortes): no se rompe nada.
   · «Que se mueva solo»: el personaje va y vuelve por la pista caminando, trotando o corriendo mientras editas.
   · Cámara lenta (1×, ½×, ¼×, ⅛×) y una línea de tiempo con los momentos marcados.
   · «Estilo del visor»: suma la cadera y los hombros que se contrarrestan y brazos más amplios (lo del visor del personaje nuevo).
   · Se guarda solo: aquí (localStorage, el mismo paquete del Creator antiguo) y en la nube.
   Datos: pack.anim['nino.<movimiento>'] = { on, dur, loop, mode: 'add', mix, keys: [{ t, p: { junta: valor } }] } (el mismo formato que lee 31). */
if (self.HM_PISTA) (() => {
  const REF = self.HM_PACKREF; if (!REF) return;
  const REST = REF.REST, KEY = 'hm-studio-pack';
  const SL = [
    ['quieto', 'Quieto', 4.2, true], ['caminar', 'Caminar', 1.15, true], ['trotar', 'Trotar', 0.82, true], ['correr', 'Correr', 0.62, true],
    ['aire', 'En el aire', 0.9, false], ['voltereta', 'Mortal', 0.6, false], ['giro', 'Giro', 0.6, false], ['lateral', 'Mortal lateral', 0.6, false],
    ['muro', 'Pared', 0.62, true], ['escalar', 'Trepar', 0.9, true], ['deslizar', 'Barrida', 0.7, true], ['esquivar', 'Rodar', 0.5, false],
    ['impulso', 'Impulso', 0.5, true], ['aterrizar', 'Aterrizaje', 0.45, false]];
  const LOCO = { caminar: 0.34, trotar: 0.62, correr: 1 };
  const DEG = 180 / Math.PI;
  const PARTS = {
    torso: ['Torso', [['spX', 'Inclinar'], ['spY', 'Girar'], ['spZ', 'Ladear']]],
    cabeza: ['Cabeza', [['hdX', 'Arriba / abajo'], ['hdY', 'Girar'], ['hdZ', 'Ladear']]],
    cadera: ['Cadera', [['rootY', 'Altura (cm)', 'm'], ['pelY', 'Girar'], ['pelZ', 'Ladear'], ['rootSx', 'De lado (cm)', 'm']]],
    brazoL: ['Brazo izq.', [['shL', 'Hombro adelante / atrás'], ['szL', 'Abrir'], ['elL', 'Codo'], ['wrL', 'Muñeca'], ['fgL', 'Cerrar mano']]],
    brazoR: ['Brazo der.', [['shR', 'Hombro adelante / atrás'], ['szR', 'Abrir'], ['elR', 'Codo'], ['wrR', 'Muñeca'], ['fgR', 'Cerrar mano']]],
    piernaL: ['Pierna izq.', [['thL', 'Muslo adelante / atrás'], ['knL', 'Rodilla'], ['ftL', 'Tobillo'], ['toL', 'Dedos del pie']]],
    piernaR: ['Pierna der.', [['thR', 'Muslo adelante / atrás'], ['knR', 'Rodilla'], ['ftR', 'Tobillo'], ['toR', 'Dedos del pie']]]
  };
  const MIR = j => /L$/.test(j) ? j.slice(0, -1) + 'R' : /R$/.test(j) ? j.slice(0, -1) + 'L' : null;
  const E = { open: false, slot: 'caminar', part: 'piernaL', key: -1, auto: false, dir: 1, zA: 0, mirror: false, slow: 1, T: 0, dirty: 0, cloud: '', wipe: 0, min: false };
  try { Object.assign(E, JSON.parse(localStorage.getItem('hm-ce') || '{}'), { open: false, auto: false, key: -1, wipe: 0 }); } catch (e) {}
  if (!SL.some(x => x[0] === E.slot)) E.slot = 'caminar';
  const keep = () => { try { localStorage.setItem('hm-ce', JSON.stringify({ slot: E.slot, part: E.part, mirror: E.mirror })); } catch (e) {} };

  /* ---------- paquete ---------- */
  function pack() {
    let p = REF.get();
    if (!p) { p = { app: 'StudioHuman', v: 1, rev: 0, t: 0, look: { nino: { fases: [] }, lobo: { fases: [] } }, anim: {}, golpes: { atk: {}, def: {} } }; REF.set(p); }
    if (!p.anim) p.anim = {};
    if (!REF.on()) REF.setOn(true);
    return p;
  }
  const slotDef = k => SL.find(s => s[0] === k);
  const clip = (mk) => { const P = pack(), id = 'nino.' + E.slot; let C = P.anim[id]; if (!C && mk) { const d = slotDef(E.slot); C = P.anim[id] = { on: true, dur: d[2], loop: d[3], mode: 'add', mix: 1, keys: [] }; } return C || null; };
  const clean = C => { if (!C) return; for (const k of ['_sorted', '_j', '_lu', '_vi', '_pv', '_sc', '_lk']) delete C[k]; };
  const sortK = C => C.keys.sort((a, b) => a.t - b.t);
  function interp(C, u) {                                     // valores del momento u (lineal suave, como el juego)
    const K = C.keys.slice().sort((a, b) => a.t - b.t), out = {}; if (!K.length) return out;
    const J = Array.from(new Set(K.flatMap(k => Object.keys(k.p)))), loop = C.loop !== false;
    let a = null, b = null, ta, tb; for (const k of K) if (k.t <= u) a = k; for (let i = K.length - 1; i >= 0; i--) if (K[i].t > u) b = K[i];
    if (!a) { a = loop ? K[K.length - 1] : K[0]; ta = loop ? a.t - 1 : a.t; } else ta = a.t;
    if (!b) { b = loop ? K[0] : K[K.length - 1]; tb = loop ? b.t + 1 : b.t; } else tb = b.t;
    const x = tb - ta > 1e-6 ? Math.max(0, Math.min(1, (u - ta) / (tb - ta))) : 0, e = x * x * (3 - 2 * x);
    for (const j of J) { const va = a.p[j] !== undefined ? a.p[j] : REST[j] || 0, vb = b.p[j] !== undefined ? b.p[j] : REST[j] || 0; out[j] = va + (vb - va) * e; }
    return out;
  }
  let saveT = 0, cloudT = 0;
  function changed() { const C = clip(false); clean(C); E.dirty = 1; saveT = 0.6; cloudT = 2.5; status('Guardando…'); }
  function saveLocal() {
    const P = pack(); P.rev = (P.rev || 0) + 1; P.t = Date.now(); REF.set(P);
    try { localStorage.setItem(KEY, JSON.stringify(P)); status('Guardado aquí ✓' + (E.cloud ? ' · ' + E.cloud : '')); } catch (e) { status('No se pudo guardar aquí (memoria llena)'); }
  }
  async function saveCloud() {
    try {
      let db = REF.db(); if (!db && window.claude && typeof window.claude.use === 'function') db = await window.claude.use('db');
      if (!db) { E.cloud = 'sin nube'; status('Guardado aquí ✓ · sin nube en este visor'); return; }
      const P = pack(); await db.doc('studio/pack').set({ json: JSON.stringify(P), t: P.t, rev: P.rev, from: 'pista' });
      E.cloud = 'nube ✓'; status('Guardado aquí ✓ · nube ✓');
    } catch (e) { E.cloud = 'nube: error'; status('Guardado aquí ✓ · la nube falló, reintento al próximo cambio'); }
  }

  /* ---------- en vivo: ¿en qué momento del movimiento va? ---------- */
  function liveU() {
    const k = E.slot, s = pl.state, C = clip(false), dur = C ? C.dur : slotDef(k)[2];
    const moving = pl.ground && (s === 'run' || s === 'runcharge');
    if (LOCO[k] !== undefined) return moving ? ((((AN.phase / (Math.PI * 2)) % 1) + 1 + ((C && C.off) || 0)) % 1) : null;
    if (k === 'quieto') return s === 'idle' && pl.ground ? (E.T / dur) % 1 : null;
    if (k === 'aire') return s === 'air' ? Math.min(1, (AN.airT || 0) / dur) : null;
    if (k === 'voltereta') return AN.flipT > 0 ? AN.flipT : null;
    if (k === 'giro') return AN.spinT > 0 ? AN.spinT : AN.trk ? Math.min(1, AN.trk.t / (AN.trk.dur || 0.7)) : null;
    if (k === 'lateral') return AN.sideT > 0 ? AN.sideT : null;
    if (k === 'aterrizar') return pl.ground && (AN.land || 0) > 0.04 ? Math.min(1, 1 - AN.land) : null;
    const on = { muro: s === 'wallrun', escalar: s === 'wallclimb' || s === 'climb' || s === 'wallslide', deslizar: s === 'slide', esquivar: s === 'dodge' || s === 'roll', impulso: s === 'runcharge' || s === 'prejump' || s === 'charge' || s === 'skid' }[k];
    return on ? (E.T / dur) % 1 : null;
  }

  /* ---------- que se mueva solo (va y vuelve por la pista) ---------- */
  const prevIn = self.HM_INPUT;
  self.HM_INPUT = r => {
    r = prevIn ? prevIn(r) : r;
    const on = (E.open && E.auto) || E.extAuto;
    if (!on || !self.HM_LAB || !HM_LAB.S.on) return r;
    if (E.slot === 'deslizar') { if (pl.pos.z > E.zA + 17) E.dir = -1; else if (pl.pos.z < E.zA + 1) E.dir = 1; const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw); return Object.assign({}, r, { x: E.dir * rz, y: E.dir * fz }); }
    if (LOCO[E.slot] === undefined) { const X = E.side || 0; return X ? Object.assign({}, r, { x: X, y: 0 }) : r; }
    if (pl.pos.z > E.zA + 17) E.dir = -1; else if (pl.pos.z < E.zA + 1) E.dir = 1;
    const dx = 0, dz = E.dir, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), m = LOCO[E.slot];
    return Object.assign({}, r, { x: (dx * rx + dz * rz) * m, y: (dx * fx + dz * fz) * m, jump: false });
  };

  /* ---------- estilo del visor: cadera y hombros que se contrarrestan, brazos más amplios ---------- */
  function visorStyle() {
    const C = clip(true), k = E.slot, P = { caminar: [0.12, 0.13, 0.02, 0], trotar: [0.15, 0.15, 0.015, 0.03], correr: [0.18, 0.1, 0.008, 0.06], quieto: [0, 0, 0, 0] }[k]; if (!P) return;
    const [rot, arm, sway, lean] = P; C.keys = [];
    for (let i = 0; i < 8; i++) {
      const t = i / 8, c = Math.cos(Math.PI * 2 * t), s2 = Math.cos(Math.PI * 2 * t - 0.95), R = j => REST[j] || 0;
      C.keys.push({ t, p: { pelY: R('pelY') - c * rot, spY: R('spY') + c * rot * 1.1, hdY: R('hdY') - c * rot * 0.55, pelZ: R('pelZ') + s2 * 0.03, rootSx: R('rootSx') + c * sway,
        shL: R('shL') + c * arm, shR: R('shR') - c * arm, spX: R('spX') + lean } });
    }
    E.key = 0; changed(); draw(); toast('Estilo del visor aplicado a «' + slotDef(k)[1] + '»');
  }

  /* ---------- interfaz ---------- */
  const css = document.createElement('style');
  css.textContent = `
  #ceBtn{position:fixed;right:max(10px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));z-index:60;font:700 14px/1 system-ui,sans-serif;padding:10px 14px;border-radius:12px;border:2px solid #111;background:#ffd54a;color:#111;box-shadow:3px 3px 0 #111}
  #ce{position:fixed;left:50%;transform:translateX(-50%);top:max(8px,env(safe-area-inset-top));width:min(720px,calc(100vw - 16px));max-height:52vh;overflow:auto;z-index:61;background:rgba(14,18,22,.92);color:#f3ece0;border:2px solid #111;border-radius:16px;box-shadow:5px 5px 0 #111;padding:10px 12px;font:14px/1.35 system-ui,sans-serif;touch-action:pan-y}
  #ce[hidden]{display:none} #ce.min .cb{display:none} #ce.min{max-height:none}
  #ce .hd{display:flex;align-items:center;gap:8px;margin-bottom:6px} #ce .hd b{font-size:15px;flex:1}
  #ce .rw{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0} #ce .lb{font-size:12px;opacity:.7;min-width:82px}
  #ce button{font:600 13px/1 system-ui,sans-serif;min-height:34px;padding:0 11px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:transparent;color:inherit}
  #ce button.on{background:#f3ece0;color:#111;border-color:#f3ece0} #ce button.acc{background:#ffd54a;color:#111;border-color:#111} #ce button.warn{background:#ff6a5a;color:#111}
  #ce .tl{position:relative;height:38px;background:rgba(255,255,255,.08);border-radius:10px;margin:8px 0 4px;touch-action:none}
  #ce .tl i{position:absolute;top:6px;width:12px;height:26px;margin-left:-6px;border-radius:4px;background:#ffd54a;border:2px solid #111} #ce .tl i.on{background:#fff;outline:2px solid #ffd54a}
  #ce .tl .ph{position:absolute;top:0;bottom:0;width:2px;background:#5fe3ff;box-shadow:0 0 6px #5fe3ff}
  #ce .sl{display:flex;align-items:center;gap:8px;margin:4px 0} #ce .sl span{min-width:150px;font-size:13px} #ce .sl input{flex:1;accent-color:#ffd54a;height:28px} #ce .sl em{min-width:46px;text-align:right;font-style:normal;font-variant-numeric:tabular-nums}
  #ce .st{font-size:12px;opacity:.8} #ce .nt{font-size:12px;opacity:.75;margin:4px 0}
  @media (max-width:600px){#ce .sl span{min-width:110px} #ce .lb{min-width:100%}}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'ceBtn'; btn.type = 'button'; btn.textContent = '🎬 Creator'; btn.hidden = true; document.body.appendChild(btn);
  const box = document.createElement('div'); box.id = 'ce'; box.hidden = true; document.body.appendChild(box);
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'wheel']) box.addEventListener(ev, e => e.stopPropagation());
  box.addEventListener('keydown', e => e.stopPropagation());
  let stTxt = 'Todo se guarda solo, aquí y en la nube';
  function status(t) { stTxt = t; const el = box.querySelector('.st'); if (el) el.textContent = t; }
  const toastF = typeof flash === 'function' ? flash : null; function toast(t) { try { toastF && toastF(t, '#ffd54a'); } catch (e) {} }

  function draw() {
    const C = clip(false), d = slotDef(E.slot), loco = LOCO[E.slot] !== undefined, K = C ? sortK(C) : [];
    if (E.key >= K.length) E.key = K.length - 1;
    const sel = E.key >= 0 ? K[E.key] : null, ph = typeof PH !== 'undefined' ? PH.i | 0 : 0, P = pack(), phNote = P.anim['nino.' + E.slot + '@' + ph] ? `<p class="nt">Ojo: hay una versión de «${d[1]}» solo para esta fase (hecha en el Creator antiguo) y esa es la que se ve.</p>` : '';
    const sliders = sel ? PARTS[E.part][1].map(([j, n, unit]) => {
      const v = (sel.p[j] !== undefined ? sel.p[j] : REST[j] || 0) - (REST[j] || 0), m = unit === 'm';
      return `<label class="sl"><span>${n}</span><input type="range" data-j="${j}" min="${m ? -0.3 : -1.6}" max="${m ? 0.3 : 1.6}" step="${m ? 0.005 : 0.01}" value="${v}"><em>${m ? Math.round(v * 100) + ' cm' : Math.round(v * DEG) + '°'}</em></label>`; }).join('') : '';
    box.innerHTML = `<div class="hd"><b>🎬 Human Creator · ${d[1]}</b><button type="button" data-a="min">${E.min ? 'Abrir' : 'Achicar'}</button><button type="button" class="acc" data-a="close">▶ Jugar</button></div>
    <div class="cb">
    <div class="rw">${SL.map(s => `<button type="button" data-a="slot" data-v="${s[0]}" class="${s[0] === E.slot ? 'on' : ''}">${s[1]}${P.anim['nino.' + s[0]] ? ' •' : ''}</button>`).join('')}</div>
    <div class="rw"><span class="lb">Ver</span>${loco || E.slot === 'quieto' ? `<button type="button" data-a="auto" class="${E.auto ? 'on' : ''}">${E.slot === 'quieto' ? 'Quedarse quieto' : 'Que se mueva solo'}</button>` : '<span class="nt">Hazlo tú en la pista (salta, corre al muro, barrida…) y ajústalo</span>'}
      ${[1, 0.5, 0.25, 0.125].map(v => `<button type="button" data-a="slow" data-v="${v}" class="${E.slow === v ? 'on' : ''}">${v === 1 ? '1×' : v === 0.5 ? '½×' : v === 0.25 ? '¼×' : '⅛×'}</button>`).join('')}</div>
    <div class="tl" id="ceTl">${K.map((k, i) => `<i data-i="${i}" class="${i === E.key ? 'on' : ''}" style="left:${(k.t * 100).toFixed(2)}%"></i>`).join('')}<div class="ph" id="cePh" style="left:-9px"></div></div>
    <div class="rw"><button type="button" class="acc" data-a="mark">📍 Marcar este momento</button><button type="button" data-a="prev">◀</button><button type="button" data-a="next">▶</button>${sel ? `<button type="button" data-a="del">Borrar momento</button>` : ''}</div>
    ${!K.length ? `<p class="nt">Todavía no tiene ajustes. Toca <b>📍 Marcar este momento</b> cuando veas la pose que quieres cambiar${loco ? ', o prueba <b>✨ Estilo del visor</b>' : ''}.</p>` : sel ? `<p class="nt">Momento ${Math.round(sel.t * 100)}% del movimiento · lo que muevas se suma al movimiento del juego</p>` : ''}
    ${phNote}
    ${sel ? `<div class="rw"><span class="lb">Parte</span>${Object.entries(PARTS).map(([k, [n]]) => `<button type="button" data-a="part" data-v="${k}" class="${k === E.part ? 'on' : ''}">${n}</button>`).join('')}<button type="button" data-a="mirror" class="${E.mirror ? 'on' : ''}">Espejo</button></div>${sliders}<div class="rw"><button type="button" data-a="zero">Volver a 0 esta parte</button></div>` : ''}
    ${C ? `<label class="sl"><span>Intensidad</span><input type="range" data-c="mix" min="0" max="2" step="0.05" value="${C.mix !== undefined ? C.mix : 1}"><em>${Math.round((C.mix !== undefined ? C.mix : 1) * 100)}%</em></label>` : ''}
    <div class="rw">${C ? `<button type="button" data-a="use" class="${C.on !== false ? 'on' : ''}">Usar en el juego</button>` : ''}${loco ? `<button type="button" data-a="visor">✨ Estilo del visor</button>` : ''}${C ? `<button type="button" data-a="wipe" class="${E.wipe ? 'warn' : ''}">${E.wipe ? '¿Seguro? toca otra vez' : 'Borrar ajustes'}</button>` : ''}<button type="button" data-a="old">Creator completo (antiguo)</button></div>
    <p class="st">${stTxt}</p></div>`;
    box.classList.toggle('min', E.min);
  }
  function setOpen(v) {
    E.open = v; box.hidden = !v; btn.hidden = v || !insideLab();
    if (v) { E.zA = pl.pos.z; if (self.HM_LAB) HM_LAB.S.slow = E.slow; draw(); } else { E.auto = false; if (self.HM_LAB) HM_LAB.S.slow = 1; }
  }
  const insideLab = () => !!(self.HM_LAB && HM_LAB.S.on), EMBED = /[?&]embed=1/.test(location.search);
  btn.addEventListener('click', () => { if (self.HM_JUGAR && !EMBED) location.href = 'index.html'; else setOpen(true); });   // jugando solo: vuelve al Creator principal
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) { const mk = e.target.closest('#ceTl i'); if (mk) { E.key = +mk.dataset.i; draw(); } return; }
    const a = b.dataset.a, v = b.dataset.v, C = clip(false);
    if (a !== 'wipe') E.wipe = 0;
    if (a === 'close') return setOpen(false);
    if (a === 'min') E.min = !E.min;
    if (a === 'slot') { E.slot = v; E.key = -1; E.T = 0; if (LOCO[v] === undefined && v !== 'quieto') E.auto = false; keep(); }
    if (a === 'auto') { E.auto = !E.auto; E.zA = pl.pos.z; }
    if (a === 'slow') { E.slow = +v; if (self.HM_LAB) HM_LAB.S.slow = E.slow; }
    if (a === 'part') { E.part = v; keep(); }
    if (a === 'mirror') { E.mirror = !E.mirror; keep(); }
    if (a === 'mark') {
      const u = liveU(), t = u === null ? (E.key >= 0 && C ? Math.min(1, sortK(C)[E.key].t + 0.125) : 0) : Math.round(u * 100) / 100;
      const CC = clip(true), K = sortK(CC), ex = K.findIndex(k => Math.abs(k.t - t) < 0.02);
      if (ex >= 0) E.key = ex; else { CC.keys.push({ t, p: interp(CC, t) }); sortK(CC); E.key = CC.keys.findIndex(k => k.t === t); changed(); }
      if (u === null) toast('No está haciendo «' + slotDef(E.slot)[1] + '» ahora: marqué el momento ' + Math.round(t * 100) + '%');
    }
    if (a === 'prev' && C && C.keys.length) E.key = (E.key - 1 + C.keys.length) % C.keys.length;
    if (a === 'next' && C && C.keys.length) E.key = (E.key + 1) % C.keys.length;
    if (a === 'del' && C && E.key >= 0) { sortK(C).splice(E.key, 1); E.key = Math.min(E.key, C.keys.length - 1); if (!C.keys.length) delete pack().anim['nino.' + E.slot]; changed(); }
    if (a === 'zero' && C && E.key >= 0) { const k = sortK(C)[E.key]; for (const [j] of PARTS[E.part][1]) { k.p[j] = REST[j] || 0; if (E.mirror && MIR(j)) k.p[MIR(j)] = REST[MIR(j)] || 0; } changed(); }
    if (a === 'use' && C) { C.on = C.on === false; changed(); }
    if (a === 'visor') visorStyle();
    if (a === 'wipe' && C) { if (E.wipe) { delete pack().anim['nino.' + E.slot]; E.key = -1; E.wipe = 0; changed(); } else E.wipe = 1; }
    if (a === 'old') { try { saveLocal(); } catch (e) {} location.href = 'creator-antiguo.html'; return; }
    draw();
  });
  box.addEventListener('input', e => {
    const el = e.target, C = clip(false); if (!C) return;
    if (el.dataset.c === 'mix') { C.mix = +el.value; el.nextElementSibling.textContent = Math.round(C.mix * 100) + '%'; changed(); return; }
    const j = el.dataset.j; if (!j || E.key < 0) return;
    const k = sortK(C)[E.key], v = +el.value, m = j === 'rootY' || j === 'rootSx';
    k.p[j] = (REST[j] || 0) + v;
    if (E.mirror && MIR(j)) { const o = MIR(j), sgn = /^sz|^rootSx/.test(j) ? -1 : 1; k.p[o] = (REST[o] || 0) + v * sgn; }
    el.nextElementSibling.textContent = m ? Math.round(v * 100) + ' cm' : Math.round(v * DEG) + '°';
    changed();
  });
  box.addEventListener('change', () => draw());

  /* ---------- cada cuadro ---------- */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      btn.hidden = E.open || !insideLab() || EMBED;
      E.T += dt * (self.HM_LAB ? HM_LAB.S.slow : 1);
      if (!E.open) return;
      const u = liveU(), phEl = document.getElementById('cePh'); if (phEl) { phEl.style.left = u === null ? '-9px' : (u * 100).toFixed(2) + '%'; phEl.style.opacity = u === null ? 0 : 1; }
      if (saveT > 0) { saveT -= dt; if (saveT <= 0) saveLocal(); }
      if (cloudT > 0) { cloudT -= dt; if (cloudT <= 0) saveCloud(); }
    } catch (e) {}
  };
  addEventListener('pagehide', () => { if (E.dirty) { try { saveLocal(); } catch (e) {} } });
  if (!self.HM_JUGAR) { document.title = 'Human · Creator'; const t0 = performance.now(); const w = () => { if (insideLab()) setOpen(true); else if (performance.now() - t0 < 8000) setTimeout(w, 300); }; setTimeout(w, 900); }
  self.HM_CE = { E, draw, setOpen };
  /* ---------- para el Creator principal (index.html), que tiene esta pista adentro ---------- */
  const JN = () => [pelvis, spine, spine2, chest, neck, head, armL.clav, armL.sh, armL.el, armL.wr, armL.fg, armR.clav, armR.sh, armR.el, armR.wr, armR.fg, legL.hip, legL.kn, legL.an, legL.toe, legR.hip, legR.kn, legR.an, legR.toe];
  // hacer solo el movimiento elegido (para grabar su forma original): salta, mortal, mortal lateral, barrida, rodar
  const ACT = { t: 0, step: 0 };
  const DOES = { quieto: 1, caminar: 1, trotar: 1, correr: 1, aire: 1, aterrizar: 1, voltereta: 1, lateral: 1, deslizar: 1, esquivar: 1 };
  function actTick(dt) {
    if (!E.extAuto || !insideLab()) return; const k = E.slot; ACT.t += dt;
    if (k === 'aire' || k === 'aterrizar') { if (pl.ground && ACT.t > 1.7) { edge.jump = true; ACT.t = 0; } }
    else if (k === 'voltereta' || k === 'lateral') {
      if (ACT.step === 0 && pl.ground && ACT.t > 1.9) { edge.jump = true; ACT.step = 1; ACT.t = 0; }
      else if (ACT.step === 1 && !pl.ground && ACT.t > 0.22) { E.side = k === 'lateral' ? 1 : 0; edge.jump = true; ACT.step = 2; ACT.t = 0; }
      else if (ACT.step === 2 && (pl.ground || ACT.t > 2)) { E.side = 0; ACT.step = 0; ACT.t = 0; }
    }
    else if (k === 'deslizar') { if (pl.ground && pl.state === 'run' && Math.hypot(pl.vel.x, pl.vel.z) > 3 && ACT.t > 1.4) { edge.slide = true; ACT.t = 0; } }
    else if (k === 'esquivar') { if (pl.ground && ACT.t > 1.6) { edge.slide = true; ACT.t = 0; } }
  }
  { const pf = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (pf) pf(dt, now); try { actTick(dt); } catch (e) {} }; }
  self.HM_CEAPI = {
    does: k => !!DOES[k],
    ready: () => insideLab(),
    setSlot: k => { if (slotDef(k)) { E.slot = k; E.T = 0; } },
    setAuto: on => { E.extAuto = !!on; E.zA = pl.pos.z; self.HM_FIS_PAUSE = !!on; },   // grabando la forma original: sin físicas
    setSlow: v => { if (self.HM_LAB) HM_LAB.S.slow = v; },
    liveU: () => liveU(),
    state: () => pl.state,
    REST: () => REST,
    capture: () => ({ r: [root.rotation.x, root.rotation.y, root.rotation.z].concat(...JN().map(j => [j.rotation.x, j.rotation.y, j.rotation.z])), rp: [root.position.x, root.position.y, root.position.z], s: model.scale.x }),
    setAnim: json => { const P = pack(); P.anim = JSON.parse(json); E.dirty = 0; },
    home: () => { try { HM_LAB.enter(); } catch (e) {} }
  };
  if (EMBED) self.HM_NOLIVE = true;
  if (EMBED) { const st = document.createElement('style'); st.textContent = '#ceBtn,#labBar,#labNotes,[id^="ed"],.hud,.thelp,#stIntro,#panel{display:none!important}#touch{zoom:.85}'; document.head.appendChild(st); }
})();
} catch (e) { console.error('Creator de movimiento', e); }
