"""Continuous start-to-outcome manual fictional game regression. Ordinary input handlers and natural traffic, no state/position writes. #capture is deterministic clock only; KYOTO_REAL_RAF=1 uses a normal URL and live WebKit clock. Neither is physical iPhone."""
import os, pathlib, json, time
from PIL import Image
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
policy=os.environ.get('KYOTO_POLICY','wrong-cooperate')
real=os.environ.get('KYOTO_REAL_RAF')=='1'
webkit=real or os.environ.get('KYOTO_WEBKIT')=='1'
with sync_playwright() as pw:
 b=pw.webkit.launch(headless=True) if webkit else pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True,**({'user_agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'} if webkit else {}))
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 if not webkit:p.locator('#help').tap();p.locator('#eco').tap();p.locator('#closeSettings').tap()
 p.locator('#assistBtn').tap()
 print('ENTRY',p.evaluate('({x:state.x,s:state.s,assisted,auto:r31Autopilot.enabled,recording,viewport:[visualViewport.width,visualViewport.height],mode:trip.mode})'),flush=True)
 p.evaluate('''()=>{const pad=el('rimPad'),box=pad.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2,id=444;
 const ev=(kind,z)=>new PointerEvent(kind,{pointerType:'mouse',pointerId:id,isPrimary:true,button:0,buttons:1,clientX:z,clientY:y,bubbles:true,cancelable:true});
 pad.dispatchEvent(ev('pointerdown',x));const held={W:false,S:false};
 const key=(k,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k.toLowerCase(),code:'Key'+k,bubbles:true,cancelable:true}));
 const drive=(axis,gas,brake)=>{pad.dispatchEvent(ev('pointermove',x-axis*max(54,min(86,kyotoLogicalSize().w*.082))));for(const [k,on] of Object.entries({W:gas,S:brake}))if(held[k]!==on){key(k,on);held[k]=on;}};
 const snap=()=>{const q=state,c=trip.flags.r35Case;return {t:trip.time,x:q.x,s:q.s,a:q.a,k:abs(q.v)*3.6,limit:speedLimit(q),assisted,auto:r31Autopilot.enabled,heading:r35Enforcement.frame(q,true),rows:trip.infractions.map(r=>({code:r.code,at:r.at,actual:!!r.actualImpact,relativeSpeed:r.relativeSpeed,where:r.where,severity:r.severity,proof:r.r92Risk||r.r91Risk,refusal:r.r91Refusal,nominal:r.nominal})),stage:c?.stage,flight:!!c?.r65Chasing,primary:impoundScene.active,police:[impoundScene.x,impoundScene.s],support:!!r35Enforcement.supportPose(),extra:!!r35Enforcement.r62ExtraPose(),officer:impoundOfficer.root.visible,raised:r62Incident.driverOutside(),ended:trip.ended,notice:el('notice').textContent,hudCue:el('impoundBanner').dataset.r58Cue,hudPulse:el('impoundBanner').dataset.r36Pulse,audit:trip.flags.r86Audit||[],contact:q.r54ContactKind,audio:{context:r40PoliceAudio.stats().context,hailCount:r40PoliceAudio.stats().hailCount,hailEvents:r40PoliceAudio.stats().hailEvents}}};
 let mode='approach',lastTrace=-1,stage=null,flightAt=0,hornAt=-999,laneWrong=false;
 window.r91Manual=(policy,n,real)=>{const log=[];for(let i=0;i<n&&!trip.ended;i++){
 const q=state,c=trip.flags.r35Case,k=abs(q.v)*3.6,t=trip.time,look=max(4.5,abs(q.v)*.8);
 if(c&&!c.done&&mode==='approach')mode=policy.includes('flight')?'refuse':'stop';
 if(c?.r65Chasing&&mode==='refuse'){mode='flight';flightAt=t;}
 if(mode==='flight'&&t-flightAt>16)mode='boxed';
 let tx=-2.05,ts=q.s+look,target=policy.startsWith('speed')||policy==='minor-speed'?64:28;
 const g=r35Enforcement.frame(q,true);
 if((policy.startsWith('wrong')||policy.startsWith('repeat'))&&mode==='approach'&&q.s>35&&q.s<(policy.startsWith('repeat')?196:177)){
   const first=trip.infractions.find(r=>r.code==='wrong'),repeating=policy.startsWith('repeat')&&!!first,recover=repeating&&t-first.at<5.2;
   const cars=r54CollisionCars(q),oncoming=cars.filter(o=>abs(o.x-2.05)<2.1&&o.s>q.s-4&&o.s<q.s+(repeating?55:74)),lead=cars.some(o=>abs(o.x+2.05)<2.1&&o.s>q.s&&o.s<q.s+36);
   if(recover){laneWrong=false;target=12;}else if(!laneWrong&&!oncoming.length&&!lead)laneWrong=true;
   if(repeating&&!laneWrong)target=12;
   if(laneWrong&&oncoming.some(o=>o.s-q.s<27))laneWrong=false;
   if(laneWrong)tx=2.05;
 }
 if(policy==='minor'||policy==='count-cooperate'){
   target=36;
   if(q.s>35&&(policy==='count-cooperate'?trip.infractions.filter(r=>r.code==='horn').length<3:!trip.infractions.some(r=>r.code==='horn'))&&t-hornAt>3&&!hasHornEmergency(q)){
      hornAt=t;key('Space',true);key('Space',false);window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space',bubbles:true}));}
   if(policy==='minor'&&trip.infractions.some(r=>r.code==='horn'))target=0;
 }
 if(policy==='minor-speed'&&trip.infractions.some(r=>r.code==='fast'))mode='minor-stop';
 if(mode==='stop'||mode==='boxed'||mode==='minor-stop'){drive(0,false,true);}
 else{
   if(mode==='refuse')target=policy==='wrong-flight'?29:60;else if(mode==='flight')target=45;
   if(q.s>255&&loopR26.project(q.x,q.s,true).off<12){
    const h=loopR26.project(q.x,q.s,true),v=r35Enforcement.pose({key:'loop',dir:-1,lo:12,hi:loopR26.length-12},h.m-look,0);tx=v.x;ts=v.s;
    const bend=abs(angleDiff(loopR26.point(h.m+9).a,loopR26.point(h.m-9).a));
    target=(policy.startsWith('speed')||policy==='minor-speed')&&mode==='approach'?speedLimit(q)*(policy==='minor-speed'?1.26:1.60):mode==='refuse'?(policy==='wrong-flight'?29:55):mode==='flight'?45:26;
    if(q.x>-55)target=min(target,23);if(bend>.10)target=min(target,19+max(0,.5-bend)*24);
   }else if(q.s>178&&q.s<255)target=min(target,17);
   const ahead=r54CollisionCars(q).filter(o=>!o.isPolice).map(o=>({f:(o.s-q.s)*cos(q.a)-(o.x-q.x)*sin(q.a),l:o.x-tx,v:o.v||0,same:cos(angleDiff(o.a,q.a))>.65})).filter(o=>o.f>0&&o.f<50&&abs(o.l)<2.1);
   for(const o of ahead)target=min(target,3.6*sqrt(max(0,(o.same?o.v*o.v:0)+4.8*max(0,o.f-7))));
   const want=Math.atan2(q.x-tx,ts-q.s),axis=sat(angleDiff(want,q.a)*3.8,-.95,.95);drive(axis,k<target-.5,k>target+.65);
 }
 if(!real){step(.01);if(i%12===0){r62Incident.render(state);r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.12);r28Nature.update(state);}}
 if(t-lastTrace>=.35||stage!==c?.stage){log.push({...snap(),mode});stage=c?.stage;lastTrace=t;}
 if(c?.stage==='released'||policy==='minor'&&trip.infractions.some(r=>r.code==='parking'))break;
 }return {q:{...snap(),mode},log};};}''')
 trace=[];seen=set();last=-99;start=time.monotonic()
 for i in range(2500 if real else 160):
  d=p.evaluate('([p,n,r])=>r91Manual(p,n,r)',[policy,1 if real else 250,real]);q=d['q'];trace.extend(d['log']);tag=(q.get('stage') or 'none')+'-'+q['mode']+'-rows'+str(len(q['rows']))
  if tag not in seen or q['t']-last>5:
   print(policy,{k:q[k] for k in ['t','x','s','k','rows','mode','flight','primary','support','officer','ended']},flush=True);last=q['t']
  if tag not in seen and os.getenv('KYOTO_SKIP_SHOTS')!='1':
   if not real:p.evaluate('render()')
   path=D/(tag+'.jpg');p.screenshot(path=str(path),type='jpeg',quality=83,timeout=30000)
   # Preserve a captured black/compositor transition rather than using it
   # as evidence of the visible patrol. A separate later frame is saved.
   if real:
    with Image.open(path) as im:
     pix=list(im.convert('RGB').crop((int(im.width*.28),int(im.height*.25),int(im.width*.72),int(im.height*.65))).resize((64,32)).getdata())
     black=sum(max(rgb)<12 for rgb in pix)/len(pix)>.88
    if black:
     print('BLACK_CAPTURE',tag,'retaining original; retry after normal RAF',flush=True);p.wait_for_timeout(250);p.screenshot(path=str(D/(tag+'-retry.jpg')),type='jpeg',quality=83,timeout=30000)
   if q['ended']:
    p.wait_for_timeout(800);p.screenshot(path=str(D/'settlement.jpg'),type='jpeg',quality=83,timeout=30000)
  seen.add(tag)
  (D/'results.json').write_text(json.dumps({'trace':trace,'final':q,'errors':errors},ensure_ascii=False),encoding='utf8')
  if real:p.wait_for_timeout(120)
  if q['ended'] or q.get('stage')=='released' or q['t']>150 or time.monotonic()-start>480 or policy=='minor' and any(r['code']=='parking' for r in q['rows']) or policy=='minor-speed' and q['k']<.3 and any(r['code']=='fast' for r in q['rows']):break
 assert not errors,errors
 assert trace and all(not z['assisted'] and not z['auto'] for z in trace)
 refusal=next((r for r in q['rows'] if r.get('refusal')),None)
 assert not any(r['actual'] and (not refusal or r['at']<=refusal['at'] or r['severity']=='major') for r in q['rows']),q
 if policy.startswith('minor'):assert q['rows'] and not any(z['primary'] or z['ended'] or z.get('stage') for z in trace),q
 else:
  assert any(r['code']==('wrong' if policy.startswith(('wrong','repeat')) else 'horn' if policy=='count-cooperate' else 'fast') and r.get('proof') for r in q['rows']),q
  if policy=='count-cooperate':assert sum(r['code']=='horn' for r in q['rows'])==3 and any(r.get('proof',{}).get('kind')=='minor-count' for r in q['rows'] if r.get('proof')),q
  assert any(z['primary'] and not z['flight'] and not z['support'] for z in trace),q
  arrived=next(a for a in q['audit'] if a['event']=='r92-primary-arrived');order=next(a for a in q['audit'] if a['event']=='dangerous-driving-stop-order');assert arrived['elapsed']<=5 and arrived['behind'] and order['elapsed']<=5,(arrived,order)
  if real:assert any(z['audio']['hailCount']>0 for z in trace),q
  if policy=='wrong-accelerate-flight':assert refusal and refusal['refusal']['kind']=='accelerate',refusal
  if policy=='wrong-flight':assert refusal and refusal['refusal']['kind']=='refusal' and 9.99<=refusal['refusal']['seconds']<=10.15,refusal
  if 'flight' in policy:
   p.locator('#impoundModal').wait_for(state='visible',timeout=15000)
   panel=p.locator('#impoundModal');(D/'settlement-text.txt').write_text(panel.inner_text(),encoding='utf8')
   if os.getenv('KYOTO_SKIP_SHOTS')!='1':p.screenshot(path=str(D/'settlement-visible.jpg'),type='jpeg',quality=87,timeout=30000)
   assert any('逃逸模式' in (z.get('hudCue') or '') for z in trace), 'escape cue missing'
   backup=next(a for a in q['audit'] if a['event']=='r92-support-arrived');assert backup['elapsed']<=5,backup
   assert q['ended'] and q['raised'] and q['officer'] and any(z['support'] for z in trace) and any(r.get('refusal') for r in q['rows']) and any(a['event']=='capture-end' and a.get('kind')=='boxed' for a in q['audit']),q
  else:assert q['stage']=='released' and not q['ended'] and any(z['officer'] for z in trace) and not any(z['flight'] or z['support'] for z in trace),q
 print('PASS',policy,flush=True);b.close()
