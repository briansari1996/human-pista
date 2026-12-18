"""Arma el niño nuevo: cuerpo Quaternius Universal Base Characters (Superhero_Male, CC0) + peinado (mismo esqueleto)
en un solo .glb liviano para el celular: sin texturas normal/rugosidad, color achicado a JPEG, sin atributos que el juego no usa.
Uso: python -I herramientas/hacer_nino.py <carpeta del zip descomprimido> <salida.glb> [peinado]
Imprime la altura de los huesos en reposo (para pintar la ropa por zonas en el juego)."""
import json, struct, sys, io, os, math
from PIL import Image

base, out = sys.argv[1], sys.argv[2]
peinado = sys.argv[3] if len(sys.argv) > 3 else 'Hair_SimpleParted'
BODY = os.path.join(base, 'Base Characters', 'Godot - UE', 'Superhero_Male_FullBody.gltf')
HAIR = os.path.join(base, 'Hairstyles', 'Rigged to Head Bone', 'glTF (Godot -Unreal)', peinado + '.gltf')
KEEP = ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')
CSIZE = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def load(p):
    g = json.load(open(p, encoding='utf-8'))
    d = os.path.dirname(p)
    bins = [open(os.path.join(d, b['uri']), 'rb').read() for b in g['buffers']]
    return g, d, bins

body, bdir, bbins = load(BODY)
hair, hdir, hbins = load(HAIR)

new = {'asset': {'version': '2.0', 'generator': 'hacer_nino.py (Human Pista)'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [],
       'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
       'accessors': [], 'bufferViews': [], 'skins': [], 'buffers': []}
blob = bytearray()

def put(data, target=None):
    while len(blob) % 4: blob.append(0)
    bv = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}
    if target: bv['target'] = target
    blob.extend(data); new['bufferViews'].append(bv); return len(new['bufferViews']) - 1

def copy_acc(g, bins, i, target=None):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
    n = a['count'] * NCOMP[a['type']] * CSIZE[a['componentType']]
    st = bv.get('byteStride'); off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); src = bins[bv['buffer']]
    if st and st != NCOMP[a['type']] * CSIZE[a['componentType']]:
        el = NCOMP[a['type']] * CSIZE[a['componentType']]
        data = b''.join(src[off + k * st: off + k * st + el] for k in range(a['count']))
    else:
        data = src[off: off + n]
    na = {k: v for k, v in a.items() if k not in ('bufferView', 'byteOffset')}
    na['bufferView'] = put(data, target); new['accessors'].append(na); return len(new['accessors']) - 1

img_cache = {}
PAINT = {}   # uri → función que pinta la imagen (la ropa del cuerpo)
def image(d, uri, size, alpha):
    key = (d, uri)
    if key in img_cache: return img_cache[key]
    im = Image.open(os.path.join(d, uri)); im.load()
    if uri in PAINT: im = PAINT[uri](im.convert('RGB'))
    has_a = alpha and im.mode in ('RGBA', 'LA', 'P') and im.convert('RGBA').getextrema()[3][0] < 250
    im = im.convert('RGBA' if has_a else 'RGB')
    if max(im.size) > size: im = im.resize((size, size * im.size[1] // im.size[0]), Image.LANCZOS)
    b = io.BytesIO()
    if has_a: im.save(b, 'PNG', optimize=True); mime = 'image/png'
    else: im.save(b, 'JPEG', quality=86); mime = 'image/jpeg'
    new['images'].append({'bufferView': put(b.getvalue()), 'mimeType': mime})
    new['textures'].append({'source': len(new['images']) - 1, 'sampler': 0})
    img_cache[key] = len(new['textures']) - 1
    print('  textura', uri, im.size, mime, len(b.getvalue()) // 1024, 'KB')
    return img_cache[key]

SIZES = {'MI_Superhero_Male': 1024, 'MI_Hair_1': 512, 'MI_Eyes': 256}
def material(g, d, i):
    m = g['materials'][i]; pbr = m.get('pbrMetallicRoughness', {})
    nm = {'name': m.get('name', 'mat'), 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.85}}
    if 'baseColorTexture' in pbr:
        uri = g['images'][g['textures'][pbr['baseColorTexture']['index']]['source']]['uri']
        if uri.endswith('_png.png') and os.path.exists(os.path.join(d, uri.replace('_png.png', '.png'))): uri = uri.replace('_png.png', '.png')
        alpha = m.get('alphaMode') in ('MASK', 'BLEND') or 'Hair' in nm['name']
        nm['pbrMetallicRoughness']['baseColorTexture'] = {'index': image(d, uri, SIZES.get(nm['name'], 512), alpha)}
    if 'baseColorFactor' in pbr: nm['pbrMetallicRoughness']['baseColorFactor'] = pbr['baseColorFactor']
    for k in ('alphaMode', 'alphaCutoff', 'doubleSided'):
        if k in m: nm[k] = m[k]
    new['materials'].append(nm); return len(new['materials']) - 1

# --- ropa pintada en la textura del cuerpo: cada triángulo se pinta según dónde queda en la T-pose (metros) ---
ROPA = {'zapatos': (43, 36, 32), 'pantalon': (52, 57, 77), 'cinturon': (42, 35, 32), 'polera': (122, 46, 58)}
def zona(x, y):
    ax = abs(x)
    if y < 0.17: return 'zapatos'
    if y < 0.995 and ax < 0.32: return 'cinturon' if y > 0.95 else 'pantalon'
    if y < 1.49 and ax < 0.355: return 'polera'
    return None
def acc_floats(g, bins, i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]; nc = NCOMP[a['type']]; off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    fmt = {5126: 'f', 5123: 'H', 5125: 'I', 5121: 'B'}[a['componentType']]; sz = CSIZE[a['componentType']]; st = bv.get('byteStride') or nc * sz; src = bins[bv['buffer']]
    return [struct.unpack_from('<' + fmt * nc, src, off + k * st) for k in range(a['count'])]
def pintar_ropa(im):
    from PIL import ImageDraw
    W, H = im.size; dr = ImageDraw.Draw(im)
    bi = [n.get('name') for n in body['nodes']].index('SuperHero_Male'); pr = body['meshes'][body['nodes'][bi]['mesh']]['primitives'][0]
    P = acc_floats(body, bbins, pr['attributes']['POSITION']); UV = acc_floats(body, bbins, pr['attributes']['TEXCOORD_0']); I = [t[0] for t in acc_floats(body, bbins, pr['indices'])]
    n = 0
    for t in range(0, len(I), 3):
        a, b, c = I[t], I[t + 1], I[t + 2]
        z = zona((P[a][0] + P[b][0] + P[c][0]) / 3, (P[a][1] + P[b][1] + P[c][1]) / 3)
        if not z and min(P[a][1], P[b][1], P[c][1]) < 0.12: z = 'zapatos'   # la planta y los dedos
        if not z: continue
        pts = [(UV[k][0] * W, UV[k][1] * H) for k in (a, b, c)]
        dr.polygon(pts, fill=ROPA[z], outline=ROPA[z]); n += 1
    print('  ropa: triángulos pintados', n, 'de', len(I) // 3)
    return im
PAINT['T_Superhero_Male_Dark.png'] = pintar_ropa

# --- nodos del cuerpo (esqueleto incluido), tal cual ---
mat_map = {}
for i, n in enumerate(body['nodes']):
    nn = {k: v for k, v in n.items() if k not in ('mesh', 'skin')}
    new['nodes'].append(nn)
new['scenes'][0]['nodes'] = list(body['scenes'][body.get('scene', 0)]['nodes'])

def add_mesh(g, d, bins, mi, mmap):
    m = g['meshes'][mi]; prims = []
    for p in m['primitives']:
        np_ = {'attributes': {k: copy_acc(g, bins, v, 34962) for k, v in p['attributes'].items() if k in KEEP}}
        if 'indices' in p: np_['indices'] = copy_acc(g, bins, p['indices'], 34963)
        if 'material' in p:
            key = p['material']
            if key not in mmap: mmap[key] = material(g, d, key)
            np_['material'] = mmap[key]
        prims.append(np_)
    new['meshes'].append({'name': m.get('name'), 'primitives': prims}); return len(new['meshes']) - 1

sk = body['skins'][0]
new['skins'].append({'name': 'Armature', 'joints': sk['joints'], 'inverseBindMatrices': copy_acc(body, bbins, sk['inverseBindMatrices']), **({'skeleton': sk['skeleton']} if 'skeleton' in sk else {})})
for i, n in enumerate(body['nodes']):
    if 'mesh' in n:
        new['nodes'][i]['mesh'] = add_mesh(body, bdir, bbins, n['mesh'], mat_map); new['nodes'][i]['skin'] = 0

# --- peinado: mismo esqueleto (mismos 65 huesos en el mismo orden) → se cuelga del skin del cuerpo ---
hj = [hair['nodes'][j]['name'] for j in hair['skins'][0]['joints']]; bj = [body['nodes'][j]['name'] for j in sk['joints']]
assert hj == bj, 'el peinado no tiene el mismo esqueleto'
hmap = {}
for n in hair['nodes']:
    if 'mesh' in n:
        new['nodes'].append({'name': n.get('name', 'Hair'), 'mesh': add_mesh(hair, hdir, hbins, n['mesh'], hmap), 'skin': 0})
        new['scenes'][0]['nodes'].append(len(new['nodes']) - 1)

# --- alturas de huesos en reposo (mundo), para la ropa ---
def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return (aw*bx + ax*bw + ay*bz - az*by, aw*by - ax*bz + ay*bw + az*bx, aw*bz + ax*by - ay*bx + az*bw, aw*bw - ax*bx - ay*by - az*bz)
def qrot(q, v):
    x, y, z, w = q; vx, vy, vz = v
    ix = w*vx + y*vz - z*vy; iy = w*vy + z*vx - x*vz; iz = w*vz + x*vy - y*vx; iw = -x*vx - y*vy - z*vz
    return (ix*w + iw*-x + iy*-z - iz*-y, iy*w + iw*-y + iz*-x - ix*-z, iz*w + iw*-z + ix*-y - iy*-x)
par = {}
for i, n in enumerate(body['nodes']):
    for c in n.get('children', []): par[c] = i
W = {}
def world(i):
    if i in W: return W[i]
    n = body['nodes'][i]; t = n.get('translation', [0, 0, 0]); r = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1])
    if i in par:
        pt, pr, ps = world(par[i]); st = (t[0]*ps[0], t[1]*ps[1], t[2]*ps[2]); rt = qrot(pr, st)
        W[i] = ((pt[0]+rt[0], pt[1]+rt[1], pt[2]+rt[2]), qmul(pr, r), (ps[0]*s[0], ps[1]*s[1], ps[2]*s[2]))
    else: W[i] = (tuple(t), tuple(r), tuple(s))
    return W[i]
names = {n.get('name'): i for i, n in enumerate(body['nodes'])}
for b in ('root', 'pelvis', 'spine_03', 'neck_01', 'Head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'thigh_l', 'calf_l', 'foot_l', 'ball_l'):
    if b in names: print('  hueso', b, [round(v, 3) for v in world(names[b])[0]])
pa = body['accessors'][body['meshes'][body['nodes'][names['SuperHero_Male']]['mesh']]['primitives'][0]['attributes']['POSITION']]
print('  cuerpo min', [round(v, 3) for v in pa['min']], 'max', [round(v, 3) for v in pa['max']])

# --- escribir .glb ---
while len(blob) % 4: blob.append(0)
new['buffers'] = [{'byteLength': len(blob)}]
for k in [k for k, v in new.items() if v == []]: del new[k]
js = json.dumps(new, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob)
open(out, 'wb').write(glb)
print('listo', out, len(glb) // 1024, 'KB')
