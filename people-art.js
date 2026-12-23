'use strict';
// Route-wide close-range human portrait and patrol uniform art. The original
// procedural joints remain authoritative for every move, route, collision,
// look-at and enforcement animation. Fail open to the existing avatars.
const peopleArt=(()=>{
  const folder='./assets/people/',actors=[],loaded=new Map(),requested=new Set();
  const keys=['east-asian-man-head','southeast-asian-man-head','east-asian-woman-head','southeast-asian-woman-head'];
  const bodyKey='policeman-in-light-blue-uniform';
  const stats={registered:0,policeRegistered:0,heads:0,policeHeads:0,policeBodies:0,errors:0};
  let policeGeometry=null,policeMaterial=null,capGeometry=null;
  const point=new T.Vector3();
  function load(key){
    if(requested.has(key)||!T.GLTFLoader)return;requested.add(key);
    new T.GLTFLoader().loadAsync(folder+key+'.glb?v=1').then(a=>{
      a.scene.traverse(o=>{if(o.isMesh){
        o.castShadow=false;o.receiveShadow=true;
        const m=o.material;m.metalness=0;m.roughness=.82;m.envMapIntensity=.12;
        if(m.normalMap)m.normalScale.set(.65,.65);
      }});
      loaded.set(key,a);
    }).catch(e=>{stats.errors++;console.warn('People art fallback',key,e)});
  }
  function register(rec){
    if(!context||rec.demo)return;
    rec.id=actors.length;rec.key=keys[rec.isPolice?rec.id%2:rec.style===1?2:rec.style===4?3:rec.style===2?1:rec.id%2];
    rec.neutral=new Map();
    rec.root.updateWorldMatrix(true,true);
    const boneNodes=[rec.pelvis,rec.upper,...rec.limbs.flatMap(l=>[l.hip,l.knee,l.foot,l.shoulder,l.elbow])];
    for(const b of boneNodes)rec.neutral.set(b,{q:b.quaternion.clone(),p:b.position.clone()});
    if(rec.isPolice){
      rec.originalBody=[];rec.originalCap=rec.head.children.filter(o=>o!==rec.face);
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
    const asset=loaded.get(rec.key);if(!asset)return null;
    const obj=asset.scene.clone(true),orient=new T.Group();
    const b=new T.Box3().setFromObject(obj),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
    if(size.y<.001)return null;
    const variant=(rec.id%3-1)*.025;
    const h=rec.isPolice?.285:rec.style===4?.295:.30;
    const s=h/size.y;
    // Authored asset forward +Z; original animated head forward -Z.
    // Center and fit complete real head+neck instead of a flat face card.
    obj.scale.set(s*(1+variant),s,s);
    obj.position.set(-center.x*s*(1+variant),-.045-b.min.y*s,-center.z*s);
    orient.rotation.y=Math.PI;orient.add(obj);
    rec.head.add(orient);orient.visible=false;orient.updateWorldMatrix(true,true);
    return orient;
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  // Independent authored body with smooth, explicit skin weights in the
  // existing avatar coordinate frame. The original neck and peaked cap
  // remain separate. No animation is replaced by a static sliding figure.
  function prepBody(){
    if(policeGeometry)return true;
    const a=loaded.get(bodyKey);if(!a)return false;
    let src=null;a.scene.traverse(o=>{if(o.isMesh&&!src)src=o});
    if(!src)return false;
    src.updateWorldMatrix(true,true);
    const geo=src.geometry.clone();geo.applyMatrix4(src.matrixWorld);
    geo.computeBoundingBox();const b=geo.boundingBox,scale=1.76/(b.max.y-b.min.y);
    const p=geo.attributes.position,n=geo.attributes.normal;
    for(let i=0;i<p.count;i++){
      p.setXYZ(i,-p.getX(i)*scale,(p.getY(i)-b.min.y)*scale,-p.getZ(i)*scale);
      if(n)n.setXYZ(i,-n.getX(i),n.getY(i),-n.getZ(i));
    }
    p.needsUpdate=true;if(n)n.needsUpdate=true;
    // 0 pelvis, 1 torso; each side is hip/knee/foot/shoulder/elbow.
    const ids=[],weights=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),ax=Math.abs(x),side=x<0?2:7;
      const mix=new Map();const add=(k,w)=>{if(w>0.0001)mix.set(k,(mix.get(k)||0)+w)};
      const arm=y>.60?smooth(.185+clamp((1.27-y)*.12,0,.045),.225+clamp((1.27-y)*.12,0,.045),ax):0;
      const leg=1-smooth(.82,1.00,y),torso=smooth(.88,1.04,y);
      const foot=1-smooth(.10,.22,y),knee=1-smooth(.43,.58,y);
      add(side+2,(1-arm)*leg*foot);add(side+1,(1-arm)*leg*(1-foot)*knee);
      add(side,(1-arm)*leg*(1-foot)*(1-knee));
      add(0,(1-arm)*(1-leg)*(1-torso));add(1,(1-arm)*(1-leg)*torso);
      const elbow=1-smooth(1.03,1.20,y);add(side+3,arm*(1-elbow));add(side+4,arm*elbow);
      const sorted=[...mix.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);let sum=sorted.reduce((a,q)=>a+q[1],0)||1;
      for(let j=0;j<4;j++){ids.push(sorted[j]?.[0]??0);weights.push((sorted[j]?.[1]??0)/sum);}
    }
    const idx=geo.index?geo.index.array:Uint32Array.from({length:p.count},(_,i)=>i),tri=[];
    // Cut source head/cap above the collar; animate the independent heads
    // already attached to the original neck. Avoid drawing duplicate heads.
    for(let i=0;i<idx.length;i+=3){const v=[idx[i],idx[i+1],idx[i+2]];if(v.every(j=>p.getY(j)<1.46||(p.getY(j)<1.51&&Math.abs(p.getX(j))>.09)))tri.push(...v);}
    const cap=geo.clone(),capTriangles=[];
    let rgba=null,w=0,h=0;
    const img=src.material.map?.image;
    if(img){const c=document.createElement('canvas');c.width=w=img.width;c.height=h=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);rgba=ctx.getImageData(0,0,w,h).data;}
    const uv=geo.attributes.uv;
    function capColor(j){
      if(!rgba||!uv)return true;
      const x=clamp(Math.floor(uv.getX(j)*w),0,w-1), y=clamp(Math.floor((src.material.map.flipY?1-uv.getY(j):uv.getY(j))*h),0,h-1),i=(x+y*w)*4;
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
      return !(r>g+22&&g>b+9&&r>105);
    }
    for(let i=0;i<idx.length;i+=3){const v=[idx[i],idx[i+1],idx[i+2]];
      const yc=v.reduce((a,j)=>a+p.getY(j),0)/3;
      if(yc>1.635||(yc>1.575&&v.filter(capColor).length>=2&&v.some(j=>p.getZ(j)<-.035)))capTriangles.push(...v);
    }
    if(capTriangles.length>60){
      cap.setIndex(capTriangles);const cp=cap.attributes.position;
      let cb=new T.Box3();for(const j of capTriangles)cb.expandByPoint(new T.Vector3(cp.getX(j),cp.getY(j),cp.getZ(j)));
      const cs=cb.getSize(new T.Vector3()),cc=cb.getCenter(new T.Vector3());
      const sx=.225/cs.x,sy=.104/cs.y,sz=.242/cs.z;
      for(let j=0;j<cp.count;j++)cp.setXYZ(j,(cp.getX(j)-cc.x)*sx,.159+(cp.getY(j)-cb.min.y)*sy,(cp.getZ(j)-cc.z)*sz-.025);
      cp.needsUpdate=true;cap.boundingSphere=null;cap.boundingBox=null;capGeometry=cap;
    }
    geo.setIndex(tri);
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    geo.computeBoundingBox();geo.computeBoundingSphere();
    policeGeometry=geo;policeMaterial=src.material.clone();
    policeMaterial.roughness=.89;policeMaterial.metalness=0;policeMaterial.envMapIntensity=.14;
    return true;
  }
  function makeBody(rec){
    if(!prepBody())return null;
    const skin=new T.SkinnedMesh(policeGeometry,policeMaterial);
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
      const sh=add('shoulder'+d,d*.205,1.36,0,1,l.shoulder,-d*.22);
      add('elbow'+d,d*.335,1.12,0,sh,l.elbow);
    }
    skin.frustumCulled=false;skin.castShadow=false;skin.receiveShadow=true;
    rec.root.add(skin);skin.updateWorldMatrix(true,true);skin.bind(new T.Skeleton(bones));
    const duty=label('京 都 府 警','#213c5a','#eaf0ed',260,76,42,'sans-serif');
    plane(bones[1],duty,0,.305,.131,.24,.056);
    skin.visible=false;return {skin,bones,mapping};
  }
  const correction=new T.Quaternion(),axis=new T.Vector3(0,0,1),inverse=new T.Quaternion();
  function poseBody(rec){
    const n=rec.body;
    for(const {b,org,correct} of n.mapping){
      const rest=rec.neutral.get(org);
      b.quaternion.copy(org.quaternion).multiply(inverse.copy(rest.q).invert());
      if(correct)b.quaternion.multiply(correction.setFromAxisAngle(axis,correct));
      if(org===rec.pelvis){b.position.copy(b.userData.origin).add(org.position).sub(rest.p);}
    }
    n.skin.updateWorldMatrix(true,true);
  }
  function update(enabled,cam){
    if(!context||!cam)return;
    stats.heads=stats.policeHeads=stats.policeBodies=0;
    const candidates=[];
    for(const rec of actors){
      rec.root.getWorldPosition(point);rec.dist=point.distanceTo(cam.position);
      let vis=rec.root.visible;
      for(let p=rec.root.parent;vis&&p;p=p.parent)vis=p.visible;
      if(enabled&&vis&&rec.dist<30){load(rec.key);if(rec.isPolice)load(bodyKey);}
      if(enabled&&vis&&rec.dist<(rec.newHead?.visible?15:12)&&loaded.has(rec.key))candidates.push(rec);
    }
    candidates.sort((a,b)=>(a.dist-(a.isPolice?2:0))-(b.dist-(b.isPolice?2:0)));
    const constrained=typeof shadowRes==='number'&&shadowRes<=512;
    const near=new Set(candidates.slice(0,constrained?4:6));
    const bodyNear=new Set(candidates.filter(r=>r.isPolice&&r.dist<(r.body?.skin.visible?15:12)&&loaded.has(bodyKey)&&!r.citationPad?.visible).slice(0,constrained?2:3));
    for(const rec of actors){
      if(near.has(rec)&&!rec.newHead)rec.newHead=headFor(rec);
      const use=!!(rec.newHead&&near.has(rec));
      if(rec.newHead)rec.newHead.visible=use;
      rec.face.visible=!use;
      if(use){stats.heads++;if(rec.isPolice)stats.policeHeads++;}
      if(!rec.isPolice)continue;
      if(bodyNear.has(rec)&&!rec.body)rec.body=makeBody(rec);
      const body=!!(rec.body&&bodyNear.has(rec)&&use);
      if(rec.body)rec.body.skin.visible=body;
      for(const o of rec.originalBody)o.visible=!body;
      if(use&&!rec.cap&&loaded.has(bodyKey)&&prepBody()&&capGeometry){
        rec.cap=new T.Mesh(capGeometry,policeMaterial);rec.cap.castShadow=false;rec.cap.receiveShadow=true;rec.head.add(rec.cap);
      }
      const showCap=!!(use&&rec.cap);
      if(rec.cap)rec.cap.visible=showCap;
      for(const o of rec.originalCap)o.visible=!showCap;
      if(body){poseBody(rec);stats.policeBodies++;}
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
  return {register,update,stats,actors,rigFace};
})();
