# Quaternius Stylized Nature MegaKit (CC0): pack the chosen .gltf+.bin into .glb files that point at
# one shared folder of small textures (normal maps dropped: our toon shading does not use them).
import json, struct, sys, os
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
PICK = ['CommonTree_1', 'CommonTree_5', 'TwistedTree_1', 'TwistedTree_3', 'Pine_1', 'Bush_Common', 'Bush_Common_Flowers', 'Fern_1',
        'Plant_1', 'Plant_1_Big', 'Plant_7', 'Plant_7_Big', 'Flower_3_Group', 'Flower_4_Group', 'Clover_1', 'Clover_2',
        'Grass_Common_Short', 'Grass_Common_Tall', 'Grass_Wispy_Short', 'Grass_Wispy_Tall', 'Mushroom_Common',
        'Pebble_Round_1', 'Pebble_Round_2', 'Pebble_Round_3', 'Pebble_Round_4', 'Rock_Medium_1',
        'RockPath_Round_Small_1', 'RockPath_Round_Small_2', 'RockPath_Round_Small_3', 'RockPath_Round_Wide']
os.makedirs(f'{OUT}/tex', exist_ok=True)
SIZE = {'Bark': 256, 'Rocks': 256, 'PathRocks': 256, 'Mushrooms': 256, 'Grass': 256}
done = {}
def tex(name):
    if name in done: return done[name]
    im = Image.open(f'{SRC}/{name}'); k = next((v for p, v in SIZE.items() if name.startswith(p)), 512)
    im = im.resize((min(k, im.width), min(k, im.height)), Image.LANCZOS)
    if im.mode == 'RGBA' and im.getextrema()[3][0] < 250: out = name; im.quantize(colors=128, method=Image.FASTOCTREE).save(f'{OUT}/tex/{out}', optimize=True)
    else: out = name[:-4] + '.jpg'; im.convert('RGB').save(f'{OUT}/tex/{out}', quality=82)
    done[name] = out; return out
for n in PICK:
    j = json.load(open(f'{SRC}/{n}.gltf')); b = open(f'{SRC}/{j["buffers"][0]["uri"]}', 'rb').read()
    for m in j.get('materials', []): m.pop('normalTexture', None)
    j['images'] = [{'uri': 'tex/' + tex(im['uri'])} for im in j['images']]
    j['buffers'] = [{'byteLength': len(b)}]
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4); b += b'\0' * ((4 - len(b) % 4) % 4)
    open(f'{OUT}/{n}.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + b)
print(done)
