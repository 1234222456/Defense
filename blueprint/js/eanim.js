/* 적 움직임 (모션 개편) — 걷기·무거운 걸음·달리기/돌격·근접 예고→타격→복귀·조준/시전·치유 채널·사다리 오르기·점프·땅굴·등장·
   피격(방향별)·스태거·넉백·빙결·틈새 끊김·사망(물리 쓰러짐→파츠 분리→복셀)·투석기·공성탑·사다리 세우기·보스 내려찍기/돌진/분노·정예 표식
   게임 규칙(피해·이동·쿨)은 game.js, 여기선 그 상태(e.atkT·e.aimT·e.chan·e.cast·e.climb·e.frozen·e.kb …)를 읽어 자세만 만든다.
   근거: refs_enemy.md — Minecraft 1.12 소스(팔 = 다리 0.71배 반대 위상, 대기 3.49/4.69초, 주문 135°·472ms, 송곳니 솟음 16% 넘침, 사망 90°),
   발 안 미끄러지는 주기 T=4·L·sinA/v, DS3 예고+공격 ≥340ms, NIOSH 사다리 3점 지지, 막대 쓰러짐 θ̈=(3g/2L)sinθ, 감쇠 진동 e^(−ζωt)cos(ω_d t) */
const EA=(()=>{'use strict';
const {V3,rnd}=W,PI=Math.PI,TAU=PI*2,D=PI/180,{sin,cos,abs,min,max,sqrt,exp}=Math,G=GM.G,S=W.S;
const c01=x=>x<0?0:x>1?1:x,cl=(x,a,b)=>x<a?a:x>b?b:x,lp=(a,b,t)=>a+(b-a)*t,
  eoq=x=>{x=c01(x);return 1-(1-x)*(1-x);},eiq=x=>{x=c01(x);return x*x;},eio=x=>.5-.5*cos(PI*c01(x)),eoc=x=>{x=c01(x)-1;return 1+x*x*x;},
  eob=x=>{x=c01(x)-1;return 1+2.70158*x*x*x+1.70158*x*x;},nz=(t,s)=>sin(t+s*12.9)*.6+sin(t*2.3+s*7.1)*.3+sin(t*4.7+s*3.3)*.1;
/* 유형별: A 걸음 각(°) · hv 무거운 걸음 · tb 호흡 주기(초) · hn 구부정(°) · fl 떠 있음 · at 근접 단계표 · yaw0 모델 앞 방향 보정 */
const TY={adv:{A:28,tb:2,hn:15,at:'s'},knight:{A:23,hv:1,tb:3.6,at:'k'},priest:{A:24,tb:3},archer:{A:26,tb:3},mage:{A:24,tb:3,fl:1},dwarf:{A:30,hv:1,tb:3,at:'s'},
  ladder:{A:22,tb:3,at:'s'},paladin:{A:25,hv:1,tb:3.6,at:'b'},warrior:{A:30,tb:3,at:'w'},hmage:{A:24,tb:3,fl:1},saint:{A:24,tb:3},rogue:{A:32,tb:2.5,at:'r'},
  catapult:{yaw0:-PI/2},tower:{yaw0:0}};
/* 근접 단계(초): 예고 · 멈춤 · 타격 · 끝 자세 · 복귀 | 팔 든 각 · 내려친 끝 각 · 몸통 젖힘 · 비틀기 · 전진(m) · 몸통 숙임 (refs (4)표: 잡졸/기사/보스, 영웅 전사 = 기사×0.75) */
const AT={s:[.3,.06,.08,.17,.25,150,-30,10,15,.28,15],k:[.6,.15,.12,.24,.45,170,-40,15,20,.28,20],b:[.9,.3,.15,.4,.6,170,-50,20,25,.45,30],
  w:[.45,.11,.09,.18,.34,170,-40,15,20,.3,20],r:[.25,.06,.07,.15,.22,150,-30,10,15,.3,15]};
const atP=e=>AT[(TY[e.type]||TY.adv).at||'s'],atSum=P=>P[0]+P[1]+P[2]+P[3]+P[4];
/* 원거리 예고(초): 소총 들기 0.25 + 조준 0.6 · 술사 들기 0.25 + 차징 1.0 (영웅 1.2) · 투석기 감기 1.6 + 장전 0.4 + 예고 0.3 + 발사 0.14 */
const TEL={archer:.85,mage:1.25,hmage:1.45,catapult:2.44};
/* ---------- 공용 메시: 무광 (발광 없음) ---------- */
const cube=new THREE.BoxGeometry(1,1,1),ringG=new THREE.RingGeometry(.86,1,40);ringG.rotateX(-PI/2);
const mDirt=new THREE.MeshBasicMaterial({color:0x5b4632}),
  mCrown=new THREE.MeshBasicMaterial({color:0xd9822b}),riftMat=new THREE.MeshBasicMaterial({color:0x5c3a99});
const DUST=[.55,.5,.42],DIRT=[.36,.28,.2],ICE=[.8,.93,1],GREY=[.42,.42,.44],RIFTC=[[.22,.65,.62],[.15,.4,.41],[.49,.3,.77]];
function dust(x,y,z,n,sp,col,life,g){for(let i=0;i<n;i++)W.debris(new V3(x+rnd(-.18,.18),y,z+rnd(-.18,.18)),new V3(rnd(-1,1)*sp,rnd(.3,1)*sp,rnd(-1,1)*sp),rnd(.05,.09),col,life*rnd(.7,1.2),g);}
/* 바닥 고리: 예고(커짐) · 충격파(r = R(1−(1−t)³)) · 흐려짐 — 16개 재사용 */
const RINGS=[];
function ring(x,z,R,col,life,mode,op){let o=null;for(const q of RINGS)if(!q.on){o=q;break;}
  if(!o){if(RINGS.length>=16)return null;o={m:new THREE.Mesh(ringG,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}))};o.m.renderOrder=2;RINGS.push(o);}
  o.on=1;o.t=0;o.life=life;o.mode=mode;o.R=R;o.op=op||.6;o.m.material.color.set(col);o.m.position.set(x,.05,z);o.m.scale.setScalar(.01);S.add(o.m);return o;}
function updRings(dt){for(const o of RINGS){if(!o.on)continue;o.t+=dt;const u=o.t/o.life;if(u>=1){o.on=0;S.remove(o.m);continue;}
  const r=o.mode==='shock'?o.R*(1-Math.pow(1-u,3)):o.mode==='grow'?o.R*eoq(u):o.R*(1-.35*u);o.m.scale.setScalar(max(.01,r));o.m.material.opacity=o.op*(o.mode==='grow'?.35+.65*u:1-u);}}
/* ---------- 적마다 상태 (한 번만 만듦) ---------- */
function mkAn(e){const o=e.mdl,lb=o.limbs||{},hip=lb.torso?lb.torso.position.y:lb.legL?lb.legL.position.y:.8;o.root.rotation.order='YXZ';
  const wh=[];for(const n of ['cw00','cw01','cw10','cw11','tw00','tw01','tw10','tw11'])if(lb[n])wh.push(lb[n]);
  return {p:Math.random(),lw:0,lx:e.p.x,lz:e.p.z,v:0,dd:0,hip,br:Math.random()*9,ft:9,fa:0,ff:0,fs:0,lhp:e.hp,sg:9,sgCD:0,st5:9,kw:0,k0:0,kr:0,kf:0,ks:0,
    fz:0,fb:0,gl:0,gh:0,ly:0,lt:0,lh:1+Math.random()*3,ry2:0,bk:15+Math.random()*15,bkT:0,shot:9,hp:9,chw:0,ra:0,cr:0,dust:0,cy:0,sp:0,tint:0,mk:0,mk2:0,rg:0,
    wh,wd:0,wb:0,al:40,wi:0,cs:0,cv:0,ps:0,pv:0,vp:0,bt:0,bf:0,bl:0,blt:0,bth:0,bw:0,bend:PI/2,ice:null,mound:null};}
// 걷기 다리: p 0 앞 접지(+A) → 0.5 뒤(−A)까지 디딤 = 발 속도 일정(asin) · 0.5→1 흔들어 앞으로(easeInOutSine). 무거운 걸음은 디딤 선형(Iron Golem 삼각파)
let LIFT=0;
function leg(p,A,hv){if(p<.5){LIFT=0;const u=p*2;return hv?A*(1-2*u):Math.asin(sin(A)*(1-2*u));}const u=(p-.5)*2;LIFT=sin(PI*u);return -A+2*A*eio(u);}
// 달리기 다리: 디딤 비율 ds, 흔들 때 앞으로 Asw까지 뻗고 무릎은 흔들기 40% 지점에서 최대로 접힘
function runLeg(p,As,Asw,ds){if(p<ds){LIFT=0;return Math.asin(sin(As)*(1-2*p/ds));}const u=(p-ds)/(1-ds);LIFT=u<.4?eoq(u/.4):1-eio((u-.4)/.6);return -As+(As+Asw)*eio(u);}
// 사다리: 팔다리 하나씩 40% 구간 동안 위로(easeInOut), 나머지 60%는 몸이 오르며 상대적으로 내려감 (NIOSH 3점 지지)
const lim4=(p,s,lo,hi)=>{const q=(p-s+1)%1;return q<.4?lo+(hi-lo)*eio(q/.4):hi-(hi-lo)*(q-.4)/.6;};
/* ---------- 부속: 정예 표식 · 땅굴 흙더미 ---------- */
function crown(root){const g=new THREE.Group();for(let i=0;i<5;i++){const a=i/5*TAU,m=new THREE.Mesh(cube,mCrown);m.position.set(cos(a)*.26,i%2?.05:0,sin(a)*.26);m.scale.set(.1,i%2?.2:.13,.1);g.add(m);}
  g.position.y=2.05;root.add(g);return g;}
function mound(e,a,on,tm){if(on&&!a.mound){const m=new THREE.Mesh(cube,mDirt);e.mdl.root.add(m);a.mound=m;}if(!a.mound)return;a.mound.visible=!!on;
  if(on){const k=1+.12*sin(tm*9);a.mound.scale.set(.75*k,.16+.05*sin(tm*7),.75/k);a.mound.position.set(0,.04,0);}}
/* ---------- 매 프레임 자세 ---------- */
function pose(e,mv,dt,AG){const o=e.mdl,r=o.root,lb=o.limbs||{},a=e.an||(e.an=mkAn(e)),T=TY[e.type]||TY.adv,tm=G.time,def=e.def;
  let dx=e.p.x-a.lx,dz=e.p.z-a.lz;a.lx=e.p.x;a.lz=e.p.z;let dd=Math.hypot(dx,dz);if(dd>1.5){dd=0;dx=dz=0;}// 순간이동은 걸음으로 안 셈
  const fwx=sin(e.yaw),fwz=cos(e.yaw);a.dd=dx*fwx+dz*fwz;const v=dt>0?dd/dt:0;a.v+=(v-a.v)*min(1,dt*10);
  const bs=e.sc*(e.elite?1.12:1)*(e.phase2?1.08:1);
  if(e.swing>0)e.swing-=dt;if(e.landT>0)e.landT-=dt;if(e.wardK>0)e.wardK-=dt;a.shot+=dt;a.hp+=dt;
  // 빙결: 마지막 자세 그대로 멈춤(애니 배율 0) · 처음 80ms 크기 1→1.06→1 · 남은 30%부터 떨림 = 풀림 예고 (얼음 껍질·물방울은 game.js drawStatus)
  if(e.frozen>0){if(!a.fz){a.fz=1;a.fzM=max(e.frozen,.3);a.fzt=0;}a.fzt+=dt;
    const pop=a.fzt<.08?1+.06*sin(PI*a.fzt/.08):1,rem=e.frozen/a.fzM;r.position.set(e.p.x,e.y,e.p.z);r.rotation.y=e.yaw+(T.yaw0||0)+(rem<.3?1.5*D*sin(tm*94.2):0);r.scale.setScalar(bs*pop);return;}
  if(a.fz){a.fz=0;a.fb=.15;}// 풀림: 1초 동안 ×0.7 · 150ms 블렌드로 다시 움직임
  if(T.yaw0!=null){let ss=1;if(e.spawnT>0){const t=.4-e.spawnT;e.spawnT-=dt;ss=max(.02,t<.25?1.15*eoq(t/.25):1.15-.15*eio((t-.25)/.15));if(!a.sp){a.sp=1;ring(e.p.x,e.p.z,2,'#2f6d69',.5,'fade',.55);}}siege(e,a,dt,tm,bs*ss);return;}// 공성 병기도 등장 0.4초 (타이머는 여기서 줄어듦 — 안 줄면 제자리에 멈춤)
  // 틈새 끊김: 가끔 70ms 동안 화면이 멈췄다가 따라잡고(히트스톱식), 그 뒤 상체가 노이즈로 어긋남 (trauma² 감쇠)
  const rift=o.pr.key.startsWith('c:rift');if(rift&&!(e.spawnT>0)){if(Math.random()<dt*.35){a.gl=.7;a.gh=.07;}a.gl=max(0,a.gl-dt*1.2);if(a.gh>0){a.gh-=dt;return;}}
  let rx=0,ry=0,rz=0,ox=0,oy=0,oz=0,sq=1,us=1,tx=0,ty=0,tz=0,ts=1,tox=0,lL=0,lR=0,lLz=0,lRz=0,kL=0,kR=0,aLx=0,aLz=0,aRx=0,aRz=0,fL=10*D,fR=15*D;
  const A=(T.A||26)*D,hv=!!T.hv,L=a.hip*bs,cyc=4*L*sin(A),c=e.st==='climb'&&e.climb;
  const run=!c&&(!!(e.aggro&&!(e.windT>0))||a.v>2.4),want=(mv&&a.v>.05)?1:0;a.lw+=(want-a.lw)*min(1,dt*7);const lw=a.lw;
  if(run)a.p+=dt/(e.aggro&&e.chargeT>0?.4:a.v>=4?.5:.667);else a.p+=dd/cyc;a.p%=1;
  const limp=e.hp<e.max*.35&&!run&&!c;let pg=a.p;if(limp)pg=pg<.35?pg/.35*.5:.5+(pg-.35)/.65*.5;// 절뚝임: 다친 오른다리 디딤을 35% 시간으로 줄임
  if(run){// 달리기(디딤 35%, 공중 구간) · 돌격은 T 0.4초 + 팔 앞으로 고정(좀비 팔) · 추격은 팔꿈치 90°
    const ch=!!(e.aggro&&e.chargeT>0),Tr=ch?.4:a.v>=4?.5:.667,ds=.35,As=Math.asin(min(.85,a.v*ds*Tr/(2*max(L,.3)))),Asw=45*D;
    const thR=runLeg(a.p,As,Asw,ds),foR=LIFT,thL=runLeg((a.p+.5)%1,As,Asw,ds),foL=LIFT;lR=thR*lw;lL=thL*lw;kR=foR*90*D*lw;kL=foL*90*D*lw;
    if(ch){aRx=aLx=(e.phase2?120:80)*D;aRz=aLz=12*D;}else{aRx=-45*D*thR/max(As,.2)*lw*.6;aLx=-45*D*thL/max(As,.2)*lw;fR=fL=90*D*lw;}
    const hf=(a.p%.5)*2,air=hf>ds*2?sin(PI*(hf-ds*2)/(1-ds*2)):0;oy+=.04*bs*air*lw;sq*=1+(hf<.12?-.08*(1-hf/.12):hf>.58&&hf<.7?.06:0)*lw;rx+=(ch?25:15)*D*lw;
    if(e.type==='rogue'&&lw>.5){a.dust-=dt;if(a.dust<=0){a.dust=.12;W.debris(new V3(e.p.x,e.y+1.1*bs,e.p.z),new V3(0,.2,0),.16*bs,[.16,.15,.18],.25,0);}}}// 도적: 무광 잔상
  else{const lag=min(.15,.05*a.v/max(cyc,.05)),lag6=min(.2,.06*a.v/max(cyc,.05));
    const thR=leg(pg,A,hv)*(limp?.6:1),liR=LIFT,thL=leg((pg+.5)%1,A,hv),liL=LIFT;lR=thR*lw;lL=thL*lw;kR=(hv?3+12*liR:5+30*liR)*D*lw;kL=(hv?3+12*liL:5+30*liL)*D*lw;
    const gR=leg((pg-lag+1)%1,A,hv),gL=leg((pg+.5-lag+1)%1,A,hv);aRx=-.71*gR*(hv?.5:.4)*(limp?.3:1)*lw;aLx=-.71*gL*lw;// 팔 = 다리 0.71배 반대 위상, 50ms 늦게, 무기 팔은 줄임
    const ps=(pg-lag6+1)%1,u=(ps%.5)*2;let ths=hv?A*(1-2*u):Math.asin(sin(A)*(1-2*u));if(hv&&u*2*L*sin(A)/max(a.v,.05)<.12)ths=A;// 무거운 걸음: 접지 뒤 120ms 바닥에 머묾
    const kc=(1-cos(ths))/max(1e-3,1-cos(A));oy+=(L*(cos(ths)-1)-(hv?.015*bs*kc:0))*lw;sq*=1+(1.02-.06*Math.pow(kc,4)-1)*lw;
    ry+=6*D*cos(TAU*pg)*lw;ty-=10*D*cos(TAU*pg)*lw;rx+=(hv?5:3)*D*lw;if(hv)rz+=3*D*sin(TAU*pg)*lw;
    if(!lb.legL){oy*=.4;rz+=3*D*sin(TAU*pg)*lw;}// 로브: 미끄러지듯 + 자락 흔들림
    if(limp){if(pg<.5){oy-=.05*bs*sin(PI*pg*2)*lw;rz-=6*D*sin(PI*pg*2)*lw;}tx+=6*D*lw;}
    if(hv&&lw>.5){const k=pg<.5?0:1;if(k!==a.cy){a.cy=k;dust(e.p.x,.05,e.p.z,2,.6,DUST,.5);if(e.boss)GM.doShake(.03,.1,e.p);}}}// 무거운 발: 먼지 · 보스는 약한 흔들림
  // 대기 호흡: torso 1→1.015 · 들숨에 가슴 −1° · 팔 roll 3.49초 / pitch 4.69초 (MC ModelBiped) · 가끔 둘러보기
  const iw=1-lw,bp=TAU*(tm+a.br)/(T.tb||3);ts*=1+.0075*(1-cos(bp))*iw;tx-=1*D*sin(bp)*iw;
  {const ar=(2.85+2.85*cos(TAU*(tm+a.br)/3.49))*D*iw,ap=2.9*D*sin(TAU*(tm+a.br)/4.69)*iw;aRz+=ar;aLz+=ar;aRx+=ap;aLx-=ap;}
  if(T.hn)tx+=T.hn*D;if(T.fl)oy+=(.02+.02*sin(TAU*tm/3))*bs;
  if(e.guard&&!e.aggro){// 둥지 경비: 넓은 자세 · 무기 들고 · 2%/50ms 확률로 ±70° 둘러보기(150°/초), 45° 넘으면 몸이 300ms 뒤 따라 돎
    lLz+=8*D*iw;lRz+=8*D*iw;oy-=.02*bs*iw;aRx+=30*D*iw;tx+=5*D*iw;a.lh-=dt;
    if(a.lh<=0){if(a.lt!==0){a.lt=0;a.lh=.4;}else if(Math.random()<1-Math.pow(.98,dt/.05)){a.lt=rnd(-70,70)*D;a.lh=rnd(1,2);}}
    a.ly+=cl(a.lt-a.ly,-2.6*dt,2.6*dt);const tl=cl(a.ly,-45*D,45*D);ty+=tl;a.ry2+=((a.ly-tl)-a.ry2)*min(1,dt*3.3);ry+=a.ry2;}
  else{a.ly*=.9;a.ry2*=.9;a.bk-=dt*iw;if(a.bk<=0){a.bk=rnd(15,30);a.bkT=1.5;}if(a.bkT>0){a.bkT-=dt;ty+=35*D*sin(TAU*(1-a.bkT/1.5))*iw;}}
  // 돌격 예고 0.45초: 웅크림(s 0.9) + 상체 흔들기 2회 + 팔 앞으로 80°
  if(e.aggro&&e.windT>0){const q=1-e.windT/AG.windT,k=eoq(q/.4);sq*=1-.1*k;oy-=.1*bs*k;tx+=10*D*k;ty+=8*D*sin(q*4*PI)*(1-q);aRx=aLx=80*D*eoq(q);aRz=aLz=10*D*k;lL=-15*D*k;lR=12*D*k;kL=kR=25*D*k;}
  // 오르기 · 점프 · 착지
  if(c){if(c.ph===0&&!c.jmp){const pc=(e.y/.6)%1;// 칸 0.3m, 한 사이클에 2칸
      aLx=lim4(pc,0,140,179)*D;aRx=lim4(pc,.5,140,179)*D;const hR=lim4(pc,.2,0,55),hL=lim4(pc,.7,0,55);lR=hR*D;lL=hL*D;kR=hR*57/55*D;kL=hL*57/55*D;aRz=aLz=8*D;
      tx=10*D;ty=0;rz=3*D*sin(TAU*pc);rx=0;ry=0;oy=0;sq=1;fL=fR=20*D;}
    else if(c.ph===0){if(c.t<.12){const k=eoq(c.t/.12);oy-=.1*bs*k;sq*=1-.15*k;aRx=aLx=-30*D*k;tx+=15*D*k;lL=lR=25*D*k;kL=kR=50*D*k;}
      else if((e.vy||0)>0){lL=lR=40*D;kL=kR=60*D;aRx=aLx=140*D;if(c.t<.19)sq*=1.12;}else{lL=lR=0;kL=kR=10*D;aRz=aLz=60*D;}}
    else if(c.ph===1&&c.t<.4){const u=c.t/.4;aRx=aLx=(170-140*eio(u))*D;oy+=.15*bs*sin(PI*u);tx+=20*D*(1-u);}
    else if(c.ph===2){lL=lR=40*D;kL=kR=60*D;aRz=aLz=60*D;aRx=aLx=20*D;}}
  if(e.landT>0){const u=1-e.landT/.18;sq*=.75+.25*eob(u);oy-=.08*bs*(1-u);kL+=40*D*(1-u);kR+=40*D*(1-u);}
  // 사다리병: 멘 사다리는 팔 흔들지 않음(어깨 고정) → 세우기: 땅의 사다리가 0.7초 동안 서는 것(wfx.js)에 맞춰 두 팔로 밀어 올림(0→170°) → 0.45초 벽 쪽으로 밀어 넘김
  if(lb.cargo){lb.cargo.visible=!e.placed;if(e.placeT<1.15){const u1=eio(e.placeT/.7),u2=eio((e.placeT-.7)/.45);aRx=aLx=(170*u1-110*u2)*D;fR=fL=(20+30*u1)*D;tx+=(-10*u1+25*u2)*D;lL=-15*D*u1;lR=10*D*u1;}
    else if(lb.cargo.visible){aRx=aLx=0;}}
  // 사제 치유 채널: 시작 0.3초(팔 +110° · roll 25° · 위로 봄) · 팔 ±6°/1.2초 · 몸 roll ±3°/2.4초 · 살짝 뜸 · 치유 틱마다 1.04 부풂 · 끝 0.25초 내림
  a.chw=cl(a.chw+(e.chan>0?dt/.3:-dt/.25),0,1);if(a.chw>0){const w=e.chan>0?eoq(a.chw):eio(a.chw);
    aRx=lp(aRx,(110+6*sin(TAU*tm/1.2))*D,w);aLx=lp(aLx,(110-6*sin(TAU*tm/1.2))*D,w);aRz=lp(aRz,25*D,w);aLz=lp(aLz,25*D,w);tx-=10*D*w;tz+=3*D*sin(TAU*tm/2.4)*w;oy+=.02*bs*w;if(a.hp<.12)ts*=1+.04*(1-a.hp/.12);}
  // 원거리
  const at=e.aimT||0;
  if(e.type==='archer'){// 소총: 들기 0.25초(다리 벌리고 낮춤) → 조준(마지막 0.3초 떨림) → 발사 1프레임 총구 들림 −8° · 뒤로 0.03 → 0.2초 복귀
    const k=eoq(max(c01(at/.25),a.shot<.45?1:0));lLz+=10*D*k;lRz+=10*D*k;oy-=.05*bs*k;tx+=6*D*k;if(at>TEL.archer-.3)tx+=1*D*sin(tm*75.4);
    if(a.shot<.25){const q=a.shot<.033?1:1-eoq((a.shot-.033)/.2);tx-=8*D*q;rx-=4*D*q;ox-=fwx*.03*bs*q;oz-=fwz*.03*bs*q;}}
  else if(e.type==='mage'||e.type==='hmage'){// 주문: 양팔 roll 135° 들기 0.25초 → 차징(팔 ±14° 472ms, 1→1.04, 입자 모임, 끝 0.15초 떨림) → 발사 0.12초 → 복귀 0.4초
    let cz=0,cx=0,cxL=0;const chg=TEL[e.type]-.25;
    if(at>0){const k=eoq(at/.25);cz=135*k;tx+=5*D*k;if(at>.25){const u=(at-.25)/chg;cx=14*cos(TAU*(at-.25)/.472);cxL=-cx;ts*=1+.04*eiq(u);if(u>.88)cx+=1.5*sin(tm*94);if(Math.random()<dt*16)gather(e,bs);}}
    else if(a.shot<.52){if(a.shot<.12){const b=eob(a.shot/.12);cz=135+(30-135)*b;cx=cxL=100*b;tx+=10*D*b;}else{const u=eio((a.shot-.12)/.4);cz=30*(1-u);cx=cxL=100*(1-u);tx+=10*D*(1-u);}}
    if(cz||cx){aRz=cz*D;aLz=cz*D;aRx=cx*D;aLx=cxL*D;}
    else if(e.type==='mage'){aLx=lp(aLx,70*D,1-.5*lw)-(e.wardK>0?6*D*sin(PI*e.wardK/.12):0)+.5*D*sin(tm*31);}}// 결계 유지: 왼손 앞 · 막이 맞으면 손이 밀렸다 돌아옴
  // 근접: 예고 → 멈춤(기사·보스는 12Hz 떨림) → 타격(easeInQuad) → 끝 자세 → 복귀. 협동 유령은 e.swing으로 타격부터
  if(e.atkT>0||(e.rep&&e.swing>0)){const P=atP(e),k=e.atkK||1,t1=P[0],t2=t1+P[1],t3=t2+P[2],t4=t3+P[3],t5=t4+P[4],t=e.atkT>0?e.atkT/k:t2+(1-e.swing/.35)*(t5-t2);
    let arm=0,el=0,tp=0,yw=0,stp=0,q=1,off=0;
    if(t<t1){const u=eoq(t/P[0]);arm=P[5]*u;el=60*u;tp=-P[7]*u;yw=-P[8]*u;q=1-.05*u;}
    else if(t<t2){arm=P[5]+(P[0]>=.45?1.5*sin(tm*75.4):0);el=60;tp=-P[7];yw=-P[8];q=.95;}
    else if(t<t3){const u=eiq((t-t2)/P[2]);arm=P[5]+(P[6]-P[5])*u;el=60*(1-u);tp=-P[7]+(P[10]+P[7])*u;yw=-P[8]+P[8]*2.3*u;stp=P[9]*eoq((t-t2)/P[2]);off=u;}
    else if(t<t4){arm=P[6];tp=P[10];yw=P[8]*1.3;stp=P[9];off=1;}
    else if(t<t5){const u=eio((t-t4)/P[4]);arm=P[6]*(1-u);tp=P[10]*(1-u);yw=P[8]*1.3*(1-u);stp=P[9]*(1-u);off=1-u;}
    aRx=arm*D;fR=(15+el)*D;tx+=tp*D;ty+=yw*D;sq*=q;ox+=fwx*stp*bs;oz+=fwz*stp*bs;if(lb.armL)aLx=-30*D*off;
    if(e.boss&&t>=t1&&t<t2){if(!a.mk){a.mk=1;ring(e.p.x+fwx*1.2*bs,e.p.z+fwz*1.2*bs,1.6*bs,'#4a2230',P[1]*k+.06,'grow',.55);}}else if(t<t1)a.mk=0;}
  // 보스 기술: 내려찍기(들기 0.7 · 멈춤 0.5 + 바닥 고리 · 내려찍기 0.12 · 박힘 0.9 · 복귀 0.5) / 돌진(예고 웅크림 → 앞으로 숙이고 팔 고정)
  const bc=e.cast;if(bc){const t=bc.t;
    if(bc.k==='slam'){let arm=0,tp=0,up=0,q=1;const H=a.hip*2.3*bs;
      if(t<.7){const u=eoc(t/.7);arm=190*u;tp=-20*u;up=.05*u;}
      else if(t<1.2){arm=190+1.5*sin(tm*75.4);tp=-20;up=.05;if(!a.mk2){a.mk2=1;ring(e.p.x,e.p.z,6,'#4a2230',.5,'grow',.55);}}
      else if(t<1.32){const u=eiq((t-1.2)/.12);arm=190-210*u;tp=-20+55*u;up=.05-.13*u;}
      else if(t<2.22){arm=-20;tp=35;up=-.08;if(t<1.39)q=.85;}
      else{const u=eio((t-2.22)/.5);arm=-20*(1-u);tp=35*(1-u);up=-.08*(1-u);}
      aRx=arm*D;if(lb.armL)aLx=arm*D;fR=10*D;tx+=tp*D;oy+=up*H;sq*=q;}
    else{if(t<bc.hit){const u=eoq(t/bc.hit);sq*=1-.1*u;tx+=15*D*u;aRx=(e.type==='warrior'?-40:80)*D*u;if(lb.armL)aLx=80*D*u;lL=-20*D*u;lR=15*D*u;kL=kR=30*D*u;if(Math.random()<dt*20)dust(e.p.x,.05,e.p.z,1,.8,DUST,.4);}
      else{tx+=25*D;aRx=(e.type==='warrior'?-30:80)*D;if(lb.armL)aLx=80*D;if(Math.random()<dt*25)dust(e.p.x,.05,e.p.z,1,1.2,DUST,.4);}}}
  else a.mk2=0;
  // 분노(체력 50%): 0.9초 포효 — 젖힘 → 앞으로, 팔 벌림, 떨림, 0.9→1.08 → 이후 1.08배 · 더 숙임 · 고리 역회전
  if(e.rageT>0){const u=1-e.rageT/.9,k=sin(PI*min(1,u/.95));aRz=aLz=60*D*k;aRx=aLx=30*D*k;tx+=(u<.3?-20*eoq(u/.3):-20+30*eio((u-.3)/.7))*D;ty+=2*D*sin(tm*94)*k;
    sq*=u<.3?1-.1*eoq(u/.3):.9+.18*eob((u-.3)/.4)-.08*c01((u-.7)/.3);if(!a.rg){a.rg=1;ring(e.p.x,e.p.z,4,'#3d2a55',.6,'shock',.6);dust(e.p.x,.1,e.p.z,14,2.5,DUST,.8);}}
  if(e.phase2)tx+=8*D*lw;
  // 등장: 균열 고리 + 무광 조각 → 크기 0→1.15(0.25초)→1.0(0.15초), 팔 roll 40→0 · 보스는 2.5초 0.5→1 + 250ms마다 색 교대 + 끝에 충격파
  if(e.spawnT>0){const dur=e.boss?2.5:.4,t=dur-e.spawnT;
    if(!a.sp){a.sp=1;ring(e.p.x,e.p.z,e.boss?3:1.1,'#2f6d69',dur+.1,'fade',.55);const n=e.boss?16:8;for(let i=0;i<n;i++){const q=i/n*TAU;W.debris(new V3(e.p.x+cos(q)*.4,.1,e.p.z+sin(q)*.4),new V3(cos(q)*2.2,rnd(1.5,3),sin(q)*2.2),rnd(.06,.11),RIFTC[i%3],rnd(.4,.7));}}
    let s;if(e.boss){s=.5+.5*eoq(t/2.5)+(((t/.25)|0)%2?.03:0);a.tint=((t/.25)|0)%2;}else s=t<.25?1.15*eoq(t/.25):1.15-.15*eio((t-.25)/.15);
    const ar=40*D*(1-eoq(t/.3));aRz+=ar;aLz+=ar;us*=max(.02,s);e.spawnT-=dt;}
  else if(a.sp===1){a.sp=2;a.tint=0;if(e.boss){ring(e.p.x,e.p.z,5,'#2f6d69',.6,'shock',.6);GM.doShake(.2,.3,e.p);}}
  // 땅굴: 파고들기 0.7초(머리부터 60°, 팔 6Hz 교대, 흙) → 땅속(흙더미만 보임) → 솟아오르기 0.6초 y=−H+H(p+sin2.7p)/1.427 (16% 넘침)
  if(e.st==='tunnel'){const H=a.hip*2.3*bs;
    if(e.digT>0){const u=1-e.digT/.7;oy=-H*eiq(u/.86);tx=60*D*eoq(u/.3);aRx=(170+25*sin(tm*37.7))*D;aLx=(170-25*sin(tm*37.7))*D;if(Math.random()<dt*30)dust(e.p.x,.05,e.p.z,1,1.6,DIRT,.6);o.g.visible=true;mound(e,a,false);}
    else if(e.emT>0){const p=1-e.emT/.6;oy=-H+H*(p+sin(2.7*p))/1.427;const k=p<.2?p/.2:p<.5?1:1-(p-.5)/.5;aRx=aLx=170*D*k;sq*=1+.1*sin(PI*p);o.g.visible=true;mound(e,a,false);}
    else{o.g.visible=false;mound(e,a,true,tm);}}
  else if(!o.g.visible){o.g.visible=true;mound(e,a,false);}
  // 피격: 방향별 상체 움찔(들어감 50ms → 30ms → 나옴 250ms) · 다리 휘청 25°×0.6/50ms · 처음 100ms 좌우 진동 · 한 방 30%↑ = 스태거 0.9초
  if(e.hk>0){const fr=max(0,(a.lhp-e.hp)/max(1,e.max)),d=e.hd,hx=d?d.x:0,hz=d?d.z:1;e.hk=0;a.ft=0;a.fa=min(1,.35+fr*8);a.ff=hx*fwx+hz*fwz;a.fs=-hx*fwz+hz*fwx;
    if(def.front&&a.ff<-.5){a.fa*=.25;dust(e.p.x+fwx*.4*bs,1*bs,e.p.z+fwz*.4*bs,3,1.2,GREY,.35);}else if(e.boss||def.noKB)a.fa*=.5;
    if(fr>=.3&&!def.noKB&&!e.boss&&!(a.sgCD>tm)&&!c&&e.st!=='tunnel'){a.sg=0;a.sgCD=tm+2;e.stunT=.9;if(d)e.kb.addScaledVector(d,1.8);}else if(fr>=.05)a.st5=0;}
  a.lhp=e.hp;a.ft+=dt;
  if(a.ft<.33){const t=a.ft,en=(t<.05?eoq(t/.05):t<.08?1:1-eio((t-.08)/.25))*a.fa,f=a.ff,s=a.fs;tx+=(f<0?12:10)*D*f*en;tz+=10*D*s*en;ty+=8*D*s*en;
    const fa=20*D*max(0,-f)*en;aRz+=fa;aLz+=fa;const sc=25*D*Math.pow(.6,t/.05)*a.fa;lL+=sc;lR-=sc;if(t<.1){const j=.04*bs*(1-t/.1)*sin(t*188);ox-=fwz*j;oz+=fwx*j;}}
  if(a.st5<.35){a.st5+=dt;lR-=20*D*sin(PI*a.st5/.35);tx-=4*D*sin(PI*a.st5/.35);}// 주춤: 한 걸음 뒤
  if(a.sg<.9){a.sg+=dt;const t=a.sg,k=t<.15?eoq(t/.15):t<.7?1:1-eoq((t-.7)/.2);tx-=25*D*k;aRz+=60*D*k;aLz+=60*D*k;aRx+=40*D*sin(TAU*4*t)*k;aLx-=40*D*sin(TAU*4*t)*k;lR-=25*D*k;
    if(t>.15&&t<.7){ty+=10*D*sin(TAU*2*t);tz+=8*D*sin(TAU*2*t+1);}}
  // 넉백 미끄러짐: 상체가 밀리는 쪽으로 18°, 발은 끌리며 앞에(15°), 팔 앞·바깥 30°, 먼지 60ms마다 → 끝나면 easeOutBack 200ms(살짝 넘침)
  {const kl=e.kb.length(),tg=(e.cast||c)?0:min(1,kl*(e.boss?1:2)/3);
    if(tg>.05&&tg>=a.kw){a.kw=a.k0=tg;a.kr=0;a.kf=(e.kb.x*fwx+e.kb.z*fwz)/kl;a.ks=(-e.kb.x*fwz+e.kb.z*fwx)/kl;}
    else if(a.kw!==0){a.kr+=dt;a.kw=a.kr>=.2?0:a.k0*(1-eob(a.kr/.2));}
    const w=a.kw;if(w!==0){tx+=18*D*a.kf*w;tz+=10*D*a.ks*w;aRx+=30*D*w;aLx+=30*D*w;aRz+=30*D*w;aLz+=30*D*w;lL-=15*D*a.kf*w;lR-=15*D*a.kf*w;oy-=.03*bs*w;
      if(w>.3){a.dust-=dt;if(a.dust<=0){a.dust=.06;dust(e.p.x,.04,e.p.z,1,.5,DUST,.4);}}}}
  if(rift&&a.gl>0){const g2=a.gl*a.gl;tox+=g2*nz(tm*14,a.br)*.09;ty+=g2*nz(tm*14,a.br+3)*8*D;}
  // 정예 표식(무광 조각 5개): 천천히 돌고, 공격 예고 중엔 빨리 돎
  if(e.aura&&e.aura.isGroup){const P=atP(e);a.cr+=dt*(1.2+(e.atkT>0&&e.atkT/(e.atkK||1)<P[0]+P[1]?7:0)+((e.aimT||0)>0?4:0));e.aura.rotation.y=a.cr;e.aura.position.y=2.05+.04*sin(tm*2.2);e.aura.visible=o.g.visible;}
  // 보스 고리: 평소 0.9rad/s · 기술 중 4배 · 분노 뒤 역회전 / 날개·조각은 채널·기술 중 크게
  if(e.boss){a.ra+=dt*(e.phase2?-2.2:.9)*(e.cast||e.atkT>0?4:1);for(const s of o.spins)s.g.rotation[s.ax]=a.ra;const bk=1+2*a.chw+(e.cast?2:0);if(bk>1)for(const b of o.bobs)b.g.position.y*=bk;}
  // 적용
  const BL=a.fb>0?(a.fb-=dt,1-max(0,a.fb)/.15):1;
  r.position.set(e.p.x+ox,e.y+oy,e.p.z+oz);rs(r,rx,e.yaw+ry,rz,BL);const sv=bs*us*sq,sh=bs*us/sqrt(max(.3,sq));r.scale.set(sh,sv,sh);
  if(lb.torso){rs(lb.torso,tx,ty,tz,BL);lb.torso.position.x=tox;const tw=1+(ts-1)*.5;lb.torso.scale.set(tw,ts,tw);}else{r.rotation.x+=tx*.5;}
  if(lb.legL)rs(lb.legL,-lL,0,lLz,BL);if(lb.legR)rs(lb.legR,-lR,0,-lRz,BL);if(lb.shinL)lb.shinL.rotation.x=kL;if(lb.shinR)lb.shinR.rotation.x=kR;
  if(lb.armL)rs(lb.armL,-aLx,0,aLz+.06,BL);if(lb.armR)rs(lb.armR,-aRx,0,-aRz-.06,BL);if(lb.foreL)lb.foreL.rotation.x=-fL;if(lb.foreR)lb.foreR.rotation.x=-fR;}
function rs(g,x,y,z,k){const R=g.rotation;if(k>=1)R.set(x,y,z);else R.set(R.x+(x-R.x)*k,R.y+(y-R.y)*k,R.z+(z-R.z)*k);}
function gather(e,bs){const fwx=sin(e.yaw),fwz=cos(e.yaw),cx=e.p.x+fwx*.3*bs-fwz*.3*bs,cy=e.y+1.75*bs,cz=e.p.z+fwz*.3*bs+fwx*.3*bs,q=rnd(0,TAU),h=rnd(-.5,.5),sx=cos(q)*.9,sz=sin(q)*.9;
  W.debris(new V3(cx+sx,cy+h,cz+sz),new V3(-sx/.3,-h/.3,-sz/.3),.06,e.type==='hmage'?[.85,.45,.22]:[.55,.36,.85],.3,0);}// 주문 색 하나, 무광 조각이 손으로 모임
/* ---------- 투석기 · 공성탑 ---------- */
function siege(e,a,dt,tm,bs){const o=e.mdl,r=o.root,lb=o.limbs||{},fwx=sin(e.yaw),fwz=cos(e.yaw);let rx=0,rz=0,ox=0,oz=0;a.wd+=a.dd;
  if(e.type==='catapult'){// 앞 = +x. α = 팔이 수직에서 뒤로 기운 각: 감김 113° → 가로대 40°(투사각)
    for(const w of a.wh)w.rotation.z=-a.wd/.32;// 바퀴: 거리/반지름
    const at=e.aimT||0,st=a.shot;let al,rk=0,wi=a.wi;
    if(st<.6)al=40+10*exp(-7.85*st)*abs(sin(30.6*st));// 가로대에 부딪혀 튕김 ζ 0.25, 5Hz
    else if(at>0){if(at<1.6){const k=at/.2,i=k|0,f=c01((k-i)/.6),q=i+eoq(f);al=40+73/8*q;wi=q*PI/2;rx=.5*D*sin(tm*60)*(1-f);}// 톱니 8단: 120ms 감고 80ms 멈춤, 크랭크 단당 90°
      else if(at<2){al=113-sin(PI*(at-1.6)/.4)*1;rk=eoq((at-1.6)/.15);}// 장전: 돌 넣기, 팔 1° 출렁
      else if(at<2.3){al=113+.8*sin(tm*94.2);rk=1;}// 발사 예고: 떨림 ±0.8° 15Hz
      else{al=40+73*cos(PI*min(at-2.3,.14)/.28);rk=1;}}// 발사 140ms: 끝에서 가장 빠름
    else al=a.al+(40-a.al)*min(1,dt*3);
    a.al=al;a.wi=wi;if(lb.cArm)lb.cArm.rotation.z=-(113-al)*D;if(lb.cWinch)lb.cWinch.rotation.z=-wi;if(lb.cRock){lb.cRock.visible=rk>.01;lb.cRock.scale.setScalar(max(.01,rk));}
    const w0=18.85;a.cv+=(-w0*w0*a.cs-2*.35*w0*a.cv)*dt;a.cs+=a.cv*dt;rz+=a.cs;// 차체 반동: 뒤가 들렸다 스프링(ζ 0.35, 3Hz)
    const sb=st<.5?.08*sin(PI*st/.5):0;ox-=fwx*sb*bs;oz-=fwz*sb*bs;if(a.v>.05)rx+=.6*D*sin(tm*9);
    r.position.set(e.p.x+ox,e.y,e.p.z+oz);r.rotation.set(rx,e.yaw-PI/2,rz);r.scale.setScalar(bs);return;}
  // 공성탑: 바퀴 · 좌우 흔들림 1°×(v/vmax) 2.4초 · 바퀴 한 바퀴마다 요철 + 출발/정지 관성(ζ 0.3, 0.7Hz)
  for(const w of a.wh)w.rotation.x=a.wd/.38;
  rz+=1*D*min(1,a.v/.55)*sin(TAU*tm/2.4);if(abs(a.wd-a.wb)>2.39){a.wb=a.wd;a.pv+=.8*D*4.4;}
  const acc=cl((a.v-a.vp)/max(dt,1e-3),-1,1);a.vp=a.v;const wn=TAU*.7;a.pv+=(-wn*wn*(a.ps+1.5*D*acc)-2*.3*wn*a.pv)*dt;a.ps+=a.pv*dt;rx+=a.ps;
  // 다리 내리기(걸쇠 덜컹 → 넘어짐 → 쾅)는 wfx.js updTowers
  r.position.set(e.p.x,e.y,e.p.z);r.rotation.set(rx,e.yaw,rz);r.scale.setScalar(bs);}
/* ---------- 게임 쪽에서 부르는 것 ---------- */
function shot(e){const a=e.an||(e.an=mkAn(e));a.shot=0;const bs=e.sc*(e.elite?1.12:1),fwx=sin(e.yaw),fwz=cos(e.yaw);
  if(e.type==='archer')for(let i=0;i<3;i++)W.debris(new V3(e.p.x+fwx*.85*bs,e.y+1.0*bs,e.p.z+fwz*.85*bs),new V3(fwx*.6+rnd(-.2,.2),rnd(.3,.7),fwz*.6+rnd(-.2,.2)),rnd(.05,.08),[.5,.5,.5],rnd(.35,.6),-1);// 무광 연기
  if(e.type==='catapult'){a.cv=-1.9;for(const s of [-1,1])dust(e.p.x-fwx*.6*bs+fwz*s*.6,.05,e.p.z-fwz*.6*bs-fwx*s*.6,3,.9,DUST,.6);GM.doShake(.06,.2,e.p);}}
function healFx(src,o){if(src.an)src.an.hp=0;const n=8;for(let i=0;i<n;i++){const q=i/n*TAU;W.debris(new V3(o.p.x+cos(q)*.25,o.y+.12,o.p.z+sin(q)*.25),new V3(cos(q)*1.6,.15,sin(q)*1.6),.06,[.45,.8,.5],.4,0);}
  W.debris(new V3(o.p.x,o.y+1.7,o.p.z),new V3(0,1.1,0),.07,[.55,.9,.6],.6,-1);}
function land(e){dust(e.p.x,.05,e.p.z,6,1.4,DUST,.5);ring(e.p.x,e.p.z,.9,'#6b5a45',.35,'shock',.45);}
function shock(e,R){ring(e.p.x,e.p.z,R,'#4a2230',.6,'shock',.65);dust(e.p.x,.1,e.p.z,18,4,DUST,.9);}
/* ---------- 사망: 큰 피격 자세 80ms → 물리 쓰러짐 θ̈=(3g/2H)sinθ → 땅 충돌(0.9 눌림·먼지·튕김) → 150ms 뒤 팔·다리 분리 → 1.2초에 복셀 터짐
   폭발 처치: 바로 분리·0.45초 터짐 / 보스: 무릎 꿇기 0.4 + 버팀 0.6 → 앞으로 쓰러짐 → 큰 터짐 + 흔들림 */
const Qt=new THREE.Quaternion(),AX=new V3(),TV=new V3(),PARTN=['armR','armL','legL','legR','cargo'];
function die(e,d,o){const r=e.mdl.root,a=e.an||(e.an=mkAn(e));if(e.aura)e.aura.visible=false;if(a.mound)a.mound.visible=false;e.mdl.g.visible=true;
  const q={e,d,t:0,boss:!!e.boss,ex:!!(o&&o.type==='exp'),th:0,w:0,imp:-1,parts:null,q0:r.quaternion.clone(),y0:r.position.y,bs:r.scale.x,hip:a.hip*r.scale.x,H:(e.type==='tower'?6.4:e.type==='catapult'?2.2:a.hip*2.3)*r.scale.x};
  if(q.boss)q.d=new V3(sin(e.yaw),0,cos(e.yaw));r.scale.setScalar(q.bs);return q;}
function topple(q,dt,H){const k=3*24/(2*max(.5,H));q.w+=k*sin(max(q.th,.02))*dt;q.th+=q.w*dt;
  if(q.th>=PI/2){q.th=PI/2;if(q.imp<0){q.imp=q.t;const e=q.e,x=e.p.x+q.d.x*H*.5,z=e.p.z+q.d.z*H*.5;dust(x,.05,z,q.boss?16:6,q.boss?2.2:1.2,DUST,.6);if(q.boss){GM.doShake(.5,.5,e.p);ring(x,z,4,'#3d2a55',.7,'shock',.6);}}q.w=-q.w*.2;}}
function detach(q,k){const e=q.e,o=e.mdl,lb=o.limbs||{};q.parts=[];o.root.updateMatrixWorld(true);const cx=o.root.position.x,cz=o.root.position.z;
  for(const n of PARTN){const pv=lb[n];if(!pv||!pv.visible||pv.parent===S)continue;S.attach(pv);pv.getWorldPosition(TV);const ox=TV.x-cx,oz=TV.z-cz,ol=Math.hypot(ox,oz)||1,sp=rnd(1.5,3)*k;
    q.parts.push({g:pv,v:new V3(ox/ol*sp+q.d.x*rnd(1,2)*k,rnd(2,4)*k,oz/ol*sp+q.d.z*rnd(1,2)*k),ax:new V3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),w:rnd(180,540)*D});
    (o.att||(o.att=[])).push({root:pv,glows:[],bobs:[],spins:[],orbs:[],att:null});}}// VX.free 가 함께 지움
function dying(q,dt){const e=q.e,o=e.mdl,r=o.root,lb=o.limbs||{};q.t+=dt;const t=q.t;AX.set(q.d.z,0,-q.d.x);
  if(q.ex){if(!q.parts){q.th=.5;detach(q,1.6);}q.th=min(PI/2,q.th+dt*3);}
  else if(q.boss){if(t<1){const u=eoq(t/.4),tr=t>.4?1.5*D*sin(t*75):0;if(lb.legL)lb.legL.rotation.set(-40*D*u,0,0);if(lb.legR)lb.legR.rotation.set(-40*D*u,0,0);if(lb.shinL)lb.shinL.rotation.x=80*D*u;if(lb.shinR)lb.shinR.rotation.x=80*D*u;
      if(lb.torso)lb.torso.rotation.set(20*D*u+tr,0,0);if(lb.armR)lb.armR.rotation.set(-10*D*u,0,-.3*u);if(lb.armL)lb.armL.rotation.set(-10*D*u,0,.3*u);r.position.y=q.y0-.234*q.hip*u;}
    else{if(!q.th)q.th=6*D;topple(q,dt,q.H*.6);r.position.y=q.y0-.234*q.hip;}}
  else{if(t<.08){q.th=15*D*eoq(t/.08);if(lb.torso)lb.torso.rotation.set(-20*D*eoq(t/.08),0,0);}else topple(q,dt,q.H);
    const ar=40*D*eoq((t-.06)/.25);if(lb.armL&&lb.armL.parent!==S)lb.armL.rotation.z=.06+ar;if(lb.armR&&lb.armR.parent!==S)lb.armR.rotation.z=-.06-ar;
    if(q.imp>=0&&!q.parts&&t-q.imp>.15)detach(q,1);}
  Qt.setFromAxisAngle(AX,q.th);r.quaternion.copy(q.q0).premultiply(Qt);if(!q.boss)r.position.y=q.y0+.1*q.bs*sin(q.th);
  const sqz=q.imp>=0&&t-q.imp<.066?.9:1;r.scale.set(q.bs,q.bs*sqz,q.bs);
  if(q.parts)for(const p of q.parts){p.v.y-=14*dt;p.g.position.addScaledVector(p.v,dt);p.g.rotateOnWorldAxis(p.ax,p.w*dt);if(p.g.position.y<.08){p.g.position.y=.08;if(p.v.y<0){p.v.y*=-.3;p.v.x*=.6;p.v.z*=.6;p.w*=.6;}}}
  return q.ex?t>=.45:q.boss?q.imp>=0&&t-q.imp>.4:t>=1.2;}
const atK=(e,rate)=>min(1,rate*.95/atSum(atP(e))),hitT=e=>{const P=atP(e);return (P[0]+P[1]+P[2])*(e.atkK||1);},atkEnd=e=>atSum(atP(e))*(e.atkK||1);
return {pose,die,dying,shot,healFx,land,shock,crown,fx:dt=>updRings(dt),tel:e=>TEL[e.type]||0,atkK:atK,hitT,atkEnd,riftMat};})();
