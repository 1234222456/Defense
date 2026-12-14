/* 같이 하기 (실시간 협동 2~4명) — 방장 권위.
   방장: 게임 전체를 돌리고 0.1초마다 적·페이즈·코어·플레이어 위치를 보냄, 바뀐 칸은 묶어서 보냄, 기지가 바뀌면 월드 통째.
   손님: 자기 이동·무기·카드는 그대로, 적은 받은 대로 그림(AI 없음), 월드는 잠금(W.ro), 적에게 준 최종 피해만 방장에게 보냄.
   shortcut: 손님 화면엔 적 화살·돌·포탑 모델·둥지가 안 보이고, 손님 소환수는 적이 안 노림 — 필요하면 fx 방송을 더함 */
window.COOP=(function(){'use strict';
if(!window.NET||!window.GM||!window.W)return null;
const {V3}=W,LS=localStorage,G=GM.G,pl=GM.pl;
const C={on:false,cli:false,started:false,rem:[]};
const REM=new Map();// id → {id,p,tp,yaw,tyw,down,out,nm,mdl,last}
const REP=new Map();// 손님: nid → 적 사본
const known=new Map();let NID=0;// 방장: nid → 적
const dirty=new Map();let HITS=[],PQ=[],snapT=0,sendT=0,lastBase='',lastTN='',me='';const CT=[];// PQ: 보낼 적 탄 · CT: 손님 쪽 포탑·둥지 모습
const r2=v=>Math.round(v*100)/100,ST=['burn','burnD','chill','frozen','wet','slowT','slowK','windT'];
const myName=()=>(LS.getItem('bf_name')||'').slice(0,8)||'용사';

/* ---------- 원격 플레이어 모습: 영웅 모델 + 이름표 ---------- */
function tag(r){const cv=document.createElement('canvas');cv.width=256;cv.height=64;const x=cv.getContext('2d');x.font='bold 30px sans-serif';x.textAlign='center';
  x.fillStyle='rgba(24,18,32,.78)';x.fillRect(18,8,220,48);x.fillStyle=r.down?'#e08070':'#efe6d8';x.fillText(r.down?r.nm+' (쓰러짐)':r.nm,128,42);
  if(r.tag){r.tag.material.map.dispose();r.tag.material.map=new THREE.CanvasTexture(cv);r.tag.material.needsUpdate=true;return;}
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:false,transparent:true}));sp.scale.set(1.3,.33,1);sp.position.y=2.35;sp.renderOrder=9;r.mdl.root.add(sp);r.tag=sp;}
function remGet(id){let r=REM.get(id);if(!r){r={id,p:new V3(0,0,0),tp:new V3(0,0,0),yaw:0,tyw:0,down:0,out:0,nm:'용사',ph:0,last:performance.now()};REM.set(id,r);C.rem=[...REM.values()];}return r;}
function remDel(id){const r=REM.get(id);if(!r)return;if(r.mdl)VX.free(r.mdl);REM.delete(id);C.rem=[...REM.values()];}
function remPose(r,a){const [x,y,z,yw,dn,nm,out]=a;const first=!r.mdl;r.tp.set(x,y,z);r.tyw=yw;const dw=!!dn;if(nm&&nm!==r.nm){r.nm=nm;r.dirtyTag=1;}if(dw!==!!r.down)r.dirtyTag=1;r.down=dn?1:0;r.out=out?1:0;r.last=performance.now();
  if(first){r.mdl=VX.char('hero',1);W.S.add(r.mdl.root);r.p.copy(r.tp);r.yaw=yw;tag(r);}else if(r.dirtyTag){r.dirtyTag=0;tag(r);}}
function remFrame(dt){const k=Math.min(1,dt*10);for(const r of REM.values()){if(!r.mdl)continue;const ox=r.p.x,oz=r.p.z;r.p.lerp(r.tp,k);let d=r.tyw-r.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));r.yaw+=d*k;
  const sp=Math.min(1,Math.hypot(r.p.x-ox,r.p.z-oz)/Math.max(1e-3,dt)/3.8);r.ph+=dt*sp*9;const a=Math.sin(r.ph)*.6*sp,o=r.mdl.root,lb=r.mdl.limbs||{};
  o.position.copy(r.p);o.rotation.set(r.down?-1.3:0,r.yaw+Math.PI,0);if(lb.legL)lb.legL.rotation.x=a;if(lb.legR)lb.legR.rotation.x=-a;VX.tick&&VX.tick(r.mdl,G.time);}}

/* ---------- 방장 ---------- */
function cellRow(i,fall){const v=W.CVOX.get(i);return [i,W.CMAT[i],Math.round(W.CHP[i]),Math.round(W.CMAX[i]),W.CFL[i],W.CDIR[i],W.CSID[i],v&&v.solid?1:0,fall||0];}
function worldMsg(){const c=[];for(let i=0;i<W.NC;i++)if(W.CMAT[i])c.push(cellRow(i).slice(0,8));lastBase=JSON.stringify(G.base||null);lastTN='';dirty.clear();return {t:'w',base:G.base||null,cells:c,door:GM.DOOR.open?1:0};}
function tgt(e){let best=pl.down<=0?pl:null,bd=best?Math.hypot(pl.p.x-e.p.x,pl.p.z-e.p.z):1e9;
  for(const r of C.rem){if(r.down)continue;const d=Math.hypot(r.p.x-e.p.x,r.p.z-e.p.z);if(d<bd){bd=d;best=r;}}return best||pl;}
function hurt(r,d,src,k){NET.send(r.id,{t:'hurt',d:Math.round(d*10)/10,s:src?[r2(src.x),r2(src.z)]:null,k:k||''});}
function hostSnap(){
  if(JSON.stringify(G.base||null)!==lastBase)NET.bcast(worldMsg());
  if(dirty.size){const c=[];for(const [i,f] of dirty)c.push(cellRow(i,f));dirty.clear();NET.bcast({t:'c',c});}
  const e=[],k=[];for(const x of GM.EN){if(!x.nid){x.nid=++NID;known.set(x.nid,x);}if(x.dead)continue;
    e.push([x.nid,x.type,r2(x.p.x),r2(x.y),r2(x.p.z),r2(x.yaw),Math.round(x.hp),Math.round(x.max),(x.elite?1:0)|(x.st==='tunnel'?4:0)|(x.swing>0?8:0)|(x.guard?16:0)]);}
  for(const [n,x] of known)if(x.dead){const d=x.hd||new V3(0,0,1);k.push([n,r2(d.x),r2(d.z)]);known.delete(n);}else if(!GM.EN.includes(x))known.delete(n);
  const p=[[me,r2(pl.p.x),r2(pl.p.y),r2(pl.p.z),r2(pl.yaw),pl.down>0?1:0,myName(),pl.out?1:0]];for(const r of C.rem)p.push([r.id,r2(r.tp.x),r2(r.tp.y),r2(r.tp.z),r2(r.tyw),r.down,r.nm,r.out]);
  const tn=[[...GM.TUR.values()].map(t=>[t.type,t.x,t.y,t.z,t.t]),GM.NESTS.filter(n=>!n.done).map(n=>[n.k,r2(n.x),r2(n.z)])],sig=JSON.stringify(tn),j=PQ;PQ=[];
  NET.bcast({t:'s',e,k,p,j,tn:sig!==lastTN?(lastTN=sig,tn):undefined,g:[G.wave,G.phase,Math.round(G.timer*10)/10,Math.round(G.core.hp),G.core.max,G.won?1:0]});}
function onHost(from,o){
  if(o.t==='st'){const r=remGet(from);remPose(r,o.a);for(const [n,a,s] of o.h||[]){const e=known.get(n);if(!e||e.dead||!Number.isFinite(a)||a<0||a>=1e6)continue;if(a>0)GM.dmgEnemy(e,a,{ignFront:1});
    if(Array.isArray(s))ST.forEach((k,q)=>{const v=+s[q];if(v>0&&v<60)e[k]=Math.max(e[k]||0,v);});}}
  else if(o.t==='door'){GM.useDoor(true);}
  else if(o.t==='go'){if(G.phase==='build')GM.beginRaid();}}

/* ---------- 손님 ---------- */
function startLocal(){if(C.started)return;C.started=true;GM.audio&&GM.audio();GM.newRun();
  for(const n of GM.NESTS){VX.free(n.mdl);W.S.remove(n.beam);}GM.NESTS.length=0;// 둥지는 방장 것만
  UI.openPan(null);UI.setStarted(true);UI.toast('같이 하기 — 방장의 요새에 들어왔어요');}
function worldLoad(o){startLocal();W.ro=false;
  if(window.FORT&&o.base)FORT.build(o.base.lv,o.base.br,o.base.cus,{noBP:true,noBake:true});
  const has=new Set();for(const c of o.cells)has.add(c[0]);
  for(let i=0;i<W.NC;i++)if(W.CMAT[i]&&!has.has(i))W.netSet(i,0,0,0,0,0,0,0,2);
  for(const c of o.cells)W.netSet(c[0],c[1],c[2],c[3],c[4],c[5],c[6],c[7],2);
  W.ro=true;W.bakeAll();W.navDirty=true;GM.DOOR.open=!!o.door;}
function phaseTo(ph,won){const was=G.phase;if(ph===was)return;
  if(ph==='raid'){G.phase='raid';UI.phase();UI.banner(G.wave+'웨이브 — 시작','#ffc040');if(window.Bench&&Bench.isOpen())Bench.close();GM.BUILD.on=false;UI.refreshBuild();}
  else if(ph==='settle'){if(was==='raid')GM.endRaid();else{G.phase='settle';UI.phase();}}
  else if(ph==='build'){G.phase='build';UI.phase();UI.banner(G.wave+'웨이브 준비','#ffc040');}
  else if(ph==='over'){UI.gameOver(!!won);}}
function ghost(e,dt){if(e.tx==null){GM.animE(e,false,dt);return;}const k=Math.min(1,dt*10),ox=e.p.x,oz=e.p.z;e.p.x+=(e.tx-e.p.x)*k;e.p.z+=(e.tz-e.p.z)*k;e.y+=(e.ty-e.y)*k;
  let d=e.tyw-e.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));e.yaw+=d*k;if(e.fl>0)e.fl-=dt;GM.animE(e,Math.hypot(e.p.x-ox,e.p.z-oz)>dt*.15,dt);}
function onSnap(o){const g=o.g;G.wave=g[0];G.timer=g[2];G.core.hp=g[3];G.core.max=g[4];
  const seen=new Set();
  for(const r of o.e){const [nid,ty,x,y,z,yw,hp,mx,fl]=r;seen.add(nid);let e=REP.get(nid);
    if(!e){if(!D.EN[ty])continue;e=GM.spawnEnemy(ty,0,!!(fl&1));e.nid=nid;e.rep=1;e.p.set(x,0,z);e.y=y;e.yaw=yw;e.spawnT=0;REP.set(nid,e);}
    e.tx=x;e.tz=z;e.ty=y;e.tyw=yw;e.hp=hp;e.max=mx;e.st=fl&4?'tunnel':e.st==='tunnel'?'walk':e.st;if(fl&8&&!(e.swing>0))e.swing=.35;e.guard=fl&16?e.guard||1:0;}
  for(const [nid,dx,dz] of o.k){const e=REP.get(nid);if(e&&!e.dead)GM.kill(e,new V3(dx,0,dz));REP.delete(nid);}
  for(const [nid,e] of REP)if(!seen.has(nid)){if(!e.dead){e.dead=true;if(e.boss)UI.bossBar(e,false);VX.free(e.mdl);}REP.delete(nid);}
  for(const e of GM.EN)if(!e.rep&&!e.dead){e.dead=true;if(e.boss)UI.bossBar(e,false);VX.free(e.mdl);}// 내 쪽에서 생긴 적(둥지 경비 등)은 지움
  const ids=new Set();for(const a of o.p){if(a[0]===me)continue;ids.add(a[0]);remPose(remGet(a[0]),a.slice(1));}for(const id of [...REM.keys()])if(!ids.has(id))remDel(id);
  for(const q of o.j||[])GM.spawnProj({kind:q[0],p:new V3(q[1],q[2],q[3]),v:new V3(q[4],q[5],q[6]),grav:q[7],life:q[8],elem:q[9]||undefined,owner:'net',vis:1,dmg:0,r:.1});
  if(o.tn)showTN(o.tn);
  phaseTo(g[1],g[5]);}
function showTN([tl,nl]){for(const c of CT){VX.free(c.mdl);if(c.beam){W.S.remove(c.beam);c.beam.geometry.dispose();}}CT.length=0;
  for(const [ty,x,y,z,t] of tl){const mdl=VX.prop(ty,t);mdl.root.position.copy(W.cellCenter(x,y,z).add(new V3(W.CS*.5,W.CS*.5,W.CS*.5)));W.S.add(mdl.root);CT.push({mdl});}
  for(const [k,x,z] of nl){const T=GM.NT[k],mdl=VX.prop('chest',T.t);mdl.root.position.set(x,0,z);mdl.root.rotation.y=Math.atan2(-x,-z);mdl.root.scale.setScalar(1.3+k*.3);W.S.add(mdl.root);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.16,.4,12,6,1,true),new THREE.MeshBasicMaterial({color:T.col,transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}));beam.position.set(x,6,z);W.S.add(beam);CT.push({mdl,beam});}}
function onCli(from,o){
  if(o.t==='w')worldLoad(o);
  else if(!C.started)return;
  else if(o.t==='c'){for(const c of o.c)W.netSet(c[0],c[1],c[2],c[3],c[4],c[5],c[6],c[7],c[8]);}
  else if(o.t==='s')onSnap(o);
  else if(o.t==='hurt'){const s=o.s?{x:o.s[0],z:o.s[1]}:null;W.ro=true;GM.hurtPlayer(o.d,s,o.k);}}

/* ---------- 공통 ---------- */
C.tick=dt=>{remFrame(dt);for(const c of CT)VX.tick&&VX.tick(c.mdl,G.time);
  if(C.cli){sendT+=dt;if(sendT>=.06&&C.started){sendT=0;NET.bcast({t:'st',a:[r2(pl.p.x),r2(pl.p.y),r2(pl.p.z),r2(pl.yaw),pl.down>0?1:0,myName(),pl.out?1:0],h:HITS.map(([n,a,e])=>{const s=ST.map(k=>r2(e[k]||0));for(const k of ST)if(k!=='slowK')e[k]=0;return [n,a,s];})});HITS=[];}}
  else{for(const [id,r] of REM)if(performance.now()-r.last>5000)remDel(id);snapT+=dt;if(snapT>=.1&&C.started){snapT=0;hostSnap();}}};
C.tgt=tgt;C.ct=CT;C.hurt=hurt;C.ghost=ghost;
C.hit=(e,a)=>{if(e.nid)HITS.push([e.nid,Math.round(a*10)/10,e]);};
C.prj=o=>{PQ.push([o.kind,r2(o.p.x),r2(o.p.y),r2(o.p.z),r2(o.v.x),r2(o.v.y),r2(o.v.z),o.grav||0,r2(o.life),o.elem||0]);};
NET.onMsg((from,o)=>{if(!o||!o.t)return;try{C.cli?onCli(from,o):onHost(from,o);}catch(e){console.log('ERR 같이하기 '+e.message);}});
NET.onRole(role=>{C.cli=role==='client';me=NET.me;W.ro=C.cli;W.onCell=C.cli?null:(i,f)=>{dirty.set(i,f||dirty.get(i)||0);};
  if(!C.cli&&C.started){REP.clear();for(const e of GM.EN)if(e.rep&&!e.dead){e.dead=true;VX.free(e.mdl);}UI.banner('방장이 나갔어요 — 내가 방장이 되어 이번 웨이브를 다시 준비해요','#ffc040');if(G.phase!=='build'&&G.phase!=='over')GM.beginBuild();}// shortcut: 승계 땐 레이드를 버리고 같은 웨이브 빌드부터
  lobby();});
NET.onPeers(list=>{if(!C.cli&&C.started){for(const id of list)if(id!==me&&!REM.has(id)){NET.send(id,worldMsg());remGet(id).last=performance.now();}}
  for(const id of [...REM.keys()])if(!list.includes(id))remDel(id);lobby();});
NET.onLost(()=>{UI.toast('같이 하기 연결이 끊겼어요');});
// 멀티 중엔 이 브라우저의 저장(이어하기)을 덮어쓰지 않음 · 손님의 건설·문·레이드 시작은 방장에게
const wrap=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f(g,...a);};};
wrap(UI,'save',(g,...a)=>C.on?undefined:g(...a));
wrap(GM,'useDoor',(g,force)=>{if(!C.cli)return g(force);if(!GM.doorNear())return false;NET.bcast({t:'door'});return true;});
wrap(GM,'beginRaid',(g,...a)=>{if(!C.cli)return g(...a);if(G.phase==='build'){NET.bcast({t:'go'});UI.toast('방장에게 레이드 시작을 알렸어요');}});
for(const k of ['doPlace','doRemove','doRepair'])wrap(GM,k,(g,...a)=>{if(!C.cli)return g(...a);UI.toast('같이 하기에선 방장만 짓고 고칠 수 있어요');return false;});

/* ---------- 로비 ---------- */
let pan=null;const $=id=>document.getElementById(id);
function lobby(){if(!pan)return;const list=NET.peers();
  $('cpRoom').textContent=C.on?`방 ${NET.code} — ${C.cli?'손님':'방장'} · ${list.length}명`:'';
  $('cpLink').style.display=C.on?'':'none';
  $('cpList').innerHTML=C.on?list.map(id=>`<div>${id===me?'나':(REM.get(id)||{}).nm||'접속 중…'}${(!C.cli&&id===me)||(C.cli&&id===list[0])?' · 방장':''}</div>`).join(''):'';
  $('cpStart').style.display=C.on&&!C.cli?'':'none';$('cpMake').style.display=$('cpJoinRow').style.display=C.on?'none':'';$('cpLeave').style.display=C.on?'':'none';
  $('cpSt').textContent=!C.on?'친구와 같은 방에 들어가 요새를 함께 지켜요 (2~4명).':C.cli?'방장이 시작하길 기다려요':'친구에게 코드나 링크를 알려주고 시작을 눌러요';}
function panel(){if(!pan){pan=document.createElement('div');pan.className='pan';pan.id='coopPan';
  pan.innerHTML=`<div class="box" style="max-height:calc(100vh - 12px);max-width:calc(100vw - 12px);box-sizing:border-box;overflow-y:auto"><h1>같이 하기</h1><p id="cpSt"></p>
<p style="font-size:13px">${NET.canP2P()?'':'여기선 같은 브라우저의 탭끼리만 돼요 — 친구와 하려면 GitHub 페이지 링크로 열어주세요.'}</p>
<label style="font-size:13px">이름 <input id="cpName" maxlength="8" style="font:inherit;background:#2a1e32;color:inherit;border:2px solid #4e3a5a;min-height:30px;width:120px"></label>
<p class="k" id="cpRoom" style="font-size:18px"></p><div id="cpList" style="font-size:13px;margin:4px 0 8px"></div>
<button class="mb" id="cpLink">링크 복사</button>
<button class="mb go" id="cpMake">방 만들기</button>
<div id="cpJoinRow" style="display:flex;gap:6px;justify-content:center;align-items:center"><input id="cpCode" maxlength="6" placeholder="코드" style="font:inherit;text-transform:uppercase;background:#2a1e32;color:inherit;border:2px solid #4e3a5a;min-height:36px;width:110px;text-align:center"><button class="mb" id="cpJoin">코드로 참가</button></div>
<button class="mb go" id="cpStart">시작</button><button class="mb" id="cpLeave">나가기</button><button class="mb" id="cpBack">뒤로</button></div>`;
  document.body.appendChild(pan);
  $('cpName').value=myName();$('cpName').onchange=()=>LS.setItem('bf_name',$('cpName').value.trim().slice(0,8));
  $('cpMake').onclick=()=>go(NET.newCode());$('cpJoin').onclick=()=>go($('cpCode').value);
  $('cpLink').onclick=()=>{const u=location.href.split('#')[0]+'#room='+NET.code;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>UI.toast('링크 복사됨'),()=>prompt('링크',u));};
  $('cpStart').onclick=()=>{GM.audio&&GM.audio();LS.setItem('bf_name',$('cpName').value.trim().slice(0,8));C.started=true;GM.newRun();UI.openPan(null);UI.setStarted(true);NET.bcast(worldMsg());UI.banner('1웨이브 준비 — 90초','#ffc040');};
  $('cpLeave').onclick=()=>{NET.leave();C.on=C.cli=false;W.ro=false;W.onCell=null;for(const id of [...REM.keys()])remDel(id);lobby();};
  $('cpBack').onclick=()=>UI.openPan('menu');}
  lobby();UI.openPan('coopPan');}
async function go(code){$('cpSt').textContent='접속 중…';LS.setItem('bf_name',$('cpName').value.trim().slice(0,8));
  try{await NET.join(code);C.on=true;me=NET.me;lobby();}catch(e){$('cpSt').textContent='방에 못 들어감: '+(e&&e.code||e);}}
C.panel=panel;C.join=c=>{panel();return go(c);};
addEventListener('load',()=>{const b=$('mCoop');if(b)b.onclick=panel;const m=location.hash.match(/room=([A-Za-z0-9]{3,6})/);if(m)setTimeout(()=>{panel();$('cpCode').value=m[1].toUpperCase();go(m[1]);},300);});
return C;})();
