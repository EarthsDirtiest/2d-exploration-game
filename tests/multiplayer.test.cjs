const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8').replace("setMode('title');requestAnimationFrame(tick);","setMode('title');globalThis.test={showMultiplayer,showCustomization,connectLobby,leaveMultiplayer,showLobby,handleMessage,remoteAction,updateRemotePlayers,sendSnapshots,snapshot,applySnapshot,updateCombat,damageActor,remoteAttack,partySpawn,start,newState,readSave,save,tick,keys,cleanCharacter,interact,buyOrEquip,showInventory,activateBoss,hitEnemy,nextChapter,closePanel,drawMap,render,hostActive,guestActive,getMode:()=>mode,getMP:()=>mp,getState:()=>state,getPlayer:()=>player,getEnemies:()=>enemies,getBoss:()=>boss,getPlaces:()=>places,getCharacter:()=>character,getCrates:()=>crates,getRelics:()=>relics,getShop:()=>shop,getSanctuary:()=>sanctuary,maxHp,gainXP,updateBoss,remainingObjective,arenaSites,changeBuild,showProgression,enemyXP,resetEnemy,damageValue,skillPoints,world:()=>worldStage};requestAnimationFrame(tick);");
let now=1000,nextId=0;const queue=[],rooms=new Map();
const flush=()=>{let n=0;while(queue.length){if(++n>3000)throw Error('message loop');queue.shift()()}};
function network(){
 return {normalize:s=>s.trim().toUpperCase(),valid:s=>s.length===10,
 create(hooks){const room='ABCDEFGHJK',guests=new Map();const net={room,hooks,guests,send(id,m){const g=guests.get(id);if(g)queue.push(()=>g.hooks.message('host',JSON.parse(JSON.stringify(m))));return !!g},broadcast(m){for(const id of guests.keys())net.send(id,m)},drop(id){const g=guests.get(id);if(g)g.close()},close(){rooms.delete(room);for(const g of guests.values())queue.push(()=>g.hooks.error('Host closed'));guests.clear()}};rooms.set(room,net);queue.push(()=>hooks.ready());return net},
 join(room,hooks){const host=rooms.get(room),id='guest'+(++nextId);const net={room,hooks,send(target,m){if(host&&target==='host')queue.push(()=>host.hooks.message(id,JSON.parse(JSON.stringify(m))));return !!host},close(){if(host){host.guests.delete(id);queue.push(()=>host.hooks.disconnected(id))}}};if(host){host.guests.set(id,net);queue.push(()=>hooks.connected('host'))}else queue.push(()=>hooks.error('Lobby not found'));return net}
 };
}
function makeClient(){
 class Element{constructor(id){this.id=id;this.hidden=false;this.style={};this.textContent='';this.innerHTML='';this.value='';this.classList={add(){},remove(){}};this.events={};this.children=[];}addEventListener(e,fn){this.events[e]=fn}replaceChildren(...args){this.children=args}focus(){}blur(){}setPointerCapture(){}}
 class Button extends Element{}
 const ids={},get=id=>ids[id]||(ids[id]=new Element(id));
 const make=(w,h)=>{const a=new Element('canvas');a.width=w;a.height=h;const ctx=new Proxy({canvas:a,createRadialGradient(){return {addColorStop(){}}}},{get(target,key){return key in target?target[key]:()=>{}},set(target,key,value){target[key]=value;return true}});a.getContext=()=>ctx;return a;};
 ids.world=make(1280,800);ids.minimap=make(176,132);ids.bigMap=make(648,492);ids.heroPreview=make(100,120);
 const store=new Map(),window={addEventListener(){},LanternNet:network()},document={getElementById:get,createElement:n=>n==='canvas'?make(100,100):new Element(n),addEventListener(){},activeElement:null};
 const fakeDate=class extends Date{static now(){return now}};
 const env={window,document,innerWidth:1280,innerHeight:800,devicePixelRatio:1,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},performance:{now:()=>0},requestAnimationFrame(){},HTMLButtonElement:Button,console,Math,JSON,Date:fakeDate,setTimeout:()=>1,clearTimeout(){}};
 vm.createContext(env);vm.runInContext(src,env);return{t:env.test,get,store};
}
const host=makeClient(),guest=makeClient(),h=host.t,g=guest.t;
const solo=h.newState();solo.seed=532;solo.introSeen=true;solo.coins=111;h.start(solo);h.save();
const soloText=host.store.get('lantern-wilds-v1');
// Appearance validation and persistence; distinct looks render through existing hero renderer.
g.showCustomization();guest.get('characterName').value='Mira';guest.get('character-coat').value='#a45252';guest.get('character-coat').onchange();guest.get('character-style').value='long';guest.get('character-style').onchange();guest.get('saveCharacter').onclick();assert.equal(g.getCharacter().name,'Mira');assert.equal(g.getCharacter().coat,'#a45252');assert.equal(g.getCharacter().style,'long');assert(guest.store.has('lantern-wilds-character-v1'));assert.equal(g.cleanCharacter({name:'',coat:'<script>'}).coat,'#587b7a');
// Create, join, and launch the same seeded world.
h.connectLobby(true,'');flush();assert.equal(h.getMode(),'lobby');g.connectLobby(false,'ABCDEFGHJK');flush();assert.equal(g.getMode(),'lobby');assert.equal(h.getMP().members.size,1);assert.equal(g.getMP().roster.length,2);
host.get('launchParty').onclick();flush();assert(h.hostActive());assert(g.guestActive());assert.equal(h.getState().seed,g.getState().seed);assert.equal(h.getState().coins,0);assert.equal(host.store.get('lantern-wilds-v1'),soloText);
h.closePanel();g.closePanel();
let a=[...h.getMP().members.values()][0],oldX=a.x,oldY=a.y;g.keys.add('d');g.tick(100);g.tick(150);flush();assert(a.input.x>0);for(let i=0;i<8;i++){now+=50;h.updateRemotePlayers(.05)}assert(Math.hypot(a.x-oldX,a.y-oldY)>0);h.sendSnapshots(1);flush();assert(Math.abs(g.getPlayer().x-a.x)<.11);g.keys.clear();
// Move guest to a spawn, attack from guest, and share the enemy's death and reward.
let e=h.getEnemies().find(e=>e.kind==='moss');a.x=e.x;a.y=e.y+24;let attacks=0;while(e.hp>0){a.cd=0;h.remoteAttack(a);if(++attacks>10)throw Error('guest attack did not kill enemy')};a.x=e.x;a.y=e.y;h.updateCombat(.016);assert(h.getState().coins>=e.stats.reward);h.sendSnapshots(1);flush();assert.equal(g.getState().coins,h.getState().coins);assert.equal(g.getEnemies().find(x=>x.kind==='moss').hp,0);h.gainXP(720);h.resetEnemy(e);h.sendSnapshots(1);flush();assert.equal(g.getEnemies().find(x=>x.kind==='moss').stats.level,e.stats.level);assert.equal(g.getEnemies().find(x=>x.kind==='moss').maxHp,e.maxHp);
// The host verifies proximity and cannot be tricked into buying or collecting across the map.
let crate=h.getCrates()[0],coins=h.getState().coins;a.x=h.getShop().x;a.y=h.getShop().y;now+=200;h.remoteAction(a,{action:'interact',value:crate.id});assert(!h.getState().opened.includes(crate.id));assert.equal(h.getState().coins,coins);
for(let stage=1;stage<=3;stage++){
 assert.equal(h.world(),stage);
 for(const p of h.getCrates()){a.x=p.x;a.y=p.y;now+=200;h.remoteAction(a,{action:'interact',value:p.id})}
 assert.equal(h.getState().opened.length,8);
 // Concurrent open cannot double-award a crate.
 const p=h.getCrates()[0],before=h.getState().coins;a.x=p.x;a.y=p.y;now+=200;h.remoteAction(a,{action:'interact',value:p.id});assert.equal(h.getState().coins,before);
 for(const p of h.getRelics()){a.x=p.x;a.y=p.y;now+=200;h.remoteAction(a,{action:'interact',value:p.id})}
 h.sendSnapshots(1);flush();assert.equal(g.getState().lit.length,h.getRelics().length);assert.equal(g.getState().opened.length,8);assert.equal(g.getState().potions,5);assert(h.getState().potions<=5);assert(a.potions<=5);assert(g.getState().build.pending.length>=3);
 if(stage===1){
  assert.equal(g.getState().build.pending.length,3);assert(h.getState().build.pending.length===3);
  assert(h.changeBuild(null,'skill','vitality'));assert.equal(h.getState().build.skills.vitality,1);
  now+=200;h.remoteAction(a,{action:'skill',value:'might'});assert.equal(a.build.skills.might,1);assert.equal(h.getState().build.skills.might,undefined);
  for(const id of ['ember','oak','wind']){now+=200;h.remoteAction(a,{action:'rune',value:{id}})}
  assert.equal(a.build.runes.length,3);assert.equal(h.getState().build.runes.length,0);
  h.sendSnapshots(1);flush();assert.equal(g.getState().build.runes.length,3);assert.equal(g.getState().build.skills.might,1);assert.equal(g.maxHp(),h.maxHp(a));
 }
 if(stage===2){now+=200;h.remoteAction(a,{action:'rune',value:{id:'tide'}});assert(!a.build.runes.includes('tide'));now+=200;h.remoteAction(a,{action:'rune',value:{id:'tide',replace:'oak'}});assert(a.build.runes.includes('tide'));assert(!a.build.runes.includes('oak'));assert.equal(a.build.runes.length,3)}
 a.x=h.getShop().x;a.y=h.getShop().y;now+=200;let cash=h.getState().coins;h.remoteAction(a,{action:'buyPotion'});assert.equal(h.getState().coins,cash);assert.equal(a.potions,5);now+=200;const beforePrice=h.getState().coins;h.remoteAction(a,{action:'equip',value:'iron'});if(beforePrice<350&&!h.getState().owned.includes('iron'))assert.equal(h.getState().coins,beforePrice);
 const weapon=stage===1?'dagger':stage===2?'emberlance':'iron';now+=200;h.remoteAction(a,{action:'equip',value:weapon});assert.equal(a.equipped,weapon);assert.equal(h.getState().equipped,'blade');
 a.x=h.getSanctuary().x;a.y=h.getSanctuary().y;now+=200;h.remoteAction(a,{action:'interact',value:'sanctuary'});assert(h.getState().bossActive);h.sendSnapshots(1);flush();assert(g.getState().bossActive);assert.equal(g.getBoss().hp,h.getBoss().hp);
 let boss=h.getBoss();a.x=boss.x;a.y=boss.y+30;a.hurt=0;const hp=a.hp;h.damageActor(a,15);assert.equal(a.hp,hp-15);assert.equal(h.getState().hp,h.maxHp());now+=200;h.remoteAction(a,{action:'potion'});assert(a.hp>hp-15);assert.equal(a.potions,4);assert(h.getState().potions<=5);h.remoteAction(a,{action:'dash'});assert(a.stamina<100);a.dash=0;
 assert.equal(boss.partySize,2);assert.equal(g.getBoss().maxHp,boss.maxHp);assert.equal(boss.maxHp,Math.round([480,1150,3900][stage-1]*1.4));
 let count=0,waves=0;const startCoins=h.getState().coins,startXP=h.getState().xp;
 while(!h.getState().bossDefeated){
  if(!boss.shield){a.x=boss.x;a.y=boss.y+30;a.cd=0;h.remoteAttack(a);if(++count>500)throw Error('boss failed to die')}
  else {
   waves++;const hp=boss.hp,shield=boss.shield;assert(!h.hitEnemy(boss,99999,0));assert.equal(boss.hp,hp);assert.equal(h.getState().coins,startCoins);assert.equal(h.getState().xp,startXP);
   h.sendSnapshots(1);flush();assert.equal(g.getBoss().shield,shield);assert.equal(g.getBoss().hp,hp);assert.equal(g.getBoss().life,boss.life);assert.equal(g.remainingObjective(g.getBoss()),h.remainingObjective(boss));g.render(2);
   if(shield==='wards'){
    const wards=h.getEnemies().filter(q=>q.ward&&q.hp>0);assert.equal(g.getEnemies().filter(q=>q.ward&&q.hp>0).length,wards.length);for(const q of wards){const copy=g.getEnemies().find(w=>w.ward&&w.slot===q.slot);assert.equal(copy.maxHp,q.maxHp);assert.equal(copy.stats.level,q.stats.level)}
    if(waves===1){const extra=makeClient();extra.t.connectLobby(false,'ABCDEFGHJK');flush();assert(extra.t.guestActive());assert.equal(extra.t.getBoss().shield,'wards');assert.equal(extra.t.getBoss().partySize,2);assert.equal(extra.t.remainingObjective(extra.t.getBoss()),wards.length);extra.t.leaveMultiplayer();flush()}
    for(const q of wards){a.x=q.x;a.y=q.y+18;let swings=0;while(q.hp>0){a.cd=0;h.remoteAttack(a);if(++swings>40)throw Error('ward failed')}}
   }else if(shield==='seals'){
    assert.equal(g.getBoss().seals.length,3);const seals=[...boss.seals];
    a.x=h.getShop().x;a.y=h.getShop().y;now+=200;h.remoteAction(a,{action:'cleanseSeal',value:seals[0].id});assert(!seals[0].done);
    for(const q of seals){a.x=q.x;a.y=q.y;now+=200;h.remoteAction(a,{action:'cleanseSeal',value:q.id});assert(q.done)}
   }else{
    const before=boss.stormTime;a.x=h.getSanctuary().x+205;a.y=h.getSanctuary().y;h.updateBoss(boss,.05);assert.equal(boss.stormTime,before);
    a.x=h.getSanctuary().x;a.y=h.getSanctuary().y+70;a.hp=h.maxHp(a);
    for(let i=0;i<400&&boss.shield;i++){
     if(boss.windup>0&&boss.zones.length){const safe=h.arenaSites(6).find(q=>boss.zones.every(z=>Math.hypot(q.x-z.x,q.y-z.y)>z.r+5));if(safe){a.x=safe.x;a.y=safe.y}}
     h.updateBoss(boss,.05)
    }
   }
   assert(!boss.shield);h.sendSnapshots(1);flush();assert.equal(g.getBoss().shield,'');assert(!g.getEnemies().some(q=>q.ward));assert.equal(g.getBoss().hp,boss.hp)
  }
 }
 assert.equal(waves,stage===2?1:2);assert.equal(h.getState().coins,startCoins+boss.stats.reward);assert.equal(h.getState().xp,startXP+boss.stats.xp);
 assert(h.getState().bossDefeated);h.sendSnapshots(1);flush();assert(g.getState().bossDefeated);
 if(stage<3){assert(h.nextChapter());h.sendSnapshots(1);flush();assert.equal(g.world(),stage+1);assert.equal(g.getState().lit.length,0);assert.equal(g.getState().opened.length,0);h.closePanel();g.closePanel();}
 else{assert(h.getState().win);assert(g.getState().win);assert.equal(g.getMode(),'victory');assert.equal(g.getState().totalCrates,24);assert.equal(g.getState().totalLanterns,14)}
}
h.render(2);g.render(2);
// Late join receives current chapter and victory; lobby size cap and disconnect behavior.
const late=makeClient();late.t.connectLobby(false,'ABCDEFGHJK');flush();assert(late.t.guestActive());assert(late.t.getState().win);assert.equal(late.t.world(),3);assert.equal(late.t.getState().build.pending.length,9);assert.equal(late.t.getState().build.runes.length,0);assert.equal(late.t.getState().potions,3);
const third=makeClient();third.t.connectLobby(false,'ABCDEFGHJK');flush();assert(third.t.guestActive());assert.equal(h.getMP().members.size,3);
const extra=makeClient();extra.t.connectLobby(false,'ABCDEFGHJK');flush();assert.equal(extra.t.getMP(),null);assert.equal(extra.t.getMode(),'multiplayer');
h.leaveMultiplayer();flush();assert.equal(g.getMP(),null);assert.equal(late.t.getMP(),null);assert.equal(third.t.getMP(),null);assert.equal(h.readSave().coins,111);assert.equal(host.store.get('lantern-wilds-v1'),soloText);assert(!guest.store.has('lantern-wilds-v1'));
console.log('PASS character creation, lobby and late join, capacity, host-validated movement/combat/purchases, shared loot/XP, all three bosses, synchronized chapters/victory, disconnect and solo-save isolation.');
