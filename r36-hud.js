'use strict';
// R58: tiny transient edge cues only; no player-visible chase telemetry.
// A transient has both a game-time and a wall-clock
// deadline. Re-rendering a continuing condition must not restart its timer.
const r36Hud=(()=>{
 const rows=new Map();
 let owner=null;
 const byId=id=>document.getElementById(id);
 const clock=()=>typeof state!=='undefined'&&state?state.time:0;
 const now=()=>performance.now();
 function clear(id){const old=rows.get(id);if(old?.timer)clearTimeout(old.timer);rows.delete(id);const e=byId(id);if(e){delete e.dataset.r36Pulse;delete e.dataset.r38Center;delete e.dataset.r38Tone;}}
 function expiry(id,row){
  if(rows.get(id)!==row)return;
  row.expired=true;const e=byId(id);
  if(e)e.dataset.r36Pulse=row.rest;
  if(id==='notice'&&e)e.style.opacity='0';
  if(id==='violationBanner'&&e){e.hidden=true;e.classList.remove('show');}
  syncPriority();
 }
 function pulse(id,key,sec=2.6,rest='off',repeat=false,center=false){
  const e=byId(id);if(!e)return;
  const old=rows.get(id);
  if(old?.key===key&&(!repeat||now()-old.wallStart<6000&&clock()-old.gameStart<6)){
   if(!old.expired&&(clock()>=old.gameEnd||now()>=old.wallEnd))expiry(id,old);
   return;
  }
  if(old?.timer)clearTimeout(old.timer);
  const verdict=id==='notice'&&trip?.flags?.r35Case?.stage==='released'&&trip.flags.r35Case.r70Decision&&key.startsWith(trip.flags.r35Case.r70Decision);
  // R76 text-only stop reminders stay readable a little longer than
  // ordinary brief driving alerts, still on the small right rail.
  const parking=id==='notice'&&['请尽快驶离车道','请勿在行车道久停','请驶往安全停车处'].includes(key);
  const ttl=Math.max(.5,Math.min(sec,id==='autoTourR33'?3.2:verdict?2.8:parking?2.4:1.2)),row={key,rest,gameStart:clock(),wallStart:now(),expired:false};
  row.gameEnd=row.gameStart+ttl;row.wallEnd=row.wallStart+ttl*1000;
  rows.set(id,row);e.dataset.r36Pulse='live';if(center)e.dataset.r38Center='yes';else delete e.dataset.r38Center;
  if(id==='notice')e.style.opacity='1';
  // Independent wall expiry works even when the game is paused or #capture.
  row.timer=setTimeout(()=>expiry(id,row),ttl*1000);
  syncPriority();
 }
 function syncPriority(){
  const fine=byId('violationBanner'),police=byId('impoundBanner');
  const alert=fine&&!fine.hidden&&fine.dataset.r36Pulse==='live'?'fine':police&&!police.hidden&&police.dataset.r36Pulse==='live'?'police':'normal';
  if(document.body.dataset.r36Alert!==alert)document.body.dataset.r36Alert=alert;
 }
 function begin(p){if(owner===p)return;owner=p;const contest=byId('r47Contest');if(contest)contest.hidden=true;for(const id of [...rows.keys()])clear(id);const n=byId('notice');if(n)n.style.opacity='0';syncPriority();}
 // Keep physical feedback, not the designer's risk calculations. Short
 // action wording also collapses duplicate stage transitions to one cue.
 function concise(str){
  const msg=String(str||'');
  if(/检查完毕/.test(msg))return '检查完毕，可继续';
  if(/请驶离禁停区|禁停区.{0,5}请驶离/.test(msg))return '请驶离禁停区';
  if(/警车|追逃|追逐|追捕|警戒|围停|对抗|逃逸|危险驾驶|重点拦截/.test(msg))return '请安全停车';
  if(/配合.{0,6}检查|等待.{0,6}检查|等候.{0,6}检查|交通事故|肇事后/.test(msg))return '请安全停车';
  if(/请减速|危险超速|超速/.test(msg))return '请减速';
  if(/逆向|请回左侧|请靠左/.test(msg))return '请靠左行驶';
  if(/闯红灯|红灯[，,·： ]?请停车/.test(msg))return '红灯，请停车';
  return msg;
 }
 function notice(str,sec){
  begin(state);const e=byId('notice'),msg=concise(str);
  if(e){e.textContent=msg;e.dataset.r38Tone=/🚨|🚔|警车|闯红灯|逆向行驶/.test(str)?'red':'amber';}
  // These are gameplay event cues, never a persistent centered status.
  pulse('notice',msg,sec,'off',true,false);
 }
 function fine(code){
  begin(state);
  const n=rows.get('notice');if(n&&!n.expired)expiry('notice',n);
  pulse('violationBanner',code+'@'+clock(),1.15,'off',false,false);
 }
 function police(key,active=true){
  begin(state);
  const e=byId('impoundBanner'),c=trip?.flags?.r35Case;
  const k=String(key),stage=c?.stage||'';
  const released=/released|检查完毕/.test(k);
  const parking=/old-parking-(warn|urgent)/.test(k);
  const checking=/review|intercept|enforcing|trapped/.test(stage+' '+k);
  const blocking=!!c?.r65Chasing&&(/front-lock|terminal-close|terminal-wait|checkpoint|block/.test(stage));
  // R92: the compact rendered caption (not just the hidden banner title)
  // explicitly announces the fictional escape mode. No internal counters.
  const cue=released?'检查完毕，可继续':parking?'请驶离禁停区':checking?'请配合检查':c?.r65Chasing&&stage!=='patrol'?(blocking?'逃逸模式 · 警车靠近':'逃逸模式 · 请安全停车'):c?.r65Chasing&&stage==='patrol'?'巡逻搜索 · 暂时脱离':'请安全停车';
  if(e){
   e.dataset.r38Tone=released?'ok':'police';
   e.dataset.r38Status=cue;
   e.dataset.r58Cue=cue;
   e.setAttribute('aria-label',cue);
  }
  // No per-round timers, dispatch counts, distance, pressure or ranks.
  pulse('impoundBanner',cue,1.15,'off',false,false);
 }
 function auto(q){begin(state);pulse('autoTourR33',q.kind+':'+q.action,2.8,'compact');}
 function tick(p){
  begin(p);
  const contest=byId('r47Contest');if(contest)contest.hidden=true;
  const b=byId('impoundBanner');if(b?.hidden&&rows.has('impoundBanner'))clear('impoundBanner');
  for(const[id,row]of rows)if(!row.expired&&(clock()>=row.gameEnd||now()>=row.wallEnd))expiry(id,row);
  const n=byId('notice');if(n)n.style.opacity=rows.get('notice')&&!rows.get('notice').expired?'1':'0';
  syncPriority();
 }
 return {begin,notice,fine,police,auto,tick,clear};
})();
