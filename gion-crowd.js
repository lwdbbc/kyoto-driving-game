'use strict';
// High-mode-only life simulation for the 63m Gion sample. The original
// traffic and collision actors remain authoritative. Added visitors stay
// behind the curb, on independent paths with real skeletal gait cycles.
const gionCrowd=(()=>{
  const root='./assets/gion/', kinds=['man-rig','woman-rig','business-rig'];
  const models=new Map(), people=[], portraits=[];
  const stats={ready:false,errors:0,walkers:0,portraitVisitors:0,nearRigs:0,behaviors:{},total:0};
  let started=false,portraitMap=null,portraitMaterial=null;
  const clothesCache=new Map();
  const viewDir=new T.Vector3();
  const bounds=new T.Box3(), size=new T.Vector3(), center=new T.Vector3();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=a=>a*a*(3-2*a);
  const coord=(x,s,time,action='walk',face=null)=>({x,s,time,action,face});
  // Finite, continuous, closed routes. Sidewalk x=5.0..7.75; no new
  // persons cross the road. Paired routes use separate side-by-side lanes.
  const route=(side,s,lane,range,stop,offset=0)=>[
    coord(side*lane,s,0),
    coord(side*lane,s+range,range/.95,'stroll'),
    coord(side*6.89,s+range+(lane>6.3?1.5:.15),1.5,'browse'),
    coord(side*6.89,s+range+(lane>6.3?1.5:.15),stop,'window',-side*Math.PI/2),
    coord(side*lane,s+range,1.5,'leave'),
    coord(side*lane,s,range/.92,'stroll'),
    coord(side*lane,s,2.1,'pause',Math.PI),
  ];
  const seeds=[
    [-1,176,5.68,11,5.2,0,0,1.79,1.04],
    [-1,176.5,6.40,10.8,5.2,0,1,1.60,.96],
    [ 1,182,5.66,12,6.2,8,2,1.69,1.01],
    [ 1,183,6.42,12,6.2,8,0,1.72,.96],
    [-1,181,5.66,14,4.4,7,1,1.67,.93],
    [ 1,183,5.72,15,4.8,2,0,1.83,1.02],
    [-1,199,5.69,12,5.5,4,2,1.64,1.01],
    [ 1,201,5.73,13,5.4,10,1,1.58,1.03],
    [-1,207,6.46,11,4.8,8,0,1.72,1.09],
    [ 1,207,6.46,11,4.8,1,2,1.68,.92],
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
    people.push({side,path:route(side,s,lane,len,stop),offset,kind:kinds[kind],h,w,variant:i});
  }
  people.push({side:-1,path:entryRoute(-1,178.61),offset:.4,kind:kinds[1],h:1.65,w:1.02,variant:10});
  people.push({side:1,path:entryRoute(1,197.65),offset:4.5,kind:kinds[0],h:1.75,w:.98,variant:11});
  // Fictional photographic-look standing, browsing, phone photography and
  // waiting visitors in four directional poses. They do not slide along
  // sidewalks; the actual moving figures above use skinned meshes.
  const portraitData=[
    [-7.04,174.5,0,1.62,-Math.PI/2,'shopping'],
    [ 5.57,185.0,1,1.79,Math.PI/2,'photograph'],
    [-6.16,185.0,2,1.65,-Math.PI/2,'browse'],
    [ 6.56,192.3,3,1.71,Math.PI,'queue'],
    [ 6.56,193.35,0,1.61,Math.PI,'queue'],
    [-5.54,202.0,1,1.77,-Math.PI/2,'photograph'],
    [ 6.5,208.7,2,1.66,Math.PI/2,'shopping'],
    [-7.07,216.1,3,1.72,-Math.PI/2,'queue'],
  ];
  function load(){
    if(started||!context||!T.GLTFLoader)return;started=true;
    // Reuse three compact shared rig meshes; sequential decode avoids
    // simultaneously allocating multiple skeletons/textures on mobile.
    (async()=>{for(const k of kinds){
      try{const a=await new T.GLTFLoader().loadAsync(root+k+'-crowd.glb?v=1');models.set(k,a)}
      catch(e){stats.errors++;console.warn('crowd rig fallback',k,e)}
    }})();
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
    const style=[0,1,2,1,0,2,1,2,0,0,2,1][rec.variant]||0;if(style===0||!m.map?.image)return m;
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
    const head=model.getObjectByName('Head');
    const shadeMesh=shadow(g,0,0,.57*rec.w,.38,.009);shadeMesh.castShadow=false;
    g.visible=false;scene.add(g);
    return {g,model,mixer,clip,head,detail,phase:rec.offset*.65,heading:0,lastX:null,lastS:null,rest:null};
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
  function makePortrait(rec){
    const [x,s,row,h,heading]=rec,g=new T.Group(),geo=new T.PlaneGeometry(h*2/3,h);
    const m=new T.Mesh(geo,portraitMaterial);
    m.position.y=h/2;g.add(m);shadow(g,0,0,.59,.39,.009);
    g.position.set(x,.163,-s);g.visible=false;scene.add(g);
    return {g,m,geo,base:geo.attributes.uv.array.slice(),index:-1};
  }
  function updatePortraits(active,cam){
    let count=0;for(const [i,rec] of portraitData.entries()){
      const [x,s,row,h,heading,action]=rec,dist=cam?Math.hypot(x-cam.position.x,s+cam.position.z):Infinity;
      if(active&&portraitMap&&dist<39&&!portraits[i])portraits[i]=makePortrait(rec);
      const n=portraits[i];if(!n)continue;
      const show=active&&dist>1.8&&dist<38&&!(typeof pushOutOfCar==='function'&&pushOutOfCar(x,s,state,1.38,2.85).pushed);
      n.g.visible=!!show;if(!show)continue;count++;stats.behaviors[action]=(stats.behaviors[action]||0)+1;
      const ang=Math.atan2(cam.position.x-x,cam.position.z+s);
      n.m.rotation.y=ang;
      const idx=((Math.round((ang-heading)/(Math.PI/2))%4)+4)%4;
      if(n.index!==idx){const uv=n.geo.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setXY(j,(idx+.006+.988*n.base[j*2])/4,(3-row+.006+.988*n.base[j*2+1])/4);
        uv.needsUpdate=true;n.index=idx;
      }
    }stats.portraitVisitors=count;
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
      if(active&&dist<31&&p.action!=='inside'&&models.has(rec.kind))eligible.push(rec);
    }
    eligible.sort((a,b)=>a.relevance-b.relevance);
    const constrained=typeof shadowRes==='number'&&shadowRes<=512;
    const visible=new Set(eligible.slice(0,9));
    // Follow the existing slow-frame quality signal; keep all nearby
    // visible people but use one shared high mesh instead of two if
    // the phone has already lowered its shadow-resolution tier.
    const near=new Set(eligible.filter(r=>r.dist<(r.node?.detail?10:8)&&originals?.has(r.kind)).slice(0,constrained?1:2));
    for(const rec of people){
      if(visible.has(rec)&&(!rec.node||rec.node.detail!==near.has(rec))){
        const detail=near.has(rec),old=rec.node;
        if(!rec.nodes)rec.nodes=new Map();
        if(old)old.g.visible=false;
        if(!rec.nodes.has(detail))rec.nodes.set(detail,makePerson(rec,detail,originals));
        rec.node=rec.nodes.get(detail);
        if(old&&rec.node){rec.node.phase=old.phase;rec.node.heading=old.heading;rec.node.lastX=old.lastX;rec.node.lastS=old.lastS;}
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
        if(n.detail&&rec.dist<7)peopleArt.rigFace(n.model,rec.kind,rec.variant);
        // Walk clip phase follows world displacement (rather than time).
        // While paused, step smoothly toward the closest planted-foot pose.
        if(!p.moving){const ideal=Math.round(n.phase*2)/2;n.phase+=(ideal-n.phase)*.14;}
        n.mixer.setTime(((n.phase%1+1)%1)*n.clip.duration);
        if(n.head&&!p.moving)n.head.rotateY(.13*Math.sin(time*.8+rec.offset));
      }
      if(n.detail)stats.nearRigs++;
      stats.walkers++;stats.behaviors[p.action]=(stats.behaviors[p.action]||0)+1;
    }
    updatePortraits(active,cam);
    stats.total=stats.walkers+stats.portraitVisitors;stats.ready=models.size===3&&!!portraitMap;
  }
  return {update,stats,people};
})();
