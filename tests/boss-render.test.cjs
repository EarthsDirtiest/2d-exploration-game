// Regression: starting an encounter must render both characters and keep scheduling frames.
// Default: strict Canvas mock. --native-canvas: render the same frames using @napi-rs/canvas.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const native=process.argv.includes('--native-canvas')?require('@napi-rs/canvas'):null;
const ids={},storage=new Map(),labels=[];
let nextFrame=null,now=0;
class Element{
 constructor(id){this.id=id;this.hidden=false;this.style={};this.textContent='';this.innerHTML='';this.classList={add(){},remove(){}}}
 addEventListener(){} replaceChildren(){} focus(){} blur(){} setPointerCapture(){}
}
const get=id=>ids[id]||(ids[id]=new Element(id));
function gradient(){
 return {addColorStop(offset,color){
  assert(Number.isFinite(offset)&&offset>=0&&offset<=1,'Invalid gradient offset');
  // This game's colors are all hex. CanvasGradient.addColorStop throws for malformed CSS colors.
  assert.equal(typeof color,'string');
  assert.match(color,/^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i,'Invalid canvas gradient color: '+color);
 }};
}
function make(w=300,h=150,world=false){
 if(native){
  const canvas=native.createCanvas(w,h),ctx=canvas.getContext('2d');
  if(world){const original=ctx.fillText.bind(ctx);ctx.fillText=(text,...args)=>{labels.push(String(text));return original(text,...args)}}
  canvas.addEventListener=()=>{};
  return canvas;
 }
 const canvas={width:w,height:h,addEventListener(){}};
 const ctx=new Proxy({canvas,createRadialGradient(x0,y0,r0,x1,y1,r1){
  assert([x0,y0,r0,x1,y1,r1].every(Number.isFinite));assert(r0>=0&&r1>=0);
  return gradient();
 },fillText(text){if(world)labels.push(String(text))},arc(x,y,r){assert(Number.isFinite(r)&&r>=0)},ellipse(x,y,rx,ry){assert(Number.isFinite(rx)&&rx>=0&&Number.isFinite(ry)&&ry>=0)}},{get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}});
 canvas.getContext=()=>ctx;return canvas;
}
ids.world=make(1024,720,true);ids.minimap=make(176,132);
const document={getElementById:get,createElement:n=>n==='canvas'?make():new Element(n),addEventListener(){},activeElement:null};
const env={document,window:{addEventListener(){}},innerWidth:1024,innerHeight:720,devicePixelRatio:1,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},requestAnimationFrame:fn=>{nextFrame=fn},HTMLButtonElement:class{},console};
const file=path.join(__dirname,'..','game.js');
const src=fs.readFileSync(file,'utf8').replace("setMode('title');requestAnimationFrame(tick);","setMode('title');globalThis.test={newState,start,keys,PUZZLES,CHAPTERS,GATES,getMode:()=>mode,getScene:()=>scene,getState:()=>state,getPlayer:()=>player,getBoss:()=>boss,getEnemies:()=>enemies,interact,hitEnemy,updateBoss,readSave,closePanel,save,kindleEclipse,cleanseSeal};requestAnimationFrame(tick);");
vm.createContext(env);vm.runInContext(src,env);const t=env.test;
function frame(){
 assert.equal(typeof nextFrame,'function','Animation loop stopped');
 const callback=nextFrame;nextFrame=null;labels.length=0;now+=50;callback(now);
 assert.equal(typeof nextFrame,'function','Next animation frame not scheduled');
 assert(labels.includes('Wayfarer'),'Hero was not drawn');
}
function solved(s,id){s.puzzles[id]={values:Array.from(t.PUZZLES[id].target),done:true}}
function encounterSave(stage){
 const s=t.newState();s.seed=556677;s.introSeen=true;s.scene='d'+stage;s.level=stage;s.x=78*24;s.y=29*24+35;
 s.abilities=['resonance'];s.coins=75;s.owned=['blade','iron'];s.equipped='iron';s.potions=3;
 for(let i=1;i<stage;i++){s.defeated.push(i);s.lit.push('lantern-'+i);s.abilities.push(t.CHAPTERS[i-1].ability);s.gates.push(t.GATES[i-1].id);solved(s,'o'+i);solved(s,'d'+i)}
 solved(s,'o'+stage);solved(s,'d'+stage);return s;
}
for(let stage=1;stage<=7;stage++){
 t.start(encounterSave(stage));assert.equal(t.getScene(),'d'+stage);assert.equal(t.getMode(),'play');
 frame();t.interact();assert.equal(get('panelTitle').textContent,t.CHAPTERS[stage-1].guardian);
 // Reproduce the real report: click Challenge guardian and run the next requested RAF.
 get('challenge').onclick();assert.equal(t.getMode(),'play');assert(t.getState().bossActive);
 const b=t.getBoss();assert(b&&t.getEnemies().includes(b));
 frame();assert(labels.some(label=>label.includes(b.stats.name)||label==='INVINCIBLE'),'Boss was not drawn');
 assert(!get('bossHud').hidden);
 // Movement works during the encounter. Also render attack warnings and projectile effects.
 const hero=t.getPlayer(),oldX=hero.x;t.keys.add('d');for(let i=0;i<5;i++)frame();t.keys.clear();
 assert(hero.x>oldX,'Player cannot move during boss encounter');
 b.cooldown=0;for(let i=0;i<24;i++)frame();
 assert.match(b.stats.color,/^#[0-9a-f]{6}$/i,'Boss requires a valid RGB color');assert.equal(b.stats.color,t.CHAPTERS[stage-1].color);
 // Render real shield phases; they use distinct Canvas paths and effects.
 if(stage<7){t.hitEnemy(b,b.maxHp,0);assert(b.shield);frame();
  if(b.mode==='wards'){assert(t.getEnemies().some(e=>e.ward));for(const e of t.getEnemies().filter(e=>e.ward))t.hitEnemy(e,e.maxHp,0)}
  if(b.mode==='seals'){for(const q of [...b.seals]){Object.assign(hero,{x:q.x,y:q.y});assert(t.cleanseSeal(hero,q.id))}}
  if(b.mode==='storm'){b.stormTime=.01;Object.assign(hero,{x:b.homeX,y:b.homeY+45});t.updateBoss(b,.05)}
  assert(!b.shield);frame();
 }else{assert(b.brazier);Object.assign(hero,{x:b.brazier.x,y:b.brazier.y});assert(t.kindleEclipse(b.brazier));frame()}
 // A save created while the game was frozen must resume the active boss at full health.
 t.save();const saved=t.readSave();assert(saved.bossActive);const xp=saved.xp,coins=saved.coins,potions=saved.potions;
 t.start(saved);assert(t.getState().bossActive);assert.equal(t.getBoss().hp,t.getBoss().maxHp);
 assert.equal(t.getState().xp,xp);assert.equal(t.getState().coins,coins);assert.equal(t.getState().potions,potions);
 frame();assert(labels.some(label=>label.includes(b.stats.name)||label==='INVINCIBLE'));
 console.log('PASS',t.CHAPTERS[stage-1].guardian,'activation, rendering, movement, attacks, shield, saved-fight recovery');
}
console.log('PASS all seven boss rooms with '+(native?'native Canvas rendering':'strict gradient validation'));
