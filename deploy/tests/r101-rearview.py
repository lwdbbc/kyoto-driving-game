"""R101 actual mobile-equivalent rearview checks.
Real menu and native touch input; no teleported player, removed traffic or
game state writes. #capture steps normal game clock for reproducibility.
The explicit pressure profile only stresses the existing presentation
budget; it is NOT a measured device FPS result. No physical iPhone claim."""
from pathlib import Path
import os,json,math
from playwright.sync_api import sync_playwright
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
portrait=os.environ.get('KYOTO_PORTRAIT')=='1'
baseline=os.environ.get('KYOTO_BASELINE')=='1'
real=os.environ.get('KYOTO_REAL_RAF')=='1'
viewport={'width':402,'height':666} if portrait else {'width':666,'height':402}
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport=viewport,device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
 errors=[];warnings=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:(errors if m.type=='error' else warnings).append(m.text) if (m.type=='error' and ('webgl' in m.text.lower() or 'shader' in m.text.lower()) or 'rear preview' in m.text.lower()) else None)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 def tap(selector):
  q=p.locator(selector).bounding_box(timeout=30000);assert q,selector
  p.touchscreen.tap(q['x']+q['width']/2,q['y']+q['height']/2)
 # Open the actual settings menu and select its high preset. The
 # rotated start-screen Help button animates in the software browser,
 # so invoke its normal menu handler rather than mutating qualityMode.
 p.evaluate("()=>{toggleMenu(true);el('high').click();toggleMenu(false)}")
 p.wait_for_function("qualityMode==='high'&&!el('panel').open",timeout=30000)
 if portrait:
  p.evaluate("el('forceLandscape').click()")
  p.wait_for_function('kyotoForceLandscape()&&kyotoLogicalSize().w>kyotoLogicalSize().h',timeout=30000)
  p.wait_for_timeout(400)
 cdp=p.context.new_cdp_session(p)
 def center(selector):
  q=p.locator(selector).bounding_box();return {'x':q['x']+q['width']/2,'y':q['y']+q['height']/2}
 def hold(selector):
  c=center(selector);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{**c,'id':101}]})
 def release():cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 def step(sec=0.04):
  if real:p.wait_for_timeout(max(30,int(sec*1000)))
  else:p.evaluate('(dt)=>{advance(dt);render()}',sec)
 def snap(label):
  q=p.evaluate("""()=>{const m=r40PoliceVisual.stats(),node=el('r40-rear-preview'),rect=n=>n?.getBoundingClientRect().toJSON(),shown=n=>!!n&&!n.hidden&&getComputedStyle(n).display!=='none'&&getComputedStyle(n).visibility!=='hidden'&&rect(n).width>0&&rect(n).height>0;
    return {t:state.time,x:state.x,s:state.s,v:state.v*3.6,frame:frames,go:state.go,gear:state.gear,assisted,auto:r31Autopilot.enabled,external,paused,mode:trip.mode,rows:trip.infractions.length,force:kyotoForceLandscape(),viewport:[visualViewport.width,visualViewport.height],logical:kyotoLogicalSize(),dpr:devicePixelRatio,quality:qualityMode,ratio:renderer.getPixelRatio(),buffer:[renderer.domElement.width,renderer.domElement.height],pressure:r79Perf.pressure,budget:r97SceneBudget(),job:r43Budget.kind,frameJobs:r43Budget.stats.frameJobs,contextLost:context.isContextLost(),mirror:m,shown:shown(node),rect:rect(node),reverse:shown(el('reversePanel')),controls:Object.fromEntries(['guidance','assistBtn','menu','camera','rimPad','pedalPair','nextAction','allKeys','forceLandscapeExit'].map(id=>[id,{shown:shown(el(id)),rect:rect(el(id))}]))};}""")
  q['label']=label;return q
 def overlaps(a,b):
  return max(a['left'],b['left'])<min(a['right'],b['right']) and max(a['top'],b['top'])<min(a['bottom'],b['bottom'])
 samples=[]
 def record(label):q=snap(label);samples.append(q);(D/'results.json').write_text(json.dumps({'samples':samples,'errors':errors,'warnings':warnings},ensure_ascii=False,indent=2));return q
 def photo(name):
  try:p.screenshot(path=str(D/(name+'.jpg')),type='jpeg',quality=86,scale='css',timeout=90000)
  except Exception as e:(D/(name+'-capture-error.txt')).write_text(str(e));raise
 initial=record('menu-entry')
 hold('#footGas')
 for i in range(5):step(.07);q=record('assisted-hold')
 release()
 assert q['go'] and q['assisted'] and not q['external']==False,q
 photo('assisted')
 if os.environ.get('KYOTO_SHORT')=='1':
  assert q['shown'] and q['mirror']['previewVisible'] and q['ratio']>=1.5 and not errors,q
  box=q['mirror']['previewBox'];assert box['y']+box['h']<q['logical']['h']*.33,(box,q['logical'])
  print('R101 short mirror check',box,q['logical'],flush=True);b.close();raise SystemExit(0)
 tap('#assistBtn')
 hold('#footGas')
 # In deterministic stress branch, feed a known slow-frame profile ONLY
 # to the production adaptive-quality observer. This changes no driving
 # pose and is a reproducible pressure3 presentation test, not measured fps.
 if not real:
  p.evaluate("""()=>{let now=performance.now();for(let i=0;i<45;i++)r79Perf.observe(100,now+i*500)}""")
 for i in range(22):
  step(.065)
  q=record('manual-pressure')
 release()
 assert not q['assisted'] and q['go'] and q['v']>0,q
 photo('manual-pressure')
 if baseline:
  assert not any(s['shown'] for s in samples if s['label'] in ('assisted-hold','manual-pressure')),samples
  print('R100 ordinary mirror absent',q['pressure'],q['v'],flush=True);b.close()
 else:
  hold('#footBrake')
  for i in range(15):
   step(.1)
   q=record('manual-brake')
   if abs(q['v'])<.1:break
  release()
  assert abs(q['v'])<.1,q
  tap('#camera');step();q=record('cabin')
  assert not q['external'] and not q['shown'],q
  photo('cabin')
  tap('#camera');step();q=record('cabin-return')
  assert q['external'] and q['shown'],q
  tap('#nextAction');step();q=record('reverse')
  assert q['gear']<0 and q['reverse'] and not q['shown'],q
  photo('reverse')
  tap('#nextAction');step();q=record('reverse-return')
  assert q['gear']>0 and not q['reverse'] and q['shown'],q
  p.evaluate('toggleMenu(true)');q=record('paused-menu')
  assert q['paused'] and not q['shown'],q
  p.evaluate('toggleMenu(false)');step();q=record('menu-return')
  assert not q['paused'] and q['shown'],q
  photo('resumed')
  driving=[s for s in samples if s['label'] in ('assisted-hold','manual-pressure','manual-brake','cabin-return','reverse-return','menu-return')]
  assert all(s['shown'] and s['mirror']['previewVisible'] and s['mirror']['previewWanted'] and not s['contextLost'] for s in driving),[(s['label'],s['shown'],s['mirror']['previewReason']) for s in driving]
  assert all(s['ratio']>=1.5 and s['quality']=='high' for s in driving),[(s['label'],s['ratio']) for s in driving]
  for s in driving:
   mr=s['rect'];box=s['mirror']['previewBox'];assert box['y']+box['h']<s['logical']['h']*.33,(s['label'],box,s['logical'])
   assert mr['left']>=-3 and mr['top']>=-3 and mr['right']<=viewport['width']+3 and mr['bottom']<=viewport['height']+3,(s['label'],mr,viewport)
   for name,c in s['controls'].items():
    if c['shown']: assert not overlaps(mr,c['rect']),(s['label'],name,mr,c['rect'])
  assert q['mirror']['previewErrors']==0 and not errors,(q,errors,warnings)
  assert any(s['mirror']['previewRefreshes']>1 for s in driving),driving
  assert all(s['frameJobs']<=1 for s in driving)
  if not real:assert any(s['pressure']==3 for s in driving),driving
  print('R101 rearview visible samples',len(driving),'refreshes',q['mirror']['previewRefreshes'],'composites',q['mirror']['previewComposites'],'max cache age',max(s['mirror']['previewCacheAge'] or 0 for s in driving),'errors',errors,flush=True)
  b.close()
