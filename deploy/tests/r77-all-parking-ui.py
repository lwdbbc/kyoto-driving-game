"""Actual phone-size Chromium touch actions and existing physics for all 10 sights.
Each sight starts on its real approach, not a full-city loop or iPhone Safari.
At the mountain, exercise the unchanged reverse-assist ritual via actual touch."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
OWNER=os.getenv('KYOTO_OWNER_PHOTOS')=='1'
IDS=os.getenv('KYOTO_PARK_IDS','river,mall,gion,coin,garden,street,hachiman,ninen,sannen,peak').split(',')
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=browser.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 cdp=q.context.new_cdp_session(q);errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 owner_requests=[];q.on('request',lambda r:owner_requests.append(r.url) if '/photos/' in r.url and 'r85-user-' in r.url else None)
 q.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 if OWNER:
  catalog=q.evaluate("async()=>{await albumsReady;return sights.map(b=>({id:b.id,name:b.name,files:albums[b.id].map(x=>x.file)}))}")
  assert len(catalog)==10 and sum(len(x['files']) for x in catalog)==72,catalog
  byid={row['id']:row for row in catalog}
  assert len(byid['river']['files'])==8 and byid['ninen']['name']=='二年坂·三年坂' and len(byid['ninen']['files'])==5 and byid['ninen']['files'][-1]=='r76-real-01.webp' and byid['sannen']['name']=='高台寺' and len(byid['sannen']['files'])==7,catalog
  assert not owner_requests,owner_requests
 def shot(id,stage):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1' and id in ('garden','ninen','sannen','peak','river'):
   q.screenshot(path=str(D/(id+'-'+stage+'.png')),timeout=120000)
 def touch(code):
  q.locator('#contextAction[data-code='+code+']').tap(timeout=12000);q.evaluate('render()')
 def ui():
  return q.evaluate("""()=>{const visible=x=>!x.hidden&&x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden';
    const context=el('contextAction'),brake=el('footBrake'),r=context.getBoundingClientRect(),p=brake.getBoundingClientRect();
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return {context:visible(context)?context.dataset.code:'',disabled:context.disabled,contextLabel:context.innerText,contextHit:!!hit&&context.contains(hit),aboveBrake:!visible(context)||r.bottom<=p.top,
    getOut:visible(el('getOut')),sideActive:visible(el('sideStop'))&&!el('sideStop').disabled,reverse:visible(el('nextAction')),brake:visible(brake),settings:visible(el('autoTourR33')),
    actions:[...document.querySelectorAll('button[data-code]')].filter(x=>visible(x)&&!x.disabled).map(x=>({id:x.id,code:x.dataset.code})),
    goBack:visible(el('goBack')),returnCard:!![...document.querySelectorAll('.r18-return')].find(visible)};}""")
 def stage(code,down=None):
  info=ui();assert info['context']==code and not info['disabled'] and info['contextHit'] and info['aboveBrake'] and not info['sideActive'] and info['reverse'] and info['brake'],info
  assert len([a for a in info['actions'] if a['code']==code])==1,info
  if down is not None:assert info['getOut']==down,info
  return info
 def tick_until(condition,n=4500):
  return q.evaluate("""([cond,n])=>{const f=new Function('return ('+cond+')');let contacts=0,bad=0,i=0;for(;i<n&&!f()&&!trip.ended;i++){step(.04);contacts+=+state.contact;bad+=+!roadFits(state);}render();return {ok:f(),i,contacts,bad,x:state.x,s:state.s,v:state.v,a:state.a,gear:state.gear,hand:state.hand,entry:state.entry,stop:state.stopTime,mode:r31Autopilot.enabled,status:r31Autopilot.status,infractions:trip.infractions,ledger:trip.ledger}}""",[condition,n])
 def hold_pedal(selector):
  r=q.locator(selector).bounding_box();cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
 def release_pedal():cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 rows=[]
 for id in IDS:
  print('BEGIN',id,flush=True)
  if id=='peak':
   prep=q.evaluate("""()=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;start();const d=895;Object.assign(state,{x:-d,s:lineS(d),a:bearing(d),v:0,time:12,clock:35,turn:true,go:true});syncModels(0);const ok=r31Autopilot.setEnabled(true);render();return {ok}}""")
   assert prep['ok'],prep
   approach=tick_until("!r31Autopilot.enabled&&nearStage(state)&&abs(state.v)<.08")
   assert approach['ok'] and not approach['contacts'] and not approach['bad'],approach
   q.evaluate('render()');q.locator('#autoTourAction').tap();q.evaluate('render()');assert q.evaluate('assisted')
   q.locator('#nextAction').tap();q.evaluate('render()');assert q.evaluate('state.gear<0&&state.parkAssist')
   hold_pedal('#footGas')
   reverse=tick_until("state.reverseOK===true",4000);release_pedal()
   assert reverse['ok'] and not reverse['contacts'] and not reverse['bad'],reverse
   q.evaluate('render()');stage('P',False);touch('P');stage('B',False);touch('B')
  else:
   prep=q.evaluate("""id=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;start();
    const b=spotBy(id),path=parkR31.calculate(b,1,false),t=-path.far-(id==='river'?0:6),l=parkR31.lane(b,t-.02,1),r=parkR31.lane(b,t+.02,1),z=parkR31.lane(b,t,1);
    Object.assign(state,{x:z[0],s:z[1],a:Math.atan2(l[0]-r[0],r[1]-l[1]),v:0,time:12,clock:35,turn:id!=='river',go:true});
    syncModels(0);const ok=r31Autopilot.setEnabled(true);render();return {ok,ready:canEnter(state,nearStop(state)),spot:nearStop(state)?.id}}""",id)
   assert prep['ok'] and prep['ready'] and prep['spot']==id,prep
   stage('G',False);touch('G');assert q.evaluate('state.entry')==id
   # Full automatic guidance turns and brakes to zero, retaining the actual
   # parking footprint. Capture countdown *before* legal settlement.
   approach=tick_until("state.gear===0&&state.hand&&abs(state.v)<.001")
   print('PARK_APPROACH',id,approach,flush=True);assert approach['ok'] and not approach['contacts'] and not approach['bad'],approach
  countdown=ui();assert countdown['context']!='Y' and not countdown['getOut'] and countdown['brake'],countdown
  parked=tick_until("tourR17.legal(spotBy("+json.dumps(id)+"))",150)
  assert parked['ok'] and not parked['contacts'] and not parked['bad'] and not parked['infractions'] and len(parked['ledger'])==1,parked
  q.wait_for_function("!el('getOut').hidden",timeout=15000);parkedUI=stage('Y',True);shot(id,'park')
  before_req=len(owner_requests)
  q.locator('#getOut').tap();q.wait_for_function("showingTour&&el('goImage').naturalWidth>0&&!el('goCheckin').disabled",timeout=25000)
  if OWNER:
   assert not any('/photos/'+other+'/' in u for u in owner_requests[before_req:] for other in IDS if other!=id),owner_requests
   q.locator('#goPause').click(force=True)
   for j,file in enumerate(byid[id]['files']):
    q.wait_for_function("([id,file])=>{const i=el('goImage');return i.complete&&i.naturalWidth>0&&new URL(i.src).pathname.endsWith('/photos/'+id+'/'+file)}",arg=[id,file],timeout=25000)
    assert '实拍照片' in q.locator('#goCaption').inner_text() and '摄影署名与许可' not in q.locator('#goCaption').inner_text()
    if j==0:q.screenshot(path=str(D/(id+'-owner-album.png')),timeout=120000)
    if j+1<len(byid[id]['files']):q.locator('#goNext').click(force=True)
   print('OWNER ALBUM',id,byid[id]['name'],len(byid[id]['files']),flush=True)

  assert not ui()['getOut'];q.locator('#goCheckin').tap()
  q.wait_for_function("id=>tourR17.has(id)&&!el('r17TourPanel').hidden&&!!document.querySelector('.r18-return')",arg=id,timeout=30000)
  cardUI=ui();assert cardUI['returnCard'] and not cardUI['goBack'],cardUI;shot(id,'checked')
  q.locator('.r18-return').tap();q.wait_for_function("!showingTour&&el('getOut').hidden&&!history.state?.kyotoAlbum&&!window.kyotoAlbumBackPending",timeout=15000);q.evaluate('render()');assert q.evaluate("!el('notice').textContent.includes('已拦截边缘误触返回')")
  returnedUI=stage('Y',False);shot(id,'returned')
  if id=='garden':
   # Deliberate mobile re-open is retained, but not a second large button.
   q.locator('#allKeys').tap();q.evaluate('render()');q.locator('#quickKeys [data-code=L]').tap()
   q.wait_for_function("showingTour&&el('goImage').naturalWidth>0",timeout=25000)
   q.locator('#goBack').tap();q.wait_for_function("!showingTour&&el('getOut').hidden&&!history.state?.kyotoAlbum&&!window.kyotoAlbumBackPending",timeout=15000);q.evaluate('render()')
   stage('Y',False)
  touch('Y')
  started=ui();assert not started['getOut'] and started['context']!='Y' and started['reverse'] and started['brake'],started
  if id=='peak':
   end=tick_until("state.home&&-state.x<915&&abs(state.s-downLineS(-state.x))<3.8",4200)
  else:
   end=tick_until("!state.entry",4200)
  print('DEPARTED',id,end,flush=True);assert end['ok'] and not end['contacts'] and not end['bad'] and end['mode'] and not end['infractions'] and len(end['ledger'])==1,end
  assert q.evaluate('id=>tourR17.has(id)&&trip.visited.includes(id)',id)
  shot(id,'departed')
  rows.append({'id':id,'prep':prep,'approach':approach,'countdown':countdown,'parked':parked,'parkedUI':parkedUI,'returnedUI':returnedUI,'started':started,'end':end})
  (D/'all-sights.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 # Check brake itself still receives and releases genuine native touch, and
 # that the user's manual intervention takes precedence over full driving.
 r=q.evaluate("""()=>{reset(false);modeChoice='standard';trip.mode='standard';start();let d=185;Object.assign(state,{x:-d,s:lineS(d),a:bearing(d),v:3,turn:true,go:true,clock:35});syncModels(0);r31Autopilot.setEnabled(true);render();return r31Autopilot.enabled}""")
 assert r
 hold_pedal('#footBrake')
 brake=q.evaluate("({input:touchDrive.brake,auto:r31Autopilot.enabled,menu:!!document.querySelector('dialog[open]'),speed:state.v})")
 assert brake['input'] and not brake['auto'] and not brake['menu'],brake
 release_pedal();assert q.evaluate('!touchDrive.brake')
 print('BRAKE_TOUCH',brake,flush=True);assert not errors,errors
 (D/'brake.json').write_text(json.dumps(brake,ensure_ascii=False,indent=2))
 browser.close()
