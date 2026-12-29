/* Peer-to-peer transport. No account or game server is required. */
'use strict';
(() => {
  const PREFIX='lantern-wilds-v4-', VERSION=4, ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let loader;
  function code(){const a=crypto.getRandomValues(new Uint8Array(10));return Array.from(a,n=>ALPHABET[n%32]).join('')}
  function normalize(value){return String(value||'').trim().toUpperCase().replace(/[-\s]/g,'')}
  function valid(value){return /^[A-HJ-NP-Z2-9]{10}$/.test(normalize(value))}
  function library(){
    if(typeof window.Peer==='function')return Promise.resolve(window.Peer);
    if(!loader)loader=new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';s.async=true;s.crossOrigin='anonymous';
      const timeout=setTimeout(()=>{s.remove();reject(new Error('Could not load the multiplayer connection library.'))},12000);
      s.onload=()=>{clearTimeout(timeout);typeof window.Peer==='function'?resolve(window.Peer):reject(new Error('Multiplayer library unavailable.'))};
      s.onerror=()=>{clearTimeout(timeout);s.remove();reject(new Error('Could not load multiplayer. Check your internet connection.'))};document.head.appendChild(s);
    }).catch(e=>{loader=null;throw e});
    return loader;
  }
  function session(host,room,hooks){
    const peers=new Map();let peer,closed=false,ready=false,timeout,link,channel,localTimer,localChosen=false,signaled=false;
    const localId=host?'local-host':'local-'+code()+code();
    const api={host,room,close,send,broadcast,drop:id=>peers.get(id)?.close()};
    function send(id,message){const conn=peers.get(id);if(!closed&&conn?.open){try{if((conn.dataChannel?.bufferedAmount||0)>500000)return false;conn.send(JSON.stringify({v:VERSION,...message}));return true}catch{return false}}return false}
    function broadcast(message){for(const id of peers.keys())send(id,message)}
    function close(){if(closed)return;closed=true;clearTimeout(timeout);clearTimeout(localTimer);for(const conn of peers.values())conn.close();peers.clear();channel?.close();if(peer&&!peer.destroyed)peer.destroy()}
    function failure(message){if(closed)return;close();hooks.error(message)}
    function wire(conn,kind='webrtc'){
      const id=conn.peer;let opened=false;
      if(peers.has(id)){conn.close();return}
      peers.set(id,conn);
      const pending=setTimeout(()=>{if(!opened)conn.close()},35000);
      conn.on('open',()=>{if(closed)return;opened=true;clearTimeout(pending);if(!host){ready=true;clearTimeout(timeout)}hooks.connected(id,kind)});
      conn.on('data',raw=>{if(closed||typeof raw!=='string'||raw.length>200000)return;try{const m=JSON.parse(raw);if(m&&m.v===VERSION&&typeof m.type==='string')hooks.message(id,m)}catch{}});
      const lost=()=>{clearTimeout(pending);if(peers.get(id)!==conn)return;peers.delete(id);if(closed)return;if(host){if(opened)hooks.disconnected(id)}else failure('Connection to the host was lost. Ask them to create or reopen the lobby.')};
      conn.on('close',lost);conn.on('error',lost);
      // A failure in ICE negotiation is different from an invalid invite code.
      if(kind==='webrtc'&&conn.peerConnection?.addEventListener){
        const pc=conn.peerConnection;
        pc.addEventListener('iceconnectionstatechange',()=>{if(!host&&!closed&&!ready&&pc.iceConnectionState==='failed')failure('The network could not establish a direct peer connection. Try Wi-Fi or another network.')});
      }
    }
    function post(kind,to,data){channel?.postMessage({kind,to,from:localId,version:VERSION,data})}
    function localConnection(id){
      const listeners=new Map();
      const conn={peer:id,open:false,on(event,fn){if(!listeners.has(event))listeners.set(event,[]);listeners.get(event).push(fn)},emit(event,...args){for(const fn of listeners.get(event)||[])fn(...args)},send(raw){if(conn.open)post('data',id,raw)},close(){if(!conn.open)return;conn.open=false;post('close',id);conn.emit('close')}};
      wire(conn,'local');conn.open=true;conn.emit('open');return conn;
    }
    // Same-device tabs can play without WebRTC negotiation. This never transports
    // packets between devices; internet guests use the WebRTC route below.
    if(typeof window.BroadcastChannel==='function'){
      try{
        channel=new window.BroadcastChannel(PREFIX+room);
        channel.onmessage=({data:m})=>{
          if(closed||!m||m.version!==VERSION||m.to!==localId||typeof m.from!=='string'||m.from===localId)return;
          if(host&&m.kind==='probe'&&ready&&m.from.startsWith('local-')&&!peers.has(m.from)&&peers.size<6){localConnection(m.from);post('accept',m.from);return}
          if(!host&&m.kind==='accept'&&m.from==='local-host'&&!ready&&!peer){localChosen=true;clearTimeout(localTimer);localConnection('local-host');return}
          const conn=peers.get(m.from);if(!conn||typeof conn.emit!=='function')return;
          if(m.kind==='data')conn.emit('data',m.data);else if(m.kind==='close'){conn.open=false;conn.emit('close')}
        };
      }catch{channel=null}
    }
    timeout=setTimeout(()=>failure(host?'Could not reach the lobby signaling service. Try again.':signaled?'The invite was submitted, but a peer connection could not be established. Check your network or try Wi-Fi.':'Could not reach the lobby signaling service. Check the code and your connection.'),35000);
    function startPeer(){
      if(closed||localChosen)return;
      library().then(Peer=>{
        if(closed||localChosen)return;
        if(!window.RTCPeerConnection){failure('This browser does not support peer-to-peer multiplayer.');return}
        peer=host?new Peer(PREFIX+room,{debug:1}):new Peer({debug:1});
        peer.on('open',()=>{if(closed)return;if(host){ready=true;clearTimeout(timeout);hooks.ready()}else{signaled=true;hooks.warning?.('Lobby code submitted. Negotiating the encrypted peer connection…');try{link=peer.connect(PREFIX+room,{reliable:true,metadata:{version:VERSION}});wire(link)}catch{failure('Could not establish a peer connection. Try again.')}}});
        peer.on('connection',conn=>{if(!host||closed||peers.size>=6){conn.close();return}wire(conn)});
        peer.on('error',e=>{if(closed)return;if(host&&ready&&e.type!=='unavailable-id'){hooks.warning?.('Signaling problem. Existing connections may still work.');return}failure(e.type==='peer-unavailable'?'Lobby not found. Check the code and make sure the host is online.':e.type==='unavailable-id'?'Lobby code is already in use. Create a new lobby.':'Multiplayer connection failed. Try another network or try again.')});
        peer.on('disconnected',()=>{if(!closed&&peer&&!peer.destroyed){try{peer.reconnect()}catch{}hooks.warning?.('Signaling connection interrupted.')}});
      }).catch(e=>failure(e.message||'Multiplayer could not connect.'));
    }
    if(!host&&channel){post('probe','local-host');localTimer=setTimeout(startPeer,650)}else startPeer();
    return api;
  }
  window.LanternNet={create:(hooks,room=code())=>session(true,room,hooks),join:(room,hooks)=>session(false,normalize(room),hooks),normalize,valid,code};
})();
