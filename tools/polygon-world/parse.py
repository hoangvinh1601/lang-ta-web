import sys, numpy as np, pickle
V=[];T=[];N=[];F=[]
for line in open(sys.argv[1]):
    if line.startswith('v '): V.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('vt '): T.append([float(x) for x in line.split()[1:3]])
    elif line.startswith('vn '): N.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('f '):
        idx=[tuple(int(p) if p else 0 for p in (c.split('/')+['',''])[:3]) for c in line.split()[1:]]
        for i in range(1,len(idx)-1): F.append((idx[0],idx[i],idx[i+1]))
V=np.array(V);T=np.array(T);N=np.array(N)
F=np.array(F)  # (nf,3,3) 1-based
print('verts',len(V),'uv',len(T),'n',len(N),'tris',len(F))
print('bbox',V.min(0),V.max(0))
# union-find on vertex index
p=np.arange(len(V))
def find(a):
    while p[a]!=a:
        p[a]=p[p[a]];a=p[a]
    return a
for f in F[:,:,0]-1:
    r=[find(x) for x in f]
    for x in r[1:]: p[x]=r[0]
roots=np.array([find(i) for i in range(len(V))])
fr=roots[F[:,0,0]-1]
u,inv=np.unique(fr,return_inverse=True)
print('components',len(u))
pickle.dump(dict(V=V,T=T,N=N,F=F,comp=inv),open('/tmp/pw/mesh.pkl','wb'))
