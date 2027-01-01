"""Isolated real game actor factory diagnostic. Not a full street screenshot or iPhone performance test."""
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import base64,os,json,pathlib
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
def harness(base):
 return """<html><head><meta charset='utf-8'><base href='"""+base+"""'></head><body><script src='lib/three.min.js'></script><script src='lib/gltf-loader.js'></script><script>
const T=THREE,renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),context=renderer.getContext(),scene=new T.Scene();
renderer.setSize(665,402);renderer.setPixelRatio(1.5);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
scene.background=new T.Color(0x98a7ad);scene.add(new T.HemisphereLight(0xfff7e9,0x8296a4,2));const sun=new T.DirectionalLight(0xfff8ec,2.2);sun.position.set(2,5,-6);scene.add(sun);
function shadow(g){const m=new T.Mesh(new T.CircleGeometry(.30,16),new T.MeshBasicMaterial({color:0x6b7476}));m.rotation.x=-Math.PI/2;g.add(m);return m;}
</script><script src='crowd-appearance-r12.js'></script><script src='crowd-motion-r10.js'></script><script src='gion-crowd.js'></script><script>gionCrowd.preloadShared()</script></body></html>"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for key,root in [('base',os.environ['KYOTO_BASE_SRC_URL']),('candidate',os.environ['KYOTO_CANDIDATE_SRC_URL'])]:
  p=b.new_page(viewport={'width':665,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True)
  errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e),flush=True)));p.on('console',lambda m:(errors.append(m.text[:300]),print(m.text[:300],flush=True)) if m.type=='error' else None)
  # navigate to same-origin blank HTML served alongside real game assets
  p.goto(root+'docs/',wait_until='domcontentloaded')
  p.set_content(harness(root),wait_until='domcontentloaded')
  p.wait_for_function('["man-rig","woman-rig","business-rig"].every(k=>gionCrowd.sharedRig(k)&&gionCrowd.sharedLite(k))',timeout=180000)
  out={}
  for id,lite in [(0,True),(1,False),(4,False),(8,True),(12,True),(7,False)]:
   result=p.evaluate("""([id,lite])=>{const ap={...crowdAppearanceR12.profiles[id],lookID:id},r={kind:ap.kind,h:ap.h,w:ap.w,variant:id,offset:0,appearance:ap};let n=gionCrowd.cloneWalker(r,lite);n.g.visible=true;n.g.position.set(0,0,0);n.g.rotation.y=0;crowdMotionR10.pose(n,2,1,'stroll',.24,0);const shots={};let tris=0,meshes=0,face='',atlas=false;n.model.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(o.userData?.r94Face)face=o.userData.r94Face;if(o.userData?.r98Atlas)atlas=true;}});for(const mode of ['face','full']){const close=mode==='face',c=new T.PerspectiveCamera(close?35:43,665/402,.05,30);c.position.set(0,ap.h*(close?.92:.62),close?-.80:-2.85);c.lookAt(0,ap.h*(close?.88:.49),0);renderer.render(scene,c);context.finish();shots[mode]=renderer.domElement.toDataURL('image/png');}n.g.visible=false;return {id,lite,role:ap.role,face,atlas,tris,meshes,shots};}""",[id,lite]);
   for mode,uri in result.pop('shots').items():Image.open(BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB').resize((665,402),Image.Resampling.LANCZOS).save(D/f'{key}-{id}-{mode}.png')
   out[str(id)]=result;print(key,result,flush=True)
  (D/f'{key}.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));assert not errors,errors;p.close()
 b.close()
