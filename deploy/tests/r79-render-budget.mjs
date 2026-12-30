// Deterministic controller tests; real browser rendering separate in
// r79-perf-benchmark.py. Device/browser acceptances are not claimed here.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../../drive.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('const r79Perf='),source.indexOf('function resize()'));
const env={
 context:{},devicePixelRatio:3,
 qualityMode:'standard',qualityModes:{eco:{ratio:.85,shadow:0,mirror:6},standard:{ratio:1.25,shadow:1024,mirror:4},high:{ratio:1.85,shadow:2048,mirror:3}},
 r43BRenderZone:false,r43RatioCap:()=>.95,touchDevice:true,
 min:Math.min,max:Math.max,shadow:0,budget:0,ratio:1,
 performance:{now:()=>0},r35Enforcement:{activeChase:()=>env.chasing},
 renderer:{getPixelRatio:()=>env.ratio,setPixelRatio:v=>{env.ratio=v},shadowMap:{enabled:true}},
 cinema:{setBudget:v=>{env.budget=v}},applyShadowResolution:v=>{env.shadow=v},
};
vm.createContext(env);
vm.runInContext(code+';globalThis.f=r79Perf;',env);
const f=env.f;f.refresh();f.apply();
assert.equal(env.ratio,1.25);
for(let t=55;t<=6600;t+=55)f.observe(55,t);
assert.equal(f.pressure,3);assert.ok(Math.abs(env.ratio-.85)<.001);assert.equal(env.budget,3);
assert.equal(f.mirrorCadence(false),10);assert.equal(f.mirrorCadence(true),4);
env.chasing=true;assert.equal(f.mirrorCadence(false),4);env.chasing=false;
f.observe(3000,10000);assert.equal(f.pressure,3);
let now=10000;for(let i=0;i<800;i++)f.observe(16.7,now+=16.7);
assert.equal(f.pressure,0);assert.equal(env.ratio,1.25);assert.equal(env.budget,0);
env.r43BRenderZone=true;f.apply();assert.equal(env.ratio,.95);
for(let i=0;i<130;i++)f.observe(55,now+=55);
assert.equal(f.pressure,3);assert.ok(Math.abs(env.ratio-.646)<.001);
env.r43BRenderZone=false;env.qualityMode='high';f.refresh();f.apply();
assert.equal(f.pressure,0);assert.equal(env.ratio,1.85);assert.equal(env.shadow,1024);
for(let i=0;i<130;i++)f.observe(55,now+=55);
assert.equal(env.shadow,512);assert.ok(Math.abs(env.ratio-1.258)<.001);
env.qualityMode='eco';f.refresh();f.apply();assert.equal(env.ratio,.85);
console.log(JSON.stringify({pass:true,stats:f.stats}));
