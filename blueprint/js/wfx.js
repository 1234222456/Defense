/* 월드 모션 (2026-12-10 개편 · 근거 = refs_world.md 154개 자료): 문 3종 · 사다리 세우기 · 공성탑 다리 · 포탑 조준/대기/반동/총구/탄피/연기 · 방어시설 · 함정 · 폭발 그을음 · 폭탄 블록 · 타는/재생 칸
   무광 원칙: 빛 번짐(가산) 없음 — 총구 별·벼락도 평면 색 1~3프레임. 파편은 W.debris(인스턴스) 하나로. 매 프레임 new 없음(풀 재사용) */
window.WFX=(function(){'use strict';
const {V3,rnd,S,CS,F}=W,hx=W.hx,D2R=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
const trz=(u,a,b)=>{const v=1/(1-(a+b)/2);return u<a?v*u*u/(2*a):u>1-b?1-v*(1-u)*(1-u)/(2*b):v*(u-a/2);},eio=u=>.5-.5*Math.cos(Math.PI*u),eob=u=>{const c=1.70158;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);},eoc=u=>1-Math.pow(1-u,3),eic3=u=>u*u*u,eioc=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const tA=new V3(),tB=new V3(),tC=new V3(),UP=new V3(0,1,0),zA=new V3(0,0,1),tq=new THREE.Quaternion(),te=new THREE.Euler(),tm4=new THREE.Matrix4(),ts=new V3();
const C={brass:hx('#B08D57'),link:hx('#33373C'),smoke:hx('#9C968E'),smokeD:hx('#6E6963'),dust:hx('#A8A297'),sand:hx('#C2B08A'),earth:hx('#7A6A55'),wood:hx('#8A5A33'),woodL:hx('#B07A45'),woodD:hx('#5C3A1E'),steel:hx('#5B6066'),steelL:hx('#8A9096'),frost:hx('#8EC3DA'),frostL:hx('#EAF5FA'),frostD:hx('#4E8FB3'),leaf:hx('#4c742c'),leafL:hx('#6a9a3a'),cloth:hx('#5a4a3a'),fire:hx('#F6B44B'),ember:hx('#E8742A')};
const deb=(p,v,s,c,life,g,o)=>W.debris(p,v,s,c,life,g,null,o);
/* ---------- 지연 실행 (게임 시간) ---------- */
const Q=[];const later=(t,fn)=>Q.push({t,fn});
/* ---------- 흔들림 (refs_world 0.2: Eiserloh GDC 트라우마 · 폭파 진동 PPV∝(R/√W)^-1.6 · Unreal 안/밖 반경 · Cinemachine 음속 343m/s 전파) ---------- */
function shk(T0,p,rIn,rOut,key){if(!window.GM)return;const pl=GM.pl,d=p?Math.hypot(p.x-pl.p.x,p.y-pl.p.y-1,p.z-pl.p.z):0;if(d>rOut)return;const ri=Math.max(rIn,.5);let k=d<=ri?1:Math.pow(d/ri,-1.6);const e=(rOut-d)/(rOut*.2);if(e<1)k*=e*e*(3-2*e);
  const a=T0*Math.min(1,k);if(a<.004)return;const go=()=>window.HFX&&HFX.trauma?HFX.trauma(a,key||'w'):GM.doShake(a/1.6,.3),dl=d/343;if(dl>.02)later(dl,go);else go();}
W.shakeFn=shk;
/* ---------- 총구 별: 평면 4갈래 별 1~2프레임 (refs_world 10: 무광, 빛 없음) ---------- */
const starTex=(()=>{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.fillStyle='#FFD98A';x.fillRect(7,0,2,16);x.fillRect(0,7,16,2);x.fillRect(5,5,6,6);x.fillStyle='#FFF0C8';x.fillRect(6,6,4,4);const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;return t;})();
const STARS=[];
function star(p,s,frames){let o=null;for(const q of STARS)if(q.f<=0){o=q;break;}if(!o){if(STARS.length>=24)return;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:starTex,transparent:true,depthWrite:false,fog:false}));S.add(sp);o={sp,f:0};STARS.push(o);}
  o.sp.position.copy(p);o.sp.scale.setScalar(s*2);o.sp.material.rotation=Math.random()*.8;o.sp.visible=true;o.f=(frames||1)+1;}
/* ---------- 예광탄: 5발에 1발, 0.6×0.03m 평면 노랑 #F2C14E, 120m/s (refs_world 10: 4:1 벨트 · 실제 850m/s를 읽히게 늦춤) ---------- */
const TRG=new THREE.BoxGeometry(.03,.03,.6),TRM=new THREE.MeshBasicMaterial({color:0xF2C14E}),TR=[];
function tracer(a,b){let o=null;for(const q of TR)if(!q.on){o=q;break;}if(!o){if(TR.length>=40)return;o={m:new THREE.Mesh(TRG,TRM),a:new V3(),d:new V3(),on:false};S.add(o.m);TR.push(o);}
  o.on=true;o.a.copy(a);o.d.copy(b).sub(a);o.L=o.d.length();o.d.divideScalar(o.L||1);o.s=0;o.m.quaternion.setFromUnitVectors(zA,o.d);o.m.position.copy(a);o.m.visible=true;}
/* ---------- 솟는 가시 (서리 결정 · 덩굴 · 가시 함정): 0 → 높이 120ms(되튐 8%), 버팀, 금 300ms, 부서짐 ---------- */
const SPN=200,spG=new THREE.BoxGeometry(1,1,1);spG.translate(0,.5,0);const spMesh=new THREE.InstancedMesh(spG,new THREE.MeshBasicMaterial(),SPN);spMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);spMesh.setColorAt(0,new THREE.Color());spMesh.count=0;spMesh.frustumCulled=false;S.add(spMesh);
const SPK=[],spCol=new THREE.Color();
function spike(p,h,w,col,o){if(SPK.length>=SPN)return;o=o||{};SPK.push({p:p.clone(),h,w,col,t:-(o.dl||0),gr:o.gr||.12,hold:o.hold!=null?o.hold:1.5,out:o.out||.25,shat:o.shat||0,crk:o.crk||null,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-1,1)*(o.tilt||0),Math.random()*6.28,rnd(-1,1)*(o.tilt||0))),thr:o.thr||0});}
function updSpikes(dt){let n=0;for(let i=SPK.length;i--;){const s=SPK[i];s.t+=dt;const t=s.t;if(t<0)continue;const end=s.gr+s.hold+s.out;if(t>end){if(s.shat)for(let k=0;k<s.shat;k++){tA.copy(s.p).y+=Math.random()*s.h;deb(tA,new V3(rnd(-1,1),rnd(.3,1),rnd(-1,1)).normalize().multiplyScalar(rnd(2,4)),F*rnd(1,2),Math.random()<.5?C.frost:C.frostL,.6,9.81,{b:.3,f:.6});}SPK.splice(i,1);continue;}}
  for(const s of SPK){const t=s.t;if(t<0)continue;let e;if(t<s.gr)e=s.thr?Math.sin(Math.PI/2*t/s.gr):eob(t/s.gr)*1.0;else if(t<s.gr+s.hold)e=1;else{const u=(t-s.gr-s.hold)/s.out;e=s.shat?1:1-u*u;}
    ts.set(s.w,Math.max(.001,s.h*e),s.w);tm4.compose(s.p,s.q,ts);spMesh.setMatrixAt(n,tm4);const c=s.crk&&t>s.gr+s.hold-.3?s.crk:s.col;spCol.setRGB(c[0],c[1],c[2]);spMesh.setColorAt(n,spCol);n++;}
  spMesh.count=n;spMesh.instanceMatrix.needsUpdate=true;if(spMesh.instanceColor)spMesh.instanceColor.needsUpdate=true;}
/* ---------- 결계 맥동: 복셀 네모로 된 반구, 반경 0 → R 250ms(ease-out-quad), 알파 .35 → 0, 일반 섞기 (refs_world 14e) ---------- */
const HEM=[],hemG=new THREE.BoxGeometry(.11,.11,.012),HDIR=[];for(let la=0;la<4;la++){const el=(la+.5)/4*Math.PI/2,n=Math.max(4,Math.round(16*Math.cos(el)));for(let k=0;k<n;k++){const az=k/n*6.283+la*.4;HDIR.push(new V3(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)));}}
function ward(p,R,col){let o=null;for(const q of HEM)if(!q.on){o=q;break;}if(!o){if(HEM.length>=4)return;const m=new THREE.InstancedMesh(hemG,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}),HDIR.length);m.frustumCulled=false;S.add(m);o={m,on:false,c:new V3()};HEM.push(o);}
  o.on=true;o.t=0;o.R=R;o.c.copy(p);o.m.material.color.setRGB(col[0],col[1],col[2]);o.m.visible=true;}
function updWard(dt){for(const o of HEM){if(!o.on)continue;o.t+=dt;const u=Math.min(1,o.t/.25),r=o.R*(1-(1-u)*(1-u));o.m.material.opacity=.35*(1-u);
    HDIR.forEach((d,k)=>{tA.copy(o.c).addScaledVector(d,r);tq.setFromUnitVectors(zA,d);ts.setScalar(Math.max(.2,r*.5));tm4.compose(tA,tq,ts);o.m.setMatrixAt(k,tm4);});o.m.instanceMatrix.needsUpdate=true;if(u>=1){o.on=false;o.m.visible=false;}}}
/* ---------- 룬 원: 바깥 고리가 시계방향으로 한 칸씩 그려짐 → 봉인 4개 120ms 간격 → 150ms 빨려듦 → 400ms 흐려짐 (refs_world 13·4d: 24프레임@24fps 룬 · VFX staples) ---------- */
const RN=24,RUNES=[],ruG=new THREE.BoxGeometry(1,1,1);
function runes(p,R,col,draw,o){o=o||{};let r=null;for(const q of RUNES)if(!q.on){r=q;break;}if(!r){if(RUNES.length>=5)return null;const m=new THREE.InstancedMesh(ruG,new THREE.MeshBasicMaterial({transparent:true}),RN+4);m.frustumCulled=false;S.add(m);r={m,on:false,c:new V3()};RUNES.push(r);}
  r.on=true;r.t=0;r.c.copy(p);r.R=R;r.draw=draw;r.seal=o.seal?.12:0;r.imp=o.imp||0;r.fade=o.fade||.4;r.hold=o.hold||0;r.m.material.color.setRGB(col[0],col[1],col[2]);r.m.visible=true;r.cb=o.cb||null;r.fired=false;return r;}
function updRunes(dt){for(const r of RUNES){if(!r.on)continue;r.t+=dt;const t=r.t,tS=r.draw+(r.seal?r.seal*4:0),tI=tS+r.hold,tE=tI+r.imp,tF=tE+r.fade;
    if(!r.fired&&t>=tE){r.fired=true;if(r.cb)r.cb();}const shr=r.imp&&t>tI?1-.08*Math.min(1,(t-tI)/r.imp):1;r.m.material.opacity=t>tE?Math.max(0,1-(t-tE)/r.fade):1;
    for(let k=0;k<RN+4;k++){let s=0,a,rr=r.R*shr,h=.03;if(k<RN){a=-k/RN*6.283;s=t>=r.draw*eio(Math.min(1,k/RN))?.09:0;}else{const j=k-RN;a=-j*Math.PI/2+.785;rr=r.R*.62*shr;s=r.seal&&t>=r.draw+j*r.seal?.16:0;h=.05;}
      tA.set(r.c.x+Math.cos(a)*rr,r.c.y+h/2,r.c.z+Math.sin(a)*rr);tq.setFromAxisAngle(UP,-a);ts.set(s?(k<RN?.08:s):0,s?h:0,s?(k<RN?6.283*rr/RN*.7:s):0);tm4.compose(tA,tq,ts);r.m.setMatrixAt(k,tm4);}
    r.m.instanceMatrix.needsUpdate=true;if(t>=tF){r.on=false;r.m.visible=false;}}}
/* ---------- 그을음 자국 (refs_world 4a: 어두운 #3A3632, 20초에 걸쳐 사라짐 = Vlambeer 영속성) — 도트 네모로 ---------- */
const DCN=360,dcG=new THREE.BoxGeometry(1,.02,1),dcMesh=new THREE.InstancedMesh(dcG,new THREE.MeshBasicMaterial({color:0x3A3632,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),DCN);dcMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);dcMesh.count=0;dcMesh.frustumCulled=false;S.add(dcMesh);
const DEC=[];let dcDirty=false;
function scorch(p,R,life){const g=.167,n=Math.round(R/g);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const d=Math.hypot(i,j)/n;if(d>1||Math.random()>1.15-d)continue;if(DEC.length>=DCN)DEC.shift();DEC.push({x:Math.round(p.x/g+i)*g,y:p.y,z:Math.round(p.z/g+j)*g,s:g*(d<.5?1:rnd(.6,1)),t:0,life:life||20});}dcDirty=true;}
function updDecals(dt){if(!DEC.length&&!dcDirty)return;let n=0;for(let i=DEC.length;i--;){const d=DEC[i];d.t+=dt;if(d.t>d.life)DEC.splice(i,1);}
  for(const d of DEC){const rem=d.life-d.t,s=d.s*(rem<4?rem/4:1);tA.set(d.x,d.y,d.z);tq.identity();ts.set(s,1,s);tm4.compose(tA,tq,ts);dcMesh.setMatrixAt(n++,tm4);}dcMesh.count=n;dcMesh.instanceMatrix.needsUpdate=true;dcDirty=false;}
const groundY=(x,z)=>window.ENV&&ENV.hillH?ENV.hillH(x,z):0;
/* ---------- 불혀 (refs_world 12·14c: 3톤 계단 색 12fps · 2.1Hz 일렁임 · 연기 · 불티, 무광) ---------- */
function tongue(p,h){deb(p,new V3(rnd(-.15,.15),h*rnd(1.6,2.2),rnd(-.15,.15)),rnd(.1,.16),C.fire,rnd(.45,.7),0,{k:4,dr:1.2,ramp:'flame'});}
const FIRES=[];
function fire(pts,dur,o){o=o||{};FIRES.push({pts,t:0,dur,spread:o.spread||0,ph:pts.map(()=>Math.random()*6),char:o.char||0});}
function updFires(dt){for(let i=FIRES.length;i--;){const f=FIRES[i];f.t+=dt;const out=f.t>f.dur,bo=out?1-(f.t-f.dur)/.6:1;if(bo<=0){if(f.char)for(const p of f.pts)scorch(p,.2,10);FIRES.splice(i,1);continue;}
    f.pts.forEach((p,k)=>{if(f.spread&&f.t<k*f.spread)return;const puff=.5+.5*Math.sin(f.t*13.2+f.ph[k]);if(Math.random()<dt*9*puff*bo)tongue(tA.set(p.x+rnd(-.2,.2),p.y+.05,p.z+rnd(-.2,.2)),.3+.3*Math.random()*bo);
      if(Math.random()<dt/.8)deb(tA.set(p.x,p.y+.5,p.z),new V3(rnd(-.1,.1),.6,rnd(-.1,.1)),.12,C.smokeD,1.3,0,{k:1,dr:.6,gr:1.8,ramp:'smoke'});
      if(Math.random()<dt*2)deb(tA.set(p.x,p.y+.3,p.z),new V3(rnd(-.4,.4),1+Math.random()*.5,rnd(-.4,.4)),.04,C.ember,rnd(.8,1.4),0,{k:1,dr:.5,gr:1,ramp:'ember'});});}}
/* ================= 포탑 (refs_world 8·9·10·11·12: TF2 센트리 대기 ±45°/4초·발사 간격 · Phalanx 100~116°/s · 포는 240°/s(첫 발이 원래보다 ~0.6초 안에 늦게) · M2HB/M240 연사 · M101 주퇴 · M119A3 복좌 · M2 화염방사기) ================= */
const TP={sentry:{yaw:180,acc:720,lock:.2,idle:'sweep',kick:.04,ret:.08,pk:1.5,mz:[1,.64,0],star:.18},rail:{yaw:180,acc:720,lock:.2,idle:'sweep',kick:.08,ret:.25,pk:1,mz:[1.27,.72,0],star:.2},
  mg:{yaw:90,acc:300,lock:.3,idle:'sway',kick:.03,ret:.05,pk:.8,mz:[.85,.6,0],star:.22},cannon:{yaw:240,acc:1440,lock:0,tol:3,idle:'breath',kick:.15,art:1,mz:[.8,.55,0],ring:8,T0:.08},
  mortar:{yaw:240,acc:1440,lock:0,tol:3,idle:'breath',kick:.12,art:1,mz:[.62,1.05,0],ax:[-.64,-.77],ring:8,T0:.06},battery:{yaw:240,acc:1440,lock:0,tol:3,idle:'breath',kick:.35,art:1,mz:[1.41,.48,0],ring:12,T0:.12}};
function tst(tu){if(!tu._w){tu._w=1;tu.popT=0;tu.baseY=tu.mdl.root.position.y;tu.yaw=tu.mdl.root.rotation.y;tu.home=tu.yaw;tu.yv=0;tu.ip=Math.random()*4;tu.rt=9;tu.n=0;tu.seen=0;tu.noticeT=0;tu.lockT=0;tu.pkr=0;tu.nod=0;tu.nodT=9;tu.gt=9;tu.flr=9;tu.burst=0;tu.lastS=-9;tu.wt=0;tu.ft=0;
    const P=tu.mdl.parts||{};for(const k in P)if(!P[k].userData.p0){P[k].userData.p0=P[k].position.clone();}}}
function aim(tu,e){tst(tu);const P=TP[tu.type]||TP.sentry;tu.want=Math.atan2(e.p.x-tu.p.x,e.p.z-tu.p.z)-Math.PI/2;if(tu.tg!==e){if(!tu.tg||tu.tg.dead||tu.seen<=0)tu.noticeT=.12;tu.tg=e;tu.lockT=P.lock;}tu.seen=.3;return !!tu.aligned&&tu.lockT<=0&&tu.noticeT<=0;}
function turret(tu,dt){tst(tu);const ty=tu.type,P=TP[ty],par=tu.mdl.parts||{},g=tu.mdl.g,t=GM.G.time;
  if(tu.popT<.27){tu.popT+=dt;const r=tu.mdl.root,u=tu.popT;let sx=1,sy=1,dy=0;if(u<.09)dy=.15*(1-(u/.09)**2);else if(u<.15){const k=(u-.09)/.06;sx=1+.06*k;sy=1-.1*k;}else{const k=eob(Math.min(1,(u-.15)/.12));sx=1.06-.06*k;sy=.9+.1*k;}r.position.y=tu.baseY+dy;r.scale.set(sx,sy,sx);}// 포탑 놓기 팝 (refs_world 17)
  if(ty==='watch'){const f=par.flag;if(f){let a=.22*Math.sin(t*5.03+tu.ip);const e=nearE(tu.p,30);if(e){const yw=Math.atan2(e.p.x-tu.p.x,e.p.z-tu.p.z)-Math.PI/2;tu.fy=(tu.fy||0)+(wrap(yw)-(tu.fy||0))*Math.min(1,dt*6);a=tu.fy+.08*Math.sin(t*9);}f.rotation.y=a;}return;}
  if(ty==='firetower'){const f=par.flame;if(f){tu.flr+=dt;const q=Math.floor(t*10),j=.85+.3*fr(q+tu.ip),fl=tu.flr<.15?1+tu.flr/.15:tu.flr<.45?2-(tu.flr-.15)/.3:1;f.scale.setScalar(j*fl);}return;}
  if(ty==='spire'||ty==='barrier'||ty==='meteor'||ty==='sky'){const gm=par.gem;if(gm){tu.gt+=dt;const u=tu.gt;let o=0;if(ty==='barrier'){o=u<.15?-.03*u/.15:u<.45?-.03*(1-(u-.15)/.3):0;}else o=u<.12?.1*eob(u/.12):u<.42?.1*(1-eio((u-.12)/.3)):0;gm.position.y+=o;}
    if(ty==='barrier'){tu.wt-=dt;if(tu.wt<=0&&GM.G.phase==='raid'&&nearE(tu.p,6)){tu.wt=2;tu.gt=0;later(.15,()=>{ward(tu.p.clone().setY(tu.p.y-.5),6,hx('#5ac0c8'));});}}return;}
  if(!P)return;
  // 조준: 최대 속도 + 가속 제한, 임계 감쇠 (넘치지 않음). 단계마다 +15%
  tu.seen-=dt;if(tu.seen<=0&&tu.tg){tu.tg=null;tu.home=tu.yaw;tu.ip=0;}
  const tk=1+.15*((tu.t||1)-1),vmax=P.yaw*D2R*tk,acc=P.acc*D2R*tk;
  if(!tu.tg){// 대기
    tu.ip+=dt;if(P.idle==='sweep'){const u=tu.ip%4,A=45*D2R;let a,rev=-1;if(u<1.7)a=-A+2*A*eio(u/1.7);else if(u<2){a=A;rev=1;}else if(u<3.7)a=A-2*A*eio((u-2)/1.7);else{a=-A;rev=0;}
      if(rev>=0&&tu.rev!==rev){tu.rev=rev;if(Math.random()<.3){tu.nodT=0;tu.nod=(Math.random()<.5?-1:1)*10*D2R;}}else if(rev<0)tu.rev=-1;tu.want=tu.home+a;}
    else if(P.idle==='sway')tu.want=tu.home+20*D2R*Math.sin(tu.ip*1.047);else tu.want=tu.yaw;}
  if(tu.noticeT>0)tu.noticeT-=dt;else{const d=wrap(tu.want-tu.yaw),vt=Math.sign(d)*Math.min(vmax,Math.sqrt(2*acc*Math.abs(d)));tu.yv+=clamp(vt-tu.yv,-acc*dt,acc*dt);const st=tu.yv*dt;if(Math.abs(st)>=Math.abs(d)&&Math.sign(st)===Math.sign(d)){tu.yaw=tu.want;tu.yv=0;}else tu.yaw+=st;}
  if(tu.tg&&tu.aligned)tu.lockT-=dt;tu.aligned=Math.abs(wrap(tu.want-tu.yaw))<(P.tol||3)*D2R;tu.mdl.root.rotation.y=tu.yaw;
  // 반동 · 숨쉬기
  const bar=par.bar;tu.rt+=dt;tu.nodT+=dt;g.position.set(0,0,0);
  if(bar){const p0=bar.userData.p0,ax=P.ax||[-1,0];let off=0,pit=0;const r=tu.rt;
    if(P.art){if(r<.05)off=P.kick*(1-Math.pow(2,-10*r/.05));else if(r<.13)off=P.kick;else if(r<1.03)off=P.kick*(1-eioc((r-.13)/.9));
      if(r<.06){g.position.x=-.05*r/.06;g.position.y=.03*r/.06;}else if(r<.36){const w=1-(r-.06)/.3;g.position.x=-.05*w*w;g.position.y=.03*w*w;}
      pit=.5*D2R*Math.sin(t*1.257+tu.ip);}
    else{if(r<1/60)off=P.kick;else if(r<1/60+P.ret){const w=1-(r-1/60)/P.ret;off=P.kick*w*w;}if(r<.1){const w=1-r/.1;pit=tu.pkr*w*w;}if(P.idle==='sway'&&!tu.tg)g.position.y=.01*Math.sin(t*1.571);}
    if(tu.nodT<.5)pit+=tu.nod*Math.sin(Math.PI*Math.min(1,tu.nodT/.5));
    bar.position.set(p0.x+ax[0]*off,p0.y+ax[1]*off,p0.z);bar.rotation.z=pit;bar.scale.setScalar(tu.noticeT>.08&&ty==='sentry'?.95:1);}
  if(tu.burst>=20&&t-tu.lastS>.5){tu.burst=0;for(let k=0;k<4;k++)later(k*.37,()=>{const m=muz(tu);deb(m,new V3(rnd(-.05,.05),.4,rnd(-.05,.05)),.1,C.smoke,1,0,{k:1,dr:.4,gr:1.8});});}else if(t-tu.lastS>.5)tu.burst=0;}
function muz(tu,o){const P=TP[tu.type],m=P?P.mz:[0,.8,0];tu.mdl.root.updateMatrixWorld(true);const bar=tu.mdl.parts&&tu.mdl.parts.bar,sp=bar&&bar.children[0]?bar.children[0]:tu.mdl.g;return (o||new V3()).set(m[0],m[1],m[2]).applyMatrix4(sp.matrixWorld);}
function rightOf(a,b,o){o=o||new V3();tC.copy(b).sub(a).setY(0).normalize();return o.set(-tC.z,0,tC.x);}
/* 한 발: 반동 · 총구 별 · 탄피 · 예광탄 · 연기 (센트리/기관총/마도포) */
function gunFx(mz,b,n,P,o){const rt=rightOf(mz,b,tC.clone());if(!o.nostar)star(mz,P.star||.2,1);
  deb(mz,rt.clone().multiplyScalar(rnd(1.8,3)).add(new V3(0,rnd(1.8,3),0)),.02,C.brass,2,9.81,{k:3,b:.4,f:.4,spin:20});
  if(o.link)deb(mz,rt.clone().multiplyScalar(rnd(.6,1.2)).add(new V3(0,.4,0)),.025,C.link,4,9.81,{b:.3,f:.6,spin:6});
  if(n%5===0)tracer(mz,b);if(n%(o.link?4:3)===0)deb(mz,new V3(rnd(-.1,.1),.4,rnd(-.1,.1)),.15,C.smoke,.6,0,{k:1,dr:o.link?.3:1,gr:1.6});
  if(o.link&&n%4===0&&o.base)for(let k=0;k<2;k++)deb(o.base,new V3(rnd(-.6,.6),rnd(.8,1.4),rnd(-.6,.6)),F*.6,C.sand,.8,9.81,{b:.1,f:.9});}
/* 포 한 방: 50ms 주퇴(0.35m) → 80ms 멈춤 → 900ms 복좌(끝 10% 완충) · 포가 0.03m 들썩 · 연기 고리(0.3 → 1.2m, 2 → 0.3m/s) · 땅 먼지 고리 2.5m/200ms */
function artFx(mz,dir,base,P){star(mz,.5,2);const n=P.ring||10,up=Math.abs(dir.y)<.9?UP:zA,a1=tA.copy(dir).cross(up).normalize().clone(),a2=tB.copy(dir).cross(a1).normalize().clone();
  for(let k=0;k<n;k++){const a=k/n*6.283,rd=a1.clone().multiplyScalar(Math.cos(a)).addScaledVector(a2,Math.sin(a));deb(mz.clone().addScaledVector(rd,.3*(P.kick/.35+.3)),rd.multiplyScalar(2.86).addScaledVector(dir,2),rnd(.1,.16),C.smokeD,rnd(.8,1),0,{k:1,dr:2.7,gr:1.6});}
  for(let k=0;k<6;k++)deb(mz,a1.clone().multiplyScalar((k%2?1:-1)*rnd(.5,1)).addScaledVector(dir,.6).add(new V3(0,.3,0)),rnd(.12,.2),C.smokeD,rnd(1,1.4),0,{k:1,dr:1.2,gr:2});
  if(base){for(let k=0;k<12;k++){const a=k/12*6.283;deb(base.clone().add(new V3(Math.cos(a)*.3,.05,Math.sin(a)*.3)),new V3(Math.cos(a)*16,0,Math.sin(a)*16),rnd(.08,.13),C.dust,.45,0,{k:1,dr:7,gr:1.5});}
    for(const s of [-1,1])for(let k=0;k<3;k++)deb(base.clone().addScaledVector(a1,s*.35).addScaledVector(dir,-.4),new V3(rnd(-.4,.4),rnd(.6,1.2),rnd(-.4,.4)),F*.7,C.earth,.7,9.81,{b:.1,f:.9});}
  shk(P.T0||.12,mz,3,30,'art');}
function shot(tu,b,kind){tst(tu);const P=TP[tu.type]||TP.sentry,mz=muz(tu);tu.rt=0;tu.n++;tu.burst++;tu.lastS=GM.G.time;
  if(P.art){const dir=b?b.clone().sub(mz).normalize():new V3(1,0,0);if(tu.type==='mortar')dir.set(Math.cos(tu.yaw)*.6,.8,-Math.sin(tu.yaw)*.6).normalize();artFx(mz,dir,tu.p.clone().setY(tu.p.y-.55),P);return mz;}
  tu.pkr=(P.pk+rnd(-.5,.5))*D2R;const skip=tu.type==='sentry'&&(tu.t||1)>=2&&tu.n%2===0;gunFx(mz,b,tu.n,P,{nostar:skip,link:tu.type==='mg',base:tu.p.clone().setY(tu.p.y-.35)});
  if(tu.type==='rail')shk(.05,mz,2,15,'rail');return mz;}
/* 화염 탑: 불씨 0.15 → 0.3m 150ms 부풀고, 120ms 동안 6m 불줄기(초당 40개 비율, 9m/s, 끌림 1.2, 12fps 계단 색) + 불티 */
function flame(o,dir){for(let k=0;k<4;k++)later(k*.03,()=>{for(let j=0;j<4;j++)deb(tA.copy(o).addScaledVector(dir,.1),dir.clone().multiplyScalar(9*rnd(.85,1.1)).add(new V3(rnd(-.6,.6),rnd(-.3,.6),rnd(-.6,.6))),rnd(.12,.18),C.fire,.65,0,{k:4,dr:1.2,ramp:'flame'});});
  for(let k=0;k<4;k++)deb(o,new V3(rnd(-.5,.5),1+Math.random()*.5,rnd(-.5,.5)),.04,C.ember,rnd(.8,1.4),0,{k:1,dr:.5,gr:1,ramp:'ember'});
  later(.15,()=>{for(let k=0;k<2;k++)deb(o,new V3(rnd(-.2,.2),-.5,rnd(-.2,.2)),.07,C.fire,.3,9.81,{k:4,ramp:'flame'});});}
function fireShot(tu,dir){tst(tu);tu.flr=0;flame(tu.p.clone().setY(tu.p.y+1.6),dir);}
function gemPop(tu){tst(tu);tu.gt=0;}
/* 운석 포탑: 룬 원 600ms(시계방향) → 120ms 빨려듦 → 하늘 24m에서 바위 덩어리가 450ms 가속 낙하 (refs_world 4b·4d: VFX staples 예고 · 투석 바위 5~7큐브) */
const ROCK=[],rkG=new THREE.BoxGeometry(1,1,1),rkM=[hx('#6c665f'),hx('#5a5550'),hx('#7e776f')].map(c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c[0],c[1],c[2])}));
function meteor(c,T){runes(c.clone().setY(.03),1.5,hx('#F6B44B'),.6,{imp:.12,fade:.3});for(let k=0;k<12;k++){const a=k/12*6.283;deb(new V3(c.x+Math.cos(a)*1.8,.15,c.z+Math.sin(a)*1.8),null,F*1.4,C.fire,.95,0,{k:5,p1:new V3(c.x,.3,c.z),dur:.12,dl:T-.12-.05,ease:1});}
  const g=new THREE.Group();for(let k=0;k<6;k++){const m=new THREE.Mesh(rkG,rkM[k%3]);const s=rnd(.22,.34);m.scale.setScalar(s);m.position.set(rnd(-.15,.15),rnd(-.15,.15),rnd(-.15,.15));g.add(m);}g.visible=false;S.add(g);ROCK.push({g,c:c.clone(),t:0,T,w:new V3(rnd(2,4),rnd(2,4),0)});}
function updRocks(dt){for(let i=ROCK.length;i--;){const r=ROCK[i];r.t+=dt;const st=r.T-.45;if(r.t<st)continue;const u=Math.min(1,(r.t-st)/.45);r.g.visible=true;r.g.position.set(r.c.x-2*(1-u*u),r.c.y+24*(1-u*u),r.c.z-1.5*(1-u*u));r.g.rotation.x+=r.w.x*dt;r.g.rotation.y+=r.w.y*dt;
    if(u>=1){S.remove(r.g);W.scatter(r.c.clone().setY(r.c.y+.2),'rock',null,{nC:8,nH:6,nD:6,sp:1.4});ROCK.splice(i,1);}}}
/* 하늘 포탑(번개): 룬 원 400ms 예고 → 1프레임 #F7F3CF 기둥(0.3m) → 2프레임 #E9E2A0 + 갈래 3 → 그을음 (refs_world 4d) */
const BOLTS=[],blG=new THREE.BoxGeometry(1,1,1),blM1=new THREE.MeshBasicMaterial({color:0xF7F3CF}),blM2=new THREE.MeshBasicMaterial({color:0xE9E2A0});
function skyMark(c,T){runes(c.clone().setY(.03),1.2,hx('#E9E2A0'),T,{fade:.2});}
function strike(c){const g=new THREE.Group(),col=new THREE.Mesh(blG,blM1);col.scale.set(.3,30,.3);col.position.set(c.x,c.y+15,c.z);g.add(col);
  for(let k=0;k<3;k++){let a=new V3(c.x,c.y+rnd(.6,1.4),c.z);const ang=k*2.09+rnd(-.4,.4);for(let s=0;s<3;s++){const b=a.clone().add(new V3(Math.cos(ang)*rnd(.3,.6),-rnd(.1,.4),Math.sin(ang)*rnd(.3,.6)));const m=new THREE.Mesh(blG,blM1);m.scale.set(.07,.07,a.distanceTo(b));m.position.copy(a).lerp(b,.5);m.lookAt(b);g.add(m);a=b;}}
  S.add(g);BOLTS.push({g,f:0});scorch(new V3(c.x,groundY(c.x,c.z)+.01,c.z),.9,20);}
function updBolts(){for(let i=BOLTS.length;i--;){const b=BOLTS[i];b.f++;if(b.f===2)b.g.children.forEach(m=>m.material=blM2);if(b.f>3){S.remove(b.g);BOLTS.splice(i,1);}}}
/* 서리 포탑: 1.5초마다 서리 조각 고리가 땅을 따라 사거리까지 600ms에 퍼짐 + 발밑 가시 5개 솟았다 부서짐 (refs_world 14d) */
function frost(tu,R){tst(tu);tu.ft-=.5;if(tu.ft>0)return;tu.ft=1.5;const c=tu.p.clone().setY(tu.p.y-.55);
  for(let k=0;k<20;k++){const a=k/20*6.283+rnd(-.1,.1);deb(new V3(c.x+Math.cos(a)*.5,c.y+.06,c.z+Math.sin(a)*.5),null,F*rnd(1,2),Math.random()<.5?C.frost:C.frostL,.95,0,{k:5,p1:new V3(c.x+Math.cos(a)*R,c.y+.06,c.z+Math.sin(a)*R),dur:.6,end:.3});}
  for(let k=0;k<5;k++){const a=k/5*6.283+rnd(-.3,.3);spike(new V3(c.x+Math.cos(a)*.75,c.y,c.z+Math.sin(a)*.75),rnd(.4,.6),.08,C.frost,{tilt:.35,hold:.6,shat:3,crk:C.frostD});}}
/* 소환진: 고리 600ms + 봉인 4개(120ms 간격) + 150ms 빨려듦 → 소환 (refs_world 13) */
function circle(p,cb){const r=runes(p.clone().setY(Math.max(.03,p.y)),1.2,hx('#8E7BC4'),.6,{seal:1,imp:.15,fade:.4,cb});if(!r)cb();shk(.1,p,0,6,'summon');}
/* 덩굴(가시덩굴 함정 · 묘목 포탑): 덩굴 5~7개 0 → 0.5m 120ms(되튐), 1.2초 버팀, 300ms 시듦 + 잎 조각 */
function vines(p){const n=5+((Math.random()*3)|0);for(let k=0;k<n;k++){const a=k/n*6.283+rnd(-.3,.3);spike(new V3(p.x+Math.cos(a)*.3,p.y,p.z+Math.sin(a)*.3),rnd(.4,.55),.06,Math.random()<.5?C.leaf:C.leafL,{tilt:.3,hold:1.2,out:.3});}
  later(1.5,()=>{for(let k=0;k<6;k++)deb(tA.set(p.x,p.y+.3,p.z),new V3(rnd(-1,1),rnd(.5,1.5),rnd(-1,1)),F,C.leaf,.8,9.81,{b:.1,f:.9});});}
/* ================= 함정 (refs_world 14: 철조망 지름 0.84m · Orcs Must Die 발동/재장전 · 체코 고슴도치 · 화염 지대 · 서리 결정) ================= */
const TRAPCD=new Map();
function trap(tk,cx,cz,e){const k=cx+','+cz,now=GM.G.time,c=W.cellCenter(cx,0,cz);c.y=0;
  if(tk===0){if((TRAPCD.get(k)||0)>now)return;TRAPCD.set(k,now+.6);for(const [dx,dz] of [[-.13,-.13],[.13,-.13],[-.13,.13],[.13,.13],[0,0]])spike(new V3(c.x+dx,.02,c.z+dz),.22,.035,C.steelL,{gr:.06,hold:.08,out:.3,thr:1});for(let q=0;q<2;q++)deb(tA.set(c.x,.05,c.z),new V3(rnd(-.5,.5),.3,rnd(-.5,.5)),F*.5,C.dust,.6,0,{k:1,dr:3,gr:1.6});}
  else if(tk===1){if((e._snagT||0)>now)return;e._snagT=now+1.5;snag(e.p);}}
function snag(p){// 철조망 고리가 80ms에 15% 조였다 6Hz 스프링(감쇠비 0.2)으로 600ms 풀림 + 천 조각 2~3
  for(let k=0;k<8;k++){const a=k/8*6.283;deb(new V3(p.x+Math.cos(a)*.42,.3,p.z+Math.sin(a)*.42),null,.035,C.steelL,.7,0,{k:5,p1:new V3(p.x+Math.cos(a)*.36,.3,p.z+Math.sin(a)*.36),dur:.08,end:.2});}
  for(let k=0;k<2+((Math.random()*2)|0);k++)deb(new V3(p.x,rnd(.3,.9),p.z),new V3(rnd(-1,1),rnd(.5,1.5),rnd(-1,1)),.04,C.cloth,1,9.81,{b:.1,f:.9,spin:8});}
function claymore(c){const out=new V3(c.x,0,c.z).normalize();if(!out.lengthSq())out.set(0,0,1);star(c.clone().setY(.35),.6,2);
  for(let k=0;k<40;k++){const v=out.clone().add(new V3(rnd(-.55,.55),rnd(.05,.5),rnd(-.55,.55))).normalize().multiplyScalar(rnd(6,12));deb(c.clone().setY(.25),v,F*rnd(.6,1),Math.random()<.5?C.steel:C.earth,rnd(.6,1),9.81,{b:.3,f:.7});}}
/* ================= 방어시설 (요새 굽힌 복셀이라 몸통은 안 돌고, 쏘는 자리에서 같은 동작) ================= */
function fortShot(d,b,kind){d.n=(d.n||0)+1;const mz=d.p;
  if(kind==='mg'){gunFx(mz,b,d.n,{star:d.id==='mg'?.22:.18},{link:d.id==='mg',base:d.p.clone().setY(d.p.y-.4)});}
  else if(kind==='cannon'){const dir=b.clone().sub(mz).normalize();artFx(mz.clone(),dir,d.p.clone().setY(Math.max(0,d.p.y-.5)),{kick:.35,ring:12,T0:.12});}
  else if(kind==='fire'){flame(mz.clone(),b.clone().sub(mz).normalize());}}
function fortField(d,inside){const now=GM.G.time;
  if(d.id==='ward'){if(inside.length&&!(d.wt>now)){d.wt=now+2;later(.15,()=>ward(d.p.clone().setY(Math.max(0,d.p.y-.3)),d.r,hx('#5ac0c8')));}}
  else if(d.id==='wire'){for(const e of inside)if(!(e._snagT>now)){e._snagT=now+1.5;snag(e.p);}}
  else if(d.id==='trap'){for(const e of inside)if(e.def&&e.def.siege&&!(e._hgT>now)){e._hgT=now+.5;for(let k=0;k<6;k++)deb(e.p.clone().setY(.2),new V3(rnd(-1,1),rnd(.2,1),rnd(-1,1)).normalize().multiplyScalar(rnd(6,10)),.02,W.RAMP.spark[0][1],rnd(.15,.3),9.81,{k:2,b:.4,ramp:'spark'});}}
  else if(d.id==='fireground'){if(inside.length&&!(d.fireT>now)){d.fireT=now+4.6;const pts=[],a=d.a,b=d.b,e0=inside[0].p;const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/CS));
      for(let k=0;k<=n;k++)pts.push(new V3(a[0]+(b[0]-a[0])*k/n,0,a[1]+(b[1]-a[1])*k/n));pts.sort((p,q)=>Math.hypot(p.x-e0.x,p.z-e0.z)-Math.hypot(q.x-e0.x,q.z-e0.z));fire(pts,4,{spread:.15,char:1});}}
  else if(d.id==='frost'){for(const e of inside)if(!(e._fzT>now)){e._fzT=now+2;const p=e.p;for(let k=0;k<6;k++){const a=k/6*6.283+rnd(-.3,.3);spike(new V3(p.x+Math.cos(a)*.35,0,p.z+Math.sin(a)*.35),rnd(.4,.6),.07,Math.random()<.5?C.frost:C.frostL,{tilt:.35,hold:1.5,shat:2,crk:C.frostD});}}}
  else if(d.fx==='grow'){for(let k=0;k<3;k++){const a=Math.random()*6.283,r=Math.random()*d.r;deb(new V3(d.p.x+Math.cos(a)*r,rnd(.3,2.5),d.p.z+Math.sin(a)*r),new V3(rnd(-.1,.1),.35,rnd(-.1,.1)),F,Math.random()<.5?C.leaf:C.leafL,1.4,0,{k:1,dr:.5,gr:1.2});}}}
/* ================= 문 (refs_world 7: ADA 문닫이 5초/마지막 걸쇠 따로 · 스윙 게이트 6~10초 · 내리닫이 쇠창살은 자기 무게로 떨어짐 · 마법 막 잔물결) ================= */
const GT={st:null,leaves:null,ref:null};
const MAGIC=new Set(['mana','rune','star']);
function gateCells(){const D2=GM.DOOR;return D2.cells.map(c=>W.ci(c.x,c.y,c.z)).filter(i=>W.CMAT[i]&&(W.CFL[i]&W.FL.door));}
function gateDone(){const g=GT.st;if(!g)return;for(const m of g.meshes){S.remove(m);m.geometry.dispose();}if(g.hide){for(const i of g.cells){W.HIDE.delete(i);const x=i%W.NX,z=Math.floor(i/W.NX)%W.NZ,y=Math.floor(i/(W.NX*W.NZ));W.markCell(x,y,z);}}GT.st=null;}
function gate(open){gateDone();const cells=gateCells();if(!cells.length)return;const xyz=cells.map(i=>[i%W.NX,Math.floor(i/(W.NX*W.NZ)),Math.floor(i/W.NX)%W.NZ]),cnt={};let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
  for(const [x,y,z] of xyz){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z);}cells.forEach(i=>{const m=W.CMATS[W.CMAT[i]];cnt[m]=(cnt[m]||0)+1;});
  const mat=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0],kind=MAGIC.has(mat)?'magic':W.matCls(mat)===2?'lift':'swing',lx=x1-x0>=z1-z0,H=(y1-y0+1)*CS;
  const wx=c=>(c-W.NX/2)*CS,wz=c=>(c-W.NZ/2)*CS,cx=(wx(x0)+wx(x1+1))/2,cz=(wz(z0)+wz(z1+1))/2,y0w=y0*CS,inside=lx?new V3(0,0,-Math.sign(cz)||-1):new V3(-Math.sign(cx)||-1,0,0);
  const g={kind,open,t:0,cells,meshes:[],hide:!open,H,lx,inside,c:new V3(cx,y0w,cz),w:lx?(x1-x0+1)*CS:(z1-z0+1)*CS,dust:0,slam:false};
  if(!open)for(const i of cells){W.HIDE.add(i);const x=i%W.NX,z=Math.floor(i/W.NX)%W.NZ,y=Math.floor(i/(W.NX*W.NZ));W.markCell(x,y,z);}
  if(kind==='swing'){const q0=lx?x0:z0,half=Math.floor(((lx?x1:z1)-q0+1)/2);for(const side of [0,1]){const sc=cells.filter((i,k)=>{const q=lx?xyz[k][0]:xyz[k][2];return side?q>=q0+half:q<q0+half;});if(!sc.length)continue;
      const o=lx?new V3(side?wx(x1+1):wx(x0),y0w,cz):new V3(cx,y0w,side?wz(z1+1):wz(z0)),geo=W.cellsGeo(sc,true,o);if(!geo)continue;const m=new THREE.Mesh(geo,W.vmat);m.position.copy(o);S.add(m);
      const v=lx?new V3(side?-1:1,0,0):new V3(0,0,side?-1:1),sg=(v.z*inside.x-v.x*inside.z)>0?1:-1;m.userData.sg=sg;g.meshes.push(m);}}
  else if(kind==='lift'){const o=new V3(cx,y0w,cz),geo=W.cellsGeo(cells,true,o);if(geo){const m=new THREE.Mesh(geo,W.vmat);m.position.copy(o);S.add(m);g.meshes.push(m);}}
  else{const NL=(y1-y0+1)*6;for(let L=0;L<NL;L++){const yv=y0*6+L,o=new V3(cx,(yv+.5)*F,cz),geo=W.cellsGeo(cells,false,o,(x,y)=>y===yv);if(!geo)continue;const m=new THREE.Mesh(geo,W.vmat);m.position.copy(o);m.userData.L=L;m.userData.NL=NL;S.add(m);g.meshes.push(m);}}
  GT.st=g;GT.ref=GM.DOOR.cells[0];upGate(0);}
function upGate(dt){const g=GT.st;if(!g)return;if(GM.DOOR.cells[0]!==GT.ref){gateDone();return;}g.t+=dt;const t=g.t;let end=9;
  if(g.kind==='swing'){let a;// 도: 0 닫힘 → 90 열림
    if(g.open){if(t<.12)a=-Math.sin(Math.PI/2*t/.12);else if(t<1.72)a=-1+91*eio((t-.12)/1.6);else{const r=t-1.72;a=90+(r<.25?4.2*Math.exp(-9.4*r)*Math.sin(16.3*r):0);}
      if(t<.52&&g.dust<4&&t>.12+g.dust*.1){g.dust++;for(const m of g.meshes)for(let k=0;k<2;k++)deb(tA.copy(m.position).add(new V3(rnd(-.15,.15),.05,rnd(-.15,.15))),new V3(rnd(-.4,.4),.35,rnd(-.4,.4)),F*.6,C.dust,.8,0,{k:1,dr:3,gr:1.6});}end=Infinity;}
    else{if(t<1.3)a=90-78*(1-Math.cos(Math.PI/2*t/1.3));else if(t<1.42)a=12*(1-(t-1.3)/.12);else{const r=t-1.42;a=1.5*Math.abs(Math.sin(Math.PI*r/.1))*Math.exp(-r/.07);if(!g.slam){g.slam=true;slamFx(g,12,6);GM.hitstop&&GM.hitstop(40);shk(.15,g.c,3,15,'gate');}}end=1.75;}
    const wob=!g.open&&t>1.42?1*D2R*Math.exp(-(t-1.42)/.1)*Math.sin((t-1.42)*60):0;for(const m of g.meshes){m.rotation.y=m.userData.sg*a*D2R;m.rotation.x=wob*(g.lx?1:0);m.rotation.z=wob*(g.lx?0:1);}}
  else if(g.kind==='lift'){const m=g.meshes[0];let y;const top=g.H+.1;
    if(g.open){if(t<.2)y=-.02*Math.sin(Math.PI/2*t/.2);else y=-.02+(top+.02)*trz(Math.min(1,(t-.2)/3.2),.047,.0625);end=Infinity;}
    else{if(t<.08)y=top+.01*Math.sin(t*120);else if(t<.93){const u=(t-.08)/.85;y=top*(1-u*u);}else{const r=t-.93;y=.05*Math.abs(Math.sin(Math.PI*r/.12))*Math.max(0,1-r/.24);if(!g.slam){g.slam=true;slamFx(g,14,0,true);shk(.3,g.c,3,20,'gate');}}end=1.2;}
    if(m)m.position.y=g.c.y+y;}
  else{const NL=g.meshes.length?g.meshes[0].userData.NL:1;
    for(const m of g.meshes){const L=m.userData.L;let s,dy=0;if(g.open){const u=clamp((t-L*.1)/.3,0,1),e=u*u*(2.70158*u-1.70158);s=1-e;dy=.2*u;}else{const k=NL-1-L,u=clamp((t-k*(.8/NL))/.15,0,1);s=eob(u);}m.scale.set(Math.max(0,s),Math.max(0,s),Math.max(0,s));m.position.y=(m.userData.y0==null?(m.userData.y0=m.position.y):m.userData.y0)+dy;m.visible=s>.01;}
    if(g.open)end=NL*.1+.35;else{end=.95+.2;if(!g.slam&&t>.95){g.slam=true;ward(g.c.clone().setY(g.c.y+g.H/2),g.w/2,hx('#5ac0c8'));}}}
  if(t>=end)gateDone();}
function slamFx(g,nf,nt,sparks){const dir=g.lx?new V3(1,0,0):new V3(0,0,1);for(let k=0;k<nf;k++){tA.copy(g.c).addScaledVector(dir,rnd(-g.w/2,g.w/2));tA.y+=.05;deb(tA,g.inside.clone().multiplyScalar(rnd(.6,1.4)*(Math.random()<.5?1:-1)).add(new V3(0,.3,0)),F*rnd(.6,1),C.dust,rnd(.7,1),0,{k:1,dr:3,gr:1.8});}
  for(let k=0;k<nt;k++){tA.copy(g.c).addScaledVector(dir,rnd(-g.w/2,g.w/2));tA.y+=g.H;deb(tA,new V3(rnd(-.3,.3),-.3,rnd(-.3,.3)),F*.6,C.dust,.9,0,{k:1,dr:3,gr:1.6});}
  if(sparks)for(const s of [-1,1])for(let k=0;k<2;k++)deb(tA.copy(g.c).addScaledVector(dir,s*g.w/2).setY(g.c.y+.05),new V3(rnd(-1,1),rnd(.3,1),rnd(-1,1)).normalize().multiplyScalar(rnd(6,9)),.02,W.RAMP.spark[0][1],rnd(.15,.3),9.81,{k:2,b:.4,ramp:'spark'});}
/* ================= 사다리 (refs_world 15: OSHA 4:1 기울기 · Bannerlord 사다리 세우기/밀어내기 · 강체 막대 넘어짐) ================= */
const LAD=[];
function ladder(l,dir){const r=l.mdl.root;r.rotation.order='YXZ';const H=Math.max(1,l.top*CS),th=12*D2R,c=W.cellCenter(l.x,0,l.z);c.y=0;c.addScaledVector(dir,-(CS*.5+H*Math.tan(th)));r.position.copy(c);l.p=c;
  r.rotation.set(-Math.PI/2,Math.atan2(dir.x,dir.z),0);r.scale.y=H/Math.cos(th)/3.2;l.th=th;LAD.push({l,t:0,mode:'up'});for(let k=0;k<6;k++)deb(c.clone().setY(.05),new V3(rnd(-.6,.6),.3,rnd(-.6,.6)),F*.6,C.earth,.8,0,{k:1,dr:3,gr:1.6});}
function ladderDie(l){const a=LAD.find(q=>q.l===l);if(a){a.mode='die';a.t=0;a.a0=l.mdl.root.rotation.x;}else LAD.push({l,t:0,mode:'die',a0:l.mdl.root.rotation.x});
  for(const e of GM.EN)if(!e.dead&&e.st==='climb'&&e.climb&&Math.hypot(e.p.x-l.p.x,e.p.z-l.p.z)<1.4){e.climb.ph=2;e.vy=0;}}
function updLadders(dt){for(let i=LAD.length;i--;){const q=LAD[i],l=q.l,r=l.mdl.root;q.t+=dt;const t=q.t,th=l.th||12*D2R;
    if(q.mode==='up'){if(GM.G.phase!=='raid'&&!l.dead){VX.free(l.mdl);LAD.splice(i,1);continue;}let a;
      if(t<.7)a=-90*D2R+95*D2R*eio(t/.7);else if(t<1.15){const u=(t-.7)/.45;a=5*D2R+(th-5*D2R)*u*u;}
      else{const r2=t-1.15;if(!q.hit){q.hit=1;const top=W.colTop(l.x,l.z)-1;if(top>=0){const j=W.ci(l.x,top,l.z);if(W.CMAT[j]&&W.CCHIP[j]<1){W.CCHIP[j]=1;W.stamp(l.x,top,l.z);W.markCell(l.x,top,l.z);}const p=W.cellCenter(l.x,top,l.z);for(let k=0;k<4;k++)deb(p,new V3(rnd(-.4,.4),rnd(-.2,.3),rnd(-.4,.4)),F*.6,C.dust,.8,0,{k:1,dr:3,gr:1.6});}}
        a=th-(r2<.12?2*D2R*Math.sin(Math.PI*r2/.12):0)+(r2>=.12?1.5*D2R*Math.exp(-(r2-.12)/.13)*Math.sin((r2-.12)*37.7):0);
        if(r2>.15&&!q.ready){q.ready=1;if(!l.dead)GM.LADDERS.push(l);}if(r2>.6){r.rotation.x=th;LAD.splice(i,1);continue;}}
      r.rotation.x=a;}
    else{const u=Math.min(1,t/.9),a=q.a0-(q.a0+Math.PI/2)*u*u;r.rotation.x=a;if(u>=1){const p=l.p.clone();for(let k=0;k<10;k++)deb(p.clone().addScaledVector(new V3(-Math.sin(r.rotation.y),0,-Math.cos(r.rotation.y)),rnd(.3,l.top*CS)).setY(.08),new V3(rnd(-.8,.8),.4,rnd(-.8,.8)),F*rnd(.6,1),C.earth,1,0,{k:1,dr:3,gr:1.8});
        W.scatter(p.clone().setY(.3),'wood',null,{nC:6,nH:8,nD:0,sp:.8});VX.free(l.mdl);LAD.splice(i,1);}}}}
/* ================= 공성탑 (refs_world 16: 탑 꼭대기 다리를 성벽에 내림 · Helepolis · Bannerlord) ================= */
const TOW=[];
function tower(e,entry){TOW.push({e,entry,t:0});const p=e.p;for(let k=0;k<8;k++)deb(new V3(p.x+rnd(-.9,.9),.1,p.z+rnd(-.9,.9)),new V3(rnd(-.6,.6),.4,rnd(-.6,.6)),F*.8,C.earth,1,0,{k:1,dr:3,gr:1.8});}
function updTowers(dt){for(let i=TOW.length;i--;){const q=TOW[i],e=q.e;if(e.dead){TOW.splice(i,1);continue;}q.t+=dt;const t=q.t,g=e.mdl.g,br=e.mdl.parts&&e.mdl.parts.bridge;
    g.rotation.x=t<.35?2*D2R*Math.exp(-6.3*t)*Math.cos(10.9*t):0;
    let a=0;if(t<.35)a=0;else if(t<.5)a=-5*D2R*eio((t-.35)/.15);else if(t<1.4){const u=(t-.5)/.9;a=-5*D2R+95*D2R*u*u;}
    else{const r=t-1.4;a=90*D2R-3*D2R*Math.abs(Math.sin(Math.PI*r/.1))*Math.max(0,1-r/.2);if(!q.slam){q.slam=1;GM.hitstop&&GM.hitstop(40);shk(.25,e.p,4,18,'tower');
        const ent=q.entry,top=W.colTop(ent.x,ent.z)-1;if(top>=0){const j=W.ci(ent.x,top,ent.z);if(W.CMAT[j]&&W.CCHIP[j]<1){W.CCHIP[j]=1;W.stamp(ent.x,top,ent.z);W.markCell(ent.x,top,ent.z);}const p=W.cellCenter(ent.x,top,ent.z);p.y+=CS*.5;for(let k=0;k<12;k++)deb(p,new V3(rnd(-1,1),rnd(.2,.8),rnd(-1,1)),F*rnd(.6,1),C.dust,rnd(.8,1.1),0,{k:1,dr:3,gr:1.8});}}
      if(r>.25&&!q.go){q.go=1;GM.LADDERS.push(q.entry);}if(r>.3){if(br)br.rotation.x=90*D2R;TOW.splice(i,1);continue;}}
    if(br)br.rotation.x=a;}}
/* ================= 폭발 · 폭탄 블록 ================= */
/* 폭발이 월드에 남기는 것 (refs_world 0.4·4: R6 폭발 안쪽 파편 증발 · Vlambeer 영속성 그을음 · 80.lv VFX staples · 포탄 흙기둥 h=v²/2g): 반경 절반 파편 증발 · 그을음 20초 · 큰 폭발은 흙기둥 · 횃불 기울임 */
function blast(p,r,o){o=o||{};W.vaporize(p,r*.5);if(window.ENV&&ENV.blastTorches)ENV.blastTorches(p,r);
  const h=W.rayGrid(p.clone().setY(p.y+.05),new V3(0,-1,0),1.4);if(h&&!h.ground&&p.y>=1.3)scorch(new V3(p.x,p.y+.05-h.t+.012,p.z),Math.min(1.8,.5*r),20);}// 땅 그을음은 explodeFx가 함 → 여기선 성벽 윗면만
/* 폭탄 블록: 300ms 심지 — 붉은 띠가 3번 깜빡이며 1.15배 부풂 → 폭발 (연쇄가 한 박자씩 읽힘) */
const BOMBS=[],bbG=new THREE.BoxGeometry(CS*.92,CS*.92,CS*.92),bbM=[new THREE.MeshBasicMaterial({color:0x2a2a2e}),new THREE.MeshBasicMaterial({color:0xe04a30})];
function bomb(x,y,z,go){const m=new THREE.Mesh(bbG,bbM[0]),c=W.cellCenter(x,y,z);m.position.copy(c);S.add(m);BOMBS.push({m,c,t:0,go});}
function updBombs(dt){for(let i=BOMBS.length;i--;){const b=BOMBS[i];b.t+=dt;b.m.material=bbM[Math.floor(b.t/.05)%2];b.m.scale.setScalar(1+.15*Math.min(1,b.t/.3));if(b.t>=.3){S.remove(b.m);BOMBS.splice(i,1);b.go(b.c);}}}
/* ================= 타는 칸 · 재생 칸 · 살아 있는 성벽 (refs_world 14c 불 · 18 수리 단계 되돌림) — 1초마다 가까운 칸만 훑음 ================= */
let scanT=0;const BURN=[],REGEN=[];
function scanCells(){BURN.length=0;REGEN.length=0;const FL=W.FL,pl=GM.pl.p,[px,,pz]=W.toCell(pl),R=60;
  for(let z=Math.max(0,pz-R);z<Math.min(W.NZ,pz+R);z++)for(let x=Math.max(0,px-R);x<Math.min(W.NX,px+R);x++)for(let y=0;y<W.NY;y++){const i=W.ci(x,y,z);if(!W.CMAT[i])continue;const f=W.CFL[i];
    if((f&FL.burn)&&BURN.length<40)BURN.push(i);else if((f&(FL.regen|FL.living)||W.CMATS[W.CMAT[i]]==='seed')&&REGEN.length<40)REGEN.push(i);
    if(W.CCHIP[i]&&W.CHP[i]>0){const cl=W.chipLevel(i);if(cl<W.CCHIP[i]&&!W.RP.some(r=>r.i===i)){W.CCHIP[i]=cl;W.stamp(x,y,z);W.markCell(x,y,z);}}}}
function updCells(dt){scanT-=dt;if(scanT<=0){scanT=1;scanCells();}
  for(const i of BURN){if(!W.CMAT[i])continue;if(Math.random()<dt*6){const x=i%W.NX,z=Math.floor(i/W.NX)%W.NZ,y=Math.floor(i/(W.NX*W.NZ)),p=W.cellCenter(x,y,z);tongue(tA.set(p.x+rnd(-.2,.2),p.y+CS*.5,p.z+rnd(-.2,.2)),.35);
      if(Math.random()<.15)deb(tA.set(p.x,p.y+CS*.6,p.z),new V3(rnd(-.1,.1),.6,rnd(-.1,.1)),.1,C.smokeD,1.2,0,{k:1,dr:.6,gr:1.8,ramp:'smoke'});}}
  for(const i of REGEN){if(!W.CMAT[i]||W.CHP[i]>=W.CMAX[i]&&Math.random()<.7)continue;if(Math.random()<dt/1.2){const x=i%W.NX,z=Math.floor(i/W.NX)%W.NZ,y=Math.floor(i/(W.NX*W.NZ)),p=W.cellCenter(x,y,z);deb(tA.set(p.x+rnd(-.25,.25),p.y+rnd(-.2,.25),p.z+rnd(-.25,.25)),new V3(0,.3,0),F,Math.random()<.5?C.leaf:C.leafL,1.2,0,{k:1,dr:.4,gr:1.3});}}}
/* ---------- 공통 ---------- */
function nearE(p,r){let best=null,bd=r;for(const e of GM.EN){if(e.dead||e.st==='tunnel')continue;const d=Math.hypot(e.p.x-p.x,e.p.z-p.z);if(d<bd){bd=d;best=e;}}return best;}
const fr=v=>{const s=Math.sin(v*12.9898)*43758.5453;return s-Math.floor(s);};
function tick(dt){if(!window.GM)return;for(let i=Q.length;i--;){const q=Q[i];q.t-=dt;if(q.t<=0){Q.splice(i,1);q.fn();}}
  for(const o of STARS)if(o.f>0&&--o.f<=0)o.sp.visible=false;
  for(const o of TR){if(!o.on)continue;o.s+=120*dt;if(o.s>o.L){o.on=false;o.m.visible=false;continue;}o.m.position.copy(o.a).addScaledVector(o.d,Math.min(o.s,o.L-.3));}
  updSpikes(dt);updWard(dt);updRunes(dt);updDecals(dt);updFires(dt);updRocks(dt);updBolts();updLadders(dt);updTowers(dt);upGate(dt);updBombs(dt);if(GM.G.phase!=='menu')updCells(dt);}
return {tick,shk,aim,turret,shot,fireShot,gemPop,meteor,skyMark,strike,frost,circle,vines,trap,claymore,fortShot,fortField,gate,ladder,ladderDie,tower,blast,bomb,scorch,star,tracer,spike,ward,runes,fire,later,
  get busy(){return !!GT.st;},_:{SPK,DEC,LAD,TOW,GT,HEM,RUNES,FIRES}};})();
