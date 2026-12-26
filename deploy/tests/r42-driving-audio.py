"""R42 real browser WebAudio regression. Sound comparison replays the
same recorded physical game input trace; no music or outside audio used."""
import os,json,pathlib,base64,statistics
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','/tmp/r42-proof'));D.mkdir(parents=True,exist_ok=True)
URL=os.environ['KYOTO_TEST_URL']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def load(page,url):
  page.goto(url,wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  page.evaluate("""()=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};reset(false);start();setAssist(false,true);Object.assign(state,{x:-680,s:318,a:-PI/2,v:0,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';syncModels(0);render();}""")
  page.locator('#menu').tap();page.wait_for_function("ac&&ac.state==='running'",timeout=20000)
  page.locator('#closeSettings').click()
  page.evaluate("()=>{bgmWanted=false;ensureBgmAudio().volume=.47;streetSoundR16.suspend();streetSoundR16.update=()=>{};audioStart();}")
 load(p,URL)
 p.locator('#menu').tap();p.locator('#r42DriveSound').scroll_into_view_if_needed();assert p.locator('#r42DriveSound').input_value()=='normal'
 p.screenshot(path=str(D/'menu.png'));p.locator('#closeSettings').click()
 # Actual browser touchscreen pedal creates actual game trace. No synthetic
 # speed values for the audio comparison, each sample is from game physics.
 cdp=p.context.new_cdp_session(p)
 rect=p.locator('#footGas').bounding_box();cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
 assert p.evaluate('touchDrive.gas&&keys.KeyW')
 p.evaluate("""()=>{window.trace=[];window.snap=()=>{const p=state;return {v:p.v,gas:p.gas,brake:p.brake,gear:p.gear,engine:p.engine,hand:p.hand,r39Drive:{...p.r39Drive},time:p.time,x:p.x,s:p.s,contact:!!p.contact,road:roadFits(p)}};
 for(let i=0;i<140;i++){step(.05);trace.push(snap());}}""")
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 p.evaluate("for(let i=0;i<40;i++){step(.05);trace.push(snap())}")
 rect=p.locator('#footBrake').bounding_box() if p.locator('#footBrake').count() else p.locator('#footStop').bounding_box()
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
 p.evaluate("for(let i=0;i<85;i++){step(.05);trace.push(snap())}")
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 trace=p.evaluate('trace');assert max(r['v']*3.6 for r in trace)>60 and max(r['brake'] for r in trace)>.7 and all(r['road'] and not r['contact'] for r in trace),trace[-5:]
 assert max(r['r39Drive'].get('gear',0) for r in trace)>=3
 (D/'trace.json').write_text(json.dumps(trace,indent=2))
 print('physical trace',len(trace),max(r['v']*3.6 for r in trace),'gears',sorted(set(r['r39Drive'].get('gear',0) for r in trace)),'final',trace[-1]['v'],flush=True)
 # Same actual WebAudio parameter graph for the comparison. No copyrighted
 # music is played/recorded. A fixed controlled pose avoids extra gameplay warnings.
 def fixture(page,weather='summer',speed=60,gas=1,brake=0,rpm=4200,shift=0,external=True):
  page.evaluate("""([weather,speed,gas,brake,rpm,shift,ext])=>{seasonR21.set(weather,false);Object.assign(state,{v:speed/3.6,gas,brake,gear:1,engine:true,hand:false,go:true,finish:false,r39Drive:{active:true,gear:3,rpm,shift}});trip.ended=false;window.external=ext; soundMix(state,false,ext);}""",[weather,speed,gas,brake,rpm,shift,external])
  page.evaluate("r42DrivingAudio.stats()");page.wait_for_timeout(450)
  return page.evaluate("r42DrivingAudio.stats()")
 def measure(name,**kwargs):
  s=fixture(p,**kwargs);assert s['ready'] and not s['failed'] and s['sources']==2,(name,s);print(name,s,flush=True);return s
 result={}
 result['accelerate']=measure('accelerate')
 result['coast']=measure('coast',gas=0)
 result['shift']=measure('shift',shift=.12)
 result['wet']=measure('wet',weather='rain',gas=0)
 result['brake']=measure('brake',weather='rain',gas=0,brake=1)
 result['cabin']=measure('cabin',external=False)
 result['idle']=measure('idle',speed=0,gas=0,rpm=850)
 assert result['accelerate']['mix']['engine']>result['coast']['mix']['engine']*2 and result['accelerate']['rms']>result['coast']['rms']*1.35
 assert result['shift']['mix']['engine']<result['accelerate']['mix']['engine']*.7
 assert result['wet']['mix']['wet']>.02 and result['coast']['mix']['wet']==0 and result['wet']['rms']>0
 assert result['brake']['mix']['brake']>.02 and result['wet']['mix']['brake']==0
 assert result['cabin']['mix']['total']<result['accelerate']['mix']['total'] and result['idle']['rms']<.0015
 assert all(x['mix']['total']<=.190001 and abs(x['bgm']-.47)<1e-6 for x in result.values())
 # Menu, off switch and music/siren preference persist independently.
 fixture(p);p.locator('#menu').tap();p.wait_for_timeout(220);s=p.evaluate('r42DrivingAudio.stats()');assert s['rms']<.0015 and s['mix']['total']==0,s
 p.locator('#r42DriveSound').select_option('sport');p.locator('#closeSettings').click()
 result['sport']=measure('sport');assert result['sport']['mix']['total']>result['accelerate']['mix']['total']*1.07 and result['sport']['mix']['total']<=.190001
 p.locator('#menu').tap();p.locator('#r42DriveSound').select_option('off');p.locator('#closeSettings').click()
 p.evaluate("soundMix(state,false,true)");p.wait_for_timeout(250);s=p.evaluate('r42DrivingAudio.stats()');assert s['rms']<.0015 and s['mix']['total']==0 and s['bgm']==.47 and p.evaluate("r40PoliceAudio.getEnabled()"),s
 result['off']=s
 p.reload(wait_until='domcontentloaded');p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000);assert p.locator('#r42DriveSound').input_value()=='off'
 p.evaluate("r42DrivingAudio.setLevel('normal')")
 assert not errors,errors
 (D/'results.json').write_text(json.dumps(result,indent=2,ensure_ascii=False))
 p.close()
 # One shared trace for both versions. Use actual entry, actual soundMix
 # times, MediaRecorder on master bus. No music, ambient tracks or warnings.
 for version,url,weather in [('r41-rain',os.environ['KYOTO_BASE_URL'],'rain'),('r42-rain',URL,'rain'),('r42-dry',URL,'summer')]:
  q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
  err=[];q.on('pageerror',lambda e:err.append(str(e)));load(q,url)
  out=q.evaluate("""async([trace,weather])=>{await ac.resume();seasonR21.set(weather,false);trip.ended=false;lastBird=ac.currentTime+1000;state.indicator=0;
    bgmWanted=false;streetSoundR16.suspend();const destination=ac.createMediaStreamDestination();master.connect(destination);
    const recorder=new MediaRecorder(destination.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:96000}),chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);
    const done=new Promise(resolve=>recorder.onstop=resolve);recorder.start();
    for(const r of trace){Object.assign(state,{...r,go:true,finish:false});soundMix(state,false,true);await new Promise(resolve=>setTimeout(resolve,50));}
    Object.assign(state,{v:0,gas:0,brake:0});soundMix(state,false,true);await new Promise(resolve=>setTimeout(resolve,750));recorder.stop();await done;master.disconnect(destination);
    return await new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.readAsDataURL(new Blob(chunks,{type:'audio/webm'}));});
  }""",[trace,weather])
  (D/f'{version}-drive.webm').write_bytes(base64.b64decode(out.split(',')[1]));print('recorded',version,flush=True);assert not err,err;q.close()
 b.close()
