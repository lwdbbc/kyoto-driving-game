'use strict';
// Route-wide close-range human portrait and patrol uniform art. The original
// procedural joints remain authoritative for every move, route, collision,
// look-at and enforcement animation. Fail open to the existing avatars.
const peopleArt=(()=>{
  const folder='./assets/people/',actors=[],loaded=new Map(),requested=new Set(),jobs=new Map(),completed=new Set();
  const keys=['east-asian-man-head','southeast-asian-man-head','east-asian-woman-head','southeast-asian-woman-head'];
  const bodyKey='policeman-in-light-blue-uniform';
  const stats={registered:0,policeRegistered:0,heads:0,policeHeads:0,policeBodies:0,policeReady:false,policePending:0,policeVisibleSwitches:0,errors:0};
  let policeGeometry=null,policeCutGeometry=null,policeMaterial=null,headFit=null;
  const point=new T.Vector3(),sphere=new T.Sphere(),frustum=new T.Frustum(),cameraMatrix=new T.Matrix4();
  function load(key){
    if(requested.has(key)||!T.GLTFLoader)return jobs.get(key);requested.add(key);
    const job=new T.GLTFLoader().loadAsync(folder+key+'.glb?v=1').then(a=>{
      a.scene.traverse(o=>{if(o.isMesh){
        o.castShadow=false;o.receiveShadow=true;
        const m=o.material;m.metalness=0;m.roughness=.82;m.envMapIntensity=.12;
        if(m.normalMap)m.normalScale.set(.65,.65);
      }});
      loaded.set(key,a);
    }).catch(e=>{stats.errors++;console.warn('People art fallback',key,e)}).finally(()=>completed.add(key));jobs.set(key,job);return job;
  }
  function register(rec){
    if(!context||rec.demo)return;
    rec.id=actors.length;rec.key=keys[rec.isPolice?rec.id%2:rec.style===1?2:rec.style===4?3:rec.style===2?1:rec.id%2];
    rec.neutral=new Map();
    rec.root.updateWorldMatrix(true,true);
    const boneNodes=[rec.pelvis,rec.upper,rec.head,...rec.limbs.flatMap(l=>[l.hip,l.knee,l.foot,l.shoulder,l.elbow])];
    for(const b of boneNodes)rec.neutral.set(b,{q:b.quaternion.clone(),p:b.position.clone()});
    if(rec.isPolice){
      rec.originalBody=[];rec.originalCap=rec.head.children.filter(o=>o!==rec.face);rec.legacyVisible=false;rec.padMeshes=[];if(rec.citationPad)rec.citationPad.traverse(o=>{if(o.isMesh)rec.padMeshes.push([o,o.visible]);});
      rec.pelvis.traverse(o=>{
        if(!o.isMesh)return;
        for(let p=o.parent;p&&p!==rec.pelvis;p=p.parent)if(p===rec.head||p===rec.citationPad)return;
        rec.originalBody.push(o);
      });
      stats.policeRegistered++;
    }
    stats.registered++;actors.push(rec);
  }
  function headFor(rec){
    const compact=!rec.isPolice&&typeof gionCrowd!=='undefined'?gionCrowd.compactHead?.(rec.key,rec.dist<10?'near':'lite',rec.id%6):null;
    const asset=loaded.get(rec.key);if(!compact&&!asset)return null;
    const obj=compact||asset.scene.clone(true),orient=new T.Group();
    const b=new T.Box3().setFromObject(obj),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
    if(size.y<.001)return null;
    const variant=rec.isPolice?(rec.id%3-1)*.025:[-.065,.04,-.025,.075,-.045,.015,.055,-.005][rec.id%8];
    const h=rec.isPolice?.285:rec.style===4?.295:.30;
    const s=h/size.y;
    // Authored asset forward +Z; original animated head forward -Z.
    // Center and fit complete real head+neck instead of a flat face card.
    const depth=rec.isPolice?1:[.96,1.04,1.02,.94,1.055,.985][rec.id%6];
    obj.scale.set(s*(1+variant),s,s*depth);
    obj.position.set(-center.x*s*(1+variant),-.045-b.min.y*s,-center.z*s*depth);
    if(!rec.isPolice&&!compact){
      const tint=[0xfff5ec,0xf4e1d1,0xe8cebf,0xffedda,0xf1dccb,0xe4cabb][rec.id%6];
      obj.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.multiply(new T.Color(tint));}});
    }
    orient.rotation.y=Math.PI;orient.add(obj);orient.userData.r98Compact=!!compact;
    rec.head.add(orient);orient.visible=false;orient.updateWorldMatrix(true,true);
    return orient;
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  // A single continuous full-body officer: retain the authored face,
  // neck, hat, uniform, hands and shoes as one mesh. No cut-and-paste head,
  // no mismatched head/body scales, no distance-dependent body swapping.
  function prepBody(){
    if(policeGeometry)return true;
    const a=loaded.get(bodyKey);if(!a)return false;
    let src=null;a.scene.traverse(o=>{if(o.isMesh&&!src)src=o});
    if(!src)return false;
    src.updateWorldMatrix(true,true);
    const geo=src.geometry.clone();geo.applyMatrix4(src.matrixWorld);
    geo.computeBoundingBox();const b=geo.boundingBox,scale=1.74/(b.max.y-b.min.y);
    const p=geo.attributes.position,n=geo.attributes.normal;
    for(let i=0;i<p.count;i++){
      p.setXYZ(i,-p.getX(i)*scale,(p.getY(i)-b.min.y)*scale,-p.getZ(i)*scale);
      if(n)n.setXYZ(i,-n.getX(i),n.getY(i),-n.getZ(i));
    }
    p.needsUpdate=true;if(n)n.needsUpdate=true;
    // 0 pelvis, 1 torso; each side is hip/knee/foot/shoulder/elbow;
    // 12 head: blended collar, rigid cheeks/ears and rigid cap.
    const ids=[],weights=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),ax=Math.abs(x),side=x<0?2:7;
      const mix=new Map();const add=(k,w)=>{if(w>0.0001)mix.set(k,(mix.get(k)||0)+w)};
      // Whole head weights, not independent features. At collar the head
      // blends into torso; shoulders never inherit head motion.
      const head=smooth(1.395,1.474,y)*(1-smooth(.10,.155,ax)*(1-smooth(1.49,1.55,y)));
      const arm=(1-head)*(y>.60?smooth(.185+clamp((1.27-y)*.12,0,.045),.225+clamp((1.27-y)*.12,0,.045),ax):0);
      const body=1-head-arm,leg=1-smooth(.82,1.00,y),torso=smooth(.88,1.04,y);
      const foot=1-smooth(.10,.22,y),knee=1-smooth(.43,.58,y);
      add(12,head);
      add(side+2,body*leg*foot);add(side+1,body*leg*(1-foot)*knee);add(side,body*leg*(1-foot)*(1-knee));
      add(0,body*(1-leg)*(1-torso));add(1,body*(1-leg)*torso);
      const elbow=1-smooth(1.03,1.20,y);add(side+3,arm*(1-elbow));add(side+4,arm*elbow);
      const sorted=[...mix.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);let sum=sorted.reduce((a,q)=>a+q[1],0)||1;
      for(let j=0;j<4;j++){ids.push(sorted[j]?.[0]??0);weights.push((sorted[j]?.[1]??0)/sum);}
    }
    // Derive a replacement face envelope from the SAME full-body
    // anatomy. Retain its exact hat, shoulders and neck collar. The
    // high-resolution head is permanently mounted to the head joint
    // before the first visible frame, not selected by range or quality.
    const frame=new T.Box3(),idx=geo.index?geo.index.array:Uint32Array.from({length:p.count},(_,j)=>j),keep=[];
    const uv=geo.attributes.uv,img=src.material.map?.image;let rgba=null,w=0,h=0;
    if(img&&uv){const c=document.createElement('canvas');c.width=w=img.width;c.height=h=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);rgba=ctx.getImageData(0,0,w,h).data;}
    function skin(j){
      if(!rgba)return true;
      const x=clamp(Math.floor(uv.getX(j)*w),0,w-1), y=clamp(Math.floor((src.material.map.flipY?1-uv.getY(j):uv.getY(j))*h),0,h-1),k=(x+y*w)*4;
      const r=rgba[k],g=rgba[k+1],b=rgba[k+2];return r>g+18&&g>b+7&&r>95;
    }
    for(let j=0;j<p.count;j++)if(p.getY(j)>1.43&&p.getY(j)<1.61&&Math.abs(p.getX(j))<.115)frame.expandByPoint(new T.Vector3(p.getX(j),p.getY(j),p.getZ(j)));
    for(let j=0;j<idx.length;j+=3){
      const v=[idx[j],idx[j+1],idx[j+2]],y=v.reduce((a,k)=>a+p.getY(k),0)/3,x=v.reduce((a,k)=>a+Math.abs(p.getX(k)),0)/3;
      const originalFace=y>1.422&&y<1.635&&x<.113;
      const originalCap=y>1.575&&v.filter(k=>!skin(k)).length>=2&&v.some(k=>p.getZ(k)<-.035);
      if(!originalFace||originalCap)keep.push(...v);
    }
    if(!frame.isEmpty()){
      const sz=frame.getSize(new T.Vector3()),cc=frame.getCenter(new T.Vector3());
      headFit={y:1.401,h:.267,x:clamp(sz.x,.147,.18),z:cc.z};
      policeCutGeometry=geo.clone();policeCutGeometry.setIndex(keep);
    }
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    geo.computeBoundingBox();geo.computeBoundingSphere();
    if(policeCutGeometry){policeCutGeometry.setAttribute('skinIndex',geo.attributes.skinIndex);policeCutGeometry.setAttribute('skinWeight',geo.attributes.skinWeight);policeCutGeometry.computeBoundingBox();policeCutGeometry.computeBoundingSphere();}
    policeGeometry=geo;policeMaterial=src.material.clone();
    policeMaterial.roughness=.84;policeMaterial.metalness=0;policeMaterial.envMapIntensity=.16;
    stats.policeReady=true;return true;
  }
  function makeBody(rec){
    if(!prepBody())return null;
    const faceAsset=loaded.get(keys[rec.id%2])||loaded.get(keys[0]);
    const detail=!!(faceAsset&&headFit&&policeCutGeometry);
    const skin=new T.SkinnedMesh(detail?policeCutGeometry:policeGeometry,policeMaterial);
    const bones=[],mapping=[];
    const add=(name,x,y,z,par,org,correct=0)=>{
      const b=new T.Bone();b.name=name;b.position.set(x,y,z);
      if(par>=0){const pos=bones[par].userData.origin;b.position.sub(pos);bones[par].add(b);}else skin.add(b);
      b.userData.origin=new T.Vector3(x,y,z);bones.push(b);
      mapping.push({b,org,correct});return bones.length-1;
    };
    add('pelvis',0,.92,0,-1,rec.pelvis);
    add('torso',0,1.0,0,0,rec.upper);
    for(const d of [-1,1]){
      const l=rec.limbs.find(l=>l.d===d);
      const hip=add('hip'+d,d*.106,.90,0,0,l.hip);
      const knee=add('knee'+d,d*.125,.465,0,hip,l.knee);
      add('shoe'+d,d*.126,.075,0,knee,l.foot);
      const sh=add('shoulder'+d,d*.205,1.36,0,1,l.shoulder,-d*.28);
      add('elbow'+d,d*.335,1.12,0,sh,l.elbow);
    }
    add('head',0,1.425,0,1,rec.head);
    if(detail){
      const obj=faceAsset.scene.clone(true),bb=new T.Box3().setFromObject(obj),sz=bb.getSize(new T.Vector3()),cc=bb.getCenter(new T.Vector3()),sy=headFit.h/sz.y;
      // Preserve an adult head-to-body relationship, with the source cap
      // still governing width; neck touches the same collar.
      const sx=clamp(headFit.x/sz.x,sy*.94,sy*1.10),orient=new T.Group();
      obj.scale.set(sx,sy,sy);obj.position.set(-cc.x*sx,-bb.min.y*sy,-cc.z*sy);
      orient.rotation.y=Math.PI;orient.position.set(0,headFit.y-1.425,headFit.z);
      orient.add(obj);bones[12].add(orient);
    }
    // One shared anatomy; subtle natural height variation, never anisotropic head scaling.
    skin.scale.setScalar([.98,1,1.015,1.025][rec.id%4]);
    skin.frustumCulled=false;skin.castShadow=false;skin.receiveShadow=true;
    rec.root.add(skin);skin.updateWorldMatrix(true,true);skin.bind(new T.Skeleton(bones));
    const duty=label('京 都 府 警','#213c5a','#eaf0ed',260,76,42,'sans-serif');
    plane(bones[1],duty,0,.305,.131,.24,.056);
    let pad=null;
    if(rec.citationPad){pad=rec.citationPad.clone(true);pad.position.set(.018,-.31,-.065);bones[6].add(pad);pad.visible=false;}
    skin.visible=false;return {skin,bones,mapping,pad,detail};
  }
  const correction=new T.Quaternion(),axis=new T.Vector3(0,0,1),inverse=new T.Quaternion();
  function poseBody(rec){
    const n=rec.body;
    for(const {b,org,correct} of n.mapping){
      const rest=rec.neutral.get(org);
      b.quaternion.copy(org.quaternion).multiply(inverse.copy(rest.q).invert());
      if(correct)b.quaternion.multiply(correction.setFromAxisAngle(axis,correct));
      if(org===rec.head)b.rotateY(.018*Math.sin((typeof state==='object'?state.time:0)*.72+rec.id));
      if(org===rec.upper&&Math.abs(rec.upper.rotation.x)<.012)b.rotateZ(.012*Math.sin((typeof state==='object'?state.time:0)*1.05+rec.id));
      if(org===rec.pelvis){b.position.copy(b.userData.origin).add(org.position).sub(rest.p);}
    }
    if(n.pad)n.pad.visible=!!rec.citationPad?.visible;
    n.skin.updateWorldMatrix(true,true);
  }
  function update(enabled,cam){
    if(!context||!cam)return;
    stats.heads=stats.policeHeads=stats.policeBodies=stats.policePending=0;
    // Load the one officer asset on the entry screen in every WebGL tier;
    // standard and high, and explicit eco, use the same uniform geometry.
    // Never gate the model on current distance or on citation animation.
    load(bodyKey);load(keys[0]);if(loaded.has(bodyKey)&&completed.has(keys[0])&&!policeGeometry)prepBody();
    if(stats.policeReady)load(keys[1]);
    cam.updateMatrixWorld(true);
    frustum.setFromProjectionMatrix(cameraMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const candidates=[];
    for(const rec of actors){
      rec.root.getWorldPosition(point);rec.dist=point.distanceTo(cam.position);
      let vis=rec.root.visible;
      for(let p=rec.root.parent;vis&&p;p=p.parent)vis=p.visible;
      // Officer roots are positioned by updatePatrol. Disregard the
      // uninitialized construction-at-origin state before the route starts.
      if(rec.isPolice){
        vis=vis&&Math.hypot(point.x,point.z)>1;
        sphere.center.copy(point);sphere.center.y+=.85;sphere.radius=1.20;
        const inView=vis&&frustum.intersectsSphere(sphere);
        if(!rec.body&&stats.policeReady&&vis&&rec.dist<65&&(!rec.legacyVisible||!state?.go)){
          rec.body=makeBody(rec);
        }
        // If a load was late, leave an already-visible original untouched
        // until it leaves the expanded camera frustum. Subsequent
        // appearances always use the same skin, including enforcement.
        if(!rec.body){rec.legacyVisible=inView;if(vis)stats.policePending++;}
        else{
          rec.body.skin.visible=!!vis;
          for(const o of rec.originalBody)o.visible=false;
          for(const o of rec.originalCap)o.visible=false;
          rec.face.visible=false;
          for(const [o] of rec.padMeshes)o.visible=false;
          if(vis){poseBody(rec);stats.policeBodies++;stats.policeHeads++;}
        }
        continue;
      }
      if(enabled&&vis&&stats.policeReady&&Math.hypot(point.x,point.z)>1&&rec.dist<30){
        if(typeof gionCrowd!=='undefined'&&!gionCrowd.compactReady?.())load(rec.key);
      }
      const compact=typeof gionCrowd!=='undefined'&&gionCrowd.compactReady?.();
      if(enabled&&vis&&rec.dist<(rec.newHead?.visible?23:20)&&(compact||loaded.has(rec.key)))candidates.push(rec);
    }
    candidates.sort((a,b)=>a.dist-b.dist);
    const constrained=typeof shadowRes==='number'&&shadowRes<=512;
    const shared=typeof gionCrowd!=='undefined'&&gionCrowd.compactReady?.();
    const near=new Set(candidates.slice(0,shared?(constrained?10:14):(constrained?4:6)));
    for(const rec of actors){
      if(rec.isPolice)continue;
      if(near.has(rec)&&!rec.newHead)rec.newHead=headFor(rec);
      const use=!!(rec.newHead&&near.has(rec));
      if(rec.newHead)rec.newHead.visible=use;
      rec.face.visible=!use;if(use)stats.heads++;
    }
  }
  // For existing detailed 3D walkers, replace the head geometry itself
  // with a proportion-matched head attached to its existing skinned bone.
  // Source bind-space geometry below the neck and all walk clips remain.
  function rigFace(model,kind,variant=0){
    if(!model||model.userData.realHead)return !!model?.userData.realHead;
    const key=keys[kind.includes('man-')&&!kind.includes('woman')?variant%2:2+variant%2];
    load(key);const asset=loaded.get(key);if(!asset)return false;
    let mesh=null;model.traverse(o=>{if(o.isSkinnedMesh&&!mesh)mesh=o;});
    const head=model.getObjectByName('Head');if(!mesh||!head)return false;
    const original=mesh.geometry,po=original.attributes.position;
    original.computeBoundingBox();const bb=original.boundingBox;
    const height=bb.max.y-bb.min.y;
    if(height<.5||height>3)return false;
    const cut=bb.max.y-height*.179;
    const box=new T.Box3();let count=0;
    for(let i=0;i<po.count;i++)if(po.getY(i)>cut){
      box.expandByPoint(new T.Vector3(po.getX(i),po.getY(i),po.getZ(i)));count++;
    }
    if(count<50||box.isEmpty())return false;
    const obj=asset.scene.clone(true),src=new T.Box3().setFromObject(obj);
    const ss=src.getSize(new T.Vector3()),cc=src.getCenter(new T.Vector3()),ts=box.getSize(new T.Vector3()),tc=box.getCenter(new T.Vector3());
    const sy=(ts.y+.043)/ss.y,sx=clamp(ts.x/ss.x,sy*.84,sy*1.12),sz=sy;
    obj.scale.set(sx,sy,sz);obj.position.set(tc.x-cc.x*sx,cut-.043-src.min.y*sy,tc.z-cc.z*sz);
    // Reset to bind pose before attaching, so the following walk mixer
    // applies the same rotations to both faces and body. The head mount
    // is in the original mesh coordinate system.
    mesh.pose();model.updateWorldMatrix(true,true);
    const mount=new T.Group();mount.add(obj);mesh.add(mount);mount.updateWorldMatrix(true,true);
    head.attach(mount);
    const geom=original.clone(),idx=geom.index?geom.index.array:Uint32Array.from({length:po.count},(_,i)=>i);
    const keep=[];for(let i=0;i<idx.length;i+=3){
      const v=[idx[i],idx[i+1],idx[i+2]];
      if(v.every(j=>po.getY(j)<cut))keep.push(...v);
    }
    geom.setIndex(keep);mesh.geometry=geom;model.userData.realHead=true;
    return true;
  }
  function preparePolice(){if(!context)return Promise.resolve(false);return Promise.all([load(bodyKey),load(keys[0])]).then(()=>prepBody());}
  return {register,update,stats,actors,rigFace,preparePolice};
})();
