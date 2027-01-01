'use strict';
// R14: localized coachwork finishing, real cabin geometry, fleet liveries,
// bounded service-stop animation. No network assets, no extra road vehicles.
const trafficR14=(()=>{
  const masks=new Map(), occupants=new Map();
  const profiles={
    lead:[{name:'珍珠银行政轿车',color:0xd9d6cb,plate:'京都 330  は  31-28',shape:0}],
    opposite:[{name:'铜棕跨界旅行车',color:0xb76f43,plate:'京都 302  ひ  21-93',shape:1},{name:'深蓝轿车',color:0x315d92,plate:'京都 301  さ  48-16',shape:0},{name:'苔绿旅行车',color:0x58716b,plate:'京都 305  そ  67-42',shape:.55},{name:'酒红跨界车',color:0x7e343c,plate:'京都 303  む  19-65',shape:.68},{name:'银灰旅行轿车',color:0xb4bcc3,plate:'京都 308  え  75-20',shape:.30}],
    taxi:[{name:'黑色营业出租车',color:0x25292d,plate:'京都 500  あ  10-28',shape:0},{name:'米金出租车',color:0xc6ae78,plate:'京都 500  い  63-15',shape:0},{name:'午夜蓝出租车',color:0x243e51,plate:'京都 500  ふ  80-39',shape:0}],
    bus:[{name:'绿白市营巴士',color:0x297b55,plate:'京都 200  か  20-71',shape:0},{name:'深蓝市营巴士',color:0x375c84,plate:'京都 200  き  46-32',shape:0},{name:'红褐市营巴士',color:0x884d43,plate:'京都 200  く  18-67',shape:0}],
    truck:[{name:'象牙白轻货车',color:0xe4ded1,plate:'京都 480  つ  12-84',shape:0},{name:'浅蓝轻货车',color:0x83a9b8,plate:'京都 480  て  72-03',shape:0},{name:'沙色轻货车',color:0xb7a37e,plate:'京都 480  め  53-91',shape:0},{name:'青灰轻货车',color:0x90a89a,plate:'京都 480  や  84-26',shape:0}],
  };
  const glassUV={
    lead:[[[167,238],[247,235],[290,253],[298,390],[267,401],[173,402],[161,372],[158,282]],[[220,443],[269,438],[351,444],[355,488],[300,486]],[[373,434],[532,436],[550,458],[527,476],[459,489],[374,490]],[[733,269],[762,250],[774,267],[771,518],[751,548],[732,519],[724,477],[720,421],[730,384]],[[734,755],[862,769],[880,939],[746,965],[733,930]]],
    opposite:[[[224,245],[347,246],[496,255],[509,274],[494,291],[441,306],[361,309],[290,305],[247,288]],[[146,330],[253,321],[268,494],[241,515],[148,525]],[[500,322],[603,321],[614,462],[599,490],[501,502]],[[710,244],[744,233],[750,509],[720,519],[694,486],[691,396],[692,306]]],
    taxi:[[[111,165],[226,162],[243,349],[109,343],[100,263]],[[550,166],[668,158],[683,349],[549,362]],[[285,484],[415,482],[590,482],[596,498],[566,526],[504,543],[419,542],[348,524]],[[204,690],[361,689],[528,681],[504,708],[463,733],[401,745],[288,739],[239,721]],[[799,526],[978,524],[987,689],[812,697]]],
    bus:[[[28,593],[117,591],[118,675],[26,675]],[[128,592],[214,592],[212,675],[128,675]],[[225,591],[331,591],[330,675],[224,675]],[[350,592],[379,590],[379,676],[348,676]],[[394,592],[422,592],[423,675],[394,675]],[[445,600],[492,598],[493,674],[444,674]],[[507,600],[606,594],[607,675],[506,675]],[[623,597],[660,594],[658,674],[623,674]],[[668,595],[697,595],[698,673],[668,673]],[[730,609],[834,609],[834,687],[733,689]],[[845,604],[915,599],[920,687],[845,687]],[[19,851],[97,851],[97,944],[19,944]],[[111,852],[193,852],[194,942],[111,942]],[[206,851],[280,851],[280,945],[206,944]],[[301,851],[367,851],[367,943],[301,943]],[[382,851],[477,851],[477,943],[382,943]],[[493,851],[590,851],[590,942],[493,942]],[[604,851],[690,851],[690,943],[604,943]],[[721,797],[925,797],[925,901],[721,901]]],
    truck:[[[253,224],[409,219],[442,232],[434,317],[264,323],[250,310]],[[345,414],[467,419],[474,478],[450,485],[380,480],[353,450]],[[56,526],[184,507],[195,517],[149,578],[62,586]]],
  };
  function mask(kind){
    if(masks.has(kind))return masks.get(kind);
    const cv=canvas(512,512,(a)=>{
      a.scale(.5,.5);a.fillStyle='#000';a.fillRect(0,0,1024,1024);
      a.fillStyle='#f00';for(const poly of glassUV[kind]||[]){a.beginPath();poly.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));a.closePath();a.fill();}
      if(kind==='bus'){a.globalCompositeOperation='lighter';a.fillStyle='#0f0';a.fillRect(345,511,83,189);}
    });
    const t=new T.CanvasTexture(cv);t.flipY=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;masks.set(kind,t);return t;
  }
  function pickProfile(kind,serial){return profiles[kind][Math.max(0,serial||0)%profiles[kind].length];}
  function uniforms(kind){
    const p=pickProfile(kind,0);
    return {r14Mask:{value:mask(kind)},r14Color:{value:new T.Color(p.color)},r14Near:{value:0},r14Door:{value:0}};
  }
  // Atlas-space masks preserve chrome/door frames and lamps. The cut-outs
  // are real openings through the opaque shell; only the glass pass blends.
  function install(mat,kind,u,overlay=false){
    const prior=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey.bind(mat);
    mat.onBeforeCompile=shader=>{
      prior(shader);Object.assign(shader.uniforms,u);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform sampler2D r14Mask;uniform vec3 r14Color;uniform float r14Near;uniform float r14Door;
      `).replace('#include <map_fragment>',`#include <map_fragment>
        vec3 maskR14=texture2D(r14Mask,vMapUv).rgb;
        float glassR14=maskR14.r;
        // Guard UV islands at actual cabin height, not the undertray.
        glassR14*=step(${kind==='bus'?'.99':kind==='truck'?'.99':'.88'},trafficP.y);
        ${overlay?`if(glassR14<.5||r14Near<.5||maskR14.g>.5&&r14Door>.5)discard;
          diffuseColor.rgb=vec3(.11,.18,.23); diffuseColor.a=.50;`:`if(r14Near>.5&&glassR14>.5)discard;
          if(maskR14.g>.5&&r14Door>.5)discard;
          vec3 cR14=diffuseColor.rgb;
          float lumR14=dot(cR14,vec3(.2126,.7152,.0722));
          float paintR14=0.;
          ${kind==='opposite'?`paintR14=smoothstep(.027,.08,cR14.b-max(cR14.r,cR14.g));`:kind==='bus'?`paintR14=smoothstep(.022,.09,cR14.g-max(cR14.r,cR14.b));`:kind==='taxi'?`paintR14=(1.-smoothstep(.09,.26,lumR14))*smoothstep(.38,.58,trafficP.y)*smoothstep(.80,.93,abs(trafficP.x))*(1.-smoothstep(1.8,2.05,abs(trafficP.z)));`:`paintR14=smoothstep(.26,.52,lumR14)*smoothstep(.30,.55,trafficP.y)*(1.-smoothstep(${kind==='truck'?'1.50':'2.10'},${kind==='truck'?'1.68':'2.37'},abs(trafficP.z)));`}
          paintR14*=1.-glassR14;
          vec3 dyedR14=r14Color*clamp(${kind==='opposite'?'lumR14*4.2':kind==='taxi'?'lumR14*7.0':kind==='bus'?'lumR14*2.7':'lumR14*1.4'},.23,1.25);
          diffuseColor.rgb=mix(cR14,dyedR14,paintR14*.94);
        `}
      `);
      if(overlay)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a *= .64 + .36*pow(1.0-abs(dot(normalize(vViewPosition),normal)),2.0);\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey=()=>key()+'-r14-'+kind+(overlay?'-glass':'-body');
    mat.needsUpdate=true;
  }
  function glazingGeometry(source,kind){
    const uv=source.attributes.uv,pos=source.attributes.position;
    const boxes=(glassUV[kind]||[]).map(poly=>[Math.min(...poly.map(p=>p[0]))/1024,Math.min(...poly.map(p=>p[1]))/1024,Math.max(...poly.map(p=>p[0]))/1024,Math.max(...poly.map(p=>p[1]))/1024]);
    const indices=source.index?.array||Array.from({length:pos.count},(_,i)=>i),keep=[];
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      if(Math.max(pos.getY(a),pos.getY(b),pos.getY(c))<(kind==='bus'||kind==='truck'?.99:.88))continue;
      const x0=Math.min(uv.getX(a),uv.getX(b),uv.getX(c)),x1=Math.max(uv.getX(a),uv.getX(b),uv.getX(c));
      const y0=Math.min(uv.getY(a),uv.getY(b),uv.getY(c)),y1=Math.max(uv.getY(a),uv.getY(b),uv.getY(c));
      if(boxes.some(([l,t,r,d])=>x1>=l&&r>=x0&&y1>=t&&d>=y0))keep.push(a,b,c);
    }
    const g=new T.BufferGeometry();for(const [k,v] of Object.entries(source.attributes))g.setAttribute(k,v);
    g.setIndex(keep);return g;
  }
  function geometryVariant(mesh,shape){
    if(!mesh.userData.r14Base){mesh.geometry=mesh.geometry.clone();mesh.userData.r14Base=mesh.geometry.attributes.position.array.slice();}
    const arr=mesh.geometry.attributes.position,base=mesh.userData.r14Base;
    for(let i=0;i<arr.count;i++){
      const x=base[i*3],y=base[i*3+1],z=base[i*3+2];
      const cabin=sat((y-.87)/.53),rear=sat((z+.18)/1.36);
      const lift=shape*(.29*cabin+.07*rear*cabin+ .12*sat((y-.68)/.55)*sat((z+.4)/2.4));
      arr.setXYZ(i,x*(1+shape*.045*cabin),y+lift,z+shape*.31*rear*cabin*(1-sat((z-1.55)/.91)));
    }
    arr.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox();
  }
  function plates(rec,g){
    const c=rec.c,base=c.kei?'#f5cc31':c.commercial?'#145638':'#f6f4e7',fg=c.kei?'#252a24':c.commercial?'#fff8e7':'#215137';
    const cv=canvas(384,168),map=texture(cv),mat=unlit(0xffffff,{map,toneMapped:false});
    const h=rec.kind==='bus'?.20:.166;plane(g,mat,0,c.plateY,c.fp-.027,c.plateW,h,PI);plane(g,mat,0,c.plateY,c.rp+.027,c.plateW,h);
    rec.plateMat=map;rec.plateCanvas=cv;rec.platePalette=[base,fg];
    drawPlate(rec,pickProfile(rec.kind,0));
  }
  function drawPlate(rec,p){
    const a=rec.plateCanvas.getContext('2d'),[bg,fg]=rec.platePalette,parts=p.plate.split('  ');
    a.fillStyle=bg;a.fillRect(0,0,384,168);a.strokeStyle=fg;a.lineWidth=4;a.strokeRect(7,7,370,154);
    a.fillStyle=fg;a.textAlign='center';a.textBaseline='middle';a.font='bold 31px sans-serif';a.fillText(parts[0],192,37);a.font='bold 71px sans-serif';a.fillText(parts.slice(1).join(' '),192,111,346);
    for(const x of [28,356]){a.fillStyle='#8f9990';a.beginPath();a.arc(x,18,6,0,tau);a.fill();a.fillStyle='#c6c9bc';a.fillRect(x-3,17,6,2);}
    rec.plateMat.needsUpdate=true;
  }
  function applyProfile(rec,serial){
    const p=pickProfile(rec.kind,serial);if(rec.profile===p)return;
    rec.profile=p;rec.r14u.r14Color.value.setHex(p.color);
    drawPlate(rec,p);
    if(rec.kind==='opposite'){
      for(const m of rec.sourceMeshes)geometryVariant(m,p.shape);
      // Genuine raised roof rails for crossover/estate silhouette.
      rec.roofRails.visible=p.shape>.1;rec.roofRails.position.y=(p.shape-1)*.35;
    }
    if(rec.cabin){rec.cabin.group.scale.y=1+p.shape*.14;rec.cabin.group.position.y=p.shape*.11;}
  }
  function actor(g,x,y,z,shirt,hair,skin,driver=false,cap=false){
    const p=group(g,x,y,z);
    oval(p,shirt,0,-.17,.01,.164,.225,.102,-.075,0,12);
    rod(p,skin,[0,.015,0],[0,.079,0],.048,.041,8);
    oval(p,skin,0,.122,-.012,.083,.115,.086,0,0,14);
    oval(p,hair,0,.172,.024,.091,.071,.092,-.08,0,12);
    oval(p,hair,0,.098,.054,.087,.097,.048,0,0,10);
    oval(p,skin,0,.109,-.092,.016,.024,.018,0,0,8);
    for(const d of [-1,1]){
      oval(p,skin,d*.079,.112,-.007,.012,.021,.015,0,0,8);
      oval(p,0x352b27,d*.031,.132,-.088,.007,.006,.004,0,0,8);
      rod(p,0xe9ddc6,[d*.045,-.002,-.071],[0,-.060,-.088],.011,.008,6);
      rod(p,shirt,[d*.145,-.09,0],[d*.14,-.21,-.1],.05,.04,8);
      rod(p,skin,[d*.14,-.21,-.1],[d*(driver?.13:.09),driver?-.17:-.31,driver?-.24:-.07],.032,.026,8);
      oval(p,skin,d*(driver?.13:.09),driver?-.17:-.31,driver?-.24:-.07,.031,.028,.039,0,0,8);
    }
    if(cap){oval(p,0x202e3d,0,.208,.005,.097,.034,.097,0,0,12);oval(p,0x202e3d,0,.187,-.079,.083,.011,.064,0,0,10);}
    return p;
  }
  function seat(g,x,y,z,mat=0x3e4650){
    oval(g,mat,x,y,z,.205,.072,.205,0,0,12);
    oval(g,mat,x,y+.24,z+.18,.205,.29,.066,-.11,0,12);
    oval(g,mat,x,y+.50,z+.19,.117,.10,.053,0,0,12);
  }
  function cabin(rec,g){
    let occupantCount=0;const add=(...args)=>{occupantCount++;return actor(...args);};
    const p=group(g),bus=rec.kind==='bus',truck=rec.kind==='truck',taxi=rec.kind==='taxi';
    const y=bus?1.05:truck?.84:.72,z=bus?-2.94:truck?-1.06:-.21,x=bus?.62:truck?.32:.36;
    box(p,0x3a3e40,0,bus?.42:.48,bus?0:truck?-1.0:.1,bus?2.1:truck?1.28:1.45,.075,bus?6.8:truck?.91:2.2);
    box(p,0x282e34,0,bus?1.02:truck?1.00:.87,bus?-3.24:truck?-1.43:-.78,bus?1.87:truck?1.23:1.46,.16,bus?.52:.32);
    const driverY=bus?1.61:truck?1.17:1.10;
    const shirt=bus?0x354f72:taxi?0xe9e3d6:truck?0x4a7061:rec.kind==='opposite'?0xab7550:0x536f87;
    seat(p,x,y,z+.12); add(p,x,driverY,z,shirt,0x292322,0xd6aa82,true,bus||taxi);
    ring(p,0x252525,x,driverY-.17,z-.23,bus?.19:.14,.018, -.24,0,24);
    if(!truck){
      if(!bus&&!taxi){seat(p,-x,y,z+.12);add(p,-x,driverY-.035,z+.055,0xb3a3bb,0x332a27,0xe5b89b,false);}
      if(bus){for(let zz of [-2.0,-1.02,.94,1.95,2.94])for(const xx of [-.70,.70]){
        if(xx<0&&Math.abs(zz+.1)<1.6)continue;
        seat(p,xx,.90,zz,0x477268);
        if((Math.round((zz+3)*10)+Math.round(xx*10))%3!==0)add(p,xx,1.49,zz,[0xbc885d,0x8b868c,0x5b8198,0xd6c2a1][Math.abs(Math.round(zz*10))%4],0x342c27,0xe1b38c);
      }for(const zz of [-2.4,1.2,2.7])rod(p,0xc2bd9c,[0,.50,zz],[0,2.25,zz],.022,.022,8);
        for(const xx of [-.51,.51])rod(p,0xc2bd9c,[xx,2.22,-2.4],[xx,2.22,3.0],.019,.019,8);
        box(p,unlit(0xffeed1),0,2.35,.0,.19,.016,5.8);
      }else{for(const xx of [-.36,.36])seat(p,xx,y,.91);add(p,taxi?-.35:.36,driverY-.03,.91,taxi?0x6b918a:0xc7a675,0x483829,0xdfb28e);}
    }
    bake(p);p.visible=false;
    return {group:p,count:occupantCount};
  }
  function rails(rec,g){
    const p=group(g);
    for(const d of [-1,1]){
      rod(p,0x292e31,[d*.55,1.85,-.2],[d*.55,1.85,1.26],.023,.023,10);
      for(const z of [-.14,1.16])box(p,0x24282c,d*.55,1.80,z,.037,.09,.12);
    }
    bake(p);p.visible=false;return p;
  }
  function busDoor(g){
    const doors=[];
    for(const d of [-1,1]){
      const p=group(g,-1.139,1.30,-.105+d*.263);
      box(p,0x28312f,0,0,0,.043,1.77,.52);
      box(p,0x335143,-.027,-.50,0,.014,.73,.48);
      box(p,0x4d666b,-.029,.35,0,.016,.87,.43);
      rod(p,0xe1b74c,[-.037,-.32,d*.20],[-.037,.24,d*.20],.018,.018,8);
      bake(p);p.visible=false;doors.push(p);
    }
    const steps=group(g,-.82,.0,-.1);
    for(let i=0;i<3;i++){box(steps,0x42494a,-.26+i*.22,.22+i*.11,0,.25,.12,.86);box(steps,0xeac14d,-.37+i*.22,.28+i*.11,0,.018,.013,.86);}
    bake(steps);steps.visible=false;
    return {doors,steps};
  }
  let stopSign=null,serviceActors=null;
  const serviceStatus={waiting:0,boarding:0,alighting:0,departed:0,serial:0};
  function serviceVisual(c,rec,time,near){
    if(!rec.door)return;
    const open=c?.doorOpen||0,show=!!(near&&open>.006);
    rec.r14u.r14Door.value=show?1:0;
    rec.door.steps.visible=show;
    rec.door.doors.forEach((p,i)=>{const d=i?1:-1;p.visible=show;p.position.z=-.105+d*(.263+open*.53);p.position.x=-1.139-open*.045;});
  }
  function servicePeople(c,p,doorReady){
    if(!c||!p)return;
    const near=Math.hypot(p.x-5.5,p.s-171)<75;
    if(!near&&!serviceActors)return;
    if(!stopSign){
      stopSign=busStop(scene,5.38,-168.35,PI,'四条河原町');
      // Painted service bay and yellow boarding marker, aligned to
      // the actual left curb; do not modify any driveable boundaries.
      const marking=group(stopSign);
      plane(marking,label('バスのりば','#eee6cb','#35584a',256,96,44,'sans-serif'),0,1.25,.04,.38,.18);
      bake(stopSign);
      floor(scene,0xe5c15a,5.42,.172,-170.9,.42,1.18);
      for(let i=0;i<4;i++)floor(scene,0xe8d9b4,4.45,.021,-166.8-i*2.2,.14,1.40);
    }
    if(near&&!serviceActors){
      serviceActors=[
        dressMan(scene,0xa06a43,0x404c58,1),
        dressMan(scene,0x506c82,0x766858,2),
        dressMan(scene,0xe0c5a1,0x3f4d57,3)
      ];
      serviceActors.forEach((m,i)=>m.root.scale.setScalar([.98,.94,1.035][i]));
    }
    if(!serviceActors)return;
    Object.assign(serviceStatus,{waiting:0,boarding:0,alighting:0,departed:0,serial:c.serial||0});
    const t=c.dwell||0,departed=c.serviceDone,
      elapsed=t+(departed?max(0,p.time-(c.serviceDepartTime??p.time)):0);
    const active=near&&!c.pending;
    const doorX=(c.serviceAtX||3.24)+1.14,doorZ=-(departed?171:c.s)+.105;
    const [out,...queue]=serviceActors;
    // Alighting rider traverses the door threshold then walks away along
    // the pavement. Boarding passengers wait on separate curb positions
    // until the exit has cleared. No spawn/disappear in open street.
    let off=ease((t-1.4)/2.5);
    let walkAway=max(0,elapsed-3.9);
    out.root.visible=active&&(doorReady||departed)&&t>=1.4&&walkAway<13;
    if(out.root.visible){
      out.root.position.set(mix(doorX-.23,5.73,off),mix(.45,.16,off),doorZ+min(12,walkAway*.94));
      out.root.rotation.y=off<.98?-PI/2:PI;
      out.walk(p.time*5.4,.82);serviceStatus[off<.98?'alighting':'departed']++;
    }
    queue.forEach((m,i)=>{
      const begin=4.1+i*2.8,finish=begin+2.55;
      const f=doorReady?ease((t-begin)/(finish-begin)):0;
      m.root.visible=active&&!departed&&f<.999;
      if(!m.root.visible)return;
      const waitingX=5.69+i*.42, waitingZ=-172.15-i*.85;
      const approach=ease((t-begin)/1.5);
      // Approach along sidewalk first; then step through the actual door.
      m.root.position.set(mix(waitingX,doorX-.20,f),mix(.16,.45,ease((f-.28)/.72)),mix(waitingZ,doorZ,approach));
      m.root.rotation.y=f>.1?PI/2:Math.atan2(-(doorX-waitingX),-(doorZ-waitingZ));
      const moving=f>.001&&f<.999;m.walk(p.time*5.2,moving?.78:0);
      if(!moving&&m.head)m.head.rotation.y=.26*sin(p.time*.65+i);
      serviceStatus[moving?'boarding':'waiting']++;
    });
  }
  function sync(rec,serial,near,c,time){
    applyProfile(rec,serial);
    rec.r14u.r14Near.value=near?1:0;
    rec.glazing.forEach(o=>o.visible=near);
    rec.cabin.group.visible=near;
    if(rec.door)serviceVisual(c,rec,time,near);
  }
  return {profiles,uniforms,install,glazingGeometry,plates,applyProfile,cabin,rails,busDoor,sync,servicePeople,serviceStatus,activePeople:()=> (serviceActors||[]).filter(m=>m.root.visible).map(m=>m.root)};
})();
