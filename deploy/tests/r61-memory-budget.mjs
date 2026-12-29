// Unit regression of the actual R61 resource scheduler, not a Safari process test.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('../../core.js',import.meta.url),'utf8');
const drive=fs.readFileSync(new URL('../../drive.js',import.meta.url),'utf8');
const block=src.slice(src.indexOf('const r49Memory='),src.indexOf('const hemi ='));
const ratioCode=drive.slice(drive.indexOf('let r43BRenderZone='),drive.indexOf('let high = qualityMode'));
function sandbox(apple){
 class Mesh{onBeforeRender(){}}
 const stored=new Map();let ratio=1.85;
 const scope={T:{Mesh},r49AppleNative:apple,context:{},touchDevice:true,qualityMode:'high',qualityModes:{high:{ratio:1.85}},devicePixelRatio:2,min:Math.min,max:Math.max,trip:{flags:{},ended:false},recording:true,saveTrip(){},renderer:{getPixelRatio:()=>ratio,setPixelRatio:(n)=>{ratio=n;}},
   localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},console};
 vm.createContext(scope);vm.runInContext(block+'\n'+ratioCode+'\nthis.api={r49Memory,r43Budget,r43ApproachBudget};',scope);
 return {scope,stored,api:scope.api,ratio:()=>ratio,Mesh};
}
const {scope,api,ratio,stored,Mesh}=sandbox(true),{r49Memory:m,r43Budget:b,r43ApproachBudget:approach}=api;
const p={x:-702,s:270,time:0,go:true,finish:false};
function frame(dt){p.time+=dt;m.begin(p);approach(p);b.begin(p);}
frame(0);assert.equal(ratio(),1.15);assert.equal(b.active,true);assert.equal(m.chaseBudget,false);
const geom=(flag)=>({attributes:{position:{array:new Float32Array(30)}},userData:{[flag]:true},freed:0,dispose(){this.freed++;}});
const tex=()=>({userData:{r49StaticTexture:true},image:{width:32,height:16},freed:0,dispose(){this.freed++;}});
const geos=Array.from({length:24},()=>geom('r49Baked')), imported=Array.from({length:12},()=>geom('r61StaticAsset'));
const ts=Array.from({length:14},tex),all=[...geos,...imported];
function draw(g,t){new Mesh().onBeforeRender(null,null,null,g,{map:t});}
all.forEach((g,i)=>draw(g,ts[i%ts.length]));
scope.trip.flags.r35Case={done:false};frame(1);assert.equal(m.chaseBudget,true);
p.x=-310;p.s=300;frame(1);assert.equal(b.active,true);assert.equal(ratio(),1.15);
assert.equal(b.claim('route facade'),true);assert.equal(b.claim('loop scenery'),false);
for(let i=0;i<24;i++){frame(.5);draw(geos[0],ts[0]);m.sweep();}
assert.equal(geos[0].freed,0);assert.equal(ts[0].freed,0);assert(all.slice(1).every(g=>g.freed===1));assert(ts.slice(1).every(t=>t.freed===1));
assert(m.stats.geoFreed>=35&&m.stats.texFreed>=13);assert.equal(m.stats.residentGeoBytes,120);assert.equal(m.stats.residentTexPixels,512);
draw(imported[0],ts[1]);assert(m.stats.geoReused>=1&&m.stats.texReused>=1);
p.x=2.15;p.s=240;frame(1);assert.equal(b.active,true);assert.equal(ratio(),1.15);
assert(stored.get('kyoto.r49.lastCorridor'));scope.trip.flags.r35Case.done=true;frame(1);assert.equal(ratio(),1.15);
for(let i=0;i<25;i++){frame(.5);m.sweep();}
assert.equal(m.chaseBudget,false);assert.equal(ratio(),1.85);assert.equal(b.active,false);assert(!stored.has('kyoto.r49.lastCorridor'));
const desktop=sandbox(false);desktop.scope.trip.flags.r35Case={done:false};desktop.api.r49Memory.begin({x:-300,s:318,time:8,go:true});desktop.api.r43Budget.begin({x:-300,s:318,time:8,go:true});assert.equal(desktop.api.r49Memory.chaseBudget,false);assert.equal(desktop.api.r43Budget.active,false);
console.log(JSON.stringify({mobile:{budgetFrames:m.stats.chaseFrames,release:m.stats.geoFreed,reused:m.stats.geoReused,textureRelease:m.stats.texFreed,textureReused:m.stats.texReused,markerWrites:m.stats.markerWrites,peakResidentGeoBytes:m.stats.peakResidentGeoBytes,peakResidentTexPixels:m.stats.peakResidentTexPixels},ratioRestored:ratio(),desktopUnaffected:true}));
