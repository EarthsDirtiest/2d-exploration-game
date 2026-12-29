'use strict';
(() => {
const $=id=>document.getElementById(id);
const canvas=$('world'),c=canvas.getContext('2d',{alpha:false}),mini=$('minimap').getContext('2d');
const TILE=24,COLS=108,ROWS=82,W=COLS*TILE,H=ROWS*TILE,FOG=6,FW=Math.ceil(COLS/FOG),FH=Math.ceil(ROWS/FOG);
const SAVE='lantern-wilds-v1', CHARACTER_SAVE='lantern-wilds-character-v1';
const APPEARANCE={
 skin:[['Sand','#ddba91'],['Peach','#f2c8a9'],['Olive','#b78e62'],['Copper','#946342'],['Deep','#684734']],
 coat:[['Moss','#587b7a'],['Crimson','#a45252'],['Ocean','#476d9e'],['Plum','#7964a2'],['Gold','#ae873f'],['Charcoal','#515b61'],['Rose','#bb779a'],['Pine','#476b43']],
 hair:[['Copper','#b06647'],['Chestnut','#6c4735'],['Black','#343439'],['Blonde','#d9b667'],['Silver','#d0d5d5'],['Violet','#82659b']],
 style:[['Short','short'],['Long','long'],['Hood','hood']],
 trim:[['Gold','#e1b870'],['Silver','#c4d5d9'],['Red','#e28d83'],['Green','#a5d19b'],['Blue','#a4c6ec']]
};
function cleanCharacter(value){const a=value&&typeof value==='object'?value:{};const out={name:typeof a.name==='string'?a.name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,20):''};out.name=out.name||'Wayfarer';for(const [key,options] of Object.entries(APPEARANCE))out[key]=options.some(x=>x[1]===a[key])?a[key]:options[0][1];return out}
function readCharacter(){try{return cleanCharacter(JSON.parse(localStorage.getItem(CHARACTER_SAVE)||'null'))}catch{return cleanCharacter(null)}}
let character=readCharacter(),mp=null;
const escapeHtml=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function hostActive(){return !!(mp&&mp.host&&mp.started)}
function guestActive(){return !!(mp&&!mp.host&&mp.started)}
function remoteActors(){return mp&&mp.started?(mp.host?[...mp.members.values()]:mp.remote):[]}
function allActors(){return [player,...(hostActive()?remoteActors():[])]}
function nearestActor(at){return allActors().reduce((best,a)=>dist(at,a)<dist(at,best)?a:best,player)}
function onlineNotice(message){if(!mp)return;if(mp.host)mp.net?.broadcast({type:'notice',message});toast(message)}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let worldSeed=0,worldStage=1;
const rand=(x,y,n=0)=>{let v=Math.sin(x*127.1+y*311.7+n*74.7+worldSeed*.00173+(worldStage-1)*19.317)*43758.5453;return v-Math.floor(v)};
const point=(x,y)=>({x:x*TILE,y:y*TILE});
const camp={...point(52,41),name:'Wayfarer’s Camp',type:'camp'};
const sanctuary={...point(54,67),name:'The Heart of Veil',type:'sanctuary'};
const shop={x:camp.x-98,y:camp.y+22,name:'The Iron Lantern',type:'shop'};
const fortune={x:camp.x+98,y:camp.y+22,name:'Fortune’s Hollow',type:'fortune'};
const SAFE_RADIUS=175,MAX_POTIONS=5,POTION_PRICE=75,MAX_RANK=30,RUNE_LIMIT=3,PROTOCOL=7;
const ENEMY_CAPS=[5,15,30];
const SKILL_BRANCHES=[
 {name:'Vanguard',icon:'⚔',color:'#e4ae7c',nodes:[
  {id:'might',name:'Steel Resolve',desc:'+5% weapon damage per rank',max:3,stat:'damage',value:.05},
  {id:'tempo',name:'Quickblade',desc:'+4% attack speed per rank',max:3,stat:'attack',value:.04},
  {id:'mastery',name:'Weapon Mastery',desc:'+6% weapon damage per rank',max:4,stat:'damage',value:.06}]},
 {name:'Guardian',icon:'♜',color:'#a9c7db',nodes:[
  {id:'vitality',name:'Heartwood',desc:'+10 max health per rank',max:3,stat:'health',value:10},
  {id:'armor',name:'Iron Ward',desc:'4% less damage taken per rank',max:3,stat:'defense',value:.04},
  {id:'restoration',name:'Restoration',desc:'+5% max health healed by potions per rank',max:4,stat:'heal',value:.05}]},
 {name:'Wayfarer',icon:'✧',color:'#a7d6aa',nodes:[
  {id:'stride',name:'Fleet Foot',desc:'+3% movement speed per rank',max:3,stat:'speed',value:.03},
  {id:'endurance',name:'Deep Breath',desc:'+12% stamina recovery per rank',max:3,stat:'stamina',value:.12},
  {id:'evasion',name:'Windstep',desc:'Dash spends 3 less stamina per rank',max:4,stat:'dash',value:3}]}
];
const RUNES=[
 {id:'ember',name:'Ember Rune',icon:'✦',color:'#f5ad79',desc:'+15% weapon damage',stat:'damage',value:.15},
 {id:'oak',name:'Oakheart Rune',icon:'◆',color:'#c3e09a',desc:'+25 max health',stat:'health',value:25},
 {id:'wind',name:'Wind Rune',icon:'➶',color:'#a9e3db',desc:'+12% movement speed',stat:'speed',value:.12},
 {id:'tide',name:'Tide Rune',icon:'◈',color:'#9dd9f5',desc:'+15% max health healed by potions',stat:'heal',value:.15},
 {id:'silver',name:'Silver Ward',icon:'♜',color:'#c3cfea',desc:'10% less damage taken',stat:'defense',value:.10},
 {id:'storm',name:'Storm Rune',icon:'ϟ',color:'#c6b3f5',desc:'+15% attack speed',stat:'attack',value:.15},
 {id:'dawn',name:'Dawn Rune',icon:'☀',color:'#ffe098',desc:'+24% weapon damage',stat:'damage',value:.24},
 {id:'phoenix',name:'Phoenix Rune',icon:'✧',color:'#f6aa9a',desc:'+40 max health',stat:'health',value:40},
 {id:'comet',name:'Comet Rune',icon:'✶',color:'#d8c6ff',desc:'+35% stamina recovery',stat:'stamina',value:.35}
];
const runeById=id=>RUNES.find(r=>r.id===id);
const newBuild=()=>({skills:{},runes:[],pending:[]});
function runeForCrate(stage,index){const slot=[0,3,6].indexOf(index);return slot<0?null:RUNES[(stage-1)*3+slot].id}
function cleanBuild(raw,rank,discovered=[]){
 const b=newBuild(),v=raw&&typeof raw==='object'?raw:{};let left=Math.max(0,rank-1);
 for(const branch of SKILL_BRANCHES){let unlocked=true;for(const node of branch.nodes){const n=unlocked?Math.min(left,node.max,numberOr(v.skills?.[node.id])):0;if(n)b.skills[node.id]=n;left-=n;unlocked=n>=2}}
 const ids=a=>Array.isArray(a)?[...new Set(a.filter(id=>typeof id==='string'&&runeById(id)&&discovered.includes(id)))]:[];
 b.runes=ids(v.runes).slice(0,RUNE_LIMIT);b.pending=ids(v.pending).filter(id=>!b.runes.includes(id));return b
}
function buildFor(a){return a&&a!==player?a.build:state.build}
function skillPoints(b=state.build){return Math.max(0,playerRank()-1-Object.values(b.skills).reduce((sum,n)=>sum+n,0))}
function bonus(stat,a){const b=buildFor(a);let total=0;if(!b)return 0;for(const branch of SKILL_BRANCHES)for(const n of branch.nodes)if(n.stat===stat)total+=(b.skills[n.id]||0)*n.value;for(const id of b.runes){const q=runeById(id);if(q&&q.stat===stat)total+=q.value}return total}
function skillAvailable(b,id){for(const branch of SKILL_BRANCHES){const i=branch.nodes.findIndex(n=>n.id===id);if(i<0)continue;const n=branch.nodes[i];return skillPoints(b)>0&&(b.skills[id]||0)<n.max&&(i===0||(b.skills[branch.nodes[i-1].id]||0)>=2)}return false}
function changeBuild(a,action,value){
 const b=buildFor(a);if(!b)return false;const oldMax=maxHp(a);
 if(action==='skill'){if(typeof value!=='string'||!skillAvailable(b,value))return false;b.skills[value]=(b.skills[value]||0)+1}
 else if(action==='rune'){
  const id=value?.id,replace=value?.replace;if(!b.pending.includes(id)||b.runes.includes(id))return false;
  if(value.decline===true){b.pending=b.pending.filter(x=>x!==id)}
  else{if(b.runes.length>=RUNE_LIMIT){const i=b.runes.indexOf(replace);if(i<0)return false;b.runes.splice(i,1,id)}else{if(replace!=null)return false;b.runes.push(id)}b.pending=b.pending.filter(x=>x!==id)}
 }else return false;
 const newMax=maxHp(a),delta=newMax-oldMax;
 if(a&&a!==player)a.hp=clamp(a.hp+Math.max(0,delta),1,newMax);else state.hp=clamp(state.hp+Math.max(0,delta),1,newMax);
 dirty=true;updateCombatHud();save();return true
}
function discoverRune(id){
 if(!runeById(id)||state.runeDiscoveries.includes(id))return false;
 state.runeDiscoveries.push(id);state.build.pending.push(id);
 if(hostActive())for(const a of mp.members.values())a.build.pending.push(id);
 dirty=true;return true
}
function potionCount(a){return a&&a!==player?a.potions:state.potions}
function setPotions(a,n){const value=clamp(Math.floor(n),0,MAX_POTIONS);if(a&&a!==player)a.potions=value;else state.potions=value;dirty=true;return value}
function addPotions(a,n){const old=potionCount(a);return setPotions(a,old+n)-old}
function healFraction(a){return .55+bonus('heal',a)}
function dashCost(a){return 35-bonus('dash',a)}
function attackTime(w,a){return w.cooldown/(1+bonus('attack',a))}
function damageTaken(amount,a){return Math.max(1,Math.round(amount*(1-Math.min(.65,bonus('defense',a)))))}

const CHAPTERS=[
 {name:'Isle of Veil',subtitle:'I · THE LOST LIGHTS',lanterns:6,treasure:'dagger',guardian:'The Hollow Warden',bossHp:480,bossDamage:29,bossLives:3,bossMode:'wards',bossReward:240,bossXP:280,bossHint:'The Warden has three lives. When a life is depleted, its ward shield is unbreakable until every summoned Oathguard is defeated.',bossColor:'#e7ba78',story:'When the six lanterns went dark, the roads became dangerous. Their keepers vanished, leaving the Heart of Veil sealed by a guardian that no longer recognizes the light.',victory:'The Warden lowers its blade. Beneath the altar, a passage opens into the mist. The keepers did not disappear: they followed the light to another shore.'},
 {name:'The Drowned Vale',subtitle:'II · ECHOES IN THE MIST',lanterns:4,treasure:'emberlance',guardian:'The Tidebound Oracle',bossHp:1150,bossDamage:38,bossLives:2,bossMode:'seals',bossReward:650,bossXP:520,bossHint:'The Oracle fights from range and has two lives. After its first life, cleanse all three glowing tidal seals with E (or Interact) while dodging its projectiles.',bossColor:'#86d5db',story:'Beyond the mist lies a drowned kingdom. Its bells ring beneath the water. Four memory lanterns hold the names of those who resisted the shadow.',victory:'The Oracle dissolves into a tide of silver light. Its final memory reveals the source of the darkness: a crown beneath an island of ash.'},
 {name:'Crown of Ash',subtitle:'III · THE LAST DAWN',lanterns:4,treasure:'starbow',guardian:'The Ashen King',bossHp:3900,bossDamage:48,bossLives:1,bossMode:'storm',bossReward:1400,bossXP:850,bossHint:'The King has one massive health pool. At two-thirds and one-third health he summons a firestorm: stay within the marked arena and dodge the warned meteor circles until the countdown ends.',bossColor:'#f6a58b',story:'An ancient king sought to keep his people safe by hoarding every lantern. The stolen light twisted into fire. Four final flames can break his crown and restore the dawn.',victory:'The crown shatters. Light spills from the old king and crosses the sea. The lanterns return to their keepers, and the worlds of Veil are free.'}
];
const chapterLore=[
 null,
 [
 ['tide','The Tide Bell','The bell rings without a hand to strike it. Its keeper ferried refugees through the drowned streets, leaving a lantern on each empty doorstep.','#97d4df'],
 ['mirror','The Mirror Shrine','The mirror shows a city that no longer exists. The Oracle tried to preserve its people by binding their memories to the water.','#a5b4e1'],
 ['silt','The Silt Archive','A sealed ledger records every traveller saved by the ferrymen. The last entry names the Ashen King as the thief of the lanterns.','#e0ba8a'],
 ['moon','Moonwater Beacon','A silver flame wakes above the ruins. Its light reveals a passage to the Oracle, and beyond it the final island.','#c2e9db']
 ],
 [
 ['coal','The Cinder Gate','The king built this gate to protect his subjects, but his soldiers were ordered never to let a flame leave the kingdom.','#efb27b'],
 ['glass','The Glass Garden','Trees of black glass preserve the shapes of the old royal orchard. A gardener hid one lantern beneath their roots.','#d5a9df'],
 ['oath','The Broken Oath','The royal oath lies scratched into a shattered shield: the lights belong to every traveller, not to any throne.','#e9c2a0'],
 ['dawn','Dawn’s Last Ember','The last keeper tended this ember for centuries. Its light waits for someone willing to face the king.','#ffdb83']
 ]
];
const chapterKeepsakes=[
 null,
 [['tidecoin','Tarnished ferry token','A token stamped with the lost kingdom’s crest.'],['pearl','Clouded pearl','A pearl holding a reflection of the moon.'],['letter','Waterproof letter','A message from a keeper: follow the bells, not the mist.'],['ribbon','Blue ribbon','A ribbon worn by a ferryman on his final voyage.'],['bottle','Glass bottle','A little bottle of water that never spills.'],['key','Silted key','The key to a house that now sleeps beneath the tide.']],
 [['crownshard','Crown fragment','A fragment of gold that has lost its glow.'],['glassleaf','Glass leaf','A leaf from the petrified royal orchard.'],['oathring','Keeper’s ring','An oath to protect the roads, etched inside.'],['charcoal','Charcoal portrait','A sketch of the king before the darkness.'],['featherash','Ash-grey feather','A delicate feather untouched by fire.'],['sunstone','Sunstone','A warm stone that catches the new dawn.']]
];
const additionalWeapons=[
 {id:'dagger',name:'Moonfang Daggers',icon:'✧',cost:0,damage:31,range:46,cooldown:.24,desc:'Chest reward. Blazing-fast close strikes.',color:'#a9e3dd',kind:'sword',loot:true},
 {id:'frostblade',name:'Frostforged Edge',icon:'⚔',cost:2800,damage:72,range:65,cooldown:.39,desc:'A precise blade for the drowned kingdom.',color:'#a4ddf2',kind:'sword',stage:2},
 {id:'emberlance',name:'Ember Lance',icon:'➶',cost:0,damage:89,range:112,cooldown:.50,desc:'Chest reward. Pierces enemies at long melee range.',color:'#fac29a',kind:'spear',loot:true},
 {id:'stormaxe',name:'Thundercleaver',icon:'⛏',cost:4700,damage:125,range:80,cooldown:.72,desc:'A devastating wide arc.',color:'#c7b2fa',kind:'axe',stage:2},
 {id:'sunblade',name:'Sunsteel Greatsword',icon:'⚔',cost:7200,damage:142,range:76,cooldown:.44,desc:'The blade of the legendary keepers.',color:'#ffdb83',kind:'sword',stage:3},
 {id:'starbow',name:'Starfall Bow',icon:'➶',cost:0,damage:105,range:270,cooldown:.48,desc:'Chest reward. Piercing celestial arrows.',color:'#c4bfff',kind:'bow',loot:true},
 {id:'crownreaper',name:'Crown Reaper',icon:'⛏',cost:11000,damage:200,range:96,cooldown:.82,desc:'A massive weapon forged in the royal flames.',color:'#ffae85',kind:'axe',stage:3}
];

const weapons=[
 {id:'blade',name:'Wayfarer’s Blade',icon:'⚔',cost:0,damage:22,range:49,cooldown:.46,desc:'Reliable starter sword.',color:'#c6d9d4',kind:'sword'},
 {id:'iron',name:'Ironwood Sword',icon:'⚔',cost:350,damage:34,range:55,cooldown:.39,desc:'Faster strikes and a sharper edge.',color:'#d7e4dc',kind:'sword'},
 {id:'spear',name:'Thorn Spear',icon:'➶',cost:650,damage:38,range:91,cooldown:.47,desc:'Keep dangerous creatures at a distance.',color:'#a7dbad',kind:'spear'},
 {id:'axe',name:'Stonecleaver',icon:'⛏',cost:1100,damage:67,range:68,cooldown:.72,desc:'Heavy sweeping blows hit multiple targets.',color:'#e4b076',kind:'axe'},
 {id:'bow',name:'Veilbow',icon:'➶',cost:1750,damage:43,range:230,cooldown:.57,desc:'Fires a piercing arrow at the nearest enemy.',color:'#c0b9f1',kind:'bow'}
];
weapons.push(...additionalWeapons);
const enemyKinds={
 moss:{name:'Mossling',hp:44,speed:83,damage:10,range:32,aggro:172,windup:.30,recovery:1.04,reward:7,color:'#b9d783'},
 wraith:{name:'Wisp Wraith',hp:38,speed:70,damage:12,range:145,aggro:235,windup:.70,recovery:1.55,reward:11,color:'#cbb5f7',ranged:true},
 stone:{name:'Stonewarden',hp:105,speed:47,damage:23,range:45,aggro:189,windup:.64,recovery:1.38,reward:20,color:'#e6b889'},
 stalker:{name:'Briar Stalker',hp:55,speed:118,damage:12,range:37,aggro:220,windup:.23,recovery:.85,reward:13,color:'#e6a76c'},
 venom:{name:'Venom Spitter',hp:65,speed:61,damage:13,range:150,aggro:230,windup:.65,recovery:1.65,reward:16,color:'#b3df82',ranged:true,poison:true},
 sentinel:{name:'Rune Sentinel',hp:125,speed:42,damage:18,range:155,aggro:245,windup:.95,recovery:2.05,reward:24,color:'#b6c4ee',ranged:true,spread:true},
 boss:{name:'Guardian',hp:280,speed:58,damage:25,range:86,aggro:420,windup:.85,recovery:1.25,reward:100,color:'#e7ba78'}

};
const legacySpawnSpec=[
 [19,35,'moss'],[20,45,'moss'],[26,39,'wraith'],[31,21,'moss'],[39,17,'wraith'],[38,23,'stone'],
 [56,17,'moss'],[63,19,'stone'],[67,15,'wraith'],[78,25,'wraith'],[85,25,'moss'],[89,34,'stone'],
 [82,40,'moss'],[86,44,'wraith'],[75,57,'moss'],[85,59,'wraith'],[82,65,'stone'],
 [32,56,'moss'],[25,60,'moss'],[34,64,'stone'],[38,67,'wraith'],[49,59,'moss'],[59,62,'stone'],
 [37,35,'moss'],[64,33,'wraith'],[66,39,'moss'],[45,51,'stone'],[64,52,'moss'],
 [74,47,'wraith'],[25,52,'stone'],[27,26,'moss'],[48,28,'moss']
];
const legacyRelics=[
 {...point(17,41),id:'salt',name:'Saltwatch',region:'Saltwind Coast',color:'#9ccad1',story:'The last watchkeeper left a light for sailors who would never return. You find a message carved beneath the beacon: No traveller is truly lost while someone remembers the way.'},
 {...point(35,18),id:'moss',name:'The Mossbound Arch',region:'Hearthwood',color:'#b8d78e',story:'Roots curl around the old stone arch. A faded inscription mentions a forest keeper who planted trees along every road, hoping the island would heal before her return.'},
 {...point(62,12),id:'frost',name:'Northstar Cairn',region:'Frostcap Heights',color:'#b1d6e8',story:'From the cairn, you can see the grey sea beyond the mountains. Its lantern once guided the surveyors who first mapped Veil.'},
 {...point(85,31),id:'sun',name:'The Sunken Observatory',region:'Amberfall',color:'#f0b879',story:'An empty brass instrument still points toward the heavens. The astronomers believed the six lights could summon a dawn that would remain even during the darkest winter.'},
 {...point(80,61),id:'reed',name:'Whispering Stones',region:'Reedlight Marsh',color:'#c0b9de',story:'The wind sounds almost like voices among the reeds. The lantern belonged to the island’s storytellers, who made sure every village had a tale of home.'},
 {...point(29,63),id:'ember',name:'Embergrove Ruin',region:'Embergrove',color:'#f7a878',story:'Red leaves fall into the ruined courtyard. The hearth here burned for every stranger welcomed to Veil. Its last ember is still warm.'}
].map(x=>({...x,type:'relic'}));
const legacyCaches=[
 {...point(23,30),id:'shell',name:'Sea-glass charm',story:'A smooth piece of sea glass on a weathered string.',type:'cache'},
 {...point(48,23),id:'feather',name:'Silver feather',story:'A feather tucked beneath a flat stone, untouched by rain.',type:'cache'},
 {...point(70,24),id:'lens',name:'Brass lens',story:'A small lens with a tiny star etched into its rim.',type:'cache'},
 {...point(67,48),id:'map',name:'Surveyor’s sketch',story:'A hand-drawn map of Veil from a time when all six lights burned.',type:'cache'},
 {...point(43,58),id:'seed',name:'Amber seed',story:'A golden seed wrapped in linen. Perhaps it will grow again.',type:'cache'},
 {...point(86,45),id:'bell',name:'Reed bell',story:'A miniature bell that rings softly when the wind blows.',type:'cache'}
];
let relics=[],caches=[],crates=[],places=[],routes=[],segs=[],spawnSpec=[];
const legacyRouteCoords=[
[[52,41],[39,39],[29,40],[17,41]],[[52,41],[45,32],[39,25],[35,18]],[[35,18],[46,15],[54,17],[62,12]],[[52,41],[62,36],[72,34],[85,31]],[[62,12],[72,19],[76,26],[85,31]],[[85,31],[84,43],[85,51],[80,61]],[[52,41],[55,52],[54,67]],[[54,67],[67,65],[74,63],[80,61]],[[52,41],[42,48],[35,56],[29,63]],[[29,63],[41,66],[54,67]]
];

function lineDistance(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);}
function roadDistance(x,y){let d=Infinity;for(const [a,b] of segs)d=Math.min(d,lineDistance(x,y,a,b));return d}
function regionAt(x,y){const X=x/TILE,Y=y/TILE;if(X<26)return 'Saltwind Coast';if(Y<21&&X>49)return 'Frostcap Heights';if(Y>51&&X<44)return 'Embergrove';if(Y>50&&X>68)return 'Reedlight Marsh';if(X>70)return 'Amberfall';return 'Hearthwood'}
const palettes={
'Saltwind Coast':{ground:['#668971','#63856c','#698b73','#6e9076'],tree:['#315e51','#48765d','#689678'],grass:'#98ada0'},
'Hearthwood':{ground:['#50795c','#547d60','#537b5b','#588163'],tree:['#244c40','#386b4d','#598959'],grass:'#87a66e'},
'Frostcap Heights':{ground:['#778e8c','#829a96','#7c9590','#81978e'],tree:['#335a59','#507972','#82a49b'],grass:'#bdd2c4'},
'Amberfall':{ground:['#8c9564','#929b69','#899160','#97a06d'],tree:['#725b3f','#a07c4a','#c2a15c'],grass:'#c5bb7c'},
'Reedlight Marsh':{ground:['#667d76','#6b8279','#6e867c','#70867c'],tree:['#3b5f61','#547c77','#88a69a'],grass:'#a5baa1'},
'Embergrove':{ground:['#897751','#8d7954','#927e56','#8a7958'],tree:['#654e3b','#a26446','#ce8b59'],grass:'#d1a26f'}
};
function rawLand(tx,ty){
 const X=(tx-53.5)/48.5,Y=(ty-40.5)/36.5,a=Math.atan2(Y,X);
 const phase=worldSeed?worldSeed*.000011+(worldStage-1)*1.8:0;return Math.hypot(X,Y)<1+0.055*Math.sin(a*7+phase)+0.045*Math.cos(a*11-phase)+0.025*Math.sin(a*19+phase);
}
function landAt(x,y){return rawLand(x/TILE,y/TILE)}
const terrain=document.createElement('canvas');terrain.width=W;terrain.height=H;const t=terrain.getContext('2d',{alpha:false});
const baseMap=document.createElement('canvas');baseMap.width=COLS*3;baseMap.height=ROWS*3;const bm=baseMap.getContext('2d');
const objects=[];const blockers=[];const blockerGrid=new Map();const landCells=[];
// The seed and chapter determine the exact terrain and encounter layout.
function newSeed(){return Math.floor(Math.random()*2147483646)+1}
function chapter(){return CHAPTERS[worldStage-1]}
function seeded(a,b,c=0){return rand(a,b,c)}
function buildRoute(a,b,index){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,off=(seeded(index,223,2)-.5)*155;
 const mid={x:(a.x+b.x)/2-dy/len*off,y:(a.y+b.y)/2+dx/len*off};
 return [a,mid,b];
}
function configureWorld(seed,stage){
 worldSeed=Number.isSafeInteger(seed)?seed:0;worldStage=clamp(Math.floor(stage)||1,1,CHAPTERS.length);
 const old=worldSeed===0&&worldStage===1;
 if(old){
  relics=legacyRelics.map(r=>({...r}));caches=legacyCaches.map(r=>({...r}));Object.assign(sanctuary,point(54,67),{name:'The Heart of Veil'});
  routes=legacyRouteCoords.map(r=>r.map(([x,y])=>point(x,y)));
 }else{
  const count=chapter().lanterns,rotation=seeded(10,worldStage,51)*Math.PI*2;
  const slots=Array.from({length:count+1},(_,i)=>{
   const a=rotation+i*2*Math.PI/(count+1)+(seeded(i,121,3)-.5)*.24;
   const radius=.68+seeded(i,127,7)*.09;
   return {x:Math.round((53.5+Math.cos(a)*48.5*radius)*TILE),y:Math.round((40.5+Math.sin(a)*36.5*radius)*TILE)};
  });
  const base=worldStage===1?legacyRelics:chapterLore[worldStage-1].map(([id,name,story,color])=>({id,name,story,color,type:'relic'}));
  relics=base.map((r,i)=>({...r,...slots[i],region:regionAt(slots[i].x,slots[i].y)}));
  Object.assign(sanctuary,slots[count],{name:worldStage===1?'The Heart of Veil':worldStage===2?'The Sunken Court':'The Crown’s Throne'});
  const nodes=[...relics,sanctuary];
  routes=nodes.map((p,i)=>buildRoute(camp,p,i)).concat(nodes.map((p,i)=>buildRoute(p,nodes[(i+1)%nodes.length],i+30)));
  caches=[];
 }
 segs=routes.flatMap(r=>r.slice(1).map((b,i)=>[r[i],b]));
 places=[camp,shop,fortune,...relics,sanctuary,...caches];
 // Off-road locations deliberately sit next to a guaranteed road corridor.
 function findSite(index,used,minDist=104){
  for(let n=0;n<100;n++){
   const seg=segs[Math.floor(seeded(index*13+n,191,8)*segs.length)],q=.18+seeded(index,n,11)*.64;
   const [a,b]=seg,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
   const offset=(seeded(index,n,12)<.5?-1:1)*(44+seeded(index,n,13)*32);
   const p={x:Math.round(a.x+dx*q-dy/len*offset),y:Math.round(a.y+dy*q+dx/len*offset)};
   if(landAt(p.x,p.y)&&dist(p,camp)>SAFE_RADIUS+85&&used.every(o=>dist(o,p)>minDist)&&dist(p,sanctuary)>180)return p;
  }
  // Deterministic fallback: walkable points along roads, with clear space.
  for(const [a,b] of segs)for(let q=.15;q<.9;q+=.10){const p={x:Math.round(a.x+(b.x-a.x)*q),y:Math.round(a.y+(b.y-a.y)*q)};if(dist(p,camp)>SAFE_RADIUS+60&&dist(p,sanctuary)>180&&used.every(o=>dist(o,p)>65)&&landAt(p.x,p.y))return p}
  throw new Error('Unable to allocate world landmark');
 }
 if(!old){
  const base=worldStage===1?legacyCaches:chapterKeepsakes[worldStage-1].map(([id,name,story])=>({id,name,story,type:'cache'}));
  for(let i=0;i<base.length;i++){const p={...base[i],...findSite(i+100,places)};caches.push(p);places.push(p)}
 }
 crates=[];
 for(let i=0;i<8;i++){
  const p=findSite(i+300,places,96),rarity=i===0?'epic':i%3===0?'rare':'common';
  const coins=rarity==='epic'?38+worldStage*25:rarity==='rare'?24+worldStage*14:10+worldStage*8;
  const item={...p,id:'crate-'+i,name:rarity==='epic'?'Ancient weapon chest':rarity==='rare'?'Rare loot chest':'Supply chest',type:'crate',rarity,coins:coins+Math.floor(seeded(i,991,1)*8),potions:rarity==='common'?1:2,weapon:i===0?chapter().treasure:null,rune:runeForCrate(worldStage,i)};
  crates.push(item);places.push(item);
 }
 // Place enemies on or near the connected road network, never inside town or the boss arena.
 spawnSpec=[];
 const target=36+(worldStage-1)*10,kinds=Object.keys(enemyKinds).filter(k=>k!=='boss'),candidates=[];
 for(let i=0;i<target;i++){
  let chosen=null;
  for(let n=0;n<100&&!chosen;n++){
   const [a,b]=segs[Math.floor(seeded(i*19+n,333,2)*segs.length)],q=.15+seeded(i,n,29)*.7;
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,offset=(seeded(i,n,43)-.5)*105;
   const p={x:a.x+dx*q-dy/len*offset,y:a.y+dy*q+dx/len*offset};
   if(landAt(p.x,p.y)&&dist(p,camp)>SAFE_RADIUS+80&&dist(p,sanctuary)>210&&places.every(v=>dist(v,p)>56)&&candidates.every(v=>dist(v,p)>56))chosen=p;
  }
  if(chosen){candidates.push(chosen);const kind=kinds[(i+Math.floor(seeded(i,774,6)*kinds.length))%kinds.length];spawnSpec.push([chosen.x/TILE,chosen.y/TILE,kind])}
 }
 // Ensure each of the six normal enemy types appears, including small samples.
 for(let i=0;i<Math.min(kinds.length,spawnSpec.length);i++)spawnSpec[i][2]=kinds[i];
 objects.length=0;blockers.length=0;blockerGrid.clear();
 makeWorld();
 for(const o of blockers){const key=Math.floor(o.x/64)+','+Math.floor(o.y/64);if(!blockerGrid.has(key))blockerGrid.set(key,[]);blockerGrid.get(key).push(o)}
 landCells.length=0;for(let y=0;y<FH;y++)for(let x=0;x<FW;x++)if(landAt((x+.5)*FOG*TILE,(y+.5)*FOG*TILE))landCells.push(y*FW+x);
}

function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function circle(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function poly(ctx,pts,color){ctx.fillStyle=color;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
function line(ctx,pts,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}
function makeWorld(){
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const px=x*TILE,py=y*TILE,wx=px+12,wy=py+12,n=rand(x,y),reg=regionAt(wx,wy),pal=worldPalette(reg),land=rawLand(x+.5,y+.5);
  let edge=false,shallow=false;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!rawLand(x+.5+dx,y+.5+dy))edge=true;if(rawLand(x+.5+dx,y+.5+dy))shallow=true;}
  const ground=land?(edge?['#b5b38a','#bcba91','#adae83'][Math.floor(n*3)]:pal.ground[Math.floor(n*4)]):(shallow?(worldStage===3?'#7b6c71':worldStage===2?'#567e90':'#53878a'):(worldStage===3?['#554c61','#5c5066','#615569','#594e62']:worldStage===2?['#294b68','#305670','#355d77','#305570']:['#2b5b6d','#2d6070','#326473','#305f6f'])[Math.floor(n*4)]);
  rect(t,px,py,TILE,TILE,ground);rect(bm,x*3,y*3,3,3,ground);
  if(!land){if(n<.22){rect(t,px+3+Math.floor(rand(x,y,1)*10),py+7,10,1,'#93b7b344');rect(t,px+9,py+10,5,1,'#93b7b32a')}continue}
  if(edge){if(n>.6){rect(t,px+4,py+12,3,2,'#dcd0a2');rect(t,px+9,py+17,2,2,'#777e67')}continue}
  const rd=roadDistance(wx,wy),near=Math.min(...places.map(p=>Math.hypot(wx-p.x,wy-p.y)));
  if(n<.53){const gx=px+3+Math.floor(rand(x,y,2)*16),gy=py+4+Math.floor(rand(x,y,3)*16);rect(t,gx,gy,2,4,pal.grass);rect(t,gx-2,gy+2,2,2,pal.grass);rect(t,gx+3,gy+1,1,3,pal.grass)}
  if(n>.7){rect(t,px+5,py+5,2,1,'#e1dd9e87');rect(t,px+15,py+17,3,2,'#293f2936')}
  if(rd>42&&near>77&&dist({x:wx,y:wy},sanctuary)>175){
   const woodland=reg==='Reedlight Marsh'?.16:reg==='Frostcap Heights'?.20:reg==='Saltwind Coast'?.18:.31;
   if(n<woodland){const obj={x:wx+Math.floor(rand(x,y,6)*12-6),y:wy+Math.floor(rand(x,y,7)*12-6),type:reg==='Frostcap Heights'?'pine':'tree',pal,seed:rand(x,y,8),size:Math.floor(10+rand(x,y,9)*8)};objects.push(obj);blockers.push({x:obj.x,y:obj.y,r:7});}
   else if(n>.945){const obj={x:wx,y:wy,type:'rock',size:5+Math.floor(rand(x,y,11)*7),seed:n};objects.push(obj);blockers.push({x:obj.x,y:obj.y,r:obj.size*.65});}
   else if(n>.87){objects.push({x:wx,y:wy,type:worldStage===2?'reeds':worldStage===3?'crystal':'flowers',seed:n,pal});}
  }
 }
 for(const r of routes){line(t,r,'#3b5c4868',38);line(t,r,'#ad9c718d',31);line(t,r,'#c0ab7c',21);line(t,r,'#cdb78b',9);line(bm,r.map(p=>({x:p.x/TILE*3,y:p.y/TILE*3})),'#beb28a',1)}
 for(let i=0;i<2800;i++){const x=Math.floor(rand(i,72)*W),y=Math.floor(rand(i,21)*H),rd=roadDistance(x,y);if(rd<11&&landAt(x,y)){rect(t,x,y,2+Math.floor(rand(i,5)*3),1,'#81795770')}}
 ellipse(t,sanctuary.x,sanctuary.y,160,144,'#4d62615c');ellipse(t,sanctuary.x,sanctuary.y,143,128,'#85958b70');ellipse(t,sanctuary.x,sanctuary.y,125,110,'#667e735b');
 for(let i=0;i<16;i++){const a=i/16*2*Math.PI;const x=sanctuary.x+Math.cos(a)*144,y=sanctuary.y+Math.sin(a)*129;rect(t,x-5,y-3,10,6,'#a9b5a0');}
 for(const p of [camp,shop,fortune,...relics,sanctuary]){
  ellipse(t,p.x,p.y+5,p.type==='sanctuary'?56:45,30,'#263f3e43');ellipse(t,p.x,p.y+4,p.type==='sanctuary'?48:39,25,'#a5a58b');
  ellipse(t,p.x,p.y+4,p.type==='sanctuary'?43:34,21,'#8e977e');
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,rx=p.type==='sanctuary'?47:38;rect(t,p.x+Math.cos(a)*rx-3,p.y+4+Math.sin(a)*24-2,5,3,'#c3c0a3')}
 }
}
let saved=null;
function validSave(x){return x&&x.v===1&&Number.isFinite(x.x)&&Number.isFinite(x.y)&&x.x>=0&&x.y>=0&&x.x<W&&x.y<H&&Array.isArray(x.lit)&&Array.isArray(x.found)&&Array.isArray(x.fog)&&x.fog.length===FW*FH;}
function readSave(){try{const x=JSON.parse(localStorage.getItem(SAVE)||'null');return validSave(x)?x:null}catch{return null}}
saved=readSave();
let state,player,cam,mode='title',last=performance.now(),elapsed=0,toastTimer=0,nearby=null,dirty=false,saveTimer=0,lastMini=0;
let enemies=[],projectiles=[],effects=[],attackHeld=false,attackCooldown=0,attackFlash=0,aimAngle=0,hurtCooldown=0,lastCombatHud='',dashTimer=0,dashAngle=0,stamina=100,poisonTimer=0,poisonTick=0,boss=null;
let ww=innerWidth,hh=innerHeight,zoom=1,dpr=1;
function newState(){return {v:1,seed:newSeed(),level:1,x:camp.x,y:camp.y+64,lit:[],found:[],opened:[],fog:Array(FW*FH).fill(0),win:false,steps:0,coins:0,hp:100,owned:['blade'],equipped:'blade',drops:[],kills:0,xp:0,potions:3,build:newBuild(),runeDiscoveries:[],bossActive:false,bossDefeated:false,history:[],totalCrates:0,totalLanterns:0,totalKeepsakes:0,deaths:0}}
function numberOr(v,fallback=0,max=99999999){return Number.isSafeInteger(v)&&v>=0?Math.min(v,max):fallback}
function playerRank(){return Math.min(MAX_RANK,1+Math.floor(Math.sqrt(state.xp/45)))}
function maxHp(a){return 100+(playerRank()-1)*9+bonus('health',a)}
function damageValue(w,a){return Math.round(w.damage*(1+(playerRank()-1)*.045)*(1+bonus('damage',a)))}
function gainXP(amount){const old=playerRank();state.xp=Math.max(state.xp,Math.min(45*(MAX_RANK-1)**2,state.xp+Math.max(0,Math.floor(amount))));if(playerRank()>old){state.hp=Math.min(maxHp(),state.hp+22);if(hostActive())for(const a of mp.members.values())a.hp=Math.min(maxHp(a),a.hp+22);if(enemies.length)for(const e of enemies)if(e.kind!=='boss'&&!e.ward&&e.hp===e.maxHp&&!e.active&&allActors().every(a=>dist(a,e)>200))rescaleEnemy(e);toast('Level '+playerRank()+' · skill points available!');}dirty=true}
function enemyXP(e){const rank=playerRank(),gap=rank-e.stats.level;
 if(e.kind==='boss')return e.stats.xp;
 if(rank>ENEMY_CAPS[worldStage-1])return Math.max(1,Math.floor(e.stats.xp*(rank===ENEMY_CAPS[worldStage-1]+1?.04:.01)));
 return Math.max(1,Math.floor(e.stats.xp*(gap>=4?.035:gap===3?.07:gap===2?.18:1)))
}

function load(s){
 const src=validSave(s)?s:newState(),legacy=!Number.isSafeInteger(src.seed);
 configureWorld(legacy?0:src.seed,Number.isSafeInteger(src.level)?src.level:1);
 state={...src,seed:worldSeed,level:worldStage,lit:[...new Set(src.lit.filter(x=>relics.some(r=>r.id===x)))],found:[...new Set(src.found.filter(x=>caches.some(r=>r.id===x)))],opened:[...new Set((Array.isArray(src.opened)?src.opened:[]).filter(x=>crates.some(r=>r.id===x)))],fog:src.fog.map(x=>x?1:0),steps:Number.isFinite(src.steps)?src.steps:0};
 state.coins=numberOr(src.coins);state.xp=numberOr(src.xp);state.kills=numberOr(src.kills);state.potions=numberOr(src.potions,3,MAX_POTIONS);state.deaths=numberOr(src.deaths);
 state.history=Array.isArray(src.history)?src.history.filter(h=>h&&Number.isInteger(h.level)&&h.level>=1&&h.level<=3).slice(0,3):[];
 state.runeDiscoveries=Array.isArray(src.runeDiscoveries)?[...new Set(src.runeDiscoveries.filter(id=>runeById(id)))]:[...new Set(crates.filter(p=>state.opened.includes(p.id)&&p.rune).map(p=>p.rune).concat(state.history.flatMap(h=>h.level<worldStage?RUNES.slice((h.level-1)*3,h.level*3).map(r=>r.id):[])))];
 state.build=cleanBuild(src.build||{pending:state.runeDiscoveries},playerRank(),state.runeDiscoveries);
 state.totalCrates=numberOr(src.totalCrates,state.opened.length);state.totalLanterns=numberOr(src.totalLanterns,state.lit.length);state.totalKeepsakes=numberOr(src.totalKeepsakes,state.found.length);
 state.bossDefeated=!legacy&&!!src.bossDefeated&&state.lit.length===relics.length;state.bossActive=!state.bossDefeated&&!!src.bossActive&&state.lit.length===relics.length;
 state.win=worldStage===CHAPTERS.length&&state.bossDefeated&&!!src.win;
 state.hp=Number.isFinite(src.hp)?clamp(src.hp,1,maxHp()):maxHp();state.owned=[...new Set(['blade',...(Array.isArray(src.owned)?src.owned.filter(id=>weapons.some(w=>w.id===id)):[])])];
 state.equipped=state.owned.includes(src.equipped)?src.equipped:'blade';
 state.drops=Array.isArray(src.drops)?src.drops.filter(d=>d&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&landAt(d.x,d.y)&&Number.isSafeInteger(d.amount)&&d.amount>0&&d.amount<=1000):[];
 const at=isWalkable(src.x,src.y)?{x:src.x,y:src.y}:{x:camp.x,y:camp.y+64};
 player={...at,dir:1,walk:0,moving:false};cam={x:player.x,y:player.y};enemies=makeEnemies();projectiles=[];effects=[];boss=null;attackCooldown=0;attackFlash=0;hurtCooldown=1.5;aimAngle=0;dashTimer=0;stamina=100;poisonTimer=0;poisonTick=0;lastCombatHud='';
 if(state.bossActive)spawnBoss();reveal();updateHud();updateCombatHud()
}
function save(){if(mp||!state||mode==='title')return;state.x=player.x;state.y=player.y;try{localStorage.setItem(SAVE,JSON.stringify(state));saved=state;dirty=false}catch{}}
function resize(){ww=innerWidth;hh=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(ww*dpr);canvas.height=Math.round(hh*dpr);zoom=ww<680?1.20:Math.min(1.85,Math.max(1.25,ww/860));c.imageSmoothingEnabled=false}
window.addEventListener('resize',resize);resize();
load(saved||newState());
$('continue').hidden=!saved;
function setMode(m){mode=m;keys.clear();attackHeld=false;resetStick();$('hud').hidden=m==='title'||m==='multiplayer'||m==='lobby'||m==='connecting'||m==='customize'&&returnMode==='title';$('overlay').hidden=m==='play';$('titlePanel').hidden=m!=='title';$('panel').hidden=m==='title'||m==='play';if(m!=='play')$('near').hidden=true}
function start(s){load(s);setMode('play');save();if(state.win){showVictory()}else if(!state.introSeen){state.introSeen=true;save();showChapterIntro()}else toast(chapter().subtitle+' · Find the lanterns and prepare for the guardian.');}
$('start').onclick=()=>{if(saved){openPanel('Start a new journey?','A NEW BEGINNING','<p>Your current journey will be replaced only if you confirm.</p><div class="panel-actions"><button class="primary" id="confirmNew">Start new journey <span>→</span></button><button class="secondary" id="cancelNew">Keep current journey</button></div>','title');$('confirmNew').onclick=()=>start(newState());$('cancelNew').onclick=()=>setMode('title');}else start(newState())};
$('continue').onclick=()=>start(saved);


function percent(){return Math.min(100,Math.round(100*landCells.filter(i=>state.fog[i]).length/landCells.length))}
function reveal(actor=player){let changed=false;const fx=actor.x/(TILE*FOG),fy=actor.y/(TILE*FOG);for(let y=Math.max(0,Math.floor(fy)-2);y<Math.min(FH,Math.floor(fy)+3);y++)for(let x=Math.max(0,Math.floor(fx)-2);x<Math.min(FW,Math.floor(fx)+3);x++){if(Math.hypot(x+.5-fx,y+.5-fy)<1.48&&!state.fog[y*FW+x]){state.fog[y*FW+x]=1;changed=true}}if(changed)dirty=true;return changed}
function updateHud(){
 $('region').textContent=regionAt(player.x,player.y);$('counter').textContent=state.lit.length+' / '+relics.length+' lanterns';$('chapterHud').textContent=chapter().subtitle;$('mapIsland').textContent=chapter().name.toUpperCase();$('explored').textContent=percent()+'% explored';$('progress').style.width=percent()+'%';updateCombatHud();
 $('objective').textContent=state.win?'The dawn is restored. Explore freely.':state.bossDefeated?'The next realm awaits.':state.bossActive?'Defeat '+chapter().guardian+'.':state.lit.length===relics.length?'Visit '+sanctuary.name+'.':'Awaken the '+relics.length+' lost lanterns.';
 $('lanterns').replaceChildren(...relics.map(r=>{const el=document.createElement('div');el.className='lantern'+(state.lit.includes(r.id)?' lit':'');el.title=r.name;return el}));
}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');toastTimer=3.0}
function isWalkable(x,y){if(x<12||y<12||x>W-12||y>H-12)return false;for(const [a,b] of [[0,0],[7,0],[-7,0],[0,7],[0,-7]])if(!landAt(x+a,y+b))return false;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const arr=blockerGrid.get((Math.floor(x/64)+dx)+','+(Math.floor(y/64)+dy))||[];for(const o of arr)if(Math.abs(x-o.x)<19&&Math.abs(y-o.y)<19&&Math.hypot(x-o.x,y-o.y)<o.r+5)return false}return true}
const keys=new Set();let joy={x:0,y:0,id:null};
function resetStick(){joy={x:0,y:0,id:null};$('stick').style.transform='none'}
function moveStick(e){const r=$('joystick').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,limit=r.width*.31,l=Math.hypot(dx,dy),f=l>limit?limit/l:1;joy.x=dx*f/limit;joy.y=dy*f/limit;$('stick').style.transform='translate('+dx*f+'px,'+dy*f+'px)'}
$('joystick').addEventListener('pointerdown',e=>{if(mode!=='play'||joy.id!==null)return;e.preventDefault();joy.id=e.pointerId;$('joystick').setPointerCapture(e.pointerId);moveStick(e)});$('joystick').addEventListener('pointermove',e=>{if(joy.id===e.pointerId)moveStick(e)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('joystick').addEventListener(ev,e=>{if(joy.id===e.pointerId)resetStick()});
const moveKeys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)&&k!=='escape')return;if(e.target instanceof HTMLButtonElement&&(k===' '||k==='enter'))return;if(moveKeys.includes(k)||['e','m','j','i','k','q','shift','escape',' '].includes(k)){e.preventDefault()}if(e.repeat&& !moveKeys.includes(k))return;
 if(mode==='play'){if(moveKeys.includes(k))keys.add(k);else if(k===' '){keys.add(k);attack()}else if(k==='e')interact();else if(k==='q')usePotion();else if(k==='shift')dash();else if(k==='m')showMap();else if(k==='j')showJournal();else if(k==='i')showInventory();else if(k==='k')showProgression();else if(k==='escape')pause();}
 else if(k==='escape'&&mode!=='title')closePanel();else if(k==='m'&&mode==='map')closePanel();else if(k==='j'&&mode==='journal')closePanel();else if(k==='i'&&mode==='inventory')closePanel();else if(k==='k'&&mode==='progression')closePanel();});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();attackHeld=false;resetStick();save()});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();attackHeld=false;resetStick();save()}});window.addEventListener('pagehide',save);
$('attack').addEventListener('pointerdown',e=>{if(mode==='play'){e.preventDefault();attackHeld=true;$('attack').setPointerCapture(e.pointerId);attack()}});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('attack').addEventListener(ev,()=>{attackHeld=false});
 $('attack').onclick=attack;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)attack()});
 $('dash').onclick=dash;$('potion').onclick=usePotion;$('potionButton').onclick=usePotion;$('weaponsButton').onclick=showInventory;$('progressionButton').onclick=()=>showProgression();$('interact').onclick=interact;$('mapButton').onclick=showMap;$('journalButton').onclick=showJournal;$('pauseButton').onclick=pause;
let returnMode='play';
function openPanel(title,eyebrow,html,from='play',m='dialog'){returnMode=from;setMode(m);$('panelTitle').textContent=title;$('panelEyebrow').textContent=eyebrow;$('panelContent').innerHTML=html;$('close').focus({preventScroll:true});if(from!=='title')save()}
function closePanel(){if(mode==='lobby'||mode==='connecting'){leaveMultiplayer();return}setMode(returnMode);document.activeElement?.blur();if(mode==='play')updateNearby()}
$('close').onclick=closePanel;
function showMap(){if(mode!=='play')return;openPanel(chapter().name,'EXPLORER’S MAP','<canvas id="bigMap" class="world-map" width="648" height="492" aria-label="Map of the current island"></canvas><div class="map-legend"><span><b>●</b> You</span><span><b>◆</b> Lantern</span><span>◇ Unlit lantern</span><span>✦ Sanctuary</span><span>■ Shop / fortune table</span><span>◈ Discovered crate</span></div><p class="note">Darkened areas are unexplored. Follow the winding roads to each lantern. World seed: '+(state.seed||'Classic')+'.</p>','play','map');drawMap($('bigMap').getContext('2d'),true)}
function showJournal(){if(mode!=='play')return;openPanel('The field journal','DISCOVERIES', '<p>'+state.lit.length+' of '+relics.length+' lanterns recovered · '+state.found.length+' of '+caches.length+' hidden keepsakes · '+state.kills+' creatures defeated.</p><p>'+chapter().story+'</p>'+state.history.map(h=>'<div class="journal-entry"><div class="journal-icon">✦</div><div><h3>'+CHAPTERS[h.level-1].name+'</h3><p>'+CHAPTERS[h.level-1].victory+'</p></div></div>').join('')+relics.map(r=>'<div class="journal-entry'+(state.lit.includes(r.id)?'':' locked')+'"><div class="journal-icon">'+(state.lit.includes(r.id)?'✦':'◇')+'</div><div><h3>'+r.name+'</h3><p>'+(state.lit.includes(r.id)?r.story:'Unlit · '+r.region)+'</p></div></div>').join('')+'<h3 style="margin-top:22px">Keepsakes</h3>'+caches.map(r=>'<div class="journal-entry'+(state.found.includes(r.id)?'':' locked')+'"><div class="journal-icon">'+(state.found.includes(r.id)?'✧':'·')+'</div><div><h3>'+(state.found.includes(r.id)?r.name:'Unknown keepsake')+'</h3><p>'+(state.found.includes(r.id)?r.story:'Search away from the roads.')+'</p></div></div>').join(''),'play','journal')}
function pause(){if(mode!=='play')return;if(mp){showParty();return}openPanel('Take a moment','JOURNEY PAUSED','<p>Your discoveries and position are saved automatically on this device.</p><div class="panel-actions"><button id="resume" class="primary">Resume journey <span>→</span></button><button id="help" class="secondary">How to play</button><button id="customizePause" class="secondary">Customize character</button><button id="title" class="secondary">Return to title</button></div>','play','pause');$('resume').onclick=closePanel;$('customizePause').onclick=()=>showCustomization('play');$('help').onclick=()=>{openPanel('How to play','FIELD GUIDE','<p><b>Move:</b> WASD or arrow keys. On touchscreens, use the joystick.</p><p><b>Interact:</b> Press E or tap Interact near a lantern, merchant, fortune table or keepsake.</p><p><b>Map:</b> Press M or use the Map button. Open the journal with J. Awaken every lantern on the current island, challenge its guardian at the sanctuary, and travel to the next chapter.</p><p><b>Combat:</b> Press Space, click the world, or use Attack. Your weapon targets nearby enemies. Walk over dropped coins to collect them. Buy weapons at the camp shop and equip them in your inventory (I).</p><p><b>Health:</b> Return to camp to recover. If you fall, you wake at camp without losing your gear or coins. Press Q to drink a healing potion, Shift to dash through danger. Gain experience and spend skill points in the progression menu (K). Rare chests contain runes; keep at most three active runes. Carry up to five potions.</p><p><b>Fortune table:</b> Optional coin toss with a 50% chance of doubling your stake. It uses only earned game coins.</p>','play','help')};$('title').onclick=()=>{save();$('continue').hidden=!readSave();setMode('title')}}
function updateNearby(){nearby=null;let d=Infinity;for(const p of [...places,...(boss?.shield==='seals'?boss.seals.filter(q=>!q.done):[])]){if(p.type==='cache'&&state.found.includes(p.id)||p.type==='crate'&&state.opened.includes(p.id)||p.type==='sanctuary'&&state.bossActive)continue;const dd=dist(player,p);if(dd<d&&dd<(p.type==='bossSeal'?50:p.type==='cache'?47:59)){d=dd;nearby=p}}$('near').hidden=!nearby||mode!=='play';if(nearby){const p=nearby;$('nearText').textContent=p.type==='bossSeal'?'Cleanse tidal seal':p.type==='crate'?'Open '+p.name:p.type==='cache'?'Inspect keepsake':p.type==='relic'?(state.lit.includes(p.id)?'Read '+p.name:'Light '+p.name):p.type==='sanctuary'?(state.bossDefeated?'Visit the passage':'Visit '+sanctuary.name):p.type==='shop'?'Browse weapons':p.type==='fortune'?'Visit fortune table':'Read camp sign';}}
function interact(){
 if(mode!=='play')return;updateNearby();const p=nearby;if(!p){toast('Move closer to a lantern, merchant or loot chest.');return}
 if(p.type==='bossSeal'){if(guestActive())sendAction('cleanseSeal',p.id);else cleanseSeal(player,p.id);return}
 if(p.type==='shop'){showShop();return}if(p.type==='fortune'){if(mp){toast('The fortune table is available in single player.');return}showFortune();return}
 if(guestActive()&&p.type==='sanctuary'&&!state.bossDefeated){
  if(state.lit.length<relics.length){toast('Awaken the remaining '+(relics.length-state.lit.length)+' lanterns first.');return}
  if(!state.bossActive){showBossBriefing(()=>sendAction('interact','sanctuary'));return}
 }
 if(guestActive()&&p.type!=='camp'){if(p.type==='sanctuary'&&state.bossDefeated){if(state.win)showVictory();else toast('The host will lead the party to the next island.');return}sendAction('interact',p.id||p.type);return}
 if(p.type==='crate'){openCrate(p);return}
 if(p.type==='relic'){const fresh=!state.lit.includes(p.id);if(fresh){state.lit.push(p.id);state.totalLanterns++;gainXP(25*worldStage);updateHud();save()}
 openPanel(p.name,fresh?'LANTERN AWAKENED':'LANTERN JOURNAL','<div class="lore-symbol" style="color:'+p.color+'">✦</div><p>'+p.story+'</p><p class="note">'+state.lit.length+' / '+relics.length+' lanterns lit'+(state.lit.length===relics.length?' · The guardian is ready.':'')+'</p><div class="panel-actions"><button class="primary" id="next">Continue exploring <span>→</span></button></div>');$('next').onclick=()=>{closePanel();if(fresh)toast('Lantern awakened · '+p.region)};return}
 if(p.type==='cache'){state.found.push(p.id);state.totalKeepsakes++;gainXP(12);save();openPanel(p.name,'KEEPSAKE DISCOVERED','<div class="lore-symbol">✧</div><p>'+p.story+'</p><p class="note">'+state.found.length+' / '+caches.length+' keepsakes found</p><div class="panel-actions"><button class="primary" id="next">Continue exploring <span>→</span></button></div>');$('next').onclick=closePanel;return}
 if(p.type==='camp'){openPanel(chapter().name,chapter().subtitle,'<p>'+chapter().story+'</p><p>Awaken '+relics.length+' lanterns, then visit '+sanctuary.name+' to challenge '+chapter().guardian+'. The camp is safe and heals you. Buy weapons to the west; the fortune table is to the east.</p><p>Press Shift to dash, Q for potions. Explore for crates and hidden keepsakes.</p>');return}
 if(state.lit.length<relics.length){openPanel(sanctuary.name,'DORMANT SANCTUARY','<div class="lore-symbol">◇</div><p>Awaken the remaining '+(relics.length-state.lit.length)+' lanterns to restore the altar and challenge its guardian.</p>');return}
 if(state.bossDefeated){if(worldStage===CHAPTERS.length)showVictory();else showPassage();return}
 if(state.bossActive){toast('The guardian is awake. Defeat it to continue.');return}
 showBossBriefing(activateBoss);
}
function showBossBriefing(begin){
 openPanel(chapter().guardian,'THE GUARDIAN AWAKENS','<div class="lore-symbol">♜</div><p>'+chapter().story+'</p><p>'+chapter().bossHint+' Watch the attack warnings, dodge with Shift, and use healing potions with Q. Retreating as a party resets the encounter.</p><div class="panel-actions"><button class="primary" id="challenge">Challenge guardian <span>→</span></button><button class="secondary" id="prepare">Prepare first</button></div>');
 $('challenge').onclick=()=>{closePanel();begin()};$('prepare').onclick=closePanel;
}

function drawMap(ctx,big=false){const w=ctx.canvas.width,h=ctx.canvas.height,sx=w/W,sy=h/H;ctx.imageSmoothingEnabled=false;ctx.drawImage(baseMap,0,0,w,h);for(let yy=0;yy<FH;yy++)for(let xx=0;xx<FW;xx++)if(!state.fog[yy*FW+xx])rect(ctx,xx*FOG*TILE*sx,yy*FOG*TILE*sy,Math.ceil(FOG*TILE*sx)+1,Math.ceil(FOG*TILE*sy)+1,'#081e2bb8');
 for(const p of [...relics,sanctuary]){const x=p.x*sx,y=p.y*sy,lit=state.lit.includes(p.id)||p.type==='sanctuary'&&state.bossDefeated,r=big?6:3;poly(ctx,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],lit?'#f4cb76':p.type==='sanctuary'?'#d8dcf0':'#b9cbbd');if(!lit)poly(ctx,[[x,y-r+2],[x+r-2,y],[x,y+r-2],[x-r+2,y]],'#263b3d');if(big){ctx.font='11px Georgia';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#061d23';ctx.fillText(p.name,x+1,y+9);ctx.fillStyle='#f0e2b9';ctx.fillText(p.name,x,y+8)}}if(big){ctx.font='11px Georgia';ctx.textAlign='center';ctx.fillStyle='#d7ead8';ctx.fillText('Wayfarer’s Camp',camp.x*sx,camp.y*sy-15)}
 for(const p of [shop,fortune]){const x=p.x*sx,y=p.y*sy;rect(ctx,x-(big?3:2),y-(big?3:2),big?6:4,big?6:4,p.type==='shop'?'#f0c482':'#d7c2ef');if(big){ctx.fillStyle='#f1dcb7';ctx.font='10px Georgia';ctx.textAlign=p.type==='shop'?'right':'left';ctx.fillText(p.type==='shop'?'Shop':'Fortune',x+(p.type==='shop'?-5:5),y+3)}}
 for(const p of crates){const i=Math.floor(p.y/(FOG*TILE))*FW+Math.floor(p.x/(FOG*TILE));if(state.fog[i]&&!state.opened.includes(p.id)){const x=p.x*sx,y=p.y*sy;rect(ctx,x-2,y-2,4,4,p.rarity==='epic'?'#f0a8ee':'#e5bf7c')}}
 if(boss&&state.bossActive){const x=boss.x*sx,y=boss.y*sy;circle(ctx,x,y,big?5:3,boss.shield?'#bbdcf4':'#ec827b');for(const q of boss.seals||[])if(!q.done)circle(ctx,q.x*sx,q.y*sy,big?4:2,'#90e9f4')}
 for(const a of remoteActors()){circle(ctx,a.x*sx,a.y*sy,big?5:3,'#8de6da');if(big){ctx.fillStyle='#b8f5e5';ctx.textAlign='center';ctx.font='10px system-ui';ctx.fillText(a.character.name,a.x*sx,a.y*sy-7)}}circle(ctx,player.x*sx,player.y*sy,big?5:3,'#f7d58a');circle(ctx,player.x*sx,player.y*sy,big?2:1,'#fff6d8');}
function shadow(ctx,x,y,r){ellipse(ctx,x+3,y+3,r,r*.43,'#101f2449')}
function drawObject(o){
 const x=Math.round(o.x),y=Math.round(o.y),s=o.size||8;
 if(o.type==='reeds'){for(let i=0;i<5;i++){const dx=Math.round(Math.sin(i*2.7)*7),dy=Math.round(Math.cos(i*1.9)*4);rect(c,x+dx,y+dy-6,1,11,o.pal.grass);rect(c,x+dx-1,y+dy-8,3,4,'#bbc6b0')}return}
 if(o.type==='crystal'){shadow(c,x,y,7);poly(c,[[x-5,y],[x-8,y-7],[x-2,y-15],[x+2,y-7],[x+1,y+1]],'#9e7b9f');poly(c,[[x+1,y],[x+2,y-10],[x+7,y-14],[x+9,y-4],[x+5,y+1]],'#dab2b9');rect(c,x-3,y-10,2,7,'#e5c4d2');return}
 if(o.type==='flowers'){for(let i=0;i<5;i++){const dx=Math.round(Math.sin(i*2.7)*7),dy=Math.round(Math.cos(i*1.9)*4);rect(c,x+dx,y+dy,1,5,o.pal.grass);rect(c,x+dx-1,y+dy-1,3,3,o.seed>.92?'#e1b4be':'#e9d8a4')}return}
 if(o.type==='rock'){shadow(c,x,y,s);poly(c,[[x-s,y],[x-s+3,y-9],[x+2,y-s-3],[x+s,y-3],[x+s-2,y+2]],'#586b67');poly(c,[[x-s+3,y-9],[x+2,y-s-3],[x+s,y-3],[x-3,y-3]],'#a1aaa0');rect(c,x-4,y-6,5,2,'#c0c5ad');return}
 shadow(c,x,y,s+4);rect(c,x-3,y-18,6,20,'#5e4937');rect(c,x-3,y-18,2,20,'#927151');
 const p=o.pal.tree;
 if(o.type==='pine'){for(let i=0;i<3;i++){const yy=y-9-i*11,rr=s-i*3;poly(c,[[x-rr,yy],[x,yy-rr*1.8],[x+rr,yy]],p[0]);poly(c,[[x-rr+2,yy-2],[x,yy-rr*1.8+1],[x+2,yy-3]],p[1]);rect(c,x-rr+3,yy-1,rr+4,2,p[2])}}
 else {const yy=y-25;ellipse(c,x,yy,s+3,s*.85,p[0]);ellipse(c,x-6,yy-7,s*.82,s*.75,p[1]);ellipse(c,x+5,yy-9,s*.84,s*.78,p[1]);ellipse(c,x-4,yy-12,s*.57,s*.5,p[2]);ellipse(c,x+7,yy-14,s*.39,s*.33,p[2]);for(let i=0;i<4;i++){const dx=Math.floor(rand(x+i,y,8)*s*1.6-s*.8),dy=Math.floor(rand(x+i,y,9)*12-12);rect(c,x+dx,yy+dy,3,2,p[2])}}
}
function glow(x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function drawPlace(p,time){const x=p.x,y=p.y;
 if(p.type==='shop'||p.type==='fortune'){drawMarket(p,time);return}if(p.type==='crate'){drawCrate(p,time);return}
 if(p.type==='cache'){if(state.found.includes(p.id))return;const bob=Math.sin(time*2.8+p.x)*2;shadow(c,x,y,6);rect(c,x-6,y-6,12,8,'#644e36');rect(c,x-5,y-7,10,4,'#ad9966');rect(c,x-1,y-5,2,4,'#f6db86');glow(x,y-8,20,'#eed88d55');poly(c,[[x,y-14+bob],[x+2,y-11+bob],[x,y-8+bob],[x-2,y-11+bob]],'#fbe5a3');return}
 if(p.type==='camp'){shadow(c,x,y,37);poly(c,[[x-29,y+4],[x-9,y-38],[x+12,y+4]],'#b8b08a');poly(c,[[x-9,y-38],[x+26,y-27],[x+40,y+4],[x+12,y+4]],'#8b936d');poly(c,[[x-21,y+3],[x-9,y-25],[x+1,y+3]],'#38473e');rect(c,x-9,y-40,2,44,'#e0c896');rect(c,x+35,y-30,2,36,'#6b6245');for(let i=0;i<8;i++){const a=i*Math.PI/4;circle(c,x+40+Math.cos(a)*11,y+20+Math.sin(a)*6,3,'#717c70')}glow(x+40,y+17,35,'#ffc07566');poly(c,[[x+35,y+21],[x+41,y+8+Math.sin(time*9)*3],[x+45,y+21]],'#e4a654');poly(c,[[x+39,y+21],[x+42,y+13],[x+44,y+21]],'#ffe0a0');return}
 const shrine=p.type==='sanctuary',lit=shrine?state.bossDefeated:state.lit.includes(p.id),color=shrine?'#ffe9a4':p.color,sz=shrine?1.35:1; c.save();c.translate(x,y);c.scale(sz,sz);shadow(c,0,0,29);poly(c,[[-25,3],[-25,-5],[-13,-11],[13,-11],[25,-5],[25,3]],'#596d68');poly(c,[[-25,-5],[-13,-11],[13,-11],[25,-5],[13,1],[-13,1]],'#9ba99c');rect(c,-21,-4,42,3,'#b4bda6');rect(c,-16,-11,32,8,'#6d8078');rect(c,-12,-30,24,20,'#778b80');rect(c,-10,-30,6,19,'#9bada0');rect(c,6,-29,6,19,'#4e6864');rect(c,-15,-33,30,4,'#aab5a5');rect(c,-14,-36,28,3,'#697d75');rect(c,-9,-54,18,18,'#354b4a');rect(c,-6,-52,12,14,lit?color:'#6c8177');rect(c,-7,-53,3,15,'#aab3a4');rect(c,5,-53,2,15,'#aab3a4');poly(c,[[-14,-54],[0,-65],[14,-54]],'#b7aa80');rect(c,-8,-57,16,2,'#d4c49a');
 if(lit){glow(0,-45,60,color+'55');glow(0,-45,20,color+'aa');const b=Math.sin(time*3+p.x)*2;poly(c,[[0,-51+b],[5,-45+b],[0,-39+b],[-5,-45+b]],'#fff9cd');for(let i=0;i<4;i++){const a=time*.8+i*1.7;circle(c,Math.cos(a)*20,-42+Math.sin(a*1.8)*16,1.3,color)}}
 else {const b=Math.sin(time*2+p.x)*3;poly(c,[[0,-77+b],[4,-72+b],[0,-67+b],[-4,-72+b]],'#e2d9a8');glow(0,-73+b,16,'#e5d6a440')}
 c.restore();
}
function shadeColor(hex,amount){return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*amount).toString(16).padStart(2,'0')).join('')}
function drawHero(ctx,time,actor,skin,weapon,flash=0){const x=Math.round(actor.x),y=Math.round(actor.y),b=actor.moving?Math.sin(actor.walk*11)*2:Math.sin(time*2)*.5;shadow(ctx,x,y,12);const facing=actor.dir;ctx.save();ctx.translate(x,y);ctx.scale(facing,1);const st=actor.moving?Math.sin(actor.walk*13)*4:0;rect(ctx,-6,-3+st,4,7,'#283437');rect(ctx,2,-3-st,4,7,'#283437');rect(ctx,-7,2+st,5,2,'#a08158');rect(ctx,2,2-st,5,2,'#a08158');poly(ctx,[[-8,-18+b],[6,-19+b],[10,-5+b],[-11,-5+b]],shadeColor(skin.coat,.69));poly(ctx,[[-7,-18+b],[0,-19+b],[2,-6+b],[-10,-6+b]],skin.coat);rect(ctx,-8,-8+b,16,2,skin.trim);rect(ctx,-9,-16+b,5,9,'#806748');rect(ctx,6,-16+b,4,10,'#b2aa87');rect(ctx,-5,-28+b,11,11,skin.skin);rect(ctx,3,-23+b,2,2,'#374c49');poly(ctx,[[-9,-26+b],[-6,-32+b],[3,-33+b],[9,-27+b],[6,-25+b],[-10,-25+b]],skin.hair);if(skin.style==='long'){rect(ctx,-8,-27+b,4,15,skin.hair);rect(ctx,4,-27+b,4,15,skin.hair)}
 if(skin.style==='hood'){poly(ctx,[[-10,-24+b],[-11,-32+b],[0,-37+b],[10,-30+b],[9,-24+b],[5,-26+b],[3,-31+b],[-4,-31+b],[-7,-24+b]],skin.coat);rect(ctx,-5,-34+b,10,2,skin.trim)}
 else rect(ctx,-5,-31+b,7,2,skin.trim);rect(ctx,8,-11+b,2,3,skin.skin);rect(ctx,10,-10+b,5,7,'#d0b672');rect(ctx,11,-9+b,3,5,'#fff0ad');const lamp=ctx.createRadialGradient(12,-7+b,0,12,-7+b,25);lamp.addColorStop(0,'#ffe6a43d');lamp.addColorStop(1,'#fff0');ctx.fillStyle=lamp;ctx.fillRect(-13,-32+b,50,50);
 ctx.save();ctx.translate(-8,-10+b);ctx.rotate(-.27);if(weapon.kind==='bow'){ctx.strokeStyle=weapon.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(-3,-4,12,-Math.PI/2,Math.PI/2);ctx.stroke();line(ctx,[{x:-3,y:-16},{x:-3,y:8}],'#e8c89c',1)}
 else{rect(ctx,-2,0,4,10,'#694f36');rect(ctx,-5,-2,10,3,'#d7b97e');if(weapon.kind==='axe'){rect(ctx,-2,-19,4,18,'#8e7450');poly(ctx,[[-1,-21],[10,-20],[14,-12],[4,-9],[-1,-12]],weapon.color)}else{rect(ctx,-2,-(weapon.kind==='spear'?25:16),4,weapon.kind==='spear'?24:15,weapon.color);poly(ctx,[[-2,-16],[0,-21],[2,-16]],weapon.color)}}ctx.restore();ctx.restore();
 if(flash>.28&&Math.floor(time*15)%2===0){ellipse(ctx,x,y-13,13,16,'#f3a5a438')}}
function drawPlayer(time,actor=player,local=true){
 if(guestActive()&&Number.isFinite(actor.visualX))actor={...actor,x:actor.visualX,y:actor.visualY};
 const profile=local?character:actor.character,w=local?currentWeapon():weapons.find(w=>w.id===actor.equipped)||weapons[0];
 drawHero(c,time,actor,profile,w,local?hurtCooldown:actor.hurt||0);
 if(mp&&mp.started&&(!local||!remoteActors().some(a=>dist(a,actor)<46))){c.font='bold 10px system-ui';c.textAlign='center';c.lineWidth=2;c.strokeStyle='#112323';c.strokeText(profile.name,actor.x,actor.y-42);c.fillStyle=local?'#f6dda0':'#b0f2e7';c.fillText(profile.name,actor.x,actor.y-42);if(!local){rect(c,actor.x-13,actor.y-38,26,3,'#172728');rect(c,actor.x-12,actor.y-37,24*clamp(actor.hp/maxHp(),0,1),1,'#9bdfbc')}}
}
function render(time){
 c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle=worldStage===3?'#594e62':worldStage===2?'#305570':'#2d5a69';c.fillRect(0,0,ww,hh);c.save();c.translate(ww/2,hh/2);c.scale(zoom,zoom);const cx=Math.round(cam.x),cy=Math.round(cam.y);c.translate(-cx,-cy);c.imageSmoothingEnabled=false;
 const left=cx-ww/zoom/2-90,right=cx+ww/zoom/2+90,top=cy-hh/zoom/2-90,bottom=cy+hh/zoom/2+90;
 c.drawImage(terrain,0,0);
 const stack=objects.filter(o=>o.x>left&&o.x<right&&o.y>top&&o.y<bottom).concat(places.filter(o=>o.x>left&&o.x<right&&o.y>top&&o.y<bottom),enemies.filter(o=>(o.hp>0||o===boss&&state.bossActive&&o.shield)&&o.x>left&&o.x<right&&o.y>top&&o.y<bottom),[{...player,type:'player'},...remoteActors().filter(o=>o.x>left&&o.x<right&&o.y>top&&o.y<bottom).map(o=>({...o,type:'partyPlayer'}))]).sort((a,b)=>a.y-b.y);
 if(boss&&state.bossActive)drawEncounterGround(boss,time);
 for(const d of state.drops)if(d.x>left&&d.x<right&&d.y>top&&d.y<bottom)drawCoinDrop(d,time);
 for(const o of stack){if(o.type==='player')drawPlayer(time);else if(o.type==='partyPlayer')drawPlayer(time,o,false);else if(o.type==='enemy')drawEnemy(o,time);else if(['relic','cache','camp','sanctuary','shop','fortune','crate'].includes(o.type))drawPlace(o,time);else drawObject(o)}
 drawCombatEffects(time);
 // Living motes drift above the forest paths.
 for(let i=0;i<30;i++){const x=cx+Math.sin(i*12.7+time*.13)*ww/(zoom*1.6),y=cy+Math.cos(i*7.1+time*.16)*hh/(zoom*1.6);if(landAt(x,y)){const a=.18+.28*(.5+.5*Math.sin(time*1.2+i));circle(c,x,y,i%6===0?1.7:1,(worldStage===2?'rgba(181,224,234,':worldStage===3?'rgba(247,181,137,':'rgba(249,231,165,')+a+')')}}
 c.restore();
}
function simulate(dt){elapsed+=dt;
 if(mode==='play'||hostActive()||guestActive()){
  let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;
  if(mode!=='play'){dx=dy=0}let n=Math.hypot(dx,dy);if(n>1){dx/=n;dy/=n}let speed=145*(1+bonus('speed'));if(!guestActive()&&dashTimer>0){dx=Math.cos(dashAngle);dy=Math.sin(dashAngle);n=1;speed=350;dashTimer=Math.max(0,dashTimer-dt)}if(guestActive()){sendInput(dx,dy,mode==='play'&&(attackHeld||keys.has(' ')),dt)}else if(n>.06){let nx=player.x+dx*speed*dt,ny=player.y+dy*speed*dt,oldX=player.x,oldY=player.y;if(isWalkable(nx,player.y))player.x=nx;if(isWalkable(player.x,ny))player.y=ny;player.moving=Math.hypot(player.x-oldX,player.y-oldY)>.01;player.walk+=dt;state.steps+=Math.hypot(player.x-oldX,player.y-oldY);if(Math.abs(dx)>.1)player.dir=dx>0?1:-1;if(attackFlash<=0)aimAngle=Math.atan2(dy,dx);dirty=true;if(reveal())updateHud()}else player.moving=false;
  if(hostActive())updateRemotePlayers(dt);if(!guestActive())updateCombat(dt);if(hostActive()){sendSnapshots(dt);refreshPartyWeapons();refreshProgression()}if(guestActive())smoothActors(dt);
  const f=1-Math.exp(-dt*8);cam.x+=(player.x-cam.x)*f;cam.y+=(player.y-cam.y)*f;updateNearby();$('region').textContent=regionAt(player.x,player.y);$('mapIsland').textContent=chapter().name.toUpperCase();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').classList.remove('visible')}
  if(guestActive()&&mode==='map'&&$('bigMap'))drawMap($('bigMap').getContext('2d'),true);
  saveTimer+=dt;if(saveTimer>2){saveTimer=0;if(dirty)save()}
  lastMini+=dt;if(lastMini>=.16){drawMap(mini);lastMini=0}
 }else if(mode==='title'){cam.x=camp.x+Math.sin(elapsed*.13)*85;cam.y=camp.y+Math.cos(elapsed*.1)*30}
}
function tick(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;simulate(dt);render(elapsed);requestAnimationFrame(tick)}
// Keep the authoritative simulation moving if a host briefly switches tabs. Browser/OS sleep can still suspend it.
if(typeof setInterval==='function')setInterval(()=>{if(document.hidden&&hostActive()){const now=performance.now();let remaining=Math.min(.25,Math.max(0,(now-last)/1000));last=now;while(remaining>.001){const step=Math.min(.05,remaining);simulate(step);remaining-=step}}},100);
// Combat, merchants and the game-only currency economy.
function currentWeapon(){return weapons.find(w=>w.id===state.equipped)||weapons[0]}
function updateCombatHud(){
 const w=currentWeapon(),hp=Math.ceil(state.hp),rank=playerRank(),key=[hp,maxHp(),state.coins,w.id,rank,state.xp,state.potions,skillPoints(),state.build.pending.length,Math.floor(stamina),Math.ceil(poisonTimer),boss?Math.ceil(boss.hp):0,boss?.life,boss?.phase,boss?.shield,boss?remainingObjective(boss):0,boss&&dist(player,sanctuary)<=420?'near':'far'].join('/');
 if(key===lastCombatHud)return;lastCombatHud=key;
 $('hpValue').textContent=hp+' / '+maxHp();$('healthBar').style.width=(state.hp/maxHp()*100)+'%';$('heroRank').textContent='LV '+rank;$('xpBar').style.width=(rank>=MAX_RANK?100:clamp((state.xp-45*(rank-1)*(rank-1))/(45*(rank*rank-(rank-1)*(rank-1)))*100,0,100))+'%';$('staminaBar').style.width=stamina+'%';$('potionCount').textContent=state.potions+' / '+MAX_POTIONS;$('progressionBadge').textContent=skillPoints()+state.build.pending.length||'';$('progressionBadge').hidden=!skillPoints()&&!state.build.pending.length;$('potionButton').disabled=state.potions<=0||state.hp>=maxHp()&&poisonTimer<=0;$('statusEffect').textContent=poisonTimer>0?'POISONED':'';$('bossHud').hidden=!boss||!state.bossActive||dist(player,sanctuary)>420;if(boss&&state.bossActive){
  $('bossName').textContent=chapter().guardian+' · LV '+boss.stats.level;
  $('bossHP').textContent=boss.shield?'INVINCIBLE':Math.ceil(boss.hp)+' / '+boss.maxHp;
  $('bossStatus').textContent=bossStatus(boss);$('bossHud').classList[boss.shield?'add':'remove']('shielded');
  for(let i=1;i<=3;i++){$('bossLifeSlot'+i).hidden=i>boss.lives;$('bossLife'+i).style.width=(i<boss.life?0:i>boss.life?100:clamp(boss.hp/boss.maxHp*100,0,100))+'%'}
 }
 $('coins').textContent=state.coins.toLocaleString('en-US');$('weaponName').textContent=w.name;$('weaponIcon').textContent=w.icon;
}
function makeEnemies(){
 const list=[];
 for(const [tx,ty,kind] of spawnSpec){
  const home=point(tx,ty);let chosen=null;
  for(let r=0;r<=7&&!chosen;r++){
   for(let i=0;i<Math.max(1,r*8);i++){
    const a=2*Math.PI*i/Math.max(1,r*8),x=home.x+Math.cos(a)*r*12,y=home.y+Math.sin(a)*r*12;
    if(isWalkable(x,y)&&dist({x,y},camp)>SAFE_RADIUS+60&&dist({x,y},sanctuary)>180&&places.every(p=>dist({x,y},p)>48)&&list.every(p=>dist({x,y},p)>33)){chosen={x,y};break}
   }
  }
  if(chosen){const k=enemyStats(kind,chosen);list.push({...chosen,homeX:chosen.x,homeY:chosen.y,type:'enemy',kind,stats:k,hp:k.hp,maxHp:k.hp,respawn:0,windup:0,cooldown:rand(tx,ty,33)*.5,flash:0,dir:1,active:false,seed:rand(tx,ty,43),move:0})}
 }
 return list;
}
function safeAt(x,y){return Math.hypot(x-camp.x,y-camp.y)<SAFE_RADIUS}
function moveEnemy(e,dx,dy,amount){
 const a=Math.atan2(dy,dx);
 for(const offset of [0,.5,-.5,1.05,-1.05,1.57,-1.57]){
  const nx=e.x+Math.cos(a+offset)*amount,ny=e.y+Math.sin(a+offset)*amount;
  if(safeAt(nx,ny)||!isWalkable(nx,ny)||e.ward&&dist({x:nx,y:ny},sanctuary)>170)continue;
  if(enemies.some(o=>o!==e&&o.hp>0&&Math.hypot(nx-o.x,ny-o.y)<15))continue;
  e.x=nx;e.y=ny;e.dir=dx>=0?1:-1;e.move=.15;return true;
 }
 return false;
}
function resetEnemy(e){
 if(e.kind!=='boss')rescaleEnemy(e);e.x=e.homeX;e.y=e.homeY;e.hp=e.maxHp;e.respawn=0;e.windup=0;e.cooldown=.5;e.flash=0;e.active=false;e.move=0;
}
function floatText(x,y,text,color='#ffdf99'){effects.push({kind:'text',x,y,text,color,life:.85,max:.85})}
function hitEnemy(e,damage,angle){
 if(e.kind==='boss'){
  if(!state.bossActive||allActors().every(a=>dist(a,sanctuary)>340))return false;
  e.retreat=false;
  if(e.shield){if(e.flash<=0){floatText(e.x,e.y-92,'INVINCIBLE','#b2e8fa');e.flash=.35}return false}
 }
 if(e.hp<=0||e.ward&&boss?.shield!=='wards')return false;
 const old=e.hp;let next=Math.max(0,old-damage);
 if(e.kind==='boss'&&e.mode==='storm'&&e.phase<3){
  const threshold=Math.ceil(e.maxHp*(3-e.phase)/3);
  if(next<=threshold){e.hp=threshold;e.flash=.2;floatText(e.x,e.y-80,'−'+(old-threshold),'#fff0c8');beginBossShield(e);return true}
 }
 e.hp=next;e.flash=.20;e.active=true;floatText(e.x,e.y-35,'−'+Math.min(old,damage),'#fff0c8');
 if(e.hp===0){
  e.windup=0;
  if(e.ward){effects.push({kind:'burst',x:e.x,y:e.y-10,life:.65,max:.65,color:'#d9c7ff'});if(boss?.shield==='wards'&&remainingObjective(boss)===0)endBossShield(boss);else updateCombatHud();return true}
  if(e.kind==='boss'&&e.life<e.lives){beginBossShield(e);return true}
  e.respawn=28;state.kills++;const amount=e.stats.reward,xp=enemyXP(e);gainXP(xp);floatText(e.x,e.y-52,'+'+xp+' XP','#b7d9ec');
  if(e.kind==='boss'){state.coins+=amount;completeBoss();return true}
  state.drops.push({x:e.x,y:e.y,amount});effects.push({kind:'burst',x:e.x,y:e.y-10,life:.52,max:.52,color:e.stats.color});save();
 }else if(Number.isFinite(angle)&&e.kind!=='stone'&&e.kind!=='sentinel'&&e.kind!=='boss'&&!e.ward){
  const nx=e.x+Math.cos(angle)*9,ny=e.y+Math.sin(angle)*9;if(!safeAt(nx,ny)&&isWalkable(nx,ny)){e.x=nx;e.y=ny}
 }
 return true
}
function damagePlayer(amount){
 if((mode!=='play'&&!hostActive())||hurtCooldown>0||dashTimer>0||safeAt(player.x,player.y))return;
 amount=damageTaken(amount);state.hp=Math.max(0,state.hp-amount);hurtCooldown=.7;dirty=true;floatText(player.x,player.y-36,'−'+amount,'#ffa69a');
 if(state.hp===0){
  state.deaths++;state.hp=maxHp();setPotions(null,Math.max(state.potions,1));poisonTimer=0;stamina=100;dashTimer=0;player.x=camp.x;player.y=camp.y+64;player.moving=false;cam.x=player.x;cam.y=player.y;
  keys.clear();attackHeld=false;resetStick();if(!hostActive()){projectiles.length=0;effects.length=0;}
  if(!hostActive()){for(const e of enemies)if(e.hp>0&&!e.ward&&e.kind!=='boss')resetEnemy(e);if(boss&&state.bossActive)resetBoss(boss,true)}
  hurtCooldown=1.5;attackCooldown=.3;reveal();updateHud();save();
  toast('You fell in the wilds. Your coins and weapons are safe.');
 }else updateCombatHud();
}
function attack(){
 if(mode!=='play')return;if(guestActive()){sendAction('attack');return}if(attackCooldown>0)return;
 const w=currentWeapon(),damage=damageValue(w);let target=null,d=Infinity;
 for(const e of enemies){if(e.hp<=0)continue;const dd=dist(player,e);if(dd<d&&dd<=w.range+(e.kind==='boss'?24:w.kind==='bow'?0:5)){d=dd;target=e}}
 if(target)aimAngle=Math.atan2(target.y-player.y,target.x-player.x);
 player.dir=Math.cos(aimAngle)>=0?1:-1;attackCooldown=attackTime(w);attackFlash=.23;
 if(w.kind==='bow'){
  const vx=Math.cos(aimAngle)*440,vy=Math.sin(aimAngle)*440;
  projectiles.push({x:player.x+Math.cos(aimAngle)*13,y:player.y+Math.sin(aimAngle)*13,vx,vy,life:w.range/440,kind:'arrow',damage,color:w.color,pierced:new Set()});
  return;
 }
 effects.push({kind:w.kind==='spear'?'thrust':'slash',x:player.x,y:player.y-6,angle:aimAngle,range:w.range,color:w.color,life:.24,max:.24});
 for(const e of enemies){
  if(mode!=='play'&&!hostActive())break;if(e.hp<=0||dist(player,e)>w.range+(e.kind==='boss'?24:5))continue;
  const direction=Math.atan2(e.y-player.y,e.x-player.x),delta=Math.atan2(Math.sin(direction-aimAngle),Math.cos(direction-aimAngle)),arc=w.kind==='axe'?1.48:w.kind==='spear'?.52:1.04;
  if(Math.abs(delta)<=arc)hitEnemy(e,damage,aimAngle);
 }
}
function updateCombat(dt){
 attackCooldown=Math.max(0,attackCooldown-dt);attackFlash=Math.max(0,attackFlash-dt);hurtCooldown=Math.max(0,hurtCooldown-dt);
 const safe=safeAt(player.x,player.y);stamina=Math.min(100,stamina+28*(1+bonus('stamina'))*dt);
 if(poisonTimer>0){poisonTimer=Math.max(0,poisonTimer-dt);poisonTick-=dt;if(poisonTick<=0){poisonTick=1;damagePlayer(4)}}
 if(safe){poisonTimer=0;if(state.hp<maxHp()){state.hp=Math.min(maxHp(),state.hp+24*dt);dirty=true}}
 if(mode==='play'&&(attackHeld||keys.has(' ')))attack();if(mode!=='play'&&!hostActive())return;
 for(const e of enemies){
  if(e.kind!=='boss'&&!e.ward&&e.hp===e.maxHp&&!e.active&&e.stats.level!==enemyLevel(e)&&allActors().every(a=>dist(a,e)>200))rescaleEnemy(e);
  const k=e.stats;
  if(e.kind==='boss'){if(state.bossActive)updateBoss(e,dt);continue}
  if(e.ward&&(e.hp<=0||boss?.shield!=='wards'))continue;
  if(e.hp<=0){e.respawn-=dt;if(e.respawn<=0&&allActors().every(a=>Math.hypot(a.x-e.homeX,a.y-e.homeY)>200))resetEnemy(e);continue}
  e.flash=Math.max(0,e.flash-dt);e.cooldown=Math.max(0,e.cooldown-dt);e.move=Math.max(0,e.move-dt);
  const target=nearestActor(e),pd=dist(target,e),hd=Math.hypot(e.x-e.homeX,e.y-e.homeY);
  if(pd>600&&hd<3){e.active=false;e.windup=0;continue}
  if(safeAt(target.x,target.y)||e.ward&&dist(target,sanctuary)>220||hd>315||pd>k.aggro+100){e.active=false;e.windup=0;if(hd>5)moveEnemy(e,e.homeX-e.x,e.homeY-e.y,k.speed*.85*dt);continue}
  if(pd<k.aggro)e.active=true;
  if(!e.active){if(hd>7)moveEnemy(e,e.homeX-e.x,e.homeY-e.y,k.speed*.7*dt);continue}
  if(e.windup>0){
   e.windup-=dt;
   if(e.windup<=0){
    e.windup=0;e.cooldown=k.recovery;
    if(k.ranged&&pd<k.range+70){
     const a=Math.atan2(target.y-e.y,target.x-e.x);for(const off of (k.spread?[-.23,0,.23]:[0]))fireOrb(e,a+off,k.damage,k.color,k.poison?true:false,175);
    }else if(!k.ranged&&pd<k.range+10){effects.push({kind:'strike',x:e.x,y:e.y,range:k.range,life:.25,max:.25,color:k.color});damageActor(target,k.damage)}
   }
   continue;
  }
  if(k.ranged&&pd<72){moveEnemy(e,e.x-target.x,e.y-target.y,k.speed*.8*dt);continue}
  if(pd<=k.range){if(e.cooldown<=0){e.windup=k.windup;e.dir=target.x>=e.x?1:-1}}
  else moveEnemy(e,target.x-e.x,target.y-e.y,k.speed*dt);
 }
 // Advance projectiles in small steps and detect crossings rather than tunnelling.
 for(const p of projectiles){
  if(mode!=='play'&&!hostActive())break;if(p.life<=0)continue;const old={x:p.x,y:p.y};p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  if(!landAt(p.x,p.y)){p.life=0;continue}
  if(p.kind==='orb'){
   if(safeAt(p.x,p.y)){p.life=0;continue}
   for(const a of allActors())if(lineDistance(a.x,a.y,old,p)<12){if(p.poison)poisonActor(a);damageActor(a,p.damage);p.life=0;break}
  }else{
   for(const e of enemies){if(mode!=='play'&&!hostActive())break;if(e.hp>0&&!p.pierced.has(e)&&lineDistance(e.x,e.y,old,p)<(e.kind==='boss'?29:15)){p.pierced.add(e);hitEnemy(e,p.damage,Math.atan2(p.vy,p.vx));if(p.pierced.size>=2){p.life=0;break}}}
  }
 }
 projectiles=projectiles.filter(p=>p.life>0);
 let collected=0;
 state.drops=state.drops.filter(d=>{if(allActors().some(a=>dist(a,d)<29)){collected+=d.amount;floatText(d.x,d.y-12,'+'+d.amount+' coins','#f3d387');return false}return true});
 if(collected){state.coins+=collected;updateCombatHud();save()}
 for(const fx of effects){fx.life-=dt;if(fx.kind==='text')fx.y-=24*dt}
 effects=effects.filter(fx=>fx.life>0);updateCombatHud();
}
function moneyBanner(label='Your coins'){return '<div class="money-banner"><span>'+label+'</span><strong>◈ '+state.coins.toLocaleString('en-US')+'</strong></div>'}
function weaponRow(w,shopMode){
 const owned=state.owned.includes(w.id),equipped=state.equipped===w.id,disabled=equipped||!owned&&(!shopMode||w.loot||worldStage<(w.stage||1)||state.coins<w.cost);
 const label=equipped?'Equipped':owned?'Equip':shopMode?(w.loot?'Loot chest':worldStage<(w.stage||1)?'Chapter '+w.stage:'◈ '+w.cost):'Not owned';
 return '<div class="weapon-row"><div class="weapon-glyph" style="color:'+w.color+'">'+w.icon+'</div><div class="weapon-detail"><h3>'+w.name+'</h3><p>'+w.desc+'</p><div class="weapon-stats"><span>'+damageValue(w)+' DMG</span><span>'+w.range+' RANGE</span><span>'+attackTime(w).toFixed(2)+'s</span></div></div><button class="weapon-action'+(owned?' owned':'')+'" id="weapon-'+w.id+'"'+(disabled?' disabled':'')+'>'+label+'</button></div>';
}
function buyOrEquip(id){
 if(guestActive()){sendAction('equip',id);return false}const w=weapons.find(a=>a.id===id);if(!w)return false;
 if(!state.owned.includes(id)){
  if(mode!=='shop'||w.loot||worldStage<(w.stage||1)||state.coins<w.cost)return false;
  state.coins-=w.cost;state.owned.push(id);
 }
 state.equipped=id;updateCombatHud();save();return true;
}
function renderWeapons(shopMode){
 const list=shopMode?weapons:weapons.filter(w=>state.owned.includes(w.id));
 $('panelContent').innerHTML=moneyBanner()+ '<p class="note">'+(shopMode?'Defeat creatures and collect their dropped coins. Purchased weapons are yours permanently.':'Choose any of your owned weapons. More weapons are available at the camp shop.')+'</p>'+ (shopMode?'<div class="supply-row"><div><h3>Healing potion</h3><p>Restore '+Math.round(healFraction()*100)+'% of max health · '+state.potions+' / '+MAX_POTIONS+' carried</p></div><button class="weapon-action" id="buyPotion"'+(state.coins<POTION_PRICE||state.potions>=MAX_POTIONS?' disabled':'')+'>◈ '+POTION_PRICE+'</button></div>':'')+list.map(w=>weaponRow(w,shopMode)).join('');
 if(shopMode)$('buyPotion').onclick=()=>{if(guestActive()){sendAction('buyPotion');return}if(state.coins>=POTION_PRICE&&state.potions<MAX_POTIONS){state.coins-=POTION_PRICE;addPotions(null,1);save();updateCombatHud();renderWeapons(true)}};
 for(const w of list)$('weapon-'+w.id).onclick=()=>{if(buyOrEquip(w.id))renderWeapons(shopMode)};
}
function showShop(){
 if(mode!=='play')return;openPanel('The Iron Lantern','WEAPON SHOP','', 'play','shop');renderWeapons(true)
}
function showInventory(){
 if(mode!=='play')return;openPanel('Your arsenal','INVENTORY','', 'play','inventory');renderWeapons(false)
}
// Character progression is individual, even when the journey's XP is shared.
let progressTab='skills',progressionKey='';
function showProgression(tab){
 if(mode!=='play')return;
 progressTab=tab||(state.build.pending.length?'runes':'skills');
 openPanel('Your wayfarer','CHARACTER PROGRESSION','', 'play','progression');renderProgression()
}
function runBuildAction(action,value){
 if(guestActive()){sendAction(action,value);return}
 if(changeBuild(null,action,value))renderProgression()
}
function renderProgression(){
 const b=state.build,points=skillPoints(),rank=playerRank(),offer=runeById(b.pending[0]);
 progressionKey=JSON.stringify([rank,b]);
 const stats='<div class="progression-summary"><div><strong>'+rank+' / '+MAX_RANK+'</strong><span>Player level</span></div><div><strong>'+points+'</strong><span>Skill points</span></div><div><strong>'+b.runes.length+' / '+RUNE_LIMIT+'</strong><span>Active runes</span></div></div>';
 const tabs='<div class="progression-tabs"><button id="skillTab" class="'+(progressTab==='skills'?'selected':'')+'" aria-pressed="'+(progressTab==='skills')+'">Skill tree</button><button id="runeTab" class="'+(progressTab==='runes'?'selected':'')+'" aria-pressed="'+(progressTab==='runes')+'">Runes'+(b.pending.length?' · '+b.pending.length+' new':'')+'</button></div>';
 let contents='';
 if(progressTab==='skills'){
  contents='<p class="note">Earn one skill point each time you level up. Spend two points on a skill to unlock the next skill in its branch.</p><div class="skill-tree">'+SKILL_BRANCHES.map(branch=>'<section class="skill-branch" style="--branch:'+branch.color+'"><h3><span>'+branch.icon+'</span> '+branch.name+'</h3>'+branch.nodes.map((n,i)=>{
   const count=b.skills[n.id]||0,locked=i>0&&(b.skills[branch.nodes[i-1].id]||0)<2;
   return '<div class="skill-node'+(locked?' locked':'')+'"><div class="skill-node-top"><h4>'+n.name+'</h4><span>'+count+'/'+n.max+'</span></div><p>'+n.desc+'</p><div class="skill-pips" aria-hidden="true">'+Array.from({length:n.max},(_,j)=>'<i'+(j<count?' class="filled"':'')+'></i>').join('')+'</div><button id="skill-'+n.id+'" class="weapon-action"'+(!skillAvailable(b,n.id)?' disabled':'')+'>'+(count===n.max?'Maxed':locked?'Locked':points?'Upgrade · 1 pt':'No points')+'</button></div>'
  }).join('')+'</section>').join('')+'</div>';
 }else{
  contents='<p class="note">Find runes inside ancient and rare loot chests. Equipped runes grant permanent buffs until you sacrifice them. You may carry only three active runes.</p><div class="rune-slots">'+Array.from({length:RUNE_LIMIT},(_,i)=>{const q=runeById(b.runes[i]);return q?'<div class="rune-slot" style="--rune:'+q.color+'"><span>'+q.icon+'</span><h4>'+q.name+'</h4><p>'+q.desc+'</p></div>':'<div class="rune-slot empty"><span>◇</span><h4>Empty slot</h4></div>'}).join('')+'</div>';
  if(offer){
   contents+='<section class="rune-discovery" style="--rune:'+offer.color+'"><div class="rune-discovery-head"><span>'+offer.icon+'</span><div><div class="eyebrow">NEW RUNE · '+b.pending.length+' TO REVIEW</div><h3>'+offer.name+'</h3><p>'+offer.desc+'</p></div></div>';
   if(b.runes.length<RUNE_LIMIT)contents+='<button id="acceptRune" class="primary">Equip rune <span>→</span></button>';
   else contents+='<p>All three slots are filled. Choose a rune to sacrifice permanently:</p><div class="rune-replacements">'+b.runes.map(id=>{const q=runeById(id);return '<button id="replace-'+id+'" class="secondary"><span>Replace '+q.name+'</span><small>Lose '+q.desc.toLowerCase()+'</small></button>'}).join('')+'</div>';
   contents+='<button id="declineRune" class="secondary">Decline rune</button><p class="note">Closing this menu keeps the discovery pending. Replacing or declining a rune is permanent.</p></section>';
  }else contents+='<p class="note">No new discoveries to review. Explore the islands for rare loot chests.</p>';
 }
 const cap=ENEMY_CAPS[worldStage-1];
 $('panelContent').innerHTML=stats+tabs+contents+'<p class="progression-foot">'+(rank>=MAX_RANK?'Maximum player level reached.':(state.xp-45*(rank-1)**2)+' / '+(45*(rank*rank-(rank-1)**2))+' XP to next level.')+'<br>Island enemy cap: level '+cap+' · '+(rank>cap?'Enemy XP is heavily reduced here.':'Enemies spawn near your level.')+'</p>';
 $('skillTab').onclick=()=>{progressTab='skills';renderProgression()};$('runeTab').onclick=()=>{progressTab='runes';renderProgression()};
 if(progressTab==='skills')for(const branch of SKILL_BRANCHES)for(const n of branch.nodes)$('skill-'+n.id).onclick=()=>runBuildAction('skill',n.id);
 if(progressTab==='runes'&&offer){
  if(b.runes.length<RUNE_LIMIT)$('acceptRune').onclick=()=>runBuildAction('rune',{id:offer.id});
  else for(const id of b.runes)$('replace-'+id).onclick=()=>runBuildAction('rune',{id:offer.id,replace:id});
  $('declineRune').onclick=()=>runBuildAction('rune',{id:offer.id,decline:true})
 }
}
function refreshProgression(){if(mode==='progression'&&progressionKey!==JSON.stringify([playerRank(),state.build]))renderProgression()}
let selectedStake=5,fortuneResult='',fortuneOutcome='';
const stakes=[1,5,10,25,50,100];
function showFortune(){
 if(mode!=='play')return;selectedStake=stakes.filter(n=>n<=state.coins).includes(5)?5:stakes.find(n=>n<=state.coins)||1;fortuneResult='';fortuneOutcome='';
 openPanel('Fortune’s Hollow','DOUBLE OR NOTHING','', 'play','fortune');renderFortune()
}
function gamble(stake){
 if(mode!=='fortune'||!stakes.includes(stake)||state.coins<stake)return false;
 // Purely fictitious currency. Equal odds, no real-world value or payments.
 const win=Math.random()<.5;state.coins+=win?stake:-stake;
 fortuneResult=win?'Fortune smiled! +'+stake+' coins.':'The coin fell against you. −'+stake+' coins.';fortuneOutcome=win?'win':'loss';
 if(state.coins<selectedStake)selectedStake=stakes.filter(n=>n<=state.coins).at(-1)||1;
 updateCombatHud();save();return true;
}
function renderFortune(){
 $('panelContent').innerHTML=moneyBanner()+'<p>Choose your stake and flip the fortune coin. Heads returns double your stake; tails loses it.</p><div class="fortune-board"><div class="fortune-coin">◈</div><div class="eyebrow">50% WIN · 50% LOSE</div><div class="fortune-result '+fortuneOutcome+'" role="status">'+(fortuneResult||'Choose an amount to wager.')+'</div><div class="fortune-stakes">'+stakes.map(n=>'<button class="stake'+(n===selectedStake?' selected':'')+'" id="stake-'+n+'"'+(n>state.coins?' disabled':'')+' aria-pressed="'+(n===selectedStake)+'">'+n+'</button>').join('')+'</div><button id="flip" class="primary"'+(selectedStake>state.coins?' disabled':'')+'>Flip coin · ◈ '+selectedStake+' <span>→</span></button></div><p class="note">Only earned in-game coins can be used. No real money, prizes with real-world value, or purchases.</p>';
 for(const n of stakes)$('stake-'+n).onclick=()=>{if(n<=state.coins){selectedStake=n;renderFortune()}};
 $('flip').onclick=()=>{if(gamble(selectedStake))renderFortune()};
}
function drawMarket(p,time){
 const x=p.x,y=p.y,isShop=p.type==='shop',color=isShop?'#b18c52':'#9a81b4';shadow(c,x,y,32);
 rect(c,x-26,y-27,52,30,'#675d4a');rect(c,x-21,y-20,42,22,'#ac9877');rect(c,x-17,y-18,34,10,'#344e4c');
 rect(c,x-29,y-8,58,8,'#5a4938');rect(c,x-28,y-9,56,3,'#bfa37a');rect(c,x-26,y-34,2,34,'#c7af84');rect(c,x+24,y-34,2,34,'#c7af84');
 poly(c,[[x-31,y-32],[x-24,y-45],[x+24,y-45],[x+31,y-32]],color);
 for(let i=0;i<5;i++){const xx=x-26+i*12;poly(c,[[xx,y-44],[xx+5,y-44],[xx+8,y-32],[xx+1,y-32]],isShop?'#e1c48b':'#d0b9de')}
 rect(c,x-18,y-53,36,13,'#233a38');rect(c,x-17,y-52,34,1,'#e0c58d');
 c.fillStyle='#f0daa5';c.font='bold 8px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(isShop?'WEAPONS':'FORTUNE',x,y-46);
 if(isShop){rect(c,x-14,y-19,4,11,'#d7e1d7');rect(c,x-17,y-10,10,2,'#d5bb83');rect(c,x+6,y-19,12,9,'#7c8a83');rect(c,x+11,y-22,2,15,'#ceb194')}
 else{ellipse(c,x,y-12,11,5,'#c3a2d4');circle(c,x,y-13,5,'#f1cd7b');glow(x,y-13,25,'#eac48b44')}
}
function drawCoinDrop(d,time){
 const x=d.x,y=d.y,b=Math.sin(time*3+d.x)*2;
 shadow(c,x,y,9);glow(x,y-7,24,'#f1c56e55');
 ellipse(c,x-4,y-4+b,5,3,'#ab823e');ellipse(c,x+3,y-5+b,6,4,'#e8c373');ellipse(c,x+3,y-7+b,4,2,'#ffecaa');
 c.font='bold 9px system-ui';c.textAlign='center';c.fillStyle='#ffe1a0';c.fillText('+'+d.amount,x,y-16+b);
}
function drawEnemy(e,time){
 if(e.kind==='boss'){drawBoss(e,time);return}if(['stalker','venom','sentinel'].includes(e.kind)){drawAdvancedEnemy(e,time);return}
 const x=Math.round(e.x),y=Math.round(e.y),k=e.stats,flash=e.flash>0,alert=e.windup>0,bob=e.move>0?Math.sin(time*14+e.seed*9)*2:Math.sin(time*3+e.seed*9);
 if(alert){const r=k.ranged?18:k.range;c.strokeStyle='#ffbd85bf';c.lineWidth=1.4;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();ellipse(c,x,y,r,r*.65,'#d56b4a1f')}
 if(e.kind==='moss'){
  shadow(c,x,y,14);ellipse(c,x,y-9+bob,14,12,flash?'#f4e3ba':'#526c49');ellipse(c,x-5,y-14+bob,9,10,'#82a35a');ellipse(c,x+5,y-14+bob,9,9,'#95b663');
  poly(c,[[x-8,y-21+bob],[x-14,y-31+bob],[x-2,y-24+bob]],'#b1cc78');poly(c,[[x+2,y-24+bob],[x+9,y-31+bob],[x+10,y-19+bob]],'#b1cc78');
  rect(c,x-7,y-12+bob,4,4,'#243b33');rect(c,x+3,y-12+bob,4,4,'#243b33');rect(c,x-6,y-12+bob,2,2,'#ffe9a8');rect(c,x+4,y-12+bob,2,2,'#ffe9a8');
  rect(c,x-10,y-2,7,5,'#354f43');rect(c,x+4,y-2,7,5,'#354f43');
 }else if(e.kind==='wraith'){
  const by=y-13+bob*2;shadow(c,x,y,13);glow(x,by,30,'#c8a9ff4f');
  poly(c,[[x-13,by-1],[x-10,by-17],[x,by-24],[x+10,by-17],[x+13,by-1],[x+4,by+10],[x,by+2],[x-5,by+9]],flash?'#fff0ee':'#8179aa');
  poly(c,[[x-9,by-6],[x-6,by-16],[x+2,by-18],[x+9,by-6]],'#c5b6ed');rect(c,x-6,by-7,4,3,'#3b355e');rect(c,x+2,by-7,4,3,'#3b355e');
  rect(c,x-5,by-7,2,2,'#eaf4ff');rect(c,x+3,by-7,2,2,'#eaf4ff');circle(c,x,by+2,2,'#e5d6ff');
 }else{
  shadow(c,x,y,20);rect(c,x-13,y-5+bob,9,10,'#5b635b');rect(c,x+5,y-5-bob,9,10,'#5b635b');poly(c,[[x-19,y-27],[x-11,y-36],[x+11,y-36],[x+20,y-25],[x+14,y-6],[x-13,y-6]],flash?'#f4ddbc':'#777b72');
  poly(c,[[x-11,y-35],[x-2,y-40],[x+9,y-35],[x+15,y-26],[x-17,y-26]],'#b2b4a0');rect(c,x-12,y-27,24,8,'#59645e');rect(c,x-7,y-25,4,3,'#f0c58d');rect(c,x+3,y-25,4,3,'#f0c58d');
  rect(c,x-20,y-20,7,14,'#93998a');rect(c,x+13,y-20,7,14,'#93998a');poly(c,[[x,y-17],[x+5,y-12],[x,y-7],[x-5,y-12]],'#e3aa75');
 }
 if(e.active||e.hp<k.hp||dist(player,e)<270){const ww=e.kind==='stone'?39:31,yy=y-(e.kind==='stone'?48:e.kind==='wraith'?44:38);rect(c,x-ww/2,yy,ww,4,'#182729');rect(c,x-ww/2+1,yy+1,Math.max(0,(ww-2)*e.hp/k.hp),2,k.color);c.font='9px system-ui';c.textAlign='center';c.fillStyle='#f0e2bc';c.fillText(k.name+' · Lv '+k.level,x,yy-5);if(alert){c.font='bold 12px system-ui';c.fillStyle='#ffdfac';c.fillText('!',x,yy-17)}}
}
function drawCombatEffects(time){
 for(const p of projectiles){if(p.kind==='orb'){glow(p.x,p.y-12,17,p.color+'70');circle(c,p.x,p.y-12,5,p.color);circle(c,p.x,p.y-12,2,'#fff2fd')}else{const a=Math.atan2(p.vy,p.vx);line(c,[{x:p.x-Math.cos(a)*15,y:p.y-9-Math.sin(a)*15},{x:p.x,y:p.y-9}],p.color,2);circle(c,p.x,p.y-9,2,'#f8e7c2')}}
 for(const fx of effects){c.save();c.globalAlpha=clamp(fx.life/fx.max,0,1);
  if(fx.kind==='text'){c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=2;c.strokeStyle='#152a2c';c.strokeText(fx.text,fx.x,fx.y);c.fillStyle=fx.color;c.fillText(fx.text,fx.x,fx.y)}
  else if(fx.kind==='slash'){const r=fx.range*.78,progress=1-fx.life/fx.max;c.strokeStyle=fx.color;c.lineWidth=5*(1-progress)+1;c.beginPath();c.arc(fx.x,fx.y,r,fx.angle-1.10+progress*.5,fx.angle+1.10);c.stroke();c.strokeStyle='#fff9d6';c.lineWidth=1;c.beginPath();c.arc(fx.x,fx.y,r+4,fx.angle-.9,fx.angle+.9);c.stroke()}
  else if(fx.kind==='thrust'){line(c,[{x:fx.x,y:fx.y},{x:fx.x+Math.cos(fx.angle)*fx.range,y:fx.y+Math.sin(fx.angle)*fx.range}],fx.color,4)}
  else if(fx.kind==='strike'){c.strokeStyle='#f79475';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,fx.range*(1.15-fx.life/fx.max*.4),0,Math.PI*2);c.stroke()}
  else if(fx.kind==='burst'){for(let i=0;i<8;i++){const r=(1-fx.life/fx.max)*32,a=i*Math.PI/4;circle(c,fx.x+Math.cos(a)*r,fx.y+Math.sin(a)*r,2,fx.color)}}
  c.restore();
 }
}

// Chapter progression, new enemies, special movement, and loot.
function worldPalette(region){
 const base=palettes[region];if(worldStage===1)return base;
 const alt=worldStage===2?[
 {ground:['#496b72','#4c7277','#557a7d','#527478'],tree:['#254951','#3a6772','#60909a'],grass:'#91b5bd'},
 {ground:['#5b7182','#617887','#607585','#667e8c'],tree:['#354c65','#4f6181','#8b9bb8'],grass:'#aebad3'},
 {ground:['#637e76','#68847a','#698b80','#6d897e'],tree:['#315b57','#4b7465','#83a89a'],grass:'#b9cab0'}
 ]:[
 {ground:['#766055','#785f55','#80665b','#887066'],tree:['#483e40','#6d4a47','#a96b5c'],grass:'#ba8f71'},
 {ground:['#645865','#6e606c','#736574','#786b77'],tree:['#443d49','#65546c','#9c829e'],grass:'#b5a1b7'},
 {ground:['#85725b','#8b785e','#937d61','#947d65'],tree:['#604237','#96634a','#c88e62'],grass:'#d1a26f'}
 ];
 const index=Object.keys(palettes).indexOf(region);return alt[index%3]||base;
}
function enemyLevel(at){
 const top=Math.min(playerRank(),ENEMY_CAPS[worldStage-1]);
 const x=at.homeX??at.x,y=at.homeY??at.y;
 return Math.max(1,top-(rand(x/TILE,y/TILE,123)<.4?1:0))
}
function enemyStats(kind,at,level=enemyLevel(at)){
 const base=enemyKinds[kind],l=clamp(Math.floor(level),1,ENEMY_CAPS[worldStage-1]),scale=1+(l-1)*.12;
 return {...base,level:l,hp:Math.round(base.hp*scale),damage:Math.round(base.damage*(1+(l-1)*.085)),speed:base.speed*(1+Math.min(.22,(l-1)*.012)),reward:Math.round(base.reward*(1+(l-1)*.035)),xp:Math.round((4+4*l+.45*l*l)*clamp(.65+base.reward/45,.8,1.2))};
}
function rescaleEnemy(e){const k=enemyStats(e.kind,e);e.stats=k;e.maxHp=k.hp;e.hp=k.hp}
function dash(){
 if(guestActive()){if(mode==='play')sendAction('dash');return false}if(mode!=='play'||stamina<dashCost()||dashTimer>0)return false;
 const dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;
 dashAngle=Math.hypot(dx,dy)>.1?Math.atan2(dy,dx):aimAngle;stamina-=dashCost();dashTimer=.24;
 effects.push({kind:'burst',x:player.x,y:player.y-8,life:.25,max:.25,color:'#cce3ea'});updateCombatHud();return true
}
function usePotion(){
 if(guestActive()){if(mode==='play')sendAction('potion');return false}if(mode!=='play'||state.potions<=0)return false;
 if(state.hp>=maxHp()&&poisonTimer<=0){toast('Your health is already full.');return false}
 addPotions(null,-1);const healed=Math.min(maxHp()-state.hp,Math.ceil(maxHp()*healFraction()));state.hp+=healed;poisonTimer=0;poisonTick=0;
 floatText(player.x,player.y-34,'+'+Math.ceil(healed)+' HP','#ace9b5');updateCombatHud();save();toast('Healing potion used.');return true
}
function openCrate(p){
 if(mode!=='play'||p.type!=='crate'||state.opened.includes(p.id))return false;
 // Every generated chest has a deterministic reward and may be collected exactly once.
 state.opened.push(p.id);state.totalCrates++;state.coins+=p.coins;const potionLoot=addPotions(null,p.potions),runeFound=discoverRune(p.rune);gainXP(18*worldStage);
 const weapon=p.weapon?weapons.find(w=>w.id===p.weapon):null,unlocked=weapon&&!state.owned.includes(weapon.id);
 if(unlocked)state.owned.push(weapon.id);
 updateCombatHud();save();
 const rewards='<div class="loot-rewards"><div><span>◈</span><strong>+'+p.coins+'</strong><small>COINS</small></div><div><span>✚</span><strong>+'+potionLoot+'</strong><small>POTIONS · '+state.potions+'/'+MAX_POTIONS+'</small></div>'+(unlocked?'<div><span>'+weapon.icon+'</span><strong>'+weapon.name+'</strong><small>NEW WEAPON</small></div>':'')+(runeFound?'<div><span>'+runeById(p.rune).icon+'</span><strong>'+runeById(p.rune).name+'</strong><small>RUNE DISCOVERED</small></div>':'')+'</div>';
 openPanel(p.name,p.rarity.toUpperCase()+' LOOT','<div class="lore-symbol loot-icon '+p.rarity+'">◆</div>'+rewards+'<div class="panel-actions">'+(unlocked?'<button class="primary" id="equipLoot">Equip '+weapon.name+' <span>→</span></button>':'')+(runeFound?'<button class="secondary" id="reviewRune">Review discovered rune</button>':'')+'<button class="'+(unlocked||runeFound?'secondary':'primary')+'" id="closeLoot">Keep exploring <span>→</span></button></div>');
 if(runeFound)$('reviewRune').onclick=()=>{closePanel();showProgression('runes')};if(unlocked)$('equipLoot').onclick=()=>{buyOrEquip(weapon.id);closePanel()};$('closeLoot').onclick=closePanel;return true
}
function drawCrate(p,time){
 const x=p.x,y=p.y,open=state.opened.includes(p.id),color=p.rarity==='epic'?'#d8a8ec':p.rarity==='rare'?'#87c6db':'#e0bc73';
 shadow(c,x,y,15);rect(c,x-13,y-14,26,16,'#4e493d');rect(c,x-11,y-13,22,12,'#8e7450');rect(c,x-10,y-12,20,2,color);rect(c,x-9,y-12,2,13,'#c7af76');rect(c,x+7,y-12,2,13,'#c7af76');
 if(open){poly(c,[[x-13,y-14],[x-11,y-23],[x+11,y-23],[x+13,y-14]],'#51473b');rect(c,x-9,y-12,18,6,'#243b38')}else{rect(c,x-13,y-18,26,7,color);rect(c,x-2,y-13,4,5,'#fff0af');glow(x,y-14,p.rarity==='epic'?38:22,color+'44');if(p.rarity==='epic'){const b=Math.sin(time*3)*3;poly(c,[[x,y-34+b],[x+4,y-29+b],[x,y-24+b],[x-4,y-29+b]],color)}}
}
function bossPhase(e){return e.phase||1}
function remainingObjective(e){
 if(!e)return 0;
 if(e.shield==='wards')return enemies.filter(q=>q.ward&&q.hp>0).length;
 if(e.shield==='seals')return e.seals.filter(q=>!q.done).length;
 if(e.shield==='storm')return Math.ceil(e.stormTime);
 return 0
}
function bossStatus(e){
 if(e.shield==='wards')return 'Life '+e.life+' / '+e.lives+' · Shielded: defeat '+remainingObjective(e)+' Oathguard'+(remainingObjective(e)===1?'':'s');
 if(e.shield==='seals')return 'Life '+e.life+' / '+e.lives+' · Cleanse '+remainingObjective(e)+' tidal seal'+(remainingObjective(e)===1?'':'s')+' (E / Interact)';
 if(e.shield==='storm')return 'Firestorm '+(e.phase-1)+' / 2 · '+remainingObjective(e)+'s · Stay within the ring';
 return e.mode==='storm'?'Fury phase '+e.phase+' / 3':'Life '+e.life+' / '+e.lives;
}
function bossNotice(msg){if(hostActive())onlineNotice(msg);else toast(msg)}
function fireOrb(e,angle,damage,color,poison=false,speed=170){projectiles.push({x:e.x+Math.cos(angle)*18,y:e.y+Math.sin(angle)*18,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1.75,kind:'orb',damage,color,poison,source:e.ward?'ward':e.kind})}
function clearBossSummons(){
 enemies=enemies.filter(q=>!q.ward);
 // Also cancel any outstanding guardian/ward projectiles, including those being iterated this tick.
 for(const p of projectiles)if(p.source==='boss'||p.source==='ward')p.life=0;
 projectiles=projectiles.filter(p=>p.life>0)
}
function makeBoss(size=1){
 const ch=chapter(),partySize=clamp(Math.floor(size)||1,1,4),hp=Math.round(ch.bossHp*(1+.4*(partySize-1))),k={...enemyKinds.boss,name:ch.guardian,hp,damage:ch.bossDamage,color:ch.bossColor,reward:ch.bossReward,xp:ch.bossXP,level:ENEMY_CAPS[worldStage-1]};
 const x=sanctuary.x,y=sanctuary.y-45;
 return {x,y,homeX:x,homeY:y,type:'enemy',kind:'boss',stats:k,hp,maxHp:hp,respawn:0,windup:0,cooldown:1.1,flash:0,dir:1,active:true,seed:0,move:0,pattern:0,targetX:x,targetY:y,phase:1,life:1,lives:ch.bossLives,mode:ch.bossMode,partySize,shield:'',seals:[],zones:[],stormTime:0,retreat:false};
}
function spawnBoss(){
 if(boss&&state.bossActive)return boss;
 boss=makeBoss(hostActive()?allActors().length:1);enemies.push(boss);return boss
}
function resetBoss(e,retreat=false){
 clearBossSummons();Object.assign(e,makeBoss(hostActive()?allActors().length:1),{retreat});updateCombatHud()
}
// The arena's center and roads are connected, and the world generator clears obstacles within 175px.
// Search only walkable points along clear paths to the arena center; space out the summons.
function arenaSites(count){
 const sites=[],rotation=rand(sanctuary.x/TILE,sanctuary.y/TILE,811)*Math.PI*2;
 function available(q){
  if(!isWalkable(q.x,q.y)||safeAt(q.x,q.y)||dist(q,sanctuary)<45||dist(q,sanctuary)>162||sites.some(p=>dist(p,q)<30))return false;
  for(let i=1;i<=12;i++){const t=i/12;if(!isWalkable(sanctuary.x+(q.x-sanctuary.x)*t,sanctuary.y+(q.y-sanctuary.y)*t))return false}return true
 }
 for(let i=0;i<count;i++){
  let selected=null;const preferred=rotation+i*Math.PI*2/count;
  for(const radius of [108,132,82,150,60]){
   for(let j=0;j<48;j++){const offset=(j%2?1:-1)*Math.ceil(j/2)*Math.PI/24,a=preferred+offset,q={x:Math.round(sanctuary.x+Math.cos(a)*radius),y:Math.round(sanctuary.y+Math.sin(a)*radius)};if(available(q)){selected=q;break}}
   if(selected)break
  }
  if(selected)sites.push(selected)
 }
 return sites
}
function makeWard(e,at,kind,level,slot){
 const base=enemyStats(kind,at,level),hp=Math.round(base.hp*(1.04+.16*(e.partySize-1))*(1+.12*(e.life-1)));
 const k={...base,name:'Oathguard',hp,damage:Math.max(1,Math.round(base.damage*.86)),color:'#d8c6f4',reward:0,xp:0};
 return {...at,homeX:at.x,homeY:at.y,ward:true,slot,type:'enemy',kind,stats:k,hp,maxHp:hp,respawn:Infinity,windup:0,cooldown:.8+slot*.12,flash:0,dir:1,active:true,seed:slot*.17,move:0}
}
function beginBossShield(e){
 clearBossSummons();e.shield=e.mode;e.windup=0;e.cooldown=.95;e.zones=[];e.pattern=0;e.x=e.homeX;e.y=e.homeY;e.seals=[];
 if(e.mode==='wards'){
  const count=e.life+1+Math.floor((e.partySize-1)/2),kinds=e.life===1?['stone','stalker','wraith']:['sentinel','stalker','stone','wraith'];
  for(const [i,at] of arenaSites(count).entries())enemies.push(makeWard(e,at,kinds[i%kinds.length],enemyLevel(at),i));
  if(!remainingObjective(e)){endBossShield(e);return}
  bossNotice('Shield raised! Defeat every Oathguard to break it.')
 }else if(e.mode==='seals'){
  e.seals=arenaSites(3).map((q,i)=>({...q,id:'tidal-'+i,type:'bossSeal',name:'Tidal seal',done:false}));
  if(!e.seals.length){endBossShield(e);return}
  bossNotice('Tidal barrier! Cleanse the glowing seals with Interact.')
 }else{
  e.phase++;e.stormTime=e.phase===2?12:16;bossNotice('Firestorm! Dodge the meteors inside the glowing arena ring.')
 }
 updateCombatHud()
}
function endBossShield(e){
 if(!e.shield)return false;
 clearBossSummons();e.shield='';e.seals=[];e.zones=[];e.stormTime=0;e.windup=0;e.cooldown=1.2;e.pattern=0;
 if(e.mode!=='storm'){e.life++;e.phase=e.life;e.hp=e.maxHp}
 bossNotice(e.mode==='storm'?'Firestorm survived. The King is vulnerable!':'Shield broken! Life '+e.life+' of '+e.lives+' — stay alert.');updateCombatHud();return true
}
function cleanseSeal(a,id){
 if(!state.bossActive||boss?.shield!=='seals')return false;
 const seal=boss.seals.find(q=>q.id===id&&!q.done);if(!seal||dist(a,seal)>56)return false;
 seal.done=true;effects.push({kind:'burst',x:seal.x,y:seal.y-8,life:.65,max:.65,color:'#81e3ed'});
 if(!remainingObjective(boss))endBossShield(boss);else{bossNotice('Tidal seal cleansed · '+remainingObjective(boss)+' remain.');updateCombatHud()}return true
}
function activateBoss(){
 if(state.lit.length!==relics.length||state.bossDefeated||state.bossActive)return false;
 state.bossActive=true;spawnBoss();state.hp=Math.min(maxHp(),state.hp+Math.ceil(maxHp()*.3));setPotions(null,Math.max(state.potions,2));if(hostActive())for(const a of mp.members.values()){a.hp=Math.min(maxHp(a),a.hp+Math.ceil(maxHp(a)*.3));setPotions(a,Math.max(a.potions,2))}
 updateHud();save();bossNotice(chapter().guardian+' has awakened!');return true
}
function updateBoss(e,dt){
 if((mode!=='play'&&!hostActive())||!state.bossActive)return;
 const actors=allActors(),arenaDistance=Math.min(...actors.map(a=>dist(a,sanctuary)));
 e.flash=Math.max(0,e.flash-dt);e.cooldown=Math.max(0,e.cooldown-dt);e.move=Math.max(0,e.move-dt);
 if(arenaDistance>340){if(!e.retreat){resetBoss(e,true);bossNotice('The encounter reset when the party retreated.')}return}
 e.retreat=false;
 if(e.shield==='wards')return; // The Warden's shield is powered exclusively by the summoned enemies.
 if(e.shield==='storm'){
  if(actors.some(a=>dist(a,sanctuary)<=170)){e.stormTime=Math.max(0,e.stormTime-dt);if(e.stormTime<=0){endBossShield(e);return}}
  else if(e.windup<=0&&actors.every(a=>dist(a,sanctuary)>220))return; // Leaving the ring pauses the countdown without cancelling active meteors.
 }
 const target=nearestActor(e),phase=bossPhase(e),pd=dist(target,e),damage=Math.round(e.stats.damage*(1+.12*(phase-1)));
 if(e.windup>0){
  e.windup=Math.max(0,e.windup-dt);
  if(e.windup<=0){
   e.cooldown=e.shield==='storm'?.42:e.shield==='seals'?.68:phase===1?1.18:phase===2?.94:.70;
   if(e.attackType==='slam'){
    const r=phase===3?126:108;effects.push({kind:'strike',x:e.x,y:e.y,range:r,life:.38,max:.38,color:e.stats.color});for(const a of actors)if(dist(a,e)<r)damageActor(a,damage);
   }else if(e.attackType==='undertow'){
    const r=72;effects.push({kind:'strike',x:e.x,y:e.y,range:r,life:.36,max:.36,color:e.stats.color});for(const a of actors)if(dist(a,e)<r)damageActor(a,Math.round(damage*.85));
    for(let i=0;i<8;i++)fireOrb(e,i*Math.PI/4+e.pattern*.2,Math.round(damage*.5),e.stats.color,false,170)
   }else if(e.attackType==='meteor'){
    const zones=e.zones.slice();e.zones=[];for(const z of zones)effects.push({kind:'strike',x:z.x,y:z.y,range:z.r,life:.42,max:.42,color:e.stats.color});
    for(const a of actors)if(zones.some(z=>dist(a,z)<z.r))damageActor(a,Math.round(damage*.9))
   }else if(e.attackType==='nova'){
    const count=e.mode==='seals'?10+phase*2:8+phase*2,rotation=e.pattern*.32;
    for(let i=0;i<count;i++)fireOrb(e,rotation+i*Math.PI*2/count,Math.round(damage*.57),e.stats.color,false,145+phase*14)
   }else{
    const a=Math.atan2(e.targetY-e.y,e.targetX-e.x),offsets=e.mode==='seals'?(phase===1?[-.32,0,.32]:[-.6,-.3,0,.3,.6]):phase===1?[0]:phase===2?[-.25,0,.25]:[-.43,-.21,0,.21,.43];
    for(const off of offsets)fireOrb(e,a+off,Math.round(damage*.68),e.stats.color,false,185+phase*14)
   }
  }return
 }
 if(!e.shield&&e.mode!=='seals'&&pd>110&&dist(e,sanctuary)<155)moveEnemy(e,target.x-e.x,target.y-e.y,(58+phase*12+worldStage*6)*dt);
 if(e.cooldown<=0&&(pd<320||e.shield==='storm')){
  e.pattern++;
  if(e.shield==='storm')e.attackType='meteor';
  else if(e.mode==='wards')e.attackType=pd<120?'slam':e.pattern%2?'volley':'nova';
  else if(e.mode==='seals')e.attackType=pd<54?'undertow':e.pattern%2?'volley':'nova';
  else e.attackType=e.pattern%3===0?'meteor':pd<120?'slam':'nova';
  e.targetX=target.x;e.targetY=target.y;e.dir=target.x>=e.x?1:-1;
  e.windup=e.attackType==='meteor'?.88:e.attackType==='slam'?.85:.78;
  if(e.attackType==='meteor'){
   e.zones=actors.filter(a=>dist(a,sanctuary)<220).map(a=>({x:a.x,y:a.y,r:e.phase===3?52:45}));
   // In the final firestorm, alternate a second circle towards the arena center.
   if(e.shield==='storm'&&e.phase===3&&e.pattern%2===0)e.zones.push({x:sanctuary.x,y:sanctuary.y,r:58})
  }
 }
}
function drawEncounterGround(e,time){
 if(e.shield==='storm'){
  c.save();c.strokeStyle='#ffbc78';c.lineWidth=2;c.beginPath();c.arc(sanctuary.x,sanctuary.y,170,0,Math.PI*2);c.stroke();c.restore()
 }
 if(e.shield==='wards'){
  for(const q of enemies)if(q.ward&&q.hp>0){line(c,[{x:e.x,y:e.y-34},{x:q.x,y:q.y-15}],'#b2d8fa65',2);glow(q.x,q.y-12,31,'#c7a6fa55');circle(c,q.x,q.y-52,5,'#cdb1ff')}
 }
 if(e.shield==='seals')for(const q of e.seals){
  shadow(c,q.x,q.y,17);ellipse(c,q.x,q.y,20,12,q.done?'#526968':'#88dce4');ellipse(c,q.x,q.y,16,9,'#244454');poly(c,[[q.x,q.y-20],[q.x+8,q.y-7],[q.x,q.y+4],[q.x-8,q.y-7]],q.done?'#729190':'#c6f6ff');
  if(!q.done){glow(q.x,q.y-9,38,'#8de6ed66');c.font='bold 10px system-ui';c.fillStyle='#c9f8ff';c.textAlign='center';c.fillText('SEAL',q.x,q.y-28)}
 }
 if(e.windup>0&&e.attackType==='meteor')for(const z of e.zones){
  circle(c,z.x,z.y,z.r,'#f079452d');c.strokeStyle='#ffbc80';c.lineWidth=2.2;c.beginPath();c.arc(z.x,z.y,z.r,0,Math.PI*2);c.stroke();
  circle(c,z.x,z.y,Math.max(4,z.r*(1-e.windup/.88)),'#f5804552')
 }
}
function completeBoss(){
 if(state.bossDefeated)return;
 state.bossDefeated=true;state.bossActive=false;clearBossSummons();if(boss){boss.shield='';boss.seals=[];boss.zones=[]}if(hostActive())for(const a of mp.members.values()){a.hp=maxHp(a);a.poison=0;addPotions(a,2)}projectiles=projectiles.filter(p=>p.source!=='boss');state.hp=maxHp();addPotions(null,2);
 if(!state.history.some(h=>h.level===worldStage))state.history.push({level:worldStage,lit:[...state.lit],found:[...state.found],crates:state.opened.length,explored:percent()});
 if(worldStage===CHAPTERS.length)state.win=true;updateHud();save();if(state.win)showVictory();else showPassage();
}
function showPassage(){
 if(!state.bossDefeated||worldStage>=CHAPTERS.length)return;
 openPanel(chapter().name+' restored','CHAPTER COMPLETE','<div class="lore-symbol">✦</div><p>'+chapter().victory+'</p><div class="chapter-next"><span>UP NEXT</span><h3>'+CHAPTERS[worldStage].name+'</h3><p>'+CHAPTERS[worldStage].story+'</p></div><div class="panel-actions"><button class="primary" id="travel">Travel to the next island <span>→</span></button><button class="secondary" id="stay">Keep exploring this island</button></div>');
 $('travel').onclick=nextChapter;$('stay').onclick=closePanel;
}
function nextChapter(){
 if(guestActive()){toast('The host leads the party to the next island.');return false}if(!state.bossDefeated||worldStage>=CHAPTERS.length)return false;
 const next={...state,level:worldStage+1,x:camp.x,y:camp.y+64,lit:[],found:[],opened:[],fog:Array(FW*FH).fill(0),win:false,bossActive:false,bossDefeated:false,drops:[],coins:state.coins+state.drops.reduce((sum,d)=>sum+d.amount,0),hp:maxHp(),potions:Math.min(MAX_POTIONS,state.potions+2)};
 load(next);if(hostActive())resetPartyForWorld();setMode('play');save();showChapterIntro();return true
}
function showChapterIntro(){
 openPanel(chapter().name,chapter().subtitle,'<div class="lore-symbol">✦</div><p>'+chapter().story+'</p><p>Recover the '+relics.length+' lanterns, explore the island, and face '+chapter().guardian+'.</p><p class="note">Enemies scale to your character level, up to level '+ENEMY_CAPS[worldStage-1]+'.</p><div class="panel-actions"><button class="primary" id="beginChapter">Begin chapter <span>→</span></button></div>');$('beginChapter').onclick=closePanel;
}
function showVictory(){
 if(!state.win)return;
 openPanel('The last dawn','VICTORY · THE LANTERN WILDS','<div class="victory-crest">✦</div><p class="victory-text">'+chapter().victory+'</p><div class="victory-stats"><div><b>'+state.history.length+'/3</b><span>CHAPTERS</span></div><div><b>'+state.totalLanterns+'/14</b><span>LANTERNS</span></div><div><b>'+state.totalCrates+'</b><span>LOOT CHESTS</span></div><div><b>'+state.kills+'</b><span>ENEMIES SLAIN</span></div><div><b>'+state.owned.length+'</b><span>WEAPONS</span></div><div><b>'+playerRank()+'</b><span>PLAYER LEVEL</span></div></div><p class="note">Your adventure is complete. You can continue exploring this island or start a new randomized world from the title screen.</p><div class="panel-actions"><button class="primary" id="finish">Keep exploring <span>→</span></button><button class="secondary" id="victoryTitle">Return to title</button></div>','play','victory');$('finish').onclick=closePanel;$('victoryTitle').onclick=()=>{if(mp){leaveMultiplayer();return}save();$('continue').hidden=false;setMode('title')};
}
function drawAdvancedEnemy(e,time){
 const x=e.x,y=e.y,k=e.stats,b=Math.sin(time*8+e.seed*5)*2,col=e.flash>0?'#fff0c8':k.color;
 shadow(c,x,y,e.kind==='sentinel'?22:14);
 if(e.kind==='stalker'){
  ellipse(c,x,y-9+b,16,10,col);poly(c,[[x-10,y-14+b],[x-18,y-25+b],[x-2,y-17+b]],'#9d674c');poly(c,[[x+2,y-17+b],[x+18,y-25+b],[x+10,y-14+b]],'#9d674c');rect(c,x-7,y-10+b,5,3,'#493638');rect(c,x+2,y-10+b,5,3,'#493638');rect(c,x-11,y-1,7,5,'#423d39');rect(c,x+4,y-1,7,5,'#423d39');
 }else if(e.kind==='venom'){
  ellipse(c,x,y-9+b,17,14,'#496950');ellipse(c,x,y-14+b,13,10,col);poly(c,[[x-8,y-18+b],[x-3,y-31+b],[x+1,y-19+b]],'#9fc676');circle(c,x-5,y-12+b,2,'#203d36');circle(c,x+5,y-12+b,2,'#203d36');ellipse(c,x,y-4+b,8,4,'#b3df82');glow(x,y-4+b,19,'#9bde6d37');
 }else{
  poly(c,[[x-19,y-22],[x-13,y-37],[x+13,y-37],[x+19,y-22],[x+15,y-4],[x-15,y-4]],'#505f76');rect(c,x-12,y-35,24,7,col);rect(c,x-15,y-16,8,17,'#7c8799');rect(c,x+7,y-16,8,17,'#7c8799');poly(c,[[x,y-24],[x+8,y-15],[x,y-6],[x-8,y-15]],col);glow(x,y-15,25,k.color+'44');
 }
 if(e.windup>0){c.strokeStyle='#ffbc85';c.lineWidth=1.5;c.beginPath();c.arc(x,y,k.ranged?20:k.range,0,Math.PI*2);c.stroke()}
 drawEnemyLabel(e,x,y-43,40);
}
function drawEnemyLabel(e,x,y,w){
 if(!e.active&&e.hp===e.maxHp&&dist(player,e)>=270)return;rect(c,x-w/2,y,w,4,'#182729');rect(c,x-w/2+1,y+1,Math.max(0,(w-2)*e.hp/e.maxHp),2,e.stats.color);c.font='9px system-ui';c.fillStyle='#f0e2bc';c.textAlign='center';c.fillText(e.stats.name+' · Lv '+e.stats.level,x,y-5);if(e.windup>0){c.font='bold 12px system-ui';c.fillStyle='#ffdfac';c.fillText('!',x,y-17)}
}
function drawBoss(e,time){
 const x=e.x,y=e.y,k=e.stats,col=e.flash>0?'#fff5dc':k.color,phase=bossPhase(e);
 shadow(c,x,y,36);glow(x,y-35,65,k.color+'40');
 if(e.mode==='seals'){
  // Floating, hooded oracle, with twin orbiting pearls and cascading water robes.
  const bob=Math.sin(time*2.7)*3,by=y+bob;
  ellipse(c,x,by-7,29,8,'#8bd4e75a');poly(c,[[x-9,by-63],[x-24,by-43],[x-38,by+4],[x-15,by-3],[x,by+8],[x+15,by-3],[x+38,by+4],[x+24,by-43],[x+9,by-63]],'#3b627b');
  poly(c,[[x-9,by-60],[x-18,by-39],[x-24,by-3],[x,by-16],[x+24,by-3],[x+18,by-39],[x+9,by-60]],'#78a9c2');
  poly(c,[[x-22,by-54],[x-13,by-82],[x,by-91],[x+13,by-82],[x+22,by-54]],'#b2d8e6');
  poly(c,[[x-13,by-59],[x-8,by-77],[x+8,by-77],[x+13,by-59]],'#2a4d64');rect(c,x-7,by-68,4,3,'#e5ffff');rect(c,x+3,by-68,4,3,'#e5ffff');
  for(let i=0;i<2;i++){const a=time*1.5+i*Math.PI,px=x+Math.cos(a)*42,py=by-35+Math.sin(a)*16;glow(px,py,24,'#81eaf966');circle(c,px,py,9,col);circle(c,px-2,py-2,3,'#e1fbff')}
  poly(c,[[x,by-49],[x+10,by-36],[x,by-23],[x-10,by-36]],col)
 }else{
  if(e.mode==='storm'){
   poly(c,[[x-16,y-64],[x-42,y-28],[x-56,y+10],[x-20,y-5],[x,y+13],[x+20,y-5],[x+56,y+10],[x+42,y-28],[x+16,y-64]],'#813c46');
   for(let i=0;i<5;i++){const dx=(i-2)*19,b=Math.sin(time*7+i)*5;poly(c,[[x+dx-7,y+6],[x+dx,y-18-b],[x+dx+7,y+6]],'#f38c5f')}
  }
  poly(c,[[x-30,y-50],[x-13,y-70],[x+13,y-70],[x+30,y-50],[x+26,y-7],[x-26,y-7]],e.mode==='wards'?'#535c58':'#453b51');
  poly(c,[[x-25,y-45],[x-15,y-62],[x+15,y-62],[x+25,y-45],[x+17,y-18],[x-17,y-18]],col);
  rect(c,x-23,y-47,46,9,'#35424a');rect(c,x-12,y-45,7,4,'#fff3ba');rect(c,x+5,y-45,7,4,'#fff3ba');
  if(e.mode==='wards'){
   poly(c,[[x-22,y-54],[x-27,y-80],[x-10,y-72],[x,y-87],[x+10,y-72],[x+27,y-80],[x+22,y-54]],'#a7a99a');rect(c,x-19,y-61,38,10,'#4e585b');
   rect(c,x-43,y-38,20,29,'#776d60');poly(c,[[x-42,y-39],[x-24,y-39],[x-22,y-19],[x-33,y-6],[x-44,y-19]],'#b9aa89');
   line(c,[{x:x+23,y:y-30},{x:x+57,y:y-77}],'#e8c99a',6);line(c,[{x:x+34,y:y-37},{x:x+48,y:y-27}],'#8c7862',4)
  }else{
   poly(c,[[x-20,y-72],[x-27,y-96],[x-8,y-81],[x,y-103],[x+8,y-81],[x+27,y-96],[x+20,y-72]],col);
   line(c,[{x:x+23,y:y-32},{x:x+52,y:y-72}],'#e9ad83',5);glow(x+52,y-72,28,'#ffb56a66');circle(c,x+52,y-72,7,'#ffedbc')
  }
  rect(c,x-20,y-14,15,16,'#333b43');rect(c,x+5,y-14,15,16,'#333b43');
  poly(c,[[x,y-36],[x+10,y-24],[x,y-12],[x-10,y-24]],'#fff0bc');glow(x,y-24,29,k.color+'66')
 }
 if(e.windup>0&&e.attackType!=='meteor'){const r=e.attackType==='undertow'?72:e.attackType==='slam'?(phase===3?126:108):48;c.strokeStyle='#f18f7e';c.lineWidth=2;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();if(e.attackType==='slam'||e.attackType==='undertow')ellipse(c,x,y,r,r,e.attackType==='undertow'?'#86d5db40':'#e3775926');else if(e.attackType==='volley')line(c,[e,{x:e.targetX,y:e.targetY}],'#e7ac7d85',2);else{for(let i=0;i<8;i++){const a=i*Math.PI/4;line(c,[e,{x:x+Math.cos(a)*68,y:y+Math.sin(a)*68}],'#e7ac7d85',1)}}}
 if(e.shield){const color=e.shield==='storm'?'#ffbf8f':e.shield==='seals'?'#a1f0f7':'#d6c3ff';glow(x,y-38,77,color+'45');c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();c.ellipse(x,y-43,45,63,0,0,Math.PI*2);c.stroke();c.font='bold 11px system-ui';c.textAlign='center';c.fillStyle=color;c.fillText('INVINCIBLE',x,y-114)}
 else drawEnemyLabel(e,x,y-110,68);
}

// Character creation and co-operative play. The host owns the authoritative world.
function showCustomization(from='title'){
 let draft={...character};
 openPanel('Your wayfarer','CHARACTER CREATION','<div class="character-editor"><div class="character-preview"><canvas id="heroPreview" width="100" height="120" aria-label="Character preview"></canvas></div><div class="character-fields"><label>Character name<input id="characterName" maxlength="20" autocomplete="off"></label>'+Object.entries(APPEARANCE).map(([key,options])=>'<label>'+({skin:'Skin tone',coat:'Coat color',hair:'Hair color',style:'Hair / hood',trim:'Trim color'}[key])+'<select id="character-'+key+'">'+options.map(([label,value])=>'<option value="'+value+'">'+label+'</option>').join('')+'</select></label>').join('')+'</div></div><div class="panel-actions"><button class="primary" id="saveCharacter">Save character <span>→</span></button><button class="secondary" id="cancelCharacter">Cancel</button></div>',from,'customize');
 $('characterName').value=draft.name;
 const preview=$('heroPreview').getContext('2d');
 function redraw(){draft=cleanCharacter({...draft,name:$('characterName').value});preview.clearRect(0,0,100,120);preview.save();preview.scale(2.35,2.35);drawHero(preview,0,{x:21,y:44,dir:1,walk:0,moving:false},draft,weapons[0]);preview.restore()}
 $('characterName').oninput=redraw;
 for(const key of Object.keys(APPEARANCE)){$('character-'+key).value=draft[key];$('character-'+key).onchange=()=>{draft[key]=$('character-'+key).value;redraw()}}
 $('saveCharacter').onclick=()=>{character=cleanCharacter({...draft,name:$('characterName').value});try{localStorage.setItem(CHARACTER_SAVE,JSON.stringify(character))}catch{}if(guestActive())sendAction('appearance',character);closePanel();if(hostActive())sendSnapshots(1)};
 $('cancelCharacter').onclick=closePanel;redraw();
}
$('customize').onclick=()=>showCustomization();
$('multiplayer').onclick=()=>showMultiplayer();
$('partyButton').onclick=()=>{if(mode==='play')showParty()};

function showMultiplayer(prefill='',message=''){
 openPanel('Adventure together','MULTIPLAYER','<p>Explore the same randomized world with up to 4 players. The host keeps the session open; each player controls their own wayfarer.</p><div class="panel-actions"><button id="createLobby" class="primary">Create lobby <span>→</span></button></div><div class="lobby-fields"><label for="lobbyCode">Invite code<input id="lobbyCode" maxlength="14" placeholder="Enter lobby code" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button id="joinLobby" class="secondary">Join lobby <span>→</span></button></div><div class="connection-status" id="connectionStatus" role="status"></div><p class="note">Online sessions use a real-time server and are separate from single-player saves. The party shares coins, weapons and XP. Health, potions, skill builds and runes are personal.</p>','title','multiplayer');
 $('lobbyCode').value=prefill;$('connectionStatus').textContent=message;
 $('createLobby').onclick=()=>connectLobby(true,'');
 function join(){const code=window.LanternNet?.normalize($('lobbyCode').value);if(!window.LanternNet?.valid(code)){$('connectionStatus').textContent='Enter the 10-character lobby code.';return}connectLobby(false,code)}
 $('joinLobby').onclick=join;$('lobbyCode').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();join()}};
}
function connectLobby(host,room){
 if(mp)return;
 if(!window.LanternNet){showMultiplayer(room,'Multiplayer could not load. Refresh the page and try again.');return}
 const session={host,room,net:null,started:false,members:new Map(),remote:[],roster:[],self:host?'host':'',ready:false,status:'Connecting…',sendTimer:0,inputTimer:0,lastSeq:-1,seq:0,lastSnapshot:Date.now(),welcomeTimer:null};
 mp=session;
 openPanel(host?'Creating lobby':'Joining lobby','CONNECTING','<p id="connectionStatus" role="status">Connecting to multiplayer server…</p><div class="panel-actions"><button class="secondary" id="cancelConnect">Cancel</button></div>','title','connecting');
 $('cancelConnect').onclick=()=>leaveMultiplayer();
 const current=()=>mp===session;
 const hooks={
  ready:()=>{if(!current())return;session.ready=true;session.room=session.net.room;showLobby()},
  connected:(id,kind)=>{if(!current())return;if(!host){session.transport=kind;session.hostId=id;session.net.send(id,{type:'hello',character,version:PROTOCOL});session.welcomeTimer=setTimeout(()=>{if(current()&&!session.self)leaveMultiplayer('The host did not accept the connection. Please try again.')},14000)}},
  disconnected:id=>{if(!current())return;session.members.delete(id);updateRoster();if(session.started)onlineNotice('A party member left the journey.')},
  error:message=>{if(current())leaveMultiplayer(message)},
  warning:message=>{if(current()){session.status=message;if(mode==='lobby'||mode==='connecting')$('connectionStatus').textContent=message;else toast(message)}},
  message:(id,message)=>{if(current())handleMessage(id,message)}
 };
 session.net=host?window.LanternNet.create(hooks):window.LanternNet.join(room,hooks);
 session.room=session.net.room;
}
function leaveMultiplayer(message=''){
 const previous=mp;if(previous){if(previous.host)previous.net?.broadcast({type:'closed'});clearTimeout(previous.welcomeTimer);previous.net?.close();mp=null}
 $('partyHud').hidden=true;
 // Restore the original single-player world. Co-op cannot overwrite a solo save.
 saved=readSave();load(saved||newState());$('continue').hidden=!saved;setMode('title');
 if(message)showMultiplayer(previous?.room||'',message);
}
function roster(){return mp.host?[{id:'host',character,host:true},...[...mp.members.values()].map(a=>({id:a.id,character:a.character,host:false}))]:mp.roster}
function partyRows(){return roster().map(a=>'<div class="party-member"><span class="swatch" style="background:'+a.character.coat+'"></span><b>'+escapeHtml(a.character.name)+'</b><small>'+(a.host?'HOST':a.id===mp.self?'YOU':'PLAYER')+'</small></div>').join('')}
function updatePartyHud(){if(!mp||!mp.started){$('partyHud').hidden=true;return}$('partyHud').hidden=false;$('partyStatus').textContent=roster().length+'/4 · '+(mp.host?'HOST':'CO-OP')}
function updateRoster(){if(!mp)return;if(mp.host)mp.net?.broadcast({type:'roster',players:roster()});if(mode==='lobby'){$('partyList').innerHTML=partyRows();$('lobbyCount').textContent=roster().length+' / 4 players'}else if(mode==='party'&&$('partyList'))$('partyList').innerHTML=partyRows();updatePartyHud()}
function showLobby(){
 if(!mp)return;
 openPanel('Expedition lobby','MULTIPLAYER','<div class="room-code"><strong>'+escapeHtml(mp.room)+'</strong><button id="copyRoom">Copy code</button></div><p class="connection-status" id="connectionStatus" role="status">'+(mp.host?'Share this code with your friends.':'Connected to the multiplayer server. Waiting for the host to start.')+'</p><div class="eyebrow" id="lobbyCount"></div><div class="party-list" id="partyList"></div><div class="panel-actions">'+(mp.host?'<button class="primary" id="launchParty">Start adventure <span>→</span></button>':'')+'<button class="secondary" id="leaveLobby">Leave lobby</button></div>','title','lobby');
 $('copyRoom').onclick=async()=>{try{await navigator.clipboard.writeText(mp.room);$('connectionStatus').textContent='Invite code copied.'}catch{$('connectionStatus').textContent='Copy the displayed code and send it to your friends.'}};
 $('leaveLobby').onclick=()=>leaveMultiplayer();
 if(mp.host)$('launchParty').onclick=()=>{mp.started=true;start(newState());for(const a of mp.members.values()){a.build=newBuild();a.potions=3}resetPartyForWorld(false);updatePartyHud();sendSnapshots(1)};
 updateRoster();
}
function showParty(){
 if(!mp)return;
 openPanel('Your expedition','CO-OP · '+mp.room,'<p>The world continues while this menu is open. '+(mp.host?'Keep this tab open to host the expedition.':'The host controls island progression.')+'</p><div class="party-list" id="partyList">'+partyRows()+'</div><div class="room-code"><strong>'+escapeHtml(mp.room)+'</strong><button id="copyRoom">Copy code</button></div><p class="note">Friends can join this active expedition with the invite code.</p><div class="panel-actions"><button class="primary" id="resumeParty">Resume adventure <span>→</span></button><button class="secondary" id="customizeParty">Customize character</button><button class="secondary" id="leaveParty">'+(mp.host?'End expedition':'Leave expedition')+'</button></div>','play','party');
 $('resumeParty').onclick=closePanel;$('customizeParty').onclick=()=>showCustomization('play');
 $('leaveParty').onclick=()=>{openPanel(mp.host?'End this expedition?':'Leave this expedition?','MULTIPLAYER','<p>'+(mp.host?'Everyone will be disconnected.':'You will disconnect from the party.')+' Your single-player save will remain untouched. This co-op world is not saved.</p><div class="panel-actions"><button class="primary" id="confirmLeave">Leave expedition</button><button class="secondary" id="keepParty">Keep playing</button></div>','play','party');$('confirmLeave').onclick=()=>leaveMultiplayer();$('keepParty').onclick=showParty};
 $('copyRoom').onclick=async()=>{try{await navigator.clipboard.writeText(mp.room);$('copyRoom').textContent='Copied!'}catch{}};
}
function partySpawn(index){const points=[[24,64],[-24,64],[0,88],[30,88],[-30,88]];for(let i=0;i<points.length;i++){const [x,y]=points[(index+i)%points.length];if(isWalkable(camp.x+x,camp.y+y))return {x:camp.x+x,y:camp.y+y}}return {x:camp.x,y:camp.y+64}}
function createActor(id,appearance){
 return {id,character:cleanCharacter(appearance),...partySpawn(mp?.members.size||0),dir:1,walk:0,moving:false,hp:100+(playerRank()-1)*9,potions:3,build:{...newBuild(),pending:[...state.runeDiscoveries]},equipped:'blade',stamina:100,hurt:0,poison:0,poisonTick:0,cd:0,dash:0,dashAngle:0,aim:0,input:{x:0,y:0,attack:false},lastInput:Date.now(),lastCommand:0,msgCount:0,msgWindow:Date.now()};
}
function resetPartyForWorld(replenish=true){
 let i=0;for(const a of mp.members.values()){Object.assign(a,{...partySpawn(i++),hp:maxHp(a),potions:Math.min(MAX_POTIONS,a.potions+(replenish?2:0)),stamina:100,hurt:1.5,poison:0,dash:0,cd:0,moving:false,input:{x:0,y:0,attack:false}})}
}
function nearbyActor(a,p,r=68){return p&&dist(a,p)<=r}
function actorWeapon(a){return weapons.find(w=>w.id===a.equipped)||weapons[0]}
function damageActor(a,amount){
 if(a===player){damagePlayer(amount);return}
 if(a.hurt>0||a.dash>0||safeAt(a.x,a.y))return;
 amount=damageTaken(amount,a);a.hp=Math.max(0,a.hp-amount);a.hurt=.7;floatText(a.x,a.y-36,'−'+amount,'#ffa69a');
 if(a.hp===0){state.deaths++;Object.assign(a,{hp:maxHp(a),potions:Math.max(a.potions,1),x:camp.x,y:camp.y+64,stamina:100,poison:0,dash:0,hurt:1.5,cd:.3,moving:false});a.input={x:0,y:0,attack:false};mp?.net?.send(a.id,{type:'notice',message:'You fell in the wilds. Your party gear and coins are safe.'})}
}
function poisonActor(a){if(a===player){if(hurtCooldown<=0&&dashTimer<=0){poisonTimer=4;poisonTick=1}}else if(a.hurt<=0&&a.dash<=0){a.poison=4;a.poisonTick=1}}
function remoteAttack(a){
 if(a.cd>0)return;
 const w=actorWeapon(a),damage=damageValue(w,a);let nearest=null,d=Infinity;
 for(const e of enemies){if(e.hp<=0)continue;const dd=dist(a,e);if(dd<d&&dd<=w.range+(e.kind==='boss'?24:w.kind==='bow'?0:5)){nearest=e;d=dd}}
 if(nearest)a.aim=Math.atan2(nearest.y-a.y,nearest.x-a.x);
 a.dir=Math.cos(a.aim)>=0?1:-1;a.cd=attackTime(w,a);
 if(w.kind==='bow'){projectiles.push({x:a.x+Math.cos(a.aim)*13,y:a.y+Math.sin(a.aim)*13,vx:Math.cos(a.aim)*440,vy:Math.sin(a.aim)*440,life:w.range/440,kind:'arrow',damage,color:w.color,pierced:new Set()});return}
 effects.push({kind:w.kind==='spear'?'thrust':'slash',x:a.x,y:a.y-6,angle:a.aim,range:w.range,color:w.color,life:.24,max:.24});
 for(const e of enemies){if(e.hp<=0||dist(a,e)>w.range+(e.kind==='boss'?24:5))continue;const direction=Math.atan2(e.y-a.y,e.x-a.x),delta=Math.atan2(Math.sin(direction-a.aim),Math.cos(direction-a.aim)),arc=w.kind==='axe'?1.48:w.kind==='spear'?.52:1.04;if(Math.abs(delta)<=arc)hitEnemy(e,damage,a.aim)}
}
function updateRemotePlayers(dt){
 let changed=false;
 for(const a of mp.members.values()){
  a.cd=Math.max(0,a.cd-dt);a.hurt=Math.max(0,a.hurt-dt);a.stamina=Math.min(100,a.stamina+28*(1+bonus('stamina',a))*dt);
  if(a.poison>0){a.poison=Math.max(0,a.poison-dt);a.poisonTick-=dt;if(a.poisonTick<=0){a.poisonTick=1;damageActor(a,4)}}
  if(safeAt(a.x,a.y)){a.poison=0;a.hp=Math.min(maxHp(a),a.hp+24*dt)}
  if(Date.now()-a.lastInput>1900)a.input={x:0,y:0,attack:false};
  let dx=a.input.x,dy=a.input.y,speed=145*(1+bonus('speed',a)),n=Math.hypot(dx,dy);
  if(a.dash>0){dx=Math.cos(a.dashAngle);dy=Math.sin(a.dashAngle);n=1;speed=350;a.dash=Math.max(0,a.dash-dt)}
  a.moving=false;
  if(n>.06){const ox=a.x,oy=a.y,nx=a.x+dx*speed*dt,ny=a.y+dy*speed*dt;if(isWalkable(nx,a.y))a.x=nx;if(isWalkable(a.x,ny))a.y=ny;a.moving=dist(a,{x:ox,y:oy})>.01;a.walk+=dt;state.steps+=dist(a,{x:ox,y:oy});if(Math.abs(dx)>.1)a.dir=dx>0?1:-1;a.aim=Math.atan2(dy,dx);if(reveal(a))changed=true}
  if(a.input.attack)remoteAttack(a);
 }
 if(changed)updateHud()
}
function sendAction(action,value){if(guestActive()&&mp.hostId)mp.net.send(mp.hostId,{type:'action',action,value})}
function sendInput(x,y,attack,dt){if(!guestActive())return;
 mp.inputTimer+=dt;const len=Math.hypot(x,y);if(len>1){x/=len;y/=len}
 x=Math.round(x*50)/50;y=Math.round(y*50)/50;attack=!!attack;const key=[x,y,attack].join('/'),active=Math.hypot(x,y)>.06||attack,changed=key!==mp.lastInputKey;
 // Send changes immediately (at most ~6 Hz), then repeat input only as a keepalive.
 const due=mp.lastInputKey===undefined||changed&&(mp.inputTimer>=.14||!active)||mp.inputTimer>=(active?.5:1.1);
 if(due&&mp.net.send(mp.hostId,{type:'input',x,y,attack})!==false){mp.inputTimer=0;mp.lastInputKey=key}
 if(Date.now()-mp.lastSnapshot>25000)leaveMultiplayer('The host is not updating the world. Keep the host tab active and rejoin.')
}
function remoteAction(a,m){
 if(m.action==='attack'){remoteAttack(a);return}
 if(m.action==='dash'){if(a.stamina>=dashCost(a)&&a.dash<=0){a.dashAngle=Math.hypot(a.input.x,a.input.y)>.1?Math.atan2(a.input.y,a.input.x):a.aim;a.stamina-=dashCost(a);a.dash=.24;effects.push({kind:'burst',x:a.x,y:a.y-8,life:.25,max:.25,color:'#cce3ea'})}return}
 // Rate-limit discrete actions; the host checks all costs, range, and ownership.
 const now=Date.now();if(now-a.lastCommand<160&&m.action!=='appearance')return;a.lastCommand=now;
 if(m.action==='appearance'){a.character=cleanCharacter(m.value);updateRoster();return}
 if(m.action==='skill'||m.action==='rune'){changeBuild(a,m.action,m.value);return}
 if(m.action==='potion'){if(a.potions>0&&(a.hp<maxHp(a)||a.poison>0)){addPotions(a,-1);a.hp=Math.min(maxHp(a),a.hp+Math.ceil(maxHp(a)*healFraction(a)));a.poison=0;a.poisonTick=0}return}
 if(m.action==='equip'){
  const w=weapons.find(w=>w.id===m.value);if(!w)return;
  if(!state.owned.includes(w.id)){if(!nearbyActor(a,shop)||w.loot||worldStage<(w.stage||1)||state.coins<w.cost)return;state.coins-=w.cost;state.owned.push(w.id)}a.equipped=w.id;return
 }
 if(m.action==='buyPotion'){if(nearbyActor(a,shop)&&state.coins>=POTION_PRICE&&a.potions<MAX_POTIONS){state.coins-=POTION_PRICE;addPotions(a,1)}return}
 if(m.action==='cleanseSeal'){cleanseSeal(a,m.value);return}
 if(m.action!=='interact')return;
 const p=places.find(p=>(p.id||p.type)===m.value);if(!nearbyActor(a,p))return;
 if(p.type==='relic'&&!state.lit.includes(p.id)){state.lit.push(p.id);state.totalLanterns++;gainXP(25*worldStage);onlineNotice(a.character.name+' awakened '+p.name+'.')}
 else if(p.type==='cache'&&!state.found.includes(p.id)){state.found.push(p.id);state.totalKeepsakes++;gainXP(12);onlineNotice(a.character.name+' discovered '+p.name+'.')}
 else if(p.type==='crate'&&!state.opened.includes(p.id)){state.opened.push(p.id);state.totalCrates++;state.coins+=p.coins;addPotions(a,p.potions);const runeFound=discoverRune(p.rune);gainXP(18*worldStage);if(p.weapon&&!state.owned.includes(p.weapon))state.owned.push(p.weapon);onlineNotice(a.character.name+' opened '+p.name+(runeFound?' · New rune available in Progress!':' · party loot collected.'))}
 else if(p.type==='sanctuary'&&!state.bossActive&&!state.bossDefeated&&state.lit.length===relics.length){activateBoss()}
 updateHud();updateCombatHud()
}
const roundNet=n=>Math.round(n*10)/10;
function actorPacket(a,local=false){return {id:local?'host':a.id,character:local?character:a.character,x:roundNet(a.x),y:roundNet(a.y),dir:a.dir,walk:roundNet(a.walk),moving:a.moving,hp:roundNet(local?state.hp:a.hp),equipped:local?state.equipped:a.equipped,build:local?state.build:a.build,potions:local?state.potions:a.potions,stamina:roundNet(local?stamina:a.stamina),hurt:roundNet(local?hurtCooldown:a.hurt),poison:roundNet(local?poisonTimer:a.poison)}}
function enemyPacket(e){return [roundNet(e.x),roundNet(e.y),roundNet(e.hp),roundNet(e.windup),roundNet(e.flash),e.dir,e.active?1:0,roundNet(e.move),e.phase||0,e.pattern||0,e.attackType||'',roundNet(e.targetX||0),roundNet(e.targetY||0),e.stats.level]}
function encounterPacket(){return boss&&state.bossActive?{body:enemyPacket(boss),partySize:boss.partySize,life:boss.life,shield:boss.shield,seals:boss.seals,zones:boss.zones,stormTime:Math.ceil(boss.stormTime*10)/10,wards:enemies.filter(q=>q.ward).map(q=>({kind:q.kind,slot:q.slot,homeX:q.homeX,homeY:q.homeY,body:enemyPacket(q)}))}:null}
function applyEnemyPacket(e,v){
 if(!Array.isArray(v)||v.length<14)return;
 [e.x,e.y,e.hp,e.windup,e.flash,e.dir,e.active,e.move,e.phase,e.pattern,e.attackType,e.targetX,e.targetY]=v;e.active=!!e.active;
 if(!e.ward&&e.kind!=='boss'&&Number.isInteger(v[13])&&v[13]!==e.stats.level){e.stats=enemyStats(e.kind,e,v[13]);e.maxHp=e.stats.hp}
}
function applyEncounter(packet){
 enemies=enemies.filter(q=>!q.ward&&q.kind!=='boss');boss=null;
 if(!state.bossActive||!packet||!Array.isArray(packet.body))return;
 boss=makeBoss(packet.partySize);boss.life=clamp(Math.floor(packet.life)||1,1,boss.lives);boss.shield=packet.shield===boss.mode?packet.shield:'';boss.seals=Array.isArray(packet.seals)?packet.seals:[];boss.zones=Array.isArray(packet.zones)?packet.zones:[];boss.stormTime=Number.isFinite(packet.stormTime)?packet.stormTime:0;
 applyEnemyPacket(boss,packet.body);enemies.push(boss);
 if(boss.shield==='wards'&&Array.isArray(packet.wards))for(const q of packet.wards.slice(0,8)){if(!enemyKinds[q.kind]||q.kind==='boss'||!Array.isArray(q.body))continue;const ward=makeWard(boss,{x:q.homeX,y:q.homeY},q.kind,q.body[13],q.slot);applyEnemyPacket(ward,q.body);enemies.push(ward)}
}
function snapshot(){
 // Compact enemy tuples use deterministic spawn order; the clients never simulate world authority.
 return {type:'snapshot',seq:++mp.seq,world:{...state,x:player.x,y:player.y},actors:[actorPacket(player,true),...[...mp.members.values()].map(a=>actorPacket(a))],
 enemies:enemies.filter(e=>e.kind!=='boss'&&!e.ward).map(enemyPacket),encounter:encounterPacket(),
 shots:projectiles.map(({pierced,...p})=>p),fx:effects.slice(-35)}
}
function sendSnapshots(dt){if(!hostActive())return;mp.sendTimer+=dt;if(mp.sendTimer<.167)return;mp.sendTimer=0;if(!mp.members.size)return;
 const packet=snapshot(),key=JSON.stringify({...packet,seq:0}),now=Date.now();
 // One snapshot goes to everyone. Idle worlds receive a full heartbeat every 1.5 s.
 if(dt>=1||key!==mp.lastSnapshotKey||now-(mp.lastSnapshotSent||0)>1500){if(mp.net.broadcast(packet)!==false){mp.lastSnapshotKey=key;mp.lastSnapshotSent=now}}
}
function applySnapshot(m){
 if(!mp||mp.host||!Number.isSafeInteger(m.seq)||m.seq<=mp.lastSeq||!validSave(m.world)||!Array.isArray(m.actors)||!Array.isArray(m.enemies))return;
 const mine=m.actors.find(a=>a.id===mp.self);if(!mine||!Number.isFinite(mine.x)||!Number.isFinite(mine.y))return;
 const wasStarted=mp.started,changed=!wasStarted||worldSeed!==m.world.seed||worldStage!==m.world.level,oldWin=wasStarted&&state.win,oldBoss=wasStarted&&state.bossDefeated,oldUi=wasStarted?[state.coins,state.potions,state.equipped,state.owned.length].join('/'):'',oldObjective=wasStarted?[state.lit.length,state.found.length,state.opened.length,state.bossActive,state.bossDefeated,state.win,percent()].join('/'):'';
 mp.started=true;mp.lastSeq=m.seq;mp.lastSnapshot=Date.now();
 if(changed){load({...m.world,x:mine.x,y:mine.y,hp:mine.hp,equipped:mine.equipped,build:mine.build,potions:mine.potions});setMode('play')}
 // Game data comes from the chosen host. Personal appearance is local and separately persisted.
 Object.assign(state,m.world,{x:mine.x,y:mine.y,hp:mine.hp,equipped:mine.equipped,build:cleanBuild(mine.build,Math.min(MAX_RANK,1+Math.floor(Math.sqrt(m.world.xp/45))),m.world.runeDiscoveries||[]),potions:numberOr(mine.potions,3,MAX_POTIONS)});
 if(changed||!Number.isFinite(player.visualX)||dist(player,mine)>160){player.visualX=mine.x;player.visualY=mine.y}Object.assign(player,{x:mine.x,y:mine.y,dir:mine.dir,walk:mine.walk,moving:mine.moving});stamina=mine.stamina;hurtCooldown=mine.hurt;poisonTimer=mine.poison;
 const previous=mp.remote;mp.remote=m.actors.filter(a=>a.id!==mp.self).map(a=>{const before=previous.find(p=>p.id===a.id);return {...a,character:cleanCharacter(a.character),visualX:!changed&&before&&dist(a,before)<160?before.visualX:a.x,visualY:!changed&&before&&dist(a,before)<160?before.visualY:a.y}});
 enemies=enemies.filter(e=>e.kind!=='boss'&&!e.ward);
 m.enemies.forEach((v,i)=>{if(enemies[i])applyEnemyPacket(enemies[i],v)});
 applyEncounter(m.encounter);
 projectiles=Array.isArray(m.shots)?m.shots:[];effects=Array.isArray(m.fx)?m.fx:[];
 const newObjective=[state.lit.length,state.found.length,state.opened.length,state.bossActive,state.bossDefeated,state.win,percent()].join('/');
 if(changed||oldObjective!==newObjective)updateHud();else updateCombatHud();
 const newUi=[state.coins,state.potions,state.equipped,state.owned.length].join('/');
 if(oldUi!==newUi&&(mode==='shop'||mode==='inventory'))renderWeapons(mode==='shop');refreshProgression();
 updatePartyHud();
 if(state.win&&!oldWin)showVictory();
 else if(changed)showChapterIntro();
 else if(!oldBoss&&state.bossDefeated)toast('Guardian defeated! The host can lead the party to the next island.');
}
function smoothActors(dt){const f=1-Math.exp(-dt*20);for(const a of [player,...mp.remote]){if(!Number.isFinite(a.visualX)){a.visualX=a.x;a.visualY=a.y}a.visualX+=(a.x-a.visualX)*f;a.visualY+=(a.y-a.visualY)*f}}
function refreshPartyWeapons(){if(mode!=='shop'&&mode!=='inventory'){mp.shopKey='';return}const key=[mode,state.coins,state.potions,state.equipped,state.owned.length].join('/');if(mp.shopKey!==key){mp.shopKey=key;renderWeapons(mode==='shop')}}
function handleMessage(id,m){
 if(!mp)return;
 if(mp.host){
  if(m.type==='hello'&&!mp.members.has(id)){
   if(m.version!==PROTOCOL){mp.net.send(id,{type:'reject',reason:'Game versions differ. Refresh both game pages and create a new lobby.'});return}
   if(mp.members.size>=3){const net=mp.net;net.send(id,{type:'reject',reason:'This lobby is full (4 players).'});setTimeout(()=>net.drop(id),300);return}
   const a=createActor(id,m.character);mp.members.set(id,a);
   mp.net.send(id,{type:'welcome',version:PROTOCOL,you:id,players:roster()});updateRoster();
   if(mp.started){mp.net.send(id,snapshot());onlineNotice(a.character.name+' joined the expedition.')}
   return
  }
  const a=mp.members.get(id);if(!a||!mp.started)return;
  const now=Date.now();if(now-a.msgWindow>=1000){a.msgWindow=now;a.msgCount=0}if(++a.msgCount>90)return;
  if(m.type==='input'&&Number.isFinite(m.x)&&Number.isFinite(m.y)){const n=Math.max(1,Math.hypot(m.x,m.y));a.input={x:clamp(m.x/n,-1,1),y:clamp(m.y/n,-1,1),attack:m.attack===true};a.lastInput=now}
  else if(m.type==='action')remoteAction(a,m);
 }else{
  if(id!==mp.hostId)return;
  if(m.type==='reject'){leaveMultiplayer(typeof m.reason==='string'?m.reason.slice(0,150):'The lobby is unavailable.');return}
  if(m.type==='closed'){leaveMultiplayer('The host ended the expedition.');return}
  if(m.type==='welcome'&&typeof m.you==='string'){if(m.version!==PROTOCOL){leaveMultiplayer('Game versions differ. Refresh both game pages and create a new lobby.');return}mp.self=m.you;clearTimeout(mp.welcomeTimer);mp.roster=(m.players||[]).slice(0,4).map(a=>({id:a.id,host:!!a.host,character:cleanCharacter(a.character)}));mp.ready=true;showLobby();return}
  if(!mp.self)return;
  if(m.type==='roster'&&Array.isArray(m.players)){mp.roster=m.players.slice(0,4).map(a=>({id:a.id,host:!!a.host,character:cleanCharacter(a.character)}));updateRoster()}
  else if(m.type==='snapshot')applySnapshot(m);
  else if(m.type==='notice'&&typeof m.message==='string')toast(m.message.slice(0,150));
 }
}
window.addEventListener('pagehide',()=>{if(mp){if(mp.host)mp.net?.broadcast({type:'closed'});mp.net?.close()}});

setMode('title');requestAnimationFrame(tick);
})();
