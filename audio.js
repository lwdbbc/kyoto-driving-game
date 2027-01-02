'use strict';
let ac,
  master,
  cabinFilter,
  cabinCutoff,
  voices = [],
  muted = false,
  audioReady = false,
  lastClick = -1;

// 精选 7 首用户完整原版京都音乐（已移除 16 分钟超长文件，随机不重复轮播，按需流式加载不占内存）
const KYOTO_PLAYLIST = [
  { id: '01', name: '漫行京都', kind: '歌曲', src: './music/01.mp3?v=20261226r27c', dur: '02:22' },
  { id: '02', name: '远山回响', kind: '歌曲', src: './music/02.mp3?v=20261226r27c', dur: '04:28' },
  { id: '03', name: '归途晚风', kind: '歌曲', src: './music/03.mp3?v=20261226r27c', dur: '02:20' },
  { id: '04', name: '青枫微风', kind: '器乐', src: './music/04.mp3?v=20261226r27c', dur: '03:38' },
  { id: '05', name: '东山清音', kind: '器乐', src: './music/05.mp3?v=20261226r27c', dur: '03:54' },
  { id: '06', name: '岚山暮色', kind: '器乐', src: './music/06.mp3?v=20261226r27c', dur: '03:50' },
  { id: '07', name: '鸭川晨曲', kind: '器乐', src: './music/07.mp3?v=20261226r27c', dur: '06:40' },
];

let bgmAudio = null,
  bgmTrackIdx = -1,
  bgmQueue = [],
  bgmWanted = false,
  bgmUserPaused = false,
  bgmTargetVol = 0.64,
  bgmFadeTimer = 0;

function clearFadeTimer() {
  if (bgmFadeTimer) {
    clearInterval(bgmFadeTimer);
    bgmFadeTimer = 0;
  }
}

function shuffleTrackQueue(avoidIdx = -1) {
  const arr = KYOTO_PLAYLIST.map((_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr[0] === avoidIdx) {
    const swap = 1 + Math.floor(Math.random() * (arr.length - 1));
    [arr[0], arr[swap]] = [arr[swap], arr[0]];
  }
  return arr;
}

function shouldPlayBgm() {
  return (
    bgmWanted &&
    !bgmUserPaused &&
    !muted &&
    !document.hidden &&
    !(typeof paused !== 'undefined' && paused)
  );
}

function stopAllAudioNow() {
  r105FuelAudio.stop();
  window.r40PoliceAudio?.stop(true);
  window.r42DrivingAudio?.stop(true);
  if(typeof streetSoundR16!=='undefined')streetSoundR16.suspend();
  clearFadeTimer();
  if (bgmAudio) {
    try {
      bgmAudio.pause();
    } catch {}
  }
  if (ac && ac.state === 'running') {
    try {
      if (master) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(0, ac.currentTime); }
      ac.suspend().catch(()=>{});
    } catch {}
  }
}

function ensureBgmAudio() {
  if (bgmAudio) return bgmAudio;
  bgmAudio = new Audio();
  bgmAudio.preload = 'none';
  bgmAudio.loop = false;
  bgmAudio.volume = 0;

  // 曲首 1.2s 轻柔淡入、曲尾 2.8s 轻柔淡出（不裁剪曲目，完整播放到最后）
  bgmAudio.addEventListener('timeupdate', () => {
    if (!bgmAudio || !shouldPlayBgm()) return;
    const d = bgmAudio.duration;
    const t = bgmAudio.currentTime;
    if (Number.isFinite(d) && d > 10) {
      const rem = d - t;
      if (rem < 2.8) {
        bgmAudio.volume = Math.max(0, Math.min(1, (rem / 2.8) * bgmTargetVol));
      } else if (t < 1.2) {
        bgmAudio.volume = Math.max(0.02, Math.min(1, (t / 1.2) * bgmTargetVol));
      } else {
        bgmAudio.volume = bgmTargetVol;
      }
    }
  });

  // 完整播完后自动播放队列中下一首（一轮内绝不重复）
  bgmAudio.addEventListener('ended', () => {
    if (!bgmWanted || bgmUserPaused) return;
    nextBgmTrack(true);
  });

  bgmAudio.addEventListener('error', () => {
    if (!bgmWanted || bgmUserPaused || KYOTO_PLAYLIST.length < 2) return;
    setTimeout(() => nextBgmTrack(false), 700);
  });
  return bgmAudio;
}

function syncBgmUI() {
  if (typeof window.refreshMusicPickerUI === 'function') {
    window.refreshMusicPickerUI();
  }
}

function playSelectedBgm() {
  const track = KYOTO_PLAYLIST[bgmTrackIdx];
  if (!track || !bgmAudio || !shouldPlayBgm()) return;
  if (bgmAudio.getAttribute('src') !== track.src) bgmAudio.src = track.src;
  const pending = bgmAudio.play();
  if (pending) pending.catch(() => {});
}

function playBgmIndex(idx, announce = true) {
  if (idx < 0 || idx >= KYOTO_PLAYLIST.length) idx = 0;
  bgmTrackIdx = idx;
  bgmWanted = true;
  bgmUserPaused = false;
  bgmQueue = bgmQueue.filter((n) => n !== idx);
  const tr = KYOTO_PLAYLIST[idx];
  const elAudio = ensureBgmAudio();
  clearFadeTimer();
  try {
    elAudio.pause();
    // Keep a silent selection pending until playback is allowed.
    if (elAudio.getAttribute('src') === tr.src) elAudio.currentTime = 0;
    elAudio.volume = shouldPlayBgm() ? 0.04 : 0;
    if (shouldPlayBgm()) {
      playSelectedBgm();
      let step = 0;
      bgmFadeTimer = setInterval(() => {
        step++;
        if (!bgmAudio || !shouldPlayBgm()) {
          clearFadeTimer();
          return;
        }
        bgmAudio.volume = Math.min(bgmTargetVol, (step / 10) * bgmTargetVol);
        if (step >= 10) clearFadeTimer();
      }, 100);
    }
  } catch {}
  if (announce && typeof flash === 'function') {
    flash('🎵 正在播放：《' + tr.name + '》(' + tr.kind + ' · 完整版 ' + tr.dur + ')', 2.4);
  }
  syncBgmUI();
  return tr;
}

function nextBgmTrack(announce = true) {
  if (!bgmQueue.length) bgmQueue = shuffleTrackQueue(bgmTrackIdx);
  const next = bgmQueue.shift();
  const tr = playBgmIndex(next, false);
  if (announce && tr && typeof flash === 'function') {
    flash('🎵 随机切歌：《' + tr.name + '》(' + tr.kind + ' · ' + tr.dur + ')', 2.2);
  }
  return tr;
}

function selectBgmTrack(idx, announce = true) {
  audioStart();
  if (muted) {
    muted = false;
    if (document.getElementById('wave')) {
      document.getElementById('wave').setAttribute('d', 'M16 8q4 4 0 8m3-11q7 7 0 14');
    }
  }
  return playBgmIndex(idx, announce);
}

function toggleBgmPause() {
  bgmUserPaused = !bgmUserPaused;
  clearFadeTimer();
  if (bgmUserPaused) {
    if (bgmAudio) {
      try {
        bgmAudio.pause();
      } catch {}
    }
    if (typeof flash === 'function') flash('⏸ 背景音乐已暂停', 1.6);
  } else {
    audioStart();
    if (muted) {
      muted = false;
      if (document.getElementById('wave')) {
        document.getElementById('wave').setAttribute('d', 'M16 8q4 4 0 8m3-11q7 7 0 14');
      }
    }
    if (bgmTrackIdx < 0) startJapaneseBgm(true, true);
    else if (bgmAudio && shouldPlayBgm()) {
      bgmAudio.volume = bgmTargetVol;
      playSelectedBgm();
    }
    if (typeof flash === 'function') flash('▶ 已恢复播放背景音乐', 1.6);
  }
  syncBgmUI();
}

function startJapaneseBgm(randomize = false, announce = false) {
  bgmWanted = true;
  if (bgmUserPaused) return;
  if (randomize || bgmTrackIdx < 0) {
    bgmQueue = shuffleTrackQueue(bgmTrackIdx);
    const first = bgmQueue.shift();
    playBgmIndex(first, announce);
  } else {
    const elAudio = ensureBgmAudio();
    if (shouldPlayBgm() && elAudio.paused) {
      elAudio.volume = bgmTargetVol;
      playSelectedBgm();
    }
    syncBgmUI();
  }
}

function getBgmState() {
  return {
    tracks: KYOTO_PLAYLIST,
    current: bgmTrackIdx,
    playing: !!(bgmAudio && !bgmAudio.paused && shouldPlayBgm()),
    userPaused: bgmUserPaused,
    muted,
  };
}

// 切后台、锁屏、切换标签页或离开页面时，立即停止音乐与引擎声，绝不后台偷跑
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAllAudioNow();
  } else {
    if (ac && !muted && !(typeof paused!=='undefined'&&paused) && (ac.state === 'suspended'||ac.state==='interrupted')) {
      try {
        ac.resume().catch(()=>{});
      } catch {}
    }
    if (shouldPlayBgm() && bgmAudio && bgmTrackIdx >= 0 && bgmAudio.paused) {
      bgmAudio.volume = bgmTargetVol;
      playSelectedBgm();
    }
  }
  syncBgmUI();
});
window.addEventListener('pagehide', stopAllAudioNow);
window.addEventListener('beforeunload', stopAllAudioNow);

function unlockMobileAudio(ctx) {
  try {
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(()=>{});
    const b = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(ctx.destination);
    src.start(0);
  } catch {}
}

function audioStart(ctx) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx && !ctx) return false;
  if (ac) {
    if (!ctx && !muted && !document.hidden) unlockMobileAudio(ac);
    audioReady = ac.state === 'running';
    if (shouldPlayBgm() && bgmAudio && bgmAudio.paused && bgmTrackIdx >= 0) {
      bgmAudio.volume = bgmTargetVol;
      playSelectedBgm();
    }
    return true;
  }
  try {
    ac = ctx || new Ctx();
  } catch {
    return false;
  }
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.82;
  cabinFilter = ac.createBiquadFilter();
  cabinFilter.type = 'lowpass';
  cabinFilter.Q.value = 0.6;
  cabinCutoff = 2400;
  cabinFilter.frequency.value = cabinCutoff;
  master.connect(cabinFilter);
  cabinFilter.connect(ac.destination);

  // 彻底避开 50~150Hz 交流电嗡嗡频段：使用纯净中高次柔和静音混动车声，且停车怠速时完全 0 静音
  for (let [freq, kind] of [
    [168, 'sine'],
    [252, 'sine'],
    [336, 'sine'],
  ]) {
    let source = ac.createOscillator();
    source.type = kind;
    source.frequency.value = freq;
    let control = source.frequency;
    let lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;
    source.connect(lp);
    source.start();
    let gain = ac.createGain();
    gain.gain.value = 0;
    lp.connect(gain);
    gain.connect(master);
    voices.push({ gain: gain.gain, control, freq });
  }
  if (!ctx && !muted && !document.hidden) unlockMobileAudio(ac);
  audioReady = ac.state === 'running';
  // AudioContext unlock alone must never start a random download.
  if (shouldPlayBgm() && bgmAudio && bgmAudio.paused) {
    bgmAudio.volume = bgmTargetVol;
    playSelectedBgm();
  }
  return true;
}

function autoUnlockHandler() {
  if (!muted && !document.hidden) audioStart();
  if (ac && ac.state === 'running') {
    audioReady = true;
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((ev) =>
      document.removeEventListener(ev, autoUnlockHandler, true),
    );
  }
}
['pointerdown', 'touchstart', 'click', 'keydown'].forEach((ev) =>
  document.addEventListener(ev, autoUnlockHandler, { capture: true, passive: true }),
);

function tone(hz, dur, amp, when, type = 'sine') {
  if (!ac || muted || document.hidden) return;
  try {
    if (ac.state !== 'running') ac.resume();
    let t0 = when ?? ac.currentTime;
    let osc = ac.createOscillator(),
      gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(amp, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  } catch {}
}

function playSoundChime() {
  if (!ac || muted) return;
  const now = ac.currentTime + 0.01;
  tone(587.33, 0.35, 0.12, now, 'sine');
  tone(880.0, 0.45, 0.1, now + 0.1, 'sine');
}

// 真实日系轿车双音汽车喇叭（400Hz + 500Hz）
function playCarHorn() {
  audioStart();
  if (!ac || muted) return;
  try {
    if (ac.state !== 'running') ac.resume();
    const now = ac.currentTime + 0.005;
    const dur = 0.34;
    const flt = ac.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(920, now);
    flt.Q.setValueAtTime(1.1, now);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.025);
    g.gain.setValueAtTime(0.28, now + dur - 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    flt.connect(g);
    g.connect(master);
    for (const hz of [400, 500]) {
      const osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz, now);
      osc.connect(flt);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  } catch {}
}
// R40 original continuous two-tone game SFX. The audible sources are
// live vehicle poses, never a static warning timer. This bus is independent
// of HTMLAudio music; it caps itself rather than ducking the soundtrack.
const r40PoliceAudio=(()=>{
  const KEY='kyotoPoliceSirenR40',MAX_GAIN=.062;
  let enabled=true,ctx=null,bus=null,analyser=null,buffer=null,busMuted=false;
  let channels=new Map(),lastMix=[],lastWhy='idle';
  // R49's four local original Mandarin recordings play through the
  // unlocked game AudioContext, not iOS installed voice availability.
  const phrases={initial:'前方车辆，请减速停车，配合检查。',refusal:'再次警告！请立即停车！',renewed:'警戒升级！增援警车已到达，请停车！',block:'前方已封堵！立即停车！'};
  const hailBuffers=new Map(),hailLoads=new Map(),hailPlayed=new Set(),hailEvents=[];
  let hailOwner=null,hailKey='',hailAt=-Infinity,hailUtterance=null,hailStatus='idle',hailCount=0,hailSource=null,hailNodes=[],hailPending=false,hailToken=0;
  function disconnectHail(){
    for(const node of hailNodes)node.disconnect();
    hailNodes=[];hailSource=null;
  }
  function cancelHail(){
    hailToken++;hailPending=false;
    if(hailSource){hailSource.onended=null;try{hailSource.stop();}catch{}disconnectHail();}
    if(hailUtterance){try{window.speechSynthesis?.cancel();}catch{}hailUtterance=null;}
  }
  function radioClip(context,voice){
    const edge=Math.round(voice.sampleRate*.095);
    const clip=context.createBuffer(1,voice.length+edge*2,voice.sampleRate);
    const samples=clip.getChannelData(0);
    for(let channel=0;channel<voice.numberOfChannels;channel++){
      const input=voice.getChannelData(channel);
      for(let i=0;i<input.length;i++)samples[i+edge]+=input[i]/voice.numberOfChannels;
    }
    for(let i=0;i<edge;i++){
      const envelope=Math.sin(Math.PI*i/edge)*.043;
      samples[i]=(Math.random()*2-1)*envelope;
      samples[edge+voice.length+i]=(Math.random()*2-1)*envelope*.65;
    }
    return clip;
  }
  function loadHail(stage){
    if(hailBuffers.has(stage))return Promise.resolve(hailBuffers.get(stage));
    if(hailLoads.has(stage))return hailLoads.get(stage);
    const context=ctx;
    const task=fetch(startupR20.url('./assets/audio/police-r49-'+stage+'.mp3')).then(r=>{if(!r.ok)throw Error('voice asset '+r.status);return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)).then(voice=>{const buf=radioClip(context,voice);hailBuffers.set(stage,buf);return buf;}).finally(()=>hailLoads.delete(stage));
    hailLoads.set(stage,task);return task;
  }
  function fallbackHail(stage,token){
    if(token!==hailToken||!window.speechSynthesis||typeof window.SpeechSynthesisUtterance!=='function'){hailStatus='unavailable';return;}
    try{const u=new SpeechSynthesisUtterance(phrases[stage]);u.lang='zh-CN';u.volume=.22;u.rate=.94;
      const voices=window.speechSynthesis.getVoices?.()||[],zh=voices.find(v=>/^zh/i.test(v.lang));if(zh)u.voice=zh;
      hailUtterance=u;u.onend=u.onerror=()=>{if(hailUtterance===u){hailUtterance=null;hailStatus='ended';}};window.speechSynthesis.speak(u);hailStatus='fallback';
    }catch{hailStatus='unavailable';}
  }
  function hail(p,poses){
    const c=trip?.flags?.r35Case;
    if(!c||c.done||!poses.some(q=>q.d<55)){if(hailSource||hailPending||hailUtterance)cancelHail();return;}
    if(hailOwner!==c){cancelHail();hailOwner=c;hailPlayed.clear();hailKey='';hailAt=-Infinity;}
    const round=c.round||1,initial=round===1?'initial':'renewed';
    const desired=(c.stopOrder||c.stage==='checkpoint'||c.stage==='front-lock'||c.stage==='terminal-close'||c.stage==='terminal-wait')?'block':round>1&&!hailPlayed.has(round+':renewed')?'renewed':c.refusalMarked?'refusal':initial;
    // First alert is never repeated, and each subsequent round earns its
    // different escalation line. One voice at a time, music untouched.
    const stage=!hailPlayed.has(round+':'+initial)&&desired!=='block'?initial:desired;
    const key=round+':'+stage;
    if(hailPlayed.has(key)||hailPending||hailSource||hailUtterance||p.time-hailAt<1.35)return;
    hailPlayed.add(key);hailKey=key;hailAt=p.time;hailPending=true;hailStatus='loading';
    const token=++hailToken;
    loadHail(stage).then(buf=>{
      if(token!==hailToken)return;
      hailPending=false;
      if(!enabled||muted||paused||trip.ended||document.hidden||trip.flags.r35Case!==c||c.done||ctx.state!=='running')return;
      const src=ctx.createBufferSource(),high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter();
      const compressor=ctx.createDynamicsCompressor(),gain=ctx.createGain();
      src.buffer=buf;
      high.type='highpass';high.frequency.value=370;high.Q.value=.6;
      low.type='lowpass';low.frequency.value=2650;low.Q.value=.66;
      compressor.threshold.value=-21;compressor.ratio.value=3;
      gain.gain.value=.38;
      hailNodes=[src,high,low,compressor,gain];
      hailNodes.forEach((node,i)=>node.connect(hailNodes[i+1]||master));
      hailSource=src;
      src.onended=()=>{if(hailSource===src){disconnectHail();hailStatus='ended';}};
      src.start();hailCount++;hailStatus='local-playing';
      // Prewarm the later short local clips sequentially only after a real
      // pursuit starts. The final block line need not wait for a network RTT.
      if(stage==='initial'){loadHail('refusal').then(()=>loadHail('block')).then(()=>loadHail('renewed')).catch(()=>{});}hailEvents.push({key,stage,time:p.time,duration:buf.duration});if(hailEvents.length>24)hailEvents.shift();
    }).catch(()=>{if(token===hailToken){hailPending=false;fallbackHail(stage,token);}});
  }

  try{enabled=localStorage.getItem(KEY)!=='off';}catch{}
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  const now=()=>ctx?.currentTime||0;
  function meter(){
    if(!analyser||!buffer)return 0;
    analyser.getFloatTimeDomainData(buffer);
    return Math.sqrt(buffer.reduce((sum,x)=>sum+x*x,0)/buffer.length);
  }
  function disconnect(v){
    if(!v)return;
    for(const node of [v.lfo,v.depth,v.tone,v.filter,v.gain,v.pan]){
      try{node?.disconnect();}catch{}
    }
  }
  function closeVoice(v,hard=false){
    if(!v)return;
    const t=v.ctx.currentTime,immediate=hard||v.ctx.state!=='running';
    try{
      v.gain.gain.cancelScheduledValues(t);
      if(immediate)v.gain.gain.setValueAtTime(0,t);
      else v.gain.gain.setTargetAtTime(0,t,.018);
      // Stop both oscillators; a later case gets a new independent voice.
      // A suspended context is disconnected now, so no old pulse can resume.
      v.tone.stop(t+(immediate?0:.09));v.lfo.stop(t+(immediate?0:.09));
    }catch{}
    if(immediate)disconnect(v);
  }
  function stop(hard=false,why='stop'){
    cancelHail();
    for(const v of channels.values())closeVoice(v,hard);
    channels.clear();lastMix=[];lastWhy=why;
    if(hard&&bus){try{bus.gain.cancelScheduledValues(0);bus.gain.value=0;busMuted=true;}catch{}}
  }
  function ensure(){
    if(!ac||!master||ac.state!=='running')return false;
    if(ctx===ac&&bus)return true;
    stop(true,'context-change');
    try{bus?.disconnect();analyser?.disconnect();}catch{}
    ctx=ac;bus=ctx.createGain();bus.gain.value=1;busMuted=false;
    // Analyser is one inexpensive pass-through node; its measured signal
    // is useful for the browser test and no extra playback is added.
    analyser=ctx.createAnalyser();analyser.fftSize=512;
    buffer=new Float32Array(analyser.fftSize);
    bus.connect(analyser);analyser.connect(master);return true;
  }
  function createVoice(id){
    const v={ctx,id};
    v.tone=ctx.createOscillator();v.tone.type='triangle';
    v.tone.frequency.value=id==='primary'?805:773;
    v.lfo=ctx.createOscillator();v.lfo.frequency.value=id==='primary'?1.06:1.18;
    // Soft, two-tone alternating siren instead of hard frequency clicks.
    // Odd harmonics flatten each half-cycle while keeping the transitions
    // phase-continuous. Secondary vehicle is slightly different in pitch.
    try{
      v.lfo.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,0,.29,0,.12])));
    }catch{v.lfo.type='sine';}
    v.depth=ctx.createGain();v.depth.gain.value=id==='primary'?112:105;
    v.lfo.connect(v.depth);v.depth.connect(v.tone.frequency);
    v.filter=ctx.createBiquadFilter();v.filter.type='lowpass';v.filter.Q.value=.52;v.filter.frequency.value=1250;
    v.gain=ctx.createGain();v.gain.gain.value=0;
    v.tone.connect(v.filter);v.filter.connect(v.gain);
    if(typeof ctx.createStereoPanner==='function'){
      v.pan=ctx.createStereoPanner();v.pan.pan.value=0;v.gain.connect(v.pan);v.pan.connect(bus);
    }else v.gain.connect(bus);
    v.tone.onended=()=>disconnect(v);
    v.tone.start();v.lfo.start();v.last=-Infinity;v.target=0;v.cutoff=1250;v.panning=0;
    channels.set(id,v);return v;
  }
  function primaryPose(c){
    if(typeof impoundScene==='undefined'||!impoundScene.active)return null;
    if(c&&!c.done&&!['search','review','intercept','released','detained','evaded'].includes(c.stage)){
      if(c.spawned!==false&&impoundScene.phase!=='evaded')return impoundScene;
      return null;
    }
    // Keep older parking-police movement sound, but never officer walk or
    // stationary inspection. Its historical phase names are independent.
    if(['approaching','tailing','re_pursuit','ambush_approach'].includes(impoundScene.phase))return impoundScene;
    return null;
  }
  function activePoses(p){
    const f=trip?.flags||{},c=f.r35Case,poses=[];
    // A physical review, completed case, or locked player is silent even
    // if a second patrol mesh has not yet been hidden in the same frame.
    if(f.trapped||f.impounded||c&&!c.done&&['review','intercept','detained','patrol'].includes(c.stage))return poses;
    const first=primaryPose(c);
    if(first)poses.push(['primary',first]);
    else if(c&&!c.done&&typeof r35Enforcement!=='undefined'&&typeof r35Enforcement.r102IncomingPose==='function'){
      const incoming=r35Enforcement.r102IncomingPose(p);
      if(incoming)poses.push(['primary',incoming]);
    }
    if(c&&!c.done&&typeof window.r40SupportPolicePose==='function'){
      try{const second=window.r40SupportPolicePose();if(second&&second.active!==false)poses.push(['support',second]);}catch{}
    }
    if(c?.r65Chasing&&!c.done){const extra=r35Enforcement.r62ExtraPose();if(extra)poses.push(['reinforcement',extra]);}
    return poses.filter(([id,q])=>Number.isFinite(q.x)&&Number.isFinite(q.s))
      .map(([id,q])=>({id,dx:q.x-p.x,ds:q.s-p.s,d:Math.hypot(q.x-p.x,q.s-p.s),incoming:!!q.incoming,gainFade:q.gainFade??1}));
  }
  function tick(p,isPaused=false,external=false,at){
    if(!enabled||muted||isPaused||document.hidden||!p?.go||p.finish||trip?.ended||typeof showingTour!=='undefined'&&showingTour){
      if(channels.size||hailUtterance||hailSource||hailPending)stop(true,!enabled?'disabled':trip?.ended?'ended':isPaused?'paused':muted?'muted':'inactive');
      return;
    }
    // R92: lazy prewarm the small recorded stop order after the real game
    // begins and AudioContext is unlocked, not on the initial page load.
    // The clip is decoded before a first inspection whenever possible.
    if(!hailBuffers.has('initial')&&!hailLoads.has('initial')&&ensure())loadHail('initial').catch(()=>{});
    let poses=activePoses(p);
    if(!poses.length){
      if(channels.size||hailUtterance||hailSource||hailPending)stop(true,'no-active-police');
      else {lastMix=[];lastWhy='no-active-police';}
      return;
    }
    if(!ensure()){if(channels.size||hailUtterance||hailSource||hailPending)stop(true,'audio-unavailable');return;}
    hail(p,poses.filter(q=>!q.incoming));
    const t=ctx.currentTime;
    // Do not rely on AudioParam.value reflecting previous scheduled events.
    // Reopen the bus explicitly after a stop, including same-context recontact.
    if(busMuted){bus.gain.cancelScheduledValues(0);bus.gain.value=1;busMuted=false;}
    const ext=external?1:.67;
    poses=poses.map(q=>{
      // A gradual geometric roll-off and distance-related high frequency
      // loss. A physically distant/escaped car cannot keep a loud siren.
      const raw=.059*ext/Math.pow(1+q.d/12,1.39)*(1-smooth((q.d-67)/27))*q.gainFade;
      const lateral=q.dx*Math.cos(p.a||0)+q.ds*Math.sin(p.a||0);
      return {...q,raw,cutoff:external?700+1500/(1+q.d/20):470+730/(1+q.d/20),pan:clamp(lateral/Math.max(4,q.d)*.62,-.62,.62)};
    }).filter(q=>q.raw>.0004);
    const total=poses.reduce((sum,q)=>sum+q.raw,0),scale=total>MAX_GAIN?MAX_GAIN/total:1;
    for(const [id,v] of channels)if(!poses.some(q=>q.id===id)){
      closeVoice(v,false);channels.delete(id);
    }
    lastMix=poses.map(q=>{
      const obj={id:q.id,distance:q.d,targetGain:q.raw*scale,cutoff:q.cutoff,pan:q.pan,...(q.incoming?{incoming:true}:{})};
      let v=channels.get(q.id);
      try{
        if(!v)v=createVoice(q.id);
        // Limit AudioParam event churn while preserving smooth positional
        // changes. Each active oscillator itself is uninterrupted.
        if(t-v.last>.042||Math.abs(v.target-obj.targetGain)>.009){
          v.gain.gain.setTargetAtTime(obj.targetGain,t,.065);
          v.filter.frequency.setTargetAtTime(q.cutoff,t,.09);
          if(v.pan)v.pan.pan.setTargetAtTime(q.pan,t,.075);
          v.last=t;v.target=obj.targetGain;v.cutoff=q.cutoff;v.panning=q.pan;
        }
      }catch{}
      return obj;
    });
    lastWhy=poses.length?'pursuit':'out-of-range';
  }
  function syncUI(){
    const box=document.getElementById('r40SirenEnabled'),hint=document.getElementById('r40SirenHint');
    if(box)box.checked=enabled;
    if(hint)hint.textContent=enabled?'警车越近越响；车内警笛较轻，中文警告以车载电台效果播出。':'仅关闭警笛和喊话，音乐和其他游戏声音保留。';
  }
  function setEnabled(v){
    enabled=!!v;
    try{localStorage.setItem(KEY,enabled?'on':'off');}catch{}
    if(!enabled)stop(true,'disabled');
    syncUI();return enabled;
  }
  function initMenu(){
    if(document.getElementById('r40SirenEnabled'))return;
    const anchor=document.getElementById('menuExtra');
    if(!anchor)return;
    // menuExtra is populated by journey.js after audio.js. Insert outside
    // that host so its existing journal and controls stay untouched.
    anchor.insertAdjacentHTML('beforebegin','<label class="assist"><input type="checkbox" id="r40SirenEnabled" aria-describedby="r40SirenHint" /> 警车追逐音效 <span id="r40SirenHint"></span></label>');
    document.getElementById('r40SirenEnabled').addEventListener('change',e=>setEnabled(e.target.checked));
    syncUI();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initMenu,{once:true});
  else initMenu();
  function stats(){
    const sources=lastMix.map(q=>{
      const v=channels.get(q.id);
      return {...q,actualGain:v?.gain.gain.value||0,actualCutoff:v?.filter.frequency.value||0};
    });
    return {enabled,context:ac?.state||'none',why:lastWhy,voices:channels.size,
      sources,totalTarget:sources.reduce((n,x)=>n+x.targetGain,0),
      cabinCutoff,radioBand:hailSource?[hailNodes[1].frequency.value,hailNodes[2].frequency.value]:null,
      hailStatus,hailCount,hailKey,hailEvents:hailEvents.slice(),localHailPlaying:!!hailSource,totalActual:sources.reduce((n,x)=>n+x.actualGain,0),busGain:bus?.gain.value??0,busMuted,rms:meter(),bgmVolume:bgmAudio?.volume??null};
  }
  return {tick,stop,setEnabled,getEnabled:()=>enabled,stats};
})();
window.r40PoliceAudio=r40PoliceAudio;

// Compatibility for old event calls. No independent burst oscillators:
// all audible output is now driven by actual current vehicle positions.
function playPoliceSiren(){
  if(typeof state!=='undefined'&&typeof paused!=='undefined'&&typeof external!=='undefined')
    r40PoliceAudio.tick(state,paused,external);
}

// R105: a short dashboard beep on the existing SFX bus, with a hard
// amplitude cap. No new downloads, music volume changes or police mixing.
const r105FuelAudio=(()=>{
  let owner=null,next=0,voice=null,lastLevel=0,count=0,last=null;
  const intervals=[0,2.6,1.7,.95], duration=.105;
  function stop(){
    if(voice){try{voice.g.gain.cancelScheduledValues(ac.currentTime);voice.g.gain.setValueAtTime(0,ac.currentTime);voice.o.stop();}catch{}voice=null;}
    next=0;lastLevel=0;owner=null;
  }
  function tick(p,isPaused){
    if(!ac||ac.state!=='running'||!master||muted||isPaused||document.hidden||typeof trip==='undefined'||typeof r105FuelAlert!=='function'){stop();return;}
    const alert=r105FuelAlert(p);
    if(!alert){stop();return;}
    if(owner!==trip){stop();owner=trip;}
    const now=ac.currentTime,level=alert.level;
    if(level>lastLevel)next=min(next,now);
    lastLevel=level;
    if(now<next)return;
    try{
      const c=trip.flags?.r35Case;
      const o=ac.createOscillator(),g=ac.createGain(),amp=c&&!c.done?.016:.032;
      o.type='sine';o.frequency.value=level===3?1040:880;
      g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(amp,now+.009);
      g.gain.exponentialRampToValueAtTime(.0001,now+duration);
      o.connect(g);g.connect(master);
      const v={o,g};voice=v;o.onended=()=>{o.disconnect();g.disconnect();if(voice===v)voice=null;};
      o.start(now);o.stop(now+duration+.005);next=now+intervals[level];count++;
      last={at:now,level,interval:intervals[level],amp,duration};
    }catch{next=now+intervals[level];}
  }
  return {tick,stop,stats:()=>({count,last,next,level:lastLevel,active:!!voice})};
})();
let nextPing = 0,
  lastBird = -10;
function soundMix(state, paused, external = false, at) {
  if(typeof streetSoundR16!=='undefined')streetSoundR16.update(state,paused,external);
  if (bgmAudio) {
    if (!shouldPlayBgm()) {
      clearFadeTimer();
      if (!bgmAudio.paused) bgmAudio.pause();
    } else if (bgmTrackIdx >= 0 && bgmAudio.paused) {
      bgmAudio.volume = bgmTargetVol;
      playSelectedBgm();
    }
  }
  r40PoliceAudio.tick(state,paused,external,at);
  r105FuelAudio.tick(state,paused);
  if (!ac) return;
  let now = at ?? ac.currentTime,
    r = sat(abs(state.v) / 13),
    hill = ease((-state.x - 130) / 95),
    throttle = state.gas;
  // 停车/怠速彻底 0 静音（杜绝交流电嗡嗡底噪），仅在行进加速时输出极轻柔顺滑行车声
  const moving = state.engine && (r > 0.025 || throttle > 0.05);
  let gains = moving
    ? [0.009 * r + 0.006 * throttle, 0.005 * r + 0.004 * throttle, 0.002 * throttle]
    : [0, 0, 0];
  const sport=typeof r39Sport!=='undefined'&&r39Sport.active(state);
  if(sport&&moving){gains[0]*=1.25;gains[1]*=1.32;gains[2]*=1.45;}
  // If WebAudio graph cannot be constructed, retain the old gentle engine.
  // Turning vehicle SFX off deliberately also mutes the legacy oscillator bus.
  if(window.r42DrivingAudio?.tick(state,paused,external,at))gains=[0,0,0];
  const cutoff = external ? ac.sampleRate * .46 : 2400;
  if (cabinCutoff !== cutoff) {
    cabinCutoff = cutoff;
    cabinFilter.frequency.setTargetAtTime(cutoff, now, .18);
  }
  master.gain.setTargetAtTime(muted || paused || document.hidden ? 0 : external ? 0.92 : 0.84, now, 0.03);
  for (let i = 0; i < voices.length; i++) {
    let o = voices[i];
    o.gain.setTargetAtTime(gains[i] || 0, now, 0.06);
    o.control.setTargetAtTime(
      o.freq * (sport ? .85+r39Sport.rpm(state)/4200+throttle*.12 : (1 + r * 0.65 + throttle * 0.18 - 0.14 * ease((r - 0.53) / 0.1))),
      now,
      0.072,
    );
  }
  let tick = Math.floor(state.time / 0.39);
  if (state.indicator && lastClick !== tick && !paused) {
    tone(tick % 2 ? 720 : 980, 0.069, 0.13, now, 'triangle');
    tone(2120, 0.025, 0.05, now);
    lastClick = tick;
  }
  if (!state.indicator) lastClick = -1;
  if (state.gear < 0 && -state.x > LOT - 1 && !state.finish && !paused) {
    const d = parkStatus(state).sensor;
    if (d < 1.35 && now >= nextPing) {
      tone(d < 0.22 ? 1190 : 885, 0.155, 0.17, now);
      nextPing = now + 0.135 + sat(d) * 0.584;
    }
  }
  if (hill > 0.6 && !paused && (typeof streetSoundR16==='undefined'||!streetSoundR16.stats.birdReady) && now - lastBird > 6.4 + 2.9 * sin(state.time * 0.33)) {
    for (let i = 0; i < 3; i++) tone(2180 + 360 * sin(state.time + i), 0.15, 0.036, now + i * 0.108);
    lastBird = now;
  }
}
