'use strict';
// High-mode-only life simulation for the 63m Gion sample. The original
// traffic and collision actors remain authoritative. Added visitors stay
// behind the curb, on independent paths with real skeletal gait cycles.
const gionCrowd=(()=>{
  const root='./assets/gion/', kinds=['man-rig','woman-rig','business-rig'];
  const models=new Map(), people=[], portraits=[];
  const stats={ready:false,errors:0,walkers:0,portraitVisitors:0,nearRigs:0,behaviors:{},total:0};
  let started=false,portraitMap=null,portraitMaterial=null,colorVariantMaterial=null;
  const alternatePortraits=new Map();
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
    coord(side*lane,s+range,range/.84,'stroll'),
    coord(side*lane,s+range,stop,activity,-side*Math.PI/2),
    coord(side*lane,s,range/.84,'stroll'),
    coord(side*lane,s,1.6,'pause',side*Math.PI/2),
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
    const x=side*6.72,d=side*7.48,inside=side*8.05;
    return [coord(x,s-2.2,0),coord(x,s,2.4,'approach'),
      coord(d,s,1.0,'enter'),coord(inside,s,.72,'enter'),
      coord(inside,s,7.6,'inside',side*Math.PI/2),
      coord(d,s,.72,'exit'),coord(x,s,1.0,'exit'),
      coord(x,s-2.2,2.5,'leave'),coord(x,s-2.2,2.6,'pause',0)];
  }
  for(const [i,a] of seeds.entries()) {
    const [side,s,lane,len,stop,offset,kind,h,w]=a;
    people.push({side,path:route(side,s,lane,len,stop,['pair','pair','queue','pair','browse','photograph','pair','browse','pair','window','queue','browse','photograph','window'][i]),offset,kind:kinds[kind],h,w,variant:i});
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
  function load(){
    if(started||!context||!T.GLTFLoader)return;started=true;
    // Reuse three compact shared rig meshes; sequential decode avoids
    // simultaneously allocating multiple skeletons/textures on mobile.
    (async()=>{for(const k of kinds){
      try{const a=await new T.GLTFLoader().loadAsync(root+k+'-crowd.glb?v=1');models.set(k,a)}
      catch(e){stats.errors++;console.warn('crowd rig fallback',k,e)}
    }})();
    new T.TextureLoader().loadAsync(root+'gion-crowd-colors-r8.webp?v=1').then(t=>{
      t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;colorVariantMaterial=new T.MeshStandardMaterial({map:t,alphaTest:.43,side:T.DoubleSide,roughness:1,metalness:0,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.06,envMapIntensity:.1});
    }).catch(()=>{stats.errors++;});
    for(const [index,name] of [[4,'visitor-kimono.webp'],[5,'visitor-casual.webp']]){
      new T.TextureLoader().loadAsync(root+name+'?v=1').then(t=>{
        t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
        alternatePortraits.set(index,new T.MeshStandardMaterial({map:t,alphaTest:.38,side:T.DoubleSide,
          roughness:1,metalness:0,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.08}));
      }).catch(()=>{stats.errors++;});
    }
    new T.TextureLoader().loadAsync(root+'gion-crowd-portraits.webp?v=1').then(t=>{
      t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;portraitMap=t;
      portraitMaterial=new T.MeshStandardMaterial({map:t,alphaTest:.43,side:T.DoubleSide,roughness:1,metalness:0,
        emissive:0xffffff,emissiveMap:t,emissiveIntensity:.06,envMapIntensity:.1});
    }).catch(e=>{stats.errors++;console.warn('crowd portrait fallback',e)});
  }
  // Re-tone cloth from the source UV texture, not the entire model:
  // masks distinguish the gold cable-knit, neutral tee and charcoal jacket
  // from skin/hair. Shared map/material variants preserve fabric detail.
  function clothingMaterial(m,rec,detail){
    const style=[0,1,2,1,0,2,1,2,0,0,2,1,2,1,0,2,1,2,0,1][rec.variant%20]||0;if(style===0||!m.map?.image)return m;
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
  function makePerson(rec,detail,originals){
    const a=detail?originals.get(rec.kind):models.get(rec.kind);if(!a)return null;
    const g=new T.Group(),orientation=new T.Group(),pivot=new T.Group(),model=T.cloneSkinned(a.scene);
    pivot.add(model);orientation.add(pivot);g.add(orientation);pivot.updateMatrixWorld(true);
    bounds.setFromObject(model);bounds.getSize(size);bounds.getCenter(center);
    const sy=rec.h/size.y,sx=sy*rec.w;
    pivot.scale.set(sx,sy,sy);pivot.position.set(-center.x*sx,-bounds.min.y*sy,-center.z*sy);
    orientation.rotation.y=Math.PI; // authored source faces +Z
    model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.material=clothingMaterial(o.material,rec,detail);}});
    let mixer=null,clip=a.animations.find(x=>/^walk$/i.test(x.name))||a.animations.find(x=>/walk/i.test(x.name));
    if(clip){mixer=new T.AnimationMixer(model);mixer.clipAction(clip).play();}
    const head=model.getObjectByName('Head'),spine=model.getObjectByName('Spine02'),arm=model.getObjectByName('RightArm'),forearm=model.getObjectByName('RightForeArm');
    const shadeMesh=shadow(g,0,0,.57*rec.w,.38,.009);shadeMesh.castShadow=false;
    g.visible=false;scene.add(g);
    return {g,model,mixer,clip,head,spine,arm,forearm,detail,phase:rec.offset*.65,heading:0,lastX:null,lastS:null,rest:null};
  }
  function sample(rec,time){
    const path=rec.path,total=path.reduce((sum,p)=>sum+p.time,0);
    let t=((time+rec.offset)%total+total)%total;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      if(t<=b.time){
        const f=clamp(t/b.time,0,1),moving=a.x!==b.x||a.s!==b.s;
        // Constant walking speed for longer straight legs; ease in only
        // on short approach and turn segments.
        const e=b.time>3&&moving?f:smooth(f);
        return {x:a.x+(b.x-a.x)*e,s:a.s+(b.s-a.s)*e,action:b.action,moving,
          heading:moving?Math.atan2(-(b.x-a.x),b.s-a.s):(b.face??0),f};
      }
      t-=b.time;
    }return {x:path[0].x,s:path[0].s,moving:false,heading:0,action:'pause'};
  }
  // One dynamic alpha-tested mesh per portrait atlas, rather than
  // separate draw calls per visitor. All positions are real sidewalk coordinates.
  const portraitBatches=new Map();
  let portraitShadows=null;
  function portraitBatch(key){
    if(portraitBatches.has(key))return portraitBatches.get(key);
    const mat=key===0?portraitMaterial:key===6?colorVariantMaterial:alternatePortraits.get(key);if(!mat)return null;
    const geo=new T.BufferGeometry(),n=portraitData.length;
    const positions=new Float32Array(n*12),normals=new Float32Array(n*12),uv=new Float32Array(n*8),indices=[];
    for(let i=0;i<n;i++){let k=i*4;indices.push(k,k+1,k+2,k+2,k+1,k+3);}
    geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('normal',new T.BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage));geo.setIndex(indices);
    geo.setDrawRange(0,0);
    const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;scene.add(m);
    const batch={geo,m,positions,normals,uv,count:0};portraitBatches.set(key,batch);return batch;
  }
  function updatePortraits(active,cam){
    let count=0;
    for(const b of portraitBatches.values())b.count=0;
    if(active&&portraitMap){
      if(!portraitShadows){
        portraitShadows=group(scene);
        for(const [x,s] of portraitData)shadow(portraitShadows,x,-s,.58,.37,.174);
        bake(portraitShadows);
        for(const m of portraitShadows.children)m.castShadow=false;
      }
      for(const rec of portraitData){
        const [x,s,row,h,heading,action]=rec,dist=Math.hypot(x-cam.position.x,s+cam.position.z);
        if(dist<=1.8||dist>=68||(typeof pushOutOfCar==='function'&&pushOutOfCar(x,s,state,1.38,2.85).pushed))continue;
        const alt=row===4||row===5,variant=row>=6,baseRow=variant?row-6:row;
        const b=portraitBatch(alt?row:variant&&colorVariantMaterial?6:0);if(!b)continue;
        const ang=Math.atan2(cam.position.x-x,cam.position.z+s);
        const quant=((Math.round((ang-heading)/(Math.PI/2))%4)+4)%4;
        const idx=quant===1?3:quant===3?1:quant;
        const rightX=Math.cos(ang),rightZ=-Math.sin(ang),ww=alt?h:h*2/3;
        for(let j=0;j<4;j++){
          const u=j%2,v=j>=2?1:0,k=b.count*4+j,t=(u-.5)*ww;
          b.positions.set([x+rightX*t,.163+v*h,-s+rightZ*t],k*3);
          b.normals.set([Math.sin(ang),0,Math.cos(ang)],k*3);
          if(alt)b.uv.set([(idx%2+.004+.992*u)*.5,(idx<2?.5:0)+.002+.496*v],k*2);
          else b.uv.set([(idx+.006+.988*u)/4,(3-baseRow+.006+.988*v)/4],k*2);
        }
        b.count++;count++;stats.behaviors[action]=(stats.behaviors[action]||0)+1;
      }
    }
    for(const b of portraitBatches.values()){
      b.m.visible=b.count>0;
      b.geo.setDrawRange(0,b.count*6);
      if(b.count){for(const name of ['position','normal','uv'])b.geo.attributes[name].needsUpdate=true;}
    }
    if(portraitShadows)portraitShadows.visible=count>0;
    stats.portraitVisitors=count;
  }
  function update(active,cam,originals){
    stats.behaviors={};stats.walkers=stats.nearRigs=0;
    if(active)load();
    const time=typeof state!=='undefined'?state.time:0;
    // Limit the incremental animated mesh budget: max nine 9k-triangle
    // characters, closest first; further people are inexpensive cutouts.
    const eligible=[];if(cam)cam.getWorldDirection(viewDir);
    for(const rec of people){
      const p=sample(rec,time);rec.pose=p;
      const dist=cam?Math.hypot(p.x-cam.position.x,p.s+cam.position.z):Infinity;
      rec.dist=dist;
      rec.relevance=dist+(cam&&((p.x-cam.position.x)*viewDir.x+(-p.s-cam.position.z)*viewDir.z)<-1?45:0);
      if(active&&dist<55&&p.action!=='inside'&&models.has(rec.kind))eligible.push(rec);
    }
    eligible.sort((a,b)=>a.relevance-b.relevance);
    const constrained=typeof shadowRes==='number'&&shadowRes<=512;
    const visible=new Set(eligible.slice(0,typeof touchDevice!=='undefined'&&touchDevice?9:12));
    // Follow the existing slow-frame quality signal; keep all nearby
    // visible people but use one shared high mesh instead of two if
    // the phone has already lowered its shadow-resolution tier.
    for(const rec of people){
      if(visible.has(rec)&&!rec.node){
        const hero=rec.variant<2&&originals?.has(rec.kind);
        rec.node=makePerson(rec,hero,originals);
        if(hero&&rec.node)peopleArt.rigFace(rec.node.model,rec.kind,rec.variant);
      }
      const n=rec.node;if(!n)continue;
      n.g.visible=visible.has(rec);if(!n.g.visible){n.lastX=n.lastS=null;continue;}
      const p=rec.pose;
      // Added visitors are decorative and never trigger penalties or block
      // the car. Hide rather than overlap a parked vehicle on the footway.
      const avoid=typeof pushOutOfCar==='function'?pushOutOfCar(p.x,p.s,state,1.38,2.85):{pushed:false};
      if(avoid.pushed){n.g.visible=false;n.lastX=n.lastS=null;continue;}
      n.g.position.set(p.x,.163,-p.s);
      if(n.lastX===null){n.heading=p.heading;n.lastX=p.x;n.lastS=p.s;}
      const d=Math.hypot(n.lastX-p.x,n.lastS-p.s);
      n.lastX=p.x;n.lastS=p.s;
      if(d<2&&p.moving)n.phase+=d/(.91*rec.h/1.70);
      const da=Math.atan2(Math.sin(p.heading-n.heading),Math.cos(p.heading-n.heading));
      n.heading+=clamp(da,-.13,.13);n.g.rotation.y=n.heading;
      if(n.mixer&&n.clip){

        // Walk clip phase follows world displacement (rather than time).
        // While paused, step smoothly toward the closest planted-foot pose.
        if(!p.moving){const ideal=Math.round(n.phase*2)/2;n.phase+=(ideal-n.phase)*.14;}
        n.mixer.setTime(((n.phase%1+1)%1)*n.clip.duration);
        if(!p.moving){
          const wave=Math.sin(time*.9+rec.offset);
          if(n.head){n.head.rotateY(.15*wave);n.head.rotateX(p.action==='window'||p.action==='browse'?.11:0);}
          // Small, anatomically bounded gestures layered over a planted
          // walking pose: look at shop window, turn to a partner, lift
          // forearm for phone/photo. No translating static figures.
          if(n.spine&&['browse','window','photograph','pair'].includes(p.action))n.spine.rotateY(.08*wave);
          if(n.arm&&n.forearm&&p.action==='photograph'){n.arm.rotateX(-.22);n.forearm.rotateX(-.36);}
          if(n.forearm&&p.action==='pair')n.forearm.rotateX(.15*wave);
        }
      }
      if(n.detail)stats.nearRigs++;
      stats.walkers++;stats.behaviors[p.action]=(stats.behaviors[p.action]||0)+1;
    }
    updatePortraits(active,cam);
    stats.total=stats.walkers+stats.portraitVisitors;stats.ready=models.size===3&&!!portraitMap;
  }
  return {update,stats,people,preloadShared:load,sharedRig:(kind)=>models.get(kind),sharedPortraitMaterial:()=>portraitMaterial,cloneWalker:(rec)=>makePerson({h:1.7,w:1,variant:0,offset:0,...rec},false,null)};
})();
