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
  let ground=null,groundPromise=null,started=false,road=null,groundRetryAfter=0,groundAttempts=0;
  let facadeAtlas=null,facadeAtlasPromise=null,facadeMat=null,leafAtlas=null,leafMat=null;
  let photoAtlas2=null,photoMat2=null;
  let skylineTexture=null,skylineOriginal=null,skylineMaps=null,skylineOn=false;
  let coach=null,coachLights=null,coachVisible=false;
  let pilotBusStop=null,detailStreet=null;
  const visitorMaps=new Map(),visitorNodes=[];
  const extraVisitors=[
    // Shop observers stand outside the existing walking line x=+/-6.48,
    // on the sidewalk, not in the playable road/collision path.
    {kind:'kimono',x:-7.10,z:-182.4,h:1.63,heading:.30},
    {kind:'casual',x:7.0,z:-188.0,h:1.75,heading:-.30},
    {kind:'kimono',x:7.12,z:-205.2,h:1.63,heading:1.6}
  ];
  function registerBusStop(old,x,z,ry,name){pilotBusStop={old,x,z,ry,name};}
  function buildCoach(){
    const asset=loaded.get('green-coachwork');if(!asset||coach)return;
    const node=asset.scene.clone(true);coach=new T.Group();coach.name='R46 fitted green coachwork';coach.add(node);const bodyMaterials=[];
    // GLB geometry was converted to original 4.94 m body length, matched
    // wheelbase, ground and orientation. The baked-in tyres have been
    // removed; real existing steering hubs stay attached to the player.
    node.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      o.castShadow=!m.transparent;o.receiveShadow=true;
      if(m.name==='green_coachwork'){
        // The authored ORM atlas has near-zero metallic paint on this
        // primitive and dark roughness; its G/B multiply scalar controls
        // to near-mirror dielectric. Use measured scalar values on the
        // actual green paint only. Keep color/door panel and normal atlas;
        // trim/glass keep their own materials. Two texture samples removed.
        m.roughnessMap=null;m.metalnessMap=null;m.envMapIntensity=1.28;m.envMap=environment;
        m.needsUpdate=true;registerEnvMat(m);bodyMaterials.push(m);
      }else if(m.name==='rear_and_side_glazing'){
        m.envMapIntensity=1.34;m.envMap=environment;m.color.setHex(0x152b38);m.opacity=1;m.transparent=false;m.depthWrite=true;m.roughness=.095;m.metalness=.18;if('clearcoat' in m){m.clearcoat=.72;m.clearcoatRoughness=.075;}registerEnvMat(m);
      }
    });
    coachGlassR9.add(coach);
    // The rear and front trim are fitted to the original shell. Existing
    // light and fog projection controllers remain authoritative.
    const finish=r46Coach.build(coach,bodyMaterials);
    box(coach,0x171f1c,0,.58,2.474,.50,.214,.016);
    const playerPlate=r98VehicleFinish.plate('京都 330|み 08-16');
    plane(coach,playerPlate,0,.58,2.485,.454,.197);
    box(coach,0x171f1c,0,.36,-2.462,.48,.182,.018);
    plane(coach,playerPlate,0,.36,-2.476,.444,.170,PI);
    box(coach,unlit(0xfff3cf),0,.672,2.486,.13,.012,.012);
    disk(coach,silver,0,.981,2.482,.038,.009,24);
    disk(coach,0x173d31,0,.981,2.488,.027,.008,20);
    coachLights={finish,originalParents:[...new Set(player.brake.slice(0,4).map(m=>m.parent))]};
    player.shell.add(coach);coach.visible=false;coach.updateWorldMatrix(true,true);
  }
  function updateCoach(enabled){
    if(enabled&&!requested.has('green-coachwork'))model('green-coachwork');
    if(enabled&&!coach&&loaded.has('green-coachwork'))buildCoach();
    const show=!!(enabled&&external&&coach);
    // Always restore the original body when switching to standard or the
    // physical right-hand-drive cockpit. The render loop reassigns cloak
    // visibility, so override only our exterior-art state here.
    if(coach){
      coach.visible=show;player.skin.visible=!show;player.trim.visible=!show;player.cloak.visible=external&&!show;
      for(const g of coachLights.originalParents)g.visible=!show;
      if(player.brake[4])player.brake[4].visible=!show;
      if(show){
        r46Coach.update(coachLights.finish,trafficDriverState());
      }
    }
    if(show!==coachVisible){renderer.shadowMap.needsUpdate=true;coachVisible=show;}
    state.coachwork=show;state.coach46=show?r46Coach.stats:null;
  }
  function makeVisitor(rec){
    const map=visitorMaps.get(rec.kind);if(!map)return;
    const group=new T.Group();
    const ratio=1; // four square cutout cells; the visible figure is narrow
    const mat=new T.MeshStandardMaterial({map,alphaTest:.37,side:T.DoubleSide,roughness:.94,
      metalness:0,envMapIntensity:.04,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.10});
    const geometry=new T.PlaneGeometry(rec.h*ratio,rec.h),m=new T.Mesh(geometry,mat);
    m.position.y=rec.h*.5;m.castShadow=true;m.receiveShadow=false;group.add(m);
    // Small physical contact shadow at actual feet, not part of the image.
    shadow(group,0,0,.63,.42,.019);
    group.position.set(rec.x,.16,rec.z);group.visible=false;scene.add(group);group.updateWorldMatrix(true,true);
    return {group,m,baseUV:geometry.attributes.uv.array.slice(),angleIndex:-1};
  }
  function updateVisitors(active,cam){
    let count=0;
    for(let i=0;i<extraVisitors.length;i++){
      const rec=extraVisitors[i],dist=Math.hypot(rec.x-cam.position.x,rec.z-cam.position.z);
      if(active&&!visitorNodes[i]&&dist<40&&visitorMaps.has(rec.kind))visitorNodes[i]=makeVisitor(rec);
      const n=visitorNodes[i];if(!n)continue;
      const show=!!(active&&dist>4.5&&dist<38);n.group.visible=show;
      if(!show)continue;
      // Directional photographic impostors are static onlookers, never
      // substituted for animated walking NPCs. Select their matching view
      // by camera angle and turn the alpha plane toward the active camera.
      count++;const angle=Math.atan2(cam.position.x-rec.x,cam.position.z-rec.z);
      n.m.rotation.y=angle;
      const raw=(angle-rec.heading)/(PI/2);
      let idx=((Math.round(raw)%4)+4)%4;
      // +90 sees the subject from their right, whose nose points left in
      // a frontal photograph. The source right-facing profile is index 1,
      // so use index 3 for the +90 camera side.
      if(idx===1)idx=3;else if(idx===3)idx=1;
      if(idx!==n.angleIndex){
        let uv=n.m.geometry.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setXY(j,(idx%2+.004+.992*n.baseUV[j*2])*.5,(idx<2?.5:0)+.002+.496*n.baseUV[j*2+1]);
        uv.needsUpdate=true;n.angleIndex=idx;renderer.shadowMap.needsUpdate=true;
      }
      n.group.updateWorldMatrix(true,true);
    }
    state.photoVisitors=count;
  }
  function updateSkyline(active){
    if(skylineTexture&&!skylineMaps){
      skylineOriginal=skylineMats.map(m=>m.map);skylineMaps=skylineMats.map((m,i)=>{
        const t=skylineTexture.clone(),id=[3,0,1,2,1][i];t.repeat.set(.495,.495);
        t.offset.set((id%2)*.5+.0025,(id<2?.5:0)+.0025);t.needsUpdate=true;return t;
      });
    }
    const show=!!(active&&skylineMaps);
    if(show!==skylineOn){skylineMats.forEach((m,i)=>{m.map=show?skylineMaps[i]:skylineOriginal[i];m.needsUpdate=true;});skylineOn=show;}
    state.skylinePhoto=show;
  }
  function buildStreetDetail(){
    const g=new T.Group();scene.add(g);
    if(pilotBusStop){
      const rec=pilotBusStop,stop=group(g,rec.x,.16,rec.z,rec.ry);
      const metal=new T.MeshStandardMaterial({color:0xa3a9a6,metalness:.67,roughness:.39,envMapIntensity:.35});
      const enamel=new T.MeshStandardMaterial({color:0x1c4870,roughness:.25,metalness:.12});
      // Slim galvanised pole, realistic enamel blade, backup route/timetable
      // casing; dimensions and placement match the original stop.
      rod(stop,metal,[0,0,0],[0,2.38,0],.029,.029,14);
      rod(stop,0x777872,[0,0,0],[0,.08,0],.115,.087,18);
      disk(stop,enamel,0,2.40,0,.279,.034,64);
      ring(stop,0xe2e4db,0,2.4,.021,.253,.009,0,0,50);
      const signMat=label('京都市バス','#1c4870','#f7f5e8',320,100,40,'sans-serif');
      plane(stop,signMat,0,2.4,.024,.46,.142);
      box(stop,metal,0,1.55,0,.345,.59,.041);
      const timetable=canvas(320,520,(a,w,h)=>{
        a.fillStyle='#f4f2e8';a.fillRect(0,0,w,h);
        a.fillStyle='#234969';a.fillRect(0,0,w,98);
        a.fillStyle='#fff9e6';a.font='bold 30px sans-serif';a.textAlign='center';a.fillText(rec.name,w/2,40);a.font='22px sans-serif';a.fillText('市バス　のりば',w/2,76);
        a.textAlign='left';a.fillStyle='#39444b';a.font='20px sans-serif';
        for(let i=0;i<11;i++){
          a.fillStyle=i%2?'#dedfd9':'#eeeeea';a.fillRect(12,110+i*34,w-24,31);
          a.fillStyle='#21333c';a.fillText(['3','12','31','46','201','203'][i%6],23,132+i*34);
          a.fillStyle='#6b716e';a.fillRect(82,120+i*34,206,2);a.fillRect(82,127+i*34,170,2);
        }
        a.fillStyle='#314653';a.font='18px sans-serif';a.fillText('ご案内',16,511);
      });
      plane(stop,new T.MeshStandardMaterial({map:texture(timetable),color:0xffffff,roughness:.74,metalness:0}),0,1.55,.027,.325,.565);
    }
    // Narrow cast-iron street manholes and a strip of actual curbside
    // tactile pavers add relief without changing any collision or road lines.
    const iron=new T.MeshStandardMaterial({color:0x555952,metalness:.64,roughness:.61,envMapIntensity:.28});
    for(const [x,z] of [[-3.45,-173.8],[3.1,-187.1],[-2.2,-203.5]]){
      const cover=group(g,x,.035,z);rod(cover,iron,[0,0,0],[0,.018,0],.30,.30,38);
      ring(cover,0x3a3d3a,0,.024,0,.274,.009,-PI/2,0,36);
      ring(cover,0x666861,0,.023,0,.207,.005,-PI/2,0,28);
      for(let j=-3;j<=3;j++){box(cover,0x333934,j*.063,.022,0,.015,.006,.37);}
    }
    // Small set of low relief pavers behind bus stop, not vehicle roadway.
    const tactile=new T.MeshStandardMaterial({color:0xb99b3d,roughness:.87,metalness:0});
    for(let j=0;j<5;j++){
      const z=-175.35-j*.31;
      box(g,tactile,-5.63,.165,z,.28,.018,.28);
      for(let r=0;r<3;r++)for(let c=0;c<3;c++)rod(g,tactile,[-5.72+c*.09,.176,z-.09+r*.09],[-5.72+c*.09,.19,z-.09+r*.09],.014,.013,8);
    }
    bake(g);for(const m of g.children){m.castShadow=true;m.receiveShadow=true;}
    g.visible=false;g.updateWorldMatrix(true,true);detailStreet=g;
  }
  function updateStreetDetail(active){
    if(active&&!detailStreet)buildStreetDetail();
    if(detailStreet){detailStreet.visible=!!active;if(pilotBusStop)pilotBusStop.old.visible=!active;}
    state.streetDetail=!!(detailStreet&&active);
  }
  const highActorKeys=new Set(['man-rig','woman-rig']);
  const PHOTO_CENTRES=[.43,.51,.40,.53];
  
  function photoTextures(){
    if(facadeAtlasPromise)return;
    facadeAtlasPromise=new T.TextureLoader().loadAsync('./machiya.webp?v=2').then(t=>{
      t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      facadeAtlas=t;
      facadeMat=new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.12,
        roughness:.87,metalness:0,envMapIntensity:.13,side:T.DoubleSide});

    }).catch(e=>{console.warn('Photo elevation fallback',e);loadErrors++});
    // New atlas contains four distinct generated, photorealistically lit
    // Gion elevations. Alternate with the prior artwork by building bay.
    tex('shop-photo-v2.webp').then(t=>{
      photoAtlas2=t;
      photoMat2=new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.095,
        roughness:.83,metalness:0,envMapIntensity:.13,side:T.DoubleSide});
    }).catch(e=>{console.warn('Gion v2 elevation fallback',e);loadErrors++});
    tex('maple-photo.webp').then(t=>{
      leafAtlas=t;
      leafMat=new T.MeshStandardMaterial({map:t,alphaTest:.42,side:T.DoubleSide,
        roughness:.9,metalness:0,envMapIntensity:.04,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.10});
    }).catch(e=>{console.warn('Maple photo fallback',e);loadErrors++});
    tex('skyline-photo.webp').then(t=>{skylineTexture=t;}).catch(e=>{console.warn('Skyline photo fallback',e);loadErrors++});
    for(const kind of ['kimono','casual'])tex('visitor-'+kind+'.webp').then(t=>visitorMaps.set(kind,t)).catch(e=>{console.warn('Visitor photo fallback',kind,e);loadErrors++});
  }
  // The photoreal generated storefront is divided into genuine, separately
  // projecting 3D wall, recessed glazing, tile eaves and hanging curtain.
  // The original GLB supplies the tactile roof, return walls and back.
  function photoElevation(rec,target,far=false){
    if(!facadeAtlas)return false;
    const w=rec.w-.20, h=HEIGHT[rec.variant]*.82, z=.58;
    const art=rec.variant%4, newArt=!!photoMat2&&(Math.round(-rec.z/7.79)+Number(rec.x>0))%2===0;
    const mat=newArt?photoMat2:facadeMat;
    function patch(x0,x1,v0,v1,z0,z1,reflect=false){
      const m=grid(target,mat,1,1,(u,v)=>[(mix(x0,x1,u)-.5)*w,.06+mix(v0,v1,v)*h,mix(z0,z1,v)]);
      let uv=m.geometry.attributes.uv;
      for(let i=0;i<uv.count;i++){
        const u=mix(x0,x1,uv.getX(i)),v=mix(v0,v1,uv.getY(i));
        uv.setXY(i,(art%2+.002+.996*u)*.5,(art<2?.5:0)+.001+.498*v);
      }
      uv.needsUpdate=true;m.receiveShadow=true;m.castShadow=!far;return m;
    }
    if(far){
      patch(0,1,0,1,z,z);
      const rh=newArt?[.55,.54,1,.61][art]:.61;
      if(rh<.95)cinematicArt.addUpper(target,0,.06+(rh+1)*h*.5,z+.018,w-.10,(1-rh)*h-.02,rec.idx);
      return newArt?'v2':'v1';
    }
    const jamb=.075, bay=PHOTO_CENTRES[art];
    // Upper-story wall and separate cornice; middle tiled eave extends
    // 64 cm forward, front edge lower than wall edge just as a real roof.
    const roofLow=newArt?[.47,.46,.76,.55][art]:.52;
    const roofHigh=newArt?[.55,.54,1,.61][art]:.61;
    const cloth=newArt?[.24,.28,.41,.40][art]:.40;
    const clothTop=newArt?[.44,.44,.54,.51][art]:.51;
    if(roofHigh<1){patch(0,1,roofHigh,1,z,z);cinematicArt.addUpper(target,0,.06+(roofHigh+1)*h*.5,z+.018,w-.10,(1-roofHigh)*h-.02,rec.idx);}
    patch(0,1,roofLow,roofHigh,z+.62,z+.04);
    patch(0,1,clothTop,roofLow,z+.30,z+.34);
    patch(0,1,cloth,clothTop,z+.12,z+.12);
    // Lower shop front is recessed, leaving a visible deep reveal at the
    // masonry edges. The fabric strip and glazed merchandise bays differ
    // in depth, not a single photograph pasted over the whole model.
    patch(0,jamb,0,cloth,z+.04,z+.04);
    patch(1-jamb,1,0,cloth,z+.04,z+.04);
    patch(jamb,bay,0,cloth,z-.11,z-.11);
    patch(bay,1-jamb,0,cloth,z-.11,z-.11);
    const timber=new T.MeshStandardMaterial({color:0x34271e,roughness:.93,envMapIntensity:.10});
    for(const u of [jamb,1-jamb]){
      let m=box(target,timber,(u-.5)*w,.06+.5*cloth*h,z-.01,.105,cloth*h,.38);m.castShadow=m.receiveShadow=true;
    }
    let rail=box(target,timber,0,.06+roofLow*h,z+.33,w,.075,.61);rail.castShadow=rail.receiveShadow=true;
    // Roof's painted tile image is a sloped plane above actual wooden
    // rafter thickness. No untextured 'toy' slab obscures the shop interior.
    let sill=box(target,timber,0,.09,z-.02,w,.16,.41);sill.receiveShadow=true;
    const glass=new T.MeshPhysicalMaterial({color:0xd4e1e5,opacity:.085,transparent:true,
      roughness:.18,metalness:.12,envMapIntensity:.9,depthWrite:false});
    // Subtle glass reflection applies only to window sections; the shop
    // image already contains interior merchandise and warm practical light.
    let gl=plane(target,glass,0,.06+.21*h,z-.078,w*.81,h*.28);gl.receiveShadow=true;
    return newArt?'v2':'v1';
  }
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
    loadGround();
    for(const k of SHOPS)bakeLoad(k);
    photoTextures();
  }
  function registerRoad(mesh,highUV){road={mesh,originalMat:mesh.material,originalUV:mesh.geometry,highUV,active:false};}
  function registerShop(parent,x,z,angle,w,idx){
    if(z>-161||z<-224||abs(x)>9)return;
    const variant=(Math.floor((-z-161)/7.79)+(x>0?2:0))%SHOPS.length;
    const rec={parent,x,z,angle,w,idx,variant,key:SHOPS[variant],active:null};
    shops.push(rec);gionShopLife.register?.(rec);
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
    const {target}=fit(asset,rec.w-.14,HEIGHT[rec.variant],DEPTH[rec.variant],facadeAtlas ? .32 : .95);
    const details=new T.Group();
    rec.nearPhoto=photoElevation(rec,details);
    if(rec.nearPhoto){bake(details);for(const m of details.children){m.castShadow=!m.material.transparent;m.receiveShadow=true;}target.add(details);}
    rec.nearRevision=photoAtlas2?2:1;
    // A modest emissive entry lamp and physical, double-sided shop sign,
    // independent of the baked and authored building texture.
    // The street-life layer has its own distinct projecting plaques.
    // Do not draw a generic second sign in front of R12 custom storefronts.
    gionShopLife.decorate(rec,target);
    rec.near=target;shopPosition(rec,target);
  }
  function buildFarShop(rec){
    const a=baked.get(rec.key);if(!a?.ready)return;
    const w=rec.w-.14,h=HEIGHT[rec.variant],d=DEPTH[rec.variant],z=.95;
    const g=new T.Group();
    // Front and both perpendicular sides, not a camera-facing panorama.
    // Roof and opaque core are intentionally cheap outside the near zone.
    const core=box(g,0x655d51,0,h*.46,z-d/2-.40,w*.88,h*.91,d*.88);
    core.castShadow=false;
    const roof=box(g,0x3e4140,0,h*.94,z-d/2,w*.92,h*.095,d*.96);
    roof.castShadow=false;
    if(!photoElevation(rec,g,true))plane(g,a.front,0,h/2,z,w,h);
    rec.farPhoto=!!facadeAtlas;rec.farRevision=photoAtlas2?2:1;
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
    const budget=typeof r97SceneBudget==='function'?r97SceneBudget():0;
    const near=dist<(budget>=1?(rec.active==='near'?24:19):(rec.active==='near'?32:27));
    // When the map completes after the meshes, replace only the visible
    // shop decoration. Existing collision and standard art remain intact.
    if(facadeAtlas&&rec.near&&(!rec.nearPhoto||photoAtlas2&&rec.nearRevision<2)){rec.parent.remove(rec.near);rec.near=null;rec.active=null;}
    if(facadeAtlas&&rec.far&&(!rec.farPhoto||photoAtlas2&&rec.farRevision<2)){rec.parent.remove(rec.far);rec.far=null;rec.active=null;}
    if(near&&!rec.near)buildNearShop(rec);
    if(!rec.far&&dist<80)buildFarShop(rec);
    // Per asset fail-open: the previous original stays until its replacement
    // is decoded and built. No black/empty shop during loading or on error.
    const use=near&&rec.near?'near':dist<76&&rec.far?'far':dist<40&&rec.near?'near':null;
    swap(rec,use);
  }
  function updateTree(rec,enabled,cam){
    const dist=Math.hypot(cam.position.x-rec.x,cam.position.z-rec.z);
    const springCherry=seasonR21.id==='spring'&&Math.abs(Math.round(rec.z/7.8))%3===0;
    const budget=typeof r97SceneBudget==='function'?r97SceneBudget():0;
    const show=enabled&&seasonR21.id!=='winter'&&!springCherry&&dist<(budget>=1?(rec.active?34:29):(rec.active?44:39))&&!!leafMat;
    if(leafMat)seasonR21.photoTree(leafMat,leafAtlas);
    if(leafMat&&rec.near&&!rec.leafPhoto){rec.parent.remove(rec.near);rec.near=null;rec.active=false;}
    if(show&&leafMat&&!rec.near){
      // Crossed, alpha-cut botanical cards above a physical trunk.
      // This reproduces hundreds of small leaf silhouettes with six
      // triangles rather than expensive per-leaf geometry. These
      // cards retain parallax and cast genuine leaf-shaped shadows.
      const g=new T.Group(),h=Math.min(5.6,rec.height),w=h*.82;
      for(const ang of [0,PI/3,2*PI/3]){
        const m=plane(g,leafMat,0,h/2,0,w,h,ang);
        m.castShadow=true;m.receiveShadow=false;
      }
      let trunk=rod(g,0x574130,[0,0,0],[0,h*.48,0],.09,.045,9);trunk.castShadow=true;trunk.receiveShadow=true;
      bake(g);for(const m of g.children){m.castShadow=true;m.receiveShadow=!m.material.alphaTest;}
      g.position.set(rec.x,.16,rec.z);g.visible=false;rec.parent.add(g);
      rec.near=g;rec.leafPhoto=true;g.updateWorldMatrix(true,true);
    }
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
    const budget=typeof r97SceneBudget==='function'?r97SceneBudget():0;
    const show=enabled&&root.visible&&dist<(budget>=2?(rec.active?16:13):(rec.active?24:19))&&loaded.has(rec.key)&&rec.key.endsWith('-rig');
    if(show&&highActorKeys.has(rec.key)&&dist<11&&!requested.has(rec.key+'-hi'))model(rec.key+'-hi');
    const detailKey=show&&dist<(rec.selected===rec.key+'-hi'?10:8)&&loaded.has(rec.key+'-hi')?rec.key+'-hi':rec.key;
    if(show&&rec.selected!==detailKey&&rec.node){
      // Keep the original scene object and animation phase across LOD;
      // do not alter collision, walking speed, orientation or AI.
      rec.node.visible=false;rec.node=null;
    }
    if(show&&!rec.node){
      if(!rec.nodes)rec.nodes=new Map();
      const previous=rec.nodes.get(detailKey);
      if(previous){Object.assign(rec,previous);rec.active=false;}
      else{
      const asset=loaded.get(detailKey),animated=rec.key.endsWith('-rig');
      const h=[1.73,1.65,1.66,1.79,1.69,1.7,1.62][rec.index];
      const {target,src}=fit(asset,0,h,0,null,animated);
      // glTF characters face +Z; original traffic heading faces -Z.
      target.rotation.y=PI;
      if(!rec.original)rec.original=root.children.slice();
      rec.node=target;root.add(target);target.updateWorldMatrix(true,true);
      if(animated){
        const clip=asset.animations.find(a=>/^walk$/i.test(a.name))||asset.animations.find(a=>/walk/i.test(a.name));
        if(clip){rec.mixer=new T.AnimationMixer(src);rec.action=rec.mixer.clipAction(clip);rec.action.play();rec.clip=clip;}
      }
      rec.nodes.set(detailKey,{node:rec.node,mixer:rec.mixer,action:rec.action,clip:rec.clip});
      }
      rec.selected=detailKey;rec.active=false;
    }
    if(rec.node&&show!==rec.active){
      for(const c of rec.original)c.visible=!show;
      rec.node.visible=!!show;rec.active=!!show;renderer.shadowMap.needsUpdate=true;
    }
    if(rec.active&&rec.mixer&&rec.clip){
      // R10: preserve the complete authored animated head/body rig.
      // The legacy detached head attachment reset scale on some rigs.
      // Advance in distance-based phase, not frame-rate or wall-clock time.
      const phase=((p.walkPhase/tau)%1+1)%1;
      rec.mixer.setTime(phase*rec.clip.duration);
    }
  }
  function loadGround(){
    if(groundPromise||groundAttempts>=3||performance.now()<groundRetryAfter)return;
    groundAttempts++;
    groundPromise=Promise.all([tex('road-color.jpg'),tex('road-normal.jpg',false),tex('road-rough.jpg',false)]).then(([color,normal,rough])=>{
      const g=new T.Group();g.visible=false;scene.add(g);
      function mat(w,len){
        const rep=t=>{let a=t.clone();a.wrapS=a.wrapT=T.RepeatWrapping;a.repeat.set(w/2.2,len/2.2);a.needsUpdate=true;return a;};
        return new T.MeshStandardMaterial({map:rep(color),normalMap:rep(normal),normalScale:new T.Vector2(.65,.65),roughnessMap:rep(rough),roughness:.91,
          envMapIntensity:.2});
      }
      const len=62.4,z=-192.2;
      if(road){road.highMat=mat(9.6,len);cinematicArt.registerSurface(road.highMat,'asphalt',9.6/3.25,len/3.25);if(!roadSurfaceMats.includes(road.highMat))roadSurfaceMats.push(road.highMat);}
      for(let d of [-1,1]){const m=mat(3.02,len);cinematicArt.registerSurface(m,'stone',3.02/1.9,len/1.9);floor(g,m,d*6.34,.156,z,3.02,len);}
      for(const o of g.children){o.receiveShadow=true;o.castShadow=false;}
      ground=g;g.updateWorldMatrix(true,true);
    }).catch(e=>{console.warn('Gion paving fallback',e);loadErrors++;groundPromise=null;groundRetryAfter=performance.now()+5000;});
  }
  function update(enabled,cam){
    if(!context)return;
    const enhanced=typeof qualityMode==='string'&&qualityMode!=='eco';
    peopleArt.update(enhanced,cam);
    state.routePeople=peopleArt.stats;
    const inApproach=cam&&cam.position.z<-50&&cam.position.z>-300&&abs(cam.position.x)<60;
    const active=enabled&&inApproach;
    // Fetch the lightweight life layer from the start of the bridge,
    // even though its own distance tests hide it until the street.
    const lifeActive=enhanced&&cam&&cam.position.z<30&&cam.position.z>-282&&abs(cam.position.x)<60;
    // Begin downloading from the river approach when high is selected.
    if(enabled&&cam&&cam.position.z<30&&cam.position.z>-300&&abs(cam.position.x)<60){preload();loadGround();}
    for(const rec of shops)updateShop(rec,active,cam);
    gionShopLife.update(lifeActive,cam);
    for(const rec of trees)updateTree(rec,active,cam);
    for(const rec of actors)updateActor(rec,active,cam);
    // The player is always close to the camera. Reuse the single fitted
    // high-quality shell in standard and high; eco/cockpit retain originals.
    updateCoach(enhanced);
    updateVisitors(false,cam); // R10: all three observers now live in gionCrowd
    gionCrowd.update(lifeActive,cam,loaded);
    state.crowd=gionCrowd.stats;
    updateSkyline(active);
    updateStreetDetail(active);
    if(ground){
      ground.visible=!!active;
      if(road?.highMat&&road.active!==!!active){
        road.mesh.material=active?road.highMat:road.originalMat;
        road.mesh.geometry=active?road.highUV:road.originalUV;
        road.active=!!active;
      }
      const wet=isRainR21();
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
    state.ground=!!ground?.visible;state.groundLoaded=!!ground;state.groundAttempts=groundAttempts;state.roadMaterialLoaded=!!road?.highMat;
    state.errors=loadErrors;
    state.closeHighActors=actors.filter(a=>a.active&&a.selected?.endsWith('-hi')).length;
    state.shopLife={...gionShopLife.state};
    state.photoTrees=trees.filter(t=>t.active&&t.leafPhoto).length;
    state.photoShops=shops.filter(s=>s.active==='near'&&s.nearPhoto||s.active==='far'&&s.farPhoto).length;
    for(const m of [facadeMat,photoMat2])if(m)m.emissiveIntensity=currentAtmos==='dusk'?.24:isRainR21()?.14:.095;
    const good=[...loaded.keys()].filter(k=>!k.endsWith('-hi')).length+[...baked.values()].filter(a=>a.ready).length+(ground?1:0)+(facadeAtlas?1:0)+(photoAtlas2?1:0)+(leafAtlas?1:0)+(skylineTexture?1:0)+visitorMaps.size;
    state.ready=(!enabled||good===23)&&gionCrowd.stats.ready&&gionShopLife.state.ready&&!!gionShopLife.state.r12AtlasReady;
    const badge=document.getElementById('gionPilotStatus');
    if(badge){
      const here=!!(cam&&cam.position.z<-135&&cam.position.z>-240&&abs(cam.position.x)<22);
      badge.hidden=!here;
      const tier=enabled?'高清':'标准';
      const msg=!enhanced?'流畅画质 · 切换标准或高清查看繁荣街景':state.ready?tier+'示范街 · 资源已就绪':loadErrors||gionCrowd.stats.errors||gionShopLife.state.errors?tier+'示范街 · 部分资源回退':tier+'示范街 · 加载中';
      if(here&&badge.textContent!==msg)badge.textContent=msg;
    }
  }
  return {registerRoad,registerShop,registerTree,registerActor,registerBusStop,handlesShop,handlesTree,update,state};
})();
