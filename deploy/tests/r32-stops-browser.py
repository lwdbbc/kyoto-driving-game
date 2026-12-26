from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64,http.server,threading
if not os.environ.get("KYOTO_TEST_URL"):
 server=http.server.ThreadingHTTPServer(("127.0.0.1",8538),http.server.SimpleHTTPRequestHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
D=Path(os.environ.get('KYOTO_PROOF_DIR','r32-traffic-proof'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errors=[];q.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 q.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8538/#capture'),wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready===true',timeout=120000);q.wait_for_function('startupR20.allowed',timeout=30000)
 print('ENTRY',q.evaluate('({base:document.baseURI,webgl:!!context,qualityMode,stations:r31Stops.stops()})'),flush=True)
 geom=q.evaluate("""()=>{let bad=[],total=0;for(const o of r31Stops.stops())for(let m=o.m-25;m<=o.m+25;m+=.25){const z=r31Stops.routePose(m);for(let t of [-4,0,4])for(let w of [-1.30,1.30]){let x=z.x+w*cos(z.a)-t*sin(z.a),s=z.s+w*sin(z.a)+t*cos(z.a);total++;if(!roadPointClear(x,s))bad.push({id:o.id,m,x,s});}}return {bad:bad.slice(0,15),misses:bad.length,total};}""")
 print('GEOMETRY',geom,flush=True);assert geom['misses']==0
 allGeom=q.evaluate("""()=>{let misses=0,total=0,first=[];for(let m=36;m<=loopR26.length;m+=.3){const z=r31Stops.routePose(m);for(let t of [-4,0,4])for(let w of [-1.30,1.30]){let x=z.x+w*cos(z.a)-t*sin(z.a),s=z.s+w*sin(z.a)+t*cos(z.a);total++;if(!roadPointClear(x,s)){misses++;if(first.length<7)first.push({m,x,s});}}}return {misses,total,first};}""")
 print('FULL_BUS_GEOMETRY',allGeom,flush=True);assert allGeom['misses']==0
 for sid in ['B','A']:
  q.evaluate("""sid=>{reset(false,1);const o=r31Stops.stops().find(o=>o.id===sid),p=loopR26.point(o.m+12);Object.assign(state,{x:p.x+4.1*cos(p.a),s:p.s+4.1*sin(p.a),a:p.a+PI,go:true,turn:true,time:0,hand:true,v:0});trip.mode='demo';setAssist(false,true);syncModels(0);render();}""",sid)
  res=q.evaluate("""sid=>{let i,history=[],last='',minV=Infinity;for(i=0;i<5000;i++){step(.04);const b=r31Stops.current();if(b){let z=b.phase+'/'+b.stop?.id;if(z!==last){history.push({t:state.time,phase:z,x:b.x,s:b.s,m:b.m,v:b.v,door:b.doorOpen});last=z;}if(b.phase==='dwell'&&b.stop?.id===sid&&b.dwell>=5.5)break;}}syncModels(0);render();const b=r31Stops.current();return {history,i,stats:r31Stops.stats,bus:b?{x:b.x,s:b.s,m:b.m,v:b.v,phase:b.phase,stop:b.stop?.id,door:b.doorOpen,dwell:b.dwell}:null,contact:state.contact,infractions:trip.infractions,errors:state.errors,boot:kyotoBoot.ready,lost:context.isContextLost()};}""",sid)
  print('DWELL',sid,json.dumps(res,ensure_ascii=False),flush=True);assert res['bus']['phase']=='dwell' and res['bus']['door']>.8 and not res['contact'] and not res['errors']
  for i in range(4):q.evaluate('render()');q.wait_for_timeout(300)
  display=q.evaluate("""sid=>{const status=r31Stops.stationStatus(sid),before=r31Stops.stats.boardUpdates;for(let i=0;i<5;i++)render();return {status,unchanged:before===r31Stops.stats.boardUpdates,boardUpdates:before,scans:r31Stops.stats.obstacleScans}}""",sid)
  print('DISPLAY',sid,display,flush=True);assert display['status']['kind']=='dwell' and display['unchanged']
  data=q.evaluate("()=>{render();return renderer.domElement.toDataURL('image/png')}")
  (D/(sid+'-bus-dwell.png')).write_bytes(base64.b64decode(data.split(',')[1]))
  detail=q.evaluate("""sid=>{const o=r31Stops.stops().find(x=>x.id===sid),a=loopR26.point(o.m),p=loopR26.point(o.m+10);driverCam.position.set(p.x-11*cos(p.a),gradeY(-p.x)+5.8,-p.s+11*sin(p.a));driverCam.lookAt(V(a.x-6*cos(a.a),gradeY(-a.x)+1.2,-a.s+6*sin(a.a)));sky.position.copy(driverCam.position);cinema.draw(driverCam);return renderer.domElement.toDataURL('image/png');}""",sid)
  (D/(sid+'-station-inspection.png')).write_bytes(base64.b64decode(detail.split(',')[1]))
  res=q.evaluate("""sid=>{let i,history=[],last='';for(i=0;i<3000;i++){step(.04);const b=r31Stops.current();if(b){let z=b.phase+'/'+b.stop?.id;if(z!==last){history.push({t:state.time,phase:z,x:b.x,s:b.s,m:b.m,v:b.v,door:b.doorOpen});last=z;}if(b.served.has(sid)&&b.stop===null)break;}}syncModels(0);render();const b=r31Stops.current();return {history,i,stats:r31Stops.stats,bus:b?{x:b.x,s:b.s,v:b.v,m:b.m,phase:b.phase,door:b.doorOpen,served:[...b.served]}:null,infractions:trip.infractions,contact:state.contact};}""",sid)
  print('DEPART',sid,json.dumps(res,ensure_ascii=False),flush=True);assert res['stats']['departed']>=1 and res['stats']['boarded']==2 and res['stats']['alighted']==1 and not res['stats']['roadViolations'] and not res['infractions'] and not res['contact']
  if sid=='B':
   result=q.evaluate("""()=>{let last='',history=[],i,serial=r31Stops.current().serial;for(i=0;i<10000;i++){step(.04);const b=r31Stops.current();if(!b)break;const z=b.phase+'/'+b.stop?.id;if(z!==last){history.push({t:state.time,phase:z,m:b.m,x:b.x,s:b.s,v:b.v,door:b.doorOpen,serial:b.serial});last=z;}if(r31Stops.stats.departed>=2&&b.phase==='bridge')break;}const b=r31Stops.current();return {history,i,serial,bus:b?{phase:b.phase,serial:b.serial,m:b.m,s:b.s,v:b.v,served:[...b.served]}:null,stats:r31Stops.stats,contact:state.contact,infractions:trip.infractions};}""")
   print('CONTINUOUS_B_TO_A',json.dumps(result,ensure_ascii=False),flush=True);assert result['stats']['stations'][:2]==['B','A'] and result['stats']['boarded']==4 and result['stats']['alighted']==2 and result['stats']['departed']==2 and result['bus']['serial']==result['serial'] and result['bus']['phase']=='bridge' and not result['stats']['roadViolations'] and not result['contact'] and not result['infractions']
 print('ERRORS',errors,flush=True);assert not errors
 b.close()
