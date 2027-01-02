'use strict';
// 城区保留在原位，出视距后整组跳过。地形与路沿共享同一条曲线。
const cityGroup = group();
for (const obj of scene.children.slice()) {
  if (
    ![sky, cityGroup, player.root, lead.root, opposite.root].includes(obj) &&
    !(typeof airMotes !== 'undefined' && airMotes && obj === airMotes.pts) &&
    !(typeof rainFX !== 'undefined' && rainFX && obj === rainFX.lines) &&
    !obj.isLight
  )
    cityGroup.add(obj);
}
const hillParts = [],
  gardenStops = [];
function hillPart(g, d, range = 91) {
  hillParts.push({ g, d, range });
  return g;
}
const crag = canvas(1024, 256, (a, w, h) => {
  a.fillStyle = '#565349';
  a.fillRect(0, 0, w, h);
  for (let row = 0; row < 5; row++) {
    let x = -rand(0, 97),
      y = row * 51;
    while (x < w) {
      let r = rand(56, 133),
        l = rand(6, 15);
      a.fillStyle = pick(['#999583', '#94907f', '#928877', '#827f74', '#b9b3a5', '#72746a', '#a09b90']);
      a.beginPath();
      a.moveTo(x + 1, y + l);
      a.lineTo(x + l, y + 1);
      a.lineTo(x + r - 10, y + 1);
      a.lineTo(x + r - 2, y + 8);
      a.lineTo(x + r - 1, y + 39);
      a.lineTo(x + r - 10, y + 49);
      a.lineTo(x + 8, y + 49);
      a.lineTo(x + 1, y + 40);
      a.closePath();
      a.fill();
      a.fillStyle = '#342e2332';
      a.fillRect(x + 6, y + 43, r - 12, 6);
      a.fillStyle = '#fff6dd42';
      a.fillRect(x + 11, y + 2, r - 23, 3);
      x += r;
    }
  }
  for (let k = 0; k < 42000; k++) {
    a.fillStyle = pick(['#171d221a', '#f8f0d91a', '#54603622']);
    a.fillRect(rand(0, w), rand(0, h), rand(1, 4), rand(1, 3));
  }
  let gr = a.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#111b2936');
  gr.addColorStop(0.28, '#33332200');
  gr.addColorStop(1, '#283b2272');
  a.fillStyle = gr;
  a.fillRect(0, 0, w, h);
});
const stoneFace = (function () {
    const map = texture(crag, 2, 1);
    return context
      ? new T.MeshStandardMaterial({ color: 0xffffff, map, bumpMap: map, bumpScale: 0.045, roughness: 0.88, side: T.DoubleSide })
      : material(0xffffff, { map });
  })(),
  gardenStone = ink(crag),
  capStone = 0x757367;
const paleWall = (function () {
  // Keep the original seeded grain generation so surrounding scenery is
  // deterministic. Add weathered lime-plaster value variation and a
  // real tangent-space relief map, reused by every existing white wall.
  const base=grain('e4d8bf',256,256,9);
  const stucco=canvas(512,256,(a,w,h)=>{
    a.drawImage(base,0,0,w,h);
    const grad=a.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'rgba(89,72,47,.17)');grad.addColorStop(.13,'rgba(255,245,219,.10)');
    grad.addColorStop(.60,'rgba(255,245,219,0)');grad.addColorStop(.90,'rgba(95,81,57,.10)');grad.addColorStop(1,'rgba(85,68,48,.22)');
    a.fillStyle=grad;a.fillRect(0,0,w,h);
    for(let i=0;i<140;i++){
      const x=((i*71.39)%w),y=((i*i*19.7)%h);
      a.fillStyle=i%3?'rgba(117,106,77,.045)':'rgba(251,242,214,.13)';
      a.beginPath();a.ellipse(x,y,3+(i%11),1+(i%5),i*.37,0,Math.PI*2);a.fill();
    }
  });
  const map=texture(stucco,4,1);
  return context
    ? new T.MeshStandardMaterial({ color:0xffffff,map,normalMap:normalMapFromCanvas(stucco,2.0,4,1),normalScale:new T.Vector2(.46,.46),roughness:.93,side:T.DoubleSide })
    : material(0xffffff,{map});
})();
const bambooMat = (function () {
  // 正宗京都岚山/东山孟宗竹纹理（青翠竖纤维 + 淡金竹节环 + 轻微漆面光泽）
  const cv = canvas(64, 256, (a, w, h) => {
    const gr = a.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#49673b');
    gr.addColorStop(0.35, '#9bbd5d');
    gr.addColorStop(0.7, '#739d54');
    gr.addColorStop(1, '#3f633d');
    a.fillStyle = gr;
    a.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 3) {
      a.fillStyle = rand() > 0.5 ? 'rgba(255,250,210,0.08)' : 'rgba(28,42,16,0.12)';
      a.fillRect(x, 0, 1, h);
    }
    for (let y = 32; y < h; y += 64) {
      a.fillStyle = 'rgba(38,50,22,0.55)';
      a.fillRect(0, y, w, 3);
      a.fillStyle = 'rgba(218,224,166,0.68)';
      a.fillRect(0, y + 3, w, 3);
    }
  });
  const map = texture(cv, 1, 3);
  return registerEnvMat(
    context
      ? new T.MeshStandardMaterial({
          color: 0xffffff,
          map,
          bumpMap: map,
          bumpScale: 0.018,
          roughness: 0.38,
          metalness: 0.05,
          envMap: environment,
          envMapIntensity: 0.42,
          side: T.DoubleSide,
        })
      : material(0xffffff, { map }),
  );
})();
const bambooFenceMat = (function () {
  // 京都建仁寺垣竹篱（纵排劈竹 + 横绑黑棕绳）
  const cv = canvas(256, 128, (a, w, h) => {
    a.fillStyle = '#8b7a4b';
    a.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 12) {
      const g = a.createLinearGradient(x, 0, x + 12, 0);
      g.addColorStop(0, '#72633c');
      g.addColorStop(0.45, '#b6a168');
      g.addColorStop(1, '#5e5030');
      a.fillStyle = g;
      a.fillRect(x, 0, 11, h);
    }
    for (let y of [22, 66, 108]) {
      a.fillStyle = '#a28e58';
      a.fillRect(0, y, w, 8);
      a.fillStyle = '#231e18';
      for (let x = 16; x < w; x += 48) a.fillRect(x, y - 2, 6, 12);
    }
  });
  const map = texture(cv, 3, 1);
  return context
    ? new T.MeshStandardMaterial({ color: 0xffffff, map, bumpMap: map, bumpScale: 0.025, roughness: 0.72, side: T.DoubleSide })
    : material(0xffffff, { map });
})();
const pondMat = registerEnvMat(
  context
    ? new T.MeshPhysicalMaterial({
        color: 0x2c6662,
        metalness: 0.14,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMap: environment,
        envMapIntensity: 1.45,
        side: T.DoubleSide,
      })
    : spec(0x4b857e, 75, { envMap: environment, reflectivity: 0.55 }),
);
const r95OldGroundSeed=grain('6d7c42',128,128,22); // preserve established seeded scene layout
const greenGround = r95Scenery.worldMat('grass',0xffffff,12);r95OldGroundSeed.width=r95OldGroundSeed.height=1;
const laneMat = stretch(asphaltCanvas, 7, 10, 5.2, true,true),
  sideMat = stretch(stoneCv, 1.4, 10, 2.5, false);
const hanamikojiSetts = stretch(stoneCv, 7, 10, 5.2, true);
const sandArt = canvas(512, 512, (a, w, h) => {
  a.drawImage(grain('c9c0a8', 512, 512, 21), 0, 0);
  for (let k = -2; k < 42; k++) {
    a.beginPath();
    a.strokeStyle = '#988b6a80';
    a.lineWidth = 3;
    for (let x = 0; x <= w; x += 3) a.lineTo(x, k * 13 + 11 * sin(x * 0.019 + k * 0.13));
    a.stroke();
  }
});
const gravelMap = texture(sandArt, 1, 1),
  gravel = context
    ? new T.MeshStandardMaterial({ color: 0xffffff, map: gravelMap, bumpMap: gravelMap, bumpScale: 0.026, roughness: 0.92, side: T.DoubleSide })
    : ink(sandArt);
const hydra = ink(
  canvas(192, 148, (a) => {
    for (let i = 0; i < 320; i++) {
      a.fillStyle = pick(['#346138', '#567440', '#83a240', '#204b32']);
      a.beginPath();
      a.ellipse(rand(8, 184), rand(38, 141), rand(5, 17), rand(3, 7), rand(-2, 2), 0, tau);
      a.fill();
    }
    for (let [x, y] of [
      [35, 68],
      [50, 38],
      [84, 83],
      [142, 47],
      [152, 84],
      [103, 35],
    ]) {
      let c = pick([
        ['#708ac9', '#a69ae2', '#bac5f6'],
        ['#826ca7', '#bfa0d9', '#edcdf3'],
        ['#738cba', '#628ccd', '#9fc3ff'],
      ]);
      for (let j = 0; j < 160; j++) {
        let r = rand(0, 22),
          t = rand(0, tau);
        a.fillStyle = pick(c);
        a.beginPath();
        a.arc(x + r * cos(t), y + r * sin(t), rand(1.5, 4.6), 0, tau);
        a.fill();
      }
    }
  }),
  false,
  { alphaTest: 0.49, emissive: new T.Color(0x16241d), emissiveIntensity: 0.36 },
);
const lanternWood = 0x734732,
  redBeam = 0x9c3821,
  inkTile = typeof tileMat !== 'undefined' ? tileMat : 0x393b3c;
function lamp(g, x, y, z, h = 1.52, wooden = false) {
  r45SolidPost(g,x,y,z,.16,"lamp");
  let col = wooden ? lanternWood : 0x8e8a7d;
  box(g, col, x, y + h * 0.13, z, 0.25, 0.26 * h, 0.25);
  box(g, col, x, y + h * 0.39, z, 0.143, 0.54 * h, 0.143);
  box(g, col, x, y + h * 0.635, z, 0.45, 0.1 * h, 0.45);
  box(g, lit, x, y + h * 0.765, z, 0.283, 0.216 * h, 0.283);
  if (typeof addLanternGlow === 'function') addLanternGlow(g, x, y + h * 0.765, z, 1.15);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      box(
        g,
        wooden ? wood : capStone,
        x + 0.158 * i,
        y + h * 0.765,
        z + 0.158 * j,
        0.046,
        0.245 * h,
        0.046,
      );
  rod(
    g,
    wooden ? inkTile : capStone,
    [x, y + 0.871 * h, z],
    [x, y + 0.98 * h, z],
    0.427,
    0.096,
    4,
  ).rotation.y = 0.78;
  oval(g, col, x, y + h, z, 0.089, 0.12, 0.089, 0, 0, 7);
}
function roofG(g, x, y, z, w, d, h = 1.15) {
  box(g, wood, x, y - 0.076, z, w * 0.97, 0.25, d * 0.83);
  for (let side of [-1, 1]) {
    grid(g, inkTile, 14, 5, (u, v) => [
      x + (u - 0.5) * w,
      y + h * v + 0.28 * pow(abs(u * 2 - 1), 5) + 0.07 * cos(v * PI),
      z + side * d * 0.5 * (1 - v),
    ]);
    for (let k = 0; k <= 12; k++) {
      let t = k / 12 - 0.5;
      rod(
        g,
        0x555857,
        [x + w * t, y + 0.09 + 0.28 * pow(abs(t * 2), 5), z + side * d * 0.5],
        [x + w * t, y + h, z],
        0.042,
        0.042,
        5,
      );
    }
  }
  rod(g, 0x454645, [x - w / 2, y + h, z], [x + w / 2, y + h, z], 0.126, 0.126, 8);
}
function gateGarden(kind) {
  let g = group();
  g.userData.r45Prototype=true;g.userData.r45TreeX=kind===1?2.93:-3.48;
  box(g, 0x928b76, 0, -0.53, -4.98, 11.7, 1.1, 10.7);
  floor(g, gravel, 0, 0.061, -4.91, 11.8, 10.73);
  for (let s of [-1, 1]) {
    box(g, stoneFace, s * 4.06, 0.456, 0.04, 3.95, 1.05, 0.36);
    box(g, paleWall, s * 4.06, 1.48, 0.04, 3.93, 1.27, 0.263);
    box(g, roof, s * 4.06, 2.16, 0.04, 4.07, 0.177, 0.512);
    box(g, wood, s * 2.005, 1.72, 0.02, 0.25, 3.43, 0.32);
    lamp(g, 2.53 * s, 0.05, 0.628, 1.52, true);
    for (let n = 0; n < 4; n++) plane(g, hydra, s * (3.5 + n * 0.64), 0.42, 0.39, 1.08, 0.87, 0, -0.12);
  }
  roofG(g, 0, 3.29, 0.05, 5.99, 1.83, 0.725);
  box(g, wood, 0, 2.89, 0.09, 4.72, 0.31, 0.34);
  if (kind === 1) {
    for (let j = -2; j <= 2; j++) box(g, 0x495c51, j * 0.676, 2.338, 0.14, 0.65, 0.92, 0.063);
    disk(g, 0xfaf2d6, 0, 2.34, 0.18, 0.216, 0.031, 16);
  }
  box(g, paleWall, 0, 1.61, -8.63, 11.79, 3.48, 1.6);
  roofG(g, 0, 3.15, -8.2, 12.35, 3.6);
  box(g, 0x543e2d, 0, 0.329, -7.35, 11, 0.62, 2.11);
  for (let x = -5; x <= 5; x += 1.25) {
    box(g, wood, x, 1.79, -7.489, 0.12, 2.671, 0.26);
    box(g, 0xe8d5a8, x + 0.62, 1.68, -7.637, 1.19, 2.09, 0.08);
    for (let i = 0; i < 5; i++) box(g, 0x806043, x + 0.215 * i + 0.174, 1.69, -7.555, 0.031, 2.27, 0.051);
  }
  for (let y of [0.72, 1.21, 1.69, 2.2, 2.72]) box(g, wood, 0, y, -7.543, 11.81, 0.048, 0.065);
  for (let j = 0; j < 8; j++)
    oval(g, 0x85837b, 0.28 * sin(j * 1.05), 0.102, 0.1 - j * 0.81, 0.54, 0.087, 0.325, 0, 0, 8);
  lamp(g, -1.35, 0.09, -3.85, 1.68);
  if (!kind) {
    oval(g, pondMat, 2.84, 0.081, -3.292, 2.025, 0.046, 1.463);
    for (let j = 0; j < 18; j++)
      oval(
        g,
        pick([0x6c7166, 0x8b8a7b]),
        2.84 + 2 * cos(j * 0.35),
        0.172,
        -3.3 + 1.5 * sin(j * 0.35),
        0.43,
        0.27,
        0.31,
        0,
        0.12,
        6,
      );
  }
  tree(g, kind === 1 ? 2.93 : -3.48, -4.38, 6.25, 0.06, true);
  for (let j = 0; j < 9; j++) {
    let x = rand(1.7, 4.91) * (j % 2 ? 1 : -1),
      z = rand(-6, -3.89);
    oval(
      g,
      pick([0x476331, 0x65823e, 0x798e49]),
      x,
      0.49,
      z,
      rand(0.55, 1.25),
      rand(0.52, 1.14),
      0.74,
      0,
      0,
      8,
    );
  }
  // 石灯、踏步、树根和花木接地阴影。庭院看景时从车窗可见。
  shadow(g, 0, 0.3, 9, 2, 0.122);
  shadow(g, -1.35, -3.85, 1.52, 1.53, 0.069);
  for (let i = 0; i < 8; i++) shadow(g, 0.28 * sin(i * 1.05), 0.1 - i * 0.81, 1.31, 0.81, 0.071);
  for (let side of [-1, 1]) {
    shadow(g, 3.15 * side, -5, 5.25, 4.52, 0.073);
    for (let i = 0; i < 13; i++) {
      let t = i * 2.4,
        x = side * (2.82 + 1.31 * cos(t)),
        z = -5.02 + sin(t) * 0.864;
      plane(g, leaves[i % 3], x, 0.59 + 0.25 * sin(i), z, 1.71, 1.53, cos(i), -0.58);
    }
  }
  floor(g, treeShadow, -1.33, 0.069, -3.25, 7.31, 5.79);
  return bake(g);
}
const courtyards = [gateGarden(0), gateGarden(1)];
for (let g of courtyards) scene.remove(g);
const hanamikojiTeaSigns = [
  label('御茶屋　花見', '#34251e', '#f4dfb1', 384, 88, 53),
  label('祇園　甘味処', '#352123', '#f1d9ad', 384, 88, 53),
];
const houses = [];
for (let i = 0; i < 6; i++) {
  let g = group();
  g.userData.r45Prototype=true;
  shop(g, 0, 0, 0, 9.75, i, true);
  bake(g);
  houses.push(g);
  scene.remove(g);
}
function gardenSide(g, proto, d, sign, extra = 1.37) {
  let obj = proto.clone(),
    width = roadSpan(d) + extra * Math.hypot(1, slope(d));
  obj.rotation.y = -Math.atan(slope(d)) + (sign < 0 ? PI : 0);
  obj.position.set(-d, gradeY(d) + 0.07, -centerS(d) - sign * width);
  g.add(obj);
  r45Solid.instantiate(obj);
  if(Number.isFinite(obj.userData.r45TreeX))r45SolidPost(obj,obj.userData.r45TreeX,.06,-4.38,6.25*.046,"tree");
  return obj;
}
function strip(g, col, d0, d1, start, end, steps = 10) {
  return grid(g, col, 1, steps, (u, v) => {
    let d = mix(d0, d1, v),
      [S, H] = u ? end(d) : start(d);
    return [-d, gradeY(d) + H, -S];
  });
}
function roadside(g, d0, d1, sign, style) {
  d1=min(d1,LOT-1.1);if(d1<=d0)return;
  // R26 physical junction: remove right-side walls, shop shells, vegetation.
  if(d0>=680&&d0<725)return;
  if(sign>0&&loopR26.nearby(-(d0+d1)/2,centerS((d0+d1)/2)+8,10))return;
  if (sign < 0 && lineLots.some((b) => abs(d0 + 5 - b.d) < 20)) return;
  const loc = (r, h) => (d) => [centerS(d) + sign * (roadSpan(d) + r), h];
  const band = (col, w, t, y, b) => {
    let m = strip(g, col, d0, d1, loc(w, y), loc(t, b));
    if (col === stoneFace || col === paleWall) {
      let attr = m.geometry.attributes.uv;
      for (let i = 0; i < attr.count; i++) attr.setXY(i, attr.getY(i), attr.getX(i));
    }
  };
  if(r28OpenHill((d0+d1)/2)){
    band(greenGround,0,7,.02,-.17);return;
  }
  band(sideMat, 0, 1.14, 0.099, 0.11);
  band(curbMat, 0, 0, -0.03, 0.1);
  if(sign>0&&loopR26.nearby(-(d0+d1)/2,centerS((d0+d1)/2)+20,27))band(greenGround, 1.1, 9, 0.07, -0.46);
  else band(greenGround, 1.1, 38, 0.07, -0.46);
  let d = (d0 + d1) / 2,
    flat = abs(slope(d)) < 0.22;
  if (style === 'wall' || style === 'pine' || style === 'grove') {
    let h = style === 'wall' ? 1.38 : 0.65;
    band(stoneFace, 1.04, 1.29, 0.08, h);
    band(capStone, 1.27, 1.65, h + 0.029, h + 0.029);
    if (style === 'wall') {
      band(paleWall, 1.45, 1.45, h - 0.03, h + 1.31);
      band(0x514335, 1.27, 1.27, h + 1.23, h + 1.4);
      band(inkTile, 1.12, 1.54, h + 1.28, h + 1.64);
      band(inkTile, 1.53, 1.96, h + 1.64, h + 1.28);
    }
    if (style === 'grove') {
      // 竹林石垣上方补齐传统京都建仁寺垣竹篱
      band(bambooFenceMat, 1.35, 1.35, h + 0.02, h + 1.15);
      for (let i = 0; i < 19; i++) {
        let D = rand(d0, d1),
          x = -D,
          z = -centerS(D) - sign * (roadSpan(D) + rand(1.89, 8)),
          y = gradeY(D),
          top = rand(6.2, 12),
          tilt = rand(-1, 1);
        rod(g, bambooMat, [x, y, z], [x + tilt, y + top, z + sign * 0.5], 0.095, 0.060, 6);
        // A second row of slender canes behind the first, fully outside
        // the established stone retaining wall; silhouettes are real
        // geometry and keep the bamboo section recognisable at speed.
        const backZ=z-sign*.72,backH=top*.84;
        rod(g,bambooMat,[x+.33,y,backZ],[x+.33+tilt*.51,y+backH,backZ+sign*.25],.068,.044,5);
        for (let t of [0.12, 0.21, 0.31, 0.44])
          rod(
            g,
            0x65743d,
            [x + tilt * t, y + t * top, z + t * sign * 0.5],
            [x + tilt * t, y + t * top + 0.061, z + t * sign * 0.5],
            0.106,
            0.106,
            6,
          );
        plane(g, leaves[i % 3], x + tilt, y + top * 0.859, z, 4.28, 5.24, rand(-2, 2), -0.41);
      }
    } else {
      let S = centerS(d) + sign * (roadSpan(d) + 3.69);
      const h=rand(6.4,10.7);
      // Inside the B outbound bend: the d=665m lower-side foliage
      // intersects the driver's actual ray to the far-side signal.
      if(d===665&&sign<0)r103SignalTree(g,-d,-S,h,gradeY(d),true,"z",.40);
      else tree(g,-d,-S,h,gradeY(d),true);
      if (style === 'pine') tree(g, -d - 2.8, -S - sign * 5, 10.65, gradeY(d), true);
      if (style === 'wall' && flat) {
        let Y = gradeY(d);
        box(g, 0xb6aa8c, -d, Y + 2.28, -S - sign * 3, 9.99, 4.1, 4.88);
        roofG(g, -d, Y + 4.18, -S - sign * 3, 10.77, 6.64, 1.68);
      }
    }
    for (let i = 0; i < 6; i++) {
      let t = d0 + 0.8 + 1.61 * i;
      plane(
        g,
        hydra,
        -t,
        gradeY(t) + 0.38,
        -centerS(t) - sign * (roadSpan(t) + 0.66),
        1.56,
        0.81,
        (sign < 0 ? PI : 0) + rand(-0.25, 0.25),
        -0.18,
      );
      // 花丛沿两个方向交叉，侧面和后视镜里都保留体积。
      plane(
        g,
        hydra,
        -t,
        gradeY(t) + 0.414,
        -centerS(t) - sign * (roadSpan(t) + 0.61),
        0.88,
        0.68,
        PI / 2 - 0.17 * sin(t),
        -0.12,
      );
    }
  } else if (style === 'house') {
    const id=(Math.floor(d / 10) + (sign === 1 ? 2 : 5)) % 6;
    const building=gardenSide(g, houses[id], d, sign, 1.51);
    r45Solid.building(building,0,0,-3.8,9.75,8.4);
    if(d>=230&&d<280){
      plane(building,hanamikojiTeaSigns[id%2],-2.1,2.42,.48,2.18,.50);
    }
    routeLife.registerShop(building.position.x,building.position.y,building.position.z,building.rotation.y,9.75,id,true);
  } else {
    gardenStops.push([d, sign]);
    gardenSide(g, courtyards[(Math.floor(d / 10) + (sign === 1 ? 0 : 1)) % 2], d, sign, 1.55);
  }
  routeLife.registerSidewalk(d,sign,style);
  if ((d0 / 10 + (sign > 0 ? 1 : 0)) % 3 === 0) {
    lamp(g, -d, 0.109 + gradeY(d), -centerS(d) - sign * (roadSpan(d) + 0.505), 1.667, style === 'house');
    nightR19.register(-d,gradeY(d)+.038,-centerS(d)-sign*(roadSpan(d)-1.8),4.4,3.0,0,incline(d));
  }
}
function scenery(d, sign) {
  if (d > 859) return 'pine';
  if (d >= 491 && d < 595 && !(d > 538 && d < 569 && sign > 0)) return 'grove';
  if (d >= 730 && d <= 830 && sign < 0) return 'pine';
  if (abs(slope(d)) > 0.211 || abs(angleDiff(bearing(d - 6), bearing(d + 6))) > 0.155) return 'wall';
  if (d < 280) return 'house';
  if ((d >= 405 && d <= 495) || (d >= 612 && d < 689))
    return (Math.floor(d / 10) + (sign > 0 ? 1 : 0)) % 2 ? 'garden' : 'wall';
  if (d >= 699 && d < 810) return sign === 1 ? 'house' : 'pine';
  return (Math.floor(d / 10) + (sign > 0 ? 2 : 0)) % 3 ? 'wall' : 'garden';
}
for (let d = 130; d < LOT; d += 10) {
  let b = group(),
    d1 = d + 10;
  const edge = (sign) => (q) => [centerS(q) + sign * roadSpan(q), 0.001];
  strip(b, d >= 230 && d < 280 ? hanamikojiSetts : laneMat, d, d1, edge(-1), edge(1));
  for (let k of [-1, 1]) roadside(b, d, d1, k, scenery(d + 5, k));
  // R31: every segment owns its grade-conforming marking ribbons, including
  // rural/narrow sections, with no duplicate geometry in roadside modules.
  const markAt=(offset)=>q=>[centerS(q)+offset(q)*Math.hypot(1,slope(q)),.026];
  // B conflict box has independently surveyed stop lines and zebra crossings.
  if(d<690||d>=720){
    const hi=d<690?min(d1,687.5):d1;
    if(hi>d){
      for(const side of [-1,1]){
        if(side<0&&lineLots.some(lot=>abs((d+hi)/2-lot.d)<20.5))continue;
        strip(b,stripe,d,hi,markAt(q=>side*(roadHalf(q)-.18)-.08),markAt(q=>side*(roadHalf(q)-.18)+.08),Math.ceil(hi-d));
      }
      // Dash cadence remains fixed across 10m street-module seams.
      for(let k=d;k<hi;k+=5)strip(b,stripe,k,min(hi,k+3),markAt(()=>-.09),markAt(()=>.09),3);
    }
  }
  // 东山弯道两侧日本白色视线诱导反光柱（配琥珀色反光环，黄昏与雨雾下引导路线更清晰）
  if (d >= 170 && d < LOT - 20 && d % 30 === 20) {
    for (let side of [-1, 1]) {
      const c = d + 5;
      if(side>0&&c>=130&&c<205||c>=680&&c<720)continue;
      if (side < 0 && lineLots.some((lot) => abs(c - lot.d) < 22)) continue;
      const sx = -c,
        sy = gradeY(c) + 0.09,
        sz = -centerS(c) - side * (roadSpan(c) + 0.34);
      rod(b, 0xedece4, [sx, sy, sz], [sx, sy + 0.86, sz], 0.036, 0.036, 8);
      rod(b, unlit(0xffae34), [sx, sy + 0.7, sz], [sx, sy + 0.8, sz], 0.04, 0.04, 8);
    }
  }
  if (d % 30 === 0 || d > 780) {
    let c = d + 5,
      m = floor(b, treeShadow, -c, gradeY(c) + 0.046, -centerS(c), 9.83, 6.52);
    m.rotation.order = 'ZXY';
    m.rotation.z = -incline(c);
  }
  // 共享几何的町屋和庭院保留实例，其他物件合并到路段内。
  const modules = b.children.filter((o) => o.isGroup);
  for (let o of modules) b.remove(o);
  bake(b);
  for (let o of modules) b.add(o);
  hillPart(b, d + 5, 102);
}

// 山顶平台。局部坐标 (u,v) 对应场地中心线的里程和横向位移。
const terrace = hillPart(group(scene, -LOT, gradeY(LOT), -LOT_S), LOT + 9, 174);
const lotTrim = group(terrace),
  targetPaint = unlit(0xffd274),
  lotLines = 0xfffae8;
// R62C: summit parking is asphalt, not a high-relief sidewalk material.
floor(lotTrim, stretch(asphaltCanvas, 33, 26, 5, true), -15.5, 0, 1.75, 33, 26);
box(lotTrim, gardenStone, -15.5, -2.75, 1.75, 33, 5.49, 26);
for (let i = 0; i < 7; i++) {
  let u = 3.2 + 3.6 * i;

  floor(lotTrim, lotLines, -u, 0.016, 13.04, 3.59, 0.127);
  floor(lotTrim, lotLines, -u + 1.8, 0.014, 9.9, 0.114, 6.31);
  for (let off of [-0.75, 0.75]) box(lotTrim, capStone, -u + off, 0.09, 13.01, 0.93, 0.18, 0.29);
}
floor(lotTrim, lotLines, -26.6, 0.014, 9.9, 0.114, 6.31);
for (let k of [-1, 1]) {
  floor(lotTrim, targetPaint, -14 + 1.8 * k, 0.025, 9.9, 0.139, 6.41);
  floor(lotTrim, targetPaint, -14 + 1.4 * k, 0.028, 6.72, 0.88, 0.15);
  box(lotTrim, 0xdd9737, -14 + 0.745 * k, 0.177, 13.01, 0.71, 0.025, 0.16);
}
floor(lotTrim, targetPaint, -14, 0.022, 13.05, 3.6, 0.149);
const bigP = label('P', '#3c695f', '#fff9d9', 192, 192, 136, 'sans-serif');
floor(lotTrim, bigP, -14, 0.027, 10.14, 1.82, 1.82);
for (let n = 0; n < 20; n++) floor(lotTrim, 0xf6e4a9, -13 - n * 0.51, 0.018, 0, 0.28, 0.128);
for (let d of [-1, 1]) floor(lotTrim, 0xffd373, -22, 0.025, d * 1.36, 4.96, 0.17);
floor(lotTrim, 0xffd373, -24.56, 0.026, 0, 0.173, 2.91);
for (let [x, z, len] of [
  [-16, -11.02, 32],
  [-16, 14.36, 32],
]) {
  box(lotTrim, 0xb9b3a2, x, 0.109, z, len, 0.226, 0.44);
  for (let y of [0.59, 0.97]) box(lotTrim, wood, x, y, z, len, 0.088, 0.126);
  for (let j = 0; j < 17; j++) box(lotTrim, 0x674836, -j * 2, 0.627, z, 0.147, 1.153, 0.147);
}
for (let u of [0, 31.75])
  for (let v of [-10.8, -8.8, -6.8, -4.8, 4.8, 6.8, 8.8, 10.8, 12.8, 14.38]) {
    box(lotTrim, wood, -u, 0.614, -v, 0.165, 1.24, 0.165);
    if (u > 0 || abs(v) > 5) box(lotTrim, wood, -u, 0.91, -v + 1, 0.14, 0.12, 2.19);
  }
for (let i of [-4, -2, 0, 2, 4]) {
  box(lotTrim, wood, -31.75, 0.614, i, 0.165, 1.24, 0.165);
}
for (let i of [-4, -2, 0, 2, 4]) box(lotTrim, wood, -31.75, 0.91, i, 0.14, 0.12, 2.19);
for (let [u, v] of [
  [1, 8.94],
  [30, 8.87],
  [29, -12.7],
  [1, -12.7],
]) {
  tree(lotTrim, -u, -v, 9.2, 0.04, true);
  shadow(lotTrim, -u, -v, 5.2, 5.8, 0.03);
  lamp(lotTrim, -u, -0 + 0.03, -v + 1.57, 1.7);
  for (let j = 0; j < 5; j++)
    plane(lotTrim, hydra, -u + rand(-1, 1), 0.53, -v + rand(-1, 1), 1.81, 1.31, j * 1.371, -0.08);
}
for (let s of [-1, 1]) box(lotTrim, 0x483425, -8 + s * 1.02, 0.275, -7.96, 0.154, 0.55, 0.657);
for (let j = -2; j <= 2; j++) box(lotTrim, wood, -8, 0.534, -7.96 + j * 0.104, 2.77, 0.1, 0.092);
for (let j = 0; j <= 2; j++) box(lotTrim, wood, -8, 0.68 + j * 0.138, -7.66, 2.77, 0.12, 0.09);
for (let [u, v] of [
  [12.05, -13.82],
  [15.96, -13.82],
  [24.74, 1.92],
]) {
  let b = group(lotTrim, -u, 0, -v, u > 21 ? PI / 2 : PI);
  r45SolidPost(b,0,0,0,.059,"sign");
  rod(b, wood, [0, 0, 0], [0, 1.67, 0], 0.059);
  plane(
    b,
    u > 21 ? label('停 車', '#895531', '#ffffe8', 240, 128, 64) : bigP,
    0,
    1.47,
    0.069,
    u > 21 ? 1.35 : 0.728,
    0.72,
  );
}
bake(lotTrim);
for (let [u, col] of [
  [6.8, 0x823a30],
  [21.2, 0x263644],
]) {
  let car = sedan(terrace, paint(col));
  car.root.position.set(-u, 0.007, 9.95);
  r74RegisterParked(car);
}
// 山景由远近不同的山脊、树带、城下屋顶和寺塔组成，侧窗转头时有视差。
const vista = hillPart(group(scene, -LOT - 14, gradeY(LOT), -LOT_S), LOT, 256);
// 距离不同的山坡，林冠纹理在坡面上投影，云雾沿谷底加深。
const forestTones = [
  ['#789497', '#a4b9af', '#597f8a'],
  ['#668986', '#91a685', '#436f70'],
  ['#547966', '#88a17b', '#3a6656'],
  ['#466d4d', '#91a755', '#254d3d'],
];
// 东山山顶远景山坡与城下町材质集合（随四季/时段氛围同步调色，告别黄昏/暮蓝时远山偏亮青）
const hillVistaMats = [];
for (let j = 0; j < 4; j++) {
  const c = forestTones[j],
    z = -210 + j * 43;
  const forest = ink(
    canvas(1024, 256, (a, w, h) => {
      a.fillStyle = c[0];
      a.fillRect(0, 0, w, h);
      for (let k = 0; k < 54000; k++) {
        const x = rand(0, w),
          y = rand(0, h),
          n = sin(0.037 * x + 0.062 * y) + sin(0.14 * x - 0.056 * y) + 0.57 * cos(0.271 * x + 0.12 * y);
        a.fillStyle = c[n + rand(-1.4, 1.4) > 0.73 ? 1 : 2];
        a.globalAlpha = rand(0.18, 0.6);
        a.beginPath();
        a.ellipse(x, y, rand(0.6, 2.9), rand(1.4, 5.9), 0.15, 0, tau);
        a.fill();
      }
      a.globalAlpha = 1;
      let f = a.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, '#b6d6ee12');
      f.addColorStop(0.3, '#c8dcd947');
      f.addColorStop(1, '#c3dad678');
      a.fillStyle = f;
      a.fillRect(0, 0, w, h);
    }),
    true,
  );
  forest.map.repeat.x = 3;
  hillVistaMats.push(forest);
  const crest = (x, j) =>
    19 -
    j * 5.7 +
    8.4 * sin(x * 0.046 + 1.86 * j) +
    4.6 * sin(0.087 * x + 1.63 * j) +
    2.2 * cos(0.171 * x + j * 0.57) +
    0.64 * sin(0.41 * x - j * 0.17) +
    0.48 * cos(0.93 * x);
  grid(vista, forest, 710, 3, (u, v) => {
    let x = (u - 0.5) * 490;
    return [x, -42 + v * (crest(x, j) + 42 + rand(-0.44, 0.57)), z + 12 * cos(u * 11 + j) + 11 * (1 - v)];
  });
}
const overlookTown = canvas(1536, 256, (a, w, h) => {
  let grad = a.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#8aa09a');
  grad.addColorStop(0.8, '#475e47');
  a.fillStyle = grad;
  a.fillRect(0, 0, w, h);
  for (let j = 0; j < 1200; j++) {
    let x = rand(-20, w),
      y = rand(3, h),
      k = rand(0.55, 1.75);
    a.fillStyle = pick(['#b7b2a3', '#e6dfc8', '#8b8d7e', '#cdc7b6']);
    a.fillRect(x, y, 14 * k, 9 * k);
    a.fillStyle = '#556061';
    a.fillRect(x + 2 * k, y + 2 * k, 9 * k, 4 * k);
    a.fillStyle = pick(['#69695e', '#6e665b', '#505452', '#85695b']);
    a.beginPath();
    a.moveTo(x - k, y);
    a.lineTo(x + 4 * k, y - 4 * k);
    a.lineTo(x + 11 * k, y - 4 * k);
    a.lineTo(x + 15 * k, y);
    a.fill();
  }
  a.fillStyle = '#bbd8d526';
  a.fillRect(0, 0, w, h);
});
const townMat = ink(overlookTown, true);
townMat.map.repeat.x = 4;
hillVistaMats.push(townMat);
grid(vista, townMat, 116, 1, (u, v) => {
  let a = u * tau;
  return [62 * sin(a), -37 + v * (35 + 1.33 * cos(a * 6) + 0.5 * sin(a * 17)), -62 * cos(a)];
});
floor(vista, greenGround, 0, -31, 0, 520, 520);
for (let j = 0; j < 54; j++) {
  let a = (j * tau) / 54,
    x = 39 * sin(a),
    z = -39 * cos(a);
  if (Math.abs(z) < 11 && x > 0) continue;
  let height = rand(8, 15);
  tree(vista, x, z, height, -12 - rand(0, 2), true);
}
for (let i = 0; i < 106; i++) {
  let x = rand(-98, 98),
    z = rand(-106, -38),
    h = rand(4.4, 12.7);
  const tone=pick([0xb8ad94,0xcdc6b3,0x978778]);r95Scenery.wallUV(box(vista,r95Scenery.villageWall(),x,-12.3-h*.5,z,7.5,h,5.6),i%3);
  const rh=1.25+(i%4)*.21;
  for(const side of [-1,1])grid(vista,tileMat,1,1,(u,v)=>[x+(u-.5)*8,-12.04+rh*v,z+side*3.15*(1-v)]);
  box(vista,0x535453,x,-12.04+rh,z,8,.10,.14);
  // Small long clerestory strip on the townhouses; atmospheric fog
  // still softens silhouettes at their actual far distances.
  if(i%3===0)box(vista,0x99866c,x,-13.0,z+2.83,5.5,.42,.045);
}
for (let j = 0; j < 33; j++)
  tree(vista, rand(-74, 74), rand(-54, -22), rand(7, 14), rand(-17, -11.8), true);
bake(vista);
let temple = group(vista, -25, -9.22, -63);
temple.scale.setScalar(0.81);
pagoda(temple, 0, 0);
for (let i of [260, 439, 575, 689, 831]) {
  let sign = i === 439 || i === 689 ? -1 : 1,
    b = group(scene, -i, gradeY(i) - 3.34, -centerS(i) - sign * 29);
  b.scale.setScalar(i === 689 ? 0.87 : 0.54);
  pagoda(b, 0, 0);
  hillPart(b, i, 126);
}
// 东山神道朱红漆面大鸟居（配注连绳与白色纸垂，立于路侧神社参道入口，不侵占车道）
const toriiLacquer = registerEnvMat(
  context
    ? new T.MeshStandardMaterial({
        color: 0xbf3222,
        roughness: 0.28,
        metalness: 0.08,
        envMap: environment,
        envMapIntensity: 0.55,
        side: T.DoubleSide,
      })
    : material(0xb83324),
);
function toriiGate(d, sign) {
  const g = group(scene, -d, gradeY(d), -centerS(d) - sign * (roadSpan(d) + 4.8), -Math.atan(slope(d)) + (sign < 0 ? PI : 0));
  for (let px of [-2.15, 2.15]) {
    rod(g, 0x2a2b2d, [px, 0, 0], [px, 0.72, 0], 0.34, 0.3, 10);
    rod(g, toriiLacquer, [px, 0.7, 0], [px * 0.94, 5.55, 0], 0.25, 0.21, 10);
  }
  // 岛木与反翘黑笠木
  box(g, toriiLacquer, 0, 4.45, 0, 5.4, 0.26, 0.26);
  box(g, toriiLacquer, 0, 5.38, 0, 6.2, 0.34, 0.36);
  box(g, 0x242628, 0, 5.66, 0, 6.65, 0.24, 0.44);
  // 贯穿稻草注连绳（しめ縄）与白色纸垂（紙垂）
  path(
    g,
    0xc4ab70,
    [
      [-1.95, 4.3, 0.14],
      [-0.85, 4.08, 0.15],
      [0, 4.02, 0.16],
      [0.85, 4.08, 0.15],
      [1.95, 4.3, 0.14],
    ],
    0.075,
    14,
    7,
  );
  for (let sx of [-1.15, 0, 1.15]) {
    box(g, 0xf7f5ee, sx, 3.84, 0.16, 0.12, 0.26, 0.025, 0, 0, 0.12);
    box(g, 0xf7f5ee, sx + 0.03, 3.64, 0.16, 0.11, 0.2, 0.025, 0, 0, -0.14);
  }
  // 中央「東山」扁额
  box(g, 0x1e2022, 0, 4.92, 0, 0.68, 0.74, 0.14);
  plane(g, label('東 山', '#1a1c1e', '#e7c56a', 128, 160, 58, 'serif'), 0, 4.92, 0.08, 0.56, 0.64);
  bake(g);
  hillPart(g, d, 115);
}
toriiGate(164, 1);
toriiGate(612, 1);
// 日本山道经典橙罩弯道凸面镜（カーブミラー），立于弯道外侧路肩不侵占车道
function curveMirror(d, sign) {
  const g = group(scene, -d, gradeY(d) - 0.025, -centerS(d) - sign * (roadSpan(d) + .76*Math.hypot(1,slope(d))), bearing(d) + (sign > 0 ? 0.55 : PI - 0.55));
  r45SolidPost(g,0,0,0,.055,"sign");
  rod(g, 0xe8a428, [0, 0, 0], [0, 3.1, 0], 0.055, 0.05, 8);
  rod(g, 0x26282a, [0, 0.55, 0], [0, 0.95, 0], 0.058, 0.058, 8);
  rod(g, 0x26282a, [0, 1.35, 0], [0, 1.75, 0], 0.058, 0.058, 8);
  rod(g, 0xe85a1c, [0, 2.86, 0], [0, 2.86, 0.24], 0.038, 0.038, 6);
  disk(g, 0xe85a1c, 0, 2.86, 0.26, 0.42, 0.08, 18);
  disk(g, silver, 0, 2.86, 0.305, 0.36, 0.03, 18);
  // 橙色雨眉遮阳罩
  box(g, 0xe85a1c, 0, 3.24, 0.32, 0.58, 0.08, 0.22, 0, 0.22);
  bake(g);
  hillPart(g, d, 108);
}
for (let [d, sgn] of [
  [205, 1],
  [358, -1],
  [485, 1],
  [645, 1],
  [785, -1],
]) {
  curveMirror(d, sgn);
}
const hillSigns = group();
for (let [d, msg] of [
  [175, '東 山'],
  [303, '石 畳'],
  [499, '竹の径'],
  [610, '山 門'],
  [811, '展望台'],
  [879, 'P　駐車場'],
]) {
  let stem = group(hillSigns, -d, gradeY(d)-.025, -centerS(d) + roadSpan(d) + .79*Math.hypot(1,slope(d)), bearing(d));
  r45SolidPost(stem,0,0,0,.082,"sign");
  rod(stem, wood, [0, 0, 0], [0, 2.72, 0], 0.082);
  box(stem, 0x463525, 0, 2.4, 0, 1.37, 0.628, 0.14);
  plane(stem, label(msg, '#514233', '#f5ebc9', 384, 150, 72), 0, 2.4, 0.076, 1.29, 0.564);
}
bake(hillSigns);
function hillView(p) {
  const d = -p.x;
  for (let { g, d: q, range: r } of hillParts){
    // Summit and modular assets retain their original scene rules. The
    // already-combined roadside scenery fades before its outer cutoff.
    const main=abs(p.s-centerS(d))<105&&!(loopR26.branch(p)&&abs(p.s-centerS(d))>18);
    if(g!==vista&&g!==terrace&&typeof r79OldFade==='function')r79OldFade(g,main,abs(d-q),r);
    else g.visible=main&&abs(d-q)<r;
  }
  // Summit backdrop belongs to the summit, not the new northward arm.
  vista.visible=d>850&&abs(p.s-centerS(d))<75&&!loopR26.branch(p);
  if(loopR26.branch(p)&&abs(p.s-centerS(d))>18){for(const item of hillParts)item.g.visible=false;}
  hillSigns.visible = d > 50 && abs(p.s-centerS(d))<65;
}
