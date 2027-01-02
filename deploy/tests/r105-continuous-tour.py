"""One continuous route with all ten stops: no pose/reset between sights. Mobile-size Chromium, not iPhone."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
IDS='river,mall,gion,coin,garden,street,hachiman,peak,ninen,sannen'.split(',')
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=browser.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 cdp=q.context.new_cdp_session(q);errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 def shot(id,stage):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1' and id in ('garden','ninen','sannen','peak','river'):
   q.screenshot(path=str(D/(id+'-'+stage+'.png')),timeout=120000)
 def tap(selector):
  loc=q.locator(selector)
  target=loc.evaluate('e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,visible:!e.hidden&&r.width>0&&r.height>0&&!e.disabled,hit:!!document.elementFromPoint(x,y)&&e.contains(document.elementFromPoint(x,y))}}')
  assert target['visible'] and target['hit'],(selector,target)
  # Activate the actual button after its hit-target assertion. The
  # software compositor previously timed out waiting for a touch
  # stability frame even though the DOM was correctly hit-testable.
  # This checks the real UI handler, NOT physical iPhone touch input.
  loc.evaluate('e=>e.click()')
 def touch(code):
  tap('#contextAction[data-code='+code+']');q.evaluate('render()')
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
  return q.evaluate("""([cond,n,stream])=>{const f=new Function('return ('+cond+')');let contacts=0,bad=0,i=0;for(;i<n&&!f()&&!trip.ended;i++){step(.04);if(stream&&i%5===0){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);}contacts+=+state.contact;bad+=+!roadFits(state);}render();return {ok:f(),i,contacts,bad,x:state.x,s:state.s,v:state.v,a:state.a,gear:state.gear,hand:state.hand,entry:state.entry,stop:state.stopTime,mode:r31Autopilot.enabled,status:r31Autopilot.status,infractions:trip.infractions,ledger:trip.ledger}}""",[condition,n,os.getenv("KYOTO_STREAM_ROUTE")=="1"])
 def hold_pedal(selector):
  r=q.locator(selector).bounding_box();cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
 def release_pedal():cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 rows=[]
 q.evaluate("""()=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;start();r31Autopilot.setRoute('old');r29Tour.select('new');r31Autopilot.setEnabled(true);render()}""")
 initialFuel=q.evaluate('trip.fuel'); print('INITIAL_FUEL',initialFuel,flush=True)
 for id in IDS:
  print('BEGIN',id,flush=True)
  if id=='peak':
   prep={'ok':True}
   approach=tick_until("!r31Autopilot.enabled&&nearStage(state)&&abs(state.v)<.08")
   assert approach['ok'] and not approach['contacts'] and not approach['bad'],approach
   q.evaluate('render()');tap('#autoTourAction');q.evaluate('render()');assert q.evaluate('assisted')
   tap('#nextAction');q.evaluate('render()');assert q.evaluate('state.gear<0&&state.parkAssist')
   hold_pedal('#footGas')
   reverse=tick_until("state.reverseOK===true",4000);release_pedal()
   assert reverse['ok'] and not reverse['contacts'] and not reverse['bad'],reverse
   q.evaluate('render()');stage('P',False);touch('P');stage('B',False);touch('B')
  else:
   prep=tick_until("nearStop(state)?.id==="+json.dumps(id)+"&&canEnter(state,nearStop(state))",15000)
   print('ARRIVE_APPROACH',id,prep,flush=True)
   assert prep['ok'] and not prep['contacts'] and not prep['bad'] and not prep['infractions'],prep
   stage('G',False);touch('G');assert q.evaluate('state.entry')==id
   # Full automatic guidance turns and brakes to zero, retaining the actual
   # parking footprint. Capture countdown *before* legal settlement.
   approach=tick_until("state.gear===0&&state.hand&&abs(state.v)<.001")
   print('PARK_APPROACH',id,approach,flush=True);assert approach['ok'] and not approach['contacts'] and not approach['bad'],approach
  countdown=ui();assert countdown['context']!='Y' and not countdown['getOut'] and countdown['brake'],countdown
  parked=tick_until("tourR17.legal(spotBy("+json.dumps(id)+"))",150)
  assert parked['ok'] and not parked['contacts'] and not parked['bad'] and not parked['infractions'] and len(parked['ledger'])==len(rows)+1,parked
  q.wait_for_function("!el('getOut').hidden",timeout=60000);parkedUI=stage('Y',True);shot(id,'park')
  tap('#getOut');q.wait_for_function("showingTour&&el('goImage').naturalWidth>0&&!el('goCheckin').disabled",timeout=60000)
  assert not ui()['getOut'];tap('#goCheckin')
  q.wait_for_function("id=>tourR17.has(id)&&!el('r17TourPanel').hidden&&!!document.querySelector('.r18-return')",arg=id,timeout=60000)
  cardUI=ui();assert cardUI['returnCard'] and not cardUI['goBack'],cardUI;shot(id,'checked')
  tap('.r18-return');q.wait_for_function("!showingTour&&el('getOut').hidden&&!history.state?.kyotoAlbum&&!window.kyotoAlbumBackPending",timeout=60000);q.evaluate('render()');assert q.evaluate("!el('notice').textContent.includes('已拦截边缘误触返回')")
  returnedUI=stage('Y',False);shot(id,'returned')
  touch('Y')
  started=ui();assert not started['getOut'] and started['context']!='Y' and started['reverse'] and started['brake'],started
  if id=='peak':
   end=tick_until("state.home&&-state.x<915&&abs(state.s-downLineS(-state.x))<3.8",4200)
  else:
   end=tick_until("!state.entry",4200)
  print('DEPARTED',id,end,flush=True);assert end['ok'] and not end['contacts'] and not end['bad'] and end['mode'] and not end['infractions'] and len(end['ledger'])==len(rows)+1,end
  assert q.evaluate('id=>tourR17.has(id)&&trip.visited.includes(id)',id)
  shot(id,'departed')
  rows.append({'fuel':q.evaluate('trip.fuel'),'id':id,'prep':prep,'approach':approach,'countdown':countdown,'parked':parked,'parkedUI':parkedUI,'returnedUI':returnedUI,'started':started,'end':end})
  (D/'all-sights.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 for j in range(30):
  final=tick_until("r29Tour.get().arrived&&r29Tour.get().last?.full&&abs(state.v)<.08",500)
  print('RETURN_A',j,final['x'],final['s'],final['v'],final['status'],flush=True)
  assert not final['contacts'] and not final['bad'] and not final['infractions'],final
  if final['ok']:break
 assert final['ok'],final
 summary=q.evaluate("()=>({tour:r29Tour.get(),km:trip.km,seconds:trip.time,fuel:trip.fuel,amount:trip.amount,visited:trip.visited,checkins:tourR17.count(),ledger:trip.ledger,infractions:trip.infractions,stream:typeof loopR26.streamStats==='undefined'?null:{...loopR26.streamStats}})")
 print('SUMMARY',summary,flush=True)
 assert initialFuel==30 and 15<=summary['fuel']<=23,(initialFuel,summary['fuel']); assert summary['checkins']==10 and len(summary['ledger'])==10 and not summary['infractions'] and summary['tour']['last']['full'],summary
 (D/'continuous.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
 assert not errors,errors
 browser.close()
