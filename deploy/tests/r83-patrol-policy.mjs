import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../../r35-enforcement.js', import.meta.url), 'utf8');
const functions = source.slice(source.indexOf(' function r75EscapeProgress('), source.indexOf(' function r83SurrenderUnit('));
const stats = {};
const trip = {time:0, flags:{}, infractions:[], log:[]};
const sandbox = vm.createContext({
  trip, abs:Math.abs, min:Math.min, max:Math.max,
  frame:()=>({key:'loop',dir:1}), cars:()=>[], inIncidentConflict:()=>false,
  r77PatrolBodies:()=>[{id:'primary',q:{x:-900,s:400}}],
  impoundScene:{active:false}, support:null, r62ExtraPose:()=>null,
  loopR26:{length:800}, pose:(_road,m)=>({x:m,s:400}),
  r58GameRisk:{clearance:()=>10}, speedLimit:()=>40, pursuitStats:()=>stats,
  flash(){}, show(){}, clearFineBanner(){}, placePolice(){}, r68SupportPose(){},
});
vm.runInContext(functions, sandbox);
const p = {x:-400,s:300,v:8,a:0};
const c = {stage:'search',r65Chasing:true,searchAge:10,round:1};
function loseOnce(){
  c.stage='search';c.searchAge=10;
  let changed=false;
  for(let i=0;i<100&&!changed;i++){
    p.x+=p.v*.1;trip.time+=.1;changed=sandbox.r75EscapeProgress(p,c,.1);
  }
  assert(changed);
  assert.equal(c.stage,'patrol');
  assert(!trip.ended&&!c.done);
}
loseOnce();
assert.equal(stats.r83Escapes,1);
assert.equal(c.r83Alert,1);
loseOnce();
assert.equal(stats.r83Escapes,2);
assert.equal(c.r83Alert,2);
// No nearby officers in this controlled cooling fixture. Dispatch is
// delayed so only the clean-driving policy is exercised here.
c.r83PatrolRetry=Infinity;
function quiet(n){
  for(let i=0;i<n;i++){trip.time+=.1;sandbox.r83PatrolStep(p,c,.1);}
}
quiet(160);
trip.infractions.push({code:'fast'});quiet(150);
assert.equal(c.r83Alert,2,'a new violation must reset the calm period');
quiet(105);
assert.equal(c.r83Alert,1);
assert.equal(c.stage,'patrol');
assert.equal(stats.r83Escapes,2);
assert(!trip.ended&&!c.done);
console.log('R83 repeat temporary separation and clean-driving cooldown passed');
