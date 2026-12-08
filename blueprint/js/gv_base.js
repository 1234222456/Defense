/* 원본 base_bp/vox3d.js, 손으로 고치지 말 것 (tools/patch_4parts_gun4.js 가 복사) */
/* 화기 4파츠 3D — 5단계 사다리(총 길이 16/32/64/128/200칸)로 미터 도형을 복셀화하고,
   면마다 AO · 해 그림자 · 하늘빛을 구워 넣는다. 무광: 금·발광·반짝임 없음, 포인트 색은 기관부 하나 + 탄창 띠. */
(function(){'use strict';
if(!window.THREE)return;
const V3=THREE.Vector3,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const WRES=[0,16,32,64,128,256];
const PAL={
 steel:['#3b4046','#4b5055','#5d6167','#696d74'],gun:['#2e3540','#38404c','#45505e','#4e5a68'],dark:['#2a2c32','#34373e','#40434b','#484b53'],
 blk:['#25272b','#2e3035','#393c42','#41444a'],graphite:['#30353c','#3a4048','#474e57','#4f5660'],iron:['#26262a','#333338','#45454c','#4f4f56'],
 wood:['#3a271a','#4b3321','#5d3f29','#684830'],polyb:['#232528','#2c2e32','#373a3e','#3f4246'],fde:['#483d2b','#584b36','#685a42','#72624a'],
 poly2:['#3a3d42','#45484e','#52565c','#5a5e64'],rubber:['#1e1e1f','#262627','#303032','#363638'],brass:['#4e4230','#5e5038','#6e5e42','#766446'],
 glass:['#0e1a24','#14263a','#1c3450','#223c5a'],red:['#5a1414','#7a1c1c','#9a2424','#a82a2a'],
 acc2:['#244a7a','#2f5c94','#3a6eae','#4278ba'],acc3:['#4a3a7a','#5c4894','#6e58ae','#7660b8'],acc4:['#7a4a16','#94601e','#ae7428','#b87c2e'],acc5:['#6e2244','#882c56','#a23868','#aa3e70'],
 flameY:['#8a6a1c','#a8822a','#c49a36','#cca23c'],ember:['#2a1a14','#341f17','#3e251b','#442a1e'],ice:['#4e6c7c','#5c7e8e','#6a90a0','#7098a8'],snow:['#7a8288','#8a9298','#9aa2a8','#a0a8ae'],lime:['#7e7a70','#918c81','#a39e92','#aba699'],cryst:['#38466a','#42527a','#4c5e8a','#526592'],bark:['#3a2e22','#47382a','#544232','#5a4836'],leaf:['#34502e','#3e5e36','#486c3e','#4e7342'],water:['#1c3640','#22424c','#284e58','#2c545e'],plank:['#5e4630','#725539','#866444','#8e6b49'],shingle:['#43352a','#524133','#614d3c','#685341'],slate:['#343944','#3e4450','#4a515e','#515866'],concrete:['#424341','#4d4f4b','#585a56','#5e5f5b'],concrete2:['#393a38','#434442','#4d4e4b','#525350'],dirt:['#4a3e2e','#574937','#645440','#6a5a45'],grass:['#3e4a2a','#4a5732','#56643a','#5c6b3e'],sand:['#4e4633','#5c513d','#695e47','#6f634b'],canvas:['#3d4030','#484c39','#545942','#595e46'],bone:['#494b4e','#56585c','#636568','#686a6e'],myth:['#3a2632','#4a303f','#5a3a4c','#634053'],
 tSteel:['#5a6068','#6c727a','#7e848c','#868c94'],tOrange:['#7a3a12','#94481a','#ae5822','#b65e26'],tRed:['#6e1c18','#882420','#a22e28','#aa322c'],tCyan:['#1a5a6a','#227082','#2a869a','#2e8ea2'],
 heat1:['#4a2a1a','#5e3420','#764028','#7e462c'],heat2:['#6a1c10','#882614','#a8341a','#b03a1e'],
 stone:['#5e584f','#6e675d','#7e776c','#857e73'],stone2:['#4e4943','#5c564f','#6a645c','#706a62'],mortar:['#3a3630','#433e37','#4c463e','#524c44'],
 cloth:['#5a2a24','#6e342c','#844036','#8c463a'],cloth2:['#23344e','#2c4060','#364c72','#3a527a'],skin:['#7a5a44','#8e6a52','#a27c62','#aa8468'],leather:['#3e2a1c','#4f3624','#62442d','#6a4a32']};
const METAL={steel:1,gun:1,dark:1,blk:1,graphite:1,iron:1,brass:1,heat1:1,heat2:1};
const MATS=Object.keys(PAL),MI={};MATS.forEach((m,i)=>MI[m]=i+1);
const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
const ALB=[null].concat(MATS.map(m=>PAL[m].map(h=>{const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255].map(v=>lin(v/255));})));
const MT=[0].concat(MATS.map(m=>METAL[m]?1:0));
/* 빛: 해질녘 해 + 하늘 + 땅 (무기 진화 시안과 같은 값), 광택은 약하게 */
const L=new V3(-.45,.62,.64).normalize(),SUN=[1.9,1.36,.92],SKY=[.46,.48,.7],HOR=[.36,.33,.46],GND=[.22,.18,.16];
const VDIR=new V3(-.25,.3,.92).normalize(),HV=L.clone().add(VDIR).normalize(),LB=new V3(.62,.32,-.72).normalize(),RIM=[.32,.5,1.05];
const amb=(nx,ny,nz)=>ny>=0?[lerp(HOR[0],SKY[0],ny),lerp(HOR[1],SKY[1],ny),lerp(HOR[2],SKY[2],ny)]:[lerp(HOR[0],GND[0],-ny),lerp(HOR[1],GND[1],-ny),lerp(HOR[2],GND[2],-ny)];
const aces=x=>{x*=1.25;return Math.min(1,Math.max(0,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)));},tm=x=>Math.pow(aces(x),1/2.2);
const S8=v=>clamp(Math.round(v),1,15);
const checker=(u,v,p)=>{const a=Math.round(u/p),b=Math.round(v/p);return Math.abs(u/p-a)<.18||Math.abs(v/p-b)<.18;};
/* 붓: 미터 도형 → 칸 (값 = 재료 | 톤 | 명암) */
function Painter(t,c){
  const K=(x,y,z)=>(x+512)+(y+512)*1024+(z+512)*1048576,M=new Map();
  const put=(x,y,z,m,tn,sh)=>{const k=K(x,y,z);if(!m)M.delete(k);else M.set(k,MI[m]|((tn==null?0:tn+1)<<8)|((sh||0)<<11));};
  const rg=(a,b)=>{if(a>b){const s=a;a=b;b=s;}let i0=Math.round(a/c),i1=Math.round(b/c);if(i1<=i0){i0=Math.floor((a+b)/2/c);i1=i0+1;}return [i0,i1];};
  const lo=v=>Math.floor(v/c),hi=v=>Math.ceil(v/c);
  const P={t,c,M,
    box(x0,y0,z0,x1,y1,z1,m,tn){const [a0,a1]=rg(x0,x1),[b0,b1]=rg(y0,y1),[d0,d1]=rg(z0,z1);for(let y=b0;y<b1;y++)for(let z=d0;z<d1;z++)for(let x=a0;x<a1;x++)put(x,y,z,m,tn);},
    fill(x0,y0,z0,x1,y1,z1,fn){const [a0,a1]=rg(x0,x1),[b0,b1]=rg(y0,y1),[d0,d1]=rg(z0,z1);
      for(let y=b0;y<b1;y++)for(let z=d0;z<d1;z++)for(let x=a0;x<a1;x++){const r=fn((x+.5)*c,(y+.5)*c,(z+.5)*c);if(r==null)continue;if(r===0)put(x,y,z,0);else if(typeof r==='string')put(x,y,z,r);else put(x,y,z,r[0],r[1],r[2]);}},
    rbox(x0,y0,z0,x1,y1,z1,r,m,sfn){r=Math.max(r,c*.5);
      if(t>=5){const hx=Math.abs(x1-x0)/2,hy=Math.abs(y1-y0)/2,hz=Math.abs(z1-z0)/2;if(Math.min(hx,hy,hz)>2.5*c){const cyz=Math.max(r,.45*Math.min(hy,hz)),cxy=Math.max(r,.3*Math.min(hx,hy)),cxz=Math.max(r,.3*Math.min(hx,hz));
        return P.fill(x0,y0,z0,x1,y1,z1,(px,py,pz)=>{const ex=Math.min(px-x0,x1-px),ey=Math.min(py-y0,y1-py),ez=Math.min(pz-z0,z1-pz);if(ey+ez<cyz||ex+ey<cxy||ex+ez<cxz)return null;return sfn?sfn(px,py,pz,m):m;});}}P.fill(x0,y0,z0,x1,y1,z1,(px,py,pz)=>{const dx=Math.max(0,x0+r-px,px-(x1-r)),dy=Math.max(0,y0+r-py,py-(y1-r)),dz=Math.max(0,z0+r-pz,pz-(z1-r));
      if(dx*dx+dy*dy+dz*dz>r*r)return null;return sfn?sfn(px,py,pz,m):m;});},
    ell(cx,cy,cz,rx,ry,rz,m){const e=.51*c;rx=Math.max(rx,e);ry=Math.max(ry,e);rz=Math.max(rz,e);let n=0;
      for(let y=lo(cy-ry);y<hi(cy+ry);y++)for(let z=lo(cz-rz);z<hi(cz+rz);z++)for(let x=lo(cx-rx);x<hi(cx+rx);x++){const u=((x+.5)*c-cx)/rx,v=((y+.5)*c-cy)/ry,w=((z+.5)*c-cz)/rz;if(u*u+v*v+w*w<=1){put(x,y,z,m);n++;}}
      if(!n)put(lo(cx),lo(cy),lo(cz),m);},
    // 원기둥: 4단계부터 둥근 면 명암(광택 없이 형태만)
    cyl(ax,cx,cy,cz,r,a0,a1,m,r0,sfn){r=Math.max(r,.51*c);const [i0,i1]=rg(a0,a1),p=ax==='x'?cy:cx,q=ax==='z'?cy:cz;
      const X=[];for(let u=lo(p-r);u<hi(p+r);u++)for(let v=lo(q-r);v<hi(q+r);v++){const du=(u+.5)*c-p,dv=(v+.5)*c-q,d=Math.hypot(du,dv);if(d<=r&&!(r0&&d<r0))X.push([u,v,Math.atan2(dv,du),d]);}
      if(!X.length&&!r0)X.push([lo(p),lo(q),0,0]);
      const rnd=an=>{const n=ax==='x'?[0,Math.cos(an),Math.sin(an)]:ax==='y'?[Math.cos(an),0,Math.sin(an)]:[Math.cos(an),Math.sin(an),0];return 2.2*(n[0]*L.x+n[1]*L.y+n[2]*L.z);};
      for(let i=i0;i<i1;i++)for(const [u,v,an,d] of X){let mm=m,sh=0;if(sfn){const q2=sfn((i+.5)*c,an,d);if(q2==null)continue;if(q2===0)mm=0;else if(typeof q2==='string')mm=q2;else{mm=q2[0];sh=q2[2];}}
        if(mm&&t>=4&&d>r-c*1.5)sh=S8((sh||8)+rnd(an));
        if(ax==='y')put(u,i,v,mm,null,sh);else if(ax==='x')put(i,u,v,mm,null,sh);else put(u,v,i,mm,null,sh);}},
    seg(x0,y0,z0,x1,y1,z1,r,m){const thin=r<.6*c,R=thin?.501*c:r;if(thin){const sn=v=>(Math.floor(v/c)+.5)*c;x0=sn(x0);y0=sn(y0);z0=sn(z0);x1=sn(x1);y1=sn(y1);z1=sn(z1);}
      const dx=x1-x0,dy=y1-y0,dz=z1-z0,LL=dx*dx+dy*dy+dz*dz||1e-9;
      for(let y=lo(Math.min(y0,y1)-R);y<hi(Math.max(y0,y1)+R);y++)for(let z=lo(Math.min(z0,z1)-R);z<hi(Math.max(z0,z1)+R);z++)for(let x=lo(Math.min(x0,x1)-R);x<hi(Math.max(x0,x1)+R);x++){
        const px=(x+.5)*c-x0,py=(y+.5)*c-y0,pz=(z+.5)*c-z0;let s=(px*dx+py*dy+pz*dz)/LL;s=s<0?0:s>1?1:s;const ex=px-dx*s,ey=py-dy*s,ez=pz-dz*s;
        if(thin?Math.max(Math.abs(ex),Math.abs(ey),Math.abs(ez))<R:ex*ex+ey*ey+ez*ez<=R*R)put(x,y,z,m);}},
    path(pts,r,m){for(let i=1;i<pts.length;i++)P.seg(pts[i-1][0],pts[i-1][1],pts[i-1][2],pts[i][0],pts[i][1],pts[i][2],r,m);},
    // 기울어진 판 (손잡이·탄창): (ax,ay)에서 u 방향으로 len, 폭 ±w, 두께 ±zt, 모서리 r
    obox(ax,ay,ux,uy,len,w,zt,r,m,sfn){const l=Math.hypot(ux,uy);ux/=l;uy/=l;const xs=[ax,ax+ux*len],ys=[ay,ay+uy*len],pd=w+c;
      P.fill(Math.min(...xs)-pd,Math.min(...ys)-pd,-zt,Math.max(...xs)+pd,Math.max(...ys)+pd,zt,(x,y,z)=>{const dx=x-ax,dy=y-ay,s=dx*ux+dy*uy,n=-dx*uy+dy*ux;
        if(s<0||s>len||Math.abs(n)>w)return null;const dn=w-Math.abs(n),dz=zt-Math.abs(z);if(dz<0)return null;if(dn<r&&dz<r&&(r-dn)**2+(r-dz)**2>r*r)return null;return sfn?sfn(s,n,z):m;});}};
  return P;}
/* 칸 → 메쉬: AO 4단, 해 그림자(광선), 하늘·땅빛, 3단계부터 역광 */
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
    if(f)tn=f-1;else if(t>=2){const up=g(x,y+1,z)!==m;if(t===2)tn=up?2:1;else{tn=up?2:(g(x,y-1,z)!==m?0:1);if(up&&(g(x+1,y,z)!==m||g(x-1,y,z)!==m||g(x,y,z+1)!==m||g(x,y,z-1)!==m))tn=3;}}
    TN[I(x,y,z)]=tn;}
  const sunRay=(px,py,pz)=>{let x=Math.floor(px),y=Math.floor(py),z=Math.floor(pz);const sx=Math.sign(L.x),sy=Math.sign(L.y),sz=Math.sign(L.z);
    let tx=(sx>0?x+1-px:px-x)/Math.abs(L.x),ty=(sy>0?y+1-py:py-y)/Math.abs(L.y),tz=(sz>0?z+1-pz:pz-z)/Math.abs(L.z);const dx=1/Math.abs(L.x),dy=1/Math.abs(L.y),dz=1/Math.abs(L.z);
    for(let i=0;i<700;i++){if(tx<ty&&tx<tz){x+=sx;tx+=dx;}else if(ty<tz){y+=sy;ty+=dy;}else{z+=sz;tz+=dz;}if(x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ)return 1;if(A[I(x,y,z)])return 0;}return 1;};
  const pos=[],col=[];let tris=0;
  for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const v=A[I(x,y,z)];if(!v)continue;const m=v&255,sh=(v>>11)&15,sf=sh?.6+sh*.05:1,al0=ALB[m][TN[I(x,y,z)]],al=[al0[0]*sf,al0[1]*sf,al0[2]*sf];
    for(const [dx,dy,dz,cs] of DIRS){if(g(x+dx,y+dy,z+dz))continue;tris+=2;
      let a=amb(dx,dy,dz);const ndl=Math.max(0,dx*L.x+dy*L.y+dz*L.z),sh2=ndl>0&&t>=2?sunRay(x+.5+dx*.55,y+.5+dy*.55,z+.5+dz*.55):1;let s=SUN.map(k=>k*ndl*sh2);
      if(t>=3){const rb=Math.max(0,dx*LB.x+dy*LB.y+dz*LB.z);a=a.map((k,i)=>k+RIM[i]*rb*.35);if(MT[m]){const sp=Math.pow(Math.max(0,dx*HV.x+dy*HV.y+dz*HV.z),3)*.3;s=s.map(k=>k+sp);}}
      const ao=[];for(const [p,q,e] of cs){if(t<2){ao.push(3);continue;}const ox=p?1:-1,oy=q?1:-1,oz=e?1:-1,nx=x+dx,ny=y+dy,nz=z+dz;let s1,s2,cc;
        if(dx){s1=g(nx,y+oy,z);s2=g(nx,y,z+oz);cc=g(nx,y+oy,z+oz);}else if(dy){s1=g(x+ox,ny,z);s2=g(x,ny,z+oz);cc=g(x+ox,ny,z+oz);}else{s1=g(x+ox,y,nz);s2=g(x,y+oy,nz);cc=g(x+ox,y+oy,nz);}
        ao.push(s1&&s2?0:3-(!!s1+!!s2+!!cc));}
      const ord=ao[0]+ao[2]>ao[1]+ao[3]?[0,1,2,0,2,3]:[1,2,3,1,3,0];
      for(const i of ord){const [p,q,e]=cs[i],f=AOV[ao[i]],k=.55+.45*f;pos.push((x+p+x0)*c,(y+q+y0)*c,(z+e+z0)*c);
        col.push(tm(al[0]*(a[0]*f+s[0]*k)),tm(al[1]*(a[1]*f+s[1]*k)),tm(al[2]*(a[2]*f+s[2]*k)));}}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return {geo,tris,vox:M.size};}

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
 BARREL[ids.muzzle](P,S,F,g,hs?['','heat1','heat2'][hs]:null);buildMag(P,S,F,g,ids.ammo);SIGHT[ids.sight](P,S,F,g);
 if(g>=5){for(const [x,y,zs] of S.pins||[])P.cyl('z',x,y,0,.0042,-zs-.0016,zs+.0016,F.met);finish5(P.M);}
 if(g<=2)for(let gap=3-g;gap>=1;gap--){const M=P.M,add=[];for(const [k,v] of M)for(const d of [1,1024,1048576]){if(M.has(k+d))continue;let e=0;for(let j=2;j<=gap+1;j++)if(M.has(k+j*d)){e=j;break;}if(e)for(let j=1;j<e;j++)add.push([k+j*d,v]);}for(const [k,v] of add)if(!M.has(k))M.set(k,v);}
 const r=mesh(P.M,g,c);r.geo.computeBoundingBox();const ctr=new V3(),sz=new V3();r.geo.boundingBox.getCenter(ctr);r.geo.boundingBox.getSize(sz);r.geo.translate(-ctr.x,-ctr.y,-ctr.z);
 const out={geo:r.geo,size:sz,tris:r.tris,vox:r.vox,c};if(cache.size>10){const k0=cache.keys().next().value;cache.get(k0).geo.dispose();cache.delete(k0);}cache.set(key,out);return out;}

/* ===== 인게임: 성벽 위 (같은 빛으로 구움) ===== */
function litColor(hex,nx,ny,nz){const n=parseInt(hex.slice(1),16),al=[n>>16&255,n>>8&255,n&255].map(v=>lin(v/255)),a=amb(nx,ny,nz),d=Math.max(0,nx*L.x+ny*L.y+nz*L.z);return al.map((v,i)=>tm(v*(a[i]+SUN[i]*d)));}
function litBox(sc,mat,w,h,d,x,y,z,hex){const g=new THREE.BoxGeometry(w,h,d),nm=g.attributes.normal,cl=[];for(let i=0;i<nm.count;i++)cl.push(...litColor(hex,nm.getX(i),nm.getY(i),nm.getZ(i)));
 g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);sc.add(m);return m;}
function buildWorld(sc,mat){
 const P=Painter(4,.05),hash=(a,b)=>((a*73856093)^(b*19349663))>>>0;
 P.fill(-2.6,-.25,-1.4,2.6,0,1,(x,y,z)=>{const u=x/.5,v=z/.5,j=Math.abs(u-Math.round(u))<.06||Math.abs(v-Math.round(v))<.06;return j?'mortar':['stone2',null,S8(8+(hash(Math.round(u),Math.round(v))%5)-2)];});
 const brick=(x,y,z)=>{const row=Math.floor(y/.125),off=row%2?.15:0,u=(x+off)/.3,j=Math.abs(y/.125-Math.round(y/.125))<.12||Math.abs(u-Math.round(u))<.05;return j?'mortar':['stone',null,S8(8+(hash(Math.floor(u),row)%7)-3)];};
 P.fill(-2.6,0,-1.85,2.6,1.0,-1.35,brick);for(const x of [-2.05,2.05])P.fill(x-.4,1.0,-1.85,x+.4,1.55,-1.35,brick);
 P.fill(-2.6,-.25,1,2.6,.15,1.2,brick);
 const r=mesh(P.M,4,.05);sc.add(new THREE.Mesh(r.geo,mat));
 litBox(sc,mat,80,6,.6,0,-3.1,-2.1,'#6e675d');litBox(sc,mat,400,.2,400,0,-6.2,-150,'#55603a');litBox(sc,mat,3.5,.06,160,1.5,-6.07,-80,'#7a6e56');
 const fig=(team)=>{const Q=Painter(3,.04);Q.box(-.12,0,-.06,-.02,.32,.06,'leather');Q.box(.02,0,-.06,.12,.32,.06,'leather');Q.rbox(-.16,.3,-.1,.16,.72,.1,.03,team);Q.box(-.16,.5,-.105,.16,.54,.105,'leather');
  Q.ell(0,.86,0,.14,.14,.13,'skin');Q.ell(0,.92,0,.15,.1,.14,'iron');Q.box(-.24,.4,-.05,-.16,.7,.05,team);Q.box(.16,.4,-.05,.24,.7,.05,team);Q.box(.18,.3,-.02,.22,1.05,.02,'wood');const m=mesh(Q.M,3,.04);return m.geo;};
 const gA=fig('cloth'),gB=fig('cloth2');
 [[-6,-26],[3,-20],[7,-34],[-2,-40],[12,-46],[-11,-52],[1,-58],[5,-28],[-4,-31],[9,-24]].forEach(([x,z],i)=>{const m=new THREE.Mesh(i%3?gA:gB,mat);m.position.set(x,-6.1,z);m.rotation.y=Math.PI+(i%5-2)*.2;sc.add(m);});
 litBox(sc,mat,3.2,7,3.2,-9,-2.6,-62,'#5e4a36');litBox(sc,mat,3.6,.4,3.6,-9,1,-62,'#4e3c2c');
 [[-18,-40],[-22,-70],[16,-60],[24,-38],[30,-90],[-30,-100],[40,-60],[-40,-55]].forEach(([x,z])=>{litBox(sc,mat,.5,1.6,.5,x,-5.3,z,'#4a3a28');litBox(sc,mat,2.4,2.2,2.4,x,-3.5,z,'#3e4c2c');litBox(sc,mat,1.5,1.2,1.5,x,-1.9,z,'#475834');});
 [[-60,-170,50],[10,-190,70],[80,-160,45]].forEach(([x,z,w])=>litBox(sc,mat,w,10,30,x,-2,z,'#6a7458'));}

window.GV={buildGun,buildWorld,WRES,FIN,Painter,mesh,S8,litBox,MATS,ALB};
})();
