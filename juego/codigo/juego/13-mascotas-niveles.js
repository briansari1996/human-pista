/* ---------- etapa D: niveles, crecimiento, habilidades y la energía del todo ---------- */
// cada mascota domesticada tiene 10 niveles. Sube con lo que viven juntos (meditar, practicar órdenes, jugar, premiarla).
// cada nivel desbloquea una habilidad u orden; algunas se pueden mejorar (I → III) con los puntos que da cada nivel.
// crece en 5 fases, una cada 2 niveles, hasta adulto; los dos últimos niveles despiertan su lado espiritual.
// los poderes gastan «energía del todo», que se carga meditando (mucho mejor con ellas al lado).
const PLV = [0, 0, 25, 60, 110, 180, 270, 390, 540, 720, 950];   // experiencia para llegar a cada nivel (el índice es el nivel)
const PHASES = { dog: ['Cachorro', 'Joven', 'Adulto', 'Superior', 'Iluminado'], cat: ['Gatito', 'Pequeño', 'Joven', 'Adulto', 'Espíritu'], fox: ['Cachorro', 'Pequeño', 'Joven', 'Adulto', 'Espíritu'], bird: ['Polluelo', 'Volantón', 'Joven', 'Adulto', 'Espíritu'] };
const GROWTH = [0.55, 0.7, 0.85, 1, 1];                            // tamaño de cada fase: crece hasta adulto y ahí se queda
// el lobo tiene su propio camino: 15 niveles y 5 fases. La de cachorro es la más larga (Nv 1–5) para que se forme el vínculo.
// cada fase cambia su tamaño, fuerza, resistencia, cómo se mueve, cuánto duerme, su pelaje y lo que puede hacer.
// crecer no es automático: cuando llega al nivel, está «listo para crecer» y cambia en un rito al meditar juntos.
const PLV_W = [0, 0, 30, 70, 120, 180, 260, 350, 450, 570, 700, 850, 1020, 1210, 1430, 1680];
const WPH = [
  { n: 'Cachorro', lv: 1, g: 0.5, run: 0.74, jump: 1.1, stam: 1.7, close: 0.72, nap: 1.6, ruff: 0.8, glow: 0, light: 0, eye: 0.25, play: 1.3,
    fur: [0x8a8580, 0xece6dc, 0x4a4542], d: 'Torpe y pegado a ti: tropieza, persigue su cola, se duerme en cualquier lado y se cansa rápido' },
  { n: 'Joven', lv: 6, g: 0.75, run: 0.97, jump: 1, stam: 1.1, close: 1, nap: 1.15, ruff: 1, glow: 0, light: 0, eye: 0.3, play: 1.1,
    fur: [0x847e78, 0xede6da, 0x433d3a], d: 'Curioso y explorador: olfatea, marca su territorio, acecha y caza con el salto del ratón' },
  { n: 'Adulto', lv: 9, g: 1, run: 1.06, jump: 1.06, stam: 0.85, close: 1, nap: 0.9, ruff: 1.25, glow: 0, light: 0, eye: 0.35, play: 0.7,
    fur: [0x7b7570, 0xf0eadf, 0x3b3532], d: 'Tu manada: te escolta, vigila mientras descansas y pelea a tu lado' },
  { n: 'Superior', lv: 12, g: 1.3, run: 1.13, jump: 1.18, stam: 0.6, close: 1.1, nap: 0.8, ruff: 1.4, glow: 0.1, light: 0.35, eye: 0.9, play: 0.45,
    fur: [0xa8a5a2, 0xf7f2ea, 0x6a645f], d: 'La luz del todo despierta en él: salta envuelto en luz y su presencia te protege' },
  { n: 'Iluminado', lv: 14, g: 1.65, run: 1.22, jump: 1.32, stam: 0, close: 1.2, nap: 0.6, ruff: 1.55, glow: 0.3, light: 0.95, eye: 1.7, play: 0.3,
    fur: [0xece4d4, 0xfffaf0, 0xc7b083], d: 'Un lobo enorme bendecido por el todo y la luz: atraviesa muros, da luz propia y su aullido purifica' },
];
function plvOf(P) { return P.dog ? PLV_W : PLV; }
function maxLv(P) { return plvOf(P).length - 1; }
function wphByLv(P) { const l = petLv(P); let i = 0; WPH.forEach((f, k) => { if (l >= f.lv) i = k; }); return i; }
function wolfReady(P) { return P.dog && P.tamed && wphByLv(P) > (P.wph || 0); }   // llegó al nivel de la fase siguiente: crece en el próximo rito
const LEVELS = {                                                   // índice 0 = nivel 1. up: qué hace cada rango (I, II, III)
  dog: [                                                          // el lobo: 15 niveles · Cachorro 1–5 · Joven 6–8 · Adulto 9–11 · Superior 12–13 · Iluminado 14–15
    { id: 'medit', n: 'Meditar juntos', cmds: ['ven', 'sentado', 'libre'], d: 'Se acurruca contra ti cuando meditas (M), respira contigo y carga energía del todo', up: ['Carga energía contigo', 'Carga un 30 % más', 'Carga un 60 % más y la sintonía llega antes'] },
    { id: 'pelota', n: 'Juego de pelota', cmds: ['busca'], d: 'Persigue la pelota con torpeza de cachorro y a veces te la trae' },
    { id: 'alerta', n: 'Orejas de cachorro', cmds: ['quieto', 'echate'], d: 'Te avisa con un ladrido si algo se acerca por tu espalda · aprende Quieto y Échate' },
    { id: 'hombros', n: 'En tus hombros', d: 'Cuando se cansa lo puedes llevar en los hombros (P): descansa, se encariña y gana experiencia contigo' },
    { id: 'aullido', n: 'Primer aullido', cmds: ['habla'], d: 'Aúlla contigo (L). De cachorro le sale un gallito; el aullido crece con él en cada fase' },
    { id: 'olfato', n: 'Olfato', cmds: ['pata'], d: 'Rastrea el próximo orbe y te guía dejando huellas de luz (tecla O)', up: ['Cuesta 20 de energía', 'Cuesta 14 · huellas el doble de tiempo', 'Cuesta 10 · el camino entero se ilumina'] },
    { id: 'pace', n: 'Correr a tu lado', cmds: ['gira'], d: 'Corre a tu lado a tu ritmo · en la arena corta los ataques que vienen por tu espalda', up: ['Te sigue el ritmo', 'Aguanta un ritmo más rápido', 'Va a tu lado aunque corras a fondo'] },
    { id: 'explora', n: 'Cazador joven', d: 'Salta vallas en vez de rodearlas, se sube a las cosas, acecha y caza con el salto del ratón · aprende el placaje (N)' },
    { id: 'manada', n: 'Manada', d: 'Ataque en equipo y remates contigo · el aullido de manada te da energía y te marca hacia dónde está el próximo orbe' },
    { id: 'carrera', n: 'Carrera del todo', d: 'Corriendo a tu lado carga energía del todo · si caes en la arena, te levanta una vez por pelea', up: ['0,3 por segundo', '0,5 por segundo', '0,8 por segundo'] },
    { id: 'vuelo', n: 'Centinela', d: 'Atrapa la pelota en el aire · si te quedas quieto, se pone de guardia mirando hacia afuera' },
    { id: 'salto', n: 'Salto del todo', spirit: true, d: 'Si no puede llegar a ti, salta envuelto en luz · su placaje sacude el suelo · el aullido del todo aturde', up: ['Hasta 6 m · cada 8 s', 'Hasta 10 m · cada 5 s', 'Hasta 15 m · cada 3 s'] },
    { id: 'aura', n: 'Aura protectora', spirit: true, d: 'Deja huellas de luz al correr · con él cerca recibes un 20 % menos de daño' },
    { id: 'eter', n: 'Paso etéreo', spirit: true, d: 'Se vuelve luz y atraviesa muros para seguirte · su cuerpo da luz propia' },
    { id: 'luz', n: 'Bendición del todo', spirit: true, d: 'Lobo de luz: el aullido de luz derriba a las sombras y te cura · nunca se cansa' },
  ],
  cat: [
    { id: 'medit', n: 'Meditar juntos', cmds: ['ven', 'libre'], d: 'Se echa a tu lado cuando meditas (M), respira contigo y carga energía del todo', up: ['Carga energía contigo', 'Carga un 30 % más', 'Carga un 60 % más y la sintonía llega antes'] },
    { id: 'alto', n: 'Subirse a lo alto', cmds: ['sentado', 'echate', 'habla'], d: 'Se sube a las cosas para mirar · aprende Sentado, Échate y Habla' },
    { id: 'pelota', n: 'Caza de la pelota', cmds: ['busca'], d: 'Acecha la pelota, salta encima y le da zarpazos', up: ['Juega con ella', 'Te la trae más seguido', 'La caza en el aire'] },
    { id: 'vision', n: 'Visión', d: 'Sube a lo alto y revela las sendas ocultas hacia los orbes (tecla V)', up: ['15 s · cuesta 25', '25 s · cuesta 20', '40 s · cuesta 15'] },
    { id: 'trucos', n: 'Trucos', cmds: ['quieto', 'pata', 'gira'], d: 'Quieto, La pata y Gira' },
    { id: 'equilibrio', n: 'Equilibrista', d: 'Salta más alto, camina por los bordes y casi nunca rodea un obstáculo' },
    { id: 'ecos', n: 'Ecos', d: 'Sobre las sendas aparecen chispas que te dan energía', up: ['+3 por chispa', '+5 por chispa', '+8 por chispa'] },
    { id: 'presiente', n: 'Sendas despiertas', d: 'Cerca de una senda la presiente: se ve su contorno sin gastar energía' },
    { id: 'garras', n: 'Garras del todo', spirit: true, d: 'Si no puede llegar a ti, trepa muros con garras de luz', up: ['Hasta 6 m · cada 8 s', 'Hasta 10 m · cada 5 s', 'Hasta 15 m · cada 3 s'] },
    { id: 'eter', n: 'Paso etéreo', spirit: true, d: 'Se vuelve luz y atraviesa muros para seguirte · forma del todo' },
  ],
  fox: [
    { id: 'medit', n: 'Meditar juntos', cmds: ['ven', 'libre'], d: 'Se echa a tu lado cuando meditas (M), respira contigo y carga energía del todo', up: ['Carga energía contigo', 'Carga un 30 % más', 'Carga un 60 % más y la sintonía llega antes'] },
    { id: 'regalos', n: 'Regalos', cmds: ['sentado', 'habla'], d: 'De vez en cuando escarba y te trae una piedrita con energía del todo' },
    { id: 'pelota', n: 'Salto del ratón', cmds: ['busca', 'echate'], d: 'Caza la pelota con un salto en picada y te la trae' },
    { id: 'excavar', n: 'Hocico de zorro', d: 'Encuentra una veta de energía enterrada y la desentierra para ti (tecla X)', up: ['+15 de energía', '+22 de energía', '+30 de energía'] },
    { id: 'trucos', n: 'Trucos', cmds: ['quieto', 'pata', 'gira'], d: 'Quieto, La pata y Gira' },
    { id: 'equilibrio', n: 'Sombra ágil', d: 'Salta más alto, casi nunca rodea un obstáculo y ya no le teme al fuego' },
    { id: 'ladron', n: 'Ladrón juguetón', d: 'Le roba la pelota a otra mascota y juegan a perseguirse' },
    { id: 'vetas', n: 'Olfato de vetas', d: 'Las vetas de energía cercanas brillan en el suelo' },
    { id: 'salto', n: 'Salto del todo', spirit: true, d: 'Si no puede llegar a ti, salta envuelto en luz por encima de lo que sea', up: ['Hasta 6 m · cada 8 s', 'Hasta 10 m · cada 5 s', 'Hasta 15 m · cada 3 s'] },
    { id: 'eter', n: 'Paso etéreo', spirit: true, d: 'Se vuelve luz y atraviesa muros para seguirte · forma del todo' },
  ],
  bird: [
    { id: 'medit', n: 'Meditar juntos', cmds: ['ven', 'libre'], d: 'Se posa frente a ti cuando meditas, se esponja y carga energía del todo', up: ['Carga energía contigo', 'Carga un 30 % más', 'Carga un 60 % más y la sintonía llega antes'] },
    { id: 'hombro', n: 'En tu hombro', cmds: ['sentado', 'habla'], d: 'Se posa en tu hombro mientras caminas o estás quieto · canta con Habla' },
    { id: 'pelota', n: 'Mensajero', cmds: ['busca', 'quieto'], d: 'Trae la pelota volando, en sus patas' },
    { id: 'vuelo', n: 'Vuelo explorador', d: 'Vuela al próximo orbe y lo marca con una columna de luz (tecla B)', up: ['Cuesta 20 · lo marca 6 s', 'Cuesta 15 · 9 s', 'Cuesta 10 · 12 s y revela su senda'] },
    { id: 'trucos', n: 'Trucos', cmds: ['pata', 'gira', 'echate'], d: 'Se posa en tu mano (La pata) y hace un rizo en el aire (Gira)' },
    { id: 'canto', n: 'Canto sereno', d: 'Su canto calma a las demás mascotas y las acerca a ti' },
    { id: 'plumas', n: 'Plumas de luz', d: 'Volando a tu lado mientras corres carga energía del todo', up: ['0,3 por segundo', '0,5 por segundo', '0,8 por segundo'] },
    { id: 'vigia', n: 'Vigía', d: 'Presiente la lluvia y avisa antes; las demás buscan refugio a tiempo' },
    { id: 'faro', n: 'Faro del todo', spirit: true, d: 'Al meditar, su luz llega el doble de lejos y todos cargan más' },
    { id: 'eter', n: 'Ave del todo', spirit: true, d: 'Forma de luz: el vuelo explorador ya no cuesta energía' },
  ],
};
const CMD_LV = {};                                                  // en qué nivel aprende cada orden
for (const k in LEVELS) { CMD_LV[k] = {}; LEVELS[k].forEach((a, i) => (a.cmds || []).forEach(c => { CMD_LV[k][c] = i + 1; })); }
function petLv(P) { if (!P.tamed) return 0; const T = plvOf(P); let l = 1; for (let i = 2; i < T.length; i++) if ((P.bond || 0) >= T[i]) l = i; return l; }
const bondLv = petLv;
function petPhase(P) { if (P.dog) return P.tamed ? Math.min(4, P.wph || 0) : 0; const l = petLv(P); return l ? Math.min(4, Math.floor((l - 1) / 2)) : 0; }
function petAgi(P) { return P.tamed ? (petLv(P) - 1) / (maxLv(P) - 1) : 0.08; }            // 0: torpe (recién domesticado) · 1: ágil y seguro
function abilIdx(P, id) { return LEVELS[P.kind].findIndex(a => a.id === id); }
function abil(P, id) { if (P.dog && self.HM_ABBLK && self.HM_ABBLK.has(id)) return false; if (P.dog && P.tamed && self.HM_ABX && self.HM_ABX.has(id)) return true; const i = abilIdx(P, id); if (i >= 0 && P.dog && P.tamed && self.HM_WOLFAB && self.HM_WOLFAB.all) return true; return i >= 0 && petLv(P) >= i + 1; }
function rank(P, id) { return abil(P, id) ? Math.min(3, (P.rank && P.rank[id]) || 1) : 0; }
function cmdOK(P, c) { return c === 'libre' || (P.tamed && petLv(P) >= (CMD_LV[P.kind][c] || 1)); }
function petGrowthTo(P) { return P.dog ? WPH[petPhase(P)].g : GROWTH[petPhase(P)]; }
function petApplyGrowth(P) {                    // tamaño y proporciones: la cría tiene cabeza, patas y orejas grandes; ladra y maúlla más agudo
  const g = P.growth, b = Math.max(0, (1 - g) / 0.45) * (P.hm3d ? 0.25 : 1), s = P.summonT > 0 ? g * (1 - 0.85 * P.summonT / 0.9) : g;
  P.g.scale.setScalar(s); P.head.scale.setScalar(1 + 0.32 * b);
  for (const L of P.legs) L.paw.scale.setScalar(1 + 0.35 * b);
  for (const e of P.ears) e.scale.setScalar(1 + 0.25 * b);
  P.pitch = P.pers.tone * (1 + 0.38 * b) * (g > 1 ? 1 / (0.7 + 0.3 * g) : 1);
  if (self.HM_WSCALE) { try { self.HM_WSCALE(P, P.dog ? petPhase(P) : 0); } catch (e) {} }   // StudioHuman: tamaño, orejas, cola y cabeza
}
const POWER = {
  olfato: { pet: 'dog', ab: 'olfato', cost: P => [20, 14, 10][rank(P, 'olfato') - 1] || 20, label: 'Olfato', key: 'O' },
  vision: { pet: 'cat', ab: 'vision', cost: P => [25, 20, 15][rank(P, 'vision') - 1] || 25, label: 'Visión', key: 'V' },
  excavar: { pet: 'fox', ab: 'excavar', cost: P => 0, label: 'Hocico', key: 'X' },
  vuelo: { pet: 'bird', ab: 'vuelo', cost: P => abil(P, 'eter') ? 0 : [20, 15, 10][rank(P, 'vuelo') - 1] || 20, label: 'Vuelo', key: 'B' },
};
const SPIRIT = { v: 0, max: 100, shown: -1, saveT: 3, dirty: false, glowT: 0 };
try { const e = parseFloat(localStorage.getItem('pk-energy')); if (e > 0) SPIRIT.v = Math.min(100, e); } catch (e) {}
function spiritAdd(n) {
  const v0 = SPIRIT.v; SPIRIT.v = Math.max(0, Math.min(SPIRIT.max, SPIRIT.v + n)); SPIRIT.dirty = true;
  if (n > 0 && Math.floor(v0 / 25) < Math.floor(SPIRIT.v / 25)) SPIRIT.glowT = 0.8;
}
function petBond(P, n) {                        // experiencia de la mascota: al subir de nivel gana un punto, aprende algo y quizá crece
  if (!P.tamed || !(n > 0)) return;
  const l0 = petLv(P), ph0 = petPhase(P); P.bond = (P.bond || 0) + n; P.dirty = true;
  const l1 = petLv(P);
  for (let l = l0 + 1; l <= l1; l++) {
    const A = LEVELS[P.kind][l - 1], who = P.petName || (P.dog ? 'El lobo' : 'El gato');
    P.pts = (P.pts || 0) + 1;
    flash(who + ' · Nv ' + l, A.spirit ? '#9ffff2' : '#b388eb');
    sayAdd(P, '', true, 'Nv ' + l + ' · ' + A.n + ': ' + A.d + ' · +1 punto para mejorar'); CMD.sayT = 6;
    addXP(40); heart(new V3(P.pos.x, P.pos.y + P.legLen + 0.35, P.pos.z), 4); chime(523, 0.1); chime(784, 0.08, 0.18); chime(1046, 0.06, 0.36);
    sparkBurst(P.pos.x, P.pos.y + 0.3, P.pos.z, A.spirit ? 0x9ffff2 : 0xb388eb, 14);
  }
  if (l1 > l0) {
    if (P.dog && wolfReady(P) && !P.readyMsg) { P.readyMsg = true; const nx = WPH[(P.wph || 0) + 1].n;
      setTimeout(() => flash((P.petName || 'Tu lobo') + ' está listo para crecer · medita junto a él', '#ffd98a'), 1000);
      setTimeout(() => { sayAdd(P, '', true, 'Listo para ser ' + nx.toLowerCase() + ': medita con él (M) y la luz del todo lo hará crecer'); CMD.sayT = 7; }, 1100); }
    if (!P.dog && petPhase(P) > ph0) {
      const ph = PHASES[P.kind][petPhase(P)];
      setTimeout(() => flash('¡' + (P.petName || 'Tu ' + P.noun) + ' creció! Ahora es ' + ph.toLowerCase(), '#ffd98a'), 900);
      if (petPhase(P) === 4) setTimeout(() => flash('Despertó su lado espiritual', '#9ffff2'), 1900);
    }
    PET_UI.sig = ''; CMD.barOn = null; savePets();
  }
}
function petUpgrade(P, id) {                    // gasta un punto para subir una habilidad a su siguiente rango
  const i = abilIdx(P, id), A = LEVELS[P.kind][i];
  if (!A || !A.up || !abil(P, id) || !(P.pts > 0)) return false;
  const r = rank(P, id); if (r >= 3) return false;
  P.rank[id] = r + 1; P.pts--; P.dirty = true; savePets(); PET_UI.sig = ''; CMD.barOn = null;
  flash(A.n + ' ' + ['I', 'II', 'III'][r] + ' → ' + ['I', 'II', 'III'][r + 1], '#b388eb'); chime(659, 0.08); sparkBurst(P.pos.x, P.pos.y + 0.3, P.pos.z, 0xb388eb, 10);
  return true;
}
function chime(f, vol, delay) {                   // campanita suave (sinusoides con armónicos que se apagan lento)
  if (!SFX.on || !SFX.ctx || SFX.ctx.state !== 'running') return;
  try {
    const c = SFX.ctx, t0 = c.currentTime + 0.01 + (delay || 0);
    for (const [m, g] of [[1, 1], [2.01, 0.35], [3.02, 0.14]]) {
      const o = c.createOscillator(), a = c.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(vol * g, t0 + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
      o.connect(a); a.connect(c.destination); o.start(t0); o.stop(t0 + 1.9);
    }
  } catch (e) {}
}
// texturas: brillo redondo y huella de pata
const GLOW_TEX = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
const PAW_TEX = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff';
  g.beginPath(); g.ellipse(32, 42, 13, 11, 0, 0, 6.283); g.fill();
  for (const [x, y] of [[17, 25], [27, 17], [37, 17], [47, 25]]) { g.beginPath(); g.ellipse(x, y, 5.5, 7, (x - 32) * 0.02, 0, 6.283); g.fill(); }
  return new THREE.CanvasTexture(c);
})();
// chispas de luz: invocar, despedir, subir de nivel, crecer y la estela de los poderes espirituales
const SPARKS = [];
for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); s.visible = false; s.renderOrder = 4; scene.add(s); SPARKS.push({ s, life: 0, L: 1, v: new V3(), sz: 0.1 }); }
let sparkI = 0;
function spark(x, y, z, col, vx, vy, vz, L, sz) {
  const p = SPARKS[sparkI = (sparkI + 1) % SPARKS.length]; p.life = p.L = L; p.sz = sz; p.v.set(vx, vy, vz);
  p.s.position.set(x, y, z); p.s.material.color.setHex(col); p.s.visible = true;
}
function sparkBurst(x, y, z, col, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.3 + Math.random() * 0.9; spark(x, y + Math.random() * 0.3, z, col, Math.cos(a) * r, 0.6 + Math.random() * 1.2, Math.sin(a) * r, 0.7 + Math.random() * 0.6, 0.07 + Math.random() * 0.05); } }
// huellas de luz del lobo (y los puntos del rastro completo)
const PRINTS = [];
for (let i = 0; i < 110; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: PAW_TEX, color: 0xffc46b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.order = 'YXZ'; m.visible = false; m.renderOrder = 3; scene.add(m); PRINTS.push({ m, life: 0, L: 1 });
}
let printI = 0;
function printAdd(x, y, z, ang, dot, L, sz) {
  const p = PRINTS[printI = (printI + 1) % PRINTS.length]; p.life = p.L = L; p.dot = dot;
  p.m.position.set(x, y + 0.025, z); p.m.rotation.set(-Math.PI / 2, ang, 0); p.m.scale.setScalar(dot ? 0.2 : 0.15 * (sz || 1)); p.m.visible = true;
  p.m.material.map = dot ? GLOW_TEX : PAW_TEX; p.m.material.color.setHex(dot ? 0xffd27a : 0xffc46b); p.m.material.needsUpdate = true;
}
// hilos de energía al meditar (pequeños y sutiles) y anillos de sintonía / de la visión
const LINKS = [];
for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); s.visible = false; s.renderOrder = 4; scene.add(s); LINKS.push({ s, t: 1, a: new V3(), P: null }); }
const RINGS = [];
for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64), new THREE.MeshBasicMaterial({ color: 0xb388eb, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 3; scene.add(m); RINGS.push({ m, t: 1, dur: 1, r0: 1, r1: 2, a: 0.6 });
}
function ringPulse(x, y, z, r0, r1, dur, col, a) { const R = RINGS.find(o => o.t >= 1) || RINGS[0]; R.t = 0; R.dur = dur; R.r0 = r0; R.r1 = r1; R.a = a || 0.6; R.m.position.set(x, y + 0.04, z); R.m.material.color.setHex(col); R.m.visible = true; }
// sendas ocultas: escaleras de piedras del espíritu alrededor de cada orbe alto. Solo existen (y se pueden pisar) mientras el gato las revela
const SENDAS = [];                                   // las sendas ocultas eran del parque; vuelven cuando vuelva el gato
const SP = { t: 0, dur: 0, stones: [], eco: 0 };
(() => {
  const geo = new THREE.BoxGeometry(1.5, 0.3, 1.5), egeo = new THREE.EdgesGeometry(geo); let id = 1000;
  for (const S of SENDAS) S.st.forEach(([x, top, z], i) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0x8fe6dc, emissive: 0x2fb3a8, emissiveIntensity: 0.85, roughness: 0.4, transparent: true, opacity: 0, depthWrite: false });
    const m = new THREE.Mesh(geo, mat); m.position.set(x, top - 0.15, z); m.visible = false; m.renderOrder = 2;
    const emat = new THREE.LineBasicMaterial({ color: 0xc9fff8, transparent: true, opacity: 0 }); m.add(new THREE.LineSegments(egeo, emat)); scene.add(m);
    const eco = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0x9ffff2, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
    eco.scale.setScalar(0.32); eco.position.set(x, top + 0.75, z); eco.visible = false; scene.add(eco);
    SP.stones.push({ m, mat, emat, eco, ecoOn: false, S, i, x, z, top, a: 0, want: 0, hint: 0, delay: 0, solid: false,
      box: { min: new V3(x - 0.75, top - 0.3, z - 0.75), max: new V3(x + 0.75, top, z + 0.75), id: id++ } });
  });
})();
function sendaNear(x, z, R) { return SP.stones.filter(s => Math.hypot(s.x - x, s.z - z) < R).length; }
function revealSendas(x, y, z, dur, eco) {        // onda turquesa que sale del gato y va encendiendo las piedras a su paso
  SP.t = SP.dur = dur; SP.eco = eco;
  for (const s of SP.stones) { const d = Math.hypot(s.x - x, s.z - z); if (d < 48) { s.want = 1; s.delay = d / 16; s.ecoOn = eco > 0; } }
  ringPulse(x, y, z, 0.5, 48, 3, 0x40e0d0, 0.75); ringPulse(x, y, z, 0.3, 14, 1.4, 0x9ffff2, 0.6);
  chime(659, 0.1); chime(988, 0.07, 0.25);
}
function stoneUnderMonk(s) { return pl.ground && Math.abs(pl.pos.y - s.top) < 0.12 && pl.pos.x > s.x - 0.75 - pl.r && pl.pos.x < s.x + 0.75 + pl.r && pl.pos.z > s.z - 0.75 - pl.r && pl.pos.z < s.z + 0.75 + pl.r; }
function sendasStep(dt, now) {
  if (SP.t > 0) { SP.t -= dt; if (SP.t <= 0) for (const s of SP.stones) s.want = 0; }
  const C = PETS.find(p => p.kind === 'cat' && p.inWorld && abil(p, 'presiente'));   // el gato presiente las sendas cercanas
  const blink = SP.t > 0 && SP.t < 3 ? 0.55 + 0.45 * Math.cos(now * 14) : 1;   // los últimos 3 s parpadean: ¡apúrate!
  for (const s of SP.stones) {
    s.hint = C && Math.hypot(C.pos.x - s.x, C.pos.z - s.z) < 14 ? 0.14 : 0;
    if (s.want && s.delay > 0) { s.delay -= dt; }
    let want = s.want && s.delay <= 0 ? 1 : 0; if (!want && s.solid && stoneUnderMonk(s)) want = 0.45;   // nunca desaparece bajo tus pies
    const tgt = Math.max(want, s.hint), a0 = s.a; s.a += (tgt - s.a) * Math.min(1, dt * (tgt > s.a ? 4 : 2.5));
    if (want && a0 < 0.15 && s.a >= 0.15) s.m.scale.set(0.6, 1, 0.6);
    s.m.scale.x = s.m.scale.z = Math.min(1, s.m.scale.x + dt * 2.5);
    const on = s.a > 0.01; s.m.visible = on;
    if (on) { const ghost = want ? 1 : 0.35; s.mat.opacity = 0.62 * s.a * blink * ghost; s.emat.opacity = 0.95 * s.a * blink; s.mat.emissiveIntensity = 0.7 + 0.3 * Math.sin(now * 2 + s.i); }
    const solid = s.a > 0.35 && want > 0;
    if (solid !== s.solid) { s.solid = solid; if (solid) boxes.push(s.box); else { const k = boxes.indexOf(s.box); if (k >= 0) boxes.splice(k, 1); } }
    const ev = s.ecoOn && s.a > 0.5 && want > 0; s.eco.visible = ev;   // ecos: chispas que dan energía al tocarlas
    if (ev) {
      s.eco.material.opacity = 0.8 * s.a; s.eco.position.y = s.top + 0.75 + 0.08 * Math.sin(now * 3 + s.i); s.eco.scale.setScalar(0.28 + 0.05 * Math.sin(now * 6 + s.i));
      if (Math.hypot(pl.pos.x - s.x, pl.pos.z - s.z) < 0.9 && Math.abs(pl.pos.y + 0.9 - (s.top + 0.75)) < 1.1) { s.ecoOn = false; spiritAdd(SP.eco); ringPulse(s.x, s.top, s.z, 0.2, 1.4, 0.6, 0x9ffff2, 0.8); sparkBurst(s.x, s.top + 0.7, s.z, 0x9ffff2, 6); chime(1175, 0.05); }
    }
  }
}
// a dónde lleva el olfato: a la base de la senda oculta del próximo orbe (o al orbe, si está a ras del suelo)
function orbBase(i) {
  const S = SENDAS.find(s => s.orb === i), R = ROUTE[i]; if (!R) return null;
  const p = S ? S.st[0] : R.p, k = NAV.near(p[0], p[2], 0, 4);
  return k >= 0 ? { x: NAV.cx(k), y: NAV.h[k], z: NAV.cz(k) } : { x: p[0], y: 0, z: p[2] };
}
function trailAll(P, g) {                         // rastro completo: puntos de luz por todo el camino
  const res = NAV.find(P.pos.x, P.pos.z, P.pos.y, g.x, g.z, g.y, petStats(P), 9000); if (!res) return;
  const W = NAV.waypoints(res); let x = P.pos.x, y = P.pos.y, z = P.pos.z, acc = 0, n = 0;
  const L = rank(P, 'olfato') >= 2 ? 50 : 25;
  for (const w of W) {
    for (const q of w.jump ? [{ x: w.lx, y: w.ly, z: w.lz }, w] : [w]) {
      const d = Math.hypot(q.x - x, q.z - z);
      for (let s = 0.7 - acc; s < d && n < 70; s += 0.7) { const u = s / d; printAdd(x + (q.x - x) * u, y + (q.y - y) * u, z + (q.z - z) * u, 0, true, L + n * 0.05); n++; }
      acc = (acc + d) % 0.7; x = q.x; y = q.y; z = q.z;
    }
  }
}
const now0 = () => (typeof performance !== 'undefined' && performance.now ? performance.now() / 1000 : 0);
function usePower(k) {
  const W = POWER[k], P = PETS.find(p => p.kind === W.pet);
  if (!P || !P.tamed) { flash(W.pet === 'dog' ? 'Primero gánate al lobo' : 'Primero gánate al gato', '#ff8fb5'); return; }
  const who = P.petName || 'el ' + P.noun, need = abilIdx(P, W.ab) + 1;
  if (!P.inWorld) { flash(petN(P) + ' está en el todo · invócalo primero', '#b388eb'); return; }
  if (!abil(P, W.ab)) { flash(W.label + ': ' + who + ' lo aprende en el Nv ' + need, '#b388eb'); return; }
  const cost = W.cost(P);
  if (Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z) > 30) { flash(petN(P) + ' está muy lejos', '#b388eb'); return; }
  if ((k === 'olfato' || k === 'vuelo') && (run.done || !ROUTE[run.next])) { flash('Ya no quedan orbes que rastrear', '#b388eb'); return; }
  if (k === 'vision' && SP.t > 3) { flash('Las sendas ya están a la vista', '#40e0d0'); return; }
  if (k === 'excavar' && (P.digCd || 0) > now0()) { flash('El hocico de ' + who + ' descansa · ' + Math.ceil(P.digCd - now0()) + ' s', '#b388eb'); return; }
  const V = k === 'excavar' ? veinFor(P, 45) : null; if (k === 'excavar' && !V) { flash(petN(P) + ' no huele ninguna veta cerca · prueba en otra zona del parque', '#b388eb'); return; }
  if (k === 'vision' && !sendaNear(P.pos.x, P.pos.z, 48)) { flash('Aquí no hay sendas ocultas · acércate a los orbes altos', '#40e0d0'); return; }
  if (SPIRIT.v < cost) { flash('Te falta energía del todo (' + cost + ') · medita con ellos', '#b388eb'); SPIRIT.glowT = 0.8; return; }
  if (P.sleep) petWake(P, false);
  P.hold = null; P.stay = null; P.play = null; spiritAdd(-cost); P.tagT = 4;
  if (k === 'excavar') { V.ready = 1e9; P.digCd = now0() + ([60, 45, 30][rank(P, 'excavar') - 1] || 60); petAct(P, 'dig', 30, { ph: 'go', v: V, t2: 0 }); sayAdd(P, 'olfatea el suelo buscando una veta…', true); petVoice(P, 'sniff', 0.7); }
  else if (k === 'vuelo') { petAct(P, 'scout', 60, { ph: 'up', orb: run.next, t2: 0 }); sayAdd(P, 'sube al cielo a buscar el orbe…', true); petVoice(P, 'song', 0.7); }
  else if (k === 'olfato') { petAct(P, 'track', 120, { ph: 'sniff', orb: run.next, t2: 0, dd: 0, side: 1, cost }); sayAdd(P, 'olfatea el aire buscando el orbe…', true); petVoice(P, 'sniff', 0.8); }
  else { petAct(P, 'vision', 25, { ph: 'go', t2: 0, cost }); sayAdd(P, 'busca un lugar alto para mirar…', true); }
  if (!['climb', 'slide', 'roll', 'wallrun', 'wallclimb', 'wallslide', 'dodge'].includes(pl.state)) AN.gest = { kind: k === 'olfato' || k === 'vuelo' ? 'point' : k === 'excavar' ? 'down' : 'circle', t: 0, dur: 1.0 };
}
// invocar desde el todo: hasta dos te acompañan a la vez; una mascota que está lejos se puede llamar a tu lado
const SUMMON = { slots: 2, cost: 15, call: 8 };                // te acompañan como máximo dos a la vez
function petSpot(P) { const fx = Math.sin(pl.face), fz = Math.cos(pl.face), o = { dog: [1, 0.6], cat: [-1, 0.6], fox: [0.6, -0.9], bird: [-0.6, -0.9] }[P.kind] || [1, 0.6], k = NAV.near(MONK_G.x + fz * 1.1 * o[0] + fx * o[1], MONK_G.z - fx * 1.1 * o[0] + fz * o[1], MONK_G.y, 4); return k >= 0 ? { x: NAV.cx(k), y: NAV.h[k], z: NAV.cz(k) } : null; }
function petSummon(P, quiet) {
  if (!P || !P.tamed) return false;
  const wasIn = P.inWorld, far = P.inWorld ? Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z) : 0;
  if (P.inWorld && far < 14 && Math.abs(P.pos.y - MONK_G.y) < 1.5) { if (!quiet) flash(petN(P) + ' ya está contigo', '#b388eb'); return false; }
  if (!P.inWorld && PETS.filter(p => p.tamed && p.inWorld).length >= SUMMON.slots) { flash('Solo te pueden acompañar ' + SUMMON.slots + ' a la vez · envía una al todo', '#b388eb'); return false; }
  const cost = P.inWorld ? SUMMON.call : SUMMON.cost;
  if (SPIRIT.v < cost) { flash('Te falta energía del todo (' + cost + ') · medita', '#b388eb'); SPIRIT.glowT = 0.8; return false; }
  const s = petSpot(P); if (!s) { flash('No hay espacio para que aparezca', '#b388eb'); return false; }
  if (P.inWorld) sparkBurst(P.pos.x, P.pos.y + 0.3, P.pos.z, P.dog ? 0xffc46b : 0x6ff0e2, 12);   // se desvanece donde estaba
  spiritAdd(-cost); petReset(P); P.inWorld = true; P.g.visible = true; P.pos.set(s.x, s.y, s.z); P.face = pl.face; P.summonT = 0.9;
  sparkBurst(s.x, s.y + 0.2, s.z, P.dog ? 0xffc46b : 0x6ff0e2, 22); ringPulse(s.x, s.y, s.z, 0.2, 2.4, 1.1, P.dog ? 0xffc46b : 0x6ff0e2, 0.7); chime(587, 0.09); chime(880, 0.07, 0.15);
  sayAdd(P, wasIn ? 'llega desde el todo a tu lado' : 'aparece desde el todo', true); P.tagT = 4; emote(P, 'n', 1.2); savePets();
  return true;
}
function petDismiss(P) {
  if (P.dog) return;                                   // en la Grieta el lobo no se va: el vínculo los une
  if (!P || !P.tamed || !P.inWorld) return;
  sparkBurst(P.pos.x, P.pos.y + 0.3, P.pos.z, P.dog ? 0xffc46b : 0x6ff0e2, 22); ringPulse(P.pos.x, P.pos.y, P.pos.z, 0.2, 2, 1, 0xb388eb, 0.6); chime(440, 0.07);
  petReset(P); P.inWorld = false; P.g.visible = false; P.emo.visible = false; P.tag.visible = false; P.line.visible = false; P.tagA = 0;
  sayAdd(P, 'vuelve al todo a descansar', true); savePets(); PET_UI.sig = ''; CMD.barOn = null;
}
function petReset(P) {
  if (BALL.owner === P) ballFree();
  P.act = null; P.play = null; P.hold = null; P.stay = null; P.path = null; P.goalSet = false; P.jump = null; P.leap = null; P.sleep = false;
  P.speed = 0; P.vy = 0; P.mode = 'follow'; P.stranded = false; P.ether = null; P.climbing = false; P.climbW = 0; P.stuckN = 0; P.awayT = 0;
}
// invocación en grupo: un botón (o la tecla I) trae desde el todo a todas las marcadas; si ya están todas contigo, las devuelve al todo
function summonSel() { return PETS.filter(p => p.tamed && p.sel !== false); }
function summonGroup() {
  return;                                             // ya no se invoca: el lobo está siempre en el mundo
  const G = summonSel();
  if (!PETS.some(p => p.tamed)) { flash('Primero gánate su confianza', '#ff8fb5'); return; }
  if (!G.length) { flash('No hay ninguna marcada para invocar · márcalas en Mascotas', '#b388eb'); return; }
  const out = G.filter(p => !p.inWorld);
  if (out.length) {                                                   // invoca a las que faltan, de a una, mientras alcance la energía
    const free = SUMMON.slots - PETS.filter(p => p.tamed && p.inWorld).length;
    if (free <= 0) { flash('Solo te pueden acompañar ' + SUMMON.slots + ' a la vez · envía una al todo', '#b388eb'); return; }
    const n = Math.min(out.length, free, Math.floor(SPIRIT.v / SUMMON.cost));
    if (!n) { flash('Te falta energía del todo (' + SUMMON.cost + ' por mascota) · medita', '#b388eb'); SPIRIT.glowT = 0.8; return; }
    out.slice(0, n).forEach((P, i) => setTimeout(() => { petSummon(P, true); CMD.barOn = null; PET_UI.sig = ''; }, i * 240));
    flash(n < out.length && n === free ? 'Solo caben ' + SUMMON.slots + ' a la vez · invocas a ' + n : n < out.length ? 'Te alcanza para invocar ' + n + ' de ' + out.length + ' · medita para cargar energía' : n > 1 ? 'Invocas a ' + n + ' desde el todo' : petN(out[0]) + ' llega desde el todo', '#b388eb');
  } else {                                                            // todas contigo: vuelven al todo
    G.forEach((P, i) => setTimeout(() => { petDismiss(P); CMD.barOn = null; }, i * 180));
    flash(G.length > 1 ? 'Vuelven al todo' : petN(G[0]) + ' vuelve al todo', '#b388eb');
  }
  CMD.barOn = null; PET_UI.sig = '';
}
function summonKey() {                            // llamar a tu lado a quien le estás hablando (si está lejos)
  const L = PETS.filter(p => p.tamed && (CMD.target === 'both' ? p.inWorld : p.kind === CMD.target));   // a todas: llama a las que están lejos; a una: también la invoca
  if (!L.length) { flash('Primero gánate su confianza', '#ff8fb5'); return; }
  let any = false; for (const P of L) if (petSummon(P, true)) any = true;
  if (!any && L.every(p => p.inWorld)) flash(L.length > 1 ? 'Ya están contigo' : petN(L[0]) + ' ya está contigo', '#b388eb');
}
// poderes espirituales (Nv 9 y 10): salto del todo, garras del todo y paso etéreo
function petSpiritCd(P, id) { return [8, 5, 3][rank(P, id) - 1] || 8; }
function petSpiritMove(P, st) {                 // no puede llegar a ti: salta, trepa o atraviesa
  if (P.spiritCd > 0 || P.jump || P.leap || P.climbing || P.ether) return false;
  const k = NAV.near(MONK_G.x, MONK_G.z, MONK_G.y, 3); if (k < 0) return false;
  const tx = NAV.cx(k), ty = NAV.h[k], tz = NAV.cz(k), dh = ty - P.pos.y;
  const ab = abilIdx(P, 'garras') >= 0 ? 'garras' : 'salto', mh = [6, 10, 15][rank(P, ab) - 1] || 0;
  if (abil(P, ab) && dh <= mh && dh > -20) {
    if (!P.dog && dh > 0.8) {                     // el gato busca un muro y lo trepa
      const c = NAV.climbSpot(tx, tz, ty, P.pos.y, 10);
      if (c) { petAct(P, 'climb', 20, { ph: 'go', c, t2: 0 }); P.spiritCd = petSpiritCd(P, ab); return true; }
    }
    let over = Math.max(P.pos.y, ty); const L = Math.hypot(tx - P.pos.x, tz - P.pos.z), n = Math.ceil(L / 0.5);   // salto del todo: un arco de luz por encima de todo
    for (let i = 1; i < n; i++) over = Math.max(over, NAV.hAt(P.pos.x + (tx - P.pos.x) * i / n, P.pos.z + (tz - P.pos.z) * i / n));
    const dur = 0.55 + 0.035 * L + 0.05 * Math.abs(dh);
    petJump(P, new V3(tx, ty, tz), dur, () => { P.landT = 0.25; sparkBurst(P.pos.x, P.pos.y + 0.1, P.pos.z, P.dog ? 0xffc46b : 0x6ff0e2, 10); ringPulse(P.pos.x, P.pos.y, P.pos.z, 0.2, 1.6, 0.7, 0xb388eb, 0.6); P.path = null; P.wantPath = true; }, over + 0.4);
    P.spiritT = dur + 0.3; P.spiritCd = petSpiritCd(P, ab); P.stuckN = 0; P.stranded = false;
    sparkBurst(P.pos.x, P.pos.y + 0.2, P.pos.z, P.dog ? 0xffc46b : 0x6ff0e2, 10); chime(698, 0.06);
    return true;
  }
  if (abil(P, 'eter')) { P.ether = { t: 0 }; P.spiritCd = 4; P.path = null; chime(523, 0.05); return true; }   // paso etéreo
  return false;
}
// meditar juntos: se echan a tu lado, respiran contigo y un hilo de luz muy fino va de ellas a tus manos
const MED = { t: 0, sync: false, pulseT: 0, emitT: 0, waveR: 0, waveT: 0 };
function spiritStep(dt, now) {
  const med = AN.medT >= 0 && (AN.aura || 0) > 0.25, withP = [];
  if (AN.medT >= 1.8 && PETS.some(P => P.inWorld && !P.medCall && Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z) < 14)) {   // ya meditando: una onda de calma sale de ti cada tanto y va alcanzando a las mascotas
    if (MED.waveR <= 0 && (MED.waveT -= dt) <= 0) { MED.waveR = 0.4; MED.waveU = 0; ringPulse(pl.pos.x, pl.pos.y, pl.pos.z, 0.4, 11, 4.2, 0xb388eb, 0.38); chime(330, 0.05); }
  }
  if (MED.waveR > 0) { MED.waveU += dt / 4.2; const e = 1 - (1 - Math.min(1, MED.waveU)) ** 2; MED.waveR = 0.4 + 10.6 * e * (PETS.some(p => p.inWorld && abil(p, 'faro')) ? 1.8 : 1); if (MED.waveU >= 1) { MED.waveR = 0; MED.waveT = 3.5; } }   // el frente de la onda coincide con el anillo que se ve
  if (!(AN.medT >= 0)) { MED.waveR = 0; MED.waveT = 0; }
  if (med) for (const P of PETS) if (P.inWorld && P.act && P.act.kind === 'medit' && P.act.arr) withP.push(P);
  MED.t = med && withP.length ? MED.t + dt : 0;
  const coro = withP.length >= 2, sync = MED.t > (withP.some(P => rank(P, 'medit') >= 3) ? 3 : 6) * (coro ? 0.6 : 1);
  if (coro && !MED.coro) { MED.coro = true; flash('Coro del todo', '#ffd98a'); } if (!coro) MED.coro = false;
  if (sync && !MED.sync) { flash('Sintonía', '#b388eb'); MED.pulseT = 0; chime(392, 0.1); chime(587, 0.08, 0.2); }
  MED.sync = sync;
  if (sync && (MED.pulseT -= dt) <= 0) { MED.pulseT = 3.2; ringPulse(pl.pos.x, pl.pos.y, pl.pos.z, 0.6, 3.4, 1.6, 0xb388eb, 0.4); }
  let rate = med ? 0.5 : 0;
  for (const P of withP) {
    rate += (0.8 + 0.05 * petLv(P)) * [1, 1.3, 1.6][rank(P, 'medit') - 1] * (sync ? 1.6 : 1) * (0.6 + 0.4 * P.mood.affection) * (coro ? 1.15 : 1) * (PETS.some(p => p.inWorld && abil(p, 'faro') && p.medW > 0.5) ? 1.3 : 1);
    petBond(P, (sync ? 1 : 0.6) * dt); P.mood.energy = Math.min(1, P.mood.energy + 0.02 * dt);
  }
  for (const P of PETS) if (P.dog && P.inWorld && P.mode === 'pace' && abil(P, 'carrera')) { rate += [0.3, 0.5, 0.8][rank(P, 'carrera') - 1]; if (Math.random() < dt * 3) spark(P.pos.x, P.pos.y + 0.25, P.pos.z, 0xffc46b, 0, 0.5, 0, 0.6, 0.05); }   // carrera del todo
  if (rate > 0) spiritAdd(rate * dt);
  // hilos de luz: pocas chispas pequeñas que suben de la mascota a tus manos
  if (withP.length && (MED.emitT -= dt) <= 0) {
    MED.emitT = sync ? 0.22 : 0.38;
    for (const P of withP) {
      const L = LINKS.find(o => o.t >= 1); if (!L) break;
      L.t = 0; L.P = P; L.a.set(P.pos.x, P.pos.y + P.legLen * P.growth * 0.75, P.pos.z);
      L.s.material.color.setHex(P.dog ? 0xffc46b : 0x6ff0e2); L.s.visible = true;
    }
  }
  const hx = pl.pos.x + Math.sin(pl.face) * 0.28, hy = pl.pos.y + 1.12, hz = pl.pos.z + Math.cos(pl.face) * 0.28;
  for (const L of LINKS) {
    if (L.t >= 1) continue; L.t += dt / 1.4; if (L.t >= 1) { L.s.visible = false; continue; }
    const u = L.t, a = L.a, cx = (a.x + hx) / 2, cy = Math.max(a.y, hy) + 0.45, cz = (a.z + hz) / 2, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
    L.s.position.set(w0 * a.x + w1 * cx + w2 * hx, w0 * a.y + w1 * cy + w2 * hy, w0 * a.z + w1 * cz + w2 * hz);
    L.s.material.opacity = Math.sin(Math.PI * u) * (MED.sync ? 0.5 : 0.32); L.s.scale.setScalar(0.045 + 0.025 * Math.sin(Math.PI * u));
  }
  for (const R of RINGS) {
    if (R.t >= 1) continue; R.t += dt / R.dur; if (R.t >= 1) { R.m.visible = false; continue; }
    const e = 1 - (1 - R.t) * (1 - R.t); R.m.scale.setScalar(R.r0 + (R.r1 - R.r0) * e); R.m.material.opacity = R.a * (1 - R.t);
  }
  for (const p of SPARKS) {
    if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) { p.s.visible = false; continue; }
    p.s.position.addScaledVector(p.v, dt); p.v.multiplyScalar(Math.exp(-dt * 1.5)); const u = 1 - p.life / p.L;
    p.s.material.opacity = Math.sin(Math.PI * u) * 0.85; p.s.scale.setScalar(p.sz * (1 - 0.4 * u));
  }
  for (const p of PRINTS) {
    if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; }
    p.m.material.opacity = Math.min(1, p.life / 3, (p.L - p.life) * 4) * (p.dot ? 0.75 + 0.25 * Math.sin(now * 4 + p.L * 7) : 0.85);
  }
  sendasStep(dt, now);
  // barra de energía
  if (SPIRIT.glowT > 0) SPIRIT.glowT -= dt;
  const v = Math.round(SPIRIT.v), gl = med || SPIRIT.glowT > 0;
  if (v !== SPIRIT.shown || gl !== SPIRIT.gl) {
    SPIRIT.shown = v; SPIRIT.gl = gl;
    const f = $('#enFill'), n = $('#enNum'), w = $('#spirit');
    if (f) f.style.width = (SPIRIT.v / SPIRIT.max * 100).toFixed(1) + '%'; if (n) n.textContent = v + ' / ' + SPIRIT.max;
    if (w && w.classList) w.classList.toggle('glow', gl);
  }
  if (SPIRIT.dirty && (SPIRIT.saveT -= dt) <= 0) { SPIRIT.saveT = 3; SPIRIT.dirty = false; try { localStorage.setItem('pk-energy', SPIRIT.v.toFixed(1)); } catch (e) {} }
}
// herramientas de prueba (Ajustes): para ver rápido los niveles altos
function testLevelUp() {
  for (const P of PETS) {
    if (soloHidden(P)) continue;
    if (!P.tamed) { P.trust = 1; P.tamed = true; P.mode = 'follow'; P.mood.affection = Math.max(P.mood.affection, 0.5); petTameSlot(P); continue; }
    const l = petLv(P); if (l < maxLv(P)) petBond(P, plvOf(P)[l + 1] - (P.bond || 0) + 0.01); else if (wolfReady(P)) wolfGrow(P);
  }
  PET_UI.sig = ''; CMD.barOn = null; savePets();
}
/* ---------- el lobo: rito de crecimiento, aspecto por fase, aullido, llevarlo en los hombros y sus costumbres ---------- */
const HOWL_CD = [12, 15, 20, 18, 20], HOWL_COST = [0, 0, 0, 15, 25];   // la energía solo se gasta si aúlla en plena pelea
const CARRY_BAD = ['climb', 'wallrun', 'wallclimb', 'wallslide', 'dodge', 'slide', 'roll'], CARRY_V = new V3();
function wolfLook(P) {                          // pelaje, collarín, ojos y luz propia según la fase
  if (!P.dog) return; const ph = petPhase(P), W = WPH[ph];
  for (let i = 0; i < 3; i++) if (P.mats[i] && P.mats[i].color) P.mats[i].color.setHex(W.fur[i]);
  if (P.ruff) P.ruff.scale.setScalar(W.ruff);
  if (P.wEye) { if (P.wEye.color) P.wEye.color.setHex(W.eyeC !== undefined ? W.eyeC : ph >= 4 ? 0xffe9a8 : 0xe0a630); if (P.wEye.emissive) P.wEye.emissive.setHex(ph >= 3 ? 0xffc46b : 0x5a3a00); P.wEye.emissiveIntensity = W.eye; }
  if (W.light > 0 && !P.light) { P.light = new THREE.PointLight(0xffe2a0, 0, 7, 2); scene.add(P.light); }
  P.spiritS = -1;                                // fuerza a recalcular el brillo
}
function wolfGrow(P) {                          // el rito: meditando juntos, la luz del todo lo envuelve y crece a la fase siguiente
  if (!wolfReady(P)) return;
  P.wph = (P.wph || 0) + 1; P.readyMsg = false; P.dirty = true; P.howlAfter = true;
  const W = WPH[P.wph], nm = P.petName || 'Tu lobo', x = P.pos.x, y = P.pos.y, z = P.pos.z;
  ringPulse(x, y, z, 0.2, 3 + P.wph, 1.5, 0xffd98a, 0.85); ringPulse(x, y, z, 0.1, 1.8 + 0.6 * P.wph, 1.1, 0xb388eb, 0.6);
  sparkBurst(x, y + 0.4 * P.growth, z, 0xffd98a, 34); sparkBurst(x, y + 0.2, z, 0x9ffff2, 18);
  chime(523, 0.1); chime(659, 0.09, 0.22); chime(784, 0.09, 0.44); chime(1047, 0.08, 0.7);
  flash('¡' + nm + ' creció! Ahora es ' + W.n.toLowerCase(), '#ffd98a');
  sayAdd(P, '', true, W.n + ': ' + W.d); CMD.sayT = 8;
  P.medGlowT = 3.5; wolfLook(P); addXP(60);
  if (wolfReady(P)) P.readyMsg = true;             // si subió varias fases de golpe, sigue listo para el próximo rito
  PET_UI.sig = ''; CMD.barOn = null; savePets();
}
function wolfPet() { return PETS.find(p => p.dog); }
function howlCmd() {                            // L: aúllan juntos. El efecto crece con la fase
  const P = wolfPet();
  if (!P || !P.tamed) { flash('Primero gánate al lobo', '#ff8fb5'); return; }
  if (!P.inWorld) { flash(petN(P) + ' está en el todo · invócalo primero', '#b388eb'); return; }
  if (!abil(P, 'aullido')) { flash('Todavía no sabe aullar · lo aprende en el Nv ' + (abilIdx(P, 'aullido') + 1), '#b388eb'); return; }
  if (Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z) > 30) { flash(petN(P) + ' está muy lejos para oírte', '#b388eb'); return; }
  if (P.howlCd > 0) { flash(petN(P) + ' recupera el aliento · ' + Math.ceil(P.howlCd) + ' s', '#b388eb'); return; }
  const ph = petPhase(P), cost = ARENA.on && combatActive() ? HOWL_COST[ph] : 0;
  if (SPIRIT.v < cost) { flash('Te falta energía del todo (' + cost + ')', '#b388eb'); SPIRIT.glowT = 0.8; return; }
  if (P.carried) carryEnd(P, true);
  spiritAdd(-cost); wolfHowl(P, true);
  if (!CARRY_BAD.includes(pl.state) && pl.state !== 'air') AN.gest = { kind: 'open', t: 0, dur: 1.3 };
}
function wolfHowl(P, power) {
  if (P.act) petEndAct(P); P.hold = null; P.stay = null; P.play = null; if (P.sleep) { P.sleep = false; P.drowsyT = 0; }
  const ph = petPhase(P); petAct(P, 'howl', ph === 0 ? 2.1 : 3.3, { power, ph }); P.howlCd = HOWL_CD[ph]; P.path = null;
}
function howlOrbTrail(P) {                      // aullido de manada: una hilera de luz hacia el próximo orbe
  if (run.done || !ROUTE[run.next]) return false;
  const orb = ROUTE[run.next], op = orb.g ? orb.g.position : { x: orb.p[0], y: orb.p[1], z: orb.p[2] };
  const dx = op.x - P.pos.x, dz = op.z - P.pos.z, l = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz);
  for (let i = 1; i <= Math.min(9, Math.floor(l / 1.2)); i++) { const x = P.pos.x + dx / l * i * 1.2, z = P.pos.z + dz / l * i * 1.2; printAdd(x, NAV.hAt(x, z), z, a, true, 6 + i * 0.25); }
  return true;
}
function wolfHowlFx(P, A) {                     // lo que hace el aullido en cada fase
  const ph = A.ph, x = P.pos.x, y = P.pos.y, z = P.pos.z, arena = ARENA.on && combatActive();
  ringPulse(x, y, z, 0.2, [1.2, 2.6, 4, 6.5, 9][ph], 1.2, ph >= 3 ? 0xffe2a0 : 0xffc46b, 0.5 + 0.08 * ph);
  P.mood.excite = Math.min(1, P.mood.excite + 0.3); P.mood.fear = 0;
  if (!A.power) { petBond(P, 0.5); return; }                                         // aullido espontáneo: solo cariño
  const near = r => ENEMIES.filter(o => o.alive && o.st !== 'dead' && o.pos.distanceTo(P.pos) < r);
  if (ph === 0) { petBond(P, 1); emote(P, 'n', 1.4); sayAdd(P, 'aulló contigo… le salió un gallito', true); return; }
  if (ph === 1) { spiritAdd(3); petBond(P, 1); if (arena) for (const o of near(4)) o.cd = Math.max(o.cd, 1); sayAdd(P, 'su aullido ya suena a lobo · +3 de energía', true); return; }
  if (ph === 2) {
    petBond(P, 1.5);
    if (arena) { const L = near(6); for (const o of L) o.cd = Math.max(o.cd, 1.8); spiritAdd(3); sayAdd(P, 'aullido de manada: ' + L.length + ' enemigos dudan', true); }
    else { spiritAdd(6); sayAdd(P, 'aullido de manada · +6 de energía' + (howlOrbTrail(P) ? ' · te marca el camino al orbe' : ''), true); }
    return;
  }
  if (ph === 3) {
    petBond(P, 2);
    if (arena) { const L = near(7); for (const o of L) { releaseToken(o); if (o.type === 'bruto') { o.stunT = 2.2; o.st = 'stun'; o.t = 0; } else if (o.st !== 'down' && o.st !== 'air') { o.st = 'stag'; o.t = 1.3; } } slowmo(0.25, 0.5); sayAdd(P, 'el aullido del todo aturdió a ' + L.length, true); }
    else { spiritAdd(8); howlOrbTrail(P); sayAdd(P, 'aullido del todo · +8 de energía', true); }
    return;
  }
  petBond(P, 2); sparkBurst(x, y + 0.6 * P.growth, z, 0xfff2c4, 30); ringPulse(x, y, z, 0.1, 5, 0.9, 0xffffff, 0.6);
  if (arena) {
    const L = near(9); for (const o of L) { const dx = o.pos.x - x, dz = o.pos.z - z, d = Math.hypot(dx, dz) || 1; releaseToken(o); damageEnemy(o, 18, { down: true, kb: 5, stopM: 0.3 }, dx / d, dz / d); }
    PHP.v = Math.min(PHP.max, PHP.v + 15); sayAdd(P, 'la luz de su aullido purificó a ' + L.length + ' sombras y te curó', true);
  } else { spiritAdd(10); howlOrbTrail(P); sayAdd(P, 'aullido de luz · +10 de energía', true); }
}
function carryToggle() {                        // P: llevar al cachorro en los hombros (y bajarlo)
  const P = wolfPet(); if (!P || !P.tamed || !P.inWorld) { flash('Primero gánate al lobo', '#ff8fb5'); return; }
  if (P.carried) { carryEnd(P); return; }
  if (!abil(P, 'hombros')) { flash('Todavía no se deja cargar · lo aprende en el Nv ' + (abilIdx(P, 'hombros') + 1), '#b388eb'); return; }
  if (petPhase(P) > 0) { flash(petN(P) + ' ya es muy grande para tus hombros', '#b388eb'); return; }
  if (combatActive() || AN.medT >= 0 || !pl.ground || CARRY_BAD.includes(pl.state)) { flash('Ahora no puedes cargarlo', '#b388eb'); return; }
  if (Math.hypot(P.pos.x - pl.pos.x, P.pos.z - pl.pos.z) > 2.4 || Math.abs(P.pos.y - pl.pos.y) > 0.9 || P.jump) { flash('Acércate a ' + (P.petName || 'él') + ' para cargarlo', '#b388eb'); return; }
  if (P.act) petEndAct(P); P.sleep = false; P.play = null; P.stay = null; P.hold = null; P.path = null; P.jump = null; P.leap = null;
  P.carried = true; P.carryT = 0; emote(P, 'n', 1.4); petVoice(P, 'whine', 0.35); sayAdd(P, 'se acomoda en tus hombros', true); CMD.barOn = null;
}
function carryEnd(P, quiet) {                   // se baja de un salto, detrás de ti
  if (!P.carried) return; P.carried = false; P.hold = null; CMD.barOn = null;
  const bx = pl.pos.x - Math.sin(pl.face) * 0.7, bz = pl.pos.z - Math.cos(pl.face) * 0.7, k = NAV.near(bx, bz, MONK_G.y, 3);
  const to = k >= 0 ? new V3(NAV.cx(k), NAV.h[k], NAV.cz(k)) : new V3(pl.pos.x, MONK_G.y, pl.pos.z);
  petJump(P, to, 0.42, () => { P.landT = 0.2; P.wobT = 0.4; });
  if (!quiet) sayAdd(P, 'se baja de un salto', true);
}
function wolfCarryStep(P, dt) {                 // en tus hombros: va echado sobre tu nuca y se mueve contigo
  if (petPhase(P) > 0 || !P.inWorld || combatActive() || AN.medT >= 0 || CARRY_BAD.includes(pl.state)) { carryEnd(P); return; }
  neck.getWorldPosition(CARRY_V); const sc = PH.sc || 1, M = P.mood;       // la base del cuello: sobre los hombros, un poco atrás
  P.pos.set(CARRY_V.x - Math.sin(pl.face) * 0.1 * sc, CARRY_V.y - 0.035 * sc, CARRY_V.z - Math.cos(pl.face) * 0.1 * sc);
  P.face = pl.face + Math.PI / 2; P.speed = 0; P.vy = 0; P.jump = null; P.leap = null; P.path = null; P.hold = 'down'; P.play = null; if (P.act) petEndAct(P);
  P.carryT += dt; P.sleep = false; P.drowsyT = 0; petBond(P, dt * 0.05); M.affection = Math.min(1, M.affection + dt * 0.003); M.fear = 0;
  if (P.carryT > 16 && M.energy > 0.85 && Math.random() < dt * 0.06) carryEnd(P);   // ya descansó: quiere caminar
}
function wolfIdle(P, dt) {                      // costumbres de lobo que hace solo a tu lado, según su fase
  if ((P.wIdleCd -= dt) > 0) return false;
  const ph = petPhase(P), M = P.mood, r = Math.random(), idleT = MEV.idleT || 0;
  const go = (k, d, x) => { petAct(P, k, d, x); P.wIdleCd = 7 + Math.random() * 8; return true; };
  if (abil(P, 'aullido') && P.howlCd <= 0 && idleT > 6 && r < dt * 0.025) { wolfHowl(P, false); P.wIdleCd = 12; return true; }
  if (ph === 0 && r < dt * 0.06 * (0.4 + P.pers.play)) return go('tailchase', 2 + Math.random() * 1.5, { dir: Math.random() < 0.5 ? -1 : 1 });
  if (ph >= 1 && ph <= 3 && M.energy > 0.35 && r < dt * 0.05) {
    const a = P.face + (Math.random() - 0.5) * 1.6, d = (1.4 + Math.random()) * Math.max(1, P.growth), x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d;
    if (NAV.okAt(x, z, P.pos.y) && NAV.lineOK(P.pos.x, P.pos.z, x, z, P.pos.y)) return go('mouse', 6, { ph: 'stalk', x, z, t2: 0, wig: 1 });
  }
  if (ph >= 1 && r > 1 - dt * 0.05) return go('mark', 5, { ph: 'sniff', t2: 0 });
  if (ph >= 2 && abil(P, 'vuelo') && idleT > 8 && r < dt * 0.1) return go('sentinel', 14, { t2: 0 });
  return false;
}