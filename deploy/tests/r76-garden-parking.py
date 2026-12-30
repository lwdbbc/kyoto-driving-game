"""Phone-sized Chromium: actual rolling garden entrance, one parking HUD action,
optional album return and resumed touring. Not an iPhone Safari result."""
import json, os, pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 def screenshot(file):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':q.screenshot(path=str(D/(file+'.png')),timeout=120000)
 def buttons():
  return q.evaluate("""()=>{const visible=o=>!o.hidden&&o.getClientRects().length&&getComputedStyle(o).visibility!=='hidden';
   return {getOut:[...document.querySelectorAll('button')].filter(x=>visible(x)&&x.innerText.trim().startsWith('下车')).map(x=>x.id),
   departure:[...document.querySelectorAll('button[data-code=Y]')].filter(visible).map(x=>x.id),
   settings:visible(document.getElementById('autoTourR33')),context:visible(document.getElementById('contextAction')),guide:document.getElementById('sideStop').innerText,
   reverse:visible(document.getElementById('nextAction'))}}""")
 # Start well ahead of the valid G curve, then drive with real pedals/steering.
 prep=q.evaluate("""()=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;start();let d=397;Object.assign(state,{x:-d,s:lineS(d),a:bearing(d),v:6,time:12,clock:35,go:true,turn:true});syncModels(0);const en=r31Autopilot.setEnabled(true);render();return {enabled:en,can:canEnter(state,nearStop(state)),spot:nearStop(state)?.id,hint:document.getElementById('sideStop').textContent}}""")
 print('PRESELECT',prep,flush=True);assert prep['enabled'] and not prep['can'] and '预选停车' in prep['hint'] and '青枫庭院' in prep['hint'],prep
 # A single actual touch action toggles reservation off then on; it does
 # not stop or reposition the car before reaching its legitimate curve.
 q.locator('#contextAction[data-code=G]').tap();q.evaluate('render()');assert q.evaluate("r31Autopilot.parkingTarget==='garden'&&!state.entry")
 q.locator('#contextAction[data-code=G]').tap();q.evaluate('render()');assert q.evaluate("!r31Autopilot.parkingTarget&&!state.entry")
 q.locator('#contextAction[data-code=G]').tap();q.evaluate('render()');assert q.evaluate("r31Autopilot.parkingTarget==='garden'&&!state.entry")
 screenshot('01-garden-selected')
 parked=q.evaluate("""()=>{let contacts=0,off=0,entryAt=null;const b=spotBy('garden');for(let i=0;i<3000;i++){step(.04);contacts+=+state.contact;off+=+!roadFits(state);if(state.entry==='garden'&&entryAt===null)entryAt=-state.x;if(tourR17.legal(b))break;}render();return {entryAt,x:state.x,s:state.s,v:state.v,gear:state.gear,hand:state.hand,stop:state.stopTime,contacts,off,legal:tourR17.legal(b),infractions:trip.infractions,ledger:trip.ledger,enabled:r31Autopilot.enabled}}""")
 print('PARKED',parked,flush=True);assert parked['entryAt'] is not None and parked['legal'] and not parked['contacts'] and not parked['off'] and not parked['infractions'] and len(parked['ledger'])==1,parked
 q.wait_for_function("!document.getElementById('getOut').hidden",timeout=15000)
 parkedUI=buttons();print('PARKED_UI',parkedUI,flush=True);assert parkedUI['getOut']==['getOut'] and parkedUI['departure']==['contextAction'] and not parkedUI['settings'] and parkedUI['context'] and parkedUI['reverse'],parkedUI
 screenshot('02-garden-parked')
 q.locator('#getOut').tap()
 q.wait_for_function("showingTour && document.getElementById('goImage').naturalWidth>0",timeout=25000)
 assert q.evaluate("document.querySelectorAll('#getOut').length===1&&document.querySelectorAll('#goBack').length===1")
 screenshot('03-garden-album')
 q.locator('#goBack').tap();q.wait_for_function("!showingTour&&document.getElementById('getOut').hidden&&!history.state?.kyotoAlbum&&!window.kyotoAlbumBackPending",timeout=15000)
 q.evaluate('render()');assert q.evaluate("!el('notice').textContent.includes('已拦截边缘误触返回')")
 returnedUI=buttons();print('RETURNED_UI',returnedUI,flush=True);assert not returnedUI['getOut'] and returnedUI['departure']==['contextAction'] and not returnedUI['settings'] and returnedUI['context']
 q.locator('#contextAction[data-code=Y]').tap()
 q.evaluate('render()')
 departUI=buttons();print('STARTED_UI',departUI,flush=True);assert not departUI['getOut'] and not departUI['departure'] and not departUI['settings'] and not departUI['context'] and departUI['reverse']
 screenshot('04-garden-restart')
 end=q.evaluate("""()=>{let contacts=0,off=0;for(let i=0;i<4200&&state.entry;i++){step(.04);contacts+=+state.contact;off+=+!roadFits(state);}render();return {entry:state.entry,v:state.v,x:state.x,s:state.s,contacts,off,enabled:r31Autopilot.enabled,visited:trip.visited,photo:showingTour,infractions:trip.infractions,ledger:trip.ledger}}""")
 print('DEPARTED',end,flush=True);assert not end['entry'] and not end['contacts'] and not end['off'] and end['enabled'] and 'garden' in end['visited'] and not end['photo'] and not end['infractions'] and len(end['ledger'])==1,end
 afterUI=buttons();assert afterUI['settings'] and not afterUI['getOut'] and not afterUI['departure'] and afterUI['reverse'];screenshot('05-garden-resumed')
 assert not errors,errors
 (D/'results.json').write_text(json.dumps({'prep':prep,'parked':parked,'parkedUI':parkedUI,'returnedUI':returnedUI,'departUI':departUI,'end':end,'afterUI':afterUI,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
