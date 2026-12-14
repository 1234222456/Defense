/* 타격감 · 카메라 (HFX) — 모션 전면 재작업 (2026-12-10)
   카메라: 흔들림(트라우마²·펄린·회전만) · 피격 킥 · 쓰러짐/일어남 · 걷기 흔들림 · 옆걸음 기울기 · 점프/착지 · 앉기 · 계단 · 사격 킥/반동 회복 · 조준 시야각 · 3인칭 거리 · 슬로모션
   타격: 적 흰 번쩍임(4프레임) · 맞은 적만 멈추는 히트스톱 · 피해 숫자 · 히트마커 · 피격 비네트/방향 · 저체력 · 코어 피격 · 엄폐 · 무적
   수치 근거: scratchpad refs_hit.md · refs_player_env.md(A1~A7) · refs_guns.md(§14·§19). 팔레트: 흰 #EFE6D8 · 포인트 #C8413A · 회색 #8A929A · 외곽 #2A1E32 (금색·글로우 없음) */
window.HFX=(function(){'use strict';
const {V3,clamp,lerp,rnd}=W,G=GM.G,pl=GM.pl,D2R=Math.PI/180,$=id=>document.getElementById(id),now=()=>performance.now()/1000,NS='http://www.w3.org/2000/svg';
const PAL={wh:'#EFE6D8',ac:'#C8413A',ar:'#8A929A',ol:'#2A1E32'};
const CAP={TR:1,STEP:.6,PUNCH:6*D2R,FOV:6,HS:.1,NUM:24,FLASH_GAP:.333,PAIN_GAP:.5};// refs_hit 6장 상한
const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},eo2=x=>{x=clamp(x,0,1);return 1-(1-x)*(1-x);},eo3=x=>1-Math.pow(1-clamp(x,0,1),3);
const shk=()=>G.opts.calm?0:clamp(+G.opts.shake||0,0,1),mot=()=>G.opts.calm?0:1;// 흔들림 슬라이더 · 움직임 줄이기
// 임계 감쇠 스프링(Holden, 반감기 hl초) · 일반 스프링(Source 펀치 k65 ζ.56)
function crit(s,goal,hl,dt){const y=2*Math.LN2/hl,j0=s.x-goal,j1=s.v+j0*y,e=Math.exp(-y*dt);s.x=e*(j0+j1*dt)+goal;s.v=e*(s.v-j1*y*dt);}
const critV=(peak,hl)=>peak*(2*Math.LN2/hl)*Math.E;// 임계 스프링에 이 속도를 주면 최대 변위 = peak
function sprTo(s,goal,k,z,dt){const c=2*z*Math.sqrt(k);for(let t=dt;t>1e-6;t-=1/240){const h=Math.min(t,1/240);s.v+=(-k*(s.x-goal)-c*s.v)*h;s.x+=s.v*h;}}
const S0=()=>({x:0,v:0});
const eh=e=>(e.type==='catapult'?2.2:e.type==='tower'?6.4:e.type==='dwarf'?1.3:1.85)*(e.sc||1);
/* ---------- 화면 요소 ---------- */
const css=document.createElement('style');const OL=PAL.ol,TS=`2px 0 ${OL},-2px 0 ${OL},0 2px ${OL},0 -2px ${OL},2px 2px ${OL},-2px -2px ${OL},2px -2px ${OL},-2px 2px ${OL}`;
css.textContent=`#dn div{left:0;top:0;font:700 14px Galmuri11,system-ui;color:${PAL.wh};text-shadow:${TS};white-space:nowrap;will-change:transform,opacity}
#dn .cr{color:${PAL.ac}}#dn .ar{color:${PAL.ar}}#dn .fire,#dn .ice,#dn .light,#dn .life,#dn .arcane,#dn .magic{color:${PAL.wh}}
#hm{width:64px;height:64px;margin:-32px 0 0 -32px;opacity:0}
#lowhp{animation:none!important;transition:none;background:radial-gradient(ellipse at center,transparent 60%,rgba(200,65,58,.55) 90%,rgba(200,65,58,.95) 115%)}
#hdir{display:none}#hfxArc{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:3;overflow:visible}
#hfxDim{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;background:radial-gradient(ellipse at center,rgba(42,30,50,.3) 25%,rgba(42,30,50,.95) 100%)}
#hfxFl{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;background:${PAL.wh}}
#coreF{transition:none!important}#hfxCoreL{position:absolute;left:0;top:0;bottom:0;background:${PAL.ac};}#coreBar.hit{border-color:${PAL.ac}}
#hfxWarn{font-size:12px;color:${PAL.wh};background:${PAL.ac};padding:1px 8px;align-self:flex-start;margin-left:8px;opacity:0;transition:opacity .3s}
#hpA{transition:none!important}#hfxHpL{stroke:${PAL.wh}!important}#hfxHpL.bl{animation:hfxBl .5s steps(1) 2}@keyframes hfxBl{50%{opacity:.2}}
#bl.hit #faceI{animation:hfxFace .2s steps(2)!important}@keyframes hfxFace{0%{transform:translate(var(--fx,2px),-1px)}100%{transform:none}}
body.lowhp #hpA{animation:none!important}body.lowhp2 #ring{animation:hfxJit .12s steps(2) infinite}@keyframes hfxJit{50%{transform:translate(1px,0)}}
@media(prefers-reduced-motion:reduce){body.lowhp2 #ring{animation:none}}`;
document.head.appendChild(css);
const mkDiv=id=>{const d=document.createElement('div');d.id=id;document.body.appendChild(d);return d;};
const dimEl=mkDiv('hfxDim'),flEl=mkDiv('hfxFl'),lowEl=$('lowhp'),dn=$('dn'),cv=$('c');
const arcSvg=document.createElementNS(NS,'svg');arcSvg.id='hfxArc';document.body.appendChild(arcSvg);
const ARCS=[];for(let i=0;i<4;i++){const p=document.createElementNS(NS,'path');p.setAttribute('fill','none');arcSvg.appendChild(p);ARCS.push({el:p,t:9,src:null,col:PAL.ac});}
const coreDir=document.createElementNS(NS,'path');coreDir.setAttribute('fill',PAL.wh);coreDir.setAttribute('stroke',OL);coreDir.setAttribute('stroke-width','2');coreDir.style.opacity=0;arcSvg.appendChild(coreDir);
// 히트마커: 45° 틱 4개 (외곽 1px #2A1E32 + 본선 2px)
const hm=$('hm');hm.setAttribute('viewBox','-32 -32 64 64');hm.innerHTML='<g stroke="'+OL+'" stroke-width="4" stroke-linecap="square"><line/><line/><line/><line/></g><g stroke-width="2" stroke-linecap="square"><line/><line/><line/><line/></g>';
const HML=[...hm.querySelectorAll('line')],HMI=hm.querySelectorAll('g')[1];
let UIK=1;
/* ---------- 1. 화면 흔들림: 트라우마 0~1, 흔들림 = 트라우마², 펄린 14Hz, 회전만 (refs_hit 12장) ---------- */
const SH=GM.shake;SH.k={};SH.add=0;
function trauma(v,kind,src,far){if(!(v>0)||!shk())return;
  if(src&&far){const d=Math.hypot(src.x-pl.p.x,src.y!=null?src.y-pl.p.y-1:0,src.z-pl.p.z);v*=Math.max(0,1-d/far);if(v<=0)return;}
  const t=now(),k=kind||'x',same=SH.k[k]!=null&&t-SH.k[k]<.15;SH.k[k]=t;// 같은 종류는 겹치지 않고 큰 값 (Unreal Single Instance)
  let nt=same?Math.max(SH.tr,v):SH.tr+v;nt=Math.min(nt,SH.tr+Math.max(0,CAP.STEP-SH.add),CAP.TR);if(nt>SH.tr){SH.add+=nt-SH.tr;SH.tr=nt;}}
const PG=new Float32Array(256);for(let i=0;i<256;i++)PG[i]=Math.random()*2-1;
const pn=x=>{const i=Math.floor(x),f=x-i,a=PG[i&255],b=PG[(i+1)&255],u=f*f*f*(f*(f*6-15)+10);return 2*(a*f*(1-u)+b*(f-1)*u);};
function boom(p,R){const d=Math.hypot(p.x-pl.p.x,p.y-pl.p.y-1,p.z-pl.p.z),k=d<.3*R?1:Math.max(0,1-(d-.3*R)/(1.7*R));trauma(.5*k,'boom');// 폭발: 2R 밖은 0 (refs_hit 4장)
  if(d<R&&shk()&&now()-FL.last>CAP.FLASH_GAP){FL.last=now();FL.a=.15;}}
const FL={a:0,last:-9};
// 구조물 파괴(무너짐 포함): 8m 안일 때만 0.12, 같은 종류는 안 겹침 (refs_hit 12·14) — 빌드 중 철거는 제외
if(W.listeners&&W.listeners.broken)W.listeners.broken.push((x,y,z)=>{if(G.phase!=='raid')return;const c=W.cellCenter(x,y,z);if(Math.hypot(c.x-pl.p.x,c.y-pl.p.y-1,c.z-pl.p.z)<8)trauma(.12,'struct');});
/* ---------- 2. 카메라 ---------- */
const CS={lt:0,ly:null,lg:true,vy:0,step:0,land:{t:9,d:0},take:{t:9},st:9,pc:0,bA:0,bP:0,roll:S0(),lean:S0(),hard:S0(),hk:{t:9,p:0,r:0},kick:S0(),khl:.08,fov:S0()};
const RC={p:0,y:0,t:-9,p0:0};
function recoil(dp,dy){if(RC.p<=0){RC.p0=pl.pitch;RC.y=0;}pl.pitch+=dp;pl.yaw+=dy;RC.p+=dp;RC.y+=dy;RC.t=now();}
function recover(dt){if(!(RC.p>0)&&!RC.y)return;if(now()-RC.t<.12||!dt||pl.down>0)return;// 120ms 안 쏘면 쏘기 전 각도로 8°/초 (refs_guns 19)
  RC.p=Math.min(RC.p,Math.max(0,pl.pitch-RC.p0));const r=8*D2R*dt,dp=Math.min(RC.p,r);pl.pitch-=dp;RC.p-=dp;const dy=Math.sign(RC.y)*Math.min(Math.abs(RC.y),r*.5);pl.yaw-=dy;RC.y-=dy;if(RC.p<1e-5)RC.p=0;if(Math.abs(RC.y)<1e-6)RC.y=0;}
const CLS={pistol:{hl:.06,tr:.12},auto:{hl:.07,tr:.05},rifle:{hl:.08,tr:.07},shotgun:{hl:.11,tr:.25},sniper:{hl:.11,tr:.3},lob:{hl:.11,tr:.2},magic:{hl:.08,tr:.04}};
function cls(w){if(!w)return 'rifle';const m=w.mz||{};if(m.pellets)return 'shotgun';if(w.muz==='sniper')return 'sniper';if(w.style==='lob'||m.lob)return 'lob';
  if(w.style==='beam'||w.muz==='chain'||w.id==='smg'||w.id==='lmg'||w.id==='rotary')return 'auto';if(w.kind==='magic')return 'magic';return w.id==='pistol'?'pistol':'rifle';}
function shot(w,p,a){const c=CLS[cls(w)],M=mot(),u=(p&&p.u)||0;CS.khl=c.hl;// 카메라 킥: 임계 스프링 60~110ms, 최대 0.69°·u·a (refs_guns 0.4·19)
  CS.kick.v+=critV(.69*D2R*u*a,c.hl)*M;CS.fov.v+=critV(1.6*u*a,.08)*M;trauma((w&&w.id==='rotary'?.25:c.tr)*Math.min(1,a),'shot');}
function cam(c){const t=now(),rdt=Math.min(.05,t-(CS.lt||t));CS.lt=t;const dt=G.pause?0:rdt,M=mot(),spd=Math.hypot(pl.vel.x,pl.vel.z);
  // 계단: 땅에 붙은 채 높이가 튀면 카메라는 3m/초로 따라감, 최대 0.35m (refs_player_env A5)
  const y=pl.p.y;if(CS.ly!=null&&pl.gr&&CS.lg){const d=y-CS.ly;if(Math.abs(d)>.005&&Math.abs(d)<.8)CS.step=clamp(CS.step-d,-.35,.35);}CS.ly=y;
  if(CS.step){const v=3*clamp(Math.abs(CS.step)/.08,.25,1)*dt;CS.step=Math.abs(CS.step)<=v?0:CS.step-Math.sign(CS.step)*v;}
  // 착지·도약 (A3): 착지 깊이 0.012·(v−2.5) m, 120ms 내려가고 280ms 복귀 · 9m/s 넘으면 롤 펀치 · 도약 1.5cm 50ms+80ms
  if(!pl.gr)CS.vy=pl.vy;if(pl.gr&&!CS.lg){const v=-CS.vy;if(v>2.5){CS.land.t=0;CS.land.d=clamp(.012*(v-2.5),0,.12);}if(v>9)CS.hard.v+=(Math.random()<.5?-1:1)*Math.min(4,.35*v)*D2R*8.06/.52*M;}
  if(!pl.gr&&CS.lg&&pl.vy>3)CS.take.t=0;CS.lg=pl.gr;
  let oy=CS.step;if(CS.land.t<.4){CS.land.t+=dt;const u=CS.land.t;oy-=CS.land.d*M*(u<.12?eo2(u/.12):1-sm((u-.12)/.28));}
  if(CS.take.t<.13){CS.take.t+=dt;const u=CS.take.t;oy-=.015*M*(u<.05?eo2(u/.05):1-sm((u-.05)/.08));}
  if(pl.crouch>=1&&CS.pc<1)CS.st=0;CS.pc=pl.crouch;if(CS.st<.08){CS.st+=dt;oy-=.01*M*Math.sin(Math.PI*CS.st/.08);}// 앉기 끝 1cm 가라앉음 (A4)
  // 걷기 흔들림 (A1): 걸은 거리로 위상, 세로 −A|cos|, 가로 ½A sin (8자), 롤 0.4°/0.6°
  const run=spd>4.5,cr=pl.crouch>.5,Ar=run?.055:.035,on=pl.gr&&spd>.3&&pl.down<=0,tg=on?Ar*Math.min(1,spd/(run?5.8:3.8))*(cr?.6:1):0;
  CS.bA+=(tg-CS.bA)*Math.min(1,dt*(tg<CS.bA?20:10));CS.bP+=spd*dt/(2*(run?1.1:.9))*(cr?1.25:1);
  const ph=Math.PI*CS.bP,bA=CS.bA*M,bk=CS.bA/Ar*M;oy-=bA*Math.abs(Math.cos(ph));const bx=.5*bA*Math.sin(ph),bRoll=(run?.6:.4)*D2R*Math.sin(ph)*bk,bPitch=-.35*D2R*Math.abs(Math.cos(ph-.2))*bk;
  // 옆걸음 기울기 −1.5°·옆속도/4, 앞 숙임 0.4° (A2, 임계 스프링 k120)
  const vs=pl.vel.x*Math.cos(pl.yaw)-pl.vel.z*Math.sin(pl.yaw),vf=-pl.vel.x*Math.sin(pl.yaw)-pl.vel.z*Math.cos(pl.yaw),alive=pl.down>0?0:1;
  crit(CS.roll,-1.5*D2R*clamp(vs/4,-1,1)*M*alive,.127,dt);crit(CS.lean,-.4*D2R*clamp(vf/6,-1,1)*M*alive,.127,dt);sprTo(CS.hard,0,65,.56,dt);
  // 피격 킥: 100ms 최대 → 400ms 0 (Q3)
  let kp=0,kr=0;if(CS.hk.t<.4){CS.hk.t+=dt;const u=CS.hk.t,e=u<.1?eo2(u/.1):1-sm((u-.1)/.3);kp=CS.hk.p*e;kr=CS.hk.r*e;}
  crit(CS.kick,0,CS.khl,dt);recover(dt);
  c.position.y+=oy;if(bx){c.position.x+=Math.cos(pl.yaw)*bx;c.position.z-=Math.sin(pl.yaw)*bx;}
  c.rotation.x+=bPitch+CS.lean.x+kp+clamp(CS.kick.x,-CAP.PUNCH,CAP.PUNCH);c.rotation.z+=bRoll+CS.roll.x+kr+CS.hard.x;}
/* 쓰러짐 (refs_player_env A7 + refs_hit 11): 0.45s 동안 눈높이 0.45m로 떨어짐(중력 가속) + 3cm 튐, 롤 10°·피치 −6° 스프링, 공격자 쪽으로 180°/초,
   채도 −60%·어두운 테두리 0.4s, 0.8s부터 3.5m 뒤로 빠지며 내 몸을 봄 · 일어남 0.6s + 2cm 넘침 */
let DN=null,UP=null;const _a=new V3(),_b=new V3();
function startDown(src){if(DN)return;DN={t:0,eye:pl.eye,yaw:pl.yaw,src:src?{x:src.x,z:src.z}:null,roll:S0(),pitch:{x:pl.pitch,v:0},body:null,side:Math.random()<.5?-1:1};UP=null;SH.tr=0;}
function endDown(){if(DN&&DN.body){VX.free(DN.body);}DN=null;UP={t:0};pl.pitch=-.05;}
function post(c){const t=now(),dt=G.pause?0:Math.min(.05,t-(post.lt||t));post.lt=t;
  if(pl.down>0&&!DN&&G.phase!=='menu')startDown(null);if(pl.down<=0&&DN)endDown();
  if(DN&&pl.tp){DN.t+=dt;SH.tr=0;}// 3인칭은 몸 쓰러짐(sys.js tpCam)이 보여 주므로 카메라는 그대로, 어두움·채도만
  else if(DN){DN.t+=dt;const u=DN.t,M=mot();if(DN.src){const ty=Math.atan2(-(DN.src.x-pl.p.x),-(DN.src.z-pl.p.z)),d=Math.atan2(Math.sin(ty-DN.yaw),Math.cos(ty-DN.yaw));DN.yaw+=clamp(d,-Math.PI*dt,Math.PI*dt)*M;}pl.yaw=DN.yaw;
    sprTo(DN.roll,10*D2R*DN.side*M,65,.56,dt);sprTo(DN.pitch,M?-6*D2R:pl.pitch,65,.56,dt);
    const h=!M?DN.eye:u<.45?lerp(DN.eye,.45,(u/.45)*(u/.45)):.45+.03*Math.sin(Math.PI*clamp((u-.45)/.12,0,1));
    c.position.set(pl.p.x,pl.p.y+h,pl.p.z);c.rotation.set(DN.pitch.x,DN.yaw,DN.roll.x);
    const v=M?eo3((u-.8)/.5):0;
    if(v>0){if(!DN.body&&window.VX){DN.body=VX.char('hero',GM.heroTier());W.S.add(DN.body.root);}
      if(DN.body){const r=DN.body.root;r.position.copy(pl.p);r.rotation.order='YXZ';r.rotation.set(Math.PI/2*.96,DN.yaw+Math.PI,0);r.visible=true;}
      const fx=-Math.sin(DN.yaw),fz=-Math.cos(DN.yaw);_a.set(pl.p.x,pl.p.y+.6,pl.p.z);_b.set(-fx*3.5*v,h-.6+1.3*v,-fz*3.5*v);let L=_b.length();
      if(L>.05){_b.divideScalar(L);const wh=W.rayGrid(_a,_b,L+.3);if(wh)L=Math.max(.2,wh.t-.3);c.position.copy(_a).addScaledVector(_b,L);}
      _a.set(c.position.x+fx*5,c.position.y-.5,c.position.z+fz*5).lerp(_b.set(pl.p.x+fx*.6,pl.p.y+.2,pl.p.z+fz*.6),v);c.lookAt(_a);c.rotateZ(DN.roll.x*(1-v));}
    SH.tr=0;}
  else if(UP){UP.t+=dt;const u=UP.t;if(mot()&&!pl.tp&&u<.75){c.position.y+=(lerp(.45,pl.eye,eo3(u/.6))-pl.eye)+.02*Math.sin(Math.PI*clamp((u-.6)/.15,0,1));}if(u>.75)UP=null;}
  // 흔들림 (회전만, 최대 2°/2°/1.5°, 초당 1.0 감소 — 실제 시간)
  if(SH.tr>0){const s=SH.tr*SH.tr*shk(),T=t*14;c.rotation.x+=pn(T)*s*2*D2R;c.rotation.y+=pn(T+57.3)*s*2*D2R;c.rotation.z+=pn(T+113.7)*s*1.5*D2R;SH.tr=Math.max(0,SH.tr-(G.pause?0:Math.min(.05,t-(post.st||t))));}post.st=t;SH.add=0;}
/* 조준 시야각 (refs_guns 14): 임계 스프링 반감기 T/4, T = 130+45·무게(kg) ms, 빼기 0.75배 · 쇠조준 ×1.25 · 스코프 ×2 */
const FV={b:{x:72,v:0},pa:0,lt:0},MASS={pistol:.9,smg:3,ar:3.4,lmg:7.5,rotary:16,wand:.8,staff:2.2,scepter:1.5};
const SL={lv:1,boss:null,core:0,fov:null};
function slowFov(t){if(!SL.fov)return 0;const u=t-SL.fov;if(u<.15)return -5*eo2(u/.15)*mot();if(u<.65)return -5*(1-sm((u-.15)/.5))*mot();SL.fov=null;return 0;}
function fov(c,w){const t=now(),dt=Math.min(.05,t-(FV.lt||t));FV.lt=t;const want=pl.ads>FV.pa||pl.ads>=1;FV.pa=pl.ads;const sc=w&&w.base&&w.base.scope,goal=want?(sc?36:50):72;// 가늠쇠 50° = 원래 배율 1.44×
  let m=w?(MASS[w.id]||3):3;if(w&&w.muz==='sniper')m=Math.max(m,6);const T=(130+45*m)/1000*(want?1:.75);crit(FV.b,goal,T/4,dt);
  crit(CS.fov,0,.08,dt);const f=FV.b.x+clamp(CS.fov.x,-CAP.FOV,CAP.FOV)+slowFov(t);if(Math.abs(c.fov-f)>.01){c.fov=f;c.updateProjectionMatrix();}}
/* 3인칭 거리: 벽엔 즉시 당기고, 풀릴 땐 임계 스프링 90ms · 켤 때 0.3m에서 빠져나감 */
const TD={s:S0(),lt:0};
function tpDist(d2){const t=now(),dt=Math.min(.05,t-TD.lt);if(t-TD.lt>.25)TD.s={x:Math.min(.3,d2),v:0};TD.lt=t;if(d2<TD.s.x){TD.s.x=d2;TD.s.v=0;}else crit(TD.s,d2,.09,dt);return Math.min(TD.s.x,d2);}
/* 슬로모션: 레벨 업은 0.35s 동안 시간 1→0.1 (멈춤으로 이어짐) · 보스 처치/코어 파괴는 세계 정지 80ms → 0.25배 700ms → 300ms 복귀 (refs_hit 15) */
function lv(u){SL.lv=u<0?1:1-.9*eo3(u);}
function slowTs(t){if(!SL.boss)return 1;const u=t-SL.boss;if(u<.78)return .25;if(u<1.08)return .25+.75*eo3((u-.78)/.3);SL.boss=null;return 1;}
const coop=()=>!!(window.COOP&&COOP.on);
function bossKill(){trauma(.4,'boss');SL.fov=now();if(coop())G.hitstop=Math.max(G.hitstop,.12);else{G.hitstop=Math.max(G.hitstop,.08);SL.boss=now();}}
function coreDown(){if(!SL.core){SL.core=now();trauma(.6,'core');SL.fov=now();if(!coop()){G.hitstop=Math.max(G.hitstop,.08);SL.boss=now();}return false;}return now()-SL.core>1.1;}
/* ---------- 3. 적 피격 ---------- */
// 번쩍임 재질: 1프레임 100% → 67ms에 0 (4단계를 3재질로) · 장갑은 회색 1프레임
const mixM=(col,k)=>{const m=new THREE.MeshBasicMaterial({vertexColors:true}),c=new THREE.Color(col);m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n\tgl_FragColor.rgb=mix(gl_FragColor.rgb,vec3('+c.r.toFixed(3)+','+c.g.toFixed(3)+','+c.b.toFixed(3)+'),'+k.toFixed(2)+');');};m.customProgramCacheKey=()=>'hfx'+col+k;return m;};
const FM=[new THREE.MeshBasicMaterial({color:new THREE.Color(PAL.wh)}),mixM(PAL.wh,.6),mixM(PAL.wh,.3),mixM(PAL.ar,.45)];
function flashE(e,ov){let m=ov||null;if(!m&&e.fl>0){if(e.flK===3)m=FM[3];else{const u=e.fl/(e.fl0||.067);m=FM[u>.67?0:u>.34?1:2];}}
  if(m===e.flM)return;e.flM=m;for(const x of e.mdl.meshes){const ud=x.userData;if(!ud.om)ud.om=x.material;x.material=m||ud.om;}}
// 히트스톱 (refs_hit 6): 맞은 적만 멈춤 · [적중, 크리, 처치] 프레임 · 겹치면 큰 값 · 1회 최대 100ms
const HSF={auto:[0,1,2],rifle:[0,2,3],pistol:[0,2,3],magic:[0,2,3],shotgun:[2,3,4],sniper:[3,4,5],lob:[0,0,0],exp:[0,0,0],none:[0,0,3]};
function freezeE(e,s){s=Math.min(CAP.HS,s);if(!(s>0)||e.st==='tunnel')return;if(s>(e.hs||0)){e.hs=s;e.hs0=s;}}
function jit(e){const r=e.mdl.root,k=Math.max(0,e.hs)/(e.hs0||1),s=((e.hsF=(e.hsF|0)+1)&1?1:-1)*.03*k,d=e.hd||{x:0,z:1};r.position.x=e.p.x+d.z*s;r.position.z=e.p.z-d.x*s;}// 정지 중 좌우 0.03m 진동, 줄어듦
function holdE(e,dt){if(!(e.hs>0))return false;e.hs-=dt;jit(e);e.fl-=dt;flashE(e);return true;}
function dyingHold(e,dt){e.fl-=dt;if(e.hs>0){e.hs-=dt;jit(e);flashE(e);return true;}flashE(e);return false;}
function isArmor(e,o){if(!e.def.front||!o.dir||o.ignFront)return false;const L=Math.hypot(o.dir.x,o.dir.z)||1;return (Math.sin(e.yaw)*o.dir.x+Math.cos(e.yaw)*o.dir.z)/L<-.5;}
function headCols(e){const pr=e.mdl.pr;if(pr._hc)return pr._hc;const c=pr.cells||[];let my=-1e9;for(let k=1;k<c.length;k+=6)if(c[k]>my)my=c[k];const out=[];for(let k=0;k<c.length&&out.length<12;k+=6)if(c[k+1]>my-.18)out.push([c[k+3],c[k+4],c[k+5]]);return pr._hc=out.length?out:[[.8,.8,.8]];}
function critChips(e,at){const p=at||new V3(e.p.x,e.y+eh(e)*.92,e.p.z),C=headCols(e),rx=Math.cos(pl.yaw),rz=-Math.sin(pl.yaw),s=Math.max(.035,e.mdl.pr.c||.05)*(e.sc||1),D=[[rx,0,rz],[-rx,0,-rz],[0,1,0],[0,-1,0]];// 크리: + 방향 정육면체 4개 + 4~6개
  for(let i=0;i<9;i++){const d=D[i%4],sp=rnd(3,5),c=C[(Math.random()*C.length)|0],v=i<4?new V3(d[0]*sp,d[1]*sp,d[2]*sp):new V3(rnd(-1,1),rnd(.2,1),rnd(-1,1)).normalize().multiplyScalar(sp*.8);W.debris(p,v,s,c,rnd(.6,.9),9.8);}}
function hitE(e,a,o,ty){const t=G.time,mine=!!o.mine,armor=isArmor(e,o),kill=e.hp<=0,crit=!!o.crit;
  if(a>0){if(armor&&!kill){e.flK=3;e.fl=e.fl0=1/60;}else if(t-(e.flS||-9)>=.08||kill){e.flS=t;e.flK=0;e.fl=e.fl0=crit?.1:.067;}}// 같은 적 80ms 안 다시 안 켬, 크리 +2프레임
  const F=HSF[o.hs]||(mine?HSF.rifle:HSF.none);let fr=kill?F[2]:crit?F[1]:F[0];if(armor)fr=Math.min(fr,1);if(kill&&e.boss)fr=0;if(fr>0)freezeE(e,fr/60);
  if(G.opts.nums)num(e,a,crit?'cr':armor?'ar':ty==='phys'||ty==='exp'?'':ty,o.at);
  if(mine){mark(kill?'kill':crit?'cr':armor?'ar':'');GM.SND.hit(crit,1.25-.4*clamp(a/Math.max(1,e.max)/.3,0,1),armor,kill);if(o.hs==='shotgun'||o.hs==='sniper')trauma(.02,'hit');if(crit)critChips(e,o.at);if(kill&&window.FACE&&FACE.grin)FACE.grin();}}
function blocked(o){if(o&&o.mine){mark('ar');GM.SND.hit(false,1,true,false);}}
/* ---------- 4. 피해 숫자 (refs_hit 8): 팝 1.35→1 120ms · 0.6m/s로 떠올라 감속 0.45m · 좌우 ±0.12m · 0.9s(0.55s부터 사라짐) · 250ms 묶기 · 겹치면 15px 위 · 최대 24 ---------- */
const NUMS=[],fmt=n=>n>=10000?(n/1000).toFixed(0)+'k':String(Math.round(n)),_v=new V3();
function sizeN(n){if(!n.isN)return;const f=n.e?clamp(Math.sqrt(n.val/Math.max(1,n.e.max)/.35),0,1):.3;n.el.style.fontSize=((14+8*f)*(n.cls==='cr'?1.3:n.cls==='ar'?.85:1)*UIK).toFixed(1)+'px';}
function place(n){const c=W.cam;if(n.e)_v.set(n.e.p.x+n.ox,n.e.y+n.oy,n.e.p.z+n.oz);else _v.copy(n.p);const rise=.45*(1-Math.exp(-n.t/.75));
  _v.x+=c.matrixWorld.elements[0]*n.sx;_v.z+=c.matrixWorld.elements[2]*n.sx;_v.y+=rise;_v.project(c);n.vis=_v.z<1&&Math.abs(_v.x)<1.2&&Math.abs(_v.y)<1.2;n.px=(_v.x+1)/2*innerWidth;n.py=(1-_v.y)/2*innerHeight+n.oyPx;}
function num(e,val,cls,at){const t=now(),isN=typeof val==='number',mode=G.opts.nums|0;cls=cls||'';
  if(e&&isN){const win=mode===2?1:.25;for(const n of NUMS)if(n.e===e&&n.isN&&t-n.lastT<win&&n.alpha>=.65&&(n.cls==='ar')===(cls==='ar')){n.val+=val;n.lastT=t;if(cls==='cr'&&n.cls!=='cr'){n.cls='cr';n.el.className='cr';}n.pop=t;n.popS=1.15;n.t=Math.min(n.t,mode===2?0:.2);n.el.textContent=fmt(n.val);sizeN(n);return;}}
  while(NUMS.length>=CAP.NUM)NUMS.shift().el.remove();
  const d=document.createElement('div');d.textContent=isN?fmt(val):val;d.className=cls;d.style.opacity=0;dn.appendChild(d);
  const n={el:d,e,isN,val:isN?val:0,cls,t:0,lastT:t,pop:t,popS:cls==='cr'?1.5:1.35,alpha:1,sx:rnd(-.12,.12),oyPx:0,p:null,ox:0,oy:0,oz:0,px:0,py:0,vis:false};
  if(e){if(at){n.ox=at.x-e.p.x;n.oy=at.y-e.y+.25;n.oz=at.z-e.p.z;}else n.oy=eh(e)+.25;}else n.p=(at||new V3()).clone();
  sizeN(n);place(n);for(let k=0;k<4;k++){if(!NUMS.some(o=>o.vis&&Math.abs(o.px-n.px)<30*UIK&&Math.abs(o.py-n.py)<18*UIK))break;n.oyPx-=15*UIK;n.py-=15*UIK;}
  NUMS.push(n);}
function tickNums(dt){const t=now();for(let i=NUMS.length;i--;){const n=NUMS[i];n.t+=dt;if(n.t>=.9){n.el.remove();NUMS.splice(i,1);continue;}
  n.alpha=n.t<.55?1:1-(n.t-.55)/.35;place(n);const s=1+(n.popS-1)*(1-eo3((t-n.pop)/.12));
  n.el.style.opacity=n.vis?n.alpha.toFixed(3):0;n.el.style.transform=`translate(${n.px.toFixed(1)}px,${n.py.toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(3)})`;}}
/* ---------- 5. 히트마커 (refs_hit 7): 1.25→1 60ms · 유지 60 · 사라짐 140 · 크리 빨강 10px · 장갑 회색 5px · 처치 빨강 10px 200+200ms, 2px 벌어짐 ---------- */
const HM={t:9,k:'',len:7,col:PAL.wh,hold:.06,fade:.14},HMK={'':[7,PAL.wh,.06,.14],cr:[10,PAL.ac,.06,.14],ar:[5,PAL.ar,.06,.14],kill:[10,PAL.ac,.2,.2]},XH={t:9};
function mark(k){k=k==='hs'?'cr':k||'';if(HM.k==='kill'&&HM.t<.46&&k!=='kill')return;const q=HMK[k]||HMK[''];HM.k=k;HM.t=0;HM.len=q[0];HM.col=q[1];HM.hold=q[2];HM.fade=q[3];HMI.setAttribute('stroke',q[1]);XH.t=0;}
function drawHM(r0,len){const c=Math.SQRT1_2;for(let i=0;i<8;i++){const q=i&3,sx=q&1?1:-1,sy=q&2?1:-1,l=HML[i];l.setAttribute('x1',(sx*r0*c).toFixed(2));l.setAttribute('y1',(sy*r0*c).toFixed(2));l.setAttribute('x2',(sx*(r0+len)*c).toFixed(2));l.setAttribute('y2',(sy*(r0+len)*c).toFixed(2));}}
function tickHM(dt){if(HM.t<9){HM.t+=dt;const tot=.06+HM.hold+HM.fade;if(HM.t>=tot){hm.style.opacity=0;HM.t=9;}else{const s=1+.25*(1-eo2(HM.t/.06)),a=HM.t<.06+HM.hold?1:1-(HM.t-.06-HM.hold)/HM.fade;drawHM(6+(HM.k==='kill'?2*eo2(HM.t/.2):0),HM.len);hm.style.opacity=a.toFixed(3);hm.style.transform='scale('+(s*UIK).toFixed(3)+')';}}
  const xh=$('xh');if(XH.t<.2){XH.t+=dt;const u=Math.min(1,XH.t/.2);xh.style.background=`rgb(${Math.round(200+39*u)},${Math.round(65+165*u)},${Math.round(58+158*u)})`;if(u>=1){xh.style.background='';XH.t=9;}}}// 크로스헤어도 0.2초 빨강→흰 (Xonotic)
/* ---------- 6. 플레이어 피격 (refs_hit 9) ---------- */
const HV={low:0,ph:0,bn:0};
function arc(src,col){if(!src)return;let s=ARCS.find(x=>x.t>=1)||ARCS.reduce((a,b)=>a.t>b.t?a:b);s.t=0;s.src={x:src.x,z:src.z};s.col=col||PAL.ac;}
function hurt(d,src,cov){const mx=Math.max(1,pl.max),fr=d/mx,M=mot();
  if(window.UI&&UI.flashHurt)UI.flashHurt();// 피격 테두리(D2)·아픈 소리(500ms 간격, game.js SND.hurt)는 sys.js 쪽
  if(src)arc(src,cov>d?PAL.ar:PAL.ac);// 엄폐가 더 많이 막았으면 회색 원호 (Quake 장갑 = 흐린 색)
  let sx=0;if(src){const dx=src.x-pl.p.x,dz=src.z-pl.p.z,L=Math.hypot(dx,dz)||1,f=(-Math.sin(pl.yaw)*dx-Math.cos(pl.yaw)*dz)/L;sx=(Math.cos(pl.yaw)*dx-Math.sin(pl.yaw)*dz)/L;
    const k=clamp(d*.25,2,6)*D2R*(cov>d?.5:1)*M;CS.hk={t:0,p:k*f,r:k*sx};}else{const k=clamp(d*.25,2,6)*D2R*M;CS.hk={t:0,p:k*.6,r:0};}// 공격자 쪽으로 킥, 100+300ms (Q3)
  trauma(fr>=.2?.3:.15,'hurt');if(typeof Feel!=='undefined'&&Feel.hurt&&M)Feel.hurt(fr,sx);// 손에 든 무기도 맞은 쪽 반대로 휘청
  const hl=$('hfxHpL');if(hl){hl.classList.remove('bl');hl.getBoundingClientRect();hl.classList.add('bl');}
  if(window.FACE){FACE.hurt(fr,sx);if(src)FACE.look(Math.atan2(src.x-pl.p.x,src.z-pl.p.z)-pl.yaw+Math.PI);}
  if(pl.hp<=0)startDown(src);}
/* ---------- 7. 코어 피격 (refs_hit 13 · refs_player_env C5) ---------- */
const CO={txt:-9,snd:-9,dir:9,wt:0,L:null};// 코어 본체 번쩍임·펀치·바 떨림은 ENV.coreHit / sys.js coreHit (C5)
// 잃은 몫: 새 피해마다 400ms 그대로 → 300ms ease-out으로 현재 값까지 (체력바·코어 바 공용, refs_hit 9·13)
const lostS=()=>({v:1,h:0,s0:1,st:9,prev:1});
function lostStep(L,cur,dt){if(cur>=L.v){L.v=cur;L.h=0;L.st=9;}else if(cur<L.prev-1e-4){L.h=.4;L.st=9;}
  if(L.h>0){L.h-=dt;if(L.h<=0){L.s0=L.v;L.st=0;}}else if(L.st<.3){L.st+=dt;L.v=lerp(L.s0,cur,eo2(L.st/.3));}L.prev=cur;return L.v;}
function coreBox(){const C=W.CORE,a=W.cellCenter(C.x0,0,C.z0),b=W.cellCenter(C.x1-1,C.h-1,C.z1-1),h=W.CS/2;return {c:a.clone().add(b).multiplyScalar(.5),s:new V3(b.x-a.x+2*h,b.y-a.y+2*h,b.z-a.z+2*h)};}
function coreHit(dm){const t=now(),k=(dm||0)/Math.max(1,G.core.max),big=k>=.05,B=coreBox();
  const cols=(W.PAL&&W.PAL.core)||['#2a86c0','#40a4dc','#68c4f0'];for(let i=0,n=4+((Math.random()*3)|0);i<n;i++){const c=new THREE.Color(cols[i%cols.length]);W.debris(B.c.clone().add(new V3(rnd(-.5,.5)*B.s.x,rnd(0,.5)*B.s.y,rnd(-.5,.5)*B.s.z)),new V3(rnd(-2,2),rnd(1.5,3.5),rnd(-2,2)),.07,[c.r,c.g,c.b],rnd(.6,.9),9.8);}
  if(t-CO.txt>3||(big&&t-CO.txt>.5)){CO.txt=t;CO.dir=0;let w=$('hfxWarn');if(!w&&$('tl')){w=document.createElement('div');w.id='hfxWarn';w.textContent='코어 공격받음';$('tl').insertBefore(w,$('wave'));}if(w){w.style.opacity=1;CO.wt=1.5;}}
  if(t-CO.snd>2||(big&&t-CO.snd>.5)){CO.snd=t;GM.SND.warn&&GM.SND.warn(big);}
  if(Math.hypot(pl.p.x-B.c.x,pl.p.z-B.c.z)<8)trauma(.1,'core');}
function tickCore(dt){const cb=$('coreBar'),cf=$('coreF');if(!cb||!cf)return;let cL=$('hfxCoreL');if(!cL){cL=document.createElement('i');cL.id='hfxCoreL';cb.insertBefore(cL,cf);}
  const pct=clamp(G.core.hp/Math.max(1,G.core.max),0,1)*100;if(!CO.L)CO.L=lostS();const w=(lostStep(CO.L,pct/100,dt)*100).toFixed(1)+'%';if(cL.style.width!==w)cL.style.width=w;
  if(CO.wt>0&&(CO.wt-=dt)<=0&&$('hfxWarn'))$('hfxWarn').style.opacity=0;
  cf.style.opacity=pct<=30&&pct>0?(.72+.28*(.5+.5*Math.cos(now()*2*Math.PI/.8))).toFixed(2):'';// 30% 이하 0.8초 맥박 (점멸 아님)
  if(CO.dir<1.5){CO.dir+=dt;const c=W.cam;_v.set(0,1.2,0).project(c);const off=_v.z>1||Math.abs(_v.x)>1||Math.abs(_v.y)>1;// 코어가 화면 밖이면 가장자리 방향 표시
    if(off&&G.phase==='raid'){const th=-(Math.atan2(-pl.p.x,-pl.p.z)-pl.yaw+Math.PI),R=Math.min(innerWidth,innerHeight)*.42,cx=innerWidth/2+R*Math.sin(th),cy=innerHeight/2-R*Math.cos(th),s=9*UIK;
      coreDir.setAttribute('d',`M${(cx+s*Math.sin(th)).toFixed(1)} ${(cy-s*Math.cos(th)).toFixed(1)} L${(cx+s*Math.cos(th)).toFixed(1)} ${(cy+s*Math.sin(th)).toFixed(1)} L${(cx-s*Math.cos(th)).toFixed(1)} ${(cy-s*Math.sin(th)).toFixed(1)}Z`);coreDir.style.opacity=CO.dir<1.2?1:(1.5-CO.dir)/.3;}else coreDir.style.opacity=0;}
  else coreDir.style.opacity=0;}
/* ---------- 매 프레임 (실제 시간) ---------- */
let satNow=1;
function tick(dt){const t=now();UIK=clamp(innerHeight/900,.8,1.6);tickNums(dt);tickHM(dt);
  const R=Math.min(innerWidth,innerHeight)*.36,cx=innerWidth/2,cy=innerHeight/2;
  for(const s of ARCS){if(s.t>=1){if(s.on){s.el.style.opacity=0;s.on=0;}continue;}s.t+=dt;s.on=1;const th=-(Math.atan2(s.src.x-pl.p.x,s.src.z-pl.p.z)-pl.yaw+Math.PI),h=30*D2R,a0=th-h,a1=th+h;// 60° 원호, 0.8→0 1초
    s.el.setAttribute('d',`M${(cx+R*Math.sin(a0)).toFixed(1)} ${(cy-R*Math.cos(a0)).toFixed(1)} A${R.toFixed(1)} ${R.toFixed(1)} 0 0 1 ${(cx+R*Math.sin(a1)).toFixed(1)} ${(cy-R*Math.cos(a1)).toFixed(1)}`);
    s.el.setAttribute('stroke',s.col);s.el.setAttribute('stroke-width',(10*UIK).toFixed(1));s.el.style.opacity=(.8*(1-s.t)).toFixed(3);}
  if(FL.a>0){FL.a=Math.max(0,FL.a-dt*(.15/.08));}flEl.style.opacity=FL.a.toFixed(3);
  // 저체력 (refs_hit 10): ≤30% 비네트 .10~.18 맥박 0.8초 + 심장 소리 · ≤15% .15~.25 + 채도 −25% + 체력 고리 ±1px · 회복하면 1초에 해제
  const r=clamp(pl.hp/Math.max(1,pl.max),0,1),inG=G.phase==='raid'||G.phase==='build'||G.phase==='settle',alive=pl.down<=0&&inG;let tg=0;
  if(alive&&r<=.3){HV.ph+=dt/.8;const q=(Math.max(.6,Math.abs(Math.sin(Math.PI*HV.ph)))-.6)/.4;tg=G.opts.calm?.15:r<=.15?.15+.1*q:.1+.08*q;const b=Math.floor(HV.ph+.5);if(b!==HV.bn){HV.bn=b;GM.SND.beat&&GM.SND.beat();}}
  HV.low=tg>=HV.low?tg:Math.max(tg,HV.low-dt*.25);lowEl.style.opacity=HV.low.toFixed(3);document.body.classList.toggle('lowhp',alive&&r<=.3);document.body.classList.toggle('lowhp2',alive&&r<=.15);
  // HP 고리: 잃은 칸 흰색으로 남았다가 400ms 뒤 300ms에 줄어듦
  let hl=$('hfxHpL');const ha=$('hpA');if(!hl&&ha){hl=ha.cloneNode(false);hl.id='hfxHpL';ha.parentNode.insertBefore(hl,ha);}if(hl){if(!HV.L)HV.L=lostS();const v=(lostStep(HV.L,r,dt)*125.7).toFixed(1)+' 283';if(hl._v!==v){hl._v=v;hl.style.strokeDasharray=v;}}
  tickCore(dt);
  // 쓰러짐 어두운 테두리 · 채도
  let dim=0,sat=r<=.15&&alive?.75:1;if(DN){const u=DN.t;dim=.4*eo2(u/(mot()?.4:.3));sat=Math.min(sat,1-.6*eo2(u/.4));}else if(UP){dim=.4*(1-eo2(UP.t/.5));sat=Math.min(sat,.4+.6*eo2(UP.t/.5));}
  dimEl.style.opacity=dim.toFixed(3);if(W.TOUCH)sat=1;/* 폰: 캔버스 CSS 필터는 매 프레임 합성 비용 → 데스크톱만 */if(Math.abs(sat-satNow)>.004||(sat===1&&satNow!==1)){satNow=sat;cv.style.filter=sat<.999?`saturate(${sat.toFixed(3)})`:'';}
  if(G.core.hp>0)SL.core=0;if(!coop())G.ts=Math.min(SL.lv,slowTs(t));}
return {trauma,boom,cam,post,fov,tpDist,shot,recoil,cls,hitE,blocked,freezeE,holdE,dyingHold,flashE,num,mark,hurt,arc,coreHit,coreDown,bossKill,lv,tick,
  get trauma0(){return SH.tr;},get down(){return DN;},CAP};})();
