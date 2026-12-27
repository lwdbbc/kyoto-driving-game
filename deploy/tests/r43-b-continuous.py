"""Drive both mainline rings with real rendered frames, densest around B.
Apple mobile UA/resolution exercises the mobile texture, shadow and mirror budget.
This is Chromium software rendering, NOT an iPhone Safari/OS memory test.
"""
import pathlib,json,os,time
from playwright.sync_api import sync_playwright, TimeoutError
out=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r43-b-proof'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=int(os.getenv("R43_DPR","1")),is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('crash',lambda:errs.append('page crash'))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8643/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.profileR43=()=>{let t=performance.now();render();let d=performance.now()-t;
   return {x:state.x,s:state.s,t:state.time,d,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures,tri:renderer.info.render.triangles,calls:renderer.info.render.calls,built:r37BShops.stats.built,heads:r37BJunction.stats.heads.length,context:!context.isContextLost(),budget:r43Budget.stats,textureBudget:startupR20.textureBudget,ready:r37BShops.ready,quality:qualityMode,ratio:renderer.getPixelRatio()};};}""")
 def enable(route=None):
  p.evaluate('toggleMenu(true)')
  if route:p.locator('#r31OutboundRoute').select_option(route)
  p.locator('#autoDriveR31').check();p.locator('#resume').click()
 def drive(label):
  result=[];shot=False;shotAttempts=0
  for i in range(500):
   r=p.evaluate("""()=>{let n=0,contacts=0,tooFast=0;while(r31Autopilot.enabled&&!trip.ended&&n<500){step(.05);n++;if(state.contact)contacts++;if(state.v*3.6>speedLimit(state)+.02)tooFast++;if(Math.hypot(state.x+700,state.s-270)<210&&n>=75)break;}
   const d=profileR43();return {...d,enabled:r31Autopilot.enabled,contacts,tooFast,errors:state.errors,infractions:trip.infractions,home:state.home,tour:r29Tour.get(),v:state.v};}""")
   result.append(r);assert r['context'] and not r['contacts'] and not r['tooFast'] and not r['errors'],r
   if i%8==0:print(label,i,'x',round(r['x'],1),'s',round(r['s'],1),'t',round(r['t'],1),'ms',round(r['d']),'geo',r['geo'],'tex',r['tex'],'shops',r['built'],'heads',r['heads'],'texture budget',r['textureBudget'],flush=True)
   # GPU readback in headless software rendering can time out without the
   # game context dying. Always persist actual route position before it;
   # do not discard or stop the driving result merely for a failed capture.
   nearB=abs(r['x']+700)<14 and abs(r['s']-270)<15 and r['ready']
   if i%4==0 or not r['enabled'] or nearB:(out/f'{label}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
   if not shot and shotAttempts<2 and nearB:
    shotAttempts+=1
    try:p.screenshot(path=str(out/f'{label}-B.png'),timeout=120000,scale='css');shot=True
    except TimeoutError:print(label,'B screenshot timeout; route still checked',r['x'],r['s'],flush=True)
   if not r['enabled']:break
  assert r['ready'] and r['built']==8 and r['heads']==4, r
  if not shot:print(label,'B screenshot missing',flush=True)
  p.screenshot(path=str(out/f'{label}-end.png'),timeout=120000,scale='css'); return r
 for route in os.getenv('R43_ROUTES','old,new').split(','):
  p.evaluate('reset(false)');enable(route)
  r=drive(route+'-out');assert not r['enabled'] and r['tour']['peak'] and not r['errors'] and not r['infractions'] and abs(r['v'])<.08,r
  p.keyboard.press('KeyV');p.keyboard.press('KeyR');p.keyboard.down('KeyW')
  parking=p.evaluate("""()=>{let contacts=0;for(let i=0;i<2200&&!state.reverseOK;i++){step(.05);if(state.contact)contacts++;}render();return {x:state.x,s:state.s,v:state.v,reverseOK:state.reverseOK,contacts,errors:state.errors}}""")
  p.keyboard.up('KeyW');assert parking['reverseOK'] and not parking['contacts'] and not parking['errors'],parking
  p.keyboard.press('KeyP');p.keyboard.press('KeyB');p.evaluate('advance(3.1)');p.keyboard.press('KeyB');p.keyboard.press('KeyP');enable()
  r=drive(route+'-back');assert not r['enabled'] and r['tour']['last']['full'] and r['tour']['circuits']==1 and abs(r['v'])<.08 and not r['infractions'] and not r['errors'],r
  print(route,'full loop',r['t'],r['budget'],'texture budget',r['textureBudget'],flush=True)
 assert not errs,errs;b.close()
