// Unit proof against the production scheduler; no driving state changed.
// Actual menu/steering, geometry and mirror image checks are separate.
'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const code=fs.readFileSync(path.join(__dirname,'../../r40-police-visual.js'),'utf8');
const segment=code.slice(code.indexOf('  function exteriorWanted('),code.indexOf('  function hideExterior('));
const p={go:true,gear:1,finish:false,parked:false,v:6,time:8};
const env={p,context:{isContextLost:()=>false},trip:{ended:false,mode:'standard'},
 paused:false,showingTour:false,document:{hidden:false,body:{classList:{contains:()=>false}},querySelector:()=>null},
 movingCase:()=>false,r35Enforcement:{activeChase:()=>false},touchDevice:true,r43Budget:{active:false},
 abs:Math.abs,previewOwner:p,previewWantedBefore:true,previewCache:true,lastPreviewFrame:10,previewRetryAt:-Infinity};
vm.createContext(env);vm.runInContext(segment+';globalThis.h={exteriorWanted,previewPeriod,exteriorPreviewDue}',env);
const h=env.h;
assert.equal(h.exteriorWanted(p,true,false),'driving');
assert.equal(h.previewPeriod(p,3),12);
assert.equal(h.previewPeriod(p,9),17);
assert.equal(h.exteriorPreviewDue(p,true,false,26,9),false);
assert.equal(h.exteriorPreviewDue(p,true,false,27,9),true);
assert.equal(h.exteriorPreviewDue(p,true,false,0,9),true,'frame reset on quality/rotate');
env.movingCase=()=>true;env.r35Enforcement.activeChase=()=>true;env.r43Budget.active=true;
assert.equal(h.previewPeriod(p,3),12);
assert.equal(h.exteriorPreviewDue(p,true,false,22,3),true);
// Empty rear subject or changing patrol identity never affects wanted
// or invalidates an established real image; it only changes useful FOV.
env.rearSubject='';assert.equal(h.exteriorWanted(p,true,false),'driving');
env.rearSubject='support';assert.equal(h.exteriorWanted(p,true,false),'driving');
env.rearSubject='primary';assert.equal(h.exteriorWanted(p,true,false),'driving');
assert.equal(h.exteriorWanted(p,false,false),'cabin');
assert.equal(h.exteriorWanted(p,true,true),'reverse');
p.parked=true;assert.equal(h.exteriorWanted(p,true,false),'paused');p.parked=false;
env.paused=true;assert.equal(h.exteriorWanted(p,true,false),'paused');env.paused=false;
env.showingTour=true;assert.equal(h.exteriorWanted(p,true,false),'paused');env.showingTour=false;
env.trip.mode='demo';assert.equal(h.exteriorWanted(p,true,false),'idle');env.trip.mode='standard';
env.trip.ended=true;assert.equal(h.exteriorWanted(p,true,false),'idle');env.trip.ended=false;
env.previewRetryAt=10;env.previewCache=false;
assert.equal(h.exteriorPreviewDue(p,true,false,30,9),false,'transient error backoff');
p.time=10.1;assert.equal(h.exteriorPreviewDue(p,true,false,30,9),true,'retry, not disabled forever');
console.log(JSON.stringify({passed:true,normalCadence:[12,17],pursuitCadence:12,subjectIndependent:true,explicitHidden:'cabin/reverse/parked/menu/album/demo/ended',retryAfterTransientError:true}));
