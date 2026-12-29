const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const base=path.join(__dirname,'..'),ids=new Map(),storage=new Map(),windowEvents={},documentEvents={};
let activeElement=null,focused=true;
class El{
 constructor(tag='div',id='',parent=null){this.tagName=tag.toUpperCase();this.id=id;this.parent=parent;this.children=[];this.style={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.scrollTop=0;this.options=[];this.selectedIndex=0;this.classes=new Set();this.classList={add:n=>this.classes.add(n),remove:n=>this.classes.delete(n)};if(id)ids.set(id,this);if(parent)parent.children.push(this)}
 set innerHTML(html){this._html=html;const forget=e=>{if(e.id&&ids.get(e.id)===e)ids.delete(e.id);e.children.forEach(forget)};this.children.forEach(forget);this.children=[];parse(html,this)}
 get innerHTML(){return this._html||''}
 replaceChildren(...items){this.children=items;}
 addEventListener(){}
 setAttribute(k,v){this[k]=v}
 focus(){activeElement=this}
 blur(){if(activeElement===this)activeElement=null}
 click(){if(!this.disabled)this.onclick?.()}
 scrollIntoView(){}
 getClientRects(){return this.closest('[hidden]')?[]:[this.getBoundingClientRect()]}
 getBoundingClientRect(){const all=allControls(this.closestRoot());const i=Math.max(0,all.indexOf(this));return {left:20,top:i*50,width:200,height:40}}
 closestRoot(){let p=this;while(p.parent&&!['titlePanel','panel'].includes(p.id))p=p.parent;return p}
 closest(selector){for(let e=this;e;e=e.parent)if(selector==='[hidden]'&&e.hidden)return e;return null}
 querySelectorAll(){return allControls(this).filter(e=>!e.disabled)}
 dispatchEvent(e){if(this.tagName==='SELECT'&&e.type==='change')this.value=this.options[this.selectedIndex].value;this['on'+e.type]?.(e)}
 getContext(){if(!this.ctx)this.ctx=new Proxy({canvas:this,createRadialGradient(){return{addColorStop(){}}}},{get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}});return this.ctx}
}
function allControls(root){return root.children.flatMap(e=>['BUTTON','INPUT','SELECT'].includes(e.tagName)?[e]:allControls(e))}
function parse(html,root){
 const stack=[root],voidTags=new Set(['input','meta','link','br','img','hr']);
 for(const m of html.matchAll(/<\/?([a-z][\w-]*)([^>]*)>/gi)){
  const [whole,tag,attrs]=m;if(whole.startsWith('</')){for(let i=stack.length-1;i>0;i--)if(stack[i].tagName===tag.toUpperCase()){stack.length=i;break}continue}
  const id=attrs.match(/\bid="([^"]+)"/)?.[1]||'',parent=stack.at(-1),e=new El(tag,id,parent);
  e.hidden=/\bhidden(?=\s|$)/.test(attrs);e.disabled=/\bdisabled(?=\s|$)/.test(attrs);e.value=attrs.match(/\bvalue="([^"]+)"/)?.[1]||'';
  if(tag==='option')parent.options.push(e);
  if(!voidTags.has(tag))stack.push(e);
 }
}
const root=new El('body');parse(fs.readFileSync(path.join(base,'index.html'),'utf8'),root);
const get=id=>ids.get(id)||new El('div',id);
const document={getElementById:get,createElement:n=>new El(n),hidden:false,get activeElement(){return activeElement},hasFocus:()=>focused,addEventListener:(e,f)=>(documentEvents[e]??=[]).push(f)};
const window={addEventListener:(e,f)=>(windowEvents[e]??=[]).push(f)};
let pads=[],now=0;
const env={document,window,navigator:{getGamepads:()=>pads},innerWidth:1280,innerHeight:800,devicePixelRatio:1,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},requestAnimationFrame:()=>{},HTMLButtonElement:El,Event:class{constructor(type){this.type=type}},console};
const source=fs.readFileSync(path.join(base,'game.js'),'utf8').replace("setMode('title');requestAnimationFrame(tick);","setMode('title');globalThis.test={pad,stickVector,pollGamepad,tick,getMode:()=>mode,getState:()=>state,getPlayer:()=>player,getPlaces:()=>places,getAttackCooldown:()=>attackCooldown,getDashAngle:()=>dashAngle,getStamina:()=>stamina,showCustomization,showShop,showProgression,gainXP,discoverRune,closePanel,keys,playerRank};requestAnimationFrame(tick);");
vm.createContext(env);vm.runInContext(source,env);const t=env.test;
const g={id:'Xbox Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
function step(n=1){for(let i=0;i<n;i++){now+=50;t.tick(now)}}
function down(i){g.buttons[i].pressed=true;g.buttons[i].value=1}
function up(i){g.buttons[i].pressed=false;g.buttons[i].value=0}
function press(i){down(i);step();up(i);step()}
function moveTo(id){const p=t.getPlaces().find(x=>x.id===id);assert(p);Object.assign(t.getPlayer(),{x:p.x,y:p.y})}
function focusByDown(id){for(let i=0;i<80&&t.pad.focusId!==id;i++)press(13);assert.equal(t.pad.focusId,id,'controller reachable '+id)}
assert.equal(t.stickVector(.14,.02).x,0);
assert(Math.abs(Math.hypot(...Object.values(t.stickVector(1,1)))-1)<1e-8);
assert(t.stickVector(.5,0).x>0&&t.stickVector(.5,0).x<.5);
pads=[g];down(0);step();assert.equal(t.getMode(),'title','connection button cannot activate menu');assert(t.pad.active);assert(get('game').classes.has('controller-connected'));assert(get('titleControls').textContent.includes('A Select'));up(0);step();
assert.equal(t.pad.focusId,'start');press(0);assert.equal(t.getMode(),'dialog');assert.equal(t.pad.focusId,'beginChapter');down(0);step(15);assert.equal(t.getMode(),'play');step(15);assert.equal(t.getMode(),'play','holding confirm does not re-interact');up(0);step();
const p=t.getPlayer(),y=p.y;g.axes[1]=-.09;step(5);assert.equal(p.y,y);g.axes[1]=-1;step(5);assert(p.y<y);g.axes[1]=0;const at=p.y;step(3);assert.equal(p.y,at);press(12);assert(p.y<at,'D-pad moves');
g.axes[0]=1;down(1);step();assert(Math.abs(t.getDashAngle())<.05);assert(t.getStamina()<100);up(1);g.axes[0]=0;step(6);
down(2);step();assert(t.getAttackCooldown()>0);step(10);assert(t.pad.attack);up(2);step();assert(!t.pad.attack);
const s=t.getState();s.hp=40;const pot=s.potions;press(3);assert.equal(s.potions,pot-1);
for(const [button,mode] of [[4,'map'],[5,'inventory'],[6,'journal'],[7,'progression'],[9,'pause']]){press(button);assert.equal(t.getMode(),mode);press(1);assert.equal(t.getMode(),'play')}
press(4);g.axes[3]=1;step(4);assert(get('panel').scrollTop>0);g.axes[3]=0;press(4);assert.equal(t.getMode(),'play');
moveTo('mentor');press(0);assert.equal(t.getMode(),'dialog');assert(s.abilities.includes('resonance'));press(0);assert.equal(t.getMode(),'play');
moveTo('shop-1');s.coins=1000;press(0);assert.equal(t.getMode(),'shop');focusByDown('weapon-iron');const before=s.coins;down(0);step(20);up(0);step();assert(s.owned.includes('iron'));assert.equal(s.equipped,'iron');assert.equal(s.coins,before-350,'hold cannot buy twice');press(1);
t.gainXP(45*9);press(7);focusByDown('skill-might');press(0);assert.equal(s.build.skills.might,1);press(1);
t.discoverRune('oak');press(7);focusByDown('acceptRune');press(0);assert(s.build.runes.includes('oak'));press(1);
press(9);focusByDown('customizePause');press(0);assert.equal(t.getMode(),'customize');focusByDown('character-coat');const coat=get('character-coat').value;press(15);assert.notEqual(get('character-coat').value,coat);focusByDown('characterName');press(0);assert(!get('padNameKeyboard').hidden);focusByDown('padErase');press(0);focusByDown('padLetter0');press(0);press(1);assert(get('padNameKeyboard').hidden);focusByDown('saveCharacter');press(0);assert.equal(t.getMode(),'play');assert(JSON.parse(storage.get('lantern-wilds-character-v1')).name.endsWith('A'));
g.axes[1]=-1;step(2);pads=[];step();assert(!get('game').classes.has('controller-connected'));assert.equal(t.getMode(),'pause');assert.equal(t.pad.y,0);assert(!t.pad.attack);
g.id='DualSense Wireless Controller';g.axes=[0,0,0,0];pads=[g];step();press(1);assert.equal(t.getMode(),'play');assert.equal(get('nearKey').textContent,'×');assert(get('titleControls').textContent.includes('× Select'));assert.equal(get('potionLabel').textContent,'✚');
g.axes[1]=-1;step();focused=false;step();assert.equal(t.pad.y,0);focused=true;step();assert.equal(t.pad.y,0,'must release before moving again');g.axes[1]=0;step();g.axes[1]=-1;step();assert(t.pad.y<0);g.axes[1]=0;step();
for(const cb of windowEvents.pointerdown)cb({});assert(!t.pad.active);assert(get('game').classes.has('controller-connected'));assert.equal(get('nearKey').textContent,'E');
get('pauseButton').onclick();get('touchPause').onclick();get('touchSlider0').value='27';get('touchSlider0').oninput();get('saveTouch').onclick();assert.equal(JSON.parse(storage.get('lantern-wilds-touch-v1')).landscape[0][0],27);assert.equal(get('joystick').style['--control-x'],'27%');
get('pauseButton').onclick();get('touchPause').onclick();get('resetTouch').onclick();get('saveTouch').onclick();assert.equal(JSON.parse(storage.get('lantern-wilds-touch-v1')).landscape[0][0],12);
get('journalButton').onclick();assert(get('panelContent').innerHTML.includes('CURRENT OBJECTIVE'));t.closePanel();
get('pauseButton').onclick();get('audioPause').onclick();get('audio-music').value='20';get('audio-music').oninput();get('audioDone').onclick();assert.equal(JSON.parse(storage.get('lantern-wilds-audio-v1')).music,20);
get('pauseButton').onclick();get('help').onclick();assert(get('panelContent').innerHTML.includes('Keyboard: WASD'));get('guideDone').onclick();assert.equal(t.getMode(),'play');
console.log('PASS standard gamepad detection, dead zone, movement, dash, attack, potion, menus, shop, skills, runes, appearance/name editor, button edge handling, disconnect, resume, PlayStation prompts, keyboard/mouse fallback.');

// Regression: connection must not wait indefinitely for unrelated controls to be neutral.
pads=[];step();if(t.getMode()==='pause')t.closePanel();
g.id='DualSense Wireless Controller';g.mapping='standard';g.axes=[0,0,.8,0];down(6);pads=[g];step();
assert(t.pad.armed,'held trigger and right stick must not block button edges');assert(!t.pad.rightReady);
press(9);assert.equal(t.getMode(),'pause','pause must work while unrelated controls are held');press(1);assert.equal(t.getMode(),'play');
g.axes[0]=.9;step(3);assert(t.pad.x>.5,'movement must work with a held trigger and right-stick drift');g.axes[0]=0;
down(2);step();assert(t.pad.attack,'attack should remain independent of other controls');up(2);up(6);g.axes[2]=0;step();assert(t.pad.rightReady);

// A visible mobile browser or installed app can report document.hasFocus() false.
env.navigator.maxTouchPoints=5;env.navigator.userAgent='Mozilla/5.0 (iPhone)';focused=false;step();g.axes[0]=.8;step();assert(t.pad.x>0,'visible mobile game still accepts controller');g.axes[0]=0;step();document.hidden=true;g.axes[0]=.8;step();assert.equal(t.pad.x,0,'hidden mobile page suspends controller');document.hidden=false;g.axes[0]=0;step();env.navigator.maxTouchPoints=0;focused=true;

// Known standard-shaped controllers sometimes omit the mapping string.
pads=[];step();if(t.getMode()==='pause')t.closePanel();g.mapping='';pads=[g];step();assert(get('game').classes.has('controller-connected'));press(9);assert.equal(t.getMode(),'pause');press(1);assert.equal(t.getMode(),'play');

// Unknown layouts are not silently mapped. Offer a reversible compatibility mode.
pads=[];step();if(t.getMode()==='pause')t.closePanel();g.id='Generic Gamepad';pads=[g];step();assert(!get('game').classes.has('controller-connected'));assert(!t.pad.active);
get('pauseButton').onclick();get('controllerPause').onclick();step();assert(get('padStatus').textContent.includes('layout is not supported'));
get('controllerMapping').onclick();step();assert(get('game').classes.has('controller-connected'));assert(get('padStatus').textContent.includes('compatibility layout'));
get('controllerToggle').onclick();step();assert(!get('game').classes.has('controller-connected'));assert(!get('game').classes.has('gamepad-active'));assert(get('padStatus').textContent.includes('disabled'));
get('controllerReset').onclick();step();assert(get('game').classes.has('controller-connected'));assert(get('padStatus').textContent.includes('Connected'));
get('controllerDone').onclick();assert.equal(t.getMode(),'play');

// An API read error must release inputs and restore touch instead of trapping the player.
g.axes[0]=.8;step();assert(t.pad.x>0);env.navigator.getGamepads=()=>{throw Error('unavailable')};step();assert.equal(t.pad.x,0);assert(!get('game').classes.has('controller-connected'));
g.axes=[0,0,0,0];env.navigator.getGamepads=()=>pads;step();press(9);assert.equal(t.getMode(),'pause');press(1);assert.equal(t.getMode(),'play');

console.log('PASS controller regression: stuck controls, mobile focus, background safety, missing mapping, input reset, touch override and transient API recovery.');
