const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'..','multiplayer.js'),'utf8');
const channels=new Map(),queue=[],intervals=new Map();let now=10000,timerId=0,sent=0;
class Channel{
 constructor(topic,opts){this.topic=topic;this.opts=opts;this.open=false;this.callback=null;this.status=null;}
 on(type,filter,cb){assert.equal(type,'broadcast');assert.equal(filter.event,'lantern-packet');this.callback=cb;return this}
 subscribe(cb){this.status=cb;this.open=true;if(!channels.has(this.topic))channels.set(this.topic,new Set());channels.get(this.topic).add(this);queue.push(()=>cb('SUBSCRIBED'));return this}
 send(packet){assert(this.open,'not subscribed');assert.equal(packet.type,'broadcast');assert.equal(packet.event,'lantern-packet');sent++;const copy=JSON.parse(JSON.stringify(packet));for(const target of channels.get(this.topic)||[])if(target!==this&&target.open)queue.push(()=>target.callback({payload:copy.payload}));return Promise.resolve('ok')}
 close(){this.open=false;channels.get(this.topic)?.delete(this);return Promise.resolve('ok')}
}
const sdk={createClient(url,key,opts){assert(url.startsWith('https://'));assert(key.startsWith('sb_publishable_'));assert.equal(opts.auth.persistSession,false);return {channel:(topic,options)=>new Channel(topic,options),removeChannel:c=>c.close(),realtime:{disconnect(){}}}}};
const FakeDate=class extends Date{static now(){return now}};
const env={window:{supabase:sdk},crypto:webcrypto,TextEncoder,Uint8Array,Date:FakeDate,setInterval:fn=>{intervals.set(++timerId,fn);return timerId},clearInterval:id=>intervals.delete(id),setTimeout,clearTimeout,console};
vm.createContext(env);vm.runInContext(source,env);
const n=env.window.LanternNet;
assert(n.valid(n.code()));assert.equal(n.normalize(' abcd-efghjk '),'ABCDEFGHJK');
async function settle(){for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,3));while(queue.length)queue.shift()()}}
function time(ms){now+=ms;for(const cb of [...intervals.values()])cb()}
(async()=>{
 const room='ABCDEFGHJK',received=[];let host,guest,guest2,hostReady=false,hostId,guestId,guest2Id,joined=0,left=0,guestError='',invalidError='';
 host=n.create({ready:()=>hostReady=true,connected:id=>guestId=id,disconnected:()=>left++,error:e=>{throw Error(e)},message:(id,m)=>{received.push(['host',m.type]);if(m.type==='hello')host.send(id,{type:'welcome'})}},room);
 await settle();assert(hostReady);assert([...channels.keys()].every(t=>!t.includes(room)),'invite code hashed into channel topic');
 guest=n.join(room,{ready(){},connected(id,kind){assert.equal(kind,'realtime');hostId=id;joined++;guest.send(id,{type:'hello'})},message:(id,m)=>received.push(['guest',m.type]),error:e=>guestError=e});
 await settle();assert.equal(joined,1);assert(guestId);assert(hostId);assert.deepEqual(received,[['host','hello'],['guest','welcome']]);
 guest2=n.join(room,{ready(){},connected(id,kind){assert.equal(id,hostId);assert.equal(kind,'realtime');joined++;guest2.send(id,{type:'hello'})},message:(id,m)=>received.push(['guest2',m.type]),error:e=>guestError=e});
 await settle();assert.equal(joined,2);guest2Id=guestId;
 let before=sent;assert(host.broadcast({type:'snapshot',seq:7}));await settle();assert.equal(sent,before+1,'host broadcasts once for all guests');assert(received.some(x=>x[0]==='guest'&&x[1]==='snapshot'));assert(received.some(x=>x[0]==='guest2'&&x[1]==='snapshot'));
 guest.send(hostId,{type:'input',x:1,y:0});await settle();assert(received.some(x=>x[0]==='host'&&x[1]==='input'));
 assert.equal(guest.broadcast({type:'spoof'}),false);guest2.close();await settle();assert.equal(left,1);
 // No host at a different room code: an explicit timeout, not an endless connection screen.
 const invalid=n.join('ZZZZZZZZZZ',{ready(){},connected(){throw Error('wrong room accepted')},message(){},error:e=>invalidError=e});
 await settle();time(13000);await settle();assert.match(invalidError,/No host responded/);
 // Heartbeats keep a lobby open; terminating the host ends the guest session.
 time(3000);await settle();assert.equal(guestError,'');host.close();await settle();assert.match(guestError,/host ended/);
 assert.equal(intervals.size,0);
 console.log('PASS Realtime transport: hashed room, host discovery, guest handshake, directed messages, single party broadcast, input, invalid room timeout, heartbeat, disconnect.');
})().catch(e=>{console.error(e);process.exitCode=1});
