'use strict';
// 天空与山脊。支持动态漂移云层、太阳光晕与多时段大气预设。
const sky = group();
const skyUniforms = {
  clock: { value: 0 },
  sunDir: { value: new T.Vector3(-0.62, 0.56, -0.55).normalize() },
  zenithCol: { value: new T.Color(0x216bb3) },
  horizonCol: { value: new T.Color(0xdbeee8) },
  cloudCol: { value: new T.Color(0xfffdf5) },
  cloudShade: { value: new T.Color(0x9cb9c9) },
  sunCol: { value: new T.Color(0xffe7aa) },
  nightAmt: { value: 0 },
  r9Cloud: {value:null}, r9CloudReady:{value:0},
};
const dome = mesh(
  sky,
  new T.SphereGeometry(1150, 56, 32),
  new T.ShaderMaterial({
    uniforms: skyUniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 dir;
 uniform float clock, nightAmt, r9CloudReady;
 uniform sampler2D r9Cloud;
 uniform vec3 sunDir, zenithCol, horizonCol, cloudCol, cloudShade, sunCol;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.5453);}
 float no(vec2 x){vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 float fbm(vec2 p){float v=0.,a=.52; for(int i=0;i<5;i++){v+=a*no(p); p=p*2.07+vec2(13.1,7.7); a*=.48;} return v;}
 void main(){
  vec3 v=normalize(dir);
  float h=max(0.,v.y);
  vec3 c=mix(horizonCol,zenithCol,smoothstep(-.02,.58,pow(h,.68)));
  float s=max(0.,dot(v,normalize(sunDir)));
  // 太阳周边 Mie 暖光晕与柔和日轮
  c+=sunCol*(.14*pow(s,5.)+.28*pow(s,40.)+.85*pow(s,350.))*(1.-nightAmt*.90);
  // 暮蓝夜景：东山上空明月清辉与微闪星辰
  if(nightAmt>.05){
    vec3 moonDir=normalize(vec3(-.36,.34,-.86));
    float m=max(0.,dot(v,moonDir));
    c+=vec3(.96,.95,.84)*nightAmt*(smoothstep(.9988,.9995,m)*1.45+pow(m,42.)*.35+pow(m,8.)*.12);
    vec2 sp=floor(v.xz/(h+.18)*72.);
    float st=hash(sp);
    if(st>.993 && h>.12){
      float tw=.55+.45*sin(clock*2.2+st*90.);
      c+=vec3(.9,.94,1.)*nightAmt*tw*smoothstep(.12,.36,h)*.85;
    }
  }
  // 轻微地平线暖雾带
  c=mix(c,mix(horizonCol,sunCol,.34*pow(s,2.)),(1.-smoothstep(0.,.26,h))*.48);
  // Photo-derived fine cloud structure, projected onto the sky sphere.
  // Native scene shader with one texture sample and no extra framebuffer.
  if(r9CloudReady>.5){
    vec2 puv=vec2(atan(v.x,-v.z)/3.14159265+.73+clock*.00009,clamp(.38+h*.69,0.,.999));
    vec3 phot=texture2D(r9Cloud,puv).rgb;
    float mask=smoothstep(.035,.58,phot.r)*smoothstep(.005,.10,h)*(.96-nightAmt*.18);
    vec3 cl=mix(cloudShade,cloudCol,smoothstep(.18,.86,phot.g));
    cl=mix(cl,cl+sunCol*.17*pow(s,2.),1.-nightAmt*.7);
    c=mix(c,cl,mask);
  }else{
  vec2 drift=vec2(clock*.0048,clock*.0019);
  vec2 uv=v.xz/(h+.085)*1.72+drift;
  float n=fbm(uv);
  float n2=fbm(uv*2.2+vec2(4.2,-2.7)-drift*.5);
  float n3=fbm(uv*4.4-vec2(2.1,5.3)+drift*.35);
  float shape=n*.64+n2*.26+n3*.10;
  float nLit=fbm(uv-normalize(sunDir.xz+vec2(.001))*.14);
  float cloudMask=smoothstep(.45,.74,shape)*smoothstep(.018,.21,h)*.94;
  float rim=clamp((n-nLit)*3.4+.62,0.,1.);
  float silverLining=smoothstep(.44,.64,shape)*(1.-smoothstep(.64,.82,shape))*pow(s,4.)*0.52;
  vec3 cl=mix(cloudShade,cloudCol,rim)+sunCol*(.36*pow(s,3.2)*(1.-shape*.26)+silverLining);
  c=mix(c,cl,cloudMask);
  }
  // 柔和微散射光晕（靠近太阳方向呈暖金通透空气感）
  c+=sunCol*pow(s,7.)*(1.-smoothstep(0.,.38,h))*.08*(1.-nightAmt*.85);
  gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(.88)),1.);
 }`,
  }),
);
const ridgeMats = [];
for (let l = 0; l < 3; l++) {
  let cv = canvas(4096, 384, (a, w, h) => {
    // 柔润手绘质感京都东山连峰：柔和圆润林冠山脊 + 重叠远山雾层 + 无垂直折痕
    const palette = [
      { top: '#64869e', mid: '#82a3b2', low: '#b8cdd3', hill: 'rgba(83,119,139,0.34)' },
      { top: '#426b62', mid: '#5e8371', low: '#94b2b4', hill: 'rgba(48,83,69,0.39)' },
      { top: '#274d3b', mid: '#426e48', low: '#829f8d', hill: 'rgba(28,66,42,0.41)' },
    ][l];
    const phases = Array.from({ length: 6 }, () => rand(0, tau));
    const freqs = [2, 3, 5, 8, 14, 24];
    const amps = [44, 32, 20, 11, 5.5, 2.2];
    const heights = new Float32Array(w);
    for (let i = 0; i < w; i++) {
      let t = (i * tau) / w,
        ht = 148 - l * 36;
      for (let j = 0; j < freqs.length; j++) ht += sin(t * freqs[j] + phases[j]) * amps[j];
      // 模拟山脊边缘柔和林木轮廓，避免折线棱角
      ht += 1.8 * sin(t * 95 + l) + 1.1 * cos(t * 163 + l * 2);
      heights[i] = max(24, min(h - 14, ht));
    }
    a.beginPath();
    a.moveTo(0, h);
    for (let i = 0; i < w; i++) a.lineTo(i, h - heights[i]);
    a.lineTo(w, h);
    a.closePath();
    const bodyGrad = a.createLinearGradient(0, h - 220, 0, h);
    bodyGrad.addColorStop(0, palette.top);
    bodyGrad.addColorStop(0.58, palette.mid);
    bodyGrad.addColorStop(1, palette.low);
    a.fillStyle = bodyGrad;
    a.fill();

    a.save();
    a.clip();
    // 柔和错落的林坡明暗与京都秋色红枫林斑（纯圆形柔光渐变，杜绝垂直条纹）
    for (let k = 0; k < 72; k++) {
      const cx = rand(0, w),
        yTop = h - heights[Math.floor(cx) % w],
        cy = yTop + rand(18, 120),
        rx = rand(45, 130),
        ry = rand(22, 58);
      const rg = a.createRadialGradient(cx, cy, 4, cx, cy, rx);
      if (l === 2 && k % 5 === 0) {
        rg.addColorStop(0, 'rgba(176,88,48,0.34)');
        rg.addColorStop(0.6, 'rgba(148,74,44,0.16)');
        rg.addColorStop(1, 'rgba(148,74,44,0)');
      } else if (k % 2 === 0) {
        rg.addColorStop(0, 'rgba(255,244,210,0.12)');
        rg.addColorStop(1, 'rgba(255,244,210,0)');
      } else {
        rg.addColorStop(0, palette.hill);
        rg.addColorStop(1, 'rgba(20,40,36,0)');
      }
      a.fillStyle = rg;
      a.beginPath();
      a.ellipse(cx, cy, rx, ry, rand(-0.22, 0.22), 0, tau);
      a.fill();
    }
    r95Scenery.ridgeArt(a,w,h,l,heights);
    // 山谷轻岚雾带
    let grad = a.createLinearGradient(0, h - 140, 0, h);
    grad.addColorStop(0, 'rgba(220,236,242,0)');
    grad.addColorStop(0.66, 'rgba(211,227,230,0.11)');
    grad.addColorStop(1, 'rgba(211,227,230,0.32)');
    a.fillStyle = grad;
    a.fillRect(0, h - 140, w, 140);
    a.restore();
  });
  // This horizon panorama spans 180 degrees of view: the generic
  // 768-wide canvas limit turned its outline into a blurred strip.
  // Downsample once to a deliberate 2048x192 source, retain mipmaps.
  const panorama=canvas(2048,192);panorama.getContext('2d').drawImage(cv,0,0,2048,192);
  const m = ink(panorama, true, { fog: false, transparent: true, depthWrite: false });
  m.map.userData.r49StaticTexture=true;cv.width=cv.height=1;
  m.map.repeat.x = 2;
  m.map.wrapT = T.ClampToEdgeWrapping;
  ridgeMats.push(m);
  let r = 820 - 120 * l;
  let obj = grid(sky, m, 220, 1, (u, v) => [
    r * sin(tau * u),
    r * (v * 0.307 - 0.023),
    -r * cos(tau * u),
  ]);
  obj.renderOrder = -25 + l;
}
// Periodic value-noise source for the water shader. Hardware interpolation
// substitutes for four hash/sine evaluations per noise octave per fragment.
const r98WaterNoise=(()=>{const n=128,bytes=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const q=Math.sin(x*37.7+y*118.3)*4321.11,i=(y*n+x)*4;bytes[i]=bytes[i+1]=bytes[i+2]=Math.round((q-Math.floor(q))*255);bytes[i+3]=255;}const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t;})();
const waterUniforms = {
  r98Noise:{value:r98WaterNoise},
  clock: { value: 0 },
  sunDir: { value: new T.Vector3(-0.62, 0.56, -0.55).normalize() },
  deepCol: { value: new T.Color(0x1f5c54) },
  skyCol: { value: new T.Color(0x6bb1cc) },
  zenithCol: { value: new T.Color(0x1d63b0) },
  fogCol: { value: new T.Color(0xd2e5ec) },
  glintCol: { value: new T.Color(0xfff2cc) },
  rainAmt: { value: 0 },
  lanternAmt: { value: 0.25 },
};
const river = new T.ShaderMaterial({
  uniforms: waterUniforms,
  side: T.DoubleSide,
  vertexShader:
    'varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;
uniform float clock, rainAmt, lanternAmt;
uniform sampler2D r98Noise;
uniform vec3 sunDir, deepCol, skyCol, zenithCol, fogCol, glintCol;
float h(vec2 p){return fract(sin(dot(p,vec2(37.7,118.3)))*4321.11);}
float n(vec2 p){vec2 a=floor(p),t=smoothstep(0.,1.,fract(p));return texture2D(r98Noise,(a+t+.5)/128.).r;}
void main(){
  vec3 v=normalize(cameraPosition-w);
  vec2 uv=w.xz;
  float w1=n(uv*vec2(.52,2.2)+vec2(clock*.58,-clock*.42));
  float w2=n(uv*vec2(1.55,5.8)+vec2(-clock*.42,clock*.38));
  float w3=n(uv*vec2(4.2,12.5)+vec2(clock*.36,-clock*.82));
  float w4=n(uv*vec2(9.2,24.0)+vec2(-clock*.62,clock*.55));
  float a=w1*.44+w2*.31+w3*.16+w4*.09;
  vec3 N=normalize(vec3(.088*(w1-.5)+.048*sin(uv.x*1.3+clock*1.15+a*2.6)+.028*(w4-.5),1.,.19*(a-.52)));
  vec3 r=reflect(-v,N);
  float fresnel=pow(1.-max(0.,dot(v,N)),3.0);
  float bankDist=abs(w.z+92.);
  float bank=smoothstep(56.,33.,bankDist);
  // 浅滩鹅卵石河床 + 动态阳光水底焦散光网
  float pebbles=n(uv*1.9)*.5+n(uv*4.8)*.5;
  float caust=pow(max(0.,1.-abs(n(uv*1.85+vec2(clock*.42,-clock*.31))-.5)*4.2),2.4)*(1.-bank)*(1.-rainAmt*.75);
  vec3 shallowCol=mix(deepCol*vec3(1.42,1.38,1.10),deepCol*vec3(1.12,1.16,.98),pebbles)+glintCol*caust*.26;
  vec3 shallow=mix(shallowCol,deepCol,bank);
  // 真实天空仰角渐变反射（天顶到地平线）
  vec3 reflSky=mix(skyCol,zenithCol,smoothstep(.04,.54,max(0.,r.y)));
  vec3 base=mix(shallow,reflSky,clamp(.22+.76*fresnel,0.,1.));
  float canopy=clamp(.58-abs(r.y)*2.8,0.,.44);
  float bridgeShade=smoothstep(13.8,5.0,abs(w.x))*.38;
  base=mix(base,deepCol*.50,canopy);
  base*=1.-bridgeShade;
  // 先斗町临水茶屋与纳凉床暖灯在水波上的摇曳金色倒影柱
  float bankGlowZone=smoothstep(34.,52.,bankDist)*smoothstep(10.,17.,abs(w.x))*smoothstep(74.,42.,abs(w.x));
  float lanternCols=pow(.5+.5*sin(w.x*.38+sin(w.z*.9+clock*1.4)*.35),4.0);
  float rippleSpark=smoothstep(.42,.78,a);
  vec3 warmRefl=vec3(1.0,.72,.32)*bankGlowZone*lanternCols*(.32+.68*rippleSpark)*lanternAmt*1.25;
  // Stretched segmented reflections from the actual row of riverside tea houses.
  float shore=abs(w.z+92.);
  float column=pow(max(0.,.5+.5*cos(w.x*1.38+(w1-.5)*1.5)),12.);
  float trail=smoothstep(17.,47.,shore)*smoothstep(59.,51.,shore);
  float extent=smoothstep(11.,17.,abs(w.x))*smoothstep(69.,49.,abs(w.x));
  float broken=smoothstep(.28,.82,w2*.54+w4*.46);
  base+=warmRefl*.64+vec3(1.,.62,.23)*column*trail*extent*(.22+.78*broken)*lanternAmt*1.25;
  // 浅滩护岸石壁边缘轻柔水花与桥墩白浪波纹
  float shoreFoam=smoothstep(54.5,58.8,bankDist)*smoothstep(.52,.82,a)*.22;
  float pierRip=0.;
  pierRip+=smoothstep(4.2,1.5,length(vec2(w.x*.45,w.z+52.)));
  pierRip+=smoothstep(4.2,1.5,length(vec2(w.x*.45,w.z+78.)));
  pierRip+=smoothstep(4.2,1.5,length(vec2(w.x*.45,w.z+106.)));
  pierRip+=smoothstep(4.2,1.5,length(vec2(w.x*.45,w.z+132.)));
  base=mix(base,vec3(.90,.95,.96),clamp(shoreFoam+pierRip*.28*smoothstep(.44,.76,a),0.,.35));
  // 烟雨模式：鸭川水面实时落雨同心涟漪
  if(rainAmt>.05){
    vec2 cell=floor(uv*.65);
    vec2 lf=fract(uv*.65)-.5;
    float ph=fract(clock*1.35+h(cell));
    float ring=abs(length(lf)-ph*.44);
    float drop=smoothstep(.045,0.,ring)*(1.-ph)*rainAmt;
    base+=vec3(.78,.86,.92)*drop*.46;
  }
  // 太阳/夕阳水面碎金粼粼反光与广域暖辉
  vec3 L=normalize(sunDir);
  float sunAlign=max(0.,dot(r,L));
  float specSun=pow(sunAlign,128.)*1.95+pow(sunAlign,22.)*.36+pow(sunAlign,5.)*.10;
  float sparkle=smoothstep(.66,.84,a)*(.28+.72*sunAlign);
  base+=glintCol*(specSun+sparkle*.42);
  float distFog=smoothstep(135.,550.,distance(cameraPosition,w));
  gl_FragColor=vec4(mix(base,fogCol,distFog),1.);
}`,
});
floor(scene, river, 0, -4.25, -92, 1250, 119);
// 轻量级京都飘落花瓣/暖光微粒（130 枚柔美花瓣贴图，几乎零开销）
const airMotes = (function () {
  if (!context) return null;
  const count = 130;
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rand(-22, 22);
    pos[i * 3 + 1] = rand(0.6, 8.5);
    pos[i * 3 + 2] = rand(-28, 12);
    phase[i] = rand(0, tau);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const dotCv = canvas(48, 48, (a) => {
    const g = a.createRadialGradient(24, 24, 2, 24, 24, 20);
    g.addColorStop(0, 'rgba(255,244,234,0.96)');
    g.addColorStop(0.45, 'rgba(255,216,204,0.72)');
    g.addColorStop(1, 'rgba(255,210,196,0)');
    a.fillStyle = g;
    a.save();
    a.translate(24, 24);
    a.rotate(0.45);
    a.scale(1.15, 0.72);
    a.beginPath();
    a.arc(0, 0, 19, 0, tau);
    a.fill();
    a.restore();
  });
  const mat = new T.PointsMaterial({
    size: 0.22,
    map: texture(dotCv),
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    color: 0xffeae0,
  });
  const pts = new T.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  return { pts, mat, pos, phase, count };
})();
// 共享暖色灯笼辉光晕材质（白天微光、黄昏与暮蓝自动点亮温馨光晕，零阴影开销）
const glowHaloMat = new T.SpriteMaterial({
  map: texture(
    canvas(128, 128, (a) => {
      const g = a.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,240,185,0.95)');
      g.addColorStop(0.32, 'rgba(255,210,122,0.60)');
      g.addColorStop(0.7, 'rgba(255,172,78,0.19)');
      g.addColorStop(1, 'rgba(255,155,65,0)');
      a.fillStyle = g;
      a.fillRect(0, 0, 128, 128);
    }),
  ),
  color: 0xffdf99,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const r97GlowNodes=[];let r97GlowFrame=0,r97GlowBudget=-1;const r97GlowPoint=V(),r98GlowScale=V();
let r98GlowBatch=null,r98GlowMat=null,r98GlowCapacity=0,r98GlowsDark=false;const r98GlowMatrix=new T.Matrix4(),r98GlowColor=new T.Color();const r98GlowStats={visible:0,draws:0};
function addLanternGlow(parent, x, y, z, scale = 1.35, dynamic=false) {
  if (!context) return null;
  const sp = new T.Sprite(glowHaloMat);
  sp.position.set(x, y, z);
  sp.scale.set(scale, scale, 1);
  sp.userData.r98DynamicGlow=dynamic;sp.visible=dynamic&&glowHaloMat.opacity>.003;
  parent.add(sp);r97GlowNodes.push(sp);
  return sp;
}
function r98GlowParentVisible(o){
  // Lazy street groups may exist off-scene or be hidden by distance LOD.
  for(let p=o.parent;p;p=p.parent){if(!p.visible)return false;if(p===scene)return true;}
  return false;
}
function r98MakeGlowBatch(n){
  if(r98GlowBatch&&r98GlowCapacity>=n)return;
  if(!r98GlowMat){
    r98GlowMat=new T.MeshBasicMaterial({map:glowHaloMat.map,color:glowHaloMat.color.clone(),
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,side:T.DoubleSide});
    // True view-facing billboards in the same main or mirror camera. The
    // hardware instance matrix supplies centre and scale; no per-sprite draw.
    r98GlowMat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
      vec2 billboardScale = vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      mvPosition.xy += transformed.xy * billboardScale;
      gl_Position = projectionMatrix * mvPosition;`);
    };
    r98GlowMat.customProgramCacheKey=()=> 'r98-static-lantern-billboard';
  }
  const cap=Math.max(64,2**Math.ceil(Math.log2(Math.max(1,n))));
  if(r98GlowBatch){scene.remove(r98GlowBatch);r98GlowBatch.geometry.dispose();r98GlowBatch.dispose?.();}
  r98GlowCapacity=cap;r98GlowBatch=new T.InstancedMesh(new T.PlaneGeometry(1,1),r98GlowMat,cap);
  r98GlowBatch.name='r98-static-lantern-glow-batch';r98GlowBatch.count=0;r98GlowBatch.frustumCulled=false;r98GlowBatch.castShadow=r98GlowBatch.receiveShadow=false;scene.add(r98GlowBatch);
}
function r97CullGlows(cam){
  if(!context||!cam)return;
  const budget=typeof r97SceneBudget==='function'?r97SceneBudget():0;
  const opacity=glowHaloMat.opacity;
  if(r98GlowMat){r98GlowMat.opacity=opacity;r98GlowMat.color.copy(glowHaloMat.color);}
  if(opacity<=.003){if(!r98GlowsDark){if(r98GlowBatch){r98GlowBatch.visible=false;r98GlowBatch.count=0;}r98GlowStats.visible=r98GlowStats.draws=0;
    for(const o of r97GlowNodes)if(o.userData.r98DynamicGlow)o.visible=false;}r98GlowsDark=true;return;}r98GlowsDark=false;
  // Static lamps are rebuilt into one transparent draw every fourth frame;
  // the moving taxi light retains its original independently tracked sprite.
  if(r97GlowBudget===budget&&r98GlowBatch?.visible&&++r97GlowFrame%4!==0)return;
  r97GlowBudget=budget;r98MakeGlowBatch(r97GlowNodes.length);
  r98GlowMat.opacity=opacity;r98GlowMat.color.copy(glowHaloMat.color);let n=0;
  for(const o of r97GlowNodes){
    if(!o.parent)continue;
    const dynamic=o.userData.r98DynamicGlow,range=(budget>=2?42:58)+o.scale.x*4;
    let show=r98GlowParentVisible(o);
    if(show){o.getWorldPosition(r97GlowPoint);show=budget===0||r97GlowPoint.distanceToSquared(cam.position)<range*range;}
    if(dynamic){o.visible=show;continue;}o.visible=false;if(!show)continue;
    // Respect streamed opacity and its parent scale, not a detached lamp.
    const fade=sat((o.material?.opacity??opacity)/Math.max(.001,opacity));
    if(fade<.015)continue;
    o.getWorldScale(r98GlowScale);r98GlowMatrix.makeScale(Math.abs(r98GlowScale.x),Math.abs(r98GlowScale.y),1).setPosition(r97GlowPoint);
    r98GlowBatch.setMatrixAt(n,r98GlowMatrix);r98GlowColor.setRGB(fade,fade,fade);r98GlowBatch.setColorAt(n,r98GlowColor);n++;
  }
  r98GlowBatch.count=n;r98GlowBatch.visible=n>0;r98GlowBatch.instanceMatrix.needsUpdate=true;
  if(r98GlowBatch.instanceColor)r98GlowBatch.instanceColor.needsUpdate=true;
  r98GlowStats.visible=n;r98GlowStats.draws=n?1:0;
}
function updateAirMotes(p) {
  if (!airMotes) return;
  const { pts, pos, phase, count } = airMotes;
  const t = p.time;
  const baseY = gradeY(-p.x);
  pts.position.set(p.x, baseY, -p.s);
  const swirl = currentAtmos === 'sunset' ? 0.014 : currentAtmos === 'day' ? 0.011 : 0.007;
  const fall = seasonR21.id==='winter'?.025:seasonR21.id==='autumn'?.014:currentAtmos === 'day' ? 0.0085 : currentAtmos === 'sunset' ? 0.011 : 0.004;
  for (let i = 0; i < count; i++) {
    const k = i * 3;
    const ph = phase[i];
    pos[k] = ((pos[k] + swirl * sin(t * 0.85 + ph) + 22) % 44) - 22;
    pos[k + 1] = ((pos[k + 1] - fall + 0.003 * cos(t * 0.9 + ph) + 8.5) % 8.5) + 0.4;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}
// 京都细雨 3D 动态雨丝系统（340 条斜落雨线，仅在烟雨氛围下启用，晴/夕/暮蓝零开销）
const rainFX = (function () {
  if (!context) return null;
  const count = 340;
  const pos = new Float32Array(count * 6);
  const spd = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = rand(-22, 22),
      y = rand(0.4, 15),
      z = rand(-28, 12);
    const k = i * 6;
    pos[k] = x;
    pos[k + 1] = y;
    pos[k + 2] = z;
    pos[k + 3] = x - 0.14;
    pos[k + 4] = y - 0.72;
    pos[k + 5] = z + 0.05;
    spd[i] = rand(14, 21);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const mat = new T.LineBasicMaterial({
    color: 0xdcebf4,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const lines = new T.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);
  return { lines, pos, spd, count };
})();
function updateRainFX(p, dt = 0.016) {
  if (!rainFX) return;
  const active = isRainR21();
  rainFX.lines.visible = active;
  if (!active) return;
  const { lines, pos, spd, count } = rainFX;
  lines.position.set(p.x, gradeY(-p.x), -p.s);
  const step = min(0.05, max(0.008, dt));
  for (let i = 0; i < count; i++) {
    const k = i * 6;
    const dy = spd[i] * step;
    const dx = dy * 0.18;
    pos[k] -= dx;
    pos[k + 1] -= dy;
    if (pos[k + 1] < 0.1) {
      pos[k] = rand(-22, 22);
      pos[k + 1] = rand(12.5, 16.5);
      pos[k + 2] = rand(-28, 12);
    }
    pos[k + 3] = pos[k] - 0.13;
    pos[k + 4] = pos[k + 1] - 0.68;
    pos[k + 5] = pos[k + 2] + 0.04;
  }
  lines.geometry.attributes.position.needsUpdate = true;
}
const grass = material(0xffffff, { map: texture(grain('738e4c', 256, 256, 22), 38, 3) }),
  sand = material(0xffffff, { map: texture(grain('a79d82', 256, 256, 24), 50, 4) }),
  revetmentStone = (function () {
    // 鸭川河岸日式石垣护岸纹理（错缝块石 + 灰缝 + 水线青苔）
    const cv = canvas(256, 128, (a, w, h) => {
      a.fillStyle = '#5c5b53';
      a.fillRect(0, 0, w, h);
      const rows = 4,
        rh = h / rows;
      for (let r = 0; r < rows; r++) {
        let x = r % 2 ? -22 : 0;
        while (x < w) {
          const bw = rand(36, 58);
          const tone = Math.floor(rand(118, 152));
          a.fillStyle = `rgb(${tone},${tone - 2},${tone - 9})`;
          a.fillRect(x + 2, r * rh + 2, bw - 3, rh - 3);
          a.fillStyle = 'rgba(255,250,238,0.16)';
          a.fillRect(x + 2, r * rh + 2, bw - 3, 2);
          x += bw;
        }
      }
      const moss = a.createLinearGradient(0, h * 0.52, 0, h);
      moss.addColorStop(0, 'rgba(42,60,40,0)');
      moss.addColorStop(1, 'rgba(34,54,34,0.48)');
      a.fillStyle = moss;
      a.fillRect(0, 0, w, h);
    });
    const map = texture(cv, 150, 1);
    return context
      ? new T.MeshStandardMaterial({ color: 0xffffff, map, bumpMap: map, bumpScale: 0.04, roughness: 0.9, side: T.DoubleSide })
      : material(0xffffff, { map });
  })();
// 京都河岸苔藓庭园草坪 PBR 材质（告别大片纯色平涂绿地，含草叶细纹、三叶草与自然深浅斑块）
const kyotoLawnMat = (function () {
  const cv = canvas(512, 512, (a, w, h) => {
    a.fillStyle = '#677c48';
    a.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const cx = rand(0, w),
        cy = rand(0, h),
        r = rand(28, 92);
      const rg = a.createRadialGradient(cx, cy, 4, cx, cy, r);
      rg.addColorStop(0, i % 2 ? 'rgba(72,96,46,0.34)' : 'rgba(128,148,78,0.28)');
      rg.addColorStop(1, 'rgba(100,120,70,0)');
      a.fillStyle = rg;
      a.beginPath();
      a.arc(cx, cy, r, 0, tau);
      a.fill();
    }
    for (let i = 0; i < 6500; i++) {
      const gx = rand(0, w),
        gy = rand(0, h);
      a.fillStyle = pick(['#546b38', '#789150', '#8ba45c', '#45592f', '#92a460']);
      a.fillRect(gx, gy, rand(1.5, 3.2), rand(4, 9));
    }
  });
  const map = texture(cv, 68, 26);
  return context
    ? new T.MeshStandardMaterial({
        color: 0xffffff,
        map,
        bumpMap: map,
        bumpScale: 0.035,
        roughness: 0.94,
        metalness: 0.01,
        side: T.DoubleSide,
      })
    : material(0xffffff, { map });
})();
for (let [s, sign] of [
  [33, 1],
  [151, -1],
]) {
  if (sign === 1) floor(scene, kyotoLawnMat, 0, -0.27, -s + sign * 220, 1200, 440);
  else
    for (let [a, b, c, d] of [
      [-600, -85, 151, 591],
      [-45, 600, 151, 591],
      [-85, -45, 151, 208],
      [-85, -45, 227, 591],
    ])
      floor(scene, kyotoLawnMat, (a + b) / 2, -0.27, -(c + d) / 2, b - a, d - c);
  box(scene, revetmentStone, 0, -2.25, -s + sign, 1200, 4, 2);
  floor(scene, grass, 0, -3.32, -s - sign * 5, 610, 11);
  // Distinct Kamogawa river profile: sloping grass shoulder behind the
  // lower pedestrian walk. Built as a single ribbon on the water side
  // of the existing revetment, below road/bridge grade; not a collider.
  const shoulder=group();
  grid(shoulder,kyotoLawnMat,62,3,(u,v)=>[(u-.5)*610,-.26-2.98*v,-s-sign*(1.13+1.72*v)]);
  bake(shoulder);shoulder.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
  floor(scene, sand, 0, -3.29, -s - sign * 4.5, 610, 3.6);
  let bank = group();
  for (let i = 0; i < 205; i++) {
    let x = rand(-170, 170);
    oval(
      bank,
      pick([0x969685, 0x77786b, 0xb2a587]),
      x,
      -4,
      -s - sign * rand(9, 14),
      rand(0.4, 1.65),
      rand(0.34, 0.83),
      rand(0.43, 1.75),
      0,
      0,
      6,
    );
  }
  bake(bank);
}
// 鸭川起点公园西侧修剪圆润的京都杜鹃灌木球（刈り込み）与低矮石桩（完全位于停车场外侧，不占车位）
{
  const parkShrubs = group();
  for (let [sx, sz, sr, col] of [
    [-17.8, -12, 1.05, 0x3b6331],
    [-19.2, -10.5, 0.78, 0x4e7939],
    [-18.0, -2, 1.15, 0x3f6932],
    [-19.6, -0.3, 0.82, 0x56823e],
    [-18.2, 10, 1.08, 0x395f2f],
    [-19.5, 11.4, 0.76, 0x4d7738],
    [-18.5, -21, 1.12, 0x426b34],
    [-20.2, -22.2, 0.85, 0x56803d],
    [10.2, -14, 0.95, 0x3d6532],
    [11.6, -15.4, 0.72, 0x547e3c],
    [10.4, -2, 1.02, 0x3a6130],
  ]) {
    oval(parkShrubs, col, sx, 0.34, sz, sr, sr * 0.62, sr * 0.94, 0, 0, 10);
    shadow(parkShrubs, sx, sz, sr * 2.1, sr * 1.9, -0.22);
  }
  bake(parkShrubs);
}
// 鸭川纳凉床（川床木平台）与河岸等间隔坐人、堤岸散步人（全部简模+静态合批）
const kawadoko = group();
const deckWood = material(0x7c5338),
  stiltWood = material(0x473123),
  bambooRail = material(0xb99e6e),
  tatamiRed = material(0x9a372c),
  tatamiCream = material(0xe4d7b2),
  kawaLantern = unlit(0xffe7a8);
// 先斗町/木屋町临水木造料亭高清立面材质（烧杉木板 + 暖光障子窗格 + 竹帘 + 檐下阴影，告别单调深盒）
const teahouseFacadeMat = (function () {
  const cv = canvas(384, 256, (a, w, h) => {
    // 传统烧杉木深褐墙体底色 + 竖向木板拼缝
    a.fillStyle = '#3d2c21';
    a.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      const shade = Math.floor(rand(-10, 12));
      a.fillStyle = `rgb(${61 + shade},${44 + Math.floor(shade * 0.7)},${33 + Math.floor(shade * 0.5)})`;
      a.fillRect(x, 0, 7, h);
      a.fillStyle = 'rgba(18,12,8,0.42)';
      a.fillRect(x + 7, 0, 1, h);
    }
    // 顶部檐口阴影与层间木梁
    const topSh = a.createLinearGradient(0, 0, 0, 34);
    topSh.addColorStop(0, 'rgba(14,10,8,0.72)');
    topSh.addColorStop(1, 'rgba(14,10,8,0)');
    a.fillStyle = topSh;
    a.fillRect(0, 0, w, 34);
    a.fillStyle = '#2a1d15';
    a.fillRect(0, 126, w, 12);
    a.fillStyle = '#5a4130';
    a.fillRect(0, 124, w, 3);
    // 二层错落温暖障子推拉窗（暖金渐变发光 + 精致木质窗棂）
    for (let c = 0; c < 4; c++) {
      const wx = 18 + c * 90;
      const litWin = c !== 2;
      const wg = a.createLinearGradient(wx, 34, wx, 114);
      if (litWin) {
        wg.addColorStop(0, '#c89a56');
        wg.addColorStop(0.45, '#f2cc82');
        wg.addColorStop(1, '#ffe4a8');
      } else {
        wg.addColorStop(0, '#4d4136');
        wg.addColorStop(1, '#755c42');
      }
      a.fillStyle = wg;
      a.fillRect(wx, 34, 70, 78);
      // 精致日式组子障子木格
      a.fillStyle = '#332218';
      for (let gx = wx; gx <= wx + 70; gx += 14) a.fillRect(gx, 34, 2.2, 78);
      for (let gy = 34; gy <= 112; gy += 19.5) a.fillRect(wx, gy, 70, 2.2);
      // 下方矮木格护栏（高欄）
      a.fillStyle = '#2c1e16';
      a.fillRect(wx - 4, 98, 78, 4);
      for (let rx = wx; rx <= wx + 70; rx += 9) a.fillRect(rx, 98, 2.5, 18);
    }
    // 一层木格拉门 + 隐约温暖茶室透光
    for (let c = 0; c < 4; c++) {
      const wx = 18 + c * 90;
      const wg = a.createLinearGradient(wx, 150, wx, 240);
      wg.addColorStop(0, '#8d6438');
      wg.addColorStop(0.55, '#d8a962');
      wg.addColorStop(1, '#b68646');
      a.fillStyle = wg;
      a.fillRect(wx, 150, 70, 88);
      a.fillStyle = '#2d1e15';
      for (let gx = wx; gx <= wx + 70; gx += 8) a.fillRect(gx, 150, 3, 88);
      a.fillRect(wx, 194, 70, 4);
    }
    // 墙脚深色石基阴影
    const botSh = a.createLinearGradient(0, h - 28, 0, h);
    botSh.addColorStop(0, 'rgba(15,12,10,0)');
    botSh.addColorStop(1, 'rgba(15,12,10,0.58)');
    a.fillStyle = botSh;
    a.fillRect(0, h - 28, w, 28);
  });
  const map = texture(cv, 1, 1);
  return context
    ? new T.MeshStandardMaterial({
        color: 0xffffff,
        map,
        bumpMap: map,
        bumpScale: 0.028,
        roughness: 0.78,
        metalness: 0.05,
        emissive: new T.Color(0x523414),
        emissiveMap: map,
        emissiveIntensity: 0.48,
        side: T.DoubleSide,
      })
    : material(0xffffff, { map });
})();
const teahouseRoofMat = (function () {
  const cv = canvas(256, 256, (a, w, h) => {
    a.fillStyle = '#363b40';
    a.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const g = a.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#24282c');
      g.addColorStop(0.45, '#525860');
      g.addColorStop(0.72, '#3d4249');
      g.addColorStop(1, '#22262a');
      a.fillStyle = g;
      a.fillRect(x, 0, 16, h);
    }
    for (let y = 0; y < h; y += 22) {
      a.fillStyle = 'rgba(16,18,22,0.45)';
      a.fillRect(0, y, w, 3);
      a.fillStyle = 'rgba(215,224,234,0.14)';
      a.fillRect(0, y + 3, w, 2);
    }
  });
  const map = texture(cv, 3, 2);
  return registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xffffff,
          map,
          bumpMap: map,
          bumpScale: 0.036,
          roughness: 0.56,
          metalness: 0.14,
          envMap: environment,
          envMapIntensity: 0.52,
          side: T.DoubleSide,
        })
      : material(0xffffff, { map }),
  );
})();
for (let [zEdge, dir] of [
  [-36.5, -1],
  [-147.5, 1],
]) {
  for (let [x0, w] of [
    [-58, 17],
    [-36, 15],
    [-19, 10],
    [18, 13],
    [36, 16],
  ]) {
    const zMid = zEdge + dir * 3.4;
    // 主木平台与撑水高脚木桩
    box(kawadoko, deckWood, x0, -0.58, zMid, w, 0.22, 6.6);
    for (let px = -w / 2 + 1; px <= w / 2 - 0.8; px += 3.6) {
      for (let pz of [-2.8, 0, 2.8]) {
        rod(kawadoko, stiltWood, [x0 + px, -4.35, zMid + pz], [x0 + px, -0.62, zMid + pz], 0.11, 0.11, 6);
      }
    }
    // 临水竹栏杆与暖灯
    box(kawadoko, bambooRail, x0, 0.18, zMid + dir * 3.2, w, 0.08, 0.08);
    box(kawadoko, bambooRail, x0, -0.18, zMid + dir * 3.2, w, 0.07, 0.07);
    for (let px = -w / 2 + 0.5; px <= w / 2 - 0.4; px += 2.6) {
      rod(kawadoko, stiltWood, [x0 + px, -0.52, zMid + dir * 3.2], [x0 + px, 0.3, zMid + dir * 3.2], 0.045, 0.045, 5);
    }
    // 席位矮桌与红白座垫
    for (let px = -w / 2 + 2.8; px <= w / 2 - 2.4; px += 4.6) {
      box(kawadoko, tatamiRed, x0 + px, -0.44, zMid + dir * 0.4, 2.9, 0.06, 2.3);
      box(kawadoko, stiltWood, x0 + px, -0.22, zMid + dir * 0.4, 1.45, 0.34, 0.92);
      box(kawadoko, tatamiCream, x0 + px - 1.05, -0.39, zMid + dir * 0.4, 0.52, 0.07, 0.52);
      box(kawadoko, tatamiCream, x0 + px + 1.05, -0.39, zMid + dir * 0.4, 0.52, 0.07, 0.52);
      // 川床提灯小柱
      rod(kawadoko, stiltWood, [x0 + px + 1.8, -0.5, zMid + dir * 2.9], [x0 + px + 1.8, 1.55, zMid + dir * 2.9], 0.04, 0.04, 5);
      oval(kawadoko, kawaLantern, x0 + px + 1.8, 1.48, zMid + dir * 2.9, 0.16, 0.24, 0.16, 0, 0, 8);
      addLanternGlow(scene, x0 + px + 1.8, 1.48, zMid + dir * 2.9, 1.4);
    }
    // 鸭川纳凉床后方正宗先斗町/木屋町临水双层木造茶屋料亭（烧杉木格 + 障子暖窗 + 本瓦飞檐）
    const thZ = zEdge - dir * 3.8;
    const thH = 6.2 + (abs(x0) % 2.1);
    box(kawadoko, teahouseFacadeMat, x0, thH * 0.5 - 0.3, thZ, w * 0.94, thH, 5.4);
    if(typeof routeShopR13!=='undefined')routeShopR13.registerRiver(x0,thZ,w*.94,thH,dir); // existing water-facing façade only
    // 二层外挑木质高栏与红白和风灯笼串
    box(kawadoko, 0x3b271c, x0, 2.92, thZ + dir * 2.92, w * 0.92, 0.12, 0.42);
    for (let lx = -w * 0.36; lx <= w * 0.36; lx += 2.2) {
      oval(kawadoko, abs(Math.round(lx)) % 2 === 0 ? kawaLantern : 0xd24836, x0 + lx, 2.48, thZ + dir * 3.05, 0.14, 0.21, 0.14, 0, 0, 8);
    }
    // 本瓦挑檐腰檐 + 双坡歇山瓦顶 + 屋脊收边
    box(kawadoko, teahouseRoofMat, x0, 2.78, thZ + dir * 3.02, w * 1.0, 0.18, 1.38, 0, dir * 0.24);
    box(kawadoko, teahouseRoofMat, x0, thH - 0.12, thZ, w * 1.08, 0.38, 6.9);
    box(kawadoko, teahouseRoofMat, x0, thH + 0.38, thZ, w * 0.88, 0.5, 4.9);
    box(kawadoko, teahouseRoofMat, x0, thH + 0.82, thZ, w * 0.68, 0.36, 2.5);
    box(kawadoko, 0x5c6268, x0, thH + 1.05, thZ, w * 0.68, 0.16, 0.36);
    // 鸭川水面上的先斗町茶屋暖灯倒影光斑（黄昏与暮蓝时随水波摇曳）
    addLanternGlow(scene, x0, -4.15, zMid + dir * 4.8, 5.8);
  }
}
// 鸭川标志性浅滩「跳石（飛び石）」、水边白鹭与河岸低矮灌木丛
const riverDecor = group();
for (let [sx, sz] of [
  [-26, -48], [-22.6, -49.2], [-19.4, -48.5], [-16.2, -49.8],
  [18, -136], [21.3, -135], [24.7, -136.2], [28.1, -135.4],
]) {
  oval(riverDecor, 0x9b988b, sx, -4.16, sz, 0.92, 0.22, 0.72, 0, 0, 8);
  oval(riverDecor, 0xb5b1a4, sx, -4.06, sz, 0.78, 0.08, 0.6, 0, 0, 8);
}
// 3 只立于鸭川浅滩的白鹭（极简低多边形，京都河岸实景招牌）
for (let [hx, hz, hry] of [
  [-19.5, -47.2, 0.6],
  [21.5, -133.8, -1.2],
  [31.5, -51.5, 2.3],
]) {
  let h = group(riverDecor, hx, -4.18, hz, hry);
  rod(h, 0x3b3d38, [-0.05, 0, 0], [-0.04, 0.42, 0], 0.015, 0.012, 5);
  rod(h, 0x3b3d38, [0.05, 0, 0], [0.04, 0.42, 0], 0.015, 0.012, 5);
  oval(h, 0xf6f6f0, 0, 0.56, 0, 0.14, 0.16, 0.26, -0.2, 0, 8);
  rod(h, 0xf6f6f0, [0, 0.64, -0.14], [0, 0.92, -0.24], 0.045, 0.032, 6);
  oval(h, 0xf6f6f0, 0, 0.94, -0.26, 0.055, 0.05, 0.07, 0, 0, 6);
  rod(h, 0xd89d3a, [0, 0.93, -0.3], [0, 0.91, -0.45], 0.016, 0.004, 5);
}
// 河岸灌木与草丛柔和过渡带
for (let zB of [-38.2, -145.8]) {
  for (let i = 0; i < 24; i++) {
    const bx = rand(-78, 78);
    if (abs(bx) < 9.5) continue;
    oval(riverDecor, pick([0x4c7138, 0x5d8241, 0x3e5e32]), bx, -3.15, zB + rand(-1.2, 1.2), rand(0.65, 1.5), rand(0.38, 0.72), rand(0.6, 1.25), 0, 0, 7);
  }
}
// 鸭川浅滩停泊的两艘传统京都木造和船（和船 + 红毯坐席 + 撑篙竹竿）
for (let [bx, bz, bry] of [
  [-34, -46.5, 0.14],
  [30, -138.2, PI - 0.18],
]) {
  let boat = group(riverDecor, bx, -4.16, bz, bry);
  box(boat, 0x6b472e, 0, 0.14, 0, 5.2, 0.34, 1.38);
  box(boat, 0x805638, -2.75, 0.24, 0, 0.95, 0.3, 1.05, 0, 0, -0.22);
  box(boat, 0x805638, 2.75, 0.24, 0, 0.95, 0.3, 1.05, 0, 0, 0.22);
  box(boat, 0xa8362a, 0, 0.33, 0, 2.9, 0.08, 1.06);
  rod(boat, 0xb89f68, [-1.8, 0.42, 0.48], [2.4, 0.42, 0.48], 0.032, 0.024, 6);
}
bake(riverDecor);
// 鸭川上空盘旋滑翔的京都鸢鸟 / 河鸥（6 只，柔缓振翅盘旋，增添鲜活呼吸感）
const riverBirds = [];
for (let i = 0; i < 6; i++) {
  const b = group(scene);
  const wingCol = i % 2 === 0 ? 0xf2f2ec : 0x4b423a;
  const lw = box(b, wingCol, -0.32, 0, 0, 0.62, 0.03, 0.18, 0, 0, 0.14);
  const rw = box(b, wingCol, 0.32, 0, 0, 0.62, 0.03, 0.18, 0, 0, -0.14);
  box(b, wingCol, 0, 0, 0, 0.14, 0.09, 0.34);
  riverBirds.push({
    g: b,
    lw,
    rw,
    cx: (i - 2.5) * 26,
    cz: -92 + (i % 3 - 1) * 24,
    rx: 18 + (i % 3) * 11,
    rz: 12 + (i % 2) * 9,
    y: 16 + i * 3.2,
    spd: 0.24 + (i % 3) * 0.06,
    ph: i * 1.17,
  });
}
function updateRiverBirds(t) {
  for (let b of riverBirds) {
    const a = t * b.spd + b.ph;
    const x = b.cx + cos(a) * b.rx;
    const z = b.cz + sin(a) * b.rz;
    b.g.position.set(x, b.y + sin(t * 1.1 + b.ph) * 0.85, z);
    b.g.rotation.y = Math.atan2(-sin(a) * b.rx, cos(a) * b.rz) + PI;
    const flap = sin(t * 5.2 + b.ph) * 0.28 * (sin(t * 0.6 + b.ph) > 0.25 ? 1 : 0.18);
    b.lw.rotation.z = 0.12 + flap;
    b.rw.rotation.z = -0.12 - flap;
    b.g.visible = typeof state === 'undefined' || !state || state.s < 210;
  }
}
// 河岸「鸭川等间隔」坐着看水的游人（低多边形简模）
function seatedPerson(g, x, y, z, ry, shirt, pants) {
  let m = group(g, x, y, z, ry);
  box(m, pants, 0, 0.16, 0.16, 0.34, 0.18, 0.48);
  box(m, pants, 0, 0.09, 0.44, 0.3, 0.14, 0.24);
  box(m, shirt, 0, 0.48, -0.02, 0.36, 0.48, 0.22);
  oval(m, 0xe4b894, 0, 0.85, 0, 0.11, 0.13, 0.11, 0, 0, 8);
  oval(m, 0x2d241e, 0, 0.9, -0.02, 0.115, 0.09, 0.115, 0, 0, 8);
}
const riverShirts = [0xeae3d1, 0x486d80, 0xc97b63, 0x527359, 0xd8b47c, 0x625a7a];
for (let [x, z, ry] of [
  [-28, -39.2, PI],
  [-27.1, -39.2, PI],
  [-16.5, -39.3, PI],
  [-15.6, -39.3, PI],
  [14.2, -39.1, PI],
  [15.1, -39.1, PI],
  [24.5, -39.2, PI],
  [-21.5, -144.8, 0],
  [-20.6, -144.8, 0],
  [17.8, -144.7, 0],
  [28.5, -144.8, 0],
]) {
  seatedPerson(kawadoko, x, -3.32, z, ry, pick(riverShirts), 0x343c44);
}
bake(kawadoko);
// 堤岸步道散步人已升级为 traffic.js 中的真实关节仿生步态行人（riverBankStrollers），此处保留空兼容钩子。
function updateBankWalkers() {}
// 全线树叶与鸭川垂柳 GPU 实时微风摇曳统一时钟（零 CPU 开销）
const foliageWind = { value: 0 };
function attachWindSway(mat, ampScale = 1.0, droop = false) {
  if (!context || !mat || !mat.isMaterial) return mat;
  mat.customProgramCacheKey = () => (droop ? 'wind_droop_' : 'wind_canopy_') + ampScale;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = foliageWind;
    shader.vertexShader = 'uniform float uWind;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      droop
        ? `#include <begin_vertex>
           float wPh = position.x * 0.45 + position.z * 0.42;
           float tipW = (1.0 - uv.y) * ${(0.14 * ampScale).toFixed(4)};
           transformed.x += sin(uWind * 1.6 + wPh) * tipW;
           transformed.z += cos(uWind * 1.25 + wPh * 1.1) * tipW * 0.72;`
        : `#include <begin_vertex>
           float wPh = position.x * 0.48 + position.z * 0.41 + position.y * 0.55;
           float wAmp = clamp((position.y - 1.6) * ${(0.015 * ampScale).toFixed(4)}, 0.0, ${(0.11 * ampScale).toFixed(4)});
           transformed.x += sin(uWind * 1.48 + wPh) * wAmp;
           transformed.z += cos(uWind * 1.15 + wPh * 1.18) * wAmp * 0.75;`,
    );
  };
  return mat;
}
// 512 级精细微距植物树叶贴图（通透枝梢缝隙 + 清晰单叶轮廓 + 枝心暗影/叶尖受光层次，彻底告别圆团色块感）
function foliage(tints, emissiveHex = 0x142416, kind = 'broad') {
  const cv = canvas(512, 512, (a, w, h) => {
    function drawLeaf(lx, ly, r, ang, col, hiCol) {
      a.save();
      a.translate(lx, ly);
      a.rotate(ang);
      a.fillStyle = col;
      if (kind === 'maple') {
        // 精致五裂京都红枫（紅葉），细尖掌裂轮廓
        a.beginPath();
        for (let p = 0; p < 10; p++) {
          const rad = p % 2 === 0 ? r * (p === 0 ? 1.22 : p === 2 || p === 8 ? 0.98 : 0.74) : r * 0.3;
          const th = -PI / 2 + (p * tau) / 10;
          if (p === 0) a.moveTo(cos(th) * rad, sin(th) * rad);
          else a.lineTo(cos(th) * rad, sin(th) * rad);
        }
        a.closePath();
        a.fill();
        if (hiCol) {
          a.fillStyle = hiCol;
          a.beginPath();
          a.arc(0, -r * 0.35, r * 0.24, 0, tau);
          a.fill();
        }
      } else if (kind === 'ginkgo') {
        // 精致扇形缺裂银杏叶（銀杏）
        a.beginPath();
        a.moveTo(0, r * 0.6);
        a.quadraticCurveTo(-r * 0.98, -r * 0.16, -r * 0.68, -r * 0.88);
        a.lineTo(-r * 0.08, -r * 0.62);
        a.lineTo(0, -r * 0.42);
        a.lineTo(r * 0.08, -r * 0.62);
        a.lineTo(r * 0.68, -r * 0.88);
        a.quadraticCurveTo(r * 0.98, -r * 0.16, 0, r * 0.6);
        a.closePath();
        a.fill();
      } else if (kind === 'sakura') {
        // 精致五瓣缺口染井吉野樱花簇（花瓣轻盈通透 + 淡绯花蕊）
        for (let p = 0; p < 5; p++) {
          const th = (p * tau) / 5;
          a.beginPath();
          a.ellipse(cos(th) * r * 0.44, sin(th) * r * 0.44, r * 0.42, r * 0.25, th, 0, tau);
          a.fill();
        }
        a.fillStyle = 'rgba(214,98,128,0.62)';
        a.beginPath();
        a.arc(0, 0, r * 0.17, 0, tau);
        a.fill();
      } else {
        // 尖椭圆锯齿感京都榉叶/楠叶 + 中脉受光细线
        a.beginPath();
        a.moveTo(-r * 1.18, 0);
        a.quadraticCurveTo(0, -r * 0.56, r * 1.18, 0);
        a.quadraticCurveTo(0, r * 0.56, -r * 1.18, 0);
        a.closePath();
        a.fill();
        a.fillStyle = 'rgba(255,252,226,0.18)';
        a.fillRect(-r * 0.65, -0.5, r * 1.2, 1.0);
      }
      a.restore();
    }
    function twig(x, y, ang, len, level) {
      let X = x + cos(ang) * len,
        Y = y + sin(ang) * len;
      a.strokeStyle = kind === 'sakura' ? '#4d3a36' : '#45382a';
      a.lineWidth = level * 1.25 + 0.65;
      a.lineCap = 'round';
      a.beginPath();
      a.moveTo(x, y);
      a.lineTo(X, Y);
      a.stroke();
      if (level > 0) {
        for (let k of [-1, 0, 1]) twig(X, Y, ang + k * rand(0.38, 0.96), len * rand(0.56, 0.8), level - 1);
      }
      if (level < 3) {
        // 枝梢外圈略微疏朗留出自然天空缝隙，枝叉内侧略深增强立体景深
        const cnt = level === 0 ? (kind === 'sakura' ? 16 : 18) : 14;
        for (let i = 0; i < cnt; i++) {
          const rad = level === 0 ? 28 : 22;
          const lx = X + rand(-rad, rad),
            ly = Y + rand(-rad * 0.9, rad * 0.9);
          const distEdge = Math.hypot(lx - w * 0.5, ly - h * 0.46) / (w * 0.48);
          if (distEdge > 0.96) continue;
          const litBias = sat(1 - ly / h + (distEdge - 0.4) * 0.25);
          const idx =
            litBias > 0.66
              ? Math.floor(rand(0, min(2, tints.length)))
              : litBias > 0.36
                ? Math.floor(rand(1, min(4, tints.length)))
                : Math.floor(rand(max(0, tints.length - 2), tints.length));
          const lr = kind === 'sakura' ? rand(5.2, 9.4) : kind === 'maple' ? rand(5.8, 10.6) : rand(4.8, 9.2);
          drawLeaf(lx, ly, lr, rand(-PI, PI), tints[idx] || pick(tints), litBias > 0.72 ? 'rgba(255,244,210,0.16)' : null);
        }
      }
    }
    for (let k = -2; k <= 2; k++) twig(w * 0.5, h * 0.78, -PI / 2 + k * 0.64, 86, 3);
  });
  const map = texture(cv, 1, 1);
  const mat = context
    ? new T.MeshStandardMaterial({
        color: 0xffffff,
        map,
        vertexColors: true,
        alphaTest: 0.38,
        roughness: 0.76,
        metalness: 0.02,
        emissive: new T.Color(emissiveHex),
        emissiveIntensity: 0.26,
        side: T.DoubleSide,
      })
    : ink(cv, false, { alphaTest: 0.38, emissive: new T.Color(emissiveHex), emissiveIntensity: 0.35 });
  return attachWindSway(mat, kind === 'sakura' ? 1.15 : 1.0, false);
}
const leaves = [
  foliage(['#78a650', '#58893f', '#3d6e34', '#2a552b', '#1c3c24'], 0x112113, 'broad'),
  foliage(['#cce064', '#a8c648', '#83a839', '#61892f', '#466a26'], 0x192610, 'broad'),
  foliage(['#8eb858', '#6c9942', '#4f7f38', '#386331', '#254827'], 0x132213, 'broad'),
  // 京都五裂红枫树冠
  foliage(['#ee924e', '#d66634', '#b44127', '#8b2d20', '#661e18'], 0x26110a, 'maple'),
  // 京都扇形金银杏树冠
  foliage(['#fbd95c', '#e8ba3a', '#cc9826', '#a8781c', '#7f5914'], 0x281f08, 'ginkgo'),
  // 京都五瓣染井吉野樱花树冠（轻盈雪粉层次）
  foliage(['#ffffff', '#ffeaf1', '#facad9', '#ea9fb9', '#ce7d9b'], 0x2a1820, 'sakura'),
];
for(let i=0;i<leaves.length;i++)cinematicArt.registerFoliage(leaves[i],i<3?0:i-2);
// 共享真 3D 4 瓣外拱穹顶叶簇几何体（带球面外向法线 + 真实逐顶点 3D 环境遮蔽色 AO：顶梢受光温暖、内腔底部深邃入影）
const leafBoughGeo = (function () {
  const pos = [],
    norm = [],
    uv = [],
    col = [],
    idx = [];
  let base = 0;
  const shells = [
    { ry: 0, tilt: 0.16, lift: 0.06, sc: 1.04 },
    { ry: PI * 0.25, tilt: -0.2, lift: 0.0, sc: 0.96 },
    { ry: PI * 0.5, tilt: 0.18, lift: 0.05, sc: 1.02 },
    { ry: PI * 0.75, tilt: -0.15, lift: -0.04, sc: 0.94 },
  ];
  for (let sh of shells) {
    const cr = cos(sh.ry),
      sr = sin(sh.ry),
      ct = cos(sh.tilt),
      st = sin(sh.tilt);
    for (let j = 0; j <= 2; j++) {
      for (let i = 0; i <= 2; i++) {
        const u = i / 2,
          v = j / 2;
        const lx = (u - 0.5) * 1.18 * sh.sc;
        const ly = (v - 0.5) * 1.06 * sh.sc;
        const r2 = ((u - 0.5) * 2) ** 2 + ((v - 0.5) * 2) ** 2;
        const arch = 0.3 * max(0, 1 - r2 * 0.56);
        const lz = arch;
        const ty = ly * ct - lz * st + sh.lift;
        const tz = ly * st + lz * ct;
        const px = lx * cr + tz * sr;
        const py = ty;
        const pz = -lx * sr + tz * cr;
        pos.push(px, py, pz);
        // 球面外向偏上法线，让整簇 3D 叶片平滑吃光，彻底告别硬交叉折痕
        const n = V(px * 0.92, py + 0.58, pz * 0.92).normalize();
        norm.push(n.x, n.y, n.z);
        uv.push(u, v);
        // 逐顶点 3D 体积环境遮蔽（底部阴凉偏深 0.56，顶梢受光微暖 1.14）
        const ao = sat(0.62 + v * 0.48 + min(0.14, sqrt(r2) * 0.1), 0.52, 1.16);
        col.push(ao * (0.97 + v * 0.06), ao, ao * (1.03 - v * 0.05));
      }
    }
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 2; i++) {
        const t = base + j * 3 + i;
        idx.push(t, t + 1, t + 4, t, t + 4, t + 3);
      }
    }
    base += 9;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
})();
const barkMap = texture(grain('4b3b2e', 128, 256, 19, 'wood'), 1, 2),
  barkMat = context
    ? new T.MeshStandardMaterial({
        color: 0xffffff,
        map: barkMap,
        bumpMap: barkMap,
        bumpScale: 0.048,
        roughness: 0.92,
        metalness: 0.02,
        side: T.DoubleSide,
      })
    : material(0xffffff, { map: barkMap });
const treeShadow = unlit(0x1d2b3a, {
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
  map: texture(
    canvas(512, 512, (a) => {
      for (let j = 0; j < 56; j++) {
        a.save();
        a.translate(rand(90, 418), rand(100, 410));
        a.rotate(rand(-3, 3));
        a.drawImage(leaves[0].map.image, -100, -100, 200, 200);
        a.restore();
      }
    }),
  ),
});
function tree(g, x, z, h = 8, y = 0.15, far = false, forceKind = '', keepSeed = false) {
  if(!g.userData.r45Prototype)r45SolidPost(g,x,y,z,h*.046,'tree');
  let rTone = rand();
  let isSakura = forceKind === 'sakura' || (!forceKind && rTone > 0.92);
  let isMaple = !isSakura && (forceKind === 'maple' || (!forceKind && rTone > 0.84));
  let isGinkgo = !isSakura && !isMaple && (forceKind === 'ginkgo' || (!forceKind && rTone > 0.74));
  // 有机弯曲树干 + 外扩根盘 + 露枝多级分叉（彻底移除实心球块，让真实枝桠在通透叶冠下隐约可见）
  const leanX = rand(-0.26, 0.26),
    leanZ = rand(-0.26, 0.26);
  const midX = x + leanX * 0.45,
    midY = y + h * 0.37,
    midZ = z + leanZ * 0.45;
  const topX = x + leanX,
    topY = y + h * 0.66,
    topZ = z + leanZ;
  rod(g, barkMat, [x, y - 0.04, z], [x + leanX * 0.14, y + h * 0.14, z + leanZ * 0.14], h * 0.046, h * 0.03, 7);
  rod(g, barkMat, [x + leanX * 0.14, y + h * 0.12, z + leanZ * 0.14], [midX, midY, midZ], h * 0.03, h * 0.022, 7);
  rod(g, barkMat, [midX, midY - 0.05, midZ], [topX, topY, topZ], h * 0.022, h * 0.011, 6);
  // 近景人行道/河岸树根部补充花岗岩树池石框（植樹桝）+ 树下散落花瓣/枫叶
  if (!far && y >= 0.05) {
    sceneDetails.planting(g,x,y+.08,z,isSakura ? 1 : isMaple ? 2 : isGinkgo ? 3 : 0);
    box(g, 0x89867d, x, y + 0.03, z, 1.34, 0.08, 1.34);
    box(g, 0x3f3328, x, y + 0.045, z, 1.06, 0.06, 1.06);
    if (isSakura || isMaple || isGinkgo) {
      const petCol = isSakura ? 0xf7bfd2 : isMaple ? 0xc84a2a : 0xe8bd3c;
      for (let p = 0; p < 7; p++) {
        const pa = p * 0.92 + rand(-0.2, 0.2),
          pr = rand(0.45, 1.45);
        floor(g, petCol, x + cos(pa) * pr, y + 0.028, z + sin(pa) * pr, rand(0.11, 0.22), rand(0.08, 0.16));
      }
    }
  }
  // 物种专属 3D 树冠轮廓：樱花宽伞云盖、红枫错层横枝、银杏挺拔塔冠、榉树浓密圆冠
  const num = far ? 7 : 16;
  const spreadMul = isSakura ? 0.42 : isMaple ? 0.39 : isGinkgo ? 0.29 : 0.36;
  const limbCnt = far ? 3 : 7;
  for (let i = 0; i < num; i++) {
    let t = i * 2.39996 + rand(-0.18, 0.18),
      tier = i / max(1, num - 1);
    let rad = isGinkgo
      ? (1.05 - tier * 0.78) * h * spreadMul
      : (1.08 - pow(tier, 1.15) * 0.68) * h * spreadMul;
    let X = topX + cos(t) * rad,
      Z = topZ + sin(t) * rad,
      Y = y + h * ((isSakura ? 0.54 : 0.48) + tier * (isSakura ? 0.34 : 0.42) + rand(-0.05, 0.05));
    // 多级立体分叉主枝与二级细枝伸入叶簇，形成真 3D 骨架感
    if (i < limbCnt) {
      const startY = i < 3 ? midY : mix(midY, topY, 0.55);
      const midBX = mix(midX, X, 0.55),
        midBY = mix(startY, Y, 0.62) - h * 0.02,
        midBZ = mix(midZ, Z, 0.55);
      rod(g, barkMat, [midX, startY, midZ], [midBX, midBY, midBZ], h * 0.017, h * 0.01, 5);
      rod(g, barkMat, [midBX, midBY, midBZ], [X, Y - h * 0.03, Z], h * 0.01, h * 0.0045, 5);
    }
    // On an existing site only, changing the displayed species must
    // preserve the original PRNG draw count. Thus all later traffic /
    // scenery placement is unchanged by this artistic adjustment.
    const leafVariance=keepSeed?(rTone<=.74?rand(-.16,.16):.16*sin(i*2.48+rTone*6)):null;
    let leafMat = isSakura
      ? leaves[5]
      : isMaple
        ? leaves[3]
        : isGinkgo
          ? leaves[4]
          : leaves[tier + (keepSeed?leafVariance:rand(-0.16, 0.16)) > 0.6 ? 1 : i % 3 === 0 ? 0 : 2];
    const bough = mesh(g, leafBoughGeo, leafMat, X, Y, Z);
    const sc = h * (far ? rand(0.32, 0.44) : rand(0.25, 0.38)) * (1.06 - tier * 0.22);
    bough.scale.set(sc * (isSakura ? 1.16 : 1.06), sc * (isSakura ? 0.8 : 0.88), sc * (isSakura ? 1.16 : 1.06));
    bough.rotation.set(rand(-0.24, 0.24), t + rand(-0.35, 0.35), rand(-0.2, 0.2));
  }
  if (!far) {
    floor(g, treeShadow, x + h * 0.33, 0.035, z + h * 0.2, h * 1.04, h * 0.92);
    shadow(g, x, z, h * 0.52, h * 0.44, y + 0.025);
  }
}
// 鸭川两岸招牌京都垂柳（弧形 3D 下垂柳帘 + GPU 微风轻摆 + 凹凸树皮枝干，绝不遮挡桥面车道）
const willowMat = (function () {
  const cv = canvas(256, 320, (a, w, h) => {
    const greens = ['#4e7b35', '#689842', '#88b850', '#a9cf66', '#3a632c'];
    for (let s = 0; s < 38; s++) {
      let sx = 18 + (s / 37) * (w - 36) + rand(-5, 5);
      let sy = rand(8, 40);
      let sway = rand(-15, 15);
      let len = rand(190, 278);
      a.strokeStyle = '#5c6d3a';
      a.lineWidth = 1.4;
      a.beginPath();
      a.moveTo(sx, sy);
      a.quadraticCurveTo(sx + sway * 0.5, sy + len * 0.5, sx + sway, sy + len);
      a.stroke();
      for (let t = 0.06; t <= 1; t += 0.056) {
        const px = sx + sway * t * t + rand(-3, 3);
        const py = sy + len * t;
        a.fillStyle = greens[t < 0.32 ? 1 : t < 0.68 ? 2 : 3];
        a.beginPath();
        a.ellipse(px, py, rand(2.1, 4.0), rand(6.5, 12), rand(-0.22, 0.22), 0, tau);
        a.fill();
      }
    }
  });
  const map = texture(cv, 1, 1);
  const mat = context
    ? new T.MeshStandardMaterial({
        color: 0xffffff,
        map,
        vertexColors: true,
        alphaTest: 0.34,
        roughness: 0.78,
        emissive: new T.Color(0x1b2c15),
        emissiveIntensity: 0.28,
        side: T.DoubleSide,
      })
    : ink(cv, false, { alphaTest: 0.34, emissive: new T.Color(0x1b2c15), emissiveIntensity: 0.4 });
  return attachWindSway(mat, 1.35, true);
})();
// 弧形 3D 垂柳幕帘几何体（双片交叉微拱 + 顶亮梢柔顶点色）
const willowArchGeo = (function () {
  const pos = [],
    norm = [],
    uv = [],
    col = [],
    idx = [];
  let base = 0;
  for (let s = 0; s < 2; s++) {
    const ry = (s * PI) / 2;
    const cr = cos(ry),
      sr = sin(ry);
    for (let j = 0; j <= 3; j++) {
      for (let i = 0; i <= 2; i++) {
        const u = i / 2,
          v = j / 3;
        const lx = (u - 0.5) * 2.85;
        const ly = (v - 0.5) * 3.95;
        const arch = 0.44 * sin(v * PI) * (1 - ((u - 0.5) * 2) ** 2 * 0.45);
        const px = lx * cr + arch * sr;
        const pz = -lx * sr + arch * cr;
        pos.push(px, ly, pz);
        const n = V(px * 0.45, 0.38 + v * 0.45, pz * 0.45 + 0.35).normalize();
        norm.push(n.x, n.y, n.z);
        uv.push(u, v);
        const ao = 0.72 + v * 0.36;
        col.push(ao, ao, ao);
      }
    }
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 2; i++) {
        const t = base + j * 3 + i;
        idx.push(t, t + 1, t + 4, t, t + 4, t + 3);
      }
    }
    base += 12;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
})();
const willows = group();
for (let [zBank, lean] of [
  [-33.5, -1],
  [-150.5, 1],
]) {
  for (let x of [-66, -44, -24, -12.5, 12.5, 28, 52]) {
    const h = rand(6.4, 8.6);
    rod(willows, barkMat, [x, -0.35, zBank], [x + rand(-0.35, 0.35), h * 0.62, zBank + lean * 1.15], 0.24, 0.11, 7);
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * tau + rand(-0.3, 0.3);
      const bx = x + cos(ang) * 1.65;
      const bz = zBank + lean * 1.35 + sin(ang) * 1.45;
      const by = h * rand(0.56, 0.72);
      rod(willows, barkMat, [x, h * 0.52, zBank + lean * 0.9], [bx, by + 0.8, bz], 0.08, 0.032, 5);
      const wc = mesh(willows, willowArchGeo, willowMat, bx, by - 0.6, bz);
      wc.rotation.y = ang;
    }
  }
}
bake(willows);
const bankTreeGroups = [];
for (let s of [25, 157]) {
  let b = group();
  for (let side of [-1, 1])
    for (let j = 0; j < 16; j++) {
      const kind = j === 0 || j === 3 ? 'sakura' : j === 1 ? 'maple' : '';
      tree(b, side * (12 + j * 8.1), -s + rand(-3, 3), rand(6.4, 11.8), 0, j > 4, kind);
    }
  bake(b);
  bankTreeGroups.push(b);
}
// 远处瓦顶、塔和城市轮廓
function pagoda(p, x, z) {
  let b = group(p, x, 0, z);
  const spireMat = registerEnvMat(
    context
      ? new T.MeshStandardMaterial({ color: 0x87744d, metalness: 0.78, roughness: 0.28, envMap: environment, side: T.DoubleSide })
      : 0x5c503a,
  );
  for (let j = 0; j < 5; j++) {
    let y = 3 + j * 4,
      r = 7 - j * 0.59;
    box(b, 0x6a3829, 0, y, 0, r * 1.1, 4, r * 1.1);
    for (let d = 0; d < 4; d++) {
      let fa = group(b, 0, y, 0, d * PI * 0.5);
      box(fa, 0xe6d7b7, 0, 0.1, r * 0.557, r, 1.5, 0.1);
      for (let k = -3; k <= 3; k++) box(fa, 0x53382e, k * r * 0.15, 0, r * 0.58, 0.21, 2.6, 0.31);
      grid(fa, 0x35393d, 12, 5, (u, v) => [
        (u * 2 - 1) * r * (1 - v * 0.56),
        1.12 + v * 2.1 + 0.97 * pow(abs(u * 2 - 1), 4) + 0.28 * cos(v * PI),
        r * (1 - v * 0.56),
      ]);
      box(fa, 0x5e392a, 0, 0.94, 0, r * 1.82, 0.32, r * 1.82);
    }
  }
  rod(b, spireMat, [0, 20, 0], [0, 32.4, 0], 0.38, 0.11);
  for (let j = 0; j < 9; j++)
    rod(b, spireMat, [0, 22.8 + j * 0.68, 0], [0, 23.04 + j * 0.68, 0], 1.02 - j * 0.065, 0.94 - j * 0.065);
  bake(b);
}
pagoda(scene, -47, -203);
// 八坂之塔「东山花灯路」底座与中层柔和暖光照明晕（黄昏与暮蓝时段柔美点亮五重塔轮廓）
addLanternGlow(scene, -47, 5.5, -196, 13.5);
addLanternGlow(scene, -47, 15.5, -197, 10.5);
const ATMOS_PRESETS = {
  day: {
    name: '白天 · 晴日樱吹雪',
    short: '白天',
    icon: '🌸',
    sunDir: [-0.62, 0.54, -0.56],
    sunOffset: [-48, 66, -40],
    sunCol: 0xfff3df,
    sunInt: 2.77,
    hemiSky: 0xd6e8fa,
    hemiGround: 0x646f5f,
    hemiInt: 0.91,
    rimCol: 0x8ec4ec,
    rimInt: 0.43,
    zenith: 0x286ca6,
    horizon: 0xc0d6e3,
    cloud: 0xfffef9,
    cloudShade: 0xb1c2ce,
    skySun: 0xffedd5,
    waterDeep: 0x145966,
    waterSky: 0x6daac9,
    waterGlint: 0xfff4de,
    fog: 0xc4d7df,
    fogDensity: 0.00104,
    exposure: 1.04,
    ridgeTint: [0xffffff, 0xffffff, 0xffffff],
    leafTint: 0xffffff,
    litCol: 0xb0a79a,
    moteCol: 0xffd6e2,
    moteSize: 0.27,
    moteOpacity: 0.64,
    beamOpacity: 0,
    glowOpacity: 0.0,
    wetRoad: false,
  },
  sunset: {
    name: '黄昏 · 夕照',
    short: '黄昏',
    icon: '🍁',
    sunDir: [-0.76, 0.21, -0.61],
    sunOffset: [-86, 24, -69],
    sunCol: 0xffbb7e,
    sunInt: 1.95,
    hemiSky: 0xb9cee3,
    hemiGround: 0x756354,
    hemiInt: 0.88,
    rimCol: 0xadbfdc,
    rimInt: 0.43,
    zenith: 0x70598d,
    horizon: 0xffad72,
    cloud: 0xf2bea1,
    cloudShade: 0x80618d,
    skySun: 0xffd39a,
    waterDeep: 0x34525f,
    waterSky: 0x9faab6,
    waterGlint: 0xffd7ad,
    fog: 0xcdbfb5,
    fogDensity: 0.00168,
    exposure: 1.05,
    ridgeTint: [0xc7b2a1, 0x99a1ab, 0x7b8990],
    leafTint: 0xffdfbc,
    litCol: 0xffd275,
    moteCol: 0xea743b,
    moteSize: 0.3,
    moteOpacity: 0.38,
    beamOpacity: 0.24,
    glowOpacity: 0.41,
    wetRoad: false,
  },
  dusk: {
    name: '夜晚 · 华灯',
    short: '夜晚',
    icon: '🏮',
    sunDir: [-0.36, 0.34, -0.86],
    sunOffset: [-37, 35, -89],
    sunCol: 0xa9c2ed,
    sunInt: 0.42,
    hemiSky: 0x94accf,
    hemiGround: 0x79736d,
    hemiInt: 1.03,
    rimCol: 0xffbe7d,
    rimInt: 0.60,
    zenith: 0x111a34,
    horizon: 0x3a4e70,
    cloud: 0x485c7e,
    cloudShade: 0x1c2943,
    skySun: 0x456d9b,
    waterDeep: 0x0c2437,
    waterSky: 0x344b68,
    waterGlint: 0x9aaed3,
    fog: 0x34445e,
    fogDensity: 0.00205,
    exposure: 1.12,
    ridgeTint: [0x35435e, 0x26364c, 0x1c283e],
    leafTint: 0xa4b1cb,
    litCol: 0xffd87a,
    moteCol: 0xffe48f,
    moteSize: 0.23,
    moteOpacity: 0.72,
    beamOpacity: 1.0,
    glowOpacity: 0.94,
    wetRoad: false,
  },
  rain: {
    name: '京都细雨',
    short: '细雨',
    icon: '🌧',
    sunDir: [-0.48, 0.62, -0.52],
    sunOffset: [-45, 76, -34],
    sunCol: 0xd6e6f2,
    sunInt: 1.55,
    hemiSky: 0xaec2cf,
    hemiGround: 0x4b5357,
    hemiInt: 1.02,
    rimCol: 0x8ca9bd,
    rimInt: 0.42,
    zenith: 0x495e70,
    horizon: 0xb9c8d0,
    cloud: 0xcbd6dc,
    cloudShade: 0x687b8a,
    skySun: 0xcfdde6,
    waterDeep: 0x1b3c46,
    waterSky: 0x7794a4,
    waterGlint: 0xdcebf4,
    fog: 0xb3c3cc,
    fogDensity: 0.00345,
    exposure: 1.06,
    ridgeTint: [0x9fb2bc, 0x859da4, 0x6e8b89],
    leafTint: 0xc2d4cc,
    litCol: 0xffe092,
    moteCol: 0xd8e8f2,
    moteSize: 0.14,
    moteOpacity: 0.16,
    beamOpacity: 0.38,
    glowOpacity: 0.56,
    wetRoad: true,
  },
};
const ATMOS_ORDER = ['day', 'sunset', 'dusk'];
let currentAtmos = 'day';
function applyAtmosphere(id, announce = false) {
  if(id==='rain'){seasonR21.set('rain',announce);return;}
  const previousAtmos=currentAtmos;
  // Prepare the requested reflection cube once, before the six-second fade.
  if(announce)prepareEnvironmentMood(isRainR21()&&id==='day'?'rain':id);
  const r15Before=announce&&context?streetAtmosR15.snapshot():null;
  const cfg = seasonR21.config(id,ATMOS_PRESETS[id] || ATMOS_PRESETS.day,ATMOS_PRESETS.rain);
  currentAtmos = ATMOS_PRESETS[id] ? id : 'day';
  skyUniforms.sunDir.value.set(...cfg.sunDir).normalize();
  skyUniforms.zenithCol.value.setHex(cfg.zenith);
  skyUniforms.horizonCol.value.setHex(cfg.horizon);
  skyUniforms.cloudCol.value.setHex(cfg.cloud);
  skyUniforms.cloudShade.value.setHex(cfg.cloudShade);
  skyUniforms.sunCol.value.setHex(cfg.skySun);
  if (skyUniforms.nightAmt) skyUniforms.nightAmt.value = currentAtmos === 'dusk' ? 1.0 : currentAtmos === 'sunset' ? 0.02 : 0.0;

  waterUniforms.sunDir.value.set(...cfg.sunDir).normalize();
  waterUniforms.deepCol.value.setHex(cfg.waterDeep);
  waterUniforms.skyCol.value.setHex(cfg.waterSky);
  if (waterUniforms.zenithCol) waterUniforms.zenithCol.value.setHex(cfg.zenith);
  waterUniforms.fogCol.value.setHex(cfg.fog);
  waterUniforms.glintCol.value.setHex(cfg.waterGlint);
  if (waterUniforms.rainAmt) waterUniforms.rainAmt.value = isRainR21() ? 1.0 : 0.0;
  if (waterUniforms.lanternAmt)
    waterUniforms.lanternAmt.value = currentAtmos === 'dusk' ? 1.6 : currentAtmos === 'sunset' ? 0.65 : isRainR21() ? 0.56 : 0.03;
  if (typeof teahouseFacadeMat !== 'undefined' && teahouseFacadeMat?.emissiveIntensity !== undefined) {
    teahouseFacadeMat.emissiveIntensity =
      currentAtmos === 'dusk' ? 1.12 : currentAtmos === 'sunset' ? 0.72 : isRainR21() ? 0.64 : 0.36;
  }

  sun.color.setHex(cfg.sunCol);
  sun.intensity = cfg.sunInt;
  hemi.color.setHex(cfg.hemiSky);
  hemi.groundColor.setHex(cfg.hemiGround);
  hemi.intensity = cfg.hemiInt;
  if (typeof rimLight !== 'undefined') {
    rimLight.color.setHex(cfg.rimCol);
    rimLight.intensity = cfg.rimInt;
  }
  scene.fog.color.setHex(cfg.fog);
  scene.fog.density = cfg.fogDensity;
  scene.background.setHex(cfg.horizon);
  if (context) renderer.toneMappingExposure = cfg.exposure;
  ridgeMats.forEach((m, i) => m.color.setHex(cfg.ridgeTint[i] ?? 0xffffff));
  if (typeof hillVistaMats !== 'undefined') {
    hillVistaMats.forEach((m, i) => m.color.setHex(cfg.ridgeTint[min(i, cfg.ridgeTint.length - 1)] ?? 0xffffff));
  }
  seasonR21.ground();
  if (typeof leaves !== 'undefined') leaves.forEach((m) => m.color.setHex(cfg.leafTint ?? 0xffffff));
  if (typeof willowMat !== 'undefined' && willowMat?.color) willowMat.color.setHex(cfg.leafTint ?? 0xffffff);
  if (typeof lit !== 'undefined' && lit?.color) lit.color.setHex(cfg.litCol);
  if (typeof glowHaloMat !== 'undefined') {
    glowHaloMat.opacity = cfg.glowOpacity ?? 0.24;
    glowHaloMat.color.setHex(cfg.litCol);
  }
  // 烟雨模式自动切换为深邃暗炭湿滑积水反光柏油路（雨后湿沥青漫反射更深沉、水洼高光更通透）
  if (typeof roadSurfaceMats !== 'undefined') {
    const wet = !!cfg.wetRoad;
    for (let rm of roadSurfaceMats) {
      rm.color.setHex(wet ? 0x6c767e : 0xffffff);
      rm.roughness = wet ? 0.24 : 0.91;
      rm.metalness = wet ? 0.18 : 0.015;
      rm.envMapIntensity = wet ? 1.42 : 0.22;
      rm.needsUpdate = true;
    }
  }

  document.body.classList.toggle('weather-rain', isRainR21());
  if (rainFX) rainFX.lines.visible = isRainR21();
  if (airMotes) {
    airMotes.mat.color.setHex(cfg.moteCol);
    airMotes.mat.size = cfg.moteSize ?? 0.22;
    airMotes.mat.opacity = cfg.moteOpacity;
  }
  if (typeof playerHeadBeams !== 'undefined' && typeof headBeamMat !== 'undefined') {
    headBeamMat.opacity = cfg.beamOpacity;
    headHaloMat.opacity = currentAtmos==='day'?(isRainR21()?.44:.12):currentAtmos==='sunset'?.44:.78;
    tailHaloMat.opacity = currentAtmos==='day'?.22:currentAtmos==='sunset'?.45:.64;
    playerHeadBeams.visible = cfg.beamOpacity > 0.01;
  }
  if (typeof sunOffset !== 'undefined') {
    sunOffset.set(...cfg.sunOffset);
  }
  streetAtmosR15.setMood(currentAtmos,previousAtmos,r15Before,announce);
  if (typeof updateSunShadow === 'function' && typeof state !== 'undefined' && state)
    updateSunShadow(state, true);
  const ab = document.getElementById('atmosBtn');
  if (ab) {
    ab.lastElementChild.textContent = cfg.short+'·'+seasonR21.short;
    ab.dataset.atmos = currentAtmos;
  }
  document.querySelectorAll('[data-atmos]').forEach((b) => {
    if (b.id !== 'atmosBtn') b.classList.toggle('active', b.dataset.atmos === currentAtmos);
  });
  if (announce && typeof flash === 'function') {
    const extra = isRainR21() ? ' · 雨刮与车灯已自动开启' : '';
    flash((cfg.icon || '🌤') + ' 京都：' + seasonR21.name + ' · ' + cfg.short + extra, 2.4);
  }
}
function pickRandomAtmosphere(announce = false) {
  const pool = ATMOS_ORDER.filter((id) => id !== currentAtmos);
  const chosen = pool[Math.floor(Math.random() * pool.length)] || 'day';
  applyAtmosphere(chosen, announce);
  return chosen;
}
function cycleAtmosphere() {
  const next = ATMOS_ORDER[(ATMOS_ORDER.indexOf(currentAtmos) + 1) % ATMOS_ORDER.length];
  applyAtmosphere(next, true);
}
// 远景京都建筑立面贴图（传统木格町家 + 现代暖灰阳台低层公寓，打破单调方块感）
const skylineMats = [
  { base: '#d9d0be', style: 'machiya', trim: '#4b3729' },
  { base: '#c9c2b6', style: 'modern', trim: '#8b877f' },
  { base: '#dfd8ca', style: 'modern', trim: '#9c968b' },
  { base: '#baa892', style: 'machiya', trim: '#3f2e22' },
  { base: '#bfc0bc', style: 'modern', trim: '#7d807e' },
].map(({ base, style, trim }) =>
  material(0xffffff, {
    map: texture(
      canvas(384, 512, (a, w, h) => {
        a.scale(2,2);w=192;h=256;a.fillStyle = base;
        a.fillRect(0, 0, w, h);
        const gr = a.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, 'rgba(255,250,238,0.14)');
        gr.addColorStop(0.75, 'rgba(35,38,34,0.08)');
        gr.addColorStop(1, 'rgba(28,30,28,0.34)');
        a.fillStyle = gr;
        a.fillRect(0, 0, w, h);
        if (style === 'machiya') {
          // 传统京町家：木框柱梁 + 深褐格栅窗 + 一层暖光门面
          a.fillStyle = trim;
          for (let x = 0; x <= w; x += 64) a.fillRect(x, 0, 5, h);
          for (let row = 0; row < 5; row++) {
            const y = 16 + row * 48;
            a.fillStyle = trim;
            a.fillRect(0, y - 5, w, 6);
            for (let col = 0; col < 3; col++) {
              const x = 10 + col * 64;
              const warm = rand() > 0.62;
              a.fillStyle = warm ? '#dfbf86' : '#3a4a52';
              a.fillRect(x, y + 4, 46, 28);
              // 木质纵格栅
              a.fillStyle = 'rgba(54,36,24,0.68)';
              for (let lx = x + 6; lx < x + 44; lx += 7) a.fillRect(lx, y + 4, 2, 28);
            }
          }
        } else {
          // 现代京都限高公寓：浅挑阳台板 + 玻璃反光窗 + 层间阴影
          for (let row = 0; row < 7; row++) {
            const y = 12 + row * 34;
            a.fillStyle = 'rgba(30,36,42,0.28)';
            a.fillRect(0, y + 18, w, 5);
            a.fillStyle = trim;
            a.fillRect(0, y + 23, w, 6);
            for (let col = 0; col < 4; col++) {
              const x = 10 + col * 46;
              a.fillStyle = rand() > 0.8 ? '#e8cfa0' : '#435866';
              a.fillRect(x, y, 32, 17);
              a.fillStyle = 'rgba(215,238,250,0.28)';
              a.fillRect(x, y, 32, 5);
              a.fillStyle = 'rgba(255,255,255,0.18)';
              a.fillRect(x + 15, y, 2, 17);
            }
          }
        }
      }),
      1,
      1,
    ),
  }),
);
let skyline = group();
for (let j = 0; j < 175; j++) {
  let x = rand(-260, 260),
    s = rand(178, 367);
  if (abs(x) < 24 || abs(s - 232) < 22 || abs(x + 42) < 18) continue;
  let h = rand(6.5, 21),
    w = rand(8.5, 18.5);
  const matIdx = h < 11.5 ? (j % 2 === 0 ? 0 : 3) : 1 + (j % 3);
  box(skyline, skylineMats[matIdx], x, h / 2, -s, w, h, 11);
  if (h < 11.5) {
    // 矮层京町家配双坡深瓦屋顶
    box(skyline, r95Scenery.roofMat(), x, h + 0.32, -s, w + 1.3, 0.65, 12.3);
    box(skyline, 0x41464b, x, h + 0.85, -s, w * 0.84, 0.56, 9.6);
    box(skyline, 0x4c5156, x, h + 1.28, -s, w * 0.64, 0.36, 6.2);
  } else {
    // 现代楼顶女儿墙与机房剪影
    box(skyline, 0x7b7972, x, h + 0.28, -s, w + 0.7, 0.58, 11.6);
    if (j % 3 === 0) box(skyline, 0x918e86, x + rand(-2, 2), h + 1.15, -s, w * 0.35, 1.3, 4.2);
  }
}
bake(skyline);
