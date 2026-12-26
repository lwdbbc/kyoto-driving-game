"""R38 game penalties: actual red crossing and compliance, clear green, saved
journey round-trip, free/master accounting, unresolved ending settlement."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','r38-records-proof'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 def setup(time,mode='standard'):
  return p.evaluate("""([time,mode])=>{if(document.getElementById('journal').open)document.getElementById('journal').close();modeChoice=mode;reset(false);start();setAssist(false,true);let d=687;Object.assign(state,{x:-d,s:269.5,a:PI/2,time,v:5.1,turn:true,clock:29,unit:-33,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});loopR26.updateTraffic=()=>{};loopR26.trafficCars=()=>[];hillMeetR24.update=()=>{};hillMeetR24.current=()=>null;positionCar(player,state.x,state.s,state.a);return {green:loopR26.green(state,0),road:roadFits(state),x:state.x,s:state.s};}""",[time,mode])
 def cross():
  return p.evaluate("""()=>{let contacts=0,bad=0;for(let i=0;i<60&&state.x>-691.0;i++){keys.KeyW=state.v<5.3;step(.05);contacts+=+state.contact;bad+=+!roadFits(state);}keys.KeyW=false;return {x:state.x,v:state.v,contacts,bad,rows:trip.infractions,stats:trip.flags.r38Pursuit||null,case:trip.flags.r35Case||null,amount:trip.amount};}""")
 def snap(n):p.evaluate('syncModels(0);render()');p.screenshot(path=str(D/(n+'.png')))
 green=setup(2);g=cross();print('GREEN',green,g,flush=True);assert green['green'] and green['road'] and g['x']<-689 and not g['rows'] and not g['contacts'] and not g['bad']
 red=setup(15);r=cross();print('RED',red,r,flush=True);assert not red['green'] and r['x']<-689 and len(r['rows'])==1 and r['rows'][0]['code']=='red' and r['rows'][0]['severity']=='major' and r['rows'][0]['where']=='B 十字路口' and r['rows'][0]['amount']==3000 and not r['contacts'] and not r['bad'];snap('red-warning')
 saved=p.evaluate('saveSnapshot()')
 # Verify accumulated incident survives actual journal restore; do not
 # mutate original record or double charge it.
 restored=p.evaluate("""data=>{loadTrip(data);return {rows:trip.infractions,amount:trip.amount,stats:trip.flags.r38Pursuit||null}}""",saved)
 assert restored['rows']==r['rows'] and restored['amount']==r['amount']
 stop=p.evaluate("""()=>{keys.KeyS=true;let collision=0,bad=0,overlap=0,stages=[];for(let i=0;i<1000&&!trip.ended&&!trip.flags.r35Case?.done;i++){step(.05);collision+=+state.contact;if(impoundScene.active){bad+=+!roadFits(impoundScene);overlap+=+(carContactDepth(state,impoundScene)>1e-5);}if(i%40===0)stages.push([trip.time,trip.flags.r35Case?.stage,state.v,Math.hypot(state.x-impoundScene.x,state.s-impoundScene.s)]);}keys.KeyS=false;return {collision,bad,overlap,stages,rows:trip.infractions,case:trip.flags.r35Case,stats:trip.flags.r38Pursuit,ended:trip.ended,amount:trip.amount};}""")
 print('COMPLY',stop,flush=True);assert stop['case']['stage']=='released' and stop['case']['review']>1.8 and not stop['ended'] and stop['stats']['clears']==1 and not stop['bad'] and not stop['overlap'] and len(stop['rows'])==1
 snap('compliance')
 # Direct offense unit fixtures test accounting only (not a physical driving claim).
 def accounting(mode):
  setup(2,mode)
  return p.evaluate("""()=>{trip.amount=trip.mode==='master'?100:trip.amount;offense('red','闯红灯',3000);offense('wrong','逆向行驶',1200);const before={rows:trip.infractions.slice(),amount:trip.amount,deposit:trip.depositDeducted};result('本次旅行已结束');result('本次旅行已结束');return {before,rows:trip.infractions,ledger:trip.ledger,amount:trip.amount,deposit:trip.depositDeducted,ended:trip.ended,stats:trip.flags.r38Pursuit};}""")
 free=accounting('free');master=accounting('master');print('FREE',free,'MASTER',master,flush=True)
 assert free['amount']==0 and free['deposit']==0 and all(x['amount']==0 and x['deposit']==0 for x in free['rows'])
 assert len(master['rows'])==3 and master['rows'][-1]['code']=='unresolved' and master['rows'][-1]['nominal']==3000 and master['deposit']==9200 and sum(x['nominal'] for x in master['rows'])==9300
 (D/'results.json').write_text(json.dumps({'green':g,'red':r,'restored':restored,'compliance':stop,'free':free,'master':master,'errors':errors},ensure_ascii=False,indent=2))
 assert not errors,errors
 b.close()
