'use strict';
// High-only Gion commercial street fixtures. Each of the eight retail
// categories uses its own stock and shop display. Original near GLB and
// photographic facade remain underneath as a fail-open fallback.
const gionShopLife=(()=>{
  const entries=new Map();
  const state={activeShops:0,litShops:0,displayCases:0,interiorWindows:0,ready:false,errors:0,solidDisplays:0,windowCustomers:0,lightPools:0};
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
        state.ready=success===2;weather='';renderer.shadowMap.needsUpdate=true;
      }).catch(e=>{state.errors++;console.warn('Gion display art fallback',name,e);});
    }
    load('merchant-display.webp',backing);
    load('shop-interior-life.webp',interior);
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
    // Additional window shopper cutout layered behind a physically
    // projecting counter and window frame. It is not animated 3D.
    const pm=gionCrowd.sharedPortraitMaterial?.();
    if(pm){
      const row=(id+1)%4,px=wx+(id%2?-.45:.45);
      atlasPlane(g,pm,px,1.33,1.228,.83,1.59,row*4,4,4);
      e.customer=true;
    }
    finishGroup(g,false);g.visible=false;return g;
  }
  function register(rec){registered.push(rec);}
  function decorate(){} // compatibility with the former near facade hook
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
  function update(active,cam){
    if(active){artLoad();buildStreet();}
    if(!mats||!streetLayer)return;
    const now=typeof currentAtmos==='string'?currentAtmos:'day';
    if(now!==weather){
      weather=now;
      const night=now==='dusk',sunset=now==='sunset',rain=now==='rain';
      const em=night?.83:sunset?.56:rain?.30:.27;
      for(const m of [mats.backing,mats.interior])m.emissiveIntensity=em;
      for(const m of lanternMats)if(m)m.emissiveIntensity=night?2:sunset?1.24:rain?.7:.35;
      for(const m of [signAtlas,clothAtlas])m.emissiveIntensity=night?.66:sunset?.34:.14;
      mats.warmBar.emissiveIntensity=night?2.1:sunset?1.23:.32;
      mats.lightSpill.opacity=night?.60:sunset?.36:rain?.18:0;
    }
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
      if(buildBudget>0&&chosen.has(rec)&&!g&&state.ready&&gionCrowd.sharedPortraitMaterial?.()){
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
  return {register,decorate,update,state,preloadShared:artLoad,sharedStockMaterial:()=>mats?.backing,sharedInteriorMaterial:()=>mats?.interior};
})();
