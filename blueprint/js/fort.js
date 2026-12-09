/* 기지 도면 → 게임 요새 (A안). base3d.js(GB.paintFort)로 칠한 복셀을 알파 해상도(칸 0.5m = 6×6×6 복셀)로 옮겨
   칸마다 216복셀 틀(W.CVOX)로 넣는다. 벽 띠·탑 = 고체 칸(충돌·총안 사격·파괴·붕괴·빛 굽기 그대로), 시설·장식 = 장식 칸(틀만, 적은 통과).
   방어시설은 가상 포탑(FORT.tick), 편의시설은 근처에서 E. 수치는 시안(base_bp/index.html)의 가정 값을 기존 포탑(대포 30 DPS) 수준으로 맞춘 추정. */
window.FORT=(function(){'use strict';
if(!window.GB||!GB.paintFort||!window.GV||!GV.ALB)return null;
const {V3,CS,SUB,F,NX,NY,NZ,OX,OZ,CVOX,CMAT,CHP,CMAX,CFL,CMI,CMATS,FL,ci,inC}=W,TAU=Math.PI*2,HS=location.hash;
const K=[0,3,2,2,2,1];// 칠 칸 = K × 복셀(1/12m): 1단계 0.25m · 2~4단계 0.17m · 5단계 0.083m
/* ---------- 팔레트: GV 재료 → W.MI/W.ALB (복셀값 = 재료×4+톤+1 이 255를 넘지 않게 63칸까지) ---------- */
const REUSE=new Set('stone mortar wood plank iron dirt grass leaf bark'.split(' ')),FOLD={rubber:'blk',polyb:'blk',leather:'bark',snow:'lime',water:'glass',tOrange:'acc4',graphite:'gun',fde:'dirt',dark:'iron',slate:'gun'};// graphite·fde·dark·slate: 색 차이 6~8로 거의 같음 → 새 재료 6종이 들어와도 63칸 안에
const CATM={W:'wood',S:'stone',I:'iron',M:'stone'},AI=[],CAT=[];
function aIdx(gi){let a=AI[gi];if(a!=null)return a;const n0=GV.MATS[gi-1],n=FOLD[n0]||n0;
  if(REUSE.has(n))a=W.MI[n];else{const key='g_'+n;a=W.MI[key];if(a==null){if(W.ALB.length>=63){console.log('ERR 팔레트 63칸 초과: '+n);a=W.MI.stone;}else{a=W.ALB.length;W.MI[key]=a;W.ALB.push(GV.ALB[GV.MATS.indexOf(n)+1]);}}}
  if(!CAT[a])CAT[a]=CATM[GB.MATC[n]||GB.MATC[n0]||'S'];return AI[gi]=a;}
/* ---------- 칠하기 → 칸 틀 + 칸 분류 (lv·계열·꾸미기 키로 캐시) ---------- */
const brOf=(lv,br)=>lv<2?'gun':br==='magic'?'magic':'gun',keyOf=(lv,br,cus)=>lv+brOf(lv,br)+(cus?JSON.stringify(cus):'');
const cache=new Map(),EMPTY=new Uint8Array(216);
const isCore=(x,y,z)=>x>=W.CORE.x0&&x<W.CORE.x1&&z>=W.CORE.z0&&z<W.CORE.z1&&y<W.CORE.h;
const cx2w=x=>(x-NX/2+.5)*CS,w2c=v=>Math.floor(v/CS+NX/2);
function geom(Lo){const n=Lo.n,nrm=[];for(let s=0;s<n;s++){const f=Lo.th0-(s+.5)*TAU/n;nrm.push([Math.cos(f),Math.sin(f)]);}
  const side=(x,z)=>{let b=-1e9,bs=0;for(let s=0;s<n;s++){const d=x*nrm[s][0]+z*nrm[s][1];if(d>b){b=d;bs=s;}}return [b-Lo.A,bs];};
  const loc=(k,x,z)=>{const [x0,z0]=Lo.V[k],[x1,z1]=Lo.V[(k+1)%n],a=Math.atan2(z1-z0,x1-x0),co=Math.cos(a),si=Math.sin(a);return [x0+x*co-z*si,z0+x*si+z*co];};
  return {nrm,side,loc};}
function paint(lv,br,cus){br=brOf(lv,br);const key=keyOf(lv,br,cus);let R=cache.get(key);if(R)return R;
  const t0=performance.now(),k=K[lv],{P,Lo}=GB.paintFort(lv,br,cus||null,k*F),t1=performance.now(),M=P.M,tp=new Map(),GX=W.GX,GY=W.GY,GZ=W.GZ;
  const g=(x,y,z)=>{const v=M.get((x+512)+(y+512)*1024+(z+512)*1048576);return v?v&255:0;};
  for(const [kk,v] of M){const py=Math.floor(kk/1024)%1024-512;if(py<0)continue;// 바닥 아래(안뜰 바닥 두 칸)는 버림
    const px=kk%1024-512,pz=Math.floor(kk/1048576)-512,m=v&255,f=(v>>8)&7,sh=(v>>11)&15;
    let tn=1;if(f)tn=f-1;else if(lv>=2){const up=g(px,py+1,pz)!==m;if(lv===2)tn=up?2:1;else{tn=up?2:(g(px,py-1,pz)!==m?0:1);if(up&&(g(px+1,py,pz)!==m||g(px-1,py,pz)!==m||g(px,py,pz+1)!==m||g(px,py,pz-1)!==m))tn=3;}}// GV.mesh 의 톤 규칙
    if(sh&&sh<=6)tn=Math.max(0,tn-1);else if(sh>=10)tn=Math.min(3,tn+1);// 명암(S8)은 톤 한 칸으로 접음
    const val=aIdx(m)*4+tn+1;
    for(let a=0;a<k;a++){const gy=py*k+a;if(gy>=GY)continue;const cy=(gy/SUB)|0;
      for(let b=0;b<k;b++){const gz=pz*k+b+OZ;if(gz<0||gz>=GZ)continue;const cz=(gz/SUB)|0;
        for(let c=0;c<k;c++){const gx=px*k+c+OX;if(gx<0||gx>=GX)continue;const cx=(gx/SUB)|0,i=(cy*NZ+cz)*NX+cx;let arr=tp.get(i);if(!arr){arr=new Uint8Array(216);tp.set(i,arr);}
          arr[((gy-cy*SUB)*SUB+(gz-cz*SUB))*SUB+(gx-cx*SUB)]=val;}}}}
  const t2=performance.now(),{side}=geom(Lo),A=Lo.A,GW=br==='gun'&&lv===5?1.25:1.1;
  // 문 칸: 0번 변(+z) 가운데 · 문짝이 있는 줄 하나 · 문 높이까지 (base3d gate/mgate 의 top 과 같은 식)
  const top=dx=>br==='magic'&&lv>=3?1.7+(GW-Math.abs(dx))*1.05+.25*Math.sqrt(Math.max(0,1-(dx/GW)**2)):br==='magic'||lv<=2?2.6:lv===5?2.8:3.0;
  const zr=Math.floor(A/CS+NZ/2+1e-6),doorSet=new Set();
  for(let x=0;x<NX;x++){const wx=cx2w(x);if(Math.abs(wx)>=GW)continue;for(let y=0;(y+.5)*CS<top(wx);y++)doorSet.add(ci(x,y,zr));}
  // 벽이 여러 겹이면 문 줄 앞뒤의 벽 칸도 문으로 (안 그러면 열어도 안쪽 벽이 막음)
  for(let z=0;z<NZ;z++){if(z===zr)continue;const wz=cx2w(z);if(wz<A-1.3||wz>A+1.5)continue;
    for(let x=0;x<NX;x++){const wx=cx2w(x);if(Math.abs(wx)>=GW)continue;for(let y=0;(y+.5)*CS<top(wx);y++){const i=ci(x,y,z),arr=tp.get(i);if(arr&&arr.reduce((n,v)=>n+(v?1:0),0)>=8)doorSet.add(i);}}}
  // 층 올리기 (꾸미기 cus.fl = 1~3층)
  const FLN=Math.max(1,Math.min(3,(cus&&cus.fl)|0||1)),xs=new Set();if(FLN>1)stack(tp,doorSet,Lo,FLN,lv,br,side,xs);
  const best=arr=>{const cm={wood:0,stone:0,iron:0};let n=0;if(arr)for(let q=0;q<216;q++){const v=arr[q];if(v){n++;cm[CAT[(v-1)>>2]]++;}}return [n,cm.iron>cm.stone&&cm.iron>cm.wood?'iron':cm.wood>cm.stone?'wood':'stone'];};
  const solid=[],deco=[],door=[],core=[],T=new Map();
  for(const [i,arr] of tp){const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));if(isCore(x,y,z)||doorSet.has(i))continue;
    const wx=cx2w(x),wz=cx2w(z),[d,s]=side(wx,wz),[n,m]=best(arr);
    // 성문 통로(문 앞뒤)의 장식은 지움: 플레이어가 드나들 수 있게 (4단계 차단봉 등)
    if(Math.abs(wx)<GW-.1&&wz>A-2&&wz<A+3&&y*CS<2.2&&!(d>=-.8&&d<=1&&n>=(y<2?8:30)))continue;
    const tw=Lo.V.some(([vx,vz])=>Math.hypot(wx-vx,wz-vz)<=1.7);
    if(xs.has(i)||(d>=-.8&&d<=1||tw)&&n>=(y<2?8:30)){solid.push([i,m,s]);T.set(i,{v:arr,solid:true});}else{deco.push(i);T.set(i,{v:arr,solid:false});}}
  for(const i of doorSet){const arr=tp.get(i)||new Uint8Array(216),[n,m]=best(arr);door.push([i,n?m:'wood']);T.set(i,{v:arr,solid:true});}
  for(let y=0;y<W.CORE.h;y++)for(let z=W.CORE.z0;z<W.CORE.z1;z++)for(let x=W.CORE.x0;x<W.CORE.x1;x++){const i=ci(x,y,z);core.push(i);T.set(i,{v:tp.get(i)||EMPTY,solid:true});}// 본부(코어) = 시안의 본부 모델
  const armor=Lo.V.map((v,s)=>s>0&&s<=Lo.armorN);
  R={key,lv,br,cus:cus||null,Lo,T,solid,door,deco,core,armor,zr,GW,stats:{paint:Math.round(t1-t0),conv:Math.round(performance.now()-t1),vox:M.size,solid:solid.length,deco:deco.length,door:door.length}};
  if(cache.size>12)cache.delete(cache.keys().next().value);cache.set(key,R);return R;}
/* ---------- 층 (2층·3층): 벽 띠·탑의 아래 3m를 위로 복사하고 그 위(지붕·깃발)는 들어 올림. 안쪽에 발판(폭 1.6m)과 경사로.
   경사로1 = 마지막 변(문 왼쪽) 1층→2층, 경사로2 = 1번 변 2층→3층. 2층 발판은 문 위와 경사로1 위를 비움 ---------- */
const SH=6;// 한 층 = 3m = 6칸
function stack(tp,doorSet,Lo,FLN,lv,br,side,xs){const {loc}=geom(Lo),up=SH*(FLN-1),n=Lo.n,s=Lo.s,GWd=br==='gun'&&lv===5?1.25:1.1;
  const inBand=(x,z)=>{const wx=cx2w(x),wz=cx2w(z),[d]=side(wx,wz);return (d>=-.8&&d<=1)||Lo.V.some(([vx,vz])=>Math.hypot(wx-vx,wz-vz)<=1.7);};
  const mat=lv<=2?W.MI.plank:br==='magic'?W.MI.stone:W.MI.iron,V=t=>mat*4+t+1;
  const full=()=>{const a=new Uint8Array(216);for(let q=0;q<216;q++)a[q]=V(((q/36)|0)===5?2:1);return a;};
  const lo=[],hi=[];
  for(const [i,arr] of tp){const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));if(inBand(x,z))(y<SH?lo:hi).push([x,y,z,arr]);}
  for(const [x,y,z] of hi)tp.delete(ci(x,y,z));
  for(const [x,y,z,arr] of hi)if(y+up<NY)tp.set(ci(x,y+up,z),arr);
  for(let j=1;j<FLN;j++){for(const [x,y,z,arr] of lo)if(!doorSet.has(ci(x,y,z)))tp.set(ci(x,y+SH*j,z),arr.slice());
    for(const i of doorSet){const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));tp.set(ci(x,y+SH*j,z),full());}}// 문 위는 막힌 문루
  const setV=(gx,gy,gz,v)=>{if(gx<0||gy<0||gz<0||gx>=W.GX||gy>=W.GY||gz>=W.GZ)return;const cx=(gx/SUB)|0,cy=(gy/SUB)|0,cz=(gz/SUB)|0,i=(cy*NZ+cz)*NX+cx;
    let a=tp.get(i);if(!a){a=new Uint8Array(216);tp.set(i,a);}const q=((gy-cy*SUB)*SUB+(gz-cz*SUB))*SUB+(gx-cx*SUB);if(!a[q])a[q]=v;xs.add(i);};
  const area=(k,x0,x1,fn)=>{for(let x=x0;x<x1;x+=F/2)for(let z=-1.9;z<-.3;z+=F/2){const [wx,wz]=loc(k,x,z),r=fn(x);if(!r)continue;const gx=Math.floor(wx/F)+OX,gz=Math.floor(wz/F)+OZ;for(let gy=r[0];gy<r[1];gy++)setV(gx,gy,gz,V(gy===r[1]-1?2:1));}};
  const T=SH*SUB;// 한 층 높이(복셀)
  for(let j=1;j<FLN;j++){const top=T*j;
    for(let k=0;k<n;k++)area(k,0,s,x=>{if(j===1&&k===0&&Math.abs(x-s/2)<GWd+.3)return null;if(j===1&&k===n-1&&x>1.8)return null;if(j===2&&k===1&&x>1.5&&x<4.5)return null;return [top-3,top];});}
  area(n-1,1.8,4.8,x=>{const h=Math.round((4.8-x)/F);return h>0?[0,h]:null;});// 경사로1: 바닥 → 2층
  if(FLN>2)area(1,1.5,4.5,x=>[T,T+Math.round((4.5-x)/F)]);// 경사로2: 2층 → 3층
}
/* ---------- 방어시설 · 편의시설 (가상 포탑) ---------- */
const NM={tower:'망루',sentry:'무인 포탑',battery:'포대',firetower:'화염 탑',circle:'소환진',wire:'철조망',trap:'대전차 장애물',fireground:'화염 지대',bench:'작업대',ammo:'보급소',repair:'정비소',store:'창고',radar:'레이더',well:'마나샘',tree:'생명의 나무',library:'서고',mg:'기관총좌',ward:'결계석',frost:'서리 결정',armor:'장갑 보강판'};
const nm=(id,br)=>br==='magic'&&id==='tower'?'마탑':NM[id]||id;
// 추정: 시안 수치(무인 포탑 초당 6발×7 · 기관총좌 8발×9 · 포대 4초 120 · 화염 탑 2초 · 소환진 HP300/20 · 철조망 −40%·3 · 결계 −30% · 서리 −35%)를 대포(60/2초) 밸런스로 연사만 낮춤
const SPEC={sentry:{fx:'mg',dmg:7,rate:1/3,r:30},mg:{fx:'mg',dmg:9,rate:.4,r:35},battery:{fx:'cannon',dmg:120,rate:4,r:30,ex:3},firetower:{fx:'fire',dmg:30,rate:2,r:24,burn:6},
  circle:{fx:'summon',hp:300,dmg:20,rate:20},ward:{fx:'slow',r:4,k:.3},wire:{fx:'slow',r:1.4,k:.4,dps:3,len:3},trap:{fx:'slow',r:1.4,k:.2,len:3},fireground:{fx:'burn',r:1.4,dps:12,len:3},frost:{fx:'slow',r:5,k:.35},
  tree5:{fx:'grow',r:12,hps:2,k:.2}};// tree5 = 5단계 마탑(세계수): 둘레 벽 재생 + 뿌리로 느리게
const MUZ={tower:[0,3.6,4,3.9,6.3,6.6],sentry:[0,1.2,1.2,1.3,2.4,3],battery:[0,1.2,1.2,1.2,1.2,1.7],mg:[0,1,1,1,1,1]};
let DEFS=[],AMS=[],nearAm=null;
function mkDefs(R){const Lo=R.Lo,lv=R.lv,mg0=R.br==='magic',{loc}=geom(Lo),out=[],mul=1+.15*(lv-1);// 추정: 단계마다 피해 +15%
  const add=(id,x,z,y,o)=>{const sp=SPEC[id];if(!sp)return;out.push(Object.assign({id,p:new V3(x,y,z),cd:Math.random(),acc:0,mul},sp,o||{}));};
  Lo.V.forEach(([x,z],k)=>{const id=Lo.corner[k];if(id==='tower'){if(mg0&&lv>=5)add('tree5',x,z,1);return;}add(id,x,z,(MUZ[id]||[0,1,1,1,1,1])[lv]||2);});
  for(let k=1;k<=Lo.mg;k++){const [x,z]=loc(k,2,-1.35);add(Lo.port,x,z,Lo.port==='mg'?MUZ.mg[lv]:1);}
  for(let k=1;k<Lo.n;k++){const id=Lo.outs[k];if(!id)continue;const h=Lo.s/2,[x,z]=loc(k,h,2.3),[ax,az]=loc(k,h-1.5,2.3),[bx,bz]=loc(k,h+1.5,2.3);add(id,x,z,.3,{a:[ax,az],b:[bx,bz]});}
  for(let i=0;i<Lo.frostN;i++){const [x,z]=loc(0,i?Lo.s-.4:.4,2.4);add('frost',x,z,.5);}
  DEFS=out;AMS=Lo.AM.map(a=>({id:a.id,x:a.x,z:a.z,cd:0}));nearAm=null;}
const segD=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/L));return Math.hypot(p.x-a[0]-dx*t,p.z-a[1]-dz*t);};
function nearE(p,r){let best=null,bd=r;for(const e of GM.EN){if(e.dead||e.st==='tunnel')continue;const d=Math.hypot(e.p.x-p.x,e.p.z-p.z);if(d<bd){bd=d;best=e;}}return best;}
const hasAm=id=>AMS.some(a=>a.id===id);
function fortCells(fn){for(let i=0;i<W.NC;i++)if(CMAT[i]&&(CFL[i]&FL.fort)&&CMATS[CMAT[i]]!=='core')fn(i);}
function healCell(i,amt){if(CHP[i]>=CMAX[i])return;CHP[i]=Math.min(CMAX[i],CHP[i]+amt);if(CHP[i]>=CMAX[i]){const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));W.repairCell(x,y,z);}}
function tick(dt){if(!window.GM||!DEFS)return;const G=GM.G,pl=GM.pl;
  // 편의시설 근처 안내
  let na=null;for(const a of AMS)if(Math.hypot(pl.p.x-a.x,pl.p.z-a.z)<1.9&&pl.p.y<1){na=a;break;}
  if(na&&na!==nearAm&&G.phase!=='menu')UI.toast(nm(na.id,G.base&&G.base.br)+' — '+(W.TOUCH?'오른쪽 빛나는 버튼':'E'));nearAm=na;
  if(G.phase!=='raid'||(window.COOP&&COOP.cli))return;const rk=hasAm('radar')?1.2:1;// 추정: 레이더 = 방어시설 사거리 +20%
  for(const d of DEFS){d.cd-=dt;
    if(d.fx==='mg'||d.fx==='cannon'||d.fx==='fire'){if(d.cd>0)continue;const e=nearE(d.p,d.r*rk);if(!e){d.cd=.25;continue;}const iv=window.WFX&&d.fx==='mg'?(d.id==='mg'?.133:d.mul>=1.29?.135:.225):d.rate;d.cd=iv;/* 연사: 기관총 450rpm(M2HB) · 무인 포탑 225/135ms(TF2), 초당 피해 그대로 */
      const b=e.p.clone().setY(e.y+.9),dir=b.clone().sub(d.p).normalize();
      if(d.fx==='mg'){if(window.WFX)WFX.fortShot(d,b,'mg');else GM.beam(d.p,b,'#c8b48a',.03,.05);GM.dmgEnemy(e,d.dmg*d.mul*iv/d.rate,{type:'phys',dir});}
      else if(d.fx==='cannon'){const T=d.p.distanceTo(b)/22,v=b.clone().sub(d.p).multiplyScalar(1/T);v.y+=6*T*.5;GM.spawnProj({p:d.p.clone(),v,kind:'cball',owner:'tur',dmg:d.dmg*d.mul,grav:6,life:T+1,r:.2,expl:d.ex,turret:true,kb:1.4});if(window.WFX)WFX.fortShot(d,b,'cannon');else GM.flashAt(d.p.clone(),'#c89a60',.6,.08);GM.SND.boom();}
      else{if(window.WFX)WFX.fortShot(d,b,'fire');GM.spawnProj({p:d.p.clone(),v:dir.multiplyScalar(26),kind:'bolt',elem:'fire',owner:'pl',dmg:d.dmg*d.mul,pierce:0,home:2,life:1.6,r:.14});for(const o of GM.EN)if(!o.dead&&o.p.distanceTo(e.p)<2){o.burn=Math.max(o.burn||0,3);o.burnD=Math.max(o.burnD||0,d.burn);}}
      continue;}
    if(d.fx==='summon'){if(d.g&&!d.g.dead){d.cd=d.rate;continue;}if(d.cd<=0){d.cd=d.rate;const sp=()=>{d.g=GM.addSummon('golem',d.p.clone().setY(0),d.hp*d.mul,d.dmg*d.mul,d.p.clone());};if(window.WFX)WFX.circle(d.p.clone().setY(0),sp);else sp();}continue;}// 쓰러지면 20초 뒤 다시
    d.acc+=dt;if(d.acc<.5)continue;d.acc-=.5;// 장판·감속은 0.5초마다
    const ins=[];for(const e of GM.EN){if(e.dead||e.st==='tunnel')continue;const dd=d.a?segD(e.p,d.a,d.b):Math.hypot(e.p.x-d.p.x,e.p.z-d.p.z);if(dd>d.r)continue;ins.push(e);
      if(d.k){e.slowT=Math.max(e.slowT||0,.6);e.slowK=Math.max(e.slowK||0,d.k);}
      if(d.fx==='slow'&&d.dps)GM.dmgEnemy(e,d.dps*.5*d.mul,{type:'phys'});
      if(d.fx==='burn'){e.burn=Math.max(e.burn||0,1);e.burnD=Math.max(e.burnD||0,d.dps*d.mul);}}
    if(window.WFX)WFX.fortField(d,ins);// 결계 맥동 · 철조망 걸림 · 고슴도치 긁힘 · 화염 지대 번짐 · 서리 가시 · 세계수 잎 (wfx.js)
    if(d.fx==='grow'){const [cx,,cz]=W.toCell(d.p),r=d.r/CS;fortCells(i=>{const x=i%NX,z=Math.floor(i/NX)%NZ;if(Math.hypot(x-cx,z-cz)<r)healCell(i,d.hps*.5);});}}}
/* 편의시설: 근처에서 E (작업대 열기 · 탄창 보충 · 벽 수리 · 마나 채우기), 나머지는 웨이브 사이에 저절로 */
function use(){if(!window.GM||!nearAm)return false;const G=GM.G,pl=GM.pl,a=nearAm,t=G.time;
  if(a.cd>t&&['ammo','repair','well'].includes(a.id)){UI.toast(nm(a.id)+' — '+Math.ceil(a.cd-t)+'초 뒤');return true;}
  if(a.id==='bench'){UI.toggleBench();return true;}
  if(a.id==='ammo'){for(const w of G.weapons)if(w&&w.kind==='gun'){w.ammo=w.base.mag;if(w.cap)w.heat=0;}pl.reload=0;a.cd=t+15;UI.toast('보급소: 탄창 가득 · 열 식힘');GM.SND.mag();return true;}// 추정: 15초 재사용
  if(a.id==='repair'&&window.COOP&&COOP.cli){UI.toast('같이 하기에선 방장만 정비소를 써요');return true;}
  if(a.id==='repair'){let n=0;fortCells(i=>{if(CHP[i]<CMAX[i]){healCell(i,CMAX[i]*.25);n++;}});a.cd=t+60;UI.toast(n?'정비소: 요새 칸 '+n+'개 수리 (+25%)':'정비소: 고칠 곳 없음');return true;}// 추정: 60초마다 +25%
  if(a.id==='well'){pl.mana=pl.manaMax;a.cd=t+20;UI.toast('마나샘: 마나 가득');return true;}
  const msg={store:'창고: 웨이브가 끝나면 재료 +10% (최대 30)',radar:'레이더: 다음 길 — '+((G.plan&&G.plan.dirs||[]).map(d=>['남','동','서'][d]).join('·')||'없음')+' · 방어시설 사거리 +20%',tree:'생명의 나무: 웨이브 사이 벽 체력 +10%',library:'서고: 웨이브가 끝나면 카드 리롤 +1'};
  UI.toast(msg[a.id]||nm(a.id));return true;}
/* ---------- 건물 도면: 시안 makeBP(3D 모델 → 칸 격자)로 뜬 기지 벽을 작업대 건물 도면 목록에 (# = 나무·돌·철·강철, 총안 칸은 비움) ---------- */
function regBP(lv,br){br=brOf(lv,br);const id='fwall_'+br+lv;if(D.BPI[id])return id;let o=null;try{o=GB.buildObj('wall',lv,br);}catch(e){console.log('ERR 기지 벽 도면 '+e.message);}if(!o||!o.bp)return null;
  const rows=o.bp.rows.map(r=>r.replace(/[WSIM]/g,'#')),b={id,n:'기지 벽 '+lv+'단계'+(lv>=2?(br==='magic'?' · 마법':' · 화기'):''),g:Math.min(4,lv),tree:'common',kind:'struct',rows,place:'wall',cells:[]};
  rows.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch!=='.')b.cells.push([r,c,ch]);}));b.N=b.cells.length;D.BP.push(b);D.BPI[id]=b;return id;}
function addBPs(lv,br,G){for(let l=1;l<=lv;l++){const id=regBP(l,l<2?'gun':br);if(id&&G&&l===lv)G.bpBlank.add(id+'@1');}}
/* ---------- 짓기 ---------- */
let lastBuild={};
function hpOf(m,k){return window.GM&&GM.cellHP?GM.cellHP(m,k):D.MAT[m].hp*k;}
function setTpl(R){for(const [i,t] of R.T)CVOX.set(i,t);for(const i of R.core)CFL[i]|=FL.fort;}
function doorList(R){const D2=GM.DOOR;D2.open=false;D2.cells.length=0;for(const [i] of R.door){const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));D2.cells.push({x,y,z,hp:0});}}
function torches(R){if(!window.ENV)return;ENV.clearTorches();const Lo=R.Lo,top=(x,z)=>{for(let y=NY-1;y>=0;y--)if(CMAT[ci(x,y,z)])return y;return -1;};
  const put=(wx,wz)=>{const x=w2c(wx),z=w2c(wz);if(!inC(x,0,z))return;const y=top(x,z);if(y>=0&&y<NY-1)ENV.addTorch(x,y+1,z);};
  put(-(R.GW+.35),cx2w(R.zr));put(R.GW+.35,cx2w(R.zr));}// 성문 양옆 두 개만 (발광 최소)
function anchors(R){for(let it=0;it<3;it++){const f=W.recomputeSupport();if(!f.length)break;for(const i of f)CFL[i]|=FL.anchor;}
  // 문을 열어도 문 위(상인방·지붕)가 안 무너지게: 문 칸을 잠깐 비우고 한 번 더
  const sv=R.door.map(([i])=>[i,CMAT[i]]);for(const [i] of sv)CMAT[i]=0;for(const i of W.recomputeSupport())CFL[i]|=FL.anchor;for(const [i,m] of sv)CMAT[i]=m;
  return W.recomputeSupport().length;}
function build(lv,br,cus,o){o=o||{};br=brOf(lv,br);const G=window.GM?GM.G:null,t0=performance.now(),hit=cache.has(keyOf(lv,br,cus)),R=paint(lv,br,cus),tP=performance.now();
  let keep=null,prev=null;
  if(o.keep){keep=[];for(let i=0;i<W.NC;i++){const m=CMAT[i];if(m&&!(CFL[i]&FL.fort)&&CMATS[m]!=='core')keep.push([i,m,CHP[i],CMAX[i],CFL[i],W.CDIR[i],W.CSID[i]]);}}
  if(o.carry&&G&&G.base){const R0=paint(G.base.lv,G.base.br,G.base.cus);prev=new Map();for(const [i] of R0.solid)prev.set(i,CMAT[i]&&(CFL[i]&FL.fort)?CHP[i]/CMAX[i]:0);
    const D2=GM.DOOR;for(const c of D2.cells){const i=ci(c.x,c.y,c.z);prev.set(i,D2.open?(c.hp?c.hp/c.max:0):(CMAT[i]?CHP[i]/CMAX[i]:0));}}
  W.clearAll();W.placeCore();const mul=lv<2?1:br==='magic'?.75:1.25;
  for(const [i,m,s] of R.solid){CMAT[i]=CMI[m];CHP[i]=CMAX[i]=hpOf(m,mul*(R.armor[s]?1.3:1));CFL[i]=FL.fort;}// 추정: 장갑 보강판 변 +30% (시안)
  for(const [i,m] of R.door){CMAT[i]=CMI[m];CHP[i]=CMAX[i]=hpOf(m,mul*1.5);CFL[i]=FL.fort|FL.door;}// 시안: 성문 = 벽 ×1.5
  setTpl(R);if(window.GM)doorList(R);
  if(prev)for(const [i,r] of prev){if(!(CFL[i]&FL.fort))continue;if(r<=0){CMAT[i]=0;CHP[i]=CMAX[i]=0;CFL[i]=0;CVOX.delete(i);}else CHP[i]=CMAX[i]*Math.min(1,r);}// 꾸미기로 다시 지어도 깨진 칸·체력은 그대로
  const lost=[],badTur=new Set();
  if(keep)for(const c of keep){const i=c[0];if(CMAT[i]||CVOX.has(i)){if(c[6]&&GM.TURmap.has(c[6]))badTur.add(c[6]);else lost.push(c);continue;}CMAT[i]=c[1];CHP[i]=c[2];CMAX[i]=c[3];CFL[i]=c[4];W.CDIR[i]=c[5];W.CSID[i]=c[6];}
  for(const i of CVOX.keys()){const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));W.stamp(x,y,z);}
  if(keep)for(const c of keep){const i=c[0];if(CMAT[i]&&!CVOX.has(i)){const x=i%NX,z=Math.floor(i/NX)%NZ,y=Math.floor(i/(NX*NZ));W.stamp(x,y,z);}}
  const fall=anchors(R);
  for(const sid of badTur)GM.removeTurret(GM.TURmap.get(sid));
  if(lost.length&&G){for(const c of lost){const m=CMATS[c[1]];if(D.MAT[m]&&!D.MAT[m].special)G.inv[m]=(G.inv[m]||0)+1;}UI.toast('기지 증축: 겹친 블록 '+lost.length+'개는 재료로 돌려받음');}
  torches(R);mkDefs(R);if(G){G.base={lv,br,cus:cus||null};if(!o.noBP)addBPs(lv,br,G);}
  const tB=performance.now(),bake=o.noBake?0:W.bakeAll();W.navDirty=true;W.supDirty=false;if(window.ENV)ENV.shDirty=true;
  if(G&&GM.hitP&&GM.hitP(GM.pl.p)){const s=spawn();GM.pl.p.set(s[0],s[1],s[2]);}
  lastBuild={lv,br,paint:R.stats.paint,conv:R.stats.conv,cached:hit,place:Math.round(tB-tP),bake,fall,solid:R.solid.length,deco:R.deco.length,door:R.door.length,vox:R.stats.vox,mats:W.ALB.length};
  if(!o.noBake){const tr=W.S.children.reduce((q,m)=>q+(m.isMesh&&m.material===W.vmat&&m.geometry?m.geometry.attributes.position.count/3:0),0);lastBuild.tris=Math.round(tr);console.log('R 요새 '+lv+br+' 칠 '+R.stats.paint+'ms 옮김 '+R.stats.conv+'ms 놓기 '+lastBuild.place+'ms 굽기 '+bake+'ms 삼각형 '+Math.round(tr/1000)+'k 복셀 '+R.stats.vox+(lastBuild.cached?' (캐시)':''));}
  return R;}
function restore(base){if(!base)return false;const R=paint(base.lv,base.br,base.cus);setTpl(R);for(const [i,t] of R.T)if(t.solid?!(CFL[i]&FL.fort):CMAT[i])CVOX.delete(i);doorList(R);torches(R);mkDefs(R);GM.G.base={lv:R.lv,br:R.br,cus:R.cus};addBPs(R.lv,R.br,null);return true;}
/* ---------- 성장: 4웨이브마다 한 단계 (1+floor((w−1)/4), 최대 5), 2단계로 갈 때 계열 고르기 ---------- */
const lvOfWave=w=>Math.min(5,1+Math.floor((D.waveP(w)-1)/4));
function onWave(w){const G=GM.G;if(!G.base)return;
  // 웨이브 사이 편의시설 (시안 가정 값)
  const msg=[];
  if(hasAm('repair')||hasAm('tree')){let n=0;fortCells(i=>{if(CHP[i]<CMAX[i]){healCell(i,CMAX[i]*.1);n++;}});if(n)msg.push('벽 체력 +10%');}
  if(hasAm('store')){for(const m of ['wood','stone','iron'])G.inv[m]=(G.inv[m]||0)+Math.min(30,Math.floor((G.inv[m]||0)*.1));msg.push('창고 재료 +10%');}
  if(hasAm('library')){G.cardRerolls++;msg.push('카드 리롤 +1');}
  if(hasAm('ammo'))for(const x of G.weapons)if(x&&x.kind==='gun')x.ammo=x.base.mag;
  if(hasAm('well'))GM.pl.mana=GM.pl.manaMax;
  if(msg.length)UI.toast('기지: '+msg.join(' · '));
  const want=lvOfWave(w);if(want<=G.base.lv)return;
  if(G.base.lv<2){UI.showCards([{kind:'base',c:{id:'gun',n:'화기 계열',d:'벽·문 체력 ×1.25. 철조망·대전차 장애물, 기관총좌·무인 포탑·포대. 3단계부터 헤스코·T월·장갑벽 현대전 요새.',r:1,t:'base'}},
    {kind:'base',c:{id:'magic',n:'마법 계열',d:'벽·문 체력 ×0.75. 화염 지대·화염 탑·결계석·서리 결정·소환진. 5단계 세계수 성채.',r:2,t:'base'}}],'기지 증축',p=>choose(p.c.id,want),false);return;}
  grow(want,G.base.br);UI.banner('기지 증축 — '+want+'단계','#c8a060');}
function grow(lv,br){const G=GM.G;return build(lv,br,G.base?G.base.cus:null,{keep:true});}
function choose(br,lv){grow(lv||Math.max(2,lvOfWave(GM.G.wave)),br);UI.banner('기지 증축 — '+(br==='magic'?'마법':'화기')+' 계열 '+GM.G.base.lv+'단계','#c8a060');UI.save();}
/* ---------- 자리 ---------- */
function spawn(){const A=GM.G.base?paint(GM.G.base.lv,GM.G.base.br,GM.G.base.cus).Lo.A:3;return [0,0,Math.min(A*.55,A-1.2)];}
const PORTS=s=>s>=8?[s/2-2,s/2,s/2+2]:[s/2-1,s/2+1];// base3d 와 같은 총안 자리
function portView(k,j,zl){const R=paint(GM.G.base.lv,GM.G.base.br,GM.G.base.cus),{nrm,loc}=geom(R.Lo),pp=PORTS(R.Lo.s),[x,z]=loc(k,pp[Math.min(j|0,pp.length-1)],zl||-1.0),[nx,nz]=nrm[k];
  return {p:new V3(x,0,z),eye:new V3(x,1.55,z),dir:new V3(nx,0,nz),yaw:Math.atan2(-nx,-nz)};}
function wallCell(){const R=paint(GM.G.base.lv,GM.G.base.br,GM.G.base.cus),{loc}=geom(R.Lo),[mx,mz]=loc(1,R.Lo.s/2,0),c0=[w2c(mx),w2c(mz)];let best=null,bd=1e9;
  for(let z=c0[1]-4;z<=c0[1]+4;z++)for(let x=c0[0]-4;x<=c0[0]+4;x++){if(!inC(x,1,z))continue;const i=ci(x,1,z);if(!CMAT[i]||!(CFL[i]&FL.fort)||(CFL[i]&FL.door))continue;const d=Math.hypot(x-c0[0],z-c0[1]);if(d<bd){bd=d;best=[x,1,z];}}return best;}
function start(){const m=HS.match(/lv=([1-5])(?:,(gun|magic))?/);if(!m)return [1,'gun',null];const f=HS.match(/fl([23])/),e=HS.match(/ex([12])/),c={};if(f)c.fl=+f[1];if(e)c.ex=+e[1];return [+m[1],m[2]||'gun',f||e?c:null];}
/* ---------- 기지 도면 패널 (H): 슬롯 교체 · 도색 · 포인트 색 · 깃발 문양. 변 수와 칸 수는 그대로 ---------- */
const CAMO=[['base','기본'],['desert','사막'],['forest','숲'],['urban','도시'],['night','야간']],ACC=[['tier','단계 색'],['acc2','파랑'],['acc3','보라'],['acc4','주황'],['acc5','분홍'],['red','빨강']],EMB=[['none','없음'],['star','별'],['stripe','사선 띠'],['chevron','갈매기'],['circle','원']];
let pan=null;
// 층 올리는 값 (한 층씩 누적). 내리면 돌려받지 않음
const EXC=[null,{wood:80,stone:50},{wood:150,stone:100,iron:40}],EXN=['6m','7m','8m · 총안 3개'];
const FLC=[null,{wood:50,stone:30},{wood:100,stone:60,iron:30}],MATN={wood:'나무',stone:'돌',iron:'철'},costTxt=c=>Object.keys(c).map(m=>(MATN[m]||m)+' '+c[m]).join('·');
function panel(){const G=GM.G;if(!G.base)return;if(pan&&pan.classList.contains('open')){UI.openPan(null);return;}if(G.phase!=='build'){UI.toast('기지 도면은 빌드 시간에만');return;}
  if(!pan){pan=document.createElement('div');pan.className='pan';pan.id='basePan';pan.innerHTML='<div class="box"><h1>기지 도면</h1><p id="bpInfo"></p><div id="bpBody" style="display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;font-size:13px"></div><button class="mb go" id="bpOk">적용 — 다시 짓기</button><button class="mb" id="bpX">닫기</button></div>';document.body.appendChild(pan);
    pan.querySelector('#bpX').onclick=()=>UI.openPan(null);pan.querySelector('#bpOk').onclick=applyPanel;}
  const b=G.base,Lo=paint(b.lv,b.br,b.cus).Lo,cus=b.cus||{},S=GB.SLOT[Lo.br],ok=id=>GB.UNL[id]<=b.lv,sel=(id,opts,v)=>`<select data-k="${id}" style="font:inherit;background:#2a1e32;color:inherit;border:2px solid #4e3a5a;min-height:32px">${opts.map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${n}</option>`).join('')}</select>`;
  let h=`<span>넓이</span>${sel('ex',EXC.map((c,e)=>[String(e),'한 변 '+EXN[e]+(c?' — '+costTxt(c):'')]),String(cus.ex||0))}<span>층수</span>${sel('fl',FLC.map((c,f)=>[String(f+1),(f+1)+'층'+(c?' — '+costTxt(c):'')]),String(cus.fl||1))}<span>도색</span>${sel('camo',CAMO,cus.camo||'base')}<span>포인트 색</span>${sel('acc',ACC,cus.acc||'tier')}<span>깃발 문양</span>${sel('emb',EMB,cus.emb||'none')}`;
  Lo.corner.forEach((id,k)=>{h+=`<span>모서리 ${k+1}</span>${sel('c'+k,S.c.filter(ok).map(x=>[x,nm(x,Lo.br)]),id)}`;});
  for(let k=1;k<=Lo.out;k++)h+=`<span>벽 바깥 ${k}</span>${sel('o'+k,[['none','비움']].concat(S.o.filter(ok).map(x=>[x,nm(x,Lo.br)])),Lo.outs[k]||'none')}`;
  Lo.AM.forEach((m,j)=>{if(j>0)h+=`<span>안뜰 ${j+1}</span>${sel('a'+j,S.a.filter(ok).map(x=>[x,nm(x,Lo.br)]),m.id)}`;});
  pan.querySelector('#bpInfo').textContent=`${Lo.br==='magic'?'마법':'화기'} 계열 ${b.lv}단계 · ${Lo.n}각 · 총안 ${Lo.ports}개 — 변 수와 칸 수는 바뀌지 않아요. 깨진 칸은 그대로예요.`;
  pan.querySelector('#bpBody').innerHTML=h;UI.openPan('basePan');}
function applyPanel(){const G=GM.G,cus={c:{},o:{},a:{}};for(const s of pan.querySelectorAll('select')){const k=s.dataset.k,v=s.value;if(k==='ex')cus.ex=+v;else if(k==='fl')cus.fl=+v;else if(k==='camo'||k==='acc'||k==='emb')cus[k]=v;else cus[k[0]][+k.slice(1)]=v;}
  const f0=(G.base.cus&&G.base.cus.fl)||1,e0=(G.base.cus&&G.base.cus.ex)||0,need={};for(let f=f0+1;f<=cus.fl;f++)for(const m in FLC[f-1])need[m]=(need[m]||0)+FLC[f-1][m];for(let e=e0+1;e<=(cus.ex||0);e++)for(const m in EXC[e])need[m]=(need[m]||0)+EXC[e][m];
  const lack=Object.keys(need).filter(m=>(G.inv[m]||0)<need[m]);if(lack.length){UI.toast('재료가 모자라요: '+costTxt(need));return;}
  for(const m in need)G.inv[m]-=need[m];
  build(G.base.lv,G.base.br,cus,{keep:true,carry:true});UI.save();UI.openPan(null);UI.toast((cus.ex||0)>e0?'기지를 넓혔어요 — 한 변 '+EXN[cus.ex]:cus.fl>f0?'기지 '+cus.fl+'층으로 올림 — 안쪽 경사로로 올라가요':'기지 도면 적용');}
addEventListener('keydown',e=>{if(e.code==='KeyH'&&window.GM&&GM.G.phase!=='menu'&&GM.G.phase!=='over'&&!GM.G.pause&&!(window.Bench&&Bench.isOpen()))panel();});
addEventListener('load',()=>{const b=document.getElementById('bBase');if(b)b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();panel();});});
return {build,restore,onWave,grow,choose,spawn,wallCell,portView,start,tick,use,paint,panel,lvOfWave,get defs(){return DEFS;},get ams(){return AMS;},get last(){return lastBuild;},inside(x,z,m){const b=GM.G.base;if(!b)return null;const R=paint(b.lv,b.br,b.cus);const g=R._g||(R._g=geom(R.Lo));return g.side(x,z)[0]<-(m||0);},get near(){return nearAm?nm(nearAm.id,GM.G.base&&GM.G.base.br):null;},cacheSize:()=>cache.size};})();
