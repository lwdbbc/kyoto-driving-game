from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
ACTIVE=os.getenv('ACTIVE')=='1'
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 if ACTIVE:
  source=(Path(__file__).parent/'r99-voluntary-surrender.py').read_text()
  harness=source.split(" p.evaluate('''",1)[1].split("''')",1)[0]
  for id in ('#help','#eco','#closeSettings','#assistBtn'):p.locator(id).evaluate('e=>e.click()')
  p.evaluate(harness)
  admission=[]
  for i in range(140):
   q=p.evaluate("r91Manual('count-flight-stop',150,false)");admission+=q['log']
   if q['q']['flight']:break
  assert q['q']['flight'] and not q['q']['ended'],q['q']
  (D/'admission.json').write_text(json.dumps({'trace':admission,'final':q['q']},ensure_ascii=False))
 init=p.evaluate("""(active)=>{if(!active)reset(false);start();setAssist(false,true);r31Autopilot.takeover();resetPhoneInput();releaseDriveKeys();keys={};
 const range=r104FuelNetwork||(r104FuelNetwork=r104BuildFuelNetwork());
 let candidate=null;
 for(let m=range.boundaryB;m<range.boundaryA;m+=.1){
  const pose=loopR26.point(m),est=r104FuelPath(pose);
  if(!est.route.includes('A 路口')||est.turnaround)continue;
  if(!candidate||est.distance>candidate.est.distance)candidate={m,pose,est};
 }
 const {m,pose}=candidate;
 Object.assign(state,{...pose,go:true,v:0,gas:0,brake:0,steer:0,gear:1,engine:true,hand:false,r26Active:true,home:false,returning:true});
 const c=trip.flags.r35Case;
 if(!active)trip.flags.r35Case={r65Chasing:true,r92FlightAt:trip.time-90};
 const est=r104FuelEstimate(state,.00011);trip.flags.r35Case=c;
 trip.fuel=est.threshold-.01;
 trip.flags.r104Fuel={movingPerM:.00011,at:-Infinity};
 if(active){
  // Controlled START fixture only; real pursuit proof from the admission
  // remains, unit begins 32 m behind in the real lane. No later pose writes.
  const z=loopR26.point(m-32);
  if(!roadFits(z))throw Error('initial patrol not road fit');
  Object.assign(impoundScene,z,{v:0,active:true});positionCar(impoundCar,z.x,z.s,z.a);
  const f=r35Enforcement.frame(z,true);if(f){c.policeKey=f.key;c.policeDir=f.dir;c.policeM=f.m;c.lane=0;}
 }
 const startedAt=trip.time;

 const track=[];
 for(let z=m;z<=range.boundaryA;z+=.4){const q=loopR26.point(z);if(q.s<238.8&&q.x>0)break;track.push(q);}
 const x0=2.15,s0=238.8,r=8.8;
 track.push({x:x0,s:s0,a:PI});
 for(let theta=.04;theta<PI/2;theta+=.04)track.push({x:x0-r*(1-cos(theta)),s:s0-r*sin(theta),a:PI-theta});
 for(let d=6.65;d<350;d+=.4)track.push({x:-d,s:lineS(d),a:bearing(d)});
 const fit=track.filter(q=>!roadFits(q)).slice(0,10);
 const marks=[...track];window.rangeTrack=marks;
 const held={W:false,S:false};
 const controls=(axis,gas,brake)=>{touchDrive.axis=axis;touchDrive.wheel=true;for(const [k,v] of Object.entries({W:gas,S:brake}))if(held[k]!==v){held[k]=v;KyotoControls.press('Key'+k,v);}};
 let cursor=0,mode='drive',shadowFuel=trip.fuel,total=0,peakK=0,maxExcess=0,contacts=0,bad=0,frames=0;
 const snapshot=()=>({t:trip.time,elapsed:trip.time-startedAt,active:r35Enforcement.activeFlight(),stage:trip.flags.r35Case?.stage,officer:impoundOfficer.root.visible,hands:r62Incident.driverOutside(),fuelFactor:r104FlightFactor(),x:state.x,s:state.s,a:state.a,k:abs(state.v)*3.6,limit:speedLimit(state),fuel:trip.fuel,shadowFuel,warning:r104FuelWarning(state),cursor,mode,fit:roadFits(state),contacts,bad,infractions:trip.infractions.length,end:trip.ended,entry:state.entry,parked:state.parked,gear:state.gear,pumpReady:inBay(state,spotBy('gas')),peakK,maxExcess,total});
 window.runRange=(n)=>{let rows=[];for(let i=0;i<n&&!trip.ended;i++){
  const g=state,before={x:g.x,s:g.s,v:g.v};
  if(active&&contacts>20&&abs(g.v)<.1)mode='blocked';
  if(mode==='blocked'){controls(0,false,true);}
  if(mode==='drive'&&canEnter(g,spotBy('gas'))&&-g.x>265&&g.s<260){
   controls(0,false,true);touchDrive.wheel=false;touchDrive.axis=0;setAssist(true,true);chooseStop(g);mode='parking';
  }
  if(mode==='parking'){
   const parked=inBay(g,spotBy('gas'))&&abs(g.v)<.001;
   if(parked){controls(0,false,false);mode='done';break;}
   controls(0,true,false);touchDrive.wheel=false;g.returning=false;
  }else if(mode!=='blocked'){
   let near=1e9,idx=cursor;for(let j=max(0,cursor-6);j<min(marks.length,cursor+100);j++){
    const q=marks[j],d=Math.hypot(q.x-g.x,q.s-g.s);if(d<near){idx=j;near=d;}}
   cursor=idx;let j=idx,l=0,lgoal=max(4.0,abs(g.v)*.9);
   while(j<marks.length-1&&l<lgoal){let u=marks[j],v=marks[++j];l+=Math.hypot(u.x-v.x,u.s-v.s);}
   const target=marks[j],angle=angleDiff(Math.atan2(g.x-target.x,target.s-g.s),g.a);
   let axis=sat(angle*3.3,-.96,.96);
   let pace=speedLimit(g)/3.6-.35;let distanceAhead=0;for(let k=idx+1;k<min(marks.length,idx+170);k++){const a=marks[k-1],b=marks[k];distanceAhead+=Math.hypot(a.x-b.x,a.s-b.s);if(distanceAhead>65)break;const cap=max(.3,speedLimit({...g,...b})/3.6-.45);pace=min(pace,sqrt(cap*cap+2*1.05*max(0,distanceAhead-4)));}
   if(abs(g.x)<28&&g.s>220||-g.x<15&&g.s<246&&g.s>225)pace=min(pace,2.2);
   if(g.x<-125&&g.s<300&&!loopR26.branch(g))pace=min(pace,hillSpeed(-g.x));
   // Ordinary traffic and real junction controller govern the manual drive.
   pace=min(pace,loopR26.capFor(g,pace));
   if(abs(g.x)<6&&g.s>=240&&g.s<280&&cos(g.a)<-.65&&signalState.phase!==0)pace=min(pace,max(0,(g.s-249)*.85));
   for(const o of r54CollisionCars(g)){
    const z=o.c||o,dx=z.x-g.x,ds=z.s-g.s,front=ds*cos(g.a)-dx*sin(g.a),side=dx*cos(g.a)+ds*sin(g.a);
    if(front>0&&front<30&&abs(side)<2.25)pace=min(pace,max(0,(front-9)*.58+max(0,(z.v||0)*cos(angleDiff(z.a||0,g.a)))));
   }
   for(const w of walkers){const h=w.person.root;if(!h?.visible)continue;const dx=h.position.x-g.x,ds=-h.position.z-g.s,front=ds*cos(g.a)-dx*sin(g.a),side=dx*cos(g.a)+ds*sin(g.a);if(front>0&&front<14&&abs(side)<1.6)pace=min(pace,max(0,(front-5)*.65));}
   controls(axis,g.v<pace-.08,g.v>pace+.12||pace<.1);
  }
  step(.025);const use=r104FuelUse(g,.025,before,R104_FUEL.flightEnd);shadowFuel-=use.used;total+=use.ds;
  peakK=max(peakK,abs(g.v)*3.6);maxExcess=max(maxExcess,abs(g.v)*3.6-speedLimit(g));
  contacts+=+g.contact;bad+=+!roadFits(g);frames++;
  if(frames%40===0)rows.push(snapshot());
  if(mode==='done'||trip.ended||bad>5||(!active&&contacts>20))break;
 }
 return {rows,last:snapshot()};};
 render();return {candidate,est,fit,actual:roadFits(state),point:marks.length,startedAt,actualFuel:trip.fuel,warning:r104FuelWarning(state)};
 }""",ACTIVE)
 print('init',json.dumps(init,ensure_ascii=False),flush=True)
 (D/'range-start.json').write_text(json.dumps(init,ensure_ascii=False,indent=2))
 p.screenshot(path=str(D/'range-start.png'),timeout=120000)
 logs=[]
 for i in range(120):
  q=p.evaluate('runRange(200)');logs+=q['rows'];last=q['last'];print(i,json.dumps({k:last[k] for k in ['t','x','s','k','limit','shadowFuel','fuel','cursor','mode','contacts','bad','infractions']},ensure_ascii=False),flush=True)
  (D/'range-continuous.json').write_text(json.dumps({'initial':init,'trace':logs,'final':last,'errors':errs},ensure_ascii=False,indent=2))
  if last['mode']=='done' or last['end'] or (not ACTIVE and last['contacts']>20) or last['bad']>5:break
 print('final',last,flush=True)
 p.evaluate('render()');p.screenshot(path=str(D/'range-arrival.png'),timeout=120000)
 if not ACTIVE: assert last['mode']=='done' and last['shadowFuel']>0 and last['bad']==0 and last['contacts']==0 and last['infractions']==0,last
 else: assert last['fuel']>0 and not errs,last
 b.close()
