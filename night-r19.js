'use strict';
// R19: lightweight world-space ground light, no new real-time lights,
// shadow maps, render targets, downloads or collision geometry.
const nightR19 = (() => {
  const pools = [];
  let mat;
  const smooth = x => { x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); };
  function register(x,y,z,w,h,ry=0,slopeX=0){
    if(!context)return;
    if(!mat) {
      const cv=canvas(128,128,(a,w,h)=>{
        const g=a.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
        g.addColorStop(0,'rgba(255,224,168,0.78)');
        g.addColorStop(.28,'rgba(255,199,121,0.54)');
        g.addColorStop(.62,'rgba(255,164,82,0.21)');
        g.addColorStop(1,'rgba(255,153,65,0)');
        a.fillStyle=g;a.fillRect(0,0,w,h);
      });
      mat=unlit(0xffe2be,{map:texture(cv),transparent:true,opacity:0,
        depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    }
    const p=floor(scene,mat,x,y,z,w,h);
    // Local vertical offset follows the inclined mountain road.
    p.rotation.set(-PI/2,0,ry,'YXZ');
    if(slopeX)p.rotateOnWorldAxis(V(0,0,1),-slopeX);
    p.name='r19-road-lamp-pool';p.visible=false;
    pools.push(p);
  }
  function update(mode,cam){
    if(!context||!mat)return;
    const level=streetAtmosR15.brightness();
    const power=smooth((level-.06)/.94);
    mat.opacity=power*(mode==='eco'?.60:.86);
    // No expensive lighting shader or additional shadow pass. Keep only
    // visible-area pools; lowest tier still keeps the nearest lamps.
    const range=mode==='high'?90:mode==='standard'?73:55;
    for(const mesh of pools)mesh.visible=power>.005&&
      Math.hypot(mesh.position.x-cam.position.x,mesh.position.z-cam.position.z)<range;
  }
  return {register,update,get count(){return pools.length;},get active(){return pools.filter(p=>p.visible&&p.parent?.visible).length;}};
})();
