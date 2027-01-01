// CPU-level regression exercising the actual R79 shader builder and R100
// patrol clone/reveal helpers. This is not an end-to-end driving run.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const {execFileSync}=require('child_process');
const repo=path.resolve(__dirname,'../..'),T=require(path.join(repo,'lib/three.min.js'));
const stream=fs.readFileSync(path.join(repo,'loop-r26.js'),'utf8').split('const r79StreamFade=')[1].split('const loopR26=')[0];
const fixed=fs.readFileSync(path.join(repo,'r35-enforcement.js'),'utf8');
const base=execFileSync('git',['show','366170c:r35-enforcement.js'],{cwd:repo,encoding:'utf8'});
function compile(src,patched){
 const scene=new T.Scene(),supportRoot=new T.Group(),shell=new T.Group(),material=new T.MeshStandardMaterial({color:0xf2f2f2});
 const body=new T.Mesh(new T.BoxGeometry(2,1,5),material);shell.add(body);supportRoot.add(shell);scene.add(supportRoot);
 const supportCar={root:supportRoot,shell,wheels:[],brake:[],blink:[]};
 const sandbox={T,scene,context:{},supportCar,supportLights:{},impoundBeacons:[],impoundHalos:[],
  sat:x=>Math.max(0,Math.min(1,x)),max:Math.max,mix:(a,b,t)=>a+(b-a)*t,ease:x=>x*x*(3-2*x),trip:{time:0}};
 vm.createContext(sandbox);
 const clone=src.substring(src.indexOf(' function r68ClonePatrol(){'),src.indexOf(' function clearFrontSupport('));
 const reveal=src.substring(src.indexOf(' const r84Reveals='),src.indexOf(patched?' // Read-only on-demand QA evidence':' function r84Pinned('));
 vm.runInContext('const r79StreamFade='+stream+'\n'+clone+'\n'+reveal+'\n'+
 'globalThis.helpers={r68ClonePatrol,r84Reveal,r84RenderReveal};',sandbox);
 const h=sandbox.helpers,p={x:0,s:0},q={x:0,s:80};
 h.r84Reveal(supportCar,p,q);
 const sourceLiveMat=body.material,extra=h.r68ClonePatrol(),extraBody=extra.shell.children[0],clonedLive=extraBody.material===sourceLiveMat;
 scene.add(extra.root);h.r84Reveal(extra,p,q);
 const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader,vertexShader:T.ShaderLib.standard.vertexShader};
 extraBody.material.onBeforeCompile(shader,{});
 const declarations=(shader.fragmentShader.match(/uniform float r79LodLo;/g)||[]).length;
 const discardBlocks=(shader.fragmentShader.match(/float r79Pattern=/g)||[]).length;
 sandbox.trip.time=2;
 patched?h.r84RenderReveal(extra,p,q):h.r84RenderReveal(extra);
 const restoredOriginal=extraBody.material===material,rootVisible=extra.root.visible;
 extra.root.visible=false;scene.remove(extra.root);
 if(patched)h.r84RenderReveal(extra,p,q);
 return {clonedLive,declarations,discardBlocks,restoredOriginal,rootVisible,reattachedVisible:extra.root.parent===scene&&extra.root.visible};
}
const before=compile(base,false),after=compile(fixed,true);
console.log(JSON.stringify({before,after},null,2));
assert(before.clonedLive&&before.declarations===2&&before.discardBlocks===2&&!before.restoredOriginal);
assert(!after.clonedLive&&after.declarations===1&&after.discardBlocks===1&&after.restoredOriginal&&after.rootVisible&&after.reattachedVisible);
