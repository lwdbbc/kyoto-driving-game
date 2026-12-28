"""R59 physical end scene on the actual B intersection. Starting player
pose and chase initiation are controlled; cars, clearance, officer path,
animation and final results are produced by the real entry. Chromium
mobile viewport is not iPhone Safari."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 # The test-only hook arranges real, already-visible B-junction cruisers.
 # It is injected ONLY in Chromium's response, never present in release
 # assets. It does not set closure, proof, officer, trip result or ledger.
 def fixture_route(route):
  response=route.fetch()
  original=response.text()
  hook="""window.r59Fixture=(p,closed)=>{const c=trip.flags.r35Case;
   clearSupport();
   const q={x:p.x,s:p.s+3.38065,a:Math.PI/2},r={x:p.x,s:p.s-4.87065,a:0};
   if(!safePose(q)||!safePose(r)||carContactDepth(p,q)>0||carContactDepth(p,r)>0)throw Error('fixture roadway/contact invalid');
   impoundScene.active=true;placePolice(q,0);c.spawned=true;const h=frame(q);if(h){c.policeM=h.m;c.policeKey=h.key;c.policeDir=h.dir;c.lane=closestLane(h,q).lane;}
   c.stage='checkpoint';
   if(closed){const car=makeSupport(),g=frame(r);support={...r,active:true,v:0,key:g?.key||'southB',dir:g?.dir||1,m:g?.m||r.s,lane:0,role:'tail'};car.root.visible=true;positionCar(car,r.x,r.s,r.a);c.stage='pass';}
   return {front:carContactDepth(p,q),rear:carContactDepth(p,r),closure:physicalClosure(p,c),fit:roadFits(p),frontFit:roadFits(q),rearFit:roadFits(r)};
  };"""
  assert 'return {activeChase,priorityUnits' in original
  route.fulfill(response=response,body=original.replace('return {activeChase,priorityUnits',hook+'return {activeChase,priorityUnits',1))
 p.route('**/r35-enforcement.js?*',fixture_route)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.setup59=(q,v=0)=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;
 Object.assign(state,q,{v,clock:13,turn:true,unit:-9999,oncoming:-9999,passPending:true,go:true,hand:false,engine:true,gear:1,steer:0});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);syncModels(0);keys={};r35Enforcement.parkingPursuit(state);return {fit:roadFits(state),frame:r35Enforcement.frame(state),spawned:trip.flags.r35Case.spawned}};
 window.snap59=()=>{const c=trip.flags.r35Case,u=window.r40SupportPolicePose?.(),q=impoundScene.active?impoundScene:null;return {t:trip.time,x:state.x,s:state.s,a:state.a,v:state.v,gas:state.gas,brake:state.brake,stage:c?.stage,done:!!c?.done,ended:trip.ended,closure:c?r35Enforcement.physicalClosure(state,c):false,proof:c?.r59Proof,hold:c?.r59Hold,locked:!!trip.flags.trapped,officer:impoundOfficer.root.visible,offX:impoundScene.offX,offS:impoundScene.offS,reading:!!impoundOfficer.citationPad?.visible,review:c?.review,path:c?.footPath,modal:!document.getElementById('impoundModal').hidden,main:q?{x:q.x,s:q.s,a:q.a,v:q.v,depth:carContactDepth(state,q)}:null,support:u?{x:u.x,s:u.s,a:u.a,v:u.v,depth:carContactDepth(state,u)}:null,rows:trip.infractions.map(r=>r.code)}};
 window.run59=(n,drive=false)=>{let rows=[];for(let i=0;i<n&&!trip.ended;i++){keys.KeyW=drive;step(.05);rows.push(snap59())}keys={};return rows}
 }""")
 def shot(name):
  p.evaluate("external=true;syncModels(0);frames+=((24-frames%24)%24);render()")
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
 # First run actual open B scene for 15s: no capture without closure.
 setup=p.evaluate('setup59({x:-697.95,s:307,a:Math.PI})')
 assert setup['fit'] and setup['spawned'],setup
 trace=p.evaluate('run59(300,false)')
 assert not any(r['ended'] or r['closure'] or r['locked'] for r in trace)
 # Then arrange the screenshot-style front diagonal police car at the
 # actual B reserve-arm intersection. Rear empty: reverse must work.
 pose='{x:-698.3,s:262.4,a:0}'
 setup=p.evaluate('setup59('+pose+')');p.evaluate('run59(2,false)')
 fixture=p.evaluate('r59Fixture(state,false)')
 assert fixture['fit'] and fixture['frontFit'] and not fixture['closure'],fixture
 shot('01-B-front-open')
 before=p.evaluate('snap59()')
 p.keyboard.press('KeyR');p.keyboard.down('KeyW');p.evaluate('advance(1.6)');p.keyboard.up('KeyW')
 after=p.evaluate('snap59()')
 print('OPEN',fixture,before,after,flush=True)
 assert not after['ended'] and not after['locked'] and before['s']-after['s']>.25,(before,after)
 # Same exact B pose: now both actual contact bodies prevent motion.
 # No state is pre-labelled captured; case is still in ordinary pass stage.
 p.evaluate('setup59('+pose+')');p.evaluate('run59(2,false)')
 closed=p.evaluate('r59Fixture(state,true)')
 print('CLOSED FIXTURE',closed,flush=True)
 assert closed['closure'] and closed['fit'] and closed['frontFit'] and closed['rearFit'],closed
 shot('02-B-physical-closure')
 rows=[];seen=set()
 for i in range(100):
  q=p.evaluate('run59(6,true)');rows+=q
  if not q:break
  r=q[-1]
  if i%5==0:print('B',i,r,flush=True)
  for key,cond in [('walking',r['officer'] and not r['reading']),('writing',r['reading'] and not r['ended']),('result',bool(r['ended']))]:
   if cond and key not in seen:seen.add(key);shot('03-B-'+key)
  if r['ended']:break
 final=p.evaluate('snap59()')
 content=p.locator('#impoundModal').inner_text() if p.locator('#impoundModal').is_visible() else ''
 result={'open_actual':trace,'open_fixture':fixture,'before':before,'after':after,'closed_fixture':closed,'final':final,'trace':rows,'content':content,'seen':list(seen),'errors':errors}
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 print('FINAL',final,content,flush=True)
 assert not errors,errors
 assert final['ended'] and final['closure'] and final['officer'] and final['reading'],final
 assert all(not r['locked'] for r in rows)
 assert '游戏判决' in content and '违章行为统计' in content and '本局处罚结果' in content
 assert final['rows'].count('impound')==1
 assert {'walking','writing','result'}<=seen
 assert any(r['closure'] and r['gas']>.9 and not r['ended'] for r in rows)
 b.close()
