/* 게임용 복셀 모델: 무기(단계 = 도면 등급) · 적(웨이브 따라 1~3단계) · 보스(4·5단계) · 포탑 · 소환수 · 공성 병기
   모양은 dotgrow 시안 코드(vox_base.js)를 그대로 쓰고, 여기선 캐싱 · 재료 색 바꾸기 · 새 모델만 */
window.VX=(function(){'use strict';
const B=VXB,{lerp,clamp}=B;
const CRES=[0,28,32,40,48,56];// 사람 키 칸 수 (캐릭터 시안 v2)
/* ---------- 새 모델: 기획서엔 있는데 시안엔 없던 것 ---------- */
function catapult(P){const t=P.t;// 투석기: 나무 틀 + 바퀴 + 팔 + 바구니
  for(const s of [-1,1]){P.box(-.9,.35,s*.42,.9,.5,s*.55,'wood');P.seg(-.5,.5,s*.48,0,1.5,s*.48,.07,'wood');P.seg(.5,.5,s*.48,0,1.5,s*.48,.07,'wood');
    for(const x of [-.65,.65])P.float({limb:'cw'+(s<0?0:1)+(x<0?0:1),at:[x,.32,s*.62]},()=>{P.cyl('z',x,.32,0,.32,s*.56,s*.68,'wood');if(t>=2)P.cyl('z',x,.32,0,.33,s*.56,s*.68,'iron',null,.27);P.cyl('z',x,.32,0,.06,s*.5,s*.72,'iron');P.box(x-.03,.06,s*.66,x+.03,.58,s*.69,'iron');});}
  P.box(-.9,.42,-.42,-.75,.5,.42,'wood');P.box(.75,.42,-.42,.9,.5,.42,'wood');P.cyl('z',0,1.45,0,.07,-.5,.5,'iron');
  /* 움직이는 부분 (eanim.js): 앞 = +x. 던지는 팔(축 0,1.45) · 바구니 돌 · 뒤쪽 감개(톱니 감기) · 바퀴 4개 */
  P.float({limb:'cArm',at:[0,1.45,0]},()=>{P.seg(.75,1.6,0,-.95,1.05,0,.08,'wood');P.box(-1.15,1.05,-.2,-.8,1.15,.2,'wood');P.box(-1.15,1.1,-.2,-1.1,1.3,.2,'wood');P.box(-.85,1.1,-.2,-.8,1.3,.2,'wood');});
  P.float({limb:'cRock',at:[-.98,1.22,0],par:'cArm'},()=>P.ell(-.98,1.22,0,.13,.12,.13,'stone'));
  P.float({limb:'cWinch',at:[-.62,.66,0]},()=>{P.cyl('z',-.62,.66,0,.09,-.4,.4,'wood');for(const s of [-1,1]){P.box(-.64,.48,s*.41-.02,-.6,.84,s*.41+.02,'iron');P.box(-.8,.64,s*.41-.02,-.44,.68,s*.41+.02,'iron');}});
  if(t>=2)P.box(.5,.5,-.3,.9,.9,.3,'stone');
  if(t>=3){P.box(-.9,.5,-.56,.9,.54,-.52,'iron');P.box(-.9,.5,.52,.9,.54,.56,'iron');P.seg(-.85,.5,.5,-.85,2.2,.5,.02,'wood');P.box(-.83,1.9,.49,-.43,2.15,.51,'red');}}
function tower(P){const t=P.t,H=6.2;// 공성탑: 바퀴 달린 나무 탑 + 위 다리
  P.fill(-.9,0,-.9,.9,H,.9,(x,y,z)=>{const e=Math.abs(x)>.82||Math.abs(z)>.82;if(!e&&y>.3&&Math.abs(y%1.55)>.1)return null;const ver=Math.abs(Math.abs(x)-.85)<.08&&Math.abs(Math.abs(z)-.85)<.08;
    return ver?['wood',null,6]:['plank',null,8+Math.round(Math.sin(y*20+x*3)*2)];});
  for(const sx of [-1,1])for(const sz of [-1,1])P.float({limb:'tw'+(sx<0?0:1)+(sz<0?0:1),at:[sx*.96,.38,sz*.65]},()=>P.cyl('x',sx*.95,.38,sz*.65,.38,sx*.9,sx*1.02,'wood'));// 바퀴 = 굴러감 (eanim.js)
  if(t>=2){P.fill(-.92,0,.82,.92,H,.95,(x,y)=>Math.abs((y*4)%1-.5)<.12?['iron',null,7]:null);}
  P.box(-.95,H,-.95,.95,H+.1,.95,'wood');for(let i=0;i<5;i++)P.box(-.95+i*.45,H+.1,-.95,-.75+i*.45,H+.5,-.8,'plank');
  P.float({spin:'z',spd:0,at:[0,H,1],part:'bridge'},()=>{P.box(-.6,H,.95,.6,H+1.3,1.05,'plank');for(const x of [-.42,.42])P.box(x-.04,H,1.04,x+.04,H+1.3,1.08,'iron');});/* 다리: 접힌 채 서 있다가 성벽에 붙으면 내려옴 */if(t>=3){P.box(-.6,H-1.6,.96,.6,H-.8,.99,'red');P.box(-.1,H-1.4,.99,.1,H-1.0,1.0,'gold');}}
function ladderProp(P){for(const s of [-1,1])P.box(s*.22,0,-.03,s*.28,3.2,.03,'wood');for(let y=.25;y<3.2;y+=.3)P.box(-.22,y,-.025,.22,y+.05,.025,'wood');}
/* 사다리병: 어깨에 멘 사다리(등 뒤 z<−0.15의 나무·쇠)를 따로 떼어 'cargo' 층으로 → 세우기 동작에서 들어 올렸다가 손에서 놓음 (eanim.js) */
function ladderMan(P){B.ladder(P);const c=P.c,M=P.layers[0].M,MN=B.MATS,cg=new Map();
  for(const [k,v] of M){const z=(Math.floor(k/1048576)-512+.5)*c,m=MN[(v&255)-1];if(z<-.15&&(m==='wood'||m==='iron'||m==='steel'))cg.set(k,v);}for(const k of cg.keys())M.delete(k);
  P.layers.push({M:cg,anim:{limb:'cargo',at:[0,P.rig.tt+.12,-.2]}});}
function golem(P){const t=P.t;// 소환진 골렘
  P.box(-.32,0,-.18,-.08,.5,.18,'stone');P.box(.08,0,-.18,.32,.5,.18,'stone');P.box(-.42,.5,-.28,.42,1.25,.28,'stone');P.box(-.2,1.25,-.2,.2,1.55,.2,'stone');
  for(const s of [-1,1]){P.box(s*.42,.45,-.16,s*.68,1.2,.16,'stone');P.box(s*.44,.3,-.2,s*.7,.5,.2,'stone');}
  P.box(-.12,1.36,.19,-.04,1.42,.21,'arcane');P.box(.04,1.36,.19,.12,1.42,.21,'arcane');P.box(-.08,.75,.27,.08,.95,.29,'arcane');if(t>=2)P.glow(0,.85,.32,'arcane',.3);}
function treant(P){// 세계수 소환수
  P.cyl('y',0,0,0,.16,0,1.1,'bark');for(const s of [-1,1]){P.seg(0,.9,0,s*.45,1.25,0,.06,'bark');P.seg(0,.15,0,s*.25,0,.1,.06,'bark');}
  P.ell(0,1.35,0,.42,.35,.42,'leaf');P.ell(.2,1.55,.1,.22,.2,.22,'leaf2');P.box(-.1,.9,.15,-.04,.96,.17,'life');P.box(.04,.9,.15,.1,.96,.17,'life');P.glow(0,.93,.2,'life',.25);}
function cannonT(P){const t=P.t;// 대포 포탑: 나무 포가 + 청동 포신
  P.box(-.4,0,-.35,.4,.25,.35,'wood');for(const s of [-1,1]){P.box(-.3,.25,s*.2,.25,.55,s*.28,'wood');P.cyl('z',-.25,.18,0,.18,s*.36,s*.42,'wood');P.cyl('z',.25,.18,0,.18,s*.36,s*.42,'wood');}
  P.float({spin:'x',spd:0,at:[0,.55,0],part:'bar'},()=>{P.cyl('x',0,.55,0,.13,-.35,.15,'brass');P.cyl('x',0,.55,0,.1,.15,.75,'brass');P.cyl('x',0,.55,0,.12,.7,.78,'brass');P.cyl('x',0,.55,0,.06,.74,.79,'dark');
  if(t>=2){P.cyl('x',0,.55,0,.135,.1,.14,'gold');P.cyl('x',0,.55,0,.12,.45,.48,'gold');}P.ell(-.4,.55,0,.08,.08,.08,'brass');});}// 포신 = 반동 부품(part bar)
function barrierT(P){P.box(-.4,0,-.4,.4,.2,.4,'stone');P.fill(-.22,.2,-.22,.22,1.6,.22,(x,y,z)=>{const r=.22-(y-.2)*.08;return Math.max(Math.abs(x),Math.abs(z))<r?['stone',null,8+(Math.abs(x)>Math.abs(z)?2:-1)]:null;});
  for(const y of [.5,.9,1.3])P.box(-.2,y,.18-.08*(y-.2),.2,y+.06,.2,'rune');P.float({bob:.05,spd:2.51,part:'gem'},()=>{P.fill(-.14,1.7,-.14,.14,2.1,.14,B.facet(0,1.9,0,.13,.2,'gemB'));});P.glow(0,1.9,0,'rune',.9);}
function summonT(P){P.cyl('y',0,0,0,.75,0,.12,'stone',null,.55);P.cyl('y',0,0,0,.52,0,.06,'violet');for(let i=0;i<6;i++){const a=i*Math.PI/3;P.box(Math.cos(a)*.65-.07,.1,Math.sin(a)*.65-.07,Math.cos(a)*.65+.07,.5,Math.sin(a)*.65+.07,'stone');P.ell(Math.cos(a)*.65,.55,Math.sin(a)*.65,.05,.05,.05,'arcane');}
  P.float({spin:'y',spd:.105,at:[0,0,0],part:'ring'},()=>{P.cyl('y',0,0,0,.45,.08,.1,'arcane',null,.4);});P.glow(0,.3,0,'arcane',1.1);}
function railT(P){// 마도포 (마법화기 — 미래 기술 허용)
  P.box(-.45,0,-.45,.45,.3,.45,'onyx');P.cyl('y',0,0,0,.3,.3,.55,'onyx');P.box(-.35,.55,-.18,.35,.85,.18,'onyx');P.box(-.36,.62,-.19,.36,.66,.19,'gold');
  P.float({spin:'x',spd:0,at:[0,.72,0],part:'bar'},()=>{P.cyl('x',0,.72,0,.06,.35,1.25,'onyx');for(const x of [.5,.7,.9,1.1])P.cyl('x',0,.72,0,.11,x,x+.05,'alloy',null,.07);P.cyl('x',0,.72,0,.025,.35,1.27,'rune');P.glow(1.28,.72,0,'rune',.4);});P.box(-.3,.85,-.02,.3,.88,.02,'rune');}
/* ---------- 방어시설 확장 모델 (포신 = +x) ---------- */
function mgT(P){P.box(-.42,0,-.42,.42,.18,.42,'olive');for(const s of [-1,1])P.box(-.35,.18,s*.3,.35,.42,s*.4,'olive');// 모래주머니 벽
  P.cyl('y',0,0,0,.08,.18,.55,'gun');P.float({spin:'x',spd:0,at:[0,.6,0],part:'bar'},()=>{P.box(-.22,.5,-.1,.18,.7,.1,'gun');P.cyl('x',0,.6,0,.05,.15,.85,'gun');P.cyl('x',0,.6,0,.07,.15,.45,'dark',null,.06);P.box(-.05,.48,-.14,.06,.54,-.1,'brass');P.box(-.3,.62,-.03,-.22,.7,.03,'gun');});}
function mortarT(P){P.box(-.4,0,-.4,.4,.1,.4,'olive');P.cyl('y',0,0,0,.28,.1,.18,'gun');P.float({spin:'x',spd:0,at:[-.1,.18,0],part:'bar'},()=>P.fill(-.1,.18,-.1,.7,1.1,.1,(x,y,z)=>{const u=(x+.1)*.8+(y-.18)*.6,px=x-(-.1+u*.62),py=y-(.18+u*.74);return u>0&&u<1.05&&Math.hypot(px*.76-py*.64,z)<.1?['gun',null,u>1?3:1]:null;}));
  for(const s of [-1,1])P.path([[.05,.18,s*.25],[.25,.5,s*.05]],.025,'iron');P.box(-.35,.1,.25,-.15,.3,.38,'brass');}
function sentryT(P){P.cyl('y',0,0,0,.4,0,.15,'steel');P.cyl('y',0,0,0,.18,.15,.45,'gun');P.float({spin:'x',spd:0,at:[0,.64,0],part:'bar'},()=>{P.box(-.28,.45,-.22,.3,.82,.22,'steel');P.box(-.29,.5,-.23,.31,.54,.23,'dark');
  P.box(.12,.62,-.2,.3,.74,-.12,'tritium');for(const z of [-.08,.08])P.cyl('x',0,.64,z,.045,.3,1,'gun');P.cyl('x',0,.64,0,.11,.8,.86,'dark');P.box(-.2,.82,-.04,.1,.88,.04,'dark');P.glow(.2,.68,-.16,'tritium',.15);});}
function batteryT(P){P.box(-.5,0,-.5,.5,.25,.5,'olive');P.box(-.45,.25,-.42,.4,.6,.42,'olive');P.box(-.46,.6,-.43,.41,.66,.43,'gun');
  P.float({spin:'x',spd:0,at:[0,.48,0],part:'bar'},()=>{P.cyl('x',0,.48,0,.17,.2,1.35,'gun');P.cyl('x',0,.48,0,.21,.2,.55,'olive');P.cyl('x',0,.48,0,.2,1.25,1.4,'dark');P.cyl('x',0,.48,0,.08,1.38,1.41,'onyx');for(const x of [.7,1])P.cyl('x',0,.48,0,.185,x,x+.04,'gun');});}
function firetowerT(P){P.fill(-.3,0,-.3,.3,1.3,.3,(x,y,z)=>{const r=.3-y*.1;return Math.max(Math.abs(x),Math.abs(z))<r?['stone',null,8+((Math.floor(y*8)+Math.floor((x+z)*6))&1?1:-1)]:null;});
  P.box(-.24,1.3,-.24,.24,1.38,.24,'iron');for(const [x,z] of [[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]])P.box(x-.04,1.38,z-.04,x+.04,1.55,z+.04,'iron');P.cyl('y',0,0,0,.14,1.38,1.46,'mana');
  P.float({bob:.012,spd:31.4,part:'flame'},()=>{P.ell(0,1.62,0,.13,.17,.13,'fire');P.ell(0,1.7,0,.07,.1,.07,'holy');});P.glow(0,1.65,0,'fire',1.2);}
function frostT(P){P.cyl('y',0,0,0,.4,0,.14,'stone',null,.32);for(let i=0;i<5;i++){const a=i*1.256,r=i?.2:0,h=i?.55:1.05;P.fill(-.5,.1,-.5,.5,1.3,.5,(x,y,z)=>{const dx=x-Math.cos(a)*r,dz=z-Math.sin(a)*r,k=1-(y-.14)/h;return k>0&&Math.hypot(dx,dz)<.11*k+.02?['ice',null,y>.14+h*.7?3:2]:null;});}
  P.float({spin:'y',spd:-.175,at:[0,0,0],part:'orb'},()=>{for(let i=0;i<3;i++){const a=i*2.094;P.ell(Math.cos(a)*.42,.9,Math.sin(a)*.42,.035,.035,.035,'ice');}});P.glow(0,.7,0,'ice',.9);}
function spireT(P){P.cyl('y',0,0,0,.36,0,.16,'stone');P.fill(-.2,.16,-.2,.2,1.9,.2,(x,y,z)=>{const r=.16-(y-.16)*.06;return Math.hypot(x,z)<r?['onyx',null,(Math.floor(y*10)&1)?8:9]:null;});
  for(const y of [.6,1.1,1.5])P.cyl('y',0,0,0,.15-(y-.16)*.06+.02,y,y+.05,'rune');P.float({bob:.05,spd:2.51,part:'gem'},()=>{P.fill(-.14,2,-.14,.14,2.45,.14,B.facet(0,2.22,0,.12,.22,'gemB'));});P.glow(0,2.2,0,'rune',1.1);}
function meteorT(P){P.cyl('y',0,0,0,.72,0,.12,'onyx',null,.5);P.cyl('y',0,0,0,.5,0,.05,'violet');for(let i=0;i<4;i++){const a=i*Math.PI/2+.785;P.box(Math.cos(a)*.55-.08,.1,Math.sin(a)*.55-.08,Math.cos(a)*.55+.08,.75,Math.sin(a)*.55+.08,'onyx');P.ell(Math.cos(a)*.55,.8,Math.sin(a)*.55,.06,.06,.06,'holy');}
  P.float({spin:'y',spd:.105,at:[0,0,0],part:'gem'},()=>{P.fill(-.2,.6,-.2,.2,1.2,.2,B.facet(0,.9,0,.17,.28,'holy'));P.cyl('y',0,0,0,.38,.88,.9,'gold',null,.36);});P.glow(0,.9,0,'holy',1.3);}
function saplingT(P){P.cyl('y',0,0,0,.42,0,.12,'stone',null,.3);P.cyl('y',0,0,0,.34,.12,.2,'bark');P.fill(-.12,.2,-.12,.12,1.15,.12,(x,y,z)=>Math.hypot(x+Math.sin(y*5)*.03,z)<.08-(y-.2)*.025?['bark',null,1]:null);
  for(const [x,y,z,r] of [[0,1.25,0,.36],[.22,1.05,.08,.24],[-.2,1.1,-.1,.24],[.05,1.45,.12,.2]])P.ell(x,y,z,r,r*.8,r,'leaf2');for(const [x,y,z] of [[.15,1.3,.25],[-.25,1.2,.15],[.1,1.55,-.2]])P.ell(x,y,z,.04,.04,.04,'life');P.glow(0,1.3,0,'life',.9);}
function watchT(P){for(const [x,z] of [[-.35,-.35],[.35,-.35],[-.35,.35],[.35,.35]])P.box(x-.05,0,z-.05,x+.05,1.5,z+.05,'wood');for(const y of [.5,1])P.box(-.38,y,-.02,.38,y+.05,.02,'plank');
  P.box(-.48,1.5,-.48,.48,1.58,.48,'plank');for(const [a,b,c,d] of [[-.48,-.48,.48,-.42],[-.48,.42,.48,.48],[-.48,-.48,-.42,.48],[.42,-.48,.48,.48]])P.box(a,1.58,b,c,1.8,d,'wood');
  P.fill(-.55,1.95,-.55,.55,2.3,.55,(x,y,z)=>{const r=.55-(y-1.95)*1.5;return Math.max(Math.abs(x),Math.abs(z))<r&&Math.max(Math.abs(x),Math.abs(z))>r-.08?['red',null,1]:null;});for(const [x,z] of [[-.4,-.4],[.4,.4]])P.box(x-.03,1.8,z-.03,x+.03,1.98,z+.03,'wood');
  P.float({spin:'x',spd:0,at:[.4,2,.4],part:'flag'},()=>{P.box(.38,1.98,.38,.42,2.5,.42,'wood');P.box(.42,2.3,.39,.72,2.48,.41,'red');});}// 깃발 = 망루 대기 동작
function skyT(P){P.box(-.5,0,-.5,.5,.3,.5,'onyx');P.box(-.5,.3,-.5,.5,.34,.5,'gold');P.cyl('y',0,0,0,.3,.34,.7,'alloy');for(let i=0;i<4;i++){const a=i*Math.PI/2;P.path([[Math.cos(a)*.45,.34,Math.sin(a)*.45],[Math.cos(a)*.2,1.3,Math.sin(a)*.2]],.04,'onyx');}
  P.cyl('y',0,0,0,.12,.7,1.45,'onyx');for(const y of [.9,1.1,1.3])P.cyl('y',0,0,0,.2,y,y+.04,'alloy');P.float({bob:.05,spd:3.14,part:'gem'},()=>{P.fill(-.16,1.5,-.16,.16,1.9,.16,B.facet(0,1.7,0,.14,.2,'tritium'));});P.glow(0,1.7,0,'tritium',1.3);}
function chest(P){const t=P.t;P.box(-.3,0,-.2,.3,.3,.2,t>=4?'red':'wood');P.box(-.31,.3,-.21,.31,.38,.21,t>=4?'gold':'iron');
  P.box(-.05,.24,.2,.05,.36,.22,'gold');for(const x of [-.25,.25])P.box(x-.02,0,-.21,x+.02,.38,.21,t>=4?'gold':'iron');
  // 뚜껑은 뒤쪽 경첩에 매단 따로 층 (o.limbs.lid): 닫혀 있으면 모양은 그대로, 열 때 상자 박자(C2)로 돎
  P.float({limb:'lid',at:[0,.38,-.21]},()=>{P.box(-.3,.38,-.2,.3,.46,.2,t>=4?'red':'wood');for(const x of [-.25,.25])P.box(x-.02,.38,-.21,x+.02,.46,.21,t>=4?'gold':'iron');});}
/* ---------- 목록 ---------- */
const WMOD={pistol:[B.pistol,.3],smg:[B.smg,.56],ar:[B.rifle,.91],lmg:[B.lmg,1.16],rotary:[B.rotary,1.3],ragnarok:[B.ragnarok,1.15],
 wand:[B.wand,.35],staff:[B.staff,1.42],estaff:[B.estaff,1.55],scepter:[B.scepter,1.6],worldtree:[B.worldtree,1.75],starwand:[B.starwand,.4]};
const CHARS={adventurer:B.adventurer,knight:B.knight,priest:B.priest,archer:B.archer,mage:B.mage,dwarf:B.dwarf,ladder:ladderMan,paladin:B.paladin,warrior:B.warrior,heroMage:B.heroMage,saint:B.saint,rogue:B.rogue,hero:B.heroM};
const PROPS={catapult:[catapult,[0,.11,.075,.055]],tower:[tower,[0,.16,.11,.08]],ladder:[ladderProp,[0,.06,.05,.04]],golem:[golem,[0,.07,.05,.04]],treant:[treant,[0,.07,.05,.04]],
 cannon:[cannonT,[0,.06,.04,.03,.025,.02]],barrier:[barrierT,[0,.06,.04,.03,.025,.02]],summon:[summonT,[0,.06,.045,.035,.03,.025]],rail:[railT,[0,.05,.035,.025,.02,.016]],mg:[mgT,[0,.06,.045,.035,.03,.025]],mortar:[mortarT,[0,.06,.045,.035,.03,.025]],sentry:[sentryT,[0,.06,.045,.035,.03,.025]],battery:[batteryT,[0,.06,.045,.035,.03,.025]],firetower:[firetowerT,[0,.06,.045,.035,.03,.025]],frost:[frostT,[0,.06,.045,.035,.03,.025]],spire:[spireT,[0,.06,.045,.035,.03,.025]],meteor:[meteorT,[0,.06,.045,.035,.03,.025]],sapling:[saplingT,[0,.06,.045,.035,.03,.025]],watch:[watchT,[0,.06,.045,.035,.03,.025]],sky:[skyT,[0,.06,.045,.035,.03,.025]],chest:[chest,[0,.05,.04,.03,.025,.02]]};
/* ---------- 원형(지오메트리)을 한 번만 굽고 여러 개 꺼내 씀 ---------- */
const CACHE=new Map(),emMats=new Map();
/* 팔다리 분리: 관절 층 {limb, at}. 다리 = 엉덩이 아래 몸통 폭 안, 팔 = 빈손 쪽 어깨 바깥 */
function rigSplit(P,c){const R=P.rig,base=P.layers[0],L={};const lay=(n,at,par)=>L[n]||(L[n]=(P.layers.push({M:new Map(),anim:{limb:n,at,par}}),P.layers[P.layers.length-1]));const kn=R.hip*.52,el=R.tt-.31,jt=1;// 무릎·팔꿈치: 모든 등급
  const TS=[0,R.hip,0];lay('torso',TS);// 상체(엉덩이 위 · 머리 포함): 움찔·숙임·호흡을 다리와 따로 (eanim.js). 팔은 상체에 달림
  for(const [k,v] of [...base.M]){const x=(k%1024-512+.5)*c,y=(Math.floor(k/1024)%1024-512+.5)*c,z=(Math.floor(k/1048576)-512+.5)*c;let n=null,at=null;
    const sd=x<0?-1:1,S=x<0?'R':'L';let par=null;
    if(!R.noLegs&&y<R.hip-.03&&Math.abs(x)<.24*R.w&&Math.abs(z)<.2){const hp=[sd*.1*R.w,R.hip,0];lay('leg'+S,hp);if(jt&&!R.robe&&y<kn){n='shin'+S;at=[sd*.1*R.w,kn,0];par='leg'+S;}else{n='leg'+S;at=hp;}}
    else if(!R.noArms&&(x<0?(y>R.tt-.85&&Math.abs(z)<.8&&x<-.2*R.w):(R.freeL&&y>R.tt-.75&&y<R.tt+.02&&Math.abs(z)<.2&&x>.19*R.w))){const sh=[sd*(.2*R.w+.05),R.tt-.06,0];lay('arm'+S,sh,'torso');if(jt&&(y<el||Math.abs(z)>.1)){n='fore'+S;at=[sd*(.2*R.w+.05),el,0];par='arm'+S;}else{n='arm'+S;at=sh;}}
    else if(y>=R.hip-.03){n='torso';at=TS;}
    if(n){lay(n,at,par).M.set(k,v);base.M.delete(k);}}}
function proto(key,t,c,fn,RM){let pr=CACHE.get(key);if(pr)return pr;const t0=performance.now(),P=B.Painter(t,c,RM);fn(P);if(P.rig)rigSplit(P,c);const L=[];let tris=0,vox=0,cells=[];
  for(const l of P.layers){const r=B.mesh(l.M,t,c);if(!r)continue;tris+=r.tris;vox+=r.vox;const c0=cells.length;cells=cells.concat(r.cells);L.push({anim:l.anim,geo:r.geo,egeo:r.egeo,lay:l,c0,c1:cells.length});}// c0~c1 = 이 층의 복셀 (사망 터짐을 층 위치에서)
  pr={key,L,G:P.G,O:P.O,aura:P.aura,t,c,tris,vox,cells,ms:Math.round(performance.now()-t0)};
  if(L.some(l=>l.egeo)){const m=new THREE.MeshBasicMaterial({vertexColors:true});emMats.set(key,m);pr.emat=m;}CACHE.set(key,pr);return pr;}
function inst(pr){const root=new THREE.Group(),g=new THREE.Group();root.add(g);const o={root,g,pr,spins:[],bobs:[],glows:[],orbs:[],meshes:[],t:pr.t};const host=new Map();
  for(const l of pr.L){let h=g;if(l.anim){const pv=new THREE.Group(),inner=new THREE.Group();pv.add(inner);g.add(pv);
      if(l.anim.part)(o.parts||(o.parts={}))[l.anim.part]=pv;
      if(l.anim.limb){const a=l.anim.at;pv.position.set(a[0],a[1],a[2]);inner.position.set(-a[0],-a[1],-a[2]);(o.limbs=o.limbs||{})[l.anim.limb]=pv;(o.limbIn=o.limbIn||{})[l.anim.limb]=inner;if(l.anim.par&&o.limbIn[l.anim.par])o.limbIn[l.anim.par].add(pv);}
      else if(l.anim.spin){const a=l.anim.at;pv.position.set(a[0],a[1],a[2]);inner.position.set(-a[0],-a[1],-a[2]);o.spins.push({g:pv,ax:l.anim.spin,spd:l.anim.spd});}else o.bobs.push({g:pv,amp:l.anim.bob,spd:l.anim.spd,ph:o.bobs.length*1.7});h=inner;}
    host.set(l.lay,h);if(l.geo){const m=new THREE.Mesh(l.geo,B.mtl);h.add(m);o.meshes.push(m);}if(l.egeo){const m=new THREE.Mesh(l.egeo,pr.emat);h.add(m);o.meshes.push(m);}}
  for(const q of pr.G){if(q.s<.001)continue;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:B.gtex,color:B.emCol(q.m),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.75}));
    s.position.set(q.x,q.y,q.z);s.scale.setScalar(q.s);(host.get(q.L)||g).add(s);o.glows.push(s);}
  for(const ob of pr.O){const og=new THREE.Group();og.position.set(ob.cx,ob.cy,ob.cz);og.rotation.x=ob.tilt;const mm=new THREE.MeshBasicMaterial({color:B.emCol(ob.m)});
    for(let i=0;i<ob.n;i++){const a=i/ob.n*Math.PI*2,cb=new THREE.Mesh(B.cubeG,mm);cb.scale.setScalar(Math.max(ob.s,pr.c));cb.position.set(Math.cos(a)*ob.r,Math.sin(i*2.4)*ob.r*.15,Math.sin(a)*ob.r);og.add(cb);}g.add(og);o.orbs.push(og);}
  return o;}
// o.tm·ampK·glowK: 손에 든 마법 무기만 feel.js 가 넣음 (쏠수록 빨리 돌고 크게 뜸, 빛 = 마나) · s.ang: 회전포 총열 각도
function tick(o,time){if(o.tm!=null)time=o.tm;const k=o.ampK==null?1:o.ampK;if(o.att)for(const a of o.att){a.tm=o.tm;a.ampK=o.ampK;a.glowK=o.glowK;tick(a,time);}for(const b of o.bobs)b.g.position.y=Math.sin(time*b.spd+b.ph)*b.amp*k;for(const s of o.spins)s.g.rotation[s.ax]=s.ang!=null?s.ang:time*s.spd;for(const ob of o.orbs)ob.rotation.y=time*1.2;
  if(o.t>=5)for(const s of o.glows)s.material.opacity=o.glowK!=null?o.glowK:.55+.3*Math.sin(time*4.2);}
function free(o){if(!o)return;if(o.att){for(const a of o.att)free(a);o.att=null;}o.root.parent&&o.root.parent.remove(o.root);for(const s of o.glows)s.material.dispose();}
/* ---------- 무기: 넣은 재료로 색만 바꿈 (기획서 4장) ---------- */
function remapFor(id,mats){if(!mats)return null;const RM={},body=mats['#'],bar=mats.B,rune=mats.R,core=mats.C;const MAG=WMOD[id]&&['wand','staff','estaff','scepter','worldtree','starwand'].includes(id);
  const bodyM={oak:'walnut',starw:'onyx',wood:'wood',stone:'stone',iron:'iron',steel:'steel',copper:'brass',wtree:'leaf2',alloy:'alloy',titan:'silver',tung:'onyx'}[body];
  if(bodyM){if(MAG){RM.wood=bodyM==='leaf2'?'bark':bodyM;}else{RM.poly=bodyM;}}
  if(bar==='steel')RM.iron='steel';if(bar==='alloy')RM.iron='alloy';if(bar==='tung')RM.iron='onyx';
  if(rune){const g={mana:'amethyst',rune:'gemB',wtree:'emerald',starw:'arcane',alloy:'arcane',star:'holy'}[rune];if(g){RM.gemB=g;}}
  if(core==='mana'&&!MAG)RM.gemB='amethyst';return Object.keys(RM).length?RM:null;}
function weapon(id,t,mats){const w=WMOD[id];const RM=remapFor(id,mats),key='w:'+id+':'+t+':'+JSON.stringify(RM||0);return inst(proto(key,t,w[1]/B.TIER[t].wres,w[0],RM));}
/* ---------- v2 부착물: u = 몸통 길이. 총구는 +x, 마법 헤드는 +y 로 만들고 원점 = 몸통 끝 ---------- */

const ATT={
 barrel:[(P,u)=>{P.cyl('x',0,0,0,u*.045,-u*.02,u*.12,'gun');P.cyl('x',0,0,0,u*.06,u*.1,u*.13,'dark');},.13,'gun'],
 shotgun:[(P,u)=>{for(const z of [-1,1])P.cyl('x',0,0,z*u*.05,u*.045,-u*.02,u*.17,'blued');P.box(u*.02,-u*.11,-u*.05,u*.12,-u*.05,u*.05,'walnut');P.cyl('x',0,0,0,u*.1,u*.15,u*.17,'iron',null,u*.06);},.17,'gun'],
 sniper:[(P,u)=>{P.cyl('x',0,0,0,u*.035,-u*.02,u*.42,'blued');P.box(u*.38,-u*.05,-u*.05,u*.45,u*.05,u*.05,'dark');
   P.cyl('x',0,u*.15,0,u*.05,-u*.45,-u*.15,'dark');P.cyl('x',0,u*.15,0,u*.065,-u*.18,-u*.14,'gun');P.cyl('x',0,u*.15,0,u*.065,-u*.47,-u*.43,'gun');
   for(const x of [-.38,-.24])P.box(u*x,u*.03,-u*.02,u*(x+.04),u*.1,u*.02,'gun');P.glow(-u*.14,u*.15,0,'gemB',u*.05);},.45,'gun'],
 grenade:[(P,u)=>{P.cyl('x',0,0,0,u*.04,-u*.02,u*.1,'gun');P.cyl('x',0,-u*.13,0,u*.075,-u*.32,u*.08,'olive');P.cyl('x',0,-u*.13,0,u*.08,u*.05,u*.09,'dark');
   P.box(-u*.2,-u*.07,-u*.02,-u*.14,-u*.04,u*.02,'gun');},.1,'gun'],
 proj:[(P,u)=>{P.cyl('y',0,0,0,u*.05,-u*.02,u*.04,'gold');for(let i=0;i<3;i++){const a=i*2.094;P.seg(0,u*.03,0,Math.cos(a)*u*.07,u*.14,Math.sin(a)*u*.07,u*.015,'gold');}
   P.float({bob:u*.012,spd:2.4},()=>{P.ell(0,u*.13,0,u*.06,u*.06,u*.06,'arcane');});P.glow(0,u*.13,0,'arcane',u*.12);},.17,'magic'],
 beam:[(P,u)=>{P.cyl('y',0,0,0,u*.05,-u*.02,u*.04,'silver');P.float({bob:u*.01,spd:3},()=>{P.fill(-u*.05,u*.05,-u*.05,u*.05,u*.26,u*.05,B.facet(0,u*.155,0,u*.045,u*.1,'gemB'));});
   P.glow(0,u*.16,0,'holy',u*.1);},.26,'magic'],
 field:[(P,u)=>{P.cyl('y',0,0,0,u*.04,-u*.02,u*.05,'gold');P.float({spin:'y',spd:1.4,at:[0,0,0]},()=>{P.cyl('y',0,0,0,u*.13,u*.07,u*.09,'gold',null,u*.1);
   for(let i=0;i<4;i++){const a=i*1.571;P.box(Math.cos(a)*u*.115-u*.02,u*.06,Math.sin(a)*u*.115-u*.02,Math.cos(a)*u*.115+u*.02,u*.1,Math.sin(a)*u*.115+u*.02,'life');}});
   P.ell(0,u*.08,0,u*.04,u*.04,u*.04,'life');P.glow(0,u*.08,0,'life',u*.12);},.1,'magic'],
 chain:[(P,u)=>{P.cyl('y',0,0,0,u*.04,-u*.02,u*.05,'silver');P.ell(0,u*.1,0,u*.035,u*.035,u*.035,'tritium');
   P.float({spin:'y',spd:3,at:[0,0,0]},()=>{for(let i=0;i<3;i++){const a=i*2.094;P.ell(Math.cos(a)*u*.09,u*.1+(i-1)*u*.02,Math.sin(a)*u*.09,u*.028,u*.028,u*.028,'tritium');}});
   P.glow(0,u*.1,0,'tritium',u*.12);},.14,'magic']};
const AMMO_M={ap:'silver',incend:'fire',explo:'gemR',shock:'gemB',fire:'fire',ice:'gemB',bolt:'amethyst',summonc:'life'};
function attOne(VM,key,fn,c,t,pos,rotZ){const o=inst(proto(key,t,c,fn));o.root.position.copy(pos);o.root.rotation.z=rotZ||0;VM.g.add(o.root);(VM.att=VM.att||[]).push(o);return o;}
function attach(VM,w){const pr=VM.pr,cl=pr.cells,c=pr.c,len=WMOD[w.id][1],magic=w.kind==='magic';let mx=-1e9;
  for(let i=0;i<cl.length;i+=6){const v=magic?cl[i+1]:cl[i];if(v>mx)mx=v;}let sa=0,sb=0,n=0;
  for(let i=0;i<cl.length;i+=6){const v=magic?cl[i+1]:cl[i];if(v>mx-c*2.5){sa+=magic?cl[i]:cl[i+1];sb+=cl[i+2];n++;}}
  const bore=magic?new THREE.Vector3(n?sa/n:0,mx+c*.5,n?sb/n:0):new THREE.Vector3(mx+c*.5,n?sa/n:0,n?sb/n:0),ax=magic?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0);
  const u=magic?Math.min(len,.9):len,t=w.t;let tip=bore.clone().addScaledVector(ax,c);
  if(w.muz&&ATT[w.muz]){const a=ATT[w.muz],rot=a[2]==='gun'?(magic?Math.PI/2:0):(magic?0:-Math.PI/2);attOne(VM,'a:'+w.muz+':'+t+':'+Math.round(u*1e3)+':'+Math.round(c*1e5),P=>a[0](P,u),c,t,bore,rot);tip=bore.clone().addScaledVector(ax,a[1]*u+c);}
  if(w.amm&&AMMO_M[w.amm]){const m=AMMO_M[w.amm];const at=bore.clone().addScaledVector(ax,magic?-u*.06:-u*.16);
    attOne(VM,'m:'+m+':'+t+':'+Math.round(u*1e3)+':'+Math.round(c*1e5),P=>{if(magic){P.ell(0,0,0,u*.045,u*.06,u*.045,m);P.glow(0,0,0,m,u*.06);}else{P.cyl('x',0,0,0,u*.048,-u*.02,u*.02,m,null,u*.03);}},c,t,at,0);}
  return {tip,bore};}
const isGunModel=id=>['pistol','smg','ar','lmg','rotary','ragnarok'].includes(id);
/* ===== 차원 틈새 변이체 (적팀) ===== */
function riftPost(P,kind){const t=P.t,c=P.c,M=P.layers[0].M,R=P.rig||{hip:.86,tt:1.42,w:1},MN=B.MATS,MI=B.MI,hy=R.tt+.06,ht=hy+.3;
  const dec=k=>[k%1024-512,Math.floor(k/1024)%1024-512,Math.floor(k/1048576)-512],K=(x,y,z)=>(x+512)+(y+512)*1024+(z+512)*1048576,W=i=>(i+.5)*c,ci=v=>Math.floor(v/c);
  const mat=v=>MN[(v&255)-1],rec=(k,v,m)=>M.set(k,(v&~255)|MI[m]),each=fn=>{for(const [k,v] of [...M]){const d=dec(k);fn(k,v,W(d[0]),W(d[1]),W(d[2]),mat(v));}};
  // 1) 살 · 눈
  each((k,v,x,y,z,m)=>{if(m==='skin')rec(k,v,t>=2&&((Math.floor(y/c*.5)+Math.floor(x/c*.5))%3===0)?'zskinD':'zskin');else if(m==='eye'&&x<0)rec(k,v,'riftc');});
  // 2) 현대 물건
  const top=(f)=>{let my=-9;each((k,v,x,y,z,m)=>{if(f(x,y,z,m))my=Math.max(my,y);});return my;};
  if(kind==='knight'){const hy0=top((x,y,z)=>Math.abs(x)<.08&&Math.abs(z)<.08),n=t>=3?6:4;
    for(let i=0;i<n;i++){const r=.12*(1-i/n)+.02,y=hy0+.02+i*.055;P.box(-r+.02,y,-r,r+.02,y+.055,r,i===Math.floor(n/2)?'coneW':'cone');}// 라바콘이 투구에 박힘(살짝 옆으로)
    if(t>=2)each((k,v,x,y,z,m)=>{if(x>.02&&y>R.hip&&y<R.tt+.02&&Math.abs(x)<.26*R.w&&(m==='steel'||m==='silver'||m==='iron'))rec(k,v,'hoodie');});// 몸 반쪽 후드티
    each((k,v,x,y,z,m)=>{if(x<-.15&&z>.12&&y>R.tt-.5&&(m==='steel'||m==='silver'))rec(k,v,Math.floor(y/c)%4===0?'copper':'iron');});}// 칼 → 녹슨 철근
  if(kind==='adv'){P.box(-.15,hy+.15,.12,.15,hy+.23,.15,'dark');for(const s of [-1,1])P.box(s*.045,hy+.16,.14,s*.11,hy+.22,.16,s<0?'riftc':'ivory');// 깨진 고글
    each((k,v,x,y,z,m)=>{if(m==='pants')rec(k,v,'hoodie');else if((m==='steel'||m==='silver'||m==='iron')&&x<-.15&&z>.12)rec(k,v,'iron');});// 트레이닝복 · 쇠파이프
    for(const s of [-1,1])P.box(s*.2*R.w,.2,-.02,s*.215*R.w,R.hip-.05,.02,'ivory');}
  if(kind==='mage'){P.box(-.1,hy+.02,.12,.1,hy+.14,.17,'dark');for(const s of [-1,1])P.cyl('z',s*.07,hy+.05,0,.035,.15,.21,'iron');// 방독면
    if(t>=2)each((k,v,x,y,z,m)=>{if(m==='violet'&&z>.06&&y>R.hip+.1&&y<R.tt-.04&&Math.abs(x)<.2)rec(k,v,Math.abs(y-(R.hip+R.tt)/2)<.03?'coneW':'hivis');});// 형광 조끼
    let sx=-.25,sy=-9,sz=.22;each((k,v,x,y,z,m)=>{if(x<-.12&&(m==='walnut'||m==='wood'||m==='bark')&&y>sy){sy=y;sx=x;sz=z;}});
    if(sy>0){P.box(sx-.02,sy,sz-.02,sx+.02,sy+.08,sz+.02,'dark');P.box(sx-.02,sy+.06,sz-.02,sx+.2,sy+.1,sz+.02,'dark');P.box(sx+.12,sy+.01,sz-.05,sx+.24,sy+.06,sz+.05,'coneW');}}// 지팡이 → 가로등
  // 3) 몸 조각 어긋남 (이음매는 시안)
  const B3=[[R.tt-.3,R.tt-.05,.06,0,1],[hy+.12,ht+.6,-.05,0,2],[R.hip+.05,R.hip+.25,-.05,.04,3],[.3,R.hip-.2,.05,0,4],[R.tt-.04,hy+.1,.08,0,5]];
  for(const [y0,y1,dx,dz,tm] of B3){if(t<tm)continue;const a=ci(y0),b=ci(y1),mx=Math.round(dx/c)||Math.sign(dx),mz=Math.round(dz/c),mv=[];
    for(const [k,v] of M){const d=dec(k);if(d[1]>=a&&d[1]<=b)mv.push([d,v]);}for(const [d] of mv)M.delete(K(d[0],d[1],d[2]));
    for(const [d,v] of mv){const e=d[1]===a&&MN[(v&255)-1]!=='eye';M.set(K(d[0]+mx,d[1],d[2]+mz),e?(v&~255)|MI.riftc:v);}}
  // 4) 뜯긴 칸 → 상처는 시안, 조각은 옆에 떠다님 (2등급부터, 3등급부터 두 군데)
  const BI=[[.22*R.w+.04,R.tt-.06,.02,.1,2,[.12,.1,0]],[-.21*R.w,R.hip+.12,.06,.09,3,[-.12,.02,.06]],[.06,hy+.26,.1,.07,5,[.06,.16,.04]]];
  for(const [bx,by,bz,r,tm,off] of BI){if(t<tm)continue;const fl=new Map(),o=off.map(v=>Math.round(v/c));
    each((k,v,x,y,z,m)=>{const q=Math.hypot(x-bx,y-by,z-bz);if(q<r){M.delete(k);if(t>=3){const d=dec(k);fl.set(K(d[0]+o[0],d[1]+o[1],d[2]+o[2]),v);}}else if(q<r+c*1.2)rec(k,v,'riftc');});
    if(fl.size)P.layers.push({M:fl,anim:{bob:.035,spd:1.3+tm*.2}});}}
const RK=n=>P=>{B[n](P);riftPost(P,n==='knight'?'knight':n==='adventurer'?'adv':'mage');};
/* 변이 군인: 차원문에 낀 현대 군인 — 얼굴 위쪽이 옆으로 한 번 어긋남. 1 상자 · 2 장비 · 3 둥근 모서리·조준경·수정 · 4 중장갑 엘리트 · 5 정예(완성형) */
function riftSoldier(P){const t=P.t,g=t>=5?1.2:t===4?1.06:1,hip=.78,tt=1.34,hy=tt+.06,cut=hy+.13,sh=t>=5?.06:.045,U='olive',V=t>=5?'gun':'cloth',T='cloth',K='dark',S='zskin',A='riftc',X='amethyst';
  const Q={box:(a,b,c,d,e,f,m,tn)=>P.box(a*g,b*g,c*g,d*g,e*g,f*g,m,tn),rbox:(a,b,c,d,e,f,r,m)=>P.rbox(a*g,b*g,c*g,d*g,e*g,f*g,r*g,m),ell:(a,b,c,x,y,z,m)=>P.ell(a*g,b*g,c*g,x*g,y*g,z*g,m),
    seg:(a,b,c,d,e,f,r,m)=>P.seg(a*g,b*g,c*g,d*g,e*g,f*g,r*g,m),cyl:(ax,x,y,z,r,a0,a1,m)=>P.cyl(ax,x*g,y*g,z*g,r*g,a0*g,a1*g,m)};
  const bx=(x0,y0,z0,x1,y1,z1,m,tn)=>t>=3?Q.rbox(Math.min(x0,x1),y0,z0,Math.max(x0,x1),y1,z1,Math.min(.03,Math.abs(x1-x0)/4,(y1-y0)/4),m):Q.box(x0,y0,z0,x1,y1,z1,m,tn);// 오른쪽(s=−1)은 x0>x1 → 둥근 상자는 순서를 맞춰야 안 비어짐 (3단계+ 오른다리·오른팔 사라지던 문제)
  P.rig={hip:hip*g,tt:tt*g,w:g,freeR:false,freeL:false,robe:false,noArms:1};
  // 다리 · 무릎 · 군화 (4+: 허벅지판 · 마디 정강이판 · 큰 군화)
  for(const s of [-1,1]){const lw=t>=4?.215:.195;bx(s*.025,.15,-.095,s*lw,hip,.095,U);bx(s*.02,0,-.11,s*(lw+.01),t>=4?.2:.16,t>=4?.18:.15,K);
    if(t>=2&&t<4)bx(s*.04,hip*.5-.06,.07,s*.175,hip*.5+.05,.11,V);
    if(t>=4){bx(s*.035,hip-.3,.08,s*.2,hip-.04,.13,V);for(const [y0,y1] of [[.22,.36],[.37,.47]])bx(s*.04,y0,.09,s*.2,y1,.135,V);Q.box(s*.05,hip*.5-.05,.12,s*.19,hip*.5+.06,.16,K);}
  }
  // 몸통: 군복 → 조끼 → 주머니 · 벨트 (4+: 각진 가슴판 + 가운데 홈 · 목 보호대)
  bx(-.19,hip-.04,-.11,.19,tt,.11,U);bx(-.215,hip+.1,-.135,.215,tt-.03,.135,V);Q.box(-.2,hip-.02,-.12,.2,hip+.05,.125,K);
  if(t>=2&&t<4){for(const x of [-.13,0,.13])Q.box(x-.05,hip+.13,.135,x+.05,hip+.27,.17,V,0);Q.box(-.06,tt-.16,.135,.06,tt-.06,.16,K);}
  if(t>=4){const pm=t>=5?V:'gun';Q.rbox(-.2,hip+.2,.12,-.012,tt-.06,.19,.03,pm);Q.rbox(.012,hip+.2,.12,.2,tt-.06,.19,.03,pm);Q.box(-.2,hip+.1,.12,.2,hip+.19,.165,K);
    Q.box(-.15,tt-.05,-.14,.15,tt+.06,.14,T);Q.box(-.15,tt-.05,-.14,.15,tt+.06,-.1,T);}
  if(t>=5){Q.box(-.012,hip+.2,.185,.012,tt-.06,.2,A);Q.box(-.06,tt-.3,.17,.06,tt-.18,.2,X);Q.box(-.035,tt-.28,.18,.035,tt-.2,.205,A);}// 가슴판 홈에 틈새 줄 하나
  // 어깨: 4 세 겹 각진 어깨판 · 5 넓은 판 + 위로 솟은 수정 가시
  if(t>=4)for(const s of [-1,1]){for(let i=0;i<3;i++){const y=tt+.04-i*.07,o=i*.02;bx(s*(.17+o),y-.08,-.15+o*.5,s*(.36-o),y,.15-o*.5,t>=5&&s>0?X:i===0?V:T);}
    if(t>=5&&s>0)for(const [dx,h,dz] of [[.22,.2,0],[.3,.14,-.06],[.28,.1,.07]])Q.box(dx-.026,tt+.04,dz-.026,dx+.026,tt+.04+h,dz+.026,X);}
  // 팔: 두 손으로 무기 (4+: 왼팔 아래쪽이 수정으로 변함)
  const hR=[-.12,tt-.36,.3],hL=[.05,tt-.31,.58];
  for(const [s,h] of [[-1,hR],[1,hL]]){const el=[s*.27,tt-.3,.04],sl=t>=4&&s>0?X:U;bx(s*.2,tt-.3,-.07,s*.3,tt,.07,U);Q.seg(el[0],el[1],el[2],h[0],h[1],h[2],t>=4?.06:.05,sl);bx(h[0]-.045,h[1]-.05,h[2]-.045,h[0]+.045,h[1]+.05,h[2]+.045,t>=4&&s>0?X:K);}
  // 무기: 1~3 소총 · 4 경기관총(상자 탄창·탄띠) · 5 회전포(총열 6개·수정 탄통)
  const gy=tt-.33,gx=-.08;
  if(t<=3){Q.box(gx-.03,gy-.03,-.1,gx+.03,gy+.06,.56,'gun');Q.box(gx-.025,gy-.17,.22,gx+.025,gy-.03,.3,K);Q.box(gx-.028,gy-.08,-.22,gx+.028,gy+.05,-.08,K);
    Q.box(gx-.015,gy+.0,.56,gx+.015,gy+.03,.74,K);if(t>=3){Q.box(gx-.02,gy+.06,.1,gx+.02,gy+.1,.3,K);Q.box(gx-.03,gy+.04,.62,gx+.03,gy+.1,.68,X);Q.box(gx-.012,gy+.1,.63,gx+.012,gy+.16,.66,X);}}
  if(t===4){Q.box(gx-.04,gy-.04,-.14,gx+.04,gy+.08,.6,'gun');Q.box(gx-.05,gy-.2,.12,gx+.05,gy-.04,.3,K);Q.box(gx-.02,gy+.0,.6,gx+.02,gy+.04,.95,K);Q.box(gx-.03,gy-.01,.86,gx+.03,gy+.05,.95,'gun');
    Q.box(gx-.02,gy+.08,.05,gx+.02,gy+.12,.32,K);for(const z of [.66,.76])Q.box(gx-.034,gy+.04,z,gx+.034,gy+.1+(z-.6)*.6,z+.05,X);Q.seg(gx-.05,gy-.12,.2,-.12,hip+.2,-.18,.025,'leather');}
  if(false){Q.box(gx-.035,gy-.04,-.16,gx+.035,gy+.07,.62,'gun');Q.box(gx-.03,gy-.2,-.08,gx+.03,gy-.04,.06,X);Q.box(gx-.02,gy-.18,-.06,gx+.02,gy-.06,.065,A);Q.box(gx-.022,gy+.07,.1,gx+.022,gy+.12,.34,K);Q.box(gx-.018,gy+.0,.62,gx+.018,gy+.035,.84,K);Q.box(gx+.036,gy+.01,.05,gx+.04,gy+.035,.55,A);}
  if(t>=5){const cz=.12;Q.box(gx-.08,gy-.08,-.16,gx+.08,gy+.08,cz,'gun');Q.cyl('z',gx,gy,0,.05,cz,cz+.05,K);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;Q.cyl('z',gx+Math.cos(a)*.045,gy+Math.sin(a)*.045,0,.018,cz,.86,'gun');}
    Q.cyl('z',gx,gy,0,.07,.5,.56,K);Q.cyl('z',gx,gy,0,.07,.8,.86,K);Q.box(gx-.09,gy-.28,-.12,gx+.09,gy-.08,.08,X);Q.box(gx-.07,gy-.26,-.1,gx+.07,gy-.1,.06,A);Q.seg(gx,gy-.2,-.1,-.1,tt-.1,-.3,.03,'leather');}
  // 등: 4 탄약 배낭 · 5 동력 배낭(틈새 통풍구) + 긴 마법 망토
  if(t===4){bx(-.16,hip+.12,-.3,.16,tt-.02,-.13,K);Q.box(.1,tt-.04,-.26,.125,tt+.42,-.235,K);Q.box(.095,tt+.4,-.265,.13,tt+.44,-.23,A);}
  if(false){bx(-.15,hip+.18,-.26,.15,tt-.04,-.13,K);for(let i=0;i<5;i++){const y=tt+.02-i*.12;Q.box(.04,y-.12,-.2-i*.01,.34-i*.01,y,-.15-i*.01,'violet');}Q.box(.04,tt-.6,-.25,.3,tt-.57,-.19,A);}
  if(t>=5){bx(-.2,hip+.1,-.36,.2,tt+.08,-.13,K);for(const y of [hip+.3,hip+.42,hip+.54])Q.box(-.14,y,-.365,.14,y+.04,-.355,A);
    for(let i=0;i<6;i++){const y=tt-i*.13,f=.26+i*.03;Q.box(-f,y-.13,-.42-i*.012,f,y,-.37-i*.012,'violet');if(i===5)Q.box(-f,y-.16,-.42-i*.012,f,y-.13,-.37-i*.012,A);}
    for(const s of [-1,1])for(let i=0;i<2;i++)Q.box(s*(.28+i*.02)-.03,tt-.5-i*.2,-.5,s*(.28+i*.02)+.03,tt-.52-i*.2,-.44,'violet');}// 찢긴 망토 끝
  // 머리: 목 · 얼굴 아래 / 어긋난 위쪽 (4 방탄 면갑 · 5 해골 면갑 + 수정 뿔 왕관)
  Q.box(-.055,tt-.02,-.055,.055,hy+.02,.055,S);Q.box(-.12,hy,-.12,.12,cut,.12,t>=4?K:S);if(t>=2&&t<4)Q.box(-.05,hy+.05,.12,.05,hy+.07,.125,K);
  if(t>=4)for(let i=0;i<3;i++)Q.box(-.1+i*.08,hy+.02,.12,-.06+i*.08,hy+.1,.13,'gun');// 면갑 숨구멍
  Q.box(-.12+sh,cut,-.12,.12+sh,hy+.27,.12,t>=4?K:S);
  if(t>=5){Q.box(-.11+sh,cut+.045,.115,.11+sh,cut+.075,.135,A);for(const [x,h,z] of [[-.1,.16,0],[0,.24,-.02],[.1,.14,0]])Q.box(x-.035+sh,hy+.34,z-.035,x+.035+sh,hy+.34+h,z+.035,X);}// 수정 뿔 왕관(중간 크기)
 else if(t>=4){Q.box(-.1+sh,cut+.04,.115,.1+sh,cut+.07,.13,K);for(const s of [-1,1])Q.box(s*.045+sh-.03,cut+.04,.12,s*.045+sh+.03,cut+.07,.135,s<0?A:'gun');}
  else for(const s of [-1,1])Q.box(s*.04+sh-.025,cut+.04,.115,s*.04+sh+.025,cut+.08,.125,s<0?A:K);
  if(t>=2)Q.ell(sh,hy+.28,0,t>=4?.18:.165,t>=4?.11:.1,t>=4?.18:.17,V);else Q.box(-.15+sh,hy+.24,-.15,.15+sh,hy+.36,.15,V);Q.box(-.165+sh,hy+.23,-.17,.165+sh,hy+.26,.17,V);
  if(t===3){Q.box(-.1+sh,hy+.27,.13,.1+sh,hy+.32,.17,K);Q.box(-.07+sh,hy+.28,.165,-.02+sh,hy+.31,.175,A);}
  if(t===4){Q.box(-.12+sh,hy+.3,.14,.12+sh,hy+.36,.19,K);Q.box(.11+sh,hy+.3,-.02,.14+sh,hy+.5,.02,K);}// 야시경 받침 · 안테나
  if(t>=2&&t<5)Q.box(.12,hy+.02,-.02,.135,hy+.24,.02,K);
  if(t===3){Q.box(.2,tt+.0,-.05,.26,tt+.12,.01,X);Q.box(.24,tt-.02,.0,.29,tt+.07,.05,X);}
  // 떠 있는 조각: 4 수정 파편 2개 · 5 머리 뒤 고리(8개) + 파편 4개 — 정렬해서 배치
  if(t>=5)P.float({bob:.03*g,spd:1.2},()=>{const pts=[[-.48,tt+.15],[.5,tt+.2],[-.54,tt-.2],[.56,tt-.15]];for(const [x,y] of pts){Q.box(x-.03,y-.06,-.03,x+.03,y+.06,.03,X);}
});}
Object.assign(CHARS,{riftSoldier});
/* ---- 변이체 공통 몸통: 다리(또는 로브) · 몸통 · 팔(무기 손/빈손) · 어긋난 머리 ---- */
function rBody(P,o){const t=P.t,g=o.g||1,hip=.78,tt=1.34,hy=tt+.06,cut=hy+.13,sh=t>=5?.06:.045,S='zskin';
  const Q={box:(a,b,c,d,e,f,m,tn)=>P.box(a*g,b*g,c*g,d*g,e*g,f*g,m,tn),rbox:(a,b,c,d,e,f,r,m)=>P.rbox(a*g,b*g,c*g,d*g,e*g,f*g,r*g,m),ell:(a,b,c,x,y,z,m)=>P.ell(a*g,b*g,c*g,x*g,y*g,z*g,m),
    seg:(a,b,c,d,e,f,r,m)=>P.seg(a*g,b*g,c*g,d*g,e*g,f*g,r*g,m),cyl:(ax,x,y,z,r,a0,a1,m)=>P.cyl(ax,x*g,y*g,z*g,r*g,a0*g,a1*g,m)};
  const bx=(x0,y0,z0,x1,y1,z1,m)=>t>=3?Q.rbox(Math.min(x0,x1),y0,z0,Math.max(x0,x1),y1,z1,Math.min(.03,Math.abs(x1-x0)/4,(y1-y0)/4,(z1-z0)/4),m):Q.box(x0,y0,z0,x1,y1,z1,m);// x 순서 맞춤 (위와 같은 이유)
  P.rig={hip:hip*g,tt:tt*g,w:g,freeR:!o.hR,freeL:!o.hL,robe:!!o.robe,noLegs:!!o.robe,noArms:o.noArms};
  if(o.robe){for(let i=0;i<6;i++){const y0=i*(hip+.06)/6,f=.3-i*.022;bx(-f,y0,-f*.85,f,y0+(hip+.06)/6+.005,f*.85,o.robe);}if(o.hem)Q.box(-.305,0,-.26,.305,.05,.26,o.hem);}
  else for(const s of [-1,1]){bx(s*.025,.15,-.095,s*.195,hip,.095,o.leg);bx(s*.02,0,-.11,s*.2,.16,.15,o.boot);}
  bx(-.19,hip-.04,-.11,.19,tt,.11,o.top);if(o.belt)Q.box(-.2,hip-.02,-.12,.2,hip+.05,.125,o.belt);
  const H={};for(const s of [-1,1]){const h=s<0?o.hR:o.hL,sl=o.sleeve||o.top,ax=s*.25;bx(s*.2,tt-.3,-.07,s*.3,tt,.07,sl);
    const P2=h?[h[0],tt+h[1],h[2]]:[ax,tt-.62,.02];Q.seg(ax,tt-.3,0,P2[0],P2[1],P2[2],.052,sl);bx(P2[0]-.045,P2[1]-.05,P2[2]-.045,P2[0]+.045,P2[1]+.05,P2[2]+.045,o.glove||S);H[s<0?'R':'L']=P2;}
  Q.box(-.055,tt-.02,-.055,.055,hy+.02,.055,S);Q.box(-.12,hy,-.12,.12,cut,.12,S);Q.box(-.12+sh,cut,-.12,.12+sh,hy+.27,.12,S);
  if(!o.noEyes)for(const s of [-1,1])Q.box(s*.04+sh-.025,cut+.04,.115,s*.04+sh+.025,cut+.08,.125,s<0?'riftc':'dark');
  if(t>=2&&!o.noMouth)Q.box(-.05,hy+.05,.12,.05,hy+.07,.125,'dark');
  return {t,g,Q,bx,hip,tt,hy,cut,sh,H};}
const shards=(P,b,pts)=>P.float({bob:.03*b.g,spd:1.2},()=>{for(const [x,y,z] of pts)b.Q.box(x-.03,y-.06,(z||0)-.03,x+.03,y+.06,(z||0)+.03,'amethyst');});
/* 진압경찰: 방패 탱커. 남색 제복 · 검정 보호구 · 짙은 헬멧 · 방패(창 + 시안 룬). 곤봉 → 철퇴 → 수정 철퇴, 5단계 수정 볏 */
function riftRiot(P){const t=P.t,g=t>=5?1.2:t===4?1.06:1,N=t>=5?'onyx':'blue',K='dark',X='amethyst',A='riftc';
  const b=rBody(P,{g,leg:N,boot:K,top:N,glove:K,belt:K,hR:[-.28,-.38,.16],hL:[.27,-.36,.22],noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  bx(-.205,hip+.08,-.13,.205,tt-.04,.13,K);if(t>=2){for(const s of [-1,1]){bx(s*.18,tt-.1,-.12,s*.32,tt+.02,.12,K);bx(s*.04,hip*.5-.06,.08,s*.18,hip*.5+.05,.12,K);}Q.box(-.08,tt-.16,.13,.08,tt-.1,.14,'ivory');}
  if(t>=4)for(const s of [-1,1]){bx(s*.035,hip-.3,.08,s*.2,hip-.05,.12,K);bx(s*.04,.2,.09,s*.2,.44,.13,K);}
  Q.ell(sh,hy+.24,0,.155,.12,.16,t>=5?'onyx':'gun');Q.box(-.13+sh,cut+.0,.1,.13+sh,cut+.11,.16,'hoodie');Q.box(-.13+sh,cut+.11,.12,.13+sh,cut+.13,.165,t>=5?'onyx':'gun');
  if(t>=3)Q.box(-.08+sh,cut+.04,.155,.08+sh,cut+.06,.165,A);
  if(t>=5)for(let i=0;i<5;i++){const z=-.12+i*.06,h=.08+(2-Math.abs(i-2))*.05;Q.box(sh-.025,hy+.33,z-.025,sh+.025,hy+.33+h,z+.025,X);}
  // 방패 (왼팔 앞): 1~3 진압방패 · 4 수정 테 · 5 큰 탑방패
  const L=H.L,sw=t>=5?.24:t>=4?.2:.18,shH=t>=5?.62:.5,sx=L[0]+.02,sz=L[2]+.09,sy=L[1]+.04;
  bx(sx-sw,sy-shH*.6,sz,sx+sw,sy+shH*.4,sz+.04,t>=5?'onyx':'gun');Q.box(sx-sw*.7,sy+shH*.12,sz+.035,sx+sw*.7,sy+shH*.32,sz+.045,'hoodie');
  if(t>=2)Q.box(sx-sw*.8,sy-shH*.08,sz+.035,sx+sw*.8,sy+shH*.02,sz+.045,'ivory');
  if(t>=3)for(let i=-2;i<=2;i++){const w=(2-Math.abs(i))*.03+.012,y=sy-shH*.32+i*.035;Q.box(sx-w,y,sz+.04,sx+w,y+.03,sz+.05,A);}
  if(t>=4)for(const s of [-1,1])for(const [dy,h] of [[.15,.1],[-.1,.08],[-.3,.12]])Q.box(sx+s*sw-.02,sy+dy*shH*2,sz,sx+s*sw+.02,sy+dy*shH*2+h,sz+.04,X);
  // 무기 (오른손)
  const R=H.R;if(t<=2)Q.box(R[0]-.018,R[1]-.05,R[2]-.018,R[0]+.018,R[1]+.42,R[2]+.018,K);
  else{Q.box(R[0]-.016,R[1]-.05,R[2]-.016,R[0]+.016,R[1]+.36,R[2]+.016,t>=5?'onyx':'iron');Q.ell(R[0],R[1]+.42,R[2],t>=5?.075:.06,t>=5?.075:.06,t>=5?.075:.06,t>=5?X:'iron');
    if(t>=4)for(const [dx,dy,dz] of [[.06,.42,0],[-.06,.42,0],[0,.5,0],[0,.42,.06]])Q.box(R[0]+dx-.015,R[1]+dy-.015,R[2]+dz-.015,R[0]+dx+.015,R[1]+dy+.015,R[2]+dz+.015,t>=5?A:X);}
  if(t>=5)shards(P,b,[[-.46,tt+.15],[-.52,tt-.2],[.5,tt+.32]]);}
/* 틈새 기사: 라바콘 투구 · 후드티 소매 · 표지판 방패 · 철근 칼. 5단계 검은 판금 + 수정 대검 */
function riftKnight(P){const t=P.t,g=t>=5?1.2:t===4?1.06:1,M=t>=5?'onyx':'steel',X='amethyst',A='riftc';
  const b=rBody(P,{g,leg:M,boot:'iron',top:M,sleeve:t>=2?'hoodie':M,glove:'iron',belt:'leather',hR:[-.27,-.36,.2],hL:[.27,-.36,.22],noEyes:1,noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  if(t>=2)bx(-.12,hip-.28,.11,.12,tt-.06,.14,t>=5?'riftc':'red');if(t>=3)Q.box(-.025,hip-.24,.14,.025,tt-.12,.15,t>=5?'onyx':'ivory');
  bx(-.14,hy-.01,-.14,.14,cut,.14,M);bx(-.14+sh,cut,-.14,.14+sh,hy+.3,.14,M);Q.box(-.1+sh,cut+.035,.135,.1+sh,cut+.06,.15,t>=3?A:'dark');
  const n=t>=3?5:4;for(let i=0;i<n;i++){const r=.13*(1-i/n)+.025,y=hy+.3+i*.06;Q.box(-r+sh+.02,y,-r,r+sh+.02,y+.06,r,i%2?'coneW':'cone');}
  if(t>=5)for(const [x,h] of [[-.1,.16],[.14,.2]])Q.box(x-.03+sh,hy+.3,-.03,x+.03+sh,hy+.3+h,.03,X);
  if(t>=3)for(const s of [-1,1]){bx(s*.17,tt-.09,-.13,s*.34,tt+.04,.13,M);if(t>=4)bx(s*.2,tt-.16,-.12,s*.36,tt-.08,.12,M);}
  // 방패 = 뜯어 온 정지 표지판 (팔각형) + 기둥 토막
  const L=H.L,R0=t>=4?.22:.18,sx=L[0]+.02,sy=L[1]+.02,sz=L[2]+.08,SC=t>=5?'onyx':'red',SB=t>=5?A:'ivory';
  const oct=(r,z0,z1,m)=>{for(let i=-3;i<=3;i++){const w=r*(Math.abs(i)===3?.45:Math.abs(i)===2?.85:1),y=sy+i*r/3.4;Q.box(sx-w,y-r/6.8,z0,sx+w,y+r/6.8,z1,m);}};
  if(t>=2)oct(R0+.02,sz-.005,sz+.025,SB);oct(R0,sz,sz+.03,SC);if(t>=3)Q.box(sx-R0*.6,sy-.025,sz+.03,sx+R0*.6,sy+.025,sz+.036,SB);
  Q.box(sx-.015,sy-R0-.26,sz-.01,sx+.015,sy-R0,sz+.02,'iron');if(t>=4)for(const [dx,dy] of [[R0*.8,R0*.5],[-R0*.7,-R0*.6]])Q.box(sx+dx-.025,sy+dy-.04,sz,sx+dx+.025,sy+dy+.06,sz+.05,X);
  // 칼: 1~3 녹슨 철근(3 콘크리트 덩이) · 4 철근 대검 · 5 수정 대검
  const R=H.R,len=t>=4?.85:.7,bm=t>=5?X:'iron';Q.seg(R[0],R[1]+.05,R[2]+.02,R[0],R[1]+len,R[2]+len*.36,t>=4?.034:.024,bm);
  Q.box(R[0]-.07,R[1]+.05,R[2]-.02,R[0]+.07,R[1]+.085,R[2]+.05,t>=5?'onyx':'iron');
  if(t>=2&&t<5)for(let k=1;k<5;k++){const y=R[1]+len*k/5;Q.box(R[0]-.03,y,R[2]+len*.36*k/5-.03,R[0]+.03,y+.02,R[2]+len*.36*k/5+.03,'copper');}
  if(t===3)Q.box(R[0]-.06,R[1]+len-.04,R[2]+len*.36-.06,R[0]+.06,R[1]+len+.08,R[2]+len*.36+.06,'stone');
  if(t>=5){Q.seg(R[0],R[1]+.12,R[2]+.06,R[0],R[1]+len-.05,R[2]+len*.36-.02,.012,A);for(let i=0;i<5;i++){const y=tt-i*.13,f=.24+i*.025;Q.box(-f,y-.13,-.2-i*.012,f,y,-.15-i*.012,'violet');}shards(P,b,[[.48,tt+.2],[-.5,tt+.1],[.54,tt-.2]]);}}
/* 떠돌이: 후드 · 이마 고글 · 트레이닝복 · 쇠파이프 → 못 박힌 파이프 → 소방 도끼 → 수정 도끼 */
function riftAdv(P){const t=P.t,g=t>=5?1.2:t===4?1.06:1,HD=t>=5?'onyx':'hoodie',X='amethyst',A='riftc';
  const b=rBody(P,{g,leg:t>=5?'onyx':'blue',boot:'leather',top:HD,glove:t>=3?'dark':null,hR:[-.27,-.36,.2]});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  for(const s of [-1,1])Q.box(s*.19,.2,-.02,s*.205,hip-.04,.02,t>=5?A:'ivory');
  if(t>=2){bx(-.2,hip+.05,-.12,.2,tt-.02,.125,'leather');Q.box(-.14,tt-.06,.1,.14,tt+.04,.14,'red');Q.box(.06,tt-.25,.125,.12,tt-.06,.14,'red');}
  bx(-.15+sh,cut-.02,-.15,.15+sh,hy+.32,.09,HD);Q.box(-.15+sh,cut-.02,.09,-.11+sh,hy+.3,.13,HD);Q.box(.11+sh,cut-.02,.09,.15+sh,hy+.3,.13,HD);Q.box(-.15+sh,hy+.27,.09,.15+sh,hy+.32,.13,HD);
  Q.box(-.12+sh,hy+.22,.12,.12+sh,hy+.27,.15,'dark');for(const s of [-1,1])Q.box(s*.05+sh-.03,hy+.225,.14,s*.05+sh+.03,hy+.265,.155,s<0?A:'ivory');
  if(t>=3){bx(-.16,hip+.1,-.3,.16,tt-.05,-.12,'leather');Q.cyl('x',0,tt-.02,-.2,.06,-.18,.18,'olive');}
  if(t>=4)for(const s of [-1,1])bx(s*.18,tt-.08,-.12,s*.31,tt+.03,.12,'leather');
  const R=H.R,len=t>=4?.72:.62;
  if(t<=3){Q.seg(R[0],R[1]-.05,R[2],R[0],R[1]+len,R[2]+len*.3,.022,'iron');if(t>=2)Q.box(R[0]-.03,R[1]+.02,R[2]-.01,R[0]+.03,R[1]+.12,R[2]+.05,'ivory');
    if(t===3)for(let k=0;k<4;k++){const u=.55+k*.12,y=R[1]+len*u,z=R[2]+len*.3*u;Q.box(R[0]-.06,y,z-.008,R[0]+.06,y+.015,z+.008,'iron');}}
  else{Q.seg(R[0],R[1]-.05,R[2],R[0],R[1]+len,R[2]+len*.3,.024,t>=5?'onyx':'red');const y=R[1]+len-.05,z=R[2]+len*.3;Q.box(R[0]-.012,y-.09,z-.02,R[0]+.012,y+.07,z+.17,t>=5?X:'steel');Q.box(R[0]-.012,y-.02,z-.08,R[0]+.012,y+.04,z-.02,t>=5?X:'steel');
    if(t>=5){Q.box(R[0]-.016,y-.07,z+.15,R[0]+.016,y+.05,z+.175,A);shards(P,b,[[.44,tt+.15],[-.46,tt+.25],[.5,tt-.15]]);}}}
/* 방독면 술사: 휘어진 뾰족모자 · 방독면 · 형광 조끼 · 지팡이 → 가로등 지팡이 (5단계 검은 로브 + 수정 등) */
function riftMage(P){const t=P.t,g=t>=5?1.2:t===4?1.06:1,RB=t>=5?'onyx':'violet',X='amethyst',A='riftc';
  const b=rBody(P,{g,robe:RB,hem:t>=3?(t>=5?A:'hivis'):null,top:RB,hR:[-.27,-.34,.22],noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  if(t>=2){bx(-.2,hip+.1,-.12,.2,tt-.04,.125,'hivis');for(const y of [hip+.25,tt-.2])Q.box(-.2,y,.12,.2,y+.03,.13,'coneW');}
  Q.box(-.1,hy+.01,.12,.1,hy+.13,.165,'dark');for(const s of [-1,1])Q.cyl('z',s*.075,hy+.05,0,.035,.16,.22,t>=4?'gun':'iron');if(t>=3)Q.box(-.06,hy+.08,.165,.06,hy+.1,.17,A);
  Q.box(-.22+sh,hy+.26,-.22,.22+sh,hy+.3,.22,RB);for(let i=0;i<6;i++){const r=.15*(1-i/6)+.02,y=hy+.3+i*.07,o=i*i*.008;Q.box(-r+sh-o,y,-r+o*.5,r+sh-o,y+.07,r+o*.5,i===5&&t>=5?X:RB);}
  if(t>=2)Q.box(-.155+sh,hy+.3,-.155,.155+sh,hy+.34,.155,t>=3?'hivis':'dark');
  if(t>=4)for(const s of [-1,1])bx(s*.18,tt-.08,-.12,s*.31,tt+.03,.12,RB);
  const R=H.R,top=R[1]+.62,pm=t>=3?'iron':'walnut';Q.box(R[0]-.016,R[1]-.42,R[2]-.016,R[0]+.016,top,R[2]+.016,pm);
  if(t<=2)Q.box(R[0]-.035,top,R[2]-.035,R[0]+.035,top+.07,R[2]+.035,'walnut');
  else{Q.box(R[0]-.016,top-.02,R[2]-.016,R[0]+.17,top+.012,R[2]+.016,pm);Q.box(R[0]+.1,top-.08,R[2]-.05,R[0]+.21,top-.02,R[2]+.05,'dark');Q.box(R[0]+.12,top-.1,R[2]-.035,R[0]+.19,top-.075,R[2]+.035,t>=5?X:'coneW');
    if(t>=4)Q.box(R[0]+.017,top-.32,R[2]-.02,R[0]+.025,top-.04,R[2]+.02,A);}
  if(t>=5)shards(P,b,[[-.44,tt+.2],[.46,tt+.3],[-.5,tt-.15],[.52,tt-.1]]);}
/* 깨진 후광 사제: 흰 로브 + 환자복 · 반쪽 후광(시안) · 수술 마스크 · 링거대 지팡이 (5단계 후광 반쪽이 수정으로 채워짐) */
function riftPriest(P){const t=P.t,g=t>=5?1.2:t===4?1.06:1,RB='robe',X='amethyst',A='riftc';
  const b=rBody(P,{g,robe:RB,hem:t>=3?'blue':null,top:t>=2?'cloth':RB,sleeve:RB,hR:[-.27,-.34,.18],noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  if(t>=2){for(const s of [-1,1])Q.box(s*.06-.035,hip-.1,.12,s*.06+.035,tt+.01,.14,t>=5?'onyx':'blue');Q.box(-.1,hy+.02,.12,.1,hy+.12,.15,'ivory');}
  Q.box(-.13+sh,hy+.24,-.13,.13+sh,hy+.3,.13,RB);
  const hr=t>=4?.24:.2,hz=-.2,hcy=hy+.36;for(let i=0;i<40;i++){const a=i/40*Math.PI*2,full=t>=5||Math.cos(a)>-.2;if(!full)continue;const x=Math.cos(a)*hr+sh,y=hcy+Math.sin(a)*hr;Q.box(x-.022,y-.022,hz-.015,x+.022,y+.022,hz+.015,t>=5&&Math.cos(a)<=-.2?X:A);}
  if(t>=4)for(const s of [-1,1])bx(s*.18,tt-.08,-.12,s*.31,tt+.03,.12,RB);
  const R=H.R,top=R[1]+.7;Q.box(R[0]-.014,R[1]-.42,R[2]-.014,R[0]+.014,top,R[2]+.014,t>=5?'onyx':'iron');Q.box(R[0]-.08,top-.015,R[2]-.012,R[0]+.08,top+.012,R[2]+.012,'iron');
  if(t>=3){const bags=t>=4?[-.07,.07]:[.07];for(const dx of bags){Q.box(R[0]+dx-.035,top-.17,R[2]-.02,R[0]+dx+.035,top-.03,R[2]+.025,t>=5?X:'ivory');Q.box(R[0]+dx-.006,top-.32,R[2]-.006,R[0]+dx+.006,top-.17,R[2]+.006,A);}}
  if(t>=5)shards(P,b,[[-.46,tt+.25],[.48,tt+.2],[-.52,tt-.15]]);}
Object.assign(CHARS,{riftRiot,riftKnight,riftAdv,riftMage,riftPriest});
/* ===== 변이 보스 ===== */
function bossMark(P,b,ringM){const {Q,tt,hy,sh}=b;Q.box(-.07,tt-.32,.13,.07,tt-.16,.17,'amethyst');Q.box(-.045,tt-.3,.14,.045,tt-.18,.18,'riftc');// 가슴 핵(약점)
  P.float({spin:'z',spd:.9,at:[sh*b.g,(hy+.24)*b.g,-.29*b.g]},()=>{for(let i=0;i<12;i++){/* 고리: 제자리 회전 — 기술·분노 때 빨라지고 거꾸로 (eanim.js) */const a=i/12*Math.PI*2,r=.36;Q.box(Math.cos(a)*r-.03+sh,hy+.24+Math.sin(a)*r-.03,-.32,Math.cos(a)*r+.03+sh,hy+.24+Math.sin(a)*r+.03,-.26,i%2?'riftc':ringM);}});}
function riftPaladin(P){const t=P.t,g=1.45,M='onyx',N='blue',X='amethyst',A='riftc';
  const b=rBody(P,{g,leg:M,boot:'iron',top:N,sleeve:M,glove:'iron',belt:'dark',hR:[-.28,-.36,.2],hL:[.27,-.36,.22],noEyes:1,noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  bx(-.22,hip+.06,-.14,.22,tt-.02,.14,M);Q.box(-.1,hip+.1,.14,.1,tt-.08,.16,N);for(const s of [-1,1]){for(let i=0;i<3;i++){const y=tt+.06-i*.08,o=i*.025;bx(s*(.16+o),y-.09,-.16+o,s*(.4-o),y,.16-o,M);}bx(s*.035,hip-.3,.08,s*.2,hip-.04,.13,M);bx(s*.04,.2,.09,s*.2,.46,.135,M);}
  bx(-.15,hy-.01,-.15,.15,cut,.15,M);bx(-.15+sh,cut,-.15,.15+sh,hy+.32,.15,M);Q.box(-.11+sh,cut+.035,.145,.11+sh,cut+.06,.16,A);
  Q.box(-.16+sh,hy+.32,-.06,-.02+sh,hy+.38,.06,'red');Q.box(.02+sh,hy+.32,-.06,.16+sh,hy+.38,.06,'blue');Q.box(-.02+sh,hy+.32,-.06,.02+sh,hy+.38,.06,'dark');// 경광등
  for(const [x,h] of [[-.2,.16],[.2,.16]])Q.box(x-.03+sh,hy+.2,-.03,x+.03+sh,hy+.2+h,.03,X);
  const L=H.L,sx=L[0]+.03,sy=L[1]+.02,sz=L[2]+.09;bx(sx-.24,sy-.38,sz,sx+.24,sy+.26,sz+.05,N);Q.box(sx-.2,sy+.04,sz+.045,sx+.2,sy+.22,sz+.06,'hoodie');Q.box(sx-.24,sy-.1,sz+.045,sx+.24,sy-.04,sz+.06,'ivory');
  Q.box(sx-.24,sy+.26,sz,sx-.02,sy+.3,sz+.05,'red');Q.box(sx+.02,sy+.26,sz,sx+.24,sy+.3,sz+.05,'blue');for(const [dx,dy] of [[-.26,-.2],[.26,-.3],[.26,.1]])Q.box(sx+dx-.025,sy+dy-.05,sz,sx+dx+.025,sy+dy+.07,sz+.05,X);
  const R=H.R;Q.box(R[0]-.02,R[1]-.1,R[2]-.02,R[0]+.02,R[1]+.62,R[2]+.02,'iron');Q.box(R[0]-.09,R[1]+.6,R[2]-.06,R[0]+.09,R[1]+.72,R[2]+.06,'dark');Q.box(R[0]-.07,R[1]+.56,R[2]-.045,R[0]+.07,R[1]+.6,R[2]+.045,'coneW');
  for(let i=0;i<7;i++){const y=tt-i*.13,f=.26+i*.03;Q.box(-f,y-.13,-.22-i*.012,f,y,-.17-i*.012,N);}bossMark(P,b,'gun');}
function riftWarrior(P){const t=P.t,g=1.35,M='steel',X='amethyst',A='riftc';
  const b=rBody(P,{g,leg:'dark',boot:'iron',top:M,sleeve:'hoodie',glove:'dark',belt:'leather',hR:[-.26,-.34,.24],hL:[-.02,-.32,.34],noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  bx(-.215,hip+.08,-.13,.215,tt-.03,.13,'hivis');for(const y of [hip+.22,tt-.18])Q.box(-.215,y,.125,.215,y+.035,.135,'coneW');for(const s of [-1,1]){bx(s*.17,tt-.1,-.14,s*.36,tt+.04,.14,M);bx(s*.035,.2,.09,s*.2,.46,.13,M);}
  Q.ell(sh,hy+.27,0,.17,.1,.17,'hivis');Q.box(-.19+sh,hy+.24,-.19,.19+sh,hy+.27,.19,'hivis');for(const s of [-1,1])Q.seg(s*.13+sh,hy+.3,0,s*.26+sh,hy+.5,-.04,.035,X);
  Q.box(-.1,hy+.02,.12,.1,hy+.08,.13,'dark');
  const R=H.R,L=1.05;for(let i=0;i<12;i++){const u=i/12,y=R[1]+.08+u*L,z=R[2]+.04+u*L*.34;Q.box(R[0]-.016,y,z-.06,R[0]+.016,y+L/12,z+.06,'iron');Q.box(R[0]-.04,y,z-.075,R[0]+.04,y+L/12,z-.06,i%2?'cone':'dark');Q.box(R[0]-.04,y,z+.06,R[0]+.04,y+L/12,z+.075,i%2?'dark':'cone');}
  Q.box(R[0]-.012,R[1]+.3,R[2]+.18,R[0]+.012,R[1]+L+.1,R[2]+L*.34+.13,X);Q.box(R[0]-.1,R[1]+.03,R[2]-.04,R[0]+.1,R[1]+.08,R[2]+.1,'dark');
  Q.seg(-.18,hip+.02,.12,.18,hip+.04,.12,.02,'iron');bossMark(P,b,'cone');}
function riftArchmage(P){const t=P.t,g=1.35,RB='violet',X='amethyst',A='riftc';
  const b=rBody(P,{g,robe:RB,hem:'hivis',top:RB,hR:[-.28,-.34,.22],noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  bx(-.21,hip+.1,-.13,.21,tt-.04,.13,'hivis');for(const y of [hip+.25,tt-.2])Q.box(-.21,y,.125,.21,y+.03,.135,'coneW');for(const s of [-1,1])bx(s*.17,tt-.08,-.13,s*.34,tt+.04,.13,RB);
  Q.box(-.1,hy+.01,.12,.1,hy+.13,.165,'dark');for(const s of [-1,1])Q.cyl('z',s*.075,hy+.05,0,.035,.16,.22,'gun');
  Q.box(-.28+sh,hy+.26,-.28,.28+sh,hy+.3,.28,RB);for(const [x,z] of [[-.24,0],[.24,0],[0,-.24],[0,.24]])for(let k=0;k<3;k++)Q.cyl('y',x+sh,0,z,.03-k*.004,hy+.3+k*.035,hy+.325+k*.035,'ivory');
  for(let i=0;i<7;i++){const r=.16*(1-i/7)+.02,y=hy+.3+i*.075,o=i*i*.009;Q.box(-r+sh-o,y,-r+o*.4,r+sh-o,y+.075,r+o*.4,i===6?X:RB);}
  const R=H.R,top=R[1]+.8;Q.box(R[0]-.022,R[1]-.45,R[2]-.022,R[0]+.022,top,R[2]+.022,'walnut');Q.box(R[0]-.2,top-.06,R[2]-.02,R[0]+.2,top-.02,R[2]+.02,'walnut');
  for(const x of [-.17,.17])Q.cyl('y',R[0]+x,0,R[2],.02,top-.02,top+.04,'ivory');Q.cyl('y',R[0]+.09,0,R[2]+.06,.06,top-.3,top-.12,'gun');Q.box(R[0]+.07,top-.12,R[2]+.04,R[0]+.11,top-.08,R[2]+.08,A);
  Q.seg(R[0]+.17,top+.02,R[2],.32,tt-.1,-.1,.012,'dark');Q.seg(R[0]-.17,top+.02,R[2],-.34,hip+.3,-.1,.012,'dark');bossMark(P,b,'ivory');}
function riftSaint(P){const t=P.t,g=1.35,RB='robe',X='amethyst',A='riftc';
  const b=rBody(P,{g,robe:RB,hem:'red',top:'ivory',sleeve:RB,hR:[-.26,-.32,.2],hL:[.24,-.34,.24],noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  Q.box(-.2,hip+.25,.11,.2,hip+.33,.125,'red');Q.box(-.035,hip+.1,.115,.035,tt-.05,.13,'red');Q.box(-.1,tt-.22,.115,.1,tt-.16,.13,'red');Q.box(-.1,hy+.02,.12,.1,hy+.12,.15,'ivory');
  Q.box(-.14+sh,hy+.24,-.14,.14+sh,hy+.31,.14,RB);
  for(let i=0;i<48;i++){const a=i/48*Math.PI*2,x=Math.cos(a)*.28+sh,y=hy+.4+Math.sin(a)*.28;Q.box(x-.022,y-.022,-.2,x+.022,y+.022,-.17,Math.cos(a)>0?A:X);}
  P.float({bob:.025*g,spd:.8},()=>{for(const s of [-1,1])for(let i=0;i<4;i++){const x=s*(.3+i*.1),y=tt+.1-i*.07;Q.box(x-.04,y-.16+i*.04,-.3,x+.04,y+.16-i*.04,-.27,i===0?'red':'ivory');}});
  const R=H.R,top=R[1]+.72;Q.box(R[0]-.016,R[1]-.42,R[2]-.016,R[0]+.016,top,R[2]+.016,'iron');Q.box(R[0]-.09,top,R[2]-.03,R[0]-.005,top+.06,R[2]+.03,'red');Q.box(R[0]+.005,top,R[2]-.03,R[0]+.09,top+.06,R[2]+.03,'blue');
  for(const dx of [-.07,.07]){Q.box(R[0]+dx-.035,top-.18,R[2]-.02,R[0]+dx+.035,top-.04,R[2]+.025,X);Q.box(R[0]+dx-.006,top-.33,R[2]-.006,R[0]+dx+.006,top-.18,R[2]+.006,A);}
  const L=H.L;Q.box(L[0]-.06,L[1]-.03,L[2]+.04,L[0]+.06,L[1]+.05,L[2]+.1,'dark');bossMark(P,b,'ivory');}
function riftRogue(P){const t=P.t,g=1.35,HD='onyx',X='amethyst',A='riftc';
  const b=rBody(P,{g,leg:'hoodie',boot:'dark',top:HD,glove:'dark',belt:'leather',hR:[-.27,-.36,.22],hL:[.27,-.36,.22],noEyes:1,noMouth:1});const {Q,bx,hip,tt,hy,cut,sh,H}=b;
  for(const s of [-1,1]){bx(s*.04,hip*.5-.06,.08,s*.18,hip*.5+.05,.12,'dark');bx(s*.17,tt-.08,-.12,s*.31,tt+.03,.12,'dark');}
  Q.ell(sh*.5,hy+.16,0,.165,.17,.165,'gun');Q.box(-.13+sh,cut-.01,.1,.13+sh,cut+.09,.17,'dark');Q.box(-.12+sh,cut+.02,.165,.12+sh,cut+.045,.175,A);
  Q.box(-.15,tt-.08,-.14,.15,tt+.02,.14,'red');for(let i=0;i<5;i++)Q.box(-.06+i*.03,tt-.1-i*.12,-.18-i*.03,.06+i*.03,tt-.02-i*.12,-.14-i*.03,'red');
  bx(-.2,hip+.05,-.42,.2,tt+.06,-.13,'cloth');Q.box(-.2,tt-.12,-.425,.2,tt-.07,-.12,'ivory');Q.box(-.025,hip+.05,-.425,.025,tt+.06,-.415,'ivory');
  for(const [s,h] of [[-1,H.R],[1,H.L]]){Q.box(h[0]-.03,h[1]-.04,h[2]-.03,h[0]+.03,h[1]+.06,h[2]+.03,'hivis');Q.box(h[0]-.008,h[1]+.06,h[2]-.03,h[0]+.008,h[1]+.36,h[2]+.03,X);Q.box(h[0]-.01,h[1]+.06,h[2]+.025,h[0]+.01,h[1]+.32,h[2]+.035,A);}
  bossMark(P,b,'red');}
Object.assign(CHARS,{riftPaladin,riftWarrior,riftArchmage,riftSaint,riftRogue});
const TRM=[null,{tunic:'cloth',red:'leather',steel:'iron',gold:'brass',violet:'pants',blue:'hoodie',robe:'cloth'},null,{steel:'silver',iron:'steel',leather:'walnut'},null,null];// 등급별 색 (1 신참 · 3 은 갑옷)
function char(name,t){t=clamp(t,1,5);return inst(proto('c:'+name+':'+t,t,1.8/CRES[t],CHARS[name],name.startsWith('rift')?null:TRM[t]));}
function prop(name,t){const p=PROPS[name];t=clamp(t,1,p[1].length-1);return inst(proto('p:'+name+':'+t,t,p[1][t],p[0]));}
/* 작업대 강화 연출용 (시안의 무대 그대로) */
function stageModel(id,t,mats){const w=WMOD[id];if(!w)return null;const RM=remapFor(id,mats);return {id,t,len:w[1],kind:isGunModel(id)?'gun':'staff',b:P=>{const put0=P;w[0](RM?wrapRM(P,RM):P);}};}
function wrapRM(P,RM){return P;}// Stage 쪽은 Painter를 직접 만들어서 재료 바꾸기는 생략 (색만 다름)
function make(key,t,c,fn){return inst(proto(key,t,c,fn));}
/* ===== 정령 (마법 4번째 파츠) — 무광 몸 + 원소 포인트 색 하나 + 작은 눈 점. 발광 없음.
   1 단순한 블록 · 2 둥근 몸 · 3 꼬리·곁가지 · 4 떠다니는 조각 · 5 몸 둘레를 도는 조각 */
const SPA={sp_fire:'cone',sp_ice:'gemB',sp_bolt:'amethyst',sp_summon:'leaf2'},SPC=[0,.02,.014,.01,.0075,.006];
function spiritFn(id,t){const A=SPA[id]||'gemB',W='coneW';return P=>{const c=P.c,r=.05,box=(x0,y0,z0,x1,y1,z1,m)=>P.box(x0*r,y0*r,z0*r,x1*r,y1*r,z1*r,m);
  if(t<=1)box(-1,-1,-1,1,1,1,W);else P.ell(0,0,0,r,r*.92,r*.9,W);
  for(const s of [-1,1])P.box(s*r*.4-c*.6,r*.12-c*.6,r*(t<=1?.7:.62),s*r*.4+c*.6,r*.12+c*.6,r*(t<=1?1:.9)+c*.6,'eye');// 눈 두 점
  if(t>=3)P.ell(0,-r*1.05,-r*.15,r*.45,r*.35,r*.4,W);// 꼬리
  if(id==='sp_fire'){box(-.5,.75,-.5,.5,1.25,.5,A);if(t>=2)box(-.28,1.2,-.28,.22,1.65,.22,A);if(t>=3)for(const s of [-1,1])box(s*.95-.18,.15,-.2,s*.95+.18,.6,.2,A);}
  if(id==='sp_ice'){box(-.2,.7,-.2,.2,1.65,.2,A);if(t>=2)for(const s of [-1,1])P.seg(s*r*.4,r*.7,0,s*r*.85,r*1.35,0,r*.16,A);if(t>=3)box(-.25,-.3,.75,.25,.1,.95,A);}
  if(id==='sp_bolt'){P.path([[r*.05,r*.75,0],[r*.35,r*1.15,0],[-r*.05,r*1.4,0],[r*.3,r*1.85,0]],r*.14,A);if(t>=2)P.path([[-r*.3,r*.7,0],[-r*.6,r*1.05,0],[-r*.35,r*1.3,0]],r*.12,A);
    if(t>=3)P.path([[0,-r*1.2,-r*.35],[r*.3,-r*1.45,-r*.5],[0,-r*1.7,-r*.6]],r*.11,A);}
  if(id==='sp_summon'){P.seg(0,r*.75,0,0,r*1.25,0,r*.12,'wood');for(const s of [-1,1])P.ell(s*r*.38,r*1.32,0,r*.36,r*.12,r*.22,A);if(t>=3)for(const s of [-1,1])P.ell(s*r*1.05,r*.05,0,r*.25,r*.1,r*.18,A);}
  if(t>=4)P.float({bob:r*.15,spd:2},()=>{for(const s of [-1,1])box(s*1.45-.15,.45,-.15,s*1.45+.15,.75,.15,A);});
  if(t>=5)P.float({spin:'y',spd:1.4,at:[0,0,0]},()=>{for(let i=0;i<3;i++){const a=i*2.094,x=Math.cos(a)*1.75,z=Math.sin(a)*1.75;box(x-.12,-.35,z-.12,x+.12,-.1,z+.12,A);}});};}
function spirit(id,t){t=clamp(t,1,5);return inst(proto('sp:'+id+':'+t,t,SPC[t],spiritFn(id,t)));}
const spiritStage=(id,t)=>{t=clamp(t,1,5);return {id:'sp',t,len:SPC[t]*B.TIER[t].wres,kind:'gun',b:spiritFn(id,t)};};
/* 작업대 무대용: 설계 3D 총(gun3d.js)을 무대 모델 모양으로 감쌈 */
function gunStage(ids,g){const R=GUN3D.buildGun(ids,g,0),t=clamp(g,1,5),m={id:'gv',t,len:R.S.wlen,kind:'gun'};
  m.pre=()=>{const root=new THREE.Group(),gg=new THREE.Group();root.add(gg);const me=new THREE.Mesh(R.geo,B.mtl);me.userData.fit=1;gg.add(me);gg.rotation.set(0,-.3,.04);
    return {root,g:gg,m,c:R.c,orbs:[],bobs:[],spins:[],emats:[],glows:[],sparks:[],cells:R.cells,tris:R.tris,vox:R.vox,H:.5};};return m;}
return {spirit,spiritStage,gunStage,SPA,make,attach,ATT,B,CRES,WMOD,CHARS,PROPS,proto,inst,tick,free,weapon,char,prop,isGunModel,remapFor,stageModel,CACHE};})();
