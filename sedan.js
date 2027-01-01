'use strict';
const paint = (color) =>
  registerEnvMat(
    context
      ? new T.MeshPhysicalMaterial({
          color,
          metalness: 0.54,
          roughness: 0.115,
          clearcoat: 1.0,
          clearcoatRoughness: 0.045,
          envMap: environment,
          envMapIntensity: 2.13,
          side: T.DoubleSide,
        })
      : spec(color, 78, { envMap: environment, reflectivity: 0.235, combine: T.MixOperation }),
  );
const bottle = paint(0x0a4d3f),
  pearl = paint(0xece9e0),
  redLens = unlit(0xa81018),
  lampOn = unlit(0xff3835),
  turnOn = unlit(0xffb533),
  lampLow = unlit(0x6b271f);
const tailHaloMat = new T.SpriteMaterial({
  map: texture(
    canvas(96, 96, (a) => {
      const g = a.createRadialGradient(48, 48, 2, 48, 48, 46);
      g.addColorStop(0, 'rgba(255,68,54,0.88)');
      g.addColorStop(0.45, 'rgba(255,40,34,0.28)');
      g.addColorStop(1, 'rgba(255,20,20,0)');
      a.fillStyle = g;
      a.fillRect(0, 0, 96, 96);
    }),
  ),
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const headHaloMat = new T.SpriteMaterial({
  map: texture(
    canvas(96, 96, (a) => {
      const g = a.createRadialGradient(48, 48, 2, 48, 48, 46);
      g.addColorStop(0, 'rgba(255,250,226,0.92)');
      g.addColorStop(0.42, 'rgba(255,236,184,0.34)');
      g.addColorStop(1, 'rgba(255,220,150,0)');
      a.fillStyle = g;
      a.fillRect(0, 0, 96, 96);
    }),
  ),
  transparent: true,
  opacity: 0.46,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const glass = registerEnvMat(
  context
    ? new T.MeshPhysicalMaterial({
        color: 0x1a3442,
        metalness: 0.14,
        roughness: 0.03,
        clearcoat: 1.0,
        clearcoatRoughness: 0.025,
        envMap: environment,
        envMapIntensity: 2.15,
        transparent: true,
        opacity: 0.66,
        depthWrite: false,
        side: T.DoubleSide,
      })
    : spec(0x36505b, 90, {
        envMap: environment,
        combine: T.MixOperation,
        reflectivity: 0.43,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      }),
);
const leather = context
    ? new T.MeshStandardMaterial({
        color: 0xffffff,
        map: texture(grain('bd855b', 256, 256, 7), 2, 2),
        roughness: 0.72,
        metalness: 0.04,
        side: T.DoubleSide,
      })
    : material(0xffffff, { map: texture(grain('bd855b', 256, 256, 7), 2, 2) }),
  ebony = context
    ? new T.MeshStandardMaterial({
        color: 0xffffff,
        map: texture(grain('25272a', 256, 256, 4), 2, 2),
        roughness: 0.82,
        metalness: 0.06,
        side: T.DoubleSide,
      })
    : material(0xffffff, { map: texture(grain('27282a', 256, 256, 4), 2, 2) }),
  walnut = registerEnvMat(
    context
      ? new T.MeshPhysicalMaterial({
          color: 0xffffff,
          map: texture(grain('583526', 512, 144, 5, 'wood')),
          roughness: 0.24,
          metalness: 0.05,
          clearcoat: 0.8,
          clearcoatRoughness: 0.12,
          envMap: environment,
          envMapIntensity: 0.82,
          side: T.DoubleSide,
        })
      : spec(0xffffff, 42, { map: texture(grain('513124', 512, 144, 4, 'wood')) }),
  );
const cream = 0xd4b495,
  vinyl = 0x242527,
  silk = 0xc9b597;
// R98: one reusable physical sidewall and one contact-shadow draw per vehicle.
// All radii, axle/ground transforms, collision body and wheel controller remain unchanged.
const r98VehicleFinish=(()=>{
  let tyreMat,shadowMat,beaconGeo,policePaint;const plates=new Map(),sideGeo=new Map(),policeRoots=new Set(),finished=new WeakSet(),beacons=[];
  let registration=0,extraSeen=false;
  function tyre(){
    if(tyreMat)return tyreMat;
    const cv=canvas(512,512,(a)=>{
      a.save();a.scale(1,.75);
      const c=256;
      const g=a.createRadialGradient(c,c,142,c,c,251);
      for(const [t,col] of [[0,'#141619'],[.24,'#35383b'],[.40,'#45484c'],[.65,'#2d3033'],[.88,'#202326'],[1,'#15171a']])g.addColorStop(t,col);
      a.fillStyle=g;a.fillRect(0,0,512,512);
      const circle=(r,color,w=2)=>{a.beginPath();a.arc(c,c,r,0,tau);a.lineWidth=w;a.strokeStyle=color;a.stroke();};
      circle(179,'#16181b',4);circle(190,'#4c4c4d',2);circle(209,'#24272a',2);circle(234,'#545557',2);circle(244,'#131518',4);
      // Molded shoulder ribs and raised, dark-grey sidewall lettering.
      for(let i=0;i<72;i++){
        const t=i*tau/72;a.beginPath();a.moveTo(c+cos(t)*236,c+sin(t)*236);a.lineTo(c+cos(t+.018)*251,c+sin(t+.018)*251);
        a.lineWidth=2.8;a.strokeStyle=i%2?'#111315':'#414345';a.stroke();
      }
      function arcText(word,r,start,reverse=false){a.font='bold 20px sans-serif';a.textAlign='center';a.textBaseline='middle';const chars=Array.from(word);
        chars.forEach((ch,i)=>{const at=start+(i-(chars.length-1)/2)*.092*(reverse?-1:1);a.save();a.translate(c+cos(at)*r,c+sin(at)*r);a.rotate(at+(reverse?-PI/2:PI/2));a.fillStyle='#222426';a.fillText(ch,0,1.7);a.fillStyle='#737476';a.fillText(ch,0,0);a.restore()});
      }arcText('KYOTO TOURING',214,-PI/2);arcText('225 / 55 R18',216,PI/2,true);a.restore();
      // Tread atlas strip (separate UV island, same material/one draw).
      a.save();a.translate(0,-128);a.fillStyle='#24272a';a.fillRect(0,512,512,128);
      for(let x=-36;x<540;x+=32){
        for(const side of [-1,1]){
          a.beginPath();a.moveTo(x,576+side*5);a.lineTo(x+15,576+side*58);a.strokeStyle='#141619';a.lineWidth=4;a.stroke();
          a.beginPath();a.moveTo(x+4,576+side*5);a.lineTo(x+19,576+side*58);a.strokeStyle='#36393c';a.lineWidth=1.7;a.stroke();
        }
      }
      for(const y of [537,555,597,615]){a.fillStyle='#141619';a.fillRect(0,y,512,4);a.fillStyle='#373a3d';a.fillRect(0,y+4,512,1);}a.restore();
    });
    const map=texture(cv);map.anisotropy=min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);
    tyreMat=new T.MeshStandardMaterial({map,color:0xffffff,roughness:.87,metalness:0,envMapIntensity:.16,side:T.DoubleSide});
    return tyreMat;
  }
  function sidewall(parent,sign,r,w,inside=.76){
    // Complete radially profiled tire: two sidewalls plus tread, each UV
    // island shares the same material/batch. Replaces both old cylinder and
    // high-segment torus (not another draw or a thicker collision body).
    const key=[sign,r,w,inside].join(':');let geo=sideGeo.get(key);
    if(!geo){const p=[],uv=[],ix=[],n=(r<.35||w>=.14)?24:32;
      function surface(rows,tread=false){
        const base=p.length/3;
        rows.forEach(([fraction,width],j)=>{
          for(let i=0;i<=n;i++){const a=i*tau/n,y=cos(a)*fraction,z=sin(a)*fraction;
            p.push(sign*w*width,r*y,r*z);
            if(tread)uv.push(i/n,.25*j/(rows.length-1));else uv.push(.5+y*.5,.25+(.5+z*.5)*.75);
            if(j&&i){const k=base+j*(n+1)+i;ix.push(k-n-2,k-n-1,k,k-n-2,k,k-1);}
          }
        });
      }
      surface([[inside,1.045],[mix(inside,1,.40),1.13],[.958,1.05],[1,.80]]);
      surface([[inside,-1.045],[mix(inside,1,.40),-1.13],[.958,-1.05],[1,-.80]]);
      surface([[1,-.80],[1,.80]],true);
      geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();sideGeo.set(key,geo);
    }const m=new T.Mesh(geo,tyre());m.name='R98 molded tire sidewall';parent.add(m);return m;
  }
  function contact(){
    if(shadowMat)return shadowMat;
    const map=texture(canvas(256,512,(a)=>{
      // Tight silhouette under body and four dense contact lobes. No shadow
      // render target, depth sorting only one plane instead of two ellipses.
      const w=256,h=512,data=a.createImageData(w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const u=(x+.5)/w*2-1,v=(y+.5)/h*2-1;
        const body=Math.exp(-((u/.76)**6+(v/.89)**8)*2.0)*.75;
        let feet=0;for(const sx of [-.66,.66])for(const sz of [-.58,.58]){
          feet=Math.max(feet,.31*Math.exp(-(((u-sx)/.16)**2+((v-sz)/.145)**2)));
        }
        const i=(y*w+x)*4;data.data[i]=data.data[i+1]=data.data[i+2]=255;data.data[i+3]=Math.round(255*min(.96,body+feet));
      }a.putImageData(data,0,0);
    }));
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
    shadowMat=unlit(0x151820,{map,transparent:true,opacity:.83,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    return shadowMat;
  }
  function shadow(parent,w,d,y=.038){
    const m=floor(parent,contact(),0,y,0,w,d);m.userData.r98VehicleShadow=true;m.name='R98 ground-contact vehicle silhouette';return m;
  }
  function plate(code,kind='private'){
    const k=kind+code;if(plates.has(k))return plates.get(k);
    const bg=kind==='kei'?'#efd044':kind==='commercial'?'#1b5f3f':'#eeeede',fg=kind==='commercial'?'#f6f6df':kind==='kei'?'#282821':'#214e35';
    const cv=canvas(384,168,(a)=>{
      a.scale(.75,.75);a.fillStyle=bg;a.fillRect(0,0,512,224);a.fillStyle='#000000';a.globalAlpha=.045;a.fillRect(0,188,512,36);a.globalAlpha=1;
      a.strokeStyle=fg;a.lineWidth=4;a.strokeRect(9,9,494,206);a.fillStyle=fg;a.textAlign='center';a.textBaseline='middle';
      let [top,bottom]=code.split('|');a.font='bold 45px sans-serif';a.fillText(top,256,55);
      a.font='bold 96px sans-serif';a.fillText(bottom,256,146,452);
      for(const x of [37,475]){a.beginPath();a.arc(x,27,7,0,tau);a.fillStyle='#767b73';a.fill();a.fillStyle='#ced2c8';a.fillRect(x-3,26,6,2);}
    });
    const map=texture(cv);map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
    const mat=unlit(0xffffff,{map,toneMapped:false});plates.set(k,mat);return mat;
  }
  function number(mine,paintColor){
    if(mine)return '京都 330|み 08-16';
    const n=registration++;
    if(paintColor===0xe8ebe6||paintColor===0xe6e9e5)return '京都 800|さ '+String(27+n).padStart(2,'0')+'-18';
    return n===0?'京都 330|は 31-28':n===1?'京都 301|ひ 21-93':'京都 300|'+['あ','せ','お','ま'][n%4]+' '+String((17+n*7)%89+10).padStart(2,'0')+'-'+String((28+n*13)%90+10).padStart(2,'0');
  }
  function beaconGeometry(){
    if(beaconGeo)return beaconGeo;
    // Beveled low-poly lens with dark molded edge and luminous center.
    const p=[],cols=[],ix=[],outline=[[-.36,-.5],[.36,-.5],[.5,-.31],[.5,.31],[.36,.5],[-.36,.5],[-.5,.31],[-.5,-.31]];
    for(const [y,k,g] of [[-.5,.90,.33],[-.30,1,.74],[.22,1,1],[.5,.79,.62]])for(const [x,z] of outline){p.push(x*k,y,z*k);cols.push(g,g,g);}
    for(let j=1;j<4;j++)for(let i=0;i<8;i++){const k=(j-1)*8+i,b=(j-1)*8+(i+1)%8;ix.push(k,b,b+8,k,b+8,k+8);}
    for(let i=1;i<7;i++)ix.push(24,24+i+1,24+i);
    beaconGeo=new T.BufferGeometry();beaconGeo.setAttribute('position',new T.Float32BufferAttribute(p,3));beaconGeo.setAttribute('color',new T.Float32BufferAttribute(cols,3));beaconGeo.setIndex(ix);beaconGeo.computeVertexNormals();return beaconGeo;
  }
  function policeRoot(root){root.userData.r98PoliceVisual=true;policeRoots.add(root);}
  function lowerPolicePaint(){return policePaint||(policePaint=material(0x1c2125,{roughness:.32,metalness:.29,envMapIntensity:.5}));}
  function preparePolice(root){
    if(!root||finished.has(root))return;finished.add(root);
    const shell=root.children[0];if(!shell)return;
    for(const o of shell.children){
      if(o.isMesh&&abs(o.position.y-1.615)<.002&&abs(o.scale.x-.38)<.002){o.geometry=beaconGeometry();beacons.push(o);}
    }
  }
  function updatePolice(){
    for(const root of policeRoots)if(root.visible)preparePolice(root);
    // The reinforcement is a shared-geometry clone created by enforcement.
    // Register it on its first active frame without touching pursuit state.
    const extra=typeof r35Enforcement!=='undefined'&&r35Enforcement.r62ExtraPose();
    if(extra&&!extraSeen){for(const child of scene.children)if(child.userData?.r98PoliceVisual){policeRoots.add(child);if(child.visible)preparePolice(child);}extraSeen=true;}
    if(!extra)extraSeen=false;
    for(const o of beacons){const m=o.material;if(m&&!m.vertexColors){m.vertexColors=true;m.needsUpdate=true;}}
  }
  return {sidewall,shadow,contact,plate,number,policeRoot,lowerPolicePaint,updatePolice};
})();

function wheelHub(p, x, z, full) {
  let joint = group(p, x, 0.354, z),
    m = group(joint),
    sign = Math.sign(x);
  r98VehicleFinish.sidewall(m,sign,.354,.116,.76);
  rod(m, silver, [sign * 0.105, 0, 0], [sign * 0.122, 0, 0], 0.269, 0.269, 32);
  rod(m, 0x282b30, [sign * 0.124, 0, 0], [sign * 0.127, 0, 0], 0.249, 0.249, 32);
  // The player wheel gets machined paired spokes and a separate fixed
  // caliper on the steering carrier; only rim, tyre and rotor revolve.
  // Ordinary traffic keeps its original lightweight wheel.
  if(full){
    const fineRing=(c,x,r,t,n=28)=>{const g=mesh(m,new T.TorusGeometry(r,t,4,n),c,x,0,0);g.rotation.y=PI/2;return g;};
    rod(m,0x41474b,[sign*.111,0,0],[sign*.126,0,0],.219,.219,32);
    fineRing(silver,sign*.129,.234,.012);
    rod(m,0xa1a7ab,[sign*.126,0,0],[sign*.132,0,0],.193,.193,32);
    fineRing(0x5c6265,sign*.136,.162,.005);
    fineRing(0x5c6265,sign*.136,.181,.005);
    const caliper=group(joint);
    caliper.name='R46 fixed brake caliper';
    box(caliper,0x9b251c,sign*.143,.044,z<0?.164:-.164,.037,.118,.094);
    box(caliper,0x353a3c,sign*.15,.044,z<0?.177:-.177,.017,.075,.034);
    bake(caliper);
    for(let i=0;i<5;i++)for(const k of [-1,1]){
      const spoke=group(m);spoke.rotation.x=i*tau/5+k*.105;
      // Tapered paired spoke face. Slight sweep and edge/recess give
      // the silhouette a genuine alloy appearance without extra textures.
      const sx=sign*.140;
      quad(spoke,silver,[sx,.065,-.026],[sx,.247,-.019+k*.012],[sx,.247,.016+k*.012],[sx,.065,.026]);
      rod(spoke,0x333b3d,[sx-sign*.015,.071,-.022],[sx-sign*.015,.246,-.023+k*.012],.009,.008,6);
    }
    fineRing(silver,sign*.146,.252,.010);
    rod(m,0x202729,[0,0,0],[sign*.161,0,0],.076,.076,20);
    rod(m,silver,[sign*.158,0,0],[sign*.165,0,0],.052,.052,18);
    for(let i=0;i<5;i++){const t=i*tau/5;rod(m,silver,[sign*.155,.049*cos(t),.049*sin(t)],[sign*.165,.049*cos(t),.049*sin(t)],.0065,.0065,8);}
  }else{
    rod(m, 0x9aa0a4, [sign * 0.112, 0, 0], [sign * 0.125, 0, 0], 0.195, 0.195, 24);
    box(m, 0x3f454a, sign * 0.121, 0.04, z < 0 ? 0.15 : -0.15, 0.03, 0.11, 0.06);
    for (let i = 0; i < 10; i++) {
      let b = group(m, 0);b.rotation.x = (i * PI) / 5;
      box(b, i % 2 ? 0x808585 : silver, sign * 0.131, 0.146, 0.013, 0.023, 0.21, 0.038, 0, 0.19);
    }
    rod(m, silver, [0, 0, 0], [sign * 0.159, 0, 0], 0.081, 0.081, 18);
  }
  bake(m);
  return { joint, m, front: z < 0 };
}
function sedan(p, paintMat, mine = false) {
  let root = group(p),
    shell = group(root),
    skin = group(shell),
    cloak = group(shell),
    trim = group(shell);
  const paintHex=paintMat.color?.getHex(),registration=r98VehicleFinish.number(mine,paintHex);
  const isPolice=!mine&&(paintHex===0xe8ebe6||paintHex===0xe6e9e5);
  // 横截面构成车身、肩线和机盖。单位为米。
  let lines = [
    [-2.47, 0.69, 0.637],
    [-2.4, 0.816, 0.765],
    [-2.18, 0.912, 0.835],
    [-1.73, 0.952, 0.894],
    [-1.16, 0.94, 0.921],
    [-0.72, 0.945, 0.927],
    [0.15, 0.95, 0.931],
    [1.15, 0.948, 0.968],
    [1.73, 0.944, 0.975],
    [2.26, 0.912, 0.981],
    [2.43, 0.765, 0.912],
    [2.47, 0.653, 0.77],
  ];
  let section = (a, b, i, j) => {
    let [z, w, h] = lines[j],
      u = a * 2 - 1;
    return [u * w, h - 0.104 * u ** 6 + 0.016 * cos(u * 9), z];
  };
  grid(skin, paintMat, 24, 4, section);
  grid(skin, paintMat, 20, 4, (a, b, i, j) => section(a, b, i, j + 7));
  if (!mine) grid(skin, paintMat, 18, 3, (a, b, i, j) => section(a, b, i, j + 4));
  for (let sign of [-1, 1]) {
    const sideSection=(a,j)=>{
      let [z,w,h]=lines[j],Y=mix(.221,h-.104,a);
      return [sign*(w+.017*sin(a*PI)-.069*(1-a)**4),Y,z];
    };
    if(isPolice){
      // Two-tone lower coachwork follows the original curved body around
      // the wheel arches. Existing painted-door panels, badges and lights
      // stay in their positions; no body envelope change.
      const blackPaint=r98VehicleFinish.lowerPolicePaint();
      grid(skin,blackPaint,4,lines.length-1,(a,b,i,j)=>sideSection(a*.57,j));
      grid(skin,paintMat,4,lines.length-1,(a,b,i,j)=>sideSection(.57+a*.43,j));
    }else grid(skin,paintMat,8,lines.length-1,(a,b,i,j)=>sideSection(a,j));
    path(
      skin,
      silver,
      lines.map(([z, w, h]) => [sign * w, h - 0.102, z]),
      0.01,
      28,
    );
    path(
      skin,
      paintMat,
      lines.slice(1, -1).map(([z, w, h]) => [sign * w, h - 0.145, z]),
      0.012,
    );
    box(skin, silver, 0.937 * sign, 0.266, 0.01, 0.022, 0.041, 2.35);
    let points = [
      [sign * 0.877, 0.921, -1.04],
      [sign * 0.696, 1.432, -0.24],
      [sign * 0.692, 1.451, 0.87],
      [sign * 0.852, 0.98, 1.72],
    ];
    quad(cloak, glass, ...points);
    for (let j = 0; j < 4; j++)
      rod(skin, j === 3 ? silver : paintMat, points[j], points[(j + 1) % 4], j === 3 ? 0.019 : 0.049);
    rod(skin, vinyl, [sign * 0.879, 0.93, 0.434], [sign * 0.711, 1.45, 0.434], 0.059);
    for (let z of [0.382, 1.456]) {
      box(skin, silver, sign * 0.963, 0.772, z - 0.182, 0.036, 0.047, 0.205);
      path(
        skin,
        0x202826,
        [
          [sign * 0.96, 0.822, z],
          [sign * 0.967, 0.61, z + 0.015],
          [sign * 0.941, 0.301, min(z, 1.11)],
        ],
        0.006,
        7,
      );
    }
    let side = group(trim, sign * 1.069, 1.037, -0.543, sign * -0.31);
    rod(side, black, [-sign * 0.206, -0.114, 0], [0, -0.039, 0], 0.044, 0.06);
    oval(side, paintMat, 0, 0.01, -0.032, 0.164, 0.091, 0.111, 0, 0, 20);
    oval(side, black, 0, 0.005, 0.033, 0.157, 0.082, 0.067, 0, 0, 18);
    if (!mine || sign < 0) oval(side, silver, 0, 0.005, 0.054, 0.139, 0.068, 0.057);
    else {
      let mirror = grid(side, mirrorSurface, 30, 2, (u, v) => [
        0.14 * (2 * u - 1),
        0.006 + 0.063 * (2 * v - 1) * sqrt(max(0, 1 - (2 * u - 1) ** 6)),
        0.114 - 0.021 * (2 * u - 1) ** 2,
      ]);
      mirror.renderOrder = 2;
    }
  }
  // 车身中央结构在驾驶座视角由仪表台内面遮盖
  quad(
    cloak,
    glass,
    [-0.875, 0.927, -1.055],
    [0.875, 0.927, -1.055],
    [0.698, 1.432, -0.25],
    [-0.698, 1.432, -0.25],
  );
  quad(
    cloak,
    glass,
    [-0.701, 1.45, 0.852],
    [0.701, 1.45, 0.852],
    [0.864, 0.98, 1.749],
    [-0.864, 0.98, 1.749],
  );
  grid(skin, paintMat, 14, 10, (u, v) => [
    (u - 0.5) * 1.45,
    1.445 + 0.075 * sin(PI * u) + 0.025 * sin(PI * v),
    -0.27 + 1.17 * v,
  ]);
  // 车顶全景深色高反光玻璃天窗 + 两侧纤细镀铬纵压条（正后方视角俯瞰车顶更具现代豪华质感）
  const sunroofMat = registerEnvMat(
    context
      ? new T.MeshPhysicalMaterial({
          color: 0x091318,
          metalness: 0.18,
          roughness: 0.03,
          clearcoat: 1.0,
          clearcoatRoughness: 0.025,
          envMap: environment,
          envMapIntensity: 2.05,
          side: T.DoubleSide,
        })
      : spec(0x101c22, 95, { envMap: environment, reflectivity: 0.65 }),
  );
  grid(skin, sunroofMat, 10, 6, (u, v) => {
    const ru = 0.18 + u * 0.64;
    const rv = 0.12 + v * 0.58;
    return [
      (ru - 0.5) * 1.45,
      1.451 + 0.075 * sin(PI * ru) + 0.025 * sin(PI * rv),
      -0.27 + 1.17 * rv,
    ];
  });
  for (let rs of [-1, 1]) {
    path(
      skin,
      silver,
      Array.from({ length: 7 }, (_, i) => {
        const rv = 0.08 + (i / 6) * 0.72;
        const ru = rs < 0 ? 0.165 : 0.835;
        return [(ru - 0.5) * 1.45, 1.454 + 0.075 * sin(PI * ru) + 0.025 * sin(PI * rv), -0.27 + 1.17 * rv];
      }),
      0.0085,
      12,
      6,
    );
  }
  // 车顶后部流线型鲨鱼鳍天线 + 车尾纤薄运动小鸭尾
  box(skin, paintMat, 0, 1.54, 0.66, 0.036, 0.068, 0.16, 0, -0.28);
  box(skin, paintMat, 0, 0.992, 2.25, 1.46, 0.034, 0.13, 0, 0.16);
  for (let d of [-1, 1]) {
    box(skin, paintMat, 0, 0.448, 2.337 * d, 1.51, 0.435, 0.26);
    box(skin, 0x242727, 0, 0.239, 2.34 * d, 1.55, 0.118, 0.268);
    box(skin, silver, 0, 0.321, 2.475 * d, 1.47, 0.021, 0.02);
  }
  // 前后门分割线及细窄车窗压条
  for (let d of [-1, 1]) {
    for (let [z1, z2] of [
      [-1.01, -0.23],
      [1.665, 0.91],
    ])
      rod(skin, silver, [d * 0.882, 0.947, z1], [d * 0.704, 1.447, z2], 0.011);
    path(
      skin,
      0x222728,
      [
        [d * 0.953, 0.822, -0.96],
        [d * 0.965, 0.613, -0.923],
        [d * 0.953, 0.423, -0.916],
        [d * 0.928, 0.294, -0.942],
      ],
      0.006,
      8,
    );
    box(skin, silver, d * 0.539, 0.373, 2.47, 0.327, 0.016, 0.009);
    box(skin, 0x8b2e21, d * 0.539, 0.404, 2.474, 0.261, 0.035, 0.009);
  }
  // 前脸豪华镀铬中网外框 + 纵幅格栅 + 中央车标 + 下包围运动进气口与前雾灯镀铬饰框
  box(skin, silver, 0, 0.524, -2.47, 0.96, 0.425, 0.022);
  box(skin, 0x181d1f, 0, 0.524, -2.478, 0.9, 0.375, 0.024);
  for (let i = -7; i <= 7; i++) box(skin, silver, i * 0.058, 0.516, -2.492, 0.014, 0.32, 0.019);
  disk(skin, silver, 0, 0.535, -2.502, 0.052, 0.014);
  box(skin, 0x15181a, 0, 0.29, -2.476, 1.24, 0.11, 0.024);
  for (let d of [-1, 1]) {
    box(skin, silver, d * 0.64, 0.31, -2.474, 0.22, 0.075, 0.022);
    box(skin, unlit(0xeef6ff), d * 0.64, 0.31, -2.486, 0.15, 0.036, 0.014);
  }
  let brake = [],
    blink = [[], []];
  for (let d of [-1, 1]) {
    let rear = group(shell, d * 0.601, 0.781, 2.445, d * 0.27);
    box(rear, 0x361e22, 0, 0, 0, 0.486, 0.152, 0.073);
    for (let y of [-0.042, 0.025]) brake.push(box(rear, redLens, 0, y, 0.039, 0.47, 0.032, 0.025));
    if (context) {
      const th = new T.Sprite(tailHaloMat);
      th.position.set(0, -0.008, 0.08);
      th.scale.set(0.68, 0.34, 1);
      rear.add(th);
    }
    blink[d > 0 ? 1 : 0].push(box(rear, lampLow, d * 0.165, -0.008, 0.049, 0.135, 0.032, 0.025));
    // 多层次晶体双透镜 LED 前大灯（熏黑灯腔 + 双圆透镜 + 纤细日行灯眉 + 琥珀示廓角灯）
    box(skin, 0x1b2329, d * 0.616, 0.704, -2.418, 0.445, 0.136, 0.106, -d * 0.26);
    box(skin, unlit(0xf5fbff), d * 0.56, 0.696, -2.472, 0.11, 0.075, 0.035, -d * 0.26);
    box(skin, unlit(0xe8f6ff), d * 0.68, 0.696, -2.455, 0.1, 0.072, 0.035, -d * 0.26);
    box(skin, unlit(0xffb845), d * 0.785, 0.696, -2.425, 0.06, 0.07, 0.035, -d * 0.26);
    box(skin, lit, d * 0.615, 0.742, -2.468, 0.45, 0.026, 0.056, -d * 0.26);
    if (context) {
      const hh = new T.Sprite(headHaloMat);
      hh.position.set(d * 0.63, 0.72, -2.53);
      hh.scale.set(0.76, 0.42, 1);
      shell.add(hh);
    }
    box(skin, 0x262522, d * 0.595, 0.278, 2.482, 0.24, 0.071, 0.025);
    // 双出镀铬排气管尾喉
    rod(skin, silver, [d * 0.595, 0.276, 2.46], [d * 0.595, 0.276, 2.515], 0.044, 0.046, 14);
    rod(skin, 0x131517, [d * 0.595, 0.276, 2.48], [d * 0.595, 0.276, 2.518], 0.036, 0.036, 12);
  }
  box(skin, silver, 0, 0.73, 2.46, 0.764, 0.024, 0.022);
  // 现代豪华车贯穿式熏黑暗红 LED 尾灯细光带 + 镀铬徽标外圈
  box(skin, 0x261216, 0, 0.765, 2.462, 0.78, 0.046, 0.02);
  box(skin, unlit(0xc41a22), 0, 0.765, 2.474, 0.74, 0.016, 0.01);
  disk(skin, silver, 0, 0.831, 2.461, 0.055, 0.018);
  disk(skin, 0x102822, 0, 0.831, 2.468, 0.038, 0.01);
  // 车尾运动下扩散器导流鳍 + 牌照框上方柔光白灯
  box(skin, 0x1a1c1e, 0, 0.25, 2.482, 0.96, 0.11, 0.04);
  for (let fx of [-0.32, -0.11, 0.11, 0.32]) box(skin, 0x2c3033, fx, 0.24, 2.495, 0.024, 0.11, 0.055);
  box(skin, unlit(0xfff6dc), 0, 0.634, 2.478, 0.24, 0.014, 0.014);
  plane(
    skin,
    r98VehicleFinish.plate(registration),
    0,
    0.538,
    2.477,
    0.477,
    0.17,
  );
  plane(skin,r98VehicleFinish.plate(registration),0,.345,-2.515,.435,.170,PI);
  brake.push(box(shell, redLens, 0, 1.024, 1.671, 0.46, 0.032, 0.04));
  for (let z of [-1.49, 1.495])
    for (let d of [-1, 1]) {
      let hole = group(skin, d * 0.926, 0.353, z);
      rod(hole, 0x18191b, [-0.021, 0, 0], [0.016, 0, 0], 0.362, 0.362, 28);
    }
  bake(skin);
  bake(cloak);
  bake(trim);
  r98VehicleFinish.shadow(root,2.64,5.66,.038);
  if(isPolice)r98VehicleFinish.policeRoot(root);
  let wheels = [];
  for (let x of [-0.851, 0.851]) for (let z of [-1.49, 1.495]) wheels.push(wheelHub(root, x, z, mine));
  return { root, shell, skin, cloak, trim, wheels, brake, blink };
}
function moveCar(car, v, steer, braking, signal, dt) {
  for (let w of car.wheels) {
    w.joint.rotation.y = w.front ? steer : 0;
    w.m.rotation.x -= (v * dt) / 0.354;
  }
  for (let m of car.brake) m.material = braking ? lampOn : redLens;
  car.blink.forEach((list, i) => {
    for (let m of list) m.material = signal === (i ? -1 : 1) ? turnOn : lampLow;
  });
}
// R37: visual suspension only. Keep the root/physical wheel contact
// points, collision boxes and camera fixed. The original shell contains
// the stock and high-quality coachwork, cockpit and lamp geometry, so one
// small load-dependent body transform works consistently in all tiers.
const r71ReducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const playerVisualR37={owner:null,lastV:0,accel:0,pitch:0,roll:0,heave:0,wheelYaw:[0,0,0,0],travel:0};
function playerVisualPoseR37(car,p,dt){
  if(!car||!p)return;
  const q=playerVisualR37,step=Number.isFinite(dt)?min(.08,max(0,dt)):0;
  const speed=Number.isFinite(p.v)?p.v:0,steer=sat(p.steer||0,-.66,.66);
  const reset=q.owner!==p||!step;
  const wb=2.97,track=.851,curvature=Math.tan(steer)/wb;
  if(reset){
    q.owner=p;q.lastV=speed;q.accel=0;q.pitch=q.roll=q.heave=q.travel=0;
  }else{
    // The actual simulated speed, not a scripted effect, determines the
    // longitudinal load. Clamp contact/teleport spikes; reversing changes
    // pitch direction naturally. Damped response avoids a jerky chassis.
    const limit=p.contact?2.6:7;
    const measured=sat((speed-q.lastV)/step,-limit,limit);
    q.accel=mix(q.accel,measured,1-Math.exp(-step/.10));
    q.lastV=speed;
    const direction=abs(speed)>.16?Math.sign(speed):(p.gear<0?-1:1);
    const pedal=(sat(p.gas||0)-1.16*sat(p.brake||0)*min(1,abs(speed)/.9))*direction;
    const predicted=speed*speed*curvature,manual=typeof r48Grip!=='undefined'&&r48Grip.stats.active&&abs(speed)>7;
    const lateral=manual?mix(predicted,r48Grip.stats.lat,.60):predicted;
    // Less displacement in the cockpit preserves the fixed interior view
    // while the exterior makes acceleration/braking/turn load readable.
    const view=(typeof external!=='undefined'&&!external) ? .52 : 1;
    // Manual high-speed exterior load becomes easier to read while the
    // existing, measured wheel-arch travel cap and fixed wheel/root
    // collision pose remain unchanged. Reduced motion and eco use R37.
    const sportLook=manual&&view===1&&speed>9&&!p.contact&&qualityMode!=='eco'&&!r71ReducedMotion.matches;
    const feel=sportLook?ease(sat((speed-9)/7)):0;
    let targetPitch=sat(q.accel*mix(.0072,.0104,feel)+pedal*.0054,-.037,.030)*view;
    let targetRoll=sat(-lateral*mix(.0076,.0105,feel),-.040,.040)*view;
    let targetHeave=-(.007*min(abs(q.accel)/5,1)+.004*min(abs(lateral)/5,1))*view;
    // Bound total wheel-arch travel rather than allowing simultaneous
    // full pitch + roll to pull a fitted fender into a grounded tire.
    const amount=1.52*abs(targetPitch)+.87*abs(targetRoll)+abs(targetHeave);
    if(amount>.043){const k=.043/amount;targetPitch*=k;targetRoll*=k;targetHeave*=k;}
    const damp=1-Math.exp(-step/(manual?mix(.125,.090,feel):.18));
    q.pitch=mix(q.pitch,targetPitch,damp);
    q.roll=mix(q.roll,targetRoll,damp);
    q.heave=mix(q.heave,targetHeave,damp);
    q.travel=1.52*abs(q.pitch)+.87*abs(q.roll)+abs(q.heave);
  }
  const shell=car.shell;
  shell.rotation.x=q.pitch;shell.rotation.z=q.roll;
  // Offset around a sprung-mass centre (not the road origin). The wheel
  // hubs stay at their original ground contact height and world position.
  const pivot=.57;
  shell.position.set(pivot*sin(q.roll),pivot*(1-cos(q.roll)*cos(q.pitch))+q.heave,-pivot*cos(q.roll)*sin(q.pitch));
  const turn=abs(curvature)>1e-6;
  const radius=turn?1/abs(curvature):Infinity;
  for(let i=0;i<car.wheels.length;i++){
    const w=car.wheels[i],side=Math.sign(w.joint.position.x),inside=side*Math.sign(steer)<0;
    // Ackermann inner wheel turns more than the outer wheel, including
    // stationary parking steering. Rear wheels never steer.
    let target=0;
    if(w.front&&turn)target=Math.sign(steer)*Math.atan(wb/max(.8,radius+(inside?-track:track)));
    target=sat(target,-.74,.74);
    q.wheelYaw[i]=reset?target:mix(q.wheelYaw[i],target,1-Math.exp(-step/.075));
    w.joint.rotation.y=w.front?q.wheelYaw[i]:0;
    if(!reset&&turn&&abs(speed)>1e-5){
      // moveCar() already applied central distance. Add only the
      // inside/outside distance correction, retaining its real wheel spin
      // and reverse direction rather than inventing a motion animation.
      const yawRate=speed*curvature;
      let wheelSpeed=speed+yawRate*w.joint.position.x;
      if(w.front)wheelSpeed=Math.sign(speed)*Math.hypot(wheelSpeed,yawRate*wb);
      w.m.rotation.x-=(wheelSpeed-speed)*step/.354;
    }
  }
}
const mirrorTarget = new T.WebGLRenderTarget(384, 192),
  mirrorCam = new T.PerspectiveCamera(41, 2, 0.07, 225);
const centerMirrorTarget=new T.WebGLRenderTarget(384,112),
  centerMirrorCam=new T.PerspectiveCamera(31,384/112,.07,225);
const centerMirrorSurface=unlit(0xe5edf3,{map:centerMirrorTarget.texture});
centerMirrorTarget.texture.repeat.x=-1;centerMirrorTarget.texture.offset.x=1;
const mirrorSurface = unlit(0xe6f2fe, { map: mirrorTarget.texture });
mirrorTarget.texture.repeat.x = -1;
mirrorTarget.texture.offset.x = 1;
// Static vehicles in parking areas are physical bodies too. Capture their
// true world transform when constructed (including nested terrace groups).
const r74ParkedCars=[];
function r74RegisterParked(car){
  const q=car.root.getWorldPosition(new T.Vector3()),rot=car.root.getWorldQuaternion(new T.Quaternion());
  const heading=new T.Vector3(0,0,-1).applyQuaternion(rot);
  r74ParkedCars.push({x:q.x,s:-q.z,y:q.y,a:Math.atan2(-heading.x,-heading.z),v:0,mesh:{halfL:2.45,halfW:.96},r74Parked:true});
}
const player = sedan(scene, bottle, true),
  lead = sedan(scene, pearl),
  opposite = sedan(scene, paint(0x424f65));
// 黄昏与暮蓝时段自动点亮的前大灯路面光斑（零阴影开销，贴地柔光）
const headBeamMat = unlit(0xfff0c8, {
  map: texture(
    canvas(256, 256, (a, w, h) => {
      const gr = a.createRadialGradient(w / 2, h * 0.92, 6, w / 2, h * 0.55, w * 0.54);
      gr.addColorStop(0, 'rgba(255,244,213,0.43)');
      gr.addColorStop(0.45, 'rgba(255,232,175,0.21)');
      gr.addColorStop(1, 'rgba(255,220,150,0)');
      a.fillStyle = gr;
      a.fillRect(0, 0, w, h);
    }),
  ),
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
// Keep road-projected light patches on the grounded root; chassis pitch
// must not lift the far end of a 17m road light or bury it under asphalt.
const playerHeadBeams = group(player.root);
for (let side of [-1, 1]) {
  floor(playerHeadBeams, headBeamMat, side * 0.80, 0.085, -10.7, 4.3, 17.2);
}
playerHeadBeams.visible = false;
const cockpit = group(player.shell);
const dashScreen = canvas(1024, 384),
  din = ink(dashScreen, true),
  navCanvas = canvas(640, 320),
  navSurface = ink(navCanvas, true);
const dash = group(cockpit),
  steering = group(cockpit, 0.345, 0.868, -0.133);
steering.rotation.x = -0.357;
const wheel = group(steering),
  outline = spec(0x333333, 12),
  stitch = 0xdab895;
const wheelLeatherMat=context?new T.MeshStandardMaterial({
  color:0x373132,map:texture(grain('a8a29a',256,256,12),3,1),
  roughness:.57,metalness:.035,side:T.DoubleSide
}):material(0x383230);
const wheelSoftLeather=context?new T.MeshStandardMaterial({color:0x534640,map:texture(grain('afaba4',256,256,8),2,2),roughness:.66,side:T.DoubleSide}):material(0x534640);
const wheelAluminum=registerEnvMat(context?new T.MeshStandardMaterial({color:0xbfc7c8,metalness:.83,roughness:.31,envMap:environment,envMapIntensity:.82,side:T.DoubleSide}):material(0xbfc7c8));
function buildCabin() {
  // 两侧车门和 A 柱
  for (let side of [-1, 1]) {
    let d = group(dash);
    d.scale.x = side;
    box(d, leather, 0.854, 0.597, 0.12, 0.138, 0.558, 1.89);
    box(d, ebony, 0.857, 0.891, 0.12, 0.132, 0.108, 1.842);
    box(d, walnut, 0.778, 0.793, 0.12, 0.023, 0.086, 1.8);
    box(d, silver, 0.764, 0.84, 0.12, 0.013, 0.009, 1.8);
    box(d, leather, 0.756, 0.597, 0.195, 0.124, 0.083, 0.886);
    box(d, silver, 0.745, 0.748, -0.151, 0.031, 0.029, 0.218);
    rod(d, ebony, [0.825, 0.918, -1.025], [0.676, 1.453, -0.213], 0.052, 0.046);
    rod(d, 0x45413d, [0.812, 0.929, -1.01], [0.655, 1.451, -0.212], 0.038, 0.034);
    rod(d, 0x191c1d, [0.83, 0.912, 0.501], [0.662, 1.432, 0.5], 0.064);
    // 统一豪华深炭色车顶内衬纵梁，消除右上角米色突兀方块
    box(d, 0x2a2a2c, 0.648, 1.404, 0.21, 0.088, 0.062, 0.91);
    let seat = group(d, 0.371, 0, 0.308);
    oval(seat, leather, 0, 0.659, 0.435, 0.313, 0.493, 0.151, -0.14, 0, 24);
    oval(seat, leather, 0, 1.207, 0.497, 0.188, 0.159, 0.104, -0.08);
    for (let k of [-1, 1]) rod(seat, silver, [k * 0.08, 1.05, 0.459], [k * 0.08, 1.22, 0.482], 0.009);
    oval(seat, leather, 0, 0.417, 0.047, 0.328, 0.12, 0.415);
  }
  box(dash, 0x202021, 0, 0.281, 0, 1.7, 0.12, 2.2);
  // 多段弧形包覆台面，缝线，贯穿式出风口与胡桃木
  let shape = (u, v) => {
    let x = (u - 0.5) * 1.84;
    return [x, 0.944 + 0.028 * sin(v * 2.55) - 0.015 * x * x, -1.185 + 0.853 * v + 0.068 * cos(x * 3.9)];
  };
  grid(dash, ebony, 44, 16, shape);
  for (let [low, hi, c] of [
    [0.86, 0.972, vinyl],
    [0.795, 0.863, walnut],
    [0.789, 0.799, silk],
    [0.464, 0.79, leather],
  ]) {
    grid(dash, c, 44, 5, (u, v) => {
      let [x, , z] = shape(u, 1);
      return [x, mix(low, hi, v), z - 0.007 * v + 0.007 * sin(v * PI)];
    });
  }
  for (let v of [0.888, 0.895])
    path(
      dash,
      0x9e8066,
      Array.from({ length: 25 }, (_, i) => {
        let [x, y, z] = shape(i / 24, v);
        return [x, y + 0.001, z];
      }),
      0.0009,
      56,
      4,
    );
  for (let x of [-0.56, 0.716]) {
    let z = shape(x / 1.84 + 0.5, 1)[2];
    let vent = group(dash, x, 0.911, z + 0.021, x > 0 ? 0.16 : -0.23);
    box(vent, silver, 0, 0, 0, 0.245, 0.069, 0.036);
    box(vent, 0x0e1213, 0, 0, 0.021, 0.234, 0.063, 0.021);
    for (let i = -2; i <= 2; i++) box(vent, 0x454443, 0, i * 0.011, 0.033, 0.225, 0.0026, 0.004);
    box(vent, silver, 0, 0, 0.036, 0.036, 0.008, 0.009);
  }
  box(dash, walnut, 0, 0.572, -0.018, 0.282, 0.111, 0.871, 0, 0.19);
  box(dash, black, 0, 0.613, -0.054, 0.153, 0.022, 0.277);
  oval(dash, silver, 0, 0.661, -0.032, 0.044, 0.047, 0.058);
  let screen = group(dash, -0.044, 0.858, -0.259);
  screen.rotation.x = -0.196;
  box(screen, silk, 0, 0, -0.007, 0.386, 0.193, 0.023);
  box(screen, vinyl, 0, 0, 0.004, 0.382, 0.188, 0.019);
  plane(screen, navSurface, 0, 0, 0.015, 0.362, 0.169);
  for (let x of [-0.172, 0.09]) {
    disk(dash, silver, x, 0.724, -0.237, 0.024, 0.028);
    disk(dash, black, x, 0.724, -0.219, 0.022, 0.016);
  }
  box(dash, 0x292928, -0.045, 0.72, -0.25, 0.35, 0.06, 0.023);
  for (let i = 0; i < 6; i++) box(dash, silver, -0.123 + 0.031 * i, 0.726, -0.231, 0.027, 0.006, 0.009);
  let gauges = group(dash, 0.345, 0.921, -0.354);
  gauges.rotation.x = -0.21;
  oval(gauges, ebony, 0, 0.005, -0.068, 0.283, 0.136, 0.154, 0, 0, 36);
  box(gauges, 0x161a1b, 0, 0, 0.038, 0.481, 0.186, 0.101);
  plane(gauges, din, 0, 0.002, 0.091, 0.474, 0.179);
  // 真皮多功能方向盘
  rod(dash, black, [0.345, 0.823, -0.34], [0.345, 0.896, -0.132], 0.081, 0.047, 24);
  ring(wheel, outline, 0, 0, 0, 0.182, 0.022, 0, 0, 96);
  ring(wheel, wheelLeatherMat, 0, 0, .002, .184, .021, 0, 0, 96);
  ring(wheel, wheelSoftLeather, 0, 0, .014, .171, .0044, 0, 0, 90);
  // Tiny angled saddle stitches on the actual inner wheel face; bake merges
  // these into existing wheel batches (no independent draw per stitch).
  for(let j=0;j<86;j++){
    const a=j*tau/86;rod(wheel,stitch,[.168*cos(a),.168*sin(a),.016],[.174*cos(a+.022),.174*sin(a+.022),.019],.00095,.00095,5);
  }
  for (let d of [-1, 1]) {
    let pts = [];
    for (let j = 0; j <= 15; j++) {
      let t = -0.69 + j * 0.091;
      pts.push([d * 0.182 * cos(t), 0.182 * sin(t), 0.002]);
    }
    path(wheel, wheelLeatherMat, pts, 0.0245, 30, 14);
    oval(wheel, vinyl, d * 0.151, 0.029, 0.001, 0.018, 0.034, 0.017, 0, -d * 0.51);
    path(
      wheel,
      silver,
      [
        [0, -0.022, 0.009],
        [d * 0.066, -0.045, 0.012],
        [d * 0.102, -0.033, 0.014],
        [d * 0.172, -0.014, 0.01],
      ],
      0.008,
    );
    box(wheel, vinyl, d * 0.104, -0.003, 0.011, 0.123, 0.049, 0.032, 0, 0, 0.09 * d);
    for (let i = -1; i <= 1; i++)
      box(wheel, 0x686b6b, d * 0.119, i * 0.011, 0.029, 0.036, 0.002, 0.003, 0, 0, d * 0.08);
    box(wheel, silk, d * 0.089, 0, 0.028, 0.012, 0.024, 0.005);
    path(
      wheel,
      silver,
      [
        [d * 0.036, -0.031, 0.005],
        [d * 0.033, -0.071, 0.011],
        [d * 0.022, -0.109, 0.008],
        [d * 0.024, -0.181, 0.001],
      ],
      0.008,
    );
    rod(dash, black, [0.345 + d * 0.04, 0.897, -0.22], [0.345 + d * 0.191, 0.93, -0.204], 0.009, 0.013);
  }
  oval(wheel, vinyl, 0, -0.007, 0.015, 0.087, 0.071, 0.037, 0, 0, 32);
  oval(wheel,wheelSoftLeather,0,-.009,.026,.081,.066,.036,0,0,32);
  for(let d of [-1,1]){
    box(wheel,wheelAluminum,d*.105,-.035,.030,.088,.012,.012,0,0,d*.10);
    const cv=canvas(256,96,(a)=>{a.fillStyle='#25272a';a.fillRect(0,0,256,96);a.fillStyle='#eef0e6';a.font='24px sans-serif';a.textAlign='center';a.fillText(d<0?'＋     −      MODE':'SET    RES    LIM',128,36);a.font='29px sans-serif';a.fillText(d<0?'◀      ●      ▶':'◀      ●      ▶',128,74);});
    plane(wheel,unlit(0xffffff,{map:texture(cv)}),d*.109,.003,.031,.098,.038,0,0);
  }
  disk(wheel, 0x113e33, 0, 0, 0.061, 0.022, 0.005);
  ring(wheel, silver, 0, 0, 0.065, 0.022, 0.002, 0, 0, 32);
  for (let i of [-1, 1])
    path(
      wheel,
      silver,
      [
        [i * 0.015, 0.005, 0.065],
        [i * 0.008, 0, 0.066],
        [0, -0.009, 0.065],
      ],
      0.0018,
      5,
    );
  // 门缘包覆、扶手与双色缝线
  for (let d of [-1, 1]) {
    path(
      dash,
      cream,
      [
        [0.762 * d, 0.778, -0.354],
        [0.761 * d, 0.774, -0.068],
        [0.764 * d, 0.781, 0.31],
      ],
      0.0015,
      12,
    );
    path(
      dash,
      0xa26b4b,
      [
        [0.744 * d, 0.58, -0.191],
        [0.711 * d, 0.669, 0.065],
        [0.727 * d, 0.625, 0.453],
      ],
      0.023,
      14,
    );
    box(dash, 0x1c2121, 0.725 * d, 0.642, 0.072, 0.06, 0.012, 0.192);
    for (let k = 0; k < 3; k++) box(dash, silver, d * 0.725, 0.65, k * 0.041 + 0.01, 0.039, 0.005, 0.021);
  }
  // 贯穿式胡桃木饰条下沿微光氛围灯带（柔和琥珀金细线）
  path(
    dash,
    unlit(0xf5c97a),
    Array.from({ length: 25 }, (_, i) => {
      let [x, , z] = shape(i / 24, 1);
      return [x, 0.793, z + 0.004];
    }),
    0.0022,
    48,
    5,
  );
  // 贯穿前挡顶部的连贯车顶内饰压条与左右遮阳板（统一深炭麂皮豪华质感，后视镜支架无缝衔接）
  box(dash, 0x262628, 0, 1.454, -0.245, 1.38, 0.056, 0.11);
  box(dash, 0x2e2e30, 0, 1.464, -0.17, 1.32, 0.026, 0.14);
  for (let d of [-1, 1]) {
    box(dash, 0x353433, d * 0.36, 1.442, -0.215, 0.38, 0.016, 0.13, 0, 0.18);
  }
  // 前挡风玻璃动态双雨刮（晴天静置，京都细雨模式自动往复刮刷玻璃）
  const wiperArms = [];
  for (let [px, pz, len] of [
    [-0.1, -1.03, 0.56],
    [0.52, -1.01, 0.56],
  ]) {
    const piv = group(cockpit, px, 0.938, pz);
    piv.rotation.x = -0.66;
    rod(piv, 0x16181a, [0, 0, 0], [-len, 0.025, 0], 0.007, 0.0055, 6);
    box(piv, 0x202225, -len * 0.56, 0.015, 0.004, len * 0.78, 0.014, 0.008);
    wiperArms.push(piv);
  }
  window.updateWipers = function (t) {
    const raining = typeof currentAtmos !== 'undefined' && isRainR21();
    const sweep = raining ? 0.52 * (1 - cos(t * 3.1)) : 0;
    for (let w of wiperArms) {
      w.rotation.z = toward(w.rotation.z, -sweep, 0.14);
    }
  };
  // 车内流媒体无框后视镜：精准置于主驾视觉正中空档（x=+0.29，左右避开导航与工具栏，支架无缝接入顶梁）+ 精致京都御守
  rod(dash, 0x1a1c1e, [0.29, 1.448, -0.252], [0.29, 1.414, -0.268], 0.007, 0.007, 8);
  box(dash, 0x131719, 0.29, 1.399, -0.272, 0.226, 0.064, 0.016);
  box(dash,0x657071,.29,1.369,-.262,.216,.004,.005);
  rod(dash, 0xd4a44a, [0.29, 1.38, -0.272], [0.29, 1.355, -0.272], 0.002, 0.002, 6);
  box(dash, 0xa82824, 0.29, 1.341, -0.272, 0.02, 0.028, 0.007);
  box(dash, 0xe8c468, 0.29, 1.341, -0.268, 0.013, 0.0035, 0.003);
  const cabinMirror = plane(cockpit, centerMirrorSurface, 0.29, 1.399, -0.262, 0.216, 0.053);
  cabinMirror.renderOrder = 2;
  bake(dash);
  bake(wheel);
}
buildCabin();

// 仪表和中控的显示内容来自同一份行车状态。
function paintInstruments(v, gear, signal, meters, left) {
  const a = dashScreen.getContext('2d');
  let speed = Math.round(abs(v) * 3.6);
  // R44: two high-contrast, real instrument scales. Draw into the existing
  // texture only; no additional WebGL layers, shader or downloadable asset.
  const grad=a.createLinearGradient(0,0,0,384);
  grad.addColorStop(0,'#101923');grad.addColorStop(.5,'#080f19');grad.addColorStop(1,'#111d26');
  a.fillStyle=grad;a.fillRect(0,0,1024,384);
  a.textAlign='center';a.textBaseline='middle';
  function txt(c,size,t,x,y,weight=600){
    a.fillStyle=c;a.font=weight+' '+size+'px Arial,sans-serif';a.fillText(t,x,y);
  }
  const p=typeof state!=='undefined'?state:null,
    sport=p&&typeof r39Sport!=='undefined'&&r39Sport.active(p),
    rpm=p&&typeof r39Sport!=='undefined'?r39Sport.rpm(p):800+speed*32,
    shift=sport&&p.r39Drive.shift>0,
    label=p&&typeof r39Sport!=='undefined'?r39Sport.label(p):gear===0?'P':gear>0?'D':'R';
  const angle=f=>PI*(.75+1.50*f);
  for(const side of [-1,1]){
    const cx=512+side*300,cy=188,frac=side<0?sat(speed/160):sat(rpm/8000),
      accent=side<0?'#58d9fb':rpm>=5600?'#ff725b':rpm>=4200?'#ffbd63':'#75e6bc';
    a.beginPath();a.arc(cx,cy,154,0,tau);a.fillStyle='#101b27';a.fill();
    a.strokeStyle='#536d7e';a.lineWidth=2;a.stroke();
    a.beginPath();a.arc(cx,cy,143,angle(0),angle(1));a.strokeStyle='#253847';a.lineWidth=12;a.stroke();
    a.beginPath();a.arc(cx,cy,143,angle(0),angle(frac));a.strokeStyle=accent;a.lineWidth=12;a.stroke();
    if(side>0){a.beginPath();a.arc(cx,cy,155,angle(.72),angle(1));a.strokeStyle='#dc594a';a.lineWidth=5;a.stroke();}
    for(let n=0;n<=40;n++){
      const t=angle(n/40),major=n%5===0;
      a.strokeStyle=major?'#edf4f8':'#7791a0';a.lineWidth=major?3:1.5;
      a.beginPath();a.moveTo(cx+129*cos(t),cy+129*sin(t));
      a.lineTo(cx+(major?116:122)*cos(t),cy+(major?116:122)*sin(t));a.stroke();
      if(major)txt('#cbdce7',21,side<0?n*4:n/5,cx+101*cos(t),cy+101*sin(t));
    }
    const t=angle(frac);
    a.strokeStyle='#f8fbff';a.lineWidth=4;a.beginPath();a.moveTo(cx-17*cos(t),cy-17*sin(t));
    a.lineTo(cx+115*cos(t),cy+115*sin(t));a.stroke();
    a.beginPath();a.arc(cx,cy,9,0,tau);a.fillStyle=accent;a.fill();
    txt(accent,21,side<0?'km/h':'×1000 RPM',cx,cy+75);
  }
  // Preserve the central fuel / distance / parking warning overlay from
  // paintTravelDash. Gear and speed no longer overlap the numeric readout.
  a.fillStyle='#111d29';a.fillRect(382,34,260,304);
  a.strokeStyle='#446379';a.lineWidth=2;a.strokeRect(382,34,260,304);
  const grip=typeof r48Grip!=='undefined'&&p?r48Grip.hud(p):null;
  txt(sport?'#74e9c5':'#b0c3ce',21,sport?(grip?.wet?'SPORT · WET':'SPORT · DRY'):'KYOTO DRIVE',512,58,700);
  if(sport&&grip){const c=grip.load>=80?'#ff7463':grip.load>=50?'#ffbd63':'#74e9c5';a.fillStyle='#263747';a.fillRect(411,78,202,6);a.fillStyle=c;a.fillRect(411,78,202*grip.load/100,6);}
  txt('#f6fbff',106,speed,512,130,700);
  txt('#9ab7c9',23,'km/h',512,197);
  txt(shift?'#ffbd63':'#e1f2fc',43,label,512,230,700);
  if(shift)txt('#ffbd63',16,'SHIFT',610,230,700);
  if(p){
    // Actual pedal pressure, including police-controlled braking.
    for(const [x,value,title,color] of [[103,p.gas,'油门 / GAS','#58dfb2'],[689,p.brake,'制动 / BRAKE','#ff7463']]){
      a.fillStyle='#263747';a.fillRect(x,352,232,13);
      a.fillStyle=color;a.fillRect(x,352,232*sat(value),13);
      txt('#d4e4ed',16,title,x+116,336);
    }
  }
  if (signal) {
    a.save();
    a.translate(512 - signal * 80, 93);
    a.scale(signal, 1);
    a.fillStyle = '#58ffa5';
    a.beginPath();
    a.moveTo(-22, 0);
    a.lineTo(0, -19);
    a.lineTo(0, -7);
    a.lineTo(24, -7);
    a.lineTo(24, 7);
    a.lineTo(0, 7);
    a.lineTo(0, 19);
    a.closePath();
    a.fill();
    a.restore();
  }
  din.map.needsUpdate = true;
}

// 外部视角下的驾驶员和头枕。相机回到右座时隐藏驾驶员以避免穿模。
function driverModel(car, full) {
  let seat = group(car.shell);
  if (!full)
    for (let x of [-0.35, 0.35]) {
      oval(seat, 0x434341, x, 0.771, 0.63, 0.29, 0.382, 0.136);
      oval(seat, 0x3b3a37, x, 1.168, 0.697, 0.174, 0.149, 0.108);
    }
  oval(seat, 0x454e54, 0.348, 0.848, 0.431, 0.209, 0.304, 0.16);
  oval(seat, 0xc29775, 0.346, 1.193, 0.398, 0.101, 0.135, 0.108);
  oval(seat, 0x292321, 0.346, 1.263, 0.424, 0.108, 0.086, 0.104);
  for (let d of [-1, 1]) {
    let X = 0.346 + d * 0.184;
    rod(seat, 0x46515c, [X, 0.993, 0.42], [X, 0.799, 0.12], 0.083, 0.052);
    rod(seat, 0x4b5356, [X, 0.799, 0.12], [X, 0.895, -0.085], 0.054, 0.043);
    oval(seat, 0xb48a6f, X, 0.9, -0.108, 0.041, 0.049, 0.044);
  }
  return bake(seat);
}
const occupant = driverModel(player, true);
driverModel(lead, false);
driverModel(opposite, false);
if (context) {
  const sideSheen = spec(0x8eb1ac, 18, {
    transparent: true,
    opacity: 0.049,
    envMap: environment,
    combine: T.MixOperation,
    reflectivity: 0.72,
    depthWrite: false,
  });
  for (let d of [-1, 1])
    quad(
      cockpit,
      sideSheen,
      [d * 0.869, 0.936, -1.01],
      [d * 0.689, 1.431, -0.24],
      [d * 0.689, 1.45, 0.899],
      [d * 0.848, 0.976, 1.677],
    );
}
