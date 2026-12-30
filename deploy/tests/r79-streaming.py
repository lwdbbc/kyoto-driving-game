"""R79 commercial streaming and B geometry regressions.

Actual game page and manual physics, controlled initial positions, static
collision and road-fit checks preserved. Moving traffic isolated so it
does not obscure the facade being measured. Geometry update ticks run
separately from GPU paint; screenshots are actual WebGL frames. Timing
values are construction CPU time, not iPhone frame rates. KYOTO_BASELINE=1
runs the same experiment against R78 (expected hard pop, no LOD fields).
"""
import base64
import json
import os
import pathlib
import statistics
from playwright.sync_api import sync_playwright

D = pathlib.Path(os.environ["KYOTO_PROOF_DIR"])
D.mkdir(parents=True, exist_ok=True)
baseline = os.environ.get("KYOTO_BASELINE") == "1"
with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.environ["CHROMIUM_PATH"], headless=True,
        args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
              "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
    )
    p = b.new_page(viewport={"width":852,"height":393},
                   device_scale_factor=1,is_mobile=True,has_touch=True)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    p.goto(os.environ["KYOTO_TEST_URL"].split("#")[0]+"#capture",
           wait_until="domcontentloaded",timeout=120000)
    p.wait_for_function("window.kyotoBoot?.ready&&startupR20.allowed",timeout=120000)
    p.evaluate("""()=>{window.recordedBuilds=[];
      const original=r28Commerce.build;
      r28Commerce.build=(...args)=>{const before=r28Commerce.stats.shopFronts.length;
        original(...args);const after=r28Commerce.stats.shopFronts.length,z=args[1];
        if(after>before)recordedBuilds.push({lo:z.lo,hi:z.hi,dist:Math.hypot(state.x-z.mid.x,state.s-z.mid.s),shops:after-before});
      };
      window.pose79=(m,dir,speed)=>{modeChoice='free';reset(false);start();setAssist(false,true);external=true;
        const q=loopR26.point(m),lat=dir<0?4.1:0;
        Object.assign(state,{x:q.x+lat*cos(q.a),s:q.s+lat*sin(q.a),a:q.a+(dir<0?PI:0),v:speed,
          gear:1,hand:false,engine:true,go:true,clock:28,turn:true,unit:-9999,oncoming:-9999,passPending:true});
        Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
        // Isolate only incidental traffic and offense dispatch in this
        // scenery benchmark, not the actual physics/static collision.
        offense=()=>{};trip.mode='demo';
        driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};
        hillMeetR24.current=()=>null;loopR26.updateTraffic=()=>{};loopR26.trafficCars=()=>[];
        updateExtraTraffic=()=>{};for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
        syncModels(0);return roadFits(state);
      };
      window.advance79=(dir,speed,fromB=false)=>{for(let i=0;i<2;i++){
        const g=loopR26.project(state.x,state.s,true),q=loopR26.point(g.m+dir*6),lat=dir<0?4.1:0,
          x=q.x+lat*cos(q.a),s=q.s+lat*sin(q.a),target=Math.atan2(state.x-x,s-state.s);
        touchDrive.axis=sat(angleDiff(target,state.a)*4,-.98,.98);
        const goal=fromB&&g.m<66?5.45:speed;
        keys={KeyW:state.v<goal+.10,KeyS:state.v>goal+.40};touchDrive.gas=!!keys.KeyW;touchDrive.brake=!!keys.KeyS;
        step(.05);
      }
      const t=performance.now();r43Budget.begin(state);loopR26.update(state);const ms=performance.now()-t;
      return {m:loopR26.project(state.x,state.s).m,x:state.x,s:state.s,v:state.v,fit:roadFits(state),contact:state.contact,
        contactKind:state.r54ContactKind,ended:trip.ended,ms,shops:r28Commerce.stats.shopFronts.length,
        builds:recordedBuilds.slice(),stream:loopR26.streamSnapshot?.(state)};
      };
      window.pixel79=()=>{render();return renderer.domElement.toDataURL('image/png').split(',')[1]};
    }""")
    R = p.evaluate("loopR26.commercialRanges[0]")
    allruns = []
    # Start cold, 300m outside 此 commercial district; the player advances
    # by pedal-driven physics at 70 km/h with one budget tick per 0.1s.
    # Then reset only the gameplay state and drive the opposite lane.
    runs = [(-1, R["hi"]+300,19.3,120,220),
            (1, R["lo"]-87,19.3,245,250),
            (-1,R["hi"]+140,13.7,192,140)]
    for i,(direction,m,speed,target,frames) in enumerate(runs):
        if baseline and i>0: break
        assert p.evaluate("v=>pose79(...v)",[m,direction,5.45 if i==1 else speed])
        traces=[];shots=set()
        for tick in range(frames):
            a=p.evaluate("v=>advance79(...v)",[direction,speed,i==1])
            traces.append(a)
            if tick%25==0: print("drive",i,tick,round(a["m"],1),round(a["v"]*3.6,1),a["shops"],flush=True)
            if i==0 and os.environ.get("KYOTO_NO_IMAGES")!="1":
                for threshold in (320,280):
                    if a["m"]<=threshold and threshold not in shots:
                        png=p.evaluate("pixel79()")
                        (D/f"approach-{threshold}.png").write_bytes(base64.b64decode(png));shots.add(threshold)
            if a["contact"] or a["ended"] or (direction<0 and a["m"]<target) or (direction>0 and a["m"]>target): break
        allruns.append({"direction":direction,"targetSpeed":speed,"trace":traces})
        (D/"streaming.json").write_text(json.dumps({"runs":allruns,"errors":errors},indent=2))
    # B public realm: complete pending static work at an approach, inspect
    # authored four road directions, not a signal-timing assertion.
    bstats = p.evaluate("""()=>{const q=loopR26.point(95);pose79(95,-1,0);
      for(let i=0;i<160;i++){r43Budget.begin(state);loopR26.update(state);}
      return {junction:{...r37BJunction.stats},shopFronts:r28Commerce.stats.shopFronts.slice(),
        stream:loopR26.streamSnapshot?.(state)?.stats};}""")
    (D/"junction.json").write_text(json.dumps(bstats,indent=2))
    result={"runs":allruns,"errors":errors,"junction":bstats}
    (D/"streaming.json").write_text(json.dumps(result,indent=2))
    if not baseline:
        cold=allruns[0]["trace"]
        assert max(a["v"] for a in cold)*3.6>68
        assert all(a["fit"] for a in cold)
        assert cold[0]["m"]-cold[-1]["m"]>180
        assert max(a["v"] for a in allruns[1]["trace"])*3.6>68
        assert allruns[1]["trace"][-1]["m"]-allruns[1]["trace"][0]["m"]>130
        # Examine ONLY Ninen patches; cold spawn may be adjacent to
        # another district. At <=54m detailed assets must be ready.
        patches=lambda a:[z for z in a["stream"]["patches"] if z["lo"]<R["hi"]+8 and z["hi"]>R["lo"]-8]
        for run in allruns:
            assert all(z["full"] for a in run["trace"] for z in patches(a) if z["dist"]<54),run["direction"]
        # At distances traversed by the cold approach, the shell/full
        # mask transitions are monotone in distance, complementary and
        # never a one-frame jump from no detail to full detail.
        blend=[]
        for a in cold:
            for z in patches(a):
                if z["shellVisible"] and z["fullVisible"]:
                    assert abs(z["shellLo"]-z["fullHi"])<1e-6
                    blend.append(z["fullHi"])
        assert blend and min(blend)<.25 and max(blend)>.75
        # The cold starting position is just inside the rear Sannen
        # silhouette horizon. Its reveal must start below opaque.
        firstShells=[z["shellReveal"] for a in cold for z in a["stream"]["patches"] if z["shell"] and .0<z["shellReveal"]<1]
        assert firstShells and min(firstShells)<.30
        for prev,cur in zip(cold,cold[1:]):
            P={z["lo"]:z for z in patches(prev)}
            for z in patches(cur):
                old=P[z["lo"]]
                assert cur["stream"]["stats"]["buildJobs"]-prev["stream"]["stats"]["buildJobs"]<=2
                if z["fullHi"] is not None and old["fullHi"] is not None and abs(z["dist"]-old["dist"])<3:
                    assert abs(z["fullHi"]-old["fullHi"])<.25
        j=bstats["junction"]
        assert len(j["heads"])==4 and len(j["crossings"])==4 and len(j["plazas"])==4
        assert not j["buildFailures"],j["buildFailures"]
        fronts=bstats["shopFronts"]
        assert len({(o["district"],o["m"],o["side"]) for o in fronts})==len(fronts)
    assert not errors,errors
    print("OK",[(r["direction"],len(r["trace"]),round(r["trace"][-1]["m"],1),
                 r["trace"][-1].get("contactKind")) for r in allruns],bstats.get("stream"),flush=True)
    b.close()
