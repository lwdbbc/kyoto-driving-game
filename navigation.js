'use strict';
// 地图与转向共用道路采样点。里程沿弯曲路面累积，纵向坡度也计入。
function turnWindow(p) {
  return (
    !p.turn &&
    p.x < 0 &&
    p.x > -4.8 &&
    (p.s > 199 || (p.s > 180 && p.clock >= 22)) &&
    p.s < 224.65 &&
    signalState.phase === 0 &&
    p.gear === 1 &&
    !p.home
  );
}
function routeSamples(back,home=homeRoute) {
  const points = [];
  function push(x, s) {
    const last = points.at(-1);
    const m = last ? last.m + Math.hypot(x - last.x, s - last.s, gradeY(-x) - gradeY(-last.x)) : 0;
    points.push({ x, s, m });
  }
  if (back) {
    for (const [x, s] of home) {
      push(x, s);
      if (s <= 13.01 && points.length > 500) {
        points.pop();
        push(-6.12, 13);
        break;
      }
    }
  } else {
    for (let i = 0; i < 223.35 + PI * 3.325; i += 0.5) {
      let q = pose(i);
      push(q.x, q.s);
    }
    push(-8.65, 230);
    for (let d = 9; d <= LOT + 22; d++) push(-d, lineS(d));
  }
  const trace = { points, length: points.at(-1).m };
  trace.turn = projectTrace(trace, back ? -6.65 : -2, back ? 234 : 223.35).m;
  trace.lot = projectTrace(trace, -LOT, LOT_S).m;
  trace.stations = places.filter(b=>back?(home===homeOldRoute?!b.r26:b.r26||b.id==='river'||b.id==='peak'):!b.r26).map((b) => ({
    b,
    m: projectTrace(
      trace,
      b.id === 'river' ? (back ? -6.12 : -2) : b.id === 'peak' ? -LOT : b.x,
      b.id === 'river' ? 13 : b.id === 'peak' ? LOT_S : b.r26?loopR26.siteS(b.id):lineS(b.d),
    ).m,
  }));
  // 每段平滑 S 弯在中点换向，按真实路径里程提前报告方向，避开切线采样噪声。
  trace.curves = [];
  function mile(d) {
    return projectTrace(trace, -d, back ? hillS(d) + 0.7 : lineS(d)).m;
  }
  for (let i = 1; i < bends.length; i++) {
    const [d0, s0] = bends[i - 1],
      [d1, s1] = bends[i];
    if (s0 === s1) continue;
    const a = mile(d0),
      b = mile(d1),
      mid = mile((d0 + d1) / 2);
    const left = s0 > s1 !== back;
    trace.curves.push(
      { at: min(a, b), end: mid, left, compound: true },
      { at: mid, end: max(a, b), left: !left },
    );
  }
  trace.curves.sort((a, b) => a.at - b.at);
  return trace;
}
// Immutable route samples: exact nearest-point search via a balanced spatial
// tree, then preserve the original adjacent-segment projection and tie order.
// This removes repeated whole-route scans from navigation and assisted driving.
const tracePointIndex = new WeakMap();
function traceIndex(pts) {
  let cached = tracePointIndex.get(pts);
  if (cached && cached.n === pts.length) return cached.root;
  function build(ids,depth) {
    if (!ids.length) return null;
    let x0=Infinity,x1=-Infinity,s0=Infinity,s1=-Infinity;
    for(const i of ids){const v=pts[i];x0=min(x0,v.x);x1=max(x1,v.x);s0=min(s0,v.s);s1=max(s1,v.s);}
    const axis=x1-x0>=s1-s0?'x':'s';
    ids.sort((a,b)=>pts[a][axis]-pts[b][axis]||a-b);
    const mid=ids.length>>1;
    return {i:ids[mid],axis,left:build(ids.slice(0,mid),depth+1),right:build(ids.slice(mid+1),depth+1)};
  }
  const root=build(pts.map((_,i)=>i),0);
  tracePointIndex.set(pts,{n:pts.length,root});
  return root;
}
function projectTrace(trace, x, s) {
  const pts=trace.points;
  let nearest=0,err=Infinity;
  function find(node){
    if(!node)return;
    const i=node.i,v=pts[i],dx=v.x-x,ds=v.s-s,r=dx*dx+ds*ds;
    if(r<err||(r===err&&i<nearest)){err=r;nearest=i;}
    const delta=node.axis==='x'?dx:ds;
    if(delta>0){find(node.left);if(delta*delta<=err)find(node.right);}
    else{find(node.right);if(delta*delta<=err)find(node.left);}
  }
  find(traceIndex(pts));
  let result,
    dist = Infinity;
  for (let i = max(0, nearest - 1); i < min(pts.length - 1, nearest + 1); i++) {
    const a = pts[i],
      b = pts[i + 1],
      dx = b.x - a.x,
      ds = b.s - a.s;
    let t = sat(((x - a.x) * dx + (s - a.s) * ds) / (dx * dx + ds * ds || 1));
    let off = Math.hypot(x - a.x - dx * t, s - a.s - ds * t);
    if (off < dist) {
      result = { m: mix(a.m, b.m, t), index: i, off, heading: Math.atan2(-dx, ds) };
      dist = off;
    }
  }
  return result;
}
const outboundTrace = routeSamples(false),
  inboundTrace = routeSamples(true),oldInboundTrace=routeSamples(true,homeOldRoute);
// Independent trace along the old road in the reverse direction. It is
// used for navigation and safe recovery, not a forced route choice.
const oldDownTrace=(()=>{
  let points=[],m=0;
  for(let d=LOT;d>=0;d-=.5){
    let x=-d,s=d>=130?downLineS(d):234-(234-downLineS(130))*ease((d-110)/20);
    let last=points.at(-1);if(last)m+=Math.hypot(x-last.x,s-last.s,gradeY(d)-gradeY(-last.x));
    points.push({x,s,m});
  }
  return {points,length:m,turn:m,lot:0,curves:[],stations:places.filter(b=>!b.r26&&b.id!=='peak'&&b.id!=='river').map(b=>({b,m:points[Math.min(points.length-1,Math.round((LOT-b.d)*2))].m}))};
})();
function oldDown(p){const d=-p.x;return !p.home&&!p.entry&&d>18&&d<LOT-5&&abs(angleDiff(p.a,bearing(max(d,130))+PI))<1.08&&abs(p.s-centerS(max(d,130)))<9;}

const metres = (n) => (n < 9.95 ? max(0, n).toFixed(1) + ' m' : Math.round(n) + ' m');
function navFrame(p) {
  if(loopR26.branch(p))return loopR26.frame(p);
  if(oldDown(p)){const pos=projectTrace(oldDownTrace,p.x,p.s);return {...pos,back:false,oldDown:true,trace:oldDownTrace,left:oldDownTrace.length-pos.m,turn:oldDownTrace.turn-pos.m};}
  const back = trip.leg === 1 || !!p.home,oldReturn=back&&p.r29HomeRoute==='old',
    trace = back ? (oldReturn?oldInboundTrace:inboundTrace) : outboundTrace;
  const pos = projectTrace(trace, p.x, p.s);
  return { ...pos, back, oldReturn, trace, left: trace.length - pos.m, turn: trace.turn - pos.m };
}
function windingCue(frame, p) {
  const { trace, m } = frame;
  // 驾驶座距前保险杠、视线盲区加上约一秒预告。只在相连的反向弯道提前切换。
  const c = trace.curves.find((o) => m < o.end - (o.compound ? 6 : 1.25));
  if (!c || c.at - m > 22) return null;
  const side = c.left ? '左' : '右',
    gap = c.at - m;
  return {
    icon: c.left ? 'bendL' : 'bendR',
    text: (gap > 3.5 ? Math.round(gap) + ' m 后' : gap > 0 ? '前方接' : '沿路') + side + '弯',
  };
}
function navParking(p, b, make) {
  const bay = inBay(p, b),
    standing = abs(p.v) <= 0.04,
    peak = b.id === 'peak',
    gas = b.id === 'gas',
    rate = unlimited() ? '免费' : gas ? '¥' + PRICES.litre + '/L' : '¥' + b.rate + ' / 次';
  const show = (text, sub, key = '', icon = 'park') => make(icon, text, sub, key, b.name);
  if(p.entry&&p.r31ParkWait)return show('停车口 · 礼让来车','保持 D 挡，待安全再驶入／驶出','W','park');
  if (p.leaving && p.entry) return show('驶回主路', '双向出场 · 按住 W · A / D 接管', 'W', 'straight');
  if (peak && !p.reverseOK) {
    const { u, v, inside, dev, sensor } = parkStatus(p);
    if (p.gear === 0 && p.hand) return show('准备倒车', '按 B 松开手刹', 'B');
    if (p.gear === 0) return show('恢复行驶', '按 P 切回前进挡', 'P');
    if (p.gear < 0) {
      if (inside && p.reverseDistance > 0.6) return show('车身已入位', '按 S 刹停后挂 P 挡', 'S', 'stop');
      if (!p.parkAssist && u > 24.3 && abs(v) < 1.05)
        return show('直退至黄色框', '对齐后按 S 停稳', 'W', 'reverse');
      if (!p.parkAssist && nearStage(p) && u > 21 && abs(v) < 1.05 && assisted)
        return show(
          '重新接入倒车辅助',
          standing ? '按 R 回 D 挡，再按 R' : '按 S 在黄框内停稳',
          standing ? 'R' : 'S',
          'reverse',
        );
      if (p.parkAssist)
        return show(
          '缓慢倒车',
          sensor < 1.35 ? '距边缘 ' + max(0, sensor).toFixed(2) + ' m · 注意制动' : '按住 W · 辅助转向中',
          'W',
          'reverse',
        );
      if (u > 19.9 && abs(v) < 0.9)
        return show('先直线倒车', '按住 W · 接近虚线弯道再左打', 'W', 'reverse');
      return show(
        abs(dev) > 0.22 ? '向左倒入车位' : '对齐金色车位',
        abs(dev) > 0.22 ? '轻点 A · 沿虚线倒车' : '松开方向键 · S 刹停',
        abs(dev) > 0.22 ? 'A' : 'S',
        'reverse',
      );
    }
    if (nearStage(p))
      return standing
        ? show('切换倒挡', '按 R · 之后按住 W 倒车', 'R', 'reverse')
        : show('已到起倒点', '按 S 将车停在黄色框内', 'S', 'stop');
    if (u > 24.3)
      return show(
        '已驶过黄色框',
        standing ? '按 R 切倒挡，倒回黄框' : '按 S 停稳后再换倒挡',
        standing ? 'R' : 'S',
        'reverse',
      );
    if (u >= 20.49) return show('对齐黄色框', '按 C 查看车身方向和标线', 'C');
    return show('驶向黄色起倒框', '沿虚线前进 · 距框中心 ' + metres(Math.hypot(22 - u, v)), 'W');
  }
  if (!bay) {
    const d = Math.hypot(p.x - b.x, p.s - b.s);
    if (p.entry)
      return show('驶入' + (gas ? '加油位' : '停车位'), '按住 W · 距车位中心 ' + metres(d), 'W');
    if (p.gear === 0) return show('车身尚未入位', '按 P 回到 D 挡调整位置', 'P');
    return show('对齐黄色车位', '距中心 ' + metres(d) + ' · 按 C 看车身', 'C');
  }
  if (!standing)
    return p.entry || p.home
      ? show('即将停稳', '松开油门 · 等待挂 P 挡提示')
      : show('车身已在线内', '按 S 完全停稳', 'S', 'stop');
  if (p.gear !== 0) {
    if (p.gear === 1 && !p.hand && (trip.latch === b.id || (gas && trip.active?.pump)))
      return show(
        peak ? '返回鸭川' : '驶离车位',
        peak ? '按 T 接入返程，再按住 W' : '按 G 引导出场，再按住 W',
        peak ? 'T' : 'G',
      );
    return show('挂入驻车挡', '按 P 驻车 · ' + rate, 'P');
  }
  if (gas) {
    if(r104Pump?.owner===trip)return show('正在加油','可停止加油后离场','');
    if (!p.engine && trip.active?.filled) return show('加油已结束', '按 I 重新启动发动机', 'I');
    if (p.engine && trip.active?.pump)
      return p.hand
        ? show('发动机已启动', '按 B 松手刹', 'B')
        : show('准备出发', '按 P 回 D 挡，再按 G 出场', 'P');
    if (p.engine) return show('关闭发动机', '按 I 熄火后加油', 'I');
    return show('选择加油量', '按 H 加油 · 按 I 启动', 'H');
  }
  if (trip.latch === b.id) {
    if(r31Autopilot.canDepart(p))return show('已停稳 · 自由停留','可重新启动离场','','done');
    if (p.hand) return show('已驻车',r35Enforcement.activeChase()?'请等候交通检查':'停车已结算','B','done');
    return show(
      '手刹已松开',
      peak ? '按 P 回 D 挡，再按 T 返程' : '按 P 回 D 挡，再按 G 出场',
      'P',
      'done',
    );
  }
  if (!p.hand) return show('开启驻车制动', '按 B 拉手刹 · 保持 3 秒', 'B');
  return show('保持停稳 ' + Math.ceil(3 - p.stopTime) + ' 秒', 'P 挡 · 手刹已开启', '', 'done');
}
function navigate(p, albumSpot = window.kyotoGetOut?.available(p)) {
  const f = navFrame(p),
    d = -p.x,
    speed = abs(p.v),
    stopped = speed <= 0.04;
  let lot = inLot(p),
    bay = bayAt(p),
    selected = spotBy(p.entry),
    local = selected || bay || lot;
  const place =
    local?.name ||
    (d >= 130
      ? sectionName(d)
      : d > 11
        ? '东岸商店街'
        : p.s > 152
          ? '东岸街口'
          : p.s > 26
            ? '鸭川大桥'
            : '鸭川河畔');
  function make(icon, head, detail, key = '', area = place) {
    return { icon, head, detail, key, area, frame: f };
  }
  if (p.finish || trip.ended)
    return make(
      'done',
      p.finish ? '已倒车入位' : '行程结束',
      p.finish ? '清水寺 · 东山观景台' : '按 J 查看成绩单',
    );
  if (albumSpot && albumSpot.id !== 'gas') {
    const depart=r31Autopilot.canDepart(p);
    return make('done','已停稳 · 可下车赏景',
      depart?'点「下车」看实景 · 可重新启动离场':'点「下车」或按 O 看实景',depart?'':trip.fuel<=0?'':p.engine?'':'I',albumSpot.name);
  }
  if (trip.fuel <= 0) return make('stop','燃油已耗尽',r35Enforcement.activeFlight()?'车辆抛锚 · 请等候交警到场':'车辆抛锚 · 本局结束','');
  if (p.hand && p.gear !== 0 && bay && (bay.id !== 'peak' || p.reverseOK) && stopped)
    return make('park', '已拉手刹', '按 P 挂入驻车挡', 'P');
  if (p.hand && p.gear !== 0) return make('park', '手刹已拉起', '按 B 松开手刹', 'B');
  if (!p.engine && bay?.id !== 'gas')
    return make(
      'park',
      '发动机已关闭',
      p.gear === 0 ? '按 I 点火' : '先按 P 驻车',
      p.gear === 0 ? 'I' : 'P',
    );
  if(r35Enforcement.activeChase()&&abs(p.x)<5&&p.s<30&&cos(p.a)<-.35)
    return make('stop','前方道路尽头','操控有效 · 可倒车或掉头',stopped?'R':'S','鸭川河畔');
  if(local&&local.id!=='peak'&&(selected||bay||lot))return navParking(p,local,make);
  const pedestrianB=loopR26.bApproach(p);
  if(pedestrianB&&!local&&!loopR26.green(p,pedestrianB.dir)&&loopR26.pedestrianAspect?.(p)===0)return make('stop','B 路口 · 行人通行',loopR26.signalStatusB(p,pedestrianB.dir),'S','B · 十字路口');
  if(p.r26Complete&&abs(p.x)<6&&p.s>207&&p.s<240&&!local)return make('done','✓ 已返回起点十字路口','可继续到鸭川或查看行程','J','A · 环线终点');
  const bc=loopR26.bApproach(p);if(bc&&!local){if(!loopR26.canEnterB(p,bc.dir))return make('stop',loopR26.green(p,bc.dir)?'B 十字路口 · 绿灯让行':loopR26.aspect(p,bc.dir)===1?'B 十字路口 · 黄灯减速':'B 十字路口 · 红灯停车',loopR26.green(p,bc.dir)?'前车尚未驶离，请在停止线前等待':loopR26.signalStatusB(p,bc.dir)+' · 等候不计违停','S');return make(bc.dir===1&&p.home&&r29Tour.chosen(p)!=='old'?'bendL':'straight',bc.dir===2?'B 十字路口 · 右转清水寺':bc.dir===3?'B 十字路口 · 返回主路':bc.dir===1?(p.home?(r29Tour.chosen(p)==='old'?'B 十字路口 · 直行八幡返回 A':'B 十字路口 · 左转进入新回程'):'B 十字路口 · 直行八幡 / 左转二年坂·三年坂'):'B 十字路口 · 直行清水寺',bc.dir===1&&p.home?'按住 W · 注意转弯':'双向道 · 绿灯通行 · 可手动选路','W');}
  if(loopR26.branch(p))return loopR26.nav(p,make);
  if(loopR26.southArm(p.x,p.s))return make('straight',cos(p.a)<0?'新线路预留 · 前方掉头区':'预留路段 · 返回 B 十字路口','暂不计入主线景点 · 靠左低速驾驶','W');
  const y=r29Tour.yieldGap(p);if(y&&y.gap<12)return make('stop',y.kind==='bike'?'礼让自行车':'停车礼让行人','返程辅助正在减速 · 保持距离','S');
  const meet=hillMeetR24.cue(p);
  if(meet&&meet.distance<34&&!lot&&!p.entry){
    const gap=metres(meet.distance);
    return make(meet.conflict?'stop':'straight',meet.conflict?'会车 · 请靠左':'东山狭巷会车',meet.conflict?'对向车 '+gap+' · 减速让行':'对向车 '+gap+' · 左侧低速通过',meet.conflict?'S':'');
  }
  if(f.oldDown&&!local){
   if(d>=37)return make('straight','原路双向 · 返回八幡／A 起点','靠左行驶 · 停车口双向进出，转弯让行','W');
   if(d>15.25&&signalState.crossPhase!==0)return make('stop','A 十字路口 · 红灯停车','停在停止线前 · 等候绿灯','S');
   return make('right','A 十字路口 · 返回起点','绿灯右转去鸭川 · T 接入返程辅助','T');
  }
  if (
    local &&
    (local.id!=='peak'||!p.home)
  )
    return navParking(p, local, make);
  if (p.hand) return make('park', '手刹已拉起', '按 B 松开手刹', 'B');
  if (p.gear === 0) return make('park', '当前为 P 挡', '按 P 切回前进挡', 'P');
  if (p.gear < 0) return make('reverse', '正在倒车', 'W 缓慢后退 · 停稳后 R 回 D 挡', 'W');
  if (
    !p.home &&
    !p.entry &&
    !local &&
    !auto &&
    speed > 0.4 &&
    abs(angleDiff(p.a, f.heading)) > 1.7 &&
    f.off < 5
  )
    return make('stop', '行驶方向与路线相反', '按 S 减速 · 在安全位置调正方向', 'S');
  if (f.back) {
    if (!p.home && f.off > 4) return make('straight', '回到返程车道', '靠左对齐路线后再按 T');
    if (d >= LOT - 4)
      return make(
        'right',
        '向右驶出停车场',
        p.home ? '按住 W · 返程引导中' : '按 T 接入返程引导',
        p.home ? 'W' : 'T',
        '清水寺 · 东山观景台',
      );
    if (d > 15.25 && d < 34 && !p.commitCross) {
      const t = signalState.time,
        green = signalState.crossPhase===0;
      if (!green || (p.home && t > 13.8))
        return make(
          'stop',
          !green ? (signalState.crossPhase===1 ? '黄灯减速' : '红灯停车') : '等下一轮绿灯',
          stopped ? '待绿灯右转 · 注意行人' : '按 S 减速 · 前方右转',
          stopped ? '' : 'S',
        );
    }
    if (d < 37 && p.s > 218) {
      const walkersNear =
        typeof walkers !== 'undefined' &&
        walkers.some(
          ({ person }) =>
            abs(person.root.position.x - 2) < 2.5 &&
            -person.root.position.z < p.s &&
            p.s + person.root.position.z < 16,
        );
      if (walkersNear && d < 7) return make('stop', '停车让行', '等行人通过斑马线', 'S');
      if (d < 4 && p.s < 226) return make('straight', '向鸭川大桥直行', '观察行人 · 靠左通行', 'W');
      return make(
        'right',
        f.turn > 8 ? metres(f.turn) + ' 后右转' : '向右转弯',
        p.home
          ? '按住 W · 返程引导中'
          : f.turn > 8
            ? '慢行至路口 · 留意信号灯'
            : '轻按 D 右转 · 注意行人',
        p.home ? 'W' : f.turn > 8 ? '' : 'D',
      );
    }
    if (p.s <= 36 && d < 13)
      return make('park', '驶入鸭川停车区', '注意对向车 · 距车位 ' + metres(f.left), p.home ? 'W' : '');
    if (d < 12 && p.s <= 218)
      return make(
        'straight',
        '直行过桥',
        '距鸭川车位 ' + metres(f.left) + (p.home ? '' : ' · T 返程'),
        p.home ? 'W' : 'T',
      );
    const bend = windingCue(f, p);
    return make(
      bend?.icon || 'straight',
      bend?.text || '沿路下山',
      f.turn < 125 ? '前方 ' + metres(f.turn) + ' 右转' : '距鸭川车位 ' + metres(f.left),
      p.home ? 'W' : 'T',
    );
  }
  if (p.s < -7 && p.x > -16) {
    return make(
      'stop',
      '前方道路不通 · 请掉头',
      '已到起点尽头，请掉头向北沿鸭川大桥行驶',
      stopped ? 'R' : 'S',
    );
  }
  if (p.x > 8 && abs(p.s - 232) < 12) {
    return make(
      'stop',
      '前方道路不通 · 请掉头',
      '东侧路段未开放，请掉头直行向西进入东山路线',
      stopped ? 'R' : 'S',
    );
  }
  if (!p.turn || d < 11) {
    if (p.x > 6)
      return make(
        'stop',
        '东侧道路不通 · 请掉头',
        '左转或直行均可到清水寺',
        stopped ? 'R' : 'S',
      );
    if (p.s >= 216.95 && p.s < 224 && signalState.phase !== 0 && d < 5)
      return make('stop', '注意斑马线', '按 S 停稳 · 等行人通过', 'S');
    if (p.s > 163 && p.s < 216.95 && signalState.phase !== 0) {
      const wait = signalState.walk ? '保持停车' : '请在停止线前等候';
      const gap = ai.s - p.s - 4.95,
        front = abs(ai.x - p.x) < 2.45 && gap > -1 && gap < 20 && ai.v < speed + 0.45;
      const line = max(0, 216.95 - p.s);
      return make(
        'stop',
        signalState.phase === 1 ? '黄灯减速' : signalState.walk ? '红灯 · 让行人先过' : '红灯停车',
        stopped
          ? wait + ' · 绿灯后可左转或直行'
          : front
            ? '按 S 刹车 · 前车相距 ' + metres(max(0, gap))
            : '按 S 减速 · 距停车线 ' + metres(line),
        stopped ? '' : 'S',
      );
    }
    if (p.guided || (p.turn && d <= 11))
      return make(
        'left',
        p.s < 220 ? '左转辅助已接入' : '正在左转',
        p.guided ? '按住 W · D 接管转向' : '松开转向键 · 沿左侧车道前进',
        'W',
      );
    if (assisted && turnWindow(p)) return make('straight', '绿灯 · 左转或直行均可到清水寺', '按 A 左转经祇园，或按 W 直行经高台寺', 'W');
    if (stopped && p.s < 217.5 && p.s > 160)
      return make('straight', '直行至路口', '按 W 前进 · ' + metres(f.turn) + ' 后路口可左转或直行', 'W');
    if (p.s > 217.5 && p.s < 235)
      return make(
        'straight',
        '左转或直行 · 两条路线到清水寺',
        'A 左转经祇园 · W 直行经高台寺',
        'W',
      );
    if (p.s < 22)
      return make(
        'straight',
        '沿河驶上桥面',
        p.go && speed > 0.4 ? '沿河直行 · 靠左行驶' : '按住 W 起步 · 靠左行驶',
        'W',
      );
    return make(
      'straight',
      metres(f.turn) + ' 后左转',
      f.turn < 57 ? '前方路口 · 松油门减速' : '沿桥直行 · 靠左通行',
      f.turn < 57 ? '' : 'W',
    );
  }
  if (d >= LOT - 6) return navParking(p, spotBy('peak'), make);
  if (d < 130) return make('straight', '沿商店街直行', metres(130 - d) + ' 后进入东山街巷', 'W');
  if (f.trace.lot - f.m <= 70)
    return make('park', '前方山景停车场', '距入口 ' + metres(f.trace.lot - f.m) + ' · 请减速');
  const bend = windingCue(f, p);
  return make(
    bend?.icon || 'straight',
    bend?.text || '沿街慢行',
    '距山景停车场 ' + metres(f.trace.lot - f.m),
    assisted ? 'W' : '',
  );
}
