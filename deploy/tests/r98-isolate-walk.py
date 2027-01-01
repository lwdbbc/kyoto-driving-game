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
  result=p.evaluate("""()=>{const ap={...crowdAppearanceR12.profiles[8],lookID:8},n=gionCrowd.cloneWalker({kind:ap.kind,h:ap.h,w:ap.w,variant:8,offset:0,appearance:ap},false);n.g.visible=true;const c=new T.PerspectiveCamera(43,665/402,.05,30);c.position.set(2.85,1.00,-1.95);c.lookAt(0,.88,-.44);const seq=[];for(let i=0;i<4;i++){const phase=i*.25,time=2+phase*n.stride;n.g.position.z=-phase*n.stride;crowdMotionR10.pose(n,time,1,'stroll',phase,0);renderer.render(scene,c);context.finish();seq.push({phase,t:time,position:n.g.position.toArray(),left:n.bones.LeftFoot.getWorldPosition(new T.Vector3()).toArray(),right:n.bones.RightFoot.getWorldPosition(new T.Vector3()).toArray(),arm:n.bones.RightArm.quaternion.toArray(),stride:n.stride,img:renderer.domElement.toDataURL('image/png')});}return seq;}""")
  for i,item in enumerate(result):Image.open(BytesIO(base64.b64decode(item.pop('img').split(',')[1]))).convert('RGB').resize((665,402),Image.Resampling.LANCZOS).save(D/f'walk-{key}-{i}.png')
  (D/f'walk-{key}.json').write_text(json.dumps(result,indent=2));print(key,'walk rows',len(result),flush=True);assert not errors,errors;p.close()
 b.close()
