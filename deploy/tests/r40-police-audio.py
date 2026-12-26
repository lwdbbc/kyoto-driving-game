"""R40 actual game entry, real WebAudio node gain + analyser RMS.
Distance test positions use controlled scene fixtures after actual police
dispatch; this is neither a real-world siren recording nor an iPhone test."""
import json,os,pathlib,statistics
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r40-police-audio-proof'));D.mkdir(parents=True,exist_ok=True)
URL=os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8540/#capture')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)));result={}
 def load():
  p.goto(URL,wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed && window.r40PoliceAudio && document.getElementById("r40SirenEnabled")',timeout=120000)
 def menu(open_):
  if open_:
   r=p.locator('#menu').bounding_box();p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
   p.wait_for_function("document.getElementById('panel').open")
  else:
   p.locator('#closeSettings').click()
   p.wait_for_function("!document.getElementById('panel').open")
 def stats():
  return p.evaluate('r40PoliceAudio.stats()')
 def samples(n=8,delay=60):
  out=[]
  for _ in range(n):
   p.wait_for_timeout(delay)
   p.evaluate('r40PoliceAudio.tick(state,paused,external)')
   out.append(stats())
  return out
 def check_silent(label):
  p.wait_for_timeout(160);s=stats();assert s['voices']==0 and s['totalTarget']==0 and s['rms']<.0015,(label,s);result[label]=s
 load()
 p.evaluate("()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-2.05,s:62,a:0,v:6,clock:29,turn:true,gear:1,hand:false,engine:true});positionCar(player,state.x,state.s,state.a);syncModels(0);render()}")
 # A normal user gesture unlocks WebAudio (capture mode does not auto-play).
 menu(True);p.wait_for_function("ac && ac.state==='running'",timeout=15000)
 assert p.locator('#r40SirenEnabled').is_checked();menu(False)
 # Register a real moving-traffic case and let actual police dispatch run.
 dispatch=p.evaluate("""()=>{offense('wrong','逆向行驶',PRICES.penalties.wrong);for(let i=0;i<6&&!trip.flags.r35Case?.spawned;i++){state.time+=.05;trip.time+=.05;ruleStep(state,.05,{x:state.x,s:state.s,v:state.v})}
 return {case:trip.flags.r35Case,scene:{active:impoundScene.active,x:impoundScene.x,s:impoundScene.s},player:{x:state.x,s:state.s}}}""")
 assert dispatch['case']['spawned'] and dispatch['scene']['active'],dispatch
 result['dispatch']=dispatch
 # Existing music channel volume is not ducked by police audio.
 p.evaluate("()=>{ensureBgmAudio().volume=.47;bgmWanted=false;window.r40SupportPolicePose=()=>null;}")
 def setdistance(d):
  p.evaluate("(d)=>{trip.flags.r35Case.stage='tail';trip.flags.r35Case.done=false;trip.flags.r35Case.spawned=true;Object.assign(impoundScene,{active:true,x:state.x,s:state.s-d,v:5,phase:'r35_tail'});soundMix(state,false,true);}",d)
 setdistance(9)
 p.wait_for_timeout(550)
 near=samples(12,85);assert all(x['voices']==1 and x['rms']>.007 for x in near),near
 assert all(abs(x['bgmVolume']-.47)<1e-6 for x in near),near
 # Continuous signal for several cycles, not just a short event pulse.
 continuous=samples(26,100);assert all(x['voices']==1 and x['rms']>.006 for x in continuous),continuous
 p.evaluate("()=>{playPoliceSiren(2,1);playPoliceSiren(2,1);playPoliceSiren(2,1);}")
 assert stats()['voices']==1
 setdistance(57);p.wait_for_timeout(600)
 far=samples(12,85)
 assert all(x['voices']==1 and x['rms']>.0005 for x in far),far
 nr=statistics.median(x['rms'] for x in near);fr=statistics.median(x['rms'] for x in far)
 assert nr>fr*2.4,(nr,fr)
 # Distance affects gain and low-pass response, not only a computed label.
 assert near[-1]['sources'][0]['actualGain']>far[-1]['sources'][0]['actualGain']*2.5
 assert near[-1]['sources'][0]['actualCutoff']>far[-1]['sources'][0]['actualCutoff']+450
 result['near']=near[-1];result['far']=far[-1]
 result['rmsMedian']={'near':nr,'far':fr,'ratio':nr/fr,'minimumContinuous':min(x['rms'] for x in continuous),'duration':2.6}
 # Second real positional channel hook uses a measured independent location.
 p.evaluate("""()=>{Object.assign(impoundScene,{x:state.x,s:state.s-4});window.r40SupportPolicePose=()=>({x:state.x+4,s:state.s,v:5,active:true});soundMix(state,false,true)}""")
 p.wait_for_timeout(550);dual=stats();assert dual['voices']==2 and dual['totalTarget']<=.150001 and dual['rms']>.005,dual
 assert abs(dual['bgmVolume']-.47)<1e-6 and [x['id'] for x in dual['sources']]==['primary','support']
 assert dual['sources'][1]['pan']>.5;result['dual']=dual
 # Opening the real game menu immediately stops audio; closing resumes.
 menu(True);check_silent('paused')
 p.locator('#r40SirenEnabled').scroll_into_view_if_needed()
 p.locator('#r40SirenEnabled').click();assert not p.locator('#r40SirenEnabled').is_checked()
 assert p.evaluate("localStorage.getItem('kyotoPoliceSirenR40')")=='off'
 p.screenshot(path=str(D/'siren-off-menu.png'))
 menu(False);p.evaluate('soundMix(state,false,true)');check_silent('switchOff')
 menu(True);p.locator('#r40SirenEnabled').scroll_into_view_if_needed();p.locator('#r40SirenEnabled').click();assert p.locator('#r40SirenEnabled').is_checked();p.screenshot(path=str(D/'siren-on-menu.png'));menu(False)
 p.evaluate('soundMix(state,false,true)');p.wait_for_timeout(550);assert stats()['voices']==2 and stats()['rms']>.005;result['switchOnAgain']=stats()
 # Officer review is silent even if a support pose still exists this frame.
 p.evaluate("()=>{trip.flags.r35Case.stage='review';soundMix(state,false,true)}");check_silent('review')
 # Loss of visual police contact -> silence (no static wanted-level tone).
 p.evaluate("()=>{trip.flags.r35Case.stage='search';impoundScene.active=false;window.r40SupportPolicePose=()=>null;soundMix(state,false,true)}");check_silent('searchNoCar')
 # Recontact creates a fresh oscillator. The final outcome must stop it.
 setdistance(8);p.wait_for_timeout(550);print('RECONTACT',stats(),p.evaluate("({stage:trip.flags.r35Case.stage,scene:impoundScene.active,paused,muted,ended:trip.ended,trapped:trip.flags.trapped,go:state.go})"),flush=True);assert stats()['voices']==1 and stats()['rms']>.007
 p.evaluate("()=>{trip.ended='行程结束';soundMix(state,false,true)}");check_silent('ending')
 # Persistent preference survives reload; no playback without a new case.
 p.evaluate("r40PoliceAudio.setEnabled(false)")
 load()
 assert not p.locator('#r40SirenEnabled').is_checked()
 assert p.evaluate("!r40PoliceAudio.getEnabled()&&localStorage.getItem('kyotoPoliceSirenR40')==='off'")
 result['reloadPreference']='off';result['errors']=errs
 print('RESULT',json.dumps(result,ensure_ascii=False));(D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));assert not errs
 b.close()
