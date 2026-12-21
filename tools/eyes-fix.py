# The Kenney heads keep their eye whites (a bluish swatch) in the hair region, which drew a dark band
# like sunglasses once hair was recoloured. Move those front-facing bluish vertices to the skin region
# and colour, with the dark rims round the eyes in the middle of the face, in place: python3 tools/eyes-fix.py assets/models/people/*.glb
import sys, struct, numpy as np
sys.path.insert(0, 'tools'); from glbread import load
for p in sys.argv[1:]:
    raw = bytearray(open(p, 'rb').read()); l = struct.unpack('<I', raw[12:16])[0]; j, acc = load(p); base = 20 + l + 8
    def write(i, arr):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; off = base + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        assert not bv.get('byteStride'); raw[off:off + arr.nbytes] = arr.tobytes()
    for m in j['meshes']:
        if m['name'] != 'head-mesh': continue
        at = m['primitives'][0]['attributes']; R = acc(at['_REGION']).copy(); C = acc(at['COLOR_0']).copy(); N = acc(at['NORMAL'])
        c = C[:, :3].astype(int); r = R.ravel()
        P = acc(at['POSITION'])
        bluish = (c[:, 2] > c[:, 0] + 25) & (c[:, 2] > c[:, 1] + 20)
        mid = (np.abs(P[:, 0]) < 0.16) & (P[:, 1] < 0.58)  # the middle of the face, below the fringe: eyes, rims, brows
        if 'male-b' in p or 'male-g' in p: mid = mid & (P[:, 1] > 0.46); bluish = mid  # bearded heads: keep the beard
        eye = (r == 5) & (N[:, 2] > 0.5) & (bluish | mid)
        skin = C[r == 4].mean(0).astype(C.dtype)
        R.ravel()[eye] = 4; C[eye] = skin
        write(at['_REGION'], R); write(at['COLOR_0'], C); print(p, 'eye whites moved to skin:', int(eye.sum()))
    open(p, 'wb').write(raw)
