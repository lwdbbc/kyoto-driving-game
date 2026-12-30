"""Actual selected auto parking and optional skip-photo departure at mall,
and both-direction Ninen fixtures. No iPhone claim."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 rows=[]
 for id,di,full in [('mall',1,True),('mall',-1,False),('ninen',1,False),('ninen',-1,False)]:
  setup=q.evaluate("""([id,dir,full])=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;setAssist(true,true);start();const b=spotBy(id),path=parkR31.calculate(b,dir,false),t=-path.far-(b.id==='river'&&dir>0?0:6),l=parkR31.lane(b,t-.02,dir),r=parkR31.lane(b,t+.02,dir),z=parkR31.lane(b,t,dir);Object.assign(state,{x:z[0],s:z[1],a:Math.atan2(l[0]-r[0],r[1]-l[1]),v:0,time:12,clock:35,go:true,turn:id!=='river'});trip.leg=dir<0?1:0;syncModels(0);render();const enabled=full?r31Autopilot.setEnabled(true):false;return{full:enabled,can:canEnter(state,nearStop(state)),near:nearStop(state)?.id}}""",[id,di,full])
  print('setup',id,di,setup,flush=True);assert setup['can'] and setup['near']==id and (not full or setup['full']),setup
  q.keyboard.press('KeyG');assert q.evaluate('state.entry')==id
  if not full:q.keyboard.down('KeyW')
  parked=q.evaluate("""([id,full])=>{let contacts=0,off=0;for(let i=0;i<4200;i++){step(.04);contacts+=+state.contact;off+=+!roadFits(state);if(full?tourR17.legal(spotBy(id)):inBay(state,spotBy(id))&&state.v===0)break;}render();return {x:state.x,s:state.s,v:state.v,entry:state.entry,gear:state.gear,hand:state.hand,stop:state.stopTime,contacts,off,legal:tourR17.legal(spotBy(id)),infractions:trip.infractions,enabled:r31Autopilot.enabled,status:r31Autopilot.status}}""",[id,full])
  if not full:q.keyboard.up('KeyW');q.keyboard.press('KeyP');q.keyboard.press('KeyB');q.evaluate('advance(3.1);render()')
  print('parked',id,di,parked,flush=True);assert not parked['contacts'] and not parked['off'] and not parked['infractions'] and q.evaluate("id=>tourR17.legal(spotBy(id))",id),parked
  q.wait_for_function("!document.getElementById('getOut').hidden",timeout=15000)
  ui=q.evaluate("""()=>({buttons:[...document.querySelectorAll('button')].filter(x=>x.getClientRects().length&&x.innerText.trim().startsWith('下车')).map(x=>x.id),departure:document.querySelector('#sideStop').innerText,photo:showingTour,visited:trip.visited.length,ready:r31Autopilot.canDepart(state)})""")
  print('ui',ui,flush=True);assert ui['buttons']==['getOut'] and ui['ready'] and not ui['photo'] and '重新启动离场' in ui['departure'],ui
  if id=='mall' and di==1:q.screenshot(path=str(D/'mall-auto-park-optional.jpg'),type='jpeg',quality=90,timeout=120000)
  q.locator('#contextAction[data-code=Y]').click();assert q.evaluate('state.gear===1&&!state.hand&&state.engine&&!showingTour')
  if not full:q.keyboard.down('KeyW')
  end=q.evaluate("""()=>{let contacts=0,off=0;for(let i=0;i<4200&&state.entry;i++){step(.04);contacts+=+state.contact;off+=+!roadFits(state);}render();return {entry:state.entry,v:state.v,x:state.x,s:state.s,contacts,off,enabled:r31Autopilot.enabled,visited:trip.visited.length,photo:showingTour,infractions:trip.infractions}}""")
  if not full:q.keyboard.up('KeyW')
  print('depart',id,di,end,flush=True);assert not end['entry'] and not end['contacts'] and not end['off'] and not end['photo'] and end['visited']==ui['visited'] and (not full or end['enabled']),end
  if id=='mall' and di==1:q.screenshot(path=str(D/'mall-auto-depart.jpg'),type='jpeg',quality=90,timeout=120000)
  rows.append({'id':id,'dir':di,'full':full,'parked':parked,'ui':ui,'end':end})
  (D/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 assert not errors,errors;b.close()
