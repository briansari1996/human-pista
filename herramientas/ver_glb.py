"""Muestra lo que trae un GLB: mallas, huesos, animaciones (con duración) y tamaño."""
import json, struct, sys
from pathlib import Path


def leer(p):
    b = Path(p).read_bytes()
    n = struct.unpack_from('<I', b, 12)[0]
    return json.loads(b[20:20 + n]), b


for p in sys.argv[1:]:
    js, b = leer(p)
    print('==', Path(p).name, len(b) // 1024, 'KB')
    print('mallas:', [m.get('name') for m in js.get('meshes', [])])
    sk = js.get('skins', [])
    if sk:
        print('huesos:', len(sk[0]['joints']), [js['nodes'][j]['name'] for j in sk[0]['joints']][:70])
    acc = js.get('accessors', [])
    anims = []
    for a in js.get('animations', []):
        t = max((acc[s['input']].get('max', [0])[0] for s in a['samplers']), default=0)
        anims.append(f"{a.get('name')}({t:.1f}s)")
    print(len(anims), 'animaciones:', ', '.join(anims))
