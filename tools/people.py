# Kenney Mini Characters -> light GLBs for Làng Ta: no texture, one colour per vertex (COLOR_0)
# plus a region per vertex (_REGION: 0 keep, 1 shirt, 2 pants, 3 shoes, 4 skin, 5 hair) so the game
# can dress each villager. Animations kept once, in anims.glb.
import sys, json, struct, numpy as np
sys.path.insert(0, '/tmp/pwtools'); from glbread import load
from PIL import Image
SRC = sys.argv[1]; OUT = sys.argv[2]
tex = np.asarray(Image.open(f'{SRC}/Textures/colormap.png').convert('RGB'))
KEEP = ['idle', 'walk', 'sprint', 'sit', 'pick-up', 'interact-right', 'emote-yes', 'holding-right', 'holding-both', 'jump', 'crouch']
MODELS = [f'character-male-{c}' for c in 'abcdefg'] + [f'character-female-{c}' for c in 'abcdef']

def swatch(uv):  # (column, row pair) of the colour atlas
    c = (uv * 8).astype(int).clip(0, 7); return c[:, 0] * 10 + c[:, 1] // 2

def build(name, anims):
    j, acc = load(f'{SRC}/{name}.glb')
    joints = [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
    data = {}
    for m in j['meshes']:
        a = m['primitives'][0]['attributes']; uv = acc(a['TEXCOORD_0']); jn = acc(a['JOINTS_0']); w = acc(a['WEIGHTS_0'])
        bone = np.array(joints)[jn[np.arange(len(jn)), w.argmax(1)]]
        data[m['name']] = dict(uv=uv, sw=swatch(uv), bone=bone)
    head, body = data['head-mesh'], data['body-mesh']
    arms = np.isin(body['bone'], ['arm-left', 'arm-right'])
    headset = set(head['sw'][(head['sw'] // 10 < 4) & (head['sw'] % 10 == 2)])
    cand = [s for s in body['sw'][arms] if s in headset]
    skin = max(set(cand), key=cand.count) if cand else 22
    for k, d in data.items():
        r = np.zeros(len(d['sw']), np.uint8); sk = d['sw'] == skin
        if k == 'head-mesh':
            r[:] = 5; r[d['sw'] == 33] = 0  # dark grey swatch: eyes and mouth
        else:
            legs = np.isin(d['bone'], ['leg-left', 'leg-right'])
            r[~legs] = 1
            if legs.any():
                vals, cnt = np.unique(d['sw'][legs & ~sk], return_counts=True)
                pants = vals[cnt.argmax()] if len(vals) else -1
                r[legs] = 3; r[legs & (d['sw'] == pants)] = 2
        r[sk] = 4; d['region'] = r
        px = (d['uv'] * 512).astype(int).clip(0, 511); d['color'] = tex[px[:, 1], px[:, 0]]
    # repack
    bufs, accs, views = [], [], []
    def add(arr, ctype, typ, target=None, normalized=False, mm=False):
        b = arr.tobytes(); off = sum(len(x) for x in bufs)
        bufs.append(b + b'\0' * ((4 - len(b) % 4) % 4))
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
        if target: v['target'] = target
        views.append(v); a = {'bufferView': len(views) - 1, 'componentType': ctype, 'count': len(arr), 'type': typ}
        if normalized: a['normalized'] = True
        if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    meshes = []
    for m in j['meshes']:
        p = m['primitives'][0]; a = p['attributes']; d = data[m['name']]
        na = {'POSITION': add(acc(a['POSITION']).astype(np.float32), 5126, 'VEC3', 34962, mm=True),
              'NORMAL': add(acc(a['NORMAL']).astype(np.float32), 5126, 'VEC3', 34962),
              'JOINTS_0': add(acc(a['JOINTS_0']).astype(np.uint8), 5121, 'VEC4', 34962),
              'WEIGHTS_0': add(acc(a['WEIGHTS_0']).astype(np.float32), 5126, 'VEC4', 34962),
              'COLOR_0': add(np.c_[d['color'], np.full(len(d['color']), 255)].astype(np.uint8), 5121, 'VEC4', 34962, normalized=True),
              '_REGION': add(d['region'].reshape(-1, 1).astype(np.uint8), 5121, 'SCALAR', 34962)}
        idx = acc(p['indices']).astype(np.uint16).ravel()
        meshes.append({'name': m['name'], 'primitives': [{'attributes': na, 'indices': add(idx, 5123, 'SCALAR', 34963), 'material': 0}]})
    skins = [{'joints': s['joints'], 'inverseBindMatrices': add(acc(s['inverseBindMatrices']).astype(np.float32), 5126, 'MAT4'), **({'skeleton': s['skeleton']} if 'skeleton' in s else {})} for s in j['skins']]
    out = {'asset': {'version': '2.0', 'generator': 'lang-ta people'}, 'scene': 0, 'scenes': j['scenes'], 'nodes': j['nodes'],
           'meshes': meshes, 'skins': skins, 'materials': [{'name': 'body', 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': 1}}]}
    if anims:
        out['animations'] = []
        for an in j['animations']:
            if an['name'] not in KEEP: continue
            samp = []
            for s in an['samplers']:
                i = acc(s['input']).astype(np.float32); o = acc(s['output']).astype(np.float32)
                ia = add(i, 5126, 'SCALAR', mm=True); oa = add(o, 5126, j['accessors'][s['output']]['type'])
                samp.append({'input': ia, 'output': oa, 'interpolation': s.get('interpolation', 'LINEAR')})
            out['animations'].append({'name': an['name'], 'samplers': samp, 'channels': an['channels']})
    binb = b''.join(bufs); out['buffers'] = [{'byteLength': len(binb)}]; out['bufferViews'] = views; out['accessors'] = accs
    js = json.dumps(out, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    glb = struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(binb)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binb), 0x004E4942) + binb
    open(f'{OUT}/{name.replace("character-", "")}.glb', 'wb').write(glb)
    regs = np.bincount(np.concatenate([d['region'] for d in data.values()]), minlength=6)
    print(name, len(glb) // 1024, 'KB skin', skin, 'regions', regs.tolist())

for n in MODELS: build(n, False)
build('character-male-a', True)
import os; os.rename(f'{OUT}/male-a.glb', f'{OUT}/anims.glb'); build('character-male-a', False)
