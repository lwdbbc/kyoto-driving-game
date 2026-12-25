'use strict';
// R26: actual contiguous one-way scenic loop, not a teleport or renamed
// main-road section. X/S coordinates are game-compressed, not real geography.
const loopR26=(()=>{
  const points=[],zones=[],nodes=new Map(),people=[],half=4.1,roadS=390,returnS=520;
  const ids=['temple','fushimi','kinkaku','arashiyama'];
  const sites={temple:280,fushimi:390,kinkaku:500,arashiyama:610};
  function add(x,s){
    const a=points.at(-1);
    if(a&&Math.hypot(x-a.x,s-a.s)<.001)return;
    points.push({x,s,m:a?a.m+Math.hypot(x-a.x,s-a.s):0});
  }
  function linear(x,s){const a=points.at(-1),n=Math.ceil(Math.hypot(x-a.x,s-a.s)/1.2);for(let i=1;i<=n;i++)add(mix(a.x,x,i/n),mix(a.s,s,i/n));}
  function cubic(b,c,d){
    const a=points.at(-1),n=Math.ceil((Math.hypot(a.x-b[0],a.s-b[1])+Math.hypot(b[0]-c[0],b[1]-c[1])+Math.hypot(c[0]-d[0],c[1]-d[1]))/1.15);
    for(let i=1;i<=n;i++){const t=i/n,q=1-t;add(q*q*q*a.x+3*q*q*t*b[0]+3*q*t*t*c[0]+t*t*t*d[0],q*q*q*a.s+3*q*q*t*b[1]+3*q*t*t*c[1]+t*t*t*d[1]);}
  }
  add(-154,lineS(154));linear(-182,lineS(182));
  cubic([-214,lineS(182)+1],[-185,390],[-250,390]);
  linear(-671,390);
  cubic([-707,390],[-726,412],[-726,450]);
  linear(-726,468);
  cubic([-726,505],[-704,520],[-664,520]);
  const returnM=points.at(-1).m;
  linear(-188,520);
  cubic([-155,520],[-148,500],[-148,463]);
  linear(-148,278);
  cubic([-148,246],[-154,234.0],[-130,234.0]);
  linear(-111,234.0);
  const length=points.at(-1).m;
  const buckets=new Map(),size=22;
  const key=(x,s)=>Math.floor(x/size)+':'+Math.floor(s/size);
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1];
    for(let cx=Math.floor((min(a.x,b.x)-half-2)/size);cx<=Math.floor((max(a.x,b.x)+half+2)/size);cx++)
      for(let cs=Math.floor((min(a.s,b.s)-half-2)/size);cs<=Math.floor((max(a.s,b.s)+half+2)/size);cs++){
        const k=cx+':'+cs;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i);
      }
  }
  function segment(i,x,s){
    const a=points[i],b=points[i+1],dx=b.x-a.x,ds=b.s-a.s;
    const t=sat(((x-a.x)*dx+(s-a.s)*ds)/(dx*dx+ds*ds||1));
    const X=a.x+dx*t,S=a.s+ds*t;
    return {m:mix(a.m,b.m,t),index:i,x:X,s:S,off:Math.hypot(x-X,s-S),heading:Math.atan2(-dx,ds)};
  }
  function project(x,s,local=false){
    let best=null,indices=local?(buckets.get(key(x,s))||[]):null;
    if(indices){for(const i of indices){const q=segment(i,x,s);if(!best||q.off<best.off)best=q;}}
    else for(let i=0;i<points.length-1;i++){const q=segment(i,x,s);if(!best||q.off<best.off)best=q;}
    return best;
  }
  function pathProjection(p){
    if(!p.r26Active)return project(p.x,p.s);
    // The two Gion junctions lie near each other. Use uninterrupted
    // progress (not globally nearest geometry) to disambiguate start/end.
    let best=null,lo=max(0,(p.r26Progress||0)-45),hi=min(length,(p.r26Progress||0)+92);
    for(let i=0;i<points.length-1;i++){if(points[i+1].m<lo)continue;if(points[i].m>hi)break;const q=segment(i,p.x,p.s);if(!best||q.off<best.off)best=q;}
    return best||project(p.x,p.s);
  }
  function point(m){
    m=sat(m,0,length);let l=0,r=points.length-1;
    while(r-l>1){let i=(l+r)>>1;if(points[i].m<=m)l=i;else r=i;}
    const a=points[l],b=points[r],t=(m-a.m)/(b.m-a.m||1);
    return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),a:Math.atan2(a.x-b.x,b.s-a.s)};
  }
  function lotContains(x,s){
    return ids.some(id=>abs(x+sites[id])<20.0&&s<=roadS+.1&&s>roadS-16.2);
  }
  function road(x,s){const q=project(x,s,true);return lotContains(x,s)||!!q&&q.off<half;}
  function branch(p){return !!p.r26Active||p.s>306&&!!project(p.x,p.s,true)&&road(p.x,p.s)||lotContains(p.x,p.s);}
  function junction(p){return p.x<-119&&p.x>-184&&abs(p.s-lineS(-p.x))<3.8&&p.gear===1&&!p.home&&!p.entry&&!p.hand&&p.engine&&abs(angleDiff(p.a,PI/2))<.65&&!p.r26Active;}
  function initTrace(){
    return {points,length,turn:0,lot:length,curves:[],stations:ids.map(id=>({b:spotBy(id),m:project(-sites[id],roadS).m}))};
  }
  function frame(p){const q=pathProjection(p),trace=initTrace();return {...q,trace,back:false,loop:true,left:length-q.m,turn:0};}
  function stage(p){
    const q=pathProjection(p);
    if(q.m>=returnM)return q.m>length-65?'祇园 · 环线归来':'北郊水岸 · 回程';
    if(q.x>-245)return '祇园出发 · 陶艺坡道';
    if(q.x>-345)return '清水寺 · 山门陶艺街';
    if(q.x>-455)return '伏见稻荷 · 酒藏水巷';
    if(q.x>-565)return '金阁寺 · 松林庭园';
    return '岚山 · 竹林渡口';
  }
  function toggle(p){
    if(p.r26Active){
      if((p.r26Progress||0)<30&&abs(p.s-centerS(-p.x))<4){p.r26Active=false;p.r26Guide=false;flash('已取消分岔 · 继续原东山路线');return true;}
      p.r26Guide=!p.r26Guide;flash(p.r26Guide?'环线引导开启 · 按住 W':'环线手动驾驶 · T 恢复引导');return true;
    }
    if(!junction(p))return false;
    p.r26Active=true;p.r26Guide=true;p.r26Complete=false;p.r26Progress=0;p.guided=false;p.home=false;p.returning=false;
    flash('进入四地标独立环线 · 按住 W · A/D 接管');return true;
  }
  function tick(p){
    if(trip.mode==='demo')return;
    // Manual entry is recognised only beyond the original carriageway.
    const q=p.r26Active?pathProjection(p):project(p.x,p.s,true);
    if(!p.r26Active&&!p.home&&!p.r26Complete&&q&&q.off<half&&q.m>29&&q.m<145&&p.s>242&&abs(p.s-centerS(-p.x))>5){
      p.r26Active=true;p.r26Guide=false;p.r26Progress=q.m;
    }
    if(!p.r26Active)return;
    if(!q)return;
    if(q.m<140||q.m>p.r26Progress-35&&q.m<p.r26Progress+45)p.r26Progress=max(p.r26Progress||0,q.m);
    if(p.r26Progress>=length-30&&q.m>=length-3&&q.off<4){
      p.r26Active=false;p.r26Guide=false;p.r26Complete=true;trip.r26Laps=(trip.r26Laps||0)+1;
      trip.log.push({what:'四地标环线 · 经北郊水岸返回祇园',t:trip.time});
      flash('环线完成 · 已返回祇园 · 可继续原路线或查看日志',4);
    }
  }
  function control(p,c,manual){
    if(!p.r26Active||p.home||p.entry||p.gear!==1||!p.r26Guide)return;
    if(manual||p.returning)return; // real steering takes precedence
    const q=pathProjection(p);
    const next=point(q.m+max(3.2,p.v*.92)),far=point(q.m+12);
    const dx=p.x-next.x,ds=next.s-p.s;
    let bend=abs(angleDiff(far.a,q.heading));
    let goal=min(5.47,5.47-2.4*min(1,bend));
    if(q.m>length-18)goal=min(goal,3.2);
    // Use normal steering / engine / brake, never reposition.
    const steer=Math.atan(5.94*sin(angleDiff(Math.atan2(dx,ds),p.a))/max(2.5,Math.hypot(dx,ds)));
    const a=pedal(p,{goal,steer});
    c.steer=a.steer;c.gas=min(c.gas,a.gas);c.brake=max(c.brake,a.brake);
  }
  function nav(p,make){
    const f=frame(p),b=spotBy(p.entry)||bayAt(p)||inLot(p),q=point(f.m+13),turn=angleDiff(q.a,f.heading);
    if(b?.r26)return navParking(p,b,make);
    if(p.hand)return make('park','手刹已拉起','按 B 松开手刹','B');
    if(p.gear===0)return make('park','当前为 P 挡','按 P 切回前进挡','P');
    if(!p.engine)return make('park','发动机已关闭','按 I 点火','I');
    if(p.gear<0)return make('reverse','正在倒车','W 缓慢后退 · 停稳后 R 回 D','W');
    const after=f.m>returnM-80;
    return make(abs(turn)>.24?(turn>0?'bendL':'bendR'):'straight',
      f.m>length-85?'返回祇园 · 沿蓝色返程线':after?'北郊水岸返程':'四地标独立去程',
      (p.r26Guide?'按住 W · 可随时转向':'T 开启引导 · 手动沿路')+' · 距祇园 '+metres(f.left),p.r26Guide?'W':'T',stage(p));
  }
  // Segment-level visibility; road mesh built near player only, no assets
  // downloaded for branch, no new GPU context. Colours/layout distinguish
  // outbound hillside, sake warehouses, pine park, bamboo and return canal.
  for(let m=0;m<length;m+=32)zones.push({lo:m,hi:min(length,m+32),mid:point(m+16)});
  function strip(g,z,lo,hi,mat,h=0){
    return grid(g,mat,Math.max(1,Math.ceil((hi-lo)/1.5)),1,(u,v)=>{
      const p=point(mix(lo,hi,u)),w=mix(max(...z),min(...z),v);
      const x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);
      return [x,gradeY(-x)+h,-s];
    });
  }
  function sign(g,p,txt,w=4.3){
    const x=p.x+5.45*cos(p.a),s=p.s+5.45*sin(p.a);
    siteBoard(g,x,gradeY(-x)+.06,-s,p.a,txt,w,'#1b5d65','#fff8d8');
  }
  function building(g,p,w,style,idx){
    const x=p.x+w*cos(p.a),s=p.s+w*sin(p.a),y=gradeY(-x);
    const o=group(g,x,y,-s,p.a+(w>0?-PI/2:PI/2)),h=style===0?4.5:style===1?5.7:3.0;
    const wall=[0xc5a584,0xe5dac8,0xaaaeb0,0xe3cfab][idx%4],roof=[0x514f4b,0x3c423e,0x6c5642][idx%3];
    box(o,wall,0,h/2,-2.2,8.2,h,4.8);
    roofG(o,0,h,-2.2,8.75,5.6,1.2);
    for(let k=-2;k<=2;k++){
      box(o,0x514638,k*1.48,1.75,.24,1.30,2.8,.15);
      box(o,windowGlow,k*1.48,2.05,.33,1.02,1.83,.06);
      for(let j=-1;j<=1;j++)box(o,0x624e3b,k*1.48+j*.29,2.05,.38,.045,1.82,.05);
    }
    if(style===1){ // brewery: white plaster, black loading doors, barrels
      box(o,0x3a3631,0,1.65,.47,2.8,3.1,.24);
      for(let t of [-1,1]){rod(o,0xa57b48,[t*3,.1,.9],[t*3,1.17,.9],.52,.52,13);for(let yy of [.23,.90])rod(o,0x4c4035,[t*3,yy,.9],[t*3,yy+.06,.9],.535,.535,13);}
    }
    if(style!==1){
      // Different shop awnings and actual window objects, carved upper wall.
      const tint=[0x87483c,0x3c6658,0x385b78,0x8b7650][idx%4];
      box(o,tint,0,3.22,.73,7.6,.16,1.45,0,.0,.0);
      for(let k=0;k<5;k++){box(o,tint,-2.75+k*1.37,2.83,1.44,1.27,.65,.065);box(o,0xe7dcca,-2.75+k*1.37,2.96,1.48,.27,.08,.03);}
      for(const k of [-3.0,3.0]){box(o,0x68523c,k,.22,1.35,.8,.43,.63);oval(o,0x557a45,k,.67,1.35,.45,.55,.38,0,0,8);}
      if(idx%2===0)for(let k=0;k<3;k++)oval(o,[0x9e5438,0x426b71,0xe2c795][k],-1.25+k*.58,1.23,.48,.18,.27,.16,0,0,8);
    }
    const names=style===1?['伏見 酒蔵','清酒 醸造所','仕込水','米麹工房']:style===0?['京焼 工房','清水 坂茶房','陶器窯','町家ギャラリー']:['珈琲','青果店','自転車店','川辺食堂'];
    plane(o,label(names[idx%4],'#443b30','#fff2d1',256,64,34,'sans-serif'),0,h-.43,.27,4.6,.65);
    box(o,0x78574a,0,.30,1.15,3.4,.55,.80);
    if(style===0)for(let i=0;i<5;i++){oval(o,[0xa36a44,0x54767b,0xece0c6][i%3],-1.3+i*.62,.75,1.15,.22,.27,.22,0,0,8);}
  }
  let windowGlow,terrain;
  function landscape(){
    if(terrain)return;
    terrain=group();
    windowGlow=context?new T.MeshStandardMaterial({color:0x9a9a77,roughness:.55,emissive:0xfabe79,emissiveIntensity:.07}):material(0xa9ab8d);
    // Continuous low-cost terrain/road bed supports long views beyond the
    // detailed zones without first-frame geometry or network assets.
    grid(terrain,greenGround,120,24,(u,v)=>{const x=mix(-805,-95,u),s=mix(308,577,v);return [x,gradeY(-x)-.16,-s];});
    strip(terrain,[-half,half],0,length,laneMat,.019);
    for(const side of [-1,1])strip(terrain,[side*half,side*6.2],0,length,sideMat,.021);
    bake(terrain);
  }
  function createZone(z){
    const g=group(),lo=z.lo,hi=z.hi,m=(lo+hi)/2,p=point(m),ret=m>=returnM-10;
    // Junction/apron overlaps existing old road only at entry/exit.
    strip(g,[-half,half],lo,hi,laneMat,.035);
    strip(g,[-.075,.075],lo,hi,ret?unlit(0x70b9d3):yellowStripe,.052);
    for(const side of [-1,1]){
      for(let k=lo;k<hi;k+=4){const end=min(hi,k+4),q=point((k+end)/2);
        if(side<0&&abs(q.s-roadS)<1&&ids.some(id=>abs(q.x+sites[id])<20))continue;
        strip(g,[side*half,side*6.2],k,end,sideMat,.10);
      }
      strip(g,[side*6.2,side*31],lo,hi,greenGround,-.045);
    }
    const section=ret?4:p.x>-345?0:p.x>-455?1:p.x>-565?2:3;
    if(p.s>275&&p.s<545)for(let t=lo+5;t<hi-3;t+=9){
      const v=point(t),id=Math.floor(t/9);
      for(const side of [-1,1]){
        const w=side*9.3,x=v.x+w*cos(v.a),s=v.s+w*sin(v.a);
        // Keep pads and all landmark precincts free of blocking props.
        if(ids.some(k=>abs(x+sites[k])<25&&s>300&&s<390))continue;
        if(ret){
          if(side>0){
            // Flat irrigation canal / riverside embankment, open horizon,
            // no repeated machiya walls.
            const a=point(t);let ox=15*cos(a.a),os=15*sin(a.a);
            const xx=a.x+ox,ss=a.s+os,yy=gradeY(-xx);
            const q=group(g,xx,yy,-ss,a.a);
            floor(q,0x729fa3,0,.01,0,7.6,9.2);
            box(q,0xaba89b,-4,.25,0,.5,.5,9.2);box(q,0xaba89b,4,.25,0,.5,.5,9.2);
            for(let j=0;j<3;j++)rod(q,0x615b47,[-4.1,.55,-4+j*4],[-4.1,1.04,-4+j*4],.045);
            box(q,0x817a62,-4.1,1.01,0,.11,.1,9.2);
          }else if(id%3===0)building(g,v,-11.5,3,id);
          else {tree(g,x,-s,6.5+(id%3),gradeY(-x),true,'maple');}
        }else if(section<=1&&side>0){building(g,v,9.1,section,id);if(id%2===0)tree(g,v.x+7*cos(v.a),-v.s-7*sin(v.a),5.5,gradeY(-v.x),true,'maple');}
        else if(section===3){for(let j=0;j<5;j++){
          const bx=x+(j-2)*1.1,bs=s+side*j*.54,y=gradeY(-bx),h=8.6+(id+j)%4;
          rod(g,bambooMat,[bx,y,-bs],[bx+.25,y+h,-bs],.072,.042,6);
          plane(g,leaves[(id+j)%3],bx,y+h-.6,-bs,3.1,3.0,j*.7,-.3);
        }}
        else {tree(g,x,-s,7+(id%4),gradeY(-x),true,section===2?'pine':'maple');}
      }
      if(abs(sin(v.a))>.94&&v.s>325){
        const side=ret?-1:1,px=v.x+side*5.2*cos(v.a),ps=v.s+side*5.2*sin(v.a);
        routeLife.registerLoopVisitor(px,gradeY(-px)+.12,-ps,-sin(v.a),-cos(v.a),ret?'river':'city',section,id);
      }
      if(id%4===0){
        const x=v.x+6.35*cos(v.a),s=v.s+6.35*sin(v.a),y=gradeY(-x);
        lamp(g,x,y,-s,2.6,section!==4);nightR19.register(x,y+.04,-s,4.8,4.4,0,0);
      }
    }
    if(lo<35)sign(g,point(12),'四地標環状道　↗');
    if(lo<=returnM&&hi>=returnM)sign(g,point(returnM-1),'帰路　祇園方面　→');
    if(lo<returnM&&hi>returnM-64)sign(g,point(max(lo+1,min(hi-2,returnM-38))),'岚山から祇園へ　→');
    if(lo>length-100&&lo<length-62)sign(g,point(lo+6),'祇園　出口　→');
    if(ret&&Math.floor(lo/32)%4===0)sign(g,point(lo+10),'祇園方面　帰路');
    // Paint arrow chevrons in the direction of travel, blue on return.
    for(let t=lo+10;t<hi-2;t+=18){
      const v=point(t),o=group(g,v.x,gradeY(-v.x)+.06,-v.s,v.a),mat=ret?unlit(0xaad7e4):unlit(0xeedeac);
      floor(o,mat,0,0,.35,.18,1.8);
      for(const side of [-1,1]){const q=floor(o,mat,side*.24,.003,-.42,.18,.8);q.rotation.z=side*.65;}
    }
    bake(g);g.updateWorldMatrix(true,true);nodes.set(z,g);
  }
  const lots=new Map();
  function makeLot(b){
    const g=group(),d=b.d;
    grid(g,laneMat,28,4,(u,v)=>{const x=-d+mix(-20,20,u),s=mix(roadS-16.1,roadS+.1,v);return [x,gradeY(-x)+.045,-s];});
    bayOutline(g,b);siteBoard(g,b.x+6,gradeY(d)+.06,-b.s+3.2,PI*.5,'P　'+b.name,4.9);
    for(let k=-18;k<19;k+=2){const x=-d+k;box(g,0x8c8979,x,gradeY(-x)+.55,-(roadS-16.25),2.01,1.1,.22);}
    // No static car in the legal driveable pad. Pedestrians stay outside,
    // move on an independent footpath and never enter driving boundaries.
    bake(g);lots.set(b.id,g);
    for(let j=0;j<3;j++){
      const root=group(),m=dressMan(root,[0x477d83,0xb9a17e,0xa34955][j],0x43504c,(j+d)%5);
      lotWalkers.push(m);people.push({root,m,b,j});
    }
  }
  function update(p){
    const near=zones.filter(z=>Math.hypot(p.x-z.mid.x,p.s-z.mid.s)<102);
    if(startupR20.allowed){
      if(near.length&&!terrain)landscape();
      if(terrain)terrain.visible=near.length>0;
      if(windowGlow?.emissiveIntensity!==undefined)windowGlow.emissiveIntensity=.08+streetAtmosR15.brightness()*1.15;
      const pending=near.filter(z=>!nodes.has(z)).sort((a,b)=>Math.hypot(p.x-a.mid.x,p.s-a.mid.s)-Math.hypot(p.x-b.mid.x,p.s-b.mid.s))[0];
      if(pending){const old=seed;seed=(27731+pending.lo*101)>>>0;try{createZone(pending);}finally{seed=old;}}
      for(const id of ids){const b=spotBy(id);if(!lots.has(id)&&Math.hypot(p.x-b.x,p.s-b.s)<105)makeLot(b);}
    }
    for(const [z,g] of nodes)g.visible=near.includes(z);
    for(const [id,g] of lots){const b=spotBy(id);g.visible=Math.hypot(p.x-b.x,p.s-b.s)<105;}
    for(const a of people){
      const {root,m,b,j}=a;
      root.visible=Math.hypot(p.x-b.x,p.s-b.s)<66;
      if(!root.visible)continue;
      const phase=p.time*.29+j*1.5,x=b.x-11+j*9+4*sin(phase),s=roadS-18.1-j*.85;
      m.root.position.set(x,gradeY(-x)+.08,-s);
      m.root.rotation.y=cos(phase)>0?-PI/2:PI/2;
      m.walk(p.time*6.6+j,.8*abs(cos(phase)));
    }
  }
  function overview(){
    const xy=(x,s)=>[( -x-100)*.68+25,260-(s-215)*.68];
    const poly=(list)=>list.map(p=>xy(p.x,p.s).map(v=>v.toFixed(1)).join(',')).join(' ');
    const old=[];for(let d=100;d<=920;d+=4)old.push({x:-d,s:lineS(d)});
    const go=points.filter(p=>p.m<=returnM),back=points.filter(p=>p.m>=returnM-1.8);
    let tags='';
    for(const [i,id] of ids.entries()){
      const [x,y]=xy(-sites[id],roadS);
      tags+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="#c09345" stroke="#fff" stroke-width="2"/><text x="'+x+'" y="'+(y+19)+'" text-anchor="middle" font-size="12" fill="#23443c">'+['清水寺','伏见稻荷','金阁寺','岚山'][i]+'</text>';
    }
    const [jx,jy]=xy(-165,230),[ex,ey]=xy(-116,234);
    return '<svg viewBox="0 0 600 285" width="100%" role="img" aria-label="原路线灰色，独立去程绿色，蓝色回程，祇园起终点" style="background:#f1f5ec;border-radius:10px;display:block"><polyline points="'+poly(old)+'" fill="none" stroke="#8d948c" stroke-width="4" stroke-dasharray="5 4"/><polyline points="'+poly(go)+'" fill="none" stroke="#267758" stroke-width="5" stroke-linejoin="round"/><polyline points="'+poly(back)+'" fill="none" stroke="#347aa3" stroke-width="5"/>'+tags+'<circle cx="'+jx+'" cy="'+jy+'" r="6" fill="#267758"/><circle cx="'+ex+'" cy="'+ey+'" r="6" fill="#347aa3"/><text x="'+(jx+10)+'" y="'+(jy-11)+'" font-size="12" fill="#23443c">祇园入口 / T</text><text x="'+(ex+10)+'" y="'+(ey+22)+'" font-size="12" fill="#23443c">返回祇园</text><text x="280" y="35" font-size="13" fill="#347aa3">← 北郊水岸回程</text><text x="280" y="131" font-size="13" fill="#267758">去程 →</text><text x="450" y="245" font-size="12" fill="#667064">原东山路线</text></svg><small>绿线去程 · 蓝线回程 · 灰线原路线。压缩游戏地图，非实地道路导航。</small>';
  }
  return {overview,ids,sites,roadS,returnS,road,lotContains,project,point,points,length,returnM,branch,junction,frame,stage,toggle,tick,control,nav,update};
})();
