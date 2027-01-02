'use strict';
const forecourts = [],
  lotWalkers = [];
const pBlue = 0x184b60,
  yellowPaint = unlit(0xffdb84),
  signalWhite = unlit(0xfffdf0);
function siteBoard(g, x, y, z, a, text, w, bg = '#17483f', color = '#fff8dc', backText=null) {
  let pole = group(g, x, y, z, a);
  if(/鸭川|鴨川|祇园|祇園|八幡|清水寺|二年坂|三年坂|高台寺|东山|東山/.test(text))pole.userData.r28Destination=true;
  r45SolidPost(pole,0,0,0,.052,"sign");
  rod(pole, 0x777672, [0,-.48,0], [0, 2.82, 0], 0.052);
  box(pole, 0x343831, 0, 2.44, 0, w + 0.09, 0.86, 0.09);
  plane(
    pole,
    label(text, bg, color, 640, 150, Math.min(77, 950 / text.length), 'sans-serif'),
    0,
    2.44,
    0.056,
    w,
    0.79,
  );
  if(backText)plane(pole,label(backText,bg,color,640,150,Math.min(77,950/backText.length),'sans-serif'),0,2.44,-.056,w,.79,PI);
}
function terminal(g, x, y, z, gas = false) {
  box(g, 0x3c4244, x, y + 0.09, z, 0.93, 0.18, 0.88);
  box(g, gas ? 0xbd5634 : pBlue, x, y + 0.81, z, 0.76, 1.58, 0.63);
  box(g, 0xe4e1d5, x, y + 1.55, z, 0.79, 0.69, 0.66);
  for (let side of [-1, 1]) {
    box(g, 0x183b3c, x, y + 1.64, z + side * 0.343, 0.56, 0.25, 0.03);
    for (let j = 0; j < 4; j++)
      box(
        g,
        j ? 0x837860 : 0xf5c650,
        x - 0.21 + 0.131 * j,
        y + 1.38,
        z + side * 0.35,
        0.09,
        0.064,
        0.028,
      );
  }
  if (gas) {
    for (let side of [-1, 1])
      path(
        g,
        0x242427,
        [
          [x + side * 0.36, y + 1.82, z],
          [x + side * 0.59, y + 0.83, z],
          [x + side * 0.5, y + 0.25, z],
          [x + side * 0.42, y + 1.21, z],
        ],
        0.032,
      );
  } else box(g, 0xffda6c, x, y + 1.948, z, 1, 0.095, 0.82);
}
function bayOutline(g, b) {
  let pos = (u, v) => {
    let x = b.x - u * sin(b.angle) + v * cos(b.angle),
      s = b.s + u * cos(b.angle) + v * sin(b.angle);
    return [x, gradeY(-x) + garageDepth(-x, s) + 0.073, -s];
  };
  for (let a of [-1, 1]) {
    grid(g, yellowPaint, 12, 1, (u, v) => pos(7.3 * u - 3.65, a * 1.82 + 0.116 * (v - 0.5)));
    for (let c of [-1, 1])
      grid(g, yellowPaint, 1, 1, (u, v) => pos(a * 3.65 + 0.11 * u, c * (1.84 - v * 0.86)));
  }
  let tag = group(g, ...pos(0, 0), b.angle);
  floor(tag, bigP, 0, 0.027, 0, 1.32, 1.43);
}
function buildForecourt(b) {
  let mid = b.d,
    river = b.id === 'river',
    peak = b.id === 'peak',
    mall = b.id === 'mall',
    street = b.id === 'street',
    gas = b.id === 'gas';
  let root = group(),
    g = group(root),
    gate;
  g.userData.r79StaticShadow=true;
  const Y = (d, v) => gradeY(d) + garageDepth(d, lineS(d) - v);
  if (!peak) bayOutline(g, b);
  if (!river && !peak) {
    const o = b.offset,
      back = o + (street ? 2.15 : 7.42),
      front = mall ? 2.54 : 0;
    let track = stretch(asphaltCanvas, 40, back, 5.2, true);
    grid(g, track, 40, 32, (u, v) => {
      let d = mid + 40 * u - 20,
        w = mix(front, back, v),
        h = Y(d, w) + 0.021;
      return [-d, h, -lineS(d) + w];
    });
    for (let i = -20; i < 20; i++) {
      const d = mid + i + 0.5,
        s = lineS(d),
        y = Y(d, back);
      box(g, b.id==='gion'?0xb5aea0:b.id==='coin'?0x514337:b.id==='garden'?0x8f9b83:b.id==='street'?bambooFenceMat:gardenStone, -d, y + 0.434, -s + back, 1.04, 1.09, 0.39, Math.atan(slope(d)));
      box(g, b.id==='coin'?0x302b26:b.id==='gion'?0x683d2a:b.id==='street'?0x7a8350:capStone, -d, y + 0.99, -s + back, 1.055, 0.11, 0.51, Math.atan(slope(d)));
      // Site-specific finish on the same existing rear wall, not new
      // obstacles: Gion red lacquer posts, lattice town dark timber,
      // maple court mossy ashlar, bamboo lane bound cane strips.
      if(b.id==='coin')for(let j=0;j<3;j++)box(g,0x84705a,-d+.26*(j-1),y+.45,-s+back-.207,.046,.86,.05,Math.atan(slope(d)));
      if(b.id==='gion'&&i%2===0)box(g,0x9d4833,-d,y+.48,-s+back-.208,.115,.92,.061,Math.atan(slope(d)));
      // Garden court has a continuous tile-capped pale infill on the
      // back of the existing retaining wall, and stone lattice town
      // ends with a distinctive higher dark timber screen. Frontage
      // and pedestrian/access geometry are deliberately unchanged.
      if(b.id==='garden'){
        box(g,paleWall,-d,y+1.32,-s+back+.075,1.01,.55,.225,Math.atan(slope(d)));
        box(g,tileMat,-d,y+1.65,-s+back+.075,1.05,.13,.41,Math.atan(slope(d)));
      }
      if(b.id==='coin'){
        box(g,0x514338,-d,y+1.22,-s+back+.065,1.01,.37,.20,Math.atan(slope(d)));
        for(let j=0;j<3;j++)box(g,0x937858,-d+.26*(j-1),y+1.22,-s+back-.065,.045,.37,.04,Math.atan(slope(d)));
      }
      if (i % 4 === 0) {
        plane(g, hydra, -d, y + 0.56, -s + back - 0.33, 1.57, 0.94, PI);
        if (!mall && (!(b.r22New||b.id==='temple')||Math.abs(i)>13)) tree(g, -d, -s + back + 2.1, 5.7 + ((i + 20) % 3), y, true,b.id==='gion'?'sakura':b.id==='garden'?'maple':b.id==='street'?'evergreen':b.id==='coin'?'ginkgo':'',true);
        // Bamboo parking-side grove echoes the original opposite-side
        // stalks. Behind the wall, entirely outside the parking mask,
        // using existing material/leaf atlas and batched geometry.
        if(b.id==='street')for(let j=0;j<3;j++){
          const X=-d+(j-1)*.68,Z=-s+back+3.3+.23*j,H=6.7+(i+20)%3*.45+j*.32;
          rod(g,bambooMat,[X,y,Z],[X+.12*(j-1),y+H,Z+.16],.089,.049,6);
          plane(g,leaves[j%3],X,y+H*.86,Z,2.15,2.8,.7+j*.8,-.31);
        }
      }
    }
    for (let a of [-1, 1]) {
      let d = mid + 19.94 * a;
      for (let v = mall ? 2.8 : 3.5; v < back; v += 1)
        box(g, 0xa99f8e, -d, Y(d, v) + (mall && v < 8.6 ? 0.62 : 0.47), -lineS(d) + v, 0.24, mall && v < 8.6 ? 1.42 : 1.13, 1.06);
    }
    let x = -mid,
      s = -lineS(mid),
      h = Y(mid, o);
    if (mall) {
      for (let side of [-1, 1]) {
        for (let j = 0; j < 5; j++)
          box(
            g,
            j === 1 ? 0xb97e28 : 0x576561,
            x + 19.48 * side,
            -2.3 + j * 0.336,
            s + 14,
            0.08,
            0.33,
            10,
          );
        plane(
          g,
          label('B1  双方向  入・出口', '#22443e', '#f8f3dc', 512, 144, 76),
          x + 19.35 * side,
          -0.153,
          s + 14,
          3.54,
          0.91,
          (-side * PI) / 2,
        );
      }
      box(g, 0x365451, x, -1.36, s + 19.49, 39.4, 0.7, 0.057);
      for (let j = -18; j <= 18; j += 6) {
        box(g, 0x69706d, x + j, 0.026, s + 19.1, 0.89, 5.1, 0.68);
        box(g, 0xd59b35, x + j, -1.69, s + 19.1, 0.95, 0.95, 0.74);
        for (let k = 0; k < 3; k++)
          box(g, 0x383935, x + j, -1.98 + k * 0.27, s + 18.721, 0.922, 0.11, 0.022);
      }
      box(g, 0xc5c5bd, x, 4.92, s + 14.8, 39.95, 4.58, 12.6);
      box(g, 0x344b55, x, 5.32, s + 8.46, 39.88, 1.61, 0.26);
      const retail=['珈琲','和菓子','書店','呉服','陶器','文具'];
      for(let k=0;k<6;k++){
        const xx=x-16.4+k*6.56;
        // Modern commercial pavilion divisions, each business window
        // framed by slim deep-gray aluminum and a unique sign.
        box(g,0x60727a,xx-3.15,5.78,s+8.21,.11,2.76,.15);
        box(g,0x344952,xx,6.50,s+8.24,6.21,.40,.14);
        plane(g,label(retail[k],['#3c5248','#71453a','#3f5366','#583c52','#795f48','#38575d'][k],'#fff8df',192,72,48),xx,6.50,s+8.15,2.5,.32,PI);
      }
      box(g,0x6d8186,x,6.91,s+8.24,39.86,.13,.22);
      box(g,0x52666d,x,4.39,s+8.23,39.88,.12,.18);
      for (let k = -18; k <= 18; k += 3) {
        box(g, typeof trafficGlass !== 'undefined' ? trafficGlass : 0x476b75, x + k, 5.32, s + 8.292, 2.86, 1.36, 0.08);
        // Distinct individual upper-floor retail window displays rather
        // than one uninterrupted blue slab. Use already shared light
        // material, with slender metal mullions and neutral backdrop.
        box(g, [0xf2d5a0,0x9db2b7,0xc69b79,0xd5ddb9][((k+18)/3)%4],x+k,5.15,s+8.22,2.48,.68,.036);
        box(g,0x263b43,x+k+1.42,5.32,s+8.19,.09,1.48,.095);
        box(g,0x576b70,x+k,5.82,s+8.18,2.84,.066,.1);
        box(g, lit, x + k, 2.54, s + 13.2, 0.21, 0.11, 6.47);
      }
      for (let k of [-19.8, 19.8]) box(g, 0xaaa9a3, x + k, 0, s + 14, 0.56, 5.4, 11.4);
      box(g, 0x817977, x, 0.12, s + 19.8, 39.55, 5.26, 0.4);
      plane(
        g,
        label('四条河原町    商 業 館    B1   P', '#43372c', '#ffeed2', 1024, 132, 73),
        x,
        3.56,
        s + 8.32,
        13,
        1.32,
        PI,
      );
    }
    if (gas) {
      terminal(g, x, h, s + 11.64, true);
      for (let k of [-5, 5]) box(g, 0xeae9dc, x + k, h + 2.24, s + 13.61, 0.35, 4.39, 0.35);
      box(g, 0xf2ede0, x, h + 4.36, s + 10.9, 13.9, 0.58, 8.4);
      box(g, 0xb5422d, x, h + 4.54, s + 10.9, 14.04, 0.278, 8.48);
      plane(
        g,
        label('給 油   /   REGULAR   ¥' + PRICES.litre, '#942d1c', '#ffffff', 768, 115, 68),
        x,
        h + 4.34,
        s + 6.64,
        6.3,
        0.7,
        PI,
      );
    }
    if (mall || gas) {
      const d=mid+3.5,wallS=-lineS(d)+back,y=Y(d,back);
      // Unmarked service access at the existing wall; the optional room
      // is entered by its contextual interaction from the parked bay.
      box(g,0x394547,-d,y+.92,wallS-(mall?.52:.24),1.12,1.84,.09);
      box(g,0x63706e,-d,y+.92,wallS-(mall?.575:.295),1.02,1.72,.035);
      box(g,0xb6a887,-d+.37,y+.9,wallS-(mall?.61:.33),.10,.12,.06);
      box(g,0x4b5653,-d,y+1.88,wallS-(mall?.58:.30),1.20,.09,.09);
    }
    if (!street && !mall) {
      for (let j of [-15, -5, 5, 15]) {
        let d = mid + j;
        floor(g, treeShadow, -d, gradeY(d) + 0.057, -lineS(d) + o + 3, 9, 6.6).rotation.z = -incline(d);
        lamp(g, -d, gradeY(d) + 0.06, -lineS(d) + back - 0.81, 1.59, true);
      }
    }
    let poleV = street ? o + 1.93 : 4.6;
    terminal(g, x, Y(mid, poleV), s + poleV);
    siteBoard(
      g,
      x,
      Y(mid, poleV),
      s + poleV,
      PI * 0.62,
      gas ? '給油　¥' + PRICES.litre : 'P   ' + b.name + '　¥' + b.rate,
      3.62,
      gas ? '#9b3527' : '#194568',
    );
    if (!street) {
      let v = o + 3.67;
      for (let k of [-12, -8.4, -4.8, 4.8, 8.4, 12]) {
        let u = mid + k;
        floor(g, stripe, -u, Y(u, v) + 0.068, -lineS(u) + v, 0.1, 3.58);
      }
      let d = mid - 8.4;
      let parked = sedan(root, paint(pick([0x424b53, 0x9c896a, 0x6a352e])));
      let S = lineS(d) - o - 3.8;
      parked.root.position.set(-d, Y(d, o + 3.8) + 0.041, -S);
      parked.root.rotation.set(incline(d), PI / 2, 0, 'YXZ');
      r74RegisterParked(parked);
      if (!gas) {
        gate = group(root, x + 0.51, Y(mid, 4.57) + 1.24, s + 4.57);
        box(gate, 0xf3e8d2, 0, 0, 1.39, 0.116, 0.136, 2.86);
        for (let k = 0; k < 6; k++) box(gate, 0xb74128, 0, 0, 0.18 + k * 0.474, 0.121, 0.143, 0.22);
        siteBoard(g, x - 6, Y(mid, o + 5.8), s + o + 5.8, PI, '双方向　入・出口　徐行', 3.52);
      }
    }
  } else {
    const [x, s, y] = river ? [-8.84, 15.5, 0.03] : [-LOT - 3.54, LOT_S + 5.02, gradeY(LOT)];
    terminal(g, x, y, -s);
    siteBoard(g, x, y, -s, river ? 0.44 : 1.94, 'P　' + b.name + '　¥' + b.rate, 3.87);
    if (river) {
      let c = sedan(root, paint(0x283847));
      c.root.position.set(-10.99, 0.001, -4.73);
      c.root.rotation.y = -PI / 2;
      r74RegisterParked(c);
    }
  }
  bake(g);
  let man = dressMan(root, pick([0x68847a, 0xf0e7d2, 0x956d4b]), 0x37434c, forecourts.length % 4);
  shadow(man.root, 0, 0, 0.8, 0.62, 0.021);
  let obj = { b, root, gate, man };
  forecourts.push(obj);
  lotWalkers.push(man);
  if(b.r22New&&context){root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.receiveShadow=true;o.castShadow=!o.material.alphaTest;}});renderer.shadowMap.needsUpdate=true;}
  return obj;
}
for(const b of places)if(!b.r22New)buildForecourt(b);
function updateLots(p) {
  if(startupR20.allowed){
    const pending=places.find(b=>b.r22New&&!b.r26&&Math.abs(p.x-b.x)<125&&!forecourts.some(o=>o.b===b));
    if(pending){const prior=seed;seed=(87319+pending.d*197)>>>0;try{buildForecourt(pending);}finally{seed=prior;}}
  }
  for (let obj of forecourts) {
    let { b, root, gate, man } = obj;
    root.visible = Math.hypot(p.x - b.x, p.s - b.s) < 84;
    if (!root.visible) continue;
    if (gate) gate.rotation.x = -1.52 * ease((19 - abs(b.d + p.x)) / 10);
    const elapsed = min(0.25, max(0, p.time - (obj.tick ?? p.time)));
    if (obj.tick == null || p.time < obj.tick || p.time - obj.tick > 1) {
      obj.walkTime = p.time;
      obj.dodgeX = 0;
      obj.dodgeS = 0;
    }
    obj.tick = p.time;
    obj.dodgeX ??= 0;
    obj.dodgeS ??= 0;
    obj.dodgePhase ??= 0;

    let river = b.id === 'river',
      peak = b.id === 'peak';
    const here = man.root.position;
    const distToCar = obj.ready ? Math.hypot(here.x - p.x, -here.z - p.s) : 99;
    // 停车场内车辆靠近时，行人主动向安全侧边缘快步避让，而非原地站立挡路
    let dodging = false;
    if (obj.ready && distToCar < 9.0) {
      const vx = here.x - p.x;
      const vs = -here.z - p.s;
      const forward = vs * cos(p.a) - vx * sin(p.a);
      const lateral = vx * cos(p.a) + vs * sin(p.a);
      const threatened = distToCar < 6.4 || (forward > -2.5 && forward < 9.0 && abs(lateral) < 3.4);
      if (threatened) {
        dodging = true;
        // 优先向场地外侧/路沿方向侧移避让
        let goalDX = obj.dodgeX,
          goalDS = obj.dodgeS;
        if (river) {
          goalDX = p.x > -10 ? -2.2 : 1.8;
          goalDS = vs >= 0 ? 1.2 : -1.2;
        } else if (peak) {
          goalDX = vx >= 0 ? 1.8 : -1.8;
          goalDS = 1.9;
        } else {
          // 沿路停车场：朝远离车体且偏向场地后侧/外沿退让
          goalDX = (vx >= 0 ? 1 : -1) * 1.4;
          goalDS = -2.2;
        }
        const prevDX = obj.dodgeX,
          prevDS = obj.dodgeS;
        obj.dodgeX = toward(obj.dodgeX, goalDX, elapsed * 1.95);
        obj.dodgeS = toward(obj.dodgeS, goalDS, elapsed * 1.95);
        const stepLen = Math.hypot(obj.dodgeX - prevDX, obj.dodgeS - prevDS);
        const moving = stepLen > 0.002;
        let phase = obj.walkTime * 0.31 + b.d,
          t = sin(phase),
          d = b.d + 7 + t * 3;
        let baseS = river
          ? 13 + 5 * t
          : peak
            ? LOT_S + 5.77
            : lineS(d) - b.offset - (b.id === 'street' ? 1.32 : 4.9);
        let baseX = river ? -13.98 : peak ? -LOT - 18 - 4 * t : -d;
        let nx = baseX + obj.dodgeX,
          ns = baseS + obj.dodgeS;
        if (typeof pushOutOfCar === 'function') {
          const out = r63WalkerAvoid(nx,ns,p,man.root,1.56,3.18);
          nx = out.x;
          ns = out.s;
        }
        // 避让推离后再次严锁在停车场内部地面，绝不穿地下车库墙/护栏
        if (river) {
          nx = sat(nx, -14.3, -4.8);
          ns = sat(ns, -11.5, 24.0);
        } else if (peak) {
          nx = sat(nx, -LOT - 24.0, -LOT - 6.0);
          ns = sat(ns, LOT_S - 6.0, LOT_S + 7.2);
        } else {
          const maxBack = b.id === 'street' ? 1.8 : b.id === 'mall' ? 4.85 : 5.1;
          nx = sat(nx, -b.d - 17.5, -b.d + 17.5);
          ns = sat(ns, lineS(-nx) - b.offset - maxBack, lineS(-nx) - 2.6);
        }
        const mvX = nx - (obj.lastX ?? nx),
          mvS = ns - (obj.lastS ?? ns),
          mvDist = Math.hypot(mvX, mvS);
        obj.lastX = nx;
        obj.lastS = ns;
        const yy=gradeY(-nx)+garageDepth(-nx,ns)+.045,clear=r45Solid.safeWalker(nx,yy,-ns,nx,-ns,.38,man.root.visible?{x:man.root.position.x,z:man.root.position.z}:null);
        man.root.visible=!!clear;if(clear)man.root.position.set(clear.x,gradeY(-clear.x)+garageDepth(-clear.x,-clear.z)+.045,clear.z);
        if (moving && mvDist > 0.0015) {
          obj.dodgePhase += (mvDist * tau) / 1.05;
          man.root.rotation.y = Math.atan2(-mvX, mvS);
          man.walk(obj.dodgePhase, 1);
        } else {
          // 已退到安全侧边，转身面向车辆观察等待通过
          man.root.rotation.y = Math.atan2(-(p.x - nx), p.s - ns);
          man.walk(0, 0);
        }
      }
    }
    if (!dodging) {
      obj.dodgeX = toward(obj.dodgeX, 0, elapsed * 0.9);
      obj.dodgeS = toward(obj.dodgeS, 0, elapsed * 0.9);
      obj.walkTime += elapsed;
      let phase = obj.walkTime * 0.31 + b.d,
        t = sin(phase),
        d = b.d + 7 + t * 3;
      let s =
        (river
          ? 13 + 5 * t
          : peak
            ? LOT_S + 5.77
            : lineS(d) - b.offset - (b.id === 'street' ? 1.32 : 4.9)) + obj.dodgeS;
      let x = (river ? -13.98 : peak ? -LOT - 18 - 4 * t : -d) + obj.dodgeX;
      if (typeof pushOutOfCar === 'function') {
        const out = r63WalkerAvoid(x,s,p,man.root,1.56,3.18);
        x = out.x;
        s = out.s;
      }
      if (river) {
        x = sat(x, -14.3, -4.8);
        s = sat(s, -11.5, 24.0);
      } else if (peak) {
        x = sat(x, -LOT - 24.0, -LOT - 6.0);
        s = sat(s, LOT_S - 6.0, LOT_S + 7.2);
      } else {
        const maxBack = b.id === 'street' ? 1.8 : b.id === 'mall' ? 4.85 : 5.1;
        x = sat(x, -b.d - 17.5, -b.d + 17.5);
        s = sat(s, lineS(-x) - b.offset - maxBack, lineS(-x) - 2.6);
      }
      const mvX = obj.ready ? x - (obj.lastX ?? x) : 0,
        mvS = obj.ready ? s - (obj.lastS ?? s) : 0,
        mvDist = Math.hypot(mvX, mvS);
      obj.lastX = x;
      obj.lastS = s;
      obj.ready = true;
      const yy=gradeY(-x)+garageDepth(-x,s)+.045,clear=r45Solid.safeWalker(x,yy,-s,x,-s,.38,man.root.visible?{x:man.root.position.x,z:man.root.position.z}:null);
      man.root.visible=!!clear;if(clear)man.root.position.set(clear.x,gradeY(-clear.x)+garageDepth(-clear.x,-clear.z)+.045,clear.z);
      if (mvDist > 0.0012) {
        obj.walkPhase = (obj.walkPhase || 0) + (mvDist * tau) / 1.08;
        const desiredYaw = Math.atan2(-mvX, mvS);
        if (obj.yaw === undefined) obj.yaw = desiredYaw;
        obj.yaw += angleDiff(desiredYaw, obj.yaw) * min(1, elapsed * 10);
        man.root.rotation.y = obj.yaw;
        man.walk(obj.walkPhase, sat((elapsed > 0.001 ? mvDist / elapsed : 0) / 0.85, 0, 1));
      } else {
        man.walk(obj.walkPhase || 0, 0);
      }
    }
  }
}
// 高精细节日本京都府警察街头巡逻员（带制帽/金徽/白手套/反光斜挂带与平滑锁步步态）
const beatOfficers = [];
for (let [i, post] of [
  46, 111, 177, 207, 54, 117, 218, 271, 346, 433, 516, 592, 674, 750, 827, 897,
].entries()) {
  let m = dressMan(scene, 0x6d91b5, 0x1b2538, 5);
  shadow(m.root, 0, 0, 0.76, 0.62, 0.024);
  beatOfficers.push({ m, post, main: i < 4, pos: post, walkPhase: i * 0.9 });
}
let unitCar = sedan(scene, paint(0xe8ebe6));
driverModel(unitCar, false);
// 正宗日本京都府警察黑白「熊猫警车」涂装 + 金色旭日警徽 + V 型回旋红闪警灯与辉光
const policeBlack = paint(0x16191e);
for (let d of [-1, 1]) {
  box(unitCar.shell, policeBlack, 0, 0.44, 2.345 * d, 1.54, 0.42, 0.27);
  box(unitCar.shell, policeBlack, d * 0.96, 0.44, 0.05, 0.04, 0.38, 3.65);
}
disk(unitCar.shell, 0xe8c456, 0, 0.54, -2.51, 0.072, 0.018);
box(unitCar.shell, 0x1f2932, 0, 1.539, 0, 1.18, 0.085, 0.44);
for (let side of [-1, 1]) {
  box(unitCar.shell, unlit(0xe52b2f), side * 0.34, 1.615, -0.02, 0.38, 0.125, 0.26, side * 0.18);
  if (context && typeof tailHaloMat !== 'undefined') {
    const ph = new T.Sprite(tailHaloMat);
    ph.position.set(side * 0.36, 1.65, 0);
    ph.scale.set(0.85, 0.55, 1);
    unitCar.shell.add(ph);
  }
  plane(
    unitCar.shell,
    label('京 都 府 警 察', '#181c22', '#f5f5ee', 340, 68, 42),
    side * 0.985,
    0.706,
    -0.14,
    1.54,
    0.25,
    (side * PI) / 2,
  );
}
function updatePatrol(p) {
  unitCar.root.visible = (p.unit ?? 106) > -31 && p.s < 212 && p.x > -80;
  positionCar(unitCar, 2.17, p.unit ?? 106, PI);
  moveCar(
    unitCar,
    p.unitSpeed ?? 8,
    0,
    p.unitSpeed < 6,
    0,
    Math.min(0.2, Math.max(0, p.time - (unitCar.last || 0))),
  );
  unitCar.last = p.time;
  for (let o of beatOfficers) {
    let { m, main, post } = o,
      driver = main ? p.s : -p.x,
      watch = trip.flags.anchor && abs(driver - post) < 37 && (main ? p.x > -12 : p.x < -18);
    let goal = watch ? driver - 2.45 : post + 4.1 * sin(p.time * 0.249 + post);
    let elapsed = min(0.24, max(0, p.time - (o.t ?? p.time)));
    o.t = p.time;
    o.pos = toward(o.pos, goal, 1.12 * elapsed);
    let r = o.pos,
      d = main ? 6 : r;
    let x = main ? -5.68 : -d,
      s = main ? r : d < 130 ? 237.25 : centerS(d) + roadSpan(d) + 0.42;
    if (typeof pushOutOfCar === 'function') {
      const out = r63WalkerAvoid(x,s,p,m.root,1.58,3.18);
      x = out.x;
      s = out.s;
      if (impoundScene.active && impoundCar.root.visible) {
        const outP = pushOutOfCar(x, s, impoundScene, 1.52, 3.05);
        x = outP.x;
        s = outP.s;
      }
    }
    // 严格约束在人行道安全走廊内，杜绝穿桥栏或穿商铺外墙
    if (main) x = sat(x, -6.42, -5.18);
    else if (d < 130) s = sat(s, 236.85, 237.65);
    else s = sat(s, centerS(d) + roadSpan(d) + 0.15, centerS(d) + roadSpan(d) + 0.85);

    m.root.visible = Math.hypot(p.x - x, p.s - s) < 52;
    if (!m.root.visible) {
      o.prevX = x;
      o.prevS = s;
      continue;
    }
    const mvX = o.prevX === undefined ? 0 : x - o.prevX;
    const mvS = o.prevS === undefined ? 0 : s - o.prevS;
    const mvDist = Math.hypot(mvX, mvS);
    o.prevX = x;
    o.prevS = s;
    o.walkPhase = (o.walkPhase || 0) + (mvDist * tau) / 1.08;
    const spd = elapsed > 0.001 ? mvDist / elapsed : 0;
    const y=gradeY(-x)+(main||d<130?.165:.119),clear=r45Solid.safeWalker(x,y,-s,x,-s,.38,m.root.visible?{x:m.root.position.x,z:m.root.position.z}:null);
    if(!clear){m.root.visible=false;continue;}
    m.root.position.set(clear.x,gradeY(-clear.x)+(main||d<130?.165:.119),clear.z);
    // 直接按真实位移向量决定面向，彻底根除「倒走」问题
    let desiredYaw = o.yaw ?? (main ? 0 : bearing(d));
    if (mvDist > 0.0012) {
      desiredYaw = Math.atan2(-mvX, mvS);
    } else if (watch) {
      desiredYaw = Math.atan2(-(p.x - x), p.s - s);
    }
    if (o.yaw === undefined) o.yaw = desiredYaw;
    const turnDiff = angleDiff(desiredYaw, o.yaw);
    if (abs(turnDiff) > 2.2) o.yaw = desiredYaw;
    else o.yaw += turnDiff * min(1, elapsed * 14);
    m.root.rotation.y = o.yaw;
    m.walk(o.walkPhase, sat(spd / 0.85, 0, 1));
    if (watch && m.head) m.head.rotation.y = sat(angleDiff(Math.atan2(-(p.x - x), p.s - s), o.yaw), -0.7, 0.7);
  }
  updateImpoundScene(p);
}

// 乱停超 30 秒专项执法警车（京都府警察黑白熊猫涂装 + 爆闪红灯 + 下车走至车窗前的制服警官）
const impoundCar = sedan(scene, paint(0xe8ebe6));
driverModel(impoundCar, false);
for (let d of [-1, 1]) {
  box(impoundCar.shell, policeBlack, 0, 0.44, 2.345 * d, 1.54, 0.42, 0.27);
  box(impoundCar.shell, policeBlack, d * 0.96, 0.44, 0.05, 0.04, 0.38, 3.65);
}
disk(impoundCar.shell, 0xe8c456, 0, 0.54, -2.51, 0.072, 0.018);
box(impoundCar.shell, 0x1f2932, 0, 1.539, 0, 1.18, 0.085, 0.44);
const impoundBeacons = [],
  impoundHalos = [];
for (let side of [-1, 1]) {
  const bLamp = box(impoundCar.shell, unlit(0xff2b2f), side * 0.34, 1.615, -0.02, 0.38, 0.125, 0.26, side * 0.18);
  impoundBeacons.push(bLamp);
  if (context && typeof tailHaloMat !== 'undefined') {
    const ph = new T.Sprite(tailHaloMat.clone());
    ph.position.set(side * 0.36, 1.66, 0);
    ph.scale.set(1.15, 0.72, 1);
    impoundCar.shell.add(ph);
    impoundHalos.push(ph);
  }
  plane(
    impoundCar.shell,
    label('京 都 府 警 察', '#181c22', '#f5f5ee', 340, 68, 42),
    side * 0.985,
    0.706,
    -0.14,
    1.54,
    0.25,
    (side * PI) / 2,
  );
}
impoundCar.root.visible = false;

const impoundOfficer = dressMan(scene, 0x6d91b5, 0x1b2538, 5);
shadow(impoundOfficer.root, 0, 0, 0.78, 0.64, 0.025);
impoundOfficer.root.visible = false;

const impoundScene = {
  active: false,
  phase: 'idle', // idle | approaching | officer_walk | enforcing | arrived | tailing | evaded | re_pursuit | ambush_approach | ambush_walk | ambush_enforce | clearing
  zone: 'ns',
  x: 0,
  s: 0,
  a: 0,
  v: 0,
  targetX: 0,
  targetS: 0,
  targetA: 0,
  wayX: null,
  wayS: null,
  offX: 0,
  offS: 0,
  offPhase: 0,
  enforceTime: 0,
  chaseTime: 0,
  snapTaken: false,
  lastT: null,
  sirenCool: 0,
};
function resetImpoundScene() {
  delete impoundScene.r84Pinned;
  impoundScene.active = false;
  impoundScene.phase = 'idle';
  impoundScene.wayX = null;
  impoundScene.wayS = null;
  impoundScene.enforceTime = 0;
  impoundScene.chaseTime = 0;
  impoundScene.snapTaken = false;
  impoundScene.lastT = null;
  impoundScene.sirenCool = 0;
  impoundCar.root.visible = false;
  impoundOfficer.root.visible = false;
}
// 警车防穿墙/穿桥栏/穿商铺外墙包围盒约束（严格按车头车尾投影半宽收缩至路缘线内）
function clampCruiserPose(x, s, a) {
  const extX = 2.48 * abs(sin(a)) + 0.96 * abs(cos(a));
  const extS = 2.48 * abs(cos(a)) + 0.96 * abs(sin(a));
  if (x <= -129) {
    const d = sat(-x, 129, LOT - 5);
    const half = max(1.3, roadSpan(d) - 1.15);
    s = sat(s, centerS(d) - half, centerS(d) + half);
    x = -d;
  } else if (x <= -11) {
    // 四条商店街（路缘 s ∈ [227.3, 236.7]）
    const lim = max(0.3, 4.55 - extS);
    s = sat(s, 232 - lim, 232 + lim);
    x = sat(x, -129, -9);
  } else if (s < 224 || s > 240) {
    // 鸭川大桥与街口北段（路缘 x ∈ [-4.74, +4.74]）
    const lim = max(0.3, 4.64 - extX);
    x = sat(x, -lim, lim);
    s = sat(s, -10, 261);
  } else {
    // 十字路口中央开阔区
    x = sat(x, -6.4, 6.4);
    s = sat(s, 224.5, 238.5);
  }
  return { x, s, a };
}
// 执法警官可行走区域安全约束（严禁穿桥栏、商铺外墙或山墙）
function clampOfficerWalkable(x, s) {
  if (x <= -129) {
    const d = sat(-x, 129, LOT - 3);
    const half = roadSpan(d) + 0.45;
    return { x: -d, s: sat(s, centerS(d) - half, centerS(d) + half) };
  }
  if (x <= -11) {
    return { x: sat(x, -129, -9), s: sat(s, 227.1, 237.35) };
  }
  if (s < 224 || s > 240) {
    return { x: sat(x, -6.25, 6.25), s: sat(s, -11, 262) };
  }
  return { x: sat(x, -7.2, 7.2), s: sat(s, 223.5, 239.2) };
}
function isOfficerSpotClear(x, s) {
  if (x <= -129) {
    const d = -x;
    return abs(s - centerS(d)) <= roadSpan(d) + 0.25;
  }
  if (x <= -11) return s >= 227.4 && s <= 237.1;
  if (s < 224 || s > 240) return abs(x) <= 6.1;
  return abs(x) <= 7.0 && s >= 224 && s <= 238.8;
}
function separateCruiserFromPlayer(cx, cs, ca, p, lateralOnly = false) {
  const dx = cx - p.x,
    ds = cs - p.s;
  const fwd = ds * cos(p.a) - dx * sin(p.a);
  const lat = dx * cos(p.a) + ds * sin(p.a);
  const minW = lateralOnly ? 2.04 : 2.32,
    minL = lateralOnly ? 4.85 : 5.05;
  if (abs(lat) < minW && abs(fwd) < minL) {
    let nLat = lat,
      nFwd = fwd;
    if (lateralOnly || minW - abs(lat) < minL - abs(fwd)) {
      const signLat = abs(lat) > 0.08 ? (lat >= 0 ? 1 : -1) : p.x > 0 ? -1 : 1;
      nLat = signLat * minW;
    } else {
      nFwd = (fwd >= 0 ? 1 : -1) * minL;
    }
    cx = p.x + nLat * cos(p.a) - nFwd * sin(p.a);
    cs = p.s + nFwd * cos(p.a) + nLat * sin(p.a);
  }
  return clampCruiserPose(cx, cs, ca);
}
function spawnOfficerAtCruiser(p) {
  // 按警车局部坐标系选择朝向玩家车辆且不靠墙的一侧车门下车，彻底杜绝下车穿警车或穿桥栏/商铺墙
  const locP = typeof carLocalOffset === 'function' ? carLocalOffset(p.x, p.s, impoundScene) : { lat: 1, fwd: 0 };
  const preferredSide = locP.lat >= 0 ? 1 : -1;
  const ca = cos(impoundScene.a),
    sa = sin(impoundScene.a);
  let chosen = null;
  for (let side of [preferredSide, -preferredSide]) {
    const cx = impoundScene.x + side * 1.48 * ca - 0.18 * sa;
    const cs = impoundScene.s + 0.18 * ca + side * 1.48 * sa;
    if (isOfficerSpotClear(cx, cs)) {
      chosen = { x: cx, s: cs };
      break;
    }
  }
  if (!chosen) {
    chosen = clampOfficerWalkable(
      impoundScene.x + preferredSide * 1.48 * ca,
      impoundScene.s + preferredSide * 1.48 * sa,
    );
  }
  if (typeof pushOutOfCar === 'function') {
    let o1 = pushOutOfCar(chosen.x, chosen.s, impoundScene, 1.38, 2.85);
    let o2 = pushOutOfCar(o1.x, o1.s, p, 1.56, 3.05);
    chosen = clampOfficerWalkable(o2.x, o2.s);
  }
  impoundScene.offX = chosen.x;
  impoundScene.offS = chosen.s;
  impoundScene.offPhase = 0;
  impoundOfficer.root.visible = true;
}
function dispatchImpoundPolice(p) {
  if (
    impoundScene.active &&
    ['approaching', 'officer_walk', 'enforcing', 'arrived', 'ambush_approach', 'ambush_walk', 'ambush_enforce'].includes(
      impoundScene.phase,
    )
  )
    return;
  impoundScene.active = true;
  impoundScene.phase = 'approaching';
  impoundScene.enforceTime = 0;
  impoundScene.snapTaken = false;
  impoundScene.wayX = null;
  impoundScene.wayS = null;
  impoundScene.lastT = performance.now() * 0.001;
  impoundScene.sirenCool = 0;
  impoundOfficer.root.visible = false;
  if (p.x < -130) {
    impoundScene.zone = 'hill';
    const d0 = min(LOT - 8, -p.x + 36);
    const dT = min(LOT - 6, -p.x + 6.4);
    impoundScene.x = -d0;
    impoundScene.s = centerS(d0) + 1.8;
    impoundScene.a = bearing(d0) + PI;
    impoundScene.targetX = -dT;
    impoundScene.targetS = centerS(dT) + 1.6;
    impoundScene.targetA = bearing(dT) + PI - 0.24;
  } else if (p.x <= -12) {
    impoundScene.zone = 'ew';
    const laneS = p.s > 232.2 ? 229.8 : 234.0;
    impoundScene.x = max(-126, p.x - 36);
    impoundScene.s = laneS;
    impoundScene.a = -PI / 2;
    impoundScene.targetX = p.x - 5.6;
    impoundScene.targetS = laneS;
    impoundScene.targetA = -PI / 2 + (laneS > p.s ? -0.26 : 0.26);
  } else {
    impoundScene.zone = 'ns';
    const laneX = p.x > 0.2 ? -2.05 : 2.15;
    impoundScene.x = laneX;
    impoundScene.s = min(260, p.s + 38);
    impoundScene.a = PI;
    impoundScene.targetX = laneX;
    impoundScene.targetS = min(258, p.s + 5.8);
    impoundScene.targetA = PI + (laneX > p.x ? 0.26 : -0.26);
  }
  impoundScene.v = 9.4;
  impoundCar.root.visible = true;
  positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
}
function startOfficerWalkToCar(p) {
  if (!impoundScene.active) dispatchImpoundPolice(p);
  if (impoundScene.phase === 'officer_walk' || impoundScene.phase === 'enforcing' || impoundScene.phase === 'arrived')
    return;
  impoundScene.x = impoundScene.targetX;
  impoundScene.s = impoundScene.targetS;
  impoundScene.a = impoundScene.targetA;
  impoundScene.v = 0;
  impoundCar.root.visible = true;
  positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
  spawnOfficerAtCruiser(p);
  impoundScene.phase = 'officer_walk';
}
function startOfficerEnforcement(p) {
  if (!impoundScene.active) dispatchImpoundPolice(p);
  if (impoundScene.phase === 'enforcing' || impoundScene.phase === 'arrived') return;
  impoundScene.x = impoundScene.targetX;
  impoundScene.s = impoundScene.targetS;
  impoundScene.a = impoundScene.targetA;
  impoundScene.v = 0;
  impoundCar.root.visible = true;
  positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
  if (!impoundOfficer.root.visible) spawnOfficerAtCruiser(p);
  impoundScene.phase = 'enforcing';
  impoundScene.enforceTime = 0;
  impoundScene.snapTaken = false;
}
function finalizeImpoundArrival() {
  impoundScene.phase = 'arrived';
}
function startSlowPoliceTail(p) {
  impoundScene.active = true;
  impoundOfficer.root.visible = false;
  impoundScene.phase = 'tailing';
  impoundScene.chaseTime = 0;
  impoundScene.wayX = null;
  impoundScene.wayS = null;
  impoundScene.sirenCool = 0.25;
  impoundScene.lastT = performance.now() * 0.001;
  impoundCar.root.visible = true;
  // 警车在后方追赶，车速明显低于玩家（玩家全速行驶即可拉远直至警笛声消失）
  const distNow = Math.hypot(impoundScene.x - p.x, impoundScene.s - p.s);
  const fwdNow = (impoundScene.s - p.s) * cos(p.a) - (impoundScene.x - p.x) * sin(p.a);
  if (distNow > 30 || distNow < 4 || fwdNow > -1) {
    const sideShift = p.x < -130 ? 0 : p.x > 0.1 ? -2.9 : 3.0;
    const behind = p.x < -130 ? 7.5 : 6.2;
    impoundScene.x = p.x + sideShift * cos(p.a) + behind * sin(p.a);
    impoundScene.s = p.s - behind * cos(p.a) + sideShift * sin(p.a);
    if (p.x > -12 && p.s < 264) impoundScene.x = sat(impoundScene.x, -4.1, 4.1);
    else if (p.x <= -12 && p.x > -128) impoundScene.s = sat(impoundScene.s, 228.5, 235.5);
  }
  impoundScene.a = p.a;
  impoundScene.v = min(p.x < -130 ? 4.2 : 5.8, max(3.6, abs(p.v) * 0.65));
  positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
}
function startRePursuitFromBehind(p) {
  // 玩家摆脱后只要再次停车，警车从后方约 23m 处鸣笛追上来；玩家在被车前堵住之前仍可踩油门再次逃逸
  impoundScene.active = true;
  impoundOfficer.root.visible = false;
  impoundScene.phase = 're_pursuit';
  impoundScene.chaseTime = 0;
  impoundScene.wayX = null;
  impoundScene.wayS = null;
  impoundScene.sirenCool = 0.05;
  impoundScene.lastT = performance.now() * 0.001;
  impoundCar.root.visible = true;
  if (p.x < -128) {
    const d0 = max(124, -p.x - 23);
    impoundScene.x = -d0;
    impoundScene.s = centerS(d0) + 0.3;
    impoundScene.a = bearing(d0);
  } else if (p.x <= -12) {
    impoundScene.x = min(-8, p.x + 23);
    impoundScene.s = p.s > 231.5 ? 229.8 : 233.6;
    impoundScene.a = PI / 2;
  } else {
    impoundScene.x = p.x > 0.1 ? -2.05 : 2.15;
    impoundScene.s = max(-10, p.s - 23);
    impoundScene.a = 0;
  }
  impoundScene.v = p.x < -128 ? 5.4 : 7.4;
  positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
}
function computeFrontBlockPose(p) {
  // 在窄桥/商店街适度收窄斜停角度（约 0.62 rad），保证警车斜横封堵且车头车尾 100% 留在路缘内不穿护栏与墙体
  const narrow = p.x < -128 || (p.x > -12 && (p.s < 224 || p.s > 240)) || (p.x <= -12 && p.x > -128);
  const blockAng = p.a + (narrow ? 0.62 : 0.96);
  const rawX = p.x - 5.45 * sin(p.a) + 0.35 * cos(p.a);
  const rawS = p.s + 5.45 * cos(p.a) + 0.35 * sin(p.a);
  return clampCruiserPose(rawX, rawS, blockAng);
}
function computeOvertakeWaypoint(p) {
  // 永远挑选道路更宽敞的一侧车道绕过玩家车身（防被压回玩家车尾卡死）
  if (p.x <= -129) {
    const d = sat(-p.x + 2.2, 129, LOT - 5);
    const side = p.s > centerS(d) ? -2.35 : 2.35;
    return clampCruiserPose(-d, centerS(d) + side, bearing(d));
  }
  if (p.x <= -11) {
    const passS = p.s < 232 ? 234.45 : 229.55;
    return clampCruiserPose(p.x - 2.4 * sin(p.a), passS, p.a);
  }
  const passX = p.x < 0 ? 2.55 : -2.55;
  return clampCruiserPose(passX, p.s + 2.4 * cos(p.a), p.a);
}
function startFrontAmbush(p) {
  impoundScene.active = true;
  impoundOfficer.root.visible = false;
  impoundScene.phase = 'ambush_approach';
  impoundScene.ambushTime = 0;
  impoundScene.enforceTime = 0;
  impoundScene.snapTaken = false;
  impoundScene.sirenCool = 0;
  impoundScene.lastT = performance.now() * 0.001;
  impoundCar.root.visible = true;
  const poseT = computeFrontBlockPose(p);
  impoundScene.targetX = poseT.x;
  impoundScene.targetS = poseT.s;
  impoundScene.targetA = poseT.a;
  const fwdNow = (impoundScene.s - p.s) * cos(p.a) - (impoundScene.x - p.x) * sin(p.a);
  if (fwdNow > 2.0) {
    impoundScene.wayX = null;
    impoundScene.wayS = null;
  } else {
    const wp = computeOvertakeWaypoint(p);
    impoundScene.wayX = wp.x;
    impoundScene.wayS = wp.s;
  }
  impoundScene.v = max(7.8, abs(p.v) + 4.2, impoundScene.v);
  positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
}
function clearImpoundPolice() {
  if (
    !impoundScene.active ||
    ['arrived', 'tailing', 'evaded', 're_pursuit', 'ambush_approach', 'ambush_walk', 'ambush_enforce'].includes(
      impoundScene.phase,
    )
  )
    return;
  impoundOfficer.root.visible = false;
  impoundScene.phase = 'clearing';
}
function officerWindowSpot(p) {
  // 优先选右舵主驾侧窗（车身右侧 1.76m、偏车头 +0.9m）；若右侧紧贴桥栏或墙体则自动改走宽敞左侧，绝不穿墙
  const rightX = p.x + 1.76 * cos(p.a) - 0.9 * sin(p.a);
  const rightS = p.s + 0.9 * cos(p.a) + 1.76 * sin(p.a);
  if (isOfficerSpotClear(rightX, rightS)) return { x: rightX, s: rightS };
  const leftX = p.x - 1.76 * cos(p.a) - 0.9 * sin(p.a);
  const leftS = p.s + 0.9 * cos(p.a) - 1.76 * sin(p.a);
  if (isOfficerSpotClear(leftX, leftS)) return { x: leftX, s: leftS };
  return clampOfficerWalkable(rightX, rightS);
}
function stepOfficerAvoidingCars(spot, maxSpd, p, dt) {
  let gx = spot.x,
    gs = spot.s;
  // 若警官与目标点之间直线靠近警车中心，自动向警车外侧绕开，杜绝穿过警车车身
  if (typeof carLocalOffset === 'function') {
    const midX = (impoundScene.offX + gx) * 0.5,
      midS = (impoundScene.offS + gs) * 0.5;
    const locMid = carLocalOffset(midX, midS, impoundScene);
    if (abs(locMid.lat) < 1.35 && abs(locMid.fwd) < 2.85) {
      const side = locMid.lat >= 0 ? 1.85 : -1.85;
      gx = impoundScene.x + side * cos(impoundScene.a) - locMid.fwd * sin(impoundScene.a);
      gs = impoundScene.s + locMid.fwd * cos(impoundScene.a) + side * sin(impoundScene.a);
    }
  }
  const ox = gx - impoundScene.offX,
    os = gs - impoundScene.offS;
  const rem = Math.hypot(ox, os);
  const prevX = impoundScene.offX,
    prevS = impoundScene.offS;
  if (rem > 0.14) {
    const step = min(rem, maxSpd * dt);
    impoundScene.offX += (ox / rem) * step;
    impoundScene.offS += (os / rem) * step;
  }
  if (typeof pushOutOfCar === 'function') {
    let o1 = pushOutOfCar(impoundScene.offX, impoundScene.offS, impoundScene, 1.36, 2.82);
    let o2 = pushOutOfCar(o1.x, o1.s, p, 1.56, 3.06);
    const cl = clampOfficerWalkable(o2.x, o2.s);
    impoundScene.offX = cl.x;
    impoundScene.offS = cl.s;
  }
  const mvX = impoundScene.offX - prevX,
    mvS = impoundScene.offS - prevS;
  const mvDist = Math.hypot(mvX, mvS);
  const distToGoal = Math.hypot(spot.x - impoundScene.offX, spot.s - impoundScene.offS);
  return { mvX, mvS, mvDist, arrived: distToGoal <= 0.24 };
}
function updateImpoundScene(p) {
  if(!impoundScene.active)return;
  const old={x:impoundScene.x,s:impoundScene.s,a:impoundScene.a,phase:impoundScene.phase,mesh:r74PoliceSize};
  updateImpoundSceneLegacy(p);
  if(impoundScene.active&&impoundCar.root.visible&&
     (Math.hypot(impoundScene.x-old.x,impoundScene.s-old.s)>1e-8||abs(angleDiff(impoundScene.a,old.a))>1e-8)&&
     !r74MotionClear(p,'primary',old,impoundScene)){
    Object.assign(impoundScene,{x:old.x,s:old.s,a:old.a,phase:old.phase,v:0});
    positionCar(impoundCar,old.x,old.s,old.a);moveCar(impoundCar,0,0,true,0,0);
  }
}
function updateImpoundSceneLegacy(p) {
  if (!impoundScene.active) return;
  // Legacy pursuit poses are retired; the physics tick migrates them to
  // R55 before any old animation can move a car or trigger a lock.
  if(['tailing','ambush_approach','ambush_walk','ambush_enforce','evaded'].includes(impoundScene.phase)&&(trip.flags.wanted||trip.flags.trapped)&&!trip.flags.impounded)return;
  const now = performance.now() * 0.001;
  const dt = impoundScene.lastT === null ? 0.016 : sat(now - impoundScene.lastT, 0, 0.08);
  impoundScene.lastT = now;
  if (impoundScene.phase === 'evaded') {
    impoundCar.root.visible = false;
    impoundOfficer.root.visible = false;
    return;
  }
  // 警灯红蓝交替爆闪
  if(typeof r40PoliceVisual==='undefined'||!r40PoliceVisual.ownsBeacons()){
  const flashA = sin(now * 14) > 0;
  if (impoundBeacons.length === 2) {
    impoundBeacons[0].material = flashA ? lampOn : unlit(0x521218);
    impoundBeacons[1].material = !flashA ? unlit(0x2e8eff) : unlit(0x162b4d);
  }
  if (impoundHalos.length === 2) {
    impoundHalos[0].material.opacity = flashA ? 0.85 : 0.12;
    impoundHalos[1].material.opacity = !flashA ? 0.78 : 0.12;
  }
  }
  if (impoundScene.phase === 'approaching') {
    impoundScene.sirenCool -= dt;
    if (impoundScene.sirenCool <= 0) {
      impoundScene.sirenCool = 3.2;
      if (typeof playPoliceSiren === 'function') playPoliceSiren(1, 0.9);
    }
    const dx = impoundScene.targetX - impoundScene.x,
      ds = impoundScene.targetS - impoundScene.s;
    const rem = Math.hypot(dx, ds);
    const goalV = rem < 0.7 ? 0 : min(9.8, max(2.6, sqrt(rem * 5.8)));
    impoundScene.v = toward(impoundScene.v, goalV, dt * 6.8);
    if (rem > 0.35 && impoundScene.v > 0.05) {
      const step = min(rem, impoundScene.v * dt);
      impoundScene.x += (dx / rem) * step;
      impoundScene.s += (ds / rem) * step;
      if (impoundScene.zone === 'hill') {
        const dNow = max(130, -impoundScene.x);
        impoundScene.s = centerS(dNow) + 1.6;
        impoundScene.a = bearing(dNow) + PI;
      } else {
        impoundScene.a = Math.atan2(-dx, ds);
      }
    } else {
      impoundScene.a = impoundScene.targetA;
      impoundScene.v = 0;
      spawnOfficerAtCruiser(p);
      impoundScene.phase = 'officer_walk';
    }
    positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
    moveCar(impoundCar, impoundScene.v, 0, rem < 4.5, 0, dt);
  } else if (impoundScene.phase === 'officer_walk') {
    positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
    moveCar(impoundCar, 0, 0, true, 0, dt);
    const spot = officerWindowSpot(p);
    const mv = stepOfficerAvoidingCars(spot, 1.25, p, dt);
    impoundScene.offPhase += (mv.mvDist * tau) / 1.05;
    const oy = gradeY(-impoundScene.offX) + garageDepth(-impoundScene.offX, impoundScene.offS) + 0.03;
    impoundOfficer.root.position.set(impoundScene.offX, oy, -impoundScene.offS);
    if (!mv.arrived && mv.mvDist > 0.002) {
      impoundOfficer.root.rotation.y = Math.atan2(-mv.mvX, mv.mvS);
      impoundOfficer.walk(impoundScene.offPhase, 1);
    } else {
      impoundOfficer.root.rotation.y = Math.atan2(-(p.x - impoundScene.offX), p.s - impoundScene.offS);
      impoundOfficer.walk(impoundScene.offPhase, 0);
    }
  } else if (impoundScene.phase === 'enforcing' || impoundScene.phase === 'arrived' || impoundScene.phase === 'ambush_enforce') {
    positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
    moveCar(impoundCar, 0, 0, true, 0, dt);
    const spot = officerWindowSpot(p);
    const mv = stepOfficerAvoidingCars(spot, 1.75, p, dt);
    const oy = gradeY(-impoundScene.offX) + garageDepth(-impoundScene.offX, impoundScene.offS) + 0.03;
    impoundOfficer.root.position.set(impoundScene.offX, oy, -impoundScene.offS);
    if (!mv.arrived && mv.mvDist > 0.002) {
      impoundScene.offPhase += (mv.mvDist * tau) / 1.05;
      impoundOfficer.root.rotation.y = Math.atan2(-mv.mvX, mv.mvS);
      impoundOfficer.walk(impoundScene.offPhase, 1);
    } else {
      impoundScene.enforceTime += dt;
      impoundOfficer.root.rotation.y = Math.atan2(-(p.x - impoundScene.offX), p.s - impoundScene.offS);
      if (typeof impoundOfficer.enforce === 'function') impoundOfficer.enforce(impoundScene.enforceTime);
      else impoundOfficer.walk(0, 0);
      if (!impoundScene.snapTaken && impoundScene.enforceTime >= 0.9) {
        impoundScene.snapTaken = true;
        window._captureArrestSnap = true;
      }
    }
  } else if (impoundScene.phase === 'tailing') {
    impoundScene.chaseTime += dt;
    const dist = Math.hypot(impoundScene.x - p.x, impoundScene.s - p.s);
    const vol = sat(1 - (dist - 10) / 38, 0, 1);
    impoundScene.sirenCool -= dt;
    if (impoundScene.sirenCool <= 0) {
      impoundScene.sirenCool = 2.35;
      if (vol > 0.05 && typeof playPoliceSiren === 'function') playPoliceSiren(1, vol);
    }
    if (dist >= 48 && impoundScene.chaseTime >= 2.2) {
      impoundScene.phase = 'evaded';
      impoundCar.root.visible = false;
      return;
    }
    let gx, gs;
    if (p.x < -130) {
      const dTrail = max(126, -p.x - 6.0);
      gx = -dTrail;
      gs = centerS(dTrail) + 0.3;
    } else {
      const latOffset = p.x > 0.1 ? -2.85 : 2.95;
      const trail = -5.4;
      gx = p.x + latOffset * cos(p.a) - trail * sin(p.a);
      gs = p.s + trail * cos(p.a) + latOffset * sin(p.a);
    }
    const gClamped = clampCruiserPose(gx, gs, p.a);
    const dx = gClamped.x - impoundScene.x,
      ds = gClamped.s - impoundScene.s;
    const rem = Math.hypot(dx, ds);
    const maxChaseSpd = p.x < -130 ? 4.4 : 6.2;
    const goalV = rem < 0.8 ? min(maxChaseSpd, abs(p.v)) : min(maxChaseSpd, max(3.6, rem * 0.9));
    impoundScene.v = toward(impoundScene.v, goalV, dt * 4.2);
    if (rem > 0.25 && impoundScene.v > 0.05) {
      const step = min(rem, impoundScene.v * dt);
      impoundScene.x += (dx / rem) * step;
      impoundScene.s += (ds / rem) * step;
      const desiredA = rem > 2.4 ? Math.atan2(-dx, ds) : p.a;
      impoundScene.a += angleDiff(desiredA, impoundScene.a) * min(1, dt * 5.0);
    } else {
      impoundScene.a += angleDiff(p.a, impoundScene.a) * min(1, dt * 5.0);
    }
    const sep = separateCruiserFromPlayer(impoundScene.x, impoundScene.s, impoundScene.a, p);
    impoundScene.x = sep.x;
    impoundScene.s = sep.s;
    positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
    moveCar(impoundCar, impoundScene.v, 0, abs(p.v) < 1.2 && rem < 2.2, 0, dt);
  } else if (impoundScene.phase === 're_pursuit') {
    impoundScene.chaseTime += dt;
    const dist = Math.hypot(impoundScene.x - p.x, impoundScene.s - p.s);
    const vol = sat(1 - (dist - 8) / 30, 0.22, 1);
    impoundScene.sirenCool -= dt;
    if (impoundScene.sirenCool <= 0) {
      impoundScene.sirenCool = 2.2;
      if (typeof playPoliceSiren === 'function') playPoliceSiren(1, vol);
    }
    // 只有玩家真正加速超过约 21 km/h（山路 15 km/h）才能再次甩开；停车或慢行时警车果断逼近并绕前截停
    const escapeV = p.x < -130 ? 4.2 : 5.8;
    if (abs(p.v) > escapeV && dist > 8.0) {
      impoundScene.phase = 'tailing';
      impoundScene.chaseTime = 0;
      return;
    }
    const wp = computeOvertakeWaypoint(p);
    const dx = wp.x - impoundScene.x,
      ds = wp.s - impoundScene.s;
    const rem = Math.hypot(dx, ds);
    const approachSpd = max(abs(p.v) + 3.6, p.x < -130 ? 6.2 : 8.8);
    impoundScene.v = toward(impoundScene.v, min(approachSpd, max(4.8, rem * 1.25)), dt * 6.4);
    if (rem > 0.3) {
      const step = min(rem, impoundScene.v * dt);
      impoundScene.x += (dx / rem) * step;
      impoundScene.s += (ds / rem) * step;
      impoundScene.a += angleDiff(Math.atan2(-dx, ds), impoundScene.a) * min(1, dt * 6.0);
    }
    const sep = separateCruiserFromPlayer(impoundScene.x, impoundScene.s, impoundScene.a, p, true);
    impoundScene.x = sep.x;
    impoundScene.s = sep.s;
    positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
    moveCar(impoundCar, impoundScene.v, 0, false, 0, dt);
    if (dist < 12.5 && abs(p.v) <= escapeV) {
      startFrontAmbush(p);
    }
  } else if (impoundScene.phase === 'ambush_approach') {
    impoundScene.ambushTime = (impoundScene.ambushTime || 0) + dt;
    impoundScene.sirenCool -= dt;
    if (impoundScene.sirenCool <= 0) {
      impoundScene.sirenCool = 2.2;
      if (typeof playPoliceSiren === 'function') playPoliceSiren(2, 1);
    }
    const useWay = impoundScene.wayX !== null && impoundScene.wayS !== null;
    const breakFreeV = p.x < -130 ? 4.8 : 6.6;
    const distP = Math.hypot(impoundScene.x - p.x, impoundScene.s - p.s);
    if (useWay && abs(p.v) > breakFreeV && distP > 8.5) {
      impoundScene.phase = 'tailing';
      impoundScene.chaseTime = 0;
      return;
    }
    // 动态更新过道与车前斜横封堵点，确保低速滑行的玩家同样被稳稳超车截停
    if (useWay) {
      const wp = computeOvertakeWaypoint(p);
      impoundScene.wayX = wp.x;
      impoundScene.wayS = wp.s;
    }
    const poseT = computeFrontBlockPose(p);
    impoundScene.targetX = poseT.x;
    impoundScene.targetS = poseT.s;
    impoundScene.targetA = poseT.a;

    const gx = useWay ? impoundScene.wayX : impoundScene.targetX;
    const gs = useWay ? impoundScene.wayS : impoundScene.targetS;
    const dx = gx - impoundScene.x,
      ds = gs - impoundScene.s;
    const rem = Math.hypot(dx, ds);
    const fwdNow = (impoundScene.s - p.s) * cos(p.a) - (impoundScene.x - p.x) * sin(p.a);
    // 兜底：若在极窄弯道绕行超过 3.8 秒且玩家仍低速/停车，直接进入最后切前锁车，绝不僵持在后方
    if (useWay && (rem < 2.1 || fwdNow > 1.8 || (impoundScene.ambushTime > 3.2 && abs(p.v) < breakFreeV))) {
      impoundScene.wayX = null;
      impoundScene.wayS = null;
    } else if (!useWay && (rem < 1.65 || (impoundScene.ambushTime > 4.6 && distP < 11.5))) {
      if (typeof lockInterceptedPlayer === 'function') lockInterceptedPlayer(p);
      if (rem < 0.5 || impoundScene.ambushTime > 5.8) {
        impoundScene.x = impoundScene.targetX;
        impoundScene.s = impoundScene.targetS;
        impoundScene.a = impoundScene.targetA;
        impoundScene.v = 0;
        spawnOfficerAtCruiser(p);
        impoundScene.phase = 'ambush_walk';
      } else {
        const step = min(rem, max(3.6, impoundScene.v) * dt);
        impoundScene.x += (dx / rem) * step;
        impoundScene.s += (ds / rem) * step;
        impoundScene.a += angleDiff(impoundScene.targetA, impoundScene.a) * min(1, dt * 8.5);
      }
    } else {
      const goalV = useWay
        ? max(abs(p.v) + 4.8, 10.2)
        : min(max(abs(p.v) + 4.6, 10.0), max(3.8, sqrt(rem * 7.2)));
      impoundScene.v = toward(impoundScene.v, goalV, dt * 9.0);
      const step = min(rem, impoundScene.v * dt);
      impoundScene.x += (dx / rem) * step;
      impoundScene.s += (ds / rem) * step;
      const desiredA = rem < 2.2 && !useWay ? impoundScene.targetA : Math.atan2(-dx, ds);
      impoundScene.a += angleDiff(desiredA, impoundScene.a) * min(1, dt * 7.5);
    }
    const sep = separateCruiserFromPlayer(impoundScene.x, impoundScene.s, impoundScene.a, p, true);
    impoundScene.x = sep.x;
    impoundScene.s = sep.s;
    positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
    moveCar(impoundCar, impoundScene.v, 0, !useWay && rem < 3.5, 0, dt);
  } else if (impoundScene.phase === 'ambush_walk') {
    positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
    moveCar(impoundCar, 0, 0, true, 0, dt);
    const spot = officerWindowSpot(p);
    const mv = stepOfficerAvoidingCars(spot, 1.55, p, dt);
    impoundScene.offPhase += (mv.mvDist * tau) / 1.05;
    const oy = gradeY(-impoundScene.offX) + garageDepth(-impoundScene.offX, impoundScene.offS) + 0.03;
    impoundOfficer.root.position.set(impoundScene.offX, oy, -impoundScene.offS);
    if (!mv.arrived && mv.mvDist > 0.002) {
      impoundOfficer.root.rotation.y = Math.atan2(-mv.mvX, mv.mvS);
      impoundOfficer.walk(impoundScene.offPhase, 1);
    } else {
      impoundOfficer.root.rotation.y = Math.atan2(-(p.x - impoundScene.offX), p.s - impoundScene.offS);
      impoundScene.phase = 'ambush_enforce';
      impoundScene.enforceTime = 0;
      impoundScene.snapTaken = false;
    }
  } else if (impoundScene.phase === 'clearing') {
    impoundScene.v = toward(impoundScene.v, 6.2, dt * 4.0);
    impoundScene.x -= sin(impoundScene.a) * impoundScene.v * dt;
    impoundScene.s += cos(impoundScene.a) * impoundScene.v * dt;
    positionCar(impoundCar, impoundScene.x, impoundScene.s, impoundScene.a);
    moveCar(impoundCar, impoundScene.v, 0, false, 0, dt);
    if (Math.hypot(impoundScene.x - p.x, impoundScene.s - p.s) > 62) resetImpoundScene();
  }
}
