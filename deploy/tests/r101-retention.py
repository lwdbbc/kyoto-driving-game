"""Check exact protected R100/R97 source bytes for R101. On-device FPS remains separate."""
import subprocess,pathlib,hashlib,json,re
ROOT=pathlib.Path(__file__).resolve().parents[2]
R100='cabf16ffbfea0a7d80af704e3aa347530c464120'
R97='113f1ec4078c3a7bf26f65394511a2159c1450fa'
def git(*a): return subprocess.check_output(['git','-C',str(ROOT),*a])
def old(ref,f): return git('show',ref+':'+f)
def same(f,ref=R100): return (ROOT/f).read_bytes()==old(ref,f)
files='r35-enforcement.js rules.js r62-incident.js controls.js reverse-r25.js audio.js r31-autopilot.js r28-speed.js r31-stops.js places.js album.js getout.js journal.js navigation.js return.js r50-camera.js r41-road-feedback.js r48-grip.js traffic.js traffic-r14.js traffic-art.js sedan.js coach-glass-r9.js r46-coach.js landscape.js r28-nature.js r95-scenery.js cinematic-art.js crowd-appearance-r12.js crowd-motion-r10.js assets/people/heads-r98.glb assets/people/people-r98-atlas.webp'.split()
files+=git('ls-tree','-r','--name-only',R100,'photos').decode().splitlines()
result={f:same(f) for f in files}
assert all(result.values()),[f for f,v in result.items() if not v]
assert same('assets/cinematic/road-r97.webp',R97)
current=(ROOT/'drive.js').read_text()
baseline=old(R100,'drive.js').decode()
def section(s,a,b): return s[s.index(a):s.index(b,s.index(a)+len(a))]
# Mirror edits in render/menu only. The driving simulation, quality controller
# and accepted scene budget are not changed by R101.
for a,b in [('const qualityModes = {','const qualityKey ='),('const r79Perf=(()=>{','// R79: transition only'),('function r97SceneBudget(){','function r97TextureEvidence(')]:
 assert section(current,a,b)==section(baseline,a,b),a
print(json.dumps({'protectedR100FilesByteExact':len(files),'R97AsphaltExact':True,'qualityControllerExact':True,'R100EnforcementAndRulesExact':True,'photosFiles':len([f for f in files if f.startswith('photos/')]),'matches':result},ensure_ascii=False,indent=2))
