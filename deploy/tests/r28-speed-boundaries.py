from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,base64
D=Path(os.environ.get('KYOTO_PROOF_DIR','r28-visual'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errors=[];warnings=[]
 q.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',e,flush=True)))
 q.on('console',lambda m:warnings.append(m.text) if m.type=='warning' and ('R28' in m.text or 'Error' in m.text) else None)
 q.goto(os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:8512/#capture'),wait_until='domcontentloaded',timeout=90000)
 q.wait_for_function("window.kyotoBoot?.ready===true",timeout=120000);q.wait_for_function("startupR20.allowed",timeout=20000)
 print('ENTRY',q.evaluate('({base:document.baseURI,version:KYOTO_ASSET_VERSION,webgl:!!context,quality:qualityMode})'),flush=True)
 q.add_style_tag(content='body > :not(#view){visibility:hidden!important}#view{visibility:visible!important}')
 q.evaluate("()=>{reset(false,1);setAssist(true,true);seasonR21.set('spring',false);applyAtmosphere('day',false);document.getElementById('standard').click();}")
 def at(label,expr,angle=0,elev=0,delay=900):
  q.evaluate("""expr=>{const pos=(new Function('return '+expr))();reset(false,1);Object.assign(state,{...pos,go:true,turn:true,time:30});syncModels(0);for(let i=0;i<4;i++){state.time+=.1;render();}}""",expr)
  q.wait_for_timeout(delay)
  q.evaluate("()=>{for(let i=0;i<5;i++){state.time+=.14;render();}}")
  # Only for the blind QA images: suppress literal place-name sign textures
  # and the HUD. All world geometry is the actual running game.
  data=q.evaluate("""([angle,elev])=>{scene.traverse(o=>{if(o.material?.userData.r28Destination)o.material.visible=false;});let p=state;if(angle||elev){let a=p.a,r=6.4,root=player.root.position;driverCam.position.set(r*sin(a),3.22+elev,r*cos(a)).add(root);driverCam.lookAt(root.clone().add(V(-12*sin(a+angle),1.35,-12*cos(a+angle))));sky.position.copy(driverCam.position);}cinema.draw(driverCam);const d=renderer.domElement.toDataURL('image/png');return {data:d,stats:{commerce:r28Commerce.stats,nature:r28Nature.stats,landmarks:r28Landmarks.stats,route:{walkers:routeLife.stats.walkers,moving:routeLife.stats.moving,gesturing:routeLife.stats.gesturing,static:routeLife.stats.static,looks:routeLife.stats.visibleIndividualLooks,wardrobe:routeLife.stats.visibleWardrobeCombos,heads:routeLife.stats.headOver45,maxHead:routeLife.stats.maxHeadJoint},render:renderer.info.render}}}""",[angle,elev])
  (D/(label+'.png')).write_bytes(base64.b64decode(data['data'].split(',')[1]));print(label,data['stats'],flush=True)
  (D/(label+'.json')).write_text(json.dumps(data['stats'],ensure_ascii=False))
  q.evaluate("()=>{scene.traverse(o=>{if(o.material?.userData.r28Destination)o.material.visible=true;})}")
 # Actual road positions and consistent third-person camera; slightly higher
 # QA framing at waterfront/heritage to reveal surrounding landmarks.
 at('ninen',"(()=>{let q=loopR26.project(-625,318);return loopR26.point(q.m)})()",0,.8,1200)
 at('sannen',"(()=>{let q=loopR26.project(-155,286);return loopR26.point(q.m)})()",0,.8,1200)
 at('rural',"(()=>{let q=loopR26.project(-470,318);return loopR26.point(q.m)})()",0,1.7)
 at('commercial-entry',"(()=>{let q=loopR26.project(-656,318);return loopR26.point(q.m)})()",0,.6)
 # Run actual manual touch throttle through the same complete straight
 # commercial zone in both directions, starting at ordinary road speed.
 q.evaluate("()=>{document.querySelectorAll('body > :not(#view)').forEach(o=>o.style.visibility='visible');}")
 q.add_style_tag(content='body > :not(#view){visibility:visible!important}')
 cdp=q.context.new_cdp_session(q)
 for dir in [1,-1]:
  q.evaluate("dir=>{reset(false,1);Object.assign(state,{x:dir===1?-681:-500,s:dir===1?318:313.9,a:dir===1?-PI/2:PI/2,v:40/3.6,turn:true,go:true,time:5});setAssist(false,true);syncModels(0);render();}",dir)
  r=q.locator('#footGas').bounding_box();cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
  out=q.evaluate("dir=>{let bands=[],over=0,hit=0;for(let i=0;i<3500;i++){step(.04);const lim=speedLimit(state),v=state.v*3.6;if(!bands.length||bands.at(-1).lim!==lim)bands.push({lim,max:0});bands.at(-1).max=Math.max(bands.at(-1).max,v);if(v>lim+.12)over++;if(state.contact)hit++;if(dir===1?state.x>-520:state.x<-655)break;}return {bands,over,hit,infractions:trip.infractions.map(i=>i.code),x:state.x}}",dir)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});print('MANUAL BOTH DIRECTIONS',dir,out,flush=True);assert [x['lim'] for x in out['bands']]==[40,20,40] and out['bands'][1]['max']>20.5 and out['over']>0 and out['hit']==0 and out['infractions']==['fast']
 print('WARNINGS',warnings,flush=True);print('ERRORS',errors,flush=True);assert not errors
 b.close()
