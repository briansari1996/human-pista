"""Pone el niño nuevo en el juego: assets/nino-ubc.glb → juego/modelos/nino-glb.json (base64) y
assets/salida/nino-anims-ubc.json → juego/modelos/nino-anims.json."""
import base64, json, shutil, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
glb = open(os.path.join(R, 'assets', 'nino-ubc.glb'), 'rb').read()
open(os.path.join(R, 'juego', 'modelos', 'nino-glb.json'), 'w').write(json.dumps({'glb': base64.b64encode(glb).decode(), 'fuente': 'Quaternius Universal Base Characters, Superhero_Male + Hair_SimpleParted (CC0)'}))
shutil.copyfile(os.path.join(R, 'assets', 'salida', 'nino-anims-ubc.json'), os.path.join(R, 'juego', 'modelos', 'nino-anims.json'))
for f in ('nino-glb.json', 'nino-anims.json'): print(f, os.path.getsize(os.path.join(R, 'juego', 'modelos', f)) // 1024, 'KB')
