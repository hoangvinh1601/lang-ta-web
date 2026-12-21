import json, pickle, struct, numpy as np, sys, os
d=pickle.load(open('/tmp/pw/mesh.pkl','rb')); V,F,col,comp=d['V'],d['F'],d['col'],d['comp']
groups=json.load(open('/tmp/pw/groups.json'))
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
names={'pagoda':'chua-mot-cot','terrace':'ruong-bac-thang','palmA':'palm','treeL':'tree-round','treeL2':'tree-tall','bush':'bush'}
for g,name in (names.items() if len(sys.argv)<3 else [(sys.argv[2],names[sys.argv[2]])]):
    m=np.isin(comp,groups[g]); f=F[m][:,:,0]-1; c=col[m]
    key={}; pos=[]; cols=[]; idx=[]
    for t in range(len(f)):
        cc=tuple(int(x) for x in c[t])
        for vi in f[t]:
            k=(int(vi),cc)
            if k not in key: key[k]=len(pos); pos.append(V[vi]); cols.append(cc+(255,))
            idx.append(key[k])
    pos=np.array(pos,np.float32); lo,hi=pos.min(0),pos.max(0)
    ORIGIN={'pagoda':(-1.05,9.5,19.15)}  # the pagoda stands on its pillar at water level (the base goes under the pond)
    if g in ORIGIN: ox,oy,oz=ORIGIN[g]; pos-=np.array([ox,oy,oz],np.float32)
    else: pos[:,0]-=(lo[0]+hi[0])/2; pos[:,2]-=(lo[2]+hi[2])/2; pos[:,1]-=lo[1]
    cols=np.array(cols,np.uint8); idx=np.array(idx,np.uint16 if len(pos)<65535 else np.uint32)
    b_pos=pos.tobytes(); b_col=cols.tobytes(); b_idx=idx.tobytes()
    pad=lambda b:b+b'\0'*((4-len(b)%4)%4)
    bin_=pad(b_pos)+pad(b_col)+pad(b_idx)
    o1=len(pad(b_pos)); o2=o1+len(pad(b_col))
    gl={"asset":{"version":"2.0","generator":"lang-ta pw split"},"scene":0,"scenes":[{"nodes":[0]}],
     "nodes":[{"mesh":0,"name":name}],"meshes":[{"primitives":[{"attributes":{"POSITION":0,"COLOR_0":1},"indices":2,"material":0}]}],
     "materials":[{"pbrMetallicRoughness":{"baseColorFactor":[1,1,1,1],"metallicFactor":0,"roughnessFactor":1}}],
     "buffers":[{"byteLength":len(bin_)}],
     "bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":len(b_pos),"target":34962},{"buffer":0,"byteOffset":o1,"byteLength":len(b_col),"target":34962},{"buffer":0,"byteOffset":o2,"byteLength":len(b_idx),"target":34963}],
     "accessors":[{"bufferView":0,"componentType":5126,"count":len(pos),"type":"VEC3","min":pos.min(0).tolist(),"max":pos.max(0).tolist()},
       {"bufferView":1,"componentType":5121,"normalized":True,"count":len(cols),"type":"VEC4"},
       {"bufferView":2,"componentType":5123 if idx.dtype==np.uint16 else 5125,"count":len(idx),"type":"SCALAR"}]}
    js=json.dumps(gl,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
    data=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bin_))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bin_),0x004E4942)+bin_
    open(f'{out}/{name}.glb','wb').write(data)
    print(name,len(f),'tris',len(pos),'verts',len(data)//1024,'KB','size',np.round(hi-lo,1))
