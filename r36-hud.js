'use strict';
// Presentation only. A transient has both a game-time and a wall-clock
// deadline. Re-rendering a continuing condition must not restart its timer.
const r36Hud=(()=>{
 const rows=new Map();
 let owner=null;
 const byId=id=>document.getElementById(id);
 const clock=()=>typeof state!=='undefined'&&state?state.time:0;
 const now=()=>performance.now();
 function clear(id){const old=rows.get(id);if(old?.timer)clearTimeout(old.timer);rows.delete(id);const e=byId(id);if(e)delete e.dataset.r36Pulse;}
 function expiry(id,row){
  if(rows.get(id)!==row)return;
  row.expired=true;const e=byId(id);
  if(e)e.dataset.r36Pulse=row.rest;
  if(id==='notice'&&e)e.style.opacity='0';
  if(id==='violationBanner'&&e){e.hidden=true;e.classList.remove('show');}
  syncPriority();
 }
 function pulse(id,key,sec=2.6,rest='off',repeat=false){
  const e=byId(id);if(!e)return;
  const old=rows.get(id);
  if(old?.key===key&&(!repeat||now()-old.wallStart<6000&&clock()-old.gameStart<6)){
   if(!old.expired&&(clock()>=old.gameEnd||now()>=old.wallEnd))expiry(id,old);
   return;
  }
  if(old?.timer)clearTimeout(old.timer);
  const ttl=Math.max(.5,Math.min(sec,3.2)),row={key,rest,gameStart:clock(),wallStart:now(),expired:false};
  row.gameEnd=row.gameStart+ttl;row.wallEnd=row.wallStart+ttl*1000;
  rows.set(id,row);e.dataset.r36Pulse='live';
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
 function begin(p){if(owner===p)return;owner=p;for(const id of [...rows.keys()])clear(id);const n=byId('notice');if(n)n.style.opacity='0';syncPriority();}
 function notice(str,sec){begin(state);pulse('notice',str,sec,'off',true);}
 function fine(code){begin(state);pulse('violationBanner',code+'@'+clock(),2.8);}
 function police(key,active=true){begin(state);pulse('impoundBanner',key,2.8,active?'icon':'off');}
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
