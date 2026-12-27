"""Actual WebAudio decode/start for the four local Mandarin game clips.
A dispatched moving case is used; stage transitions are controlled solely
for audio regression, not represented as an actual chase replay."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];requests=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('response',lambda r:requests.append((r.url.rsplit('/',1)[-1],r.status)) if 'police-r49-' in r.url else None)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-2.05,s:62,a:0,v:6,clock:29,turn:true,gear:1,hand:false,engine:true});positionCar(player,state.x,state.s,state.a);syncModels(0);render()}""")
 # Real tap to unlock the shared game audio.
 p.evaluate("document.getElementById('menu').addEventListener('pointerdown',()=>{audioStart();ac?.resume()},{once:true})")
 r=p.locator('#menu').bounding_box();p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
 p.wait_for_function("ac&&ac.state==='running'",timeout=15000);p.locator('#resume').click()
 p.evaluate("""()=>{ensureBgmAudio().volume=.47;bgmWanted=false;offense('wrong','逆向行驶',PRICES.penalties.wrong);for(let i=0;i<6&&!trip.flags.r35Case?.spawned;i++){state.time+=.05;trip.time+=.05;ruleStep(state,.05,{x:state.x,s:state.s,v:state.v})}return !!trip.flags.r35Case?.spawned;}""")
 assert p.evaluate('trip.flags.r35Case.spawned')
 stages=[('initial',1,False,False),('refusal',1,True,False),('renewed',2,True,False),('block',2,True,True)]
 result=[]
 for i,(stage,round,refuse,stop) in enumerate(stages):
  p.evaluate("""([r,refuse,stop])=>{const c=trip.flags.r35Case;c.round=r;c.refusalMarked=refuse;c.stopOrder=stop;c.stage=stop?'checkpoint':'tail';state.time+=5;trip.time+=5;r40PoliceAudio.tick(state,false,true);}""",[round,refuse,stop])
  p.wait_for_function("(i)=>r40PoliceAudio.stats().hailCount>=i&&r40PoliceAudio.stats().localHailPlaying",arg=i+1,timeout=15000)
  d=p.evaluate('r40PoliceAudio.stats()');assert d['hailEvents'][-1]['stage']==stage and abs(d['bgmVolume']-.47)<1e-5,d
  print('VOICE',stage,d['hailEvents'][-1],d['hailStatus'],flush=True);result.append(d['hailEvents'][-1])
  p.wait_for_function('!r40PoliceAudio.stats().localHailPlaying',timeout=12000)
 # Menu sound switch stops both local voice and positional sirens.
 p.evaluate('r40PoliceAudio.setEnabled(false)');p.wait_for_timeout(200);s=p.evaluate('r40PoliceAudio.stats()')
 assert not s['localHailPlaying'] and s['voices']==0 and not s['enabled'] and not errors,s
 assert len([x for x in requests if x[1]==200])>=4,requests
 (D/'voice-results.json').write_text(json.dumps({'audio':result,'requests':requests,'disabled':s,'errors':errors},ensure_ascii=False,indent=2));print('DONE',requests,flush=True);b.close()
