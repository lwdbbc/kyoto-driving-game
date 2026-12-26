import json,os,pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','r36-commerce-visual'));out.mkdir(parents=True,exist_ok=True)
url=os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:8571/#capture')
baseline_url=os.environ.get('KYOTO_BASELINE_URL')
baseline_path=os.environ.get('KYOTO_BASELINE_COMMERCE_JS')
base=pathlib.Path(baseline_path).read_bytes() if baseline_path else None
# Optional baseline: serve a separate exact accepted R35 URL, or intercept
# just its original shop module when testing against an isolated source copy.
builds=['before','after'] if baseline_url or base else ['after']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 rows=[]
 for build in builds:
  p=b.new_page(viewport={'width':1000,'height':540},device_scale_factor=1);errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  if build=='before' and base:p.route('**/r28-commerce.js?*',lambda r:r.fulfill(status=200,body=base,content_type='text/javascript'))
  p.goto(baseline_url if build=='before' and baseline_url else url,wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
  p.evaluate("start(); qualityMode='high'; state.go=true; ai.gone=true; gionCrowd.preloadShared(); gionShopLife.preloadShared(); render();")
  p.wait_for_function("['man-rig','woman-rig','business-rig'].every(k=>gionCrowd.sharedRig(k)&&gionCrowd.sharedLite(k))",timeout=120000)
  for mood in ['day','dusk']:
   for name,pt in {'ninen':[-623,318],'sannen':[-152,286]}.items():
    p.evaluate("""([pt,mood])=>{
      applyAtmosphere(mood,false);let [x,s]=pt,q=loopR26.project(x,s),o=loopR26.point(q.m);
      Object.assign(state,{x:o.x,s:o.s,a:o.a,v:0,time:25,go:true,turn:true,r26Active:true,r27NorthTurn:false,r27Return:true,r26Complete:false});
      positionCar(player,state.x,state.s,state.a);for(let i=0;i<6;i++)render();
    }""",[pt,mood])
    p.wait_for_timeout(400)
    info=p.evaluate("""()=>{for(let i=0;i<8;i++)render();return {
      x:state.x,s:state.s,a:state.a,gl:!!context,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,mode:currentAtmos,
      visible:routeLife.stats.visible,looks:routeLife.stats.visibleIndividualLooks,near:routeLife.stats.nearRigs,far:routeLife.stats.farRigs,roles:routeLife.stats.behaviors,
      ageCounts:routeLife.stats.visibleAgeCounts,headOver:routeLife.stats.headOver45,
      commerce:{ninen:r28Commerce.stats.ninen,sannen:r28Commerce.stats.sannen,window:r28Commerce.stats.r36WindowInteriors,door:r28Commerce.stats.r36DoorInteriors,types:r28Commerce.stats.r36InteriorTypes,visitors:[r28Commerce.stats.ninenVisitors,r28Commerce.stats.sannenVisitors],detail:r28Commerce.stats.r32ActiveShops}
    };}""")
    p.screenshot(path=str(out/f'{build}-{name}-{mood}.png'),timeout=120000)
    row=dict(build=build,scene=name,mood=mood,**info);rows.append(row);print(json.dumps(row),flush=True)
  print(build,'errors',errors,flush=True);rows.append({'build':build,'errors':errors});p.close()
 (out/'results.json').write_text(json.dumps(rows,indent=2))
 b.close()
assert all(not row.get('errors') for row in rows),rows
after=[r for r in rows if r.get('build')=='after' and 'scene' in r]
assert len(after)==4
for r in after:
 assert r['gl'] and r['visible']>=14 and r['looks']==r['visible'] and r['headOver']==0,r
full=after[-1]['commerce'];assert (full['ninen'],full['sannen'],full['door'],full['window'],len(full['types']),full['visitors'])==(21,21,42,16,13,[39,42]),full
if len(builds)==2:
 prior={(r['scene'],r['mood']):r for r in rows if r.get('build')=='before' and 'scene' in r}
 for r in after:
  a=prior[r['scene'],r['mood']]
  assert r['visible']==a['visible'] and r['near']==a['near'] and r['far']==a['far'],(a,r)
  assert r['triangles']<=a['triangles']*1.07,(a,r)
