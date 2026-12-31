'use strict';
// R9 art-direction system. New photo-like material and botanical atlases
// modify the actual scene, not the screenshot/framebuffer. Keep the native
// WebGL draw (especially iOS), physics, collision and route tree unchanged.
// All assets are optional; missing files revert to the accepted R8 geometry.
const cinematicArt=(()=>{
  const root='./assets/cinematic/';
  const stats={surfaceReady:false,upperReady:false,foliageReady:false,skyReady:false,materials:0,faces:0,coach:false,errors:0,mode:'eco'};
  const surfaces=[],foliage=[],textures={};
  let upperMat=null,woodMat=null,started=false,active=false;
  const maxAniso=()=>Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);
  function image(name,srgb=true){
    return new T.TextureLoader().loadAsync(root+name+'?v=R9').then(t=>{
      t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=maxAniso();return t;
    });
  }
  function fail(name,e){stats.errors++;console.warn('R9 optional art fallback',name,e);}
  function split(t,i,srgb=true){
    const im=t.image,n=im.width/2,h=im.height/2;
    const cv=document.createElement('canvas');cv.width=n;cv.height=h;
    const ctx=cv.getContext('2d');ctx.drawImage(im,(i%2)*n,Math.floor(i/2)*h,n,h,0,0,n,h);
    const m=new T.CanvasTexture(cv);m.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
    m.wrapS=m.wrapT=T.MirroredRepeatWrapping;m.anisotropy=maxAniso();return m;
  }
  function tile(t,rx,ry){
    const m=t.clone();m.wrapS=m.wrapT=T.MirroredRepeatWrapping;m.repeat.set(rx,ry);
    m.anisotropy=maxAniso();m.needsUpdate=true;return m;
  }
  function getUpperMat(){
    if(!context)return null;
    return upperMat??=new T.MeshStandardMaterial({color:0xffffff,roughness:.91,
      metalness:0,envMapIntensity:.14,side:T.DoubleSide,visible:false,emissive:0xfbe6c7,emissiveIntensity:.035});
  }
  function getWoodMat(){
    if(!context)return null;
    return woodMat??=new T.MeshStandardMaterial({color:0xffffff,roughness:.82,
      metalness:.02,envMapIntensity:.16,side:T.DoubleSide,visible:false});
  }
  function addUpper(parent,x,y,z,w,h,id,ry=0){
    if(!context||w<.4||h<.38)return;
    const mat=getUpperMat(),root=group(parent,x,y,z,ry),cell=((id%4)+4)%4;
    // Two panels across each existing building width preserve timber grain
    // proportions. Existing roof, eaves, outer beams, ground-floor stock,
    // doors, shoppers and signs all stay as actual 3D scene objects.
    for(let side of [-1,1]){
      const geo=new T.PlaneGeometry(w*.5,h);
      let uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,(cell%2+.008+.984*uv.getX(i))*.5,(cell<2?.5:0)+.004+.492*uv.getY(i));
      const m=mesh(root,geo,mat,side*w*.25,0,0);m.receiveShadow=true;m.castShadow=false;
    }
    stats.faces++;
  }
  function addSide(parent,x,y,z,w,h,ry=0){
    if(!context||w<.2||h<.2)return;
    const m=plane(parent,getWoodMat(),x,y,z,w,h,ry);m.receiveShadow=true;m.castShadow=false;
  }
  // Surface classes have shared underlying images but per-material UV scale;
  // source maps and roughness values remain available for eco or failed load.
  function registerSurface(mat,kind,rx=1,ry=1){
    if(!context||!mat?.isMaterial)return mat;
    if(surfaces.some(r=>r.mat===mat))return mat;
    surfaces.push({mat,kind,rx,ry,original:{map:mat.map,normalMap:mat.normalMap,roughnessMap:mat.roughnessMap,
      normalScale:mat.normalScale?.clone(),roughness:mat.roughness,metalness:mat.metalness,envMapIntensity:mat.envMapIntensity},on:false,newMap:null,newNormal:null});
    return mat;
  }
  function registerFoliage(mat,i){
    if(context&&mat?.isMaterial)foliage.push({mat,i,oldMap:mat.map,oldAlpha:mat.alphaTest,oldEm:mat.emissiveIntensity,on:false});
  }
  async function load(){
    if(started||!context)return;started=true;
    // Queue independent small image files; no blocking of the R7 first
    // frame. The four tiles share each atlas and reuse native geometry.
    try{
      const [a,b]=await Promise.all([image('surfaces-r9.webp'),image('surface-normal-r9.webp',false)]);
      textures.surface=[];textures.normal=[];
      for(let i=0;i<4;i++){textures.surface.push(split(a,i));textures.normal.push(split(b,i,false));}
      // The decoded atlases are just source crops; release unused GL texture.
      a.dispose();b.dispose();stats.surfaceReady=true;
      const wm=getWoodMat();wm.map=tile(textures.surface[2],3.2,1.4);wm.normalMap=tile(textures.normal[2],3.2,1.4);
      wm.normalScale.set(.42,.42);wm.needsUpdate=true;
    }catch(e){fail('surfaces',e);}
    try{
      const a=await image('machiya-upper-r9.webp');textures.upper=a;
      const m=getUpperMat();m.map=a;m.emissiveMap=a;m.needsUpdate=true;stats.upperReady=true;
    }catch(e){fail('upper',e);}
    try{
      const a=await image('foliage-r9.webp');textures.foliage=[];
      for(let i=0;i<4;i++)textures.foliage.push(split(a,i));
      a.dispose();stats.foliageReady=true;
    }catch(e){fail('foliage',e);}
    try{
      const a=await image('cloud-matte-r9.webp',false);a.wrapS=T.MirroredRepeatWrapping;a.wrapT=T.ClampToEdgeWrapping;
      textures.cloud=a;a.needsUpdate=true;stats.skyReady=true;
    }catch(e){fail('sky',e);}
  }
  function swapSurface(r,on){
    if(r.on===on)return;r.on=on;
    const m=r.mat;
    if(on){
      const idx={asphalt:0,stone:1,wood:2,tile:3}[r.kind];
      if(!r.newMap){
        r.newMap=tile(textures.surface[idx],r.rx,r.ry);
        r.newNormal=tile(textures.normal[idx],r.rx,r.ry);
        // Improve grazing-angle color sampling on shared paving and shop
        // surfaces. The normal sampler and texture allocation stay bounded.
        r.newMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()||1);
      }
      m.map=r.newMap;m.normalMap=r.newNormal;m.roughnessMap=null;
      m.normalScale?.set(r.kind==='asphalt'?.34:r.kind==='stone'?.65:.50,r.kind==='asphalt'?.34:r.kind==='stone'?.65:.50);
    }else{
      m.map=r.original.map;m.normalMap=r.original.normalMap;m.roughnessMap=r.original.roughnessMap;
      if(r.original.normalScale)m.normalScale?.copy(r.original.normalScale);
      m.roughness=r.original.roughness;m.metalness=r.original.metalness;m.envMapIntensity=r.original.envMapIntensity;
      if(r.kind==='asphalt'&&typeof roadSurfaceMats!=='undefined'&&roadSurfaceMats.includes(m)){
        const wet=isRainR21();m.roughness=wet?.24:.91;m.metalness=wet?.18:.015;m.envMapIntensity=wet?1.42:.22;
      }
    }
    m.needsUpdate=true;
  }
  function update(mode){
    if(!context)return;
    const enabled=mode!=='eco';stats.mode=mode;
    if(enabled)load();
    active=enabled;
    let count=0;
    for(const r of surfaces){
      const show=enabled&&stats.surfaceReady;swapSurface(r,show);if(show)count++;
      if(r.kind==='tile')seasonR21.surface(r.mat,show?r.newMap:r.original.map);
      // This is a dry/wet response, not a screen-space filter.
      if(show&&r.kind==='asphalt'){
        const wet=isRainR21();r.mat.roughness=wet?.34:.88;r.mat.metalness=wet?.07:.015;r.mat.envMapIntensity=wet?.88:.23;
      }else if(show&&r.kind==='stone'){const wet=isRainR21();r.mat.roughness=wet?.55:.91;r.mat.metalness=.015;r.mat.envMapIntensity=wet?.28:.10;}
    }
    stats.materials=count;
    if(upperMat){upperMat.visible=enabled&&stats.upperReady;upperMat.emissiveIntensity=currentAtmos==='dusk'?.095:currentAtmos==='sunset'?.055:.035;}
    if(woodMat)woodMat.visible=enabled&&stats.surfaceReady;
    seasonR21.applyFoliage(enabled&&stats.foliageReady?textures.foliage:null);
    if(typeof skyUniforms!=='undefined'){
      skyUniforms.r9CloudReady.value=enabled&&stats.skyReady?1:0;
      if(stats.skyReady)skyUniforms.r9Cloud.value=textures.cloud;
    }
  }
  return {registerSurface,registerFoliage,addUpper,addSide,update,stats};
})();
