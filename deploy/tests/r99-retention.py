"""Compare the exact approved pursuit archive and R98 visual/source baseline.
Pass R98 ref and R93 archive ref accessible in checkout; no simulated proof.
"""
import pathlib, subprocess, sys,re,json,hashlib
root=pathlib.Path(__file__).resolve().parents[2]
def git(*args):return subprocess.check_output(['git','-C',str(root),*args])
base=sys.argv[1];archive=sys.argv[2]
r98_paths=['assets/people/heads-r98.glb','assets/people/people-r98-atlas.webp','crowd-appearance-r12.js','gion-crowd.js','crowd-motion-r10.js','people-art.js','sedan.js','traffic-r14.js','traffic-art.js','r46-coach.js','coach-glass-r9.js','gion-pilot.js','r95-scenery.js','landscape.js','r28-nature.js','night-r19.js','street.js','cinematic-art.js','drive.js','r31-autopilot.js','r28-speed.js','places.js','album.js','getout.js','journal.js','r62-incident.js','r40-police-visual.js','r50-camera.js','r41-road-feedback.js','r48-grip.js','controls.js','return.js','navigation.js','reverse-r25.js','audio.js','rules.js']
r98_paths=[x for x in r98_paths if (root/x).exists()]
r98_paths += git('ls-tree','-r','--name-only',base,'photos').decode().splitlines()
matches={name:hashlib.sha256((root/name).read_bytes()).hexdigest()==hashlib.sha256(git('show',base+':'+name)).hexdigest() for name in r98_paths}
line=lambda b:re.search(rb'const R92_RULE=Object\.freeze\([^\n]+',b)[0]
current=(root/'r35-enforcement.js').read_bytes()
r93=git('show',archive+':r35-enforcement.js')
assert line(current)==line(r93)==line(git('show',base+':r35-enforcement.js'))
assert all(matches.values()),[x for x,v in matches.items() if not v]
print(json.dumps({'exactR98Files':len(matches),'R92ThresholdsExact':True,'R93Archive':git('rev-parse',archive).decode().strip(),'R98Baseline':git('rev-parse',base).decode().strip(),'matches':matches},ensure_ascii=False,indent=2))
