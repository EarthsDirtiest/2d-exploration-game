const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
class Element{constructor(id){this.id=id;this.hidden=false;this.style={};this.textContent='';this.innerHTML='';this.classList={add(){},remove(){}};this.events={};this.children=[];}addEventListener(e,fn){this.events[e]=fn}replaceChildren(...args){this.children=args}focus(){}blur(){}setPointerCapture(){}}
class Button extends Element{}
const ids={},get=id=>ids[id]||(ids[id]=new Element(id));
// The actual game runs in a VM with a minimal DOM and Canvas implementation.
// Browser rendering is verified separately; these tests exercise game state and collision logic.
const make=(w,h)=>{const a={width:w,height:h,addEventListener(){}};const ctx=new Proxy({canvas:a,createRadialGradient(){return {addColorStop(){}}}},{get(target,key){return key in target?target[key]:()=>{}},set(target,key,value){target[key]=value;return true}});a.getContext=()=>ctx;return a;};
ids.world=make(1280,800);ids.minimap=make(176,132);ids.bigMap=make(648,492);
const store=new Map(),eventListeners={};let raf=null;
const window={addEventListener:(e,fn)=>eventListeners[e]=fn};
const document={getElementById:get,createElement:n=>n==='canvas'?make(100,100):new Element(n),addEventListener(){},activeElement:null};
const myMath=Object.create(Math);
const env={document,window,innerWidth:1280,innerHeight:800,devicePixelRatio:1,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},performance:{now:()=>0},requestAnimationFrame:fn=>raf=fn,HTMLButtonElement:Button,console,Math:myMath,JSON};
vm.createContext(env);
let src=fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8').replace("setMode('title');requestAnimationFrame(tick);","setMode('title');globalThis.test={start,newState,interact,showMap,showJournal,pause,closePanel,save,readSave,isWalkable,getPlaces:()=>places,getRelics:()=>relics,getCaches:()=>caches,getCrates:()=>crates,camp,shop,fortune,sanctuary,landAt,getPlayer:()=>player,getState:()=>state,tick,render,keys,getMode:()=>mode,getEnemies:()=>enemies,enemyKinds,weapons,makeEnemies,attack,updateCombat,damagePlayer,currentWeapon,buyOrEquip,showInventory,showShop,showFortune,gamble,hitEnemy,resetEnemy,getProjectiles:()=>projectiles,setCd:()=>{attackCooldown=0;hurtCooldown=0;dashTimer=0},setAim:(a)=>{aimAngle=a},configureWorld,enemyStats,openCrate,activateBoss,spawnBoss,getBoss:()=>boss,bossPhase,remainingObjective,arenaSites,cleanseSeal,completeBoss,nextChapter,playerRank,maxHp,gainXP,enemyXP,enemyLevel,skillPoints,changeBuild,showProgression,discoverRune,addPotions,damageValue,attackTime,bonus,MAX_POTIONS,ENEMY_CAPS,SKILL_BRANCHES,RUNES,dash,usePotion,updateBoss,drawMap,getStamina:()=>stamina,CHAPTERS};requestAnimationFrame(tick);");
vm.runInContext(src,env);const t=env.test;
function start(seed,level=1){const fresh=t.newState();fresh.seed=seed;fresh.level=level;fresh.introSeen=true;t.start(fresh);assert.equal(t.getMode(),'play')}
function reachable(){const p=t.getPlayer();const step=12,cols=216,rows=164,seen=new Uint8Array(cols*rows),q=[];let sx=Math.round(p.x/step),sy=Math.round(p.y/step);q.push(sy*cols+sx);seen[q[0]]=1;for(let i=0;i<q.length;i++){let k=q[i],x=k%cols,y=Math.floor(k/cols);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let a=x+dx,b=y+dy;if(a<0||b<0||a>=cols||b>=rows)continue;let z=b*cols+a;if(!seen[z]&&t.isWalkable(a*step,b*step)){seen[z]=1;q.push(z)}}}
 const arena=t.arenaSites(6);assert.equal(arena.length,6,'six connected arena summons');for(const site of arena)assert(t.isWalkable(site.x,site.y));
 for(const place of [...t.getPlaces(),...t.getEnemies(),...arena]){let ok=false;for(let yy=Math.round(place.y/step)-3;yy<=Math.round(place.y/step)+3;yy++)for(let xx=Math.round(place.x/step)-3;xx<=Math.round(place.x/step)+3;xx++)if(seen[yy*cols+xx]&&Math.hypot(xx*step-place.x,yy*step-place.y)<42)ok=true;assert(ok,'unreachable '+(place.name||place.kind)+' level '+t.getState().level+' seed '+t.getState().seed);}
 assert.equal(t.getCrates().length,8);assert.equal(t.getRelics().length,t.getState().level===1?6:4);assert.equal(new Set(t.getEnemies().map(e=>e.kind)).size,6);
 console.log('Seed',t.getState().seed,'chapter',t.getState().level,'reachable locations',t.getPlaces().length,'enemies',t.getEnemies().length);return q.length
}
assert.equal(t.getMode(),'title');start(38473);reachable();let p=t.getPlayer(),s=t.getState();assert.equal(s.hp,100);assert.equal(s.coins,0);assert.equal(t.currentWeapon().id,'blade');
const loc=t.getPlaces().map(a=>[a.id,a.x,a.y]);start(38473);assert.deepEqual(JSON.stringify(t.getPlaces().map(a=>[a.id,a.x,a.y])),JSON.stringify(loc));start(981773);assert.notEqual(JSON.stringify(t.getPlaces().map(a=>[a.id,a.x,a.y])),JSON.stringify(loc));reachable();
for(const seed of [0,1,92836401,2147483645])for(const level of [1,2,3]){start(seed,level);reachable()}
console.log('PASS deterministic and diverse seeded layouts, 14 worlds all reachable.');
// Full campaign, old mechanics and new mechanics.
start(556677);p=t.getPlayer();s=t.getState();const py=p.y;t.keys.add('w');for(let i=1;i<=9;i++)t.tick(i*50);t.keys.clear();assert(p.y<py);assert(t.dash());assert(t.getStamina()<100);t.setCd();s.hp=40;const before=s.potions;assert(t.usePotion());assert.equal(s.potions,before-1);assert(s.hp>40);
t.showMap();assert.equal(t.getMode(),'map');t.closePanel();t.showJournal();assert.equal(t.getMode(),'journal');t.closePanel();t.pause();assert.equal(t.getMode(),'pause');t.closePanel();
let e=t.getEnemies().find(e=>e.kind==='moss');p.x=e.x;p.y=e.y+24;let balance=s.coins;while(e.hp>0){t.setCd();let hp=e.hp;t.attack();assert(e.hp<hp,'basic attack');}p.x=e.x;p.y=e.y;t.updateCombat(.016);assert.equal(s.coins,balance+e.stats.reward);
// Fortune, shop, potion & loot.
p.x=t.shop.x;p.y=t.shop.y+20;t.interact();assert.equal(t.getMode(),'shop');s.coins=500;assert(t.buyOrEquip('iron'));assert.equal(s.coins,150);assert(!t.buyOrEquip('sunblade'));get('buyPotion').onclick();assert.equal(s.coins,75);t.closePanel();
p.x=t.fortune.x;p.y=t.fortune.y+20;t.interact();assert.equal(t.getMode(),'fortune');myMath.random=()=>.1;assert(t.gamble(25));assert.equal(s.coins,100);myMath.random=()=>.9;assert(t.gamble(25));assert.equal(s.coins,75);assert.equal(t.gamble(-5),false);t.closePanel();
for(let level=1;level<=3;level++){
 s=t.getState();p=t.getPlayer();assert.equal(s.level,level);
 // Each of the 8 chests can be opened exactly once; guaranteed rare item equips.
 for(const crate of t.getCrates()){p.x=crate.x;p.y=crate.y+20;const oldCoins=s.coins;assert(t.openCrate(crate));assert(s.coins>oldCoins);t.closePanel();assert(!t.openCrate(crate));}
 assert.equal(s.opened.length,8);const treasure=t.CHAPTERS[level-1].treasure;assert(s.owned.includes(treasure));t.showInventory();assert(t.buyOrEquip(treasure));t.closePanel();
 // Check scaling from early to late island.
 const scaled=t.getEnemies().find(e=>e.kind==='moss');assert(scaled.stats.level<=t.ENEMY_CAPS[level-1]);assert(scaled.stats.level>=Math.max(1,Math.min(t.ENEMY_CAPS[level-1],t.playerRank())-1));
 for(const r of t.getRelics()){p.x=r.x;p.y=r.y+30;t.interact();assert(s.lit.includes(r.id));t.closePanel()}
 assert.equal(s.lit.length,level===1?6:4);
 p.x=t.sanctuary.x;p.y=t.sanctuary.y+30;t.interact();assert.equal(get('panelTitle').textContent,t.CHAPTERS[level-1].guardian);get('challenge').onclick();assert(s.bossActive);
 const b=t.getBoss();assert.equal(b.hp,t.CHAPTERS[level-1].bossHp);assert.equal(t.bossPhase(b),1);p.x=b.x;p.y=b.y+65;b.cooldown=0;t.updateBoss(b,.05);assert(b.windup>0);for(let i=0;i<19;i++)t.updateBoss(b,.05);assert(b.cooldown>0,'Boss resolves telegraphed attack');
 // Render guardian and chest scenes without exceptions.
 t.render(2);
 // Player death resets boss, retains gear and progression.
 if(level===1){const coins=s.coins;s.hp=3;t.setCd();t.damagePlayer(100);assert.equal(s.hp,t.maxHp());assert.equal(s.coins,coins);assert.equal(p.x,t.camp.x);assert.equal(b.hp,b.maxHp);}
 // Real attack method deals damage; choose melee for deterministic simulation.
 t.showInventory();assert(t.buyOrEquip('iron'));t.closePanel();p.x=b.x;p.y=b.y+35;t.setCd();
 const rewardStart=s.coins,xpStart=s.xp,killsStart=s.kills;let swings=0,waves=0;
 // Distinct phase gates and true invulnerability; kill then reset the first encounter to verify cleanup.
 while(!s.bossDefeated){
  if(!b.shield){
   p.x=b.x;p.y=b.y+35;t.setCd();let hp=b.hp;t.attack();assert(b.hp<hp||b.shield,'boss damaged by weapon');
   if(++swings>350)throw Error('too many swings');
  }else{
   waves++;const shield=b.shield,hp=b.hp,phase=b.phase;assert(!t.hitEnemy(b,99999,0));assert.equal(b.hp,hp);assert.equal(s.coins,rewardStart);assert.equal(s.xp,xpStart);
   assert(get('bossHP').textContent.includes('INVINCIBLE'));
   if(shield==='wards'){
    const wards=t.getEnemies().filter(e=>e.ward&&e.hp>0);assert.equal(wards.length,b.life+1);
    assert(wards.every(e=>t.isWalkable(e.x,e.y)&&e.stats.level<=5));t.render(2);
    // One kill cannot break the shield and produces no repeatable currency or XP.
    let first=wards[0];p.x=first.x;p.y=first.y+18;t.hitEnemy(first,9999,0);assert.equal(b.shield,'wards');assert.equal(t.remainingObjective(b),wards.length-1);assert.equal(s.coins,rewardStart);assert.equal(s.xp,xpStart);
    // Retreat mid-wave and confirm all lives/summons reset. Only do this on the first attempt.
    if(waves===1){p.x=t.camp.x;p.y=t.camp.y;t.updateBoss(b,.05);assert.equal(b.life,1);assert.equal(b.hp,b.maxHp);assert(!b.shield);assert(!t.getEnemies().some(e=>e.ward));p.x=b.x;p.y=b.y+35;continue}
    for(const ward of wards.slice(1)){p.x=ward.x;p.y=ward.y+18;let tries=0;while(ward.hp>0){t.setCd();t.attack();if(++tries>30)throw Error('ward failed to die')}}
    assert(!b.shield);assert.equal(b.hp,b.maxHp);assert(!t.getEnemies().some(e=>e.ward));
   }else if(shield==='seals'){
    assert.equal(b.seals.length,3);assert.equal(t.remainingObjective(b),3);p.x=t.camp.x;p.y=t.camp.y;assert(!t.cleanseSeal(p,b.seals[0].id));
    const seals=[...b.seals];for(const seal of seals){p.x=seal.x;p.y=seal.y;t.interact();assert(seal.done)}
    assert(!b.shield);assert.equal(b.life,2);assert.equal(b.hp,b.maxHp);assert(!t.cleanseSeal(p,seals[0].id));
   }else{
    assert.equal(shield,'storm');assert.equal(hp,Math.ceil(b.maxHp*(4-phase)/3));const time=b.stormTime;
    p.x=t.sanctuary.x+205;p.y=t.sanctuary.y;t.updateBoss(b,.1);assert.equal(b.stormTime,time,'cannot wait out the storm outside the ring');
    p.x=t.sanctuary.x;p.y=t.sanctuary.y+70;s.hp=t.maxHp();b.cooldown=0;t.updateBoss(b,.05);assert(b.zones.length);assert.equal(b.attackType,'meteor');t.render(2);
    // A telegraphed impact hurts a stationary player; subsequently evade each zone.
    t.setCd();const hpBefore=s.hp;for(let i=0;i<20&&b.windup>0;i++)t.updateBoss(b,.05);assert(s.hp<hpBefore);
    for(let i=0;i<400&&b.shield;i++){
     if(b.windup>0&&b.zones.length){const spots=t.arenaSites(6);const safe=spots.find(q=>b.zones.every(z=>Math.hypot(q.x-z.x,q.y-z.y)>z.r+5));if(safe){p.x=safe.x;p.y=safe.y}}
     t.updateBoss(b,.05)
    }
    assert(!b.shield);assert.equal(b.hp,hp);assert.equal(b.phase,phase);
   }
  }
 }
 assert.equal(waves,level===1?3:level===2?1:2);assert.equal(s.coins,rewardStart+b.stats.reward);assert.equal(s.xp,xpStart+b.stats.xp);assert.equal(s.kills,killsStart+1);
 assert(s.bossDefeated);assert.equal(s.history.length,level);assert.equal(s.coins>=0,true);
 if(level<3){assert.equal(t.getMode(),'dialog');assert(t.nextChapter());assert.equal(t.getState().level,level+1);assert.equal(t.getState().opened.length,0);assert.equal(t.getState().lit.length,0);t.closePanel();}
 else{assert(s.win);assert.equal(t.getMode(),'victory');assert.equal(get('panelTitle').textContent,'The last dawn');assert.equal(s.totalLanterns,14);assert.equal(s.totalCrates,24);t.closePanel();}
 console.log('PASS chapter',level,'unique multi-stage boss, all chests, progression.');
}
t.save();const saved=t.readSave();assert.equal(saved.level,3);assert(saved.win);assert.equal(saved.totalCrates,24);assert.equal(saved.totalLanterns,14);assert.equal(saved.history.length,3);t.start(saved);assert(t.getState().win);assert.equal(t.getMode(),'victory');assert.equal(t.getState().owned.length,saved.owned.length);
const old=t.newState();for(const k of ['seed','level','xp','potions','opened','bossActive','bossDefeated','history','totalCrates','totalLanterns','totalKeepsakes','deaths'])delete old[k];old.lit=['salt'];old.coins=37;old.owned=['blade','bow'];old.equipped='bow';old.introSeen=true;t.start(old);assert.equal(t.getState().seed,0);assert.equal(t.getState().lit.length,1);assert.equal(t.getState().coins,37);assert(t.getState().owned.includes('bow'));assert.equal(t.currentWeapon().id,'bow');
// Progression: level-matched enemies, per-island cap, strict overlevel XP, rune choice and persistence.
start(556677);s=t.getState();p=t.getPlayer();
assert(t.getEnemies().every(e=>e.stats.level===1));assert.equal(t.skillPoints(),0);
assert(!t.changeBuild(null,'skill','might'));assert(!t.changeBuild(null,'skill','tempo'));
t.gainXP(45*16);assert.equal(t.playerRank(),5);assert.equal(t.skillPoints(),4);
for(const enemy of t.getEnemies()){t.resetEnemy(enemy);assert([4,5].includes(enemy.stats.level))}
const w=t.currentWeapon(),baseDamage=t.damageValue(w),baseHp=t.maxHp();
assert(t.changeBuild(null,'skill','might'));assert(!t.changeBuild(null,'skill','tempo'));assert(t.changeBuild(null,'skill','might'));assert(t.changeBuild(null,'skill','tempo'));assert(t.attackTime(w)<w.cooldown);assert(t.changeBuild(null,'skill','vitality'));assert.equal(t.maxHp(),baseHp+10);assert(t.damageValue(w)>baseDamage);assert.equal(t.skillPoints(),0);assert(!t.changeBuild(null,'skill','armor'));
const low=t.enemyStats('moss',p,1),high=t.enemyStats('moss',p,5);assert(low.xp<high.xp);assert(high.hp>low.hp);assert(high.damage>low.damage);
const xp5=t.enemyXP({kind:'moss',stats:high});t.gainXP(45*25-s.xp);assert.equal(t.playerRank(),6);assert(t.enemyXP({kind:'moss',stats:high})<=Math.max(1,xp5*.05));assert(t.getEnemies().every(e=>e.stats.level<=5));
for(const [stage,rank,cap] of [[1,30,5],[2,30,15],[3,30,30],[2,8,15],[3,18,30]]){
 const fresh=t.newState();fresh.seed=556677;fresh.level=stage;fresh.xp=45*(rank-1)**2;fresh.introSeen=true;t.start(fresh);const target=Math.min(rank,cap);
 assert(t.getEnemies().every(e=>e.stats.level>=target-1&&e.stats.level<=target));assert(t.spawnBoss().stats.level<=cap);
}
start(556677);s=t.getState();p=t.getPlayer();s.potions=4;const chest=t.getCrates()[0];p.x=chest.x;p.y=chest.y;assert(t.openCrate(chest));assert.equal(s.potions,5);assert.equal(s.build.pending.length,1);assert(get('panelContent').innerHTML.includes('RUNE DISCOVERED'));assert(get('panelContent').innerHTML.includes('+1'));t.closePanel();
assert(t.changeBuild(null,'rune',{id:chest.rune}));assert(!t.discoverRune(chest.rune));assert(!t.changeBuild(null,'rune',{id:'comet'}));
for(const id of ['oak','wind','tide','silver'])assert(t.discoverRune(id));
assert(t.changeBuild(null,'rune',{id:'oak'}));assert(t.changeBuild(null,'rune',{id:'wind'}));assert.equal(s.build.runes.length,3);assert(!t.changeBuild(null,'rune',{id:'tide'}));assert(!t.changeBuild(null,'rune',{id:'tide',replace:'not-owned'}));
const boosted=t.maxHp();t.showProgression('runes');assert(get('panelContent').innerHTML.includes('Replace Oakheart Rune'));get('replace-oak').onclick();assert.equal(s.build.runes.length,3);assert(!s.build.runes.includes('oak'));assert(s.build.runes.includes('tide'));assert(t.maxHp()<boosted);
assert(t.changeBuild(null,'rune',{id:'silver',decline:true}));assert(!s.build.pending.includes('silver'));assert(!t.discoverRune('silver'));t.closePanel();
s.coins=1000;p.x=t.shop.x;p.y=t.shop.y+20;t.interact();const cash=s.coins;get('buyPotion').onclick();assert.equal(s.coins,cash);assert.equal(s.potions,5);t.closePanel();
t.save();const build=JSON.stringify(s.build);t.start(t.readSave());assert.equal(JSON.stringify(t.getState().build),build);assert.equal(t.getState().potions,5);
const corrupt=t.newState();corrupt.potions=99;corrupt.runeDiscoveries=['oak','wind','ember','tide'];corrupt.build={skills:{mastery:99,might:99},runes:['oak','wind','ember','tide'],pending:['oak','tide']};corrupt.introSeen=true;t.start(corrupt);assert.equal(t.getState().potions,5);assert.equal(t.getState().build.runes.length,3);assert.equal(Object.keys(t.getState().build.skills).length,0);
console.log('PASS progression, skill prerequisites, rune cap/replacement/decline, potion cap, XP penalty, enemy scaling, save migration.');
console.log('PASS complete campaign, victory, save resume, legacy migration, weapons, loot, dash, potion, XP, enemy progression, coin wager.');

if(process.argv.includes('--stress')){
 let total=0;
 for(let i=0;i<20;i++){const seed=(Math.imul(i+1,2654435761)>>>0)%2147483646+1;for(let level=1;level<=3;level++){start(seed,level);reachable();total++}}
 console.log('STRESS PASS:',total,'random seeded worlds.');
}
