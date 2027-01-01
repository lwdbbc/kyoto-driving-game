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
 const maps=new Map();let walls=null,roof=null,baseMat=null,forestMat=null,centralMat=null,ground=null,queue=[],parts=[],lastSeason='';
 function tile(kind){
  if(maps.has(kind))return maps.get(kind);
  const size=512,cv=canvas(size,size,(ctx,w,h)=>{
   let im=ctx.createImageData(w,h),d=im.data;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let u=x/w,v=y/h,a=noise(u*8,v*8,8),b=noise(u*24,v*24,24),c=noise(u*64,v*64,64),
       q=.50*a+.33*b+.17*c;
    let rgb;
    if(kind==='forest'){
     // Crown-size clustered mottling, not a giant smeared color patch.
     const crown=smooth((b+.28*c-.32)/.69),g=10+32*crown+13*a;
     rgb=[103+g*.74,114+g,98+g*.68];
    }else if(kind==='field'){
     const row=.5+.5*Math.cos((v*16+Math.sin(u*Math.PI*2)*.13)*Math.PI*2);
     const furrow=smooth((row-.30)/.53),grain=19*(q-.5);
     // Irrigation/parcel edges remain visible at middle distance; avoid
     // thin shimmering stripes through a broad meadow.
     const edge=Math.min(u,1-u,v,1-v),bank=1-smooth((edge-.012)/.038),patch=.93+.18*a;
     rgb=[(116+furrow*25+grain)*patch+bank*29,(132+furrow*35+grain)*patch+bank*7,(82+furrow*17+grain)*patch+bank*19];
    }else if(kind==='soil'){
     const n=35*q;rgb=[163+n,150+n,122+n];
    }else{
     const blades=15*(b-.5)+15*(c-.5),t=36*(a-.5);
     rgb=[135+t+blades,151+t+blades,96+t*.7+blades*.5];
    }
    let i=(y*w+x)*4;d[i]=rgb[0];d[i+1]=rgb[1];d[i+2]=rgb[2];d[i+3]=255;
   }ctx.putImageData(im,0,0);
  });
  const tex=texture(cv,1,1);tex.anisotropy=context?Math.min(8,renderer.capabilities.getMaxAnisotropy()):1;maps.set(kind,tex);stats.assets++;return tex;
 }
 function worldMat(kind,color=0xffffff,metres=14){
  const m=material(color,{map:tile(kind),roughness:.96,metalness:0,envMapIntensity:.08});
  m.userData.r95WorldUV=metres;return m;
 }
 function villageWall(i=0){
  if(!walls)walls=['#c5bcaa','#ded1b5','#a59a87'].map((c,k)=>material(0xffffff,{roughness:.87,metalness:0,envMapIntensity:.12,map:texture(canvas(512,512,(a,w,h)=>{
   a.scale(2,512/192);w=256;h=192;a.fillStyle=c;a.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=3){a.fillStyle='rgba(76,67,51,.045)';a.fillRect(0,y,w,1);}
   a.fillStyle='#574b3c';a.fillRect(0,0,w,10);a.fillRect(0,88,w,8);a.fillRect(0,h-9,w,9);
   for(let x=0;x<w;x+=64){a.fillStyle='#635441';a.fillRect(x,0,4,h);}
   for(const y of [22,113])for(let col=0;col<4;col++){
    const x=col*64+11;a.fillStyle='#453f36';a.fillRect(x-3,y-3,44,53);
    a.fillStyle=k===1?'#526b71':'#344e5a';a.fillRect(x,y,38,46);
    a.fillStyle='#82999a';a.fillRect(x+2,y+2,34,7);
    a.fillStyle='#675947';a.fillRect(x+17,y,3,46);a.fillRect(x,y+21,38,3);
    a.fillStyle='#e5d8b7';a.fillRect(x-5,y+47,48,3);
    if(col%2===0){a.fillStyle='#69543d';a.fillRect(x-7,y-6,52,5);}
   }
  }),1,1)}));
  return walls[((i%3)+3)%3];
 }
 function roofMat(){
  if(!roof)roof=material(0xffffff,{map:texture(canvas(512,256,(a,w,h)=>{
   a.scale(2,2);w=256;h=128;a.fillStyle='#58605c';a.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=16){const g=a.createLinearGradient(0,y,0,y+16);g.addColorStop(0,'#424c4b');g.addColorStop(.38,'#727c79');g.addColorStop(.84,'#535e5d');g.addColorStop(1,'#394241');a.fillStyle=g;a.fillRect(0,y,w,16);
    for(let x=-16;x<w;x+=24){a.fillStyle='#363e3c';a.fillRect(x+(y%32?12:0),y,2,16);}
   }
  }),2,1),roughness:.9,metalness:0,envMapIntensity:.08});
  return roof;
 }
 function ridgeArt(a,w,h,layer,heights){
  // Existing silhouette remains. Add overlapping terrain shoulders,
  // natural forest crowns and directional valley shadows at the scale
  // which survives mipmapping in an actual 736px driving view.
  const pal=[['#698d9f','#9eb5bc'],['#39665b','#87a998'],['#2d5843','#809b72']][layer];
  for(let j=0;j<350;j++){
   const x=hash(j,layer+9)*w,y=h-heights[Math.min(w-1,Math.floor(x))]+7+hash(j,layer+12)*125;
   const r=18+hash(j,layer+16)*60,rY=8+hash(j,layer+22)*28;
   a.globalAlpha=.12+.20*hash(j,layer+32);a.fillStyle=pal[j%2];a.beginPath();a.ellipse(x,y,r,rY,(hash(j,layer)-.5)*.65,0,Math.PI*2);a.fill();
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
  baseMat=worldMat('field',0xffffff,16);forestMat=worldMat('forest',0xffffff,23);centralMat=worldMat('grass',0xffffff,14);
  ground=group();ground.name='r95-continuous-field-backdrop';
  // 2 persistent low-detail strips. No texture or tile appears from a
  // blank sky when turning around. World-space UVs match adjacent tiles.
  for(const [s0,s1] of [[-70,185],[365,650]]){
   const bands=s0<0?[[s0,65,forestMat],[65,s1,baseMat]]:[[s0,493,baseMat],[493,s1,forestMat]];
   for(const [a,b,m] of bands)for(const [x0,x1,mat] of [[-1090,-720,forestMat],[-720,-125,m]])grid(ground,mat,Math.ceil((x1-x0)/12),12,(u,v)=>{const x=mix(x0,x1,u),s=mix(a,b,v);return [x,surface(x,s),-s];});
  }
  // Continuous low supporting land behind the existing road shoulders;
  // x<-125 excludes the mall excavation. Summit falls into the existing
  // valley panorama instead of covering its town.
  for(const [x0,x1,m] of [[-1090,-710,centralMat],[-710,-235,baseMat],[-235,-125,centralMat]])grid(ground,m,Math.ceil((x1-x0)/11.5),14,(u,v)=>{const x=mix(x0,x1,u),s=mix(185,365,v);return [x,gradeY(-x)-1.35-34*smooth((-x-895)/55),-s];});
  bake(ground);
  for(const side of [-1,1])for(let k=0;k<7;k++)queue.push({x:-180-k*135,side,s:side<0?132:433,part:null});
  // Sparse road-facing mountain hamlets on the actual hillside, well
  // outside all road and parking envelopes.
  for(const [d,side] of [[350,-1],[510,-1],[770,-1],[855,-1],[805,1]])queue.push({x:-d,side,s:centerS(d)+side*52,mid:true,part:null});
 }
 function makePart(q){
  const g=group();g.name='r95-village-'+q.side+'-'+q.x;const seed=Math.round(q.x/10)+q.side*11;
  // 6 small houses, each real roof planes and mapped walls. No extra
  // collider registration, and no coordinate can reach the route.
  for(let j=0;j<(q.mid?3:6);j++){
   const x=q.x+(j%3-1)*22+(hash(seed,j)-.5)*8,s=q.mid?centerS(-x)+q.side*(49+hash(seed+2,j)*9):q.s+Math.floor(j/3)*q.side*22+(hash(seed+2,j)-.5)*7;
   const d0=-x,off=Math.abs(s-centerS(d0))-roadSpan(d0);
   if(q.mid&&(off<38||loopR26.project(x,s).off<23||lineLots.some(b=>Math.abs(x-b.x)<29&&Math.abs(s-b.s)<31)))continue;
   const y=q.mid?gradeY(d0)+r28Nature.reliefAt(d0,off)+.10:surface(x,s),w=8+hash(seed+4,j)*4,d=6+hash(seed+6,j)*3,h=5.5+hash(seed+9,j)*3.0,rh=2+hash(seed+12,j)*.65;
   if(q.mid)box(g,0x7f8770,x,(gradeY(d0)-1.4+y)*.5,-s,w+2.6,y-gradeY(d0)+1.4,d+2.6);
   box(g,villageWall(j+seed),x,y+h*.5,-s,w,h,d);
   for(const side of [-1,1])grid(g,roofMat(),2,1,(u,v)=>[x+(u-.5)*(w+1.1),y+h+rh*v,-s+side*(d*.5+.55)*(1-v)]);
   box(g,0x4d5756,x,y+h+rh,-s,w+1.18,.18,.23);
   for(const side of [-1,1])grid(g,villageWall(j+seed),1,1,(u,v)=>[x+side*w*.5,y+h+rh*v,-s+(u-.5)*d*(1-v)]);
  }
  bake(g);q.part=r79StreamFade.prepare(g,false);q.created=performance.now();parts.push(q);stats.sectors++;
 }
 function update(p){
  if(!p||!context||!startupR20.allowed)return;
  if(!ground){if(!r43Budget.claim('distant countryside'))return;buildBase();}
  ground.visible=true;
  // Nearest requests first, and a single small job under the existing
  // scene construction budget. No geometrical upgrades for distant rows.
  const nearest=queue.filter(q=>!q.part&&Math.hypot(q.x-p.x,q.s-p.s)<310+Math.min(60,Math.abs(p.v)*4)).sort((a,b)=>Math.hypot(a.x-p.x,a.s-p.s)-Math.hypot(b.x-p.x,b.s-p.s))[0];
  if(nearest&&r43Budget.claim('distant village')){let t=performance.now();makePart(nearest);stats.builds++;stats.maxBuildMs=Math.max(stats.maxBuildMs,performance.now()-t);}
  stats.shown=stats.blending=0;
  for(const q of parts){
   const d=Math.hypot(q.x-p.x,q.s-p.s),fade=smooth((300-d)/86)*smooth((performance.now()-q.created)/700);
   r79StreamFade.set(q.part,0,fade);if(fade>.002)stats.shown++;if(fade>.002&&fade<.998)stats.blending++;
  }
  const s=typeof seasonR21!=='undefined'?seasonR21.id:'spring';
  if(s!==lastSeason){lastSeason=s;const colors={spring:[0xffffff,0xffffff],summer:[0xd1e1bb,0xcbd8b8],autumn:[0xf0d9ab,0xdac4a3],winter:[0xd6ddda,0xc4d2d1],rain:[0xd3d9c1,0xbfcbbd]}[s]||[0xffffff,0xffffff];baseMat.color.setHex(colors[0]);forestMat.color.setHex(colors[1]);centralMat.color.setHex(colors[0]);}
 }
 return {tile,worldMat,villageWall,roofMat,ridgeArt,update,stats};
})();
