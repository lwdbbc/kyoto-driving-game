"""Targeted visible-actor fixture, not a natural accident or physical iPhone.
Checks actual skinned face world bounds and emergency response to a real
game casualty object, without changing enforcement or driving controls."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{reset(false);start();trip.mode='standard';setAssist(false,true);external=true;qualityMode='standard';high=true;resize();Object.assign(state,{x:-2.05,s:185,a:0,v:0,go:true,clock:32,time:2});syncModels(0);applyAtmosphere('day',false);render()}""")
 for i in range(15):
  p.wait_for_timeout(200);ready=p.evaluate('()=>{for(let i=0;i<4;i++){state.time+=.04;render()}return gionCrowd.stats.ready&&gionCrowd.stats.nearRigs>=5}')
  if ready:break
 assert ready
 out=p.evaluate("""()=>{const rows=()=>gionCrowd.people.filter(r=>r.node?.g.visible).map(r=>({r,n:r.node,x:r.node.g.position.x,y:r.node.g.position.y,z:r.node.g.position.z}));
 const rigs=rows(),headRows=[];
 for(const {r,n} of rigs){if(n.lite)continue;n.g.updateMatrixWorld(true);n.model.traverse(o=>{if(o.isSkinnedMesh&&o.name.startsWith('R94 integrated face')){o.skeleton.update();const v=new T.Vector3(),b=new T.Box3();for(let i=0;i<o.geometry.attributes.position.count;i+=2){o.getVertexPosition(i,v);o.localToWorld(v);b.expandByPoint(v);}const mid=b.getCenter(v);headRows.push({id:r.variant,role:r.appearance.role,relativeMin:b.min.y-n.g.position.y,relativeMax:b.max.y-n.g.position.y,h:r.h,offset:Math.hypot(mid.x-n.g.position.x,mid.z-n.g.position.z),joint:n.lookInfo?.joint});}});}
 const victim=rigs.find(a=>a.n.g.visible&&!a.n.lite&&rigs.filter(o=>Math.hypot(o.x-a.x,o.z-a.z)<9&&o!==a).length>3);
 const prior=rows();const before={...crowdMotionR10.trafficStats};
 r62Incident.impact(state,{root:victim.n.g,kind:'pedestrian',x:victim.x,s:-victim.z});
 const observations=[];for(let i=0;i<16;i++){state.time+=.10;trip.time+=.10;render();if(i%4===0){const a=rows();observations.push({t:state.time,active:gionCrowd.stats.total,alarm:gionCrowd.stats.behaviors.alarm||0,overlaps:gionCrowd.stats.overlaps,positions:a.map(o=>({id:o.r.variant,x:o.x,z:o.z,road:roadPointClear(o.x,-o.z),wall:!r45Solid.walkerClear(o.x,o.y,-(-o.z),.24)})),stats:{...crowdMotionR10.trafficStats}});}}
 return {headRows,before,after:{...crowdMotionR10.trafficStats},victim:victim.r.variant,observations,prior:prior.map(o=>({id:o.r.variant,x:o.x,z:o.z,road:roadPointClear(o.x,-o.z)}))};}""")
 (D/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 print('faces',out['headRows'],'alarm',out['after']['alarm']-out['before']['alarm'],'frames',[(x['alarm'],x['overlaps']) for x in out['observations']],flush=True)
 assert len(out['headRows'])>=2 and all(.72<x['relativeMin']/x['h']<.95 and .90<x['relativeMax']/x['h']<1.15 and x['offset']<.35 for x in out['headRows']),out['headRows']
 assert out['after']['alarm']>out['before']['alarm'] and any(x['alarm']>0 for x in out['observations'])
 assert all(x['overlaps']==0 for x in out['observations']),out['observations']
 assert not errors,errors
 b.close()
