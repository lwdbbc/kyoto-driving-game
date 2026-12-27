'use strict';
// R46: fitted original body finishing, no physics or extra reflection pass.
// The positions are sampled from the existing authorized GLB, not free-
// floating ornaments. Every dynamic lamp uses the actual player state.
const r46Coach=(()=>{
  const stats={meshes:0,triangles:0,paintMode:'unloaded',wet:false,high:false,braking:false,turn:0,engine:false};
  function mat(c,rough,metal,coat=0){
    return registerEnvMat(new T.MeshPhysicalMaterial({color:c,roughness:rough,metalness:metal,
      clearcoat:coat,clearcoatRoughness:.12,envMap:environment,envMapIntensity:.85,side:T.DoubleSide}));
  }
  function diode(c){return new T.MeshBasicMaterial({color:c,side:T.DoubleSide,toneMapped:false});}
  function createMesh(parent,n,material){
    const d=r46CoachFit[n],g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setIndex(d.i);g.computeVertexNormals();
    const m=new T.Mesh(g,material);m.name='R46 fitted '+n;m.castShadow=false;m.receiveShadow=true;
    parent.add(m);stats.meshes++;stats.triangles+=d.i.length/3;return m;
  }
  function build(parent,bodyMaterials){
    const smoked=mat(0x201b23,.23,.18,.85),frontSmoked=mat(0x15252c,.23,.21,.94);
    const satin=mat(0x151c20,.48,.22,.28),metal=mat(0xc7d1d2,.26,.81,.42),hole=diode(0x080a0d);
    const light={tail:diode(0xcd2632),brake:diode(0xff4b40),offRed:diode(0x4a1520),
      amber:diode(0xffb03b),offAmber:diode(0x663822),day:diode(0xdcecf8),
      head:diode(0xf7f3df),dimHead:mat(0x87969a,.18,.45,.85)};
    createMesh(parent,'rearHousing',smoked);createMesh(parent,'frontHousing',frontSmoked);
    createMesh(parent,'diffuser',satin);createMesh(parent,'diffuserLip',metal);
    createMesh(parent,'exhaustMetal',metal);createMesh(parent,'exhaustDark',hole);createMesh(parent,'frontRing',metal);
    const tail=createMesh(parent,'rearLED',light.tail),centre=createMesh(parent,'centreBrake',light.offRed),
      left=createMesh(parent,'amberL',light.offAmber),right=createMesh(parent,'amberR',light.offAmber),
      drl=createMesh(parent,'frontDRL',light.day),projector=createMesh(parent,'frontProjector',light.dimHead);
    return {tail,centre,left,right,drl,projector,light,bodyMaterials,previous:''};
  }
  function update(f,p){
    const wet=isRainR21(),high=qualityMode==='high';
    // Keep the existing reflection cube and map textures. A physically soft
    // clearcoat, rather than a fake bright overlay, makes reflections move
    // with the car and camera. No environment capture or new textures.
    const key=(high?'high':'standard')+(wet?'-wet':'-dry');
    if(key!==f.previous){
      f.previous=key;
      for(const m of f.bodyMaterials){
        m.roughness=wet?(high?.16:.21):(high?.26:.34);
        m.metalness=.72;m.envMapIntensity=high?1.40:1.18;
        if('clearcoat' in m){m.clearcoat=high?.96:.80;m.clearcoatRoughness=wet?.055:high?.09:.13;}
        if(m.normalScale)m.normalScale.set(.72,.72);
      }
      Object.assign(stats,{paintMode:key,wet,high});
    }
    const brake=player.brake[0].material===lampOn,left=player.blink[0][0].material===turnOn,right=player.blink[1][0].material===turnOn;
    const signal=left&&right?2:left?1:right?-1:0;
    const engine=!!p.engine,night=streetAtmosR15.brightness()>.16;
    f.tail.material=brake?f.light.brake:engine?f.light.tail:f.light.offRed;
    f.centre.material=brake?f.light.brake:f.light.offRed;
    // Same mapping as the previous fitted coach: left side uses blink[0].
    f.left.material=left?f.light.amber:f.light.offAmber;
    f.right.material=right?f.light.amber:f.light.offAmber;
    f.drl.material=engine?f.light.day:f.light.dimHead;
    f.projector.material=engine&&night?f.light.head:f.light.dimHead;
    Object.assign(stats,{braking:brake,turn:signal,engine,night});
  }
  return {build,update,stats};
})();
