'use strict';
// Optional read-only mobile diagnostics for genuine device feedback.
// Never changes quality, actors, camera, timing or input.
const artStatus=(()=>{
  const enabled=new URLSearchParams(location.search).has('artdebug');
  let panel=null,last=0;
  function update(){
    if(!enabled||performance.now()-last<400)return;last=performance.now();
    if(!panel){panel=document.createElement('pre');panel.id='artStatus';panel.style.cssText='position:fixed;right:4px;top:56px;max-width:48vw;color:white;background:#14211cdd;padding:6px;font:10px/1.35 monospace;white-space:pre-wrap;pointer-events:none;z-index:5;border-radius:5px';document.body.appendChild(panel);}
    const p=gionPilot.state,people=peopleArt.stats,t=trafficArt.state,s=p.shopLife||{},c=p.crowd||{};
    panel.textContent=[
      'R16 画质 '+qualityMode+'  WebGL '+(context?'OK':'fallback'),
      '巡警 '+people.policeBodies+'/'+people.policeRegistered+'  就绪 '+(people.policeReady?'Y':'N')+' 等待 '+people.policePending,
      '街段 '+Math.round(state?.s||0)+'m '+(p.ready?'资源就绪':'加载/未进入'),
      '活人 '+(c.total||0)+' 步行 '+(c.moving||0)+' 小动作 '+(c.gesturing||0)+' 静止 '+(c.static||0),
      '头部限幅 ±32°/±12°（行走小幅）',
      '人物造型 '+(c.appearances||0)+' 服装 '+(c.wardrobeCombos||0)+' 年龄组 '+(c.ageGroups||0),
      '店面 '+(s.uniqueFacadeCount||0)+' 业态 '+(s.shopTypeCount||0)+' R12 '+(s.r12Active?'Y':'N'),
      '远/近骨骼 '+(c.farRigs||0)+'/'+(c.nearRigs||0)+' 店铺 '+(s.activeShops||0),
      '新材质 '+cinematicArt.stats.materials+' 门面 '+(cinematicArt.stats.upperReady?'Y':'N')+' 云 '+(cinematicArt.stats.skyReady?'Y':'N')+' 树 '+(cinematicArt.stats.foliageReady?'Y':'N'),
      '沿线 '+routeLife.stats.stage+' 商铺 '+routeLife.stats.activeShops+' 行人 '+routeLife.stats.walkers,
      '沿线可见衣着 '+(routeLife.stats.visibleWardrobeCombos||0)+' 年龄组 '+(routeLife.stats.ageGroups||0)+' 动作 '+(routeLife.stats.moving||0)+'+'+(routeLife.stats.gesturing||0),
      '沿线门面 '+(routeLife.stats.routeUniqueFacades||0)+' 类型 '+(routeLife.stats.routeShopTypes||0)+' 川床 '+(routeLife.stats.routeRiverVenues||0),
      '当前车辆 '+(t.fleet||t.activeKinds||[]).join(',')+' 已载 '+t.loaded+'/5',
      '近景车厢 '+(t.cabins||0)+' / 乘员 '+(t.occupants||0)+' 车门 '+(t.openDoors||0),
      '街道生活 '+streetAtmosR15.stats.active+' 灯晕 '+streetAtmosR15.stats.glow+' 蒸汽 '+streetAtmosR15.stats.steam+' 玻璃 '+streetAtmosR15.stats.glass,
      '环境声 '+streetSoundR16.stats.loaded+'/6 活跃 '+streetSoundR16.stats.active+' 车辆经过 '+streetSoundR16.stats.passes+' 失效 '+streetSoundR16.stats.failed,
      '资源错误 '+((p.errors||0)+(people.errors||0)+(t.errors||0)+(s.errors||0)+(c.errors||0)+(routeLife.stats.errors||0)+(cinematicArt.stats.errors||0)),
    ].join('\n');
  }
  return {update};
})();
