"""Two matched scene 10s raw exports via production QA panel and actual normal URL/RAF.
Software Chromium only, fixture places the vehicle BEFORE each sample. No pose writes
or injected clock DURING acquisition. Separate continuous route/input tests cover driving.
"""
import os,json,pathlib,sys
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
url=os.environ['KYOTO_TEST_URL'].split('#')[0].rstrip('/')+'/'
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':402,'height':666},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA,accept_downloads=True)
 p=c.new_page();errors=[];p.on('pageerror',lambda x:errors.append(str(x)))
 p.add_init_script("try{localStorage.setItem('kyoto.graphics.quality','eco')}catch(e){}")
 p.goto(url+'?qaFPS=1',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed&&window.kyotoQaFps',timeout=120000)
 p.locator('#forceLandscape').evaluate('e=>e.click()');p.wait_for_function('kyotoForceLandscape()',timeout=60000)
 p.evaluate("()=>{const b=document.querySelector('#help');b.focus();b.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));}");p.wait_for_function("paused&&el('panel').open",timeout=60000)
 p.locator('#high').evaluate('e=>e.click()');p.wait_for_function("qualityMode==='high'")
 # Both samples begin from identical six-hundred-pixel logical view, fixture
 # made explicit in report. Only normal RAF is used, not deterministic clock.
 assert p.evaluate("kyotoLogicalSize().w===666&&kyotoLogicalSize().h===402&&renderer.getPixelRatio()===1.5")
 records=[]
 for name,pose in [('A',[-2.55,207.94,.0129]),('commercial',[-127.53,287.42,1.4835])]:
  p.evaluate("""([x,s,a])=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;paused=true;Object.assign(state,{x,s,a,v:0,go:true,time:60,clock:28,turn:x<-50,r26Active:x<-50});positionCar(player,x,s,a);syncModels(0);applyAtmosphere('day',false);resize();render();paused=false;toggleMenu(true)}""",pose)
  p.wait_for_function("paused&&el('panel').open")
  # Allow optional queue a bounded warm period. Record actual resident scene
  # counters, never pretend an unpopulated sample is a busy attraction test.
  p.wait_for_timeout(6000)
  p.evaluate("()=>{for(let i=0;i<6;i++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);gionPilot.update(true,driverCam);routeLife.update('high',driverCam,state);};render()}")
  r=p.locator('#r101QaStart');r.evaluate("e=>e.scrollIntoView({block:'nearest',inline:'nearest'})");q=r.evaluate("e=>{const a=e.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2;return {x,y,hit:e.contains(document.elementFromPoint(x,y)),disabled:e.disabled}}")
  assert q['hit'] and not q['disabled'],q
  p.touchscreen.tap(q['x'],q['y'])
  last=records[-1]['acquisitionId'] if records else ''
  p.wait_for_function('!kyotoQaFps.active&&kyotoQaFps.report&&kyotoQaFps.report.acquisitionId!=='+json.dumps(last),timeout=180000,polling=1000)
  d=p.evaluate('kyotoQaFps.report');print(name,d['valid'],d['meanDeliveredFps'],d['p90FrameIntervalMs'],d['renderRatioMin'],d['measuredMs'],d['routeStart'],d['routeEnd'],flush=True)
  p.evaluate("()=>{const b=document.querySelector('#menu');b.focus();b.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));}")
  p.wait_for_function("paused&&el('panel').open",timeout=60000)
  p.locator('#r101QaSave').evaluate("e=>e.scrollIntoView({block:'nearest',inline:'nearest'})")
  with p.expect_download(timeout=60000) as e:p.locator('#r101QaSave').evaluate('e=>e.click()')
  e.value.save_as(D/(name+'-software-raw.json'))
  assert json.load(open(D/(name+'-software-raw.json')))==d
  assert d['renderRatioMin']>=1.5 and d['testedQualities']==['high'],d['reason']
  records.append(d)
 (D/'meta.json').write_text(json.dumps({'label':'Controlled pre-sample pose, normal real-time software RAF; not physical iPhone or manual driving acceptance.','errors':errors,'samples':[{'name':name,'fps':d['meanDeliveredFps'],'p90':d['p90FrameIntervalMs'],'ratio':d['renderRatioMin'],'windowComparable':d['windowComparable'],'start':d['routeStart'],'end':d['routeEnd'],'startStreet':d['startVisualBudget']['streetLife'],'endStreet':d['endVisualBudget']['streetLife']} for name,d in zip(['A','commercial'],records)]},ensure_ascii=False,indent=2))
 assert not errors,errors
 b.close()
