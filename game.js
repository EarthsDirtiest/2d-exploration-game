'use strict';
(() => {
const $=id=>document.getElementById(id);
const canvas=$('world'),c=canvas.getContext('2d',{alpha:false}),mini=$('minimap').getContext('2d');
const TILE=24,COLS=300,ROWS=240,W=COLS*TILE,H=ROWS*TILE,FOG=6,FW=Math.ceil(COLS/FOG),FH=Math.ceil(ROWS/FOG);
const SAVE='lantern-wilds-campaign-v3', PREVIOUS_SAVE='lantern-wilds-campaign-v2', CHARACTER_SAVE='lantern-wilds-character-v1';
const APPEARANCE={
 skin:[['Sand','#ddba91'],['Peach','#f2c8a9'],['Olive','#b78e62'],['Copper','#946342'],['Deep','#684734']],
 coat:[['Moss','#587b7a'],['Crimson','#a45252'],['Ocean','#476d9e'],['Plum','#7964a2'],['Gold','#ae873f'],['Charcoal','#515b61'],['Rose','#bb779a'],['Pine','#476b43']],
 hair:[['Copper','#b06647'],['Chestnut','#6c4735'],['Black','#343439'],['Blonde','#d9b667'],['Silver','#d0d5d5'],['Violet','#82659b']],
 style:[['Short','short'],['Long','long'],['Hood','hood']],
 trim:[['Gold','#e1b870'],['Silver','#c4d5d9'],['Red','#e28d83'],['Green','#a5d19b'],['Blue','#a4c6ec']]
};
function cleanCharacter(value){const a=value&&typeof value==='object'?value:{};const out={name:typeof a.name==='string'?a.name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,20):''};out.name=out.name||'Wayfarer';for(const [key,options] of Object.entries(APPEARANCE))out[key]=options.some(x=>x[1]===a[key])?a[key]:options[0][1];return out}
function readCharacter(){try{return cleanCharacter(JSON.parse(localStorage.getItem(CHARACTER_SAVE)||'null'))}catch{return cleanCharacter(null)}}
let character=readCharacter();
const escapeHtml=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function allActors(){return [player]}
function nearestActor(){return player}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let worldSeed=0,worldStage=1;
const rand=(x,y,n=0)=>{let v=Math.sin(x*127.1+y*311.7+n*74.7+worldSeed*.00173+(worldStage-1)*19.317)*43758.5453;return v-Math.floor(v)};
const point=(x,y)=>({x:x*TILE,y:y*TILE});
const camp={...point(52,41),name:'Wayfarer’s Camp',type:'camp'};
const sanctuary={...point(54,67),name:'The Heart of Veil',type:'sanctuary'};
const shop={x:camp.x-98,y:camp.y+22,name:'The Iron Lantern',type:'shop'};
const fortune={x:camp.x+98,y:camp.y+22,name:'Fortune’s Hollow',type:'fortune'};
const SAFE_RADIUS=175,MAX_POTIONS=5,POTION_PRICE=75,MAX_RANK=30,RUNE_LIMIT=3,PROTOCOL=8;
const ENEMY_CAPS=[5,12,18,23,26,30,30], REGION_COUNT=7, LANTERN_COUNT=6;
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
 {id:'comet',name:'Comet Rune',icon:'✶',color:'#d8c6ff',desc:'+35% stamina recovery',stat:'stamina',value:.35},
 {id:'rootward',name:'Rootward Rune',icon:'❧',color:'#b2d8a2',desc:'+18% defense',stat:'defense',value:.18},
 {id:'riverstep',name:'Riverstep Rune',icon:'≈',color:'#98dbe8',desc:'+18% movement speed',stat:'speed',value:.18},
 {id:'sunheart',name:'Sunheart Rune',icon:'☀',color:'#f9c88b',desc:'+50 max health',stat:'health',value:50}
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
 {name:'Verdant Reach',subtitle:'I · THE ROOTKEEPER',dungeon:'Rootbound Sanctum',lantern:'The Verdant Lantern',color:'#b8d78e',ability:'stonecall',treasure:'dagger',guardian:'The Hollow Warden',bossHp:700,bossDamage:34,bossLives:3,bossMode:'wards',bossReward:350,bossXP:350,bossHint:'Three lives. Defeat the summoned Oathguards whenever its ward shield rises.',story:'The meadows keep the first flame beneath an ancient shrine. The missing keepers left their songs in the stones.',victory:'The Warden returns the stone-song to you. The roots part before the Verdant Lantern.'},
 {name:'Hollowmarsh',subtitle:'II · THE LOST TIDE',dungeon:'Sunken Archive',lantern:'The Tidal Lantern',color:'#8de1e0',ability:'tideweave',treasure:'emberlance',guardian:'The Tidebound Oracle',bossHp:1550,bossDamage:43,bossLives:2,bossMode:'seals',bossReward:850,bossXP:620,bossHint:'Two lives. Between them, cleanse all three tidal seals with Interact while dodging its volleys.',story:'The old ferrymen preserved their city in an archive below the floodwaters. Its lantern still remembers the way.',victory:'The Oracle releases the tide-song. You can now turn the old floodworks and walk the paths beyond.'},
 {name:'Ashlands',subtitle:'III · THE BROKEN OATH',dungeon:'Glassfire Citadel',lantern:'The Ember Lantern',color:'#ffad80',ability:'flameward',treasure:'starbow',guardian:'The Ashen King',bossHp:5200,bossDamage:54,bossLives:1,bossMode:'storm',bossReward:1750,bossXP:1050,bossHint:'At two-thirds and one-third health, survive the 12- and 16-second firestorms inside the arena. Dodge the meteor markers.',story:'The king tried to protect his subjects by keeping every flame. The stolen light turned his palace to glass.',victory:'The King surrenders Flameward. The glassfire road to Sunscar is safe again.'},
 {name:'Sunscar',subtitle:'IV · THE GOLDEN LABYRINTH',dungeon:'Palace of Mirrors',lantern:'The Solar Lantern',color:'#f4cf77',ability:'sunbind',treasure:'dunefang',guardian:'The Gilded Mirage',bossHp:3400,bossDamage:56,bossLives:2,bossMode:'wards',bossStyle:'mirage',bossReward:2200,bossXP:1250,bossHint:'Two lives. Destroy the mirror sentries that anchor its barrier. When the guardian is exposed, dodge the sweeping sand beams and aimed volleys.',story:'The sunken palace holds the light of a thousand false reflections. Only the true sun can open its gate.',victory:'The false king dissolves into sand. Sunbind reveals the hidden road into the ice.'},
 {name:'Frostveil',subtitle:'V · THE FROZEN OATH',dungeon:'Glacier Cathedral',lantern:'The Aurora Lantern',color:'#a9e3fa',ability:'frostsong',treasure:'glacier',guardian:'The Glacier Titan',bossHp:8200,bossDamage:63,bossLives:1,bossMode:'storm',bossStyle:'frost',bossReward:2800,bossXP:1500,bossHint:'At two-thirds and one-third health the titan becomes invincible. Survive its blizzard inside the ring; alternate between safe lanes and dodge falling ice.',story:'A cathedral lies under an eternal glacier. Its frozen bells remember the first winter.',victory:'The titan breaks into a thousand crystals. Frostsong wakes the ancient sap of Elderwood.'},
 {name:'Elderwood',subtitle:'VI · THE ANCIENT HEART',dungeon:'Heartroot Labyrinth',lantern:'The Heartroot Lantern',color:'#c7ef93',ability:'rootlight',treasure:'rootblade',guardian:'The Briar Sovereign',bossHp:5400,bossDamage:70,bossLives:2,bossMode:'seals',bossStyle:'roots',bossReward:3600,bossXP:1800,bossHint:'Two lives. Root anchors protect the sovereign between lives. Cleanse every anchor while dodging thorn lines, seed projectiles and sweeping roots.',story:'The living forest remembers all six keepers. Its sovereign guards the last living root of the dawn.',victory:'The living crown bows. Rootlight opens the mountain path and the final seal.'},
 {name:'Mount Eclipse',subtitle:'VII · THE LAST DAWN',dungeon:'Eclipse Spire',treasure:'dawnedge',color:'#d6c6ff',guardian:'The Eclipse Harbinger',bossHp:12500,bossDamage:76,bossLives:1,bossMode:'eclipse',bossReward:5000,bossXP:2500,bossHint:'The Harbinger hides behind an eclipse shield. Find the glowing brazier and use Flameward with Interact to expose it for 14 seconds. Repeat while evading the sweeping beams and nova attacks.',story:'The six flames have revealed the being that stole the dawn. Carry their light into the spire and break the eclipse.',victory:'Light returns to the whole continent. The forest sings, the rivers shine and the ashen orchards bloom. The keepers’ oath is yours to carry.'}
];
const ABILITIES={resonance:{name:'Resonance',desc:'Ring ancient songstones. Learn it from Keeper Sable in Verdant Reach.'},stonecall:{name:'Stonecall',desc:'Move ancient stone mechanisms and open the causeway to Hollowmarsh.'},tideweave:{name:'Tideweave',desc:'Control waterways and water-powered mirrors. Opens the flooded passage into Ashlands.'},flameward:{name:'Flameward',desc:'Extinguish cursed flames, open the Sunscar gate and kindle eclipse braziers.'},sunbind:{name:'Sunbind',desc:'Align solar dials and open the frozen pass into Frostveil.'},frostsong:{name:'Frostsong',desc:'Awaken frozen bells and restore the passage to Elderwood.'},rootlight:{name:'Rootlight',desc:'Awaken the six mountain seals and open the summit path.'}};
const CENTER=[150,120], WORLD_RX=1.30, WORLD_R=110, MOUNTAIN_R=36;
const ANGLES=[180,120,60,0,-60,-120], RADII=[43,55,67,79,92,105], OFFSETS=[-24,-14,-5,5,14,24];
function polar(r,a){const v=a*Math.PI/180;return [+(CENTER[0]+Math.cos(v)*r*WORLD_RX).toFixed(2),+(CENTER[1]+Math.sin(v)*r).toFixed(2)]}
function polarInfo(tx,ty){const dx=(tx-CENTER[0])/WORLD_RX,dy=ty-CENTER[1];return {r:Math.hypot(dx,dy),a:Math.atan2(dy,dx)*180/Math.PI}}
function regionForAngle(a){return [4,3,2,1,6,5][(Math.round(a/60)+6)%6]}
function nodeAt(stage,row,col){return polar(RADII[row],ANGLES[stage-1]+OFFSETS[col])}
const REGION_LAYOUT=[
 {kinds:['moss','stalker','stone'],camp:nodeAt(1,2,2),portal:nodeAt(1,5,3)},
 {kinds:['wraith','venom','tidecrab'],camp:nodeAt(2,2,2),portal:nodeAt(2,5,3)},
 {kinds:['cinderhound','ashmage','sentinel'],camp:nodeAt(3,2,2),portal:nodeAt(3,5,3)},
 {kinds:['scarab','sandseer','dunestalker'],camp:nodeAt(4,2,2),portal:nodeAt(4,5,3)},
 {kinds:['iceprowler','frostwisp','icegolem'],camp:nodeAt(5,2,2),portal:nodeAt(5,5,3)},
 {kinds:['thornbeast','spore','barkguard'],camp:nodeAt(6,2,2),portal:nodeAt(6,5,3)},
 {kinds:['sentinel','ashmage','frostwisp','barkguard'],camp:polar(25,-120),portal:polar(3,0)}
];
const START_XY=REGION_LAYOUT[0].camp;
const gateDefs=[
 ['stonepass','Stonefall Bridge','stonecall',1,150,79],
 ['tidepass','Drowned Causeway','tideweave',2,90,79],
 ['ashpass','Glassfire Pass','flameward',3,30,79],
 ['sunpass','Sunscar Gate','sunbind',4,-30,79],
 ['frostpass','Aurora Pass','frostsong',5,-90,79],
 ['eclipsepass','Eclipse Gate','rootlight',6,-120,36.5],
 ['rootpass','Old Root Shortcut','rootlight',6,-150,92]
];
const GATES=gateDefs.map(([id,name,ability,stage,angle,r],i)=>{const center=polar(r,angle),from=i===5?nodeAt(6,0,2):i===6?nodeAt(6,4,0):nodeAt(stage,3,0),to=i===5?REGION_LAYOUT[6].camp:i===6?nodeAt(1,4,5):nodeAt(stage+1,3,5);const dx=from[0]-center[0],dy=from[1]-center[1],length=Math.hypot(dx,dy);return {id,name,ability,stage,axis:Math.abs(dx)>Math.abs(dy)?'x':'y',box:[center[0]-3.2,center[1]-3.2,center[0]+3.2,center[1]+3.2],at:[center[0]+dx/length*5.7,center[1]+dy/length*5.7],center,from,to}});

const SONG=['Sun','Leaf','Moon'],SONG_ICONS=['☀','❧','☾'];
const SIDE_QUESTS=[
 {name:'The lost promise',npc:'Woodcarver Neri',reward:220,story:'Find the two carved tokens lost among the meadows.'},
 {name:'Memories of the tide',npc:'Ferryman Ivo',reward:460,story:'Two fragments of the drowned kingdom lie off the roads. Bring their memories back.'},
 {name:'The last orchard',npc:'Gardener Asha',reward:700,story:'Two keepsakes escaped the fires. Search the ash fields for their stories.'},
 {name:'The caravan’s compass',npc:'Trader Samir',reward:950,story:'Find the two broken pieces of my compass in the dunes.'},
 {name:'Songs beneath the ice',npc:'Bellkeeper Eira',reward:1200,story:'Two lost bell fragments are scattered through the glacier trails.'},
 {name:'The memory of seeds',npc:'Botanist Rowan',reward:1500,story:'Find the two ancestral seeds hidden beyond the ancient trees.'}
];
const LANDMARKS=[
 [['Old Windmill','mill'],['Wayfarer’s Grove','tree'],['Westwatch Tower','tower'],['Ruined Orchard','ruin'],['Meadow Fountain','well'],['Three Stone Circle','circle']],
 [['Willow Ferry','well'],['The Drowned Bell','tower'],['Reedwatch','ruin'],['Blackwater Pool','well'],['Lost Jetty','ruin'],['Marsh Stone Circle','circle']],
 [['Ember Chimney','tower'],['Ashen Foundry','ruin'],['Cinder Garden','circle'],['Basalt Obelisk','obelisk'],['The Cooling Basin','well'],['Burnt Watchtower','tower']],
 [['Caravan Rest','well'],['Sun Pillar','obelisk'],['Lost Sandgate','ruin'],['Mirror Obelisk','obelisk'],['The Golden Oasis','well'],['Sunken Columns','circle']],
 [['Iced Watchtower','tower'],['Frozen Bells','ruin'],['Crystal Garden','crystal'],['Glacier Arch','ruin'],['Aurora Pool','well'],['The White Monolith','obelisk']],
 [['Mother Oak','tree'],['Rootweaver Shrine','ruin'],['Forest Crown','circle'],['Hanging Grove','tree'],['Old Keeper’s Tower','tower'],['Mossy Menhir','obelisk']],
 [['Broken Summit Arch','ruin'],['Basalt Needle','obelisk'],['The Dawn Altar','circle']]
];
const LANDMARK_LORE=[
 'These ancient roads once joined all six provinces. The grass remembers the footsteps of the first wayfarers.',
 'The marsh swallowed the old causeways. Look for sunken stone and reed-covered crossings; paths loop back in unexpected ways.',
 'The furnaces have long gone quiet, though the ash still glows. The keepers marked safe routes with basalt stones.',
 'Travelers followed the shadow of these monuments before the eclipse. The sandstone trails twist around hidden courtyards.',
 'The keeper bells once guided caravans through whiteout storms. Frozen pillars now mark the winding paths.',
 'The trees grow around the stones as if guarding them. Follow the ancient roots; some paths circle back through the deep forest.',
 'At this height the six lanterns are only distant pinpricks. The winding mountain route leads to the last guardian.'
];
const PUZZLES={
 'o1':{stage:1,ability:'resonance',kind:'sequence',name:'Forest song',target:[1,0],labels:['Sun','Leaf'],hint:'The keeper’s song: Leaf before Sun.'},
 'd1':{stage:1,ability:'resonance',kind:'sequence',name:'Rootbound melody',target:[1,2,0,2,1],labels:SONG,hint:'Ring five stones in the order of the keeper’s day: the green leaf wakes, the moon rises, the sun shines at the heart of the song, the moon returns, and the leaf sleeps. A wrong tone resets the sequence.'},
 'o2':{stage:2,ability:'stonecall',kind:'clear',name:'Archive counterweights',target:[1,1],labels:['West weight','East weight'],hint:'Use Stonecall on both buried counterweights to raise the archive entrance.'},
 'd2':{stage:2,ability:'stonecall',kind:'linked',name:'Linked pressure stones',target:[1,1,1,1],labels:['West','North','East','South'],links:[[0,1,3],[1,2],[2,3],[3]],hint:'Light all four pressure lamps at the same time. Each stone reverses the lamps linked to it (lit becomes dark, dark becomes lit). Study the connections below and choose your order.'},
 'o3':{stage:3,ability:'tideweave',kind:'sequence',name:'Glassfire sluices',target:[0,2,1],labels:['Inlet','Outlet','Filter'],hint:'Water must enter the basin, pass through the filter, and finally leave through the outlet. Operate all three valves in that order; a wrong valve empties the basin.'},
 'd3':{stage:3,ability:'tideweave',kind:'mirrors',name:'Prism aqueduct',target:[1,0,3,0],labels:['West mirror','Lower east mirror','Upper east mirror','Upper west mirror'],hint:'Guide the light from the southwest well through all four mirrors to the northwest receiver. Interact to rotate a mirror 90° clockwise. Follow the beam and arrows; a correctly aimed mirror sends light to the next mirror or receiver.'},
 'o4':{stage:4,ability:'flameward',kind:'sequence',name:'Sundial procession',target:[0,2,1,3],labels:['Dawn','High sun','Morning','Dusk'],hint:'Touch the dials in the order of the sun: Dawn, Morning, High sun, Dusk. A wrong dial resets the procession.'},
 'd4':{stage:4,ability:'flameward',kind:'balance',name:'The four solar gears',target:[2,0,3,1],labels:['Dawn gear','Zenith gear','Dusk gear','Night gear'],links:[[0,1],[1,2],[2,3],[3]],hint:'Set the gears to 2, 0, 3, 1 respectively. Each turn advances the selected gear and the next linked gear by one (3 wraps to 0). Work from Dawn toward Night.'},
 'o5':{stage:5,ability:'sunbind',kind:'balance',name:'Frozen star compass',target:[1,3,2],labels:['North dial','East dial','West dial'],links:[[0,1],[1,2],[2]],hint:'Align North to 1, East to 3 and West to 2. Turning a dial also advances the linked dial. Work in that order; 3 wraps to 0.'},
 'd5':{stage:5,ability:'sunbind',kind:'linked',name:'Aurora circuit',target:[1,1,1,1,1],labels:['North crystal','East crystal','South crystal','West crystal','Heart crystal'],links:[[0,1,3],[1,2],[2,3,4],[3,4],[4]],hint:'Light all five crystals at once. Each touch toggles the listed linked crystals. Work in the displayed order, lighting only a crystal that is currently dark.'},
 'o6':{stage:6,ability:'frostsong',kind:'sequence',name:'The seasonal wheel',target:[1,3,2,0],labels:['Winter','Spring','Autumn','Summer'],hint:'Awaken the forest in the order of the seasons: Spring, Summer, Autumn, Winter.'},
 'd6':{stage:6,ability:'frostsong',kind:'sequence',name:'Heartroot memory',target:[0,2,1,3,1,2,0],labels:['Seed','Branch','Root','Crown'],hint:'Grow from Seed through Root and Branch to Crown; then retrace Branch, Root, Seed. Touch the seven tones in that order.'},
 'o7':{stage:7,ability:'rootlight',kind:'clear',name:'Mountain wayseals',target:[1,1,1],labels:['Dawn seal','Heart seal','Summit seal'],hint:'Find and awaken all three ancient seals along Mount Eclipse’s winding trails. They can be activated in any order.'},
 'd7':{stage:7,ability:'rootlight',kind:'sequence',name:'Oath of the six flames',target:[0,1,2,3,4,5,4,3,2,1,0],labels:['Verdant','Tidal','Ember','Solar','Aurora','Heartroot'],hint:'Kindle the six lanterns in journey order (Verdant, Tidal, Ember, Solar, Aurora, Heartroot), then reverse back to Verdant without repeating Heartroot. A wrong flame resets the oath.'}
};
const DIRECTION=['↑','→','↓','←'];
const blankPuzzles=()=>Object.fromEntries(Object.entries(PUZZLES).map(([id,p])=>[id,{values:p.kind==='sequence'?[]:p.target.map(()=>0),done:false}]));
function hasAbility(id){return state.abilities.includes(id)}
function hasLantern(stage){return state.lit.includes('lantern-'+stage)}
function progressStage(){let n=1;while(n<=LANTERN_COUNT&&hasLantern(n))n++;return n}
function stageAccessible(stage){return stage===1||stage<=progressStage()&&state.gates.includes(GATES[stage-2].id)}
function regionIndex(x,y){const {r,a}=polarInfo(x/TILE,y/TILE);return r<MOUNTAIN_R?7:regionForAngle(a)}
function stageAt(x,y){return scene==='overworld'?regionIndex(x,y):worldStage}
function currentChapter(){return CHAPTERS[stageAt(player.x,player.y)-1]}
function capAt(at){return ENEMY_CAPS[stageAt(at.homeX??at.x,at.homeY??at.y)-1]}
function sceneName(){return scene==='overworld'?'The Lantern Wilds':chapter().dungeon}

const additionalWeapons=[
 {id:'dagger',name:'Moonfang Daggers',icon:'✧',cost:0,damage:31,range:46,cooldown:.24,desc:'Chest reward. Blazing-fast close strikes.',color:'#a9e3dd',kind:'sword',loot:true},
 {id:'frostblade',name:'Frostforged Edge',icon:'⚔',cost:2800,damage:72,range:65,cooldown:.39,desc:'A precise blade for the drowned kingdom.',color:'#a4ddf2',kind:'sword',stage:2},
 {id:'emberlance',name:'Ember Lance',icon:'➶',cost:0,damage:89,range:112,cooldown:.50,desc:'Chest reward. Pierces enemies at long melee range.',color:'#fac29a',kind:'spear',loot:true},
 {id:'stormaxe',name:'Thundercleaver',icon:'⛏',cost:4700,damage:125,range:80,cooldown:.72,desc:'A devastating wide arc.',color:'#c7b2fa',kind:'axe',stage:2},
 {id:'sunblade',name:'Sunsteel Greatsword',icon:'⚔',cost:7200,damage:142,range:76,cooldown:.44,desc:'The blade of the legendary keepers.',color:'#ffdb83',kind:'sword',stage:3},
 {id:'starbow',name:'Starfall Bow',icon:'➶',cost:0,damage:105,range:270,cooldown:.48,desc:'Chest reward. Piercing celestial arrows.',color:'#c4bfff',kind:'bow',loot:true},
 {id:'dunefang',name:'Dunefang Lance',icon:'➶',cost:0,damage:155,range:119,cooldown:.40,desc:'Mirror Palace chest. Fast sweeping reach.',color:'#efd28f',kind:'spear',loot:true},
 {id:'glacier',name:'Glacial Arc',icon:'➶',cost:0,damage:180,range:295,cooldown:.43,desc:'Glacier Cathedral chest. Piercing frost arrows.',color:'#b8e4ff',kind:'bow',loot:true},
 {id:'rootblade',name:'Heartroot Blade',icon:'⚔',cost:0,damage:245,range:75,cooldown:.35,desc:'Heartroot Labyrinth chest. An ancient living blade.',color:'#bded8d',kind:'sword',loot:true},
 {id:'dawnedge',name:'Dawn’s Edge',icon:'⚔',cost:0,damage:290,range:85,cooldown:.36,desc:'Eclipse Spire chest. Forged from six restored lanterns.',color:'#f2daf9',kind:'sword',loot:true},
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
 tidecrab:{name:'Tideclaw',hp:95,speed:64,damage:18,range:43,aggro:205,windup:.50,recovery:1.10,reward:22,color:'#8ec9d9'},
 cinderhound:{name:'Cinder Hound',hp:79,speed:130,damage:20,range:38,aggro:230,windup:.28,recovery:.88,reward:24,color:'#ed9a76'},
 ashmage:{name:'Ashen Seer',hp:88,speed:58,damage:21,range:160,aggro:240,windup:.8,recovery:1.60,reward:27,color:'#e6abef',ranged:true,spread:true},
 scarab:{name:'Dune Scarab',hp:110,speed:83,damage:22,range:43,aggro:220,windup:.50,recovery:1.10,reward:28,color:'#e6c46f'},
 sandseer:{name:'Sand Seer',hp:95,speed:65,damage:24,range:180,aggro:250,windup:.75,recovery:1.25,reward:29,color:'#f0bf75',ranged:true,spread:true},
 dunestalker:{name:'Dune Stalker',hp:88,speed:143,damage:27,range:39,aggro:230,windup:.27,recovery:.88,reward:30,color:'#f1d09a'},
 iceprowler:{name:'Ice Prowler',hp:112,speed:136,damage:28,range:42,aggro:235,windup:.34,recovery:.92,reward:32,color:'#c0e8fa'},
 frostwisp:{name:'Frost Wisp',hp:85,speed:81,damage:27,range:185,aggro:250,windup:.80,recovery:1.42,reward:34,color:'#96dbfa',ranged:true,spread:true},
 icegolem:{name:'Glacier Golem',hp:170,speed:45,damage:37,range:62,aggro:210,windup:.80,recovery:1.50,reward:38,color:'#9ecde9'},
 thornbeast:{name:'Thorn Beast',hp:136,speed:121,damage:32,range:49,aggro:245,windup:.40,recovery:.88,reward:39,color:'#b9e27e'},
 spore:{name:'Spore Bloom',hp:115,speed:61,damage:29,range:185,aggro:260,windup:.65,recovery:1.30,reward:41,color:'#d0ed94',ranged:true,poison:true,spread:true},
 barkguard:{name:'Ancient Barkguard',hp:185,speed:54,damage:41,range:63,aggro:230,windup:.70,recovery:1.33,reward:44,color:'#a0c78a'},
 boss:{name:'Guardian',hp:280,speed:58,damage:25,range:86,aggro:420,windup:.85,recovery:1.25,reward:100,color:'#e7ba78'}

};
let relics=[],caches=[],crates=[],places=[],routes=[],segs=[],spawnSpec=[],camps=[],gates=[],scene='overworld',walls=[];

function lineDistance(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);}
function roadDistance(x,y){let d=Infinity;for(const [a,b] of roadGrid.get(Math.floor(x/240)+','+Math.floor(y/240))||[])d=Math.min(d,lineDistance(x,y,a,b));return d}
function regionAt(x,y){return scene==='overworld'?CHAPTERS[regionIndex(x,y)-1].name:chapter().dungeon}
const palettes={
'Saltwind Coast':{ground:['#668971','#63856c','#698b73','#6e9076'],tree:['#315e51','#48765d','#689678'],grass:'#98ada0'},
'Hearthwood':{ground:['#50795c','#547d60','#537b5b','#588163'],tree:['#244c40','#386b4d','#598959'],grass:'#87a66e'},
'Frostcap Heights':{ground:['#778e8c','#829a96','#7c9590','#81978e'],tree:['#335a59','#507972','#82a49b'],grass:'#bdd2c4'},
'Amberfall':{ground:['#8c9564','#929b69','#899160','#97a06d'],tree:['#725b3f','#a07c4a','#c2a15c'],grass:'#c5bb7c'},
'Reedlight Marsh':{ground:['#667d76','#6b8279','#6e867c','#70867c'],tree:['#3b5f61','#547c77','#88a69a'],grass:'#a5baa1'},
'Embergrove':{ground:['#897751','#8d7954','#927e56','#8a7958'],tree:['#654e3b','#a26446','#ce8b59'],grass:'#d1a26f'}
};
const SURFACE_PALETTES=[
 {...palettes['Saltwind Coast'],block:'#436a50'},
 {ground:['#496b72','#4c7277','#557a7d','#527478'],tree:['#254951','#3a6772','#60909a'],grass:'#91b5bd',block:'#335c68'},
 {ground:['#766055','#785f55','#80665b','#887066'],tree:['#483e40','#6d4a47','#a96b5c'],grass:'#ba8f71',block:'#502f34'},
 {ground:['#bd9b60','#c4a56b','#bd9c66','#c8ae77'],tree:['#8c6841','#be8f54','#e3c180'],grass:'#e0cb91',block:'#967245'},
 {ground:['#b8d7e2','#c0dce5','#aacdd8','#c7e0e6'],tree:['#4c7085','#829fb1','#d0e9ed'],grass:'#effaff',block:'#718fa5'},
 {...palettes.Hearthwood,block:'#284c3b'},
 {ground:['#65616e','#706978','#5c5966','#74707b'],tree:['#363442','#655f72','#9c91ae'],grass:'#b5a1b7',block:'#332f3e'}
];
const DUNGEON_PALETTES=[
 ['#354a42','#3e5149','#42594d','#394d46'],['#344e5f','#3b5868','#425d6e','#385160'],['#544348','#604a4b','#655052','#58464b'],['#67543a','#705b40','#786345','#6d5740'],['#426377','#4f7183','#567d90','#4a6b80'],['#314e3b','#395943','#426449','#36523f'],['#332f49','#3a3654','#413957','#35324b']
];
function inBox(x,y,b){return x>=b[0]&&y>=b[1]&&x<=b[2]&&y<=b[3]}
function mainland(tx,ty){const {r,a}=polarInfo(tx,ty);return r<WORLD_R+2.2*Math.sin(a*.12)+1.2*Math.sin(a*.29)}
let surfaceMask=null,roadGrid=new Map(),dungeonBoxes=[];
function rawLand(tx,ty){
 if(scene==='overworld'){const x=Math.floor(tx),y=Math.floor(ty);return x>=0&&y>=0&&x<COLS&&y<ROWS&&!!surfaceMask?.[y*COLS+x]}
 return dungeonBoxes.some(b=>inBox(tx,ty,b));
}
function stamp(a,b,r,stage=0){
 const dx=b[0]-a[0],dy=b[1]-a[1],len2=dx*dx+dy*dy;
 for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1])-r-1));y<=Math.min(ROWS-1,Math.ceil(Math.max(a[1],b[1])+r+1));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0])-r-1));x<=Math.min(COLS-1,Math.ceil(Math.max(a[0],b[0])+r+1));x++){
  const tx=x+.5,ty=y+.5,t=len2?clamp(((tx-a[0])*dx+(ty-a[1])*dy)/len2,0,1):0;
  if(Math.hypot(tx-a[0]-dx*t,ty-a[1]-dy*t)>r||!mainland(tx,ty))continue;
  if(stage){const q=polarInfo(tx,ty),ang=Math.abs(((q.a-ANGLES[stage-1]+540)%360)-180);if(stage===7?q.r>34: q.r<39.8||ang>27.5)continue}
  surfaceMask[y*COLS+x]=1;
 }
}
function indexRoads(){roadGrid=new Map();const scale=240;for(const seg of segs){const [a,b]=seg;for(let y=Math.floor((Math.min(a.y,b.y)-80)/scale);y<=Math.floor((Math.max(a.y,b.y)+80)/scale);y++)for(let x=Math.floor((Math.min(a.x,b.x)-80)/scale);x<=Math.floor((Math.max(a.x,b.x)+80)/scale);x++){const key=x+','+y;if(!roadGrid.has(key))roadGrid.set(key,[]);roadGrid.get(key).push(seg)}}}

function gateOpen(g){return g.id==='bossdoor'?!!state.puzzles['d'+worldStage]?.done:state.gates.includes(g.id)}
function adventureBlocked(x,y,ignoreAccess=false){const tx=x/TILE,ty=y/TILE;return (scene==='overworld'&&!ignoreAccess&&!stageAccessible(regionIndex(x,y)))||gates.some(g=>!gateOpen(g)&&inBox(tx,ty,g.box))||walls.some(w=>inBox(tx,ty,w));}

function landAt(x,y){return rawLand(x/TILE,y/TILE)}
// Reuse one bounded terrain texture for the continent and every dungeon; never allocate a giant full-resolution canvas.
const terrain=document.createElement('canvas');terrain.width=COLS*TILE/2;terrain.height=ROWS*TILE/2;const t=terrain.getContext('2d',{alpha:false});let terrainScale=.5,sceneCols=COLS,sceneRows=ROWS;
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
function configureWorld(seed,which){
 worldSeed=Number.isSafeInteger(seed)?seed:1;scene=which==='overworld'?'overworld':/^d[1-7]$/.test(which)?which:'overworld';worldStage=scene==='overworld'?1:Number(scene.slice(1));
 relics=[];caches=[];crates=[];places=[];routes=[];segs=[];spawnSpec=[];camps=[];gates=[];walls=[];
 const add=(id,name,type,xy,extra={})=>{const p={...point(...xy),id,name,type,...extra};places.push(p);return p};
 const road=(...xy)=>routes.push(xy.map(v=>point(...v)));
 function addCamp(stage,xy,shops=true){const p=add('camp-'+stage,CHAPTERS[stage-1].name+' Camp','camp',xy,{stage});camps.push(p);if(shops){add('shop-'+stage,'The Iron Lantern','shop',[xy[0]-4.1,xy[1]+1],{stage});if(stage===1)add('fortune','Fortune’s Hollow','fortune',[xy[0]+4.1,xy[1]+1])}return p}
 function puzzle(id,positions){const def=PUZZLES[id];positions.forEach((xy,i)=>add(id+'-'+i,def.labels[i], 'mechanism',xy,{puzzle:id,index:i,stage:def.stage}));}
 function clue(id,xy){add('clue-'+id,'Keeper’s inscription','clue',xy,{puzzle:id})}
 function crate(stage,i,xy,interior=false,requires=''){
  const rarity=i===0?'epic':i%3===0?'rare':'common';const p=add('crate-'+stage+'-'+i,rarity==='epic'?'Ancient weapon chest':rarity==='rare'?'Rare loot chest':'Supply chest','crate',xy,{stage,rarity,coins:(i===0?90:rarity==='rare'?65:32)*stage+Math.floor(seeded(i,991,stage)*15),potions:rarity==='common'?1:2,weapon:i===0?CHAPTERS[stage-1].treasure:null,rune:stage<=3?runeForCrate(stage,i):null,requires});crates.push(p);return p
 }
 function lootSite(stage,index,anchor){const q=seeded(stage*91+index,22,6),n=seeded(stage*91+index,23,9);return [anchor[0]+(q-.5)*2,anchor[1]+(n-.5)*2]}
 function spawn(stage,coords){const ks=REGION_LAYOUT[stage-1].kinds;coords.forEach((xy,i)=>{const a=lootSite(stage,i+100,xy);spawnSpec.push([a[0],a[1],ks[i%ks.length],stage])})}
 if(scene==='overworld'){
  surfaceMask=new Uint8Array(COLS*ROWS);
  const trail=(a,b,stage,r=2.7)=>{const mid=[(a[0]+b[0])/2+(seeded(a[0],b[0],51)-.5)*3,(a[1]+b[1])/2+(seeded(a[1],b[1],71)-.5)*3];stamp(a,mid,r,stage);stamp(mid,b,r,stage);road(a,mid,b)};
  for(let st=1;st<=6;st++){
   const r=REGION_LAYOUT[st-1],nodes=Array.from({length:36},(_,i)=>nodeAt(st,Math.floor(i/6),i%6)),links=[];
   const connect=(a,b)=>{trail(nodes[a],nodes[b],st);links.push([a,b])};
   // A seeded spanning tree plus selected additional loops: all 36 clearings connect, but never a featureless grid.
   const seen=new Set([14]),stack=[14],edges=[];
   for(let i=0;i<36;i++){if(i%6<5)edges.push([i,i+1]);if(i<30)edges.push([i,i+6])}
   while(stack.length){const a=stack[stack.length-1],ns=edges.filter(e=>e.includes(a)).map(e=>e[0]===a?e[1]:e[0]).filter(n=>!seen.has(n)).sort((u,v)=>seeded(st*100+a,u,87)-seeded(st*100+a,v,87));if(!ns.length){stack.pop();continue}const b=ns[0];seen.add(b);connect(a,b);stack.push(b)}
   const extra=edges.filter(([a,b])=>!links.some(e=>e.includes(a)&&e.includes(b))).sort((a,b)=>seeded(st*100+a[0],a[1],98)-seeded(st*100+b[0],b[1],98)).slice(0,8);
   for(const [a,b] of extra)connect(a,b);
   nodes.forEach((v,i)=>stamp(v,v,i===14?8.2:i===33?7.4:4.9+seeded(st*37,i,92)*1.3,st));
   addCamp(st,r.camp);add('entrance-'+st,CHAPTERS[st-1].dungeon,'entrance',r.portal,{stage:st});
   if(st===1)add('mentor','Keeper Sable','mentor',nodes[8]);
   const q=SIDE_QUESTS[st-1];add('quest-'+st,q.npc,'quest',nodes[25],{stage:st});
   LANDMARKS[st-1].forEach(([name,shape],j)=>add('landmark-'+st+'-'+j,name,'landmark',nodes[[0,6,11,15,20,26][j]],{stage:st,shape,story:LANDMARK_LORE[st-1]}));
   const puzzleNodes=[7,22,31,27,17,3];puzzle('o'+st,puzzleNodes.slice(0,PUZZLES['o'+st].labels.length).map(i=>nodes[i]));clue('o'+st,[r.portal[0]-2,r.portal[1]+2.5]);
   for(const [j,i] of [1,3,5,9,12,18,19,23,29,30,34,35].entries())if(!puzzleNodes.slice(0,PUZZLES['o'+st].labels.length).includes(i))crate(st,[1,3,4,6,7,8,9,10,11,12,13,14][j],lootSite(st,j,nodes[i]));
   [4,28].forEach((i,j)=>add('cache-'+st+'-'+j,CHAPTERS[st-1].name+' keepsake','cache',nodes[i],{stage:st,story:['A message from a keeper: a flame belongs to every traveller.','A small carved token. Its owner promised to return when the lanterns burned.'][j]}));
   add('secret-'+st,['Buried cache','Flooded vault','Cursed reliquary','Lost caravan vault','Glacier vault','Ancient seed vault'][st-1],'secret',nodes[24],{ability:CHAPTERS[st-1].ability,stage:st,coins:280+160*(st-1),rune:['rootward','riverstep','sunheart','dawn','silver','phoenix'][st-1]});
   // One encounter in almost every clearing, plus extra guards around the dungeon.
   spawn(st,nodes.filter((_,i)=>i!==14&&i!==8).map((v,i)=>[v[0]+(seeded(st,i,70)-.5)*4,v[1]+(seeded(st,i,71)-.5)*4]).concat([nodes[31],nodes[32],nodes[34],nodes[35]]));
  }
  // Compact mountain: winding ridge trail and a short side loop to all three seals.
  const mNodes=[REGION_LAYOUT[6].camp,polar(26,-75),polar(23,-22),polar(24,30),polar(26,86),polar(20,135),polar(13,174),polar(14,-125),polar(11,-48),polar(3,0),polar(12,65),polar(9,135)];
  mNodes.forEach((v,i)=>stamp(v,v,i===0?8:4.5,7));for(let i=1;i<10;i++)trail(mNodes[i-1],mNodes[i],7,2.4);trail(mNodes[4],mNodes[10],7,2.5);trail(mNodes[10],mNodes[11],7,2.5);trail(mNodes[11],mNodes[6],7,2.5);
  addCamp(7,mNodes[0],false);add('entrance-7',CHAPTERS[6].dungeon,'entrance',mNodes[9],{stage:7});puzzle('o7',[mNodes[2],mNodes[5],mNodes[8]]);clue('o7',[mNodes[9][0]-2,mNodes[9][1]+2]);crate(7,1,mNodes[3]);crate(7,3,mNodes[10]);crate(7,4,mNodes[7]);LANDMARKS[6].forEach(([name,shape],j)=>add('landmark-7-'+j,name,'landmark',mNodes[[1,4,11][j]],{stage:7,shape,story:LANDMARK_LORE[6]}));spawn(7,mNodes.slice(1,9));
  for(const g of GATES){const p=add(g.id,g.name,'gate',g.at,{...g});gates.push(p);stamp(g.from,g.center,2.0);stamp(g.center,g.to,2.0);stamp(g.at,g.at,2.2);road(g.from,g.center,g.to)}
  Object.assign(camp,camps[0]);Object.assign(shop,places.find(p=>p.id==='shop-1'));Object.assign(fortune,places.find(p=>p.id==='fortune'));Object.assign(sanctuary,point(-100,-100),{name:''});
 }else{
  const st=worldStage,ch=chapter();
  dungeonBoxes=[[53,10,103,46],[54,50,102,98],[74,46,82,50],[14,50,44,74],[44,60,54,67],[18,79,44,99],[30,74,38,79],[44,85,54,91],[112,50,142,74],[102,60,112,67],[112,79,138,99],[122,74,130,79],[102,85,112,91]];
  const p=addCamp(st,[78,89],false);Object.assign(camp,p);Object.assign(sanctuary,add('guardian',ch.guardian,'sanctuary',[78,29],{stage:st}));
  add('exit','Return to '+ch.name,'exit',[78,95],{stage:st});
  if(st<=LANTERN_COUNT){const p=add('lantern-'+st,ch.lantern,'relic',[78,16],{region:ch.name,stage:st,color:ch.color,story:ch.victory});relics.push(p)}
  gates.push({id:'bossdoor',box:[74,46,82,50],axis:'y',name:'Sealed guardian door'});add('boss-door','Guardian door','door',[78,52],{puzzle:'d'+st});
  const wingPositions=[[28,57],[128,57],[30,88],[125,89],[64,59],[94,59]],positions=st===3?[[63,69],[93,69],[93,56],[63,56]]:st===7?[[65,62],[67,78],[78,60],[91,62],[89,78],[78,68]]:wingPositions.slice(0,PUZZLES['d'+st].labels.length);
  puzzle('d'+st,positions);clue('d'+st,[78,76]);
  if(st===1){walls.push([69,55,72,72],[84,55,87,72],[21,64,29,68],[118,64,125,68])}
  if(st===2){walls.push([54,72,67,74],[89,72,102,74],[33,55,38,60],[116,83,120,95])}
  if(st===3){walls.push([72,58,83,67],[20,59,25,70],[128,81,133,91])}
  if(st===4){walls.push([70,56,74,70],[82,56,86,70],[23,62,28,69],[130,65,136,68])}
  if(st===5){walls.push([68,58,71,70],[86,69,91,76],[19,65,26,68],[128,82,133,86])}
  if(st===6){walls.push([71,59,75,73],[83,59,87,73],[23,56,26,65],[132,59,136,70])}
  if(st===7){walls.push([54,70,65,73],[91,70,102,73],[18,55,24,64],[133,54,139,64])}
  // Side chambers differ by keeper era; alternate inner pillars leave several routes through the wings.
  if(st%2===0){walls.push([35,62,38,69],[119,53,122,59],[35,80,38,84],[129,92,133,96])}
  else {walls.push([18,62,21,66],[133,65,137,69],[23,81,27,84],[118,83,121,88])}
  road([78,95],[78,76],[78,58],[78,48],[78,29],[78,16]);road([28,57],[35,63],[49,63],[64,63],[78,76],[94,63],[107,63],[127,63],[128,57]);road([28,57],[34,68],[34,76],[34,88],[49,88],[78,89],[107,88],[126,88],[126,76],[126,64]);road([30,88],[34,88],[125,89]);
  crate(st,0,[68,80],true);crate(st,2,[92,78],true);crate(st,5,[61,54],true);crate(st,15,[20,94],true);crate(st,16,[135,94],true);
  spawn(st,[[59,80],[98,83],[61,72],[96,71],[64,57],[93,55],[68,54],[88,54],[20,57],[39,55],[22,70],[39,70],[24,84],[39,95],[119,53],[136,61],[117,70],[137,71],[118,93],[135,82]]);
 }

 segs=routes.flatMap(r=>r.slice(1).map((b,i)=>[r[i],b]));indexRoads();objects.length=0;blockers.length=0;blockerGrid.clear();makeWorld();
 for(const o of blockers){const key=Math.floor(o.x/64)+','+Math.floor(o.y/64);if(!blockerGrid.has(key))blockerGrid.set(key,[]);blockerGrid.get(key).push(o)}
 landCells.length=0;for(let y=0;y<FH;y++)for(let x=0;x<FW;x++)if(landAt((x+.5)*FOG*TILE,(y+.5)*FOG*TILE))landCells.push(y*FW+x);
}

function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function circle(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function poly(ctx,pts,color){ctx.fillStyle=color;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
function line(ctx,pts,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}
function makeWorld(){
 sceneCols=scene==='overworld'?COLS:156;sceneRows=scene==='overworld'?ROWS:110;terrainScale=scene==='overworld'?.5:.90;
 t.setTransform(terrainScale,0,0,terrainScale,0,0);
 for(let y=0;y<sceneRows;y++)for(let x=0;x<sceneCols;x++){
  const px=x*TILE,py=y*TILE,wx=px+12,wy=py+12,n=rand(x,y),reg=regionAt(wx,wy),pal=worldPalette(reg),land=rawLand(x+.5,y+.5);
  const inland=scene==='overworld'&&mainland(x+.5,y+.5);
  const edge=land&&(!rawLand(x-.5,y+.5)||!rawLand(x+1.5,y+.5)||!rawLand(x+.5,y-.5)||!rawLand(x+.5,y+1.5));
  const style=scene==='overworld'?stageAt(wx,wy):worldStage,soil=pal.ground[Math.floor(n*4)],ground=scene!=='overworld'?(land?soil:'#101b25'):land?soil:inland?pal.block:'#285267';
  rect(t,px,py,TILE,TILE,ground);rect(bm,x*3,y*3,3,3,ground);
  if(scene!=='overworld'){if(land){rect(t,px,py,TILE,1,'#172a3438');rect(t,px,py,1,TILE,'#172a3438');if(edge){rect(t,px+2,py+2,20,20,'#162a3244');rect(t,px+2,py+2,20,3,pal.tree[1])}if(n>.92){rect(t,px+5,py+5,4,2,pal.grass);if(worldStage>=4)poly(t,[[px+12,py+4],[px+19,py+12],[px+12,py+20],[px+5,py+12]],pal.tree[1])}if(x%8===0&&y%8===0){poly(t,[[px+12,py+3],[px+21,py+12],[px+12,py+21],[px+3,py+12]],pal.tree[1]);circle(t,px+12,py+12,3,CHAPTERS[worldStage-1].color)}}continue}
  if(!land){
   if(inland){
    if(style===2){if(n<.65){rect(t,px+3,py+10,15,2,'#729ca0');rect(t,px+9,py+18,11,1,'#365a67')}}
    else if(style===1||style===6){if(n<.78){ellipse(t,wx,wy+5,14,11,pal.tree[0]);ellipse(t,wx-3,wy-3,12,12,pal.tree[1]);ellipse(t,wx+2,wy-5,8,8,pal.tree[2])}}
    else if(style===3){if(n<.22){line(t,[{x:px+1,y:py+15},{x:px+9,y:py+6},{x:px+20,y:py+14}], '#e6753c',3)}else if(n>.62)poly(t,[[px,py+24],[px+10,py+3],[px+24,py+24]],'#493c3f')}
    else {const dx=rand(x,y,7)*7-3;poly(t,[[px-2,py+23],[px+11+dx,py+2],[px+26,py+23]],pal.tree[0]);poly(t,[[px+1,py+21],[px+11+dx,py+2],[px+13,py+20]],pal.tree[1]);if(style===5)rect(t,px+8+dx,py+4,6,3,'#ecf9ff')}
   }else if(n<.22){rect(t,px+3,py+7,10,1,'#93b7b344');rect(t,px+9,py+10,5,1,'#93b7b32a')}
   continue;
  }

  if(edge){if(n>.6){rect(t,px+4,py+12,3,2,'#dcd0a2');rect(t,px+9,py+17,2,2,'#777e67')}continue}
  const rd=roadDistance(wx,wy);
  if(n<.53){const gx=px+3+Math.floor(rand(x,y,2)*16),gy=py+4+Math.floor(rand(x,y,3)*16);rect(t,gx,gy,2,4,pal.grass);rect(t,gx-2,gy+2,2,2,pal.grass);rect(t,gx+3,gy+1,1,3,pal.grass)}
  if(n>.7){rect(t,px+5,py+5,2,1,'#e1dd9e87');rect(t,px+15,py+17,3,2,'#293f2936')}
  if(scene==='overworld'&&rd>42&&!places.some(p=>Math.abs(p.x-wx)<85&&Math.abs(p.y-wy)<85)&&camps.every(p=>dist({x:wx,y:wy},p)>SAFE_RADIUS+12)&&dist({x:wx,y:wy},sanctuary)>175&&GATES.every(g=>!inBox(wx/TILE,wy/TILE,[g.box[0]-2,g.box[1]-2,g.box[2]+2,g.box[3]+2]))){
   const woodland=style===2?.07:style===3||style===4||style===7?.025:style===5?.06:style===6?.18:.12;
   if(n<woodland){const obj={x:wx+Math.floor(rand(x,y,6)*12-6),y:wy+Math.floor(rand(x,y,7)*12-6),type:style===5?'pine':'tree',pal,seed:rand(x,y,8),size:Math.floor(10+rand(x,y,9)*8)};objects.push(obj);blockers.push({x:obj.x,y:obj.y,r:7});}
   else if(n>.945){const obj={x:wx,y:wy,type:'rock',size:5+Math.floor(rand(x,y,11)*7),seed:n};objects.push(obj);blockers.push({x:obj.x,y:obj.y,r:obj.size*.65});}
   else if(n>.87){objects.push({x:wx,y:wy,type:style===2?'reeds':style===3||style===5||style===7?'crystal':'flowers',seed:n,pal});}
  }
 }
 if(scene==='overworld')for(const p of camps){ellipse(t,p.x,p.y+22,148,103,'#a7a47d44');ellipse(t,p.x,p.y+25,118,78,'#b5aa8655');ellipse(t,p.x,p.y+25,84,54,'#b5aa8633');}
 for(const r of routes){line(t,r,'#3b5c4868',38);line(t,r,'#ad9c718d',31);line(t,r,'#c0ab7c',21);line(t,r,'#cdb78b',9);line(bm,r.map(p=>({x:p.x/TILE*3,y:p.y/TILE*3})),'#beb28a',1)}
 for(let i=0;i<2800;i++){const x=Math.floor(rand(i,72)*sceneCols*TILE),y=Math.floor(rand(i,21)*sceneRows*TILE),rd=roadDistance(x,y);if(rd<11&&landAt(x,y)){rect(t,x,y,2+Math.floor(rand(i,5)*3),1,'#81795770')}}
 if(scene!=='overworld'){ellipse(t,sanctuary.x,sanctuary.y,160,144,'#4d62615c');ellipse(t,sanctuary.x,sanctuary.y,143,128,'#85958b70');ellipse(t,sanctuary.x,sanctuary.y,125,110,'#667e735b');
 for(let i=0;i<16;i++){const a=i/16*2*Math.PI;const x=sanctuary.x+Math.cos(a)*144,y=sanctuary.y+Math.sin(a)*129;rect(t,x-5,y-3,10,6,'#a9b5a0');}
 }
 for(const p of [...camps,...places.filter(p=>['shop','fortune','relic','sanctuary','entrance','mechanism','mentor'].includes(p.type))]){
  ellipse(t,p.x,p.y+5,p.type==='sanctuary'?56:45,30,'#263f3e43');ellipse(t,p.x,p.y+4,p.type==='sanctuary'?48:39,25,'#a5a58b');
  ellipse(t,p.x,p.y+4,p.type==='sanctuary'?43:34,21,'#8e977e');
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,rx=p.type==='sanctuary'?47:38;rect(t,p.x+Math.cos(a)*rx-3,p.y+4+Math.sin(a)*24-2,5,3,'#c3c0a3')}
 }
 if(scene!=='overworld')for(const [x0,y0,x1,y1] of walls){const x=x0*TILE,y=y0*TILE,w=(x1-x0)*TILE,h=(y1-y0)*TILE;rect(t,x,y,w,h,'#23343e');rect(t,x+3,y+3,w-6,h-6,'#647177');for(let j=y+8;j<y+h;j+=18)rect(t,x+3,j,w-6,2,'#334850');rect(t,x,y,w,4,'#a6afa7');rect(bm,x0*3,y0*3,(x1-x0)*3,(y1-y0)*3,'#1c313d')}
}
let saved=null;
function validSave(x){return x&&x.v===3&&Number.isFinite(x.x)&&Number.isFinite(x.y)&&x.x>=0&&x.y>=0&&x.x<W&&x.y<H&&Number.isSafeInteger(x.seed)&&Array.isArray(x.lit)&&Array.isArray(x.abilities)&&x.puzzles&&typeof x.puzzles==='object'}
function readSave(){try{const x=JSON.parse(localStorage.getItem(SAVE)||'null');if(validSave(x))return x;
 const prior=JSON.parse(localStorage.getItem(PREVIOUS_SAVE)||'null');if(prior?.v!==2||!Array.isArray(prior.lit)||!Number.isSafeInteger(prior.seed))return null;
 const completed=prior.lit.filter(id=>/^lantern-[1-3]$/.test(id)),stage=Math.min(3,completed.length+1),xy=REGION_LAYOUT[stage-1].camp;
 return {...prior,v:3,scene:'overworld',level:1,x:xy[0]*TILE,y:xy[1]*TILE+64,lit:completed,defeated:(prior.defeated||[]).filter(n=>n<4),puzzles:Object.fromEntries(Object.entries(prior.puzzles||{}).filter(([id])=>/^[od][1-3]$/.test(id))),gates:(prior.gates||[]).filter(id=>id==='stonepass'||id==='tidepass'),fogs:{},fog:[],sceneDrops:{},drops:[],bossActive:false,bossDefeated:false,win:false,visitedCamps:(prior.visitedCamps||[]).filter(n=>n<4),expandedMigration:true};}catch{return null}}
saved=readSave();
let saveFailed=false,state,player,cam,mode='title',last=performance.now(),elapsed=0,toastTimer=0,nearby=null,dirty=false,saveTimer=0,lastMini=0;
let enemies=[],projectiles=[],effects=[],attackHeld=false,attackCooldown=0,attackFlash=0,aimAngle=0,hurtCooldown=0,lastCombatHud='',dashTimer=0,dashAngle=0,stamina=100,poisonTimer=0,poisonTick=0,boss=null;
let ww=innerWidth,hh=innerHeight,zoom=1,dpr=1;
function newState(){return {v:3,puzzleRevision:2,seed:newSeed(),scene:'overworld',level:1,x:START_XY[0]*TILE,y:START_XY[1]*TILE+64,lit:[],found:[],opened:[],fog:Array(FW*FH).fill(0),fogs:{},win:false,steps:0,playSeconds:0,coins:0,hp:100,owned:['blade'],equipped:'blade',drops:[],sceneDrops:{},visitedCamps:[1],completedQuests:[],landmarks:[],kills:0,xp:0,potions:3,build:newBuild(),runeDiscoveries:[],bossActive:false,bossDefeated:false,defeated:[],abilities:[],puzzles:blankPuzzles(),gates:[],history:[],totalCrates:0,totalLanterns:0,totalKeepsakes:0,deaths:0}}
function numberOr(v,fallback=0,max=99999999){return Number.isSafeInteger(v)&&v>=0?Math.min(v,max):fallback}
function playerRank(){return Math.min(MAX_RANK,1+Math.floor(Math.sqrt(state.xp/45)))}
function maxHp(a){return 100+(playerRank()-1)*9+bonus('health',a)}
function damageValue(w,a){return Math.round(w.damage*(1+(playerRank()-1)*.045)*(1+bonus('damage',a)))}
function gainXP(amount){const old=playerRank();state.xp=Math.max(state.xp,Math.min(45*(MAX_RANK-1)**2,state.xp+Math.max(0,Math.floor(amount))));if(playerRank()>old){state.hp=Math.min(maxHp(),state.hp+22);for(const e of enemies)if(e.kind!=='boss'&&!e.ward&&e.hp===e.maxHp&&!e.active&&dist(player,e)>200)rescaleEnemy(e);toast('Level '+playerRank()+' · skill points available!');}dirty=true}
function enemyXP(e){const rank=playerRank(),gap=rank-e.stats.level,cap=capAt(e);if(e.kind==='boss')return e.stats.xp;if(rank>cap)return Math.max(1,Math.floor(e.stats.xp*(rank===cap+1?.04:.01)));return Math.max(1,Math.floor(e.stats.xp*(gap>=4?.035:gap===3?.07:gap===2?.18:1)))}
const LEGACY_PUZZLES={d1:[1,2,0],d2:[1,1,1],o3:[0,1],d3:[1,0,3]};
function cleanPuzzles(raw,revision){const result=blankPuzzles();for(const [id,p] of Object.entries(PUZZLES)){const old=raw?.[id];if(!old||!Array.isArray(old.values))continue;if(revision!==2&&LEGACY_PUZZLES[id]){const target=LEGACY_PUZZLES[id];if(old.values.length===target.length&&old.values.every((n,i)=>n===target[i]))result[id]={values:p.target.slice(),done:true};continue}const max=['mirrors','balance'].includes(p.kind)?3:1;const values=p.kind==='sequence'?old.values.slice(0,p.target.length).map(n=>numberOr(n,0,p.labels.length-1)):p.target.map((_,i)=>numberOr(old.values[i],0,max));const matches=values.length===p.target.length&&values.every((n,i)=>n===p.target[i]);result[id]={values,done:matches}}return result}
function load(s){
 const src=validSave(s)?s:newState(),base=newState(),ids=(a,allowed)=>Array.isArray(a)?[...new Set(a.filter(x=>allowed.includes(x)))]:[];
 state={...base,...src,lit:ids(src.lit,Array.from({length:6},(_,i)=>'lantern-'+(i+1))),abilities:ids(src.abilities,Object.keys(ABILITIES)),gates:ids(src.gates,GATES.map(g=>g.id)),defeated:ids(src.defeated,[1,2,3,4,5,6,7]),puzzleRevision:2,puzzles:cleanPuzzles(src.puzzles,src.puzzleRevision),fogs:src.fogs&&typeof src.fogs==='object'?{...src.fogs}:{},sceneDrops:src.sceneDrops&&typeof src.sceneDrops==='object'?{...src.sceneDrops}:{}};
 // A new campaign has a separate save slot. Legacy island saves are untouched.
 state.lit=state.lit.filter(id=>state.defeated.includes(Number(id.slice(-1))));state.abilities=state.abilities.filter(id=>id==='resonance'||state.defeated.some(n=>CHAPTERS[n-1].ability===id));state.gates=state.gates.filter(id=>{const g=GATES.find(g=>g.id===id);return hasLantern(g.stage)&&hasAbility(g.ability)});
 state.coins=numberOr(src.coins);state.xp=numberOr(src.xp,0,45*(MAX_RANK-1)**2);state.kills=numberOr(src.kills);state.potions=numberOr(src.potions,3,MAX_POTIONS);state.deaths=numberOr(src.deaths);state.steps=Number.isFinite(src.steps)?Math.max(0,src.steps):0;state.playSeconds=Number.isFinite(src.playSeconds)?Math.max(0,src.playSeconds):0;
 state.visitedCamps=ids(src.visitedCamps,[1,2,3,4,5,6,7]);if(!state.visitedCamps.includes(1))state.visitedCamps.unshift(1);state.completedQuests=ids(src.completedQuests,[1,2,3,4,5,6]);state.landmarks=Array.isArray(src.landmarks)?[...new Set(src.landmarks.filter(id=>typeof id==='string'&&/^landmark-[1-7]-[0-5]$/.test(id)))]:[];
 state.opened=Array.isArray(src.opened)?[...new Set(src.opened.filter(x=>typeof x==='string'&&/^(crate-[1-7]-(?:[0-9]|1[0-6])|secret-[1-6])$/.test(x)))]:[];state.found=Array.isArray(src.found)?[...new Set(src.found.filter(x=>typeof x==='string'&&/^cache-[1-6]-[01]$/.test(x)))]:[];
 state.runeDiscoveries=ids(src.runeDiscoveries,RUNES.map(r=>r.id));state.build=cleanBuild(src.build,playerRank(),state.runeDiscoveries);state.owned=[...new Set(['blade',...ids(src.owned,weapons.map(w=>w.id))])];state.equipped=state.owned.includes(src.equipped)?src.equipped:'blade';state.hp=Number.isFinite(src.hp)?clamp(src.hp,1,maxHp()):maxHp();state.totalLanterns=state.lit.length;state.totalCrates=state.opened.length;state.totalKeepsakes=state.found.length;state.history=state.defeated.map(level=>({level}));state.win=state.defeated.includes(7)&&state.lit.length===6;
 let target=/^d[1-7]$/.test(src.scene)?src.scene:'overworld';if(target!=='overworld'&&!canEnter(Number(target.slice(1))))target='overworld';
 const pos=target===src.scene?{x:src.x,y:src.y}:point(...START_XY);enterScene(target,pos,false);if(src.bossActive&&scene!=='overworld'&&!state.bossDefeated&&state.puzzles['d'+worldStage].done){state.bossActive=true;spawnBoss();if(boss.mode==='eclipse')raiseEclipse(boss);updateHud()}
}
function save(){if(!state||mode==='title'||!player)return;state.x=player.x;state.y=player.y;state.scene=scene;state.fogs[scene]=state.fog;state.sceneDrops[scene]=state.drops;try{localStorage.setItem(SAVE,JSON.stringify(state));saved=state;dirty=false;saveFailed=false}catch{if(!saveFailed){saveFailed=true;toast('Save unavailable on this device. Your current session is still playable.')}}}
function enterScene(target,pos,persist=true){
 if(persist&&player){state.fogs[scene]=state.fog;state.sceneDrops[scene]=state.drops;}
 configureWorld(state.seed,target);state.scene=scene;state.level=worldStage;state.bossActive=false;state.bossDefeated=scene!=='overworld'&&state.defeated.includes(worldStage);
 const f=state.fogs[scene];state.fog=Array.isArray(f)&&f.length===FW*FH?f.map(v=>v?1:0):Array(FW*FH).fill(0);
 const drops=state.sceneDrops[scene];state.drops=Array.isArray(drops)?drops.filter(d=>d&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&landAt(d.x,d.y)&&Number.isSafeInteger(d.amount)&&d.amount>0&&d.amount<=1000):[];
 const fallback=scene==='overworld'?{x:START_XY[0]*TILE,y:START_XY[1]*TILE+64}:{x:camp.x,y:camp.y-64},at=pos&&isWalkable(pos.x,pos.y)&&(scene!=='overworld'||stageAccessible(regionIndex(pos.x,pos.y)))?pos:fallback;
 player={...at,dir:1,walk:0,moving:false};cam={x:player.x,y:player.y};enemies=makeEnemies();projectiles=[];effects=[];boss=null;attackCooldown=0;attackFlash=0;hurtCooldown=1.5;aimAngle=0;dashTimer=0;stamina=100;poisonTimer=0;poisonTick=0;lastCombatHud='';reveal();updateHud();updateCombatHud();if(persist){setMode('play');save()}
}
function canEnter(stage){return stage>=1&&stage<=REGION_COUNT&&stageAccessible(stage)&&!!state.puzzles['o'+stage]?.done&&(stage!==7||state.lit.length===6&&hasAbility('rootlight'))}
function travelDungeon(stage){if(scene!=='overworld'||!canEnter(stage))return false;enterScene('d'+stage,{x:78*TILE,y:92*TILE});toast(CHAPTERS[stage-1].dungeon+' · Read the keeper’s inscription.');return true}
function exitDungeon(){if(scene==='overworld')return false;const stage=worldStage,r=REGION_LAYOUT[stage-1];enterScene('overworld',{x:r.portal[0]*TILE,y:r.portal[1]*TILE+45});toast(CHAPTERS[stage-1].name+' · Back on the surface');return true}

function resize(){ww=canvas.clientWidth||innerWidth;hh=canvas.clientHeight||innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(ww*dpr);canvas.height=Math.round(hh*dpr);zoom=ww<680?1.20:Math.min(1.85,Math.max(1.25,ww/860));c.imageSmoothingEnabled=false}
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);document.addEventListener('fullscreenchange',resize);resize();
load(saved||newState());
$('continue').hidden=!saved;try{$('legacyNotice').hidden=!!saved||!localStorage.getItem('lantern-wilds-v1')}catch{}
function setMode(m){mode=m;clearPadActions();keys.clear();attackHeld=false;resetStick();$('hud').hidden=m==='title'||m!=='play'&&returnMode==='title';$('overlay').hidden=m==='play';$('titlePanel').hidden=m!=='title';$('panel').hidden=m==='title'||m==='play';if(m!=='play')$('near').hidden=true}
function start(s){$('legacyNotice').hidden=true;load(s);setMode('play');save();if(state.win){showVictory()}else if(!state.introSeen){state.introSeen=true;save();showChapterIntro()}else if(state.expandedMigration){state.expandedMigration=false;save();toast('World expanded! Your first three lanterns and gear are preserved. Open the Journal for your next objective.')}else toast(sceneName()+' · '+objectiveText());}
$('start').onclick=()=>{if(saved){openPanel('Start a new journey?','A NEW BEGINNING','<p>Your current journey will be replaced only if you confirm.</p><div class="panel-actions"><button class="primary" id="confirmNew">Start new journey <span>→</span></button><button class="secondary" id="cancelNew">Keep current journey</button></div>','title');$('confirmNew').onclick=()=>start(newState());$('cancelNew').onclick=()=>setMode('title');}else start(newState())};
$('continue').onclick=()=>start(saved);


function percent(){return Math.min(100,Math.round(100*landCells.filter(i=>state.fog[i]).length/Math.max(1,landCells.length)))}
function reveal(actor=player){let changed=false;const fx=actor.x/(TILE*FOG),fy=actor.y/(TILE*FOG);for(let y=Math.max(0,Math.floor(fy)-2);y<Math.min(FH,Math.floor(fy)+3);y++)for(let x=Math.max(0,Math.floor(fx)-2);x<Math.min(FW,Math.floor(fx)+3);x++){if(Math.hypot(x+.5-fx,y+.5-fy)<1.48&&!state.fog[y*FW+x]){state.fog[y*FW+x]=1;changed=true}}if(changed)dirty=true;return changed}
function objectiveText(){
 if(state.win)return 'The dawn is restored. Explore freely.';
 if(scene!=='overworld'){if(state.bossActive)return 'Defeat '+chapter().guardian+'.';if(state.bossDefeated)return worldStage===7?'The dawn is restored.':hasLantern(worldStage)?'Return to the surface.':'Light '+chapter().lantern+' beyond the guardian.';return state.puzzles['d'+worldStage].done?'Enter the guardian chamber.':'Solve '+PUZZLES['d'+worldStage].name+'. Read the inscription.';}
 const stage=progressStage();if(!hasAbility('resonance'))return 'Find Keeper Sable to learn Resonance.';
 if(stage>1&&!state.gates.includes(GATES[stage-2].id))return 'Open '+GATES[stage-2].name+' with '+ABILITIES[GATES[stage-2].ability].name+'.';
 if(!state.puzzles['o'+stage].done)return 'Solve '+PUZZLES['o'+stage].name+' to open '+CHAPTERS[stage-1].dungeon+'.';
 return stage===7?'Enter Eclipse Spire and defeat the Harbinger.':'Enter '+CHAPTERS[stage-1].dungeon+' and restore its lantern.';
}
function updateHud(){
 $('region').textContent=regionAt(player.x,player.y);$('mapIsland').textContent=sceneName().toUpperCase();updateCombatHud();
}

function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');toastTimer=3.0}
function isWalkable(x,y,ignoreAccess=false){if(x<12||y<12||x>W-12||y>H-12)return false;for(const [a,b] of [[0,0],[7,0],[-7,0],[0,7],[0,-7]])if(!landAt(x+a,y+b)||adventureBlocked(x+a,y+b,ignoreAccess))return false;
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
 $('dash').onclick=dash;$('potion').onclick=usePotion;$('potionButton').onclick=()=>{usePotion();$('potionButton').blur?.()};$('weaponsButton').onclick=showInventory;$('progressionButton').onclick=()=>showProgression();$('interact').onclick=interact;$('mapButton').onclick=showMap;$('journalButton').onclick=showJournal;$('pauseButton').onclick=pause;
let returnMode='play';
function openPanel(title,eyebrow,html,from='play',m='dialog'){returnMode=from;setMode(m);$('panelTitle').textContent=title;$('panelEyebrow').textContent=eyebrow;$('panelContent').innerHTML=html;$('panel').scrollTop=0;$('close').focus({preventScroll:true});if(from!=='title')save()}
function closePanel(){setMode(returnMode);document.activeElement?.blur();if(mode==='play')updateNearby()}
$('close').onclick=closePanel;
function showMap(){if(mode!=='play')return;openPanel(sceneName(),'EXPLORER’S MAP','<canvas id="bigMap" class="world-map" width="900" height="720" aria-label="Map of '+sceneName()+'"></canvas><div class="map-legend"><span>● You</span><span>◆ Dungeon / lantern</span><span>■ Camp / shop</span><span>✦ Mechanism / keeper</span><span>◉ Surveyed landmark</span><span>▰ Locked gate</span></div><div class="map-controls"><button class="secondary" id="mapZoom">Show local detail</button>'+(scene==='overworld'?'<button class="secondary" id="mapAtlas">Illustrated atlas</button>':'')+'</div><p class="note">'+(scene==='overworld'?'Explore branching trails and discover each region. Gate symbols show open and locked passages. Return after learning new abilities to uncover hidden caches.':'The guardian door opens only after solving the chamber puzzle. The exit leads back to the same overworld entrance.')+'</p>','play','map');let detail=false;const ctx=$('bigMap').getContext('2d');drawMap(ctx,true,detail);$('mapZoom').onclick=()=>{detail=!detail;$('mapZoom').textContent=detail?'Show full map':'Show local detail';drawMap(ctx,true,detail)};if(scene==='overworld')$('mapAtlas').onclick=()=>showAtlas()}
function showAtlas(){openPanel('The seven regions','ILLUSTRATED ATLAS','<img class="atlas-art" src="world-atlas.webp" alt="Six vast biomes surrounding the smaller Mount Eclipse, with forests, deserts, frozen mountains, marshes and volcanic ruins."><p class="note">An artist’s overview of the continent. Use the explorer’s map for accurate paths, gates and your position.</p><div class="panel-actions"><button class="primary" id="atlasBack">Back to explorer’s map</button></div>','play','map');$('atlasBack').onclick=()=>{closePanel();showMap()}}
function showJournal(){if(mode!=='play')return;const skills=Object.entries(ABILITIES).map(([id,a])=>'<div class="journal-entry'+(hasAbility(id)?'':' locked')+'"><div class="journal-icon">'+(hasAbility(id)?'✦':'◇')+'</div><div><h3>'+a.name+'</h3><p>'+a.desc+'</p></div></div>').join('');const regions=CHAPTERS.map((ch,i)=>'<div class="journal-entry'+(i<6&&hasLantern(i+1)||i===6&&state.win?'':' locked')+'"><div class="journal-icon">'+(i<6&&hasLantern(i+1)||i===6&&state.win?'✦':'◇')+'</div><div><h3>'+ch.name+' · '+ch.dungeon+'</h3><p>'+ (i<6?(hasLantern(i+1)?'Lantern restored.':state.defeated.includes(i+1)?'Guardian defeated — light its lantern.':state.puzzles['o'+(i+1)].done?'Entrance opened.':'Entrance puzzle unsolved.'):(state.win?'Harbinger defeated.':'Requires all six lanterns.'))+'</p></div></div>').join('');openPanel('The field journal','YOUR JOURNEY','<div class="journal-objective"><div class="eyebrow">CURRENT OBJECTIVE</div><p>'+objectiveText()+'</p><div class="journal-meta">'+state.lit.length+' / 6 lanterns restored · '+percent()+'% of this area explored</div></div><h3>Lanterns and regions</h3>'+regions+'<h3>Keeper arts</h3>'+skills+'<h3>Side quests</h3>'+SIDE_QUESTS.map((q,i)=>'<div class="journal-entry'+(state.completedQuests.includes(i+1)?'':' locked')+'"><div class="journal-icon">✧</div><div><h3>'+q.name+'</h3><p>'+q.npc+' · '+(state.completedQuests.includes(i+1)?'Completed':state.found.filter(id=>id.startsWith('cache-'+(i+1)+'-')).length+' / 2 keepsakes')+'</p></div></div>').join('')+'<h3>Discoveries</h3><p>'+state.opened.length+' chests and caches opened · '+state.found.length+' keepsakes · '+state.landmarks.length+' / 39 landmarks surveyed · '+state.kills+' enemies defeated · '+formatTime(state.playSeconds)+' played</p>','play','journal')}
const GUIDE=[['Move','WASD / arrows','Touch joystick','Left stick / D-pad'],['Attack','Space / mouse click','Attack','X / □'],['Interact','E','Interact','A / ×'],['Dodge','Shift','Dash','B / ○'],['Potion','Q','Heal','Y / △'],['Map','M','Minimap','LB / L1'],['Journal','J','Journal','LT / L2'],['Inventory','I','Gear','RB / R1'],['Skills & runes','K','Skills','RT / R2'],['Pause / back','Esc','Pause / close','Menu / Options; B / ○']];
function showGuide(from='title'){
 const rows=GUIDE.map(([action,k,t,g])=>'<div class="guide-row"><b>'+action+'</b>Keyboard: '+k+'<br>Touch: '+t+'<br>Controller: '+g+'</div>').join('');
 openPanel('Field guide','HOW TO PLAY','<div class="guide-grid">'+rows+'</div><p>In controller menus, use the D-pad or stick to navigate, A / × to select, B / ○ to go back, and the right stick to scroll.</p><h3>Your journey</h3><p>Learn keeper arts, read inscriptions, solve surface and dungeon puzzles, defeat the guardians, and light their lanterns. Your current objective is always in the Journal. Camps heal you for free.</p><div class="panel-actions"><button id="guideDone" class="primary">'+(from==='title'?'Back to title':'Return to journey')+'</button></div>',from,'help');
 $('guideDone').onclick=closePanel;
}
function fullscreenFallback(from){
 openPanel('Fullscreen','DISPLAY','<p>This browser does not allow page fullscreen here. On iPhone or iPad, open the game in Safari, tap Share, then Add to Home Screen. Launch it from that icon for the edge-to-edge game. On Android or other browsers use the browser’s Install or Add to Home Screen option if available.</p><p class="note">The game already fills the available viewport. Fullscreen availability depends on your browser.</p><div class="panel-actions"><button id="fullscreenDone" class="primary">Done</button></div>',from,'help');$('fullscreenDone').onclick=closePanel;
}
async function toggleFullscreen(from='title'){
 try{
  const active=document.fullscreenElement||document.webkitFullscreenElement;
  if(active){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit){await exit.call(document);resize();return}}
  const el=$('game'),request=el.requestFullscreen||el.webkitRequestFullscreen;
  if(request){await request.call(el);resize();return}
 }catch{}
 fullscreenFallback(from);
}
function pause(){
 if(mode!=='play')return;
 openPanel('Paused','JOURNEY PAUSED','<p>Your journey saves automatically.</p><div class="panel-actions"><button id="resume" class="primary">Resume journey <span>→</span></button><button id="help" class="secondary">How to play</button><button id="fullscreenPause" class="secondary">Toggle fullscreen</button><button id="touchPause" class="secondary">Touch controls</button><button id="audioPause" class="secondary">Audio settings</button><button id="controllerPause" class="secondary">Controller</button><button id="customizePause" class="secondary">Customize character</button><button id="title" class="secondary">Return to title</button></div>','play','pause');
 $('resume').onclick=closePanel;$('help').onclick=()=>showGuide('play');$('fullscreenPause').onclick=()=>toggleFullscreen('play');$('touchPause').onclick=()=>showTouchEditor('play');$('audioPause').onclick=()=>showAudioSettings('play');$('controllerPause').onclick=()=>showControllerSettings('play');$('customizePause').onclick=()=>showCustomization('play');$('title').onclick=()=>{save();$('continue').hidden=!readSave();setMode('title')};
}
$('titleHelp').onclick=()=>showGuide('title');$('titleFullscreen').onclick=()=>toggleFullscreen('title');$('titleTouch').onclick=()=>showTouchEditor('title');$('titleAudio').onclick=()=>showAudioSettings('title');$('titleController').onclick=()=>showControllerSettings('title');

function nearbyPrompt(p){
 if(p.type==='bossSeal')return 'Cleanse '+p.name.toLowerCase();if(p.type==='landmark')return 'Explore '+p.name;if(p.type==='eclipseBrazier')return 'Kindle with Flameward';if(p.type==='mechanism')return hasAbility(PUZZLES[p.puzzle].ability)?'Use '+ABILITIES[PUZZLES[p.puzzle].ability].name+' · '+p.name:'Inspect '+p.name;
 if(p.type==='mentor')return 'Speak to Keeper Sable';if(p.type==='quest')return 'Speak to '+p.name;if(p.type==='clue')return 'Read inscription';if(p.type==='gate')return gateOpen(p)?p.name+' · Open':'Inspect '+p.name;if(p.type==='entrance')return canEnter(p.stage)?'Enter '+p.name:'Inspect sealed entrance';if(p.type==='exit')return p.name;if(p.type==='door')return 'Inspect guardian door';if(p.type==='secret')return 'Inspect '+p.name;
 if(p.type==='crate')return 'Open '+p.name;if(p.type==='cache')return 'Inspect keepsake';if(p.type==='relic')return hasLantern(p.stage)?'Read '+p.name:state.defeated.includes(p.stage)?'Light '+p.name:'Lantern sealed';if(p.type==='sanctuary')return state.bossDefeated?'Guardian defeated':'Challenge '+chapter().guardian;if(p.type==='shop')return 'Browse weapons';if(p.type==='fortune')return 'Visit fortune table';return 'Rest / read camp sign';
}
function updateNearby(){nearby=null;let d=Infinity;const special=boss?.shield==='seals'?boss.seals.filter(q=>!q.done):boss?.shield==='eclipse'?[boss.brazier]:[];for(const p of [...places,...special]){if(!p||p.type==='cache'&&state.found.includes(p.id)||['crate','secret'].includes(p.type)&&state.opened.includes(p.id)||p.type==='sanctuary'&&(state.bossActive||state.bossDefeated))continue;const dd=dist(player,p);const radius=p.type==='bossSeal'||p.type==='eclipseBrazier'?50:59;if(dd<d&&dd<radius){d=dd;nearby=p}}$('near').hidden=!nearby||mode!=='play';if(nearby)$('nearText').textContent=nearbyPrompt(nearby)}
function puzzleSummary(id){const def=PUZZLES[id],p=state.puzzles[id];if(p.done)return 'Solved — passage opened.';if(def.kind==='sequence')return 'Sequence: '+(p.values.map(i=>def.labels[i]).join(' → ')||'Not started')+' · '+p.values.length+'/'+def.target.length;if(def.kind==='balance')return p.values.map((n,i)=>def.labels[i]+': '+n+' / '+def.target[i]).join(' · ');if(def.kind==='mirrors')return p.values.map((n,i)=>def.labels[i]+' '+DIRECTION[n]).join(' · ');return p.values.map((n,i)=>def.labels[i]+': '+(n?'Lit':'Dark')).join(' · ')}
function showClue(id){const def=PUZZLES[id];openPanel(def.name,'KEEPER’S INSCRIPTION','<div class="puzzle-instruction"><b>Goal</b><p>'+def.hint+'</p></div>'+(def.links?'<div class="puzzle-links">'+def.links.map((v,i)=>'<div><b>'+def.labels[i]+'</b><span>⇄ '+v.map(n=>def.labels[n]).join(' + ')+'</span></div>').join('')+'</div>':'')+'<p class="note">Required art: '+ABILITIES[def.ability].name+(hasAbility(def.ability)?' · Learned':' · Not learned')+'</p><div class="puzzle-info">'+puzzleSummary(id)+'</div><div class="panel-actions"><button class="primary" id="readDone">Continue exploring</button>'+(state.puzzles[id].done?'':'<button class="secondary" id="resetPuzzle">Reset puzzle</button>')+'</div>');$('readDone').onclick=closePanel;if(!state.puzzles[id].done)$('resetPuzzle').onclick=()=>{state.puzzles[id]=blankPuzzles()[id];save();closePanel();toast('Puzzle reset. '+def.hint)}}
function useMechanism(p){
 const def=PUZZLES[p.puzzle],q=state.puzzles[p.puzzle];if(!def||!q||dist(player,p)>60)return false;if(!hasAbility(def.ability)){toast('Requires '+ABILITIES[def.ability].name+'. Read the inscription or explore other regions.');return false}if(q.done){toast('This puzzle is already solved.');return false}
 playSound("mechanism");if(def.kind==='sequence'){if(p.index!==def.target[q.values.length]){q.values=[];toast('Wrong '+(p.puzzle==='o3'?'valve':p.puzzle==='d7'?'flame':'mechanism')+'. Sequence reset. Read the inscription to review the clue.')}else q.values.push(p.index)}
 else if(def.kind==='clear')q.values[p.index]=1;
 else if(def.kind==='linked'){for(const i of def.links[p.index])q.values[i]^=1}
 else if(def.kind==='mirrors')q.values[p.index]=(q.values[p.index]+1)%4;
 else if(def.kind==='balance'){for(const i of def.links[p.index])q.values[i]=(q.values[i]+1)%4}
 q.done=q.values.length===def.target.length&&q.values.every((n,i)=>n===def.target[i]);if(q.done){const reward=p.puzzle[0]==='d'?90:45;gainXP(reward*def.stage);state.coins+=reward*def.stage;toast(def.name+' solved! The passage is open.');}else if(def.kind!=='sequence'||q.values.length)toast(puzzleSummary(p.puzzle));effects.push({kind:'burst',x:p.x,y:p.y-10,life:.55,max:.55,color:'#f2dc98'});updateHud();save();return true;
}
function openGate(p){if(!p||p.type!=='gate'||dist(player,p)>60)return false;if(gateOpen(p)){toast(p.name+' is open.');return true}if(!hasAbility(p.ability)||!hasLantern(p.stage)){toast('Sealed. Defeat the '+CHAPTERS[p.stage-1].guardian+' and light its lantern to gain '+ABILITIES[p.ability].name+'.');return false}state.gates.push(p.id);gainXP(55*p.stage);updateHud();save();toast(p.name+' unlocked! A new region awaits.');return true}
function lightLantern(p){if(scene!=='d'+p.stage||!state.defeated.includes(p.stage)||dist(player,p)>60){toast('Defeat the guardian before lighting the lantern.');return false}if(!hasLantern(p.stage)){playSound("lantern","music");state.lit.push(p.id);state.totalLanterns=state.lit.length;state.coins+=150*p.stage;gainXP(150*p.stage);state.hp=maxHp();addPotions(null,2);updateHud();save();openPanel(p.name,'LANTERN RESTORED · '+state.lit.length+' / 6',lanternAnimation(p.stage,p.color)+'<p>'+p.story+'</p><p>Keeper art learned: <b>'+ABILITIES[CHAPTERS[p.stage-1].ability].name+'</b>. '+ABILITIES[CHAPTERS[p.stage-1].ability].desc+'</p><div class="chapter-next"><span>NEXT REGION</span><h3>'+CHAPTERS[p.stage].name+'</h3><p>Return to the surface and open '+GATES[p.stage-1].name+'.</p></div><div class="panel-actions"><button class="primary" id="lanternDone">Continue journey <span>→</span></button><button class="secondary" id="returnSurface">Return to surface</button></div>');$('lanternDone').onclick=closePanel;$('returnSurface').onclick=exitDungeon;return true}toast(p.name+' burns brightly.');return true}
function interact(){
 if(mode!=='play')return;updateNearby();const p=nearby;if(!p){toast('Move closer to a keeper, gate, mechanism or chest.');return}
 if(p.type==='bossSeal'){cleanseSeal(player,p.id);return}if(p.type==='eclipseBrazier'){kindleEclipse(p);return}
 if(p.type==='shop'){showShop();return}if(p.type==='fortune'){showFortune();return}
 if(p.type==='mentor'){const fresh=!hasAbility('resonance');if(fresh){state.abilities.push('resonance');gainXP(45);state.coins+=80;updateHud();save()}openPanel('Keeper Sable',fresh?'KEEPER ART LEARNED':'THE FOREST KEEPER','<div class="lore-symbol">✧</div><p>“Listen, wayfarer. The songstones remember what the darkness took. Use Resonance by standing near a stone and pressing Interact.”</p><p>The old shrine sings of a leaf before the sun. Follow the road to the two songstones, and the Rootbound Sanctum will open.</p><div class="panel-actions"><button class="primary" id="mentorDone">'+(fresh?'Learned Resonance':'Continue')+'</button></div>');$('mentorDone').onclick=closePanel;return}
 if(p.type==='quest'){showSideQuest(p);return}
 if(p.type==='landmark'){const fresh=!state.landmarks.includes(p.id);if(fresh){state.landmarks.push(p.id);gainXP(18*p.stage);state.coins+=10*p.stage;save()}openPanel(p.name,fresh?'LANDMARK DISCOVERED':'LANDMARK','<div class="lore-symbol">✧</div><p>'+p.story+'</p><p class="note">'+(fresh?'Surveyed and recorded on your map. +'+(18*p.stage)+' XP and '+(10*p.stage)+' coins.':'Already surveyed.')+'</p><div class="panel-actions"><button class="primary" id="landmarkDone">Continue exploring</button></div>');$('landmarkDone').onclick=closePanel;return}
 if(p.type==='clue'||p.type==='door'){showClue(p.puzzle);return}
 if(p.type==='mechanism'){useMechanism(p);return}if(p.type==='gate'){openGate(p);return}
 if(p.type==='entrance'){if(!canEnter(p.stage)){if(stageAccessible(p.stage))showClue('o'+p.stage);else toast(p.stage===7?'Restore all six lanterns and open Eclipse Gate first.':'The region is sealed. Follow the Journal.');return}travelDungeon(p.stage);return}
 if(p.type==='exit'){exitDungeon();return}
 if(p.type==='secret'){if(!hasAbility(p.ability)){toast('Requires '+ABILITIES[p.ability].name+'. Return when you learn it.');return}playSound("coins");state.opened.push(p.id);state.totalCrates++;state.coins+=p.coins;addPotions(null,1);discoverRune(p.rune);gainXP(p.stage*100);updateCombatHud();save();openPanel(p.name,'HIDDEN CACHE','<div class="lore-symbol">◆</div><p>+ '+p.coins+' coins · '+runeById(p.rune).name+' discovery · supplies</p><div class="panel-actions"><button class="primary" id="secretDone">Continue exploring</button></div>');$('secretDone').onclick=closePanel;return}
 if(p.type==='crate'){openCrate(p);return}
 if(p.type==='relic'){lightLantern(p);return}
 if(p.type==='cache'){state.found.push(p.id);state.totalKeepsakes++;gainXP(30);save();openPanel(p.name,'KEEPSAKE DISCOVERED','<div class="lore-symbol">✧</div><p>'+p.story+'</p><div class="panel-actions"><button class="primary" id="next">Continue exploring</button></div>');$('next').onclick=closePanel;return}
 if(p.type==='camp'){showCamp(p);return}
 if(p.type==='sanctuary'){if(!state.puzzles['d'+worldStage]?.done){toast('Solve the chamber puzzle first.');return}if(!state.bossDefeated&&!state.bossActive)showBossBriefing(activateBoss)}
}

function showSideQuest(p){const stage=p.stage,def=SIDE_QUESTS[stage-1],found=state.found.filter(id=>id.startsWith('cache-'+stage+'-')).length,done=state.completedQuests.includes(stage);openPanel(def.npc,'SIDE QUEST · '+def.name,'<div class="lore-symbol">✧</div><p>'+def.story+'</p><div class="puzzle-info">'+(done?'Completed':found+' / 2 keepsakes discovered')+'</div><p class="note">Reward: '+def.reward+' coins and '+stage*100+' XP.</p><div class="panel-actions"><button class="primary" id="questDone">'+(!done&&found===2?'Claim reward':'Continue exploring')+'</button></div>');$('questDone').onclick=()=>{if(!done&&found===2&&!state.completedQuests.includes(stage)){state.completedQuests.push(stage);state.coins+=def.reward;gainXP(stage*100);save();updateCombatHud();closePanel();toast(def.name+' completed! +'+def.reward+' coins')}else closePanel()}}
function showCamp(p){state.hp=maxHp();if(scene==='overworld'&&!state.visitedCamps.includes(p.stage))state.visitedCamps.push(p.stage);updateCombatHud();save();const destinations=scene==='overworld'?camps.filter(q=>q.stage!==p.stage&&state.visitedCamps.includes(q.stage)&&(q.stage===1||state.gates.includes(GATES[q.stage-2].id))):[];openPanel(p.name,'SAFE CAMP','<p>'+objectiveText()+'</p><p>Rest here to recover health. Check the map, journal, or skill tree. '+(scene==='overworld'?'Discover other camps to unlock return journeys.':'The exit is to the south. The ancient chest near this checkpoint holds useful gear.')+'</p><div class="panel-actions"><button class="primary" id="campDone">Rested — continue</button>'+destinations.map(q=>'<button class="secondary" id="travel-camp-'+q.stage+'">Travel to '+q.name+'</button>').join('')+'</div>');$('campDone').onclick=closePanel;for(const q of destinations)$('travel-camp-'+q.stage).onclick=()=>{player.x=q.x;player.y=q.y+64;cam.x=player.x;cam.y=player.y;projectiles=[];effects=[];hurtCooldown=1.5;reveal();updateHud();closePanel();save();toast('Arrived at '+q.name)}}
function showBossBriefing(begin){
 openPanel(chapter().guardian,'THE GUARDIAN AWAKENS','<div class="lore-symbol">♜</div><p>'+chapter().story+'</p><p>'+chapter().bossHint+' Watch the attack warnings, dodge with Shift, and use healing potions with Q. Retreating resets the encounter.</p><div class="panel-actions"><button class="primary" id="challenge">Challenge guardian <span>→</span></button><button class="secondary" id="prepare">Prepare first</button></div>');
 $('challenge').onclick=()=>{closePanel();begin()};$('prepare').onclick=closePanel;
}

function drawMap(ctx,big=false,detail=false){
 const w=ctx.canvas.width,h=ctx.canvas.height,sw=sceneCols*TILE,sh=sceneRows*TILE,local=!big||detail,viewW=local?Math.min(sw,detail?2400:1500):sw,viewH=local?Math.min(sh,viewW*h/w):sh,sx=w/viewW,sy=h/viewH,ox=local?clamp(player.x-viewW/2,0,sw-viewW):0,oy=local?clamp(player.y-viewH/2,0,sh-viewH):0;ctx.save();ctx.clearRect(0,0,w,h);ctx.translate(-ox*sx,-oy*sy);ctx.imageSmoothingEnabled=false;ctx.drawImage(baseMap,0,0,sceneCols*3,sceneRows*3,0,0,sw*sx,sh*sy);
 ctx.beginPath();for(let yy=0;yy<Math.ceil(sceneRows/FOG);yy++)for(let xx=0;xx<Math.ceil(sceneCols/FOG);xx++)if(!state.fog[yy*FW+xx])ctx.rect(xx*FOG*TILE*sx,yy*FOG*TILE*sy,FOG*TILE*sx,FOG*TILE*sy);ctx.fillStyle='#081e2bb8';ctx.fill();
 const visible=p=>state.fog[Math.floor(p.y/(FOG*TILE))*FW+Math.floor(p.x/(FOG*TILE))];
 if(scene==='overworld'&&big&&!detail){for(let i=0;i<REGION_COUNT;i++){const xy=i===6?polar(10,-90):polar(86,ANGLES[i]),x=xy[0]*TILE*sx,y=xy[1]*TILE*sy;ctx.font='bold 17px Georgia';ctx.strokeStyle='#17282d';ctx.lineWidth=4;ctx.fillStyle=i+1>progressStage()?'#bccace':'#f3e5c4';ctx.textAlign='center';ctx.strokeText(CHAPTERS[i].name,x,y);ctx.fillText(CHAPTERS[i].name,x,y);ctx.font='bold 10px system-ui';ctx.fillText(i+1>progressStage()?'LOCKED':i<6&&hasLantern(i+1)?'LANTERN LIT':'REGION '+(i+1),x,y+15)}}
 for(const g of gates){if(scene==='overworld'&&g.stage>progressStage()&&!gateOpen(g))continue;const b=g.box.map(n=>n*TILE);rect(ctx,b[0]*sx,b[1]*sy,Math.max(3,(b[2]-b[0])*sx),Math.max(3,(b[3]-b[1])*sy),gateOpen(g)?'#7bd0ad':'#d18a78');if(big){const x=(b[0]+b[2])/2*sx,y=(b[1]+b[3])/2*sy;ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.strokeStyle='#17282d';ctx.lineWidth=3;ctx.strokeText(gateOpen(g)?'OPEN':'LOCKED',x,y+4);ctx.fillStyle='#f7e7c7';ctx.fillText(gateOpen(g)?'OPEN':'LOCKED',x,y+4)}}
 for(const p of places){if(scene==='overworld'&&!visible(p)&&!((p.stage===progressStage()||p.type==='mentor'&&progressStage()===1)&&['camp','entrance','mentor','mechanism'].includes(p.type)))continue;if(['cache','clue','secret','crate'].includes(p.type)&&!visible(p))continue;if(p.type==='crate'&&state.opened.includes(p.id)||p.type==='cache'&&state.found.includes(p.id)||p.type==='secret'&&state.opened.includes(p.id))continue;
  if(p.type==='gate'||p.type==='door')continue;const x=p.x*sx,y=p.y*sy,r=big?6:3;
  if(['entrance','relic','sanctuary','exit'].includes(p.type)){const lit=p.type==='relic'&&hasLantern(p.stage)||p.type==='entrance'&&p.stage<=6&&hasLantern(p.stage)||p.type==='entrance'&&p.stage===7&&state.win;poly(ctx,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],lit?'#f4cb76':p.type==='exit'?'#9fdcc7':'#d6c6e7');}
  else if(['camp','shop','fortune','crate','cache','secret'].includes(p.type)){rect(ctx,x-r/2,y-r/2,r,r,p.type==='camp'?'#a6efaa':p.type==='secret'?'#aa99ee':'#e6bb7c')}
  else if(p.type==='landmark'){if(state.landmarks.includes(p.id)){circle(ctx,x,y,r,'#c7c084');circle(ctx,x,y,Math.max(1,r-2),'#526e59')}}
  else if(['mechanism','mentor','quest'].includes(p.type)){circle(ctx,x,y,r,p.type==='mentor'||p.type==='quest'?'#ffeb9b':state.puzzles[p.puzzle].done?'#91dbb1':'#cbd5e0')}
  if(big&&(['camp','entrance','relic','mentor','exit'].includes(p.type)||p.type==='quest'&&visible(p)||p.type==='mechanism'&&(scene!=='overworld'||detail&&p.stage===progressStage()))){ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.strokeStyle='#152a30';ctx.lineWidth=3;const label=p.type==='camp'?'Camp':p.name;const yy=y+(p.type==='camp'?-9:16),lw=ctx.measureText(label)?.width||label.length*6.3,lx=scene==='overworld'&&!detail?clamp(x,lw/2+5,w-lw/2-5):x;ctx.strokeText(label,lx,yy);ctx.fillStyle='#f8efd2';ctx.fillText(label,lx,yy)}
 }
 if(boss&&state.bossActive){circle(ctx,boss.x*sx,boss.y*sy,big?5:3,boss.shield?'#bbdcf4':'#ec827b');for(const q of boss.seals||[])if(!q.done)circle(ctx,q.x*sx,q.y*sy,big?4:2,'#90e9f4');if(boss.shield==='eclipse'&&boss.brazier)circle(ctx,boss.brazier.x*sx,boss.brazier.y*sy,big?5:3,'#ffb96a')}
 circle(ctx,player.x*sx,player.y*sy,big?5:3,'#f7d58a');circle(ctx,player.x*sx,player.y*sy,big?2:1,'#fff6d8');ctx.restore();
}
function drawPrismBeam(){if(scene!=='d3')return;const q=state.puzzles.d3,sites=[point(63,77),point(63,69),point(93,69),point(93,56),point(63,56),point(63,51)],dirs=[{x:0,y:-1},{x:1,y:0},{x:0,y:1},{x:-1,y:0}],col='#aaf0ef';circle(c,sites[0].x,sites[0].y,17,'#4e8192');glow(sites[0].x,sites[0].y,38,'#9bdbeb66');circle(c,sites[5].x,sites[5].y,18,q.done?'#d5eab8':'#445b67');labelPlace({name:'Light well'},sites[0].x,sites[0].y+26);labelPlace({name:'Receiver'},sites[5].x,sites[5].y-23);let path=[sites[0],sites[1]];for(let i=0;i<4;i++){const a=sites[i+1],dir=dirs[q.values[i]];if(q.values[i]===PUZZLES.d3.target[i])path.push(sites[i+2]);else{path.push({x:a.x+dir.x*76,y:a.y+dir.y*76});break}}line(c,path,'#8bdde637',12);line(c,path,col,3);}
function drawGates(){for(const g of gates){const [x0,y0,x1,y1]=g.box.map(v=>v*TILE),open=gateOpen(g),col=open?'#92b59b':'#8d8275';rect(c,x0,y0,x1-x0,y1-y0,open?'#a7a78a':'#3b454c');if(g.axis==='x'){for(let y=y0+10;y<y1;y+=24){rect(c,x0,y,x1-x0,open?2:12,col);if(!open)rect(c,x0+4,y-8,8,19,'#b7a488')}}else{for(let x=x0+10;x<x1;x+=24){rect(c,x,y0,open?2:12,y1-y0,col);if(!open)rect(c,x-4,y1-8,20,7,'#b7a488')}}if(!open){const x=(x0+x1)/2,y=(y0+y1)/2;glow(x,y,40,'#f4b96c44');circle(c,x,y,12,'#293943');c.font='bold 18px system-ui';c.fillStyle='#f7d798';c.textAlign='center';c.fillText('◆',x,y+6)}}}
function drawAdventurePlace(p,time){const x=p.x,y=p.y,base=CHAPTERS[(p.stage||1)-1],col=base.color||'#c5aff7';shadow(c,x,y,21);
 if(p.type==='landmark'){
  shadow(c,x,y,35);const pal=SURFACE_PALETTES[p.stage-1],stone=pal.tree[1],light=pal.tree[2];
  if(p.shape==='tree'){rect(c,x-10,y-53,20,57,'#614a35');poly(c,[[x-18,y+3],[x-8,y-18],[x+8,y-18],[x+24,y+3]],'#483b30');ellipse(c,x,y-64,45,33,pal.tree[0]);ellipse(c,x-15,y-77,31,26,stone);ellipse(c,x+18,y-72,28,27,light);ellipse(c,x-9,y-88,22,16,light)}
  else if(p.shape==='mill'){rect(c,x-20,y-72,40,74,'#b49d75');poly(c,[[x-27,y-70],[x,y-91],[x+27,y-70]],'#6b5142');rect(c,x-7,y-28,14,30,'#52483b');const a=time*.3;for(let i=0;i<4;i++){const ang=a+i*Math.PI/2,dx=Math.cos(ang),dy=Math.sin(ang);line(c,[{x,y:y-62},{x:x+dx*45,y:y-62+dy*45}],'#decba2',5);poly(c,[[x+dx*11-dy*7,y-62+dy*11+dx*7],[x+dx*42-dy*7,y-62+dy*42+dx*7],[x+dx*45+dy*3,y-62+dy*45-dx*3],[x+dx*15+dy*3,y-62+dy*15-dx*3]],'#dcd0b1')}circle(c,x,y-62,5,'#6b5142')}
  else if(p.shape==='well'){ellipse(c,x,y+1,36,19,stone);ellipse(c,x,y-4,31,14,'#5797a2');ellipse(c,x,y-4,23,10,'#7dc1c0');circle(c,x,y-6,9,'#b6dce1');rect(c,x-4,y-22,8,22,light);glow(x,y-12,32,col+'44');}
  else if(p.shape==='circle'){ellipse(c,x,y,37,22,'#586969');for(let i=0;i<6;i++){const a=i*Math.PI/3,px=x+Math.sin(a)*31,py=y+Math.cos(a)*17;rect(c,px-5,py-22,10,23,stone);poly(c,[[px-6,py-22],[px,py-31],[px+6,py-22]],light)}circle(c,x,y-2,12,col)}
  else if(p.shape==='crystal'){for(let i=0;i<5;i++){const dx=(i-2)*14,ht=34+(2-Math.abs(i-2))*14;poly(c,[[x+dx-9,y-2],[x+dx-9,y-ht*.65],[x+dx,y-ht],[x+dx+9,y-ht*.65],[x+dx+9,y-2]],i%2?stone:col);line(c,[{x:x+dx,y:y-ht},{x:x+dx,y:y-2}],light,2)}glow(x,y-22,50,col+'55')}
  else if(p.shape==='obelisk'){poly(c,[[x-20,y+4],[x-14,y-64],[x,y-88],[x+14,y-64],[x+20,y+4]],stone);poly(c,[[x,y-88],[x+14,y-64],[x+20,y+4],[x,y-1]],light);rect(c,x-4,y-45,8,15,col);glow(x,y-40,25,col+'44')}
  else {const tall=p.shape==='tower';for(const dx of [-28,22]){const h=tall?74:45;rect(c,x+dx-12,y-h,24,h+4,stone);rect(c,x+dx-9,y-h+5,7,h-8,light);for(let i=0;i<3;i++)rect(c,x+dx-10+i*8,y-h-8,5,10,light);rect(c,x+dx-4,y-h+15,8,14,'#263b3b')}if(tall){rect(c,x-17,y-55,38,54,stone);rect(c,x-7,y-36,14,38,'#263b3b')}else{poly(c,[[x-38,y-42],[x,y-69],[x+37,y-42],[x+32,y-34],[x,y-57],[x-32,y-34]],light);rect(c,x-7,y-24,14,27,'#263b3b')}}
  if(state.landmarks.includes(p.id))circle(c,x,y-7,3,col);labelPlace(p,x,y+19);return;
 }
 if(p.type==='entrance'){const open=canEnter(p.stage);rect(c,x-38,y-52,76,57,'#364c50');rect(c,x-32,y-62,64,17,'#80928a');poly(c,[[x-43,y-49],[x,y-87],[x+43,y-49]],col);rect(c,x-26,y-40,52,43,open?'#141c25':'#505a62');rect(c,x-22,y-36,44,35,open?'#17232b':'#9a9480');for(let i=0;i<4;i++)rect(c,x-24+i*12,y-35,3,33,open?'#18272a':'#5f6669');if(open)glow(x,y-15,44,col+'66');c.fillStyle=open?'#e7d9a8':'#e4b6a0';c.font='bold 11px system-ui';c.textAlign='center';c.fillText(open?'ENTER':'SEALED',x,y-43);return}
 if(p.type==='mentor'||p.type==='quest'){drawHero(c,time,{x,y,dir:1,walk:0,moving:false},cleanCharacter({name:p.name,coat:p.type==='mentor'?'#ae873f':p.stage===1?'#476b43':p.stage===2?'#476d9e':'#a45252',hair:p.type==='mentor'?'#d0d5d5':'#6c4735',style:p.type==='mentor'?'hood':'short'}),weapons[0]);glow(x,y-40,28,'#ffdb9560');c.font='bold 15px Georgia';c.fillStyle='#ffe2a2';c.textAlign='center';c.fillText('!',x,y-45);return}
 if(p.type==='mechanism'){const def=PUZZLES[p.puzzle],q=state.puzzles[p.puzzle],n=q.values[p.index]||0,on=q.done||(def.kind==='sequence'?q.values.includes(p.index):['mirrors','balance'].includes(def.kind)?n===def.target[p.index]:n===1);ellipse(c,x,y,25,11,'#627478');rect(c,x-18,y-38,36,37,'#526169');rect(c,x-15,y-35,30,29,'#25373f');rect(c,x-18,y-42,36,6,col);circle(c,x,y-22,13,on?'#afdbb1':'#526472');c.font='bold 19px system-ui';c.fillStyle=on?'#254b3b':'#ecd9a7';c.textAlign='center';c.fillText(def.kind==='balance'?String(n):def.kind==='mirrors'?DIRECTION[n]:def.kind==='sequence'?(p.puzzle==='o3'?['↓','↑','≋'][p.index]:p.puzzle==='d7'?['❧','≋','✦','☀','❄','◆'][p.index]:(p.puzzle==='d1'||p.puzzle==='o1'?SONG_ICONS[p.index]:'◆')):on?'●':'○',x,y-15);if(on)glow(x,y-23,36,'#9bdfaa55');labelPlace(p,x,y-53);return}
 if(p.type==='clue'||p.type==='door'){rect(c,x-15,y-30,30,34,'#687779');rect(c,x-11,y-26,22,22,'#a9b5ad');for(let i=0;i<3;i++)rect(c,x-7,y-23+i*6,14,2,'#4e6468');labelPlace(p,x,y-40);return}
 if(p.type==='exit'){ellipse(c,x,y,29,14,'#688080');ellipse(c,x,y,22,10,'#b1d6be');c.font='bold 19px system-ui';c.fillStyle='#1f413f';c.textAlign='center';c.fillText('↓',x,y+5);labelPlace(p,x,y-20);return}
 if(p.type==='gate'){rect(c,x-13,y-33,26,34,'#748e87');rect(c,x-10,y-29,20,19,gateOpen(p)?'#9de0b0':'#d6ab81');labelPlace(p,x,y-43);return}
 if(p.type==='secret'){if(state.opened.includes(p.id))return;rect(c,x-20,y-12,40,16,'#4a5558');poly(c,[[x-22,y-13],[x,y-38],[x+22,y-13]],'#83798c');rect(c,x-4,y-23,8,9,hasAbility(p.ability)?'#f2d89a':'#a48bda');labelPlace(p,x,y-45);return}
}
function labelPlace(p,x,y){c.font='bold 10px system-ui';c.textAlign='center';c.strokeStyle='#1b2b30';c.lineWidth=3;c.strokeText(p.name,x,y);c.fillStyle='#f1e4c4';c.fillText(p.name,x,y)}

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
 if(['entrance','mentor','quest','mechanism','clue','gate','door','exit','secret','landmark'].includes(p.type)){drawAdventurePlace(p,time);return}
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
function drawPlayer(time){drawHero(c,time,player,character,currentWeapon(),hurtCooldown);c.font='bold 10px system-ui';c.textAlign='center';c.lineWidth=2;c.strokeStyle='#112323';c.strokeText(character.name,player.x,player.y-42);c.fillStyle='#f6dda0';c.fillText(character.name,player.x,player.y-42)}
function render(time){
 c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle=scene==='overworld'?'#2d5a69':'#101b25';c.fillRect(0,0,ww,hh);c.save();c.translate(ww/2,hh/2);c.scale(zoom,zoom);const cx=Math.round(cam.x),cy=Math.round(cam.y);c.translate(-cx,-cy);c.imageSmoothingEnabled=false;
 const left=cx-ww/zoom/2-90,right=cx+ww/zoom/2+90,top=cy-hh/zoom/2-90,bottom=cy+hh/zoom/2+90;
 const vl=Math.max(0,Math.floor(left)),vt=Math.max(0,Math.floor(top)),vr=Math.min(sceneCols*TILE,Math.ceil(right)),vb=Math.min(sceneRows*TILE,Math.ceil(bottom));if(vr>vl&&vb>vt)c.drawImage(terrain,vl*terrainScale,vt*terrainScale,(vr-vl)*terrainScale,(vb-vt)*terrainScale,vl,vt,vr-vl,vb-vt);drawGates();drawPrismBeam();
 const stack=objects.filter(o=>o.x>left&&o.x<right&&o.y>top&&o.y<bottom).concat(places.filter(o=>o.x>left&&o.x<right&&o.y>top&&o.y<bottom),enemies.filter(o=>(o.hp>0||o===boss&&state.bossActive&&o.shield)&&o.x>left&&o.x<right&&o.y>top&&o.y<bottom),[{...player,type:'player'}]).sort((a,b)=>a.y-b.y);
 if(boss&&state.bossActive)drawEncounterGround(boss,time);
 for(const d of state.drops)if(d.x>left&&d.x<right&&d.y>top&&d.y<bottom)drawCoinDrop(d,time);
 for(const o of stack){if(o.type==='player')drawPlayer(time);else if(o.type==='enemy')drawEnemy(o,time);else if(['relic','cache','camp','sanctuary','shop','fortune','crate','entrance','mentor','quest','mechanism','clue','gate','door','exit','secret','landmark'].includes(o.type))drawPlace(o,time);else drawObject(o)}
 drawCombatEffects(time);
 // Living motes drift above the forest paths.
 for(let i=0;i<30;i++){const x=cx+Math.sin(i*12.7+time*.13)*ww/(zoom*1.6),y=cy+Math.cos(i*7.1+time*.16)*hh/(zoom*1.6);if(landAt(x,y)){const a=.18+.28*(.5+.5*Math.sin(time*1.2+i));circle(c,x,y,i%6===0?1.7:1,(worldStage===2?'rgba(181,224,234,':worldStage===3?'rgba(247,181,137,':'rgba(249,231,165,')+a+')')}}
 c.restore();
}
function simulate(dt){elapsed+=dt;
 if(mode==='play'){
  if(mode==='play'&&!state.win){state.playSeconds+=dt;dirty=true}
  let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x+pad.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y+pad.y;
  if(mode!=='play'){dx=dy=0}let n=Math.hypot(dx,dy);if(n>1){dx/=n;dy/=n}let speed=145*(1+bonus('speed'));if(dashTimer>0){dx=Math.cos(dashAngle);dy=Math.sin(dashAngle);n=1;speed=350;dashTimer=Math.max(0,dashTimer-dt)}if(n>.06){let nx=player.x+dx*speed*dt,ny=player.y+dy*speed*dt,oldX=player.x,oldY=player.y;if(isWalkable(nx,player.y))player.x=nx;if(isWalkable(player.x,ny))player.y=ny;player.moving=Math.hypot(player.x-oldX,player.y-oldY)>.01;player.walk+=dt;state.steps+=Math.hypot(player.x-oldX,player.y-oldY);if(Math.abs(dx)>.1)player.dir=dx>0?1:-1;if(attackFlash<=0)aimAngle=Math.atan2(dy,dx);dirty=true;if(reveal())updateHud()}else player.moving=false;
  updateCombat(dt);
  const f=1-Math.exp(-dt*8);cam.x+=(player.x-cam.x)*f;cam.y+=(player.y-cam.y)*f;updateNearby();$('region').textContent=regionAt(player.x,player.y);$('mapIsland').textContent=sceneName().toUpperCase();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').classList.remove('visible')}
  saveTimer+=dt;if(saveTimer>2){saveTimer=0;if(dirty)save()}
  lastMini+=dt;if(lastMini>=.16){drawMap(mini);lastMini=0}
 }else if(mode==='title'){cam.x=camp.x+Math.sin(elapsed*.13)*85;cam.y=camp.y+Math.cos(elapsed*.1)*30}
}
function tick(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;pollGamepad(dt);simulate(dt);updateAudio();render(elapsed);requestAnimationFrame(tick)}
// Combat, merchants and the game-only currency economy.
function currentWeapon(){return weapons.find(w=>w.id===state.equipped)||weapons[0]}
function updateCombatHud(){
 const w=currentWeapon(),hp=Math.ceil(state.hp),rank=playerRank(),key=[hp,maxHp(),state.coins,w.id,rank,state.xp,state.potions,skillPoints(),state.build.pending.length,Math.floor(stamina),Math.ceil(poisonTimer),boss?Math.ceil(boss.hp):0,boss?.life,boss?.phase,boss?.shield,boss?remainingObjective(boss):0,boss?.mode==='eclipse'?Math.ceil(boss.exposeTime||0):0,boss&&dist(player,sanctuary)<=420?'near':'far'].join('/');
 if(key===lastCombatHud)return;lastCombatHud=key;
 $('hpValue').textContent=hp+' / '+maxHp();$('healthBar').style.width=(state.hp/maxHp()*100)+'%';$('heroRank').textContent='LV '+rank;$('xpBar').style.width=(rank>=MAX_RANK?100:clamp((state.xp-45*(rank-1)*(rank-1))/(45*(rank*rank-(rank-1)*(rank-1)))*100,0,100))+'%';$('staminaBar').style.width=stamina+'%';$('potionCount').textContent=state.potions+' / '+MAX_POTIONS;$('progressionBadge').textContent=skillPoints()+state.build.pending.length||'';$('progressionBadge').hidden=!skillPoints()&&!state.build.pending.length;$('potionButton').disabled=state.potions<=0||state.hp>=maxHp()&&poisonTimer<=0;$('statusEffect').textContent=poisonTimer>0?'POISONED':'';$('bossHud').hidden=!boss||!state.bossActive||dist(player,sanctuary)>420;if(boss&&state.bossActive){
  $('bossName').textContent=chapter().guardian+' · LV '+boss.stats.level;
  $('bossHP').textContent=boss.shield?'INVINCIBLE':Math.ceil(boss.hp)+' / '+boss.maxHp;
  $('bossStatus').textContent=bossStatus(boss);$('bossHud').classList[boss.shield?'add':'remove']('shielded');
  for(let i=1;i<=3;i++){$('bossLifeSlot'+i).hidden=i>boss.lives;$('bossLife'+i).style.width=(i<boss.life?0:i>boss.life?100:clamp(boss.hp/boss.maxHp*100,0,100))+'%'}
 }
 $('coins').textContent=state.coins.toLocaleString('en-US');$('weaponsButton').title='Equipped: '+w.name;
}
function makeEnemies(){
 const list=[];
 for(const [tx,ty,kind] of spawnSpec){
  const home=point(tx,ty);let chosen=null;
  for(let r=0;r<=7&&!chosen;r++){
   for(let i=0;i<Math.max(1,r*8);i++){
    const a=2*Math.PI*i/Math.max(1,r*8),x=home.x+Math.cos(a)*r*12,y=home.y+Math.sin(a)*r*12;
    if(isWalkable(x,y,true)&&!camps.some(p=>dist({x,y},p)<(scene==='overworld'?SAFE_RADIUS+35:120))&&dist({x,y},sanctuary)>180&&places.every(p=>dist({x,y},p)>48)&&list.every(p=>dist({x,y},p)>33)){chosen={x,y};break}
   }
  }
  if(chosen){const k=enemyStats(kind,chosen);list.push({...chosen,homeX:chosen.x,homeY:chosen.y,type:'enemy',kind,stats:k,hp:k.hp,maxHp:k.hp,respawn:0,windup:0,cooldown:rand(tx,ty,33)*.5,flash:0,dir:1,active:false,seed:rand(tx,ty,43),move:0})}
 }
 return list;
}
function safeAt(x,y){return camps.some(p=>Math.hypot(x-p.x,y-p.y)<(scene==='overworld'?SAFE_RADIUS:96))}
function nearestCamp(){return camps.filter(p=>scene!=='overworld'||p.stage<=progressStage()&&(p.stage===1||state.gates.includes(GATES[p.stage-2].id))).reduce((best,p)=>dist(player,p)<dist(player,best)?p:best,camp)}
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
 if(mode!=='play'||hurtCooldown>0||dashTimer>0||safeAt(player.x,player.y))return;
 playSound("impact");amount=damageTaken(amount);state.hp=Math.max(0,state.hp-amount);hurtCooldown=.7;dirty=true;floatText(player.x,player.y-36,'−'+amount,'#ffa69a');
 if(state.hp===0){
  state.deaths++;state.hp=maxHp();setPotions(null,Math.max(state.potions,1));poisonTimer=0;stamina=100;dashTimer=0;const home=nearestCamp();player.x=home.x;player.y=home.y+(scene==='overworld'?64:-64);player.moving=false;cam.x=player.x;cam.y=player.y;
  keys.clear();attackHeld=false;clearPadActions();resetStick();projectiles.length=0;effects.length=0;
  for(const e of enemies)if(e.hp>0&&!e.ward&&e.kind!=='boss')resetEnemy(e);if(boss&&state.bossActive)resetBoss(boss,true)
  hurtCooldown=1.5;attackCooldown=.3;reveal();updateHud();save();
  toast('You fell in the wilds. Your coins and weapons are safe.');
 }else updateCombatHud();
}
function attack(){
 if(mode!=='play')return;if(attackCooldown>0)return;
 playSound("sword");const w=currentWeapon(),damage=damageValue(w);let target=null,d=Infinity;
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
  if(mode!=='play')break;if(e.hp<=0||dist(player,e)>w.range+(e.kind==='boss'?24:5))continue;
  const direction=Math.atan2(e.y-player.y,e.x-player.x),delta=Math.atan2(Math.sin(direction-aimAngle),Math.cos(direction-aimAngle)),arc=w.kind==='axe'?1.48:w.kind==='spear'?.52:1.04;
  if(Math.abs(delta)<=arc)hitEnemy(e,damage,aimAngle);
 }
}
function updateCombat(dt){
 attackCooldown=Math.max(0,attackCooldown-dt);attackFlash=Math.max(0,attackFlash-dt);hurtCooldown=Math.max(0,hurtCooldown-dt);
 const safe=safeAt(player.x,player.y);stamina=Math.min(100,stamina+28*(1+bonus('stamina'))*dt);
 if(poisonTimer>0){poisonTimer=Math.max(0,poisonTimer-dt);poisonTick-=dt;if(poisonTick<=0){poisonTick=1;damagePlayer(4)}}
 if(safe){poisonTimer=0;if(state.hp<maxHp()){state.hp=Math.min(maxHp(),state.hp+24*dt);dirty=true}}
 if(mode==='play'&&(attackHeld||keys.has(' ')||pad.attack))attack();if(mode!=='play')return;
 for(const e of enemies){
  if(e.kind!=='boss'&&!e.ward&&e.hp>0&&!e.active&&dist(player,e)>650&&Math.hypot(e.x-e.homeX,e.y-e.homeY)<3)continue;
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
  if(mode!=='play')break;if(p.life<=0)continue;const old={x:p.x,y:p.y};p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  if(!landAt(p.x,p.y)||adventureBlocked(p.x,p.y)){p.life=0;continue}
  if(p.kind==='orb'){
   if(safeAt(p.x,p.y)){p.life=0;continue}
   for(const a of allActors())if(lineDistance(a.x,a.y,old,p)<12){if(p.poison)poisonActor(a);damageActor(a,p.damage);p.life=0;break}
  }else{
   for(const e of enemies){if(mode!=='play')break;if(e.hp>0&&!p.pierced.has(e)&&lineDistance(e.x,e.y,old,p)<(e.kind==='boss'?29:15)){p.pierced.add(e);hitEnemy(e,p.damage,Math.atan2(p.vy,p.vx));if(p.pierced.size>=2){p.life=0;break}}}
  }
 }
 projectiles=projectiles.filter(p=>p.life>0);
 let collected=0;
 state.drops=state.drops.filter(d=>{if(allActors().some(a=>dist(a,d)<29)){collected+=d.amount;floatText(d.x,d.y-12,'+'+d.amount+' coins','#f3d387');return false}return true});
 if(collected){playSound("coins");state.coins+=collected;updateCombatHud();save()}
 for(const fx of effects){fx.life-=dt;if(fx.kind==='text')fx.y-=24*dt}
 effects=effects.filter(fx=>fx.life>0);updateCombatHud();
}
function moneyBanner(label='Your coins'){return '<div class="money-banner"><span>'+label+'</span><strong>◈ '+state.coins.toLocaleString('en-US')+'</strong></div>'}
function weaponRow(w,shopMode){
 const owned=state.owned.includes(w.id),equipped=state.equipped===w.id,disabled=equipped||!owned&&(!shopMode||w.loot||progressStage()<(w.stage||1)||state.coins<w.cost);
 const label=equipped?'Equipped':owned?'Equip':shopMode?(w.loot?'Loot chest':progressStage()<(w.stage||1)?'Region '+w.stage:'◈ '+w.cost):'Not owned';
 return '<div class="weapon-row"><div class="weapon-glyph" style="color:'+w.color+'">'+w.icon+'</div><div class="weapon-detail"><h3>'+w.name+'</h3><p>'+w.desc+'</p><div class="weapon-stats"><span>'+damageValue(w)+' DMG</span><span>'+w.range+' RANGE</span><span>'+attackTime(w).toFixed(2)+'s</span></div></div><button class="weapon-action'+(owned?' owned':'')+'" id="weapon-'+w.id+'"'+(disabled?' disabled':'')+'>'+label+'</button></div>';
}
function buyOrEquip(id){
 const w=weapons.find(a=>a.id===id);if(!w)return false;
 if(!state.owned.includes(id)){
  if(mode!=='shop'||w.loot||progressStage()<(w.stage||1)||state.coins<w.cost)return false;
  state.coins-=w.cost;state.owned.push(id);
 }
 state.equipped=id;updateCombatHud();save();return true;
}
function renderWeapons(shopMode){
 const list=shopMode?weapons:weapons.filter(w=>state.owned.includes(w.id));
 $('panelContent').innerHTML=moneyBanner()+ '<p class="note">'+(shopMode?'Defeat creatures and collect their dropped coins. Purchased weapons are yours permanently.':'Choose any of your owned weapons. More weapons are available at the camp shop.')+'</p>'+ (shopMode?'<div class="supply-row"><div><h3>Healing potion</h3><p>Restore '+Math.round(healFraction()*100)+'% of max health · '+state.potions+' / '+MAX_POTIONS+' carried</p></div><button class="weapon-action" id="buyPotion"'+(state.coins<POTION_PRICE||state.potions>=MAX_POTIONS?' disabled':'')+'>◈ '+POTION_PRICE+'</button></div>':'')+list.map(w=>weaponRow(w,shopMode)).join('');
 if(shopMode)$('buyPotion').onclick=()=>{if(state.coins>=POTION_PRICE&&state.potions<MAX_POTIONS){state.coins-=POTION_PRICE;addPotions(null,1);save();updateCombatHud();renderWeapons(true)}};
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
  }else contents+='<p class="note">No new discoveries to review. Explore the regions and dungeons for rare loot chests.</p>';
 }
 const cap=ENEMY_CAPS[stageAt(player.x,player.y)-1];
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
 if(e.kind==='boss'){drawBoss(e,time);return}
 if(['scarab','sandseer','dunestalker','iceprowler','frostwisp','icegolem','thornbeast','spore','barkguard'].includes(e.kind)){drawRegionalEnemy(e,time);return}if(['stalker','venom','sentinel','cinderhound','ashmage','tidecrab'].includes(e.kind)){drawAdvancedEnemy(e,time);return}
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
 const stage=scene==='overworld'?CHAPTERS.findIndex(c=>c.name===region)+1:worldStage,base=SURFACE_PALETTES[stage-1]||SURFACE_PALETTES[0];return scene==='overworld'?base:{...base,ground:DUNGEON_PALETTES[stage-1]};
}
function enemyLevel(at){
 const top=Math.min(playerRank(),capAt(at));
 const x=at.homeX??at.x,y=at.homeY??at.y;
 return Math.max(1,top-(rand(x/TILE,y/TILE,123)<.4?1:0))
}
function enemyStats(kind,at,level=enemyLevel(at)){
 const base=enemyKinds[kind],l=clamp(Math.floor(level),1,capAt(at)),scale=1+(l-1)*.12;
 return {...base,level:l,hp:Math.round(base.hp*scale),damage:Math.round(base.damage*(1+(l-1)*.085)),speed:base.speed*(1+Math.min(.22,(l-1)*.012)),reward:Math.round(base.reward*(1+(l-1)*.035)),xp:Math.round((4+4*l+.45*l*l)*clamp(.65+base.reward/45,.8,1.2))};
}
function rescaleEnemy(e){const k=enemyStats(e.kind,e);e.stats=k;e.maxHp=k.hp;e.hp=k.hp}
function dash(){
 if(mode!=='play'||stamina<dashCost()||dashTimer>0)return false;
 const dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x+pad.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y+pad.y;
 dashAngle=Math.hypot(dx,dy)>.1?Math.atan2(dy,dx):aimAngle;stamina-=dashCost();dashTimer=.24;playSound("dash");
 effects.push({kind:'burst',x:player.x,y:player.y-8,life:.25,max:.25,color:'#cce3ea'});updateCombatHud();return true
}
function usePotion(){
 if(mode!=='play'||state.potions<=0)return false;
 if(state.hp>=maxHp()&&poisonTimer<=0){toast('Your health is already full.');return false}
 playSound("heal");addPotions(null,-1);const healed=Math.min(maxHp()-state.hp,Math.ceil(maxHp()*healFraction()));state.hp+=healed;poisonTimer=0;poisonTick=0;
 floatText(player.x,player.y-34,'+'+Math.ceil(healed)+' HP','#ace9b5');updateCombatHud();save();toast('Healing potion used.');return true
}
function openCrate(p){
 if(mode!=='play'||p.type!=='crate'||state.opened.includes(p.id))return false;
 // Every generated chest has a deterministic reward and may be collected exactly once.
 playSound("coins");state.opened.push(p.id);state.totalCrates++;state.coins+=p.coins;const potionLoot=addPotions(null,p.potions),runeFound=discoverRune(p.rune);gainXP(18*(p.stage||worldStage));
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
 if(e.shield==='storm')return Math.ceil(e.stormTime);if(e.shield==='eclipse')return 1;
 return 0
}
function bossStatus(e){
 if(e.shield==='wards')return 'Life '+e.life+' / '+e.lives+' · Shielded: defeat '+remainingObjective(e)+(e.style==='mirage'?' Mirror Sentry':' Oathguard')+(remainingObjective(e)===1?'':'s');
 if(e.shield==='seals')return 'Life '+e.life+' / '+e.lives+' · Cleanse '+remainingObjective(e)+(e.style==='roots'?' root anchor':' tidal seal')+(remainingObjective(e)===1?'':'s')+' (E / Interact)';
 if(e.mode==='eclipse')return e.shield?'Eclipse shield · Kindle the glowing brazier (Interact)':'Exposed · '+Math.ceil(e.exposeTime||0)+'s to strike';
 if(e.shield==='storm')return (e.style==='frost'?'Blizzard ':'Firestorm ')+(e.phase-1)+' / 2 · '+remainingObjective(e)+'s · Stay within the ring';
 return e.mode==='storm'?'Fury phase '+e.phase+' / 3':'Life '+e.life+' / '+e.lives;
}
function bossNotice(msg){toast(msg)}
function fireOrb(e,angle,damage,color,poison=false,speed=170){projectiles.push({x:e.x+Math.cos(angle)*18,y:e.y+Math.sin(angle)*18,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1.75,kind:'orb',damage,color,poison,source:e.ward?'ward':e.kind})}
function clearBossSummons(){
 enemies=enemies.filter(q=>!q.ward);
 // Also cancel any outstanding guardian/ward projectiles, including those being iterated this tick.
 for(const p of projectiles)if(p.source==='boss'||p.source==='ward')p.life=0;
 projectiles=projectiles.filter(p=>p.life>0)
}
function makeBoss(size=1){
 // Use the declared chapter RGB color; an undefined glow color aborts Canvas rendering.
 const ch=chapter(),partySize=clamp(Math.floor(size)||1,1,4),hp=Math.round(ch.bossHp*(1+.4*(partySize-1))),k={...enemyKinds.boss,name:ch.guardian,hp,damage:ch.bossDamage,color:/^#[0-9a-f]{6}$/i.test(ch.color)?ch.color:enemyKinds.boss.color,reward:ch.bossReward,xp:ch.bossXP,level:ENEMY_CAPS[worldStage-1]};
 const x=sanctuary.x,y=sanctuary.y-45;
 return {x,y,homeX:x,homeY:y,type:'enemy',kind:'boss',stats:k,hp,maxHp:hp,respawn:0,windup:0,cooldown:1.1,flash:0,dir:1,active:true,seed:0,move:0,pattern:0,targetX:x,targetY:y,phase:1,life:1,lives:ch.bossLives,mode:ch.bossMode,style:ch.bossStyle||ch.bossMode,partySize,shield:'',seals:[],zones:[],stormTime:0,exposeTime:0,eclipseRound:0,brazier:null,retreat:false};
}
function spawnBoss(){
 if(boss&&state.bossActive)return boss;
 boss=makeBoss(1);enemies.push(boss);return boss
}
function resetBoss(e,retreat=false){
 clearBossSummons();Object.assign(e,makeBoss(1),{retreat});if(e.mode==='eclipse')raiseEclipse(e);updateCombatHud()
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
 const k={...base,name:e.style==='mirage'?'Mirror Sentry':'Oathguard',hp,damage:Math.max(1,Math.round(base.damage*.86)),color:'#d8c6f4',reward:0,xp:0};
 return {...at,homeX:at.x,homeY:at.y,ward:true,slot,type:'enemy',kind,stats:k,hp,maxHp:hp,respawn:Infinity,windup:0,cooldown:.8+slot*.12,flash:0,dir:1,active:true,seed:slot*.17,move:0}
}
function beginBossShield(e){
 clearBossSummons();e.shield=e.mode;e.windup=0;e.cooldown=.95;e.zones=[];e.pattern=0;e.x=e.homeX;e.y=e.homeY;e.seals=[];
 if(e.mode==='wards'){
  const count=e.life+1+(e.style==='mirage'?1:0)+Math.floor((e.partySize-1)/2),kinds=e.style==='mirage'?['sandseer','scarab','dunestalker']:e.life===1?['stone','stalker','wraith']:['sentinel','stalker','stone','wraith'];
  for(const [i,at] of arenaSites(count).entries())enemies.push(makeWard(e,at,kinds[i%kinds.length],enemyLevel(at),i));
  if(!remainingObjective(e)){endBossShield(e);return}
  bossNotice(e.style==='mirage'?'Mirage barrier! Shatter every Mirror Sentry.':'Shield raised! Defeat every Oathguard to break it.')
 }else if(e.mode==='seals'){
  e.seals=arenaSites(3).map((q,i)=>({...q,id:'tidal-'+i,type:'bossSeal',name:e.style==='roots'?'Root anchor':'Tidal seal',done:false}));
  if(!e.seals.length){endBossShield(e);return}
  bossNotice(e.style==='roots'?'Root barrier! Cleanse each glowing anchor.':'Tidal barrier! Cleanse the glowing seals with Interact.')
 }else{
  e.phase++;e.stormTime=e.phase===2?12:16;bossNotice(e.style==='frost'?'Blizzard! Dodge ice lanes and falling crystals inside the ring.':'Firestorm! Dodge the meteors inside the glowing arena ring.')
 }
 updateCombatHud()
}
function endBossShield(e){
 if(!e.shield)return false;
 clearBossSummons();e.shield='';e.seals=[];e.zones=[];e.stormTime=0;e.windup=0;e.cooldown=1.2;e.pattern=0;
 if(e.mode!=='storm'){e.life++;e.phase=e.life;e.hp=e.maxHp}
 bossNotice(e.mode==='storm'?'Storm survived. The guardian is vulnerable!':'Shield broken! Life '+e.life+' of '+e.lives+' — stay alert.');updateCombatHud();return true
}
function cleanseSeal(a,id){
 if(!state.bossActive||boss?.shield!=='seals')return false;
 const seal=boss.seals.find(q=>q.id===id&&!q.done);if(!seal||dist(a,seal)>56)return false;
 seal.done=true;effects.push({kind:'burst',x:seal.x,y:seal.y-8,life:.65,max:.65,color:'#81e3ed'});
 if(!remainingObjective(boss))endBossShield(boss);else{bossNotice((boss.style==='roots'?'Root anchor':'Tidal seal')+' cleansed · '+remainingObjective(boss)+' remain.');updateCombatHud()}return true
}
function activateBoss(){
 if(scene==='overworld'||!state.puzzles['d'+worldStage]?.done||state.bossDefeated||state.bossActive||dist(player,sanctuary)>75)return false;
 state.bossActive=true;spawnBoss();if(boss.mode==='eclipse')raiseEclipse(boss);state.hp=Math.min(maxHp(),state.hp+Math.ceil(maxHp()*.3));setPotions(null,Math.max(state.potions,2));
 updateHud();save();bossNotice(chapter().guardian+' has awakened!');return true
}
function updateBoss(e,dt){
 if(mode!=='play'||!state.bossActive)return;
 const actors=allActors(),arenaDistance=Math.min(...actors.map(a=>dist(a,sanctuary)));
 e.flash=Math.max(0,e.flash-dt);e.cooldown=Math.max(0,e.cooldown-dt);e.move=Math.max(0,e.move-dt);
 if(arenaDistance>340){if(!e.retreat){resetBoss(e,true);bossNotice('The encounter reset when you retreated.')}return}
 e.retreat=false;
 if(e.mode==='eclipse'&&!e.shield){e.exposeTime=Math.max(0,e.exposeTime-dt);if(e.exposeTime<=0)raiseEclipse(e)}
 if(e.shield==='wards')return; // The Warden's shield is powered exclusively by the summoned enemies.
 if(e.shield==='storm'){
  if(actors.some(a=>dist(a,sanctuary)<=170)){e.stormTime=Math.max(0,e.stormTime-dt);if(e.stormTime<=0){endBossShield(e);return}}
  else if(e.windup<=0&&actors.every(a=>dist(a,sanctuary)>220))return; // Leaving the ring pauses the countdown without cancelling active meteors.
 }
 const target=nearestActor(e),phase=bossPhase(e),pd=dist(target,e),damage=Math.round(e.stats.damage*(1+.12*(phase-1)));
 if(e.windup>0){
  e.windup=Math.max(0,e.windup-dt);
  if(e.windup<=0){
   e.cooldown=e.shield==='storm'?.36:e.shield==='seals'?.60:phase===1?1.03:phase===2?.79:.60;
   if(e.attackType==='beam'){
    for(const z of e.zones){effects.push({kind:'strike',x:z.x,y:z.y,range:32,life:.36,max:.36,color:e.stats.color});for(const a of actors)if(Math.abs(a.x-z.x)<=z.w/2&&Math.abs(a.y-z.y)<=z.h/2)damageActor(a,damage)}e.zones=[];
   }else if(e.attackType==='slam'){
    const r=phase===3?126:108;effects.push({kind:'strike',x:e.x,y:e.y,range:r,life:.38,max:.38,color:e.stats.color});for(const a of actors)if(dist(a,e)<r)damageActor(a,damage);
   }else if(e.attackType==='undertow'){
    const r=72;effects.push({kind:'strike',x:e.x,y:e.y,range:r,life:.36,max:.36,color:e.stats.color});for(const a of actors)if(dist(a,e)<r)damageActor(a,Math.round(damage*.85));
    for(let i=0;i<8;i++)fireOrb(e,i*Math.PI/4+e.pattern*.2,Math.round(damage*.5),e.stats.color,false,170)
   }else if(e.attackType==='meteor'){
    const zones=e.zones.slice();e.zones=[];for(const z of zones)effects.push({kind:'strike',x:z.x,y:z.y,range:z.r,life:.42,max:.42,color:e.stats.color});
    for(const a of actors)if(zones.some(z=>dist(a,z)<z.r))damageActor(a,Math.round(damage*.9))
   }else if(e.attackType==='nova'){
    const count=e.mode==='seals'?12+phase*2:e.mode==='eclipse'?10+phase*2:8+phase*2,rotation=e.pattern*.32;
    for(let i=0;i<count;i++)fireOrb(e,rotation+i*Math.PI*2/count,Math.round(damage*.57),e.stats.color,false,145+phase*14)
   }else{
    const a=Math.atan2(e.targetY-e.y,e.targetX-e.x),offsets=e.mode==='seals'?(phase===1?[-.32,0,.32]:[-.6,-.3,0,.3,.6]):phase===1?[0]:phase===2?[-.25,0,.25]:[-.43,-.21,0,.21,.43];
    for(const off of offsets)fireOrb(e,a+off,Math.round(damage*.68),e.stats.color,false,185+phase*14)
   }
  }return
 }
 if(!e.shield&&e.mode!=='seals'&&e.mode!=='eclipse'&&pd>110&&dist(e,sanctuary)<155)moveEnemy(e,target.x-e.x,target.y-e.y,(58+phase*12+worldStage*6)*dt);
 if(e.cooldown<=0&&(pd<320||e.shield==='storm')){
  e.pattern++;
  if(e.mode==='eclipse')e.attackType=e.pattern%2?'beam':'nova';
  else if(e.style==='mirage'&&!e.shield)e.attackType=e.pattern%3===0?'beam':e.pattern%2?'volley':'nova';
  else if(e.style==='frost')e.attackType=e.pattern%2?'beam':'meteor';
  else if(e.style==='roots')e.attackType=e.pattern%3===0?'beam':pd<65?'undertow':e.pattern%2?'nova':'volley';
  else if(e.shield==='storm')e.attackType='meteor';
  else if(e.mode==='wards')e.attackType=pd<120&&e.pattern%3!==0?'slam':e.pattern%2?'volley':'nova';
  else if(e.mode==='seals')e.attackType=pd<54?'undertow':e.pattern%2?'volley':'nova';
  else e.attackType=e.pattern%3===0?'meteor':pd<120?'slam':'nova';
  e.targetX=target.x;e.targetY=target.y;e.dir=target.x>=e.x?1:-1;
  e.windup=e.attackType==='beam'?1.0:e.attackType==='meteor'?.88:e.attackType==='slam'?.85:.78;
  if(e.attackType==='beam'){const vertical=e.pattern%4===1;e.zones=[{x:vertical?target.x:sanctuary.x,y:vertical?sanctuary.y:target.y,w:vertical?48:350,h:vertical?350:48}];if(e.hp<e.maxHp*.5||e.style==='frost'&&e.shield)e.zones.push({x:vertical?sanctuary.x:target.x,y:vertical?target.y:sanctuary.y,w:vertical?350:48,h:vertical?48:350})}
  if(e.attackType==='meteor'){
   e.zones=actors.filter(a=>dist(a,sanctuary)<220).map(a=>({x:a.x,y:a.y,r:e.phase===3?52:45}));
   // In the final firestorm, alternate a second circle towards the arena center.
   if(e.shield==='storm'&&e.phase===3&&e.pattern%2===0)e.zones.push({x:sanctuary.x,y:sanctuary.y,r:58})
  }
 }
}
function drawEncounterGround(e,time){
 if(e.mode==='eclipse'||['mirage','frost','roots'].includes(e.style)){if(e.shield==='eclipse'&&e.brazier){const p=e.brazier;ellipse(c,p.x,p.y,25,13,'#6f657e');rect(c,p.x-8,p.y-22,16,24,'#85758e');glow(p.x,p.y-28,44,'#ffd78088');poly(c,[[p.x-13,p.y-22],[p.x,p.y-45+Math.sin(time*7)*4],[p.x+13,p.y-22]],'#ffbd6a');labelPlace(p,p.x,p.y-55)}if(e.windup>0&&e.attackType==='beam')for(const z of e.zones){rect(c,z.x-z.w/2,z.y-z.h/2,z.w,z.h,e.stats.color+'4f');rect(c,z.x-z.w/2,z.y-z.h/2,z.w,3,e.stats.color);rect(c,z.x-z.w/2,z.y+z.h/2-3,z.w,3,e.stats.color)}}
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
function raiseEclipse(e){e.shield='eclipse';e.exposeTime=0;e.eclipseRound=(e.eclipseRound||0)+1;const sites=arenaSites(4),p=sites[(e.eclipseRound-1)%sites.length]||{x:sanctuary.x+95,y:sanctuary.y+45};e.brazier={...p,id:'eclipse-brazier',type:'eclipseBrazier',name:'Flameward brazier'};e.cooldown=.7;bossNotice('Eclipse shield! Kindle the glowing brazier with Interact.');updateCombatHud()}
function kindleEclipse(p){if(!boss||boss.mode!=='eclipse'||boss.shield!=='eclipse'||p!==boss.brazier||!hasAbility('flameward')||dist(player,p)>56)return false;boss.shield='';boss.exposeTime=14;boss.brazier=null;boss.windup=0;boss.zones=[];boss.cooldown=1;bossNotice('The Harbinger is exposed for 14 seconds!');updateCombatHud();return true}
function completeBoss(){
 if(state.bossDefeated||scene==='overworld')return;
 state.bossDefeated=true;state.bossActive=false;clearBossSummons();if(boss){boss.shield='';boss.seals=[];boss.zones=[];boss.brazier=null}state.hp=maxHp();addPotions(null,2);state.defeated.push(worldStage);state.history=state.defeated.map(level=>({level}));
 if(worldStage===7){state.win=state.lit.length===6;updateHud();save();if(state.win)showVictory();return}
 const ability=chapter().ability;if(!hasAbility(ability))state.abilities.push(ability);updateHud();save();openPanel(chapter().guardian+' defeated','KEEPER ART ACQUIRED','<div class="victory-crest">✦</div><p>'+chapter().victory+'</p><div class="chapter-next"><span>NEW ABILITY</span><h3>'+ABILITIES[ability].name+'</h3><p>'+ABILITIES[ability].desc+'</p></div><p>The guardian is defeated. Walk to the lantern at the northern end of the chamber and press Interact to light it.</p><div class="panel-actions"><button class="primary" id="bossDone">To the lantern <span>→</span></button></div>');$('bossDone').onclick=closePanel;
}
// Skippable, original chapter cinematics; their presentation never gates progress.
function openingAnimation(){return '<div class="opening-cinematic" role="img" aria-label="The sun is swallowed by an eclipse and six lanterns fade"><i class="opening-sun"></i><i class="opening-moon"></i><div class="opening-hills"></div><div class="opening-lights"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>'}
function lanternAnimation(stage,color){return '<div class="lantern-cinematic lantern-stage-'+stage+'" style="--lantern-light:'+color+'" role="img" aria-label="'+['Verdant','Tidal','Ember','Solar','Aurora','Heartroot'][stage-1]+' Lantern ignites"><div class="lantern-halo"></div><div class="lantern-flame"></div><div class="lantern-frame"><i></i><i></i><i></i></div><div class="lantern-particles">'+Array.from({length:12},(_,i)=>'<i style="--angle:'+30*i+'deg;--delay:'+i*.065+'s"></i>').join('')+'</div></div>'}
function showChapterIntro(){openPanel('The lost dawn','THE LANTERN WILDS',openingAnimation()+'<p>Six lanterns lie hidden in the guardians’ dungeons. The eclipse has swallowed the roads. Seek Keeper Sable in Verdant Reach to learn the first keeper art, solve the old mechanisms, and restore the light.</p><p>Explore a single connected continent. Discover new abilities and return to earlier places to uncover their secrets. Use the map and journal whenever you need direction.</p><div class="panel-actions"><button class="primary" id="beginChapter">Begin journey <span>→</span></button><button class="secondary" id="introGuide">How to play</button></div>');$('beginChapter').onclick=closePanel;$('introGuide').onclick=()=>showGuide('play')}
function formatTime(seconds){const m=Math.floor(seconds/60);return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'}
function showVictory(){if(!state.win)return;openPanel('The last dawn','VICTORY · THE LANTERN WILDS','<div class="victory-crest">✦</div><p class="victory-text">'+CHAPTERS[6].victory+'</p><div class="victory-stats"><div><b>'+state.defeated.length+'/7</b><span>GUARDIANS</span></div><div><b>'+state.lit.length+'/6</b><span>LANTERNS</span></div><div><b>'+formatTime(state.playSeconds)+'</b><span>PLAY TIME</span></div><div><b>'+state.totalCrates+'</b><span>LOOT CHESTS</span></div><div><b>'+state.kills+'</b><span>ENEMIES SLAIN</span></div><div><b>'+playerRank()+'</b><span>PLAYER LEVEL</span></div></div><p class="note">Your campaign is complete. Continue exploring the connected world, or return to the title to start a new adventure.</p><div class="panel-actions"><button class="primary" id="finish">Keep exploring</button><button class="secondary" id="victoryTitle">Return to title</button></div>','play','victory');$('finish').onclick=closePanel;$('victoryTitle').onclick=()=>{save();$('continue').hidden=false;setMode('title')}}

function drawRegionalEnemy(e,time){
 const x=e.x,y=e.y,k=e.stats,col=e.flash>0?'#fff5cd':k.color,b=Math.sin(time*9+e.seed*8)*2;
 shadow(c,x,y,17);
 if(e.kind==='scarab'){ellipse(c,x,y-10+b,17,13,'#755c3f');ellipse(c,x,y-14+b,13,11,col);line(c,[{x,y:y-23+b},{x,y:y-3+b}],'#916b48',2);for(let i=0;i<3;i++){const dy=i*6;line(c,[{x:x-10,y:y-17+dy},{x:x-21,y:y-22+dy},{x:x-24,y:y-15+dy}], '#947147',3);line(c,[{x:x+10,y:y-17+dy},{x:x+21,y:y-22+dy},{x:x+24,y:y-15+dy}], '#947147',3)}circle(c,x,y-26+b,6,'#a78855');circle(c,x-3,y-28+b,2,'#fff0aa');circle(c,x+3,y-28+b,2,'#fff0aa')}
 else if(e.kind==='sandseer'){poly(c,[[x-9,y-38+b],[x-24,y+2],[x+24,y+2],[x+9,y-38+b]],'#886343');poly(c,[[x-14,y-28+b],[x,y-48+b],[x+14,y-28+b]],col);rect(c,x-7,y-29+b,14,9,'#432f28');rect(c,x-6,y-26+b,4,2,'#fcebb4');rect(c,x+2,y-26+b,4,2,'#fcebb4');circle(c,x+23,y-13+b,7,col);glow(x+23,y-13+b,25,'#f4cf7744')}
 else if(e.kind==='dunestalker'||e.kind==='iceprowler'||e.kind==='thornbeast'){
  const ice=e.kind==='iceprowler',thorn=e.kind==='thornbeast',d=e.dir,body=ice?'#678da6':thorn?'#4a7547':'#9c704a';
  ellipse(c,x,y-10+b,21,11,body);ellipse(c,x+13*d,y-16+b,12,10,col);poly(c,[[x+5*d,y-21+b],[x+11*d,y-34+b],[x+19*d,y-20+b]],col);poly(c,[[x-13*d,y-12+b],[x-32*d,y-20+b],[x-19*d,y-7+b]],body);
  for(let i=0;i<3;i++)rect(c,x-13+i*11,y-3,5,8,body);circle(c,x+16*d,y-17+b,2,'#fff0b0');
  if(ice||thorn)for(let i=0;i<4;i++){const dx=x-16+i*8;poly(c,[[dx-4,y-15+b],[dx,y-30+b],[dx+4,y-15+b]],col)}
 }else if(e.kind==='frostwisp'){const by=y-16+b*2;glow(x,by,32,'#a9e3fa55');poly(c,[[x,by-26],[x+15,by-3],[x+8,by+12],[x-8,by+12],[x-15,by-3]],col);poly(c,[[x,by-19],[x+8,by-3],[x,by+8],[x-8,by-3]],'#e5fbff');for(let i=0;i<3;i++){const a=time*1.6+i*Math.PI*2/3;circle(c,x+Math.cos(a)*25,by+Math.sin(a)*16,3,'#ecfbff')}}
 else if(e.kind==='icegolem'){poly(c,[[x-23,y-22],[x-13,y-44],[x+13,y-44],[x+23,y-22],[x+17,y-5],[x-17,y-5]],'#6799b6');poly(c,[[x-17,y-27],[x,y-50],[x+17,y-27],[x+10,y-9],[x-10,y-9]],col);rect(c,x-11,y-30,22,6,'#315269');rect(c,x-7,y-28,4,2,'#f6fcff');rect(c,x+3,y-28,4,2,'#f6fcff');poly(c,[[x-24,y-6],[x-26,y-27],[x-17,y-35],[x-10,y-6]],col);poly(c,[[x+24,y-6],[x+26,y-27],[x+17,y-35],[x+10,y-6]],col)}
 else if(e.kind==='spore'){rect(c,x-5,y-21+b,10,26,'#6e7847');for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ellipse(c,x+Math.cos(a)*11,y-24+b+Math.sin(a)*10,11,7,col)}circle(c,x,y-24+b,7,'#6c874b');for(let i=0;i<4;i++){const a=time*.8+i*1.6;circle(c,x+Math.cos(a)*21,y-20+b+Math.sin(a)*16,2,'#e8e9a1')}glow(x,y-21,25,'#d0ed9444')}
 else {poly(c,[[x-15,y-44],[x-22,y-25],[x-16,y-8],[x-21,y+7],[x-4,y+3],[x,y-12],[x+4,y+3],[x+21,y+7],[x+16,y-8],[x+22,y-25],[x+15,y-44]],'#56684a');poly(c,[[x-15,y-42],[x,y-54],[x+15,y-42],[x+9,y-20],[x-9,y-20]],col);rect(c,x-10,y-36,20,7,'#324d35');rect(c,x-7,y-34,4,3,'#f3edb0');rect(c,x+3,y-34,4,3,'#f3edb0');line(c,[{x:x-13,y:y-27},{x:x-30,y:y-13}],'#627b4a',6);line(c,[{x:x+13,y:y-27},{x:x+30,y:y-13}],'#627b4a',6)}
 if(e.windup>0){c.strokeStyle='#ffbc85';c.lineWidth=1.5;c.beginPath();c.arc(x,y,k.ranged?20:k.range,0,Math.PI*2);c.stroke()}
 drawEnemyLabel(e,x,y-57,40);
}
function drawAdvancedEnemy(e,time){
 const x=e.x,y=e.y,k=e.stats,b=Math.sin(time*8+e.seed*5)*2,col=e.flash>0?'#fff0c8':k.color;
 shadow(c,x,y,e.kind==='sentinel'?22:14);
 if(e.kind==='tidecrab'){
  ellipse(c,x,y-9+b,17,12,'#4e7883');ellipse(c,x,y-14+b,13,9,col);for(let i=0;i<3;i++){rect(c,x-19-i*2,y-2-i*3,11,3,'#789ba4');rect(c,x+8+i*2,y-2-i*3,11,3,'#789ba4')}circle(c,x-18,y-11+b,8,col);circle(c,x+18,y-11+b,8,col);rect(c,x-6,y-23+b,3,8,'#9ccfdb');rect(c,x+3,y-23+b,3,8,'#9ccfdb');circle(c,x-5,y-23+b,2,'#172a33');circle(c,x+5,y-23+b,2,'#172a33');
 }else if(e.kind==='cinderhound'){
  ellipse(c,x,y-9+b,20,11,'#66484c');ellipse(c,x+e.dir*12,y-17+b,11,9,col);poly(c,[[x+e.dir*9,y-22+b],[x+e.dir*4,y-36+b],[x+e.dir*18,y-23+b]],'#f6b780');rect(c,x-e.dir*17,y-5,6,9,'#46373c');rect(c,x+e.dir*11,y-5,6,9,'#46373c');circle(c,x+e.dir*16,y-17+b,2,'#ffecb3');glow(x-e.dir*12,y-12+b,25,'#f3985260');
 }else if(e.kind==='ashmage'){
  poly(c,[[x-9,y-31+b],[x-24,y-5],[x-13,y+1],[x+16,y+1],[x+22,y-5],[x+9,y-31+b]],'#5b4066');poly(c,[[x-15,y-28+b],[x,y-45+b],[x+15,y-28+b]],col);rect(c,x-7,y-29+b,14,9,'#382b48');rect(c,x-5,y-26+b,3,2,'#f8e6ff');rect(c,x+2,y-26+b,3,2,'#f8e6ff');circle(c,x+24,y-14+b,6,col);glow(x+24,y-14+b,23,'#dca4ff70');
 }else if(e.kind==='stalker'){ 
  ellipse(c,x,y-9+b,16,10,col);poly(c,[[x-10,y-14+b],[x-18,y-25+b],[x-2,y-17+b]],'#9d674c');poly(c,[[x+2,y-17+b],[x+18,y-25+b],[x+10,y-14+b]],'#9d674c');rect(c,x-7,y-10+b,5,3,'#493638');rect(c,x+2,y-10+b,5,3,'#493638');rect(c,x-11,y-1,7,5,'#423d39');rect(c,x+4,y-1,7,5,'#423d39');
 }else if(e.kind==='venom'||e.kind==='ashmage'){ 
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
 if(e.style==='mirage'){
  const b=Math.sin(time*3)*4;poly(c,[[x-42,y-8],[x-31,y-55+b],[x,y-93+b],[x+31,y-55+b],[x+42,y-8],[x,y+12]],'#805738');poly(c,[[x-26,y-28],[x,y-73+b],[x+26,y-28],[x,y-2]],col);circle(c,x,y-46+b,12,'#fcf1c0');circle(c,x,y-46+b,6,'#604235');for(let i=0;i<4;i++){const a=time*1.1+i*Math.PI/2,px=x+Math.cos(a)*53,py=y-40+Math.sin(a)*26;poly(c,[[px,py-15],[px+10,py],[px,py+15],[px-10,py]],'#eec47c');glow(px,py,22,'#ffcb7044')}
 }else if(e.style==='frost'){
  poly(c,[[x-40,y-9],[x-48,y-48],[x-24,y-73],[x-17,y-102],[x,y-83],[x+17,y-102],[x+24,y-73],[x+48,y-48],[x+40,y-9]],'#53748e');poly(c,[[x-26,y-45],[x,y-86],[x+26,y-45],[x+12,y-8],[x-12,y-8]],col);rect(c,x-13,y-48,26,8,'#31536e');rect(c,x-9,y-46,5,3,'#edffff');rect(c,x+4,y-46,5,3,'#edffff');poly(c,[[x-55,y-22],[x-43,y-62],[x-31,y-24],[x-38,y-4]],'#b6e0ef');poly(c,[[x+55,y-22],[x+43,y-62],[x+31,y-24],[x+38,y-4]],'#b6e0ef');glow(x,y-20,35,'#9bdef766')
 }else if(e.style==='roots'){
  poly(c,[[x-48,y+9],[x-28,y-38],[x-29,y-79],[x-9,y-67],[x,y-103],[x+12,y-70],[x+37,y-94],[x+30,y-37],[x+51,y+9],[x+12,y-3],[x,y+13],[x-12,y-3]],'#4e603d');poly(c,[[x-27,y-53],[x,y-79],[x+28,y-53],[x+16,y-15],[x-16,y-15]],col);rect(c,x-15,y-47,30,9,'#30482f');rect(c,x-10,y-45,6,3,'#fff5b4');rect(c,x+4,y-45,6,3,'#fff5b4');for(let i=0;i<5;i++){const a=i*.8+2;line(c,[{x,y:y-30},{x:x+Math.cos(a)*52,y:y+Math.sin(a)*28}], '#718f43',6)}glow(x,y-25,35,'#afea8055');
 }else if(e.mode==='eclipse'){
  const b=Math.sin(time*2.7)*5;poly(c,[[x,y-105+b],[x-49,y-42+b],[x-31,y+8+b],[x,y-15+b],[x+31,y+8+b],[x+49,y-42+b]],'#382e54');poly(c,[[x,y-90+b],[x-27,y-45+b],[x,y-22+b],[x+27,y-45+b]],'#9e83d1');glow(x,y-51+b,55,'#c7a6ff66');circle(c,x,y-54+b,22,'#171c35');circle(c,x-2,y-54+b,18,'#d7c7ff');circle(c,x+6,y-54+b,18,'#201e38');for(let i=0;i<5;i++){const a=time*.8+i*Math.PI*2/5;circle(c,x+Math.cos(a)*51,y-48+b+Math.sin(a)*31,4,col)}
 }else if(e.mode==='seals'){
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
 if(e.windup>0&&e.attackType!=='meteor'&&e.attackType!=='beam'){const r=e.attackType==='undertow'?72:e.attackType==='slam'?(phase===3?126:108):48;c.strokeStyle='#f18f7e';c.lineWidth=2;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();if(e.attackType==='slam'||e.attackType==='undertow')ellipse(c,x,y,r,r,e.attackType==='undertow'?'#86d5db40':'#e3775926');else if(e.attackType==='volley')line(c,[e,{x:e.targetX,y:e.targetY}],'#e7ac7d85',2);else{for(let i=0;i<8;i++){const a=i*Math.PI/4;line(c,[e,{x:x+Math.cos(a)*68,y:y+Math.sin(a)*68}],'#e7ac7d85',1)}}}
 if(e.shield){const color=e.shield==='storm'?'#ffbf8f':e.shield==='seals'?'#a1f0f7':'#d6c3ff';glow(x,y-38,77,color+'45');c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();c.ellipse(x,y-43,45,63,0,0,Math.PI*2);c.stroke();c.font='bold 11px system-ui';c.textAlign='center';c.fillStyle=color;c.fillText('INVINCIBLE',x,y-114)}
 else drawEnemyLabel(e,x,y-110,68);
}

// Character creation and co-operative play. The host owns the authoritative world.
function showCustomization(from='title'){
 let draft={...character};
 openPanel('Your wayfarer','CHARACTER CREATION','<div class="character-editor"><div class="character-preview"><canvas id="heroPreview" width="100" height="120" aria-label="Character preview"></canvas></div><div class="character-fields"><label>Character name<input id="characterName" maxlength="20" autocomplete="off"></label>'+Object.entries(APPEARANCE).map(([key,options])=>'<label>'+({skin:'Skin tone',coat:'Coat color',hair:'Hair color',style:'Hair / hood',trim:'Trim color'}[key])+'<select id="character-'+key+'">'+options.map(([label,value])=>'<option value="'+value+'">'+label+'</option>').join('')+'</select></label>').join('')+'</div></div><section id="padNameKeyboard" class="pad-name-keyboard" hidden aria-label="Character name keyboard"><output id="padNameValue"></output><div id="padNameKeys" class="pad-name-keys"></div><div class="pad-name-actions"><button id="padCase">abc</button><button id="padSpace">Space</button><button id="padErase">Erase</button><button id="padNameDone">Done</button></div></section><div class="panel-actions"><button class="primary" id="saveCharacter">Save character <span>→</span></button><button class="secondary" id="cancelCharacter">Cancel</button></div>',from,'customize');
 $('characterName').value=draft.name;
 const preview=$('heroPreview').getContext('2d');
 function redraw(){draft=cleanCharacter({...draft,name:$('characterName').value});preview.clearRect(0,0,100,120);preview.save();preview.scale(2.35,2.35);drawHero(preview,0,{x:21,y:44,dir:1,walk:0,moving:false},draft,weapons[0]);preview.restore()}
 $('characterName').oninput=redraw;
 for(const key of Object.keys(APPEARANCE)){$('character-'+key).value=draft[key];$('character-'+key).onchange=()=>{draft[key]=$('character-'+key).value;redraw()}}
 $('saveCharacter').onclick=()=>{character=cleanCharacter({...draft,name:$('characterName').value});try{localStorage.setItem(CHARACTER_SAVE,JSON.stringify(character))}catch{}closePanel()};
 $('cancelCharacter').onclick=closePanel;redraw();
}
$('customize').onclick=()=>showCustomization();
// Multiplayer is intentionally disabled for the single-player campaign release. The transport file is retained but not loaded.
function damageActor(a,amount){if(a===player)damagePlayer(amount)}
function poisonActor(a){if(a===player&&hurtCooldown<=0&&dashTimer<=0){poisonTimer=4;poisonTick=1}}

// Standard Gamepad API (Xbox/Steam Deck and PlayStation layouts). Keyboard and touch stay independent.
const pad={index:null,id:'',previous:[],x:0,y:0,attack:false,armed:false,leftReady:false,rightReady:false,attackBlocked:true,active:false,enabled:true,allowUnmapped:false,connected:false,diagnostic:'',device:null,focusId:'',focusEl:null,repeatDir:'',repeatTime:0,labels:null};
const PAD_XBOX={a:'A',b:'B',x:'X',y:'Y',lb:'LB',rb:'RB',lt:'LT',rt:'RT',start:'Menu'};
const PAD_PS={a:'×',b:'○',x:'□',y:'△',lb:'L1',rb:'R1',lt:'L2',rt:'R2',start:'Options'};
const PAD_DEADZONE=.20;
function stickVector(rawX,rawY){
 const x=Number.isFinite(rawX)?clamp(rawX,-1,1):0,y=Number.isFinite(rawY)?clamp(rawY,-1,1):0,n=Math.hypot(x,y);
 if(n<=PAD_DEADZONE)return {x:0,y:0};
 const magnitude=(Math.min(1,n)-PAD_DEADZONE)/(1-PAD_DEADZONE);
 return {x:x/n*magnitude,y:y/n*magnitude};
}
function gamepadButtons(g){return Array.from({length:17},(_,i)=>{const b=g.buttons?.[i];return typeof b==='number'?b>.55:!!(b?.pressed||b?.value>.55)})}
function padAxes(g,index){return stickVector(g.axes?.[index],g.axes?.[index+1])}
function padShape(g){return (g.axes?.length||0)>=4&&(g.buttons?.length||0)>=16}
function compatiblePad(g){return g.mapping==='standard'||(!g.mapping&&padShape(g)&&(pad.allowUnmapped||/xbox|xinput|dualshock|dualsense|playstation|wireless controller|054c|045e|steam virtual gamepad/i.test(g.id||'')))}
function getPads(){const getter=navigator.getGamepads||navigator.webkitGetGamepads;if(typeof getter!=='function')return null;return Array.from(getter.call(navigator)||[]).filter(g=>g&&g.connected!==false)}
function mobilePadFocus(){return Number(navigator.maxTouchPoints||0)>0&&(/iPhone|iPad|iPod|Android|Macintosh/i.test(navigator.userAgent||'')||window.matchMedia?.('(pointer: coarse)')?.matches)}
function updatePadConnected(connected){if(pad.connected===connected)return;pad.connected=connected;$('game').classList[connected?'add':'remove']('controller-connected');if(connected){resetStick();attackHeld=false}}
function showPadStatus(message,device=null,buttons=[],left={x:0,y:0},right={x:0,y:0}){
 pad.diagnostic=message;pad.device=device;
 if(mode!=='controller-settings')return;
 const name=device?String(device.id||'Unnamed controller'):'None';
 const input=device?(buttons.flatMap((v,i)=>v?[i]:[]).join(', ')||'none')+' · Left '+left.x.toFixed(2)+', '+left.y.toFixed(2)+' · Right '+right.x.toFixed(2)+', '+right.y.toFixed(2):'—';
 for(const [id,value] of [['padStatus',message],['padDevice',name],['padInput',input]]){const el=document.getElementById(id);if(el&&el.textContent!==value)el.textContent=value}
}
function showControllerSettings(from='title'){
 openPanel('Controller','SETTINGS','<p>Connect your controller with Bluetooth or USB, then press and release a button. Test your sticks and buttons below.</p><div class="puzzle-instruction"><b>Connection</b><p id="padStatus">Checking…</p><p id="padDevice"></p><p id="padInput" class="note"></p></div><div class="panel-actions"><button class="primary" id="controllerDone">Done</button><button class="secondary" id="controllerReset">Reconnect / reset inputs</button><button class="secondary" id="controllerToggle"></button><button class="secondary" id="controllerMapping"></button></div><p class="note">Only enable the fallback layout if your controller is detected without a standard mapping. Its button labels may differ. You can disable controller input to restore touch controls.</p>',from,'controller-settings');
 const refresh=()=>{$('controllerToggle').textContent=pad.enabled?'Use touch / keyboard instead':'Enable controller';$('controllerMapping').textContent=pad.allowUnmapped?'Fallback mapping: On':'Fallback mapping: Off'};
 $('controllerDone').onclick=closePanel;
 $('controllerReset').onclick=()=>{pad.enabled=true;suspendPad();pad.index=null;pad.id='';pad.previous=[];setPadPrompts(false);refresh()};
 $('controllerToggle').onclick=()=>{pad.enabled=!pad.enabled;suspendPad();pad.index=null;pad.id='';pad.previous=[];setPadPrompts(false);updatePadConnected(false);refresh()};
 $('controllerMapping').onclick=()=>{pad.allowUnmapped=!pad.allowUnmapped;suspendPad();pad.index=null;pad.id='';pad.previous=[];setPadPrompts(false);updatePadConnected(false);refresh()};
 refresh();showPadStatus(pad.diagnostic||'Press and release a controller button.',pad.device);
}
function gamepadLabel(g){return /playstation|dualshock|dualsense|wireless controller|054c|sony/i.test(g.id||'')&&!/xbox/i.test(g.id||'')?PAD_PS:PAD_XBOX}
function clearPadFocus(){if(pad.focusEl)pad.focusEl.classList.remove('pad-focus');pad.focusEl=null;pad.focusId=''}
function clearPadActions(){pad.x=pad.y=0;pad.attack=false;pad.attackBlocked=true;pad.repeatDir='';pad.repeatTime=0;clearPadFocus()}
function suspendPad(){clearPadActions();pad.armed=false;pad.leftReady=false;pad.rightReady=false}
function setPadPrompts(active,labels=PAD_XBOX){
 if(pad.active===active&&pad.labels===labels)return;
 pad.active=active;pad.labels=labels;
 if(!active)clearPadFocus();
 $('game').classList[active?'add':'remove']('gamepad-active');
 $('nearKey').textContent=active?labels.a:'E';$('potionLabel').textContent='✚';
 $('titleControls').textContent=active?'D-pad / stick Navigate · '+labels.a+' Select · '+labels.b+' Back':'Keyboard, touch & controller';
 $('padPanelHint').textContent='D-pad / stick Navigate · '+labels.a+' Select · '+labels.b+' Back · Right stick Scroll';
}
function keyboardOrPointer(){if(pad.active)setPadPrompts(false)}
function padKeyboard(){return mode==='customize'?document.getElementById('padNameKeyboard'):null}
function padKeyboardOpen(){const k=padKeyboard();return !!k&&!k.hidden}
function menuRoot(){return padKeyboardOpen()?padKeyboard():$(mode==='title'?'titlePanel':'panel')}
function menuOptions(){
 const root=menuRoot();
 return Array.from(root.querySelectorAll('button:not([disabled]), select:not([disabled]), input:not([disabled])')).filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));
}
function focusPad(el,scroll=true){
 if(!el)return;
 if(pad.focusEl&&pad.focusEl!==el)pad.focusEl.classList.remove('pad-focus');
 pad.focusEl=el;pad.focusId=el.id;el.classList.add('pad-focus');try{el.focus({preventScroll:true})}catch{try{el.focus()}catch{}}
 if(scroll)try{el.scrollIntoView({block:'nearest',inline:'nearest'})}catch{}
}
function ensurePadFocus(){
 const list=menuOptions();
 if(!list.length){clearPadFocus();return null}
 if(pad.focusEl&&list.includes(pad.focusEl))return pad.focusEl;
 const same=list.find(el=>el.id&&el.id===pad.focusId);
 // Keep a deliberate default on destructive confirmation, and resume a saved game by default.
 const preferred=mode==='title'?list.find(el=>el.id==='continue'):list.find(el=>el.id==='cancelNew');
 const first=same||preferred||list.find(el=>el.id!=='close')||list[0];
 focusPad(first);return first;
}
function cycleSelect(el,direction){
 if(!el.options.length)return;
 el.selectedIndex=(el.selectedIndex+direction+el.options.length)%el.options.length;
 el.dispatchEvent(new Event('change',{bubbles:true}));
}
function movePadFocus(dir){
 const current=ensurePadFocus(),list=menuOptions();if(!current)return;
 if((current.id.startsWith('touchSlider')||/^audio-(music|ambience|effects)$/.test(current.id))&&(dir==='left'||dir==='right')){if(dir==='left')current.stepDown?.();else current.stepUp?.();current.dispatchEvent(new Event('input',{bubbles:true}));return}
 if(current.tagName==='SELECT'&&(dir==='left'||dir==='right')){cycleSelect(current,dir==='left'?-1:1);return}
 const vertical=dir==='up'||dir==='down',sign=dir==='up'||dir==='left'?-1:1,r=current.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 let best=null,score=Infinity;
 for(const el of list){if(el===current)continue;const q=el.getBoundingClientRect(),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy,forward=sign*(vertical?dy:dx),side=Math.abs(vertical?dx:dy);
  if(forward<3)continue;
  const rank=forward+side*2.7;
  if(rank<score){score=rank;best=el}
 }
 // Tab-order fallback allows every enabled element to be reached, even in uneven grids.
 if(!best&&list.length>1){const i=list.indexOf(current);best=list[(i+sign+list.length)%list.length]}
 if(best)focusPad(best);
 else if(vertical)menuRoot().scrollTop+=sign*110;
}
// A small on-screen keyboard makes character naming possible without a physical keyboard.
function openPadName(){
 const keyboard=padKeyboard();if(!keyboard)return;
 keyboard.hidden=false;$('padNameValue').textContent=$('characterName').value||' ';
 let upper=true;
 const rebuild=()=>{
  const keys=Array.from(upper?'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789':'abcdefghijklmnopqrstuvwxyz0123456789');
  $('padNameKeys').innerHTML=keys.map((key,i)=>'<button type="button" class="pad-letter" id="padLetter'+i+'">'+key+'</button>').join('');
  for(let i=0;i<keys.length;i++)$('padLetter'+i).onclick=()=>editPadName(keys[i]);
  $('padCase').textContent=upper?'abc':'ABC';
 };
 $('padCase').onclick=()=>{upper=!upper;rebuild()};
 $('padSpace').onclick=()=>editPadName(' ');$('padErase').onclick=()=>editPadName(null);$('padNameDone').onclick=closePadName;
 rebuild();clearPadFocus();focusPad($('padLetter0'));
}
function editPadName(letter){
 const input=$('characterName');input.value=letter===null?input.value.slice(0,-1):(input.value+letter).slice(0,20);
 $('padNameValue').textContent=input.value||' ';input.dispatchEvent(new Event('input',{bubbles:true}));
}
function closePadName(){const k=padKeyboard();if(k)k.hidden=true;clearPadFocus();focusPad($('characterName'))}
function selectPadFocus(){
 const el=ensurePadFocus();if(!el)return;
 if(el.tagName==='SELECT'){cycleSelect(el,1);return}
 if(el.id==='characterName'){openPadName();return}
 el.click();
 // Menus frequently rebuild their contents when buying or spending a point.
 if(mode!=='play'&&pad.active)ensurePadFocus();
}
function padBack(){if(padKeyboardOpen()){closePadName();return}if(mode!=='title')closePanel()}
function pollGamepad(dt){
 if(typeof navigator==='undefined')return;
 if(!pad.enabled){showPadStatus('Controller input disabled. Touch and keyboard are available.');return}
 if(document.hidden){suspendPad();return}
 let detected;
 try{detected=getPads()}catch{suspendPad();setPadPrompts(false);updatePadConnected(false);showPadStatus('Browser could not read the controller. Reconnect or reopen the page.');return}
 if(detected===null){suspendPad();setPadPrompts(false);updatePadConnected(false);showPadStatus('This browser does not expose the Gamepad API.');return}
 let available=detected.filter(compatiblePad);
 updatePadConnected(available.length>0);
 // Safari and mobile standalone web apps can report document.hasFocus() as false
 // even when visible and receiving controller input. Visibility remains authoritative there.
 if(!mobilePadFocus()&&typeof document.hasFocus==='function'&&!document.hasFocus()){suspendPad();showPadStatus('Focus the game window to resume controller input.',available[0]||detected[0]);return}
 let g=available.find(g=>g.index===pad.index&&g.id===pad.id);
 if(!pad.active){const engaging=available.find(p=>gamepadButtons(p).some(Boolean)||Math.hypot(...Object.values(padAxes(p,0)))>.35);if(engaging&&engaging!==g){g=null;available=[engaging,...available.filter(p=>p!==engaging)]}}
 if(!g){
  const wasActive=pad.active;
  if(pad.index!==null){suspendPad();pad.previous=[];pad.index=null;pad.id='';if(wasActive){setPadPrompts(false);if(!available.length&&mode==='play')pause()}}
  g=available[0];
  if(!g){showPadStatus(detected.length?'Controller detected, but its layout is not supported. Try the fallback layout if it has two sticks and standard buttons.':'No controller detected. Press a button on the paired controller.',detected[0]);return}
  pad.index=g.index;pad.id=g.id;pad.armed=false;
 }
 const buttons=gamepadButtons(g),rawLeft=padAxes(g,0),rawRight=padAxes(g,2);
 const leftNeutral=Math.hypot(rawLeft.x,rawLeft.y)<=.08,rightNeutral=Math.hypot(rawRight.x,rawRight.y)<=.08;
 showPadStatus(g.mapping==='standard'?'Connected · standard layout':'Connected · compatibility layout',g,buttons,rawLeft,rawRight);
 if(!pad.armed){
  // Establish button edges immediately without firing a held button at connection.
  // A held trigger or drifting stick must never block OTHER controls.
  pad.previous=buttons;pad.armed=true;pad.attackBlocked=buttons[2];pad.leftReady=leftNeutral;pad.rightReady=rightNeutral;
  if(buttons.some(Boolean)||!leftNeutral||!rightNeutral){setPadPrompts(true,gamepadLabel(g));if(mode!=='play')ensurePadFocus()}
  return;
 }
 if(leftNeutral)pad.leftReady=true;if(rightNeutral)pad.rightReady=true;
 const left=pad.leftReady&&!leftNeutral?rawLeft:{x:0,y:0},right=pad.rightReady&&!rightNeutral?rawRight:{x:0,y:0};
 const pressed=i=>buttons[i]&&!pad.previous[i];
 const dpx=Number(buttons[15])-Number(buttons[14]),dpy=Number(buttons[13])-Number(buttons[12]);
 const moving=!!(dpx||dpy||left.x||left.y),activity=buttons.some(Boolean)||moving||right.x||right.y;
 if(activity)setPadPrompts(true,gamepadLabel(g));
 if(!buttons[2])pad.attackBlocked=false;
 if(mode==='play'){
  const pos=dpx||dpy?{x:dpx/Math.hypot(dpx,dpy),y:dpy/Math.hypot(dpx,dpy)}:left;
  pad.x=pos.x;pad.y=pos.y;pad.attack=buttons[2]&&!pad.attackBlocked;
  // Menu buttons take precedence so the same frame can never activate two screens.
  if(pressed(9)||pressed(16))pause();
  else if(pressed(4)||pressed(8))showMap();
  else if(pressed(5))showInventory();
  else if(pressed(6))showJournal();
  else if(pressed(7))showProgression();
  else if(pressed(0))interact();
  else if(pressed(1))dash();
  else if(pressed(3))usePotion();
 }else{
  pad.x=pad.y=0;pad.attack=false;pad.attackBlocked=true;
  if(pad.active){
   ensurePadFocus();
   if(pressed(1))padBack();
   else if(pressed(9)&&mode!=='title')padBack();
   else if((pressed(4)||pressed(8))&&mode==='map'||pressed(5)&&mode==='inventory'||pressed(6)&&mode==='journal'||pressed(7)&&mode==='progression')padBack();
   else if(pressed(0))selectPadFocus();
   else{
    const x=dpx||left.x,y=dpy||left.y;
    const dir=Math.max(Math.abs(x),Math.abs(y))<.42?'':Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down');
    if(dir!==pad.repeatDir){pad.repeatDir=dir;pad.repeatTime=.34;if(dir)movePadFocus(dir)}
    else if(dir){pad.repeatTime-=dt;if(pad.repeatTime<=0){movePadFocus(dir);pad.repeatTime=.11}}
    if(Math.abs(right.y)>.12)$(mode==='title'?'titlePanel':'panel').scrollTop+=right.y*700*dt;
   }
  }
 }
 pad.previous=buttons;
}
window.addEventListener('keydown',keyboardOrPointer);
window.addEventListener('pointerdown',keyboardOrPointer);
window.addEventListener('blur',suspendPad);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendPad()});

// Touch layouts are independent of campaigns and are saved for each orientation.
const TOUCH_IDS=['joystick','attack','dash','interact','potion'];
const TOUCH_NAMES=['Movement','Attack','Dodge','Interact','Heal'];
const TOUCH_DEFAULT={
 portrait:[[15,73,100,75],[87,73,100,85],[62,76,100,85],[87,24,100,85],[62,24,100,85]],
 landscape:[[12,68,100,75],[90,68,100,85],[76,75,100,85],[90,22,100,85],[76,22,100,85]]
};
const TOUCH_KEY='lantern-wilds-touch-v1';
function cloneTouch(value){return JSON.parse(JSON.stringify(value))}
function readTouchLayouts(){let saved;try{saved=JSON.parse(localStorage.getItem(TOUCH_KEY)||'null')}catch{}const out=cloneTouch(TOUCH_DEFAULT);for(const o of Object.keys(out))for(let i=0;i<5;i++){const v=saved?.[o]?.[i];if(Array.isArray(v)&&v.length===4&&v.every(Number.isFinite))out[o][i]=v.map((n,j)=>clamp(n,[0,0,65,25][j],[100,100,145,100][j]))}return out}
let touchLayouts=readTouchLayouts();
function touchOrientation(){return ww>hh?'landscape':'portrait'}
function touchStyle(el,v){for(const [i,key] of ['--control-x','--control-y','--control-scale','--control-opacity'].entries()){const val=i<2?v[i]+'%':String(v[i]/100);if(el.style.setProperty)el.style.setProperty(key,val);else el.style[key]=val}}
function applyTouchLayout(){touchLayouts[touchOrientation()].forEach((v,i)=>touchStyle($(TOUCH_IDS[i]),v))}
function showTouchEditor(from='play'){
 let draft=cloneTouch(touchLayouts),orientation=touchOrientation(),selected=0;
 openPanel('Touch controls','SETTINGS','<p>Adjust each control in the preview. Portrait and landscape layouts are saved separately.</p><label>Orientation <select id="touchOrientation"><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label><div class="touch-preview" id="touchPreview">'+TOUCH_NAMES.map((n,i)=>'<button class="touch-preview-control" id="touchPreview'+i+'">'+n+'</button>').join('')+'</div><label>Control <select id="touchControl">'+TOUCH_NAMES.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select></label><div class="touch-sliders">'+['Horizontal','Vertical','Size','Opacity'].map((n,i)=>'<label>'+n+' <output id="touchOutput'+i+'"></output><input id="touchSlider'+i+'" type="range" min="'+[0,0,65,25][i]+'" max="'+[100,100,145,100][i]+'" step="1"></label>').join('')+'</div><div class="panel-actions"><button class="primary" id="saveTouch">Save layout</button><button class="secondary" id="resetTouch">Reset orientation</button><button class="secondary" id="cancelTouch">Cancel</button></div>',from,'touch-layout');
 const refresh=()=>{for(let i=0;i<5;i++){const el=$('touchPreview'+i);touchStyle(el,draft[orientation][i]);el.classList[i===selected?'add':'remove']('selected')}for(let i=0;i<4;i++){$('touchSlider'+i).value=draft[orientation][selected][i];$('touchOutput'+i).textContent=draft[orientation][selected][i]+'%'}$('touchControl').value=String(selected);$('touchOrientation').value=orientation};
 $('touchOrientation').onchange=()=>{orientation=$('touchOrientation').value;refresh()};
 $('touchControl').onchange=()=>{selected=Number($('touchControl').value);refresh()};
 TOUCH_NAMES.forEach((_,i)=>{$('touchPreview'+i).onclick=()=>{selected=i;refresh()}});
 for(let i=0;i<4;i++)$('touchSlider'+i).oninput=()=>{draft[orientation][selected][i]=Number($('touchSlider'+i).value);refresh()};
 $('resetTouch').onclick=()=>{draft[orientation]=cloneTouch(TOUCH_DEFAULT[orientation]);refresh()};
 $('saveTouch').onclick=()=>{touchLayouts=cloneTouch(draft);try{localStorage.setItem(TOUCH_KEY,JSON.stringify(touchLayouts))}catch{}applyTouchLayout();closePanel()};
 $('cancelTouch').onclick=closePanel;refresh();
}
applyTouchLayout();
window.addEventListener('resize',()=>{resize();applyTouchLayout()});
window.visualViewport?.addEventListener('resize',()=>{resize();applyTouchLayout()});document.addEventListener('fullscreenchange',()=>{resize();applyTouchLayout()});

// Original soundtracks: lazy loading, crossfades and separate volume buses.
const AUDIO_KEY='lantern-wilds-audio-v1',AUDIO_DEFAULT={music:65,ambience:35,effects:75};
function readAudioSettings(){let v;try{v=JSON.parse(localStorage.getItem(AUDIO_KEY)||'null')}catch{}return Object.fromEntries(Object.entries(AUDIO_DEFAULT).map(([k,n])=>[k,Number.isFinite(v?.[k])?clamp(v[k],0,100):n]))}
let audioSettings=readAudioSettings(),audioContext=null,audioBuses={},audioBuffers=new Map(),audioLoops={},audioWanted={},audioGeneration={},audioEnabled=false,lanternUntil=0;
const AUDIO_EFFECTS=new Set(['sword','impact','dash','heal','coins','mechanism']);
function unlockAudio(){
 if(!audioContext){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;try{audioContext=new Audio();for(const k of Object.keys(AUDIO_DEFAULT)){const gain=audioContext.createGain();gain.gain.value=audioSettings[k]/100;gain.connect(audioContext.destination);audioBuses[k]=gain}}catch{return}}
 if(audioContext.state==='running'){audioEnabled=true;return}
 audioContext.resume().then(()=>{audioEnabled=audioContext.state==='running';if(audioEnabled)updateAudio()}).catch(()=>{});
}
function audioBuffer(name){
 if(!audioContext)return Promise.resolve(null);
 if(!audioBuffers.has(name)){const promise=fetch('audio/'+name+'.mp3').then(r=>{if(!r.ok)throw Error('audio unavailable');return r.arrayBuffer()}).then(v=>audioContext.decodeAudioData(v)).catch(()=>null);audioBuffers.set(name,promise)}
 return audioBuffers.get(name)
}
function fadeLoop(entry){if(!entry||!audioContext)return;const t=audioContext.currentTime;entry.gain.gain.cancelScheduledValues(t);entry.gain.gain.setTargetAtTime(0,t,.22);try{entry.source.stop(t+1.4)}catch{}}
function setAudioLoop(bus,name,loop=true){
 if(audioWanted[bus]===name)return;audioWanted[bus]=name;const id=(audioGeneration[bus]||0)+1;audioGeneration[bus]=id;
 if(!name){fadeLoop(audioLoops[bus]);delete audioLoops[bus];return}
 audioBuffer(name).then(buffer=>{if(!buffer||id!==audioGeneration[bus]||!audioEnabled)return;const ctx=audioContext,t=ctx.currentTime,source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=loop;source.connect(gain);gain.connect(audioBuses[bus]);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+.85);fadeLoop(audioLoops[bus]);source.start();audioLoops[bus]={source,gain};source.onended=()=>{source.disconnect();gain.disconnect();if(audioLoops[bus]?.source===source)delete audioLoops[bus]}})
}
function playSound(name,bus='effects'){
 if(!audioEnabled||!audioContext||!audioBuses[bus]||bus==='effects'&&!AUDIO_EFFECTS.has(name))return;
 if(name==='lantern'){lanternUntil=audioContext.currentTime+6;setAudioLoop('music',null)}
 audioBuffer(name).then(buffer=>{if(!buffer||!audioEnabled)return;const source=audioContext.createBufferSource();source.buffer=buffer;source.connect(audioBuses[bus]);source.start();source.onended=()=>source.disconnect()});
}
function updateAudio(){
 if(!audioEnabled||!audioContext||audioContext.state!=='running')return;
 const title=mode==='title'||mode!=='play'&&returnMode==='title';
 const region=['hearthwood','drowned-vale','crown-of-ash','crown-of-ash','drowned-vale','hearthwood','eclipse-heights'][stageAt(player.x,player.y)-1];
 const music=title?'hearthwood':mode==='victory'?'victory':state.bossActive?'boss':scene==='overworld'?region:'dungeon';
 if(audioContext.currentTime>=lanternUntil)setAudioLoop('music',music,music!=='victory');
 setAudioLoop('ambience',!title&&mode==='play'&&scene==='overworld'&&!state.bossActive?'ambience':null)
}
function showAudioSettings(from='title'){
 openPanel('Audio','SETTINGS','<p>Adjust music, environmental ambience and sound effects separately. Settings are saved on this device.</p><div class="touch-sliders">'+Object.keys(AUDIO_DEFAULT).map(k=>'<label>'+k[0].toUpperCase()+k.slice(1)+' <output id="audio-'+k+'-value"></output><input id="audio-'+k+'" type="range" min="0" max="100" step="1"></label>').join('')+'</div><div class="panel-actions"><button class="primary" id="audioDone">Done</button><button class="secondary" id="audioEnable">Enable / resume sound</button><button class="secondary" id="audioReset">Reset volumes</button></div>',from,'audio-settings');
 const refresh=()=>{for(const k of Object.keys(AUDIO_DEFAULT)){$('audio-'+k).value=audioSettings[k];$('audio-'+k+'-value').textContent=audioSettings[k]+'%';if(audioContext&&audioBuses[k])audioBuses[k].gain.setTargetAtTime(audioSettings[k]/100,audioContext.currentTime,.05)}try{localStorage.setItem(AUDIO_KEY,JSON.stringify(audioSettings))}catch{}};
 for(const k of Object.keys(AUDIO_DEFAULT))$('audio-'+k).oninput=()=>{audioSettings[k]=clamp(Number($('audio-'+k).value),0,100);refresh()};
 $('audioReset').onclick=()=>{audioSettings={...AUDIO_DEFAULT};refresh()};$('audioDone').onclick=closePanel;$('audioEnable').onclick=unlockAudio;refresh()
}
window.addEventListener('pointerdown',unlockAudio);window.addEventListener('keydown',unlockAudio);window.addEventListener('touchend',unlockAudio);
document.addEventListener('visibilitychange',()=>{if(!audioContext)return;if(document.hidden){audioEnabled=false;audioContext.suspend().catch(()=>{})}else unlockAudio()});
setMode('title');requestAnimationFrame(tick);
})();
