/* Focused failure/lifecycle tests of real QA source with stubbed DOM/render
   APIs. These are not full browser or physical iPhone tests. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2]||'r90-qa-fps.js','utf8');
function setup(search='?qaFPS=1'){
 const byId=new Map(),listeners=new Map(),wlisteners=new Map(),raf=new Map(),timers=new Map(),intervals=new Map();
 let observers=[],now=100,seq=0,renderCalls=0,startCalls=0,downloaded=[];
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.classList={add:()=>{}};this.style={};this.hidden=false;this.disabled=false;this.open=false;this.textContent='';}
  set id(x){this._id=x;byId.set(x,this)}get id(){return this._id||''}setAttribute(){}
  append(...n){this.children.push(...n)} prepend(...n){this.children.unshift(...n)}appendChild(n){this.append(n)}
  insertAdjacentElement(where,n){this.adjacent=n}querySelector(sel){return sel==='.quality-row'?quality:null;}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);} click(){if(!this.disabled)this.fire('click');}
  fire(k,e={}){for(const fn of this.listeners[k]||[])fn({target:this,...e})}
  cloneNode(){const b=new Element(this.tag);b.textContent=this.textContent;return b;}removeAttribute(){} remove(){}focus(){}select(){}setSelectionRange(){}
  close(){this.open=false;for(const fn of observers)fn();}
  closest(sel){return sel.includes('#'+this.id)?this:null}
 }
 const menu=new Element('dialog');menu.id='panel';menu.open=true;
 const host=new Element('div');host.id='menuExtra';
 const quality=new Element('div'),result=new Element('div'),view=new Element('canvas');view.id='view';
 const doc={baseURI:'https://example.com/_releases/r101-test/',hidden:false,head:new Element('head'),body:new Element('body'),
  getElementById:k=>byId.get(k)||null,createElement:tag=>new Element(tag),
  querySelector:sel=>sel==='dialog[open]'?(menu.open?menu:null):sel==='#impoundModal .im-card'?result:null,
  addEventListener:(k,fn)=>{if(!listeners.has(k))listeners.set(k,[]);listeners.get(k).push(fn)}};
 const fire=(k,data={})=>{for(const fn of listeners.get(k)||[])fn(data)};
 const c={document:doc,location:{search},URLSearchParams,URL:{createObjectURL:blob=>{downloaded.push(blob);return'blob:qa'},revokeObjectURL(){}},Blob,
  Element,MutationObserver:class{constructor(fn){observers.push(fn)}observe(){}},innerWidth:666,innerHeight:402,visualViewport:{width:666,height:402,scale:1},devicePixelRatio:3,
  navigator:{userAgent:'test',clipboard:{writeText:async()=>{}}},performance:{now:()=>now},Date,
  requestAnimationFrame:fn=>{raf.set(++seq,fn);return seq},cancelAnimationFrame:id=>raf.delete(id),
  setTimeout:(fn,delay)=>{timers.set(++seq,{fn,delay});return seq},clearTimeout:id=>timers.delete(id),
  setInterval:fn=>{intervals.set(++seq,fn);return seq},clearInterval:id=>intervals.delete(id),
  addEventListener:(k,fn)=>{if(!wlisteners.has(k))wlisteners.set(k,[]);wlisteners.get(k).push(fn)},
  state:{go:false,x:-2,s:0,a:0,v:1,gear:1},trip:{ended:false,flags:{},infractions:[],time:0},
  paused:true,showingTour:false,r43Recovering:false,qualityMode:'high',currentAtmos:'day',assisted:false,seasonR21:{id:'spring'},r31Autopilot:{enabled:false},
  renderer:{getPixelRatio:()=>1.5,info:{render:{calls:1,triangles:1}}},context:{drawingBufferWidth:999,drawingBufferHeight:603,isContextLost:()=>false},
  r79Perf:{pressure:1},r97SceneBudget:()=>1,cinema:{mainFrameStats:{calls:888,triangles:999}},
  r40PoliceVisual:{stats:()=>({previewReason:'test'})},r101StreetLifeEvidence:()=>({gion:1}),r100VisualBudgetEvidence:()=>{throw Error('optional scene failed')},
  r97GraphicsEvidence:()=>{throw Error('optional GPU failed')},r35Enforcement:{r100PatrolVisualEvidence:()=>null},r74Fleet:()=>[],impoundOfficer:{root:{visible:false}},r62Incident:{driverOutside:()=>false},flash:()=>{},
  render(){renderCalls++},start(){startCalls++;c.state.go=true;},toggleMenu(x){c.paused=x;menu.open=x;for(const fn of observers)fn();}
 };
 c.window=c;vm.createContext(c);const original=c.render;vm.runInContext(source,c);
 function advance(t,withRender=true){now+=t;if(withRender)c.render();for(const [id,fn] of [...raf]){raf.delete(id);fn(now);}}
 function click(id){byId.get(id).click();}function active(){return c.kyotoQaFps.active;}
 return {c,doc,menu,byId,fire,advance,click,active,original,intervals,timers,wlisteners,downloaded,get startCalls(){return startCalls;}};
}
assert.equal(setup('').c.kyotoQaFps,undefined,'ordinary URL does not initialize');
const t=setup(),{c,doc,byId}=t;
assert.equal(byId.get('r101QaSave').disabled,true);
t.click('r101QaStart');assert.equal(t.startCalls,1);assert(t.active());assert(c.render!==t.original);
for(let i=0;i<601;i++){c.state.s+=.02;t.advance(1000/60);}
const valid=c.kyotoQaFps.report;assert(valid.valid);assert(valid.measuredMs>=10000);assert.equal(valid.renderRatioMin,1.5);assert.equal(valid.meanDeliveredFps,60);assert(valid.evidenceErrors.some(e=>e.includes('optional GPU failed')));assert.equal(valid.startGraphics,null);assert.equal(valid.startVisualBudget.streetLife.gion,1);assert.equal(valid.startVisualBudget.mainFrame.calls,888);assert.equal(c.render,t.original);assert(!byId.get('r101QaStart').disabled&&!byId.get('r101QaSave').disabled);
t.click('r101QaSave');assert.equal(t.downloaded.length,1);
c.toggleMenu(true);t.click('r101QaStart');t.advance(400);t.advance(400);t.advance(15500);assert(c.kyotoQaFps.report.valid&&!c.kyotoQaFps.report.windowComparable&&c.kyotoQaFps.report.durationWarning);assert.equal(c.kyotoQaFps.lastValid,valid);assert(!byId.get('r101QaSave').disabled&&byId.get('r101QaStatus').textContent.includes('需重测'));
c.toggleMenu(true);t.click('r101QaDiagnostic');assert(c.kyotoQaFps.diagnosticActive);c.toggleMenu(true);t.click('r101QaStart');assert(t.active()&&!c.kyotoQaFps.diagnosticActive&&t.intervals.size===0);
t.advance(1000);doc.hidden=true;t.fire('visibilitychange');assert(!t.active());assert.equal(c.render,t.original);assert(!c.kyotoQaFps.report.valid&&c.kyotoQaFps.report.reason.includes('隐藏'));assert.equal(c.kyotoQaFps.lastValid,valid);assert(!byId.get('r101QaSave').disabled&&!byId.get('r101QaPrior').hidden);doc.hidden=false;
c.toggleMenu(true);t.click('r101QaStart');t.advance(1000);c.toggleMenu(true);assert(!t.active()&&c.kyotoQaFps.report.reason.includes('打开菜单'));
t.click('r101QaStart');t.advance(1000);c.state={...c.state,go:false};t.advance(1000);assert(!t.active()&&c.kyotoQaFps.report.reason.includes('重新出发'));
c.toggleMenu(true);t.click('r101QaStart');t.advance(1000);c.trip.ended=true;t.advance(1000);assert(!t.active()&&c.kyotoQaFps.report.reason.includes('结束'));c.toggleMenu(true);t.click('r101QaStart');assert(!t.active()&&!byId.get('r101QaStart').disabled);c.trip.ended=false;
c.toggleMenu(true);t.click('r101QaDiagnostic');assert(c.kyotoQaFps.diagnosticActive);c.toggleMenu(true);c.trip.ended=true;for(const fn of [...t.intervals.values()])fn();assert(!c.kyotoQaFps.diagnosticActive,'paused end must stop diagnostic interval');c.trip.ended=false;
t.click('r101QaStart');assert(t.active());const watchdog=[...t.timers.values()].find(o=>o.delay===25000);watchdog.fn();assert(!t.active()&&c.kyotoQaFps.report.reason.includes('没有收到完整帧回调'));assert.equal(c.render,t.original);assert(!byId.get('r101QaStart').disabled);
console.log('PASS QA opt-in, predrive, actual render counter, independent optional evidence failure, fresh valid report, download, diagnostics mutual exclusion, hidden/menu/restart/end/watchdog recovery, preserve prior valid');
