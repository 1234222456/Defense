/* 조각 뽑기 3D 무대 (window.G3D) — 레퍼런스(카드팩 개봉 UX 6단계 · 원신/스타레일 뽑기 색 문법)대로
   ① 손잡이 돌리기 → ② 짧은 소환(카메라가 배출구로 다가가고 돔이 최고 등급 색으로 물듦 = 미리보기)
   ③ 캡슐을 하나씩 무대 가운데서: 일반은 빨리, 고급·전설은 흔들림·빛·화면 번쩍 → ④ 결과 카드(HTML)는 bench.js 가 그림.
   등급은 3단계만: 일반(꽝·2·3칸) 하양·하늘 / 고급(4칸) 보라 / 전설(5칸·황금) 금. 복셀 색은 무작위 노이즈 없이 면 음영만. */
window.G3D=(function(){'use strict';
const V3=THREE.Vector3,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),ease=t=>1-Math.pow(1-t,3),eio=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,back=t=>{const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const cube=new THREE.BoxGeometry(1,1,1);
let rays,motes=[],veil,R=null,S,C,cv,mach,crank,dome,domeCaps=[],domeLight,deb,DEB=[],time=0,raf=0,on=false,glowTex,floorGlow;
const TIER=[{c:'#cfe6ff',g:'#9fd0ff'},{c:'#c08cff',g:'#b070ff'},{c:'#ffd23a',g:'#ffc020'}];
/* ---------- 복셀 묶음 ---------- */
function vox(list,size,mat){const m=new THREE.InstancedMesh(cube,mat||new THREE.MeshLambertMaterial(),list.length),o=new THREE.Object3D(),c=new THREE.Color();
  list.forEach((v,i)=>{o.position.set(v[0]*size,v[1]*size,v[2]*size);o.scale.setScalar(size);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(v[3]));});
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;return m;}
const disc=(L,y,r0,r1,col)=>{const n=Math.ceil(r1);for(let x=-n;x<=n;x++)for(let z=-n;z<=n;z++){const d=Math.hypot(x,z);if(d<=r1&&d>r0)L.push([x,y,z,typeof col==='function'?col(x,z,d):col]);}};
/* ---------- 잘게 나눈 복셀 만들기: 모양 함수(x,y,z → 색 | null)를 h 간격으로 찍고, 겉면만 남김 ---------- */
function sample(x0,x1,y0,y1,z0,z1,h,fn){const L=[],nx=Math.round((x1-x0)/h),ny=Math.round((y1-y0)/h),nz=Math.round((z1-z0)/h),key=(i,j,k)=>i+'|'+j+'|'+k,cache=new Map();
  const at=(i,j,k)=>{const kk=key(i,j,k);let v=cache.get(kk);if(v===undefined){v=(i<0||j<0||k<0||i>nx||j>ny||k>nz)?null:fn(x0+i*h,y0+j*h,z0+k*h);cache.set(kk,v);}return v;};
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)for(let k=0;k<=nz;k++){const c=at(i,j,k);if(!c)continue;if(at(i+1,j,k)&&at(i-1,j,k)&&at(i,j+1,k)&&at(i,j-1,k)&&at(i,j,k+1)&&at(i,j,k-1))continue;L.push([(x0+i*h)/h,(y0+j*h)/h,(z0+k*h)/h,c]);}
  return vox(L,h);}
const mix=(a,b,k)=>{const c=new THREE.Color(a).lerp(new THREE.Color(b),Math.max(0,Math.min(1,k)));return '#'+c.getHexString();};
/* ---------- 기계 (잘게: 0.4 칸) ---------- */
function buildMachine(){const g=new THREE.Group(),H=.4;const RED='#c23a28',RED2='#9a2a1a',GOLD='#e8b04a',GOLD2='#b8842e',GOLD3='#f8d886',BASE='#2b2034',BASE2='#463656';
  const bodyR=y=>4.9-y*.09;
  g.add(sample(-7,7,-1.6,9.6,-7,7.4,H,(x,y,z)=>{const d=Math.hypot(x,z),a=Math.atan2(z,x);
    if(y<-.4){if(d>6.6)return null;const top=y>-.8;return d>5.9?(top?BASE2:mix(BASE2,BASE,.5)):(top&&d>5.5?'#5a4468':BASE);}// 받침
    if(y<.6){if(d>5.7)return null;return d>5.2?(y>.2?GOLD3:GOLD):GOLD2;}// 금 받침테
    if(y<7.6){const R=bodyR(y);// 몸통 + 앞판·배출구
      const inPlate=z>0&&Math.abs(x)<=2.2&&y>=3.6&&y<=7.3,inChute=z>0&&Math.abs(x)<=1.3&&y>=.6&&y<=3.3;
      if(inChute&&z<=R+1.1&&z>=R-1.2){const hole=Math.abs(x)<=.7&&y>=1.2&&y<=2.6;if(hole)return z>R+.5?null:'#0e0608';const lip=y<1.1;return lip?GOLD3:Math.abs(x)>1||y>2.9?GOLD:GOLD2;}
      if(inPlate&&z<=R+.4&&z>=R-1){const fr=Math.abs(x)>1.8||y<4||y>6.9;return fr?GOLD:mix('#7a1c14','#5a120c',(y-3.6)/3.7);}
      if(d>R||d<R-1.2)return null;const band=y<1.4||y>6.8;if(band)return y<1||y>7.2?GOLD3:GOLD;
      const seg=((a+Math.PI)/(Math.PI*2)*18|0)%2;return mix(seg?RED:RED2,'#000',.18*(1-(y-1.4)/5.4)*.6);}
    if(y<8.6)return d<=3.1?(d>2.6?GOLD:GOLD2):null;// 목
    return d<=4.7&&d>2.4?(y>9.2?GOLD3:GOLD):null;}));// 돔 받침테
  // 금 뚜껑: 매끈한 금 돔(전설 캡슐과 같은 재질) + 새김 테 + 꼭대기 붉은 보석(돎)
  {const cap=new THREE.Group(),GD=toon('#f0b830',1,1,.6),DG=toon('#b07818',1,.8,.2);
   addM(cap,new THREE.SphereGeometry(4.4,40,16,0,Math.PI*2,0,Math.PI/2),GD,m=>m.scale.y=.72);
   addM(cap,new THREE.CylinderGeometry(4.55,4.55,.5,48),DG,m=>m.position.y=-.05);
   addM(cap,new THREE.TorusGeometry(2.7,.13,8,48),DG,m=>{m.rotation.x=Math.PI/2;m.position.y=2.3;});
   addM(cap,new THREE.CylinderGeometry(.38,.6,.9,12),GD,m=>m.position.y=3.35);
   g.userData.capStar=addM(cap,new THREE.OctahedronGeometry(.75),toon('#ff4a3a',1,1,1),m=>{m.position.y=4.5;m.scale.y=1.3;});
   cap.position.y=18.6;g.add(cap);}
  // 유리 돔: 매끈한 구 + 가장자리만 빛나는 유리 셰이더 + 하이라이트 두 줄
  dome=new THREE.Group();const gm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,uniforms:{c:{value:new THREE.Color('#cfe8ff')},tint:{value:new THREE.Color('#ffffff')}},
    vertexShader:'varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform vec3 c;uniform vec3 tint;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-max(dot(vN,vV),0.),2.6);vec3 L=normalize(vec3(-.5,.7,.5));float sp=pow(max(dot(reflect(-L,vN),vV),0.),60.);gl_FragColor=vec4(mix(c,tint,.4)*(.6+f)+sp,0.035+f*.55+sp*.9);}'});
  const sph=new THREE.Mesh(new THREE.SphereGeometry(6.1,48,32,0,Math.PI*2,0,Math.PI*.82),gm);sph.position.y=14;sph.renderOrder=5;dome.add(sph);
  const back=new THREE.Mesh(sph.geometry,new THREE.MeshBasicMaterial({color:'#9fc8ff',transparent:true,opacity:.05,side:THREE.BackSide,depthWrite:false}));back.position.y=14;dome.add(back);
  const hl=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.7,depthWrite:false});
  for(const [a0,a1,ph,w] of [[2.2,2.75,.85,.16],[2.35,2.55,1.25,.08]]){const m=new THREE.Mesh(new THREE.SphereGeometry(6.16,24,8,a0,a1-a0,ph,w*2.2),hl);m.position.y=14;m.renderOrder=6;dome.add(m);}
  g.add(dome);dome.userData.mat=gm;
  domeLight=sprite('#ffe8c0',15);domeLight.position.set(0,13.5,0);domeLight.material.opacity=.12;g.add(domeLight);
  // 손잡이 (잘게: 0.25 칸)
  crank=new THREE.Group();crank.add(sample(-3.4,3.4,-3.4,5,-.4,2.6,.25,(x,y,z)=>{const d=Math.hypot(x,y);
    if(z<.3){if(d<=3.2&&d>2.4)return Math.abs(d-2.8)<.15?GOLD3:GOLD;if(d<=2.4&&(Math.abs(x)<.35||Math.abs(y)<.35))return GOLD2;if(d<.7)return GOLD3;return null;}
    if(Math.abs(x)<.3&&Math.abs(y-2.8)<.3&&z<1.8)return '#4a2e12';if(Math.hypot(x,y-2.8,z-2.1)<.6)return '#e84a30';if(Math.hypot(x,y-3.4,z-2.1)<.5)return '#c8301a';return null;}));
  crank.position.set(0,5.5,5.15);g.add(crank);
  // 돔 안 캡슐 더미
  const cols=['#cfe6ff','#9fd0ff','#c08cff','#cfe6ff','#ffd23a','#9fd0ff','#c08cff','#cfe6ff'];let k=0;domeCaps=[];
  for(const [y,rr,n] of [[10.6,3.4,7],[12.3,2.9,6],[14,2.1,4],[15.6,.9,1]])for(let i=0;i<n;i++){const a=i/n*Math.PI*2+y,c=capsule(cols[k++%cols.length],.92);c.position.set(Math.cos(a)*rr,y,Math.sin(a)*rr);c.rotation.set(rnd(0,6.28),rnd(0,6.28),rnd(0,6.28));c.userData.base=c.position.clone();c.userData.r0=c.rotation.clone();g.add(c);domeCaps.push(c);}
  return g;}
/* ---------- 캡슐: 진짜 가챠 캡슐처럼 — 위 = 반투명 색 플라스틱, 아래 = 흰 플라스틱, 가운데 이음새 띠.
   만화풍 음영(명암 3단) + 가장자리 빛 + 또렷한 반사점. 등급 높을수록 반짝임이 강해짐 ---------- */
const CAPG={top:new THREE.SphereGeometry(1,40,20,0,Math.PI*2,0,Math.PI/2),bot:new THREE.SphereGeometry(1,40,20,0,Math.PI*2,Math.PI/2,Math.PI/2),ring:new THREE.TorusGeometry(1.005,.06,8,48),lip:new THREE.CylinderGeometry(1.01,1.01,.1,48,1,true)};
const TOON_V='varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vP=position;gl_Position=projectionMatrix*mv;}';
const TOON_F='uniform vec3 col;uniform float alpha;uniform float shine;uniform float spark;uniform float t;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vec3 L=normalize(vec3(-.45,.75,.5));float d=dot(vN,L);float band=d>.55?1.:d>.05?.82:.62;float rim=pow(1.-max(dot(vN,vV),0.),2.5);float sp=pow(max(dot(reflect(-L,vN),vV),0.),40.);float hi=step(.55,sp)*shine;vec3 c=col*band+rim*mix(col,vec3(1.),.6)*.55+hi;float sk=spark*step(.985,fract(sin(dot(floor(vP*14.),vec3(12.9,78.2,37.7)))*43758.5+t*.7));c+=sk;gl_FragColor=vec4(c,alpha+rim*.25+hi*.5);}';
const TMAT=new Map();
function toon(col,alpha,shine,spark){const k=col+alpha+shine+spark;let m=TMAT.get(k);if(m)return m;m=new THREE.ShaderMaterial({vertexShader:TOON_V,fragmentShader:TOON_F,transparent:alpha<1,depthWrite:true,uniforms:{col:{value:new THREE.Color(col)},alpha:{value:alpha},shine:{value:shine},spark:{value:spark},t:{value:0}}});TMAT.set(k,m);return m;}
function addM(par,geo,mat,fn){const m=new THREE.Mesh(geo,mat);if(mat.blending===THREE.AdditiveBlending)m.renderOrder=9;else m.renderOrder=Math.max(m.renderOrder,8.5);fn&&fn(m);par.add(m);return m;}
const ADD=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
const FACET=(()=>{const g=new THREE.SphereGeometry(1,7,3,0,Math.PI*2,0,Math.PI/2).toNonIndexed();g.computeVertexNormals();return g;})();
/* tier 0 = 일반(플라스틱) · 1 = 고급(보석 결정) · 2 = 전설(황금 왕관) — 모양부터 다름 */
function capsule(col,s,tier){const g=new THREE.Group(),top=new THREE.Group(),bot=new THREE.Group();tier=tier||0;g.add(top,bot);g.userData={top,bot,tier};
  if(tier===0){addM(top,CAPG.top,toon(col,.84,1,0),m=>{m.scale.set(.95,.9,.95);m.renderOrder=3;});addM(top,CAPG.lip,toon('#2a2230',1,0,0),m=>m.scale.setScalar(.95));
    addM(bot,CAPG.bot,toon('#f4eee6',1,.9,0),m=>m.scale.set(.95,.86,.95));addM(bot,CAPG.ring,toon('#d8d0c4',1,.8,0),m=>{m.rotation.x=Math.PI/2;m.scale.setScalar(.95);m.position.y=-.03;});}
  else if(tier===1){// 보석 결정: 깎은 수정 돔 + 은 받침 + 빛나는 띠 + 도는 보석 3개
    addM(top,FACET,toon('#b070ff',.88,1,.7),m=>{m.scale.set(.98,1.15,.98);m.renderOrder=3;});
    addM(top,new THREE.ConeGeometry(.22,.42,6),toon('#e0c8ff',1,1,.6),m=>{m.position.y=1.28;});
    addM(bot,CAPG.bot,toon('#9aa4bc',1,1,0),m=>m.scale.set(.98,.8,.98));
    addM(bot,CAPG.ring,ADD('#c890ff'),m=>{m.rotation.x=Math.PI/2;m.scale.set(1,1,2.2);});
    for(const y of [-.35,-.58])addM(bot,new THREE.TorusGeometry(.92-(-y-.35)*.5,.03,6,40),toon('#5a6278',1,.6,0),m=>{m.rotation.x=Math.PI/2;m.position.y=y;});
    const orb=new THREE.Group();g.add(orb);for(let i=0;i<3;i++)addM(orb,new THREE.OctahedronGeometry(.16),toon('#d8b8ff',1,1,1),m=>{const a=i/3*Math.PI*2;m.position.set(Math.cos(a)*1.45,.15*Math.sin(a*2),Math.sin(a)*1.45);});
    g.userData.anim=(dt,t)=>{orb.rotation.y=t*1.6;orb.rotation.z=Math.sin(t*.8)*.25;orb.children.forEach((m,i)=>m.rotation.set(t*3+i,t*2,0));};}
  else{// 황금 왕관: 금속 금 껍질 + 새김 띠 + 왕관 뿔 + 붉은 보석 + 이음새 빛줄기 + 기운 빛 고리
    const GOLD=toon('#f0b830',1,1,1),DG=toon('#b07818',1,.8,.4);
    addM(top,CAPG.top,GOLD,m=>m.scale.set(1,1,1));addM(bot,CAPG.bot,GOLD,m=>m.scale.set(1,.92,1));
    for(const [p,y,r] of [[top,.45,.9],[bot,-.42,.9]])addM(p,new THREE.TorusGeometry(r,.045,6,48),DG,m=>{m.rotation.x=Math.PI/2;m.position.y=y;});
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;addM(top,new THREE.ConeGeometry(.12,.42,5),GOLD,m=>{m.position.set(Math.cos(a)*.62,.92,Math.sin(a)*.62);m.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);});}
    addM(top,new THREE.OctahedronGeometry(.22),toon('#ff3a3a',1,1,1),m=>{m.position.y=1.12;m.scale.y=1.3;});
    addM(bot,CAPG.ring,ADD('#fff0a0'),m=>{m.rotation.x=Math.PI/2;m.scale.set(1.01,1.01,1.6);});
    const rays=new THREE.Group();bot.add(rays);for(let i=0;i<8;i++)addM(rays,new THREE.ConeGeometry(.14,1.6,4,1,true),ADD('#ffe070'),m=>{const a=i/8*Math.PI*2;m.position.set(Math.cos(a)*1.6,0,Math.sin(a)*1.6);m.rotation.set(0,-a,Math.PI/2);});
    const halo=addM(g,new THREE.TorusGeometry(1.55,.035,6,72),ADD('#ffd23a'));const halo2=addM(g,new THREE.TorusGeometry(1.75,.02,6,72),ADD('#fff4c0'));
    g.userData.anim=(dt,t)=>{halo.rotation.set(1.1+Math.sin(t)*.15,t*1.2,0);halo2.rotation.set(-.9,-t*.9,.3);rays.rotation.y=t*.7;rays.children.forEach((m,i)=>m.material.opacity=.3+.15*Math.sin(t*3.1416+i*1.7));};}
  g.scale.setScalar(s||1);return g;}
/* ---------- 조각: 칸마다 5×5×5 잔복셀, 모서리 깎고 윗면 밝게 ---------- */
function piece(p,pal){const g=new THREE.Group(),h=Math.max(0,...p.cells.map(q=>q[0]))+1,w=Math.max(0,...p.cells.map(q=>q[1]))+1,set=new Set(p.cells.map(q=>q[0]+','+q[1]));
  if(!p.cells.length){g.userData.dim=1;return g;}
  const u=.2;g.add(sample(-w/2,w/2,-h/2,h/2,-.5,.5,u,(x,y,z)=>{const c=Math.floor(x+w/2),r=h-1-Math.floor(y+h/2);if(!set.has(r+','+c))return null;
    const fx=x+w/2-c,fy=y+h/2-Math.floor(y+h/2),ex=fx<.15||fx>.85,ey=fy<.15||fy>.85,ez=z<-.35||z>.35;if(ex&&ey&&ez)return null;// 모서리 깎기
    return fy>.85?pal[3]:(ex||ez)&&!ey?pal[2]:ey?pal[2]:pal[1];}));g.userData.dim=Math.max(h,w);return g;}
/* ---------- 빛 ---------- */
function mkGlow(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
function sprite(col,sc){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:new THREE.Color(col),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));s.scale.setScalar(sc);return s;}
/* ---------- 파편 ---------- */
const DMAX=200;
function burst(p,cols,n,spd){for(let i=0;i<n;i++){if(DEB.length>=DMAX)DEB.shift();DEB.push({p:p.clone(),v:new V3(rnd(-1,1),rnd(.3,1.4),rnd(-.3,1)).normalize().multiplyScalar(spd*rnd(.5,1.15)),c:new THREE.Color(cols[(Math.random()*cols.length)|0]),t:0,life:rnd(.6,1.1),s:rnd(.14,.3)});}}
function updDeb(dt){const o=new THREE.Object3D();let i=0;for(let k=DEB.length;k--;){const d=DEB[k];d.t+=dt;if(d.t>d.life){DEB.splice(k,1);continue;}d.v.y-=18*dt;d.p.addScaledVector(d.v,dt);if(d.p.y<-.6){d.p.y=-.6;d.v.y*=-.3;d.v.x*=.6;d.v.z*=.6;}}
  for(const d of DEB){o.position.copy(d.p);o.rotation.set(d.t*7,d.t*5,0);o.scale.setScalar(d.s*Math.min(1,(d.life-d.t)/.25));o.updateMatrix();deb.setMatrixAt(i,o.matrix);deb.setColorAt(i,d.c);i++;}
  deb.count=i;deb.instanceMatrix.needsUpdate=true;if(deb.instanceColor)deb.instanceColor.needsUpdate=true;}
/* ---------- 무대 · 카메라 ---------- */
const CAM={idle:{p:new V3(0,12,62),t:new V3(0,7.6,0)},close:{p:new V3(0,8,44),t:new V3(0,6,10)}};let camA=CAM.idle,camB=CAM.idle,camK=1,camDur=1;
function init(canvas){cv=canvas;R=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true});R.setClearColor(0,0);S=new THREE.Scene();C=new THREE.PerspectiveCamera(30,1,.5,300);
  S.add(new THREE.AmbientLight(0xb8a8d8,.42));const dl=new THREE.DirectionalLight(0xfff0dc,.78);dl.position.set(-10,20,16);S.add(dl);const rl=new THREE.DirectionalLight(0x9a7aff,.3);rl.position.set(14,8,-12);S.add(rl);
  glowTex=mkGlow();floorGlow=sprite('#8a5aff',40);floorGlow.position.set(0,1,12);floorGlow.material.opacity=.22;S.add(floorGlow);
  S.add(sample(-13,13,-2.9,-1.9,-13,13,.5,(x,y,z)=>{const d=Math.hypot(x,z);if(d>12.6)return null;const ring=Math.abs(d-9)<.35,ring2=d>11.9;return ring?'#e8b04a':ring2?'#6a4a88':((Math.floor(d/1.6)+Math.floor((Math.atan2(z,x)+3.15)/.392))%2?'#2e2040':'#251832');}));
  {const h1=sprite('#ff9ad0',70);h1.position.set(0,12,-16);h1.material.opacity=.16;S.add(h1);const h2=sprite('#ffcc70',38);h2.position.set(0,14,-12);h2.material.opacity=.2;S.add(h2);}
  {const c=document.createElement('canvas');c.width=8;c.height=128;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,128);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,8,128);const tex=new THREE.CanvasTexture(c);
   rays=new THREE.Group();rays.position.set(0,44,-14);S.add(rays);for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(i%2?3:5,70),new THREE.MeshBasicMaterial({map:tex,color:i%2?'#ffd8a0':'#c8a0ff',transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false}));m.geometry.translate(0,-35,0);m.rotation.z=(i-3)*.16;rays.add(m);}}
  motes=[];for(let i=0;i<40;i++){const m=sprite(['#ffe0a0','#d8b0ff','#a0e0ff'][i%3],rnd(.25,.55));m.userData={x:rnd(-22,22),y:rnd(-2,28),z:rnd(-10,12),sp:rnd(.5,1.4),ph:rnd(0,6.3)};S.add(m);motes.push(m);}
  mach=buildMachine();S.add(mach);veil=new THREE.Mesh(new THREE.PlaneGeometry(200,120),new THREE.MeshBasicMaterial({color:'#0b0612',transparent:true,opacity:0,depthWrite:false}));veil.position.set(0,0,11.5);veil.renderOrder=8;S.add(veil);deb=new THREE.InstancedMesh(cube,new THREE.MeshLambertMaterial(),DMAX);deb.count=0;deb.frustumCulled=false;S.add(deb);size();}
function size(){if(!R)return;const w=cv.clientWidth||1,h=cv.clientHeight||1;R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setSize(w,h,false);C.aspect=w/h;
  const f=C.aspect<1?1.5:1;CAM.idle.p.set(0,12,62*f);CAM.close.p.set(0,8,44*f);C.updateProjectionMatrix();}
function camTo(k,dur){camA={p:C.position.clone(),t:(C.userData.t||CAM.idle.t).clone()};camB=CAM[k];camK=0;camDur=dur||.8;}
/* ---------- 연출 상태 ---------- */
let seq=null;
const STAGE=new V3(0,5.2,15);
function tierOf(r){return r.lv>=4?2:r.lv===3?1:0;}
function pull(res,opts){if(!R)return;end();const best=Math.max(...res.map(p=>tierOf(opts.rar(p))));seq={res,i:-1,ph:'crank',t:0,opts,best};camTo('close',.9);domeLight.material.color.set('#8C8A84');}
function nextCap(){const s=seq;s.i++;if(s.cap){S.remove(s.cap);s.cap=null;}if(s.pc){S.remove(s.pc);s.pc=null;}
  if(s.i>=s.res.length){const f=s.opts.onDone;seq=null;camTo('idle',.7);domeLight.material.color.set('#ffe8c0');f&&f();return;}
  const p=s.res[s.i],r=s.opts.rar(p),tr=tierOf(r);s.r=r;s.tr=tr;s.cap=capsule(TIER[tr].c,2.1,tr);s.cap.position.set(0,2,6.2);S.add(s.cap);
  s.pc=piece(p,s.opts.pal(p));s.pc.visible=false;S.add(s.pc);s.ph='drop';s.t=0;s.opts.onStep&&s.opts.onStep(s.i,p,r,'drop');}
function tap(){if(seq&&(seq.ph==='hold'||seq.ph==='show'||seq.ph==='crank'))seq.t=99;}
function skip(){if(!seq)return;const f=seq.opts.onDone;end();camTo('idle',.5);domeLight.material.color.set('#ffe8c0');floorGlow.material.color.set('#8a5aff');floorGlow.material.opacity=.22;f&&f();}
function end(){if(seq){if(seq.cap)S.remove(seq.cap);if(seq.pc)S.remove(seq.pc);seq=null;}crank.rotation.z=0;mach.scale.set(1,1,1);dome.position.x=0;}
function tick(dt){time+=dt;if(rays)rays.children.forEach((m,i)=>{m.rotation.z=(i-3)*.16+Math.sin(time*.31+i)*.035+Math.sin(time*.13+i*2)*.02;m.material.opacity=.06+.04*Math.sin(time*1.571+i*1.3);});for(const m of motes){const u=m.userData,yy=((u.y+time*u.sp)%30)-2;m.position.set(u.x+Math.sin(time*u.sp+u.ph)*1.2,yy,u.z);m.material.opacity=.35*Math.sin((yy+2)/30*Math.PI);}if(mach&&mach.userData.capStar)mach.userData.capStar.rotation.y=time*1.6;for(const m of TMAT.values())m.uniforms.t.value=time;
  if(camK<1){camK=Math.min(1,camK+dt/camDur);const k=eio(camK);C.position.lerpVectors(camA.p,camB.p,k);const t=camA.t.clone().lerp(camB.t,k);C.lookAt(t);C.userData.t=t;}else{C.position.copy(camB.p);C.lookAt(camB.t);C.userData.t=camB.t.clone();}
  mach.rotation.y=seq?0:Math.sin(time*.35)*.14+Math.sin(time*.13)*.04;{const want=seq&&seq.ph!=='crank'?.72:0;veil.material.opacity+=(want-veil.material.opacity)*Math.min(1,dt*6);}domeLight.material.opacity=.14+.05*Math.sin(time*1.571)+(seq&&seq.ph==='crank'?.4:0);
  for(const c of domeCaps){const u=c.userData;c.position.copy(u.base);c.rotation.copy(u.r0);if(seq&&seq.ph==='crank'){const q=Math.sin(Math.min(1,seq.t/.6)*Math.PI);c.position.y+=Math.abs(Math.sin(time*26+u.base.x))*q*1.1;c.rotation.z+=Math.sin(time*20+u.base.y)*q;}}
  if(seq){const s=seq;s.t+=dt;
    if(s.ph==='crank'){const u=Math.min(1,s.t/.6);crank.rotation.z=-u*u*1.5*TAU;const q=Math.sin(u*Math.PI);mach.scale.set(1+q*.03,1-q*.04,1+q*.03);dome.position.x=Math.sin(time*60)*.15*q;if(u>=1){mach.scale.set(1,1,1);dome.position.x=0;domeLight.material.color.set(TIER[s.best].g);nextCap();}}
    if(s.cap&&s.cap.userData.anim)s.cap.userData.anim(dt,time);
    if(s.ph==='drop'){const u=Math.min(1,s.t/.3);s.cap.position.set(0,2+(STAGE.y-2)*ease(u)+Math.sin(u*Math.PI)*3,6.2+(STAGE.z-6.2)*ease(u));s.cap.rotation.set(u*TAU,u*1.3,0);
      if(u>=1){s.ph='hold';s.t=0;s.cap.rotation.set(-.2,0,.15);burst(STAGE.clone().setY(STAGE.y-1.6),['#6a5a7a','#8a7a96'],6,3);}}
    else if(s.ph==='hold'){const need=s.tr===2?.4:s.tr===1?.25:.15,q=Math.min(1,s.t/need);s.cap.position.copy(STAGE);s.cap.rotation.y+=dt*(1+q*6);
      if(s.tr>0){s.cap.rotation.z=Math.sin(time*(30+q*30))*.12*q;s.cap.scale.setScalar(2.1*(1+.06*q));floorGlow.material.color.set(TIER[s.tr].g);floorGlow.material.opacity=.22+.15*q;}
      if(s.t>=need){s.ph='open';s.t=0;s.opts.onStep&&s.opts.onStep(s.i,s.res[s.i],s.r,'open');const cols=s.tr===2?['#C27A3A','#8a5a34','#5c4632']:s.tr===1?['#8A64A8','#5c4a6a','#3a2a44']:['#4F7FB0','#9A9A94','#3a3a44'];burst(STAGE.clone(),cols,s.tr===2?16:s.tr===1?12:8,s.tr?8:6);}}
    else if(s.ph==='open'){const u=Math.min(1,s.t/.3),{top,bot}=s.cap.userData;top.position.set(u*1.4,ease(u)*6,0);top.rotation.z=u*2.6;bot.position.y=-ease(u)*3;top.scale.setScalar(Math.max(.01,1-u*.7));bot.scale.setScalar(Math.max(.01,1-u));
      s.pc.visible=true;s.pc.position.copy(STAGE).add(new V3(0,.6,0));const fit=(s.tr===2?5:s.tr===1?4.4:3.8)/Math.max(2.2,s.pc.userData.dim);s.fit=fit;s.pc.scale.setScalar(Math.max(.01,back(Math.min(1,s.t/.3)))*fit);s.pc.rotation.set(.35,time*1.4,0);
      if(u>=1&&s.t>=.3){s.ph='show';s.t=0;S.remove(s.cap);s.cap=null;}}
    else if(s.ph==='show'){const stay=s.tr===2?.9:s.tr===1?.6:.35;s.pc.rotation.set(.35,time*1.4,0);if(s.tr===2&&s.fit)s.pc.scale.setScalar(s.fit*(1+.02*Math.sin(Math.min(1,s.t/.3)*Math.PI)));s.pc.position.y=STAGE.y+.6+Math.sin(time*3)*.12;floorGlow.material.opacity=Math.max(.22,floorGlow.material.opacity-dt*.5);
      if(s.t>=stay){floorGlow.material.color.set('#8a5aff');nextCap();}}}
  updDeb(dt);}
function loop(){if(on||!R)return;on=true;let last=performance.now();const step=()=>{if(!on)return;raf=requestAnimationFrame(step);const n=performance.now(),dt=Math.min(.05,(n-last)/1000);last=n;tick(dt);R.render(S,C);};step();}
function stop(){on=false;cancelAnimationFrame(raf);}
return {init,size,loop,stop,pull,tap,skip,get ready(){return !!R;},get busy(){return !!seq;},get ph(){return seq?seq.ph+':'+seq.t.toFixed(2):'';},tierOf};})();
