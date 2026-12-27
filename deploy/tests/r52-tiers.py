"""R52 rule-tier regression.
Actual game entry; controlled initial poses and rule fixtures identified.
"""
import os,pathlib,json,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1');errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r51Setup=(x,s,a,t=0,v=0)=>{modeChoice='standard';reset(false);start();setAssist(false,true);Object.assign(state,{x,s,a,v,gear:1,hand:false,engine:true,go:true,clock:29,turn:true,time:t,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='standard';keys={};touchDrive.axis=0;syncModels(0);return state};window.r51Rural=()=>{let q=loopR26.point(loopR26.project(-400,318).m);return r51Setup(q.x,q.s,q.a)};}""")
 # Explicit signal crossing fixture. Mild first low-speed violation then
 # repeated violation escalates; B defers patrol until safe road.
 red=p.evaluate("""()=>{r51Setup(-689.2,lineS(689.2),bearing(689.2),11,2);state.r27BMovement=null;let prev={...state};state.x=-689.4;loopR26.violation(state,{x:-688.8,s:prev.s,v:2});const a=trip.infractions[0];state.r27BMovement=null;loopR26.violation(state,{x:-688.8,s:prev.s,v:2});return {rows:trip.infractions.map(r=>({code:r.code,severity:r.severity,points:r.points,nominal:r.nominal})),first:a?.severity,pending:trip.flags.r38Pursuit?.pending,case:trip.flags.r35Case||null}}""")
 print('RED',red,flush=True);assert [x['severity'] for x in red['rows']]==['minor','major'] and [x['nominal'] for x in red['rows']]==[1000,3000] and red['pending'] and not red['case']
 # Apply real rule step to controlled rural speed trace. 20% threshold,
 # then sustained 50% threshold upgrades same record and charges delta.
 speed=p.evaluate("""()=>{r51Rural();const fake=(v,n)=>{state.v=v;for(let i=0;i<n;i++){state.time+=.05;trip.time+=.05;r35Enforcement.roadRules(state,.05,{x:state.x,s:state.s},null,40)}};fake(48/3.6,40);const light={rows:trip.infractions.map(x=>({code:x.code,severity:x.severity,nominal:x.nominal})),case:!!trip.flags.r35Case,amount:trip.amount};fake(62/3.6,65);return {light,rows:trip.infractions.map(x=>({code:x.code,severity:x.severity,nominal:x.nominal,points:x.points})),amount:trip.amount,case:!!trip.flags.r35Case,ledger:trip.ledger.map(x=>x.due)}}""")
 print('SPEED',speed,flush=True);assert speed['light']['rows']==[{'code':'fast','severity':'minor','nominal':1000}] and not speed['light']['case'] and speed['rows']==[{'code':'fast','severity':'major','nominal':2000,'points':14}] and speed['case'] and speed['ledger']==[1000,1000]

 assert not errors,errors
 print('PASS',errors,flush=True);b.close()
