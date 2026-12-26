'use strict';
// 坐标 u 沿主路，v 指向左侧停车区。每一处使用独立的角点判定。
const places = [
  ['river', '鸭川河畔', 13, 6.12, '河畔停车区', '流水与堤岸步道'],
  ['mall', '四条河原町', 65, 12.6, '商场 B1', '地下一层 · 步行前往商场'],
  ['gion', '八坂神社 · 祇园', 150, 10, '外围停车场', '神社与花见小路请步行参观'],
  ['coin', '格子町', 250, 9.6, '投币停车场', '木格窗与町屋'],
  ['gas', '东山给油所', 330, 9, '加油站', '停在油泵旁，挂 P 后按 I 熄火'],
  ['garden', '青枫庭院', 470, 9.7, '庭院停车场', '石灯、青枫与踏石小径'],
  ['street', '竹影小径', 550, 4.6, '路边车位', '在竹林边稍作停留'],
  ['hachiman','八幡神社',640,10,'神社外围停车场','白墙石垣、朱红鸟居 · 参道请步行'],
  ['ninen','二年坂',590,10,'传统街停车区','陶艺坡道 · 20公里限速'],
  ['sannen','三年坂',115,10,'传统街停车区','茶屋塔影 · 20公里限速'],
  ['peak','清水寺 · 东山观景台',934,0,'山景停车场','清水寺观景 · 安全掉头后返程'],
].map(([id, name, d, offset, kind, desc]) => ({
  id,
  name,
  d,
  offset,
  kind,
  desc,
  rate: PRICES.rates[id],
  r22New:loopR26.ids.includes(id)||id==='hachiman',
  r26:loopR26.ids.includes(id),
  s: id === 'river' ? 13 : id === 'peak' ? 262.1 : (loopR26.ids.includes(id)?loopR26.siteS(id)+offset:lineS(d)-offset),
  x: id === 'river' ? -offset : -d,
  angle: id === 'river' || id === 'peak' ? 0 : loopR26.ids.includes(id)?-PI/2:PI / 2,
}));
const lineLots = places.slice(1, -1).filter(b=>!b.r26),
  sights = ['river','mall','gion','coin','garden','street','hachiman','peak','ninen','sannen'].map(id=>places.find(b=>b.id===id));
const archivedSites=[['temple','历史 · 旧清水寺'],['fushimi','历史 · 伏见稻荷'],['kinkaku','历史 · 金阁寺'],['arashiyama','历史 · 岚山']].map(([id,name])=>({id,name,kind:'旧线路相册',rate:PRICES.rates[id],archived:true}));
const albumSights=[...sights,...archivedSites],spotBy=id=>places.find(b=>b.id===id)||archivedSites.find(b=>b.id===id);
const activeVisitCount=(t=trip)=>sights.filter(b=>t.visited.includes(b.id)).length;
const atU = (p, b) => (b.id === 'river' ? p.s - b.d : b.r26?p.x+b.d:-p.x-b.d);
const sideV = (d, s) => lineS(d) - s;
function inBay(p, b) {
  if (!b || abs(p.x - b.x) > 5 || abs(p.s - b.s) > 5) return false;
  if (b.id === 'peak') return parkStatus(p).inside;
  let t = angleDiff(p.a, b.angle),
    l = abs(cos(t)),
    m = abs(sin(t)),
    cross = b.angle ? abs(p.s - b.s) : abs(p.x - b.x),
    along = b.angle ? abs(p.x - b.x) : abs(p.s - b.s);
  return m < 0.205 && along + 2.475 * l + 0.975 * m <= 3.65 && cross + 0.975 * l + 2.475 * m <= 1.825;
}
function bayAt(p) {
  return places.find((b) => inBay(p, b));
}
function inLot(p) {
  if(loopR26.lotAt(p))return loopR26.lotAt(p);
  if(loopR26.branch(p)&&p.s>centerS(-p.x)+12)return null;
  if (p.x < -LOT + 1) return spotBy('peak');
  if (p.s < 25 && p.s > -13 && p.x < -4.43) return places[0];
  let d = -p.x;
  return lineLots.find((b) => abs(d - b.d) < 20 && sideV(d, p.s) > (b.id === 'street' ? 2.3 : 3.1));
}
function roadExtension(d, s) {
  if (d < 40 || d > Math.max(...lineLots.map(b=>b.d)) + 22) return false;
  let b = lineLots.find((b) => abs(d - b.d) < (b.id === 'mall' ? 19.25 : 19.55));
  if (!b) return false;
  let v = sideV(d, s),
    u = d - b.d;
  if (v < 0 || v > b.offset + (b.id === 'street' ? 1.97 : b.id === 'mall' ? 5.25 : 5.6)) return false;
  if (b.id === 'street') return true;
  if (b.id === 'mall' && v > 8.1 && abs(u) > 19.05) return false;
  if (v > b.offset + 2.13 && abs(u + 8.4) < 2.65) return false;
  if (abs(u) < 1.05 && (abs(v - 4.6) < 0.64 || (b.id === 'gas' && abs(v - 11.64) < 0.66))) return false;
  return true;
}
function garageDepth(d, s) {
  return abs(d - 65) < 20 ? -2.35 * ease((230 - s - 2.73) / 8.3) : 0;
}
function nearStop(p) {
  let lot = inLot(p);
  if (lot) return lot;
  if(loopR26.branch(p))return places.find(b=>b.r26&&p.s>loopR26.siteS(b.id)-2.7&&p.s<loopR26.siteS(b.id)+3.8&&atU(p,b)>=-59&&atU(p,b)<3&&abs(angleDiff(p.a,-PI/2))<.7);
  if (p.x < -895) return spotBy('peak');
  if (p.s < 21 && abs(p.x) < 15) return places[0];
  if (p.s < 180 && p.x > -15) return;
  return lineLots.find((b) => atU(p, b) >= -59 && atU(p, b) < 3);
}
let trip;
function newTrip(mode = 'standard') {
  return {
    mode,
    r26Version:1,r27Version:1,r27bVersion:1,r27cVersion:1,
    visited: [],
    stops: [],
    latch: null,
    active: null,
    epoch: 0,
    time: 0,
    km: 0,
    amount: PRICES.start[mode] ?? PRICES.start.standard,
    depositDeducted: 0,
    fuel: PRICES.tank * (mode === 'master' ? 0.45 : PRICES.initial),
    ledger: [],
    infractions: [],
    track: [],
    log: [],
    flags: {},
    ended: '',
    route: [],
    photos: {},
    r17Checkins: {},
    r17Plan: typeof tourR17==='undefined'?'free':tourR17.startPlan(),
    leg: 0,
  };
}
function beginJourney(p, run, begin) {
  trip = newTrip(run ? 'demo' : typeof modeChoice === 'string' ? modeChoice : 'standard');
  Object.assign(p, {
    hand: false,
    engine: true,
    stopTime: 0,
    parked: '',
    entry: '',
    leaving: false,
    reverseOK: false,
  });
}
function chooseGear(p, key) {
  if (abs(p.v) > 0.04) {
    flash('按 S 停稳后操作');
    return;
  }
  p.v = 0;
  p.gas = 0;
  p.brake = 0;
  if (key === 'KeyP') {
    p.gear = p.gear === 0 ? 1 : 0;
    p.parkAssist = false;
    p.guided = false;
    flash(p.gear ? '前进挡 D' : '驻车挡 P');
  }
  if (key === 'KeyB') {
    p.hand = !p.hand;
    flash(p.hand ? '驻车制动已开启' : '驻车制动已释放');
  }
  if (key === 'KeyI') {
    if (p.gear !== 0) return flash('请先挂 P 挡');
    if (!p.engine && trip.fuel <= 0) return flash('请先加油');
    p.engine = !p.engine;
    if (trip.active?.id === 'gas' && !p.engine) trip.active.pump = true;
    flash(p.engine ? '发动机已启动' : '发动机已关闭');
  }
}
// 入口引导和按键使用相同的边界，给减速、转向及道闸留足距离。
function entryMargin(p, b) {
  if (b.id === 'river') return -atU(p, b) - 7;
  return -atU(p, b) - max(19, 12 + abs(p.v) * 1.15);
}
function canEnter(p, b) {
  if (
    !b ||
    b.id === 'peak' ||
    p.home ||
    (trip.leg === 1&&!b.r26) ||
    p.entry ||
    p.gear !== 1 ||
    p.hand ||
    !p.engine ||
    inLot(p)
  )
    return false;
  const river = b.id === 'river';
  return (
    (river || (p.turn && p.x < -11)) &&
    entryMargin(p, b) >= 0 &&
    abs(angleDiff(p.a, river ? 0 : b.r26?-PI/2:bearing(-p.x))) < 0.56 &&
    (river ? p.x < 0 : abs(p.s - (b.r26?loopR26.siteS(b.id):lineS(-p.x))) < 2.8)
  );
}
function chooseStop(p) {
  let b = nearStop(p);
  if (p.entry && !p.parked && !inBay(p, b)) {
    p.entry = '';
    p.leaving = false;
    return flash('已取消停车引导');
  }
  if (!b || b.id === 'peak') return flash('请在沿途的停车提示出现时按 G');
  if (p.gear !== 1 || p.hand || !p.engine) return flash('请先启动、挂 D 挡并释放驻车制动');
  const leaving = inBay(p, b) || p.parked === b.id;
  if (!leaving && !canEnter(p, b))
    return flash(
      trip.leg === 1 ? '返程请按 T 引导至起点' : '当前无法接入停车引导，请手动驶入或沿主路继续',
    );
  p.leaving = leaving;
  p.entry = b.id;
  p.home=false;
  p.guided = false;
  flash(leaving ? '按住 W 并回主路' : '按住 W 驶入标线车位 · A/D 接管');
}
function bayPath(b, u, exit) {
  let river = b.id === 'river',
    far = river ? 12 : 19;
  let z = ease((far - abs(u)) / (far - 3.1));
  if (!exit && u > 0) z = 1;
  return river ? [-mix(2,b.offset,z),b.d+u] : b.r26?[-b.d+u,loopR26.siteS(b.id)+z*b.offset]:[-b.d-u,lineS(b.d+u)-z*b.offset];
}
function stopSteer(p, control, manual) {
  let b = spotBy(p.entry);
  if (!b || p.gear !== 1) return;
  if (manual) {
    p.entry = '';
    p.leaving = false;
    return;
  }
  let river = b.id === 'river',
    u = atU(p, b),
    exit = p.leaving,
    far = river ? 12 : 19;
  if (exit && u >= far + 0.45) {
    p.entry = '';
    p.leaving = false;
    return;
  }
  let q = bayPath(b, u + (river ? 2.72 : 3.19), exit);
  let x = p.x - q[0],
    s = q[1] - p.s,
    da = angleDiff(Math.atan2(x, s), p.a);
  let goal = exit ? 3.08 : min(u < -23 ? 5 : 3, sqrt(2 * max(0, -u)), max(0, -u) * 1.2);
  if (!exit && u > -0.12) goal = 0;
  let a = pedal(p, { goal, steer: Math.atan((5.94 * sin(da)) / max(1.9, Math.hypot(x, s))) });
  control.steer = a.steer;
  control.gas = min(+!!keys.KeyW, a.gas);
  control.brake = max(+!!keys.KeyS, a.brake);
}
function visitStep(p, dt) {
  if (trip.mode === 'demo' || trip.ended) return;
  const b = abs(p.v) < 0.001 ? bayAt(p) : null;
  if (!b) {
    p.parked = '';
    p.stopTime = 0;
    return;
  }
  p.parked = b.id;
  if (b.id === 'peak' && !p.reverseOK) {
    p.stopTime = 0;
    return;
  }
  if (p.gear !== 0 || !p.hand) {
    p.stopTime = 0;
    return;
  }
  p.stopTime += dt;
  // 同一仿真步更新计费、相册和返程。防止 2.99999999998 秒时先暂停了驾驶。
  if (p.stopTime >= 3 - 1e-7) p.stopTime = 3;
  if (p.stopTime < 3 || trip.latch === b.id || b.id === 'gas') return;
  trip.latch = b.id;
  p.entry = '';
  p.leaving = false;
  if (!trip.stops.includes(b.id)) trip.stops.push(b.id);
  if (!settleStop(b) || trip.ended) return;
  flash(trip.visited.includes(b.id)?'已游览 · 点「下车」重温或拍照打卡':'已停稳 · 点「下车」查看相册、讲解及打卡',3.2);
}

function garagePitch(d, s) {
  return Math.atan((garageDepth(d, s + 0.35) - garageDepth(d, s - 0.35)) / 0.7);
}
