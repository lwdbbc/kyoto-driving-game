'use strict';
// R8: route-wide visitor/storefront layer. The accepted Gion sample remains
// owned by gionPilot. Register only actual built shop/sidewalk coordinates.
// Use the same crowd rigs and photographic atlases, no duplicated GLB loads.
// Static detail is built lazily in 30-45 m zones, baked by shared material;
// visible visitor rigs are pooled and never switched inside the view.
const routeLife=(()=>{
  const zones=new Map(), shops=[], visitors=[], anchors=[];
  const stats={zones:0,shopLocations:0,activeShops:0,walkers:0,portraits:0,scenic:0,stage:'',errors:0};
  let started=false,mats=null,portraitBatch=null,lastAtmos='',pool=[];
  const signs=['茶 房','和菓子','京 焼','蕎 麦','珈 琲','花 屋','呉 服','京漬物','甘 味','古 書'];
  const stock=[5,6,1,2,0,4,3,7,6,3],inside=[0,0,2,1,0,2,3,2,0,3];
  const tones=[0x435d44,0x91483e,0x395b75,0x664e3e,0x7d5638,0x924d62,0x52436b,0x8c693f,0x527849,0x34556a];
  const kinds=['man-rig','woman-rig','business-rig'];
  const vdir=new T.Vector3(),vpos=new T.Vector3(),proj=new T.Vector3();
  function zone(key,x,z,label){
    if(!zones.has(key))zones.set(key,{key,x,z,label,shops:[],markers:[],built:null});
    return zones.get(key);
  }
  function xy(rec,x,z){
    return [rec.x+Math.cos(rec.ry)*x+Math.sin(rec.ry)*z,rec.z-Math.sin(rec.ry)*x+Math.cos(rec.ry)*z];
  }
  function portrait(x,y,z,heading,row,h=1.7){
    visitors.push({x,y,z,heading,row,h});
  }
  function walker(x,y,z,dx,dz,kind,h,w,phase,span=4, hill=false, side=0){
    anchors.push({x,y,z,dx,dz,kind,h,w,phase,span,hill,side,variant:phase%8});
  }
  function registerShop(x,y,z,ry,w,id,hill=false){
    // Ignore the prototypes, streets outside the driveable route and the
    // Gion pilot. East-west westbound storefronts are part of the journey.
    if(!hill&&((Math.abs(x)<10&&z<-161&&z>-224)||x>22||z>-145||z<-322))return;
    if(!hill&&Math.abs(x)>10&&Math.abs(z+232)>12)return;
    const key=hill?'hill-'+Math.floor(-x/35):Math.abs(x)<10?'city-'+Math.floor(-z/35):'cross-'+Math.floor(-x/35);
    const zn=zone(key,x,z,hill?'东山街巷':'四条商店街');
    const rec={x,y,z,ry,w,id:((id%10)+10)%10,hill};zn.shops.push(rec);shops.push(rec);
    // Customers stop near (not in) the entrance/display. Avoid existing
    // forecourt parking gaps (these storefronts were actually registered).
    const [px,pz]=xy(rec,hill?w*.19:-w*.06,hill?.82:1.38);
    portrait(px,y+(hill?.10:.165),pz,ry+Math.PI,(id+1)%4,[1.63,1.69,1.74][id%3]);
    if(!hill&&id%2===0){
      const [qx,qz]=xy(rec,w*.30,1.67);
      portrait(qx,y+.165,qz,ry+Math.PI,id%4,1.68);
    }
    if(zn.shops.length%3===1){
      const [wx,wz]=xy(rec,hill?-w*.21:0,hill?1.04:2.04);
      walker(wx,y+(hill?.10:.165),wz,Math.cos(ry),-Math.sin(ry),kinds[id%3],1.62+.05*(id%4),.95+(id%3)*.04,id+shops.length,hill?1.1:1.65,hill,0);
    }
    stats.shopLocations=shops.length;
  }
  function hillPoint(d,side,off=.59){
    return [-d,gradeY(d)+.112,-centerS(d)-side*(roadSpan(d)+off)];
  }
  function registerSidewalk(d,sign,style){
    // A person fits in the 1.14 m pavement only if not occupying the
    // carriageway or the stone wall. Space visitors in islands of interest.
    if(style==='house'||(Math.round((d-5)/10)%3!==0))return;
    if(d<265||d>911||Math.abs(slope(d))>.22)return;
    const [x,y,z]=hillPoint(d,sign,.59),ry=sign>0?Math.PI:0;
    portrait(x,y,z,ry,style==='grove'?1:style==='garden'?2:0,style==='pine'?1.73:1.64);
    if(style==='garden'||style==='grove'){
      const [qx,qy,qz]=hillPoint(d+2.1,sign,.57);
      portrait(qx,qy,qz,ry+Math.PI*.2,3,1.72);
    }
    if(Math.round(d)%60===5){
      const [wx,wy,wz]=hillPoint(d-2.2,sign,.52);
      walker(wx,wy,wz,-1,-slope(d),kinds[Math.round(d/30)%3],1.67,1.01,d*.17,1.7,true,sign);
    }
    const zn=zone('scenic-'+Math.floor(d/40),x,z,sectionName(d));
    if(!zn.markers.length&&style!=='wall'){
      const [mx,my,mz]=hillPoint(d-3.1,sign,.93);
      zn.markers.push({x:mx,y:my,z:mz,ry,text:style==='grove'?'竹 林':style==='garden'?'庭 園':'散 策 路',style});
    }
  }
  function registerFixed(){
    // Bridge pedestrians stay inside the existing granite sidewalks.
    for(const [s,side,row] of [[42,-1,1],[64,1,0],[88,-1,2],[109,1,1],[135,-1,3],[128,1,2]]){
      portrait(side*7.03,.167,-s,side>0?PI/2:-PI/2,row,1.65+.035*row);
      if(s%2===0)portrait(side*6.96,.167,-s-1.4,side>0?PI/2:-PI/2,(row+2)%4,1.71);
    }
    walker(-5.67,.167,-52,0,-1,kinds[0],1.73,1.02,4,3.2);
    walker(5.68,.167,-100,0,-1,kinds[1],1.62,.96,5,3.2);
    // Actual lookout platform perimeter, away from bays and their approach.
    const Y=gradeY(LOT)+.03;
    for(const [dx,dz,row] of [[4,-10.3,0],[6,-10.3,1],[12,-10.3,2],[15,-10.3,3],[25,-10.3,1],[27,-10.3,2]])
      portrait(-LOT-dx,Y,-LOT_S+dz,PI,row,1.66+.027*row);
    walker(-LOT-19,Y,-LOT_S-10.1,-1,0,kinds[2],1.70,1.02,8,2.6);
  }
  function labelAtlas(){
    const map=texture(canvas(1280,512,(a,w,h)=>{
      for(let i=0;i<10;i++){
        const x=i%5*256,y=Math.floor(i/5)*256;
        a.fillStyle='#'+tones[i].toString(16).padStart(6,'0');a.fillRect(x,y,256,256);
        a.strokeStyle='#e1bc7b';a.lineWidth=5;a.strokeRect(x+8,y+8,240,240);
        a.fillStyle='#fff1d3';a.textAlign='center';a.textBaseline='middle';
        a.font='bold 52px serif';let str=signs[i].replace(/ /g,'');
        [...str].forEach((ch,j)=>a.fillText(ch,x+128,y+50+j*55));
        a.font='18px serif';a.fillText('京 都',x+128,y+229);
      }
    }));
    return new T.MeshStandardMaterial({map,color:0xffffff,roughness:.84,emissiveMap:map,emissive:0xffe4bd,emissiveIntensity:.08,side:T.DoubleSide});
  }
  function materialize(){
    if(mats)return;
    const a=gionShopLife.sharedStockMaterial?.(),b=gionShopLife.sharedInteriorMaterial?.();
    if(!a?.map||!b?.map)return; // fail open: original building remains
    // Reuse shared map via separate material to avoid changing Gion's look.
    mats={stock:a.clone(),interior:b.clone(),sign:labelAtlas(),wood:0x402d23,trim:0x986748,
      light:new T.MeshStandardMaterial({color:0xe9cfa0,emissive:0xffc273,emissiveIntensity:.28,roughness:.73}),
      red:new T.MeshStandardMaterial({color:0xa94a34,emissive:0xf16c43,emissiveIntensity:.12,roughness:.83})};
  }
  function atlas(g,mat,x,y,z,w,h,i,cols,rows,rotation=0){
    const geom=new T.PlaneGeometry(w,h),uv=geom.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,(i%cols+.012+.976*uv.getX(j))/cols,(rows-1-Math.floor(i/cols)+.012+.976*uv.getY(j))/rows);
    const m=mesh(g,geom,mat,x,y,z);m.rotation.y=rotation;return m;
  }
  function windowDisplay(g,x,y,z,w,h,mat,id,cols,rows){
    box(g,mats.wood,x,y,z-.075,w+.12,h+.13,.18);
    atlas(g,mat,x,y,z+.026,w,h,id,cols,rows);
    for(const d of [-1,1]){
      box(g,mats.trim,x+d*(w*.5+.03),y,z+.075,.065,h+.14,.095);
      box(g,mats.trim,x,y+d*(h*.5+.033),z+.075,w+.16,.066,.095);
    }
    box(g,mats.wood,x,y-.25,z+.08,w,.045,.09);
    box(g,mats.light,x,y+h*.44,z+.07,w*.91,.023,.036);
  }
  function buildZone(zn){
    if(zn.built)return;
    const g=group(scene);g.name='route-life-'+zn.key;
    for(const rec of zn.shops){
      const {x,y,z,ry,w,id,hill}=rec,b=group(g,x,y,z,ry);
      const wz=hill?.25:.44;
      // Preserve actual doorway (-.215w). The old window stays behind the
      // two-layer retail display with a tangible sill and gold light strip.
      windowDisplay(b,w*.22,1.49,wz,w*.33,1.88,mats.stock,stock[id],4,2);
      windowDisplay(b,-w*.025,1.50,wz,w*.135,1.87,mats.interior,inside[id],2,2);
      const sx=(id%2?1:-1)*w*.42,sz=hill?.52:.84;
      box(b,mats.wood,sx,3.04,sz,.095,1.25,.57);
      for(const d of [-1,1])atlas(b,mats.sign,sx+d*.052,3.04,sz,.49,1.13,id,5,2,d*PI/2);
      rod(b,mats.wood,[sx,3.71,.15],[sx,3.71,sz+.28],.025,.025,6);
      for(let j=0;j<(id%3===0?3:2);j++){
        const lx=-w*.39+j*w*.12,lz=hill?.39:.76;
        rod(b,mats.wood,[lx,2.96,lz],[lx,2.74,lz],.012,.012,5);
        oval(b,id%3===1?mats.red:mats.light,lx,2.54,lz,.126,.19,.126,0,0,10);
        for(const d of [-1,1])box(b,mats.wood,lx,2.54+d*.185,lz,.17,.031,.17);
      }
      if(!hill){
        box(b,0x76563b,w*.42,.32,.86,.59,.32,.34);
        for(let j=0;j<4;j++){
          const fx=w*.42+(j-1.5)*.13;
          oval(b,j%2?0x647b4d:0x405c3b,fx,.55,.86,.13,.20,.12,0,0,7);
          oval(b,id%2?0xbf6e68:0xe5c278,fx,.72,.86,.065,.06,.061,0,0,7);
        }
      }
    }
    for(const m of zn.markers){
      const b=group(g,m.x,m.y,m.z,m.ry);
      rod(b,0x5d4734,[0,0,0],[0,1.72,0],.035,.035,7);
      box(b,0x6f5137,0,1.52,0,.43,.63,.065);
      // Markers use simple pictograms; no imaginary new tourist destination.
      for(const v of [-1,1])plane(b,label(m.text,'#514335','#fff0c3',128,192,37,'serif',true),0,1.52,v*.038,.38,.57,v<0?PI:0);
    }
    bake(g);for(const m of g.children){m.castShadow=false;m.receiveShadow=true;}
    g.visible=false;zn.built=g;
  }
  function batch(){
    if(portraitBatch)return portraitBatch;
    const mat=gionCrowd.sharedPortraitMaterial?.();if(!mat)return null;
    const n=24,geo=new T.BufferGeometry(),p=new Float32Array(n*12),uv=new Float32Array(n*8),norm=new Float32Array(n*12),indices=[];
    for(let i=0;i<n;i++){let k=i*4;indices.push(k,k+1,k+2,k+2,k+1,k+3);}
    geo.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('normal',new T.BufferAttribute(norm,3).setUsage(T.DynamicDrawUsage));geo.setIndex(indices);
    const m=new T.Mesh(geo,mat);m.name='route-portrait-batch';m.frustumCulled=false;m.castShadow=false;m.visible=false;scene.add(m);
    portraitBatch={geo,p,uv,norm,m,n};return portraitBatch;
  }
  function relevance(x,z,cam){
    const dx=x-cam.position.x,dz=z-cam.position.z;
    return Math.hypot(dx,dz)+(dx*vdir.x+dz*vdir.z<-1?45:0);
  }
  function avoid(x,z){
    return typeof state!=='undefined'&&typeof pushOutOfCar==='function'&&pushOutOfCar(x,-z,state,1.42,2.9).pushed;
  }
  function updatePortraits(active,cam){
    const b=batch();if(!b)return;
    let n=0;
    if(active){
      const candidates=visitors.filter(r=>{const d=Math.hypot(r.x-cam.position.x,r.z-cam.position.z);return d<58&&d>1.8&&!avoid(r.x,r.z);})
          .sort((a,b)=>relevance(a.x,a.z,cam)-relevance(b.x,b.z,cam)).slice(0,b.n);
      for(const r of candidates){
        const ang=Math.atan2(cam.position.x-r.x,cam.position.z-r.z),q=((Math.round((ang-r.heading)/(PI/2))%4)+4)%4,idx=q===1?3:q===3?1:q;
        const ww=r.h*2/3;
        for(let j=0;j<4;j++){
          const u=j%2,v=j>=2?1:0,k=n*4+j,t=(u-.5)*ww;
          b.p.set([r.x+Math.cos(ang)*t,r.y+v*r.h,r.z-Math.sin(ang)*t],k*3);
          b.norm.set([Math.sin(ang),0,Math.cos(ang)],k*3);
          b.uv.set([(idx+.006+.988*u)/4,(3-r.row+.006+.988*v)/4],k*2);
        }n++;
      }
    }
    b.m.visible=n>0;b.geo.setDrawRange(0,n*6);
    if(n)for(const a of ['position','uv','normal'])b.geo.attributes[a].needsUpdate=true;
    stats.portraits=n;
  }
  function sample(a,t){
    const phase=(t*.14+a.phase)%tau,s=a.span*Math.sin(phase),motion=Math.abs(Math.cos(phase))>.14;
    let x=a.x+a.dx*s,z=a.z+a.dz*s,y=a.y;
    if(a.hill&&a.side){const pt=hillPoint(-x,a.side,.55);y=pt[1];z=pt[2];}
    else if(a.hill)y=gradeY(-x)+.17;
    return {x,y,z,motion,heading:Math.atan2(-a.dx,-a.dz)+(Math.cos(phase)<0?PI:0)};
  }
  function updateWalkers(active,cam,t){
    // A four-rig pool for the entire non-pilot route, reused only after a
    // person is outside the expanded camera range. No visible model swaps.
    const limit=touchDevice?4:5;
    const selection=active?anchors.map(a=>({a,p:sample(a,t)})).filter(({p})=>Math.hypot(p.x-cam.position.x,p.z-cam.position.z)<40&&!avoid(p.x,p.z))
      .sort((a,b)=>relevance(a.p.x,a.p.z,cam)-relevance(b.p.x,b.p.z,cam)).slice(0,limit):[];
    for(const n of pool){n.current=null;if(n.a&&active){
      const p=sample(n.a,t);if(Math.hypot(p.x-cam.position.x,p.z-cam.position.z)<48){n.current=p;}
    }}
    for(const {a,p} of selection){
      let n=pool.find(n=>n.a===a);
      if(n){n.current=p;continue;}
      n=pool.find(n=>!n.current&&n.kind===a.kind);
      if(!n&&pool.length<limit&&gionCrowd.sharedRig?.(a.kind)){
        const rig=gionCrowd.cloneWalker?.({kind:a.kind,h:a.h,w:a.w,variant:a.variant,offset:a.phase});
        if(rig){n={rig,kind:a.kind,a:null,current:null,last:null,heading:p.heading,phase:a.phase};pool.push(n);}
      }
      if(!n)continue;n.a=a;n.current=p;n.last=null;n.heading=p.heading;n.phase=a.phase;
    }
    stats.walkers=0;
    for(const n of pool){
      const {rig,p}= {rig:n.rig,p:n.current};
      rig.g.visible=!!(active&&p&&!avoid(p.x,p.z));if(!rig.g.visible){n.last=null;continue;}
      rig.g.position.set(p.x,p.y,p.z);
      if(n.last){const ds=Math.hypot(n.last.x-p.x,n.last.z-p.z);if(ds<2&&p.motion)n.phase+=ds/.91;}
      else n.heading=p.heading;
      const da=Math.atan2(Math.sin(p.heading-n.heading),Math.cos(p.heading-n.heading));n.heading+=sat(da,-.14,.14);rig.g.rotation.y=n.heading;
      if(rig.mixer&&rig.clip)rig.mixer.setTime(((n.phase%1+1)%1)*rig.clip.duration);
      n.last=p;stats.walkers++;
    }
  }
  function update(mode,cam,p){
    if(!context||!p)return;
    if(!started){registerFixed();started=true;}
    cam.getWorldDirection(vdir);
    // Do not compete for the accepted pilot street's budget. Other sections
    // use capped separate geometry; eco and CPU preserve original visuals.
    const pilot=p.s>148&&p.s<224&&Math.abs(p.x)<14, active=mode!=='eco';
    if(active){gionCrowd.preloadShared?.();gionShopLife.preloadShared?.();}
    materialize();
    if(mats&&lastAtmos!==currentAtmos){lastAtmos=currentAtmos;
      const dusk=lastAtmos==='dusk',sunset=lastAtmos==='sunset';
      mats.stock.emissiveIntensity=mats.interior.emissiveIntensity=dusk?.82:sunset?.53:.22;
      mats.sign.emissiveIntensity=dusk?.48:sunset?.24:.10;
      mats.light.emissiveIntensity=dusk?1.32:sunset?.83:.28;mats.red.emissiveIntensity=dusk?.75:sunset?.48:.12;
    }
    // Zone-level lazy build (max 1 new zone per frame). Hide before entering
    // distant sections; no added all-map scene geometry or full-map NPCs.
    const nearby=[...zones.values()].filter(z=>active&&Math.hypot(z.x-cam.position.x,z.z-cam.position.z)<71)
      .sort((a,b)=>relevance(a.x,a.z,cam)-relevance(b.x,b.z,cam)).slice(0,pilot?2:3);
    let made=false;stats.activeShops=stats.scenic=stats.zones=0;
    for(const z of nearby)if(mats&&!z.built&&!z.failed&&!made){made=true;try{buildZone(z);}catch(e){z.failed=true;stats.errors++;console.warn('route art optional',e);}}
    for(const z of zones.values())if(z.built){z.built.visible=nearby.includes(z);if(z.built.visible){stats.zones++;stats.activeShops+=z.shops.length;stats.scenic+=z.markers.length;}}
    stats.stage=p.x>-15?(p.s<153?'鸭川桥':'祇园周边'):sectionName(-p.x);
    updatePortraits(active,cam);updateWalkers(active&&!pilot,cam,p.time);
  }
  return {registerShop,registerSidewalk,update,stats,shops,visitors,anchors,zones};
})();
