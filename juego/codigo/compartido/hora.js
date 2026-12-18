/* ---------- v15 · hora del día (el MISMO cálculo en el juego y en StudioHuman) ----------
   La noche de siempre va de ~21:30 a ~4:30 (usa tu Ambiente). Entre medio: amanecer, día, tarde y atardecer, con mezcla suave. */
self.HM_HORA = (() => {
  // [hora, cielo arriba, medio, horizonte, niebla, sol, fuerza del sol, luz ambiente, exposición, estrellas]
  const KF = [
    [5.5, '#1d2552', '#6a4f7a', '#c98a7a', '#5a4a66', '#ffb38a', 0.8, 1.05, 1.0, 0.5],
    [7, '#2f4f96', '#e59a8a', '#ffd0a0', '#c8a0a0', '#ffc89a', 1.15, 1.25, 1.12, 0.1],
    [12, '#3d7cc9', '#8fc0e8', '#d8ecf5', '#b8cfe0', '#fff4e0', 1.6, 1.6, 1.22, 0],
    [17, '#4a78b8', '#b8b8d0', '#f2d2b0', '#c0b0b8', '#ffe2b8', 1.4, 1.4, 1.15, 0],
    [19, '#2b2d6e', '#c4786c', '#f0b184', '#7a5a6e', '#ffc69a', 1.1, 1.2, 1.08, 0.3],
    [20.5, '#14183e', '#4a3a6a', '#8a5a6a', '#3a3050', '#c8b8ff', 0.95, 1.05, 1.02, 0.7]];
  const NAMES = [[null, 'Noche de siempre'], [6.3, 'Amanecer'], [9, 'Mañana'], [12, 'Mediodía'], [16, 'Tarde'], [18.7, 'Atardecer'], [20.6, 'Anochecer']];
  function dayAt(h) {                                                    // null = la noche de siempre
    h = ((h % 24) + 24) % 24; const F = KF[0], L = KF[KF.length - 1];
    if (h < F[0] - 1 || h > L[0] + 1) return null;
    if (h <= F[0]) return { a: null, b: F, k: h - (F[0] - 1) };
    if (h >= L[0]) return { a: L, b: null, k: h - L[0] };
    for (let i = 0; i < KF.length - 1; i++) if (h >= KF[i][0] && h <= KF[i + 1][0]) return { a: KF[i], b: KF[i + 1], k: (h - KF[i][0]) / (KF[i + 1][0] - KF[i][0]) };
    return null;
  }
  const hx = c => '#' + c.getHexString();
  function mix(B, h) {                                                   // B: la noche con tu Ambiente (mismo formato que KF)
    if (h === null || h === undefined) return B; const D = dayAt(h); if (!D) return B;
    const a = D.a || B, b = D.b || B, k = Math.max(0, Math.min(1, D.k));
    return a.map((v, i) => i === 0 ? h : typeof v === 'number' ? v + (b[i] - v) * k : hx(new THREE.Color(v).lerp(new THREE.Color(b[i]), k)));
  }
  const fmt = h => { if (h === null || h === undefined) return 'Noche de siempre'; const m = Math.round(((h % 24) + 24) % 24 * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  return { KF, NAMES, dayAt, mix, fmt };
})();
