'use strict';
// Keep additions separate from the original baked meshes. Build one shared
// geometry per variant when first approached, without consuming the map RNG.
const sceneDetails = (() => {
  const entries = [], templates = new Map();
  const point = V();
  function add(parent, x, y, z, angle, key, build, range, actor) {
    if (context) entries.push({ parent, pos: V(x,y,z), angle, key, build, range, actor });
  }
  function update(enabled, camera) {
    for (const item of entries) {
      if (!enabled) {
        if (item.node) item.node.visible = false;
        continue;
      }
      if (item.actor) item.actor.getWorldPosition(point);
      else {
        if (!item.world) item.world = item.parent.localToWorld(item.pos.clone());
        point.copy(item.world);
      }
      const radius = item.range + (item.node?.visible ? 4 : 0);
      const near = point.distanceToSquared(camera.position) < radius * radius;
      if (near && !item.node) {
        if (!templates.has(item.key)) {
          const model = new T.Group();
          item.build(model);
          bake(model);
          for (const m of model.children) m.receiveShadow = true;
          templates.set(item.key, model);
        }
        const node = item.node = templates.get(item.key).clone();
        node.position.copy(item.pos);
        node.rotation.y = item.angle;
        item.parent.add(node);
        node.updateWorldMatrix(true,true);
      }
      if (item.node) item.node.visible = near;
    }
  }
  // Folded leaves with a raised central vein, pointed tips and drooping ends.
  function spray(g,x,y,z,size,n,colors) {
    for (let i=0; i<n; i++) {
      const a = i*2.39996+x+z, l = size*(.65+.33*cos(i*4));
      grid(g,colors[i%colors.length],2,4,(u,v) => {
        const side = (u-.5)*l*.38*sin(PI*v);
        const reach = l*v*(.7+.23*cos(i));
        return [x+reach*cos(a)-side*sin(a),
          y+l*v*(.94+.35*sin(i)-.84*v)-abs(side)*.63,
          z+reach*sin(a)+side*cos(a)];
      });
    }
  }
  const greens = [0x406239,0x739144,0x9aa84d,0x315539];
  function planting(parent,x,y,z,kind) {
    add(parent,x,y,z,x+z,'plant'+kind,g => {
      const colors = [greens,[0xf5b6c8,0xf6dbe0,0xd890a3],
        [0xe87932,0xa6371c,0xc55328],[0xe9bc36,0xd59721,0xf4d96b]][kind];
      for (let i=0;i<9;i++) {
        const a=i*2.4, dx=.39*cos(a), dz=.39*sin(a);
        rod(g,0x543927,[0,.27,0],[dx,.02,dz],.083,.017,5);
        spray(g,dx,.025,dz,.28,9,greens);
        if (i%2) {
          const tip=[dx*1.6,1.2+i*.11,dz*1.6];
          rod(g,0x644531,[0,.82,0],tip,.037,.009,5);
          spray(g,...tip,.36,13,colors);
          spray(g,dx,tip[1]-.2,dz,.25,9,colors);
        }
      }
    },26);
  }
  function facade(parent,x,z,angle,w,idx) {
    const variant = idx%3;
    add(parent,x,0,z,angle,'shop'+w+'-'+variant,g => {
      // Projecting timber balcony, mortised brackets and copper rain chain.
      const half = w*.365;
      box(g,wood,0,3.67,.48,half*2,.13,.86);
      for (const y of [3.79,4.34]) box(g,cedar,0,y,.88,half*2,.075,.09);
      for (let j=-12;j<=12;j++) {
        const u=half*j/12;
        box(g,j%4 ? 0x5b3828 : 0x39291e,u,4.05,.87,j%4 ? .034 : .08,.58,.06);
        if (!(j%4)) rod(g,0x493020,[u,3.26,.18],[u,3.65,.82],.065,.052,6);
      }
      const end=-w*.445;
      for (let j=0;j<12;j++) {
        const y=.37+j*.206;
        rod(g,0x507066,[end,y,.82],[end,y+.12,.82],.036,.094,8);
        rod(g,0x47392f,[end,y+.12,.82],[end,y+.21,.82],.012,.012,5);
      }
      for (const d of [-1,1]) {
        const u=d*half*.55;
        box(g,cedar,u,3.83,.62,1.28,.23,.36);
        box(g,0x35281e,u,3.95,.62,1.2,.035,.32);
        for (let j=-2;j<=2;j++) {
          const px=u+j*.24;
          spray(g,px,3.97,.65,.37,10,greens);
          const col=[0xd36867,0xf3dbc2,0x9981bd][variant];
          oval(g,col,px,4.14+.05*cos(j*3),.74,.082,.061,.082,0,0,6);
        }
      }
      // Pleated fabric and stitched borders follow each of the four noren panels.
      for (let i=0;i<4;i++) {
        const u=-w*.215+(i-1.5)*w*.054;
        box(g,0xd2b284,u,1.74,.247,w*.051,.014,.011);
        box(g,0x42312b,u-w*.023,2.15,.245,.012,.89,.012);
      }
    },40);
  }
  function person(root,torso,head,hair,style,kimono) {
    add(head,0,0,0,0,'head'+style,g => {
      for (const d of [-1,1]) {
        rod(g,hair,[d*.019,.133,-.108],[d*.055,.136,-.096],.004,.002,5);
        oval(g,hair,d*.085,.139,-.041,.012,.038,.026,-.25,0,7);
        if (kimono) oval(g,0xeec787,d*.102,.079,0,.008,.014,.008,0,0,6);
      }
      oval(g,0x994f41,0,.064,-.108,.024,.004,.004,0,0,7);
      if (style===2) {
        for (const d of [-1,1]) {
          const rim = new T.TorusGeometry(.026,.0026,4,16);
          mesh(g,rim,0x362a26,d*.036,.111,-.116);
        }
        box(g,0x362a26,0,.112,-.116,.024,.004,.004);
      }
    },15,root);
    add(torso,0,0,0,0,'coat'+style,g => {
      if (kimono) {
        // Brocade motifs wrap around the flared skirt, below the obi.
        for (let j=0;j<19;j++) {
          const a=j*2.4, t=j/19, y=-.67+.43*t+.06*sin(a*2);
          const flower=group(g,(.218-.033*t)*sin(a),y,(.186-.028*t)*cos(a),a);
          for (let k=0;k<5;k++) {
            const r=k*tau/5;
            oval(flower,j%2?0xf2cb89:0xffe8df,.023*sin(r),.023*cos(r),0,.011,.021,.007,0,-r,6);
          }
          oval(flower,0xab593b,0,0,.006,.01,.01,.006,0,0,5);
        }
        for (let j=-4;j<=4;j++) box(g,0xddac59,j*.036,.155,-.144,.025,.025,.01,0,0,PI/4);
      } else {
        const leather=style%2 ? 0x803f25 : 0x394443;
        rod(g,0x523529,[-.15,.46,-.107],[.143,.04,-.134],.016,.016,6);
        box(g,leather,.136,.006,-.147,.204,.165,.076);
        box(g,0xa56b44,.136,.046,-.188,.202,.091,.016);
        box(g,0xe0bc78,.136,.012,-.2,.038,.031,.009);
        for (let j=0;j<3;j++) disk(g,0xd9cec1,0,.197+j*.069,-.138,.009,.009,7);
      }
    },22,root);
  }
  return { update, planting, facade, person };
})();
