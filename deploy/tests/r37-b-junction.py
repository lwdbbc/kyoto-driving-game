from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64
out=Path(os.getenv('KYOTO_PROOF_DIR','r37-b-junction-proof'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8588/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 print('ENTRY',p.evaluate('({version:KYOTO_ASSET_VERSION,context:!!context,sights:sights.length})'),flush=True)
 data=p.evaluate("""()=>{let rows=[];for(let s=236;s<=299;s++){let r='';for(let x=-725;x<=-675;x++)r+=roadPointClear(x,s)?'X':'.';rows.push({s,r});}return {rows,oldPoles:[[-706,265.8],[-694,274.9],[-694.5,273.8],[-705.2,263.8]].map(([x,s])=>({x,s,road:roadPointClear(x,s)})),positions:[665,680,689,700,713,728,738].map(d=>({d,s:centerS(d),line:lineS(d),down:downLineS(d),span:roadSpan(d)}))};}""")
 (out/'mask.json').write_text(json.dumps(data,indent=2));print('MASK',data['oldPoles'],data['positions'],flush=True)
 for dir in [0,1,2,3]:
  shot=p.evaluate("""dir=>{reset(false);setAssist(false,true);const d=dir===0?665:738, a=dir===0?bearing(d):bearing(d)+PI;
   const q=dir<2?{x:-d,s:dir===0?lineS(d):downLineS(d),a}:dir===2?{x:-697.9,s:307,a:PI}:{x:-702.2,s:234,a:0};
   Object.assign(state,{...q,go:true,turn:true,v:0,gear:1,engine:true,hand:false,time:dir*12+1});syncModels(0);document.getElementById('standard').click();for(let i=0;i<3;i++)render();
   return {road:roadFits(state),camera:driverCam.position.toArray(),fov:driverCam.fov,pose:q,aspect:[0,1,2,3].map(d=>loopR26.aspect(state,d)),data:renderer.domElement.toDataURL('image/png')};}""",dir)
  (out/f'approach-{dir}.png').write_bytes(base64.b64decode(shot.pop('data').split(',')[1]));print('SHOT',dir,shot,flush=True)
 data=p.evaluate("""()=>{const q={x:-700,s:270,a:PI/2,go:true,turn:true,time:1};Object.assign(state,q);syncModels(0);for(let i=0;i<3;i++)render();let y=gradeY(700);driverCam.position.set(-674,y+37,-235);driverCam.lookAt(V(-700,y,-271));driverCam.fov=57;driverCam.updateProjectionMatrix();sky.position.copy(driverCam.position);cinema.draw(driverCam);return renderer.domElement.toDataURL('image/png');}""")
 (out/'inspection.png').write_bytes(base64.b64decode(data.split(',')[1]))
 if p.evaluate("typeof r37BJunction!=='undefined'"):
  stats=p.evaluate("""()=>({stats:r37BJunction.stats,bad:r37BJunction.stats.footprints.filter(r=>{for(let x=r.x-r.r;x<=r.x+r.r+1e-6;x+=.2)for(let s=r.s-r.r;s<=r.s+r.r+1e-6;s+=.2)if(roadPointClear(x,s))return true;return false;}),signals:[0,9.5,10.5,12,21.5,24,33.5,36,45.5,46.5].map(time=>({time,phases:[0,1,2,3].map(d=>loopR26.aspect({time},d))}))})""")
  metrics=p.evaluate("""()=>{const a=r37BJunction.stats,lights=[],greens=[0,0,0,0];let overlaps=0;for(let t=0;t<48;t+=.25){const p={time:t},v=[0,1,2,3].map(d=>loopR26.aspect(p,d));v.forEach((x,i)=>{if(x===0)greens[i]++;});if(v.filter(x=>x===0).length>1)overlaps++;}
    return {greens,overlaps,signClear:a.boards.every(b=>r37BJunction.rectClear(b.x,b.s,b.a,b.w,b.d)),reserveClear:!!a.reserve&&r37BJunction.rectClear(a.reserve.x,a.reserve.s,a.reserve.a,a.reserve.w,a.reserve.d)&&!roadPointClear(a.reserve.x,a.reserve.s),headsOnRoad:a.heads.map(h=>roadPointClear(h.x,h.s)),pavement:{rough:r37BJunction.pavement().roughness,roughMap:!!r37BJunction.pavement().roughnessMap},northSouthGeometry:[-702.05,-697.95].flatMap(x=>Array.from({length:237},(_,i)=>({x,s:219+i*.25}))).filter(q=>!roadFits({...q,a:0})).length};}""")
  stats['metrics']=metrics
  print('JUNCTION',json.dumps(stats,ensure_ascii=False),flush=True);(out/'stats.json').write_text(json.dumps(stats,indent=2,ensure_ascii=False))
  assert not stats['bad'] and len(stats['stats']['boards'])==len(stats['stats']['heads'])==4 and not stats['stats']['buildFailures'] and metrics['signClear'] and metrics['reserveClear'] and all(metrics['headsOnRoad']) and metrics['greens']==[36,36,36,36] and not metrics['overlaps'] and not metrics['northSouthGeometry'],stats
  for dir in [0,1,2,3]:
   shot=p.evaluate("""dir=>{reset(false);setAssist(false,true);const d=dir===0?678:727,a=dir===0?bearing(d):bearing(d)+PI;
      const q=dir<2?{x:-d,s:dir===0?lineS(d):downLineS(d),a}:dir===2?{x:-697.9,s:299,a:PI}:{x:-702.2,s:243,a:0};
      Object.assign(state,{...q,go:true,turn:true,v:0,gear:1,engine:true,hand:false,time:dir*12+1});syncModels(0);applyAtmosphere('day',false);for(let i=0;i<3;i++)render();return {road:roadFits(state),camera:driverCam.position.toArray(),fov:driverCam.fov,data:renderer.domElement.toDataURL('image/png')};}""",dir)
   (out/f'near-{dir}.png').write_bytes(base64.b64decode(shot.pop('data').split(',')[1]));print('NEAR',dir,shot,flush=True)
  night=p.evaluate("""()=>{applyAtmosphere('dusk',false);for(let i=0;i<4;i++)render();return {atmos:currentAtmos,night:skyUniforms.nightAmt.value,data:renderer.domElement.toDataURL('image/png')};}""")
  (out/'night-south.png').write_bytes(base64.b64decode(night.pop('data').split(',')[1]));print('NIGHT',night,flush=True);assert night['atmos']=='dusk' and night['night']>.99

 print('ERRORS',errs,flush=True);assert not errs;b.close()
