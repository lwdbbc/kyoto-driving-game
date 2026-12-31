'use strict';
// 局部坐标，d 沿街巷前进，v 指向停车后车头的朝向。距离均以米计。
const HILL_START = 130,
  LOT = 920,
  LOT_S = 272;
const bends = [
  [130, 230],
  [173, 230],
  [221, 250],
  [269, 250],
  [308, 226],
  [348, 226],
  [378, 249],
  [407, 249],
  [453, 285],
  [498, 285],
  [536, 256],
  [572, 256],
  [613, 290],
  [661, 290],
  [693, 270],
  [738, 270],
  [774, 241],
  [806, 241],
  [856, 272],
  [920, 272],
];
function hillS(d) {
  for (let i = 1; i < bends.length; i++) {
    const [end, b] = bends[i];
    if (d <= end) {
      const [start, a] = bends[i - 1];
      return mix(a, b, ease((d - start) / (end - start)));
    }
  }
  return LOT_S;
}
// 路线剩余距离按弯道与坡面中心线的实际长度近似，用于中控导航。
const remaining = new Float32Array(LOT + 1);
for (let d = LOT - 1; d >= 0; d--)
  remaining[d] = remaining[d + 1] + Math.hypot(1, hillS(d + 1) - hillS(d), gradeY(d + 1) - gradeY(d));
function gradeY(d) {
  return 8.1 * ease((d - 159) / 243) + 7.7 * ease((d - 417) / 228) + 10.7 * ease((d - 658) / 228);
}
function incline(d) {
  return Math.atan((gradeY(d + 2) - gradeY(d - 2)) / 4);
}
function slope(d) {
  return (hillS(d + 0.4) - hillS(d - 0.4)) / 0.8;
}
function bearing(d) {
  return Math.atan2(1, slope(d));
}
function angleDiff(a, b) {
  return Math.atan2(sin(a - b), cos(a - b));
}
// R27D: wider marked two-way approach between Hachiman and junction B.
const bWiden=d=>ease((d-612)/20)*(1-ease((d-705)/25));
function roadHalf(d) {
  return (
    2.86 + 1.45*bWiden(d) +
    1.94 * (1 - ease((d - 130) / 40)) +
    0.45 * ease((d - 830) / 44) +
    0.15 * cos((d - 170) * 0.035) * ease((d - 150) / 25)
  );
}
function centerS(d) {
  return hillS(d) + 2 * (1 - ease((d - 130) / 40));
}
function laneOffset(d) {
  return -0.49 * ease((d - 135) / 46) * (1 - ease((d - 865) / 35));
}
function lineS(d) {
  return hillS(d) + laneOffset(d)-1.35*bWiden(d)*Math.hypot(1,slope(d));
}
function downLineS(d){return centerS(d)+(.7+1.22*bWiden(d))*Math.hypot(1,slope(d));}
function guideDown(p){let d=-p.x,k=max(3.2,abs(p.v)*.85)/Math.hypot(1,slope(d)),z=d-k,s=hillMeetR24.assistLine(p,z,downLineS(z),-1),delta=angleDiff(Math.atan2(-k,s-p.s),p.a);return {goal:hillSpeed(d,-1),steer:Math.atan(5.94*sin(delta)/max(3,Math.hypot(k,s-p.s)))};}
function roadSpan(d) {
  return roadHalf(d) * Math.hypot(1, slope(d));
}
const stages = [
  [130, '东岸商店街'],
  [244, '东山 · 花见小路'],
  [370, '白壁石巷'],
  [488, '青枫庭院'],
  [603, '竹影小径'],
  [675, '东山石阶'],
  [745, '东山林道'],
  [815, '山麓町屋'],
  [885, '东山松林'],
  [920, '清水寺 · 东山观景台'],
  [999, '山景停车场'],
];
function sectionName(d) {
  return stages.find((s) => d < s[0])?.[1] || '山景停车场';
}
// Reserved open highland corridor; preserve parking and heritage sites.
function r28OpenHill(d){return d>=270&&d<390&&abs(d-330)>25||d>=495&&d<616&&abs(d-550)>22||d>=725&&d<865;}
function legacyHillSpeed(d) {
  let bend = abs(angleDiff(bearing(d + 9), bearing(d - 3)));
  let scenic = (d > 390 && d < 489) || (d > 620 && d < 711);
  // Posted 40 is a ceiling, not permission to take blind hill bends at 40.
  if(r28OpenHill(d)){let q=max(bend,abs(angleDiff(bearing(d+16),bearing(d-16))));return min(9.35,9.35-6.2*min(1,q*1.75),d>LOT-28?3.26:9.35);}
  return min(scenic ? 4.29 : 5.03, 5.35 - 2.78 * min(0.89, bend), d > LOT - 28 ? 3.26 : 6);
}
// R45 actual lane curvature and braking preview instead of scenic-section speed.
function r45CurvePace(heading,at,dir,metres,ceiling,comfort=1.25){
  let target=ceiling;
  for(const ahead of [0,4,9,16,24,35,48]){
    const q=at+dir*ahead,span=3;
    const da=abs(angleDiff(heading(q+span),heading(q-span)));
    const curvature=da/max(.1,metres(q-span,q+span));
    const curve=curvature<.001?ceiling:sqrt(comfort/curvature);
    target=min(target,sqrt(curve*curve+2*.95*max(0,metres(at,q)-4)));
  }
  return target;
}
// R91: build a continuous speed envelope along the actual lane. The old
// sparse 4/9/16/24/35/48m preview with a 0.11g lateral cap and 0.95m/s²
// deceleration suppressed even straight stretches between hill bends.
// 0.20g curve load and 2.2m/s² preview braking are normal touring values;
// preserve terminal/parking and signal/pedestrian/vehicle constraints.
const r91HillPace=[null,null];
function hillSpeed(d,dir=1){
  const idx=dir>0?0:1;
  if(!r91HillPace[idx]){
    const line=dir>0?lineS:downLineS;
    const hd=z=>Math.atan2(2,line(z+1)-line(z-1));
    const ceiling=40/3.6-.075,comfort=2.0,decel=2.2;
    const start=120,end=LOT+25;
    const v=new Float32Array(end-start+1);
    for(let q=start;q<=end;q++){
      const k=abs(angleDiff(hd(q+3),hd(q-3)))/Math.hypot(6,line(q+3)-line(q-3));
      let goal=k<.001?ceiling:min(ceiling,sqrt(comfort/k));
      if(q>LOT-38&&dir>0)goal=min(goal,sqrt(2.7**2+2*.95*max(0,LOT-10-q)));
      if(q>=LOT-10)goal=min(goal,2.7);
      v[q-start]=goal;
    }
    // Walking back from the upcoming curve gives a continuous, physically
    // attainable braking envelope; no fixed scenic section cap.
    for(let q=dir>0?end-1:start+1;dir>0?q>=start:q<=end;q-=dir){
      const dist=Math.hypot(1,line(q+dir)-line(q));
      v[q-start]=min(v[q-start],sqrt(v[q+dir-start]**2+2*decel*dist));
    }
    r91HillPace[idx]=v;
  }
  const v=r91HillPace[idx],q=sat(d-120,0,v.length-1),i=Math.floor(q);
  return mix(v[i],v[min(v.length-1,i+1)],q-i);
}
function guideHill(x, s, a, v) {
  const d = -x,
    k = max(3.35, abs(v) * 0.85) / Math.hypot(1, slope(d));
  const targetS=typeof hillMeetR24!=='undefined'?hillMeetR24.assistLine(state,d+k,lineS(d+k),1):lineS(d+k);
  let turn = angleDiff(Math.atan2(k, targetS - s), a);
  return Math.atan((5.94 * sin(turn)) / max(3, Math.hypot(k, targetS - s)));
}
function laneClear(d, s) {
  if (d >= LOT - 1 && d <= LOT + 31.45 && s > LOT_S - 14.4 && s < LOT_S + 10.95) {
    // 侧边已停车辆、挡车石和眺望台边栏。
    const u = d - LOT,
      v = s - LOT_S;
    if (v < -12.86 && u > 3 && u < 25) return false;
    if (v < -7.1 && v > -12.96 && [6.8, 21.2].some((t) => abs(u - t) < 1.06)) return false;
    if (u > 26.16 && u < 31.23 && v > -5.21 && v < -3.19) return false;
    if (u > 5 && u < 12 && v > 6.15) return false;
    return true;
  }
  return d < LOT && d >= 129.9 && abs(s - centerS(d)) < roadSpan(d) - 0.075;
}
function carBox(p) {
  let out = [];
  for (let a of [-2.475, 0, 2.475])
    for (let b of [-0.975, 0.975]) {
      out.push([-p.x - LOT + a * sin(p.a) - b * cos(p.a), p.s - LOT_S + a * cos(p.a) + b * sin(p.a)]);
    }
  return out;
}
function parkStatus(p) {
  let u = -p.x - LOT,
    v = p.s - LOT_S,
    dev = angleDiff(p.a, 0),
    bounds = carBox(p);
  let side = min(...bounds.map(([x]) => 1.8 - abs(x - 14)));
  let back = min(...bounds.map(([, y]) => y + 13.05));
  let nose = min(...bounds.map(([, y]) => -6.72 - y));
  let inside = side >= 0 && back >= 0 && nose >= 0 && abs(dev) < 0.13963;
  let sensor = Infinity;
  for (let [x, y] of bounds.slice(0, 2)) {
    if (y < -5.8 && abs(x - 14) < 3.7) sensor = min(sensor, x - 12.2, 15.8 - x, y + 12.88);
    if (abs(x - 14) < 4 && y < -9.5) sensor = min(sensor, y + 13.05);
  }
  return { u, v, dev, inside, side, back, nose, sensor };
}
// 倒车路径由一段直线、半径 6 米的四分之一圆弧及车位内的直线组成。
const ARC = 3 * PI;
function backPath(q) {
  if (q < 0) return [20 - q, 0];
  if (q > ARC) return [14, -6 - (q - ARC)];
  let a = q / 6;
  return [20 - 6 * sin(a), 6 * cos(a) - 6];
}
function reverseControl(p) {
  let { u, v } = parkStatus(p);
  let q = u > 20 ? 20 - u : v < -6 ? ARC - v - 6 : 6 * Math.atan2(20 - u, 6 + v);
  let [x, y] = backPath(q + 2.38);
  let da = angleDiff(Math.atan2(u - x, v - y), p.a);
  let steer = Math.atan((-5.94 * sin(da)) / max(1.8, Math.hypot(x - u, y - v)));
  let left = ARC + 3.98 - q;
  let target = min(1.49, sqrt(max(0, left) * 1.4), max(0, left) * 1.18);
  if (left < 0.14) target = 0;
  return { steer, goal: target };
}
function forwardControl(p) {
  let d = -p.x,
    steer = guideHill(p.x, p.s, p.a, p.v),
    gap = LOT + 22.1 - d;
  let goal = min(hillSpeed(d), sqrt(2.2 * max(0, gap)), max(0, gap) * 1.31);
  if (gap < 0.16) goal = 0;
  return { steer, goal };
}
function pedal(p, plan) {
  let speed = abs(p.v),
    gain = p.gear < 0 ? 0.255 : 0.125;
  return {
    steer: plan.steer,
    gas: plan.goal === 0 ? 0 : sat((plan.goal - speed) * 1.23 + gain),
    brake: plan.goal === 0 ? 0.74 : sat((speed - plan.goal) * 0.64),
  };
}
// R90: one forward-road cruise actuator for both full automation and
// the selected semi-assist. An open road target is an actual steady speed,
// not a target with a fixed .125 accelerator bias that settles below it.
// Parking and reverse keep the established low-speed pedal profile.
// Shared forward tractive effort. A normal automatic downshift supplies
// reserve acceleration on short open hill straights; sport/manual and
// parking/reverse retain their original engine model.
function touringDriveForce(p,v) {
  const ordinary=3.16*(1-v/16.2);
  if(p.gear!==1||trip.mode==='demo'||p.entry||p.parkAssist||inLot(p)||!(assisted||r31Autopilot.enabled||p.home))return ordinary;
  return max(ordinary,5.45*max(0,1-v/33));
}
function cruisePedal(p, plan) {
  if (p.gear !== 1) return pedal(p, plan);
  const v=max(0,p.v),drag=.27+.003*v*v,force=max(.01,touringDriveForce(p,v));
  const net=sat((plan.goal-v)*3.0,-4.0,3.0)+drag;
  return {steer:plan.steer,gas:plan.goal<.025?0:sat(net/force),
    brake:plan.goal<.025?max(.74,sat(v*.28)):net<0?sat((sqrt(2.37**2+4*5.66*(-net))-2.37)/(2*5.66)):0};
}
function nearStage(p) {
  return (
    -p.x - LOT > 20.49 &&
    -p.x - LOT < 24.3 &&
    abs(p.s - LOT_S) < 1.05 &&
    abs(angleDiff(p.a, PI / 2)) < 0.202
  );
}
function shift(p) {
  if (abs(p.v) >= 0.43) {
    flash('请先停稳再换挡');
    return false;
  }
  p.v = 0;
  p.gear *= -1;
  p.gas = 0;
  p.brake = 0;
  p.guided = false;
  p.parkAssist = (assisted || auto) && p.gear < 0 && nearStage(p);
  p.reverseDistance = 0;
  p.hold = 0;
  if (p.parkAssist) {
    p.indicator = 1;
    p.turnStart = p.a;
  }
  flash(p.parkAssist ? '倒车辅助 · 轻按 W 倒入车位' : p.gear > 0 ? '前进挡　D' : '倒车挡　R');
  return true;
}
function hillPilot(p, dt) {
  if (p.gear > 0 && nearStage(p) && abs(p.v) < 0.03) {
    p.wait += dt;
    if (p.wait > 1.45) shift(p);
  }
  if (p.gear > 0) {
    const a = angleDiff(bearing(-p.x + 10), bearing(-p.x));
    p.indicator = abs(a) > 0.32 ? Math.sign(a) : 0;
  } else p.indicator = 1;
  return pedal(p, p.gear < 0 ? reverseControl(p) : forwardControl(p));
}
function checkParking(p, dt) {
  if (-p.x < LOT - 2) return;
  if (p.gear < 0) p.reverseDistance += max(0, -p.v) * dt;
  let report = parkStatus(p);
  let ok = report.inside && p.gear < 0 && p.reverseDistance > 0.6 && abs(p.v) < 0.07;
  p.hold = ok ? p.hold + dt : 0;
  if (trip.mode !== 'demo') {
    if (!report.inside) p.reverseOK = false;
    if (ok && !p.reverseOK) {
      p.reverseOK = true;
      p.v = 0;
      p.parkAssist = false;
      p.indicator = 0;
      external = false;
      yaw = pitch = 0;
      frames = 0;
      flash('倒车入位 · 按 P 和 B 驻车');
    }
    return;
  }
  if (p.hold < 0.75 || p.finish) return;
  p.finish = true;
  p.v = 0;
  p.indicator = 0;
  p.gas = 0;
  p.steer = 0;
  p.parkAssist = false;
  auto = false;
  external = false;
  yaw = pitch = 0;
  frames = 0;
  $('finish').hidden = false;
  let t = p.time - p.depart;
  $('results').textContent =
    Math.floor(t / 60) + ' 分 ' + Math.floor(t % 60) + ' 秒　·　明显失误 ' + p.errors + ' 次';
  noticeUntil = 0;
}

function pose(d) {
  let a = sat((d - 223.35) / 6.65, 0, PI / 2);
  return {
    x: -8.65 + 6.65 * cos(a) - max(0, d - 223.35 - PI * 3.325),
    s: min(223.35, d) + 6.65 * sin(a),
    a,
  };
}
function roadPos(x, s) {
  return x >= -4 && s <= 223.35
    ? s
    : x < -8.65
      ? 223.35 + 3.325 * PI - 8.65 - x
      : 223.35 + 6.65 * Math.atan2(max(0, s - 223.35), max(0, x + 8.65));
}
