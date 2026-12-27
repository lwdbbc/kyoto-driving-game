"""R44 actual game entry, same-position browser dashboard screenshots and
real physics inputs. Canvas uploads count, not iPhone FPS measurements."""
import base64,json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 results={}
 for version,url in [('r43',os.environ['KYOTO_BASE_URL']),('r44',os.environ['KYOTO_TEST_URL'])]:
  page=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('crash',lambda:errors.append('page crash'))
  page.goto(url,wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  page.evaluate("""()=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};reset(false);start();setAssist(false,true);Object.assign(state,{x:-680,s:318,a:-PI/2,v:0,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';external=false;qualityMode='standard';resize();seasonR21.set('summer',false);applyAtmosphere('day',false);syncModels(0);render()}""")
  def shot(label):
   page.evaluate("render()")
   result=page.evaluate("""()=>({speed:Math.round(abs(state.v)*3.6),x:state.x,s:state.s,gear:r39Sport.label(state),rpm:r39Sport.rpm(state),gas:state.gas,brake:state.brake,camera:driverCam.position.toArray(),rotation:driverCam.quaternion.toArray(),context:!context.isContextLost(),meter:document.querySelector('#meter').innerText,pedals:[...document.querySelectorAll('.r44-pedals i')].map(e=>e.style.getPropertyValue('--p')),rect:(()=>{let r=document.querySelector('#meter').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()})""")
   page.screenshot(path=str(D/f'{version}-{label}.png'),timeout=120000)
   data=page.evaluate("dashScreen.toDataURL('image/png').split(',')[1]")
   (D/f'{version}-{label}-dash.png').write_bytes(base64.b64decode(data))
   return result
  page.keyboard.down('KeyW')
  accel=page.evaluate("""()=>{let t=0,contact=0,off=0,d=din.map.version,n=navSurface.map.version;while(state.v*3.6<65&&t<20){step(.05);t+=.05;r43Budget.begin(state);updateHUD();contact+=+!!state.contact;off+=+!roadFits(state);}return{t,contact,off,dashUpdates:din.map.version-d,navUpdates:navSurface.map.version-n}}""")
  accelerating=shot('accelerate')
  page.keyboard.up('KeyW');page.keyboard.down('KeyS')
  page.evaluate("for(let i=0;i<12;i++){step(.05);r43Budget.begin(state);updateHUD();}")
  braking=shot('brake');page.keyboard.up('KeyS')
  # Same physical point, exterior vs cabin. Switching back must repaint
  # immediately (new owner, view, critical state). Keep rendered exterior fixed.
  page.evaluate("external=true;render()")
  ext=page.evaluate("""()=>{let d=din.map.version,n=navSurface.map.version;for(let i=0;i<20;i++){step(.05);r43Budget.begin(state);updateHUD();}return{dashUpdates:din.map.version-d,navUpdates:navSurface.map.version-n,context:!context.isContextLost()}}""")
  page.evaluate("external=false;render()")
  sw=page.evaluate("""()=>({speed:Math.round(abs(state.v)*3.6),digit:Number(document.getElementById('digit').textContent),repaint:typeof r44DashTime==='undefined'?true:r44DashTime===state.time,context:!context.isContextLost()})""")
  assert accel['contact']==0 and accel['off']==0 and not errors and sw['repaint'] and sw['speed']==sw['digit'],(accel,sw,errors)
  assert accelerating['context'] and braking['context']
  if version=='r44':
   assert accelerating['pedals'][0]=='100%' and accelerating['pedals'][1]=='0%',accelerating
   assert braking['pedals'][0]=='0%' and braking['pedals'][1]=='100%',braking
   assert page.evaluate('r44DashStats.updates>0')
   assert ext['dashUpdates']<=10,ext
  results[version]={'accel':accel,'accelerating':accelerating,'braking':braking,'ext':ext,'switch':sw,'errors':errors}
  print(version,results[version],flush=True);page.close()
 for key in ('accelerating','braking'):
  for field in ('speed','x','s','gear','rpm','gas','brake','camera','rotation'):
   assert results['r43'][key][field]==results['r44'][key][field],(key,field,results)
 assert results['r43']['accel']['t']==results['r44']['accel']['t']
 assert results['r44']['ext']['dashUpdates']<results['r43']['ext']['dashUpdates']
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));b.close()
