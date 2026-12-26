'use strict';
// R41: physical vehicle presentation. A bounded, world-space spray pool,
// wheel-speed dependent rim motion and road-clipped brake reflections.
// None of these effects changes the drive controller, collision, camera,
// pursuit, itinerary or route geometry.
const r41RoadFeedback=(()=>{
  const N=112, positions=new Float32Array(N*3),sizes=new Float32Array(N),alphas=new Float32Array(N),
    particles=Array.from({length:N},()=>({age:2,life:.5,x:0,y:0,s:0,vx:0,vs:0,vy:0}));
  let pointMesh=null,pointMat=null,reflectMesh=null,reflectMat=null,headMesh=null,headMat=null,rims=[],rimMat=null,owner=null,lastTime=-1,serial=0,
      carry=0,active=0,lastReflect=null,lastHead=null;
  const stats={spray:0,spawned:0,groundTriangles:0,headTriangles:0,headGlow:0,brakeGlow:0,rimMotion:0};
  const smooth=(x)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function reset(p){owner=p;lastTime=p.time;carry=0;serial=0;active=0;lastReflect=null;lastHead=null;
    for(const q of particles)q.age=2;alphas.fill(0);
    if(pointMesh)pointMesh.visible=false;if(reflectMesh)reflectMesh.visible=false;if(headMesh)headMesh.visible=false;
    stats.spray=stats.spawned=stats.groundTriangles=stats.headTriangles=stats.headGlow=stats.brakeGlow=stats.rimMotion=0;
  }
  function init(){
    if(!context||pointMesh)return;
    const geo=new T.BufferGeometry();
    for(const [n,a,w] of [['position',positions,3],['size',sizes,1],['alpha',alphas,1]])geo.setAttribute(n,new T.BufferAttribute(a,w).setUsage(T.DynamicDrawUsage));
    pointMat=new T.ShaderMaterial({uniforms:{pixel:{value:250},wetTint:{value:new T.Color(0xd5e8ee)}},
      vertexShader:`attribute float size;attribute float alpha;varying float a;uniform float pixel;
        void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(size*pixel/max(.65,-v.z),1.,86.);a=alpha;}`,
      fragmentShader:`varying float a;uniform vec3 wetTint;void main(){vec2 q=gl_PointCoord*2.-1.;
        float d=dot(q,q);float f=max(0.,1.-d);if(f<.005||a<=.001)discard;
        gl_FragColor=vec4(wetTint,a*f*f);}`,
      transparent:true,depthWrite:false,depthTest:true,toneMapped:false});
    pointMesh=new T.Points(geo,pointMat);pointMesh.name='R41 wheel water spray';pointMesh.frustumCulled=false;pointMesh.visible=false;scene.add(pointMesh);
    // One soft ring per wheel; stable orientation avoids visible strobing at
    // high angular speed. Existing detailed spokes remain visible at slow speed.
    const cv=canvas(128,128,(c,w,h)=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      for(const [s,col] of [[0,'rgba(196,204,209,0)'],[.27,'rgba(196,204,209,0)'],[.39,'rgba(184,194,202,.20)'],[.61,'rgba(159,177,188,.50)'],[.82,'rgba(215,222,225,.57)'],[.94,'rgba(210,218,226,.04)'],[1,'rgba(210,218,226,0)']])g.addColorStop(s,col);
      c.fillStyle=g;c.fillRect(0,0,w,h);
    });
    rimMat=unlit(0xffffff,{map:texture(cv),transparent:true,depthWrite:false,opacity:0,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
    const rimGeo=new T.PlaneGeometry(.53,.53);
    for(const w of player.wheels){const r=new T.Mesh(rimGeo,rimMat),sign=Math.sign(w.joint.position.x);
      r.position.set(sign*.137,0,0);r.rotation.y=sign*PI/2;r.name='R41 wheel motion ring';r.visible=false;w.joint.add(r);rims.push(r);}
    const geom=new T.BufferGeometry(),vertices=new Float32Array(7*9*3),uv=new Float32Array(7*9*2),ix=new Uint16Array(6*8*6);
    for(let j=0;j<9;j++)for(let i=0;i<7;i++){const k=j*7+i;uv[k*2]=i/6;uv[k*2+1]=j/8;}
    geom.setAttribute('position',new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage));geom.setAttribute('uv',new T.BufferAttribute(uv,2));
    geom.setIndex(new T.BufferAttribute(ix,1).setUsage(T.DynamicDrawUsage));geom.setDrawRange(0,0);
    reflectMat=new T.ShaderMaterial({uniforms:{strength:{value:0},wet:{value:0}},
      vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 u;uniform float strength;uniform float wet;
        void main(){float y=u.y;float l=min(abs(u.x-.23),abs(u.x-.77));
          float w=mix(.26,.17,wet);float x=max(0.,1.-l/w);float f=x*x*pow(max(0.,1.-y),1.5)*smoothstep(0.,.10,y);
          float streak=mix(1.,.91+.09*sin(u.x*63.+u.y*3.),wet);float a=f*strength*streak;
          if(a<.006)discard;gl_FragColor=vec4(1.,.065,.032,a);}`,
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
    reflectMesh=new T.Mesh(geom,reflectMat);reflectMesh.name='R41 brake road reflection';reflectMesh.frustumCulled=false;reflectMesh.visible=false;scene.add(reflectMesh);
    // Real dual headlamp geometry follows terrain and stops at non-road
    // boundaries; daylight and dusk use the same atmospheric fade.
    const hg=new T.BufferGeometry(),hp=new Float32Array(11*19*3),hu=new Float32Array(11*19*2),hi=new Uint16Array(10*18*6);
    for(let j=0;j<19;j++)for(let i=0;i<11;i++){const k=j*11+i;hu[k*2]=i/10;hu[k*2+1]=j/18;}
    hg.setAttribute('position',new T.BufferAttribute(hp,3).setUsage(T.DynamicDrawUsage));hg.setAttribute('uv',new T.BufferAttribute(hu,2));hg.setIndex(new T.BufferAttribute(hi,1).setUsage(T.DynamicDrawUsage));hg.setDrawRange(0,0);
    headMat=new T.ShaderMaterial({uniforms:{strength:{value:0},wet:{value:0}},
      vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 u;uniform float strength;uniform float wet;
      void main(){float y=u.y;float spread=mix(.066,.265,y);
        float l=abs(u.x-.415)/spread,r=abs(u.x-.585)/spread;
        float a=max(0.,1.-l*l),b=max(0.,1.-r*r);
        float f=(a*a+b*b)*smoothstep(0.,.075,y)*(1.-smoothstep(.55,1.,y))*mix(1.,.58,y);
        float grain=mix(1.,.94+.06*sin(u.x*94.+y*3.5),wet);
        float k=min(.69,f*strength*grain);if(k<.008)discard;
        gl_FragColor=vec4(mix(vec3(1.,.88,.68),vec3(.83,.90,1.),wet*.35),k);}`,
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
    headMesh=new T.Mesh(hg,headMat);headMesh.name='R41 dual terrain clipped headlights';headMesh.frustumCulled=false;headMesh.visible=false;scene.add(headMesh);
  }
  // Deterministic emission: no RNG changes to existing traffic/pedestrians.
  function random(a){let v=Math.sin(a*127.1+311.7)*43758.5453;return v-Math.floor(v);}
  function spawn(p,k){
    const i=serial++%N,q=particles[i],r=random(serial),d=serial%2?1:-1,ca=cos(p.a),sa=sin(p.a),
      side=d*(.92+.10*r),back=(serial%4<2?1.49:-1.49)*(p.v>=0?1:-1);
    q.x=p.x+side*ca+back*sa;q.s=p.s+side*sa-back*ca;
    if(!roadPointClear(q.x,q.s)){q.age=2;return;}
    q.y=r40PoliceVisual.roadHeight(q.x,q.s)+.04;q.age=0;q.life=.48+.22*random(serial+2);
    // Droplets inherit a small part of the car's real velocity and spread
    // outwards; particles remain fixed in world space as the car drives away.
    const forward=p.v*.52,spread=d*(1.1+r*1.0);
    q.vx=-forward*sa+spread*ca;q.vs=forward*ca+spread*sa;q.vy=.9+k*.013+r*.5;
    stats.spawned++;
  }
  function step(p,dt){
    if(owner!==p||p.time<lastTime||!dt){reset(p);return;}lastTime=p.time;
    if(!context||!isRainR21()||reduced.matches||!p.go||p.finish||trip.ended||qualityMode==='eco'){
      if(active){for(const q of particles)q.age=2;active=0;}carry=0;stats.spray=0;return;
    }
    const k=abs(p.v)*3.6;
    carry+=dt*(k>12?14+Math.min(110,(k-12)*1.7):0);
    while(carry>=1){spawn(p,k);carry--;}
    active=0;
    for(let i=0;i<N;i++){const q=particles[i];if(q.age>=q.life)continue;
      q.age+=dt;if(q.age>=q.life)continue;q.x+=q.vx*dt;q.s+=q.vs*dt;q.y+=q.vy*dt;q.vy-=1.7*dt;active++;
    }
    stats.spray=active;
  }
  function reflect(p,strength,wet){
    if(strength<.015){reflectMesh.visible=false;stats.groundTriangles=0;return;}
    const g=reflectMesh.geometry,last=lastReflect,span=wet?4.8:2.65;
    if(!last||last.wet!==wet||Math.hypot(p.x-last.x,p.s-last.s)>.42||abs(angleDiff(p.a,last.a))>.028){
      const pos=g.attributes.position.array,ix=g.index.array,valid=new Uint8Array(63),sa=sin(p.a),ca=cos(p.a);
      for(let j=0;j<9;j++)for(let i=0;i<7;i++){const k=j*7+i,L=(i/6-.5)*3.9,F=1.72+j/8*span;
        const x=p.x+L*ca+F*sa,s=p.s+L*sa-F*ca;
        pos[k*3]=x;pos[k*3+1]=r40PoliceVisual.roadHeight(x,s)+.006;pos[k*3+2]=-s;valid[k]=+roadPointClear(x,s);
      }
      let count=0;for(let j=0;j<8;j++)for(let i=0;i<6;i++){const a=j*7+i,b=a+1,c=a+7,d=c+1;if(valid[a]&&valid[b]&&valid[c]&&valid[d]){ix[count++]=a;ix[count++]=b;ix[count++]=d;ix[count++]=a;ix[count++]=d;ix[count++]=c;}}
      g.attributes.position.needsUpdate=true;g.index.needsUpdate=true;g.setDrawRange(0,count);stats.groundTriangles=count/3;lastReflect={x:p.x,s:p.s,a:p.a,wet};
    }
    reflectMat.uniforms.strength.value=strength;reflectMat.uniforms.wet.value=+wet;reflectMesh.visible=g.drawRange.count>0;
  }
  function headlight(p,strength,wet){
    if(strength<.015){headMesh.visible=false;stats.headTriangles=0;stats.headGlow=0;playerHeadBeams.visible=false;return;}
    const g=headMesh.geometry,last=lastHead,span=wet?29:25;
    if(!last||last.wet!==wet||Math.hypot(p.x-last.x,p.s-last.s)>.68||abs(angleDiff(p.a,last.a))>.025){
      const pos=g.attributes.position.array,ix=g.index.array,valid=new Uint8Array(209),sa=sin(p.a),ca=cos(p.a);
      for(let j=0;j<19;j++)for(let i=0;i<11;i++){const k=j*11+i,L=(i/10-.5)*8.8,F=2.25+j/18*span;
        const x=p.x+L*ca-F*sa,s=p.s+L*sa+F*ca;
        pos[k*3]=x;pos[k*3+1]=r40PoliceVisual.roadHeight(x,s)+.007;pos[k*3+2]=-s;valid[k]=+roadPointClear(x,s);
      }
      let count=0;for(let j=0;j<18;j++)for(let i=0;i<10;i++){const a=j*11+i,b=a+1,c=a+11,d=c+1;if(valid[a]&&valid[b]&&valid[c]&&valid[d]){ix[count++]=a;ix[count++]=b;ix[count++]=d;ix[count++]=a;ix[count++]=d;ix[count++]=c;}}
      g.attributes.position.needsUpdate=true;g.index.needsUpdate=true;g.setDrawRange(0,count);stats.headTriangles=count/3;lastHead={x:p.x,s:p.s,a:p.a,wet};
    }
    headMat.uniforms.strength.value=strength;headMat.uniforms.wet.value=+wet;headMesh.visible=g.drawRange.count>0;
    playerHeadBeams.visible=!headMesh.visible&&headBeamMat.opacity>.01;
    stats.headGlow=strength;
  }
  function render(p){
    if(!context)return;init();
    const running=p.go&&!p.finish&&!trip.ended&&!paused,wet=isRainR21(),k=abs(p.v)*3.6;
    // Rims fade smoothly rather than abruptly replacing the mesh.
    const rim=running&&!reduced.matches&&qualityMode!=='eco'?smooth((k-24)/48)*.73:0;
    rimMat.opacity=rim;rims.forEach(r=>r.visible=rim>.015);stats.rimMotion=rim;
    pointMesh.visible=running&&external&&wet&&qualityMode!=='eco'&&!reduced.matches&&active>0;
    if(pointMesh.visible){
      pointMat.uniforms.pixel.value=renderer.domElement.height*.78;
      const dark=streetAtmosR15.brightness();pointMat.uniforms.wetTint.value.setRGB(.84-dark*.46,.92-dark*.48,.96-dark*.42);
      for(let i=0;i<N;i++){const q=particles[i],f=q.age/q.life;const on=f<1&&q.age>=0;
        positions[i*3]=q.x;positions[i*3+1]=q.y;positions[i*3+2]=-q.s;sizes[i]=.22+.76*Math.min(1,f);
        alphas[i]=on?(.24+.36*smooth(k/60))*Math.sin(Math.PI*f):0;}
      for(const a of Object.values(pointMesh.geometry.attributes))a.needsUpdate=true;
    }
    // Existing brake lamps are the source, not a fake screen tint. Preserve
    // night visibility and keep the projection on real drivable surfaces.
    const brake=p.brake>.1||p.finish||p.hand,dark=streetAtmosR15.brightness(),
      strength=external&&dark>.10?(brake?(wet?.98:.65):(wet?.22:.10))*smooth(dark):0;
    stats.brakeGlow=strength;reflect(p,strength,wet);
    // Keep the original simple projection on eco and fully preserve its
    // brightness; standard/high use the terrain-correct double beam.
    if(qualityMode==='eco'){headMesh.visible=false;stats.headTriangles=stats.headGlow=0;playerHeadBeams.visible=headBeamMat.opacity>.01;}
    else headlight(p,p.engine?Math.min(.83,headBeamMat.opacity*1.7):0,wet);
  }
  return {step,render,stats};
})();
