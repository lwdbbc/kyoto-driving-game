"""Natural manual driving from the normal menu, no pose or traffic changes;
capture is deterministic clock, not physical iPhone."""
import os, pathlib, json, sys
from playwright.sync_api import sync_playwright
D=pathlib.Path(sys.argv[1]); D.mkdir(exist_ok=True,parents=True)
policy=sys.argv[2] if len(sys.argv)>2 else 'cooperate'
high=os.getenv('R100_HIGH')=='1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':666 if high else 736,'height':402 if high else 286},device_scale_factor=3 if high else 1,is_mobile=True,has_touch=True,**({'user_agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1'} if high else {}))
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 for id in ('#help','#high' if high else '#eco','#closeSettings','#assistBtn'):p.locator(id).tap()
 if high:assert p.evaluate("qualityMode==='high'&&renderer.getPixelRatio()>=1.5")
 p.evaluate('''()=>{const pad=el('rimPad'),box=pad.getBoundingClientRect(),cx=box.x+box.width/2,cy=box.y+box.height/2,id=555;
 const ev=(kind,x)=>new PointerEvent(kind,{pointerType:'mouse',pointerId:id,isPrimary:true,button:0,buttons:1,clientX:x,clientY:cy,bubbles:true,cancelable:true});pad.dispatchEvent(ev('pointerdown',cx));
 const held={W:false,S:false},key=(k,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k.toLowerCase(),code:'Key'+k,bubbles:true,cancelable:true}));
 const drive=(axis,gas,brake)=>{pad.dispatchEvent(ev('pointermove',cx-axis*max(54,min(86,kyotoLogicalSize().w*.082))));for(const [k,on] of Object.entries({W:gas,S:brake}))if(held[k]!==on){key(k,on);held[k]=on;}};
 const snap=()=>({t:trip.time,x:state.x,s:state.s,a:state.a,v:state.v*3.6,gear:state.gear,limit:speedLimit(state),rows:trip.infractions.map(x=>({...x})),stage:trip.flags.r35Case?.stage,case:trip.flags.r35Case?{accident:trip.flags.r35Case.accident,flight:trip.flags.r35Case.r65Chasing,done:trip.flags.r35Case.done,reason:trip.flags.r35Case.reason}:null,crash:trip.flags.r52Crash,active:r35Enforcement.activeChase(),primary:impoundScene.active,support:!!r35Enforcement.supportPose(),extra:!!r35Enforcement.r62ExtraPose(),officer:impoundOfficer.root.visible,ended:trip.ended,fit:roadFits(state),contact:state.r54ContactKind,assisted,auto:r31Autopilot.enabled,lead:[ai.x,ai.s,ai.v*3.6],audits:trip.flags.r86Audit||[]});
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
 assert not errors,errors
 impacts=[r for r in q['rows'] if r['code']=='hit'and r.get('actualImpact')and r.get('r70Decision')=='本车追尾责任']
 assert len(impacts)==1 and impacts[0]['relativeSpeed']<14.4,(impacts,q)
 assert not q['assisted'] and not q['auto']
 if os.environ.get('R100_EXPECT_OLD')=='1':
  assert impacts[0]['severity']=='minor' and not any(a['event']=='inspection-dispatched' for a in q['audits']),q
 else:
  assert impacts[0]['severity']=='major' and any(a['event']=='inspection-dispatched' and a['accident'] for a in q['audits']),q
  if policy=='depart':
   assert q['case']['flight'] and any(r['code']=='hitAndRun' and r.get('plotEvidence') for r in q['rows']),q
  else:
   assert q['stage']=='released' and not q['ended'] and any(z['officer'] for z in trace) and all(not z['support'] and not z['extra'] for z in trace),q
 b.close()
