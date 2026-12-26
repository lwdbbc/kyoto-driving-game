'use strict';
// R42 original, non-musical vehicle sound. Continuous WebAudio sources
// follow actual RPM, pedals, wheel speed and season. No sample downloads,
// no soundtrack changes, no new physics, and no extra audio context.
const r42DrivingAudio=(()=>{
  const KEY='kyotoDriveSoundR42', levels={off:0,soft:.50,normal:.82,sport:1.28};
  const names={off:'关闭',soft:'轻柔',normal:'自然',sport:'运动'};
  let pref='normal',ctx=null,graph=null,last=-Infinity,lastMix=null,failed=false,monitor=null,samples=null;
  try{const p=localStorage.getItem(KEY);if(Object.prototype.hasOwnProperty.call(levels,p))pref=p;}catch{}
  const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
  const smooth=x=>{x=limit(x,0,1);return x*x*(3-2*x);};
  const silence=()=>({rpm:0,hz:0,engine:0,load:0,roll:0,wet:0,brake:0,total:0,shift:0,body:'off',speed:0});
  function ensure(){
    if(!ac||!master)return false;if(graph&&ctx===ac)return true;
    if(failed&&ctx===ac)return false;ctx=ac;failed=false;
    const nodes=[],make=(type)=>{const n=type();nodes.push(n);return n;};
    try{
      const bus=make(()=>ctx.createGain());bus.gain.value=0;bus.connect(master);
      const params={};
      const band=(source,name,type,frequency,q)=>{
        const f=make(()=>ctx.createBiquadFilter());f.type=type;f.frequency.value=frequency;f.Q.value=q;
        const g=make(()=>ctx.createGain());g.gain.value=0;source.connect(f);f.connect(g);g.connect(bus);params[name]={filter:f.frequency,gain:g.gain};return g;
      };
      // Four-cylinder firing cadence and mechanically related harmonics:
      // a pulse-shaped waveform rather than the earlier three fixed pure tones.
      const osc=make(()=>ctx.createOscillator());
      const re=new Float32Array(10),im=new Float32Array([0,1,.36,.59,.20,.16,.09,.07,.04,.02]);
      osc.setPeriodicWave(ctx.createPeriodicWave(re,im));osc.frequency.value=95;
      band(osc,'engine','lowpass',950,.65);
      const noise=make(()=>ctx.createBufferSource());
      // Seeded broadband noise with a little low-frequency body. Taper
      // ends to avoid loop discontinuities. No global RNG or asset changes.
      const len=Math.floor(ctx.sampleRate*1.75),buf=ctx.createBuffer(1,len,ctx.sampleRate),a=buf.getChannelData(0);
      let seed=19419,lp=0;
      for(let i=0;i<len;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const white=seed/2147483648-1;lp=.84*lp+.16*white;
        a[i]=(.58*white+.48*lp)*Math.min(1,i/128,(len-1-i)/128);
      }
      noise.buffer=buf;noise.loop=true;
      band(noise,'load','bandpass',370,.55);
      band(noise,'roll','bandpass',270,.50);
      band(noise,'wet','bandpass',1550,.70);
      band(noise,'brake','bandpass',1100,1.5);
      osc.start();noise.start();
      graph={bus,params,osc,noise,nodes};last=-Infinity;lastMix=silence();monitor=null;samples=null;
      return true;
    }catch(e){for(const n of nodes){try{n.stop?.();n.disconnect();}catch{}}failed=true;graph=null;return false;}
  }
  function clearParam(param,t,value=0){try{param.cancelScheduledValues(t);param.setValueAtTime(value,t);}catch{}}
  function stop(hard=false){
    lastMix=silence();last=-Infinity;
    if(!graph)return;
    const t=ctx.currentTime;
    if(hard||ctx.state!=='running')clearParam(graph.bus.gain,t);
    else{graph.bus.gain.cancelScheduledValues(t);graph.bus.gain.setTargetAtTime(0,t,.018);}
    for(const {gain} of Object.values(graph.params)){
      if(hard||ctx.state!=='running')clearParam(gain,t);
      else gain.setTargetAtTime(0,t,.04);
    }
  }
  function mix(p,out){
    const speed=Math.abs(p.v)*3.6,gas=limit(Number(p.gas)||0,0,1),brake=limit(Number(p.brake)||0,0,1);
    const driving=!!p.engine&&p.gear!==0&&!p.hand, moving=smooth((speed-.75)/7),
      rolling=smooth((speed-1.2)/72),rollFast=smooth((speed-3)/105),
      wet=typeof isRainR21==='function'&&isRainR21(),
      rpm=driving?limit((typeof r39Sport!=='undefined'?r39Sport.rpm(p):800+speed*32)||800,780,6800):0,
      load=driving?gas:0,shift=driving&&p.r39Drive?.active?limit(p.r39Drive.shift/.24,0,1):0,
      torqueDip=1-.42*Math.sin(Math.PI*shift), ext=out?1:.76;
    // Stationary engine idle stays silent (previously accepted behavior).
    // Roll can still be heard while coasting with engine off.
    const engine=driving?moving*(.013+.044*load+.011*rolling)*torqueDip:0;
    const combustion=driving?moving*(.015+.065*load)*torqueDip:0;
    const tires=rolling*(wet?.048:.061)+rollFast*.012;
    const spray=wet?rolling*(.072+.018*rolling):0;
    const braking=moving*smooth((brake-.15)/.85)*(.035+.024*rolling)*(wet?1.12:1);
    const values=[engine,combustion,tires,spray,braking].map(x=>x*levels[pref]*ext);
    // Budget independent from siren and music. Bound sum of gain targets
    // instead of compressing/ducking their buses.
    const sum=values.reduce((a,b)=>a+b,0),factor=sum>.19?.19/sum:1;
    const [e,l,r,w,b]=values.map(x=>x*factor);
    return {rpm,hz:driving?rpm/30:80,engine:e,load:l,roll:r,wet:w,brake:b,total:e+l+r+w+b,shift,
      body:out?'outside':'cabin',speed,engineCutoff:(out?1:.72)*(440+rpm*.20+load*480)*(pref==='sport'?1.16:1),loadCutoff:(out?1:.79)*(170+rpm*.075+load*110),
      rollCutoff:(out?1:.73)*(180+speed*5.2),wetCutoff:(out?1:.66)*(1100+speed*12),brakeCutoff:(out?1:.76)*(800+speed*9)};
  }
  function tick(p,paused,out,at){
    if(pref==='off'){if(graph&&lastMix?.total)stop(true);return true;}
    if(!ac||!master)return false;
    const audible=p?.go&&!p.finish&&!trip.ended&&!paused&&!muted&&!document.hidden;
    if(!audible){if(graph&&lastMix?.total>0)stop(true);return true;}
    if(ac.state!=='running'&&at===undefined)return true;
    if(!ensure())return false;const t=at??ctx.currentTime;
    if(t-last<.045&&t>=last)return true;last=t;
    const q=mix(p,out);lastMix=q;
    if(q.total<.0001){graph.bus.gain.setTargetAtTime(0,t,.035);}
    else graph.bus.gain.setTargetAtTime(1,t,.035);
    graph.osc.frequency.setTargetAtTime(Math.max(35,q.hz),t,.046);
    for(const name of ['engine','load','roll','wet','brake']){
      const v=graph.params[name];v.gain.setTargetAtTime(q[name],t,name==='engine'?.045:.075);
      v.filter.setTargetAtTime(Math.min(ctx.sampleRate*.45,q[name+'Cutoff']),t,.08);
    }
    return true;
  }
  function setLevel(v){
    if(!Object.prototype.hasOwnProperty.call(levels,v))return pref;pref=v;
    try{localStorage.setItem(KEY,v);}catch{}
    if(v==='off')stop(true);else last=-Infinity;
    syncUI();return pref;
  }
  function syncUI(){
    const el=document.getElementById('r42DriveSound'),hint=document.getElementById('r42DriveSoundHint');
    if(el)el.value=pref;
    if(hint)hint.textContent=pref==='off'?'仅关闭车辆动力、轮胎声；音乐、警笛、喇叭仍保留。':'发动机、换挡、轮胎与制动；背景音乐及警笛独立。';
  }
  function initMenu(){
    const a=document.getElementById('r42DriveSound');if(!a)return;
    a.addEventListener('change',e=>setLevel(e.target.value));syncUI();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initMenu,{once:true});else initMenu();
  // Lazy analyser/monitor for the game entry's real WebAudio verification.
  // It does not produce audible duplicate output.
  function stats(){
    if(graph&&!monitor){monitor=ctx.createAnalyser();monitor.fftSize=2048;graph.bus.connect(monitor);samples=new Float32Array(monitor.fftSize);}
    let rms=0;if(monitor){monitor.getFloatTimeDomainData(samples);for(const q of samples)rms+=q*q;rms=Math.sqrt(rms/samples.length);}
    return {level:pref,levelName:names[pref],context:ctx?.state||'none',ready:!!graph,failed,mix:lastMix||silence(),
      actual:graph?Object.fromEntries(Object.entries(graph.params).map(([k,v])=>[k,v.gain.value])):{},rms,busGain:graph?.bus.gain.value||0,
      sources:graph?2:0,bgm:typeof bgmAudio!=='undefined'?bgmAudio?.volume:null};
  }
  return {tick,stop,setLevel,getLevel:()=>pref,stats};
})();
window.r42DrivingAudio=r42DrivingAudio;
