"""Servidor del taller de modelos: sirve assets/ y guarda con PUT /salida/<archivo> en assets/salida/."""
import http.server, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / 'assets'
SALIDA = RAIZ / 'salida'


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(RAIZ), **k)

    def do_PUT(self):
        nombre = Path(self.path).name
        if not self.path.startswith('/salida/') or not nombre or '..' in self.path:
            self.send_error(400)
            return
        n = int(self.headers.get('Content-Length', 0))
        SALIDA.mkdir(exist_ok=True)
        (SALIDA / nombre).write_bytes(self.rfile.read(n))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'ok')

    do_POST = do_PUT   # las páginas de otro puerto (el juego local) pueden mandar POST sin permiso CORS


http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8767), H).serve_forever()
