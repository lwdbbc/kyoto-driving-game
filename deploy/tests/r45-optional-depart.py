import pathlib,json,os
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv("KYOTO_PROOF_DIR","r31-auto-proof"));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':900,'height':430},device_scale_factor=1,has_touch=True,is_mobile=True); errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8535/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 def enable(route=None):
  p.evaluate('toggleMenu(true)')
  if route:p.locator('#r31OutboundRoute').select_option(route)
  p.locator('#autoDriveR31').check();p.locator('#resume').click()
 def tick(n=1200):
  return p.evaluate("""n=>{let contacts=0,tooFast=0,twenty=0,top20=0,top40=0,bWait=0,aWait=0;for(let i=0;i<n&&r31Autopilot.enabled&&!trip.ended;i++){step(.05);if(state.contact)contacts++;let l=speedLimit(state),v=state.v*3.6;if(v>l+.02)tooFast++;if(l===20){twenty++;top20=Math.max(top20,v);}if(l===40)top40=Math.max(top40,v);if(v<.3&&loopR26.waitB(state))bWait++;if(v<.3&&(signalState.phase!==0)&&state.s>185&&state.s<220&&abs(state.x)<5)aWait++;}return {time:state.time,x:state.x,s:state.s,a:state.a,v:state.v,enabled:r31Autopilot.enabled,status:r31Autopilot.status,contacts,tooFast,twenty,top20,top40,bWait,aWait,errors:state.errors,home:state.home,tour:r29Tour.get(),infractions:trip.infractions,traffic:loopR26.trafficCars().map(c=>({x:c.x,s:c.s,phase:c.phase,v:c.v}))};}""",n)
 def drive(label):
  result=[]
  for i in range(16):
   r=tick();result.append(r); assert not r['contacts'] and not r['tooFast'], r; print(label,i,'x',round(r['x'],2),'s',round(r['s'],2),'time',round(r['time'],2),'v',round(r['v'],2),'contacts',r['contacts'],'errors',r['errors'],'infractions',len(r['infractions']),'wait A/B',r['aWait'],r['bWait'],'20/40',round(r['top20'],3),round(r['top40'],3),'traffic',r['traffic'],flush=True)
   (out/f'{label}-continuous.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
   if not r['enabled'] or r['errors']:break
  p.evaluate('render()');p.screenshot(path=str(out/f'{label}-continuous.png'))
  return r
 for route in ['old','new']:
  p.evaluate('reset(false)');enable(route)
  r=drive(route+'-out')
  assert not r['enabled'] and r['tour']['peak'] and not r['errors'] and not r['infractions'] and abs(r['v'])<.08, r
  p.keyboard.press('KeyV');p.keyboard.press('KeyR');p.keyboard.down('KeyW')
  parking=p.evaluate("""()=>{let contacts=0;for(let i=0;i<2200&&!state.reverseOK;i++){step(.05);if(state.contact)contacts++;}return {x:state.x,s:state.s,a:state.a,v:state.v,reverseOK:state.reverseOK,contacts,report:parkStatus(state),errors:state.errors}}""")
  p.keyboard.up('KeyW');print(route,'park',parking,flush=True)
  assert parking['reverseOK'] and not parking['contacts'] and not parking['errors'], parking
  p.keyboard.press('KeyP');p.keyboard.press('KeyB');p.evaluate('advance(3.1);render()')
  p.wait_for_function("!document.getElementById('getOut').hidden",timeout=15000)
  info=p.evaluate("""()=>({legal:tourR17.legal(spotBy('peak')),getOut:[...document.querySelectorAll('button')].filter(x=>x.getClientRects().length&&x.innerText.trim().startsWith('下车')).map(x=>x.id),depart:document.querySelector('#sideStop').innerText,photo:showingTour,visited:trip.visited.length})""")
  print('PARK_UI',info,flush=True);assert info['legal'] and info['getOut']==['getOut'] and '重新启动离场' in info['depart'] and not info['photo'],info
  p.screenshot(path=str(out/f'{route}-park-choice.png'),timeout=120000)
  p.locator('#contextAction[data-code=Y]').click();print('DEPART_UI',p.evaluate("({enabled:r31Autopilot.enabled,home:state.home,engine:state.engine,hand:state.hand,gear:state.gear,photo:showingTour,status:r31Autopilot.status,notice:document.getElementById('notice').textContent})"),flush=True);assert p.evaluate('r31Autopilot.enabled&&state.home&&state.engine&&!state.hand&&state.gear===1&&!showingTour')
  p.evaluate('render()');p.screenshot(path=str(out/f'{route}-departure.png'),timeout=120000)
  r=drive(route+'-back');print(route,'final',r,flush=True);assert not r['enabled'] and r['tour']['last']['full'] and r['tour']['circuits']==1 and abs(r['v'])<.08 and not r['infractions'] and not r['errors'],r
 print('errors',errs,flush=True);assert not errs;b.close()
