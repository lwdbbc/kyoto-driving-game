import json,os,pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','r37-b-shops-proof'));out.mkdir(parents=True,exist_ok=True)
url=os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:8573/index.html#capture')
baseline_url=os.environ.get('KYOTO_BASELINE_URL')
builds=['before','after'] if baseline_url or os.environ.get('KYOTO_COMPARE_DISABLED_B_SHOPS')=='1' else ['after']
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 rows=[]
 for build in builds:
  p=browser.new_page(viewport={'width':1000,'height':540},device_scale_factor=1);errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  if build=='before' and not baseline_url:p.route('**/r37-b-shops.js?*',lambda r:r.fulfill(status=200,body="'use strict';",content_type='text/javascript'))
  p.goto(baseline_url if build=='before' and baseline_url else url,wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
  p.evaluate("start(); qualityMode='high'; state.go=true; ai.gone=true; render();")
  points={'east':[-672,None,None],'south':[-702.05,233,0],'north':[-697.9,307,3.14159265]}
  for mood in ['day','dusk']:
   for name,pt in points.items():
    if mood=='dusk' and name=='north':continue
    info=p.evaluate("""([pt,mood])=>{
      applyAtmosphere(mood,false);let [x,s,a]=pt;if(s==null){s=lineS(-x);a=bearing(-x)}
      Object.assign(state,{x,s,a,v:0,time:25,go:true,turn:true,r26Active:false,r27NorthTurn:false,r27Return:false,r26Complete:false});
      positionCar(player,x,s,a);for(let i=0;i<12;i++)render();
      return {x,s,a,road:roadPointClear(x,s),gl:!!context,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,mode:currentAtmos,shops:typeof r37BShops==='undefined'?null:r37BShops.stats}
    }""",[pt,mood])
    p.screenshot(path=str(out/f'{build}-{name}-{mood}.png'),timeout=120000)
    row=dict(build=build,scene=name,mood=mood,**info);rows.append(row);print(json.dumps(row),flush=True)
  # Separate explicit close inspection from an on-road location. Drive camera position
  # retained, but looking deliberately toward the shop from the roadway.
  if build=='after':
   for name,x,s,target in [('gofuku',-695.6,284,[-682,294.6]),('nail',-704.2,284,[-718,294.6])]:
    info=p.evaluate("""([x,s,target])=>{
     applyAtmosphere('day',false);Object.assign(state,{x,s,a:0,v:0,time:25,go:true,turn:true,r26Active:false});
     positionCar(player,x,s,0);for(let i=0;i<3;i++)render();
     driverCam.fov=43;driverCam.updateProjectionMatrix();driverCam.position.set(x,gradeY(-x)+2.25,-s);driverCam.lookAt(V(target[0],gradeY(-target[0])+2.2,-target[1]));sky.position.copy(driverCam.position);
     cinema.draw(driverCam);return {road:roadPointClear(x,s),camera:'on-road shop-facing QA (not normal driving camera)'};
    }""",[x,s,target])
    p.screenshot(path=str(out/f'after-inspect-{name}.png'),timeout=120000);assert info['road'],info;print(name,info,flush=True)
  print(build,'errors',errors,flush=True);rows.append({'build':build,'errors':errors});p.close()
 (out/'results.json').write_text(json.dumps(rows,indent=2))
 browser.close()
assert all(not r.get('errors') for r in rows),rows
after=[r for r in rows if r.get('build')=='after' and 'scene' in r]
assert len(after)==5
for r in after:
 assert r['road'] and r['gl'],r
 shops=r['shops'];assert shops['built']==8 and not shops['rejected'] and shops['roadHits']==shops['pagodaHits']==0 and shops['walkwayPatches']>=6,shops
 assert len({t['kind'] for t in shops['types']})==len({t['name'] for t in shops['types']})==len({t['roof'] for t in shops['types']})==8,shops
 for i,a in enumerate(shops['footprints']):
  for b in shops['footprints'][i+1:]:
   assert min(a['x1'],b['x1'])<=max(a['x0'],b['x0']) or min(a['s1'],b['s1'])<=max(a['s0'],b['s0']),(a,b)
