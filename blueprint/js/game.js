/* 게임 본체: 플레이어 · 무기 · 탄 · 적 · 웨이브 · 포탑 · 건설 · 드랍. 화면 UI/카드/궁극기/메타는 sys.js */
window.GM=(function(){'use strict';
const D=window.D,{V3,clamp,lerp,rnd,TOUCH,HS,S,cam,VS_,vmCam,CS,NX,NY,NZ,F,FL}=W;
const $=id=>document.getElementById(id),UI=()=>window.UI;
/* ---------- 판 상태 ---------- */
const G={phase:'menu',wave:1,timer:0,core:{hp:500,max:500},inv:{},lean:[],lv:1,xp:0,cards:{},evos:{},cardRerolls:1,ult:null,ultG:0,weapons:[null,null,null,null],cur:0,
 bpBlank:new Set(D.START_BP),bpItems:[],legSheets:{},structs:[],stats:{kills:0,perfects:0,bossKills:0,chests:0},meta:null,plan:null,ts:1,pause:0,hitstop:0,hsCool:0,opts:{shake:1,nums:1,fx:1,autofire:0},time:0,won:false};
const tierOfWave=w=>{const q=D.waveP(w);return q<=6?1:q<=13?2:3;};
const xpNeed=()=>8+6*G.lv;
const leanCount=t=>G.lean.filter(x=>x===t).length;
const card=id=>G.cards[id]||0;
/* ---------- 플레이어 ---------- */
const pl={p:new V3(0,0,4),vy:0,vel:new V3(),yaw:Math.PI,pitch:-.05,gr:false,eye:1.55,ads:0,cd:0,bob:0,bloom:0,hp:100,max:100,hurtT:9,down:0,reload:0,mana:100,manaMax:100,spin:0,shots:0,elem:0,regenT:0,crouch:0,hgt:1.62,tp:false};
const floorOf=y=>y<2.9?0:y<5.9?1:2;// 한 층 3m (기지 2층·3층 발판 = 3m·6m)
const keys={};let mL=false,mR=false,adsT=false,jumpQ=false,mdx=0,mdy=0,freeLook=false,mx=0;
function hitP(p,h){const r=.26,x0=Math.floor((p.x-r)/F)+W.OX,x1=Math.floor((p.x+r)/F)+W.OX,z0=Math.floor((p.z-r)/F)+W.OZ,z1=Math.floor((p.z+r)/F)+W.OZ,y0=Math.floor((p.y+.002)/F),y1=Math.floor((p.y+(h||(p===pl.p?pl.hgt:1.62)))/F);
  for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(W.solid(x,y,z))return true;return false;}
// 블록 안에 끼면(옛 저장·내 블록) 주변 빈 자리로 빼냄
function unstick(p){if(!hitP(p))return;const o=p.clone();for(let r=.25;r<4;r+=.25)for(let a=0;a<16;a++){p.set(o.x+Math.cos(a*.3927)*r,o.y,o.z+Math.sin(a*.3927)*r);if(!hitP(p))return;}p.copy(o);}
function moveP(dx,dy,dz){const p=pl.p;unstick(p);for(const [ax,d] of [['x',dx],['z',dz]]){if(!d)continue;p[ax]+=d;if(!hitP(p))continue;const oy=p.y;let ok=false;if(pl.gr)for(let k=1;k<=3;k++){p.y=oy+k*F;if(!hitP(p)){ok=true;break;}}if(!ok){p.y=oy;p[ax]-=d;}}
  pl.gr=false;p.y+=dy;if(hitP(p)){if(dy<0){p.y=(Math.floor(p.y/F)+1)*F;pl.gr=true;}else p.y-=dy;pl.vy=0;}
  p.x=clamp(p.x,-38,38);p.z=clamp(p.z,-38,38);if(p.y<0){p.y=0;pl.vy=0;pl.gr=true;}}
function hurtPlayer(d,src){if(pl.down>0||G.phase==='menu')return;if(chan){chan=null;UI().toast('맞아서 상자 열기가 끊겼어요');}
  if(src&&!pl.out){const o=new V3(src.x,1.2,src.z),t=new V3(pl.p.x,pl.p.y+1.1,pl.p.z),v=t.clone().sub(o),L=v.length();if(L>1.6){v.divideScalar(L);const h=W.rayGrid(o,v,L-.4);if(h&&!h.ground&&W.inC(h.cx,h.cy,h.cz)){const ci=W.ci(h.cx,h.cy,h.cz),m=W.CMATS[W.CMAT[ci]];if(m&&m!=='core'){const ab=d*AG.cover;d-=ab;hitStruct(h.cx,h.cy,h.cz,ab*AG.wallX,'phys');if(!G.coverTip){G.coverTip=1;UI().toast('엄폐 — 성벽이 피해 절반을 대신 받아요 (성벽이 닳아요)');}}}}}
  pl.hp-=d;pl.hurtT=0;UI().flashHurt();if(src)UI().dirHurt(src);if(pl.hp<=0){pl.hp=0;pl.down=5;UI().banner('쓰러짐 — 5초 뒤 코어 옆에서 일어나요','#e05a48');}}
/* ---------- 무기 ---------- */
const MAGIC=new Set(['wand','staff','scepter']);
const ELEMS=[{id:'fire',n:'화염',c:'#ff7a30'},{id:'ice',n:'빙결',c:'#8fd8ff'},{id:'light',n:'번개',c:'#c890ff'}];
/* 파츠 = {uid,id,g,mult,stars,traits,mats,cost} · 무기 칸 = [몸통, 총열·헤드, 탄창·코어, 조준점·정령] uid 4개 (G.loadout) */
let partN=1;
function newPart(id,g,o){o=o||{};return {uid:'p'+(partN++)+(Math.random()*1e5|0),id,g,mult:o.mult||1,stars:o.stars||0,traits:o.traits||{},mats:o.mats||{},cost:o.cost||{}};}
const partBy=uid=>uid&&G.parts.find(p=>p.uid===uid)||null;
function bodyModel(id,g){const p=D.PI[id];return g>=5&&p.model5?p.model5:g>=3&&p.model3?p.model3:p.model;}
const gk=p=>p?D.GRADE[p.g].mul*p.mult:1;
const ids4=l=>[0,1,2,3].map(i=>l&&l[i]?partBy(l[i]):null);
function makeWeapon(slots,prev){let [b,m,a,s]=ids4(slots);if(!b)return null;if(m&&D.COMPAT&&D.COMPAT[b.id]&&!D.COMPAT[b.id].includes(m.id))m=null;/* 안 맞는 총열은 빼고 계산 */const bd=D.PI[b.id],st=bd.st||{},tr={};
  for(const p of [b,m,a,s])if(p)for(const k in p.traits)tr[k]=(tr[k]||0)+p.traits[k];
  const md=m&&D.PI[m.id],ad=a&&D.PI[a.id],sd=s&&D.PI[s.id],mz=md&&md.mz||{},am=ad&&ad.am||{},grades=[b,m,a].filter(Boolean).map(p=>p.g),magic=bd.line==='magic';
  // 세트: 앞 3파츠만 판정 (조준점·정령은 자유)
  const set=m&&a?D.SETS.find(x=>x.parts[0]===b.id&&x.parts[1]===m.id&&x.parts[2]===a.id)||null:null,beam=!!mz.beam;
  const style=mz.lob?'lob':beam?'beam':(md?md.line==='magic':magic)?'bolt':'hit',ids=[b,m,a,s].map(p=>p?p.id:null);
  const spirit=sd&&sd.sp?Object.assign({id:s.id,g:s.g,k:gk(s),col:sd.col,n:sd.n},sd.sp):null;
  const w={slots:[0,1,2,3].map(i=>slots[i]||null),id:bodyModel(b.id,b.g),body:b.id,muz:ids[1],amm:ids[2],sig:ids[3],t:b.g,g:Math.min(...grades),mats:b.mats,mult:b.mult,kind:magic?'magic':'gun',line:bd.line,style,
    n:[b,m,a,s].filter(Boolean).map(p=>D.PI[p.id].n).join(' · '),short:bd.n+(m&&m.id!=='barrel'&&m.id!=='proj'?'·'+md.n:''),
    mz,am,ak:gk(a),mk:gk(m),tr,pierce:(st.pierce||0)+(am.pierce||0)+(mz.pierce||0)+(tr.steel||0)+(tr.tung||0),chain:(am.chain||0)+(tr.rune||0),
    slowK:(mz.slow||0)+.12*(tr.mana||0)+.08*(tr.starw||0),root:.4*(tr.wtree||0),col:ad?ad.col:magic?'#a868ff':'#ffe0a0',set,setPow:set?D.ULT_POW[Math.min(...grades)]:0,perfect:[b,m,a,s].some(p=>p&&p.stars>=3),spirit,pairs:[]};
  const dm=1+.05*(tr.gold||0)+.04*(tr.alloy||0)+.06*((tr.du||0)+(tr.star||0));
  if(magic||!bd.a){// 마법: 기존 3파츠 수치 그대로 (4번째 정령은 따로 따라다님)
    const mag=st.mag?Math.round(st.mag*(1+.15*(tr.iron||0))):0;
    Object.assign(w,{dmg:(st.dmg||20)*gk(b)*(mz.dmg||1)*dm*(beam?.25:1),range:mz.range||1,spread0:mz.spread===0,
      base:{rps:(st.rps||2)*(mz.rps||1)*(1+.1*(tr.copper||0)+.06*(tr.titan||0))*(beam?4:1),mag,mana:st.mana?st.mana/(1+.15*(tr.iron||0)+.1*(tr.oak||0))*(beam?.25:1):0,hand:!!st.move,bipod:st.bipod,slowMove:st.slowMove||0,adsAcc:st.adsAcc||0,scope:false}});
    w.ammo=prev&&prev.body===w.body?Math.min(prev.ammo,mag):mag;applyPX(w,ids);return w;}
  // 화기 4파츠: 몸통(반동·열) + 총열(피해·발당 열) + 탄창(장탄·연사) + 조준점(정확도·사거리). 수치마다 그 파츠의 등급 배율
  const DF=D.GUN_DEF,B=bd.a,M=md&&md.a||DF.muzzle,A=ad&&ad.a||DF.ammo,sgOk=!!(sd&&sd.line==='gun'&&sd.a),SG=sgOk?sd.a:DF.sight,sg=sgOk&&sd.sg||{},ks=sgOk?gk(s):1;
  const ACT=Object.assign({},(D.ACT||{})[b.id]||{},m&&(D.ACT||{})[m.id]||{}),mag=Math.round((ACT.mag||A.mag*gk(a))*(1+.15*(tr.iron||0)));w.act=ACT;w.pairs=D.PAIRS.filter(q=>ids.includes(q.a)&&ids.includes(q.b)).map(q=>q.id);
  Object.assign(w,{dmg:M.dmg*gk(m)*dm,crit:M.crit,range:1,spread0:false,cap:B.cap*gk(b),cool:B.cool,heatPer:M.heat,rec:B.rec/gk(b)*(mz.recK||1)*D.REC,
    hip:SG.hip/ks*D.DEG,ads:SG.ads/ks*D.DEG,rng:SG.rng*ks,adsT:SG.adsT,sg,hotSp:(st.hotSp||1)*(sg.hotSp||1),critAdd:sg.crit||0,
    base:{rps:(ACT.rps||A.rps)*(1+.1*(tr.copper||0)+.06*(tr.titan||0)),mag,rl:ACT.rl||A.rl,mana:0,hand:!!st.move,moveSp:st.moveSp||1,adsRec:st.adsRec||1,bipod:st.bipod,hotRps:st.hotRps||0,slowMove:st.slowMove||0,adsAcc:0,scope:!!sg.scope,adsFree:!!sg.adsFree}});
  if(M.pel>1)w.mz=Object.assign({},mz,{pellets:M.pel});
  const gunPart=(id,sl)=>id&&D.PI[id].line==='gun'&&D.PI[id].slot===sl?id:null;
  w.vm={body:b.id,muzzle:gunPart(ids[1],'muzzle'),ammo:gunPart(ids[2],'ammo'),sight:gunPart(ids[3],'sight')};
  const same=prev&&prev.body===w.body;w.heat=same?Math.min(prev.heat||0,w.cap):0;w.over=same?prev.over||0:0;w.perfN=same?prev.perfN||0:0;w.lastShot=-9;w.adsN=0;
  w.ammo=same?Math.min(prev.ammo,mag):mag;applyPX(w,ids);return w;}
/* ---------- 파츠 개성 (D.PX): 장점·단점 수치를 무기에 합침. 고정 수치는 여기서, 상황 효과는 fire·pxDmg·pxHit·pxKill ---------- */
function applyPX(w,ids){const k={};for(const id of ids)if(id&&D.PX&&D.PX[id])for(const [a,v] of Object.entries(D.PX[id].k))k[a]=['dmgK','rngK','hipK','rlK','rpsK','manaK','rangeK'].includes(a)?(k[a]||1)*v:v;w.px=k;
  if(k.dmgK)w.dmg*=k.dmgK;if(k.rngK&&w.rng)w.rng*=k.rngK;if(k.rangeK)w.range*=k.rangeK;if(k.hipK&&w.hip)w.hip*=k.hipK;if(k.rlK)w.base.rl=(w.base.rl||(w.base.mag>60?2.4:1.4))*k.rlK;
  if(k.rpsK)w.base.rps*=k.rpsK;if(k.manaK&&w.base.mana)w.base.mana*=k.manaK;w.fE=null;w.fN=0;w.castN=0;}
function pxDmg(w,e,dd,o){const k=w&&w.px;if(!k)return dd;o=o||{};
  if(k.focus&&o.first){if(w.fE===e)w.fN++;else{w.fE=e;w.fN=0;}dd*=1+Math.min(k.focusMax,k.focus*w.fN);}
  if(k.ramp&&o.first){if(w.fE===e)w.fN++;else{w.fE=e;w.fN=0;}dd*=1+Math.min(k.ramp,.04*w.fN);}
  if(k.pierceUp&&o.idx)dd*=1+k.pierceUp*o.idx;if(k.closeK&&o.t!=null&&o.t<k.closeR)dd*=1+k.closeK;
  if(k.eliteK&&(e.elite||e.def.boss))dd*=1+k.eliteK;else if(k.softK)dd*=k.softK;if(k.shatter&&e.frozen>0)dd*=1+k.shatter;if(e.vulnT>G.time)dd*=1.15;return dd;}
function pxHit(w,e,o){const k=w&&w.px;if(!k||e.dead)return;o=o||{};
  if(k.suppress){e.slowT=Math.max(e.slowT||0,.8);e.slowK=Math.max(e.slowK||0,k.suppress);}
  if(k.stagger&&o.t!=null&&o.t<k.stagger)e.rootT=Math.max(e.rootT||0,.25);
  if(k.knock&&o.expl)e.rootT=Math.max(e.rootT||0,k.knock);
  if(k.zapStun&&o.chain)e.rootT=Math.max(e.rootT||0,k.zapStun);}
function pxKill(w,e,o){const k=w&&w.px;if(!k||!e.dead||e._pxK)return;e._pxK=1;o=o||{};const c=e.p.clone().setY(e.y+.6);
  if(k.refund&&w.kind==='magic')pl.mana=Math.min(pl.manaMax,pl.mana+w.base.mana*k.refund);
  if(k.burnSpread&&e.burn>0){for(const x of EN)if(!x.dead&&x!==e&&x.p.distanceTo(e.p)<k.burnSpread){x.burn=Math.max(x.burn||0,3);x.burnD=Math.max(x.burnD||0,e.burnD||4);}burst(c,['#ff8a30','#ffd060'],10,3,.08,.5);}
  if(k.chainBoom&&o.expl)explode(c,1.4,w.dmg*.5,{enemies:true,quiet:1,noAmmo:1});
  if(k.burnBoom&&e.burn>0)explode(c,1.6,w.dmg*.6,{enemies:true,quiet:1,noAmmo:1,elem:'fire'});}
function rebuildWeapons(){const old=G.weapons||[];G.weapons=G.loadout.map((s,i)=>s&&s[0]?makeWeapon(s,old[i]):null);}
function starterParts(){G.parts=[];G.loadout=[null,null,null,null];const mk=(id,mats)=>{const p=newPart(id,1,{mats});G.parts.push(p);return p.uid;};
  G.loadout[0]=[mk('pistol',{'#':'wood',C:'iron',G:'wood'}),mk('barrel',{B:'iron'}),mk('ap',{T:'iron'}),mk('iron',{L:'iron','#':'iron'})];rebuildWeapons();}
let VM=null;const vmG=new THREE.Group();VS_.add(vmG);
const handMat=new THREE.MeshBasicMaterial({color:0x3a3f4a}),skinMat=new THREE.MeshBasicMaterial({color:0xc08664});
const SLEEVE=[0,0x353a46,0x43482f,0x30333a,0x424c5a,0x202438];
function heroTier(){return G.lv>=20?5:G.lv>=15?4:G.lv>=10?3:G.lv>=5?2:1;}
const handG=new THREE.Group();{for(const s of [0,1]){const a=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,.3),handMat),h=new THREE.Mesh(new THREE.BoxGeometry(.065,.065,.07),skinMat);h.position.z=-.18;a.add(h);a.position.set(s?-.06:.05,-.05,s?-.05:.12);a.rotation.set(s?.4:.2,s?.5:-.2,0);handG.add(a);}}vmG.add(handG);
/* 손에 든 총 = 설계 페이지 3D 조립(gun3d.js). 몸통 좌표 그대로(+x 총구), 손잡이 위치는 설계 grip() 자리 */
const GRIP4={pistol:[.07,.075],smg:[.16,.065],rifle:[.3,.03],lmg:[.3,0]};
const heatSt=h=>h>=.7?2:h>=.3?1:0;
function gunVM(w){const hs=heatSt(w.heat/w.cap),R=GUN3D.buildGun(w.vm,w.t,[0,.5,.8][hs]),root=new THREE.Group(),g=new THREE.Group();root.add(g);const me=new THREE.Mesh(R.geo,VXB.mtl);g.add(me);
  const S=R.S;w.grip={r:GRIP4[w.body]||GRIP4.rifle,l:w.body==='pistol'?'cup':[S.mx+S.blen*.3,S.my-.035]};
  return {root,g,g4:1,hs,pr:{t:w.t,cells:[],c:R.c},spins:[],bobs:[],glows:[],orbs:[],meshes:[me],t:w.t,len:Math.max(S.wlen,R.size.x*.85),tip:R.tip.clone()};}
let sparkle=[];
function equip(i){const w=G.weapons[i];if(!w)return;G.cur=i;if(VM){VX.free(VM);VM=null;}for(const s of sparkle)vmG.remove(s);sparkle=[];
  const g4=w.kind==='gun'&&w.vm&&window.GUN3D;VM=g4?gunVM(w):VX.weapon(w.id,w.t,w.mats);const pr=VM.pr,len=g4?VM.len:VX.WMOD[w.id][1],att=g4?{tip:VM.tip}:VX.attach(VM,w);
  if(w.kind==='magic'){VM.root.rotation.set(-1.25,0,.1);const s=.62/len;VM.root.scale.setScalar(s);VM.root.position.set(.02,-.12,-.08);w.tip=att.tip;}
  else{VM.root.rotation.set(0,Math.PI/2,0);const s=Math.min(1,.5/len)*(w.id==='pistol'?.85:1);VM.root.scale.setScalar(s);VM.root.position.set(0,-.005,w.id==='pistol'?-.1:len*s*.22);w.tip=att.tip;}
  vmG.add(VM.root);if(w.perfect){for(let k=0;k<8;k++){const sp=W.glow(new V3(),'#ffe08a',.025,vmG);sp.userData.ph=k/8;sparkle.push(sp);}}
  handMat.color.setHex(SLEEVE[heroTier()]);pl.reload=0;pl.spin=0;UI().refreshSlots();}
const muzzleWorld=()=>{if(!VM)return cam.position.clone();const w=G.weapons[G.cur],p=w.tip.clone();VM.root.updateMatrixWorld(true);VM.g.localToWorld(p);
  // 무기 장면 좌표 → 월드: 카메라 기준으로 옮김
  return cam.localToWorld(p.applyMatrix4(new THREE.Matrix4().copy(vmCam.matrixWorldInverse)));};
/* ---------- 효과음 ---------- */
let AC=null;function audio(){if(AC){if(AC.state==='suspended')AC.resume();return;}try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}
function nz(dur,f,v,q,type){if(!AC)return;const n=Math.floor(AC.sampleRate*dur),b=AC.createBuffer(1,n,AC.sampleRate),dd=b.getChannelData(0);for(let i=0;i<n;i++)dd[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6);const s=AC.createBufferSource();s.buffer=b;const fl=AC.createBiquadFilter();fl.type=type||'lowpass';fl.frequency.value=f;fl.Q.value=q||.7;const g=AC.createGain();g.gain.value=v;s.connect(fl);fl.connect(g);g.connect(AC.destination);s.start();}
function tn(f,dur,v,type){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+dur);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur);}
const SND={shot:()=>{nz(.05,3000,.3,1.3,'bandpass');nz(.2,900,.35);tn(90,.1,.2);},mag:()=>{tn(880,.12,.08,'triangle');tn(1320,.1,.05,'triangle');},hit:c=>tn(c?1500:1000,.05,.08),boom:()=>{nz(.6,400,.6);tn(55,.4,.4);},
 kill:()=>tn(660,.06,.06,'square'),hurt:()=>nz(.15,600,.3),place:()=>{tn(330,.06,.06,'square');tn(495,.08,.05,'square');},no:()=>tn(110,.12,.06,'sawtooth'),lvl:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tn(f,.15,.07,'square'),i*70)),
 zap:()=>{nz(.12,5000,.2,4,'highpass');tn(1200,.08,.05,'sawtooth');},reload:()=>{tn(400,.04,.05,'square');setTimeout(()=>tn(600,.04,.05,'square'),120);}};
/* ---------- 효과: 숫자 · 흔들림 · 빛 ---------- */
const shake={t:0,a:0};function doShake(a,t){if(!G.opts.shake)return;shake.a=Math.max(shake.a,a);shake.t=Math.max(shake.t,t);}
function hitstop(ms){if(G.hsCool>0)return;G.hitstop=ms/1000;G.hsCool=.5;}
const FLASH=[];function flashAt(p,col,s,life){const sp=W.glow(p,col,s);FLASH.push({sp,t:0,life:life||.15,s});}
const BEAMS=[],beamM=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
const beamG=new THREE.BoxGeometry(1,1,1);
function beam(a,b,col,w,life){const m=new THREE.Mesh(beamG,beamM(col)),L=a.distanceTo(b);m.scale.set(w,w,L);m.position.copy(a).lerp(b,.5);m.lookAt(b);S.add(m);BEAMS.push({m,t:0,life:life||.06});}
// 궤적은 굵기가 줄며, 섬광은 커지며 흐려지다 지움
function updFx(dt){updDying(dt);for(let i=BEAMS.length;i--;){const b=BEAMS[i];b.t+=dt;const k=b.t/b.life;if(k>=1){S.remove(b.m);b.m.material.dispose();BEAMS.splice(i,1);continue;}b.m.material.opacity=.9*(1-k);}
  for(let i=FLASH.length;i--;){const f=FLASH[i];f.t+=dt;const k=f.t/f.life;if(k>=1){f.sp.parent&&f.sp.parent.remove(f.sp);f.sp.material.dispose();FLASH.splice(i,1);continue;}f.sp.material.opacity=1-k;f.sp.scale.setScalar(f.s*(1+k*.5));}}
function bolt(a,b,col,seg){const pts=[a.clone()];const n=seg||6;for(let i=1;i<n;i++){const p=a.clone().lerp(b,i/n);p.x+=rnd(-.35,.35);p.y+=rnd(-.35,.35);p.z+=rnd(-.35,.35);pts.push(p);}pts.push(b.clone());for(let i=1;i<pts.length;i++)beam(pts[i-1],pts[i],col,.05,.12);}
function burst(p,cols,n,spd,s,life,g){for(let i=0;i<n;i++){const c=new THREE.Color(cols[(Math.random()*cols.length)|0]);W.debris(p,new V3(rnd(-1,1),rnd(-.3,1),rnd(-1,1)).normalize().multiplyScalar(spd*rnd(.4,1)),s*rnd(.6,1.2),[c.r,c.g,c.b],life*rnd(.6,1),g==null?6:g);}}
const ECOL={fire:['#ffffff','#ffe070','#ff7a30','#c02a10','#3a2a24'],ice:['#ffffff','#d8f4ff','#8fd8ff','#3a8ad0'],light:['#ffffff','#e8d0ff','#c890ff','#7a40e0'],rail:['#ffffff','#c0fff4','#40f0d0','#10a090'],
 arcane:['#ffffff','#e4ccff','#a868ff'],life:['#ffffff','#d0fcd4','#6ae07c'],holy:['#fff0c8','#ffc860'],exp:['#ffffff','#ffe070','#ff9a40','#a03a18','#3a2a24']};
/* ---------- 적 ---------- */
const EN=[],LADDERS=[],PICK=[];
/* 성 밖 추격 · 엄폐 수치: 인지 10m 안·벽에 안 가려지면 돌격(1.2초 동안 6.4 — 플레이어 달리기 5.8보다 빠름) 뒤 4.3으로 추격(걷기 3.8보다 빠름), 동시에 최대 3마리 */
const AG={see:10,lose:16,max:3,charge:6.4,chargeT:1.2,chase:4.3,cover:.5,wallX:2,windT:.45};
const rushMat=new THREE.MeshBasicMaterial({color:0xff2a1a});
function seeP(e){const o=new V3(e.p.x,e.y+1.4,e.p.z),t=new V3(TP.p.x,TP.p.y+1.2,TP.p.z),v=t.clone().sub(o),L=v.length();if(L<.5)return true;v.divideScalar(L);const h=W.rayGrid(o,v,L);return !(h&&h.t<L-.5);}
function blockedAt(x,z){const [cx,,cz]=W.toCell(new V3(x,0,z));if(!W.inC(cx,0,cz))return false;for(const y of [0,1]){const i=W.ci(cx,y,cz);if(W.CMAT[i]&&!(W.CFL[i]&FL.trap))return true;}return false;}
const navSpd=e=>e.def.spd*(e.frozen>0||e.rootT>0?0:e.chill>0?.7:1)*(e.slowT>0?1-(e.slowK||.35):1)*(e.trapT>0?.6:1);
function spawnEnemy(type,dir,elite){const def=D.EN[type],w=G.wave,boss=def.boss,t=boss===1?4:boss===2?5:tierOfWave(w);
  const [dx,dz]=W.ROADS[dir%W.ROADS.length],s=37+rnd(0,2),o=W.roadOff(s)+rnd(-1.4,1.4),p=new V3(dx*s-dz*o,0,dz*s+dx*o);
  const mdl=def.model?VX.char(def.model,t):VX.prop(type,t);S.add(mdl.root);
  const hpm=D.hpMul(w)*(elite?3:1)*(window.COOP&&COOP.on&&!COOP.cli?1+.5*COOP.rem.length:1)/* 같이 하기: 한 명 늘 때마다 체력 +50% */,sc=boss?1.25:type==='dwarf'?1:1;mdl.root.scale.setScalar(sc*(elite?1.12:1));
  const e={type,def,mdl,p,yaw:Math.atan2(-p.x,-p.z),hp:def.hp*hpm,max:def.hp*hpm,elite,boss,t,st:'walk',ph:rnd(0,6),atk:rnd(0,1),fl:0,burn:0,burnD:0,chill:0,frozen:0,wet:0,slowT:0,trapT:0,y:0,climb:null,cd:rnd(1,3),abil:rnd(3,6),phase2:false,sc,dead:false,kb:new V3(),spawnT:.45};
  if(def.tunnel){e.st='tunnel';e.target=pickTunnelTarget();}
  if(elite){e.aura=W.glow(new V3(),'#ffc040',1.4,mdl.root);e.aura.position.y=2.1;}
  if(boss)UI().bossBar(e,true);EN.push(e);G.meta.codex.en[type]=1;return e;}
function pickTunnelTarget(){const C=[];for(let z=0;z<NZ;z+=1)for(let x=0;x<NX;x+=1){const i=W.ci(x,0,z),m=W.CMAT[i];if(m&&W.CMATS[m]!=='core'){const d=Math.hypot(x-28,z-28);if(d<12)C.push([x,z]);}}return C.length?C[(Math.random()*C.length)|0]:null;}
const enBox=e=>{const h=e.type==='catapult'?2.2:e.type==='tower'?6.4:e.type==='dwarf'?1.3:1.85,w=e.type==='catapult'?1.1:e.type==='tower'?1:.32;return {h:h*e.sc,w:w*e.sc};};
function wardNear(e){for(const o of EN)if(!o.dead&&o.type==='mage'&&o!==e&&o.p.distanceTo(e.p)<4)return true;return false;}
/* 피해: 정면 −50% (기사) · 결계 −50% (마법) · 원소 연계 · 치명타 · 숫자 */
function dmgEnemy(e,amt,o){if(e.dead||e.st==='tunnel')return 0;if(e.guard&&G.phase!=='raid'){if(!(e.gTip>G.time)){e.gTip=G.time+1;UI().num(e.p.clone().setY(e.y+2.2),'무적','ice');}return 0;}/* 경비: 준비 시간엔 무적 */o=o||{};let a=amt;const ty=o.type||'phys';
  if(e.markU>G.time)a*=1.1;// 레이저 표식: 받는 피해 +10%
  if(e.def.front&&o.dir&&!o.ignFront){const f=new V3(Math.sin(e.yaw),0,Math.cos(e.yaw)),d=o.dir.clone().setY(0).normalize();if(f.dot(d)<-.5)a*=e.def.front;}
  if(['magic','fire','ice','light'].includes(ty)&&(e.type==='mage'||wardNear(e)))a*=.5;
  if(ty==='fire'){if(e.frozen>0||e.chill>0){steam(e);}e.burn=3;e.burnD=Math.max(e.burnD,amt*.15);}
  if(ty==='ice'){e.chill=2+.5*card('frost');}
  if(ty==='light'&&e.wet>0&&!o.chained){for(const n of EN)if(n!==e&&!n.dead&&n.wet>0&&n.p.distanceTo(e.p)<6){bolt(e.p.clone().setY(1.2),n.p.clone().setY(1.2),'#c890ff',4);dmgEnemy(n,amt*.6*(1+.25*card('combo')),{type:'light',chained:1});}}
  e.hp-=a;e.fl=.07;e.hk=Math.min(1,Math.max(e.hk||0,.5+a/e.max*4));e.hd=o.dir?o.dir.clone().setY(0).normalize():(e.hd||new V3(0,0,1));if(!e.def.noKB&&o.kb){e.kb.addScaledVector(o.kb,1/(e.boss?4:1));}
  if(G.opts.nums)UI().num(e.p.clone().setY(e.y+enBox(e).h+.2),Math.round(a),o.crit?'cr':ty==='phys'||ty==='exp'?'':ty);
  if(e.boss&&!e.phase2&&e.hp<e.max*.5){e.phase2=true;hitstop(120);UI().banner(e.def.n+' — 분노','#ff5470');}
  if(window.COOP&&COOP.cli){COOP.hit(e,a);return a;}if(e.hp<=0)kill(e,o.dir||new V3(0,0,1));return a;}
function steam(e){e.frozen=0;e.chill=0;const c=e.p.clone().setY(1);burst(c,['#ffffff','#e0f0ff','#b0c8d8'],26,5,.12,.8,-1);flashAt(c,'#e0f4ff',3,.25);
  for(const n of EN)if(!n.dead&&n.p.distanceTo(e.p)<3){n.wet=3;if(n!==e)dmgEnemy(n,60*(1+.25*card('combo')),{type:'magic'});}e.wet=3;}
function kill(e,d){if(e.dead)return;e.dead=true;G.stats.kills++;
  {const dd=d.clone().setY(0);if(dd.lengthSq()<1e-4)dd.set(0,0,1);dd.normalize();const r=e.mdl.root;DYING.push({e,d:dd,t:0,dur:e.boss?.5:.22,q0:r.quaternion.clone(),y0:r.position.y});}if(e.boss){UI().bossBar(e,false);G.stats.bossKills++;hitstop(120);}
  const xpg=(e.def.cost||1)+(e.elite?10:0)+(e.boss?50:0);gainXP(xpg);G.ultG=Math.min(1,G.ultG+(e.elite||e.boss?.1:.02));SND.kill();
  if(e.elite||e.boss)hitstop(e.boss?120:50);else hitstop(25);if(G.opts.shake)doShake(.04,.08);
  const pc=.35+.05*card('magnet');if(Math.random()<pc||e.elite)dropMat(e.p,e.elite?3:1);
  if(e.elite||e.boss)PICK.push(mkChest(e.p,e.boss?5:Math.random()<.08?4:2));}
const DYING=[];
function shatter(e,d){const pr=e.mdl.pr,cl=pr.cells,n=Math.min(e.boss?40:20,cl.length/6|0);e.mdl.root.updateMatrixWorld(true);const v=new V3();
  for(let i=0;i<n;i++){const k=((Math.random()*cl.length/6)|0)*6;v.set(cl[k],cl[k+1],cl[k+2]).applyMatrix4(e.mdl.g.matrixWorld);W.debris(v,new V3(d.x*2.5+rnd(-1.6,1.6),rnd(1.2,3.6),d.z*2.5+rnd(-1.6,1.6)),Math.max(.05,pr.c*1.6)*e.sc,[cl[k+3],cl[k+4],cl[k+5]]);}
  if(pr.key.startsWith('c:rift'))burst(e.mdl.root.position.clone().setY(e.y+.9*e.sc),['#38a59e','#276769','#7e4cc4'],e.boss?24:10,3,.06,.6);VX.free(e.mdl);}
function updDying(dt){const Qt=new THREE.Quaternion();for(let i=DYING.length;i--;){const q=DYING[i];q.t+=dt;const u=Math.min(1,q.t/q.dur),r=q.e.mdl.root;
  Qt.setFromAxisAngle(new V3(q.d.z,0,-q.d.x),u*u*1.35);r.quaternion.copy(q.q0).premultiply(Qt);r.position.y=q.y0-u*.25;if(u>=1){shatter(q.e,q.d);DYING.splice(i,1);}}}
function gainXP(x){G.xp+=x*(1+.1*card('sense'));while(G.xp>=xpNeed()){G.xp-=xpNeed();G.lv++;UI().queueLevel();if(heroTier()!==UI().lastTier){handMat.color.setHex(SLEEVE[heroTier()]);}}}
/* 재료 드랍: 공용 65% · 트리 35% (성향) — 레이드 끝에 코어로 빨려 들어감 */
function pickMatType(){const r=Math.random();if(r<.62)return r<.28?'wood':r<.5?'stone':'iron';const g=leanCount('gun'),m=leanCount('magic'),hi=Math.random()<.12+Math.min(.13,D.waveP(G.wave)*.01);
  if(Math.random()<(g+5)/(g+m+10))return hi?(Math.random()<.5?'titan':'tung'):(Math.random()<.55?'steel':'copper');return hi?'starw':(Math.random()<.34?'mana':Math.random()<.5?'rune':'oak');}
const pickG=new THREE.BoxGeometry(.16,.16,.16);
function dropMat(p,n){for(let i=0;i<n;i++){const m=pickMatType(),c=new THREE.Color(D.MAT[m].p[2]),mesh=new THREE.Mesh(pickG,new THREE.MeshBasicMaterial({color:c}));mesh.position.copy(p).add(new V3(rnd(-.4,.4),.3,rnd(-.4,.4)));S.add(mesh);PICK.push({kind:'mat',m,mesh,amt:1+(Math.random()<.3?1:0),t:0});}}
function mkChest(p,t){const mdl=VX.prop('chest',t);mdl.root.position.copy(p).setY(0);S.add(mdl.root);return {kind:'chest',t,mdl,mesh:mdl.root,amt:t};}
/* ---------- 보급 상자: 준비 시간마다 성 밖에 다시 생김. 멀수록 좋은 보상 · 센 경비 · 여는 데 오래 걸림 (하이리스크 하이리턴) ---------- */
const NESTS=[],NT=[{n:'나무 보급 상자',t:2,r:[18,23],guards:1,need:2,col:'#d8a868',cnt:2},{n:'철 보급 상자',t:4,r:[25,30],guards:2,need:3,col:'#8fd8ff',cnt:1},{n:'황금 보급 상자',t:5,r:[31,36],guards:3,need:4,col:'#ffd23a',cnt:1}];
let chan=null;
function spawnNests(){for(let k=0;k<3;k++){const have=NESTS.filter(n=>!n.done&&n.k===k).length;for(let i=have;i<NT[k].cnt;i++)mkNest(k);}}
function mkNest(k){const T=NT[k];let x=0,z=T.r[0];for(let tries=0;tries<30;tries++){const a=Math.random()*Math.PI*2,r=rnd(T.r[0],T.r[1]);x=Math.sin(a)*r;z=Math.cos(a)*r;if(!NESTS.some(n=>!n.done&&Math.hypot(n.x-x,n.z-z)<9)&&!blockedAt(x,z))break;}
  const mdl=VX.prop('chest',T.t);mdl.root.position.set(x,0,z);mdl.root.rotation.y=Math.atan2(-x,-z);mdl.root.scale.setScalar(1.3+k*.3);S.add(mdl.root);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.16,.4,12,6,1,true),new THREE.MeshBasicMaterial({color:T.col,transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}));beam.position.set(x,6,z);S.add(beam);
  const n={k,x,z,mdl,beam,done:false,guards:[]};
  const pool=(G.plan&&G.plan.list.length?G.plan.list.map(q=>q.type):['adv']).filter(t=>{const d=D.EN[t];return !d.boss&&!d.siege&&!d.tunnel&&!d.range&&!d.back;});
  for(let i=0;i<T.guards;i++){const t=pool.length?pool[(Math.random()*pool.length)|0]:'adv',e=spawnEnemy(t,0,k===2&&i===0),a=i/T.guards*Math.PI*2;e.p.set(x+Math.cos(a)*1.9,0,z+Math.sin(a)*1.9);e.hp*=1+k*.4;e.max=e.hp;e.guard={x:e.p.x,z:e.p.z,n};e.yaw=Math.random()*6.28;e.spawnT=0;n.guards.push(e);}
  NESTS.push(n);}
function nestNear(){if(pl.p.y>1||pl.down>0)return null;for(const n of NESTS)if(!n.done&&Math.hypot(pl.p.x-n.x,pl.p.z-n.z)<3.3)return n;return null;}
function useNest(){const n=nestNear();if(!n)return false;if(G.phase!=='raid'){UI().toast('준비 시간엔 못 열어요 — 레이드 중에만 열 수 있어요');SND.no();return true;}if(chan)return true;chan={n,t:0,need:NT[n.k].need};
  for(const e of n.guards)if(!e.dead&&e.guard&&!e.aggro&&Math.hypot(e.p.x-pl.p.x,e.p.z-pl.p.z)<16){e.aggro=true;e.windT=AG.windT;e.chargeT=AG.chargeT;}
  UI().toast(NT[n.k].n+' 여는 중 — 맞거나 멀어지면 처음부터');SND.mag();return true;}
function openNest(n){n.done=true;VX.free(n.mdl);S.remove(n.beam);const T=NT[n.k],got={},add=(m,a)=>{if(a>0)got[m]=(got[m]||0)+a;},ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),gun=leanCount('gun')>=leanCount('magic');
  if(n.k===0){add('wood',ri(3,5));add('stone',ri(2,4));add('iron',ri(2,3));}
  else if(n.k===1){add('iron',ri(3,5));if(gun){add('steel',ri(3,5));add('copper',ri(2,3));add(Math.random()<.5?'titan':'tung',ri(1,2));}else{add('mana',ri(3,5));add('rune',ri(2,4));add('oak',ri(2,4));add('starw',ri(1,2));}}
  else{if(G.hyb)add('alloy',ri(2,4));const ex=G.hyb?0:2;if(gun){add('titan',ri(2,3)+ex);add('tung',ri(2,3)+ex);add('du',ri(1,2));}else{add('starw',ri(3,4)+ex*2);add('rune',ri(2,3));add(Math.random()<.5?'star':'wtree',ri(1,2));}add(D.SPECIALS[(Math.random()*D.SPECIALS.length)|0],1);if(Math.random()<.35)PICK.push(mkChest(new V3(n.x,0,n.z+1.5),4));}
  for(const m in got){G.inv[m]=(G.inv[m]||0)+got[m];G.meta.codex.mat[m]=1;}
  {const ch=n.k===1?.3:n.k===2?.5:0;if(Math.random()<ch){const br=gun?'gun':'magic',lv=n.k===1?[3]:[4,5],pool=[];for(const l of lv)pool.push(...((D.DEF_DROP[br]||{})[l]||[]));if(n.k===2&&G.hyb)pool.push(...D.DEF_DROP.hybrid[5]);const nw=pool.filter(id=>!G.bpBlank.has(id+'@1'));if(nw.length){const id=nw[(Math.random()*nw.length)|0];G.bpBlank.add(id+'@1');setTimeout(()=>UI().toast('방어시설 도면 획득: '+D.BPI[id].n+' — 작업대에서 만들어요'),1200);}}}
  for(const e of n.guards)if(!e.dead)e.guard=null;// 경비는 남아서 성을 치러 감
  const c=new V3(n.x,1,n.z);burst(c,[T.col,'#ffffff','#ffe8a0'],n.k===2?60:30,7,.12,1.1);flashAt(c,T.col,3,.3);SND.kill();
  UI().banner(T.n+' 획득!',T.col);UI().toast(Object.entries(got).map(([m,a])=>D.MAT[m].n+' +'+a).join(' · '));}
function updNests(dt){for(const n of NESTS)if(!n.done)n.beam.material.opacity=.22+.12*Math.sin(G.time*3+n.k);
  if(chan){const n=chan.n;if(n.done||pl.down>0||Math.hypot(pl.p.x-n.x,pl.p.z-n.z)>3.9){chan=null;UI().toast('상자 열기 취소 — 너무 멀어졌어요');}else{chan.t+=dt;if(chan.t>=chan.need){chan=null;openNest(n);}}}}
function clearNests(){for(const n of NESTS)if(!n.done){VX.free(n.mdl);S.remove(n.beam);}NESTS.length=0;chan=null;}
/* ---------- 적 행동 ---------- */
// 때릴 칸: 적 가슴 높이(맞는 부위)에서 가까운 칸부터. 기둥이 비었으면(1칸 틈) 옆 벽 기둥을 때려 틈을 넓힘
const HIT_Y=[2,3,1,0];
function ensureCell(x,z){for(const [a,b] of [[x,z],[x+1,z],[x-1,z],[x,z+1],[x,z-1]])for(const y of HIT_Y){if(!W.inC(a,y,b))continue;const i=W.ci(a,y,b);if(W.CMAT[i]&&W.CMATS[W.CMAT[i]]!=='core')return [a,y,b];}return null;}
function hitStruct(x,y,z,dmg,type,att){const i=W.ci(x,y,z),m=W.CMATS[W.CMAT[i]];if(!m)return;const sid=W.CSID[i];
  const ri={phys:0,fire:1,exp:2,magic:1}[type]||0;let res=D.MAT[m]?D.MAT[m].res[ri]:1;if(W.CFL[i]&FL.feStone&&ri===0)res-=.1;if(W.CFL[i]&FL.magma&&ri===1)res=0;
  let d=dmg*res;if(W.CFL[i]&FL.guard)d*=.9;d*=barrierMul(x,z);
  if(att){if(W.CFL[i]&FL.thorn)dmgEnemy(att,5,{type:'phys'});if((W.CFL[i]&FL.magma)||m==='lava'){att.burn=3;att.burnD=Math.max(att.burnD,3);}}
  if(sid&&TUR.has(sid)){hurtTurret(TUR.get(sid),d);return;}
  const r=W.hurtCell(x,y,z,d);if(r===2&&m==='bomb')explode(W.cellCenter(x,y,z),2.4,40,{struct:true,player:true,enemies:true});}
function meleeTarget(e){// 플레이어가 가까우면 플레이어
  const dy=Math.abs(TP.p.y-e.y);if(TP.down<=0&&dy<1.4&&Math.hypot(TP.p.x-e.p.x,TP.p.z-e.p.z)<1.25)return 'pl';
  for(const g of SUMMONS)if(!g.dead&&g.p.distanceTo(e.p)<1.2)return g;return null;}
/* 협동: TP = 이 적이 노리는 플레이어 (혼자면 늘 pl) */
let TP=null;const hurtTP=(d,src)=>TP===pl?hurtPlayer(d,src):COOP.hurt(TP,d,src);
function thinkE(e,dt){TP=window.COOP&&COOP.on?COOP.tgt(e):pl;const def=e.def;let mv=false,want=null;e.cd-=dt;e.abil-=dt;
  if(e.burn>0){e.burn-=dt;e.hp-=e.burnD*dt;if(Math.random()<dt*8)W.debris(e.p.clone().setY(e.y+rnd(.3,1.6)),new V3(rnd(-.3,.3),rnd(1,2),rnd(-.3,.3)),.06,[1,.5,.15],.5,-2);if(e.hp<=0){kill(e,new V3());return;}}
  e.chill-=dt;e.frozen-=dt;e.wet-=dt;e.slowT-=dt;e.trapT-=dt;if(e.rootT>0)e.rootT-=dt;if(e.slowT<=0)e.slowK=0;
  if(e.frozen>0){animE(e,false,dt);return;}
  if(e.kb.lengthSq()>.001){e.p.addScaledVector(e.kb,dt);e.kb.multiplyScalar(Math.max(0,1-dt*6));}
  // 함정 칸
  if(e.y<.1){const [cx,,cz]=W.toCell(e.p);if(W.inC(cx,0,cz)&&(W.CFL[W.ci(cx,0,cz)]&FL.trap)){const tk=W.CDIR[W.ci(cx,0,cz)];// 0 가시 · 1 철조망 · 2 가시덩굴 · 3 클레이모어
    if(tk===3){const c=W.cellCenter(cx,0,cz);W.setCell(cx,0,cz,null);explode(c.clone().setY(.4),2.6,110,{enemies:true});flashAt(c.clone().setY(.6),'#ffb050',2.4,.18);SND.boom();if(e.dead)return;}
    else{e.hp-=(tk===1?8:tk===2?6:20)*dt;e.trapT=.3;if(tk===1){e.slowT=Math.max(e.slowT||0,.5);e.slowK=Math.max(e.slowK||0,.45);}if(tk===2&&!(e.vineCD>G.time)){e.vineCD=G.time+4;e.rootT=Math.max(e.rootT||0,1.2);burst(e.p.clone().setY(.3),['#466333','#6ae07c'],8,2,.08,.6);}if(e.hp<=0){kill(e,new V3());return;}}}}
  if(def.heal){e.healT=(e.healT||0)-dt;if(e.healT<=0){e.healT=.5;for(const o of EN)if(!o.dead&&o!==e&&o.p.distanceTo(e.p)<def.healR&&o.hp<o.max){o.hp=Math.min(o.max,o.hp+def.heal*.5);if(Math.random()<.5)W.debris(o.p.clone().setY(1.6),new V3(0,1.2,0),.07,[.6,1,.6],.6,-1);}}}
  if(e.st==='tunnel'){// 땅굴: 안 보이고 못 맞힘, 흙이 솟음
    e.mdl.root.visible=false;const tg=e.target;if(!tg){e.st='walk';e.mdl.root.visible=true;return;}const tp=W.cellCenter(tg[0],0,tg[1]);tp.y=0;const d=tp.clone().sub(e.p);d.y=0;const L=d.length();
    if(L<1.1){e.st='walk';e.mdl.root.visible=true;burst(e.p.clone().setY(.1),['#655038','#55422f','#463627'],16,3,.1,1);SND.boom();return;}
    e.p.addScaledVector(d.normalize(),def.spd*1.3*dt);if(Math.random()<dt*10)W.debris(e.p.clone().setY(.05),new V3(rnd(-.6,.6),rnd(1,2.2),rnd(-.6,.6)),.07,W.litUp(W.ALB[W.MI.dirt][1]),.6);return;}
  if(e.st==='climb'){const c=e.climb;c.t+=dt;// 사다리·공성탑 오르기 → 위에서 넘어가 안쪽으로 뛰어내림
    if(c.ph===0){e.y=Math.min(c.top,e.y+1.3*dt);if(e.y>=c.top){c.ph=1;c.t=0;}}else if(c.ph===1){e.p.addScaledVector(c.dir,1.2*dt);const tg=meleeTarget(e);if(tg==='pl'&&e.cd<=0){e.cd=def.rate;hurtTP(def.dmg,e.p);}if(c.t>1.4){c.ph=2;e.vy=1;}}
    else{e.vy-=14*dt;e.y+=e.vy*dt;e.p.addScaledVector(c.dir,1*dt);if(e.y<=0){e.y=0;e.st='walk';e.climb=null;}}
    animE(e,true,dt);return;}
  // 원거리: 궁수 · 마법사 · 투석기 · 용사 마법사
  if(def.range){const tgt=rangedTarget(e);if(tgt){const d=tgt.p.distanceTo(e.p);if(d<def.range){if(!tgt.pl)e.stT=(e.stT||0)+dt;e.yaw=Math.atan2(tgt.p.x-e.p.x,tgt.p.z-e.p.z);if(e.cd<=0){e.cd=def.rate*(e.elite?.8:1);shootE(e,tgt);}animE(e,false,dt);return;}}}
  if(e.type==='tower'&&e.deployed){animE(e,false,dt);return;}
  // 보스 기술
  if(e.boss)bossAbil(e,dt);
  if(!def.range&&!def.siege&&e.y<.1){const pd=Math.hypot(TP.p.x-e.p.x,TP.p.z-e.p.z),out=TP.out&&TP.down<=0&&G.phase==='raid';
    if(e.aggro&&(!out||pd>AG.lose))e.aggro=false;
    if(!e.aggro&&out&&pd<AG.see&&EN.reduce((n,o)=>n+(o.aggro&&!o.dead?1:0),0)<AG.max&&seeP(e)){e.aggro=true;e.windT=AG.windT;e.chargeT=AG.chargeT;UI().num(e.p.clone().setY(e.y+enBox(e).h+.4),'!','rush');tn(150,.28,.16,'sawtooth');tn(95,.4,.12,'square');}
    if(e.aggro){const dx=TP.p.x-e.p.x,dz=TP.p.z-e.p.z,d=Math.hypot(dx,dz);e.yaw=Math.atan2(dx,dz);
      if(e.windT>0)e.windT-=dt;else{e.chargeT-=dt;if(e.chargeT>0){e.ph+=dt*9;if(Math.random()<dt*40){W.debris(new V3(e.p.x+rnd(-.2,.2),.06,e.p.z+rnd(-.2,.2)),new V3(rnd(-.9,.9)-dx/d*1.5,rnd(.6,1.6),rnd(-.9,.9)-dz/d*1.5),.09,[.6,.5,.38],.5);if(Math.random()<.45)W.debris(new V3(e.p.x,e.y+rnd(.6,1.5),e.p.z),new V3(-dx/d*2,rnd(.1,.5),-dz/d*2),.05,[1,.25,.1],.3,-1,1);}}}
      if(e.windT<=0&&d>1.05){const sp=(e.chargeT>0?AG.charge:AG.chase)*(navSpd(e)/def.spd),nx=e.p.x+dx/d*sp*dt,nz=e.p.z+dz/d*sp*dt;if(blockedAt(nx,nz))e.aggro=false;else{e.p.x=nx;e.p.z=nz;mv=true;}}
      if(e.aggro){if(meleeTarget(e)==='pl'&&e.cd<=0){e.cd=def.rate*(e.elite?.8:1);e.swing=.35;hurtTP(def.dmg*(e.elite?1.5:1),e.p);}
        for(const o of EN)if(o!==e&&!o.dead&&o.st!=='tunnel'&&Math.abs(o.y-e.y)<.5){const ox=e.p.x-o.p.x,oz=e.p.z-o.p.z,od=Math.hypot(ox,oz);if(od<.45&&od>0){e.p.x+=ox/od*(.45-od)*.5;e.p.z+=oz/od*(.45-od)*.5;}}
        animE(e,mv,dt);return;}}}
  if(e.guard){const gx=e.guard.x-e.p.x,gz=e.guard.z-e.p.z,gd=Math.hypot(gx,gz);if(gd>.6){const sp=navSpd(e);e.p.x+=gx/gd*sp*dt;e.p.z+=gz/gd*sp*dt;e.yaw=Math.atan2(gx,gz);animE(e,true,dt);}else animE(e,false,dt);return;}// 경비: 자리로 돌아가 대기
  const tg=meleeTarget(e);if(tg){want=tg;}
  const st=W.navStep(e.p);
  if(!want&&st.core&&Math.hypot(e.p.x,e.p.z)<2.6)want='core';
  if(!want&&st.block){const [bx,bz]=st.block;// 사다리 있으면 오르고, 없으면 부숨
    const ld=LADDERS.find(l=>!l.dead&&Math.abs(l.x-bx)<=1&&Math.abs(l.z-bz)<=1);
    if(ld&&!def.siege&&!e.boss){e.st='climb';e.climb={ph:0,t:0,top:ld.top*CS,dir:st.dir.clone()};return;}
    if(def.jump&&e.cd<=0){const top=W.colTop(bx,bz);e.st='climb';e.climb={ph:0,t:0,top:top*CS,dir:st.dir.clone()};e.y=0;return;}
    if(def.ladder&&!e.placed&&W.colTop(bx,bz)>=2){e.placed=1;placeLadder(bx,bz,st.dir,e);}
    if(e.type==='tower'){e.deployed=1;const top=W.colTop(bx,bz);LADDERS.push({x:bx,z:bz,top:top+1,hp:e.hp,tower:e,dead:false});UI().banner('공성탑이 성벽에 붙었어요','#ffc040');return;}
    want={block:[bx,bz]};}
  e.engaged=!!want;if(want){e.yaw=Math.atan2((want==='pl'?TP.p.x:want==='core'?0:want.p?want.p.x:W.cellCenter(want.block[0],0,want.block[1]).x)-e.p.x,(want==='pl'?TP.p.z:want==='core'?0:want.p?want.p.z:W.cellCenter(want.block[0],0,want.block[1]).z)-e.p.z);
    if(e.cd<=0){e.cd=def.rate*(e.elite?.8:1);e.swing=.35;const dm=def.dmg*(e.elite?1.5:1);
      if(want==='pl')hurtTP(dm,e.p);else if(want==='core'){G.core.hp-=dm;UI().coreHit();}else if(want.p){want.hp-=dm;}else{const c=ensureCell(want.block[0],want.block[1]);if(c)hitStruct(c[0],c[1],c[2],dm*(def.wallX||1),'phys',e);}}}
  else{let sp=navSpd(e)*(e.boss&&e.phase2?1.25:1);if(def.back){const ahead=EN.some(o=>!o.dead&&o!==e&&!o.def.back&&Math.hypot(o.p.x,o.p.z)<Math.hypot(e.p.x,e.p.z)-3);if(!ahead)sp*=.4;}
    if(def.siege&&e.type==='catapult'&&(e.stT||0)<=STRUCT_T*3){const r=Math.hypot(e.p.x,e.p.z);if(r<34){e.stT=(e.stT||0)+dt;animE(e,false,dt);return;}}
    e.p.addScaledVector(st.dir,sp*dt);e.yaw+=Math.atan2(Math.sin(Math.atan2(st.dir.x,st.dir.z)-e.yaw),Math.cos(Math.atan2(st.dir.x,st.dir.z)-e.yaw))*Math.min(1,dt*8);mv=true;}
  for(const o of EN)if(o!==e&&!o.dead&&o.st!=='tunnel'&&Math.abs(o.y-e.y)<.5){const dx=e.p.x-o.p.x,dz=e.p.z-o.p.z,d=Math.hypot(dx,dz),r=(e.def.siege||o.def.siege)?1.2:.45;if(d<r&&d>0){e.p.x+=dx/d*(r-d)*.5;e.p.z+=dz/d*(r-d)*.5;}}
  animE(e,mv,dt);}
function animE(e,mv,dt){const r=e.mdl.root;e.ph+=dt*(mv?navSpd(e)*4.2:0);const s=Math.sin(e.ph);
  r.position.set(e.p.x,e.y+(mv&&!e.def.siege?Math.abs(s)*.06:0),e.p.z);r.rotation.set(e.swing>0?-Math.sin((e.swing/.35)*Math.PI)*.35:0,e.yaw,mv&&!e.def.siege?s*.06:0);if(e.swing>0)e.swing-=dt;
  const rw=e.windT>0&&((e.windT*14)|0)%2===0,fl=e.fl>0||e.frozen>0||rw,fk=fl?(e.frozen>0?1:rw?2:3):0;if(fk!==e.flOn){e.flOn=fk;for(const m of e.mdl.meshes)m.material=fl?(e.frozen>0?iceMat:rw?rushMat:flashMat):(m.userData.om||(m.userData.om=m.material));}if(!fl)for(const m of e.mdl.meshes)if(m.userData.om)m.material=m.userData.om;
  // 팔다리: 걷기(다리·팔 엇갈림, 앞으로 숙임) · 공격 3단계(치켜듦 0.3초 → 내리침+내딛기 → 복귀) · 맞으면 젖힘
  const lb=e.mdl.limbs;if(lb){r.rotation.order='YXZ';const k=mv&&!e.def.siege?1:0;e.lw=(e.lw||0)+(k-(e.lw||0))*Math.min(1,dt*8);const a=s*.6*e.lw,hit=e.fl>0?1:0;
    const WU=.3,wind=e.engaged&&e.swing<=0&&e.cd<WU?1-Math.max(0,e.cd)/WU:0;let arm=null,lean=.1*e.lw,step=0,fr=-.25-.2*e.lw;
    if(e.swing>0){const u=1-e.swing/.35;if(u<.3){const q=u/.3,eo=1-(1-q)*(1-q);arm=-2.4+3.1*eo;lean=-.15+.45*eo;step=.22*eo;fr=-1.1*(1-eo);}else{const q=(u-.3)/.7,ei=q*q*(3-2*q);arm=.7*(1-ei);lean=.3*(1-ei);step=.22*(1-ei);fr=-.3*ei;}}
    else if(wind>0){const ew=wind*wind*(3-2*wind);arm=-2.4*ew;lean=-.15*ew;fr=-1.1*ew;}
    r.rotation.x=lean-hit*.2;if(e.mdl.pr.key.startsWith('c:rift')){r.rotation.z=Math.sin(e.ph*.5)*.07*e.lw;if(e.gl>0){e.gl-=dt;r.position.x+=e.glx;r.position.z+=e.glz;}else if(Math.random()<dt*.5){e.gl=.07;const q=Math.random()*6.28;e.glx=Math.cos(q)*.07;e.glz=Math.sin(q)*.07;}}r.position.x+=Math.sin(e.yaw)*step;r.position.z+=Math.cos(e.yaw)*step;
    if(lb.legL)lb.legL.rotation.x=a;if(lb.legR)lb.legR.rotation.x=-a;if(lb.armL)lb.armL.rotation.set(-a*.8-hit*.3,0,.06);
    if(lb.armR)lb.armR.rotation.set(arm!=null?arm:a*.35-hit*.3,0,-.06);
    const kc=Math.cos(e.ph);if(lb.shinL)lb.shinL.rotation.x=(.08+Math.max(0,-kc)*1.1)*e.lw;if(lb.shinR)lb.shinR.rotation.x=(.08+Math.max(0,kc)*1.1)*e.lw;
    if(lb.foreL)lb.foreL.rotation.x=-.25-.45*e.lw*Math.max(0,s)-hit*.3;if(lb.foreR)lb.foreR.rotation.x=fr;
    if(e.aggro){if(e.windT>0){const q=1-e.windT/AG.windT;r.rotation.x=-.4*q;r.position.y-=.12*q;if(lb.armL)lb.armL.rotation.set(-2.8*q,0,.45*q);if(lb.armR)lb.armR.rotation.set(-2.8*q,0,-.45*q);if(lb.legL)lb.legL.rotation.x=.5*q;if(lb.legR)lb.legR.rotation.x=-.3*q;}
      else if(e.chargeT>0){r.rotation.x=.62;if(lb.armL)lb.armL.rotation.set(1.5,0,.35);if(lb.armR)lb.armR.rotation.set(1.5,0,-.35);if(lb.foreL)lb.foreL.rotation.x=-.2;if(lb.foreR)lb.foreR.rotation.x=-.2;if(lb.legL)lb.legL.rotation.x=s*1.25;if(lb.legR)lb.legR.rotation.x=-s*1.25;r.position.y+=Math.abs(s)*.12;}
      else{r.rotation.x=Math.max(r.rotation.x,.3);}}}
  {const bs=e.sc*(e.elite?1.12:1);let sy=1,sxz=1;if(e.spawnT>0){e.spawnT-=dt;const u=1-Math.max(0,e.spawnT)/.45,eo=1-(1-u)*(1-u);sy=eo;sxz=.6+.4*eo;if(Math.random()<.3)r.position.x+=rnd(-.06,.06);}
    if(e.hk>0){const q=e.hk,d=e.hd,fx=Math.sin(e.yaw),fz=Math.cos(e.yaw),fw=d.x*fx+d.z*fz,rt=d.x*fz-d.z*fx;
      if(e.def.noKB){r.position.x+=rnd(-1,1)*.035*q;r.position.z+=rnd(-1,1)*.035*q;}else{r.rotation.x+=fw*.45*q;r.rotation.z-=rt*.35*q;r.position.x+=d.x*.08*q;r.position.z+=d.z*.08*q;}
      const k=Math.min(1,q*1.5);sxz*=1+.07*k;sy*=1-.09*k;e.hk=Math.max(0,q-dt*3.5);}
    r.scale.set(bs*sxz,bs*sy,bs*sxz);
    if(mv&&e.hp<e.max*.35&&!e.def.siege){r.rotation.z+=Math.sin(e.ph)*.09;r.position.y-=Math.max(0,Math.sin(e.ph))*.05;const lb2=e.mdl.limbs;if(lb2&&lb2.legR)lb2.legR.rotation.x*=.35;}}
  e.fl-=dt;VX.tick(e.mdl,G.time);}
const flashMat=new THREE.MeshBasicMaterial({color:0xffffff}),iceMat=new THREE.MeshBasicMaterial({color:0x9fdcff});
function placeLadder(bx,bz,dir,e){const top=W.colTop(bx,bz),mdl=VX.prop('ladder',tierOfWave(G.wave)),c=W.cellCenter(bx,0,bz);c.y=0;c.addScaledVector(dir,-.4);mdl.root.position.copy(c);mdl.root.rotation.y=Math.atan2(dir.x,dir.z);mdl.root.rotation.x=-.16;
  mdl.root.scale.y=Math.max(.4,top*CS/3.1);S.add(mdl.root);LADDERS.push({x:bx,z:bz,top,hp:50,mdl,dead:false,p:c});UI().banner('사다리! 쏴서 부숴요','#ffc040');}
/* 원거리 표적: 고층 구조물 · 플레이어 (기획서 10장) */
function highestStruct(e,range){let best=null,bh=1;for(let z=0;z<NZ;z+=2)for(let x=0;x<NX;x+=2){const h=W.colTop(x,z);if(h>bh){const c=W.cellCenter(x,h-1,z);if(c.distanceTo(e.p)<range){bh=h;best={p:c,cell:[x,h-1,z]};}}}return best;}
function rangedTarget(e){const def=e.def;if(e.type==='catapult'){if((e.stT||0)>STRUCT_T*3)return null;/* 투석기도 60초 쏘면 다가옴 */const h=highestStruct(e,def.range);if(h)return h;return null;}
  const pd=Math.hypot(TP.p.x-e.p.x,TP.p.z-e.p.z);if(TP.down<=0&&pd<def.range&&(e.type==='archer'||floorOf(TP.p.y)>0||e.boss)){return {p:TP.p.clone().setY(TP.p.y+1.2),pl:true};}
  if((e.stT||0)>STRUCT_T)return null;/* 구조물만 쏘며 버티는 시간 제한: 넘으면 다가와 싸움 (안 그러면 웨이브가 안 끝남) */
  if(e.type==='archer'||e.type==='mage'){const h=highestStruct(e,def.range);if(h&&h.cell[1]>=5)return h;}if(e.type==='hmage'){const h=highestStruct(e,def.range);if(h)return h;}return null;}
const STRUCT_T=20;
function shootE(e,tg){const o=e.p.clone().setY(e.y+(e.type==='catapult'?2:1.5)),kind=e.type==='archer'?'arrow':e.type==='catapult'?'rock':e.type==='hmage'?'fireball':'mbolt';
  const t=tg.p.clone(),d=t.clone().sub(o),dist=d.length(),spd=kind==='rock'?16:kind==='arrow'?26:18,T=dist/spd;const v=d.multiplyScalar(1/T);const grav=kind==='rock'?9:kind==='arrow'?4:0;v.y+=grav*T*.5;
  spawnProj({p:o,v,kind,owner:'en',dmg:e.def.dmg*(e.elite?1.5:1),grav,life:T+2,src:e,r:kind==='rock'?.35:.18,expl:kind==='rock'?1.6:kind==='fireball'?2.2:0});}
function bossAbil(e,dt){if(e.abil>0)return;const d=e.p.length();
  if(e.type==='paladin'){if(Math.random()<.5){e.abil=e.phase2?5:8;// 돌진: 벽을 크게 부수며 코어 쪽으로
      const dir=W.navStep(e.p).dir;e.kb.addScaledVector(dir,9);UI().banner('성기사단장 돌진!','#ff5470');for(let k=0;k<8;k++)setTimeout(()=>{if(e.dead)return;const [cx,,cz]=W.toCell(e.p.clone().addScaledVector(dir,1));for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let y=0;y<3;y++)if(W.inC(cx+dx,y,cz+dz))hitStruct(cx+dx,y,cz+dz,60,'phys',e);},k*120);}
    else{e.abil=e.phase2?6:10;// 방패 충격파
      const c=e.p.clone().setY(.4);burst(c,ECOL.holy,40,7,.12,.7,0);flashAt(c,'#ffd880',6,.3);doShake(.25,.3);
      if(pl.p.distanceTo(e.p)<6){hurtPlayer(25,e.p);const k=pl.p.clone().sub(e.p).setY(0).normalize();pl.vel.addScaledVector(k,8);pl.vy=4;}if(window.COOP&&COOP.on)for(const r of COOP.rem)if(!r.down&&r.p.distanceTo(e.p)<6)COOP.hurt(r,25,e.p);
      const [cx,,cz]=W.toCell(e.p);for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++)if(dx*dx+dz*dz<=36)for(let y=0;y<3;y++)if(W.inC(cx+dx,y,cz+dz)&&W.CMAT[W.ci(cx+dx,y,cz+dz)])hitStruct(cx+dx,y,cz+dz,80,'exp',e);}}
  else if(e.type==='warrior'){e.abil=e.phase2?5:7;const dir=W.navStep(e.p).dir;e.kb.addScaledVector(dir,8);for(let k=0;k<6;k++)setTimeout(()=>{if(e.dead)return;const [cx,,cz]=W.toCell(e.p.clone().addScaledVector(dir,1));
      burst(e.p.clone().setY(1),ECOL.fire,10,3,.1,.5,-1);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let y=0;y<3;y++)if(W.inC(cx+dx,y,cz+dz))hitStruct(cx+dx,y,cz+dz,50,'fire',e);},k*130);}
  else e.abil=9;}
/* ---------- 탄: 플레이어 마법 · 적 화살/돌/화염구 · 포탑 포탄 ---------- */
const PR=[],projG=new THREE.BoxGeometry(1,1,1);
const PCOL={bolt:'#c890ff',fire:'#ff7a30',ice:'#8fd8ff',light:'#c890ff',life:'#6ae07c',arcane:'#a868ff',arrow:'#c8a070',rock:'#7e756b',fireball:'#ff7a30',mbolt:'#a868ff',cball:'#2a2a2e',shell:'#40f0d0',missile:'#ffc060'};
function spawnProj(o){const col=PCOL[o.elem||o.kind]||'#ffffff';const glow=['arrow','rock','cball'].includes(o.kind)?null:W.glow(o.p,col,o.kind==='shell'?.9:.5);
  const m=new THREE.Mesh(projG,new THREE.MeshBasicMaterial({color:new THREE.Color(col)}));const s=o.kind==='rock'?.4:o.kind==='arrow'?.05:o.kind==='cball'?.18:.12;m.scale.set(s,s,o.kind==='arrow'?.6:s);m.position.copy(o.p);S.add(m);
  o.m=m;o.glow=glow;o.t=0;o.hit=new Set();PR.push(o);if(o.owner!=='pl'&&!o.vis&&window.COOP&&COOP.on&&!COOP.cli)COOP.prj(o);return o;}
function killProj(i){const o=PR[i];S.remove(o.m);o.m.material.dispose();if(o.glow){S.remove(o.glow);o.glow.material.dispose();}PR.splice(i,1);}
function updProj(dt){for(let i=PR.length;i--;){const o=PR[i];o.t+=dt;if(o.t>o.life){if(o.field)spawnField(o.p.clone(),o);killProj(i);continue;}
    if(o.vis){o.v.y-=(o.grav||0)*dt;const st=o.v.clone().multiplyScalar(dt);if(o.p.y<0||W.rayGrid(o.p,st.clone().normalize(),st.length()+.05)||pl.p.clone().setY(pl.p.y+1).distanceTo(o.p)<.6){killProj(i);continue;}o.p.add(st);o.m.position.copy(o.p);if(o.glow)o.glow.position.copy(o.p);if(o.kind==='arrow')o.m.lookAt(o.p.clone().add(o.v));continue;}
    if(o.home&&o.owner==='pl'){let best=null,bd=8;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const d=e.p.clone().setY(e.y+1).distanceTo(o.p);if(d<bd){bd=d;best=e;}}if(best){const want=best.p.clone().setY(best.y+1).sub(o.p).normalize().multiplyScalar(o.v.length());o.v.lerp(want,Math.min(1,dt*o.home));}}
    if(o.missile){const tg=o.missile;if(!tg.dead){const want=tg.p.clone().setY(tg.y+.8).sub(o.p);const sp=o.v.length()+dt*14;o.v.lerp(want.normalize().multiplyScalar(sp),Math.min(1,dt*3*(o.t>.3?1:0)));}if(Math.random()<.6)W.debris(o.p,new V3(rnd(-.3,.3),rnd(-.3,.3),rnd(-.3,.3)),.08,[.9,.85,.8],.5,-1);}
    o.v.y-=(o.grav||0)*dt;const step=o.v.clone().multiplyScalar(dt),L=step.length(),dir=step.clone().normalize();
    const wh=W.rayGrid(o.p,dir,L+.05);
    if(o.owner==='pl'||o.owner==='tur'){let done=false;for(const e of EN){if(e.dead||e.st==='tunnel'||o.hit.has(e))continue;const b=enBox(e),c=e.p.clone().setY(e.y+b.h/2);const pr=o.p.clone().addScaledVector(dir,clamp(c.clone().sub(o.p).dot(dir),0,L));
        if(Math.hypot(pr.x-c.x,pr.z-c.z)<b.w+o.r&&Math.abs(pr.y-c.y)<b.h/2+o.r){o.hit.add(e);if(o.expl){explode(pr,o.expl,o.dmg,{enemies:true,kb:o.kb,fire:o.fire,elem:o.elem,w:o.w,pl:o.pl});done=true;break;}
          if(o.field){spawnField(pr,o);done=true;break;}const ty=o.elem==='shell'?'phys':o.elem||'magic';const pd=o.w?pxDmg(o.w,e,o.dmg,{first:true}):o.dmg,pk=o.kb||(o.w&&o.w.px&&o.w.px.kb)||0;dmgEnemy(e,pd,{type:ty,dir,crit:o.crit,kb:pk?dir.clone().multiplyScalar(pk):null});impact(pr,o.elem||'arcane');if(o.w){applyAmmo(e,pd,o.w,pr);pxHit(o.w,e,{});pxKill(o.w,e);}else if(o.elem==='light')chainFrom(e,o.dmg*.6,2+card('chain'));
          if(!o.pierce||o.hit.size>o.pierce){done=true;break;}}}
      for(const l of LADDERS)if(!done&&!l.dead&&!l.tower&&l.p&&o.p.distanceTo(l.p.clone().setY(1))<1.2){hurtLadder(l,o.dmg);done=true;}
      if(done){killProj(i);continue;}if(wh){const hp=o.p.clone().addScaledVector(dir,wh.t);if(o.expl)explode(hp,o.expl,o.dmg,{enemies:true,kb:o.kb,fire:o.fire,elem:o.elem,w:o.w,pl:o.pl});else if(o.field)spawnField(hp,o);else impact(hp,o.elem||'arcane');killProj(i);continue;}}
    else{// 적 탄: 플레이어 · 구조물 · 소환수
      const pc=pl.p.clone().setY(pl.p.y+1),rp=window.COOP&&COOP.on?COOP.rem.find(r=>!r.down&&r.p.clone().setY(r.p.y+1).distanceTo(o.p)<.55+o.r):null;if(rp&&!o.expl){COOP.hurt(rp,o.dmg,o.src?o.src.p:null);killProj(i);continue;}if(pl.down<=0&&pc.distanceTo(o.p)<.55+o.r){if(o.expl)explode(o.p,o.expl,o.dmg,{struct:true,player:true});else hurtPlayer(o.dmg,o.src?o.src.p:null);killProj(i);continue;}
      for(const g of SUMMONS)if(!g.dead&&g.p.clone().setY(1).distanceTo(o.p)<.7){g.hp-=o.dmg;killProj(i);o.gone=1;break;}if(o.gone)continue;
      if(wh&&!wh.ground&&W.inC(wh.cx,wh.cy,wh.cz)){const ci=W.ci(wh.cx,wh.cy,wh.cz),m=W.CMATS[W.CMAT[ci]];
        if(m==='mirror'&&Math.random()<.3+((W.CFL[ci]&FL.mirFe)?.1:0)){o.v.multiplyScalar(-1);o.owner='tur';o.hit=new Set();o.dmg*=2;flashAt(o.p,'#f4fcff',1,.1);continue;}
        const hp=o.p.clone().addScaledVector(dir,wh.t);if(o.expl)explode(hp,o.expl,o.dmg,{struct:true,player:true});else{hitStruct(wh.cx,wh.cy,wh.cz,o.dmg,o.kind==='fireball'||o.kind==='mbolt'?'fire':'phys');impact(hp,o.kind==='mbolt'?'arcane':null);}killProj(i);continue;}
      if(wh&&wh.ground){if(o.expl)explode(o.p.clone().addScaledVector(dir,wh.t),o.expl,o.dmg,{struct:true,player:true});killProj(i);continue;}}
    o.p.add(step);o.m.position.copy(o.p);if(o.kind==='arrow')o.m.lookAt(o.p.clone().add(o.v));if(o.glow)o.glow.position.copy(o.p);}}
function impact(p,el){const c=ECOL[el]||['#ffffff','#cccccc'];burst(p,c,6,2.5,.06,.35,2);flashAt(p,c[1]||c[0],.6,.08);}
function chainFrom(e,d,n,ty,col,w){let cur=e;const hit=new Set([e]);for(let k=0;k<n;k++){let best=null,bd=5;for(const o of EN){if(o.dead||hit.has(o))continue;const dd=o.p.distanceTo(cur.p);if(dd<bd){bd=dd;best=o;}}if(!best)break;
  bolt(cur.p.clone().setY(cur.y+1.2),best.p.clone().setY(best.y+1.2),col||'#c890ff',5);dmgEnemy(best,d,{type:ty||'light',chained:1});if(w){pxHit(w,best,{chain:1});if(w.px&&w.px.chainElem&&!best.dead){const el=w.am.elem;if(el==='fire'){best.burn=Math.max(best.burn||0,3);best.burnD=Math.max(best.burnD||0,d*.2);}else if(el==='ice'){best.iceN=(best.iceN||0)+1;if(best.iceN>=3){best.iceN=0;best.frozen=1;}}else best.rootT=Math.max(best.rootT||0,.2);}pxKill(w,best);}hit.add(best);cur=best;}}
/* 폭발: 적 · 구조물 · 플레이어 (기획서 12장: 흔들림 강 0.3초) */
function explode(p,r,dmg,o){o=o||{};if(o.w&&o.w.pairs&&o.w.pairs.includes('cluster')&&!o.sub&&!o.noAmmo&&o.enemies)for(let k=0;k<3;k++)explode(p.clone().add(new V3(rnd(-1.6,1.6),0,rnd(-1.6,1.6))),.8,dmg*.3,{enemies:true,sub:1,quiet:1,pl:o.pl});// 집속: 작은 폭탄 3개
const rr=r*(o.turret||o.pl?1+.15*card('he'):1);if(!o.quiet)SND.boom();flashAt(p,'#ffd080',rr*1.6,o.quiet?.12:.25);burst(p,o.elem==='rail'?ECOL.rail:ECOL.exp,Math.min(60,(o.quiet?6:20)+rr*10),rr*3,.14,.9,2);
  const dist=pl.p.distanceTo(p);if(!o.quiet)doShake(dist<8?.3:.12,dist<8?.3:.1);
  if(o.enemies)for(const e of EN){if(e.dead||e.st==='tunnel')continue;const d=e.p.clone().setY(e.y+.9).distanceTo(p);if(d<rr+.4){const k=e.p.clone().sub(p).setY(0).normalize().multiplyScalar(4*(o.kb||1)*(1+.2*card('kb')));
    {const dd=dmg*(1-.4*d/(rr+.4))*(o.w&&o.w.mz&&o.w.mz.siege&&e.def.siege?o.w.mz.siege:1);dmgEnemy(e,dd,{type:o.w&&o.w.am.elem||'exp',kb:k,dir:k});if(o.w&&!o.noAmmo){applyAmmo(e,dd,o.w,e.p.clone().setY(e.y+.9),{noExpl:1,noChain:1});pxHit(o.w,e,{expl:1});pxKill(o.w,e,{expl:1});}}if(o.fire||card('incen')){e.burn=3;e.burnD=Math.max(e.burnD,6*Math.max(1,card('incen')));}}}
  if((o.fire||card('incen'))&&G.evos.napalm&&o.enemies)ZONES.push({p:p.clone().setY(0),r:rr,t:0,life:3,kind:'fire'});
  if(o.struct){const [cx,cy,cz]=W.toCell(p),R0=Math.ceil(r/CS);for(let y=cy-R0;y<=cy+R0;y++)for(let z=cz-R0;z<=cz+R0;z++)for(let x=cx-R0;x<=cx+R0;x++){if(!W.inC(x,y,z)||!W.CMAT[W.ci(x,y,z)])continue;const d=W.cellCenter(x,y,z).distanceTo(p);if(d<r)hitStruct(x,y,z,dmg*(1-.5*d/r),'exp');}}
  if(o.player&&dist<r+.5)hurtPlayer(dmg*.4,p);if(o.player&&window.COOP&&COOP.on)for(const rp of COOP.rem)if(rp.p.distanceTo(p)<r+.5)COOP.hurt(rp,dmg*.4,p);}
/* ---------- 플레이어 사격 ---------- */
const rayBox=(o,d,a,b,tm0)=>{let t0=0,t1=tm0;for(const k of ['x','y','z']){if(Math.abs(d[k])<1e-9){if(o[k]<a[k]||o[k]>b[k])return -1;continue;}let ta=(a[k]-o[k])/d[k],tb=(b[k]-o[k])/d[k];if(ta>tb)[ta,tb]=[tb,ta];t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)return -1;}return t0;};
const vk={z:0,vz:0,rx:0,vrx:0};let flT=0;const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:W.glowT,color:new THREE.Color('#ffc070'),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));flash.scale.setScalar(.22);flash.visible=false;VS_.add(flash);
function aimRay(spread,auto){cam.position.set(pl.p.x,pl.p.y+pl.eye,pl.p.z);cam.rotation.set(pl.pitch,pl.yaw,0);if(auto&&autoT)cam.lookAt(autoT);cam.updateMatrixWorld();const d=new V3(rnd(-spread,spread),rnd(-spread,spread),-1).normalize().applyQuaternion(cam.quaternion);return {o:cam.position.clone(),d};}
function critRoll(){return Math.random()<.05+.08*card('crit')+(floorOf(pl.p.y)===2?.15:0);}
function wDmg(w){return w.dmg*(1+(floorOf(pl.p.y)===1?.05:0));}
function tpMuzzle(){let fx=-Math.sin(pl.yaw),fz=-Math.cos(pl.yaw);if(autoT){fx=autoT.x-pl.p.x;fz=autoT.z-pl.p.z;const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;}return new V3(pl.p.x+fx*.8-fz*.1,pl.p.y+1.1-.35*pl.crouch,pl.p.z+fz*.8+fx*.1);}
function fire(){const w=G.weapons[G.cur];if(!w)return;const b=w.base,gun=!!w.cap,H=D.HEAT,h=gun?w.heat/w.cap:0;let rps=b.rps*(1+.1*card('rapid'))*(G.ultMul||1);
  if(gun&&b.hotRps&&h>=.5)rps*=1+b.hotRps;const PX=w.px||{};if(PX.moveRps&&Math.hypot(pl.vel.x,pl.vel.z)>.5)rps*=1+PX.moveRps;if(PX.manaRps&&pl.mana>=pl.manaMax*.5)rps*=1+PX.manaRps;pl.cd=1/rps;w.lastCast=G.time;
  if(w.kind==='gun'){if(pl.reload>0)return;if(gun&&w.over>0){pl.cd=.2;return;}if(w.ammo<=0){reload();return;}w.ammo--;}else{const cost=b.mana;if(pl.mana<cost){SND.no();pl.cd=.25;return;}pl.mana-=cost;}
  const moving=Math.hypot(pl.vel.x,pl.vel.z)>.5,mountW=!!(w.act&&w.act.mount),mounted=(b.bipod||mountW)&&pl.ads>.5&&(!mountW||pl.crouch>.5||ledgeRest());
  if(mountW){if(mounted&&!w._mnt)UI().toast('거치 — 반동 −50%');if(!mounted&&(!w._mtip||G.time-w._mtip>12)){w._mtip=G.time;UI().toast('기관총은 앉거나 벽에 걸치고 조준해야 정확해요');}w._mnt=mounted;}
  const has=id=>w.pairs&&w.pairs.includes(id),breath=has('breath')&&pl.adsHold>=1;
  let sp;if(gun){sp=pl.ads>.6?w.ads:w.hip+pl.bloom*.5;if(moving&&!b.hand&&!has('storm'))sp*=H.move*b.moveSp;if(h>H.spread0)sp*=1+H.spreadMax*(h-H.spread0)/(1-H.spread0)*w.hotSp;}// 열 40%부터 퍼짐 최대 ×2.5
  else{sp=w.spread0?(pl.ads>.6?0:.006):pl.ads>.6?(b.scope?.0015:.003)*(1-b.adsAcc):.012+pl.bloom;if(b.hand&&moving)sp=Math.min(sp,.008);}
  if(mountW&&!mounted)sp*=2.5;if(w.mz.pellets)sp=Math.max(sp,.045);sp*=1-.35*pl.crouch;if(pl.tp)sp+=.035;if(breath)sp=0;
  let rec=1;if(mounted)rec*=.5;if(mountW&&!mounted)rec*=1.8;if(PX.recK)rec*=PX.recK;if(mounted&&floorOf(pl.p.y)===0)rec*=.6;if(w.style==='beam')rec*=.15;pl.bloom=Math.min(.03,pl.bloom+.004*rec);pl.shots++;
  const mz=pl.tp?tpMuzzle():muzzleWorld();let dmg=wDmg(w)*(b.hand&&moving?1.1:1)*(pl.ads>.6?1.25:1)*(pl.tp?.6:1);let crit=critRoll();
  if(gun){if(h>=H.hot&&h<1)dmg*=1+H.hotDmg;if(breath){dmg*=1.3;pl.adsHold=0;}if(!crit&&Math.random()<w.critAdd+(w.perfN>0?H.perfCrit:0))crit=true;// 달아오름 · 숨 참기 · 스코프·완벽 냉각 치명
    if(has('precise')&&pl.ads>.6&&++w.adsN%3===0)crit=true;}
  if(PX.lastBoost&&gun&&w.ammo<3)dmg*=1+PX.lastBoost;if(PX.steady&&pl.ads>.6&&pl.adsHold>=1){dmg*=1+PX.steady;pl.adsHold=0;}if(PX.third&&++w.castN%3===0)dmg*=PX.third;if(PX.varK)dmg*=1+rnd(-PX.varK,PX.varK);
  if(crit)dmg*=gun?w.crit:2;const el=w.am.elem||null;if(el==='light'&&floorOf(pl.p.y)===2)dmg*=1.2;
  if(w.style==='hit'||w.style==='beam'){const n=w.mz.pellets||1;for(let k=0;k<n;k++){const {o,d}=aimRay(sp,1);hitscan(o,d,mz,dmg,crit,w,k===0);}
    if(w.style==='beam'){SND.mag&&pl.shots%3===0&&SND.mag();}else{flash.visible=true;flT=.04;SND.shot();}}
  else if(w.style==='lob'){const {o,d}=aimRay(sp,1),v=d.clone().multiplyScalar(20*Math.sqrt(w.range));v.y+=4;
    spawnProj({p:mz.clone(),v,kind:'grenade',elem:el,owner:'pl',dmg,crit,grav:9.8,life:4,r:.14,expl:w.mz.expl,kb:w.mz.kb?1.4:0,w,pl:true});flash.visible=true;flT=.05;SND.shot();}
  else{const {o,d}=aimRay(sp,1),spd=w.body==='scepter'?40:28,target=o.clone().addScaledVector(d,40),v=target.sub(mz).normalize().multiplyScalar(spd);
    spawnProj({p:mz.clone(),v,kind:'bolt',elem:el||(w.kind==='gun'?'shell':'arcane'),owner:'pl',dmg:w.mz.field?0:dmg,crit,pierce:w.pierce+card('pierce'),home:w.body==='wand'?2.5:1.2,life:2.2*w.range*(1+[0,.1,.25][floorOf(pl.p.y)]),r:.22,w,field:w.mz.field?dmg:0});
    flashAt(mz,PCOL[el]||w.col,.4,.08);SND.mag();}
  if(gun){w.heat+=w.heatPer;w.lastShot=G.time;if(w.perfN>0)w.perfN--;if(w.heat>=w.cap){w.heat=w.cap;w.over=H.over;burst(mz,['#d6d6d6','#aeb2b6','#8e9296'],12,1.2,.05,.7,-1);UI().toast('과열 — 1.5초 식혀요');}}// 과열: 1.5초 못 쏨 · 총열에서 김
  const a=(pl.ads>.5?.6*(b.adsRec||1):1)*rec*(w.kind==='magic'?.5:1)*(gun?w.rec:(w.mz.lob?1.6:1)*(w.mz.pellets?1.5:1));pl.pitch+=.011*a;pl.yaw+=rnd(-.4,.4)*.007*a;Feel.kick(w,a);}
/* 즉발 사격 한 줄 (총열 · 산탄 한 알 · 저격 · 빔) */
function hitscan(o,d,mz,dmg,crit,w,tracer){const R=w.rng?Math.max(90,w.rng*2):90*w.range,isBeam=w.style==='beam',wh=W.rayGrid(o,d,R),maxT=wh?wh.t:R,hits=[];
  for(const e of EN){if(e.dead||e.st==='tunnel')continue;const bb=enBox(e),x=e.p.x,z=e.p.z,y=e.y;const t1=rayBox(o,d,new V3(x-bb.w,y,z-bb.w),new V3(x+bb.w,y+bb.h*.8,z+bb.w),maxT);const t2=rayBox(o,d,new V3(x-bb.w*.8,y+bb.h*.8,z-bb.w*.8),new V3(x+bb.w*.8,y+bb.h,z+bb.w*.8),maxT);
    const t=t1>=0&&t2>=0?Math.min(t1,t2):t1>=0?t1:t2;if(t>=0)hits.push({e,t,head:t2>=0&&(t1<0||t2<=t1)});}
  hits.sort((a,b2)=>a.t-b2.t);const pierce=isBeam?99:w.pierce+card('pierce');let endT=maxT;const ty=w.am.elem||(w.kind==='magic'?'magic':'phys');
  const pairs=w.pairs||[],kbK=.6*(w.mz.kb?1.6:1)*(pairs.includes('storm')?1.5:1);
  for(let k=0;k<hits.length&&k<=pierce;k++){const h=hits[k],hp=o.clone().addScaledVector(d,h.t);const hk=w.px&&w.px.noHead?1:(w.px&&w.px.headK)||1.5;let dd=pxDmg(w,h.e,dmg*(h.head?hk:1)*rangeK(w,h.t),{first:k===0,idx:k,t:h.t}),cr=crit;
    if(!cr&&pairs.includes('hunter')&&h.e.markU>G.time&&Math.random()<.15){cr=true;dd*=w.crit||2;}if(w.sg&&w.sg.mark)h.e.markU=G.time+w.sg.mark;
    dmgEnemy(h.e,dd,{type:ty,dir:d,crit:cr||h.head,kb:d.clone().multiplyScalar(kbK),ignFront:w.am.ignFront});
    applyAmmo(h.e,dd,w,hp);pxHit(w,h.e,{t:h.t});pxKill(w,h.e);if(tracer||k===0){impact(hp,w.am.elem||null);burst(hp,h.e.mdl.pr.key.startsWith('c:rift')?['#70826a','#38a59e','#53604e']:['#b8b0a0','#7a7468'],h.e.dead?8:4,2.4,.045,.35);}if(tracer)SND.hit(crit||h.head);UI().hitMark(h.e.dead?'kill':h.head?'hs':'');endT=h.t;
    if(G.evos.thunder&&pl.shots%5===0)chainFrom(h.e,dd*.6,2+card('chain'));}
  for(const l of LADDERS)if(!l.dead&&!l.tower&&l.p){const t=rayBox(o,d,l.p.clone().add(new V3(-.35,0,-.35)),l.p.clone().add(new V3(.35,l.top*CS,.35)),endT);if(t>=0){hurtLadder(l,dmg);endT=t;}}
  if(!hits.length&&wh&&!wh.ground&&tracer)impact(o.clone().addScaledVector(d,wh.t),null);
  const hp=o.clone().addScaledVector(d,Math.min(endT,maxT));if(mz.distanceTo(hp)>.6&&(tracer||Math.random()<.5))beam(mz,hp,isBeam?w.col:w.mz.pellets?'#ffd8a0':'#ffe0a0',isBeam?.05:w.spread0?.022:.016,isBeam?.06:.05);}
// 사거리 감쇠: 유효 사거리를 넘으면 2배 거리까지 최대 −60% · 산탄은 절반 안에서 +30%
function rangeK(w,t){if(!w.rng)return 1;let k=t<=w.rng?1:1-D.HEAT.fall*((w.px&&w.px.fallK)||1)*Math.min(1,(t-w.rng)/w.rng);if(w.mz.close&&t<w.rng/2)k*=1+w.mz.close;return k;}
/* 총탄 · 코어 효과 (기획서 v2 3장) — 명중할 때마다 */
function applyAmmo(e,dmg,w,p,o){o=o||{};const am=w.am,k=w.ak;
  if(am.burn&&!e.dead){e.burn=Math.max(e.burn,am.burn);e.burnD=Math.max(e.burnD,dmg*.2*k);}
  if(am.expl&&!o.noExpl)explode(p,am.expl,dmg*am.explDmg*k,{enemies:true,kb:am.kb?1:0,quiet:1,w,noAmmo:1});
  const chn=w.chain+(w.pairs&&w.pairs.includes('barrage')&&w.cap&&w.heat>=w.cap*.5?1:0);// 탄막: 열 50%↑ 연쇄 +1
  if(chn&&!o.noChain&&!e._chainLock&&(!am.every||pl.shots%am.every===0)){e._chainLock=1;chainFrom(e,dmg*(am.chainDmg||.5)*k,chn,w.am.elem==='light'||!w.am.elem?'light':w.am.elem,null,w);e._chainLock=0;}
  if(w.mz.bounce&&!o.noChain)chainFrom(e,dmg*w.mz.bounceDmg*w.mk,w.mz.bounce,w.am.elem||'magic',PCOL[w.am.elem]||'#a868ff',w);
  if(!e.dead){if(w.slowK){e.slowT=Math.max(e.slowT,1.5);e.slowK=Math.max(e.slowK||0,Math.min(.8,w.slowK));}if(w.root)e.rootT=Math.max(e.rootT||0,w.root);
    if(am.elem==='ice'){e.iceN=(e.iceN||0)+1;if(e.iceN>=3){e.iceN=0;e.frozen=1+.5*card('frost');}}}
  else if(am.summon&&Math.random()<am.summon*k&&SUMMONS.filter(s=>s.kind==='treant'&&!s.dead).length<2+card('smore'))addSummon('treant',e.p.clone().setY(0),160*k,18*k*(1+((w.px&&w.px.sumK)||0)),null);}
/* 거치: 가슴 높이 바로 앞에 블록이 있으면 총을 걸칠 수 있음 */
function ledgeRest(){const f=new V3(-Math.sin(pl.yaw),0,-Math.cos(pl.yaw));for(const dd of [.45,.8]){const q=pl.p.clone().addScaledVector(f,dd);q.y=pl.p.y+1.05;const c=W.toCell(q);if(W.inC(c[0],c[1],c[2])&&W.CMAT[W.ci(c[0],c[1],c[2])])return true;}return false;}
function reload(){const w=G.weapons[G.cur];if(!w||w.kind!=='gun'||pl.reload>0||w.ammo>=w.base.mag)return;pl.reload=w.act&&w.act.shell?w.act.shell*(w.base.mag-w.ammo)+.3:w.base.rl||(w.base.mag>60?2.4:1.4);
  if(w.cap){const H=D.HEAT;if(w.heat>=w.cap*H.perfect){w.heat=0;w.over=0;w.perfN=H.perfN;UI().toast('완벽 냉각 — 다음 5발 치명 +20%');}else w.heat=Math.max(0,w.heat-w.cap*H.reload);}// 재장전 열 −40% · 90%↑면 완벽 냉각
  SND.reload();}
/* 매 프레임: 열 식힘 · 과열 · 총열 열 색 · 정령 */
function tickWeapon(dt){const H=D.HEAT;for(const w of G.weapons)if(w&&w.cap){if(w.over>0)w.over=Math.max(0,w.over-dt);if(G.time-w.lastShot>H.delay)w.heat=Math.max(0,w.heat-w.cool*dt);}
  const w=G.weapons[G.cur];pl.adsHold=pl.ads>.6?(pl.adsHold||0)+dt:0;
  if(VM&&VM.g4&&w&&w.cap){const hs=heatSt(w.heat/w.cap);if(hs!==VM.hs){VM.hs=hs;VM.meshes[0].geometry=GUN3D.buildGun(w.vm,w.t,[0,.5,.8][hs]).geo;}}
  tickSpirit(dt,w);}
/* 정령 (마법 4번째 파츠): 장착한 무기를 들고 있을 때만 1마리. 1인칭 = 화면 오른쪽 위 어깨 근처, 3인칭 = 오른쪽 어깨 위. 효과는 기존 원소·소환 규칙 그대로 */
const SPR={o:null,key:'',cd:1,t:0,n:0};
function spiritPos(){if(pl.tp||!vmG.visible){const r=new V3(Math.cos(pl.yaw),0,-Math.sin(pl.yaw));return pl.p.clone().addScaledVector(r,.55).setY(pl.p.y+1.95+Math.sin(SPR.t*2.2)*.05);}
  cam.updateMatrixWorld();return cam.localToWorld(new V3(.34,.12,-.75));}
function tickSpirit(dt,w){const sp=w&&w.spirit,key=sp?sp.id+':'+sp.g:'';SPR.t+=dt;
  if(key!==SPR.key){if(SPR.o){VX.free(SPR.o);SPR.o=null;}SPR.key=key;SPR.cd=.4;if(sp)SPR.o=VX.spirit(sp.id,sp.g);}
  if(!SPR.o)return;const o=SPR.o,par=pl.tp?S:VS_;if(o.root.parent!==par){o.root.parent&&o.root.parent.remove(o.root);par.add(o.root);o.root.scale.setScalar(pl.tp?1.6:.55);}
  if(pl.tp){o.root.position.copy(spiritPos());o.root.rotation.y=pl.yaw;}else{o.root.position.set(.36,.17+Math.sin(SPR.t*2.2)*.008,-.78);o.root.rotation.set(0,-.5+Math.sin(SPR.t*.9)*.15,0);}
  o.root.visible=pl.down<=0&&!BUILD.on;VX.tick(o,G.time);
  if(G.phase!=='raid'||pl.down>0)return;SPR.cd-=dt;if(SPR.cd>0)return;
  const k=sp.k,dmg=(w.dmg||20)*(sp.dmg||0)*k,from=spiritPos(),me=pl.p.clone().setY(pl.p.y+1);SPR.cd=sp.cd;
  if(sp.el==='fire'){// 조준한 적에게 불탄 (화염 원소: 화상 · 빙결 적에 증기 폭발 — dmgEnemy 규칙 그대로)
    const {o:ro,d}=aimRay(0);let best=null,bd=1.6;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const c=e.p.clone().setY(e.y+1),t=c.clone().sub(ro).dot(d);if(t<0||t>sp.r)continue;const off=c.distanceTo(ro.clone().addScaledVector(d,t));if(off<bd){bd=off;best=c;}}
    if(!best){SPR.cd=.2;return;}spawnProj({p:from,v:best.sub(from).normalize().multiplyScalar(26),kind:'bolt',elem:'fire',owner:'pl',dmg,pierce:0,home:2,life:1.6,r:.14});SPR.n++;return;}
  if(sp.el==='ice'){let n=0;for(const e of EN){if(e.dead||e.st==='tunnel'||e.p.distanceTo(pl.p)>sp.r)continue;n++;// 빙결: 둔화 30% · 3타 빙결 (빙결 코어와 같은 규칙)
      dmgEnemy(e,dmg,{type:'ice'});e.slowT=Math.max(e.slowT||0,1.5);e.slowK=Math.max(e.slowK||0,.3);e.iceN=(e.iceN||0)+1;if(e.iceN>=3){e.iceN=0;e.frozen=1+.5*card('frost');}}
    if(n){burst(me,ECOL.ice||['#8fd8ff','#e4f8ff'],8,2,.05,.4);SPR.n++;}else SPR.cd=.3;return;}
  if(sp.el==='light'){let best=null,bd=sp.r;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const dd=e.p.distanceTo(pl.p);if(dd<bd){bd=dd;best=e;}}
    if(!best){SPR.cd=.3;return;}bolt(from,best.p.clone().setY(best.y+1.2),'#c890ff',4);dmgEnemy(best,dmg,{type:'light'});chainFrom(best,dmg*.6,1+card('chain'),'light');SPR.n++;return;}
  if(sp.el==='summon'){// 소환 코어와 같은 규칙: 나무 소환수, 최대 2 + 소환수 카드
    if(SUMMONS.filter(s=>s.kind==='treant'&&!s.dead).length<2+card('smore')){addSummon('treant',pl.p.clone().add(new V3(rnd(-1.5,1.5),0,rnd(-1.5,1.5))).setY(0),160*k,18*k,null);SPR.n++;}
    SPR.cd=sp.cd*(1-.15*card('scd'));}}
function hurtLadder(l,d){l.hp-=d;if(l.hp<=0&&!l.dead){l.dead=true;if(l.mdl){l.mdl.root.updateMatrixWorld(true);burst(l.p.clone().setY(1),['#5d3f29','#4b3321','#704c32'],18,3,.08,1.2,14);VX.free(l.mdl);}}}
/* ---------- 장판 (재생 · 불) ---------- */
const ZONES=[],ringTex=VXB.ringtex;
function spawnField(p,o){const w=o.w;p=p.clone();p.y=Math.max(0,p.y-.9);ZONES.push({p,r:w.mz.field,t:0,life:w.mz.fieldT,kind:'field',dps:o.field*w.mz.dmg,slow:w.mz.slow,elem:w.am.elem,col:PCOL[w.am.elem]||'#a868ff',w});flashAt(p.clone().setY(p.y+.3),PCOL[w.am.elem]||'#a868ff',1.2,.15);}
function updZones(dt){for(let i=ZONES.length;i--;){const z=ZONES[i];z.t+=dt;if(!z.m){z.m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:ringTex,color:new THREE.Color(z.col||(z.kind==='fire'?'#ff7a30':'#6ae07c')),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));z.m.rotation.x=-Math.PI/2;z.m.scale.setScalar(z.r*2);z.m.position.copy(z.p).setY(z.p.y+.05);S.add(z.m);}
    z.m.material.opacity=Math.min(1,(z.life-z.t)*2);z.m.rotation.z+=dt;
    if(z.kind==='fire'){for(const e of EN)if(!e.dead&&e.p.distanceTo(z.p)<z.r){e.burn=1;e.burnD=Math.max(e.burnD,15);}if(Math.random()<dt*20)W.debris(z.p.clone().add(new V3(rnd(-z.r,z.r),0,rnd(-z.r,z.r))),new V3(0,rnd(1,2),0),.08,[1,.55,.2],.5,-1);}
    else if(z.kind==='field'){z.acc=(z.acc||0)+dt;if(z.acc>=.25){z.acc-=.25;for(const e of EN)if(!e.dead&&e.st!=='tunnel'&&Math.hypot(e.p.x-z.p.x,e.p.z-z.p.z)<z.r){e.slowT=Math.max(e.slowT,.5);e.slowK=Math.max(e.slowK||0,z.slow+(z.w.slowK||0));if(z.w.px&&z.w.px.vuln)e.vulnT=G.time+.6;dmgEnemy(e,z.dps*.25,{type:z.elem||'magic'});if(z.w.px)pxKill(z.w,e);}}
      if(Math.random()<dt*14)W.debris(z.p.clone().add(new V3(rnd(-z.r,z.r),.1,rnd(-z.r,z.r))),new V3(0,rnd(.6,1.6),0),.06,new THREE.Color(z.col).toArray(),.6,-1);}
    else{if(pl.p.distanceTo(z.p)<z.r)pl.hp=Math.min(pl.max,pl.hp+5*dt);z.acc=(z.acc||0)+dt;if(z.acc>.5){z.acc=0;const [cx,cy,cz]=W.toCell(z.p);for(let y=Math.max(0,cy-3);y<cy+5;y++)for(let zz=cz-6;zz<=cz+6;zz++)for(let x=cx-6;x<=cx+6;x++)if(W.inC(x,y,zz)){const i=W.ci(x,y,zz);if(W.CMAT[i]&&W.CHP[i]<W.CMAX[i])W.CHP[i]=Math.min(W.CMAX[i],W.CHP[i]+5);}}
      if(Math.random()<dt*10)W.debris(z.p.clone().add(new V3(rnd(-z.r,z.r),0,rnd(-z.r,z.r))),new V3(0,rnd(.6,1.4),0),.06,[.5,1,.55],.8,-1);}
    if(z.t>z.life){S.remove(z.m);z.m.material.dispose();ZONES.splice(i,1);}}}
/* ---------- 포탑 · 소환수 ---------- */
const TUR=new Map();let sidN=1;const SUMMONS=[];
function addTurret(type,x,y,z,hp,mult){const sid=sidN++;const cells=[];for(let dz=0;dz<2;dz++)for(let dx=0;dx<2;dx++){W.setCell(x+dx,y,z+dz,'tbase',hp/4,0,0,sid);cells.push([x+dx,y,z+dz]);}
  const t=Math.min(5,mult>=1.25?3:mult>=1.12?2:1)+(type==='rail'?2:0),mdl=VX.prop(type,t),c=W.cellCenter(x,y,z).add(new V3(CS*.5,CS*.5,CS*.5));mdl.root.position.copy(c);S.add(mdl.root);
  const tu={sid,type,x,y,z,cells,hp,max:hp,mult,mdl,cd:1,p:c.clone().setY(c.y+.6),golems:[],t};TUR.set(sid,tu);return tu;}
function hurtTurret(tu,d){tu.hp-=d;if(tu.hp<=0)removeTurret(tu);}
function removeTurret(tu){if(!TUR.has(tu.sid))return;TUR.delete(tu.sid);burst(tu.p,['#5c5c66','#3a3a40','#ffd080'],24,4,.1,1.2,14);SND.boom();VX.free(tu.mdl);for(const [x,y,z] of tu.cells)if(W.CSID[W.ci(x,y,z)]===tu.sid)W.breakCell(x,y,z,true);for(const g of tu.golems)g.hp=0;}
W.listeners.broken.push((x,y,z,m,sid)=>{if(sid&&TUR.has(sid))removeTurret(TUR.get(sid));});
function barrierMul(x,z){let k=1;const p=W.cellCenter(x,0,z);for(const tu of TUR.values())if(tu.type==='barrier'&&tu.p.distanceTo(p.setY(tu.p.y))<6)k=Math.min(k,1-.2*(1+.15*card('shield')));return k;}
function nearestEnemy(p,r){let best=null,bd=r;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const d=e.p.distanceTo(p);if(d<bd){bd=d;best=e;}}return best;}
/* ---------- 신규 방어시설 동작 (2026-12-09). 처리하면 true ---------- */
function aimT(tu,e){tu.mdl.root.rotation.y=Math.atan2(e.p.x-tu.p.x,e.p.z-tu.p.z)-Math.PI/2;}
function lob(tu,e,spd,grav,dmg,ex,o){const mz=tu.p.clone().setY(tu.p.y+.7),tg=e.p.clone().setY(e.y+.4),d=tg.clone().sub(mz),T=Math.max(.4,d.length()/spd),v=d.multiplyScalar(1/T);v.y+=grav*T*.5;spawnProj(Object.assign({p:mz,v,kind:'cball',owner:'tur',dmg,grav,life:T+1,r:.22,expl:ex,turret:true,kb:1.6},o||{}));flashAt(mz,'#ffc070',.8,.1);SND.boom();}
function defTick(tu,dt,rng){const m=tu.mult,raid=G.phase==='raid',ty=tu.type;
  if(ty==='watch'){tu.mdl.root.rotation.y+=dt*.2;return true;}
  if(ty==='mg'||ty==='sentry'){const e=nearestEnemy(tu.p,(ty==='mg'?24:30)*rng);if(!e)return true;aimT(tu,e);if(tu.cd>0||!raid)return true;tu.cd=ty==='mg'?.35:.18;
    const a=tu.p.clone().setY(tu.p.y+.55),b=e.p.clone().setY(e.y+.9);beam(a,b,ty==='mg'?'#ffd890':'#9ae0ff',.03,.05);dmgEnemy(e,(ty==='mg'?9:8)*m,{type:'phys',dir:b.clone().sub(a).normalize()});if(Math.random()<.3)SND.shot&&SND.shot();return true;}
  if(ty==='mortar'){const e=nearestEnemy(tu.p,32*rng);if(!e||e.p.distanceTo(tu.p)<4)return true;aimT(tu,e);if(tu.cd>0||!raid)return true;tu.cd=3.2;lob(tu,e,14,14,70*m,3);return true;}
  if(ty==='battery'){const e=nearestEnemy(tu.p,34*rng);if(!e)return true;aimT(tu,e);if(tu.cd>0||!raid)return true;tu.cd=4.5;lob(tu,e,24,6,200*m,3.5,{r:.3,kb:2.4});doShake&&doShake(.25);return true;}
  if(ty==='firetower'){const e=nearestEnemy(tu.p,24*rng);if(!e||tu.cd>0||!raid)return true;tu.cd=1.6;const a=tu.p.clone().setY(tu.p.y+1.6),dir=e.p.clone().setY(e.y+.9).sub(a).normalize();
    spawnProj({p:a,v:dir.multiplyScalar(24),kind:'bolt',elem:'fire',owner:'pl',dmg:28*m,pierce:0,home:2,life:1.6,r:.16});for(const o of EN)if(!o.dead&&o.p.distanceTo(e.p)<2){o.burn=Math.max(o.burn||0,3);o.burnD=Math.max(o.burnD||0,6*m);}return true;}
  if(ty==='frost'){tu.acc=(tu.acc||0)+dt;if(tu.acc<.5)return true;tu.acc=0;for(const e of EN){if(e.dead||e.p.distanceTo(tu.p)>8*rng)continue;e.slowT=Math.max(e.slowT||0,.7);e.slowK=Math.max(e.slowK||0,.45);e.chill=Math.max(e.chill||0,.6);if(raid)dmgEnemy(e,2*m,{type:'magic'});}return true;}
  if(ty==='spire'){if(tu.cd>0||!raid)return true;let e=nearestEnemy(tu.p,20*rng);if(!e)return true;tu.cd=1.4;let a=tu.p.clone().setY(tu.p.y+2.2);const hit=new Set();
    for(let k=0;k<4&&e;k++){hit.add(e);const b=e.p.clone().setY(e.y+.9);bolt(a,b,'#9ae8ff');dmgEnemy(e,45*m*(1-k*.15),{type:'magic'});a=b;let best=null,bd=6;for(const o of EN){if(o.dead||hit.has(o))continue;const d=o.p.distanceTo(e.p);if(d<bd){bd=d;best=o;}}e=best;}SND.zap();return true;}
  if(ty==='meteor'){if(tu.pend){tu.pend.t-=dt;if(tu.pend.t<=0){const c=tu.pend.p;explode(c,3,180*m,{enemies:true});flashAt(c.clone().setY(1),'#fff0a0',4,.25);doShake&&doShake(.3);SND.boom();tu.pend=null;}return true;}
    if(tu.cd>0||!raid)return true;const e=nearestEnemy(tu.p,30*rng);if(!e)return true;tu.cd=6;const c=e.p.clone().setY(.3);tu.pend={p:c,t:.9};beam(c.clone().setY(24),c,'#e8dcff',.2,.9);flashAt(c,'#b8a0ff',1.6,.9);return true;}
  if(ty==='sapling'){tu.acc=(tu.acc||0)+dt;tu.rt=(tu.rt||0)-dt;if(tu.acc>1){tu.acc=0;const [cx,,cz]=[tu.x,tu.y,tu.z];for(let y=0;y<NY;y++)for(let z=cz-8;z<=cz+8;z++)for(let x=cx-8;x<=cx+8;x++)if(W.inC(x,y,z)){const i=W.ci(x,y,z);if(W.CMAT[i]&&W.CHP[i]<W.CMAX[i])W.CHP[i]=Math.min(W.CMAX[i],W.CHP[i]+W.CMAX[i]*.03);}}
    if(raid&&tu.rt<=0){tu.rt=5;for(const e of EN)if(!e.dead&&e.p.distanceTo(tu.p)<6*rng){e.rootT=Math.max(e.rootT||0,1.2);burst(e.p.clone().setY(.3),['#466333','#6ae07c'],6,2,.08,.6);}}return true;}
  if(ty==='sky'){if(tu.cd>0||!raid)return true;const e=nearestEnemy(tu.p,40*rng);if(!e)return true;tu.cd=5;const c=e.p.clone().setY(e.y+.5);beam(c.clone().setY(30),c,'#80f0ff',.35,.35);beam(c.clone().setY(30),c,'#ffffff',.12,.3);explode(c,2.5,260*m,{enemies:true});flashAt(c,'#80f0ff',3,.2);SND.zap();return true;}
  return false;}
function watchK(tu){for(const w of TUR.values())if(w!==tu&&w.type==='watch'&&w.p.distanceTo(tu.p)<6)return 1.2;return 1;}
function updTurrets(dt){for(const tu of TUR.values()){VX.tick(tu.mdl,G.time);tu.cd-=dt;const fl=floorOf(tu.y*CS),rng=(1+[0,.1,.25][fl])*watchK(tu);if(defTick(tu,dt,rng))continue;
    if(tu.type==='cannon'){const e=nearestEnemy(tu.p,22*rng);if(e){tu.mdl.root.rotation.y=Math.atan2(e.p.x-tu.p.x,e.p.z-tu.p.z)-Math.PI/2;if(tu.cd<=0&&G.phase==='raid'){tu.cd=2;const acc=fl===0?.6:1,tg=e.p.clone().setY(e.y+.6).add(new V3(rnd(-acc,acc),0,rnd(-acc,acc))),mz=tu.p.clone();
        const d=tg.clone().sub(mz),T=d.length()/22,v=d.multiplyScalar(1/T);v.y+=6*T*.5;spawnProj({p:mz,v,kind:'cball',owner:'tur',dmg:60*tu.mult,grav:6,life:T+1,r:.2,expl:2,turret:true,kb:1.4,fire:card('incen')>0});flashAt(mz,'#ffc070',.8,.1);SND.boom();}}}
    else if(tu.type==='rail'){const e=nearestEnemy(tu.p,30*rng);if(e){tu.mdl.root.rotation.y=Math.atan2(e.p.x-tu.p.x,e.p.z-tu.p.z)-Math.PI/2;if(tu.cd<=0&&G.phase==='raid'){tu.cd=1.5;const a=tu.p.clone(),d=e.p.clone().setY(e.y+.9).sub(a).normalize(),b=a.clone().addScaledVector(d,30*rng);
        beam(a,b,'#40f0d0',.12,.18);for(const o of EN){if(o.dead)continue;const c=o.p.clone().setY(o.y+.9),t=c.clone().sub(a).dot(d);if(t>0&&c.distanceTo(a.clone().addScaledVector(d,t))<.8)dmgEnemy(o,120*tu.mult,{type:'magic',dir:d});}SND.zap();}}}
    else if(tu.type==='barrier'){tu.acc=(tu.acc||0)+dt;for(const e of EN)if(!e.dead&&e.p.distanceTo(tu.p)<6)e.slowT=.3;if(tu.acc>1){tu.acc=0;const [cx,cy,cz]=[tu.x,tu.y,tu.z];for(let y=0;y<NY;y++)for(let z=cz-12;z<=cz+12;z++)for(let x=cx-12;x<=cx+12;x++)if(W.inC(x,y,z)){const i=W.ci(x,y,z);if(W.CMAT[i]&&W.CHP[i]<W.CMAX[i]&&Math.hypot(x-cx,z-cz)<12)W.CHP[i]=Math.min(W.CMAX[i],W.CHP[i]+2*(1+.15*card('shield')));}}}
    else if(tu.type==='summon'){tu.golems=tu.golems.filter(g=>!g.dead);const want=2+card('smore');tu.rc=(tu.rc||0)-dt;if(tu.golems.length<want&&tu.rc<=0){tu.rc=20*(1-.15*card('scd'));tu.golems.push(addSummon('golem',tu.p.clone().setY(0).add(new V3(rnd(-1,1),0,rnd(-1,1))),300*tu.mult,15,tu.p));}}}
  for(let i=SUMMONS.length;i--;){const s=SUMMONS[i];if(s.hp<=0&&!s.dead){s.dead=true;burst(s.p.clone().setY(1),s.kind==='golem'?['#6a635b','#7e756b','#a868ff']:['#3a532b','#466333','#6ae07c'],18,3,.1,1,14);VX.free(s.mdl);}
    if(s.dead){SUMMONS.splice(i,1);continue;}const home=s.home||pl.p,e=nearestEnemy(s.p,10);let mv=false;
    if(e){const d=e.p.clone().sub(s.p).setY(0),L=d.length();s.yaw=Math.atan2(d.x,d.z);if(L>1.1){s.p.addScaledVector(d.normalize(),1.8*dt);mv=true;}else{s.cd-=dt;if(s.cd<=0){s.cd=1;dmgEnemy(e,s.dmg,{type:'phys',dir:d});s.sw=.3;}}}
    else{const d=home.clone().sub(s.p).setY(0),L=d.length();if(L>2.5){s.p.addScaledVector(d.normalize(),2*dt);s.yaw=Math.atan2(d.x,d.z);mv=true;}}
    s.ph+=dt*(mv?7:0);s.mdl.root.position.set(s.p.x,Math.abs(Math.sin(s.ph))*.05,s.p.z);s.mdl.root.rotation.set(s.sw>0?-.4:0,s.yaw,mv?Math.sin(s.ph)*.06:0);s.sw-=dt;VX.tick(s.mdl,G.time);}}
function addSummon(kind,p,hp,dmg,home){const mdl=VX.prop(kind,2);mdl.root.position.copy(p);S.add(mdl.root);const s={kind,p:p.clone(),hp:hp*(1+.2*card('shp')),dmg,mdl,yaw:0,ph:0,cd:1,home,dead:false};SUMMONS.push(s);burst(p.clone().setY(.5),kind==='golem'?ECOL.arcane:ECOL.life,16,3,.08,.8,-1);return s;}
/* ---------- 건설 (B): 미리보기 → 설치. 받침 없으면 못 놓음 ---------- */
const BUILD={on:false,sel:0,rot:0,tool:'place',ghost:null,cells:null,ok:false,why:''};
const ghostMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(CS*1.01,CS*1.01,CS*1.01),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,depthWrite:false}),200);ghostMesh.count=0;ghostMesh.frustumCulled=false;S.add(ghostMesh);
function buildItems(){const out=[{kind:'block',m:'wood',n:'나무 블록'},{kind:'block',m:'stone',n:'돌 블록'},{kind:'block',m:'iron',n:'철 블록'}];G.structs.forEach((s,i)=>out.push({kind:'struct',i,s,n:s.bp.n}));return out;}
function placementCells(it,hit){if(!hit)return null;const n=W.FACEN[hit.face]||[0,1,0];let bx=hit.cx+(hit.ground?0:n[0]),by=hit.ground?0:hit.cy+n[1],bz=hit.cz+(hit.ground?0:n[2]);
  if(hit.ground){const p=hit.p;const c=W.toCell(p);bx=c[0];bz=c[2];by=0;}
  const yaw=pl.yaw+BUILD.rot*Math.PI/2,fx=Math.round(-Math.sin(yaw)),fz=Math.round(-Math.cos(yaw)),along=Math.abs(fx)>Math.abs(fz)?[0,1]:[1,0],face=Math.abs(fx)>Math.abs(fz)?[Math.sign(fx),0]:[0,Math.sign(fz)];
  const dir=face[1]>0?0:face[0]>0?1:face[1]<0?2:3,out=[];
  if(it.kind==='block')return [[bx,by,bz,it.m,0,0]];
  const s=it.s,bp=s.bp,rows=bp.rows.length,cols=Math.max(...bp.rows.map(r=>r.length));
  if(bp.place==='turret'){for(let dz=0;dz<2;dz++)for(let dx=0;dx<2;dx++)out.push([bx+dx,by,bz+dz,'tbase',0,0]);return out;}
  for(const [r,c,sym,mat] of s.cells){const off=c-Math.floor(cols/2);
    if(bp.place==='wall')out.push([bx+along[0]*off,by+(rows-1-r),bz+along[1]*off,mat,0,0]);
    else if(bp.place==='floor'||bp.place==='trap'){const ro=r-Math.floor(rows/2);out.push([bx+along[0]*off+face[0]*ro,by,bz+along[1]*off+face[1]*ro,mat,bp.place==='trap'?FL.trap:0,bp.place==='trap'?(bp.trapK||0):0]);}
    else if(bp.place==='stairs'){out.push([bx+face[0]*c,by+(rows-1-r),bz+face[1]*c,mat,0,dir]);}}
  if(bp.place==='stairs'){// 각 열의 맨 위 칸을 계단 모양으로
    const top={};for(const q of out){const k=q[0]+','+q[2];if(!top[k]||q[1]>top[k][1])top[k]=q;}for(const k in top)top[k][4]|=FL.stair;}
  return out;}
function validate(cells,it){if(!cells||!cells.length)return [false,'놓을 곳 없음'];for(const [x,y,z] of cells){if(!W.inC(x,y,z))return [false,'건설 구역 밖'];if(W.CMAT[W.ci(x,y,z)])return [false,'칸이 차 있음'];
    const c=W.cellCenter(x,y,z);if(Math.abs(c.x-pl.p.x)<.55&&Math.abs(c.z-pl.p.z)<.55&&c.y+CS*.5>pl.p.y&&c.y-CS*.5<pl.p.y+1.7)return [false,'몸이랑 겹침'];
    for(const e of EN)if(!e.dead&&Math.abs(c.x-e.p.x)<.6&&Math.abs(c.z-e.p.z)<.6&&y<4)return [false,'적이 있음'];}
  if(it.kind==='struct'&&it.s.bp.place==='turret'){const [x,y,z]=cells[0];if(y>0)for(const [a,b,c] of cells)if(!W.CMAT[W.ci(a,b-1,c)])return [false,'포탑 아래가 비었음'];return [true,''];}
  if(!W.canSupport(cells.map(c=>[c[0],c[1],c[2],c[3]])))return [false,'받침 없음 — 아래 기둥·벽이 받쳐야 해요'];
  if(it.kind==='block'){const cost=cells[0][1]>=18?2:1;if((G.inv[it.m]||0)<cost)return [false,D.MAT[it.m].n+' 부족'];}
  else if(cells.some(c=>c[1]>=12)){const need=Math.ceil(cells.length*.5);if((G.inv.wood||0)<need)return [false,'고층 건설비 +50%: 나무 '+need+' 필요'];}
  if(it.kind!=='block'){const c=stampCost(it.s);for(const m in c)if((G.inv[m]||0)<c[m])return [false,'도장 재료 부족: '+D.MAT[m].n+' '+c[m]];}
  return [true,''];}
function stampCost(s){const c={};for(const q of s.cells){const m=q[3];if(D.MAT[m]&&!D.MAT[m].special)c[m]=(c[m]||0)+1;}return c;}
function cellHP(m,mult,bonus){let hp=D.MAT[m].hp*mult*(1+(bonus||0));if(m==='stone')hp*=1+.12*card('mason');if(m==='iron'||m==='steel')hp*=1+.1*card('smith');if(m==='wood')hp*=1+.12*card('bind');return hp;}
function doPlace(){const it=buildItems()[BUILD.sel];if(!it||!BUILD.ok)return SND.no();const cells=BUILD.cells;
  if(it.kind==='block'){const [x,y,z,m]=cells[0];G.inv[m]-=y>=18?2:1;W.setCell(x,y,z,m,cellHP(m,1),y>=18?FL.high:0,0,0);}
  else{const s=it.s,bp=s.bp;if(cells.some(c=>c[1]>=18))G.inv.wood-=Math.ceil(cells.length*.5);{const c=stampCost(s);for(const m in c)G.inv[m]-=c[m];}
    if(bp.place==='turret'){const [x,y,z]=cells[0],tot=s.cells.reduce((a,c)=>a+(D.MAT[c[3]]?D.MAT[c[3]].hp:30),0)*s.mult;addTurret(bp.place==='turret'?bp.tur:'cannon',x,y,z,tot,s.mult);}
    else{const at={};s.cells.forEach(([r,c,sym,m])=>at[r+','+c]=m);
      cells.forEach((q,k)=>{const [r,c,sym,m]=s.cells[k],nb=[[r+1,c],[r-1,c],[r,c+1],[r,c-1]].map(([a,b])=>at[a+','+b]).filter(Boolean);let fl=q[4]||0,bonus=0;
        if(m==='stone')bonus+=Math.min(.2,nb.filter(x=>x==='stone').length*.05);if((m==='iron'||m==='steel')&&nb.includes('stone'))fl|=FL.feStone;if(m==='wood'&&nb.includes('lava'))fl|=FL.burn;if(m==='mirror'&&nb.some(x=>x==='iron'||x==='steel'))fl|=FL.mirFe;
        if(m==='wood'&&s.woodBlob>=3)fl|=FL.cheap;if(s.trait)fl|=FL[s.trait.id];if(G.evos.magma&&(m==='iron'||m==='steel'))fl|=FL.magma;if(G.evos.living&&m==='wood')fl|=FL.living;if(q[1]>=18)fl|=FL.high;
        W.setCell(q[0],q[1],q[2],m,cellHP(m,s.mult,bonus),fl,q[5],0);});}
    s.placed=(s.placed||0)+1;}
  SND.place();UI().refreshBuild();}
FL.mirFe=2048;FL.door=4096;
function doRemove(hit){if(!hit||hit.ground||!W.inC(hit.cx,hit.cy,hit.cz))return;const i=W.ci(hit.cx,hit.cy,hit.cz),m=W.CMATS[W.CMAT[i]];if(!m||m==='core')return;const sid=W.CSID[i];if(W.CFL[i]&FL.fort){UI().toast('요새 칸은 철거할 수 없어요');SND.no();return;}
  if(sid&&TUR.has(sid)){removeTurret(TUR.get(sid));return;}if(D.MAT[m]&&Math.random()<.5)G.inv[m]=(G.inv[m]||0)+1;W.breakCell(hit.cx,hit.cy,hit.cz,true);SND.place();}
function doRepair(){const {o,d}=aimRay(0),hit=W.rayGrid(o,d,4.5);if(!hit||hit.ground||!W.inC(hit.cx,hit.cy,hit.cz))return false;const i=W.ci(hit.cx,hit.cy,hit.cz),m=W.CMATS[W.CMAT[i]];if(!m||m==='core')return false;
  const sid=W.CSID[i];if(sid&&TUR.has(sid)){const tu=TUR.get(sid);if(tu.hp>=tu.max)return false;if((G.inv.iron||0)<2){UI().toast('철 2개 필요');return false;}G.inv.iron-=2;tu.hp=tu.max;SND.place();UI().toast('포탑 수리');return true;}
  if(W.CHP[i]>=W.CMAX[i])return false;const pay=D.MAT[m]&&!D.MAT[m].special?m:'wood',free=(W.CFL[i]&FL.cheap)&&Math.random()<.5;
  if(!free){if((G.inv[pay]||0)<1){UI().toast(D.MAT[pay].n+' 1개 필요');SND.no();return false;}G.inv[pay]--;}W.repairCell(hit.cx,hit.cy,hit.cz);burst(W.cellCenter(hit.cx,hit.cy,hit.cz),['#ffe08a','#ffffff'],8,2,.05,.4,0);SND.place();UI().toast('수리'+(free?' (나무 덩어리: 무료)':''));return true;}
function updGhost(){if(!BUILD.on||G.phase==='menu'){ghostMesh.count=0;return;}const {o,d}=aimRay(0);let hit=W.rayGrid(o,d,8);if(hit&&hit.ground)hit.p=o.clone().addScaledVector(d,hit.t);
  if(BUILD.tool==='remove'){ghostMesh.count=0;if(hit&&!hit.ground&&W.inC(hit.cx,hit.cy,hit.cz)){const m4=new THREE.Matrix4().setPosition(W.cellCenter(hit.cx,hit.cy,hit.cz));ghostMesh.setMatrixAt(0,m4);ghostMesh.count=1;ghostMesh.material.color.set('#ff6050');ghostMesh.instanceMatrix.needsUpdate=true;}BUILD.hit=hit;return;}
  const it=buildItems()[BUILD.sel];const cells=placementCells(it,hit);BUILD.cells=cells;const [ok,why]=it?validate(cells,it):[false,'고를 것 없음'];BUILD.ok=ok&&G.phase==='build';BUILD.why=G.phase!=='build'&&ok?'설치는 빌드 시간에만':why;
  ghostMesh.count=0;if(cells){const m4=new THREE.Matrix4();cells.slice(0,200).forEach((c,k)=>{m4.setPosition(W.cellCenter(c[0],c[1],c[2]));ghostMesh.setMatrixAt(k,m4);});ghostMesh.count=Math.min(200,cells.length);ghostMesh.instanceMatrix.needsUpdate=true;ghostMesh.material.color.set(BUILD.ok?'#7ad06a':'#e05a48');}}
/* ---------- 웨이브: 예산 · 테마 · 방향 (기획서 10장). 예고는 항상 정확 ---------- */
let runSeed=1;const srand=()=>((runSeed=(runSeed*16807)%2147483647)/2147483647);
function planWave(w){const order=['swarm','swarm','order','range','siege','swarm','order'],themes=['swarm','order','range','siege','mix'];let theme=w<=7?order[w-1]:themes[Math.floor(srand()*5)];
  const dirs=[];const n=D.dirCount(w);for(let i=0;i<n;i++)dirs.push(i);let bud=D.budget(w);const list=[];
  if(w===D.BOSS_W){list.push({type:'paladin'});bud=Math.round(bud*.5);}if(w===D.MAXW){for(const b of ['warrior','hmage','saint','rogue'])list.push({type:b});bud=Math.round(bud*.5);}
  const wt=D.THEMES[theme].w,ty=Object.keys(wt).filter(t=>!(D.EN[t].minW>D.waveP(w)));
  while(bud>0){let r=srand()*ty.reduce((a,t)=>a+wt[t],0),pick=ty[0];for(const t of ty){r-=wt[t];if(r<=0){pick=t;break;}}if(D.EN[pick].cost>bud){if(bud>=1){list.push({type:'adv'});bud-=1;continue;}break;}list.push({type:pick});bud-=D.EN[pick].cost;}
  const q=D.waveP(w),elites=q>=3?1+Math.floor(q/6):0;const cand=list.filter(x=>!D.EN[x.type].boss&&!D.EN[x.type].siege);for(let i=0;i<elites&&cand.length;i++)cand.splice(Math.floor(srand()*cand.length),1)[0].elite=1;
  list.forEach(x=>{x.t=D.EN[x.type].boss?(D.EN[x.type].boss===1?12:15+Math.random()*3):srand()*30;x.dir=dirs[Math.floor(srand()*dirs.length)];});list.sort((a,b)=>a.t-b.t);
  const counts={};list.forEach(x=>counts[x.type]=(counts[x.type]||0)+1);return {w,theme,themeN:D.THEMES[theme].n,dirs,list,counts,elites};}
let spawnQ=[],raidT=0;
function beginBuild(){G.phase='build';G.timer=G.wave===1?90:45;G.plan=planWave(G.wave);spawnNests();UI().phase();UI().save();}
function beginRaid(){if(G.phase!=='build')return;G.phase='raid';raidT=0;ambT=14+Math.random()*8;ambN=0;G.amb=null;spawnQ=G.plan.list.slice();UI().phase();UI().banner(G.wave+'웨이브 — '+G.plan.themeN,'#ffc040');if(Bench.isOpen())Bench.close();BUILD.on=false;UI().refreshBuild();}
function ambush(){const pool=G.plan.list.map(x=>x.type).filter(t=>!D.EN[t].boss&&!D.EN[t].siege&&!D.EN[t].tunnel&&!D.EN[t].back),k=Math.min(5,2+Math.floor(D.waveP(G.wave)/5)),a=Math.random()*Math.PI*2,R=35;
  for(let i=0;i<k;i++){const t=pool.length?pool[(Math.random()*pool.length)|0]:'adv',e=spawnEnemy(t,0,false),aa=a+rnd(-.12,.12),rr=R+rnd(0,3);e.p.set(Math.sin(aa)*rr,0,Math.cos(aa)*rr);e.yaw=Math.atan2(-e.p.x,-e.p.z);e.amb=1;}
  const deg=((Math.atan2(Math.sin(a),-Math.cos(a))*180/Math.PI)+360)%360,nm=['북','북동','동','남동','남','남서','서','북서'][Math.round(deg/45)%8];
  G.amb={x:Math.sin(a)*R,z:Math.cos(a)*R,t:7,nm,k};UI().banner('기습! '+nm+'쪽에서 '+k+'마리','#ff7050');tn(330,.2,.14,'square');setTimeout(()=>tn(250,.3,.14,'square'),220);}
let ambT=0,ambN=0;
function updRaid(dt){raidT+=dt;while(spawnQ.length&&spawnQ[0].t<=raidT){const q=spawnQ.shift();spawnEnemy(q.type,q.dir,q.elite);}
  ambT-=dt;if(ambT<=0&&ambN<Math.min(4,1+Math.floor(D.waveP(G.wave)/4))&&(spawnQ.length||EN.filter(e=>!e.dead).length>2)){ambT=20+Math.random()*14;ambN++;ambush();}
  if(!spawnQ.length&&!EN.some(e=>!e.dead&&!e.guard))endRaid();}
function endRaid(){chan=null;G.phase='settle';G.timer=1.6;UI().phase();// 바닥 재료가 코어로 빨려 들어감
  for(const p of PICK)p.fly=true;const qw=D.waveP(G.wave),inc={wood:Math.round(6+qw),stone:4+Math.floor(qw/2),iron:2+Math.floor(qw/3)};for(const k in inc)G.inv[k]=(G.inv[k]||0)+inc[k];UI().toast(`정산: 나무 +${inc.wood} · 돌 +${inc.stone} · 철 +${inc.iron}`);
  for(const l of LADDERS){if(l.mdl&&!l.dead)VX.free(l.mdl);}LADDERS.length=0;}
function updPicks(dt){for(let i=PICK.length;i--;){const p=PICK[i];p.t=(p.t||0)+dt;if(p.kind==='mat'){p.mesh.rotation.y+=dt*3;p.mesh.position.y=.25+Math.sin(p.t*4)*.06;}
    const near=p.mesh.position.distanceTo(pl.p.clone().setY(p.mesh.position.y))<1.3;
    if(p.fly||near){const tg=p.fly?new V3(0,1.5,0):pl.p.clone().setY(1);p.mesh.position.lerp(tg,Math.min(1,dt*(p.fly?4:8)));if(p.mesh.position.distanceTo(tg)<.4){collect(p);PICK.splice(i,1);}}}}
function collect(p){if(p.kind==='mat'){G.inv[p.m]=(G.inv[p.m]||0)+p.amt;G.meta.codex.mat[p.m]=1;S.remove(p.mesh);p.mesh.material.dispose();}else{VX.free(p.mdl);G.stats.chests++;UI().chest(p.t);}}
let autoT=null;// 3인칭 자동 사격 목표
const DOOR={open:false,cells:[]};// 성문: 열면 칸을 비우고 체력 기억, 닫으면 되돌림 (부서진 칸은 안 돌아옴)
function doorNear(){if(!DOOR.cells.length||pl.p.y>1)return false;const [cx,,cz]=W.toCell(pl.p);return DOOR.cells.some(c=>Math.abs(c.x-cx)<=3&&Math.abs(c.z-cz)<=4);}
function useDoor(force){if(!force&&!doorNear())return false;const C=W.CMAT;
  // 열 때 칸의 재료·최대 체력·플래그·틀을 기억 → 닫을 때 그대로 되돌림 (부서진 칸은 안 돌아옴)
  if(!DOOR.open){for(const c of DOOR.cells){const i=W.ci(c.x,c.y,c.z);c.hp=C[i]&&(W.CFL[i]&FL.door)?W.CHP[i]:0;if(c.hp){c.m=C[i];c.max=W.CMAX[i];c.fl=W.CFL[i];c.tp=W.CVOX.get(i)||null;W.setCell(c.x,c.y,c.z,null);}}}
  else{for(const c of DOOR.cells){const i=W.ci(c.x,c.y,c.z);if(c.hp&&!C[i]){W.setCell(c.x,c.y,c.z,W.CMATS[c.m],c.max,c.fl,0,0);W.CHP[i]=c.hp;if(c.tp){W.CVOX.set(i,c.tp);W.restamp(c.x,c.y,c.z);}}}unstick(pl.p);}
  DOOR.open=!DOOR.open;SND.mag();UI().toast(DOOR.open?'문 열림':'문 닫힘');return true;}
/* ---------- 시작 요새 ---------- */
function starterFort(){if(window.FORT)return FORT.build(...FORT.start());DOOR.open=false;DOOR.cells.length=0;W.clearAll();W.placeCore();const a=18,b=37,H=5;
  for(let y=0;y<H;y++)for(let z=a;z<=b;z++)for(let x=a;x<=b;x++){const edge=x===a||x===b||z===a||z===b;if(!edge)continue;const gate=z===b&&x>=26&&x<=29&&y<H-1,frame=z===b&&(((x===25||x===30)&&y<H)||(x>=26&&x<=29&&y===H-1)),m=gate?'wood':frame?'iron':'stone';W.setCell(x,y,z,m,D.MAT[m].hp,gate?FL.door:0,0,0);if(gate)DOOR.cells.push({x,y,z,hp:0});}
  for(let x=a+1;x<b;x++)for(let z=b-2;z<b;z++)W.setCell(x,H-1,z,'wood',D.MAT.wood.hp,0,0,0);// 남쪽 성벽 안쪽 통로
  for(let k=0;k<H;k++){const x=a+H-k;for(let y=0;y<k;y++)W.setCell(x,y,b-3,'wood',D.MAT.wood.hp,0,0,0);W.setCell(x,k,b-3,'wood',D.MAT.wood.hp,FL.stair,3,0);}// 계단: 안쪽(x=a+H)에서 성벽 쪽으로 올라가 통로 높이(H-1)까지
  const st=(x,y,z)=>W.setCell(x,y,z,'stone',D.MAT.stone.hp,0,0,0),T=[[a,a],[b-1,a],[a,b-1],[b-1,b-1]];
  for(let k=a+2;k<=b-2;k++){if(k%2)continue;for(const [x,z] of [[k,a],[k,b],[a,k],[b,k]]){if(z===b&&x>=24&&x<=31)continue;st(x,H,z);}}// 성가퀴
  for(const [tx,tz] of T){for(let y=0;y<H+3;y++)for(let dz=0;dz<2;dz++)for(let dx=0;dx<2;dx++)st(tx+dx,y,tz+dz);const ox=tx===a?tx:tx+1,oz=tz===a?tz:tz+1;st(ox,H+3,oz);}// 모서리 탑
  if(window.ENV){ENV.clearTorches();for(const [tx,tz] of T)ENV.addTorch(tx===a?tx+1:tx,H+3,tz===a?tz+1:tz);ENV.addTorch(25,H,b);ENV.addTorch(30,H,b);}
  W.recomputeSupport();}
/* ---------- 새 판 ---------- */
function newRun(){runSeed=(Date.now()%2147483646)+1;clearNests();for(const e of EN)if(!e.dead)VX.free(e.mdl);EN.length=0;for(const q of DYING)VX.free(q.e.mdl);DYING.length=0;for(const t of [...TUR.values()])removeTurret(t);for(const s of SUMMONS)VX.free(s.mdl);SUMMONS.length=0;
  for(const p of PICK){if(p.mdl)VX.free(p.mdl);else S.remove(p.mesh);}PICK.length=0;for(let i=PR.length;i--;)killProj(i);
  const m=G.meta;Object.assign(G,{phase:'build',wave:1,lean:[],lv:1,xp:0,cards:{},evos:{},cardRerolls:1+(m.u.reroll||0),ult:null,ultG:0,weapons:[],cur:0,bpBlank:new Set([...D.START_PARTS.map(id=>id+'@1'),'wall@1','pillar@1','floor@1','stairs@1']),bpItems:D.START_ITEMS.map(x=>Object.assign({},x)),legSheets:{},hold:[],structs:[],stats:{kills:0,perfects:0,bossKills:0,chests:0},won:false});
  for(const k of D.META)if(k.bp&&m.u[k.id])G.bpBlank.add(k.bp.includes('@')?k.bp:k.bp+'@1');for(const id of D.DEF_START||[])G.bpBlank.add(id+'@1');starterParts();
  G.hyb=false;G.inv=Object.assign({},D.START_INV);const sm=1+.5*(m.u.startmat||0);for(const k in G.inv)G.inv[k]=Math.round(G.inv[k]*sm);
  G.core.max=Math.round(500*(1+.15*(m.u.corehp||0)));G.core.hp=G.core.max;starterFort();{const s=window.FORT?FORT.spawn():[0,0,2.6];pl.p.set(s[0],s[1],s[2]);}pl.yaw=Math.PI;pl.pitch=-.05;pl.hp=pl.max;pl.down=0;equip(0);beginBuild();}
return {useNest,nestNear,updNests,NESTS,NT,get chan(){return chan;},G,pl,EN,PR,TUR,SUMMONS,LADDERS,PICK,ZONES,BUILD,ELEMS,MAGIC,keys,SND,audio,equip,makeWeapon,rebuildWeapons,tickWeapon,SPR,rangeK,newPart,partBy,bodyModel,applyAmmo,stampCost,fire,reload,hurtPlayer,dmgEnemy,explode,kill,spawnEnemy,spawnProj,beam,bolt,burst,flashAt,doShake,hitstop,ECOL,
 thinkE,animE,updProj,updTurrets,updZones,updPicks,updFx,FX_N:()=>BEAMS.length+FLASH.length,updRaid,updGhost,beginBuild,beginRaid,endRaid,planWave,newRun,starterFort,doPlace,doRemove,doRepair,buildItems,addTurret,removeTurret,addSummon,cellHP,floorOf,heroTier,
 aimRay,muzzleWorld,vk,flash,useDoor,doorNear,DOOR,get autoT(){return autoT;},set autoT(v){autoT=v;},get flT(){return flT;},set flT(v){flT=v;},get VM(){return VM;},vmG,handG,sparkle,moveP,hitP,card,leanCount,xpNeed,gainXP,
 get mL(){return mL;},set mL(v){mL=v;},get mR(){return mR;},set mR(v){mR=v;},get adsT(){return adsT;},set adsT(v){adsT=v;},get jumpQ(){return jumpQ;},set jumpQ(v){jumpQ=v;},
 get mdx(){return mdx;},set mdx(v){mdx=v;},get mdy(){return mdy;},set mdy(v){mdy=v;},get freeLook(){return freeLook;},set freeLook(v){freeLook=v;},get mx(){return mx;},set mx(v){mx=v;},
 shake,tierOfWave,get raidT(){return raidT;},get spawnQ(){return spawnQ;},set spawnQ(v){spawnQ=v;},setRunSeed:v=>{runSeed=v;},getRunSeed:()=>runSeed,TURmap:TUR,sidNext:()=>sidN,setSid:v=>{sidN=v;}};})();
