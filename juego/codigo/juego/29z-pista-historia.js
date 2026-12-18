  /* Modo Pista: abre una ventana a la historia (va dentro de STORY, entre 29 y 30) para que 35-pista la pueda pausar */
  if (self.HM_PISTA) self.HM_PISTA_ST = { S: () => S, SOMBRAS: () => SOMBRAS, FU: () => FU, FA: () => FA, hideDummy: v => { try { hideDummy(v); } catch (e) {} }, setObj: t => { try { setObj(t); } catch (e) {} } };
