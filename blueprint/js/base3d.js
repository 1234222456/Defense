/* 원본 base_bp/build3d.js, 손으로 고치지 말 것 (tools/patch_base_0.js 가 복사) */
/* 기지 도면 3D — 사각→팔각 기지, 벽·총안·문, 방어시설·편의시설.
   vox3d.js의 붓(Painter)과 구움(mesh: AO·해 그림자·하늘빛)을 그대로 쓴다. 화기 단계 = 나무 → 돌 기초+판자 → 헤스코 → 콘크리트 T월 → 장갑 복합벽.
   무광, 포인트 색은 단계 색 깃발(2~4단계)과 5단계 띠 한 줄뿐. */
(function(){'use strict';
if(!window.GV||!GV.Painter)return;
const {Painter,mesh,S8}=GV,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(a,b)=>(((a*73856093)^(b*19349663))>>>0);
const ACC=[null,'canvas','acc2','acc3','acc4','acc5'];
// 돌 쌓기: 줄 높이 bh, 돌 길이 bw, 줄마다 반 칸 어긋남. 칸이 작을 때만 줄눈, 크면 돌마다 명암만 (규칙, 잡티 없음)
const blk=(c,m,bw,bh)=>(u,y)=>{const row=Math.floor(y/bh),uu=u/bw+(row%2?.5:0),col=Math.floor(uu);
  if(c<=bh/2.5&&(y/bh-row<c/bh*1.05||uu-col<c/bw*1.05))return 'mortar';return [m,null,S8(8+(hash(col+50,row+50)%5)-2)];};
// 정k각형 거리 (꼭짓점 각 i·2π/k), k=0이면 원
const ngd=(x,z,k)=>{if(!k)return Math.hypot(x,z);let m=-1e9;for(let i=0;i<k;i++){const a=(i+.5)*TAU/k;m=Math.max(m,x*Math.cos(a)+z*Math.sin(a));}return m/Math.cos(Math.PI/k);};

/* 로컬 좌표 붓: 원점 (ox,oz), 각 ang 회전 (로컬 x → 세계 (cos,sin), 로컬 +z → 세계 (−sin,cos)) */
function Lc(P,ox,oz,ang,oy){oy=oy||0;const co=Math.cos(ang),si=Math.sin(ang),c=P.c;
  const W=(x,z)=>[ox+x*co-z*si,oz+x*si+z*co];
  const fill=(x0,y0,z0,x1,y1,z1,fn)=>{const e=c*.52;if(x1-x0<2*e){const m=(x0+x1)/2;x0=m-e;x1=m+e;}if(z1-z0<2*e){const m=(z0+z1)/2;z0=m-e;z1=m+e;}// 한 칸보다 얇으면 한 칸으로
    const p=[W(x0,z0),W(x1,z0),W(x0,z1),W(x1,z1)],xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
    P.fill(Math.min(...xs)-c,oy+y0,Math.min(...zs)-c,Math.max(...xs)+c,oy+y1,Math.max(...zs)+c,(wx,wy,wz)=>{const dx=wx-ox,dz=wz-oz,lx=dx*co+dz*si,lz=-dx*si+dz*co;
      if(lx<x0||lx>x1||lz<z0||lz>z1)return null;const r=fn(lx,wy-oy,lz);return r&&P.rm?P.rm(r):r;});};
  // 가는 둥근 부품은 반지름을 0.72칸 이상으로: 어느 각도로 놓여도 칸 중심을 하나는 잡음
  const L={c,t:P.t,P,W,ang,oy,fill,
    box:(x0,y0,z0,x1,y1,z1,m)=>fill(x0,y0,z0,x1,y1,z1,()=>m),
    clear:(x0,y0,z0,x1,y1,z1)=>fill(x0,y0,z0,x1,y1,z1,()=>0),
    post:(x,z,r,y0,y1,m,tip)=>{r=Math.max(r,c*.72);fill(x-r,y0,z-r,x+r,y1,z+r,(lx,ly,lz)=>{const k=tip&&ly>y1-tip?Math.max(.2,(y1-ly)/tip):1;return (lx-x)**2+(lz-z)**2<=r*r*k*k?m:null;});},
    beamX:(y,z,r,x0,x1,m)=>{r=Math.max(r,c*.72);fill(x0,y-r,z-r,x1,y+r,z+r,(lx,ly,lz)=>(ly-y)**2+(lz-z)**2<=r*r?m:null);},
    beamZ:(x,y,r,z0,z1,m)=>{r=Math.max(r,c*.72);fill(x-r,y-r,z0,x+r,y+r,z1,(lx,ly,lz)=>(lx-x)**2+(ly-y)**2<=r*r?m:null);},
    ell:(x,y,z,rx,ry,rz,m)=>{rx=Math.max(rx,c*.51);ry=Math.max(ry,c*.51);rz=Math.max(rz,c*.51);fill(x-rx,y-ry,z-rz,x+rx,y+ry,z+rz,(a,b,d)=>((a-x)/rx)**2+((b-y)/ry)**2+((d-z)/rz)**2<=1?m:null);},
    seg:(a,b,r,m)=>{const [ax,ay,az]=a,[bx,by,bz]=b,dx=bx-ax,dy=by-ay,dz=bz-az,LL=dx*dx+dy*dy+dz*dz||1e-9;r=Math.max(r,c*.72);
      fill(Math.min(ax,bx)-r,Math.min(ay,by)-r,Math.min(az,bz)-r,Math.max(ax,bx)+r,Math.max(ay,by)+r,Math.max(az,bz)+r,(x,y,z)=>{const t=clamp(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/LL,0,1),ex=x-ax-dx*t,ey=y-ay-dy*t,ez=z-az-dz*t;return ex*ex+ey*ey+ez*ez<=r*r?m:null;});},
    // 정k각 기둥 (탑): th>0이면 속이 빈 껍데기. fn(x,y,z,바깥면까지 거리, 각도)
    ngon:(x,z,r,k,y0,y1,th,fn)=>fill(x-r,y0,z-r,x+r,y1,z+r,(lx,ly,lz)=>{const d=ngd(lx-x,lz-z,k);if(d>r)return null;if(th&&d<r-th&&ly>y0+th)return null;return fn(lx,ly,lz,r-d,Math.atan2(lz-z,lx-x));}),
    sub:(lx,lz,a2,ly)=>{const [wx,wz]=W(lx,lz);return Lc(P,wx,wz,ang+(a2||0),oy+(ly||0));}};
  return L;}
// 늘어진 깃발 (제비꼬리): 바깥면 z에 붙음
function banner(L,x,y1,len,w,z,m){L.fill(x-w/2,y1-len,z,x+w/2,y1,z+.05,(xx,y)=>{const v=y-(y1-len),dx=Math.abs(xx-x);return v<.32*(1-dx/(w/2))?null:m;});L.beamX(y1+.03,z+.02,.03,x-w/2-.06,x+w/2+.06,'wood');}

/* ===== 벽 (변 하나, 로컬 x 0→s, +z 바깥) =====
   화기 계열 3단계부터 현대전: 헤스코 방벽 → 콘크리트 T월 + 윤형 철조망 → 장갑 복합벽 (총 5등급처럼 본/그라파이트 두 톤 + 나뉜 선에 포인트 한 줄) */
const WH=[0,2.7,2.9,2.95,3.3,3.6];
// 모래주머니 한 줄 (x0→x1, 중심 높이 y, 깊이 z). off면 반 자루 어긋남
function bags(L,x0,x1,y,z,off){const k=Math.max(1,Math.round((x1-x0)/.5)),w=(x1-x0)/k;
  for(let i=off?-.5:0;i<k;i++){const a=Math.max(x0,x0+w*i),b=Math.min(x1,x0+w*(i+1));if(b-a<.12)continue;
    L.ell((a+b)/2,y,z,(b-a)*.53,.1,.17,['fde',null,S8(7+hash(Math.round(a*20)+90,Math.round(y*20+z*7)+90)%4)]);}}
// 헤스코: 1m 철망 바구니 + 흙. 바구니 경계 = 철망 기둥, 칸이 작으면 면에 철망 격자
const hesco=(c,x0,y0,z0,z1,top)=>(x,y,z)=>{const u=x-x0,i=Math.floor(u),fu=u-i,v=y-y0,j=Math.floor(v/1.3),fv=v-j*1.3;
  if(fu<c*1.05||fv<c*1.05)return ['steel',null,S8(7)];
  const sz=z>z1-c*1.1||z<z0+c*1.1,st=y>top-c*1.1;
  if(st&&!sz&&fu>.07&&fu<.93)return 'dirt';
  if((sz||st)&&c<=.12&&(((fu/.333)%1)<c/.333*1.05||((fv/.325)%1)<c/.325*1.05))return ['steel',null,S8(6)];
  return ['sand',null,S8(8+(hash(i+60,j+60)%3)-1)];};
// 콘크리트 T월 판: 폭 pw, 판마다 명암, 이음매 어둡게, 위 모서리 깎음, 판 하나 걸러 부대 표식(포인트)
const tpanel=(c,H,pw,x0,acc)=>(x,y,z)=>{const az=Math.abs(z),tp=y-(H-.1);if(tp>0&&tp>.17-az)return null;
  const u=x-x0,i=Math.floor(u/pw),fu=u-i*pw;if(fu<c*1.05)return ['concrete2',null,S8(6)];
  if(acc&&z>.17-c*1.1&&i%2===0&&Math.abs(fu-pw/2)<.16&&Math.abs(y-2.55)<.09)return acc;
  return ['concrete',null,S8(7+hash(i+40,7)%3)];};
const tfoot=(L,x0,x1)=>L.fill(x0,0,-.75,x1,.45,.75,(x,y,z)=>y<.2+(.75-Math.abs(z))/.58*.25?['concrete2',null,S8(8)]:null);
// 윤형 철조망: x0→x1 나선
function coilX(L,x0,x1,y0,z0,r,p,m){for(let x=x0;x<x1-p*.5;x+=p){let q=null;for(let i=0;i<=8;i++){const a=i/8*TAU,pt=[x+i/8*p,y0+Math.sin(a)*r,z0+Math.cos(a)*r];if(q)L.seg(q,pt,.012,m);q=pt;}}}
// 장갑 복합벽 겉면: 아래 그라파이트 · 위 본, 나뉜 선(2.2m)에 포인트 한 줄, 모듈 폭 mw, 바깥 위 모서리 45°, 두께 ±d
const skin5=(c,mw,H,d,x0)=>(x,y,z)=>{if(y+z>H+d-.3)return null;
  const fu=(((x-x0)/mw)%1+1)%1*mw,o=z>d-c*1.1,n=z<-d+c*1.1;
  if(fu<c*1.05)return ['graphite',null,S8(6)];
  if((o||n)&&Math.abs(y-2.2)<c*.55)return 'acc5';
  if(y<2.2)return 'graphite';
  if((o||n)&&(fu<.1||fu>mw-.1||y>H-.38))return ['bone',null,S8(7)];
  return 'bone';};
function wall(L,t,s,ports){const c=L.c;
  if(t===1){let i=0;for(let x=.17;x<s;x+=.34,i++)L.post(x,0,.2,0,2.7+(i%3-1)*.1,['wood',null,i%2?6:9],.38);
    L.beamX(.8,-.27,.07,0,s,'wood');L.beamX(2.0,-.27,.07,0,s,'wood');
    for(const xp of ports){L.fill(xp-.55,1.25,-.4,xp+.55,1.85,.4,(x,y,z)=>z>-.2?0:null);L.box(xp-.62,1.19,-.3,xp+.62,1.25,.2,'plank');}}
  if(t===2){const H=2.9,B=blk(c,'stone2',.5,.3);L.fill(0,0,-.26,s,.9,.26,(x,y)=>B(x,y));
    L.fill(0,.9,-.15,s,H,.15,x=>((x/.25)%1)<c/.25*1.05?['plank',null,6]:'plank');L.box(0,H,-.2,s,H+.14,.2,'wood');
    for(let x=1;x<s;x+=2)L.box(x-.1,.9,-.32,x+.1,H,-.15,'wood');
    for(const xp of ports){L.clear(xp-.55,1.25,-.3,xp+.55,1.85,.3);for(const [a,b,d,e] of [[-.62,1.18,.62,1.25],[-.62,1.85,.62,1.92],[-.62,1.25,-.55,1.85],[.55,1.25,.62,1.85]])L.box(xp+a,b,.15,xp+d,e,.21,'wood');}}
  if(t===3){const T=1.3;// 헤스코 2단 (위 단은 반 칸 어긋남) + 모래주머니 흉벽
    L.fill(0,0,-.55,s,T,.55,hesco(c,0,0,-.55,.55,T));L.fill(0,T,-.45,s,2*T,.45,hesco(c,.5,T,-.45,.45,2*T));
    bags(L,0,s,2*T+.1,.24,false);bags(L,0,s,2*T+.28,.24,true);
    for(const xp of ports){L.clear(xp-.55,1.25,-.46,xp+.55,1.85,.46);L.fill(xp-.63,1.17,.4,xp+.63,1.93,.52,(x,y)=>Math.abs(x-xp)<.55&&y>1.25&&y<1.85?null:'iron');}}
  if(t===4){const H=3.3;tfoot(L,0,s);L.fill(0,.45,-.17,s,H,.17,tpanel(c,H,1.2,0,'acc4'));
    for(let x=.3;x<s;x+=.6)L.box(x-.04,H-.02,-.03,x+.04,H+.1,.03,'steel');// 들어 올리는 고리
    coilX(L,.05,s,H+.32,0,.25,.3,'steel');
    for(const xp of ports){L.clear(xp-.55,1.25,-.18,xp+.55,1.85,.18);// 강철 총안 틀 + 위로 들린 덮개
      L.fill(xp-.63,1.17,.17,xp+.63,1.93,.3,(x,y)=>Math.abs(x-xp)<.55&&y>1.25&&y<1.85?null:'graphite');
      L.fill(xp-.62,1.93,.3,xp+.62,2.32,.7,(x,y,z)=>Math.abs((y-1.93)-(z-.3))<.05?'graphite':null);}}
  if(t===5){const H=3.6,d=.4;
    L.fill(0,0,-.5,s,1.0,.62,(x,y,z)=>y+z>1.42?null:'concrete');// 기단, 바깥 모서리 45°
    L.fill(0,1.0,-d,s,H,d,skin5(c,1.5,H,d,0));L.box(0,H,-d,s,H+.08,-d+.12,'graphite');
    for(const x of [s*.25,s*.75]){L.post(x,-.25,.03,H,H+.55,'graphite');L.box(x-.09,H+.55,-.33,x+.09,H+.68,-.1,'bone');L.box(x-.04,H+.58,-.1,x+.04,H+.65,-.07,'glass');}// 감시 카메라
    for(const xp of ports)L.fill(xp-.75,1.05,-d-.01,xp+.75,2.05,.62,(x,y,z)=>{const dx=Math.abs(x-xp),dy=Math.abs(y-1.55),k=clamp((z+d)/(2*d),0,1);
      if(dx<.58-k*.06&&dy<.3-k*.03)return 0;if(z<=d)return null;const e=z-d;return dx<.74-e*.8&&dy<.48-e*.8?'graphite':null;});}}

/* ===== 문 (변 하나를 대신함) ===== */
function gate(L,t,s){const c=L.c,mid=s/2,GW=t===5?1.25:1.1,top=dx=>t<=2?2.6:t===5?2.8:3.0;
  wall(L,t,s,[]);
  if(t===3)for(const s2 of [-1,1]){const x0=s2<0?mid-GW-1:mid+GW;L.fill(x0,0,-.55,x0+1,3.9,.55,hesco(c,x0,0,-.55,.55,3.9));bags(L,x0,x0+1,4.0,.24,false);bags(L,x0,x0+1,4.0,-.24,true);}
  if(t===4)for(const s2 of [-1,1]){const x0=s2<0?mid-GW-1.2:mid+GW;L.fill(x0,.45,-.17,x0+1.2,4.3,.17,tpanel(c,4.3,1.2,x0,null));}
  if(t===5){const d=.5,x0=mid-GW-1;L.fill(x0,0,-d,mid+GW+1,4.4,d,(x,y,z)=>y<1?'concrete':skin5(c,1,4.4,d,x0)(x,y,z));}
  L.fill(mid-GW,0,-.9,mid+GW,t===4?4.0:3.4,1.0,(x,y)=>y<top(x-mid)||t===4?0:null);
  const door=(fn)=>L.fill(mid-GW+.02,0,-.06,mid+GW-.02,3.3,.06,(x,y,z)=>y<top(x-mid)?fn(x,y,z):null);
  if(t===1){door((x,y)=>Math.abs(x-mid)<c*.6?0:(Math.abs(y-.45)<.07||Math.abs(y-2.1)<.07)?'wood':'plank');
    L.fill(mid-GW,.45,.06,mid+GW,2.1,.12,(x,y)=>{const u=Math.abs(x-mid)/GW;return Math.abs((y-.45)/1.65-u)<.06?'wood':null;});L.beamX(2.72,0,.18,mid-1.5,mid+1.5,'wood');}
  if(t===2){door((x,y)=>Math.abs(x-mid)<c*.6?0:(Math.abs(y-.5)<.06||Math.abs(y-2.1)<.06)?'iron':'plank');
    for(const s2 of [-1,1])L.box(mid+s2*GW-.15,0,-.22,mid+s2*GW+.15,3,.22,'wood');L.box(mid-GW-.3,2.6,-.24,mid+GW+.3,3,.24,'wood');
    L.fill(mid-1.7,3,-.8,mid+1.7,3.95,.8,(x,y,z)=>y-3<(.8-Math.abs(z))*1.2?'shingle':null);banner(L,mid-1.75,2.75,1.1,.55,.27,'acc2');}
  if(t===3){const sp=Math.max(.18,c*2.2);// 강관 철문 두 짝: 테두리 + 가운데 띠 + 빗장 + 세로 살
    door((x,y)=>{if(y>2.6)return null;const u=Math.abs(x-mid);if(u<c*.6)return 0;if(u>GW-.1||u<.1||y<.12||y>2.48||Math.abs(y-1.3)<.05)return 'iron';
      if(Math.abs((GW-u)/GW*2.36+.12-y)<.06)return 'iron';return ((u/sp)%1)<c/sp*1.05?'steel':null;});
    L.box(mid-GW-.5,3.35,-.1,mid+GW+.5,3.55,.1,'steel');L.box(mid-.42,3.05,.1,mid+.42,3.33,.14,'acc3');}
  if(t===4){door((x,y)=>y>2.8?null:(((y/.4)%1)<c/.4*1.05?['steel',null,S8(6)]:'steel'));L.box(mid-GW,2.8,-.12,mid+GW,2.95,.12,'graphite');// 미닫이 강철문 + 차단봉
    L.box(mid-GW-.55,0,1.15,mid-GW-.25,1.05,1.45,'graphite');L.fill(mid-GW-.3,.95,1.25,mid+GW+.2,1.07,1.35,x=>Math.floor((x-mid+GW+.3)/.4)%2?'bone':'acc4');}
  if(t===5){door((x,y,z)=>{if(Math.abs(x-mid)<c*.6)return 0;if(z>.06-c*1.1&&Math.abs(y-1.2)<.05)return 'acc5';return z>.06-c*1.1&&Math.abs((y/.45)%1)<c/.45*1.05?0:'graphite';});
    L.fill(mid-GW-.14,0,.5,mid+GW+.14,2.94,.62,(x,y)=>Math.abs(x-mid)>GW||y>2.8?'graphite':null);
    L.box(mid-.1,3.2,.5,mid+.1,3.36,.7,'bone');L.box(mid-.05,3.24,.7,mid+.05,3.32,.73,'glass');}}

/* ===== 망루 (모서리, 로컬 +z 바깥) ===== */
function tower(L,t){const c=L.c;
  if(t===1){for(const x of [-.8,.8])for(const z of [-.8,.8])L.post(x,z,.13,0,4.2,'wood',.25);
    L.box(-1.02,3.2,-1.02,1.02,3.32,1.02,'plank');for(const y of [3.62,3.95]){L.beamX(y,1,.06,-1,1,'wood');L.beamX(y,-1,.06,-1,1,'wood');L.beamZ(1,y,.06,-1,1,'wood');L.beamZ(-1,y,.06,-1,1,'wood');}
    for(const x of [-.25,.25])L.box(x-.04,0,-1.18,x+.04,3.3,-1.1,'wood');for(let y=.3;y<3.2;y+=.35)L.box(-.25,y,-1.17,.25,y+.05,-1.11,'wood');}
  if(t===2){const B=blk(c,'stone2',.5,.3);L.fill(-.95,0,-.95,.95,1.4,.95,(x,y,z)=>B(Math.abs(z)>Math.abs(x)?x:z,y));
    for(const x of [-.85,.85])for(const z of [-.85,.85])L.box(x-.1,1.4,z-.1,x+.1,4.45,z+.1,'wood');
    L.box(-1.08,3.6,-1.08,1.08,3.72,1.08,'plank');
    L.fill(-1.0,3.72,-1.0,1.0,4.4,1.0,(x,y,z)=>{const e=Math.min(1-Math.abs(x),1-Math.abs(z));if(e>.08)return null;const u=Math.abs(z)>Math.abs(x)?x:z;return Math.abs(u)<.16&&y>3.95&&y<4.2?0:'plank';});
    L.fill(-1.4,4.4,-1.4,1.4,6.1,1.4,(x,y,z)=>Math.max(Math.abs(x),Math.abs(z))<1.4-(y-4.4)*.82?'shingle':null);
    L.post(0,0,.04,6,7.1,'wood');L.box(.05,6.55,-.02,.65,6.95,.02,'acc2');}
  if(t===3){// 철골 감시탑: 다리 4 + X 버팀, 모래주머니 발판, 골함석 지붕, 기관총, 안테나
    for(const x of [-.9,.9])for(const z of [-.9,.9])L.post(x,z,.06,0,3.55,'steel');
    for(const [y0,y1] of [[.2,1.85],[1.85,3.4]])for(const s2 of [-1,1]){L.seg([-.9,y0,s2*.9],[.9,y1,s2*.9],.025,'steel');L.seg([.9,y0,s2*.9],[-.9,y1,s2*.9],.025,'steel');L.seg([s2*.9,y0,-.9],[s2*.9,y1,.9],.025,'steel');L.seg([s2*.9,y0,.9],[s2*.9,y1,-.9],.025,'steel');}
    L.box(-1.15,3.4,-1.15,1.15,3.55,1.15,'plank');
    for(const [y,off] of [[3.65,false],[3.83,true]]){bags(L,-1.15,-.3,y,.98,off);bags(L,.3,1.15,y,.98,off);bags(L,-1.15,1.15,y,-.98,off);for(const s2 of [-1,1])bags(L.sub(s2*.98,0,Math.PI/2),-.8,.8,y,0,off);}
    for(const x of [-1.05,1.05])for(const z of [-1.05,1.05])L.post(x,z,.04,3.55,5.0,'steel');
    L.fill(-1.35,4.85,-1.35,1.35,5.2,1.35,(x,y,z)=>{const yt=5.1-(z+1.35)*.08;if(Math.abs(y-yt)>.05)return null;if(z>1.35-c*1.1)return 'acc3';return ['steel',null,((x+1.35)/.15|0)%2?7:9];});
    for(const x of [-.22,.22])L.box(x-.035,0,-1.12,x+.035,3.4,-1.05,'steel');for(let y=.3;y<3.4;y+=.35)L.box(-.22,y,-1.11,.22,y+.04,-1.06,'steel');
    L.box(-.08,3.75,.3,.08,3.93,.72,'blk');L.beamZ(0,3.86,.03,.72,1.3,'blk');L.post(1.05,-1.05,.02,5.0,6.4,'steel');}
  if(t===4){// 콘크리트 감시탑: 모 깎은 기둥 + 강철 관측실(유리 띠) + 탐조등 + 안테나
    L.fill(-.95,0,-.95,.95,4.3,.95,(x,y,z)=>{const ax=Math.abs(x),az=Math.abs(z);if(ax+az>1.55)return null;if(ax<.7&&az<.7&&ax+az<1.25&&y>.3&&y<4.2)return null;
      if(Math.abs(y-2.9)<.18&&Math.min(ax,az)<.06)return 0;return ['concrete',null,((y/1.2)|0)%2?7:8];});
    L.box(-.3,0,-.98,.3,2.0,-.93,'graphite');
    L.fill(-1.3,3.9,-1.3,1.3,4.3,1.3,(x,y,z)=>Math.max(Math.abs(x),Math.abs(z))<.95+(y-3.9)/.4*.35?'concrete2':null);
    const th=Math.max(.12,c*1.1);
    L.fill(-1.3,4.3,-1.3,1.3,5.9,1.3,(x,y,z)=>{const m=Math.max(Math.abs(x),Math.abs(z));if(m<1.3-th&&y>4.3+th)return null;
      if(Math.abs(y-4.82)<c*.55)return 'acc4';if(y>4.9&&y<5.45){const u=Math.abs(x)>Math.abs(z)?z:x;return (((u+1.3)%.65)+.65)%.65<.08?'steel':'glass';}return 'steel';});
    L.box(-1.45,5.9,-1.45,1.45,6.08,1.45,'concrete');
    L.box(-.24,6.08,.6,.24,6.14,.9,'graphite');L.fill(-.2,6.1,.5,.2,6.5,1.0,(x,y,z)=>Math.hypot(x,y-6.3)<.18?(z>1.0-c*1.1?'glass':'graphite'):null);
    L.post(-.9,-.9,.03,6.08,8.0,'steel');for(const y of [7.3,7.65])L.box(-1.2,y,-.93,-.6,y+.04,-.87,'steel');}
  if(t===5){// 장갑 감시탑: 팔각 기둥 → 45°로 내민 관측실 (그라파이트 · 포인트 선 · 유리 띠 · 본) → 지붕 원격 무장 포탑
    L.ngon(0,0,1.15,8,0,4.6,.35,(x,y,z,e)=>e<c*1.1&&(Math.abs(y-1.6)<c*.55||Math.abs(y-3.2)<c*.55)?0:'concrete');
    L.box(-.32,0,1.05,.32,2.0,1.12,'graphite');
    L.ngon(0,0,1.6,8,4.2,6.05,Math.max(.14,c*1.1),(x,y,z,e,a)=>{const d=1.6-e;if(y<4.65&&d>1.15+(y-4.2))return null;
      if(e<c*1.1&&Math.abs(y-4.95)<c*.55)return 'acc5';if(y<4.95)return 'graphite';
      if(y>5.05&&y<5.55){const w=((a/(TAU/8))%1+1)%1;return Math.abs(w-.5)>.44?'graphite':'glass';}return 'bone';});
    L.ngon(0,0,1.45,8,4.6,4.7,0,()=>'concrete2');L.ngon(0,0,1.62,8,6.05,6.15,0,()=>'graphite');
    const y0=6.15;L.ngon(0,0,.42,8,y0,y0+.15,0,()=>'graphite');
    L.fill(-.36,y0+.15,-.4,.36,y0+.62,.42,(x,y,z)=>{const ty=y-(y0+.15);if(ty+Math.max(0,z-.2)>.47)return null;return ty<.2?'graphite':'bone';});
    for(const sx of [-.14,.14])L.beamZ(sx,y0+.38,.04,.42,1.35,'graphite');
    L.box(.36,y0+.3,-.1,.56,y0+.52,.2,'graphite');L.box(.4,y0+.35,.2,.52,y0+.47,.23,'glass');
    L.post(-1.0,-.6,.035,y0,8.3,'graphite');L.box(-1.4,8.1,-.66,-.6,8.22,-.54,'bone');}}

/* ===== 방어시설 ===== */
// 기관총좌 (총안 뒤, +z 총안 쪽)
function mgnest(L,t){const c=L.c,g=t>=4?'blk':t===5?'graphite':'iron';
  if(t<5){const rows=t<=2?2:3;for(let r=0;r<rows;r++)for(let i=0;i<7;i++){const a=(i-3)*.32+(r%2?.16:0);L.ell(Math.sin(a),.1+r*.19,Math.cos(a)*.95,.27,.1,.17,'sand');}
    if(t===4)L.box(-.32,.62,.62,.32,1.1,.68,'blk');}
  else{L.fill(-1.3,0,-.2,1.3,.75,1.3,(x,y,z)=>{const d=Math.hypot(x,z);if(d<.85||d>1.25||z<.05)return null;if(y>.55&&y-.55>1.25-d)return null;return Math.abs(y-.35)<c*.55&&d>1.25-c*1.1?0:'concrete';});L.box(-.36,.62,.62,.36,1.12,.68,'graphite');}
  const G=t===5?'graphite':g;for(const p of [[-.35,0,-.35],[.35,0,-.35],[0,0,.4]])L.seg([0,.75,0],p,.025,G);
  L.box(-.06,.75,-.35,.06,.9,.25,G);L.beamZ(0,.84,.025,.25,.78,G);L.box(-.04,.62,-.12,.04,.76,-.04,G);L.box(.06,.7,-.15,.2,.82,0,t>=3?'canvas':'wood');}
// 화포 (+z 쏘는 쪽): 2단계까지 바퀴 달린 옛 포, 3단계부터 현대 견인포
function cannon(L,t){const c=L.c;
  if(t<3){const ir='iron';
    for(const s of [-1,1])L.fill(s*.42-.05,0,-.55,s*.42+.05,.9,.45,(x,y,z)=>{const d=Math.hypot(y-.45,z+.05);if(d>.45)return null;if(d>.39||d<.08)return ir;const a=Math.atan2(y-.45,z+.05);return (Math.abs(((a/(Math.PI/4))%1+1)%1-.5)>.36||d<.14)?'wood':null;});
    L.beamX(.45,-.05,.05,-.5,.5,ir);for(const s of [-1,1])L.fill(s*.28-.05,.2,-1.15,s*.28+.05,.9,.35,(x,y,z)=>Math.abs(y-(.25+(z+1.15)*.36))<.13?'wood':null);
    L.fill(-.25,.55,-.6,.25,1.15,1.0,(x,y,z)=>{const r=.17-(z+.6)*.04,d=Math.hypot(x,y-.85);if(d>r)return null;return z>.93&&d<r*.55?0:ir;});
    L.ell(0,.85,-.64,.1,.1,.1,ir);return;}
  const G=t===5?'graphite':t===4?'blk':'steel';
  for(const s of [-1,1])L.beamX(.38,-.1,.36,s*.55-.12,s*.55+.12,'rubber');L.box(-.45,.3,-.25,.45,.44,.15,G);
  L.seg([-.25,.35,-.2],[-.6,.05,-1.6],.05,G);L.seg([.25,.35,-.2],[.6,.05,-1.6],.05,G);
  L.fill(-.58,.4,.1,.58,1.25,.18,(x,y)=>Math.abs(x)<.58-(y-.4)*.22?(Math.abs(y-.82)<.03?0:G):null);
  L.box(-.14,.6,-.65,.14,.92,.3,G);L.beamZ(0,.78,.055,.3,1.7,G);
  L.fill(-.1,.68,1.7,.1,.88,1.92,(x,y,z)=>Math.abs((((z-1.7)/.07)%1)-.5)<.2&&Math.abs(x)>.04?0:G);if(t===5)L.box(-.3,1.0,.18,.3,1.04,.2,'acc5');}
// 포대 (모서리 받침 + 화포): 돌 받침 → 모래주머니 포상 → 콘크리트 포상 → 팔각 콘크리트
function battery(L,t){const r=1.25,c=L.c;
  if(t<=2){const B=blk(c,'stone2',.55,.28);L.ngon(0,0,r,0,0,.8,0,(x,y,z,e,a)=>B(a*r,y));cannon(L.sub(0,-.1,0,.8),t);return;}
  if(t===3){L.ngon(0,0,r,0,0,.12,0,()=>'dirt');for(let row=0;row<2;row++)for(let i=0;i<12;i++){const a=(i+row*.5)/12*TAU;L.sub(Math.cos(a)*1.08,Math.sin(a)*1.08,a+Math.PI/2).ell(0,.22+row*.19,0,.3,.1,.17,['fde',null,S8(7+(i+row)%3)]);}cannon(L.sub(0,-.1,0,.12),t);return;}
  if(t===4){L.ngon(0,0,r,8,0,.85,.22,(x,y,z,e)=>e<c*1.1&&Math.abs(y-.45)<c*.55?['concrete',null,S8(6)]:'concrete');cannon(L.sub(0,-.1,0,.22),t);return;}
  L.ngon(0,0,r,8,0,.8,0,(x,y,z,e)=>y>.6&&y-.6>e+.02?null:'concrete');cannon(L.sub(0,-.1,0,.8),t);}

/* ===== 편의시설 (+z 안뜰 중심 쪽) ===== */
function bench(L,t){const top=t===5?'graphite':'plank',leg=t===5?'graphite':'wood';
  L.box(-.95,.78,-.42,.95,.9,.42,top);for(const x of [-.85,.85])for(const z of [-.32,.32])t===1?L.post(x,z,.07,0,.78,'wood'):L.box(x-.06,0,z-.06,x+.06,.78,z+.06,leg);
  if(t>=2)L.box(-.85,.2,-.32,.85,.26,.32,t===5?'graphite':'plank');
  L.box(.45,.9,.18,.75,1.04,.38,t>=4?'blk':'iron');L.box(.54,1.04,.23,.66,1.12,.34,'iron');
  L.box(-.95,.9,-.5,.95,1.9,-.42,t===5?'concrete2':'plank');
  L.box(-.72,1.3,-.42,-.68,1.66,-.38,'wood');L.box(-.78,1.6,-.42,-.62,1.69,-.38,'iron');L.box(-.45,1.22,-.42,-.15,1.4,-.39,'steel');L.box(-.15,1.26,-.42,-.06,1.38,-.39,'wood');
  L.box(.15,1.2,-.42,.19,1.65,-.39,'iron');L.box(.1,1.6,-.42,.24,1.68,-.39,'iron');
  if(t>=3)L.box(-.5,.9,.0,.1,.95,.3,'canvas');// 펼친 도면
  if(t===5){L.fill(-.9,.3,-.36,-.2,.76,.42,(x,y,z)=>z>.42-L.c*1.1&&((y-.3)/.15)%1<L.c/.15*1.05?0:'graphite');L.box(-.62,.66,.41,-.48,.68,.44,'acc5');}}
function crate(L,x0,y0,z0,w,h,d,t){const c=L.c;L.fill(x0,y0,z0,x0+w,y0+h,z0+d,(x,y,z)=>{const ex=Math.min(x-x0,x0+w-x)<.06,ey=Math.min(y-y0,y0+h-y)<.06,ez=Math.min(z-z0,z0+d-z)<.06,n=ex+ey+ez;
  if(t===5)return n>=2?'graphite':'canvas';if(n>=3&&t>=3)return t===4?'blk':'iron';return n>=2?'wood':'plank';});}
function ammo(L,t){crate(L,-1.0,0,-.5,.85,.5,.62,t);crate(L,-.05,0,-.5,.85,.5,.62,t);crate(L,-.55,.5,-.45,.85,.45,.55,t);crate(L,.9,0,-.2,.45,.32,.6,t);
  const rk=t===5?'graphite':'wood';L.box(-1.0,0,-.85,1.2,.08,-.7,rk);for(const x of [-.9,1.1])L.box(x-.04,0,-.82,x+.04,1.3,-.74,rk);L.box(-.95,1.2,-.82,1.15,1.28,-.74,rk);
  for(let i=0;i<4;i++){const x=-.6+i*.42;L.box(x-.03,.1,-.8,x+.03,1.15,-.76,t>=3?'blk':'iron');L.box(x-.04,.1,-.8,x+.04,.42,-.75,t===5?'polyb':'wood');}
  if(t===5)L.box(-.6,.82,.1,-.15,.86,.11,'acc5');}
function repair(L,t){const ir=t>=4?'blk':'iron';
  if(t<5)L.post(-.4,0,.28,0,.5,'wood');else L.box(-.72,0,-.3,-.08,.5,.3,'concrete2');
  L.box(-.62,.5,-.12,-.18,.58,.12,ir);L.box(-.52,.58,-.07,-.28,.7,.07,ir);L.box(-.7,.7,-.14,-.12,.82,.14,ir);L.fill(-.95,.7,-.06,-.7,.82,.06,(x,y)=>y>.82-(x+.95)*.0||y<.82-(x+.95)*.45?null:ir);
  for(let i=0;i<3;i++)for(let j=0;j<3-i;j++)L.beamZ(.25+j*.24+i*.12,.12+i*.21,.11,-.6,.6,'wood');
  L.box(.95,0,-.5,1.35,.3,-.1,t===5?'concrete':'stone');L.box(.95,0,0,1.35,.3,.4,t===5?'concrete2':'stone2');L.box(1.0,.3,-.3,1.3,.58,.15,t===5?'concrete':'stone');
  if(t<5){L.box(-1.25,0,-.78,-1.15,1.6,-.68,'wood');L.box(-.65,0,-.78,-.55,1.6,-.68,'wood');L.box(-1.3,1.5,-.8,-.5,1.6,-.66,'wood');for(const x of [-1.05,-.85,-.7])L.box(x-.02,1.05,-.76,x+.02,1.5,-.72,ir);}
  else{L.fill(-1.4,0,-.85,-.6,1.7,-.45,(x,y,z)=>z>-.45-L.c*1.1&&(y/.34)%1<L.c/.34*1.05?0:'graphite');L.box(-1.38,1.2,-.46,-.62,1.24,-.43,'acc5');}}
// 창고: 선반 + 자루 + 통
function store(L,t){const fr=t===5?'graphite':'wood',sh=t===5?'graphite':'plank';for(const x of [-1,1])for(const z of [-.75,-.3])L.box(x-.05,0,z-.05,x+.05,1.75,z+.05,fr);
  for(const y of [.05,.85,1.65])L.box(-1.05,y,-.8,1.05,y+.07,-.25,sh);
  for(let i=0;i<4;i++){L.ell(-.75+i*.5,1.13,-.52,.2,.2,.17,t===5?'canvas':'sand');L.ell(-.75+i*.5,.33,-.52,.2,.2,.17,t===5?'canvas':'sand');}
  for(const [x,z] of [[-.6,.35],[.0,.4]]){if(t===5)L.ngon(x,z,.28,8,0,.8,0,(a,y)=>Math.abs(y-.4)<L.c*.6?'acc5':'graphite');else L.fill(x-.3,0,z-.3,x+.3,.8,z+.3,(a,y,b)=>{const d=Math.hypot(a-x,b-z),r=.26+.04*Math.sin(y/.8*Math.PI);if(d>r)return null;return Math.abs(y-.15)<.04||Math.abs(y-.65)<.04?(t>=4?'blk':'iron'):'wood';});}
  crate(L,.45,0,.1,.6,.5,.55,t);}
// 깃대: 깃발 색 = 기지 단계 색. rect면 현대식 네모 깃발
function flag(L,x,z,h,m,rect){const e=L.P.emb||'none',cx=x+.65,cy=h-.55;L.post(x,z,.045,0,h,rect?'steel':'wood');
  L.fill(x+.05,h-1.0,z-.03,x+1.5,h-.1,z+.03,(xx,y)=>{if(!rect&&xx>x+1.5-.38*(1-Math.abs(y-cy)/.45))return null;const u=xx-cx,v=y-cy,r=Math.hypot(u,v);let on=false;
    if(e==='star'){const a=Math.atan2(v,u)-Math.PI/2,k=((a/(Math.PI/5))%2+2)%2;on=r<.3-.17*(k<1?k:2-k);}
    else if(e==='circle')on=r<.24;else if(e==='stripe')on=Math.abs(v+u*.5)<.1;else if(e==='chevron')on=Math.abs(u+.25-Math.abs(v)*.9)<.1;
    return on?[m,null,S8(3)]:m;});}
// 접시 안테나: 중심 (x,y,z), 반지름 r, 위·+z 쪽을 봄
function dish(L,x,y,z,r,m){const ca=Math.cos(.6),sa=Math.sin(.6),th=Math.max(.04,L.c*.6);
  L.fill(x-r,y-r,z-r,x+r,y+r,z+r,(a,b,d)=>{const u=a-x,v=b-y,w=d-z,v2=v*ca-w*sa,w2=v*sa+w*ca,q=u*u+v2*v2;if(q>r*r)return null;return Math.abs(w2-q/(2.4*r))<th?m:null;});
  L.seg([x,y,z],[x,y+sa*r*.75,z+ca*r*.75],.015,'graphite');}
// 본부 (중앙 = 코어): 깃대 → 모래주머니 지휘소 → 컨테이너 지휘소 + 위성 접시 → 강화 벙커 + 레이돔
function core(L,t){const c=L.c;
  if(t<=2){if(t===1)L.post(0,0,.32,0,.45,'wood');else{L.ngon(0,0,.8,6,0,.45,0,()=>'stone2');L.ngon(0,0,.55,6,.45,.8,0,()=>'stone2');}flag(L,0,0,5.2,ACC[t],false);return;}
  if(t===3){for(let r=0;r<3;r++)for(let i=0;i<10;i++){const a=(i+(r%2)*.5)/10*TAU;if(Math.abs(a-Math.PI/2)<.4)continue;L.sub(Math.cos(a)*.95,Math.sin(a)*.95,a+Math.PI/2).ell(0,.1+r*.19,0,.3,.1,.17,['fde',null,S8(7+(i+r)%3)]);}
    L.box(-.4,0,-.45,.1,.42,-.15,'canvas');L.box(-.34,.42,-.4,.04,.52,-.2,'blk');L.post(.4,-.4,.025,0,4.2,'steel');flag(L,-.15,.15,5.0,'acc3',true);return;}
  if(t===4){L.box(-1.15,0,-.65,1.15,.15,.65,'concrete2');
    L.fill(-1.0,.15,-.5,1.0,1.35,.5,(x,y,z)=>{const ax=Math.abs(x),az=Math.abs(z);if(ax<.9&&az<.4&&y>.25&&y<1.25)return null;
      if(ax>.94&&az>.44||y>1.29||y<.21)return ['canvas',null,6];const u=az>.5-c*1.1?x:z;return ['canvas',null,(((u+2)/.14)|0)%2?7:9];});
    for(const z of [-.4,.4])L.box(1.0,.3,z-.02,1.04,1.2,z+.02,'steel');
    L.post(-.4,0,.04,1.35,1.55,'steel');dish(L,-.4,1.85,0,.33,'bone');L.post(.6,-.3,.025,1.35,3.8,'steel');flag(L,.7,.3,4.6,'acc4',true);return;}
  L.fill(-1.0,0,-.8,1.0,1.4,.8,(x,y,z)=>{const ax=Math.abs(x),az=Math.abs(z);if(y>1.0&&y-1.0>Math.min(1.0-ax,.8-az))return null;return y<.75?'graphite':'bone';});
  L.box(-.25,0,.79,.25,.62,.83,['graphite',null,6]);
  L.fill(-.5,1.4,-.5,.5,1.9,.5,(x,y,z)=>{const d=Math.hypot(x,y-1.4,z);if(d>.48)return null;return ['bone',null,(Math.floor((Math.atan2(z,x)+4)/(TAU/10))+Math.floor((y-1.4)/.16))%2?7:9];});
  L.post(-.7,-.5,.03,1.1,3.6,'graphite');flag(L,.72,-.5,4.6,'acc5',true);}

/* ===== 마법 계열 (2단계부터): 룬 돌 → 백석 성채 → 결정 보강 → 세계수 성채. 포인트 = 단계 색 룬 띠 한 줄 + 깃발 ===== */
// 룬 띠: y0 높이에 가는 줄 + 0.6m마다 마름모 글자
const rune=(t,u,y,y0)=>{const v=y-y0,w=((u/.6)%1+1)%1*.6-.3;return Math.abs(v)<.04||Math.abs(w)+Math.abs(v)*1.4<.1?ACC[t]:null;};
const isM=(br,t)=>br==='magic'&&t>=2;
// 육각 결정: 밑점 b에서 방향 d로 len, 끝 30%가 뾰족, 면마다 명암을 번갈아 (각진 무광 결정)
function shard(L,b,d,len,r,m){const l=Math.hypot(...d),u=d.map(v=>v/l),ref=Math.abs(u[1])<.9?[0,1,0]:[1,0,0],cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  let e1=cr(u,ref);const n1=Math.hypot(...e1);e1=e1.map(v=>v/n1);const e2=cr(u,e1),tip=b.map((v,i)=>v+u[i]*len),R=Math.max(r,L.c*.72);
  L.fill(Math.min(b[0],tip[0])-R,Math.min(b[1],tip[1])-R,Math.min(b[2],tip[2])-R,Math.max(b[0],tip[0])+R,Math.max(b[1],tip[1])+R,Math.max(b[2],tip[2])+R,(x,y,z)=>{
    const p=[x-b[0],y-b[1],z-b[2]],s=p[0]*u[0]+p[1]*u[1]+p[2]*u[2];if(s<0||s>len)return null;const q=[p[0]-u[0]*s,p[1]-u[1]*s,p[2]-u[2]*s],a=q[0]*e1[0]+q[1]*e1[1]+q[2]*e1[2],bb=q[0]*e2[0]+q[1]*e2[1]+q[2]*e2[2];
    const rr=R*(s<len*.7?1:(len-s)/(len*.3)),d6=ngd(a,bb,6);if(d6>rr)return null;return Math.floor(Math.atan2(bb,a)/(Math.PI/3)+6)%2?[m,null,10]:m;});}
// 뾰족 화살창: 바깥은 좁은 틈, 안쪽으로 넓어짐
function lancet(L,xp,c){L.fill(xp-.65,.9,-.36,xp+.65,2.6,.36,(x,y,z)=>{const k=z>.05?0:(.05-z)/.4,w=.42+k*.18,dx=Math.abs(x-xp);return dx<w&&y>1.25-k*.08&&y<1.8+k*.1+(w-dx)*.9?0:null;});}
function mwall(L,t,s,ports){const c=L.c;
  if(t===2){const B=blk(c,'stone2',.5,.3);L.fill(0,0,-.26,s,.9,.26,(x,y,z)=>{if(z>.26-c*1.1){const q=rune(t,x,y,.6);if(q&&Math.abs(y-.6)<.12)return q;}return B(x,y);});
    L.fill(0,.9,-.15,s,3.3,.15,(x,y)=>{const u=((x/.25)%1+1)%1;if(y>2.9&&y-2.9>.4*(1-Math.abs(u-.5)*2))return null;return u<c/.25*1.05?['plank',null,6]:'plank';});
    for(let x=1;x<s;x+=2)L.box(x-.1,.9,-.32,x+.1,2.9,-.15,'wood');
    for(const xp of ports){L.clear(xp-.55,1.25,-.3,xp+.55,1.85,.3);for(const [a,b,d,e] of [[-.62,1.18,.62,1.25],[-.62,1.85,.62,1.92],[-.62,1.25,-.55,1.85],[.55,1.25,.62,1.85]])L.box(xp+a,b,.15,xp+d,e,.21,'wood');}return;}
  const H=3.2,B=blk(c,'lime',.9,.45);
  L.fill(0,0,-.35,s,H,.35,(x,y,z)=>{if(z>.35-c*1.1&&Math.abs(y-2.5)<.13){const q=rune(t,x,y,2.5);if(q)return q;}return B(x,y);});
  L.fill(0,0,.35,s,.7,.55,(x,y,z)=>z-.35<(.7-y)*.3?B(x,y):null);
  for(let x=.25;x<s-.3;x+=1)L.fill(x,H,-.35,x+.5,H+.75,.35,(xx,y)=>y-H>.75-Math.abs(xx-x-.25)*3?null:(t===4&&y-H>.45?'cryst':B(xx,y)));// 뾰족 성가퀴
  for(const xp of ports)lancet(L,xp,c);
  if(t===4)for(let x=1;x<s;x+=2){shard(L,[x,0,.42],[.08,1,.14],1.7,.14,'cryst');shard(L,[x-.18,0,.45],[-.2,1,.2],1.05,.1,'cryst');shard(L,[x+.2,0,.45],[.25,1,.18],.8,.08,'cryst');}
  if(t===5){const P=[];for(let i=0;i<=6;i++)P.push([i*s/6,H+.08+.12*Math.sin(i*1.3),.2*Math.sin(i*1.7)]);for(let i=1;i<P.length;i++)L.seg(P[i-1],P[i],.17,'bark');
    for(const x of [1.4,4.6]){L.seg([x,H,.42],[x+.08,H*.5,.48],.14,'bark');L.seg([x+.08,H*.5,.48],[x+.2,.25,.6],.16,'bark');L.seg([x+.2,.25,.6],[x+.3,0,.85],.12,'bark');}
    for(const x of [.6,2.9,5.3])L.ell(x,H+.42,0,.6,.3,.45,'leaf');}}
function mgate(L,t,s){const c=L.c,mid=s/2,GW=1.1,acc=ACC[t],top=dx=>t===2?2.6:1.7+(GW-Math.abs(dx))*1.05+.25*Math.sqrt(Math.max(0,1-(dx/GW)**2));
  mwall(L,t,s,[]);
  if(t>=3){const H=4.6,B=blk(c,'lime',.9,.45);L.fill(mid-2.3,0,-.45,mid+2.3,H,.45,(x,y,z)=>{if(z>.45-c*1.1&&Math.abs(y-3.8)<.13){const q=rune(t,x,y,3.8);if(q)return q;}return B(x,y);});
    for(let x=mid-2.3;x<mid+2.2;x+=.92)L.fill(x,H,-.45,x+.5,H+.8,.45,(xx,y)=>y-H>.8-Math.abs(xx-x-.25)*3.2?null:B(xx,y));}
  L.fill(mid-GW,0,-.9,mid+GW,3.8,1.0,(x,y)=>y<top(x-mid)?0:null);
  const door=fn=>L.fill(mid-GW+.02,0,-.06,mid+GW-.02,3.7,.06,(x,y,z)=>y<top(x-mid)?fn(x,y,z):null);
  if(t===2){door((x,y)=>Math.abs(x-mid)<c*.6?0:Math.abs(y-1.3)<.05?acc:'plank');for(const s2 of [-1,1])L.box(mid+s2*GW-.15,0,-.22,mid+s2*GW+.15,3,.22,'wood');
    L.box(mid-GW-.3,2.6,-.24,mid+GW+.3,3,.24,'wood');L.fill(mid-1.6,3,-.7,mid+1.6,4.7,.7,(x,y,z)=>y-3<(.7-Math.abs(z))*2.3?'shingle':null);banner(L,mid-1.75,2.75,1.1,.55,.27,acc);return;}
  L.fill(mid-GW-.32,1.4,-.46,mid+GW+.32,3.9,.46,(x,y)=>{const tp=top(x-mid);return y>=tp&&y<tp+.28&&Math.abs(x-mid)<GW+.3?[t===5?'bark':'lime',null,S8(7+((Math.floor(y/.2))%2)*2)]:null;});
  door((x,y,z)=>Math.abs(x-mid)<c*.6?0:(z>.06-c*1.1&&Math.abs(y-1.4)<.05)?acc:(t===5?'bark':'wood'));
  for(const s2 of [-1,1])banner(L,mid+s2*1.75,4.3,1.7,.6,.46,acc);
  if(t===4)for(const s2 of [-1,1]){const x=mid+s2*1.5;shard(L,[x,0,.5],[s2*.1,1,.12],2.5,.17,'cryst');shard(L,[x+s2*.28,0,.55],[s2*.3,1,.2],1.5,.11,'cryst');}
  if(t===5){for(const s2 of [-1,1]){L.seg([mid+s2*2.25,0,.6],[mid+s2*1.7,3.4,.62],.2,'bark');L.seg([mid+s2*1.7,3.4,.62],[mid,4.3,.62],.18,'bark');}
    L.ell(mid,5.1,0,1.7,.6,.9,'leaf');L.ell(mid-1.3,4.9,.2,.8,.45,.6,'leaf');L.ell(mid+1.3,4.9,.2,.8,.45,.6,'leaf');}}
function mtower(L,t){const c=L.c,acc=ACC[t];
  if(t===2){const B=blk(c,'stone2',.5,.3);L.fill(-.95,0,-.95,.95,1.4,.95,(x,y,z)=>{const u=Math.abs(z)>Math.abs(x)?x:z,o=Math.min(.95-Math.abs(x),.95-Math.abs(z))<c*1.1;if(o){const q=rune(t,u,y,1.0);if(q&&Math.abs(y-1)<.12)return q;}return B(u,y);});
    for(const x of [-.85,.85])for(const z of [-.85,.85])L.box(x-.1,1.4,z-.1,x+.1,4.45,z+.1,'wood');L.box(-1.08,3.6,-1.08,1.08,3.72,1.08,'plank');
    L.fill(-1.0,3.72,-1.0,1.0,4.4,1.0,(x,y,z)=>{const e=Math.min(1-Math.abs(x),1-Math.abs(z));if(e>.08)return null;const u=Math.abs(z)>Math.abs(x)?x:z;return Math.abs(u)<.16&&y>3.95&&y<4.2?0:'plank';});
    L.fill(-1.3,4.4,-1.3,1.3,7.5,1.3,(x,y,z)=>Math.max(Math.abs(x),Math.abs(z))<1.3-(y-4.4)*.42?'shingle':null);L.post(0,0,.04,7.3,8.1,'wood');L.box(.05,7.65,-.02,.6,7.95,.02,acc);return;}
  if(t<5){const r=t===3?1.3:1.4,H=t===3?5.4:5.8,B=blk(c,'lime',.9,.45);
    L.ngon(0,0,r,0,0,H,.3,(x,y,z,e,a)=>{if(e<c*1.1&&Math.abs(y-H+.6)<.13){const q=rune(t,a*r,y,H-.6);if(q)return q;}if(e<.31&&y>3.2&&y<4.1&&[0,1,-1].some(k=>Math.abs(a-Math.PI/2-k*1.2)<.05*Math.max(.2,1-Math.max(0,y-3.85)*4)))return 0;return B(a*r,y);});
    L.fill(-r-.35,H,-r-.35,r+.35,H+2.7,r+.35,(x,y,z)=>{const d=Math.hypot(x,z),k=(r+.28)*(1-(y-H)/2.7);return d<k&&d>k-.3?(t===4?['cryst',null,Math.floor(Math.atan2(z,x)/(Math.PI/4)+8)%2?10:8]:'slate'):null;});
    L.post(0,0,.04,H+2.5,H+3.3,t===4?'cryst':'blk');L.box(.05,H+2.95,-.02,.55,H+3.25,.02,acc);
    if(t===4)for(let i=0;i<3;i++){const a=Math.PI/2+(i-1)*1.1;shard(L,[Math.cos(a)*1.35,0,Math.sin(a)*1.35],[Math.cos(a)*.35,1,Math.sin(a)*.35],1.4-i%2*.4,.15,'cryst');}return;}
  // 5단계 세계수 탑: 살아 있는 줄기, 뿌리, 잎 지붕
  L.fill(-1.8,0,-1.8,1.8,6.2,1.8,(x,y,z)=>{const d=Math.hypot(x,z),a=Math.atan2(z,x),w=Math.sin(a*7+y*.8),rr=1.05+Math.max(0,1.2-y)*.45+.06*w;if(d>rr)return null;if(d<rr-.35&&y>.3&&y<6)return null;
    if(d>rr-c*1.1&&Math.abs(y-4.6)<.13){const q=rune(t,a*1.05,y,4.6);if(q)return q;}if(d>rr-.36&&y>3.3&&y<4.1&&[0,1,-1].some(k=>Math.abs(a-Math.PI/2-k*1.2)<.05))return 0;return ['bark',null,S8(8+Math.round(2*w))];});
  L.ngon(0,0,1.55,0,5.6,5.85,0,()=>'plank');
  for(let i=0;i<5;i++)root(L,i*TAU/5+.3,1.3,1.6,2.0,.2);
  for(const [x,z] of [[.9,.6],[-.9,-.5],[-.6,.9],[.7,-.9]])L.seg([x*.4,5.8,z*.4],[x,6.6,z],.12,'bark');
  for(const [x,y,z,rx,ry,rz] of [[0,7.1,0,1.9,1.0,1.9],[.9,6.6,.6,1.1,.7,1.0],[-.9,6.7,-.5,1.1,.7,1.0],[-.6,6.5,.9,.9,.6,.9],[.7,6.8,-.9,.9,.6,.9],[0,7.9,0,1.2,.7,1.2]])L.ell(x,y,z,rx,ry,rz,'leaf');}
// 버팀뿌리: 몸통(반지름 r0, 높이 y0)에 붙어 내려오다 바닥에서 R까지 퍼짐 (막대처럼 안 보이게)
function root(L,a,r0,y0,R,w){const C=Math.cos(a),S=Math.sin(a),P=[[r0-.04,y0,w*.7],[r0+.03,y0*.55,w],[r0+(R-r0)*.4,y0*.18,w*1.1],[R,0,w*.75]];
  for(let i=1;i<P.length;i++)L.seg([C*P[i-1][0],P[i-1][1],S*P[i-1][0]],[C*P[i][0],P[i][1],S*P[i][0]],P[i][2],'bark');}
function mcore(L,t){const c=L.c,acc=ACC[t],m=t===5?'lime':'lime';
  L.ngon(0,0,.85,6,0,.45,0,(x,y,z,e)=>e<c*1.1&&Math.abs(y-.25)<.05?acc:m);L.ngon(0,0,.6,6,.45,.75,0,()=>m);
  shard(L,[0,.7,0],[0,1,0],2.2,.3,'cryst');shard(L,[.18,.7,.1],[.4,1,.2],1.3,.17,'cryst');shard(L,[-.2,.7,-.08],[-.4,1,-.25],1.1,.16,'cryst');shard(L,[.05,.7,-.22],[.1,1,-.45],.9,.13,'cryst');
  if(t===5)for(let i=0;i<4;i++)root(L,i*TAU/4+.5,.62,.75,1.15,.1);}
/* 마법 시설 */
function well(L,t){const c=L.c,m=t>=3?'lime':'stone2',acc=ACC[t];
  L.ngon(0,0,.85,0,0,.65,.22,(x,y,z,e,a)=>{if(e<c*1.1&&Math.abs(y-.4)<.08){const q=rune(t,a*.85,y,.4);if(q)return q;}return blk(c,m,.5,.22)(a*.85,y);});
  L.ngon(0,0,.66,0,.1,.5,0,()=>'water');
  if(t<=3){const p=t===3?'lime':'wood';for(const s of [-1,1])L.box(s*.75-.06,.6,-.06,s*.75+.06,1.9,.06,p);L.box(-.88,1.85,-.09,.88,1.97,.09,p);L.box(-.04,1.4,-.04,.04,1.85,.04,'wood');L.box(-.14,1.22,-.12,.14,1.42,.12,'wood');}
  if(t===4){shard(L,[0,.5,0],[0,1,0],1.4,.2,'cryst');shard(L,[.25,.5,.1],[.3,1,.1],.8,.11,'cryst');}
  if(t===5){L.seg([-.9,0,0],[-.55,1.6,0],.12,'bark');L.seg([-.55,1.6,0],[.55,1.6,0],.12,'bark');L.seg([.55,1.6,0],[.9,0,0],.12,'bark');L.ell(0,1.9,0,.85,.35,.6,'leaf');}}
function ward(L,t){const c=L.c,acc=ACC[t],m=t>=3?'lime':'stone2';
  L.box(-.45,0,-.45,.45,.25,.45,m);
  L.fill(-.3,.25,-.22,.3,2.0,.22,(x,y,z)=>{const w=.3-(y-.25)*.08,d=.22-(y-.25)*.06;if(Math.abs(x)>w||Math.abs(z)>d)return null;if(y>1.8&&y-1.8>(w-Math.abs(x))*1.2)return null;
    if(z>d-c*1.1&&Math.abs(x)<.045&&y>.45&&y<1.7)return acc;return blk(c,m,.6,.5)(x,y);});
  if(t>=4)shard(L,[0,1.9,0],[0,1,0],.6,.12,'cryst');
  if(t===5)for(let i=0;i<3;i++)root(L,i*TAU/3+.6,.3,1.1,.75,.07);}
function ltree(L,t){const c=L.c,acc=ACC[t],m=t>=3?'lime':'stone2',h=1.4+t*.45;
  L.fill(-.7,0,-.7,.7,.5,.7,(x,y,z)=>{const e=Math.min(.7-Math.abs(x),.7-Math.abs(z));if(e>.12&&y>.12)return y<.45?'dirt':null;if(e<c*1.1&&Math.abs(y-.3)<.05)return acc;return blk(c,m,.35,.25)(Math.abs(z)>Math.abs(x)?x:z,y);});
  const tr=t===5?.2:.1+t*.02;L.seg([0,.4,0],[.05,h,0],tr,'bark');L.seg([0,h*.7,0],[.45,h*.95,.2],tr*.5,'bark');L.seg([0,h*.75,0],[-.4,h,-.15],tr*.5,'bark');
  const k=.45+t*.12;L.ell(0,h+.25,0,k*1.3,k*.8,k*1.2,'leaf');L.ell(.45,h+.05,.2,k*.8,k*.5,k*.8,'leaf');L.ell(-.4,h+.1,-.2,k*.8,k*.5,k*.8,'leaf');}
function library(L,t){const c=L.c,acc=ACC[t],fr=t===5?'bark':t>=3?'lime':'wood',BK=['cloth','cloth2','leather','canvas','leather'];
  for(const x0 of [-1.05,.05]){L.box(x0,0,-.8,x0+1,1.9,-.74,fr);for(const x of [x0,x0+.94])L.box(x,0,-.8,x+.06,1.9,-.4,fr);for(const y of [.05,.68,1.31])L.box(x0,y,-.8,x0+1,y+.06,-.4,'plank');
    for(const y of [.11,.74,1.37])L.fill(x0+.07,y,-.76,x0+.93,y+.5,-.44,(x,yy)=>{const i=Math.floor((x-x0)/.07);if(yy-y>.36+((i*7)%4)*.03)return null;return BK[(i*3+Math.round(y*3))%BK.length];});}
  L.box(-.08,0,.1,.08,1.0,.26,fr);L.fill(-.35,.9,0,.35,1.2,.4,(x,y,z)=>{const s=.95+(.4-z)*.45;return y<s&&y>s-.07?'plank':null;});L.box(-.3,1.08,.12,.3,1.12,.3,'canvas');L.box(-.02,1.0,.12,.02,1.13,.3,acc);
  if(t>=4)shard(L,[.55,1.96,-.6],[0,1,0],.4,.08,'cryst');
  if(t===5)L.ell(0,2.1,-.6,1.2,.25,.3,'leaf');}
function circle(L,t){const c=L.c,r=1.25,acc=ACC[t],mm=t>=3?'lime':'stone2';
  L.ngon(0,0,r,0,0,.8,0,(x,y,z,e,a)=>{const d=r-e;if(y>.8-c*1.1&&t>=2){if(Math.abs(d-.95)<.045||Math.abs(d-.6)<.04)return acc;const w=((a/(TAU/6))%1+1)%1;if(d>.6&&d<.95&&Math.abs(w-.5)*d*TAU/6<.035)return acc;}return blk(c,mm,.6,.3)(a*r,y);});
  for(let i=0;i<4;i++){const a=i*TAU/4+TAU/8,x=Math.cos(a)*1.05,z=Math.sin(a)*1.05;L.fill(x-.12,.8,z-.12,x+.12,1.55,z+.12,(xx,y)=>y>1.4&&y-1.4>.12-Math.abs(xx-x)?null:blk(c,mm,.3,.3)(xx,y));}
  if(t>=4)shard(L,[0,.8,0],[0,1,0],1.0,.18,'cryst');
  if(t===5)for(let i=0;i<3;i++)root(L,i*TAU/3+.4,1.27,.8,1.75,.13);}

/* 화기 계열 방어물: 단단함 쪽 (철조망 · 장갑 보강판) */
function wire(L,t){const st=t>=5?'graphite':t>=3?(t===4?'blk':'iron'):'wood',w=t>=4?'blk':'iron',len=3;
  for(let x=0;x<=len+.01;x+=1){if(t<5){L.seg([x-.25,0,-.25],[x+.25,1.0,.25],.04,st);L.seg([x+.25,0,-.25],[x-.25,1.0,.25],.04,st);}else{L.box(x-.04,0,-.04,x+.04,1.05,.04,st);L.box(x-.25,0,-.04,x+.25,.06,.04,st);}}
  const coil=(y0,r)=>{for(let x=.05;x<len;x+=.18){const P=[];for(let i=0;i<=8;i++){const a=i/8*TAU;P.push([x+i/8*.18,y0+Math.sin(a)*r,Math.cos(a)*r]);}for(let i=1;i<P.length;i++)L.seg(P[i-1],P[i],.012,w);}};
  coil(.42,.36);if(t>=4)coil(.95,.28);if(t===5)L.box(1.45,.3,.36,1.55,.42,.38,'acc5');}
function wallOut(t){return [0,.22,.24,.47,.19,.42][t];}
let SW=6;const PORTS=s=>s>=8?[s/2-2,s/2,s/2+2]:[s/2-1,s/2+1];// 총안 자리
function armor(L,t){const pp=PORTS(SW);wall(L,t,SW,pp);const z=wallOut(t),pm=t>=5?'graphite':t>=3?'blk':'iron',H=WH[t];
  L.fill(.2,.9,z,SW-.2,H-.25,z+.07,(x,y)=>{if(pp.some(p=>Math.abs(x-p)<.62)&&y>1.2&&y<1.9)return null;const u=((x-.2)/1.4)%1;if(u<.012/1.4*20&&L.c<.1)return 0;
    const rx=((x-.2)/.35)%1,ry=((y-.9)/.5)%1;return L.c<=.1&&(rx<.12||rx>.88)&&(ry<.1||ry>.9)?'steel':pm;});}
/* 마법 계열 방어물: 창의적 (화염 지대 · 화염 탑 · 서리 결정) */
// 불꽃: 아래 빨강 → 주황 → 위 노랑, 고정 무늬 (반짝임·발광 없음)
function flame(L,x,y,z,r,h){L.fill(x-r,y,z-r,x+r,y+h,z+r,(a,b,cc)=>{const v=(b-y)/h,an=Math.atan2(cc-z,a-x),rr=r*(1-v)*(.8+.2*Math.sin(an*5+v*6));if(Math.hypot(a-x,cc-z)>rr)return null;return v<.3?'heat2':v<.62?'tOrange':'flameY';});}
function fireground(L,t){const c=L.c,acc=ACC[t],W=3,D=2.2;
  L.fill(-W/2,-.02,-D/2,W/2,.1,D/2,(x,y,z)=>{const e=Math.min(W/2-Math.abs(x),D/2-Math.abs(z));if(e<.12&&t>=2)return Math.abs(e-.06)<.035?acc:'stone2';return (hash(Math.floor(x/.3)+77,Math.floor(z/.3)+77)%3===0)?'ember':'dirt';});
  const V=[[-1,-.4],[.1,.45],[1.05,-.3],[-.45,.55],[.6,-.65]].slice(0,2+Math.min(3,t-1));for(const [x,z] of V){L.ngon(x,z,.16,6,.08,.16,0,()=>t>=4?'blk':'iron');flame(L,x,.16,z,.2+t*.025,.45+t*.08);}}
function firetower(L,t){const c=L.c,acc=ACC[t],m=t>=3?'lime':'stone2',B=blk(c,m,.6,.35),H=3.6+t*.3;
  L.ngon(0,0,.95,t>=5?8:0,0,H,.3,(x,y,z,e,a)=>{if(e<c*1.1&&Math.abs(y-H+.5)<.12){const q=rune(t,a*.95,y,H-.5);if(q)return q;}if(e<.31&&y>2&&y<2.7&&Math.abs(a-Math.PI/2)<.06)return 0;return B(a*.95,y);});
  if(t===5)for(let i=0;i<3;i++)root(L,i*TAU/3+.4,.98,1.8,1.45,.13);
  const bowl=t>=4?'blk':'iron';L.fill(-1.15,H,-1.15,1.15,H+.55,1.15,(x,y,z)=>{const d=Math.hypot(x,z),k=.75+(y-H)*.75;return d<k&&(d>k-.12||y<H+.1)?bowl:null;});
  for(let i=0;i<4;i++){const a=i*TAU/4+.78;L.seg([Math.cos(a)*.9,H-.5,Math.sin(a)*.9],[Math.cos(a)*1.1,H+.2,Math.sin(a)*1.1],.05,bowl);}
  flame(L,0,H+.1,0,.75,1.2+t*.1);flame(L,.35,H+.1,.2,.35,.7);flame(L,-.3,H+.1,-.25,.35,.8);}
function frost(L,t){const c=L.c,acc=ACC[t],m=t>=3?'lime':'stone2';
  L.ngon(0,0,1.3,0,-.02,.06,0,(x,y,z,e)=>e<.1?acc:'snow');L.ngon(0,0,.6,6,.06,.4,0,()=>m);
  shard(L,[0,.4,0],[0,1,0],1.2+t*.2,.22,'ice');shard(L,[.2,.4,.1],[.45,1,.2],.8+t*.1,.14,'ice');shard(L,[-.2,.4,-.1],[-.45,1,-.25],.7+t*.1,.13,'ice');
  if(t>=3)shard(L,[.05,.4,-.25],[.1,1,-.5],.6+t*.08,.11,'ice');if(t>=4)for(let i=0;i<5;i++){const a=i*TAU/5;shard(L,[Math.cos(a)*1.0,0,Math.sin(a)*1.0],[Math.cos(a)*.3,1,Math.sin(a)*.3],.35,.07,'ice');}}

/* ===== 화기 계열 방어물 더: 대전차 장애물 · 무인 포탑 · 레이더 ===== */
// 체코 고슴도치: 서로 직각인 들보 3개 (기울기 1/√2), 아래 끝이 땅에 닿음
function hog(L,x,z,len,r,m,rot){const k=1/Math.hypot(1,Math.SQRT1_2),cy=Math.SQRT1_2*k*len/2;
  for(let i=0;i<3;i++){const a=rot+i*TAU/3,d=[Math.cos(a)*k,Math.SQRT1_2*k,Math.sin(a)*k];L.seg([x-d[0]*len/2,cy-d[1]*len/2,z-d[2]*len/2],[x+d[0]*len/2,cy+d[1]*len/2,z+d[2]*len/2],r,m);}}
// 대전차 장애물 (벽 바깥): 나무 고슴도치 → 강철 고슴도치 → 콘크리트 용치 → 용치 + 강철 고슴도치
function trap(L,t){
  if(t<=3){const m=t<=2?'wood':'steel',r=t<=2?.07+t*.015:.055,len=t<=2?1.1:1.3;for(const [x,z,a] of [[-1.05,-.1,.2],[0,.2,.9],[1.05,-.15,1.6]])hog(L,x,z,len,r,m,a);return;}
  const tooth=(x,z,b,h)=>L.fill(x-b,0,z-b,x+b,h,z+b,(a,y,d)=>{const k=b-(b-.1)*y/h;return Math.max(Math.abs(a-x),Math.abs(d-z))<k?['concrete',null,S8(7+hash(Math.round(x*10)+50,Math.round(z*10)+50)%3)]:null;});
  L.box(-1.7,0,-.75,1.7,.05,.75,'concrete2');
  for(let i=0;i<4;i++)tooth(-1.2+i*.8,-.35,.3,t===5?.9:.75);for(let i=0;i<3;i++)tooth(-.8+i*.8,.4,.3,t===5?1.05:.75);
  if(t===5){hog(L,-1.95,.5,1.1,.05,'graphite',.4);hog(L,1.95,-.45,1.1,.05,'graphite',1.1);}}
// 무인 포탑 (모서리, +z 바깥): 삼각대 자동 기관총 → 받침 + 장갑 상자 → 기둥 + 쌍열 + 레이더 돔 → 높은 기둥 + 센서 고리 + 두 톤 포탑
function sentry(L,t){const c=L.c,G=t===5?'graphite':t>=3?'blk':'iron';let y=0;
  if(t<=2){for(let i=0;i<3;i++){const a=i*TAU/3+.5;L.seg([0,1.0,0],[Math.cos(a)*.6,0,Math.sin(a)*.6],.035,t===1?'wood':'iron');}y=1.0;if(t===2)L.box(-.55,0,-.6,-.15,.3,-.3,'canvas');}
  else if(t===3){L.box(-.55,0,-.55,.55,.25,.55,'concrete2');L.box(-.3,.25,-.3,.3,1.0,.3,'steel');L.box(.32,.25,-.3,.58,.55,.05,'canvas');y=1.0;}
  else if(t===4){L.ngon(0,0,.6,8,0,.3,0,()=>'concrete2');L.ngon(0,0,.42,8,.3,2.0,0,(x,yy,z,e)=>e<c*1.1&&((yy/.6)%1)<c/.6*1.05?['concrete',null,S8(6)]:'concrete');y=2.0;}
  else{L.ngon(0,0,.7,8,0,.35,0,()=>'concrete2');L.ngon(0,0,.45,8,.35,2.6,0,()=>'concrete');
    L.ngon(0,0,.62,8,2.25,2.4,0,(x,yy,z,e,a)=>{const w=((a/(TAU/8))%1+1)%1;return e<c*1.1&&Math.abs(w-.5)<.12?'glass':'graphite';});y=2.6;}
  L.ngon(0,0,t<=2?.12:.3,8,y,y+.1,0,()=>G);const b=y+.1;
  if(t<=2){L.box(-.07,b,-.25,.07,b+.16,.25,G);L.beamZ(0,b+.08,.03,.25,.95,G);L.box(-.05,b-.12,.02,.05,b,.12,G);if(t===2)L.box(-.25,b-.05,.3,.25,b+.35,.34,'steel');return;}
  const w=t===3?.3:.38,h=t===3?.38:.42,fr=.4;
  L.fill(-w,b,-.35,w,b+h,fr,(x,yy,z)=>{const ty=yy-b;if(ty+Math.max(0,z-(fr-.2))>h)return null;if(t<5)return G;
    if(Math.abs(ty-h*.45)<c*.55&&(Math.abs(x)>w-c*1.1||z>fr-c*1.1||z<-.35+c*1.1))return 'acc5';return ty<h*.45?'graphite':'bone';});
  for(const x of t===3?[0]:[-.13,.13])L.beamZ(x,b+h*.45,.045,fr,fr+(t===3?.75:.9),G);
  if(t>=4)L.ell(0,b+h+.12,-.15,.2,.15,.2,t===5?'bone':'concrete2');
  if(t===5){L.box(w,b+.12,-.05,w+.15,b+.32,.2,'graphite');L.box(w+.03,b+.17,.2,w+.12,b+.27,.23,'glass');}}
// 레이더 (안뜰, +z 안뜰 중심 쪽): 무전 안테나 → 접시 → 트레일러 접시 → 관제소 + 큰 접시 → 레이돔 탑
function radar(L,t){const c=L.c;
  if(t<=2){L.box(-.3,0,-.3,.3,.4,.1,t===1?'plank':'canvas');L.box(-.25,.4,-.25,.15,.52,.05,'blk');L.post(.2,-.1,.025,.4,3.0,'steel');
    if(t===2){L.post(-.55,.25,.03,0,.95,'steel');dish(L,-.55,1.2,.25,.3,'concrete2');}return;}
  if(t===3){L.box(-.8,.35,-.45,.8,.55,.45,'canvas');for(const sx of [-.4,.4])for(const sz of [-.52,.52])L.fill(sx-.2,0,sz-.07,sx+.2,.4,sz+.07,(x,y)=>Math.hypot(x-sx,y-.2)<.2?'rubber':null);
    L.seg([.8,.45,0],[1.25,.22,0],.03,'steel');L.post(0,0,.06,.55,1.3,'steel');dish(L,0,1.65,0,.55,'concrete2');return;}
  if(t===4){L.fill(-.9,0,-.6,.9,1.3,.6,(x,y,z)=>y>.75&&y<1.0&&(Math.abs(z)>.6-c*1.1||Math.abs(x)>.9-c*1.1)&&((((x+z+3)/.45)%1)>.12)?'glass':'concrete');
    L.box(-1.0,1.3,-.7,1.0,1.4,.7,'concrete2');L.post(.3,0,.06,1.4,1.9,'steel');dish(L,.3,2.25,0,.6,'bone');L.post(-.7,-.4,.025,1.4,3.2,'steel');return;}
  L.ngon(0,0,.75,8,0,.25,0,()=>'concrete2');L.ngon(0,0,.55,8,.25,1.6,0,(x,y,z,e)=>e<c*1.1&&Math.abs(y-1.2)<c*.55?'acc5':y<1.2?'graphite':'bone');L.ngon(0,0,.75,8,1.6,1.75,0,()=>'graphite');
  L.fill(-.75,1.6,-.75,.75,3.1,.75,(x,y,z)=>{const d=Math.hypot(x,y-2.35,z);if(d>.72)return null;return ['bone',null,(Math.floor((Math.atan2(z,x)+4)/(TAU/12))+Math.floor((y-1.6)/.24))%2?7:9];});}

/* ===== 꾸미기: 도색 · 포인트 색 · 깃발 문양 (칸 수·모양은 그대로) ===== */
const CAMO={base:{},
  desert:{concrete:'sand',concrete2:'fde',bone:'sand',steel:'fde',canvas:'fde',lime:'sand',stone:'sand',stone2:'fde'},
  forest:{concrete:'canvas',concrete2:'stone2',bone:'canvas',sand:'canvas',fde:'canvas',steel:'gun',lime:'stone2',stone:'stone2'},
  urban:{bone:'steel',sand:'concrete2',fde:'concrete2',canvas:'concrete2',lime:'concrete',stone:'concrete',stone2:'concrete2'},
  night:{concrete:'dark',concrete2:'blk',bone:'graphite',sand:'iron',fde:'dark',steel:'gun',canvas:'dark',lime:'slate',stone:'slate',stone2:'dark'}};
function look(P,lk){if(!lk)return;const map=Object.assign({},CAMO[lk.camo]||{});if(lk.acc&&lk.acc!=='tier')for(const a of ['acc2','acc3','acc4','acc5'])map[a]=lk.acc;
  if(Object.keys(map).length)P.rm=r=>typeof r==='string'?(map[r]||r):(Array.isArray(r)&&map[r[0]]?[map[r[0]],r[1],r[2]]:r);P.emb=lk.emb||'none';}
// 해금 단계 · 칸마다 바꿔 끼울 수 있는 것
const UNL={tower:1,sentry:3,battery:5,firetower:3,circle:5,wire:2,trap:3,fireground:2,bench:1,ammo:2,repair:3,store:4,radar:5,well:2,tree:3,library:4};
const SLOT={gun:{c:['tower','sentry','battery'],o:['wire','trap'],a:['ammo','repair','store','radar']},magic:{c:['tower','firetower','circle'],o:['fireground'],a:['well','tree','library']}};

/* ===== 건물 도면: 3D 모델을 정면(납작하면 위)에서 칸으로 뜬다. 칸 기호 = 그 칸에 가장 많은 재료 (나무 W · 돌 S · 철 I · 마력석 M) ===== */
const MATC={};
for(const m of 'wood plank shingle bark leaf canvas cloth cloth2 leather'.split(' '))MATC[m]='W';
for(const m of 'stone stone2 mortar concrete concrete2 lime sand dirt snow fde bone grass water slate'.split(' '))MATC[m]='S';
for(const m of 'steel gun dark blk graphite iron polyb poly2 brass glass tSteel rubber'.split(' '))MATC[m]='I';
for(const m of 'cryst ice flameY ember heat1 heat2 tOrange tRed tCyan myth'.split(' '))MATC[m]='M';
const BPMAX=[0,5,6,7,8,9],BPK='WSIM';// 단계별 긴 변 칸 수 (총 파츠 도면 5×5 → 9×9 사다리)
function makeBP(P,t,holes){const MS=GV.MATS,X=[],Y=[],Z=[],C=[],cz=P.c;let b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];
  for(const [k,v] of P.M){const x=k%1024,y=Math.floor(k/1024)%1024,z=Math.floor(k/1048576),cl=BPK.indexOf(MATC[MS[(v&255)-1]]||'');X.push(x);Y.push(y);Z.push(z);C.push(cl);
    b=[Math.min(b[0],x),Math.max(b[1],x),Math.min(b[2],y),Math.max(b[3],y),Math.min(b[4],z),Math.max(b[5],z)];}
  if(!X.length)return null;const sx=b[1]-b[0]+1,sy=b[3]-b[2]+1,sz=b[5]-b[4]+1,top=sy<.6*sz&&sy<.6*sx;// 깊이보다 한참 낮으면 위에서
  const Lu=sx,Lv=top?sz:sy,N=BPMAX[t],cell=Math.max(Lu,Lv)/N,cols=clamp(Math.round(Lu/cell),1,N),rows=clamp(Math.round(Lv/cell),1,N),cu=Lu/cols,cv=Lv/rows;
  const cov=new Set(),cnt=new Array(cols*rows*4).fill(0),cellOf=(u,v)=>Math.min(rows-1,Math.max(0,Math.floor(v/cv)))*cols+Math.min(cols-1,Math.max(0,Math.floor(u/cu)));
  for(let i=0;i<X.length;i++){const u=X[i]-b[0],v=top?Z[i]-b[4]:b[3]-Y[i];cov.add(u+v*4096);if(C[i]>=0)cnt[cellOf(u,v)*4+C[i]]++;}
  const area=new Array(cols*rows).fill(0);for(const p of cov)area[cellOf(p%4096,Math.floor(p/4096))]++;
  const hole=new Set();if(!top&&holes)for(const [hx,hy] of holes)hole.add(cellOf(Math.floor(hx/cz)+512-b[0],b[3]-Math.floor(hy/cz)-512));// 총안 자리 = 빈칸
  // 얇은 기둥·깃대는 칸을 덜 덮어서, 큰 덩어리가 70% 이상 이어질 때까지 기준을 낮춰 다시 뜬다
  let r0=null;for(const thr of [.3,.15,.06,.02]){r0=grid(thr);if(r0.n>=4&&r0.n>=.7*r0.all)break;}return r0;
  function grid(thr){const g=[];let all=0;for(let r=0;r<rows;r++){g.push([]);for(let c=0;c<cols;c++){const i=r*cols+c;if(hole.has(i)||area[i]<thr*cu*cv){g[r].push('.');continue;}all++;let best=2,bv=-1;for(let q=0;q<4;q++)if(cnt[i*4+q]>bv){bv=cnt[i*4+q];best=q;}g[r].push(bv>0?BPK[best]:'I');}}
    const seen=new Set();let keep=null;for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){if(g[r][c]==='.'||seen.has(r*99+c))continue;const comp=[],st=[[r,c]];seen.add(r*99+c);
      while(st.length){const [a,d]=st.pop();comp.push([a,d]);for(const [e,f] of [[1,0],[-1,0],[0,1],[0,-1]]){const A=a+e,B=d+f;if(A<0||B<0||A>=rows||B>=cols||g[A][B]==='.'||seen.has(A*99+B))continue;seen.add(A*99+B);st.push([A,B]);}}
      if(!keep||comp.length>keep.length)keep=comp;}
    if(!keep)return {n:0,all};const K=new Set(keep.map(([a,d])=>a*99+d)),R=keep.map(q=>q[0]),Cc=keep.map(q=>q[1]),r1=Math.min(...R),r2=Math.max(...R),c1=Math.min(...Cc),c2=Math.max(...Cc);
    const out=[];for(let r=r1;r<=r2;r++){let row='';for(let c=c1;c<=c2;c++)row+=K.has(r*99+c)?g[r][c]:'.';out.push(row);}
    const n={W:0,S:0,I:0,M:0};for(const row of out)for(const ch of row)if(ch!=='.')n[ch]++;
    return {rows:out,w:c2-c1+1,h:r2-r1+1,n:keep.length,all,cnt:n,view:top?'위':'정면'};}}

/* ===== 기지 배치 ===== */
// k = 오브젝트 단독 보기 칸 배율 (작은 시설은 칸을 반으로 — 총처럼 크기 대비 칸 수 사다리)
const OBJ={wall:{f:(L,t,br)=>(isM(br,t)?mwall:wall)(L,t,SW,PORTS(SW)),k:1},gate:{f:(L,t,br)=>(isM(br,t)?mgate:gate)(L,t,SW),k:1},tower:{f:(L,t,br)=>(isM(br,t)?mtower:tower)(L,t),k:1},core:{f:(L,t,br)=>(isM(br,t)?mcore:core)(L,t),k:.6},
 mg:{f:mgnest,k:.5},battery:{f:battery,k:.75},bench:{f:bench,k:.5},ammo:{f:ammo,k:.5},repair:{f:repair,k:.5},store:{f:store,k:.5},
 wire:{f:wire,k:.5},armor:{f:armor,k:1},fireground:{f:fireground,k:.6},firetower:{f:firetower,k:.8},frost:{f:frost,k:.6},well:{f:well,k:.5},ward:{f:ward,k:.5},tree:{f:ltree,k:.5},library:{f:library,k:.5},circle:{f:circle,k:.75},
 trap:{f:trap,k:.6},sentry:{f:sentry,k:.6},radar:{f:radar,k:.5}};
function layout(lv,br,cus){br=lv<2?"gun":br||"gun";const mg0=br==="magic";const n=lv+3,s=6+Math.max(0,Math.min(2,(cus&&cus.ex)|0)),R=s/(2*Math.sin(Math.PI/n)),A=R*Math.cos(Math.PI/n),th0=Math.PI/2+Math.PI/n,V=[];
  for(let k=0;k<n;k++){const a=th0-k*TAU/n;V.push([R*Math.cos(a),R*Math.sin(a),a]);}
  const amen=(mg0?['bench','well','tree','library','well']:['bench','ammo','repair','store','radar']).slice(0,Math.max(1,lv)),cnt=lv,AM=[],sp=TAU*.72/Math.max(cnt,2)*(cnt>1?1:0);
  for(let j=0;j<cnt;j++){const p=-Math.PI/2+(j-(cnt-1)/2)*sp,r=A*.56;AM.push({id:amen[j%amen.length],x:r*Math.cos(p),z:r*Math.sin(p),a:p+Math.PI/2});}
  const corner=V.map((v,k)=>mg0?(lv>=5&&k%3===2?'circle':lv>=3&&k%3===1?'firetower':'tower'):(lv>=5&&k%3===2?'battery':lv>=3&&k%3===1?'sentry':'tower')),mg=lv>=3?lv-2:0,port=mg0?'ward':'mg';
  // 벽 바깥 방어물: 화기 = 철조망(2단계~) · 대전차 장애물(3단계~, 변 하나 걸러), 마법 = 화염 지대(2단계~) · 서리 결정(4단계~, 성문 양옆)
  const out=lv>=2?Math.min(n-1,lv-1):0,outs=V.map((v,k)=>k>0&&k<=out?(mg0?'fireground':lv>=3&&k%2===0?'trap':'wire'):null),frostN=mg0&&lv>=4?2:0,armorN=!mg0&&lv>=4?n-1:0;
  // 꾸미기: 칸 수는 그대로, 해금된 것만 바꿔 끼움. 안뜰 첫 칸(작업대)은 고정
  if(cus){const S=SLOT[br],ok=(id,L)=>L.includes(id)&&UNL[id]<=lv;
    corner.forEach((d,k)=>{const o=cus.c&&cus.c[k];if(o&&ok(o,S.c))corner[k]=o;});
    for(let k=1;k<=out;k++){const o=cus.o&&cus.o[k];if(o==='none')outs[k]=null;else if(o&&ok(o,S.o))outs[k]=o;}
    AM.forEach((m,j)=>{const o=cus.a&&cus.a[j];if(j>0&&o&&ok(o,S.a))m.id=o;});}
  return {lv,br,n,s,R,A,th0,V,AM,corner,mg,port,out,outs,frostN,armorN,ports:PORTS(s).length*(n-1)};}
const inPoly=(Lo,x,z)=>{for(let k=0;k<Lo.n;k++){const f=Lo.th0-(k+.5)*TAU/Lo.n;if(x*Math.cos(f)+z*Math.sin(f)>Lo.A)return false;}return true;};
const CF=[0,.25,.2,.16,.14,.12],CO=[0,.2,.14,.1,.075,.06];
const cache=new Map();
function finish(P,t,key,extra){const t0=performance.now(),r=mesh(P.M,t,P.c);r.geo.computeBoundingBox();const bb=r.geo.boundingBox,ctr=new THREE.Vector3(),sz=new THREE.Vector3();bb.getCenter(ctr);bb.getSize(sz);
  const out=Object.assign({geo:r.geo,size:sz,ctr,min:bb.min.clone(),vox:r.vox,tris:r.tris,c:P.c},extra||{});if(cache.size>40){const k0=cache.keys().next().value;cache.get(k0).geo.dispose();cache.delete(k0);}cache.set(key,out);return out;}
// 칠하기만 (붓 P와 배치 Lo 반환). cc = 칸 크기(없으면 CF). 게임(alpha/fort.js)은 이 결과를 칸 틀로 옮겨 쓴다
function paintFort(lv,br,cus,cc){const Lo=layout(lv,br,cus);SW=Lo.s;try{return paintFort0(Lo,lv,br,cus,cc);}finally{SW=6;}}
function paintFort0(Lo,lv,br,cus,cc){const t=lv,M=Lo.br==='magic',P=Painter(t,cc||CF[t]),c=P.c,R=Lo.R;look(P,cus);
  // 안뜰 바닥 (두 칸)
  P.fill(-R,-2*c,-R,R,0,R,(x,y,z)=>{if(!inPoly(Lo,x,z))return null;const top=y>-c;
    if(t===1)return 'dirt';if(M){if(t===2)return hash(Math.floor(x/.6)+99,Math.floor(z/.6)+99)%3===0?'grass':'dirt';if(t===5)return hash(Math.floor(x/.9)+99,Math.floor(z/.9)+99)%4===0&&top?'lime':'grass';const v=blk(c,'lime',1.1,1.1)(x+50,z+50);return top?v:'lime';}if(t===2)return hash(Math.floor(x/.5)+99,Math.floor(z/.5)+99)%5===0?'stone2':'dirt';
    if(t<5){const v=blk(c,'stone2',.9,.9)(x+50,z+50);return top?v:'stone2';}
    return top&&(((x/2)%1+1)%1<c/2*1.05||((z/2)%1+1)%1<c/2*1.05)?'concrete':'concrete2';});
  for(let k=0;k<Lo.n;k++){const [x0,z0]=Lo.V[k],[x1,z1]=Lo.V[(k+1)%Lo.n],a=Math.atan2(z1-z0,x1-x0),L=Lc(P,x0,z0,a);if(k===0)OBJ.gate.f(L,t,Lo.br);else if(k<=Lo.armorN)armor(L,t);else OBJ.wall.f(L,t,Lo.br);
    const oid=Lo.outs[k];if(oid)OBJ[oid].f(L.sub(oid==='wire'?Lo.s/2-1.5:Lo.s/2,2.3),t);if(k===0)for(let i=0;i<Lo.frostN;i++)frost(L.sub(i?Lo.s-.4:.4,2.4),t);
    if(k>0&&k<=Lo.mg)OBJ[Lo.port].f(L.sub(2,-1.35),t,Lo.br);}
  Lo.V.forEach(([x,z,th],k)=>OBJ[Lo.corner[k]].f(Lc(P,x,z,th-Math.PI/2),t,Lo.br));
  for(const m of Lo.AM)OBJ[m.id].f(Lc(P,m.x,m.z,m.a),t,Lo.br);
  OBJ.core.f(Lc(P,0,0,0),t,Lo.br);
  return {P,Lo};}
function buildFort(lv,br,cus){const key='F'+lv+(lv<2?'gun':br||'gun')+(cus?JSON.stringify(cus):'');if(cache.has(key))return cache.get(key);const {P,Lo}=paintFort(lv,br,cus);return finish(P,lv,key,{Lo});}
function buildObj(id,t,br,lk){const key=id+t+(br||'')+(lk?JSON.stringify(lk):'');if(cache.has(key))return cache.get(key);const P=Painter(t,CO[t]*OBJ[id].k);look(P,lk);OBJ[id].f(Lc(P,0,0,0),t,br);return finish(P,t,key,{bp:lk?null:makeBP(P,t,id==='wall'||id==='armor'?[[2,1.55],[4,1.55]]:null)});}
window.GB={buildFort,paintFort,MATC,buildObj,layout,inPoly,OBJ,WH,CF,CO,UNL,SLOT,CAMO};
})();
