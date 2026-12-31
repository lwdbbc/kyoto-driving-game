"""Normal URL, real WebKit RAF and actual mouse/keyboard driving inputs.
Linux WPE mobile-equivalent viewport, not iPhone hardware. No player pose,
traffic, incident or police state writes.
"""
import os, time, json,math,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','/tmp/r90-natural'));D.mkdir(exist_ok=True,parents=True)
URL=os.environ['KYOTO_TEST_URL'];policy=os.getenv('KYOTO_POLICY','cooperate');assert '#capture' not in URL
def angle(x): return (x+math.pi)%(2*math.pi)-math.pi
with sync_playwright() as pw:
 b=pw.webkit.launch(headless=True)
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e),flush=True)));p.goto(URL,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 # Actual input, not #capture, no explicit step() or position mutation.
 p.locator('#assistBtn').tap()
 print('start state',p.evaluate('({x:state.x,s:state.s,assist:assisted,auto:r31Autopilot.enabled,mode:trip.mode,recording,viewport:[innerWidth,innerHeight,visualViewport.width,visualViewport.height],nativeTouch})'),flush=True)
 held=set(); wheel_down=False
 def center(sel):
  r=p.locator(sel).bounding_box();return (r['x']+r['width']/2,r['y']+r['height']/2)
 wheel=center('#rimPad');gas=center('#footGas');brake=center('#footBrake');print('controls',wheel,gas,brake,flush=True)
 def dispatch(*args):pass
 def inputs(axis,acc,stop):
  global wheel_down
  if not wheel_down:
   p.mouse.move(*wheel);p.mouse.down();wheel_down=True
  p.mouse.move(wheel[0]-axis*60.35,wheel[1])
  target={'w'} if acc else {'s'} if stop else set()
  for k in held-target:p.keyboard.up(k)
  for k in target-held:p.keyboard.down(k)
  held.clear();held.update(target)
 def snap():
  return p.evaluate("""()=>{const q=state,c=trip.flags.r35Case;return {t:trip.time,x:q.x,s:q.s,a:q.a,v:q.v*3.6,gear:q.gear,assisted,auto:r31Autopilot.enabled,inputs:[touchDrive.axis,touchDrive.gas,touchDrive.brake],clock:q.clock,contact:q.r54ContactKind,limit:speedLimit(q),ai:{x:ai.x,s:ai.s,v:ai.v,d:ai.d,gone:ai.gone},cars:r54CollisionCars(q).map(x=>({x:x.x,s:x.s,a:x.a,v:x.v,isPolice:!!x.isPolice})).filter(x=>Math.hypot(x.x-q.x,x.s-q.s)<35),walk:walkers.map(w=>({x:w.wx,s:w.ws,cross:!!w.crossing,visible:w.person.root.visible})),people:r45NearbyPeople(q,20).map(w=>({x:w.x,s:w.s,source:w.source})),rows:trip.infractions.map(r=>({code:r.code,actual:!!r.actualImpact,where:r.where})),stage:c?.stage,flight:!!c?.r65Chasing,crash:trip.flags.r52Crash?.phase,body:!!r62Incident.body(q),police:impoundScene.active,policePos:[impoundScene.x,impoundScene.s],escape:trip.flags.r38Pursuit?.r83Escapes||0,rediscovered:trip.flags.r38Pursuit?.r83Rediscovered||0,support:!!r35Enforcement.supportPose(),raised:r62Incident.driverOutside(),officer:impoundOfficer.root.visible,ended:trip.ended,notice:document.getElementById('notice').textContent,audit:trip.flags.r86Audit||[]}}""")
 trace=[];lastprint=-100;wall=time.monotonic(); first=False;hit_at=None;mode='approach'
 try:
  for i in range(1600):
   z=snap();trace.append(z)
   if i%20==0:(D/'progress.json').write_text(json.dumps(trace,ensure_ascii=False))
   t=z['t']; v=z['v']; x=z['x'];s=z['s']; a=z['a']; clock=z['clock']
   if t-lastprint>3 or z['rows'] and not first:
    print('STATE',i, {k:z[k] for k in ['t','x','s','a','v','clock','inputs','contact','rows','stage','police','officer','ended']},'walk',z['walk'],'near',z['cars'][:3],flush=True);lastprint=t
    if z['rows']:first=True
   if any(r['code']=='pedestrianHit' for r in z['rows']) and hit_at is None:
    hit_at=t;mode='cooperate' if policy=='cooperate' else 'depart'
    print('NATURAL HIT',z,flush=True);p.screenshot(path=str(D/'impact.jpg'),type='jpeg',quality=82)
   if mode=='cooperate':
    inputs(0,False,True)
    if z['stage']=='review' and not (D/'officer.jpg').exists():p.screenshot(path=str(D/'officer.jpg'),type='jpeg',quality=82)
    if z['stage']=='released' or z['ended']:p.screenshot(path=str(D/'post.jpg'),type='jpeg',quality=82);break
   elif mode in ('depart','flight','stop'):
    if z['flight'] and mode=='depart':mode='flight';p.screenshot(path=str(D/'flight.jpg'),type='jpeg',quality=82)
    if z.get('escape') and not (D/'patrol.jpg').exists():p.screenshot(path=str(D/'patrol.jpg'),type='jpeg',quality=82)
    if z.get('rediscovered') and not (D/'rediscovered.jpg').exists():p.screenshot(path=str(D/'rediscovered.jpg'),type='jpeg',quality=82);mode='stop'
    if mode=='stop':inputs(0,False,True)
    else:
     target=22 if mode=='depart' else 58;look=max(4.2,abs(v)/3.6*.7);tx=-2.05;ts=s+look
     if mode=='flight':
      geo=p.evaluate("""()=>{const p=state,g=loopR26.project(p.x,p.s,true);if(!g||g.off>12||p.s<=255)return null;
       return {target:r35Enforcement.pose({key:'loop',dir:-1,lo:12,hi:loopR26.length-12},g.m-max(4.5,abs(p.v)*.9),0),bend:abs(angleDiff(loopR26.point(g.m+9).a,loopR26.point(g.m-9).a))}}""")
      if geo:tx,ts=geo['target']['x'],geo['target']['s']
      if s<258 or x>-55:target=min(target,42 if s<258 else 23)
      if geo and geo['bend']>.10:target=min(target,19+max(0,.5-geo['bend'])*24)
      for o in z['cars']:
       if o.get('isPolice'):continue
       f=(o['s']-s)*math.cos(a)-(o['x']-x)*math.sin(a);l=(o['x']-x)*math.cos(a)+(o['s']-s)*math.sin(a)
       if 0<f<30 and abs(l)<2.5:target=min(target,3.6*math.sqrt(max(0,(o['v']**2 if math.cos(angle(o['a']-a))>.65 else 0)+4*max(0,f-8))))
     axis=max(-.95,min(.95,angle(math.atan2(x-tx,ts-s)-a)*3.8))
     inputs(axis,v<target-.5,v>target+.65)
    if z['stage']=='review' and not (D/'officer.jpg').exists():p.screenshot(path=str(D/'officer.jpg'),type='jpeg',quality=82)
    if z['ended']:p.screenshot(path=str(D/'post.jpg'),type='jpeg',quality=82);break
   if mode!='approach':
    if time.monotonic()-wall>720:break
    p.wait_for_timeout(100);continue
   if z['ended'] or time.monotonic()-wall>540:break
   # progress across bridge to the real crosswalk with natural traffic intact.
   # lane center, keep a safe gap from lead until near crossing, then target a real moving walker.
   tx=-2.05
   ahead=[c for c in z['cars'] if c['s']>s and abs(c['x']-x)<2.25]
   gap=min([c['s']-s for c in ahead],default=100)
   target=34 if s<178 else 11
   if 178<s<211:
    opposite=any(c['s']>s-8 and c['s']<s+28 and abs(c['x']-2.05)<2.15 for c in z['cars'])
    tx=-2.05 if opposite and x<0 else 2.05
    if opposite and x<0:target=min(target,max(0,(gap-7)*2))
   elif s<178 and gap<12:target=min(target,max(0,(gap-5)*2.7))
   if s>204:
    tx=2.05
    walking=[w for w in z['walk'] if w['cross'] and .4<w['x']<4.6 and w['s']>s+1]
    if walking:
     w=min(walking,key=lambda w:w['s']);tx=max(1,min(3.2,w['x']));target=16
    else:target=0 if s>214 else min(9,max(3,(216-s)*1.2))
   look=max(5,abs(v)/3.6*.8); goal=math.atan2(x-tx,look)
   delta=angle(goal-a);axis=max(-.92,min(.92,delta*3.2))
   inputs(axis,v<target-.6,v>target+.6)
   p.wait_for_timeout(100)
 finally:
  try:p.mouse.up();p.screenshot(path=str(D/'last.jpg'),type='jpeg',quality=80)
  except:pass
  (D/'trace.json').write_text(json.dumps(trace,ensure_ascii=False))
  print('FINAL', {k:trace[-1].get(k) for k in ['t','s','x','rows','stage','police','officer','crash','ended']} if trace else {},flush=True);b.close()
  if not trace or errors:raise AssertionError(errors)
  if policy=='cooperate':assert trace[-1]['stage']=='released' and not trace[-1]['ended'] and any(q['officer'] for q in trace) and any(r['code']=='pedestrianHit' and r['actual'] for r in trace[-1]['rows']),trace[-1]
  else:assert trace[-1]['ended'] and trace[-1]['raised'] and any(q['flight'] for q in trace),trace[-1]
