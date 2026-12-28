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

 r=p.evaluate("""()=>{let setup=setup57({x:-2.05,s:205,a:0},5);state.clock=11;
 let rows=[],placed=false,w=walkers[0],depth=0,maxDepth=-99;
 for(let i=0;i<500&&!trip.ended;i++){
  const pos=state.s;keys.KeyW=pos<260&&state.v<5.2;keys.KeyS=pos>=260||state.v>5.5;
  if(!placed&&state.s>220&&impoundScene.s>209&&impoundScene.s<216){
   placed=true;Object.assign(w,{wx:-3.1,ws:-w.z,side:-1,crossing:true,lastCrossCycle:signalState.cycle,lastT:state.time});
   w.person.root.position.set(w.wx,.018,-w.ws);
   console.log('placed',state.s,impoundScene.s,w.wx,w.ws);
  }
  step(.05);
  if(placed){const q=snap57(),loc=carLocalOffset(w.wx,w.ws,impoundScene);depth=.32-Math.hypot(max(abs(loc.lat)-.92,0),max(abs(loc.fwd)-2.42,0));if(abs(loc.fwd)<2.42&&abs(loc.lat)<.92)depth+=min(2.42-abs(loc.fwd),.92-abs(loc.lat));maxDepth=max(maxDepth,depth);
  rows.push({t:trip.time,main:q.main,priority:signalState.priority,walk:signalState.walk,wx:w.wx,ws:w.ws,crossing:w.crossing,depth});
  if(q.main?.s>233&&!w.crossing)break;}
 }
 const last=rows.at(-1);
 // Explicit controlled ending fixture verifies priority cannot stick
 // after an active case is released. This is not the actual chase ending.
 trip.flags.r35Case.done=true;setTraffic(state.time+.05,state.clock+.05);
 return {setup,placed,maxDepth,rows,last,afterRelease:{...signalState}};}""")
 print('CROSS RESULT',r['placed'],r['maxDepth'],r['last'],flush=True)
 assert r['placed'] and r['maxDepth']<=0 and not r['last']['crossing'] and not r['afterRelease']['priority'],r['last']
 assert any(q['main']['v']==0 and q['crossing'] for q in r['rows'])
 assert all(q['priority'] and not q['walk'] for q in r['rows'] if q['crossing'] and q['main']['s']>215)
 assert r['last']['main']['s']>233 and not errors
 (D/'cross-result.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
 b.close()
