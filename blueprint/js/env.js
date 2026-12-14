/* 바깥 풍경 (레퍼런스: 복셀 디오라마 — 높낮이 층 · 풀이 모서리를 덮음 · 따뜻한 빛/차가운 그늘 · 청록 포인트)
   분지 언덕 + 길 골짜기 · 얼룩진 풀밭 텍스처 · 풀포기/꽃 · 나무 3종/덤불/이끼 바위 · 겹산 실루엣 · 복셀 구름 · 별 · 땅 그림자(요새가 바뀌면 다시 구움) */
window.ENV=(function(){'use strict';
const {V3,clamp,lerp,hb,S,MI,ALB,litUp,tm,L,emitFaces,mkGeo,glow,ROADS,roadOff,TOUCH,F,OX,OZ,sunRay}=W;
let sd=7;const rr=()=>((sd=(sd*16807)%2147483647)/2147483647);
const vn=(x,z,s)=>{const X=Math.floor(x),Z=Math.floor(z),fx=x-X,fz=z-Z,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return lerp(lerp(hb(X,Z,s),hb(X+1,Z,s),u),lerp(hb(X,Z+1,s),hb(X+1,Z+1,s),u),v);};
const fbm=(x,z,s)=>vn(x,z,s)*.6+vn(x*2.13,z*2.13,s+1)*.28+vn(x*4.7,z*4.7,s+2)*.12;
const sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
// 길까지 거리 (요새 벽 바로 밖부터)
function roadDist(x,z){let m=1e9;for(const [dx,dz] of ROADS){const s=x*dx+z*dz,o=-x*dz+z*dx;if(s>4.6)m=Math.min(m,Math.abs(o-roadOff(s)));}return m;}
const col=(m,t)=>litUp(ALB[MI[m]][t]);
const vmatNF=new THREE.MeshBasicMaterial({vertexColors:true,fog:false});
/* ---------- 바람 (모션 A01 풀 · A02 나무): 정점 셰이더, 매 프레임 할당 없음.
   Crysis(GPU Gems 3 16장) 높이² 휨 + 잎 떨림 · Complementary 흔들림(0.55/1.4Hz) · 유니티 Wind Zone 돌풍(11초마다 ×1.8) ---------- */
const WD=new THREE.Vector2(.8,.6),WU={uWT:{value:0},uWD:{value:WD},uPP:{value:new THREE.Vector3(0,-99,0)}};
const WGL='uniform float uWT;uniform vec2 uWD;uniform vec3 uPP;\nfloat wGust(vec2 p){float s=dot(p,uWD),n=.5+.3*sin(.5712*uWT-s*.157)+.2*sin(.9378*uWT-s*.09+1.3);return 1.+.8*smoothstep(.55,1.,n);}\n';
// 풀: 무게 (높이/0.42m)², 진폭 0.035m, 바람 방향으로 물결이 지나감, 플레이어 0.6m 안은 0.06m 비켜 눕기
const GRASSV='{float w=clamp(position.y/.42,0.,1.);w*=w;float g=wGust(position.xz),ph=.35*dot(position.xz,uWD);float d=w*.035*(.7*sin(3.456*uWT-ph)+.3*sin(8.796*uWT-1.7*ph)+.35)*g;'+
  'vec2 q=position.xz-uPP.xz;float ql=length(q),pk=(1.-smoothstep(.15,.6,ql))*step(abs(uPP.y),.6);transformed.xz+=uWD*d+q/max(ql,.05)*.06*w*pk;}';
// 나무: 줄기 휨 0.2Hz(3m에서 0.6°≈0.03m, 돌풍 ×1.8) + 잎 0.02m@0.8Hz · 0.008m@2Hz (위치로 위상 → 이음매 안 벌어짐)
const TREEV='{float w=aWW,g=wGust(position.xz),ph=.12*dot(position.xz,uWD),pv=dot(position,vec3(1.7,.9,1.3));float d=w*(.03*sin(1.2566*uWT-ph)+.012)*g;'+
  'float lf=w*(.02*sin(5.0265*uWT+pv)+.008*sin(12.566*uWT+1.7*pv));transformed.xz+=uWD*(d+lf*.6);transformed.y+=lf*.5;}';
function windMat(tree){const m=W.vmat.clone();m.color=W.vmat.color;// 색 공유: 웨이브 조명(A06)이 같이 먹음
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,WU);sh.vertexShader=WGL+(tree?'attribute float aWW;\n':'')+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(tree?TREEV:GRASSV));};
  m.customProgramCacheKey=()=>tree?'windT':'windG';return m;}
/* ---------- 언덕: 44m부터 솟는 분지, 길 자리는 골짜기 ---------- */
const HR=TOUCH?112:120;// 평지를 50 → 86m로 넓힘 (보급 상자 거리 2배), 언덕 띠 두께는 그대로
function hillH(x,z){const r=Math.hypot(x,z);if(r<86)return 0;const rd=roadDist(x,z),pass=sst(3.5,13,rd);
  const base=sst(88,110,r)*(2+7*fbm(x/22+9,z/22,3))+sst(104,120,r)*7*vn(x/12,z/12,8);return Math.max(0,Math.floor(base*pass));}
const HM=new Map(),hk=(x,z)=>x*1000+z,Hget=(x,z)=>{const k=hk(x,z);let v=HM.get(k);if(v===undefined){v=hillH(x+.5,z+.5);HM.set(k,v);}return v;};
{const OFF=3000,list=[],pos=[],c=[];
  for(let z=-HR;z<HR;z++)for(let x=-HR;x<HR;x++){const r=Math.hypot(x,z);if(r<85||r>HR)continue;const h=Hget(x,z);if(!h)continue;
    const lo=Math.min(Hget(x+1,z),Hget(x-1,z),Hget(x,z+1),Hget(x,z-1));for(let y=Math.max(0,lo-1);y<h;y++)list.push([x+OFF,y,z+OFF]);}
  const get=(x,y,z)=>{x-=OFF;z-=OFF;if(y<0)return 1;const h=Hget(x,z);if(y>=h)return 0;const d=h-1-y,p=fbm(x/14,z/14,4);
    if(d===0){const m=p>.7?'grassA':p<.45?'moss':'grass',n=fbm(x/5,z/5,5)*.8+hb(x,z,5)*.2;return MI[m]*4+(n>.66?3:n>.5?2:n>.34?1:0)+1;}
    if(d<=1)return MI.dirt*4+(hb(x,y,z)>.5?1:0)+1;return MI.cliff*4+((y+((hb(x>>2,0,z>>2)*3)|0))%3)+1;};
  emitFaces(get,0,0,0,0,0,0,(x,y,z)=>[x-OFF,y-.02,z-OFF],false,pos,c,list);S.add(new THREE.Mesh(mkGeo(pos,c),W.vmat));}
/* ---------- 풀밭 텍스처 (112m, 1/8m 도트) ---------- */
const GW=180,TX=.125,GN=GW/TX;
{const cv=document.createElement('canvas');cv.width=cv.height=GN;const x=cv.getContext('2d'),im=x.createImageData(GN,GN),d=im.data;
  const P={};for(const m of ['grass','grassA','moss','dirt','rock','stone','mortar','petal'])P[m]=[0,1,2,3].map(t=>col(m,t));
  for(let py=0;py<GN;py++)for(let px=0;px<GN;px++){const wx=(px+.5)*TX-GW/2,wz=(py+.5)*TX-GW/2,h=hb(px,py,2),ax=Math.abs(wx),az=Math.abs(wz);let c;
    const n=fbm(wx*.8,wz*.8,5)*.65+h*.35,tone=n>.7?3:n>.52?2:n>.33?1:0,patch=fbm(wx/9,wz/9,1);
    if(ax<4.5&&az<4.5){// 요새 안마당: 판석
      const row=Math.floor((wz+4.5)/.75),off=(row&1)*.375,col2=Math.floor((wx+4.5+off)/.75),fx=((wx+4.5+off)%.75),fz=((wz+4.5)%.75);
      c=(fx<.13||fz<.13)?P.mortar[1]:P.stone[hb(col2,row,9)>.7?2:hb(col2,row,9)<.2?0:1];if(fx>=.13&&fz>=.13&&h>.93)c=P.moss[1];}
    else{const rd=roadDist(wx,wz),edge=1.35+(vn(wx*1.5,wz*1.5,6)-.5)*.6;
      if(rd<edge){const rut=Math.abs(rd-.62)<.13;c=P.dirt[rut?0:h>.85?3:h>.4?2:1];if(rd>edge-.25&&h>.6)c=P.grass[1];if(!rut&&h>.965)c=P.rock[2];}
      else if(rd<edge+.5&&h>.78)c=P.rock[h>.9?3:1];// 길가 자갈
      else{const yard=ax<14&&az<14,dirtP=yard&&fbm(wx/3.2,wz/3.2,7)>.6;
        if(dirtP)c=P.dirt[tone>1?2:1];
        else{const m=patch>.69?'grassA':patch<.3?'moss':'grass';c=P[m][tone];if(!yard&&h>.994)c=P.petal[(hb(px,py,3)*4)|0];}}}
    const i=(py*GN+px)*4;d[i]=c[0]*255;d[i+1]=c[1]*255;d[i+2]=c[2]*255;d[i+3]=255;}
  x.putImageData(im,0,0);const t=new THREE.CanvasTexture(cv);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipMapLinearFilter;t.anisotropy=8;
  const g=new THREE.Mesh(new THREE.PlaneGeometry(GW,GW),new THREE.MeshBasicMaterial({map:t}));g.rotation.x=-Math.PI/2;g.position.y=-.004;S.add(g);
  const far=new THREE.Mesh(new THREE.PlaneGeometry(800,800),new THREE.MeshBasicMaterial({color:new THREE.Color(...col('grass',0))}));far.rotation.x=-Math.PI/2;far.position.y=-.03;S.add(far);}
/* ---------- 땅 그림자 + 벽 밑 접촉 그늘 (요새가 바뀌면 1.5초 안에 다시 구움) ---------- */
const SW=28,SN=112;let shDirty=true,shT=0;
const shCv=document.createElement('canvas');shCv.width=shCv.height=SN;const shX=shCv.getContext('2d'),shIm=shX.createImageData(SN,SN),shTex=new THREE.CanvasTexture(shCv);shTex.magFilter=shTex.minFilter=THREE.NearestFilter;
{const m=new THREE.Mesh(new THREE.PlaneGeometry(SW,SW),new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=-.002;m.renderOrder=-1;S.add(m);}
function bakeShadow(){const d=shIm.data,st=SW/SN;for(let py=0;py<SN;py++)for(let px=0;px<SN;px++){const wx=(px+.5)*st-SW/2,wz=(py+.5)*st-SW/2,gx=wx/F+OX,gz=wz/F+OZ;
    let a=sunRay(gx,.3,gz)?0:.5;let occ=0;for(const [ox,oz] of [[3,0],[-3,0],[0,3],[0,-3],[2,2],[-2,2],[2,-2],[-2,-2]]){const vx=Math.floor(gx+ox),vz=Math.floor(gz+oz);if(vx>=0&&vz>=0&&vx<W.GX&&vz<W.GZ&&W.VOX[W.I(vx,0,vz)])occ++;}
    if(W.VOX[W.I(Math.floor(gx),0,Math.floor(gz))])occ=8;a=Math.max(a,occ/8*.5);const i=(py*SN+px)*4;d[i]=18;d[i+1]=10;d[i+2]=28;d[i+3]=a*255;}
  shX.putImageData(shIm,0,0);shTex.needsUpdate=true;}
const f0=W.flush;W.flush=ms=>{if(W.dirty.size)shDirty=true;return f0(ms);};
/* ---------- 풀포기 · 꽃 (1/12m 복셀) ---------- */
{const TV=new Map(),OFF=9000,tp=(x,y,z,m,t)=>TV.set((x+OFF)+','+y+','+(z+OFF),MI[m]*4+t+1),N=TOUCH?160:360;
  for(let k=0,n=0;k<6000&&n<N;k++){const wx=(rr()-.5)*64,wz=(rr()-.5)*64,r=Math.hypot(wx,wz);if(r>30||(Math.abs(wx)<6&&Math.abs(wz)<6)||roadDist(wx,wz)<1.9)continue;
    const patch=fbm(wx/9,wz/9,1);if(rr()>.35+patch*.5)continue;n++;const cx=Math.round(wx*12),cz=Math.round(wz*12),m=patch>.63?'grassA':'grass',fl=rr()<.14;
    const blades=6+(rr()*6|0);for(let b=0;b<blades;b++){const bx=cx+((rr()*7|0)-3),bz=cz+((rr()*7|0)-3),h=2+(rr()*4|0);for(let y=0;y<h;y++)tp(bx,y,bz,m,y>=h-1?3:y>=h-2?2:1);
      if(fl&&b===0){tp(bx,h,bz,'petal',(rr()*4)|0);}}}
  const keys=[...TV.keys()].map(k=>k.split(',').map(Number)),pos=[],c=[];emitFaces((x,y,z)=>y<0?1:TV.get(x+','+y+','+z)||0,0,0,0,0,0,0,(x,y,z)=>[(x-OFF)/12,y/12,(z-OFF)/12],false,pos,c,keys);
  if(pos.length)S.add(new THREE.Mesh(mkGeo(pos,c),windMat(false)));}
/* ---------- 나무 · 덤불 · 바위 (1/6m 복셀) ---------- */
{const TV=new Map(),OFF=6000,tp=(x,y,z,m,t)=>TV.set((x+OFF)+','+y+','+(z+OFF),MI[m]*4+t+1),has=(x,y,z)=>TV.has((x+OFF)+','+y+','+(z+OFF));
  const blob=(cx,cy,cz,r,m,sq)=>{const R=Math.ceil(r);for(let y=-R;y<=R;y++)for(let z=-R;z<=R;z++)for(let x=-R;x<=R;x++){const dd=Math.hypot(x,y*(sq||1.15),z)+(hb(cx+x,cy+y,cz+z)-.5)*1.1;if(dd>r)continue;
      const top=y/R,t=top>.55&&hb(x+cx,y,z+cz)>.45?3:top>.1?2:top>-.4?1:0;tp(cx+x,cy+y,cz+z,m,t);}};
  const trunk=(cx,cz,y0,h,w)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let z=0;z<w;z++)tp(cx+x,y0+y,cz+z,'bark',(x===0||z===0)?1:2);
    for(const [dx,dz] of [[-1,0],[w,0],[0,-1],[0,w]])for(let y=0;y<2;y++)tp(cx+(dx<0?-1:dx>=w?w:dx),y0+y,cz+(dz<0?-1:dz>=w?w:dz),'bark',0);};
  const oak=(cx,y0,cz,big)=>{const h=(big?9:7)+(rr()*3|0),m=rr()<.3?'leafA':rr()<.5?'leafB':'leaf';trunk(cx,cz,y0,h,big?3:2);
    const n=3+(rr()*3|0),R=big?4.6:3.6;blob(cx+1,y0+h+2,cz+1,R+.6,m);for(let i=0;i<n;i++){const a=rr()*6.283,dd=R*.8;blob(Math.round(cx+1+Math.cos(a)*dd),y0+h+(rr()*3|0),Math.round(cz+1+Math.sin(a)*dd),R*(.6+rr()*.25),m);}};
  const pine=(cx,y0,cz)=>{const h=3+(rr()*2|0);trunk(cx,cz,y0,h,2);const L2=4+(rr()*2|0);for(let l=0;l<L2;l++){const r=(L2-l)*1.15+1,yb=y0+h+l*2.2|0;
      for(let y=0;y<3;y++)for(let x=-Math.ceil(r);x<=Math.ceil(r)+1;x++)for(let z=-Math.ceil(r);z<=Math.ceil(r)+1;z++){const q=Math.hypot(x-.5,z-.5);if(q>r-y*.8)continue;tp(cx+x,yb+y,cz+z,'pine',y===0&&q>r-1.5?0:y===2?2:(hb(x,yb+y,z)>.8?3:1));}}};
  const bush=(cx,y0,cz)=>blob(cx,y0+1,cz,1.8+rr()*1.2,rr()<.25?'leafA':'leafB',1.4);
  const rock=(cx,y0,cz)=>{const r=1.6+rr()*2.2;for(let x=-4;x<=4;x++)for(let y=0;y<4;y++)for(let z=-4;z<=4;z++){const dd=Math.hypot(x,y*1.35,z)+(hb(cx+x,y,cz+z)-.5)*1.3;if(dd>r)continue;tp(cx+x,y0+y,cz+z,y>=2&&hb(x,y,z)>.35?'moss':'rock',y>=1?2:1);}};
  const groundY=(wx,wz)=>Hget(Math.floor(wx),Math.floor(wz))*6;
  const free=(wx,wz,pad)=>roadDist(wx,wz)>pad&&!(Math.abs(wx)<15&&Math.abs(wz)<15);
  // 숲 덩어리: 몇 군데에 모아 심고, 언덕 위에도
  const NT=TOUCH?44:80;const groves=[];for(let g=0;g<9;g++){const a=rr()*6.283,d=24+rr()*56;groves.push([Math.cos(a)*d,Math.sin(a)*d]);}
  for(let k=0,n=0;k<3000&&n<NT;k++){const gv=groves[(rr()*groves.length)|0],wx=gv[0]+(rr()-.5)*14,wz=gv[1]+(rr()-.5)*14;if(Math.hypot(wx,wz)>HR-6||!free(wx,wz,3.4))continue;n++;
    const cx=Math.round(wx*6),cz=Math.round(wz*6),y0=groundY(wx,wz);rr()<.45?pine(cx,y0,cz):oak(cx,y0,cz,rr()<.35);}
  for(let k=0,n=0;k<1500&&n<(TOUCH?22:40);k++){const a=rr()*6.283,d=16+rr()*32,wx=Math.cos(a)*d,wz=Math.sin(a)*d;if(!free(wx,wz,2.2))continue;n++;bush(Math.round(wx*6),groundY(wx,wz),Math.round(wz*6));}
  for(let k=0,n=0;k<1500&&n<(TOUCH?18:32);k++){const a=rr()*6.283,d=15+rr()*34,wx=Math.cos(a)*d,wz=Math.sin(a)*d;if(!free(wx,wz,2))continue;n++;rock(Math.round(wx*6),groundY(wx,wz),Math.round(wz*6));}
  const keys=[...TV.keys()].map(k=>k.split(',').map(Number)),pos=[],c=[];emitFaces((x,y,z)=>y<0?1:TV.get(x+','+y+','+z)||0,0,0,0,0,0,0,(x,y,z)=>[(x-OFF)/6,y/6,(z-OFF)/6],false,pos,c,keys);
  // 흔들림 무게: 땅(언덕 높이 쌍선형 = 위치에 연속)에서 0.8m 위부터 3.2m까지 0→1² — 바위·덤불·줄기 밑동은 고정
  const geo=mkGeo(pos,c),pa=geo.attributes.position.array,aw=new Float32Array(pa.length/3),gH=(x,z)=>{const X=Math.floor(x-.5),Z=Math.floor(z-.5),fx=x-.5-X,fz=z-.5-Z;return lerp(lerp(Hget(X,Z),Hget(X+1,Z),fx),lerp(Hget(X,Z+1),Hget(X+1,Z+1),fx),fz);};
  for(let i=0;i<aw.length;i++){const q=clamp((pa[i*3+1]-gH(pa[i*3],pa[i*3+2])-.8)/2.4,0,1);aw[i]=q*q;}geo.setAttribute('aWW',new THREE.BufferAttribute(aw,1));
  S.add(new THREE.Mesh(geo,windMat(true)));}
/* ---------- 하늘: 그라데이션 · 별 · 해 · 겹산 · 복셀 구름 ---------- */
{const c=document.createElement('canvas');c.width=2;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
  [[0,'#0c0f26'],[.22,'#1e2148'],[.36,'#41305e'],[.44,'#8a4a6a'],[.49,'#e07a58'],[.515,'#ffb070'],[.54,'#a85a5e'],[.6,'#4a3048'],[1,'#22182a']].forEach(([a,b])=>g.addColorStop(a,b));x.fillStyle=g;x.fillRect(0,0,2,256);S.background=new THREE.CanvasTexture(c);}
S.fog=new THREE.Fog(new THREE.Color('#4e344c'),30,135);
{const N=TOUCH?220:420,p=[],cc=[];for(let i=0;i<N;i++){const az=rr()*6.283,el=.28+Math.pow(rr(),.7)*1.2;const r=240;p.push(Math.cos(az)*Math.cos(el)*r,Math.sin(el)*r,Math.sin(az)*Math.cos(el)*r);const k=.5+rr()*.5,w=rr();cc.push(k*(w>.8?1:.8),k*(w>.8?.85:.85),k);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));
  S.add(new THREE.Points(g,new THREE.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true,fog:false,depthWrite:false})));}
const SUNP=new V3(L.x,Math.max(.06,L.y*.28),L.z).normalize().multiplyScalar(230);
{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');for(let yy=0;yy<32;yy++)for(let xx=0;xx<32;xx++){const d=Math.hypot(xx-15.5,yy-15.5);if(d>14)continue;x.fillStyle=d>12?'#ffb070':d>9?'#ffd08a':'#fff0c8';x.fillRect(xx,yy,1,1);}
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,fog:false,depthWrite:false,transparent:true}));sp.position.copy(SUNP);sp.scale.setScalar(22);S.add(sp);
  const g1=glow(SUNP.clone().multiplyScalar(.98),'#ff8a48',120);g1.material.fog=false;g1.material.opacity=.55;const g2=glow(SUNP.clone().multiplyScalar(.98),'#ffcc88',46);g2.material.fog=false;}
// 겹산 실루엣: 원통 안쪽에 계단 능선 3겹 (멀수록 안개 보라)
{const Wc=2048,Hc=256,c=document.createElement('canvas');c.width=Wc;c.height=Hc;const x=c.getContext('2d');
  const layers=[{c:'#8a5a74',b:120,a:70,f:.006,s:11},{c:'#5e3e5c',b:150,a:62,f:.011,s:12},{c:'#3a2a42',b:186,a:48,f:.02,s:13}];
  for(const Ly of layers){x.fillStyle=Ly.c;for(let px=0;px<Wc;px+=4){const u=px/Wc*Math.PI*2,n=fbm(Math.cos(u)*Ly.f*Wc/6.283+20,Math.sin(u)*Ly.f*Wc/6.283,Ly.s),top=Math.round((Ly.b-n*Ly.a)/4)*4;x.fillRect(px,top,4,Hc-top);}
    // 멀리 보이는 성채 실루엣 몇 개
    if(Ly.s===12)for(let k=0;k<3;k++){const px=((rr()*Wc/4)|0)*4,u=px/Wc*Math.PI*2,top=Math.round((Ly.b-fbm(Math.cos(u)*Ly.f*Wc/6.283+20,Math.sin(u)*Ly.f*Wc/6.283,Ly.s)*Ly.a)/4)*4;
      x.fillRect(px,top-28,12,28);x.fillRect(px+16,top-40,8,40);x.fillRect(px+28,top-20,16,20);for(let q=0;q<3;q++)x.fillRect(px+q*4,top-32,2,4);x.fillStyle='#ffb060';x.fillRect(px+18,top-30,2,2);x.fillStyle=Ly.c;}}
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.wrapS=THREE.RepeatWrapping;
  const m=new THREE.Mesh(new THREE.CylinderGeometry(225,225,90,64,1,true),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,transparent:true,fog:false,depthWrite:false}));m.position.y=27;m.renderOrder=-2;S.add(m);}
// 복셀 구름: 아래는 노을빛, 위는 보라 그늘. 두 겹으로 흐름 (A03: 먼 겹 0.12°/s · 가까운 겹 0.24°/s = 퀘이크 하늘 2:1 시차, 판 시계에 맞춰 협동도 같은 하늘)
const CLOUD=[];
{const TVs=[new Map(),new Map()];const NCl=TOUCH?5:8;
  for(let k=0;k<NCl;k++){const a=rr()*6.283,d=120+rr()*80,TV=TVs[d<160?1:0],tp=(x,y,z,t)=>TV.set(x+','+y+','+z,MI.cloud*4+t+1),cx=Math.round(Math.cos(a)*d/3),cz=Math.round(Math.sin(a)*d/3),cy=Math.round((48+rr()*30)/3),len=4+rr()*6;
    for(let b=0;b<5;b++){const bx=cx+Math.round((rr()-.5)*len*1.6),bz=cz+Math.round((rr()-.5)*len*.6),r=2+rr()*3;for(let x=-6;x<=6;x++)for(let y=-2;y<=3;y++)for(let z=-6;z<=6;z++){if(Math.hypot(x,y*1.8,z*1.3)>r)continue;tp(bx+x,cy+y,bz+z,y<=-1?3:y===0?2:y===1?1:0);}}}
  for(const TV of TVs){const keys=[...TV.keys()].map(k=>k.split(',').map(Number)),pos=[],c=[];emitFaces((x,y,z)=>TV.get(x+','+y+','+z)||0,0,0,0,0,0,0,(x,y,z)=>[x*3,y*3,z*3],false,pos,c,keys);
    const g=mkGeo(pos,c);if(!g){CLOUD.push(null);continue;}const m=new THREE.Mesh(g,vmatNF);m.renderOrder=-1;S.add(m);CLOUD.push(m);}}
/* ---------- 깃발·걸개 (A04) + 코어 숨쉬기·피격 (C5): 성 복셀 메시(W.vmat) 정점·조각 셰이더 ----------
   깃발 = 장대에 묶인 진행파 z=A·u^1.3·sin(2π(f·t−u/1.2λ)) (Godot 깃발 셰이더 · 유니티 Shader Graph UV 마스크), 1/32m 단위로 끊어 도트 느낌.
   걸개 = 마인크래프트 배너 공식 π/100·(1.25−cos(π/50·(틱+위치해시))) → 0.45°~4.05°, 5초 주기. 코어 = 0.25Hz 밝기 ±5%, 맞으면 1.03 펀치(k400 ζ.5) */
const FA=[],FB=[],FC=[];for(let i=0;i<6;i++){FA.push(new THREE.Vector4());FB.push(new THREE.Vector4());FC.push(new THREE.Vector4());}
const VU={uWT:WU.uWT,uFA:{value:FA},uFB:{value:FB},uFC:{value:FC},uFN:{value:0},uFP:{value:0},uFAm:{value:.05},uCo:{value:new THREE.Vector4()},uCo2:{value:new THREE.Vector4()}};
const CLOTHV='for(int i=0;i<6;i++){if(float(i)>=uFN)break;vec4 A=uFA[i],B=uFB[i],C=uFC[i];vec2 r=position.xz-A.xy,n=vec2(-B.y,B.x);float u=dot(r,B.xy)/B.z;'+
  'if(u<-.04||u>1.08||position.y<A.z-.04||position.y>A.w+.04||abs(dot(r,n))>B.w)continue;'+
  'if(C.x<.5){float uu=clamp(u,0.,1.),z=uFAm*pow(uu,1.3)*sin(uFP-5.236*uu+C.y);z=floor(z*32.+.5)/32.;transformed.xz+=n*z;transformed.y+=.3*z*uu;}'+
  'else{float dd=max(0.,A.w-position.y),th=.031416*(1.25-cos(.062832*(uWT*20.+C.y)));transformed.xz+=n*(C.z*dd*sin(th));transformed.y+=dd*(1.-cos(th));}}'+
  '{vec2 cq=abs(position.xz);float ck=(1.-smoothstep(1.05,1.45,max(cq.x,cq.y)))*(1.-smoothstep(2.6,3.,position.y))*smoothstep(0.,.15,position.y);vCoK=ck;transformed.xz=transformed.xz*(1.+uCo.y*ck)+uCo.zw*ck;transformed.y*=1.+uCo.y*ck;}';
const COREF='{float k=vCoK;vec3 c=gl_FragColor.rgb*(1.+uCo.x*k);c=mix(c,vec3(dot(c,vec3(.299,.587,.114))),uCo2.y*k);gl_FragColor.rgb=mix(c,vec3(.914,.894,.855),uCo2.x*k);}';
{const m=W.vmat,prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,VU);
  sh.vertexShader='uniform float uWT,uFN,uFP,uFAm;uniform vec4 uFA[6],uFB[6],uFC[6],uCo;varying float vCoK;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+CLOTHV);
  sh.fragmentShader='uniform vec4 uCo,uCo2;varying float vCoK;\n'+sh.fragmentShader.replace('#include <fog_fragment>',COREF+'\n#include <fog_fragment>');};
  const pk=m.customProgramCacheKey;m.customProgramCacheKey=()=>pk.call(m)+'|cloth';m.needsUpdate=true;}
// 성 틀(W.CVOX)에서 포인트 색 천(acc2~5·캔버스) 덩어리를 찾아 얇고 넓으면 천으로: 본부 위 = 깃발, 나머지 = 걸개. 요새가 새로 지어질 때만 다시 찾음
let clothKey=null;
function scanCloth(){const lb=window.FORT&&FORT.last;if(!lb||lb===clothKey)return;clothKey=lb;const acc=new Set();for(const n of ['g_acc2','g_acc3','g_acc4','g_acc5','g_canvas'])if(W.MI[n]!=null)acc.add(W.MI[n]);
  const P=new Map(),NX=W.NX,NZ=W.NZ;for(const [i,t] of W.CVOX){const arr=t&&t.v;if(!arr)continue;const cx=i%NX,cz=Math.floor(i/NX)%NZ,cy=Math.floor(i/(NX*NZ));
    for(let q=0;q<216;q++){const v=arr[q];if(!v||!acc.has((v-1)>>2))continue;const gx=cx*6+q%6,gz=cz*6+Math.floor(q/6)%6,gy=cy*6+Math.floor(q/36);if(!W.VOX[W.I(gx,gy,gz)])continue;P.set(gx+gy*400+gz*160000,gx);}}
  const seen=new Set(),list=[];
  for(const k0 of P.keys()){if(seen.has(k0))continue;seen.add(k0);const st=[k0];let n=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
    while(st.length){const k=st.pop(),x=k%400,y=Math.floor(k/400)%400,z=Math.floor(k/160000);n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;
      for(const d of [1,-1,400,-400,160000,-160000]){const nk=k+d;if(P.has(nk)&&!seen.has(nk)){seen.add(nk);st.push(nk);}}}
    const ex=(x1-x0+1)*F,ey=(y1-y0+1)*F,ez=(z1-z0+1)*F,thin=Math.min(ex,ez),lng=Math.max(ex,ez);if(thin>.55||lng<.5||ey<.4||thin>lng*.45)continue;// 1단계 칠 칸 0.25m라 천이 두 칸(0.5m) 두께로 옮겨지기도 함
    const wx0=(x0-OX)*F,wx1=(x1+1-OX)*F,wz0=(z0-OZ)*F,wz1=(z1+1-OZ)*F,cxw=(wx0+wx1)/2,czw=(wz0+wz1)/2,flag=Math.hypot(cxw,czw)<3.2&&y0*F>2.8,alongX=ex>ez;
    let ax,az,dx,dz;if(alongX){az=czw;dz=0;if(Math.abs(wx0)<=Math.abs(wx1)||!flag){ax=wx0;dx=1;}else{ax=wx1;dx=-1;}}else{ax=cxw;dx=0;if(Math.abs(wz0)<=Math.abs(wz1)||!flag){az=wz0;dz=1;}else{az=wz1;dz=-1;}}
    const nx=-dz,nz=dx;list.push({n,a:[ax,az,y0*F,(y1+1)*F],b:[dx,dz,lng,thin/2+.06],c:[flag?0:1,flag?Math.random()*6.28:((7*x0+9*y0+13*z0)%100),Math.sign(cxw*nx+czw*nz)||1,0]});}
  list.sort((p,q)=>q.n-p.n);const L=list.slice(0,6);L.forEach((o,i)=>{FA[i].set(...o.a);FB[i].set(...o.b);FC[i].set(...o.c);});VU.uFN.value=L.length;return L;}
/* ---------- 먼지 티끌 (A05): Source func_dustmotes 수명 알파 sin 곡선(튀지 않게) · 마인크래프트 재 입자 저밀도 · 노을 역광. 1~2화소, 12m 밖은 숨김 ---------- */
const DN=TOUCH?24:48,dP=new Float32Array(DN*3),dA=new Float32Array(DN),dC=new Float32Array(DN*3),dV=new Float32Array(DN*3),dT=new Float32Array(DN),dL=new Float32Array(DN);
const dG=new THREE.BufferGeometry();dG.setAttribute('position',new THREE.BufferAttribute(dP,3));dG.setAttribute('aA',new THREE.BufferAttribute(dA,1));dG.setAttribute('color',new THREE.BufferAttribute(dC,3));
const dM=new THREE.ShaderMaterial({uniforms:{uPx:{value:1}},vertexColors:true,transparent:true,depthWrite:false,
  vertexShader:'attribute float aA;varying float vA;varying vec3 vC;uniform float uPx;void main(){vA=aA;vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(-mv.z<6.?2.:1.);}',
  fragmentShader:'varying float vA;varying vec3 vC;void main(){gl_FragColor=vec4(vC,vA);}'});
{const p=new THREE.Points(dG,dM);p.frustumCulled=false;S.add(p);}
function moteSpawn(i,cp){const a=rr()*6.283,r=1.5+rr()*8.5;dP[i*3]=cp.x+Math.cos(a)*r;dP[i*3+1]=Math.max(.3,cp.y-1.2+rr()*2.8);dP[i*3+2]=cp.z+Math.sin(a)*r;dT[i]=0;dL[i]=4+rr()*3;
  dV[i*3]=(rr()-.5)*.08+WD.x*.03;dV[i*3+1]=(rr()-.5)*.08-.01;dV[i*3+2]=(rr()-.5)*.08+WD.y*.03;let tc=false;for(const t of TORCH){const g=t.g&&t.g.position;if(g&&Math.abs(g.x-dP[i*3])+Math.abs(g.z-dP[i*3+2])<3){tc=true;break;}}
  dC[i*3]=tc?.878:.902;dC[i*3+1]=tc?.627:.839;dC[i*3+2]=tc?.439:.69;if(!tc&&(window.SMOGL||0)>.3){dC[i*3]=.6;dC[i*3+1]=.62;dC[i*3+2]=.4;}}
/* ---------- 노을 빛 (A06): 레이드 시작 2초에 걸쳐 주변광 −8% · 안개 +10%, 끝나면 4초에 복귀 · 보스 3초에 #5B4A66 · 판이 갈수록 골든아워 → 블루아워 ---------- */
const F0={c:S.fog.color.clone(),n:S.fog.near,f:S.fog.far},BLUE=new THREE.Color('#3E4A6B'),BOSSC=new THREE.Color('#5B4A66'),SMOG=new THREE.Color('#3a3a22');let smL=0,smEl=null;
const CO={p:0,v:0,tint:0,sh:0,smk:0,cd:0};let fPh=0,clothT=0,raidL=0,bossL=0,bossT=0,bossOn=false,cPh=0;const tv=new V3();
function coreHit(){if(CO.cd>0)return;CO.cd=.1;CO.p=.03;CO.v=0;CO.tint=.06;CO.sh=.12;const G=window.GM&&GM.G,hk=G?G.core.hp/G.core.max:1;
  if(hk<.67&&hk>=.34){tv.set((rr()-.5)*1.6,2.4,(rr()-.5)*1.6);W.debris(tv,new V3((rr()-.5)*2,1.5,(rr()-.5)*2),.08,[.42,.38,.35],1.2,14);}}
function tickAmb(dt,time){const gm=window.GM,G=gm&&gm.G,mt=G&&G.time?G.time:time;WU.uWT.value=time;if(gm&&gm.pl)WU.uPP.value.copy(gm.pl.p);
  if(CLOUD[0])CLOUD[0].rotation.y=mt*.0020944;if(CLOUD[1])CLOUD[1].rotation.y=mt*.0041888;
  {const n=.5+.3*Math.sin(.5712*time)+.2*Math.sin(.9378*time+1.3),g=sst(.55,1,n);fPh=(fPh+6.2832*(.9+.7*g)*dt)%6.2832;VU.uFP.value=fPh;VU.uFAm.value=.05+.06*g;}// 깃발 0.9→1.6Hz · 0.05→0.11m (돌풍)
  if((clothT-=dt)<=0){clothT=2;scanCloth();}
  const raid=!!G&&G.phase==='raid';raidL=clamp(raidL+(raid?dt/2:-dt/4),0,1);if((bossT-=dt)<=0){bossT=.5;bossOn=!!(gm&&gm.EN&&gm.EN.some(e=>!e.dead&&e.boss));}bossL=clamp(bossL+(bossOn?dt:-dt)/3,0,1);
  const rk=sst(0,1,raidL),bk=sst(0,1,bossL),mp=G&&window.D&&D.MAXW?clamp((G.wave-1)/Math.max(1,D.MAXW-1),0,1):0;
  {const po=gm&&gm.pl,on=!!(po&&po.out&&G&&G.phase!=='menu'&&G.phase!=='over'),tg=on?.75+.25*Math.min(1,(po.outT||0)/30):0;smL+=(tg-smL)*Math.min(1,dt*(on?1.2:2));window.SMOGL=smL;
   if(!smEl)smEl=document.getElementById('smog');if(smEl){const o=smL.toFixed(3);if(smEl.style.opacity!==o)smEl.style.opacity=o;}}
  W.vmat.color.setScalar(1-.08*rk-.06*mp-.3*smL);S.fog.near=F0.n*(1-.1*rk)*(1-.85*smL);S.fog.far=F0.f*(1-.1*rk)*(1-.6*smL);S.fog.color.copy(F0.c).lerp(BLUE,.35*mp).lerp(BOSSC,.6*bk).lerp(SMOG,.85*smL);
  if(G&&G.core){const hk=clamp(G.core.hp/G.core.max,0,1);cPh=(cPh+6.2832*(hk>.67?.25:hk>.34?.4:1)*dt)%6.2832;CO.cd-=dt;CO.v+=(-400*CO.p-20*CO.v)*dt;CO.p+=CO.v*dt;CO.tint-=dt;CO.sh-=dt;
    const u=VU.uCo.value;u.x=.05*Math.sin(cPh);u.y=CO.p;if(CO.sh>0){u.z=(rr()*2-1)*.02;u.w=(rr()*2-1)*.02;}else u.z=u.w=0;VU.uCo2.value.set(CO.tint>0?.35:0,hk<.34?.4:0,0,0);
    if(hk<.34&&G.phase!=='menu'){CO.smk+=dt*2;while(CO.smk>=1){CO.smk--;tv.set((rr()-.5)*1.4,2.3,(rr()-.5)*1.4);W.debris(tv,new V3((rr()-.5)*.2,.4,(rr()-.5)*.2),.1,[.35,.31,.27],1.2,-.3);}}}
  const cp=W.cam.position;dM.uniforms.uPx.value=W.R.getPixelRatio();
  for(let i=0;i<DN;i++){dT[i]+=dt;const dx=dP[i*3]-cp.x,dz=dP[i*3+2]-cp.z,dd=Math.hypot(dx,dz);if(dT[i]>=dL[i]||dd>12||!dL[i]){moteSpawn(i,cp);continue;}
    dP[i*3]+=dV[i*3]*dt;dP[i*3+1]+=dV[i*3+1]*dt;dP[i*3+2]+=dV[i*3+2]*dt;dA[i]=.35*(1+1.4*(window.SMOGL||0))*(.5-.5*Math.cos(6.2832*dT[i]/dL[i]))*(1-sst(9,12,dd));}
  dG.attributes.position.needsUpdate=true;dG.attributes.aA.needsUpdate=true;dG.attributes.color.needsUpdate=true;}
/* ---------- 횃불: 탑 꼭대기 칸에 붙음 (칸이 사라지면 같이 꺼짐) ---------- */
const TORCH=[];
/* 횃불 (refs_world 20: 불꽃 깜빡임 f≈1.5/√D → 지름 0.08m면 5Hz · 계단식 불꽃 10fps · Teardown 발광 0 · Warden 불꽃)
   무광 큐브 3단(0.10/0.07/0.04, #F6B44B/#E8742A/#B8441F) · 통째 ±8° 5Hz 흔들 · 빛 ±10%(번쩍임 없음) · 연기 0.6초 · 불티 2초
   근처 폭발 → 25° 반대로 300ms 기울었다 3Hz 스프링 복귀 · 칸이 부서지면 막대째 떨어지고 땅에 닿으면 불이 400ms에 꺼짐 */
const TFG=[new THREE.BoxGeometry(.1,.1,.1),new THREE.BoxGeometry(.07,.07,.07),new THREE.BoxGeometry(.04,.04,.04)],TFM=['#F6B44B','#E8742A','#B8441F'].map(c=>new THREE.MeshBasicMaterial({color:c})),TSG=new THREE.BoxGeometry(.05,.62,.05),TSM=new THREE.MeshBasicMaterial({color:0x5c3a1e}),fr1=v=>{const s=Math.sin(v*12.9898)*43758.5453;return s-Math.floor(s);};
function addTorch(cx,cy,cz){const p=W.cellCenter(cx,cy,cz).add(new V3(0,.45,0)),g=glow(p,'#ffa040',1.1);g.material.opacity=.4;const lamp={p:[p.x/F+OX,p.y/F,p.z/F+OZ],c:[1.6,.8,.3],r:42};W.LAMPS.push(lamp);
  const fl=new THREE.Group(),st=new THREE.Mesh(TSG,TSM);st.position.y=-.36;fl.add(st);const cubes=TFG.map((G,k)=>{const m=new THREE.Mesh(G,TFM[k]);m.position.y=[0,.08,.14][k];fl.add(m);return m;});fl.position.copy(p);S.add(fl);
  TORCH.push({cx,cy:cy-1,cz,g,fl,cubes,lamp,ph:rr()*6,lean:0,lv:0,lx:0,lz:0,hold:0,sm:Math.random()*.6,em:Math.random()*2});}
function clearTorches(){for(const t of TORCH){if(t.g)S.remove(t.g);S.remove(t.fl);const i=W.LAMPS.indexOf(t.lamp);if(i>=0)W.LAMPS.splice(i,1);}TORCH.length=0;}
function blastTorches(p,r){for(const t of TORCH){if(t.fall)continue;const dx=t.fl.position.x-p.x,dz=t.fl.position.z-p.z,d=Math.hypot(dx,dz);if(d>r*2.5+2||d<.01)continue;t.lx=dx/d;t.lz=dz/d;t.lean=.44;t.lv=0;t.hold=.3;}}
const TW=2*Math.PI*3,smC=W.hx?W.hx('#6E6963'):[.43,.41,.39];
function tickTorch(t,dt,time){const fl=t.fl;
  if(t.fall){const f=t.fall;if(f.out<0){f.vy-=9.81*dt;fl.position.x+=f.vx*dt;fl.position.y+=f.vy*dt;fl.position.z+=f.vz*dt;fl.rotation.x+=f.w*dt;fl.rotation.z+=f.w*.6*dt;
      if(fl.position.y<.08||W.solid(Math.floor(fl.position.x/F)+OX,Math.floor((fl.position.y-.12)/F),Math.floor(fl.position.z/F)+OZ)){f.out=0;fl.rotation.set(Math.PI/2,fl.rotation.y,0);}return true;}
    f.out+=dt;const s=Math.max(0,1-f.out/.4);for(const c of t.cubes)c.scale.setScalar(s);return f.out<.4;}
  if(!W.CMAT[W.ci(t.cx,t.cy,t.cz)]){S.remove(t.g);t.g.material.dispose();t.g=null;const j=W.LAMPS.indexOf(t.lamp);if(j>=0)W.LAMPS.splice(j,1);t.fall={vy:1.2,vx:(Math.random()-.5)*1.4,vz:(Math.random()-.5)*1.4,w:5+Math.random()*4,out:-1};return true;}
  t.g.scale.setScalar(1.1*(1+.1*Math.sin(time*31.4+t.ph)));
  if(t.hold>0)t.hold-=dt;else{t.lv+=(-t.lean*TW*TW-2*.5*TW*t.lv)*dt;t.lean+=t.lv*dt;}
  const sw=.14*Math.sin(time*31.4+t.ph);fl.rotation.set(t.lz*t.lean+sw*.35,0,-t.lx*t.lean+sw);
  const q=Math.floor(time*10);t.cubes.forEach((c,k)=>{c.scale.setScalar(.8+.4*fr1(q+k*3.7+t.ph));c.position.y=[0,.08,.14][k]+.025*fr1(q*1.3+k+t.ph);});
  if((t.sm-=dt)<=0){t.sm=.6;W.debris(fl.position.clone().setY(fl.position.y+.2),new THREE.Vector3((Math.random()-.5)*.1,.5,(Math.random()-.5)*.1),.06,smC,1.2,0,null,{k:1,dr:.5,gr:1.5});}
  if((t.em-=dt)<=0){t.em=2;W.debris(fl.position.clone().setY(fl.position.y+.15),new THREE.Vector3((Math.random()-.5)*.6,1,(Math.random()-.5)*.6),.03,[.91,.45,.16],1,0,null,{k:1,dr:.5,gr:1,ramp:'ember'});}
  return true;}
function tick(dt,time){tickAmb(dt,time);shT-=dt;if(shDirty&&shT<=0){shDirty=false;shT=1.5;bakeShadow();}
  for(let i=TORCH.length;i--;){const t=TORCH[i];if(!tickTorch(t,dt,time)){S.remove(t.fl);TORCH.splice(i,1);}}}
return {tick,coreHit,scanCloth,addTorch,clearTorches,blastTorches,bakeShadow,hillH,roadDist,get shDirty(){return shDirty;},set shDirty(v){shDirty=v;}};})();
