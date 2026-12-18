try {   // HumanCreator HC8 · Probar y jugar: retos de parkour con fantasma, estadísticas de prueba, clima que se siente, botones táctiles y mando a tu gusto
/* · historia.retos [{id, n, s:[x,z], a:[[x,y,z]…], m:[x,z], oro, plata, bronce}] → localStorage 'hm-reto' {id:{best, medal, gh:[x,y,z …]}}
   · Estadísticas en localStorage 'hm-stats' {c: caídas, g: golpes, d: desmayos (listas [x,z]), zt: segundos por zona, r: intentos de retos, t}: las lee el Creator.
   · Clima que se siente (Visual): visual.resbala (nieve), visual.antorchas (la lluvia las apaga), visual.noche (sombras de noche).
   · Botones táctiles: localStorage 'hm-touch' {id: {x, y, s, o}} · Mando: localStorage 'hm-pad' (acción → botón físico). */
const HC8 = (() => {
  let PKG = null; try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman') PKG = p; } catch (e) {}
  const H = (PKG && PKG.historia) || {}, n = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const fx = (t, c) => { try { flash(t, c || '#ffd27a'); } catch (e) {} };
  const ST = () => { try { return HM_HC7.dbg().STORY; } catch (e) { return null; } };
  const bell = (f, v, d) => { try { ST().fx().bell(f, v || 0.05, d); } catch (e) {} };
  const burst = (x, y, z, c, k, s) => { try { ST().fx().burst(x, y, z, c, k || 14, s || 0.8); } catch (e) {} };
  const PRO = () => { try { const p = ST().phase(); return p === 'intro' || p === 'pup' || p === 'pupTemple'; } catch (e) { return false; } };
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const css = document.createElement('style');
  css.textContent = `#hcRT{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 12px);z-index:12;text-align:center;pointer-events:none;color:#f1ebe2;text-shadow:0 2px 10px #000}#hcRT[hidden]{display:none}#hcRT b{display:block;font:800 40px/1 var(--f-mono,monospace)}#hcRT small{font:700 12px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#ffd27a}
#hcRT .md{font:600 12.5px system-ui,sans-serif;color:#d9cfe6;margin-top:3px}#hcRCnt{position:fixed;inset:0;z-index:13;display:grid;place-items:center;pointer-events:none;font:800 min(28vw,180px)/1 var(--f-display,system-ui);color:#ffd27a;text-shadow:0 6px 30px rgba(0,0,0,.6)}#hcRCnt[hidden]{display:none}
#hcRX{position:fixed;right:calc(12px + env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 12px);z-index:13;padding:8px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(13,11,20,.7);color:#f1ebe2;font:700 13px system-ui,sans-serif}#hcRX[hidden]{display:none}
#hcRF{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:rgba(6,4,12,.55)}#hcRF[hidden]{display:none}#hcRF .bx{background:rgba(13,11,20,.94);border:1px solid rgba(255,210,122,.4);border-radius:18px;padding:18px 22px;text-align:center;color:#f1ebe2;min-width:min(340px,86vw)}#hcRF .med{font-size:64px;line-height:1.1}#hcRF b{display:block;font:800 34px var(--f-mono,monospace)}#hcRF p{margin:6px 0 12px;color:#d9cfe6;font:14px system-ui,sans-serif}#hcRF button{margin:4px;padding:9px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#f1ebe2;font:700 14px system-ui,sans-serif}
html.hcTedit #touch{display:block!important}html.hcTedit #touch .tbtn{outline:2px dashed rgba(159,255,242,.8);outline-offset:3px}html.hcTedit #touch .tbtn.hcSel{outline:3px solid #ffd27a}
#hcTE{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 10px);z-index:70;background:rgba(13,11,20,.94);border:1px solid rgba(159,255,242,.5);border-radius:14px;padding:8px 10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;max-width:94vw;color:#f1ebe2;font:600 13px system-ui,sans-serif}#hcTE[hidden]{display:none}#hcTE button{padding:7px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.07);color:#f1ebe2;font:700 13px system-ui,sans-serif}#hcTE .ok{border-color:#9ffff2;color:#9ffff2}
#hcPad .pr{display:flex;align-items:center;gap:8px;font-size:13px}#hcPad .pr span{flex:1}#hcPad .pr button{min-width:74px}#hcPad .pr button.wait{border-color:#ffd27a;color:#ffd27a}`;
  document.head.appendChild(css);
  const mk = (tag, id, html, hidden) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; if (hidden !== false) e.hidden = true; document.body.appendChild(e); return e; };

  /* ===================== T1 · retos de parkour ===================== */
  const RETOS = Array.isArray(H.retos) ? H.retos.filter(r => r && r.id && Array.isArray(r.s) && Array.isArray(r.a)).slice(0, 20) : [];
  const REC = lsGet('hm-reto', {});
  const MED = [['oro', '🥇', 'Oro'], ['plata', '🥈', 'Plata'], ['bronce', '🥉', 'Bronce']];
  const medalOf = (R, t) => { for (const [k, i, nn] of MED) if (R[k] > 0 && t <= R[k]) return k; return ''; };
  const fmtT = t => { const m = Math.floor(t / 60), s = t - m * 60; return (m ? m + ':' + String(Math.floor(s)).padStart(2, '0') : Math.floor(s)) + '.' + String(Math.floor((s % 1) * 100)).padStart(2, '0'); };
  const TER = (x, z) => { try { return self.HM_TER && HM_TER.on ? HM_TER.TER(x, z) : 0; } catch (e) { return 0; } };
  const RT = mk('div', 'hcRT', '<small></small><b>0.00</b><div class="md"></div>'), CNT = mk('div', 'hcRCnt'), RX = mk('button', 'hcRX', '✕ Abandonar'), RF = mk('div', 'hcRF', '<div class="bx"><div class="med"></div><small style="letter-spacing:.14em;color:#ffd27a;font:700 12px system-ui"></small><b></b><p></p><button type="button" data-a="otra">↻ Otra vez</button><button type="button" data-a="ok">Seguir</button></div>');
  RX.type = 'button';
  const RR = [];
  const ringGeo = new THREE.TorusGeometry(1.25, 0.09, 8, 36), padGeo = (() => { const g = new THREE.RingGeometry(1.0, 1.35, 40); g.rotateX(-Math.PI / 2); return g; })();
  const textTex = (t, c) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d'); g.font = '800 46px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = 'rgba(13,11,20,.85)'; g.strokeText(t, 128, 48); g.fillStyle = c; g.fillText(t, 128, 48); const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; return tx; };
  const sprite = (t, c, x, y, z, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(t, c), transparent: true, depthWrite: false })); sp.scale.set(2.4 * (s || 1), 0.9 * (s || 1), 1); sp.position.set(x, y, z); scene.add(sp); return sp; };
  for (const R0 of RETOS) {
    const R = { o: R0, id: R0.id, name: String(R0.n || 'Reto').slice(0, 30), s: [n(R0.s[0], 0, -80, 80), n(R0.s[1], 0, -80, 80)], m: Array.isArray(R0.m) ? [n(R0.m[0], 0, -80, 80), n(R0.m[1], 0, -80, 80)] : null, a: R0.a.filter(p => Array.isArray(p)).slice(0, 40).map(p => [n(p[0], 0, -80, 80), n(p[1], 1.6, 0.3, 30), n(p[2], 0, -80, 80)]) };
    for (const k of ['oro', 'plata', 'bronce']) R[k] = n(R0[k], 0, 0, 3600);
    const sy = TER(R.s[0], R.s[1]);
    R.pad = new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({ color: 0x9ffff2, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); R.pad.position.set(R.s[0], sy + 0.06, R.s[1]); scene.add(R.pad);
    const rec = REC[R.id]; R.tag = sprite('⚑ ' + R.name, '#9ffff2', R.s[0], sy + 2.6, R.s[1]); R.tag2 = sprite(rec && rec.best ? (rec.medal ? MED.find(m => m[0] === rec.medal)[1] + ' ' : '') + fmtT(rec.best) : 'Reto', '#ffd27a', R.s[0], sy + 1.9, R.s[1], 0.7);
    R.rings = R.a.map((p, i) => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.25, depthWrite: false })); m.position.set(p[0], p[1] + TER(p[0], p[2]), p[2]); const nx = (R.a[i + 1] || R.m && [R.m[0], 0, R.m[1]] || p); m.lookAt(nx[0], m.position.y, nx[2]); scene.add(m); return m; });
    if (R.m) { const my = TER(R.m[0], R.m[1]); R.goal = new THREE.Group(); R.goal.position.set(R.m[0], my, R.m[1]); scene.add(R.goal); const pm = new THREE.MeshBasicMaterial({ color: 0xfff3c4 }); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 8), pm); p.position.set(s * 1.3, 1.5, 0); R.goal.add(p); } const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 0.08), new THREE.MeshBasicMaterial({ map: textTex('META', '#13101f'), color: 0xffd27a })); bar.position.y = 3; R.goal.add(bar); R.goal.visible = false; }
    RR.push(R);
  }
  // fantasma: un niño de luz que repite tu mejor intento
  const GH = (() => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x9ffff2, transparent: true, opacity: 0.35, depthWrite: false }); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.7, 4, 10), m); b.position.y = 0.62; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), m); h.position.y = 1.35; g.add(h); g.visible = false; scene.add(g); return g; })();
  const RUN = { R: null, st: '', t: 0, cnt: 0, i: 0, rec: [], recT: 0, gh: null, cool: 0, lastPad: null };
  function setRingLook(R, next) { R.rings.forEach((m, i) => { m.material.opacity = i < next ? 0.08 : i === next ? 0.95 : 0.3; m.material.color.setHex(i === next ? 0xffd27a : 0xc9b4ff); m.scale.setScalar(i === next ? 1.15 : 1); }); if (R.goal) R.goal.visible = RUN.R === R && next >= R.rings.length; }
  function startCount(R) { RUN.pp = null; RUN.R = R; RUN.st = 'count'; RUN.cnt = 3.2; RUN.i = 0; RUN.t = 0; RUN.rec = []; RUN.recT = 0; const rc = REC[R.id]; RUN.gh = rc && Array.isArray(rc.gh) && rc.gh.length > 6 ? rc.gh : null;
    setRingLook(R, 0); RT.hidden = false; RT.querySelector('small').textContent = R.name; RT.querySelector('b').textContent = '0.00'; RT.querySelector('.md').textContent = MED.filter(m => R[m[0]] > 0).map(m => m[1] + ' ' + fmtT(R[m[0]])).join('  '); RX.hidden = false; stat('ri', R.id); }
  function stopRun(msg) { const R = RUN.R; RUN.R = null; RUN.st = ''; RT.hidden = true; CNT.hidden = true; RX.hidden = true; GH.visible = false; if (R) { setRingLook(R, -1); R.rings.forEach(m => { m.material.opacity = 0.25; m.scale.setScalar(1); }); if (R.goal) R.goal.visible = false; } RUN.cool = 2.5; if (msg) fx(msg, '#c9b4ff'); }
  RX.addEventListener('click', e => { e.stopPropagation(); stopRun('Reto abandonado'); });
  ['pointerdown', 'touchstart'].forEach(ev => { RX.addEventListener(ev, e => e.stopPropagation()); RF.addEventListener(ev, e => e.stopPropagation()); });
  function finish() {
    const R = RUN.R, t = RUN.t, med = medalOf(R, t), rc = REC[R.id] || {}, better = !rc.best || t < rc.best;
    if (better) { rc.best = Math.round(t * 100) / 100; rc.gh = RUN.rec; } if (med && (!rc.medal || MED.findIndex(m => m[0] === med) < MED.findIndex(m => m[0] === rc.medal))) rc.medal = med;
    REC[R.id] = rc; lsSet('hm-reto', REC); stat('rf', R.id);
    try { R.tag2.material.map = textTex((rc.medal ? MED.find(m => m[0] === rc.medal)[1] + ' ' : '') + fmtT(rc.best), '#ffd27a'); } catch (e) {}
    RF.querySelector('.med').textContent = med ? MED.find(m => m[0] === med)[1] : '⚑'; RF.querySelector('small').textContent = R.name.toUpperCase(); RF.querySelector('b').textContent = fmtT(t);
    const nextM = MED.slice().reverse().find(m => R[m[0]] > 0 && t > R[m[0]]) && MED.find(m => R[m[0]] > 0 && t > R[m[0]] && (!med || MED.findIndex(q => q[0] === m[0]) < MED.findIndex(q => q[0] === med)));
    RF.querySelector('p').innerHTML = (better ? '¡Tu mejor tiempo!' : 'Tu mejor: ' + fmtT(rc.best)) + (med ? ' · Medalla de ' + MED.find(m => m[0] === med)[2].toLowerCase() : '') + (nextM && R[nextM[0]] ? '<br>' + nextM[1] + ' ' + nextM[2] + ' en ' + fmtT(R[nextM[0]]) + ' (te faltan ' + (t - R[nextM[0]]).toFixed(2) + ' s)' : '');
    RF.hidden = false; RF._R = R; bell(784, 0.07); bell(988, 0.06, 0.12); if (med === 'oro') { bell(1318, 0.06, 0.25); burst(pl.pos.x, pl.pos.y + 1, pl.pos.z, 0xffd27a, 50, 1.8); }
    if (med) try { addXP(med === 'oro' ? 120 : med === 'plata' ? 70 : 40); } catch (e) {}
    stopRun(); RUN.cool = 3;
  }
  RF.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b) return; e.stopPropagation(); RF.hidden = true; const R = RF._R; if (b.dataset.a === 'otra' && R) { pl.pos.set(R.s[0], TER(R.s[0], R.s[1]) + 0.1, R.s[1]); pl.vel.set(0, 0, 0); startCount(R); } });
  function retoTick(dt, now) {
    for (const R of RR) { R.pad.material.opacity = 0.55 + 0.35 * Math.sin(now * 3); const near = Math.hypot(pl.pos.x - R.s[0], pl.pos.z - R.s[1]) < 26; R.tag.visible = R.tag2.visible = near; if (!RUN.R) R.rings.forEach(m => { m.visible = near; }); else if (RUN.R !== R) R.rings.forEach(m => { m.visible = false; }); else R.rings.forEach(m => { m.visible = true; }); R.rings.forEach((m, i) => { if (m.visible) m.rotation.z += dt * (RUN.R === R && i === RUN.i ? 1.5 : 0.3); }); }
    if (RUN.cool > 0) RUN.cool -= dt;
    const p = pl.pos;
    if (!RUN.R) {
      if (RUN.cool > 0 || PRO() || !RF.hidden) return;
      for (const R of RR) if (Math.hypot(p.x - R.s[0], p.z - R.s[1]) < 1.3 && Math.abs(p.y - TER(R.s[0], R.s[1])) < 1.5 && (R.rings.length || R.goal)) { startCount(R); break; }
      return;
    }
    const R = RUN.R;
    if (RUN.st === 'count') {
      const c0 = Math.ceil(RUN.cnt); RUN.cnt -= dt; const c1 = Math.ceil(RUN.cnt);
      if (Math.hypot(p.x - R.s[0], p.z - R.s[1]) > 2.2) { RUN.cnt = 3.2; CNT.hidden = true; stopRun('Quédate en la salida para empezar'); return; }
      CNT.hidden = false; CNT.textContent = c1 > 0 ? String(c1) : '¡YA!'; if (c1 !== c0) bell(c1 > 0 ? 523 : 1046, 0.06);
      if (RUN.cnt <= 0) { RUN.st = 'run'; setTimeout(() => { if (RUN.st === 'run') CNT.hidden = true; }, 600); }
      return;
    }
    RUN.t += dt; RT.querySelector('b').textContent = fmtT(RUN.t);
    RUN.recT += dt; if (RUN.recT >= 0.1) { RUN.recT = 0; if (RUN.rec.length < 9000) RUN.rec.push(Math.round(p.x * 10), Math.round(p.y * 10), Math.round(p.z * 10)); }
    if (RUN.gh) { const k = RUN.t / 0.1, i = Math.floor(k), f = k - i, G = RUN.gh, L = G.length / 3; if (i + 1 < L) { GH.visible = true; GH.position.set((G[i * 3] + (G[i * 3 + 3] - G[i * 3]) * f) / 10, (G[i * 3 + 1] + (G[i * 3 + 4] - G[i * 3 + 1]) * f) / 10, (G[i * 3 + 2] + (G[i * 3 + 5] - G[i * 3 + 2]) * f) / 10); GH.rotation.y = Math.atan2(G[i * 3 + 3] - G[i * 3], G[i * 3 + 5] - G[i * 3 + 2]); } else GH.visible = false; }
    const cur = new THREE.Vector3(p.x, p.y + 0.8, p.z), prv = RUN.pp || cur.clone(); RUN.pp = cur.clone();
    const segD = c => { const d = cur.clone().sub(prv), L2 = d.lengthSq(); const u = L2 > 1e-6 ? Math.max(0, Math.min(1, c.clone().sub(prv).dot(d) / L2)) : 0; return prv.clone().addScaledVector(d, u).distanceTo(c); };   // todo el tramo del cuadro: no se escapa a pocos cuadros por segundo
    if (RUN.i < R.rings.length) { const m = R.rings[RUN.i]; if (segD(m.position) < 1.55) { RUN.i++; setRingLook(R, RUN.i); bell(880 + RUN.i * 40, 0.05); burst(m.position.x, m.position.y, m.position.z, 0xffd27a, 12, 0.7); if (RUN.i >= R.rings.length && !R.goal) finish(); } }
    else if (R.goal && segD(new THREE.Vector3(R.m[0], p.y + 0.8, R.m[1])) < 1.8) finish();
    const tg = RUN.i < R.rings.length ? R.rings[RUN.i].position : R.goal ? R.goal.position : null;
    if (RUN.R && ((tg && Math.hypot(p.x - tg.x, p.z - tg.z) > 70) || RUN.t > 600)) stopRun('Te alejaste del reto');
  }

  /* ===================== T2 · estadísticas de prueba ===================== */
  let STAT = lsGet('hm-stats', null); if (!STAT || STAT.v !== 1) STAT = { v: 1, c: [], g: [], d: [], zt: {}, r: {}, t: 0 };
  let sDirty = false, sSave = 0;
  const push = (L, x, z) => { L.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]); if (L.length > 1500) L.splice(0, L.length - 1500); sDirty = true; };
  function stat(k, id) { const r = STAT.r[id] || (STAT.r[id] = { i: 0, f: 0 }); if (k === 'ri') r.i++; else r.f++; sDirty = true; }
  const SS = { gr: true, vy: 0, hurt: 0, faint: 0 };
  function statTick(dt) {
    if (PRO()) return; STAT.t += dt;
    if (!SS.gr && pl.ground && SS.vy < -13) push(STAT.c, pl.pos.x, pl.pos.z);
    SS.gr = pl.ground; if (!pl.ground) SS.vy = pl.vel.y; else SS.vy = 0;
    try { const S = ST().st(); if (S.hurt > SS.hurt + 0.5) push(STAT.g, pl.pos.x, pl.pos.z); SS.hurt = S.hurt || 0; if (S.faint > 0 && SS.faint <= 0) push(STAT.d, pl.pos.x, pl.pos.z); SS.faint = S.faint || 0; } catch (e) {}
    try { const Z = HM_ZONAS.at(pl.pos.x, pl.pos.z), k = Z ? (Z.id || Z.n) : '_fuera'; STAT.zt[k] = (STAT.zt[k] || 0) + dt; sDirty = true; } catch (e) {}
    sSave += dt; if (sSave > 4 && sDirty) { sSave = 0; sDirty = false; lsSet('hm-stats', STAT); }
  }
  addEventListener('pagehide', () => lsSet('hm-stats', STAT));

  /* ===================== T4 · clima que se siente ===================== */
  const V = () => (self.HM_V15 && HM_V15.V) || {};
  const prevV = new THREE.Vector3(); let hadPrev = false;
  const VV = typeof HM_VIVO === 'object' ? HM_VIVO : null;
  const roofed = (x, z, y) => boxes.some(b => b.id && b.min.y > y + 1.2 && b.min.y < y + 7 && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z);
  if (VV) for (const L of VV.lights) { L.roof = roofed(L.x, L.z, L.top || 0); L.wet = 0; try { L.pl = HM_PROPS.lights.find(q => Math.abs(q.x - L.x) < 0.01 && Math.abs(q.z - L.z) < 0.01); if (L.pl) L.pl.r0 = L.pl.r; } catch (e) {} }
  let raining = 0;
  function climaTick(dt, now) {
    const v = V();
    // nieve: al frenar y al girar el niño resbala un poco
    const snow = n(v.nieve, 0, 0, 1), rk = n(v.resbala, 0.6, 0, 1) * Math.min(1, snow * 1.6);
    if (rk > 0.02 && pl.ground && hadPrev && !PRO()) { const r = 30 - 25 * rk, a = Math.min(1, dt * r), nx = prevV.x + (pl.vel.x - prevV.x) * a, nz = prevV.z + (pl.vel.z - prevV.z) * a; pl.pos.x += (nx - pl.vel.x) * dt; pl.pos.z += (nz - pl.vel.z) * dt; pl.vel.x = nx; pl.vel.z = nz; }
    prevV.copy(pl.vel); hadPrev = true;
    // lluvia: apaga las antorchas sin techo (y las sombras se acercan)
    let rain = n(v.lluviaI, 0, 0, 1); try { rain = Math.max(rain, WORLD_FX.rain || 0); } catch (e) {} raining = rain;
    if (VV && n(v.antorchas, 1, 0, 1) > 0.5) for (const L of VV.lights) { if (L.k !== 'antorcha') continue; const want = rain > 0.25 && !L.roof ? 1 : 0; L.wet += (want - L.wet) * Math.min(1, dt * (want ? 0.6 : 0.35)); const k = 1 - L.wet * 0.9;
      if (L.fl) L.fl.material.opacity *= k; if (L.core) L.core.visible = k > 0.35; if (L.pool) L.pool.material.opacity *= k; if (L.pl) L.pl.r = L.pl.r0 * (k > 0.35 ? 1 : 0); if (L.wet > 0.6 && !L.said && Math.hypot(pl.pos.x - L.x, pl.pos.z - L.z) < 14) { L.said = 1; try { ST().say('La lluvia apagó la antorcha.', 2.6); } catch (e) {} } if (L.wet < 0.1) L.said = 0; }
    // de noche las sombras son más fuertes y ven más lejos
    const nk = n(v.noche, 0, 0, 1); let night = 0; try { const h = HM_V15.T.show; night = h === null || h === undefined ? 1 : (h < 5.5 || h > 20) ? 1 : (h < 7 ? (7 - h) / 1.5 : h > 18.5 ? (h - 18.5) / 1.5 : 0); } catch (e) {}
    self.HM_NOCHEK = 1 + nk * night * 0.45;
  }

  /* ===================== K1 · botones táctiles a tu gusto ===================== */
  let TL = lsGet('hm-touch', {});
  const BTNS = () => [...document.querySelectorAll('#touch .tbtn')].filter(b => b.id && getComputedStyle(b).display !== 'none');
  const base = {};
  function applyT() {
    for (const b of document.querySelectorAll('#touch .tbtn')) {
      const c = TL[b.id], all = TL._all || {}; if (!b.id) continue;
      if (!base[b.id]) { const st = getComputedStyle(b); base[b.id] = { w: parseFloat(st.width) || 60, f: parseFloat(st.fontSize) || 12 }; }
      const s = (c && c.s || 1) * (all.s || 1), o = (c && c.o !== undefined ? c.o : 1) * (all.o !== undefined ? all.o : 1);
      if (c && isFinite(c.x)) { b.style.left = (c.x * innerWidth - base[b.id].w * s / 2) + 'px'; b.style.top = (c.y * innerHeight - base[b.id].w * s / 2) + 'px'; b.style.right = 'auto'; b.style.bottom = 'auto'; } else { b.style.left = b.style.top = b.style.right = b.style.bottom = ''; }
      if (s !== 1) { b.style.width = b.style.height = base[b.id].w * s + 'px'; b.style.fontSize = base[b.id].f * s + 'px'; } else { b.style.width = b.style.height = b.style.fontSize = ''; }
      b.style.opacity = o < 1 ? String(o) : '';
    }
  }
  setTimeout(applyT, 300); addEventListener('resize', () => setTimeout(applyT, 50));
  const TE = mk('div', 'hcTE', '<span>Arrastra los botones</span><button type="button" data-a="s-">Más chico</button><button type="button" data-a="s+">Más grande</button><button type="button" data-a="o-">Más transparente</button><button type="button" data-a="o+">Más visible</button><button type="button" data-a="all">Todos</button><button type="button" data-a="rs">Restablecer</button><button type="button" class="ok" data-a="ok">✓ Listo</button>');
  const TED = { on: false, sel: null, all: false, drag: null };
  function tEdit(on) { TED.on = on; document.documentElement.classList.toggle('hcTedit', on); TE.hidden = !on; if (!on) { lsSet('hm-touch', TL); for (const b of document.querySelectorAll('.hcSel')) b.classList.remove('hcSel'); } else { const p = document.getElementById('panel'); if (p) p.hidden = true; fx('Toca un botón para elegirlo; arrástralo para moverlo', '#9ffff2'); } }
  const selB = b => { for (const q of document.querySelectorAll('.hcSel')) q.classList.remove('hcSel'); TED.sel = b; if (b) b.classList.add('hcSel'); TED.all = false; TE.querySelector('[data-a=all]').style.borderColor = ''; };
  addEventListener('pointerdown', e => { if (!TED.on || TE.contains(e.target)) return; const b = e.target.closest && e.target.closest('#touch .tbtn'); e.stopImmediatePropagation(); e.preventDefault(); if (!b) return; selB(b); const r = b.getBoundingClientRect(); TED.drag = { id: e.pointerId, b, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2) }; }, true);
  addEventListener('pointermove', e => { const D = TED.drag; if (!TED.on || !D || D.id !== e.pointerId) return; e.stopImmediatePropagation(); const x = Math.max(20, Math.min(innerWidth - 20, e.clientX - D.dx)), y = Math.max(20, Math.min(innerHeight - 20, e.clientY - D.dy)); const c = TL[D.b.id] || (TL[D.b.id] = {}); c.x = x / innerWidth; c.y = y / innerHeight; applyT(); }, true);
  addEventListener('pointerup', e => { if (TED.drag && TED.drag.id === e.pointerId) { TED.drag = null; e.stopImmediatePropagation(); } }, true);
  ['touchstart', 'touchmove'].forEach(ev => addEventListener(ev, e => { if (TED.on && !TE.contains(e.target)) e.stopImmediatePropagation(); }, { capture: true, passive: true }));
  TE.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b) return; e.stopPropagation(); const a = b.dataset.a;
    if (a === 'ok') { tEdit(false); fx('Botones guardados', '#9ffff2'); return; }
    if (a === 'all') { TED.all = !TED.all; b.style.borderColor = TED.all ? '#ffd27a' : ''; if (TED.all) selB(null), TED.all = true, b.style.borderColor = '#ffd27a'; return; }
    if (a === 'rs') { if (TED.sel && !TED.all) delete TL[TED.sel.id]; else TL = {}; applyT(); return; }
    const c = TED.all || !TED.sel ? (TL._all || (TL._all = {})) : (TL[TED.sel.id] || (TL[TED.sel.id] = {}));
    if (a === 's-' || a === 's+') c.s = Math.max(0.6, Math.min(1.8, (c.s || 1) + (a === 's+' ? 0.1 : -0.1)));
    if (a === 'o-' || a === 'o+') c.o = Math.max(0.2, Math.min(1, (c.o === undefined ? 1 : c.o) + (a === 'o+' ? 0.1 : -0.1)));
    applyT(); });
  TE.addEventListener('pointerdown', e => e.stopPropagation());

  /* ===================== K2 · mando a tu gusto ===================== */
  const ACTS = [[0, 'Saltar'], [1, 'Esquivar / deslizar'], [2, 'Golpe'], [3, 'Acariciar / contra'], [4, 'Cambiar de mascota'], [5, 'Mascota libre'], [6, 'Olfato'], [7, 'Visión'], [12, 'Ven'], [13, 'Sentado'], [14, 'Quieto'], [15, 'Lanzar (mantener)']];
  let PM = lsGet('hm-pad', {});                                            // acción (índice lógico) → botón físico
  const NB = ['✕ / A', '○ / B', '□ / X', '△ / Y', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS', 'Panel'];
  const mapped = i => PM[i] !== undefined ? PM[i] : i;
  self.HM_PADX = gp => { if (!Object.keys(PM).length) return gp; const B = []; for (let i = 0; i < Math.max(18, gp.buttons.length); i++) B[i] = gp.buttons[mapped(i)] || { pressed: false, value: 0 }; return { axes: gp.axes, buttons: B, id: gp.id }; };
  const PP = document.createElement('div'); PP.className = 'panel'; PP.id = 'hcPad'; PP.hidden = true; document.body.appendChild(PP);
  const PW = { i: -1, prev: [] };
  function drawPad() { PP.innerHTML = `<h2>Botones del mando</h2><div class="sub">Toca una acción y presiona el botón del mando que quieras.</div>${ACTS.map(([i, nn]) => `<div class="pr"><span>${nn}</span><button class="btn${PW.i === i ? ' wait' : ''}" type="button" data-i="${i}">${PW.i === i ? 'Presiona…' : NB[mapped(i)] || 'B' + mapped(i)}</button></div>`).join('')}<div class="nrow"><button class="btn" type="button" data-a="rs">Como venía</button><button class="btn" type="button" data-a="ok">Listo</button></div>`; }
  PP.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.a === 'ok') { PP.hidden = true; PW.i = -1; return; } if (b.dataset.a === 'rs') { PM = {}; lsSet('hm-pad', PM); PW.i = -1; drawPad(); return; } PW.i = +b.dataset.i; PW.prev = []; drawPad(); });
  PP.addEventListener('pointerdown', e => e.stopPropagation());
  function padTick() {
    if (PW.i < 0 || PP.hidden) return; let gp = null; try { gp = [...(navigator.getGamepads() || [])].find(Boolean); } catch (e) {} if (!gp) return;
    for (let k = 0; k < gp.buttons.length; k++) { const pr = gp.buttons[k] && gp.buttons[k].pressed; if (pr && !PW.prev[k]) { const old = Object.keys(PM).find(a => PM[a] === k && +a !== PW.i), cur = mapped(PW.i); if (old !== undefined) PM[old] = cur; else { const own = ACTS.find(([a]) => a === k && PM[a] === undefined); if (own && own[0] !== PW.i) PM[own[0]] = cur; } PM[PW.i] = k; lsSet('hm-pad', PM); PW.i = -1; drawPad(); bell(880, 0.05); return; } PW.prev[k] = pr; }
  }
  // botones en Ajustes
  try { const P = document.getElementById('panel'), ref = document.getElementById('bDefaults'); const r = document.createElement('div'); r.className = 'nrow'; r.innerHTML = '<button class="btn" type="button" id="bHcTE">✥ Editar botones táctiles</button><button class="btn" type="button" id="bHcPad">🎮 Botones del mando</button>'; P.insertBefore(r, ref || null);
    r.querySelector('#bHcTE').addEventListener('click', e => { e.stopPropagation(); document.documentElement.classList.add('touch'); tEdit(true); });
    r.querySelector('#bHcPad').addEventListener('click', e => { e.stopPropagation(); P.hidden = true; PP.hidden = false; PW.i = -1; drawPad(); }); } catch (e) {}

  /* ===== el Creator puede pedir: probar un reto, borrar records ===== */
  try { const ch = new BroadcastChannel('hm-studio'); ch.addEventListener('message', e => { const d = e.data || {};
    if (d.type === 'hc8reto') { const R = RR.find(r => r.id === d.id); if (R) { stopRun(); RUN.cool = 0; pl.pos.set(R.s[0], TER(R.s[0], R.s[1]) + 0.1, R.s[1]); pl.vel.set(0, 0, 0); startCount(R); } }
    else if (d.type === 'hc8recs') { for (const k in REC) delete REC[k]; lsSet('hm-reto', REC); fx('Récords borrados', '#9ffff2'); }
    else if (d.type === 'hc8stats') { STAT = { v: 1, c: [], g: [], d: [], zt: {}, r: {}, t: 0 }; lsSet('hm-stats', STAT); } }); } catch (e) {}

  function tick(dt, now) { try { retoTick(dt, now); } catch (e) {} try { statTick(dt); } catch (e) {} try { climaTick(dt, now); } catch (e) {} try { padTick(); } catch (e) {} }
  return { RR, RUN, REC, startCount, stopRun, finish, STAT: () => STAT, tick, applyT, tEdit, PM: () => PM, climaTick };
})();
const prevF8 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF8) prevF8(dt, now); try { HC8.tick(dt, now); } catch (e) {} };
self.HM_HC8 = HC8;
} catch (e) { console.error('HumanCreator retos y pruebas', e); }
