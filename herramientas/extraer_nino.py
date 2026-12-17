"""Saca el GLB del niño oficial (self.HM_NINO3D_B64 en 33p-nino3d-datos.js) a assets/nino-oficial.glb."""
import base64, re, sys
from pathlib import Path
src = Path(sys.argv[1]).read_text(encoding='utf-8')
m = re.search(r"HM_NINO3D_B64\s*=\s*['\"]([A-Za-z0-9+/=]+)['\"]", src)
out = Path(__file__).resolve().parent.parent / 'assets' / 'nino-oficial.glb'
out.write_bytes(base64.b64decode(m.group(1)))
print(out, out.stat().st_size)
