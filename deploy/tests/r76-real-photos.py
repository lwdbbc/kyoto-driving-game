from playwright.sync_api import sync_playwright
from pathlib import Path
import json, math, os
D=Path(os.environ.get("KYOTO_PROOF_DIR",str(Path.cwd()/"r28-proof")));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errs=[];q.on('pageerror',lambda e:(errs.append(str(e)),print('ERROR',e,flush=True)))
 q.goto(os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:8499/#capture'),wait_until='domcontentloaded',timeout=90000)
 q.wait_for_function("window.kyotoBoot?.ready===true",timeout=120000);q.wait_for_function("startupR20.allowed",timeout=20000)
 print('ENTRY',q.evaluate("({base:document.baseURI,version:KYOTO_ASSET_VERSION,sights:sights.length,context:!!context})"),flush=True)
 cdp=q.context.new_cdp_session(q)
 def reset():
  q.evaluate("""()=>{reset(false,1);Object.assign(state,{x:-2,s:199,a:0,go:true,turn:false,clock:35});setAssist(true,true);syncModels(0);render();window.hits=0;window.points=[];window.badNpc=0;window.prevContact=false;window.contactPos=[];window.phaseBad=0;window.speedByLimit={};window.speedOver=0;}""")
 def run(cond,n=18000,touch=False):
  if touch:
   r=q.locator('#footGas').bounding_box()
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
   assert q.evaluate('touchDrive.gas&&keys.KeyW')
  else:q.keyboard.down('w')
  result=q.evaluate("""([cond,n])=>{const test=new Function('return ('+cond+')');let i;for(i=0;i<n;i++){step(.04);let cap=speedLimit(state),kmh=Math.abs(state.v)*3.6;if(state.gear>0){speedByLimit[cap]=Math.max(speedByLimit[cap]||0,kmh);if(kmh>cap+.12)speedOver++;}if(state.contact){hits++;if(!prevContact)contactPos.push([state.x,state.s,state.a,state.v]);}prevContact=state.contact;
  if(i%8===0){updateLots(state);updatePatrol(state);for(const c of loopR26.trafficCars())if(!roadFits(c))badNpc++;if([0,1,2,3].filter(i=>loopR26.green(state,i)).length>1)phaseBad++;}
  if(i%50===0)points.push([state.x,state.s]);if(test()||trip.ended)break;}syncModels(0);return {cond:test(),i,x:state.x,s:state.s,a:state.a,v:state.v,gear:state.gear,home:state.home,branch:loopR26.branch(state),north:state.r27NorthTurn,contact:hits,contactPos,nav:navigate(state).head,infractions:trip.infractions.map(x=>[x.code,x.x,x.s]),end:trip.ended,time:trip.time,leg:trip.leg,km:trip.km,badNpc,phaseBad,speedByLimit,speedOver,traffic:loopR26.trafficStats,hill:hillMeetR24.stats,cars:loopR26.trafficCars().map(c=>({x:c.x,s:c.s,dir:c.dir,v:c.v,m:c.m,phase:c.phase}))}}""",[cond,n])
  if touch:
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   assert q.evaluate('!touchDrive.gas&&!keys.KeyW&&scrollX===0&&scrollY===0&&!document.querySelector("dialog[open]")')
  else:q.keyboard.up('w')
  print(result,flush=True);assert result['cond'] and not result['contact'] and not result['infractions'] and not result['phaseBad'] and not result['speedOver'];return result
 def shot(name):
  q.evaluate("()=>{for(let i=0;i<2;i++)render()}")
  q.screenshot(path=str(D/(name+'.png')),timeout=120000) if os.environ.get('KYOTO_ROUTE_SHOTS')=='1' else None
 def dump(name):
  data=q.evaluate("({drive:points,back:loopR26.points,old:outboundTrace.points,places:places.map(b=>({id:b.id,x:b.x,s:b.s})),final:{laps:trip.r27Laps,contact:hits,infractions:trip.infractions,km:trip.km,time:trip.time,badNpc,phaseBad,speedByLimit,speedOver,traffic:loopR26.trafficStats,hill:hillMeetR24.stats}})")
  json.dump(data,open(D/(name+'.json'),'w'));print(name,data['final'],flush=True)
 # Check all ten active sight entries and archived photo entries.
 catalog=q.evaluate("async()=>{await albumsReady;return {active:sights.map(b=>({id:b.id,count:albums[b.id].length,bay:inBay({x:b.x,s:b.s,a:b.angle},b)})),archives:archivedSites.map(b=>({id:b.id,count:albums[b.id].length})),previews:await Promise.all(['hachiman','ninen','sannen','peak'].map(async id=>{const v=localSet(id).find(i=>i.file==='r28-preview.webp');const r=await fetch(v.src);return {id,status:r.status,bytes:(await r.blob()).size}}))}}")
 print('CATALOG',catalog,flush=True);assert len(catalog['active'])==10 and all(x['count']>0 and x['bay'] for x in catalog['active']) and all(x['count']>0 for x in catalog['archives']) and all(x['status']==200 and x['bytes']>0 for x in catalog['previews'])
 # Independent site approaches, no simulated check-in writes or teleport
 # after the test starting positions; the real G/P/B/O UI performs parking and viewing.
 for id in ['ninen','sannen']:
  reset()
  q.evaluate("""id=>{const b=spotBy(id),d=b.d,old=!b.r26;
  Object.assign(state,{x:old?-(d-35):-d-35,s:old?lineS(d-35):loopR26.siteS(id),a:old?bearing(d-35):-PI/2,turn:true,go:true,clock:35,time:8});syncModels(0);render();}""",id)
  print('ENTRY CHECK',id,q.evaluate("({near:nearStop(state)?.id,can:canEnter(state,nearStop(state)),x:state.x,s:state.s})"),flush=True)
  q.keyboard.press('g');assert q.evaluate('state.entry')==id
  run("Math.abs(state.v)<.001&&inBay(state,spotBy('"+id+"'))",n=5000,touch=True)
  q.keyboard.press('p');q.keyboard.press('b');q.evaluate("()=>{for(let i=0;i<80;i++)step(.04);render();}")
  legal=q.evaluate("id=>tourR17.legal(spotBy(id))",id);assert legal
  q.keyboard.press('o')
  q.wait_for_function("!document.getElementById('goCheckin').disabled",timeout=20000)
  q.wait_for_function("id=>{const i=document.getElementById('goImage');return i.complete&&i.naturalWidth>0&&new URL(i.src).pathname.endsWith('/photos/'+id+'/r76-real-01.webp')}",arg=id,timeout=20000)
  q.locator('#goPause').click(force=True)
  assert q.locator('#goCaption').get_by_text('摄影署名与许可').count()==1
  q.screenshot(path=str(D/(id+'-real-photo.png')),timeout=120000)
  q.locator('#goNext').click(force=True)
  q.wait_for_function("id=>{const i=document.getElementById('goImage');return i.complete&&i.naturalWidth>0&&new URL(i.src).pathname.endsWith('/photos/'+id+'/r76-real-02.webp')}",arg=id,timeout=20000)
  q.screenshot(path=str(D/(id+'-real-photo-02.png')),timeout=120000)
  q.locator('#goCheckin').click(force=True)
  q.wait_for_function("id=>tourR17.has(id)",arg=id,timeout=20000)
  status=q.evaluate("id=>({id,legal:tourR17.legal(spotBy(id)),visited:trip.visited.includes(id),count:tourR17.count(),paid:trip.active.paid,photo:trip.photos[id]})",id)
  print('ACTUAL CHECKIN',status,flush=True);assert status['count']==1 and status['visited'] and status['paid']
  q.keyboard.press('Escape');q.keyboard.press('Escape')
 # Simulate a prior locally saved album: original preview plus a private upload.
 # No actual user data is read. Migration must persist both and not duplicate.
 q.evaluate("""async()=>{for(const id of ['ninen','sannen']){
   const preview=localSet(id).find(x=>x.file==='r28-preview.webp');
   const blob=await (await fetch(preview.src)).blob();
   const custom={file:'test-local.webp',title:'本地照片',info:'保留测试',seconds:8,blob};
   await storage('photos/'+id,[custom,preview]);
   await storage('r76-real-photos-v1/'+id,false);
 }}""")
 for _ in range(2):
  q.reload(wait_until='domcontentloaded',timeout=90000)
  q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  migrated=q.evaluate("""async()=>{await albumsReady;const out={};for(const id of ['ninen','sannen']){
    const saved=await storage('photos/'+id);out[id]=saved.map(x=>({file:x.file,blob:!!x.blob,title:x.title}));}return out;}""")
  for id,rows in migrated.items():
   assert [x['file'] for x in rows]==['r76-real-01.webp','r76-real-02.webp','test-local.webp','r28-preview.webp'],migrated
   assert rows[2]['blob'] and rows[2]['title']=='本地照片'
  print('MIGRATION',migrated,flush=True)
 print('ERRORS',errs,flush=True);assert not errs
 b.close()
