/* Supabase Realtime transport for the host-authoritative co-op game.
   Rooms are temporary, isolated by a high-entropy invite topic, and do not store game data. */
'use strict';
(() => {
  const PREFIX='lantern-wilds-v5-',VERSION=5,ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const URL='https://ltmtpvikcesouqvsjesq.supabase.co',KEY='sb_publishable_KOjnEhrHQ3vmbZHQI2ZJYA_12cH2zrB';
  const SDK='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0';
  let loader;
  function code(){const a=crypto.getRandomValues(new Uint8Array(10));return Array.from(a,n=>ALPHABET[n%32]).join('')}
  function normalize(value){return String(value||'').trim().toUpperCase().replace(/[-\s]/g,'')}
  function valid(value){return /^[A-HJ-NP-Z2-9]{10}$/.test(normalize(value))}
  function id(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
  const validId=value=>typeof value==='string'&&/^[a-f0-9]{32}$/.test(value);
  async function topic(room){
    // Hash the invite code so the room topic never contains the shareable code itself.
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(PREFIX+room));
    return PREFIX+Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function library(){
    if(typeof window.supabase?.createClient==='function')return Promise.resolve(window.supabase);
    if(!loader)loader=new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src=SDK;s.async=true;s.crossOrigin='anonymous';
      const timeout=setTimeout(()=>{s.remove();reject(new Error('The online connection library could not load. Check your internet connection.'))},12000);
      s.onload=()=>{clearTimeout(timeout);typeof window.supabase?.createClient==='function'?resolve(window.supabase):reject(new Error('Online multiplayer library is unavailable.'))};
      s.onerror=()=>{clearTimeout(timeout);s.remove();reject(new Error('The online connection library could not load. Check your internet connection.'))};document.head.appendChild(s);
    }).catch(e=>{loader=null;throw e});
    return loader;
  }
  function session(host,room,hooks){
    const peers=new Map(),self=id();let client,channel,closed=false,subscribed=false,ready=false,hostId='',timer,connectionDeadline=Date.now()+20000,lastHost=0,lastSent=0,lastProbe=0,lastWarn=0,missed=0;
    const api={host,room,close,send,broadcast,drop,kind:'realtime'};
    function warn(message){const now=Date.now();if(now-lastWarn>1500||!lastWarn){lastWarn=now;hooks.warning?.(message)}}
    function post(kind,to,body){
      if(closed||!subscribed||!channel)return false;
      const payload={v:VERSION,kind,from:self,to,body};
      try{
        const result=channel.send({type:'broadcast',event:'lantern-packet',payload});
        lastSent=Date.now();
        Promise.resolve(result).then(status=>{if(closed)return;if(status==='ok')missed=0;else if(++missed>=3)warn('Online connection interrupted. Waiting for the server…')}).catch(()=>{if(!closed&&++missed>=3)warn('Online connection interrupted. Waiting for the server…')});
        return true;
      }catch{return false}
    }
    function send(to,message){
      if(host?!peers.has(to):to!==hostId||!ready)return false;
      if(!message||typeof message.type!=='string')return false;
      return post('data',to,message)
    }
    function broadcast(message){if(!host||!peers.size)return false;return post('data','*',message)}
    function drop(peer){
      if(!host||!peers.has(peer))return;
      post('drop',peer);peers.delete(peer);hooks.disconnected(peer)
    }
    function close(){
      if(closed)return;
      if(subscribed){if(host){if(peers.size)post('closed','*')}else if(hostId)post('leave',hostId)}
      closed=true;clearInterval(timer);peers.clear();
      if(client&&channel)Promise.resolve(client.removeChannel(channel)).catch(()=>{});
      try{client?.realtime?.disconnect()}catch{}
    }
    function failure(message){if(closed)return;close();hooks.error(message)}
    function receive({payload:m}){
      if(closed||!m||m.v!==VERSION||!validId(m.from)||m.from===self||typeof m.kind!=='string'||(m.to!==self&&m.to!=='*'))return;
      const now=Date.now();
      if(host){
        if(m.kind==='probe'&&m.to==='*'){
          if(!peers.has(m.from)){
            if(peers.size>=6){post('full',m.from);return}
            peers.set(m.from,now);hooks.connected(m.from,'realtime')
          }else peers.set(m.from,now);
          post('accept',m.from);return
        }
        if(!peers.has(m.from)||m.to!==self)return;
        peers.set(m.from,now);
        if(m.kind==='leave'){peers.delete(m.from);hooks.disconnected(m.from);return}
        if(m.kind==='ping'){post('pong',m.from);return}
        if(m.kind!=='data')return;
      }else{
        if(!ready){
          if(m.kind==='full'&&m.to===self){failure('This lobby is full. Ask the host for another lobby.');return}
          if(m.kind!=='accept'||m.to!==self)return;
          hostId=m.from;lastHost=now;ready=true;connectionDeadline=0;hooks.connected(hostId,'realtime');return
        }
        if(m.from!==hostId)return;
        lastHost=now;
        if(m.kind==='closed'||m.kind==='drop'){failure(m.kind==='closed'?'The host ended the expedition.':'The host closed your connection.');return}
        if(m.kind!=='data')return;
      }
      const body=m.body;
      if(!body||typeof body.type!=='string')return;
      try{if(JSON.stringify(body).length>200000)return}catch{return}
      hooks.message(m.from,body)
    }
    function monitor(){
      if(closed)return;const now=Date.now();
      if(connectionDeadline&&now>connectionDeadline){failure(subscribed&&!host?'No host responded to this invite. Check the code and make sure the host’s lobby is open.':'The multiplayer server did not respond. Check your connection and try again.');return}
      if(!subscribed)return;
      if(host){
        for(const [peer,seen] of peers)if(now-seen>25000){peers.delete(peer);hooks.disconnected(peer)}
        if(peers.size&&now-lastSent>2500)post('heartbeat','*')
      }else if(!ready){
        if(now-lastProbe>1000){lastProbe=now;post('probe','*')}
      }else{
        if(now-lastHost>25000){failure('The host is no longer responding. Rejoin once their game is open.');return}
        if(now-lastSent>2500)post('ping',hostId)
      }
    }
    timer=setInterval(monitor,500);
    Promise.all([library(),topic(room)]).then(([sdk,roomTopic])=>{
      if(closed)return;
      client=sdk.createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},realtime:{params:{eventsPerSecond:15}}});
      channel=client.channel(roomTopic,{config:{broadcast:{self:false,ack:false},private:false}});
      channel.on('broadcast',{event:'lantern-packet'},receive).subscribe((status,error)=>{
        if(closed)return;
        if(status==='SUBSCRIBED'){
          const reconnect=ready&&!subscribed;subscribed=true;missed=0;
          if(host){connectionDeadline=0;if(!ready){ready=true;hooks.ready()}else if(reconnect)warn('Online connection restored.')}
          else if(!ready){connectionDeadline=Date.now()+12000;warn('Connected to multiplayer server. Looking for the host…');lastProbe=Date.now();post('probe','*')}
          else{connectionDeadline=0;lastHost=Date.now();post('ping',hostId);if(reconnect)warn('Online connection restored.')}
        }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
          if(subscribed||!connectionDeadline)connectionDeadline=Date.now()+15000;
          subscribed=false;warn('Connecting to multiplayer server…');
          if(error)console.warn('Lantern multiplayer channel:',error.message||status)
        }
      });
    }).catch(e=>failure(e.message||'Online multiplayer could not connect.'));
    return api;
  }
  window.LanternNet={create:(hooks,room=code())=>session(true,room,hooks),join:(room,hooks)=>session(false,normalize(room),hooks),normalize,valid,code};
})();
