'use strict';
const blocks = [];
function segment(g, x, z, d) {
  blocks.push({ g: bake(g), x, z, d });
}
const asphaltCanvas = (function () {
    // 1024 级写实日本深炭灰沥青路面（细石骨料 + 车辙压光带 + 中央铺装缝 + 路沿接地暗角）
    const cv = grain('44484d', 1024, 1024, 15, 'road');
    const a = cv.getContext('2d');
    // 双车道轮胎压实微暗轨迹
    for (let x of [235, 392, 632, 789]) {
      const gr = a.createLinearGradient(x - 60, 0, x + 60, 0);
      gr.addColorStop(0, 'rgba(18,20,24,0)');
      gr.addColorStop(0.5, 'rgba(18,20,24,0.24)');
      gr.addColorStop(1, 'rgba(18,20,24,0)');
      a.fillStyle = gr;
      a.fillRect(x - 60, 0, 120, 1024);
    }
    // 道路两侧靠路沿排水暗角（模拟路边自然环境遮蔽）
    const leftAO = a.createLinearGradient(0, 0, 74, 0);
    leftAO.addColorStop(0, 'rgba(14,16,20,0.42)');
    leftAO.addColorStop(1, 'rgba(14,16,20,0)');
    a.fillStyle = leftAO;
    a.fillRect(0, 0, 74, 1024);
    const rightAO = a.createLinearGradient(1024, 0, 950, 0);
    rightAO.addColorStop(0, 'rgba(14,16,20,0.42)');
    rightAO.addColorStop(1, 'rgba(14,16,20,0)');
    a.fillStyle = rightAO;
    a.fillRect(950, 0, 74, 1024);
    // 细微沥青接缝与热熔补缝
    a.fillStyle = 'rgba(18,20,24,0.28)';
    a.fillRect(510, 0, 3, 1024);
    a.strokeStyle = 'rgba(18,20,23,0.26)';
    a.lineWidth = 1.6;
    for (let i = 0; i < 22; i++) {
      let cx = rand(40, 984),
        cy = rand(0, 1024);
      a.beginPath();
      a.moveTo(cx, cy);
      for (let k = 0; k < 4; k++) {
        cx += rand(-28, 28);
        cy += rand(14, 38);
        a.lineTo(cx, cy);
      }
      a.stroke();
    }
    // 细密浅色石英骨料反光微粒
    a.fillStyle = 'rgba(218,215,204,0.14)';
    for (let i = 0; i < 820; i++) a.fillRect(rand(0, 1024), rand(0, 1024), 2, 2);
    return cv;
  })(),
  stoneCv = (function () {
    // 京都花岗岩人行道铺装贴图（错缝石板 + 深灰接缝 + 迎光倒角高光 + 自然风化色差）
    const cv = canvas(512, 512, (a, w, h) => {
      a.fillStyle = '#68655f';
      a.fillRect(0, 0, w, h);
      const rows = 8,
        cols = 4,
        rh = h / rows,
        cw = w / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + off,
            y = r * rh;
          const v = Math.floor(rand(150, 178));
          const warm = Math.floor(rand(-5, 6));
          a.fillStyle = `rgb(${v + warm},${v},${v - 7})`;
          a.fillRect(x + 2, y + 2, cw - 4, rh - 4);
          // 石板迎光边缘高光与底边微暗倒角
          a.fillStyle = 'rgba(255,252,244,0.28)';
          a.fillRect(x + 2, y + 2, cw - 4, 2);
          a.fillStyle = 'rgba(34,32,28,0.24)';
          a.fillRect(x + 2, y + rh - 4, cw - 4, 2);
          // 花岗岩细斑点
          for (let s = 0; s < 24; s++) {
            a.fillStyle = rand() > 0.5 ? 'rgba(58,56,52,0.18)' : 'rgba(244,242,234,0.18)';
            a.fillRect(x + rand(4, cw - 6), y + rand(4, rh - 6), 2, 2);
          }
        }
      }
    });
    return cv;
  })(),
  stripe = (function () {
    // 带微磨损颗粒的写实日本热熔道路白标线材质（告别纯色塑料感）
    const cv = canvas(128, 128, (a, w, h) => {
      a.fillStyle = '#f3efe3';
      a.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        a.fillStyle = rand() > 0.35 ? 'rgba(72,75,80,0.12)' : 'rgba(255,253,246,0.22)';
        a.fillRect(rand(0, w), rand(0, h), rand(2, 5), rand(2, 5));
      }
    });
    const map = texture(cv, 1, 4);
    return context
      ? new T.MeshLambertMaterial({ color: 0xf6f3e9, emissive:0x9a9486, emissiveIntensity:.51, side:T.DoubleSide, polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2 })
      : material(0xf4eee0);
  })(),
  yellowStripe = (function () {
    const cv = canvas(128, 128, (a, w, h) => {
      a.fillStyle = '#f2a83c';
      a.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        a.fillStyle = rand() > 0.35 ? 'rgba(74,64,50,0.18)' : 'rgba(255,232,168,0.22)';
        a.fillRect(rand(0, w), rand(0, h), rand(2, 5), rand(2, 5));
      }
    });
    const map = texture(cv, 1, 2);
    return context
      ? new T.MeshLambertMaterial({ color:0xeab449, emissive:0x70521c, emissiveIntensity:.25, side:T.DoubleSide, polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2 })
      : material(0xffb04c);
  })();
// 分块风化京都花岗岩路沿石材质（告别死白平涂路沿）
const curbMat = (function () {
  const cv = canvas(256, 64, (a, w, h) => {
    a.fillStyle = '#aba69b';
    a.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      const v = Math.floor(rand(158, 176));
      a.fillStyle = `rgb(${v + 2},${v},${v - 7})`;
      a.fillRect(x + 2, 0, 61, h);
      a.fillStyle = 'rgba(55,52,48,0.45)';
      a.fillRect(x, 0, 2, h);
    }
    const gr = a.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,252,244,0.22)');
    gr.addColorStop(0.6, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(34,36,38,0.34)');
    a.fillStyle = gr;
    a.fillRect(0, 0, w, h);
  });
  const map = texture(cv, 32, 1);
  const nMap = normalMapFromCanvas(cv, 2.6, 32, 1);
  return registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xffffff,
          map,
          normalMap: nMap,
          normalScale: new T.Vector2(0.85, 0.85),
          roughness: 0.82,
          metalness: 0.04,
          envMap: environment,
          envMapIntensity: 0.32,
          side: T.DoubleSide,
        })
      : material(0xffffff, { map }),
  );
})();
const roadSurfaceMats = [];
// 真实车辙微润光泽与自然沥青粗细差异贴图（晴天呈现柔和轮胎压光，雨天水洼呈通透镜面反光）
const roadRoughCv = canvas(512, 512, (a, w, h) => {
  a.fillStyle = '#dedede';
  a.fillRect(0, 0, w, h);
  // 沿车道方向的轻微轮胎磨光带
  for (let x of [118, 196, 316, 394]) {
    const gr = a.createLinearGradient(x - 32, 0, x + 32, 0);
    gr.addColorStop(0, 'rgba(130,130,130,0)');
    gr.addColorStop(0.5, 'rgba(110,110,110,0.52)');
    gr.addColorStop(1, 'rgba(130,130,130,0)');
    a.fillStyle = gr;
    a.fillRect(x - 32, 0, 64, h);
  }
  // 细碎自然低洼反光斑（避免大块发白斑块）
  for (let i = 0; i < 65; i++) {
    const cx = rand(24, w - 24),
      cy = rand(0, h),
      rx = rand(14, 38),
      ry = rand(28, 86);
    const rg = a.createRadialGradient(cx, cy, 2, cx, cy, ry);
    rg.addColorStop(0, 'rgba(68,68,68,0.58)');
    rg.addColorStop(0.6, 'rgba(115,115,115,0.28)');
    rg.addColorStop(1, 'rgba(210,210,210,0)');
    a.fillStyle = rg;
    a.beginPath();
    a.ellipse(cx, cy, rx, ry, rand(-0.08, 0.08), 0, tau);
    a.fill();
  }
});
function stretch(cv, w, h, sz, isRoad = false,worldRoad=false) {
  const period=isRoad?3.25:sz;
  const rx = worldRoad?1:w/period,
    ry = worldRoad?1:h/period;
  const map = texture(cv, rx, ry);
  if(isRoad&&context)map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  if (context) {
    const nMap = normalMapFromCanvas(cv, isRoad ? 2.4 : 3.2, rx, ry);
    const m = registerEnvMat(
      new T.MeshStandardMaterial({
        color: 0xffffff,
        map,
        normalMap: nMap,
        normalScale: new T.Vector2(isRoad ? 0.27 : 1.05, isRoad ? 0.27 : 1.05),
        roughnessMap: null, // R39: avoid repeated wet-looking specular tiles on dry asphalt
        roughness: isRoad ? 0.91 : 0.76,
        metalness: isRoad ? 0.015 : 0.05,
        envMap: environment,
        envMapIntensity: isRoad ? 0.22 : 0.28,
        side: T.DoubleSide,
      }),
    );
    if (isRoad){roadSurfaceMats.push(m);if(worldRoad)m.userData.r97RoadWorld=3.25;}
    if(isRoad||cv===stoneCv)cinematicArt.registerSurface(m,isRoad?'asphalt':'stone',isRoad?rx:w/1.9,isRoad?ry:h/1.9);
    return m;
  }
  return material(0xffffff, { map });
}
function paving(g, x, z, w, d, top = 0.15) {
  box(g, 0x868279, x, top / 2 - 0.09, z, w, top + 0.18, d);
  floor(g, stretch(stoneCv, w, d, 2.6, false), x, top + 0.004, z, w, d);
  for (let a = -d / 2; a < d / 2; a += 2.1) floor(g, 0x6f6c65, x, top + 0.006, z + a, w, 0.022);
}
function street(x, z, len, cross = false) {
  let b = group(scene, x, 0, z, cross ? PI / 2 : 0);
  const roadMat=stretch(asphaltCanvas,9.6,len,5.2,true);
  if(context&&!cross&&z===-162&&len===396){
    // Split one continuous asphalt plane to swap the pilot surface material
    // rather than stacking an overlay above driving markings. Preserve the
    // original UVs in the standard tier and all road markings/collision.
    const low=z-len/2,high=z+len/2,lo=-223.4,hi=-161;
    function roadPiece(parent,a,c,pilot=false){
      const m=floor(parent,roadMat,0,0,(a+c)/2-z,9.6,c-a);
      const full=m.geometry,old=full.clone(),u=old.attributes.uv;
      for(let j=0;j<u.count;j++)u.setY(j,(high-c)/len+u.getY(j)*(c-a)/len);
      u.needsUpdate=true;m.geometry=old;
      if(pilot)gionPilot.registerRoad(m,full);
      return m;
    }
    roadPiece(b,max(low,-269),lo);roadPiece(b,hi,high);
    const pilotBase=group(scene,x,0,z);
    roadPiece(pilotBase,lo,hi,true);
  }else floor(b,roadMat,0,cross ? -0.004:0,0,9.6,len);
  for (let i = -len / 2 + 3; i < len / 2; i += 6) {
    if ((abs(i) < 13 && cross) || (!cross && (abs(z + i + 232) < 13||z+i<-245))) continue;
    floor(b, stripe, 0, 0.008, i, 0.18, 3.5);
    // 日本道路中央黄色实/虚线间的反光琥珀色猫眼道钉（道路鋲）
    if (i % 12 === 3 || i % 12 === -3 || abs(i % 12) < 1.5) {
      box(b, 0x7c8084, 0, 0.018, i + 2.95, 0.13, 0.024, 0.11);
      box(b, unlit(0xffca58), 0, 0.024, i + 2.95, 0.09, 0.016, 0.12);
    }
  }
  for (let d of [-1, 1]) {
    let p = cross ? [-len / 2, -8, 8, len / 2] : [-len / 2, -232 - z - 8, -232 - z + 8, len / 2];
    for (let j of [0, 2]) {
      let start = p[j],
        end = p[j + 1];
      if (!cross && d < 0 && j === 2) end = -z - 27;
      if(!cross&&j===0)start=max(start,-269-z);
      if(!cross&&d<0&&j===0)start=max(start,-258-z);
      // The north arm turns west before s=286; leave its west curb open.
      if(!cross&&j===0&&end<=start)continue;
      let len2 = end - start,
        m = (start + end) / 2;
      if (cross && d < 0 && end < 0) {
        for (let [a, e] of [
          [start, -85],
          [-45, end],
        ]) {
          paving(b, d * 6.34, (a + e) / 2, 3.08, e - a);
          box(b, curbMat, d * 4.83, 0.094, (a + e) / 2, 0.24, 0.185, e - a);
          floor(b, stripe, d * 4.21, 0.012, (a + e) / 2, 0.16, e - a);
        }
        continue;
      }
      paving(b, d * 6.34, m, 3.08, len2);
      if(cross||j!==0) floor(b, stripe, d * 4.21, 0.012, m, 0.16, len2);
      box(b, curbMat, d * 4.83, 0.094, m, 0.24, 0.185, len2);
      for (let k = start + 0.5; k < end; k += 1.1) floor(b, 0x76756e, d * 4.83, 0.19, k, 0.24, 0.015);
      for (let k = start + 1; k < end; k += 12) {
        floor(b, 0x454649, d * 4.51, 0.015, k, 0.34, 0.72);
        for (let l = 0; l < 7; l++)
          floor(b, 0x92928a, d * 4.51, 0.018, k - 0.32 + l * 0.095, 0.33, 0.032);
      }
    }
  }
  bake(b);
}
street(0, -162, 396);
street(0, -232, 260, true);
let plaza = group();
floor(plaza, stretch(asphaltCanvas, 16, 16, 5.2, true), 0, -0.01, -232, 16, 16);
for (let d of [-1, 1])
  for (let e of [-1, 1]) {
    let g = group(plaza, 8 * d, 0, -232 + 8 * e);
    g.scale.set(-d, 1, -e);
    grid(g, 0xa09d96, 16, 1, (u, v) => [3.2 * cos(u * PI * 0.5) * v, 0.162, 3.2 * sin(u * PI * 0.5) * v]);
    grid(g, 0xc0b9af, 16, 1, (u, v) => [3.2 * cos(u * PI * 0.5), 0.168 * v, 3.2 * sin(u * PI * 0.5)]);
  }
bake(plaza);
let parking = group();
floor(parking, stretch(asphaltCanvas, 13, 61, 5.2, true), -8.8, -0.009, 2, 13, 61);
for (let j = -2; j <= 3; j++) {
  floor(parking, stripe, -11, 0.01, j * 3.15, 6, 0.11);
  box(parking, 0xc6c6bd, -13.32, 0.08, j * 3.15 + 1.6, 0.2, 0.16, 1.74);
}
for (let i = -20; i < 17; i += 3.5) floor(parking, stripe, -4.21, 0.012, -i, 0.11, 1.7);
paving(parking, -15.8, 2, 2, 63);
bake(parking);
const mark = group();
for (let a = 0; a < 4; a++) {
  let b = group(mark, 0, 0, -232, (a * PI) / 2);
  for (let i = -5; i <= 5; i++) floor(b, stripe, i * 0.83, 0.036, 8.35, 0.48, 3.85);
  floor(b, stripe, -2.12, 0.036, 12.65, 4.24, 0.39);
  for (let y of a===2?[]:[20, 47]) {
    floor(b, stripe, -2.05, 0.014, y, 0.17, 3.1);
    quad(
      b,
      stripe,
      [-2.05, 0.015, y - 2.55],
      [-2.52, 0.015, y - 1.08],
      [-2.05, 0.015, y - 1.29],
      [-1.58, 0.015, y - 1.08],
    );
    if(a===0){
      // A northbound lane permits both straight and left; the branching
      // arrow mirrors the existing allowed pose, without changing rules.
      quad(b,stripe,[-2.12,.015,y-.24],[-2.12,.015,y+.1],[-3.35,.015,y-.72],[-3.35,.015,y-1.04]);
      quad(b,stripe,[-3.84,.015,y-1.10],[-3.14,.015,y-1.38],[-3.14,.015,y-.64],[-3.14,.015,y-1.10]);
    }
  }
}
// A: follow the accepted pose(d) quarter-circle (radius 6.65m,
// x=-8.65, s=223.35) with a short dotted turning-lane separator.
// Clip to the clear box between the real zebra crossings, leaving
// no misleading paint across a pedestrian crossing.
for(let i=.37;i<1.22;i+=.22){
  grid(mark,stripe,3,1,(u,v)=>{
    const a=i+u*.10,r=6.65+1.95+(v-.5)*.16;
    return [-8.65+r*cos(a),.034,-223.35-r*sin(a)];
  });
}
for (let z of [-8, -80, -157]) {
  let b = group(mark, 0, 0, z);
  floor(b, stripe, -2, 0.017, 0, 0.18, 3.4);
  quad(b, stripe, [-2, 0.017, -2.3], [-2.52, 0.017, -0.89], [-2, 0.017, -1.2], [-1.48, 0.017, -0.89]);
}
// 日本道路标志性人行横道菱形预告标线（◇），距路口 30m / 45m 处绘制
function roadDiamond(parent, x, z, ry = 0) {
  let g = group(parent, x, 0.016, z, ry);
  for (let [a, b, c, d] of [
    [[0, 0, -2.1], [0.72, 0, 0], [0.46, 0, 0], [0, 0, -1.48]],
    [[0, 0, -2.1], [0, 0, -1.48], [-0.46, 0, 0], [-0.72, 0, 0]],
    [[0, 0, 2.1], [-0.72, 0, 0], [-0.46, 0, 0], [0, 0, 1.48]],
    [[0, 0, 2.1], [0, 0, 1.48], [0.46, 0, 0], [0.72, 0, 0]],
  ]) {
    quad(g, stripe, a, b, c, d);
  }
}
roadDiamond(mark, -2.05, -184, 0);
roadDiamond(mark, -2.05, -198, 0);
roadDiamond(mark, 2.05, -184, 0);
roadDiamond(mark, -38, -234.3, PI / 2);
roadDiamond(mark, -52, -234.3, PI / 2);
const lit = unlit(0xffe6ab);
const bronzeCap = registerEnvMat(
  context
    ? new T.MeshStandardMaterial({
        color: 0xc29e58,
        metalness: 0.86,
        roughness: 0.2,
        envMap: environment,
        envMapIntensity: 1.55,
        side: T.DoubleSide,
      })
    : spec(0xb69452, 65, { envMap: environment, reflectivity: 0.45 }),
);
const bridgeWoodCv = grain('684836', 256, 256, 13, 'wood'),
  bridgePostCv = grain('593d2e', 128, 128, 12, 'wood'),
  bridgeWoodMap = texture(bridgeWoodCv, 8, 1),
  bridgePostMap = texture(bridgePostCv, 1, 2),
  bridgeWood = registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xffffff,
          map: bridgeWoodMap,
          normalMap: normalMapFromCanvas(bridgeWoodCv, 2.4, 8, 1),
          normalScale: new T.Vector2(0.85, 0.85),
          roughness: 0.46,
          metalness: 0.08,
          envMap: environment,
          envMapIntensity: 0.58,
          side: T.DoubleSide,
        })
      : material(0xffffff, { map: bridgeWoodMap }),
  ),
  bridgePostWood = registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xffffff,
          map: bridgePostMap,
          normalMap: normalMapFromCanvas(bridgePostCv, 2.4, 1, 2),
          normalScale: new T.Vector2(0.85, 0.85),
          roughness: 0.5,
          metalness: 0.06,
          envMap: environment,
          envMapIntensity: 0.5,
          side: T.DoubleSide,
        })
      : material(0xffffff, { map: bridgePostMap }),
  );
for (let side of [-1, 1]) {
  let x = side * 7.65;
  box(mark, 0x6f6d68, 0, -0.62, -92, 15.8, 1.22, 123);
  box(mark, bridgeWood, x, 1.165, -92, 0.21, 0.14, 123);
  for (let y of [0.45, 0.79]) box(mark, bridgeWood, x, y, -92, 0.105, 0.082, 123);
  for (let j = 0; j <= 96; j++) {
    let z = -31 - j * 1.27;
    box(mark, bridgePostWood, x, 0.69, z, 0.13, 1.14, 0.14);
    if (j % 6 === 0) {
      box(mark, bridgePostWood, x, 0.82, z, 0.35, 1.43, 0.35);
      // 京都四条大桥经典古铜拟宝珠（擬宝珠）柱头 + 铜颈环
      box(mark, bronzeCap, x, 1.52, z, 0.38, 0.06, 0.38);
      rod(mark, bronzeCap, [x, 1.54, z], [x, 1.72, z], 0.245, 0.18);
      oval(mark, bronzeCap, x, 1.81, z, 0.168, 0.24, 0.168, 0, 0, 12);
    }
  }
  for (let s of [52, 78, 106, 132]) {
    // 四条大桥水中石砌桥墩（仅做一次，side<0 时建）
    if (side < 0) {
      box(mark, 0x76746c, 0, -2.65, -s, 15.6, 3.6, 2.3);
      box(mark, 0x8f8b80, 0, -1.05, -s, 16.2, 0.36, 2.65);
    }
  }
  // 桥头四隅「四条大橋」石质亲柱与刻字铭牌
  for (let [zP, ryP] of [
    [-31, 0],
    [-153, PI],
  ]) {
    box(mark, 0x8c897e, x, 0.92, zP, 0.54, 1.84, 0.54);
    box(mark, 0xa8a497, x, 1.89, zP, 0.62, 0.14, 0.62);
    plane(
      mark,
      label('四 条 大 橋', '#d9d4c5', '#2a2b28', 120, 320, 52, 'serif', true),
      x,
      1.05,
      zP + (ryP ? -0.28 : 0.28),
      0.34,
      0.92,
      ryP,
    );
  }
  for (let s of [31, 67, 106, 148]) {
    let x = side * 5.4;
    r45SolidPost(mark,x,.1,-s,.104,"lamp");
    rod(mark, 0x493b35, [x, 0.1, -s], [x, 5.23, -s], 0.104, 0.07);
    box(mark, 0x43342c, x, 5.25, -s, 0.62, 0.12, 0.62);
    box(mark, lit, x, 5.68, -s, 0.48, 0.78, 0.48);
    if (typeof addLanternGlow === 'function') addLanternGlow(scene, x, 5.68, -s, 2.25);
    nightR19.register(x-side*2.5,.025,-s,5.8,10.8);
    for (let k of [-1, 1])
      for (let l of [-1, 1]) box(mark, 0x57443b, x + 0.24 * k, 5.68, 0.24 * l - s, 0.043, 0.82, 0.043);
    rod(mark, 0x483834, [x, 6.08, -s], [x, 6.4, -s], 0.56, 0.145, 4).rotation.y = PI / 4;
    oval(mark, 0x473628, x, 6.42, -s, 0.1, 0.16, 0.1);
    if (side < 0) {
      let m = floor(
        mark,
        unlit(0x2c353e, { transparent: true, opacity: 0.28, depthWrite: false }),
        x + 2.62,
        0.024,
        -s + 1.34,
        0.13,
        5.8,
      );
      m.rotation.set(-PI / 2, 0, -1.1);
    }
  }
}
// 道路铸铁井盖细节（沿车道平铺于路面）
for (let z of [-18, -62, -118, -172, -206, -258]) {
  rod(mark, 0x383a3d, [-2.05, 0.006, z], [-2.05, 0.014, z], 0.38, 0.38, 16);
  ring(mark, 0x56595d, -2.05, 0.015, z, 0.31, 0.018, PI / 2, 0, 16);
}
  // 路口四角日本标志性黄色盲道引导砖（点字ブロック）
  for (let sx of [-5.2, 5.2]) {
    for (let sz of [-224.3, -239.7]) {
      floor(mark, 0xe8c43a, sx, 0.168, sz, 1.65, 0.52);
      floor(mark, 0xe8c43a, sx + (sx > 0 ? 0.56 : -0.56), 0.168, sz + (sz < -232 ? -0.95 : 0.95), 0.52, 1.55);
    }
  }
  bake(mark);
const tileMat = (function () {
  // 512 级日式京都黑釉本瓦屋檐贴图 + 实时切线空间法线贴图（立体瓦脊受光与瓷釉光泽）
  const cv = canvas(512, 512, (a, w, h) => {
    a.fillStyle = '#34393f';
    a.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 24) {
      const g = a.createLinearGradient(x, 0, x + 24, 0);
      g.addColorStop(0, '#1e2126');
      g.addColorStop(0.28, '#464d56');
      g.addColorStop(0.5, '#626a74');
      g.addColorStop(0.76, '#3e444c');
      g.addColorStop(1, '#1b1e23');
      a.fillStyle = g;
      a.fillRect(x, 0, 24, h);
    }
    for (let y = 0; y < h; y += 36) {
      a.fillStyle = 'rgba(12,14,18,0.55)';
      a.fillRect(0, y, w, 5);
      a.fillStyle = 'rgba(218,228,242,0.18)';
      a.fillRect(0, y + 5, w, 3);
    }
  });
  const map = texture(cv, 3, 1.5);
  return registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xffffff,
          map,
          normalMap: normalMapFromCanvas(cv, 3.2, 3, 1.5),
          normalScale: new T.Vector2(1.15, 1.15),
          roughness: 0.42,
          metalness: 0.16,
          envMap: environment,
          envMapIntensity: 0.88,
          side: T.DoubleSide,
        })
      : material(0xffffff, { map }),
  );
})();
const roof = tileMat,
  woodCv = grain('583a28', 256, 256, 13, 'wood'),
  cedarCv = grain('875639', 256, 256, 12, 'wood'),
  woodMap = texture(woodCv, 1, 2),
  cedarMap = texture(cedarCv, 2, 1),
  wood = registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xffffff,
          map: woodMap,
          normalMap: normalMapFromCanvas(woodCv, 2.2, 1, 2),
          normalScale: new T.Vector2(0.8, 0.8),
          roughness: 0.6,
          metalness: 0.05,
          envMap: environment,
          envMapIntensity: 0.42,
          side: T.DoubleSide,
        })
      : material(0x583927),
  ),
  cedar = registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xffffff,
          map: cedarMap,
          normalMap: normalMapFromCanvas(cedarCv, 2.2, 2, 1),
          normalScale: new T.Vector2(0.8, 0.8),
          roughness: 0.56,
          metalness: 0.04,
          envMap: environment,
          envMapIntensity: 0.4,
          side: T.DoubleSide,
        })
      : material(0x845438),
  ),
  shopGlass = registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0x7ba7be,
          metalness: 0.24,
          roughness: 0.07,
          transparent: true,
          opacity: 0.36,
          envMap: environment,
          envMapIntensity: 1.58,
          depthWrite: false,
          side: T.DoubleSide,
        })
      : spec(0x88b4c9, 60, {
          transparent: true,
          opacity: 0.22,
          envMap: environment,
          reflectivity: 0.58,
          depthWrite: false,
        }),
  );
const businesses = [
  ['茶 房　青 楓', '宇治茶', 0x365942, 0xe4d9be, 1],
  ['菓 匠　鴨 川', '和菓子', 0x8a3a2e, 0xe3cba8, 0],
  ['京 の 器', '陶　芸', 0x244257, 0xe6e2d7, 0],
  ['蕎 麦　月 見', '手打ち', 0x3b4040, 0xc4ae94, 0],
  ['珈 琲　朝 凪', '焙　煎', 0x6a442c, 0xf0e4cc, 1],
  ['花 の 里', '花　屋', 0x8c5b58, 0xd8d1b6, 1],
  ['西 陣　呉 服', '京友禅', 0x4b3863, 0xede7d9, 0],
  ['京 漬 物　雅', '千枚漬', 0x8d632c, 0xd6c3a4, 0],
  ['甘 味　抹 茶', '宇治金時', 0x456b38, 0xe8dfc6, 1],
  ['古 書　鴨 涯', '和　本', 0x26394d, 0xcabaa0, 0],
];
function shopPlaque(str, bgHex, fgHex, w = 512, h = 106, size = 62, vertical = false) {
  return ink(
    canvas(w, h, (a) => {
      // 传统京町家雕框木质招牌（微木纹 + 描金内框 + 边角暗影 + 书道立体字）
      a.fillStyle = bgHex;
      a.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        a.fillStyle = y % 8 === 0 ? 'rgba(255,244,216,0.045)' : 'rgba(12,8,4,0.06)';
        a.fillRect(0, y, w, 2);
      }
      const gr = a.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(255,248,230,0.14)');
      gr.addColorStop(0.5, 'rgba(0,0,0,0)');
      gr.addColorStop(1, 'rgba(12,8,4,0.28)');
      a.fillStyle = gr;
      a.fillRect(0, 0, w, h);
      a.strokeStyle = 'rgba(235,204,132,0.58)';
      a.lineWidth = vertical ? 3 : 4;
      a.strokeRect(7, 7, w - 14, h - 14);
      a.textAlign = 'center';
      a.textBaseline = 'middle';
      a.font = 'bold ' + size + 'px serif';
      a.fillStyle = 'rgba(18,12,8,0.42)';
      if (vertical) [...str].forEach((c, i) => a.fillText(c, w / 2 + 2, ((i + 0.53) * h) / str.length + 2));
      else a.fillText(str, w / 2 + 2, h * 0.54 + 2, w * 0.9);
      a.fillStyle = fgHex;
      if (vertical) [...str].forEach((c, i) => a.fillText(c, w / 2, ((i + 0.53) * h) / str.length));
      else a.fillText(str, w / 2, h * 0.54, w * 0.9);
    }),
  );
}
const signs = businesses.map(([name, tag, fabric]) => [
  shopPlaque(name, '#' + fabric.toString(16).padStart(6, '0'), '#fff2d2', 512, 106, 64, false),
  shopPlaque(tag, '#f7ebd0', '#2e1f16', 96, 352, 54, true),
  label(name.trim()[0] || '京', '#' + fabric.toString(16).padStart(6, '0'), '#f7ead0', 128, 192, 74, 'serif'),
]);
const shopInteriorMat = (function () {
  // 祇园商铺店内立体暖光内景背墙（障子格窗 + 暖光吊灯晕 + 陶瓷茶器货架剪影）
  const cv = canvas(256, 192, (a, w, h) => {
    const gr = a.createRadialGradient(w * 0.5, h * 0.28, 12, w * 0.5, h * 0.52, w * 0.72);
    gr.addColorStop(0, '#fff2c4');
    gr.addColorStop(0.5, '#e8bf78');
    gr.addColorStop(1, '#7a5230');
    a.fillStyle = gr;
    a.fillRect(0, 0, w, h);
    // 障子木格背景
    a.fillStyle = 'rgba(72,44,24,0.34)';
    for (let x = 0; x < w; x += 32) a.fillRect(x, 0, 3, h);
    for (let y = 0; y < h; y += 36) a.fillRect(0, y, w, 3);
    // 店内木质陈列架与茶罐剪影
    a.fillStyle = 'rgba(58,34,18,0.62)';
    for (let sy of [84, 132]) {
      a.fillRect(14, sy, w - 28, 7);
      for (let cx = 26; cx < w - 26; cx += 24) {
        a.fillRect(cx, sy - 18 - (cx % 7), 12, 18 + (cx % 7));
      }
    }
    // 顶部暖灯微晕
    for (let lx of [64, 128, 192]) {
      const lg = a.createRadialGradient(lx, 26, 2, lx, 26, 32);
      lg.addColorStop(0, 'rgba(255,250,224,0.92)');
      lg.addColorStop(1, 'rgba(255,232,170,0)');
      a.fillStyle = lg;
      a.fillRect(lx - 32, 0, 64, 60);
    }
  });
  return unlit(0xffffff, { map: texture(cv), transparent: true, opacity: 0.76 });
})();
const easelBoard = label('本 日 営 業\n宇治抹茶・京菓子', '#f4ead2', '#332418', 256, 320, 34, 'serif');
// 带聚乐土泥灰凹凸纹理与屋檐下自然明暗过渡的墙面 PBR 材质，告别纯色平涂
const plasterCache = new Map();
function wallMat(hex) {
  if (!plasterCache.has(hex)) {
    const cv = grain(hex.toString(16).padStart(6, '0'), 256, 256, 11);
    const a = cv.getContext('2d');
    const gr = a.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(24,18,14,0.36)');
    gr.addColorStop(0.28, 'rgba(24,18,14,0)');
    gr.addColorStop(0.82, 'rgba(24,18,14,0)');
    gr.addColorStop(1, 'rgba(38,32,24,0.24)');
    a.fillStyle = gr;
    a.fillRect(0, 0, 256, 256);
    const map = texture(cv, 2, 1);
    plasterCache.set(
      hex,
      registerEnvMat(
        context
          ? new T.MeshStandardMaterial({
              color: 0xffffff,
              map,
              normalMap: normalMapFromCanvas(cv, 1.8, 2, 1),
              normalScale: new T.Vector2(0.72, 0.72),
              // R97: facade shading baked into the albedo; no extra AO sampler.
              roughness: 0.86,
              metalness: 0.02,
              envMap: environment,
              envMapIntensity: 0.34,
              side: T.DoubleSide,
            })
          : material(0xffffff, { map }),
      ),
    );
  }
  return plasterCache.get(hex);
}
function parkedShopBike(g, x, z, ry) {
  let b = group(g, x, 0.16, z, ry);
  for (let bx of [-0.52, 0.52]) ring(b, 0x242628, bx, 0.31, 0, 0.3, 0.024, 0, 0, 14);
  rod(b, 0x5c6f78, [-0.52, 0.31, 0], [0.05, 0.64, 0], 0.022, 0.022, 5);
  rod(b, 0x5c6f78, [0.52, 0.31, 0], [0.32, 0.78, 0], 0.022, 0.022, 5);
  rod(b, 0x5c6f78, [-0.04, 0.34, 0], [0.36, 0.68, 0], 0.02, 0.02, 5);
  box(b, 0x262422, 0.04, 0.72, 0, 0.22, 0.06, 0.12);
  box(b, 0x2b2d2e, 0.32, 0.84, 0, 0.08, 0.04, 0.42);
}
function vendingMachine(g, x, z, ry, redTheme = false) {
  let v = group(g, x, 0.16, z, ry);
  r45Solid.fixture(v,0,0,0,1.10,.72,'vending');
  box(v, redTheme ? 0xc23c2c : 0xe9eef0, 0, 0.94, 0, 1.06, 1.86, 0.68);
  box(v, redTheme ? 0xeaece8 : 0x265c85, 0, 1.78, 0.01, 1.08, 0.2, 0.7);
  box(v, lit, 0, 1.24, 0.346, 0.88, 0.72, 0.02);
  // 彩色饮料罐陈列格（简模复用）
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      box(
        v,
        [0x3c8b4e, 0xd44634, 0x2e75b5, 0xe8b548, 0x628f42, 0xb85239][(row + col) % 6],
        -0.33 + col * 0.132,
        1.44 - row * 0.2,
        0.36,
        0.075,
        0.13,
        0.02,
      );
    }
  }
  box(v, 0x23292b, 0, 0.38, 0.346, 0.82, 0.34, 0.03);
}
function busStop(g, x, z, ry, name) {
  let s = group(g, x, 0.16, z, ry);
  r45SolidPost(s,0,0,0,.20,"sign");
  rod(s, 0xdfe4e2, [0, 0, 0], [0, 2.38, 0], 0.042, 0.042, 8);
  box(s, 0x1a5b88, 0, 0.14, 0, 0.38, 0.28, 0.38);
  disk(s, 0x1a5b88, 0, 2.42, 0, 0.32, 0.05, 18);
  plane(s, label('京都市バス', '#1a5b88', '#ffffff', 256, 96, 42, 'sans-serif'), 0, 2.42, 0.032, 0.56, 0.21);
  box(s, 0xf2efe4, 0, 1.62, 0, 0.42, 0.62, 0.06);
  plane(s, label(name, '#1b4a6e', '#fff9e6', 256, 128, 48, 'sans-serif'), 0, 1.78, 0.036, 0.38, 0.2);
  return s;
}
if(context){cinematicArt.registerSurface(tileMat,'tile',2.5,1.2);cinematicArt.registerSurface(wood,'wood',1,1.8);cinematicArt.registerSurface(cedar,'wood',1.7,1.4);}
const scrollTeaMat = label('茶 道', '#f2e8cf', '#281d15', 128, 256, 62, 'serif', true),
  menuWallMat = label('抹 茶\n和 菓 子\n手 打 蕎 麦', '#eadbc0', '#332216', 192, 256, 36, 'serif');
function addShopkeeper(parent, x, z, apronCol) {
  // 店内柜台后静立的京都店主剪影（作务衣 + 前挂围裙，静态合批零运行时开销）
  let k = group(parent, x, 0.28, z);
  box(k, 0x2b3136, 0, 0.84, 0, 0.42, 0.56, 0.22);
  box(k, apronCol, 0, 0.62, 0.12, 0.36, 0.58, 0.04);
  oval(k, 0xe4b894, 0, 1.24, 0, 0.11, 0.13, 0.11, 0, 0, 8);
  oval(k, 0x221c18, 0, 1.29, -0.02, 0.116, 0.085, 0.116, 0, 0, 8);
}
function shop(g, x, z, ry, w, idx, detail) {
  let b = group(g, x, 0, z, ry),
    [name, tag, fabric, wall, hasAwning] = businesses[idx % businesses.length],
    h = rand(5.55, 6.75);
  sceneDetails.facade(g,x,z,ry,w,idx);
  gionPilot.registerShop(g,x,z,ry,w,idx % businesses.length);
  if(x!==0||z!==0){routeLife.registerShop(x,0,z,ry,w,idx);r45Solid.building(b,0,0,-3.8,w,8.4);}
  else if(g.userData.r45Prototype)r45Solid.building(b,0,0,-3.8,w,8.4);
  box(b, wallMat(wall), 0, (h + 3.38) * 0.5, -4, w, h - 3.38, 8);
  // A new photographed upper story is integrated into the existing facade;
  // roof and original storefront/door remain fully three dimensional.
  cinematicArt.addUpper(b,0,(h+3.38)*.5,.286,w-.22,h-3.50,idx);
  for(const side of [-1,1])cinematicArt.addSide(b,side*(w*.5+.009),(h+3.38)*.5,-3.9,7.68,h-3.5,side*PI/2);
  // 下层木质腰板与墙裙明暗层次
  box(b, 0x4d382b, 0, 1.78, -6, w, 3.55, 1);
  box(b, 0xb3a28a, 0, 0.15, -3, w, 0.31, 7.04);
  for (let d of [-1, 1]) {
    box(b, wood, d * (w * 0.5 - 0.12), 1.82, -2.8, 0.24, 3.55, 6);
    box(b, wood, d * (w * 0.5 - 0.15), h / 2, 0, 0.19, h, 0.22);
    // 京町家经典氧化铜绿落水管（銅樋）与屋檐端头鬼瓦装饰
    if (d === 1) rod(b, 0x4b7467, [d * (w * 0.5 - 0.02), 0.18, 0.14], [d * (w * 0.5 - 0.02), h - 0.1, 0.14], 0.042, 0.042, 6);
    box(b, 0x2c3034, d * (w * 0.5 + 0.06), h + 0.16, 0.34, 0.18, 0.24, 0.26);
  }
  for (let [y, l] of [
    [3.21, 1.1],
    [h, 0.83],
  ]) {
    box(b, wood, 0, y - 0.14, 0.4, w + 0.12, 0.19, l * 1.5, 0, 0.21);
    box(b, tileMat, 0, y + 0.044, 0.39, w + 0.2, 0.18, l * 1.65, 0, 0.21);
    for (let i = 0.05; i < w; i += 0.21)
      rod(
        b,
        roof,
        [i - w / 2, y + 0.32, -0.34],
        [i - w / 2, y - 0.038, l * 0.82 + 0.39],
        0.069,
        0.069,
        6,
      );
  }
  // 二层京町家暖色障子背光 + 传统木格窗 + 部分悬挂日式竹帘（すだれ）
  box(b, 0x5c4c3a, 0, 4.51, 0.027, w * 0.76, 1.76, 0.1);
  plane(b, unlit(0xe7ce9c, { transparent: true, opacity: 0.28 }), 0, 4.51, 0.095, w * 0.72, 1.58);
  for (let i = -w * 0.38; i < w * 0.38; i += 0.21) box(b, wood, i, 4.51, 0.15, 0.071, 1.91, 0.14);
  for (let y of [3.76, 5.34]) box(b, wood, 0, y, 0.18, w * 0.8, 0.14, 0.25);
  if (idx % 3 === 1) {
    box(b, 0xb89c68, 0, 4.88, 0.24, w * 0.62, 0.82, 0.035);
    rod(b, 0x4d3a27, [-w * 0.32, 4.47, 0.25], [w * 0.32, 4.47, 0.25], 0.028, 0.028, 6);
  }
  box(b, 0x39281d, 0, 2.91, 0.17, w, 0.53, 0.22);
  plane(b, signs[idx % businesses.length][0], 0, 2.85, 0.31, 2.68, 0.53);
  box(b, 0xffedc3, w * 0.42, 2.09, 0.47, 0.54, 1.82, 0.38);
  plane(b, signs[idx % businesses.length][1], w * 0.42, 2.09, 0.668, 0.51, 1.82);
  // 特色店铺外挑遮阳棚（条纹帆布）
  if (hasAwning && detail) {
    box(b, fabric, 0.45, 2.64, 0.62, w * 0.52, 0.07, 1.02, 0, 0.34);
    for (let k = -2; k <= 2; k += 2) {
      box(b, 0xf6efdc, 0.45 + k * (w * 0.085), 2.665, 0.62, w * 0.075, 0.05, 1.03, 0, 0.34);
    }
    box(b, fabric, 0.45, 2.41, 1.09, w * 0.52, 0.16, 0.05);
  }
  let door = -w * 0.215;
  box(b, 0x27251f, 0, 3.23, -2.74, w, 0.12, 5.53);
  for (let i of [-0.46, -0.345, -0.1, 0.125, 0.34, 0.46])
    box(b, wood, w * i, 1.52, 0.04, 0.14, 2.74, 0.19);
  for (let i = 0; i < 4; i++) {
    let x = door + (i - 1.5) * w * 0.054;
    box(b, fabric, x, 2.15, 0.219, w * 0.052, 0.91 + 0.034 * sin(i), 0.044);
    if (i === 1 || i === 2) {
      plane(b, signs[idx % businesses.length][2], x, 2.16, 0.246, w * 0.048, 0.68);
    }
  }
  box(b, wood, w * 0.127, 0.49, 0.08, w * 0.429, 0.38, 0.25);
  if (detail) {
    const biz = idx % businesses.length;
    // 移至店堂深处的温暖和风障子背墙 + 暖光吊顶暗槽 + 浅木地板 + 反光橱窗，彻底展现立体 3D 店内景深
    plane(b, shopInteriorMat, 0, 1.66, -4.22, w * 0.94, 2.55);
    floor(b, 0x9b7a50, 0, 0.24, -2.15, w * 0.94, 4.15);
    plane(b, unlit(0xfff0c2, { transparent: true, opacity: 0.42 }), w * 0.125, 2.74, -0.75, w * 0.48, 0.72, 0, PI / 2);
    plane(b, shopGlass, w * 0.125, 1.64, -0.046, w * 0.432, 1.91);
    // 店檐下悬挂轻巧红白京都迷你提灯串
    if (idx % 2 === 1) {
      for (let lk = -2; lk <= 2; lk++) {
        oval(b, lk % 2 === 0 ? lit : 0xcf4534, lk * (w * 0.15), 3.04, 0.86, 0.085, 0.12, 0.085, 0, 0, 8);
      }
    }
    // 屋檐下悬挂京都纸提灯（与暖帘形成标志性祗园街景）
    const lantX = w * 0.31;
    rod(b, 0x382a22, [lantX, 3.05, 0.56], [lantX, 2.68, 0.56], 0.014, 0.014, 5);
    oval(b, idx % 2 === 0 ? lit : 0xd4583c, lantX, 2.48, 0.56, 0.15, 0.23, 0.15, 0, 0, 10);
    if (typeof addLanternGlow === 'function') addLanternGlow(b, lantX, 2.48, 0.62, 0.92);
    rod(b, 0x26201e, [lantX, 2.68, 0.56], [lantX, 2.73, 0.56], 0.09, 0.09, 8);
    rod(b, 0x26201e, [lantX, 2.24, 0.56], [lantX, 2.29, 0.56], 0.09, 0.09, 8);
    // 京町家最具辨识度的墙脚弧形竹篱「犬矢来（いぬやらい）」或绯红毛毡茶屋长凳（縁台）
    if (idx % 2 === 0) {
      const ix = w * 0.16;
      box(b, 0xa88b5a, ix, 0.44, 0.24, w * 0.36, 0.58, 0.24, 0, -0.34);
      for (let bx = -w * 0.16; bx <= w * 0.16; bx += 0.12) {
        rod(b, 0x876c42, [ix + bx, 0.16, 0.36], [ix + bx, 0.72, 0.13], 0.018, 0.018, 5);
      }
      box(b, wood, ix, 0.72, 0.14, w * 0.37, 0.045, 0.06);
    } else if (idx % 3 === 1) {
      // 京都甘味处/茶屋门前标志性「绯红毛毡木长凳（縁台）」
      const bx0 = w * 0.14;
      box(b, wood, bx0, 0.38, 0.44, 1.56, 0.08, 0.48);
      box(b, 0xb22d26, bx0, 0.43, 0.44, 1.48, 0.04, 0.52);
      for (let lx of [-0.62, 0.62]) {
        box(b, wood, bx0 + lx, 0.26, 0.44, 0.08, 0.24, 0.42);
      }
    }
    // 店内悬吊和纸暖光吊灯（3 盏近橱窗暖光吊灯 + 微弱暖辉，开车经过即可清晰看见温暖内景）
    for (let i = 0; i < 3; i++) {
      let px = w * (0.12 + (i - 1) * 0.18);
      rod(b, 0x34302b, [px, 3.17, -1.15], [px, 2.38, -1.15], 0.013);
      oval(b, lit, px, 2.3, -1.15, 0.18, 0.22, 0.18, 0, 0, 10);
      if (i === 1 && typeof addLanternGlow === 'function') addLanternGlow(b, px, 2.3, -1.05, 1.05);
    }
    // 后墙多宝木架与书画挂轴
    for (let y of [0.88, 1.56, 2.24]) {
      box(b, cedar, 0, y, -3.72, w * 0.88, 0.09, 0.66);
    }
    plane(b, biz % 2 === 0 ? scrollTeaMat : menuWallMat, -w * 0.22, 1.85, -4.16, 0.68, 1.32);
    // 按商铺业态差异化布置贴近橱窗的 3D 特色陈设（z = -0.65 ~ -2.6）
    const winX = w * 0.125;
    if (biz === 5) {
      // 「花の里」花屋：橱窗内阶梯花架与缤纷京都花束
      box(b, cedar, winX, 0.58, -0.78, w * 0.42, 0.66, 0.68);
      box(b, cedar, winX, 1.02, -1.25, w * 0.42, 0.52, 0.54);
      const flowerCols = [0xf2a8bc, 0xf6d458, 0x9b82cc, 0xe86452, 0xfff3d4];
      for (let f = 0; f < 5; f++) {
        const fx = winX + (f - 2) * 0.54;
        rod(b, 0x5d7252, [fx, 0.91, -0.75], [fx, 1.18, -0.75], 0.13, 0.16, 8);
        oval(b, flowerCols[f % flowerCols.length], fx, 1.34, -0.75, 0.22, 0.18, 0.22, 0, 0, 8);
        oval(b, flowerCols[(f + 2) % flowerCols.length], fx, 1.48, -1.22, 0.24, 0.2, 0.24, 0, 0, 8);
      }
    } else if (biz === 6) {
      // 「西陣 呉服」和服馆：橱窗内传统木质衣桁挂展京友禅紫金和服 + 成排丝绸反物卷
      rod(b, 0x2b1d16, [winX - 0.68, 0.28, -0.88], [winX - 0.68, 1.92, -0.88], 0.032, 0.032, 6);
      rod(b, 0x2b1d16, [winX + 0.68, 0.28, -0.88], [winX + 0.68, 1.92, -0.88], 0.032, 0.032, 6);
      rod(b, 0x2b1d16, [winX - 0.85, 1.88, -0.88], [winX + 0.85, 1.88, -0.88], 0.036, 0.036, 6);
      box(b, 0x614484, winX, 1.24, -0.88, 1.18, 1.24, 0.08);
      box(b, 0xe8c468, winX, 1.22, -0.83, 0.52, 0.24, 0.06);
      for (let r = 0; r < 6; r++) {
        rod(
          b,
          [0xb53c3c, 0x3b6959, 0xd8a84e, 0x455a88, 0x844b6d, 0xd8cdb2][r],
          [winX - 1.1 + r * 0.44, 0.96, -3.55],
          [winX - 1.1 + r * 0.44, 1.46, -3.55],
          0.11,
          0.11,
          8,
        );
      }
    } else if (biz === 1 || biz === 7) {
      // 「菓匠 鴨川 / 京漬物 雅」和菓子与京渍物：绯红展台阶梯柜 + 彩盒礼盒与漆木托盘
      box(b, wood, winX, 0.68, -0.92, w * 0.44, 0.88, 0.82);
      box(b, 0xb22e28, winX, 1.15, -0.92, w * 0.45, 0.06, 0.86);
      box(b, 0x2a1d17, winX, 1.28, -1.12, w * 0.38, 0.18, 0.36);
      for (let j = 0; j < 6; j++) {
        const bx = winX - 1.1 + j * 0.44;
        box(b, [0xf4d2d6, 0xd9e8c5, 0xfbf4df, 0xe8b86b, 0xc95242, 0xf2e4c8][j], bx, 1.25, -0.72, 0.28, 0.12, 0.22);
        box(b, 0xd9a846, bx, 1.26, -0.72, 0.05, 0.13, 0.23);
        oval(b, [0xe698aa, 0x82a656, 0xf7efe0][j % 3], bx, 1.44, -1.12, 0.13, 0.08, 0.13, 0, 0, 8);
      }
    } else if (biz === 3 || biz === 4) {
      // 「蕎麦 月見 / 珈琲 朝凪」桧木吧台 + 木凳 + 黄铜手冲壶/清酒德利
      box(b, wood, winX, 0.72, -1.08, w * 0.45, 0.94, 0.68);
      box(b, 0xd4aa74, winX, 1.22, -1.08, w * 0.48, 0.1, 0.78);
      for (let s = -1; s <= 1; s++) {
        const sx = winX + s * 0.85;
        rod(b, wood, [sx, 0.25, -0.52], [sx, 0.72, -0.52], 0.04, 0.04, 6);
        rod(b, 0xb88b5a, [sx, 0.72, -0.52], [sx, 0.78, -0.52], 0.18, 0.18, 10);
        rod(b, biz === 4 ? 0xc49546 : 0xe8e2d2, [sx, 1.27, -1.05], [sx, 1.48, -1.05], 0.07, 0.045, 8);
      }
    } else {
      // 「茶房 青楓 / 京の器 / 甘味 抹茶 / 古書 鴨涯」：茶罐、清水烧瓷器或成排线装和本
      box(b, wood, winX, 0.74, -1.05, w * 0.45, 0.96, 0.76);
      box(b, biz === 0 || biz === 8 ? 0xa62f26 : 0xba8a60, winX, 1.26, -1.05, w * 0.48, 0.09, 0.84);
      for (let j = 0; j < 6; j++) {
        const cx = winX - 1.05 + j * 0.42;
        if (biz === 9) {
          // 线装和本古书叠放
          box(b, [0x2f4d68, 0x8f3c32, 0x4c6848, 0x9c7b48][j % 4], cx, 1.39, -1.02, 0.24, 0.16, 0.32, (j % 3) * 0.15);
        } else {
          // 宇治抹茶筒/铁壶/清水烧花瓶
          const col = [0x3d6e4c, 0xd4a84e, 0x26292c, 0x74948a, 0xe8dcc2, 0xb6523a][j];
          rod(b, col, [cx, 1.3, -1.02], [cx, 1.54 + (j % 2) * 0.12, -1.02], 0.095, 0.082, 10);
        }
      }
      // 后架多宝格瓷瓶/书籍
      for (let i = 0; i < 12; i++) {
        let sx = (i - 5.5) * w * 0.068;
        rod(b, pick([0xe1b878, 0x7d9482, 0xe7dbb8, 0xc47e54, 0x456578]), [sx, 1.61, -3.66], [sx, 1.88 + (i % 3) * 0.08, -3.66], 0.095, 0.13, 8);
      }
    }
    // 隔店安排亲切京都店主立于柜台后
    if (idx % 2 === 0) addShopkeeper(b, winX - 0.15, -2.02, fabric);
    for (let j = -0.45; j < -0.34; j += 0.018) box(b, cedar, w * j, 1.52, 0.165, 0.053, 2.6, 0.079);
    let px = door - w * 0.15;
    oval(b, 0xbd4731, px, 2.05, 0.51, 0.278, 0.473, 0.278, 0, 0, 16);
    for (let k = -4; k <= 4; k++)
      rod(
        b,
        k === -4 || k === 4 ? 0x292427 : 0x873126,
        [px, 2.04 + k * 0.104, 0.51],
        [px, 2.064 + k * 0.104, 0.51],
        0.285 - 0.008 * k * k,
        undefined,
        16,
      );
    for (let i of [-1, 1]) {
      let x = i * w * 0.39;
      rod(b, 0x845840, [x, 0.161, 0.76], [x, 0.69, 0.76], 0.22, 0.31);
      for (let k = 0; k < 4; k++) plane(b, leaves[k % 3], x, 0.89, 0.76, 1.36, 1.31, k * 1.23, -0.25);
    }
    // 部分店铺门口靠墙停放简模自行车、自动贩卖机或日式木质立牌菜单（远离路沿不占车道）
    if (idx % 4 === 1) parkedShopBike(b, -w * 0.33, 0.58, 0.18);
    if (idx % 5 === 2) vendingMachine(b, w * 0.34, 0.44, 0, idx % 2 === 0);
    if (idx % 3 === 0) {
      const ex = -w * 0.04;
      box(b, wood, ex, 0.62, 0.56, 0.56, 0.92, 0.05, 0.12, -0.18);
      box(b, wood, ex, 0.62, 0.4, 0.56, 0.92, 0.04, 0.12, 0.18);
      plane(b, easelBoard, ex + 0.01, 0.66, 0.6, 0.48, 0.68, 0.12, -0.18);
    }
  } else {
    box(b, 0x4e4a3e, 0.57, 1.54, -0.3, w * 0.78, 2.46, 0.14);
  }
  shadow(b, 0, 0.12, w * 1.26, 3, 0.18);
}
for (let side of [-1, 1]) {
  for (let part of [0, 1]) {
    let s = part ? 242 : 161;
    for (let j = 0; j < (part ? 9 : 8); j++) {
      let b = group(),
        w = part ? 8.4 : 7.52;
      if(part&&side<0&&s>254&&s<303){scene.remove(b);s+=w+.27;continue;}
      shop(b, side * 8.34, -s - w / 2, (-side * PI) / 2, w, (j * 3 + (side > 0 ? 1 : 4)) % businesses.length, part === 0);
      segment(b, side * 8.34, -s, 104);
      s += w + 0.27;
    }
  }
  for (let sign of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      let b = group(),
        x = sign * (13.7 + j * 8.12);
      if (side < 0 && x < -41 && x > -89) {
        scene.remove(b);
        continue;
      }
      shop(
        b,
        x,
        -232 - side * 8.32,
        side === 1 ? 0 : PI,
        7.98,
        (j * 3 + (side === 1 ? 0 : 5)) % businesses.length,
        sign === -1 && j < 10,
      );
      segment(b, x, -232 - side * 8.32, 87);
    }
  }
}
// R103: keep the established trunks, tree pits, species and random draw
// sequence. Only compress the crown/branches across the measured signal
// sight corridor; the root/post stays at its original coordinates.
function r103SignalTree(parent,x,z,h,y,far,axis,factor){
  // Build against the original owner so sceneDetails' seasonal planting
  // registration is not attached to a temporary group removed by bake().
  const first=parent.children.length;
  tree(parent,x,z,h,y,far);
  const branches=parent.children.slice(first);
  const t=group(parent);
  for(const child of branches)t.add(child);
  t.scale[axis]=factor;
  t.position[axis]=(axis==='x'?x:z)*(1-factor);
}
const props = group();
for (let d of [-1, 1]) {
  for (let s of [166, 188, 211, 250]) {
    let b = group();
    const h=rand(5.7,8);
    if(d===-1&&(s===188||s===211))r103SignalTree(b,d*6.33,-s,h,.16,s>242,"x",.48);
    else tree(b,d*6.33,-s,h,0.16,s>242);
    gionPilot.registerTree(b,d*6.33,-s,h);
    segment(b, d * 6.33, -s, 139);
  }
  for (let x of [-113, -81, -54, -23, 20, 45]) {
    let b = group();
    if (d > 0 && x < -44 && x > -86) continue;
    const h=rand(5,8);
    if(d===-1&&x===-23)r103SignalTree(b,x,-232+d*6.3,h,.16,x>0,"z",.48);
    else tree(b,x,-232+d*6.3,h,0.16,x>0);
    segment(b, x, -232 + d * 6.3, 99);
  }
  for (let s of [-18, 0, 19]) tree(props, d === -1 ? -15.6 : 6.11, -s, rand(7, 9));
  for (let j = 0; j < 7; j++) {
    let x = d * 7.19,
      s = j===3?247:158+j*25;
    const nextS=j===2?247:158+(j+1)*25,wireSpan=nextS-s;
    if(d<0&&s>257&&s<310)continue;
    r45SolidPost(props,x,.14,-s,.151,"utility");
    rod(props, 0x797975, [x, 0.14, -s], [x, 9, -s], 0.151, 0.094);
    for (let y of [7, 8.23]) box(props, 0x534d43, x, y, -s, 2.38, 0.11, 0.13);
    if(context)streetAtmosR15.decoratePole(props,x,s,j,d);
    // 商店街电线杆悬挂京都「祇園・東山」竖幅街旗
    if (j % 2 === 1 && s < 285) {
      const bx = x - d * 0.52;
      rod(props, 0x555654, [x, 4.75, -s], [bx, 4.75, -s], 0.025, 0.025, 6);
      rod(props, 0x555654, [x, 3.35, -s], [bx, 3.35, -s], 0.025, 0.025, 6);
      plane(
        props,
        label(d < 0 ? '祇 園 商 店 街' : '東 山 観 光 路', d < 0 ? '#7e2f28' : '#264d43', '#fff2d2', 96, 320, 44, 'serif', true),
        bx + d * 0.16,
        4.05,
        -s,
        0.48,
        1.34,
        0,
      );
    }
    if(j<6&&!(d<0&&nextS>257&&nextS<310))for (let k of [-0.87, 0.72, 1.05])
      path(
        props,
        0x454945,
        [
          [x + k, 8.35, -s],
          [x + k, 8.64-Math.min(1.22,wireSpan*.037), -s-wireSpan*.5],
          [x + k, 8.35, -nextS],
        ],
        0.021,
        8,
        4,
      );
  }
}
// 京都市营公交站牌、日本经典红色「〒」邮筒与东岸街口白色行人护栏（全部合批进 props，远离车道不穿模）
const pilotOriginalStop=busStop(scene,-5.35,-176,0.12,'四条河原町');
bake(pilotOriginalStop);gionPilot.registerBusStop(pilotOriginalStop,-5.35,-176,0.12,'四条河原町');
busStop(props, -32, -225.7, PI / 2, '祇　園');
busStop(props, -110, -225.7, PI / 2, '東山安井');
const postSymbol = label('〒', '#c62f26', '#ffffff', 128, 128, 86, 'sans-serif');
function japanPostbox(g, x, z, ry) {
  let pb = group(g, x, 0.16, z, ry);
  rod(pb, 0x3b3d3e, [0, 0, 0], [0, 0.62, 0], 0.085, 0.085, 8);
  box(pb, 0xc83228, 0, 1.02, 0, 0.44, 0.74, 0.44);
  box(pb, 0xb22820, 0, 1.42, 0, 0.48, 0.08, 0.48);
  box(pb, 0x222526, 0, 1.24, 0.226, 0.3, 0.06, 0.02);
  plane(pb, postSymbol, 0, 0.94, 0.226, 0.24, 0.24);
}
japanPostbox(props, -5.85, -162, 0.15);
japanPostbox(props, -18.5, -225.6, PI / 2);
// 祇园与四条商店街路侧和风木格立式行灯（带暖色辉光晕，黄昏/暮蓝/烟雨氛围更浓郁）
function streetAndon(g, x, z) {
  let a = group(g, x, 0.16, z);
  r45SolidPost(a,0,0,0,.21,"lamp");
  box(a, 0x3b2c22, 0, 0.24, 0, 0.42, 0.48, 0.42);
  box(a, lit, 0, 0.84, 0, 0.34, 0.68, 0.34);
  for (let cx of [-0.17, 0.17])
    for (let cz of [-0.17, 0.17]) box(a, 0x38281e, cx, 0.84, cz, 0.045, 0.72, 0.045);
  rod(a, 0x363a3e, [0, 1.18, 0], [0, 1.38, 0], 0.38, 0.08, 4).rotation.y = PI / 4;
  if (typeof addLanternGlow === 'function') addLanternGlow(scene, x, 0.96, z, 1.75);
  if(Math.abs(x)<10)nightR19.register(x-Math.sign(x)*1.6,.027,z,3.0,4.8);
  else nightR19.register(x,.027,z+Math.sign(-232-z)*2.0,4.8,3.5);
}
for (let s of [170, 194, 216, 250]) {
  streetAndon(props, -5.85, -s);
  streetAndon(props, 5.85, -s);
}
for (let x of [-24, -44, -96, -118]) {
  streetAndon(props, x, -226.1);
  streetAndon(props, x, -237.9);
}
// 祇园与四条商店街路侧弧形现代京都大道灯（优雅探向车道，黄昏/暮蓝/烟雨暖光纵深拉满）
function avenueLamp(g, x, z, dirX) {
  let l = group(g, x, 0.16, z);
  r45SolidPost(l,0,0,0,.095,"lamp");
  rod(l, 0x3b4042, [0, 0, 0], [0, 6.25, 0], 0.095, 0.068, 8);
  path(
    l,
    0x3b4042,
    [
      [0, 5.95, 0],
      [dirX * 0.72, 6.42, 0],
      [dirX * 1.55, 6.32, 0],
    ],
    0.048,
    10,
    6,
  );
  box(l, 0x2d3234, dirX * 1.62, 6.32, 0, 0.54, 0.09, 0.24);
  box(l, lit, dirX * 1.62, 6.26, 0, 0.44, 0.04, 0.18);
  if (typeof addLanternGlow === 'function') addLanternGlow(scene, x + dirX * 1.62, 6.18, z, 2.35);
  nightR19.register(x+dirX*2.45,.026,z,5.1,10.5);
}
for (let s of [174, 206, 258, 290]) {
  if(s<270)avenueLamp(props, -5.05, -s, 1);
  avenueLamp(props, 5.05, -s, -1);
}
// 人行道与桥面边沿散落的轻盈京都花瓣与秋叶细节（静态合批零开销）
for (let i = 0; i < 64; i++) {
  const side = i % 2 ? 1 : -1;
  const pz = -rand(16, 275);
  const px = side * rand(5.1, 7.2);
  floor(props, pick([0xf7c9d4, 0xe89054, 0xd4623c, 0xf1d37a]), px, 0.166, pz, rand(0.14, 0.28), rand(0.12, 0.24));
}
for (let sx of [-5.06, 5.06]) {
  for (let [s0, s1] of [
    [206, 217],
    [243, 253],
  ]) {
    const midS = (s0 + s1) / 2,
      lenR = s1 - s0;
    box(props, 0xebeee8, sx, 0.86, -midS, 0.06, 0.07, lenR);
    box(props, 0xebeee8, sx, 0.48, -midS, 0.05, 0.05, lenR);
    for (let k = s0; k <= s1 + 0.1; k += 2.2) {
      rod(props, 0xd8dcd6, [sx, 0.16, -k], [sx, 0.9, -k], 0.032, 0.032, 6);
    }
  }
}
bake(props);
const boards = group();
function board(x, z, ry, txt) {
  let b = group(boards, x, 0, z, ry);
  r45SolidPost(b,0,0,0,.071,"sign");
  rod(b, 0x555658, [0,-.30,0], [0, 3.7, 0], 0.071);
  box(b, 0xe5e8df, 0, 3.3, 0, 2.77, 1.04, 0.1);
  plane(b, label(txt, '#215580', '#f2f3e7', 448, 160, 54, 'sans-serif'), 0, 3.3, 0.059, 2.68, 0.96);
}
board(-6.25, -28, 0.19, '四条　大橋');
board(-6.20, -203, 0.13, '← 東山　↑ 清水寺');
board(-89, -225.6, PI / 2, '東 山　↑');
// 四条路口前方高架悬臂式日本蓝色指路龙门牌（不阻挡行车视线，一眼正宗日本街景）
{
  const g = group(boards, -5.85, 0, -196, 0);
  r45SolidPost(g,0,.15,0,.14,"sign");
  rod(g, 0x676b6c, [0, 0.15, 0], [0, 5.85, 0], 0.14, 0.11, 10);
  rod(g, 0x676b6c, [0, 5.55, 0], [4.6, 5.55, 0], 0.085, 0.07, 8);
  rod(g, 0x676b6c, [0, 4.75, 0], [2.4, 5.55, 0], 0.055, 0.055, 6);
  box(g, 0xe8ece6, 3.15, 5.45, 0.04, 3.1, 1.32, 0.09);
  plane(g, label('← 河原町・東山   |   ↑ 祇園・清水寺', '#174f82', '#ffffff', 640, 240, 40, 'sans-serif'), 3.15, 5.45, 0.095, 2.98, 1.2);
}
// 保留未开放的东侧、南端断头路警示体系：黄黑条纹路障 + 反光警示锥 + 红色「前方道路不通」牌 + 蓝底「请掉头」标志
const deadEndMat = ink(
  canvas(512, 224, (a, w, h) => {
    a.fillStyle = '#c82a22';
    a.fillRect(0, 0, w, h);
    a.strokeStyle = '#ffffff';
    a.lineWidth = 10;
    a.strokeRect(10, 10, w - 20, h - 20);
    // 顶部黄黑警示条纹
    a.fillStyle = '#f5c736';
    a.fillRect(16, 16, w - 32, 26);
    a.fillStyle = '#1d1f21';
    for (let x = 16; x < w - 16; x += 40) a.fillRect(x, 16, 18, 26);
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    a.fillStyle = '#ffffff';
    a.font = 'bold 58px sans-serif';
    a.fillText('⛔ 前方道路不通', w / 2, 104);
    a.fillStyle = '#ffe999';
    a.font = 'bold 34px sans-serif';
    a.fillText('超出规定路线 · 请掉头返回', w / 2, 168);
  }),
);
const uTurnMat = ink(
  canvas(256, 256, (a, w, h) => {
    a.fillStyle = '#145896';
    a.fillRect(0, 0, w, h);
    a.strokeStyle = '#ffffff';
    a.lineWidth = 10;
    a.strokeRect(10, 10, w - 20, h - 20);
    // 清晰粗箭头掉头图标（U-turn）
    a.strokeStyle = '#ffffff';
    a.lineWidth = 22;
    a.lineCap = 'round';
    a.lineJoin = 'round';
    a.beginPath();
    a.moveTo(164, 168);
    a.lineTo(164, 88);
    a.arc(124, 88, 40, 0, PI, true);
    a.lineTo(84, 146);
    a.stroke();
    a.fillStyle = '#ffffff';
    a.beginPath();
    a.moveTo(84, 174);
    a.lineTo(54, 128);
    a.lineTo(114, 128);
    a.closePath();
    a.fill();
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    a.fillStyle = '#ffe78a';
    a.font = 'bold 42px sans-serif';
    a.fillText('请 掉 头', w / 2, 214);
  }),
);
const stripeBarMat = ink(
  canvas(256, 64, (a, w, h) => {
    a.fillStyle = '#f2c230';
    a.fillRect(0, 0, w, h);
    a.fillStyle = '#1b1d1f';
    for (let x = -64; x < w + 64; x += 48) {
      a.beginPath();
      a.moveTo(x, 0);
      a.lineTo(x + 24, 0);
      a.lineTo(x + 6, h);
      a.lineTo(x - 18, h);
      a.closePath();
      a.fill();
    }
  }),
);
function trafficCone(parent, x, z) {
  box(parent, 0xd83b26, x, 0.04, z, 0.38, 0.08, 0.38);
  rod(parent, 0xe84428, [x, 0.08, z], [x, 0.68, z], 0.14, 0.035, 10);
  rod(parent, 0xf6f6f0, [x, 0.36, z], [x, 0.5, z], 0.095, 0.068, 10);
}
function roadClosedGate(x, z, ry, spanW = 4.2, withOverhead = false) {
  const g = group(boards, x, 0, z, ry);
  // 黄黑反光横栏路障 + 双立柱 + 红白锥桶 + 顶部暖橙警示灯
  for (let bx of [-spanW * 0.42, spanW * 0.42]) {
    rod(g, 0x3b3e40, [bx, 0, 0], [bx, 1.38, 0], 0.055, 0.055, 8);
    oval(g, unlit(0xffa726), bx, 1.44, 0, 0.09, 0.11, 0.09, 0, 0, 8);
  }
  box(g, stripeBarMat, 0, 1.06, 0, spanW, 0.28, 0.09);
  box(g, stripeBarMat, 0, 0.56, 0, spanW, 0.22, 0.09);
  for (let cx = -spanW * 0.48; cx <= spanW * 0.48; cx += max(1.1, spanW / 4)) {
    trafficCone(g, cx, 0.65);
  }
  // 主警示牌「⛔ 前方道路不通」与右侧蓝底「请掉头」标志
  rod(g, 0x52565a, [-0.65, 0, -0.2], [-0.65, 2.75, -0.2], 0.065, 0.065, 8);
  box(g, 0xf2f0e8, -0.65, 2.55, -0.18, 2.48, 1.12, 0.09);
  plane(g, deadEndMat, -0.65, 2.55, -0.12, 2.4, 1.04);
  rod(g, 0x52565a, [1.22, 0, -0.2], [1.22, 2.6, -0.2], 0.055, 0.055, 8);
  box(g, 0xf2f0e8, 1.22, 2.48, -0.18, 1.08, 1.08, 0.09);
  plane(g, uTurnMat, 1.22, 2.48, -0.12, 1.0, 1.0);
  if (withOverhead) {
    // 横跨高架警示牌（高于 207 路巴士，不阻挡对向车流）
    rod(g, 0x585c60, [-spanW * 0.52, 0, -0.35], [-spanW * 0.52, 5.2, -0.35], 0.11, 0.09, 8);
    rod(g, 0x585c60, [-spanW * 0.52, 4.9, -0.35], [4.6, 4.9, -0.35], 0.075, 0.065, 8);
    box(g, 0xf2f0e8, 1.85, 4.82, -0.32, 3.2, 1.36, 0.1);
    plane(g, deadEndMat, 1.85, 4.82, -0.25, 3.1, 1.26);
  }
}
function roadsideUTurnSign(x, z, ry) {
  const g = group(boards, x, 0.16, z, ry);
  r45SolidPost(g,0,0,0,.06,"sign");
  rod(g, 0x54585c, [0, 0, 0], [0, 3.35, 0], 0.06, 0.06, 8);
  box(g, 0xf2f0e8, 0, 2.95, 0, 1.65, 0.78, 0.08);
  plane(g, deadEndMat, 0, 2.95, 0.05, 1.58, 0.72);
  box(g, 0xf2f0e8, 0, 2.02, 0, 0.92, 0.92, 0.08);
  plane(g, uTurnMat, 0, 2.02, 0.05, 0.85, 0.85);
}
// 1) 东岸街口北向正式开放，旧横栏和断头提示移除。
// R27C: north is an open, legal second route to Kiyomizu.
board(-6.25, -247, 0, '↑ 高台寺・清水寺');
// 2) 东岸街口误右转向东（x=+45 断头）：x=+15 入口预告掉头牌 + x=+49.2 全宽双车道实体路障（避开 x=46 东行车流折返点不穿模）
roadsideUTurnSign(14.5, -226.4, -PI / 2 + 0.15);
roadClosedGate(49.2, -232, -PI / 2, 8.6, false);
// 3) 鸭川起点后方向南尽头（s=-15 断头）：z=+15.15 覆盖双向车道与鸭川停车场南端，面向北侧来车提示掉头
roadClosedGate(-5.03, 15.15, PI, 19.54, false);
bake(boards);
// 补齐东岸街口直行尽头与东侧延伸远景，复用带窗格的京都建筑立面贴图，告别空白灰盒
const farVista = group();
for (let j = 0; j < 8; j++) {
  const s = 312 + j * 13;
  for (let side of [-1, 1]) {
    const bw = rand(8.5, 13.5),
      bh = rand(8, 17);
    const bx = side * (11.5 + rand(0, 5.5));
    box(farVista, skylineMats[(j + (side > 0 ? 1 : 0)) % skylineMats.length], bx, bh / 2, -s, bw, bh, 10);
    box(farVista, 0x3b4045, bx, bh + 0.35, -s, bw + 0.8, 0.65, 10.8);
    tree(farVista, side * 6.8, -s + 3, rand(6, 9), 0, true);
  }
}
for (let k = -2; k <= 2; k++) {
  box(farVista, skylineMats[(k + 4) % skylineMats.length], k * 14, 7.5, -395, 12, 15, 12);
  box(farVista, 0x40454a, k * 14, 15.3, -395, 12.6, 0.6, 12.6);
  tree(farVista, k * 9.5, -366, rand(8, 12), 0, true);
}
bake(farVista);
