// 협동 멀티 연결 담당 (window.NET). 방마다 먼저 들어온 한 명이 '방장(허브)' — 모두 방장하고만 이야기함.
// 전송로 2가지: P2P(PeerJS, 깃허브 페이지용) / BC(BroadcastChannel, 같은 브라우저 탭·시험용). window.__netT='bc'면 BC 강제.
// 예전 디펜스 게임 P2P_ROOM의 연결·승계 뼈대를 메시지 방식으로 바꾼 것.
(function(){
const L={msg:[],role:[],peers:[],lost:[]};
const emit=(k,...a)=>{for(const f of L[k])try{f(...a);}catch(e){console.error(e);}};
let T=null; // 현재 전송로
const NET=window.NET={
  on:false,code:'',me:'',hub:false,
  onMsg:f=>L.msg.push(f),onRole:f=>L.role.push(f),onPeers:f=>L.peers.push(f),onLost:f=>L.lost.push(f),
  peers:()=>T?T.peers():[],
  send:(to,o)=>{if(T)T.send(to,o);},           // to: 상대 id (방장은 아무나, 손님은 방장만)
  bcast:o=>{if(T)T.bcast(o);},                  // 방장 → 모든 손님 / 손님 → 방장
  isHub:()=>NET.hub,
  canP2P:()=>/^https?:$/.test(location.protocol)&&!window.claude&&!/claude(usercontent)?\.(ai|com)$/.test(location.hostname),
  join:async(code,kind)=>{
    if(T)await NET.leave();
    code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
    if(code.length<3)throw {code:'방 코드는 3~6자'};
    kind=kind||window.__netT||(NET.canP2P()?'p2p':'bc');
    T=await (kind==='bc'?BC:P2P)(code,{
      role:h=>{NET.hub=h;emit('role',h?'host':'client');},
      msg:(from,o)=>emit('msg',from,o),
      peers:()=>emit('peers',T?T.peers():[]),
      lost:e=>emit('lost',e)});
    NET.on=true;NET.code=code;NET.me=T.me();return code;},
  leave:async()=>{const t=T;T=null;NET.on=false;NET.hub=false;if(t)try{await t.leave();}catch(e){}},
  newCode:()=>{const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let c='';for(let i=0;i<4;i++)c+=A[Math.floor(Math.random()*A.length)];return c;}
};

// 큰 메시지 쪼개기 (PeerJS 한 번에 16KB 안쪽)
const CH=15000;let pid=0;const parts=new Map();
function pack(o){const s=JSON.stringify(o);if(s.length<=CH)return [s];const id=++pid,n=Math.ceil(s.length/CH),a=[];
  for(let k=0;k<n;k++)a.push(JSON.stringify({_p:id,k,n,s:s.slice(k*CH,(k+1)*CH)}));return a;}
function unpack(from,raw){let o;try{o=JSON.parse(raw);}catch(e){return null;}
  if(o&&o._p){const key=from+':'+o._p;let b=parts.get(key);if(!b){b=[];parts.set(key,b);}b[o.k]=o.s;
    if(b.filter(x=>x!=null).length<o.n)return null;parts.delete(key);try{return JSON.parse(b.join(''));}catch(e){return null;}}
  return o;}

// ── P2P (PeerJS) ──
async function loadPeer(){if(window.Peer)return;
  const src=['js/vendor/peerjs.min.js','https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
  for(const u of src){try{await new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);setTimeout(no,6000);});if(window.Peer)return;}catch(e){}}
  throw {code:'연결 도구를 못 불러왔어요'};}
async function P2P(code,cb){
  await loadPeer();
  const hubId='bfort-'+code;let live=true,peer=null,hub=null,isHub=false,conns=new Map(),fails=0,busy=false,myId='';
  const sendC=(c,o)=>{if(c&&c.open)for(const s of pack(o))c.send(s);};
  const plist=()=>isHub?[myId,...conns.keys()]:(hub&&hub._pl)||[];
  const start=()=>new Promise((res,rej)=>{let done=false;const to=setTimeout(()=>{if(!done){done=true;rej('timeout');}},9000);
    const p=new Peer(hubId);
    p.on('open',id=>{if(done)return;done=true;clearTimeout(to);peer=p;myId=id;isHub=true;conns.clear();
      p.on('connection',c=>{
        c.on('open',()=>{conns.set(c.peer,c);sendC(c,{_sys:'peers',a:plist()});for(const x of conns.values())if(x!==c)sendC(x,{_sys:'peers',a:plist()});cb.peers();});
        c.on('data',d=>{const o=unpack(c.peer,d);if(o)cb.msg(c.peer,o);});
        c.on('close',()=>{conns.delete(c.peer);for(const x of conns.values())sendC(x,{_sys:'peers',a:plist()});cb.peers();});});
      p.on('disconnected',()=>{if(live)try{p.reconnect();}catch(e){}});
      cb.role(true);res();});
    p.on('error',e=>{if(done)return;if(e.type!=='unavailable-id'){done=true;clearTimeout(to);p.destroy();return rej(e.type);}
      p.destroy();const q=new Peer();
      q.on('open',id=>{peer=q;myId=id;isHub=false;const c=q.connect(hubId,{reliable:true,serialization:'raw'});hub=c;
        c.on('open',()=>{if(done)return;done=true;clearTimeout(to);cb.role(false);res();});
        c.on('data',d=>{const o=unpack('hub',d);if(!o)return;if(o._sys==='peers'){c._pl=o.a;cb.peers();return;}cb.msg(hubId,o);});
        c.on('close',again);c.on('error',again);});
      q.on('error',e2=>{if(!done){done=true;clearTimeout(to);q.destroy();rej(e2.type);}else again();});});
  });
  const again=async()=>{if(!live||busy)return;busy=true;hub=null;if(peer){try{peer.destroy();}catch(e){}peer=null;}
    await new Promise(r=>setTimeout(r,200+Math.random()*900));
    try{await start();fails=0;}catch(e){if(++fails>=10){busy=false;cb.lost(e);return;}busy=false;return again();}busy=false;};
  try{await start();}catch(e){if(peer)peer.destroy();throw {code:'연결 실패 ('+e+')'};}
  return {me:()=>myId,peers:plist,
    send:(to,o)=>{if(isHub)sendC(conns.get(to),o);else sendC(hub,o);},
    bcast:o=>{if(isHub){const a=pack(o);for(const c of conns.values())if(c.open)for(const s of a)c.send(s);}else sendC(hub,o);},
    leave:async()=>{live=false;try{peer&&peer.destroy();}catch(e){}}};
}

// ── BC (같은 브라우저 안 탭·iframe끼리) ── 방장이 0.5초마다 '살아있음'을 알림, 2초 끊기면 남은 사람 중 id가 가장 작은 쪽이 이어받음
async function BC(code,cb){
  const ch=new BroadcastChannel('bfort-'+code),myId='b'+Math.random().toString(36).slice(2,9);
  let live=true,hubId='',isHub=false,lastHub=0,members=new Map(),cand=null;
  const post=o=>ch.postMessage(o);
  const plist=()=>isHub?[myId,...members.keys()]:[...(BC._pl||[])];
  const becomeHub=()=>{isHub=true;hubId=myId;members.clear();post({k:'hub',id:myId});cb.role(true);cb.peers();};
  ch.onmessage=ev=>{const o=ev.data;if(!live||!o)return;
    if(o.k==='who'&&isHub)post({k:'hub',id:myId});
    else if(o.k==='hub'){if(o.id!==myId){if(isHub&&o.id<myId){isHub=false;cb.role(false);}if(!isHub){const nw=hubId!==o.id;hubId=o.id;lastHub=Date.now();if(nw)post({k:'hi',id:myId,to:hubId});}}}
    else if(o.k==='hi'&&isHub&&o.to===myId){members.set(o.id,Date.now());post({k:'pl',a:plist()});cb.peers();}
    else if(o.k==='beat'&&isHub&&o.to===myId){if(!members.has(o.id)){members.set(o.id,Date.now());post({k:'pl',a:plist()});cb.peers();}else members.set(o.id,Date.now());}
    else if(o.k==='pl'&&!isHub){BC._pl=o.a;cb.peers();}
    else if(o.k==='alive'&&cand)cand.add(o.id);
    else if(o.k==='bye'&&isHub&&members.delete(o.id)){post({k:'pl',a:plist()});cb.peers();}
    else if(o.k==='m'&&(o.to===myId||(o.to==='*'&&o.from===hubId))&&o.from!==myId)cb.msg(o.from,o.d);};
  const iv=setInterval(()=>{if(!live)return;const t=Date.now();
    if(isHub){post({k:'hub',id:myId});let ch2=false;for(const [id,v] of members)if(t-v>2500){members.delete(id);ch2=true;}if(ch2){post({k:'pl',a:plist()});cb.peers();}}
    else if(hubId){post({k:'beat',id:myId,to:hubId});
      if(t-lastHub>2000&&!cand){cand=new Set([myId]);post({k:'alive',id:myId});
        setTimeout(()=>{const c=cand;cand=null;if(!live||Date.now()-lastHub<2000)return;if([...c].sort()[0]===myId)becomeHub();},500);}}},500);
  post({k:'who'});
  await new Promise(r=>setTimeout(r,400));
  if(!hubId)becomeHub();else cb.role(false);
  return {me:()=>myId,peers:plist,
    send:(to,o)=>post({k:'m',from:myId,to:isHub?to:hubId,d:o}),
    bcast:o=>post({k:'m',from:myId,to:isHub?'*':hubId,d:o}),
    leave:async()=>{live=false;clearInterval(iv);post({k:'bye',id:myId});ch.close();}};
}
})();
