"""R36 HUD: actual game entry + real rule call, wall/game expiry, responsive layout."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r36-hud-proof'));D.mkdir(parents=True,exist_ok=True)
URL=os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8536/#capture')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 errors=[];res={}
 def page(w,h):
  p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(URL,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
  return p
 def setup(p):
  p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-2,s:62,a:0,v:0,clock:29,turn:true});positionCar(player,state.x,state.s,state.a);syncModels(0);render();}""")
 def geometry(p):
  return p.evaluate("""()=>Object.fromEntries(['guide','autoTourR33','spotBar','meter','rimPad','rim','pedalPair','driverBar','menu','notice','sideStop','view','forceLandscapeExit'].map(id=>{let e=document.getElementById(id),r=e.getBoundingClientRect();return [id,[r.x,r.y,r.width,r.height,getComputedStyle(e).backgroundColor]]}))""")
 def visible(p,id):
  return p.evaluate("""id=>{let e=document.getElementById(id),s=getComputedStyle(e),r=e.getBoundingClientRect();return {pulse:e.dataset.r36Pulse||'',visible:!e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.01,opacity:s.opacity,rect:[r.x,r.y,r.width,r.height],text:e.textContent}}""",id)
 p=page(852,393);setup(p);p.screenshot(path=str(D/'after.png'));res['landscape']=geometry(p)
 # Trigger an actual speed warning, without an expensive extra WebGL render
 # that could consume the full short toast deadline on software emulation.
 p.evaluate("""()=>{state.v=45/3.6;updateHUD();let prev={x:state.x,s:state.s,v:state.v};ruleStep(state,.05,prev);r36Hud.tick(state)}""")
 p.wait_for_timeout(180)
 a=visible(p,'notice');print('warning live',a,flush=True);assert a['visible'] and a['pulse']=='live' and abs(a['rect'][0]+a['rect'][2]/2-426)<6,a
 # Screenshot only the edge notification as supplemental proof; full
 # screenshot taken immediately before the trigger above uses same view.
 p.screenshot(path=str(D/'warning.png'),animations='disabled')
 p.wait_for_timeout(3300);c=visible(p,'notice');print('warning wall expiry',c,flush=True);assert not c['visible'] and c['pulse']=='off',c
 p.screenshot(path=str(D/'warning-gone.png'),animations='disabled')
 res['warning']=[a,c]
 # Game-time expiry independent of the wall clock; continued overspeed
 # cannot recreate a toast. Exercise same rule path and continued condition.
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-2,s:62,a:0,v:45/3.6,clock:29});let prev={x:state.x,s:state.s,v:state.v};ruleStep(state,.05,prev);r36Hud.tick(state);}""")
 p.wait_for_timeout(180);a=visible(p,'notice');assert a['visible'],a
 p.evaluate("""()=>{let prev={x:state.x,s:state.s,v:state.v};for(let i=0;i<80;i++){state.time+=.05;trip.time+=.05;ruleStep(state,.05,prev);r36Hud.tick(state)}}""")
 c=visible(p,'notice');print('warning game expiry',c,flush=True);assert not c['visible'],c;res['game_expire']=[a,c]
 # Fine uses the real offense path. Sustained 48 km/h creates one
 # deduction and its banner vanishes under game time while still speeding.
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-2,s:62,a:0,v:48/3.6,clock:29});updateHUD();let prev={x:state.x,s:state.s,v:state.v};for(let i=0;i<40;i++){state.time+=.05;trip.time+=.05;ruleStep(state,.05,prev);r36Hud.tick(state)}}""")
 p.wait_for_timeout(250);a=visible(p,'violationBanner');assert a['visible'] and abs(a['rect'][0]+a['rect'][2]/2-426)<6,a
 p.screenshot(path=str(D/'fine.png'),animations='disabled')
 p.evaluate("""()=>{let prev={x:state.x,s:state.s,v:state.v};for(let i=0;i<80;i++){state.time+=.05;trip.time+=.05;ruleStep(state,.05,prev);r36Hud.tick(state)}}""")
 c=visible(p,'violationBanner');assert not c['visible'] and p.evaluate('trip.infractions.length')==1,c;res['fine']=[a,c]
 # Actual wrong direction with sustained rule checks dispatches police.
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:2,s:62,a:0,v:6,clock:29});updateHUD();let prev={x:state.x,s:state.s,v:state.v};for(let i=0;i<100&&!trip.flags.r35Case;i++){state.time+=.05;trip.time+=.05;state.s+=.3;ruleStep(state,.05,prev);r36Hud.tick(state)}}""")
 p.wait_for_timeout(180);a=visible(p,'impoundBanner');assert a['visible'] and a['pulse']=='live',a
 p.screenshot(path=str(D/'police-alert.png'),animations='disabled')
 p.wait_for_timeout(3300);c=visible(p,'impoundBanner');assert c['visible'] and c['pulse']=='icon' and c['rect'][2]<=110 and c['rect'][3]<=32,c
 p.screenshot(path=str(D/'police-icon.png'),animations='disabled');res['police']=[a,c];p.close()
 # Compact real landscape and forced portrait.
 for w,h in [(667,375),(393,852)]:
  q=page(w,h)
  if w<h:
   r=q.locator('#forceLandscape').bounding_box();q.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);q.wait_for_function("document.documentElement.classList.contains('force-landscape')")
  setup(q);g=geometry(q)
  for id in ['guide','autoTourR33','meter','rim','pedalPair','menu']:
   x,y,a,z,_=g[id];assert x>=-4 and y>=-4 and x+a<=w+4 and y+z<=h+4,(w,h,id,g[id])
  if w<h:
   x,y,a,z,_=g['spotBar'];u,v,c,d,_=g['forceLandscapeExit'];assert x+a<=u or u+c<=x or y+z<=v or v+d<=y,(g['spotBar'],g['forceLandscapeExit'])
  q.screenshot(path=str(D/f'{w}x{h}.png'));res[f'{w}x{h}']=g
  r=q.locator('#menu').bounding_box();q.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);assert q.evaluate("document.getElementById('panel').open")
  r=q.locator('#closeSettings').bounding_box();q.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);assert not q.evaluate("document.getElementById('panel').open");q.close()
 res['errors']=errors;print('RESULT',json.dumps(res,ensure_ascii=False),flush=True)
 (D/'hud-results.json').write_text(json.dumps(res,ensure_ascii=False,indent=2));assert not errors;b.close()
