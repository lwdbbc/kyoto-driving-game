"""R62C: 11 matched scene poses from actual game entry. Terrain and road ray checks, registered solid checks, and real rendered frames; bounded browser samples, not an iPhone claim."""
import os,json,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(os.environ.get('KYOTO_PROOF_DIR','r45-terrain-proof'));OUT.mkdir(parents=True,exist_ok=True)
CASES=[
 ('01-A','({x:-2,s:219,a:0})'),
 ('02-mall',"(()=>{const b=spotBy('mall');return {...parkR31.samples(b,1,false).filter(q=>q.t<0).sort((a,b)=>Math.abs(a.t+5)-Math.abs(b.t+5))[0],entry:'mall',turn:true}})()"),
 ('03-gion','({x:-2,s:178,a:0})'),
 ('04-koshi','({x:-240,s:lineS(240),a:bearing(240),turn:true})'),
 ('05-garden','({x:-460,s:lineS(460),a:bearing(460),turn:true})'),
 ('06-bamboo','({x:-546,s:lineS(546),a:bearing(546),turn:true})'),
 ('07-hachiman','({x:-630,s:lineS(630),a:bearing(630),turn:true})'),
 ('08-B','({x:-679,s:lineS(679),a:bearing(679),turn:true})'),
 ('09-peak','({x:-932,s:271.8,a:PI/2,turn:true})'),
 ('10-ninen','(()=>{const q=loopR26.project(-618,318);return {...loopR26.point(q.m),turn:true,r26Active:true}})()'),
 ('11-sannen','(()=>{const q=loopR26.project(-145,286);return {...loopR26.point(q.m),turn:true,r26Active:true}})()'),
]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errs=[];page.on('pageerror',lambda e:(errs.append(str(e)),print('ERROR',e,flush=True)));page.on('crash',lambda:errs.append('crash'))
 page.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready===true&&startupR20.allowed',timeout=120000)
 page.evaluate("()=>{reset(false,1);setAssist(true,true);seasonR21.set('spring',false);applyAtmosphere('day',false);document.getElementById('standard').click();external=true;}")
 audit=[]
 for name,expr in CASES:
  if os.getenv("KYOTO_SCENE_ONLY") and name!=os.getenv("KYOTO_SCENE_ONLY"):continue
  page.evaluate("""expr=>{const pos=(new Function('return '+expr))();reset(false,1);Object.assign(state,{...pos,go:true,v:0,gear:1,time:36,turn:pos.turn||false});external=true;syncModels(0);for(let i=0;i<5;i++){state.time+=.025;render();}}""",expr)
  page.wait_for_timeout(350)
  data=page.evaluate("""name=>{
   let p=state;for(let i=0;i<3;i++){p.time+=.025;render();}
   const samples=[],add=(x,s)=>{if(roadPointClear(x,s))samples.push([x,s]);};
   for(let f=-4;f<=4;f++)for(let w of [-.75,0,.75])add(p.x-f*sin(p.a)+w*cos(p.a),p.s+f*cos(p.a)+w*sin(p.a));
   if(name.includes('mall'))for(let x=-84;x<=-46;x+=2)for(let s=213;s<233;s+=1)add(x,s);
   const ids={'03-gion':'gion','04-koshi':'coin','05-garden':'garden','06-bamboo':'street','07-hachiman':'hachiman','09-peak':'peak','10-ninen':'ninen','11-sannen':'sannen'};
   if(ids[name]){const b=spotBy(ids[name]);for(let x=b.x-10;x<=b.x+10;x+=2)for(let s=b.s-7;s<=b.s+7;s+=1.4)add(x,s);}
   scene.updateMatrixWorld(true);
   const grassMeshes=[],roads=[],roadMats=new Set([...roadSurfaceMats,r28Speed.stone('ninen'),r28Speed.stone('sannen')]);
   scene.traverseVisible(o=>{if(!o.isMesh)return;if([grass,greenGround,kyotoLawnMat].includes(o.material))grassMeshes.push(o);if(roadMats.has(o.material)||o.material.map?.image===asphaltCanvas)roads.push(o);});
   const r=new T.Raycaster(),bad=[];let maxHeight=-100;
   for(const [x,s] of samples){const expected=gradeY(-x)+garageDepth(-x,s);r.set(V(x,expected+50,-s),V(0,-1,0));const hit=r.intersectObjects(grassMeshes,false)[0];if(!hit)continue;const delta=hit.point.y-expected;maxHeight=max(maxHeight,delta);if(delta>.045)bad.push({x,s,delta:+delta.toFixed(3),material:hit.object.material===greenGround?'highland':hit.object.material===kyotoLawnMat?'lawn':'bank'});}
   // Probe lane footprint rather than decorative shoulder/parking grounds.
   const roadSamples=[],holes=[],wallHits=[],pY=gradeY(-p.x)+garageDepth(-p.x,p.s);
   for(let f=-4;f<=4;f+=2)for(let w of [-.75,0,.75]){
    const x=p.x-f*sin(p.a)+w*cos(p.a),s=p.s+f*cos(p.a)+w*sin(p.a);if(!roadPointClear(x,s))continue;
    const y=gradeY(-x)+garageDepth(-x,s);r.set(V(x,y+5,-s),V(0,-1,0));
    const hit=r.intersectObjects(roads,false).find(h=>abs(h.point.y-y)<.55);
    roadSamples.push({x,s,hit:!!hit,level:hit?hit.point.y-y:null});if(!hit)holes.push({x,s});
    for(const o of r45Solid.near(x,s,y,1,true))if(o.kind==='building'&&r45Solid.pointDepth(x,s,o,.06)>0)wallHits.push({x,s,o});
   }
   const fixtures=r45Solid.records.filter(o=>Math.hypot(o.x-p.x,o.s-p.s)<110&&['wall','shelter post','shelter glass','bench','planter','vending','building'].includes(o.kind));
   const blockedFixtures=fixtures.filter(o=>!r45Solid.walkerClear(o.x,o.y,-o.s,.25)).length;
   sky.position.copy(driverCam.position);cinema.draw(driverCam);
   return {png:renderer.domElement.toDataURL('image/png'),x:p.x,s:p.s,a:p.a,camera:driverCam.position.toArray(),quaternion:driverCam.quaternion.toArray(),context:!context.isContextLost(),samples:samples.length,roadSamples:roadSamples.length,holes,wallHits,fixtures:fixtures.length,blockedFixtures,turfHits:bad,maxTurfHeight:maxHeight,signs:typeof r28Speed.signPositions==='function'?r28Speed.signPositions().filter(q=>Math.hypot(p.x-q.x,p.s-q.s)<105).map(q=>({...q,inRoad:roadPointClear(q.x,q.s)})):[]};
  }""",name)
  (OUT/(name+'.png')).write_bytes(base64.b64decode(data.pop('png').split(',')[1]));data['case']=name;audit.append(data);(OUT/'audit.json').write_text(json.dumps(audit,indent=2,ensure_ascii=False));print(name,'samples',data['samples'],'turf',len(data['turfHits']),'max',data['maxTurfHeight'],'holes',len(data['holes']),'wallHits',len(data['wallHits']),'fixtures',data['blockedFixtures'],'/',data['fixtures'],'ctx',data['context'],flush=True)
 assert not errs,errs;assert all(a['context'] for a in audit);assert all(a['fixtures']==a['blockedFixtures'] for a in audit)
 if os.getenv('EXPECT_CLEAN')=='1':
  assert not any(a['turfHits'] for a in audit),[(r['case'],r['turfHits'][:4]) for r in audit if r['turfHits']]
  assert not any(a['holes'] or a['wallHits'] for a in audit),[(r['case'],r['holes'],r['wallHits']) for r in audit if r['holes'] or r['wallHits']]
 browser.close()
