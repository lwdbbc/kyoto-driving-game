'use strict';
// 路口沿行驶方向的中心里程为 232 米。人行横道在 223.65 米。
const lights = [],
  walkingLamps = [];
const dim = unlit(0x253131),
  bulbs = [unlit(0x18f1ae), unlit(0xffba30), unlit(0xff3223)];
const hardware = group();
for (let i = 0; i < 4; i++) {
  let node = group(scene, 0, 0, -232, (i * PI) / 2),
    g = group(node);
  r45SolidPost(g,-6.19,.1,-6.2,.124,"signal");
  rod(g, 0x666762, [-6.19, 0.1, -6.2], [-6.19, 6.19, -6.2], 0.124, 0.086);
  rod(g, 0x656963, [-6.19, 5.9, -6.2], [-1.01, 5.9, -6.2], 0.063);
  rod(g, 0x656963, [-6.19, 5.08, -6.2], [-3.31, 5.9, -6.2], 0.046);
  box(g, 0x303739, -2.15, 5.44, -6.2, 2.18, 0.816, 0.367);
  for (let k = -1; k <= 1; k++) {
    let x = -2.15 + k * 0.686;
    disk(g, 0x11191d, x, 5.44, -5.99, 0.323, 0.273);
    box(g, 0x191f1f, x, 5.747, -5.89, 0.563, 0.071, 0.393);
    lights.push({ lamp: disk(node, dim, x, 5.44, -5.842, 0.261, 0.034), aspect: k + 1, other: i % 2 });
  }
  bake(g);
}
for (let d of [-1, 1]) {
  let g = group(hardware, d * 5.68, 0, -222.18, -d * 0.87);
  r45SolidPost(g,0,.12,0,.073,"signal");
  rod(g, 0x676965, [0, 0.12, 0], [0, 3.88, 0], 0.073);
  box(g, 0x313739, 0, 2.83, 0.04, 0.46, 1.04, 0.25);
  for (let k of [-1, 1]) {
    let b = group(scene, d * 5.68, 2.84 + k * 0.224, -222.18, -d * 0.87);
    let m = unlit(0x283130);
    walkingLamps.push({ m, walk: k < 0 });
    disk(b, m, 0, 0.11, 0.19, 0.041, 0.025, 9);
    for (let sign of [-1, 1]) {
      rod(b, m, [0, 0.053, 0.194], [sign * (k === -1 ? 0.096 : 0.059), -0.035, 0.194], 0.016);
      rod(b, m, [0, -0.039, 0.194], [sign * (k === -1 ? 0.083 : 0.025), -0.159, 0.194], 0.018);
    }
    box(b, m, 0, 0.009, 0.194, 0.061, 0.126, 0.023);
  }
}
bake(hardware);
function dressMan(p, suit, pants, style = 0, rider = false, demo = false) {
  let root = group(p),
    pelvis = group(root, 0, 0.938, 0),
    upper = group(pelvis),
    torso = group(upper),
    headGroup = group(upper, 0, 0.51, 0),
    faceGroup = group(headGroup),
    limbs = [];
  const isKimono = style === 4 && !rider,
    isPolice = style === 5 && !rider;
  let skin = [0xe4b58f, 0xe0ac83, 0xc99470, 0xe9b68e, 0xe8bc9a, 0xe2b28b][style % 6],
    hair = [0x2b231c, 0x342521, 0x4b443e, 0x1c1714, 0x1b1614, 0x1d1a18][style % 6];
  // 关节树以骨盆为根，头颈独立挂载以支持自然视线微转与步态稳头。
  function shape(g, col, arr) {
    grid(g, col, 16, arr.length - 1, (u, v, i, j) => {
      let [y, w, d, z = 0] = arr[j];
      return [w * sin(tau * u), y, d * cos(tau * u) + z];
    });
  }
  shape(torso, suit, [
    [-0.083, 0.163, 0.111],
    [0.036, 0.156, 0.114],
    [0.142, 0.143, 0.102],
    [0.31, 0.176, 0.126, -0.009],
    [0.416, 0.188, 0.105],
    [0.487, 0.087, 0.074],
  ]);
  // 现代服饰补齐衣领翻领与腰带层次，和服补齐交领白半襟（半衿）
  if (isKimono) {
    for (let d of [-1, 1]) {
      rod(torso, 0xf7f3e8, [d * 0.075, 0.46, -0.052], [0, 0.34, -0.115], 0.018, 0.015, 6);
    }
  } else {
    box(torso, 0x262422, 0, -0.02, 0, 0.325, 0.042, 0.23);
    for (let d of [-1, 1]) {
      rod(torso, suit, [d * 0.045, 0.445, -0.074], [d * 0.097, 0.388, -0.096], 0.024, 0.014);
    }
  }
  // 独立头颈组（局部原点在颈根 y=0.51）
  rod(faceGroup, skin, [0, -0.055, 0], [0, 0.045, 0], 0.06, 0.056);
  oval(faceGroup, skin, 0, 0.105, -0.011, 0.094, 0.125, 0.102, 0, 0, 16);
  oval(faceGroup, skin, 0, 0.091, -0.108, 0.016, 0.024, 0.017);
  oval(faceGroup, hair, 0, 0.166, 0.008, 0.103, 0.085, 0.11, 0.16, 0, 16);
  oval(faceGroup, hair, 0, 0.122, 0.064, 0.1, 0.088, 0.062);
  for (let d of [-1, 1]) {
    oval(faceGroup, skin, d * 0.092, 0.105, 0.005, 0.013, 0.024, 0.017);
    oval(faceGroup, 0x2e231a, d * 0.036, 0.112, -0.104, 0.007, 0.005, 0.005);
  }
  if (style === 1) {
    oval(faceGroup, hair, 0, 0.062, 0.076, 0.115, 0.16, 0.066);
    oval(headGroup, 0xe9ca94, 0, 0.174, 0, 0.214, 0.025, 0.196, -0.044);
    oval(headGroup, 0xe4ba78, 0, 0.208, 0, 0.113, 0.078, 0.114);
    box(headGroup, 0x733a2c, 0, 0.184, 0, 0.23, 0.016, 0.23);
    shape(torso, pants, [
      [0.042, 0.144, 0.125],
      [-0.129, 0.182, 0.132],
      [-0.32, 0.204, 0.15],
    ]);
  }
  if (style === 2) {
    oval(faceGroup, hair, 0, 0.182, -0.036, 0.118, 0.073, 0.152);
    box(torso, 0xe8e2d5, 0, 0.36, -0.127, 0.036, 0.12, 0.01);
    box(torso, 0x8f342d, 0, 0.34, -0.132, 0.018, 0.14, 0.008);
  }
  if (style === 3 || rider) {
    oval(torso, 0x5c473a, 0, 0.211, 0.159, 0.154, 0.215, 0.075);
    box(torso, 0x45352b, 0, 0.16, 0.225, 0.18, 0.14, 0.035);
    for (let d of [-1, 1])
      rod(torso, 0x493934, [d * 0.105, 0.458, -0.057], [d * 0.154, 0.157, -0.077], 0.016);
  }
  // 京都招牌和服 + 织锦腰带（Obi）+ 发髻簪花 + 随肩自然律动的油纸和伞（和傘）
  let parasolGroup = null;
  if (isKimono) {
    // 修身优雅的和服下摆（预留小碎步活动余量，行走时膝盖不穿模）
    shape(torso, suit, [
      [0.06, 0.162, 0.135],
      [-0.22, 0.184, 0.155],
      [-0.56, 0.204, 0.175],
      [-0.76, 0.212, 0.185],
    ]);
    // 宽织锦腰带 + 背后太鼓结 + 帯締め金线
    box(torso, pants, 0, 0.09, 0, 0.362, 0.24, 0.282);
    box(torso, pants, 0, 0.11, 0.17, 0.24, 0.22, 0.11);
    box(torso, 0xf2d488, 0, 0.09, 0.23, 0.255, 0.032, 0.02);
    box(torso, 0xf2d488, 0, 0.09, -0.145, 0.355, 0.026, 0.016);
    // 盘发发髻与朱红发簪
    oval(faceGroup, 0x1b1512, 0, 0.145, 0.094, 0.068, 0.065, 0.068, 0, 0, 10);
    oval(headGroup, 0xdc3b32, 0.062, 0.165, 0.088, 0.026, 0.026, 0.026, 0, 0, 8);
    // 独立挂载的传统京都油纸和伞（和傘，含木柄、竹骨与双色伞面，行走时轻微起伏倾摆）
    parasolGroup = group(upper, 0.22, 0.24, -0.1);
    const paraCol = suit === 0xb5383c ? 0xf2e4c4 : 0xc6362c;
    rod(parasolGroup, 0x4e3524, [0, -0.06, 0], [0.02, 0.88, 0.04], 0.012, 0.01, 6);
    rod(parasolGroup, paraCol, [0.02, 0.76, 0.04], [0.02, 0.92, 0.04], 0.56, 0.05, 18);
    rod(parasolGroup, 0x3b281c, [0.02, 0.92, 0.04], [0.02, 0.97, 0.04], 0.044, 0.02, 8);
    bake(parasolGroup);
  }
  // 日本京都府警察高精细节制服（制帽挂头颈组 + 金色帽带/旭日警徽 + 领带胸袋 + 反光斜挂带 + 武装腰带 + 标志性交警白手套）
  let citationPad = null;
  if (isPolice) {
    // 制帽直接挂载在 headGroup 上，行进稳头与转头张望时帽随头动无穿模
    rod(headGroup, 0x19253b, [0, 0.165, 0], [0, 0.238, -0.008], 0.106, 0.128, 18);
    rod(headGroup, 0xf2f4f0, [0, 0.234, -0.008], [0, 0.244, -0.008], 0.126, 0.129, 18);
    rod(headGroup, 0x172236, [0, 0.244, -0.008], [0, 0.264, -0.008], 0.128, 0.118, 18);
    // 亮黑帽檐 + 金色编织帽带 + 闪亮金色旭日章帽徽
    oval(headGroup, 0x14171c, 0, 0.172, -0.095, 0.106, 0.014, 0.088, 0.14, 0, 14);
    rod(headGroup, 0xe8c456, [0, 0.176, -0.004], [0, 0.19, -0.004], 0.109, 0.11, 16);
    disk(headGroup, 0xf2cf62, 0, 0.214, -0.118, 0.028, 0.012, 12);
    // 蓝灰警服衬衫细部：深蓝双肩章、深蓝领带与银领带夹、双胸袋、金色旭日胸徽、背字与反光安全斜挂带
    for (let d of [-1, 1]) {
      box(torso, 0x1b273d, d * 0.145, 0.448, 0, 0.105, 0.024, 0.068, 0, 0, -d * 0.16);
      box(torso, 0xe8c55c, d * 0.11, 0.462, 0, 0.018, 0.012, 0.018);
      box(torso, 0x5c7ea0, d * 0.082, 0.312, -0.112, 0.086, 0.088, 0.022);
      box(torso, 0x1e2c44, d * 0.082, 0.348, -0.116, 0.088, 0.018, 0.024);
    }
    box(torso, 0x182338, 0, 0.295, -0.118, 0.032, 0.28, 0.018);
    box(torso, silver, 0, 0.28, -0.128, 0.034, 0.01, 0.008);
    // 左胸金色警察章 + 高能见度黄白反光斜挂带 + 白色警用武装腰带/银扣/警棍套
    disk(torso, 0xf0cc5c, 0.084, 0.378, -0.125, 0.024, 0.01, 12);
    path(
      torso,
      0xf4ef78,
      [
        [-0.145, 0.45, -0.04],
        [-0.04, 0.24, -0.128],
        [0.14, 0.02, -0.105],
      ],
      0.017,
      10,
      6,
    );
    path(
      torso,
      0xf4ef78,
      [
        [-0.145, 0.45, 0.04],
        [-0.02, 0.24, 0.126],
        [0.14, 0.02, 0.105],
      ],
      0.017,
      10,
      6,
    );
    box(torso, 0xf2f3ee, 0, -0.018, 0, 0.345, 0.056, 0.248);
    box(torso, silver, 0, -0.018, -0.128, 0.056, 0.048, 0.018);
    box(torso, 0x1c2026, -0.175, -0.035, 0.02, 0.045, 0.12, 0.075);
    box(torso, 0x1c2026, 0.175, -0.065, 0.03, 0.04, 0.22, 0.045);
    plane(torso, label('京 都 府 警', '#1b2840', '#ffffff', 192, 64, 34, 'sans-serif'), 0, 0.33, 0.128, 0.23, 0.076);
  }
  bake(torso);
  headGroup.remove(faceGroup);bake(headGroup);bake(faceGroup);headGroup.add(faceGroup);
  if (!isPolice && !rider) sceneDetails.person(root,torso,faceGroup,hair,style,isKimono,demo);
  for (let d of [-1, 1]) {
    let hip = group(pelvis, d * 0.091, -0.014, 0),
      femur = group(hip),
      knee = group(hip, 0, -0.426, 0),
      shin = group(knee),
      foot = group(knee, 0, -0.425, 0);
    const legCol = isKimono ? suit : pants;
    rod(femur, legCol, [0, 0.018, 0], [0, -0.427, 0], isKimono ? 0.072 : 0.09, isKimono ? 0.052 : 0.061);
    oval(femur, legCol, 0, -0.42, 0, isKimono ? 0.052 : 0.061, 0.065, isKimono ? 0.052 : 0.063);
    bake(femur);
    rod(shin, isKimono ? 0xf5f2e8 : pants, [0, 0, 0], [0, -0.399, 0], isKimono ? 0.046 : 0.061, isKimono ? 0.036 : 0.045);
    rod(shin, isKimono ? 0xf5f2e8 : isPolice ? 0x14171d : skin, [0, -0.396, 0], [0, -0.44, 0], 0.034);
    bake(shin);
    // 和服配白足袋+草履，警官配亮黑皮鞋，现代行人配鞋面与深色鞋底
    oval(
      foot,
      isKimono ? 0xf6f3ea : isPolice ? 0x16191f : style % 2 ? 0xc4b29a : 0x352e2b,
      0,
      -0.022,
      -0.049,
      0.056,
      0.048,
      0.132,
    );
    oval(foot, isKimono ? 0x6f4a2e : 0x121418, 0, -0.054, -0.051, 0.058, 0.018, 0.136);
    bake(foot);
    let shoulder = group(upper, d * 0.179, 0.383, 0),
      arm = group(shoulder),
      elbow = group(shoulder, 0, -0.292, 0);
    oval(arm, suit, 0, 0, 0, 0.068, 0.065, 0.071);
    rod(arm, suit, [0, 0, 0], [0, isKimono ? -0.26 : isPolice ? -0.29 : -0.167, 0], isKimono ? 0.088 : 0.069, isKimono ? 0.076 : 0.055);
    if (isKimono) {
      // 和服垂袖（袂）轮廓
      box(arm, suit, 0, -0.18, 0.045, 0.095, 0.28, 0.14);
    } else if (!isPolice) {
      rod(arm, skin, [0, -0.151, 0], [0, -0.293, 0], 0.044, 0.038);
    }
    // 警官长袖衬衫 + 标志性日本交警白手套
    rod(elbow, isPolice ? suit : skin, [0, 0.012, 0], [0, isPolice ? -0.21 : -0.239, 0], isPolice ? 0.045 : 0.038, isPolice ? 0.036 : 0.027);
    if (isPolice) {
      rod(elbow, 0xf7f7f2, [0, -0.205, 0], [0, -0.248, 0], 0.036, 0.032, 8);
      oval(elbow, 0xf7f7f2, 0, -0.272, 0, 0.034, 0.058, 0.04);
    } else {
      oval(elbow, skin, 0, -0.27, 0, 0.032, 0.058, 0.038);
    }
    if ((style === 1 || (isKimono && d < 0)) && d < 0) {
      path(
        elbow,
        isKimono ? 0xb53c34 : 0x886b48,
        [
          [-0.044, -0.394, 0],
          [0, -0.259, 0],
          [0.055, -0.39, 0],
        ],
        0.012,
        9,
      );
      box(elbow, isKimono ? 0xd99b52 : 0xb4814b, 0, -0.468, 0, 0.13, 0.165, 0.22);
    }
    bake(arm);
    bake(elbow);
    if (isPolice && d < 0) {
      citationPad = group(elbow, 0.02, -0.28, -0.06);
      box(citationPad, 0x1e2c44, 0, 0, 0, 0.16, 0.22, 0.018, 0, -0.75);
      box(citationPad, 0xfff0b2, 0, 0.008, -0.012, 0.135, 0.18, 0.006, 0, -0.75);
      bake(citationPad);
      citationPad.visible = false;
    }
    limbs.push({ d, hip, knee, foot, shoulder, elbow });
  }
  let walk = (phase, motion = 1) => {
    // 真实仿生步行运动学：重心双峰起伏 + 左右移胯 + 肩胯反向扭转 + 稳头微倾 + 足跟着地/蹬地踝关节滚动
    const m = sat(motion, 0, 1);
    const stepLength = isKimono ? 0.34 : demo ? 0.54 : 0.56;
    const bounce = (isKimono ? 0.024 : 0.042) * m * (isPolice||rider||demo?1:[.86,.94,1.04,1.13,.91][style%5]);
    let b = 0.924 - bounce * pow(cos(phase), 2);
    pelvis.position.y = b;
    // 支撑腿侧重心微移与骨盆轻微倾斜
    pelvis.position.x = (isKimono ? 0.014 : 0.024) * m * sin(phase);
    pelvis.rotation.z = (isKimono ? 0.018 : 0.032) * m * sin(phase);
    pelvis.rotation.y = -(isKimono ? 0.045 : 0.075) * m * cos(phase);
    // 上身微前倾 + 与骨盆反向自然扭肩
    upper.rotation.y = (isKimono ? 0.075 : 0.145) * m * cos(phase);
    upper.rotation.z = -(isKimono ? 0.012 : 0.024) * m * sin(phase);
    upper.rotation.x = -(isKimono ? 0.022 : 0.055) * m;
    // 头部反补偿保持视线平稳
    headGroup.rotation.y = -upper.rotation.y * 0.55;
    headGroup.rotation.x = (isKimono ? 0.015 : 0.038) * m;
    if (parasolGroup) {
      parasolGroup.rotation.z = -0.04 + 0.035 * m * sin(phase);
      parasolGroup.rotation.x = 0.03 + 0.025 * m * cos(phase * 2);
    }
    for (let l of limbs) {
      let t = phase + (l.d < 0 ? PI : 0),
        cycle = (((t % tau) + tau) % tau) / PI,
        inStance = cycle < 1,
        reach = inStance ? 0.5 - cycle : ease(cycle - 1) - 0.5,
        stride = stepLength * reach * m,
        lift = (isKimono ? 0.055 : 0.105) * pow(max(0, -sin(t)), 1.35) * m;
      // 两关节逆向运动学（IK）将支撑脚精准贴合路面
      let dy = b - 0.014 - 0.073 - lift,
        dist = min(0.851, Math.hypot(stride, dy)),
        k = 2 * Math.acos(sat(dist / 0.851));
      l.hip.rotation.x = Math.atan2(stride, dy) + k / 2;
      l.knee.rotation.x = -k;
      // 真实踝关节滚动：迈出着地前脚尖微翘（heel-strike），后蹬离地时脚尖压下（toe-off）
      let ankleRoll = 0;
      if (!inStance) {
        const sw = cycle - 1; // 0 -> 1 摆动期
        ankleRoll = sw < 0.35 ? -0.34 * sin((sw / 0.35) * PI) : 0.24 * sin(((sw - 0.35) / 0.65) * PI);
      } else if (cycle > 0.78) {
        ankleRoll = -0.22 * ((cycle - 0.78) / 0.22);
      }
      l.foot.rotation.x = k - l.hip.rotation.x + ankleRoll * m * (isKimono ? 0.6 : 1);
      // 手臂自然前后摆动（和服右臂端持油纸伞柄，左臂优雅轻摆）
      if (isKimono && l.d > 0) {
        l.shoulder.rotation.x = 0.42 + 0.06 * m * cos(t);
        l.shoulder.rotation.z = 0.14;
        l.elbow.rotation.x = 0.92 + 0.05 * m * sin(t);
      } else {
        const armAmp = isKimono ? 0.2 : 0.48*(isPolice||rider||demo?1:[.91,1.07,.85,1.10,.94][style%5]);
        const swing = -m * armAmp * cos(demo ? t-.13 : t);
        l.shoulder.rotation.x = swing;
        l.shoulder.rotation.z = l.d * (isKimono ? 0.075 : 0.105);
        // 向前摆臂时肘部弯曲更明显，向后摆臂时自然舒展
        l.elbow.rotation.x = 0.14 + m * (0.28 + 0.24 * max(0, swing / max(0.01, armAmp)));
      }
    }
  };
  let enforce = (t) => {
    // 警官车前执法动画：站稳略前倾、左手托举黄白违停单据夹板、右手白手套抬手示意停驶并记录车牌
    walk(0, 0);
    if (citationPad) citationPad.visible = true;
    upper.rotation.x = -0.05 - 0.025 * sin(t * 2.4);
    upper.rotation.y = 0.09 * sin(t * 1.4);
    headGroup.rotation.y = -0.14 * sin(t * 1.6);
    headGroup.rotation.x = 0.12 + 0.08 * sin(t * 2.2);
    for (let l of limbs) {
      if (l.d < 0) {
        l.shoulder.rotation.x = 0.72;
        l.shoulder.rotation.z = -0.18;
        l.elbow.rotation.x = 1.02;
      } else {
        // 前 1.4 秒抬右手示意停驶/敬礼，之后在夹板上记录违停单据
        if (t < 1.45) {
          l.shoulder.rotation.x = 1.18 + 0.12 * sin(t * 5.2);
          l.shoulder.rotation.z = 0.24;
          l.elbow.rotation.x = 0.78 + 0.1 * sin(t * 5.2);
        } else {
          l.shoulder.rotation.x = 0.68 + 0.08 * sin(t * 8.5);
          l.shoulder.rotation.z = -0.26;
          l.elbow.rotation.x = 1.14 + 0.12 * cos(t * 8.5);
        }
      }
    }
  };
  let walkWrap = (phase, motion = 1) => {
    if (citationPad) citationPad.visible = false;
    walk(phase, motion);
  };
  walkWrap(0, 0);
  const person={ root, pelvis, upper, head: headGroup, face:faceGroup, limbs, walk: walkWrap, enforce, citationPad, style, isPolice, demo };
  peopleArt.register(person);
  return person;
}
const walkers = [
  [0xb5383c, 0xe8c36e, 4, 1, 0],
  [0x4a677e, 0x43454a, 0, -1, 1.18],
  [0xd3a06e, 0x373d46, 3, 1, 2.52],
  [0x5e4d80, 0xe3b868, 4, -1, 3.35],
].map(([shirt, bottom, style, d, delay], i) => {
  let person = dressMan(scene, shirt, bottom, style);
  person.root.scale.setScalar([0.984, 1.073, 1.015, 1.062][i]);
  person.root.rotation.y = (-d * PI) / 2;
  shadow(person.root, 0, 0, 0.81, 0.64, 0.032);
  return { person, d, delay, z: -222.44 - i * 0.73, isKimono: style === 4 };
});
const bikeList = [];
function bicycle(s, dir, x, alley=false) {
  let b = group(scene, x, 0.166, -s, dir > 0 ? 0 : PI),
    man = dressMan(b, dir > 0 ? 0xede0c6 : 0x3d6076, 0x333a40, dir > 0 ? 3 : 2, true);
  man.pelvis.position.set(0, 0.995, 0.109);
  man.upper.rotation.x = -0.432;
  let frame = group(b), rolling=[];
  for (let z of [-0.569, 0.569]) {
    const wheel=group(b,0,.332,z);rolling.push(wheel);
    ring(wheel, 0x262627, 0, 0, 0, 0.313, 0.021, 0, PI / 2, 28);
    ring(wheel, silver, 0, 0, 0, 0.284, 0.009, 0, PI / 2, 28);
    for (let i = 0; i < 12; i++)
      rod(
        wheel,
        0xa5937a,
        [0, 0, 0],
        [0, 0.29 * cos((i * PI) / 6), 0.29 * sin((i * PI) / 6)],
        0.005,
        0.005,
        4,
      );
    bake(wheel);
  }
  let pts = [
    [0, 0.33, 0.569],
    [0, 0.431, 0.041],
    [0, 0.817, 0.155],
    [0, 0.33, 0.569],
    [0, 0.431, 0.041],
    [0, 0.778, -0.419],
    [0, 0.817, 0.155],
  ];
  for (let i = 1; i < pts.length; i++) rod(frame, 0x696862, pts[i - 1], pts[i], 0.022);
  rod(frame, 0x56595b, [0, 0.33, -0.569], [0, 1, -0.386], 0.024);
  rod(frame, black, [-0.287, 1, -0.386], [0.287, 1, -0.386], 0.021);
  box(frame, black, 0, 0.865, 0.137, 0.18, 0.06, 0.245);
  shadow(frame, 0, 0, 0.59, 1.67, 0.015);
  bake(frame);
  let posS = s,
    curX = x,
    curSpeed = 3.77,
    pedalPhase = 0,
    lastT = null;
  const rec={root:b,alley,speed:0,yielding:false};bikeList.push(rec);
  let alleyD=s,alleyDir=dir,turnT=0,alleyOffset=0;
  return (t) => {
    if(alley){
      const reset=lastT===null||t<lastT,dt=reset||t-lastT>.5?0:max(0,t-lastT);
      lastT=t;if(reset){alleyD=s;alleyDir=dir;curSpeed=0;turnT=0;alleyOffset=0;}
      // Quiet east-Higashiyama lane: follow the actual curved pavement,
      // stay near the edge, brake for a car ahead instead of clipping.
      // Yield smoothly to the existing sidewalk/shoulder, from either
      // direction. Do not stop a bicycle in the reverse driver's lane.
      const at=d=>centerS(d)+x*(roadSpan(d)-.49+alleyOffset);
      const q={x:-alleyD,s:at(alleyD)};
      const ahead=-(state.x-q.x)*alleyDir;
      const near=Math.abs(state.s-q.s)<4.9;
      const close=near&&abs(state.x-q.x)<23;
      alleyOffset=toward(alleyOffset,close?1.05:0,dt*.95);
      let target=close?1.12:2.65;
      // R26 real junction replaces the former right-hand footway.
      // Keep the same moving bicycle on the adjacent intact lane, never
      // put it on the new junction crossing.
      const remaining=alleyDir>0?285-alleyD:215-alleyD;
      target=min(target,sqrt(max(0,abs(remaining))*2.0));
      if(abs(remaining)<.08&&curSpeed<.25){turnT+=dt;target=0;if(turnT>=1.4){alleyDir*=-1;turnT=0;}}
      curSpeed=toward(curSpeed,target,dt*(target<curSpeed?4.6:1.4));
      const next=sat(alleyD+alleyDir*curSpeed*dt/Math.hypot(1,slope(alleyD)),215,285);
      const delta=Math.hypot(next-alleyD,at(next)-at(alleyD));
      alleyD=next;
      b.position.set(-alleyD,gradeY(alleyD)+.035,-at(alleyD));
      const yaw=bearing(alleyD)+(alleyDir<0?PI:0);
      const targetYaw=yaw+(alleyDir>0?-1:1)*PI*ease(turnT/1.4);
      b.rotation.y+=angleDiff(targetYaw,b.rotation.y)*min(1,dt*4.5);
      if(reset)b.rotation.y=yaw;
      b.visible=Math.hypot(b.position.x-state.x,b.position.z+state.s)<56;
      rec.speed=curSpeed;rec.yielding=close;rec.d=alleyD;
      pedalPhase+=delta*1.32;
      for(const wheel of rolling)wheel.rotation.x-=delta/.313;
      for(const l of man.limbs){
        l.shoulder.rotation.x=1.02;l.elbow.rotation.x=.14;
        let q=pedalPhase+PI*(l.d<0),px=.11+.15*sin(q),py=.59+.155*cos(q),ang=Math.acos(sat(Math.hypot(px,py)/.851));
        l.hip.rotation.x=Math.atan2(px,py)+ang;l.knee.rotation.x=-2*ang;l.foot.rotation.x=ang-Math.atan2(px,py);
      }
      return;
    }
    if (lastT === null || t < lastT || t - lastT > 1) {
      posS = (((s + dir * t * 3.77) % 198) + 198) % 198;
      curX = x;
      curSpeed = 3.77;
      lastT = t;
    }
    const dt = min(0.2, max(0, t - lastT));
    lastT = t;
    let targetX = x;
    let targetSpeed = 3.77;
    // 在鸭川河畔停车区（s < 32）主动绕开 1 号车位（x=-6.12, s=13）和静态停放车辆（x=-10.99, s=4.73）
    if (x < 0 && posS < 32) {
      if (posS > 6.5 && posS < 22.5) targetX = -8.45;
      else if (posS <= 6.5) targetX = -7.25;
      else targetX = mix(-8.45, x, ease((posS - 22.5) / 8.5));
    }
    // 感知玩家车辆（停靠或行驶中），主动向安全一侧横向绕行并减速让行
    if (typeof state !== 'undefined' && state) {
      const ahead = dir * (state.s - posS);
      const lat = curX - state.x;
      const dist = Math.hypot(lat, state.s - posS);
      if (ahead > -3.4 && ahead < 13.5 && abs(targetX - state.x) < 2.75) {
        if (x < 0 && posS < 32) {
          // 停车场开阔区内向车体远离的一侧大幅绕开，同时避开静态停放车
          let altLeft = max(-14.2, state.x - 2.65);
          let altRight = min(-4.35, state.x + 2.65);
          if (posS < 7.5 && altLeft < -8.2) targetX = altRight;
          else targetX = state.x > -8.6 ? altLeft : altRight;
        } else {
          targetX = x < 0 ? -6.52 : 6.52;
        }
        if (dist < 7.5 && ahead > -1.2) targetSpeed = 1.65;
        if (dist < 3.6 && abs(lat) < 1.85 && ahead > -0.6) targetSpeed = 0;
      }
    }
    curSpeed = toward(curSpeed, targetSpeed, dt * (targetSpeed < curSpeed ? 5.2 : 2.6));
    const prevX = curX;
    curX = toward(curX, targetX, dt * 3.2);
    posS = (((posS + dir * curSpeed * dt) % 198) + 198) % 198;
    // 强制绕离玩家与警车车身包围盒，并严锁在步道安全宽内绝不穿桥栏或墙体
    if (typeof state !== 'undefined' && state) {
      const out = pushOutOfCar(curX, posS, state, 1.54, 3.18);
      if (out.pushed) {
        curX = out.x;
        posS = ((out.s % 198) + 198) % 198;
        curSpeed = min(curSpeed, 0.6);
      }
    }
    if (typeof impoundScene !== 'undefined' && impoundScene.active && impoundCar?.root?.visible) {
      const outP = pushOutOfCar(curX, posS, impoundScene, 1.5, 3.05);
      if (outP.pushed) {
        curX = outP.x;
        curSpeed = min(curSpeed, 0.6);
      }
    }
    if (posS >= 28) {
      curX = x < 0 ? sat(curX, -6.65, -5.18) : sat(curX, 5.18, 6.65);
    } else if (x < 0) {
      curX = sat(curX, -14.1, -4.6);
    }
    const vx = dt > 0.0001 ? (curX - prevX) / dt : 0;
    const steerYaw = sat(Math.atan2(-vx, max(1.6, curSpeed)) * dir, -0.45, 0.45);
    b.position.x = curX;
    b.position.z = -posS;
    b.position.y = 0.018 + 0.148 * ease((posS - 26.2) / 1.2);
    b.rotation.y = (dir > 0 ? 0 : PI) + steerYaw;
    b.visible = Math.abs(b.position.z + state.s) < 56;
    pedalPhase += dt * (curSpeed * 1.32);
    for(const wheel of rolling)wheel.rotation.x-=curSpeed*dt/.313;
    rec.speed=curSpeed;rec.yielding=targetSpeed<.1;
    for (let l of man.limbs) {
      l.shoulder.rotation.x = 1.02;
      l.elbow.rotation.x = 0.14;
      let q = pedalPhase + PI * (l.d < 0);
      let px = 0.11 + 0.15 * sin(q),
        py = 0.59 + 0.155 * cos(q),
        ang = Math.acos(sat(Math.hypot(px, py) / 0.851));
      l.hip.rotation.x = Math.atan2(px, py) + ang;
      l.knee.rotation.x = -2 * ang;
      l.foot.rotation.x = ang - Math.atan2(px, py);
    }
  };
}
const bikes = [bicycle(18, 1, -6.09), bicycle(108, -1, 6.37), bicycle(158, -1, -6.91)];
let alleyBikeR23=null;
function updateAlleyBikeR23(t){
  if(!alleyBikeR23&&state.x<-105&&state.x>-275&&(!globalThis.kyotoBoot||startupR20.allowed))alleyBikeR23=bicycle(245,-1,1,true);
  if(alleyBikeR23)alleyBikeR23(t);
}
const idlePeople = [];
const kimonoPalettes = [
  [0xb5383c, 0xe8c36e],
  [0x5e4d80, 0xf0d592],
  [0x366457, 0xd96b52],
  [0x2b4a6f, 0xe6bf6e],
];
// 祇园商店街两侧人行道游人：部分自然漫步逛店、部分驻足看橱窗（真实步距锁步，绝不脚滑）
for (let i = 0; i < 7; i++) {
  const isKimono = i % 2 === 0;
  const [topC, botC] = isKimono
    ? kimonoPalettes[(i / 2) % kimonoPalettes.length]
    : [pick([0x916948, 0xd7d4b4, 0xf5efcd, 0x698794]), 0x303739];
  let m = dressMan(scene, topC, botC, isKimono ? 4 : i % 4, false, true);
  // High detail uses independent rigged and textured assets.
  const side = i % 2 ? 1 : -1;
  const x0 = side * 6.48;
  const s0 = 168 + i * 7.2;
  m.root.position.set(x0, 0.162, -s0);
  m.root.rotation.y = side > 0 ? -0.22 : PI;
  shadow(m.root, 0, 0, 0.76, 0.6, 0.025);
  idlePeople.push({
    m,
    x0,
    s0,
    side,
    stroll: i % 2 === 0 || i === 3,
    isKimono,
    span: 7.5 + (i % 3) * 2.5,
    spd: isKimono ? 0.11 : 0.14,
    ph0: i * 1.37,
    lastS: s0,
    walkPhase: i * 1.1,
    lastT: null,
  });
  gionPilot.registerActor(idlePeople[idlePeople.length-1],i);
}
// 四条大桥两侧花岗岩步道上撑和伞漫步的和服游人（修正正面朝向 + 按实际步距锁步不脚滑）
const bridgeStrollers = [
  { m: dressMan(scene, 0xb5383c, 0xe8c36e, 4), x: -6.25, s0: 68, dir: 1, span: 28, lastS: 68, walkPhase: 0, lastT: null },
  { m: dressMan(scene, 0x5c4c7e, 0xf0d48a, 4), x: 6.28, s0: 112, dir: -1, span: 30, lastS: 112, walkPhase: 2.1, lastT: null },
];
for (let bs of bridgeStrollers) {
  bs.m.root.scale.setScalar(0.99);
  shadow(bs.m.root, 0, 0, 0.78, 0.62, 0.032);
}
// 鸭川两岸堤岸步道真实关节散步人（替代原静态积木人，按位移锁步自然步行）
const riverBankStrollers = [
  { m: dressMan(scene, 0xe8dec6, 0x353c45, 1), x0: -32, z0: -36.8, dir: 1, span: 22, lastX: -32, walkPhase: 0.4, lastT: null },
  { m: dressMan(scene, 0x5d7c8a, 0x30363e, 2), x0: 22, z0: -36.9, dir: -1, span: 22, lastX: 22, walkPhase: 1.8, lastT: null },
  { m: dressMan(scene, 0xc77d64, 0x373c44, 3), x0: -26, z0: -147.2, dir: 1, span: 22, lastX: -26, walkPhase: 3.1, lastT: null },
  { m: dressMan(scene, 0x59735a, 0x2e353d, 0), x0: 18, z0: -147.1, dir: -1, span: 22, lastX: 18, walkPhase: 4.5, lastT: null },
];
for (let rb of riverBankStrollers) {
  shadow(rb.m.root, 0, 0, 0.76, 0.6, 0.025);
}
// 统一车身朝向包围盒判定与绕行推离（彻底杜绝斑马线/路边/停车场/斜停等特殊停车场景行人穿车）
function carLocalOffset(px, ps, car) {
  const dx = px - car.x,
    ds = ps - car.s,
    ca = cos(car.a),
    sa = sin(car.a);
  return {
    fwd: ds * ca - dx * sa,
    lat: dx * ca + ds * sa,
  };
}
function pushOutOfCar(px, ps, car, halfW = 1.48, halfL = 3.08) {
  if (!car || !Number.isFinite(car.x) || !Number.isFinite(car.s)) return { x: px, s: ps, pushed: false };
  const { fwd, lat } = carLocalOffset(px, ps, car);
  if (abs(lat) >= halfW || abs(fwd) >= halfL) return { x: px, s: ps, pushed: false };
  const dLat = halfW - abs(lat);
  const dFwd = halfL - abs(fwd);
  let nLat = lat,
    nFwd = fwd;
  if (dLat < dFwd) nLat = (lat >= 0 ? 1 : -1) * halfW;
  else nFwd = (fwd >= 0 ? 1 : -1) * halfL;
  const ca = cos(car.a),
    sa = sin(car.a);
  return {
    x: car.x + nLat * ca - nFwd * sa,
    s: car.s + nFwd * ca + nLat * sa,
    pushed: true,
  };
}
// R63: previously player-buffer overlap teleported legacy people forward
// before physical collision. Preserve the visible previous pose until
// actual movement/clearance; do not apply this to NPC vehicles or spawn.
function r63WalkerAvoid(px,ps,car,root,halfW,halfL){
 const out=pushOutOfCar(px,ps,car,halfW,halfL);
 if(!out.pushed||car!==state||!root?.visible)return out;
 const q=root.position;
 if(Math.hypot(q.x-px,-q.z-ps)>3.0)return out;
 return {x:q.x,s:-q.z,pushed:true};
}
function updateCrosswalkWalker(w, elapsed, t, cycle, clock = 0, allowStart=true) {
  const { person, d, delay, z } = w;
  const baseS = -z;
  const reset = w.lastT === undefined || elapsed < w.lastT;
  const dt = reset || elapsed-w.lastT>.5 ? 0 : elapsed-w.lastT;
  w.lastT=elapsed;
  if(reset||w.wx===undefined){
    w.side=-d;w.wx=w.side*5.82;w.ws=baseS;w.walkPhase=0;
    w.crossing=false;w.lastCrossCycle=-1;w.curbX=w.wx;w.curbS=w.ws;
  }
  // Green opens at 6s; start only in the first four seconds, then
  // keep walking to the far curb even if the pedestrian lamp turns red.
  // A blocked walker must never reverse in mid-road at the next cycle.
  if(allowStart&&!w.crossing&&clock>=0&&t>=6+delay&&t<10.15&&w.lastCrossCycle!==cycle
      &&w.wx*w.side>=5.10&&abs(w.ws-baseS)<1.0){
    w.crossing=true;w.lastCrossCycle=cycle;
  }
  const dx=-w.side;
  let goalX=w.crossing?dx*5.82:(w.curbX??w.side*5.82),goalS=w.crossing?baseS:(w.curbS??baseS);
  // A waiting pedestrian stays behind the curb, looks for traffic, and
  // does not enter the road while red. Completed walkers queue at the
  // opposite curb for the next green rather than teleporting.
  let halted = false;
  let faceCar = null;
  const blockers = [];
  if (typeof state !== 'undefined' && state) blockers.push(state);
  if (typeof ai !== 'undefined' && ai && !ai.gone) blockers.push(ai);
  if(typeof extraTraffic!=='undefined')for(const c of extraTraffic)if(!c.pending)blockers.push(c);
  if(typeof loopR26!=='undefined')for(const c of loopR26.trafficCars())if(!c.pending)blockers.push(c);
  if(typeof state!=='undefined'&&!state.passPending)blockers.push({x:2.15,s:passingS(state),a:PI,v:state.passSpeed??8.62});
  if (typeof impoundScene !== 'undefined' && impoundScene.active && impoundCar?.root?.visible)
    blockers.push(impoundScene);
  const support=window.r40SupportPolicePose?.();if(support)blockers.push(support);
  for (let car of blockers) {
    const loc = carLocalOffset(w.wx, w.ws, car);
    const carNearCross = abs(car.s - w.ws) < 3.7 && abs(car.x) < 5.5;
    if (!carNearCross) continue;
    const moving = abs(car.v || 0) > 0.45;
    if (moving && abs(loc.lat) < 2.7 && abs(loc.fwd) < ((car.mesh?.halfL??2.45)+2.0) && (abs(w.wx)<5.1||w.crossing&&abs(w.wx-car.x)<3.1)) {
      halted = true;
      faceCar = car;
      break;
    }
    if (w.crossing && !moving && (abs(w.wx - car.x) < 3.55 || abs(goalX - car.x) < 2.6)) {
      const ca = abs(cos(car.a)),
        sa = abs(sin(car.a));
      const extS = 3.25 * ca + 1.55 * sa + 0.55;
      const rearS = car.s - extS;
      const frontS = car.s + extS;
      const pickS =
        rearS < 216.2
          ? frontS
          : frontS > 229.6
            ? rearS
            : abs(baseS - rearS) <= abs(baseS - frontS)
              ? rearS
              : frontS;
      const nearSpan = 1 - sat((abs(w.wx - car.x) - 1.45) / 1.9, 0, 1);
      if (nearSpan > 0.02) goalS = mix(baseS, pickS, nearSpan);
    }
  }
  const prevX = w.wx,
    prevS = w.ws;
  if (!halted && dt > 0) {
    const maxStep = (w.isKimono ? 1.15 : 1.58) * dt;
    const vx = goalX - w.wx,
      vs = goalS - w.ws,
      rem = Math.hypot(vx, vs);
    if (rem > 0.005) {
      const step = min(rem, maxStep);
      w.wx += (vx / rem) * step;
      w.ws += (vs / rem) * step;
    }
  }
  for (let car of blockers) {
    const out = pushOutOfCar(w.wx,w.ws,car,(car.mesh?.halfW??1.0)+.48,(car.mesh?.halfL??2.45)+.61);
    if (out.pushed) {
      if(car===state){
        // Do not teleport a visible walker ahead of an approaching player.
        // If the walker is trying to step into an occupied car envelope,
        // wait at the real previous position. An approaching car meets that
        // same visible body in the next physics step.
        w.wx=prevX;w.ws=prevS;
      }else{w.wx=out.x;w.ws=out.s;}
    }
  }

  // 严控 X 坐标绝不越入商铺墙体或桥栏外侧
  w.wx = sat(w.wx, -6.48, 6.48);
  // Crosswalk pedestrians previously bypassed the same fixture sweep
  // used by sidewalk crowds. Car avoidance could push them into a pole.
  const py=.018+.151*ease((abs(w.wx)-4.64)/.36);
  const clear=r45Solid.safeWalker(w.wx,py,-w.ws,prevX,-prevS,.32,{x:prevX,z:-prevS});
  if(clear){w.wx=clear.x;w.ws=-clear.z;}
  else{w.wx=prevX;w.ws=prevS;}
  // R73: the sidewalk begins at x=4.74. Once the walker has
  // physically reached the far curb with full body clearance, crossing
  // is complete. Requiring the exact 5.82 target behind a signpost
  // caused endless 5.16↔5.37 oscillation and phantom crossing holds.
  if(w.crossing&&w.wx*dx>=5.10){
   w.crossing=false;w.side=dx;w.curbX=w.wx;w.curbS=w.ws;
  }
  const mvX = w.wx - prevX,
    mvS = w.ws - prevS,
    mvDist = Math.hypot(mvX, mvS);
  const spd = dt > 0.001 ? mvDist / dt : 0;
  const strideLen = (w.isKimono ? 0.72 : 1.1) * (person.root.scale?.x || 1);
  w.walkPhase += (mvDist * tau) / strideLen;
  person.root.visible = !!clear && Math.hypot(state.x - w.wx, state.s - w.ws) < 54;
  person.root.position.set(w.wx, 0.018 + 0.151 * ease((abs(w.wx) - 4.64) / 0.36), -w.ws);
  if (halted && faceCar) {
    const yaw=Math.atan2(-(faceCar.x-w.wx),faceCar.s-w.ws);
    person.root.rotation.y+=angleDiff(yaw,person.root.rotation.y)*min(1,dt*4.2);
    person.walk(w.walkPhase, 0);
  } else if (mvDist > 0.0015) {
    const yaw=Math.atan2(-mvX,mvS);
    person.root.rotation.y+=angleDiff(yaw,person.root.rotation.y)*min(1,dt*6);
    person.walk(w.walkPhase, sat(spd / 0.85, 0, 1));
  } else {
    const yaw=(w.side*PI)/2;
    if(reset)person.root.rotation.y=yaw;else person.root.rotation.y+=angleDiff(yaw,person.root.rotation.y)*min(1,dt*3.2);
    person.walk(w.walkPhase, 0);
    if (person.head) person.head.rotation.y = 0.34 * sin(elapsed * 0.65 + delay);
  }
  // R94: real crosswalk timings and paths remain under the original
  // scheduler; a siren/nearby impact adds a defensive body gesture,
  // not a teleport or artificial disappearance from the physics roster.
  if(person.root.visible&&crowdMotionR10.threatened(w.wx,person.root.position.y,-w.ws)){
    const m=person,weight=w.crossing?.35:.76;
    m.upper.rotation.x-=.075*weight;
    for(const l of m.limbs){l.elbow.rotation.x+=.55*weight;l.shoulder.rotation.x+=.34*weight;}
  }
}
const signalState = { phase: 0, crossPhase:2, walk: false, time: 0, cycle: 0, priority:false };
// This is a game-only intersection scheduler. Emergency vehicles are
// independent of the ordinary red light; actual scene occupancy still matters.
function r57PriorityUnits(){return typeof r35Enforcement==='undefined'?[]:r35Enforcement.priorityUnits();}
// R99: ordinary game traffic keeps its own lanes/paths. It reacts only to
// nearby moving, dispatched scene cars, not to a wanted flag or an unrelated
// parked patrol. A small outward lane offset leaves room without inventing
// shoulder geometry; slow rather than block when that offset is impossible.
const r99CivilianTraffic=(()=>{
 const stats={alerts:0,resumed:0,pullSteps:0,maxPull:0,rejectedPulls:0,addedCars:0};
 let owner=null,stamp=-1,units=[];
 function nearby(p){
  if(owner!==p){owner=p;stamp=-1;units=[];Object.assign(stats,{alerts:0,resumed:0,pullSteps:0,maxPull:0,rejectedPulls:0,addedCars:0});}
  if(stamp!==p.time){stamp=p.time;units=r57PriorityUnits();}
  return units;
 }
 function intent(p,c,dt,room=0){
  const prev=c.r99Pull||0;
  const local=nearby(p);let alert=false;
  for(const u of local){
   const dx=u.x-c.x,ds=u.s-c.s,d2=dx*dx+ds*ds;
   if(d2>32*32||abs(u.v||0)<.5||abs(gradeY(-u.x)-gradeY(-c.x))>1.25)continue;
   const f=ds*cos(c.a)-dx*sin(c.a),l=dx*cos(c.a)+ds*sin(c.a);
   const heading=cos(angleDiff(u.a,c.a));
   // Fictional NPC proximity response. No panic lane changes at crossings.
   if(abs(l)<5.0&&(heading>.45&&f<4&&f>-32||heading<-.45&&f>0&&f<24||d2<12*12&&abs(heading)<.7)){alert=true;break;}
  }
  if(alert)c.r99Until=p.time+.65;
  else if(local.length&&p.time<(c.r99Until??-1))alert=true;
  if(alert&&!c.r99Yielding)stats.alerts++;
  if(!alert&&c.r99Yielding)stats.resumed++;
  c.r99Yielding=alert;
  const target=alert?room:0, pull=toward(prev,target,dt*(alert?.56:.42)*min(1,abs(c.v||0)/1.35));
  return {alert,prev,pull,speed:alert?3.65:Infinity};
 }
 function shifted(c,q,pull,dt){
  const n={x:q.x-pull*cos(q.a),s:q.s-pull*sin(q.a),a:q.a,mesh:c.mesh};
  if(!pull&&!(c.r99Pull>0))return n;
  // The body follows the actual offset trajectory; avoid a visually
  // sliding sideways vehicle even if the police are just beside it.
  const dx=n.x-c.x,ds=n.s-c.s;
  if(Math.hypot(dx,ds)>.004){
   const yaw=Math.atan2(-dx,ds);
   n.a+=sat(angleDiff(yaw,n.a),-.16,.16);
  }
  const hw=c.mesh.halfW,hl=c.mesh.halfL;
  for(const l of [-hl,0,hl])for(const w of [-hw,hw])
   if(!roadPointClear(n.x+w*cos(n.a)-l*sin(n.a),n.s+w*sin(n.a)+l*cos(n.a)))return null;
  // Roadside obstacles use the same actual fixture roster and the NPC's
  // own real dimensions, not nominal player dimensions.
  const y=gradeY(-n.x)+garageDepth(-n.x,n.s)+loopR26.deckOffset(n.x,n.s);
  for(const f of r45Solid.near(n.x,n.s,y,hl+1.8)){
   if(f.r){
    const o=carLocalOffset(f.x,f.s,n);
    if(Math.hypot(max(0,abs(o.fwd)-hl),max(0,abs(o.lat)-hw))<f.r+.06)return null;
   }else if(f.w>0&&f.d>0&&carContactDepth(n,{...f,mesh:{halfL:f.d*.5,halfW:f.w*.5}})>-.06)return null;
  }
  return n;
 }
 function pose(c,q,plan,dt){
  if(!plan.pull&&!plan.prev)return {q,pull:0};
  let n=shifted(c,q,plan.pull,dt);
  if(n)return {q:n,pull:plan.pull};
  stats.rejectedPulls++;
  n=shifted(c,q,plan.prev,dt);
  return n?{q:n,pull:plan.prev}:null;
 }
 function commit(c,plan,pull){
  if(pull>0||plan.prev>0){if(abs(pull-plan.prev)>.0001)stats.pullSteps++;stats.maxPull=max(stats.maxPull,pull);}
  c.r99Pull=pull;
 }
 function reset(c){c.r99Pull=0;c.r99Yielding=false;c.r99Until=-1;}
 return {stats,intent,pose,commit,reset,nearby};
})();
function r57APriority(){
 return r57PriorityUnits().some(q=>{
  const dx=-q.x,ds=232-q.s,dist=Math.hypot(dx,ds);
  if(dist<14)return true;
  return dist<34&&(abs(q.v)>.35||dist<23&&crossingBusy())&&ds*cos(q.a)-dx*sin(q.a)>0;
 });
}
function crossingBusy(){return walkers.some(w=>w.crossing&&abs(w.wx)<5.10);}
function setTraffic(elapsed, clock) {
  let t = clock < 0 ? 0 : clock % 42,
    cycle = max(0, Math.floor(clock / 42)),
    phase = clock < 0 || t >= 22 ? 0 : t < 3 ? 1 : 2;
  const priority=r57APriority();
  let crossPhase=t>=4&&t<18?0:t>=18&&t<20?1:2;
  if(priority){phase=2;crossPhase=2;}
  let walk = !priority&&phase === 2 && t >= 6 && t < 18.1;
  for (let item of lights) {
    let a = item.other ? crossPhase : phase;
    item.lamp.material = item.aspect === a ? bulbs[a] : dim;
  }
  for (let item of walkingLamps)
    item.m.color.set(item.walk === walk ? (walk ? 0x37f09c : 0xff4b38) : 0x24302e);
  for (let w of walkers) updateCrosswalkWalker(w, elapsed, t, cycle, clock, !priority);
  for (let m of bikes) m(elapsed);
  updateAlleyBikeR23(elapsed);
  idlePeople.forEach((pItem, i) => {
    const m = pItem.m;
    const vis = Math.hypot(pItem.x0 - state.x, pItem.s0 - state.s) < 48;
    m.root.visible = vis;
    if (!vis) return;
    const detailed = qualityMode === 'high' && Math.abs(pItem.s0-state.s)<30;
    if (pItem.detailed !== detailed) {
      pItem.detailed = detailed;
      const height = [.95,1.04,.99,1.07,1.02,.98,.94][i];
      m.root.scale.set(detailed ? .93+.045*(i%4) : 1, detailed ? height : 1, 1);
      m.root.traverse(o=>{ if (o.isMesh && !o.material.transparent) o.castShadow = detailed; });
      if (context) renderer.shadowMap.needsUpdate = true;
    }
    let curX = pItem.x0,
      curS = pItem.s0;
    if (pItem.stroll) {
      const ph = elapsed * pItem.spd + pItem.ph0;
      curS = pItem.s0 + sin(ph) * pItem.span;
      const dt = pItem.lastT === null || elapsed < pItem.lastT || elapsed - pItem.lastT > 0.5 ? 0 : elapsed - pItem.lastT;
      pItem.lastT = elapsed;
      const out = r63WalkerAvoid(curX, curS, state,m.root,1.55,3.15);
      curX = out.pushed ? pItem.side * sat(abs(out.x), 5.35, 6.58) : curX;
      curS = out.s;
      const ds = curS - pItem.lastS;
      pItem.lastS = curS;
      const speed = dt > 0.001 ? abs(ds) / dt : 0;
      const strideLen = (pItem.isKimono ? 0.68 : 1.08) * m.root.scale.y;
      pItem.walkPhase += (abs(ds) * tau) / strideLen;
      m.root.position.set(curX, 0.162, -curS);
      const velSign = cos(ph);
      m.root.rotation.y = out.pushed
        ? Math.atan2(-(state.x - curX), state.s - curS)
        : PI * ease((0.18 - velSign) / 0.36);
      m.walk(pItem.walkPhase, out.pushed ? 0 : sat(speed / 0.85, 0, 1));
    } else {
      const out = r63WalkerAvoid(curX, curS, state,m.root,1.55,3.15);
      curX = out.pushed ? pItem.side * sat(abs(out.x), 5.35, 6.58) : curX;
      m.root.position.set(curX, 0.162, -curS);
      m.walk(0, 0);
      m.root.rotation.y = out.pushed
        ? Math.atan2(-(state.x - curX), state.s - curS)
        : pItem.side > 0
          ? -PI / 2 + 0.25
          : PI / 2 - 0.25;
      m.upper.rotation.y = 0.16 * sin(elapsed * 0.68 + i);
      if (m.head) m.head.rotation.y = 0.26 * sin(elapsed * 0.52 + i * 1.4);
      // R10 stationary kimono observers keep their cultural wardrobe and
      // original planted feet, but quietly turn, breathe and lift a hand.
      const talk=0.5+0.5*sin(elapsed*1.2+i*2.1);
      if(m.limbs?.length){const arm=m.limbs[i%2];arm.shoulder.rotation.x+=.19*talk;arm.elbow.rotation.x+=.34*talk;}
      m.upper.rotation.z=.028*sin(elapsed*.9+i);
    }
    const loc=m.root.position,clear=r45Solid.safeWalker(loc.x,loc.y,loc.z,pItem.x0,-pItem.s0,.38,pItem.r49Previous||null);
    if(clear){loc.x=clear.x;loc.z=clear.z;pItem.r49Previous={x:clear.x,z:clear.z};}else{m.root.visible=false;pItem.r49Previous=null;}
  });
  for (let bs of bridgeStrollers) {
    const phase = elapsed * 0.042 * bs.dir + bs.s0 * 0.05;
    let sNow = bs.s0 + sin(phase) * bs.span;
    const dt = bs.lastT === null || elapsed < bs.lastT || elapsed - bs.lastT > 0.5 ? 0 : elapsed - bs.lastT;
    bs.lastT = elapsed;
    const out = r63WalkerAvoid(bs.x,sNow,state,bs.m.root,1.52,3.12);
    const xNow = out.pushed ? Math.sign(bs.x) * sat(abs(out.x), 5.35, 6.58) : bs.x;
    sNow = out.s;
    const ds = sNow - bs.lastS;
    bs.lastS = sNow;
    const speed = dt > 0.001 ? abs(ds) / dt : 0;
    bs.m.root.visible = Math.abs(sNow - state.s) < 95 && Math.abs(xNow - state.x) < 42;
    if (!bs.m.root.visible) continue;
    bs.walkPhase += (abs(ds) * tau) / 0.68;
    const clear=r45Solid.safeWalker(xNow,.162,-sNow,bs.x,-bs.s0,.38,bs.m.root.visible?{x:bs.m.root.position.x,z:bs.m.root.position.z}:null);
    if(!clear){bs.m.root.visible=false;continue;}
    bs.m.root.position.set(clear.x,.162,clear.z);
    const velSign = cos(phase) * bs.dir;
    bs.m.root.rotation.y = out.pushed
      ? Math.atan2(-(state.x - xNow), state.s - sNow)
      : PI * ease((0.16 - velSign) / 0.32);
    bs.m.walk(bs.walkPhase, out.pushed ? 0 : sat(speed / 0.72, 0, 1));
  }
  for (let rb of riverBankStrollers) {
    const phase = elapsed * 0.055 * rb.dir + rb.x0 * 0.1;
    const xNow = rb.x0 + sin(phase) * rb.span;
    const dt = rb.lastT === null || elapsed < rb.lastT || elapsed - rb.lastT > 0.5 ? 0 : elapsed - rb.lastT;
    rb.lastT = elapsed;
    const dx = xNow - rb.lastX;
    rb.lastX = xNow;
    const speed = dt > 0.001 ? abs(dx) / dt : 0;
    rb.m.root.visible = Math.abs(rb.z0 + state.s) < 95 && Math.abs(xNow - state.x) < 95;
    if (!rb.m.root.visible) continue;
    rb.walkPhase += (abs(dx) * tau) / 1.1;
    rb.m.root.position.set(xNow, -3.3, rb.z0);
    const velSign = cos(phase) * rb.dir;
    // 沿 X 轴行走：+X 方向为 -PI/2，-X 方向为 +PI/2
    rb.m.root.rotation.y = -PI / 2 + PI * ease((0.16 - velSign) / 0.32);
    rb.m.walk(rb.walkPhase, sat(speed / 0.85, 0, 1));
  }
  Object.assign(signalState, { phase, crossPhase, walk, time: t, cycle, priority });
}

// 多元京都车流：京都市营巴士、京都出租车、轻型小货车（均接入动态环境反射、车灯辉光与真实滚动车轮，守车道看信号灯不穿模）
const trafficGlass = registerEnvMat(
  context
    ? new T.MeshPhysicalMaterial({
        color: 0x162730,
        metalness: 0.24,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMap: environment,
        envMapIntensity: 1.75,
        side: T.DoubleSide,
      })
    : spec(0x23383f, 80, { envMap: environment, reflectivity: 0.55 }),
);
const busGreenPaint = paint(0x1b6d46),
  busMintPaint = paint(0x4aa163),
  taxiDarkPaint = paint(0x162a25),
  teaCrateMat = label('宇 治 茶', '#8f6640', '#2b1b10', 256, 160, 56, 'serif'),
  busCabinGlass = registerEnvMat(
    context
      ? new T.MeshPhysicalMaterial({
          color: 0x1e3540,
          metalness: 0.18,
          roughness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMap: environment,
          envMapIntensity: 1.65,
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
          side: T.DoubleSide,
        })
      : spec(0x2a444d, 80, { envMap: environment, reflectivity: 0.5, transparent: true, opacity: 0.62 }),
  );
function addCabinOccupant(parent, x, y, z, shirtCol = 0x2c3640, capCol = 0) {
  box(parent, shirtCol, x, y, z, 0.36, 0.42, 0.22);
  oval(parent, 0xdfb18c, x, y + 0.31, z - 0.02, 0.095, 0.115, 0.095, 0, 0, 8);
  oval(parent, capCol || 0x25201c, x, y + 0.37, z, 0.102, 0.072, 0.104, 0, 0, 8);
}
function addTrafficWheel(parent, wheels, x, z, r, w) {
  const wg = group(parent, x, r, z);
  const sign = Math.sign(x);
  r98VehicleFinish.sidewall(wg,sign,r,w,.59);
  rod(wg, silver, [sign * (w * 0.82), 0, 0], [sign * (w * 1.04), 0, 0], r * 0.58, r * 0.58, 16);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    box(wg, 0x2c3035, sign * (w * 1.05), cos(a) * r * 0.34, sin(a) * r * 0.34, 0.02, r * 0.14, r * 0.14);
  }
  rod(wg, 0x35393e, [sign * (w * 0.96), 0, 0], [sign * (w * 1.09), 0, 0], r * 0.19, r * 0.19, 10);
  bake(wg);
  wg.userData.r = r;
  wheels.push(wg);
}
function attachLightHalos(parent, x, headY, headZ, tailY, tailZ, scaleH = 0.72, scaleT = 0.62) {
  if (!context) return;
  for (let side of [-1, 1]) {
    if (typeof headHaloMat !== 'undefined') {
      const hh = new T.Sprite(headHaloMat);
      hh.position.set(side * x, headY, headZ);
      hh.scale.set(scaleH, scaleH * 0.56, 1);
      parent.add(hh);
    }
    if (typeof tailHaloMat !== 'undefined') {
      const th = new T.Sprite(tailHaloMat);
      th.position.set(side * x, tailY, tailZ);
      th.scale.set(scaleT, scaleT * 0.52, 1);
      parent.add(th);
    }
  }
}
function buildKyotoBus() {
  let root = group(scene);
  let body = group(root);
  let wheels = [];
  let brakeLamps = [];
  // 白底+经典京都市巴士翠绿双条纹金属漆车身 + 温暖透光客舱（含右舵司机与乘客剪影、动态刹车尾灯、滚动车轮）
  box(body, pearl, 0, 0.94, 0, 2.38, 1.08, 7.6);
  box(body, pearl, 0, 2.47, 0, 2.38, 0.4, 7.6);
  box(body, busGreenPaint, 0, 0.98, 0, 2.42, 0.36, 7.64);
  box(body, busMintPaint, 0, 0.68, 0, 2.41, 0.18, 7.63);
  // 巴士温暖车厢内景：车顶暖光灯条 + 右舵司机 + 4 位乘客剪影
  box(body, 0x3b4442, 0, 1.46, 0, 2.1, 0.12, 6.8);
  box(body, unlit(0xfff1c4), 0, 2.24, 0, 0.48, 0.06, 6.2);
  addCabinOccupant(body, 0.66, 1.66, -2.95, 0x23384d, 0x1a2838);
  for (let [px, pz, col] of [
    [-0.68, -1.4, 0x7d4c42],
    [0.68, -0.4, 0x456075],
    [-0.68, 0.9, 0xd8cdb4],
    [0.68, 2.0, 0x4a5f4c],
  ]) {
    addCabinOccupant(body, px, 1.68, pz, col);
  }
  // 透视反光巴士大车窗与侧面分格立柱、中门折叠门框
  box(body, busCabinGlass, 0, 1.88, 0, 2.4, 0.88, 6.72);
  for (let wz of [-3.3, -2.4, -1.2, 0, 1.2, 2.4, 3.35]) box(body, 0x262f2d, 0, 1.88, wz, 2.435, 0.88, 0.09);
  box(body, 0x232a29, -1.21, 1.38, -0.55, 0.04, 1.86, 1.12);
  box(body, busCabinGlass, -1.225, 1.56, -0.55, 0.03, 1.38, 0.96);
  box(body, busCabinGlass, 0, 1.85, -3.81, 2.18, 1.06, 0.06);
  box(body, trafficGlass, 0, 1.88, 3.81, 2.06, 0.84, 0.06);
  // 前挡雨刮 + 双侧巴士后视镜 + 镀铬前杠 + 前后日本商业绿牌
  for (let wx of [-0.46, 0.36]) box(body, 0x1b1e20, wx, 1.37, -3.85, 0.62, 0.03, 0.02, 0, 0, 0.16);
  for (let side of [-1, 1]) {
    rod(body, 0x2a2e30, [side * 1.18, 2.08, -3.72], [side * 1.35, 1.98, -3.96], 0.026, 0.026, 6);
    box(body, 0x222628, side * 1.36, 1.88, -3.96, 0.08, 0.29, 0.14);
    // 车顶前缘暖橙示廓灯
    oval(body, unlit(0xffa933), side * 0.96, 2.66, -3.78, 0.07, 0.045, 0.06, 0, 0, 8);
  }
  box(body, silver, 0, 0.42, -3.82, 2.34, 0.16, 0.08);
  box(body, silver, 0, 0.42, 3.82, 2.32, 0.14, 0.08);
  box(body, 0x1b2426, 0, 0.78, -3.81, 2.18, 0.28, 0.04);
  const busPlate = label('京都200 か20-71', '#1b5d3b', '#f8f6eb', 256, 96, 36, 'sans-serif');
  plane(body, busPlate, 0, 0.55, -3.86, 0.52, 0.2, PI);
  plane(body, busPlate, 0, 0.56, 3.86, 0.52, 0.2, 0);
  const busSign = label('207　祇園・清水寺', '#141c1a', '#ffd46b', 384, 72, 42, 'sans-serif');
  plane(body, busSign, 0, 2.47, -3.825, 1.68, 0.32, PI);
  plane(body, busSign, 0, 2.45, 3.825, 1.32, 0.25, 0);
  plane(body, label('207 祇園', '#141c1a', '#ffd46b', 256, 72, 44, 'sans-serif'), -1.215, 1.92, -1.78, 0.88, 0.24, -PI / 2);
  for (let side of [-1, 1]) {
    box(body, lit, side * 0.86, 0.78, -3.83, 0.38, 0.18, 0.05);
    brakeLamps.push(box(root, redLens, side * 0.86, 0.82, 3.82, 0.36, 0.2, 0.05));
    box(body, unlit(0xffa726), side * 0.86, 0.66, 3.82, 0.34, 0.08, 0.04);
    for (let z of [-2.45, 2.35]) addTrafficWheel(root, wheels, side * 1.12, z, 0.44, 0.14);
  }
  box(body, 0xcfd6d2, 0, 2.74, -0.4, 1.38, 0.22, 2.46);
  box(body, 0x454d4c, 0, 2.76, -0.4, 1.2, 0.23, 0.94);
  bake(body);
  attachLightHalos(root, 0.86, 0.78, -3.9, 0.82, 3.9, 0.86, 0.72);
  r98VehicleFinish.shadow(root,3.12,8.42,.036);
  return { root, wheels, brakeLamps, halfL: 4.1, halfW: 1.32 };
}
function buildKyotoTaxi() {
  let root = group(scene);
  let body = group(root);
  let wheels = [];
  let brakeLamps = [];
  // 三厢轿车型京都高级出租车（倾斜前后风挡 + 清晰引擎盖与后备厢轮廓 + 右舵司机 + 镀铬窗线 + 暖光京都顶灯）
  box(body, taxiDarkPaint, 0, 0.56, 0, 1.82, 0.62, 4.46);
  box(body, taxiDarkPaint, 0, 0.86, -1.55, 1.72, 0.16, 1.28, 0, 0.06);
  box(body, taxiDarkPaint, 0, 1.38, 0.08, 1.44, 0.1, 1.66);
  // 车厢内部右舵出租车司机（白衬衫 + 深帽）
  addCabinOccupant(body, 0.34, 0.88, -0.05, 0xebe8df, 0x1d252b);
  // 倾斜前挡与后挡透视反光玻璃
  box(body, busCabinGlass, 0, 1.11, -0.96, 1.44, 0.56, 0.06, 0, -0.48);
  box(body, trafficGlass, 0, 1.12, 1.14, 1.44, 0.54, 0.06, 0, 0.48);
  box(body, busCabinGlass, 0, 1.15, 0.08, 1.5, 0.4, 1.66);
  // 侧面 A/B/C 柱与镀铬车窗下压条、门把手、金色腰线
  box(body, taxiDarkPaint, 0, 1.15, 0.12, 1.53, 0.44, 0.09);
  for (let side of [-1, 1]) {
    rod(body, taxiDarkPaint, [side * 0.72, 0.92, -0.96], [side * 0.68, 1.39, -0.7], 0.042, 0.036, 6);
    rod(body, taxiDarkPaint, [side * 0.72, 0.92, 1.12], [side * 0.68, 1.39, 0.86], 0.052, 0.046, 6);
  }
  box(body, silver, 0, 0.94, 0.08, 1.56, 0.025, 1.92);
  box(body, 0xe8b93c, 0, 0.56, 0, 1.85, 0.1, 4.48);
  box(body, 0x1a1e20, 0, 0.61, -2.23, 0.84, 0.23, 0.06);
  for (let gx = -0.32; gx <= 0.32; gx += 0.13) box(body, silver, gx, 0.61, -2.26, 0.024, 0.18, 0.03);
  box(body, silver, 0, 0.36, -2.25, 1.68, 0.04, 0.05);
  box(body, silver, 0, 0.36, 2.25, 1.68, 0.04, 0.05);
  // 标志性京都出租车发光顶灯 + 顶灯辉光 + 前挡绿光「空車」标牌 + 双后视镜 + 双面商业绿牌
  box(body, 0x2a2e2c, 0, 1.44, -0.08, 0.34, 0.06, 0.22);
  oval(body, lit, 0, 1.54, -0.08, 0.25, 0.13, 0.16, 0, 0, 12);
  if (typeof addLanternGlow === 'function') addLanternGlow(root, 0, 1.56, -0.08, 0.85, true);
  box(body, unlit(0x2cf08c), -0.44, 0.96, -1.04, 0.26, 0.08, 0.04);
  const taxiPlate = label('京都500 あ10-28', '#1b5d3b', '#f8f6eb', 256, 96, 36, 'sans-serif');
  plane(body, taxiPlate, 0, 0.43, -2.26, 0.44, 0.16, PI);
  plane(body, taxiPlate, 0, 0.48, 2.26, 0.44, 0.16, 0);
  for (let side of [-1, 1]) {
    box(body, taxiDarkPaint, side * 0.98, 0.96, -0.58, 0.14, 0.09, 0.11);
    for (let hz of [-0.15, 0.65]) box(body, silver, side * 0.92, 0.74, hz, 0.03, 0.035, 0.16);
    box(body, lit, side * 0.66, 0.64, -2.235, 0.34, 0.14, 0.05);
    brakeLamps.push(box(root, redLens, side * 0.66, 0.68, 2.235, 0.36, 0.14, 0.05));
    for (let z of [-1.38, 1.38]) addTrafficWheel(root, wheels, side * 0.88, z, 0.33, 0.11);
  }
  bake(body);
  attachLightHalos(root, 0.66, 0.64, -2.3, 0.68, 2.3, 0.72, 0.62);
  r98VehicleFinish.shadow(root,2.48,5.03,.036);
  return { root, wheels, brakeLamps, halfL: 2.55, halfW: 1.08 };
}
function buildKeiTruck() {
  let root = group(scene);
  let body = group(root);
  let wheels = [];
  let brakeLamps = [];
  // 正宗日本白色轻卡（軽トラ）：斜风挡透视驾驶室 + 右舵司机 + 黄色轻自动车牌 + 「宇治茶」木箱与蓝篷布货斗
  box(body, pearl, 0, 0.68, -1.04, 1.54, 0.64, 1.34);
  box(body, pearl, 0, 1.46, -1.02, 1.52, 0.12, 1.24);
  box(body, pearl, 0, 1.12, -0.44, 1.52, 0.64, 0.12);
  addCabinOccupant(body, 0.32, 0.98, -0.96, 0x456078, 0x3b4852);
  box(body, busCabinGlass, 0, 1.18, -1.7, 1.36, 0.54, 0.06, 0, -0.18);
  box(body, busCabinGlass, 0, 1.16, -1.02, 1.54, 0.46, 0.82);
  box(body, 0x24282b, 0, 0.54, -1.73, 1.48, 0.22, 0.08);
  box(body, 0x1c2022, 0, 0.78, -1.72, 0.72, 0.14, 0.05);
  // 驾驶室后护栏架（鸟居架）
  for (let gx of [-0.72, 0.72]) rod(body, 0xdfe4e0, [gx, 0.9, -0.35], [gx, 1.62, -0.35], 0.025, 0.025, 6);
  rod(body, 0xdfe4e0, [-0.72, 1.62, -0.35], [0.72, 1.62, -0.35], 0.025, 0.025, 6);
  // 金属货斗 + 三面护板与锁扣 + 印字「宇治茶」木箱 + 卷起深蓝防雨帆布
  box(body, 0xd9ded7, 0, 0.58, 0.64, 1.56, 0.46, 2.02);
  box(body, 0x5c6062, 0, 0.82, 0.64, 1.58, 0.04, 2.04);
  box(body, teaCrateMat, -0.33, 1.06, 0.46, 0.68, 0.56, 0.92);
  box(body, teaCrateMat, 0.34, 1.01, 0.72, 0.64, 0.46, 0.8);
  rod(body, 0x254463, [-0.66, 0.92, 1.36], [0.66, 0.92, 1.36], 0.14, 0.14, 10);
  const keiPlate = label('京都480 つ12-84', '#f2c834', '#1c1d1f', 256, 96, 36, 'sans-serif');
  plane(body, keiPlate, 0, 0.46, -1.78, 0.38, 0.15, PI);
  plane(body, keiPlate, 0, 0.44, 1.67, 0.38, 0.15, 0);
  for (let side of [-1, 1]) {
    box(body, 0x222628, side * 0.86, 1.06, -1.48, 0.08, 0.16, 0.08);
    box(body, lit, side * 0.54, 0.66, -1.73, 0.26, 0.14, 0.04);
    brakeLamps.push(box(root, redLens, side * 0.54, 0.52, 1.66, 0.24, 0.12, 0.04));
    for (let z of [-1.12, 1.05]) addTrafficWheel(root, wheels, side * 0.74, z, 0.28, 0.09);
  }
  bake(body);
  attachLightHalos(root, 0.54, 0.66, -1.8, 0.52, 1.72, 0.64, 0.52);
  r98VehicleFinish.shadow(root,2.12,4.02,.036);
  return { root, wheels, brakeLamps, halfL: 2.05, halfW: 0.95 };
}
const extraTraffic = [
  // Keep the same three distinct extra vehicles that the iPhone user
  // already accepted. Safer, continuous flow is preferable to multiplying
  // collidable cars and making the driving tutorial impossible.
  { kind:'bus', mesh:buildKyotoBus(), lane:'bridge', x:2.15,s:256,a:PI,v:6.4,baseV:6.4,initialX:2.15,initialS:256,phase:1.3,pending:false },
  { kind:'taxi', mesh:buildKyotoTaxi(), lane:'cross', x:-116,s:234.4,a:-PI/2,v:7.4,baseV:7.4,initialX:-116,initialS:234.4,phase:2.1,pending:false },
  { kind:'truck', mesh:buildKeiTruck(), lane:'cross', x:-64,s:234.4,a:-PI/2,v:6.6,baseV:6.6,initialX:-64,initialS:234.4,phase:4.6,pending:false },
];
let extraTrafficOwner=null;
const trafficFlowStats={hardStops:0,heldSpawns:0,minimumClearance:Infinity};
// The axis always increases in the vehicle's forward direction: -s on the
// bridge and +x on the cross street. Distances below remove actual vehicle
// half lengths; they are bumper clearances, not center-to-center guesses.
function flowPlan(axis,halfL,speed,desired){
  let target=desired,limit=Infinity,clearance=Infinity;
  function follow(otherAxis,otherHalf,otherSpeed,margin=.78){
    const distance=otherAxis-axis;
    if(distance<=0||distance>66)return;
    const gap=distance-halfL-otherHalf;
    clearance=min(clearance,gap);
    const free=max(0,gap-margin),v=max(0,otherSpeed||0);
    const comfortable=max(2.2,speed*1.10);
    target=min(target,sqrt(v*v+2*3.5*free),max(0,v+(free-comfortable)*.72));
    limit=min(limit,free);
  }
  function stopAt(stopAxis){
    const free=stopAxis-axis;
    if(free<0||free>43)return; // already committed through the signal
    limit=min(limit,free);
    target=min(target,sqrt(2*3.2*free),max(0,free)*1.05);
  }
  function step(dt,brake=4.6,accel=1.9){
    let v=toward(speed,max(0,target),dt*(target<speed?brake:accel));
    let advance=v*dt;
    if(advance>limit){advance=max(0,limit);v=dt>0?advance/dt:0;trafficFlowStats.hardStops++;}
    if(Number.isFinite(clearance))trafficFlowStats.minimumClearance=min(trafficFlowStats.minimumClearance,clearance);
    return {axis:axis+advance,v,braking:target<speed-.14||v<.85,target};
  }
  return {follow,stopAt,step};
}
function bridgeFlowPlan(p,s,halfL,speed,desired,kind){
  // Older rigid-lane actors still slow for a real approaching scene
  // unit, without silently moving their collision geometry sideways.
  if(kind==='opposite'||kind==='r31-bus'){
   const alert=r99CivilianTraffic.nearby(p).some(u=>u.v>.5&&abs(u.x-2.15)<4.0&&u.s>s-4&&u.s<s+30&&cos(angleDiff(u.a,PI))>.45);
   if(alert)desired=min(desired,3.65);
  }
  const plan=flowPlan(-s,halfL,speed,desired);
  // Both the blue sedan and the bus now see the same lane vehicles. The
  // patrol is normally ahead and leaves the south end, never made to yield
  // the original gameplay role by a change to its police logic.
  if(kind!=='opposite'&&!p.passPending){
    const pos=passingS(p);if(pos>-36&&pos<270)plan.follow(-pos,2.47,p.passSpeed??8.62);
  }
  for(const c of extraTraffic)if(c.kind!==kind&&c.lane==='bridge'&&!c.pending)
    plan.follow(-c.s,c.mesh.halfL,c.v);
  const sb=typeof r31Stops!=='undefined'?r31Stops.current():null;
  if(sb&&kind!=='r31-bus'&&sb.phase==='bridge'&&abs(sb.x-2.15)<2.7)plan.follow(-sb.s,sb.mesh.halfL,sb.v);
  // The ring taxi continues down the same bridge lane to the exit portal.
  if(kind!=='r26-leave'&&typeof loopR26!=='undefined')
    for(const c of loopR26.trafficCars())if(c.phase==='leaveA'&&!c.pending&&abs(c.x-2.15)<2.2)
      plan.follow(-c.s,c.mesh.halfL,c.v);
  if((p.unit??106)>-31&&p.s<212&&p.x>-80)plan.follow(-(p.unit??106),2.47,p.unitSpeed??8.27);
  if(abs(p.x-2.15)<2.45)plan.follow(-p.s,2.45,max(0,-(p.v||0)*cos(p.a||0)));
  for(const u of r74Fleet(p).filter(o=>o.c.isPolice).map(o=>o.c))if(abs(u.x-2.15)<2.45)plan.follow(-u.s,2.45,max(0,-u.v*cos(u.a)));
  if(signalState.phase!==0)plan.stopAt(-(kind==='bus'?245.5:249));
  // A vehicle already inside the junction must yield at the zebra too.
  if(crossingBusy()&&s>228.5+halfL)plan.stopAt(-(228.5+halfL));
  return plan;
}
function trafficSpawnClear(p,lane,axis,halfL,kind){
  const x=lane==='bridge'?2.15:axis,s=lane==='bridge'?-axis:234.4;
  // Don't materialize a new car right next to the player (or directly into
  // their field of travel). A queued spawn retries at the physical portal.
  if(Math.hypot(x-p.x,s-p.s)<48)return false;
  const clear=(pos,l)=>abs(pos-axis)>halfL+l+8;
  if(r57PriorityUnits().some(u=>Math.hypot(u.x-x,u.s-s)<halfL+12))return false;
  for(const c of extraTraffic)if(c.kind!==kind&&c.lane===lane&&!c.pending){
    if(!clear(lane==='bridge'?-c.s:c.x,c.mesh.halfL))return false;
  }
  if(lane==='bridge'){
    if(kind!=='opposite'&&!p.passPending&&!clear(-passingS(p),2.47))return false;
    if((p.unit??106)>-31&&!clear(-(p.unit??106),2.47))return false;
  }
  return true;
}
function syncExtraTrafficVisual(c,p,dt,braking){
  const visible=!c.pending&&Math.hypot(c.x-p.x,c.s-p.s)<118;
  c.mesh.root.visible=visible;
  if(!visible)return;
  // Align the fitted shell and all original rotating wheels to the actual
  // road slope, rather than flattening them across a grade.
  if(typeof positionCar==='function')positionCar(c.mesh,c.x,c.s,c.a);
  else {c.mesh.root.position.set(c.x,gradeY(-c.x)+.005,-c.s);c.mesh.root.rotation.set(0,c.a,0,'YXZ');}
  if(c.mesh.wheels&&dt)for(const w of c.mesh.wheels)w.rotation.x-=(c.v*dt)/(w.userData.r||.33);
  if(c.mesh.brakeLamps)for(const bl of c.mesh.brakeLamps)bl.material=braking?lampOn:redLens;
  if(!c.mesh.r23Blink){
    const lens=c.kind==='bus'?[.86,.78,-3.87,.65,3.87,.29]:c.kind==='taxi'?[.66,.60,-2.28,.58,2.28,.19]:[.54,.58,-1.79,.43,1.72,.17];
    const [x,y,z,ry,rz,w]=lens;
    c.mesh.r23Blink=[-1,1].map(d=>[box(c.mesh.root,turnOn,d*x,y,z,w,.075,.026),box(c.mesh.root,turnOn,d*x,ry,rz,w,.075,.026)]);
  }
  const on=sin((p.time+.001)*PI/.39)>0;
  for(let i=0;i<2;i++)for(const m of c.mesh.r23Blink[i])m.visible=on&&c.signalSide===i+1;
  c.braking=braking;
}
function updateExtraTraffic(p,dt){
  // The new/restarted drive must not retain traffic halfway through the last
  // session. Preserve the accepted first journey's initial encounter timing.
  if(extraTrafficOwner!==p){
    extraTrafficOwner=p;trafficFlowStats.hardStops=trafficFlowStats.heldSpawns=0;trafficFlowStats.minimumClearance=Infinity;
    for(const c of extraTraffic){
      c.x=c.initialX;c.s=c.initialS;c.a=c.lane==='bridge'?PI:-PI/2;c.v=c.baseV;c.pending=Math.hypot(c.x-p.x,c.s-p.s)<9;
      r99CivilianTraffic.reset(c);c.spawnHold=false;c.serial=0;c.serviceDone=false;c.dwell=0;c.doorOpen=0;c.signalSide=0;c.stopPhase='cruise';c.serviceDepartTime=null;
    }
  }
  for(const c of extraTraffic){
    if(!dt){syncExtraTrafficVisual(c,p,0,false);continue;}
    if(!c.pending&&r72HoldTraffic(p,c)){c.v=0;syncExtraTrafficVisual(c,p,dt,true);continue;}
    if(c.pending){
      const spawn=c.lane==='bridge'?-257:-126;
      const spawnPose={x:c.lane==='bridge'?2.15:spawn,s:c.lane==='bridge'?-spawn:234.4,a:c.a,mesh:c.mesh};
      if(!trafficSpawnClear(p,c.lane,spawn,c.mesh.halfL,c.kind)||!r74MotionClear(p,c,spawnPose,spawnPose,true)){
        if(!c.spawnHold){trafficFlowStats.heldSpawns++;c.spawnHold=true;}
        syncExtraTrafficVisual(c,p,0,false);continue;
      }
      if(c.lane==='bridge')c.s=-spawn;else c.x=spawn;
      r99CivilianTraffic.reset(c);c.a=c.lane==='bridge'?PI:-PI/2;c.v=c.baseV*.82;c.pending=false;c.spawnHold=false;c.serial=(c.serial||0)+1;c.serviceDone=false;c.dwell=0;c.doorOpen=0;c.signalSide=0;c.stopPhase='cruise';c.serviceDepartTime=null;if(c.kind==='bus')c.x=2.15;if(c.kind==='taxi')c.s=234.4;
    }
    // Small smooth differences in road speed avoid mechanically synchronized
    // cars. Bus slowest, commercial sedan fastest; no random sudden braking.
    const awayA=c.lane==='bridge'?c.s>16&&c.s<156:c.x<-24||c.x>21&&c.x<26;
    const cruise=c.stopPhase==='cruise'&&(c.kind==='truck'||c.serviceDone);
    const reactive=r99CivilianTraffic.intent(p,c,dt,awayA&&cruise?.74:0);
    const old={...c};
    const desired=min(c.baseV*(.965+.035*sin(p.time*.24+c.phase)),reactive.speed);
    let next;
    if(c.lane==='bridge'){
      const plan=bridgeFlowPlan(p,c.s,c.mesh.halfL,c.v,desired,c.kind);
      // A north-to-south bus has a curb on its local left (+world x).
      // Approach and dwell remain in its own lane; trailing vehicles use
      // the same bumper-clearance planner, including during the full stop.
      if(typeof trafficR14!=='undefined'&&c.kind==='bus'&&!c.serviceDone&&c.s>170.8&&c.s<198){
        c.stopPhase='approach';c.signalSide=1;
        c.x=toward(c.x,3.24,dt*.42);plan.stopAt(-171.0);
      }
      if(typeof trafficR14!=='undefined'&&c.kind==='bus'&&!c.serviceDone&&(c.dwell>0||c.s<=171.24&&c.s>=170.8&&c.v<.42)){
        c.stopPhase='dwell';c.x=toward(c.x,3.24,dt*.45);c.serviceAtX=c.x;c.dwell+=dt;c.v=0;
        c.doorOpen=ease((c.dwell-.35)/.95)*(1-ease((c.dwell-10.3)/1.0));
        c.signalSide=0;
        next={axis:-c.s,v:0,braking:true};
        if(c.dwell>=11.75){c.serviceDone=true;c.serviceDepartTime=p.time;c.stopPhase='depart';c.doorOpen=0;c.signalSide=2;}
      } else {
        next=plan.step(dt,4.5,1.8);
        if(c.kind==='bus'&&c.serviceDone){c.x=toward(c.x,2.15,dt*.32);if(abs(c.x-2.15)<.015){c.signalSide=0;c.stopPhase='cruise';}}
      }
      c.s=-next.axis;c.v=next.v;
      if(c.s<-24){c.pending=true;c.v=0;}
    }else{
      const plan=flowPlan(c.x,c.mesh.halfL,c.v,desired);
      for(const o of extraTraffic)if(o!==c&&o.lane==='cross'&&!o.pending)plan.follow(o.x,o.mesh.halfL,o.v);
      if(abs(p.s-c.s)<2.45)plan.follow(p.x,2.45,max(0,-(p.v||0)*sin(p.a||0)));
      for(const u of r74Fleet(p).filter(o=>o.c.isPolice).map(o=>o.c))if(abs(u.s-c.s)<2.45)plan.follow(u.x,2.45,max(0,-u.v*sin(u.a)));
      const crossGreen=signalState.crossPhase===0;
      if(!crossGreen)plan.stopAt(-13.75-c.mesh.halfL);
      if(typeof trafficR14!=='undefined'&&c.kind==='taxi'&&!c.serviceDone&&c.x>-111&&c.x<-98.0){
        c.stopPhase='approach';c.signalSide=1;c.s=toward(c.s,235.34,dt*.35);plan.stopAt(-98.15);
      }
      if(typeof trafficR14!=='undefined'&&c.kind==='taxi'&&!c.serviceDone&&(c.dwell>0||c.x>=-98.4&&c.x<=-98.0&&c.v<.42)){
        c.stopPhase='dwell';c.dwell+=dt;c.v=0;c.s=toward(c.s,235.34,dt*.30);c.signalSide=0;
        next={axis:c.x,v:0,braking:true};
        if(c.dwell>=4.3){c.serviceDone=true;c.stopPhase='depart';c.signalSide=2;}
      } else {
        next=plan.step(dt,4.6,1.95); 
        if(c.kind==='taxi'&&c.serviceDone){c.s=toward(c.s,234.4,dt*.32);if(abs(c.s-234.4)<.015){c.stopPhase='cruise';c.signalSide=0;}}
      }
      c.x=next.axis;c.v=next.v;
      if(c.x>46){c.pending=true;c.v=0;}
    }
    // The regular service/bus approach geometry remains authoritative.
    // On an open cruising segment, ease the actual body toward its own
    // curb and back, with the same swept SAT check as normal traffic.
    let pull=reactive.prev;
    if((reactive.pull||reactive.prev)&&cruise){
      const base={x:c.lane==='bridge'?2.15:c.x,s:c.lane==='cross'?234.4:c.s,a:c.lane==='cross'?-PI/2:PI};
      const move=r99CivilianTraffic.pose(old,base,reactive,dt);
      if(move){Object.assign(c,{x:move.q.x,s:move.q.s,a:move.q.a});pull=move.pull;}
      else{Object.assign(c,old,{v:0});next.braking=true;}
    }
    else {if(!cruise)pull=0;c.a=c.lane==='bridge'?PI:-PI/2;}
    if(!r74MotionClear(p,c,old,c)){Object.assign(c,old,{v:0});next.braking=true;}
    else r99CivilianTraffic.commit(c,reactive,pull);
    syncExtraTrafficVisual(c,p,dt,next.braking);
  }
}
// 移动端优先降阴影分辨率以保帧率，不删除场景内容
let shadowRes = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 1024 : 2048;
let r96ShadowActual=shadowRes,r96ShadowRange=38,r97ShadowNight=false;
let shadowAnchor = { x: 1e9, z: 1e9 };
const sunOffset = V(-52, 74, -36);
function applyShadowResolution(size) {
  if (!context || !renderer.shadowMap?.enabled) return;
  // Keep shadowRes as the R94 crowd-budget input, which must not change.
  // The explicitly measured physical map size is separate.
  const pressure=typeof r97SceneBudget==='function'&&typeof qualityMode!=='undefined'?r97SceneBudget():0;
  const night=typeof currentAtmos!=='undefined'&&currentAtmos==='dusk';r97ShadowNight=night;
  const actual=Math.min(renderer.capabilities.maxTextureSize,night?Math.min(size,256):pressure>=3?Math.min(size,256):pressure>=1?Math.min(size,512):size);
  const range=night?28:38;
  if(shadowRes===size&&r96ShadowActual===actual&&r96ShadowRange===range)return;
  shadowRes=size;r96ShadowActual=actual;r96ShadowRange=range;
  if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
  sun.shadow.mapSize.set(actual,actual);
  Object.assign(sun.shadow.camera,{left:-range,right:range,top:range,bottom:-range});sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate=true;
}
function setupSunlight(on) {
  if (!renderer.shadowMap) return;
  renderer.shadowMap.enabled = on;
  sun.castShadow = on;
  if (!on) return;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.castShadow = true;
  if (!sun.target.parent) scene.add(sun.target);
  Object.assign(sun.shadow.camera, {
    left: -r96ShadowRange,
    right: r96ShadowRange,
    top: r96ShadowRange,
    bottom: -r96ShadowRange,
    near: 1,
    far: 220,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(r96ShadowActual,r96ShadowActual);
  sun.shadow.radius = 2.0;
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00013;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if(o.userData.r97NoShadow){o.castShadow=false;o.receiveShadow=false;return;}
    if (
      o.material?.isMeshLambertMaterial ||
      o.material?.isMeshStandardMaterial ||
      o.material?.isMeshPhysicalMaterial ||
      o.material?.isMeshPhongMaterial
    ) {
      o.receiveShadow = true;
    }
  });
  for (let { g } of blocks)
    g.traverse((o) => {
      if (o.isMesh && !o.userData.r79ShadowRole && !o.material.transparent) o.castShadow = true;
    });
  for (let grp of [
    typeof props !== 'undefined' ? props : null,
    // Flat lane paint never casts a real shadow.
    typeof boards !== 'undefined' ? boards : null,
    typeof kawadoko !== 'undefined' ? kawadoko : null,
    typeof willows !== 'undefined' ? willows : null,
    ...(typeof bankTreeGroups !== 'undefined' ? bankTreeGroups : []),
  ]) {
    if (!grp) continue;
    grp.traverse((o) => {
      if (o.isMesh && !o.userData.r79ShadowRole && !o.material.transparent && !o.material.alphaTest) o.castShadow = true;
    });
  }
  if (typeof hillParts !== 'undefined') {
    for (let { g } of hillParts)
      g.traverse((o) => {
        if (o.isMesh && !o.userData.r79ShadowRole && !o.material.transparent && !o.material.alphaTest && o.material!==greenGround && o.material!==laneMat && o.material!==sideMat) o.castShadow = true;
      });
  }
  for (let car of [player, lead, opposite]) {
    car?.skin?.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
  }
  for (let c of extraTraffic) {
    c.mesh.root.traverse((o) => {
      if (o.isMesh && !o.userData.r79ShadowRole && !o.material.transparent) o.castShadow = true;
    });
  }
  shadowAnchor = { x: 1e9, z: 1e9 };
  renderer.shadowMap.needsUpdate = true;
}
const _isCoarsePointer = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
function updateSunShadow(p, force = false) {
  if (!context || !high || !renderer.shadowMap?.enabled) return;
  const night=typeof currentAtmos!=='undefined'&&currentAtmos==='dusk';
  // Changing time of day switches only the map allocation, not lighting
  // topology; avoid shader recompilation on every pressure transition.
  if(night!==r97ShadowNight)applyShadowResolution(shadowRes);
  const texel=2*r96ShadowRange/Math.max(256,r96ShadowActual);
  const tx=Math.round(p.x/texel)*texel;
  const tz=Math.round(-p.s/texel)*texel;
  const ty = gradeY(-p.x);
  const moved = Math.hypot(tx - shadowAnchor.x, tz - shadowAnchor.z);
  const moving = abs(p.v || 0) > 0.12;
  const pressure = typeof r97SceneBudget==='function'?r97SceneBudget():0;
  const stride = (_isCoarsePointer ? (qualityMode === 'high' ? 4 : 6) : (qualityMode === 'high' ? 2 : 3)) + pressure * 3 + (night?8:0);
  const walkersNearby = p.s > 148 && p.s < 231 && abs(p.x) < 18;
  const movedThreshold = (night?4.8:2.2) + pressure * 0.55;
  if (!force && !(walkersNearby && pressure < 2 && frames % (stride * 2) === 0) && moved < movedThreshold && (!moving || typeof frames === 'undefined' || frames % stride !== 0)) return;
  shadowAnchor = { x: tx, z: tz };
  sun.target.position.set(tx, ty, tz);
  sun.position.set(tx + sunOffset.x, ty + sunOffset.y, tz + sunOffset.z);
  sun.target.updateMatrixWorld();
  sun.updateMatrixWorld();
  renderer.shadowMap.needsUpdate = true;
}
