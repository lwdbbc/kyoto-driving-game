"""Small isolated WebGL reproduction of the R99 patrol clone shader failure.
No game state or positions changed; this unit case supplements normal manual driving."""
import os,pathlib,json,subprocess
from playwright.sync_api import sync_playwright
repo=pathlib.Path(__file__).resolve().parents[2]
stream=(repo/'loop-r26.js').read_text().split('const r79StreamFade=')[1].split('const loopR26=')[0]
base=subprocess.check_output(['git','show','366170c:r35-enforcement.js'],cwd=repo,text=True)
fixed=(repo/'r35-enforcement.js').read_text()
def helpers(src,fixed):
 return src[src.index(' function r68ClonePatrol(){'):src.index(' function clearFrontSupport(')]+src[src.index(' const r84Reveals='):src.index(' // Read-only on-demand QA evidence' if fixed else ' function r84Pinned(')]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=3)
 p.goto('data:text/html,<meta charset=utf-8><body></body>')
 p.add_script_tag(path=str(repo/'lib/three.min.js'))
 results={}
 for name,code,patched in [('R99',base,False),('R100',fixed,True)]:
  logs=[]
  listener=lambda m:logs.append(m.text) if m.type=='error' else None
  p.on('console',listener)
  result=p.evaluate("""(source)=>{const T=THREE,context={},max=Math.max,sat=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x),mix=(a,b,k)=>a+(b-a)*k,trip={time:0},scene=new T.Scene(),supportLights={},impoundBeacons=[],impoundHalos=[];
  const supportRoot=new T.Group(),shell=new T.Group(),material=new T.MeshStandardMaterial({color:0xf2f2f2});
  const body=new T.Mesh(new T.BoxGeometry(2,1,5),material);shell.add(body);supportRoot.add(shell);scene.add(supportRoot);
  const supportCar={root:supportRoot,shell,wheels:[],brake:[],blink:[]};
  const renderer=new T.WebGLRenderer({antialias:true}),cam=new T.PerspectiveCamera(50,736/286,.1,500);
  renderer.setPixelRatio(devicePixelRatio);renderer.setSize(736,286);cam.position.set(4,3,9);cam.lookAt(0,0,0);scene.add(new T.AmbientLight(0xffffff,2));
  const h=eval(source+'\\n({r68ClonePatrol,r84Reveal,r84RenderReveal})'),p={x:0,s:0},q={x:0,s:80};
  h.r84Reveal(supportCar,p,q);renderer.render(scene,cam);
  const clone=h.r68ClonePatrol();scene.add(clone.root);supportRoot.visible=false;h.r84Reveal(clone,p,q);
  renderer.render(scene,cam);
  const gl=renderer.getContext(),data=new Uint8Array(128*128*4);gl.readPixels(renderer.domElement.width/2-64,renderer.domElement.height/2-64,128,128,gl.RGBA,gl.UNSIGNED_BYTE,data);let lit=0;for(let i=0;i<data.length;i+=4)if(Math.max(data[i],data[i+1],data[i+2])>30)lit++;
  const out={drawCalls:renderer.info.render.calls,litPixels:lit,regionPixels:128*128,buffer:[renderer.domElement.width,renderer.domElement.height],dpr:devicePixelRatio};
  renderer.dispose();renderer.forceContextLoss();return out;}""",'const r79StreamFade='+stream+'\n'+helpers(code,patched))
  p.wait_for_timeout(100);p.remove_listener('console',listener)
  results[name]={**result,'errors':logs}
 print(json.dumps(results,ensure_ascii=False,indent=2))
 assert any('redefinition' in x for x in results['R99']['errors']),results
 assert not any('Shader Error' in x for x in results['R100']['errors']),results
 assert results['R99']['litPixels']==0 and results['R100']['litPixels']>3000,results
 b.close()
