import asyncio,json,pathlib,os
from playwright.async_api import async_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True);UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']);p=await b.new_page(viewport={'width':402,'height':666},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
  release=asyncio.Event();releaseNear=asyncio.Event();intercept=asyncio.Event();errors=[]
  async def hold(route):
   intercept.set();await release.wait();await route.continue_()
  await p.route('**/people-r98-atlas.webp*',hold)
  async def holdNear(route):
   await releaseNear.wait();await route.continue_()
  await p.route('**/*-crowd.glb*',holdNear)
  p.on('pageerror',lambda e:errors.append(str(e)));p.on('crash',lambda:errors.append('crash'))
  await p.add_init_script("localStorage.setItem('kyoto.graphics.quality','high');sessionStorage.setItem('kyotoForceLandscape','1')")
  await p.goto(os.environ['KYOTO_URL']+'#capture',wait_until='domcontentloaded',timeout=180000);await p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=180000)
  await p.evaluate("()=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;paused=true;qualityMode='high';high=true;Object.assign(state,{x:-2.55,s:207.94,a:.0129,v:0,go:true,time:60,clock:28,turn:false,unit:-9999,oncoming:-9999,passPending:true});Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});positionCar(player,state.x,state.s,state.a);syncModels(0);applyAtmosphere('day',false);resize();render()}")
  await asyncio.wait_for(intercept.wait(),timeout=120)
  await p.wait_for_function("['man-rig','woman-rig','business-rig'].every(k=>gionCrowd.sharedLite(k))&&!gionCrowd.compactReady()",timeout=60000)
  await p.evaluate("()=>{for(let i=0;i<16;i++)gionCrowd.update(true,driverCam,new Map());render()}")
  before=await p.evaluate("""()=>{const active=gionCrowd.people.filter(v=>v.node?.g.visible);const ids=active.map(r=>r.appearance.lookID);const source=[];for(const k of ['man-rig','woman-rig','business-rig'])gionCrowd.sharedLite(k).scene.traverse(o=>{if(o.isSkinnedMesh)source.push(o);});window.auditShared={source,disposed:0,actors:new Map(active.map(a=>[a.appearance.lookID,{node:a.node,pos:a.node.g.position.clone(),phase:a.node.phase,skeleton:a.node.model.children[0]?.skeleton}]))};for(const o of source){o.geometry.addEventListener('dispose',()=>auditShared.disposed++);o.material.addEventListener('dispose',()=>auditShared.disposed++);}let sharedSkeleton=0;for(const a of active)a.node.model.traverse(o=>{if(o.isSkinnedMesh&&source.some(s=>s.skeleton===o.skeleton))sharedSkeleton++});return {visible:gionCrowd.stats.visible,total:active.length,fallback:active.filter(a=>a.node.awaitAtlas).length,faceReady:gionCrowd.compactReady(),ids,sharedSkeleton,sourceMeshes:source.length}}""");print('BEFORE',before,flush=True);assert before['total']>0 and before['fallback']>0 and not before['faceReady'] and before['sharedSkeleton']==0,before
  release.set();await p.wait_for_function('gionCrowd.compactReady()',timeout=120000)
  # Remain at the same stationary camera and promote the original model in place.
  after=await p.evaluate("""()=>{for(let i=0;i<65;i++)gionCrowd.update(true,driverCam,new Map());render();const active=gionCrowd.people.filter(v=>v.node?.g.visible);return {visible:gionCrowd.stats.visible,total:active.length,fallback:active.filter(a=>a.node.awaitAtlas).length,integrated:active.filter(a=>a.node.integratedFace).length,ids:active.map(a=>a.appearance.lookID),sharedDisposals:auditShared.disposed,sourceMeshes:auditShared.source.length,faceReady:gionCrowd.compactReady(),contextLost:context.isContextLost(),moving:gionCrowd.stats.moving,promoted:gionCrowd.stats.r101Promoted,sameInstances:active.filter(a=>auditShared.actors.get(a.appearance.lookID)?.node===a.node).length,maxPositionDelta:Math.max(...active.map(a=>auditShared.actors.get(a.appearance.lookID)?.pos.distanceTo(a.node.g.position)||0))}}""");print('AFTER',after,flush=True);assert after['faceReady'] and after['integrated']==after['total'] and after['fallback']==0 and after['sameInstances']==before['total']==after['total'] and after['sharedDisposals']==0 and not after['contextLost'] and not errors,(after,errors)
  (D/'atlas-fallback-and-recovery.json').write_text(json.dumps({'label':'Controlled Linux Chromium forced landscape; deliberately held optional face atlas network response; not physical phone','before':before,'after':after,'sharedIdentities':len(set(before['ids'])&set(after['ids'])),'errors':errors},indent=2));releaseNear.set();await b.close()
asyncio.run(main())
