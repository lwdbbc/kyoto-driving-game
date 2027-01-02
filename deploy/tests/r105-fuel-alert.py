"""Browser software, not iPhone. Boundary fixtures explicitly set fuel, not full-route proof."""
import os,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,ignore_default_args=['--mute-audio'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':666,'height':402},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 # Real gesture unlock; normal menu/start path.
 p.locator('#help').evaluate('e=>e.click()')
 p.locator('#closeSettings').evaluate('e=>e.click()')
 p.evaluate("()=>{reset(false);modeChoice='standard';start();setAssist(false,true);r31Autopilot.takeover();render()}")
 p.mouse.click(330,200);p.evaluate("()=>{audioStart();render()}")
 def snap():
  return p.evaluate("""()=>{const q=r104FuelWarning(state),g=el('r105FuelGauge'),a=el('r105FuelBanner'),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
   const hits=['rim','footGas','footBrake','nextAction','contextAction'].map(id=>({id,r:rect(el(id))}));return {fuel:trip.fuel,tank:PRICES.tank,cash:trip.amount,time:trip.time,warning:q,alert:r105FuelAlert(state),level:g.dataset.level,visible:!a.hidden,text:g.innerText,banner:a.innerText,interval:getComputedStyle(g).animationDuration,opacity:getComputedStyle(g).opacity,bar:el('r105FuelFill').style.width,gaugeRect:rect(g),bannerRect:rect(a),hits,muted,ac:ac?.state,audio:r105FuelAudio.stats(),bgm:bgmAudio?.volume??null,ended:trip.ended}}""")
 start=snap();print('START',start,flush=True);assert start['fuel']==30 and start['tank']==50 and start['cash']==10000 and '60%' in start['text'] and '30.0' in start['text'] and not start['visible']
 p.screenshot(path=str(D/'opening.png'),timeout=120000)
 # Geometry-only scan using the exact R104 estimator. Restore live case.
 geometry=p.evaluate("""()=>{const saved=trip.flags.r35Case,time=trip.time;trip.flags.r35Case={r65Chasing:true,done:false,r92FlightAt:0};trip.time=90;
 const candidates=[],scan=p=>candidates.push({...r104FuelEstimate({...p,v:0,gear:1,engine:true},.00011),x:p.x,s:p.s,a:p.a});
 for(let d=0;d<=LOT;d++)for(const dir of [0,PI])scan({x:-d,s:centerS(d),a:bearing(d)+dir});
 for(let m=0;m<=loopR26.length;m++){const q=loopR26.point(m);for(const dir of [0,PI])scan({x:q.x,s:q.s,a:q.a+dir});}
 for(let s=-10;s<232;s++)for(const dir of [0,PI])scan({x:0,s,a:dir});
 for(let s=201;s<264;s++)for(const dir of [0,PI])scan({x:-700,s,a:dir});
 trip.flags.r35Case=saved;trip.time=time;
 return {count:candidates.length,maxThreshold:candidates.reduce((a,b)=>a.threshold>b.threshold?a:b),longest:candidates.reduce((a,b)=>a.distance>b.distance?a:b)};}""")
 print('GEOMETRY',geometry,flush=True)
 # At real starting roadway calculate ordinary threshold, then seed a
 # boundary fuel value to test trigger without waiting for natural depletion.
 p.evaluate("()=>{trip.fuel=r104FuelEstimate(state,.00011).threshold+.02;trip.flags.r104Fuel.at=-Infinity;render()}")
 above=snap();assert not above['visible'],above
 p.evaluate("()=>{trip.fuel=r104FuelEstimate(state,.00011).threshold-.02;trip.flags.r104Fuel.at=-Infinity;render()}")
 low=snap();assert low['visible'] and low['level']=='1' and low['interval']=='2.6s',low
 print('LOW',low,flush=True)
 def intersects(a,b):return a['x']<b['right'] and a['right']>b['x'] and a['y']<b['bottom'] and a['bottom']>b['y']
 assert all(not intersects(low['bannerRect'],x['r']) for x in low['hits']),low
 p.screenshot(path=str(D/'low-fuel.png'),timeout=120000)
 # User-visible warning remains mounted across speed updates and pulses.
 stable=p.evaluate("""()=>{const g=el('r105FuelGauge');state.v=1.2;render();state.v=0;render();return g===el('r105FuelGauge')}""");assert stable
 p.wait_for_timeout(350)
 phase=snap()
 p.evaluate("()=>{trip.fuel=min(3,r104FuelWarning(state).threshold*.55);render()}")
 urgent=snap();assert urgent['level']=='2' and urgent['interval']=='1.7s',urgent
 p.evaluate("()=>{trip.fuel=.8;render()}")
 critical=snap();assert critical['level']=='3' and critical['interval']=='0.95s',critical
 # AC actual running; count increases; mute from actual control then
 # verify no delayed beep and visual warning stays.
 p.wait_for_timeout(200);p.evaluate("soundMix(state,false,external)")
 beforeMute=snap();assert beforeMute['ac']=='running' and beforeMute['audio']['count']>0,beforeMute
 p.locator('#sound').evaluate('e=>e.click()');p.wait_for_timeout(1200);p.evaluate("soundMix(state,false,external)")
 mute=snap();assert mute['muted'] and mute['visible'] and not mute['audio']['active'] and mute['audio']['count']==beforeMute['audio']['count'],mute
 p.locator('#sound').evaluate('e=>e.click()');p.wait_for_function("ac.state==='running'");p.evaluate("soundMix(state,false,external)")
 resumed=snap();assert resumed['audio']['count']>mute['audio']['count'],resumed
 # Verify new trip through real menu/settlement controls and clear alarm.
 p.locator('#help').evaluate('e=>e.click()')
 p.locator('#endRunMenu').evaluate('e=>e.click()')
 print('DIALOGS',p.evaluate("[...document.querySelectorAll('dialog[open]')].map(x=>({id:x.id,text:x.innerText}))"),flush=True)
 p.evaluate("()=>{const dlg=[...document.querySelectorAll('dialog[open]')].find(x=>x.innerText.includes('结束本局')&&x.id!=='panel');if(!dlg)throw Error('confirm not shown');const btn=[...dlg.querySelectorAll('button')].find(b=>/确认|结束本局/.test(b.innerText)&&!/取消/.test(b.innerText));btn.click()}")
 p.wait_for_function("trip.ended&&!el('impoundModal').hidden",timeout=60000)
 p.evaluate("soundMix(state,true,external)");end=snap();assert not end['audio']['active'] and not end['visible'] and end['level']=='0'
 p.locator('#impoundRestartBtn').evaluate('e=>e.click()');p.evaluate('render()')
 replay=snap();assert replay['fuel']==30 and replay['cash']==10000 and not replay['visible'],replay
 assert not errors,errors
 (D/'alert.json').write_text(json.dumps(dict(start=start,geometry=geometry,above=above,low=low,phase=phase,urgent=urgent,critical=critical,beforeMute=beforeMute,mute=mute,resumed=resumed,end=end,replay=replay,stable=stable,errors=errors),ensure_ascii=False,indent=2))
 b.close()
