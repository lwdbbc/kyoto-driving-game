'use strict';
// R38 presentation: traffic warnings appear at screen center, never capture input.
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
  const ttl=Math.max(.5,Math.min(sec,center?2.8:3.2)),row={key,rest,gameStart:clock(),wallStart:now(),expired:false};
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
 // Generic navigation, parking payment, and tour notices remain at the edge.
 // Only specific traffic warnings or police cues pulse in the middle.
 function notice(str,sec){
  begin(state);const e=byId('notice'),center=/^[⚠🚨🚔]|闯红灯|逆向行驶|严重违规|超速|请减速|请回左侧|请靠左|红灯[，,·： ]?请停车|警车.{0,8}(拦截|追逐|追踪|靠近)|请配合.{0,4}检查|请立即停车|请停车配合检查|交通事故|肇事后/.test(str);
  if(e)e.dataset.r38Tone=/🚨|🚔|警车|严重违规|闯红灯|逆向行驶/.test(str)?'red':'amber';
  pulse('notice',str,sec,'off',true,center);
 }
 function fine(code){
  begin(state);
  // The same monetary event first calls charge()/flash(); suppress its
  // redundant toast instead of showing it again after the fine disappears.
  const n=rows.get('notice');if(n&&!n.expired)expiry('notice',n);
  const e=byId('violationBanner'),last=trip?.infractions?.[trip.infractions.length-1];
  if(e&&last?.code===code){const serious=typeof r38TrafficRow==='function'?r38TrafficRow(last).major:last.severity==='major';e.dataset.r38Severity=serious?'major':'minor';if(serious)byId('vbBadge').textContent='严重违规';}
  pulse('violationBanner',code+'@'+clock(),2.8,'off',false,true);
 }
 function police(key,active=true){
  begin(state);
  const e=byId('impoundBanner'),status=trip?.flags?.r38Pursuit||{},c=trip?.flags?.r35Case;
  if(e){
   const stage=c?.stage||'',accident=trip?.flags?.r52Crash;
   const k=String(key);
   e.dataset.r38Tone=/released|检查完毕/.test(k)?'ok':'police';
   const searching=/evad|search|lost|cooldown|reacquire/.test(stage+' '+k);
   const checking=/review|intercept|trapped/.test(stage+' '+k),checkpoint=/checkpoint|block|pass/.test(stage+' '+k);
   const bounded=Math.max(0,Math.min(5,Number(status.level)||0));
   e.dataset.r38Status=checking?'检查中':searching?'巡逻搜索':checkpoint?'前方拦截':accident&&accident.phase!=='fled'&&accident.phase!=='resolved'?'事故现场检查':c?.severe||c?.refusalMarked?('追逐中'+(bounded?' '+bounded+'级':'')):'交通检查';
  }
  pulse('impoundBanner',key,c?.accident&&['front-lock','review'].includes(c.stage)?1.15:2.8,active?'icon':'off',false,true);
 }
 function auto(q){begin(state);pulse('autoTourR33',q.kind+':'+q.action,2.8,'compact');}
 function tick(p){
  begin(p);
  const b=byId('impoundBanner');if(b?.hidden&&rows.has('impoundBanner'))clear('impoundBanner');
  for(const[id,row]of rows)if(!row.expired&&(clock()>=row.gameEnd||now()>=row.wallEnd))expiry(id,row);
  const n=byId('notice');if(n)n.style.opacity=rows.get('notice')&&!rows.get('notice').expired?'1':'0';
  syncPriority();
 }
 return {begin,notice,fine,police,auto,tick,clear};
})();
