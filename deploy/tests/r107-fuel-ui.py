"""R107 software browser regression. Drive from origin to station continuously
with existing route guidance, then exercise real UI events in native & CSS
forced landscape. Not a physical iPhone test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import json,os
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':666,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 if 'compat' not in os.environ['KYOTO_TEST_URL']:
  p.locator('#help').evaluate('e=>e.click()');p.locator('#high').evaluate('e=>e.click()');p.locator('#closeSettings').evaluate('e=>e.click()')
 p.evaluate("()=>{reset(false);modeChoice='standard';start();r31Autopilot.setRoute('old');r31Autopilot.setEnabled(true);render()}")
 initial=p.evaluate('({fuel:trip.fuel,amount:trip.amount})');assert initial=={'fuel':30,'amount':10000},initial
 prep=p.evaluate("""()=>{let i=0,bad=0,contacts=0;for(;i<25000&&!trip.ended;i++){if(nearStop(state)?.id==='gas'&&canEnter(state,nearStop(state)))break;step(.04);bad+=+!roadFits(state);contacts+=+state.contact;}render();return {i,bad,contacts,x:state.x,s:state.s,t:trip.time,km:trip.km,rows:trip.infractions.length}}""")
 assert prep['i']<25000 and not prep['bad'] and not prep['contacts'] and not prep['rows'],prep;print('APPROACH',prep,flush=True)
 p.evaluate("r31Autopilot.requestParking(state)")
 parked=p.evaluate("""()=>{let i=0,bad=0,contacts=0;for(;i<4000&&!(state.gear===0&&abs(state.v)<.001&&inBay(state,spotBy('gas')));i++){step(.04);bad+=+!roadFits(state);contacts+=+state.contact;}for(let j=0;j<90;j++)step(.04);if(state.engine)chooseGear(state,'KeyI');render();return {i,bad,contacts,t:trip.time,km:trip.km,fuel:trip.fuel,cash:trip.amount,gear:state.gear,engine:state.engine,bay:inBay(state,spotBy('gas')),rows:trip.infractions.length}}""")
 assert parked['bay'] and not parked['engine'] and parked['gear']==0 and not parked['bad'] and not parked['contacts'] and not parked['rows'],parked
 print('PARKED',parked,flush=True)
 def tap(id):
  v=p.locator(id)
  hit=v.evaluate("""e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:!!document.elementFromPoint(x,y)&&e.contains(document.elementFromPoint(x,y)),hidden:e.hidden,disabled:e.disabled,w:r.width,h:r.height}}""")
  assert hit['hit'] and not hit['hidden'] and not hit['disabled'] and hit['w']>0 and hit['h']>0,(id,hit)
  # Hit-testing occurs against the real browser viewport, then actual
  # native tap; use mouse via touch when the click is already stable.
  p.touchscreen.tap(hit['x'],hit['y'])
 def layout():
  return p.evaluate("""()=>{const d=el('fuelBox'),r=d.getBoundingClientRect(),body=document.body.getBoundingClientRect(),f=document.documentElement.classList.contains('force-landscape');
  const btns=[...d.querySelectorAll('button:not([hidden]),input:not([hidden])')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return{id:e.id||e.dataset.f,hit:e.contains(document.elementFromPoint(x,y)),rect:[r.left,r.top,r.right,r.bottom],disabled:e.disabled}});
  const cs=getComputedStyle(d);
  return {open:d.open,photo:!el('fuelPhotos').hidden,bodyTransform:getComputedStyle(document.body).transform,transform:cs.transform,forced:f,bounds:[r.left,r.top,r.right,r.bottom],body:[body.left,body.top,body.right,body.bottom],view:[innerWidth,innerHeight],logical:kyotoLogicalSize(),scroll:[d.clientHeight,d.scrollHeight],btns,paused,ratio:typeof renderer.getPixelRatio==='function'?renderer.getPixelRatio():null}}""")
 def checkLayout(force):
  q=layout();assert q['open'] and q['photo'] and q['forced']==force and q['transform']=='none' and not q['paused'],q
  assert all(x['hit'] for x in q['btns'] if not x['disabled']),q
  l,t,r,b=q['bounds'];w,h=q['view'];assert l>=-4 and t>=-4 and r<=w+4 and b<=h+4,q
  assert q['scroll'][1]<=q['scroll'][0]+2,q
  print('LAYOUT',q,flush=True);return q
 def shot(name,rotate=False):
  if os.getenv('KYOTO_SHOTS')!='1':return
  p.screenshot(path=str(D/(name+'.png')),scale='css',timeout=120000)
  if rotate:
   Image.open(D/(name+'.png')).rotate(90,expand=True).save(D/(name+'-upright.png'))
 def photo():
  tap('#fuelPhotos')
  p.wait_for_function("showingTour&&el('goImage').naturalWidth>0",timeout=60000)
  val=p.evaluate("()=>({visible:!el('getOutAlbum').hidden,source:el('goImage').getAttribute('src'),width:el('goImage').naturalWidth,gas:el('goSpot').textContent,room:!!r106Hideout.active(),ended:trip.ended,cash:trip.amount,time:trip.time})")
  assert val['visible'] and val['width']>0 and '东山给油所' in val['gas'] and not val['room'] and not val['ended'],val
  return val
 def closephoto():
  p.evaluate("el('goBack').click()")
  p.wait_for_function("!showingTour&&!window.kyotoAlbumBackPending",timeout=20000)
  p.evaluate('render()')
 # Existing pump entry; all six purchase options and photos must fit.
 p.evaluate("fuelPanel();render()")
 native=checkLayout(False);shot('native-pump')
 tap('#fuelCustomToggle');assert p.evaluate("!el('fuelChoices').querySelector('.r107-custom').hidden");tap('#fuelCustomToggle');assert p.evaluate("el('fuelChoices').querySelector('.r107-custom').hidden")
 a=photo();shot('native-photo');closephoto()
 p.evaluate('fuelPanel();render()')
 # Change orientation like an iPhone held vertically; use actual force
 # landscape control, no direct body class/transform assignment.
 p.set_viewport_size({'width':402,'height':666})
 p.wait_for_timeout(250)
 p.evaluate("()=>{kyotoSyncViewport();resize();render()}")
 p.evaluate("el('portraitLandBtn').click()")
 p.wait_for_function("document.documentElement.classList.contains('force-landscape')",timeout=10000)
 p.evaluate('render()')
 forced=checkLayout(True);shot('forced-pump',True)
 bphoto=photo();shot('forced-photo',True);closephoto()
 # Reopening via original parking button after album and automatic guidance.
 p.evaluate('render()')
 assert p.evaluate("!el('getOut').hidden")
 p.evaluate("fuelPanel();render()")
 p.set_viewport_size({'width':360,'height':500});p.wait_for_timeout(150)
 p.evaluate("()=>{kyotoSyncViewport();resize();render()}")
 short=checkLayout(True);shot('forced-short-pump',True)
 # Exact metered sale with no modal pause after layout resize.
 before=p.evaluate("({fuel:trip.fuel,cash:trip.amount,t:trip.time})")
 tap('#fuelChoices [data-f="5"]');p.evaluate("()=>{for(let i=0;i<100&&r104Pump;i++)step(.025);render()}")
 mid=p.evaluate("({fuel:trip.fuel,cash:trip.amount,t:trip.time,paused,pump:!!r104Pump,disabled:el('fuelPhotos').disabled})")
 assert mid['pump'] and mid['disabled'] and not mid['paused'] and mid['t']>before['t'],mid
 shot('forced-pumping',True)
 p.evaluate("()=>{for(let i=0;i<170&&r104Pump;i++)step(.025);render()}")
 after=p.evaluate("({fuel:trip.fuel,cash:trip.amount,t:trip.time,paused,pump:!!r104Pump,photo:!el('fuelPhotos').hidden,disabled:el('fuelPhotos').disabled,ledger:trip.ledger})")
 assert abs(after['fuel']-before['fuel']-5)<1e-6 and before['cash']-after['cash']==900 and not after['paused'] and not after['pump'] and after['photo'] and not after['disabled'],after
 tap('#fuelBack');p.evaluate('render()')
 # Ordinary gas rest room also opens original photo viewer and returns
 # to the same physical bay. No hidden-scene or police flow is paused.
 tap('#r106HideEntrance');p.evaluate('render()')
 assert p.evaluate("r106Hideout.active()?.phase==='visit'&&el('r106RoomWalk').textContent==='看实景照片'")
 tap('#r106RoomWalk');p.wait_for_function("showingTour&&el('goImage').naturalWidth>0",timeout=60000)
 room=p.evaluate("({site:el('goSpot').textContent,room:!!r106Hideout.active(),cash:trip.amount,rows:trip.infractions.length,visible:!el('getOutAlbum').hidden})")
 assert '东山给油所' in room['site'] and not room['room'] and room['visible'] and not room['rows'],room
 closephoto()
 assert not errs,errs
 (D/'fuel-ui.json').write_text(json.dumps(dict(initial=initial,prep=prep,parked=parked,native=native,forced=forced,short=short,nativePhoto=a,forcedPhoto=bphoto,before=before,mid=mid,after=after,roomPhoto=room,errors=errs),ensure_ascii=False,indent=2))
 print('PASS',mid,after,room,flush=True)
 b.close()
