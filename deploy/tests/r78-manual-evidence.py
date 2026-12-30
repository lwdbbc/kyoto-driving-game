"""Manual driving evidence regression using mobile-sized Chromium game entry.
Controlled initial road poses, signal clock and stopped lead vehicle; actual
pedal/steering physics, contact tests, signal rules and check dispatch run.
No iPhone Safari claim. KYOTO_BASELINE=1 records expected R77 failures."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
baseline=os.getenv('KYOTO_BASELINE')=='1'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process'])
    p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
    print('ready',flush=True)
    p.evaluate("""()=>{window.base78=(pose,clock=29)=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';external=true;resize();keys={};touchDrive.axis=0;touchDrive.gas=touchDrive.brake=false;
      Object.assign(state,{...pose,gear:1,hand:false,engine:true,go:true,clock,turn:false,unit:-9999,oncoming:-9999,passPending:true,entry:'',parked:''});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
      driveAI=dt=>{state.clock+=dt;setTraffic(state.time,state.clock)};trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};loopR26.updateTraffic=()=>{};updateExtraTraffic=()=>{};for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
      positionCar(player,state.x,state.s,state.a);syncModels(0);return roadFits(state)};
      window.snap78=()=>({t:trip.time,x:state.x,s:state.s,a:state.a,v:state.v*3.6,limit:speedLimit(state),phase:signalState.phase,cross:signalState.crossPhase,fit:roadFits(state),contact:state.contact,
        rows:trip.infractions.map(r=>({code:r.code,where:r.where,speed:r.speed,limit:r.limit,distance:r.distance,what:r.what})),case:trip.flags.r35Case?.stage||null,flight:!!trip.flags.r35Case?.r65Chasing,officer:impoundOfficer.root.visible,warning:trip.flags.r76ParkingWarning,exposure:trip.flags.wrongDist||0,ended:trip.ended});
      window.ped78=(limit,target=null)=>{if(target){const a=Math.atan2(state.x-target.x,target.s-state.s);touchDrive.axis=sat(angleDiff(a,state.a)*4,-.98,.98)}else touchDrive.axis=0;
        keys={KeyW:abs(state.v)<limit-.13,KeyS:abs(state.v)>limit+.13};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;step(.05);return snap78()};
      window.stop78=()=>{keys={KeyS:true};touchDrive.axis=0;touchDrive.gas=false;touchDrive.brake=true;step(.05);return snap78()};
      window.end78=()=>{keys={};touchDrive.axis=0;touchDrive.gas=touchDrive.brake=false};
    }""")
    result={}
    def record(key, expression):
        result[key]=p.evaluate(expression)
        print(key,json.dumps(result[key],ensure_ascii=False),flush=True)
        return result[key]
    # A north approach: actual nose crosses the painted stopping bar
    # during yellow, then red starts before the centre clears the old
    # downstream coordinate. This is a committed crossing, not a violation.
    q=record('A_committed',"()=>{base78({x:2.15,s:247.8,a:PI,v:1.15},2.02);let trace=[];for(let i=0;i<95&&state.s>243.2&&!trip.ended;i++){const z=ped78(1.25);if(i%5===0||z.rows.length)trace.push(z);if(z.rows.length)break}end78();return trace}")
    # Deliberately enter the very same physical approach on an established
    # red; real movement must still record exactly one genuine offence.
    r=record('A_actual_red',"()=>{base78({x:2.15,s:247.8,a:PI,v:1.15},7);let trace=[];for(let i=0;i<95&&state.s>243.2&&!trip.ended;i++){const z=ped78(1.25);if(i%5===0||z.rows.length)trace.push(z);if(z.rows.length)break}end78();return trace}")
    # B demand controller: a green grant ages into yellow; enter with the
    # nose during yellow and let all-red start before the old centre-based
    # boundary. No false charge merely for completing that entry.
    bc=record('B_committed',"()=>{base78({x:-697.9,s:289.1,a:PI,v:1.9},29);loopR26.aspect(state,2);state.time=27.95;let trace=[];for(let i=0;i<76&&state.s>283.5&&!trip.ended;i++){const z=ped78(1.9);z.b=loopR26.aspect(state,2);if(i%4===0||z.rows.length)trace.push(z);if(z.rows.length)break}end78();return trace}")
    br=record('B_actual_red',"()=>{base78({x:-686,s:lineS(686),a:bearing(686),v:0},29);loopR26.aspect(state,0);Object.assign(state,{x:-697.9,s:289.1,a:PI,v:1.9,time:.05});let trace=[];for(let i=0;i<78&&state.s>283.5&&!trip.ended;i++){const z=ped78(1.9);z.b=loopR26.aspect(state,2);if(i%4===0||z.rows.length)trace.push(z);if(z.rows.length)break}end78();return trace}")
    # Actual queue stopped just beyond the A south stop line, within the
    # zebra. Driver cannot move without striking the visible lead vehicle.
    w=record('A_queue',"()=>{base78({x:-2.05,s:221.15,a:0,v:0},28);Object.assign(ai,{gone:false,d:229.5,x:-2.05,s:229.5,a:0,v:0,stopped:true,departing:false});positionCar(lead,ai.x,ai.s,ai.a);let trace=[];for(let i=0;i<435&&!trip.ended;i++){const z=stop78();if(i%40===0||i===434||z.case){trace.push(z);if(z.case)break}}end78();return trace}")
    # Physical rural road with mild excess below the game's agreed 20%
    # charge band; genuine over-limit warning remains, no severe response.
    v=record('mild_speed',"()=>{const q=loopR26.point(loopR26.project(-528,318).m);base78({...q,v:43/3.6},29);let trace=[];for(let i=0;i<174&&!trip.ended;i++){const g=loopR26.project(state.x,state.s,true),z=ped78(43/3.6,loopR26.point(g.m+Math.max(6,abs(state.v)*.85)));if(i%15===0||i===173||z.rows.length)trace.push(z);if(z.rows.length)break}end78();return trace}")
    # Sustained measured 49/40 still fined. No waiver based on manual mode.
    z=record('actual_speed',"()=>{const q=loopR26.point(loopR26.project(-528,318).m);base78({...q,v:49/3.6},29);let trace=[];for(let i=0;i<130&&!trip.ended;i++){const g=loopR26.project(state.x,state.s,true),z=ped78(49/3.6,loopR26.point(g.m+Math.max(6,abs(state.v)*.85)));if(i%10===0||z.rows.length)trace.push(z);if(z.rows.length)break}end78();return trace}")
    # Genuine wrong-way sustained movement through the actual opposite
    # bridge lane continues to be charged.
    d=record('actual_wrong',"()=>{base78({x:2.0,s:61,a:0,v:4.7},29);let trace=[];for(let i=0;i<100&&!trip.ended;i++){const z=ped78(4.7,{x:2,s:state.s+5});if(i%10===0||z.rows.length)trace.push(z);if(z.rows.length)break}end78();return trace}")
    # Repeated brief incursions corrected promptly (not a sustained
    # opposing-lane episode). The driver uses genuine steering and pedals.
    e=record('brief_lane_corrections',"()=>{base78({x:-1.4,s:71,a:0,v:4.7},29);let trace=[];for(let i=0;i<380&&!trip.ended;i++){const target=-.25+1.8*Math.sin(i*.05*1.05),z=ped78(4.7,{x:target,s:state.s+2.8});if(i%8===0||z.rows.length){z.wrong=r35Enforcement.frame(state,true)?.wrong;trace.push(z)}if(z.rows.length)break}end78();return trace}")
    (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
    if not baseline:
        assert q[-1]['s']<244.3 and not q[-1]['rows'] and not q[-1]['case'] and not any(z['contact'] for z in q),q
        assert any(z['phase']==1 and z['s']<247.07 for z in q) and any(z['phase']==2 for z in q),q
        assert any(x['code']=='red' for x in r[-1]['rows']),r
        assert bc[-1]['s']<285 and not bc[-1]['rows'] and not bc[-1]['case'] and not any(x['contact'] for x in bc),bc
        assert any(x['b']==1 and x['s']<288.42 for x in bc) and any(x['b']==2 for x in bc),bc
        assert any(x['code']=='red' for x in br[-1]['rows']),br
        assert w[-1]['t']>20 and not w[-1]['case'] and not w[-1]['rows'] and not w[-1]['warning']['count'],w
        assert v[-1]['t']>8 and all(x['fit'] and not x['contact'] and x['limit']==40 and not x['rows'] for x in v),v
        assert any(x['code']=='fast' and x['speed']>=x['limit']*1.2 for x in z[-1]['rows']),z
        assert any(x['code']=='wrong' for x in d[-1]['rows']),d
        assert e[-1]['t']>18 and not e[-1]['rows'] and not e[-1]['case'] and any(x['wrong'] for x in e) and not any(x['contact'] for x in e),e
    else:
        assert any(x['code']=='red' for x in q[-1]['rows']),q
        assert w[-1]['case'],w
        assert any(x['code']=='fast' for x in v[-1]['rows']),v
    assert not errors,errors
    (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
    b.close()
