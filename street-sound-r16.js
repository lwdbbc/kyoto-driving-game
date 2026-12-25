'use strict';
// Real field recordings, mixed in an existing Web Audio context only after
// owner interaction. No extra GPU work, no background fetch at game boot.
const streetSoundR16=(()=>{
  const paths={river:'river',crowd:'crowd',bird:'bird',traffic:'traffic',pass:'pass',shop:'shop'};
  const buffers=new Map(),failed=new Set(),playing=new Map(),passKeys=new Set();
  let loading=false,ready=false,ctx=null,bus=null,last=-Infinity,lastState=null,lastSim=-1,nextBird=0;
  const stats={loaded:0,failed:0,active:0,passes:0,muted:true,targets:{river:0,crowd:0,traffic:0,shop:0,bird:0,pass:0},pans:{},distances:{},mixPeak:0};
  const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const fall=(d,near,far)=>1-smooth((d-near)/(far-near));
  const food=new Set(['tea','cafe','coffee','dining','ramen','soba','bakery','deli','sweets','wagashi','inn']);
  const countPlaying=()=>[...playing.values()].filter(n=>n.gainTarget>.004).length;
  function audioAllowed(p,paused){
    return !!(ac&&master&&ac.state==='running'&&!muted&&!paused&&!document.hidden&&p?.go&&!p.finish&&
      !(typeof showingTour!=='undefined'&&showingTour)&&!(typeof trip!=='undefined'&&trip.ended));
  }
  function init(){
    if(ctx===ac&&bus)return;
    ctx=ac;bus=ctx.createGain();bus.gain.value=1;bus.connect(master);
    // Sequential decoding keeps mobile peak RAM small. MP3 data are same
    // origin and versioned, total payload below 0.85 MB. Missing files fail
    // independently; no startup or render-loop awaits.
    if(loading||ready)return;
    loading=true;(async()=>{
      for(const key of Object.keys(paths)){
        try{
          const response=await fetch(startupR20.url('./assets/audio/'+paths[key]+'.mp3'),{cache:'force-cache'});
          if(!response.ok)throw Error('HTTP '+response.status);
          const encoded=await response.arrayBuffer();
          const b=await new Promise((res,rej)=>{const promise=ctx.decodeAudioData(encoded,res,rej);if(promise?.catch)promise.catch(rej);});
          if(!b?.duration)throw Error('empty sound');buffers.set(key,b);stats.loaded=buffers.size;stats.birdReady=buffers.has('bird');
        }catch(e){failed.add(key);stats.failed=failed.size;console.warn('R16 optional sound',key,e.message);}
      }
      ready=true;loading=false;
    })();
  }
  function newVoice(id,key,loop,offset=0){
    const buf=buffers.get(key);if(!buf||!bus)return null;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=buf;source.loop=loop;filter.type='lowpass';filter.frequency.value=2200;filter.Q.value=.55;gain.gain.value=0;
    source.connect(filter);
    let pan=null;if(typeof ctx.createStereoPanner==='function'){pan=ctx.createStereoPanner();filter.connect(pan);pan.connect(gain);}else filter.connect(gain);
    gain.connect(bus);const n={id,key,source,filter,pan,gain,loop,gainTarget:0,expires:ctx.currentTime+Math.max(.1,buf.duration-offset)};
    playing.set(id,n);
    source.onended=()=>{if(playing.get(id)===n)playing.delete(id);try{source.disconnect();filter.disconnect();pan?.disconnect();gain.disconnect();}catch{}};
    try{source.start(0,Math.min(buf.duration-.03,Math.max(0,offset)));}catch(e){playing.delete(id);return null;}
    return n;
  }
  function target(n,g,p,cutoff){
    if(!n)return;
    const now=ctx.currentTime;n.gainTarget=clamp(g,0,.8);
    n.gain.gain.setTargetAtTime(n.gainTarget,now,.12);
    n.filter.frequency.setTargetAtTime(clamp(cutoff,450,7500),now,.18);
    if(n.pan)n.pan.pan.setTargetAtTime(clamp(p,-.94,.94),now,.15);
  }
  function stop(n,immediate=false){
    if(!n)return;try{
      const t=ctx.currentTime;n.gain.gain.cancelScheduledValues(t);
      if(immediate){n.gain.gain.setValueAtTime(0,t);n.source.stop();}else{n.gain.gain.setTargetAtTime(0,t,.045);n.source.stop(t+.22);}
    }catch{};playing.delete(n.id);
  }
  function suspend(immediate=true){
    if(bus&&ctx){try{bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setValueAtTime(0,ctx.currentTime);}catch{}}
    for(const n of playing.values())stop(n,immediate);
    playing.clear();passKeys.clear();last=-Infinity;nextBird=0;stats.active=0;stats.muted=true;
    for(const k of Object.keys(stats.targets))stats.targets[k]=0;
    stats.pans={};stats.distances={};
  }
  function locate(p,x,z){
    const dx=x-p.x,dz=z+p.s,d=Math.hypot(dx,dz);
    return {d,pan:d>.1?clamp((dx*Math.cos(p.a)-dz*Math.sin(p.a))/d*.92,-.94,.94):0};
  }
  function loop(key,g,pan,cutoff,d){
    stats.targets[key]=g;stats.pans[key]=pan;stats.distances[key]=d;
    let n=playing.get(key);
    if(g>.004&&!n)n=newVoice(key,key,true,(key==='crowd'?7:key==='shop'?2:0));
    if(n){target(n,g,pan,cutoff);
      if(g<.002){if(n.quietSince===undefined)n.quietSince=ctx.currentTime;if(ctx.currentTime-n.quietSince>1.5)stop(n);}
      else n.quietSince=undefined;
    }
  }
  function scenePeople(p){
    const a=[];
    if(typeof gionCrowd!=='undefined')for(const r of gionCrowd.people){const q=r.node?.g;if(q?.visible)a.push(q.position);}
    if(typeof routeLife!=='undefined')for(const r of routeLife.activeRigs?.()??[]){const q=r.rig?.g;if(q?.visible)a.push(q.position);}
    let sum=0,pan=0,d=999;
    for(const o of a){const q=locate(p,o.x,o.z),w=fall(q.d,3.5,22);sum+=w;pan+=q.pan*w;d=Math.min(d,q.d);}
    // If art is not ready or Eco is used, keep modest diffuse street
    // murmur in the existing retail corridor, not invisible point voices.
    if(sum<.05&&p.s>153&&p.s<246&&Math.abs(p.x)<11){sum=.9;pan=0;d=10;}
    return {strength:clamp(sum/5.5),pan:sum>0?pan/sum:0,d};
  }
  function nearestShop(p){
    let best={d:999,pan:0};
    const choose=o=>{if(!food.has(o.type))return;const q=locate(p,o.x,o.z);if(q.d<best.d)best=q;};
    for(const o of gionShopLife.state.shopDescriptions||[])choose(o);
    for(const o of routeShopR13.audioStores?.()||[])choose(o);
    // A modest place-specific source at the existing Gion café entrance
    // also works before the optional high-detail storefront atlas loads.
    if(!gionShopLife.state.shopDescriptions?.length)choose({type:'cafe',x:7.1,z:-164.76});
    return best;
  }
  function vehicles(p){
    const a=[];
    if(!p.passPending)a.push({id:'opposite-'+(p.passSerial||0),x:2.15,z:-passingS(p),a:PI,v:p.passSpeed??8.62});
    if(!ai.gone)a.push({id:'lead',x:ai.x,z:-ai.s,a:ai.a,v:ai.v||0});
    for(const c of extraTraffic)if(!c.pending)a.push({id:c.kind+'-'+(c.serial||0),x:c.x,z:-c.s,a:c.a,v:c.v||0});
    return a;
  }
  function passMix(p,carList,level,ext){
    // Two concurrent passing recordings at most; no repeated event for
    // the same vehicle until it has actually left the listening radius.
    const near=carList.map(c=>({...c,...locate(p,c.x,c.z)}));
    const keep=new Set(near.filter(c=>c.d<48).map(c=>c.id));
    for(const k of passKeys)if(!keep.has(k))passKeys.delete(k);
    let live=0,peak=0;
    for(const n of [...playing.values()])if(n.key==='pass'){
      const c=near.find(o=>o.id===n.carId);
      if(!c||c.d>48||ctx.currentTime>n.expires){stop(n);continue;}
      const g=.75*level*fall(c.d,4,36)*clamp(c.v/3.5,.18,1);
      target(n,g,c.pan,ext?5200:2350);peak=Math.max(peak,g);live++;
    }
    if(live<2&&buffers.has('pass')){
      const pvx=-Math.sin(p.a)*(p.v||0),pvz=-Math.cos(p.a)*(p.v||0);
      for(const c of near.sort((a,b)=>a.d-b.d)){
        if(live>=2||passKeys.has(c.id)||c.d>42||c.v<.7)continue;
        const dx=c.x-p.x,dz=c.z+p.s,vx=-Math.sin(c.a)*c.v-pvx,vz=-Math.cos(c.a)*c.v-pvz;
        const v2=vx*vx+vz*vz;if(v2<5)continue;
        const eta=-(dx*vx+dz*vz)/v2,closest=Math.hypot(dx+eta*vx,dz+eta*vz);
        if(eta<-.3||eta>4.0||closest>10)continue;
        const n=newVoice('pass:'+c.id,'pass',false,Math.max(0,4.1-Math.max(0,eta)));
        if(!n)continue;n.carId=c.id;passKeys.add(c.id);stats.passes++;live++;
        const g=.75*level*fall(c.d,4,36)*clamp(c.v/3.5,.18,1);
        target(n,g,c.pan,ext?5200:2350);peak=Math.max(peak,g);
      }
    }
    stats.targets.pass=peak;stats.pans.pass=near.length?near.sort((a,b)=>a.d-b.d)[0].pan:0;
    stats.distances.pass=near.length?near[0].d:999;
  }
  function update(p,paused,external){
    if(!audioAllowed(p,paused)){if(!stats.muted||playing.size)suspend();return;}
    if(!bus)init();
    const now=ctx.currentTime;
    if(p!==lastState||p.time+1<lastSim){suspend();lastState=p;last=-Infinity;}
    lastSim=p.time;
    if(stats.muted){stats.muted=false;bus.gain.setTargetAtTime(1,now,.07);}
    if(now-last<.095)return;last=now;
    const ext=!!external,cabin=ext?1:.61,musicPlaying=!!(bgmAudio&&!bgmAudio.paused&&shouldPlayBgm());
    const ambient=cabin*(musicPlaying?.82:1);
    // Kamo river spans world z=-151.5 to -32.5; no waterfall in town.
    const riverD=Math.hypot(Math.max(0,32.5-p.s,p.s-151.5),Math.max(0,Math.abs(p.x)-62));
    loop('river',ambient*.42*fall(riverD,6,38),p.x<0?.26:-.26,ext?4600:1700,riverD);
    const people=scenePeople(p);
    loop('crowd',ambient*.56*people.strength,people.pan,ext?2450:1200,people.d);
    const shop=nearestShop(p),shopStrength=fall(shop.d,3.5,19);
    // The 04 excerpt is from owner's existing playlist. Avoid a duplicate
    // of the same tune if that particular radio track is already playing.
    const sameMusic=musicPlaying&&bgmTrackIdx===3;
    loop('shop',sameMusic?0:ambient*(musicPlaying?.23:.38)*shopStrength,shop.pan,ext?2900:1350,shop.d);
    const cars=vehicles(p).map(c=>({...c,...locate(p,c.x,c.z)}));
    let flow=0,pan=0,nearest=999;
    for(const c of cars){const w=fall(c.d,7,60)*clamp(c.v/7,0,1);flow+=w;pan+=w*c.pan;nearest=Math.min(nearest,c.d);}
    loop('traffic',ambient*.27*clamp(flow/1.5),flow>0?pan/flow:0,ext?3500:1450,nearest);
    passMix(p,cars,ambient,ext);
    let birdD=999,birdPan=0;
    if(p.s<164&&Math.abs(p.x)<32){const q=locate(p,p.x<0?9:-9,-clamp(p.s,38,145));birdD=q.d;birdPan=q.pan;}
    else if(p.x<-145){const q=locate(p,p.x-5,-p.s+(Math.sin(p.x*.037)>0?8:-8));birdD=q.d;birdPan=q.pan;}
    const birdLevel=ambient*.58*fall(birdD,6,29)*(currentAtmos==='rain'?.16:currentAtmos==='dusk'?.26:1);
    let bird=playing.get('bird');
    if(!bird&&birdLevel>.10&&now>=nextBird&&buffers.has('bird')){
      bird=newVoice('bird','bird',false,0);nextBird=now+23+(Math.abs(Math.sin(p.time*.19))*9);
    }
    if(bird){target(bird,birdLevel,birdPan,ext?6500:3100);if(birdLevel<.005)stop(bird);}
    stats.targets.bird=bird?birdLevel:0;stats.pans.bird=birdPan;stats.distances.bird=birdD;
    stats.active=countPlaying();stats.mixPeak=Math.max(stats.mixPeak,...Object.values(stats.targets));
  }
  // Level inspection uses an analyser attached to the actual mix, only
  // when explicitly requested by diagnostics/tests. No persistent meter
  // or analyser adds overhead in normal play.
  function createMonitor(){if(!bus||!ctx)return null;const a=ctx.createAnalyser();a.fftSize=2048;bus.connect(a);return a;}
  return {update,suspend,stats,createMonitor};
})();
