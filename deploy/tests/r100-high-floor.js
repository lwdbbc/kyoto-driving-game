const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(process.argv[2]||require('path').join(__dirname,'../../drive.js'),'utf8');
const q=source.slice(source.indexOf('const qualityModes = {'),source.indexOf('const qualityKey ='));
const perf=source.slice(source.indexOf('const r79Perf=(()=>{'),source.indexOf('// R79: transition only'));
const sceneBudget=source.slice(source.indexOf('function r97SceneBudget(){'),source.indexOf('function r97TextureEvidence('));
let time=1000,ratio=1.0;const shadowCalls=[],pixelCalls=[];
const context={get drawingBufferWidth(){return Math.floor(666*ratio)},get drawingBufferHeight(){return Math.floor(402*ratio)}};
const sandbox={performance:{now:()=>time},context,devicePixelRatio:3,qualityMode:'high',r49Memory:{apple:true},r43BRenderZone:false,r43RatioCap:()=>1.50,r43BeforeRatio:null,r43ZoneRatio:null,currentAtmos:'day',touchDevice:true,renderer:{getPixelRatio:()=>ratio,setPixelRatio:r=>{ratio=r;pixelCalls.push(r)},shadowMap:{enabled:true}},applyShadowResolution:size=>shadowCalls.push(size),cinema:{setBudget(){}},r96ResolutionInfo(){},min:Math.min,max:Math.max,Math,Number,console};
vm.createContext(sandbox);vm.runInContext(q+perf+sceneBudget+';globalThis.perf=r79Perf;globalThis.budget=r97SceneBudget;',sandbox);
const rows=[];function add(name){const p=sandbox.perf;rows.push({name,pressure:p.pressure,budget:sandbox.budget(),ratio,buffer:[context.drawingBufferWidth,context.drawingBufferHeight]});assert.equal(ratio,1.5);assert.ok(sandbox.budget()<=2);}
sandbox.perf.refresh();sandbox.perf.apply();add('initial');
for(let n=0;n<340;n++){time+=27.89;sandbox.perf.observe(27.89,time);if(!rows.some(r=>r.pressure===sandbox.perf.pressure))add('R99 mean interval synthetic pressure step');}
for(let n=0;n<100;n++){time+=120;sandbox.perf.observe(120,time);if(!rows.some(r=>r.pressure===sandbox.perf.pressure))add('extreme synthetic pressure');}
assert.equal(sandbox.perf.pressure,3);assert.equal(sandbox.budget(),2);add('pressure3 floor');
sandbox.r43BRenderZone=true;sandbox.perf.apply();add('B/pursuit');sandbox.currentAtmos='dusk';sandbox.perf.apply();add('B/pursuit night');
assert.deepEqual(pixelCalls,[1.5]);console.log(JSON.stringify({label:'source-level VM test of actual controller, not GPU/phone FPS',samples:rows,pixelCalls,shadowCalls},null,2));
