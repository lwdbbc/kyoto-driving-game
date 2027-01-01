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
  function diode(c){return new T.MeshBasicMaterial({color:c,side:T.DoubleSide,toneMapped:false,vertexColors:true});}
  function createMesh(parent,n,material){
    const d=r46CoachFit[n],g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setIndex(d.i);g.computeVertexNormals();
    // A baked optical gradient in the already-fitted LED triangles gives a
    // bright diode channel and darker lens edge rather than a flat sticker.
    // Color multipliers are shared by real brake/indicator materials.
    if(['rearLED','centreBrake','amberL','amberR','frontDRL','frontProjector'].includes(n)||material.vertexColors){
      const colors=[],period=n==='rearLED'?.062:.041;
      for(let i=0;i<d.p.length;i+=3){
        const x=d.p[i],y=d.p[i+1],z=d.p[i+2],fine=.88+.12*Math.cos((x+z*.17)*tau/period);
        const lens=n==='rearLED'?(.83+.17*Math.cos((y-.71)*PI*17)): .9+.1*Math.cos((y+z*.1)*PI*12);
        const v=max(.55,min(1,fine*lens));colors.push(v,v,v);
      }g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    }
    const m=new T.Mesh(g,material);m.name='R46 fitted '+n;m.castShadow=false;m.receiveShadow=true;
    parent.add(m);stats.meshes++;stats.triangles+=d.i.length/3;return m;
  }
  function build(parent,bodyMaterials){
    const smoked=mat(0x27161d,.17,.19,.72),frontSmoked=mat(0x16252c,.16,.22,.72);
    const satin=mat(0x151c20,.48,.22,.28),metal=mat(0xc7d1d2,.26,.81,.42),hole=diode(0x080a0d);
    const light={tail:diode(0xe0242f),brake:diode(0xff5a46),offRed:diode(0x4a1520),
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
        // Show a deep green body tone and crisp grazing highlights, not
        // grey chrome. Retain the existing texture and environment; no new
        // reflection camera/render target. Less noisy body normals.
        m.roughness=wet?(high?.18:.24):(high?.24:.34);
        m.metalness=.38;m.envMapIntensity=high?1.32:1.12;
        if('clearcoat' in m){m.clearcoat=high?.76:.62;m.clearcoatRoughness=wet?.07:high?.10:.14;}
        if(m.normalScale)m.normalScale.set(.26,.26);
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
