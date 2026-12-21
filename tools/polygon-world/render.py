import pickle, numpy as np, sys
from PIL import Image, ImageDraw
d=pickle.load(open('/tmp/pw/mesh.pkl','rb'))
V,F,col,comp=d['V'],d['F'],d['col'],d['comp']
sel=None
if len(sys.argv)>2: sel=set(int(x) for x in sys.argv[2].split(','))
yaw=float(sys.argv[3]) if len(sys.argv)>3 else 45; pitch=float(sys.argv[4]) if len(sys.argv)>4 else 35
a=np.radians(yaw); b=np.radians(pitch)
R1=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
R2=np.array([[1,0,0],[0,np.cos(b),np.sin(b)],[0,-np.sin(b),np.cos(b)]])
R=R2@R1
tri=V[F[:,:,0]-1]
m=np.ones(len(F),bool) if sel is None else np.isin(comp,list(sel))
tri=tri[m]; c=col[m]
n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
L=np.array([0.4,0.8,0.3]);L/=np.linalg.norm(L)
sh=0.55+0.45*np.clip(n@L,0,1)
P=tri@R.T
S=900; lo=P[:,:,:2].reshape(-1,2).min(0); hi=P[:,:,:2].reshape(-1,2).max(0); sc=(S-40)/max(hi-lo)
img=Image.new('RGB',(S,S),(235,240,245)); dr=ImageDraw.Draw(img)
order=np.argsort(P[:,:,2].mean(1))  # far first (z larger = nearer?)
for i in order[::-1]:
    pts=[(20+(p[0]-lo[0])*sc, S-20-(p[1]-lo[1])*sc) for p in P[i]]
    dr.polygon(pts,fill=tuple((c[i]*sh[i]).astype(int)))
img.save(sys.argv[1])
