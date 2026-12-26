from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64,sys,threading,http.server,functools
repo=Path(__file__).resolve().parents[2];root=repo.parent
D=Path(os.environ.get("KYOTO_PROOF_DIR",str(root/"r34-facilities-proof")));D.mkdir(exist_ok=True)
mode=sys.argv[1] if len(sys.argv)>1 else 'new'
target=repo if mode=='new' else root/'kyoto-r33-release-check'
port=8541 if mode=='new' else 8542
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Handler,directory=str(target)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errors=[];warnings=[];q.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 q.on('console',lambda m:warnings.append(m.text) if m.type=='warning' and 'R34 facilities' in m.text else None)
 q.goto(f'http://127.0.0.1:{port}/#capture',wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready===true&&startupR20.allowed',timeout=120000)
 print('ENTRY',q.evaluate('({base:document.baseURI,version:KYOTO_ASSET_VERSION,context:!!context,quality:qualityMode,sights:sights.length})'),flush=True)
 q.evaluate("()=>{reset(false,1);setAssist(true,true);seasonR21.set('spring',false);applyAtmosphere('day',false);document.getElementById('standard').click();}")
 def place(id,approach=True):
  # A position on the accepted physical path (inspection setup). No fabricated
  # render or fake scenery; the camera/vehicle scene remain the game's own.
  q.evaluate("""([id,approach])=>{const b=spotBy(id);reset(false,1);const samples=parkR31.samples(b,1,false);const z=approach?samples.reduce((a,b)=>Math.abs(b.t+14)<Math.abs(a.t+14)?b:a):{x:b.x,s:b.s,a:b.angle};Object.assign(state,{x:z.x,s:z.s,a:z.a,go:true,turn:true,time:30,v:0});syncModels(0);for(let i=0;i<7;i++){state.time+=.08;render();}}""",[id,approach])
  q.wait_for_timeout(350)
 def shot(id,kind,night=False):
  data=q.evaluate("""([id,kind,night])=>{const b=spotBy(id);if(night)applyAtmosphere('dusk',false);else applyAtmosphere('day',false);for(let i=0;i<3;i++)render();const s=loopR26.siteS(id);if(kind==='wide'){driverCam.position.set(b.x,gradeY(b.d)+4.15,-s-5.7);driverCam.lookAt(V(b.x,gradeY(b.d)+1.80,-s-22.5));sky.position.copy(driverCam.position);}else if(kind==='info'){driverCam.position.set(b.x-1.2,gradeY(b.d)+2.85,-s-13.2);driverCam.lookAt(V(b.x,gradeY(b.d)+1.95,-s-22.3));sky.position.copy(driverCam.position);}cinema.draw(driverCam);return {data:renderer.domElement.toDataURL('image/png'),camera:driverCam.position.toArray(),fov:driverCam.fov,state:{x:state.x,s:state.s,a:state.a},scene:{render:renderer.info.render,lost:context.isContextLost(),road:roadFits(state),atmos:currentAtmos,nightAmt:skyUniforms.nightAmt.value,fac:typeof r34Facilities!=='undefined'?r34Facilities.stats:null,shops:[r28Commerce.stats.ninen,r28Commerce.stats.sannen]}}}""",[id,kind,night])
  assert data['scene']['atmos']==('dusk' if night else 'day') and (data['scene']['nightAmt']>.99 if night else data['scene']['nightAmt']<.01),data['scene']
  pic=data.pop('data');name=mode+'-'+id+'-'+kind+('-night' if night else '-day');(D/(name+'.png')).write_bytes(base64.b64decode(pic.split(',')[1]));(D/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False))
  print('SHOT',name,json.dumps(data,ensure_ascii=False),flush=True)
 for id in ['ninen','sannen']:
  place(id,True);shot(id,'approach')
  place(id,False);shot(id,'wide');shot(id,'info');shot(id,'wide',True)
 if mode=='new':
  result=q.evaluate("""()=>{let samples=0,roadBad=0,footBad=[],minClear=Infinity,solidBad=[];const fs=r34Facilities.footprints;for(const f of fs){for(let x=f.x0;x<=f.x1+.001;x+=.25)for(let s=f.s0;s<=f.s1+.001;s+=.25)if(roadPointClear(x,s))solidBad.push({name:f.name,id:f.id,x,s});for(const id of ['ninen','sannen']){const b=spotBy(id);for(const dir of [1,-1])for(const exit of [true,false])for(const z of parkR31.samples(b,dir,exit)){if(f.id!==id)continue;for(const a of [-2.42,0,2.42])for(const w of [-.95,.95]){const x=z.x+w*cos(z.a)-a*sin(z.a),s=z.s+w*sin(z.a)+a*cos(z.a);const dx=max(0,f.x0-x,x-f.x1),ds=max(0,f.s0-s,s-f.s1);minClear=min(minClear,Math.hypot(dx,ds));if(dx===0&&ds===0)footBad.push({id,name:f.name,x,s});}}}}for(const id of ['ninen','sannen'])for(const dir of [1,-1])for(const exit of [true,false])for(const z of parkR31.samples(spotBy(id),dir,exit)){samples++;if(!roadFits(z))roadBad++;}return {footprints:fs.length,samples,roadBad,solidBad:solidBad.slice(0,10),solidBadCount:solidBad.length,footBad:footBad.slice(0,10),footBadCount:footBad.length,minClear,sights:sights.length,stats:r34Facilities.stats};}""")
  print('GEOMETRY',json.dumps(result,ensure_ascii=False),flush=True);(D/'geometry.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));assert result['roadBad']==result['solidBadCount']==result['footBadCount']==0 and result['sights']==10 and result['stats']['errors']==0
 print('WARNINGS',warnings,flush=True);print('ERRORS',errors,flush=True);assert not errors and not warnings
 b.close()
