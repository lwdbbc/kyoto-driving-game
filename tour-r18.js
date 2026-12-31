'use strict';
// Display-only parking companion, derived from the original entry/bay rules.
// No new commands, road geometry, steering, pricing, or automatic actions.
const tourR18=(()=>{
  let returned=null;
  const noteReturn=b=>{if(b)returned={trip,id:b.id,epoch:trip.active?.n};};
  const hasReturned=b=>!!(b&&returned?.trip===trip&&returned.id===b.id&&returned.epoch===trip.active?.n);
  const firstOpen=b=>!tourR17.has(b.id)&&!trip.visited.includes(b.id)&&!hasReturned(b);
  const rate=b=>unlimited()?'免费':b.id==='gas'?'¥'+PRICES.litre+'/L':'¥'+b.rate+'/次';
  const name=b=>b.id==='gion'?'八坂神社 · 祇园':b.name;
  const status=(kind,title,detail,action='',b=null)=>({kind,title,detail,action,b});
  function nextStation(frame){

    const options=frame.trace.stations.filter(({b,m})=>b.id!=='gas'&&m>=frame.m-12);
    return options.reduce((best,o)=>!best||o.m<best.m?o:best,null);
  }
  function hint(p,nav,spot,ready){
    const f=nav.frame;
    if(!p.go||p.finish||trip.ended||trip.mode==='demo'||showingTour||auto)return null;
    if(r31Autopilot.parkingTarget){const b=spotBy(r31Autopilot.parkingTarget);return status('available','已预选停车 · '+name(b),'汽车将驶向安全入口 · 点击取消','G',b);}
    const bay=bayAt(p),local=spotBy(p.entry)||bay||inLot(p);
    if(p.leaving)return null;
    if(bay&&r31Autopilot.canDepart(p)){
      return status('settled','停车已结算 · '+name(bay),
        hasReturned(bay)?'已回到车上 · 右侧重新启动离场':'右侧重新启动离场','Y',bay);
    }
    // A valid side entrance may coexist with an oncoming-car stop cue on
    // the curved hill approach (notably 青枫庭院). Driver still selects G;
    // the original swept-bay and traffic-conflict rules remain in effect.
    // Keep genuine signals / other stop cues dominant outside that window.
    if(nav.icon==='stop'&&!(p.entry&&!p.leaving)&&!(ready&&spot&&hillMeetR24.cue(p)))return null;
    if(local&&local.id!=='gas'){
      const b=local;
      if(b.id==='peak'&&!p.reverseOK)return null; // original reverse parking instructions have priority
      if(tourR17.legal(b,p,trip)){
        return status('hold',name(b)+' · '+(tourR17.has(b.id)?'已打卡':'停车已结算'),r35Enforcement.activeChase()?'请等候交通检查':'停车费用已记录','',b);
      }
      if(bay&&p.gear===0&&p.hand&&Math.abs(p.v)<.001){
        const seconds=Math.ceil(Math.max(0,3-p.stopTime));
        return status('hold',name(b)+' · 停稳 '+seconds+' 秒', '驻车挡 ✓ 手刹 ✓ · 等待结算','',b);
      }
      if(bay&&Math.abs(p.v)<.001&&p.gear===1&&!p.hand&&p.engine&&trip.latch===b.id)return status('available',name(b)+' · 准备出场','点击 G · 回同方向车道，转弯礼让','G',b);
      if(bay&&Math.abs(p.v)<.001){
        if(p.gear!==0)return status('setup',name(b)+' · 车位已对齐','点此挂 P 挡 · 然后拉手刹','P',b);
        if(!p.hand)return status('setup',name(b)+' · 已挂 P 挡','点此拉手刹 · 停稳 3 秒','B',b);
      }
      if(p.entry&&p.r31ParkWait)return status('entering',name(b)+' · 礼让来车','待安全再转入 · 保持原车道','',b);
      if(p.entry)return status('entering',name(b)+' · 正在驶入',(r31Autopilot.enabled?'自动驶入 · 操作即接管':'按住油门 · 随时手动接管'),'',b);
      return null;
    }
    if(p.gear!==1||p.hand||!p.engine||p.entry||p.v<-.04)return null;
    if(ready&&spot){
      const row=f.trace.stations.find(o=>o.b.id===spot.id);
      const d=row?Math.max(0,row.m-f.m):Math.abs(atU(p,spot));
      return status('available','点击停车引导 · '+name(spot),metres(d)+' 到车位 · '+rate(spot)+(r31Autopilot.enabled?' · 自动入位':' · 沿引导慢行'),'G',spot);
    }
    const row=nextStation(f);
    if(!row)return null;
    const b=row.b,d=row.m-f.m;
    if(d>100||b.id==='peak')return null;
    if(r31Autopilot.advanceGarden(p,b,f))return status('available','点击预选停车 · '+name(b),metres(d)+' · 待安全入口自动入位','G',b);
    // G eligibility uses the game's exact speed-sensitive entryMargin. A
    // missed entrance is never treated as a reason to stop on the roadway.
    const sameRoad=parkR31.candidate(p,b);
    if(sameRoad&&entryMargin(p,b)<0&&d>=-12){
      return status('missed',name(b)+' · 已过辅助入口','沿主路继续 · 不急停、不逆行','',b);
    }
    return status('ahead',name(b)+' · '+metres(Math.max(0,d)), '双向停车口 · '+rate(b)+' · 过对向车道先让行','',b);
  }
  function render(p,nav,spot,ready){
    const box=el('sideStop'),h=hint(p,nav,spot,ready);
    box.hidden=!h;
    if(!h){box.disabled=true;box.removeAttribute('data-code');box.removeAttribute('role');return null;}
    // The ordinary parking action lives above the brake, exactly once.
    // Fuel is the separate service workflow: I/H/B/P stay available there,
    // while skipping refuel is an optional, genuinely different Y action.
    const secondary=h.b?.id==='gas'&&h.action==='Y'&&['I','H','B','P'].includes(nav.key);
    h.secondary=secondary;
    box.dataset.stage=h.kind;box.disabled=!secondary;
    if(secondary){box.dataset.code=h.action;box.removeAttribute('role');}
    else{box.removeAttribute('data-code');box.setAttribute('role','status');}
    changeText(box.firstElementChild,secondary?h.action:(h.kind==='missed'?'→':h.kind==='hold'?'◷':'P'));
    const span=box.lastElementChild;
    if(span.children.length!==2)span.innerHTML='<b></b><small></small>';
    const title=secondary?'重新启动离场 · '+name(h.b):h.title.replace(/^点击/, '');
    const detail=secondary?'可跳过加油 · 引导驶回主路':h.action==='G'?h.detail.replace(/点击|点按/g,'用右侧按钮'):h.detail.replace(/点此/g,'用右侧按钮');
    changeText(span.firstElementChild,title);changeText(span.lastElementChild,detail);
    box.title=title+'；'+detail;
    if(h.action==='G'&&typeof preloadSpotPhotos==='function')preloadSpotPhotos(h.b.id);
    return h;
  }
  function overview(f){
    const host=el('r18Overview');if(!host)return;
    const p=tourR17.plan(),r=tourR17.remaining(),next=tourR17.next(f)||(!p.ids.length?nextStation(f):null);
    const remain=p.ids.filter(id=>!tourR17.has(id)&&f.trace.stations.some(s=>s.b.id===id&&s.m>=f.m-12));
    const fees=remain.reduce((n,id)=>n+(spotBy(id)?.rate||0),0);
    const pct=Math.round(100*Math.max(0,Math.min(1,f.m/f.trace.length)));
    host.innerHTML='<div class="r18-summary"><b>本程道路进度 '+pct+'%</b><span>'+metres(f.left)+' 至'+(f.direct?'B 十字路口（再去清水寺）':f.oldDown?'A 起点':f.loop?'起点十字路口':f.back?'起点 / 鸭川':'清水寺终点')+'</span></div>'+
      '<div class="r18-progress" aria-hidden="true"><i style="width:'+pct+'%"></i></div>'+
      '<div class="r18-summary"><b>'+ (next?'下一站 '+htmlText(name(next.b)):'前方无待访推荐点')+'</b><span>'+
      (next?metres(Math.max(0,next.m-f.m))+' · '+rate(next.b):'沿原路线行驶')+'</span></div>'+
      (r.all?'<small>已打卡 '+r.done+'/'+r.all+' · 前方未打卡停车费估算 '+(unlimited()?'免费':'¥'+fees.toLocaleString())+'（不含返访、油费或交通扣款）</small>':'<small>自由观光 · 可按实际停车提示选择景点</small>');
  }
  return {hint,render,overview,noteReturn,hasReturned,firstOpen};
})();
