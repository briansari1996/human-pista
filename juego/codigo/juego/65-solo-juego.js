try {   // Solo juego (17 dic 2026): sin Creator ni Studio, mapa chico (sala de pruebas + Escenario 1 con el árbol y el claro)
/* · Se sacaron del armado: 31-studio-puente (paquetes del Studio), 33e-editar-en-vivo y 35c-creator (pantalla del Creator),
     51-bosque y el mapa grande con su historia (57-mapa-nuevo, 58-sombra-faro, 59-historia1, 60-aspecto).
   · Aquí se esconde lo que quedaba del Creator en pantalla (botones de inicio y Ajustes) y se borra su paquete viejo
     guardado, para que no siga cambiando el juego por debajo. */
(() => {
  const css = document.createElement('style');
  css.textContent = '#stStudio,#bHmStudio,#bHmStudio2,#bHmOn,#bHcEdit,.hmst,.hm-only-creator,#hcEdBar{display:none!important}';
  document.head.appendChild(css);
  try { const b = document.getElementById('bHmStudio'); const box = b && b.closest('.hmbox'); if (box) box.remove(); } catch (e) {}
  try { localStorage.setItem('hm-studio-on', '0'); } catch (e) {}
})();
} catch (e) { console.error('65-solo-juego', e); }
