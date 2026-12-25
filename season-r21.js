'use strict';
// R21: season and weather are separate from the R19 time-of-day selector.
// Reuse existing foliage/ground textures, branches, rain and particle systems.
const seasonR21=(()=>{
  const presets={spring:{name:'春樱',short:'春'},summer:{name:'夏绿',short:'夏'},autumn:{name:'秋红叶',short:'秋'},winter:{name:'冬初雪',short:'冬'},rain:{name:'梅雨',short:'雨'}};
  let selected='spring',lastHigh=null,lastKey='',surfaceKey='';
  const base=leaves.map(m=>m.map),willowOriginal=willowMat.map,petal=airMotes?.mat.map;
  const variants=new WeakMap(),surfaces=new Map();
  let snowDot=null;
  // Atlas indices: green / maple-red / ginkgo-gold / cherry-blossom.
  const family={
    spring:[0,0,0,0,0,3],
    summer:[0,0,0,0,0,0],
    autumn:[1,2,0,1,2,1],
    winter:[0,0,0,1,2,3],
    rain:[0,0,0,0,0,0]
  };
  const originalIndex=[0,3,4,5];
  function variant(src,key,fn){
    if(!src?.image)return src;
    let cache=variants.get(src);if(!cache){cache=new Map();variants.set(src,cache);}
    if(cache.has(key))return cache.get(key);
    try{
      const im=src.image,w=im.width,h=im.height;
      if(!w||!h)return src;
      const cv=document.createElement('canvas');cv.width=w;cv.height=h;const a=cv.getContext('2d',{willReadFrequently:true});
      a.drawImage(im,0,0,w,h);const data=a.getImageData(0,0,w,h),rgba=data.data;
      for(let i=0;i<rgba.length;i+=4)if(rgba[i+3])fn(rgba,i,(i/4)%w,Math.floor(i/4/w),w,h);
      a.putImageData(data,0,0);
      const t=new T.CanvasTexture(cv);
      for(const k of ['wrapS','wrapT','minFilter','magFilter','anisotropy','colorSpace','flipY','generateMipmaps'])t[k]=src[k];
      t.repeat.copy(src.repeat);t.offset.copy(src.offset);t.center.copy(src.center);t.rotation=src.rotation;t.needsUpdate=true;cache.set(key,t);return t;
    }catch(e){console.warn('R21 seasonal texture fallback',key,e);return src;}
  }
  function tint(src,key,lo,hi){
    return variant(src,key,(d,i)=>{
      const v=Math.max(0,Math.min(1,(.30*d[i]+.59*d[i+1]+.11*d[i+2])/220));
      for(let c=0;c<3;c++)d[i+c]=Math.round(lo[c]+(hi[c]-lo[c])*v);
    });
  }
  function frosted(src,strength,key){
    return variant(src,key,(d,i,x,y,w,h)=>{
      const wave=.5+.25*Math.sin(x/w*25.13+Math.sin(y/h*16.2))+.18*Math.sin(y/h*37.7+x/w*8.2);
      const coat=strength*Math.max(.25,Math.min(1,wave*1.7));
      const v=.30*d[i]+.59*d[i+1]+.11*d[i+2];
      for(let c=0;c<3;c++)d[i+c]=Math.round(d[i+c]*(1-coat)+(205+v*.20+c*3)*coat);
    });
  }
  function applyFoliage(high=null){
    const key=selected+':'+(high?'high':'base');
    if(key===lastKey&&lastHigh===high)return;
    lastKey=key;lastHigh=high;
    leaves.forEach((mat,i)=>{
      const n=family[selected][i];
      // Preserve variation among original green leaf textures.
      const source=high?high[n]:n===0?base[i<3?i:0]:base[originalIndex[n]];
      mat.map=source||base[i];mat.alphaTest=high?.48:.38;
      mat.visible=selected!=='winter'||i===2; // deciduous branches remain; evergreen clusters remain green
      if(selected==='winter'&&i===2)mat.map=frosted(mat.map,.42,'evergreen-frost');
      mat.emissiveIntensity=high?.10:.26;
      if(mat.emissive?.setHex)mat.emissive.setHex(n===3?0x2a1820:n===1?0x26110a:n===2?0x281f08:0x112113);
      mat.needsUpdate=true;
    });
    willowMat.visible=selected!=='winter';
    willowMat.map=selected==='autumn'?tint(willowOriginal,'willow-autumn',[75,39,10],[231,186,72]):willowOriginal;
    willowMat.needsUpdate=true;
  }
  function ground(){
    if(surfaceKey===selected)return;surfaceKey=selected;
    // Existing shared material surfaces: no extra ground meshes or collisions.
    for(const [mat,amount] of [[kyotoLawnMat,.88],[grass,.81],[sand,.55],[greenGround,.86],[tileMat,.76],[teahouseRoofMat,.72],[sideMat,.48]]){
      if(!mat?.map)continue;
      if(!surfaces.has(mat))surfaces.set(mat,mat.map);
      const original=surfaces.get(mat);
      const target=selected==='winter'?frosted(original,amount,'snow-'+amount):original;
      if(mat.map!==target){mat.map=target;mat.needsUpdate=true;}
    }
    if(airMotes){
      if(selected==='winter'&&!snowDot)snowDot=texture(canvas(32,32,(a,w,h)=>{
        const g=a.createRadialGradient(16,16,1,16,16,15);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(240,249,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');a.fillStyle=g;a.fillRect(0,0,w,h);
      }));
      airMotes.mat.map=selected==='winter'?snowDot:petal;airMotes.mat.needsUpdate=true;
      airMotes.pts.visible=selected!=='rain'&&selected!=='summer';
    }
    if(context)renderer.shadowMap.needsUpdate=true;
  }
  function surface(mat,src,amount=.76){
    if(!mat||!src)return;
    const map=selected==='winter'?frosted(src,amount,'snow-'+amount):src;
    if(mat.map!==map){mat.map=map;mat.needsUpdate=true;}
  }
  function photoTree(mat,src){
    if(!mat||!src)return;
    if(mat.userData.r21Season===selected)return;
    mat.userData.r21Season=selected;
    const map=selected==='autumn'?src:tint(src,'photo-green',[22,52,29],[153,208,91]);
    mat.map=map;mat.emissiveMap=map;mat.needsUpdate=true;
  }
  function config(id,baseCfg,rainCfg){
    let c={...baseCfg};
    const blend=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex();
    if(selected==='rain'){
      if(id==='day')c={...rainCfg,name:baseCfg.name,short:baseCfg.short,icon:baseCfg.icon};
      else {
        const q=id==='dusk'?.18:.36;
        for(const [k,v] of Object.entries({zenith:rainCfg.zenith,horizon:rainCfg.horizon,cloud:rainCfg.cloud,cloudShade:rainCfg.cloudShade,fog:rainCfg.fog,hemiSky:rainCfg.hemiSky,waterSky:rainCfg.waterSky}))c[k]=blend(c[k],v,q);
        c.sunInt*=.77;c.fogDensity+=.0015;c.beamOpacity=Math.max(.38,c.beamOpacity);c.wetRoad=true;
      }
      c.moteOpacity=0;
    }else if(selected==='winter'){
      if(id==='day'){c.zenith=0x748fa6;c.horizon=0xd1dce3;c.cloud=0xe3ebed;c.cloudShade=0x9caebc;c.fog=0xcbd8dd;c.sunInt=2.28;c.fogDensity=.0035;}
      c.moteCol=0xf1f9ff;c.moteSize=.31;c.moteOpacity=.80;
      c.ridgeTint=c.ridgeTint.map(v=>blend(v,0xb8c5d1,id==='dusk'?.05:.27));
    }else if(selected==='summer'){
      if(id==='day'){c.zenith=0x408ac8;c.horizon=0xd4e8f1;c.sunInt=2.85;c.fogDensity=.0021;}
      c.moteOpacity=0;
    }else if(selected==='autumn'){
      c.moteCol=0xea8d44;c.moteSize=.28;c.moteOpacity=.64;
      if(id==='day'){c.sunCol=0xffe0ac;c.horizon=0xf0d8bc;c.fog=0xe5d6c7;}
    }else {c.moteCol=0xffc9dd;c.moteSize=.27;c.moteOpacity=.72;}
    return c;
  }
  function set(id,announce=true){
    if(!presets[id])return;
    selected=id;applyFoliage(lastHigh);ground();sync();
    applyAtmosphere(currentAtmos,announce);
  }
  function sync(){
    document.querySelectorAll('button[data-season]').forEach(b=>{
      const active=b.dataset.season===selected;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
    });
    document.body.dataset.seasonMode=selected;
  }
  return {set,sync,config,applyFoliage,ground,surface,photoTree,get id(){return selected;},get name(){return presets[selected].name;},get short(){return presets[selected].short;},get raining(){return selected==='rain';}};
})();
function isRainR21(){return seasonR21.raining;}
