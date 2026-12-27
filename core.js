'use strict';
const T = THREE,
  PI = Math.PI,
  tau = 2 * PI,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs,
  min = Math.min,
  max = Math.max,
  pow = Math.pow,
  sqrt = Math.sqrt;
const sat = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, f) => a + (b - a) * f,
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x)),
  toward = (x, y, d) => x + sat(y - x, -d, d);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
let seed = 53097;
function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return mix(a, b, seed / 4294967296);
}
const pick = (xs) => xs[Math.floor(rand(0, xs.length))];
const screenEl = document.getElementById('view'),
  scene = new T.Scene(),
  driverCam = new T.PerspectiveCamera(60, 1, 0.035, 1600);
const glSettings = {
  antialias: location.hash !== '#capture',
  alpha: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
};
window.kyotoBoot?.setPhase('初始化 WebGL 图形');
function tryInitialContext(type) {
  try { return screenEl.getContext(type, glSettings); }
  catch (e) { console.warn('WebGL context unavailable:', type, e); return null; }
}
const context = new URLSearchParams(location.search).get('compat') === '1'
  ? null : tryInitialContext('webgl2') || tryInitialContext('webgl');
window.kyotoBoot?.setPhase(context?'创建 WebGL 渲染器':'创建兼容渲染器');
const renderer = context
  ? new T.WebGLRenderer({ canvas: screenEl, context, ...glSettings })
  : new ScenicCPU(screenEl);
if (!context) document.getElementById('quality').textContent = '画质 · 兼容模式';
window.kyotoBoot?.setPhase('准备场景与基本材质');
renderer.outputColorSpace = T.SRGBColorSpace;
if (context) {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
}
// R43: B is the first place several independent lazy builders overlap.
// Permit only one heavy scene-construction job per painted frame when
// approaching this intersection. Physical signals, paths and AI never wait.
const r43Budget=(()=>{
 let active=false,used=false,kind=null;
 const stats={frames:0,claimed:0,deferred:0,byKind:{},maxInFrame:0,frameJobs:0};
 function begin(p){active=Math.hypot(p.x+700,p.s-270)<225;used=false;kind=null;stats.frameJobs=0;if(active)stats.frames++;}
 function claim(job){
  if(!active)return true;
  if(used){stats.deferred++;return false;}
  used=true;kind=job;stats.claimed++;stats.frameJobs++;stats.maxInFrame=Math.max(stats.maxInFrame,stats.frameJobs);
  stats.byKind[job]=(stats.byKind[job]||0)+1;return true;
 }
 return {begin,claim,stats,get active(){return active;},get kind(){return kind;}};
})();
const hemi = new T.HemisphereLight(0xd9efff, 0x767a68, 1.08),
  sun = new T.DirectionalLight(0xfff1d6, 2.55),
  rimLight = new T.DirectionalLight(0x9bc8e8, 0.52);
sun.position.set(-62, 82, -45);
rimLight.position.set(70, 38, 65);
scene.add(hemi, sun, rimLight);
scene.fog = new T.FogExp2(0xd2e5ec, 0.0036);
scene.background = new T.Color(0xbbe0ee);
const matCache = new Map(),
  plain = context
    ? new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.78,
        metalness: 0.04,
        envMapIntensity: 0.44,
        side: T.DoubleSide,
      })
    : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
function material(c, extra) {
  if (c?.isMaterial) return c;
  if (extra) {
    return context && !extra.isLambert
      ? new T.MeshStandardMaterial({
          color: c,
          roughness: extra.roughness ?? 0.76,
          metalness: extra.metalness ?? 0.04,
          envMapIntensity: extra.envMapIntensity ?? 0.4,
          side: T.DoubleSide,
          ...extra,
        })
      : new T.MeshLambertMaterial({ color: c, side: T.DoubleSide, ...extra });
  }
  if (!matCache.has(c)) {
    const m = context
      ? new T.MeshStandardMaterial({
          color: c,
          roughness: 0.78,
          metalness: 0.04,
          envMapIntensity: 0.44,
          side: T.DoubleSide,
        })
      : new T.MeshLambertMaterial({ color: c, side: T.DoubleSide });
    m.userData.isPlainBase = true;
    matCache.set(c, m);
  }
  return matCache.get(c);
}
const unlit = (c, props = {}) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, ...props });
const spec = (c, shine = 30, props = {}) =>
  new T.MeshPhongMaterial({
    color: c,
    shininess: shine,
    specular: 0x373937,
    side: T.DoubleSide,
    ...props,
  });
function group(parent = scene, x = 0, y = 0, z = 0, ry = 0) {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  return g;
}
// R45: small immutable ground footprints survive geometry batching. Spatial
// cells limit every query; there is no scene traversal in the driving loop.
const r45Solid=(()=>{
 const cell=12,buckets=new Map(),records=[],keys=new Set();
 const key=(x,s)=>Math.floor(x/cell)+','+Math.floor(s/cell);
 const stats={posts:0,buildings:0,queries:0,walkerCorrections:0,walkerBlocked:0};
 function add(g,x,y,z,r,kind,w=0,d=0){
  g.updateWorldMatrix(true,false);
  const q=V(x,y,z).applyMatrix4(g.matrixWorld),axis=V(1,0,0).transformDirection(g.matrixWorld);
  const o={x:q.x,s:-q.z,y:q.y,r,kind,a:Math.atan2(-axis.z,axis.x),w,d};
  if(!Number.isFinite(q.x+q.y+q.z)||r<=0)return;
  const k=[kind,Math.round(q.x*100),Math.round(q.y*100),Math.round(q.z*100),Math.round(w*100),Math.round(d*100)].join('/');
  if(keys.has(k))return;keys.add(k);records.push(o);
  const id=key(o.x,o.s);if(!buckets.has(id))buckets.set(id,[]);buckets.get(id).push(o);
  if(kind==='building')stats.buildings++;else stats.posts++;
 }
 function near(x,s,y,range=5,buildings=false){
  stats.queries++;const r=range+(buildings?8:2),out=[];
  for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)
   for(let j=Math.floor((s-r)/cell);j<=Math.floor((s+r)/cell);j++)
    for(const o of buckets.get(i+','+j)||[]){
     if(!buildings&&o.kind==='building'||abs(o.y-y)>1.45)continue;
     if(abs(o.x-x)<=range+o.r&&abs(o.s-s)<=range+o.r)out.push(o);
    }
  return out;
 }
 function post(g,x,y,z,r,kind='pole'){add(g,x,y,z,r,kind);}
 function building(g,x,y,z,w,d){add(g,x,y,z,Math.hypot(w,d)/2,'building',w,d);}
 function pointDepth(x,s,o,margin){
  if(o.kind!=='building')return o.r+margin-Math.hypot(x-o.x,s-o.s);
  const dx=x-o.x,ds=s-o.s,u=dx*cos(o.a)+ds*sin(o.a),v=ds*cos(o.a)-dx*sin(o.a);
  const qx=abs(u)-o.w/2,qz=abs(v)-o.d/2;
  return margin-(Math.hypot(max(qx,0),max(qz,0))+min(max(qx,qz),0));
 }
 function walkerClear(x,y,z,margin=.38){
  return near(x,-z,y,.7,true).every(o=>pointDepth(x,-z,o,margin)<=0);
 }
 // Prefer the original safe location. When the requested path intersects
 // a solid object, pick its nearest free point outside the driving lane.
 function safeWalker(x,y,z,ax=x,az=z,margin=.38){
  if(walkerClear(x,y,z,margin))return {x,z,y};
  let best=null;const onRoad=roadPointClear(x,-z);
  for(const radius of [.28,.45,.65,.85,1.1,1.4]){
   for(let i=0;i<12;i++){
    const a=i*PI/6,xx=x+sin(a)*radius,zz=z+cos(a)*radius;
    if(!onRoad&&roadPointClear(xx,-zz)||!walkerClear(xx,y,zz,margin))continue;
    const cost=Math.hypot(xx-x,zz-z)+.12*Math.hypot(xx-ax,zz-az);
    if(!best||cost<best.cost)best={x:xx,z:zz,y,cost};
   }
   if(best){stats.walkerCorrections++;return best;}
  }
  stats.walkerBlocked++;return null;
 }
 return {post,building,near,pointDepth,walkerClear,safeWalker,records,stats};
})();
const r45SolidPost=(g,x,y,z,r,kind)=>r45Solid.post(g,x,y,z,r,kind);
function mesh(p, geo, c, x = 0, y = 0, z = 0) {
  let m = new T.Mesh(geo, material(c));
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
const cube = new T.BoxGeometry(),
  orb = new T.SphereGeometry(1, 12, 9),
  geoMap = {};
function box(p, c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
  let m = mesh(p, cube, c, x, y, z);
  m.scale.set(w, h, d);
  m.rotation.set(rx, ry, rz, 'YXZ');
  return m;
}
function oval(p, c, x, y, z, w, h, d, rx = 0, rz = 0, detail = 0) {
  let geom = detail
    ? (geoMap['o' + detail] ??= new T.SphereGeometry(1, detail, Math.ceil(detail * 0.6)))
    : orb;
  let m = mesh(p, geom, c, x, y, z);
  m.scale.set(w, h, d);
  m.rotation.set(rx, 0, rz);
  return m;
}
function rod(p, c, a, b, r, r2 = r, n = 10) {
  let v = V(...b).sub(V(...a)),
    key = n + '_' + (r2 / r).toFixed(2);
  let geo = (geoMap[key] ??= new T.CylinderGeometry(r2 / r, 1, 1, n));
  let m = mesh(p, geo, c);
  m.scale.set(r, v.length(), r);
  m.position.set(...a).addScaledVector(v, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return m;
}
function disk(p, c, x, y, z, r, d, n = 32) {
  return rod(p, c, [x, y, z - d / 2], [x, y, z + d / 2], r, r, n);
}
function ring(p, c, x, y, z, r, size, rx = 0, ry = 0, n = 48) {
  let m = mesh(p, new T.TorusGeometry(r, size, 10, n), c, x, y, z);
  m.rotation.set(rx, ry, 0);
  return m;
}
function path(p, c, ps, r, n = 16, k = 7, closed = false) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        ps.map((v) => V(...v)),
        closed,
      ),
      n,
      r,
      k,
      closed,
    ),
    c,
  );
}
function grid(p, c, n, m, at) {
  let g = new T.BufferGeometry(),
    pos = [],
    uv = [],
    ix = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      let a = i / n,
        b = j / m;
      pos.push(...at(a, b, i, j));
      uv.push(a, b);
      let t = j * (n + 1) + i;
      if (i * j) ix.push(t - n - 2, t - n - 1, t, t - n - 2, t, t - 1);
    }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return mesh(p, g, c);
}
function quad(p, c, a, b, d, e) {
  return grid(p, c, 1, 1, (u, v) => (v ? (u ? d : e) : u ? b : a));
}
function plane(p, c, x, y, z, w, h, ry = 0, rx = 0) {
  let m = mesh(p, (geoMap.plane ??= new T.PlaneGeometry()), c, x, y, z);
  m.scale.set(w, h, 1);
  m.rotation.set(rx, ry, 0, 'YXZ');
  return m;
}
function floor(p, c, x, y, z, w, h) {
  return plane(p, c, x, y, z, w, h, 0, -PI / 2);
}
// 将同一街区的静态零件按材质合批，保留动态关节和碰撞数据。
function bake(g) {
  let data = new Map();
  g.updateWorldMatrix(true, true);
  let inv = g.matrixWorld.clone().invert(),
    v = V(),
    nm = new T.Matrix3(),
    tm = new T.Matrix4();
  let sprites = [];
  g.traverse((o) => {
    if (o.isSprite) {
      sprites.push({ s: o, p: V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv) });
      return;
    }
    if (!o.isMesh) return;
    let mat = o.material;
    let dest =
      (mat.userData?.isPlainBase || mat.isMeshLambertMaterial) &&
      !mat.map &&
      !mat.transparent &&
      !mat.alphaTest &&
      (!mat.emissive || !mat.emissive.getHex())
        ? plain
        : mat;
    if (!data.has(dest)) data.set(dest, { p: [], n: [], uv: [], c: [], i: [] });
    let d = data.get(dest),
      base = d.p.length / 3,
      geo = o.geometry,
      A = geo.attributes;
    tm.multiplyMatrices(inv, o.matrixWorld);
    nm.getNormalMatrix(tm);
    for (let j = 0; j < A.position.count; j++) {
      v.fromBufferAttribute(A.position, j).applyMatrix4(tm);
      d.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(A.normal, j).applyNormalMatrix(nm).normalize();
      d.n.push(v.x, v.y, v.z);
      d.uv.push(A.uv.getX(j), A.uv.getY(j));
      if (dest === plain) {
        let q = mat.color;
        if (A.color) d.c.push(A.color.getX(j), A.color.getY(j), A.color.getZ(j));
        else d.c.push(q.r, q.g, q.b);
      } else if (dest.vertexColors) {
        if (A.color) d.c.push(A.color.getX(j), A.color.getY(j), A.color.getZ(j));
        else d.c.push(1, 1, 1);
      }
    }
    if (geo.index) for (let ind of geo.index.array) d.i.push(ind + base);
    else for (let i = base; i < d.p.length / 3; i++) d.i.push(i);
  });
  g.clear();
  for (let [m, d] of data) {
    let geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(d.p, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(d.n, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(d.uv, 2));
    if (d.c.length) geo.setAttribute('color', new T.Float32BufferAttribute(d.c, 3));
    geo.setIndex(d.i);
    mesh(g, geo, m);
  }
  for (let { s, p } of sprites) {
    s.position.copy(p);
    g.add(s);
  }
  return g;
}
function canvas(w, h, fn) {
  let cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  let a = cv.getContext('2d', { willReadFrequently: true });
  fn?.(a, w, h);
  return cv;
}
function texture(cv, s = 1, t = 1) {
  let m = new T.CanvasTexture(cv);
  m.colorSpace = T.SRGBColorSpace;
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.repeat.set(s, t);
  const maxAniso = context && renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
  m.anisotropy = location.hash === '#capture' ? 1 : min(12, maxAniso);
  return m;
}
const _normCvCache = new WeakMap();
// 实时 Sobel 高度转切线空间法线贴图（带 WeakMap 缓存，同张源图只算一次，零性能负担）
function normalMapFromCanvas(srcCv, strength = 2.2, sx = 1, sy = 1) {
  if (!context || !srcCv) return null;
  const cacheKey = strength.toFixed(2);
  let byStr = _normCvCache.get(srcCv);
  if (!byStr) {
    byStr = new Map();
    _normCvCache.set(srcCv, byStr);
  }
  let outCv = byStr.get(cacheKey);
  if (!outCv) {
    const w = min(512, srcCv.width),
      h = min(512, srcCv.height);
    const tmp = canvas(w, h, (ctx) => ctx.drawImage(srcCv, 0, 0, w, h));
    const src = tmp.getContext('2d').getImageData(0, 0, w, h).data;
    const lum = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const k = i * 4;
      lum[i] = (src[k] * 0.299 + src[k + 1] * 0.587 + src[k + 2] * 0.114) / 255;
    }
    outCv = canvas(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      const at = (x, y) => lum[((y + h) % h) * w + ((x + w) % w)];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const tl = at(x - 1, y - 1),
            t = at(x, y - 1),
            tr = at(x + 1, y - 1),
            l = at(x - 1, y),
            r = at(x + 1, y),
            bl = at(x - 1, y + 1),
            b = at(x, y + 1),
            br = at(x + 1, y + 1);
          const gx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
          const gy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
          const inv = 1 / Math.hypot(gx, gy, 1);
          const idx = (y * w + x) * 4;
          d[idx] = Math.round((-gx * inv * 0.5 + 0.5) * 255);
          d[idx + 1] = Math.round((gy * inv * 0.5 + 0.5) * 255);
          d[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
          d[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    byStr.set(cacheKey, outCv);
  }
  const tex = new T.CanvasTexture(outCv);
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(sx, sy);
  const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
  tex.anisotropy = location.hash === '#capture' ? 1 : min(12, maxAniso);
  return tex;
}
function ink(cv, light = false, props = {}) {
  return (light ? unlit : material)(0xffffff, { map: texture(cv), ...props });
}
function label(str, bg, fg, w = 384, h = 96, size = 62, font = 'serif', vertical = false) {
  const mat=ink(
    canvas(w, h, (a) => {
      a.fillStyle = bg;
      a.fillRect(0, 0, w, h);
      a.textAlign = 'center';
      a.textBaseline = 'middle';
      a.fillStyle = fg;
      a.font = 'bold ' + size + 'px ' + font;
      if (vertical) [...str].forEach((c, i) => a.fillText(c, w / 2, ((i + 0.53) * h) / str.length));
      else a.fillText(str, w / 2, h * 0.54, w * 0.95);
    }),
  );
  if(/鸭川|鴨川|祇园|祇園|八幡|清水寺|二年坂|三年坂|东山|東山/.test(str))mat.userData.r28Destination=true;
  return mat;
}
function grain(col, w = 512, h = w, intensity = 16, type = '') {
  return canvas(w, h, (a) => {
    let data = a.createImageData(w, h),
      rgb = col.match(/../g).map((x) => parseInt(x, 16)),
      k = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let l = rand(-1, 1) * intensity,
          xy = x + sin(y * 0.041) * 3;
        if (type === 'wood') {
          let d = y + 6 * sin((2 * tau * x) / w + y * 0.02) + 1.7 * sin((4 * tau * x) / w + y * 0.07);
          l += 9 * sin(d * 2.1) + 6 * sin(d * 0.36) + 7 * sin(d * 3.9) + 7 * cos(d * 0.14);
        }
        if (type === 'road')
          l += rand(-7, 6) + (rand() > 0.97 ? rand(-34, 32) : 0) + 4 * sin(x * 0.08) * cos(y * 0.055);
        for (let b of rgb) data.data[k++] = b + l;
        data.data[k++] = 255;
      }
    a.putImageData(data, 0, 0);
  });
}
const shade = unlit(0x13192a, {
  map: texture(
    canvas(128, 128, (a) => {
      let d = a.createRadialGradient(64, 64, 0, 64, 64, 64);
      d.addColorStop(0, '#ffffffff');
      d.addColorStop(0.55, '#ffffffbb');
      d.addColorStop(1, '#ffffff00');
      a.fillStyle = d;
      a.fillRect(0, 0, 128, 128);
    }),
  ),
  transparent: true,
  opacity: 0.57,
  depthWrite: false,
});
function shadow(p, x, z, w, d, y = 0.022) {
  return floor(p, shade, x, y, z, w, d);
}
const envMaterials = [];
function registerEnvMat(m) {
  if (m?.isMaterial && !envMaterials.includes(m)) envMaterials.push(m);
  return m;
}
let pmremGen = context && typeof T.PMREMGenerator === 'function' ? new T.PMREMGenerator(renderer) : null;
if (pmremGen && pmremGen.compileCubemapShader) pmremGen.compileCubemapShader();
function buildEnvCube(cfg,precompute=true) {
  const skyFace = canvas(512, 512, (a, w, h) => {
    const gr = a.createRadialGradient(w * 0.34, h * 0.38, 12, w * 0.5, h * 0.5, w * 0.78);
    gr.addColorStop(0, cfg.sunGlow);
    gr.addColorStop(0.28, cfg.skyMid);
    gr.addColorStop(0.72, cfg.skyTop);
    gr.addColorStop(1, cfg.skyEdge);
    a.fillStyle = gr;
    a.fillRect(0, 0, w, h);
    a.fillStyle = cfg.cloudTint;
    for (let i = 0; i < 28; i++) {
      a.beginPath();
      a.ellipse(rand(24, w - 24), rand(24, h - 24), rand(38, 120), rand(14, 42), rand(-0.4, 0.4), 0, tau);
      a.fill();
    }
  });
  const groundFace = canvas(256, 256, (a, w, h) => {
    const gr = a.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7);
    gr.addColorStop(0, cfg.groundA);
    gr.addColorStop(1, cfg.groundB);
    a.fillStyle = gr;
    a.fillRect(0, 0, w, h);
  });
  const sideFace = canvas(512, 512, (a, w, h) => {
    const gr = a.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, cfg.skyEdge);
    gr.addColorStop(0.26, cfg.skyMid);
    gr.addColorStop(0.47, cfg.horizon);
    gr.addColorStop(0.505, cfg.ridge);
    gr.addColorStop(0.56, cfg.groundA);
    gr.addColorStop(1, cfg.groundB);
    a.fillStyle = gr;
    a.fillRect(0, 0, w, h);
    const sg = a.createRadialGradient(w * 0.28, h * cfg.sunY, 8, w * 0.28, h * cfg.sunY, w * 0.36);
    sg.addColorStop(0, cfg.sunHot);
    sg.addColorStop(0.34, cfg.sunSoft);
    sg.addColorStop(1, 'rgba(255,220,160,0)');
    a.fillStyle = sg;
    a.fillRect(0, 0, w, h);
    a.fillStyle = cfg.ridge;
    a.beginPath();
    a.moveTo(0, h * 0.51);
    for (let x = 0; x <= w; x += 8) a.lineTo(x, h * 0.455 + 16 * sin(x * 0.018) + 8 * cos(x * 0.047));
    a.lineTo(w, h * 0.52);
    a.closePath();
    a.fill();
    for (let i = 0; i < 48; i++) {
      a.fillStyle = pick(cfg.cityCols);
      a.fillRect(rand(0, w), h * 0.52, rand(8, 38), -rand(10, 48));
    }
    if (cfg.lanternDots) {
      for (let i = 0; i < 34; i++) {
        const lx = rand(12, w - 12),
          ly = h * rand(0.49, 0.538);
        const lg = a.createRadialGradient(lx, ly, 2, lx, ly, rand(10, 26));
        lg.addColorStop(0, 'rgba(255,228,152,0.96)');
        lg.addColorStop(0.48, 'rgba(255,180,82,0.38)');
        lg.addColorStop(1, 'rgba(255,160,68,0)');
        a.fillStyle = lg;
        a.fillRect(lx - 28, ly - 28, 56, 56);
      }
    }
  });
  const t = new T.CubeTexture([sideFace, sideFace, skyFace, groundFace, sideFace, sideFace]);
  t.colorSpace = T.SRGBColorSpace;
  t.needsUpdate = true;
  if (precompute && pmremGen) {
    try {
      const rt = pmremGen.fromCubemap(t);
      t.dispose();
      return rt.texture;
    } catch {}
  }
  return t;
}
const envMaps = {
  day: buildEnvCube({
    sunGlow: '#fffbe8',
    skyMid: '#9fd7f6',
    skyTop: '#3e84c4',
    skyEdge: '#215ea0',
    horizon: '#eef7f4',
    cloudTint: 'rgba(255,253,246,0.34)',
    ridge: '#43685c',
    groundA: '#4c514c',
    groundB: '#262b28',
    sunY: 0.31,
    sunHot: 'rgba(255,251,230,0.9)',
    sunSoft: 'rgba(255,235,190,0.34)',
    cityCols: ['#2e3d35', '#4c5c49', '#6e523e', '#d9c59c', '#7f8c8a'],
    lanternDots: false,
  }),
  sunset: buildEnvCube({
    sunGlow: '#ffe5a8',
    skyMid: '#e8956b',
    skyTop: '#605a84',
    skyEdge: '#324276',
    horizon: '#ffc07f',
    cloudTint: 'rgba(255,212,162,0.38)',
    ridge: '#5d4248',
    groundA: '#453937',
    groundB: '#231e21',
    sunY: 0.41,
    sunHot: 'rgba(255,236,172,0.96)',
    sunSoft: 'rgba(255,166,88,0.44)',
    cityCols: ['#352824', '#4d352d', '#6e4533', '#dfa46c', '#5b4b52'],
    lanternDots: true,
  },false),
  dusk: buildEnvCube({
    sunGlow: '#d7e2ff',
    skyMid: '#3a4f82',
    skyTop: '#1d2d58',
    skyEdge: '#101b3a',
    horizon: '#5b6c9b',
    cloudTint: 'rgba(136,154,198,0.22)',
    ridge: '#25314d',
    groundA: '#242b38',
    groundB: '#121620',
    sunY: 0.36,
    sunHot: 'rgba(246,242,216,0.72)',
    sunSoft: 'rgba(162,188,240,0.24)',
    cityCols: ['#1c2436', '#2a3242', '#3d332d', '#e4b362', '#4a556e'],
    lanternDots: true,
  },false),
  rain: buildEnvCube({
    sunGlow: '#eef4f8',
    skyMid: '#a5b7c3',
    skyTop: '#687d8d',
    skyEdge: '#475b6b',
    horizon: '#ccd7de',
    cloudTint: 'rgba(235,242,246,0.36)',
    ridge: '#53686a',
    groundA: '#3b4246',
    groundB: '#1f2529',
    sunY: 0.34,
    sunHot: 'rgba(238,246,252,0.68)',
    sunSoft: 'rgba(196,212,224,0.28)',
    cityCols: ['#2c353a', '#434d52', '#524b44', '#d8be8a', '#6d7b82'],
    lanternDots: true,
  },false),
};
let globalReflections = true;
let environment = envMaps.day;
if (pmremGen) {pmremGen.dispose();pmremGen=null;}
// Filter the other three reflection cubes only when that time/weather is
// selected. Original canvas pixels and RNG order are unchanged.
function prepareEnvironmentMood(mood) {
  const t=envMaps[mood];
  if(!context||!t?.isCubeTexture||t.userData.r20Prepared)return;
  t.userData.r20Prepared=true;
  let gen;
  try{
    gen=new T.PMREMGenerator(renderer);
    const rt=gen.fromCubemap(t);
    envMaps[mood]=rt.texture;t.dispose();
  }catch(e){console.warn('Optional environment filtering fallback',mood,e);}
  finally{gen?.dispose();}
}
if (context) {
  scene.environment = environment;
  registerEnvMat(plain);
}
function setEnvironmentMood(mood) {
  if(typeof seasonR21!=='undefined'&&seasonR21.raining&&mood==='day')mood='rain';
  prepareEnvironmentMood(mood);
  const next = envMaps[mood] || envMaps.day;
  environment = next;
  if (context) scene.environment = globalReflections ? next : null;
  for (let m of envMaterials) {
    if (!m?.isMaterial) continue;
    m.envMap = next;
    m.needsUpdate = true;
  }
}
const silver = registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xdce2e1,
          metalness: 0.92,
          roughness: 0.14,
          envMap: environment,
          envMapIntensity: 1.48,
          side: T.DoubleSide,
        })
      : spec(0xc4c9c8, 80, { envMap: environment, combine: T.MixOperation, reflectivity: 0.55 }),
  ),
  black = material(0x171b20),
  rubber = context
    ? new T.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.88, metalness: 0.04, side: T.DoubleSide })
    : material(0x222326);
