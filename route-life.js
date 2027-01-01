'use strict';
// R8: route-wide visitor/storefront layer. The accepted Gion sample remains
// owned by gionPilot. Register only actual built shop/sidewalk coordinates.
// Use the same crowd rigs and photographic atlases, no duplicated GLB loads.
// Static detail is built lazily in 30-45 m zones, baked by shared material;
// visible visitor rigs are pooled and never switched inside the view.
const routeLife=(()=>{
  const zones=new Map(), shops=[], visitors=[], anchors=[],legacyAnchors=[],popularAnchors=new Map();
  const stats={zones:0,shopLocations:0,activeShops:0,walkers:0,portraits:0,scenic:0,stage:'',errors:0,moving:0,gesturing:0,static:0,nearRigs:0,farRigs:0};
  let started=false,mats=null,portraitBatch=null,lastAtmos='',pool=[];
  const signs=['茶 房','和菓子','京 焼','蕎 麦','珈 琲','花 屋','呉 服','京漬物','甘 味','古 書'];
  const stock=[5,6,1,2,0,4,3,7,6,3],inside=[0,0,2,1,0,2,3,2,0,3];
  const tones=[0x435d44,0x91483e,0x395b75,0x664e3e,0x7d5638,0x924d62,0x52436b,0x8c693f,0x527849,0x34556a];
  const kinds=['man-rig','woman-rig','business-rig'];
  const vdir=new T.Vector3(),vp=new T.Matrix4(),view=new T.Frustum(),personSphere=new T.Sphere(new T.Vector3(),.9);
  const lookCounts=new Map(),outfitKeys=new Set();
  const neutralTop=[0x987b69,0x59747d,0xa5a07c,0x536960,0x765c69,0xc1ad94,0x5b4c52,0x8f7765,0xb09776,0x4e6579,0x9c6260,0x788274];
  const neutralBottom=[0x394b60,0x6a6161,0x4d5944,0x5c5061,0x424d52,0x867866,0x565065,0x77716a,0x455d67,0x796b53];
  const regionProfiles={city:[8,20,7,17,14,24,26,30,22,4,21,31,29,27,28,15,11,10,12,13,16,19,3,2],hill:[15,4,21,16,11,30,29,6,27,10,31,19,22,28,1,25,12,2,13,3],river:[0,1,4,10,12,15,16,6,11,13,25,22,24,2,3,19,5,27,30,31,7,29,17,28],lookout:[4,11,13,22,28,1,27,16,21,25,30,10],r28Pottery:[15,16,6,29,21,1,11,24,3,27,10,13,28,14,17,31,2,22,4,25],r28Tea:[0,3,13,25,28,12,4,30,19,26,1,11,7,22,2,16,20,29,6,15]};
  const regionCounts=new Map();let legacyAnchorCount=0,popularSerial=0;const popularLooks=new Set();
  function outfitKey(p){return [p.kind,p.top,p.bottom,p.pattern,p.hair,p.accent,p.trim].join('/');}
  // Route variants have their own identity range; never touch the R12 Gion
  // assignment state. Each scheduled anchor keeps the same appearance even
  // when unloaded, revisited or rendered at a different camera distance.
  function appearanceFor(region,role,force){
    const k=regionCounts.get(region)||0;regionCounts.set(region,k+1);
    const roster=regionProfiles[region]||regionProfiles.city;
    const traditional=region==='r28Pottery'||region==='r28Tea';
    const baseId=force??(role==='greet'?[9,18,23][k%3]:role==='photograph'?[0,5,25][k%3]:roster[k%roster.length]);
    const base=crowdAppearanceR12.profiles[baseId],id=legacyAnchorCount,repeat=lookCounts.get(baseId)||0;lookCounts.set(baseId,repeat+1);
    const ap={...base,lookID:10000+id};
    // A palette is shared, but the combinations are non-repeating. The
    // neutral tones stay readable in shade and remain distinct from Gion.
    let n=0;do {
      const t=id+repeat*7+n*3;
      const palette=region==='r28Pottery'?[0xe4cba6,0x3d5365,0xa85042,0xa58b45,0x487a79,0x6e4938,0xd9d4c5,0x507052,0x8a596f,0xc48b4a,0x45566f,0x87959b]:region==='r28Tea'?[0xa35052,0x3b617e,0xd6b9ba,0x557650,0x8d5a84,0xbba98d,0xe2d7ba,0x685b9c,0x456c6f,0x98623f,0x526259,0xc48c73]:neutralTop;
      ap.top=traditional&&role==='greet'?[0xdaceb5,0x456668,0x756b5e][baseId%3]:palette[(baseId*5+t)%palette.length];ap.bottom=neutralBottom[(baseId*3+Math.floor(t/3)+n)%neutralBottom.length];
      ap.pattern=(base.pattern+repeat+n)%3;ap.trim=[0x8c684c,0x506879,0xa89474,0x685459,0x53695c,0x837c73,0xa26c55,0x4e5677][(id+repeat+n)%8];
      n++;if(n>70){ap.trim=(ap.trim+(id+1)*13)&0xffffff;break;}
    }while(outfitKeys.has(outfitKey(ap)));
    ap.h=base.h+(repeat%3-1)*.018;ap.w=base.w+(repeat%3-1)*.023;outfitKeys.add(outfitKey(ap));return ap;
  }
  const popularProfiles=[0,34,32,25,16,10,13,33,5,20,11,12,35,4,15,36,19,17,30,37,22,29,6,24];
  function popularAppearance(region,role,force){
    const id=popularSerial++,base=crowdAppearanceR12.profiles[force??popularProfiles[id%popularProfiles.length]],ap={...base,lookID:30000+id};
    const palette=region==='r102Mall'?[0xa96354,0x758c94,0xc2ad87,0x4e6756,0x746d96,0xa5ad9b,0x824e63,0x7a8cac]:[0x914c56,0x436e77,0xd1b56e,0x9881a1,0x8da58c,0xb88364,0x4e668c,0xc3b08f];
    // Keep real kimono tones, otherwise deterministic mixed fabrics.
    if(ap.accent!=='kimono')ap.top=palette[(id+base.id)%palette.length];
    let n=0;do{
      if(ap.accent!=='kimono')ap.bottom=neutralBottom[(id*7+n)%neutralBottom.length];
      ap.pattern=(base.pattern+Math.floor(id/8)+n)%3;ap.trim=[0x9c664e,0xd4af7f,0x697b73,0xd5c6aa,0x8c6a97,0x6b829a,0xa77470,0xb9a893][(id+n)%8];
      // Same pattern still has unique trim. Last resort finite unique tone.
      if(++n>80){ap.trim=(base.trim+id*113)&0xffffff;break;}
    }while(popularLooks.has(outfitKey(ap))||outfitKeys.has(outfitKey(ap)));
    ap.h+=((id%3)-1)*.016;ap.w+=((id%4)-1.5)*.015;popularLooks.add(outfitKey(ap));return ap;
  }
  function appendAnchor(a,region,force,site){
    a.region=region;if(site){a.r102Site=site;a.appearance=popularAppearance(region,a.role,force);a.variant=a.appearance.lookID;}
    else{a.variant=legacyAnchorCount+10000;a.appearance=appearanceFor(region,a.role,force);legacyAnchorCount++;}
    a.h=a.appearance.h;a.w=a.appearance.w;a.kind=a.appearance.kind;anchors.push(a);
    if(site){if(!popularAnchors.has(site))popularAnchors.set(site,[]);popularAnchors.get(site).push(a);stats.r102Registered={...(stats.r102Registered||{}),[site]:popularAnchors.get(site).length};}
    else legacyAnchors.push(a);
    return a;
  }
  function zone(key,x,z,label){
    if(!zones.has(key))zones.set(key,{key,x,z,label,shops:[],markers:[],built:null});
    return zones.get(key);
  }
  function xy(rec,x,z){
    return [rec.x+Math.cos(rec.ry)*x+Math.sin(rec.ry)*z,rec.z-Math.sin(rec.ry)*x+Math.cos(rec.ry)*z];
  }
  function portrait(x,y,z,heading,row,h=1.7,opts={}){
    visitors.push({x,y,z,heading,row,h});
    const isHill=opts.hill??(x<-130&&x>-912),side=isHill?(opts.side??Math.sign(-z-centerS(-x))):0;
    const dx=Math.cos(heading),dz=-Math.sin(heading),id=opts.site?30000+popularSerial:legacyAnchorCount,region=opts.region||(isHill?'hill':'city');
    return appendAnchor({x,y,z,dx:opts.dx??dx,dz:opts.dz??dz,phase:opts.phase??id*1.23,span:opts.span??(.75+(id%3)*.15),hill:isHill,side,off:opts.off??.58,patron:true,role:opts.role??['browse','photograph','meet','window','queue','shopping'][id%6],face:opts.face},region,opts.profile,opts.site);
  }
  function walker(x,y,z,dx,dz,kind,h,w,phase,span=4,hill=false,side=0,opts={}){
    return appendAnchor({x,y,z,dx,dz,phase,span,hill,side,off:opts.off??.58,role:opts.role||'pause',face:opts.face},opts.region||(hill?'hill':'city'),opts.profile,opts.site);
  }
  // Keep companions on visibly connected but separate lanes. No crossing
  // of the carriageway; the narrow hill footways never use paired lanes.
  function companion(a,b){a.partner=b;b.partner=a;}
  function registerShop(x,y,z,ry,w,id,hill=false){
    // Ignore the prototypes, streets outside the driveable route and the
    // Gion pilot. East-west westbound storefronts are part of the journey.
    if(!hill&&((Math.abs(x)<10&&z<-161&&z>-224)||x>22||z>-145||z<-322))return;
    if(!hill&&Math.abs(x)>10&&Math.abs(z+232)>12)return;
    const key=hill?'hill-'+Math.floor(-x/35):Math.abs(x)<10?'city-'+Math.floor(-z/35):'cross-'+Math.floor(-x/35);
    const zn=zone(key,x,z,hill?'东山街巷':'四条商店街');
    const rec={x,y,z,ry,w,id:((id%10)+10)%10,hill};zn.shops.push(rec);shops.push(rec);
    // Three frontage roles where the urban pavement is wide. At the hill
    // use a longitudinal sidewalk centerline (1.14m total width), not the
    // shop recess/road or the steep bank. Keep distinct stop positions.
    if(hill){
      const d=-x,side=Math.sign(-z-centerS(d));
      if(side&&d>133&&d<910){
        for(const [i,delta] of [[0,-2.25],[1,2.15]]){
          const dd=d+delta,[px,py,pz]=hillPoint(dd,side,.58);
          portrait(px,py,pz,side>0?PI:0,(id+i)%4,1.7,{hill:true,side,dx:-1,dz:-slope(dd),span:.62,role:i===1&&id%3===0?'greet':i===0?'browse':'shopping',face:side>0?0:PI});
        }
      }
    }else{
      const roles=['window','shopping','photograph','browse','queue','greet'];
      const [px,pz]=xy(rec,-w*.20,1.62);
      portrait(px,y+.165,pz,ry+PI,(id+1)%4,1.68,{role:roles[id%roles.length],span:.62,face:ry+PI});
      const [qx,qz]=xy(rec,w*.24,2.08);
      portrait(qx,y+.165,qz,ry+PI,id%4,1.68,{role:id%3===1?'greet':'shopping',span:.69,face:ry+PI});
      const [wx,wz]=xy(rec,w*.02,2.73);
      const a=walker(wx,y+.165,wz,Math.cos(ry),-Math.sin(ry),kinds[id%3],1.7,1,id+shops.length,1.7,false,0,{role:'pause',profile:id%4===0?(id%8===0?10:11):undefined});
      if(id%4===0){
        const [cx,cz]=xy(rec,w*.02+.73,2.18);
        const b=walker(cx,y+.165,cz,Math.cos(ry),-Math.sin(ry),kinds[1],1.2,1,a.phase,1.7,false,0,{role:'pause',profile:id%2===0?13:30});
        companion(a,b);
      }
    }
    stats.shopLocations=shops.length;
  }
  function hillPoint(d,side,off=.59){
    return [-d,gradeY(d)+.112,-centerS(d)-side*(roadSpan(d)+off)];
  }
  function registerSidewalk(d,sign,style){
    // A person fits on the existing 1.14m pavement, not the road or wall.
    // Every 20m on modest inclines (rather than sparse 30m islands); grove,
    // garden and wall visitation retain varying density and actions.
    if(style==='house'||(Math.round((d-5)/10)%2!==0))return;
    if(d<175||d>911||Math.abs(slope(d))>.32)return;
    const off=style==='grove'||style==='pine'?.39:.58;
    const [x,y,z]=hillPoint(d,sign,off),ry=sign>0?PI:0;
    portrait(x,y,z,ry,style==='grove'?1:style==='garden'?2:0,1.7,{hill:true,side:sign,dx:-1,dz:-slope(d),off,span:1.22,role:style==='garden'||style==='grove'?'photograph':'pause',face:sign>0?0:PI});
    if(style==='garden'||style==='grove'){
      const [qx,qy,qz]=hillPoint(d+3.1,sign,off);
      portrait(qx,qy,qz,ry,3,1.72,{hill:true,side:sign,dx:-1,dz:-slope(d+3.1),off,span:.77,role:'meet',face:sign>0?0:PI});
    }
    if(Math.round(d)%40===5){
      const [wx,wy,wz]=hillPoint(d-3.4,sign,.57);
      walker(wx,wy,wz,-1,-slope(d),kinds[Math.round(d/30)%3],1.67,1.01,d*.17,1.05,true,sign,{role:'pause'});
    }
    const zn=zone('scenic-'+Math.floor(d/40),x,z,sectionName(d));
    if(!zn.markers.length&&style!=='wall'){
      const [mx,my,mz]=hillPoint(d-3.1,sign,.93);
      zn.markers.push({x:mx,y:my,z:mz,ry,text:style==='grove'?'竹 林':style==='garden'?'庭 園':'散 策 路',style});
    }
  }
  function registerFixed(){
    // Kamo bridge: granite pavements actually extend from x +/-4.95
    // to the rail at x +/-7.65. Two separated walking/observing lanes,
    // tourists pause to see the river, occasional families travel together.
    for(const side of [-1,1]){
      for(let i=0;i<9;i++){
        const s=38+i*13.25+(side>0?1.85:0),phase=i*2.35+(side>0?1.1:0);
        const parent=walker(side*5.56,.167,-s,0,-1,kinds[0],1.7,1,phase,2.2,false,0,{region:'river',profile:[11,15,4,17,10,16,2,19,28][(i+(side>0?3:0))%9]});
        const mate=portrait(side*6.92,.167,-s-1.8,side>0?PI/2:-PI/2,i%4,1.7,{hill:false,region:'river',dx:0,dz:-1,span:.8,role:i===1||i===5?'pause':i%3===0?'photograph':'meet',face:side>0?-PI/2:PI/2,profile:i===1?12:i===5?13:undefined});
        if(i===1||i===5){
          mate.x=side*6.27;mate.z=parent.z-.16;mate.span=parent.span;mate.phase=parent.phase;mate.patron=false;mate.role='pause';
          companion(parent,mate);
        }
      }
    }
    // Both real riverbank sandy paths at y=-3.3. Existing seated groups
    // and stilt tea terraces remain untouched; walkers stay on bank paths.
    for(const z of [-36.8,-147.2])for(const side of [-1,1]){
      for(let i=0;i<5;i++)walker(side*(12+i*7.8),-3.28,z+(i%2?.58:0),side,0,kinds[i%3],1.7,1,i*2.1+(side>0?3:0)+(z<-100?5:0),1.9,false,0,{region:'river',role:i%3===1?'photograph':'pause',profile:[15,25,6,29,19][(i+(side>0?2:0))%5]});
    }
    // Bridgehead pavement and upper viewpoint perimeter, away from
    // approach lanes and parked cars.
    for(let i=0;i<5;i++)walker(5.82,.167,-5-i*5.1,0,-1,kinds[i%3],1.7,1,i*1.4,1.6,false,0,{region:'river',role:'pause'});
    const Y=gradeY(LOT)+.03;
    for(const [dx,dz,row] of [[4,-10.3,0],[6,-10.3,1],[12,-10.3,2],[15,-10.3,3],[25,-10.3,1],[27,-10.3,2]])
      portrait(-LOT-dx,Y,-LOT_S+dz,PI,row,1.66+.027*row,{hill:false,region:'lookout',role:row%2?'meet':'photograph',span:.72});
    walker(-LOT-19,Y,-LOT_S-10.1,-1,0,kinds[2],1.70,1.02,8,2.6,false,0,{region:'lookout'});
  }
  // Extra people only at named popular sights. These are distinct
  // local paths, never a reduction or transfer from the old route roster.
  // Fixed street paths use actual authored footway dimensions; all samples
  // must remain clear of carriageway/parking access and physical fixtures.
  const hotRoles=['photograph','shopping','pause','browse','meet','photograph','shopping','pause','window','pause','meet','photograph'];
  function hotPath(site,x,y,z,dx,dz,span,serial,hill=false,side=0,off=.58,profile){
    const length=Math.hypot(dx,dz)||1;dx/=length;dz/=length;
    const pts=[-1,-.5,0,.5,1].map(t=>{
      if(hill&&side)return hillPoint(-(x+dx*span*t),side,off);
      const xx=x+dx*span*t,zz=z+dz*span*t;return [xx,hill?gradeY(-xx)+.11:y,zz];
    });
    if(pts.some(([xx,yy,zz])=>roadPointClear(xx,-zz)||!r45Solid.walkerClear(xx,yy,zz,.34)))return null;
    if(anchors.some(a=>Math.abs(a.y-y)<.85&&Math.hypot(a.x-x,a.z-z)<(hill&&side?1.55:.84)))return null;
    const role=hotRoles[serial%hotRoles.length],region=site==='ninen'?'r28Pottery':site==='sannen'?'r28Tea':site==='mall'?'r102Mall':'r102Attraction';
    const heading=Math.atan2(-dx,-dz)+(serial%2?PI:0);
    const rec=walker(x,y,z,dx,dz,kinds[0],1.7,1,serial*.977+site.length,span,hill,side,{region,role,off,face:['pause','shopping','photograph','meet'].includes(role)?heading+(serial%2?1:-1)*.45:heading,profile,site});
    rec.patron=role!=='pause';return rec;
  }
  function registerPopular(){
    let i=0;
    // 四条: north pavement is continuous, the south mall garage mouth is
    // excluded. Existing storefront walkers retain their paths.
    for(let x=-39;x>=-94;x-=3.55){
      const s=238.87+(i%2)*.23;hotPath('mall',x,.164,-s,1,0,.78,i++,false,0,.58);
    }
    // 八坂 / 花見: only actual 1.14m sidewalks, no extra pedestrians on
    // the bends, carriageway, parking apron or omitted open-hill terrain.
    for(const [site,lo,hi] of [['gion',136.8,184.2],['coin',229.0,267.5],['peak',878.5,914.2]]){
      for(const side of [-1,1])for(let d=lo+(side>0?1.3:0);d<hi;d+=2.72){
        if(side<0&&lineLots.some(b=>Math.abs(d-b.d)<20.6))continue;
        if(Math.abs(slope(d))>.31||r28OpenHill(d))continue;
        if(side>0&&loopR26.nearby(-d,centerS(d)+8,10))continue;
        const off=site==='peak'?.43:.59,[x,y,z]=hillPoint(d,side,off);
        hotPath(site,x,y,z,-1,-slope(d),.55,i++,true,side,off);
      }
    }
    // Platform has an existing protected overlook pocket around the
    // bench, not a route lane. Keep every extra person inside that pocket.
    for(const [i0,u,v] of [[0,5.9,9.0],[1,7.5,9.15],[2,9.2,9.0],[3,10.9,9.2],[4,10.9,6.9],[5,5.9,6.85]])
      hotPath('peak',-LOT-u,gradeY(LOT)+.032,-LOT_S-v,-1,0,.32,i+i0,false,0,.58,[25,32,4,10,13,15][i0]);
  }
  const hotSitesNear=(p)=>{
    if(!p||p.x>-27)return null;
    const q=loopR26.project(p.x,p.s,true),district=q&&loopR26.commerceAt(q.m);
    if(district&&Math.abs(p.s-q.s)<18&&p.s>centerS(-p.x)+8)return district.id;
    if(p.x>-104&&p.x<-28&&Math.abs(p.s-232)<21)return 'mall';
    if(p.x<-880&&Math.abs(p.s-centerS(-p.x))<25)return 'peak';
    if(Math.abs(p.s-centerS(-p.x))>19)return null;
    if(p.x<=-129&&p.x>-194)return 'gion';
    if(p.x<=-218&&p.x>-279)return 'coin';
    return null;
  };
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
    const a=gionShopLife.sharedStockMaterial?.(),b=gionShopLife.sharedInteriorMaterial?.();
    if(mats){for(const [dst,src] of [[mats.stock,a],[mats.interior,b]])if(src?.map&&dst.map!==src.map){dst.map=src.map;dst.emissiveMap=src.emissiveMap;dst.needsUpdate=true;}return;}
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
      if(typeof routeShopR13!=='undefined'&&routeShopR13.decorate(b,rec))continue;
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
  function relevance(x,z,cam){
    const dx=x-cam.position.x,dz=z-cam.position.z;
    return Math.hypot(dx,dz)+(dx*vdir.x+dz*vdir.z<-1?45:0);
  }
  function avoid(x,z){return typeof state!=='undefined'&&typeof pushOutOfCar==='function'&&pushOutOfCar(x,-z,state,1.42,2.9).pushed;}
  function sample(a,t){
    const age=a.appearance.age;
    const nominal=(a.patron?.86:1.16)*(a.appearance.accent==='kimono'?.64:1),pace=nominal*(age==='elder'?.74:age==='child'?1.04:age==='youth'?1.08:1);
    // Paired adults/children keep exactly identical walk-cycle timing.
    const travel=2*a.span/(a.partner?nominal:pace),stop=a.patron?1.7+a.variant%4*.32:1.0;
    const cycle=2*(travel+stop),clock=((t+a.phase)%cycle+cycle)%cycle,repeat=Math.floor((t+a.phase)/cycle);
    const backwards=clock>travel+stop,u=backwards?clock-travel-stop:clock,f=Math.min(1,u/travel),smooth=f*f*(3-2*f),m=u<travel;
    const s=m?(backwards?1-2*smooth:2*smooth-1):(backwards?-1:1),motion=m&&f>.015&&f<.985;
    const dist=repeat*4*a.span+(backwards?2*a.span:0)+(m?2*a.span*smooth:2*a.span);
    let x=a.x+a.dx*a.span*s,z=a.z+a.dz*a.span*s,y=a.y;
    if(a.hill&&a.side&&Math.abs(a.dx)>.6){const pt=hillPoint(-x,a.side,a.off);y=pt[1];z=pt[2];}
    else if(a.hill)y=gradeY(-x)+.112;
    let heading=Math.atan2(-a.dx,-a.dz)+(backwards?PI:0);
    if(!motion&&Number.isFinite(a.face))heading=a.face;
    return {x,y,z,motion,speed:m?2*a.span/travel*6*f*(1-f):0,travel:dist,action:motion?'stroll':a.role||'pause',heading};
  }
  // Dispose only per-instance resources. Shared GLB geometry, age shape
  // cache, source textures and materials remain valid for Gion/other rigs.
  function release(n){
    const rig=n.rig;crowdMotionR10.hide(rig);scene.remove(rig.g);if(rig.starter){gionCrowd.disposeStarter?.(rig);return;}
    rig.mixer?.stopAllAction();if(rig.mixer)rig.mixer.uncacheRoot(rig.model);
    rig.g.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose?.();if(o.isMesh&&o.name?.startsWith('R12 '))o.geometry.dispose();});
    for(const prop of Object.values(rig.props||{})){scene.remove(prop);prop.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
    crowdAppearanceR12.releaseRouteLook?.(n.a.appearance.lookID);
  }
  let lastT=null,frame=0;
  function visibleAt(p,h){personSphere.center.set(p.x,p.y+h*.56,p.z);return view.intersectsSphere(personSphere);}
  function updateWalkers(active,cam,t,mode){
    frame++;const dt=lastT===null||t<lastT||t-lastT>.6?.18:Math.max(0,t-lastT);lastT=t;
    const weak=typeof shadowRes==='number'&&shadowRes<=512;
    const seam=(gionCrowd.stats.total||0)>25,mainLimit=touchDevice?(weak?26:mode==='high'?38:32):44;
    const visualBudget=typeof r97SceneBudget==='function'?r97SceneBudget():0;
    const limit=seam?Math.min(mainLimit,24):mainLimit,nearLimit=touchDevice?(visualBudget>=1?4:weak?4:mode==='high'?8:6):10;
    let poolLimit=limit+10;cam.updateMatrixWorld(true);view.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const onR28Loop=typeof state!=='undefined'&&loopR26.branch(state)&&state.x<-47&&state.s>centerS(-state.x)+8;
    const visibleRegion=a=>{const newStreet=a.region==='r28Pottery'||a.region==='r28Tea';return onR28Loop?newStreet:!newStreet;};
    const site=active?hotSitesNear(state):null,extraCap=site?(touchDevice?8:10):0;
    // Allocate the established R101 roster exactly as before. A separate
    // local quota adds only named-site visitors; ordinary road and A keep
    // the same population/near-mesh budgets, not a diluted global cap.
    const roster=site&&popularAnchors.has(site)?legacyAnchors.concat(popularAnchors.get(site)):legacyAnchors;
    let selection=active?roster.filter(a=>visibleRegion(a)&&Math.hypot(a.x-cam.position.x,a.z-cam.position.z)<63).map(a=>({a,p:sample(a,t)})).filter(({p,a})=>Math.hypot(p.x-cam.position.x,p.z-cam.position.z)<56&&(!avoid(p.x,p.z)||pool.some(n=>n.a===a&&n.rig.g.visible))):[];
    selection.forEach(q=>{q.dist=Math.hypot(q.p.x-cam.position.x,q.p.z-cam.position.z);q.inView=visibleAt(q.p,q.a.h);q.score=relevance(q.p.x,q.p.z,cam)+(q.inView?0:9);});
    selection.sort((a,b)=>a.score-b.score);
    const original=selection.filter(q=>!q.a.r102Site).slice(0,limit);
    const extra=selection.filter(q=>q.a.r102Site&&q.dist<45).sort((a,b)=>(a.inView===b.inView?0:a.inView?-1:1)||a.score-b.score).slice(0,extraCap);
    const chosen=new Map(original.map((q,i)=>[q.a,{...q,lite:i>=nearLimit||q.dist>22}]));
    // At most two additional near rigs only for genuinely close visitors;
    // all extras use the same textured-face, true-bone compact source
    // already used in R101; no new distant silhouette or texture downgrade.
    let extraNear=0;for(const q of extra){const lite=q.dist>12||extraNear>=2;if(!lite)extraNear++;chosen.set(q.a,{...q,lite});}
    stats.r102Site=site;stats.r102ExtraBudget=extraCap;poolLimit+=extraCap;

    let budget=4,nearActive=0;const nearCeiling=nearLimit+extraNear;for(const n of pool){n.current=null;if(active&&chosen.has(n.a)){n.current=chosen.get(n.a).p;n.q=chosen.get(n.a);n.used=frame;if(!n.lite)nearActive++;}}
    for(const [a,q] of chosen){
      const existing=pool.find(n=>n.a===a&&n.current);
      // Preserve same exact identity on camera, not a recycled model.
      // Only change detail tier while offscreen and with available budget.
      if(existing){
        if(existing.lite===q.lite||q.inView||budget<=0||r62Incident.activeSource(existing.rig.g)||(!q.lite&&nearActive>=nearCeiling))continue;
        if(existing.rig.starter||!(q.lite?gionCrowd.sharedLite?.(a.kind):gionCrowd.sharedRig?.(a.kind)))continue;
        release(existing);pool.splice(pool.indexOf(existing),1);if(!existing.lite)nearActive--;
      }
      if(budget<=0)continue;
      let lite=q.lite||nearActive>=nearCeiling;const avail=lite?gionCrowd.sharedLite?.(a.kind):gionCrowd.sharedRig?.(a.kind);
      let starter=false;
      if(!avail){
        if(!lite&&gionCrowd.sharedLite?.(a.kind))lite=true;
        else if(lite&&gionCrowd.sharedRig?.(a.kind)&&nearActive<nearCeiling)lite=false;
        else if(q.inView||q.dist<14)starter=true;
        else continue;
      }
      if(pool.length>=poolLimit){const stale=pool.filter(n=>!n.current&&!r62Incident.activeSource(n.rig.g)).sort((a,b)=>a.used-b.used)[0];if(!stale)continue;release(stale);pool.splice(pool.indexOf(stale),1);}
      const rec={kind:a.kind,h:a.h,w:a.w,variant:a.variant,offset:a.phase,appearance:a.appearance};
      const rig=starter?gionCrowd.makeStarter?.(rec,lite):gionCrowd.cloneWalker?.(rec,lite);
      if(!rig)continue;pool.push({rig,kind:a.kind,lite,a,current:q.p,q,last:null,heading:q.p.heading,phase:a.phase,used:frame});if(!lite)nearActive++;budget--;
    }
    // Budget can shrink when quality changes. Evict oldest hidden nodes.
    while(pool.length>poolLimit){const stale=pool.filter(n=>!n.current&&!r62Incident.activeSource(n.rig.g)).sort((a,b)=>a.used-b.used)[0];if(!stale)break;release(stale);pool.splice(pool.indexOf(stale),1);}
    Object.assign(stats,{walkers:0,portraits:0,moving:0,gesturing:0,static:0,nearRigs:0,farRigs:0,visible:0,visibleIndividualLooks:0,visibleWardrobeCombos:0,visibleAgeCounts:{},behaviors:{},headSamples:0,maxHeadJoint:0,headOver45:0,maxHeadOffset:0,poolSize:pool.length,anchorCount:anchors.length});
    if(site)pool.sort((a,b)=>Number(!!a.a.r102Site)-Number(!!b.a.r102Site));
    const activeLooks=[],visibleLooks=[];let added=0,addedVisible=0;
    const placed=pool.filter(n=>n.current&&n.last&&n.rig.g.visible).map(n=>({id:n.a.variant,x:n.last.x,y:n.rig.g.position.y,z:n.last.z,hot:!!n.a.r102Site}));
    if(site){
      const old=[];
      for(const w of lotWalkers||[])old.push(w.root);
      for(const w of idlePeople||[])old.push(w.m.root);
      for(const w of beatOfficers||[])old.push(w.m.root);
      for(const w of walkers||[])old.push(w.person.root);
      old.push(...(r31Stops.activePeople?.()||[]),...(trafficR14.activePeople?.()||[]));
      for(const r of old)if(r?.visible&&Math.hypot(r.position.x-cam.position.x,r.position.z-cam.position.z)<60)placed.push({id:'legacy-'+r.id,x:r.position.x,y:r.position.y,z:r.position.z,legacy:true});
    }
    for(const n of pool){
      const rig=n.rig,p=n.current,wasVisible=rig.g.visible,nearCar=p&&avoid(p.x,p.z);if(p&&rig.starter){gionCrowd.promoteStarter?.(rig);n.lite=rig.lite;}if(p&&rig.awaitAtlas)gionCrowd.promoteAtlas?.(rig);rig.g.visible=!!(active&&p&&(!nearCar||wasVisible&&n.last));if(!rig.g.visible||r62Incident.activeSource(rig.g)){rig.g.visible=false;n.last=null;rig.animTime=null;crowdMotionR10.hide(rig);continue;}
      let x=p.x,z=p.z,y=p.y;if(nearCar&&n.last){x=n.last.x;z=n.last.z;p.speed=0;p.action='pause';}
      // Gentle longitudinal clearance; never push sideways off a narrow
      // footway. Preserve the connected parent/child route.
      for(const o of pool){if(o===n||o.a===n.a.partner||!o.current||(!n.a.r102Site&&o.a.r102Site))continue;const dx=x-o.current.x,dz=z-o.current.z,d=Math.hypot(dx,dz);if(d<.48&&d>.01){const shift=.07*(.48-d)/.48;x+=n.a.dx*shift*Math.sign(dx*n.a.dx+dz*n.a.dz);z+=n.a.dz*shift*Math.sign(dx*n.a.dx+dz*n.a.dz);}}
      if(n.a.region==='river'&&n.a.y>0&&typeof bridgeStrollers!=='undefined')for(const old of bridgeStrollers){
        if(!old.m.root.visible)continue;const o=old.m.root.position,dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);
        if(d<.65&&d>.001){z+=Math.sign(dz||1)*Math.min(.18,.65-d);}
      }
      if(n.a.hill&&n.a.side){const pt=hillPoint(-x,n.a.side,n.a.off);y=pt[1];z=pt[2];}
      const clear=r45Solid.safeWalker(x,y,z,n.a.x,n.a.z,.38,n.last);
      if(n.a.r102Site&&clear&&roadPointClear(clear.x,-clear.z)){
        // Reject a sideways fixture correction into the road, even when
        // the original requested pedestrian target was outside it.
        if(n.last&&!roadPointClear(n.last.x,-n.last.z)){clear.x=n.last.x;clear.z=n.last.z;}
        else{rig.g.visible=false;crowdMotionR10.hide(rig);n.last=null;continue;}
      }
      if(!clear){rig.g.visible=false;crowdMotionR10.hide(rig);n.last=null;continue;}
      x=clear.x;z=clear.z;if(n.a.hill)y=gradeY(-x)+.112;
      const prior=n.last;
      const motion=crowdMotionR10.sidewalkTarget(rig,x,y,z,prior,n.a.dx,n.a.dz,dt);
      x=motion.x;z=motion.z;if(n.a.hill)y=gradeY(-x)+.112;
      if(n.a.r102Site&&roadPointClear(x,-z)){if(prior&&!roadPointClear(prior.x,-prior.z)){x=prior.x;z=prior.z;}else{rig.g.visible=false;crowdMotionR10.hide(rig);n.last=null;continue;}}
      if(!prior&&!crowdMotionR10.carClear(x,y,z)){rig.g.visible=false;crowdMotionR10.hide(rig);continue;}
      // Nearest first: do not assign the same body space to two walkers.
      // Freeze a would-be overlapping step, not the player's input.
      const occupied=(xx,zz)=>placed.some(o=>o.id!==n.a.variant&&(n.a.r102Site||(!o.hot&&!o.legacy))&&Math.abs(o.y-y)<.9&&Math.hypot(o.x-xx,o.z-zz)<.43);
      if(occupied(x,z)){
        if(prior&&!occupied(prior.x,prior.z)){x=prior.x;z=prior.z;}
        else{rig.g.visible=false;crowdMotionR10.hide(rig);n.last=null;continue;}
      }
      const occupiedRow=placed.find(o=>o.id===n.a.variant);if(occupiedRow)Object.assign(occupiedRow,{x,y,z});else placed.push({id:n.a.variant,x,y,z,hot:!!n.a.r102Site});
      let speed=p.speed;if(n.last&&dt>.0001&&dt<.5){const ds=Math.hypot(n.last.x-x,n.last.z-z);if(ds<2){n.phase+=ds/rig.stride;speed=ds/dt;if(ds>.003)p.heading=Math.atan2(-(x-n.last.x),-(z-n.last.z));}}else n.phase=p.travel/rig.stride+n.a.phase*.17;
      if(!n.last){n.heading=p.heading;rig.lastPoseTime=null;}
      const da=Math.atan2(Math.sin(p.heading-n.heading),Math.cos(p.heading-n.heading));n.heading+=sat(da,-Math.max(.02,dt*2.6),Math.max(.02,dt*2.6));rig.g.rotation.y=n.heading;rig.g.position.set(x,y,z);
      let act=(isRainR21()&&n.a.variant%9===0&&n.a.appearance.age!=='child')?'umbrella':p.action,partner=null;
      const mate=n.a.partner&&chosen.get(n.a.partner)?.p;
      if(!motion.alarm&&mate&&Math.hypot(x-mate.x,z-mate.z)<1.05){partner=new T.Vector3((x+mate.x)*.5,y+Math.min(n.a.h,n.a.partner.h)*.56,(z+mate.z)*.5);act=speed>.12?'pair':'meet';}
      if(motion.alarm)act='alarm';
      const interval=crowdMotionR10.interval(rig,Math.hypot(x-cam.position.x,z-cam.position.z),act);
      if(rig.animTime===null||rig.animTime===undefined||t<rig.animTime||t-rig.animTime>=interval-.00001){rig.animated=crowdMotionR10.pose(rig,t,speed,act,n.phase,y,partner);rig.animTime=t;}else rig.g.position.y=y+rig.ground;
      n.last={x,z};stats.walkers++;if(n.lite)stats.farRigs++;else stats.nearRigs++;
      if(speed>.10)stats.moving++;else if(rig.animated)stats.gesturing++;else stats.static++;
      stats.behaviors[act]=(stats.behaviors[act]||0)+1;
      const look={appearance:n.a.appearance,node:rig};activeLooks.push(look);
      if(n.a.r102Site)added++;if(visibleAt({x,y,z},n.a.h)){visibleLooks.push(look);if(n.a.r102Site)addedVisible++;}
      if(rig.head&&rig.rest?.Head){const a=rig.head.quaternion.angleTo(rig.rest.Head.q)*180/Math.PI;stats.headSamples++;stats.maxHeadJoint=Math.max(stats.maxHeadJoint,a);if(a>45)stats.headOver45++;stats.maxHeadOffset=Math.max(stats.maxHeadOffset,rig.head.position.distanceTo(rig.rest.Head.p));}
    }
    Object.assign(stats,crowdAppearanceR12.stats(activeLooks));const v=crowdAppearanceR12.stats(visibleLooks);
    stats.r102Added=added;stats.r102AddedVisible=addedVisible;
    stats.r101Fallback=pool.filter(n=>n.rig.g.visible&&n.rig.awaitAtlas).length;stats.r102Starter=pool.filter(n=>n.rig.g.visible&&n.rig.starter).length;stats.visible=visibleLooks.length;stats.visibleIndividualLooks=v.individualLooks;stats.visibleWardrobeCombos=v.wardrobeCombos;stats.visibleAgeCounts=v.ageCounts;stats.visibleAppearances=v.appearances;
    // The two legacy kimono strollers preserve local flavor; the four
    // generic bank walkers are replaced only once new bank rigs are live.
    // In Eco or before the optional assets are ready they remain intact.
    if(active&&typeof riverBankStrollers!=='undefined'&&pool.some(n=>n.rig.g.visible&&n.a.region==='river'&&n.a.y<-2))
      for(const old of riverBankStrollers)old.m.root.visible=false;
  }
  function ensureFixed(){if(!started){started=true;registerFixed();registerPopular();}}
  function update(mode,cam,p){
    if(!context||!p)return;
    ensureFixed();
    cam.getWorldDirection(vdir);
    // Do not compete for the accepted pilot street's budget. Other sections
    // use capped separate geometry; eco and CPU preserve original visuals.
    const pilot=p.s>148&&p.s<224&&Math.abs(p.x)<14, active=mode!=='eco';
    if(active){gionCrowd.preloadShared?.();gionShopLife.preloadShared?.();if(typeof routeShopR13!=='undefined')routeShopR13.start(shops);}
    if(typeof routeShopR13!=='undefined')routeShopR13.update(currentAtmos,cam,mode);
    materialize();
    if(mats){lastAtmos=currentAtmos;
      const dusk=lastAtmos==='dusk',sunset=lastAtmos==='sunset';
      const level=streetAtmosR15.brightness();
      mats.stock.emissiveIntensity=mats.interior.emissiveIntensity=.28+level*1.05;
      mats.sign.emissiveIntensity=.07+level*.70;
      mats.light.emissiveIntensity=.13+level*1.85;mats.red.emissiveIntensity=.08+level*.95;
    }
    // Zone-level lazy build (max 1 new zone per frame). Hide before entering
    // distant sections; no added all-map scene geometry or full-map NPCs.
    const nearby=[...zones.values()].filter(z=>active&&Math.hypot(z.x-cam.position.x,z.z-cam.position.z)<71)
      .sort((a,b)=>relevance(a.x,a.z,cam)-relevance(b.x,b.z,cam)).slice(0,pilot?2:3);
    let made=false;stats.activeShops=stats.scenic=stats.zones=0;
    for(const z of nearby)if(mats&&(typeof routeShopR13==='undefined'||routeShopR13.state.settled)&&!z.built&&!z.failed&&!made&&r43Budget.claim('route facade')){made=true;try{buildZone(z);}catch(e){z.failed=true;stats.errors++;console.warn('route art optional',e);}}
    for(const z of zones.values())if(z.built){z.built.visible=nearby.includes(z);if(z.built.visible){stats.zones++;stats.activeShops+=z.shops.length;stats.scenic+=z.markers.length;}}
    if(typeof routeShopR13!=='undefined'){const sum=routeShopR13.summarize(nearby.filter(z=>z.built?.visible).flatMap(z=>z.shops));if(sum&&typeof sum==='object')Object.assign(stats,sum);}
    stats.stage=p.x>-15?(p.s<153?'鸭川桥':'祇园周边'):sectionName(-p.x);
    updateWalkers(active&&!pilot,cam,p.time,mode);
  }
  function registerLoopVisitor(x,y,z,dx,dz,region,section,id,options={}){
    ensureFixed();
    const roles=region==='r28Pottery'?['browse','shopping','greet','meet','window','pause','photograph','shopping']:region==='r28Tea'?['photograph','queue','meet','shopping','pause','window','greet','browse']:null;
    // More credible distinct behavior without adding a single rig: shopkeepers
    // have apron profiles; browse/queue staff turn toward the real facade at
    // pauses, while ordinary tourists continue walking on the existing lane.
    const i=Math.abs(id*7+Math.floor(id/6)*3+section)%8,role=roles?roles[i]:section===1?'browse':section===2?'photograph':section===3?'meet':id%2?'pause':'shopping';
    const patron=options.site?role!=='pause':['browse','queue','window','greet'].includes(role),span=options.site?.68:role==='greet'?.40:patron?.85:1.45;
    const a=walker(x,y,z,dx,dz,kinds[id%3],1.7,1,id*.87,span,true,0,{region,role,face:patron?options.face:undefined,site:options.site,profile:options.profile});
    a.patron=patron;if(options.identityKey)a.r101VisitorKey=options.identityKey;
    return a;
  }
  return {registerShop,registerSidewalk,registerLoopVisitor,update,stats,shops,visitors,anchors,zones,activeRigs:()=>pool.filter(n=>n.rig.g.visible).map(n=>({rig:n.rig,a:n.a,p:n.current,lite:n.lite}))};
})();

// R101 opt-in QA: read already-maintained counters, never traverse or update
// the world in normal rendering. Distinguish logical anchors, active and
// frustum-visible actors, texture readiness and detailed/proxy storefronts.
function r101StreetLifeEvidence(){
  const c=gionCrowd.stats,r=routeLife.stats,b=gionShopLife.state,m=r28Commerce.stats,stream=loopR26.streamSnapshot(state);
  const pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]??null]));
  return {gion:{...pick(c,['walkers','visible','moving','gesturing','nearRigs','farRigs','rigMissing','ready','errors','r101NearReady','r101LiteReady','r101AtlasReady','r101Fallback','r101Promoted','r102Starter','r102Promoted']),roster:gionCrowd.people.length,integratedFaces:gionCrowd.people.filter(v=>v.node?.g.visible&&v.node.integratedFace).length},
    route:{...pick(r,['walkers','visible','moving','gesturing','nearRigs','farRigs','anchorCount','r101Fallback','activeShops','zones','errors','r102Site','r102Added','r102AddedVisible','r102Registered','r102Starter']),roster:routeLife.anchors.length,integratedFaces:routeLife.activeRigs().filter(v=>v.rig.integratedFace).length},
    shops:{...pick(b,['activeShops','litShops','displayCases','interiorWindows','solidDisplays','r12AtlasReady','stockReady','interiorReady','ready','errors','r101OpenSigns']),
      routeActive:r.activeShops||0,routeAtlasReady:routeShopR13.state.ready,routeAtlasSettled:routeShopR13.state.settled},
    commercial:{...pick(m,['ninen','sannen','ninenVisitors','sannenVisitors','r32ActiveShops','r36WindowInteriors','r36DoorInteriors','r101ProxyShops','r101ProxyOpenings','r101OpenSigns']),registeredVisitors:r28Commerce.registeredVisitors,registeredUnique:new Set(routeLife.anchors.filter(a=>!a.r102Site).map(a=>a.r101VisitorKey).filter(Boolean)).size,registeredHotVisitors:r28Commerce.registeredHotVisitors,registeredHotUnique:new Set(routeLife.anchors.filter(a=>a.r102Site).map(a=>a.r101VisitorKey).filter(Boolean)).size,
      activeProxyShops:stream.patches.filter(z=>z.shellVisible).reduce((n,z)=>n+z.count,0),activeFullShops:stream.patches.filter(z=>z.fullVisible).reduce((n,z)=>n+z.count,0)},
    queue:{...startupR20.stats}};
}
