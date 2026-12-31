"""Uninterrupted real road physics from the actual start menu (no position
writes, collision stubs, traffic removal or mid-trip resets). Two trips,
starting new journeys, through the old and new roads. The driver changes
from automatic to semi-assist by tapping the visible mode button and holds
the native accelerator touch. #capture makes game ticks deterministic for
the equivalent short iPhone landscape viewport; it is not iPhone Safari
or a real-time frame-rate test."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
BASE=os.getenv('KYOTO_BASELINE')=='1'
URL=os.environ['KYOTO_TEST_URL']
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    result={}
    for route,ids in [('old',['bridge','hanamikoji','hill']),('new',['bridge','sannen','ninen','return'])]:
        if route not in os.getenv('KYOTO_SPEED_ROUTES','old,new').split(','):continue
        p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
        cdp=p.context.new_cdp_session(p)
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(URL,wait_until='domcontentloaded',timeout=120000)
        p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
        p.locator('#help').tap()
        if os.getenv('KYOTO_SPEED_QUALITY')=='eco':p.locator('#eco').tap()
        p.locator('#r31OutboundRoute').select_option(route)
        p.locator('#autoDriveR31').check()
        p.locator('#resume').tap()
        assert p.evaluate('state.go&&r31Autopilot.enabled&&!paused')
        print('START',route,p.evaluate('()=>({mode:trip.mode,quality:qualityMode,x:state.x,s:state.s,auto:r31Autopilot.enabled})'),flush=True)
        p.evaluate("""()=>{window.r90CruiseTrace=(n,route,semi,proof)=>{const samples=[];
          let contacts=0,bad=0,over=0,switchHere=false,done=false,nextShot='';
          for(let i=0;i<n&&!trip.ended;i++){
           step(.04);const q=state,d=-q.x,k=abs(q.v)*3.6,l=speedLimit(q);
           const ring=loopR26.trafficLane(q),com=ring&&loopR26.commerceAt(ring.m);
           const segment=q.s<185&&abs(q.x)<6?'bridge':com?com.id:d>=230&&d<280&&l===20?'hanamikoji':
             ring&&d>180&&d<535&&l===40?'return':d>=280&&d<670&&l===40?'hill':'other';
           const fit=roadFits(q);
           if(i%5===0)samples.push({t:trip.time,x:q.x,s:q.s,a:q.a,k,limit:l,segment,assist:assisted,auto:r31Autopilot.enabled,gas:touchDrive.gas,pedal:q.gas,brake:q.brake,clamp:r28Speed.cap(q)*3.6,fit,contact:q.contact,status:r31Autopilot.status,curve:segment==='hill'?hillSpeed(d)*3.6:null,lead:{x:ai.x,s:ai.s,v:ai.v*3.6},infractions:trip.infractions.length});
           contacts+=+q.contact;bad+=+!fit;over+=+(q.v>0&&k>l+.18);
           if(!semi&&((route==='old'&&d>=142&&q.s<245)||(route==='new'&&d>=48&&q.s>270&&loopR26.branch(q)))){switchHere=true;break;}
           if(semi&&((route==='old'&&d>=410)||(route==='new'&&d>=650))){done=true;break;}
           // Catch the frame actually displaying the target speed, not a
           // screenshot taken later or an artificial parked speed.
           if(!proof.includes(segment)&&((l===40&&['bridge','return','hill'].includes(segment)&&k>=39.5)||(l===20&&['hanamikoji','ninen','sannen'].includes(segment)&&k>=19.5))){
             nextShot=segment;break;
           }
           if(q.contact||!fit||trip.infractions.length)break;
          }
          // Same game render/HUD as normal play, plus enough repeated
          // draw frames for the existing streaming queue near this pose.
          render();
          return {contacts,bad,over,switchHere,done,nextShot,samples,x:state.x,s:state.s,k:abs(state.v)*3.6,digit:el('digit').textContent,rows:[...trip.infractions],ended:trip.ended,auto:r31Autopilot.enabled,assist:assisted,gas:touchDrive.gas};
        }}""")
        samples=[];proof=[];screens=[];total={'contacts':0,'bad':0,'over':0};semi=False;done=False;last={}
        for j in range(90):
            r=p.evaluate('a=>r90CruiseTrace(...a)',[250,route,semi,proof]);last=r
            samples+=r['samples']
            for key in total:total[key]+=r[key]
            print(route,j,round(r['x'],2),round(r['s'],2),round(r['k'],2),'semi',semi,'threshold',r['nextShot'],'shots',proof,'bad',total,'rows',r['rows'],flush=True)
            (D/f'{route}-live.json').write_text(json.dumps({'trace':samples,'last':r,'counts':total,'screenshots':screens},ensure_ascii=False))
            if r['nextShot']:
                seg=r['nextShot'];proof.append(seg)
                path=f'{route}-{seg}-{r["digit"]}kmh.jpg'
                if os.getenv('KYOTO_SKIP_SHOTS')!='1':
                    p.screenshot(path=str(D/path),type='jpeg',quality=88,timeout=120000)
                    screens.append({'file':path,'speed':r['k'],'digit':r['digit'],'assist':r['assist'],'auto':r['auto'],'x':r['x'],'s':r['s']})
            if r['switchHere']:
                # This follows continuous physics from the start and is
                # the same UI takeover/re-enable action on a real phone.
                p.locator('#assistBtn').tap()
                assert p.evaluate('!r31Autopilot.enabled&&!assisted')
                p.locator('#assistBtn').tap()
                assert p.evaluate('!r31Autopilot.enabled&&assisted')
                p.evaluate('render()');rect=p.locator('#footGas').bounding_box()
                assert rect and rect['height']>0
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
                assert p.evaluate('touchDrive.gas&&keys.KeyW&&!r31Autopilot.enabled&&assisted')
                semi=True
            if r['done'] or r['ended'] or r['contacts'] or r['bad'] or r['rows']:
                done=r['done'];break
        if semi:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        summary={seg:{'max':max([a['k'] for a in samples if a['segment']==seg],default=0),'samples':sum(a['segment']==seg for a in samples),'semiSamples':sum(a['segment']==seg and a['assist'] and a['gas'] for a in samples)} for seg in ids}
        result[route]={'done':done,'summary':summary,'counts':total,'last':{k:v for k,v in last.items() if k!='samples'},'errors':errors,'screenshots':screens,'trace':samples}
        print('RESULT',route,summary,total,errors,flush=True)
        (D/'continuous-cruise.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
        p.close()
    if not BASE:
        for route,case in result.items():
            assert not case['errors'] and not case['counts']['bad'] and not case['counts']['contacts'] and not case['counts']['over'] and not case['last']['rows'] and not case['last']['ended'] and case['done'],case['last']
            for seg,s in case['summary'].items():
                limit=20 if seg in ['hanamikoji','ninen','sannen'] else 40
                # Winding hills can correctly remain well below 40, even
                # at their posted limit. Verify the open 40 segments and
                # the commercial 20 segments, not force-speed on bends.
                if seg!='hill':assert s['max']>=limit-.5,(route,seg,s)
                if seg!='bridge':assert s['semiSamples']>0,(route,seg,s)
    b.close()
