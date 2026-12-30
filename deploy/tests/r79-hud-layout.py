"""R79 actual game-entry HUD geometry and touch regression, no synthetic renderer.
Controlled A completion and live pursuit starting poses. The gear taps
and More/menu are actual touch events. Chromium mobile sizes, not iPhone."""
import json, os, pathlib
from playwright.sync_api import sync_playwright

D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
URL=os.environ['KYOTO_TEST_URL'];baseline=os.getenv('KYOTO_HUD_BASELINE')=='1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 errors=[];result={}
 def measure(p):
  return p.evaluate("""()=>{const body=document.body.getBoundingClientRect(),rot=document.documentElement.classList.contains('force-landscape'),W=document.body.clientWidth,H=document.body.clientHeight;
   const g=id=>{const e=document.getElementById(id);if(!e)return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {rect:rot?[r.top-body.top,body.right-r.right,r.height,r.width]:[r.left-body.left,r.top-body.top,r.width,r.height],visible:!e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.01,pointer:s.pointerEvents,text:e.textContent,font:s.fontSize,pulse:e.dataset.r36Pulse||'',cue:e.dataset.r58Cue||'',code:e.dataset.code||'',top:s.top}}
   return {W,H,rot,...Object.fromEntries(['notice','violationBanner','impoundBanner','r47Contest','r40-rear-preview','rimPad','pedalPair','menu','spotBar','nextAction','contextAction','quickKeys','allKeys','reversePanel','assistBtn','atmosBtn','itinerary','sound','musicBtn','nextTrackBtn','camera','forceLandscapeExit','autoTourAction','footBrake','footGas'].map(id=>[id,g(id)]))}
  }""")
 def intersect(a,b):
  if not a or not b:return 0
  x,y,w,h=a['rect'];X,Y,W,H=b['rect'];return max(0,min(x+w,X+W)-max(x,X))*max(0,min(y+h,Y+H)-max(y,Y))
 def check(m,id):
  a=m[id];x,y,w,h=a['rect'];W=m['W'];H=m['H']
  assert a['visible'] and a['pointer']=='none',(id,m)
  if not baseline:
   assert x>W*.65 and y<H*.40 and w<=min(148,W*.26)+2 and h<=24,(id,m)
   for n in ('rimPad','pedalPair','menu','nextAction','allKeys','contextAction','spotBar','r40-rear-preview','reversePanel'):
    if m[n] and m[n]['visible']:assert intersect(a,m[n])<1,(id,n,a,m[n])
 def tap(p,id):
  r=p.locator('#'+id).bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2
  target=p.evaluate("([x,y,id])=>document.elementFromPoint(x,y)?.closest('#'+id)?.id",[x,y,id])
  assert target==id,(id,x,y,target,measure(p))
  p.touchscreen.tap(x,y)
 def setup(p,route=False):
  p.evaluate("""route=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;Object.assign(state,{x:route?2.15:-2.05,s:route?225:62,a:route?PI:0,v:0,clock:29,turn:true,r26Complete:route,gear:1});positionCar(player,state.x,state.s,state.a);syncModels(0);updateHUD();render()}""",route)
 def check_gear(p,expected):
  assert p.evaluate("state.gear")==expected,p.evaluate("({gear:state.gear,nav:navigate(state),action:document.getElementById('nextAction').dataset.code})")
  p.evaluate("updateHUD()")
  m=measure(p)
  assert m['nextAction']['visible'] and m['nextAction']['code']=='R' and m['nextAction']['rect'][3]>=43,m
  return m

 viewports=[tuple(map(int,v.split('x'))) for v in os.getenv('KYOTO_HUD_VIEWPORTS','852x393' if baseline else '852x393,667x300,393x852').split(',')]
 for w,h in viewports:
  p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(URL,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  if w<h:
   tap(p,'forceLandscape');p.wait_for_function("document.documentElement.classList.contains('force-landscape')")
  prefix=f'{w}x{h}'
  setup(p,True)
  if not baseline:
   m=measure(p)
   for n in ('assistBtn','atmosBtn','itinerary','sound','musicBtn','nextTrackBtn','camera','menu','spotBar','autoTourAction','footBrake','footGas','nextAction','allKeys','forceLandscapeExit'):
    a=m[n]
    if a and a['visible']:
     x,y,aw,ah=a['rect']
     assert aw>=43 and ah>=43 and x>=-1 and y>=-1 and x+aw<=m['W']+1 and y+ah<=m['H']+1,(prefix,n,a,m['W'],m['H'])
   assert not intersect(m['spotBar'],m['forceLandscapeExit']) or not m['forceLandscapeExit']['visible'],m
  # Route completion used to replace gear with journal. Now actual route
  # navigation may suggest J, but gear remains independently tappable.
  m=measure(p);nav=p.evaluate("navigate(state)");result[prefix+'-completion']={'nav':nav,'hud':m}
  if not baseline:
   check_gear(p,1);tap(p,'nextAction');check_gear(p,-1)
   tap(p,'allKeys');m=measure(p)
   assert m['quickKeys']['visible'] and intersect(m['quickKeys'],m['nextAction'])<1,m
   tap(p,'nextAction');check_gear(p,1)
  setup(p)
  p.screenshot(path=str(D/(prefix+'-drive.png')))
  p.evaluate("""()=>{r35Enforcement.parkingPursuit(state);r35Enforcement.policeStep(state,.05);syncModels(0);frames+=((24-frames%24)%24);render()}""")
  # Actual scene and camera, controlled high internal counters to catch leaks.
  p.evaluate("""()=>{const c=trip.flags.r35Case;trip.flags.r38Pursuit.level=5;c.round=3;c.stage='escort';c.severe=true;if(c.contest){c.contest.moving=28;c.contest.pressure=67;}r35Enforcement.policeStep(state,.001);r36Hud.police('r58-display-test',true);r36Hud.tick(state);updateHUD()}""")
  m=measure(p);result[prefix+'-pursuit']=m
  print('PURSUIT',prefix,{k:m[k] for k in ('impoundBanner','r47Contest','nextAction','r40-rear-preview')},flush=True)
  p.screenshot(path=str(D/(prefix+'-pursuit.png')))
  if not baseline:
   assert not m['r47Contest']['visible'] and m['nextAction']['visible'] and m['nextAction']['code']=='R',m
   rear=m['r40-rear-preview']
   if rear['visible']:
    for n in ('assistBtn','atmosBtn','itinerary','sound','musicBtn','nextTrackBtn','camera','menu','spotBar','forceLandscapeExit','autoTourAction','nextAction','allKeys','footBrake','footGas'):
     if m[n] and m[n]['visible']: assert intersect(rear,m[n])<1,(prefix,'rear overlaps',n,rear,m[n])
   # A separate real fee prompt appears but cannot cover gear.
   p.evaluate("showViolationAlert('hit','碰撞维修',3000,'东岸街口',0,{severity:'major'});r36Hud.tick(state)")
   m=measure(p);check(m,'violationBanner');result[prefix+'-fee']=m
   p.screenshot(path=str(D/(prefix+'-fee.png')))
   tap(p,'nextAction');check_gear(p,-1);tap(p,'nextAction');check_gear(p,1)
   p.wait_for_timeout(1350);p.evaluate("r36Hud.tick(state)");assert not measure(p)['violationBanner']['visible']
   # During ongoing chase, search and even route completion keep R.
   p.evaluate("""()=>{trip.flags.r35Case.stage='search';state.r26Complete=true;updateHUD()}""")
   check_gear(p,1);tap(p,'nextAction');check_gear(p,-1);tap(p,'nextAction');check_gear(p,1)
   # Real wheel hold still routes to steering, not menu, and menu closes.
   cdp=p.context.new_cdp_session(p);r=p.locator('#rimPad').bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']/2
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':cx if w<h else cx+50,'y':cy+50 if w<h else cy}]})
   assert p.evaluate('touchDrive.wheel&&!document.getElementById("panel").open')
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert p.evaluate('!touchDrive.wheel')
   tap(p,'menu');assert p.evaluate("document.getElementById('panel').open")
   tap(p,'closeSettings');assert not p.evaluate("document.getElementById('panel').open")
   # Saved settlement and report views exclude developer metrics.
   report=p.evaluate("""()=>{trip.ended='行程中止';const e=document.createElement('div');e.innerHTML=r38EndingSummary(trip);return e.textContent}""")
   assert not any(v in report for v in ['最高压力','追逃等级','对抗阶段','追逐 28','脱离追逐','重点拦截','5级']),report
   assert '驾驶评分' in report and '费用' in report,report
   result[prefix+'-report']=report
  p.close()
  (D/'results-partial.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 result['errors']=errors
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 assert not errors,errors
 b.close();print('PASS',flush=True)
