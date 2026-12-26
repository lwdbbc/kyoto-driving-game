"""Real held mobile touch pedal in a controlled rural straight fixture."""
import os,pathlib,json
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','r37-touch-gas'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:8545/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};reset(false);start();setAssist(false,true);Object.assign(state,{x:-680,s:318,a:-PI/2,v:0,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';syncModels(0);render();}""")
 cdp=p.context.new_cdp_session(p);r=p.locator('#footGas').bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 assert p.evaluate('touchDrive.gas&&keys.KeyW')
 result=p.evaluate("""()=>{let t=0,hit40=null,hit60=null,peak=0,bad=0,contact=0;while(state.x<-443&&t<40){step(.05);t+=.05;const k=state.v*3.6;if(k>=40&&hit40===null)hit40=t;if(k>=60&&hit60===null)hit60=t;peak=max(peak,k);bad+=+!roadFits(state);contact+=+state.contact;}return {hit40,hit60,peak,bad,contact,t,held:touchDrive.gas,menu:!!document.querySelector('dialog[open]')};}""")
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 result['released']=p.evaluate('!touchDrive.gas&&!keys.KeyW&&!phoneGestureActive()');result['errors']=errors
 p.evaluate('render()');p.screenshot(path=str(D/'touch-accel.png'))
 (D/'results.json').write_text(json.dumps(result,indent=2));print(result,flush=True)
 assert result['held'] and result['released'] and not result['bad'] and not result['contact'] and not result['menu'] and not errors
 if os.getenv('KYOTO_BASELINE')!='1':assert result['hit60'] and result['peak']>65
 b.close()
