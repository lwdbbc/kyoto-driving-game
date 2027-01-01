'use strict';
// R95 landscape-only. Small mipmapped world-space tiles and pre-placed
// low-poly rural silhouettes. No traffic actors, collisions or route edits.
const r95Scenery=(()=>{
 const stats={sectors:0,shown:0,blending:0,builds:0,maxBuildMs:0,assets:0,errors:0};
 const hash=(x,y=0)=>{let n=Math.sin(x*127.1+y*311.7)*43758.5453123;return n-Math.floor(n);};
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const fract=x=>x-Math.floor(x);
 const noiseGrids=new Map();
 const noise=(x,y,n)=>{let X=Math.floor(x),Y=Math.floor(y),u=smooth(fract(x)),v=smooth(fract(y));let grid=noiseGrids.get(n);if(!grid){grid=new Float32Array(n*n);for(let yy=0;yy<n;yy++)for(let xx=0;xx<n;xx++)grid[yy*n+xx]=hash(xx,yy);noiseGrids.set(n,grid);}const h=(a,b)=>grid[((b%n)+n)%n*n+((a%n)+n)%n];
  return (h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v;};
 const maps=new Map();let tick=0;let walls=null,roof=null,baseMat=null,forestMat=null,centralMat=null,ground=null,queue=[],parts=[],lastSeason='';
 function tile(kind){
  if(maps.has(kind))return maps.get(kind);
  const size=kind==='field'?512:256,cv=canvas(size,size,(ctx,w,h)=>{
   let im=ctx.createImageData(w,h),d=im.data;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let u=x/w,v=y/h,a=noise(u*8,v*8,8),b=noise(u*24,v*24,24),c=noise(u*64,v*64,64),
       q=.50*a+.33*b+.17*c;
    let rgb;
    if(kind==='forest'){
     // Crown-size clustered mottling, not a giant smeared color patch.
     // Mix stand-size crowns and shaded faces at distinct scales. A
     // darker blue-green valley and warm sunlit crowns read as a forest
     // even in the mipmapped view, without extra distant tree meshes.
     const crown=smooth((b+.30*c-.27)/.78),slopeLight=8*(a-.5),g=8+42*crown+slopeLight;
     const ridge=9*noise(u*16,v*16,16);
     rgb=[65+g*.82+ridge,91+g+ridge*.8,69+g*.71+ridge*.45];
    }else if(kind==='field'){
     // Four adjacent plots, each with a different crop, irrigation
     // banks and wide soft furrows which survive distance filtering.
     const cx=Math.floor(u*2),cy=Math.floor(v*2),ax=fract(u*2),ay=fract(v*2);
     const seed=cx+cy*2,fieldPal=[[103,127,65],[83,115,57],[139,143,82],[91,126,75]][seed];
     const local=seed%2?ax:ay,across=seed%2?ay:ax;
     const wave=2*Math.PI*(local*11+Math.sin(across*Math.PI*2)*.08);
     const furrow=smooth((.5+.5*Math.cos(wave)-.23)/.70);
     const edge=Math.min(ax,1-ax,ay,1-ay);
     const bank=1-smooth((edge-.015)/.032),ditch=smooth((edge-.009)/.014)*(1-smooth((edge-.030)/.012));
     const grain=16*(q-.5),patch=.91+.19*a;
     rgb=[(fieldPal[0]+furrow*20+grain)*patch+bank*28-ditch*22,
          (fieldPal[1]+furrow*29+grain)*patch+bank*12-ditch*16,
          (fieldPal[2]+furrow*13+grain*.55)*patch+bank*14-ditch*10];
    }else if(kind==='soil'){
     const n=35*q;rgb=[163+n,150+n,122+n];
    }else{
     // More realistic meadow: subtle clumps and fine dry/mossy
     // variations instead of large bright blotches near the road.
     const blade=14*(c-.5)+10*(b-.5),t=13*(a-.5);
     const tuft=smooth((b*.55+c*.45-.24)/.65);
     rgb=[101+t+blade+tuft*15,127+t+blade+tuft*16,77+t*.64+blade*.60+tuft*12];
    }
    let i=(y*w+x)*4;d[i]=rgb[0];d[i+1]=rgb[1];d[i+2]=rgb[2];d[i+3]=255;
   }ctx.putImageData(im,0,0);
  });
  const tex=texture(cv,1,1);tex.anisotropy=context?Math.min(4,renderer.capabilities.getMaxAnisotropy()):1;maps.set(kind,tex);stats.assets++;return tex;
 }
 function worldMat(kind,color=0xffffff,metres=14){
  const m=new T.MeshLambertMaterial({color,map:tile(kind),side:T.DoubleSide});
  m.userData.r95WorldUV=metres;return m;
 }
 function villageWall(i=0){
  // One atlas and one inexpensive Lambert material for all distant houses.
  // Variant-specific UVs and baked window shadows avoid 3 material batches.
  if(!walls)walls=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,map:texture(canvas(768,256,(a,W,H)=>{
   for(let k=0;k<3;k++){
    a.save();a.translate(k*256,0);a.scale(1,256/192);
    const c=['#b9ad97','#ded2b9','#a59a87'][k],w=256,h=192;a.fillStyle=c;a.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=3){a.fillStyle='rgba(76,67,51,.045)';a.fillRect(0,y,w,1);}
    // Baked eaves and timber corner contact: one map, not extra AO sampling.
    for(const y of [0,88,h-13]){const shade=a.createLinearGradient(0,y,0,y+16);shade.addColorStop(0,'rgba(39,30,24,.65)');shade.addColorStop(1,'rgba(39,30,24,0)');a.fillStyle=shade;a.fillRect(0,y,w,16);}
    a.fillStyle='#604b38';a.fillRect(0,0,w,7);a.fillRect(0,88,w,6);a.fillRect(0,h-8,w,8);
    for(let x=0;x<w;x+=64){a.fillStyle='#635441';a.fillRect(x,0,4,h);}
    for(const y of [22,113])for(let col=0;col<4;col++){
     const x=col*64+11;a.fillStyle='#453f36';a.fillRect(x-3,y-3,44,53);
     const pane=a.createLinearGradient(x,y,x+38,y+46);pane.addColorStop(0,k===1?'#a5bec0':'#91acb4');pane.addColorStop(.38,'#5e7980');pane.addColorStop(.65,'#425459');pane.addColorStop(1,'#283a3e');a.fillStyle=pane;a.fillRect(x,y,38,46);
     a.fillStyle='rgba(220,224,204,.35)';a.fillRect(x+2,y+2,34,4);
     a.fillStyle=k===1?'#c8aa80':'#694b35';for(let n=0;n<3;n++)a.fillRect(x-5+n*16,y+36,3,9);
     a.fillStyle='#675947';a.fillRect(x+17,y,3,46);a.fillRect(x,y+21,38,3);
     a.fillStyle='#e5d8b7';a.fillRect(x-5,y+47,48,3);
     if(col%2===0){a.fillStyle='#69543d';a.fillRect(x-7,y-6,52,5);}
    }
    a.restore();
   }
  }),1,1)});
  return walls;
 }
 const wallGeos=new Map();
 function wallUV(o,i){
  const k=((i%3)+3)%3,src=o.geometry;
  let g=src===cube?wallGeos.get(k):null;
  if(!g){g=src===cube?src.clone():src;const uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setX(j,(k+.012+uv.getX(j)*.976)/3);
    uv.needsUpdate=true;if(src===cube)wallGeos.set(k,g);}
  o.geometry=g;return o;
 }
 function roofMat(){
  if(!roof)roof=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,map:texture(canvas(512,256,(a,w,h)=>{
   a.scale(2,2);w=256;h=128;a.fillStyle='#495657';a.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=16){const g=a.createLinearGradient(0,y,0,y+16);g.addColorStop(0,'#424c4b');g.addColorStop(.28,'#85908b');g.addColorStop(.69,'#5d6864');g.addColorStop(1,'#303a39');a.fillStyle=g;a.fillRect(0,y,w,16);
    for(let x=-16;x<w;x+=24){a.fillStyle='#363e3c';a.fillRect(x+(y%32?12:0),y,2,16);}
   }
  }),2,1)});
  return roof;
 }
 function ridgeArt(a,w,h,layer,heights){
  // Existing silhouette remains. Add overlapping terrain shoulders,
  // natural forest crowns and directional valley shadows at the scale
  // which survives mipmapping in an actual 736px driving view.
  const pal=[['#63839a','#91adb7'],['#365e54','#7f9e86'],['#244c36','#78965e']][layer];
  for(let j=0;j<350;j++){
   const x=hash(j,layer+9)*w,y=h-heights[Math.min(w-1,Math.floor(x))]+7+hash(j,layer+12)*125;
   const r=18+hash(j,layer+16)*60,rY=8+hash(j,layer+22)*28;
   a.globalAlpha=.17+.24*hash(j,layer+32);a.fillStyle=pal[j%2];a.beginPath();a.ellipse(x,y,r,rY,(hash(j,layer)-.5)*.65,0,Math.PI*2);a.fill();
  }
  // Fine irregular ridgeline tree crowns, not screen-space sharpening.
  for(let x=0;x<w;x+=6){
   const y=h-heights[x]+2+hash(x,layer)*26;
   a.globalAlpha=.19+hash(x,layer+7)*.20;a.fillStyle=pal[x%4?0:1];a.beginPath();a.ellipse(x,y,2+hash(x,layer+1)*5,2+hash(x,layer+2)*5,0,0,Math.PI*2);a.fill();
  }a.globalAlpha=1;
 }
 function surface(x,s){
  const out=s<185?185-s:s-365;
  // Continuous across tile boundaries, low inside shoulder and rises into
  // layered wooded foothills. Never crosses the old/return drive deck.
  return gradeY(-x)-1.35-34*smooth((-x-895)/55)+smooth((out-43)/110)*(15+7.0*Math.sin(x*.010+s*.012)+3.8*Math.sin(x*.024-s*.014))+smooth((out-142)/95)*(22+7*Math.cos(x*.014));
 }
 function buildBase(){
  if(ground)return;
  baseMat=worldMat('field',0xffffff,40);forestMat=worldMat('forest',0xffffff,23);centralMat=worldMat('grass',0xffffff,10);
  ground=group();ground.name='r95-continuous-field-backdrop';
  // 2 persistent low-detail strips. No texture or tile appears from a
  // blank sky when turning around. World-space UVs match adjacent tiles.
  function tilePatch(x0,x1,s0,s1,mat,at){
   for(let left=x0;left<x1;left+=420){
    const right=Math.min(x1,left+420);
    const o=grid(ground,mat,Math.ceil((right-left)/12),Math.ceil((s1-s0)/15),(u,v)=>{const x=mix(left,right,u),s=mix(s0,s1,v);return [x,at(x,s),-s];});
    // A terrain patch is already a single indexed mesh: don't duplicate
    // all its vertices in the geometry merger just to obtain the same draw.
    o.updateMatrix();o.matrixAutoUpdate=false;o.castShadow=false;o.receiveShadow=false;o.userData.r79ShadowRole=true;o.userData.r97NoShadow=true;
   }
  }
  for(const [s0,s1] of [[-70,185],[365,650]]){
   const bands=s0<0?[[s0,65,forestMat],[65,s1,baseMat]]:[[s0,493,baseMat],[493,s1,forestMat]];
   for(const [a,b,m] of bands)for(const [x0,x1,mat] of [[-1090,-720,forestMat],[-720,-125,m]])tilePatch(x0,x1,a,b,mat,surface);
  }
  for(const [x0,x1,m] of [[-1090,-710,centralMat],[-710,-235,baseMat],[-235,-125,centralMat]])tilePatch(x0,x1,185,365,m,(x,s)=>gradeY(-x)-1.35-34*smooth((-x-895)/55));
  // Merge adjacent far hamlets into a single wall/roof batch. Preserve
  // their individual coordinates and house count, but halve draw calls.
  for(const side of [-1,1])for(let k=0;k<7;k+=2){
   const centers=[-180-k*135];if(k+1<7)centers.push(-180-(k+1)*135);
   queue.push({x:centers[0],centers,side,s:side<0?132:433,part:null});
  }
  // Sparse road-facing mountain hamlets on the actual hillside, well
  // outside all road and parking envelopes.
  for(const [d,side] of [[350,-1],[510,-1],[770,-1],[855,-1],[805,1]])queue.push({x:-d,side,s:centerS(d)+side*52,mid:true,part:null});
 }
 function makePart(q){
  const g=group();g.name='r95-village-'+q.side+'-'+q.x;
  // 6 small houses, each real roof planes and mapped walls. No extra
  // collider registration, and no coordinate can reach the route.
  for(const center of q.centers||[q.x]){const seed=Math.round(center/10)+q.side*11;for(let j=0;j<(q.mid?3:6);j++){
   const x=center+(j%3-1)*22+(hash(seed,j)-.5)*8,s=q.mid?centerS(-x)+q.side*(49+hash(seed+2,j)*9):q.s+Math.floor(j/3)*q.side*22+(hash(seed+2,j)-.5)*7;
   const d0=-x,off=Math.abs(s-centerS(d0))-roadSpan(d0);
   if(q.mid&&(off<38||loopR26.project(x,s).off<23||lineLots.some(b=>Math.abs(x-b.x)<29&&Math.abs(s-b.s)<31)))continue;
   const y=q.mid?gradeY(d0)+r28Nature.reliefAt(d0,off)+.10:surface(x,s),w=8+hash(seed+4,j)*4,d=6+hash(seed+6,j)*3,h=5.5+hash(seed+9,j)*3.0,rh=2+hash(seed+12,j)*.65;
   if(q.mid)box(g,0x7f8770,x,(gradeY(d0)-1.4+y)*.5,-s,w+2.6,y-gradeY(d0)+1.4,d+2.6);
   wallUV(box(g,villageWall(),x,y+h*.5,-s,w,h,d),j+seed);
   for(const side of [-1,1])grid(g,roofMat(),2,1,(u,v)=>[x+(u-.5)*(w+1.1),y+h+rh*v,-s+side*(d*.5+.55)*(1-v)]);
   box(g,0x4d5756,x,y+h+rh,-s,w+1.18,.18,.23);
   for(const side of [-1,1])wallUV(grid(g,villageWall(),1,1,(u,v)=>[x+side*w*.5,y+h+rh*v,-s+(u-.5)*d*(1-v)]),j+seed);
  }}
  bake(g);g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.userData.r79ShadowRole=true;o.userData.r97NoShadow=true;}});q.part=r79StreamFade.prepare(g,false);q.created=performance.now();parts.push(q);stats.sectors++;
 }
 // Reserve the permanent terrain fill before lazy optional shop/hamlet
 // builders can consume every mobile construction slot. One job only;
 // the existing budget still defers other construction on this frame.
 function prime(){
  if(ground||!context||!startupR20.allowed)return;
  if(r43Budget.claim('distant countryside base'))buildBase();
 }
 function update(p){
  if(!p||!context||!startupR20.allowed)return;
  if(!ground){prime();if(!ground)return;}
  ground.visible=true;tick++;
  // Nearest requests first, and a single small job under the existing
  // scene construction budget. No geometrical upgrades for distant rows.
  const dist=q=>Math.min(...(q.centers||[q.x]).map(x=>Math.hypot(x-p.x,q.s-p.s)));
  const nearest=queue.filter(q=>!q.part&&dist(q)<320+Math.min(60,Math.abs(p.v)*4)).sort((a,b)=>dist(a)-dist(b))[0];
  if(nearest&&(typeof r79Perf==='undefined'||r79Perf.pressure===0||tick%4===0)&&r43Budget.claim('distant village')){let t=performance.now();makePart(nearest);stats.builds++;stats.maxBuildMs=Math.max(stats.maxBuildMs,performance.now()-t);}
  stats.shown=stats.blending=0;
  for(const q of parts){
   const d=dist(q),fade=smooth((300-d)/86)*smooth((performance.now()-q.created)/700);
   r79StreamFade.set(q.part,0,fade);if(fade>.002)stats.shown++;if(fade>.002&&fade<.998)stats.blending++;
  }
  const s=typeof seasonR21!=='undefined'?seasonR21.id:'spring';
  if(s!==lastSeason){lastSeason=s;const colors={spring:[0xffffff,0xffffff],summer:[0xd1e1bb,0xcbd8b8],autumn:[0xf0d9ab,0xdac4a3],winter:[0xd6ddda,0xc4d2d1],rain:[0xd3d9c1,0xbfcbbd]}[s]||[0xffffff,0xffffff];baseMat.color.setHex(colors[0]);forestMat.color.setHex(colors[1]);centralMat.color.setHex(colors[0]);}
 }
 return {tile,worldMat,villageWall,wallUV,roofMat,ridgeArt,prime,update,stats};
})();
