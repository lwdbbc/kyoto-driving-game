'use strict';
// R20: single version key for direct static hosting. The release packer
// additionally nests all static paths under an immutable release directory.
const KYOTO_ASSET_VERSION='20261226r27d';
const startupR20=(()=>{
  let allowed=false,active=0,seq=0,started=false,firstReady=0;
  const pending=[],stats={queued:0,started:0,finished:0,active:0,peak:0,firstReadyMs:0};
  function url(input){
    if(!input||/^(blob:|data:)/i.test(input))return input;
    const u=new URL(input,document.baseURI),base=new URL('.',document.baseURI);
    if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return input;
    u.searchParams.delete('t');u.searchParams.set('v',KYOTO_ASSET_VERSION);
    return u.href;
  }
  function priority(input){
    if(/policeman|east-asian-man-head|green-coachwork|traffic\/(lead|opposite)/.test(input))return 0;
    if(/riverfronts|shopfronts-(?:city|r12)|-r10-lod|crowd\.glb|traffic\//.test(input))return 1;
    if(/hill|machiya[23]?\.glb|wood-house\.glb|red-maple|geisha|kimono/.test(input))return 4;
    return 2;
  }
  function pump(){
    if(!allowed||document.hidden)return;
    const max=2;
    while(active<max&&pending.length){
      pending.sort((a,b)=>a.priority-b.priority||a.seq-b.seq);
      const j=pending.shift();active++;stats.active=active;stats.started++;stats.peak=Math.max(stats.peak,active);stats.queued=pending.length;
      Promise.resolve().then(j.load).then(j.resolve,j.reject).finally(()=>{
        active--;stats.active=active;stats.finished++;
        // Give the render loop a turn between decodes, especially on iPhone.
        setTimeout(pump,25);
      });
    }
  }
  function enqueue(input,load){
    return new Promise((resolve,reject)=>{pending.push({priority:priority(input),seq:seq++,load,resolve,reject});stats.queued=pending.length;pump();});
  }
  function install(){
    THREE.DefaultLoadingManager.setURLModifier(url);
    // Only explicit optional asset loads are queued. Internal GLTF texture
    // loads use Loader.load(), so there is no nested queue/deadlock.
    for(const klass of [THREE.GLTFLoader,THREE.TextureLoader]){
      if(!klass?.prototype?.loadAsync)continue;
      const original=klass.prototype.loadAsync;
      klass.prototype.loadAsync=function(input,...args){return enqueue(input,()=>original.call(this,input,...args));};
    }
  }
  function ready(){
    if(started)return;started=true;firstReady=performance.now();stats.firstReadyMs=firstReady;
    // Two RAFs allow the first playable canvas and controls to be painted.
    // A short task fallback avoids locking the queue on browser tab resume.
    const open=()=>{if(allowed)return;allowed=true;pump();};
    requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(open,120)));
    setTimeout(open,800);
  }
  document.addEventListener('visibilitychange',pump);
  install();
  return {url,ready,get allowed(){return allowed;},stats};
})();
