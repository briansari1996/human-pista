"""Arma juego/pista.html uniendo los módulos de juego/codigo en el orden de manifiesto.json ("dist/pista.html").
Uso:  python herramientas/armar_juego.py
Es lo mismo que hace codigo/build.py en el artifact, pero solo para el juego."""
import json, os
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
COD = RAIZ / 'juego' / 'codigo'
man = json.loads((COD / 'manifiesto.json').read_text(encoding='utf-8'))
trozos = []
for p in man['dist/pista.html']:
    t = (COD / p['archivo']).read_text(encoding='utf-8')
    s = ' ' * p.get('sangria', 0)
    if s:
        t = '\n'.join(s + l if l else l for l in t.split('\n'))
    trozos.append(t)
html = '\n'.join(trozos)
(RAIZ / 'juego' / 'pista.html').write_text(html, encoding='utf-8', newline='')
print(f'juego/pista.html: {len(html):,} bytes, {len(man["dist/pista.html"])} módulos')
