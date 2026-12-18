try {   // HumanCreator HC3: en el agua se camina más lento y salpica (niño, lobo y mascotas); el brillo del agua se mueve
const TERR = typeof HM_TERRENO === 'object' ? HM_TERRENO : null;
if (TERR && TERR.water) {
  const last = new Map(); let spl = 0;
  const slow = (Q, key, k) => { const L = last.get(key); if (L && TERR.agua(Q.x, Q.z) && Q.y < 0.6) { Q.x = L.x + (Q.x - L.x) * k; Q.z = L.z + (Q.z - L.z) * k; } last.set(key, { x: Q.x, z: Q.z }); };
  const prevF3 = self.HM_FRAME;
  self.HM_FRAME = (dt, now) => {
    if (prevF3) prevF3(dt, now);
    try {
      if (TERR.tex) { TERR.tex.offset.x = (now * 0.018) % 1; TERR.tex.offset.y = (now * 0.011) % 1; }
      const p = pl.pos, inW = TERR.agua(p.x, p.z) && p.y < 0.6;
      const L = last.get('pl'), moved = L ? Math.hypot(p.x - L.x, p.z - L.z) : 0;
      slow(p, 'pl', 0.62);
      try { for (const P of PETS) if (P.pos) slow(P.pos, P, 0.7); } catch (e) {}
      spl -= dt; if (inW && moved > dt * 1.2 && spl <= 0) { spl = 0.22; try { puff(new V3(p.x, 0.28, p.z), 3, 0.45); } catch (e) {} try { sfx('slide', 0.08); } catch (e) {} }
    } catch (e) {}
  };
}
} catch (e) { console.error('HumanCreator agua', e); }
