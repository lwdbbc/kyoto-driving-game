'use strict';
// Voluntary touring layer: uses the existing legal bays, album and sampled
// route. Never changes the driving route, costs, physics, touch or police.
const tourR17=(()=>{
  const guides={
    river:{tag:'真实地点参考 · 鸭川',intro:'鸭川贯穿京都市区，沿岸是散步、休憩与看水的好地方。四条一带过河即可继续走向祇园。',look:'留意踏石、河面与堤岸步道。黄昏时可观察临水町屋的灯光。',tip:'在游戏河畔车位停车；下车后可选相册照片制成纪念明信片。',source:'https://kyoto.travel/en/travel-inspiration/choosing-accommodation-key-features-of-each-area/'},
    mall:{tag:'真实区域参考 · 四条河原町',intro:'四条河原町是京都中心商业街区，从这里步行可到鸭川和祇园，附近还有锦市场。',look:'观察商铺业态、橱窗与商场街口，感受现代商业区与古都相邻的反差。',tip:'游戏内从商场 B1 车位停车后步行观光，停车费按游戏账本计算。',source:'https://www.kyoto.travel/en/getting-around/comfortable-access-to-gion-yasaka-jinja-shrine/'},
    gion:{tag:'真实地点参考 · 八坂神社 / 祇园',intro:'八坂神社位于祇园东侧，与京都祇园祭及地区传统文化关系密切。祇园的茶屋和町屋形成了独特的街巷风貌。',look:'观察朱红色神社门、木格町屋、暖帘和暮灯；参观时尊重居民与地面通行。',tip:'游戏只允许在外围车位停车，不需要驶入神社或步行街。',source:'https://kyoto.travel/en/destinations/yasakajinja-shrine/'},
    coin:{tag:'游戏原创组合街区 · 花见小路',intro:'以京都传统町屋的木格窗、窄面宽和沿街生活为灵感组合的街区，并非真实同名景点。',look:'寻找格栅的明暗层次、独立店招和门口的小摆设。',tip:'使用游戏投币停车场，赏景和打卡不额外收费。'},
    garden:{tag:'游戏原创组合景点 · 青枫庭院',intro:'以日本传统庭院中的水面、松枫、石灯笼与踏石为灵感。它是本游戏的观光停靠点，不指向某座现实庭院。',look:'观察池水倒影与前后景关系，树木和石景之间的留白。',tip:'停入庭院车位，挂 P 挡拉手刹后打开相册。'},
    street:{tag:'游戏原创组合景点 · 竹影小径',intro:'以日本庭园和京都街巷的竹影、石墙、木质门面为灵感设计的安静停留点。',look:'细看竹叶层次、光影的移动与狭窄街巷的纵深。',tip:'路边仅在黄色车位内驻车；不要占据通行车道。'},
    temple:{tag:'真实地点参考 · 清水寺 / 东山',intro:'清水寺本堂依山而建，著名的木结构舞台可俯瞰京都。东山参道与老街巷串联了寺院及街区。',look:'观察木构舞台、坡地与城市远眺，留意石板参道上的传统建筑。',tip:'游戏从外围停车场下车；真实参道以步行为主，不照搬游戏线路。',source:'https://www.kiyomizudera.or.jp/history/'},
    fushimi:{tag:'游戏3D地标复刻 · 伏见稻荷大社',intro:'京都伏见的稻荷大社以成列奉纳的朱红鸟居闻名，游戏取其连续门廊与山林参道的意象。',look:'观察朱红柱、黑色柱脚、层层重复的门廊与石灯。',tip:'现实参道为步行区；游戏内从外围停车场赏景，线路为压缩组合，不是真实导航。',source:'https://inari.jp/zh-tw/map/spot_07/'},
    kinkaku:{tag:'游戏3D地标复刻 · 鹿苑寺金阁',intro:'金阁的二、三层覆金箔，三层建筑结构各具特色，池水形成著名的庭园景观。',look:'观察三层轮廓、深色屋顶、金色墙面和镜湖池中的光。',tip:'从游戏外围车位停车；游戏地标之间距离经过压缩。',source:'https://www.shokoku-ji.jp/kinkakuji/guide/'},
    arashiyama:{tag:'游戏3D地标复刻 · 岚山竹林',intro:'京都嵯峨岚山的竹林小径以高耸竹林、清幽光影著称，现实小径供行人散步。',look:'观察竹节、倾斜竹梢、竹篱与石径的纵深。',tip:'机动车仅在游戏外围车位停车，竹林参道不开放驾驶。',source:'https://ja.kyoto.travel/tourism/single01.php?category_id=0&tourism_id=2683'},
    peak:{tag:'游戏地标复刻 · 清水寺观景台',intro:'以京都清水寺依山而建的木构舞台和远眺东山为灵感的游戏终点，并非真实导航坐标。',look:'观察悬造柱梁、木舞台、山脊与城市天际线。',tip:'必须按现有规则倒车入黄色车位，停稳拉手刹 3 秒才能取得打卡。清水寺停车后按 T 走 B 十字路口新回程。'},
    hachiman:{tag:'游戏原创组合景点 · 八幡神社',intro:'白垩灰泥墙、青灰石垣与朱红鸟居组成安静的神社庭院；游戏尺度原创组合。',look:'观察瓦顶、石灯、鸟居注连绳与四季树木。',tip:'在神社外围原车位停车打卡；双向道靠左通行。'},
    ninen:{tag:'游戏复刻街区 · 二年坂·三年坂',intro:'京都传统陶艺坡道意象：浅木格窗、土墙、暖灰石板和陶器陈列。',look:'寻找陶器、花瓶、手工器皿以及驻足观赏的游客。',tip:'商业街限速20公里；停入专用口袋车位后打卡。'},
    sannen:{tag:'游戏复刻街区 · 高台寺',intro:'京都传统茶屋与和果子老街意象：深红木构、障子窗、红伞与远处塔影。',look:'留意灯笼、暖帘、茶座、茶客与层叠屋檐。',tip:'商业街限速20公里；停车打卡后可沿新道路返回 A。'},
    gas:{tag:'游戏服务设施 · 东山给油所',intro:'驾驶途中补充燃油的服务点，不计入观光景点。',look:'可以查看加油站相册作为行车途中休息。',tip:'挂 P 后熄火，再操作现有加油界面；加油不计观光打卡。'}
  };
  const plans=[
    {id:'free',name:'自由兜风',desc:'不设打卡目标，随心停靠。',ids:[]},
    {id:'classic',name:'古都经典',desc:'河畔、祇园、八幡神社、清水寺。',ids:['river','gion','hachiman','peak']},
    {id:'slow',name:'街巷慢游',desc:'商场、花见小路、庭院和竹径，体验街巷生活。',ids:['river','mall','gion','coin','garden','street','peak']},
    {id:'landmarks',name:'新回程慢游',desc:'清水寺 → B 十字路口 → 二年坂·三年坂 → 高台寺 → A 起点。',ids:['peak','ninen','sannen']},
    {id:'all',name:'十景全收集',desc:'原去程八景，新回程二景，不重复。',ids:['river','mall','gion','coin','garden','street','hachiman','peak','ninen','sannen']}
  ];
  let preferred='free',pending=false,viewerURL='',viewerBlob=null,viewNode=null;
  const tempCards=new Map(),validPlan=id=>plans.find(p=>p.id===id)||plans[0];
  const records=()=>trip?.r17Checkins||{};
  const record=id=>records()[id];
  const plan=()=>validPlan(trip?.r17Plan||preferred);
  const startPlan=()=>preferred;
  const count=()=>sights.filter(b=>record(b.id)).length;
  const has=id=>!!record(id);
  function next(frame){
    const p=plan();if(!p.ids.length)return null;
    const candidates=frame.trace.stations.filter(x=>p.ids.includes(x.b.id)&&!has(x.b.id)&&x.m>=frame.m-12).sort((a,b)=>a.m-b.m);
    return candidates[0]||null;
  }
  function remaining(){const p=plan();return {all:p.ids.length,done:p.ids.filter(has).length};}
  function choose(id){
    if(!plans.some(p=>p.id===id))return;
    preferred=id;trip.r17Plan=id;lastSpotBarKey='';
    if(typeof saveTrip==='function')saveTrip();
    // No storage write beyond the existing journey; route choice is local.
  }
  function legal(b,p=state,t=trip){
    return !!(b&&b.id!=='gas'&&sights.some(s=>s.id===b.id)&&p?.go&&!p.finish&&!t.ended&&t.mode!=='demo'&&
      Math.abs(p.v)<.001&&p.gear===0&&p.hand&&p.stopTime>=3&&inBay(p,b)&&(b.id!=='peak'||p.reverseOK)&&
      t.latch===b.id&&t.active?.id===b.id&&t.active.paid&&t.stops.includes(b.id));
  }
  function html(b){
    const g=guides[b.id];if(!g)return '';
    return '<div class="r17-kicker">'+htmlText(g.tag)+'</div><h3>'+htmlText(b.name)+'</h3><p>'+htmlText(g.intro)+'</p>'+
      '<p><b>值得看：</b>'+htmlText(g.look)+'</p><p><b>游戏提示：</b>'+htmlText(g.tip)+'</p>'+
      (g.source?'<a href="'+htmlText(g.source)+'" target="_blank" rel="noopener noreferrer">官方旅游/景点资料 ↗</a>':'<small>游戏景点为设计组合，非现实地址。</small>');
  }
  function renderRoadPlan(frame){
    const host=el('r17RoadPlan');if(!host)return;
    const p=plan(),done=p.ids.filter(has).length,fee=p.ids.reduce((n,id)=>n+(spotBy(id)?.rate||0),0);
    const possible=p.ids.filter(id=>!has(id)&&frame.trace.stations.some(s=>s.b.id===id&&s.m>=frame.m-12));
    host.innerHTML='<div class="r17-plan-head"><b>推荐观光路线</b><small>原去程 / 新回程 · 自愿选择</small></div>'+
      '<div class="r17-plan-buttons">'+plans.map(x=>'<button type="button" data-r17-plan="'+x.id+'" class="'+(x.id===p.id?'prim':'')+'" aria-pressed="'+(x.id===p.id)+'">'+htmlText(x.name)+'</button>').join('')+'</div>'+
      '<p class="r17-plan-note">'+htmlText(p.desc)+(p.ids.length?' · 打卡 '+done+'/'+p.ids.length+' · 停车费 '+(unlimited()?'免费':'¥'+fee.toLocaleString())+'（一次/站）':'')+'</p>'+
      (p.ids.length?'<div class="r17-route-chips">'+p.ids.map(id=>'<span class="'+(has(id)?'done':possible.includes(id)?'ahead':'passed')+'">'+(has(id)?'✓ ':'')+htmlText(spotBy(id).name)+'</span>').join('')+'</div>':'')+
      (p.ids.length&&done<p.ids.length&&!possible.length?'<small>本程无未完成的前方推荐点。已驶过的景点可下次再访，不必违规掉头。</small>':'');
  }
  function guideRoad(id){
    const b=spotBy(id),host=el('r17RoadDetail');if(!b||!host)return;
    if(!host.hidden&&host.dataset.id===id){host.hidden=true;return;}
    host.dataset.id=id;host.innerHTML='<button type="button" data-r17-guide-close aria-label="关闭讲解">关闭</button>'+html(b);host.hidden=false;
    host.scrollIntoView({block:'nearest'});
  }
  function fitText(c,t,x,y,maxW,maxSize,minSize=22){
    let s=maxSize;do{c.font='600 '+s+'px sans-serif';if(c.measureText(t).width<=maxW)break;s-=2;}while(s>minSize);
    c.fillText(t,x,y,maxW);
  }
  async function makeCard(b,img,item){
    if(!img?.complete||!img.naturalWidth)throw Error('请等照片加载完成');
    const c=document.createElement('canvas');c.width=1280;c.height=850;
    const q=c.getContext('2d');q.fillStyle='#f7f2e8';q.fillRect(0,0,c.width,c.height);
    q.fillStyle='#173d37';q.fillRect(0,0,c.width,100);
    q.font='600 26px sans-serif';q.fillStyle='#e6cc97';q.fillText('京 都 兜 风  /  KYOTO TRAVEL PASSPORT',36,41);
    q.fillStyle='#fff9e8';fitText(q,b.name,34,81,1050,40);
    const w=1212,h=610,k=Math.min(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*k,ih=img.naturalHeight*k;
    q.fillStyle='#243b35';q.fillRect(34,116,w,h);q.drawImage(img,34+(w-iw)/2,116+(h-ih)/2,iw,ih);
    q.fillStyle='#173d37';fitText(q,item.title||b.name,36,769,970,29);
    q.font='21px sans-serif';q.fillStyle='#61766b';q.fillText(item.info?.includes('游戏内 3D 地标复刻画面')?'游戏3D地标纪念照 · 非真实照片':'相册纪念照 · 游戏内停车打卡（非现场拍摄）',36,804);
    q.fillStyle='#a94630';q.beginPath();q.arc(1162,774,53,0,Math.PI*2);q.strokeStyle='#a94630';q.lineWidth=5;q.stroke();
    q.textAlign='center';q.font='bold 25px sans-serif';q.fillText('打卡',1162,772);q.font='18px sans-serif';q.fillText('✓',1162,798);
    q.textAlign='left';
    const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('图片保存失败')),'image/jpeg',.89));
    return blob;
  }
  function uid(t){
    if(!t.r17TripId)t.r17TripId=(globalThis.crypto?.randomUUID?.()||'trip-'+Date.now()+'-'+Math.random().toString(36).slice(2));
    return t.r17TripId;
  }
  async function capture(b,img,item,repair=false){
    if(pending)return {error:'正在保存，请稍候'};
    if(!legal(b))return {error:'请在有效观光车位挂 P 并拉手刹，保持停稳 3 秒'};
    const t=trip,existing=record(b.id);
    if(existing&&!repair)return await read(b.id);
    if(repair&&!existing)return {error:'此处尚未打卡，请使用拍照打卡'};
    pending=true;
    try{
      if(repair){const old=await read(b.id);if(!old.error)return old;if(trip!==t||!legal(b))return {error:'停车状态已变化，未重制纪念照'};}
      const blob=await makeCard(b,img,item);
      if(trip!==t||!legal(b))return {error:'停车状态已变化，未记入打卡'};
      const key=existing?.key||'r17/postcard/'+uid(t)+'/'+b.id;
      const meta={...existing,id:b.id,key,title:item.title||b.name,file:item.file||'',at:existing?.at??Date.now(),journeyAt:existing?.journeyAt??t.time};
      if(!existing){
        const chargeLine=t.ledger.find(x=>x.token==='parking/'+t.active?.n);
        meta.parkingFee=chargeLine?chargeLine.amount+(chargeLine.deposit||0):(unlimited()||!b.rate?0:null);
      }
      let persisted=true;
      try{await storage(key,blob);}catch{persisted=false;}
      if(trip!==t||!legal(b)){if(!persisted)tempCards.delete(key);return {error:'停车状态已变化，未记入打卡'};}
      if(!persisted)tempCards.set(key,blob);else tempCards.delete(key);
      (t.r17Checkins??={})[b.id]=meta;
      // An explicitly repaired missing local file retains the original
      // date, identity, counter, receipt and one original check-in event.
      if(!existing)t.log.push({t:t.time,what:'照片打卡 · '+b.name});
      lastSpotBarKey='';
      const saved=typeof saveTrip==='function'?await saveTrip(true):null;
      return {meta,blob,persisted:!!(persisted&&saved),repaired:!!existing};
    }catch(e){return {error:e.message||'未能生成纪念照'};}finally{pending=false;}
  }
  async function read(id){
    const meta=record(id)||r35Enforcement.album().checkins[id];if(!meta)return {error:'此处尚未打卡'};
    const blob=tempCards.get(meta.key)||await storage(meta.key).catch(()=>null);
    if(!blob)return {error:'纪念照文件不可读取，原打卡记录仍保留。停在此景点并选一张照片可重制纪念照，不重复打卡或收费。',missing:true,meta};
    return {meta,blob,persisted:!tempCards.has(meta.key)};
  }
  function resetViewer(){if(viewerURL)URL.revokeObjectURL(viewerURL);viewerURL='';viewerBlob=null;if(viewNode){const img=viewNode.querySelector('img');if(img)img.removeAttribute('src');}viewNode=null;}
  function fillCard(node,data){
    resetViewer();node.replaceChildren();viewNode=node;
    const h=document.createElement('h3');h.textContent=data.error?(data.missing?'✓ 已打卡 · 纪念照待恢复':'纪念照未保存'):'✓ '+spotBy(data.meta.id).name+(data.repaired?' · 纪念照已恢复':' · 打卡成功');node.append(h);
    const note=document.createElement('p');note.textContent=data.error|| (data.persisted?'纪念照与打卡记录仅保存在此浏览器。':'本地保存未确认；可先下载纪念照。');node.append(note);
    if(data.error)return;
    const receipt=document.createElement('div');receipt.className='r32-receipt';
    const summary=document.createElement('b');summary.textContent='本程已打卡 '+count()+'/'+sights.length;
    const detail=document.createElement('span');detail.textContent=(Number.isFinite(data.meta.parkingFee)?'打卡时停车费 '+(data.meta.parkingFee?'¥'+data.meta.parkingFee.toLocaleString():'免费')+' · 已结算':'合法停车 · 已结算')+' · 打卡不另收费';
    receipt.append(summary,detail);node.append(receipt);
    viewerBlob=data.blob;viewerURL=URL.createObjectURL(data.blob);
    const im=document.createElement('img');im.src=viewerURL;im.alt='游戏打卡纪念照';node.append(im);
    const foot=document.createElement('div');foot.className='r17-card-actions';
    const fileName='Kyoto-'+data.meta.id+'-'+data.meta.at+'.jpg';
    const save=document.createElement('button');save.type='button';save.className='prim';save.textContent='保存纪念照片';save.onclick=()=>downloadFile(data.blob,fileName);foot.append(save);
    try{
      const f=new File([data.blob],fileName,{type:'image/jpeg'});
      if(navigator.canShare?.({files:[f]})){
        const sh=document.createElement('button');sh.type='button';sh.textContent='分享 / 存照片';
        sh.onclick=()=>navigator.share({files:[f]}).catch(e=>{if(e.name!=='AbortError')note.textContent='分享未完成，可使用保存纪念照片。';});foot.append(sh);
      }
    }catch{}
    node.append(foot);
  }
  addSection('<dialog id="r17JournalCard" class="book r17-journal-card"><button class="close" id="r17CardBack">返回日志</button><div id="r17JournalBody"></div></dialog>');
  el('r17CardBack').onclick=()=>el('r17JournalCard').close();
  async function journalCard(id){
    const result=await read(id);
    if(!el('journal').open)return;
    fillCard(el('r17JournalBody'),result);
    subDialog(el('r17JournalCard'));
    const previous=el('r17JournalCard').onclose;
    el('r17JournalCard').onclose=()=>{resetViewer();previous?.();};
  }
  return {guides,plans,startPlan,plan,next,remaining,count,has,record,choose,legal,html,renderRoadPlan,guideRoad,capture,read,fillCard,resetViewer,journalCard};
})();
