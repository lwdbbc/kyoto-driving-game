"""Game-entry regression for active pursuit priority and physically stopped
player in the rural connector, with normal NPC traffic running. Controlled
case initiation and starting positions; actual step, controls and scene."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.setup57=(q,v=0)=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;
 Object.assign(state,q,{v,clock:13,turn:true,unit:-9999,oncoming:-9999,passPending:true,go:true,hand:false,engine:true,gear:1,steer:0});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);syncModels(0);keys={};r35Enforcement.parkingPursuit(state);return {fit:roadFits(state),frame:r35Enforcement.frame(state),spawned:trip.flags.r35Case.spawned}};
 window.snap57=()=>{const c=trip.flags.r35Case,u=window.r40SupportPolicePose?.(),q=impoundScene.active?impoundScene:null;return {t:trip.time,x:state.x,s:state.s,v:state.v,gas:state.gas,brake:state.brake,stage:c?.stage,done:!!c?.done,ended:trip.ended,closure:c?r35Enforcement.physicalClosure(state,c):false,locked:!!trip.flags.trapped,officer:impoundOfficer.root.visible,signals:{...signalState},main:q?{x:q.x,s:q.s,a:q.a,v:q.v,depth:carContactDepth(state,q)}:null,support:u?{x:u.x,s:u.s,a:u.a,v:u.v,depth:carContactDepth(state,u)}:null,traffic:loopR26.trafficCars().map(o=>({x:o.x,s:o.s,v:o.v,kind:o.kind}))}};
 window.run57=(n,drive=false)=>{let rows=[];for(let i=0;i<n&&!trip.ended;i++){keys.KeyW=drive;step(.05);rows.push(snap57())}keys={};return rows}
 }""")
 def shot(name):
  p.evaluate("external=true;syncModels(0);frames+=((24-frames%24)%24);render()")
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
 setup=p.evaluate("setup57(loopR26.point(loopR26.length-577))")
 assert setup['fit'] and setup['spawned'],setup
 print('RURAL SETUP',setup,flush=True)
 rows=[]
 for i in range(120):
  q=p.evaluate("run57(10,false)");rows+=q
  if not q:break
  if i%6==0:print('RURAL',q[-1],flush=True)
  if q[-1]['ended']:break
 rural=p.evaluate('snap57()');shot('01-rural-pursuit')
 print('RURAL FINAL',rural,flush=True)
 # Even with the severe case active there must be no programmed throttle
 # lock. If a real enclosure is reached, an officer must be visible.
 assert not any(r['locked'] for r in rows),rows[-1]
 assert all(not r['main'] or r['main']['depth']<.00001 for r in rows)
 assert any(r['support'] for r in rows)
 assert rural['ended'] and rural['officer'],rural
 # Actual A intersection, motion through a red under ongoing priority.
 # Choose controlled starting pose south of A, player ahead, no control
 # override beyond holding the normal accelerator and lane follow.
 a=p.evaluate("""()=>{const q={x:-2.05,s:205,a:0};const setup=setup57(q,5);state.clock=11;
 let out=[],last=null;for(let i=0;i<320&&!trip.ended;i++){const pos=state.s;keys.KeyW=pos<230&&state.v<5.2;keys.KeyS=pos>=230||state.v>5.5;step(.05);const z=snap57();out.push(z);if(z.main?.s>224)break;}
 keys={};return {setup,out,last:out.at(-1)}}""")
 print('A FINAL',a['last'],flush=True);shot('02-A-priority')
 assert any(q['signals']['priority'] for q in a['out']),a['last']
 assert any(q['signals']['priority'] and q['signals']['phase']==2 and q['signals']['crossPhase']==2 and q['main'] and q['main']['v']>.3 for q in a['out'])
 assert any(q['main'] and q['main']['s']>216.95 for q in a['out']),a['last']
 # South B -> north connector: actual on-duty car crosses the signal,
 # ordinary traffic is left enabled and the police stage isn't reset by red.
 bb=p.evaluate("""()=>{let setup=setup57({x:-702.05,s:242,a:0},4.5);
 let rows=[];for(let i=0;i<440&&!trip.ended;i++){const target=state.s<307?5:0;
 keys.KeyW=state.v<target-.3;keys.KeyS=state.v>target+.3;step(.05);
 const r=snap57();r.b=loopR26.signalAuditB(state);rows.push(r);if(r.main?.s>278)break;}
 keys={};return {setup,rows,last:rows.at(-1)}}""")
 print('B PRIORITY FINAL',bb['last'],flush=True)
 assert any(q['b']['priority'] for q in bb['rows'])
 assert any(q['b']['priority'] and q['main'] and q['main']['s']>254 and q['main']['v']>.3 for q in bb['rows']),bb['last']
 assert not errors,errors
 (D/'results.json').write_text(json.dumps({'setup':setup,'rural':rows,'A':a,'B':bb,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
