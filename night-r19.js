'use strict';
// R19: lightweight world-space ground light, no new real-time lights,
// shadow maps, render targets, downloads or collision geometry.
const nightR19 = (() => {
  const pools = [];
  let mat,batch=null,capacity=0,activeCount=0;const tmp=new T.Object3D(),matrix=new T.Matrix4();
  const smooth = x => { x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); };
  function register(x,y,z,w,h,ry=0,slopeX=0){
    if(!context)return;
    if(!mat) {
      const cv=canvas(128,128,(a,w,h)=>{
        const g=a.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
        g.addColorStop(0,'rgba(255,238,206,0.94)');
        g.addColorStop(.22,'rgba(255,214,152,0.80)');
        g.addColorStop(.53,'rgba(255,176,103,0.30)');
        g.addColorStop(.84,'rgba(255,171,102,0.055)');
        g.addColorStop(1,'rgba(255,153,65,0)');
        a.fillStyle=g;a.fillRect(0,0,w,h);
      });
      mat=unlit(0xffe2be,{map:texture(cv),transparent:true,opacity:0,
        depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    }
    // Identical plane transforms, without attaching dozens of individual
    // transparent scene objects. Additive blending is order-independent.
    tmp.position.set(x,y,z);tmp.scale.set(w,h,1);
    tmp.rotation.set(-PI/2,0,ry,'YXZ');if(slopeX)tmp.rotateOnWorldAxis(V(0,0,1),-slopeX);
    tmp.updateMatrix();pools.push({x,z,matrix:tmp.matrix.clone()});
  }
  function update(mode,cam){
    if(!context||!mat||!pools.length)return;
    const power=smooth((streetAtmosR15.brightness()-.06)/.94);
    const pressure=typeof r97SceneBudget==='function'?r97SceneBudget():0;
    mat.opacity=power*(mode==='eco'?.62:1.0);
    if(power<=.005){activeCount=0;if(batch){batch.count=0;batch.visible=false;}return;}
    if(!batch){capacity=128;batch=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,capacity);batch.name='r97-road-lamp-pools';batch.count=0;batch.frustumCulled=false;batch.castShadow=batch.receiveShadow=false;scene.add(batch);}
    const range=mode==='high'&&pressure===0?75:mode==='standard'&&pressure===0?66:50;
    const maxCount=mode==='high'&&pressure===0?32:pressure>=2?12:22;
    const r2=range*range,near=[];
    for(const p of pools){const d=(p.x-cam.position.x)**2+(p.z-cam.position.z)**2;if(d<r2)near.push({p,d});}
    near.sort((a,b)=>a.d-b.d);activeCount=Math.min(maxCount,near.length);
    for(let i=0;i<activeCount;i++)batch.setMatrixAt(i,near[i].p.matrix);
    batch.count=activeCount;batch.visible=activeCount>0;batch.instanceMatrix.needsUpdate=true;
  }
  return {register,update,get count(){return pools.length;},get active(){return activeCount;},get draws(){return activeCount?1:0;}};
})();
