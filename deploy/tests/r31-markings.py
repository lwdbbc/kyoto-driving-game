import json, pathlib, os
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv("KYOTO_PROOF_DIR","r31-markings-proof"));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1000,'height':540},device_scale_factor=1);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8535/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 p.evaluate("start(); qualityMode='high'; state.go=true; ai.gone=true;")
 points={'A':[ -2.15,204,0], 'B':[-670,None,None], 'B-north':[-698,304,3.14159], 'B-south':[-702.1,238,0],'ninen':[-623,318,-1.5708], 'rural':[-410,315,-1.5708], 'sannen':[-152,286,-1.5708], 'hill':[-510,None,None]}
 for mood in ['day','dusk']:
  for name,pt in points.items():
   info=p.evaluate("""([pt,mood])=>{
    applyAtmosphere(mood,false);let [x,s,a]=pt;if(s==null){s=lineS(-x);a=bearing(-x)};
    if(pt[1]!=null&&x<-30&&s>=286&&x>-690&&x<-50){let q=loopR26.project(x,s);let o=loopR26.point(q.m);x=o.x;s=o.s;a=o.a;}
    Object.assign(state,{x,s,a,v:0,time:25,go:true,turn:x<-130,r26Active:false,r27NorthTurn:false,r27Return:false,r26Complete:false});
    positionCar(player,x,s,a);for(let i=0;i<5;i++)render();
    return {x,s,a,gl:!!context,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,mode:currentAtmos};
   }""",[pt,mood])
   p.screenshot(path=str(out/f'{name}-{mood}.png'),timeout=120000)
   print(name,mood,info,flush=True)
 print('errors',errors,flush=True);assert not errors
 (out/'results.json').write_text(json.dumps({'errors':errors}))
 b.close()
