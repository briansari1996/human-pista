try {   // Movilidad · Tanda 2: ritmo y peso (28 nov 2026)
/* El personaje se movía «de golpe»: llegaba a toda velocidad en una décima de segundo, giraba en seco y frenaba en el acto.
   Aquí se le da peso, sin tocar el código de movimiento original (se envuelve approachH, update y slowStep):
   · Ritmo: todo el juego un poco más lento (×0,7 a ×1; por defecto ×0,9). Es como el mundo en otra velocidad: animaciones, saltos y
     física quedan iguales en forma, solo más pausados.
   · Peso (Ligero · Medio · Pesado): acelera de a poco, frena con inercia, gira en curva (más abierta mientras más rápido vas)
     y en el aire cambia de rumbo más suave. «Ligero» es casi como antes.
   · Caídas con peso: desde más de ~2,5 m pierdes velocidad al tocar el suelo, tardas un poco en volver a arrancar y la cámara se hunde un poco.
   · Se ajusta en 🎯 (sección «Ritmo y peso»); se guarda en hm-peso. self.HM_PESO para pruebas. */
if (self.HM_PISTA) (() => {
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const CFG = Object.assign({ ritmo: 0.9, peso: 0.6 }, (() => { try { return JSON.parse(localStorage.getItem('hm-peso') || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('hm-peso', JSON.stringify(CFG)); } catch (e) {} };
  const inLab = () => !!(self.HM_LAB && HM_LAB.S && HM_LAB.S.on);

  /* ---------- ritmo: el tiempo del juego ---------- */
  try { const ss = slowStep; slowStep = function (dt) { ss(dt); SLOWM.k *= cl(CFG.ritmo, 0.5, 1.2); }; } catch (e) { console.error('Peso', e); }

  /* ---------- peso al moverse en el suelo y en el aire ---------- */
  const LOCO = new Set(['run', 'idle']);
  function groundMove(tx, tz, dt) {
    const p = CFG.peso, vx = pl.vel.x, vz = pl.vel.z, hs = Math.hypot(vx, vz), ts = Math.hypot(tx, tz);
    const ACC = lerp(30, 7, p), BRAKE = lerp(35, 11, p), sp = cl(hs / Math.max(1, P.speed), 0, 1.4);
    if (ts < 0.05) {   // soltaste el stick: frena con inercia en la misma dirección
      const ns = Math.max(0, hs - BRAKE * dt); if (hs > 1e-4) { pl.vel.x = vx / hs * ns; pl.vel.z = vz / hs * ns; } return;
    }
    const ux = tx / ts, uz = tz / ts;
    if (hs < 0.6) { const ns = Math.min(ts, hs + ACC * dt); pl.vel.x = ux * ns; pl.vel.z = uz * ns; return; }   // casi quieto: gira en el lugar
    let dx = vx / hs, dz = vz / hs; const ang = Math.atan2(dx * uz - dz * ux, dx * ux + dz * uz);   // ángulo con signo hacia donde quieres ir
    const turn = lerp(14, 7, p) * lerp(1, lerp(0.85, 0.34, p), cl(sp, 0, 1)) * dt, a = cl(ang, -turn, turn), c = Math.cos(a), s = Math.sin(a);
    const nx = dx * c - dz * s, nz = dx * s + dz * c; dx = nx; dz = nz;
    const want = ts * (0.5 + 0.5 * Math.max(0, Math.cos(ang)));   // giro cerrado: baja la velocidad mientras dobla
    const ns = want > hs ? Math.min(want, hs + ACC * dt) : Math.max(want, hs - BRAKE * dt);
    pl.vel.x = dx * ns; pl.vel.z = dz * ns;
  }
  try {
    const ah = approachH;
    approachH = function (tx, tz, a, dt) {
      if (!(CFG.peso > 0.02) || !inLab()) return ah(tx, tz, a, dt);
      if (pl.ground && LOCO.has(pl.state) && !AN.atk && !pl.guard) return groundMove(tx, tz, dt);
      if (!pl.ground && pl.state === 'air') {   // en el aire: cambia de rumbo más suave y NO acelera más allá de lo que llevabas al despegar (antes al saltar salía disparado hacia adelante)
        const ts = Math.hypot(tx, tz), cap = Math.max(L.takeoff || 0, 1.2); if (ts > cap) { tx *= cap / ts; tz *= cap / ts; }
        return ah(tx, tz, a * lerp(1, 0.42, CFG.peso), dt); }
      return ah(tx, tz, a, dt);
    };
  } catch (e) { console.error('Peso', e); }

  /* ---------- caídas con peso ---------- */
  const L = { maxY: 0, air: false };
  try {
    const up0 = update;
    update = function (dt) {
      const wasG = pl.ground; if (!wasG) L.maxY = Math.max(L.maxY, pl.pos.y); else { L.maxY = pl.pos.y; L.takeoff = Math.hypot(pl.vel.x, pl.vel.z); }
      const r = up0(dt);
      try {
        if (!wasG && pl.ground && inLab() && CFG.peso > 0.02 && pl.state !== 'roll' && pl.state !== 'slide' && pl.state !== 'dodge') {
          const drop = L.maxY - pl.pos.y;
          if (drop > 2.5) {
            const k = cl((drop - 2.5) / 7, 0, 1) * CFG.peso;
            pl.vel.x *= 1 - 0.6 * k; pl.vel.z *= 1 - 0.6 * k; pl.slowT = Math.max(pl.slowT || 0, 0.15 + 0.45 * k);
            AN.land = Math.max(AN.land || 0, Math.min(1.35, 0.6 + k)); try { cam.cur.y -= 0.1 + 0.3 * k; } catch (e) {}
          }
          L.maxY = pl.pos.y;
        }
      } catch (e) {}
      return r;
    };
  } catch (e) { console.error('Peso', e); }

  /* ---------- en el panel 🎯 ---------- */
  const PES = [[0.15, 'Ligero'], [0.6, 'Medio'], [0.9, 'Pesado']], RIT = [0.7, 0.8, 0.9, 1];
  const near = (v, L) => L.reduce((b, x) => Math.abs((x[0] !== undefined ? x[0] : x) - v) < Math.abs((b[0] !== undefined ? b[0] : b) - v) ? x : b);
  try {
    if (self.HM_SALA && HM_SALA.S) (HM_SALA.S.extra || (HM_SALA.S.extra = [])).push({
      html: () => { const pr = near(CFG.peso, PES)[0], rr = near(CFG.ritmo, RIT);
        return '<h4 style="margin-top:12px">⚖️ Ritmo y peso</h4>' +
          '<div class="r"><span>Ritmo</span>' + RIT.map(v => `<button type="button" data-rit="${v}" class="${rr === v ? 'on' : ''}">×${String(v).replace('.', ',')}</button>`).join('') + '</div>' +
          '<div class="r"><span>Peso</span>' + PES.map(([v, n]) => `<button type="button" data-pes="${v}" class="${pr === v ? 'on' : ''}">${n}</button>`).join('') + '</div>'; },
      click: b => { if (b.dataset.rit) { CFG.ritmo = +b.dataset.rit; save(); return true; } if (b.dataset.pes) { CFG.peso = +b.dataset.pes; save(); return true; } return false; }
    });
  } catch (e) {}
  self.HM_PESO = { CFG, save, L };   // L.takeoff: los lanzamientos (39, 54) lo suben para que el aire no los frene
})();
} catch (e) { console.error('Peso', e); }
