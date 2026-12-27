"""Sample the existing authorized green-coachwork GLB surface along +/-Z.
Produce code-native fixed tessellations, no new binary asset or runtime scan.
Uses numpy only for offline generation. Output is r46-coach-fit.js."""
import json,struct,math
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1]
data=(root/'assets/gion/green-coachwork.glb').read_bytes()
n=struct.unpack('<I',data[12:16])[0];d=json.loads(data[20:20+n]);b=data[28+n:]
def read(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']]
 dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]
 k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];stride=v.get('byteStride',np.dtype(dt).itemsize*k)
 return np.ndarray((a['count'],k),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(stride,np.dtype(dt).itemsize)).copy()
t=np.concatenate([read(p['attributes']['POSITION'])[read(p['indices']).reshape(-1,3)] for p in d['meshes'][0]['primitives']])
A=t[:,0,:2];B=t[:,1,:2]-A;C=t[:,2,:2]-A;den=B[:,0]*C[:,1]-B[:,1]*C[:,0];good=np.abs(den)>1e-10
def surface(x,y,side,offset):
 R=np.array([x,y])-A
 u=np.divide(R[:,0]*C[:,1]-R[:,1]*C[:,0],den,out=np.ones_like(den)*100,where=good)
 v=np.divide(B[:,0]*R[:,1]-B[:,1]*R[:,0],den,out=np.ones_like(den)*100,where=good)
 m=(u>=-1e-4)&(v>=-1e-4)&(u+v<=1.0001)
 zz=t[:,0,2]+u*(t[:,1,2]-t[:,0,2])+v*(t[:,2,2]-t[:,0,2])
 if not m.any():raise ValueError((x,y))
 z=(max(zz[m]) if side>0 else min(zz[m]))+side*offset
 return [round(float(x),5),round(float(y),5),round(float(z),5)]
M={}
def patch(name,fn,side,offset,cols=24,rows=4):
 p=[];ix=[]
 for j in range(rows+1):
  for i in range(cols+1):
   x,y=fn(i/cols,j/rows);p.extend(surface(x,y,side,offset))
   k=j*(cols+1)+i
   if i and j:ix.extend([k-cols-2,k-cols-1,k,k-cols-2,k,k-1])
 merge(name,p,ix)
def merge(name,p,ix):
 out=M.setdefault(name,{'p':[],'i':[]});n=len(out['p'])//3;out['p']+=p;out['i'] += [i+n for i in ix]
def disk(name,x,y,rx,ry,side,off):
 p=surface(x,y,side,off);ix=[];N=24
 for i in range(N):a=i*math.tau/N;p.extend(surface(x+rx*math.cos(a),y+ry*math.sin(a),side,off));ix.extend([0,1+i,1+(i+1)%N])
 merge(name,p,ix)
def rear_y(t):return .947-.020*t+.010*math.sin(math.pi*t)
def front_y(t):return .735-.018*t+.024*math.sin(math.pi*t)
for s in [-1,1]:
 patch('rearHousing',lambda u,v:(s*(.44+.36*u),rear_y(u)+(.105-.025*u)*(v-.5)),1,.010)
 for sign in [-1,1]:
  patch('rearLED',lambda u,v:(s*(.46+.320*u),rear_y((.02+.320*u)/.36)+sign*.020+(v-.5)*.015),1,.021,22,2)
 patch('amberL' if s<0 else 'amberR',lambda u,v:(s*(.696+.078*u),rear_y((.256+.078*u)/.36)-.037+(v-.5)*.015),1,.024,10,2)
 patch('frontHousing',lambda u,v:(s*(.43+.39*u),front_y(u)+(.116-.040*u)*(v-.5)),-1,.011)
 patch('frontDRL',lambda u,v:(s*(.447+.35*u),front_y((.017+.35*u)/.39)+.035+(v-.5)*.014),-1,.022,20,2)
 for cx in [.555,.675]:
  disk('frontRing',s*cx,.713,.039,.028,-1,.022)
  disk('frontProjector',s*cx,.713,.028,.019,-1,.027)
patch('centreBrake',lambda u,v:(-.155+.31*u,1.034+(v-.5)*.017),1,.02,14,2)
patch('diffuser',lambda u,v:(-.665+1.33*u,(.350+.024*abs(u*2-1)**1.7)*(1-v)+(.430-.017*abs(u*2-1)**2)*v),1,.011,30,4)
patch('diffuserLip',lambda u,v:(-.535+1.07*u,.422-.013*(u*2-1)**2+(v-.5)*.010),1,.020,24,2)
for s in [-1,1]:
 disk('exhaustMetal',s*.548,.390,.097,.026,1,.030)
 disk('exhaustDark',s*.548,.390,.079,.017,1,.034)
(root/'r46-coach-fit.js').write_text("'use strict';\n// R46 surface-mounted trim sampled offline from existing authorized GLB.\nconst r46CoachFit="+json.dumps(M,separators=(',',':'))+";\n")
print({k:(len(v['p'])//3,len(v['i'])//3) for k,v in M.items()})
