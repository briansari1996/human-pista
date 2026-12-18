try {   // HumanCreator HC14 · Compartir en el juego: grabar clips sin interfaz (S2), foto para la portada y la portada de un juego compartido (S1)
const HC14 = (() => {
  const EXP = self.HM_EXPORT || null;
  /* ===================== S1 · si este es un juego compartido: portada, nombre y sin botones del Creator ===================== */
  if (EXP) {
    const st = document.createElement('style'); st.textContent = '#bHmStudio,#stStudio,#bHmStudio2,#bHcEdit,.hm-only-creator{display:none!important}'; document.head.appendChild(st);
    try { if (EXP.n) document.title = EXP.n + ' · Human'; } catch (e) {}
    const ov = document.createElement('div'); ov.id = 'hcPortada';
    ov.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;color:#f1ebe2;font-family:system-ui,sans-serif;background:#0d0b14 center/cover no-repeat';
    if (EXP.img) ov.style.backgroundImage = 'linear-gradient(rgba(13,11,20,.25),rgba(13,11,20,.85)),url(' + EXP.img + ')';
    const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    ov.innerHTML = `<div style="font:600 13px system-ui;letter-spacing:.3em;opacity:.7">HUMAN</div><h1 style="margin:0;font:600 clamp(30px,7vw,56px) 'Cormorant Garamond',Georgia,serif;letter-spacing:.02em">${esc(EXP.n || 'Mi Human')}</h1>
      ${EXP.frase ? `<p style="max-width:520px;margin:0;font:italic 18px Georgia,serif;opacity:.9">${esc(EXP.frase)}</p>` : ''}${EXP.autor ? `<div style="opacity:.65;font-size:13px">hecho por ${esc(EXP.autor)}</div>` : ''}
      <button type="button" style="margin-top:10px;padding:14px 34px;border-radius:999px;border:0;background:#9ffff2;color:#13101f;font:700 17px system-ui;letter-spacing:.06em">▶ JUGAR</button>`;
    ov.querySelector('button').addEventListener('click', () => { ov.style.transition = 'opacity .5s'; ov.style.opacity = '0'; setTimeout(() => ov.remove(), 520); });
    document.body.appendChild(ov);
  }
  /* ===================== S2 · grabar un clip ===================== */
  const R = { on: false, cv: null, g: null, rec: null, chunks: [], t0: 0, dur: 10, fmt: 'v', from: null, dest: null, raf: 0 };
  const FMT = { v: [720, 1280, 'Vertical 9:16'], h: [1280, 720, 'Horizontal 16:9'], c: [1080, 1080, 'Cuadrado'] };
  const HI = { v: [1080, 1920], h: [1920, 1080], c: [1080, 1080] };
  function mime() { for (const m of ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']) try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {} return ''; }
  // copia lo que se acaba de dibujar al lienzo del clip (recortado al formato, sin la interfaz)
  { const r0 = renderer.render.bind(renderer); renderer.render = function (s, c) { const o = r0(s, c); if (R.on && s === scene && !renderer.getRenderTarget()) try { copy(); } catch (e) {} return o; }; }
  function copy() {
    const src = renderer.domElement, W = R.cv.width, H = R.cv.height, sw = src.width, sh = src.height, k = Math.max(W / sw, H / sh) * R.zoom, w = W / k, h = H / k;
    R.g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, W, H);
  }
  // marca en pantalla (no sale en el clip)
  const UI = document.createElement('div'); UI.id = 'hcRec'; UI.hidden = true;
  UI.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);z-index:150;padding:6px 14px;border-radius:999px;background:rgba(13,11,20,.75);color:#fff;font:700 14px system-ui;pointer-events:auto;display:flex;gap:10px;align-items:center';
  document.body.appendChild(UI);
  const CD = document.createElement('div'); CD.style.cssText = 'position:fixed;inset:0;z-index:150;display:none;align-items:center;justify-content:center;font:700 120px system-ui;color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.6);pointer-events:none'; document.body.appendChild(CD);
  const cleanCss = document.createElement('style'); cleanCss.textContent = 'html.hm-clean .hud,html.hm-clean #hcMini,html.hm-clean #zonaBan,html.hm-clean .touch,html.hm-clean #touch,html.hm-clean .joy,html.hm-clean #hmCmp{opacity:0!important;pointer-events:none!important}'; document.head.appendChild(cleanCss);
  function audioDest() { try { const S = HM_HC7.dbg().STORY, AU = S && S.audio(); if (!AU || !AU.ctx || !AU.master) return null; if (!R.dest || R.dest.context !== AU.ctx) R.dest = AU.ctx.createMediaStreamDestination(); try { AU.master.connect(R.dest); } catch (e) {} return R.dest; } catch (e) { return null; } }
  function start(o, from) {
    if (R.on || R.cd) return; if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) { flash('Este navegador no puede grabar video', '#ffb46a'); return; }
    o = o || {}; R.fmt = FMT[o.fmt] ? o.fmt : 'v'; R.dur = Math.max(3, Math.min(120, +o.dur || 10)); R.from = from || null; R.zoom = Math.max(1, Math.min(2, +o.zoom || 1));
    const sz = o.alta ? HI[R.fmt] : FMT[R.fmt]; R.cv = document.createElement('canvas'); R.cv.width = sz[0]; R.cv.height = sz[1]; R.g = R.cv.getContext('2d');
    R.clean = o.limpio !== false; R.snd = o.sonido !== false; R.fps = o.fps === 60 ? 60 : 30; R.alta = !!o.alta;
    let n = o.cuenta === false ? 0 : 3; if (R.clean) document.documentElement.classList.add('hm-clean');
    const go = () => {
      CD.style.display = 'none'; const st = R.cv.captureStream(R.fps), d = R.snd ? audioDest() : null; if (d) for (const t of d.stream.getAudioTracks()) st.addTrack(t);
      const m = mime(); try { R.rec = new MediaRecorder(st, Object.assign(m ? { mimeType: m } : {}, { videoBitsPerSecond: R.alta ? 8e6 : 4e6, audioBitsPerSecond: 128000 })); } catch (e) { R.rec = new MediaRecorder(st); }
      R.chunks = []; R.rec.ondataavailable = e => { if (e.data && e.data.size) R.chunks.push(e.data); }; R.rec.onstop = done; R.rec.start(500); R.on = true; R.t0 = performance.now(); copy(); tickUI();
    };
    if (n > 0) { R.cd = true; CD.style.display = 'flex'; CD.textContent = n; const iv = setInterval(() => { n--; if (n > 0) CD.textContent = n; else { clearInterval(iv); R.cd = false; go(); } }, 1000); } else go();
  }
  function stop() { if (!R.on) return; R.on = false; try { R.rec.stop(); } catch (e) { done(); } }
  function tickUI() {
    if (!R.on) { UI.hidden = true; return; } const t = (performance.now() - R.t0) / 1000; UI.hidden = false;
    UI.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:#ff4a5a;display:inline-block;animation:none"></span> REC ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} / ${R.dur}s <button type="button" style="border:0;border-radius:999px;padding:3px 10px;background:#fff;color:#13101f;font:700 12px system-ui">■ Parar</button>`;
    UI.querySelector('button').onclick = stop; if (t >= R.dur) { stop(); return; } setTimeout(tickUI, 250);
  }
  function done() {
    document.documentElement.classList.remove('hm-clean'); UI.hidden = true;
    const type = (R.rec && R.rec.mimeType) || 'video/webm', blob = new Blob(R.chunks, { type: type.split(';')[0] }), ext = /mp4/.test(type) ? 'mp4' : 'webm';
    const name = 'human-clip-' + { v: 'vertical', h: 'horizontal', c: 'cuadrado' }[R.fmt] + '-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.' + ext;
    if (R.from === 'creator' && CH) { try { CH.postMessage({ type: 'hc14clip', blob, name, mime: blob.type, s: Math.round((performance.now() - R.t0) / 100) / 10 }); flash('🎬 Clip listo: está en el Creator', '#9ffff2'); return; } catch (e) {} }
    save(blob, name);
  }
  async function save(blob, name) {
    try { const d = window.claude && window.claude.use ? await window.claude.use('downloads') : null; if (d) { await d.save({ filename: name, data: blob }); flash('🎬 Clip guardado', '#9ffff2'); return; } } catch (e) { if (e && e.code === 'declined') return; }
    const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); flash('🎬 Clip guardado: ' + name, '#9ffff2');
  }
  /* botón 🎬 en el juego */
  const PAN = document.createElement('div'); PAN.hidden = true;
  PAN.style.cssText = 'position:fixed;right:12px;top:calc(env(safe-area-inset-top,0px) + 120px);z-index:60;width:min(300px,calc(100vw - 24px));padding:12px;border-radius:16px;background:rgba(13,11,20,.92);color:#f1ebe2;font:14px system-ui;box-shadow:0 10px 40px rgba(0,0,0,.5)';
  const O = { fmt: 'v', dur: 15, sonido: true, limpio: true, alta: false };
  function panel() {
    const ch = (k, list) => `<div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px">${list.map(([v, n]) => `<button type="button" data-k="${k}" data-v="${v}" style="padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:${String(O[k]) === String(v) ? '#9ffff2' : 'transparent'};color:${String(O[k]) === String(v) ? '#13101f' : '#f1ebe2'};font:600 12.5px system-ui">${n}</button>`).join('')}</div>`;
    PAN.innerHTML = `<b style="font-size:15px">🎬 Grabar un clip</b><div style="opacity:.7;font-size:12px;margin:2px 0 6px">Solo el juego, sin botones ni textos.</div>
      ${ch('fmt', [['v', '▯ Vertical (Shorts)'], ['h', '▭ Horizontal'], ['c', '□ Cuadrado']])}${ch('dur', [[5, '5 s'], [10, '10 s'], [15, '15 s'], [30, '30 s'], [60, '60 s']])}
      ${ch('sonido', [[true, '🔊 Con sonido'], [false, '🔇 Sin sonido']])}${ch('alta', [[false, 'Normal'], [true, 'Alta calidad']])}
      <div style="display:flex;gap:8px"><button type="button" data-go="1" style="flex:1;padding:10px;border-radius:999px;border:0;background:#ff4a5a;color:#fff;font:700 14px system-ui">⏺ Grabar (3, 2, 1…)</button><button type="button" data-x="1" style="padding:10px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#f1ebe2">✕</button></div>`;
  }
  PAN.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { PAN.hidden = true; return; } if (b.dataset.go) { PAN.hidden = true; start(Object.assign({}, O)); return; }
    const k = b.dataset.k, v = b.dataset.v; O[k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; panel(); });
  document.body.appendChild(PAN);
  try { const tools = document.querySelector('.hud .tools'); if (tools) { const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.id = 'bHcClip'; b.textContent = '🎬 Clip'; b.addEventListener('click', e => { e.stopPropagation(); if (R.on) { stop(); return; } panel(); PAN.hidden = !PAN.hidden; }); tools.appendChild(b); } } catch (e) {}
  addEventListener('keydown', e => { if (e.key === 'F9') { e.preventDefault(); R.on ? stop() : start(Object.assign({}, O)); } });
  /* desde el Creator: grabar y foto para la portada */
  let CH = null;
  try { CH = new BroadcastChannel('hm-studio'); CH.addEventListener('message', e => { const d = e.data || {};
    if (d.type === 'hc14rec') { if (d.stop) stop(); else start(d.o, 'creator'); }
    else if (d.type === 'hc14snap') { try { const cv = document.createElement('canvas'), src = renderer.domElement; renderer.render(scene, camera); const k = Math.min(1, 960 / src.width); cv.width = Math.round(src.width * k); cv.height = Math.round(src.height * k); cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height); CH.postMessage({ type: 'hc14snapR', url: cv.toDataURL('image/jpeg', 0.82) }); } catch (er) {} }
  }); } catch (e) {}
  return { start, stop, R, mime, save };
})();
self.HM_HC14 = HC14;
} catch (e) { console.error('HumanCreator compartir', e); }
