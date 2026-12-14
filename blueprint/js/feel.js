/* 손맛 v2 (2026-12-10 동작 전면 재제작): 무기 종류(권총·기관단총·소총·기관총·산탄·저격·유탄·회전포·완드·지팡이·홀)마다
   질량 기반 스프링 반동 · 움직이는 부품(슬라이드·펌프·볼트·덮개·벨트·꺾는 총열·탄창) · 종류별 재장전 · 정조준/교체/달리기 시간 · 숨쉬기/걷기
   · 블록 섬광 2프레임 · 연기·김 · 탄피 · 예광 · 과열 색 · 빈 탄창 딸깍 · 마법 시전/충전 동작 · 3인칭 팔 · 정령 공격 자세.
   카메라 킥·조준 튐 복귀·화면 흔들림·착지 카메라·시야각은 hitfx.js (HFX) 몫 — 여기서는 HFX.shot 에 종류별 세기만 넘김.
   수치 = refs_guns.md SPEC (§0 스프링 f/ζ·충격량, §1~9 종류별, §10 섬광, §11 연기, §12 탄피, §13 재장전, §14 정조준, §15 교체, §16 숨, §17 걷기, §18 달리기, §21 과열, §22 빈 탄창).
   cm 값은 CM 배율로 뷰모델 단위로 바꿈 (뷰모델 총은 실물의 약 절반 크기로 그려짐) */
const Feel=(()=>{const {V3,clamp,lerp,rnd,TOUCH,S,cam,vmCam,VS_}=W,G=GM.G,pl=GM.pl,D=window.D;
const TAU=Math.PI*2,DR=Math.PI/180,CM=.0065,_v=new V3(),_v2=new V3(),_v3=new V3(),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new V3(),_c=new THREE.Color();
const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},eoc=x=>{x=clamp(x,0,1);return 1-(1-x)*(1-x)*(1-x);},eic=x=>{x=clamp(x,0,1);return x*x*x;},sg=(t,a,b)=>clamp((t-a)/(b-a),0,1),bp=(t,a,b)=>Math.sin(sg(t,a,b)*Math.PI);
const env=(t,a,b,c,d)=>sm(sg(t,a,b))*(1-sm(sg(t,c,d)));// a→b 들어옴, c→d 나감
const ins=u=>u<.85?.8*sm(u/.85):.8+.2*sg(u,.85,1);// 탄창 끼우기: 80%는 천천히, 마지막 20%는 2프레임 (§13 [R8])
/* ---------- 스프링 (§0.2·§20): k=(2πf)², c=2ζ√k, 240Hz 나눠 적분. 충격 = 원하는 최고 변위 × ω / P(ζ) ---------- */
const Pk=z=>{if(z>=.999)return Math.exp(-1);const s=Math.sqrt(1-z*z);return Math.exp(-z/s*Math.atan2(s,z));};
function sSet(s,f,z){const w=TAU*f;s.k=w*w;s.c=2*z*w;s.w=w;s.p=Pk(z);return s;}
const SP=(f,z)=>sSet({x:0,v:0},f,z),sStep=(s,h,tg)=>{s.v+=(-(s.x-tg)*s.k-s.v*s.c)*h;s.x+=s.v*h;},sHit=(s,pk)=>{s.v+=pk*s.w/s.p;},crit=hl=>2*Math.LN2/hl/TAU;
/* ---------- 종류표 (§0.4 + 각 절). m kg · b 뒤로 cm(음수 = 앞으로 내밂) · u 위 cm · p 총구 °(음수 = 아래) · cam 카메라 ° (HFX 로 넘김)
   pf/pz 위치 스프링 · rf/rz 회전 스프링 · yf 좌우 복귀(소총: 2배 빠름 [R9]) · yw/rl 좌우·비틀림 ±° · fl 섬광 배율 · sm 연기 개수 · sh 탄피(0 = 동작이 뱉음)
   tw 예광 굵기(0 없음) · te 예광탄 간격 · hip 허리 자세 · port 배출구(모델 좌표) · clp 연사 누적 상한 [cm, °] ---------- */
const CL={
 pi:{m:.9,b:2.4,u:.45,p:11,cam:.8,pf:10,pz:.45,rf:7,rz:.4,yw:1.5,rl:2,fl:.7,sm:1,sh:'p',ev:'p',tw:.007,tlen:1.1,hip:[.17,-.175,-.34],ryH:.07,rzH:-.05,port:[.125,.115,.016]},
 smg:{m:3,b:.75,p:1.4,cam:.28,pf:11,pz:.55,rf:9,rz:.5,yw:.6,bias:.15,rl:.5,fl:.6,sm:.5,sh:'p',ev:'r',tw:.007,tlen:1.2,hip:[.19,-.19,-.35],port:[.225,.112,.024],clp:[3,8]},
 ar:{m:3.4,b:1.5,p:2.8,cam:.48,pf:8,pz:.5,rf:7,rz:.45,yf:10,yw:.8,rl:.7,fl:1,sm:1,sh:'r',ev:'r',first:1.25,sway:1,tw:.008,tlen:1.4,hip:[.2,-.2,-.36],port:[.335,.117,.028],clp:[4,10]},
 lmg:{m:7.5,b:.9,p:1.5,cam:.35,pf:5.5,pz:.6,rf:5,rz:.6,yw:1,rl:.6,fl:1.1,sm:1,sh:'r',ev:'lmg',link:1,sway:1,vib:1,te:4,tw:.016,tlen:3,hip:[.22,-.225,-.37],ryH:.13,rzH:-.09,port:[.5,-.01,0],clp:[3,6],
  bip:{b:.3,p:.4,cam:.1,yw:.15}},
 sg:{m:3.3,b:4.2,p:9.5,cam:2,pf:6,pz:.5,rf:5,rz:.45,yw:.8,rl:2,fl:1.6,fw:1.4,flL:.7,sm:3.5,smS:1.5,sh:0,tw:0,hip:[.2,-.205,-.36],port:[.335,.117,.028]},
 sn:{m:6,b:3,p:6.5,cam:2.3,pf:5,pz:.6,rf:4.5,rz:.55,yw:.6,rl:1,fl:1.3,brake:1,sm:2,sh:0,tw:.013,tlen:4,tspd:520,hip:[.21,-.21,-.37],port:[.335,.117,.028]},
 gl:{m:2.9,b:4.5,p:12.5,cam:2,pf:4.5,pz:.65,rf:4,rz:.6,yw:.8,rl:1.5,fl:.3,sm:5,smS:1.3,smL:1.6,sh:0,tw:0,hip:[.2,-.21,-.36]},
 rot:{m:18,b:.25,p:.4,cam:0,pf:3.5,pz:.7,rf:3,rz:.7,yw:.35,rl:.3,fl:1,sm:.25,sh:'r',ev:'rot',vib:2,te:3,tw:.012,tlen:2,hip:[.22,-.235,-.37],port:[.5,-.01,0]},
 wand:{m:.5,b:-1.6,p:-9,cam:.15,pf:9,pz:.45,rf:9,rz:.45,yw:1,rl:3,fl:.55,mg:1,hip:[.22,-.22,-.36],rot0:[-1.32,.04,.14]},
 staff:{m:2.2,b:-4,p:-4,cam:.25,pf:5,pz:.6,rf:5,rz:.6,yw:.8,rl:2,fl:.8,mg:1,hip:[.23,-.23,-.37],rot0:[-1.16,0,.22]},
 scepter:{m:1.5,b:-3,p:-6,cam:.3,pf:6,pz:.55,rf:6,rz:.55,yw:.8,rl:4,fl:.7,mg:1,ant:1,hip:[.22,-.22,-.36],rot0:[-1.05,-.05,.08]}};
/* 마법 헤드: 투사체 = 내밂 · 빔 = 지속 떨림 · 장판 = 내리찍기 · 연쇄 = 옆으로 튕기기 */
const HD={proj:{k:1},beam:{k:.12,trem:1},field:{k:1,slam:1},chain:{k:1,flick:1}};
function clsOf(w){if(!w)return 'ar';if(w.kind==='magic')return CL[w.body]?w.body:'staff';if(w.id==='rotary')return 'rot';return {shotgun:'sg',sniper:'sn',grenade:'gl'}[w.muz]||{pistol:'pi',smg:'smg',lmg:'lmg'}[w.body]||'ar';}
/* ---------- 복셀 팔·손 (등급 1~5) ---------- */
const SLV=['hoodie','hoodie','olive','dark','blue','onyx'];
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
function freeHands(){for(const h of hands){h.o.root.parent&&h.o.root.parent.remove(h.o.root);VX.free(h.o);}hands=[];}
const GRIP={pistol:{r:[.05,.03],l:'cup'},smg:{r:[.17,-.01],l:[.4,.035]},ar:{r:[.28,-.02],l:[.6,.03]},lmg:{r:[.21,-.03],l:[.74,.035]},rotary:{r:[.47,-.07],l:[.86,.03]},ragnarok:{r:[.31,-.04],l:[.75,-.03]},
  wand:{r:.1},staff:{r:.36,l:.72},estaff:{r:.36,l:.74},scepter:{r:.36,l:.72},worldtree:{r:.42,l:.82}};
function buildHands(VM,w){freeHands();const t=clamp(w.t||1,1,5),g=w.grip||GRIP[w.id]||GRIP.ar,mag=w.kind==='magic',sl=SLV[GM.heroTier()]||'hoodie';
  const mk=(s,pos,elbow,up)=>{const o=VX.make('hand:'+t+':'+s+':'+sl,Math.min(5,t+1),HC[t],P=>handFn(P,s,sl,t));o.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(elbow,pos,up));o.root.position.copy(pos);GM.vmG.add(o.root);hands.push({o,base:pos.clone(),s});};
  if(mag){const pr=toVM(VM,0,g.r,0),ax=toVM(VM,0,g.r+.3,0).sub(pr).normalize();mk(1,pr,new V3(.2,-.46,.32),ax);if(g.l)mk(-1,toVM(VM,0,g.l,0),new V3(-.32,-.5,.2),ax);return;}
  const pr=toVM(VM,g.r[0],g.r[1],0),ax=toVM(VM,1,0,0).sub(toVM(VM,0,0,0)).normalize();mk(1,pr,new V3(.18,-.4,.36),new V3(0,1,.15));
  if(g.l==='cup')mk(-1,pr.clone().add(new V3(-.046,-.022,.008)),new V3(-.2,-.42,.34),new V3(0,1,.1));else mk(-1,toVM(VM,g.l[0],g.l[1],0).add(new V3(0,-.018,0)),new V3(-.32,-.5,.2),ax);}
/* ---------- 손에 든 총 부품 나누기: 몸통+조준기 / 총열 / 탄창 / (슬라이드·덮개·펌프 손잡이·볼트 손잡이) — 같은 붓(gun3d) 좌표 그대로 ---------- */
const PC=new Map(),gMat=new THREE.MeshBasicMaterial({vertexColors:true}),hMat=new THREE.MeshBasicMaterial({vertexColors:true}),BX1=new THREE.BoxGeometry(1,1,1);
function gapFill(M,g){for(let gap=3-g;gap>=1;gap--){const add=[];for(const [k,v] of M)for(const d of [1,1024,1048576]){if(M.has(k+d))continue;let e=0;for(let j=2;j<=gap+1;j++)if(M.has(k+j*d)){e=j;break;}if(e)for(let j=1;j<e;j++)add.push([k+j*d,v]);}for(const [k,v] of add)if(!M.has(k))M.set(k,v);}}
function gunParts(w,keep){const U=window.GUN3D,ids=w.vm;if(!U||!U.BARREL||!U.buildMag||!ids||!U.BODY[ids.body])return null;const g=w.t,key=[ids.body,ids.muzzle,ids.ammo,ids.sight,g].join();let R=PC.get(key);if(R)return R;
  const t0=performance.now(),B=U.BODY[ids.body],c=B.wlen/U.WRES[g],F=U.FIN[g],mi=m=>GV.MATS.indexOf(m)+1;
  const P=GV.Painter(g,c),S=B.f(P,F,g);if(U.SIGHT[ids.sight])U.SIGHT[ids.sight](P,S,F,g);if(g>=5)for(const [x,y,zs] of S.pins||[])P.cyl('z',x,y,0,.0042,-zs-.0016,zs+.0016,F.met);
  const Pm=GV.Painter(g,c);if(U.BARREL[ids.muzzle])U.BARREL[ids.muzzle](Pm,S,F,g,null);const Pa=GV.Painter(g,c);if(ids.ammo&&U.MAG&&U.MAG[ids.ammo])U.buildMag(Pa,S,F,g,ids.ammo);
  const X=k=>(k%1024-512+.5)*c,Y=k=>(Math.floor(k/1024)%1024-512+.5)*c,Z=k=>(Math.floor(k/1048576)-512+.5)*c;
  const take=(M,f)=>{const o=new Map();for(const [k,v] of M)if(f(X(k),Y(k),Z(k),v)){o.set(k,v);M.delete(k);}return o;};
  const maps={base:P.M,muz:Pm.M,mag:Pa.M};
  if(ids.body==='pistol'){maps.slide=take(P.M,(x,y)=>y>.0868&&x<.24);for(const [k,v] of Pm.M)maps.slide.set(k,v);maps.muz=new Map();}// 권총: 총구 덩어리째 슬라이드
  if(ids.body==='lmg')maps.cover=take(P.M,(x,y)=>y>.158&&x>.27&&x<.535);// 기관총 덮개 (뒤 경첩, 가늠자 포함)
  if(ids.muzzle==='shotgun'){const x0=S.mx,y=S.my,L=Math.max(S.blen,.06),fur=mi(F.fur),met=mi(F.met);maps.fore=take(Pm.M,(x,yy,z,v)=>(v&255)===fur&&x>x0+L*.15-c&&x<x0+L*.6+c&&yy<y-.01+c);
    for(const k of maps.fore.keys())if(Math.hypot(Y(k)-(y-.03),Z(k))<=.012+c*.5)Pm.M.set(k,met);}// 펌프 손잡이 밑 탄창관 메움
  if(ids.muzzle==='sniper'){const Pb=GV.Painter(g,c);Pb.seg(.3,.113,.02,.3,.1,.058,Math.max(.0045,c*.5),F.met);Pb.ell(.3,.098,.062,.009,.009,.009,F.met);maps.bolt=Pb.M;}// 볼트 손잡이 (오른쪽)
  for(const M of Object.values(maps)){if(g<=2)gapFill(M,g);if(g>=5&&U.finish5)U.finish5(M);}
  R={S,c,geo:{},ms:0,key};for(const k in maps){const r=maps[k].size?GV.mesh(maps[k],g,c):null;R.geo[k]=r?r.geo:null;}R.ms=Math.round(performance.now()-t0);
  if(PC.size>=6){for(const [k0,r0] of PC)if(k0!==keep){for(const k in r0.geo)r0.geo[k]&&r0.geo[k].dispose();PC.delete(k0);break;}}PC.set(key,R);return R;}
function prepGun(VM,w){const R=gunParts(w,cur&&cur._pk);if(!R)return null;w._pk=R.key;const g=VM.g,me=VM.meshes[0],S=R.S,o={R,S};me.geometry=R.geo.base;me.material=gMat;
  const mk=(geo,mat,px,py,pz)=>{if(!geo)return null;const pv=new THREE.Group(),m=new THREE.Mesh(geo,mat);pv.position.set(px,py,pz);m.position.set(-px,-py,-pz);pv.add(m);g.add(pv);return {pv,m,x:px,y:py,z:pz};};
  const wl=S.well||{x:S.mx*.75,y:0};o.muz=mk(R.geo.muz,hMat,S.mx,S.my-.035,0);o.mag=mk(R.geo.mag,gMat,wl.x,wl.y,0);o.ax=wl.grip?[wl.ux,wl.uy]:[0,-1];o.mh=S.mh||.1;
  o.slide=mk(R.geo.slide,hMat,0,0,0);o.cover=mk(R.geo.cover,gMat,.28,.16,0);o.fore=mk(R.geo.fore,gMat,0,0,0);o.bolt=mk(R.geo.bolt,gMat,.3,.113,0);
  if(w.body==='lmg'){const N=14,im=new THREE.InstancedMesh(new THREE.BoxGeometry(.011,.007,.012),new THREE.MeshBasicMaterial({color:'#8a7442'}),N);im.frustumCulled=false;g.add(im);o.belt={im,N};}
  if(w.muz==='shotgun'||w.muz==='grenade'){const sh=new THREE.Group(),gl=w.muz==='grenade',a=new THREE.Mesh(BX1,new THREE.MeshBasicMaterial({color:gl?'#6e6a3a':'#8c2a22'})),b=new THREE.Mesh(BX1,new THREE.MeshBasicMaterial({color:'#9a7a3a'}));
    a.scale.set(gl?.045:.06,gl?.04:.02,gl?.04:.02);b.scale.set(.012,gl?.042:.022,gl?.042:.022);b.position.x=-(gl?.028:.035);sh.add(a,b);sh.visible=false;g.add(sh);o.held=sh;}
  return o;}
/* 회전 총열 다발 (§5): 6열 + 앞뒤 판, 빠르면 흐림판(어두운 고리 + 밝은 줄 2) */
let RC=null;function rotCluster(g){const k='rc'+g;if(RC&&RC.k===k)return RC;const c=.95/GUN3D.WRES[g],F=GUN3D.FIN[g],P=GV.Painter(g,c),Q=GV.Painter(g,c);
  for(let i=0;i<6;i++){const a=i/6*TAU;P.cyl('x',0,Math.cos(a)*.021,Math.sin(a)*.021,.0075,0,.27,F.met);}for(const x of [.03,.24])P.cyl('x',0,0,0,.031,x,x+.012,F.rec);P.cyl('x',0,0,0,.009,0,.27,F.rec);
  Q.cyl('x',0,0,0,.029,.0,.27,'dark',.013);for(const x of [.03,.24])Q.cyl('x',0,0,0,.031,x,x+.012,F.rec);Q.box(.0,.022,-.004,.27,.03,.004,'steel');Q.box(0,-.03,-.004,.27,-.022,.004,'steel');
  RC={k,a:GV.mesh(P.M,g,c).geo,b:GV.mesh(Q.M,g,c).geo};return RC;}
/* ---------- 블록 섬광 (§10): 심 + 원뿔 + 갈퀴 4 + 원판 (+ 저격 옆 분사), F0 100% → F1 55%·주황 → F2 꺼짐. 무광 불투명 ---------- */
const fG=new THREE.BoxGeometry(1,1,1);fG.translate(.5,0,0);
const FC0=['#fff1c1','#ffc45c','#f07a2a','#e0603a'],FC1=['#ffc45c','#f07a2a','#c8501e','#e0603a'];
const fM=FC0.map(c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false,depthWrite:false}));
const FLG=new THREE.Group();FLG.visible=false;const fCore=new THREE.Mesh(fG,fM[0]),fCone=new THREE.Mesh(fG,fM[1]),fDisc=new THREE.Mesh(fG,fM[3]);FLG.add(fCore,fCone,fDisc);
const fPr=[0,1,2,3].map(()=>{const pv=new THREE.Group(),m=new THREE.Mesh(fG,fM[2]);pv.add(m);FLG.add(pv);return {pv,m};}),fJet=[-1,1].map(()=>{const m=new THREE.Mesh(fG,fM[1]);FLG.add(m);return m;});
let fF=-1,fMag=null,fLit=0;
function flashSet(w,c,mul){const mag=w.kind==='magic',k=c.fl*(mul||1)*1.8/* 반쯤 작게 그려지는 뷰모델에서 읽히도록 1.8배 (실물 비율은 §10) */,L=rnd(.75,1.25),wd=c.fw||1,lg=c.flL||1,roll=(Math.random()*4|0)*Math.PI/4,skip=Math.random()<.25;FLG.scale.setScalar(1);fDisc.visible=!mag;
  if(mag){const b=new THREE.Color(w.col||'#c890ff');fMag=b;fM[0].color.copy(b).lerp(_c.set('#ffffff'),.6);fM[1].color.copy(b);fM[2].color.copy(b).multiplyScalar(.75);}else{fMag=null;for(let i=0;i<4;i++)fM[i].color.set(FC0[i]);}
  fCore.scale.setScalar(.035*k);fCore.position.x=-.0175*k;fCone.scale.set((mag?.05:rnd(.08,.14))*k*L*lg,.03*k*wd,.03*k*wd);
  fDisc.scale.set(.006*k,.035*k,.035*k);fDisc.position.x=.02*k;fDisc.visible=!mag&&!skip;
  for(let i=0;i<4;i++){const p=fPr[i];p.pv.visible=mag||!skip;p.pv.rotation.set(roll+i*Math.PI/2,0,0);p.m.rotation.z=(mag?80:rnd(25,35))*DR;p.m.scale.set(rnd(.05,.09)*k*L*(mag?.8:1),.015*k,.015*k);}
  for(let i=0;i<2;i++){const j=fJet[i];j.visible=!!c.brake;j.rotation.set(0,(i?1:-1)*Math.PI/2,0);j.position.x=-.01*k;j.scale.set(rnd(.1,.16)*k*.8,.02*k,.02*k);}
  FLG.visible=true;fF=0;fLit=1;}
function flashTick(){if(fF<0)return;if(fF===0){fF=1;return;}if(fF===1){FLG.scale.setScalar(.55);if(fMag){fM[0].color.copy(fMag);fM[1].color.copy(fMag).multiplyScalar(.7);}else for(let i=0;i<3;i++)fM[i].color.set(FC1[i]);fDisc.visible=false;fF=2;fLit=.5;return;}FLG.visible=false;fF=-1;fLit=0;}
/* ---------- 연기·김 (§11·§21): 무광 회색 상자, 칸마다 투명도 (알파 셰이더), 덧셈 혼합 없음 ---------- */
const PN=TOUCH?56:150,PU=[];for(let i=0;i<PN;i++)PU.push({p:new V3(),v:new V3(),t:0,l:1,s0:.02,s1:.05,a:.5,c:[.6,.6,.6],d:2.5,up:0,r:0});let pn=0;
const pGeo=new THREE.BoxGeometry(1,1,1),pAA=new THREE.InstancedBufferAttribute(new Float32Array(PN),1),pCA=new THREE.InstancedBufferAttribute(new Float32Array(PN*3),3);pGeo.setAttribute('aA',pAA);pGeo.setAttribute('aC',pCA);
const pMesh=new THREE.InstancedMesh(pGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute float aA;attribute vec3 aC;varying float vA;varying vec3 vC;void main(){vA=aA;vC=aC;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying float vA;varying vec3 vC;void main(){gl_FragColor=vec4(vC,vA);}'}),PN);pMesh.count=0;pMesh.frustumCulled=false;pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);S.add(pMesh);
const SMK=[.6,.6,.6],STM=[.85,.85,.85],WSP=[.71,.71,.71],UPV=new V3(0,1,0);
function puff(p,vx,vy,vz,s0,s1,life,a,col,drag,up){const fx=G.opts.fx==null?1:G.opts.fx;if(fx<=0||(fx<1&&Math.random()>fx))return;const q=pn<PN?PU[pn++]:PU[(Math.random()*PN)|0];q.p.copy(p);q.v.set(vx,vy,vz);q.t=0;q.l=life;q.s0=s0;q.s1=s1;q.a=a;q.c=col;q.d=drag;q.up=up||0;q.r=rnd(0,1.6);}
function puffTick(dt){for(let i=pn;i--;){const q=PU[i];q.t+=dt;if(q.t>=q.l){PU[i]=PU[pn-1];PU[pn-1]=q;pn--;continue;}q.v.multiplyScalar(Math.exp(-q.d*dt));q.v.y+=q.up*dt;q.p.addScaledVector(q.v,dt);}
  for(let i=0;i<pn;i++){const q=PU[i],u=q.t/q.l,s=q.s0+(q.s1-q.s0)*Math.sqrt(u);_q.setFromAxisAngle(UPV,q.r+u*.6);_s.set(s,s,s);_m.compose(q.p,_q,_s);pMesh.setMatrixAt(i,_m);pAA.array[i]=q.a*(1-u)*(1-u);pCA.array[i*3]=q.c[0];pCA.array[i*3+1]=q.c[1];pCA.array[i*3+2]=q.c[2];}
  pMesh.count=pn;pMesh.instanceMatrix.needsUpdate=true;pAA.needsUpdate=true;pCA.needsUpdate=true;}
/* ---------- 탄피 (§12): 길쭉한 상자, 오른쪽 뒤로, 튕김 .3 · 마찰 .75 · 4~6초 뒤 줄어 사라짐, 상한 48 (터치 24) ---------- */
const SN=TOUCH?24:48,SH=[];for(let i=0;i<SN;i++)SH.push({on:0,p:new V3(),v:new V3(),q:new THREE.Quaternion(),w:new V3(),s:new V3(),c:new THREE.Color(),t:0,l:5,rest:0});let shI=0;
const shMesh=new THREE.InstancedMesh(BX1,new THREE.MeshBasicMaterial(),SN);shMesh.setColorAt(0,_c.set('#fff'));shMesh.count=0;shMesh.frustumCulled=false;S.add(shMesh);// setColorAt 은 count 로 색 버퍼 크기를 정하므로 count=0 보다 먼저
const SZ={p:[.01,.01,.019],r:[.01,.01,.045],n:[.012,.012,.051],s:[.02,.02,.065],l:[.012,.004,.008],g:[.04,.04,.05]},SCOL={p:'#a8843e',r:'#a8843e',n:'#a8843e',s:'#8c2a22',l:'#3a3d42',g:'#7a7048'};
const EV={p:[2,3,1.5,2.5,.5,1],r:[3,4.5,.5,1.5,.2,.8],lmg:[1,2,-1,0,0,.3],l:[1,1.5,-1.2,-.4,0,.3],pump:[2,3,1,2,.2,.5],bolt:[1,2,1,1.5,.1,.3],rot:[.5,1,-4,-2,0,.3],g:[-.2,.3,-.8,-.3,.3,.6]};
function shell(type,ev,pVS){const fx=G.opts.fx==null?1:G.opts.fx;if(fx<=0||!pVS)return;const q=SH[shI];shI=(shI+1)%SN;q.on=1;vs2w(pVS,q.p);const e=EV[ev],odd=Math.random()<.08;
  _v.set(rnd(e[0],e[1])*(odd?.5:1),rnd(e[2],e[3]),rnd(e[4],e[5])*(odd?-2:1)).multiplyScalar(rnd(.85,1.15)).applyQuaternion(cam.quaternion);q.v.copy(_v).add(pl.vel);
  q.q.copy(cam.quaternion);q.w.set(rnd(-25,25),rnd(-20,20),rnd(-25,25));const z=SZ[type];q.s.set(z[0],z[1],z[2]);q.c.set(SCOL[type]);q.t=0;q.l=rnd(4,6);q.rest=0;}
function shellTick(dt){let n=0;const F=W.F;for(const q of SH){if(!q.on)continue;q.t+=dt;if(q.t>q.l){q.on=0;continue;}
    if(!q.rest&&dt>0){q.v.y-=12*dt;q.p.addScaledVector(q.v,dt);_q.setFromEuler(_e.set(q.w.x*dt,q.w.y*dt,q.w.z*dt));q.q.multiply(_q);
      const gx=Math.floor(q.p.x/F)+W.OX,gy=Math.floor((q.p.y-.006)/F),gz=Math.floor(q.p.z/F)+W.OZ,sol=gy>=0&&W.solid(gx,gy,gz);
      if(q.p.y<.006||sol){if(q.v.y<0){q.p.y=sol?(gy+1)*F+.006:Math.max(q.p.y,.006);q.v.y*=-.3;q.v.x*=.75;q.v.z*=.75;q.w.multiplyScalar(.88);if(q.v.length()<.3)q.rest=1;}else{q.v.x*=-.3;q.v.z*=-.3;}}}
    const k=q.t>q.l-1?q.l-q.t:1;_s.copy(q.s).multiplyScalar(k);_m.compose(q.p,q.q,_s);shMesh.setMatrixAt(n,_m);shMesh.setColorAt(n,q.c);n++;}
  shMesh.count=n;shMesh.instanceMatrix.needsUpdate=true;if(shMesh.instanceColor)shMesh.instanceColor.needsUpdate=true;}
/* ---------- 예광 (총 쏜 줄): 총구에서 날아가는 짧은 줄 (머리 굵고 꼬리 가늚), 기관총은 4발에 1발 진한 예광탄, 산탄은 없음 (§6) ---------- */
const TRN=24,TR=[],tMat=[new THREE.MeshBasicMaterial({color:'#e8d8b0',toneMapped:false}),new THREE.MeshBasicMaterial({color:'#ffa860',toneMapped:false}),new THREE.MeshBasicMaterial({color:'#b8ae98',toneMapped:false})];
for(let i=0;i<TRN;i++){const h=new THREE.Mesh(BX1,tMat[0]),tl=new THREE.Mesh(BX1,tMat[2]);h.visible=tl.visible=false;h.frustumCulled=tl.frustumCulled=false;S.add(h,tl);TR.push({h,tl,a:new V3(),d:new V3(),L:0,t:0,on:0,w:.01,len:1.4,spd:330});}
let trI=0,trN=0;
function tracer(hp,w,mz){const c=C;if(!c.tw)return;const q=TR[trI];if(pl.tp||!hasTip)q.a.copy(mz);else vs2w(tipVS,q.a);q.d.copy(hp).sub(q.a);q.L=q.d.length();if(q.L<.6)return;q.d.divideScalar(q.L);
  const real=c.te?(++trN%c.te===0):false;if(c.te&&!real)return;trI=(trI+1)%TRN;q.w=c.tw;q.len=c.tlen||1.4;q.spd=c.tspd||330;q.t=0;q.on=1;q.h.material=real?tMat[1]:tMat[0];q.tl.material=real?tMat[1]:tMat[2];q.h.visible=q.tl.visible=true;}
function segBox(m,a,dir,t0,t1,w){const L=t1-t0;if(L<=.001){m.visible=false;return;}m.visible=true;m.position.copy(a).addScaledVector(dir,(t0+t1)/2);_v3.copy(m.position).add(dir);m.lookAt(_v3);m.scale.set(w,w,L);}
function tracerTick(dt){for(const q of TR){if(!q.on)continue;q.t+=dt;const s=q.t*q.spd,hd=Math.min(s,q.L),tl=Math.max(0,s-q.len);if(tl>=q.L){q.on=0;q.h.visible=q.tl.visible=false;continue;}
  const mid=Math.max(tl,hd-q.len*.35);segBox(q.h,q.a,q.d,mid,hd,q.w);segBox(q.tl,q.a,q.d,tl,mid,q.w*.5);}}
/* 뷰모델 장면 점 → 같은 화면 자리의 월드 점 (두 카메라 시야각 차이 보정) */
function vs2w(p,o){const k=Math.tan(cam.fov*DR/2)/Math.tan(vmCam.fov*DR/2);o.set(p.x*k,p.y*k,p.z);cam.updateMatrixWorld();return o.applyMatrix4(cam.matrixWorld);}
function m2vs(VM,x,y,z,o){return o.set(x,y,z).applyMatrix4(VM.root.matrix).applyMatrix4(GM.vmG.matrix);}
function m2vm(VM,x,y,z,o){return o.set(x,y,z).applyMatrix4(VM.root.matrix);}
/* ---------- 상태 ---------- */
const R={px:SP(8,.5),py:SP(8,.5),pz:SP(8,.5),rx:SP(7,.45),ry:SP(10,.45),rz:SP(7,.45)};R.z=R.pz;R.y=R.py;// 예전 이름 (궁극기 코드가 R.z·R.y 로 밂)
const VY=SP(6,.6),VP=SP(6,.6),LX=SP(4,.7),LY=SP(4,.7),LR=SP(4,.7),SF=SP(5,.8),AY=SP(4,.8),PZ=SP(3.5,.7),PP=SP(3.5,.7),EQ=SP(3,.8),AV=SP(crit(.07),1),AR=SP(crit(.06),1),BS=SP(2.2,.25);
let cur=null,cid='ar',C=CL.ar,fp=null,T=0,tIn=.28,tOut=.21,tLow=.27,tUp=.42,tSpr=.17,aK=1,pK=1,bK=1,raiseAt=0,rr0=0,hold=null,adsP=[0,-.128,-.4];
let phi=0,bobA=0,spr=0,adsPrev=0,lastShot=-9,burst=0,fireDur=0,nzx=0,nzy=0,nzr=0,act=null,slideLock=0,castE=0,hT=0,gest=null,insp=null,idleT=0,trigT=9,pend=[],wasGr=true,prevVy=0,smAcc=0;
let rl0=0,prevRl=0,rlE=0,rlPrev=-1,rlSpent=0,steamT=0,wispT=0,ventB=0,spinW=0,spinA=0,shAcc=0,sprN=0,sprA=9,hasTip=false,gestRx=0;const tipVS=new V3(),tmpVS=new V3();
const RP={x:0,y:0,z:0,rx:0,ry:0,rz:0,lw:0,lt:new V3(),rw:0,md:0,mv:1,ms:0,cov:0,fore:0,sl:0,lift:0,pull:0,hin:0,hs:0,hp:new V3(),belt:-1};
const lt2=new V3(),rt2=new V3();
/* ---------- 장착: 종류 판정 · 스프링 · 시간 (§14·§15·§16·§18 질량식) ---------- */
function setup(VM,w){cur=w;cid=clsOf(w);C=CL[cid];const m=C.m;
  sSet(R.px,C.pf,C.pz);sSet(R.py,C.pf,C.pz);sSet(R.pz,C.pf,C.pz);sSet(R.rx,C.rf,C.rz);sSet(R.ry,C.yf||C.rf,C.rz);sSet(R.rz,C.rf,C.rz);
  const lf=clamp(4*Math.sqrt(3.4/m),1.6,6);sSet(LX,lf,.7);sSet(LY,lf,.7);sSet(LR,lf,.7);
  tIn=(130+45*m)/1000;tOut=.75*tIn;tLow=(180+25*m)/1000*(cid==='pi'?.6:1);tUp=(250+50*m)/1000*(cid==='pi'?.7:1);tSpr=(90+25*m)/1000;aK=Math.pow(m/3.4,.3);pK=Math.pow(m/3.4,.2);bK=Math.pow(m/3.4,.35);
  sSet(EQ,5/(TAU*tUp),.8);EQ.x=1;EQ.v=0;raiseAt=T+(hold?Math.max(0,hold.d-hold.t):0);rr0=rnd(-3,3)*DR;burst=0;slideLock=0;act=null;gest=null;insp=null;
  if(w.kind==='magic'&&C.rot0)VM.root.rotation.set(C.rot0[0],C.rot0[1],C.rot0[2]);VM.root.updateMatrix();
  fp=VM.g4?prepGun(VM,w):null;VM.fp=fp;FLG.parent&&FLG.parent.remove(FLG);FLG.visible=false;fF=-1;if(w.tip){VM.g.add(FLG);FLG.position.copy(w.tip);FLG.rotation.set(0,0,w.kind==='magic'?Math.PI/2:0);}
  adsP=[.12,-.2,-.4];if(VM.g4){const S=fp?fp.S:null,s=VM.root.scale.x,rail=S&&S.rail?S.rail[2]:.13,so={iron:.033,dot:.052,scope:.07,laser:.035}[w.vm&&w.vm.sight]||.015;/* 시선 = 가늠쇠 끝 바로 위 (불투명 복셀이라 조준경·도트는 위로 넘겨봄, [R118] 조준점 정직) */adsP=[-VM.root.position.x,-(VM.root.position.y+s*(rail+so)),cid==='pi'?-.38:-.4];}
  if(cl3)cl3.visible=false;}
/* 교체: 든 무기를 내림 (§15 내리기 180+25m ms, easeInCubic) — game.js equip 이 부름 */
function holster(VM){if(hold)holsterEnd();const g=new THREE.Group(),vmG=GM.vmG;g.position.copy(vmG.position);g.rotation.copy(vmG.rotation);VS_.add(g);VM.root.parent&&VM.root.parent.remove(VM.root);g.add(VM.root);
  if(FLG.parent===VM.g)VM.g.remove(FLG);if(cl3&&cl3.parent===VM.g)VM.g.remove(cl3);for(const h of hands){vmG.remove(h.o.root);g.add(h.o.root);}const hs=hands;hands=[];hKey='';
  hold={g,VM,hs,t:0,d:EQ.x>.5?.08:tLow,p0:g.position.clone(),r0:g.rotation.clone()};fp=null;}
function holsterEnd(){if(!hold)return;VS_.remove(hold.g);VX.free(hold.VM);for(const h of hold.hs)VX.free(h.o);hold=null;}
function ready(){return T>=raiseAt+.85*tUp;}
function adsRate(up){return 1/(up?tIn:tOut);}
/* ---------- 쏠 때마다 (game.js fire 끝에서) ---------- */
/* 피격: 무기가 아래로 처지고 맞은 쪽 반대로 기울었다 스프링으로 복귀 (fr = 피해/최대 체력, sx = 공격자 좌우 -1~1) */
function hurt(fr,sx){if(!cur||pl.tp)return;const k=clamp(.55+fr*4,.55,1.5),s=sx>=0?1:-1;sHit(R.py,-3.4*CM*k);sHit(R.pz,1.8*CM*k);sHit(R.rx,-7*DR*k);sHit(R.rz,-s*9*DR*k);sHit(R.ry,-s*4*DR*k);}
function kick(w,a){if(!w||!cur)return;// 예전 빛 번짐 섬광(GM.flash)은 flashPos 가 화면 밖으로 치움 — GM.flT 는 3인칭 몸(사격 감지)이 읽으므로 그대로 둠
  const gun=w.kind==='gun',c=w._mnt&&C.bip?Object.assign({},C,C.bip):C,ref=gun?(((D.PI[w.body]||{}).a||{rec:3}).rec*D.REC):.5,adsK=pl.ads>.5?.6*((w.base&&w.base.adsRec)||1):1,ads=pl.ads>.5;
  const kA=clamp(a/ref,.3,1.8),kH=kA/adsK;if(T-lastShot>.25)burst=0;const ri=rnd(.85,1.15)*(burst===0&&c.first?c.first:1),hd=gun?null:(HD[w.muz]||HD.proj),kv=kH*ri*(hd?hd.k:1);
  if(gun||!c.mg){const tb=ads?.4:1,tp=ads?.5:1;sHit(R.pz,c.b*CM*kv*tb);sHit(R.py,(c.u||c.b*.12)*CM*kv*tb);sHit(R.rx,c.p*DR*kv*tp);sHit(R.ry,(rnd(-1,1)*c.yw+(c.bias||0))*DR*kv);sHit(R.rz,rnd(-1,1)*c.rl*DR*kv);}
  else if(hd.slam){sHit(R.py,-3*CM*kv);sHit(R.rx,-8*DR*kv);sHit(R.pz,-1*CM*kv);}
  else if(hd.flick){const s=Math.random()<.5?-1:1;sHit(R.ry,s*5*DR*kv);sHit(R.rz,s*6*DR*kv);sHit(R.pz,c.b*.4*CM*kv);}
  else if(c.ant){sHit(R.pz,1.2*CM*kv);sHit(R.rx,3*DR*kv);pend.push({t:T+.06,b:c.b*CM*kv,p:c.p*DR*kv,r:rnd(-1,1)*c.rl*DR*kv});}
  else{sHit(R.pz,c.b*CM*kv);sHit(R.rx,c.p*DR*kv);sHit(R.rz,rnd(-1,1)*c.rl*DR*kv);sHit(R.ry,rnd(-1,1)*c.yw*DR*kv);}
  // 카메라 킥·흔들림은 hitfx.js: 종류별 카메라 각도(§0.4 cam°)가 나오게 u 를 맞춰 넘김 (HFX 킥 = .69°·u·a)
  if(window.HFX&&HFX.shot)HFX.shot(w,{u:a>0?c.cam*kH*(hd?hd.k:1)/(.69*a):0},a);
  // 섬광 · 불티 · 연기 · 탄피 · 동작
  if(w.style!=='beam'||Math.random()<.5)flashSet(w,c,w.style==='beam'?.6:1);
  if(gun&&cid!=='gl'&&hasTip){vs2w(tipVS,_v2);for(let i=0,n=2+(Math.random()*3|0);i<n;i++){_v.set(rnd(-.26,.26),rnd(-.26,.26),-1).normalize().multiplyScalar(rnd(6,10)).applyQuaternion(cam.quaternion);W.debris(_v2,_v.clone(),.006,[1,.69,.25],rnd(.08,.15),9.8);}}
  smAcc+=(c.sm||0)+(cid==='ar'&&burst>=10?1:0);if(hasTip&&smAcc>=1){vs2w(tipVS,_v2);_v.set(0,0,-1).applyQuaternion(cam.quaternion);const ss=c.smS||1,sl=c.smL||1;
    while(smAcc>=1){smAcc--;const f=rnd(.6,1.2);puff(_v2,_v.x*f+rnd(-.2,.2),_v.y*f+rnd(.3,.6),_v.z*f+rnd(-.2,.2),rnd(.015,.03)*ss,rnd(.04,.07)*ss,rnd(.4,.9)*sl,.55,SMK,2.5,.15);}}
  if(gun&&c.sh&&fp)shell(c.sh,c.ev,m2vs(GM.VM,c.port[0],c.port[1],c.port[2],tmpVS));if(gun&&c.link&&fp){m2vs(GM.VM,c.port[0]-.02,c.port[1],c.port[2]-.02,tmpVS);shell('l','l',tmpVS);}
  if(gun){if(cid==='pi')actStart('slide');else if(cid==='sg')actStart('pump');else if(cid==='sn')actStart('bolt');else if(cid==='gl')actStart('idx');if(cid==='pi'&&w.ammo<=0)slideLock=1;if(fp&&fp.belt)sHit(BS,.012);}
  trigT=0;burst++;lastShot=T;castE=Math.min(1,castE+.5);idleT=0;insp=null;}
function actStart(k){const iv=1/Math.max(.1,(cur.base&&cur.base.rps)||1);act={k,t:0,sc:k==='slide'||k==='idx'?1:Math.min(1,iv/(k==='pump'?.62:1.35)),e:0};}
/* 빈 탄창 딸깍 (§22) · 마법은 마나 부족 = 충전 손짓 */
function dry(w){if(!cur)return;if(w.kind==='magic'){if(!gest)gest={k:'rech',t:0,d:.65};return;}sHit(R.rx,.3*DR);sHit(R.pz,.1*CM);GM.SND.no();gest={k:'dry',t:0,d:.2};}
/* 과열 (§21): 김 12~20개를 0.3초에 뿜고 강제 환기 자세 · 재장전 식힘 김 */
function overheat(){ventB=.3;GM.SND.zap();}
function vent(k){ventB=Math.max(ventB,.3*k);if(k>=1)GM.SND.zap();}
/* ---------- 재장전 자세표 (§13): 종류별 단계(ms)를 실제 장전 시간에 맞춰 늘이고 줄임 ---------- */
function rlReset(){RP.x=RP.y=RP.z=RP.rx=RP.ry=RP.rz=RP.lw=RP.rw=RP.md=RP.ms=RP.cov=RP.fore=RP.sl=RP.lift=RP.pull=RP.hin=RP.hs=0;RP.mv=1;RP.belt=-1;}
const X=(t,a)=>rlPrev<a&&t>=a;// 이번 프레임에 a 를 지남
function magPt(o,md,dst){if(!o||!o.mag)return dst.set(.3,-.05,0);const ax=o.ax;return dst.set(o.mag.x+ax[0]*(md+o.mh*.45),o.mag.y+ax[1]*(md+o.mh*.45),-.012);}
function reloadPose(el,T0,empty){rlReset();if(!fp){genericRl(el/T0);return;}const o=fp,S=o.S;let t=el,k,sp;
  if(cid==='pi'){sp=empty?1.65:1.35;k=T0/sp;t=el/k;const E=env(t,0,.15,sp-.25,sp);RP.rz=-20*DR*E;RP.rx=10*DR*E;RP.y=2*CM*E;
    if(t>=.15&&t<.3){const td=(t-.15)*k;RP.md=.015+1.5*td+4.9*td*td;RP.ms=4*td;RP.mv=RP.md<.45?1:0;}else if(t>=.3&&t<.75)RP.md=lerp(.26,.05,eoc(sg(t,.3,.75)));else if(t>=.75&&t<.9)RP.md=lerp(.05,0,ins(sg(t,.75,.9)));
    if(X(t,.9)){sHit(R.py,.3*CM);sHit(R.rx,1.2*DR);GM.SND.reload();}RP.lw=env(t,.22,.32,.9,1.05);magPt(o,RP.md,RP.lt);
    if(empty){RP.sl=t<1?1:1-sg(t,1,1.03);if(X(t,1)){sHit(R.rx,.8*DR);slideLock=0;}}}
  else if(cid==='ar'||cid==='smg'||cid==='rot'){sp=empty?2.8:2.2;k=T0/sp;t=el/k;const E=env(t,0,.25,sp-.4,sp);RP.rz=-18*DR*E;RP.rx=6*DR*E;RP.y=3*CM*E;RP.x=-2*CM*E;
    if(X(t,.25))sHit(R.py,.3*CM);if(t>=.25&&t<.45){const td=(t-.25)*k;RP.md=.01+1.2*td+4.9*td*td;RP.ms=3*td;RP.mv=RP.md<.45?1:0;}else if(t>=.45&&t<1.1)RP.md=lerp(.3,.04,eoc(sg(t,.45,1.1)));else if(t>=1.1&&t<1.4)RP.md=lerp(.04,0,ins(sg(t,1.1,1.4)));
    if(X(t,1.4)){sHit(R.py,.6*CM);sHit(R.rx,1.5*DR);GM.SND.reload();}magPt(o,RP.md,RP.lt);RP.lw=env(t,.2,.3,1.42,1.6);
    if(empty&&t>=1.55){const hx=cid==='smg'?.09:.215,hy=cid==='smg'?.13:.14,pull=sg(t,1.8,1.86)-sg(t,1.86,1.92);RP.lt.set(hx-.06*pull,hy+.01,0);RP.lw=env(t,1.6,1.8,1.92,2.1);if(X(t,1.9)){sHit(R.rx,1*DR);GM.SND.place();}}}
  else if(cid==='lmg'){sp=empty?6.4:5.6;k=T0/sp;t=el/k;const E=env(t,0,.4,sp-.6,sp);RP.rz=-25*DR*E;RP.y=4*CM*E;RP.rx=4*DR*E;
    RP.cov=t<.4?0:t<.65?eoc(sg(t,.4,.65))*1.08:t<.75?1.08-.08*sm(sg(t,.65,.75)):t<3.4?1:1-eic(sg(t,3.4,3.52));if(X(t,.42))GM.SND.place();if(X(t,3.52)){sHit(R.pz,.5*CM);if(window.HFX&&HFX.trauma)HFX.trauma(.05,'cover');GM.SND.place();}
    RP.belt=t<.65?-1:t<2.4?0:t<3.4?sm(sg(t,2.4,3.4)):-1;
    if(t>=.7&&t<1.2){const td=(t-.7)*k;RP.md=.01+.8*td+4.9*td*td;RP.ms=2*td;RP.mv=RP.md<.45?1:0;}else if(t>=1.2&&t<2.35)RP.md=lerp(.35,0,eoc(sg(t,1.2,2.35)));if(X(t,2.35)){sHit(R.py,.4*CM);GM.SND.reload();}
    RP.lw=env(t,.55,.7,3.55,3.8);if(t<2.4)magPt(o,RP.md,RP.lt);else if(t<3.35)beltPt(sm(sg(t,2.4,3.4)),RP.lt);else RP.lt.set(.42,.2,0);
    if(empty&&t>=3.55){const pull=sg(t,3.9,3.98)-sg(t,3.98,4.05);RP.lt.set(.45-.07*pull,.09,.05);RP.lw=Math.max(RP.lw,env(t,3.6,3.75,4.1,4.3));if(X(t,4))sHit(R.rx,1*DR);}}
  else if(cid==='sn'){sp=empty?3.2:2.4;k=T0/sp;t=el/k;const E=env(t,0,.3,sp-.5,sp);RP.rz=-15*DR*E;RP.rx=5*DR*E;RP.y=2*CM*E;
    if(empty){RP.lift=eoc(sg(t,.1,.21))-eic(sg(t,1.98,2.09));RP.pull=eoc(sg(t,.21,.4))-eic(sg(t,1.8,1.98));RP.rw=env(t,.04,.11,.42,.5)+env(t,1.72,1.8,2.12,2.2);if(X(t,2.09)){sHit(R.rx,-.4*DR);GM.SND.place();}}
    if(t>=.45&&t<.62){const td=(t-.45)*k;RP.md=.01+1.2*td+4.9*td*td;RP.ms=3*td;RP.mv=RP.md<.45?1:0;}else if(t>=.62&&t<1.45)RP.md=lerp(.3,.04,eoc(sg(t,.62,1.45)));else if(t>=1.45&&t<1.7)RP.md=lerp(.04,0,ins(sg(t,1.45,1.7)));
    if(X(t,1.7)){sHit(R.py,.5*CM);sHit(R.rx,1.2*DR);GM.SND.reload();}magPt(o,RP.md,RP.lt);RP.lw=env(t,.4,.5,1.72,1.9);}
  else if(cid==='sg'||cid==='gl'){const gl=cid==='gl',s=(cur.act&&cur.act.shell)||(gl?.55:.45),st=.12,en=.18,n=Math.max(1,Math.round((T0-.3)/s)),E=env(el,0,st,T0-en,T0);
    if(gl){RP.rx=15*DR*E;RP.rz=-10*DR*E;RP.y=2*CM*E;RP.hin=el<st?eoc(el/st)*1.1:el<st+.08?1.1-.1*sm((el-st)/.08):el<T0-en?1:1-sg(el,T0-en,T0-en+.08);
      if(X(t,st*.8)){const n0=Math.min(6,rlSpent);for(let i=0;i<n0;i++)shell('g','g',m2vs(GM.VM,S.mx,S.my+.01,(i-n0/2)*.006,tmpVS));GM.SND.place();}if(X(t,T0-en)){sHit(R.pz,.6*CM);sHit(R.rx,1.2*DR);GM.SND.place();}}
    else{RP.rz=-25*DR*E;RP.rx=12*DR*E;RP.y=4*CM*E;RP.x=-2*CM*E;}// 산탄: 밑면(장전구)이 보이게 굴림
    const i=Math.floor((el-st)/s),u=(el-st-i*s)/s;RP.lw=env(el,.02,st,T0-en+.02,T0-en+.12);
    if(i>=0&&i<n){if(gl){const br=hingePt(RP.hin,_v3);if(u<.6)RP.lt.lerpVectors(lt2.set(.33,-.17,-.06),br,eoc(u/.6));else RP.lt.copy(br).add(_v.set(-.04*(1-(u<.81?.7*sm((u-.6)/.21):.7+.3*sg(u,.81,.85))),0,0));RP.hs=u<.85?1:0;if(X(t,st+i*s+.9*s)){sHit(R.rz,3*DR);GM.SND.reload();}}
      else{lt2.set(.33,-.09,-.06);_v3.set(.375,-.02,0);if(u<.44)RP.lt.lerpVectors(lt2,_v3,eoc(u/.44));else if(u<.71)RP.lt.copy(_v3).setY(-.03+.04*sm((u-.44)/.27));else RP.lt.copy(_v3).setY(.01-.04*sm((u-.71)/.29));RP.hs=u<.66?1:0;if(X(t,st+i*s+.66*s)){sHit(R.py,.2*CM);GM.SND.reload();}}
      RP.hp.copy(RP.lt).add(_v.set(.02,.022,-.004));}// 탄은 손가락 끝에서 장전구 쪽으로 삐져나옴
    if(!gl&&empty&&el>T0-.28){const pt=.16+sg(el,T0-.28,T0)*.29;RP.fore=pt<.29?eoc(sg(pt,.16,.29)):pt<.33?1:1-eic(sg(pt,.33,.45));}}
  else genericRl(el/T0);rlPrev=t;}
function genericRl(u){const E=env(u,0,.12,.85,1);RP.rz=-15*DR*E;RP.rx=8*DR*E;RP.y=2*CM*E;RP.lw=0;}
function hingePt(h,o){const S=fp.S,a=-40*DR*h,hx=S.mx,hy=S.my-.035,dy=.035;return o.set(hx-dy*Math.sin(a)-.01,hy+dy*Math.cos(a),0);}
const BA=new V3(.48,-.03,-.046),BE=new V3(.43,.15,-.036),BC=new V3();
function beltPt(s,o){BC.set(.39,.05+BS.x,-.078+BS.x*.5);const u=1-s;return o.set(u*u*BA.x+2*u*s*BC.x+s*s*BE.x,u*u*BA.y+2*u*s*BC.y+s*s*BE.y,u*u*BA.z+2*u*s*BC.z+s*s*BE.z);}
/* ---------- 3인칭 (sys.js tpCam 끝에서 부름): 팔 동작은 tpCam 몫, 여기서는 손에 든 총 + 블록 섬광 + 반동 밀림 ---------- */
let tpG=null,tpKey='',cl3=null;
function tp(o){const arm=(o.limbs||{}).armR,inr=o.limbIn&&o.limbIn.foreR;if(!arm)return;const w=cur;
  const key=w&&w.kind==='gun'&&w.vm?[w.vm.body,w.vm.muzzle,w.vm.ammo,w.vm.sight,w.t].join():'';
  if(key!==tpKey){tpKey=key;if(tpG){tpG.parent&&tpG.parent.remove(tpG);tpG=null;}if(key&&inr&&window.GUN3D){const Rg=GUN3D.buildGun(w.vm,w.t,0),tt=arm.position.y+.06,gr=(w.grip&&w.grip.r)||[.3,.03];
      tpG=new THREE.Group();tpG.add(new THREE.Mesh(Rg.geo,gMat));tpG.rotation.y=-Math.PI/2;tpG.position.set(-.12,tt-.34-gr[1],.32-gr[0]);tpG.userData.tip=Rg.tip.clone();tpG.userData.z0=tpG.position.z;inr.add(tpG);}}
  if(tpG){tpG.position.z=tpG.userData.z0-R.pz.x*4;if(pl.tp&&FLG.parent!==tpG){FLG.parent&&FLG.parent.remove(FLG);tpG.add(FLG);FLG.position.copy(tpG.userData.tip);FLG.rotation.set(0,0,0);}}}
/* ---------- 매 프레임 (sys.js render 가 부름) ---------- */
function apply(dt){const vmG=GM.vmG,VM=GM.VM,w=G.weapons[G.cur];T+=dt;
  if(VM!==lastVM||(VM&&hKey!==GM.heroTier()+':'+VM.pr.t)){const nv=VM!==lastVM;lastVM=VM;hKey=VM?GM.heroTier()+':'+VM.pr.t:'';if(nv){if(VM&&w)setup(VM,w);else{cur=null;fp=null;}}if(VM&&w)buildHands(VM,w);else freeHands();GM.handG.visible=false;}
  if(!pl.tp&&VM&&cur&&cur.tip&&FLG.parent!==VM.g){FLG.parent&&FLG.parent.remove(FLG);VM.g.add(FLG);FLG.position.copy(cur.tip);FLG.rotation.set(0,0,cur.kind==='magic'?Math.PI/2:0);}
  const c=C,m=c.m,gun=!!(cur&&cur.kind==='gun'),spd=Math.hypot(pl.vel.x,pl.vel.z),fk=dt>0?1/(60*dt):0;
  // ---- 입력 → 목표 ----
  const atg=(pl.ads>adsPrev||pl.ads>=1)&&pl.ads>0?1:0;adsPrev=pl.ads;const ahl=(atg?tIn:tOut)/4;sSet(AV,crit(ahl),1);sSet(AR,crit(ahl*.85),1);
  const sens=.0022*(pl.ads>.5?.6:1)*((G.opts&&G.opts.sens)||1),mx=GM.mdx,my=GM.mdy;GM.mdx=GM.mdy=0;
  const lc=(4+.3*m)*DR,lxT=clamp(mx*.04*DR*fk,-lc,lc),lyT=clamp(my*.04*DR*fk,-lc,lc),lrT=dt>0?clamp(-mx*sens/dt/DR*.015,-3,3)*DR:0;
  const sTg=clamp((pl.vel.x*Math.cos(pl.yaw)-pl.vel.z*Math.sin(pl.yaw))/3.8,-1,1),aTg=pl.gr?0:clamp(-pl.vy*.35,-2.5,2)*CM;
  if(wasGr&&!pl.gr&&pl.vy>3)sHit(AY,-1.2*CM);// 뜀 준비 (다리 박차기)
  if(!wasGr&&pl.gr){const imp=clamp(-prevVy/9,0,1.4);if(imp>.15){sHit(VY,-2*CM*imp);sHit(VP,-2*DR*imp);}}wasGr=pl.gr;prevVy=pl.vy;// 착지: 총 −2cm·−2° (§17), 카메라 쪽은 HFX
  // 회전포·궁극기 반응 (§5·§9, 예전 GM.vk 는 읽는 곳이 없었음)
  const vk=GM.vk;// 개틀링·레일캐논 궁극기의 뷰모델 동작은 sys.js 궁극기 쪽이 Feel.R 로 직접 밂
  if(vk.vz){sHit(R.pz,Math.min(vk.vz*.75,7)*CM);vk.vz=0;}if(vk.vrx){sHit(R.rx,Math.min(vk.vrx*.85,14)*DR);vk.vrx=0;}
  const spinOn=cid==='rot'&&GM.mL&&pl.reload<=0,firingRot=cid==='rot'&&pl.spin>=1&&GM.mL;
  if(spinOn)spinW+=(52-spinW)*(1-Math.exp(-dt/.17));else spinW*=Math.exp(-dt/.3);spinA+=Math.min(spinW*dt,24*DR);
  const pzT=firingRot?2.5*CM:0,ppT=firingRot?1*DR:0;
  for(let t=dt;t>1e-6;t-=1/240){const h=Math.min(t,1/240);sStep(R.px,h,0);sStep(R.py,h,0);sStep(R.pz,h,0);sStep(R.rx,h,0);sStep(R.ry,h,0);sStep(R.rz,h,0);
    sStep(VY,h,0);sStep(VP,h,0);sStep(LX,h,lxT);sStep(LY,h,lyT);sStep(LR,h,lrT);sStep(SF,h,sTg);sStep(AY,h,aTg);sStep(PZ,h,pzT);sStep(PP,h,ppT);sStep(AV,h,atg);sStep(AR,h,atg);sStep(BS,h,0);if(T>=raiseAt)sStep(EQ,h,0);}
  if(c.clp){const pc=c.clp[0]*CM,rc=c.clp[1]*DR;if(R.pz.x>pc){R.pz.x=pc;R.pz.v=Math.min(R.pz.v,0);}if(R.rx.x>rc){R.rx.x=rc;R.rx.v=Math.min(R.rx.v,0);}}
  for(let i=pend.length;i--;)if(T>=pend[i].t){const q=pend[i];sHit(R.pz,q.b);sHit(R.rx,q.p);sHit(R.rz,q.r);pend.splice(i,1);}
  const firing=T-lastShot<.18;fireDur=firing?fireDur+dt:Math.max(0,fireDur-dt*.5);castE=Math.max(0,castE-dt*1.5);trigT+=dt;
  // ---- 걷기 · 숨 · 달리기 ----
  const run=spd>4.5&&pl.ads<.3&&pl.gr&&pl.reload<=0;spr=clamp(spr+dt/(run?.24:tSpr)*(run?1:-1),0,1);const se=sm(spr),av=AV.x,na=1-.85*clamp(av,0,1);
  const hlB=lerp(.03,.07,clamp((m-1)/6,0,1));bobA+=((pl.gr?Math.min(1,spd/3.8):0)-bobA)*(1-Math.exp(-dt*Math.LN2/hlB));if(pl.gr)phi+=spd*dt/lerp(1.4,1.9,se);
  const amp=bobA*na*bK*(cid==='lmg'&&av<.5?1.5:1),s1=Math.sin(Math.PI*phi),a1=Math.abs(s1),Av=lerp(.8,2,se)*CM,Al=lerp(.65,1.2,se)*CM;
  const bx=Al*s1*amp,by=-Av*a1*amp,bz=.4*by,brz=.8*DR*s1*amp,brx=.3*DR*a1*amp;
  const low=pl.hp<pl.max*.35,Pb=(low?2.5:5.5)*pK,ab=aK*(low?2:1)*(1-bobA)*(1-.75*clamp(av,0,1)),br=TAU*T/Pb;
  const ix=.16*CM*ab*Math.sin(2*br+.6),iy=.32*CM*ab*Math.sin(br),irx=.3*DR*ab*Math.sin(br+1),iry=.2*DR*ab*Math.sin(1.7*br),irz=.3*DR*ab*Math.sin(.5*br);
  const heavy=cid==='lmg'||cid==='rot',pis=cid==='pi',mg=!!c.mg;
  const sX=pis?0:-3*CM,sY=pis?-4*CM:-4.5*CM,sZ=pis?6*CM:4*CM,sRX=pis?15*DR:heavy?-18*DR:mg?-12*DR:-14*DR,sRY=pis?10*DR:heavy?15*DR:mg?20*DR:30*DR,sRZ=pis?10*DR:heavy?10*DR:mg?20*DR:28*DR,strain=heavy?.3*DR*Math.sin(T*1.2*TAU)*se:0;
  // 떨림: 연사 (§4·§5), 과열 경고 (§21), 연사 중 끌려감 (§3 [R9])
  const hh=cur&&cur.cap?cur.heat/cur.cap:0,vA=(firing&&c.vib?(c.vib===2?.25:.12):0)+(firingRot?.25:0)+(spinOn&&!firingRot?.05:0)+(hh>.75?.05:0)+(cur&&cur.style==='beam'&&firing?.1+.15*Math.min(1,fireDur/1.5):0);
  nzx=nzx*.5+rnd(-1,1)*.5;nzy=nzy*.5+rnd(-1,1)*.5;nzr=nzr*.5+rnd(-1,1)*.5;const vbx=nzx*vA*CM,vby=nzy*vA*CM,vbr=nzr*vA*1.4*DR;
  const swy=c.sway&&burst>=5&&firing?.6*CM*Math.min(1,(burst-5)/5)*Math.sin(T*.8*TAU):0;
  // ---- 재장전 · 발사 동작 · 손짓 · 살펴보기 ----
  if(pl.reload>prevRl+.01){rl0=pl.reload;rlE=cur&&cur.ammo<=0?1:0;rlPrev=-1;rlSpent=cur&&cur.base?cur.base.mag-cur.ammo:0;insp=null;}prevRl=pl.reload;
  const reloading=pl.reload>0&&rl0>0&&gun;if(reloading)reloadPose(rl0-pl.reload,rl0,rlE);else{rlReset();rlPrev=-1;}
  let aRx=0,aRz=0,slideA=RP.sl,foreA=RP.fore,lift=RP.lift,pull=RP.pull,rwA=RP.rw;
  if(act&&!reloading){act.t+=dt;const t=act.t/act.sc;
    if(act.k==='slide'){slideA=Math.max(slideA,t<.016?t/.016:t<.033?1:t<.06?1-eic((t-.033)/.027):0);if(t>=.06&&!act.e){act.e=1;if(!slideLock)sHit(R.rx,-.8*DR);}if(t>.08)act=null;}
    else if(act.k==='pump'){foreA=t<.16?0:t<.29?eoc(sg(t,.16,.29)):t<.33?1:t<.45?1-eic(sg(t,.33,.45)):0;aRx+=2*DR*bp(t,.16,.45);aRz-=3*DR*bp(t,.16,.45);
      if(t>=.29&&act.e<1){act.e=1;if(fp)shell('s','pump',m2vs(GM.VM,.335,.117,.028,tmpVS));}if(t>=.45&&act.e<2){act.e=2;sHit(R.pz,.4*CM);sHit(R.rx,-.6*DR);GM.SND.place();}if(t>.6)act=null;}
    else if(act.k==='bolt'){lift=eoc(sg(t,.3,.41))-eic(sg(t,.83,.94));pull=eoc(sg(t,.41,.6))-eic(sg(t,.65,.83));aRz-=8*DR*env(t,0,.3,.94,1.3);rwA=env(t,.22,.3,.94,1.02);
      if(t>=.59&&act.e<1){act.e=1;if(fp)shell('n','bolt',m2vs(GM.VM,.33,.117,.04,tmpVS));}if(t>=.83&&act.e<2){act.e=2;sHit(R.pz,-.3*CM);}if(t>=.94&&act.e<3){act.e=3;sHit(R.rx,-.4*DR);GM.SND.place();}if(t>1.3)act=null;}
    else if(act.k==='idx'){if(t>=.1&&!act.e){act.e=1;sHit(R.rz,3*DR);}if(t>.2)act=null;}}
  if(slideLock&&cid==='pi'&&!reloading)slideA=1;
  let gx=0,gy=0,gz=0,grx=0,gry=0,grz=0;gestRx=0;
  if(gest){gest.t+=dt;const t=gest.t,u=t/gest.d;if(gest.k==='rech'){const b=cur&&cur.body;if(b==='wand')grz=15*DR*Math.sin(t*28)*(1-u);else if(b==='scepter'){const e=env(u,0,.3,.7,1);gy=5*CM*e;grx=15*DR*e;}else{const e=bp(u,0,.25)-.4*bp(u,.25,.5);gy=-6*CM*e;grx=-6*DR*e;if(t>=.16&&!gest.e){gest.e=1;sHit(R.py,.8*CM);}}}gestRx=grx;if(u>=1)gest=null;}
  idleT=(spd>.3||pl.ads>.05||firing||reloading||!cur||GM.mL)?0:idleT+dt;if(!insp&&idleT>15&&!mg){insp={t:0};idleT=-30;}
  if(insp){if(spd>.3||pl.ads>.05||GM.mL||reloading)insp=null;else{insp.t+=dt;const t=insp.t/(heavy?1.3:1),ka=heavy?.6:1;grz+=ka*(70*DR*env(t,0,.5,1.1,1.35)-40*DR*env(t,1.1,1.6,2.2,2.8));gry+=ka*-25*DR*env(t,0,.5,2.2,2.8);gy+=3*CM*env(t,0,.5,2.2,2.8);
      if(fp&&fp.mag&&t>1.6&&t<2.2){RP.md=Math.max(RP.md,.04*bp(t,1.6,2.1));if(t>=2.05&&!insp.e){insp.e=1;sHit(R.py,.4*CM);}}if(t>2.8)insp=null;}}
  // 과열 강제 환기 (§21: y +4cm, 비틀기 −35°, 떨림 .1cm)
  const ve=cur&&cur.over>0?sm(Math.min(cur.over,1.5-cur.over+.0001)*4):0,vtr=ve*.1*CM*rnd(-1,1);
  const buzz=spinOn&&!firingRot?.05*CM*Math.sin(T*30*TAU):0,torque=spinOn&&!firingRot?1.5*DR:0;
  // ---- 자세 합치기 ----
  const hip=c.hip,ap=gun?adsP:[.12,-.2,-.4],e=EQ.x,ea=clamp(av,0,1.05),er=clamp(AR.x,0,1.05);
  vmG.position.set(lerp(hip[0],ap[0],ea)+bx+ix-.3*CM*LX.x/DR-1.2*CM*SF.x*na+sX*se+RP.x+R.px.x+vbx+swy+gx+vtr,
    lerp(hip[1],ap[1],ea)+by+iy+.3*CM*LY.x/DR+AY.x+VY.x+R.py.x+sY*se+RP.y-.2*e+vby+gy+4*CM*ve+buzz,
    lerp(hip[2],ap[2],ea)+bz+R.pz.x+sZ*se+RP.z+.033*e+PZ.x+gz);
  vmG.rotation.set(lerp(c.rxH||0,gun?0:-.05,er)+LY.x+irx+brx+VP.x+R.rx.x+sRX*se+RP.rx-.87*e+aRx+PP.x+grx+strain,
    lerp(c.ryH==null?.1:c.ryH,0,er)+LX.x+iry+R.ry.x+sRY*se+RP.ry+gry,
    lerp(c.rzH==null?-.06:c.rzH,0,er)+LR.x+irz+brz-2*DR*SF.x*na+R.rz.x+sRZ*se+RP.rz+(.26+rr0)*e+aRz+grz-35*DR*ve+vbr+torque);
  vmG.updateMatrix();if(VM)VM.root.updateMatrix();
  // ---- 움직이는 부품 ----
  if(fp&&VM){if(fp.slide)fp.slide.pv.position.x=-.033*slideA;if(fp.fore)fp.fore.pv.position.x=-.076*foreA;if(fp.cover)fp.cover.pv.rotation.z=100*DR*RP.cov;if(fp.muz&&cid==='gl')fp.muz.pv.rotation.z=-40*DR*RP.hin;
    if(fp.bolt){fp.bolt.pv.rotation.x=-70*DR*(lift||0);fp.bolt.pv.position.x=.3-.09*(pull||0);}
    if(fp.mag){const o=fp.mag;o.pv.position.set(o.x+fp.ax[0]*RP.md,o.y+fp.ax[1]*RP.md,0);o.pv.rotation.z=RP.ms;o.pv.visible=RP.mv>0;}
    if(fp.held){fp.held.visible=RP.hs>0;if(RP.hs)fp.held.position.copy(RP.hp);}
    if(fp.belt){const b=fp.belt,nb=RP.belt>=0?Math.round(b.N*RP.belt):Math.min(b.N,(cur&&cur.ammo)|0);for(let i=0;i<b.N;i++){if(i<nb)beltPt(1-i/b.N*.98,_v);else _v.set(0,-9,0);_m.makeTranslation(_v.x,_v.y,_v.z);b.im.setMatrixAt(i,_m);}b.im.instanceMatrix.needsUpdate=true;}
  }
  if(VM&&VM.spins&&cid==='rot')for(const s of VM.spins)s.ang=spinA;
  // ---- 손: 부품·탄창·볼트 따라감 + 방아쇠 누름 (§16 [R13] 작은 움직임) ----
  if(VM&&hands.length){let L=null,Rh=null;for(const h of hands){h.o.root.position.copy(h.base);if(h.s<0)L=h;else Rh=h;}
    if(L&&fp){if(foreA&&fp.fore){m2vm(VM,-.076*foreA,0,0,_v);_v.sub(m2vm(VM,0,0,0,_v2));L.o.root.position.add(_v);}
      if(RP.lw>0){m2vm(VM,RP.lt.x,RP.lt.y-.02,RP.lt.z-.02,lt2);L.o.root.position.lerp(lt2,clamp(RP.lw,0,1));}}
    else if(L&&reloading)L.o.root.position.y+=-.12*env(rl0>0?(rl0-pl.reload)/rl0:0,.1,.25,.6,.75);
    if(Rh){if(trigT<.05)Rh.o.root.position.z+=.0025;if(rwA>0&&fp&&fp.bolt){const a=-70*DR*(lift||0),ky=-.015,kz=.062;m2vm(VM,.3-.09*(pull||0),.113+ky*Math.cos(a)-kz*Math.sin(a),ky*Math.sin(a)+kz*Math.cos(a),rt2);Rh.o.root.position.lerp(rt2,clamp(rwA,0,1));}}}
  // ---- 섬광 · 총구 위치 · 열 색 · 김 ----
  flashTick();hasTip=!!(VM&&cur&&cur.tip);if(hasTip)tipVS.copy(FLG.parent===VM.g?FLG.position:cur.tip).applyMatrix4(VM.root.matrix).applyMatrix4(vmG.matrix);
  {let r=1,g=1,b=1;if(hh>.5){const u1=sg(hh,.5,.8),u2=sg(hh,.8,1);r=lerp(lerp(1,1.15,u1),1.45,u2);g=lerp(lerp(1,.62,u1),.75,u2);b=lerp(lerp(1,.55,u1),.45,u2);}
    const L1=fLit?(fLit>.7?1.22:1.1):1;hMat.color.setRGB(r*L1,g*L1,b*Math.min(1,L1));gMat.color.setRGB(L1,L1*.97,Math.min(1,L1*.92));}
  if(hasTip&&gun&&fp&&dt>0){const S2=fp.S,since=T-lastShot;m2vs(VM,S2.mx+S2.blen*.45,S2.my+.035,0,tmpVS);
    if(hh>.5&&since>.3&&(steamT-=dt)<=0){steamT=rnd(.06,.1);vs2w(tmpVS,_v2);puff(_v2,rnd(-.15,.15),rnd(.4,.8),rnd(-.15,.15),.01,.03,rnd(.8,1.4),.5,STM,.6,.1);}
    if((fireDur>1.5||(since<3&&fireDur>.8))&&(wispT-=dt)<=0){wispT=rnd(.08,.12)/(hh>.75?2:1);vs2w(tmpVS,_v2);puff(_v2,rnd(-.2,.2),rnd(.3,.5),rnd(-.2,.2),.01,.03,rnd(1.2,2),.35,WSP,.5,.05);}
    if(ventB>0){const n=Math.ceil(dt/.3*16);ventB-=dt;vs2w(tmpVS,_v2);for(let i=0;i<n;i++)puff(_v2,rnd(-.5,.5),rnd(.6,1.4),rnd(-.5,.5),.012,.045,rnd(.8,1.4),.55,STM,1.2,.2);}}
  if(firingRot&&hasTip&&cur){flashSet(cur,c);if(dt>0){shAcc+=dt*60;while(shAcc>=1){shAcc--;if(fp)shell('r','rot',m2vs(VM,.5,-.01,0,tmpVS));}}if(window.HFX&&HFX.trauma)HFX.trauma(.25,'gat');}
  // ---- 마법 헤드 반응 (예전엔 시간만 따라 돎): 쏠수록 빨리 돌고 크게 뜸, 마나 따라 빛 ----
  if(VM&&cur&&cur.kind==='magic'){hT+=dt*(1+2.2*castE);VM.tm=hT;const mf=clamp(pl.mana/pl.manaMax,0,1);VM.ampK=.6+.9*castE+.4*(mf<.25?0:1);VM.glowK=.3+.45*mf;}
  // ---- 정령: 8자 맴돌기 + 공격할 때 앞으로 찌름 ----
  const so=GM.SPR&&GM.SPR.o;if(so&&so.root.parent===VS_){if(GM.SPR.n!==sprN){sprN=GM.SPR.n;sprA=0;}sprA+=dt;const Lg=sprA<.35?Math.sin(sprA/.35*Math.PI):0;
    so.root.position.set(.36+Math.sin(T*.9)*.012-LX.x*.08-Lg*.05,.17+Math.sin(T*1.8)*.008+Lg*.03,-.78-Lg*.12);so.root.rotation.set(-.4*Lg,-.5+Math.sin(T*.9)*.15+.5*Lg,Math.sin(T*1.8+1)*.05);so.root.scale.setScalar(.55*(1+.15*Lg));}
  motes(VM);
  if(hold){hold.t+=dt;const u=eic(hold.t/hold.d);hold.g.position.set(hold.p0.x,hold.p0.y-.2*u,hold.p0.z+.03*u);hold.g.rotation.set(hold.r0.x-.87*u,hold.r0.y,hold.r0.z+.26*u);if(hold.t>=hold.d)holsterEnd();}
  puffTick(dt);shellTick(dt);tracerTick(dt);}
/* 완벽 무기 표시: 예전 금빛 반짝이(매 프레임 떨림) → 무광 작은 조각 3개가 천천히 떠오름 */
const MT=[0,1,2].map(()=>{const mm=new THREE.Mesh(BX1,new THREE.MeshBasicMaterial({color:'#b9c7d2'}));mm.visible=false;return mm;});
function motes(VM){const on=!!(cur&&cur.perfect&&VM&&!hold);for(let i=0;i<3;i++){const mm=MT[i];if(!on){mm.visible=false;continue;}if(mm.parent!==GM.vmG)GM.vmG.add(mm);mm.visible=true;
  const u=(T*.18+i/3)%1;mm.position.set(.02+Math.sin(T*.7+i*2.1)*.02,-.04+u*.09,-.12-u*.08-i*.03);mm.scale.setScalar(.006*Math.sin(u*Math.PI)+.0005);}}
function flashPos(o){o.set(0,-99,0);GM.flash.visible=false;}// 옛 스프라이트 섬광은 안 씀 (블록 섬광 FLG 로 바뀜)
return {apply,kick,hurt,flashPos,R,holster,ready,adsRate,dry,overheat,vent,tracer,tp,CL,get cls(){return cid;},get fp(){return fp;},get hands(){return hands;},get spr8(){return spr;}};})();
