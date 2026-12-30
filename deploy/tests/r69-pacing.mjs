import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../../r35-enforcement.js',import.meta.url),'utf8');
const ctx=vm.createContext({});
vm.runInContext(source.slice(0,source.indexOf('const r35Enforcement=')),ctx);
const calc=(rows,c)=>JSON.parse(JSON.stringify(vm.runInContext('r69ScenePacing('+JSON.stringify(rows)+','+JSON.stringify(c)+')',ctx)));
const old=(rows,c)=>JSON.parse(JSON.stringify(vm.runInContext('r66ChallengeProfile('+JSON.stringify(rows)+','+JSON.stringify(c)+')',ctx)));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
const chase={r65Chasing:true};
const light={code:'fast',points:8,severity:'minor'},impact={code:'pedestrianHit',points:25,severity:'major',actualImpact:true},departure={code:'hitAndRun',points:24,severity:'major',plotEvidence:true},renewed={code:'escape',points:22,severity:'major',r65Confirmed:true};
assert.deepEqual(calc([light],chase),old([light],chase));
assert.deepEqual(calc([impact,departure],{}),old([impact,departure],{}));
const first=calc([impact,departure],chase),repeat=calc([impact,departure,renewed],chase);
close(first.crossDelay,2.4);close(first.extraDelay,3.2);close(repeat.crossDelay,1.2);close(repeat.extraDelay,2.0);
for(let points=49;points<=100;points++){
 const r=[impact,departure,{...renewed,points:points-49}],p=calc(r,chase),b=old(r,chase);
 assert.ok(p.crossDelay>=1.2&&p.crossDelay<=2.4);close(p.extraDelay-p.crossDelay,.8);
 assert.equal(p.review,b.review);assert.equal(p.fee,b.fee);assert.equal(p.tier,b.tier);
}
console.log('R69 game presentation timing assertions passed');
