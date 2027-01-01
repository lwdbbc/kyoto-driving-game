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
  const occlusionMaps=new Map();
  const maxAniso=()=>Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);
  const roadAniso=()=>Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||1);
  let roadLoading=false;
  function loadRoad(){
    if(roadLoading||!context)return;roadLoading=true;
    image('road-r97.webp').then(t=>{
      t.name='r98-asphalt-1024';t.anisotropy=roadAniso();t.wrapS=t.wrapT=T.RepeatWrapping;
      t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;
      t.needsUpdate=true;textures.road=t;stats.roadReady=true;
    }).catch(e=>fail('R97 road',e));
  }
  function roadTile(r){
    // One source image shared by clones; UV repeat is a separate transform,
    // not a new decoded/GPU image. No pressure tier replaces it with 512px.
    const m=textures.road.clone();m.name='r98-asphalt-1024';m.wrapS=m.wrapT=T.RepeatWrapping;
    m.repeat.set(r.rx,r.ry);m.anisotropy=roadAniso();m.needsUpdate=true;return m;
  }
  function image(name,srgb=true){
    return new T.TextureLoader().loadAsync(root+name+'?v=R9').then(t=>{
      t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=maxAniso();return t;
    });
  }
  function fail(name,e){stats.errors++;console.warn('R9 optional art fallback',name,e);}
  function split(t,i,srgb=true,detail=false){
    const im=t.image,n=im.width/2,h=im.height/2;
    const cv=document.createElement('canvas');cv.width=n;cv.height=h;
    const ctx=cv.getContext('2d');ctx.drawImage(im,(i%2)*n,Math.floor(i/2)*h,n,h,0,0,n,h);
    if(detail&&srgb){const p=ctx.getImageData(0,0,n,h),d=p.data,old=new Uint8ClampedArray(d);
      for(let y=1;y<h-1;y++)for(let x=1;x<n-1;x++)for(let k=0;k<3;k++){const j=(y*n+x)*4+k;let hi=old[j]-(old[j-4]+old[j+4]+old[j-n*4]+old[j+n*4])*.25;d[j]=old[j]+Math.max(-11,Math.min(11,hi*.22));}
      ctx.putImageData(p,0,0);
    }
    const m=new T.CanvasTexture(cv);m.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
    m.wrapS=m.wrapT=T.MirroredRepeatWrapping;m.anisotropy=maxAniso();return m;
  }
  // Bake low-frequency facade crevice shading into the existing source
  // atlas. A single same-size GPU image; not a screen-space effect.
  function enhanceUpper(original){
    const im=original.image,w=im.width,h=im.height,cv=canvas(w,h),a=cv.getContext('2d');a.drawImage(im,0,0);
    const rgba=a.getImageData(0,0,w,h),p=rgba.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=(x/w*2)%1,v=(y/h*2)%1,edge=Math.min(u,1-u),eave=Math.exp(-v*8),corner=Math.exp(-edge*17);
      const dark=1-.23*eave-.11*corner,off=(y*w+x)*4,lum=.299*p[off]+.587*p[off+1]+.114*p[off+2];
      for(let k=0;k<3;k++)p[off+k]=Math.max(0,Math.min(255,(lum+(p[off+k]-lum)*1.12)*dark));
    }a.putImageData(rgba,0,0);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=original.colorSpace;tex.flipY=original.flipY;tex.anisotropy=maxAniso();tex.needsUpdate=true;original.dispose();return tex;
  }
  function tile(t,rx,ry){
    const m=t.clone();m.wrapS=m.wrapT=T.MirroredRepeatWrapping;m.repeat.set(rx,ry);
    m.anisotropy=maxAniso();m.needsUpdate=true;return m;
  }
  function facadeAO(atlas=false){
    const key=atlas?'atlas':'wall';if(occlusionMaps.has(key))return occlusionMaps.get(key);
    const n=atlas?2:1,cv=canvas(256,256,(a,w,h)=>{
      const im=a.createImageData(w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const u=(x/w*n)%1,v=(y/h*n)%1,edge=Math.min(u,1-u),side=Math.exp(-edge*21),eave=Math.exp(-v*10),foot=Math.exp(-(1-v)*15);
        const c=Math.max(90,Math.min(255,255*(1-.21*side-.38*eave-.17*foot)));
        const i=(y*w+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=c;im.data[i+3]=255;
      }a.putImageData(im,0,0);
    });
    const m=texture(cv,1,1);m.colorSpace=T.NoColorSpace;m.channel=0;m.wrapS=m.wrapT=T.ClampToEdgeWrapping;occlusionMaps.set(key,m);return m;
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
    if(kind==='asphalt'){mat.roughnessMap=null;mat.normalScale?.set(.27,.27);if(mat.normalMap){mat.normalMap.anisotropy=Math.min(2,renderer.capabilities.getMaxAnisotropy());mat.normalMap.needsUpdate=true;}loadRoad();}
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
      for(let i=0;i<4;i++){textures.surface.push(split(a,i,true,true));textures.normal.push(split(b,i,false));}
      // The decoded atlases are just source crops; release unused GL texture.
      a.dispose();b.dispose();stats.surfaceReady=true;
      const wm=getWoodMat();wm.map=tile(textures.surface[2],3.2,1.4);wm.normalMap=tile(textures.normal[2],3.2,1.4);
      wm.normalScale.set(.42,.42);wm.needsUpdate=true;
    }catch(e){fail('surfaces',e);}
    try{
      const a=enhanceUpper(await image('machiya-upper-r9.webp'));textures.upper=a;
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
    const m=r.mat;
    if(r.kind!=='asphalt'&&r.on===on)return;r.on=on;
    if(r.kind==='asphalt'){
      // Preserve the dedicated high-resolution road through every quality.
      if(textures.road&&!r.newMap){r.newMap=roadTile(r);m.map=r.newMap;m.needsUpdate=true;}
      return;
    }
    if(on){
      const idx={asphalt:0,stone:1,wood:2,tile:3}[r.kind];
      if(!r.newMap){r.newMap=tile(textures.surface[idx],r.rx,r.ry);r.newNormal=tile(textures.normal[idx],r.rx,r.ry);}
      m.map=r.newMap;m.normalMap=r.newNormal;m.roughnessMap=null;
      m.normalScale?.set(r.kind==='asphalt'?.44:r.kind==='stone'?.72:.62,r.kind==='asphalt'?.44:r.kind==='stone'?.72:.62);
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
      if(r.kind==='asphalt'){
        const wet=isRainR21();r.mat.roughness=wet?.34:.88;r.mat.metalness=wet?.07:.015;r.mat.envMapIntensity=wet?.88:.23;
        // The old bump image describes a different asphalt texture. Its
        // lighting caused broad moving patches at grazing angles on dry
        // mobile roads. Bake aggregate highlights in the new albedo and
        // omit that expensive divergent normal sample on dry Apple roads;
        // rain still uses the original surface relief and reflections.
        if(r49AppleNative&&textures.road){const normal=wet?r.original.normalMap:null;if(r.mat.normalMap!==normal){r.mat.normalMap=normal;r.mat.needsUpdate=true;}}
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
  return {registerSurface,registerFoliage,addUpper,addSide,update,stats,facadeAO};
})();
