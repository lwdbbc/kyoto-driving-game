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
    if (stone && enabled && stone.userData.atmos !== currentAtmos) {
      stone.userData.atmos = currentAtmos;
      const wet = currentAtmos === 'rain';
      stone.roughness = wet ? .21 : .72;
      stone.envMapIntensity = wet ? .84 : .23;
      stone.color.setHex(wet ? 0xadafb2 : 0xffffff);
    }
    for (const item of entries) {
      if (!enabled) {
        if (item.node) item.node.visible = false;
        if (item.replaces) for (const m of item.replaces) m.visible = true;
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
        if (item.replaces) for (const part of node.children) part.castShadow = true;
        node.position.copy(item.pos);
        node.rotation.y = item.angle;
        item.parent.add(node);
        node.updateWorldMatrix(true,true);
      }
      if (item.node) item.node.visible = near;
      if (item.replaces) for (const m of item.replaces) m.visible = !near;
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
  function person(root,torso,head,hair,style,kimono,demo) {
    if (!demo) add(head,0,0,0,0,'head'+style,g => {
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
  // Seven pedestrians along the demonstration block. Keep the animated neck
  // and limb hierarchy, exchanging only the baked head at close range.
  function portrait(person,i,kimono,suit) {
    const {root,head,upper} = person;
    const skin = [0xe1ad8d,0xc78e70,0xf0c29e,0xd4a080,0xe2ae98,0xc7896c,0xe5ba9b][i];
    const hair = [0x241617,0x493425,0x191415,0x272323,0x372627,0x52423a,0x201918][i];
    const original = head.children.slice();
    add(head,0,0,0,0,'face'+i,g => {
      const rings = [[-.04,.047,.04,0],[.028,.048,.046,0],[.039,.035,.057,-.046],
        [.058,.063,.077,-.029],[.087,.081,.092,-.017],[.116,.086,.09,-.011],
        [.141,.087,.096,-.012],[.179,.084,.09,-.006],[.215,.057,.063,0],[.23,.004,.005,0]];
      const width=.93+.035*(i%5);
      grid(g,skin,20,rings.length-1,(u,v,k,j)=>{
        const [y,w,d,z]=rings[j];
        return [width*w*sin(tau*u),y,z+d*cos(tau*u)];
      });
      for (const d of [-1,1]) {
        oval(g,skin,d*.086*width,.101,.002,.014,.025,.014,0,0,8);
        oval(g,0x3e2820,d*.032,.111,-.096,.013,.0045,.005,0,d*.08,8);
        rod(g,hair,[d*.018,.129,-.102],[d*.052,.133,-.088],.0035,.002,5);
        if (kimono) oval(g,0xf1c374,d*.092,.072,0,.006,.011,.006,0,0,6);
      }
      rod(g,skin,[0,.091,-.115],[0,.127,-.097],.011,.004,8);
      oval(g,0x984e43,0,.069,-.109,.019,.0035,.003,0,0,8);
      oval(g,hair,0,.178,.008,.099,.075,.111,.18,0,16);
      oval(g,hair,0,.134,.06,.094,.091,.063,0,0,12);
      for(let n=-4;n<=4;n++){
        const x=n*.019;
        oval(g,hair,x,.176+.012*sin(n+i),-.077+4*x*x,.023,.041,.018,.32,.32*sin(i+1),7);
      }
      if(kimono){
        oval(g,hair,0,.19,.117,.064,.063,.059,0,0,12);
        rod(g,0xc6a15d,[-.1,.168,.1],[.115,.232,.1],.004,.004,6);
        for(let k=0;k<5;k++) oval(g,suit,.1+.018*cos(k*1.257),.224+.018*sin(k*1.257),.09,.014,.014,.014,0,0,6);
      } else if (i===1) {
        oval(g,hair,0,.046,.078,.098,.156,.063,0,0,12);
      } else if (i===5) {
        for(const d of [-1,1]) mesh(g,new T.TorusGeometry(.023,.0025,4,16),hair,d*.033,.111,-.109);
        box(g,hair,0,.113,-.112,.022,.004,.004);
      }
    },14,root);
    const face = entries[entries.length-1];
    face.replaces = original;
    add(upper,0,0,0,0,'garment'+i,g=>{
      const trim = kimono ? 0xffefd6 : 0x53443b;
      for(const d of [-1,1]){
        rod(g,trim,[d*.078,.461,-.056],[-d*.033,.29,-.139],.016,.01,7);
        rod(g,suit,[d*.11,.446,-.071],[0,.247,-.137],.023,.012,7);
      }
      if(kimono){
        for(let j=0;j<7;j++) {
          const x=(j-3)*.042;
          box(g,j%2?0xf1d6a2:0x8a4939,x,.09,.233,.027,.027,.012,0,0,PI/4);
        }
      }else{
        // Fitted, flared jacket with a separate hem.
        grid(g,suit,24,6,(u,v)=>{
          const a=u*tau, flare=.028*(1-v)+.006*cos(10*a);
          return [(flare+.165)*sin(a),-.19+.39*v,(flare+.125)*cos(a)];
        });
      }
    },18,root);
  }
  // The first eight shop bays on each side of the river approach only.
  function storefront(parent,x,z,angle,w,id) {
    if (z > -161 || z < -224 || abs(x)>9) return;
    add(parent,x,0,z,angle,'display'+id,g=>{
      const [,,fabric] = businesses[id];
      const left = -w*.36;
      // Blade sign facing traffic in both directions.
      box(g,wood,left,3.28,1.01,.095,.105,1.82);
      box(g,0x39291f,left,2.53,1.48,.128,1.32,.60);
      for (const d of [-1,1])
        plane(g,signs[id][1],left+d*.068,2.53,1.48,.49,1.21,d*PI/2);
      for (const u of [1.26,1.7]) rod(g,0x322b22,[left,3.15,u],[left,3.31,u],.019,.019,5);
      // Curved noren with scalloped hems and the actual shop name.
      for(let k=0;k<4;k++){
        const cx=-w*.215+(k-1.5)*w*.054;
        grid(g,fabric,10,5,(u,v)=>[cx+(u-.5)*w*.052,
          1.69+v*.92+.026*cos(u*6+k)*(1-v),.295+.034*sin(u*12+id)+.07*(1-v)]);
      }
      plane(g,signs[id][0],-w*.215,2.19,.413,1.48,.31);
      // Backlit display cabinet and a low light strip behind the glass.
      const amber = unlit([0xffc174,0xffdea2,0xffaf62][id%3]);
      for(const y of [.78,1.37,1.96]){
        box(g,cedar,.99,y,-.32,2.97,.061,.42);
        box(g,amber,.99,y-.037,-.14,2.9,.014,.019);
        for(let k=0;k<6;k++){
          const u=-.2+k*.465;
          const size=.092+.021*cos(id+k+y);
          const glaze=[0xf6ead0,0x497675,0xa95d32,0x443937][(id+k)%4];
          if(id%3===0) {
            box(g,glaze,u,y+.17,-.31,.26,.275,.19);
            box(g,0xe7bb71,u,y+.18,-.206,.06,.26,.012);
          } else {
            rod(g,glaze,[u,y+.03,-.3],[u,y+.22,-.3],size*.65,size*1.23,10);
            rod(g,0xe1b675,[u,y+.218,-.3],[u,y+.232,-.3],size*1.23,size*1.23,10);
          }
        }
      }
      // Ribbed paper lantern and bent brass suspension.
      const lx=-.56;
      rod(g,0x513520,[lx,3.12,1.06],[lx,2.48,1.06],.018,.018,6);
      oval(g,amber,lx,2.19,1.06,.222,.345,.222,0,0,14);
      for(let n=-5;n<=5;n++){
        const r=.226*Math.sqrt(1-(n*.17)**2);
        rod(g,0x744022,[lx,2.19+n*.058,1.06],[lx,2.2+n*.058,1.06],r,r,12);
      }
      for(const y of [1.865,2.515])box(g,0x322620,lx,y,1.06,.24,.055,.24);
      for(let k=0;k<3;k++) spray(g,2.6+k*.16,.33,.78,.64,14,greens);
      box(g,cedar,2.76,.24,.79,.74,.24,.38);
    },29);
  }
  let stone;
  function pavingDemo() {
    if (!context) return;
    for(let j=0;j<4;j++) add(scene,0,0,-169-16*j,0,'stone',g=>{
      const cv=canvas(512,512,a=>{
        a.fillStyle='#45423e'; a.fillRect(0,0,512,512);
        for(let y=0;y<16;y++)for(let x=-1;x<8;x++){
          const u=x*64+(y%2)*32, v=y*32;
          const n=Math.round(110+13*sin(x*27+y*17));
          a.fillStyle='rgb('+n+','+(n-4)+','+(n-9)+')';
          a.fillRect(u+1,v+1,62,30);
          a.fillStyle='#ffffff33'; a.fillRect(u+2,v+1,60,1);
        }
        const data=a.getImageData(0,0,512,512);
        let noise=4923;
        for(let k=0;k<data.data.length;k+=4){
          noise=(noise*16807)%2147483647;
          for(let c=0;c<3;c++) data.data[k+c]+=noise%27-13;
        }
        a.putImageData(data,0,0);
      });
      stone=new T.MeshStandardMaterial({map:texture(cv,2,4),
        normalMap:normalMapFromCanvas(cv,1.7,2,4),roughness:.72,metalness:.04,
        polygonOffset:true,polygonOffsetFactor:-.12,polygonOffsetUnits:0});
      floor(g,stone,0,.002,0,9.36,16);
    },46);
  }
  pavingDemo();
  return { update, planting, facade, person, portrait, storefront };
})();
