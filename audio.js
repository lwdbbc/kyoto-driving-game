'use strict';
let ac,
  master,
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
  master.connect(ac.destination);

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
// 日本京都府警巡逻车双音警示警笛（柔和双音ピーポー，支持随距离音量衰减，服从静音与切后台立即停播）
function playPoliceSiren(cycles = 1, volumeScale = 1) {
  if (muted || document.hidden) return;
  const vol = sat(volumeScale, 0, 1);
  if (vol < 0.04) return;
  audioStart();
  if (!ac) return;
  try {
    if (ac.state !== 'running') ac.resume();
    const t0 = ac.currentTime + 0.01;
    const n = max(1, min(3, cycles));
    const peak = 0.088 * vol;
    const hold = 0.08 * vol;
    for (let i = 0; i < n; i++) {
      const base = t0 + i * 0.92;
      for (let [off, hz, dur] of [
        [0, 920, 0.4],
        [0.44, 690, 0.42],
      ]) {
        const osc = ac.createOscillator();
        const lp = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(hz, base + off);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1250 + 550 * vol, base + off);
        g.gain.setValueAtTime(0.0001, base + off);
        g.gain.linearRampToValueAtTime(peak, base + off + 0.04);
        g.gain.setValueAtTime(hold, base + off + dur - 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, base + off + dur);
        osc.connect(lp);
        lp.connect(g);
        g.connect(master || ac.destination);
        osc.start(base + off);
        osc.stop(base + off + dur + 0.03);
      }
    }
  } catch {}
}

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
