"""R98 matched real-game actors, same CSS viewport, identities and camera poses.
Software GPU, not iPhone Safari. Controlled visual/pose test; gameplay regressions are separate.
Run with KYOTO_TEST_URL, CHROMIUM_PATH, KYOTO_PROOF_DIR, optional KYOTO_PEOPLE_SITES.
"""
import os,json,statistics,pathlib,base64
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
W,H=665,402
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-breakpad'])
 p=b.new_page(viewport={'width':W,'height':H},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
 p.add_init_script("let r98TestRandom=701; Math.random=()=>((r98TestRandom=(Math.imul(1664525,r98TestRandom)+1013904223)>>>0)/4294967296)")
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e),flush=True)));p.on('console',lambda m:(errors.append(m.text[:500]),print('WEBGLERROR',m.text[:500],flush=True)) if m.type=='error' and ('Shader Error' in m.text or 'GL_INVALID' in m.text) else None)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r98Place=(loc)=>{reset(false);start();setAssist(false,true);external=true;let q=loc==='gion'?{x:-2.05,s:185,a:0}:loc==='river'?{x:-2.05,s:74,a:0}:loopR26.point(loopR26.project(-585,318).m);Object.assign(state,q,{v:0,go:true,r27Return:loc==='ninen',r26Active:loc==='ninen',clock:32,time:2,turn:loc==='ninen'});trip.mode='free';syncModels(0);applyAtmosphere('day',false);qualityMode='standard';r79Perf.refresh();qualityMode='high';high=true;resize();};window.r98Actors=()=>[...gionCrowd.people.filter(r=>r.node?.g.visible).map(r=>({a:r,n:r.node})),...routeLife.activeRigs().map(o=>({a:o.a,n:o.rig}))];
window.r98Report=()=>({stats:{gion:{...gionCrowd.stats},route:{...routeLife.stats},traffic:{...crowdMotionR10.trafficStats}},pose:[state.x,state.s,state.a],ratio:renderer.getPixelRatio(),buffer:[context.drawingBufferWidth,context.drawingBufferHeight],camera:driverCam.position.toArray(),quaternion:driverCam.quaternion.toArray(),rows:r98Actors().map(({a,n})=>{let face='original',bodyTris=0,draws=0,atlas=0;n.model.traverse(o=>{if(o.isMesh){draws++;bodyTris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(o.userData?.r94Face)face=o.userData.r94Face;if(o.userData?.r98Atlas)atlas++;}});return {id:a.variant,age:a.appearance.age,role:a.appearance.role,h:a.h,x:n.g.position.x,y:n.g.position.y,z:n.g.position.z,yaw:n.g.rotation.y,phase:n.phase,feet:n.bones.LeftFoot?.quaternion.toArray(),head:n.lookInfo?.joint,headPosition:n.head?.getWorldPosition(new T.Vector3()).toArray(),face,bodyTris,draws,atlas,lite:n.lite};})});
window.r98Photo=(id,detail)=>{const r=r98Actors().find(r=>r.a.variant===id);if(!r)return null;const {a,n}=r,h=a.h;let c=new T.PerspectiveCamera(detail?35:43,665/402,.05,50);const local=new T.Vector3(0,h*(detail?.92:.62),detail?-.80:-2.85);c.position.copy(local.applyAxisAngle(new T.Vector3(0,1,0),n.g.rotation.y).add(n.g.position));c.lookAt(n.g.position.clone().add(new T.Vector3(0,h*(detail?.88:.49),0)));const pa=n.g.parent;let proof=new T.Scene();proof.background=new T.Color(0x94a6ad);proof.add(new T.HemisphereLight(0xfff8ee,0x8c9397,2));const l=new T.DirectionalLight(0xfff7ed,2);l.position.copy(n.g.position).add(new T.Vector3(2,5,-6));proof.add(l);proof.add(n.g);try{renderer.render(proof,c);context.finish();return {data:renderer.domElement.toDataURL('image/png'),position:c.position.toArray(),quaternion:c.quaternion.toArray(),actor:n.g.position.toArray(),yaw:n.g.rotation.y};}finally{pa.add(n.g);}};
window.r98Benchmark=()=>{let rows=[];for(let i=0;i<12;i++){state.time+=.05;let now=performance.now();render();let cpu=performance.now()-now;context.finish();rows.push({cpu,ms:performance.now()-now,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,ratio:renderer.getPixelRatio(),lost:context.isContextLost()});}return rows;};}""")
 results={}
 def shot(name,id,detail=True):
  result=p.evaluate('([id,d])=>r98Photo(id,d)',[id,detail])
  if not result:return None
  image=Image.open(BytesIO(base64.b64decode(result.pop('data').split(',')[1]))).convert('RGB')
  # Same final display dimensions, retain original buffer in report, not a
  # larger image pretending to be the device screen.
  image.resize((W,H),Image.Resampling.LANCZOS).save(D/(name+'.png'))
  return result
 for loc in os.getenv('KYOTO_PEOPLE_SITES','gion,river,ninen').split(','):
  print('place',loc,flush=True);p.evaluate('r98Place',loc)
  p.evaluate('gionCrowd.preloadShared()')
  p.wait_for_function('["man-rig","woman-rig","business-rig"].every(k=>gionCrowd.sharedRig(k)&&gionCrowd.sharedLite(k))',timeout=240000)
  # Hold fixed game clock while populating all pools and optional assets.
  for i in range(2):p.evaluate('()=>{for(let i=0;i<9;i++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);render()}context.finish()}');p.wait_for_timeout(150)
  initial=p.evaluate('r98Report()')
  print('actors',loc,len(initial['rows']),[(r['id'],r['role'],r['lite'],r['face']) for r in initial['rows'][:8]],flush=True)
  rawStreet=p.evaluate('()=>{render();context.finish();return renderer.domElement.toDataURL("image/png")}')
  Image.open(BytesIO(base64.b64decode(rawStreet.split(',')[1]))).convert('RGB').resize((W,H),Image.Resampling.LANCZOS).save(D/(loc+'-street.png'))
  snaps={}
  # Every identity shown is an actual active rig, selected before timing.
  # Baseline run provides IDs to candidate via KYOTO_PEOPLE_BASE.
  if os.getenv('KYOTO_PEOPLE_BASE'):
   base=json.load(open(pathlib.Path(os.environ['KYOTO_PEOPLE_BASE'])/'results.json'));ids=base[loc]['ids']
  else:
   near=[r for r in initial['rows'] if not r['lite']]
   lite=[r for r in initial['rows'] if r['lite']]
   candidates=near+lite
   ids=[]
   for cat in ['elder','child','youth','adult']:
    r=next((r for r in candidates if r['age']==cat and r['id'] not in ids),None)
    if r:ids.append(r['id'])
   if loc!='gion':ids=ids[:2]
  for id in ids:
   snaps[str(id)]=shot(f'{loc}-{id}-face',id,True)
   shot(f'{loc}-{id}-full',id,False)
  raw=p.evaluate('r98Benchmark()');after=p.evaluate('r98Report()')
  assert raw and not any(x['lost'] for x in raw),raw
  results[loc]={'median_ms':statistics.median(x['ms'] for x in raw),'median_cpu_ms':statistics.median(x['cpu'] for x in raw),'samples':raw,'initial':initial,'after':after,'ids':ids,'snapshots':snaps}
  # Same actor through four successive native walk poses in actual scene.
  moving=next((r for r in initial['rows'] if r['id'] in ids and any(q['id']==r['id'] and abs(q['x']-r['x'])+abs(q['z']-r['z'])>.08 for q in after['rows'])),None)
  if moving and loc=='gion':
   id=moving['id'];seq=[]
   for j in range(4):
    shot(f'{loc}-{id}-walk-{j}',id,False);seq.append(next((x for x in p.evaluate('r98Report()')['rows'] if x['id']==id),None));p.evaluate('()=>{for(let i=0;i<4;i++){state.time+=.055;render()}}')
   results[loc]['sequence']=seq
  (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('benchmark',loc,results[loc]['median_ms'],len(after['rows']),flush=True)
  assert not errors,errors
 (D/'errors.json').write_text(json.dumps(errors));b.close()
