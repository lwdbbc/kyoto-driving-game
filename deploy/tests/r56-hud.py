"""R56 alert footprint and response in the real entry page, including real
pursuit rendering started at a controlled pose. The collision outcome is
not tested here; mobile Chromium, not real iPhone/Safari.
Run R55 through the same fixture with KYOTO_HUD_BASELINE=1 for comparison."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
URL=os.environ['KYOTO_TEST_URL'];baseline=os.getenv('KYOTO_HUD_BASELINE')=='1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 errors=[];result={}
 def measure(p):
  return p.evaluate("""()=>{const body=document.body.getBoundingClientRect(),rot=document.documentElement.classList.contains('force-landscape'),W=document.body.clientWidth,H=document.body.clientHeight;
   const g=id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),s=getComputedStyle(e);return {rect:rot?[r.top-body.top,body.right-r.right,r.height,r.width]:[r.left-body.left,r.top-body.top,r.width,r.height],visible:!e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.01,pointer:s.pointerEvents,background:s.backgroundColor,text:e.textContent,font:s.fontSize,pulse:e.dataset.r36Pulse||''}}
   return {W,H,rot,...Object.fromEntries(['notice','violationBanner','impoundBanner','r47Contest','r40-rear-preview','rimPad','pedalPair','menu','r47ContestLabel','r47ContestDetail','r53HeatLabel','r47ContestAction'].map(id=>[id,g(id)]))}
  }""")
 def intersect(a,b):
  x,y,w,h=a['rect'];X,Y,W,H=b['rect'];return max(0,min(x+w,X+W)-max(x,X))*max(0,min(y+h,Y+H)-max(y,Y))
 def check(m,id):
  a=m[id];x,y,w,h=a['rect'];W=m['W'];H=m['H']
  assert a['visible'] and a['pointer']=='none' and abs(x+w/2-W/2)<8,(id,m)
  if not baseline:
   assert y<H*.43 and y+h<=H*.47 and w<=min(260,W*.36)+2 and h<=49,(id,m)
   for n in ('rimPad','pedalPair','menu','r47Contest','r40-rear-preview'):
    if m[n]['visible']:assert intersect(a,m[n])<1,(id,n,m)
 def setup(p):
  p.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;Object.assign(state,{x:-2,s:62,a:0,v:0,clock:29,turn:true});positionCar(player,state.x,state.s,state.a);syncModels(0);render()}""")
 viewports=[tuple(map(int,v.split('x'))) for v in os.getenv('KYOTO_HUD_VIEWPORTS','852x393' if baseline else '852x393,667x375,393x852').split(',')]
 for w,h in viewports:
  p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(URL,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  if w<h:
   r=p.locator('#forceLandscape').bounding_box();p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);p.wait_for_function("document.documentElement.classList.contains('force-landscape')")
  setup(p)
  prefix=f'{w}x{h}'
  p.evaluate("""()=>{state.v=45/3.6;updateHUD();ruleStep(state,.05,{x:state.x,s:state.s,v:state.v});r36Hud.tick(state)}""")
  m=measure(p);check(m,'notice');result[prefix+'-speed']=m
  if w==852:p.screenshot(path=str(D/(prefix+'-speed.png')))
  p.evaluate("""()=>{state.v=0;offense('red','闯红灯',PRICES.penalties.red);r36Hud.tick(state)}""")
  m=measure(p);check(m,'violationBanner');result[prefix+'-fine']=m
  if w==852:p.screenshot(path=str(D/(prefix+'-fine.png')))
  p.wait_for_timeout(3000 if baseline else 1900)
  p.wait_for_function("()=>{r36Hud.tick(state);return document.getElementById('violationBanner').hidden}",timeout=8000)
  assert not measure(p)['violationBanner']['visible']
  # Controlled start at the same pose, but actual pursuit initialization, scene
  # models, posterior mirror and stage presentation run through the game.
  setup(p)
  p.evaluate("""()=>{r35Enforcement.parkingPursuit(state);r35Enforcement.policeStep(state,.05);syncModels(0);frames+=((24-frames%24)%24);render()}""")
  p.evaluate("""()=>{const c=trip.flags.r35Case;trip.flags.r38Pursuit.level=5;c.round=2;c.stage='escort';c.severe=true;c.contest.moving=26;c.contest.pressure=0;r35Enforcement.policeStep(state,.001);r36Hud.police('r56-display-test',true);r36Hud.tick(state)}""")
  m=measure(p);check(m,'impoundBanner');result[prefix+'-pursuit']=m
  print('PURSUIT',prefix,{k:m[k] for k in ('impoundBanner','r47Contest','r40-rear-preview')},flush=True)
  assert m['r47Contest']['visible'] and m['r47Contest']['pointer']=='none' and not m['r47ContestAction']['visible'],m
  if not baseline:
   assert m['r47Contest']['rect'][3]<=35 and m['r47Contest']['rect'][2]<=m['W']*.35+2,m
   for id in ('rimPad','pedalPair','menu','r40-rear-preview'):
    if m[id]['visible']:assert intersect(m['r47Contest'],m[id])<1,(id,m)
  p.screenshot(path=str(D/(prefix+'-pursuit.png')))
  p.wait_for_timeout(3000 if baseline else 1900)
  p.wait_for_function("()=>{r36Hud.tick(state);return document.getElementById('impoundBanner').dataset.r36Pulse==='icon'}",timeout=8000)
  m=measure(p);assert m['r47Contest']['visible'] and not m['impoundBanner']['visible'],m
  p.screenshot(path=str(D/(prefix+'-persistent.png')))
  # Real touch event and menu tap, while pursuit strip stays visible: never
  # route touches to an alert or produce a menu misfire.
  cdp=p.context.new_cdp_session(p);r=p.locator('#rimPad').bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']/2
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]})
  cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':cx if w<h else cx+50,'y':cy+50 if w<h else cy}]})
  assert p.evaluate('touchDrive.wheel&&!document.getElementById("panel").open')
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  assert p.evaluate('!touchDrive.wheel')
  r=p.locator('#menu').bounding_box();p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);assert p.evaluate('document.getElementById("panel").open')
  r=p.locator('#closeSettings').bounding_box();p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);assert not p.evaluate('document.getElementById("panel").open')
  p.close()
  (D/'results-partial.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 result['errors']=errors
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 assert not errors,errors
 b.close();print('PASS',flush=True)
