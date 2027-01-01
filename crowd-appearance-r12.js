'use strict';
// R12: stable curated identities; three original animated meshes, no duplicate
// texture downloads. Palette variations are shader uniforms, props are batched
// per attachment bone. Near/far IDs and proportions are identical.
const crowdAppearanceR12=(()=>{
  const raw=[
 ['男游客',0,'adult',1.82,1.06,0x7b4939,0x304c58,1,'dark','camera',0x403731],
 ['女游客',1,'youth',1.64,.95,0xeee0bd,0x385a55,0,'brown','sunhat',0xa86138],
 ['青年情侣男',0,'youth',1.79,.94,0x4a7284,0x303a46,0,'dark','crossbody',0xb98747],
 ['青年情侣女',1,'youth',1.58,.91,0x9a4757,0x6c7790,1,'brown','bun',0x794651],
 ['本地老人女',1,'elder',1.48,1.06,0x7a7962,0x514955,0,'silver','scarf',0xbdb19a],
 ['摄影师',0,'adult',1.87,1.10,0x536949,0x7b654f,0,'dark','camera',0x292b28],
 ['本地老人男',2,'elder',1.62,1.03,0x95816c,0x5a5858,0,'silver','flatcap',0x58564f],
 ['女学生',1,'youth',1.59,.88,0x526777,0x3b3c4a,2,'dark','backpack',0x8d704e],
 ['通勤男',2,'adult',1.77,.96,0x384854,0x5b5850,0,'dark','briefcase',0x493425],
 ['茶屋店员',1,'adult',1.60,1.07,0xdfc7a7,0x574b39,0,'dark','apron',0x344a42],
 ['母亲',1,'adult',1.67,1.06,0x526d68,0x7d7770,0,'brown','tote',0xb49062],
 ['父亲',0,'adult',1.78,1.14,0x827866,0x405263,1,'dark','backpack',0x584834],
 ['小男孩',0,'child',1.24,1.00,0xd7b04d,0x535b7c,1,'dark','basecap',0x355e8a],
 ['小女孩',1,'child',1.15,.94,0xbd586d,0x576d83,0,'brown','childpack',0x9982aa],
 ['商务女士',1,'adult',1.72,.94,0x414c64,0x7d7771,0,'dark','bun',0x8a5248],
 ['背包客',0,'adult',1.85,.91,0xbcb7a5,0x5a5f3f,0,'brown','backpack',0x6b4c36],
 ['退休游客女',1,'elder',1.52,1.15,0x8e667c,0x343f4b,0,'silver','sunhat',0xb49b75],
 ['大学生男',0,'youth',1.74,.87,0x6c575d,0x74816d,2,'dark','basecap',0x52473a],
 ['咖啡店员',2,'adult',1.70,1.01,0x80715f,0x3c4d51,0,'dark','apron',0xa66e39],
 ['老夫妇男',0,'elder',1.61,1.08,0x566f7f,0x5a5149,0,'silver','scarf',0xa89b79],
 ['购物女士',1,'adult',1.64,1.12,0xa36234,0x47485c,2,'brown','tote',0x766955],
 ['长途游客',2,'adult',1.81,1.13,0x446c58,0x756452,1,'brown','flatcap',0x757b6c],
 ['少女游客',1,'youth',1.63,.89,0xa2a86d,0x4c6183,0,'dark','pony',0x3b4244],
 ['礼品店员',2,'adult',1.76,1.04,0x686576,0x5b5d56,0,'dark','apron',0x826c51],
 ['男高中生',0,'youth',1.69,.86,0xc1b3ac,0x5c5366,1,'dark','crossbody',0x687a54],
 ['女摄影客',1,'adult',1.70,1.04,0x4e7390,0x8b7266,0,'brown','camera',0x514339],
 ['本地母亲',1,'adult',1.61,1.12,0x7d5445,0x626849,1,'dark','pony',0x62564b],
 ['男游客二',0,'adult',1.76,1.11,0x989252,0x564d64,2,'brown','sunhat',0xc4aa7a],
 ['退休老师',2,'elder',1.65,1.01,0x987269,0x3f4c4e,0,'silver','briefcase',0x5a4438],
 ['高个女青年',1,'youth',1.78,.90,0xb9b1ab,0x55765e,1,'dark','crossbody',0x8d5141],
 ['男童游客',0,'child',1.32,.99,0x5c9b91,0x676064,2,'brown','childpack',0xb25943],
 ['女生游客',1,'child',1.28,.96,0xd4a24c,0x526b63,1,'dark','basecap',0x6d5985],
    // R102 attraction-specific visitors; original 0–31 roster is unchanged.
    ['和服游客·桔梗',1,'youth',1.64,.97,0x60688c,0xd9bd79,0,'dark','kimono',0xdbe0cc],
    ['和服游客·朱茶',1,'adult',1.61,1.04,0x9c4945,0xe0c58b,1,'dark','kimono',0xf0d3a8],
    ['和服游客·青竹',1,'adult',1.68,1.00,0x487c78,0xe5bca3,2,'brown','kimono',0xdcc47c],
    ['和服游客·藤紫',1,'elder',1.53,1.09,0x826789,0xd4b99b,0,'silver','kimono',0xece0c9],
    ['购物游客',1,'adult',1.66,1.01,0xc58c60,0x52617c,1,'brown','shoppingbag',0xe4d2a9],
    ['男购物游客',0,'adult',1.78,1.08,0x62866d,0x5d6372,0,'dark','shoppingbag',0xa88663],

  ];
  const kinds=['man-rig','woman-rig','business-rig'],profiles=raw.map((a,id)=>({id,role:a[0],kind:kinds[a[1]],age:a[2],h:a[3],w:a[4],top:a[5],bottom:a[6],pattern:a[7],hair:a[8],accent:a[9],trim:a[10]}));
  const assigned=new Map();
  const patrons=[20,22,21,23,24,25,26,27,28,29,30,31,4,14,8,10,18,15,7,11,5,19,2,0,17,25,6,21,1,9,26,12,13,29,3,22,16,27,24,28,20,31,30,23];
  function dress(rec){
    if(rec.appearance)return rec.appearance;
    const i=Math.abs(Math.floor(rec.variant||0)),base=profiles[rec.role==='greet'&&i>69?[9,18,23][i%3]:(i<20?i:patrons[(i-20)%patrons.length])];
    const repeat=assigned.get(base.id)||0;assigned.set(base.id,repeat+1);
    // Distinct whole-outfit combinations even when a base profile recurs.
    // The secondary palette keeps realistic fabric tones without matching
    // the preceding person's shirt, pants and accessory.
    const p={...base,lookID:i};
    if(repeat){
      const altTop=[0xb66045,0x355b81,0xcf9f55,0x6d9877,0x6c527e,0xe3d6b8,0x805c40,0xbd7891,0x327783,0x626d39,0xccb34c,0x6f7888];
      const altBottom=[0x8c8175,0x385775,0x553e4e,0x9e8e60,0x466359,0x2e3b4f,0xae9a8d,0x655575];
      p.top=altTop[(i*7+repeat)%altTop.length];p.bottom=altBottom[(i*3+repeat)%altBottom.length];
      p.pattern=(base.pattern+repeat)%3;p.h=base.h+(repeat%2?.035:-.035);p.w=base.w+(repeat%2?.045:-.035);
      p.trim=[0x805d44,0x4e6573,0xb49c77,0x674951,0x5c705b,0x837c75][(i+repeat)%6];
    }
    rec.appearance=p;rec.kind=p.kind;rec.h=p.h;rec.w=p.w;
    return p;
  }
  const matCache=new Map(),shapes=new WeakMap();
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=t=>t*t*(3-2*t);
  function material(m,rec,mesh,atlas=null){
    if(!m.map?.image||!mesh.geometry)return m;
    const ap=rec.appearance,key=ap.lookID+':'+m.uuid+(atlas?':r98':'');
    if(matCache.has(key))return matCache.get(key);
    mesh.geometry.computeBoundingBox();const bb=mesh.geometry.boundingBox,bodyY=mesh.geometry.userData.r98BodyY,minY=bodyY?bodyY[0]:bb.min.y,rangeY=Math.max(.1,bodyY?bodyY[1]:bb.max.y-minY);
    const result=m.clone(), tone=c=>{const v=new T.Color(c);return new T.Vector3(Math.sqrt(v.r),Math.sqrt(v.g),Math.sqrt(v.b));};
    if(atlas){
      // The source maps already contain baked photographic shading. The
      // unified atlas removes three heavy per-fragment texture fetches; one
      // single rough diffuse surface is more appropriate to everyday fabric.
      result.map=atlas;result.normalMap=null;result.roughnessMap=null;result.metalnessMap=null;result.aoMap=null;result.color.set(0xffffff);result.roughness=.88;result.metalness=0;result.envMapIntensity=.10;
    }
    // Stable individual complexion: preserve the photographic eye, lip and
    // hair pixels; tint only skin, in linear space, never the whole head.
    const faceIndex=((Math.imul(ap.lookID+107,2654435761)>>>25)+ap.id*3)%8;
    const skinTones=[0xffeadb,0xf3d7bb,0xe5bd9a,0xd2a17f,0xf9dbc8,0xc99e85,0xeed0b0,0xdfb59f];
    const skinTone=tone(skinTones[faceIndex]);
    const uniforms={
      r94Skin:{value:skinTone},r94Face:{value:faceIndex},
      r12Top:{value:tone(ap.top)},r12Bottom:{value:tone(ap.bottom)},r12Hair:{value:tone(ap.hair==='silver'?0xb0aca5:ap.hair==='brown'?0x664333:0x332925)},r12Age:{value:ap.age==='elder'?1:0},r12Pattern:{value:ap.pattern},r12Kind:{value:ap.kind==='woman-rig'?1:ap.kind==='business-rig'?2:0},r12Y:{value:new T.Vector2(minY,rangeY)}
    };
    result.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR12Rest;'+(atlas?'\nattribute float r98Head; varying float vR98Head;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvR12Rest=position;'+(atlas?'\nvR98Head=r98Head;':''));
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR12Rest;\nuniform vec3 r12Top,r12Bottom,r12Hair,r94Skin;\nuniform float r94Face;\nuniform vec2 r12Y;\nuniform float r12Age,r12Pattern,r12Kind;'+(atlas?'\nvarying float vR98Head;':'')).replace('#include <map_fragment>',[
        '#include <map_fragment>',
        'float r12h=(vR12Rest.y-r12Y.x)/r12Y.y;',
        'vec3 c12=sqrt(max(diffuseColor.rgb,vec3(0.0)));',
        'float l12=dot(c12,vec3(.33,.34,.33));',
        atlas?'if(vR98Head>.5){':'',
        // Preserve eyes, lips, brows and hair. Only warm skin texels receive
        // complexion variation. Gray/brown hair retains its source strands.
        atlas?'float hf=clamp(vR98Head-1.,0.,1.); float skinMask=smoothstep(.015,.075,c12.r-c12.g)*smoothstep(-.015,.045,c12.g-c12.b)*smoothstep(.24,.53,l12); vec3 hT=mix(vec3(1.),r94Skin*r94Skin,.55); diffuseColor.rgb*=mix(vec3(1.),hT,skinMask);':'',
        atlas?'float hi=smoothstep(.66,.86,hf)*(1.-smoothstep(.18,.49,l12)); float agemix=r12Age>.5?.86:.55; vec3 ht=r12Hair*mix(.48,1.15,clamp(l12*2.5,0.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,ht*ht,hi*agemix); }else {':'',
        'bool yellow12=(c12.r>c12.g+.10&&c12.g>c12.b+.15&&c12.r>.48);',
        'bool exposed12=abs(vR12Rest.x)>r12Y.y*.19||r12h>.77;',
        'bool skin12=exposed12&&(c12.r>c12.g+.055&&c12.g>c12.b+.028&&c12.r>.38&&!yellow12);',
        'bool white12=(l12>.78&&abs(c12.r-c12.g)<.07&&abs(c12.g-c12.b)<.07);',
        'if(skin12){',
        'float cheek94=smoothstep(.835,.87,r12h)*(1.-smoothstep(.91,.95,r12h));',
        'float warmth94=(.014+.018*mod(r94Face,3.))*cheek94;',
        'vec3 tint94=r94Skin*vec3(1.+warmth94,1.,1.-warmth94);',
        'diffuseColor.rgb*=mix(vec3(1.),tint94*tint94,.61);',
        'diffuseColor.rgb*=mix(.97,1.09,smoothstep(.34,.72,l12));',
        '}',
        'if(r12h>.82){',
        'if((r12h>.94||(r12h>.885&&vR12Rest.z<-.015*r12Y.y))&&l12<.54){',
        'float k12=mix(.68,1.18,clamp(l12*2.7,0.,1.));',
        'vec3 t12=r12Hair*k12;',
        'diffuseColor.rgb=mix(diffuseColor.rgb,t12*t12,(1.-smoothstep(.27,.54,l12))*(r12Age>.5?.82:.44));',
        '}}else if(r12h>.055&&!skin12&&!white12&&l12>.10){',
        'bool top12=r12h>.48;',
        'if(r12Kind>.5&&r12Kind<1.5)top12=r12h>.47;',
        'if(r12Kind<.5)top12=r12h>.48;',
        'vec3 hue12=top12?r12Top:r12Bottom;',
        'float ref12=top12?(r12Kind>.5&&r12Kind<1.5?.59:r12Kind>1.5?.22:.34):(r12Kind>1.5?.23:.29);',
        'float shade12=clamp(l12/max(.1,ref12),.38,1.55);',
        'float weave12=1.;',
        'if(top12&&r12Pattern>.5){',
        'float stripe12=smoothstep(.18,.43,abs(sin(vR12Rest.y/r12Y.y*40.0)));',
        'weave12=mix(.83,1.06,stripe12);',
        'if(r12Pattern>1.5)weave12*=mix(.82,1.06,smoothstep(.20,.45,abs(sin(vR12Rest.x/r12Y.y*45.0))));',
        '}',
        'vec3 fabric12=clamp(hue12*shade12*weave12,0.,1.);',
        'diffuseColor.rgb=mix(diffuseColor.rgb,fabric12*fabric12,.91);',
        '}',atlas?'}':''
      ].join('\n'));
    };
    result.customProgramCacheKey=()=> atlas?'r98-single-atlas-skin':'r94-wardrobe-skin';
    matCache.set(key,result);return result;
  }
  // Integrated vertex reshaping of child/elder heads, feathered to neck.
  // Bone rest pose, skin weights and R11 gaze limits remain unchanged.
  function ageGeometry(mesh,ap){
    const src=mesh.geometry;let variants=shapes.get(src);if(!variants){variants=new Map();shapes.set(src,variants);}
    const faceShape=(ap.id+Math.floor(ap.lookID/3))%8,shapeKey=ap.age+':'+faceShape;
    if(variants.has(shapeKey)){mesh.geometry=variants.get(shapeKey);return;}
    // Share immutable UV, normals, index and skin weights. Only the
    // rest positions vary, preventing a geometry-memory spike on mobile.
    const geo=new T.BufferGeometry();geo.setIndex(src.index);
    for(const [name,attr] of Object.entries(src.attributes))geo.setAttribute(name,name==='position'?attr.clone():attr);
    for(const group of src.groups)geo.addGroup(group.start,group.count,group.materialIndex);
    const pos=geo.getAttribute('position');geo.computeBoundingBox();const b=geo.boundingBox,h=b.max.y-b.min.y;
    for(let i=0;i<pos.count;i++){
      const y=(pos.getY(i)-b.min.y)/h,x=pos.getX(i),z=pos.getZ(i),head=smooth(clamp((y-.82)/.10,0,1));
      // Small continuous facial silhouette changes (not detachable heads):
      // jaw width, cheek fullness and profile, all fade at collar level.
      const jaw=[.035,-.10,.10,-.065,.07,-.025,.12,-.12][faceShape],profile=[.015,.07,-.045,-.065,.045,-.025,.08,-.035][faceShape];
      const cheek=Math.exp(-Math.pow((y-.891)/.030,2)),chin=Math.exp(-Math.pow((y-.851)/.025,2)),forehead=Math.exp(-Math.pow((y-.951)/.037,2));
      const width=jaw*(.55*chin+.8*cheek+.42*forehead);
      const front=Math.max(0,z-(b.min.z+b.max.z)*.5),nose=Math.exp(-Math.pow((y-.887)/.023,2))*Math.exp(-Math.pow(x/(h*.036),2));
      const child=ap.age==='child',old=ap.age==='elder';
      const wx=1+head*(width+(child?.16:old?-.035:0)),wz=1+head*(profile+(child?.12:old?.035:0));
      pos.setXYZ(i,x*wx,pos.getY(i)+head*(child?.022*h:0),z*wz+head*front*nose*profile*.65);
    }
    pos.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();variants.set(shapeKey,geo);mesh.geometry=geo;
  }
  const accentMaterial=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.92,metalness:.02,side:T.DoubleSide});
  // One merged, light mesh per attachment bone. All positions originate in
  // the actor's normalized coordinates; inverse bone space preserves motion.
  function accessories(n,rec){
    const ap=rec.appearance,h=rec.h,w=rec.w,head=n.head,torso=n.spine,sets=new Map();
    if(!head||!torso)return;
    n.g.updateMatrixWorld(true);
    const hr=head.getWorldPosition(new T.Vector3());n.g.worldToLocal(hr);
    let cx=hr.x,cz=hr.z,centerY=h*.942,actualHeadTop=h,actualHeadWidth=null;
    if(n.integratedFace&&['sunhat','flatcap','basecap'].includes(ap.accent)){
      const fit=new T.Box3(),v=new T.Vector3();
      n.model.traverse(o=>{
        const mask=o.geometry?.attributes.r98Head;if(!o.isSkinnedMesh||!mask)return;
        o.skeleton.update();
        for(let j=0;j<mask.count;j++)if(mask.getX(j)>.99){o.getVertexPosition(j,v);o.localToWorld(v);n.g.worldToLocal(v);fit.expandByPoint(v);}
      });
      if(!fit.isEmpty()){const c=fit.getCenter(v);cx=c.x;cz=c.z;centerY=c.y;actualHeadTop=fit.max.y;actualHeadWidth=(fit.max.x-fit.min.x)*.5;}
    }
    function add(bone,geo,color,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
      const a=new T.Object3D();a.position.set(x,y,z);a.rotation.set(rx,ry,rz);a.scale.set(sx,sy,sz);a.updateMatrix();
      let g=geo.index?geo.toNonIndexed():geo;g.applyMatrix4(a.matrix);g.applyMatrix4(n.g.matrixWorld);g.applyMatrix4(bone.matrixWorld.clone().invert());
      const p=g.getAttribute('position'),nm=g.getAttribute('normal'),c=new T.Color(color);
      const list=sets.get(bone)||{p:[],n:[],c:[]};
      for(let i=0;i<p.count;i++){list.p.push(p.getX(i),p.getY(i),p.getZ(i));list.n.push(nm.getX(i),nm.getY(i),nm.getZ(i));list.c.push(c.r,c.g,c.b);}
      sets.set(bone,list);geo.dispose();if(g!==geo)g.dispose();
    }
    const k=h/1.7,hw=actualHeadWidth?Math.max(.060*k,actualHeadWidth):(ap.age==='child'?.108:.093)*k*w;
    const box=(b,c,x,y,z,dx,dy,dz,rz=0)=>add(b,new T.BoxGeometry(dx,dy,dz),c,x,y,z,0,0,rz);
    const oval=(b,c,x,y,z,dx,dy,dz)=>add(b,new T.SphereGeometry(1,9,6),c,x,y,z,0,0,0,dx,dy,dz);
    const cyl=(b,c,x,y,z,r1,r2,t)=>add(b,new T.CylinderGeometry(r1,r2,t,14,1),c,x,y,z);
    const a=ap.accent,c=ap.trim,front=-.125*k,back=.122*k;
    if(n.integratedFace){
      // A real low fabric collar conceals the junction of the new neck
      // and the existing coat. It shares the torso attachment batch.
      const collar=ap.accent==='scarf'?ap.trim:ap.kind==='business-rig'?0xd9cfc2:ap.top;
      add(torso,new T.CylinderGeometry(.074*k*w,.106*k*w,.083*k,12,1,true),collar,0,h*.794,-.004*k);
    }
    if(a==='sunhat'||a==='flatcap'||a==='basecap'){
      const brim=a==='sunhat'?hw*1.65:hw*1.22;
      if(a==='sunhat'){
        cyl(head,c,cx,actualHeadTop-.055*k,cz,brim,brim,.010*k);
        cyl(head,c,cx,actualHeadTop-.015*k,cz,hw*1.03,hw*1.14,.081*k);
        cyl(head,0x4e423b,cx,actualHeadTop-.040*k,cz,hw*1.15,hw*1.18,.013*k);
      }else{
        oval(head,c,cx,actualHeadTop-.031*k,cz,hw*1.13,.062*k,hw*1.25);
        oval(head,c,cx,actualHeadTop-.064*k,cz-.063*k,brim*.91,.009*k,hw*1.06);
      }
    }
    if(!n.integratedFace&&(a==='bun'||a==='pony')){
      const hc=ap.hair==='brown'?0x493025:0x231f1c;
      if(a==='bun')oval(head,hc,cx,centerY+.008*k,cz+.10*k,hw*.73,.063*k,.058*k);
      else{oval(head,hc,cx,centerY-.065*k,cz+.103*k,.046*k,.113*k,.045*k);oval(head,c,cx,centerY+.017*k,cz+.109*k,.040*k,.012*k,.035*k);}
    }
    if(a==='backpack'||a==='childpack'){
      const dz=a==='childpack'?.085:.105,dy=a==='childpack'?.29:.36;
      oval(torso,c,0,h*.635,back+.057*k,.143*k*w,dy*.53*k,dz*k);
      box(torso,c,0,h*.60,back+.125*k,.20*k*w,.115*k,.030*k);
      for(const sign of [-1,1])box(torso,c,sign*.102*k*w,h*.71,front-.009*k,.028*k,.25*k,.024*k,sign*.08);
    }else if(a==='crossbody'||a==='tote'||a==='briefcase'){
      const sign=rec.variant%2?1:-1,xx=sign*.19*k*w,yy=h*(a==='briefcase'?.49:.53);
      oval(torso,c,xx,yy,front*.45,.094*k,.115*k,.057*k);
      box(torso,c,xx,yy+.055*k,front*.53,.16*k,.095*k,.10*k);
      if(a==='crossbody')box(torso,0x6b5b46,0,h*.665,front-.016*k,.028*k,.43*k,.020*k,-sign*.55);
      else box(torso,c,sign*.12*k*w,h*.64,front*.7,.022*k,.28*k,.022*k,sign*.23);
    }else if(a==='camera'){
      box(torso,0x312f2e,0,h*.635,front-.044*k,.125*k,.086*k,.050*k);
      add(torso,new T.CylinderGeometry(.037*k,.037*k,.058*k,10),0x242833,0,h*.636,front-.098*k,Math.PI/2);
      for(const sign of [-1,1])box(torso,0x41372e,sign*.066*k,h*.722,front-.01*k,.014*k,.20*k,.014*k,-sign*.25);
    }else if(a==='scarf'){
      add(torso,new T.TorusGeometry(.081*k,.030*k,5,12),c,0,h*.816,0,Math.PI/2,0,0,1,1,.95);
      box(torso,c,-.026*k,h*.72,front-.015*k,.075*k,.225*k,.035*k,-.13);
    }else if(a==='apron'){
      box(torso,c,0,h*.60,front-.018*k,.30*k*w,.275*k,.027*k);
      box(torso,c,0,h*.71,front-.012*k,.18*k*w,.20*k,.024*k);
      box(torso,0xb9ad91,-.059*k,h*.575,front-.037*k,.103*k,.072*k,.010*k);
      for(const sign of [-1,1])box(torso,c,sign*.075*k,h*.75,front,.021*k,.20*k,.020*k);
    }
    // A real robe silhouette, crossed white eri, broad obi and drum
    // knot identify Kyoto kimono visitors from front and rear. One merged
    // torso/hips batch, no extra bitmap, no simulated skirt billboard.
    // The existing photographic face and walking skeleton remain intact.
    if(a==='kimono'){
      const hips=n.model.getObjectByName('Hips')||torso;
      const rings=[[.55,.185,.141],[.47,.199,.153],[.31,.205,.165],[.15,.220,.175],[.065,.219,.179]];
      const p=[],N=16;for(let i=0;i<rings.length;i++){const [yy,rx,rz]=rings[i];for(let j=0;j<=N;j++){const theta=j*Math.PI*2/N;p.push(Math.sin(theta)*rx*k*w,h*yy,Math.cos(theta)*rz*k);}}
      const index=[];for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){const v=i*(N+1)+j;index.push(v,v+N+1,v+1,v+1,v+N+1,v+N+2);}
      const skirt=new T.BufferGeometry();skirt.setAttribute('position',new T.Float32BufferAttribute(p,3));skirt.setIndex(index);skirt.computeVertexNormals();
      add(hips,skirt,ap.top,0,0,0);
      for(let d of [-1,1]){
        box(torso,0xeae4d6,d*.056*k,h*.745,front-.019*k,.047*k,.223*k,.024*k,-d*.55);
      }
      box(torso,ap.bottom,0,h*.553,0,.349*k*w,.174*k,.303*k);
      box(torso,ap.bottom,0,h*.563,back+.082*k,.242*k,.147*k,.128*k);
      box(torso,c,0,h*.550,front-.032*k,.351*k*w,.023*k,.022*k);
      box(torso,c,0,h*.550,back+.152*k,.255*k,.023*k,.021*k);
      // Small alternating flower motifs hug the robe (not separate
      // meshes); position each flower on an actual skirt surface ring.
      for(let j=0;j<8;j++){
        const th=(j*2.399+rec.variant*.17)%(2*Math.PI),yy=(.17+.047*(j%6))*h,rr=.209*k;
        const cx=Math.sin(th)*rr*w,cz=Math.cos(th)*rr*.86;
        for(let petal=0;petal<4;petal++){const angle=petal*Math.PI/2;
          oval(hips,j%2?c:ap.bottom,cx+Math.cos(th)*.014*k*Math.sin(angle),yy+.015*k*Math.cos(angle),cz-Math.sin(th)*.014*k*Math.sin(angle),.014*k,.014*k,.014*k);
        }
      }
    }else if(a==='shoppingbag'){
      const sign=rec.variant%2?1:-1,xx=sign*.225*k*w,yy=h*.425;
      const hand=n.model.getObjectByName(sign>0?'RightHand':'LeftHand')||torso;
      // Paper bag carried beside the body, follows a real wrist joint.
      box(hand,c,xx,yy,.018*k,.182*k,.218*k,.105*k);
      box(hand,0xe2dcc5,xx,yy+.10*k,.018*k,.185*k,.023*k,.11*k);
      for(const side of [-1,1]){
        box(hand,0x80684b,xx+side*.047*k,yy+.173*k,.018*k,.011*k,.128*k,.012*k,-side*.12);
      }
    }
    if(ap.kind==='business-rig'&&ap.accent!=='apron'){
      // Readable at driving distance: contrasting shirt collar and a tie.
      // These join the existing torso batch instead of adding draw calls.
      box(torso,0xdad7ce,-.034*k,h*.75,front-.015*k,.06*k,.105*k,.018*k,-.3);
      box(torso,0xdad7ce,.034*k,h*.75,front-.015*k,.06*k,.105*k,.018*k,.3);
      box(torso,ap.trim,0,h*.697,front-.036*k,.042*k,.15*k,.019*k);
    }else if(ap.role.includes('学生')){
      box(torso,0xe1ded2,-.038*k,h*.755,front-.019*k,.058*k,.09*k,.02*k,-.37);
      box(torso,0xe1ded2,.038*k,h*.755,front-.019*k,.058*k,.09*k,.02*k,.37);
      box(torso,0x913e44,0,h*.717,front-.029*k,.055*k,.064*k,.023*k);
    }
    for(const [bone,a] of sets){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));g.setAttribute('color',new T.Float32BufferAttribute(a.c,3));g.computeBoundingSphere();
      const m=new T.Mesh(g,accentMaterial);m.name='R12 '+ap.accent+' '+bone.name;m.castShadow=false;m.receiveShadow=true;bone.add(m);
    }
    n.accessoryDraws=sets.size;n.accessoryTriangles=[...sets.values()].reduce((s,a)=>s+a.p.length/9,0);n.appearance=ap;
  }
  function stats(active){
    const present=active.map(r=>r.appearance).filter(Boolean);
    return {appearances:new Set(present.map(p=>p.id)).size,individualLooks:new Set(present.map(p=>p.lookID)).size,ageGroups:new Set(present.map(p=>p.age)).size,wardrobeCombos:new Set(present.map(p=>[p.kind,p.top,p.bottom,p.pattern,p.hair,p.accent,p.trim].join('/'))).size,roleTypes:new Set(present.map(p=>p.role)).size,accessoryTypes:new Set(present.map(p=>p.accent)).size,accessoryDraws:active.reduce((n,r)=>n+(r.node.accessoryDraws||0),0),accessoryTriangles:active.reduce((n,r)=>n+(r.node.accessoryTriangles||0),0),ageCounts:present.reduce((o,p)=>(o[p.age]=(o[p.age]||0)+1,o),{})};
  }
  // R13 owns route identity IDs >=10000. Their unique material uniforms
  // can be dropped when a hidden pooled walker is retired. Existing Gion
  // profile material cache and source texture objects are never touched.
  function releaseRouteLook(id){
    if(!(id>=10000))return;
    for(const [key,m] of matCache){if(key.startsWith(id+':')){m.dispose();matCache.delete(key);}}
  }
  return {profiles,dress,material,ageGeometry,accessories,stats,releaseRouteLook};
})();

