'use strict';
const parkDraw = document.getElementById('parkMap').getContext('2d');
function drawBird(a, p) {
  let { u, v, dev, inside, sensor } = parkStatus(p);
  a.save();
  a.fillStyle = '#132e2e';
  a.fillRect(0, 0, 560, 410);
  a.translate(281, 131);
  a.scale(-16, -16);
  a.translate(-15, 0);
  a.fillStyle = '#415753';
  a.fillRect(-0.5, -14.38, 32, 19);
  a.lineWidth = 0.125;
  a.strokeStyle = '#adc2ba';
  for (let i = 0; i < 7; i++) a.strokeRect(1.4 + 3.6 * i, -13.05, 3.6, 6.34);
  a.fillStyle = inside ? '#328367' : '#816a36';
  a.fillRect(12.2, -13.05, 3.6, 6.34);
  a.strokeStyle = '#ffcf70';
  a.lineWidth = 0.21;
  a.strokeRect(12.2, -13.05, 3.6, 6.34);
  a.setLineDash([0.33, 0.26]);
  a.strokeRect(19.51, -1.4, 5.04, 2.8);
  a.setLineDash([]);
  a.fillStyle = '#9eaea7';
  for (let i of [6.8, 21.2]) a.fillRect(i - 0.94, -12.44, 1.88, 4.98);
  a.fillRect(26.25, -5.17, 4.97, 1.94);
  a.strokeStyle = '#ffde94';
  a.lineWidth = 0.142;
  a.setLineDash([0.23, 0.26]);
  a.beginPath();
  for (let q = -2.2; q < ARC + 4; q += 0.12) {
    let [x, y] = backPath(q);
    a.lineTo(x, y);
  }
  a.stroke();
  a.setLineDash([]);
  a.translate(u, v);
  a.rotate(-dev);
  a.fillStyle = '#f7f6e5';
  a.beginPath();
  a.roundRect(-0.978, -2.47, 1.956, 4.94, 0.35);
  a.fill();
  a.fillStyle = '#24403d';
  a.fillRect(-0.789, -1.59, 1.578, 2.74);
  a.fillStyle = '#e7e6d7';
  a.fillRect(-0.748, -1.09, 1.496, 1.42);
  a.fillStyle = '#cb4c36';
  a.fillRect(-0.78, -2.42, 0.57, 0.21);
  a.fillRect(0.21, -2.42, 0.57, 0.21);
  a.fillStyle = '#18544b';
  a.beginPath();
  a.moveTo(0, 2.18);
  a.lineTo(0.42, 1.56);
  a.lineTo(-0.42, 1.56);
  a.fill();
  a.restore();
  a.fillStyle = '#f8f4dc';
  a.font = 'bold 29px sans-serif';
  a.fillText('P   清水寺', 21, 40);
  a.textAlign = 'right';
  a.fillStyle = inside ? '#9fe8cf' : '#ffdf9e';
  a.fillText(p.gear === 0 ? 'P  驻车' : p.gear < 0 ? 'R  倒车' : 'D  前进', 536, 40);
  a.textAlign = 'left';
  a.font = '25px sans-serif';
  a.fillText(
    inside
      ? '车身已入位'
      : sensor < Infinity
        ? '最近边缘 ' + max(0, sensor).toFixed(2) + ' m'
        : p.gear < 0
          ? '沿虚线缓慢倒车'
          : '请将车停在黄色框内',
    22,
    397,
  );
}
function updateParkMap(p) {
  let show = -p.x > LOT - 6 && !p.finish && !p.home && !p.reverseOK && trip.leg !== 1;
  $('parkMap').hidden = !show;
  if (show) drawBird(parkDraw, p);
}

// 右舵中控以车头朝上，描绘正在行驶的车道与真实停车支路。
function routeDisplay(p, nav) {
  const n = navCanvas.getContext('2d'),
    f = nav.frame;
  n.save();
  if (!el('parkMap').hidden) {
    n.drawImage(el('parkMap'), 0, 0, 640, 320);
  } else {
    const lot = spotBy(p.entry) || inLot(p);
    const scale = lot && lot.id !== 'peak' ? 7 : f.turn < 65 && f.turn > -25 ? 4.7 : 2.2;
    const ca = cos(p.a),
      sa = sin(p.a);
    const xy = (x, s) => [
      320 + scale * ((x - p.x) * ca + (s - p.s) * sa),
      204 - scale * ((s - p.s) * ca - (x - p.x) * sa),
    ];
    n.fillStyle = '#ccdbc2';
    n.fillRect(0, 0, 640, 320);
    n.save();
    n.translate(320, 204);
    n.rotate(p.a);
    n.fillStyle = '#bbceaf';
    for (let x = -6; x <= 6; x++)
      for (let j = -7; j <= 7; j++) {
        const px = (x * 35 - (p.x % 35)) * scale,
          py = (j * 26 + (p.s % 26)) * scale;
        n.fillRect(px, py, 32 * scale, 23 * scale);
      }
    n.restore();
    function paintLine(points, w, c) {
      n.beginPath();
      for (const [x, s] of points) n.lineTo(...xy(x, s));
      n.lineJoin = n.lineCap = 'round';
      n.lineWidth = w;
      n.strokeStyle = c;
      n.stroke();
    }
    if (p.s < 220 && abs(p.x) < 95)
      paintLine(
        [
          [-300, 89],
          [300, 89],
        ],
        scale * 110,
        '#83bdcd',
      );
    if (p.s > 130 && abs(p.x) < 190) {
      paintLine(
        [
          [-155, 232],
          [80, 232],
        ],
        24,
        '#fff9e7',
      );
      paintLine(
        [
          [0, 20],
          [0, 290],
        ],
        24,
        '#fff9e7',
      );
    }
    if(Math.abs(p.x+700)<95&&Math.abs(p.s-270)<100){
      paintLine([[-650,centerS(650)],[-685,centerS(685)],[-700,270],[-750,centerS(750)]],19,'#fffbe9');
      paintLine([[-700,211],[-700,270],[-700,318]],19,'#fffbe9');
      paintLine([[-700,211],[-700,266]],10,'#84958c');
    }
    const road = [];
    for (let i = max(0, f.index - 136); i < min(f.trace.points.length, f.index + 400); i++) {
      let a = f.trace.points[i];
      if (a.m - f.m > 210) break;
      road.push([a.x, a.s]);
    }
    paintLine(road, 37, '#fffbe9');
    paintLine(road, 18, f.loop?'#246f9c':'#13665e');
    if (lot && lot.id !== 'peak' && !p.home) {
      const spur = [];
      for (let t = -20; t <= 20; t += 0.5) spur.push(bayPath(lot, t, t > 0));
      paintLine(spur, 27, '#fffbe9');
      paintLine(spur, 15, '#ae662a');
    }
    for (const { b, m } of f.trace.stations) {
      if (abs(m - f.m) > 125 || (f.back && b.id !== 'river')) continue;
      const [x, y] = xy(b.x, b.s);
      if (y < 50 || y > 303) continue;
      n.fillStyle = '#1b526f';
      n.fillRect(x - 21, y - 22, 42, 44);
      n.font = 'bold 32px sans-serif';
      n.textAlign = 'center';
      n.fillStyle = '#fff';
      n.fillText(b.id === 'gas' ? '油' : 'P', x, y + 12);
    }
    n.beginPath();
    n.moveTo(320, 173);
    n.lineTo(345, 226);
    n.lineTo(320, 215);
    n.lineTo(295, 226);
    n.closePath();
    n.lineWidth = 5;
    n.strokeStyle = 'white';
    n.stroke();
    n.fillStyle = '#bb4624';
    n.fill();
    n.fillStyle = nav.icon === 'stop' ? '#733428' : '#153d38';
    n.fillRect(0, 0, 640, 64);
    n.fillStyle = '#fff8e2';
    n.font = 'bold 34px sans-serif';
    n.textAlign = 'left';
    n.fillText(nav.head, 14, 44, 405);
    n.font = 'bold 28px sans-serif';
    n.textAlign = 'right';
    n.fillText(f.back ? '返回鸭川' : nav.area, 624, 43, 180);
  }
  n.restore();
  navSurface.map.needsUpdate = true;
}
