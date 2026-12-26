import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('KYOTO_PROOF_DIR','r31-auto-ui'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8535/#capture'),wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 def enable(route='new'):
  q.evaluate('reset(false);toggleMenu(true)')
  q.locator('#r31OutboundRoute').select_option(route);q.locator('#autoDriveR31').check()
  q.screenshot(path=str(out/'auto-menu.png'));q.locator('#resume').click()
 def run(cond,n=9000):
  r=q.evaluate("""([expr,n])=>{let test=new Function('return '+expr),i,contacts=0,over=0;for(i=0;i<n&&r31Autopilot.enabled&&!test();i++){step(.04);if(state.contact)contacts++;if(abs(state.v)*3.6>speedLimit(state)+.05)over++;}syncModels(0);for(let i=0;i<5;i++)render();return {ok:test(),x:state.x,s:state.s,v:state.v,time:state.time,contacts,over,status:r31Autopilot.status,infractions:trip.infractions,auto:r31Autopilot.enabled,bus:r31Stops.stats}}""",[cond,n])
  print(r,flush=True);assert r['ok'] and not r['contacts'] and not r['over'] and not r['infractions'];return r
 enable()
 run("state.s>185&&state.s<219&&state.v<.12&&signalState.phase!==0")
 q.screenshot(path=str(out/'A-red-auto.png'))
 run("state.x<-125&&state.x>-165&&r28Speed.cap(state)<5.6&&state.v>3")
 q.screenshot(path=str(out/'commercial-auto.png'))
 run("loopR26.waitB(state)&&state.v<.12")
 q.screenshot(path=str(out/'B-red-auto.png'))
 # Native touch takeover, in a moving game, with viewport and scroll observed.
 cdp=q.context.new_cdp_session(q)
 for control in ['wheel','gas','brake']:
  enable()
  run("state.v>1.5",2000)
  selector={'wheel':'#rimPad','gas':'#footGas','brake':'#footBrake'}[control]
  r=q.locator(selector).bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2
  before=q.evaluate("({width:innerWidth,height:innerHeight,scroll:[scrollX,scrollY],auto:r31Autopilot.enabled})")
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  if control=='wheel':cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':min(847,x+85),'y':y}]})
  state=q.evaluate("({auto:r31Autopilot.enabled,assist:assisted,home:!!state.home,wheel:touchDrive.wheel,axis:touchDrive.axis,gas:touchDrive.gas,brake:touchDrive.brake,menu:!!document.querySelector('dialog[open]'),width:innerWidth,height:innerHeight,scroll:[scrollX,scrollY]})")
  print('TAKEOVER',control,before,state,flush=True)
  assert before['auto'] and not state['auto'] and not state['assist'] and not state['home'] and not state['menu'] and before['width']==state['width'] and before['height']==state['height'] and before['scroll']==state['scroll']
  if control=='wheel':assert state['wheel'] and abs(state['axis'])>.1
  if control=='gas':assert state['gas']
  if control=='brake':assert state['brake']
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  q.evaluate('render()')
  q.screenshot(path=str(out/('takeover-'+control+'.png')))
 print('ERRORS',errors,flush=True);assert not errors;b.close()
