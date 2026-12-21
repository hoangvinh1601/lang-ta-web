import pickle, numpy as np
from PIL import Image, ImageDraw
d=pickle.load(open('/tmp/pw/mesh.pkl','rb'))
V,F,col,comp=d['V'],d['F'],d['col'],d['comp']
S=1000; img=Image.new('RGB',(S,S),(255,255,255)); dr=ImageDraw.Draw(img)
tri=V[F[:,:,0]-1]; order=np.argsort(tri[:,:,1].mean(1))
f=lambda p:(S/2+p[0]*9.5, S/2+p[2]*9.5)
for i in order:
    if comp[i]==49: continue
    dr.polygon([f(p) for p in tri[i]],fill=tuple(col[i]))
for c in range(comp.max()+1):
    if c==49: continue
    vs=tri[comp==c].reshape(-1,3); ctr=(vs.min(0)+vs.max(0))/2
    if (vs.max(0)-vs.min(0)).max()<3: continue
    dr.text(f(ctr),str(c),fill=(255,0,0))
img.save('/tmp/pw/idmap.png')
