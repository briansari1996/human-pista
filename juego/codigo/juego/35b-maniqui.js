try {   // Modo Pista: el personaje nuevo (maniquí con camisa) en lugar del niño de piezas, sobre las mismas articulaciones
if (self.HM_PISTA && self.HM_MANIQUI) (() => {
  let pr = 'turquesa'; try { pr = localStorage.getItem('hm-man-print') || 'turquesa'; } catch (e) {}   // la misma elección del Creator (botón 👕)
  const MK = HM_MANIQUI.build({ model, root, pelvis, spine, spine2, chest, neck, head, armL, armR, legL, legR }, { print: pr === 'sin' ? 'turquesa' : pr });
  if (pr === 'sin') MK.setCamisa(false);
  const beadsOff = () => { try { for (const b of NECK.beads) b.m.visible = false; } catch (e) {} };   // el collar de cuentas va suelto en la escena
  beadsOff();
  let t = 0; const prev = self.HM_FRAME;
  // 28 nov 2026 · sin destellos: el aura de energía (espiral de chispas al meditar quieto, la bola entre las manos y los rayos) no se muestra
  const auraOff = () => { try { staff.visible = false; } catch (e) {}   // el bastón en la espalda: sus dos puntas de luz parpadeaban (33 lo mostraba y 35b lo escondía cada 0,3 s)
    try { AN.aura = 0; AN.ball = 0; AURA.acc = 0; AURA.ball.visible = false; for (const p of AURA.parts) { p.life = 0; p.sp.visible = false; } for (const b of AURA.bolts) { b.life = 0; b.ln.visible = false; } } catch (e) {} };
  self.HM_FRAME = (dt, now) => { if (prev) prev(dt, now); auraOff(); t -= dt || 0; if (t <= 0) { t = 0.3; try { MK.hideOld(); beadsOff(); } catch (e) {} } };
  try { HPH[2].head = 1; PH.hd = 1; } catch (e) {}   // 28 nov 2026 · cabeza de tamaño adulto (la fase «Joven» la agrandaba un 8 %)
  if (!PH.force) { PH.force = 3; try { phaseApply(2, true); } catch (e) {} }   // tamaño de joven (fase «Joven», 90 %), no de niño
  self.HM_MAN = MK;
})();
} catch (e) { console.error('Maniquí', e); }
