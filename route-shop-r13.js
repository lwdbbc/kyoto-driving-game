'use strict';
// R13: commercial variety outside the accepted Gion sample. Existing building
// coordinates, roof/foundation/side walls, original route and bridge remain.
// Photographic façade bays sit over their own existing ground story (not a
// roadway billboard); thin physical jambs, recessed door, wall fixture and
// low-profile merchandise details add depth. All zone geometry is baked by
// routeLife and hidden outside its three-zone budget.
const routeShopR13=(()=>{
  const state={settled:false,ready:false,errors:0,newTileCount:0,routeCount:0,
    assignedFacadeCount:0,assignedTileCount:0,assignedTypeCount:0,riverCount:0,riverReady:false,riverActive:false};
  const atlasSpecs={
    city:{url:'./assets/route/shopfronts-city-r13.webp?v=1',cols:4,rows:4},
    hill:{url:'./assets/route/shopfronts-hill-r13.webp?v=1',cols:2,rows:4},
    river:{url:'./assets/route/riverfronts-r13.webp?v=1',cols:4,rows:4},
    shared:{cols:4,rows:4}
  };
  const raw={
    city:[
      ['珈琲','coffee',0x594c40,'neutral','cup'],['パン','bakery',0xbc9b63,'honey','bread'],
      ['書房','books',0x6b685b,'neutral','books'],['花屋','florist',0x386259,'neutral','flowers'],
      ['着物','kimono',0x867467,'honey','fabric'],['麺処','ramen',0x354971,'warm','lantern'],
      ['和紙','paper',0x6f8f7d,'neutral','books'],['和菓子','wagashi',0xb3a78f,'honey','bread'],
      ['眼鏡','optical',0x2d3950,'neutral','glass'],['洋食','dining',0x9a5845,'warm','cup'],
      ['雑貨','design',0x949897,'neutral','boxes'],['音盤','records',0x865a4f,'warm','books'],
      ['惣菜','deli',0x485e4b,'honey','boxes'],['京焼','pottery',0xb5a38e,'neutral','ceramics'],
      ['旅具','travel',0x5f715c,'neutral','fabric'],['洋服','fashion',0x4e5359,'neutral','fabric']
    ],
    hill:[
      ['清水焼','pottery',0x614735,'honey','ceramics'],['漆器','lacquer',0x963f31,'warm','ceramics'],
      ['宇治茶','tea',0x526745,'honey','cup'],['染織','textile',0x394465,'neutral','fabric'],
      ['手打蕎麦','soba',0x49423d,'warm','lantern'],['京漬物','pickles',0x50654b,'honey','boxes'],
      ['香房','incense',0x5a436d,'warm','boxes'],['京菓子','wagashi',0x705e56,'honey','bread']
    ],
    shared:[
      ['茶寮','tea',0x385646,'warm','cup'],['和菓子','wagashi',0x9d473c,'warm','bread'],
      ['陶器','pottery',0x244668,'neutral','ceramics'],['染織','textile',0x294661,'neutral','fabric'],
      ['喫茶','coffee',0x655039,'honey','cup'],['古書','books',0x386b68,'neutral','books'],
      ['旅館','inn',0x514d47,'honey','plant'],['麺処','ramen',0xa33f2e,'warm','lantern'],
      ['花屋','florist',0x61795e,'neutral','flowers'],['地酒','sake',0x6d3c26,'honey','ceramics'],
      ['工芸','lacquer',0xa35d37,'warm','ceramics'],['パン','bakery',0xbd9f6e,'honey','bread'],
      ['和紙','paper',0x596775,'neutral','books'],['珈琲','cafe',0x375743,'warm','cup'],
      ['漬物','pickles',0x63744b,'honey','boxes'],['着物','kimono',0x96784b,'neutral','fabric']
    ]
  };
  const doorShared=[-.13,-.19,.18,-.10,.36,.03,-.07,-.15,.21,.31,.15,.32,.17,.33,.25,-.34];
  const rows=Object.entries(raw).flatMap(([source,items])=>items.map(([label,type,color,light,fixture],id)=>({
    source,id,label,type,color,light,fixture,door:source==='shared'?doorShared[id]:-.30,key:source+'-'+id
  })));
  const palette=[0x4b392d,0x6a4b37,0x242a2b,0x506059,0xb3a084,0x594e43,0x3f5160];
  const lightTint={neutral:0xebf1f3,honey:0xffe4c4,warm:0xffdbc2};
  const textures={},materials={},designs=new WeakMap(),decorated=new Set();
  const riverRecords=[];let riverLayer=null,started=false,signMat=null,signProfiles=[],lastAtmos='';
  const hash=rec=>{
    let h=(Math.round(rec.x*137)^Math.round(rec.z*83)^Math.round(rec.ry*1777))>>>0;
    h=(h^(h>>>16))*2246822519>>>0;return h^(h>>>13);
  };
  const mod=(n,m)=>((n%m)+m)%m;
  function registerRiver(x,z,w,h,dir){riverRecords.push({x,z,w,h,dir});state.riverCount=riverRecords.length;}
  function standard(map,light='neutral'){
    return new T.MeshStandardMaterial({color:0xffffff,map,emissiveMap:map,
      emissive:lightTint[light],emissiveIntensity:.065,roughness:.86,metalness:0,envMapIntensity:.09,side:T.DoubleSide});
  }
  function applyAtlas(key,map){
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    textures[key]=map;materials[key]={};
    for(const k of Object.keys(lightTint))materials[key][k]=standard(map,k);
  }
  function load(key){
    return new T.TextureLoader().loadAsync(atlasSpecs[key].url).then(t=>{applyAtlas(key,t);return true;})
      .catch(e=>{state.errors++;console.warn('R13 shop optional atlas',key,e);return false;});
  }
  // Distinct local identities: first use an unused tile; then maximize
  // same-source/ID separation across all previously assigned establishments.
  // R12 shared art references the identical loaded texture (no extra GL upload).
  function assign(shops){
    const uses=new Map();
    const order=[...shops].sort((a,b)=>a.hill-b.hill||a.x-b.x||a.z-b.z);
    for(const rec of order){
      let options=rows.filter(p=>textures[p.source]&&(rec.hill?(p.source==='hill'||p.source==='shared'):(p.source==='city'||p.source==='shared')));
      if(!options.length)options=rows.filter(p=>textures[p.source]);
      if(!options.length)continue;
      const seed=hash(rec),preferred=rec.hill?'hill':'city';
      const ranked=options.map((base,i)=>{
        const prev=uses.get(base.key)||[], sep=prev.length?Math.min(...prev.map(x=>Math.hypot(rec.x-x.x,rec.z-x.z))):500;
        return {base,score:sep-prev.length*26+(base.source===preferred?80:0)+mod(seed+i*237,29)*.21};
      }).sort((a,b)=>b.score-a.score);
      const base=ranked[0].base;
      if(!uses.has(base.key))uses.set(base.key,[]);uses.get(base.key).push(rec);
      const variation=mod(seed,7), fixtureColor=palette[mod(seed>>>3,7)];
      designs.set(rec,{...base,variation,fixtureColor,seed,signature:[base.key,variation,fixtureColor,(base.fixture==='books'||base.fixture==='boxes')?mod(seed,4):0].join('-')});
    }
    const list=shops.map(rec=>designs.get(rec)).filter(Boolean);
    state.routeCount=list.length;state.assignedFacadeCount=new Set(list.map(d=>d.signature)).size;
    state.assignedTileCount=new Set(list.map(d=>d.key)).size;state.assignedTypeCount=new Set(list.map(d=>d.type)).size;
    makeSigns(list);
  }
  function makeSigns(list){
    // Shared small sign atlas. Each existing address has a distinct palette,
    // typography style and category plaque, without loading a texture per shop.
    signProfiles=list;const cols=8,rowsN=Math.ceil(list.length/cols)||1;
    const tex=texture(canvas(1024,Math.pow(2,Math.ceil(Math.log2(rowsN*128))),(a,w,h)=>{
      for(const [i,d] of list.entries()){
        d.signID=i;d.signRows=h/128;
        const x=i%cols*128,y=Math.floor(i/cols)*128,hex='#'+d.color.toString(16).padStart(6,'0');
        a.fillStyle=hex;a.fillRect(x,y,128,128);
        const light=d.variation%3===0;const ink=light?'#f7ead2':'#fff2d0';
        const gr=a.createLinearGradient(x,y,x,y+128);gr.addColorStop(0,'rgba(255,255,255,.13)');gr.addColorStop(1,'rgba(4,7,5,.28)');
        a.fillStyle=gr;a.fillRect(x,y,128,128);
        a.strokeStyle=light?'#d9be89':'rgba(255,236,204,.64)';a.lineWidth=2;a.strokeRect(x+5,y+5,118,118);
        a.textAlign='center';a.textBaseline='middle';a.fillStyle=ink;
        const text=[...d.label],font=Math.min(43,Math.floor(106/Math.max(1,text.length)));
        a.font='bold '+font+'px '+(d.source==='city'&&d.variation%2?'sans-serif':'serif');
        text.forEach((c,j)=>a.fillText(c,x+64,y+(j+.65)*113/text.length));
      }
    }));
    signMat=standard(tex,'warm');
  }
  function start(shops){
    if(started||!context)return;started=true;
    const shared=gionShopLife.sharedFrontTextureReady?.()??Promise.resolve(gionShopLife.sharedFrontTexture?.());
    Promise.all([load('city'),load('hill'),load('river'),shared]).then(results=>{
      try{
        // R12 uses its own original atlas. No material or texture property
        // is modified here. Its public read-only getter only exposes the map.
        const old=results[3];
        if(old){textures.shared=old;materials.shared={};for(const k of Object.keys(lightTint))materials.shared[k]=standard(old,k);}
        state.newTileCount=(textures.city?16:0)+(textures.hill?8:0)+(textures.river?10:0);
        assign(shops);state.ready=state.routeCount>0;
        if(textures.river)buildRiver();
      }catch(e){state.errors++;state.ready=false;console.warn('R13 shop optional setup',e);}
      finally{state.settled=true;renderer.shadowMap.needsUpdate=true;}
    });
  }
  function patch(g,mat,spec,id,u0,u1,v0,v1,x0,x1,y0,y1,z){
    const m=grid(g,mat,1,1,(u,v)=>[x0+(x1-x0)*u,y0+(y1-y0)*v,z]);
    const uv=m.geometry.attributes.uv,col=id%spec.cols,row=Math.floor(id/spec.cols);
    for(let i=0;i<uv.count;i++){
      const u=u0+(u1-u0)*uv.getX(i),v=v0+(v1-v0)*uv.getY(i);
      uv.setXY(i,(col+.007+.986*u)/spec.cols,(spec.rows-1-row+.007+.986*v)/spec.rows);
    }
    uv.needsUpdate=true;return m;
  }
  function sign(g,d,x,y,z,w,h,ry=0){
    if(!signMat||d.signID===undefined)return;
    const b=group(g,x,y,z,ry),geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,(d.signID%8+.015+.97*uv.getX(j))/8,(d.signRows-1-Math.floor(d.signID/8)+.015+.97*uv.getY(j))/d.signRows);
    mesh(b,geo,signMat,0,0,.012);uv.needsUpdate=true;
  }
  const colors={cream:0xe6d3ab,brick:0x9a3e35,ink:0x35494f,green:0x557455,blue:0x54718b,ochre:0xb98852};
  function goods(b,d,x,y,z,hill){
    // All goods remain shallow at the building, not in the 1.14m
    // hillside sidewalk. No new ground-level prop across a main door.
    const col=d.fixtureColor, k=hill?.78:1;
    switch(d.fixture){
      case 'ceramics':
        box(b,col,x,y,z,.88*k,.046,.12);
        for(let i=-1;i<=1;i++) {
          rod(b,i===0?colors.blue:colors.cream,[x+i*.26*k,y+.03,z+.06],[x+i*.26*k,y+.23*k,z+.06],.09*k,.07*k,7);
          oval(b,i===0?colors.cream:colors.ochre,x+i*.26*k,y+.21*k,z+.06,.10*k,.049*k,.09*k,0,0,6);
        }
        break;
      case 'flowers':case 'plant':
        for(let i=-1;i<=1;i++){
          const off=x+i*.19*k;
          rod(b,colors.ochre,[off,y,z],[off,y+.12*k,z],.062*k,.09*k,6);
          rod(b,colors.green,[off,y+.11*k,z],[off+.03,y+.34*k,z],.009,.007,4);
          oval(b,i%2?0xc6899b:0xe9c877,off,y+.35*k,z,.075*k,.09*k,.06,0,0,6);
          oval(b,colors.green,off+.04,y+.23*k,z,.11*k,.065*k,.054,0,-.26,6);
        }
        break;
      case 'fabric':
        box(b,col,x,y,z,.85*k,.08,.12);
        for(let i=-2;i<=2;i++)box(b,[colors.blue,colors.cream,colors.brick,colors.green,colors.ochre][i+2],x+i*.15*k,y+.12*k,z+.07,.13*k,.11*k,.12);
        break;
      case 'books':case 'boxes':
        box(b,col,x,y,z,.87*k,.05,.12);
        for(let i=-2;i<=2;i++)box(b,[colors.ochre,colors.blue,colors.cream,colors.green,colors.brick][i+2],x+i*.14*k,y+.13*k,z+.04,.115*k,(.13+mod(d.seed+i,4)*.045)*k,.10,0,0,i*.05);
        break;
      case 'bread':case 'cup':case 'glass':
        box(b,col,x,y,z,.88*k,.05,.12);
        for(let i=-1;i<=1;i++)oval(b,d.fixture==='bread'?0xd5a16e:colors.cream,x+i*.25*k,y+.10*k,z+.05,.105*k,.065*k,.065,0,0,6);
        break;
      case 'lantern':
        rod(b,col,[x,y+.33,z],[x,y+.14,z],.011,.011,5);
        oval(b,0xcf6e40,x,y,z,.12*k,.17*k,.075,0,0,7);
        break;
    }
  }
  function decorate(b,rec){
    const d=designs.get(rec);if(!state.ready||!d||!materials[d.source])return false;
    const w=rec.w-.15,h=3.05,baseY=.17,depth=rec.hill?.47:.77;
    // The existing ground-floor doorway is -0.215w, and our fresh
    // texture doors all occupy left quarter. Recess the matching display
    // door zone; keep jambs thin; retain existing eaves/awning overhead.
    const a=Math.max(.025,d.door+.35),c=Math.min(.975,d.door+.65);
    const mat=materials[d.source][d.light],spec=atlasSpecs[d.source];
    for(const [u0,u1,off] of [[0,a,0],[a,c,-.055],[c,1,.012]])
      patch(b,mat,spec,d.id,u0,u1,0,1,(u0-.5)*w,(u1-.5)*w,baseY,baseY+h,depth+off);
    const frame=palette[d.variation];
    for(const q of [-1,1])box(b,frame,q*(w*.5-.028),baseY+h*.5,depth+.015,.065,h,.09);
    for(const u of [a,c])box(b,frame,(u-.5)*w,baseY+h*.5,depth+.012,.044,h-.055,.07);
    box(b,frame,0,baseY+.027,depth+.025,w,.054,.105);
    box(b,frame,0,baseY+h-.03,depth+.025,w,.065,.11);
    // Hide the old 0.51×1.82m projecting category plate in its original
    // location on the narrow hillside; other cities get mixed sign forms.
    if(rec.hill){
      box(b,d.color,w*.42,2.09,.727,.57,1.84,.055);sign(b,d,w*.42,2.09,.765,.53,1.71);
    }else if(d.variation%3===0){
      box(b,d.color,w*.42,2.21,.83,.52,1.62,.075);sign(b,d,w*.42,2.21,.879,.48,1.52);
    }else if(d.variation%3===1){
      box(b,frame,w*.38,2.47,.85,.56,.61,.08);sign(b,d,w*.38,2.47,.902,.50,.55);
    }else{
      box(b,d.color,w*.40,2.36,.83,.50,.50,.08);sign(b,d,w*.40,2.36,.882,.44,.45);
    }
    const display=(d.door>0?-.22:.18)*w;
    // A modest real display detail hugs the wall (never a platform on the
    // sidewalk), and is removed visually with the zone at distance.
    goods(b,d,display,d.fixture==='lantern'?2.36:.63,depth+.055,rec.hill);
    streetAtmosR15.registerRoute(b,rec,d,depth,w);
    decorated.add(rec);return true;
  }
  function buildRiver(){
    if(riverLayer||!textures.river)return;
    riverLayer=group(scene);riverLayer.name='route-r13-ten-riverside-existing-venues';
    for(const [id,r] of riverRecords.entries()){
      const b=group(riverLayer,r.x,-.30,r.z+r.dir*2.714,r.dir>0?0:PI);
      const w=r.w-.04,h=r.h-.03;
      streetAtmosR15.registerRiver(r);
      patch(b,materials.river[id%3===0?'neutral':id%3===1?'honey':'warm'],atlasSpecs.river,id,0,1,0,1,-w/2,w/2,0,h,0);
      // Existing building shell, balcony, deck/rail, eaves remain in place;
      // a narrower physical edge helps differentiated timber/plaster read.
      const edge=palette[id%palette.length];
      for(const s of [-1,1])box(b,edge,s*(w*.5-.025),h*.5,.012,.075,h,.045);
    }
    bake(riverLayer);for(const m of riverLayer.children){m.castShadow=false;m.receiveShadow=true;}
    riverLayer.visible=false;state.riverReady=true;
  }
  function update(atmos,cam,mode){
    {
      lastAtmos=atmos;
      const value=.055+streetAtmosR15.brightness()*.28;
      for(const [name,m] of Object.entries(materials))for(const [k,x] of Object.entries(m))x.emissiveIntensity=value*(name==='river'?1.8:1)*(k==='neutral'?.8:k==='honey'?1.08:1);
      if(signMat)signMat.emissiveIntensity=value*.8;
    }
    if(riverLayer){
      const active=mode!=='eco'&&(!cam||Math.abs(cam.position.x)<105&&cam.position.z>-190&&cam.position.z<15);
      riverLayer.visible=active;state.riverActive=active;
    }
  }
  function summarize(records){
    const list=records.filter(r=>decorated.has(r)).map(r=>designs.get(r)).filter(Boolean);
    return {routeUniqueFacades:new Set(list.map(d=>d.signature)).size,routeFacadeTiles:new Set(list.map(d=>d.key)).size,
       routeShopTypes:new Set(list.map(d=>d.type)).size,routeFixtureTypes:new Set(list.map(d=>d.fixture)).size,
       routeShopArtReady:state.ready,routeNewTiles:state.newTileCount,routeRiverVenues:state.riverActive?riverRecords.length:0};
  }
  return {state,start,registerRiver,decorate,update,summarize,audioStores:()=>[...decorated].map(r=>({x:r.x,z:r.z,type:designs.get(r)?.type}))};
})();
