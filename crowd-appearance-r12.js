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
      const altTop=[0x8e655e,0x465d70,0xa58d65,0x72866f,0x776d8c,0xc3b6a5,0x705c4e,0xa77e85,0x506f76,0x53604a,0xb7a267,0x87756d];
      const altBottom=[0x6d6761,0x485e70,0x51434d,0x797355,0x3e514d,0x3b434f,0x7b6c68,0x62566c];
      p.top=altTop[(i*7+repeat)%altTop.length];p.bottom=altBottom[(i*3+repeat)%altBottom.length];
      p.pattern=(base.pattern+repeat)%3;p.h=base.h+(repeat%2?.035:-.035);p.w=base.w+(repeat%2?.045:-.035);
      p.trim=[0x805d44,0x4e6573,0xb49c77,0x674951,0x5c705b,0x837c75][(i+repeat)%6];
    }
    rec.appearance=p;rec.kind=p.kind;rec.h=p.h;rec.w=p.w;
    return p;
  }
  const matCache=new Map(),shapes=new WeakMap();
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=t=>t*t*(3-2*t);
  function material(m,rec,mesh){
    if(!m.map?.image||!mesh.geometry)return m;
    const ap=rec.appearance,key=ap.lookID+':'+m.uuid;
    if(matCache.has(key))return matCache.get(key);
    mesh.geometry.computeBoundingBox();const bb=mesh.geometry.boundingBox,minY=bb.min.y,rangeY=Math.max(.1,bb.max.y-minY);
    const result=m.clone(), tone=c=>{const v=new T.Color(c);return new T.Vector3(Math.sqrt(v.r),Math.sqrt(v.g),Math.sqrt(v.b));};
    const uniforms={
      r12Top:{value:tone(ap.top)},r12Bottom:{value:tone(ap.bottom)},r12Hair:{value:tone(ap.hair==='silver'?0xb0aca5:ap.hair==='brown'?0x664333:0x332925)},r12Age:{value:ap.age==='elder'?1:0},r12Pattern:{value:ap.pattern},r12Kind:{value:ap.kind==='woman-rig'?1:ap.kind==='business-rig'?2:0},r12Y:{value:new T.Vector2(minY,rangeY)}
    };
    result.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR12Rest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR12Rest=position;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR12Rest;\nuniform vec3 r12Top,r12Bottom,r12Hair;\nuniform vec2 r12Y;\nuniform float r12Age,r12Pattern,r12Kind;').replace('#include <map_fragment>',[
        '#include <map_fragment>',
        'float r12h=(vR12Rest.y-r12Y.x)/r12Y.y;',
        'vec3 c12=sqrt(max(diffuseColor.rgb,vec3(0.0)));',
        'float l12=dot(c12,vec3(.33,.34,.33));',
        'bool yellow12=(c12.r>c12.g+.10&&c12.g>c12.b+.15&&c12.r>.48);',
        'bool exposed12=abs(vR12Rest.x)>r12Y.y*.19||r12h>.77;',
        'bool skin12=exposed12&&(c12.r>c12.g+.055&&c12.g>c12.b+.028&&c12.r>.38&&!yellow12);',
        'bool white12=(l12>.78&&abs(c12.r-c12.g)<.07&&abs(c12.g-c12.b)<.07);',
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
        '}'
      ].join('\n'));
    };
    result.customProgramCacheKey=()=> 'r12-wardrobe-2';
    matCache.set(key,result);return result;
  }
  // Integrated vertex reshaping of child/elder heads, feathered to neck.
  // Bone rest pose, skin weights and R11 gaze limits remain unchanged.
  function ageGeometry(mesh,ap){
    const src=mesh.geometry;let variants=shapes.get(src);if(!variants){variants=new Map();shapes.set(src,variants);}
    const faceShape=ap.id%4,shapeKey=ap.age+':'+faceShape;
    if(variants.has(shapeKey)){mesh.geometry=variants.get(shapeKey);return;}
    const geo=src.clone(),pos=geo.getAttribute('position');geo.computeBoundingBox();const b=geo.boundingBox,h=b.max.y-b.min.y;
    for(let i=0;i<pos.count;i++){
      const y=(pos.getY(i)-b.min.y)/h,x=pos.getX(i),z=pos.getZ(i),head=smooth(clamp((y-.82)/.10,0,1));
      // Small continuous facial silhouette changes (not detachable heads):
      // jaw width, cheek fullness and profile, all fade at collar level.
      const jaw=[.02,-.08,.08,-.035][faceShape],profile=[.015,.05,-.035,-.055][faceShape];
      const child=ap.age==='child',old=ap.age==='elder';
      const wx=1+head*(jaw+(child?.19:old?-.035:0)),wz=1+head*(profile+(child?.14:old?.035:0));
      pos.setXYZ(i,x*wx,pos.getY(i)+head*(child?.022*h:0),z*wz);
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
    const cx=hr.x,cz=hr.z,centerY=h*.942;
    function add(bone,geo,color,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
      const a=new T.Object3D();a.position.set(x,y,z);a.rotation.set(rx,ry,rz);a.scale.set(sx,sy,sz);a.updateMatrix();
      let g=geo.index?geo.toNonIndexed():geo;g.applyMatrix4(a.matrix);g.applyMatrix4(n.g.matrixWorld);g.applyMatrix4(bone.matrixWorld.clone().invert());
      const p=g.getAttribute('position'),nm=g.getAttribute('normal'),c=new T.Color(color);
      const list=sets.get(bone)||{p:[],n:[],c:[]};
      for(let i=0;i<p.count;i++){list.p.push(p.getX(i),p.getY(i),p.getZ(i));list.n.push(nm.getX(i),nm.getY(i),nm.getZ(i));list.c.push(c.r,c.g,c.b);}
      sets.set(bone,list);geo.dispose();if(g!==geo)g.dispose();
    }
    const k=h/1.7,hw=(ap.age==='child'?.108:.093)*k*w;
    const box=(b,c,x,y,z,dx,dy,dz,rz=0)=>add(b,new T.BoxGeometry(dx,dy,dz),c,x,y,z,0,0,rz);
    const oval=(b,c,x,y,z,dx,dy,dz)=>add(b,new T.SphereGeometry(1,9,6),c,x,y,z,0,0,0,dx,dy,dz);
    const cyl=(b,c,x,y,z,r1,r2,t)=>add(b,new T.CylinderGeometry(r1,r2,t,14,1),c,x,y,z);
    const a=ap.accent,c=ap.trim,front=-.125*k,back=.122*k;
    if(a==='sunhat'||a==='flatcap'||a==='basecap'){
      const brim=a==='sunhat'?hw*1.65:hw*1.22;
      if(a==='sunhat'){
        cyl(head,c,cx,h-.027*k,cz,brim,brim,.010*k);
        cyl(head,c,cx,h+.009*k,cz,hw*1.02,hw*1.15,.064*k);
        cyl(head,0x4e423b,cx,h-.01*k,cz,hw*1.18,hw*1.18,.013*k);
      }else{
        oval(head,c,cx,h-.016*k,cz,hw*1.13,.062*k,hw*1.25);
        oval(head,c,cx,h-.046*k,cz-.063*k,brim*.91,.009*k,hw*1.06);
      }
    }
    if(a==='bun'||a==='pony'){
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

