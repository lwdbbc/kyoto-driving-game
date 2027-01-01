"""Continuous entry -> guided A/B direct route, read-only traffic telemetry.
Uses real menu handlers and the capture simulation clock, not physical iPhone.
No position writes or traffic suppression."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.locator('#help').tap();p.locator('#eco').tap();p.locator('#r31OutboundRoute').select_option('new');p.locator('#autoDriveR31').check();p.locator('#resume').tap()
 assert p.evaluate('state.go&&r31Autopilot.enabled&&!paused')
 rows=[]
 for j in range(280):
  now=p.evaluate("""()=>{let rows=[];for(let i=0;i<125;i++){
     step(.04);if(i%5===0){
      const q=state,fleet=r74Fleet(q).filter(o=>!o.c.isPolice&&!o.c.r74Parked&&o.key!=='patrol');
      const overlaps=[];
      for(let a=0;a<fleet.length;a++)for(let b=a+1;b<fleet.length;b++){
       const x=fleet[a].c,y=fleet[b].c,depth=carContactDepth(x,y);
       if(depth>.001)overlaps.push({a:typeof fleet[a].key==='string'?fleet[a].key:x.kind,b:typeof fleet[b].key==='string'?fleet[b].key:y.kind,depth});
      }
      const ring=loopR26.trafficCars(true).map(c=>({kind:c.kind,dir:c.dir,v:c.v,x:c.x,s:c.s,m:c.m,density:!!c.r99Density,visible:c.mesh.root.visible,d:Math.hypot(c.x-q.x,c.s-q.s)}));
      rows.push({t:trip.time,x:q.x,s:q.s,v:q.v*3.6,fit:roadFits(q),contact:q.contact,rows:trip.infractions.length,ended:trip.ended,ring,normal:fleet.filter(o=>Math.hypot(q.x-o.c.x,q.s-o.c.s)<60).length,police:r57PriorityUnits().length,overlaps,stats:typeof r99CivilianTraffic==='undefined'?null:{...r99CivilianTraffic.stats}});
     }
     if(state.contact||trip.ended||!r31Autopilot.enabled||-state.x>740)break;
    }return rows}""")
  rows.extend(now);last=rows[-1]
  if not (D/'density-visible.jpg').exists() and any(o['density'] and o['visible'] and o['d']<65 for o in last['ring']) and os.getenv('KYOTO_SKIP_SHOTS')!='1':
   p.evaluate('render()');p.screenshot(path=str(D/'density-visible.jpg'),type='jpeg',quality=84,timeout=45000)
  if j%8==0:print(j,last['t'],last['x'],last['s'],last['v'],'ring',len(last['ring']),'normal',last['normal'],flush=True)
  if last['contact'] or last['ended'] or -last['x']>738 or not p.evaluate('r31Autopilot.enabled'):break
 (D/'trace.json').write_text(json.dumps({'rows':rows,'errors':errors},ensure_ascii=False))
 assert rows and not errors and all(r['fit'] and not r['contact'] and not r['rows'] and not r['ended'] and not r['police'] and not r['overlaps'] for r in rows),rows[-1]
 assert -rows[-1]['x']>738,rows[-1]
 s=[r for r in rows if r['s']>265 and r['x']<-45]
 summary={'samples':len(rows),'seconds':last['t'],'ringSamples':len(s),'peakRingPhysical':max(len(r['ring']) for r in s),'meanRingPhysical':sum(len(r['ring']) for r in s)/len(s),'meanRingVisible':sum(sum(o['visible'] for o in r['ring']) for r in s)/len(s),'peakNearNormal':max(r['normal'] for r in s),'extraPresentSamples':sum(any(o['density'] for o in r['ring']) for r in s),'extraVisibleSamples':sum(any(o['density'] and o['visible'] for o in r['ring']) for r in s),'stats':last['stats']}
 (D/'summary.json').write_text(json.dumps(summary,indent=2))
 print('PASS',summary,flush=True)
 b.close()
