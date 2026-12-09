/* 월드: 해질녘 구운 빛(look4) + 건설 칸 격자(0.5m, 칸 하나 = 6×6×6 복셀) + 받침·붕괴 + 흐름장 길찾기 + 파편 */
window.W=(function(){'use strict';
const V3=THREE.Vector3,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
const hb=(a,b,c)=>{const s=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return s-Math.floor(s);};
const HS=location.hash.slice(1),TOUCH=HS.includes('touch')||(matchMedia('(pointer:coarse)').matches&&!HS.includes('pc'));
/* ---------- 복셀 재료 팔레트 (4톤, 해질녘에 맞춘 차분한 색) ---------- */
const PAL={stone:['#57514b','#6a635b','#7e756b','#93897d'],mortar:['#35312d','#403b36','#4b4540','#56504a'],wood:['#3a271a','#4b3321','#5d3f29','#704c32'],plank:['#5a4028','#6b4c30','#7d5a3a','#8e6844'],
 iron:['#26262a','#333338','#45454c','#5a5a62'],steel:['#4a5662','#5e6c7a','#788896','#9aaab8'],gold:['#7a5a1e','#946e26','#ae8430','#c89c3e'],
 lava:['#6a1808','#c03a10','#ff7a20','#ffd060'],crust:['#1e1410','#2a1c16','#38261c','#463024'],mirror:['#5a6a7a','#8aa0b4','#c0d4e4','#f4fcff'],seed:['#2a4a16','#3e6a20','#5a9030','#a8e070'],
 bomb:['#2a2a2e','#3e3e44','#5a5a62','#e04a30'],core:['#2a86c0','#40a4dc','#68c4f0','#a8e4fc'],tbase:['#3a3a40','#4a4a52','#5c5c66','#72727c'],
 grass:['#2c3519','#36421e','#414f23','#4d5c29'],dirt:['#463627','#55422f','#655038','#755e42'],leaf:['#25361d','#2f4424','#3a532b','#466333'],bark:['#33231a','#422e21','#523a29','#614532'],
 rock:['#4a4642','#5a5550','#6c665f','#7e776f'],lamp:['#ffb050','#ffc068','#ffd088','#ffe4b0'],grassA:['#463619','#58441c','#6c5420','#806428'],moss:['#2a3818','#36481e','#445a24','#56702c'],petal:['#d04a5a','#e8c048','#ece4d4','#9a6ad0'],leafA:['#5a2410','#80381a','#a85420','#d07a2a'],leafB:['#2e4a1e','#3c5e24','#4c742c','#628c36'],pine:['#1c2e22','#243a2a','#2e4a32','#3a5c3c'],cliff:['#3a302c','#4a3e36','#5a4c40','#6a5a4c'],cloud:['#2a2440','#3e3354','#6a4660','#b0646a'],banner:['#4a1216','#5e1a1e','#742426','#8a2e2e']};
/* 재료 개편: 무기·방어시설 재료도 월드 블록으로 (해질녘 톤으로 살짝 낮춤) */
Object.assign(PAL,{copper:['#5a3e12','#74521a','#8e6a26','#b08a3a'],titan:['#3a4652','#4c5c6c','#627688','#8aa0b4'],tung:['#18191c','#222428','#30333a','#4a4e58'],du:['#141810','#20261a','#323c24','#7a9a44'],
 alloy:['#2a2440','#3e3460','#5a4c88','#8ab8d8'],oak:['#36200f','#4a2e16','#5e3c1e','#76502a'],starw:['#141230','#201e48','#34326a','#c8bc78'],wtree:['#1a3e16','#265e20','#3a842e','#8ec85a'],
 mana:['#2a1650','#3e2272','#5a36a0','#9a78e0'],rune:['#0e3a40','#16525a','#22707a','#5ac0c8'],star:['#120a2a','#26185a','#4e3aa8','#e8dca0']});
const MATS=Object.keys(PAL),MI={};MATS.forEach((m,i)=>MI[m]=i);
const EMI={lava:2.1,core:1.9,lamp:2.4,cloud:1.05,mana:1.25,rune:1.25,star:1.4,du:1.1};
const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
const ALB=MATS.map(m=>PAL[m].map(h=>{const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255].map(v=>lin(v/255));}));
/* ---------- 빛: 해질녘 해 + 하늘 + 땅 + 등불 (색에 구움) ---------- */
const L=new V3(-.5,.42,.76).normalize(),SUN=[2.1,1.38,.82],SKY=[.34,.38,.62],HOR=[.28,.26,.4],GND=[.17,.13,.11];
const amb=(nx,ny,nz)=>ny>=0?[lerp(HOR[0],SKY[0],ny),lerp(HOR[1],SKY[1],ny),lerp(HOR[2],SKY[2],ny)]:[lerp(HOR[0],GND[0],-ny),lerp(HOR[1],GND[1],-ny),lerp(HOR[2],GND[2],-ny)];
const aces=x=>{x*=1.25;return Math.min(1,Math.max(0,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)));},tm=x=>Math.pow(aces(x),1/2.2);
const litUp=al=>{const a=amb(0,1,0),n=L.y;return [0,1,2].map(i=>tm(al[i]*(a[i]+SUN[i]*n)));};
/* ---------- 칸 격자 ---------- */
const CS=.5,SUB=6,F=CS/SUB,NX=56,NY=24,NZ=56,GX=NX*SUB,GY=NY*SUB,GZ=NZ*SUB,OX=GX/2,OZ=GZ/2;
const VOX=new Uint8Array(GX*GY*GZ),I=(x,y,z)=>(y*GZ+z)*GX+x,inG=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<GX&&y<GY&&z<GZ;
const raw=(x,y,z)=>inG(x,y,z)?VOX[I(x,y,z)]:(y<0?1:0),solid=(x,y,z)=>raw(x,y,z)!==0;
const NC=NX*NY*NZ,ci=(x,y,z)=>(y*NZ+z)*NX+x,inC=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<NX&&y<NY&&z<NZ;
const CMATS=['','wood','stone','iron','steel','lava','mirror','seed','bomb','core','tbase','copper','titan','tung','du','alloy','oak','starw','wtree','mana','rune','star'],CMI={};CMATS.forEach((m,i)=>CMI[m]=i);
const CMAT=new Uint8Array(NC),CHP=new Float32Array(NC),CMAX=new Float32Array(NC),CFL=new Uint16Array(NC),CDIR=new Uint8Array(NC),CSID=new Int16Array(NC),CSUP=new Uint8Array(NC),CCHIP=new Uint8Array(NC);
const FL={stair:1,trap:2,thorn:4,regen:8,guard:16,cheap:32,feStone:64,burn:128,magma:256,living:512,high:1024,fort:8192,anchor:16384};// fort = 기지 도면 칸(철거 불가), anchor = 받침 출발점(지은 직후 안 무너지게)
// 요새 칸 틀: 칸 인덱스 → {v:Uint8Array(216) 복셀값(sy·sz·sx 순), solid}. solid=false 는 장식 칸(CMAT 0, 적은 통과)
const CVOX=new Map();
const SMAX={copper:5,titan:8,tung:8,du:8,alloy:8,oak:4,starw:4,wtree:5,mana:3,rune:3,star:4,wood:3,stone:4,iron:6,steel:7,lava:3,mirror:3,seed:3,bomb:2,core:9,tbase:4};
const cellSolid=(x,y,z)=>inC(x,y,z)&&CMAT[ci(x,y,z)]!==0;
const blocksNav=i=>CMAT[i]&&!(CFL[i]&FL.trap);
/* 월드 좌표 ↔ 칸 */
const toCell=(p)=>[Math.floor(p.x/CS+NX/2),Math.floor(p.y/CS),Math.floor(p.z/CS+NZ/2)];
const cellCenter=(x,y,z,o)=>(o||new V3()).set((x-NX/2+.5)*CS,(y+.5)*CS,(z-NZ/2+.5)*CS);
/* ---------- 칸 → 복셀 무늬 (무작위 없음, 규칙만) ---------- */
function exposed(x,y,z){const e=[];for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const nx=x+dx,ny=y+dy,nz=z+dz;
  e.push(ny<0?false:!inC(nx,ny,nz)||!CMAT[ci(nx,ny,nz)]||(CFL[ci(nx,ny,nz)]&(FL.stair|FL.trap))!==0);}return e;}
/* 금 단계 (refs_world 1, Minecraft destroy_stage · R6 모서리 장식 · Bedrock 곱하기 어둡게): S1 실금 2줄 · S2 모서리 칩 · S3 모서리 덩어리+금 3줄 · S4 헐거움
   돌려주는 값: 0 그대로 · 1 빠짐 · 2 금(어둡게). 철은 금 대신 움푹 (복셀 하나 빠짐) */
const METAL=new Set(['iron','steel','copper','titan','tung','du','alloy','bomb','tbase']),WOODY=new Set(['wood','oak','starw','wtree','seed','plank','bark']);
function crackOn(f,u,v,n,len,x,y,z){for(let k=0;k<n;k++){const a=hb(x+k*3.1,y+f*1.7,z+k)*6.283,u0=1.5+hb(x,y+k,z+f)*3,v0=1.5+hb(z+f,x+k,y)*3,cu=Math.cos(a),cv=Math.sin(a),du=u-u0,dv=v-v0,s=du*cu+dv*cv;if(s<-.5||s>len)continue;if(Math.abs(dv*cu-du*cv)<.55)return true;}return false;}
function pickCorner(e,x,y,z){const c0=(hb(x,y,z+9)*8)|0;for(let k=0;k<8;k++){const c=(c0+k)&7;if(e[c&1?0:1]||e[c&2?2:3]||e[c&4?4:5])return c;}return -1;}
function chipV(chip,e,sx,sy,sz,gx,gy,gz,x,y,z,metal,cc){
  if(cc>=0&&(cc&1?sx>=4:sx<=1)&&(cc&2?sy>=4:sy<=1)&&(cc&4?sz>=4:sz<=1))return 1;
  const f0=e[0]&&sx===5,f1=e[1]&&sx===0,f2=e[2]&&sy===5,f3=e[3]&&sy===0,f4=e[4]&&sz===5,f5=e[5]&&sz===0;if(!(f0||f1||f2||f3||f4||f5))return 0;
  if(chip>=2&&((sx===0||sx===5)+(sy===0||sy===5)+(sz===0||sz===5))>=2&&hb(gx,gy,gz)<[0,0,.08,.06,.14][chip])return 1;
  const n=chip>=3?3:2,len=chip>=3?5:3,on=((f0||f1)&&crackOn(f0?0:1,sz,sy,n,len,x,y,z))||((f2||f3)&&crackOn(f2?2:3,sx,sz,n,len,x,y,z))||((f4||f5)&&crackOn(f4?4:5,sx,sy,n,len,x,y,z));
  return on?(metal?(hb(gx,gy,gz)<.5?1:0):2):0;}
const crackId=m=>WOODY.has(m)?MI.wood*4+1:MI.mortar*4+1;
function stamp(x,y,z){const i=ci(x,y,z),tp=CVOX.get(i);if(tp&&(tp.solid?CMAT[i]&&(CFL[i]&FL.fort):!CMAT[i]))return stampTpl(x,y,z,i,tp);const m=CMATS[CMAT[i]],fl=CFL[i],d=CDIR[i],e=m?exposed(x,y,z):null,chip=CCHIP[i],x0=x*SUB,y0=y*SUB,z0=z*SUB;
  const cx=(NX/2)*SUB,cz=(NZ/2)*SUB,metal=METAL.has(m),cc=chip>=3&&e?pickCorner(e,x,y,z):-1;
  for(let sy=0;sy<SUB;sy++)for(let sz=0;sz<SUB;sz++)for(let sx=0;sx<SUB;sx++){const gx=x0+sx,gy=y0+sy,gz=z0+sz,vi=I(gx,gy,gz);if(!m){VOX[vi]=0;continue;}
    const onF=(e[0]&&sx===5)||(e[1]&&sx===0)||(e[2]&&sy===5)||(e[3]&&sy===0)||(e[4]&&sz===5)||(e[5]&&sz===0);
    if(fl&FL.stair){const a=d===0?sz:d===1?sx:d===2?5-sz:5-sx;if(sy>=3&&a<3){VOX[vi]=0;continue;}}
    if(fl&FL.trap){const tm=d===2?'leaf':d===3?'bomb':'iron',spike=d===1?(sx===sz||sx===5-sz):d===3?(sx>0&&sx<5&&sz>1&&sz<4):(sx%2===1&&sz%2===1),hh=d===3?2:d===1?1:3;if(sy>(spike?hh:0)){VOX[vi]=0;continue;}VOX[vi]=spike&&sy>0?MI[tm]*4+3+1:MI[tm]*4+(((sx+sz)&1)?1:0)+1;continue;}
    let crk=0;if(chip){const q=chipV(chip,e,sx,sy,sz,gx,gy,gz,x,y,z,metal,cc);if(q===1){VOX[vi]=0;continue;}crk=q;}
    let mm=m,t=1;
    if(m==='stone'){const course=Math.floor(gy/3),along=gx+gz,off=(course&1)*4,bx=(along+off)%8,mor=gy%3===2||bx===7;if(mor){if(onF){VOX[vi]=0;continue;}mm='mortar';t=1;}else{const h=hb(Math.floor((along+off)/8),course,7);t=h>.86?2:h<.12?0:1;if(e[2]&&sy===5)t=Math.min(3,t+1);if(e[2]&&sy===5&&hb(gx>>1,gz>>1,11)<.28){mm='moss';t=hb(gx,gz,12)>.5?2:1;}else if(y===0&&onF&&sy===0&&hb(gx,gy,gz+3)<.45){mm='moss';t=1;}else if(y===0&&onF&&sy<=2)t=Math.max(0,t-1);}}
    else if(m==='wood'){const along=gx+gz,board=Math.floor(along/3);mm='plank';t=(along%3===0&&onF)?0:hb(board,Math.floor(gy/18),3)>.6?2:1;if(gy%12===0&&onF)t=0;if(e[2]&&sy===5)t=2;}
    else if(m==='titan'||m==='tung'||m==='du'||m==='alloy'||m==='copper'){t=onF&&(sx===0||sx===5||sz===0||sz===5)&&(sy===0||sy===5)?3:(hb(x,y,z)>.55?2:1);if((m==='du'||m==='alloy')&&onF&&(gx+gz+gy*2)%7===0)t=3;}
    else if(m==='oak'||m==='starw'||m==='wtree'){const along=gx+gz;t=(along%2===0&&onF)?0:hb(Math.floor(along/2),gy>>2,5)>.6?2:1;if(m!=='oak'&&onF&&hb(gx,gy,gz)>.9)t=3;}
    else if(m==='mana'||m==='rune'||m==='star'){t=onF&&hb(gx,gy,gz)>.75?3:(sx+sy+sz)%3===0?2:1;}
    else if(m==='iron'||m==='steel'){const q=(v=>v===1||v===4),eg=(v=>v===0||v===5),nq=(q(sx)+q(sy)+q(sz)),ne=(eg(sx)+eg(sy)+eg(sz));t=onF&&nq>=2&&ne>=1?3:onF&&ne>=2?0:(hb(x,y,z)>.6?2:1);if(m==='steel'&&t===1&&(gx+gy+gz)%5===0)t=2;}
    else if(m==='lava'){const h=hb(gx>>1,gy>>1,gz>>1);if(h>.55){mm='crust';t=h>.85?2:1;}else t=h<.2?3:2;}
    else if(m==='mirror'){t=(sx===0||sx===5||sy===0||sy===5||sz===0||sz===5)&&onF&&(sx+sy+sz)%3===0?0:((gx+gy)%7===0?3:2);}
    else if(m==='seed'){t=onF&&hb(gx,gy,gz)>.82?3:((gx+gz+gy)%4===0?0:1);}
    else if(m==='bomb'){t=(sy===2||sy===3)&&onF?3:onF&&(sx===0||sx===5)&&(sz===0||sz===5)?2:1;}
    else if(m==='tbase'){t=sy===5?2:(sx===0||sx===5||sz===0||sz===5)&&onF?0:1;}
    else if(m==='core'){if(y===0){mm='stone';t=sy===5?2:1;}else{const yy=gy-SUB,r=yy<14?yy*.42+1.2:Math.max(.5,(30-yy)*.4);if(Math.abs(gx+.5-cx)+Math.abs(gz+.5-cz)>r+.3||yy>30){VOX[vi]=0;continue;}t=yy>22?3:yy>12?2:1;}}
    VOX[vi]=crk&&mm!=='mortar'?crackId(m):MI[mm]*4+t+1;}}
/* 틀 칸: 틀 복셀을 그대로 쓰고, 금 간 칸이면 드러난 면 복셀을 같은 규칙으로 깎음 */
function stampTpl(x,y,z,i,tp){const e=CMAT[i]?exposed(x,y,z):null,chip=CCHIP[i],x0=x*SUB,y0=y*SUB,z0=z*SUB,v=tp.v,cc=chip>=3&&e?pickCorner(e,x,y,z):-1;let k=0;
  for(let sy=0;sy<SUB;sy++)for(let sz=0;sz<SUB;sz++)for(let sx=0;sx<SUB;sx++,k++){const gx=x0+sx,gy=y0+sy,gz=z0+sz;let q=v[k];
    if(q&&chip&&e){const mn=MATS[(q-1)>>2],r=chipV(chip,e,sx,sy,sz,gx,gy,gz,x,y,z,METAL.has(mn),cc);if(r===1)q=0;else if(r===2)q=crackId(mn);}VOX[I(gx,gy,gz)]=q;}}
/* ---------- 메셔 (look4): 빈 쪽 면만 + 꼭짓점 AO + 해 그림자 광선 + 등불 ---------- */
const DIRS=[[1,0,0,[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]],[-1,0,0,[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[0,1,0,[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]],
 [0,-1,0,[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[0,0,1,[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[0,0,-1,[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]]];
const AOV=[.38,.6,.8,1],LAMPS=[];
function sunRay(px,py,pz){let x=Math.floor(px),y=Math.floor(py),z=Math.floor(pz);const sx=Math.sign(L.x),sy=Math.sign(L.y),sz=Math.sign(L.z);
  let tx=(sx>0?x+1-px:px-x)/Math.abs(L.x),ty=(sy>0?y+1-py:py-y)/Math.abs(L.y),tz=(sz>0?z+1-pz:pz-z)/Math.abs(L.z);const dx=1/Math.abs(L.x),dy=1/Math.abs(L.y),dz=1/Math.abs(L.z);
  for(let i=0;i<300;i++){if(tx<ty&&tx<tz){x+=sx;tx+=dx;}else if(ty<tz){y+=sy;ty+=dy;}else{z+=sz;tz+=dz;}if(!inG(x,y,z))return 1;if(VOX[I(x,y,z)])return 0;}return 1;}
function faceLight(nx,ny,nz,cx,cy,cz,shadow){const a=amb(nx,ny,nz),ndl=Math.max(0,nx*L.x+ny*L.y+nz*L.z),sh=ndl>0&&shadow?sunRay(cx,cy,cz):(ndl>0?1:0);
  const s=[SUN[0]*ndl*sh,SUN[1]*ndl*sh,SUN[2]*ndl*sh],l=[0,0,0];
  for(const p of LAMPS){const dx=p.p[0]-cx,dy=p.p[1]-cy,dz=p.p[2]-cz,d=Math.hypot(dx,dy,dz);if(d>p.r)continue;const k=Math.max(0,(nx*dx+ny*dy+nz*dz)/(d||1))*.7+.3,f=(1-d/p.r);l[0]+=p.c[0]*f*f*k;l[1]+=p.c[1]*f*f*k;l[2]+=p.c[2]*f*f*k;}
  return [a,s,l];}
function emitFaces(get,x0,y0,z0,x1,y1,z1,toWorld,shadow,pos,col,list){
  const each=list?fn=>{for(const p of list)fn(p[0],p[1],p[2]);}:fn=>{for(let y=y0;y<y1;y++)for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++)fn(x,y,z);};
  each((x,y,z)=>{const id=get(x,y,z);if(!id)return;const m=(id-1)>>2,t=(id-1)&3,al=ALB[m][t],em=EMI[MATS[m]];
    for(const [dx,dy,dz,cs] of DIRS){if(get(x+dx,y+dy,z+dz))continue;
      const lt=em?null:faceLight(dx,dy,dz,x+.5+dx*.55,y+.5+dy*.55,z+.5+dz*.55,shadow),ao=[];
      for(const [a,b,e] of cs){const ox=a?1:-1,oy=b?1:-1,oz=e?1:-1,nx=x+dx,ny=y+dy,nz=z+dz;let s1,s2,c;
        if(dx){s1=get(nx,y+oy,z);s2=get(nx,y,z+oz);c=get(nx,y+oy,z+oz);}else if(dy){s1=get(x+ox,ny,z);s2=get(x,ny,z+oz);c=get(x+ox,ny,z+oz);}else{s1=get(x+ox,y,nz);s2=get(x,y+oy,nz);c=get(x+ox,y+oy,nz);}
        ao.push(em?3:(s1&&s2?0:3-(!!s1+!!s2+!!c)));}
      const ord=ao[0]+ao[2]>ao[1]+ao[3]?[0,1,2,0,2,3]:[1,2,3,1,3,0];
      for(const i of ord){const [a,b,e]=cs[i],f=AOV[ao[i]],w=toWorld(x+a,y+b,z+e);pos.push(w[0],w[1],w[2]);
        if(em)col.push(tm(al[0]*em),tm(al[1]*em),tm(al[2]*em));
        else{const [A,Sx,Lm]=lt,g=.55+.45*f;col.push(tm(al[0]*(A[0]*f+Sx[0]*g+Lm[0]*f)),tm(al[1]*(A[1]*f+Sx[1]*g+Lm[1]*f)),tm(al[2]*(A[2]*f+Sx[2]*g+Lm[2]*f)));}}}});}
const mkGeo=(pos,col)=>{if(!pos.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeBoundingSphere();return g;};
/* ---------- 렌더러 · 장면 ---------- */
const canvas=document.getElementById('c');
const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:HS.includes('shot')});R.outputEncoding=THREE.LinearEncoding;R.info.autoReset=false;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.05,260);cam.rotation.order='YXZ';
const VS_=new THREE.Scene(),vmCam=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.01,6);
const vmat=new THREE.MeshBasicMaterial({vertexColors:true});
const CH=24,NCX=GX/CH,NCY=GY/CH,NCZ=GZ/CH,CHM=new Array(NCX*NCY*NCZ),dirty=new Set();
const wW=(x,y,z)=>[(x-OX)*F,y*F,(z-OZ)*F];
// HIDE: 덩어리 메시에서만 빼는 칸 (충돌·길찾기는 그대로). 놓기 팝 · 문짝 · 금 단계 찌그러짐 동안 대역 메시가 대신 보임
const HIDE=new Set(),rawV=(x,y,z)=>{const v=raw(x,y,z);return v&&HIDE.size&&y>=0&&HIDE.has(ci(Math.floor(x/SUB),Math.floor(y/SUB),Math.floor(z/SUB)))?0:v;};
function buildChunk(k){const cx=k%NCX,cz=Math.floor(k/NCX)%NCZ,cy=Math.floor(k/(NCX*NCZ)),old=CHM[k];if(old){S.remove(old);old.geometry.dispose();CHM[k]=null;}
  const pos=[],col=[];emitFaces(rawV,cx*CH,cy*CH,cz*CH,cx*CH+CH,cy*CH+CH,cz*CH+CH,wW,true,pos,col);const g=mkGeo(pos,col);if(g){const m=new THREE.Mesh(g,vmat);m.matrixAutoUpdate=false;S.add(m);CHM[k]=m;}}
const chunkOfVox=(x,y,z)=>{const a=Math.floor(x/CH),b=Math.floor(y/CH),c=Math.floor(z/CH);return a>=0&&b>=0&&c>=0&&a<NCX&&b<NCY&&c<NCZ?(b*NCZ+c)*NCX+a:-1;};
function markCell(x,y,z){// 칸 둘레 + 해 반대쪽(그림자 받는 쪽) 덩어리까지
  const x0=x*SUB-1,y0=y*SUB-1,z0=z*SUB-1,x1=x0+SUB+1,y1=y0+SUB+1,z1=z0+SUB+1;
  for(const vx of [x0,x1])for(const vy of [y0,y1])for(const vz of [z0,z1]){const k=chunkOfVox(vx,vy,vz);if(k>=0)dirty.add(k);}
  for(let t=6;t<150;t+=10){const k=chunkOfVox(x*SUB+3-L.x*t,y*SUB+3-L.y*t,z*SUB+3-L.z*t);if(k>=0)dirty.add(k);}}
function flush(budgetMs){const t0=performance.now();for(const k of dirty){dirty.delete(k);buildChunk(k);if(performance.now()-t0>budgetMs)break;}}
/* ---------- 칸 쓰기 · 피해 · 수리 ---------- */
let navDirty=true,supDirty=false;const listeners={broken:[],collapse:[]};
function restamp(x,y,z){stamp(x,y,z);markCell(x,y,z);for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const a=x+dx,b=y+dy,c=z+dz;if(inC(a,b,c)&&CMAT[ci(a,b,c)]){stamp(a,b,c);}}}
let ro=false,onCell=null;const TPL=new Map();// 협동: ro = 손님(월드는 방장 것) · onCell = 방장이 바뀐 칸 모으기 · TPL = 지운 요새 틀 (문 닫힘 때 되돌림)
function setCell(x,y,z,mat,hp,fl,dir,sid){if(ro||!inC(x,y,z))return;const i=ci(x,y,z);CMAT[i]=mat?CMI[mat]:0;CHP[i]=CMAX[i]=hp||0;CFL[i]=fl||0;CDIR[i]=dir||0;CSID[i]=sid||0;CCHIP[i]=0;CVOX.delete(i);restamp(x,y,z);navDirty=true;if(!mat)supDirty=true;if(onCell)onCell(i);}
// 금 단계: S0 100~76% · S1 75~51 · S2 50~26 · S3 25~11 · S4 10~1 (refs_world 1)
function chipLevel(i){const f=CHP[i]/CMAX[i];return f>.75?0:f>.5?1:f>.25?2:f>.1?3:4;}
const LOOSE=new Set(),isV=v=>v&&v.isVector3;
/* 맞을 때마다: 맞은 방향으로 0.02m 밀렸다 스프링 복귀(8Hz, 감쇠비 0.35 → 120ms). 단계가 바뀌면 60ms 찌그러짐 + 떨어진 복셀 칩 */
function hurtCell(x,y,z,dmg,dir){if(ro||!inC(x,y,z))return 0;const i=ci(x,y,z);if(!CMAT[i]||CMATS[CMAT[i]]==='core')return 0;dir=isV(dir)?dir:null;
  CHP[i]-=dmg;if(CHP[i]<=0){breakCell(x,y,z,true,dir);return 2;}const cl=chipLevel(i);
  if(cl!==CCHIP[i]){const up=cl>CCHIP[i];CCHIP[i]=cl;stamp(x,y,z);markCell(x,y,z);if(up)stageFx(x,y,z,i,cl,dir);if(onCell)onCell(i);}else proxy(i,'wob',{dir:dir||new V3(0,-1,0),a:.02});
  navDirty=true;return 1;}
function stageFx(x,y,z,i,cl,dir){const m=CMATS[CMAT[i]];proxy(i,'sq',{hide:true,dir:dir||new V3(0,-1,0)});if(cl>=4)LOOSE.add(i);
  const c=[0,0,3,7,3][cl],d=[2,2,4,4,2][cl],p=cellCenter(x,y,z);if(dir)p.addScaledVector(dir,-CS*.45);scatter(p,m,dir?dir.clone().negate():null,{nC:0,nH:c,nD:d,sp:.6});}
function breakCell(x,y,z,fx,dir){if(ro)return;const i=ci(x,y,z),m=CMATS[CMAT[i]];if(!m)return;const sid=CSID[i];
  if(fx){const p=cellCenter(x,y,z);scatter(p,m,isV(dir)?dir:null,fx===2?{k:.5}:null);
    for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const a=x+dx,b=y+dy,cz=z+dz;if(inC(a,b,cz)&&CMAT[ci(a,b,cz)])proxy(ci(a,b,cz),'wob',{dir:new V3(dx,dy,dz),a:.01,dl:1/60});}// 이웃 칸 50% 흔들림, 한 프레임 뒤}
  CMAT[i]=0;CHP[i]=0;CFL[i]=0;CSID[i]=0;CCHIP[i]=0;LOOSE.delete(i);CVOX.delete(i);restamp(x,y,z);navDirty=true;supDirty=true;if(onCell)onCell(i);for(const f of listeners.broken)f(x,y,z,m,sid);}
/* 수리 (refs_world 18): 금 단계를 200ms마다 한 단계씩 되돌리며, 빠졌던 복셀이 면 바깥 0.4m에서 날아와 박힘(120ms, 아래부터). 다 되면 1.03배 맥박 */
const RP=[];
function repairCell(x,y,z,fx){if(ro)return false;const i=ci(x,y,z);if(!CMAT[i]||CHP[i]>=CMAX[i])return false;CHP[i]=CMAX[i];
  if(CCHIP[i]){if(fx){if(!RP.some(r=>r.i===i))RP.push({i,x,y,z,t:.2});}else{CCHIP[i]=0;LOOSE.delete(i);stamp(x,y,z);markCell(x,y,z);}}else if(fx)proxy(i,'pulse',{});
  navDirty=true;if(onCell)onCell(i);return true;}
const VSNAP=new Uint8Array(216);
function updRepair(dt){for(let k=RP.length;k--;){const r=RP[k];r.t+=dt;if(r.t<.2)continue;r.t=0;const {i,x,y,z}=r;if(r.mk){markCell(x,y,z);r.mk=0;}
  if(!CMAT[i]){RP.splice(k,1);continue;}if(!CCHIP[i]){proxy(i,'pulse',{});RP.splice(k,1);continue;}
  let q=0;for(let sy=0;sy<SUB;sy++)for(let sz=0;sz<SUB;sz++)for(let sx=0;sx<SUB;sx++)VSNAP[q++]=VOX[I(x*SUB+sx,y*SUB+sy,z*SUB+sz)];
  CCHIP[i]--;if(CCHIP[i]<4)LOOSE.delete(i);stamp(x,y,z);r.mk=1;const e=exposed(x,y,z),add=[];q=0;
  for(let sy=0;sy<SUB;sy++)for(let sz=0;sz<SUB;sz++)for(let sx=0;sx<SUB;sx++,q++){const v=VOX[I(x*SUB+sx,y*SUB+sy,z*SUB+sz)];if(v&&!VSNAP[q])add.push([sx,sy,sz,v]);}
  const st=Math.min(.025,.08/Math.max(1,add.length)),c0=cellCenter(x,y,z);
  add.forEach(([sx,sy,sz,v],n)=>{const nx=e[0]&&sx===5?1:e[1]&&sx===0?-1:0,nz=e[4]&&sz===5?1:e[5]&&sz===0?-1:0,ny=!nx&&!nz?1:0,p1=new V3(c0.x+(sx-2.5)*F,c0.y+(sy-2.5)*F,c0.z+(sz-2.5)*F);
    debris(p1.clone().add(new V3(nx*.4,ny*.4,nz*.4)),null,F,voxCol(v),.26,0,null,{k:5,p1,dur:.12,dl:n*st,s0:.6});});}}
const voxCol=v=>{const m=(v-1)>>2,t=(v-1)&3,a=ALB[m][t],em=EMI[MATS[m]];return em?a.map(x=>tm(x*em)):litUp(a);};
/* 손님: 방장이 보낸 칸 하나 적용. fall 1 = 무너짐 연출, 2 = 조용히 (월드 통째 받을 때) · tp = 방장 쪽에 요새 틀이 있음 */
function netSet(i,m,hp,max,fl,dir,sid,tp,fall){if(i<0||i>=NC)return;const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));
  if(!m){if(!CMAT[i]&&!CVOX.has(i))return;const mm=CMATS[CMAT[i]];if(mm&&fall===1)fallGroup([i],false);else if(mm&&!fall)scatter(cellCenter(x,y,z),mm,null);
    const t=CVOX.get(i);if(t&&t.solid)TPL.set(i,t);CMAT[i]=0;CHP[i]=CMAX[i]=0;CFL[i]=0;CSID[i]=0;CCHIP[i]=0;if(t&&t.solid)CVOX.delete(i);restamp(x,y,z);navDirty=true;return;}
  const was=CMAT[i];CMAT[i]=m;CHP[i]=hp;CMAX[i]=max;CFL[i]=fl;CDIR[i]=dir;CSID[i]=sid;if(tp){if(!CVOX.has(i)&&TPL.has(i))CVOX.set(i,TPL.get(i));}else if(CVOX.has(i)&&CVOX.get(i).solid)CVOX.delete(i);
  const cl=max?chipLevel(i):0;if(!was||cl!==CCHIP[i]||fall===2){CCHIP[i]=cl;restamp(x,y,z);}navDirty=true;}
/* ---------- 받침: 땅에서부터 퍼지는 값. 0이면 무너짐 (기획서 9장) ---------- */
function supportOf(m){return SMAX[m]||3;}
function recomputeSupport(){CSUP.fill(0);const Q=[[],[],[],[],[],[],[],[],[],[]];
  for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const i=ci(x,0,z);if(CMAT[i]){const v=Math.min(9,supportOf(CMATS[CMAT[i]]));CSUP[i]=v;Q[v].push(i);}}
  for(let i=0;i<NC;i++)if(CMAT[i]&&(CFL[i]&FL.anchor)&&!CSUP[i]){const v=Math.min(9,supportOf(CMATS[CMAT[i]]));CSUP[i]=v;Q[v].push(i);}// 요새 받침점
  for(let v=9;v>=1;v--){const q=Q[v];while(q.length){const i=q.pop();if(CSUP[i]!==v)continue;const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));
    const tryN=(a,b,c,val)=>{if(!inC(a,b,c))return;const j=ci(a,b,c);if(!CMAT[j])return;const nv=Math.min(val,supportOf(CMATS[CMAT[j]]));if(nv>CSUP[j]){CSUP[j]=nv;Q[nv].push(j);}};
    tryN(x,y+1,z,v);tryN(x+1,y,z,v-1);tryN(x-1,y,z,v-1);tryN(x,y,z+1,v-1);tryN(x,y,z-1,v-1);tryN(x,y-1,z,v-1);}}
  const fall=[];for(let i=0;i<NC;i++)if(CMAT[i]&&!CSUP[i])fall.push(i);return fall;}
/* 놓기 전 검사: 새 칸들이 받쳐지는지 (기존 받침 + 새 칸끼리) */
function canSupport(cells){const S2=new Map();for(const c of cells)S2.set(ci(c[0],c[1],c[2]),{c,v:0});
  const sv=(x,y,z)=>{if(!inC(x,y,z))return 0;const j=ci(x,y,z),n=S2.get(j);return n?n.v:(CMAT[j]?CSUP[j]:0);};
  for(let it=0;it<8;it++)for(const n of S2.values()){const [x,y,z,m]=n.c,mx=supportOf(m);let v=y===0?mx:Math.min(mx,sv(x,y-1,z));v=Math.max(v,sv(x+1,y,z)-1,sv(x-1,y,z)-1,sv(x,y,z+1)-1,sv(x,y,z-1)-1,sv(x,y+1,z)-1);n.v=Math.max(n.v,Math.min(mx,v));}
  for(const n of S2.values())if(n.v<=0)return false;return true;}
/* ---------- 칸 → 메시 (붕괴 덩어리 · 대역 메시 · 문짝). o = 메시 원점(월드) ---------- */
function cellsGeo(cells,shadow,o,keep){const set=new Set(cells),get=(x,y,z)=>{if(!inG(x,y,z))return 0;const v=VOX[I(x,y,z)];return v&&set.has(ci(Math.floor(x/SUB),Math.floor(y/SUB),Math.floor(z/SUB)))&&(!keep||keep(x,y,z))?v:0;},list=[];
  for(const c of cells){const x=c%NX,z=Math.floor(c/NX)%NZ,y=Math.floor(c/(NX*NZ));for(let sy=0;sy<SUB;sy++)for(let sz=0;sz<SUB;sz++)for(let sx=0;sx<SUB;sx++){const gx=x*SUB+sx,gy=y*SUB+sy,gz=z*SUB+sz;if(get(gx,gy,gz))list.push([gx,gy,gz]);}}
  if(!list.length)return null;const pos=[],col=[];emitFaces(get,0,0,0,0,0,0,(x,y,z)=>[(x-OX)*F-o.x,y*F-o.y,(z-OZ)*F-o.z],shadow,pos,col,list);return mkGeo(pos,col);}
const cIdx=i=>[i%NX,Math.floor(i/(NX*NZ)),Math.floor(i/NX)%NZ];// [x,y,z]
let shakeFn=null;// wfx.js가 채움: (트라우마, 위치, 안쪽 반경, 바깥 반경)
/* ---------- 붕괴 (refs_world 3: Valheim 받침 · 7DTD 하중 · RF:G 응력 · Teardown 예측 가능 · BF6 · 철거 먼지 모델)
   경고 150+15ms/칸(최대 300ms): 덩어리 떨림 ±0.4° 20Hz · 아랫단 금 S3 · 틈 먼지 → 한 덩어리 그대로 자유낙하(g 9.81, 공중에서 안 부서짐)
   → 닿는 순간 칸마다 2~10조각(붕괴 하나에 400개 상한, 속도 = 충돌속도×0.25 + 위 1.5) + 먼지 고리(폭만큼 400ms 퍼짐, 1.5~2.5초 머묾) */
const CL=[],DUSTH={wood:'#9C8468',stone:'#A8A297',earth:'#7A6A55'};
function fallGroup(cells,warn){const n=cells.length,set=new Set(cells),info=[],cnt={};let sx=0,sy=0,sz=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9,y1=-1e9;
  for(const i of cells){const [x,y,z]=cIdx(i),m=CMATS[CMAT[i]]||'stone';info.push([x,y,z,m]);cnt[m]=(cnt[m]||0)+1;sx+=x;sy+=y;sz+=z;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const bot=info.filter(([x,y,z])=>y>0&&!set.has(ci(x,y-1,z))).map(([x,y,z])=>[x,y,z]);
  if(warn)for(const [x,y,z] of bot){const j=ci(x,y,z);if(CCHIP[j]<3){CCHIP[j]=3;stamp(x,y,z);}}
  const o=cellCenter(sx/n,sy/n,sz/n),g=n<=400?cellsGeo(cells,n<=60,o):null,m=g?new THREE.Mesh(g,vmat):null;if(m){m.position.copy(o);S.add(m);}
  const mat=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  CL.push({m,o,info,bot:bot.length?bot:info.map(([x,y,z])=>[x,y,z]),t:0,warn:warn?Math.min(.3,.15+.015*n):0,vy:0,dy:0,w:Math.max(x1-x0,z1-z0)+1,h:y1-y0+1,mat});}
function collapse(list){if(ro)return;const set=new Set(list),seen=new Set();let shk=0,cx=0,cy=0,cz=0;
  for(const s of list){if(seen.has(s))continue;const grp=[],Q=[s];seen.add(s);while(Q.length){const i=Q.pop();grp.push(i);const [x,y,z]=cIdx(i);
      for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){if(!inC(x+dx,y+dy,z+dz))continue;const j=ci(x+dx,y+dy,z+dz);if(set.has(j)&&!seen.has(j)){seen.add(j);Q.push(j);}}}
    fallGroup(grp,true);}
  for(const i of list){const [x,y,z]=cIdx(i),m=CMATS[CMAT[i]],sid=CSID[i];cx+=x;cy+=y;cz+=z;
    CMAT[i]=0;CHP[i]=0;CFL[i]=0;CSID[i]=0;CCHIP[i]=0;LOOSE.delete(i);CVOX.delete(i);restamp(x,y,z);if(onCell)onCell(i,1);for(const f of listeners.broken)f(x,y,z,m,sid,true);}
  if(shakeFn&&list.length){const n=list.length;shakeFn(Math.min(.6,.03*n),cellCenter(cx/n,cy/n,cz/n),4,40,'col');}
  navDirty=true;for(const f of listeners.collapse)f(list.length);}
function updCL(dt){for(let k=CL.length;k--;){const f=CL[k],m=f.m;f.t+=dt;
    if(f.t<f.warn){if(m)m.rotation.set(.007*Math.sin(f.t*125.7),0,.007*Math.cos(f.t*125.7+1));if(Math.random()<dt*5){const b=f.bot[(Math.random()*f.bot.length)|0],p=cellCenter(b[0],b[1],b[2]);p.y-=CS*.5;debris(p.add(new V3(rnd(-.2,.2),0,rnd(-.2,.2))),new V3(0,-.4,0),F*.5,hx(DUSTH[matCls(f.mat)===0?'wood':'stone']),.7,0,null,{k:1,dr:3,gr:1.4});}continue;}
    if(m)m.rotation.set(0,0,0);f.vy-=9.81*dt;f.dy+=f.vy*dt;let land=false,snap=0,yl=1e9;
    for(const [x,y,z] of f.bot){const yb=y*CS+f.dy;if(yb<=0){land=true;snap=Math.max(snap,-yb);continue;}const r=Math.floor((yb-.001)/CS);if(r>=0&&r<y&&cellSolid(x,r,z)&&yb<=(r+1)*CS){land=true;snap=Math.max(snap,(r+1)*CS-yb);}}
    if(f.dy<-60)land=true;
    if(!land){if(m)m.position.set(f.o.x,f.o.y+f.dy,f.o.z);continue;}
    f.dy+=snap;for(const [x,y] of f.bot)yl=Math.min(yl,y*CS+f.dy);
    const vi=Math.abs(f.vy),n=f.info.length,per=Math.max(2,Math.min(10,Math.floor(400/n)));
    for(const [x,y,z,mm] of f.info){const p=cellCenter(x,y,z);p.y+=f.dy;scatter(p,mm,null,{nC:Math.ceil(per*.3),nH:Math.floor(per*.6),nD:0,vs:.25*vi,up:1.5});for(const fn of landHooks)fn(p);}
    const c=new V3(f.o.x,Math.max(.12,yl+.12),f.o.z),R=Math.max(1,f.w*CS),N=Math.min(24,16+Math.floor(n/4)),dc=hx(DUSTH[matCls(f.mat)===0?'wood':matCls(f.mat)===3?'earth':'stone']);
    for(let q=0;q<N;q++){const a=q/N*6.283+rnd(-.12,.12),s=rnd(.25,.5),dx=Math.cos(a),dz=Math.sin(a);debris(new V3(c.x+dx*.3,c.y+s*.3,c.z+dz*.3),null,s,dc,rnd(1.9,2.9),0,null,{k:5,p1:new V3(c.x+dx*R*rnd(.8,1.05),c.y+s*.3+rnd(0,f.h*CS*.25),c.z+dz*R*rnd(.8,1.05)),dur:.4,sink:.3,end:.4});}
    if(shakeFn)shakeFn(.1,c,4,40,'colhit');if(m){S.remove(m);m.geometry.dispose();}CL.splice(k,1);}}
const matCol=m=>{const a=ALB[MI[m==='wood'?'plank':m==='core'?'stone':m]||MI.stone][1];return litUp(a);};
/* ---------- 파편 (refs_world 0.4·2: R6 Siege 인스턴스 재활용 · 서로 안 부딪힘 · Minecraft 64/100개 · Teardown 끌림·끈적임)
   g 9.81 · 재질별 반발(나무 .35 돌 .25 철 .45 흙 .1)·마찰 · 멈추면 그대로 있다가 마지막 250ms에 작아져 사라짐(알파 없음, 무광) · 상한 1500 (터치 600)
   k: 0 조각 · 1 먼지(끌림, 커졌다 작아짐) · 2 불꽃(속도 방향으로 늘어남, 색이 식음) · 3 가시(1×1×3) · 4 불혀(12fps 계단 색) · 5 날아가 박힘(p→p1) */
const DMAX=TOUCH?600:1500,dGeo=new THREE.BoxGeometry(1,1,1),deb=new THREE.InstancedMesh(dGeo,new THREE.MeshBasicMaterial(),DMAX);deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage);deb.setColorAt(0,new THREE.Color(1,1,1));deb.count=0;deb.frustumCulled=false;S.add(deb);
const DB=[],dm=new THREE.Matrix4(),dq=new THREE.Quaternion(),de=new THREE.Euler(),dsv=new V3(),dcol=new THREE.Color(),zA=new V3(0,0,1),tv=new V3();let fxMul=1;
const hx=h=>{const n=parseInt(h.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
const RAMP={spark:[[.3,hx('#FFC46B')],[.7,hx('#E8742A')],[1,hx('#7A3A1A')]],flame:[[.25,hx('#F6B44B')],[.6,hx('#E8742A')],[.9,hx('#B8441F')],[1,hx('#4A4642')]],ember:[[.5,hx('#E8742A')],[1,hx('#5A2A1A')]],smoke:[[.35,hx('#4A4642')],[.7,hx('#6E6963')],[1,hx('#9C968E')]]};
function debris(p,v,s,c,life,grav,emis,o){if(fxMul<=0)return;if(fxMul<1&&Math.random()>fxMul)return;if(DB.length>=DMAX)DB.shift();o=o||{};const sp=o.spin!=null?o.spin:9;
  const d={p:p.clone(),v,s,c,t:0,life:life||rnd(1.2,2.2),g:grav==null?9.81:grav,r:new V3(rnd(0,6),rnd(0,6),0),w:new V3(rnd(-sp,sp),rnd(-sp,sp),0),e:emis,k:o.k||0,b:o.b!=null?o.b:.3,f:o.f!=null?o.f:.5,ch:o.ch||null,dr:o.dr||0,gr:o.gr||1,ramp:o.ramp?RAMP[o.ramp]||o.ramp:null,ph:Math.random()*9,hit:0};
  if(d.k===5){d.p0=d.p.clone();d.p1=o.p1;d.dur=o.dur||.12;d.dl=o.dl||0;d.s0=o.s0!=null?o.s0:1;d.sink=o.sink||0;d.end=o.end||0;d.ease=o.ease||0;}DB.push(d);return d;}
function debrisCell(p,m,v,s){const a=ALB[MI[m==='wood'?'plank':m]||MI.stone][(Math.random()*3)|0];debris(p.clone().add(new V3(rnd(-.2,.2),rnd(-.2,.2),rnd(-.2,.2))),v,s,EMI[m]?a.map(x=>tm(x*EMI[m])):litUp(a));}
/* 재질 묶음: 0 나무 · 1 돌(마법 재료 포함) · 2 철 · 3 흙/모래 */
const matCls=m=>WOODY.has(m)?0:METAL.has(m)||m==='mirror'?2:(m==='dirt'||m==='grass'||m==='earth')?3:1;
const REST=[.35,.25,.45,.1],FRIC=[.6,.7,.4,.9],DUSTC=[hx('#9C8468'),hx('#A8A297'),hx('#A8A297'),hx('#7A6A55')],SPLINT=hx('#D9B27C'),TONES=new Map();
function matTones(m){let T=TONES.get(m);if(T)return T;const k=MI[m==='wood'?'plank':m==='core'?'stone':m],a=ALB[k==null?MI.stone:k];T=[0,1,2,3].map(t=>EMI[m]?a[t].map(x=>tm(x*EMI[m])):litUp(a[t]));TONES.set(m,T);return T;}
/* 칸 부서짐 흩어짐 (refs_world 2): 그 칸 복셀 자리에서 바로 — 덩어리 6(2복셀, 속도 ×0.6, 회전 2~6) + 칩 12~16(1복셀, 회전 4~12) + 먼지 6(0.5복셀, 끌림 3, 위로 0.3m/s)
   속도 = 맞은 방향 × 1.5~3.5 + 위 1~2.5 + 35° 원뿔 · 색 = 재질 기본 50 / 밝음 30 / 어두움 20, 나무는 속살 #D9B27C 25% · 덩어리 첫 착지마다 먼지 1 */
function scatter(p,m,dir,o){o=o||{};const T=matTones(m),cl=matCls(m),k=(o.k||1)*(TOUCH?.6:1),wd=cl===0,sp=o.sp||1;
  const nC=Math.round((o.nC!=null?o.nC:6)*k),nH=Math.round((o.nH!=null?o.nH:14)*k),nD=Math.round((o.nD!=null?o.nD:6)*k);
  for(let q=0;q<nC+nH;q++){const ch=q<nC,s=(ch?2:1)*F*rnd(.85,1.1),pp=new V3(p.x+rnd(-.2,.2),p.y+rnd(-.2,.2),p.z+rnd(-.2,.2));let v;
    if(o.vs!=null){const a=Math.random()*6.283,h=o.vs*rnd(.6,1.25);v=new V3(Math.cos(a)*h,o.up*rnd(.7,1.3),Math.sin(a)*h);}
    else{const s2=rnd(1.5,3.5)*sp;if(dir)v=new V3(dir.x*s2,dir.y*s2,dir.z*s2);else{const a=Math.random()*6.283;v=new V3(Math.cos(a)*s2,0,Math.sin(a)*s2);}v.y+=rnd(1,2.5)*sp;const L=v.length()*.36;v.x+=rnd(-L,L);v.y+=rnd(-L,L)*.5;v.z+=rnd(-L,L);}
    if(ch)v.multiplyScalar(.6);const r=Math.random(),col=wd&&r<.25?SPLINT:r<.5?T[1+((Math.random()*2)|0)]:r<.8?T[3]:T[0];
    debris(pp,v,s,col,rnd(2.1,3.6),9.81,null,{b:REST[cl],f:FRIC[cl],ch:ch?DUSTC[cl]:null,spin:ch?rnd(2,6):rnd(4,12),k:wd&&!ch&&r<.25?3:0});}
  for(let q=0;q<nD;q++)debris(new V3(p.x+rnd(-.2,.2),p.y+rnd(-.2,.2),p.z+rnd(-.2,.2)),new V3(rnd(-.5,.5),.3,rnd(-.5,.5)),F*.5,DUSTC[cl],rnd(.6,.9),0,null,{k:1,dr:3,gr:1.6});}
/* 벽 맞는 자리 재질별 (refs_world 5: Teardown 경도 · BF6 재질별 이미터 · 불꽃 시험 색 · R6): 나무 가시 · 돌 칩+먼지 · 철 불꽃(무광, 갈래 없음) · 흙 흙튐. 무거운 타격 ×3개 ×1.5속도 */
function matImpact(p,d,face,m,heavy){const cl=matCls(m),T=matTones(m),hk=heavy?3:1,hs=heavy?1.5:1,n=face!=null&&FACEN[face]?FACEN[face]:null;const rf=d?d.clone():new V3(0,1,0);if(n){const k=2*(rf.x*n[0]+rf.y*n[1]+rf.z*n[2]);rf.x-=k*n[0];rf.y-=k*n[1];rf.z-=k*n[2];}else rf.negate();rf.normalize();
  const cone=(a,s)=>{const v=rf.clone().add(new V3(rnd(-a,a),rnd(-a,a),rnd(-a,a))).normalize().multiplyScalar(s*hs);return v;};
  if(cl===0){for(let q=0;q<Math.round(rnd(4,8)*hk);q++)debris(p,cone(.7,rnd(3,6)),F*.6,Math.random()<.6?SPLINT:T[2],rnd(.8,1.2),9.81,null,{k:3,b:.35,f:.6,spin:rnd(8,15)});for(let q=0;q<2*hk;q++)debris(p,new V3(rnd(-.4,.4),.3,rnd(-.4,.4)),F*.5,DUSTC[0],rnd(.5,.8),0,null,{k:1,dr:3,gr:1.6});}
  else if(cl===2){for(let q=0;q<Math.round(rnd(6,12)*hk);q++)debris(p,cone(.9,rnd(6,12)),.02,RAMP.spark[0][1],rnd(.15,.3),9.81,null,{k:2,b:.4,ramp:'spark'});}
  else if(cl===3){for(let q=0;q<Math.round(rnd(6,10)*hk);q++)debris(p,cone(.6,rnd(2,3)).add(new V3(0,1.2,0)),F*rnd(.6,1),Math.random()<.5?DUSTC[3]:hx('#C2B08A'),rnd(.6,1),9.81,null,{b:.1,f:.9});}
  else{for(let q=0;q<Math.round(rnd(3,6)*hk);q++)debris(p,cone(.8,rnd(2,4)),F,Math.random()<.5?T[1]:T[3],rnd(.6,1),9.81,null,{b:.25,f:.7});for(let q=0;q<Math.round(rnd(6,10)*hk);q++)debris(p,cone(1,rnd(1,2.5)),.04,DUSTC[1],rnd(.5,.8),0,null,{k:1,dr:3,gr:2});}}
/* 폭발 안쪽(반경의 절반) 파편은 증발 (R6 규칙) */
function vaporize(p,r){const r2=r*r;for(let i=DB.length;i--;)if(DB[i].k!==5&&DB[i].p.distanceToSquared(p)<r2)DB.splice(i,1);}
function updDebris(dt){pxBuilt=0;let n=0;
  for(let i=DB.length;i--;){const d=DB[i];d.t+=dt;if(d.t>d.life){DB.splice(i,1);continue;}const k=d.k;
    if(k===5){const u=d.t<d.dl?0:Math.min(1,(d.t-d.dl)/d.dur),e=d.ease?u*u*u:1-Math.pow(1-u,3);d.p.lerpVectors(d.p0,d.p1,e);if(u>=1&&d.sink)d.p1.y-=d.sink*dt;continue;}
    if(!d.v)continue;
    if(k===1||k===4){d.p.addScaledVector(d.v,dt);const q=Math.max(0,1-d.dr*dt);d.v.x*=q;d.v.z*=q;if(k===4)d.v.y*=Math.max(0,1-.8*dt);continue;}
    d.v.y-=d.g*dt;if(d.dr){const q=Math.max(0,1-d.dr*dt);d.v.x*=q;d.v.z*=q;}d.p.addScaledVector(d.v,dt);d.r.x+=d.w.x*dt;d.r.y+=d.w.y*dt;
    if(d.g>0){const gx=Math.floor(d.p.x/F)+OX,gy=Math.floor((d.p.y-d.s/2)/F),gz=Math.floor(d.p.z/F)+OZ;if(d.p.y-d.s/2<0||solid(gx,gy,gz)){if(d.v.y<0){d.p.y=Math.max(d.p.y,d.s/2);if(gy>=0&&solid(gx,gy,gz))d.p.y=(gy+1)*F+d.s/2;
          if(!d.hit&&d.ch)debris(d.p,new V3(rnd(-.3,.3),.3,rnd(-.3,.3)),F*.5,d.ch,rnd(.6,.9),0,null,{k:1,dr:3,gr:1.6});d.hit++;
          if(k===2&&d.hit>1){d.life=Math.min(d.life,d.t+.03);}d.v.y*=-d.b;d.v.x*=1-d.f;d.v.z*=1-d.f;d.w.multiplyScalar(.4);if(Math.abs(d.v.y)<.4)d.v=null;}else{d.v.x*=-d.b;d.v.z*=-d.b;}}}}
  for(const d of DB){const k=d.k,u=d.t/d.life;let s=d.s,sz=1;
    if(k===1)s*=u<.6?1+(d.gr-1)*u/.6:d.gr*(1-(u-.6)/.4);
    else if(k===4){const q=Math.floor(d.t*12)/12/d.life;s*=(q<.3?1+q:1.3*Math.max(0,1-(q-.3)/.7))*(1+.15*Math.sin(Math.floor(d.t*10)*2.3+d.ph));}
    else if(k===5){if(d.t<d.dl){s=0;}else{const e=Math.min(1,(d.t-d.dl)/d.dur);s*=d.s0+(1-d.s0)*e;if(d.end&&d.life-d.t<d.end){const w=1-(d.life-d.t)/d.end;s*=1-w*w;}}}
    else{const rem=d.life-d.t;if(rem<.25){const w=1-rem/.25;s*=1-w*w;}}
    if(k===2&&d.v){const L=d.v.length();dq.setFromUnitVectors(zA,tv.copy(d.v).divideScalar(L||1));sz=Math.max(1,L/60/d.s);}else{de.set(d.r.x,d.r.y,0);dq.setFromEuler(de);if(k===3)sz=3;}
    dsv.set(s,s,s*sz);dm.compose(d.p,dq,dsv);deb.setMatrixAt(n,dm);
    let c=d.c;if(d.ramp){const q=k===4?Math.floor(d.t*12)/12/d.life:u;for(const st of d.ramp){c=st[1];if(q<st[0])break;}}
    dcol.setRGB(c[0],c[1],c[2]);deb.setColorAt(n,dcol);n++;}
  deb.count=n;deb.instanceMatrix.needsUpdate=true;if(deb.instanceColor)deb.instanceColor.needsUpdate=true;
  updCL(dt);updPX(dt);updRepair(dt);updLoose(dt);if(window.WFX)WFX.tick(dt);}
const landHooks=[];
/* ---------- 칸 대역 메시 (refs_world 1·17·18): wob 맞은 흔들림(겹쳐 그림) · sq 단계 찌그러짐 · pop 놓기 · unpop 철거 · pulse 수리 끝 ---------- */
const PX=[],pxO=new THREE.MeshBasicMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});let pxBuilt=0;
const W_OM=2*Math.PI*8,W_ZE=.35,W_OD=W_OM*Math.sqrt(1-W_ZE*W_ZE),eob=u=>{const c=1.70158;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);};
function proxy(i,kind,o){o=o||{};if(kind==='wob'){for(const q of PX)if(q.i===i&&(q.kind==='wob'||q.kind==='sq'||q.kind==='pop')){if(q.kind==='wob'){q.t=-(o.dl||0);q.a=o.a;q.dir.copy(o.dir);}return q;}if(pxBuilt>=4)return null;}
  if(PX.length>=48)return null;const cells=o.cells||[i],c=new V3();for(const j of cells){const [x,y,z]=cIdx(j);c.add(cellCenter(x,y,z));}c.divideScalar(cells.length);
  const g=cellsGeo(cells,o.sh!==false,c);if(!g)return null;pxBuilt++;const m=new THREE.Mesh(g,kind==='wob'||kind==='pulse'?pxO:vmat);m.position.copy(c);S.add(m);
  const p=Object.assign({i,kind,m,c,cells,t:-(o.dl||0),dur:{wob:.25,sq:.15,pop:.27,unpop:.18,pulse:.12}[kind]||.2,a:.02,dir:new V3(0,-1,0)},o);p.m=m;p.c=c;p.cells=cells;p.t=-(o.dl||0);p.dir=p.dir.clone();
  if(p.hide)for(const j of cells){HIDE.add(j);const [x,y,z]=cIdx(j);markCell(x,y,z);}if(kind==='pop'&&p.t<0)m.visible=false;PX.push(p);return p;}
function updPX(dt){for(let k=PX.length;k--;){const p=PX[k],m=p.m;
    if(p.wait){let busy=false;for(const j of p.cells){const [x,y,z]=cIdx(j);if(dirty.has(chunkOfVox(x*SUB+3,y*SUB+3,z*SUB+3)))busy=true;}if(!busy||(p.wt+=dt)>.5){S.remove(m);m.geometry.dispose();PX.splice(k,1);}continue;}
    p.t+=dt;const t=p.t;if(t<0)continue;m.visible=true;m.position.copy(p.c);m.scale.set(1,1,1);m.rotation.set(0,0,0);
    if(p.kind==='wob'){const x=p.a*Math.exp(-W_ZE*W_OM*t)*Math.cos(W_OD*t);m.position.addScaledVector(p.dir,x);}
    else if(p.kind==='sq'){const ax=Math.abs(p.dir.x)>Math.abs(p.dir.y)&&Math.abs(p.dir.x)>Math.abs(p.dir.z)?'x':Math.abs(p.dir.y)>Math.abs(p.dir.z)?'y':'z',s=t<.06?1-.03*t/.06:.97+.03*eob(Math.min(1,(t-.06)/.09));m.scale[ax]=s;}
    else if(p.kind==='pop'){const h=CS*(p.rows||1);if(t<.09){const u=t/.09;m.position.y+=.15*(1-u*u);}else{if(!p.dusted){p.dusted=1;for(const j of p.cells){const [x,y,z]=cIdx(j);const b=cellCenter(x,y,z);b.y-=CS*.45;for(let q=0;q<(p.cells.length>8?1:6);q++){const a=Math.random()*6.283;debris(b.clone().add(new V3(Math.cos(a)*.22,0,Math.sin(a)*.22)),new V3(Math.cos(a),.15,Math.sin(a)),F*.5,DUSTC[matCls(CMATS[CMAT[j]])],rnd(.5,.8),0,null,{k:1,dr:3,gr:1.6});}}}
        let sx=1,sy=1;if(t<.15){const u=(t-.09)/.06;sx=1+.06*u;sy=1-.1*u;}else{const u=eob(Math.min(1,(t-.15)/.12));sx=1.06-.06*u;sy=.9+.1*u;}m.scale.set(sx,sy,sx);m.position.y-=(1-sy)*h/2;}}
    else if(p.kind==='unpop'){if(t<.06){const u=t/.06;m.scale.set(1+.06*u,1-.1*u,1+.06*u);}else{const u=Math.min(1,(t-.06)/.12),e=u*u*(2.70158*u-1.70158),s=Math.max(0,1-e);m.scale.set(1.06*s,.9*s,1.06*s);m.position.y+=.15*Math.min(1,u*1.4);}}
    else if(p.kind==='pulse'){m.scale.setScalar(1+.03*Math.sin(Math.PI*Math.min(1,t/.12)));}
    if(t>=p.dur){if(p.end)p.end();if(p.hide){for(const j of p.cells){HIDE.delete(j);const [x,y,z]=cIdx(j);markCell(x,y,z);}p.wait=true;p.wt=0;m.position.copy(p.c);m.scale.set(1,1,1);}else{S.remove(m);m.geometry.dispose();PX.splice(k,1);}}}}
/* 놓기 팝 (refs_world 17: Valheim 유령 · Fortnite 짓기 · Townscaper): +0.15m에서 90ms 떨어짐 → 60ms 찌그러짐(1.06,0.9) → 120ms 되튐. 줄마다 40ms 늦게(아래부터) */
function pop(cells){const rows=new Map();for(const [x,y,z] of cells){if(!inC(x,y,z)||!CMAT[ci(x,y,z)])continue;if(!rows.has(y))rows.set(y,[]);rows.get(y).push(ci(x,y,z));}
  const ys=[...rows.keys()].sort((a,b)=>a-b),sh=cells.length<=12;ys.forEach((y,k)=>{const r=rows.get(y);proxy(r[0],'pop',{cells:r,hide:true,dl:k*.04,sh});});}
/* 철거: 60ms 찌그러짐 → 위로 0.15m 뜨며 120ms에 작아짐 → 반만 흩어짐 (조각은 플레이어 쪽으로) */
function removeCell(x,y,z,dir){const i=ci(x,y,z);if(!CMAT[i])return;const m=CMATS[CMAT[i]],p=cellCenter(x,y,z);proxy(i,'unpop',{sh:false,end:()=>scatter(p,m,dir,{k:.5,sp:.7})});breakCell(x,y,z,false);}
/* S4 헐거운 칸: 0.6~1초마다 먼지 한 알 떨어짐 + 가까우면 가끔 미세 흔들림 */
function updLoose(dt){if(!LOOSE.size)return;let n=0;for(const i of LOOSE){if(!CMAT[i]||CCHIP[i]<4){LOOSE.delete(i);continue;}if(++n>80)break;
    if(Math.random()<dt/.8){const [x,y,z]=cIdx(i),p=cellCenter(x,y,z);p.y-=CS*.5;debris(p.add(new V3(rnd(-.2,.2),0,rnd(-.2,.2))),new V3(0,-.2,0),F*.5,DUSTC[matCls(CMATS[CMAT[i]])],1.2,9.81,null,{b:.1,f:.9});
      if(Math.random()<.5&&p.distanceToSquared(cam.position)<225)proxy(i,'wob',{dir:new V3(rnd(-1,1),0,rnd(-1,1)).normalize(),a:.01});}}}
/* ---------- 빛 번짐 스프라이트 ---------- */
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.25,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
const glow=(p,col,s,parent)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:new THREE.Color(col),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));sp.position.copy(p);sp.scale.setScalar(s);(parent||S).add(sp);return sp;};
/* ---------- 바깥 땅 · 길 · 나무 · 하늘 ---------- */
const ROADS=[[0,1],[1,0],[-1,0]];// 남(+z) → 동(+x) → 서(−x) 순서로 열림 (기획서: 1·2·3방향)
const roadOff=s=>Math.sin(s*.07)*2.2*clamp((s-15)/10,0,1);
function onRoad(x,z,pad){for(const [dx,dz] of ROADS){const s=x*dx+z*dz,o=-x*dz+z*dx;if(s>13&&Math.abs(o-roadOff(s))<1.3+(pad||0))return true;}return false;}
/* 바깥 땅·나무·하늘은 env.js */
/* ---------- 흐름장 길찾기: 코어까지 비용, 벽은 HP만큼 비싸게 → 막히면 가장 약한 벽을 부숨 (기획서 10장) ---------- */
// NAV는 Float64: Float32면 저장 때 반올림돼 "더 짧음" 비교가 계속 참 → 같은 칸을 끝없이 다시 넣어 멈춤
const NN=160,NOFF=(NN-NX)/2,NAV=new Float64Array(NN*NN),NBL=new Float32Array(NN*NN);// NBL: 0 = 지나감, >0 = 막힘(부수는 비용)
const navIdx=(i,j)=>j*NN+i,worldToNav=(x,z)=>[Math.floor(x/CS+NN/2),Math.floor(z/CS+NN/2)],navCenter=(i,j,o)=>(o||new V3()).set((i-NN/2+.5)*CS,0,(j-NN/2+.5)*CS);
let navT=0,coreCells=[];
// 적 키(2m = 4칸) 안에 한 칸이라도 남아 있으면 막힘: 위부터 아래까지 다 부숴야 지나감
function colInfo(x,z){let hp=0;for(let y=0;y<4;y++){const i=ci(x,y,z);if(CMAT[i]&&blocksNav(i))hp+=CHP[i];}return hp;}
function rebuildNav(){NBL.fill(0);for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const i=ci(x,0,z);if(CMATS[CMAT[i]]==='core'){NBL[navIdx(x+NOFF,z+NOFF)]=-1;continue;}const hp=colInfo(x,z);if(hp>0)NBL[navIdx(x+NOFF,z+NOFF)]=hp;}
  // 폭 1칸(0.5m) 틈은 적 몸보다 좁음 → 막힘 취급 (부술 칸은 옆 벽: game.js thinkE). 2칸(1m) 이상 뚫려야 통과
  const gap=[];for(let j=1;j<NN-1;j++)for(let i=1;i<NN-1;i++){const k=navIdx(i,j);if(NBL[k])continue;const a=NBL[k-1],b=NBL[k+1],c=NBL[k-NN],d=NBL[k+NN];
    if(a>0&&b>0)gap.push(k,Math.min(a,b));else if(c>0&&d>0)gap.push(k,Math.min(c,d));}
  for(let g=0;g<gap.length;g+=2)NBL[gap[g]]=gap[g+1];
  NAV.fill(1e9);const H=[];const push=(d,k)=>{H.push([d,k]);let i=H.length-1;while(i>0){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p;}};
  const pop=()=>{const top=H[0],last=H.pop();if(H.length){H[0]=last;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<H.length&&H[l][0]<H[m][0])m=l;if(r<H.length&&H[r][0]<H[m][0])m=r;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m;}}return top;};
  for(let k=0;k<NN*NN;k++)if(NBL[k]<0){NAV[k]=0;push(0,k);}
  while(H.length){const [d,k]=pop();if(d>NAV[k])continue;const i=k%NN,j=(k/NN)|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=NN||b>=NN)continue;const n=navIdx(a,b);if(NBL[n]<0)continue;
      if(di&&dj&&(NBL[navIdx(i+di,j)]>0||NBL[navIdx(i,j+dj)]>0))continue;const bl=NBL[n],c=(di&&dj?1.414:1)+(bl>0?8+bl/12:0),nd=d+c;if(nd<NAV[n]){NAV[n]=nd;push(nd,n);}}}
  navDirty=false;}
/* 한 걸음: 지금 칸에서 더 낮은 이웃 칸 방향. 그 칸이 막혀 있으면 부술 칸을 알려줌 */
function navStep(p){const [i,j]=worldToNav(p.x,p.z);if(i<1||j<1||i>=NN-1||j>=NN-1){const d=new V3(-p.x,0,-p.z).normalize();return {dir:d,block:null};}
  let best=NAV[navIdx(i,j)],bi=0,bj=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const n=navIdx(i+di,j+dj);if(di&&dj&&(NBL[navIdx(i+di,j)]>0||NBL[navIdx(i,j+dj)]>0))continue;if(NAV[n]<best){best=NAV[n];bi=di;bj=dj;}}
  if(!bi&&!bj){if(NBL[navIdx(i,j)]<0)return {dir:new V3(),block:null,core:true};return {dir:new V3(-p.x,0,-p.z).normalize(),block:null};}
  const n=navIdx(i+bi,j+bj);if(NBL[n]<0)return {dir:new V3(bi,0,bj).normalize(),block:null,core:true};
  if(NBL[n]>0){const x=i+bi-NOFF,z=j+bj-NOFF;return {dir:new V3(bi,0,bj).normalize(),block:[x,z]};}
  const c=navCenter(i+bi,j+bj);return {dir:c.sub(p).setY(0).normalize(),block:null};}
/* 기둥 맨 위 칸 높이 (사다리 · 공성탑) */
function colTop(x,z){for(let y=NY-1;y>=0;y--)if(CMAT[ci(x,y,z)])return y+1;return 0;}
/* ---------- 광선 (복셀 DDA) ---------- */
function rayGrid(o,d,max){let px=o.x/F+OX,py=o.y/F,pz=o.z/F+OZ,x=Math.floor(px),y=Math.floor(py),z=Math.floor(pz);const sx=Math.sign(d.x),sy=Math.sign(d.y),sz=Math.sign(d.z);
  let tx=d.x?((sx>0?x+1-px:px-x)/Math.abs(d.x)):1e9,ty=d.y?((sy>0?y+1-py:py-y)/Math.abs(d.y)):1e9,tz=d.z?((sz>0?z+1-pz:pz-z)/Math.abs(d.z)):1e9;const ddx=d.x?1/Math.abs(d.x):1e9,ddy=d.y?1/Math.abs(d.y):1e9,ddz=d.z?1/Math.abs(d.z):1e9;let t=0,face=-1;
  for(let i=0;i<3000&&t*F<max;i++){if(y<0)return {t:t*F,x,y,z,cx:Math.floor(x/SUB),cy:-1,cz:Math.floor(z/SUB),ground:true,face:2};if(inG(x,y,z)&&VOX[I(x,y,z)])return {t:t*F,x,y,z,cx:Math.floor(x/SUB),cy:Math.floor(y/SUB),cz:Math.floor(z/SUB),face};
    if(tx<ty&&tx<tz){t=tx;x+=sx;tx+=ddx;face=sx>0?1:0;}else if(ty<tz){t=ty;y+=sy;ty+=ddy;face=sy>0?3:2;}else{t=tz;z+=sz;tz+=ddz;face=sz>0?5:4;}}return null;}
const FACEN=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
/* ---------- 해상도 · 화질 ---------- */
const DPR=Math.min(devicePixelRatio||1,2),QS=[['높음',Math.min(DPR,1.5)],['보통',Math.min(DPR,1)*.8],['낮음',.55],['도트 40%',.4]];let qMode='auto',qLv=TOUCH?1:0;
function applyQ(){R.setPixelRatio(QS[qLv][1]);R.setSize(innerWidth,innerHeight,false);cam.aspect=vmCam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();vmCam.updateProjectionMatrix();}
addEventListener('resize',applyQ);applyQ();
/* ---------- 코어 · 등불 ---------- */
const CORE={x0:26,x1:30,z0:26,z1:30,h:5};
function placeCore(){for(let y=0;y<CORE.h;y++)for(let z=CORE.z0;z<CORE.z1;z++)for(let x=CORE.x0;x<CORE.x1;x++){const i=ci(x,y,z);CMAT[i]=CMI.core;CHP[i]=CMAX[i]=9999;}
  for(let y=0;y<CORE.h+1;y++)for(let z=CORE.z0-1;z<=CORE.z1;z++)for(let x=CORE.x0-1;x<=CORE.x1;x++)if(inC(x,y,z))stamp(x,y,z);}
LAMPS.push({p:[OX,SUB*3.2,OZ],c:[.5,1.1,1.6],r:60});
function bakeAll(){const t0=performance.now();for(let k=0;k<CHM.length;k++)buildChunk(k);dirty.clear();return Math.round(performance.now()-t0);}
function clearAll(){CMAT.fill(0);CHP.fill(0);CMAX.fill(0);CFL.fill(0);CDIR.fill(0);CSID.fill(0);CCHIP.fill(0);VOX.fill(0);CVOX.clear();navDirty=true;}
return {get ro(){return ro;},set ro(v){ro=v;},get onCell(){return onCell;},set onCell(f){onCell=f;},netSet,chipLevel,
 V3,clamp,lerp,rnd,hb,TOUCH,HS,R,S,cam,VS_,vmCam,vmat,PAL,MI,ALB,EMI,tm,litUp,amb,L,CS,SUB,F,NX,NY,NZ,GX,GY,GZ,OX,OZ,VOX,I,inG,raw,solid,ci,inC,
 CMATS,CMI,CMAT,CHP,CVOX,NC,exposed,CMAX,CFL,CDIR,CSID,CSUP,FL,SMAX,cellSolid,toCell,cellCenter,setCell,stamp,restamp,hurtCell,breakCell,repairCell,recomputeSupport,canSupport,collapse,
 debris,debrisCell,updDebris,glow,glowT,glowTex:glowT,HIDE,CCHIP,voxMat:(x,y,z)=>{const v=raw(x,y,z);return v?MATS[(v-1)>>2]:'stone';},cellsGeo,proxy,pop,removeCell,scatter,matImpact,vaporize,matTones,matCls,hx,RAMP,DUSTC,LOOSE,CL,RP,markCell,set shakeFn(f){shakeFn=f;},flush,dirty,bakeAll,clearAll,placeCore,CORE,LAMPS,ROADS,roadOff,onRoad,rayGrid,FACEN,listeners,landHooks,
 get navDirty(){return navDirty;},set navDirty(v){navDirty=v;},get supDirty(){return supDirty;},set supDirty(v){supDirty=v;},rebuildNav,navStep,NAV,NBL,NN,NOFF,navIdx,worldToNav,colTop,matCol,
 QS,applyQ,sunRay,get qLv(){return qLv;},set qLv(v){qLv=v;applyQ();},get qMode(){return qMode;},set qMode(v){qMode=v;},set fxMul(v){fxMul=v;},get fxMul(){return fxMul;},emitFaces,mkGeo};})();
