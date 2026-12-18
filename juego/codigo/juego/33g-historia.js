try {   // HumanCreator HC6 · Editor de juego I: historia por zonas, personajes con diálogo (con voz), coleccionables y música por zona
/* Datos (pestaña Juego del Creator):
   · mundo.props t:'personaje'  {id, x, z, y, ry, k: espiritu|monje|aldeano|sabio, c, nom, voz:{p, r, v}, dlg:[{txt, ops:[{t, go, da, dv}]}]}
   · mundo.props t:'coleccionable' {id, x, z, y, k: orbe|cristal|estrella|pluma|runa, c, grp, da: xp|luz|energia|historia|senal, dv, txt}
   · historia {ev:[{id, cuando: inicio|entra|sale|junta|senal|habla, z, grp, n, s, pj, una, hace:[{t, v, k, n, vol}]}], voz, reset}
   · mundo.zonas[i] {id, mus, mv, mf}: música de la zona (archivo en HM_AUD, IndexedDB del aparato).
   Progreso en localStorage 'hm-hc6' (se borra cuando el Creator pide «Reiniciar historia»). */
const HC6 = (() => {
  let PKG = null; try { const p = JSON.parse(localStorage.getItem('hm-studio-pack') || 'null'); if (localStorage.getItem('hm-studio-on') !== '0' && p && p.app === 'StudioHuman') PKG = p; } catch (e) {}
  const H = (PKG && PKG.historia && typeof PKG.historia === 'object') ? PKG.historia : {}, PR = (PKG && PKG.mundo && Array.isArray(PKG.mundo.props)) ? PKG.mundo.props : [];
  const ZL = (PKG && PKG.mundo && Array.isArray(PKG.mundo.zonas)) ? PKG.mundo.zonas : [];
  const W = WORLD, n = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const col = (v, d) => typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v) ? parseInt(v.replace('#', ''), 16) : typeof v === 'number' && isFinite(v) ? v : d;
  const TER = (x, z) => { try { return self.HM_TER && HM_TER.on ? HM_TER.TER(x, z) : 0; } catch (e) { return 0; } };
  /* ===== progreso guardado ===== */
  const PRK = 'hm-hc6';
  let G = { r: 0, col: [], una: [], obj: '', cnt: {} }; try { const g = JSON.parse(localStorage.getItem(PRK) || 'null'); if (g && g.r === (H.reset || 0)) G = Object.assign(G, g); } catch (e) {}
  G.r = H.reset || 0;
  const saveG = () => { try { localStorage.setItem(PRK, JSON.stringify(G)); } catch (e) {} };
  const fx = (t, c) => { try { flash(t, c || '#ffd27a'); } catch (e) {} };
  const sayL = (t, d) => { try { STORY.say(String(t), d); } catch (e) {} };
  const bell = (f, v) => { try { STORY.fx().bell(f, v || 0.05); } catch (e) {} };
  const burst = (x, y, z, c, k) => { try { STORY.fx().burst(x, y, z, c, k || 14, 0.8); } catch (e) {} };
  const css = document.createElement('style');
  css.textContent = `#hcObj{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 104px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:7;max-width:min(320px,60vw);padding:6px 12px;border-radius:999px;background:rgba(13,11,20,.62);border:1px solid rgba(255,210,122,.45);color:#ffe8b8;font:600 13px system-ui,sans-serif;pointer-events:none;transition:opacity .4s}#hcObj[hidden]{display:none}
#hcTalk{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 112px);z-index:41;padding:10px 18px;border-radius:999px;border:1px solid rgba(159,255,242,.6);background:rgba(13,11,20,.78);color:#e8fffb;font:700 15px system-ui,sans-serif;letter-spacing:.02em}#hcTalk[hidden]{display:none}
.touch #hcTalk{bottom:calc(env(safe-area-inset-bottom,0px) + 200px)}
#hcDlg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 18px);z-index:42;width:min(640px,calc(100vw - 24px));background:rgba(13,11,20,.9);border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:12px 16px 14px;color:#f1ebe2;box-shadow:0 10px 40px rgba(0,0,0,.5)}#hcDlg[hidden]{display:none}
html.hc6dlg #stSay{opacity:0!important}#hcDlg b{display:block;font:700 12px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;margin-bottom:4px}#hcDlg p{margin:0 0 10px;font:italic 19px/1.4 "Cormorant Garamond",Georgia,serif}
#hcDlg .ops{display:grid;gap:6px}#hcDlg button{text-align:left;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#f1ebe2;font:600 14px system-ui,sans-serif}#hcDlg button:hover{background:rgba(255,255,255,.12)}`;
  document.head.appendChild(css);
  const OBJ = document.createElement('div'); OBJ.id = 'hcObj'; OBJ.hidden = true; document.body.appendChild(OBJ);
  const setObj = t => { G.obj = String(t || '').slice(0, 120); OBJ.textContent = G.obj ? '◆ ' + G.obj : ''; OBJ.hidden = !G.obj; saveG(); };
  if (G.obj) setObj(G.obj);

  /* ===== voz (la del navegador) ===== */
  const VZ = { on: H.voz !== false && 'speechSynthesis' in self, list: [] };
  const loadV = () => { try { VZ.list = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)); } catch (e) {} };
  if (VZ.on) { loadV(); try { speechSynthesis.addEventListener('voiceschanged', loadV); } catch (e) {} }
  function speak(t, v) {
    if (!VZ.on) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t)); u.lang = 'es-ES'; const L = VZ.list; if (L.length) u.voice = L[Math.abs(n(v && v.v, 0, 0, 99) | 0) % L.length];
      u.pitch = n(v && v.p, 1, 0.3, 2); u.rate = n(v && v.r, 1, 0.5, 1.8); u.volume = 1; speechSynthesis.speak(u); } catch (e) {}
  }
  const hush = () => { try { if (VZ.on) speechSynthesis.cancel(); } catch (e) {} };

  /* ===== música por zona ===== */
  const MU = { a: null, id: '', vol: 0.7, forced: '', fade: 1.5, zone: null };
  function fadeTo(a, v, s, then) { if (!a) return; const v0 = a.volume, t0 = performance.now(); const st = () => { const k = Math.min(1, (performance.now() - t0) / Math.max(50, s * 1000)); try { a.volume = Math.max(0, Math.min(1, v0 + (v - v0) * k)); } catch (e) {} if (k < 1) requestAnimationFrame(st); else if (then) then(); }; st(); }
  async function play(id, vol, fade) {
    vol = n(vol, 0.7, 0, 1); fade = n(fade, 1.5, 0, 8);
    if (id === MU.id) { if (MU.a) fadeTo(MU.a, vol * mvol(), fade); return; }
    const old = MU.a; MU.id = id; MU.a = null; if (old) fadeTo(old, 0, fade, () => { try { old.pause(); } catch (e) {} });
    if (!id || typeof HM_AUD === 'undefined') return;
    let u = null; try { u = await HM_AUD.url(id); } catch (e) {} if (!u || MU.id !== id) return;
    const a = new Audio(u); a.loop = true; a.volume = 0; MU.a = a; MU.vol = vol;
    const go = () => a.play().then(() => fadeTo(a, vol * mvol(), fade)).catch(() => { addEventListener('pointerdown', () => { if (MU.a === a) go(); }, { once: true }); });
    go();
  }
  const mvol = () => 1;
  document.addEventListener('visibilitychange', () => { try { if (!MU.a) return; if (document.hidden) MU.a.pause(); else MU.a.play().catch(() => {}); } catch (e) {} });
  const zoneOf = Z => { if (!Z) return null; const id = Z.id; return id ? ZL.find(q => q && q.id === id) || null : null; };
  function zoneMusic(Z) { if (MU.forced) return; const q = zoneOf(Z); if (q && q.mus) play(q.mus, q.mv, q.mf); else play('', 0, q ? q.mf : 1.5); }

  /* ===== personajes y coleccionables en el mundo ===== */
  const NPC = [], COL = [];
  const tagTex = (txt, c) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d'); g.font = '600 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.min(250, g.measureText(txt).width + 34);
    g.fillStyle = 'rgba(13,11,20,.72)'; g.beginPath(); g.roundRect ? g.roundRect(128 - w / 2, 8, w, 48, 24) : g.rect(128 - w / 2, 8, w, 48); g.fill(); g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillText(txt, 128, 33); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t; };
  function makeNPC(o) {
    const k = ['espiritu', 'monje', 'aldeano', 'sabio'].includes(o.k) ? o.k : 'espiritu', c = col(o.c, { espiritu: 0x9ffff2, monje: 0xc9853f, aldeano: 0x6f8f5a, sabio: 0x8a7ab8 }[k]);
    const x = n(o.x, 0, -82, 82), z = n(o.z, 0, -82, 82), y = n(o.y, 0, 0, 20) + TER(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = n(o.ry, 0, -720, 720) * Math.PI / 180; scene.add(g);
    const body = new THREE.Group(); g.add(body); const EY = [];
    const skin = W.worldMat(0xe8c6a0, { flat: true }), cl = W.worldMat(c, k === 'espiritu' ? { emissive: new THREE.Color(c).multiplyScalar(0.55).getHex() } : {});
    if (k === 'espiritu') {
      cl.transparent = true; cl.opacity = 0.78;
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.25, 16, 1, true), cl); robe.position.y = 0.95; body.add(robe);
      W.ell(0.24, 0.26, 0.24, cl, 0, 1.72, 0, body, 14);
      const eyeM = new THREE.MeshBasicMaterial({ color: 0x1a1030 }); for (const s of [1, -1]) EY.push(W.ell(0.035, 0.05, 0.02, eyeM, 0.08 * s, 1.75, 0.21, body, 8));
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: c, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(2.6); gl.position.y = 1.3; body.add(gl);
    } else {
      const robeH = k === 'aldeano' ? 0.75 : 1.15, robe = new THREE.Mesh(new THREE.CylinderGeometry(k === 'aldeano' ? 0.22 : 0.2, k === 'aldeano' ? 0.26 : 0.42, robeH, 14), cl); robe.position.y = (k === 'aldeano' ? 0.55 : 0) + robeH / 2; robe.castShadow = true; body.add(robe); W.outline(robe, 0.012);
      if (k === 'aldeano') { const legM = W.worldMat(0x4a3f3a, { flat: true }); for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.55, 8), legM); l.position.set(0.1 * s, 0.28, 0); l.castShadow = true; body.add(l); } }
      const top = (k === 'aldeano' ? 0.55 : 0) + robeH;
      W.ell(0.2, 0.22, 0.2, skin, 0, top + 0.2, 0, body, 14, 0.01);
      for (const s of [1, -1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.42, 4, 8), cl); arm.position.set(0.27 * s, top - 0.28, 0.02); arm.rotation.z = 0.18 * s; arm.castShadow = true; body.add(arm); }
      const eyeM = new THREE.MeshBasicMaterial({ color: 0x2a1c14 }); for (const s of [1, -1]) EY.push(W.ell(0.025, 0.035, 0.015, eyeM, 0.07 * s, top + 0.23, 0.18, body, 8));
      if (k === 'monje') { const hood = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), cl); hood.position.set(0, top + 0.2, -0.03); hood.rotation.x = -0.25; body.add(hood); }
      if (k === 'sabio') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.9, 8), W.worldMat(0x6b4a2e, { flat: true })); st.position.set(0.42, 0.95, 0.08); st.castShadow = true; body.add(st);
        const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: 0xffd27a })); orb.position.set(0.42, 1.95, 0.08); body.add(orb);
        const beard = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 10), W.worldMat(0xeee8dc, { flat: true })); beard.position.set(0, top + 0.02, 0.13); beard.rotation.x = Math.PI; body.add(beard); }
      if (k === 'aldeano') { const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.22, 16), W.worldMat(0xd9c08a, { flat: true })); hat.position.y = top + 0.44; hat.castShadow = true; body.add(hat); }
    }
    const nom = String(o.nom || { espiritu: 'Espíritu', monje: 'Monje', aldeano: 'Aldeano', sabio: 'Sabio' }[k]).slice(0, 24);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(nom, 0xffe8b8), transparent: true, depthWrite: false, depthTest: false })); tag.scale.set(2.2, 0.55, 1); tag.position.y = 2.35; tag.renderOrder = 9; tag.visible = false; g.add(tag);
    const N = { o, g, body, tag, nom, k, c, ph: Math.random() * 6, face: g.rotation.y, face0: g.rotation.y, dlg: Array.isArray(o.dlg) ? o.dlg.slice(0, 30) : [] };
    try { if (self.HM_EXPR && EY.length === 2 && EY[0]) N.fr = HM_EXPR.attach(body, EY, { brows: [], my: 0.75, mz: 0.1 }); } catch (e) {}   // HC10: cara y parpadeo
    if (typeof o.id === 'string') try { HM_PROPS.reg[o.id] = { objs: [g], boxes: [], x, z, hc6: N }; g.userData.hcId = o.id; g.traverse(m => m.userData.hcId = o.id); } catch (e) {}
    NPC.push(N);
  }
  function makeCol(o) {
    if (typeof o.id === 'string' && G.col.includes(o.id)) return;
    const k = ['orbe', 'cristal', 'estrella', 'pluma', 'runa'].includes(o.k) ? o.k : 'orbe', c = col(o.c, { orbe: 0xffd27a, cristal: 0x9ffff2, estrella: 0xfff3a0, pluma: 0xffffff, runa: 0xc9b4ff }[k]);
    const x = n(o.x, 0, -82, 82), z = n(o.z, 0, -82, 82), y = n(o.y, 0, 0, 20) + TER(x, z) + 0.9, g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    let geo;
    if (k === 'orbe') geo = new THREE.IcosahedronGeometry(0.22, 2);
    else if (k === 'cristal') { geo = new THREE.OctahedronGeometry(0.26, 0); geo.scale(0.75, 1.3, 0.75); }
    else if (k === 'estrella') { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.12 : 0.3, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }); geo.translate(0, 0, -0.04); }
    else if (k === 'pluma') { geo = new THREE.SphereGeometry(0.3, 10, 6); geo.scale(0.32, 1, 0.06); }
    else { geo = new THREE.BoxGeometry(0.34, 0.44, 0.07); }
    const m = new THREE.Mesh(geo, W.worldMat(c, { flat: true, emissive: new THREE.Color(c).multiplyScalar(0.6).getHex() })); m.castShadow = true; g.add(m);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.GLOW_TEX, color: c, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(1.3); g.add(gl);
    const C = { o, g, m, c, y, ph: Math.random() * 6, got: false };
    if (typeof o.id === 'string') try { HM_PROPS.reg[o.id] = { objs: [g], boxes: [], x, z, hc6: C }; g.traverse(q => q.userData.hcId = o.id); } catch (e) {}
    COL.push(C);
  }
  for (const o of PR.slice(0, 200)) { if (!o || typeof o !== 'object') continue; try { if (o.t === 'personaje') makeNPC(o); else if (o.t === 'coleccionable') makeCol(o); } catch (e) { console.warn('[historia]', e); } }

  /* ===== eventos ===== */
  const EV = Array.isArray(H.ev) ? H.ev.filter(e => e && typeof e === 'object' && Array.isArray(e.hace)).slice(0, 80) : [];
  const zCenter = id => { const q = ZL.find(z => z && z.id === id); return q ? { x: n(q.x, 0, -80, 80), z: n(q.z, 0, -80, 80), r: q.f === 'circ' ? n(q.w, 12, 2, 80) / 2 : Math.max(n(q.w, 12, 2, 80), n(q.d, 12, 2, 80)) / 2 } : null; };
  function doActs(E) {
    const Z = E.z ? zCenter(E.z) : null;
    for (const A of E.hace.slice(0, 12)) { try {
      const t = A.t;
      if (t === 'texto' && A.v) sayL(A.v, n(A.n, 0, 0, 20) || undefined);
      else if (t === 'objetivo') { setObj(A.v || ''); if (A.v) { fx('Nuevo objetivo', '#ffd27a'); bell(784, 0.05); } }
      else if (t === 'clima' || t === 'hora') {
        if (!self.HM_V15) continue; const V = Object.assign({}, HM_V15.V);
        if (t === 'hora') V.hora = A.v === '' || A.v === null || A.v === undefined ? undefined : n(+A.v, 12, 0, 24);
        else if (A.k === 'despejado') { for (const q of ['nieve', 'lluviaI', 'nieblaI', 'luci', 'polen']) V[q] = 0; }
        else if (['nieve', 'lluviaI', 'nieblaI', 'luci', 'polen'].includes(A.k)) V[A.k] = n(+A.v, 0.7, 0, 1);
        HM_V15.apply(V, 'live');
      }
      else if (t === 'musica') { MU.forced = A.v || ''; play(A.v || '', n(A.vol, 0.7, 0, 1), 2); if (!A.v) { MU.forced = ''; zoneMusic(MU.zone); } }
      else if (t === 'xp') { addXP(n(+A.v, 20, 0, 2000)); }
      else if (t === 'senal' && A.v) setTimeout(() => signal(String(A.v)), 50);
      else if (t === 'mision' && A.v) setTimeout(() => { try { HM_HC7.start(String(A.v), true); } catch (e) {} }, 50);
      else if (t === 'sombras') {
        const SB = STORY.sombras(), cx = Z ? Z.x : pl.pos.x + Math.sin(cam.yaw || 0) * -10, cz = Z ? Z.z : pl.pos.z + Math.cos(cam.yaw || 0) * -10, R = Z ? Z.r : 14;
        if (A.k === 'aparecen') { const k2 = Math.round(n(+A.n, 3, 1, 12)), tp = ['person', 'deer', 'wolf'].includes(A.v) ? A.v : 'person';
          for (let i = 0; i < k2; i++) { const a = Math.random() * 6.283, r = Math.random() * Math.min(R, 8) * 0.7; const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (tp === 'person') SB.makePerson(x, z, 6); else SB.makeQuad(tp, x, z, 6); const s = SB.list[SB.list.length - 1]; s.R0 = s.R; s.lightC0 = s.lightC; burst(x, 0.6, z, 0x6a3a9a, 10); }
          sayL(A.v === 'wolf' ? 'Algo se mueve entre las sombras…' : 'Las sombras se acercan…', 2.6); }
        else for (const s of SB.list) { if (s.st === 'calm' || s.st === 'gone') continue; if (Math.hypot(s.pos.x - cx, s.pos.z - cz) > R + 2) continue;
          if (A.k === 'liberar') STORY.freeSombra(s); else { burst(s.pos.x, 0.8, s.pos.z, 0x6a3a9a, 12); s.g.visible = false; s.st = 'gone'; s.pos.set(400, -50, 400); s.home.set(400, -50, 400); } }
      }
    } catch (e) { console.warn('[historia acción]', e); } }
  }
  function fire(E, force) {
    if (!force && E.una !== false && G.una.includes(E.id)) return false;
    if (!force && E.una !== false && E.id) { G.una.push(E.id); saveG(); }
    doActs(E); return true;
  }
  const PRO = () => { try { const p = STORY.phase(); return p === 'intro' || p === 'pup' || p === 'pupTemple'; } catch (e) { return false; } };
  const QUEUE = [];
  function trig(kind, test) { for (const E of EV) if (E.cuando === kind && test(E)) { if (PRO()) QUEUE.push(E); else fire(E); } }
  const emit = d => { try { dispatchEvent(new CustomEvent('hm-hc6', { detail: d })); } catch (e) {} };
  function signal(s) { emit({ k: 'senal', s }); trig('senal', E => E.s === s); }
  let prevZ = null;
  addEventListener('hm-zona', e => {
    const Z = e.detail || null; MU.zone = Z;
    if (prevZ && prevZ.id) trig('sale', E => E.z === prevZ.id);
    if (Z && Z.id) trig('entra', E => E.z === Z.id);
    prevZ = Z; MU.forced = ''; zoneMusic(Z);
  });

  /* ===== diálogos ===== */
  const TALK = document.createElement('button'); TALK.id = 'hcTalk'; TALK.type = 'button'; TALK.hidden = true; document.body.appendChild(TALK);
  const DLG = document.createElement('div'); DLG.id = 'hcDlg'; DLG.hidden = true; document.body.appendChild(DLG);
  const D = { npc: null, i: 0, near: null };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function give(da, dv, at) {
    if (!da) return;
    if (da === 'xp') { const k = n(+dv, 20, 1, 2000); addXP(k); }
    else if (da === 'luz') { try { STORY.st().luz = Math.min(100, STORY.st().luz + n(+dv, 25, 1, 100)); } catch (e) {} fx('+ Luz interior', '#ffe2a0'); }
    else if (da === 'energia') { SPIRIT.v = Math.min(SPIRIT.max, SPIRIT.v + n(+dv, 10, 1, 100)); SPIRIT.dirty = true; SPIRIT.glowT = 1.2; fx('+ Energía del todo', '#c9b4ff'); }
    else if (da === 'historia' && dv) sayL(dv);
    else if (da === 'senal' && dv) setTimeout(() => signal(String(dv)), 50);
  }
  function show(N, i) {
    D.npc = N; D.i = i; const L = N.dlg, node = L[i];
    if (!node) { close(true); return; }
    const ops = (Array.isArray(node.ops) ? node.ops : []).filter(o => o && String(o.t || '').trim()).slice(0, 4);
    const next = i + 1 < L.length ? i + 1 : -1;
    DLG.innerHTML = `<b style="color:#${N.c.toString(16).padStart(6, '0')}">${esc(N.nom)}</b><p>${esc(node.txt || '…')}</p><div class="ops">${ops.length ? ops.map((o, j) => `<button type="button" data-j="${j}">› ${esc(o.t)}</button>`).join('') : `<button type="button" data-j="-1">${next >= 0 ? 'Seguir ›' : 'Adiós'}</button>`}</div>`;
    try { if (N.fr) HM_EXPR.set(N.fr, node.cara || 'neutral', 0); } catch (e) {}   // HC10: la cara de esta parte
    DLG.hidden = false; TALK.hidden = true; document.documentElement.classList.add('hc6dlg'); speak(node.txt || '', N.o.voz);
    DLG._ops = ops; DLG._next = next;
  }
  function close(done) {
    const N = D.npc; DLG.hidden = true; hush(); D.npc = null; try { if (N && N.fr) HM_EXPR.set(N.fr, 'neutral', 0); } catch (e) {} document.documentElement.classList.remove('hc6dlg');
    if (done && N && N.o.id) { emit({ k: 'habla', pj: N.o.id }); trig('habla', E => E.pj === N.o.id); }
  }
  DLG.addEventListener('click', e => {
    const b = e.target.closest('button[data-j]'); if (!b || !D.npc) return; e.stopPropagation(); const j = +b.dataset.j, N = D.npc;
    if (j < 0) { if (DLG._next >= 0) show(N, DLG._next); else close(true); return; }
    const o = DLG._ops[j]; if (!o) return; give(o.da, o.dv);
    const go = o.go === 'fin' || o.go === -1 ? -1 : (typeof o.go === 'number' && isFinite(o.go)) ? o.go : DLG._next;
    if (go >= 0 && go < N.dlg.length) show(N, go); else close(true);
  });
  ['pointerdown', 'touchstart'].forEach(ev => { DLG.addEventListener(ev, e => e.stopPropagation()); TALK.addEventListener(ev, e => e.stopPropagation()); });
  TALK.addEventListener('click', e => { e.stopPropagation(); if (D.near) show(D.near, 0); });
  addEventListener('keydown', e => { if ((e.key === 'Enter' || e.code === 'Enter') && !TALK.hidden && D.near && !D.npc) { e.preventDefault(); e.stopImmediatePropagation(); show(D.near, 0); } }, true);

  /* ===== cada cuadro ===== */
  let started = false, acc = 0;
  function tick(dt, now) {
    if (!started && !PRO()) { started = true; trig('inicio', () => true); while (QUEUE.length) fire(QUEUE.shift()); }
    else if (started && QUEUE.length) while (QUEUE.length) fire(QUEUE.shift());
    const p = pl.pos; let best = null, bd = 2.6;
    for (const N of NPC) {
      const gp = N.g.position, d = Math.hypot(p.x - gp.x, p.z - gp.z);
      N.body.position.y = N.k === 'espiritu' ? 0.18 + Math.sin(now * 1.6 + N.ph) * 0.12 : 0;
      N.body.rotation.z = N.k === 'espiritu' ? Math.sin(now * 0.9 + N.ph) * 0.05 : 0;
      const want = d < 7 ? Math.atan2(p.x - gp.x, p.z - gp.z) - N.g.rotation.y : 0; let df = want - N.face + 0; df = Math.atan2(Math.sin(df), Math.cos(df)); N.face += df * Math.min(1, dt * 3); N.body.rotation.y = N.face;
      N.tag.visible = d < 9; if (N.fr && d < 20) HM_EXPR.tick(N.fr, dt);
      if (N.dlg.length && d < bd && Math.abs(p.y - gp.y) < 2.5) { bd = d; best = N; }
    }
    if (best !== D.near) { D.near = best; }
    if (D.npc) { const gp = D.npc.g.position; if (Math.hypot(p.x - gp.x, p.z - gp.z) > 4.5) close(false); }
    else { TALK.hidden = !best || PRO(); if (best) TALK.textContent = '💬 Hablar con ' + best.nom; }
    const D2 = (() => { try { return PETS.find(P => P.dog && P.tamed) || null; } catch (e) { return null; } })();
    for (const C of COL) {
      if (C.got) continue; C.ph += dt; C.g.position.y = C.y + Math.sin(C.ph * 2) * 0.12; C.m.rotation.y += dt * 1.6;
      const gp = C.g.position, hit = Q => Q && Math.hypot(Q.x - gp.x, Q.z - gp.z) < 1.1 && Q.y > gp.y - 2.1 && Q.y < gp.y + 0.8;
      if (!PRO() && (hit(p) || (D2 && hit(D2.pos)))) pick(C);
    }
    acc += dt;
  }
  function pick(C) {
    C.got = true; C.g.visible = false; const o = C.o, gp = C.g.position;
    burst(gp.x, gp.y, gp.z, C.c, 20); bell(880, 0.06); bell(1320, 0.04);
    if (o.id) { G.col.push(o.id); }
    const grp = String(o.grp || '').trim(); if (grp) G.cnt[grp] = (G.cnt[grp] || 0) + 1; saveG(); emit({ k: 'col', grp, id: o.id });
    const tot = grp ? PR.filter(q => q && q.t === 'coleccionable' && String(q.grp || '').trim() === grp).length : 0;
    fx(grp ? grp + ' · ' + G.cnt[grp] + ' / ' + tot : '¡Lo encontraste!', '#ffd27a');
    give(o.da || 'xp', o.da === 'historia' ? o.txt : o.dv !== undefined ? o.dv : o.da ? undefined : 10);
    if (o.txt && o.da !== 'historia') sayL(o.txt);
    if (grp) trig('junta', E => String(E.grp || '').trim() === grp && G.cnt[grp] >= n(+E.n, tot || 1, 1, 999));
  }
  // el Creator puede probar un evento o un diálogo en el juego en vivo
  try { const ch = new BroadcastChannel('hm-studio'); ch.addEventListener('message', e => { const d = e.data || {};
    if (d.type === 'hc6ev' && d.ev && Array.isArray(d.ev.hace)) { doActs(d.ev); fx('Probando evento', '#9ffff2'); }
    else if (d.type === 'hc6pj') { const N = NPC.find(q => q.o.id === d.id); if (N) { pl.pos.set(N.g.position.x, N.g.position.y + 0.1, N.g.position.z + 1.6); pl.vel.set(0, 0, 0); show(N, 0); } }
    else if (d.type === 'hc6reset') { G = { r: G.r, col: [], una: [], obj: '', cnt: {} }; saveG(); setObj(''); for (const C of COL) { C.got = false; C.g.visible = true; } fx('Historia reiniciada', '#9ffff2'); } }); } catch (e) {}
  return { NPC, COL, EV, G, fire, signal, trig, play, MU, speak, VZ, show, close, tick, pick, zoneMusic, give, sayL, setObj };
})();
const prevF6 = self.HM_FRAME; self.HM_FRAME = (dt, now) => { if (prevF6) prevF6(dt, now); try { HC6.tick(dt, now); } catch (e) {} };
self.HM_HC6 = HC6;
} catch (e) { console.error('HumanCreator historia', e); }
