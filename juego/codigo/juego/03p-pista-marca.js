/* ---------- Modo Pista (nov 2026) ----------
   El juego se reorganizó: por ahora solo personajes, habilidades y movimientos en una pista limpia.
   Todo el código del mundo, la historia y el combate SIGUE AQUÍ (no se borró nada): este módulo solo marca lo que
   arman los módulos del mundo (entre pista-on y pista-off del manifiesto) para que 35-pista lo saque de la escena.
   La versión completa se arma igual que antes en dist/completo.html (sin este módulo). */
self.HM_PISTA = true; self.HM_TAGW = 0;
self.HM_SOLO_SALA = true;   // 28 nov 2026 · el mapa empieza de cero: solo la sala de pruebas (42) y el Escenario 1 (43); las zonas antiguas ya no se arman
self.HM_PISTA_SIN3D = true;   // personajes sin modelo 3D: niño y lobo de piezas (los datos 3D no van en este armado; siguen en completo.html)
{ const add0 = scene.add.bind(scene);
  scene.add = function (...objs) { if (self.HM_TAGW) for (const o of objs) if (o && o.userData) o.userData.pistaMundo = 1; return add0(...objs); }; }
