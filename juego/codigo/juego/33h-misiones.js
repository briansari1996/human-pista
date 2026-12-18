try {   // HumanCreator HC7 · Editor de juego II: misiones, criaturas por zona, jefes, habilidades, dificultad y capítulos
/* Datos:
   · historia.mis  [{id, n, d, ini: auto|habla|senal|mision, pj, s, prev, pasos:[{t: llegar|tomar|liberar|jefe|hablar|lobo|senal, z, grp, n, id, pj, s, txt}], premio:[{t: xp|luz|energia|habil|senal, v}]}]
   · historia.cap  [{id, n, sub, mis:[ids], zonas:[zids], fin: misiones|senal|nunca, s, cierra}]
   · historia.hab  {parkour|acro|combat|luz|w:<id>: {c: inicio|nivel|mision|colec|senal, v, n, solo}}
   · historia.dif  facil|normal|dificil  · historia.difLibre (false = el jugador no la cambia)
   · mundo.zonas[i].cri {t: person|deer|wolf|mix, n, f, v, d, vuelve, cada}
   · mundo.props t:'jefe' {id, n, tipo, tam, vida, fases, atq:[embestida, onda, refuerzos, salto], premio:[…], aparece: siempre|senal, s, mus, mv}
   Progreso en localStorage 'hm-hc7' (se borra con historia.reset, igual que la historia). */
const HC7 = (() => {
  let PKG = null; try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman') PKG = p; } catch (e) {}
  const H = (PKG && PKG.historia && typeof PKG.historia === 'object') ? PKG.historia : {}, PR = (PKG && PKG.mundo && Array.isArray(PKG.mundo.props)) ? PKG.mundo.props : [];
  const ZL = (PKG && PKG.mundo && Array.isArray(PKG.mundo.zonas)) ? PKG.mundo.zonas : [];
  const n = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const C6 = () => self.HM_HC6 || null, SB = () => { try { return STORY.sombras(); } catch (e) { return null; } };
  const fx = (t, c) => { try { flash(t, c || '#ffd27a'); } catch (e) {} };
  const sayL = t => { try { STORY.say(String(t)); } catch (e) {} };
  const bell = (f, v, d) => { try { STORY.fx().bell(f, v || 0.05, d); } catch (e) {} };
  const burst = (x, y, z, c, k, s) => { try { STORY.fx().burst(x, y, z, c, k || 14, s || 0.8); } catch (e) {} };
  const PRO = () => { try { const p = STORY.phase(); return p === 'intro' || p === 'pup' || p === 'pupTemple'; } catch (e) { return false; } };
  const MIS = Array.isArray(H.mis) ? H.mis.filter(m => m && m.id && Array.isArray(m.pasos)).slice(0, 40) : [];
  const CAP = Array.isArray(H.cap) ? H.cap.filter(c => c && c.id).slice(0, 12) : [];
  const misById = id => MIS.find(m => m.id === id) || null;
  /* ===== progreso ===== */
  const PRK = 'hm-hc7';
  let G = { r: 0, act: {}, done: [], cap: 0, capShown: -1, jefes: [], hab: [], sig: [], track: '' };
  try { const g = JSON.parse(localStorage.getItem(PRK) || 'null'); if (g && g.r === (H.reset || 0)) G = Object.assign(G, g); } catch (e) {}
  G.r = H.reset || 0; const saveG = () => { try { localStorage.setItem(PRK, JSON.stringify(G)); } catch (e) {} };

  /* ===== T3 · dificultad ===== */
  const DIFS = { facil: { n: 'Fácil', dmg: 0.55, hp: 0.7, luz: 0.6, cnt: 0.7, flecha: true }, normal: { n: 'Normal', dmg: 1, hp: 1, luz: 1, cnt: 1, flecha: true }, dificil: { n: 'Difícil', dmg: 1.5, hp: 1.4, luz: 1.35, cnt: 1.4, flecha: false } };
  const difKey = () => { let k = DIFS[H.dif] ? H.dif : 'normal'; if (H.difLibre !== false) { try { const u = localStorage.getItem('hm-dif'); if (DIFS[u]) k = u; } catch (e) {} } return k; };
  function setDif(k) { const D = DIFS[k] || DIFS.normal; self.HM_DIF = Object.assign({ k }, D); try { const r = document.getElementById('hcDifRow'); if (r) r.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); } catch (e) {} }
  setDif(difKey());
  try {
    const P = document.getElementById('panel'), ref = document.getElementById('bDefaults');
    if (P && H.difLibre !== false) { const r = document.createElement('div'); r.id = 'hcDifRow'; r.className = 'nrow'; r.innerHTML = '<span class="sub" style="width:100%">Dificultad</span>' + Object.entries(DIFS).map(([k, D]) => `<button class="btn" type="button" data-k="${k}">${D.n}</button>`).join('');
      P.insertBefore(r, ref || null); r.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; try { localStorage.setItem('hm-dif', b.dataset.k); } catch (_) {} setDif(b.dataset.k); fx('Dificultad: ' + DIFS[b.dataset.k].n, '#9ffff2'); }); setDif(difKey()); }
  } catch (e) {}

  /* ===== estilos y HUD ===== */
  const css = document.createElement('style');
  css.textContent = `#hcMisT{margin-top:8px;max-width:270px;margin-left:auto;padding:8px 11px;border-radius:10px;background:rgba(13,11,20,.6);border:1px solid rgba(255,210,122,.35);text-align:left;pointer-events:auto;cursor:pointer}#hcMisT[hidden]{display:none}
#hcMisT b{display:block;font:700 11px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#ffd27a}#hcMisT span{display:block;font:600 13.5px system-ui,sans-serif;color:#f1ebe2;margin-top:2px}#hcMisT small{display:block;font:12px system-ui,sans-serif;color:#b9b0c9;margin-top:2px}
#hcMark{position:fixed;z-index:6;pointer-events:none;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:2px;font:700 12px system-ui,sans-serif;color:#ffd27a;text-shadow:0 1px 4px #000}#hcMark[hidden]{display:none}#hcMark i{width:16px;height:16px;border:2px solid #ffd27a;transform:rotate(45deg);border-radius:3px;background:rgba(255,210,122,.25)}#hcMark u{text-decoration:none;font-size:18px;line-height:1}
#hcMis{max-height:min(70vh,520px);overflow:auto}#hcMis .m{border:1px solid var(--line);border-radius:8px;padding:8px 10px;display:grid;gap:3px}#hcMis .m.on{border-color:rgba(255,210,122,.6)}#hcMis .m.ok{opacity:.6}#hcMis .m b{font-size:14px}#hcMis .m small{font-size:12px;opacity:.8}#hcMis .p{font-size:12.5px}#hcMis .p.ok{text-decoration:line-through;opacity:.6}
#hcCap{position:fixed;inset:0;z-index:60;display:grid;place-items:center;pointer-events:none;background:radial-gradient(circle,rgba(13,11,20,.55),rgba(13,11,20,.85));opacity:0;transition:opacity 1.2s}#hcCap.on{opacity:1}#hcCap div{text-align:center;color:#f1ebe2;padding:0 20px}#hcCap small{display:block;font:700 13px system-ui,sans-serif;letter-spacing:.4em;text-transform:uppercase;color:#ffd27a}#hcCap h1{margin:10px 0 6px;font:500 clamp(34px,7vw,68px)/1.05 "Cormorant Garamond",Georgia,serif;letter-spacing:.04em}#hcCap p{margin:0;font:italic 20px "Cormorant Garamond",Georgia,serif;color:#d9cfe6}
#hcBoss{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 134px);z-index:9;width:min(460px,80vw);text-align:center;pointer-events:none}#hcBoss[hidden]{display:none}#hcBoss b{font:600 18px "Cormorant Garamond",Georgia,serif;letter-spacing:.12em;color:#f1ebe2;text-shadow:0 2px 8px #000}#hcBoss .bar{height:10px;border-radius:999px;background:rgba(13,11,20,.75);border:1px solid rgba(201,180,255,.5);overflow:hidden;margin-top:4px}#hcBoss .bar i{display:block;height:100%;background:linear-gradient(90deg,#7a4ad0,#c9a6ff);transition:width .25s}#hcBoss .ph{font:700 11px system-ui,sans-serif;letter-spacing:.15em;color:#c9a6ff;margin-top:3px}`;
  document.head.appendChild(css);
  const TR = document.createElement('div'); TR.id = 'hcMisT'; TR.hidden = true; try { (document.querySelector('.hud.tr') || document.body).appendChild(TR); } catch (e) { document.body.appendChild(TR); }
  const MK = document.createElement('div'); MK.id = 'hcMark'; MK.hidden = true; MK.innerHTML = '<u></u><i></i><span></span>'; document.body.appendChild(MK);
  const CP = document.createElement('div'); CP.id = 'hcCap'; CP.innerHTML = '<div><small></small><h1></h1><p></p></div>'; document.body.appendChild(CP);
  const BB = document.createElement('div'); BB.id = 'hcBoss'; BB.hidden = true; BB.innerHTML = '<b></b><div class="bar"><i></i></div><div class="ph"></div>'; document.body.appendChild(BB);
  // diario de misiones (botón junto a Ajustes)
  const JP = document.createElement('div'); JP.className = 'panel'; JP.id = 'hcMis'; JP.hidden = true; document.body.appendChild(JP);
  let JB = null;
  if (MIS.length) try { const tools = document.querySelector('.hud .tools'); JB = document.createElement('button'); JB.className = 'btn'; JB.type = 'button'; JB.id = 'bHcMis'; JB.textContent = 'Misiones'; tools.insertBefore(JB, document.getElementById('bPets') || null);
    JB.addEventListener('click', e => { e.stopPropagation(); JP.hidden = !JP.hidden; if (!JP.hidden) { drawJournal(); for (const id of ['panel', 'prog', 'petsPanel']) { const q = document.getElementById(id); if (q) q.hidden = true; } } }); } catch (e) {}
  TR.addEventListener('click', e => { e.stopPropagation(); if (JB) JB.click(); });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ===== zonas ===== */
  const zById = id => { try { return HM_ZONAS.list.find(z => z.id === id) || null; } catch (e) { return null; } };
  const inZ = (Z, x, z) => Z && (Z.circ ? Math.hypot(x - Z.x, z - Z.z) <= Z.w / 2 : Math.abs(x - Z.x) <= Z.w / 2 && Math.abs(z - Z.z) <= Z.d / 2);
  const zName = id => { const Z = zById(id); return Z ? Z.n : 'el lugar'; };

  /* ===== J4 · criaturas por zona ===== */
  const SPAWN = [];
  function makeSb(t, x, z, R, k) {
    const S0 = SB(); if (!S0) return null; const tp = t === 'mix' ? ['person', 'deer', 'wolf'][Math.floor(Math.random() * 3)] : ['person', 'deer', 'wolf'].includes(t) ? t : 'person';
    if (tp === 'person') S0.makePerson(x, z, R); else S0.makeQuad(tp, x, z, R);
    const s = S0.list[S0.list.length - 1]; s.R0 = s.R; s.lightC0 = s.lightC; Object.assign(s, k || {}); return s;
  }
  function zoneSpawns() {
    for (const q of ZL) {
      if (!q || !q.cri || !q.id || !(q.cri.n > 0)) continue; const c = q.cri, Z = zById(q.id); if (!Z) continue;
      const N = Math.max(1, Math.round(n(c.n, 3, 0, 20) * self.HM_DIF.cnt)), k = { hpK: n(c.f, 1, 0.3, 5), spK: n(c.v, 1, 0.4, 2.5), dmgK: n(c.d, 1, 0.3, 4), chK: n(c.ch, 1, 0.5, 2.5) };
      const S = { Z, c, N, k, list: [], t: 0, cada: n(c.cada, 40, 5, 600), vuelve: c.vuelve !== false };
      const R = Math.max(3, Math.min(Z.w, Z.circ ? Z.w : Z.d) / 2 * 0.85);
      S.pos = () => { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R * 0.8; return [Z.x + Math.cos(a) * r, Z.z + Math.sin(a) * r]; };
      S.R = R;
      for (let i = 0; i < N; i++) { const [x, z] = S.pos(); const s = makeSb(c.t || 'person', x, z, R, k); if (s) { s.home.set(Z.x, 0, Z.z); S.list.push(s); } }
      SPAWN.push(S);
    }
  }
  function spawnTick(dt) {
    for (const S of SPAWN) {
      if (!S.vuelve) continue; const alive = S.list.filter(s => s.st !== 'calm' && s.st !== 'gone').length; if (alive >= S.N) { S.t = 0; continue; }
      S.t += dt; if (S.t < S.cada) continue; S.t = 0;
      const p = pl.pos; let x, z, tries = 0; do { [x, z] = S.pos(); tries++; } while (Math.hypot(x - p.x, z - p.z) < 9 && tries < 8);
      const s = makeSb(S.c.t || 'person', x, z, S.R, S.k); if (s) { s.home.set(S.Z.x, 0, S.Z.z); S.list.push(s); burst(x, 0.6, z, 0x6a3a9a, 12); }
    }
  }
  /* ===== J4 · jefes ===== */
  const BOSS = [], RING = (() => { const g = new THREE.RingGeometry(0.86, 1, 48); g.rotateX(-Math.PI / 2); return g; })();
  const ringMesh = c => { const m = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: c || 0xb05aff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 4; m.visible = false; scene.add(m); return m; };
  function spawnBoss(B) {
    if (B.sb || G.jefes.includes(B.o.id)) return;
    const o = B.o, s = makeSb(o.tipo || 'wolf', n(o.x, 0, -78, 78), n(o.z, 0, -78, 78), 6, { hpK: n(o.vida, 30, 5, 150) / 6, spK: 1.15, dmgK: 1.4, chK: 1.8, boss: B });
    if (!s) return; B.sb = s; B.tam = n(o.tam, 2.4, 1.2, 5); s.g.scale.setScalar(B.tam);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: WORLD.GLOW_TEX, color: 0x8a3aff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(2.2); gl.position.y = 0.7; s.g.add(gl);
    B.ring = ringMesh(0xc06aff); B.wave = ringMesh(0xff7ae0); B.phase = 0; B.cd = 4; B.act = null; B.seen = false;
    burst(s.pos.x, 1.5, s.pos.z, 0x6a3a9a, 40, 1.6); if (B.o.aparece === 'senal') { fx('¡' + B.name + '!', '#c9a6ff'); sayL(B.name + ' despierta.'); }
  }
  for (const o of PR) if (o && o.t === 'jefe' && o.id) BOSS.push({ o, name: String(o.n || 'Sombra antigua').slice(0, 30), fases: Math.round(n(o.fases, 2, 1, 3)), atq: Array.isArray(o.atq) && o.atq.length ? o.atq : ['embestida', 'onda'] });
  function bossTick(dt, now) {
    let show = null; const p = pl.pos;
    for (const B of BOSS) {
      const s = B.sb; if (!s) continue;
      if (s.st === 'calm' && !B.dead) { B.dead = true; G.jefes.push(B.o.id); saveG(); B.ring.visible = B.wave.visible = false; fx(B.name + ' · liberado', '#ffd27a'); bell(523, 0.07); bell(784, 0.06, 0.15); bell(1046, 0.05, 0.3);
        reward(B.o.premio, B.name); ev({ k: 'jefe', id: B.o.id }); try { C6().signal('jefe ' + B.name); } catch (e) {} if (B.musOn) { B.musOn = false; try { C6().MU.forced = ''; C6().zoneMusic(C6().MU.zone); } catch (e) {} } continue; }
      if (B.dead) continue;
      const d = Math.hypot(p.x - s.pos.x, p.z - s.pos.z); if (d < 26) show = B;
      if (d < 18 && !B.seen) { B.seen = true; sayL(B.name + '…'); if (B.o.mus) try { C6().MU.forced = B.o.mus; C6().play(B.o.mus, n(B.o.mv, 0.8, 0, 1), 1.2); B.musOn = true; } catch (e) {} }
      if (d > 40 && B.musOn) { B.musOn = false; B.seen = false; try { C6().MU.forced = ''; C6().zoneMusic(C6().MU.zone); } catch (e) {} }
      // fases según la vida
      const fr = s.hp === undefined ? 1 : s.hp / (s.hpMax || 1), ph = Math.min(B.fases - 1, Math.floor((1 - fr) * B.fases + 1e-6));
      if (ph > B.phase && s.cs !== 'broken') { B.phase = ph; s.spK *= 1.22; s.dmgK *= 1.15; B.cd = 1.2; fx('¡' + B.name + ' se enfurece!', '#ff9ae0'); burst(s.pos.x, 1.6 * B.tam, s.pos.z, 0xb05aff, 40, 1.8); try { STORY.st().shake = 0.4; } catch (e) {} }
      // ataques especiales
      if (B.act) { actStep(B, dt, now); continue; }
      if (PRO() || s.cs === 'broken' || s.stun > 0 || d > 14) continue;
      B.cd -= dt; if (B.cd > 0) continue;
      const k = B.atq[Math.floor(Math.random() * B.atq.length)]; startAct(B, k); B.cd = (5.5 - B.phase * 1.4) * (0.8 + Math.random() * 0.5);
    }
    if (show) { BB.hidden = false; const s = show.sb, fr = s.hp === undefined ? 1 : Math.max(0, s.hp / (s.hpMax || 1)); BB.querySelector('b').textContent = show.name; BB.querySelector('i').style.width = (s.cs === 'broken' ? 0 : fr * 100).toFixed(1) + '%'; BB.querySelector('.ph').textContent = s.cs === 'broken' ? '¡REMÁTALO!' : show.fases > 1 ? 'FASE ' + (show.phase + 1) + ' / ' + show.fases : ''; }
    else BB.hidden = true;
  }
  const hurtP = (B, dmg) => { try { const S = STORY.st(); if (S.inv > 0) return; STORY.hurt(B.sb, dmg * (B.sb.dmgK || 1) * self.HM_DIF.dmg); } catch (e) {} };
  function startAct(B, k) {
    const s = B.sb, p = pl.pos; B.act = { k, t: 0, tx: p.x, tz: p.z, fx: s.pos.x, fz: s.pos.z };
    const R = B.ring; R.visible = true;
    if (k === 'onda') { R.position.set(s.pos.x, 0.06, s.pos.z); R.scale.setScalar(1.5 * B.tam); }
    else if (k === 'salto') { R.position.set(p.x, 0.06, p.z); R.scale.setScalar(3.5); }
    else if (k === 'embestida') { R.position.set(s.pos.x, 0.06, s.pos.z); R.scale.setScalar(1.2 * B.tam); }
    else if (k === 'refuerzos') { R.position.set(s.pos.x, 0.06, s.pos.z); R.scale.setScalar(2 * B.tam); }
    s.stun = 3; s.kv.set(0, 0, 0); try { STORY.fx().bell(196, 0.05); } catch (e) {}
  }
  function actStep(B, dt, now) {
    const A = B.act, s = B.sb, p = pl.pos, R = B.ring, W2 = B.wave; A.t += dt; s.stun = Math.max(s.stun, 0.3); s.kv.set(0, 0, 0);
    R.material.opacity = 0.5 + 0.4 * Math.sin(now * 18);
    if (A.k === 'onda') {
      if (A.t < 0.9) { s.g.position.y = Math.sin(A.t / 0.9 * Math.PI) * 0.6; return; }
      if (!A.go) { A.go = 1; R.visible = false; W2.visible = true; W2.position.set(s.pos.x, 0.08, s.pos.z); burst(s.pos.x, 0.3, s.pos.z, 0xb05aff, 30, 1.6); try { STORY.st().shake = 0.35; } catch (e) {} }
      const r = (A.t - 0.9) * 13, r0 = A.r0 === undefined ? 0 : A.r0; A.r0 = r; W2.scale.setScalar(Math.max(0.1, r)); W2.material.opacity = Math.max(0, 0.9 - r / 11);
      const dd = Math.hypot(p.x - s.pos.x, p.z - s.pos.z); if (!A.hit && dd > r0 - 0.6 && dd < r + 0.6 && dd < 11.5 && pl.ground) { A.hit = 1; hurtP(B, 16); }   // entre el cuadro anterior y este (no se la salta una tablet lenta)
      if (r > 11) { W2.visible = false; B.act = null; s.stun = 0.3; }
    } else if (A.k === 'embestida') {
      if (A.t < 0.75) { s.face = Math.atan2(p.x - s.pos.x, p.z - s.pos.z); A.tx = p.x; A.tz = p.z; return; }
      R.visible = false; const dx = A.tx - A.fx, dz = A.tz - A.fz, l = Math.hypot(dx, dz) || 1, sp = 15 * (1 + B.phase * 0.15);
      const ox = s.pos.x, oz = s.pos.z; s.pos.x += dx / l * sp * dt; s.pos.z += dz / l * sp * dt; if (Math.random() < 0.6) burst(s.pos.x, 0.4, s.pos.z, 0x6a3a9a, 2, 0.4);
      { const sx = s.pos.x - ox, sz = s.pos.z - oz, L2 = sx * sx + sz * sz || 1, u = Math.max(0, Math.min(1, ((p.x - ox) * sx + (p.z - oz) * sz) / L2)), cd = Math.hypot(p.x - (ox + sx * u), p.z - (oz + sz * u));   // todo el tramo de este cuadro
        if (!A.hit && cd < 0.9 + B.tam * 0.45) { A.hit = 1; hurtP(B, 20); } }
      if (A.t > 0.75 + Math.min(1.1, (l + 4) / sp)) { B.act = null; s.stun = 0.6; }
    } else if (A.k === 'salto') {
      const T = 1.0; if (A.t < 0.35) return;
      const u = Math.min(1, (A.t - 0.35) / T); s.pos.x = A.fx + (A.tx - A.fx) * u; s.pos.z = A.fz + (A.tz - A.fz) * u; s.g.position.y = 4 * 3.2 * u * (1 - u);
      if (u >= 1 && !A.go) { A.go = 1; R.visible = false; burst(s.pos.x, 0.3, s.pos.z, 0xb05aff, 40, 2); try { STORY.st().shake = 0.55; } catch (e) {} if (Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 3.6 && pl.ground) hurtP(B, 24); }
      if (A.t > 0.35 + T + 0.4) { B.act = null; s.stun = 0.8; }
    } else if (A.k === 'refuerzos') {
      if (A.t < 0.9) return;
      if (!A.go) { A.go = 1; R.visible = false; const alive = (B.minions || []).filter(m => m.st !== 'calm' && m.st !== 'gone').length; B.minions = B.minions || [];
        for (let i = 0; i < Math.min(2 + B.phase, 6 - alive); i++) { const a = Math.random() * 6.283, x = s.pos.x + Math.cos(a) * 3, z = s.pos.z + Math.sin(a) * 3, m = makeSb('person', x, z, 8, { chK: 1.6 }); if (m) { B.minions.push(m); burst(x, 0.6, z, 0x6a3a9a, 14); } }
        sayL('¡' + B.name + ' llama a las sombras!'); }
      if (A.t > 1.4) B.act = null;
    }
  }

  /* ===== recompensas ===== */
  const HABN = { parkour: 'Parkour', acro: 'Acrobacias', combat: 'Combate', luz: 'Pulso de luz', 'w:mordida': 'Mordida del lobo', 'w:embestida': 'Embestida del lobo' };
  function reward(L, from) {
    if (!Array.isArray(L)) return; const c6 = C6();
    for (const R of L.slice(0, 6)) { try {
      if (R.t === 'xp') addXP(n(+R.v, 50, 1, 5000));
      else if (R.t === 'luz' || R.t === 'energia') { if (c6) c6.give(R.t, R.v); }
      else if (R.t === 'habil' && R.v) grantHab(String(R.v), true);
      else if (R.t === 'senal' && R.v && c6) setTimeout(() => c6.signal(String(R.v)), 60);
    } catch (e) {} }
  }
  /* ===== J6 · habilidades ===== */
  const HAB = H.hab && typeof H.hab === 'object' ? H.hab : {};
  self.HM_ABX = new Set(G.hab.filter(k => /^w:/.test(k)).map(k => k.slice(2))); self.HM_ABBLK = new Set();
  function grantHab(k, say) {
    if (!G.hab.includes(k)) { G.hab.push(k); saveG(); if (say) { fx('Aprendiste: ' + (HABN[k] || habName(k)), '#ffd27a'); bell(659, 0.06); bell(988, 0.05, 0.12); } }
    if (/^w:/.test(k)) { self.HM_ABX.add(k.slice(2)); self.HM_ABBLK.delete(k.slice(2)); } else if (k in LEARN) LEARN[k] = true;
  }
  const habName = k => { try { const id = k.slice(2), A = LEVELS.dog.find(a => a.id === id); return A ? A.n + ' (lobo)' : k; } catch (e) { return k; } };
  function habTick() {
    for (const [k, R] of Object.entries(HAB)) {
      if (!R || !R.c || R.c === 'historia') continue;
      if (G.hab.includes(k)) { grantHab(k, false); continue; }
      let ok = false;
      if (R.c === 'inicio') ok = true;
      else if (R.c === 'nivel') ok = XP.lvl >= n(+R.v, 3, 1, 99);
      else if (R.c === 'mision') ok = G.done.includes(R.v);
      else if (R.c === 'colec') { const c6 = C6(); ok = !!(c6 && (c6.G.cnt[R.v] || 0) >= n(+R.n, 1, 1, 999)); }
      else if (R.c === 'senal') ok = G.sig.includes(R.v);
      if (ok) grantHab(k, R.c !== 'inicio');
      else if (R.solo) { if (/^w:/.test(k)) self.HM_ABBLK.add(k.slice(2)); else if (k in LEARN) LEARN[k] = false; }
    }
  }
  /* ===== J2 · misiones ===== */
  const ACT = () => Object.keys(G.act).map(misById).filter(Boolean);
  function stepText(M, P, c) {
    if (!P) return ''; if (P.txt) return P.txt + (P.t === 'tomar' || P.t === 'liberar' ? ' (' + c + '/' + n(+P.n, 1, 1, 999) + ')' : '');
    const nn = n(+P.n, 1, 1, 999);
    switch (P.t) {
      case 'llegar': return 'Ve a «' + zName(P.z) + '»';
      case 'lobo': return 'Llega con el lobo a «' + zName(P.z) + '»';
      case 'tomar': return 'Junta ' + (P.grp || 'coleccionables') + ' (' + c + '/' + nn + ')';
      case 'liberar': return 'Libera sombras' + (P.z ? ' en «' + zName(P.z) + '»' : '') + ' (' + c + '/' + nn + ')';
      case 'jefe': { const B = BOSS.find(b => b.o.id === P.id); return 'Vence a ' + (B ? B.name : 'la sombra antigua'); }
      case 'hablar': { const N = C6() && C6().NPC.find(q => q.o.id === P.pj); return 'Habla con ' + (N ? N.nom : 'alguien'); }
      case 'senal': return 'Sigue la historia…';
    } return '';
  }
  function cnt(M, P) { const st = G.act[M.id]; if (!st) return 0; if (P.t === 'tomar') { const c6 = C6(); return c6 ? Math.min(n(+P.n, 1, 1, 999), c6.G.cnt[P.grp] || 0) : 0; } return st.c || 0; }
  function start(id, force) {
    const M = misById(id); if (!M || G.act[id] || (G.done.includes(id) && !force)) return false;
    G.act[id] = { i: 0, c: 0 }; G.track = id; saveG(); fx('Nueva misión: ' + (M.n || 'Misión'), '#ffd27a'); bell(587, 0.05); bell(880, 0.05, 0.12); if (M.d) sayL(M.d);
    check(M); drawTrack(); return true;
  }
  function advance(M) {
    const st = G.act[M.id], prevT = stepText(M, M.pasos[st.i], cnt(M, M.pasos[st.i])); st.i++; st.c = 0; bell(784, 0.05);
    if (st.i >= M.pasos.length) { delete G.act[M.id]; G.done.push(M.id); if (G.track === M.id) G.track = ''; saveG(); fx('Misión cumplida: ' + (M.n || ''), '#ffd27a'); bell(523, 0.06); bell(659, 0.06, 0.12); bell(784, 0.06, 0.24); reward(M.premio, M.n);
      ev({ k: 'mision', id: M.id }); for (const N of MIS) if (N.ini === 'mision' && N.prev === M.id) start(N.id); capCheck(); }
    else { saveG(); fx('✓ ' + prevT, '#b8f28a'); check(M); }
    drawTrack();
  }
  function check(M) {                                                      // ¿el paso actual ya está cumplido?
    const st = G.act[M.id]; if (!st) return; const P = M.pasos[st.i]; if (!P) { advance(M); return; }
    const p = pl.pos;
    if (P.t === 'llegar' && inZ(zById(P.z), p.x, p.z)) return advance(M);
    if (P.t === 'tomar' && cnt(M, P) >= n(+P.n, 1, 1, 999)) return advance(M);
    if (P.t === 'jefe' && G.jefes.includes(P.id)) return advance(M);
    if (P.t === 'lobo') { try { const D = PETS.find(q => q.dog && q.tamed && q.inWorld); if (D && inZ(zById(P.z), D.pos.x, D.pos.z)) return advance(M); } catch (e) {} }
  }
  function ev(E) {                                                          // algo pasó en el juego: ¿cumple algún paso?
    if (E.k === 'senal' && E.s) { if (!G.sig.includes(E.s)) { G.sig.push(E.s); if (G.sig.length > 200) G.sig.shift(); saveG(); }
      for (const M of MIS) if (M.ini === 'senal' && M.s === E.s) start(M.id);
      for (const C of CAP) if (C.fin === 'senal' && C.s === E.s && CAP.indexOf(C) === G.cap) capNext(); }
    if (E.k === 'habla') for (const M of MIS) if (M.ini === 'habla' && M.pj === E.pj) start(M.id);
    for (const M of ACT()) {
      const st = G.act[M.id], P = M.pasos[st.i]; if (!P) continue;
      if (E.k === 'habla' && P.t === 'hablar' && P.pj === E.pj) advance(M);
      else if (E.k === 'senal' && P.t === 'senal' && P.s === E.s) advance(M);
      else if (E.k === 'col' && P.t === 'tomar' && P.grp === E.grp) { drawTrack(); check(M); }
      else if (E.k === 'libre' && P.t === 'liberar' && (!P.z || inZ(zById(P.z), E.x, E.z))) { st.c = (st.c || 0) + 1; saveG(); drawTrack(); if (st.c >= n(+P.n, 1, 1, 999)) advance(M); }
      else if (E.k === 'jefe' && P.t === 'jefe' && P.id === E.id) advance(M);
    }
  }
  addEventListener('hm-hc6', e => { try { ev(e.detail || {}); } catch (err) { console.warn('[misiones]', err); } });
  // sombras liberadas (por golpes, luz, lobo o eventos)
  const SEEN = new WeakSet(); { const S0 = SB(); if (S0) for (const s of S0.list) if (s.st === 'calm') SEEN.add(s); }
  function freedTick() { const S0 = SB(); if (!S0) return; for (const s of S0.list) if (s.st === 'calm' && !SEEN.has(s)) { SEEN.add(s); if (!s.boss) ev({ k: 'libre', x: s.pos.x, z: s.pos.z }); } }
  /* ===== HUD de la misión y flecha ===== */
  function drawTrack() {
    let M = misById(G.track); if (!M || !G.act[M.id]) { M = ACT()[0] || null; G.track = M ? M.id : ''; }
    if (!M) { TR.hidden = true; return; }
    const st = G.act[M.id], P = M.pasos[st.i];
    TR.hidden = false; TR.innerHTML = `<b>◈ ${esc(M.n || 'Misión')}</b><span>${esc(stepText(M, P, cnt(M, P)))}</span>${M.pasos.length > 1 ? `<small>Paso ${st.i + 1} de ${M.pasos.length}${ACT().length > 1 ? ' · ' + ACT().length + ' misiones' : ''}</small>` : ''}`;
    if (!JP.hidden) drawJournal();
  }
  function drawJournal() {
    const A = ACT(), D = G.done.map(misById).filter(Boolean);
    JP.innerHTML = `<h2>Misiones</h2>${A.length ? A.map(M => { const st = G.act[M.id]; return `<div class="m${G.track === M.id ? ' on' : ''}" data-id="${esc(M.id)}"><b>◈ ${esc(M.n || 'Misión')}</b>${M.d ? `<small>${esc(M.d)}</small>` : ''}${M.pasos.map((P, i) => `<div class="p${i < st.i ? ' ok' : ''}">${i < st.i ? '✓' : i === st.i ? '▸' : '·'} ${esc(i <= st.i ? stepText(M, P, i === st.i ? cnt(M, P) : n(+P.n, 1, 1, 999)) : '…')}</div>`).join('')}${G.track === M.id ? '' : '<small>Toca para seguirla</small>'}</div>`; }).join('') : '<div class="sub">No tienes misiones activas.</div>'}
      ${D.length ? `<h2 style="font-size:14px">Cumplidas</h2>${D.map(M => `<div class="m ok"><b>✓ ${esc(M.n || 'Misión')}</b></div>`).join('')}` : ''}${CAP.length ? `<div class="sub">Capítulo ${Math.min(G.cap + 1, CAP.length)} de ${CAP.length}: ${esc((CAP[Math.min(G.cap, CAP.length - 1)] || {}).n || '')}</div>` : ''}`;
  }
  JP.addEventListener('click', e => { const m = e.target.closest('.m[data-id]'); if (!m) return; e.stopPropagation(); G.track = m.dataset.id; saveG(); drawTrack(); drawJournal(); });
  JP.addEventListener('pointerdown', e => e.stopPropagation());
  const _v = new THREE.Vector3();
  function target() {
    const M = misById(G.track); if (!M || !G.act[M.id]) return null; const P = M.pasos[G.act[M.id].i]; if (!P) return null; const p = pl.pos;
    if (P.t === 'llegar' || P.t === 'lobo' || (P.t === 'liberar' && P.z)) { const Z = zById(P.z); return Z ? _v.set(Z.x, 1, Z.z) : null; }
    if (P.t === 'hablar') { const N = C6() && C6().NPC.find(q => q.o.id === P.pj); return N ? _v.copy(N.g.position).setY(N.g.position.y + 2.2) : null; }
    if (P.t === 'jefe') { const B = BOSS.find(b => b.o.id === P.id); return B && B.sb ? _v.copy(B.sb.pos).setY(2.5 * (B.tam || 1)) : null; }
    if (P.t === 'tomar') { const c6 = C6(); if (!c6) return null; let best = null, bd = 1e9; for (const C of c6.COL) if (!C.got && String(C.o.grp || '').trim() === P.grp) { const d = C.g.position.distanceTo(p); if (d < bd) { bd = d; best = C; } } return best ? _v.copy(best.g.position) : null; }
    if (P.t === 'liberar') { const S0 = SB(); if (!S0) return null; let best = null, bd = 30; for (const s of S0.list) { if (s.st === 'calm' || s.st === 'gone') continue; const d = Math.hypot(s.pos.x - p.x, s.pos.z - p.z); if (d < bd) { bd = d; best = s; } } return best ? _v.set(best.pos.x, best.pos.y + 1.8, best.pos.z) : null; }
    return null;
  }
  const _q = new THREE.Vector3();
  function markTick() {
    const t = self.HM_DIF.flecha && !PRO() ? target() : null; if (!t || document.documentElement.classList.contains('hc6dlg')) { MK.hidden = true; return; }
    const d = Math.hypot(t.x - pl.pos.x, t.z - pl.pos.z); if (d < 3) { MK.hidden = true; return; }
    _q.copy(t).project(camera); let x = _q.x, y = _q.y; const behind = _q.z > 1; if (behind) { x = -x; y = -y; }
    const m = 0.86, off = behind || Math.abs(x) > m || Math.abs(y) > m; if (off) { const k = m / Math.max(Math.abs(x), Math.abs(y), 1e-3); x *= k; y *= k; }
    MK.hidden = false; MK.style.left = ((x + 1) / 2 * innerWidth) + 'px'; MK.style.top = ((1 - y) / 2 * innerHeight) + 'px';
    MK.querySelector('u').textContent = off ? '➤' : ''; MK.querySelector('u').style.transform = off ? 'rotate(' + (Math.atan2(-y, x)) + 'rad)' : ''; MK.querySelector('span').textContent = Math.round(d) + ' m';
  }
  /* ===== O4 · capítulos ===== */
  function capShow(i) {
    const C = CAP[i]; if (!C) return; G.capShown = i; saveG();
    CP.querySelector('small').textContent = 'Capítulo ' + (i + 1); CP.querySelector('h1').textContent = C.n || ''; CP.querySelector('p').textContent = C.sub || '';
    CP.classList.add('on'); bell(392, 0.05); bell(587, 0.05, 0.3); setTimeout(() => CP.classList.remove('on'), 4200);
    for (const id of C.mis || []) { const M = misById(id); if (M && (M.ini || 'auto') === 'auto') start(id); }
    try { C6() && setTimeout(() => C6().signal('capitulo ' + (i + 1)), 300); } catch (e) {}
  }
  function capNext() { if (G.cap >= CAP.length) return; G.cap++; saveG(); if (G.cap < CAP.length) setTimeout(() => capShow(G.cap), 2500); else fx('Fin de la historia', '#ffd27a'); }
  function capCheck() { const C = CAP[G.cap]; if (!C || C.fin !== 'misiones' || !(C.mis || []).length) return; if (C.mis.every(id => G.done.includes(id) || !misById(id))) capNext(); }
  const capOf = zid => CAP.findIndex(C => (C.zonas || []).includes(zid) && C.cierra);
  let safe = null;
  addEventListener('hm-zona', e => { const Z = e.detail; if (!Z || !Z.id || PRO()) return; const k = capOf(Z.id); if (k > G.cap && safe) { pl.pos.copy(safe); pl.vel.set(0, 0, 0); fx('Todavía no es tiempo de entrar aquí', '#c9a6ff'); sayL('Una fuerza tranquila te pide esperar. (Capítulo ' + (k + 1) + ')'); } });
  /* ===== cada cuadro ===== */
  let started = false, acc = 0, acc2 = 0, HC7E = 0;
  function tick(dt, now) {
    if (!started) { if (PRO()) return; started = true; zoneSpawns(); for (const B of BOSS) if ((B.o.aparece || 'siempre') === 'siempre') spawnBoss(B);
      const inCap = id => CAP.some(C => (C.mis || []).includes(id));
      for (const M of MIS) if ((M.ini || 'auto') === 'auto' && !inCap(M.id)) start(M.id);
      if (CAP.length && G.capShown < G.cap && G.cap < CAP.length) setTimeout(() => capShow(G.cap), 1500); drawTrack(); habTick(); }
    acc += dt; acc2 += dt;
    try { bossTick(dt, now); } catch (e) { if (!HC7E) { HC7E = 1; console.warn('[jefe]', e); } }
    if (acc >= 0.3) { acc = 0; freedTick(); for (const M of ACT()) check(M); spawnTick(0.3); const Z = (() => { try { return HM_ZONAS.at(pl.pos.x, pl.pos.z); } catch (e) { return null; } })(); if (!Z || capOf(Z.id) <= G.cap) safe = (safe || new THREE.Vector3()).copy(pl.pos); }
    if (acc2 >= 1) { acc2 = 0; habTick(); }
    markTick();
  }
  addEventListener('hm-hc6', e => { const d = e.detail || {}; if (d.k === 'senal') for (const B of BOSS) if (B.o.aparece === 'senal' && B.o.s === d.s) spawnBoss(B); });
  // el Creator: probar una misión, llevarte al jefe, reiniciar
  try { const ch = new BroadcastChannel('hm-studio'); ch.addEventListener('message', e => { const d = e.data || {};
    if (d.type === 'hc6reset') { G = { r: G.r, act: {}, done: [], cap: 0, capShown: -1, jefes: [], hab: [], sig: [], track: '' }; saveG(); drawTrack(); }
    else if (d.type === 'hc7mis' && d.id) { delete G.act[d.id]; G.done = G.done.filter(x => x !== d.id); start(d.id, true); }
    else if (d.type === 'hc7cap' && isFinite(d.i)) { G.cap = Math.max(0, Math.min(CAP.length - 1, d.i | 0)); capShow(G.cap); }
    else if (d.type === 'hc7jefe' && d.id) { const B = BOSS.find(b => b.o.id === d.id); if (B) { G.jefes = G.jefes.filter(x => x !== d.id); B.dead = false; spawnBoss(B); if (B.sb) { pl.pos.set(B.sb.pos.x, 0.1, B.sb.pos.z + 9); pl.vel.set(0, 0, 0); } } } }); } catch (e) {}
  return { dbg: () => ({ STORY, LEARN }), G, MIS, CAP, BOSS, SPAWN, DIFS, start, advance, ev, tick, setDif, capShow, grantHab, reward, spawnBoss, startAct, target, drawTrack };
})();
const prevF7 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF7) prevF7(dt, now); try { HC7.tick(dt, now); } catch (e) {} };
self.HM_HC7 = HC7;
} catch (e) { console.error('HumanCreator misiones', e); }
