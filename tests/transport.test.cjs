const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'..','multiplayer.js'),'utf8');
const registry=new Map(),queue=[];let serial=0;
class Emitter{constructor(){this.handlers={}}on(name,f){(this.handlers[name]||=[]).push(f)}emit(name,...args){for(const f of this.handlers[name]||[])f(...args)}}
class Connection extends Emitter{constructor(peer,meta){super();this.peer=peer;this.metadata=meta;this.open=false;this.dataChannel={bufferedAmount:0}}send(value){assert(this.open);queue.push(()=>this.other.emit('data',value))}close(){if(!this.open)return;this.open=false;this.other.open=false;queue.push(()=>{this.emit('close');this.other.emit('close')})}}
class Peer extends Emitter{
 constructor(id,opts){super();this.id=typeof id==='string'?id:'random-'+(++serial);this.destroyed=false;registry.set(this.id,this);queue.push(()=>this.emit('open',this.id))}
 connect(id,opts){assert.equal(opts.serialization,undefined,'PeerJS default binary serialization is used');assert.equal(opts.reliable,true);const target=registry.get(id);if(!target)throw Error('missing peer');const a=new Connection(id,opts.metadata),b=new Connection(this.id,opts.metadata);a.other=b;b.other=a;queue.push(()=>{target.emit('connection',b);a.open=b.open=true;a.emit('open');b.emit('open')});return a}
 destroy(){this.destroyed=true;registry.delete(this.id)}
}
const env={window:{Peer,RTCPeerConnection:function(){}},crypto:{getRandomValues:a=>a.fill(1)},setTimeout:()=>5,clearTimeout(){},console};vm.createContext(env);vm.runInContext(source,env);
const n=env.window.LanternNet,room=n.code();assert(n.valid(room));assert.equal(n.normalize(' abcd-efghjk '),'ABCDEFGHJK');
let host,guest,hostReady=false,guestConnected=false,guestId='',messages=[],closed=false;
host=n.create({ready:()=>hostReady=true,connected:id=>guestId=id,disconnected:()=>closed=true,error:e=>{throw Error(e)},message:(id,m)=>{messages.push(m.type);host.send(id,{type:'welcome'})}},room);
guest=n.join(room,{ready(){},connected:id=>{guestConnected=true;guest.send(id,{type:'hello'})},message:(id,m)=>messages.push(m.type),error:()=>closed=true});
(async()=>{for(let i=0;i<10;i++){await Promise.resolve();while(queue.length)queue.shift()()}assert(hostReady);assert(guestConnected);assert(guestId);assert.deepEqual(messages,['hello','welcome']);guest.close();while(queue.length)queue.shift()();assert(closed);host.close();console.log('PASS actual transport wrapper: code, create, join, supported serializer, message delivery and close');
 const channels=new Map();
 class BroadcastChannel{constructor(name){this.name=name;if(!channels.has(name))channels.set(name,new Set());channels.get(name).add(this)}postMessage(data){for(const c of channels.get(this.name)||[])if(c!==this)queue.push(()=>c.onmessage?.({data:JSON.parse(JSON.stringify(data))}))}close(){channels.get(this.name)?.delete(this)}}
 env.window.BroadcastChannel=BroadcastChannel;
 let localHost,localGuest,localReady=false,localKind='',got=[];
 localHost=n.create({ready:()=>localReady=true,connected(){},disconnected(){},error:e=>{throw Error(e)},message:(id,m)=>{got.push(m.type);localHost.send(id,{type:'welcome'})}},room);
 for(let i=0;i<5;i++){await Promise.resolve();while(queue.length)queue.shift()()}assert(localReady);
 localGuest=n.join(room,{ready(){},connected(id,kind){localKind=kind;localGuest.send(id,{type:'hello'})},message:(id,m)=>got.push(m.type),error(){}});
 for(let i=0;i<5;i++){await Promise.resolve();while(queue.length)queue.shift()()}assert.equal(localKind,'local');assert.deepEqual(got,['hello','welcome']);localGuest.close();while(queue.length)queue.shift()();localHost.close();console.log('PASS same-device BroadcastChannel connection and message delivery')})();
