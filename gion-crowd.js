'use strict';
// R10 shared standard/high life simulation for the 63m Gion sample. The original
// traffic and collision actors remain authoritative. Added visitors stay
// behind the curb, on independent paths with real skeletal gait cycles.
const gionCrowd=(()=>{
  const root='./assets/gion/', kinds=['man-rig','woman-rig','business-rig'];
  const models=new Map(), liteModels=new Map(), people=[];
  const faceModels=new Map(), nearSettled=new Set();
  const faceNames=['east-asian-man','southeast-asian-man','east-asian-woman','southeast-asian-woman'];
  let peopleAtlas=null,atlasJob=null,atlasAttempts=0,atlasRetryAfter=0;
  function loadFaces(){
    if(peopleAtlas||atlasJob||atlasAttempts>=3||performance.now()<atlasRetryAfter)return atlasJob;
    atlasAttempts++;atlasJob=Promise.all([
      new T.GLTFLoader().loadAsync('./assets/people/heads-r98.glb'),
      new T.TextureLoader().loadAsync('./assets/people/people-r98-atlas.webp')
    ]).then(([a,map])=>{
      faceModels.clear();a.scene.traverse(o=>{if(o.isMesh)faceModels.set(o.name,o.geometry);});
      if(faceModels.size!==8)throw new Error('incomplete face geometry');
      map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());map.needsUpdate=true;peopleAtlas=map;
    }).catch(e=>{stats.errors++;atlasJob=null;atlasRetryAfter=performance.now()+5000;console.warn('R98 common face atlas fallback',e);});
    return atlasJob;
  }
  // R98: whole person (body and photographic face) is ONE draw, ONE
  // texture and ONE existing skeleton. All near/far identities get a
  // face; far uses ~520 triangles vs near ~1750. Continuous re-baked UVs
  // eliminate photo-fragment cracks and gutters prevent
  // bleeding as the same texture is mipmapped along the driving view.
  const faceMeshes=new WeakMap(),commonHeadBuffers=new WeakMap();
  function localFace(body,rec,lite){
    const ap=rec.appearance;if(!ap||!body.isSkinnedMesh||!peopleAtlas)return null;
    const female=ap.kind==='woman-rig',idx=ap.age==='child'?0:(Math.imul(ap.lookID+13,1597334677)>>>30)%2,key=faceNames[(female?2:0)+idx],src=faceModels.get(key+'-'+(lite?'lite':'near'));
    if(!src||!body.skeleton)return null;
    const head=body.skeleton.bones.findIndex(b=>b.name==='Head'),neck=body.skeleton.bones.findIndex(b=>b.name==='neck');if(head<0||neck<0)return null;
    const original=body.geometry;let variants=faceMeshes.get(original);if(!variants){variants=new Map();faceMeshes.set(original,variants);}
    // Only 2 silhouette variants per age/asset. Do not duplicate large
    // full-body buffers per individual; wardrobe and complexion are uniforms.
    const age=ap.age==='child'?'child':ap.age==='elder'?'elder':'adult',shape=(ap.id+Math.floor(ap.lookID/3))%2,tag=key+':'+age+':'+shape;let cached=variants.get(tag);
    if(!cached){
      original.computeBoundingBox();const bb=original.boundingBox,H=bb.max.y-bb.min.y,cut=bb.min.y+H*(female?.815:ap.kind==='business-rig'?.843:.848);
      const pos=original.attributes.position,headBounds=new T.Box3();
      for(let i=0;i<pos.count;i++){if(pos.getY(i)>cut+.025*H)headBounds.expandByPoint(new T.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)));}
      if(headBounds.isEmpty())return null;
      const g=src.clone();g.computeBoundingBox();const fb=g.boundingBox,fs=fb.getSize(new T.Vector3()),fc=fb.getCenter(new T.Vector3()),hc=headBounds.getCenter(new T.Vector3());
      const sourcePos=g.attributes.position,heights=[],child=age==='child';
      for(let i=0;i<sourcePos.count;i++){const t=(sourcePos.getY(i)-fb.min.y)/fs.y;heights.push(1+t);
        const cheek=Math.exp(-Math.pow((t-.53)/.19,2)),chin=Math.exp(-Math.pow((t-.31)/.13,2));
        sourcePos.setX(i,fc.x+(sourcePos.getX(i)-fc.x)*(1+(child?.17:0)*cheek+(shape?.055:-.04)*chin));
        if(child)sourcePos.setZ(i,fc.z+(sourcePos.getZ(i)-fc.z)*(.96-.045*chin));
      }
      sourcePos.needsUpdate=true;
      const sy=(bb.max.y-cut+.019*H)/fs.y,sx=sy*(child?1.10:age==='elder'?.97:1.0)*(shape?1.024:.976),sz=sy*(shape?.985:1.015);
      // R94's tested bind-space collar offset. The head still uses the
      // existing neck/head weights; no separate scene graph or detached head.
      const fitOffset=H*(female?.065:ap.kind==='business-rig'?.065:.035);
      g.scale(sx,sy,sz);g.translate(hc.x-fc.x*sx,cut-.019*H-fb.min.y*sy+fitOffset,hc.z-fc.z*sz);
      const gp=g.attributes.position,gn=g.attributes.normal,gu=g.attributes.uv;
      const arr=original.index?.array||Uint32Array.from({length:pos.count},(_,i)=>i),keep=[],mapping=new Int32Array(pos.count).fill(-1),used=[];
      for(let i=0;i<arr.length;i+=3){
        const j0=arr[i],j1=arr[i+1],j2=arr[i+2];
        if(Math.max(pos.getY(j0),pos.getY(j1),pos.getY(j2))>=cut)continue;
        // Remove the old scan's narrow, torn skin collar just under the
        // new continuous neck. Preserve the broad shoulder and garment.
        if((pos.getY(j0)+pos.getY(j1)+pos.getY(j2))/3>cut-.035*H&&Math.max(Math.abs(pos.getX(j0)),Math.abs(pos.getX(j1)),Math.abs(pos.getX(j2)))<.080*H)continue;
        for(let j=0;j<3;j++){const v=arr[i+j];if(mapping[v]===-1){mapping[v]=used.length;used.push(v);}keep.push(mapping[v]);}
      }
      const n=used.length,N=n+gp.count,p=new Float32Array(N*3),normal=new Float32Array(N*3),uv=new Float32Array(N*2),si=new Uint16Array(N*4),sw=new Float32Array(N*4),height=new Float32Array(N);
      const bi=kinds.indexOf(ap.kind),fi=faceNames.indexOf(key),ox=(bi%2)*1024+8,oy=Math.floor(bi/2)*1024+8,fx=1024+(fi%2)*512+8,fy=1024+Math.floor(fi/2)*512+8;
      const norm=original.attributes.normal,ouv=original.attributes.uv,os=original.attributes.skinIndex,ow=original.attributes.skinWeight;
      const c01=q=>Math.min(1,Math.max(0,q));
      for(let i=0;i<n;i++){const v=used[i];p.set([pos.getX(v),pos.getY(v),pos.getZ(v)],3*i);normal.set([norm.getX(v),norm.getY(v),norm.getZ(v)],3*i);
        uv.set([(ox+c01(ouv.getX(v))*1008)/2048,(oy+c01(ouv.getY(v))*1008)/2048],2*i);
        si.set([os.getX(v),os.getY(v),os.getZ(v),os.getW(v)],4*i);sw.set([ow.getX(v),ow.getY(v),ow.getZ(v),ow.getW(v)],4*i);
      }
      const ia=g.index?.array||Uint32Array.from({length:gp.count},(_,i)=>i);for(const v of ia)keep.push(v+n);
      for(let i=0;i<gp.count;i++){const j=n+i,w=Math.min(1,Math.max(0,(gp.getY(i)-cut-fitOffset+.013*H)/(.048*H)));height[j]=heights[i];
        p.set([gp.getX(i),gp.getY(i),gp.getZ(i)],j*3);normal.set([gn.getX(i),gn.getY(i),gn.getZ(i)],j*3);uv.set([(fx+c01(gu.getX(i))*496)/2048,(fy+c01(gu.getY(i))*496)/2048],j*2);
        si.set([head,neck,0,0],j*4);sw.set([w,1-w,0,0],j*4);
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));
      // All ages/shapes based on one source head share topology, UV and
      // skeleton weighting. Only positional/normals vary. This avoids
      // allocating a new large immutable upload for each actor identity.
      let shared=commonHeadBuffers.get(original);if(!shared){shared=new Map();commonHeadBuffers.set(original,shared);}
      let attrs=shared.get(key);if(!attrs){
        geo.setIndex(keep);attrs={index:geo.index,uv:new T.BufferAttribute(uv,2),skinIndex:new T.BufferAttribute(si,4),skinWeight:new T.BufferAttribute(sw,4),r98Head:new T.BufferAttribute(height,1)};shared.set(key,attrs);
      }
      geo.setIndex(attrs.index);for(const k of ['uv','skinIndex','skinWeight','r98Head'])geo.setAttribute(k,attrs[k]);
      geo.userData.r98BodyY=[bb.min.y,H];geo.userData.r98Tris=keep.length/3;geo.computeBoundingBox();geo.computeBoundingSphere();g.dispose();
      cached=geo;variants.set(tag,cached);
    }
    body.geometry=cached;body.userData.r94Face=key;body.userData.r98Atlas=true;body.userData.r98FaceTier=lite?'lite':'near';return peopleAtlas;
  }
  // Procedural signal-crossing/bridge actors keep their own original
  // joint controller. A tiny shared photographic head replaces only the
  // legacy face group, leaving hat, parasol, body and collision root intact.
  const compactHeads=new Map(),compactMats=new Map();
  function compactHead(key,tier='near',tone=0){
    if(!peopleAtlas)return null;key=key.replace(/-head$/,'');const i=faceNames.indexOf(key),tag=key+'-'+tier;if(i<0)return null;
    const src=faceModels.get(tag);if(!src)return null;let geo=compactHeads.get(tag);
    if(!geo){geo=src.clone();const uv=geo.attributes.uv,x=1024+(i%2)*512+8,y=1024+Math.floor(i/2)*512+8;
      for(let j=0;j<uv.count;j++)uv.setXY(j,(x+Math.min(1,Math.max(0,uv.getX(j)))*496)/2048,(y+Math.min(1,Math.max(0,uv.getY(j)))*496)/2048);
      uv.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();compactHeads.set(tag,geo);}
    let mat=compactMats.get(tone);if(!mat){mat=new T.MeshStandardMaterial({map:peopleAtlas,color:[0xfff8ef,0xfff2e5,0xf4e1d1,0xf8e8da,0xecd5c2,0xfff0de][tone%6],roughness:.88,metalness:0,envMapIntensity:.10});compactMats.set(tone,mat);}
    const mesh=new T.Mesh(geo,mat);mesh.castShadow=false;mesh.receiveShadow=true;mesh.name='R98 compact civilian face';return mesh;
  }
  const stats={ready:false,errors:0,r101Promoted:0,walkers:0,portraitVisitors:0,nearRigs:0,farRigs:0,behaviors:{},total:0,moving:0,gesturing:0,static:0,visible:0,visibleMoving:0,visibleGesturing:0,visibleStatic:0,avoided:0,overlaps:0,activeFeet:0,rigMissing:0};
  let started=false,atlasPromoteBudget=0;
  const clothesCache=new Map();
  const viewDir=new T.Vector3();
  const bounds=new T.Box3(), size=new T.Vector3(), center=new T.Vector3();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=a=>a*a*(3-2*a);
  const coord=(x,s,time,action='walk',face=null)=>({x,s,time,action,face});
  // Finite, continuous, closed routes. Sidewalk x=5.0..7.75; no new
  // persons cross the road. Paired routes use separate side-by-side lanes.
  // Short independent stretches in each side of the street. Two lanes
  // never intersect; paired visitors stroll shoulder-to-shoulder.
  const route=(side,s,lane,range,stop,activity='pause')=>[
    coord(side*lane,s,0),
    coord(side*lane,s+range,range/.95,'stroll'),
    coord(side*lane,s+range,stop,activity,-side*Math.PI/2),
    coord(side*lane,s,range/.95,'stroll'),
    coord(side*lane,s,1.0,'pause',side*Math.PI/2),
  ];
  const seeds=[
    [-1,162,5.40,8,1.7,3,0,1.79,1.04],
    [-1,162.5,5.98,8,1.7,3,1,1.60,.96],
    [ 1,161,5.40,10,2.2,3,2,1.69,1.01],
    [ 1,161.5,5.98,10,2.2,3,0,1.72,.96],
    [-1,174,5.43,10,3.2,2,1,1.67,.93],
    [ 1,175,5.46,11,2.8,5,0,1.83,1.02],
    [-1,187,5.40,9,2.2,6,2,1.64,1.01],
    [ 1,189,5.41,8,2.4,3,1,1.58,1.03],
    [-1,189,5.98,7,2.2,6,0,1.72,1.09],
    [ 1,189.5,5.98,8,2.4,3,2,1.68,.92],
    [-1,199,5.40,10,2.9,6,1,1.66,.98],
    [ 1,200,5.40,11,2.3,3,0,1.76,1.01],
    [-1,212,5.40,7,2.4,2,2,1.70,1.00],
    [ 1,213,5.40,7,2.2,4,1,1.64,1.02],
  ];
  function entryRoute(side,s){
    // Align with the central doorway on known sample bay centers; walk
    // through its threshold, dwell indoors out of sight, and emerge.
    const x=side*6.72,d=side*7.15,inside=side*7.21;
    return [coord(x,s-2.2,0),coord(x,s,2.4,'approach'),
      coord(d,s,1.0,'enter'),coord(inside,s,.72,'enter'),
      coord(inside,s,7.6,'inside',side*Math.PI/2),
      coord(d,s,.72,'exit'),coord(x,s,1.0,'exit'),
      coord(x,s-2.2,2.5,'leave'),coord(x,s-2.2,2.6,'pause',0)];
  }
  for(const [i,a] of seeds.entries()) {
    const [side,s,lane,len,stop,offset,kind,h,w]=a;
    people.push({side,path:route(side,s,lane,len,stop,['pair','pair','umbrella','pair','browse','photograph','pair','browse','pair','window','queue','meet','photograph','window'][i]),offset,kind:kinds[kind],h,w,variant:i});
  }
  people.push({side:-1,path:entryRoute(-1,178.61),offset:.4,kind:kinds[1],h:1.65,w:1.02,variant:14});
  people.push({side:1,path:entryRoute(1,197.65),offset:4.5,kind:kinds[0],h:1.75,w:.98,variant:15});
  // A couple of additional short sidewalk trips at the far end and
  // around the entrance, without raising the global mobile rig cap.
  people.push({side:-1,path:route(-1,171.4,5.98,3.9,3.4,'window'),offset:3,kind:kinds[2],h:1.73,w:1.04,variant:16});
  people.push({side:1,path:route(1,180.5,5.98,4.6,3.8,'browse'),offset:6,kind:kinds[1],h:1.62,w:.96,variant:17});
  people.push({side:-1,path:route(-1,200.1,5.98,4.9,2.6,'queue'),offset:3,kind:kinds[1],h:1.63,w:1.01,variant:18});
  people.push({side:1,path:route(1,214,5.98,5.2,3,'photograph'),offset:5,kind:kinds[0],h:1.78,w:.94,variant:19});
  // Fictional photographic-look standing, browsing, phone photography and
  // waiting visitors in four directional poses. They do not slide along
  // sidewalks; the actual moving figures above use skinned meshes.
  const portraitData=[
    [-6.77,162.4,6,1.62,-Math.PI/2,'shopping'],
    [-6.67,163.4,4,1.65,-Math.PI/2,'browse'],
    [ 6.65,163.1,9,1.72,0,'queue'],
    [ 6.65,164.3,0,1.61,0,'queue'],
    [ 6.58,167.9,5,1.66,Math.PI/2,'shopping'],
    [-6.64,169.0,7,1.76,Math.PI/2,'photograph'],
    [-6.72,172.4,8,1.63,-Math.PI/2,'browse'],
    [ 6.70,172.1,6,1.58,Math.PI/2,'shopping'],
    [ 6.62,173.35,3,1.78,Math.PI/2,'browse'],
    [-6.73,175.8,9,1.73,-Math.PI/2,'browse'],
    [-6.70,180.1,0,1.60,0,'queue'],
    [ 6.72,178.0,4,1.60,Math.PI/2,'shopping'],
    [ 6.72,180.0,1,1.73,Math.PI/2,'photograph'],
    [-6.74,182.2,6,1.57,-Math.PI/2,'shopping'],
    [ 6.72,183.2,8,1.67,Math.PI/2,'shopping'],
    [-6.68,185.0,5,1.64,-Math.PI/2,'browse'],
    [ 6.62,186.1,1,1.76,-Math.PI/2,'photograph'],
    [ 6.69,191.4,9,1.75,Math.PI,'queue'],
    [ 6.70,192.5,0,1.62,Math.PI,'queue'],
    [-6.75,192.0,3,1.78,-Math.PI/2,'browse'],
    [-6.75,193.1,8,1.61,-Math.PI/2,'shopping'],
    [ 6.69,194.1,4,1.64,Math.PI/2,'browse'],
    [-6.67,197.5,0,1.65,-Math.PI/2,'shopping'],
    [ 6.69,201.1,3,1.78,Math.PI/2,'browse'],
    [-6.66,202.4,7,1.78,-Math.PI/2,'photograph'],
    [ 6.70,204.9,2,1.66,Math.PI/2,'shopping'],
    [-6.68,206.1,5,1.62,Math.PI,'queue'],
    [-6.68,207.2,9,1.73,Math.PI,'queue'],
    [ 6.68,208.7,0,1.61,Math.PI/2,'browse'],
    [-6.66,214.5,1,1.76,Math.PI/2,'photograph'],
    [ 6.70,215.6,2,1.64,Math.PI/2,'shopping'],
    [-6.68,217.3,9,1.74,-Math.PI/2,'browse'],
    [ 6.70,218.8,4,1.61,Math.PI,'queue'],
    [-6.68,164.8,9,1.75,0,'queue'],
    [ 6.67,165.5,8,1.65,Math.PI/2,'shopping'],
    [-6.70,170.4,0,1.57,-Math.PI/2,'browse'],
    [ 6.70,175.0,5,1.71,0,'meet'],
    [-6.72,184.0,7,1.76,Math.PI/2,'photograph'],
    [ 6.67,187.3,6,1.61,0,'queue'],
    [ 6.69,203.5,8,1.63,Math.PI/2,'shopping'],
    [-6.68,212.9,4,1.60,-Math.PI/2,'meet'],
  ];
  const patronActs=['shopping','browse','queue','photograph','meet','greet','umbrella'];
  function patronPath(x,z,idx,action){
    const side=Math.sign(x),span=.65+(idx%4)*.25,step=(idx%2?1:-1)*span;
    const pause=1.1+(idx%5)*.29,face=-side*Math.PI/2;
    const travel=Math.abs(step)/(.68+(idx%3)*.12);
    // Short real steps along the frontage, a turn to look at the shop,
    // a brief greeting/photo/conversation, then the return walking leg.
    return [coord(x,z,0),coord(x,z,pause,action,face),coord(x,z+step,travel,'stroll'),
      coord(x,z+step,1.1+(idx%4)*.26,idx%3===0?'meet':action,face),
      coord(x,z,travel,'stroll'),coord(x,z,.65,'pause',face)];
  }
  portraitData.forEach((q,i)=>{
    const [x,z,row,h,heading,action]=q;
    const k= row===0||row===3||row===6||row===9?0:row===1||row===4||row===7?1:2;
    const role=i%11===1?'greet':i%13===4?'umbrella':i%5===2?'meet':action;
    people.push({side:Math.sign(x),path:patronPath(x,z,i,role),offset:(i*1.417)%9,kind:kinds[k],h,w:.88+(i%7)*.040,variant:20+i,patron:true,role});
  });
  // Three former photo observers are now moving visitors as well. Their
  // locations match the previous Gion cutouts (no separate duplicate).
  for(const [i,x,z,h,k] of [[0,-7.10,182.4,1.63,1],[1,7.0,188.0,1.75,0],[2,7.12,205.2,1.63,2]]){
    people.push({side:Math.sign(x),path:patronPath(x,z,i+41,i===1?'photograph':'greet'),offset:i*2.8+.6,kind:kinds[k],h,w:.97,variant:61+i,patron:true,role:i===1?'photograph':'greet'});
  }
  // Real pairs stay in their original adjacent lanes, independent from
  // other shoppers. Pair 0/1 and 2/3 use the same longitudinal timing.
  people[1].path=people[0].path.map(p=>({...p,x:p.x-.58,s:p.s+.08}));people[1].offset=people[0].offset;
  people[3].path=people[2].path.map(p=>({...p,x:p.x+.58,s:p.s+.08}));people[3].offset=people[2].offset;
  people[0].partner=people[1];people[1].partner=people[0];people[2].partner=people[3];people[3].partner=people[2];
  let shopClerks=0;
  function registerClerk(rec){
    if(shopClerks++%2!==0)return;
    const side=Math.sign(rec.x);if(!side)return;
    const z=-(rec.z-Math.sin(rec.angle)*(-rec.w*.31)+Math.cos(rec.angle)*1.43),x=side*7.08;
    const i=shopClerks+70;
    const clerk={side,path:patronPath(x,z,i,'greet'),offset:i*.67,kind:kinds[2],h:1.63+(i%3)*.04,w:.98,variant:i,patron:true,role:'greet'};crowdAppearanceR12.dress(clerk);people.push(clerk);
  }
  function load(){
    if(!context||!T.GLTFLoader)return;if(started){if(!peopleAtlas&&!atlasJob)loadFaces();return;}started=true;
    // Queue all three existing compact sources immediately, not one only
    // after the previous decode. Apple fetches them concurrently but decodes
    // one at a time. The exact source meshes, textures and animation clips
    // are published independently of the heavier face and near-rig assets.
    for(const k of kinds)startupR20.crowdGLB(root+k+'-r10-lod.glb?v=1').then(a=>liteModels.set(k,a)).catch(e=>{stats.errors++;console.warn('R10 lite rig fallback',k,e);});
    loadFaces();
    (async()=>{for(const k of kinds){
      try{const a=await new T.GLTFLoader().loadAsync(root+k+'-crowd.glb?v=1');models.set(k,a)}
      catch(e){stats.errors++;console.warn('crowd rig fallback',k,e)}finally{nearSettled.add(k);}
    }})();
  }

  people.forEach(crowdAppearanceR12.dress);
  // Keep two children with their parent on an adjacent pavement lane.
  for(const [adult,child] of [[10,12],[11,13]]){
    const parent=people[adult],kid=people[child];kid.path=parent.path.map(p=>({...p,x:p.x+parent.side*.57,s:p.s+.20}));kid.offset=parent.offset;
  }
  // Re-tone cloth from the source UV texture, not the entire model:
  // masks distinguish the gold cable-knit, neutral tee and charcoal jacket
  // from skin/hair. Shared map/material variants preserve fabric detail.
  function clothingMaterial(m,rec,detail){
    const style=[0,1,2,1,0,2,1,2,0,0,2,1,2,1,0,2,1,2,0,1][Math.abs(Math.floor(rec.variant))%20]||0;if(style===0||!m.map?.image)return m;
    const key=rec.kind+':'+style+':'+detail+':'+m.uuid;
    if(clothesCache.has(key))return clothesCache.get(key);
    const img=m.map.image,w=Math.min(1024,img.width),h=Math.min(1024,img.height);
    if(!w||!h)return m;
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.drawImage(img,0,0,w,h);
    const pixels=g.getImageData(0,0,w,h),a=pixels.data;
    const tones=rec.kind==='woman-rig'?[[82,119,132],[169,153,132]]:rec.kind==='man-rig'?[[139,95,77],[86,112,87]]:[[77,90,116],[110,101,84]];
    const color=tones[style-1];
    for(let i=0;i<a.length;i+=4){
      const r=a[i],g=a[i+1],b=a[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b),lum=(r+g+b)/3;
      const cloth=rec.kind==='woman-rig'?(r>g+24&&g>b+55&&r>135&&g>95&&b<75):
        (max-min<23&&lum>40&&lum<135);
      if(!cloth)continue;
      const k=rec.kind==='woman-rig'?lum/135:lum/(rec.kind==='man-rig'?77:55);
      for(let j=0;j<3;j++)a[i+j]=clamp(color[j]*k,0,255);
    }
    g.putImageData(pixels,0,0);
    const tex=new T.CanvasTexture(c);tex.colorSpace=m.map.colorSpace;tex.flipY=m.map.flipY;
    tex.anisotropy=2;tex.needsUpdate=true;
    const result=m.clone();result.map=tex;result.needsUpdate=true;clothesCache.set(key,result);return result;
  }
  function makePerson(rec,detail,originals,lite=false){
    const a=lite?liteModels.get(rec.kind):models.get(rec.kind);if(!a)return null;
    const g=new T.Group(),orientation=new T.Group(),pivot=new T.Group(),model=T.cloneSkinned(a.scene);
    pivot.add(model);orientation.add(pivot);g.add(orientation);pivot.updateMatrixWorld(true);
    bounds.setFromObject(model);bounds.getSize(size);bounds.getCenter(center);
    const sy=rec.h/size.y,sx=sy*rec.w;
    pivot.scale.set(sx,sy,sy);pivot.position.set(-center.x*sx,-bounds.min.y*sy,-center.z*sy);
    orientation.rotation.y=Math.PI; // authored source faces +Z
    const skins=[],pendingAtlasParts=[];model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;if(rec.appearance){
      const originalGeometry=o.geometry,originalMaterial=o.material,atlas=localFace(o,rec,lite);
      if(!atlas){if(!peopleAtlas&&o.isSkinnedMesh)pendingAtlasParts.push({mesh:o,originalGeometry,originalMaterial});crowdAppearanceR12.ageGeometry(o,rec.appearance);}
      o.material=crowdAppearanceR12.material(o.material,rec,o,atlas);
      if(o.isSkinnedMesh)skins.push(o);
    }else o.material=clothingMaterial(o.material,rec,detail);}});
    let mixer=null,clip=a.animations.find(x=>/^walk$/i.test(x.name))||a.animations.find(x=>/walk/i.test(x.name));
    if(clip){mixer=new T.AnimationMixer(model);mixer.clipAction(clip).play();}
    const head=model.getObjectByName('Head'),spine=model.getObjectByName('Spine02'),arm=model.getObjectByName('RightArm'),forearm=model.getObjectByName('RightForeArm');
    const shadeMesh=shadow(g,0,0,.57*rec.w*(rec.h/1.7),.38*(rec.h/1.7),.009);shadeMesh.castShadow=false;
    g.visible=false;scene.add(g);
    const n={g,model,mixer,clip,head,spine,arm,forearm,detail,lite,awaitAtlas:pendingAtlasParts.length>0,pendingAtlasParts,atlasRec:rec,h:rec.h,variant:rec.variant,phase:rec.offset*.65,heading:0,lastX:null,lastS:null,rest:null};
    if(rec.appearance){n.integratedFace=skins.some(o=>!!o.userData.r94Face);crowdAppearanceR12.accessories(n,rec);}crowdMotionR10.capture(n);n.stride=crowdMotionR10.stride(n,rec.h,rec.kind+(lite?'-lite':'-near'));return n;
  }
  // Cold-network safety: a one-draw articulated pedestrian built from
  // local primitives, only until the original compact/near GLB is ready.
  // This is the pre-existing game-like geometry style, not a replacement
  // for the R98 photographed body/face. No network or new texture is used.
  // Refit the real mesh in the SAME collision root (below); a casualty
  // currently owned by incident animation is never swapped underneath it.
  const starterMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,metalness:0,side:T.DoubleSide});
  let starterBudget=0;
  function makeStarter(rec,lite=true){
    const ap=rec.appearance,h=rec.h||1.7,k=h/1.7,w=rec.w||1,g=new T.Group(),model=new T.Group(),bones=[],ids=new Map();
    const bone=(name,parent,x,y,z)=>{const b=new T.Bone();b.name=name;b.position.set(x*k*w,y*k,z*k);(parent||model).add(b);ids.set(name,bones.length);bones.push(b);return b;};
    const hips=bone('Hips',null,0,.91,0),spine=bone('Spine02',hips,0,.17,0),mid=bone('Spine01',spine,0,.10,0),chest=bone('Spine',mid,0,.09,0),neck=bone('neck',chest,0,.20,0),head=bone('Head',neck,0,.10,0);
    for(const [side,sign] of [['Left',-1],['Right',1]]){
      const up=bone(side+'UpLeg',hips,sign*.088,-.025,0),leg=bone(side+'Leg',up,0,-.38,0),foot=bone(side+'Foot',leg,0,-.408,0);bone(side+'ToeBase',foot,0,-.046,-.070);
      const shoulder=bone(side+'Shoulder',chest,sign*.142,.105,0),arm=bone(side+'Arm',shoulder,sign*.055,0,0),fore=bone(side+'ForeArm',arm,sign*.015,-.238,0);bone(side+'Hand',fore,0,-.232,0);
    }
    g.add(model);g.updateMatrixWorld(true);
    const pos=[],normal=[],colors=[],si=[],sw=[],matrix=new T.Matrix4(),obj=new T.Object3D(),skin=new T.Color([0xe7bc9c,0xd5ab90,0xe6c3a6,0xcda88e,0xe8bea0][(rec.variant>>>0)%5]);
    const top=ap?.top??0x59747d,bottom=ap?.bottom??0x394b60,hair=ap?.hair==='silver'?0xb0aaa1:ap?.hair==='brown'?0x634732:0x302722,trim=ap?.trim??0x9b805d,a=ap?.accent||'',kimono=a==='kimono';
    function part(name,geometry,color,x,y,z,xx=1,yy=1,zz=1,rx=0,ry=0,rz=0){
      obj.position.set(x*k*w,y*k,z*k);obj.scale.set(xx*k*w,yy*k,zz*k);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
      const q=geometry.index?geometry.toNonIndexed():geometry;matrix.copy(obj.matrix);q.applyMatrix4(matrix);
      const v=q.attributes.position,n=q.attributes.normal,c=new T.Color(color),index=ids.get(name)||0;
      for(let i=0;i<v.count;i++){pos.push(v.getX(i),v.getY(i),v.getZ(i));normal.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(c.r,c.g,c.b);si.push(index,0,0,0);sw.push(1,0,0,0);}
      if(q!==geometry)q.dispose();geometry.dispose();
    }
    const ell=(b,c,x,y,z,dx,dy,dz,rx=0,ry=0,rz=0)=>part(b,new T.SphereGeometry(1,8,6),c,x,y,z,dx,dy,dz,rx,ry,rz);
    const rect=(b,c,x,y,z,dx,dy,dz,rx=0,ry=0,rz=0)=>part(b,new T.BoxGeometry(1,1,1),c,x,y,z,dx,dy,dz,rx,ry,rz);
    // Human silhouette and facial details with real depth, no alpha cards.
    ell('Hips',bottom,0,.91,0,.169,.120,.105);
    ell('Spine02',top,0,1.11,.005,.168,.245,.102);
    ell('Spine',top,0,1.30,0,.196,.111,.113);
    ell('neck',skin,0,1.48,0,.052,.077,.054);
    const child=ap?.age==='child',hr=child?.109:.096;
    ell('Head',skin,0,1.57,-.005,hr,.116,.091);
    ell('Head',hair,0,1.635,.017,hr*1.05,.065,.095);
    ell('Head',hair,0,1.583,.054,hr*.98,.093,.054);
    for(const sign of [-1,1]){
      ell('Head',skin,sign*hr*.92,1.565,.006,.016,.026,.018);
      ell('Head',0x3e342e,sign*.034,1.589,-.083,.013,.005,.005);
      ell('Head',0x2d2623,sign*.035,1.604,-.078,.015,.003,.004);
    }
    ell('Head',skin,0,1.568,-.095,.014,.019,.018);
    ell('Head',0x946057,0,1.536,-.079,.025,.0035,.006);
    if(a==='bun'||a==='pony'||kimono)ell('Head',hair,0,1.61,.103,.049,.053,.045);
    for(const [side,sign] of [['Left',-1],['Right',1]]){
      ell(side+'UpLeg',bottom,sign*.088,.697,0,.077,.222,.076);
      ell(side+'Leg',bottom,sign*.088,.302,0,.063,.216,.063);
      ell(side+'Foot',0x383633,sign*.088,.046,-.030,.073,.049,.122);
      const armX=sign*.198;
      ell(side+'Arm',top,armX,1.274,0,.067,.151,.063,0,0,sign*.10);
      ell(side+'ForeArm',kimono?top:skin,sign*.212,1.05,0,.050,.131,.049);
      ell(side+'Hand',skin,sign*.212,.911,0,.044,.073,.037);
    }
    if(kimono){
      // Low-polygon seamed robe and obi, short natural steps in hem.
      part('Hips',new T.CylinderGeometry(.164,.222,.80,12,4,true),top,0,.47,0,1,1,.79);
      rect('Spine02',bottom,0,.98,0,.352,.172,.239);
      rect('Spine02',bottom,0,1.003,.151,.23,.164,.075);
      rect('Spine02',trim,0,.978,-.126,.356,.023,.019);
      for(const sign of [-1,1])rect('Spine',0xe5dcd0,sign*.048,1.27,-.105,.041,.217,.019,0,0,-sign*.53);
    }else if(a==='sunhat'||a==='flatcap'||a==='basecap'){
      ell('Head',trim,0,1.651,-.005,.121,.047,.116);
      ell('Head',trim,0,1.633,a==='sunhat'?0:-.052,a==='sunhat'?.167:.118,.012,a==='sunhat'?.16:.129);
    }else if(a==='camera'){
      rect('Spine',0x302e2d,0,1.19,-.142,.12,.09,.053);
      ell('Spine',0x25272b,0,1.192,-.184,.039,.036,.027);
      for(const sign of [-1,1])rect('Spine',0x574337,sign*.064,1.28,-.105,.013,.17,.016,0,0,-sign*.14);
    }else if(a==='backpack'||a==='childpack'){
      ell('Spine02',trim,0,1.18,.133,.138,.193,.09);
      for(const sign of [-1,1])rect('Spine',trim,sign*.103,1.25,-.093,.025,.26,.019);
    }else if(['shoppingbag','tote','briefcase','crossbody'].includes(a)){
      rect('RightHand',trim,.247,.795,0,.16,.213,.102);
      for(const sign of [-1,1])rect('RightHand',0x7d694e,.247+sign*.042,.941,0,.013,.082,.013);
    }else if(a==='apron')rect('Spine02',trim,0,1.12,-.106,.29,.29,.023);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));geometry.computeBoundingSphere();
    const body=new T.SkinnedMesh(geometry,starterMat);body.name='R102 temporary articulated pedestrian';body.castShadow=false;body.receiveShadow=true;
    model.add(body);g.updateMatrixWorld(true);body.bind(new T.Skeleton(bones));
    const times=[0,.25,.5,.75,1],tracks=[];
    function track(name,angles){const out=[];for(const a of angles){const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a);out.push(q.x,q.y,q.z,q.w);}tracks.push(new T.QuaternionKeyframeTrack(name+'.quaternion',times,out));}
    for(const [side,sign] of [['Left',1],['Right',-1]]){
      const step=kimono?.25:.43,leg=kimono?.19:.45,arm=kimono?.12:.30;
      track(side+'UpLeg',[0,step*sign,0,-step*sign,0]);
      track(side+'Leg',[.05,sign>0?0:-leg,.05,sign>0?-leg:0,.05]);
      track(side+'Arm',[0,-arm*sign,0,arm*sign,0]);
      track(side+'ForeArm',[-.11,-.23,-.11,-.23,-.11]);
    }
    const clip=new T.AnimationClip('walk',1,tracks),mixer=new T.AnimationMixer(model);mixer.clipAction(clip).play();
    const shadeMesh=shadow(g,0,0,.57*w*(h/1.7),.38*(h/1.7),.009);shadeMesh.castShadow=false;
    g.visible=false;scene.add(g);
    const n={g,model,mixer,clip,head,spine,detail:false,lite,starter:true,starterGeometry:geometry,atlasRec:rec,h,appearance:ap,variant:rec.variant,phase:rec.offset*.65,heading:0,lastX:null,lastS:null,rest:null};
    crowdMotionR10.capture(n);n.stride=(kimono?.72:1.07)*k;return n;
  }
  function disposeStarter(n){
    if(!n?.starter)return;
    n.starterGeometry?.dispose();
    n.g.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose?.();});
    for(const prop of Object.values(n.props||{})){scene.remove(prop);prop.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
    n.props=null; // a promoted photographer must acquire a live held prop
    n.mixer?.stopAllAction();n.mixer?.uncacheRoot(n.model);
  }
  function promoteStarter(n){
    if(!n?.starter||starterBudget<=0||r62Incident.activeSource(n.g))return false;
    const r=n.atlasRec,canNear=models.has(r.kind),canLite=liteModels.has(r.kind);
    if(!canNear&&!canLite)return false;
    const lite=n.lite?canLite:!canNear;
    const actualLite=lite&&canLite;
    const real=makePerson(r,false,null,actualLite);if(!real)return false;
    starterBudget--;const root=n.g,pose={lastX:n.lastX,lastS:n.lastS,phase:n.phase,heading:n.heading},show=root.visible;
    disposeStarter(n);
    // Transfer the full authored skeleton to the existing root (its
    // world transform, pedestrian collision identity and visibility stay).
    root.clear();for(const o of [...real.g.children])root.add(o);
    scene.remove(real.g);Object.assign(n,real,pose,{g:root,starter:false,starterGeometry:null,animTime:null});
    root.visible=show;root.updateMatrixWorld(true);stats.r102Promoted=(stats.r102Promoted||0)+1;return true;
  }
  // Promote the original actor's mesh and material in place as the optional
  // atlas arrives. Never remove a visible person, reset their walk phase,
  // replace their skeleton or change the collision/incident root. The source
  // geometry and map remain shared. Only private R12 attachments are refit
  // to the new bind-space head; preserve every currently posed bone.
  function promoteAtlas(n){
    if(!peopleAtlas||!n?.awaitAtlas||atlasPromoteBudget<=0||r62Incident.activeSource(n.g))return false;
    atlasPromoteBudget--;let applied=0;
    for(const {mesh,originalGeometry,originalMaterial} of n.pendingAtlasParts||[]){
      const fallback=mesh.geometry;mesh.geometry=originalGeometry;const atlas=localFace(mesh,n.atlasRec,n.lite);
      if(atlas){mesh.material=crowdAppearanceR12.material(originalMaterial,n.atlasRec,mesh,atlas);applied++;}else mesh.geometry=fallback;
    }
    n.awaitAtlas=false;n.pendingAtlasParts=null;if(!applied)return false;
    n.integratedFace=true;
    // Accessory geometry is private to this model (R12 creates a fresh
    // BufferGeometry per bone). Do not dispose shared accentMaterial.
    const prior=[];n.g.traverse(o=>{if(o.isMesh&&o.name?.startsWith('R12 '))prior.push(o)});
    for(const o of prior){o.parent?.remove(o);o.geometry.dispose();}
    const posed=[];for(const [name,rest] of Object.entries(n.rest||{})){const bone=n.bones?.[name];if(!bone)continue;posed.push({bone,p:bone.position.clone(),q:bone.quaternion.clone(),s:bone.scale.clone()});bone.position.copy(rest.p);bone.quaternion.copy(rest.q);bone.scale.copy(rest.s);}
    n.g.updateWorldMatrix(true,true);crowdAppearanceR12.accessories(n,n.atlasRec);
    for(const {bone,p,q,s} of posed){bone.position.copy(p);bone.quaternion.copy(q);bone.scale.copy(s);}
    n.g.updateWorldMatrix(true,true);stats.r101Promoted++;return true;
  }
  function sample(rec,time){
    const path=rec.path,total=path.reduce((sum,p)=>sum+p.time,0),repeat=Math.floor((time+rec.offset)/total);
    const cycle=path.slice(1).reduce((sum,b,i)=>sum+Math.hypot(b.x-path[i].x,b.s-path[i].s),0);
    let t=((time+rec.offset)%total+total)%total,travel=repeat*cycle;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=Math.hypot(b.x-a.x,b.s-a.s);
      if(t<=b.time){
        const f=clamp(t/b.time,0,1),moving=length>.01;
        // Accelerate/decelerate in the first/last 15% of a walking leg.
        const edge=.15,e=f<edge?f*f/(2*edge*(1-edge)):f>1-edge?1-(1-f)*(1-f)/(2*edge*(1-edge)):(f-edge/2)/(1-edge);
        const d=moving?e:f,rate=moving?(f<edge?f/edge:f>1-edge?(1-f)/edge:1)/(1-edge):0;
        return {x:a.x+(b.x-a.x)*d,s:a.s+(b.s-a.s)*d,action:b.action,moving,
          speed:length/b.time*rate,travel:travel+length*d,
          heading:moving?Math.atan2(-(b.x-a.x),b.s-a.s):(b.face??0),f};
      }
      travel+=length;t-=b.time;
    }return {x:path[0].x,s:path[0].s,moving:false,speed:0,travel,heading:0,action:'pause'};
  }
  const frustum=new T.Frustum(),pv=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),.95);
  let lastTime=null;
  function update(active,cam,originals){
    Object.assign(stats,{behaviors:{},walkers:0,portraitVisitors:0,nearRigs:0,farRigs:0,total:0,moving:0,gesturing:0,static:0,visible:0,visibleMoving:0,visibleGesturing:0,visibleStatic:0,avoided:0,overlaps:0,activeFeet:0,rigMissing:0});
    atlasPromoteBudget=typeof r97SceneBudget==='function'&&r97SceneBudget()>=2?1:2;starterBudget=typeof r97SceneBudget==='function'&&r97SceneBudget()>=2?1:2;
    if(active)load();const time=typeof state!=='undefined'?state.time:0;
    const dt=lastTime===null||time<lastTime||time-lastTime>.6?.18:Math.max(0,time-lastTime);lastTime=time;
    if(!cam)return;cam.getWorldDirection(viewDir);cam.updateMatrixWorld(true);
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const eligible=[];
    for(const rec of people){
      const p=sample(rec,time);rec.pose=p;const dist=Math.hypot(p.x-cam.position.x,p.s+cam.position.z);rec.dist=dist;
      rec.relevance=dist+((p.x-cam.position.x)*viewDir.x+(-p.s-cam.position.z)*viewDir.z<-2?45:0);
      if(active&&dist<56&&p.action!=='inside')eligible.push(rec);
    }
    eligible.sort((a,b)=>a.relevance-b.relevance);
    const weak=typeof shadowRes==='number'&&shadowRes<=512, mobile=typeof touchDevice!=='undefined'&&touchDevice;
    const highTier=qualityMode==='high';
    // High: up to 12 near-body rigs plus compact 2610-triangle far meshes.
    // On slow phones use fewer full rigs before losing crowd density.
    const visualBudget=typeof r97SceneBudget==='function'?r97SceneBudget():0;
    const nearLimit=mobile?(visualBudget>=2?5:visualBudget>=1?7:weak?7:highTier?12:10):14;
    const limit=mobile?(weak?50:highTier?56:52):64;
    const chosen=eligible.slice(0,limit),visible=new Set(chosen);
    let budget=4;
    // Soft social clearance between added figures. Keep the left/right
    // pavement bounds and avoid original street pedestrians. When blocked,
    // reduce pace/stop instead of pushing the avatar through another.
    for(const rec of chosen){
      const p=rec.pose,baseX=p.x,entry=rec.variant===14||rec.variant===15;
      let lateral=0,fore=0;
      for(const q of chosen){if(q===rec||q===rec.partner)continue;const o=q.pose,dx=p.x-o.x,ds=p.s-o.s,d=Math.hypot(dx,ds);
        if(d<.55){const sign=Math.abs(dx)>.04?Math.sign(dx):(rec.variant<q.variant?-1:1);lateral+=sign*(.55-d)*.62;fore+=Math.abs(ds)>.06?Math.sign(ds)*(.55-d)*.18:0;stats.avoided++;}}
      if(typeof idlePeople!=='undefined')for(const old of idlePeople){if(!old.m.root.visible)continue;const dx=p.x-old.m.root.position.x,ds=p.s+old.m.root.position.z,d=Math.hypot(dx,ds);if(d<.62){lateral+=(Math.abs(dx)>.05?Math.sign(dx):rec.side)*(.62-d)*.7;stats.avoided++;}}
      p.x=entry?baseX:rec.side*clamp(Math.abs(baseX+clamp(lateral,-.30,.30)),5.16,7.29);p.s+=clamp(fore,-.17,.17);
      const clear=r45Solid.safeWalker(p.x,.163,-p.s,baseX,-p.s);
      if(clear){p.x=clear.x;p.s=-clear.z;}else p.blocked=true;
      const avoid=typeof pushOutOfCar==='function'?pushOutOfCar(p.x,p.s,state,1.38,2.85):{pushed:false};
      if(avoid.pushed){
        const n=rec.node;
        // No spawn inside a vehicle; an already visible close walker
        // waits at its actual last pose instead of disappearing.
        if(n?.g.visible&&n.lastX!==null){p.x=n.lastX;p.s=n.lastS;p.speed=0;p.moving=false;p.action='pause';}
        else p.blocked=true;
        stats.avoided++;
      }
    }
    for(const [idx,rec] of chosen.entries()){
      const preferNear=idx<nearLimit&&rec.dist<24;
      // A ready authored compact rig is preferable to an empty sidewalk.
      const useNear=(preferNear||!liteModels.has(rec.kind))&&models.has(rec.kind),useLite=!useNear&&liteModels.has(rec.kind);
      // If optional compact assets have not arrived, do not replace static
      // cutouts with dozens of costly full rigs. Let the crowd populate as
      // the 3 shared LOD files finish; still retain the original street.
      const ready=useNear||useLite;
      if(!ready){stats.rigMissing++;sphere.center.set(rec.pose.x,rec.h*.56,-rec.pose.s);
        if(rec.dist>14&&!frustum.intersectsSphere(sphere)){visible.delete(rec);continue;}}
      rec.nodes??={};let key=ready?(useLite?'lite':'near'):(preferNear?'near':'lite');
      // LOD hysteresis, no abrupt change at the camera's nearest range.
      if(rec.activeKey==='near'&&rec.dist<17&&rec.nodes.near&&idx<nearLimit+3)key='near';
      if(rec.activeKey==='lite'&&rec.dist>20&&rec.nodes.lite)key='lite';
      if(rec.activeKey&&rec.nodes[rec.activeKey]?.starter&&rec.nodes[rec.activeKey].g.visible)key=rec.activeKey;
      if(rec.activeKey&&rec.activeKey!==key&&rec.nodes[rec.activeKey]?.g.visible&&rec.dist<22){sphere.center.set(rec.pose.x,.97,-rec.pose.s);if(frustum.intersectsSphere(sphere))key=rec.activeKey;}
      if(!rec.nodes[key]&&budget>0){const hero=key==='near'&&highTier&&!weak&&idx<2&&rec.dist<15&&originals?.has(rec.kind);rec.nodes[key]=ready?makePerson(rec,hero,originals,key==='lite'):makeStarter(rec,key==='lite');budget--;}
      if(!rec.nodes[key]){key=rec.activeKey||key;if(!rec.nodes[key]){visible.delete(rec);continue;}}
      rec.activeKey=key;rec.node=rec.nodes[key];
    }
    const placed=chosen.filter(rec=>rec.node?.g.visible&&rec.node.lastX!==null).map(rec=>({id:rec.variant,x:rec.node.lastX,s:rec.node.lastS}));
    for(const rec of people){
      const n=rec.node,p=rec.pose;
      if(visible.has(rec)&&n?.starter)promoteStarter(n);if(visible.has(rec)&&n?.awaitAtlas)promoteAtlas(n);
      for(const v of Object.values(rec.nodes||{})){v.g.visible=visible.has(rec)&&v===n&&!p.blocked&&!r62Incident.activeSource(v.g);if(!v.g.visible){crowdMotionR10.hide(v);v.lastX=v.lastS=null;v.lastPoseTime=null;v.animTime=null;}}
      if(!n||!n.g.visible){if(n){n.lastX=n.lastS=null;n.lastPoseTime=null;}continue;}
      // Paths are continuous by construction. Smooth added avoidance shifts
      // rather than teleporting sideways; use actual displacement for gait.
      let x=p.x,s=p.s;
      if(n.lastX!==null&&dt>0&&dt<.5){const maxStep=(Math.max(.35,p.speed)+.55)*dt,dx=x-n.lastX,ds=s-n.lastS,d=Math.hypot(dx,ds);if(d>maxStep){x=n.lastX+dx/d*maxStep;s=n.lastS+ds/d*maxStep;}}
      const prev=n.lastX!==null?{x:n.lastX,z:-n.lastS}:null,clear=r45Solid.safeWalker(x,.163,-s,x,-s,.38,prev);
      if(!clear){n.g.visible=false;crowdMotionR10.hide(n);continue;}x=clear.x;s=-clear.z;
      const motion=crowdMotionR10.sidewalkTarget(n,x,.163,-s,prev,0,1,dt);
      x=motion.x;s=-motion.z;
      if(!prev&&!crowdMotionR10.carClear(x,.163,-s)){n.g.visible=false;continue;}
      const occupied=(xx,ss)=>placed.some(o=>o.id!==rec.variant&&Math.hypot(o.x-xx,o.s-ss)<.43);
      if(occupied(x,s)){
        if(prev&&!occupied(prev.x,-prev.z)){x=prev.x;s=-prev.z;}
        else{n.g.visible=false;crowdMotionR10.hide(n);n.lastX=n.lastS=null;continue;}
      }
      const occupiedRow=placed.find(o=>o.id===rec.variant);if(occupiedRow)Object.assign(occupiedRow,{x,s});else placed.push({id:rec.variant,x,s});
      let speed=p.speed,phase=p.travel/n.stride+rec.offset*.21;
      if(n.lastX!==null&&dt>.0001&&dt<.5){const dx=x-n.lastX,ds=s-n.lastS,d=Math.hypot(dx,ds);speed=d/dt;phase=n.phase+d/n.stride;if(d>.006)p.heading=Math.atan2(-dx,ds);}
      if(n.lastX===null)n.heading=p.heading;
      n.lastX=x;n.lastS=s;n.phase=phase;
      n.g.position.set(x,.163,-s);
      const da=Math.atan2(Math.sin(p.heading-n.heading),Math.cos(p.heading-n.heading));n.heading+=clamp(da,-Math.max(.02,dt*2.6),Math.max(.02,dt*2.6));n.g.rotation.y=n.heading;
      let act=p.action;if(rec.role==='umbrella'||(isRainR21()&&rec.variant%9===0))act='umbrella';
      let partner=null;if(!motion.alarm&&rec.partner?.pose&&Math.hypot(p.x-rec.partner.pose.x,p.s-rec.partner.pose.s)<1.05){const o=rec.partner.pose;partner=new T.Vector3((x+o.x)*.5,.93,-(s+o.s)*.5);act=speed>.12?'pair':'meet';}
      // Use the authored integrated head. The R9 detached-head fit calls
      // mesh.pose() and can reset the scale of these animated bones; R10
      // deliberately does not invoke it on moving rigs.
      // Far silhouettes retain real bone motion at a 16Hz evaluation cap.
      // Position/heading and real close skeletons still update every frame.
      if(motion.alarm)act='alarm';
      const interval=crowdMotionR10.interval(n,rec.dist,act);
      if(n.animTime===null||n.animTime===undefined||time<n.animTime||time-n.animTime>=interval-.00001){
        n.animated=crowdMotionR10.pose(n,time,speed,act,phase,.163,partner);n.animTime=time;
      }else n.g.position.y=.163+n.ground;
      const animated=n.animated;
      if(n.lite)stats.farRigs++;else stats.nearRigs++;
      stats.walkers++;stats.behaviors[act]=(stats.behaviors[act]||0)+1;
      const moving=speed>.10,gesturing=animated&&!moving;
      if(moving){stats.moving++;stats.activeFeet++;}else if(gesturing)stats.gesturing++;else stats.static++;
      sphere.center.set(x,.97,-s);if(frustum.intersectsSphere(sphere)){stats.visible++;if(moving)stats.visibleMoving++;else if(gesturing)stats.visibleGesturing++;else stats.visibleStatic++;}
    }
    for(let i=0;i<chosen.length;i++)for(let j=i+1;j<chosen.length;j++){const a=chosen[i].node,b=chosen[j].node;if(!a?.g.visible||!b?.g.visible)continue;if(Math.hypot(a.g.position.x-b.g.position.x,a.g.position.z-b.g.position.z)<.34)stats.overlaps++;}
    const activePeople=people.filter(r=>r.node?.g.visible);
    Object.assign(stats,crowdAppearanceR12.stats(activePeople));
    const inView=activePeople.filter(r=>{sphere.center.set(r.node.g.position.x,r.h*.55,r.node.g.position.z);return frustum.intersectsSphere(sphere);});
    stats.visibleAppearances=new Set(inView.map(r=>r.appearance?.id)).size;stats.visibleIndividualLooks=new Set(inView.map(r=>r.appearance?.lookID)).size;
    stats.visibleWardrobeCombos=new Set(inView.map(r=>{const p=r.appearance;return [p.kind,p.top,p.bottom,p.pattern,p.hair,p.accent,p.trim].join('/');})).size;
    stats.total=stats.walkers;stats.r101NearReady=models.size;stats.r101LiteReady=liteModels.size;stats.r101AtlasReady=!!peopleAtlas;stats.r101Fallback=activePeople.filter(r=>r.node?.awaitAtlas).length;stats.r102Starter=activePeople.filter(r=>r.node?.starter).length;stats.ready=models.size===3&&liteModels.size===3;stats.staticRatio=stats.walkers?stats.static/stats.walkers:0;
  }
  return {update,stats,people,registerClerk,promoteAtlas,promoteStarter,makeStarter,disposeStarter,compactHead,compactReady:()=>!!peopleAtlas,preloadShared:load,nearSettled:(kind)=>nearSettled.has(kind),sharedRig:(kind)=>models.get(kind),sharedLite:(kind)=>liteModels.get(kind),cloneWalker:(rec,lite=false)=>makePerson({h:1.7,w:1,variant:0,offset:0,...rec},false,null,lite)};
})();
