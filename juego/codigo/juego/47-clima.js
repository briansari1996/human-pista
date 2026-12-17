try {   // Escenario 1 · clima, hora, estaciones, cielo y cámara (28 nov 2026)
/* C · 15 día y noche (amanecer dorado, mediodía, atardecer, hora azul, noche con estrellas y luna) · 16 lluvia (gotas, salpicaduras, charcos
       que se llenan, suelo y pasto mojados, gotas que caen de las hojas cuando para) · 17 niebla baja en la mañana que se abre al pasar
       · 18 viento visible (líneas de aire en las ráfagas y semillas de diente de león) · 19 tormenta (rayos, trueno) y sombras de nubes
       que cruzan el llano · 20 estaciones (primavera, verano, otoño, invierno con nieve que cubre el suelo).
   I · 46 plano de cine al llegar y la cámara se acerca si te quedas quieto bajo la copa · 47 rayos de luz entre las hojas y sombras de
       hojas que se mueven en el suelo · 48 horizonte: lomas verdes, montañas lejanas y nubes que avanzan con el viento.
   Botón 🌦 (en el escenario, bajo 🧪): hora, largo del día, clima, estación y música. Se guarda en hm-clima.
   self.HM_CLIMA = { hour, night, season, rainK, fogK, snowK, stormK, wet, sky() } — 45 pinta el cielo con sky(); 46 y 48 leen el resto. */
if (self.HM_PISTA) (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);
  const E = () => self.HM_ESC;
  const here = () => { const e = E(); return !!(e && e.S.built && inLab() && e.inside()); };
  const paused = () => !!(self.HM_SALA && HM_SALA.REP && HM_SALA.REP.on);
  const say = t => { try { flash(t, '#cfe3ff'); } catch (e) {} };
  const CFG = Object.assign({ hora: 'auto', dia: 600, clima: 'auto', estacion: 'auto', musica: true }, (() => { try { return JSON.parse(localStorage.getItem('hm-clima') || '{}'); } catch (e) { return {}; } })());
  const saveCfg = () => { try { localStorage.setItem('hm-clima', JSON.stringify(CFG)); } catch (e) {} };
  const SEASONS = ['primavera', 'verano', 'otono', 'invierno'], SN = { primavera: 'Primavera', verano: 'Verano', otono: 'Otoño', invierno: 'Invierno' };
  const C = self.HM_CLIMA = { hour: 9.5, night: 0, season: 'primavera', weather: 'despejado', rainK: 0, fogK: 0, snowK: 0, stormK: 0, mornK: 0, wk: 0, wet: 0, flash: 0, days: 0, wT: 150, CFG };

  /* ---------- 15 · la hora: colores del cielo ---------- */
  const H = (h, top, mid, bot, fog, hemi, sun, sunCol, near, far) => ({ h, top: new T.Color(top), mid: new T.Color(mid), bot: new T.Color(bot), fog: new T.Color(fog), hemi, sun, sunCol: new T.Color(sunCol), near, far });
  const KEYS = [H(0, 0x0b1230, 0x1c2550, 0x2b2f55, 0x1a2040, 0.38, 0.18, 0x8fa8ff, 25, 150), H(4.8, 0x0e1638, 0x232c5a, 0x33355e, 0x20264a, 0.4, 0.2, 0x8fa8ff, 25, 150),
    H(6, 0x26386e, 0x8a6a96, 0xe8946a, 0x9a8494, 0.6, 0.55, 0xffa070, 35, 180), H(7.5, 0x4a7cc0, 0xf0c090, 0xffdcab, 0xe6d2b6, 0.85, 1.15, 0xffc890, 45, 210),
    H(10, 0x4f93d6, 0x9fcbe8, 0xe6eedd, 0xc9dde6, 0.95, 1.35, 0xfff2e0, 55, 240), H(16, 0x4f93d6, 0x9fcbe8, 0xe6eedd, 0xc9dde6, 0.95, 1.35, 0xfff2e0, 55, 240),
    H(18.3, 0x3a4f8a, 0xe08a70, 0xffc080, 0xd09a88, 0.78, 1.05, 0xff9a60, 45, 210), H(19.6, 0x1e2a5c, 0x5a4a7a, 0x9a6a7a, 0x4a4466, 0.5, 0.4, 0xb0a0ff, 32, 170),
    H(21, 0x0b1230, 0x1c2550, 0x2b2f55, 0x1a2040, 0.38, 0.18, 0x8fa8ff, 25, 150), H(24, 0x0b1230, 0x1c2550, 0x2b2f55, 0x1a2040, 0.38, 0.18, 0x8fa8ff, 25, 150)];
  const OUT = { top: new T.Color(), mid: new T.Color(), bot: new T.Color(), fog: new T.Color(), sunCol: new T.Color(), hemi: 1, sun: 1, near: 55, far: 240 };
  const GREY = new T.Color(0x6a7280), GREY2 = new T.Color(0x9aa2ac), STORM = new T.Color(0x343a46), SNOW = new T.Color(0xd2d9e4), FOGW = new T.Color(0xdfe6ec), WHITE = new T.Color(0xffffff);
  C.sky = () => {
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].h <= C.hour) i++;
    const A = KEYS[i], B = KEYS[i + 1], u = sm((C.hour - A.h) / Math.max(0.01, B.h - A.h));
    for (const k of ['top', 'mid', 'bot', 'fog', 'sunCol']) OUT[k].copy(A[k]).lerp(B[k], u);
    for (const k of ['hemi', 'sun', 'near', 'far']) OUT[k] = lerp(A[k], B[k], u);
    const r = Math.max(C.rainK, C.stormK) * 0.8;   // nublado: todo más gris
    if (r > 0) { for (const k of ['top', 'mid', 'bot']) OUT[k].lerp(k === 'top' ? GREY : GREY2, r * (1 - C.night * 0.6)); OUT.fog.lerp(GREY2, r * (1 - C.night * 0.6)); OUT.hemi *= 1 - 0.25 * r; OUT.sun *= 1 - 0.7 * r; OUT.near *= 1 - 0.45 * r; OUT.far *= 1 - 0.4 * r; }
    if (C.stormK > 0) { for (const k of ['top', 'mid']) OUT[k].lerp(STORM, C.stormK * 0.6 * (1 - C.night * 0.5)); }
    if (C.snowK > 0.01 && C.weather === 'nieve') { for (const k of ['top', 'mid', 'bot', 'fog']) OUT[k].lerp(SNOW, 0.55 * C.wk * (1 - C.night * 0.6)); OUT.near *= 0.75; OUT.far *= 0.6; }
    const fg = Math.max(C.fogK, C.mornK * 0.7); if (fg > 0) { OUT.fog.lerp(FOGW, fg * (1 - C.night * 0.7)); OUT.near = lerp(OUT.near, 3, fg); OUT.far = lerp(OUT.far, 55, fg); }
    if (C.flash > 0) { OUT.hemi += C.flash * 2.4; OUT.top.lerp(WHITE, C.flash * 0.5); OUT.mid.lerp(WHITE, C.flash * 0.6); }
    return OUT;
  };
  const nightOf = h => h < 4.8 || h > 21 ? 1 : h < 6.8 ? 1 - sm((h - 4.8) / 2) : h > 19 ? sm((h - 19) / 2) : 0;

  /* ---------- clima automático según la estación ---------- */
  const WEI = { primavera: { despejado: 0.5, lluvia: 0.25, niebla: 0.15, tormenta: 0.1 }, verano: { despejado: 0.7, lluvia: 0.1, tormenta: 0.15, niebla: 0.05 }, otono: { despejado: 0.35, lluvia: 0.3, niebla: 0.25, tormenta: 0.1 }, invierno: { despejado: 0.35, nieve: 0.4, niebla: 0.2, lluvia: 0.05 } };
  function pickWeather() { const W = WEI[C.season]; let r = Math.random(), k = 'despejado'; for (const x in W) { r -= W[x]; if (r <= 0) { k = x; break; } } return k; }
  function setWeather(k, quiet) { if (C.weather === k) return; C.weather = k; if (!quiet && here()) say({ despejado: 'Se despeja el cielo', lluvia: 'Empieza a llover', niebla: 'Baja la niebla', tormenta: 'Se viene una tormenta', nieve: 'Empieza a nevar' }[k] || ''); }
  function climaTick(dt, now) {
    if (CFG.hora === 'auto') { C.hour += dt * 24 / Math.max(60, CFG.dia); if (C.hour >= 24) { C.hour -= 24; C.days++; if (CFG.estacion === 'auto' && C.days % 2 === 0) { C.season = SEASONS[(SEASONS.indexOf(C.season) + 1) % 4]; say('Cambia la estación: ' + SN[C.season]); } } }
    else C.hour = lerp(C.hour, { amanecer: 6.8, dia: 12, atardecer: 18.4, noche: 23 }[CFG.hora] || 12, Math.min(1, dt * 0.6));
    if (CFG.estacion !== 'auto') C.season = CFG.estacion;
    C.night = nightOf(C.hour);
    if (CFG.clima === 'auto') { C.wT -= dt; if (C.wT <= 0) { C.wT = rnd(120, 240); setWeather(C.season === 'invierno' || C.weather !== 'nieve' ? pickWeather() : 'despejado'); } if (C.season !== 'invierno' && C.weather === 'nieve') setWeather('despejado', true); }
    else setWeather(CFG.clima, true);
    const tg = { rain: C.weather === 'lluvia' || C.weather === 'tormenta' ? 1 : 0, fog: C.weather === 'niebla' ? 1 : 0, storm: C.weather === 'tormenta' ? 1 : 0, snow: C.weather === 'nieve' ? 1 : 0 };
    const r = Math.min(1, dt * 0.12); C.rainK = lerp(C.rainK, tg.rain, r); C.fogK = lerp(C.fogK, tg.fog, r); C.stormK = lerp(C.stormK, tg.storm, r); C.wk = lerp(C.wk || 0, tg.snow, r);
    C.snowK = cl(C.snowK + (tg.snow ? dt * 0.02 : -dt * (C.night > 0.5 ? 0.002 : 0.01)), 0, 1);   // la nieve se acumula y se derrite despacio
    C.mornK = lerp(C.mornK, C.hour > 4.8 && C.hour < 9 && C.weather !== 'tormenta' ? sm((9 - C.hour) / 2) * sm((C.hour - 4.8) / 1) : 0, Math.min(1, dt * 0.3));
    C.wet = cl(C.wet + (C.rainK > 0.2 ? dt * 0.04 * C.rainK : -dt * (C.night > 0.5 ? 0.003 : 0.008)), 0, 1);
    C.flash = Math.max(0, C.flash - dt * 4);
  }

  /* ---------- texturas ---------- */
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); return t; };
  const softTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const cloudTex = canvasTex(256, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = 40 + Math.random() * 176, y = 50 + Math.random() * 40 - Math.abs(x - 128) * 0.15, r = 18 + Math.random() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } });
  const dappleTex = canvasTex(256, 256, (g, w, h) => { const r0 = g.createRadialGradient(128, 128, 30, 128, 128, 128); r0.addColorStop(0, 'rgba(0,0,0,.55)'); r0.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r0; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) { const x = 30 + Math.random() * 196, y = 30 + Math.random() * 196, r = 3 + Math.random() * 9, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } });
  const rayTex = canvasTex(32, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,240,200,.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 128); const gx = g.createLinearGradient(0, 0, 32, 0); g.globalCompositeOperation = 'destination-in'; gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gx; g.fillRect(0, 0, 32, 128); });

  /* ---------- armar ---------- */
  const X = { built: false };
  function build() {
    const e = E(); if (!e || !e.S.built || X.built) return; X.built = true;
    const cx = e.EX, cz = e.EZ, LY = e.LY;
    // 48 · horizonte: lomas verdes cercanas y montañas lejanas (sin niebla: se tiñen a mano con el color del cielo)
    const ring = (R, hMin, hMax, n, col, fog, seed) => { const pos = [], idx = []; let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      const hs = []; for (let i = 0; i <= n; i++) hs.push(hMin + (hMax - hMin) * (0.5 + 0.5 * Math.sin(i * 0.21 + seed) * Math.cos(i * 0.057 + seed * 2)) * (0.75 + 0.25 * r()));
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); pos.push(cx + x * R, LY - 3, cz + z * R, cx + x * (R + 25), LY + hs[i], cz + z * (R + 25)); if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col, fog, side: T.DoubleSide })); scene.add(m); return m; };
    X.hills = ring(46, 5, 16, 90, 0x5f8a48, true, 3); /* justo después del borde (40 m) */ X.mt1 = ring(300, 40, 95, 140, 0x6a7a9a, false, 7); X.mt2 = ring(390, 60, 140, 160, 0x8a98b8, false, 11);
    // nubes
    X.clouds = []; for (let i = 0; i < 16; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: cloudTex, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.85, fog: false })); const sc = rnd(60, 110); s.scale.set(sc, sc * 0.45, 1); s.position.set(cx + rnd(-260, 260), LY + rnd(90, 140), cz + rnd(-260, 260)); scene.add(s); X.clouds.push(s); }
    // sombras de nubes en el suelo
    X.cshadow = []; for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ map: softTex, color: 0x000000, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; const r = rnd(12, 22); m.scale.set(r, r * 0.7, 1); m.position.set(cx + rnd(-35, 35), LY + 0.025, cz + rnd(-35, 35)); scene.add(m); X.cshadow.push(m); }
    // estrellas, luna y sol
    { const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.28, r = 360, y = Math.abs(u); p.set([Math.sqrt(1 - y * y) * Math.cos(a) * r, y * r + 10, Math.sqrt(1 - y * y) * Math.sin(a) * r], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); X.stars = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); X.stars.frustumCulled = false; scene.add(X.stars); }
    X.moon = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0xe8eeff, transparent: true, fog: false, depthWrite: false })); X.moon.scale.setScalar(26); scene.add(X.moon);
    X.sunS = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0xfff2c0, transparent: true, fog: false, depthWrite: false, blending: T.AdditiveBlending })); X.sunS.scale.setScalar(60); scene.add(X.sunS);
    // 16 · lluvia (rayitas) y 20 · nieve (puntos), alrededor de la cámara
    { const n = 700, p = new Float32Array(n * 6); X.rainD = []; for (let i = 0; i < n; i++) X.rainD.push([rnd(-18, 18), rnd(0, 22), rnd(-18, 18)]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); X.rain = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xaec4e0, transparent: true, opacity: 0.55, depthWrite: false })); X.rain.frustumCulled = false; scene.add(X.rain); }
    { const n = 900, p = new Float32Array(n * 3); X.snowD = []; for (let i = 0; i < n; i++) X.snowD.push([rnd(-20, 20), rnd(0, 20), rnd(-20, 20), rnd(0, 6)]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); X.snow = new T.Points(g, new T.PointsMaterial({ map: softTex, color: 0xffffff, size: 0.12, transparent: true, opacity: 0.9, depthWrite: false })); X.snow.frustumCulled = false; scene.add(X.snow); }
    // salpicaduras
    X.spl = []; for (let i = 0; i < 24; i++) { const m = new T.Mesh(new T.RingGeometry(0.02, 0.05, 12), new T.MeshBasicMaterial({ color: 0xcfe0f0, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); X.spl.push({ m, t: 0 }); }
    // charcos
    X.pud = []; [[-6, -4, 1.2], [4, -7, 0.8], [9, 3, 1.4], [-3, 8, 1], [-11, 2, 0.9], [2, 12, 1.1], [13, -9, 1.3], [-8, -12, 1]].forEach(([x, z, r]) => { const m = new T.Mesh(new T.CircleGeometry(r, 24), new T.MeshBasicMaterial({ color: 0x9fb8d0, transparent: true, opacity: 0, depthWrite: false })); m.scale.y = 0.75; m.rotation.x = -Math.PI / 2; m.position.set(cx + x, LY + 0.02, cz + z); scene.add(m); X.pud.push(m); });
    self.HM_CHARCOS = X.pud;
    // gotas que caen de las hojas
    X.drip = []; for (let i = 0; i < 20; i++) { const m = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.12, 4), new T.MeshBasicMaterial({ color: 0xcfe0f0, transparent: true, opacity: 0.7 })); m.visible = false; scene.add(m); X.drip.push({ m, v: 0 }); }
    // 17 · niebla baja
    X.fog = []; for (let i = 0; i < 26; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0xf2f5f8, transparent: true, opacity: 0, depthWrite: false })); const sc = rnd(7, 12); s.scale.set(sc, sc * 0.14, 1); s.position.set(cx + rnd(-30, 30), LY + rnd(0.15, 0.5), cz + rnd(-30, 30)); scene.add(s); X.fog.push(s); }
    // 18 · viento visible: líneas en las ráfagas y semillas de diente de león
    X.streak = []; for (let i = 0; i < 12; i++) { const m = new T.Mesh(new T.PlaneGeometry(2.4, 0.025), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); scene.add(m); X.streak.push({ m, t: 0, p: V() }); }
    X.seeds = []; for (let i = 0; i < 30; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(0.07); scene.add(s); X.seeds.push({ s, p: V(cx + rnd(-25, 25), LY + rnd(0.3, 4), cz + rnd(-25, 25)), ph: rnd(0, 6) }); }
    // 47 · sombras de hojas y rayos de luz
    X.dapple = new T.Mesh(new T.PlaneGeometry(15, 15), new T.MeshBasicMaterial({ map: dappleTex, transparent: true, opacity: 0, depthWrite: false })); X.dapple.rotation.x = -Math.PI / 2; X.dapple.position.set(cx, LY + 0.03, cz); scene.add(X.dapple);
    X.rays = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.PlaneGeometry(rnd(0.6, 1.4), 9), new T.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); const a = rnd(0, 6.3), r = rnd(0.8, 3.2); m.position.set(cx + Math.cos(a) * r, LY + 4.5, cz + Math.sin(a) * r); m.rotation.z = rnd(-0.25, 0.25); scene.add(m); X.rays.push({ m, ph: rnd(0, 6) }); }
  }

  /* ---------- cada cuadro: dibujar el clima ---------- */
  const _c = new T.Color();
  function drawTick(dt, now) {
    const e = E(), W = self.HM_VIENTO, cx = e.EX, cz = e.EZ, LY = e.LY, sky = C.sky(), cam0 = camera.position, dk = 1 - C.night;
    // horizonte teñido con el cielo
    X.mt1.material.color.copy(sky.bot).lerp(sky.mid, 0.35).multiplyScalar(0.82 + 0.1 * dk); X.mt2.material.color.copy(sky.bot).lerp(sky.mid, 0.2).multiplyScalar(0.9 + 0.08 * dk);
    _c.set(0x5f8a48).lerp(new T.Color(0xc79a4a), C.season === 'otono' ? 0.45 : 0).lerp(new T.Color(0xe8eef4), C.snowK * 0.8); X.hills.material.color.copy(_c).multiplyScalar(0.45 + 0.55 * dk);
    // nubes
    for (const s of X.clouds) { s.position.x += (W ? W.dir.x * (2 + W.k * 4) : 2) * dt; s.position.z += (W ? W.dir.z * (2 + W.k * 4) : 0) * dt; if (s.position.x - cx > 280) s.position.x -= 560; if (s.position.x - cx < -280) s.position.x += 560; if (s.position.z - cz > 280) s.position.z -= 560; if (s.position.z - cz < -280) s.position.z += 560;
      s.material.color.copy(sky.mid).lerp(WHITE, 0.55 * dk).lerp(GREY, Math.max(C.rainK, C.stormK) * 0.6); s.material.opacity = 0.55 + 0.35 * Math.max(C.rainK, C.stormK) + 0.1 * dk; }
    for (const m of X.cshadow) { m.position.x += (W ? W.dir.x * (2 + W.k * 4) : 2) * dt; m.position.z += (W ? W.dir.z * (2 + W.k * 4) : 0) * dt; if (Math.hypot(m.position.x - cx, m.position.z - cz) > 48) { m.position.x = cx - (W ? W.dir.x : 1) * 42 + rnd(-18, 18); m.position.z = cz - (W ? W.dir.z : 0) * 42 + rnd(-18, 18); } m.material.opacity = dk * (0.08 + 0.12 * Math.max(C.rainK, C.stormK)); }
    // estrellas, luna, sol
    const clear = 1 - Math.max(C.rainK, C.stormK, C.fogK * 0.8);
    X.stars.position.copy(cam0); X.stars.material.opacity = C.night * clear;
    const ang = (C.hour - 6) / 12 * Math.PI, sd = V(Math.cos(ang) * 0.6, Math.sin(ang), 0.55).normalize();
    X.sunS.position.copy(cam0).addScaledVector(sd, 320); X.sunS.material.opacity = cl(sd.y * 3, 0, 1) * clear * 0.9; X.sunS.material.color.copy(sky.sunCol);
    X.moon.position.copy(cam0).addScaledVector(V(-sd.x, -sd.y, -0.3).normalize(), 320); X.moon.material.opacity = C.night * clear * 0.95;
    // 16 · lluvia
    const rk = Math.max(C.rainK, C.stormK), rn = Math.floor(X.rainD.length * cl(rk * 1.1, 0, 1) * (self.HM_LITE ? 0.45 : 1)), wx = W ? W.dir.x * W.k * 6 : 0, wz = W ? W.dir.z * W.k * 6 : 0;
    { const P = X.rain.geometry.attributes.position; for (let i = 0; i < rn; i++) { const d = X.rainD[i]; d[1] -= dt * 22; if (d[1] < 0) { d[1] += 22; d[0] = rnd(-18, 18); d[2] = rnd(-18, 18); } const x = cam0.x + d[0], y = Math.max(LY, cam0.y - 8 + d[1]), z = cam0.z + d[2]; P.setXYZ(i * 2, x, y, z); P.setXYZ(i * 2 + 1, x - wx * 0.03, y + 0.55, z - wz * 0.03); } P.needsUpdate = true; X.rain.geometry.setDrawRange(0, rn * 2); X.rain.visible = rn > 0; X.rain.material.color.copy(sky.fog).lerp(WHITE, 0.4); }
    if (rk > 0.2) for (let k = 0; k < 2; k++) if (Math.random() < rk) { const S = X.spl.find(o => o.t <= 0); if (S) { S.t = 1; S.m.position.set(pl.pos.x + rnd(-7, 7), LY + 0.02, pl.pos.z + rnd(-7, 7)); } }
    for (const S of X.spl) { if (S.t <= 0) { S.m.material.opacity = 0; continue; } S.t -= dt * 3; S.m.scale.setScalar(1 + (1 - S.t) * 3); S.m.material.opacity = S.t * 0.7; }
    for (const m of X.pud) { m.material.opacity = cl(C.wet * 1.4 - 0.15, 0, 0.75); m.material.color.copy(sky.mid).lerp(sky.top, 0.4).lerp(WHITE, 0.1); m.visible = m.material.opacity > 0.01; }
    // gotas de las hojas cuando para de llover
    const drip = C.wet > 0.25 && rk < 0.15 ? C.wet : 0;
    for (const D of X.drip) { if (!D.m.visible) { if (Math.random() < drip * dt * 1.5) { const a = rnd(0, 6.3), r = rnd(0.8, 4); D.m.position.set(cx + Math.cos(a) * r, LY + rnd(6, 8.5), cz + Math.sin(a) * r); D.v = 0; D.m.visible = true; } continue; } D.v += 20 * dt; D.m.position.y -= D.v * dt; if (D.m.position.y < LY) { D.m.visible = false; const S = X.spl.find(o => o.t <= 0); if (S) { S.t = 0.6; S.m.position.set(D.m.position.x, LY + 0.02, D.m.position.z); } } }
    // 20 · nieve
    const sn = Math.floor(X.snowD.length * cl(C.wk || 0, 0, 1) * (self.HM_LITE ? 0.45 : 1));
    { const P = X.snow.geometry.attributes.position; for (let i = 0; i < sn; i++) { const d = X.snowD[i]; d[1] -= dt * 1.4; d[0] += (wx * 0.15 + Math.sin(now + d[3]) * 0.3) * dt; d[2] += (wz * 0.15 + Math.cos(now * 0.8 + d[3]) * 0.3) * dt; if (d[1] < 0) { d[1] += 20; d[0] = rnd(-20, 20); d[2] = rnd(-20, 20); } P.setXYZ(i, cam0.x + d[0], Math.max(LY + 0.02, cam0.y - 6 + d[1]), cam0.z + d[2]); } P.needsUpdate = true; X.snow.geometry.setDrawRange(0, sn); X.snow.visible = sn > 0; }
    // suelo y pasto: mojados, otoño, nieve
    try { const gm = mat(0x6f8f4e); if (!X.g0) X.g0 = gm.color.clone(); _c.copy(X.g0).lerp(new T.Color(0x8a7a3e), C.season === 'otono' ? 0.4 : C.season === 'invierno' ? 0.25 : 0).multiplyScalar(1 - C.wet * 0.25).lerp(new T.Color(0xf0f4f8), C.snowK * 0.85); gm.color.lerp(_c, Math.min(1, dt * 0.5)); } catch (er) {}
    try { const gr = e.S.grass; if (gr) { if (!X.gr0) X.gr0 = gr.material.color.clone(); _c.copy(X.gr0).lerp(new T.Color(0xc9b25a), C.season === 'otono' ? 0.45 : 0).lerp(new T.Color(0x9fae8a), C.season === 'invierno' ? 0.4 : 0).multiplyScalar(1 - C.wet * 0.18).lerp(new T.Color(0xf4f7fa), C.snowK * 0.75); gr.material.color.lerp(_c, Math.min(1, dt * 0.5)); } } catch (er) {}
    // 17 · niebla baja que se abre a tu paso
    const fk = Math.max(C.mornK, C.fogK);
    for (const s of X.fog) { const d = Math.hypot(s.position.x - pl.pos.x, s.position.z - pl.pos.z); if (d > 34) { const a = rnd(0, 6.3), r = rnd(8, 30); s.position.set(pl.pos.x + Math.cos(a) * r, LY + rnd(0.15, 0.5), pl.pos.z + Math.sin(a) * r); } s.position.x += (W ? W.dir.x * W.k * 0.6 : 0.2) * dt; s.position.z += (W ? W.dir.z * W.k * 0.6 : 0) * dt; s.material.opacity = fk * 0.45 * cl((d - 2.5) / 4, 0, 1) * cl((s.position.distanceTo(cam0) - 5) / 6, 0, 1); s.material.color.copy(sky.fog).lerp(WHITE, 0.3); s.visible = fk > 0.01; }
    // 18 · viento visible
    const gust = W ? W.gust : 0;
    for (const S of X.streak) { if (S.t <= 0) { if (gust > 0.3 && Math.random() < dt * gust * 3) { S.t = 1; S.p.set(cam0.x + rnd(-10, 10) - (W ? W.dir.x * 8 : 0), LY + rnd(0.5, 4), cam0.z + rnd(-10, 10) - (W ? W.dir.z * 8 : 0)); } S.m.visible = false; continue; } S.t -= dt * 0.9; S.p.x += (W ? W.dir.x : 1) * 9 * dt; S.p.z += (W ? W.dir.z : 0) * 9 * dt; S.m.position.copy(S.p); S.m.rotation.set(0, -Math.atan2(W ? W.dir.z : 0, W ? W.dir.x : 1), 0); S.m.material.opacity = Math.sin(S.t * Math.PI) * 0.22 * dk; S.m.visible = true; }
    for (const s of X.seeds) { const p = s.p; p.x += ((W ? W.dir.x * (0.6 + W.k * 2.5) : 0.5) + Math.sin(now * 1.3 + s.ph) * 0.3) * dt; p.z += ((W ? W.dir.z * (0.6 + W.k * 2.5) : 0) + Math.cos(now + s.ph) * 0.3) * dt; p.y += (Math.sin(now * 0.7 + s.ph) * 0.15 + 0.03) * dt;
      if (Math.hypot(p.x - cx, p.z - cz) > 34 || p.y > LY + 7) p.set(cx + rnd(-25, 25), LY + rnd(0.3, 1.5), cz + rnd(-25, 25)); s.s.position.copy(p); s.s.material.opacity = dk * (1 - rk) * (C.season === 'invierno' ? 0 : 0.85); }
    // 47 · sombras de hojas y rayos de luz
    const lit = dk * (1 - Math.max(rk, C.fogK * 0.7)) * (C.season === 'invierno' ? 0.4 : 1);
    X.dapple.material.opacity = lit * 0.75; X.dapple.material.map.offset.set(Math.sin(now * 0.8) * 0.006 * (1 + (W ? W.k * 3 : 0)), Math.cos(now * 0.6) * 0.006 * (1 + (W ? W.k * 3 : 0))); X.dapple.rotation.z = Math.sin(now * 0.3) * 0.02;
    const low = C.hour < 9.5 || C.hour > 16 ? 1.6 : 1;
    for (const R of X.rays) { R.m.rotation.y = Math.atan2(cam0.x - R.m.position.x, cam0.z - R.m.position.z); R.m.material.opacity = lit * 0.09 * low * (0.65 + 0.35 * Math.sin(now * 0.9 + R.ph)); }
    // 19 · tormenta: rayos y trueno
    if (C.stormK > 0.5) { C.boltT = (C.boltT || rnd(5, 12)) - dt; if (C.boltT <= 0) { C.boltT = rnd(6, 15); C.flash = 1; const d = rnd(0.4, 2.4); setTimeout(() => thunder(d), d * 1000); } }
  }
  function thunder(d) { try { if (!SFX.on || !SFX.ctx || !SFX.noise) return; const c = SFX.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime; s.buffer = SFX.noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 160 - d * 30; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5 / (1 + d), t0 + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.6 + d); s.connect(f); f.connect(g); g.connect(SFX.out || c.destination); s.start(t0); s.stop(t0 + 3.2 + d); } catch (e) {} }

  /* ---------- 46 · plano de cine al llegar, y la cámara se acerca bajo la copa ---------- */
  const CIN = { t: 0, was: false, done: false, from: V() };   // el plano de cine solo la primera vez que llegas en la sesión
  function cineTick(dt) {
    const h = here(); if (h && !CIN.was && !CIN.done) { CIN.done = true; const e = E(); CIN.t = 3.4; CIN.from.set(e.EX - 26, e.LY + 15, e.EZ - 34); } CIN.was = h;
    if (CIN.t > 0) { CIN.t -= dt; const e = E(), u = sm(1 - CIN.t / 3.4), look = V(e.EX, e.LY + 6, e.EZ).lerp(pl.pos.clone().add(V(0, 1.4, 0)), u); camera.position.lerpVectors(CIN.from, camera.position.clone(), u); camera.lookAt(look); }
    try { const e = E(), d = Math.hypot(pl.pos.x - e.EX, pl.pos.z - e.EZ), idle = (self.HM_VIDA && HM_VIDA.M.idle) || 0; X.zoom = lerp(X.zoom || 0, h && d < 6 && idle > 3 ? -1.7 : 0, Math.min(1, dt * 0.6)); if (self.HM_CAMX) self.HM_CAMX.d = (self.HM_CAMX.d || 0) + X.zoom; else if (X.zoom < -0.05) self.HM_CAMX = { d: X.zoom, p: 0 }; } catch (er) {}
  }

  /* ---------- botón 🌦 ---------- */
  const css = document.createElement('style');
  css.textContent = '#cliBtn{position:fixed;right:calc(8px + env(safe-area-inset-right,0px));top:calc(41vh + 162px);z-index:71;width:52px;height:46px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(14,12,22,.78);color:#fff;font-size:20px;display:none}' +
    '#cliP{position:fixed;left:50%;transform:translateX(-50%);top:calc(58px + env(safe-area-inset-top,0px));z-index:73;display:none;width:min(94vw,440px);max-height:calc(100vh - 140px);overflow:auto;background:rgba(14,12,22,.94);border:1px solid rgba(207,227,255,.4);border-radius:16px;padding:12px;font:600 13px/1.25 system-ui,sans-serif;color:#ece6da}#cliP.open{display:block}#cliP h4{margin:0 0 6px;color:#cfe3ff;font-size:15px}#cliP .r{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}#cliP .r span{min-width:70px;color:#b9b2a6;font-weight:500}#cliP button{all:unset;cursor:pointer;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.18)}#cliP button.on{background:rgba(207,227,255,.22);border-color:#cfe3ff}#cliP .now{color:#b9b2a6;font-weight:500}' +
    'html.hm-rep #cliBtn{visibility:hidden}';
  document.head.appendChild(css);
  const cb = document.createElement('button'); cb.type = 'button'; cb.id = 'cliBtn'; cb.textContent = '🌦'; cb.setAttribute('aria-label', 'Clima y hora');
  const cp = document.createElement('div'); cp.id = 'cliP';
  const ROWS = [['hora', 'Hora', [['auto', 'Ciclo'], ['amanecer', 'Amanecer'], ['dia', 'Día'], ['atardecer', 'Atardecer'], ['noche', 'Noche']]], ['dia', 'Un día dura', [[300, '5 min'], [600, '10 min'], [1200, '20 min']]],
    ['clima', 'Clima', [['auto', 'Cambia solo'], ['despejado', 'Despejado'], ['lluvia', 'Lluvia'], ['niebla', 'Niebla'], ['tormenta', 'Tormenta'], ['nieve', 'Nieve']]], ['estacion', 'Estación', [['auto', 'Cambia sola'], ['primavera', 'Primavera'], ['verano', 'Verano'], ['otono', 'Otoño'], ['invierno', 'Invierno']]], ['musica', 'Música', [[true, 'Sí'], [false, 'No']]]];
  const fmtH = h => { const H = Math.floor(h), M = Math.floor((h - H) * 60); return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'); };
  function draw() { cp.innerHTML = '<h4>🌦 Clima y hora</h4><div class="now">Ahora: ' + fmtH(C.hour) + ' · ' + SN[C.season] + ' · ' + C.weather + '</div>' + ROWS.map(([k, n, L]) => '<div class="r"><span>' + n + '</span>' + L.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}" class="${String(CFG[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('') + '</div>').join(''); }
  for (const el of [cb, cp]) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  cb.addEventListener('click', e => { e.preventDefault(); draw(); cp.classList.toggle('open'); cb.blur(); });
  cp.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; let v = b.dataset.v; if (k === 'dia') v = +v; if (k === 'musica') v = v === 'true'; CFG[k] = v; saveCfg(); if (k === 'clima' && v !== 'auto') setWeather(v); draw(); });
  document.body.appendChild(cb); document.body.appendChild(cp);

  function showAll(v) {
    for (const k of ['hills', 'mt1', 'mt2', 'stars', 'moon', 'sunS', 'dapple']) if (X[k]) X[k].visible = v;
    for (const k of ['rain', 'snow']) if (X[k] && !v) X[k].visible = false;
    for (const L of [X.clouds, X.cshadow, X.rays]) if (L) for (const o of L) o.visible = v;
    for (const L of [X.fog, X.pud]) if (L) for (const o of L) if (!v) o.visible = false;
    for (const L of [X.seeds]) if (L) for (const o of L) o.s.visible = v;
    for (const L of [X.spl, X.streak, X.drip]) if (L) for (const o of L) { if (!v) { o.m.visible = false; o.t = 0; } else if (L === X.spl) o.m.visible = true; }
  }
  /* ---------- cada cuadro ---------- */
  const prevF = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF) prevF(dt, now);
    try {
      const h = here(); cb.style.display = h ? 'block' : 'none'; if (!h) cp.classList.remove('open');
      const e = E(); if (!e || !e.S.built) return; if (!X.built) build();
      if (h !== X.shown) { X.shown = h; showAll(h); }   // fuera del escenario no se ve nada de esto
      if (!h || paused()) return;
      const gdt = Math.min(0.05, dt) * (typeof SLOWM !== 'undefined' ? SLOWM.k : 1);
      climaTick(gdt, now); drawTick(gdt, now); cineTick(dt);
    } catch (er) { console.error('Clima', er); }
  };
})();
} catch (e) { console.error('Clima', e); }
