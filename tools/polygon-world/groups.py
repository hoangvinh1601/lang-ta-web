import pickle, numpy as np, json
d=pickle.load(open('/tmp/pw/mesh.pkl','rb'))
V,F,comp=d['V'],d['F'],d['comp']
tri=V[F[:,:,0]-1]
info={}
for c in range(comp.max()+1):
    vs=tri[comp==c].reshape(-1,3); info[c]=dict(lo=vs.min(0),hi=vs.max(0),ctr=(vs.min(0)+vs.max(0))/2,n=int((comp==c).sum()))
G={'pagoda':[], 'terrace':[59,114], 'palmA':[], 'palmB':[], 'treeL':[], 'treeL2':[]}
for c,i in info.items():
    x,y,z=i['ctr']
    if c==49: continue
    if -24<x<26 and -5<z<44 and not (x<-23): G['pagoda'].append(c)
for c,i in info.items():
    x,y,z=i['ctr']; s=i['hi']-i['lo']
    if c in G['pagoda'] or c in (49,59,114): continue
    if np.hypot(x-2,z+22)<9 and i['hi'][1]>20: G['palmA'].append(c)
    if np.hypot(x-28,z+21)<10 and i['hi'][1]>20: G['palmB'].append(c)
    if np.hypot(x+37,z-31)<11: G['treeL'].append(c)
    if np.hypot(x+39,z-13)<8: G['treeL2'].append(c)
for k,v in G.items(): print(k,sorted(v),sum(info[c]['n'] for c in v))
json.dump({k:[int(c) for c in v] for k,v in G.items()},open('/tmp/pw/groups.json','w'))
used=set(sum(G.values(),[]))|{49}
print('left',sorted((c,info[c]['n'],tuple(np.round(info[c]['ctr'],0))) for c in info if c not in used))
