/* 자동 생성 (tools/patch_4parts_gun4.js) — 원본: parts_bp/vox3d.js 무기 코드 (화기 4파츠 설계). 손으로 고치지 말고 원본을 고친 뒤 다시 돌릴 것.
   붓(Painter)·메셔(mesh)·재료는 js/gv_base.js (window.GV) 것을 씀 */
(function(){'use strict';
if(!window.THREE||!window.GV)return;
const V3=THREE.Vector3,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const {Painter,mesh,S8,WRES}=GV,MI={};GV.MATS.forEach((m,i)=>MI[m]=i+1);
const checker=(u,v,p)=>{const a=Math.round(u/p),b=Math.round(v/p);return Math.abs(u/p-a)<.18||Math.abs(v/p-b)<.18;};
/* ===== 등급 마감: 일반 생철·나무 → 희귀 건메탈·폴리머 → 영웅 탄색 → 전설 무광 블랙 → 신화 그래파이트 + 신화 재료 ===== */
const FIN=[null,{rec:'steel',fur:'wood',met:'iron',acc:'iron'},{rec:'gun',fur:'polyb',met:'dark',acc:'acc2'},{rec:'dark',fur:'fde',met:'dark',acc:'acc3'},
 {rec:'blk',fur:'poly2',met:'blk',acc:'acc4'},{rec:'bone',fur:'polyb',met:'graphite',acc:'graphite',myth:'myth'}];
/* 5단계 조각: 2D 윤곽을 ±zh로 밀고 옆 모서리를 ch만큼 45° 면치기. col(x,y,z,윤곽까지 거리,옆면까지 거리) → 재료 */
function sculpt(P,poly,zh,ch,col){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of poly){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
 P.fill(x0,y0,-zh,x1,y1,zh,(x,y,z)=>{let ins=false,d=1e9;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [ax,ay]=poly[j],[bx,by]=poly[i];
   if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)ins=!ins;const ex=bx-ax,ey=by-ay,t=clamp(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey||1),0,1);d=Math.min(d,Math.hypot(x-ax-ex*t,y-ay-ey*t));}
   if(!ins)return null;const dz=zh-Math.abs(z);if(d+dz<ch)return null;return col(x,y,z,d,dz);});}
// 5단계 기관부 칠: 위 = 본 화이트, 아래 = 그래파이트, 경계에 포인트 선 한 줄, 윤곽 따라 패널 선, 신화 인레이(홈 테두리)
const body5=(F,c,up,port,myth,cut)=>(x,y,z,d,dz)=>{const o=dz<c*1.15;
 if(o&&port&&z>0&&port(x,y))return 0;if(o&&cut&&cut(x,y))return 0;
 if(o&&Math.abs(d-.008)<c*.55)return 0;
 if(o&&F.myth&&myth&&myth(x,y)){const e=c*1.3;return myth(x-e,y)&&myth(x+e,y)&&myth(x,y-e)&&myth(x,y+e)?F.myth:0;}
 const u=up(x,y);if(o&&u&&!up(x,y-c*1.05))return 'acc5';return u?F.rec:F.met;};
// 5단계 총열 덮개: 육각 단면, 비스듬한 코, 관통 환기 홈 사이로 총열
function shroud(P,F,c,x0,x1,y,hT,hB,zh){sculpt(P,[[x0,y-hB],[x0,y+hT],[x1,y+hT],[x1+.004,y+hT*.4],[x1-.022,y-hB]],zh,zh*.85,(x,yy,z,d,dz)=>{
  if(x>x0+.03&&x<x1-.03&&yy>y-hB*.42&&yy<y+hT*.42&&dz<zh*.62&&Math.abs(((((x-x0)+(yy-y)*.45)/.034)%1+1)%1-.5)<.2)return 0;
  if(dz<c*1.15&&Math.abs(d-.007)<c*.55)return 0;return yy>y-.004?F.rec:F.met;});}
// 옆면 얇은 판 (z = ±zs 바깥 한 칸)
function skin(P,x0,y0,x1,y1,zs,m){const c=P.c;for(const s of [-1,1])P.box(x0,y0,s>0?zs-c:-zs,x1,y1,s>0?zs:-zs+c,m);}
// 홈 파기: 옆면 바깥 한 칸을 지움
function slots(P,x0,x1,step,w,y0,y1,zs){const c=P.c;for(let x=x0;x<x1-w;x+=step)for(const s of [-1,1])P.box(x,y0,s>0?zs-c:-zs,x+w,y1,s>0?zs+c:-zs-c,0);}
// 레일 (피카티니): 받침 + 이빨
function rail(P,x0,x1,y,w,m,g){P.box(x0,y,-w,x1,y+.004,w,m);if(g>=2)for(let x=x0+.002;x<x1-.004;x+=.0095)P.box(x,y+.004,-w-.002,x+.0055,y+.009,w+.002,m);else P.box(x0,y+.004,-w,x1,y+.009,w,m);}
const grip=(P,F,g,ax,ay,ux,uy,len,w,zt)=>P.obox(ax,ay,ux,uy,len,w,zt,Math.min(w,zt)*.45,F.fur,(s,n,z)=>{
  if(g>=4&&zt-Math.abs(z)<P.c*1.05&&s>len*.15&&s<len*.85&&checker(s+n,s-n,.006))return [F.fur,null,5];// 스티플링(명암만)
  if(g>=3&&Math.abs(n)>w-P.c*1.1&&s>len*.2&&s<len*.8&&Math.round(s/.018)%2===0)return [F.fur,null,6];// 손가락 홈
  return F.fur;});
const guard=(P,F,x0,x1,y,dep)=>P.path([[x0,y,0],[x0+.006,y-dep,0],[x1-.004,y-dep,0],[x1,y,0]],.0035,F.rec);

/* ===== 몸통 (+x = 총구, 반환 = 장착점) ===== */
const BODY={
 pistol:{wlen:.32,f(P,F,g){const c=P.c;
  P.rbox(0,.085,-.0145,.2,.124,.0145,.004,F.rec,(x,y,z,m)=>{if(g>=3&&x<.05&&x>.012&&Math.abs(z)>.0145-c*1.2&&Math.round(x/.0065)%2===0&&y>.09)return 0;// 뒤 톱니
    if(g>=2&&x>.105&&x<.145&&y>.106&&z>.0145-c*1.2)return 0;return m;});// 배출구
  if(g>=3)P.box(.105,.106,.006,.145,.113,.0125,'brass');
  P.rbox(.012,.058,-.013,.19,.087,.013,.003,F.fur);if(g>=3)for(let x=.13;x<.185;x+=.012)P.box(x,.058,-.0135,x+.006,.064,.0135,F.met);
  grip(P,F,g,.07,.075,-.26,-.97,.15,.017,.015);guard(P,F,.085,.145,.062,.026);P.box(.1,.04,-.003,.106,.062,.003,F.met);
  P.box(.06,.088,.0135,.095,.094,.0165,F.acc);// 포인트: 슬라이드 멈치
  if(F.myth)skin(P,.15,.09,.19,.118,.0145,F.myth);
  return {mx:.2,my:.105,blen:.035,rail:[.03,.17,.124],well:{x:.031,y:-.07,ux:-.26,uy:-.97,grip:1,w:.016,zt:.0135},mh:.05,mw:.03,pins:[[.03,.072,.013],[.17,.072,.013]]};}},
 smg:{wlen:.6,f(P,F,g){const c=P.c;
  if(g<5)P.rbox(.08,.06,-.022,.36,.135,.022,.005,F.rec,(x,y,z,m)=>(g>=2&&x>.2&&x<.25&&y>.1&&y<.125&&z>.022-c*1.2)?0:m);
  else sculpt(P,[[.075,.068],[.075,.128],[.09,.138],[.36,.138],[.368,.128],[.368,.08],[.34,.062],[.262,.062],[.256,.018],[.204,.018],[.2,.062],[.1,.062]],.022,.018,
   body5(F,c,(x,y)=>y>.09+(x-.08)*.05,(x,y)=>x>.2&&x<.25&&y>.1&&y<.125,(x,y)=>x>.1&&x<.19&&y>.105&&y<.13));if(g>=3)P.box(.2,.1,.01,.25,.125,.016,'brass');
  if(g>=3)slots(P,.27,.35,.016,.008,.075,.12,.022);
  rail(P,.1,.34,.135,.011,F.met,g);P.box(.3,.108,.022,.33,.12,.03,F.acc);
  for(const s of [-1,1])P.path([[.08,.12,s*.017],[-.14,.11,s*.017],[-.14,.035,s*.017],[.08,.07,s*.017]],.006,F.met);P.rbox(-.16,.025,-.024,-.134,.125,.024,.004,'rubber');
  grip(P,F,g,.16,.065,-.22,-.975,.12,.016,.016);guard(P,F,.175,.245,.06,.03);P.box(.19,.035,-.003,.196,.06,.003,F.met);
  if(g<5)P.rbox(.205,.02,-.02,.255,.065,.02,.003,F.rec);
  return {mx:.36,my:.1,blen:.16,rail:[.1,.34,.144],well:{x:.23,y:.02},mh:.13,mw:.03,pins:[[.1,.08,.022],[.34,.08,.022],[.265,.045,.02]]};}},
 rifle:{wlen:.95,f(P,F,g){const c=P.c;
  if(g>=5)sculpt(P,[[0,0],[0,.125],[.222,.127],[.222,.062]],.024,.014,(x,y,z,d,dz)=>(x>.035&&x<.19&&y>lerp(0,.062,x/.23)+.022&&y<.1)?null:(dz<c*1.15&&Math.abs(d-.007)<c*.55?0:F.fur));
  else P.fill(0,.0,-.026,.23,.13,.026,(x,y,z)=>{const bot=lerp(.0,.062,x/.23);if(y<bot||y>.125)return null;if(g>=5&&x>.035&&x<.19&&y>bot+.02&&y<.098)return null;const r=.008,dy=Math.min(y-bot,.125-y),dz=.026-Math.abs(z);if(dy<r&&dz<r&&(r-dy)**2+(r-dz)**2>r*r)return null;
    if(g>=3&&y>.1&&x>.04&&x<.17&&Math.abs(z)>.026-c*1.1)return [F.fur,null,10];return F.fur;});
  P.rbox(-.004,.0,-.027,.012,.127,.027,.004,'rubber');if(g>=4)for(let y=.008;y<.12;y+=.01)P.box(-.006,y,-.027,-.002,y+.004,.027,0);
  P.cyl('x',0,.1,0,.017,.2,.24,F.met);
  if(g<5){P.rbox(.22,.022,-.024,.46,.102,.024,.004,F.rec,(x,y,z,m)=>(F.myth&&x>.38&&x<.45&&y>.04&&y<.09&&Math.abs(z)>.024-c*1.1)?((x<.38+c*1.2||x>.45-c*1.2||y<.04+c*1.2||y>.09-c*1.2)?0:F.myth):m);
  P.rbox(.22,.1,-.026,.5,.136,.026,.004,F.rec,(x,y,z,m)=>(g>=2&&x>.3&&x<.37&&y>.105&&y<.128&&z>.026-c*1.2)?0:m);}
  else sculpt(P,[[.212,.045],[.212,.128],[.226,.138],[.5,.138],[.506,.13],[.506,.09],[.47,.07],[.43,.05],[.422,-.014],[.334,-.014],[.326,.02],[.27,.024],[.236,.03]],.025,.02,
   body5(F,c,(x,y)=>y>.058+(x-.22)*.12,(x,y)=>x>.3&&x<.37&&y>.105&&y<.128,(x,y)=>x>.385&&x<.47&&y>.09&&y<.126));
  if(g>=3)P.box(.3,.105,.012,.37,.128,.018,'brass');
  if(g>=3)P.cyl('x',0,.112,.03,.007,.38,.41,F.met);
  rail(P,.23,.5,.136,.012,F.met,g);P.box(.22,.126,-.013,.255,.14,.013,F.acc);
  grip(P,F,g,.3,.03,-.3,-.955,.11,.017,.017);guard(P,F,.315,.38,.025,.026);P.box(.33,.0,-.003,.336,.025,.003,F.met);
  if(g<5)P.rbox(.335,-.006,-.022,.415,.03,.022,.003,F.rec);
  if(g>=5){
   P.cyl('x',0,.112,.03,.0075,.37,.41,F.rec);P.cyl('x',0,.112,.03,.0045,.36,.371,F.met);// 노리쇠 전진기
   P.box(.205,.128,-.016,.225,.136,.016,F.met);P.box(.2,.128,-.02,.208,.136,.02,F.met);// 장전 손잡이
   P.box(.296,.104,.0255,.374,.108,.028,F.met);// 배출구 덮개 경첩
   P.cyl('z',.255,.062,0,.0055,.024,.028,F.met);P.box(.248,.06,.026,.268,.064,.029,F.met);// 조정간
   P.rbox(.42,.05,.024,.432,.062,.028,.002,F.met);// 탄창 멈치
   P.rbox(.335,.07,-.028,.36,.085,-.024,.002,F.met);// 노리쇠 멈치
}
  return {mx:.5,my:.115,blen:.4,rail:[.23,.5,.145],well:{x:.375,y:-.006},mh:.16,mw:.058,pins:[[.24,.04,.024],[.43,.035,.024],[.3,.118,.026]]};}},
 lmg:{wlen:1.15,f(P,F,g){const c=P.c;
  if(g>=5)sculpt(P,[[0,-.005],[0,.135],[.212,.135],[.212,.04]],.03,.016,(x,y,z,d,dz)=>(x>.04&&x<.17&&y>lerp(-.005,.04,x/.21)+.022&&y<.105)?null:(dz<c*1.15&&Math.abs(d-.007)<c*.55?0:F.fur));
  else P.fill(0,-.01,-.03,.21,.14,.03,(x,y,z)=>{const bot=lerp(-.005,.04,x/.21);if(y<bot||y>.135)return null;if(g>=5&&x>.04&&x<.17&&y>bot+.022&&y<.105)return null;const r=.01,dy=Math.min(y-bot,.135-y),dz=.03-Math.abs(z);if(dy<r&&dz<r&&(r-dy)**2+(r-dz)**2>r*r)return null;return F.fur;});
  P.rbox(-.005,-.01,-.031,.012,.137,.031,.004,'rubber');
  if(g>=5)sculpt(P,[[.195,0],[.195,.15],[.215,.165],[.28,.19],[.52,.19],[.56,.165],[.6,.165],[.607,.152],[.607,.012],[.595,0],[.57,0],[.57,-.022],[.44,-.022],[.44,0]],.034,.024,
   body5(F,c,(x,y)=>y>.075+(x-.2)*.06,null,(x,y)=>x>.3&&x<.45&&y>.085&&y<.14,(x,y)=>x>.47&&x<.58&&y>.03&&y<.13&&Math.round(x/.014)%2===0));
  else P.rbox(.2,.0,-.034,.6,.16,.034,.006,F.rec,(x,y,z,m)=>{const side=Math.abs(z)>.034-c*1.2;if(F.myth&&side&&x>.3&&x<.45&&y>.05&&y<.12)return F.myth;if(g>=3&&side&&x>.47&&x<.58&&y>.03&&y<.13&&Math.round(x/.014)%2===0)return 0;return m;});
  if(g<5)P.rbox(.28,.16,-.03,.52,.19,.03,.005,F.rec,(x,y,z,m)=>(g>=3&&y>.18&&Math.round(x/.018)%2===0)?0:m);rail(P,.3,.5,.19,.012,F.met,g);
  for(const x of [.555,.62])P.path([[x,.16,0],[x,.225,0]],.006,F.met);P.rbox(.54,.215,-.013,.64,.238,.013,.006,F.fur);
  P.box(.55,.1,.034,.59,.115,.044,F.acc);
  grip(P,F,g,.3,.0,-.3,-.955,.12,.019,.019);guard(P,F,.315,.39,-.005,.03);P.box(.33,-.03,-.003,.336,-.005,.003,F.met);
  if(g<5)P.rbox(.44,-.022,-.03,.57,.002,.03,.004,F.rec);
  for(const s of [-1,1]){P.seg(.59,.03,s*.012,.62,-.08,s*.06,.008,F.met);P.seg(.62,-.08,s*.06,.64,-.17,s*.085,.006,'steel');P.ell(.642,-.175,s*.087,.01,.005,.01,'rubber');}
  return {mx:.6,my:.09,blen:.48,rail:[.3,.5,.199],well:{x:.505,y:-.022},mh:.14,mw:.09,pins:[[.23,.03,.034],[.57,.02,.034],[.23,.13,.034]]};}}};

/* ===== 총열 (피해) ===== */
function bore(P,x,y,r,len){P.cyl('x',0,y,0,r,x-len,x+.001,0);}
const BARREL={
 barrel(P,S,F,g,hm){const x0=S.mx,y=S.my,L=S.blen,c=P.c;
  if(L>.1){if(g>=5)shroud(P,F,c,x0,x0+L*.64,y,.03,.036,.028);else P.rbox(x0,y-.034,-.027,x0+L*.62,y+.03,.027,.006,F.rec,(x,yy,z,m)=>(g>=3&&Math.abs(z)>.027-c*1.2&&yy>y-.022&&yy<y+.012&&Math.abs(((x-x0)/.03)%1-.5)<.22)?0:m);
   rail(P,x0,x0+L*.62,y+.03,.012,F.met,g);
   if(g>=5){P.cyl('x',0,y,0,.0105,x0,x0+L,hm||F.met,0,(x,an,d)=>(d>.0105-c*1.1&&x>x0+L*.66&&Math.abs(((an/(Math.PI*2)*6)%1+1)%1-.5)<.17)?0:(hm||F.met));}
   else P.cyl('x',0,y,0,.008,x0,x0+L,hm||F.met);P.box(x0+L*.64,y,-.008,x0+L*.68,y+.045,.008,F.met);}
  else P.box(x0,y-.012,-.0145,x0+L,y+.019,.0145,F.rec);
  const b0=L>.1?x0+L:x0+L,bl=L>.1?.05:.025,R=L>.1?.017:.012;
  P.cyl('x',0,y,0,R,b0,b0+bl,F.met,0,(x,an,d)=>(g>=2&&Math.abs(((x-b0)/(bl/3))%1-.5)<.22&&Math.abs(Math.sin(an))>.55&&d>R*.45)?0:F.met);bore(P,b0+bl,y,R*.4,bl*.6);},
 shotgun(P,S,F,g,hm){const x0=S.mx,y=S.my,L=Math.max(S.blen,.06),c=P.c;
  P.cyl('x',0,y,0,.016,x0,x0+L,hm||F.met);P.cyl('x',0,y-.03,0,.012,x0,x0+L*.85,F.met);
  if(L>.1)P.rbox(x0+L*.15,y-.05,-.022,x0+L*.6,y-.01,.022,.008,F.fur,(x,yy,z,m)=>(g>=2&&Math.abs(((x-x0)/.014)%1-.5)<.2&&yy<y-.035)?0:m);
  const e=x0+L;for(let i=0;i<6;i++)P.cyl('x',0,y,0,.018+i*.0035,e+i*.01,e+(i+1)*.01,F.met);bore(P,e+.06,y,.015,.05);
  if(g>=3)P.box(e+.045,y+.034,-.003,e+.05,y+.042,.003,F.met);},
 sniper(P,S,F,g,hm){const x0=S.mx,y=S.my,L=S.blen*1.3+.05,c=P.c;
  P.cyl('x',0,y,0,.014,x0,x0+L,hm||F.met,0,(x,an,d)=>(g>=3&&d>.014-c*1.1&&Math.abs(((an/(Math.PI*2)*6)%1+1)%1-.5)<.16&&x>x0+L*.35)?[hm||F.met,null,5]:(hm||F.met));
  if(L>.15)if(g>=5)shroud(P,F,c,x0,x0+L*.34,y,.024,.03,.024);else P.cyl('x',0,y,0,.024,x0,x0+L*.32,F.rec,.016,(x,an)=>(g>=3&&Math.abs(((x-x0)/.025)%1-.5)<.2&&Math.abs(Math.cos(an))<.5)?0:F.rec);
  const e=x0+L;P.cyl('x',0,y,0,.022,e,e+.12,F.rec,0,(x,an,d)=>(g>=2&&Math.abs(((x-e)/.02)%1-.5)<.12&&d>.019)?0:F.rec);bore(P,e+.12,y,.007,.03);},
 grenade(P,S,F,g,hm){const x0=S.mx,y=S.my,L=Math.max(S.blen*.85,.08),c=P.c;
  P.cyl('x',0,y,0,.032,x0,x0+L,hm||F.met);for(let x=x0+.02;x<x0+L-.01;x+=Math.max(.04,L/5))P.cyl('x',0,y,0,.035,x,x+.008,F.rec);
  bore(P,x0+L,y,.024,Math.min(.06,L*.5));P.box(x0+.01,y+.03,-.006,x0+.03,y+.07,.006,F.met);if(g>=3)for(let k=0;k<3;k++)P.box(x0+.012,y+.04+k*.01,.006,x0+.028,y+.043+k*.01,.008,F.rec);}};

/* ===== 탄창 (장탄·연사): 탄 종류 = 모양 + 띠 색 ===== */
const MAG={
 ap:{band:'tSteel',shape:'box',k:1},incend:{band:'tOrange',shape:'curve',k:1.1},explo:{band:'tRed',shape:'fat',k:.75},shock:{band:'tCyan',shape:'drum',k:1}};
function buildMag(P,S,F,g,id){const w=S.well,T=MAG[id],c=P.c,mh=S.mh*T.k,mw=S.mw,bodyM=g===1?'iron':F.fur;
 if(w.grip){const len=mh*(id==='explo'?.5:id==='shock'?.9:id==='incend'?.75:.45);P.obox(w.x,w.y,w.ux,w.uy,len,w.w,w.zt,.003,bodyM,(s)=>s>len-.007?F.met:(s>len-.014?T.band:bodyM));
  if(id==='shock')P.ell(w.x+w.ux*len,w.y+w.uy*len-.012,0,.02,.018,.014,F.met);return;}
 const top=w.y+.01,rib=(x,y,z,m)=>(g>=3&&Math.abs(((y-top)/.014)%1-.5)<.12&&Math.abs(z)>.016-c*1.1)?[m,null,5]:m;
 if(T.shape==='box'){P.rbox(w.x-mw/2,top-mh,-.017,w.x+mw/2,top,.017,.003,bodyM,rib);P.rbox(w.x-mw/2-.003,top-mh-.008,-.019,w.x+mw/2+.003,top-mh+.002,.019,.002,F.met);P.box(w.x-mw/2,top-mh+.004,.017,w.x+mw/2,top-mh+.012,.0185,T.band);}
 if(T.shape==='fat'){const W=mw*1.4;P.rbox(w.x-W/2,top-mh,-.023,w.x+W/2,top,.023,.004,bodyM,rib);P.rbox(w.x-W/2-.003,top-mh-.009,-.025,w.x+W/2+.003,top-mh+.002,.025,.003,F.met);P.box(w.x-W/2,top-mh*.5,.023,w.x+W/2,top-mh*.5+.01,.0245,T.band);}
 if(T.shape==='curve'){const H=mh*1.05;P.fill(w.x-mw,top-H-.01,-.017,w.x+H*.5+mw,top,.017,(x,y,z)=>{const t=clamp((top-y)/H,0,1),cx=w.x+.42*H*t*t;if(Math.abs(x-cx)>mw/2*(1+.08*t)||y<top-H)return null;
   if(t>.86)return F.met;if(t>.74&&t<.8&&z>.017-c*1.1)return T.band;return rib(x,y,z,bodyM);});}
 if(g>=5&&T.shape!=='drum'){const W=T.shape==='fat'?mw*1.4:mw,zs=T.shape==='fat'?.023:.017,y0=top-mh+.022,y1=top-.025,cx=T.shape==='curve'?null:w.x;
  P.fill(w.x-W,y0,zs-c*1.6,w.x+mh*.5+W,y1,zs+c,(x,y,z)=>{const t=clamp((top-y)/(mh*1.05),0,1),xc=cx==null?w.x+.42*mh*1.05*t*t:cx;if(Math.abs(x-xc)>.0055)return null;
   if(z>zs-c*.6)return 0;return Math.abs(((y-y0)/.0095)%1-.5)<.14?['brass',0]:'brass';});}
 if(T.shape==='drum'){const R=mh*.42,cy=top-mh*.25-R;P.rbox(w.x-mw/2,cy,-.016,w.x+mw/2,top,.016,.003,bodyM);P.cyl('z',w.x,cy,0,R,-.032,.032,bodyM);
  for(const s of [-1,1])P.cyl('z',w.x,cy,0,R+.002,s>0?.026:-.032,s>0?.032:-.026,T.band,R-.008);P.cyl('z',w.x,cy,0,R*.35,.031,.036,F.met);}}

/* ===== 조준점 (정확도·사거리) ===== */
const SIGHT={
 iron(P,S,F,g){const [x0,x1,y]=S.rail;P.rbox(x0+.004,y,-.012,x0+.026,y+.03,.012,.003,F.met);P.cyl('x',0,y+.022,0,.007,x0+.002,x0+.028,0);
  P.rbox(x1-.024,y,-.009,x1-.004,y+.014,.009,.003,F.met);P.box(x1-.016,y+.014,-.002,x1-.012,y+.032,.002,F.met);for(const s of [-1,1])P.box(x1-.02,y+.014,s*.006,x1-.008,y+.028,s*.009,F.met);},
 dot(P,S,F,g){const [x0,x1,y]=S.rail,m=(x0+x1)/2,k=clamp((x1-x0)/.25,.6,1),hw=.034*k;P.rbox(m-hw,y,-.014,m+hw,y+.012,.014,.003,F.met);
  P.rbox(m-hw,y+.008,-.017,m+hw,y+.05,.017,.005,F.rec);P.fill(m-hw-.01,y+.016,-.012,m+hw+.01,y+.044,.012,(x,yy,z)=>Math.abs(x-m)<.002?(Math.abs(yy-y-.03)<.003&&Math.abs(z)<.003?'red':'glass'):0);
  if(g>=3)P.cyl('z',m,y+.03,0,.006,.017,.022,F.met);},
 scope(P,S,F,g){const [x0,x1,y]=S.rail,m=(x0+x1)/2,k=clamp((x1-x0)/.25,.5,1.1),h=y+.04,hl=.1*k;
  for(const dx of [-.045*k,.045*k]){P.rbox(m+dx-.009,y,-.014,m+dx+.009,h,.014,.003,F.met);}
  P.cyl('x',0,h,0,.015,m-hl,m+hl,F.rec);P.cyl('x',0,h,0,.022,m+hl,m+hl+.05*k,F.rec);P.cyl('x',0,h,0,.0195,m-hl-.045*k,m-hl,F.rec);
  P.cyl('x',0,h,0,.018,m+hl+.05*k-.002,m+hl+.05*k+.001,'glass');P.cyl('x',0,h,0,.015,m-hl-.045*k-.001,m-hl-.045*k+.002,'glass');
  P.cyl('y',m,0,0,.009,h,h+.026,F.met);P.cyl('z',m,h,0,.008,.015,.04,F.met);if(g>=3){P.cyl('y',m,0,0,.0105,h+.016,h+.026,F.rec);P.cyl('z',m,h,0,.0095,.03,.04,F.rec);}},
 laser(P,S,F,g){const [x0,x1,y]=S.rail,m=(x0+x1)/2;P.rbox(m-.035,y,-.014,m+.025,y+.03,.014,.004,F.rec);P.cyl('x',0,y+.015,0,.007,m+.025,m+.034,F.met);P.cyl('x',0,y+.015,0,.0045,m+.033,m+.0345,'red');
  if(g>=2)P.box(m-.02,y+.03,-.006,m-.006,y+.034,.006,F.met);}};

/* ===== 5단계 마감: 두꺼운 부품 모서리 45° 모따기, 폴리머 카본 능직, 신화 재료 다마스커스 물결 (모두 명암만, 무광) ===== */
function finish5(M){const D=[1,-1,1024,-1024,1048576,-1048576],del=[];
 const deep=(k,d)=>M.has(k-d)&&M.has(k-2*d)&&M.has(k-3*d);
 for(const k of M.keys()){const ex=D.map(d=>!M.has(k+d));let hit=false;
  for(let a=0;a<6&&!hit;a++)if(ex[a]&&deep(k,D[a]))for(let b=(a|1)+1;b<6;b++)if(ex[b]&&deep(k,D[b])){hit=true;break;}
  if(hit)del.push(k);}
 for(const k of del)M.delete(k);
 const PB=MI.polyb,MY=MI.myth;
 for(const [k,v] of M){const m=v&255;if(m!==PB&&m!==MY)continue;if(v>>11&15)continue;const x=k%1024,y=Math.floor(k/1024)%1024,z=Math.floor(k/1048576);
  const sh=m===PB?(((x+y+z)>>1)&1?7:9):Math.round(8+4*Math.sin(x*.7+2.6*Math.sin(y*.38+z*.25)));M.set(k,(v&~(15<<11))|(S8(sh)<<11));}}

/* ===== 조립 · 캐시 ===== */
const cache=new Map();
function buildGun(ids,g,heat){const hs=heat>=.7?2:heat>=.3?1:0,key=[ids.body,ids.muzzle,ids.ammo,ids.sight,g,hs].join();if(cache.has(key))return cache.get(key);
 const B=BODY[ids.body],c=B.wlen/WRES[g],P=Painter(g,c),F=FIN[g];const S=B.f(P,F,g);
 if(BARREL[ids.muzzle])BARREL[ids.muzzle](P,S,F,g,hs?['','heat1','heat2'][hs]:null);if(MAG[ids.ammo])buildMag(P,S,F,g,ids.ammo);if(SIGHT[ids.sight])SIGHT[ids.sight](P,S,F,g);
 if(g>=5){for(const [x,y,zs] of S.pins||[])P.cyl('z',x,y,0,.0042,-zs-.0016,zs+.0016,F.met);finish5(P.M);}
 if(g<=2)for(let gap=3-g;gap>=1;gap--){const M=P.M,add=[];for(const [k,v] of M)for(const d of [1,1024,1048576]){if(M.has(k+d))continue;let e=0;for(let j=2;j<=gap+1;j++)if(M.has(k+j*d)){e=j;break;}if(e)for(let j=1;j<e;j++)add.push([k+j*d,v]);}for(const [k,v] of add)if(!M.has(k))M.set(k,v);}
 const r=mesh(P.M,g,c);r.geo.computeBoundingBox();const ctr=new V3(),sz=new V3();r.geo.boundingBox.getCenter(ctr);r.geo.boundingBox.getSize(sz);
 // 총구 끝: 가장 앞(+x) 2칸 안 칸들의 평균 높이
 let mx=-1e9;for(const k of P.M.keys()){const x=k%1024-512;if(x>mx)mx=x;}let ty=0,tz=0,tn=0;
 for(const k of P.M.keys()){const x=k%1024-512;if(x>=mx-2){ty+=Math.floor(k/1024)%1024-512;tz+=Math.floor(k/1048576)-512;tn++;}}
 const tip=new V3((mx+1)*c,(ty/tn+.5)*c,(tz/tn+.5)*c);
 // 조각 목록 [x,y,z,r,g,b]: 메쉬 면(삼각형 2개 = 꼭짓점 6개)마다 가운데 점과 색 (작업대 강화 연출이 흩뿌리는 점)
 const pa=r.geo.attributes.position.array,ca=r.geo.attributes.color.array,cells=[];
 for(let i=0;i+17<pa.length;i+=18){let x=0,y=0,z=0;for(let j=0;j<18;j+=3){x+=pa[i+j];y+=pa[i+j+1];z+=pa[i+j+2];}cells.push(x/6,y/6,z/6,ca[i],ca[i+1],ca[i+2]);}
 const out={geo:r.geo,size:sz,ctr,tip,cells,tris:r.tris,vox:r.vox,c,S:{mx:S.mx,my:S.my,blen:S.blen,wlen:B.wlen}};if(cache.size>24){const k0=cache.keys().next().value;cache.get(k0).geo.dispose();cache.delete(k0);}cache.set(key,out);return out;}

// 파츠 하나만 (작업대 그림): 소총 몸통이 정하는 자리(S)만 빌려서 그 파츠만 칠함
function buildPart(id,slot,g){const B=BODY.rifle,c=B.wlen/WRES[g],F=FIN[g],S=B.f(Painter(g,c),F,g),P=Painter(g,c);
 if(slot==='muzzle'&&BARREL[id])BARREL[id](P,S,F,g,null);else if(slot==='ammo'&&MAG[id])buildMag(P,S,F,g,id);else if(slot==='sight'&&SIGHT[id])SIGHT[id](P,S,F,g);
 if(!P.M.size)return null;return {geo:mesh(P.M,g,c).geo};}
window.GUN3D={buildGun,buildPart,FIN,BODY,WRES,BARREL,MAG,SIGHT,buildMag,finish5};// BARREL~finish5: 손맛(feel.js)이 탄창·총열·슬라이드를 따로 움직이려고 부품별로 칠할 때 씀
})();
