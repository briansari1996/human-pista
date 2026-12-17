"""Baja paquetes CC0 a assets/descargas/<nombre>/ y los descomprime ahí."""
import sys, urllib.request, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / 'assets' / 'descargas'
PAQ = {
    'ual1': 'https://opengameart.org/sites/default/files/universal_animation_librarystandard.zip',
    'ual2': 'https://opengameart.org/sites/default/files/universal_animation_library_2standard.zip',
    # Quaternius en Poly Pizza (CC0 1.0, animados): lobo del Ultimate Animated Animal Pack (2021) y lobo de 2023
    'lobo2021': 'https://static.poly.pizza/f1d12388-e39b-4157-b32a-646a1d089fc4.glb',
    'lobo2023': 'https://static.poly.pizza/2cd00c92-295b-4652-b1a3-c3a1394e5d83.glb',
}
for nombre in (sys.argv[1:] or PAQ):
    d = RAIZ / nombre
    d.mkdir(parents=True, exist_ok=True)
    if PAQ[nombre].endswith('.glb'):
        g = d / (nombre + '.glb')
        if not g.exists():
            req = urllib.request.Request(PAQ[nombre], headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=300) as r:
                g.write_bytes(r.read())
        print(nombre, g.stat().st_size, 'bytes')
        continue
    z = d / (nombre + '.zip')
    if not z.exists():
        req = urllib.request.Request(PAQ[nombre], headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=300) as r:
            z.write_bytes(r.read())
    with zipfile.ZipFile(z) as f:
        f.extractall(d / 'contenido')
        print(nombre, z.stat().st_size, 'bytes,', len(f.namelist()), 'archivos')
