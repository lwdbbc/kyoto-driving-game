"""R51 B traffic signal / manual wait and distinct game offense tiers.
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
 # Manual stop at actual west approach, retain a stale movement reservation
 # (the old defect). 125 simulated seconds with live game stepping.
 p.evaluate("r51Setup(-686,lineS(686),bearing(686),5,0);state.r27BMovement=0")
 wait=p.evaluate("""()=>{let greens=[0,0,0,0],max=0,contacts=0;for(let i=0;i<2500;i++){keys={};step(.05);let a=[0,1,2,3].map(d=>loopR26.aspect(state,d)),n=a.filter(x=>x===0).length;max=Math.max(max,n);a.forEach((x,j)=>{if(x===0)greens[j]++});contacts+=+state.contact;if(trip.ended)break;}return {greens,max,contacts,v:state.v,protected:loopR26.protectedBWait(state),parking:trip.flags.parking||0,rows:trip.infractions,ended:trip.ended,case:trip.flags.r35Case||null,t:state.time}}""")
 print('B WAIT',wait,flush=True);assert min(wait['greens'])>300 and wait['max']==1 and wait['protected'] and not wait['rows'] and not wait['ended'] and not wait['parking']
 # Finish the actual lazy construction queue before taking evidence.
 p.evaluate("state.time=3;qualityMode='standard';resize();external=true;syncModels(0)")
 for i in range(38):
  v=p.evaluate("render();({heads:r37BJunction.stats.heads.length,shops:r37BShops.stats.built})")
  if v['heads']==4 and v['shops']==8:break
 assert v['heads']==4 and v['shops']==8,v
 # Actual signal cycle screenshots at same car pose under controlled time.
 for d,t in [(0,3),(1,15),(2,27),(3,39)]:
  res=p.evaluate("""t=>{state.time=t;syncModels(0);render();return [0,1,2,3].map(d=>loopR26.aspect(state,d))}""",t)
  assert res[d]==0 and res.count(0)==1,res
  if d in (0,1):p.screenshot(path=str(D/f'B-phase-{d}.png'),timeout=90000)
 # When the light is green but an actual cruiser occupies the conflict
 # box, the lamp remains green, entry yields.
 occupied=p.evaluate("""()=>{r51Setup(-686,lineS(686),bearing(686),3);Object.assign(impoundScene,{active:true,x:-700,s:270,a:0,v:0});const r={aspect:loopR26.aspect(state,0),allowed:loopR26.canEnterB(state,0),wait:loopR26.waitB(state)};resetImpoundScene();return r}""")
 print('OCCUPIED',occupied,flush=True);assert occupied=={'aspect':0,'allowed':False,'wait':True}
 # Actual manual green-light departure from the west stop line. Steering
 # follows the existing road centreline, no auto drive or position jump.
 manual=p.evaluate("""()=>{r51Setup(-686,lineS(686),bearing(686),0,0);let contacts=0,bad=0;
 for(let i=0;i<360&&state.x>-724&&!trip.ended;i++){let d=-state.x,z={x:-d-5,s:lineS(d+5)},want=Math.atan2(state.x-z.x,z.s-state.s);touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.9,.9);keys.KeyW=state.v<5.3;keys.KeyS=state.v>5.7;step(.05);contacts+=+state.contact;bad+=+!roadFits(state);}
 touchDrive.axis=0;keys={};return {x:state.x,s:state.s,v:state.v,contacts,bad,rows:trip.infractions,ended:trip.ended,t:state.time};}""")
 print('MANUAL GREEN',manual,flush=True);assert manual['x']<=-724 and not manual['contacts'] and not manual['bad'] and not manual['rows'] and not manual['ended'],manual
 # Explicit signal crossing fixture. Mild first low-speed violation then
 # repeated violation escalates; B defers patrol until safe road.
 red=p.evaluate("""()=>{r51Setup(-689.2,lineS(689.2),bearing(689.2),16,2);state.r27BMovement=null;let prev={...state};state.x=-689.4;loopR26.violation(state,{x:-688.8,s:prev.s,v:2});const a=trip.infractions[0];state.r27BMovement=null;loopR26.violation(state,{x:-688.8,s:prev.s,v:2});return {rows:trip.infractions.map(r=>({code:r.code,severity:r.severity,points:r.points,nominal:r.nominal})),first:a?.severity,pending:trip.flags.r38Pursuit?.pending,case:trip.flags.r35Case||null}}""")
 print('RED',red,flush=True);assert [x['severity'] for x in red['rows']]==['minor','major'] and [x['nominal'] for x in red['rows']]==[1000,3000] and red['pending'] and not red['case']
 # Apply real rule step to controlled rural speed trace. 20% threshold,
 # then sustained 50% threshold upgrades same record and charges delta.
 speed=p.evaluate("""()=>{r51Rural();const fake=(v,n)=>{state.v=v;for(let i=0;i<n;i++){state.time+=.05;trip.time+=.05;r35Enforcement.roadRules(state,.05,{x:state.x,s:state.s},null,40)}};fake(48/3.6,40);const light={rows:trip.infractions.map(x=>({code:x.code,severity:x.severity,nominal:x.nominal})),case:!!trip.flags.r35Case,amount:trip.amount};fake(62/3.6,65);return {light,rows:trip.infractions.map(x=>({code:x.code,severity:x.severity,nominal:x.nominal,points:x.points})),amount:trip.amount,case:!!trip.flags.r35Case,ledger:trip.ledger.map(x=>x.due)}}""")
 print('SPEED',speed,flush=True);assert speed['light']['rows']==[{'code':'fast','severity':'minor','nominal':1000}] and not speed['light']['case'] and speed['rows']==[{'code':'fast','severity':'major','nominal':2000,'points':14}] and speed['case'] and speed['ledger']==[1000,1000]
 # Ordinary low-speed scrape and parking are recorded tickets, not police.
 minor=p.evaluate("""()=>{r51Rural();incident('hit',2,{cause:'vehicle'});offense('parking','违规停车',500);return {rows:trip.infractions.map(x=>x.severity),case:!!trip.flags.r35Case,pending:!!trip.flags.r38Pursuit?.pending}}""")
 assert minor=={'rows':['minor','minor'],'case':False,'pending':False},minor
 # Actual old parking check reaches completion without impound.
 parking=p.evaluate("""()=>{r51Rural();loopR26.updateTraffic=()=>{};driveAI=()=>{};for(let i=0;i<900&&!trip.ended;i++)step(.05);return {rows:trip.infractions.map(x=>({code:x.code,severity:x.severity})),reviewed:trip.flags.parkingReviewed||false,ended:trip.ended,case:trip.flags.r35Case||null,time:state.time}}""")
 print('PARKING',parking,flush=True);assert not parking['ended'] and parking['reviewed'] and parking['rows']==[{'code':'parking','severity':'minor'}]
 p.evaluate("render();document.getElementById('impoundBanner').hidden=true")
 # Report uses two explicit categories; render actual UI.
 p.evaluate("r51Rural();offense('red','首次低速闯灯',3000,{speed:8});offense('wrong','持续逆向行驶',1200);document.getElementById('violationBanner').hidden=true;document.getElementById('impoundGrid').innerHTML=r38EndingSummary(trip);document.getElementById('impoundModal').hidden=false;document.getElementById('impoundGrid').scrollIntoView({block:'start'});render()")
 p.locator('#impoundGrid .r38-summary').screenshot(path=str(D/'classification.png'),timeout=90000)
 assert not errors,errors
 (D/'results.json').write_text(json.dumps({'wait':wait,'occupied':occupied,'manual':manual,'red':red,'speed':speed,'minor':minor,'parking':parking,'errors':errors},ensure_ascii=False,indent=2));print('PASS',errors,flush=True);b.close()
