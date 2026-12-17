# Human · Pista — app para el celular

El juego se instala en el celular como app (PWA) desde GitHub Pages y se actualiza solo.

## Carpetas

- `juego/pista.html` — el juego tal cual sale del artifact de claude.ai (y `juego/codigo/` con sus módulos).
- `plantilla/` — lo que convierte el juego en app: manifiesto, íconos, service worker, aviso de actualización.
- `herramientas/armar_app.py` — arma la app en `docs/` y sube el número de versión.
- `herramientas/iconos.py` — vuelve a dibujar los íconos.
- `docs/` — la app lista; es lo que GitHub Pages sirve.
- `versiones.json` — versión actual e historial.

## Subir una versión nueva

1. Reemplaza `juego/pista.html` por la versión nueva del juego.
2. Ejecuta:

```powershell
.\publicar.ps1 "qué cambió"
```

Usa `menor` o `mayor` como segundo argumento para saltos más grandes (`.\publicar.ps1 "mapa nuevo" menor`).

En un par de minutos GitHub Pages sirve la versión nueva. Al abrir la app, el celular muestra
"Nueva versión x.y.z · Actualizar"; al tocar Actualizar se recarga con la versión nueva.
El número de versión aparece abajo a la derecha del juego.

## Instalar en el celular

- **Android (Chrome):** abre el enlace de la app, menú ⋮ → "Instalar app" (o "Agregar a pantalla principal").
- **iPhone (Safari):** abre el enlace, botón Compartir → "Agregar a pantalla de inicio".

Después de instalarla funciona sin internet; con internet revisa si hay versión nueva.
