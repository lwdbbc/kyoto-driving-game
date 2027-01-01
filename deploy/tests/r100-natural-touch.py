"""Natural manual driving from the normal menu, no pose or traffic changes;
capture is deterministic clock, not physical iPhone."""
import os, pathlib, json, sys
from playwright.sync_api import sync_playwright
D=pathlib.Path(sys.argv[1]); D.mkdir(exist_ok=True,parents=True)
policy=sys.argv[2] if len(sys.argv)>2 else 'cooperate'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:18941/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 for id in ('#help','#eco','#closeSettings','#assistBtn'):p.locator(id).tap()
 p.evaluate('''()=>{const pad=el('rimPad'),box=pad.getBoundingClientRect(),cx=box.x+box.width/2,cy=box.y+box.height/2,id=555;
 const held=new Map(),mid=n=>{const b=n.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}},make=(n,i,x,y)=>new Touch({identifier:i,target:n,clientX:x,clientY:y,screenX:x,screenY:y,pageX:x,pageY:y,radiusX:3,radiusY:3,force:1});
 const send=(n,kind,i,x,y)=>{const t=make(n,i,x,y);if(kind==='touchend')held.delete(i);else held.set(i,t);const list=[...held.values()];n.dispatchEvent(new TouchEvent(kind,{touches:list,changedTouches:[t],targetTouches:list.filter(t=>t.target===n),bubbles:true,cancelable:true}));};
 send(pad,'touchstart',555,cx,cy);
 const pedal=(n,i,on)=>{const pt=mid(n);if(on!==held.has(i))send(n,on?'touchstart':'touchend',i,pt.x,pt.y);};
 const drive=(axis,gas,brake)=>{send(pad,'touchmove',555,cx-axis*max(54,min(86,kyotoLogicalSize().w*.082)),cy);pedal(el('footGas'),556,gas);pedal(el('footBrake'),557,brake);};
 const key=(k,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k.toLowerCase(),code:'Key'+k,bubbles:true,cancelable:true}));
 const snap=()=>({t:trip.time,x:state.x,s:state.s,a:state.a,v:state.v*3.6,gear:state.gear,limit:speedLimit(state),rows:trip.infractions.map(x=>({...x})),stage:trip.flags.r35Case?.stage,case:trip.flags.r35Case?{accident:trip.flags.r35Case.accident,flight:trip.flags.r35Case.r65Chasing,done:trip.flags.r35Case.done,reason:trip.flags.r35Case.reason}:null,crash:trip.flags.r52Crash,active:r35Enforcement.activeChase(),primary:impoundScene.active,support:!!r35Enforcement.supportPose(),extra:!!r35Enforcement.r62ExtraPose(),officer:impoundOfficer.root.visible,ended:trip.ended,fit:roadFits(state),contact:state.r54ContactKind,assisted,auto:r31Autopilot.enabled,touch:{...touchDrive},lead:[ai.x,ai.s,ai.v*3.6],audits:trip.flags.r86Audit||[]});
 let mode='approach',hitAt=0,reverse=false,shots=new Set();
 window.rearend=([n,policy])=>{let log=[];for(let i=0;i<n&&!trip.ended;i++){
 const q=state,c=trip.flags.r35Case,hit=trip.infractions.find(r=>r.code==='hit'&&r.actualImpact);
 if(hit&&mode==='approach'){mode='stop';hitAt=trip.time;}
 if(mode==='stop'&&policy==='depart'&&trip.time-hitAt>.7&&abs(q.v)<.15){key('R',true);key('R',false);reverse=true;mode='depart';}
 if(mode==='depart'&&(c?.r65Chasing||trip.infractions.some(r=>r.code==='hitAndRun'))){mode='departed';}
 const gap=ai.s-q.s;
 let goal=Math.min(44,(ai.v*3.6)+Math.min(9,Math.max(4.5,gap*.6)));
 let axis=Math.max(-.85,Math.min(.85,angleDiff(Math.atan2(q.x+2.02,Math.max(5,abs(q.v))),q.a)*3.8));
 if(mode==='approach')drive(axis,q.v*3.6<goal-.3,q.v*3.6>goal+.55);
 else if(mode==='depart')drive(0,abs(q.v)*3.6<15,abs(q.v)*3.6>16);
 else drive(0,false,true);
 step(.02);
 if(i%25===0||q.contact||shots.size!==trip.infractions.length){log.push({...snap(),mode,goal});shots.add(trip.infractions.length);}
 if(c?.stage==='released'||mode==='departed'||hit&&trip.time-hitAt>35||q.s>218)break;
 }return {q:{...snap(),mode},log};}
 }''')
 trace=[]; last=None; q=None
 for i in range(90):
  z=p.evaluate('arg=>rearend(arg)',[125,policy]);q=z['q'];trace.extend(z['log'])
  short={k:q.get(k) for k in ['t','s','v','lead','stage','case','contact','mode','primary','support','extra','officer']}
  short['rows']=[(r['code'],r.get('relativeSpeed'),r.get('r70Decision'),r['severity']) for r in q['rows']]
  print(short,flush=True)
  (D/'trace.json').write_text(json.dumps({'trace':trace,'final':q,'errors':errors},ensure_ascii=False))
  stage=(q['stage'],q['mode'])
  if stage!=last and os.getenv('KYOTO_SKIP_SHOTS')!='1':
   try:
    p.evaluate('render()');p.screenshot(path=str(D/('stage-'+str(q['stage'])+'-'+q['mode']+'.jpg')),type='jpeg',quality=85,timeout=20000)
   except Exception as e:print('screenshot:',str(e)[:200])
   last=stage
  if q['ended'] or q['stage']=='released' or q['mode']=='departed' or q['s']>218 or q['mode']!='approach' and q['t']-q['rows'][0]['at']>35:break
 b.close()
