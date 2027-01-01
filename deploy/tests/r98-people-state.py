"""Actual game page controlled Gion feet/wall/alarm check; no screenshot of full scene."""
from playwright.sync_api import sync_playwright
import os,pathlib,json,math,base64
from PIL import Image
from io import BytesIO
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':665,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 p.evaluate('gionCrowd.preloadShared()');p.wait_for_function('["man-rig","woman-rig","business-rig"].every(k=>gionCrowd.sharedRig(k)&&gionCrowd.sharedLite(k))',timeout=240000)
 print('loaded',flush=True)
 # This exercises actual Gion game logic, not an isolated invented actor.
 out=p.evaluate("""()=>{reset(false);start();setAssist(false,true);external=true;qualityMode='standard';high=true;resize();Object.assign(state,{x:-2.05,s:185,a:0,v:0,go:true,clock:32,time:2});trip.mode='free';syncModels(0);driverCam.position.set(-2.05,3.22,-179.25);driverCam.lookAt(-2.05,1.08,-187.4);driverCam.updateMatrixWorld(true);
 const update=()=>gionCrowd.update(true,driverCam,new Map());
 for(let i=0;i<18;i++)update();
 const rows=()=>gionCrowd.people.filter(r=>r.node?.g.visible).map(r=>({r,n:r.node,x:r.node.g.position.x,y:r.node.g.position.y,z:r.node.g.position.z}));
 const report=()=>({total:gionCrowd.stats.total,near:gionCrowd.stats.nearRigs,far:gionCrowd.stats.farRigs,moving:gionCrowd.stats.moving,gestures:gionCrowd.stats.gesturing,overlaps:gionCrowd.stats.overlaps,alarm:gionCrowd.stats.behaviors.alarm||0,rows:rows().map(({r,n,x,y,z})=>({id:r.variant,role:r.appearance.role,age:r.appearance.age,p:[x,y,z],yaw:n.g.rotation.y,phase:n.phase,feet:[n.bones.LeftFoot?.quaternion.toArray(),n.bones.RightFoot?.quaternion.toArray()],hand:n.bones.RightArm?.quaternion.toArray(),face:(()=>{let k='';n.model.traverse(o=>{if(o.userData?.r98Atlas)k=o.userData.r94Face});return k})(),wall:!r45Solid.walkerClear(x,y,z,.22),road:roadPointClear(x,-z)}))});
 const headBounds=[];
 for(const {r,n} of rows().filter(o=>!o.n.lite)){
  n.g.updateMatrixWorld(true);n.model.traverse(o=>{const mask=o.geometry?.attributes.r98Head;if(!o.isSkinnedMesh||!mask)return;
  o.skeleton.update();const v=new T.Vector3(),bb=new T.Box3();for(let i=0;i<mask.count;i++)if(mask.getX(i)>.99){o.getVertexPosition(i,v);o.localToWorld(v);bb.expandByPoint(v);}
  const c=bb.getCenter(v);headBounds.push({id:r.variant,h:r.h,headMin:bb.min.y-n.g.position.y,headMax:bb.max.y-n.g.position.y,offset:Math.hypot(c.x-n.g.position.x,c.z-n.g.position.z)});});
 }
 const before=report(),gait=[];
 for(let i=0;i<16;i++){state.time+=.065;trip.time+=.065;update();if(i%4===0)gait.push(report());}
 const victim=rows().find(a=>!a.n.lite&&rows().filter(o=>Math.hypot(o.x-a.x,o.z-a.z)<9&&o!==a).length>3);
 if(!victim)throw Error('no fixture victim');
 const statsBefore={...crowdMotionR10.trafficStats};r62Incident.impact(state,{root:victim.n.g,kind:'pedestrian',x:victim.x,s:-victim.z});
 const alarm=[];for(let i=0;i<16;i++){state.time+=.10;trip.time+=.10;update();if(i%4===0)alarm.push(report());}
 return {roster:gionCrowd.people.length,before,gait,headBounds,alarm,victim:victim.r.variant,statsBefore,statsAfter:{...crowdMotionR10.trafficStats},ready:gionCrowd.stats.ready};}""")
 print('before',out['before']['total'],out['before']['near'],out['before']['far'],'gait',[(x['total'],x['moving'],x['overlaps']) for x in out['gait']],'alarm',[(x['alarm'],x['overlaps'],sum(v['wall'] for v in x['rows']),sum(v['road'] for v in x['rows'])) for x in out['alarm']],flush=True)
 (D/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 baseline=os.getenv('KYOTO_PEOPLE_BASELINE')=='1'
 assert out['ready'] and out['before']['total']>=50
 if not baseline:assert all(x['face'] for x in out['before']['rows'])
 assert all(x['overlaps']==0 for x in out['gait']+out['alarm'])
 assert any(x['alarm']>0 for x in out['alarm']) and out['statsAfter']['alarm']>out['statsBefore']['alarm']
 if not baseline:assert len(out['headBounds'])>2 and all(.70<x['headMin']/x['h']<.95 and .88<x['headMax']/x['h']<1.17 and x['offset']<.35 for x in out['headBounds'])
 assert not errors,errors
 b.close()
