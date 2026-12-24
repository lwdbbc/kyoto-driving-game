'use strict';
// R10: shared motion controller for real skinned pedestrians. All poses
// derive from the existing walk clip and rest skeleton, never from a moving
// flat picture. Constrain the added figures to the walkways; no traffic AI,
// steering, camera or collision authority is changed.
const crowdMotionR10=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
  const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
  const names=['Hips','Spine02','Spine01','Spine','neck','Head','LeftShoulder','RightShoulder','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'];
  const lower=['Hips','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'];
  const strides=new Map(),target=V(),from=V(),to=V(),rot=Q(),delta=Q(),a=V(),b=V();
  const stance=(x)=>x*x*(3-2*x);
  function capture(n){
    n.bones={};n.rest={};
    for(const k of names){const bone=n.model.getObjectByName(k);if(bone){n.bones[k]=bone;n.rest[k]={q:bone.quaternion.clone(),p:bone.position.clone()};}}
    n.g.updateMatrixWorld(true);
    const toes=[n.bones.LeftToeBase,n.bones.RightToeBase].filter(Boolean);
    n.footRest=toes.length?Math.min(...toes.map(o=>o.getWorldPosition(V()).y))-n.g.position.y:0;
    n.walkWeight=0;n.posePhase=0;n.ground=0;n.lastPoseTime=null;n.baseY=0;
    return n;
  }
  function stride(n,h,kind){
    const key=kind||'default';if(strides.has(key))return strides.get(key)*h;
    if(!n.mixer||!n.clip)return 1.08*h/1.7;
    const foot=n.bones.LeftToeBase||n.bones.LeftFoot;if(!foot)return 1.08*h/1.7;
    let lo=Infinity,hi=-Infinity;
    for(let i=0;i<20;i++){
      n.mixer.setTime(n.clip.duration*i/20);n.g.updateMatrixWorld(true);
      const p=n.g.worldToLocal(foot.getWorldPosition(V()));lo=Math.min(lo,p.z);hi=Math.max(hi,p.z);
    }
    // One supportive half-cycle carries the body over roughly the toe's
    // backward range. A full two-step cycle is twice that distance.
    const distance=clamp(2*(hi-lo),.78*h/1.7,1.5*h/1.7);strides.set(key,distance/h);
    for(const [k,r] of Object.entries(n.rest)){const bone=n.bones[k];bone.quaternion.copy(r.q);bone.position.copy(r.p);}
    n.g.updateMatrixWorld(true);return distance;
  }
  function aim(bone,child,world,weight){
    if(!bone||!child||!bone.parent||weight<.001)return;
    bone.parent.updateWorldMatrix(true,false);
    from.copy(child.position).normalize().applyQuaternion(bone.quaternion).normalize();
    to.copy(world);bone.parent.worldToLocal(to);to.sub(bone.position).normalize();
    if(from.lengthSq()<.1||to.lengthSq()<.1)return;
    delta.setFromUnitVectors(from,to);rot.copy(bone.quaternion).premultiply(delta);
    bone.quaternion.slerp(rot,clamp(weight,0,1));bone.updateWorldMatrix(false,true);
  }
  function prop(n,kind){
    if(n.props?.[kind])return n.props[kind];
    n.props??={};const g=new T.Group();g.visible=false;scene.add(g);
    const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.82,metalness:.02});
    if(kind==='phone'){
      const m=new T.Mesh(new T.BoxGeometry(.069,.138,.012),mat(0x1b2530));g.add(m);const screen=new T.Mesh(new T.BoxGeometry(.057,.122,.002),mat(0x657986));screen.position.z=.007;g.add(screen);
    }else if(kind==='umbrella'){
      const canopy=new T.Mesh(new T.ConeGeometry(.48,.24,12,1,true),new T.MeshStandardMaterial({color:n.variant%2?0x586778:0xb77c64,roughness:.9,side:T.DoubleSide}));canopy.position.y=.61;g.add(canopy);
      const shaft=new T.Mesh(new T.CylinderGeometry(.012,.012,.69,6),mat(0x3b3531));shaft.position.y=.34;g.add(shaft);
    }
    n.props[kind]=g;return g;
  }
  function hide(n){if(n?.props)for(const p of Object.values(n.props))p.visible=false;}
  function gest(n,action,time,w,partner){
    const bs=n.bones, h=n.h||1.7,s=h/1.7,phase=time*1.3+n.variant*.73,wave=Math.sin(phase),base=V();
    // Blend away the arm swing into actual shoulder/elbow gestures. World
    // targets are measured from the shoulder and transformed to local bones.
    const photo=action==='photograph',talk=['meet','pair','greet','shopping','browse'].includes(action),umb=action==='umbrella';
    for(const side of ['Left','Right']){
      const arm=bs[side+'Arm'],fore=bs[side+'ForeArm'],hand=bs[side+'Hand'];if(!arm||!fore||!hand)continue;
      n.g.updateMatrixWorld(true);arm.getWorldPosition(base);const local=n.g.worldToLocal(base.clone());const sign=local.x<0?-1:1;
      let elbow=[local.x+sign*.035*s,local.y-.22*s,local.z-.025*s];
      let wrist=[local.x+sign*.015*s,local.y-.44*s,local.z-.06*s];
      if(photo){elbow=[local.x+sign*.10*s,local.y-.19*s,local.z-.13*s];wrist=[sign*.035*s,local.y-.03*s,local.z-.32*s];}
      else if(umb&&side==='Right'){elbow=[local.x+sign*.055*s,local.y-.19*s,local.z-.13*s];wrist=[local.x+sign*.02*s,local.y+.025*s,local.z-.20*s];}
      else if(talk&&side==='Right'){elbow=[local.x+sign*.055*s,local.y-.20*s,local.z-.10*s];wrist=[local.x+sign*(.05+.045*wave)*s,local.y-(.21-.10*wave)*s,local.z-(.23+.05*wave)*s];}
      // The inner hands of a paired couple reach toward a shared point.
      const inner=partner&&Math.sign(n.g.worldToLocal(partner.clone()).x)===sign;
      if(inner){
        const pp=n.g.worldToLocal(partner.clone());elbow=[local.x+sign*.12*s,local.y-.21*s,local.z-.03*s];wrist=[clamp(pp.x,-.40,.40),pp.y,pp.z];
      }
      const wt=umb&&side==='Right'?Math.max(w,.90):inner?Math.max(w,.85):w;
      target.set(...elbow);n.g.localToWorld(target);aim(arm,fore,target,wt);
      target.set(...wrist);n.g.localToWorld(target);aim(fore,hand,target,wt);
    }
    hide(n);
    if((photo&&w>.45)||umb){
      const k=umb?'umbrella':'phone',p=prop(n,k),r=bs.RightHand;
      if(r){r.getWorldPosition(p.position);if(photo)p.position.y+=.015*s;p.rotation.set(0,n.g.rotation.y,0);p.visible=n.g.visible;}
    }
  }
  function pose(n,time,speed,action,phase,baseY,partner=null){
    if(!n.bones)capture(n);if(!n.mixer||!n.clip)return false;
    const dt=n.lastPoseTime===null||time<n.lastPoseTime||time-n.lastPoseTime>.5?.15:Math.max(0,time-n.lastPoseTime);
    n.lastPoseTime=time;n.baseY=baseY;
    n.walkWeight=lerp(n.walkWeight,stance(clamp(speed/.38,0,1)),Math.min(1,dt*8));
    const idle=1-n.walkWeight;const bs=n.bones;
    n.mixer.setTime((((phase%1)+1)%1)*n.clip.duration);
    // Neutral stance from authored bind bones. Do not leave the walk clip
    // frozen on a mid-step pose when somebody waits or greets a shopper.
    for(const k of lower){const bone=bs[k],r=n.rest[k];if(!bone||!r)continue;bone.quaternion.slerp(r.q,idle);bone.position.lerp(r.p,idle);}
    const f=time*.82+n.variant*1.13,gesture=['browse','shopping','window','queue','meet','greet','photograph','pause','pair','umbrella'].includes(action);
    if(bs.Head){bs.Head.rotateY((.10+.19*idle)*Math.sin(f));bs.Head.rotateX((action==='window'||action==='browse'?-.11:action==='photograph'?-.06:.035*Math.sin(f*1.4))*idle);}
    if(bs.Spine02){bs.Spine02.rotateY(.095*idle*Math.sin(f*.83));bs.Spine02.rotateZ(.033*idle*Math.sin(f*.7));}
    n.g.position.y=baseY;n.g.updateMatrixWorld(true);
    // Follow the lowest toe at the planted point with a bounded pelvis
    // correction. This is clip-based grounding, not full environment IK.
    const feet=[bs.LeftToeBase,bs.RightToeBase].filter(Boolean);
    if(feet.length){const minY=Math.min(...feet.map(o=>o.getWorldPosition(V()).y));const adjust=clamp(n.footRest+baseY-minY,-.090,.090);n.ground=lerp(n.ground,adjust,Math.min(1,dt*12));n.g.position.y+=n.ground;n.g.updateMatrixWorld(true);}
    if(gesture||partner){gest(n,action,time,action==='umbrella'?.92:idle,partner);}else hide(n);
    return true;
  }
  return {capture,stride,pose,hide};
})();
