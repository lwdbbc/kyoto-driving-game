'use strict';
// R39: virtual automatic transmission for manual free driving. The real
// drive selector remains D/P/R. No change to traffic law or speed-aid logic.
const r39Sport = (() => {
  const ratios=[0,118,87,65,49], up=[0,38,62,87,Infinity], down=[0,0,28,48,70];
  function update(p,active,dt){
    const k=Math.abs(p.v)*3.6;
    const s=p.r39Drive||(p.r39Drive={active:false,gear:1,rpm:800,shift:0});
    if(!active){
      s.active=false;s.gear=1;s.shift=0;
      s.rpm=p.engine?Math.min(6500,800+k*32):0;
      return s;
    }
    if(!s.active){
      s.active=true;s.gear=k>=87?4:k>=62?3:k>=38?2:1;s.shift=0;
      s.rpm=p.engine?Math.max(800,k*ratios[s.gear]):0;
    }
    const g=s.gear,newGear=k>=up[g]&&g<4?g+1:k<down[g]&&g>1?g-1:g;
    if(newGear!==g){s.gear=newGear;s.shift=.24;}
    const target=p.engine?Math.min(6800,Math.max(850,k*ratios[s.gear]+p.gas*1050*Math.exp(-k/24))):0;
    s.rpm+=(target-s.rpm)*(1-Math.exp(-dt*(s.shift?11:7)));
    s.shift=Math.max(0,s.shift-dt);
    return s;
  }
  // Mild, physically continuous shift torque dip, no velocity teleport.
  function torque(p){return p.r39Drive?.active?1-.25*Math.sin(Math.PI*p.r39Drive.shift/.24):1;}
  function rpm(p){return p?.r39Drive?.rpm??(p?.engine?800:0);}
  function label(p){return p.r39Drive?.active&&p.gear>0?'D'+p.r39Drive.gear:p.gear===0?'P':p.gear<0?'R':'D';}
  function active(p){return !!p?.r39Drive?.active&&!paused&&!p.finish&&!trip.ended&&!p.hand&&p.engine&&p.gear>0&&!assisted&&!auto&&!r31Autopilot.enabled&&!p.entry&&!p.home&&!p.parkAssist;}
  function panel(p){
    if(!active(p)||!p.go)return '';
    let rev=rpm(p),segments=Math.max(0,Math.min(10,Math.round(rev/620)));
    const pedal=(v)=>Math.round(sat(v)*10)*10,grip=r48Grip.hud(p);
    return '<div class="r39-revs" aria-label="发动机转速及踏板压力"><div class="r39-bars">'+Array.from({length:10},(_,i)=>'<i'+(i<segments?' class="lit"':'')+'></i>').join('')+'</div><span>'+Math.round(rev/100)*100+' RPM</span><div class="r44-pedals" aria-label="油门与刹车"><i class="gas" style="--p:'+pedal(p.gas)+'%"></i><i class="brake" style="--p:'+pedal(p.brake)+'%"></i></div><span class="r48-load '+grip.tone+'">'+(grip.wet?'湿地':'干地')+' · 负荷 '+grip.load+'%</span></div>';
  }
  // R71: peripheral speed texture moves with actual game distance,
  // not a CSS clock. Never blur the road, paint across controls or move
  // the fixed camera. Restricted/slow/assisted driving remains clean.
  let prior=-1,owner=null,lastKm=0,phase=0,lastPhase=-1,lastPaint=-1;
  const tile=64/Math.cos(22*Math.PI/180);
  const stats={amount:0,phase:0,updates:0,extraPasses:0};
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function view(p){
    const el=document.getElementById('r39-motion');
    if(!el)return;
    const km=trip.km||0,delta=owner===p?Math.max(0,Math.min(4,(km-lastKm)*1000)):0;
    if(owner!==p||km<lastKm){owner=p;phase=0;lastPhase=-1;lastPaint=-1;}
    lastKm=km;
    const nearJunction=Math.hypot(p.x+700,p.s-270)<65||Math.hypot(p.x,p.s-232)<55;
    const eligible=active(p)&&p.go&&external&&qualityMode!=='eco'&&!reduced.matches&&p.v>0&&!p.contact&&speedLimit(p)>20&&!nearJunction;
    const amount=eligible?Math.round(20*ease(sat((Math.abs(p.v)*3.6-44)/40)))/20:0;
    if(amount>0){
      phase=(phase+delta*5.5)%tile; // bounded, repeatable displacement of a tiny edge-only texture
      const px=Math.round(phase);
      if(px!==lastPhase&&(lastPaint<0||p.time-lastPaint>=1/30)){el.style.setProperty('--r71-flow',px+'px');lastPhase=px;lastPaint=p.time;stats.updates++;}
    }
    if(amount!==prior){el.style.opacity=String(amount*.72);prior=amount;}
    stats.amount=amount;stats.phase=phase;
  }
  return {update,torque,rpm,label,active,panel,view,stats};
})();
