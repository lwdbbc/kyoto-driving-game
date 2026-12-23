'use strict';
// Gion 63 m art pilot. External CC0 mesh assets, distance-based baked
// facades, photographed PBR paving. Only the high tier swaps art. Existing
// driving paths, collision bounds, menus, physics and camera stay unchanged.
const gionPilot = (() => {
  const ROOT='./assets/gion/';
  const SHOPS=['machiya2','machiya','ramen','wood-house'];
  const HEIGHT=[6.8,6.6,4.9,5.8];
  const DEPTH=[8.6,8.0,6.9,8.0];
  const shops=[],trees=[],actors=[],loaded=new Map(),requested=new Map(),baked=new Map();
  let ground=null,groundPromise=null,started=false,road=null;
  let loadErrors=0;
  const state={nearShops:0,bakedShops:0,people:0,trees:0,ground:false,errors:0};
  function model(key){
    if(requested.has(key))return requested.get(key);
    const job=new T.GLTFLoader().loadAsync(ROOT+key+'.glb?v=1').then(a=>{
      if(!a.scene || !a.scene.children.length)throw Error('empty '+key);
      a.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      loaded.set(key,a);
      return a;
    }).catch(err=>{console.warn('Gion asset fallback:',key,err);loadErrors++;return null});
    requested.set(key,job);
    return job;
  }
  function tex(file,srgb=true){
    return new T.TextureLoader().loadAsync(ROOT+file+'?v=1').then(t=>{
      if(srgb)t.colorSpace=T.SRGBColorSpace;
      t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      return t;
    });
  }
  // Each baked facade is an orthographic view rendered offline from the
  // actual imported mesh. A second side view gives the building depth.
  function bakeLoad(key){
    if(baked.has(key))return;
    const entry={};baked.set(key,entry);
    Promise.all([tex(key+'-front.webp'),tex(key+'-side.webp')]).then(([front,side])=>{
      const material=map=>new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.2,toneMapped:false});
      entry.front=material(front);entry.side=material(side);entry.ready=true;
    }).catch(err=>{console.warn('Gion distance fallback:',key,err);loadErrors++});
  }
  function preload(){
    if(started||!context||!T.GLTFLoader)return;started=true;
    // Sequential mesh decoding avoids a burst of GPU allocations on iPhone.
    (async()=>{
      for(const key of [...SHOPS,'man-rig','woman-rig','kimono','geisha','business-rig','maple','red-maple']){
        await model(key);
      }
    })();
    for(const k of SHOPS)bakeLoad(k);
    loadGround();
  }
  function registerRoad(mesh,highUV){road={mesh,originalMat:mesh.material,originalUV:mesh.geometry,highUV,active:false};}
  function registerShop(parent,x,z,angle,w,idx){
    if(z>-161||z<-224||abs(x)>9)return;
    const variant=(Math.floor((-z-161)/7.79)+(x>0?2:0))%SHOPS.length;
    shops.push({parent,x,z,angle,w,idx,variant,key:SHOPS[variant],active:null});
  }
  function registerTree(parent,x,z,height){
    if(z>-161||z<-224||abs(x)>7)return;
    trees.push({parent,x,z,height,key:(Math.round(-z)%2===0?'maple':'red-maple'),active:false});
  }
  function registerActor(item,i){
    let key=item.stroll ? (i%3===0?'man-rig':i%3===1?'business-rig':'woman-rig') : (i===5?'geisha':'kimono');
    // Retain culturally distinctive dress on stationary shop visitors; use
    // actual rigged walks for moving visitors rather than sliding static scans.
    actors.push({item,key,index:i,active:false});
  }
  const shopParents=new Set();
  function handlesShop(parent){return shopParents.has(parent)||shops.some(s=>s.parent===parent)}
  function handlesTree(parent){return trees.some(s=>s.parent===parent)}
  function fit(asset,w,h,d,front,skinned=false){
    const target=new T.Group(), pivot=new T.Group();
    const src=skinned?T.cloneSkinned(asset.scene):asset.scene.clone(true);
    pivot.add(src);target.add(pivot);
    pivot.updateMatrixWorld(true);
    const b=new T.Box3().setFromObject(pivot),sz=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
    if(!Number.isFinite(sz.x)||sz.y<.001)throw Error('invalid asset bounds');
    const sy=h/sz.y,sx=w? w/sz.x:sy,sd=d?d/sz.z:sy;
    pivot.scale.set(sx,sy,sd);
    pivot.position.set(-c.x*sx,-b.min.y*sy,front==null?-c.z*sd:front-b.max.z*sd);
    return {target,src};
  }
  function originalMeshes(parent){
    // Each street segment was baked independently, so hiding this array
    // never removes the neighbouring building, road, collision or signage.
    return parent.children.filter(o=>o.isMesh||o.isSprite);
  }
  function swap(rec,mode){
    if(rec.active===mode)return;
    if(!rec.original)rec.original=originalMeshes(rec.parent);
    for(const o of rec.original)o.visible=!mode;
    if(rec.near)rec.near.visible=mode==='near';
    if(rec.far)rec.far.visible=mode==='far';
    rec.active=mode;
    renderer.shadowMap.needsUpdate=true;
  }
  function shopPosition(rec,node){
    node.position.set(rec.x,0,rec.z);node.rotation.y=rec.angle;
    node.visible=false;rec.parent.add(node);node.updateWorldMatrix(true,true);
  }
  const signCache=new Map();
  function sign(rec,root){
    // Legible Japanese signs on their own three-dimensional timber bracket.
    let mat=signCache.get(rec.idx);
    if(!mat){
      const title=businesses[rec.idx%businesses.length][1];
      mat=shopPlaque(title,'#f5dfb2','#382416',128,384,66,true);
      signCache.set(rec.idx,mat);
    }
    const x=rec.w*.35,y=rec.variant===2?2.48:2.92,z=1.02;
    box(root,0x49321f,x,y+.58,.38,.085,.085,1.4);
    box(root,0x46321e,x,y,z,.105,1.12,.46);
    plane(root,mat,x+.058,y,z,.44,1.06,PI/2);
    plane(root,mat,x-.058,y,z,.44,1.06,-PI/2);
  }
  function buildNearShop(rec){
    const asset=loaded.get(rec.key);if(!asset)return;
    const {target}=fit(asset,rec.w-.14,HEIGHT[rec.variant],DEPTH[rec.variant],.95);
    // A modest emissive entry lamp and physical, double-sided shop sign,
    // independent of the baked and authored building texture.
    sign(rec,target);
    rec.near=target;shopPosition(rec,target);
  }
  function buildFarShop(rec){
    const a=baked.get(rec.key);if(!a?.ready)return;
    const w=rec.w-.14,h=HEIGHT[rec.variant],d=DEPTH[rec.variant],z=.95;
    const g=new T.Group();
    // Front and both perpendicular sides, not a camera-facing panorama.
    // Roof and opaque core are intentionally cheap outside the near zone.
    const core=box(g,0x655d51,0,h*.46,z-d/2,w*.88,h*.91,d*.88);
    core.castShadow=false;
    const roof=box(g,0x3e4140,0,h*.94,z-d/2,w*.92,h*.095,d*.96);
    roof.castShadow=false;
    plane(g,a.front,0,h/2,z,w,h);
    plane(g,a.side,w/2,h/2,z-d/2,d,h,PI/2);
    plane(g,a.side,-w/2,h/2,z-d/2,d,h,-PI/2);
    plane(g,a.side,0,h/2,z-d,w,h,PI);
    // Far silhouettes should not create inaccurate dynamic shadows.
    for(const m of g.children){m.castShadow=false;m.receiveShadow=false}
    rec.far=g;shopPosition(rec,g);
  }
  function updateShop(rec,enabled,cam){
    if(!enabled){swap(rec,null);return}
    const dist=Math.hypot(cam.position.x-rec.x,cam.position.z-rec.z);
    const near=dist<(rec.active==='near'?31:25);
    if(near&&!rec.near)buildNearShop(rec);
    if(!rec.far&&dist<80)buildFarShop(rec);
    // Per asset fail-open: the previous original stays until its replacement
    // is decoded and built. No black/empty shop during loading or on error.
    const use=near&&rec.near?'near':dist<76&&rec.far?'far':dist<40&&rec.near?'near':null;
    swap(rec,use);
  }
  function updateTree(rec,enabled,cam){
    const dist=Math.hypot(cam.position.x-rec.x,cam.position.z-rec.z);
    const show=enabled&&dist<(rec.active?29:24)&&loaded.has(rec.key);
    if(show&&!rec.near){
      const {target}=fit(loaded.get(rec.key),3.9,Math.min(6.2,rec.height),3.6,null);
      rec.near=target;target.position.set(rec.x,.16,rec.z);target.rotation.y=rec.x>0?.5:1.8;
      target.visible=false;rec.parent.add(target);target.updateWorldMatrix(true,true);
    }
    if(!!show===!!rec.active)return;
    if(!rec.original)rec.original=originalMeshes(rec.parent).filter(o=>o!==rec.near);
    for(const o of rec.original)o.visible=!show;
    if(rec.near)rec.near.visible=!!show;
    rec.active=!!show;
    renderer.shadowMap.needsUpdate=true;
  }
  function updateActor(rec,enabled,cam){
    const p=rec.item,root=p.m.root;
    const dist=Math.hypot(root.position.x-cam.position.x,root.position.z-cam.position.z);
    const show=enabled&&root.visible&&dist<(rec.active?24:19)&&loaded.has(rec.key);
    if(show&&!rec.node){
      const asset=loaded.get(rec.key),animated=rec.key.endsWith('-rig');
      const h=[1.73,1.65,1.66,1.79,1.69,1.7,1.62][rec.index];
      const {target,src}=fit(asset,0,h,0,null,animated);
      // glTF characters face +Z; original traffic heading faces -Z.
      target.rotation.y=PI;
      rec.original=root.children.slice();
      rec.node=target;root.add(target);target.updateWorldMatrix(true,true);
      if(animated){
        const clip=asset.animations.find(a=>/^walk$/i.test(a.name))||asset.animations.find(a=>/walk/i.test(a.name));
        if(clip){rec.mixer=new T.AnimationMixer(src);rec.action=rec.mixer.clipAction(clip);rec.action.play();rec.clip=clip;}
      }
    }
    if(rec.node&&show!==rec.active){
      for(const c of rec.original)c.visible=!show;
      rec.node.visible=!!show;rec.active=!!show;renderer.shadowMap.needsUpdate=true;
    }
    if(rec.active&&rec.mixer&&rec.clip){
      // Advance in distance-based phase, not frame-rate or wall-clock time.
      const phase=((p.walkPhase/tau)%1+1)%1;
      rec.mixer.setTime(phase*rec.clip.duration);
    }
  }
  function loadGround(){
    if(groundPromise)return;
    groundPromise=Promise.all([tex('road-color.jpg'),tex('road-normal.jpg',false),tex('road-rough.jpg',false)]).then(([color,normal,rough])=>{
      const g=new T.Group();g.visible=false;scene.add(g);
      function mat(w,len){
        const rep=t=>{let a=t.clone();a.wrapS=a.wrapT=T.RepeatWrapping;a.repeat.set(w/2.2,len/2.2);a.needsUpdate=true;return a;};
        return new T.MeshStandardMaterial({map:rep(color),normalMap:rep(normal),normalScale:new T.Vector2(.65,.65),roughnessMap:rep(rough),roughness:.91,
          envMapIntensity:.2});
      }
      const len=62.4,z=-192.2;
      if(road)road.highMat=mat(9.6,len);
      for(let d of [-1,1])floor(g,mat(3.02,len),d*6.34,.156,z,3.02,len);
      for(const o of g.children){o.receiveShadow=true;o.castShadow=false;}
      ground=g;g.updateWorldMatrix(true,true);
    }).catch(e=>{console.warn('Gion paving fallback',e);loadErrors++});
  }
  function update(enabled,cam){
    if(!context)return;
    const active=enabled&&cam&&cam.position.z<-50&&cam.position.z>-300&&abs(cam.position.x)<60;
    // Begin downloading from the river approach when high is selected.
    if(enabled&&cam&&cam.position.z<30&&cam.position.z>-300&&abs(cam.position.x)<60)preload();
    for(const rec of shops)updateShop(rec,active,cam);
    for(const rec of trees)updateTree(rec,active,cam);
    for(const rec of actors)updateActor(rec,active,cam);
    if(ground){
      ground.visible=!!active;
      if(road?.highMat&&road.active!==!!active){
        road.mesh.material=active?road.highMat:road.originalMat;
        road.mesh.geometry=active?road.highUV:road.originalUV;
        road.active=!!active;
      }
      const wet=currentAtmos==='rain';
      const mats=ground.children.map(o=>o.material);
      if(road?.highMat)mats.push(road.highMat);
      for(const m of mats){
        m.roughness=wet?.32:.91;
        m.envMapIntensity=wet?.62:.2;
        m.color.setHex(wet?0xb8bec4:0xffffff);
      }
    }
    state.nearShops=shops.filter(s=>s.active==='near').length;
    state.bakedShops=shops.filter(s=>s.active==='far').length;
    state.people=actors.filter(s=>s.active).length;
    state.trees=trees.filter(s=>s.active).length;
    state.ground=!!ground?.visible;
    state.errors=loadErrors;
    const good=loaded.size+[...baked.values()].filter(a=>a.ready).length+(ground?1:0);
    state.ready=good===16;
    const badge=document.getElementById('gionPilotStatus');
    if(badge){
      const here=active&&cam.position.z<-135&&cam.position.z>-240;
      badge.hidden=!here;
      const msg=state.ready?'高清示范街 · 资源已就绪':loadErrors?'高清示范街 · 部分资源回退':'高清示范街 · 加载 '+good+'/16';
      if(here&&badge.textContent!==msg)badge.textContent=msg;
    }
  }
  return {registerRoad,registerShop,registerTree,registerActor,handlesShop,handlesTree,update,state};
})();
