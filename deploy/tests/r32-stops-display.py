from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64,http.server,threading
if not os.environ.get("KYOTO_TEST_URL"):
 server=http.server.ThreadingHTTPServer(("127.0.0.1",8540),http.server.SimpleHTTPRequestHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
D=Path(os.environ.get('KYOTO_PROOF_DIR','r32-traffic-proof'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errors=[];q.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 q.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8540/#capture'),wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready===true',timeout=120000);q.wait_for_function('startupR20.allowed',timeout=30000)
 print('ENTRY',q.evaluate('({base:document.baseURI,webgl:!!context,qualityMode,stations:r31Stops.stops()})'),flush=True)
 q.evaluate("""()=>{reset(false,1);const o=r31Stops.stops().find(o=>o.id==='B'),p=loopR26.point(o.m+12);Object.assign(state,{x:p.x+4.1*cos(p.a),s:p.s+4.1*sin(p.a),a:p.a+PI,go:true,turn:true,time:0,hand:true,v:0});trip.mode='demo';setAssist(false,true);syncModels(0);render();}""")
 q.evaluate("""()=>{for(let i=0;i<5000;i++){step(.04);const b=r31Stops.current();if(b?.phase==='dwell'&&b.stop?.id==='B'&&b.dwell>5.5)break;}render();}""")
 for i in range(4):q.evaluate('render()');q.wait_for_timeout(250)
 def capture(name,detail=False):
  if detail:
   data=q.evaluate("""()=>{const o=r31Stops.stops().find(x=>x.id==='B'),a=loopR26.point(o.m),p=loopR26.point(o.m+3);driverCam.position.set(p.x+8*cos(p.a),gradeY(-p.x)+4.2,-p.s-8*sin(p.a));driverCam.lookAt(V(a.x-9*cos(a.a),gradeY(-a.x)+2.7,-a.s+9*sin(a.a)));sky.position.copy(driverCam.position);cinema.draw(driverCam);return renderer.domElement.toDataURL('image/png');}""")
  else:data=q.evaluate("()=>{render();return renderer.domElement.toDataURL('image/png')}")
  (D/(name+'.png')).write_bytes(base64.b64decode(data.split(',')[1]))
 capture('B-raised-sign-driving-view')
 capture('B-raised-sign-inspection',True)
 print('BOARD',q.evaluate("r31Stops.stationStatus('B')"),flush=True)
 # Continue actual bus state and platform return from the far end.
 q.evaluate("""()=>{for(let i=0;i<1800;i++)step(.04);render();}""")
 print('RETURNED_QUEUE',q.evaluate("({station:r31Stops.stationStatus('B'),stats:r31Stops.stats,lost:context.isContextLost()})"),flush=True)
 capture('B-waiters-returned',True)
 print('ERRORS',errors,flush=True);assert not errors
 b.close()
