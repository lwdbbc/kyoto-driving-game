import json,pathlib,sys,os
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv("KYOTO_PROOF_DIR","r32-speed-proof"));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':900,'height':430},device_scale_factor=1,has_touch=True,is_mobile=True); errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8537/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print("ready",flush=True)
 def menu(route=None,mode='auto'):
  p.evaluate('toggleMenu(true)')
  if route:p.locator('#r31OutboundRoute').select_option(route)
  if mode=='auto':p.locator('#autoDriveR31').check()
  else:p.locator('#assist').set_checked(mode=='semi')
  p.locator('#resume').click()
 # Use the actual game entry. Set a reproducible initial traffic-free location
 # for a narrow measurement; all following movement is the real physics.
 def location(dir,rangeid,dist,kmh=0):
  return p.evaluate("""([dir,id,dist,kmh])=>{reset(false);start();let r=loopR26.commercialRanges.find(q=>q.id===id),m=dir>0?r.lo+dist:r.hi-dist,q=loopR26.point(m);if(dir<0){q.x+=4.1*cos(q.a);q.s+=4.1*sin(q.a);q.a+=PI;}Object.assign(state,{x:q.x,s:q.s,a:q.a,v:kmh/3.6,turn:true,clock:29});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);return {range:r,x:q.x,s:q.s,a:q.a,m};}""",[dir,rangeid,dist,kmh])
 def samples(n,dir,id,stopAt=None):
  return p.evaluate("""([n,dir,id,stopAt])=>{const r=loopR26.commercialRanges.find(q=>q.id===id),arr=[];let error=state.errors,contacts=0,over=0,maxStep=0,last=state.v;
   for(let i=0;i<n;i++){step(.05);let q=loopR26.project(state.x,state.s,true);if(!q)break;let m=q.m,dist=dir>0?m-r.lo:r.hi-m,v=state.v*3.6,k=speedLimit(state),acc=(state.v-last)/.05;last=state.v;maxStep=max(maxStep,abs(acc));if(state.contact)contacts++;if(v>k+.05)over++;
    if(i%4===0||i===n-1)arr.push({t:state.time,dist,v,k,acc,gas:state.gas,brake:state.brake,target:r28Speed.cap(state)*3.6,x:state.x,s:state.s});
    if(stopAt!==null&&dist>=stopAt)break;if(state.errors>error)break;
   }return {samples:arr,errors:state.errors,contacts,over,maxStep,enabled:r31Autopilot.enabled,assisted,infractions:trip.infractions};}""",[n,dir,id,stopAt])
 for dir in [1,-1]:
  for kind in ['auto','semi']:
   name=f'clear-{kind}-{dir}'
   rangeid='sannen' if dir==1 else 'ninen'
   loc=location(dir,rangeid,-58,38.5)
   menu('new' if dir<0 else None,kind)
   if kind=='semi':p.keyboard.down('KeyW')
   data=samples(1200,dir,rangeid,140)
   if kind=='semi':p.keyboard.up('KeyW')
   data['setup']=loc
   (out/f'{name}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
   print(name, 'errors',data['errors'],'contacts',data['contacts'],'over',data['over'],'maxStep',data['maxStep'],'last',data['samples'][-1],flush=True)
   assert not data['errors'] and not data['contacts'] and not data['over'] and not data['infractions'], data
   a=data['samples'];enter=[x for x in a if 0<=x['dist']<2];leave=[x for x in a if 108<=x['dist']<110]
   assert enter and leave and max(x['v'] for x in enter)<=20.05 and min(x['acc'] for x in a if -35<x['dist']<1)>-2
   p.evaluate('render()');p.screenshot(path=str(out/f'{name}.png'))
 for name,dist,start,n in [('clear-manual20',25,14,100),('clear-manual40',125,35,130)]:
  loc=location(1,'ninen',dist,start);menu(mode='manual');p.keyboard.down('KeyW')
  data=samples(n,1,'ninen');p.keyboard.up('KeyW')
  data['setup']=loc
  (out/f'{name}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
  print(name,'errors',data['errors'],'contacts',data['contacts'],'max speed',max(s['v'] for s in data['samples']),'infractions',data['infractions'],flush=True)
  assert not data['errors'] and not data['contacts'] and not data['assisted'] and not data['enabled']
  # R35 supersedes R32 free manual overspeed economy: unrestricted movement remains,
  # but sustained >=120% in the 20 zone must be charged once; 40→43 is only a warning.
  assert [i['code'] for i in data['infractions']]==(['fast'] if name.endswith('20') else []),data
  assert max(x['v'] for x in data['samples'])>(20.5 if name.endswith('20') else 40.5)
  p.evaluate('render()');p.screenshot(path=str(out/f'{name}.png'))
 # Capture warning and entry from actual camera (both travel directions)
 for dir in [1,-1]:
  for dist in [-58,-8]:
   loc=location(dir,'ninen',dist);p.evaluate('for(let i=0;i<4;i++)render()');p.screenshot(path=str(out/f'clear-sign-{dir}-{dist}.png'))
 print('errors',errs,flush=True);(out/'errors.json').write_text(json.dumps(errs));assert not errs;b.close()
