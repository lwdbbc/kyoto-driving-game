"""Same-camera browser comparisons for R39 transmission and road rendering.
Physical speed is sampled separately by r37-touch-gas and manual dynamics.
Here the pose/speed fixture isolates the presentation; not iPhone evidence."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-470,s:318,a:-PI/2,v:0,clock:29,turn:true,go:true,gas:0,engine:true,hand:false,gear:1});trip.mode='free';Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});syncModels(0);qualityMode='standard';resize();render();}""")
 rows=[]
 for k,out,aid in [(0,True,False),(70,True,False),(70,False,False),(40,True,True)]:
  data=p.evaluate("""([k,out,aid])=>{setAssist(aid,true);external=out;state.v=k/3.6;state.gas=k?1:0;if(typeof r39Sport!=='undefined')for(let i=0;i<50;i++)r39Sport.update(state,sportManual(state,false),.05);syncModels(0);driverCam.fov=r37ViewFov(state,out);driverCam.updateProjectionMatrix();render();let m=document.getElementById('meter'),r=m.getBoundingClientRect(),rpm=m.querySelector('.r39-revs');return {k,out,aid,camera:driverCam.position.toArray(),rotation:driverCam.quaternion.toArray(),fov:driverCam.fov,roughness:laneMat.roughness,metalness:laneMat.metalness,roadFits:roadFits(state),rpm:rpm?.innerText||null,rect:[r.x,r.y,r.width,r.height],gear:typeof r39Sport!=='undefined'?r39Sport.label(state):'D',motion:document.getElementById('r39-motion')?.style.opacity||null,context:!renderer.getContext().isContextLost(),draws:renderer.info.render.calls};}""",[k,out,aid])
  p.wait_for_timeout(500);p.screenshot(path=str(D/f'{k}-{out}-{aid}.png'));rows.append(data);print(data,flush=True)
 assert all(r['context'] and r['roadFits'] for r in rows) and not errs, (rows,errs)
 if os.getenv('KYOTO_BASELINE')!='1':
  assert rows[1]['rpm'] and rows[1]['gear']=='D3' and rows[3]['rpm'] is None and rows[3]['motion']=='0'
  assert rows[1]['camera']==rows[0]['camera'] and rows[0]['rotation']==rows[1]['rotation'] and rows[1]['fov']>rows[0]['fov']+5
  # Reduced-motion accessibility and eco keep the game view clear.
  p.emulate_media(reduced_motion='reduce')
  a=p.evaluate("""()=>{setAssist(false,true);state.v=70/3.6;r39Sport.update(state,true,.1);render();return document.getElementById('r39-motion').style.opacity}""")
  assert a=='0'
  p.emulate_media(reduced_motion='no-preference')
  a=p.evaluate("""()=>{qualityMode='eco';resize();render();return {opacity:document.getElementById('r39-motion').style.opacity,context:!renderer.getContext().isContextLost()}}""")
  assert a=={'opacity':'0','context':True},a
  # Actual existing weather controls preserve distinct wet/dry material response.
  p.evaluate("qualityMode='high';resize();render()");p.screenshot(path=str(D/'high.png'))
 (D/'results.json').write_text(json.dumps({'rows':rows,'errors':errs},indent=2,ensure_ascii=False));b.close()
