"""Dibuja los íconos de la app (sin librerías): luna espiritual con los cuatro elementos."""
import zlib, struct, math
from pathlib import Path

SAL = Path(__file__).resolve().parent.parent / 'plantilla' / 'iconos'
SAL.mkdir(parents=True, exist_ok=True)


def png(path, w, h, px):
    raw = b''.join(b'\x00' + bytes(px[y * w * 4:(y + 1) * w * 4]) for y in range(h))
    def ch(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b''))


def hexc(h):
    return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))


FONDO_A, FONDO_B = hexc('#2a2160'), hexc('#0c0e22')
LUNA = hexc('#fff3c4')
ELEM = [hexc('#bfe8ff'), hexc('#ff8a3d'), hexc('#8bc46a'), hexc('#4fb6ff')]  # arriba, derecha, abajo, izquierda


def color(u, v, escala):
    # u, v en [-1, 1] respecto del centro; escala achica el dibujo (para la versión "maskable")
    u, v = u / escala, v / escala
    r = math.hypot(u, v)
    t = min(1, r / 1.4)
    c = [FONDO_A[i] * (1 - t) + FONDO_B[i] * t for i in range(3)]
    # halo
    g = math.exp(-((r - 0.42) ** 2) / 0.02) * 0.35 + math.exp(-r * r / 0.25) * 0.25
    c = [min(1, c[i] + LUNA[i] * g) for i in range(3)]
    # anillo fino
    if abs(r - 0.62) < 0.012:
        c = [c[i] * 0.4 + LUNA[i] * 0.6 for i in range(3)]
    # luna creciente
    if r < 0.38 and math.hypot(u - 0.14, v + 0.08) > 0.32:
        c = list(LUNA)
    # cuatro elementos
    for k, col in enumerate(ELEM):
        a = -math.pi / 2 + k * math.pi / 2
        cx, cy = 0.62 * math.cos(a), 0.62 * math.sin(a)
        d = math.hypot(u - cx, v - cy)
        if d < 0.11:
            c = list(col)
        elif d < 0.16:
            k2 = (0.16 - d) / 0.05 * 0.5
            c = [c[i] * (1 - k2) + col[i] * k2 for i in range(3)]
    return c


def icono(nombre, n, escala=1.0, redondo=True):
    ss = 3
    px = bytearray(n * n * 4)
    rad = n * 0.22
    for y in range(n):
        for x in range(n):
            acc = [0, 0, 0]
            for sy in range(ss):
                for sx in range(ss):
                    u = ((x + (sx + .5) / ss) / n) * 2 - 1
                    v = ((y + (sy + .5) / ss) / n) * 2 - 1
                    c = color(u, v, escala)
                    for i in range(3):
                        acc[i] += c[i]
            alfa = 255
            if redondo:
                dx = max(0, abs(x + .5 - n / 2) - (n / 2 - rad))
                dy = max(0, abs(y + .5 - n / 2) - (n / 2 - rad))
                alfa = int(255 * max(0, min(1, rad - math.hypot(dx, dy) + .5)))
            o = (y * n + x) * 4
            px[o:o + 4] = bytes([int(acc[0] / ss / ss * 255), int(acc[1] / ss / ss * 255), int(acc[2] / ss / ss * 255), alfa])
    png(SAL / nombre, n, n, px)
    print('ok', nombre)


icono('icono-192.png', 192)
icono('icono-512.png', 512)
icono('icono-180.png', 180, redondo=False)
icono('icono-mascara-512.png', 512, escala=1.3, redondo=False)
