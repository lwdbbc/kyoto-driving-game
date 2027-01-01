"""R102 protected code/assets: byte equality to R101 except explicit task files."""
import subprocess,pathlib,json,re,hashlib
root=pathlib.Path(__file__).resolve().parents[2]
base='a4df902e41aafce1fd9d5ca7a80a61471529c9f9'
def git(*args):return subprocess.check_output(['git','-C',str(root),*args])
def old(ref,name):return git('show',ref+':'+name)
protected=[]
allow={'index.html','audio.js','r35-enforcement.js','loop-r26.js','traffic-art.js','traffic-r14.js','crowd-appearance-r12.js','gion-crowd.js','r28-commerce.js','route-life.js','startup-r20.js'}
for name in git('ls-tree','-r','--name-only',base).decode().splitlines():
 if name in allow:continue
 if name.startswith(('assets/','photos/','music/','lib/')) or ('/' not in name and name.endswith(('.js','.css','.webp','.jpg','.png'))):protected.append(name)
checks={f:(root/f).read_bytes()==old(base,f) for f in protected};assert all(checks.values()),[f for f,v in checks.items() if not v]
current=(root/'r35-enforcement.js').read_text();baseline=old(base,'r35-enforcement.js').decode()
for a,b in [('const R92_RULE=',';',),('const R99_BEGINNER=','});')]:
 def chunk(s):i=s.index(a);return s[i:s.index(b,i)+len(b)]
 assert chunk(current)==chunk(baseline),a
# preserve author-approved police levels, pursuit base archive and R101 scene controller;
# full drive source exact including grade text and physical controls.
print(json.dumps({'protectedFiles':len(checks),'photoFiles':sum(f.startswith('photos/') for f in protected),'R92ThresholdsExact':True,'R99ProfileExact':True,'r101DriveAndQualityExact':checks.get('drive.js'),'R101RearviewExact':checks.get('r40-police-visual.js'),'R101QAExact':checks.get('r90-qa-fps.js'),'matches':checks},ensure_ascii=False,indent=2))
