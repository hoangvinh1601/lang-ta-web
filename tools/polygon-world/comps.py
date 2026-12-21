import pickle, numpy as np
from PIL import Image
d=pickle.load(open('/tmp/pw/mesh.pkl','rb'))
V,T,F,comp=d['V'],d['T'],d['F'],d['comp']
im=np.asarray(Image.open('/tmp/pw/tex/Texture_BaseColor_v02.png').convert('RGB'))
H,W=im.shape[:2]
uv=T[F[:,:,1]-1].mean(1)
px=np.clip((uv[:,0]%1)*W,0,W-1).astype(int); py=np.clip((1-uv[:,1]%1)*H,0,H-1).astype(int)
col=im[py,px]
d['col']=col; pickle.dump(d,open('/tmp/pw/mesh.pkl','wb'))
rows=[]
for c in range(comp.max()+1):
    m=comp==c; vs=V[F[m][:,:,0]-1].reshape(-1,3)
    lo,hi=vs.min(0),vs.max(0); cc=col[m].mean(0).astype(int)
    rows.append((c,m.sum(),*np.round((lo+hi)/2,1),*np.round(hi-lo,1),tuple(cc)))
rows.sort(key=lambda r:-r[1])
for r in rows: print(r)
