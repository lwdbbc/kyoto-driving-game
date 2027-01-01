'use strict';
// Four distinctive 3D landmark vignettes along the existing continuous road.
// This is a compressed sightseeing level, not a geographic Kyoto street map.
// Each landmark is beyond the legal lot wall and cannot be driven through.
// None of these meshes/textures is generated/downloaded at first-frame time.
const landmarksR22=(()=>{
  const ids=['temple','fushimi','kinkaku','arashiyama'];
  const nodes=new Map(),stats={built:0,visible:0,errors:0},meta={
    temple:{name:'清水寺',width:39,depth:38,angle:0,camera:[23,8,-11],target:[0,6,15]},
    fushimi:{name:'伏见稻荷大社',width:37,depth:46,angle:0,camera:[.3,3.5,-4.2],target:[-1,3,19]},
    kinkaku:{name:'金阁寺',width:41,depth:43,angle:0,camera:[5.5,3.8,2.3],target:[-1,5.9,26]},
    arashiyama:{name:'岚山竹林',width:38,depth:47,angle:0,camera:[.25,2.65,3.8],target:[0,3,25]}
  };
  let gold,glass,nightWindow,reflection;
  const warmWood=0x67492d,darkWood=0x38291f,vermilion=0xb73822,black=0x27292a,cream=0xe4dac2;
  function materials(){
    if(gold)return;
    gold=registerEnvMat(context?new T.MeshStandardMaterial({color:0xe6b550,metalness:.73,roughness:.29,envMapIntensity:.76,emissive:0x6e4309,emissiveIntensity:.10}):material(0xe6b550));
    glass=unlit(0x34271d);
    nightWindow=context?new T.MeshStandardMaterial({color:0xd9b57c,roughness:.82,emissive:0xffb962,emissiveIntensity:.07}):unlit(0xc3975a);
  }
  function hipRoof(g,x,y,z,w,d,h,mat=tileMat){
    // Curved four-sided hip roof, actual surface and ridge (not flat signage).
    for(const sign of [-1,1]){
      grid(g,mat,14,7,(u,v)=>{
        const halfW=mix(w*.5,w*.29,v),xx=(u-.5)*2*halfW;
        return [x+xx,y+h*(.32*v+.68*v*v)+.30*Math.pow(Math.abs(u*2-1),5)*(1-v),z+sign*d*.5*(1-v)];
      });
      grid(g,mat,7,7,(u,v)=>{
        const halfW=mix(w*.5,w*.29,v);
        return [x+sign*halfW,y+h*(.32*v+.68*v*v)+.30*(1-v),z+(u-.5)*d*(1-v)];
      });
    }
    box(g,darkWood,x,y+h+.04,z,w*.60,.20,.29);
    for(const side of [-1,1]){
      box(g,0x4c3b2c,x,y-.06,z+side*d*.49,w,.16,.20);
      box(g,0x4c3b2c,x+side*w*.49,y-.06,z,.15,.16,d);
      for(let i=0;i<=12;i++){
        const u=-w*.44+i*w*.88/12;
        rod(g,0x594536,[x+u,y-.16,z+side*d*.46],[x+u*.80,y+.36,z+side*d*.31],.037,.037,5);
      }
    }
  }
  function rail(g,x,y,z,w,d,c=warmWood){
    for(const zz of [-d*.5,d*.5]){
      box(g,c,x,y+.60,z+zz,w,.10,.115);
      box(g,c,x,y+.16,z+zz,w,.08,.10);
      for(let i=0;i<=Math.ceil(w/.68);i++)box(g,c,x-w/2+w*i/Math.ceil(w/.68),y+.35,z+zz,.075,.73,.075);
    }
    for(const xx of [-w*.5,w*.5]){
      box(g,c,x+xx,y+.60,z,.115,.10,d);
      for(let i=0;i<=Math.ceil(d/.7);i++)box(g,c,x+xx,y+.35,z-d/2+d*i/Math.ceil(d/.7),.075,.73,.075);
    }
  }
  function stairs(g,x,z,y,w,count=5,tread=.46,rise=.15){
    for(let i=0;i<count;i++)box(g,0xa7a196,x,y+rise*(i+1)/2,z+tread*i,w,rise*(i+1),tread+.035);
  }
  function lantern(g,x,y,z){
    box(g,0x6d6960,x,y+.13,z,.54,.26,.54);
    rod(g,0x858070,[x,y+.20,z],[x,y+.94,z],.105,.10,7);
    box(g,0x8b8374,x,y+.99,z,.48,.16,.48);
    box(g,nightWindow,x,y+1.24,z,.30,.37,.30);
    for(const a of [-1,1])for(const c of [-1,1])box(g,0x574f40,x+a*.18,y+1.24,z+c*.18,.055,.42,.055);
    for(const a of [-1,1])box(g,0x5f584b,x,y+1.47,z+a*.12,.56,.12,.40,0,a*.35);
  }
  function baseGround(g,m){
    // Deep stone/soil foundation meets the graded hill behind the parking
    // wall. Keep leading edge wholly outside the driveable lot.
    box(g,0x777969,0,-1.75,m.depth*.50,m.width,3.3,m.depth);
    floor(g,greenGround,0,.018,m.depth*.50,m.width,m.depth);
    // Tree-lined hinterland beyond the precinct to avoid a clipped horizon.
    floor(g,greenGround,0,-.14,m.depth+10,m.width+18,21);
    for(let x of [-m.width*.43,m.width*.43]){
      box(g,0x827b68,x,.39,m.depth*.5,.30,.78,m.depth-.8);
      box(g,0xb4a68c,x,.83,m.depth*.5,.38,.11,m.depth-.8);
    }
    floor(g,sideMat,0,.045,3.6,7.1,7.2);
  }
  function kiyomizu(g){
    // Kakezukuri timber platform, braced grid and hipped cypress-style roof.
    box(g,0x777564,0,-.42,16,24,1.0,17.0);
    const y=4.35,cx=0,cz=15.8;
    for(let i=0;i<8;i++)for(let j=0;j<5;j++){
      const x=-10.5+i*3,z=8.4+j*3.5;
      box(g,warmWood,x,y/2,z,.40,y,.40);
      if(j<4){
        for(const v of [1.25,2.75])box(g,darkWood,x,v,z+1.75,.23,.23,3.65);
        rod(g,0x835e35,[x,.46,z],[x,3.88,z+3.5],.11,.11,5);
      }
      if(i<7){for(const v of [1.40,3.07])box(g,darkWood,x+1.5,v,z,3.10,.21,.20);}
    }
    box(g,0x4d3828,cx,y,cz,23.4,.47,18.1);
    floor(g,wood,cx,y+.25,cz,23.0,17.8);
    for(let j=0;j<19;j++)box(g,0x32251b,-11+j*1.22,y+.27,cz,.026,.025,17.7);
    rail(g,cx,y+.28,cz,23.3,17.8,0x7b5430);
    const hallZ=20,hallY=y+.28;
    box(g,cream,0,hallY+1.9,hallZ,17,3.80,8.4);
    for(let i=-7;i<=7;i++){
      const x=i*1.15;box(g,darkWood,x,hallY+1.94,hallZ-4.26,.19,3.92,.19);
      if(i<7){
        box(g,nightWindow,x+.57,hallY+2.28,hallZ-4.3,.94,1.77,.07);
        for(let k=0;k<4;k++)box(g,warmWood,x+.22+k*.23,hallY+2.28,hallZ-4.35,.055,1.79,.075);
        box(g,warmWood,x+.57,hallY+2.21,hallZ-4.36,.94,.065,.09);
      }
    }
    box(g,warmWood,0,hallY+.43,hallZ-4.38,17.1,.19,.18);
    box(g,warmWood,0,hallY+3.76,hallZ-4.32,17.4,.34,.22);
    hipRoof(g,0,hallY+3.93,hallZ,20.4,11.8,3.2,teahouseRoofMat);
    // Smaller side hall gives the large stage a recognisable temple precinct.
    box(g,0xc8b9a1,-14,1.44,28,5,2.88,5);
    hipRoof(g,-14,2.9,28,6.2,6.4,1.35);
    stairs(g,0,3.6,.02,5.2,7,.44,.16);
    for(const x of [-11.5,11.5])lantern(g,x,.03,4.2);
    siteBoard(g,5,.03,2.7,PI,'清水寺　木構の舞台',4.7,'#5b3927','#fff3cf');
    for(const [x,z,h] of [[-17,10,7],[15,9,8],[-15,30,8],[14,32,7]])tree(g,x,z,h,.05,true,x<0?'maple':'sakura');
  }
  function torii(g,x,z,h,w,angle=0){
    const a=group(g,x,0,z,angle);
    for(const side of [-1,1]){
      const xx=side*w*.43;
      rod(a,vermilion,[xx*1.08,.24,0],[xx,h-.37,0],.18*h/3.4,.15*h/3.4,9);
      rod(a,black,[xx*1.07,.03,0],[xx*1.07,.48,0],.205*h/3.4,.18*h/3.4,9);
      box(a,0x7d261b,xx,h-.62,0,.33,.19,.40);
    }
    box(a,vermilion,0,h-.79,0,w*1.05,.19,.29);
    box(a,vermilion,0,h-.23,0,w*1.12,.26,.36);
    box(a,black,0,h-.055,0,w*1.18,.10,.43);
    for(const side of [-1,1]){
      box(a,black,side*w*.57,h+.02,0,w*.18,.10,.44,0,0,side*.17);
      box(a,vermilion,side*w*.59,h-.10,0,w*.15,.13,.35,0,0,side*.13);
    }
    box(a,0xc4ab77,0,h-.49,.185,.32,.52,.045);
    box(a,0x783019,0,h-.48,.213,.18,.37,.022);
  }
  function fushimi(g){
    floor(g,sideMat,0,.05,25,5.4,44);
    torii(g,0,3.7,6.6,6.1);
    // One principal walkable corridor (28 gates) and a shorter parallel
    // gate row, representative of the famous thousands, not literal count.
    for(let i=0;i<28;i++){
      const z=8.0+i*1.23,x=-1.95+Math.sin(i*.13)*.8;
      torii(g,x,z,3.63,2.75,Math.cos(i*.13)*.065);
    }
    for(let i=0;i<23;i++)torii(g,2.35+Math.sin(i*.15)*.72,8.9+i*1.40,3.51,2.72,-.05);
    for(const side of [-1,1]){
      for(let j=0;j<12;j++)box(g,0x9a8b76,side*(4.8+.18*Math.sin(j)),.28,7+j*3.15,.39,.55,3.08);
      for(let j=0;j<5;j++)lantern(g,side*4.9,.04,7+j*7.1);
      for(let j=0;j<6;j++)tree(g,side*(7.4+(j%2)*3.5),6+j*6.4,6.2+j%3,.03,true,j%3===0?'maple':'');
    }
    stairs(g,0,.7,.01,6.1,5,.51,.14);
    siteBoard(g,7,0,2.8,PI,'伏見稲荷大社　千本鳥居',5.1,'#923c2c','#fff2d2');
  }
  function kinkaku(g){
    materials();
    // Front mirror pond, raised bank and golden pavilion beyond. Reflected
    // glow is a cheap simulated water highlight, not a new reflection pass.
    box(g,0x756c53,0,.07,13.0,28,.15,22);
    const water=context?new T.ShaderMaterial({
      side:T.DoubleSide,
      uniforms:{origin:{value:g.position.clone()},clock:waterUniforms.clock,skyCol:skyUniforms.horizonCol,night:skyUniforms.nightAmt,rain:waterUniforms.rainAmt},
      vertexShader:'varying vec3 localP;void main(){localP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 localP;
      uniform vec3 origin,skyCol;uniform float clock,night,rain;
      void main(){
        vec3 eye=cameraPosition-origin,p=localP;
        float wave=sin(p.x*2.8+p.z*8.3+clock*2.2)*.50+sin(p.x*7.9-p.z*5.1-clock*1.7)*.28;
        vec3 ray=vec3(p.x-eye.x,eye.y-p.y,p.z-eye.z);
        float t=(23.1-p.z)/max(.001,ray.z);
        vec2 q=vec2(p.x+ray.x*t,p.y+ray.y*t);
        q.x+=wave*.23;q.y+=wave*.16;
        float x=abs(q.x+1.),y=q.y;
        vec3 base=mix(vec3(.095,.23,.20),skyCol*.36,.42);
        base*=.87+.13*sin(p.z*13.+p.x*5.+clock);
        float first=step(.87,y)*step(y,3.67)*step(x,6.6);
        float mid=step(4.45,y)*step(y,7.2)*step(x,5.6);
        float top=step(8.25,y)*step(y,10.86)*step(x,3.5);
        float roof=step(3.67,y)*step(y,4.5)*step(x,7.)+step(7.2,y)*step(y,8.45)*step(x,6.)+step(10.86,y)*step(y,12.2)*step(x,4.0);
        float window=.65+.35*step(.34,fract((q.x+1.)*.72));
        vec3 reflected=vec3(.67,.59,.40)*first+vec3(1.,.67,.19)*(mid+top)*window+vec3(.15,.11,.07)*roof;
        float mask=clamp(first+mid+top+roof,0.,1.)*step(.0,t)*step(.01,ray.z);
        float ripple=.42+.24*wave+.12*sin(p.z*20.+clock);
        float fresnel=.34+.48*pow(1.-max(0.,normalize(eye-p).y),2.);
        base=mix(base,reflected*(.76+.30*night),mask*clamp(fresnel*ripple,.08,.65));
        if(rain>.01)base+=vec3(.15)*rain*pow(.5+.5*sin(length(fract(p.xz*.6)-.5)*56.-clock*4.),15.)*.25;
        gl_FragColor=vec4(max(base,vec3(.015)),1.);
      }`
    }):pondMat;
    floor(g,water,0,.176,13.0,27.4,21.5);
    for(const x of [-14,14])box(g,0xb1a08b,x,.33,13,.42,.27,22.0);
    box(g,0xb0a28d,0,.33,2.0,28,.27,.44);
    box(g,0xb1a28b,0,.33,24.0,28,.27,.44);
    if(!reflection){
      reflection=unlit(0xffd17c,{map:texture(canvas(96,160,(a,w,h)=>{
        for(let i=0;i<20;i++){let y=5+i*7.8,r=a.createRadialGradient(w/2,y,1,w/2,y,28+i*.65);r.addColorStop(0,'rgba(255,211,99,'+(0.55*(1-i/22))+')');r.addColorStop(1,'rgba(255,193,78,0)');a.fillStyle=r;a.fillRect(0,y-4,w,8);}
      })),transparent:true,opacity:.70,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    }
    if(!context)floor(g,reflection,-1,.184,14,10.5,20);
    const x=-1,z=27.5;
    box(g,0x8a806d,x,.42,z,17,.84,11);
    function level(y,w,d,h,col,tier){
      box(g,col,x,y+h*.5,z,w,h,d);
      for(const side of [-1,1]){
        const front=z+side*(d*.5+.04);
        for(let i=-3;i<=3;i++){
          const px=x+i*w*.125;box(g,tier===0?warmWood:gold,px,y+h*.50,front,.13,h,.12);
          if(i<3){box(g,glass,px+w*.0625,y+h*.56,front+side*.045,w*.091,h*.57,.035);box(g,tier===0?cream:gold,px+w*.0625,y+h*.52,front+side*.070,.10,h*.55,.05);}
        }
      }
      for(const side of [-1,1])for(let i=-2;i<=2;i++){
        const zz=z+i*d*.165;box(g,tier===0?warmWood:gold,x+side*(w*.5+.04),y+h*.50,zz,.12,h,.13);
        if(i<2)box(g,glass,x+side*(w*.5+.08),y+h*.56,zz+d*.081,.045,h*.54,d*.117);
      }
      if(tier){box(g,gold,x,y-.04,z,w+.50,.11,d+.50);rail(g,x,y-.04,z,w+.55,d+.55,gold);}
      hipRoof(g,x,y+h,z,w+1.8,d+1.7,1.15+tier*.16,tileMat);
    }
    level(.87,13.2,8.8,2.80,cream,0);
    level(4.65,10.8,7.3,2.55,gold,1);
    level(8.48,6.7,5.6,2.38,gold,2);
    // Golden phoenix silhouette at the upper roof ridge.
    rod(g,gold,[x,12.0,z],[x,12.9,z],.11,.07,7);
    oval(g,gold,x,12.95,z,.18,.35,.15);
    for(const side of [-1,1])box(g,gold,x+side*.35,13.06,z,.68,.16,.27,0,0,side*.65);
    for(const [px,pz,h] of [[-16,6,7],[-15,26,9],[16,18,7],[15,31,10],[-9,38,8],[8,37,8]])tree(g,px,pz,h,.06,true,px<0?'maple':'');
    for(const [px,pz] of [[-8,18],[8,21]]){
      oval(g,0x777869,px,.35,pz,1.7,.50,1.15,0,0,8);
      oval(g,0x698252,px,.68,pz,1.1,.23,.78,0,0,8);
    }
    siteBoard(g,7,.04,1.1,PI,'鹿苑寺　金閣と鏡湖池',5.2,'#554127','#fff2c1');
  }
  function arashiyama(g){
    floor(g,sideMat,0,.055,24.0,4.1,44);
    for(const sign of [-1,1]){
      box(g,bambooFenceMat,sign*2.55,.60,23,.17,1.14,40);
      box(g,0x84755c,sign*2.55,1.18,23,.25,.13,40);
      for(let i=0;i<22;i++)rod(g,0x67604a,[sign*2.52,.03,3+i*1.82],[sign*2.52,1.22,3+i*1.82],.040,.04,6);
      // Dense staggered, tall bamboo, one shared material batch. Actual
      // cylindrical bamboo with sparse node bands and high alpha foliage.
      for(let i=0;i<100;i++){
        const z=4+(i%20)*2.06+rand(-.55,.55),
          x=sign*(3.35+Math.floor(i/20)*1.68+rand(0,1.25)),
          h=rand(9.2,16.3),lean=rand(-1.15,1.15),
          thick=rand(.055,.12);
        rod(g,bambooMat,[x,0,z],[x+lean,h,z+rand(-.5,.5)],thick,thick*.57,6);
        for(const t of [.18,.36,.54,.72,.90])rod(g,0x586e39,[x+lean*t,h*t,z],[x+lean*t,h*t+.045,z],thick*1.10,thick*1.02,6);
        if(i%2===0){
          // Evergreen foliage remains present through R21 winter.
          for(let j=0;j<2;j++)plane(g,leaves[2],x+lean+rand(-1.1,1.1),h*.82+j*.9,z+rand(-1,1),3.6,3.1,rand(-PI,PI),-.38);
        }
      }
      for(let i=0;i<5;i++)lantern(g,sign*2.85,.03,5+i*8.0);
    }
    // Rear grove closes the straight path against a natural green backdrop.
    for(let j=0;j<18;j++){let x=-14+j*1.65;rod(g,bambooMat,[x,0,45],[x+rand(-.7,.7),rand(10,16),47],.09,.055,6);}
    for(const x of [-8,-3,3,8])tree(g,x,49,8.6,.05,true);
    siteBoard(g,5.2,.03,1.5,PI,'嵯峨野　竹林の小径',4.7,'#365b39','#f6efd0');
    box(g,0x766a52,0,.16,2.0,4.4,.20,.74);
  }
  const buildFn={temple:kiyomizu,fushimi,kinkaku,arashiyama};
  function build(id){
    if(nodes.has(id))return nodes.get(id);
    const b=spotBy(id),m=meta[id],oldSeed=seed;
    seed=(55231+b.d*131)>>>0;
    const root=group(scene,b.x,gradeY(b.d)+.04,-b.s+9.3);
    root.name='landmark-r22-'+id;
    try{baseGround(root,m);buildFn[id](root);bake(root);
      root.traverse(o=>{if(o.isMesh){o.castShadow=!o.material.transparent&&!o.material.alphaTest;o.receiveShadow=true;}});
      root.visible=false;root.updateWorldMatrix(true,true);nodes.set(id,root);stats.built=nodes.size;if(context)renderer.shadowMap.needsUpdate=true;return root;
    }catch(e){stats.errors++;console.warn('R22 landmark optional fallback',id,e);scene.remove(root);nodes.set(id,null);return null;}
    finally{seed=oldSeed;}
  }
  function update(mode,cam,p){
    if(!p)return;
    // Nearest absent landmark only; no heavy creation during first frame.
    const next=ids.filter(id=>!spotBy(id)?.archived&&!nodes.has(id)&&Math.hypot(p.x-spotBy(id).x,p.s-spotBy(id).s)<145).sort((a,b)=>Math.hypot(p.x-spotBy(a).x,p.s-spotBy(a).s)-Math.hypot(p.x-spotBy(b).x,p.s-spotBy(b).s))[0];
    if(next&&r43Budget.claim('landmark r22'))build(next);
    stats.visible=0;
    for(const [id,node] of nodes)if(node){node.visible=Math.hypot(p.x-spotBy(id).x,p.s-spotBy(id).s)<145;if(node.visible)stats.visible++;}
    const light=streetAtmosR15.brightness();
    if(nightWindow?.emissiveIntensity!==undefined)nightWindow.emissiveIntensity=.05+light*.85;
    if(gold?.emissiveIntensity!==undefined)gold.emissiveIntensity=.10+light*.62;
    if(reflection)reflection.opacity=.36+light*.44;
  }
  // Internal fixed viewpoint used for actual rendered game previews/QA.
  // It is not a gameplay camera change and never alters the route.
  function view(id,camera){
    const n=build(id),m=meta[id];if(!n)return false;n.visible=true;n.updateWorldMatrix(true,true);
    camera.position.copy(n.localToWorld(V(...m.camera)));
    camera.lookAt(n.localToWorld(V(...m.target)));sky.position.copy(camera.position);
    return true;
  }
  return {ids,stats,update,view};
})();
