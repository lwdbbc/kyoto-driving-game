"""Matched crowd visual/step and GPU workload comparison, mobile-size Chromium.
Controlled camera/position fixture only; not a physical iPhone or full drive."""
import os,json,statistics,pathlib,base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=int(os.getenv('KYOTO_DPR','1')),is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e),flush=True)));p.on('console',lambda m: errors.append(m.text[:200]) if m.type=='error' and ('Shader Error' in m.text or 'GL_INVALID' in m.text) else None)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r94Place=(loc)=>{reset(false);start();setAssist(false,true);external=true;qualityMode='standard';high=true;resize();let q=loc==='gion'?{x:-2.05,s:185,a:0}:loc==='river'?{x:-2.05,s:74,a:0}:loopR26.point(loopR26.project(-585,318).m);Object.assign(state,q,{v:0,go:true,r27Return:loc==='ninen',r26Active:loc==='ninen',clock:32,time:2,turn:loc==='ninen'});trip.mode='free';syncModels(0);applyAtmosphere('day',false);};window.r94Report=()=>{const rs=[...gionCrowd.people.filter(r=>r.node?.g.visible).map(r=>({a:r,n:r.node})),...routeLife.activeRigs().map(o=>({a:o.a,n:o.rig}))];return {stats:{gion:{...gionCrowd.stats},route:{...routeLife.stats},traffic:crowdMotionR10.trafficStats||null},rows:rs.map(({a,n})=>({id:a.variant,age:a.appearance.age,role:a.appearance.role,h:a.h,x:n.g.position.x,y:n.g.position.y,z:n.g.position.z,yaw:n.g.rotation.y,phase:n.phase,feet:n.bones.LeftFoot?.quaternion.toArray(),head:n.lookInfo?.joint,face:(()=>{let k='original';n.model.traverse(o=>{if(o.userData?.r94Face)k=o.userData.r94Face});return k})(),lite:n.lite}))};};window.r94Image=(id)=>{const rr=[...gionCrowd.people.filter(r=>r.node?.g.visible).map(r=>({a:r,n:r.node})),...routeLife.activeRigs().map(o=>({a:o.a,n:o.rig}))];const o=rr.find(r=>r.a.variant===id);if(!o)return null;const n=o.n,h=o.a.h,c=new T.PerspectiveCamera(40,736/286,.1,80),v=new T.Vector3(0,h*.78,-2.25);v.applyAxisAngle(new T.Vector3(0,1,0),n.g.rotation.y).add(n.g.position);c.position.copy(v);c.lookAt(n.g.position.clone().add(new T.Vector3(0,h*.59,0)));const proof=new T.Scene();proof.background=new T.Color(0x929fa1);proof.add(new T.HemisphereLight(0xfff5e8,0x8d9ea9,2.4));const sun=new T.DirectionalLight(0xfff1de,2.1);sun.position.set(2,5,-4).add(n.g.position);proof.add(sun);const parent=n.g.parent;proof.add(n.g);try{renderer.render(proof,c);context.finish();return renderer.domElement.toDataURL('image/jpeg',.9);}finally{parent.add(n.g);}};window.r94Benchmark=()=>{let rows=[];for(let i=0;i<12;i++){state.time+=.05;let now=performance.now();render();let cpu=performance.now()-now;context.finish();rows.push({cpu,ms:performance.now()-now,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,ratio:renderer.getPixelRatio(),lost:context.isContextLost()});}return rows;};}""")
 def shot(name,actor):
  img=p.evaluate('r94Image',actor)
  if img:(D/(name+'.jpg')).write_bytes(base64.b64decode(img.split(',')[1]))
 results={}
 for loc in os.getenv('KYOTO_CROWD_LOCS','river,gion,ninen').split(','):
  print('place',loc,flush=True)
  p.evaluate('r94Place',loc)
  p.wait_for_function('gionCrowd.stats.ready || (gionCrowd.sharedRig("man-rig")&&gionCrowd.sharedRig("woman-rig")&&gionCrowd.sharedRig("business-rig")&&gionCrowd.sharedLite("man-rig"))',timeout=90000) if loc!='river' else None
  for i in range(4): p.evaluate('()=>{for(let j=0;j<6;j++){state.time+=.04;render()} }');p.wait_for_timeout(300)
  p.wait_for_function('gionCrowd.sharedRig("man-rig")&&gionCrowd.sharedRig("woman-rig")&&gionCrowd.sharedRig("business-rig")',timeout=90000)
  for i in range(3):p.evaluate('()=>{for(let j=0;j<8;j++){state.time+=.04;render()}}')
  before=p.evaluate('r94Report()')
  raw=p.evaluate('r94Benchmark()');after=p.evaluate('r94Report()')
  assert raw and not any(x['lost'] for x in raw)
  median=statistics.median(x['ms'] for x in raw)
  results[loc]={'median_ms':median,'fps_equivalent':1000/median,'median_cpu_ms':statistics.median(x['cpu'] for x in raw),'samples':raw,'before':before,'after':after}
  (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('benchmark',loc,median,len(after['rows']),flush=True);assert len(after['rows'])>0,after
  # Distinct nearby subjects; close-up diagnostic camera explicitly not player camera.
  for idx,r in enumerate([r for r in after['rows'] if not r['lite']][:0 if os.getenv('KYOTO_SKIP_SHOTS')=='1' else 4]):shot(loc+'-face-'+str(idx),r['id'])
  people=[r for r in after['rows'] if not r['lite']]
  if people and os.getenv('KYOTO_SKIP_SHOTS')!='1':
   actor=next((r for r in people if any(q['id']==r['id'] and abs(q['x']-r['x'])+abs(q['z']-r['z'])>.08 for q in before['rows'])),people[0])
   seq=[]
   for k in range(4):
    shot(loc+'-walk-'+str(k),actor['id']);seq.append(next((x for x in p.evaluate('r94Report()')['rows'] if x['id']==actor['id']),None))
    p.evaluate('()=>{for(let i=0;i<5;i++){state.time+=.06;render()}}')
   results[loc]['sequence']=seq
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   img=p.evaluate('()=>{render();context.finish();return renderer.domElement.toDataURL("image/jpeg",.88)}');(D/(loc+'-street.jpg')).write_bytes(base64.b64decode(img.split(',')[1]))
  print(loc,round(median,1),len(after['rows']),after['stats']['route']['moving'],after['stats']['gion']['moving'],flush=True)
  (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 (D/'errors.json').write_text(json.dumps(errors));assert not errors,errors
 b.close()
