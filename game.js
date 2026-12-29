'use strict';
(() => {
const $=id=>document.getElementById(id);
const canvas=$('world'),c=canvas.getContext('2d',{alpha:false}),mini=$('minimap').getContext('2d');
const TILE=24,COLS=108,ROWS=82,W=COLS*TILE,H=ROWS*TILE,FOG=6,FW=Math.ceil(COLS/FOG),FH=Math.ceil(ROWS/FOG);
const SAVE='lantern-wilds-v1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rand=(x,y,n=0)=>{let v=Math.sin(x*127.1+y*311.7+n*74.7)*43758.5453;return v-Math.floor(v)};
const point=(x,y)=>({x:x*TILE,y:y*TILE});
const camp={...point(52,41),name:'Wayfarer’s Camp',type:'camp'};
const sanctuary={...point(54,67),name:'The Heart of Veil',type:'sanctuary'};
const shop={x:camp.x-98,y:camp.y+22,name:'The Iron Lantern',type:'shop'};
const fortune={x:camp.x+98,y:camp.y+22,name:'Fortune’s Hollow',type:'fortune'};
const SAFE_RADIUS=175;
const weapons=[
 {id:'blade',name:'Wayfarer’s Blade',icon:'⚔',cost:0,damage:22,range:49,cooldown:.46,desc:'Reliable starter sword.',color:'#c6d9d4',kind:'sword'},
 {id:'iron',name:'Ironwood Sword',icon:'⚔',cost:35,damage:34,range:55,cooldown:.39,desc:'Faster strikes and a sharper edge.',color:'#d7e4dc',kind:'sword'},
 {id:'spear',name:'Thorn Spear',icon:'➶',cost:65,damage:38,range:91,cooldown:.47,desc:'Keep dangerous creatures at a distance.',color:'#a7dbad',kind:'spear'},
 {id:'axe',name:'Stonecleaver',icon:'⛏',cost:100,damage:67,range:68,cooldown:.72,desc:'Heavy sweeping blows hit multiple targets.',color:'#e4b076',kind:'axe'},
 {id:'bow',name:'Veilbow',icon:'➶',cost:145,damage:43,range:230,cooldown:.57,desc:'Fires a piercing arrow at the nearest enemy.',color:'#c0b9f1',kind:'bow'}
];
const enemyKinds={
 moss:{name:'Mossling',hp:44,speed:83,damage:10,range:32,aggro:172,windup:.30,recovery:1.04,reward:7,color:'#b9d783'},
 wraith:{name:'Wisp Wraith',hp:38,speed:70,damage:12,range:145,aggro:235,windup:.70,recovery:1.55,reward:11,color:'#cbb5f7',ranged:true},
 stone:{name:'Stonewarden',hp:105,speed:47,damage:23,range:45,aggro:189,windup:.64,recovery:1.38,reward:20,color:'#e6b889'}
};
const spawnSpec=[
 [19,35,'moss'],[20,45,'moss'],[26,39,'wraith'],[31,21,'moss'],[39,17,'wraith'],[38,23,'stone'],
 [56,17,'moss'],[63,19,'stone'],[67,15,'wraith'],[78,25,'wraith'],[85,25,'moss'],[89,34,'stone'],
 [82,40,'moss'],[86,44,'wraith'],[75,57,'moss'],[85,59,'wraith'],[82,65,'stone'],
 [32,56,'moss'],[25,60,'moss'],[34,64,'stone'],[38,67,'wraith'],[49,59,'moss'],[59,62,'stone'],
 [37,35,'moss'],[64,33,'wraith'],[66,39,'moss'],[45,51,'stone'],[64,52,'moss'],
 [74,47,'wraith'],[25,52,'stone'],[27,26,'moss'],[48,28,'moss']
];
const relics=[
 {...point(17,41),id:'salt',name:'Saltwatch',region:'Saltwind Coast',color:'#9ccad1',story:'The last watchkeeper left a light for sailors who would never return. You find a message carved beneath the beacon: No traveller is truly lost while someone remembers the way.'},
 {...point(35,18),id:'moss',name:'The Mossbound Arch',region:'Hearthwood',color:'#b8d78e',story:'Roots curl around the old stone arch. A faded inscription mentions a forest keeper who planted trees along every road, hoping the island would heal before her return.'},
 {...point(62,12),id:'frost',name:'Northstar Cairn',region:'Frostcap Heights',color:'#b1d6e8',story:'From the cairn, you can see the grey sea beyond the mountains. Its lantern once guided the surveyors who first mapped Veil.'},
 {...point(85,31),id:'sun',name:'The Sunken Observatory',region:'Amberfall',color:'#f0b879',story:'An empty brass instrument still points toward the heavens. The astronomers believed the six lights could summon a dawn that would remain even during the darkest winter.'},
 {...point(80,61),id:'reed',name:'Whispering Stones',region:'Reedlight Marsh',color:'#c0b9de',story:'The wind sounds almost like voices among the reeds. The lantern belonged to the island’s storytellers, who made sure every village had a tale of home.'},
 {...point(29,63),id:'ember',name:'Embergrove Ruin',region:'Embergrove',color:'#f7a878',story:'Red leaves fall into the ruined courtyard. The hearth here burned for every stranger welcomed to Veil. Its last ember is still warm.'}
].map(x=>({...x,type:'relic'}));
const caches=[
 {...point(23,30),id:'shell',name:'Sea-glass charm',story:'A smooth piece of sea glass on a weathered string.',type:'cache'},
 {...point(48,23),id:'feather',name:'Silver feather',story:'A feather tucked beneath a flat stone, untouched by rain.',type:'cache'},
 {...point(70,24),id:'lens',name:'Brass lens',story:'A small lens with a tiny star etched into its rim.',type:'cache'},
 {...point(67,48),id:'map',name:'Surveyor’s sketch',story:'A hand-drawn map of Veil from a time when all six lights burned.',type:'cache'},
 {...point(43,58),id:'seed',name:'Amber seed',story:'A golden seed wrapped in linen. Perhaps it will grow again.',type:'cache'},
 {...point(86,45),id:'bell',name:'Reed bell',story:'A miniature bell that rings softly when the wind blows.',type:'cache'}
];
const places=[camp,shop,fortune,...relics,sanctuary,...caches];
const routeCoords=[
[[52,41],[39,39],[29,40],[17,41]],[[52,41],[45,32],[39,25],[35,18]],[[35,18],[46,15],[54,17],[62,12]],[[52,41],[62,36],[72,34],[85,31]],[[62,12],[72,19],[76,26],[85,31]],[[85,31],[84,43],[85,51],[80,61]],[[52,41],[55,52],[54,67]],[[54,67],[67,65],[74,63],[80,61]],[[52,41],[42,48],[35,56],[29,63]],[[29,63],[41,66],[54,67]]
];
const routes=routeCoords.map(r=>r.map(([x,y])=>point(x,y)));
const segs=routes.flatMap(r=>r.slice(1).map((b,i)=>[r[i],b]));
function lineDistance(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);}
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
 return Math.hypot(X,Y)<1+0.055*Math.sin(a*7)+0.045*Math.cos(a*11)+0.025*Math.sin(a*19);
}
function landAt(x,y){return rawLand(x/TILE,y/TILE)}
const terrain=document.createElement('canvas');terrain.width=W;terrain.height=H;const t=terrain.getContext('2d',{alpha:false});
const baseMap=document.createElement('canvas');baseMap.width=COLS*3;baseMap.height=ROWS*3;const bm=baseMap.getContext('2d');
const objects=[];const blockers=[];
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function circle(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function poly(ctx,pts,color){ctx.fillStyle=color;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
function line(ctx,pts,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}
function makeWorld(){
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const px=x*TILE,py=y*TILE,wx=px+12,wy=py+12,n=rand(x,y),reg=regionAt(wx,wy),pal=palettes[reg],land=rawLand(x+.5,y+.5);
  let edge=false,shallow=false;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!rawLand(x+.5+dx,y+.5+dy))edge=true;if(rawLand(x+.5+dx,y+.5+dy))shallow=true;}
  const ground=land?(edge?['#b5b38a','#bcba91','#adae83'][Math.floor(n*3)]:pal.ground[Math.floor(n*4)]):(shallow?'#53878a':['#2b5b6d','#2d6070','#326473','#305f6f'][Math.floor(n*4)]);
  rect(t,px,py,TILE,TILE,ground);rect(bm,x*3,y*3,3,3,ground);
  if(!land){if(n<.22){rect(t,px+3+Math.floor(rand(x,y,1)*10),py+7,10,1,'#93b7b344');rect(t,px+9,py+10,5,1,'#93b7b32a')}continue}
  if(edge){if(n>.6){rect(t,px+4,py+12,3,2,'#dcd0a2');rect(t,px+9,py+17,2,2,'#777e67')}continue}
  const rd=roadDistance(wx,wy),near=Math.min(...places.map(p=>Math.hypot(wx-p.x,wy-p.y)));
  if(n<.53){const gx=px+3+Math.floor(rand(x,y,2)*16),gy=py+4+Math.floor(rand(x,y,3)*16);rect(t,gx,gy,2,4,pal.grass);rect(t,gx-2,gy+2,2,2,pal.grass);rect(t,gx+3,gy+1,1,3,pal.grass)}
  if(n>.7){rect(t,px+5,py+5,2,1,'#e1dd9e87');rect(t,px+15,py+17,3,2,'#293f2936')}
  if(rd>42&&near>77){
   const woodland=reg==='Reedlight Marsh'?.16:reg==='Frostcap Heights'?.20:reg==='Saltwind Coast'?.18:.31;
   if(n<woodland){const obj={x:wx+Math.floor(rand(x,y,6)*12-6),y:wy+Math.floor(rand(x,y,7)*12-6),type:reg==='Frostcap Heights'?'pine':'tree',pal,seed:rand(x,y,8),size:Math.floor(10+rand(x,y,9)*8)};objects.push(obj);blockers.push({x:obj.x,y:obj.y,r:7});}
   else if(n>.945){const obj={x:wx,y:wy,type:'rock',size:5+Math.floor(rand(x,y,11)*7),seed:n};objects.push(obj);blockers.push({x:obj.x,y:obj.y,r:obj.size*.65});}
   else if(n>.87){objects.push({x:wx,y:wy,type:'flowers',seed:n,pal});}
  }
 }
 for(const r of routes){line(t,r,'#3b5c4868',38);line(t,r,'#ad9c718d',31);line(t,r,'#c0ab7c',21);line(t,r,'#cdb78b',9);line(bm,r.map(p=>({x:p.x/TILE*3,y:p.y/TILE*3})),'#beb28a',1)}
 for(let i=0;i<2800;i++){const x=Math.floor(rand(i,72)*W),y=Math.floor(rand(i,21)*H),rd=roadDistance(x,y);if(rd<11&&landAt(x,y)){rect(t,x,y,2+Math.floor(rand(i,5)*3),1,'#81795770')}}
 for(const p of [camp,shop,fortune,...relics,sanctuary]){
  ellipse(t,p.x,p.y+5,p.type==='sanctuary'?56:45,30,'#263f3e43');ellipse(t,p.x,p.y+4,p.type==='sanctuary'?48:39,25,'#a5a58b');
  ellipse(t,p.x,p.y+4,p.type==='sanctuary'?43:34,21,'#8e977e');
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,rx=p.type==='sanctuary'?47:38;rect(t,p.x+Math.cos(a)*rx-3,p.y+4+Math.sin(a)*24-2,5,3,'#c3c0a3')}
 }
}
makeWorld();
let saved=null;
function validSave(x){return x&&x.v===1&&Number.isFinite(x.x)&&Number.isFinite(x.y)&&x.x>=0&&x.y>=0&&x.x<W&&x.y<H&&landAt(x.x,x.y)&&Array.isArray(x.lit)&&Array.isArray(x.found)&&Array.isArray(x.fog)&&x.fog.length===FW*FH;}
function readSave(){try{const x=JSON.parse(localStorage.getItem(SAVE)||'null');return validSave(x)?x:null}catch{return null}}
saved=readSave();
let state,player,cam,mode='title',last=performance.now(),elapsed=0,toastTimer=0,nearby=null,dirty=false,saveTimer=0,lastMini=0;
let enemies=[],projectiles=[],effects=[],attackHeld=false,attackCooldown=0,attackFlash=0,aimAngle=0,hurtCooldown=0,lastCombatHud='';
let ww=innerWidth,hh=innerHeight,zoom=1,dpr=1;
function newState(){return {v:1,x:camp.x,y:camp.y+64,lit:[],found:[],fog:Array(FW*FH).fill(0),win:false,steps:0,coins:0,hp:100,owned:['blade'],equipped:'blade',drops:[],kills:0}}
function load(s){state=validSave(s)?{...s,lit:[...new Set(s.lit.filter(x=>relics.some(r=>r.id===x)))],found:[...new Set(s.found.filter(x=>caches.some(r=>r.id===x)))],fog:s.fog.map(x=>x?1:0),steps:Number.isFinite(s.steps)?s.steps:0,win:!!s.win}:newState();state.coins=Number.isSafeInteger(state.coins)&&state.coins>=0?Math.min(state.coins,99999999):0;
 state.hp=Number.isFinite(state.hp)?clamp(state.hp,1,100):100;
 state.owned=[...new Set(['blade',...(Array.isArray(state.owned)?state.owned.filter(id=>weapons.some(w=>w.id===id)):[])])];
 state.equipped=state.owned.includes(state.equipped)?state.equipped:'blade';
 state.kills=Number.isSafeInteger(state.kills)&&state.kills>=0?state.kills:0;
 state.drops=Array.isArray(state.drops)?state.drops.filter(d=>d&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&landAt(d.x,d.y)&&Number.isSafeInteger(d.amount)&&d.amount>0&&d.amount<=100):[];
 player={x:state.x,y:state.y,dir:1,walk:0,moving:false};cam={x:player.x,y:player.y};enemies=makeEnemies();projectiles=[];effects=[];attackCooldown=0;attackFlash=0;hurtCooldown=1.5;aimAngle=0;lastCombatHud='';reveal();updateHud();updateCombatHud()}
function save(){if(!state||mode==='title')return;state.x=player.x;state.y=player.y;try{localStorage.setItem(SAVE,JSON.stringify(state));saved=state;dirty=false}catch{}}
function resize(){ww=innerWidth;hh=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(ww*dpr);canvas.height=Math.round(hh*dpr);zoom=ww<680?1.20:Math.min(1.85,Math.max(1.25,ww/860));c.imageSmoothingEnabled=false}
window.addEventListener('resize',resize);resize();
const landCells=[];for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){if(landAt((x+.5)*FOG*TILE,(y+.5)*FOG*TILE))landCells.push(y*FW+x)}
load(saved||newState());
$('continue').hidden=!saved;
function setMode(m){mode=m;keys.clear();attackHeld=false;resetStick();$('hud').hidden=m==='title';$('overlay').hidden=m==='play';$('titlePanel').hidden=m!=='title';$('panel').hidden=m==='title'||m==='play';if(m!=='play')$('near').hidden=true}
function start(s){load(s);setMode('play');save();toast('Defeat wild creatures for coins. Visit the camp shop to upgrade.');}
$('start').onclick=()=>{if(saved){openPanel('Start a new journey?','A NEW BEGINNING','<p>Your current journey will be replaced only if you confirm.</p><div class="panel-actions"><button class="primary" id="confirmNew">Start new journey <span>→</span></button><button class="secondary" id="cancelNew">Keep current journey</button></div>','title');$('confirmNew').onclick=()=>start(newState());$('cancelNew').onclick=()=>setMode('title');}else start(newState())};
$('continue').onclick=()=>start(saved);


function percent(){return Math.min(100,Math.round(100*landCells.filter(i=>state.fog[i]).length/landCells.length))}
function reveal(){let changed=false;const fx=player.x/(TILE*FOG),fy=player.y/(TILE*FOG);for(let y=Math.max(0,Math.floor(fy)-2);y<Math.min(FH,Math.floor(fy)+3);y++)for(let x=Math.max(0,Math.floor(fx)-2);x<Math.min(FW,Math.floor(fx)+3);x++){if(Math.hypot(x+.5-fx,y+.5-fy)<1.48&&!state.fog[y*FW+x]){state.fog[y*FW+x]=1;changed=true}}if(changed)dirty=true;return changed}
function updateHud(){
 $('region').textContent=regionAt(player.x,player.y);$('counter').textContent=state.lit.length+' / 6 lanterns';$('explored').textContent=percent()+'% explored';$('progress').style.width=percent()+'%';updateCombatHud();
 $('objective').textContent=state.win?'Veil shines again. Explore freely.':state.lit.length===6?'Return to the Heart of Veil.':'Find the six lost lanterns.';
 $('lanterns').replaceChildren(...relics.map(r=>{const el=document.createElement('div');el.className='lantern'+(state.lit.includes(r.id)?' lit':'');el.title=r.name;return el}));
}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');toastTimer=3.0}
function isWalkable(x,y){if(x<12||y<12||x>W-12||y>H-12)return false;for(const [a,b] of [[0,0],[7,0],[-7,0],[0,7],[0,-7]])if(!landAt(x+a,y+b))return false;
 for(const o of blockers)if(Math.abs(x-o.x)<19&&Math.abs(y-o.y)<19&&Math.hypot(x-o.x,y-o.y)<o.r+5)return false;return true}
const keys=new Set();let joy={x:0,y:0,id:null};
function resetStick(){joy={x:0,y:0,id:null};$('stick').style.transform='none'}
function moveStick(e){const r=$('joystick').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,limit=r.width*.31,l=Math.hypot(dx,dy),f=l>limit?limit/l:1;joy.x=dx*f/limit;joy.y=dy*f/limit;$('stick').style.transform='translate('+dx*f+'px,'+dy*f+'px)'}
$('joystick').addEventListener('pointerdown',e=>{if(mode!=='play'||joy.id!==null)return;e.preventDefault();joy.id=e.pointerId;$('joystick').setPointerCapture(e.pointerId);moveStick(e)});$('joystick').addEventListener('pointermove',e=>{if(joy.id===e.pointerId)moveStick(e)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('joystick').addEventListener(ev,e=>{if(joy.id===e.pointerId)resetStick()});
const moveKeys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.target instanceof HTMLButtonElement&&(k===' '||k==='enter'))return;if(moveKeys.includes(k)||['e','m','j','i','escape',' '].includes(k)){e.preventDefault()}if(e.repeat&& !moveKeys.includes(k))return;
 if(mode==='play'){if(moveKeys.includes(k))keys.add(k);else if(k===' '){keys.add(k);attack()}else if(k==='e')interact();else if(k==='m')showMap();else if(k==='j')showJournal();else if(k==='i')showInventory();else if(k==='escape')pause();}
 else if(k==='escape'&&mode!=='title')closePanel();else if(k==='m'&&mode==='map')closePanel();else if(k==='j'&&mode==='journal')closePanel();else if(k==='i'&&mode==='inventory')closePanel();});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();attackHeld=false;resetStick();save()});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();attackHeld=false;resetStick();save()}});window.addEventListener('pagehide',save);
$('attack').addEventListener('pointerdown',e=>{if(mode==='play'){e.preventDefault();attackHeld=true;$('attack').setPointerCapture(e.pointerId);attack()}});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('attack').addEventListener(ev,()=>{attackHeld=false});
 $('attack').onclick=attack;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)attack()});
 $('weaponsButton').onclick=showInventory;$('interact').onclick=interact;$('mapButton').onclick=showMap;$('journalButton').onclick=showJournal;$('pauseButton').onclick=pause;
let returnMode='play';
function openPanel(title,eyebrow,html,from='play',m='dialog'){returnMode=from;setMode(m);$('panelTitle').textContent=title;$('panelEyebrow').textContent=eyebrow;$('panelContent').innerHTML=html;$('close').focus({preventScroll:true});if(from!=='title')save()}
function closePanel(){setMode(returnMode);document.activeElement?.blur();if(mode==='play')updateNearby()}
$('close').onclick=closePanel;
function showMap(){if(mode!=='play')return;openPanel('Isle of Veil','EXPLORER’S MAP','<canvas id="bigMap" class="world-map" width="648" height="492" aria-label="Map of Veil"></canvas><div class="map-legend"><span><b>●</b> You</span><span><b>◆</b> Lantern</span><span>◇ Unlit lantern</span><span>✦ Sanctuary</span><span>■ Shop / fortune table</span></div><p class="note">Darkened areas are unexplored. Follow the winding roads to each lantern.</p>','play','map');drawMap($('bigMap').getContext('2d'),true)}
function showJournal(){if(mode!=='play')return;openPanel('The field journal','DISCOVERIES', '<p>'+state.lit.length+' of 6 lanterns recovered · '+state.found.length+' of 6 hidden keepsakes found · '+state.kills+' creatures defeated.</p>'+relics.map(r=>'<div class="journal-entry'+(state.lit.includes(r.id)?'':' locked')+'"><div class="journal-icon">'+(state.lit.includes(r.id)?'✦':'◇')+'</div><div><h3>'+r.name+'</h3><p>'+(state.lit.includes(r.id)?r.story:'Unlit · '+r.region)+'</p></div></div>').join('')+'<h3 style="margin-top:22px">Keepsakes</h3>'+caches.map(r=>'<div class="journal-entry'+(state.found.includes(r.id)?'':' locked')+'"><div class="journal-icon">'+(state.found.includes(r.id)?'✧':'·')+'</div><div><h3>'+(state.found.includes(r.id)?r.name:'Unknown keepsake')+'</h3><p>'+(state.found.includes(r.id)?r.story:'Search away from the roads.')+'</p></div></div>').join(''),'play','journal')}
function pause(){if(mode!=='play')return;openPanel('Take a moment','JOURNEY PAUSED','<p>Your discoveries and position are saved automatically on this device.</p><div class="panel-actions"><button id="resume" class="primary">Resume journey <span>→</span></button><button id="help" class="secondary">How to play</button><button id="title" class="secondary">Return to title</button></div>','play','pause');$('resume').onclick=closePanel;$('help').onclick=()=>{openPanel('How to play','FIELD GUIDE','<p><b>Move:</b> WASD or arrow keys. On touchscreens, use the joystick.</p><p><b>Interact:</b> Press E or tap Interact near a lantern, merchant, fortune table or keepsake.</p><p><b>Map:</b> Press M or use the Map button. Open the journal with J. Your objective is to awaken six lanterns, then visit the Heart of Veil.</p><p><b>Combat:</b> Press Space, click the world, or use Attack. Your weapon targets nearby enemies. Walk over dropped coins to collect them. Buy weapons at the camp shop and equip them in your inventory (I).</p><p><b>Health:</b> Return to camp to recover. If you fall, you wake at camp without losing your gear or coins.</p><p><b>Fortune table:</b> Optional coin toss with a 50% chance of doubling your stake. It uses only earned game coins.</p>','play','help')};$('title').onclick=()=>{save();$('continue').hidden=!readSave();setMode('title')}}
function updateNearby(){nearby=null;let d=Infinity;for(const p of places){if(p.type==='cache'&&state.found.includes(p.id))continue;const dd=dist(player,p);if(dd<d&&dd<(p.type==='cache'?47:59)){d=dd;nearby=p}}$('near').hidden=!nearby||mode!=='play';if(nearby){const p=nearby;$('nearText').textContent=p.type==='cache'?'Inspect keepsake':p.type==='relic'?(state.lit.includes(p.id)?'Read '+p.name:'Light '+p.name):p.type==='sanctuary'?'Visit the Heart of Veil':p.type==='shop'?'Browse weapons':p.type==='fortune'?'Visit fortune table':'Read camp sign';}}
function interact(){if(mode!=='play')return;updateNearby();const p=nearby;if(!p){toast('Move closer to a lantern, merchant or keepsake.');return}
 if(p.type==='shop'){showShop();return}if(p.type==='fortune'){showFortune();return}
 if(p.type==='relic'){const fresh=!state.lit.includes(p.id);if(fresh){state.lit.push(p.id);updateHud();save()}openPanel(p.name,fresh?'LANTERN AWAKENED':'LANTERN JOURNAL','<div class="lore-symbol" style="color:'+p.color+'">✦</div><p>'+p.story+'</p><p class="note">'+state.lit.length+' / 6 lanterns lit'+(state.lit.length===6?' · The Heart of Veil is ready.':'')+'</p><div class="panel-actions"><button class="primary" id="next">Continue exploring <span>→</span></button></div>');$('next').onclick=()=>{closePanel();if(fresh)toast('Lantern awakened · '+p.region)};return}
 if(p.type==='cache'){state.found.push(p.id);save();openPanel(p.name,'KEEPSAKE DISCOVERED','<div class="lore-symbol">✧</div><p>'+p.story+'</p><p class="note">'+state.found.length+' / 6 keepsakes found</p><div class="panel-actions"><button class="primary" id="next">Continue exploring <span>→</span></button></div>');$('next').onclick=closePanel;return}
 if(p.type==='camp'){openPanel('Wayfarer’s Camp','WELCOME, TRAVELLER','<p>Six ancient lanterns lie scattered across the island. Follow the roads and awaken each one. Once all six are lit, visit the Heart of Veil in the south.</p><p>The camp is safe. Kill wild creatures, pick up their coins, and visit the Iron Lantern shop west of the campfire. The fortune table is to the east. Return to camp to recover health.</p>');return}
 if(state.lit.length<6){openPanel('The Heart of Veil','DORMANT SANCTUARY','<div class="lore-symbol">◇</div><p>The ancient altar lies silent. Awaken the remaining '+(6-state.lit.length)+' lantern'+(state.lit.length===5?'':'s')+' to restore its light.</p>');return}
 state.win=true;updateHud();save();openPanel('Veil shines again','JOURNEY COMPLETE','<div class="lore-symbol">✦</div><p>The six lights rise over the island. A warmth you have not felt before settles over Veil, and the old roads glow again. Every lantern carries a memory. Now, so do you.</p><div class="stats"><div class="stat"><b>6/6</b><span>LANTERNS</span></div><div class="stat"><b>'+state.found.length+'/6</b><span>KEEPSAKES</span></div><div class="stat"><b>'+percent()+'%</b><span>EXPLORED</span></div></div><div class="panel-actions"><button class="primary" id="next">Keep exploring <span>→</span></button></div>');$('next').onclick=closePanel;
}
function drawMap(ctx,big=false){const w=ctx.canvas.width,h=ctx.canvas.height,sx=w/W,sy=h/H;ctx.imageSmoothingEnabled=false;ctx.drawImage(baseMap,0,0,w,h);for(let yy=0;yy<FH;yy++)for(let xx=0;xx<FW;xx++)if(!state.fog[yy*FW+xx])rect(ctx,xx*FOG*TILE*sx,yy*FOG*TILE*sy,Math.ceil(FOG*TILE*sx)+1,Math.ceil(FOG*TILE*sy)+1,'#081e2bb8');
 for(const p of [...relics,sanctuary]){const x=p.x*sx,y=p.y*sy,lit=state.lit.includes(p.id)||p.type==='sanctuary'&&state.win,r=big?6:3;poly(ctx,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],lit?'#f4cb76':p.type==='sanctuary'?'#d8dcf0':'#b9cbbd');if(!lit)poly(ctx,[[x,y-r+2],[x+r-2,y],[x,y+r-2],[x-r+2,y]],'#263b3d');if(big){ctx.font='11px Georgia';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#061d23';ctx.fillText(p.name,x+1,y+9);ctx.fillStyle='#f0e2b9';ctx.fillText(p.name,x,y+8)}}if(big){ctx.font='11px Georgia';ctx.textAlign='center';ctx.fillStyle='#d7ead8';ctx.fillText('Wayfarer’s Camp',camp.x*sx,camp.y*sy-15)}
 for(const p of [shop,fortune]){const x=p.x*sx,y=p.y*sy;rect(ctx,x-(big?3:2),y-(big?3:2),big?6:4,big?6:4,p.type==='shop'?'#f0c482':'#d7c2ef');if(big){ctx.fillStyle='#f1dcb7';ctx.font='10px Georgia';ctx.textAlign=p.type==='shop'?'right':'left';ctx.fillText(p.type==='shop'?'Shop':'Fortune',x+(p.type==='shop'?-5:5),y+3)}}
 circle(ctx,player.x*sx,player.y*sy,big?5:3,'#f7d58a');circle(ctx,player.x*sx,player.y*sy,big?2:1,'#fff6d8');}
function shadow(ctx,x,y,r){ellipse(ctx,x+3,y+3,r,r*.43,'#101f2449')}
function drawObject(o){
 const x=Math.round(o.x),y=Math.round(o.y),s=o.size||8;
 if(o.type==='flowers'){for(let i=0;i<5;i++){const dx=Math.round(Math.sin(i*2.7)*7),dy=Math.round(Math.cos(i*1.9)*4);rect(c,x+dx,y+dy,1,5,o.pal.grass);rect(c,x+dx-1,y+dy-1,3,3,o.seed>.92?'#e1b4be':'#e9d8a4')}return}
 if(o.type==='rock'){shadow(c,x,y,s);poly(c,[[x-s,y],[x-s+3,y-9],[x+2,y-s-3],[x+s,y-3],[x+s-2,y+2]],'#586b67');poly(c,[[x-s+3,y-9],[x+2,y-s-3],[x+s,y-3],[x-3,y-3]],'#a1aaa0');rect(c,x-4,y-6,5,2,'#c0c5ad');return}
 shadow(c,x,y,s+4);rect(c,x-3,y-18,6,20,'#5e4937');rect(c,x-3,y-18,2,20,'#927151');
 const p=o.pal.tree;
 if(o.type==='pine'){for(let i=0;i<3;i++){const yy=y-9-i*11,rr=s-i*3;poly(c,[[x-rr,yy],[x,yy-rr*1.8],[x+rr,yy]],p[0]);poly(c,[[x-rr+2,yy-2],[x,yy-rr*1.8+1],[x+2,yy-3]],p[1]);rect(c,x-rr+3,yy-1,rr+4,2,p[2])}}
 else {const yy=y-25;ellipse(c,x,yy,s+3,s*.85,p[0]);ellipse(c,x-6,yy-7,s*.82,s*.75,p[1]);ellipse(c,x+5,yy-9,s*.84,s*.78,p[1]);ellipse(c,x-4,yy-12,s*.57,s*.5,p[2]);ellipse(c,x+7,yy-14,s*.39,s*.33,p[2]);for(let i=0;i<4;i++){const dx=Math.floor(rand(x+i,y,8)*s*1.6-s*.8),dy=Math.floor(rand(x+i,y,9)*12-12);rect(c,x+dx,yy+dy,3,2,p[2])}}
}
function glow(x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function drawPlace(p,time){const x=p.x,y=p.y;
 if(p.type==='shop'||p.type==='fortune'){drawMarket(p,time);return}
 if(p.type==='cache'){if(state.found.includes(p.id))return;const bob=Math.sin(time*2.8+p.x)*2;shadow(c,x,y,6);rect(c,x-6,y-6,12,8,'#644e36');rect(c,x-5,y-7,10,4,'#ad9966');rect(c,x-1,y-5,2,4,'#f6db86');glow(x,y-8,20,'#eed88d55');poly(c,[[x,y-14+bob],[x+2,y-11+bob],[x,y-8+bob],[x-2,y-11+bob]],'#fbe5a3');return}
 if(p.type==='camp'){shadow(c,x,y,37);poly(c,[[x-29,y+4],[x-9,y-38],[x+12,y+4]],'#b8b08a');poly(c,[[x-9,y-38],[x+26,y-27],[x+40,y+4],[x+12,y+4]],'#8b936d');poly(c,[[x-21,y+3],[x-9,y-25],[x+1,y+3]],'#38473e');rect(c,x-9,y-40,2,44,'#e0c896');rect(c,x+35,y-30,2,36,'#6b6245');for(let i=0;i<8;i++){const a=i*Math.PI/4;circle(c,x+40+Math.cos(a)*11,y+20+Math.sin(a)*6,3,'#717c70')}glow(x+40,y+17,35,'#ffc07566');poly(c,[[x+35,y+21],[x+41,y+8+Math.sin(time*9)*3],[x+45,y+21]],'#e4a654');poly(c,[[x+39,y+21],[x+42,y+13],[x+44,y+21]],'#ffe0a0');return}
 const shrine=p.type==='sanctuary',lit=shrine?state.win:state.lit.includes(p.id),color=shrine?'#ffe9a4':p.color,sz=shrine?1.35:1; c.save();c.translate(x,y);c.scale(sz,sz);shadow(c,0,0,29);poly(c,[[-25,3],[-25,-5],[-13,-11],[13,-11],[25,-5],[25,3]],'#596d68');poly(c,[[-25,-5],[-13,-11],[13,-11],[25,-5],[13,1],[-13,1]],'#9ba99c');rect(c,-21,-4,42,3,'#b4bda6');rect(c,-16,-11,32,8,'#6d8078');rect(c,-12,-30,24,20,'#778b80');rect(c,-10,-30,6,19,'#9bada0');rect(c,6,-29,6,19,'#4e6864');rect(c,-15,-33,30,4,'#aab5a5');rect(c,-14,-36,28,3,'#697d75');rect(c,-9,-54,18,18,'#354b4a');rect(c,-6,-52,12,14,lit?color:'#6c8177');rect(c,-7,-53,3,15,'#aab3a4');rect(c,5,-53,2,15,'#aab3a4');poly(c,[[-14,-54],[0,-65],[14,-54]],'#b7aa80');rect(c,-8,-57,16,2,'#d4c49a');
 if(lit){glow(0,-45,60,color+'55');glow(0,-45,20,color+'aa');const b=Math.sin(time*3+p.x)*2;poly(c,[[0,-51+b],[5,-45+b],[0,-39+b],[-5,-45+b]],'#fff9cd');for(let i=0;i<4;i++){const a=time*.8+i*1.7;circle(c,Math.cos(a)*20,-42+Math.sin(a*1.8)*16,1.3,color)}}
 else {const b=Math.sin(time*2+p.x)*3;poly(c,[[0,-77+b],[4,-72+b],[0,-67+b],[-4,-72+b]],'#e2d9a8');glow(0,-73+b,16,'#e5d6a440')}
 c.restore();
}
function drawPlayer(time){const x=Math.round(player.x),y=Math.round(player.y),b=player.moving?Math.sin(player.walk*11)*2:Math.sin(time*2)*.5;shadow(c,x,y,12);const facing=player.dir;c.save();c.translate(x,y);c.scale(facing,1);const st=player.moving?Math.sin(player.walk*13)*4:0;rect(c,-6,-3+st,4,7,'#283437');rect(c,2,-3-st,4,7,'#283437');rect(c,-7,2+st,5,2,'#a08158');rect(c,2,2-st,5,2,'#a08158');poly(c,[[-8,-18+b],[6,-19+b],[10,-5+b],[-11,-5+b]],'#304d59');poly(c,[[-7,-18+b],[0,-19+b],[2,-6+b],[-10,-6+b]],'#587b7a');rect(c,-8,-8+b,16,2,'#c6a674');rect(c,-9,-16+b,5,9,'#806748');rect(c,6,-16+b,4,10,'#b2aa87');rect(c,-5,-28+b,11,11,'#ddba91');rect(c,3,-23+b,2,2,'#374c49');poly(c,[[-9,-26+b],[-6,-32+b],[3,-33+b],[9,-27+b],[6,-25+b],[-10,-25+b]],'#b06647');rect(c,-5,-31+b,7,2,'#d3a075');rect(c,8,-11+b,2,3,'#e3c194');rect(c,10,-10+b,5,7,'#d0b672');rect(c,11,-9+b,3,5,'#fff0ad');glow(12,-7+b,25,'#ffe6a43d');
 const weapon=currentWeapon();c.save();c.translate(-8,-10+b);c.rotate(-.27);if(weapon.kind==='bow'){c.strokeStyle=weapon.color;c.lineWidth=2;c.beginPath();c.arc(-3,-4,12,-Math.PI/2,Math.PI/2);c.stroke();line(c,[{x:-3,y:-16},{x:-3,y:8}],'#e8c89c',1)}
 else{rect(c,-2,0,4,10,'#694f36');rect(c,-5,-2,10,3,'#d7b97e');if(weapon.kind==='axe'){rect(c,-2,-19,4,18,'#8e7450');poly(c,[[-1,-21],[10,-20],[14,-12],[4,-9],[-1,-12]],weapon.color)}else{rect(c,-2,-(weapon.kind==='spear'?25:16),4,weapon.kind==='spear'?24:15,weapon.color);poly(c,[[-2,-16],[0,-21],[2,-16]],weapon.color)}}c.restore();c.restore();
 if(hurtCooldown>.28&&Math.floor(time*15)%2===0){ellipse(c,x,y-13,13,16,'#f3a5a438')}}
function render(time){
 c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#2d5a69';c.fillRect(0,0,ww,hh);c.save();c.translate(ww/2,hh/2);c.scale(zoom,zoom);const cx=Math.round(cam.x),cy=Math.round(cam.y);c.translate(-cx,-cy);c.imageSmoothingEnabled=false;
 const left=cx-ww/zoom/2-90,right=cx+ww/zoom/2+90,top=cy-hh/zoom/2-90,bottom=cy+hh/zoom/2+90;
 c.drawImage(terrain,0,0);
 const stack=objects.filter(o=>o.x>left&&o.x<right&&o.y>top&&o.y<bottom).concat(places.filter(o=>o.x>left&&o.x<right&&o.y>top&&o.y<bottom),enemies.filter(o=>o.hp>0&&o.x>left&&o.x<right&&o.y>top&&o.y<bottom),[{...player,type:'player'}]).sort((a,b)=>a.y-b.y);
 for(const d of state.drops)if(d.x>left&&d.x<right&&d.y>top&&d.y<bottom)drawCoinDrop(d,time);
 for(const o of stack){if(o.type==='player')drawPlayer(time);else if(o.type==='enemy')drawEnemy(o,time);else if(['relic','cache','camp','sanctuary','shop','fortune'].includes(o.type))drawPlace(o,time);else drawObject(o)}
 drawCombatEffects(time);
 // Living motes drift above the forest paths.
 for(let i=0;i<30;i++){const x=cx+Math.sin(i*12.7+time*.13)*ww/(zoom*1.6),y=cy+Math.cos(i*7.1+time*.16)*hh/(zoom*1.6);if(landAt(x,y)){const a=.18+.28*(.5+.5*Math.sin(time*1.2+i));circle(c,x,y,i%6===0?1.7:1,'rgba(249,231,165,'+a+')')}}
 c.restore();
}
function tick(now){let dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;
 if(mode==='play'){
  let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;
  let n=Math.hypot(dx,dy);if(n>1){dx/=n;dy/=n}if(n>.06){let nx=player.x+dx*145*dt,ny=player.y+dy*145*dt,oldX=player.x,oldY=player.y;if(isWalkable(nx,player.y))player.x=nx;if(isWalkable(player.x,ny))player.y=ny;player.moving=Math.hypot(player.x-oldX,player.y-oldY)>.01;player.walk+=dt;state.steps+=Math.hypot(player.x-oldX,player.y-oldY);if(Math.abs(dx)>.1)player.dir=dx>0?1:-1;if(attackFlash<=0)aimAngle=Math.atan2(dy,dx);dirty=true;if(reveal())updateHud()}else player.moving=false;
  updateCombat(dt);
  const f=1-Math.exp(-dt*8);cam.x+=(player.x-cam.x)*f;cam.y+=(player.y-cam.y)*f;updateNearby();$('region').textContent=regionAt(player.x,player.y);
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').classList.remove('visible')}
  saveTimer+=dt;if(saveTimer>2){saveTimer=0;if(dirty)save()}
  lastMini+=dt;if(lastMini>=.16){drawMap(mini);lastMini=0}
 }else if(mode==='title'){cam.x=camp.x+Math.sin(elapsed*.13)*85;cam.y=camp.y+Math.cos(elapsed*.1)*30}
 render(elapsed);requestAnimationFrame(tick);
}
// Combat, merchants and the game-only currency economy.
function currentWeapon(){return weapons.find(w=>w.id===state.equipped)||weapons[0]}
function updateCombatHud(){
 const w=currentWeapon(),hp=Math.ceil(state.hp),key=[hp,state.coins,w.id].join('/');
 if(key===lastCombatHud)return;lastCombatHud=key;
 $('hpValue').textContent=hp+' / 100';$('healthBar').style.width=state.hp+'%';
 $('coins').textContent=state.coins.toLocaleString('en-US');$('weaponName').textContent=w.name;$('weaponIcon').textContent=w.icon;
}
function makeEnemies(){
 const list=[];
 for(const [tx,ty,kind] of spawnSpec){
  const home=point(tx,ty);let chosen=null;
  for(let r=0;r<=7&&!chosen;r++){
   for(let i=0;i<Math.max(1,r*8);i++){
    const a=2*Math.PI*i/Math.max(1,r*8),x=home.x+Math.cos(a)*r*12,y=home.y+Math.sin(a)*r*12;
    if(isWalkable(x,y)&&dist({x,y},camp)>SAFE_RADIUS+60&&places.every(p=>dist({x,y},p)>48)&&list.every(p=>dist({x,y},p)>33)){chosen={x,y};break}
   }
  }
  if(chosen){const k=enemyKinds[kind];list.push({...chosen,homeX:chosen.x,homeY:chosen.y,type:'enemy',kind,hp:k.hp,respawn:0,windup:0,cooldown:rand(tx,ty,33)*.5,flash:0,dir:1,active:false,seed:rand(tx,ty,43),move:0})}
 }
 return list;
}
function safeAt(x,y){return Math.hypot(x-camp.x,y-camp.y)<SAFE_RADIUS}
function moveEnemy(e,dx,dy,amount){
 const a=Math.atan2(dy,dx);
 for(const offset of [0,.5,-.5,1.05,-1.05,1.57,-1.57]){
  const nx=e.x+Math.cos(a+offset)*amount,ny=e.y+Math.sin(a+offset)*amount;
  if(safeAt(nx,ny)||!isWalkable(nx,ny))continue;
  if(enemies.some(o=>o!==e&&o.hp>0&&Math.hypot(nx-o.x,ny-o.y)<15))continue;
  e.x=nx;e.y=ny;e.dir=dx>=0?1:-1;e.move=.15;return true;
 }
 return false;
}
function resetEnemy(e){
 e.x=e.homeX;e.y=e.homeY;e.hp=enemyKinds[e.kind].hp;e.respawn=0;e.windup=0;e.cooldown=.5;e.flash=0;e.active=false;e.move=0;
}
function floatText(x,y,text,color='#ffdf99'){effects.push({kind:'text',x,y,text,color,life:.85,max:.85})}
function hitEnemy(e,damage,angle){
 if(e.hp<=0)return;
 e.hp=Math.max(0,e.hp-damage);e.flash=.20;e.active=true;floatText(e.x,e.y-35,'−'+damage,'#fff0c8');
 if(e.hp===0){
  e.respawn=28;e.windup=0;state.kills++;const amount=enemyKinds[e.kind].reward;
  state.drops.push({x:e.x,y:e.y,amount});effects.push({kind:'burst',x:e.x,y:e.y-10,life:.52,max:.52,color:enemyKinds[e.kind].color});
  save();
 }else if(Number.isFinite(angle)&&e.kind!=='stone'){
  const nx=e.x+Math.cos(angle)*9,ny=e.y+Math.sin(angle)*9;if(!safeAt(nx,ny)&&isWalkable(nx,ny)){e.x=nx;e.y=ny}
 }
}
function damagePlayer(amount){
 if(mode!=='play'||hurtCooldown>0||safeAt(player.x,player.y))return;
 state.hp=Math.max(0,state.hp-amount);hurtCooldown=.7;dirty=true;floatText(player.x,player.y-36,'−'+amount,'#ffa69a');
 if(state.hp===0){
  state.hp=100;player.x=camp.x;player.y=camp.y+64;player.moving=false;cam.x=player.x;cam.y=player.y;
  keys.clear();attackHeld=false;resetStick();projectiles.length=0;effects.length=0;
  for(const e of enemies)if(e.hp>0)resetEnemy(e);
  hurtCooldown=1.5;attackCooldown=.3;reveal();updateHud();save();
  toast('You fell in the wilds. Your coins and weapons are safe.');
 }else updateCombatHud();
}
function attack(){
 if(mode!=='play'||attackCooldown>0)return;
 const w=currentWeapon();let target=null,d=Infinity;
 for(const e of enemies){if(e.hp<=0)continue;const dd=dist(player,e);if(dd<d&&dd<=w.range+(w.kind==='bow'?0:5)){d=dd;target=e}}
 if(target)aimAngle=Math.atan2(target.y-player.y,target.x-player.x);
 player.dir=Math.cos(aimAngle)>=0?1:-1;attackCooldown=w.cooldown;attackFlash=.23;
 if(w.kind==='bow'){
  const vx=Math.cos(aimAngle)*440,vy=Math.sin(aimAngle)*440;
  projectiles.push({x:player.x+Math.cos(aimAngle)*13,y:player.y+Math.sin(aimAngle)*13,vx,vy,life:w.range/440,kind:'arrow',damage:w.damage,color:w.color,pierced:new Set()});
  return;
 }
 effects.push({kind:w.kind==='spear'?'thrust':'slash',x:player.x,y:player.y-6,angle:aimAngle,range:w.range,color:w.color,life:.24,max:.24});
 for(const e of enemies){
  if(e.hp<=0||dist(player,e)>w.range+5)continue;
  const direction=Math.atan2(e.y-player.y,e.x-player.x),delta=Math.atan2(Math.sin(direction-aimAngle),Math.cos(direction-aimAngle)),arc=w.kind==='axe'?1.48:w.kind==='spear'?.52:1.04;
  if(Math.abs(delta)<=arc)hitEnemy(e,w.damage,aimAngle);
 }
}
function updateCombat(dt){
 attackCooldown=Math.max(0,attackCooldown-dt);attackFlash=Math.max(0,attackFlash-dt);hurtCooldown=Math.max(0,hurtCooldown-dt);
 const safe=safeAt(player.x,player.y);
 if(safe&&state.hp<100){state.hp=Math.min(100,state.hp+24*dt);dirty=true}
 if(attackHeld||keys.has(' '))attack();
 for(const e of enemies){
  const k=enemyKinds[e.kind];
  if(e.hp<=0){e.respawn-=dt;if(e.respawn<=0&&Math.hypot(player.x-e.homeX,player.y-e.homeY)>200)resetEnemy(e);continue}
  e.flash=Math.max(0,e.flash-dt);e.cooldown=Math.max(0,e.cooldown-dt);e.move=Math.max(0,e.move-dt);
  const pd=dist(player,e),hd=Math.hypot(e.x-e.homeX,e.y-e.homeY);
  if(pd>600&&hd<3){e.active=false;e.windup=0;continue}
  if(safe||hd>315||pd>k.aggro+100){e.active=false;e.windup=0;if(hd>5)moveEnemy(e,e.homeX-e.x,e.homeY-e.y,k.speed*.85*dt);continue}
  if(pd<k.aggro)e.active=true;
  if(!e.active){if(hd>7)moveEnemy(e,e.homeX-e.x,e.homeY-e.y,k.speed*.7*dt);continue}
  if(e.windup>0){
   e.windup-=dt;
   if(e.windup<=0){
    e.windup=0;e.cooldown=k.recovery;
    if(k.ranged&&pd<k.range+70){
     const a=Math.atan2(player.y-e.y,player.x-e.x);projectiles.push({x:e.x,y:e.y,vx:Math.cos(a)*175,vy:Math.sin(a)*175,life:1.55,kind:'orb',damage:k.damage,color:k.color});
    }else if(!k.ranged&&pd<k.range+10){effects.push({kind:'strike',x:e.x,y:e.y,range:k.range,life:.25,max:.25,color:k.color});damagePlayer(k.damage)}
   }
   continue;
  }
  if(k.ranged&&pd<72){moveEnemy(e,e.x-player.x,e.y-player.y,k.speed*.8*dt);continue}
  if(pd<=k.range){if(e.cooldown<=0){e.windup=k.windup;e.dir=player.x>=e.x?1:-1}}
  else moveEnemy(e,player.x-e.x,player.y-e.y,k.speed*dt);
 }
 // Advance projectiles in small steps and detect crossings rather than tunnelling.
 for(const p of projectiles){
  if(p.life<=0)continue;const old={x:p.x,y:p.y};p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  if(!landAt(p.x,p.y)){p.life=0;continue}
  if(p.kind==='orb'){
   if(safeAt(p.x,p.y)){p.life=0;continue}
   if(lineDistance(player.x,player.y,old,p)<12){damagePlayer(p.damage);p.life=0}
  }else{
   for(const e of enemies){if(e.hp>0&&!p.pierced.has(e)&&lineDistance(e.x,e.y,old,p)<15){p.pierced.add(e);hitEnemy(e,p.damage,Math.atan2(p.vy,p.vx));if(p.pierced.size>=2){p.life=0;break}}}
  }
 }
 projectiles=projectiles.filter(p=>p.life>0);
 let collected=0;
 state.drops=state.drops.filter(d=>{if(dist(player,d)<29){collected+=d.amount;floatText(d.x,d.y-12,'+'+d.amount+' coins','#f3d387');return false}return true});
 if(collected){state.coins+=collected;updateCombatHud();save()}
 for(const fx of effects){fx.life-=dt;if(fx.kind==='text')fx.y-=24*dt}
 effects=effects.filter(fx=>fx.life>0);updateCombatHud();
}
function moneyBanner(label='Your coins'){return '<div class="money-banner"><span>'+label+'</span><strong>◈ '+state.coins.toLocaleString('en-US')+'</strong></div>'}
function weaponRow(w,shopMode){
 const owned=state.owned.includes(w.id),equipped=state.equipped===w.id,disabled=equipped||!owned&&(!shopMode||state.coins<w.cost);
 const label=equipped?'Equipped':owned?'Equip':shopMode?'◈ '+w.cost:'Not owned';
 return '<div class="weapon-row"><div class="weapon-glyph" style="color:'+w.color+'">'+w.icon+'</div><div class="weapon-detail"><h3>'+w.name+'</h3><p>'+w.desc+'</p><div class="weapon-stats"><span>'+w.damage+' DMG</span><span>'+w.range+' RANGE</span><span>'+w.cooldown.toFixed(2)+'s</span></div></div><button class="weapon-action'+(owned?' owned':'')+'" id="weapon-'+w.id+'"'+(disabled?' disabled':'')+'>'+label+'</button></div>';
}
function buyOrEquip(id){
 const w=weapons.find(a=>a.id===id);if(!w)return false;
 if(!state.owned.includes(id)){
  if(mode!=='shop'||state.coins<w.cost)return false;
  state.coins-=w.cost;state.owned.push(id);
 }
 state.equipped=id;updateCombatHud();save();return true;
}
function renderWeapons(shopMode){
 const list=shopMode?weapons:weapons.filter(w=>state.owned.includes(w.id));
 $('panelContent').innerHTML=moneyBanner()+ '<p class="note">'+(shopMode?'Defeat creatures and collect their dropped coins. Purchased weapons are yours permanently.':'Choose any of your owned weapons. More weapons are available at the camp shop.')+'</p>'+list.map(w=>weaponRow(w,shopMode)).join('');
 for(const w of list)$('weapon-'+w.id).onclick=()=>{if(buyOrEquip(w.id))renderWeapons(shopMode)};
}
function showShop(){
 if(mode!=='play')return;openPanel('The Iron Lantern','WEAPON SHOP','', 'play','shop');renderWeapons(true)
}
function showInventory(){
 if(mode!=='play')return;openPanel('Your arsenal','INVENTORY','', 'play','inventory');renderWeapons(false)
}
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
 const x=Math.round(e.x),y=Math.round(e.y),k=enemyKinds[e.kind],flash=e.flash>0,alert=e.windup>0,bob=e.move>0?Math.sin(time*14+e.seed*9)*2:Math.sin(time*3+e.seed*9);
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
 if(e.active||e.hp<k.hp){const ww=e.kind==='stone'?39:31,yy=y-(e.kind==='stone'?48:e.kind==='wraith'?44:38);rect(c,x-ww/2,yy,ww,4,'#182729');rect(c,x-ww/2+1,yy+1,Math.max(0,(ww-2)*e.hp/k.hp),2,k.color);c.font='9px system-ui';c.textAlign='center';c.fillStyle='#f0e2bc';c.fillText(k.name,x,yy-5);if(alert){c.font='bold 12px system-ui';c.fillStyle='#ffdfac';c.fillText('!',x,yy-17)}}
}
function drawCombatEffects(time){
 for(const p of projectiles){if(p.kind==='orb'){glow(p.x,p.y-12,17,'#b89cf680');circle(c,p.x,p.y-12,5,'#d1bafa');circle(c,p.x,p.y-12,2,'#fff2fd')}else{const a=Math.atan2(p.vy,p.vx);line(c,[{x:p.x-Math.cos(a)*15,y:p.y-9-Math.sin(a)*15},{x:p.x,y:p.y-9}],p.color,2);circle(c,p.x,p.y-9,2,'#f8e7c2')}}
 for(const fx of effects){c.save();c.globalAlpha=clamp(fx.life/fx.max,0,1);
  if(fx.kind==='text'){c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=2;c.strokeStyle='#152a2c';c.strokeText(fx.text,fx.x,fx.y);c.fillStyle=fx.color;c.fillText(fx.text,fx.x,fx.y)}
  else if(fx.kind==='slash'){const r=fx.range*.78,progress=1-fx.life/fx.max;c.strokeStyle=fx.color;c.lineWidth=5*(1-progress)+1;c.beginPath();c.arc(fx.x,fx.y,r,fx.angle-1.10+progress*.5,fx.angle+1.10);c.stroke();c.strokeStyle='#fff9d6';c.lineWidth=1;c.beginPath();c.arc(fx.x,fx.y,r+4,fx.angle-.9,fx.angle+.9);c.stroke()}
  else if(fx.kind==='thrust'){line(c,[{x:fx.x,y:fx.y},{x:fx.x+Math.cos(fx.angle)*fx.range,y:fx.y+Math.sin(fx.angle)*fx.range}],fx.color,4)}
  else if(fx.kind==='strike'){c.strokeStyle='#f79475';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,fx.range*(1.15-fx.life/fx.max*.4),0,Math.PI*2);c.stroke()}
  else if(fx.kind==='burst'){for(let i=0;i<8;i++){const r=(1-fx.life/fx.max)*32,a=i*Math.PI/4;circle(c,fx.x+Math.cos(a)*r,fx.y+Math.sin(a)*r,2,fx.color)}}
  c.restore();
 }
}

setMode('title');requestAnimationFrame(tick);
})();
