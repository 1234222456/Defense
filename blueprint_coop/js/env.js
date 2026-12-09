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
/* ---------- 언덕: 44m부터 솟는 분지, 길 자리는 골짜기 ---------- */
const HR=TOUCH?88:100;
function hillH(x,z){const r=Math.hypot(x,z);if(r<50)return 0;const rd=roadDist(x,z),pass=sst(3.5,13,rd);
  const base=sst(52,82,r)*(2+7*fbm(x/22+9,z/22,3))+sst(74,100,r)*7*vn(x/12,z/12,8);return Math.max(0,Math.floor(base*pass));}
const HM=new Map(),hk=(x,z)=>x*1000+z,Hget=(x,z)=>{const k=hk(x,z);let v=HM.get(k);if(v===undefined){v=hillH(x+.5,z+.5);HM.set(k,v);}return v;};
{const OFF=3000,list=[],pos=[],c=[];
  for(let z=-HR;z<HR;z++)for(let x=-HR;x<HR;x++){const r=Math.hypot(x,z);if(r<49||r>HR)continue;const h=Hget(x,z);if(!h)continue;
    const lo=Math.min(Hget(x+1,z),Hget(x-1,z),Hget(x,z+1),Hget(x,z-1));for(let y=Math.max(0,lo-1);y<h;y++)list.push([x+OFF,y,z+OFF]);}
  const get=(x,y,z)=>{x-=OFF;z-=OFF;if(y<0)return 1;const h=Hget(x,z);if(y>=h)return 0;const d=h-1-y,p=fbm(x/14,z/14,4);
    if(d===0){const m=p>.7?'grassA':p<.45?'moss':'grass',n=fbm(x/5,z/5,5)*.8+hb(x,z,5)*.2;return MI[m]*4+(n>.66?3:n>.5?2:n>.34?1:0)+1;}
    if(d<=1)return MI.dirt*4+(hb(x,y,z)>.5?1:0)+1;return MI.cliff*4+((y+((hb(x>>2,0,z>>2)*3)|0))%3)+1;};
  emitFaces(get,0,0,0,0,0,0,(x,y,z)=>[x-OFF,y-.02,z-OFF],false,pos,c,list);S.add(new THREE.Mesh(mkGeo(pos,c),W.vmat));}
/* ---------- 풀밭 텍스처 (112m, 1/8m 도트) ---------- */
const GW=112,TX=.125,GN=GW/TX;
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
  if(pos.length)S.add(new THREE.Mesh(mkGeo(pos,c),W.vmat));}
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
  const NT=TOUCH?44:80;const groves=[];for(let g=0;g<9;g++){const a=rr()*6.283,d=24+rr()*30;groves.push([Math.cos(a)*d,Math.sin(a)*d]);}
  for(let k=0,n=0;k<3000&&n<NT;k++){const gv=groves[(rr()*groves.length)|0],wx=gv[0]+(rr()-.5)*14,wz=gv[1]+(rr()-.5)*14;if(Math.hypot(wx,wz)>HR-6||!free(wx,wz,3.4))continue;n++;
    const cx=Math.round(wx*6),cz=Math.round(wz*6),y0=groundY(wx,wz);rr()<.45?pine(cx,y0,cz):oak(cx,y0,cz,rr()<.35);}
  for(let k=0,n=0;k<1500&&n<(TOUCH?22:40);k++){const a=rr()*6.283,d=16+rr()*32,wx=Math.cos(a)*d,wz=Math.sin(a)*d;if(!free(wx,wz,2.2))continue;n++;bush(Math.round(wx*6),groundY(wx,wz),Math.round(wz*6));}
  for(let k=0,n=0;k<1500&&n<(TOUCH?18:32);k++){const a=rr()*6.283,d=15+rr()*34,wx=Math.cos(a)*d,wz=Math.sin(a)*d;if(!free(wx,wz,2))continue;n++;rock(Math.round(wx*6),groundY(wx,wz),Math.round(wz*6));}
  const keys=[...TV.keys()].map(k=>k.split(',').map(Number)),pos=[],c=[];emitFaces((x,y,z)=>y<0?1:TV.get(x+','+y+','+z)||0,0,0,0,0,0,0,(x,y,z)=>[(x-OFF)/6,y/6,(z-OFF)/6],false,pos,c,keys);
  S.add(new THREE.Mesh(mkGeo(pos,c),W.vmat));}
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
// 복셀 구름: 아래는 노을빛, 위는 보라 그늘
{const TV=new Map(),tp=(x,y,z,t)=>TV.set(x+','+y+','+z,MI.cloud*4+t+1);const NCl=TOUCH?5:8;
  for(let k=0;k<NCl;k++){const a=rr()*6.283,d=120+rr()*80,cx=Math.round(Math.cos(a)*d/3),cz=Math.round(Math.sin(a)*d/3),cy=Math.round((48+rr()*30)/3),len=4+rr()*6;
    for(let b=0;b<5;b++){const bx=cx+Math.round((rr()-.5)*len*1.6),bz=cz+Math.round((rr()-.5)*len*.6),r=2+rr()*3;for(let x=-6;x<=6;x++)for(let y=-2;y<=3;y++)for(let z=-6;z<=6;z++){if(Math.hypot(x,y*1.8,z*1.3)>r)continue;tp(bx+x,cy+y,bz+z,y<=-1?3:y===0?2:y===1?1:0);}}}
  const keys=[...TV.keys()].map(k=>k.split(',').map(Number)),pos=[],c=[];emitFaces((x,y,z)=>TV.get(x+','+y+','+z)||0,0,0,0,0,0,0,(x,y,z)=>[x*3,y*3,z*3],false,pos,c,keys);
  const m=new THREE.Mesh(mkGeo(pos,c),vmatNF);m.renderOrder=-1;S.add(m);}
/* ---------- 횃불: 탑 꼭대기 칸에 붙음 (칸이 사라지면 같이 꺼짐) ---------- */
const TORCH=[];
function addTorch(cx,cy,cz){const p=W.cellCenter(cx,cy,cz).add(new V3(0,.45,0)),g=glow(p,'#ffa040',1.6),g2=glow(p,'#ffe0a0',.5);const lamp={p:[p.x/F+OX,p.y/F,p.z/F+OZ],c:[1.6,.8,.3],r:42};W.LAMPS.push(lamp);
  const fl=new THREE.Mesh(new THREE.BoxGeometry(.08,.16,.08),new THREE.MeshBasicMaterial({color:0xffc060}));fl.position.copy(p);S.add(fl);TORCH.push({cx,cy:cy-1,cz,g,g2,fl,lamp,ph:rr()*6});}
function clearTorches(){for(const t of TORCH){S.remove(t.g);S.remove(t.g2);S.remove(t.fl);const i=W.LAMPS.indexOf(t.lamp);if(i>=0)W.LAMPS.splice(i,1);}TORCH.length=0;}
function tick(dt,time){shT-=dt;if(shDirty&&shT<=0){shDirty=false;shT=1.5;bakeShadow();}
  for(let i=TORCH.length;i--;){const t=TORCH[i];if(!W.CMAT[W.ci(t.cx,t.cy,t.cz)]){S.remove(t.g);S.remove(t.g2);S.remove(t.fl);const j=W.LAMPS.indexOf(t.lamp);if(j>=0)W.LAMPS.splice(j,1);TORCH.splice(i,1);continue;}
    const f=1+Math.sin(time*11+t.ph)*.08+Math.sin(time*23+t.ph*2)*.06;t.g.scale.setScalar(1.6*f);t.g2.scale.setScalar(.5*f);t.fl.scale.y=f;}}
return {tick,addTorch,clearTorches,bakeShadow,hillH,roadDist,get shDirty(){return shDirty;},set shDirty(v){shDirty=v;}};})();
