'use strict';
// R20: single version key for direct static hosting. The release packer
// additionally nests all static paths under an immutable release directory.
const KYOTO_ASSET_VERSION='20261230r79';
const startupR20=(()=>{
  const apple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/i.test(navigator.platform||navigator.userAgent));
  // R79: keep desktop source textures; phones receive smaller WebP road maps.
  // Three texture color-space and normal/roughness assignments stay unchanged.
  const mobileTexture=apple||/Android/i.test(navigator.userAgent)||!!window.matchMedia?.('(pointer: coarse)').matches;
  const personAsset=input=>/assets\/people\/(?:policeman-in-light-blue-uniform|east-asian-(?:man|woman)-head|southeast-asian-(?:man|woman)-head)\.glb(?:[?#]|$)/.test(String(input));
  let allowed=false,active=0,activePeople=0,seq=0,started=false,firstReady=0;
  const textureBudget={sets:0,images:0,originalPixels:0,budgetPixels:0,errors:0,peakPeopleDecodes:0,worldSets:0,worldOriginal:0,worldBudget:0,worldImages:0,worldErrors:0};
  // Scale decoded textures before GPU upload: game people occupy a small
  // fraction of the iPhone view. Keep source files, vertices, UVs, skin,
  // material parameters and desktop texture resolution exactly unchanged.
  function fitPerson(gltf,person=true,coach=false){
    const sources=new Map();
    for(const scene of gltf.scenes||[gltf.scene])scene?.traverse(o=>{
      // Imported scenery/vehicle static buffer data is safe to re-upload
      // after eviction; never retire mutable skinned/morph geometries.
      if(o.isMesh&&!o.isSkinnedMesh&&o.geometry&&!Object.keys(o.geometry.morphAttributes||{}).length)
        o.geometry.userData.r61StaticAsset=true;
      for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){
        for(const [prop,limit] of [['map',coach?1536:1024],['normalMap',coach?1024:768],['roughnessMap',512],['metalnessMap',512],['aoMap',512],['emissiveMap',768]]){
          const tex=m[prop],src=tex?.source;if(!src?.data)continue;tex.userData.r49StaticTexture=true;
          let a=sources.get(src);if(!a){a={limit,textures:new Set()};sources.set(src,a);}
          a.limit=Math.max(a.limit,limit);a.textures.add(tex);
        }
      }
    });
    const resized=new WeakMap();let changed=0;
    for(const [src,a] of sources){
      const img=src.data,w=img.width||img.naturalWidth,h=img.height||img.naturalHeight;
      if(!w||!h||Math.max(w,h)<=a.limit)continue;
      try{
        const scale=a.limit/Math.max(w,h),W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
        let variants=resized.get(img);if(!variants){variants=new Map();resized.set(img,variants);}
        let cv=variants.get(a.limit);if(!cv){
          cv=document.createElement('canvas');cv.width=W;cv.height=H;
          const ctx=cv.getContext('2d');if(!ctx)throw Error('texture canvas unavailable');
          ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,W,H);variants.set(a.limit,cv);
          if(person){textureBudget.images++;textureBudget.originalPixels+=w*h;textureBudget.budgetPixels+=W*H;}else{textureBudget.worldImages++;textureBudget.worldOriginal+=w*h;textureBudget.worldBudget+=W*H;}
        }
        src.data=cv;for(const tex of a.textures)tex.needsUpdate=true;changed++;
      }catch(e){if(person)textureBudget.errors++;else textureBudget.worldErrors++;console.warn('mobile texture budget fallback',e);}
    }
    if(changed){if(person)textureBudget.sets++;else textureBudget.worldSets++;}
    return gltf;
  }
  function fitWorldTexture(tex,input){
    // Only in-game textures, never the real travel album or music.
    if(!/assets\/|machiya\.webp/.test(String(input)))return tex;
    const im=tex.image,w=im?.width||im?.naturalWidth,h=im?.height||im?.naturalHeight;
    tex.userData.r49StaticTexture=true;
    const limit=/surface-normal|normal|roughness/.test(String(input))?1024:1536;
    if(!w||!h||Math.max(w,h)<=limit)return tex;
    try{const f=limit/Math.max(w,h),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*f));cv.height=Math.max(1,Math.round(h*f));
      const a=cv.getContext('2d');a.imageSmoothingEnabled=true;a.imageSmoothingQuality='high';a.drawImage(im,0,0,cv.width,cv.height);
      tex.image=cv;tex.needsUpdate=true;textureBudget.worldImages++;textureBudget.worldOriginal+=w*h;textureBudget.worldBudget+=cv.width*cv.height;
    }catch(e){textureBudget.worldErrors++;}
    return tex;
  }
  const pending=[],stats={queued:0,started:0,finished:0,active:0,peak:0,firstReadyMs:0};
  function url(input){
    if(!input||/^(blob:|data:)/i.test(input))return input;
    const u=new URL(input,document.baseURI),base=new URL('.',document.baseURI);
    if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return input;
    if(mobileTexture)u.pathname=u.pathname.replace(/(\/assets\/gion\/road-(?:color|normal|rough))\.jpg$/, '$1-mobile.webp');
    u.searchParams.delete('t');u.searchParams.set('v',KYOTO_ASSET_VERSION);
    return u.href;
  }
  function priority(input){
    // R102: the three small, shared pedestrian rigs must be usable before
    // a phone reaches the first busy street, even when optional coach,
    // atlas or storefront decoders occupy the serial Apple queue.
    if(/road-r97\.webp/.test(input))return -.25;
    if(/(?:man|woman|business)-rig-r10-lod\.glb/.test(input))return -.18;
    if(/policeman|east-asian-man-head|green-coachwork|traffic\/(lead|opposite)/.test(input))return 0;
    // Core vehicles/police remain first. A small shared life texture or
    // low-LOD rig must not sit behind dozens of unrelated optional models.
    if(/(?:heads-r98\.glb|people-r98-atlas\.webp)/.test(input))return .45;
    if(/(?:merchant-display\.webp|shop-interior-life\.webp|shopfronts-r12\.webp)/.test(input))return .5;
    // Keep the accepted road/paving materials ahead of optional facade/cloth.
    // Police and core vehicle art remain priority 0; all work remains lazy.
    if(/assets\/gion\/road-(?:color|normal|rough)\.jpg/.test(input))return .6;
    if(/riverfronts|shopfronts-(?:city|hill|r12)|-r10-lod|crowd\.glb|traffic\//.test(input))return 1;
    if(/hill|machiya[23]?\.glb|wood-house\.glb|red-maple|geisha|kimono/.test(input))return 4;
    return 2;
  }
  function pump(){
    if(!allowed||document.hidden)return;
    const max=apple?1:2;
    while(active<max&&pending.length){
      pending.sort((a,b)=>a.priority-b.priority||a.seq-b.seq);
      const index=pending.findIndex(j=>!j.heavy||!activePeople);
      if(index<0)break;
      const j=pending.splice(index,1)[0];active++;if(j.heavy){activePeople++;textureBudget.peakPeopleDecodes=Math.max(textureBudget.peakPeopleDecodes,activePeople);}
      stats.active=active;stats.started++;stats.peak=Math.max(stats.peak,active);stats.queued=pending.length;
      Promise.resolve().then(j.load).then(j.resolve,j.reject).finally(()=>{
        active--;if(j.heavy)activePeople--;stats.active=active;stats.finished++;
        // Give the render loop a turn between decodes, especially on iPhone.
        setTimeout(pump,25);
      });
    }
  }
  function enqueue(input,load){
    return new Promise((resolve,reject)=>{pending.push({priority:priority(input),seq:seq++,heavy:apple&&personAsset(input),load,resolve,reject});stats.queued=pending.length;pump();});
  }
  // Fetch the small, self-contained GLBs together after first playable
  // paint. Network waiting must not occupy the single Apple decode slot.
  // Their actual GLTF texture/geometry parsing still uses that same queue.
  // Relative paths, immutable URL version and original fit budget are retained.
  function crowdGLB(input){
    if(!apple||typeof fetch!=='function'||!THREE.GLTFLoader?.prototype?.parseAsync)return new THREE.GLTFLoader().loadAsync(input);
    const href=url(input),base=new URL('.',href).href;
    return fetch(href,{cache:'force-cache'}).then(response=>{
      if(!response.ok)throw Error('crowd fetch '+response.status);
      return response.arrayBuffer();
    }).then(bytes=>enqueue(input,()=>new THREE.GLTFLoader().parseAsync(bytes,base).then(g=>fitPerson(g,false,false))))
    .catch(()=>new THREE.GLTFLoader().loadAsync(input));
  }
  function install(){
    THREE.DefaultLoadingManager.setURLModifier(url);
    // Only explicit optional asset loads are queued. Internal GLTF texture
    // loads use Loader.load(), so there is no nested queue/deadlock.
    for(const klass of [THREE.GLTFLoader,THREE.TextureLoader]){
      if(!klass?.prototype?.loadAsync)continue;
      const original=klass.prototype.loadAsync;
      klass.prototype.loadAsync=function(input,...args){return enqueue(input,()=>original.call(this,input,...args).then(result=>apple?(klass===THREE.GLTFLoader?fitPerson(result,personAsset(input),/green-coachwork/.test(String(input))):fitWorldTexture(result,input)):result));};
    }
  }
  function ready(){
    if(started)return;started=true;firstReady=performance.now();stats.firstReadyMs=firstReady;
    // Two RAFs allow the first playable canvas and controls to be painted.
    // A short task fallback avoids locking the queue on browser tab resume.
    const open=()=>{
      if(allowed)return;
      // Only the real user-selected standard/high mode prefetches this art.
      // Compact artifacts are not downloaded on the initial critical path.
      if(typeof gionCrowd!=='undefined'&&typeof qualityMode!=='undefined'&&qualityMode!=='eco')gionCrowd.preloadShared?.();
      allowed=true;pump();
    };
    requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(open,120)));
    setTimeout(open,800);
  }
  document.addEventListener('visibilitychange',pump);
  install();
  return {url,ready,crowdGLB,get allowed(){return allowed;},stats,textureBudget};
})();
