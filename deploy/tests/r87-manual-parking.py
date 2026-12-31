"""Desktop Chromium, real parking physics and touch UI, isolated street traffic."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

D=Path(os.environ['KYOTO_PROOF_DIR']); D.mkdir(parents=True,exist_ok=True)
HARNESS="""()=>{
 const off=()=>{keys={};touchDrive.axis=0;touchDrive.gas=false;touchDrive.brake=false;};
 const pose=(points,i)=>{const q=points[i],a=points[Math.max(0,i-1)],z=points[Math.min(points.length-1,i+1)];
   return {x:q.x,s:q.s,a:Math.atan2(a.x-z.x,z.s-a.s)};};
 const curve=(b,dir,exit)=>parkR31.samples(b,dir,exit,.12);
 const xyz=(x,s)=>({x,s});
 function segment(a,b,n=40){return Array.from({length:n},(_,i)=>xyz(mix(a.x,b.x,i/n),mix(a.s,b.s,i/n)));}
 window.parking87=(id,dir)=>{
   reset(false);start();setAssist(false,true);external=true;off();
   driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};loopR26.updateTraffic=()=>{};loopR26.trafficCars=()=>[];updateExtraTraffic=()=>{};hillMeetR24.update=()=>{};hillMeetR24.current=()=>null;
   r45NearbyPeople=()=>[];
   Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
   for(const c of extraTraffic){c.pending=true;c.mesh.root.visible=false;}
   const b=spotBy(id);let points=curve(b,dir,false),end=curve(b,dir,true);
   if(id==='peak'){
     const stage=xyz(-LOT-22.1,LOT_S);
     // Uphill approach versus reversing from beyond the staging mark.
     const a=xyz(-LOT-(dir>0?3:27.8),LOT_S);
     points=[...segment(a,stage),stage];
     end=homeOldRoute.slice(0,67).map(([x,s])=>xyz(x,s));
   }
   const q=pose(points,0);if(id==='peak'&&dir<0)q.a+=PI;
   Object.assign(state,q,{v:0,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true,hand:false,gear:1,engine:true});
   positionCar(player,state.x,state.s,state.a);syncModels(0);
   window.in87=points; window.out87=end;
   return {fit:roadFits(state),assisted,auto,full:r31Autopilot.enabled};
 };
 window.snapshot87=()=>({x:state.x,s:state.s,a:state.a,v:state.v,fit:roadFits(state),gear:state.gear,hand:state.hand,
   stop:state.stopTime,reverseOK:state.reverseOK,parked:bayAt(state)?.id,latch:trip.latch,active:trip.active,ledger:trip.ledger,amount:trip.amount,
   rows:trip.infractions.map(r=>r.code),ended:trip.ended,go:state.go,engine:state.engine,
   manual:!assisted&&!auto&&!r31Autopilot.enabled&&!state.entry&&!state.home&&!state.parkAssist,
   contact:state.r54ContactKind,legal:tourR17.legal(bayAt(state))});
 window.drive87=(which,rev=false)=>{
  const path=which==='in'?in87:which==='out'?out87:[...Array.from({length:110},(_,i)=>{
   const [u,v]=backPath(-2.1+i*(ARC+3.98+2.1)/110);return xyz(-LOT-u,LOT_S+v);
  }),xyz(-LOT-14,LOT_S-9.98)];
  let at=0,contacts=0,i=0,d=99,manual=true;
  const target=path.at(-1);
  for(;i<1650;i++){
   let best=Infinity;
   for(let j=at;j<path.length;j++){const q=path[j],gap=Math.hypot(q.x-state.x,q.s-state.s);if(gap<best){best=gap;at=j;}}
   let j=at,look=0;
   for(;j<path.length-1&&look<1.75;j++)look+=Math.hypot(path[j+1].x-path[j].x,path[j+1].s-path[j].s);
   const q=path[j],da=rev?angleDiff(Math.atan2(q.x-state.x,state.s-q.s),state.a):angleDiff(Math.atan2(state.x-q.x,q.s-state.s),state.a);
   d=Math.hypot(target.x-state.x,target.s-state.s);
   const v=abs(state.v);
   const stop=d<.24||(at===path.length-1&&abs(da)>1.35&&d<1.1);
   const goal=stop?0:min(rev?1.25:1.75,max(.34,d*.75));
   touchDrive.axis=stop?0:sat((rev?-1:1)*da*4.8,-.99,.99);
   keys={KeyW:v<goal-.06,KeyS:stop||v>goal+.17};
   touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;
   step(.04);
   const snap=snapshot87();manual&&=snap.manual;contacts+=+!!state.contact;
   if((stop&&v<.001)||contacts>3||!roadFits(state)||trip.ended)break;
  }
  off();render();
  return {...snapshot87(),i,d,contacts,allManual:manual,at};
 };
 window.wait87=seconds=>{off();for(let i=0;i<Math.ceil(seconds/.025);i++)step(.025);render();return snapshot87();};
}"""

IDS=os.getenv('KYOTO_PARK_IDS','river,mall,gion,coin,garden,street,hachiman,peak,ninen,sannen').split(',')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate(HARNESS)
 catalog=p.evaluate("async()=>{await albumsReady;return Object.fromEntries(sights.map(b=>[b.id,{name:b.name,rate:b.rate,files:albums[b.id].map(o=>o.file)}]))}")
 assert sum(len(v['files']) for v in catalog.values())==72,catalog
 results=[]
 for site_index,id in enumerate(IDS):
  if site_index:
   p.reload(wait_until='domcontentloaded',timeout=120000)
   p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
   p.evaluate(HARNESS)
  for direction in [1,-1]:
   row={'id':id,'direction':direction,'name':catalog[id]['name'],'files':catalog[id]['files']}
   results.append(row)
   try:
    initial=p.evaluate('v=>parking87(...v)',[id,direction]);assert initial['fit'] and not any(initial[k] for k in ('assisted','auto','full')),initial
    reverseApproach=id=='peak' and direction<0
    if reverseApproach:p.keyboard.press('r')
    a=p.evaluate("rev=>drive87('in',rev)",reverseApproach);row['approach']=a
    if id=='peak':
     assert not a['contacts'] and a['allManual'] and a['fit'] and a['v']==0 and p.evaluate('nearStage(state)'),a
     if not reverseApproach:p.keyboard.press('r')
     a=p.evaluate("drive87('reverse',true)");row['reverse']=a
    assert a['parked']==id and not a['contacts'] and a['fit'] and a['allManual'] and not a['rows'] and abs(a['v'])<.001,a
    p.keyboard.press('p');p.keyboard.press('b')
    early=p.evaluate('wait87(2.85)');assert not early['legal'] and not early['ledger'],early
    parked=p.evaluate('wait87(.2)');row['parked']=parked
    assert parked['legal'] and parked['stop']>=3 and parked['gear']==0 and parked['hand'] and parked['ledger'][0]['amount']==catalog[id]['rate'] and len(parked['ledger'])==1 and not parked['rows'],parked
    if os.getenv('KYOTO_DRIVE_ONLY')=='1':
     print('PARK',id,direction,a,flush=True);continue
    p.locator('#getOut').wait_for(state='visible',timeout=15000)
    hit=p.evaluate("""()=>{const b=el('getOut'),r=b.getBoundingClientRect();
    return [r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,
    [.18,.5,.82].every(v=>b.contains(document.elementFromPoint(r.x+r.width*v,r.y+r.height/2))),
    ...['footBrake','footGas','menu','contextAction'].map(id=>{const c=el(id).getBoundingClientRect();
      return Math.min(c.right,r.right)<=Math.max(c.left,r.left)||Math.min(c.bottom,r.bottom)<=Math.max(c.top,r.top)})]}""")
    assert all(hit),hit
    row['button']=True
    if os.getenv('KYOTO_SKIP_SHOTS')!='1':
     p.screenshot(path=str(D/f'R87-{id}-{direction:+d}.png'),timeout=120000)
    p.locator('#getOut').tap()
    def photo(index):
     p.wait_for_function("""([id,file])=>{const i=el('goImage'),r=i.getBoundingClientRect();
      return showingTour&&i.complete&&i.naturalWidth>0&&i.naturalHeight>0&&el('goBusy').hidden&&!i.classList.contains('loading')&&
      new URL(i.src).pathname.endsWith('/photos/'+id+'/'+file)&&getComputedStyle(i).objectFit==='contain'&&
      r.width>0&&r.height>0&&r.left>=-4&&r.top>=-4&&r.right<=innerWidth+4&&r.bottom<=innerHeight+4;}""",
      arg=[id,row['files'][index]],timeout=12000)
     assert p.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=12;
       const g=c.getContext('2d');g.drawImage(el('goImage'),0,0,12,12);
       return g.getImageData(0,0,12,12).data.some((value,i)=>i%4!==3&&value>25);}""")
     page=p.locator('#goPage').inner_text()
     assert f'{index+1} / {len(row["files"])}' in page,page
    p.locator('#goPause').tap();p.locator('#goDots [data-idx="0"]').tap();photo(0)
    row['seen']=1
    for index in range(1,len(row['files'])):
     p.locator('#goNext').tap();photo(index);row['seen']+=1
    p.locator('#goPrev').tap();photo(len(row['files'])-2);row['flip']=True
    p.locator('#goGuide').tap();p.locator('#r17TourPanel').wait_for(state='visible')
    assert catalog[id]['name'] in p.locator('#r17TourBody').inner_text()
    p.locator('#r17PanelClose').tap()
    p.locator('#goCheckin').tap();p.locator('.r18-return').tap()
    p.wait_for_function("!showingTour&&!window.kyotoAlbumBackPending")
    assert p.evaluate("id=>tourR17.has(id)&&trip.visited.includes(id)",id)
    before=p.evaluate('snapshot87()');assert all(before[k]==parked[k] for k in ('x','s','a','gear','hand','ledger','amount')),before
    p.locator('#getOut').wait_for(state='visible',timeout=15000)
    row['albumActions']=True
    p.evaluate('render()');p.locator('#contextAction[data-code=Y]').tap()
    # The restart button must keep all driving assistance off.
    assert p.evaluate('snapshot87().manual')
    end=p.evaluate("drive87('out')");row['depart']=end
    assert end['engine'] and end['gear']==1 and not end['hand'] and end['allManual'] and not end['contacts'] and end['fit'] and not end['active'] and not end['rows'] and end['ledger']==parked['ledger'] and end['amount']==parked['amount'],end
    print('PASS',id,direction,len(row['files']),flush=True)
   except Exception as e:
    row['error']=str(e);print('FAIL',id,direction,str(e),flush=True)
    if not p.is_closed():
     try:row['failureState']=p.evaluate("({paused,showingTour,assisted,dialog:document.querySelector('dialog[open]')?.id,response:trip.flags.r35Case?.stage,state:snapshot87()})")
     except Exception:pass
    if not p.is_closed() and p.evaluate('showingTour'):
     p.keyboard.press('Escape');p.keyboard.press('Escape')
     p.wait_for_function('!window.kyotoAlbumBackPending',timeout=15000)
   finally:
    (D/'results.json').write_text(json.dumps({'cases':results,'errors':errors},ensure_ascii=False,indent=2))
 assert not errors and all('error' not in r for r in results)
 b.close()
