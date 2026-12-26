import pathlib,json,os
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r33-auto-proof'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True);errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8538/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print('ready',flush=True)
 def render():p.evaluate('render()')
 def view():
  return p.evaluate("""()=>({time:state.time,x:state.x,s:state.s,a:state.a,v:state.v,enabled:r31Autopilot.enabled,assisted,home:state.home,gear:state.gear,hand:state.hand,paused,menu:document.getElementById('panel').open,tour:r29Tour.get(),info:r31Autopilot.view(state),top:document.querySelector('#assistBtn span').textContent,infractions:trip.infractions,errors:state.errors})""")
 def shot(name):
  render()
  visual=p.evaluate('''()=>{let b=document.getElementById('autoTourAction'),c=getComputedStyle(b),r=b.getBoundingClientRect(),w=document.getElementById('rimPad').getBoundingClientRect(),g=document.getElementById('footGas').getBoundingClientRect();return {background:c.backgroundColor,color:c.color,disabled:b.disabled,button:[r.x,r.y,r.width,r.height],wheel:[w.x,w.y,w.width,w.height],gas:[g.x,g.y,g.width,g.height],overflowX:document.documentElement.scrollWidth>innerWidth};}''')
  assert not visual['overflowX'],visual
  # R36 deliberately made the button translucent; retain contrast and tap size.
  if not visual['disabled']:assert visual['background'] in ('rgb(255, 226, 165)','rgba(230, 195, 121, 0.72)') and visual['color']=='rgb(18, 59, 48)' and visual['button'][3]>=40,visual
  p.screenshot(path=str(out/(name+'.png')));print(name,view(),'visual',visual,flush=True)
 def autoMenu(route=None,fromCard=True):
  if fromCard:p.locator('#autoTourAction').tap()
  else:p.evaluate('toggleMenu(true)')
  assert p.evaluate('paused && document.getElementById("panel").open')
  if route:p.locator('#r31OutboundRoute').select_option(route)
  p.locator('#autoDriveR31').check();p.locator('#resume').click()
  assert p.evaluate('r31Autopilot.enabled && !paused')
 def drive(n=1200,untilRed=False):
  return p.evaluate("""([n,untilRed])=>{let c=0,o=0,top20=0,top40=0;for(let i=0;i<n&&r31Autopilot.enabled&&!trip.ended;i++){step(.05);if(state.contact)c++;let l=speedLimit(state),v=state.v*3.6;if(v>l+.02)o++;if(l===20)top20=max(v,top20);if(l===40)top40=max(v,top40);if(untilRed&&state.s>195&&state.s<217&&abs(state.x)<5&&signalState.phase!==0&&state.v<.12)break;}
  return {contact:c,over:o,top20,top40,v:state.v,x:state.x,s:state.s,time:state.time,enabled:r31Autopilot.enabled,err:state.errors,tour:r29Tour.get(),infractions:trip.infractions};}""",[n,untilRed])
 result={}
 for route in ['old','new']:
  p.evaluate('reset(false);render()')
  autoMenu(route)
  shot(route+'-running')
  actual=drive(1500,True);assert not actual['contact'] and not actual['over'],actual
  shot(route+'-red')
  assert actual['v']<.12 and actual['s']>195 and actual['s']<217,actual
  # Only intentional tap pauses game, without implicitly disabling mode.
  p.locator('#autoTourAction').tap();before=view();p.evaluate('advance(.5)');after=view()
  assert before['paused'] and before['enabled'] and before['time']==after['time'] and after['menu']
  p.screenshot(path=str(out/(route+'-pause-menu.png')));p.locator('#resume').click()
  render();assert p.evaluate('r31Autopilot.enabled && !paused')
  # Explicit existing top indicator exits full to manual, no silent half.
  p.locator('#assistBtn').tap();render();assert p.evaluate('!r31Autopilot.enabled && !assisted && !state.home && !paused')
  shot(route+'-manual')
  p.locator('#autoTourAction').tap();assert p.evaluate('r31Autopilot.enabled && !paused')
  data=[actual]
  for i in range(15):
   q=drive();data.append(q);print(route,'out',i,q['time'],q['x'],q['s'],q['contact'],q['over'],flush=True);assert not q['contact'] and not q['over'] and not q['err'] and not q['infractions'],q
   if not q['enabled']:break
  assert q['tour']['peak'] and not q['enabled'] and abs(q['v'])<.08,q
  shot(route+'-C')
  assert p.locator('#autoTourAction').inner_text()=='倒车辅助'
  p.locator('#autoTourAction').tap();assert p.evaluate('assisted && !r31Autopilot.enabled && state.gear===1')
  p.keyboard.press('KeyR');p.keyboard.down('KeyW')
  parking=p.evaluate("""()=>{let c=0;for(let i=0;i<2200&&!state.reverseOK;i++){step(.05);if(state.contact)c++;}return {x:state.x,s:state.s,a:state.a,v:state.v,reverseOK:state.reverseOK,contacts:c,report:parkStatus(state),errors:state.errors}}""")
  p.keyboard.up('KeyW');assert parking['reverseOK'] and not parking['contacts'] and not parking['errors'],parking
  shot(route+'-parked')
  p.keyboard.press('KeyP');p.keyboard.press('KeyB');p.evaluate('advance(3.1)');shot(route+'-parked-PB')
  p.keyboard.press('KeyB');p.keyboard.press('KeyP');shot(route+'-return-ready')
  assert p.locator('#autoTourAction').inner_text()=='自动返程'
  p.locator('#autoTourAction').tap();assert p.evaluate('r31Autopilot.enabled && state.home && !paused')
  shot(route+'-return')
  back=[]
  for i in range(15):
   q=drive();back.append(q);print(route,'back',i,q['time'],q['x'],q['s'],q['contact'],q['over'],flush=True);assert not q['contact'] and not q['over'] and not q['err'] and not q['infractions'],q
   if not q['enabled']:break
  assert not q['enabled'] and q['tour']['last']['full'] and q['tour']['circuits']==1 and abs(q['v'])<.08,q
  shot(route+'-arrival')
  # South-facing actual final location cannot be made to drive north by auto.
  p.evaluate('toggleMenu(true)');p.locator('#autoDriveR31').click();assert p.evaluate('!r31Autopilot.enabled && !state.home');p.locator('#resume').click()
  # Isolated readiness fixture from the completed ledger: user has aligned
  # vehicle with northbound approach. Not presented as an actual driven U-turn.
  p.evaluate("""()=>{Object.assign(state,{x:-2,s:25,a:0,v:0,gear:1,hand:false,engine:true,entry:'',leaving:false,parkAssist:false});positionCar(player,state.x,state.s,state.a);render();}""")
  assert p.locator('#autoTourAction').inner_text()=='下一圈'
  autoMenu(route)
  r=drive(1200)
  assert r['tour']['circuits']==1 and not r['tour']['arrived'] and not r['tour']['peak'],r
  result[route]={'out':data,'parking':parking,'back':back,'newCircuit':r}
  (out/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 print('page errors',errs,flush=True);assert not errs;b.close()
