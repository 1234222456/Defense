// 손맛: 1인칭 복셀 팔·손 · 무기별 반동(스프링) · 걷기 8자 흔들림 · 달리기 자세 · 점프/착지 · 시점 지연 · 장착/장전/펌프·볼트 동작 · 픽셀 섬광
// 참고: 스프링 반동(빠른 튐→느린 복귀), 시점 지연 흔들림, 걷기 8자(Lissajous) 흔들림 — 레트로 FPS 뷰모델 관례
const Feel=(()=>{const {V3,clamp,lerp,rnd}=W,G=GM.G,pl=GM.pl;
const SS=()=>({x:0,v:0}),R={z:SS(),y:SS(),rx:SS(),ry:SS(),rz:SS()},C={p:SS(),y:SS()},Lnd=SS();
const spr=(s,k,d,dt)=>{s.v+=(-s.x*k-s.v*d)*dt;s.x+=s.v*dt;};
const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},eob=x=>1+2.70158*Math.pow(x-1,3)+1.70158*Math.pow(x-1,2);
/* 무기별 반동: b 뒤로, u 총구 들림, s 좌우, r 비틀림, sh 떨림, f 섬광 크기, act 발사 뒤 동작 */
const PRO={barrel:{b:.8,u:1,s:.3,r:.3,f:1},shotgun:{b:1.9,u:2.3,s:.3,r:.7,f:1.5,act:'pump'},sniper:{b:1.7,u:2.2,s:.2,r:.5,f:1.3,act:'bolt'},grenade:{b:2.1,u:1.5,s:.2,r:.4,f:1.4},
  proj:{b:-1.2,u:.5,s:.2,r:.3,f:.9},chain:{b:-1,u:.6,s:.4,r:.5,f:.9},beam:{b:.12,u:.08,s:.15,r:.1,sh:.5,f:.7},field:{b:.6,u:-1.4,s:.1,r:.2,f:1.1}};
const BODY={pistol:{b:.8,u:1.4,f:.8},smg:{b:.7,u:.6},lmg:{b:.55,u:.45,sh:.45},rotary:{b:.5,u:.4,sh:.6}};
/* ---------- 픽셀 섬광 텍스처 (별 모양 2종) ---------- */
const FL_T=[null,{n:8,sp:4,ring:0},{n:12,sp:4,ring:0},{n:16,sp:6,ring:0},{n:24,sp:6,ring:1},{n:32,sp:8,ring:1,spark:1}];
const FT=FL_T.map((d,t)=>!d?null:[0,1].map(k=>{const n=d.n,cv=document.createElement('canvas');cv.width=cv.height=n;const x=cv.getContext('2d'),c=n/2,px=Math.max(1,n/16);
  for(let i=0;i<d.sp;i++){const a=i/d.sp*Math.PI*2+(k?Math.PI/d.sp:0),L=(i%2&&d.sp>4?.6:1)*(c-px);for(let r=0;r<L;r+=px){const w=Math.max(px,Math.round((1-r/L)*2*px));x.fillStyle=r<L*.4?'#fff':r<L*.75?'#ffd27a':'#ff8a3a';x.fillRect(Math.round(c+Math.cos(a)*r-w/2),Math.round(c+Math.sin(a)*r-w/2),w,w);}}
  if(d.ring){x.fillStyle='#ffb050';for(let i=0;i<24;i++){const a=i/24*Math.PI*2;x.fillRect(Math.round(c+Math.cos(a)*c*.62),Math.round(c+Math.sin(a)*c*.62),px,px);}}
  if(d.spark){const col=['#ff6a8a','#8ad8ff','#ffe066'];for(let i=0;i<10;i++){const a=Math.random()*6.28,r=c*(.5+Math.random()*.45);x.fillStyle=col[i%3];x.fillRect(Math.round(c+Math.cos(a)*r),Math.round(c+Math.sin(a)*r),px,px);}}
  x.fillStyle='#fff';x.fillRect(c-2*px,c-2*px,4*px,4*px);const tx=new THREE.CanvasTexture(cv);tx.magFilter=tx.minFilter=THREE.NearestFilter;return tx;}));
/* ---------- 복셀 팔·손 ---------- */
const SLV=['hoodie','hoodie','olive','dark','blue','onyx'];
/* 등급별 손: 1 블록 단색 · 2 소맷단·엄지 · 3 둥근 주먹·장갑 끈 · 4 손가락 마디·소매 주름 · 5 금테·손등 룬 */
const HC=[0,.026,.015,.0095,.0066,.0048];
function handFn(P,s,sl,t){const X=v=>v*s,BX=(x0,y0,z0,x1,y1,z1,m)=>P.box(Math.min(X(x0),X(x1)),y0,z0,Math.max(X(x0),X(x1)),y1,z1,m);
  if(t<=2){BX(-.03,-.044,.06,.05,.036,.52,sl);BX(-.032,-.036,-.034,.032,.03,.06,'leather');
    if(t===2){BX(-.036,-.05,.06,.056,.044,.1,sl);BX(-.05,.0,-.02,-.03,.036,.04,'leather');BX(.03,-.03,-.044,.042,.026,-.03,'dark');}return;}
  P.seg(X(.012),-.004,.07,X(.022),-.01,.52,.042,sl);P.cyl('z',X(.012),-.004,0,.047,.06,.09,t>=5?'gold':sl);
  P.rbox(Math.min(X(-.034),X(.036)),-.04,-.04,Math.max(X(-.034),X(.036)),.034,.04,.014,'leather');
  P.box(Math.min(X(.03),X(.038)),-.03,-.042,Math.max(X(.03),X(.038)),.026,-.03,'dark');P.seg(X(-.024),.026,.026,X(-.036),.03,-.016,.011,'leather');
  if(t>=4){for(let i=0;i<4;i++){const y=-.038+i*.018;BX(-.034,y,-.047,.03,y+.015,-.016,'leather');BX(.022,y+.013,-.047,.03,y+.016,-.016,'dark');}for(const z of [.17,.27,.38])P.cyl('z',X(.016),-.006,0,.046,z,z+.012,sl);}
  if(t>=5){BX(.036,-.006,-.006,.042,.01,.014,'rune');P.cyl('z',X(.012),-.004,0,.05,.088,.096,'gold');}}
let hands=[],hKey='',lastVM=null;
function toVM(VM,x,y,z){VM.g.updateMatrix();VM.root.updateMatrix();return new V3(x,y,z).applyMatrix4(VM.g.matrix).applyMatrix4(VM.root.matrix);}
function freeHands(){for(const h of hands){GM.vmG.remove(h.o.root);VX.free(h.o);}hands=[];}
/* 손 위치 표(모델 좌표): r 오른손 손잡이 [앞뒤, 높이], l 받침손 (cup = 권총 감싸기). 마법은 자루 높이 */
const GRIP={pistol:{r:[.05,.03],l:'cup'},smg:{r:[.17,-.01],l:[.4,.035]},ar:{r:[.28,-.02],l:[.6,.03]},lmg:{r:[.21,-.03],l:[.74,.035]},rotary:{r:[.47,-.07],l:[.86,.03]},ragnarok:{r:[.31,-.04],l:[.75,-.03]},
  wand:{r:.1},staff:{r:.36,l:.72},estaff:{r:.36,l:.74},scepter:{r:.36,l:.72},worldtree:{r:.42,l:.82}};
function buildHands(VM,w){freeHands();const t=clamp(w.t||1,1,5),g=w.grip||GRIP[w.id]||GRIP.ar,mag=w.kind==='magic',sl=SLV[GM.heroTier()]||'hoodie';
  const mk=(s,pos,elbow,up)=>{const o=VX.make('hand:'+t+':'+s+':'+sl,Math.min(5,t+1),HC[t],P=>handFn(P,s,sl,t));o.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(elbow,pos,up));o.root.position.copy(pos);GM.vmG.add(o.root);hands.push({o,base:pos.clone(),s});};
  if(mag){const pr=toVM(VM,0,g.r,0),ax=toVM(VM,0,g.r+.3,0).sub(pr).normalize();mk(1,pr,new V3(.2,-.46,.32),ax);if(g.l)mk(-1,toVM(VM,0,g.l,0),new V3(-.32,-.5,.2),ax);return;}
  const pr=toVM(VM,g.r[0],g.r[1],0),ax=toVM(VM,1,0,0).sub(toVM(VM,0,0,0)).normalize();mk(1,pr,new V3(.18,-.4,.36),new V3(0,1,.15));
  if(g.l==='cup')mk(-1,pr.clone().add(new V3(-.046,-.022,.008)),new V3(-.2,-.42,.34),new V3(0,1,.1));else mk(-1,toVM(VM,g.l[0],g.l[1],0).add(new V3(0,-.018,0)),new V3(-.32,-.5,.2),ax);}
/* ---------- 상태 ---------- */
let eq=1,spr8=0,bobA=0,strafe=0,airY=0,wasGr=true,prevVy=0,rl0=0,prevRl=0,prevRu=-1,act=null,vib=0;const sw={x:0,y:0};
const tipVS=new V3();let hasTip=false;
function kick(w,a){const p=Object.assign({},PRO[w.muz]||PRO.barrel),bm=BODY[w.id];if(bm)for(const k in bm)p[k]=k==='sh'?bm[k]:(p[k]||0)*bm[k];
  R.z.v+=p.b*2.6*a;R.y.v+=p.u*.4*a;R.rx.v+=p.u*8*a;R.ry.v+=rnd(-1,1)*p.s*4.5*a;R.rz.v+=rnd(-1,1)*p.r*6*a;C.p.v+=p.u*.8*a;if(p.sh)vib=.09*p.sh;
  const fl=GM.flash,mag=w.kind==='magic';fl.material.map=FT[clamp(w.t||1,1,5)][Math.random()<.5?0:1];fl.material.rotation=rnd(0,Math.PI);fl.material.color.set(mag?(w.col||'#c890ff'):'#ffc070');
  fl.scale.setScalar(.22*(p.f||1)*rnd(.85,1.15)*(w.style==='beam'?.6:1));fl.visible=true;GM.flT=Math.max(GM.flT,mag?.06:.04);
  if(!mag&&w.style!=='beam'&&p.act)act={k:p.act,t:0,d:p.act==='pump'?.42:.55,dl:.1};
  // 손맛: 시야각 펀치 + 짧은 화면 흔들림
  W.cam.fov+=p.u*1.6*a;W.cam.updateProjectionMatrix();if(G.opts.shake){const sh=GM.shake;sh.t=Math.max(sh.t,.07);sh.a=Math.max(sh.a,.05*p.u*a);}}
/* ---------- 매 프레임 ---------- */
function apply(dt){const vmG=GM.vmG,VM=GM.VM,w=G.weapons[G.cur],a=pl.ads,na=1-a*.85,mag=w&&w.kind==='magic';
  if(VM!==lastVM||(VM&&hKey!==GM.heroTier()+':'+VM.pr.t)){lastVM=VM;eq=VM&&hKey?0:1;hKey=VM?GM.heroTier()+':'+VM.pr.t:'';act=null;if(VM&&w)buildHands(VM,w);else freeHands();GM.handG.visible=false;}
  for(let t=dt;t>1e-6;t-=1/120){const h=Math.min(t,1/120);spr(R.z,260,19,h);spr(R.y,260,19,h);spr(R.rx,220,16,h);spr(R.ry,200,15,h);spr(R.rz,200,14,h);spr(C.p,180,16,h);spr(C.y,140,13,h);spr(Lnd,160,12,h);}
  eq=Math.min(1,eq+dt/.32);const e=1-eob(eq);
  const spd=Math.hypot(pl.vel.x,pl.vel.z),run=spd>4.5&&a<.3&&pl.gr&&pl.reload<=0;spr8=lerp(spr8,run?1:0,Math.min(1,dt*8));
  bobA=lerp(bobA,pl.gr?Math.min(1,spd/3.8):0,Math.min(1,dt*10));const t=pl.bob,amp=bobA*na;
  const bx=Math.cos(t)*.026*amp*(1+spr8*.8),by=Math.sin(2*t)*.014*amp*(1+spr8*1.2);
  strafe=lerp(strafe,clamp((pl.vel.x*Math.cos(pl.yaw)-pl.vel.z*Math.sin(pl.yaw))/3.8,-1,1),Math.min(1,dt*8));
  sw.x=lerp(sw.x,clamp(GM.mdx*.0016,-.12,.12)*na,Math.min(1,dt*9));sw.y=lerp(sw.y,clamp(GM.mdy*.0016,-.12,.12)*na,Math.min(1,dt*9));GM.mdx=GM.mdy=0;
  airY=lerp(airY,pl.gr?0:clamp(-pl.vy*.005,-.035,.03),Math.min(1,dt*10));
  if(!wasGr&&pl.gr){const imp=clamp(-prevVy/9,0,1.4);if(imp>.15){Lnd.v-=imp*1.1;C.y.v-=imp*1.3;}}wasGr=pl.gr;prevVy=pl.vy;
  // 장전: 기울임 → 왼손 탄창 빼기/끼우기(철컥) → 노리쇠
  if(pl.reload>prevRl+.01)rl0=pl.reload;prevRl=pl.reload;const ru=pl.reload>0&&rl0>0?1-pl.reload/rl0:-1;let rT=0,lhY=0,lhZ=0,rhY=0,rhZ=0,aRz=0,aRx=0;
  if(ru>=0){rT=sm(ru/.15)*(1-sm((ru-.85)/.15));lhY=-.15*(sm((ru-.15)/.2)-sm((ru-.5)/.18));if(prevRu<.68&&ru>=.68){R.y.v+=.7;R.rx.v+=2.2;}if(prevRu<.8&&ru>=.8){R.z.v+=1.3;R.rz.v+=1;}}prevRu=ru;
  if(act){act.t+=dt;const u=(act.t-act.dl)/act.d;if(u>=0&&u<=1){const s=Math.sin(u*Math.PI);if(act.k==='pump'){lhZ+=.075*s;aRz=.05*s;}else{rhY+=.03*s;rhZ+=.05*s;aRz=.22*s;aRx=-.05*s;}}if(u>1)act=null;}
  if(vib>0){vib-=dt;}const vj=vib>0?.0035:0;
  const br=G.time*1.6,ib=(1-bobA)*na;
  vmG.position.set(lerp(mag?.22:.2,mag?.12:0,a)+bx-sw.x*.55+strafe*.014*na-spr8*.03-rT*.03+rnd(-vj,vj),
    lerp(mag?-.22:-.2,mag?-.2:-.128,a)+by+sw.y*.55+airY+Lnd.x+R.y.x+Math.sin(br)*.0025*ib-spr8*.045-rT*.035-e*.28+rnd(-vj,vj),
    lerp(-.36,-.4,a)+R.z.x*.6+spr8*.02);
  vmG.rotation.set(-.05*a+R.rx.x*.4+sw.y+Math.sin(br+1)*.005*ib-spr8*.32+rT*.28-e*1+aRx+by*1.5,
    .1*(1-a)+sw.x+R.ry.x*.4+spr8*.55+bx*1.2,
    -.06*(1-a)+R.rz.x*.4-strafe*.1*na+Math.cos(t)*.05*amp+spr8*.3+rT*.6+e*.4+aRz);
  for(const h of hands){h.o.root.position.copy(h.base);if(h.s<0){h.o.root.position.y+=lhY;h.o.root.position.z+=lhZ;}else{h.o.root.position.y+=rhY;h.o.root.position.z+=rhZ;}}
  vmG.updateMatrix();hasTip=!!(VM&&w&&w.tip);if(hasTip){VM.g.updateMatrix();VM.root.updateMatrix();}if(hasTip)tipVS.copy(w.tip).applyMatrix4(VM.g.matrix).applyMatrix4(VM.root.matrix).applyMatrix4(vmG.matrix);}
function cam(c){const amp=bobA*(1-pl.ads*.85);c.rotation.x+=C.p.x*.4;c.rotation.z+=-strafe*.015+Math.sin(pl.bob)*.006*amp;c.position.y+=C.y.x*1.4;}
function flashPos(o){if(hasTip)o.copy(tipVS);else o.copy(GM.vmG.position).add(new V3(0,.04,-.5));}
return {apply,cam,kick,flashPos,R,get hands(){return hands;},get spr8(){return spr8;}};})();
