/* ---------- HumanCreator HC12 · cielo y partículas (lo MISMO en el juego y en el Creator) ----------
   · luna(g, tamaño, fase, color): dibuja la luna con su fase en un canvas (0 = nueva, 0,5 = llena, 1 = nueva otra vez).
   · TIPOS: las partículas que puedes poner (cómo se mueven, su forma y sus valores de partida).
   · Valores de partida del cielo (DEF) y lo que se puede cambiar por zona (ZK). */
self.HM_CIELO = (() => {
  const DEF = {
    luna: { tam: 1, fase: 0.5, c: '#e6ecff', br: 1, dir: 225, alt: 40 },
    aurora: { k: 0, c1: '#5dffb0', c2: '#9a6bff', vel: 1, dir: 0, alto: 1 },
    fugaces: { k: 0 },
    nubes: { k: 1, vel: 1, c: '#ffffff' }
  };
  // f: -1 cae · 1 sube · 0 flota · forma: 0 punto suave, 1 chispa, 2 pétalo, 3 burbuja, 4 hoja, 5 estrella
  const TIPOS = {
    chispas: { n: 'Chispas', i: '✦', f: 1, forma: 1, add: 1, c: '#ffb04a', cant: 80, tam: 0.07, vel: 1.6, sway: 0.25, alto: 3, gira: 0, blink: 0.6 },
    petalos: { n: 'Pétalos', i: '🌸', f: -1, forma: 2, add: 0, c: '#ffc0d8', cant: 90, tam: 0.13, vel: 0.6, sway: 1.1, alto: 6, gira: 2, blink: 0 },
    hojas: { n: 'Hojas', i: '🍂', f: -1, forma: 4, add: 0, c: '#d08a3a', cant: 60, tam: 0.16, vel: 0.75, sway: 1.4, alto: 7, gira: 1.6, blink: 0 },
    ceniza: { n: 'Ceniza', i: '◌', f: 1, forma: 0, add: 0, c: '#8a8a90', cant: 140, tam: 0.06, vel: 0.35, sway: 0.6, alto: 5, gira: 0, blink: 0 },
    burbujas: { n: 'Burbujas', i: '○', f: 1, forma: 3, add: 0, c: '#bfe8ff', cant: 50, tam: 0.14, vel: 0.8, sway: 0.3, alto: 3.5, gira: 0, blink: 0 },
    luciernagas: { n: 'Luciérnagas', i: '✧', f: 0, forma: 0, add: 1, c: '#d8ff8a', cant: 40, tam: 0.11, vel: 0.6, sway: 0.9, alto: 2.4, gira: 0, blink: 1 },
    nieve: { n: 'Nieve', i: '❄', f: -1, forma: 0, add: 0, c: '#f4f8ff', cant: 200, tam: 0.07, vel: 1.1, sway: 0.5, alto: 9, gira: 0, blink: 0 },
    polvo: { n: 'Polvo de luz', i: '·', f: 0, forma: 0, add: 1, c: '#ffe6a8', cant: 120, tam: 0.04, vel: 0.25, sway: 0.7, alto: 4, gira: 0, blink: 0.4 },
    magia: { n: 'Magia', i: '✶', f: 1, forma: 5, add: 1, c: '#9ffff2', cant: 60, tam: 0.1, vel: 0.9, sway: 0.5, alto: 3, gira: 1, blink: 0.7 },
    gotas: { n: 'Gotas', i: '💧', f: -1, forma: 0, add: 0, c: '#9fd0ff', cant: 120, tam: 0.05, vel: 3.5, sway: 0.05, alto: 5, gira: 0, blink: 0 }
  };
  const PRESETS = [['fogata', 'Fogata', { k: 'chispas', r: 0.6, cant: 90 }], ['cerezo', 'Cerezo', { k: 'petalos', r: 4, cant: 110 }], ['otono', 'Otoño', { k: 'hojas', r: 6 }], ['volcan', 'Volcán', { k: 'ceniza', r: 8, cant: 220 }],
    ['fuente', 'Fuente', { k: 'burbujas', r: 1.2 }], ['claro', 'Claro mágico', { k: 'luciernagas', r: 6, cant: 60 }], ['altar', 'Altar', { k: 'magia', r: 1.5 }], ['cascada', 'Cascada', { k: 'gotas', r: 1.5, cant: 160 }]];
  // lo que una zona puede tener propio (V1)
  const ZK = [['nieblaI', 'Niebla', 0, 1], ['lluviaI', 'Lluvia', 0, 1], ['nieve', 'Nieve', 0, 1], ['luci', 'Luciérnagas', 0, 1], ['polen', 'Polen', 0, 1], ['bloom', 'Brillo de la luz', 0, 1.5], ['luz', 'Luz de la zona', 0.6, 1.5]];
  const ZPRE = { claro: ['Claro', {}], bosque: ['Bosque espeso', { nieblaI: 0.45, luci: 0.6, luz: 0.85 }], cumbre: ['Cumbre nevada', { nieve: 0.9, nieblaI: 0.3, luz: 1.1 }], pantano: ['Pantano', { nieblaI: 0.8, luci: 0.4, luz: 0.8, nieblaC: '#4a5a4a' }],
    templo: ['Templo de luz', { polen: 0.6, bloom: 0.9, luz: 1.15 }], tormenta: ['Tormenta', { lluviaI: 1, nieblaI: 0.5, luz: 0.8 }], sombra: ['Lugar de sombra', { nieblaI: 0.6, luz: 0.7, nieblaC: '#2a1a3a' }] };
  function luna(g, S, fase, color) {
    const r = S * 0.4, cx = S / 2, cy = S / 2, p = ((+fase % 1) + 1) % 1, k = Math.cos(p * Math.PI * 2), wax = p < 0.5;
    g.clearRect(0, 0, S, S); g.save();
    if (!wax) { g.translate(S, 0); g.scale(-1, 1); }                        // menguante: el mismo dibujo, al revés
    g.fillStyle = color || '#e6ecff';
    if (Math.abs(p - 0.5) < 0.004) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); }
    else if (p > 0.004 && p < 0.996) {
      g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2); g.fill();   // mitad iluminada
      g.globalCompositeOperation = k > 0 ? 'destination-out' : 'source-over'; g.beginPath(); g.ellipse(cx, cy, Math.abs(k) * r, r, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalCompositeOperation = 'source-atop';                             // manchas suaves (mares)
    g.fillStyle = 'rgba(70,80,120,.16)'; for (const [x, y, rr] of [[-0.25, -0.2, 0.22], [0.15, 0.1, 0.28], [-0.1, 0.35, 0.14], [0.3, -0.35, 0.12]]) { g.beginPath(); g.arc(cx + x * r, cy + y * r, rr * r, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgba(120,130,170,.14)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();   // la parte oscura se ve apenas
    g.restore();
  }
  const merge = (C) => { const o = {}; for (const k in DEF) o[k] = Object.assign({}, DEF[k], (C && typeof C[k] === 'object' && C[k]) || {}); return o; };
  return { DEF, TIPOS, PRESETS, ZK, ZPRE, luna, merge };
})();
