"""Arma la app instalable (PWA) de Human · Pista.

Uso:
    python herramientas/armar_app.py            # sube la versión de parche (1.0.0 -> 1.0.1)
    python herramientas/armar_app.py menor      # 1.0.3 -> 1.1.0
    python herramientas/armar_app.py mayor      # 1.4.2 -> 2.0.0
    python herramientas/armar_app.py igual      # rearma sin cambiar la versión
    python herramientas/armar_app.py ... -n "nota de la versión"

Lee juego/pista.html (el juego tal cual sale del artifact) y escribe la app en docs/:
index.html con el manifiesto y el aviso de actualización, sw.js con la versión,
version.json y las librerías en docs/vendor/ para que funcione sin internet.
"""
import json, re, sys, shutil, urllib.request, datetime, hashlib
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
JUEGO = RAIZ / 'juego' / 'pista.html'
PLANTILLA = RAIZ / 'plantilla'
SALIDA = RAIZ / 'docs'
VERSIONES = RAIZ / 'versiones.json'

VENDOR = {
    'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js': 'vendor/three-0.149.0.min.js',
    'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js': 'vendor/cannon-es-0.20.0.js',
    'https://cdn.jsdelivr.net/npm/cannon@0.6.2/build/cannon.min.js': 'vendor/cannon-0.6.2.min.js',
}


def leer_versiones():
    if VERSIONES.exists():
        return json.loads(VERSIONES.read_text(encoding='utf-8'))
    return {'actual': '0.9.9', 'historial': []}


def subir(v, tipo):
    a, b, c = (int(x) for x in v.split('.'))
    if tipo == 'mayor':
        return f'{a + 1}.0.0'
    if tipo == 'menor':
        return f'{a}.{b + 1}.0'
    if tipo == 'igual':
        return v
    return f'{a}.{b}.{c + 1}'


def bajar_vendor():
    (SALIDA / 'vendor').mkdir(parents=True, exist_ok=True)
    cache = RAIZ / 'vendor-cache'
    cache.mkdir(exist_ok=True)
    for url, local in VENDOR.items():
        c = cache / Path(local).name
        if not c.exists():
            print('Bajando', url)
            with urllib.request.urlopen(url, timeout=60) as r:
                c.write_bytes(r.read())
        shutil.copy2(c, SALIDA / local)


def main():
    args = sys.argv[1:]
    nota = ''
    if '-n' in args:
        i = args.index('-n')
        nota = args[i + 1] if i + 1 < len(args) else ''
        del args[i:i + 2]
    tipo = args[0] if args else 'parche'

    vs = leer_versiones()
    ver = subir(vs['actual'], tipo)
    fecha = datetime.datetime.now().strftime('%Y-%m-%d %H:%M')

    html = JUEGO.read_text(encoding='utf-8')
    for url, local in VENDOR.items():
        assert url in html, 'No encontré ' + url + ' en el juego'
        html = html.replace(url, './' + local)

    cabeza = (PLANTILLA / 'cabeza.html').read_text(encoding='utf-8')
    pie = (PLANTILLA / 'pie.html').read_text(encoding='utf-8').replace('__VERSION__', ver)
    html = html.replace('<head>', '<head>' + cabeza, 1)
    cierre = html.rfind('</body>')
    html = html[:cierre] + pie + html[cierre:]

    if SALIDA.exists():
        for p in SALIDA.iterdir():
            if p.name in ('CNAME', 'godot'):   # godot/: los APK del remake en Godot
                continue
            shutil.rmtree(p) if p.is_dir() else p.unlink()
    SALIDA.mkdir(exist_ok=True)
    bajar_vendor()
    (SALIDA / 'index.html').write_text(html, encoding='utf-8')
    modelos = RAIZ / 'juego' / 'modelos'          # niño 3D, lobo y animaciones (los carga juego/64-modelos.js)
    if modelos.is_dir():
        shutil.copytree(modelos, SALIDA / 'modelos')
    for f in PLANTILLA.iterdir():
        if f.name in ('cabeza.html', 'pie.html'):
            continue
        if f.is_dir():
            shutil.copytree(f, SALIDA / f.name)
        else:
            shutil.copy2(f, SALIDA / f.name)

    # El service worker lleva la versión y una huella de los archivos: si cambia algo, el celular actualiza.
    archivos = sorted(p.relative_to(SALIDA).as_posix() for p in SALIDA.rglob('*') if p.is_file() and p.name != 'sw.js')
    huella = hashlib.sha256(b''.join((SALIDA / a).read_bytes() for a in archivos)).hexdigest()[:10]
    sw = (SALIDA / 'sw.js').read_text(encoding='utf-8')
    sw = sw.replace('__VERSION__', f'{ver}-{huella}').replace('__ARCHIVOS__', json.dumps(['./'] + [a for a in archivos if a != 'version.json']))
    (SALIDA / 'sw.js').write_text(sw, encoding='utf-8')
    (SALIDA / 'version.json').write_text(json.dumps({'version': ver, 'fecha': fecha, 'nota': nota}, ensure_ascii=False), encoding='utf-8')
    (SALIDA / '.nojekyll').write_text('', encoding='utf-8')

    if tipo != 'igual' or not vs['historial']:
        vs['historial'].insert(0, {'version': ver, 'fecha': fecha, 'nota': nota})
    vs['actual'] = ver
    VERSIONES.write_text(json.dumps(vs, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Listo: versión {ver} ({huella}) en {SALIDA}')


if __name__ == '__main__':
    main()
