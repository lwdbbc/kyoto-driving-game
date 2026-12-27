"""R51 B traffic signal / manual wait and distinct game offense tiers.
Actual game entry; controlled initial poses and rule fixtures identified.
"""
import os,pathlib,json,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1');errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e),flush=True)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r51Setup=(x,s,a,t=0,v=0)=>{modeChoice='standard';reset(false);start();setAssist(false,true);Object.assign(state,{x,s,a,v,gear:1,hand:false,engine:true,go:true,clock:29,turn:true,time:t,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='standard';keys={};touchDrive.axis=0;syncModels(0);return state};window.r51Rural=()=>{let q=loopR26.point(loopR26.project(-400,318).m);return r51Setup(q.x,q.s,q.a)};}""")
 # Manual stop at actual west approach, retain a stale movement reservation
 # (the old defect). 132 simulated seconds with live game stepping.
 p.evaluate("r51Setup(-686,lineS(686),bearing(686),5,0);state.r27BMovement=0")
 wait=p.evaluate("""()=>{let greens=[0,0,0,0],max=0,contacts=0;for(let i=0;i<2640;i++){keys={};step(.05);let a=[0,1,2,3].map(d=>loopR26.aspect(state,d)),n=a.filter(x=>x===0).length;max=Math.max(max,n);a.forEach((x,j)=>{if(x===0)greens[j]++});contacts+=+state.contact;if(trip.ended)break;}return {greens,max,contacts,v:state.v,protected:loopR26.protectedBWait(state),parking:trip.flags.parking||0,rows:trip.infractions,ended:trip.ended,case:trip.flags.r35Case||null,t:state.time}}""")
 print('B WAIT',wait,flush=True);assert min(wait['greens'])>=340 and wait['max']==1 and wait['protected'] and not wait['rows'] and not wait['ended'] and not wait['parking']
 # Finish the actual lazy construction queue before taking evidence.
 p.evaluate("state.time=3;qualityMode='standard';resize();external=true;syncModels(0)")
 for i in range(38):
  v=p.evaluate("render();({heads:r37BJunction.stats.heads.length,shops:r37BShops.stats.built})")
  if v['heads']==4 and v['shops']==8:break
 assert v['heads']==4 and v['shops']==8,v
 # Actual signal cycle screenshots at same car pose under controlled time.
 for d,t in [(0,3),(1,11),(2,19),(3,27)]:
  res=p.evaluate("""t=>{state.time=t;syncModels(0);render();return [0,1,2,3].map(d=>loopR26.aspect(state,d))}""",t)
  assert res[d]==0 and res.count(0)==1,res
  if d in (0,1,2,3):p.screenshot(path=str(D/f'B-phase-{d}.png'),timeout=90000)
 for d in range(4):
  p.evaluate("""d=>{if(d===0)r51Setup(-675,lineS(675),bearing(675),3);if(d===1)r51Setup(-725,downLineS(725),bearing(725)+Math.PI,11);if(d===2)r51Setup(-697.9,302,Math.PI,19);if(d===3)r51Setup(-702.15,242,0,27);external=true;syncModels(0);render()}""",d)
  p.screenshot(path=str(D/f"B-approach-{d}.png"),timeout=90000)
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

 # Bound the maximum wait, preserve 12 seconds without vehicle green.
 timings=p.evaluate("""()=>{let maxWait=0,greens=[0,0,0,0],allRed=0;for(let i=0;i<440;i++){let p={time:i/10},a=[0,1,2,3].map(d=>loopR26.aspect(p,d));for(let j=0;j<4;j++){maxWait=Math.max(maxWait,loopR26.greenInB(p,j));greens[j]+=+(a[j]===0);}if(p.time>=32&&a.every(x=>x===2))allRed++;}return {period:loopR26.signalPeriod,maxWait,greens,allRed,shops:r37BShops.stats,fixtures:r37BJunction.stats}}""")
 print('CYCLE',timings['period'],timings['maxWait'],timings['greens'],timings['allRed'],flush=True)
 assert timings['period']==44 and timings['maxWait']<=38 and timings['greens']==[60,60,60,60] and timings['allRed']==120
 assert timings['shops']['built']==8 and not timings['shops']['roadHits'] and not errors,errors
 (D/'results.json').write_text(json.dumps({'wait':wait,'occupied':occupied,'manual':manual,'timings':timings,'errors':errors},ensure_ascii=False,indent=2));print('PASS',errors,flush=True);b.close()
