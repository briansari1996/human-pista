/* ---------- entrada ---------- */
const keys = new Set();
const edge = { jump: false, slide: false, staff: false, hit: false };
let petPress = false, medPress = false, jogMode = false;
let jumpHeldTouch = false, padJumpPrev = false, padSlidePrev = false, padStPrev = false, padHitPrev = false;
const touchMove = { x: 0, y: 0 };
const camIn = { dx: 0, dy: 0, last: -10 };
// sonidos sutiles generados al momento: pasos descalzos, aterrizajes y roce al deslizar
const SFX = { ctx: null, on: true, noise: null };
try { const v = localStorage.getItem('pk-sfx'); if (v !== null) SFX.on = v === '1'; } catch (e) {}
function sfxInit() {
  if (SFX.ctx) return;
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; SFX.ctx = new C();
    SFX.mo = SFX.ctx.createGain(); SFX.mo.connect(SFX.ctx.destination); for (const k of ['out', 'sout', 'vout']) { SFX[k] = SFX.ctx.createGain(); SFX[k].connect(SFX.mo); }   // general, efectos, pasos y voces
    const b = SFX.ctx.createBuffer(1, Math.floor(SFX.ctx.sampleRate * 0.4), SFX.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    SFX.noise = b; if (self.HM_SND) self.HM_SND();
  } catch (e) { SFX.ctx = null; }
}
function sfx(kind, vol) {
  if (!SFX.on || !SFX.ctx || !SFX.noise || vol <= 0.005) return;
  try {
    const c = SFX.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = SFX.noise; f.type = kind === 'slide' ? 'bandpass' : 'lowpass';
    f.frequency.value = kind === 'step' ? 700 + Math.random() * 400 : kind === 'land' ? 380 : 1800;
    src.playbackRate.value = kind === 'step' ? 1.5 + Math.random() * 0.4 : kind === 'land' ? 0.7 : 1.1;
    const len = kind === 'slide' ? 0.35 : kind === 'land' ? 0.22 : 0.09, t0 = c.currentTime;
    g.gain.setValueAtTime(Math.min(0.6, vol), t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + len);
    src.connect(f); f.connect(g); g.connect((kind === 'step' ? SFX.sout : SFX.out) || c.destination); src.start(t0); src.stop(t0 + len + 0.02);
  } catch (e) {}
}
addEventListener('pointerdown', sfxInit, { once: true }); addEventListener('keydown', sfxInit, { once: true });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  const k = e.code;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
  if (!e.repeat) {
    if (k === 'Space') edge.jump = true;
    if (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'KeyC') edge.slide = true;
    if (k === 'KeyF' || k === 'KeyJ') edge.hit = true;
    if (k === 'KeyE') petPress = true;
    if (k === 'KeyM') medPress = true;
    if (k === 'KeyZ') { jogMode = !jogMode; flash(jogMode ? 'Trote' : 'Correr'); }
  }
  keys.add(k);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

// cámara con mouse / dedo derecho; joystick con dedo izquierdo
let joyId = null, joyO = { x: 0, y: 0 }; const camPtrs = new Map();
const stick = $('#stick'), knob = $('#knob');
canvas.addEventListener('pointerdown', e => {
  canvas.focus();
  if (e.pointerType === 'touch' && !isTouch) document.documentElement.classList.add('touch');
  if ((e.pointerType === 'touch') && e.clientX < innerWidth * 0.45 && joyId === null) {
    joyId = e.pointerId; joyO = { x: e.clientX, y: e.clientY };
    stick.style.display = 'block'; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; knob.style.transform = '';
  } else { camPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); }
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === joyId) {
    let dx = e.clientX - joyO.x, dy = e.clientY - joyO.y; const d = Math.hypot(dx, dy), R = 50;
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    touchMove.x = dx / R; touchMove.y = -dy / R;
  } else if (camPtrs.has(e.pointerId)) {
    const p = camPtrs.get(e.pointerId);
    camIn.dx += e.clientX - p.x; camIn.dy += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  }
});
function endPtr(e) {
  if (e.pointerId === joyId) { joyId = null; touchMove.x = touchMove.y = 0; stick.style.display = 'none'; }
  camPtrs.delete(e.pointerId);
}
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
function touchBtn(el, down, up) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.classList.add('down'); down(); });
  const u = () => { el.classList.remove('down'); up && up(); };
  el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u);
}
touchBtn($('#bJump'), () => { edge.jump = true; jumpHeldTouch = true; }, () => { jumpHeldTouch = false; });
touchBtn($('#bSlide'), () => { edge.slide = true; });
touchBtn($('#bHit'), () => { edge.hit = true; });
touchBtn($('#bPet'), () => { petPress = true; });
touchBtn($('#bMed'), () => { medPress = true; });

function readInput() { const r = readInput0(); return self.HM_INPUT ? self.HM_INPUT(r) : r; }   // StudioHuman: si manejas al lobo, el niño recibe su propia entrada (te sigue)
function readInput0() {
  let x = 0, y = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  { const km = Math.hypot(x, y), cap = keys.has('ControlLeft') || keys.has('ControlRight') ? 0.34 : jogMode ? 0.62 : 1;   // Ctrl: caminar · Z: trote
    if (km > cap) { x *= cap / km; y *= cap / km; } }
  x += touchMove.x; y += touchMove.y;
  let jumpHeld = keys.has('Space') || jumpHeldTouch;
  let pads = [];
  try { pads = navigator.getGamepads ? (navigator.getGamepads() || []) : []; } catch (e) { pads = []; }
  for (const gp0 of pads) {
    if (!gp0) continue; const gp = self.HM_PADX ? self.HM_PADX(gp0) : gp0;   // HC8: botones del mando a tu gusto
    const dz = v => Math.abs(v) < 0.15 ? 0 : v;
    x += dz(gp.axes[0]); y -= dz(gp.axes[1]);
    const cx = dz(gp.axes[2] || 0), cy = dz(gp.axes[3] || 0);
    if (cx || cy) { camIn.dx += cx * 14; camIn.dy += cy * 9; }
    const j = gp.buttons[0] && gp.buttons[0].pressed, s = gp.buttons[1] && gp.buttons[1].pressed, hB = gp.buttons[2] && gp.buttons[2].pressed;
    if (hB && !padHitPrev) edge.hit = true; padHitPrev = hB;
    if (j && !padJumpPrev) edge.jump = true; if (s && !padSlidePrev) edge.slide = true;
    const stB = gp.buttons[3] && gp.buttons[3].pressed; if (stB && !padStPrev) { if (combatActive()) CIN.ctr = true; else petPress = true; } padStPrev = stB;   // Y: acariciar
    padJumpPrev = j; padSlidePrev = s; jumpHeld = jumpHeld || j;
    padCommands(gp);                                // órdenes a las mascotas con la cruceta
    break;
  }
  const out = { x, y, jump: edge.jump, slide: edge.slide, jumpHeld };
  out.attack = edge.staff; out.hit = edge.hit;
  edge.jump = edge.slide = edge.staff = edge.hit = false;
  return out;
}

/* ---------- cámara ---------- */
const cam = { yaw: Math.PI, pitch: 0.32, dist: 6.2, cur: new V3(), ahead: new V3(), side: 0, idleT: 0 };
const camTarget = new V3();
/* v9d · cámara que no atraviesa objetos (la usan el juego y el prólogo)
   1) Lo grande que tapa (muros, rocas, ruinas, techos) acerca la cámara.
   2) Lo delgado (troncos, postes) no la acerca de golpe al pasar, pero la cámara nunca puede quedar DENTRO: si caería dentro, se pone delante.
   3) Se acerca al instante (nunca se ve por dentro) y vuelve despacio.
   4) Revisa también el borde de la imagen (el plano cercano), no solo el centro. */
const CAMR = 0.32;                                                     // radio de la "burbuja" de la cámara
function camFit(from, off, want, C, dt) {
  const ox = off.x, oy = off.y, oz = off.z, R = CAMR, cand = [];
  const x0 = from.x, y0 = from.y, z0 = from.z, x1 = x0 + ox * want, y1 = y0 + oy * want, z1 = z0 + oz * want;
  const mnx = Math.min(x0, x1) - R, mxx = Math.max(x0, x1) + R, mny = Math.min(y0, y1) - R, mxy = Math.max(y0, y1) + R, mnz = Math.min(z0, z1) - R, mxz = Math.max(z0, z1) + R;
  for (const b of boxes) if (b.id && !b.inv && b.max.x > mnx && b.min.x < mxx && b.max.y > mny && b.min.y < mxy && b.max.z > mnz && b.min.z < mxz) cand.push(b);
  const big = b => !b.tree && (b.max.x - b.min.x > 0.9 || b.max.z - b.min.z > 0.9);
  const inB = (b, x, y, z, r) => x > b.min.x - r && x < b.max.x + r && y > b.min.y - r && y < b.max.y + r && z > b.min.z - r && z < b.max.z + r;
  let hard = want;
  const N = Math.max(12, Math.ceil(want / 0.15));
  for (let i = 1; i <= N; i++) {                                         // 1) algo grande entre el personaje y la cámara
    const t = want * i / N, x = x0 + ox * t, y = y0 + oy * t, z = z0 + oz * t;
    if (y < 0.25 || cand.some(b => big(b) && inB(b, x, y, z, R))) { hard = Math.max(0.9, t - R); break; }
  }
  for (let g = 0; g < 40; g++) {                                         // 2) la cámara no puede quedar dentro de nada (tampoco de un tronco)
    const x = x0 + ox * hard, y = y0 + oy * hard, z = z0 + oz * hard; let ins = false;
    for (const b of cand) if (inB(b, x, y, z, R)) { ins = true; break; }
    if (!ins || hard <= 0.9) break; hard = Math.max(0.9, hard - 0.15);
  }
  if (!isFinite(C.coll)) C.coll = hard;
  C.coll = hard < C.coll ? hard : C.coll + (hard - C.coll) * (1 - Math.exp(-dt * 2.4));   // 3) entra al instante, vuelve suave
  return Math.min(hard, C.coll, want);
}
function updateCamera(dt, now) { const F = self.HM_CAMPL ? self.HM_CAMPL() : null; updateCameraFor(dt, now, F || pl); }   // la cámara sigue a quien manejas
function updateCameraFor(dt, now, pl) {
  const CC = self.HM_CAMC ? self.HM_CAMC(pl, dt) : null;            // Ajustes → Cámara (33s): distancia, altura e inclinación por situación
  if (camIn.dx || camIn.dy) {
    cam.yaw -= camIn.dx * 0.0055 * P.sens; cam.pitch += camIn.dy * 0.0045 * P.sens;
    cam.pitch = Math.max(-0.35, Math.min(1.25, cam.pitch)); camIn.dx = camIn.dy = 0; camIn.last = now;
  } else {
    // la cámara se pone sola detrás del personaje; el dedo/mouse manda y la cámara retoma al soltar
    const since = now - camIn.last, blend = clamp((since - 0.5) / 0.8, 0, 1);
    const hs = Math.hypot(pl.vel.x, pl.vel.z), st = pl.state;
    if (blend > 0 && hs > 1 && !pl.guard && st !== 'climb' && st !== 'wallclimb' && st !== 'wallslide') {   // en guardia la cámara no gira sola
      const dirA = st === 'wallrun' ? Math.atan2(pl.wallT.x, pl.wallT.z) : Math.atan2(pl.vel.x, pl.vel.z);
      let d = dirA + Math.PI - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      const facing = Math.max(0.12, (1 + Math.cos(d)) / 2);            // casi no gira si corres hacia la cámara
      const rate = 3.2 * clamp(hs / P.speed, 0.35, 1.2) * facing * blend * (CC ? CC.follow : 1);
      cam.yaw += d * (1 - Math.exp(-dt * rate));
    }
    if (blend > 0) {
      const wantPitch = CC ? (!pl.ground && pl.vel.y < -6 ? CC.p + 0.16 : st === 'wallrun' ? CC.p * 0.7 : CC.p) : !pl.ground && pl.vel.y < -6 ? 0.5 : st === 'wallrun' ? 0.22 : 0.32;
      cam.pitch += (wantPitch + (self.HM_CAMX ? self.HM_CAMX.p || 0 : 0) - cam.pitch) * (1 - Math.exp(-dt * 1.6 * blend));
    }
  }
  { const hsC = Math.hypot(pl.vel.x, pl.vel.z), sprint = pl.ground ? clamp((hsC - 4.5) / Math.max(1, P.speed - 4.5), 0, 1) : (pl.state === 'dodge' ? 1 : 0);
    const base = (innerWidth < innerHeight ? 79 : 69) + MJ.fov + (CC ? CC.fov : 0), fov = base + 7 * sprint + (self.HM_FOVX || 0);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 3)); camera.updateProjectionMatrix(); } }
  // distancia según lo que hace: cerca quieto, más lejos corriendo y en el aire, cerca en guardia
  { const hsC = Math.hypot(pl.vel.x, pl.vel.z), run = clamp((hsC - 2) / Math.max(1, P.speed - 2), 0, 1);
    const want = TL.on || TL.testing ? TL.camD : CC && CINE.t <= 0 ? (pl.guard ? CC.fight : CC.d + (pl.state === 'wallrun' ? 0.4 : 0)) * (CC.lobo ? 1 : pl.camK || 1) : (CINE.t > 0 ? 4.2 : pl.guard ? (ARENA.on ? 7.2 : 5.3) * MJ.camFight : (pl.ground ? lerp(5.1, 6.9, run) : 6.8) + (pl.state === 'wallrun' ? 0.4 : 0)) * MJ.camDist * (pl.camK || 1) * (self.HM_CAMK || 1.22);
    cam.dist += (want + (self.HM_CAMX ? self.HM_CAMX.d || 0 : 0) - cam.dist) * (1 - Math.exp(-dt * 1.8));
    // mira un poco hacia adelante de donde va, y se corre hacia el lado de adentro de las curvas
    const k = Math.min(0.9, hsC * 0.12), ax = hsC > 0.3 ? pl.vel.x / hsC * k : 0, az = hsC > 0.3 ? pl.vel.z / hsC * k : 0;
    cam.ahead.x += (ax - cam.ahead.x) * (1 - Math.exp(-dt * 2.5)); cam.ahead.z += (az - cam.ahead.z) * (1 - Math.exp(-dt * 2.5));
    cam.side += (clamp(-(AN.bank || 0) / 0.4, -1, 1) * 0.55 - cam.side) * (1 - Math.exp(-dt * 2));
    // quieto un buen rato: la cámara gira muy despacio alrededor del monje
    cam.idleT = pl.state === 'idle' && !TL.on && (!CC || CC.orbit) && now - camIn.last > 3 ? cam.idleT + dt : 0;
    if (cam.idleT > 6) cam.yaw += dt * 0.06 * Math.min(1, (cam.idleT - 6) / 3); }
  const lfx = Math.cos(pl.face), lfz = -Math.sin(pl.face);
  { const C = cam.sm || (cam.sm = { vx: 0, vy: 0, vz: 0, gy: pl.pos.y, hh: 1.55, who: null, coll: cam.dist, cv: 0 });
    if (C.who !== pl) { C.who = pl; C.gy = pl.pos.y; C.vx = C.vy = C.vz = 0; }
    const st = pl.state, onWall = st === 'climb' || st === 'wallclimb' || st === 'wallrun' || st === 'wallslide';
    if (pl.ground || onWall || pl.pos.y < C.gy || (self.HM_CAMX && self.HM_CAMX.follow)) C.gy += (pl.pos.y - C.gy) * (1 - Math.exp(-dt * (pl.ground || onWall ? 9 : 14)));   // referencia del suelo (si cae de un borde, la sigue)
    const hh = CC ? CC.h * (pl.h > 1 || CC.lobo ? 1 : 0.65) : pl.camY !== undefined ? pl.camY : pl.h > 1 ? 1.55 : 1.0; C.hh += (hh - C.hh) * (1 - Math.exp(-dt * 6));             // altura de la mirada sin saltos (barrida, rodar)
    const rise = Math.max(0, pl.pos.y - C.gy), f = 0.45 + 0.45 * smooth((rise - 1.5) / 3.5);                                  // en un salto normal la cámara sube a medias; si subes mucho, te sigue más
    camTarget.set(pl.pos.x + cam.ahead.x + lfx * cam.side, C.gy + rise * f + C.hh - 0.06 * Math.min(1, AN.land || 0) + (AN.stepOff || 0) * 0.6, pl.pos.z + cam.ahead.z + lfz * cam.side);
    const sd = (cur, v, to, t) => { const o = 2 / t, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), ch = cur - to, tmp = (v + o * ch) * dt; return [to + (ch + tmp) * e, (v - o * tmp) * e]; };
    if (!isFinite(cam.cur.x + cam.cur.y + cam.cur.z)) cam.cur.copy(camTarget);
    let r = sd(cam.cur.x, C.vx, camTarget.x, 0.075); cam.cur.x = r[0]; C.vx = r[1];
    r = sd(cam.cur.z, C.vz, camTarget.z, 0.075); cam.cur.z = r[0]; C.vz = r[1];
    r = sd(cam.cur.y, C.vy, camTarget.y, pl.ground ? 0.16 : 0.24); cam.cur.y = r[0]; C.vy = r[1]; }
  const off = new V3(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch));
  let dist = cam.dist;
  dist = camFit(cam.cur, off, cam.dist, cam.sm || (cam.sm = {}), dt);   // v9d: la cámara no atraviesa objetos ni se mete dentro de ellos
  camera.position.copy(cam.cur).addScaledVector(off, dist);
  if (HIT.shake > 0.003) { camera.position.x += (Math.random() - 0.5) * HIT.shake; camera.position.y += (Math.random() - 0.5) * HIT.shake; HIT.shake *= Math.exp(-dt * 14); }   // temblor al conectar un golpe
  camera.lookAt(cam.cur);
  sky.position.copy(camera.position);
  { const so = self.HM_SUNOFF; sun.position.set(pl.pos.x + (so ? so[0] : 30), pl.pos.y + (so ? so[1] : 55), pl.pos.z + (so ? so[2] : 18)); } sun.target.position.copy(pl.pos);   // v15: dirección del sol (Visual)
  rim.position.set(2 * pl.pos.x - camera.position.x, pl.pos.y + 3, 2 * pl.pos.z - camera.position.z); rim.target.position.copy(pl.pos);
}
