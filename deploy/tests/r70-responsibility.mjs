import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const s=fs.readFileSync(new URL('../../rules.js',import.meta.url),'utf8');
const c=vm.createContext({});
vm.runInContext(s.slice(s.indexOf('function r70ContactEvidence'),s.indexOf('function offense(')),c);
const result=(e)=>vm.runInContext('r70GameResponsibility('+JSON.stringify(e)+')',c);
const standard={f:4.7,l:.2,alignment:1,own:4,otherAlong:1};
assert.equal(result(standard),'本车追尾责任');
assert.equal(result({...standard,f:-4.7,own:2,otherAlong:5}),'后车追尾责任');
assert.equal(result({...standard,f:-4.7,own:-2,otherAlong:0}),'本车倒车碰撞责任');
assert.equal(result({...standard,f:-4.7,own:-2,otherAlong:4}),'车辆碰撞 · 责任待定');
assert.equal(result({...standard,f:1,l:3,alignment:0}),'车辆碰撞 · 责任待定');
assert.equal(result(null),'车辆碰撞 · 责任待定');
console.log('R70 game contact assessment assertions passed');
// Real low-speed same-direction rear-end is an inspection-eligible game
// collision, irrespective of the general 14.4/28.8 km/h danger thresholds.
const actual=(d)=>vm.runInContext('r100ActualRearEnd('+JSON.stringify(d)+')',c);
const rear={actualImpact:true,cause:'vehicle',relativeSpeed:4.7,r70Contact:{...standard,own:1.5,otherAlong:.2}};
assert.equal(actual(rear),true);
assert.equal(actual({...rear,actualImpact:false}),false);
assert.equal(actual({...rear,cause:'road'}),false);
assert.equal(actual({...rear,cause:'fixture'}),false);
assert.equal(actual({...rear,r70Contact:{...rear.r70Contact,own:.1,otherAlong:.09}}),false);
assert.equal(actual({...rear,r70Contact:{...rear.r70Contact,l:4.7}}),false);
assert.equal(actual({...rear,r70Contact:{...rear.r70Contact,alignment:-1}}),false);
assert.equal(actual({...rear,r70Contact:{...rear.r70Contact,f:-4.7}}),false);
console.log('R100 actual same-direction rear-end evidence assertions passed');
