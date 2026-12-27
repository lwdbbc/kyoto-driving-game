"""Actual browser B junction: 4 vehicle movements, separate WALK phase,
audited static facilities, proof of occupancy gate and south-arm traversal.
No iPhone device claim. Used with #capture to freeze the normal animation.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
D=Path(os.getenv('KYOTO_PROOF_DIR','r38-b-crosswalk'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8645/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-700,s:270,a:PI/2,go:true,turn:true,v:0,gear:1,engine:true,hand:false,time:1,clock:1});syncModels(0);document.getElementById('standard').click();for(let i=0;i<12;i++)render()}""")
 result=p.evaluate("""()=>{const j=r37BJunction.stats,sh=r37BShops.stats;let roadHits=0,samples=0,shopHits=0,overlap=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.s0<b.s1&&a.s1>b.s0;
   for(const rect of [...j.waitAreas,...j.cornerFurniture]){for(let u=0;u<=1.00001;u+=.05)for(let v=0;v<=1.00001;v+=.05){
     const l=(u-.5)*rect.w,f=(v-.5)*rect.d,x=rect.x+l*cos(rect.a)-f*sin(rect.a),s=rect.s+l*sin(rect.a)+f*cos(rect.a);samples++;roadHits+=+roadPointClear(x,s);
   }shopHits+=sh.footprints.filter(o=>overlap(o,rect)).length;}
   let vehicleGreens=[0,0,0,0],pedGreens=0,overlapCount=0,allRedPed=0,clear={time:0,x:-690,s:300,a:PI};for(let i=0;i<240;i++){
    clear.time=i*.25;let g=[0,1,2,3].map(d=>loopR26.aspect(clear,d)),w=loopR26.pedestrianAspect(clear);
    g.forEach((v,k)=>vehicleGreens[k]+=+(v===0));pedGreens+=+(w===0);
    overlapCount+=+(g.filter(x=>x===0).length>1||w===0&&g.some(x=>x!==2));if(clear.time>=48&&g.every(x=>x===2))allRedPed++;
   }
   const blocked={time:48.2,x:-700,s:270,a:PI/2},clearLater={time:48.2,x:-700,s:270,a:PI/2},revoked={time:48.2,x:-702,s:248,a:0};
   const blockedResult=loopR26.pedestrianAspect(blocked),blockedEarly=loopR26.pedestrianAspect(clearLater);
   Object.assign(clearLater,{x:-702,s:248,a:0,time:51});const late=loopR26.pedestrianAspect(clearLater);
   const freeResult=loopR26.pedestrianAspect(revoked);Object.assign(revoked,{x:-702,s:261,time:48.5});const intrusion=loopR26.pedestrianAspect(revoked);
   Object.assign(revoked,{x:-702,s:248,time:49.1});const regrant=loopR26.pedestrianAspect(revoked);
   return {j,shops:sh.built,shopHits,samples,roadHits,vehicleGreens,pedGreens,overlapCount,allRedPed,blockedResult,blockedEarly,late,freeResult,intrusion,regrant,sights:sights.length,period:loopR26.signalPeriod,gl:!!context};}""")
 print('GEOMETRY',json.dumps(result,ensure_ascii=False),flush=True)
 assert len(result['j']['crossings'])==4 and len(result['j']['pedestrianHeads'])==len(result['j']['waitAreas'])==8 and not result['j']['buildFailures'],result
 assert len(result['j']['approachMarks'])==4 and len(result['j']['cornerFurniture'])==4,result
 assert result['shops']==8 and not result['shopHits'] and not result['roadHits'] and result['sights']==10 and result['gl'],result
 assert result['period']==60 and result['vehicleGreens']==[36]*4 and result['pedGreens']==40 and result['allRedPed']==48 and not result['overlapCount'],result
 assert (result['blockedResult'],result['blockedEarly'],result['late'],result['freeResult'],result['intrusion'],result['regrant'])==(2,2,2,0,2,2),result
 # Same fixed inspection camera as the R37 comparison.
 p.evaluate("""()=>{const y=gradeY(700);driverCam.position.set(-674,y+37,-235);driverCam.lookAt(V(-700,y,-271));driverCam.fov=57;driverCam.updateProjectionMatrix();sky.position.copy(driverCam.position);cinema.draw(driverCam)}""");p.screenshot(path=str(D/'inspection.png'))
 # Actual legal normal-driving north approach, with walk green and all car
 # lights red. The scene shows the physical wait pads, not an AI rendering.
 for d in [0,1,2,3]:
  r=p.evaluate("""d=>{reset(false);start();setAssist(false,true);let h=d===0?665:738;let a=d===0?bearing(h):bearing(h)+PI;let q=d<2?{x:-h,s:d===0?lineS(h):downLineS(h),a}:d===2?{x:-697.9,s:307,a:PI}:{x:-702.2,s:234,a:0};Object.assign(state,{...q,go:true,turn:true,v:0,gear:1,engine:true,hand:false,time:d*12+1});syncModels(0);for(let i=0;i<2;i++)render();return roadFits(state)}""",d)
  assert r;p.screenshot(path=str(D/f'approach-{d}.png'))
 r=p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-697.9,s:291,a:PI,go:true,turn:true,v:0,gear:1,engine:true,hand:false,time:48.5});syncModels(0);for(let i=0;i<3;i++)render();return {road:roadFits(state),walk:r37BJunction.stats.pedestrianAspect,vehicles:[0,1,2,3].map(d=>loopR26.aspect(state,d))}}""")
 assert r=={'road':True,'walk':0,'vehicles':[2,2,2,2]},r;p.screenshot(path=str(D/'walk-day.png'))
 p.evaluate("""()=>{applyAtmosphere('dusk',false);for(let i=0;i<3;i++)render()}""");p.screenshot(path=str(D/'walk-night.png'))
 # Physically drive the reserve lane through the additional WALK phase,
 # wait at red, then cross its own next green. Existing R37 path retained.
 r=p.evaluate("""()=>{reset(false,1);Object.assign(state,{x:-702,s:234,a:0,go:true,turn:true,clock:35,time:47,v:0});setAssist(true,true);keys.KeyW=true;touchDrive.gas=true;
 let wait=0,waitWalk=0,bad=0,contact=0,conflict=0,cross=null,prev=state.s,i;
 for(i=0;i<6000&&!(state.s>279&&Math.abs(state.x+702)<4)&&!trip.ended;i++){
  step(.04);if(state.v<.15&&loopR26.waitB(state)){wait++;if(state.time%60>=48)waitWalk++;}
  contact+=+state.contact;bad+=+!roadFits(state);conflict+=+([0,1,2,3].filter(d=>loopR26.green(state,d)).length>1);
  if(prev<254&&state.s>=254)cross={time:state.time,aspect:loopR26.aspect(state,3),x:state.x,s:state.s};prev=state.s;
 }
 keys.KeyW=false;touchDrive.gas=false;return {wait,waitWalk,contact,bad,conflict,cross,i,x:state.x,s:state.s,errors:state.errors,infractions:trip.infractions,ok:state.s>279&&Math.abs(state.x+702)<4};}""")
 print('WALK-SOUTH-DRIVE',json.dumps(r,ensure_ascii=False),flush=True);assert r['ok'] and r['wait']>0 and r['waitWalk']>0 and r['cross']['aspect']==0 and not r['contact'] and not r['conflict'] and not r['bad'] and not r['infractions'] and not r['errors'],r
 result['southDrive']=r;result['pageErrors']=errors;(D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));assert not errors;b.close()
