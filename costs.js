'use strict';
function unlimited() {
  return trip.mode === 'free' || trip.mode === 'demo';
}
function namedPlace(p) {
  if(abs(p.x)<15&&abs(p.s-232)<24)return 'A · 东岸十字路口';
  if(abs(p.x+700)<18&&abs(p.s-270)<22)return 'B · 十字路口';
  let b = inLot(p);
  if (b) return b.name;
  if(loopR26.southArm(p.x,p.s))return 'B 十字路口 · 新线路预留';
  if(loopR26.trafficLane(p)||((p.s>max(245,centerS(-p.x)+9)||abs(p.x)<9&&p.s>245)&&loopR26.nearby(p.x,p.s,8)))return loopR26.stage(p);
  if (p.x < -129) return sectionName(-p.x);
  return p.x < -10 && p.s > 200
    ? '东岸商店街'
    : p.s < 29
      ? '鸭川河畔'
      : p.s < 157
        ? '鸭川大桥'
        : '东岸街口';
}
function stampTime(seconds) {
  let t = Math.floor(seconds);
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
function result(reason) {
  if (trip.ended || (typeof r35Enforcement!=='undefined'&&r35Enforcement.activeFlight())) return;
  if(typeof r35Enforcement!=='undefined')r35Enforcement.settleOutstanding();
  trip.ended = reason;
  state.v = state.gas = state.brake = 0;
  state.engine = false;
  keys = {};
  if (typeof scheduleReport === 'function') scheduleReport();
}
function charge(what, amount, where, token) {
  if (trip.ended || !Number.isFinite(amount) || amount < 0 || !Number.isInteger(amount)) return false;
  if (token && trip.ledger.some((line) => line.token === token)) return false;
  if (unlimited()) return true;
  let paid = Math.min(amount, trip.amount);
  let depositPart = amount - paid;
  trip.amount -= paid;
  if (depositPart > 0) trip.depositDeducted = (trip.depositDeducted || 0) + depositPart;
  trip.ledger.push({
    what,
    where,
    amount: paid,
    deposit: depositPart,
    due: amount,
    at: trip.time,
    when: new Date().toISOString(),
    left: trip.amount,
    token,
  });
  if (depositPart > 0 && paid > 0) {
    flash(what + '　−¥' + paid + ' · 扣保证金 −¥' + depositPart, 3.2);
  } else if (depositPart > 0) {
    flash(what + '　扣保证金 −¥' + depositPart, 3.2);
  } else if (paid) {
    flash(what + '　−¥' + paid + '　余额 ¥' + trip.amount, 3.2);
  }
  return true;
}
function settleStop(b) {
  if (!trip.active || trip.active.id !== b.id) enterSite(b);
  if (!trip.active.paid) {
    trip.active.paid = true;
    if (b.rate) charge('停车费', b.rate, b.name, 'parking/' + trip.active.n);
  }
  return !trip.ended;
}
function enterSite(b) {
  trip.active = { id: b.id, n: ++trip.epoch, paid: false, time: 0 };
  flash(
    unlimited()
      ? b.name + ' · 自由观光免费'
      : b.rate
        ? b.name + ' · ¥' + b.rate + ' / 次 · 驻车结算'
        : b.name + ' · ¥' + PRICES.litre + '/L',
    3,
  );
}
function fuelStep(p, dt, last) {
  let ds = Math.hypot(p.x - last.x, p.s - last.s, gradeY(-p.x) - gradeY(-last.x));
  trip.time += dt;
  trip.km += ds * 0.001;
  if (!p.engine || unlimited()) return;
  const v = abs(p.v),
    dv = max(0, (v - abs(last.v)) / dt);
  let used =
    (dt * (p.gear === 0 ? 0.54 : 0.82)) / 3600 +
    ds * (0.000073 + 0.000000135 * v * v + 0.000029 * dv + 0.000028 * p.gas * p.gas + 0.000012 * p.brake);
  trip.fuel = max(0, trip.fuel - used);
  let f = trip.fuel / PRICES.tank;
  for (let threshold of [0.2, 0.1]) {
    if (f < threshold && !trip.flags['fuel' + threshold]) {
      trip.flags['fuel' + threshold] = true;
      flash(threshold === 0.1 ? '油量不足 10% · 请尽快寻找加油站' : '油量不足 20%', 4);
    } else if (f >= threshold) trip.flags['fuel' + threshold] = false;
  }
  if (!trip.fuel) {
    p.engine = false;
    p.v = p.gas = 0;
    flash('燃油耗尽 · H 道路救援', 5);
    if (!inBay(p, spotBy('gas')) && trip.amount < PRICES.rescue && !r35Enforcement.activeFlight()) result('燃油耗尽，救援资金不足');
  }
}
function refuel(p, want, unit = 'litres') {
  if (trip.ended || !inBay(p, spotBy('gas')) || p.gear !== 0 || p.engine || abs(p.v) > 0.00001)
    return null;
  const budget = unlimited() ? Infinity : trip.amount,
    free = max(0, PRICES.tank - trip.fuel);
  if (unit === 'yen' && (!Number.isInteger(want) || want < 1)) return null;
  let qty = min(free, unit === 'yen' ? want / PRICES.litre : want, budget / PRICES.litre);
  if (!Number.isFinite(qty) || qty <= 1e-7) return null;
  let yen = Math.ceil(qty * PRICES.litre - 1e-7);
  if (yen <= 0 || yen > budget) return null;
  trip.fuel = min(PRICES.tank, trip.fuel + qty);
  if (trip.active?.id === 'gas') trip.active.filled = true;
  charge('加油 ' + qty.toFixed(3) + ' L', yen, spotBy('gas').name);
  return { qty, yen: unlimited() ? 0 : yen };
}
function roadsideRescue() {
  if (trip.fuel > 0 || trip.ended) return false;
  if (!unlimited() && trip.amount < PRICES.rescue) {
    // Running out of fuel still stops the engine, but does not turn a
    // fictional pursuit into a premature generic game ending.
    if(r35Enforcement.activeFlight())flash('燃油耗尽 · 救援资金不足');
    else result('燃油耗尽，救援资金不足');
    return false;
  }
  trip.fuel = min(PRICES.tank, PRICES.rescueLitres);
  charge('送油救援 ' + trip.fuel + ' L', PRICES.rescue, namedPlace(state));
  return true;
}
function journeyStep(p, dt, last) {
  if (trip.mode === 'demo' || trip.ended) return;
  fuelStep(p, dt, last);
  let b = inLot(p) || bayAt(p);
  if (b) {
    if (!trip.active || trip.active.id !== b.id) enterSite(b);
    trip.active.time += dt;
  } else {
    trip.latch = null;
    trip.active = null;
  }
  visitStep(p, dt);
  if (typeof ruleStep === 'function') ruleStep(p, dt, last);
  if (typeof logStep === 'function') logStep(p, dt);
}
