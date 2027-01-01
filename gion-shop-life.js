'use strict';
// High-only Gion commercial street fixtures. Each of the eight retail
// categories uses its own stock and shop display. Original near GLB and
// photographic facade remain underneath as a fail-open fallback.
const gionShopLife=(()=>{
  const entries=new Map();
  const state={activeShops:0,litShops:0,displayCases:0,interiorWindows:0,ready:false,errors:0,solidDisplays:0,windowCustomers:0,lightPools:0,stockReady:false,interiorReady:false,r101OpenSigns:0};
  const types=[
    {name:'祇園茶寮',noren:'茶 寮',menu:'抹茶\n煎茶\n和菓子',goods:'tea',cloth:0x4c5140,interior:0},
    {name:'清水陶器',noren:'京 焼',menu:'清水焼\n茶碗\n小皿',goods:'pottery',cloth:0x38506a,interior:2},
    {name:'祇園麺処',noren:'麺 処',menu:'醤油らーめん\n塩らーめん\n本日営業中',goods:'ramen',cloth:0x5a4036,interior:1},
    {name:'藍染織物',noren:'藍 染',menu:'手ぬぐい\n藍染\n小物',goods:'textile',cloth:0x223b55,interior:3},
    {name:'京焼清水窯',noren:'京 焼',menu:'京焼\n花器\n茶器',goods:'pottery',cloth:0x253b55,interior:2},
    {name:'宇治茶舗',noren:'宇 治 茶',menu:'玉露\n抹茶\nほうじ茶',goods:'tea',cloth:0x42583e,interior:0},
    {name:'京和菓子',noren:'和 菓 子',menu:'季節の生菓子\n抹茶大福\n最中',goods:'sweets',cloth:0x733b43,interior:0},
    {name:'伏見地酒',noren:'地 酒',menu:'純米酒\n吟醸酒\n京の地酒',goods:'sake',cloth:0x764833,interior:2}
  ];
  let mats=null,started=false,success=0,weather='';
  const lanternMats=[],clothMats=new Map(),menuMats=new Map(),tinLabelMats=new Map(),geo={};
  function materialStd(color,roughness=.84,extra={}){
    return new T.MeshStandardMaterial({color,roughness,metalness:0,envMapIntensity:.12,side:T.DoubleSide,...extra});
  }
  function artLoad(){
    if(started)return;started=true;
    const backing=materialStd(0x473221,.85),interior=materialStd(0x30251e,.82);
    mats={
      wood:materialStd(0x39291f,.87),lightWood:materialStd(0x77533b,.80),dark:materialStd(0x241c18,.91),
      iron:materialStd(0x57504a,.56,{metalness:.34,envMapIntensity:.22}),
      cream:materialStd(0xe5d9be,.53),blueCeramic:materialStd(0x385b75,.42),
      ochreCeramic:materialStd(0xa46639,.54),greenTin:materialStd(0x446147,.57,{metalness:.12}),
      yellowTin:materialStd(0xc1a56e,.62),brownBottle:materialStd(0x513926,.26,{metalness:.10,envMapIntensity:.50}),
      greenBottle:materialStd(0x2c4635,.28,{metalness:.10,envMapIntensity:.50}),
      pastry:materialStd(0xd6b778,.82),pinkPastry:materialStd(0xd89e9e,.85),whitePastry:materialStd(0xe7dcc5,.89),
      navyCloth:materialStd(0x263d59,.95),creamCloth:materialStd(0xc6bb9c,.95),rustCloth:materialStd(0x845047,.95),
      stem:materialStd(0x4c4431,.95),leaf:materialStd(0x416345,.91),leaf2:materialStd(0x6c8950,.84),
      flower:materialStd(0xd3a877,.83),pinkFlower:materialStd(0xc87879,.87),soil:materialStd(0x42342b,.99),
      glass:new T.MeshPhysicalMaterial({color:0xc7d8d5,transparent:true,opacity:.10,metalness:.15,roughness:.14,
        envMapIntensity:.9,depthWrite:false,side:T.DoubleSide}),
      backing,interior,
      warmBar:new T.MeshStandardMaterial({color:0xe8c495,roughness:.41,emissive:0xffb962,emissiveIntensity:.2}),
    };
    // Local photographic-like R36 art covers the actual interior openings
    // while the optional shared photographs wait in the serial mobile queue.
    // Never present brown/black placeholder stock as a closed shop.
    if(typeof r28Commerce!=='undefined')for(const [mat,map] of [[backing,r28Commerce.sharedStockFallback()],[interior,r28Commerce.sharedInteriorFallback()]]){mat.map=mat.emissiveMap=map;mat.color.set(0xffffff);mat.emissive.set(0xffdfb8);mat.emissiveIntensity=.25;mat.needsUpdate=true;}
    const glowMap=texture(canvas(128,128,(a,w,h)=>{
      const g=a.createRadialGradient(w*.5,h*.5,1,w*.5,h*.5,w*.49);
      g.addColorStop(0,'rgba(255,166,73,0.95)');g.addColorStop(.33,'rgba(255,156,60,0.53)');g.addColorStop(.70,'rgba(255,139,46,0.13)');g.addColorStop(1,'rgba(255,139,46,0)');
      a.fillStyle=g;a.fillRect(0,0,w,h);
    }));
    mats.lightSpill=new T.MeshBasicMaterial({map:glowMap,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,
      blending:T.AdditiveBlending,toneMapped:false});
    function load(name,mat){
      new T.TextureLoader().loadAsync('./assets/gion/'+name+'?v=4').then(t=>{
        t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
        mat.map=t;mat.color.setHex(0xffffff);mat.emissiveMap=t;mat.emissive.setHex(0xffffff);
        mat.emissiveIntensity=.08;mat.needsUpdate=true;++success;
        if(mat===backing)state.stockReady=true;else if(mat===interior)state.interiorReady=true;
        state.ready=success===2;weather='';renderer.shadowMap.needsUpdate=true;
      }).catch(e=>{state.errors++;console.warn('Gion display art fallback',name,e);});
    }
    load('merchant-display.webp',backing);
    load('shop-interior-life.webp',interior);
    startVaried();
  }
  // Per-cell UVs are baked into dedicated geometries; never mutate the
  // shared plane geometry used by road markings or the rest of the game.
  function atlasPlane(g,mat,x,y,z,w,h,id,cols,rows){
    const geom=new T.PlaneGeometry(1,1);
    const uv=geom.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,((id%cols)+.008+.984*uv.getX(i))/cols,
      ((rows-1-Math.floor(id/cols))+.008+.984*uv.getY(i))/rows);
    uv.needsUpdate=true;
    let m=mesh(g,geom,mat,x,y,z);m.scale.set(w,h,1);m.receiveShadow=true;return m;
  }
  function lathe(key,profile){
    return geo[key]??=(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),12));
  }
  function jar(g,mat,x,y,z,s=1){
    const m=mesh(g,lathe('jar',[[0,0],[.085,0],[.108,.052],[.102,.135],[.078,.181],[.046,.192],[.046,.225],[.062,.227],[.06,.245],[0,.245]]),mat,x,y,z);
    m.scale.setScalar(s);return m;
  }
  function bowl(g,mat,x,y,z,s=1){
    const m=mesh(g,lathe('bowl',[[0,0],[.054,0],[.086,.025],[.115,.072],[.122,.10],[.115,.106],[.089,.06],[.043,.016],[0,.014]]),mat,x,y,z);
    m.scale.setScalar(s);return m;
  }
  function bottle(g,mat,x,y,z,s=1){
    const m=mesh(g,lathe('sake',[[0,0],[.042,0],[.054,.018],[.054,.178],[.039,.205],[.025,.227],[.022,.31],[.028,.314],[.028,.33],[0,.33]]),mat,x,y,z);
    m.scale.setScalar(s);
    const labelMat=tinLabel('京の地酒',0xe6d9bb,0x3f3025);
    rod(g,labelMat,[x,y+.065*s,z],[x,y+.155*s,z],.055*s,.055*s,12);
    rod(g,mats.iron,[x,y+.319*s,z],[x,y+.334*s,z],.029*s,.029*s,12);
  }
  function tinLabel(text,base,ink){
    const key=text+'-'+base;
    if(!tinLabelMats.has(key)){
      const t=texture(canvas(192,128,(a,w,h)=>{
        a.fillStyle='#'+base.toString(16).padStart(6,'0');a.fillRect(0,0,w,h);
        a.fillStyle='rgba(255,255,255,.19)';a.fillRect(5,4,w-10,3);a.fillRect(5,h-8,w-10,3);
        a.fillStyle='#'+ink.toString(16).padStart(6,'0');a.font='bold 30px serif';a.textAlign='center';a.fillText(text,w/2,h*.55);
        a.font='12px serif';a.fillText('京 都',w/2,h*.76);
      }));
      tinLabelMats.set(key,materialStd(0xffffff,.69,{map:t}));
    }
    return tinLabelMats.get(key);
  }
  function teaTin(g,x,y,z,i,s=1){
    const mat=tinLabel(i%2?'宇治茶':'抹 茶',i%2?0xd6c08b:0x667a54,i%2?0x325039:0xffffff);
    rod(g,mat,[x,y,z],[x,y+.205*s,z],.073*s,.073*s,12);
    rod(g,mats.yellowTin,[x,y+.201*s,z],[x,y+.218*s,z],.077*s,.077*s,12);
  }
  function clothMat(id){
    if(clothMats.has(id))return clothMats.get(id);
    const t=types[id],color='#'+t.cloth.toString(16).padStart(6,'0');
    const map=texture(canvas(384,256,(a,w,h)=>{
      a.fillStyle=color;a.fillRect(0,0,w,h);
      for(let i=0;i<h;i+=4){a.fillStyle='rgba(255,250,233,0.045)';a.fillRect(0,i,w,1);}
      for(let i=0;i<w;i+=7){a.fillStyle='rgba(10,12,13,.06)';a.fillRect(i,0,1,h);}
      a.fillStyle='#fff2d6';a.textAlign='center';a.font='bold 84px serif';a.fillText(t.noren,w/2,h*.60);
      a.strokeStyle='rgba(241,228,198,.44)';a.lineWidth=2;a.strokeRect(17,17,w-34,h-34);
    }));
    const m=materialStd(0xffffff,.94,{map});clothMats.set(id,m);return m;
  }
  function menuMat(id){
    if(menuMats.has(id))return menuMats.get(id);
    const t=types[id];
    const map=texture(canvas(324,440,(a,w,h)=>{
      a.fillStyle='#302c25';a.fillRect(0,0,w,h);a.strokeStyle='#a7956f';a.lineWidth=3;a.strokeRect(12,12,w-24,h-24);
      a.fillStyle='#eee0bc';a.font='bold 32px serif';a.textAlign='center';a.fillText(t.name,w*.5,60);
      a.strokeStyle='#bba17d';a.beginPath();a.moveTo(35,78);a.lineTo(w-35,78);a.stroke();
      for(const [i,v] of t.menu.split('\n').entries()){a.fillStyle='#e1d7c4';a.font='28px serif';a.fillText(v,w/2,132+i*78);}
      a.fillStyle='#be9a62';a.font='19px serif';a.fillText('営業中',w*.5,h-35);
    }));
    const m=materialStd(0xffffff,.89,{map});menuMats.set(id,m);return m;
  }
  function lanternMat(red=false){
    const i=red?1:0;if(lanternMats[i])return lanternMats[i];
    const map=texture(canvas(320,256,(a,w,h)=>{
      const grd=a.createLinearGradient(0,0,0,h);
      grd.addColorStop(0,red?'#ad4e35':'#d3b476');grd.addColorStop(.4,red?'#f0a06b':'#f7e2ad');grd.addColorStop(1,red?'#a7472d':'#b79963');
      a.fillStyle=grd;a.fillRect(0,0,w,h);
      for(let y=5;y<h;y+=13){a.fillStyle='rgba(75,42,20,.23)';a.fillRect(0,y,w,1);}
      a.fillStyle='rgba(73,41,22,.75)';a.textAlign='center';a.font='bold 61px serif';
      for(let k=0;k<3;k++)a.fillText(red?'京':'祇園',w*(k+.5)/3,h*.54);
    }));
    const m=materialStd(0xffffff,.82,{map,emissiveMap:map,emissive:0xffcd85,emissiveIntensity:.13});
    lanternMats[i]=m;return m;
  }
  function lantern(g,x,y,z,red=false,s=1){
    const mat=lanternMat(red);
    const geom=lathe('paper_lantern',[[.055,-.18],[.10,-.175],[.145,-.135],[.160,-.060],[.160,.06],[.145,.135],[.10,.175],[.055,.18]]);
    const m=mesh(g,geom,mat,x,y,z);m.scale.set(s,s,s);
    rod(g,mats.dark,[x,y+.18*s,z],[x,y+.42*s,z],.008,.008,8);
    for(const d of [-1,1])rod(g,mats.wood,[x,y+d*.181*s-.012*s,z],[x,y+d*.181*s+.012*s,z],.077*s,.077*s,12);
    rod(g,mats.wood,[x,y+.42*s,z-.43],[x,y+.42*s,z],.018,.018,8);
  }
  function productShelf(g,id,w,y,z,row){
    const t=types[id],n=6;
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*w/(n+.65),s=.82+(i%3)*.07;
      const k=(i+row)%3;
      if(t.goods==='tea'){
        if(row===0||k!==2)teaTin(g,x,y,z,k,s);
        else bowl(g,k===0?mats.blueCeramic:mats.cream,x,y,z,1.05);
      }else if(t.goods==='pottery'){
        if(row===0||k===0)bowl(g,[mats.cream,mats.blueCeramic,mats.ochreCeramic][k],x,y,z,s);
        else jar(g,[mats.blueCeramic,mats.cream,mats.ochreCeramic][k],x,y,z,s);
      }else if(t.goods==='sake'){
        bottle(g,k===0?mats.brownBottle:mats.greenBottle,x,y,z,s);
      }else if(t.goods==='textile'){
        const m=[mats.navyCloth,mats.creamCloth,mats.rustCloth][k];
        for(let f=0;f<2+(i%2);f++)box(g,m,x,y+.025+f*.052,z,.20,.044,.23,0,0,((f%2)*2-1)*.035);
        box(g,mats.creamCloth,x,y+.018,z+.008,.18,.014,.24);
      }else if(t.goods==='ramen'){
        // Real 3D sample bowls, with warm broth and noodles represented by
        // smaller dark ceramic surfaces rather than a bare colored cube.
        bowl(g,k===1?mats.blueCeramic:mats.cream,x,y,z,1.0);
        rod(g,mats.pastry,[x,y+.065,z],[x,y+.069,z],.086,.086,12);
        for(let j=0;j<3;j++)rod(g,mats.ochreCeramic,[x-.04+j*.04,y+.075,z-.045],[x-.035+j*.04,y+.081,z+.035],.005,.005,5);
      }else{
        box(g,mats.wood,x,y+.018,z,.205,.036,.22);
        for(let j=0;j<2;j++)oval(g,[mats.pastry,mats.pinkPastry,mats.whitePastry][(i+j+row)%3],x-.05+j*.10,y+.06,z,.045,.042,.059,0,0,8);
      }
    }
  }
  function makeCase(g,id,w,x){
    const caseRoot=group(g,x,0,0);
    const z=.76,d=.51,h=1.64,innerW=w-.12;
    // 51 cm deep outer case, 36 cm display recess behind the front glass.
    // Its back plane at z=.65 avoids the older facade and the products'
    // nearest rear edge around z=.713; actual side reveals and three shelves,
    // independent solid goods and a real glass plane across the front.
    box(caseRoot,mats.wood,0,.31,z,w,.39,d);
    box(caseRoot,mats.lightWood,0,.51,z,w+.045,.055,d+.035);
    box(caseRoot,mats.dark,0,.105,z,w*.94,.09,d*.88);
    atlasPlane(caseRoot,mats.backing,0,1.106,Math.max(.650,z-d*.5+.006),innerW,1.17,id,4,2);
    for(const s of [-1,1]){
      box(caseRoot,mats.lightWood,s*(w*.5-.045),1.085,z,.09,1.16,d);
      box(caseRoot,mats.wood,s*(w*.5-.035),1.08,z+d*.5,.065,1.16,.065);
    }
    box(caseRoot,mats.wood,0,h+.035,z,w+.05,.08,d+.05);
    box(caseRoot,mats.warmBar,0,h-.012,z+.14,w*.78,.025,.035);
    for(let row=0;row<3;row++){
      const y=.54+row*.35;
      box(caseRoot,mats.lightWood,0,y-.024,z,innerW,.035,d-.07);
      box(caseRoot,mats.wood,0,y-.019,z+d*.5-.018,innerW,.052,.025);
      productShelf(caseRoot,id,innerW,y,z+.075,row);
    }
    box(caseRoot,mats.wood,0,1.11,z+d*.5,.035,1.16,.045);
    plane(caseRoot,mats.glass,0,1.09,z+d*.5+.032,w*.93,1.125);
  }
  function makeInteriorWindow(g,id,w,x){
    const z=.70,d=.42,y=1.25,h=1.38;
    // Real recess has visible side and upper depth, photo backing in the
    // far plane, a solid seat/counter in front, and transparent glazing.
    atlasPlane(g,mats.interior,x,y,Math.max(.720,z-d*.5+.008),w-.10,h-.09,types[id].interior,2,2);
    for(const s of [-1,1])box(g,mats.wood,x+s*(w*.5-.035),y,z,.07,h,d);
    box(g,mats.wood,x,y+h*.5-.035,z,w,.075,d);
    box(g,mats.lightWood,x,y-h*.5+.045,z,w+.05,.09,d+.025);
    box(g,mats.warmBar,x,y+h*.5-.088,z+.10,w*.77,.025,.04);
    // Counter display creates a tangible foreground edge in front of the
    // recessed photo of seated or browsing fictional adult customers.
    box(g,mats.lightWood,x,y-.41,z+.10,w*.86,.085,.22);
    for(const s of [-1,1])box(g,mats.dark,x+s*w*.29,y-.54,z+.10,.065,.29,.16);
    box(g,mats.wood,x,y,z+d*.5,.033,h*.94,.04);
    plane(g,mats.glass,x,y,z+d*.5+.022,w*.90,h*.92);
  }
  function makeNoren(g,id,w,x){
    const y=2.20,z=.91,hh=.54,n=4,m=clothMat(id);
    rod(g,mats.wood,[x-w*.53,y+hh*.5+.024,z],[x+w*.53,y+hh*.5+.024,z],.023,.023,10);
    for(let p=0;p<n;p++){
      const a=p/n,b=(p+1)/n,ww=w*(b-a)-.025;
      const patch=grid(g,m,4,4,(u,v)=>[x+w*((a+b)*.5-.5)+(u-.5)*ww,y+(v-.5)*hh,z+.025*Math.sin(u*Math.PI*2)+.016*Math.sin(v*Math.PI)]);
      let uv=patch.geometry.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setX(i,a+(b-a)*uv.getX(i));
      uv.needsUpdate=true;
    }
  }
  function menuBoard(g,id,x,z){
    const m=menuMat(id),w=.46,h=.72;
    const root=group(g,x,.16,z);
    for(const s of [-1,1]){
      rod(root,mats.wood,[s*.23,0,.17],[s*.23,.85,0],.023,.023,6);
      rod(root,mats.wood,[s*.23,0,-.19],[s*.23,.85,0],.023,.023,6);
    }
    box(root,mats.wood,0,.48,.06,w+.055,h+.055,.027,0,-.16);
    plane(root,m,0,.48,.082,w,h,0,-.16);
  }
  function planter(g,id,x,z){
    const h=.30,w=.58;
    box(g,mats.lightWood,x,.16+h*.5,z,w,h,.29);
    box(g,mats.dark,x,.16+h,z,w*.91,.024,.25);
    for(let j=0;j<7;j++){
      const xx=x+(j-3)*.075,zz=z+Math.sin(j*2.7+id)*.065,hh=.16+.08*(j%3);
      rod(g,mats.stem,[xx,.16+h,zz],[xx,.16+h+hh,zz],.005,.003,5);
      for(let f of [-1,1])oval(g,(j+f)%2?mats.leaf:mats.leaf2,xx+f*.04,.16+h+hh*.65,zz,.055,.015,.034,0,f*.57,7);
      if(j%2===0)oval(g,id%2?mats.pinkFlower:mats.flower,xx,.16+h+hh+.018,zz,.028,.031,.028,0,0,7);
    }
  }
  function finishGroup(g,cast=true){
    bake(g);
    for(const m of g.children){
      m.castShadow=cast&&!m.material.transparent;
      m.receiveShadow=!m.material.transparent;
    }
  }
  // Standalone shopfronts: active from the bridge, not gated by a
  // near-GLB swap. Category signs project out toward approaching drivers.
  // Everything static is baked across the demonstration street.
  const registered=[],nearDisplays=new Map(),signColors=['#3d6345','#304e72','#8b3425','#263c5d','#9b6b36','#52794f','#914851','#714333'];
  let streetLayer=null,spillLayer=null,signAtlas=null,clothAtlas=null;
  const romaji=['CHAYA','POTTERY','RAMEN','KIMONO','KYO-YAKI','UJI TEA','WAGASHI','SAKE'];
  // Category symbols read at driving distance even if a device lacks a
  // Japanese font. Deliberately use the whole sign rather than tiny text.
  function categoryIcon(a,id,cx,cy,k=1){
    a.save();a.translate(cx,cy);a.scale(k,k);a.strokeStyle='#fff1d3';a.fillStyle='#fff1d3';a.lineWidth=7;a.lineJoin='round';a.lineCap='round';
    const kind=types[id].goods;
    const path=(pts,fill=false)=>{a.beginPath();pts.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));if(fill){a.closePath();a.fill();}else a.stroke();};
    if(kind==='tea'||kind==='ramen'){
      a.beginPath();a.moveTo(-51,-8);a.quadraticCurveTo(-38,40,0,40);a.quadraticCurveTo(37,40,51,-8);a.closePath();a.fill();
      path([[-49,-8],[49,-8]]);path([[-27,47],[27,47]]);
      for(const x of [-28,0,28]){a.beginPath();a.moveTo(x,-19);a.bezierCurveTo(x-15,-32,x+15,-39,x,-53);a.stroke();}
      if(kind==='ramen'){path([[10,-5],[66,-49]]);path([[19,-5],[76,-42]]);}
    }else if(kind==='pottery'||kind==='sake'){
      path([[-17,-52],[17,-52],[18,-26],[34,-12],[40,34],[25,48],[-25,48],[-40,34],[-34,-12],[-18,-26]],true);
      a.strokeStyle=signColors[id];a.lineWidth=4;path([[-27,3],[27,3]]);path([[-23,14],[23,14]]);
    }else if(kind==='textile'){
      path([[-18,-50],[-52,-34],[-67,4],[-35,20],[-23,0],[-29,50],[29,50],[23,0],[35,20],[67,4],[52,-34],[18,-50],[0,-29]],true);
      a.strokeStyle=signColors[id];a.lineWidth=5;path([[-18,-49],[19,7],[0,50]]);path([[-26,17],[26,17]]);
    }else{
      for(const [x,y] of [[-28,10],[0,-18],[28,10]]){a.beginPath();a.arc(x,y,23,0,Math.PI*2);a.fill();}
      path([[-52,38],[52,38]]);
    }
    a.restore();
  }
  function labelAtlas(noren=false){
    const map=texture(canvas(1024,512,(a,w,h)=>{
      for(let id=0;id<8;id++){
        const x=id%4*256,y=Math.floor(id/4)*256,t=types[id];
        a.fillStyle=signColors[id];a.fillRect(x,y,256,256);
        const g=a.createLinearGradient(x,y,x+256,y+256);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(0,0,0,.20)');a.fillStyle=g;a.fillRect(x,y,256,256);
        a.strokeStyle='#e7cea3';a.lineWidth=4;a.strokeRect(x+10,y+10,236,236);
        a.fillStyle='#fff0d3';a.textAlign='center';a.textBaseline='middle';
        if(noren){
          categoryIcon(a,id,x+54,y+125,.47);categoryIcon(a,id,x+202,y+125,.47);
          a.font='bold 52px serif';a.fillText(t.noren,x+128,y+95,120);
          a.font='bold 36px sans-serif';a.fillText(romaji[id],x+128,y+175,160);
        }else{
          categoryIcon(a,id,x+128,y+72,.94);
          a.font='bold 45px serif';a.fillText(t.noren,x+128,y+150,222);
          a.font='bold 35px sans-serif';a.fillText(romaji[id],x+128,y+211,224);
        }
      }
    }));
    return materialStd(0xffffff,.85,{map,emissive:0xffdfbc,emissiveMap:map,emissiveIntensity:.14});
  }
  function splitNoren(g,id,x,w,z,h,y){
    const n=3;
    for(let k=0;k<n;k++){
      const g0=new T.PlaneGeometry(1,1,4,1),uv=g0.attributes.uv,pos=g0.attributes.position;
      for(let i=0;i<uv.count;i++){
        const u=uv.getX(i),v=uv.getY(i);
        uv.setXY(i,(id%4+.008+.984*(k+u)/n)/4,(1-Math.floor(id/4)+.008+.984*v)/2);
        pos.setZ(i,.018*Math.sin(u*Math.PI*2)+.008*Math.sin(v*Math.PI));
      }
      const m=mesh(g,g0,clothAtlas,x+(k-(n-1)/2)*w/n,y,z);m.scale.set(w/n-.026,h,1);
    }
    rod(g,mats.lightWood,[x-w*.52,y+h*.53,z],[x+w*.52,y+h*.53,z],.026,.026,8);
  }
  function nearStock(rec,e){
    const g=group(scene,rec.x,0,rec.z,rec.angle);g.name='gion-r8-near-products';
    const id=e.id,w=rec.w,sx=w*.28,wx=-w*.06,ww=w*.30;
    // Eye-level merchandise with real bowls/vases/bottles/fabrics.
    // Shelf protrudes only a further 10cm toward walkway, preserving
    // the entry opening and stationary customer lane.
    const stand=group(g,sx,0,0);
    for(const [i,y] of [.56,1.08,1.59].entries()){
      box(stand,mats.lightWood,0,y-.025,1.34,ww-.16,.05,.20);
      productShelf(stand,id,ww-.25,y,1.38,i);
    }
    // R10: actual moving customers and clerks are registered at the
    // shop threshold; no additional static foreground human cutout.
    e.customer=false;
    finishGroup(g,false);g.visible=false;return g;
  }
  function register(rec){registered.push(rec);gionCrowd.registerClerk?.(rec);}
  function decorate(){} // compatibility with the former near facade hook
  let r101OpenMat=null;
  function openPlaque(g,x,z){
    if(!r101OpenMat){const map=texture(canvas(80,128,(a,w,h)=>{a.fillStyle='#3b3228';a.fillRect(0,0,w,h);a.fillStyle='#f0d6a2';a.fillRect(4,4,w-8,h-8);a.fillStyle='#513724';a.textAlign='center';a.font='bold 34px serif';['営','業','中'].forEach((c,i)=>a.fillText(c,w/2,36+i*32));}));r101OpenMat=materialStd(0xffffff,.85,{map,emissiveMap:map,emissive:0xffdbac,emissiveIntensity:.25});}
    plane(g,r101OpenMat,x,1.48,z,.25,.40);state.r101OpenSigns++;
  }
  function buildStreet(){
    if(streetLayer||!registered.length)return;
    streetLayer=group(scene);streetLayer.name='gion-shop-life-r8';
    spillLayer=group(scene);spillLayer.name='gion-r8-warm-spill';
    signAtlas=labelAtlas();clothAtlas=labelAtlas(true);
    const labels=[0,1,2,3,4,5,6,7];
    for(const rec of registered){
      const bay=group(streetLayer,rec.x,0,rec.z,rec.angle);
      const id=labels[(Math.floor((-rec.z-161)/7.79)+(rec.x>0?3:0))%8],w=rec.w;
      const sx=w*.28, wx=-w*.06, ww=w*.30;
      // Physical display boxes in front of the old facade, not behind its
      // opaque photo/mesh. Preserve the left-hand entrance aisle.
      box(bay,mats.wood,sx,1.19,1.02,ww,1.89,.45);
      atlasPlane(bay,mats.backing,sx,1.27,1.265,ww-.12,1.64,id,4,2);
      box(bay,mats.lightWood,sx,.39,1.28,ww+.10,.10,.12);
      box(bay,mats.lightWood,sx,2.13,1.27,ww+.10,.10,.11);
      for(const v of [-1,1])box(bay,mats.lightWood,sx+v*(ww*.5-.035),1.25,1.28,.075,1.72,.10);
      for(const y of [.82,1.32,1.79])box(bay,mats.dark,sx,y,1.30,ww-.10,.037,.075);
      // Window seat / customer image lit warm inside, with frame at true depth.
      box(bay,mats.dark,wx,1.36,.99,ww,1.83,.39);
      atlasPlane(bay,mats.interior,wx,1.36,1.20,ww-.12,1.66,types[id].interior,2,2);
      for(const x of [wx-ww*.48,wx+ww*.48])box(bay,mats.lightWood,x,1.36,1.24,.075,1.75,.10);
      box(bay,mats.dark,wx,1.36,1.24,.04,1.70,.065);
      for(const y of [.52,2.20])box(bay,mats.lightWood,wx,y,1.24,ww,.075,.15);
      box(bay,mats.wood,wx,.54,1.33,ww+.06,.095,.21);
      // Differing banners: some fabric awnings, some broad Japanese-style
      // noren. In all cases large projecting vertical sign readable along road.
      const nx=-w*.33;
      openPlaque(bay,nx+.39,1.41);
      splitNoren(bay,id,nx,2.15,1.37,id===3?.80:.66,2.33);
      // Real awning volume over businesses with different profiles.
      if(id===0||id===5||id===6||id===3){
        const awn=atlasPlane(bay,clothAtlas,nx,2.96,1.42,2.65,.84,id,4,2);
        awn.rotation.x=-Math.PI*.38;
        rod(bay,mats.wood,[nx-1.34,2.78,1.79],[nx+1.34,2.78,1.79],.028,.028,6);
      }
      // Large category title plate against facade, separate from roadside sign.
      atlasPlane(bay,clothAtlas,wx+w*.13,2.53,1.40,2.10,.52,id,4,2);
      box(bay,mats.warmBar,wx,2.14,1.30,ww*.91,.025,.06);
      box(bay,mats.warmBar,sx,2.09,1.32,ww*.90,.028,.065);
      const spillBay=group(spillLayer,rec.x,0,rec.z,rec.angle);
      floor(spillBay,mats.lightSpill,.20,.178,1.90,w*.82,2.28);

      const px=(id%2?1:-1)*w*.42;
      box(bay,mats.wood,px,3.20,1.69,.14,1.69,.81);
      for(const v of [-1,1]){
        const m=atlasPlane(bay,signAtlas,px+v*.079,3.20,1.69,.73,1.56,id,4,2);
        m.rotation.y=v*Math.PI/2;
      }
      rod(bay,mats.wood,[px,4.14,.50],[px,4.14,2.16],.035,.035,8);
      for(let k=0;k<(id===2||id===6?4:2);k++){
        const lx=-w*.40+k*(id===2||id===6?.82:2.30);
        lantern(bay,lx,2.88,1.49,id===2||id===6,1.55);
      }
      // A real open door remains; flower boxes are tight against the front.
      if(id!==2&&id!==6)planter(bay,id,w*.43,1.32);
      if(id===0||id===3||id===5||id===6)planter(bay,id,-w*.46,1.25);
      if(id===0||id===2||id===6||id===7)menuBoard(bay,id,-w*.32,1.38);
      entries.set(rec,{id});
    }
    finishGroup(streetLayer,false);streetLayer.visible=false;
    finishGroup(spillLayer,false);spillLayer.visible=false;
  }
  // R12: one custom photographed ground-floor elevation per registered
  // shop (16/16), not eight recolored versions of the same cabinet.
  // The photo atlas is orthographic and opaque. Timber jambs, sill,
  // signs, awnings, products and door-side fixtures sit at actual depth.
  // All static meshes are batched by shared materials across the street.
  const varied=[
    ['茶寮 月庵','TSUKI CHAYA','tea',0x385646,0xc9b58a,'vertical','serif','noren','tea','planter','warm',0],
    ['京菓子 花乃','HANA WAGASHI','sweets',0x9d473c,0xf4e2ce,'wide','serif','noren','display','box','warm',6],
    ['陶房 青窯','AO KILN','pottery',0x244668,0xe1ddd0,'round','serif','none','display','pottery','neutral',1],
    ['染織 藍花','AI TEXTILES','textile',0x294661,0xd5d5c5,'wide','serif','noren','fabric','rack','neutral',3],
    ['珈琲 山吹','YAMABUKI','cafe',0x655039,0xeadac0,'round','sans-serif','canvas','cafe','bike','honey',0],
    ['東山古書房','HIGASHI BOOKS','books',0x386b68,0xede2c9,'vertical','serif','none','books','bookstand','neutral',3],
    ['旅館 こもれび','KOMOREBI INN','inn',0x514d47,0xf2e4c8,'square','serif','short','lattice','bonsai','honey',0],
    ['麺屋 八坂','YASAKA RAMEN','ramen',0xa33f2e,0xffead0,'wide','sans-serif','noren','ramen','menu','warm',2],
    ['花屋 こはる','KOHARU FLOWERS','florist',0x61795e,0xf0e8d5,'round','serif','canvas','floral','flowers','neutral',3],
    ['伏見酒舗','FUSHIMI SAKE','sake',0x6d3c26,0xf6e4bd,'vertical','serif','short','display','barrels','honey',7],
    ['京の小物 蓮','REN CRAFTS','lacquer',0xa35d37,0xffe8c9,'square','serif','noren','craft','pottery','warm',4],
    ['パン工房 麦','MUGI BAKERY','bakery',0xbd9f6e,0x3e3125,'wide','sans-serif','canvas','display','menu','honey',6],
    ['和紙 文乃','FUMINO PAPER','paper',0x596775,0xf7e8cd,'vertical','serif','short','paper','bookstand','neutral',3],
    ['喫茶 青葉','AOBA KISSA','cafe',0x375743,0xf1dfad,'square','sans-serif','none','cafe','bike','warm',0],
    ['京漬物 山里','YAMAZATO','pickle',0x63744b,0xf3e5c7,'wide','serif','noren','display','crates','honey',7],
    ['絹乃 着物','KINU KIMONO','kimono',0x96784b,0xffffe8,'round','serif','short','fabric','bonsai','neutral',3]
  ].map((a,id)=>({id,name:a[0],roman:a[1],goods:a[2],color:a[3],ink:a[4],sign:a[5],font:a[6],cover:a[7],layout:a[8],prop:a[9],light:a[10],old:a[11]}));
  const placements={left:[6,2,7,3,0,10,5,14],right:[4,1,9,8,15,11,12,13]};
  // Entry center and visible display area are based on the actual
  // photographed elevation, so projecting props never block a door.
  // Coordinate is normalized about the center of each ground-floor bay.
  const categoryJP=['茶寮','和菓子','京焼 陶器','染織','珈琲','古書房','旅館','麺処','花屋','地酒','京の工芸','パン工房','和紙 文具','喫茶','京漬物','着物'];
  const categoryEN=['TEA ROOM','WAGASHI','CERAMICS','TEXTILES','COFFEE','BOOKS','RYOKAN','RAMEN','FLOWERS','SAKE','CRAFTS','BAKERY','WASHI','KISSATEN','PICKLES','KIMONO'];
  const doorCenters=[-.13,-.19,.18,-.10,.36,.03,-.07,-.15,.21,.31,.15,.32,.17,.33,.25,-.34];
  const r12={ready:false,active:false,error:false};
  let frontTexture=null,frontTexturePromise=null,frontMats=null,r12Sign=null,r12Cover=null,r15Noren=null,r12Stock=new Map(),r12Layer=null,r12Spill=null,r12Palette=null;
  const hex=n=>'#'+n.toString(16).padStart(6,'0');
  function startVaried(){
    frontTexturePromise=new T.TextureLoader().loadAsync('./assets/gion/shopfronts-r12.webp?v=1').then(t=>{
      t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      frontTexture=t;
      frontMats={};
      for(const [key,color] of [['warm',0xffe7d5],['honey',0xffe5c0],['neutral',0xf0f4ff]])
        frontMats[key]=materialStd(0xffffff,.88,{map:t,emissiveMap:t,emissive:color,emissiveIntensity:.085});
      r12.ready=true;state.r12AtlasReady=true;weather='';renderer.shadowMap.needsUpdate=true;return t;
    }).catch(e=>{r12.error=true;state.r12AtlasError=true;state.errors++;console.warn('R12 shop atlas fallback',e);return null;});
  }
  function frontPatch(g,s,x0,x1,v0,v1,w,h,z){
    const m=grid(g,frontMats[s.light],1,1,(u,v)=>[(x0+(x1-x0)*u-.5)*w,.17+h*(v0+(v1-v0)*v),z]);
    const uv=m.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=x0+(x1-x0)*uv.getX(i),v=v0+(v1-v0)*uv.getY(i);
      uv.setXY(i,(s.id%4+.006+.988*u)/4,(3-Math.floor(s.id/4)+.006+.988*v)/4);
    }
    uv.needsUpdate=true;return m;
  }
  function coverPattern(a,p,s,x,y,w,h){
    a.save();a.beginPath();a.rect(x,y,w,h);a.clip();
    a.fillStyle=hex(s.color);a.fillRect(x,y,w,h);
    a.strokeStyle='rgba(245,239,218,.36)';a.lineWidth=2;
    if(p%4===0){ // seigaiha wave pattern
      for(let i=-1;i<11;i++)for(let j=-1;j<8;j++){a.beginPath();a.arc(x+(i+(j%2)*.5)*w/8,y+j*h/6,w/15,Math.PI,Math.PI*2);a.stroke();}
    }else if(p%4===1){ // fine hemp diamonds
      for(let i=0;i<12;i++)for(let j=0;j<8;j++){
        let xx=x+i*w/11,yy=y+j*h/7;a.beginPath();a.moveTo(xx-w/22,yy);a.lineTo(xx,yy-h/14);a.lineTo(xx+w/22,yy);a.lineTo(xx,yy+h/14);a.closePath();a.stroke();
      }
    }else if(p%4===2){ // navy pinstripe
      for(let i=1;i<20;i++){a.beginPath();a.moveTo(x+i*w/20,y);a.lineTo(x+i*w/20,y+h);a.stroke();}
    }else{ // checker edge, plain center
      for(let i=0;i<10;i+=2)for(let j=0;j<2;j++){a.fillStyle='rgba(245,230,196,.26)';a.fillRect(x+(i+j)*w/10,y+j*h/8,w/10,h/8);}
    }
    a.fillStyle='rgba(0,0,0,.11)';for(let i=0;i<256;i+=5)a.fillRect(x,y+i*h/256,w,.75);
    a.restore();
  }
  function variedLabelAtlas(cover=false){
    const map=texture(canvas(1024,1024,(a,w,h)=>{
      for(const s of varied){
        const x=s.id%4*256,y=Math.floor(s.id/4)*256;
        if(cover){
          coverPattern(a,s.id,s,x,y,256,256);
          // Tiny centered crest, not another huge logo strip.
          a.fillStyle=hex(s.ink);a.textAlign='center';a.font='bold 70px serif';
          a.fillText(categoryJP[s.id].replace(/ .*/,'').slice(0,2),x+128,y+143,105);
          continue;
        }
        a.save();a.translate(x+128,y+128);
        a.fillStyle=hex(s.color);
        a.beginPath();
        if(s.sign==='round')a.arc(0,0,115,0,Math.PI*2);
        else a.rect(-120,-120,240,240);
        a.fill();
        a.lineWidth=s.id%3===0?3:6;a.strokeStyle=hex(s.ink);
        a.beginPath();
        if(s.sign==='round')a.arc(0,0,106,0,Math.PI*2);
        else a.rect(-109,-109,218,218);
        a.stroke();a.fillStyle=hex(s.ink);
        a.textAlign='center';a.textBaseline='middle';
        if(s.sign==='vertical'){
          const chars=categoryJP[s.id].replaceAll(' ','').slice(0,5);
          a.font='bold 35px '+s.font;
          for(let i=0;i<chars.length;i++)a.fillText(chars[i],0,-85+i*38,78);
          a.font='bold 18px sans-serif';a.fillText(categoryEN[s.id],0,91,190);
        }else{
          a.font=(s.id%2?'':'bold ')+'45px '+s.font;a.fillText(categoryJP[s.id],0,-20,205);
          a.font='bold 25px sans-serif';a.fillText(categoryEN[s.id],0,45,190);
          if(s.sign==='round'){a.lineWidth=2;a.beginPath();a.moveTo(-45,-65);a.lineTo(45,-65);a.stroke();}
        }
        a.restore();
      }
    }));
    return materialStd(0xffffff,.84,{map,emissiveMap:map,emissive:0xffe7c0,emissiveIntensity:.08,...(!cover?{alphaTest:.45}:{} )});
  }
  function r12Materials(){
    if(r12Palette)return;
    r12Palette={
      edgeDark:materialStd(0x3e3026,.86),edgeLight:materialStd(0x97765a,.83),edgeGreen:materialStd(0x43544a,.83),
      edgePaint:materialStd(0xd0b59b,.95),edgeBlack:materialStd(0x2b2b29,.79),
      bronze:materialStd(0x86704a,.53,{metalness:.28}),steel:materialStd(0x404b4a,.5,{metalness:.3}),
      coldLamp:materialStd(0xe7e5d6,.63,{emissive:0xfff0d8,emissiveIntensity:.16}),
      amberLamp:materialStd(0xe4ae6d,.67,{emissive:0xffb963,emissiveIntensity:.16}),
      paleLamp:materialStd(0xf1d5a2,.6,{emissive:0xffdbad,emissiveIntensity:.16})
    };
    r12Sign=variedLabelAtlas();r12Cover=variedLabelAtlas(true);
    r15Noren=streetAtmosR15.clothShader(r12Cover.clone());
  }
  function r12Lantern(g,s,x,y,z,style){
    const m=r12Palette[s.light==='neutral'?'coldLamp':s.light==='warm'?'amberLamp':'paleLamp'];
    if(style==='box'){
      box(g,r12Palette.edgeDark,x,y+.016,z,.25,.43,.27);
      for(const d of [-1,1])box(g,m,x+d*.126,y,z,.017,.33,.22);
      box(g,m,x,y,z+.139,.205,.33,.016);
    }else{
      const lamp=mesh(g,lathe('r12-chochin',[[0,-.20],[.08,-.19],[.13,-.14],[.155,-.065],[.155,.065],[.13,.14],[.08,.19],[0,.20]]),s.id===7?lanternMat(true):m,x,y,z);
      if(style==='tall')lamp.scale.y=1.4;
      else if(style==='wide')lamp.scale.set(1.3,.74,1.3);
      rod(g,r12Palette.edgeDark,[x,y+.2,z],[x,y+.40,z],.008,.008,5);
    }
    rod(g,r12Palette.edgeDark,[x,y+.4,z-.30],[x,y+.4,z],.015,.015,6);
  }
  function variedSign(g,s,w){
    const x=(s.id%3===0?-.40:.39)*w,z=1.67;
    const h=s.sign==='vertical'?1.30:s.sign==='wide'?.55:s.sign==='square'?.68:.64;
    const q=s.sign==='vertical'?.46:s.sign==='wide'?.89:s.sign==='square'?.64:.64;
    const y=s.sign==='vertical'?3.13:2.81+(s.id%3)*.17;
    const mat=s.id%2?r12Palette.edgeDark:r12Palette.bronze;
    rod(g,mat,[x,y+h*.5+.09,1.05],[x,y+h*.5+.09,z+q*.50],.022,.022,6);
    if(s.sign==='round'){
      // A real sign body, not the rectangle outside the alpha-masked face.
      rod(g,mat,[x-.034,y,z],[x+.034,y,z],q*.51,q*.51,16);
    }else box(g,mat,x,y,z,.060,h+.025,q+.025);
    for(const d of [-1,1]){
      const p=atlasPlane(g,r12Sign,x+d*.037,y,z,q,h,s.id,4,4);p.rotation.y=d*Math.PI/2;
    }
  }
  function variedCover(g,s,w){
    if(s.cover==='none')return;
    const x=doorCenters[s.id]*w;
    if(s.cover==='canvas'){
      const width=s.id===11?w*.70:w*.45;
      // Real shallow pitched canvas, with its scalloped front hem.
      const awningX=(s.id===8?-.14:s.id===11?-.10:s.id===4?-.12:0)*w;
      const m=atlasPlane(g,r12Cover,awningX,2.95,1.40,width,.66,s.id,4,4);m.rotation.x=-Math.PI*.38;
      atlasPlane(g,r12Cover,awningX,2.73,1.70,width,.12,s.id,4,4);
      for(const d of [-1,1])rod(g,r12Palette.steel,[awningX+d*width*.47,2.96,1.15],[awningX+d*width*.47,2.72,1.70],.018,.018,5);
    }else{
      const width=s.cover==='short'?1.53:(s.id===3?2.25:1.75),h=s.cover==='short'?.39:.56,n=s.id===3?4:3;
      for(let j=0;j<n;j++){
        const geom=new T.PlaneGeometry(1,1,4,4),uv=geom.attributes.uv,pos=geom.attributes.position;
        for(let k=0;k<uv.count;k++){
          const u=uv.getX(k),v=uv.getY(k);
          uv.setXY(k,(s.id%4+.014+.972*(j+u)/n)/4,(3-Math.floor(s.id/4)+.014+.972*v)/4);
          pos.setZ(k,.021*Math.sin(u*2*Math.PI)*(1-v));
        }
        const m=mesh(g,geom,r15Noren,x+(j-(n-1)*.5)*width/n,2.22+(s.id%2)*.15,1.33);m.scale.set(width/n-.026,h,1);
      }
      rod(g,r12Palette.edgeDark,[x-width*.51,2.22+(s.id%2)*.15+h*.51,1.33],[x+width*.51,2.22+(s.id%2)*.15+h*.51,1.33],.021,.021,6);
    }
  }
  function variedPlants(g,s,x,z,kind){
    const mat=kind==='bonsai'?mats.ochreCeramic:mats.cream,hh=kind==='bonsai'?.24:.38;
    const c=mesh(g,lathe('r12-planter',[[0,0],[.16,0],[.17,.07],[.23,.28],[.23,.31],[.20,.31],[.18,.27],[0,.23]]),mat,x,.17,z);c.scale.set(1,hh/.31,1);
    if(kind==='bonsai'){
      rod(g,mats.stem,[x,.17+hh,z],[x-.045,.17+hh+.46,z],.043,.020,7);
      for(let j=0;j<4;j++)oval(g,j%2?mats.leaf:mats.leaf2,x+Math.cos(j*1.8)*.17,.17+hh+.2+j*.09,z+Math.sin(j*1.8)*.09,.19,.076,.14,0,0,7);
    }else for(let j=0;j<7;j++){
      const xx=x+Math.sin(j*2.3)*.19,zz=z+Math.cos(j*2.3)*.15,h=.20+.085*(j%3);
      rod(g,mats.stem,[x,.17+hh,z],[xx,.17+hh+h,zz],.009,.005,5);
      oval(g,j%2?mats.leaf:mats.leaf2,xx,.17+hh+h*.70,zz,.10,.029,.053,0,.40,6);
      if(kind==='flowers'||j%3===0)oval(g,j%2?mats.pinkFlower:mats.flower,xx,.17+hh+h,zz,.045,.037,.043,0,0,7);
    }
  }
  function variedBike(g,x,z){
    // Roadside commuter bicycle parked parallel to storefront. Tire
    // silhouettes and triangle frame, no large mesh drawcall overhead.
    const b=group(g,x,.16,z,-.07),m=r12Palette.steel;
    for(const u of [-.44,.44]){
      ring(b,mats.dark,u,.29,0,.27,.022,0,0,14);
      ring(b,m,u,.29,0,.23,.005,0,0,12);
      for(let j=0;j<6;j++){const a=j*Math.PI/3;rod(b,m,[u,.29,0],[u+.22*Math.cos(a),.29+.22*Math.sin(a),0],.004,.004,4)}
    }
    for(const [a,c] of [[[-.44,.29,0],[-.14,.68,0]],[[-.14,.68,0],[.31,.61,0]],[[-.14,.68,0],[.04,.29,0]],[[-.44,.29,0],[.04,.29,0]],[[.04,.29,0],[.31,.61,0]],[[.31,.61,0],[.44,.29,0]],[[.31,.61,0],[.25,.82,0]]])rod(b,r12Palette.edgeGreen,a,c,.017,.017,6);
    box(b,mats.dark,-.16,.73,0,.18,.052,.12);rod(b,m,[.25,.82,-.16],[.25,.82,.16],.014,.014,6);
    box(b,mats.lightWood,.37,.71,.02,.20,.22,.26);
  }
  function variedProps(g,s,w){
    const x=(doorCenters[s.id]>0?-.42:.42)*w,z=1.42,prop=s.prop;
    if(prop==='bike')variedBike(g,Math.sign(x)*w*.31,1.52);
    else if(prop==='planter'||prop==='bonsai')variedPlants(g,s,x,z,prop);
    else if(prop==='flowers'){variedPlants(g,s,x,z,'flowers');variedPlants(g,s,x-Math.sign(x)*.52,z,'flowers');}
    else if(prop==='pottery'){jar(g,mats.ochreCeramic,x,.17,z,1.75);jar(g,mats.blueCeramic,x-Math.sign(x)*.36,.17,z,1.35);}
    else if(prop==='barrels'){
      for(let j=0;j<2;j++){const xx=x-Math.sign(x)*j*.49;const m=mesh(g,lathe('r12-barrel',[[0,0],[.19,0],[.23,.15],[.23,.31],[.19,.38],[0,.38]]),mats.lightWood,xx,.17,z);for(const y of [.25,.49])rod(g,mats.iron,[xx,y-.018,z],[xx,y+.018,z],.227,.227,12);}
    }else if(prop==='crates'){
      for(let j=0;j<2;j++){const xx=x-Math.sign(x)*j*.39;box(g,mats.lightWood,xx,.32,z,.36,.30,.29);box(g,mats.dark,xx,.48,z,.32,.025,.25);for(let k=0;k<4;k++)oval(g,k%2?mats.leaf:mats.pastry,xx-.105+k*.065,.51,z,.05,.052,.054,0,0,6);}
    }else if(prop==='bookstand'){
      box(g,mats.lightWood,x,.60,z,.51,.055,.40,0,.14);
      for(const d of [-1,1])box(g,mats.wood,x+d*.18,.37,z,.035,.46,.32);
      for(let j=0;j<5;j++)box(g,[mats.creamCloth,mats.navyCloth,mats.rustCloth][j%3],x+(j-2)*.092,.70,z+.02,.075,.16,.115,0,-.2);
    }else if(prop==='rack'){
      for(const d of [-1,1])rod(g,mats.wood,[x+d*.33,.19,z],[x+d*.33,1.35,z],.024,.024,6);
      rod(g,mats.wood,[x-.36,1.33,z],[x+.36,1.33,z],.025,.025,6);
      for(let j=0;j<3;j++)box(g,[mats.creamCloth,mats.navyCloth,mats.rustCloth][j],x-.20+j*.20,.88,z,.16,.75,.055);
    }else if(prop==='box')planter(g,s.id,x-.12,z);
    else if(prop==='menu')menuBoard(g,s.old,x-.13,1.47);
  }
  function variedProduct(g,s,w,y,z,row){
    const n=s.goods==='textile'||s.goods==='kimono'?5:4;
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*w/n,ss=.85+(i%3)*.09,m=[mats.navyCloth,mats.creamCloth,mats.rustCloth][(i+row)%3];
      switch(s.goods){
        case 'tea':teaTin(g,x,y,z,(i+row)%3,ss);break;
        case 'sweets':case 'bakery':box(g,mats.wood,x,y+.012,z,.19,.024,.18);oval(g,[mats.pastry,mats.pinkPastry,mats.whitePastry][(i+row)%3],x,y+.06,z,.065,.055,.061,0,0,8);break;
        case 'pottery':case 'lacquer':(row%2?jar:bowl)(g,[mats.cream,mats.blueCeramic,mats.ochreCeramic][i%3],x,y,z,ss);break;
        case 'textile':case 'kimono':for(let j=0;j<3;j++)box(g,[m,mats.creamCloth][j%2],x,y+.022+j*.045,z,.18,.037,.18);break;
        case 'cafe':bowl(g,i%2?mats.blueCeramic:mats.cream,x,y,z,.70);if(i%2)jar(g,mats.brownBottle,x,y,z+.065,.75);break;
        case 'books':case 'paper':for(let k=0;k<2;k++)box(g,k?m:mats.creamCloth,x-.04+k*.085,y+.095,z,.074,.19+.018*(i%2),.13);break;
        case 'florist':jar(g,mats.cream,x,y,z,.58);rod(g,mats.stem,[x,y+.13,z],[x+.03,y+.29,z],.012,.009,5);oval(g,i%2?mats.pinkFlower:mats.flower,x+.03,y+.30,z,.055,.034,.045,0,0,7);break;
        case 'sake':bottle(g,i%2?mats.brownBottle:mats.greenBottle,x,y,z,ss);break;
        case 'ramen':bowl(g,mats.cream,x,y,z,1);rod(g,mats.pastry,[x,y+.065,z],[x,y+.069,z],.075,.075,10);break;
        case 'pickle':jar(g,i%2?mats.blueCeramic:mats.ochreCeramic,x,y,z,.8);break;
        case 'inn':jar(g,mats.cream,x,y,z,.7);break;
      }
    }
  }
  function variedNearStock(rec,s){
    const g=group(scene,rec.x,0,rec.z,rec.angle);g.name='gion-r12-near-stock-'+s.id;
    const x=(doorCenters[s.id]>0?-.24:.24)*rec.w,w=rec.w*.27;
    // Match the product family but keep floor-to-waist shelf quantities
    // conservative. Upper store photo and display remain readable.
    if(s.layout==='lattice')return g;
    const rows=s.layout==='cafe'?[.70]:s.layout==='fabric'?[.58,.96]:[.61,1.05];
    for(const [i,y] of rows.entries()){
      box(g,s.id%3===0?r12Palette.edgeLight:r12Palette.edgeDark,x,y-.035,1.32,w-.24,.05,.22);
      const p=group(g,x,0,0);variedProduct(p,s,w-.36,y,1.42,i);
    }
    finishGroup(g,false);g.visible=false;return g;
  }
  function buildVariedStreet(){
    if(!r12.ready||r12Layer||!registered.length)return;
    r12Materials();
    r12Layer=group(scene);r12Layer.name='gion-r12-16-distinct-fronts';
    r12Spill=group(scene);r12Spill.name='gion-r12-shop-spill';
    const records=[];
    for(const rec of registered){
      const j=Math.max(0,Math.min(7,Math.round((-rec.z-164.76)/7.79)));
      const s=varied[placements[rec.x<0?'left':'right'][j]],w=rec.w-.14,h=3.12;
      const bay=group(r12Layer,rec.x,0,rec.z,rec.angle);
      const edge=[r12Palette.edgeDark,r12Palette.edgeLight,r12Palette.edgeGreen,r12Palette.edgePaint,r12Palette.edgeBlack][s.id%5];
      // Texture contains the unique full shop design. The middle region
      // is physically recessed between projecting left/right shop bays.
      // A low-profile 3D wood frame wraps it, rather than obvious cubes.
      const a=Math.max(.06,doorCenters[s.id]+.35),b=Math.min(.94,doorCenters[s.id]+.65);
      for(const [x0,x1,z] of [[0,a,1.16],[a,b,1.10],[b,1,1.18]])frontPatch(bay,s,x0,x1,0,1,w,h,z);
      for(const d of [-1,1]){
        box(bay,edge,d*(w*.5-.04),.17+h*.5,1.115,.075,h,.16);
        box(bay,edge,d*(w*.5-.10),.27,1.22,.20,.20,.16);
      }
      box(bay,edge,(a-.5)*w,.17+h*.5,1.14,.047,h-.08,.12);
      box(bay,edge,(b-.5)*w,.17+h*.5,1.14,.047,h-.08,.13);
      box(bay,edge,0,.20,1.20,w,.085,.24);
      box(bay,edge,0,3.28,1.16,w+.01,.10,.23);
      if(s.layout==='display'||s.layout==='books'||s.layout==='craft')box(bay,edge,w*(doorCenters[s.id]>0?-.23:.23),.56,1.25,w*.36,.06,.21);
      if(s.layout==='lattice')for(let j=0;j<6;j++)box(bay,edge,w*.10+j*.075*w,1.53,1.20,.035,2.28,.045);
      if(s.layout==='cafe')box(bay,edge,w*.22,1.37,1.22,.047,1.9,.053);
      variedCover(bay,s,w);variedSign(bay,s,w);openPlaque(bay,doorCenters[s.id]*w+.25,1.21);
      if(s.id===7){for(let j=0;j<3;j++)r12Lantern(bay,s,-w*.33+j*.55,2.65,1.48,'wide');}
      else if(s.id!==4&&s.id!==5&&s.id!==11&&s.id!==13)r12Lantern(bay,s,w*.17,2.58,1.38,s.id%3===0?'box':'tall');
      variedProps(bay,s,w);
      streetAtmosR15.registerGion(bay,rec,s,doorCenters[s.id],w);
      const spillBay=group(r12Spill,rec.x,0,rec.z,rec.angle);floor(spillBay,mats.lightSpill,.12,.178,1.93,w*.69,1.72);
      records.push({rec,s});r12Stock.set(rec,{s,node:null});
    }
    finishGroup(r12Layer,false);finishGroup(r12Spill,false);r12Layer.visible=false;r12Spill.visible=false;
    state.shopTypeCount=new Set(records.map(r=>r.s.goods)).size;
    state.uniqueFacadeCount=new Set(records.map(r=>r.s.id)).size;
    state.signForms=new Set(records.map(r=>r.s.sign)).size;
    state.shopDescriptions=records.map(({rec,s})=>({x:rec.x,z:rec.z,name:s.name,type:s.goods,front:s.id,sign:s.sign,lighting:s.light,fixture:s.prop,noren:s.cover}));
    state.r12StaticMeshes=r12Layer.children.length;
    state.fixtureTypes=new Set(records.map(r=>r.s.prop)).size;
    state.coverTypes=new Set(records.map(r=>r.s.cover)).size;
    state.lightingTypes=new Set(records.map(r=>r.s.light)).size;
    // The old photo-backed layer has served as loading/error fallback.
    // Release its baked geometry and dedicated sign textures once R12
    // has been built successfully. Common stock/interior textures remain
    // because the route-life module also references them.
    for(const old of [streetLayer,spillLayer,...nearDisplays.values()])if(old){
      old.parent?.remove(old);old.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
    }
    nearDisplays.clear();streetLayer=spillLayer=null;
    for(const m of [signAtlas,clothAtlas])if(m){m.map?.dispose();m.dispose()}
    signAtlas=clothAtlas=null;
  }
  function updateVariedStreet(active,cam){
    if(!r12.ready)return false;
    buildVariedStreet();if(!r12Layer)return false;
    r12.active=!!(active&&cam&&cam.position.z<-87&&cam.position.z>-282);
    r12Layer.visible=r12.active;r12Spill.visible=r12.active&&mats.lightSpill.opacity>.01;
    if(streetLayer)streetLayer.visible=false;if(spillLayer)spillLayer.visible=false;
    for(const g of nearDisplays.values())g.visible=false;
    const nearest=r12.active?[...r12Stock].map(([rec,e])=>({rec,e,d:Math.hypot(rec.x-cam.position.x,rec.z-cam.position.z)})).filter(r=>r.d<22+(r.e.node?.visible?2:0)&&r.e.s.layout!=='lattice').sort((a,b)=>a.d-b.d).slice(0,qualityMode==='high'?4:2):[];
    const chosen=new Set(nearest.map(a=>a.rec));let budget=1;
    for(const [rec,e] of r12Stock){
      if(!e.node&&chosen.has(rec)&&budget>0){e.node=variedNearStock(rec,e.s);budget--;}
      if(e.node)e.node.visible=chosen.has(rec);
    }
    const now=typeof currentAtmos==='string'?currentAtmos:'day',dark=now==='dusk',sunset=now==='sunset';
    const life=streetAtmosR15.brightness();
    // Warm daylight interiors read as open without altering global exposure.
    const emi=.16+life*.62;
    for(const k of Object.keys(frontMats))frontMats[k].emissiveIntensity=emi*(k==='neutral'?.8:k==='honey'?1.08:1);
    r12Sign.emissiveIntensity=.055+life*.78;
    for(const k of ['coldLamp','amberLamp','paleLamp'])r12Palette[k].emissiveIntensity=.12+life*1.25;
    state.activeShops=state.litShops=r12.active?r12Stock.size:0;
    state.displayCases=r12.active?[...r12Stock.values()].filter(e=>e.s.layout!=='lattice'&&e.s.layout!=='cafe').length:0;
    state.interiorWindows=r12.active?[...r12Stock.values()].filter(e=>e.s.layout!=='lattice').length:0;
    state.solidDisplays=[...r12Stock.values()].filter(e=>e.node?.visible).length;
    state.lightPools=r12Spill.visible?r12Stock.size:0;
    state.windowCustomers=0; // R10/R11 actual animated clerks remain in gionCrowd.
    state.r12Active=r12.active;
    return true;
  }

  function update(active,cam){
    if(active){artLoad();if(!r12.ready)buildStreet();}
    if(!mats)return;
    const now=typeof currentAtmos==='string'?currentAtmos:'day';
    {
      weather=now;
      const night=now==='dusk',sunset=now==='sunset',rain=now==='rain';
      const level=streetAtmosR15.brightness();
      const em=.33+level*1.05;
      for(const m of [mats.backing,mats.interior])m.emissiveIntensity=em;
      for(const m of lanternMats)if(m)m.emissiveIntensity= .22+level*2.15;
      for(const m of [signAtlas,clothAtlas])if(m)m.emissiveIntensity= .12+level*.80;
      mats.warmBar.emissiveIntensity= .15+level*2.45;
      mats.lightSpill.opacity= Math.max(0,level-.06)*.72;if(r101OpenMat)r101OpenMat.emissiveIntensity=.25+level*.45;
    }
    if(updateVariedStreet(active,cam))return;
    if(!streetLayer)return;
    streetLayer.visible=!!(active&&cam&&cam.position.z<-87&&cam.position.z>-282);
    spillLayer.visible=streetLayer.visible&&mats.lightSpill.opacity>.01;
    const near=[];
    if(streetLayer.visible){
      for(const [rec,e] of entries){
        const d=Math.hypot(rec.x-cam.position.x,rec.z-cam.position.z);
        if(d<24+(nearDisplays.get(rec)?.visible?2:0))near.push({rec,e,d});
      }
      near.sort((a,b)=>a.d-b.d);
    }
    // Never put 16 full product cabinets on a mobile frame. Limit to
    // closest three in standard, four in high (same furniture silhouette).
    const chosen=new Set(near.slice(0,qualityMode==='high'?4:3).map(k=>k.rec));
    let buildBudget=1;
    for(const [rec,e] of entries){
      let g=nearDisplays.get(rec);
      if(buildBudget>0&&chosen.has(rec)&&!g&&state.ready){
        g=nearStock(rec,e);nearDisplays.set(rec,g);buildBudget--;
      }
      if(g)g.visible=chosen.has(rec);
    }
    state.solidDisplays=[...nearDisplays.values()].filter(g=>g.visible).length;
    state.windowCustomers=[...entries].filter(([r,e])=>e.customer&&nearDisplays.get(r)?.visible).length;
    state.lightPools=spillLayer.visible?entries.size:0;
    const shown=streetLayer.visible?entries.size:0;
    state.activeShops=state.litShops=state.displayCases=state.interiorWindows=shown;
  }
  return {register,decorate,update,state,preloadShared:artLoad,sharedStockMaterial:()=>mats?.backing,sharedInteriorMaterial:()=>mats?.interior,sharedFrontTexture:()=>frontTexture,sharedFrontTextureReady:()=>frontTexturePromise||Promise.resolve(frontTexture)};
})();
