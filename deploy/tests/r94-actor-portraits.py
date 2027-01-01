import os,base64,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',e,flush=True)));p.on('console',lambda m:print(m.type,m.text[:200],flush=True) if m.type in ('error','warning') else None)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000);print('ready',flush=True)
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);external=true;qualityMode='standard';high=true;resize();Object.assign(state,{x:-2.05,s:185,a:0,v:0,go:true,clock:32,time:2});trip.mode='free';syncModels(0);applyAtmosphere('day',false);render()}""")
 for i in range(10):
  p.wait_for_timeout(350)
  n=p.evaluate("""()=>{for(let i=0;i<3;i++){state.time+=.05;render()}return {ready:gionCrowd.stats.ready,near:gionCrowd.stats.nearRigs,all:gionCrowd.stats.total}}""")
  print(i,n,flush=True)
  if n['ready'] and n['near']>=5:break
 # normal game image, before any diagnostic lighting/camera.
 print('actual street framebuffer',flush=True)
 try:
  if os.getenv('KYOTO_NO_STREET')=='1':raise RuntimeError('isolated actor proof only')
  raw=p.evaluate("""()=>{const w=736,h=286,t=new T.WebGLRenderTarget(w,h),old=renderer.getRenderTarget();try{renderer.setRenderTarget(t);renderer.render(scene,driverCam);const b=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(t,0,0,w,h,b);const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);for(let y=0;y<h;y++)img.data.set(b.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);ctx.putImageData(img,0,0);return canvas.toDataURL('image/jpeg',.90);}finally{renderer.setRenderTarget(old);t.dispose();}} """)
  (D/'street.jpg').write_bytes(base64.b64decode(raw.split(',')[1]))
 except Exception as e:print('street framebuffer failed',str(e)[:200],flush=True)
 print('close photo setup',flush=True)
 p.evaluate("""()=>{window.qaPerson=gionCrowd.people.find(r=>r.node?.g.visible&&!r.node.lite&&r.node.model.children.length);window.qaScenes=[];const rows=gionCrowd.people.filter(r=>r.node?.g.visible&&!r.node.lite);window.qaRows=rows;window.qaRender=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});qaRender.setSize(736,286);qaRender.setPixelRatio(1);qaRender.setClearColor(0x9bacae);qaRender.outputColorSpace=T.SRGBColorSpace;qaRender.toneMapping=T.ACESFilmicToneMapping;qaRender.toneMappingExposure=1.1;window.qaPhoto=(idx,close)=>{const r=qaRows[idx],n=r.node,h=r.h,scene1=new T.Scene();scene1.background=new T.Color(0x94a5a4);scene1.add(new T.HemisphereLight(0xfff8ee,0x8c9397,2));const L=new T.DirectionalLight(0xfff7ed,2);L.position.copy(n.g.position).add(new T.Vector3(2,5,-6));scene1.add(L);let c=new T.PerspectiveCamera(close?35:40,736/286,.05,30);c.position.set(0,h*(close?.92:.60),close?-.75:-2.65).applyAxisAngle(new T.Vector3(0,1,0),n.g.rotation.y).add(n.g.position);c.lookAt(n.g.position.clone().add(new T.Vector3(0,h*(close?.90:.50),0)));const pa=n.g.parent;scene1.add(n.g);try{qaRender.render(scene1,c);return qaRender.domElement.toDataURL('image/jpeg',.94);}finally{pa.add(n.g);}};return qaRows.map(r=>[r.variant,r.appearance.role])}""")
 print('close photos',p.evaluate('qaRows.map(r=>[r.variant,r.appearance.role])'),flush=True)
 for i in range(4):
  data=p.evaluate('([i,c])=>qaPhoto(i,c)',[i,True]);(D/f'portrait-{i}.jpg').write_bytes(base64.b64decode(data.split(',')[1]));print('portrait',i,flush=True)
 for i in range(3):
  data=p.evaluate('([i,c])=>qaPhoto(i,c)',[1,False]);(D/f'walk-{i}.jpg').write_bytes(base64.b64decode(data.split(',')[1]));p.evaluate('()=>{for(let j=0;j<5;j++){state.time+=.07;render()}}');print('walk',i,flush=True)
 assert not errors,errors
 b.close()
