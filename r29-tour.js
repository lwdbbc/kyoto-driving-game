'use strict';
// R29: track the physical itinerary, not a preferred route or album click.
// The two valid arms remain freely driveable. No new scene geometry, menu
// overlay, teleport, money award, or automatic steering is introduced.
const r29Tour=(()=>{
 function make(){return {v:1,choice:'auto',seenA:false,outbound:null,peak:false,returnRoad:null,arrived:false,circuits:0,roundTrips:0,startTime:0,startKm:0,last:null};}
 function get(t=trip){if(!t.r29||t.r29.v!==1){t.r29=make();if(t.leg>=1)t.r29.peak=true;}return t.r29;}
 const name=id=>id==='old'?'八幡·原路':id==='new'?'新回程·高台寺':'尚未选择';
 function recommended(t=trip){const r=get(t);return r.outbound==='new'?'old':'new';}
 function choice(t=trip){const r=get(t);return r.choice==='auto'?recommended(t):r.choice;}
 function chosen(p){return p?.home&&p.r29HomeRoute?p.r29HomeRoute:choice();}
 function clearExcursion(r,t){const c=r.circuits,rt=r.roundTrips,pref=r.choice,last=r.last;Object.assign(r,make(),{circuits:c,roundTrips:rt,choice:pref,last,seenA:true,startTime:t.time,startKm:t.km});}
 function beginAtA(p,r,t){
   if(abs(p.x)<6&&p.s>=180&&p.s<222&&cos(p.a)>.72&&p.gear>0){
    if(!r.seenA||r.arrived){if(r.arrived){t.leg=0;p.reverseOK=false;p.commitCross=false;}clearExcursion(r,t);p.r26Complete=false;p.r27Return=false;p.r26Active=false;p.r27NorthTurn=false;p.r29HomeRoute=null;}
   }
 }
 function complete(p,t=trip){const r=get(t);if(r.arrived||!r.peak||!r.returnRoad)return false;
   const full=!!(r.seenA&&r.outbound&&r.outbound!==r.returnRoad);
   r.arrived=true;r.roundTrips++;
   if(full){r.circuits++;t.r27Laps=(t.r27Laps||0)+1;}
   r.last={full,outbound:r.outbound,returnRoad:r.returnRoad,time:max(0,t.time-r.startTime),km:max(0,t.km-r.startKm),visited:activeVisitCount(t),checkins:t.r17Checkins?sights.filter(b=>t.r17Checkins[b.id]).length:0};
   p.r26Complete=true;p.r26Active=false;
   t.log.push({what:full?'完成京都环线 · '+name(r.outbound)+'去／'+name(r.returnRoad)+'回':'返回起点 A · '+(r.seenA?'本次同路往返':'继续此前行程'),t:t.time});
   flash(full?'✓ 完成京都环线 · '+stampTime(r.last.time)+' · 可继续兜风':'✓ 已返回起点 · 可继续兜风',4.4);
   if(typeof saveTrip==='function')saveTrip();
   return true;
 }
 function tick(p,t=trip){if(!p.go||t.mode==='demo'||t.ended)return;
   const r=get(t);beginAtA(p,r,t);if(r.arrived)return;
   if(r.seenA&&!r.outbound){
    if(p.x<-22&&p.x>-75&&p.s>226&&p.s<237&&sin(p.a)>.65)r.outbound='old';
    else if(abs(p.x)<9&&p.s>=254&&p.s<281&&cos(p.a)>.65)r.outbound='new';
    if(r.outbound)t.log.push({what:'A 起点 · '+name(r.outbound)+'去程',t:t.time});
   }
   if(!r.peak&&(t.leg>=1||-p.x>=921&&-p.x<=951&&p.s>=257&&p.s<=282)){
    r.peak=true;t.log.push({what:'到达清水寺观景终点 · '+(r.outbound?'建议从'+name(recommended(t))+'返回':'可选择返回路线'),t:t.time});
   }
   if(!r.peak){if(p.r26Complete&&abs(p.x)<7&&p.s<233){r.arrived=true;r.last={full:false,early:true,outbound:r.outbound,returnRoad:null,time:max(0,t.time-r.startTime),km:max(0,t.km-r.startKm),checkins:tourR17.count()};t.log.push({what:'提前返回 A · 未到清水寺，不计完整环线',t:t.time});}return;}
   if(!r.returnRoad){
    const d=-p.x;
    if(d>=650&&d<685&&abs(p.s-centerS(d))<roadSpan(d)+.5&&sin(p.a)<-.55)r.returnRoad='old';
    else if(p.x>-689&&p.x<-655&&p.s>=306&&loopR26.branch(p)&&sin(p.a)<-.55)r.returnRoad='new';
    if(r.returnRoad)t.log.push({what:'B 十字路口 · '+name(r.returnRoad)+'返程',t:t.time});
   }
   if(r.returnRoad==='old'&&p.x>-6&&p.x<7&&p.s>222&&p.s<240&&(sin(p.a)<-.2||cos(p.a)<-.5))complete(p,t);
   if(r.returnRoad==='new'&&p.r26Complete&&abs(p.x)<7&&p.s<=232.5&&p.s>208&&cos(p.a)<-.5)complete(p,t);
 }
 function select(id,p=state){if(!['auto','old','new'].includes(id))return false;const r=get();r.choice=id;
  if(p.home){p.home=false;p.r29HomeRoute=null;flash('返程偏好已更新 · 关闭路线页后按 T 接入',2.8);}
  if(typeof saveTrip==='function')saveTrip();return true;
 }
 // Guided return respects actual vulnerable road users. Query current world
 // positions (no fake stop, removal, or disabling collision/penalty).
 function yieldGap(p){
  if(!p.home||p.r29HomeRoute!=='old'||p.gear<=0)return null;
  let best=null;
  const assess=(v,kind)=>{
   if(!v)return;let dx=v.x-p.x,ds=-v.z-p.s,l=ds*cos(p.a)-dx*sin(p.a),w=dx*cos(p.a)+ds*sin(p.a);
   if(l>0&&l<22&&abs(w)<(kind==='bike'?1.65:1.45)){
    let gap=max(0,l-4.5);if(!best||gap<best.gap)best={gap,kind};
   }
  };
  if(typeof bikeList!=='undefined')for(const b of bikeList)if(b.root.visible)assess(b.root.position,'bike');
  if(typeof walkers!=='undefined')for(const {person} of walkers)if(person.root.visible)assess(person.root.position,'person');
  return best;
 }
 function lawfulYield(p){const g=yieldGap(p);return !!(g&&g.gap<5&&p.gear===1&&!p.hand&&abs(p.v)<.15);}
 function render(p=state){const el=document.getElementById('r29Loop');if(!el)return;const r=get(),selected=choice(),last=r.last;
  const title=r.arrived?(last?.full?'✓ 本圈已完成':'✓ 已返回 A'):r.peak?'已到清水寺 · 选择返程':r.outbound?'去程 · '+name(r.outbound):'A 路口 · 两条路都通清水寺';
  const progress=[['A 出发',r.seenA],['已选去程',!!r.outbound],['C 清水寺',r.peak],['已选返程',!!r.returnRoad],['A 返回',r.arrived]];
  el.innerHTML='<div class="r29-title"><b>'+title+'</b><span>完整 '+r.circuits+' 圈 · 打卡 '+tourR17.count()+'/'+sights.length+'</span></div>'+
   '<div class="r29-steps">'+progress.map(([s,on])=>'<span class="'+(on?'done':'')+'">'+(on?'✓ ':'')+s+'</span>').join('')+'</div>'+
   '<div class="r29-options"><div><b>十景推荐</b><p>A 左转 → 祇园·八幡 → C；B 左转 → 二年坂·三年坂 → 高台寺 → A。途经原路与新商业街，可双向接入停车引导。</p></div><div><b>反向兜风</b><p>A 直行 → 高台寺 → 二年坂·三年坂 → C；B 直行 → 八幡·祇园 → A。两向均可申请停车；过对向车道前须停让。</p></div></div>'+
   '<div class="r29-title"><b>返程偏好</b><span>当前建议：'+name(selected)+'</span></div><div class="r29-buttons">'+[['auto','互补路线（推荐）'],['new','经二年坂·三年坂、高台寺回程'],['old','经八幡回程']].map(([id,s])=>'<button type="button" data-r29-route="'+id+'" aria-pressed="'+(r.choice===id)+'" class="'+(r.choice===id?'prim':'')+'">'+s+'</button>').join('')+'</div>'+
   '<small>不强制停车或选路 · 到达清水寺后安全掉头，可选返程引导或全自动辅助；手动控制可随时接管。B路口新支线暂未开放。</small>'+
   (last?'<div class="r29-finish">'+(last.full?'完整环线':'返回 A')+' · '+last.km.toFixed(2)+' km · '+stampTime(last.time)+' · '+last.checkins+'/10 打卡。可继续驾驶或查看日志。</div>':'');
 }
 return {get,choice,chosen,recommended,name,tick,complete,select,render,yieldGap,lawfulYield};
})();
