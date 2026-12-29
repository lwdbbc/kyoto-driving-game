"""B→A continuous mobile-high rendering pressure, test-only tail fixture.

Real player dynamics, actual route-only auto driver and ordinary traffic stay
on. Fixture uses existing patrol meshes; only their chase placement is varied
to avoid a natural arrest terminating the path. Not a real continuous escape,
and Chromium software rendering isn't iPhone Safari/OS memory measurement.
"""
import os,pathlib,json,time,math,base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':667,'height':375},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('crash',lambda:errs.append('page crash'))
 def fixture(route):
  r=route.fetch();text=r.text()
  anchor='return {activeChase,priorityUnits'
  assert anchor in text
  # The actual police model, shader/siren state and support mesh are used.
  # No test hook is written to production content.
  hook="""window.r61TailFixture=(p,dt)=>{
   const c=trip.flags.r35Case,q=loopR26.project(p.x,p.s,true);
   if(!c||!q)return true;
   // Low-risk active tail avoids artificial emergency-priority deadlock
   // when a fixture tracks the driver's stopping distance. Signals keep
   // their original logic and phases.
   c.done=false;c.severe=false;c.spawned=true;c.stage='tail';c.age+=dt;c.roundAge+=dt;
   const f=loopR26.point(Math.max(0,q.m-14)),r=loopR26.point(Math.max(0,q.m-30));
   if(Math.hypot(f.x-p.x,f.s-p.s)>6.5&&safePose(f)){impoundScene.active=true;impoundScene.phase='r35_tail';placePolice(f,Math.max(0,p.v),dt);}
   if(Math.hypot(r.x-f.x,r.s-f.s)>6.5&&Math.hypot(r.x-p.x,r.s-p.s)>12&&safePose(r)){
    const v=makeSupport();support={...r,active:true,v:Math.max(0,p.v),m:Math.max(0,q.m-30),key:'loop',dir:1,lane:0,role:'tail'};v.root.visible=true;positionCar(v,r.x,r.s,r.a);moveCar(v,support.v,0,false,0,dt);
   }
   return true;
  };
 """
  route.fulfill(response=r,body=text.replace(anchor,hook+anchor,1))
 p.route('**/r35-enforcement.js?*',fixture)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 setup=p.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='high';high=true;resize();external=true;
 const q=loopR26.point(loopR26.project(-702,278).m);
 Object.assign(state,q,{v:0,go:true,clock:13,turn:true,unit:-9999,oncoming:-9999,passPending:true,hand:false,engine:true,gear:1,steer:0,r27Return:true,r26Active:true});
 Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);syncModels(0);keys={};
 r35Enforcement.parkingPursuit(state);trip.flags.r35Case.severe=false;r35Enforcement.policeStep=r61TailFixture;
 const enabled=r31Autopilot.setEnabled(true);
 window.r61PressureProfile=()=>{const t=performance.now();render();const m=r49Memory.stats;return {t:state.time,x:state.x,s:state.s,v:state.v,ctx:!context.isContextLost(),ended:!!trip.ended,enabled:r31Autopilot.enabled,case:!!r35Enforcement.activeChase(),ratio:renderer.getPixelRatio(),pixels:context.drawingBufferWidth*context.drawingBufferHeight,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures,shops:r37BShops.stats.built,heads:r37BJunction.stats.heads.length,budget:r43Budget.stats.maxInFrame,geoFreed:m.geoFreed,texFreed:m.texFreed,geoReused:m.geoReused,texReused:m.texReused,residentBytes:m.residentGeoBytes,residentPixels:m.residentTexPixels,scenePreview:r40PoliceVisual.stats().exteriorPreview,signal:{...signalState},waitA:loopR26.waitA(state),ms:performance.now()-t};};
 return {enabled,fit:roadFits(state),x:state.x,s:state.s};
 }""")
 print('SETUP',setup,flush=True);assert setup['enabled'] and setup['fit']
 rows=[]
 # Let B's existing serialized eight shops/traffic heads actually build.
 for i in range(18):
  q=p.evaluate('r61PressureProfile()');rows.append({'leg':'B-warmup',**q});assert q['ctx'] and not errs
  if q['shops']==8 and q['heads']==4:break
 print('B WARMUP',rows[-1],flush=True);assert q['shops']==8 and q['heads']==4,q
 for i in range(140):
  q=p.evaluate("""()=>{const n=state.x>-45?20:100;let contact=0,fitMiss=0;for(let i=0;i<n&&state.s>=231.8&&!trip.ended&&r31Autopilot.enabled;i++){step(.05);contact+=+state.contact;fitMiss+=!roadFits(state);}return {...r61PressureProfile(),contact,fitMiss}}""")
  rows.append({'leg':'drive',**q});print('DRIVE',i,round(q['t'],1),round(q['x'],1),round(q['s'],1),q['enabled'],q['case'],q['signal']['phase'],q['signal']['priority'],q['geo'],q['tex'],q['geoFreed'],q['texFreed'],round(q['ms']),flush=True)
  (D/'rows.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
  assert q['ctx'] and not q['ended'] and not errs and not q['fitMiss'],(q,errs)
  if q['s']<231.8 or not q['enabled']:break
 reached=q['s']<231.8 and abs(q['x'])<6
 print('ARRIVE',q,'reached',reached,flush=True);assert reached,q
 # Densely sample actual rendered frames after arriving while the patrol
 # fixture remains active. Brake normally, do not teleport, release stale
 # GPU assets gradually, and retain original main scene and traffic.
 p.evaluate("r31Autopilot.takeover();keys.KeyS=true;touchDrive.brake=true")
 for i in range(36):
  q=p.evaluate('()=>{step(.05);step(.05);return r61PressureProfile()}');rows.append({'leg':'A-dense',**q})
  assert q['ctx'] and not errs
  if i%6==0:print('DENSE',i,q,flush=True)
 p.evaluate('keys={};touchDrive.brake=false')
 if os.getenv('KYOTO_SKIP_SHOTS')!='1':
  try:p.screenshot(path=str(D/'A-arrival.png'),timeout=120000,scale='css')
  except Exception as e:print('optional screenshot',e,flush=True)
 (D/'rows.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 final=rows[-1];summary={'setup':setup,'reachedA':reached,'final':final,'peakGeo':max(x['geo'] for x in rows),'peakTex':max(x['tex'] for x in rows),'peakPixels':max(x['pixels'] for x in rows),'frames':len(rows),'denseFrames':sum(x['leg']=='A-dense' for x in rows),'errors':errs}
 (D/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print('SUMMARY',summary,flush=True)
 assert all(x['ratio']<=1.15001 and x['budget']<=1 for x in rows if x['case']),summary
 assert final['geoFreed']>0 and final['texFreed']>0
 b.close()
