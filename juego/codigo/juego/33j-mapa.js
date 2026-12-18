try {   // HumanCreator HC9 · W12 mapa dentro del juego (pantalla completa + minimapa) con lo descubierto, zonas, misión, personajes, retos y jefes
const HC9 = (() => {
  let PKG = null; try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman') PKG = p; } catch (e) {}
  const H = (PKG && PKG.historia) || {}, CF = Object.assign({ niebla: true, mini: true, npc: true, retos: true, jefes: true, col: true }, H.mapa || {});
  const W = WORLD, R0 = 84, BS = 768, K = BS / (R0 * 2);                      // imagen base: 768 px para 168 m
  const css = document.createElement('style');
  css.textContent = `#hcMap{position:fixed;inset:0;z-index:58;background:#0b0912;display:grid;grid-template-rows:auto 1fr;touch-action:none}#hcMap[hidden]{display:none}
#hcMap .top{display:flex;gap:8px;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 8px;color:#f1ebe2;font:600 14px system-ui,sans-serif;flex-wrap:wrap}#hcMap .top b{font:500 22px "Cormorant Garamond",Georgia,serif;letter-spacing:.08em;flex:1}#hcMap .top button{padding:8px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.07);color:#f1ebe2;font:700 13px system-ui,sans-serif}
#hcMap canvas{width:100%;height:100%;display:block}#hcMap .leg{position:absolute;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);background:rgba(13,11,20,.8);border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:8px 10px;color:#d9cfe6;font:12px system-ui,sans-serif;display:grid;gap:3px;pointer-events:none}
#hcMini{display:block;width:124px;height:124px;margin:8px 0 0 auto;border-radius:50%;border:2px solid rgba(241,235,226,.35);box-shadow:0 4px 18px rgba(0,0,0,.45);pointer-events:auto;cursor:pointer}#hcMini[hidden]{display:none}.touch #hcMini{width:108px;height:108px}`;
  document.head.appendChild(css);
  /* ===== lo descubierto (cuadrícula de 4 m) ===== */
  const N = 42, CS = 4, EXK = 'hm-mapa';
  let EX = new Uint8Array(N * N); try { const s = JSON.parse(localStorage.getItem(EXK) || 'null'); if (s && s.r === (H.reset || 0) && typeof s.e === 'string') { const b = atob(s.e); for (let i = 0; i < Math.min(b.length, EX.length); i++) EX[i] = b.charCodeAt(i); } } catch (e) {}
  let exDirty = false, exT = 0;
  const saveEx = () => { try { let s = ''; for (let i = 0; i < EX.length; i++) s += String.fromCharCode(EX[i]); localStorage.setItem(EXK, JSON.stringify({ r: H.reset || 0, e: btoa(s) })); } catch (e) {} };
  function explore(x, z) { const ci = Math.floor((x + R0) / CS), cj = Math.floor((z + R0) / CS); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { if (a * a + b * b > 10) continue; const i = ci + a, j = cj + b; if (i < 0 || j < 0 || i >= N || j >= N) continue; const k = j * N + i; if (!EX[k]) { EX[k] = 1; exDirty = true; fogDirty = true; } } }
  /* ===== imagen base del mundo (una vez) ===== */
  let BASE = null;
  function buildBase() {
    const c = document.createElement('canvas'); c.width = c.height = BS; const g = c.getContext('2d');
    const w2 = (x, z) => [(x + R0) * K, (z + R0) * K];
    g.fillStyle = '#0d0b14'; g.fillRect(0, 0, BS, BS);
    g.save(); g.beginPath(); g.arc(BS / 2, BS / 2, 80 * K, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#2b3a2e'; g.fillRect(0, 0, BS, BS);
    const TER = (x, z) => { try { return self.HM_TER && HM_TER.on ? HM_TER.TER(x, z) : 0; } catch (e) { return 0; } };
    for (let x = -80; x < 80; x += 2) for (let z = -80; z < 80; z += 2) {
      let wet = false; try { wet = W.inWater(x + 1, z + 1); } catch (e) {}
      const h = TER(x + 1, z + 1);
      if (wet) { g.fillStyle = '#2f5f7a'; g.fillRect(...w2(x, z), 2 * K + 0.5, 2 * K + 0.5); }
      else if (h > 0.1) { g.fillStyle = `rgba(214,200,160,${Math.min(0.55, h * 0.08)})`; g.fillRect(...w2(x, z), 2 * K + 0.5, 2 * K + 0.5); }
    }
    try { const ld = W.litAt; g.globalAlpha = 0.18; for (let x = -80; x < 80; x += 4) for (let z = -80; z < 80; z += 4) if (ld(x, z) > 0.4) { g.fillStyle = '#ffe9a8'; g.fillRect(...w2(x, z), 4 * K, 4 * K); } g.globalAlpha = 1; } catch (e) {}
    for (const b of boxes) {
      if (!b.id || b.inv || b.ter) continue; const w = b.max.x - b.min.x, d = b.max.z - b.min.z; if (w > 60 || d > 60) continue; const h = b.max.y;
      const l = Math.min(1, h / 12); g.fillStyle = `rgb(${Math.round(80 + 110 * l)},${Math.round(76 + 100 * l)},${Math.round(92 + 100 * l)})`;
      const [x0, y0] = w2(b.min.x, b.min.z); g.fillRect(x0, y0, Math.max(1, w * K), Math.max(1, d * K));
    }
    try { for (const Z of HM_ZONAS.list) { g.strokeStyle = '#' + Z.c.toString(16).padStart(6, '0'); g.lineWidth = 2; g.globalAlpha = 0.85; const [x, y] = w2(Z.x, Z.z); g.beginPath(); if (Z.circ) g.arc(x, y, Z.w / 2 * K, 0, Math.PI * 2); else g.rect(x - Z.w / 2 * K, y - Z.d / 2 * K, Z.w * K, Z.d * K); g.stroke(); g.globalAlpha = 0.12; g.fillStyle = g.strokeStyle; g.fill(); g.globalAlpha = 1; } } catch (e) {}
    g.restore();
    g.strokeStyle = 'rgba(241,235,226,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(BS / 2, BS / 2, 80 * K, 0, Math.PI * 2); g.stroke();
    BASE = c;
  }
  /* niebla de lo no descubierto (42×42, se estira suave) */
  const FOG = document.createElement('canvas'); FOG.width = FOG.height = N; let fogDirty = true;
  function buildFog() { const g = FOG.getContext('2d'), im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { im.data[i * 4] = 13; im.data[i * 4 + 1] = 11; im.data[i * 4 + 2] = 20; im.data[i * 4 + 3] = EX[i] ? 0 : 235; } g.putImageData(im, 0, 0); fogDirty = false; }
  /* ===== marcas ===== */
  const PLACES = [['La Grieta', 0, 0, '#ffd27a'], ['Templo', 0, -20.6, '#c9b4ff'], ['Arena del todo', -26, 24, '#ff8a7a']];
  const explored = (x, z) => { if (!CF.niebla) return true; const i = Math.floor((x + R0) / CS), j = Math.floor((z + R0) / CS); return i >= 0 && j >= 0 && i < N && j < N && !!EX[j * N + i]; };
  function marks() {
    const L = [];
    for (const [nn, x, z, c] of PLACES) if (explored(x, z)) L.push({ t: 'lugar', x, z, c, n: nn });
    try { for (const Z of HM_ZONAS.list) if (Z.ver && explored(Z.x, Z.z)) L.push({ t: 'zona', x: Z.x, z: Z.z, n: Z.n, c: '#' + Z.c.toString(16).padStart(6, '0') }); } catch (e) {}
    const c6 = self.HM_HC6, c7 = self.HM_HC7, c8 = self.HM_HC8;
    if (CF.npc && c6) for (const N2 of c6.NPC) { const p = N2.g.position; if (explored(p.x, p.z)) L.push({ t: 'npc', x: p.x, z: p.z, n: N2.nom, c: '#9ffff2' }); }
    if (CF.col && c6) { for (const C of c6.COL) if (C.got) { const p = C.g.position; L.push({ t: 'col', x: p.x, z: p.z, c: '#ffd27a', got: true }); } }
    if (CF.retos && c8) for (const R of c8.RR) if (explored(R.s[0], R.s[1])) { const rc = c8.REC[R.id]; L.push({ t: 'reto', x: R.s[0], z: R.s[1], n: R.name + (rc && rc.medal ? ' ' + { oro: '🥇', plata: '🥈', bronce: '🥉' }[rc.medal] : ''), c: '#9ffff2' }); }
    if (CF.jefes && c7) for (const B of c7.BOSS) if (B.sb && !B.dead && explored(B.sb.pos.x, B.sb.pos.z)) L.push({ t: 'jefe', x: B.sb.pos.x, z: B.sb.pos.z, n: B.name, c: '#c06aff' });
    if (c7) { try { const T = c7.target(); if (T) L.push({ t: 'obj', x: T.x, z: T.z, c: '#ffd27a' }); } catch (e) {} }
    return L;
  }
  function drawMarks(g, w2, s, L, rot) {
    g.textAlign = 'center'; g.font = '600 12px system-ui,sans-serif';
    for (const M of L) {
      const [x, y] = w2(M.x, M.z);
      if (M.t === 'zona') { if (s > 2.2) { g.fillStyle = M.c; g.strokeStyle = 'rgba(13,11,20,.9)'; g.lineWidth = 3; g.strokeText('◇ ' + M.n, x, y); g.fillText('◇ ' + M.n, x, y); } continue; }
      if (M.t === 'lugar') { g.fillStyle = M.c; g.beginPath(); g.arc(x, y, 3, 0, 6.283); g.fill(); if (s > 2.2) { g.strokeStyle = 'rgba(13,11,20,.9)'; g.lineWidth = 3; g.strokeText(M.n, x, y - 7); g.fillText(M.n, x, y - 7); } continue; }
      if (M.t === 'col') { g.fillStyle = M.c; g.globalAlpha = 0.6; g.beginPath(); g.arc(x, y, 3, 0, 6.283); g.fill(); g.globalAlpha = 1; continue; }
      if (M.t === 'obj') { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.strokeStyle = '#ffd27a'; g.lineWidth = 2.5; g.strokeRect(-6, -6, 12, 12); g.restore(); continue; }
      const ic = { npc: '💬', reto: '⚑', jefe: '♛' }[M.t] || '•'; g.font = '15px system-ui'; g.fillStyle = M.c; g.fillText(ic, x, y + 5);
      if (s > 2.6 && M.n) { g.font = '600 11px system-ui,sans-serif'; g.strokeStyle = 'rgba(13,11,20,.9)'; g.lineWidth = 3; g.strokeText(M.n, x, y - 10); g.fillText(M.n, x, y - 10); g.font = '600 12px system-ui,sans-serif'; }
    }
  }
  const arrow = (g, x, y, a, c, r) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.strokeStyle = '#13101f'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.7, r * 0.8); g.lineTo(0, r * 0.4); g.lineTo(-r * 0.7, r * 0.8); g.closePath(); g.fill(); g.stroke(); g.restore(); };
  const wolfP = () => { try { const D = PETS.find(P => P.dog && P.tamed && P.inWorld); return D ? D.pos : null; } catch (e) { return null; } };
  /* ===== pantalla completa ===== */
  const MP = document.createElement('div'); MP.id = 'hcMap'; MP.hidden = true;
  MP.innerHTML = `<div class="top"><b>Mapa</b><button type="button" data-a="yo">⌖ Yo</button><button type="button" data-a="mini"></button><button type="button" data-a="x">✕ Cerrar</button></div><canvas></canvas><div class="leg"><span>▲ tú · <span style="color:#ffb46a">●</span> lobo · <span style="color:#ffd27a">◇</span> misión</span><span>💬 personajes · ⚑ retos · ♛ jefes</span><span id="hcMapC"></span></div>`;
  document.body.appendChild(MP);
  const CV = MP.querySelector('canvas'), VW = { cx: 0, cz: 0, s: 3 }, PT = new Map();
  let miniOn = (() => { try { const v = localStorage.getItem('hm-mini'); return v === null ? CF.mini : v === '1'; } catch (e) { return CF.mini; } })();
  const miniBtn = () => { MP.querySelector('[data-a=mini]').textContent = 'Minimapa: ' + (miniOn ? 'sí' : 'no'); };
  function open() { if (!BASE) buildBase(); if (fogDirty) buildFog(); MP.hidden = false; VW.cx = pl.pos.x; VW.cz = pl.pos.z; const r = MP.getBoundingClientRect(); VW.s = Math.max(2, Math.min(r.width, r.height) / 120); miniBtn(); draw(); }
  function close() { MP.hidden = true; }
  self.HM_MAPA = () => MP.hidden ? open() : close();
  function draw() {
    if (MP.hidden) return; const r = CV.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (CV.width !== Math.round(r.width * dpr)) { CV.width = Math.round(r.width * dpr); CV.height = Math.round(r.height * dpr); }
    const g = CV.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
    const s = VW.s, w2 = (x, z) => [r.width / 2 + (x - VW.cx) * s, r.height / 2 + (z - VW.cz) * s];
    const [ox, oy] = w2(-R0, -R0); g.imageSmoothingEnabled = true; g.drawImage(BASE, ox, oy, R0 * 2 * s, R0 * 2 * s);
    if (CF.niebla) g.drawImage(FOG, ox, oy, N * CS * s, N * CS * s);
    drawMarks(g, w2, s, marks());
    const D = wolfP(); if (D) { const [x, y] = w2(D.x, D.z); g.fillStyle = '#ffb46a'; g.strokeStyle = '#13101f'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5, 0, 6.283); g.fill(); g.stroke(); }
    const [px, py] = w2(pl.pos.x, pl.pos.z); arrow(g, px, py, -(cam.yaw || 0), '#f1ebe2', 9);
    try { const c6 = self.HM_HC6; if (c6) { const G = {}; for (const C of c6.COL) { const k = String(C.o.grp || '').trim(); if (!k) continue; G[k] = G[k] || [0, 0]; G[k][1]++; if (C.got) G[k][0]++; } for (const [k, v] of Object.entries(c6.G.cnt || {})) if (G[k]) G[k][0] = Math.max(G[k][0], v); MP.querySelector('#hcMapC').textContent = Object.entries(G).map(([k, v]) => '★ ' + k + ' ' + v[0] + '/' + v[1]).join(' · '); } } catch (e) {}
  }
  MP.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b) return; e.stopPropagation(); const a = b.dataset.a;
    if (a === 'x') close(); else if (a === 'yo') { VW.cx = pl.pos.x; VW.cz = pl.pos.z; draw(); } else if (a === 'mini') { miniOn = !miniOn; try { localStorage.setItem('hm-mini', miniOn ? '1' : '0'); } catch (_) {} MINI.hidden = !miniOn; miniBtn(); } });
  ['pointerdown', 'touchstart', 'wheel'].forEach(ev => MP.addEventListener(ev, e => e.stopPropagation(), { passive: ev !== 'wheel' }));
  CV.addEventListener('pointerdown', e => { CV.setPointerCapture(e.pointerId); PT.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (PT.size === 2) { const [a, b] = [...PT.values()]; VW.pin = { d: Math.hypot(a.x - b.x, a.y - b.y), s: VW.s }; } });
  CV.addEventListener('pointermove', e => { const p = PT.get(e.pointerId); if (!p) return; if (PT.size === 2 && VW.pin) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...PT.values()]; VW.s = Math.max(1, Math.min(16, VW.pin.s * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(10, VW.pin.d))); draw(); return; }
    VW.cx -= (e.clientX - p.x) / VW.s; VW.cz -= (e.clientY - p.y) / VW.s; p.x = e.clientX; p.y = e.clientY; draw(); });
  const up = e => { PT.delete(e.pointerId); if (PT.size < 2) VW.pin = null; }; CV.addEventListener('pointerup', up); CV.addEventListener('pointercancel', up);
  CV.addEventListener('wheel', e => { e.preventDefault(); VW.s = Math.max(1, Math.min(16, VW.s * Math.exp(-e.deltaY * 0.0015))); draw(); }, { passive: false });
  addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) { e.preventDefault(); self.HM_MAPA(); } else if (e.code === 'Escape' && !MP.hidden) close(); });
  // botón «Mapa» junto a Ajustes
  try { const tools = document.querySelector('.hud .tools'), b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.id = 'bHcMapa'; b.textContent = 'Mapa'; tools.insertBefore(b, document.getElementById('bTune') || null); b.addEventListener('click', e => { e.stopPropagation(); open(); }); } catch (e) {}
  /* ===== minimapa ===== */
  const MINI = document.createElement('canvas'); MINI.id = 'hcMini'; MINI.width = MINI.height = 200; MINI.hidden = !miniOn; MINI.title = 'Abrir el mapa (B)';
  try { (document.querySelector('.hud.tr') || document.body).appendChild(MINI); } catch (e) { document.body.appendChild(MINI); }
  MINI.addEventListener('click', e => { e.stopPropagation(); open(); }); MINI.addEventListener('pointerdown', e => e.stopPropagation());
  let miniT = 0, mk = null, mkT = 0;
  function miniDraw() {
    if (!BASE) buildBase(); if (fogDirty) buildFog();
    const g = MINI.getContext('2d'), S = 200, s = 3.2, yaw = cam.yaw || 0; g.clearRect(0, 0, S, S);
    g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, 6.283); g.clip(); g.fillStyle = '#0d0b14'; g.fillRect(0, 0, S, S);
    g.translate(S / 2, S / 2); g.rotate(yaw); g.translate(-pl.pos.x * s, -pl.pos.z * s);
    g.drawImage(BASE, -R0 * s, -R0 * s, R0 * 2 * s, R0 * 2 * s); if (CF.niebla) g.drawImage(FOG, -R0 * s, -R0 * s, N * CS * s, N * CS * s);
    if ((mkT -= 1) <= 0) { mk = marks(); mkT = 5; }
    for (const M of mk || []) { if (M.t === 'zona' || M.t === 'lugar' || M.t === 'col') continue; const x = M.x * s, y = M.z * s; g.save(); g.translate(x, y); g.rotate(-yaw);
      if (M.t === 'obj') { g.rotate(Math.PI / 4); g.strokeStyle = '#ffd27a'; g.lineWidth = 3; g.strokeRect(-6, -6, 12, 12); } else { g.fillStyle = M.c; g.beginPath(); g.arc(0, 0, M.t === 'jefe' ? 6 : 4.5, 0, 6.283); g.fill(); }
      g.restore(); }
    const D = wolfP(); if (D) { g.fillStyle = '#ffb46a'; g.beginPath(); g.arc(D.x * s, D.z * s, 4.5, 0, 6.283); g.fill(); }
    g.restore();
    // la misión fuera del círculo: flecha en el borde
    try { const T = self.HM_HC7 && HM_HC7.target(); if (T) { const dx = T.x - pl.pos.x, dz = T.z - pl.pos.z, d = Math.hypot(dx, dz) * s; if (d > S / 2 - 10) { const a = Math.atan2(dz, dx) + yaw; g.fillStyle = '#ffd27a'; g.save(); g.translate(S / 2 + Math.cos(a) * (S / 2 - 12), S / 2 + Math.sin(a) * (S / 2 - 12)); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 5); g.lineTo(-6, 5); g.fill(); g.restore(); } } } catch (e) {}
    arrow(g, S / 2, S / 2, 0, '#f1ebe2', 9);
    g.strokeStyle = 'rgba(241,235,226,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1.5, 0, 6.283); g.stroke();
    g.fillStyle = '#ffd27a'; g.font = '700 15px system-ui'; g.textAlign = 'center'; const na = Math.atan2(-Math.cos(yaw), Math.sin(yaw)); g.fillText('N', S / 2 + Math.cos(na) * (S / 2 - 14), S / 2 + Math.sin(na) * (S / 2 - 14) + 5);
  }
  let built = false;
  function tick(dt) {
    let pro = false; try { const p = HM_HC7.dbg().STORY.phase(); pro = p === 'intro' || p === 'pup' || p === 'pupTemple'; } catch (e) {}
    if (pro) { MINI.style.visibility = 'hidden'; return; } MINI.style.visibility = '';
    if (!built) { built = true; setTimeout(buildBase, 2200); }
    exT += dt; if (exT > 0.5) { exT = 0; explore(pl.pos.x, pl.pos.z); if (exDirty && Math.random() < 0.1) { exDirty = false; saveEx(); } }
    if (miniOn && BASE && (miniT += dt) > 0.1) { miniT = 0; miniDraw(); }
    if (!MP.hidden) draw();
  }
  addEventListener('pagehide', saveEx);
  try { const ch = new BroadcastChannel('hm-studio'); ch.addEventListener('message', e => { if ((e.data || {}).type === 'hc6reset') { EX = new Uint8Array(N * N); fogDirty = true; saveEx(); } }); } catch (e) {}
  return { open, close, tick, EX, buildBase, marks, explore, get BASE() { return BASE; } };
})();
const prevF9 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF9) prevF9(dt, now); try { HC9.tick(dt); } catch (e) {} };
self.HM_HC9 = HC9;
} catch (e) { console.error('HumanCreator mapa', e); }
