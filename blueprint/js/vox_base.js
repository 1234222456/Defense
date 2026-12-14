/* 자동 생성 (tools/build_vox.js) — 손으로 고치지 말 것. 원본: dotgrow/weapons.html · dotgrow/index.html */
window.VXB=(function(){'use strict';
const V3=THREE.Vector3,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));let seed=7;const rr=()=>((seed=(seed*16807)%2147483647)/2147483647);
const TIER=[null,
 {n:'일반',c:'#a3a9b0',wres:16,d:['총 길이 16칸','부위마다 색 1개 — 장난감 블록']},
 {n:'희귀',c:'#4aa3ff',wres:32,d:['32칸','윗단 · 밑단 색, 그림자']},
 {n:'영웅',c:'#b77cff',wres:64,d:['64칸','광택 금속 · 모서리 빛 · 역광','= 지난 시안 5단계 수준']},
 {n:'전설',c:'#ffa53a',wres:128,d:['128칸 (약 1cm 칸)','금 상감 각인 · 호두나무 결 · 체크 손잡이','리벳 · 홈 판 총열 · 탄 하나하나']},
 {n:'신화',c:'#ff5470',wres:200,d:['200칸 (약 6mm 칸)','다마스커스 강철 · 상아 · 금 세공 문장','6열 회전 총열 · 탄창 창으로 보이는 탄']}];
const PAL={
 wood:['#3a271a','#4b3321','#5d3f29','#704c32'],walnut:['#28160e','#3a2116','#4c2c1d','#603a26'],bark:['#33231a','#422e21','#523a29','#614532'],leather:['#3e2a1c','#4f3624','#62442d','#755337'],
 steel:['#565c64','#6c727a','#848a92','#a6acb4'],iron:['#26262a','#333338','#45454c','#5a5a62'],dark:['#1c1d22','#25272d','#30333a','#3d4049'],gun:['#262c36','#323a46','#424c5a','#566274'],
 blued:['#12161e','#1a202c','#262e3c','#384356'],silver:['#7c8088','#9a9ea6','#b6bac2','#d4d8e0'],gold:['#7a5a1e','#946e26','#ae8430','#d4a84a'],brass:['#6a4e1c','#84622a','#9e7836','#b88e44'],
 copper:['#6a3418','#8a4622','#a85a2e','#c4743e'],ivory:['#9c9078','#b8ac92','#d0c4a8','#e6dcc4'],poly:['#2c2e26','#373a30','#43473b','#515648'],olive:['#363a26','#43482f','#525839','#626944'],
 rubber:['#141414','#1c1c1c','#262626','#323232'],red:['#4a1216','#5e1a1e','#742426','#8a2e2e'],cloth:['#6e6250','#84765e','#9a8a6c','#ae9e7c'],
 leaf:['#25361d','#2f4424','#3a532b','#466333'],leaf2:['#2f4a20','#3c5c28','#4a7030','#5a843a'],pink:['#a04a6a','#c05c80','#d87898','#eca0b8'],
 gemR:['#5a0e1a','#7a1424','#9a1e30','#c03040'],gemB:['#12305a','#1a4278','#24569a','#3270c0'],amethyst:['#4a2a7a','#6238a0','#7e4cc4','#a070e4'],emerald:['#145a3a','#1c744a','#28945e','#40b878'],
 rune:['#1aa6d0','#2ac2e8','#6adcf4','#b0f0fc'],fire:['#e0501c','#ff7a30','#ffa860','#ffd8a0'],holy:['#e8a840','#ffc860','#ffdc94','#fff0c8'],
 arcane:['#8a48e0','#a868ff','#c494ff','#e4ccff'],life:['#48c060','#6ae07c','#9cf0a4','#d0fcd4'],tritium:['#7cf07a','#9cf89a','#c0ffbe','#e4ffe4']};
Object.assign(PAL,{skin:['#a87256','#c08664','#d49a76','#e2ae8a'],hair:['#2a1b14','#38251a','#473022','#563b2a'],blond:['#8a6420','#a87c2a','#c49636','#dcb048'],
 grey:['#6e6a66','#86827c','#9e9992','#b6b0a8'],beard:['#5a2e16','#6e3a1c','#844824','#9a562c'],eye:['#141418','#141418','#141418','#141418'],tunic:['#2a4430','#35553b','#426846','#507a54'],
 pants:['#3a3440','#48414f','#574f5f','#665e70'],robe:['#8a867f','#a6a199','#bdb7ad','#d2ccc0'],violet:['#2e2244','#3b2c58','#4b386e','#5c4684'],blue:['#1e2f4a','#283d5e','#334c74','#3f5c8a'],
 hoodie:['#2a2e38','#353a46','#424856','#505766'],onyx:['#10121c','#171a28','#202438','#2e3450'],stone:['#57514b','#6a635b','#7e756b','#93897d'],ice:['#6ab8e8','#90d4f8','#b8e8ff','#e4f8ff'],
 mana:['#3a1e6a','#5a32a0','#8a5ad0','#c4a0f4'],alloy:['#3a2a5a','#58468a','#7e6cb8','#c8b8f8'],lava:['#6a1808','#c03a10','#ff7a20','#ffd060'],mirror:['#5a6a7a','#8aa0b4','#c0d4e4','#f4fcff'],
 seed:['#2a4a16','#3e6a20','#5a9030','#a8e070'],plank:['#5a4028','#6b4c30','#7d5a3a','#8e6844'],rope:['#6e5a3a','#86704a','#9e865a','#b49c6c'],
 zskin:['#4a5a48','#5c6e58','#70826a','#85967c'],zskinD:['#353f33','#434f40','#53604e','#63715c'],riftc:['#163e40','#1e5254','#276769','#317b7c'],
 cone:['#8a3416','#a8441d','#c45726','#d96a32'],coneW:['#a9a69d','#c3c0b6','#d8d5cb','#e9e6dc'],hivis:['#545822','#686d2a','#7d8332','#92993b']});
const EMI={rune:2,fire:2.2,holy:2,arcane:2.1,life:2,tritium:1.6,ice:1.9,lava:2},METAL={steel:1,iron:1,gold:1,brass:1,gun:1,blued:1,silver:1,copper:1,onyx:1,mirror:1,alloy:1};
const MATS=Object.keys(PAL),MI={};MATS.forEach((m,i)=>MI[m]=i+1);
const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
const ALB=[null].concat(MATS.map(m=>PAL[m].map(h=>{const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255].map(v=>lin(v/255));})));
const EM=[0].concat(MATS.map(m=>EMI[m]||0)),MT=[0].concat(MATS.map(m=>METAL[m]?1:0));
const L=new V3(-.5,.42,.76).normalize(),SUN=[1.9,1.36,.92],SKY=[.46,.48,.7],HOR=[.36,.33,.46],GND=[.22,.18,.16];
const VDIR=new V3(-.25,.3,.92).normalize(),HV=L.clone().add(VDIR).normalize(),LB=new V3(.62,.32,-.72).normalize(),RIM=[.32,.5,1.05];
const amb=(nx,ny,nz)=>ny>=0?[lerp(HOR[0],SKY[0],ny),lerp(HOR[1],SKY[1],ny),lerp(HOR[2],SKY[2],ny)]:[lerp(HOR[0],GND[0],-ny),lerp(HOR[1],GND[1],-ny),lerp(HOR[2],GND[2],-ny)];
const aces=x=>{x*=1.25;return Math.min(1,Math.max(0,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)));},tm=x=>Math.pow(aces(x),1/2.2);
function Painter(t,c,RM){
  const K=(x,y,z)=>(x+512)+(y+512)*1024+(z+512)*1048576,base={M:new Map(),anim:null},layers=[base];let cur=base;
  const put=(x,y,z,m,tn,sh)=>{if(m&&RM&&RM[m])m=RM[m];const k=K(x,y,z);if(!m)cur.M.delete(k);else cur.M.set(k,MI[m]|((tn==null?0:tn+1)<<8)|((sh||0)<<11));};
  const rg=(a,b)=>{if(a>b){const s=a;a=b;b=s;}let i0=Math.round(a/c),i1=Math.round(b/c);if(i1<=i0){i0=Math.floor((a+b)/2/c);i1=i0+1;}return [i0,i1];};
  const lo=v=>Math.floor(v/c),hi=v=>Math.ceil(v/c);
  const P={t,c,G:[],O:[],layers,aura:null,
    box(x0,y0,z0,x1,y1,z1,m,tn){const [a0,a1]=rg(x0,x1),[b0,b1]=rg(y0,y1),[d0,d1]=rg(z0,z1);for(let y=b0;y<b1;y++)for(let z=d0;z<d1;z++)for(let x=a0;x<a1;x++)put(x,y,z,m,tn);},
    // 무엇이든: fn(px,py,pz) → null(건너뜀) | 0(지움) | '재료' | ['재료', 톤|null, 명암]
    fill(x0,y0,z0,x1,y1,z1,fn){const [a0,a1]=rg(x0,x1),[b0,b1]=rg(y0,y1),[d0,d1]=rg(z0,z1);
      for(let y=b0;y<b1;y++)for(let z=d0;z<d1;z++)for(let x=a0;x<a1;x++){const r=fn((x+.5)*c,(y+.5)*c,(z+.5)*c);if(r==null)continue;if(r===0)put(x,y,z,0);else if(typeof r==='string')put(x,y,z,r);else put(x,y,z,r[0],r[1],r[2]);}},
    rbox(x0,y0,z0,x1,y1,z1,r,m,sfn){r=Math.max(r,c*.5);P.fill(x0,y0,z0,x1,y1,z1,(px,py,pz)=>{const dx=Math.max(0,x0+r-px,px-(x1-r)),dy=Math.max(0,y0+r-py,py-(y1-r)),dz=Math.max(0,z0+r-pz,pz-(z1-r));
      if(dx*dx+dy*dy+dz*dz>r*r)return null;return sfn?sfn(px,py,pz,m):m;});},
    ell(cx,cy,cz,rx,ry,rz,m,tn){const e=.51*c;rx=Math.max(rx,e);ry=Math.max(ry,e);rz=Math.max(rz,e);let n=0;
      for(let y=lo(cy-ry);y<hi(cy+ry);y++)for(let z=lo(cz-rz);z<hi(cz+rz);z++)for(let x=lo(cx-rx);x<hi(cx+rx);x++){const u=((x+.5)*c-cx)/rx,v=((y+.5)*c-cy)/ry,w=((z+.5)*c-cz)/rz,q=u*u+v*v+w*w;if(q<=1){let sh=0;if(t>=4&&q>.5){const l=Math.sqrt(q)||1,nl=(u*L.x+v*L.y+w*L.z)/l,nh=Math.max(0,(u*HV.x+v*HV.y+w*HV.z)/l);sh=S8(8+2.6*nl+3.2*Math.pow(nh,10)-.6);}put(x,y,z,m,tn,sh);n++;}}
      if(!n)put(lo(cx),lo(cy),lo(cz),m,tn);},
    cyl(ax,cx,cy,cz,r,a0,a1,m,tn,r0,sfn){r=Math.max(r,.51*c);const [i0,i1]=rg(a0,a1),p=ax==='x'?cy:cx,q=ax==='z'?cy:cz;
      const X=[];for(let u=lo(p-r);u<hi(p+r);u++)for(let v=lo(q-r);v<hi(q+r);v++){const du=(u+.5)*c-p,dv=(v+.5)*c-q,d=Math.hypot(du,dv);if(d<=r&&!(r0&&d<r0))X.push([u,v,Math.atan2(dv,du),d]);}
      if(!X.length&&!r0)X.push([lo(p),lo(q),0,0]);
      const rnd=an=>{if(t<4)return 0;const n=ax==='x'?[0,Math.cos(an),Math.sin(an)]:ax==='y'?[Math.cos(an),0,Math.sin(an)]:[Math.cos(an),Math.sin(an),0],nl=n[0]*L.x+n[1]*L.y+n[2]*L.z,nh=Math.max(0,n[0]*HV.x+n[1]*HV.y+n[2]*HV.z);return 2.6*nl+3.2*Math.pow(nh,10)-.6;};
      for(let i=i0;i<i1;i++)for(const [u,v,an,d] of X){let mm=m,sh=0;if(sfn){const q2=sfn((i+.5)*c,an,d);if(q2==null)continue;if(q2===0){mm=0;}else if(typeof q2==='string')mm=q2;else{mm=q2[0];sh=q2[2];}}
        if(mm&&t>=4&&d>r-c*1.5)sh=S8((sh||8)+rnd(an));
        if(ax==='y')put(u,i,v,mm,tn,sh);else if(ax==='x')put(i,u,v,mm,tn,sh);else put(u,v,i,mm,tn,sh);}},
    seg(x0,y0,z0,x1,y1,z1,r,m,tn){const thin=r<.6*c,R=thin?.501*c:r;if(thin){const sn=v=>(Math.floor(v/c)+.5)*c;x0=sn(x0);y0=sn(y0);z0=sn(z0);x1=sn(x1);y1=sn(y1);z1=sn(z1);}
      const dx=x1-x0,dy=y1-y0,dz=z1-z0,LL=dx*dx+dy*dy+dz*dz||1e-9;
      for(let y=lo(Math.min(y0,y1)-R);y<hi(Math.max(y0,y1)+R);y++)for(let z=lo(Math.min(z0,z1)-R);z<hi(Math.max(z0,z1)+R);z++)for(let x=lo(Math.min(x0,x1)-R);x<hi(Math.max(x0,x1)+R);x++){
        const px=(x+.5)*c-x0,py=(y+.5)*c-y0,pz=(z+.5)*c-z0;let s=(px*dx+py*dy+pz*dz)/LL;s=s<0?0:s>1?1:s;const ex=px-dx*s,ey=py-dy*s,ez=pz-dz*s;
        if(thin?Math.max(Math.abs(ex),Math.abs(ey),Math.abs(ez))<R:ex*ex+ey*ey+ez*ez<=R*R)put(x,y,z,m,tn);}},
    path(pts,r,m,tn){for(let i=1;i<pts.length;i++)P.seg(pts[i-1][0],pts[i-1][1],pts[i-1][2],pts[i][0],pts[i][1],pts[i][2],r,m,tn);},
    glow(x,y,z,m,s){P.G.push({x,y,z,m,s,L:cur});},
    orb(cx,cy,cz,r,n,m,s,tilt){P.O.push({cx,cy,cz,r,n,m,s,tilt:tilt||0});},
    float(anim,fn){const l={M:new Map(),anim};layers.push(l);const pv=cur;cur=l;fn();cur=pv;}};
  return P;}
/* ===== 무늬 (규칙만, 무작위 없음) ===== */
const S8=v=>clamp(Math.round(v),1,15);
const grain=(px,py,pz)=>S8(8+3.4*Math.sin(py*170+Math.sin(px*13)*6+pz*40)+1.4*Math.sin(px*41));// 나뭇결 (길이 방향)
const damask=(px,py,pz)=>S8(8+3*Math.sin(px*90+Math.sin(py*170+pz*60)*2.6));// 다마스커스 물결
const scroll=(u,v,k)=>{const a=Math.sin(u*k+2.2*Math.sin(v*k*.9))*Math.cos(v*k*1.3-1.6*Math.sin(u*k*.7));return Math.abs(a)<.16;};// 덩굴 각인 선
const orn=(u,v,h,c)=>{const hb=h/2;if(Math.abs(v)>hb)return 0;if(Math.abs(Math.abs(v)-hb)<c*.55)return 2;if(Math.abs(Math.abs(v)-hb+c*2)<c*.4)return 0;
  const lam=h*1.6,ph=u/lam*Math.PI*2,vv=Math.sin(ph)*hb*.42;if(Math.abs(v-vv)<c*.6)return 1;
  const k=Math.round(ph/Math.PI-.5),pk=(k+.5)*Math.PI,lu=pk/(Math.PI*2)*lam,lv=(k%2?-1:1)*hb*.12,du=(u-lu)/(hb*.32),dv=(v-lv-(k%2?1:-1)*hb*.42*.0)/(hb*.2);
  if(du*du+dv*dv<1)return 3;const cu=(u-lu-lam*.25)/(hb*.2),cv=(v+(k%2?-1:1)*hb*.55)/(hb*.2);if(Math.abs(Math.hypot(cu,cv)-1)<.45&&Math.abs(v)<hb-c*2.5)return 1;return 0;};
const checker=(u,v,p)=>{const a=Math.round(u/p),b=Math.round(v/p);return Math.abs((u/p-a))<.18||Math.abs((v/p-b))<.18;};
/* ===== 칸 → 메쉬 ===== */
const DIRS=[[1,0,0,[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]],[-1,0,0,[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[0,1,0,[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]],
 [0,-1,0,[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[0,0,1,[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[0,0,-1,[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]]];
const AOV=[.42,.62,.82,1];
function mesh(M,t,c){
  if(!M.size)return null;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
  for(const k of M.keys()){const x=k%1024-512,y=Math.floor(k/1024)%1024-512,z=Math.floor(k/1048576)-512;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}
  x0--;y0--;z0--;const NX=x1-x0+2,NY=y1-y0+2,NZ=z1-z0+2,A=new Uint16Array(NX*NY*NZ),I=(x,y,z)=>(y*NZ+z)*NX+x;
  for(const [k,v] of M)A[I(k%1024-512-x0,Math.floor(k/1024)%1024-512-y0,Math.floor(k/1048576)-512-z0)]=v;
  const g=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?0:A[I(x,y,z)]&255;
  const TN=new Uint8Array(A.length);
  for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const v=A[I(x,y,z)];if(!v)continue;const m=v&255,f=(v>>8)&7;let tn=1;
    if(f)tn=f-1;else{const up=g(x,y+1,z)!==m;if(t<=2)tn=up?2:(t===1&&g(x,y-1,z)!==m?0:1);else{tn=up?2:(g(x,y-1,z)!==m?0:1);if(up&&(g(x+1,y,z)!==m||g(x-1,y,z)!==m||g(x,y,z+1)!==m||g(x,y,z-1)!==m))tn=3;
      if(t===3&&MT[m]&&tn===1&&(x+y+z0+x0+y0)%7===0)tn=3;}}
    TN[I(x,y,z)]=tn;}
  const sunRay=(px,py,pz)=>{let x=Math.floor(px),y=Math.floor(py),z=Math.floor(pz);const sx=Math.sign(L.x),sy=Math.sign(L.y),sz=Math.sign(L.z);
    let tx=(sx>0?x+1-px:px-x)/Math.abs(L.x),ty=(sy>0?y+1-py:py-y)/Math.abs(L.y),tz=(sz>0?z+1-pz:pz-z)/Math.abs(L.z);const dx=1/Math.abs(L.x),dy=1/Math.abs(L.y),dz=1/Math.abs(L.z);
    for(let i=0;i<600;i++){if(tx<ty&&tx<tz){x+=sx;tx+=dx;}else if(ty<tz){y+=sy;ty+=dy;}else{z+=sz;tz+=dz;}if(x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ)return 1;if(A[I(x,y,z)])return 0;}return 1;};
  const P0=[],C0=[],P1=[],C1=[],cells=[];let tris=0;const spk=t>=4?1.25:1;
  for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const v=A[I(x,y,z)];if(!v)continue;const m=v&255,sh=(v>>11)&15,sf=sh?.6+sh*.05:1,al0=ALB[m][TN[I(x,y,z)]],al=[al0[0]*sf,al0[1]*sf,al0[2]*sf],em=EM[m],pos=em?P1:P0,col=em?C1:C0;let rec=false;
    for(const [dx,dy,dz,cs] of DIRS){if(g(x+dx,y+dy,z+dz))continue;tris+=2;
      let a=null,s=null;if(!em){a=amb(dx,dy,dz);const ndl=Math.max(0,dx*L.x+dy*L.y+dz*L.z),sh2=ndl>0?sunRay(x+.5+dx*.55,y+.5+dy*.55,z+.5+dz*.55):1;s=SUN.map(k=>k*ndl*sh2);
        if(t>=3){const rb=Math.max(0,dx*LB.x+dy*LB.y+dz*LB.z);a=a.map((k,i)=>k+RIM[i]*rb*.6);if(MT[m]){const sp=Math.pow(Math.max(0,dx*HV.x+dy*HV.y+dz*HV.z),3)*spk;s=s.map((k,i)=>k+[1.3,1.15,1][i]*sp);}}}
      const ao=[];for(const [p,q,e] of cs){if(em){ao.push(3);continue;}const ox=p?1:-1,oy=q?1:-1,oz=e?1:-1,nx=x+dx,ny=y+dy,nz=z+dz;let s1,s2,cc;
        if(dx){s1=g(nx,y+oy,z);s2=g(nx,y,z+oz);cc=g(nx,y+oy,z+oz);}else if(dy){s1=g(x+ox,ny,z);s2=g(x,ny,z+oz);cc=g(x+ox,ny,z+oz);}else{s1=g(x+ox,y,nz);s2=g(x,y+oy,nz);cc=g(x+ox,y+oy,nz);}
        ao.push(s1&&s2?0:3-(!!s1+!!s2+!!cc));}
      const ord=ao[0]+ao[2]>ao[1]+ao[3]?[0,1,2,0,2,3]:[1,2,3,1,3,0];
      for(const i of ord){const [p,q,e]=cs[i],f=AOV[ao[i]];pos.push((x+p+x0)*c,(y+q+y0)*c,(z+e+z0)*c);
        let r,gg,b;if(em){r=tm(al[0]*em);gg=tm(al[1]*em);b=tm(al[2]*em);}else{const k=.55+.45*f;r=tm(al[0]*(a[0]*f+s[0]*k));gg=tm(al[1]*(a[1]*f+s[1]*k));b=tm(al[2]*(a[2]*f+s[2]*k));}
        col.push(r,gg,b);if(!rec){rec=true;cells.push((x+x0+.5)*c,(y+y0+.5)*c,(z+z0+.5)*c,r,gg,b);}}}}
  const mk=(p,cl)=>{if(!p.length)return null;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));return geo;};
  return {geo:mk(P0,C0),egeo:mk(P1,C1),tris,cells,vox:M.size};}
/* ===== 탄 하나: 놋쇠 탄피 + 구리 탄두 (x 방향) ===== */
function round1(P,x,y,z,len,r){P.cyl('x',x,y,z,r,x,x+len*.7,'brass');P.cyl('x',x,y,z,r*1.08,x,x+len*.05,'brass');P.cyl('x',x,y,z,r*.55,x-.0015,x+.0008,'copper');
  for(let i=0;i<4;i++){const a=i/4,b=(i+1)/4;P.cyl('x',x,y,z,r*(1-a*a*.85),x+len*(.7+.3*a),x+len*(.7+.3*b),'copper');}}
function pistol(P){P.box(.02,.1,-.02,.3,.16,.02,'dark');P.box(.06,.07,-.018,.28,.1,.018,'iron');P.box(.03,-.06,-.02,.1,.08,.02,'poly');P.box(.0,-.06,-.02,.06,.02,.02,'poly');P.box(.1,.02,-.006,.14,.03,.006,'iron');P.box(.27,.16,-.006,.29,.18,.006,'iron');}
function smg(P){P.box(.1,.05,-.03,.42,.13,.03,'dark');P.cyl('x',0,.1,0,.016,.42,.55,'iron');P.box(.26,-.17,-.022,.31,.05,.022,'iron');for(let y=-.15;y<.04;y+=.04)P.box(.258,y,-.023,.312,y+.01,.023,'dark');
  P.box(.16,-.08,-.025,.21,.05,.025,'poly');P.path([[.1,.1,0],[0,.1,0],[0,.02,0],[.1,.04,0]],.012,'iron');P.box(.12,.13,-.008,.15,.16,.008,'iron');P.box(.38,.13,-.008,.4,.16,.008,'iron');
  P.box(.2,.02,-.006,.25,.03,.006,'iron');P.box(.32,.065,.03,.4,.115,.034,'iron');P.box(.3,.08,-.034,.36,.11,-.03,'iron');P.box(.52,.085,-.02,.56,.115,.02,'dark');}
function rifle(P){for(let i=0;i<5;i++){const x=i*.045;P.box(x,.0+.02*(4-i)/4,-.03,x+.05,.12,.03,'poly');}P.box(0,-.01,-.032,.015,.125,.032,'rubber');for(let x=.05;x<.2;x+=.04)P.box(x,.0,-.031,x+.015,.012,.031,'dark');
  P.box(.22,.03,-.034,.5,.12,.034,'dark');P.box(.5,.04,-.034,.76,.115,.034,'poly');for(let x=.53;x<.74;x+=.05)P.box(x,.06,-.035,x+.025,.095,.035,'dark');
  for(let x=.24;x<.74;x+=.028)P.box(x,.12,-.022,x+.016,.135,.022,'dark');P.box(.22,.12,-.018,.75,.126,.018,'dark');
  P.cyl('x',0,.08,0,.014,.76,.88,'iron');P.box(.86,.06,-.02,.91,.1,.02,'iron');for(let x=.865;x<.905;x+=.014)P.box(x,.065,-.021,x+.006,.095,.021,0);
  for(let i=0;i<6;i++){P.box(.36+i*.012,.03-i*.04,-.024,.41+i*.012,.03-(i-1)*.04,.024,'dark');P.box(.36+i*.012,.03-i*.04+.015,-.025,.41+i*.012,.03-i*.04+.022,.025,'iron');}
  P.box(.27,-.09,-.026,.32,.03,.026,'poly');P.box(.29,.02,-.004,.31,.04,.004,'iron');P.path([[.27,.03,0],[.28,.0,0],[.34,.0,0],[.35,.03,0]],.005,'iron');
  P.cyl('x',0,.18,0,.028,.3,.5,'dark');P.cyl('x',0,.18,0,.035,.47,.53,'dark');P.cyl('x',0,.18,0,.035,.27,.31,'dark');P.cyl('x',0,.18,.0,.024,.53,.535,'gemB');
  P.cyl('y',.4,0,0,.012,.18,.215,'dark');P.box(.34,.13,-.012,.37,.155,.012,'iron');P.box(.44,.13,-.012,.47,.155,.012,'iron');P.box(.42,.075,.034,.46,.095,.044,'iron');P.box(.4,.07,-.036,.46,.1,-.034,'iron');
  P.path([[.02,.0,.032],[.05,-.02,.032],[.08,.0,.032]],.004,'iron');}
function lmg(P){// 강철 폭풍 — 전설: 블루드 강철 + 금 상감 각인 + 호두나무 + 낱발 탄띠
  const c=P.c;
  // 개머리판: 호두나무 결, 둥근 모서리, 금 메달
  P.fill(0,-.04,-.026,.27,.13,.026,(x,y,z)=>{const bot=lerp(-.035,.04,x/.27);if(y<bot||y>.125)return null;const r=.009,dy=Math.min(y-bot,.125-y),dz=.026-Math.abs(z);if(dy<r&&dz<r&&(r-dy)**2+(r-dz)**2>r*r)return null;
    const sz=Math.abs(z)>.026-c*1.1,md=((x-.14)/.045)**2+((y-.06)/.028)**2;if(sz&&md<1)return md>.7?['gold',null,10]:(orn(x-.14,y-.06,.03,c)?['gold',null,12]:['walnut',null,5]);return ['walnut',null,grain(x,y,z)];});
  P.box(0,-.04,-.027,.012,.128,.027,'blued');for(let y=-.03;y<.12;y+=.012)P.box(-.002,y,-.028,.002,y+.004,.028,'blued');
  // 손잡이: 체크 무늬 호두나무 + 금 바닥 뚜껑
  const gA=[.3,.05],gB=[.24,-.11],gl=Math.hypot(gB[0]-gA[0],gB[1]-gA[1]),gu=[(gB[0]-gA[0])/gl,(gB[1]-gA[1])/gl];
  P.fill(.2,-.13,-.024,.33,.06,.024,(x,y,z)=>{const dx=x-gA[0],dy=y-gA[1],s=dx*gu[0]+dy*gu[1],n=dx*-gu[1]+dy*gu[0];if(s<0||s>gl||Math.abs(n)>.024)return null;const dz=.022-Math.abs(z);if(dz<0)return null;
    const r=.008,dn=.024-Math.abs(n);if(dn<r&&dz<r&&(r-dn)**2+(r-dz)**2>r*r)return null;if(s>gl-.012)return ['gold',null,9];
    if(dz<c*1.05&&s>.02&&s<gl-.02&&checker(s+n,s-n,.009))return null;return ['walnut',null,grain(y,x,z)];});
  P.path([[.29,.045,0],[.3,.0,0],[.36,-.008,0],[.375,.035,0]],.005,'gold');P.path([[.33,.04,0],[.325,.015,0],[.335,.0,0]],.004,'gold');
  // 몸통: 블루드 강철, 파낸 판 안에 금 덩굴, 리벳
  P.rbox(.26,.03,-.036,.63,.16,.036,.007,'blued',(x,y,z,m)=>{const side=Math.abs(z)>.036-c*1.2;
    if(side&&x>.29&&x<.43&&y>.055&&y<.13)return orn(x,y-.0925,.075,c)?['gold',null,11]:0;return m;});
  for(const s of [-1,1])P.fill(.29,.055,s>0?.036-c*2.2:-.036+c*1.2,.43,.13,s>0?.036-c*1.2:-.036+c*2.2,(x,y)=>orn(x,y-.0925,.075,c)?['gold',null,11]:['blued',null,4]);
  for(let x=.275;x<.62;x+=.024)for(const s of [-1,1])for(const y of [.042,.148])P.ell(x,y,s*.036,.0035,.0035,.003,'silver');
  P.box(.27,.05,.035,.3,.07,.038,'silver');P.box(.26,.03,-.037,.63,.036,.037,'gold');
  P.box(.45,.09,-.04,.53,.12,-.035,0);
  P.cyl('z',.57,.115,0,.007,-.06,-.036,'silver');P.ell(.57,.115,-.062,.009,.009,.006,'silver');
  // 덮개 + 홈 + 가늠자(삼중수소 점)
  P.rbox(.28,.155,-.032,.52,.19,.032,.006,'blued');for(let x=.3;x<.5;x+=.018)P.box(x,.185,-.031,x+.006,.191,.031,0);P.box(.27,.16,-.012,.3,.2,.012,'gold');
  P.box(.49,.19,-.012,.52,.23,.012,'blued');P.cyl('x',.505,.215,0,.009,.488,.522,0,null,.005);P.box(.504,.214,-.002,.507,.218,.002,'tritium');
  // 탄통 + 낱발 탄띠
  P.rbox(.49,-.14,-.046,.62,.032,.075,.006,'gun',(x,y,z,m)=>(Math.round((y+.2)/.022)%2===0&&Math.abs(z-.075)<c*1.1)?['gun',null,6]:m);P.box(.49,-.14,.07,.505,.032,.077,'brass');P.box(.605,-.14,.07,.62,.032,.077,'brass');P.box(.54,-.05,.074,.57,-.02,.08,'brass');
  const bp=[];for(let i=0;i<=10;i++){const a=i/10;bp.push([.52,lerp(.035,.165,a),.07-Math.sin(a*Math.PI*.5)*.035+Math.sin(a*Math.PI)*.02]);}
  for(let i=0;i<bp.length;i++){const [x,y,z]=bp[i];round1(P,x,y,z,.058,.0055);P.box(x+.012,y-.007,z-.003,x+.022,y+.007,z+.003,'steel');}
  // 총열: 구멍 뚫린 방열판 + 홈 판 총열 + 새장 소염기 + 가늠쇠
  P.cyl('x',0,.1,0,.03,.62,.68,'blued');P.cyl('x',0,.1,0,.032,.63,.64,'gold');
  P.cyl('x',0,.1,0,.044,.68,.92,'blued',null,.036,(x,an)=>{const k=Math.round((x-.68)/.02),o=k%2?.5:0;const h=Math.abs(((an/(Math.PI*2)*10+o)%1+1)%1-.5)<.2&&Math.abs((x-.68)/.02-k)<.28;return h?0:'blued';});
  P.cyl('x',0,.1,0,.019,.66,1.09,'gun',null,0,(x,an,d)=>d>.019-P.c*1.1&&Math.abs(((an/(Math.PI*2)*6)%1+1)%1-.5)<.15?['gun',null,5]:'gun');
  P.cyl('x',0,.1,0,.046,.915,.93,'gold');P.cyl('x',0,.1,0,.046,.675,.69,'gold');
  P.cyl('x',0,.1,0,.024,1.09,1.16,'blued',null,0,(x,an,d)=>{if(d<.007)return 0;return d>.012&&Math.abs(((an/(Math.PI*2)*4)%1+1)%1-.5)<.12&&x>1.1&&x<1.15?0:'blued';});
  P.box(.93,.06,-.015,.97,.1,.015,'blued');P.box(.99,.12,-.01,1.01,.165,.01,'blued');for(const s of [-1,1])P.box(.985,.12,s*.014,1.015,.17,s*.02,'blued');P.box(.998,.16,-.002,1.002,.165,.002,'tritium');
  // 운반 손잡이 (호두나무) + 양각대
  for(const x of [.6,.72])P.path([[x,.14,0],[x,.2,0],[x,.235,0]],.006,'blued');P.rbox(.585,.225,-.014,.735,.25,.014,.006,'walnut',(x,y,z)=>['walnut',null,grain(y,x,z)]);
  P.cyl('x',0,.072,0,.012,.9,.94,'blued');for(const s of [-1,1]){P.seg(.92,.065,s*.012,.99,-.1,s*.09,.011,'blued');P.seg(.99,-.1,s*.09,1.03,-.22,s*.12,.008,'steel');
    for(let k=1;k<4;k++){const a=k/4;P.ell(lerp(.92,.99,a),lerp(.065,-.1,a),s*lerp(.012,.09,a),.008,.008,.008,'blued');}P.ell(1.035,-.225,s*.122,.012,.006,.012,'rubber');}
  P.path([[.06,-.02,.028],[.08,-.035,.028],[.1,-.02,.028]],.003,'silver');P.glow(1.17,.1,0,'holy',.0001);}
function rotary(P){// 신화 중화기 (가칭) — 6열 회전 총열, 다마스커스 강철, 금 세공, 상아
  const c=P.c,Y=.1;
  // 몸통 (모터 하우징): 다마스커스 + 금 덩굴 상감 + 금 띠
  P.cyl('x',0,Y,0,.078,.2,.56,'gun',null,0,(x,an,d)=>{if(d>.078-c*1.2){const v=Math.cos(an)*.078;if(x>.29&&x<.48&&Math.sin(an)>-.2){const o=orn(x,v-.0,.09,c);if(o)return ['gold',null,o===2?10:12];}}return ['gun',null,S8(8+2.2*Math.sin(x*110+Math.sin(an*5+x*40)*2.4))];});
  for(const x of [.2,.27,.49,.545])P.cyl('x',0,Y,0,.083,x,x+.015,'gold',null,0,(xx,an)=>['gold',null,Math.round(an*9/Math.PI)%2?9:12]);
  P.cyl('x',0,Y,0,.072,.185,.2,'blued');P.cyl('x',0,Y,0,.05,.18,.186,'ivory');
  // 뒤 문장: 금 방패 + 붉은 법랑 + 왕관
  P.fill(.17,Y-.04,-.04,.182,Y+.05,.04,(x,y,z)=>{const u=z/.032,v=(y-Y)/.04;const inS=v<.9&&v>-1&&Math.abs(u)<1-Math.max(0,-v-.2)*.9;if(!inS)return null;return Math.abs(u)<.6&&v<.6&&v>-.55?['gemR',null,8]:['gold',null,10];});
  for(const z of [-.02,0,.02])P.box(.17,Y+.035,z-.005,.18,Y+.055,z+.005,'gold');
  // 위: 방열 핀
  for(let x=.3;x<.47;x+=.014)P.fill(x,Y+.06,-.04,x+.007,Y+.1,.04,(px,py,pz)=>Math.hypot(py-Y,pz)<.1?['blued',null,8]:null);
  // 상아 권총손잡이 (체크) + 금 방아쇠울
  const gA=[.26,Y-.06],gB=[.21,Y-.2],gl=Math.hypot(gB[0]-gA[0],gB[1]-gA[1]),gu=[(gB[0]-gA[0])/gl,(gB[1]-gA[1])/gl];
  P.fill(.17,Y-.22,-.024,.29,Y-.04,.024,(x,y,z)=>{const dx=x-gA[0],dy=y-gA[1],s=dx*gu[0]+dy*gu[1],n=dx*-gu[1]+dy*gu[0];if(s<0||s>gl||Math.abs(n)>.024)return null;const dz=.022-Math.abs(z);if(dz<0)return null;
    const r=.009,dn=.024-Math.abs(n);if(dn<r&&dz<r&&(r-dn)**2+(r-dz)**2>r*r)return null;if(s>gl-.014)return ['gold',null,10];if(Math.abs(n)>.018)return ['gold',null,9];
    if(dz<c*1.05&&s>.02&&s<gl-.024&&checker(s+n,s-n,.007))return ['ivory',null,5];return ['ivory',null,9];});
  P.path([[.25,Y-.06,0],[.26,Y-.1,0],[.32,Y-.105,0],[.33,Y-.07,0]],.005,'gold');P.path([[.28,Y-.065,0],[.275,Y-.085,0],[.285,Y-.1,0]],.004,'gold');
  // 위 손잡이: 금 아치 + 가죽 감개(바느질)
  for(const x of [.29,.47])P.path([[x,Y+.07,0],[x,Y+.13,0]],.008,'gold');P.cyl('x',.38,Y+.14,0,.014,.28,.48,'leather',null,0,(x,an)=>Math.abs(((x/.012)%1+1)%1-.5)<.12&&Math.abs(an-1.57)<.5?['cloth',null,10]:['leather',null,8]);
  // 탄창 드럼: 블루드 + 놋쇠 테 + 금 문장 + 리벳 + 탄이 보이는 창
  const DX=.45,DY=Y-.13,DR=.115;P.cyl('z',DX,DY,0,DR,.05,.15,'blued');P.cyl('z',DX,DY,0,DR+.004,.05,.058,'brass',null,DR-.006);P.cyl('z',DX,DY,0,DR+.004,.142,.15,'brass',null,DR-.006);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;P.ell(DX+Math.cos(a)*(DR-.012),DY+Math.sin(a)*(DR-.012),.151,.0045,.0045,.003,'silver');}
  P.cyl('z',DX,DY,0,.045,.148,.156,'gold',null,0,(z,an,d)=>d<.022?['gemR',null,d<.01?12:8]:(d<.03?['gold',null,12]:(Math.abs(((an/(Math.PI*2)*12)%1+1)%1-.5)<.22?['gold',null,10]:['gold',null,7])));
  for(let i=0;i<5;i++){const a=-1.9+i*.36;for(let k=0;k<2;k++){const r0=DR-.03-k*.026,cx=DX+Math.cos(a)*r0,cy=DY+Math.sin(a)*r0;P.box(cx-.011,cy-.011,.146,cx+.011,cy+.011,.152,0);round1(P,cx-.03,cy,.14,.06,.0062);}}
  // 급탄 슈트: 연결판 + 리벳
  const ch=[];for(let i=0;i<=8;i++){const a=i/8;ch.push([lerp(.5,.5,a),lerp(DY+.08,Y-.02,a),lerp(.13,.075,a)+Math.sin(a*Math.PI)*.04]);}
  for(let i=0;i<ch.length;i++){const [x,y,z]=ch[i];P.rbox(x-.035,y-.009,z-.012,x+.035,y+.009,z+.012,.004,i%2?'gun':'blued');P.ell(x+.03,y,z+.012,.003,.003,.003,'brass');}
  // 회전 총열 다발 (돔): 앞·중간·뒤 고정쇠 + 총구 구멍
  P.float({spin:'x',spd:3.2,at:[0,Y,0]},()=>{const R=.046;
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2,by=Y+Math.sin(a)*R,bz=Math.cos(a)*R;P.cyl('x',0,by,bz,.012,.56,1.3,'gun',null,0,(x,an2,d)=>d<.0045&&x>1.28?0:(d>.012-c*1.1&&Math.abs(((an2/(Math.PI*2)*4)%1+1)%1-.5)<.14&&x>.96&&x<1.22?['gun',null,6]:'gun'));}
    P.cyl('x',0,Y,0,.02,.56,1.25,'blued');
    for(const [x0,x1] of [[.56,.62],[.9,.93],[1.22,1.26]])P.cyl('x',0,Y,0,.066,x0,x1,'gold',null,0,(x,an,d)=>{for(let i=0;i<6;i++){const a=i/6*Math.PI*2;if(Math.hypot(Math.cos(an)*d-Math.sin(a)*R,Math.sin(an)*d-Math.cos(a)*R)<.013)return null;}
      return ['gold',null,scroll(x*3,an*.066,300)?12:9];});
    P.cyl('x',0,Y,0,.07,.585,.595,'blued');});
  // 앞 손잡이 (호두나무) + 가죽 멜빵
  P.rbox(.66,Y-.2,-.02,.705,Y-.06,.02,.008,'walnut',(x,y,z)=>['walnut',null,grain(y,x,z)]);P.cyl('y',.6825,0,0,.026,Y-.21,Y-.195,'gold');P.cyl('x',0,Y,0,.05,.64,.72,'blued',null,.03);
  P.path([[.2,Y-.05,-.08],[.35,Y-.25,-.085],[.55,Y-.27,-.085],[.65,Y-.06,-.08]],.006,'leather');}
/* ===== 마법 (+y = 위) ===== */
const facet=(cx,cy,cz,a,b,m)=>(px,py,pz)=>{const u=(px-cx)/a,v=(py-cy)/b,w=(pz-cz)/a,s=Math.abs(u)+Math.abs(v)+Math.abs(w);if(s>1)return null;// 깎인 보석: 면마다 다른 명암
  return [m,null,S8(8+(u>0?2:-2)+(v>0?3:-1)+(w>0?1:-2)+(s<.55?2:0))];};
function wand(P){P.seg(0,0,0,0,.3,0,.016,'wood');P.box(-.02,.0,-.02,.02,.09,.02,'leather');P.ell(0,.32,0,.025,.03,.025,'gemB');}
function staff(P){P.cyl('y',0,0,0,.026,0,1.22,'wood');P.cyl('y',0,0,0,.032,0,.06,'iron');P.cyl('y',0,0,0,.032,.55,.72,'leather');for(let y=.57;y<.72;y+=.03)P.cyl('y',0,0,0,.034,y,y+.008,'leather');
  P.path([[0,1.2,0],[.02,1.34,0],[.1,1.4,0],[.18,1.36,0],[.2,1.26,0]],.026,'wood');P.seg(.2,1.26,0,.2,1.18,0,.006,'cloth');P.ell(.2,1.13,0,.035,.045,.035,'gemB');}
function estaff(P){P.aura='fire';P.cyl('y',0,0,0,.028,0,1.3,'bark');for(const y of [.3,.7,1.1])P.cyl('y',0,0,0,.036,y,y+.04,'iron');P.cyl('y',0,0,0,.034,.5,.66,'leather');
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;P.path([[0,1.28,0],[Math.cos(a)*.09,1.36,Math.sin(a)*.09],[Math.cos(a)*.1,1.46,Math.sin(a)*.1],[Math.cos(a)*.05,1.52,Math.sin(a)*.05]],.016,'iron');}
  P.ell(0,1.42,0,.07,.075,.07,'gemR');P.ell(0,1.42,0,.03,.035,.03,'fire');P.glow(0,1.42,0,'fire',.35);P.box(.02,1.24,-.008,.05,1.32,.008,'red');P.path([[.04,1.3,0],[.08,1.2,.02],[.07,1.08,.0]],.012,'red');}
function scepter(P){P.aura='arcane';const c=P.c;// 대마법사의 홀 — 전설
  P.cyl('y',0,0,0,.028,.05,1.12,'gold',null,0,(y,an,d)=>{const h=((an/(Math.PI*2)+y*7)%1+1)%1;return d>.028-c*1.2&&h<.18?['gold',null,13]:['gold',null,9];});
  P.cyl('y',0,0,0,.032,.42,.66,'leather',null,0,(y,an)=>Math.abs(((y/.018+an/Math.PI)%1+1)%1-.5)<.1?['leather',null,5]:['leather',null,9]);for(const y of [.4,.66])P.cyl('y',0,0,0,.036,y,y+.015,'gold');
  for(let i=0;i<3;i++)P.cyl('y',0,0,0,.04-i*.006,.0+i*.02,.02+i*.02,'gold');P.fill(-.03,-.05,-.03,.03,.002,.03,facet(0,-.02,0,.03,.035,'amethyst'));
  P.cyl('y',0,0,0,.07,1.1,1.16,'gold',null,.04);for(let i=0;i<8;i++){const a=i*Math.PI/4;P.ell(Math.cos(a)*.072,1.13,Math.sin(a)*.072,.008,.008,.008,i%2?'gemR':'gemB');}
  for(const s of [-1,1])for(let i=0;i<6;i++){const y=1.15+i*.035,x0=s*(.05+i*.012),x1=s*(.24-i*.022);P.fill(Math.min(x0,x1),y,-.012,Math.max(x0,x1),y+.03,.012,(x,yy,z)=>{const f=(Math.abs(x)-Math.abs(x0))/Math.abs(x1-x0);if(yy-y>.03*(1-f*.6))return null;return ['gold',null,Math.round((Math.abs(x)/.012))%2?9:12];});}
  P.float({bob:.022,spd:1.8},()=>{P.fill(-.07,1.2,-.07,.07,1.5,.07,facet(0,1.35,0,.065,.14,'amethyst'));P.ell(0,1.35,0,.02,.04,.02,'arcane');P.fill(-.02,1.52,-.02,.02,1.58,.02,facet(0,1.55,0,.018,.03,'amethyst'));});
  P.glow(0,1.35,0,'arcane',.6);
  P.float({spin:'y',spd:1.3,at:[0,0,0]},()=>{P.cyl('y',0,0,0,.13,1.33,1.345,'rune',null,.115);for(let i=0;i<3;i++){const a=i*2.094;P.fill(Math.cos(a)*.2-.02,1.3,Math.sin(a)*.2-.02,Math.cos(a)*.2+.02,1.4,Math.sin(a)*.2+.02,facet(Math.cos(a)*.2,1.35,Math.sin(a)*.2,.018,.04,'amethyst'));}});}
function worldtree(P){P.aura='life';const c=P.c;// 세계수 지팡이 — 신화
  const bark=(px,py,pz)=>['bark',null,S8(8+2.5*Math.sin(Math.atan2(pz,px)*9+py*14))];
  for(let k=0;k<3;k++){const pts=[];for(let i=0;i<=40;i++){const y=.06+i*1.3/40,a=y*6+k*2.094,r=.034+.007*Math.sin(y*9);pts.push([Math.cos(a)*r,y,Math.sin(a)*r]);}
    for(let i=1;i<pts.length;i++){const [x0,y0,z0]=pts[i-1],[x1,y1,z1]=pts[i];P.fill(Math.min(x0,x1)-.024,y0-.01,Math.min(z0,z1)-.024,Math.max(x0,x1)+.024,y1+.01,Math.max(z0,z1)+.024,(px,py,pz)=>{const s=clamp((py-y0)/(y1-y0||1),0,1),cx=lerp(x0,x1,s),cz=lerp(z0,z1,s);return Math.hypot(px-cx,pz-cz)<.027?bark(px,py,pz):null;});}}
  for(const y of [.45,.95])P.cyl('y',0,0,0,.068,y,y+.03,'gold',null,.04,(yy,an)=>['gold',null,Math.round(an*8/Math.PI)%2?9:13]);P.cyl('y',0,0,0,.05,0,.08,'gold',null,0,(y,an)=>['gold',null,Math.round(an*6/Math.PI)%2?9:12]);
  for(let i=0;i<5;i++){const a=i*1.257+.3;P.path([[0,.08,0],[Math.cos(a)*.05,.05,Math.sin(a)*.05],[Math.cos(a)*.085,.02,Math.sin(a)*.085],[Math.cos(a)*.1,0,Math.sin(a)*.1]],.009,'bark');}
  for(let i=0;i<9;i++){const a=i*.698+.2,h=1.34,pts=[[0,h,0],[Math.cos(a)*.09,h+.09,Math.sin(a)*.09],[Math.cos(a)*.18,h+.22,Math.sin(a)*.18],[Math.cos(a)*.22,h+.34,Math.sin(a)*.22],[Math.cos(a)*.17,h+.43,Math.sin(a)*.17]];P.path(pts,.014,'bark');
    for(let j=1;j<pts.length;j++){const [x,y,z]=pts[j];for(let q=0;q<5;q++){const b=a+q*1.26+j,lx=x+Math.cos(b)*.04,lz=z+Math.sin(b)*.04,ly=y+.01*q-.02;
      P.fill(lx-.042,ly-.014,lz-.042,lx+.042,ly+.016,lz+.042,(px,py,pz)=>{const u=(px-lx)*Math.cos(b)+(pz-lz)*Math.sin(b),v=-(px-lx)*Math.sin(b)+(pz-lz)*Math.cos(b);const w=.016*(1-(u/.042)**2);if(Math.abs(u)>.042||Math.abs(v)>w||Math.abs(py-ly-u*.25)>.006)return null;
        return [q%2?'leaf':'leaf2',null,Math.abs(v)<c*.8?12:8];});}}
    P.ell(Math.cos(a)*.2,h+.39,Math.sin(a)*.2,.016,.012,.016,'pink');P.ell(Math.cos(a+.3)*.14,h+.25,Math.sin(a+.3)*.14,.012,.01,.012,'pink');}
  for(let i=0;i<3;i++){const a=i*2.094+.5;P.path([[Math.cos(a)*.1,1.42,Math.sin(a)*.1],[Math.cos(a)*.12,1.32,Math.sin(a)*.12],[Math.cos(a)*.11,1.22,Math.sin(a)*.11]],.004,'leaf2');}
  P.float({bob:.03,spd:1.5},()=>{P.fill(-.09,1.4,-.09,.09,1.7,.09,facet(0,1.55,0,.08,.13,'emerald'));P.ell(0,1.55,0,.028,.045,.028,'life');});P.glow(0,1.55,0,'life',.9);
  P.float({spin:'y',spd:.8,at:[0,0,0]},()=>{for(let i=0;i<10;i++){const a=i*.628,r=.3,lx=Math.cos(a)*r,lz=Math.sin(a)*r,ly=1.5+Math.sin(i*1.9)*.08;
    P.fill(lx-.025,ly-.01,lz-.025,lx+.025,ly+.01,lz+.025,(px,py,pz)=>{const u=(px-lx)*Math.cos(a)+(pz-lz)*Math.sin(a),v=-(px-lx)*Math.sin(a)+(pz-lz)*Math.cos(a);return Math.abs(u)<.022&&Math.abs(v)<.01*(1-(u/.022)**2)+c*.3&&Math.abs(py-ly)<c?(i%3?['leaf2',null,11]:'life'):null;});}});}
/* 별빛 완드 — 신화 (완드 5단계). 손잡이 = 'wood'(몸통 재료로 바뀜) + 금 나선 상감, 은실 감은 자루, 금 갈퀴 위에 떠 있는 결정 'gemB'(룬 재료로 바뀜),
   뒤에 금 초승달, 둘레를 도는 룬 고리와 별 셋 */
function starwand(P){P.aura='arcane';const c=P.c,Y=.335;
  const star=(x,y,z,s,m)=>P.fill(x-s,y-s,z-s,x+s,y+s,z+s,(px,py,pz)=>{const u=Math.abs(px-x)/s,v=Math.abs(py-y)/s,w=Math.abs(pz-z)/s;return Math.sqrt(u)+Math.sqrt(v)<1&&w<.35?[m,null,u+v<.35?13:10]:null;});
  P.cyl('y',0,0,0,.022,.006,.028,'gold',null,0,(y,an)=>['gold',null,Math.round(an*6/Math.PI)%2?9:13]);
  P.fill(-.015,-.014,-.015,.015,.012,.015,facet(0,-.001,0,.014,.014,'gemB'));
  P.cyl('y',0,0,0,.0175,.028,.13,'wood',null,0,(y,an,d)=>{const h=((an/(Math.PI*2)+y*26)%1+1)%1;return d>.0175-c*1.6&&h<.13?['gold',null,12]:['wood',null,S8(8+2*Math.sin(an*5+y*80))];});
  for(const y of [.028,.124])P.cyl('y',0,0,0,.0215,y,y+.008,'gold');
  P.cyl('y',0,0,0,.025,.134,.148,'gold',null,0,(y,an)=>['gold',null,Math.round(an*8/Math.PI)%2?10:13]);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;P.ell(Math.cos(a)*.025,.141,Math.sin(a)*.025,.0045,.0045,.0045,i%2?'gemR':'gemB');}
  for(let i=0;i<7;i++){const y0=.148+i*.0175;P.cyl('y',0,0,0,.0145-i*.0006,y0,y0+.019,'wood');}
  {const pts=[];for(let i=0;i<=56;i++){const y=.15+i*.118/56,a=i*.62,r=.0152-i*.00007;pts.push([Math.cos(a)*r,y,Math.sin(a)*r]);}P.path(pts,.0021,'silver');}
  P.cyl('y',0,0,0,.016,.268,.282,'gold',null,0,(y,an)=>['gold',null,Math.round(an*4/Math.PI)%2?9:12]);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,q=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];P.path([q(.012,.28),q(.03,.297),q(.034,.322),q(.022,.346)],.0034,'gold');P.ell(...q(.021,.348),.004,.004,.004,'holy');}
  P.fill(-.068,.27,-.0055,.068,.40,.0055,(x,y,z)=>{const dy=y-Y,r1=Math.hypot(x,dy),r2=Math.hypot(x-.017,dy-.005);if(r1>.062||r2<.054)return null;return ['gold',null,Math.abs(z)<c*1.2?13:9];});
  star(-.044,Y+.042,0,.009,'holy');star(-.05,Y-.03,0,.006,'holy');
  P.float({bob:.007,spd:2},()=>{P.fill(-.03,.288,-.03,.03,.384,.03,facet(0,Y,0,.026,.046,'gemB'));P.ell(0,Y,0,.008,.015,.008,'arcane');});
  P.glow(0,Y,0,'arcane',.28);
  P.float({spin:'y',spd:1.6,at:[0,0,0]},()=>{P.cyl('y',0,0,0,.05,Y-.0015,Y+.0015,'rune',null,.0465);for(let i=0;i<3;i++){const a=i*2.094;star(Math.cos(a)*.05,Y,Math.sin(a)*.05,.008,'holy');}});}
function headScale(P,hx,hs,hy){if(hs===1||P._hs)return;P._hs=1;const Y=y=>hy+(y-hy)*hs,inH=(x,y,z)=>y>=hy-.02&&Math.abs(x)<.2&&Math.abs(z)<.3,o={box:P.box,ell:P.ell,cyl:P.cyl,seg:P.seg,glow:P.glow};
  P.box=(x0,y0,z0,x1,y1,z1,...r)=>inH((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)?o.box(x0*hx,Y(y0),z0*hs,x1*hx,Y(y1),z1*hs,...r):o.box(x0,y0,z0,x1,y1,z1,...r);
  P.ell=(cx,cy,cz,rx,ry,rz,...r)=>inH(cx,cy,cz)?o.ell(cx*hx,Y(cy),cz*hs,rx*hx,ry*hs,rz*hs,...r):o.ell(cx,cy,cz,rx,ry,rz,...r);
  P.seg=(x0,y0,z0,x1,y1,z1,rr,...r)=>inH((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)?o.seg(x0*hx,Y(y0),z0*hs,x1*hx,Y(y1),z1*hs,rr*hs,...r):o.seg(x0,y0,z0,x1,y1,z1,rr,...r);
  P.glow=(x,y,z,m,sz,...r)=>inH(x,y,z)?o.glow(x*hx,Y(y),z*hs,m,sz*hs,...r):o.glow(x,y,z,m,sz,...r);
  P.cyl=(ax,cx,cy,cz,rr,a0,a1,m,tn,r0,sfn)=>{const c=ax==='y'?[cx,(a0+a1)/2,cz]:ax==='x'?[(a0+a1)/2,cy,cz]:[cx,cy,(a0+a1)/2];if(!inH(c[0],c[1],c[2]))return o.cyl(ax,cx,cy,cz,rr,a0,a1,m,tn,r0,sfn);
    const A=ax==='y'?Y:ax==='x'?v=>v*hx:v=>v*hs,k=(hx+hs)/2;return o.cyl(ax,cx*hx,Y(cy),cz*hs,rr*k,A(a0),A(a1),m,tn,r0&&r0*k,sfn);};}
function human(P,o){
  const t=P.t,c=P.c,w=o.w||1,hip=o.leg||.86,tt=hip+.56,hy=tt+.06,ht=hy+.3,sx=.2*w+.05;headScale(P,t<=1?1.24:t===2?1.09:1,t<=1?1.1:t===2?1.05:1,hy);// 머리는 살짝만 키우고(해상도로) 얼굴 가로 6칸 = 피부·눈·피부·피부·눈·피부
  const k=t<=1?1.4:t===2?1.2:1;// 저등급은 팔다리 굵게 (머리만 커 보이지 않게)
  for(const s of [-1,1]){P.box(s*.025*w,.1,-.09*k,s*Math.min(.21,.17*k)*w,hip,.09*k,o.pants);P.box(s*.02*w,0,-.1*k,s*Math.min(.22,.18*k)*w,o.bootH||.15,.15+.03*(k-1),o.boot);}
  P.box(-.19*w,hip-.06,-.11,.19*w,hip+.06,.11,o.pants);
  P.box(-.2*w,hip+.04,-.12,.2*w,tt,.12,o.top);P.box(-.24*w,tt-.12,-.12,.24*w,tt,.12,o.top);
  if(o.belt)P.box(-.205*w,hip+.02,-.125,.205*w,hip+.08,.125,o.belt);
  P.box(-.06,tt-.02,-.06,.06,hy+.02,.06,o.skin);P.box(-.13,hy,-.13,.13,ht,.13,o.skin);
  const H={tt,hy,ht,hip,w,sx};P.rig={hip,tt,w,freeR:!o.hR,freeL:!o.hL,robe:o.pants===o.top};
  for(const s of [-1,1]){const hd=s<0?o.hR:o.hL,sl=o.sleeve||o.top;
    P.box(s*.2*w,tt-.32,-.06*k,s*(.2*w+.1*k),tt,.06*k,sl);
    const el=[s*sx,tt-.3,.0];let h;
    if(hd){h=[hd[0],tt+hd[1],hd[2]];P.seg(el[0],el[1],el[2],h[0],h[1],h[2],.05*k,sl);}else{h=[s*sx,tt-.66,0];P.box(s*.2*w,tt-.6,-.06*k,s*(.2*w+.1*k),tt-.3,.06*k,sl);}
    {const g=.045*Math.min(k,1.25);P.box(h[0]-g,h[1]-.05,h[2]-g,h[0]+g,h[1]+.05,h[2]+g,o.glove||o.skin);}H[s<0?'R':'L']=h;}
  if(t>=3){const kn=hip*.52,el=tt-.31,bh=o.bootH||.15,jm=o.knee||o.boot,em=o.glove||o.sleeve||o.top;
    for(const s of [-1,1]){const lx=s*.1*w,ax=s*sx,rb=o.pants===o.top;if(!rb){
      P.ell(lx,hip-.1,0,.085*w,.12,.095,o.pants);// 허벅지 위 두툼
      P.ell(lx,kn,.07,.07,.065,.04,jm);P.ell(lx,kn,0,.075,.05,.08,o.pants);// 무릎 (앞 덧판 + 관절)
      P.ell(lx,(kn+bh)/2+.02,-.06,.06,.1,.04,o.pants);// 종아리
      P.box(lx-.085*w,bh-.005,-.11,lx+.085*w,bh+.045,.165,o.boot);P.box(lx-.07*w,0,.15,lx+.07*w,.06,.19,o.boot);// 부츠 목 · 앞코
      if(t>=4){P.box(lx-.035,kn-.22,.085,lx+.035,kn-.07,.105,jm);P.ell(lx,kn,.1,.05,.045,.02,o.trim||'iron');}}// 로브는 다리 장식 없음
      P.ell(ax,tt-.03,0,.08,.065,.085,o.sleeve||o.top);// 어깨
      P.ell(ax,el,0,.062,.055,.065,em);if(t>=4)P.ell(ax,el,-.05,.045,.05,.03,o.trim||'iron');// 팔꿈치
      if(!(s<0?o.hR:o.hL))P.box(ax-.06,tt-.6,-.07,ax+.06,tt-.55,.07,em);// 손목 (빈손)
      if(!rb&&t>=5&&o.trim)P.box(lx-.088*w,bh+.04,-.112,lx+.088*w,bh+.055,.168,o.trim);}}
  if(o.hairM){P.box(-.14,ht-.08,-.14,.14,ht+.03,.12,o.hairM);P.box(-.14,hy+.06,-.14,.14,ht,-.06,o.hairM);
    for(const s of [-1,1])P.box(s*.12,hy+.15,-.14,s*.14,ht,.05,o.hairM);
    if(o.long)P.box(-.14,hy-.16,-.15,.14,ht,-.07,o.hairM);}
  if(!o.noEyes)for(const s of [-1,1]){if(t<=2)P.box(s*.052,hy+.17,.13-c/1.3,s*.1,hy+.22,.13,'eye',0);else P.box(s*.035,hy+.12,.13-c,s*.085,hy+.16,.13,'eye',0);if(t>=3&&o.hairM)P.box(s*.03,hy+.185,.13-c,s*.1,hy+.205,.13,o.hairM,0);}
  return H;}
const sword=(P,h,len,m,guard)=>{P.seg(h[0],h[1]+.05,h[2]+.02,h[0],h[1]+len,h[2]+len*.36,.024,m);P.box(h[0]-.08,h[1]+.05,h[2]-.02,h[0]+.08,h[1]+.085,h[2]+.05,guard||'iron');P.box(h[0]-.02,h[1]-.1,h[2]-.02,h[0]+.02,h[1]-.06,h[2]+.02,guard||'iron');};
function cape(P,H,m,len,flare,edge){const y1=H.tt-.02,y0=Math.max(.1,y1-len);for(let i=0;i<6;i++){const a=i/6,b=(i+1)/6,f=lerp(.24,.24+(flare||.08),b)*H.w,ya=lerp(y1,y0,a),yb=lerp(y1,y0,b),z0=-.18-.05*b,z1=-.12-.05*b;
  P.box(-f,yb,z0,f,ya,z1,m);if(edge){P.box(-f-.02,yb,z0,-f,ya,z1,edge);P.box(f,yb,z0,f+.02,ya,z1,edge);if(i===5)P.box(-f-.02,yb-.03,z0,f+.02,yb+.02,z1,edge);}}}
/* ===== 주인공 ===== */
function heroGun(P,t,H){const y=H.tt-.33,x=-.1;
  if(t<=2){P.box(x-.03,y-.02,-.06,x+.03,y+.06,.6,'dark');P.box(x-.022,y,.6,x+.022,y+.045,.76,'iron');P.box(x-.022,y-.18,.26,x+.022,y-.02,.33,'dark');if(t===2)P.box(x-.03,y-.1,-.06,x+.03,y+.05,.04,'poly');return;}
  if(t===3){P.box(x-.03,y-.02,.02,x+.03,y+.07,.66,'poly');P.box(x-.03,y-.12,-.1,x+.03,y+.06,.04,'poly');P.box(x-.025,y+.0,.66,x+.025,y+.05,.84,'iron');
    for(let i=0;i<5;i++)P.box(x-.022,y-.04-i*.04,.27+i*.012,x+.022,y-.0-i*.04,.33+i*.012,'dark');P.cyl('z',x,y+.12,0,.03,.18,.44,'dark');P.cyl('z',x,y+.12,0,.02,.44,.45,'gemB');return;}
  if(t===4){P.box(x-.04,y-.03,.0,x+.04,y+.09,.7,'steel');P.box(x-.042,y+.08,.0,x+.042,y+.1,.7,'gold');P.box(x-.04,y-.14,-.14,x+.04,y+.07,.04,'dark');P.cyl('z',x,y+.03,0,.03,.7,.98,'iron');
    P.cyl('z',x,y+.03,0,.045,.92,1.0,'dark');P.cyl('y',x,0,.4,.07,y-.2,y-.04,'brass');P.cyl('z',x,y+.16,0,.035,.16,.46,'dark');P.box(x-.044,y+.02,.12,x+.044,y+.035,.62,'rune');P.cyl('z',x,y+.16,0,.022,.46,.47,'rune');
    P.glow(x,y+.16,.48,'rune',.18);P.glow(x,y+.03,1.02,'fire',.22);return;}
  P.box(x-.045,y-.04,-.02,x+.045,y+.11,.74,'onyx');P.box(x-.047,y+.1,-.02,x+.047,y+.12,.74,'gold');P.box(x-.047,y-.05,-.02,x+.047,y-.03,.74,'gold');P.box(x-.045,y-.16,-.18,x+.045,y+.08,.0,'onyx');
  P.ell(x,y+.035,.36,.05,.05,.08,'rune');P.box(x-.048,y+.02,.06,x+.048,y+.05,.7,'rune');P.cyl('z',x,y+.035,0,.032,.74,1.08,'onyx');P.ell(x,y+.035,1.12,.03,.03,.04,'rune');
  P.box(x-.03,y-.24,.3,x+.03,y-.04,.4,'onyx');P.box(x-.032,y-.22,.33,x+.032,y-.08,.37,'rune');
  P.float({spin:'z',spd:2.4,at:[x,y+.035,0]},()=>{for(const z of [.82,.96]){P.cyl('z',x,y+.035,0,.1,z,z+.025,'gold',null,.075);for(let i=0;i<3;i++){const a=i*2.094;P.box(x+Math.cos(a)*.1-.015,y+.035+Math.sin(a)*.1-.015,z-.005,x+Math.cos(a)*.1+.015,y+.035+Math.sin(a)*.1+.015,z+.03,'rune');}}});
  P.glow(x,y+.035,.36,'rune',.3);P.glow(x,y+.035,1.14,'rune',.4);}
function heroM(P){const t=P.t;P.aura='rune';
  const o={skin:'skin',hairM:'hair',top:'hoodie',pants:'pants',boot:'dark',belt:'leather',hR:[-.12,-.34,.32],hL:[-.06,-.3,.6]};
  if(t===3){o.glove='dark';o.pants='olive';o.boot='leather';}
  if(t===4){o.top='dark';o.sleeve='dark';o.pants='dark';o.boot='iron';o.glove='iron';o.belt='iron';o.hairM=null;o.noEyes=1;o.w=1.05;}
  if(t===5){o.top='onyx';o.sleeve='onyx';o.pants='onyx';o.boot='onyx';o.glove='onyx';o.belt='gold';o.hairM=null;o.noEyes=1;o.w=1.08;}
  const H=human(P,o),{tt,hip,hy,ht}=H,w=H.w;
  if(t===2){P.box(-.215,hip+.12,-.135,.215,tt-.04,.135,'olive');for(const s of [-1,1])P.box(s*.06,tt-.06,-.135,s*.12,tt+.01,.135,'olive');P.box(-.14,ht-.04,-.14,.14,ht+.04,.14,'red');P.box(-.1,ht-.04,-.26,.1,ht-.01,-.13,'red');}
  if(t===3){P.box(-.215,hip+.1,-.135,.215,tt-.03,.135,'olive');for(const x of [-.15,-.05,.05,.15])P.box(x-.04,hip+.13,.13,x+.04,hip+.28,.17,'olive');P.box(-.13,tt-.24,-.28,.13,tt-.02,-.13,'olive');
    for(const s of [-1,1])P.box(s*.03,.4,.08,s*.17,.53,.12,'dark');P.box(-.15,ht-.07,-.15,.15,ht+.05,.15,'olive');P.box(-.16,ht-.09,-.16,.16,ht-.06,.16,'olive');
    for(const s of [-1,1])P.cyl('z',s*.06,ht-.01,0,.04,.15,.18,'gemB');P.box(-.11,tt-.04,-.1,.11,tt+.05,.12,'red');P.path([[.06,tt,-.12],[.13,tt-.1,-.24],[.2,tt-.26,-.3]],.04,'red');}
  if(t===4){P.box(-.155,hy-.03,-.16,.155,ht+.05,.16,'gun');P.box(-.16,hy+.1,.15,.16,hy+.17,.175,'rune');P.box(-.02,ht+.05,-.16,.02,ht+.12,.12,'gun');P.box(.155,hy+.1,-.05,.175,ht+.18,-.02,'iron');
    P.box(-.225,hip+.1,.12,.225,tt-.02,.165,'gun');P.box(-.225,hip+.1,-.165,.225,tt-.02,-.12,'gun');P.box(-.225,tt-.05,.12,.225,tt-.01,.17,'gold');P.box(-.225,hip+.08,.12,.225,hip+.12,.17,'gold');
    P.cyl('z',0,tt-.2,0,.055,.16,.185,'rune');P.cyl('z',0,tt-.2,0,.085,.16,.18,'gold',null,.058);P.glow(0,tt-.2,.2,'rune',.3);
    for(const s of [-1,1]){P.ell(s*.31,tt-.01,0,.15,.1,.16,'gun');P.ell(s*.31,tt+.04,0,.12,.07,.13,'gun');P.box(s*.17,tt-.07,-.165,s*.47,tt-.04,.165,'gold');
      P.box(s*.03,.36,.09,s*.19,.56,.13,'gun');P.box(s*.04,.62,.09,s*.19,hip-.04,.125,'gun');P.box(s*.1,.15,.125,s*.12,.36,.135,'rune');}
    P.box(-.17,hip+.06,-.31,.17,tt+.02,-.16,'iron');for(const s of [-1,1]){P.cyl('y',s*.1,0,-.31,.055,hip-.08,hip+.22,'dark');P.cyl('y',s*.1,0,-.31,.034,hip-.11,hip-.07,'rune');P.glow(s*.1,hip-.14,-.31,'rune',.2);}
    P.float({bob:.04,spd:2.2},()=>{const dx=-.5,dy=tt+.32;P.box(dx-.08,dy-.04,-.08,dx+.08,dy+.04,.06,'dark');P.box(dx-.04,dy-.02,.06,dx+.04,dy+.03,.08,'rune');
      for(const s of [-1,1])P.box(dx+s*.13-.05,dy+.05,-.03,dx+s*.13+.05,dy+.06,.01,'iron');P.box(dx-.13,dy+.03,-.02,dx+.13,dy+.05,0,'iron');P.glow(dx,dy,.1,'rune',.16);});}
  if(t===5){P.box(-.16,hy-.04,-.17,.16,ht+.06,.165,'onyx');P.box(-.14,hy+.12,.155,.14,hy+.17,.185,'rune');P.box(-.025,hy+.02,.155,.025,hy+.17,.185,'rune');
    for(const s of [-1,1]){P.path([[s*.13,ht-.02,.02],[s*.2,ht+.06,-.12],[s*.25,ht+.12,-.32]],.026,'onyx');P.path([[s*.14,ht-.0,.0],[s*.21,ht+.08,-.13]],.01,'rune');}
    P.path([[0,ht+.05,.12],[0,ht+.15,-.05],[0,ht+.2,-.3]],.022,'rune');
    P.box(-.235,hip+.08,.12,.235,tt-.02,.165,'onyx');P.box(-.235,hip+.08,-.165,.235,tt-.02,-.12,'onyx');
    P.path([[-.19,tt-.06,.17],[0,tt-.22,.17],[.19,tt-.06,.17]],.012,'rune');P.box(-.008,hip+.12,.165,.008,tt-.22,.172,'rune');P.ell(0,tt-.24,.165,.05,.05,.03,'rune');
    for(const y of [hip+.14,hip+.24])P.box(-.17,y,.165,.17,y+.012,.172,'rune');P.glow(0,tt-.24,.2,'rune',.35);
    for(const s of [-1,1]){P.box(s*.03,.34,.09,s*.2,.58,.135,'onyx');P.box(s*.035,.62,.09,s*.2,hip-.04,.13,'onyx');P.box(s*.1,.14,.13,s*.112,hip-.08,.142,'rune');
      P.box(s*.21*w,tt-.3,-.075,s*.32*w,tt-.08,.075,'onyx');P.box(s*.31*w,tt-.28,-.01,s*.322*w,tt-.1,.01,'rune');P.box(s*.04,.02,.15,s*.18,.08,.17,'gold');}
    cape(P,H,'blue',1.36,.32,'rune');
    P.float({bob:.028,spd:1.6},()=>{for(const s of [-1,1]){P.box(s*.25,tt+.05,-.16,s*.47,tt+.1,.16,'onyx');P.box(s*.33,tt-.08,-.15,s*.49,tt+.06,.15,'onyx');P.box(s*.47,tt-.08,-.15,s*.495,tt+.1,.15,'rune');
      P.box(s*.25,tt+.1,-.16,s*.47,tt+.115,.16,'gold');P.path([[s*.38,tt+.1,.02],[s*.44,tt+.24,-.06],[s*.47,tt+.3,-.14]],.024,'onyx');}});
    P.float({spin:'z',spd:.9,at:[0,hy+.16,-.27]},()=>{P.cyl('z',0,hy+.16,-.27,.3,-.285,-.265,'rune',null,.255);for(let i=0;i<8;i++){const a=i*Math.PI/4;P.box(Math.cos(a)*.36-.02,hy+.16+Math.sin(a)*.36-.02,-.29,Math.cos(a)*.36+.02,hy+.16+Math.sin(a)*.36+.02,-.26,i%2?'gold':'rune');}});
    P.glow(0,hy+.16,-.3,'rune',.7);P.orb(0,tt-.1,0,.62,6,'rune',.05,.35);}
  heroGun(P,t,H);}
/* ===== 적: 1·2·3단계 ===== */
function adventurer(P){const t=P.t,o={skin:'skin',hairM:'hair',top:'tunic',pants:'pants',boot:'leather',belt:'leather',hR:[-.25,-.32,.26]};
  const H=human(P,o),{tt,hip}=H;
  if(t>=2){P.box(-.21,hip+.1,-.13,.21,tt-.04,.13,'leather');P.box(-.12,hip+.1,-.135,.12,tt-.04,.135,'tunic');P.cyl('x',0,tt-.08,-.22,.08,-.2,.2,'cloth');P.box(.16,hip-.06,.08,.23,hip+.06,.14,'leather');}
  if(t>=3){P.ell(-.27,tt-.04,0,.1,.08,.11,'leather');P.box(-.15,tt-.06,-.135,.15,tt+.04,.135,'red');P.cyl('z',.33,tt-.42,.08,.17,.08,.14,'wood');P.cyl('z',.33,tt-.42,.08,.17,.08,.11,'iron',null,.14);P.ell(.33,tt-.42,.15,.04,.04,.03,'iron');}
  sword(P,H.R,t>=3?.7:.58,'steel',t>=3?'brass':'iron');}
function knight(P){const t=P.t,o={skin:'skin',hairM:null,top:'steel',pants:'steel',boot:'iron',sleeve:'steel',glove:'iron',belt:'leather',hR:[-.25,-.32,.26],hL:[.24,-.36,.26],noEyes:1};
  const H=human(P,o),{tt,hip,hy,ht}=H;P.box(-.15,hy-.02,-.15,.15,ht+.04,.15,'steel');
  P.box(-.15,hy+.12,.14,.15,hy+.16,.16,'eye',0);
  if(t>=2){P.box(-.13,hip-.32,.12,.13,tt-.06,.15,'red');P.box(-.15,ht+.04,-.02,.15,ht+.07,.02,t>=3?'gold':'steel');}
  if(t>=3){for(const s of [-1,1])P.ell(s*.27,tt-.02,0,.12,.09,.13,'steel');P.box(-.02,ht+.06,-.18,.02,ht+.16,.1,'red');P.box(-.02,ht-.1,-.24,.02,ht+.1,-.17,'red');P.box(-.03,hip-.1,.15,.03,tt-.12,.16,'gold');P.box(-.1,tt-.26,.15,.1,tt-.2,.16,'gold');}
  const L=H.L,z=L[2]+.08;// 방패
  if(t<3){P.box(L[0]-.2,L[1]-.32,z,L[0]+.2,L[1]+.3,z+.06,t>=2?'steel':'wood');if(t>=2){P.box(L[0]-.02,L[1]-.28,z+.06,L[0]+.02,L[1]+.26,z+.08,'gold');P.box(L[0]-.16,L[1]+.02,z+.06,L[0]+.16,L[1]+.06,z+.08,'gold');}}
  else{for(let i=0;i<8;i++){const y=L[1]+.34-i*.09,hw=.22-Math.max(0,i-3)*.045;P.box(L[0]-hw,y-.09,z,L[0]+hw,y,z+.06,'blue');P.box(L[0]-hw-.02,y-.09,z-.01,L[0]-hw,y,z+.07,'gold');P.box(L[0]+hw,y-.09,z-.01,L[0]+hw+.02,y,z+.07,'gold');}
    P.box(L[0]-.24,L[1]+.34,z-.01,L[0]+.24,L[1]+.37,z+.07,'gold');P.box(L[0]-.03,L[1]-.3,z+.06,L[0]+.03,L[1]+.28,z+.08,'gold');P.box(L[0]-.15,L[1]+.08,z+.06,L[0]+.15,L[1]+.13,z+.08,'gold');}
  sword(P,H.R,.66,'steel',t>=3?'gold':'iron');}
function priest(P){const t=P.t,o={skin:'skin',hairM:'blond',top:'robe',pants:'robe',boot:'robe',sleeve:'robe',hR:[-.33,-.34,.12],long:t>=3};
  const H=human(P,o),{tt,hip,hy,ht}=H;
  for(let i=0;i<8;i++){const y=i*(hip+.05)/8,r=lerp(.3,.21,i/8);P.cyl('y',0,0,0,r,y,y+(hip+.05)/8,'robe');}
  if(t>=2){P.cyl('y',0,0,0,.31,0,.07,'gold');P.box(-.205,hip+.02,-.125,.205,hip+.08,.125,'gold');P.box(-.15,hy+.18,-.16,.15,ht+.05,.14,'robe');P.box(-.16,hy-.04,-.16,-.13,ht,.1,'robe');P.box(.13,hy-.04,-.16,.16,ht,.1,'robe');}
  if(t>=3){P.box(-.25,tt-.2,-.14,.25,tt+.02,.14,'blue');P.box(-.04,hip+.1,.12,.04,tt-.2,.135,'gold');P.box(.16,hip-.18,.06,.24,hip-.02,.16,'leather');}
  const h=H.R;P.seg(h[0],.02,h[2],h[0],h[1]+.75,h[2],.022,t>=2?'gold':'wood');
  const ty=h[1]+.75;if(t<3){P.box(h[0]-.015,ty-.05,h[2]-.1,h[0]+.015,ty-.01,h[2]+.1,t>=2?'gold':'wood');P.box(h[0]-.015,ty-.12,h[2]-.02,h[0]+.015,ty+.1,h[2]+.02,t>=2?'gold':'wood');}
  else{P.cyl('x',h[0],ty+.02,h[2],.14,h[0]-.015,h[0]+.015,'gold',null,.09);for(let i=0;i<8;i++){const a=i*Math.PI/4;P.seg(h[0],ty+.02+Math.sin(a)*.15,h[2]+Math.cos(a)*.15,h[0],ty+.02+Math.sin(a)*.22,h[2]+Math.cos(a)*.22,.012,'gold');}P.ell(h[0],ty+.02,h[2],.03,.06,.06,'gemB');}}
function archer(P){const t=P.t,o={skin:'skin',hairM:'hair',top:t>=2?'leather':'tunic',sleeve:'tunic',pants:'pants',boot:'leather',belt:'leather',hL:[.22,-.28,.36]};
  const H=human(P,o),{tt,hip,hy,ht}=H;
  if(t>=2){P.box(-.15,hy+.2,-.16,.15,ht+.05,.14,'tunic');P.box(-.16,hy-.02,-.16,-.13,ht,.08,'tunic');P.box(.13,hy-.02,-.16,.16,ht,.08,'tunic');P.box(-.15,hy-.02,-.16,.15,hy+.2,-.13,'tunic');cape(P,H,'tunic',.7,.05);}
  if(t>=3){P.box(-.13,hy-.02,.12,.13,hy+.1,.16,'red');P.box(.2,tt-.5,-.07,.31,tt-.36,.07,'leather');}
  P.box(.04,tt-.6,-.22,.14,tt+.04,-.14,'leather');for(const x of [.06,.1,.13])P.box(x-.012,tt+.04,-.2,x+.012,tt+.14,-.16,t>=2?'red':'cloth');
  const L=H.L,bz=L[2]+.02,n=t>=3?10:t>=2?6:3,hl=t>=3?.62:.5;const pts=[];
  for(let i=0;i<=n;i++){const a=-1+2*i/n,yy=L[1]+a*hl;let zz=bz-.13*(1-a*a);if(t>=3&&Math.abs(a)>.8)zz+=(Math.abs(a)-.8)*.5;pts.push([L[0],yy,zz]);}
  P.path(pts,.02,'wood');P.seg(L[0],L[1]-hl,pts[0][2],L[0],L[1]+hl,pts[n][2],.006,'cloth');}
function mage(P){const t=P.t,o={skin:'skin',hairM:'grey',top:'violet',pants:'violet',boot:'violet',sleeve:'violet',belt:'gold',hR:[-.25,-.34,.22],long:1};
  const H=human(P,o),{tt,hip,hy,ht}=H;
  for(let i=0;i<8;i++){const y=i*(hip+.05)/8,r=lerp(.3,.21,i/8);P.cyl('y',0,0,0,r,y,y+(hip+.05)/8,'violet');}
  P.cyl('y',0,ht-.02,0,.26,ht-.02,ht+.03,'violet');for(let i=0;i<7;i++){const y=ht+.03+i*.07,r=.15*(1-i/7)+.02;P.cyl('y',-.03*i*i/7,0,-.02*i,r,y,y+.07,'violet');}
  if(t>=2){P.cyl('y',0,0,0,.31,0,.06,'gold');P.cyl('y',0,0,0,.16,ht+.03,ht+.08,'gold');for(const s of [-1,1])P.box(s*.2,tt-.66,-.08,s*.32,tt-.32,.08,'violet');}
  if(t>=3){P.box(-.24,tt-.06,-.14,.24,tt+.14,-.08,'violet');P.box(-.08,hy-.12,.11,.08,hy+.08,.15,'grey');cape(P,H,'blue',1.05,.12);P.box(.18,hip-.1,.06,.3,hip+.06,.16,'red');}
  const h=H.R;P.seg(h[0],.02,h[2],h[0],h[1]+.7,h[2],.024,'wood');P.ell(h[0],h[1]+.78,h[2],.07,.07,.07,t>=2?'gemB':'stone');
  if(t>=3)for(const s of [-1,1])P.seg(h[0],h[1]+.68,h[2],h[0]+s*.08,h[1]+.84,h[2],.012,'gold');}
function dwarf(P){const t=P.t,o={skin:'skin',hairM:'beard',top:'cloth',pants:'leather',boot:t>=3?'iron':'leather',belt:'leather',leg:.5,w:1.3,hR:[-.3,-.2,.3]};
  const H=human(P,o),{tt,hip,hy,ht}=H;
  P.box(-.14,hy-.22,.08,.14,hy+.12,.17,'beard');P.box(-.1,hy-.3,.1,.1,hy-.2,.17,'beard');P.box(-.155,ht-.06,-.155,.155,ht+.06,.155,'iron');P.cyl('y',0,0,0,.16,ht+.06,ht+.1,'iron');
  if(t>=2){P.box(-.22,hip-.2,.12,.22,tt-.05,.16,'leather');P.box(-.14,hy+.12,.12,.14,hy+.15,.17,'iron');for(const s of [-1,1])P.box(s*.1,hy-.38,.12,s*.14,hy-.2,.16,'beard');}
  if(t>=3){for(const s of [-1,1])P.cyl('z',s*.06,ht+.0,.15,.045,.15,.19,'brass');for(const s of [-1,1])P.cyl('z',s*.06,ht+.0,.15,.025,.18,.2,'gemB');
    for(const x of [-.18,-.06,.06,.18])P.ell(x,hip+.05,.18,.05,.05,.05,'dark');for(const x of [-.18,.06])P.seg(x,hip+.1,.18,x+.03,hip+.16,.2,.01,'brass');}
  const h=H.R;P.seg(h[0],h[1]-.2,h[2],h[0],h[1]+.55,h[2],.025,'wood');const py=h[1]+.52;
  P.path([[h[0],py,h[2]-.32],[h[0],py+.06,h[2]-.12],[h[0],py+.06,h[2]+.12],[h[0],py,h[2]+.32]],.035,t>=2?'steel':'iron');}
function ladder(P){const t=P.t,o={skin:'skin',hairM:'hair',top:t>=3?'cloth':'blue',sleeve:'blue',pants:'pants',boot:'leather',belt:'leather',hR:[-.34,.06,-.12],hL:[.34,.06,-.12]};
  const H=human(P,o),{tt,hy,ht}=H;
  if(t>=2){P.box(-.145,ht-.06,-.145,.145,ht+.04,.145,'leather');P.box(-.15,ht-.07,.1,.15,ht-.03,.17,'leather');}
  if(t>=3){for(let y=H.hip+.12;y<tt-.04;y+=.08)P.box(-.21,y,-.13,.21,y+.02,.13,'leather');P.cyl('y',.22,0,-.05,.1,H.hip-.08,H.hip+.02,'cloth',null,.05);}
  const z=-.2,xa=-1.45,xb=1.0,ya=tt+.22,yb=tt+.02,lo=-.13,hi=.15;for(const dy of [lo,hi])P.seg(xa,ya+dy,z,xb,yb+dy,z,.03,'wood');
  for(let i=0;i<=8;i++){const f=i/8,x=lerp(xa,xb,f),y=lerp(ya,yb,f);P.box(x-.02,y+lo,z-.02,x+.02,y+hi,z+.02,'wood');}
  if(t>=2)for(const dy of [lo,hi])P.path([[xa,ya+dy,z],[xa-.1,ya+dy+.04,z],[xa-.14,ya+dy-.04,z]],.02,'iron');}

/* ===== 보스 ===== */
function paladin(P){P.aura='holy';const o={skin:'skin',hairM:null,top:'steel',pants:'steel',boot:'iron',sleeve:'steel',glove:'gold',belt:'gold',w:1.15,hR:[-.3,.2,.18],hL:[.28,-.36,.3],noEyes:1};
  const H=human(P,o),{tt,hip,hy,ht}=H;cape(P,H,'red',1.25,.24,'gold');
  P.box(-.155,hy-.03,-.16,.155,ht+.05,.16,'steel');P.box(-.155,hy+.12,.15,.155,hy+.16,.17,'eye',0);P.box(-.02,hy-.03,.15,.02,ht+.05,.17,'gold');
  for(const s of [-1,1]){P.path([[s*.15,ht,0],[s*.26,ht+.08,0],[s*.32,ht+.24,-.04]],.03,'gold');P.ell(s*.31,tt-.0,0,.15,.11,.16,'steel');P.ell(s*.31,tt+.05,0,.12,.07,.13,'steel');P.box(s*.17,tt+.06,-.15,s*.46,tt+.085,.15,'gold');}
  P.box(-.02,ht+.05,-.2,.02,ht+.22,.12,'red');P.box(-.15,hip-.36,.13,.15,tt-.08,.16,'robe');P.box(-.03,hip-.3,.16,.03,tt-.14,.17,'gold');P.box(-.11,tt-.3,.16,.11,tt-.24,.17,'gold');
  for(const y of [hip+.04,tt-.13])P.box(-.235,y,-.14,.235,y+.03,.14,'gold');
  const L=H.L,z=L[2]+.1;for(let i=0;i<10;i++){const y=L[1]+.5-i*.1,hw=.27-Math.max(0,i-5)*.05;P.box(L[0]-hw,y-.1,z,L[0]+hw,y,z+.07,'steel');P.box(L[0]-hw-.025,y-.1,z-.01,L[0]-hw,y,z+.08,'gold');P.box(L[0]+hw,y-.1,z-.01,L[0]+hw+.025,y,z+.08,'gold');}
  P.box(L[0]-.29,L[1]+.5,z-.01,L[0]+.29,L[1]+.53,z+.08,'gold');P.box(L[0]-.035,L[1]-.4,z+.07,L[0]+.035,L[1]+.42,z+.09,'holy');P.box(L[0]-.18,L[1]+.13,z+.07,L[0]+.18,L[1]+.19,z+.09,'holy');P.glow(L[0],L[1]+.15,z+.12,'holy',.6);
  const h=H.R;P.seg(h[0],h[1]+.06,h[2],h[0],h[1]+1.1,h[2]-.1,.04,'steel');P.seg(h[0],h[1]+.15,h[2]+.015,h[0],h[1]+1.0,h[2]-.08,.012,'holy');
  P.box(h[0]-.14,h[1]+.04,h[2]-.03,h[0]+.14,h[1]+.09,h[2]+.04,'gold');P.ell(h[0],h[1]-.1,h[2],.035,.035,.035,'gemR');P.glow(h[0],h[1]+.7,h[2]-.06,'holy',.5);}
function warrior(P){P.aura='fire';const o={skin:'skin',hairM:'blond',top:'red',pants:'dark',boot:'iron',sleeve:'red',glove:'gold',belt:'gold',w:1.1,hR:[-.3,.02,.14],hL:[.28,-.4,.12]};
  const H=human(P,o),{tt,hip,hy,ht}=H;cape(P,H,'red',1.25,.3,'fire');
  for(let i=0;i<5;i++)P.seg(-.1+i*.05,ht,-.05,-.14+i*.07,ht+.12,-.12,.03,'blond');
  for(const s of [-1,1]){P.ell(s*.31,tt-.02,0,.15,.11,.16,'gold');P.path([[s*.3,tt+.06,0],[s*.4,tt+.2,-.03]],.026,'gold');}
  P.box(-.22,hip+.1,-.14,.22,tt-.06,.14,'gold');P.box(-.17,hip+.12,.135,.17,tt-.08,.15,'red');P.box(-.02,hip+.14,.15,.02,tt-.1,.16,'fire');P.box(-.1,tt-.26,.15,.1,tt-.22,.16,'fire');
  const h=H.R;P.seg(h[0],h[1]+.05,h[2],h[0]+.25,h[1]+1.0,h[2]-.5,.07,'steel');P.seg(h[0]+.03,h[1]+.2,h[2]-.05,h[0]+.23,h[1]+.92,h[2]-.46,.02,'fire');
  P.box(h[0]-.17,h[1]+.0,h[2]-.08,h[0]+.17,h[1]+.07,h[2]+.08,'gold');P.glow(h[0]+.13,h[1]+.55,h[2]-.25,'fire',.7);P.orb(0,tt-.2,0,.6,5,'fire',.05,.2);}
function heroMage(P){P.aura='arcane';const o={skin:'skin',hairM:'hair',top:'blue',pants:'blue',boot:'blue',sleeve:'blue',belt:'gold',hR:[-.27,-.3,.24],hL:[.3,-.24,.3],long:1};
  const H=human(P,o),{tt,hip,hy,ht}=H;for(let i=0;i<8;i++){const y=i*(hip+.05)/8,r=lerp(.32,.21,i/8);P.cyl('y',0,0,0,r,y,y+(hip+.05)/8,'blue');}
  P.cyl('y',0,0,0,.33,0,.05,'gold');P.cyl('y',0,0,0,.33,.08,.1,'arcane');cape(P,H,'violet',1.3,.2,'arcane');P.box(-.26,tt-.04,-.15,.26,tt+.2,-.09,'violet');
  P.box(-.04,hip+.1,.12,.04,tt-.06,.135,'arcane');for(const s of [-1,1])P.box(s*.2,tt-.7,-.09,s*.34,tt-.32,.09,'blue');
  const L=H.L;P.float({bob:.03,spd:1.8},()=>{P.box(L[0]-.1,L[1]+.14,L[2]-.07,L[0]+.1,L[1]+.18,L[2]+.07,'violet');P.box(L[0]-.09,L[1]+.18,L[2]-.06,L[0]+.09,L[1]+.2,L[2]+.06,'robe');P.box(L[0]-.02,L[1]+.2,L[2]-.04,L[0]+.02,L[1]+.21,L[2]+.04,'arcane');P.glow(L[0],L[1]+.32,L[2],'arcane',.4);});
  const h=H.R;P.seg(h[0],.02,h[2],h[0],h[1]+.75,h[2],.025,'dark');for(let i=0;i<6;i++){const a=i*Math.PI/3;P.seg(h[0],h[1]+.7,h[2],h[0]+Math.cos(a)*.1,h[1]+.92,h[2]+Math.sin(a)*.1,.012,'gold');}
  P.float({bob:.025,spd:2.4},()=>{P.ell(h[0],h[1]+.9,h[2],.06,.1,.06,'arcane');P.glow(h[0],h[1]+.9,h[2],'arcane',.8);});P.orb(h[0],h[1]+.88,h[2],.22,4,'arcane',.04,.5);P.orb(0,tt-.4,0,.62,5,'arcane',.045,.15);}
function saint(P){P.aura='holy';const o={skin:'skin',hairM:'blond',top:'robe',pants:'robe',boot:'robe',sleeve:'robe',belt:'gold',hR:[-.12,-.2,.26],hL:[.12,-.2,.26],long:1};
  const H=human(P,o),{tt,hip,hy,ht}=H;for(let i=0;i<8;i++){const y=i*(hip+.05)/8,r=lerp(.34,.21,i/8);P.cyl('y',0,0,0,r,y,y+(hip+.05)/8,'robe');}
  P.cyl('y',0,0,0,.35,0,.06,'gold');P.box(-.26,tt-.22,-.14,.26,tt+.02,.14,'gold');P.box(-.2,tt-.2,-.145,.2,tt-.02,.145,'robe');P.box(-.04,.08,.2,.04,hip+.02,.27,'gold');
  P.float({spin:'y',spd:1.2,at:[0,0,0]},()=>{P.cyl('y',0,0,0,.22,ht+.12,ht+.15,'holy',null,.16);for(let i=0;i<6;i++){const a=i*Math.PI/3;P.box(Math.cos(a)*.22-.025,ht+.1,Math.sin(a)*.22-.025,Math.cos(a)*.22+.025,ht+.18,Math.sin(a)*.22+.025,'gold');}});P.glow(0,ht+.13,0,'holy',.6);
  P.float({bob:.03,spd:1.4},()=>{for(const s of [-1,1])for(let i=0;i<5;i++){const y=tt-.02-i*.12,len=.6-i*.08;P.box(s*.14,y-.06,-.22-i*.01,s*(.14+len),y,-.19-i*.01,'holy');}});
  P.glow(0,tt-.2,-.3,'holy',.9);P.ell(0,tt-.33,.36,.05,.06,.05,'holy');P.glow(0,tt-.33,.38,'holy',.45);P.orb(0,tt-.3,0,.62,6,'holy',.04,.25);}
function rogue(P){P.aura='ice';const o={skin:'skin',hairM:'hair',top:'dark',pants:'dark',boot:'leather',sleeve:'dark',glove:'leather',belt:'leather',hR:[-.3,-.36,.22],hL:[.3,-.36,.22]};
  const H=human(P,o),{tt,hip,hy,ht}=H;P.box(-.15,hy+.2,-.16,.15,ht+.06,.14,'violet');P.box(-.16,hy-.02,-.16,-.13,ht,.08,'violet');P.box(.13,hy-.02,-.16,.16,ht,.08,'violet');
  P.box(-.14,hy-.03,.12,.14,hy+.1,.16,'violet');cape(P,H,'violet',.95,.18,'ice');P.path([[.1,tt+.02,-.13],[.25,tt-.05,-.32],[.38,tt-.2,-.45]],.04,'red');
  for(const x of [-.15,-.08,.08,.15])P.box(x-.015,hip+.16,.13,x+.015,hip+.3,.16,'steel');P.box(-.2,hip+.1,-.13,.2,hip+.14,.14,'leather');
  for(const s of [-1,1]){const h=s<0?H.R:H.L;P.seg(h[0],h[1]+.04,h[2]+.02,h[0],h[1]+.1,h[2]+.4,.022,'steel');P.seg(h[0],h[1]+.07,h[2]+.08,h[0],h[1]+.1,h[2]+.36,.01,'ice');
    P.box(h[0]-.06,h[1]+.02,h[2]+.02,h[0]+.06,h[1]+.06,h[2]+.06,'gold');P.glow(h[0],h[1]+.09,h[2]+.26,'ice',.4);}
  P.box(-.13,hy+.12,.14,.13,hy+.15,.165,'ice');P.float({bob:.05,spd:2},()=>{for(const s of [-1,1])P.seg(s*.45,tt+.1,-.1,s*.45,tt+.1,.18,.015,'ice');});P.orb(0,tt-.3,0,.55,4,'ice',.04,.3);}
function ragnarok(P){P.path([[0,.0,0],[.05,.04,0],[.24,.06,0]],.04,'onyx');P.box(.2,.0,-.05,.62,.16,.05,'onyx');P.box(.2,.155,-.052,.62,.17,.052,'gold');P.box(.2,-.01,-.052,.62,.005,.052,'gold');
  P.ell(.42,.08,0,.08,.06,.056,'arcane');P.glow(.42,.08,.06,'arcane',.5);for(const x of [.24,.58])P.box(x,.02,-.054,x+.015,.14,.054,'arcane');P.box(.25,.075,.05,.6,.085,.054,'arcane');P.box(.25,.075,-.054,.6,.085,-.05,'arcane');
  P.cyl('x',0,.08,0,.03,.62,1.08,'onyx');P.cyl('x',0,.08,0,.012,.62,1.1,'rune');
  P.float({spin:'x',spd:2.2,at:[0,.08,0]},()=>{for(const x of [.7,.84,.98]){P.cyl('x',0,.08,0,.085,x,x+.03,'gold',null,.06);for(let i=0;i<3;i++){const a=i*2.094;P.box(x-.005,.08+Math.sin(a)*.09-.018,Math.cos(a)*.09-.018,x+.035,.08+Math.sin(a)*.09+.018,Math.cos(a)*.09+.018,'rune');}}});
  P.float({bob:.012,spd:2.6},()=>{for(const [x,z] of [[.36,.0],[.42,.0],[.48,.0]])P.box(x-.01,.21+(x===.42?.03:0),z-.01,x+.01,.25+(x===.42?.03:0),z+.01,'arcane');});
  P.ell(1.13,.08,0,.05,.035,.035,'rune');P.glow(1.15,.08,0,'rune',.45);P.box(.3,-.12,-.03,.36,.0,.03,'onyx');P.box(.31,-.12,-.032,.32,.0,.032,'gold');
  P.path([[.62,.16,0],[.66,.22,0],[.8,.2,0]],.012,'gold');P.orb(.9,.08,0,.18,5,'arcane',.025,1.57);}
const mkTex=(n,draw,nearest)=>{const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);if(nearest){t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;}return t;};
const gtex=mkTex(64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
const sqtex=mkTex(8,(x)=>{x.fillStyle='#fff';x.fillRect(1,1,6,6);},true);
const ringtex=mkTex(128,(x)=>{x.strokeStyle='#fff';x.lineWidth=6;x.beginPath();x.arc(64,64,56,0,7);x.stroke();});
const BG=[null].concat([1,2,3,4,5].map(t=>mkTex(256,(x,n)=>{const S=[[],['#181724','#181724'],['#1f2a46','#141826'],['#2e2350','#15122a'],['#5a3812','#13101c'],['#5e1636','#0f0c1a']][t];
  const g=x.createRadialGradient(n/2,n*.48,0,n/2,n*.48,n*.72);g.addColorStop(0,S[0]);g.addColorStop(1,S[1]);x.fillStyle=g;x.fillRect(0,0,n,n);
  if(t>=4){x.globalCompositeOperation='lighter';for(let i=0;i<14;i++){const a=i/14*Math.PI*2;x.fillStyle=t===5?'rgba(255,90,140,.035)':'rgba(255,190,90,.035)';x.beginPath();x.moveTo(n/2,n*.48);x.arc(n/2,n*.48,n,a,a+.12);x.fill();}}
  if(t===5){x.fillStyle='rgba(255,255,255,.45)';for(let i=0;i<26;i++)x.fillRect((i*97)%n,(i*57+i*i*3)%n,2,2);}x.globalCompositeOperation='source-over';})));
const emCol=m=>{const a=ALB[MI[m]][2],e=EM[MI[m]]||1;return new THREE.Color(tm(a[0]*e),tm(a[1]*e),tm(a[2]*e));};
const mtl=new THREE.MeshBasicMaterial({vertexColors:true}),cubeG=new THREE.BoxGeometry(1,1,1);
function build(m){if(m.pre)return m.pre();const c=m.len/TIER[m.t].wres,P=Painter(m.t,c);m.b(P);
  const root=new THREE.Group(),g=new THREE.Group();root.add(g);const o={root,g,m,c,orbs:[],bobs:[],spins:[],emats:[],glows:[],sparks:[],cells:null,tris:0,vox:0};const lg=new Map();
  for(const l of P.layers){const r=mesh(l.M,m.t,c);if(!r)continue;o.tris+=r.tris;o.vox+=r.vox;if(l===P.layers[0])o.cells=r.cells;else o.cells=o.cells.concat(r.cells);let host=g;
    if(l.anim){const pv=new THREE.Group(),inner=new THREE.Group();pv.add(inner);g.add(pv);if(l.anim.spin){const a=l.anim.at;pv.position.set(a[0],a[1],a[2]);inner.position.set(-a[0],-a[1],-a[2]);o.spins.push({g:pv,ax:l.anim.spin,spd:l.anim.spd});}
      else o.bobs.push({g:pv,amp:l.anim.bob,spd:l.anim.spd,ph:o.bobs.length*1.7});host=inner;}
    lg.set(l,host);if(r.geo){const me=new THREE.Mesh(r.geo,mtl);me.userData.fit=1;host.add(me);}if(r.egeo){const em=new THREE.MeshBasicMaterial({vertexColors:true});o.emats.push(em);const me=new THREE.Mesh(r.egeo,em);me.userData.fit=1;host.add(me);}}
  for(const q of P.G){if(q.s<.001)continue;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:emCol(q.m),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.75}));s.position.set(q.x,q.y,q.z);s.scale.setScalar(q.s);(lg.get(q.L)||g).add(s);o.glows.push(s);}
  if(m.t>=4){const col=emCol(m.kind==='gun'?'holy':(P.aura||'holy')),n=m.t===4?14:26;for(let i=0;i<n;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:sqtex,color:col,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
    s.userData={x:rr()*m.len,z:(rr()-.5)*.3,ph:rr(),sp:.15+rr()*.25,sz:.008+rr()*.01};g.add(s);o.sparks.push(s);}}
  if(m.kind==='gun')g.rotation.set(0,-.3,.04);else{g.rotation.set(0,-.3,-.62);}
  o.H=.5;animate(o,.8);return o;}
function animate(o,time){for(const b of o.bobs)b.g.position.y=Math.sin(time*b.spd+b.ph)*b.amp;for(const s of o.spins)s.g.rotation[s.ax]=time*s.spd;
  const pl=.85+.15*Math.sin(time*4.2);for(const e of o.emats)e.color.setScalar(o.m.t>=5?pl:1);for(const s of o.glows)s.material.opacity=o.m.t>=5?.55+.3*Math.sin(time*4.2):.75;
  for(const s of o.sparks){const u=s.userData,f=(time*u.sp+u.ph)%1;s.position.set(o.m.kind==='gun'?u.x:u.z,o.m.kind==='gun'?-.1+f*.4:u.x,o.m.kind==='gun'?u.z:u.z*.5);s.scale.setScalar(u.sz);s.material.opacity=Math.sin(f*Math.PI)*.8;}}
function drop(o){if(!o)return;o.root.parent&&o.root.parent.remove(o.root);o.root.traverse(n=>{if(n.geometry&&n.geometry!==cubeG)n.geometry.dispose();if(n.material&&n.material!==mtl)n.material.dispose();});}
function fitExt(o,aspect,yaws){const b=new THREE.Box3();o.root.rotation.y=0;o.root.updateMatrixWorld(true);o.root.traverse(n=>{if(n.isMesh&&n.userData.fit)b.expandByObject(n);});
  const cam=new THREE.OrthographicCamera();cam.position.copy(VDIR).multiplyScalar(30);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);const inv=cam.matrixWorldInverse;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const p=new V3(),ctr=b.getCenter(new V3());for(const yw of yaws)for(let i=0;i<8;i++){p.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).sub(ctr).applyAxisAngle(new V3(0,1,0),yw).add(ctr).applyMatrix4(inv);
    x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}
  const cx=(x0+x1)/2,cy=(y0+y1)/2;let hw=(x1-x0)/2*1.1,hh=(y1-y0)/2*1.1;if(hw/hh>aspect)hh=hw/aspect;else hw=hh*aspect;return {l:cx-hw,r:cx+hw,t:cy+hh,b:cy-hh,ctr};}
const lerpExt=(a,b,k)=>({l:lerp(a.l,b.l,k),r:lerp(a.r,b.r,k),t:lerp(a.t,b.t,k),b:lerp(a.b,b.b,k)});
/* ===== 무대: 강화 연출 + 확대 ===== */
function Stage(canvas,opt){
  const R=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:!!opt.keep});R.outputEncoding=THREE.LinearEncoding;
  const S=new THREE.Scene(),C=new THREE.OrthographicCamera(-1,1,1,-1,.01,100);C.position.copy(VDIR).multiplyScalar(30);C.lookAt(0,0,0);
  const fxG=new THREE.Group();S.add(fxG);
  const st={R,S,C,o:null,m:null,yaw:0,aspect:1,ext:null,camA:null,camB:null,camK:1,fx:null,time:0,yaws:opt.yaws,onReveal:null,zoom:1,zx:0,zy:0};
  st.size=()=>{const w=canvas.clientWidth||1,h=canvas.clientHeight||1;R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setSize(w,h,false);st.aspect=w/h;if(st.o){st.ext=fitExt(st.o,st.aspect,st.yaws);st.camK=1;st.camB=st.ext;}};
  st.setCam=e=>{const cx=(e.l+e.r)/2+st.zx,cy=(e.t+e.b)/2+st.zy,hw=(e.r-e.l)/2/st.zoom,hh=(e.t-e.b)/2/st.zoom;C.left=cx-hw;C.right=cx+hw;C.top=cy+hh;C.bottom=cy-hh;C.updateProjectionMatrix();};
  st.show=m=>{if(st.fx)st.endFx();drop(st.o);st.m=m;st.o=build(m);S.add(st.o.root);S.background=BG[m.t];st.ext=fitExt(st.o,st.aspect,st.yaws);st.camB=st.ext;st.camK=1;st.zoom=1;st.zx=st.zy=0;};
  st.upgrade=m2=>{if(st.fx)st.endFx();st.zoom=1;st.zx=st.zy=0;const o1=st.o,o2=build(m2);S.add(o2.root);o2.root.visible=false;
    const take=(o,max)=>{o.g.updateMatrix();const cl=o.cells,n=cl.length/6,k=Math.max(1,Math.ceil(n/max)),out=[],v=new V3();for(let i=0;i<n;i+=k){v.set(cl[i*6],cl[i*6+1],cl[i*6+2]).applyMatrix4(o.g.matrix);out.push({p:v.clone(),c:new THREE.Color(cl[i*6+3],cl[i*6+4],cl[i*6+5]),s:o.c*Math.cbrt(k)*1.15});}return out;};
    const A=take(o1,2000),B=take(o2,6000),N=A.length+B.length,im=new THREE.InstancedMesh(cubeG,new THREE.MeshBasicMaterial(),N);
    let i=0;for(const a of A)im.setColorAt(i++,a.c);for(const b of B)im.setColorAt(i++,b.c);im.instanceColor.needsUpdate=true;im.frustumCulled=false;
    const ctr=new V3();for(const a of A)ctr.add(a.p);ctr.multiplyScalar(1/Math.max(1,A.length));let x0=1e9,x1=-1e9;for(const b of B){x0=Math.min(x0,b.p.x);x1=Math.max(x1,b.p.x);}
    const rad=m2.len*.5;for(const a of A){a.v=a.p.clone().sub(ctr).normalize().multiplyScalar(.6+rr()*1.4);a.v.y+=.4+rr()*.6;}
    for(const b of B){const d=new V3(rr()-.5,rr()-.5,rr()-.5).normalize().multiplyScalar(rad*(1+rr()));b.st=ctr.clone().add(d);b.d=.48+(b.p.x-x0)/Math.max(.01,x1-x0)*.55+rr()*.08;}
    o1.root.visible=false;fxG.add(im);const mk=(tex)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:new THREE.Color(TIER[m2.t].c),transparent:true,depthWrite:false,opacity:0}));s.position.copy(ctr);fxG.add(s);return s;};
    st.camA=st.ext;st.ext=fitExt(o2,st.aspect,st.yaws);st.camB=st.ext;st.camK=0;st.fx={t:0,A,B,im,o1,o2,m2,fl:mk(gtex),rg:mk(ringtex),rad,done:false,cx:ctr.clone()};};
  st.reveal=f=>{f.done=true;drop(f.o1);f.o2.root.visible=true;st.o=f.o2;st.m=f.m2;S.background=BG[f.m2.t];f.im.visible=false;st.onReveal&&st.onReveal(f.m2);};
  st.endFx=()=>{const f=st.fx;if(!f)return;if(!f.done){f.done=true;drop(f.o1);f.o2.root.visible=true;st.o=f.o2;st.m=f.m2;S.background=BG[f.m2.t];}
    for(const s of [f.im,f.fl,f.rg]){fxG.remove(s);s.material.dispose();}st.fx=null;st.camK=1;};
  const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),SV=new V3(),PV=new V3();
  st.tick=dt=>{st.time+=dt;fxG.rotation.y=st.yaw;if(st.o){st.o.root.rotation.y=st.yaw;animate(st.o,st.time);}
    const f=st.fx;if(f){f.t+=dt;const t=f.t;let i=0;f.o2.root.rotation.y=st.yaw;
      const ta=t-.18,wob=t<.18?Math.sin(t/.18*Math.PI*4)*.035:0,sq=t<.18?1-.06*Math.sin(t/.18*Math.PI):1;
      for(const a of f.A){if(ta<0){PV.copy(a.p);const dx=PV.x-f.cx.x,dy=PV.y-f.cx.y;PV.x=f.cx.x+dx*Math.cos(wob)-dy*Math.sin(wob);PV.y=f.cx.y+(dx*Math.sin(wob)+dy*Math.cos(wob))*sq;M4.compose(PV,Q,SV.setScalar(a.s));f.im.setMatrixAt(i++,M4);continue;}
        const k=Math.min(ta,.6),s=ta<.6?a.s*(1-ta/.6):0;PV.copy(a.p).addScaledVector(a.v,k);PV.y-=.8*k*k;M4.compose(PV,Q,SV.setScalar(s));f.im.setMatrixAt(i++,M4);}
      for(const b of f.B){const u=clamp((t-b.d)/.4,0,1),e=1-Math.pow(1-u,4),s=u<=0?0:b.s*(u<1?Math.min(1.25,e*1.4):1);PV.copy(b.st).lerp(b.p,e);M4.compose(PV,Q,SV.setScalar(s));f.im.setMatrixAt(i++,M4);}
      f.im.instanceMatrix.needsUpdate=true;
      f.fl.material.opacity=0;
      if(t>1.48){f.rg.material.opacity=.5*Math.max(0,1-(t-1.48)/.5);f.rg.scale.setScalar(f.rad*(.8+(t-1.48)*4));}
      if(!f.done&&t>=1.48)st.reveal(f);if(t>2.18)st.endFx();}
    if(st.camK<1){st.camK=Math.min(1,st.camK+dt/1.1);const k=st.camK,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;st.setCam(lerpExt(st.camA,st.camB,e));}else if(st.camB)st.setCam(st.camB);
    R.render(S,C);};
  return st;}
return {V3,lerp,clamp,rr,TIER,PAL,MATS,MI,ALB,EM,MT,L,SUN,amb,tm,Painter,S8,grain,damask,orn,checker,facet,mesh,round1,
 pistol,smg,rifle,lmg,rotary,wand,staff,estaff,scepter,worldtree,starwand,ragnarok,human,sword,cape,heroM,adventurer,knight,priest,archer,mage,dwarf,ladder,paladin,warrior,heroMage,saint,rogue,
 mkTex,gtex,sqtex,ringtex,BG,emCol,mtl,cubeG,build,animate,drop,fitExt,Stage};})();
