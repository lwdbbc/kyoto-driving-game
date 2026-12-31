"""Same camera poses, time, viewport and quality in both builds. Local SwiftShader."""
import base64
import json
import os
import statistics
from pathlib import Path
from playwright.sync_api import sync_playwright

D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
locations=['river','bridge','A','mall','gion','coin','garden','street','hachiman','B','peak','ninen','sannen']
setup="""id=>{
 modeChoice='standard';reset(false);start();setAssist(false,true);external=true;
 const b=spotBy(id);
 const z=id==='bridge'?{x:-2,s:97,a:0}:id==='A'?{x:-2,s:214,a:0}:
  id==='B'?{x:-680,s:lineS(680),a:bearing(680)}:
  id==='river'?{x:-2,s:12,a:0}:id==='peak'?{x:-925,s:272,a:PI/2}:
  b.r26?loopR26.point(loopR26.project(b.x-12,loopR26.siteS(id)).m):
  {x:-b.d+10,s:lineS(b.d-10),a:bearing(b.d-10)};
 Object.assign(state,z,{v:0,clock:28,time:5,go:true,turn:id!=='river',unit:-9999,oncoming:-9999,passPending:true});
 Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});
 positionCar(player,state.x,state.s,state.a);syncModels(0);
 applyAtmosphere('day',false);qualityMode='standard';high=true;resize();
}"""
result={}
with sync_playwright() as pw:
 for tag,url in [('before',os.environ['KYOTO_BASELINE_URL']),('after',os.environ['KYOTO_TEST_URL'])]:
  b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=2,is_mobile=True,has_touch=True,
    user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  p.add_init_script("let rnd89=123456;Math.random=()=>((rnd89=(Math.imul(1664525,rnd89)+1013904223)>>>0)/4294967296)")
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('crash',lambda:errors.append('page crash'))
  p.goto(url,wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  result[tag]={}
  for id in locations:
   p.evaluate(setup,id)
   print('stage',tag,id,flush=True)
   p.evaluate("""()=>{for(let i=0;i<36;i++){
      r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);
    }render();}""")
   p.wait_for_function('cinematicArt.stats.surfaceReady',timeout=30000)
   stats=p.evaluate("""()=>{const sample=[];for(let i=0;i<4;i++){const t=performance.now();render();context.finish();if(i>=1)sample.push(performance.now()-t);}
     return {sample,ratio:renderer.getPixelRatio(),canvas:[context.drawingBufferWidth,context.drawingBufferHeight],lost:context.isContextLost(),camera:driverCam.position.toArray(),aim:driverCam.quaternion.toArray(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}""")
   assert not stats['lost'] and not errors,errors
   stats['medianMs']=statistics.median(stats['sample'])
   encoded=p.evaluate("()=>{render();return renderer.domElement.toDataURL('image/png').split(',')[1]}")
   (D/(id+'-'+tag+'.png')).write_bytes(base64.b64decode(encoded))
   result[tag][id]=stats
   print(tag,id,stats['medianMs'],stats['ratio'],stats['calls'],flush=True)
   (D/'benchmark.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
  for mode in ('eco','standard','high'):
   metrics=p.evaluate("""mode=>{qualityMode=mode;high=mode!=='eco';resize();render();context.finish();return [renderer.getPixelRatio(),context.isContextLost()];}""",mode)
   assert not metrics[1] and metrics[0]>0,(mode,metrics)
  b.close()
for id in locations:
 a,z=result['before'][id],result['after'][id]
 assert max(abs(x-y) for x,y in zip(a['camera']+a['aim'],z['camera']+z['aim']))<.002,(id,a['camera'],z['camera'])
