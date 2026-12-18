/* ---------- mascotas: un lobo y un gato que se van domesticando ---------- */
// ganan confianza si te acercas con calma y los acaricias (E); si corres hacia ellos se asustan.
// con confianza completa te siguen por el parque. El progreso queda guardado en el navegador.
// cada especie tiene una ficha (tamaño, velocidad, cuánto salta). Todo lo que la mascota puede hacer sale de esa ficha,
// así el crecimiento (cría → adulto) y los niveles de vínculo solo tienen que escalar estos números.
// cada una tiene además un ánimo que cambia con lo que pasa (energía, cariño, curiosidad, miedo, entusiasmo)
// y un carácter propio (valiente o asustadiza, juguetona o tranquila, conversadora o silenciosa).
const PETS = [];
const PET_SPECIES = {
  dog: { noun: 'lobo', scale: 1, legLen: 0.24, radius: 0.27, walk: 1.7, run: 7.5, jumpUp: 0.95, jumpDown: 2.2, jumpFar: 1.5, color: 0xffb35c },
  cat: { noun: 'gato', scale: 0.78, legLen: 0.19, radius: 0.2, walk: 1.25, run: 7.0, jumpUp: 1.65, jumpDown: 3.6, jumpFar: 2.0, color: 0x9ad8e8 },
  fox: { noun: 'zorro', scale: 0.9, legLen: 0.22, radius: 0.22, walk: 1.4, run: 7.6, jumpUp: 1.3, jumpDown: 3.0, jumpFar: 2.3, color: 0xff7a3d },
  bird: { noun: 'ave', scale: 0.5, legLen: 0.14, radius: 0.12, walk: 0.8, run: 8, jumpUp: 9, jumpDown: 9, jumpFar: 9, color: 0x9ffff2 },
};
function petStats(P) { const o = petStats0(P), k = P.dog ? self.HM_WOLFK || 1 : 1; if (k !== 1) { o.walk *= k; o.run *= k; o.jumpUp *= k; o.jumpDown *= k; o.jumpFar *= k; } return o; }   // StudioHuman: fuentes nuevas
function petStats0(P) {                          // capacidades actuales: especie × crecimiento (1 = adulto)
  const S = PET_SPECIES[P.kind], g = P.growth, a = petAgi(P), j = (0.8 + 0.3 * a) * (abil(P, 'equilibrio') ? 1.2 : 1);   // con nivel gana agilidad y saltos más seguros
  const W = P.dog ? WPH[petPhase(P)] : null, gr = W ? Math.min(g, 1) : g, wr = W ? W.run : 1, wj = W ? W.jump : 1;   // el lobo grande corre y salta más (su tamaño ya no lo escala de más)
  return { radius: Math.min(0.32, S.radius * g), walk: S.walk * (0.75 + 0.25 * gr) * (W ? 0.9 + 0.1 * W.run : 1), run: S.run * (0.55 + 0.45 * gr) * (0.85 + 0.15 * a) * wr, jumpUp: S.jumpUp * gr * j * wj, jumpDown: S.jumpDown * gr * j * wj, jumpFar: S.jumpFar * gr * j * wj,
    jp: Math.max(0.12, 0.9 - 0.5 * a - (abil(P, 'explora') || abil(P, 'equilibrio') ? 0.25 : 0) - 0.15 * P.pers.play * a),
    hb: (0.4 + 1.6 * a * (0.4 + P.pers.play) + (abil(P, 'explora') || abil(P, 'equilibrio') ? 0.5 : 0)) * (0.5 + Math.random()) };   // jp: cuánto le «cuesta» saltar · hb: cuánto le gusta saltar vallas (varía cada vez)
}
/* ---------- navegación de las mascotas: mapa de alturas + búsqueda de caminos (A*) con saltos ---------- */
// el parque se divide en celdas de 50 cm y cada una guarda la altura que se puede pisar (suelo, cajas, escalones).
// el camino camina entre celdas de altura parecida y salta subidas, bajadas, huecos y vallas bajas según lo que la especie alcanza.
const NAV = (() => {
  const X0 = -92, Z0 = -92, C = 0.5, W = 368, H = 368, N = W * H, STEP = 0.35;
  const h = new Float32Array(N), wall = new Uint8Array(N);
  const PREF = self.HM_NAVPREF || null;                               // HC2: senderos pintados en HumanCreator
  const solids = boxes.filter(b => b.id).sort((a, b) => a.min.y - b.min.y);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = X0 + (i + 0.5) * C, z = Z0 + (j + 0.5) * C; let s = 0;
    for (const b of solids) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.min.y <= s + 0.3 && b.max.y > s) s = b.max.y;   // un dintel en altura no tapa el suelo de abajo
    h[j * W + i] = s;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {           // 1: pegada a un muro (se evita); 2: borde del parque (no se pisa)
    const k = j * W + i;
    if (i === 0 || j === 0 || i === W - 1 || j === H - 1) { wall[k] = 2; continue; }
    for (const n of [k + 1, k - 1, k + W, k - W]) if (h[n] - h[k] > 0.5) { wall[k] = 1; break; }
    if ((h[k + 1] - h[k] > 0.5 && h[k - 1] - h[k] > 0.5) || (h[k + W] - h[k] > 0.5 && h[k - W] - h[k] > 0.5)) wall[k] = 3;   // 3: rendija angosta (se salta por encima, no se pisa)
  }
  const cellOf = (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  const cx = k => X0 + (k % W + 0.5) * C, cz = k => Z0 + (Math.floor(k / W) + 0.5) * C;
  const hAt = (x, z) => { const k = cellOf(x, z); return k < 0 ? 0 : h[k]; };
  function near(x, z, y, R) {                     // celda pisable más cercana a (x, z) con la altura y
    const k0 = cellOf(x, z); if (k0 < 0) return -1;
    const i0 = k0 % W, j0 = (k0 - i0) / W; let best = -1, bd = 1e9;
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const i = i0 + di, j = j0 + dj; if (i < 1 || j < 1 || i >= W - 1 || j >= H - 1) continue;
      const k = j * W + i; if (wall[k] >= 2 || Math.abs(h[k] - y) > 0.4) continue;
      const d = Math.hypot(cx(k) - x, cz(k) - z) + (wall[k] ? 0.4 : 0); if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  function randomGround(x, z, r0, r1) {           // un punto al nivel del suelo para pasear
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), k = cellOf(x + Math.cos(a) * r, z + Math.sin(a) * r); if (k >= 0 && h[k] <= 0.25 && !wall[k]) return k; }
    return -1;
  }
  const okAt = (x, z, y) => { const k = cellOf(x, z); return k >= 0 && wall[k] < 2 && Math.abs(h[k] - y) < 0.3; };
  // A* sobre la grilla
  const g = new Float32Array(N), f = new Float32Array(N), from = new Int32Array(N), seen = new Uint32Array(N), done = new Uint32Array(N), viaJump = new Uint8Array(N), overH = new Float32Array(N);
  let stamp = 0; const heap = [];
  function hpush(k) { heap.push(k); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[k]) break; heap[i] = heap[p]; i = p; } heap[i] = k; }
  function hpop() {
    const top = heap[0], last = heap.pop(), n = heap.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && f[heap[c + 1]] < f[heap[c]]) c++; if (f[heap[c]] >= f[last]) break; heap[i] = heap[c]; i = c; } heap[i] = last; }
    return top;
  }
  const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  function find(sx, sz, sy, gx, gz, gy, st, maxExp) {
    const s = near(sx, sz, sy, 2); if (s < 0) return null;
    let goal = near(gx, gz, gy, 3); if (goal < 0) goal = cellOf(gx, gz); if (goal < 0) return null;
    stamp++; heap.length = 0;
    const tx = cx(goal), tz = cz(goal), hd = k => Math.hypot(cx(k) - tx, cz(k) - tz);
    g[s] = 0; f[s] = hd(s); from[s] = -1; viaJump[s] = 0; seen[s] = stamp; hpush(s);
    let best = s, bh = f[s], exp = 0, c = s;
    const relax = (n, ng, jmp, ov) => { if (seen[n] !== stamp || ng < g[n]) { seen[n] = stamp; g[n] = ng; f[n] = ng + hd(n); from[n] = c; viaJump[n] = jmp; overH[n] = ov; hpush(n); } };
    const kFar = Math.max(1, Math.floor(st.jumpFar / C + 1e-6));
    while (heap.length && exp < maxExp) {
      c = hpop(); if (done[c] === stamp) continue; done[c] = stamp; exp++;
      const hc = hd(c) + (wall[c] ? 0.8 : 0); if (hc < bh) { bh = hc; best = c; }   // si no llega, espera en un lugar despejado, no en una rendija
      if (c === goal) break;
      const ci = c % W, cj = (c - ci) / W, y0 = h[c];
      for (const [di, dj, dl] of D8) {
        let mx = -1e9;                                                     // lo más alto que cruzaría en el aire en esta dirección
        for (let k = 1; k <= kFar; k++) {
          if (k * dl * C > st.jumpFar + 1e-6) break;
          const i = ci + di * k, j = cj + dj * k; if (i < 0 || j < 0 || i >= W || j >= H) break;
          const n = j * W + i; if (wall[n] === 2) break;
          const hn = h[n], dh = hn - y0;
          if (k === 1 && Math.abs(dh) <= STEP && wall[n] !== 3) {          // caminar a la vecina
            if (di && dj && (Math.abs(h[c + di] - y0) > STEP || Math.abs(h[c + dj * W] - y0) > STEP)) break;   // no corta esquinas
            relax(n, g[c] + dl * C * (wall[n] ? 1.8 : 1) * (PREF && PREF[n] ? 0.55 : 1), 0, 0);   // HC2: por el sendero cuesta menos
            break;                                                         // si se puede caminar, el salto largo se decide desde la vecina
          }
          const base = Math.max(y0, hn);
          if (wall[n] !== 3 && dh <= st.jumpUp && -dh <= st.jumpDown && mx <= base + st.jumpUp + 0.1) {
            const hurdle = mx > base + 0.15, gap = k === 1 || mx < Math.min(y0, hn) - STEP || hurdle;   // subida, hueco o valla por encima
            const corner = di && dj && k === 1 && Math.max(h[c + di], h[c + dj * W]) > base + 0.15;
            if (gap && !corner) relax(n, g[c] + Math.max(0.6 * k * dl * C, k * dl * C + (st.jp === undefined ? 0.9 : st.jp) + Math.max(0, dh) * 0.9 + Math.max(0, -dh) * 0.35 + (wall[n] ? 0.5 : 0) + (hurdle ? 0.1 + 0.3 * (mx - base) - (st.hb === undefined ? 0.4 : st.hb) : 0)), 1, Math.max(mx, base));   // nunca gratis: así no hay caminos en círculo
          }
          mx = Math.max(mx, hn);
          if (mx > y0 + st.jumpUp + 0.1) break;                            // un muro más alto que su salto corta la dirección
        }
      }
    }
    const cells = []; for (let k = best; k >= 0; k = from[k]) { cells.push(k); if (k === s) break; } cells.reverse();
    return { cells, jumps: cells.map((k, i) => i ? viaJump[k] : 0), reached: best === goal, exhausted: best !== goal && exp >= maxExp, bestD: Math.hypot(cx(best) - tx, cz(best) - tz), exp };   // exhausted: no lo descartó, solo se le acabó el tiempo
  }
  function clear(a, b, r) {                       // línea recta caminable de a a b (centro y ambos costados del cuerpo)
    const ax = cx(a), az = cz(a), bx = cx(b), bz = cz(b), L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) return true;
    const px = -(bz - az) / L * r, pz = (bx - ax) / L * r, n = Math.ceil(L / 0.25);
    for (const o of [0, 1, -1]) {
      const k0 = cellOf(ax + px * o, az + pz * o); if (k0 < 0) return false; let prev = h[k0];
      for (let s = 1; s <= n; s++) {
        const u = s / n, k = cellOf(ax + (bx - ax) * u + px * o, az + (bz - az) * u + pz * o);
        if (k < 0 || wall[k] >= 2 || Math.abs(h[k] - prev) > STEP || (o === 0 && wall[k] && k !== b)) return false;
        prev = h[k];
      }
    }
    return true;
  }
  function waypoints(res) {                       // simplifica el camino: tramos rectos y cada salto con su punto de despegue
    const P = res.cells, J = res.jumps, out = []; let a = 0, last = 0;
    const put = (i, jump) => { const k = P[i], p = { x: cx(k), z: cz(k), y: h[k], jump: !!jump }; if (jump) { const L = P[i - 1]; p.lx = cx(L); p.lz = cz(L); p.ly = h[L]; p.over = overH[k]; } out.push(p); last = i; };
    for (let i = 1; i < P.length; i++) {
      if (J[i]) { if (last !== i - 1 && i - 1 > 0) put(i - 1); put(i, true); a = i; continue; }
      if (!clear(P[a], P[i], 0.22)) { if (i - 1 > a) { put(i - 1); a = i - 1; } else { put(i); a = i; } }
    }
    if (last !== P.length - 1) put(P.length - 1);
    return out;
  }
  function leap(x0, z0, y0, x1, z1, st, far) {     // salto directo de un punto a otro (para saltar junto al monje o hacia atrás)
    const k1 = cellOf(x1, z1); if (k1 < 0 || wall[k1] >= 2) return null;
    const y1 = h[k1], dh = y1 - y0, L = Math.hypot(x1 - x0, z1 - z0);
    if (dh > st.jumpUp || -dh > st.jumpDown || L > far) return null;
    let mx = -1e9; const n = Math.max(1, Math.ceil(L / 0.25));
    for (let s = 1; s < n; s++) { const k = cellOf(x0 + (x1 - x0) * s / n, z0 + (z1 - z0) * s / n); if (k < 0 || wall[k] === 2) return null; mx = Math.max(mx, h[k]); }
    const base = Math.max(y0, y1); if (mx > base + st.jumpUp + 0.1) return null;
    return { y: y1, over: Math.max(base, mx) };
  }
  function lineOK(x0, z0, x1, z1, y) {            // se puede ir corriendo en línea recta, sin muros ni desniveles
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 0.25)); let prev = y;
    for (let s = 1; s <= n; s++) { const k = cellOf(x0 + (x1 - x0) * s / n, z0 + (z1 - z0) * s / n); if (k < 0 || wall[k] >= 2 || Math.abs(h[k] - prev) > STEP) return false; prev = h[k]; }
    return true;
  }
  function climbSpot(tx, tz, ty, fy, R) {        // celda a la altura fy pegada a una pared que sube hasta ty (para trepar), cerca de (tx, tz)
    const k0 = cellOf(tx, tz); if (k0 < 0) return null;
    const i0 = k0 % W, j0 = (k0 - i0) / W, r = Math.round(R / C); let best = null, bd = 1e9;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const i = i0 + di, j = j0 + dj; if (i < 2 || j < 2 || i >= W - 2 || j >= H - 2) continue;
      const k = j * W + i; if (wall[k] >= 2 || Math.abs(h[k] - fy) > 0.35) continue;
      for (const [n, ox, oz] of [[k + 1, 1, 0], [k - 1, -1, 0], [k + W, 0, 1], [k - W, 0, -1]]) {
        if (wall[n] >= 2 || Math.abs(h[n] - ty) > 0.4 || h[n] - h[k] < 0.8) continue;
        const d = Math.hypot(cx(k) - tx, cz(k) - tz); if (d < bd) { bd = d; best = { x: cx(k), z: cz(k), y: h[k], nx: cx(n), nz: cz(n), ny: h[n], ox, oz }; }
      }
    }
    return best;
  }
  return { find, waypoints, near, randomGround, okAt, hAt, cx, cz, h, leap, lineOK, climbSpot };
})();
const heartTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d');
  g.fillStyle = '#ff6b9a'; g.beginPath(); g.moveTo(24, 40); g.bezierCurveTo(4, 26, 6, 8, 18, 10); g.bezierCurveTo(22, 11, 24, 15, 24, 17);
  g.bezierCurveTo(24, 15, 26, 11, 30, 10); g.bezierCurveTo(42, 8, 44, 26, 24, 40); g.fill(); return new THREE.CanvasTexture(c);
})();
const HEARTS = [];
for (let i = 0; i < 12; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; scene.add(sp); HEARTS.push({ sp, life: 0, v: new V3() }); }
function heart(p, n) {
  for (let k = 0; k < n; k++) { const h = HEARTS.find(o => o.life <= 0); if (!h) return; h.life = 1; h.sp.visible = true; h.sp.position.set(p.x + (Math.random() - 0.5) * 0.3, p.y + Math.random() * 0.2, p.z + (Math.random() - 0.5) * 0.3); h.v.set((Math.random() - 0.5) * 0.3, 0.7 + Math.random() * 0.4, (Math.random() - 0.5) * 0.3); }
}
// globos sobre la cabeza: ! (se sobresalta), ? (algo le llama la atención), Zz (duerme), ♪ (contento)
const EMO_TEX = {};
function emoTex(k) {
  if (EMO_TEX[k]) return EMO_TEX[k];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = 'rgba(26,24,40,.82)'; g.beginPath(); g.arc(32, 29, 25, 0, 6.283); g.fill();
  g.beginPath(); g.moveTo(25, 49); g.lineTo(31, 62); g.lineTo(39, 49); g.fill();
  g.fillStyle = { '!': '#ffb35c', '?': '#9ad8e8', z: '#c9b4ff', n: '#ff8fb5' }[k]; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = k === 'z' ? 'bold 24px sans-serif' : 'bold 34px sans-serif'; g.fillText({ '!': '!', '?': '?', z: 'Zz', n: '♪' }[k], 32, 30);
  return (EMO_TEX[k] = new THREE.CanvasTexture(c));
}
function emote(P, k, dur) { if (P.emoK === k && P.emoT > 0.3) { P.emoT = Math.max(P.emoT, dur); return; } P.emoK = k; P.emoT = dur; P.emoD = dur; P.emo.material.map = emoTex(k); P.emo.material.needsUpdate = true; }
/* ---------- voces de las mascotas: sonidos generados al momento, con distancia y lado ---------- */
// ladrido, gañido, quejido y jadeo del lobo; maullido, trino, bufido y ronroneo del gato. Cada animal tiene su propio tono.
const PV = { noise: null, purr: new Map() };
function pvNoise() {
  if (PV.noise || !SFX.ctx) return PV.noise;
  const c = SFX.ctx, b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (PV.noise = b);
}
function pvSpace(P) {                            // volumen según la distancia a la cámara y lado izquierdo/derecho
  const dx = P.pos.x - camera.position.x, dz = P.pos.z - camera.position.z, dy = P.pos.y - camera.position.y, d = Math.hypot(dx, dy, dz);
  return { g: 1.5 / (1 + d * 0.3), pan: clamp((dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw)) / Math.max(1, Math.hypot(dx, dz)), -1, 1) * 0.75 };
}
function pvOut(P, vol) {
  const c = SFX.ctx, s = pvSpace(P), v = s.g * vol; if (v < 0.01) return null;
  const g = c.createGain(); g.gain.value = v;
  if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = s.pan; g.connect(p); p.connect(SFX.vout || c.destination); } else g.connect(SFX.vout || c.destination);
  return g;
}
const VOICE_MAP = { fox: { bark: 'fyip', yip: 'fyip', meow: 'fyip', chirp: 'fyip' }, bird: { bark: 'tweet', yip: 'tweet', meow: 'tweet', chirp: 'tweet', whine: 'tweet', yelp: 'tweet', hiss: 'tweet', sigh: '', huff: '', grr: '', sniff: '', pant: '', lap: '' } };
function petVoice(P, kind, vol, delay) {
  const VM = VOICE_MAP[P.kind]; if (VM && kind in VM) { kind = VM[kind]; if (!kind) return; }
  if (P.dog && MJ.dogVoice < 1 && kind !== 'pant' && kind !== 'lap' && kind !== 'howl' && kind !== 'howlCub' && Math.random() >= MJ.dogVoice) return;   // «que ladre menos»
  if (kind === 'bark' || kind === 'yip' || kind === 'meow') P.barkT = 0.22 + (delay || 0);   // abre el hocico al ladrar o maullar
  if (!SFX.on || !SFX.ctx || SFX.ctx.state !== 'running') return;
  const c = SFX.ctx, t0 = c.currentTime + 0.01 + (delay || 0), VZ = P.dog && self.HM_LVOZ ? self.HM_LVOZ[kind === 'howlCub' ? 'howl' : kind] : null, lk = VZ && typeof VZ.l === 'number' ? Math.max(0.4, Math.min(2.5, VZ.l)) : 1;   // HC11: voz del lobo a tu gusto
  const pt = P.pitch * (P.dog ? self.HM_WPITCH || 1 : 1) * (VZ && typeof VZ.p === 'number' ? Math.max(0.5, Math.min(1.8, VZ.p)) : 1);
  try {
    const out = pvOut(P, (vol === undefined ? 1 : vol) * (P.dog ? 1.7 : 1)); if (!out) return;   // el lobo se oye más
    const osc = (type, f) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); return o; };
    const filt = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t0); b.Q.value = q || 0.7; return b; };
    const gain = (a, peak, end, start) => { const g = c.createGain(), s = t0 + (start || 0); g.gain.setValueAtTime(0.0001, t0); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(peak, s + a); g.gain.exponentialRampToValueAtTime(0.0001, s + end); return g; };
    const noise = () => { const s = c.createBufferSource(); s.buffer = pvNoise(); s.loop = true; return s; };
    const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); n[n.length - 1].connect(out); };
    const play = (nodes, end) => nodes.forEach(n => { n.start(t0); n.stop(t0 + end + 0.05); });
    if (kind === 'bark' || kind === 'yip') {                       // ladrido: golpe de voz que baja de tono + soplo
      const yip = kind === 'yip', f = (yip ? 720 : 410) * pt, L = yip ? 0.1 : 0.17;
      const o = osc('sawtooth', f * 1.3); o.frequency.exponentialRampToValueAtTime(f * 0.7, t0 + L);
      chain(o, filt('bandpass', 1050 * pt, 1.2), filt('lowpass', 2600), gain(0.012, yip ? 0.22 : 0.32, L));
      const n = noise(); chain(n, filt('bandpass', 1800, 0.7), gain(0.006, yip ? 0.08 : 0.14, L * 0.7));
      play([o, n], L);
    } else if (kind === 'fyip') {                                   // «ack» del zorro: agudo y nasal
      const f = 1150 * pt, o = osc('sawtooth', f); o.frequency.exponentialRampToValueAtTime(f * 0.55, t0 + 0.12);
      chain(o, filt('bandpass', 1500 * pt, 2.5), filt('lowpass', 3500), gain(0.008, 0.2, 0.13)); play([o], 0.13);
    } else if (kind === 'tweet') {                                  // trino corto del ave
      const f = (2300 + Math.random() * 900) * pt, o = osc('sine', f); o.frequency.exponentialRampToValueAtTime(f * 1.35, t0 + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.9, t0 + 0.1);
      chain(o, gain(0.005, 0.12, 0.11)); play([o], 0.11);
    } else if (kind === 'song') {                                   // canto: una frase de varias notas que suben y bajan
      const N = 5 + Math.floor(Math.random() * 4);
      for (let i = 0; i < N; i++) { const st = i * 0.11 + (i > N / 2 ? 0.08 : 0), f = (2000 + 1400 * Math.abs(Math.sin(i * 1.7 + pt * 3))) * pt, o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, t0 + st); o.frequency.exponentialRampToValueAtTime(f * (i % 2 ? 0.8 : 1.25), t0 + st + 0.08);
        chain(o, gain(0.005, 0.1, 0.09, st)); o.start(t0 + st); o.stop(t0 + st + 0.12); }
    } else if (kind === 'crunch' || kind === 'lap' || kind === 'dig') {   // comer croquetas, tomar agua, escarbar
      const n = noise(), L = kind === 'dig' ? 0.12 : 0.06;
      chain(n, filt(kind === 'lap' ? 'lowpass' : 'bandpass', kind === 'crunch' ? 2600 : kind === 'lap' ? 900 : 500, kind === 'crunch' ? 2 : 0.8), gain(0.003, kind === 'dig' ? 0.12 : 0.07, L)); play([n], L);
      if (kind !== 'dig') { const n2 = noise(); chain(n2, filt('bandpass', kind === 'crunch' ? 3200 : 700, 2), gain(0.003, 0.05, L, 0.09)); n2.start(t0 + 0.09); n2.stop(t0 + 0.2); }
    } else if (kind === 'howl' || kind === 'howlCub') {                // aullido: sube, se sostiene con vibrato y cae; el del cachorro se quiebra en un gallito
      const cub = kind === 'howlCub', L = (cub ? 1.3 : 2.6) * lk, f = (cub ? 560 : 330) * pt;
      const voice = (type, k, peak, lp) => {
        const o = osc(type, f * 0.78 * k);
        o.frequency.linearRampToValueAtTime(f * 1.18 * k, t0 + L * 0.22);
        if (cub) { o.frequency.linearRampToValueAtTime(f * 1.35 * k, t0 + L * 0.5); o.frequency.setValueAtTime(f * 1.9 * k, t0 + L * 0.52); o.frequency.exponentialRampToValueAtTime(f * 1.05 * k, t0 + L); }
        else { o.frequency.linearRampToValueAtTime(f * 1.26 * k, t0 + L * 0.72); o.frequency.exponentialRampToValueAtTime(f * 0.72 * k, t0 + L); }
        const v = osc('sine', 5.2), vg = c.createGain(); vg.gain.setValueAtTime(0, t0); vg.gain.linearRampToValueAtTime(f * 0.022 * k, t0 + L * 0.5); v.connect(vg); vg.connect(o.frequency);
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + L * 0.25); g.gain.linearRampToValueAtTime(peak * 0.8, t0 + L * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t0 + L);
        chain(o, filt('lowpass', lp), g); return [o, v];
      };
      const n = noise(), ng = c.createGain(); ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(0.02, t0 + L * 0.3); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + L);
      chain(n, filt('bandpass', 900 * pt, 1.4), ng);                                // aire de la garganta
      play([...voice('triangle', 1, 0.26, 1600 * pt), ...voice('sine', 2, 0.05, 2600), n], L);
    } else if (kind === 'yelp') {                                   // gañido de susto
      const o = osc('triangle', 900 * pt); o.frequency.linearRampToValueAtTime(1450 * pt, t0 + 0.06); o.frequency.exponentialRampToValueAtTime(700 * pt, t0 + 0.22);
      chain(o, filt('lowpass', 3000), gain(0.01, 0.2, 0.24)); play([o], 0.24);
    } else if (kind === 'whine') {                                  // quejido: tono que sube y baja con vibrato
      const L = 0.75 * lk, o = osc('triangle', 760 * pt); o.frequency.linearRampToValueAtTime(990 * pt, t0 + 0.25); o.frequency.linearRampToValueAtTime(680 * pt, t0 + L);
      const v = osc('sine', 7), vg = c.createGain(); vg.gain.value = 22 * pt; v.connect(vg); vg.connect(o.frequency);
      chain(o, filt('lowpass', 1900), gain(0.08, 0.1, L)); play([o, v], L);
    } else if (kind === 'pant') {                                   // un jadeo
      const n = noise(); chain(n, filt('bandpass', 1300 * pt, 0.9), gain(0.035, 0.05, 0.15)); play([n], 0.15);
    } else if (kind === 'sniff') {                                  // tres olfateos cortos
      const n = noise(), hp = filt('highpass', 2600), g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
      for (let i = 0; i < 3; i++) { const s = t0 + i * 0.1; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.06, s + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.07); }
      chain(n, hp, g); play([n], 0.32);
    } else if (kind === 'meow') {                                   // maullido "mi-au": el tono y la boca se abren y se cierran
      const L = 0.5 + Math.random() * 0.25, o = osc('sawtooth', 470 * pt);
      o.frequency.linearRampToValueAtTime(720 * pt, t0 + L * 0.3); o.frequency.exponentialRampToValueAtTime(430 * pt, t0 + L);
      const f1 = filt('bandpass', 650, 4); f1.frequency.linearRampToValueAtTime(1700, t0 + L * 0.3); f1.frequency.linearRampToValueAtTime(820, t0 + L);
      const g = gain(0.05, 0.2, L); o.connect(f1); f1.connect(g); g.connect(out);
      const f2 = filt('bandpass', 3200, 5), g2 = gain(0.05, 0.06, L); o.connect(f2); f2.connect(g2); g2.connect(out);
      play([o], L);
    } else if (kind === 'chirp') {                                  // trino corto "mrrp", de saludo o de aprobación
      const o = osc('triangle', 620 * pt); o.frequency.linearRampToValueAtTime(980 * pt, t0 + 0.15);
      const am = c.createGain(); am.gain.value = 0.5; const lfo = osc('square', 30), lg = c.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      chain(o, am, filt('lowpass', 2400), gain(0.01, 0.18, 0.2)); play([o, lfo], 0.2);
    } else if (kind === 'hiss') {                                   // bufido
      const n = noise(); chain(n, filt('highpass', 2400), filt('peaking', 5200, 1), gain(0.04, 0.16, 0.7)); play([n], 0.7);
    } else if (kind === 'huff') {                                   // resoplido corto por la nariz
      const n = noise(); chain(n, filt('bandpass', 900 * pt, 0.8), filt('lowpass', 1800), gain(0.01, 0.13, 0.17)); play([n], 0.17);
    } else if (kind === 'sigh') {                                   // suspiro largo al echarse
      const n = noise(), o = osc('triangle', 180 * pt); o.frequency.linearRampToValueAtTime(130 * pt, t0 + 0.7);
      chain(n, filt('bandpass', 700, 0.7), gain(0.15, 0.08, 0.8)); chain(o, filt('lowpass', 500), gain(0.12, 0.05, 0.75)); play([n, o], 0.8);
    } else if (kind === 'grr') {                                    // gruñido de juego
      const o = osc('sawtooth', 120 * pt), am = c.createGain(); am.gain.value = 0.5; const lfo = osc('square', 28), lg = c.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      chain(o, am, filt('lowpass', 700), gain(0.05, 0.16, 0.55 * lk)); play([o, lfo], 0.55 * lk);
    }
  } catch (e) {}
}
function petPurr(P, level) {                     // ronroneo continuo: un zumbido grave que late ~25 veces por segundo
  const c = SFX.ctx; if (!c || !SFX.on || c.state !== 'running') level = 0;
  let N = PV.purr.get(P);
  if (!N) {
    if (level < 0.05) return;
    try {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 26 * P.pitch;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 1.5;
      const n = c.createBufferSource(); n.buffer = pvNoise(); n.loop = true;
      const nl = c.createBiquadFilter(); nl.type = 'lowpass'; nl.frequency.value = 220; const ng = c.createGain(); ng.gain.value = 0.6;
      const am = c.createGain(); am.gain.value = 0.55; const lfo = c.createOscillator(); lfo.frequency.value = 25; const lg = c.createGain(); lg.gain.value = 0.45; lfo.connect(lg); lg.connect(am.gain);
      const lvl = c.createGain(); lvl.gain.value = 0; const pan = c.createStereoPanner ? c.createStereoPanner() : null;
      o.connect(lp); lp.connect(am); n.connect(nl); nl.connect(ng); ng.connect(am); am.connect(lvl);
      if (pan) { lvl.connect(pan); pan.connect(c.destination); } else lvl.connect(c.destination);
      o.start(); n.start(); lfo.start();
      N = { lvl, pan, lfo }; PV.purr.set(P, N);
    } catch (e) { return; }
  }
  const s = pvSpace(P), t = c ? c.currentTime : 0;
  try { N.lvl.gain.setTargetAtTime(level * s.g * 0.32, t, 0.12); if (N.pan) N.pan.pan.setTargetAtTime(s.pan, t, 0.1); N.lfo.frequency.setTargetAtTime(level > 0 ? 23 + 4 * Math.sin(t * 2.2) : 25, t, 0.2); } catch (e) {}
}
let PETSAVE = {};
try { PETSAVE = JSON.parse(localStorage.getItem('pk-pets') || '{}') || {}; } catch (e) {}
const PET_SOCIAL = { v: typeof PETSAVE._social === 'number' ? PETSAVE._social : 0.3 };   // qué tan bien se llevan el lobo y el gato
function savePets() {
  try {
    const o = Object.fromEntries(PETS.map(p => [p.kind, { trust: +p.trust.toFixed(3), tamed: p.tamed, aff: +p.mood.affection.toFixed(3), en: +p.mood.energy.toFixed(2), pers: p.pers, name: p.petName || '', sk: Object.fromEntries(Object.entries(p.skills || {}).map(([k, v]) => [k, +v.toFixed(3)])), ln: p.learned || {}, bond: +(p.bond || 0).toFixed(1), food: +(p.need ? p.need.food : 1).toFixed(2), clean: +(p.need ? p.need.clean : 1).toFixed(2), rank: p.rank || {}, pts: p.pts || 0, inWorld: p.inWorld !== false, sel: p.sel !== false, wph: p.wph || 0 }]));
    o._social = +PET_SOCIAL.v.toFixed(3); localStorage.setItem('pk-pets', JSON.stringify(o));
  } catch (e) {}
  for (const p of PETS) p.dirty = false;
}
function petTraits(P) {                          // el carácter en palabras
  const t = P.pers, w = [];
  w.push(t.bold > 0.6 ? 'valiente' : t.bold < 0.35 ? 'asustadizo' : 'prudente');
  w.push(t.play > 0.6 ? 'juguetón' : t.play < 0.35 ? 'tranquilo' : 'activo');
  w.push(t.vocal > 0.6 ? 'conversador' : t.vocal < 0.35 ? 'silencioso' : 'expresivo');
  return w.join(', ');
}
// esqueleto de cada especie (metros): patas de dos tramos + almohadilla, espalda en dos partes, cuello, cabeza y cola por segmentos
const PET_RIG = {
  dog: { H: 0.3, gF: 0.1, gH: -0.1, jF: [0.062, -0.005, 0.045], jH: [0.058, 0, -0.05], up: [0.15, 0.16], lo: [0.14, 0.15], paw: [0.026, 0.017, 0.034], tailN: 6, tailL: 0.05, neck: [0.07, 0.11, 0.8], stride: [0.5, 0.22] },
  fox: { H: 0.24, gF: 0.085, gH: -0.085, jF: [0.046, -0.005, 0.034], jH: [0.044, 0, -0.04], up: [0.115, 0.13], lo: [0.115, 0.125], paw: [0.019, 0.013, 0.027], tailN: 8, tailL: 0.05, neck: [0.055, 0.085, 0.62], stride: [0.46, 0.21] },
  cat: { H: 0.205, gF: 0.075, gH: -0.075, jF: [0.042, -0.005, 0.03], jH: [0.04, 0, -0.035], up: [0.1, 0.115], lo: [0.1, 0.11], paw: [0.018, 0.012, 0.024], tailN: 8, tailL: 0.042, neck: [0.05, 0.075, 0.55], stride: [0.42, 0.2] },
};
// marchas: desfase de cada pata en el ciclo (delantera izq., delantera der., trasera izq., trasera der.), parte del ciclo apoyada y altura del paso
const PET_GAITS = { walk: { off: [0.25, 0.75, 0, 0.5], D: 0.62, lift: 0.045 }, trot: { off: [0, 0.5, 0.5, 0], D: 0.46, lift: 0.06 }, gallop: { off: [0.58, 0.48, 0, 0.1], D: 0.34, lift: 0.075 } };
function petSp(P, k, target, K, C, dt) {          // resorte: la articulación sigue su objetivo con algo de inercia
  const s = P.spr[k] || (P.spr[k] = { x: target, v: 0 }); const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += ((target - s.x) * K - s.v * C) * h; s.x += s.v * h; }
  return s.x;
}
function petInvE(v, x, y, z) {                    // deshace una rotación Euler XYZ (pasa un punto al marco de la articulación)
  let [a, b, c] = v, cs = Math.cos(-x), sn = Math.sin(-x); [b, c] = [b * cs - c * sn, b * sn + c * cs];
  cs = Math.cos(-y); sn = Math.sin(-y); [a, c] = [a * cs + c * sn, -a * sn + c * cs];
  cs = Math.cos(-z); sn = Math.sin(-z); [a, b] = [a * cs - b * sn, a * sn + b * cs];
  return [a, b, c];
}
function petIK(dz, dy, a, b, knee) {              // pata de dos tramos que llega a un punto; knee 1: la articulación sobresale adelante (trasera), -1: atrás (delantera)
  let d = Math.hypot(dz, dy); const mx = (a + b) * 0.999, mn = Math.abs(a - b) + 0.02;
  if (d > mx) { dz *= mx / d; dy *= mx / d; d = mx; } else if (d < mn) { const k = mn / Math.max(d, 1e-4); dz *= k; dy *= k; d = mn; }
  const t = Math.atan2(-dz, -dy), al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), ga = Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  return knee > 0 ? [t - al, Math.PI - ga] : [t + al, -(Math.PI - ga)];
}
function makePet(kind, x, z) {
  const S = PET_SPECIES[kind], R = PET_RIG[kind], dog = kind === 'dog', fox = kind === 'fox';
  const mA = new THREE.MeshStandardMaterial({ color: dog ? 0x8a8580 : fox ? 0xd2692a : 0x8d919c, roughness: 0.85 });
  const mB = new THREE.MeshStandardMaterial({ color: dog ? 0xece6dc : fox ? 0xf5ece0 : 0xe3e6ea, roughness: 0.85 });
  const mC = new THREE.MeshStandardMaterial({ color: dog ? 0x4a4542 : fox ? 0x8f3c14 : 0x6c717c, roughness: 0.85 });
  const mL = fox ? new THREE.MeshStandardMaterial({ color: 0x2b1f1a, roughness: 0.8 }) : null;   // calcetines negros del zorro   // tono más oscuro: lomo y orejas
  const mD = new THREE.MeshStandardMaterial({ color: 0x221a18, roughness: 0.4 });
  const mPink = new THREE.MeshStandardMaterial({ color: 0xd9667a, roughness: 0.5 });
  const E = (rx, ry, rz, m, x, y, z, p) => ell(rx, ry, rz, m, x, y, z, p, 14);
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; scene.add(g);
  const body = grp(g, 0, R.H, 0), front = grp(body, 0, 0, R.gF), rear = grp(body, 0, 0, R.gH);
  let chest;
  if (dog) {                                                          // lobo: pecho hondo, cintura recogida, grupa firme
    chest = E(0.092, 0.11, 0.115, mA, 0, 0.012, 0.02, front); E(0.066, 0.08, 0.06, mB, 0, -0.03, 0.085, front); E(0.078, 0.04, 0.1, mC, 0, 0.072, -0.01, front);
    E(0.082, 0.088, 0.115, mA, 0, 0.018, -0.02, rear); E(0.068, 0.035, 0.09, mC, 0, 0.075, -0.02, rear);
    E(0.07, 0.072, 0.12, mA, 0, 0.03, 0, body);
  } else {                                                            // gato: cuerpo largo y flexible
    chest = E(0.062, 0.072, 0.082, mA, 0, 0.012, 0.012, front); E(0.045, 0.05, 0.04, mB, 0, -0.025, 0.06, front);
    E(0.06, 0.068, 0.088, mA, 0, 0.018, -0.012, rear); E(0.05, 0.03, 0.07, mC, 0, 0.06, -0.01, rear);
    E(0.05, 0.055, 0.095, mA, 0, 0.026, 0, body);
  }
  // cuello y cabeza (articulados por separado)
  const neck = grp(front, 0, R.neck[0], R.neck[1]); neck.rotation.x = R.neck[2];
  E(dog ? 0.05 : 0.035, dog ? 0.075 : 0.048, dog ? 0.056 : 0.038, mA, 0, dog ? 0.045 : 0.03, 0, neck);
  const head = grp(neck, 0, dog ? 0.095 : 0.062, 0); head.rotation.x = -R.neck[2];
  const eyes = [], ears = []; let tongue = null, ruff = null, wEye = null;
  if (dog) {                                                        // cachorro de lobo: hocico largo, orejas paradas, ojos ámbar y collarín de pelo
    const mEyeW = new THREE.MeshStandardMaterial({ color: 0xe0a630, roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.25 }); wEye = mEyeW;
    E(0.066, 0.06, 0.074, mA, 0, 0.022, 0, head);                     // cráneo
    E(0.032, 0.028, 0.07, mA, 0, -0.004, 0.08, head);                 // hocico largo y fino
    E(0.028, 0.018, 0.056, mB, 0, -0.02, 0.085, head);                // mandíbula y máscara clara
    for (const sd of [1, -1]) E(0.03, 0.026, 0.03, mB, 0.042 * sd, -0.008, 0.03, head);   // mejillas claras
    E(0.034, 0.012, 0.05, mC, 0, 0.036, 0.05, head);                  // franja oscura sobre el hocico
    E(0.015, 0.012, 0.012, mD, 0, 0.006, 0.148, head);                // nariz
    ruff = E(0.075, 0.06, 0.05, mB, 0, -0.05, -0.02, head);           // collarín de pelo bajo la cara (crece con la fase)
    for (const sd of [1, -1]) {
      eyes.push(E(0.013, 0.011, 0.007, mEyeW, 0.03 * sd, 0.032, 0.06, head), E(0.006, 0.009, 0.004, mD, 0.03 * sd, 0.032, 0.066, head));
      E(0.017, 0.006, 0.01, mC, 0.03 * sd, 0.048, 0.056, head);       // ceja
      const ep = grp(head, 0.04 * sd, 0.07, -0.012);
      const c = part(new THREE.ConeGeometry(0.03, 0.075, 4), mA, 0, 0.034, 0, ep); c.rotation.y = Math.PI / 4; c.scale.set(1, 1, 0.55);
      const ci = part(new THREE.ConeGeometry(0.018, 0.048, 4), mB, 0, 0.026, 0.008, ep); ci.rotation.y = Math.PI / 4; ci.scale.set(1, 1, 0.5);
      const tp = part(new THREE.ConeGeometry(0.012, 0.022, 4), mC, 0, 0.066, 0, ep); tp.rotation.y = Math.PI / 4;   // puntas oscuras
      ep.rotation.z = -0.18 * sd; ears.push(ep);
    }
    tongue = E(0.014, 0.005, 0.03, mPink, 0, -0.032, 0.12, head); tongue.visible = false;
  } else {
    const mEye = new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.3 }), mW = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.6 });
    E(0.05, 0.046, 0.05, mA, 0, 0.012, 0, head); E(0.044, 0.03, 0.034, mA, 0, -0.008, 0.022, head);   // cráneo y mejillas
    E(0.02, 0.015, 0.018, mB, 0, -0.016, 0.046, head); E(0.007, 0.005, 0.005, mPink, 0, -0.004, 0.064, head);   // hocico y nariz
    if (fox) { E(0.022, 0.018, 0.05, mA, 0, -0.008, 0.055, head); E(0.017, 0.011, 0.042, mB, 0, -0.019, 0.06, head); E(0.008, 0.007, 0.007, mD, 0, -0.004, 0.104, head); }   // hocico largo del zorro
    for (const sd of [1, -1]) {
      eyes.push(E(0.011, 0.012, 0.006, mEye, 0.021 * sd, 0.012, 0.043, head), E(0.0035, 0.009, 0.003, mD, 0.021 * sd, 0.012, 0.048, head));   // ojos ámbar con pupila
      const ep = grp(head, 0.028 * sd, 0.04, -0.004);
      const c = part(new THREE.ConeGeometry(fox ? 0.027 : 0.02, fox ? 0.062 : 0.042, 4), mA, 0, fox ? 0.03 : 0.02, 0, ep); c.rotation.y = Math.PI / 4;
      const ci = part(new THREE.ConeGeometry(fox ? 0.015 : 0.011, fox ? 0.04 : 0.026, 4), fox ? mB : mPink, 0, fox ? 0.024 : 0.016, 0.005, ep); ci.rotation.y = Math.PI / 4; ears.push(ep);
      if (fox) { const tp = part(new THREE.ConeGeometry(0.011, 0.02, 4), mD, 0, 0.056, 0, ep); tp.rotation.y = Math.PI / 4; }   // puntas negras
      for (const k of [-1, 1]) { const w = part(new THREE.CylinderGeometry(0.0011, 0.0011, 0.065, 3), mW, 0.04 * sd, -0.014 + 0.004 * k, 0.05, head); w.rotation.z = (1.45 + 0.12 * k) * sd; w.rotation.y = -0.25 * sd; }   // bigotes
    }
  }
  // patas: hombro/muslo, codo/corvejón y almohadilla
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const fr = i < 2, sd = i % 2 ? -1 : 1, J = fr ? R.jF : R.jH, a = R.up[fr ? 0 : 1], b = R.lo[fr ? 0 : 1];
    const r0 = dog ? (fr ? 0.03 : 0.035) : (fr ? 0.02 : 0.024);
    const up = grp(fr ? front : rear, J[0] * sd, J[1], J[2]); up.rotation.order = 'ZXY';   // primero se dobla, después se abre hacia el lado
    E(r0 * 1.25, a * 0.42, r0 * 1.5, mA, 0, -a * 0.3, fr ? 0.004 : -0.008, up);   // músculo del hombro o del muslo
    part(new THREE.CylinderGeometry(r0 * 0.85, r0 * 0.68, a, 10, 1, true), mA, 0, -a / 2, 0, up);
    const lo = grp(up, 0, -a, 0); E(r0 * 0.72, r0 * 0.72, r0 * 0.72, mL || mA, 0, 0, 0, lo);
    part(new THREE.CylinderGeometry(r0 * 0.62, r0 * 0.48, b, 10, 1, true), mL || mA, 0, -b / 2, 0, lo);
    const paw = grp(lo, 0, -b, 0); E(R.paw[0], R.paw[1], R.paw[2], mL || mB, 0, -R.paw[1] * 0.35, R.paw[2] * 0.35, paw);
    if (dog && i === 0) {                                                // distintivo del lobo: pulsera roja con cuentas en la pata delantera
      const band = part(new THREE.TorusGeometry(r0 * 0.62, 0.0065, 6, 18), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5 }), 0, -b * 0.78, 0, lo); band.rotation.x = Math.PI / 2;
      const mBead = new THREE.MeshStandardMaterial({ color: 0x2bb5a5, roughness: 0.3 }), mGold = new THREE.MeshStandardMaterial({ color: 0xd4a73c, roughness: 0.3, metalness: 0.6 });
      for (let k = 0; k < 4; k++) { const an = k / 4 * Math.PI * 2; E(0.0065, 0.0065, 0.0065, k ? mBead : mGold, Math.cos(an) * r0 * 0.62, -b * 0.78, Math.sin(an) * r0 * 0.62, lo); }
    }
    legs.push({ up, lo, paw, fr, sd, a, b, J });
  }
  let gem = null;
  if (fox) {                                                           // distintivo del zorro: un cristal lila al cuello; y la piedrita de los regalos
    const mCr = new THREE.MeshStandardMaterial({ color: 0xb388eb, emissive: 0x7c5cff, emissiveIntensity: 0.6, roughness: 0.3 });
    part(new THREE.OctahedronGeometry(0.014), mCr, 0, -0.005, 0.045, neck);
    gem = part(new THREE.IcosahedronGeometry(0.018, 0), new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb347, emissiveIntensity: 1 }), 0, -0.03, 0.085, head); gem.visible = false;
  }
  if (kind === 'cat') {                                                // distintivo del gato: pañuelo turquesa al cuello
    const mScarf = new THREE.MeshStandardMaterial({ color: 0x1fa39a, roughness: 0.75, side: THREE.DoubleSide });
    const ring = part(new THREE.TorusGeometry(0.036, 0.009, 6, 18), mScarf, 0, 0.012, 0.002, neck); ring.rotation.x = Math.PI / 2;
    const tri = part(new THREE.ConeGeometry(0.042, 0.06, 3), mScarf, 0, 0.042, 0.088, front); tri.rotation.set(Math.PI + 0.35, Math.PI / 3, 0); tri.scale.set(1, 1, 0.32);
    E(0.009, 0.008, 0.008, mScarf, 0, 0.07, 0.078, front);           // nudo
  }
  // cola: segmentos encadenados; cada uno sigue al anterior con inercia
  const segs = []; let par = grp(rear, 0, dog ? 0.06 : 0.05, dog ? -0.125 : -0.095);
  for (let i = 0; i < R.tailN; i++) {
    const t = i / R.tailN, r = dog ? 0.02 + 0.016 * Math.sin(Math.PI * Math.min(1, t + 0.2)) : fox ? 0.02 + 0.028 * Math.sin(Math.PI * Math.min(1, t + 0.18)) : 0.0135 * (1 - 0.25 * t), seg = i ? grp(par, 0, 0, -R.tailL) : par;   // la del zorro, tupida
    E(r, r, R.tailL * 0.62, (fox && i >= R.tailN - 2) ? mB : dog && i === R.tailN - 1 ? mC : mA, 0, 0, -R.tailL / 2, seg); segs.push(seg); par = seg;
  }
  // línea de depuración: muestra el camino que planea (Ajustes → Rutas de mascotas)
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(96 * 3), 3));
  const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: S.color, transparent: true, opacity: 0.9, depthTest: false }));
  line.visible = false; line.frustumCulled = false; line.renderOrder = 5; scene.add(line);
  const emo = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoTex('!'), transparent: true, depthWrite: false, opacity: 0 }));
  emo.visible = false; emo.renderOrder = 6; scene.add(emo);
  const sv = PETSAVE[kind] || {};
  const r = () => Math.random();
  const c01 = v => Math.max(0, Math.min(1, v));                          // (clamp todavía no existe al crear las mascotas)
  const pers = sv.pers || { bold: c01(r() * (fox ? 0.55 : 0.8) + (dog ? 0.2 : 0.05)), play: c01(r() * 0.8 + (dog ? 0.2 : fox ? 0.2 : 0.1)), vocal: c01(r() * 0.9 + 0.05), tone: 0.9 + r() * 0.2 };
  const P = { kind, noun: S.noun, name: 'el ' + S.noun, dog, g, body, front, rear, neck, head, chest, eyes, ears, tongue, legs, tail: segs, legLen: R.H, sc: 1, rig: R, spr: {}, growth: 1, line, emo,
    pos: new V3(x, 0, z), face: Math.random() * 6.28, speed: 0, want: 0, mode: sv.tamed ? 'follow' : 'idle', modeT: 1 + Math.random() * 2,
    trust: sv.trust || 0, tamed: !!sv.tamed, phase: 0, petCd: 0, sit: 0, lie: 0, headY: 0, headX: 0, wag: 0, fleeT: 0,
    goal: new V3(x, 0, z), goalSet: false, wantPath: false, path: null, pi: 0, partial: false, stranded: false, navT: 0, navCd: 0,
    best: 1e9, stuckT: 0, stuckN: 0, vy: 0, hopCd: 0, landT: 0, crW: 0, leap: null, jump: null,
    pers, pitch: pers.tone, dirty: !sv.pers, saveT: 2,
    mood: { energy: typeof sv.en === 'number' ? Math.max(0.5, sv.en) : 0.85, affection: typeof sv.aff === 'number' ? sv.aff : (sv.tamed ? 0.5 : 0.2), curiosity: 0.3, fear: 0, excite: 0 },
    act: null, actCd: 2, sleep: false, drowsyT: 0, lookAt: null, emoK: '', emoT: 0, emoD: 1, barkCd: 0, voiceT: 3 + r() * 4, pantT: 0, ranT: 0,
    awayT: sv.tamed ? 7 : 0, careIn: 0, scaredT: 9, petT: 0, blinkT: 2 + r() * 3, blink: 0, blinkSlow: 0, purr: 0, paceSide: dog ? -1 : 1,
    prevFace: 0, turnS: 0, prevBy: R.H, archW: 0, cowerW: 0, sleepW: 0, sniffW: 0, rubW: 0, wigW: 0, pantW: 0, alert: 0, lickW: 0, watchW: 0, earFlat: 0 };
  // adiestramiento: nombre, cuánto sabe de cada orden y etiqueta con el nombre sobre la cabeza
  const sk = Object.assign({}, SKILL0[kind]); if (sv.sk) for (const k in sk) { const v = +sv.sk[k]; if (v >= 0 && v <= 1) sk[k] = v; }
  const tagCv = document.createElement('canvas'); tagCv.width = 256; tagCv.height = 64;
  const tagTex = new THREE.CanvasTexture(tagCv), tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthWrite: false, opacity: 0 }));
  tag.scale.set(0.56, 0.14, 1); tag.visible = false; tag.renderOrder = 6; scene.add(tag);
  Object.assign(P, { petName: typeof sv.name === 'string' ? sv.name.replace(/[\u0000-\u001f<>]/g, '').slice(0, 14) : '', skills: sk, learned: Object.fromEntries(Object.keys(sk).filter(k => sv.ln && sv.ln[k]).map(k => [k, 1])),
    tag, tagCv, tagTex, tagA: 0, tagT: 0, cmdQ: null, hold: null, stay: null, holdT: 0, rewardT: 0, rewardCmd: '', tiltT: 0, tiltW: 0, lookAway: 0, lookSide: 1, lookAtBall: 0,
    barkT: 0, stepV: 0, stalkW: 0, pawW: 0, batT: 0, holdD: 0,
    bond: typeof sv.bond === 'number' && sv.bond >= 0 ? sv.bond : 0, eyeMat: dog ? null : eyes[0].material, glow: 0, glowS: 0, medW: 0,
    rank: Object.fromEntries(Object.entries(sv.rank || {}).filter(([k, v]) => typeof v === 'number' && v >= 1 && v <= 3)), pts: typeof sv.pts === 'number' ? Math.max(0, Math.min(15, Math.floor(sv.pts))) : 0, wph: typeof sv.wph === 'number' ? Math.max(0, Math.min(4, Math.floor(sv.wph))) : 0, carried: false, carryT: 0, howlCd: 0, wIdleCd: 8, inWorld: sv.inWorld !== false, sel: sv.sel !== false,
    need: { food: typeof sv.food === 'number' ? sv.food : 1, clean: typeof sv.clean === 'number' ? sv.clean : 1 }, wet: 0, routineCd: 5, shakeT: 0, gemM: gem, gem: false, groomW: 0, eatW: 0, digW: 0, home: fox ? { x: 36, z: -24 } : null,
    mats: fox ? [mA, mB, mC, mD, mPink, mL] : [mA, mB, mC, mD, mPink], spiritCd: 0, spiritT: 0, spiritW: 0, spiritS: 0, moteT: 0, ether: null, climbing: false, climbW: 0, summonT: 0, tripT: 0, tripSd: 1, wobT: 0, ruff, wEye, light: null, scrW: 0, tiredCd: 0, prT: 0, prSd: 1 });
  petTagDraw(P);
  P.growth = petGrowthTo(P); petApplyGrowth(P); g.visible = P.inWorld; if (dog) wolfLook(P);
  PETS.push(P); return P;
}
function petGround(x, z, y) { let gy = 0; for (const b of boxes) if (b.id && b.max.y <= y + 0.36 && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) gy = Math.max(gy, b.max.y); return gy; }
function petCollide(P, r) {                     // empuja el cuerpo fuera de muros y cajas que no puede subir caminando
  const y = P.pos.y;
  for (const b of boxes) {
    if (!b.id || b.max.y <= y + 0.36 || b.min.y >= y + 0.45) continue;
    const qx = Math.max(b.min.x, Math.min(P.pos.x, b.max.x)), qz = Math.max(b.min.z, Math.min(P.pos.z, b.max.z));
    const ex = P.pos.x - qx, ez = P.pos.z - qz, d2 = ex * ex + ez * ez;
    if (d2 >= r * r) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); P.pos.x = qx + ex / d * r; P.pos.z = qz + ez / d * r; }
    else {                                                                   // quedó adentro: sale por el lado más cercano
      const o = [P.pos.x - b.min.x, b.max.x - P.pos.x, P.pos.z - b.min.z, b.max.z - P.pos.z], m = Math.min(...o);
      if (m === o[0]) P.pos.x = b.min.x - r; else if (m === o[1]) P.pos.x = b.max.x + r; else if (m === o[2]) P.pos.z = b.min.z - r; else P.pos.z = b.max.z + r;
    }
  }
  if (!(self.HM_LAB && self.HM_LAB.S.on)) { P.pos.x = Math.max(-80, Math.min(80, P.pos.x)); P.pos.z = Math.max(-80, Math.min(80, P.pos.z)); }   // el Laboratorio queda fuera del mundo
}
function petJump(P, to, dur, onLand, over) {     // arco que siempre pasa por encima del borde más alto (y de la valla, si salta una)
  const base = Math.max(P.pos.y, to.y), top = Math.max(base + 0.28 + 0.04 * Math.hypot(to.x - P.pos.x, to.z - P.pos.z), (over || -1e9) + 0.3);
  P.jump = { fx: P.pos.x, fy: P.pos.y, fz: P.pos.z, to: to.clone(), t: 0, dur, hh: Math.max(0.15, top - (P.pos.y + to.y) / 2), onLand };
  const ag = petAgi(P); if (P.tamed && ag > 0.55 && dur > 0.32 && Math.random() < 0.3 * P.pers.play * ag) P.jump.twist = Math.random() < 0.5 ? -1 : 1;   // ya ágil: a veces gira en el aire de puro gusto
  P.face = Math.atan2(to.x - P.pos.x, to.z - P.pos.z) || P.face; P.speed = 0;
  P.mood.energy = Math.max(0, P.mood.energy - 0.008 - 0.012 * Math.max(0, top - base));   // saltar cansa
}
function petPlanTo(P, x, z, y, force) {          // pide un camino nuevo solo si el destino cambió lo suficiente
  if (!force && P.goalSet && Math.hypot(x - P.goal.x, z - P.goal.z) < 1.0 && Math.abs(y - P.goal.y) < 0.4 && P.navT > 0) return;
  P.goal.set(x, y, z); P.goalSet = true; P.wantPath = true;
}
function petSteer(P) {                           // siguiente punto del camino; si toca saltar, se agacha para tomar impulso
  const W = P.path; if (!W) return null;
  for (;;) {
    const p = W[P.pi]; if (!p) { P.path = null; return null; }
    if (p.jump) {
      if (Math.hypot(p.lx - P.pos.x, p.lz - P.pos.z) < 0.45) { P.leap = { p, t: 0 }; return null; }
      return { x: p.lx, z: p.lz };
    }
    if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < (P.pi === W.length - 1 ? 0.3 : 0.5)) { P.pi++; continue; }
    return p;
  }
}
function petRemaining(P) {                       // largo de lo que le queda por recorrer
  const W = P.path; if (!W) return 0; let x = P.pos.x, z = P.pos.z, s = 0;
  for (let i = P.pi; i < W.length; i++) { const p = W[i]; if (p.jump) { s += Math.hypot(p.lx - x, p.lz - z); x = p.lx; z = p.lz; } s += Math.hypot(p.x - x, p.z - z); x = p.x; z = p.z; }
  return s;
}
function petWander(P) {
  const BW = P.dog && !P.tamed && self.HM_BOND;
  if (BW) { if (!BW.wander(P)) { P.mode = 'idle'; P.modeT = 1.5; } return; }   // atado por el vínculo: pasea cerca del niño
  const H = !P.tamed && P.home, k = H && Math.hypot(H.x - P.pos.x, H.z - P.pos.z) > 8 ? NAV.randomGround(H.x, H.z, 1, 5) : NAV.randomGround(P.pos.x, P.pos.z, 3, 9);   // el zorro salvaje no se aleja de su tronco
  if (k >= 0) { petPlanTo(P, NAV.cx(k), NAV.cz(k), NAV.h[k], true); P.mode = 'walk'; P.modeT = 0; } else { P.mode = 'idle'; P.modeT = 1.5; }
}
function findPerch(P) {                          // algo bajo donde subirse, al alcance del salto de la especie
  const st = petStats(P); let best = null, bd = 9;
  for (const b of boxes) {
    if (!b.id || b.max.y < 0.5 || b.max.y > st.jumpUp || b.min.y > 0.1 || b.max.x - b.min.x < 0.8 || b.max.z - b.min.z < 0.8) continue;
    const d = Math.hypot((b.min.x + b.max.x) / 2 - P.pos.x, (b.min.z + b.max.z) / 2 - P.pos.z);
    if (d < bd) { bd = d; best = b; }
  }
  if (!best) return null;
  const k = NAV.near(clamp(P.pos.x, best.min.x + 0.4, best.max.x - 0.4), clamp(P.pos.z, best.min.z + 0.4, best.max.z - 0.4), best.max.y, 2);
  return k < 0 ? null : { x: NAV.cx(k), z: NAV.cz(k), y: NAV.h[k] };
}
function petGoPerch(P, nearMonk) {
  const pr = findPerch(P); if (!pr || (nearMonk && Math.hypot(pr.x - pl.pos.x, pr.z - pl.pos.z) > nearMonk)) return false;
  petPlanTo(P, pr.x, pr.z, pr.y, true); P.mode = 'toPerch'; P.perchY = pr.y; P.modeT = 0; return true;
}
const MONK_G = new V3(), _pv = new V3();         // último lugar donde el monje pisó firme (las mascotas no lo siguen al aire)
let navBudget = 0, showPetPaths = false;
function petOffscreen(P) { _pv.set(P.pos.x, P.pos.y + 0.3, P.pos.z).project(camera); return _pv.z > 1 || Math.abs(_pv.x) > 1.1 || Math.abs(_pv.y) > 1.1 || P.pos.distanceTo(camera.position) > 40; }
function drawPetPath(P) {
  const L = P.line; if (!showPetPaths || !P.path) { L.visible = false; return; }
  const a = L.geometry.attributes.position; let n = 0; const add = (x, y, z) => { if (n < 96) a.setXYZ(n++, x, y + 0.08, z); };
  add(P.pos.x, P.pos.y, P.pos.z);
  for (let i = P.pi; i < P.path.length; i++) { const p = P.path[i]; if (p.jump) { add(p.lx, p.ly, p.lz); add((p.lx + p.x) / 2, Math.max(p.ly, p.y, p.over || 0) + 0.45, (p.lz + p.z) / 2); } add(p.x, p.y, p.z); }
  a.needsUpdate = true; L.geometry.setDrawRange(0, n); L.visible = n > 1;
}