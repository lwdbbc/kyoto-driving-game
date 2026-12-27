"""Actual game entry: investigate a reachable registered solid road fixture,
compare the same input with R44, check reverse release and wall-safe pedestrian
projection. Optional natural route test should be run separately. No iPhone claims.
Run after server for integrated R45 and, optionally, R44 baseline.
"""
import json,os,pathlib,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','/tmp/r45-collision-proof'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 errs=[]
 def open_page(url):
  page=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  page.on('pageerror',lambda e:errs.append(str(e)));page.on('crash',lambda:errs.append('crash'))
  page.goto(url,wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  return page
 q=open_page(os.environ['KYOTO_TEST_URL'])
 # Exercise live exterior pedestrian rigs, not a fabricated actor. Use
 # current scene's registered building/fixture footprints at each sample.
 peopleAudit=[]
 for region in ['gion','koshi','ninen']:
  q.evaluate("""r=>{const pos=r==='gion'?[-2,178,0]:r==='koshi'?[-240,lineS(240),bearing(240)]:[-618,318,-PI/2];const [x,s,a]=pos;reset(false);start();Object.assign(state,{x,s,a,go:true,gear:1,v:0,turn:x<-10,time:36});external=true;qualityMode='standard';resize();syncModels(0);for(let i=0;i<4;i++)render()}""",region)
  q.wait_for_timeout(500)
  for j in range(3):
   info=q.evaluate("""j=>{state.time=36+j*4;setTraffic(state.time,35);render();const roots=[...gionCrowd.people.map(r=>r.node?.g),...routeLife.activeRigs().map(r=>r.rig.g),...idlePeople.map(r=>r.m.root),...bridgeStrollers.map(r=>r.m.root)].filter(g=>g?.visible&&g.parent?.visible!==false);
    const bad=[];for(const g of roots){const q=g.getWorldPosition(V());if(!r45Solid.walkerClear(q.x,q.y,q.z,.30))bad.push([q.x,q.y,q.z]);}
    return {x:state.x,s:state.s,t:state.time,visible:roots.length,bad,context:!context.isContextLost()}}""",j)
   peopleAudit.append(info)
   q.wait_for_timeout(150)
 (D/'live-people-audit.json').write_text(json.dumps(peopleAudit,ensure_ascii=False,indent=2))
 print('LIVE PEOPLE',sum(p['visible'] for p in peopleAudit),'possible overlaps',sum(len(p['bad']) for p in peopleAudit),flush=True)
 assert all(p['context'] for p in peopleAudit)
 meta=q.evaluate("""()=>{const records=r45Solid.records,counts={};for(const o of records)counts[o.kind]=(counts[o.kind]||0)+1;
 const candidates=[];
 for(const o of records.filter(o=>o.kind!=='building'&&Math.abs(o.y-(gradeY(-o.x)+garageDepth(-o.x,o.s)))<1.0)){
   for(let ai=0;ai<24;ai++){
    const a=ai*Math.PI/12;
    // Test a square-on pole contact at a real location. Both starting and
    // penetrating poses must fit the DRIVABLE road envelope, so a curb alone
    // cannot falsely account for the observed stopping behaviour.
    const front=2.42+o.r;
    const pose=f=>({x:o.x+sin(a)*f,s:o.s-cos(a)*f,a});
    const near=pose(front-.15),start=pose(front+1.0);
    if(!roadFits(start)||!roadFits(near)||fixtureContactDepth(start,o)>0||fixtureContactDepth(near,o)<.05)continue;
    if(r45Solid.near(start.x,start.s,gradeY(-start.x)+garageDepth(-start.x,start.s),5).some(c=>c!==o&&fixtureContactDepth(start,c)>0))continue;
    if([...Array(10).keys()].some(i=>!roadFits(pose(front+1-i*.12))))continue;
    candidates.push({fixture:o,start,near,angle:a});break;
   }
 }
 let pedestrian=null;
 for(const wall of records.filter(o=>o.kind==='building')){
  for(const [u,v] of [[wall.w*.5-.07,0],[-wall.w*.5+.07,0],[0,wall.d*.5-.07],[0,-wall.d*.5+.07]]){
   const x=wall.x+u*cos(wall.a)-v*sin(wall.a),s=wall.s+u*sin(wall.a)+v*cos(wall.a);
   const fixed=r45Solid.safeWalker(x,wall.y+.16,-s,x,-s),depth=r45Solid.pointDepth(x,s,wall,.38);
   if(depth>0&&fixed&&r45Solid.walkerClear(fixed.x,fixed.y,fixed.z)&&!roadPointClear(fixed.x,-fixed.z)){
    pedestrian={wall,requested:{x,s},depth,fixed,safe:true,inDrive:false};break;
   }
  }if(pedestrian)break;
 }
 return {counts,stats:r45Solid.stats,candidates:candidates.slice(0,40),pedestrian};
 }""")
 print('FIXTURES',meta['counts'],'reachable',len(meta['candidates']),'pedestrian',meta['pedestrian'],flush=True)
 (D/'fixture-inventory.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
 assert meta['pedestrian'] and meta['pedestrian']['depth']>0 and meta['pedestrian']['safe'] and not meta['pedestrian']['inDrive'],meta
 # Some fixtures are outside curb-limited drive envelope; those cannot be
 # used for an honest penetration reproduction. No manufactured obstacle.
 if not meta['candidates']:
  print('No square-on reachable real fixture; investigate lateral contacts, not a fabricated object.',flush=True);b.close();raise SystemExit(3)
 fixture=next((a for a in meta['candidates'] if a['fixture']['kind']=='utility' and abs(a['fixture']['s']-247)>.1),meta['candidates'][0])
 def run(page,name):
  page.evaluate("""p=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};reset(false,1);start();setAssist(false,true);Object.assign(state,{...p.start,go:true,gear:1,hand:false,v:2.6,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true,gas:1});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';external=true;qualityMode='standard';resize();syncModels(0);render()}""",fixture)
  res=page.evaluate("""o=>{let hit=0,trace=[],maxD=-99;keys.KeyW=true;
   for(let i=0;i<60;i++){step(.025);let dx=o.x-state.x,ds=o.s-state.s,l=ds*cos(state.a)-dx*sin(state.a),w=dx*cos(state.a)+ds*sin(state.a),qx=abs(w)-.92,qz=abs(l)-2.42;
     const depth=o.r-(Math.hypot(max(qx,0),max(qz,0))+min(max(qx,qz),0));maxD=max(maxD,depth);if(state.contact)hit++;trace.push({x:state.x,s:state.s,v:state.v,depth,contact:state.contact});}
   keys.KeyW=false;syncModels(0);render();return {hit,maxD,trace,last:{x:state.x,s:state.s,v:state.v,a:state.a},ctx:!context.isContextLost()}}""",fixture['fixture'])
  page.screenshot(path=str(D/f'{name}-fixture-contact.png'),timeout=120000)
  retreat=None
  if name=='after':
   retreat=page.evaluate("""()=>{const a={x:state.x,s:state.s};state.gear=-1;state.gas=0;keys.KeyW=true;for(let i=0;i<80;i++)step(.025);keys.KeyW=false;return {distance:Math.hypot(state.x-a.x,state.s-a.s),contact:state.contact,v:state.v}}""")
   assert res['hit']>0 and res['maxD']<=.003 and retreat['distance']>.2,(res,retreat)
  return {**res,'retreat':retreat}
 after=run(q,'after');q.close()
 base=os.getenv('KYOTO_BASE_URL')
 before=run(open_page(base),'before') if base else None
 if before:assert before['maxD']>.05,before
 result={'fixture':fixture,'before':before,'after':after,'errors':errs}
 (D/'fixture-contact.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 print('CONTACT',fixture['fixture'], 'after',after['hit'],after['maxD'],after['retreat'],'before',None if not before else before['maxD'],'errors',errs,flush=True)
 assert not errs
 b.close()
