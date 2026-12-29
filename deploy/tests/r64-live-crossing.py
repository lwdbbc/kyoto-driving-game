"""Regression: genuine crossing actor, normal update loop, 60 Hz and input.
No injected pedestrian, offence, arrest or placement of the person.
"""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 # stage player only, let ordinary crosswalk controller walk person into road.
 setup=page.evaluate("""()=>{modeChoice='free';reset(false);start();setAssist(false,true);qualityMode='standard';external=false;
 Object.assign(state,{x:-2.1,s:190,a:0,v:0,clock:0,unit:-9999,oncoming:-9999,passPending:true});
 Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true,stopped:true,departing:false});
 for(const c of extraTraffic){c.pending=true;c.mesh.root.visible=false;c.s=9999;c.x=9999;}
 updateExtraTraffic=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};
 for(let i=0;i<=600;i++)setTraffic(i/60,i/60);
 const w=walkers[1],q=w.person.root.position;window.r63TestWalker=w;window.r63States=walkers.map(w=>({x:w.wx,s:w.ws,cross:w.crossing}));
 Object.assign(state,{x:q.x,s:-q.z-5.4,a:0,v:3.4,clock:10,time:10,gas:.4,engine:true});trip.time=10;
 keys={KeyW:true};syncModels(0);
 return {fit:roadFits(state),ped:{x:q.x,s:-q.z,visible:w.person.root.visible,cross:w.crossing},player:{x:state.x,s:state.s},near:r45NearbyPeople(state).some(o=>o.root===w.person.root),states:window.r63States};}""")
 print('SETUP',setup,flush=True);assert setup['fit'] and setup['ped']['cross'] and setup['near']
 out=page.evaluate("""()=>{let samples=[];for(let i=0;i<180;i++){step(1/60);let w=window.r63TestWalker,q=w.person.root.position;
 if(i%8===0||trip.infractions.some(r=>r.code==='pedestrianHit'))samples.push({i,x:state.x,s:state.s,v:state.v,px:q.x,ps:-q.z,visible:w.person.root.visible,rows:trip.infractions.map(r=>r.code),body:!!r62Incident.body(state),external});
 if(trip.infractions.some(r=>r.code==='pedestrianHit'))break;}keys={};touchDrive.gas=false;return {samples,rows:trip.infractions,crash:trip.flags.r52Crash,body:!!r62Incident.body(state),external,report:r38EndingSummary(trip),dispatch:!!impoundScene.active};}""")
 print('RESULT',json.dumps(out,ensure_ascii=False),flush=True)
 if os.getenv('EXPECT_FIXED')=='1':
  assert sum(r['code']=='pedestrianHit' and r['severity']=='major' and r.get('actualImpact') for r in out['rows'])==1,out
  assert out['body'] and out['crash'] and out['external'] and out['dispatch'],out
  assert page.evaluate('trip.flags.r35Case?.r62Pedestrian && !trip.flags.r35Case.done')
  assert '重大行人事故' in out['report'] and '本局事故判定' in out['report'],out
  page.evaluate("""()=>{keys={KeyS:true};for(let i=0;i<24;i++)step(1/60);keys={};syncModels(0);frames+=((24-frames%24)%24);render();}""")
  page.screenshot(path=str(D/'contact.png'),timeout=120000)
  page.evaluate("()=>{keys={KeyS:true};for(let i=0;i<36;i++)step(1/60);keys={};syncModels(0);frames+=((24-frames%24)%24);render();}")
  page.screenshot(path=str(D/'aftermath.png'),timeout=120000)
  page.evaluate("()=>{document.getElementById('journal').showModal();journalTab('traffic');}")
  page.screenshot(path=str(D/'record.png'),timeout=120000)
  assert not errs,errs
 (D/'results.json').write_text(json.dumps({'setup':setup,'out':out,'errors':errs},ensure_ascii=False,indent=2))
 b.close()
