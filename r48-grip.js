'use strict';
// R48 is a fictional driving-game grip/load model and a fixed-cost visual
// feedback layer. It never changes the route, collision footprint, camera,
// traffic laws, steering touch capture or assisted/parking controller.
const r48Grip=(()=>{
 const CAP=64,VERT=CAP*2*6,positions=new Float32Array(VERT*3),opacity=new Float32Array(VERT);
 const records=Array.from({length:CAP},()=>({on:false,born:0,strength:0})),reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const stats={active:false,wet:false,grip:1,load:0,lat:0,long:0,marks:0,emitted:0,clipped:0,triangles:0,quality:'standard'};
 let owner=null,lastPose=null,lastV=0,lastA=0,serial=0,meshNode=null,dirty=false,lastFade=-1;
 const smooth=x=>{let u=sat(x);return u*u*(3-2*u);};
 // The old dry manual physics remains exactly the reference. Wet grip
 // affects only manual road speeds, blending continuously from low speeds.
 // Parking, assisted driving and enforced police stop retain their tested
 // response, no velocity clamp or throttle override is introduced.
 function factor(p,v=p.v){
   const c=trip.flags?.r35Case;
   if(!isRainR21()||c&&!c.done&&c.stopOrder||trip.flags?.trapped)return 1;
   return 1-.24*smooth((abs(v)-6)/7);
 }
 function reset(p){
   owner=p;lastPose=null;lastV=p.v;lastA=p.a;serial=0;lastFade=-1;
   Object.assign(stats,{active:false,wet:isRainR21(),grip:1,load:0,lat:0,long:0,marks:0,emitted:0,clipped:0,triangles:0});
   for(const r of records)r.on=false;opacity.fill(0);dirty=true;
   if(meshNode){meshNode.visible=false;meshNode.geometry.attributes.alpha.needsUpdate=true;}
 }
 function init(){
   if(meshNode||!context)return;
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
   geo.setAttribute('alpha',new T.BufferAttribute(opacity,1).setUsage(T.DynamicDrawUsage));
   const mat=new T.ShaderMaterial({vertexShader:`attribute float alpha;varying float a;
       void main(){a=alpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying float a;void main(){if(a<.008)discard;gl_FragColor=vec4(.025,.032,.033,a);}`,
     transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
   meshNode=new T.Mesh(geo,mat);meshNode.name='R48 bounded tyre contact trails';meshNode.visible=false;
   meshNode.frustumCulled=false;meshNode.renderOrder=2;scene.add(meshNode);
 }
 function tyre(p,side){
   return {x:p.x+side*.851*cos(p.a)+1.495*sin(p.a),s:p.s+side*.851*sin(p.a)-1.495*cos(p.a),a:p.a};
 }
 function corner(q,w){return {x:q.x+w*cos(q.a),s:q.s+w*sin(q.a)};}
 function emit(from,to,strength,p){
   // Sample each tyre's actual world path. A segment is retained only if
   // both tyre strips and their midpoints lie on the real drivable surface.
   const pairs=[];
   for(const side of [-1,1]){
     const a=tyre(from,side),b=tyre(to,side);
     const width=.125;
     const v=[corner(a,-width),corner(a,width),corner(b,-width),corner(b,width)];
     const mid={x:(a.x+b.x)*.5,s:(a.s+b.s)*.5};
     if(!v.every(q=>roadPointClear(q.x,q.s))||!roadPointClear(mid.x,mid.s)){
       stats.clipped++;return;
     }
     pairs.push(v);
   }
   init();if(!meshNode)return;
   const index=serial++%CAP,r=records[index];r.on=true;r.born=p.time;r.strength=strength;
   let at=index*12;
   for(const v of pairs)for(const i of [0,1,2,1,3,2]){
     const q=v[i],y=r40PoliceVisual.roadHeight(q.x,q.s)+.010;
     positions[at*3]=q.x;positions[at*3+1]=y;positions[at*3+2]=-q.s;opacity[at]=strength;at++;
   }
   dirty=true;stats.emitted++;
 }
 function step(p,dt,manual){
   if(owner!==p||!dt){reset(p);return;}
   const v=abs(p.v),wet=isRainR21(),g=manual?factor(p):1;
   const a=sat((p.v-lastV)/dt,-9.5,6.5),yaw=sat(angleDiff(p.a,lastA)/dt,-1.5,1.5);
   lastV=p.v;lastA=p.a;
   // Measured game acceleration, not raw pedal or camera animation.
   const damp=1-Math.exp(-dt/.12);
   const active=!!manual&&p.go&&!p.finish&&!trip.ended&&!p.contact;
   stats.active=active;stats.wet=wet;stats.grip=g;
   stats.lat=mix(stats.lat,active?v*yaw:0,damp);
   stats.long=mix(stats.long,active?a:0,damp);
   const lateralCap=6.1*g,longCap=(stats.long<0?9.1:5.1)*(wet?g:1);
   const load=sat(Math.hypot(stats.lat/lateralCap,stats.long/longCap));
   stats.load=mix(stats.load,active?load:0,damp);
   const decorative=active&&v>8&&qualityMode!=='eco'&&!reduced.matches&&context;
   const braking=p.brake>.62&&stats.long< -3.1;
   const cornering=abs(stats.lat)>3.7*g&&stats.load>.62;
   if(!decorative||!(braking||cornering)){lastPose=null;return;}
   const now={x:p.x,s:p.s,a:p.a};
   if(lastPose){
     const distance=Math.hypot(now.x-lastPose.x,now.s-lastPose.s);
     if(distance>.38&&distance<2.8){
       emit(lastPose,now,(wet?.34:.52)*(.56+.44*stats.load),p);lastPose=now;
     }else if(distance>=2.8)lastPose=now;
   }else lastPose=now;
 }
 function render(p){
   if(!meshNode)return;
   stats.quality=qualityMode;
   const running=p.go&&!p.finish&&!trip.ended&&!paused&&!reduced.matches&&qualityMode!=='eco';
   let n=0;
   if(dirty||lastFade<0||p.time-lastFade>.09){
     for(let i=0;i<CAP;i++){
       const r=records[i],age=p.time-r.born;
       if(r.on&&(age>5.8||age<0))r.on=false;
       const a=r.on?r.strength*(1-smooth((age-2.1)/3.7)):0;
       opacity.fill(a,i*12,i*12+12);
       if(r.on)n++;
     }
     meshNode.geometry.attributes.alpha.needsUpdate=true;
     if(dirty){meshNode.geometry.attributes.position.needsUpdate=true;dirty=false;}
     stats.marks=n;stats.triangles=n*4;lastFade=p.time;
   }
   meshNode.visible=running&&external&&stats.marks>0;
 }
 function hud(p){
   const q=stats;const n=Math.round(q.load*10)*10;
   return {load:n,wet:q.wet,grip:Math.round(q.grip*100),tone:n>=80?'hot':n>=50?'mid':'calm'};
 }
 return {factor,step,render,hud,stats,reset};
})();
