'use strict';
// R28 decorative shrine and suspended wooden viewing-stage precincts.
// Locations are compressed game vignettes, not a measured historic site/map.
// No road/lot/collision/parking or camera alterations. No place-name signs.
const r28Landmarks=(()=>{
  const nodes=new Map(),stats={built:0,visible:0,errors:0};
  const dark=0x36291f,beam=0x745239,oldWood=0x92704d,red=0xa33725,stone=0x9b988a,cap=0x444749;
  let windowGlow;
  function mats(){
    if(windowGlow)return;
    windowGlow=context?new T.MeshStandardMaterial({color:0xead4aa,roughness:.88,emissive:0xffb96c,emissiveIntensity:.055,side:T.DoubleSide}):unlit(0xc59a69);
  }
  // Swept, hipped roof surfaces with actual eave trims and ridge, not cards.
  function roof(g,x,y,z,w,d,h,mat=tileMat){
    for(const a of [-1,1]){
      grid(g,mat,14,7,(u,v)=>{
        const hw=w*(.5-.21*v),xx=(u-.5)*2*hw;
        return [x+xx,y+h*(.25*v+.75*v*v)+.27*Math.pow(abs(u*2-1),5)*(1-v),z+a*d*.5*(1-v)];
      });
      grid(g,mat,8,7,(u,v)=>[x+a*w*(.5-.21*v),y+h*(.25*v+.75*v*v)+.27*(1-v),z+(u-.5)*d*(1-v)]);
      box(g,dark,x,y-.075,z+a*d*.49,w,.20,.20);
      box(g,dark,x+a*w*.49,y-.075,z,.19,.20,d);
      for(let i=0;i<=Math.ceil(w/.92);i++){
        const q=-w*.45+w*.9*i/Math.ceil(w/.92);
        rod(g,oldWood,[x+q,y-.18,z+a*d*.46],[x+q*.9,y+.25,z+a*d*.37],.038,.038,5);
      }
    }
    box(g,cap,x,y+h+.02,z,w*.60,.20,.25);
  }
  function stoneLantern(g,x,y,z,sz=1){
    box(g,0x77776d,x,y+.16*sz,z,.70*sz,.32*sz,.70*sz);
    rod(g,stone,[x,y+.28*sz,z],[x,y+1.08*sz,z],.15*sz,.13*sz,6);
    box(g,0x858175,x,y+1.12*sz,z,.58*sz,.16*sz,.58*sz);
    box(g,windowGlow,x,y+1.38*sz,z,.36*sz,.35*sz,.36*sz);
    for(let a of [-1,1])for(let b of [-1,1])box(g,stone,x+a*.204*sz,y+1.38*sz,z+b*.204*sz,.060*sz,.41*sz,.060*sz);
    // low pyramidal stone cap and finial
    let m=mesh(g,new T.ConeGeometry(.48*sz,.30*sz,4),0x696b63,x,y+1.63*sz,z);m.rotation.y=PI/4;
    oval(g,stone,x,y+1.83*sz,z,.12*sz,.13*sz,.12*sz,0,0,7);
  }
  function rail(g,x,y,z,w,d){
    const nx=Math.ceil(w/1.15),nz=Math.ceil(d/1.15);
    for(const a of [-1,1]){
      const zz=z+a*d/2,xx=x+a*w/2;
      for(const h of [.22,.82]){box(g,beam,x,y+h,zz,w,.12,.13);box(g,beam,xx,y+h,z,.13,.12,d);}
      for(let i=0;i<=nx;i++)box(g,dark,x-w/2+i*w/nx,y+.45,zz,.11,.98,.12);
      for(let i=1;i<nz;i++)box(g,dark,xx,y+.45,z-d/2+i*d/nz,.12,.98,.11);
    }
  }
  function stairs(g,x,y,z,w,count,tread,rise){
    for(let i=0;i<count;i++)box(g,stoneFace,x,y+(i+1)*rise*.5,z+i*tread,w,(i+1)*rise,tread+.035);
  }
  function wall(g,x,z,w){
    // Irregular, visibly individual dry-stone courses under white plaster.
    const cols=[0x888579,0xa09a8c,0x77786e,0xa6a091,0x929083,0x827e70];
    for(let row=0;row<3;row++){
      const n=Math.ceil(w/.89),ww=w/n;
      for(let j=0;j<n;j++){
        let cx=x-w/2+(j+.5)*ww;
        const d=0.59-row*.09;
        box(g,cols[(j*7+row*3)%cols.length],cx,.19+row*.36,z+(row*.04),ww-.037,.32,d,0,0,.035*sin(j*2.3+row));
      }
    }
    box(g,0x77766d,x,1.13,z,w+.07,.16,.56);
    // White lime-plaster spans and timber uprights, distinctive wall profile.
    const n=Math.ceil(w/3.2),ww=w/n;
    for(let i=0;i<n;i++){
      box(g,paleWall,x-w/2+(i+.5)*ww,2.02,z+.02,ww-.13,1.58,.35);
      box(g,beam,x-w/2+i*ww,2.01,z,.14,1.69,.41);
    }
    box(g,beam,x+w/2,2.01,z,.14,1.69,.41);
    box(g,dark,x,2.85,z,w+.14,.15,.54);
    for(let i=0;i<=Math.ceil(w/.56);i++){
      const xx=x-w/2+i*w/Math.ceil(w/.56);
      // paired pitched ceramic coping, restrained geometry
      box(g,tileMat,xx,2.98,z-.12,.59,.11,.39,-0, .32);
      box(g,tileMat,xx,2.98,z+.12,.59,.11,.39,0,-.32);
    }
    box(g,cap,x,3.06,z,w+.25,.11,.19);
  }
  function gate(g,x,z){
    const h=5.7,w=6.0;
    const a=group(g,x,0,z);
    const lacquer=typeof toriiLacquer!=='undefined'?toriiLacquer:material(red);
    for(const side of [-1,1]){
      const px=side*w*.43;
      rod(a,0x25272a,[px,0,0],[px,.64,0],.32,.29,10);
      rod(a,lacquer,[px,.60,0],[px*.94,h-.42,0],.255,.218,10);
      box(a,red,px*.94,h-1.16,0,.48,.20,.46);
      box(a,0x777468,px,.11,0,.70,.22,.70);
    }
    box(a,lacquer,0,h-1.1,0,w*1.07,.25,.32);
    box(a,lacquer,0,h-.34,0,w*1.13,.33,.43);
    box(a,0x292929,0,h-.07,0,w*1.18,.17,.55);
    for(const side of [-1,1]){box(a,0x292929,side*w*.57,h+.045,0,w*.17,.17,.56,0,0,side*.18);box(a,red,side*w*.60,h-.19,0,w*.13,.19,.41,0,0,side*.19);}
    // Uninscribed central plaque, braided shimenawa and folded shide.
    box(a,dark,0,h-.68,-.22,.47,.50,.075);
    const points=[[-2.45,3.71,0],[-1.22,3.43,0],[0,3.33,0],[1.22,3.43,0],[2.45,3.71,0]];
    for(let i=0;i<points.length-1;i++)rod(a,0xb9a076,points[i],points[i+1],.075,.075,7);
    for(const k of [-1.7,-.85,0,.85,1.7]){
      const yy=3.32+.15*abs(k);
      box(a,0xf1eada,k,yy-.15,0,.13,.30,.04,0,0,.25);
      box(a,0xf1eada,k+.055,yy-.37,0,.12,.26,.03,0,0,-.26);
    }
  }
  function shrine(g){
    // Entire ground starts behind the existing lot's back wall; no
    // collision footprint or drivable pavement is covered.
    box(g,stoneFace,0,-1.05,13.8,38,2.05,27.6);
    floor(g,greenGround,0,.02,13.8,38,27.5);
    floor(g,sideMat,0,.047,10.6,7.2,21.1);
    wall(g,-11.1,.3,14.8);wall(g,11.1,.3,14.8);
    gate(g,0,1.25);
    for(let x of [-5.5,5.5])stoneLantern(g,x,.03,4.8,1.05);
    stairs(g,0,.06,6.6,6.2,5,.53,.16);
    box(g,stoneFace,0,.45,15,19.2,.90,13.0);
    floor(g,sideMat,0,.925,15,18.8,12.6);
    // Raised hall on the axis of the shrine gate, white infill and
    // dark timber posts, covered worship porch.
    const hallY=.96,hallZ=17.2;
    box(g,paleWall,0,hallY+1.75,hallZ,13,3.50,6.8);
    for(let i=0;i<=6;i++){
      const x=-6.2+i*2.06;
      box(g,dark,x,hallY+1.78,hallZ-3.48,.21,3.62,.20);
      if(i<6){
        box(g,dark,x+1.03,hallY+1.54,hallZ-3.53,1.75,2.57,.07);
        box(g,windowGlow,x+1.03,hallY+2.17,hallZ-3.59,1.55,1.21,.045);
        for(let k=0;k<5;k++)box(g,beam,x+.42+k*.30,hallY+2.17,hallZ-3.64,.057,1.26,.065);
        box(g,beam,x+1.03,hallY+1.72,hallZ-3.65,1.65,.08,.08);
      }
      box(g,oldWood,x,hallY+1.72,hallZ-5.05,.23,3.48,.23);
      box(g,beam,x,hallY+3.37,hallZ-5.04,.49,.19,.39);
    }
    box(g,wood,0,hallY+.12,hallZ-4.91,13.7,.25,3.1);
    box(g,dark,0,hallY+3.48,hallZ-4.25,14.5,.26,.32);
    roof(g,0,hallY+3.63,hallZ,16.4,10.8,2.45,tileMat);
    roof(g,0,hallY+3.0,hallZ-5.24,11.7,4.7,.88,teahouseRoofMat);
    // Bright ceremonial red brackets and gold ridge pin, all above
    // the original porch axis. The Hachiman silhouette remains unique.
    box(g,red,0,hallY+2.88,hallZ-5.25,11.4,.18,.20);
    for(const a of [-1,1]){
      box(g,red,a*5.1,hallY+2.78,hallZ-5.25,.34,.42,.42);
      box(g,0xb49a6c,a*4.72,hallY+6.07,hallZ,.46,.20,.36);
    }
    for(const a of [-1,1]){
      stoneLantern(g,a*8.2,.93,10.1,.9);
      // modest stone purification basin and roofed side structure
      box(g,stoneFace,a*10.9,.52,11.5,2.5,1.04,1.48);
      box(g,0x56746f,a*10.9,1.065,11.5,2.12,.035,1.11);
      for(const b of [-1,1])for(const c of [-1,1])box(g,beam,a*10.9+b*1.4,1.30,11.5+c*.93,.13,2.60,.13);
      roof(g,a*10.9,2.66,11.5,3.5,2.95,.7,tileMat);
    }
    // Tall trees are on the precinct, not on the parking apron. Existing
    // tree/leaf materials automatically follow R21 seasons.
    for(const [x,z,h,k] of [[-14.8,7.4,10.3,'maple'],[14.6,7.8,10.8,'evergreen'],[-16.7,24.4,11.8,'evergreen'],[16.5,24,11.3,'sakura'],[-9,25.4,9.3,'maple'],[9,25.5,10.4,'ginkgo']])tree(g,x,z,h,.06,true,k);
  }
  function stage(g){
    // All geometry is north (valley side) of the existing -283.25 edge.
    // Kakezukuri-style timber columns are embedded in a hillside plinth,
    // deck projects toward the existing Kyoto town/hills panorama.
    box(g,stoneFace,0,-20.4,-14,34,22.0,32);
    box(g,stoneFace,0,-10.2,-14,33,1.4,31);
    const y=1.75,deckX=0,deckZ=-14.8,W=30,D=28;
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const x=-13.2+i*5.23,z=-2.0-j*5.03;
      box(g,stoneFace,x,-9.35,z,.95,.95,.95);
      box(g,oldWood,x,(-9.0+y)*.5,z,.45,y+9.0,.45);
      box(g,dark,x,y-.38,z,.74,.29,.74);
      if(i<5){
        for(const h of [-7.2,-3.8,-.68])box(g,beam,x+2.615,h,z,5.40,.28,.25);
        rod(g,oldWood,[x,-8.8,z],[x+5.23,-4.0,z],.13,.13,6);
        rod(g,oldWood,[x+5.23,-3.6,z],[x,.91,z],.13,.13,6);
      }
      if(j<5){
        for(const h of [-7.0,-3.45,-.50])box(g,beam,x,h,z-2.515,.25,.28,5.18);
        rod(g,oldWood,[x,-8.8,z],[x,-4.0,z-5.03],.12,.12,6);
        rod(g,oldWood,[x,-3.5,z-5.03],[x,.9,z],.12,.12,6);
      }
    }
    box(g,dark,deckX,y-.16,deckZ,W,.46,D);
    box(g,wood,deckX,y+.15,deckZ,W-.15,.22,D-.15);
    floor(g,wood,deckX,y+.263,deckZ,W-.12,D-.12);
    for(let i=0;i<46;i++)box(g,0x4d3828,-14.7+i*.65,y+.27,deckZ,.024,.025,D-.20);
    rail(g,0,y+.27,deckZ,W-.2,D-.2);
    // Hall retains timber portico and curved cypress-style roof while
    // leaving the east/valley deck legible from the original driving camera.
    const hx=-4.4,hz=-5.3,hy=y+.28;
    box(g,paleWall,hx,hy+2.05,hz,16.7,4.10,6.4);
    for(let side of [-1,1]){
      const zz=hz+side*3.25;
      for(let i=0;i<=8;i++){
        const xx=hx-8.1+i*2.02;
        box(g,dark,xx,hy+2.05,zz,.22,4.17,.22);
        if(i<8){
          box(g,dark,xx+1.01,hy+1.75,zz+side*.06,1.73,2.68,.12);
          box(g,windowGlow,xx+1.01,hy+2.26,zz+side*.13,1.53,1.41,.045);
          for(let k=0;k<5;k++)box(g,beam,xx+.42+k*.30,hy+2.26,zz+side*.17,.06,1.49,.07);
          box(g,beam,xx+1.01,hy+1.70,zz+side*.18,1.67,.09,.08);
        }
      }
      box(g,oldWood,hx,hy+.21,zz+side*.13,17,.20,.22);
      box(g,beam,hx,hy+4.0,zz,17.3,.30,.24);
    }
    for(let i=0;i<=8;i++){
      const xx=hx-8.1+i*2.02;
      box(g,oldWood,xx,hy+2.0,hz-5.0,.28,4.03,.28);
      box(g,beam,xx,hy+3.85,hz-5.0,.49,.23,.48);
    }
    box(g,dark,hx,hy+4.11,hz-4.25,17.6,.30,.38);
    roof(g,hx,hy+4.20,hz,20.9,10.9,3.45,teahouseRoofMat);
    // Low ridge crest and broad fascia catch the changing daylight.
    // Roof is on the original Kiyomizu stage (off the drivable summit).
    box(g,0x433c32,hx,hy+7.68,hz,12.35,.19,.31);
    for(const i of [-1,1]){
      box(g,oldWood,hx+i*5.99,hy+7.78,hz,.37,.19,.36);
      box(g,oldWood,hx+i*10.1,hy+4.08,hz,.28,.24,10.2);
    }
    // Decorative gable ridge and short front porch eaves.
    roof(g,hx,hy+3.82,hz-4.9,18.1,4.1,.9,teahouseRoofMat);
    for(const x of [-12.5,13.1])stoneLantern(g,x,hy,-10.7,1);
    // Bench and overlook enclosure at open, city-facing platform edge.
    for(let x of [5.9,10.4]){
      box(g,beam,x,hy+.58,-26.6,3.3,.12,.55);
      for(const k of [-1,1])box(g,dark,x+k*1.2,hy+.29,-26.6,.12,.58,.39);
    }
    // Mature autumn/sakura silhouettes below/along the stage, without
    // obstructing the existing parking surface or the raised viewing deck.
    for(const [x,z,h,k] of [[-18.5,-8.3,9.7,'maple'],[18.7,-10.2,9.2,'sakura'],[-18.5,-27.2,10.3,'maple'],[17.8,-26.3,9.9,'evergreen']])tree(g,x,z,h,-10.1,true,k);
  }
  function build(id){
    if(nodes.has(id))return nodes.get(id);
    const b=spotBy(id),prior=seed;seed=(838027+b.d*137)>>>0;
    let g;
    try{
      mats();
      // Shrine leading z=back+1.78; stage is beyond north edge by 2.45m.
      g=id==='hachiman'?group(scene,b.x,gradeY(b.d)+.035,-lineS(b.d)+19.20):group(scene,-LOT-37,gradeY(LOT),-LOT_S-15.0);
      g.name='r28-landmark-'+id;
      (id==='hachiman'?shrine:stage)(g);
      bake(g);
      g.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!o.material.transparent&&!o.material.alphaTest;}});
      g.visible=false;g.updateWorldMatrix(true,true);nodes.set(id,g);stats.built=nodes.size;
      if(context)renderer.shadowMap.needsUpdate=true;
      return g;
    }catch(e){stats.errors++;console.warn('R28 landmark fallback',id,e);if(g)scene.remove(g);nodes.set(id,null);return null;}
    finally{seed=prior;}
  }
  function update(p){
    if(!p||!startupR20.allowed)return;
    const ids=['hachiman','peak'];
    const dist=id=>{const b=spotBy(id);return Math.hypot(p.x-b.x,p.s-b.s);};
    const next=ids.filter(id=>!nodes.has(id)&&dist(id)<(id==='peak'?155:130)).sort((a,b)=>dist(a)-dist(b))[0];
    if(next&&r43Budget.claim('landmark'))build(next);
    stats.visible=0;
    for(const [id,g] of nodes)if(g){
      const show=dist(id)<(id==='peak'?155:130)&&!(typeof loopR26!=='undefined'&&loopR26.branch(p)&&abs(p.s-centerS(-p.x))>18);
      if(g.visible!==show&&context)renderer.shadowMap.needsUpdate=true;
      g.visible=show;if(show)stats.visible++;
    }
    if(windowGlow?.emissiveIntensity!==undefined)windowGlow.emissiveIntensity=.055+(typeof streetAtmosR15!=='undefined'?streetAtmosR15.brightness():0)*.85;
  }
  return {update,stats};
})();
