/* 게임 본체: 플레이어 · 무기 · 탄 · 적 · 웨이브 · 포탑 · 건설 · 드랍. 화면 UI/카드/궁극기/메타는 sys.js */
window.GM=(function(){'use strict';
const D=window.D,{V3,clamp,lerp,rnd,TOUCH,HS,S,cam,VS_,vmCam,CS,NX,NY,NZ,F,FL}=W;
const $=id=>document.getElementById(id),UI=()=>window.UI;
/* ---------- 판 상태 ---------- */
const G={phase:'menu',wave:1,timer:0,core:{hp:500,max:500},inv:{},lean:[],lv:1,xp:0,cards:{},evos:{},cardRerolls:1,ult:null,ultG:0,weapons:[null,null,null,null],cur:0,
 bpBlank:new Set(D.START_BP),bpItems:[],legSheets:{},structs:[],stats:{kills:0,perfects:0,bossKills:0,chests:0},meta:null,plan:null,ts:1,pause:0,hitstop:0,hsCool:0,opts:{shake:.7,calm:matchMedia('(prefers-reduced-motion: reduce)').matches?1:0,nums:1,fx:1,autofire:0},time:0,won:false};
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
  {const R=Math.hypot(p.x,p.z);if(R>84){p.x*=84/R;p.z*=84/R;}}/* 평지 반경 86m 안 (상자 최대 72m) */if(p.y<0){p.y=0;pl.vy=0;pl.gr=true;}}
function hurtPlayer(d,src,k){if(pl.down>0||G.phase==='menu')return;if(pl.out)d*=k==='m'?D.AIR.dmgM:D.AIR.dmgR;/* 성 밖: 근접 1.5배, 원거리(투사체, 폭발) 2배 */const d0=d;if(chan){chan=null;UI().toast('맞아서 상자 열기가 끊겼어요');}
  if(src&&!pl.out){const o=new V3(src.x,1.2,src.z),t=new V3(pl.p.x,pl.p.y+1.1,pl.p.z),v=t.clone().sub(o),L=v.length();if(L>1.6){v.divideScalar(L);const h=W.rayGrid(o,v,L-.4);if(h&&!h.ground&&W.inC(h.cx,h.cy,h.cz)){const ci=W.ci(h.cx,h.cy,h.cz),m=W.CMATS[W.CMAT[ci]];if(m&&m!=='core'){const ab=d*AG.cover;d-=ab;hitStruct(h.cx,h.cy,h.cz,ab*AG.wallX,'phys');if(!G.coverTip){G.coverTip=1;UI().toast('엄폐 — 성벽이 피해 절반을 대신 받아요 (성벽이 닳아요)');}}}}}
  pl.hp-=d;pl.hurtT=0;HFX.hurt(d,src,d0-d);if(pl.hp<=0){pl.hp=0;pl.down=5;UI().banner('쓰러짐 — 5초 뒤 코어 옆에서 일어나요','#e05a48');}}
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
function equip(i){const w=G.weapons[i];if(!w)return;G.cur=i;if(VM){if(typeof Feel!=='undefined'&&Feel.holster)Feel.holster(VM);else VX.free(VM);VM=null;}// 든 무기는 내리는 동작 뒤 풀림 (feel.js)for(const s of sparkle)vmG.remove(s);sparkle=[];
  const g4=w.kind==='gun'&&w.vm&&window.GUN3D;VM=g4?gunVM(w):VX.weapon(w.id,w.t,w.mats);const pr=VM.pr,len=g4?VM.len:VX.WMOD[w.id][1],att=g4?{tip:VM.tip}:VX.attach(VM,w);
  if(w.kind==='magic'){VM.root.rotation.set(-1.25,0,.1);const s=.62/len;VM.root.scale.setScalar(s);VM.root.position.set(.02,-.12,-.08);w.tip=att.tip;}
  else{VM.root.rotation.set(0,Math.PI/2,0);const s=Math.min(1,.5/len)*(w.id==='pistol'?.85:1);VM.root.scale.setScalar(s);VM.root.position.set(0,-.005,w.id==='pistol'?-.1:len*s*.22);w.tip=att.tip;}
  vmG.add(VM.root);// 완벽 무기 표시는 feel.js (무광 조각, 반짝이 없음)
  handMat.color.setHex(SLEEVE[heroTier()]);pl.reload=0;pl.spin=0;UI().refreshSlots();}
const muzzleWorld=()=>{if(!VM)return cam.position.clone();const w=G.weapons[G.cur],p=w.tip.clone();VM.root.updateMatrixWorld(true);VM.g.localToWorld(p);
  // 무기 장면 좌표 → 월드: 카메라 기준으로 옮김 + 두 카메라 시야각 차이 보정 (화면에 보이는 총구 자리에서 나가게)
  p.applyMatrix4(new THREE.Matrix4().copy(vmCam.matrixWorldInverse));const k=Math.tan(cam.fov*Math.PI/360)/Math.tan(vmCam.fov*Math.PI/360);p.x*=k;p.y*=k;cam.updateMatrixWorld();return cam.localToWorld(p);};
/* ---------- 효과음 ---------- */
let AC=null;function audio(){if(AC){if(AC.state==='suspended')AC.resume();return;}try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}
function nz(dur,f,v,q,type){if(!AC)return;const n=Math.floor(AC.sampleRate*dur),b=AC.createBuffer(1,n,AC.sampleRate),dd=b.getChannelData(0);for(let i=0;i<n;i++)dd[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6);const s=AC.createBufferSource();s.buffer=b;const fl=AC.createBiquadFilter();fl.type=type||'lowpass';fl.frequency.value=f;fl.Q.value=q||.7;const g=AC.createGain();g.gain.value=v;s.connect(fl);fl.connect(g);g.connect(AC.destination);s.start();}
function tn(f,dur,v,type){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+dur);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur);}
const SND={shot:()=>{nz(.05,3000,.3,1.3,'bandpass');nz(.2,900,.35);tn(90,.1,.2);},mag:()=>{tn(880,.12,.08,'triangle');tn(1320,.1,.05,'triangle');},hit:(c,k,ar,kl)=>{if(!AC)return;const t=AC.currentTime;if(kl&&t-(SND._k||0)>=.05){SND._k=t;tn(520,.05,.05,'square');setTimeout(()=>tn(780,.07,.045,'square'),45);}if(t-(SND._h||0)<.05)return;SND._h=t;k=k||1;/* 히트음: 큰 피해일수록 낮게 0.85~1.25 · 50ms 안 반복 금지 · 크리 +5반음 틱 · 장갑 금속음 · 처치 두 음 (Xonotic·TF2) */
  if(ar){tn(2350,.1,.035,'triangle');tn(3520,.06,.02);}else tn(1000*k,.035,.07,'triangle');if(c)tn(1335*k,.025,.05,'square');},boom:()=>{nz(.6,400,.6);tn(55,.4,.4);},
 kill:()=>tn(170,.09,.07,'triangle'),hurt:()=>{if(!AC||AC.currentTime-(SND._p||-9)<.5)return;SND._p=AC.currentTime;const r=pl.hp/pl.max;nz(.15,r<.25?420:r<.5?520:r<.75?620:720,.3);},/* 아픈 소리 500ms에 1번 · 체력 4단계 (Q3 cg_event) */beat:()=>{tn(62,.12,.16);setTimeout(()=>tn(55,.1,.1),140);},warn:b=>tn(b?220:330,.18,.07,'square'),place:()=>{tn(330,.06,.06,'square');tn(495,.08,.05,'square');},no:()=>tn(110,.12,.06,'sawtooth'),lvl:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tn(f,.15,.07,'square'),i*70)),
 zap:()=>{nz(.12,5000,.2,4,'highpass');tn(1200,.08,.05,'sawtooth');},reload:()=>{tn(400,.04,.05,'square');setTimeout(()=>tn(600,.04,.05,'square'),120);}};
/* ---------- 효과: 숫자 · 흔들림 · 빛 ---------- */
const shake={tr:0};/* a = 예전 세기(0.04~0.5), src = 터진 곳(멀수록 약하게, 40m에서 0) */function doShake(a,t,src){HFX.trauma(a*1.6,'u'+a,src,src?40:0);}// 트라우마 모델은 hitfx.js (같은 종류 안 겹침 · 한 프레임 +0.6 상한)
function hitstop(ms){for(const e of EN)if(!e.dead)HFX.freezeE(e,ms/1000);}// 세계 정지는 보스 처치만 (refs_hit 2·15) → 나머지는 적만 멈춤, 플레이어·카메라·입력은 계속
// 섬광 = 무광 픽셀 별 팝 (빛번짐 스프라이트 대신) · 빔 = 불투명 막대, 굵기가 easeInQuad로 줄어듦 · 번개 = 큐브 줄기 (아래 VFX 엔진)
const FLASH=[];function flashAt(p,col,s,life){popFx(p.x,p.y,p.z,col,Math.min(s,2.5)*.7,life||.15);}
const BEAMS=[];
function beam(a,b,col,w,life){BEAMS.push({ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,c:cc(col),w,t:0,life:life||.06});}
function updFx(dt){updDying(dt);drawFx(dt);}
function bolt(a,b,col,seg){vbolt(a,b,{pal:colPal(col)});}
function burst(p,cols,n,spd,s,life,g){for(let i=0;i<n;i++){const c=new THREE.Color(cols[(Math.random()*cols.length)|0]);W.debris(p,new V3(rnd(-1,1),rnd(-.3,1),rnd(-1,1)).normalize().multiplyScalar(spd*rnd(.4,1)),s*rnd(.6,1.2),[c.r,c.g,c.b],life*rnd(.6,1),g==null?6:g);}}
const ECOL={fire:['#ffffff','#ffe070','#ff7a30','#c02a10','#3a2a24'],ice:['#ffffff','#d8f4ff','#8fd8ff','#3a8ad0'],light:['#ffffff','#e8d0ff','#c890ff','#7a40e0'],rail:['#ffffff','#c0fff4','#40f0d0','#10a090'],
 arcane:['#ffffff','#e4ccff','#a868ff'],life:['#ffffff','#d0fcd4','#6ae07c'],holy:['#fff0c8','#ffc860'],exp:['#ffffff','#ffe070','#ff9a40','#a03a18','#3a2a24']};
/* ---------- 마법·탄 VFX 엔진 (2026-12-10 모션 개편 · refs_magic.md §0~16): 무광 인스턴스 큐브 1개(면 음영)로 입자·고리·번개·빔·트레이서·탄 몸통·상태이상을 그림. 발광·가산 없음, 가장 밝은 색은 충돌 프레임에만 ---------- */
const XC=TOUCH?1800:4500,PCAP=TOUCH?500:1500;
const xGeo=new THREE.BoxGeometry(1,1,1);{const n=xGeo.attributes.position.count,c=new Float32Array(n*3),sh=[.8,.8,1,.55,.68,.68];for(let i=0;i<n;i++)c[i*3]=c[i*3+1]=c[i*3+2]=sh[(i/4)|0];xGeo.setAttribute('color',new THREE.BufferAttribute(c,3));}// 윗면 1 · 옆 .8/.68 · 아랫면 .55 (빛 없이 입체감)
const XM=new THREE.InstancedMesh(xGeo,new THREE.MeshBasicMaterial({vertexColors:true}),XC);XM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);XM.setColorAt(0,new THREE.Color(1,1,1));XM.count=0;XM.frustumCulled=false;S.add(XM);
XM.onBeforeRender=()=>{if(G.phase==='menu'||G.phase==='over'){XM.count=0;PA.length=0;FXO.length=0;DEC.length=0;CHN.length=0;BEAMS.length=0;CHB.on=0;}};// 메뉴·게임오버 화면에 멈춘 효과가 남지 않게
const XA=XM.instanceMatrix.array,XCA=XM.instanceColor.array;let xn=0;
function xbox(x,y,z,sx,sy,sz,c){if(xn>=XC)return;const o=xn*16,k=xn*3;XA[o]=sx;XA[o+1]=0;XA[o+2]=0;XA[o+3]=0;XA[o+4]=0;XA[o+5]=sy;XA[o+6]=0;XA[o+7]=0;XA[o+8]=0;XA[o+9]=0;XA[o+10]=sz;XA[o+11]=0;XA[o+12]=x;XA[o+13]=y;XA[o+14]=z;XA[o+15]=1;XCA[k]=c[0];XCA[k+1]=c[1];XCA[k+2]=c[2];xn++;}
function xq(x,y,z,sx,sy,sz,q,c){if(xn>=XC)return;const o=xn*16,k=xn*3,qx=q.x,qy=q.y,qz=q.z,qw=q.w,x2=qx+qx,y2=qy+qy,z2=qz+qz,xx=qx*x2,xy=qx*y2,xz=qx*z2,yy=qy*y2,yz=qy*z2,zz=qz*z2,wx=qw*x2,wy=qw*y2,wz=qw*z2;
  XA[o]=(1-(yy+zz))*sx;XA[o+1]=(xy+wz)*sx;XA[o+2]=(xz-wy)*sx;XA[o+3]=0;XA[o+4]=(xy-wz)*sy;XA[o+5]=(1-(xx+zz))*sy;XA[o+6]=(yz+wx)*sy;XA[o+7]=0;XA[o+8]=(xz+wy)*sz;XA[o+9]=(yz-wx)*sz;XA[o+10]=(1-(xx+yy))*sz;XA[o+11]=0;XA[o+12]=x;XA[o+13]=y;XA[o+14]=z;XA[o+15]=1;XCA[k]=c[0];XCA[k+1]=c[1];XCA[k+2]=c[2];xn++;}
const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_eu=new THREE.Euler(),_v=new V3(),_v2=new V3(),_v3=new V3(),_v4=new V3(),ZAX=new V3(0,0,1),YAX=new V3(0,1,0),XAX=new V3(1,0,0);
function xseg(ax,ay,az,bx,by,bz,w,c,h){const dx=bx-ax,dy=by-ay,dz=bz-az,L=Math.sqrt(dx*dx+dy*dy+dz*dz);if(L<1e-4)return;_v4.set(dx/L,dy/L,dz/L);_q.setFromUnitVectors(ZAX,_v4);xq((ax+bx)/2,(ay+by)/2,(az+bz)/2,w,h||w,L,_q,c);}
function perp(d,u1,u2){u1.crossVectors(d,Math.abs(d.y)<.95?YAX:XAX).normalize();u2.crossVectors(d,u1);}
const hx=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b];},CCH=new Map(),cc=h=>{if(Array.isArray(h))return h;let c=CCH.get(h);if(!c){c=hx(h);CCH.set(h,c);}return c;};
const CR=[0,0,0];
function ramp(p,k,out){const n=p.length-1;if(n<=0){const a=p[0];out[0]=a[0];out[1]=a[1];out[2]=a[2];return out;}const f=Math.min(.9999,Math.max(0,k))*n,i=f|0,u=f-i,a=p[i],b=p[i+1];out[0]=a[0]+(b[0]-a[0])*u;out[1]=a[1]+(b[1]-a[1])*u;out[2]=a[2]+(b[2]-a[2])*u;return out;}
function mixc(a,b,u,out){out[0]=a[0]+(b[0]-a[0])*u;out[1]=a[1]+(b[1]-a[1])*u;out[2]=a[2]+(b[2]-a[2])*u;return out;}
const P4=a=>a.map(hx);
// 원소 4색 (밝은 · 주색 · 어두운 · 재/그림자) — 순수 흑백 없음 (VFX Apprentice 팁3)
const PAL={fire:P4(['#FFB36B','#F25C2A','#A3341C','#3A2E2A']),ice:P4(['#EEF7FA','#A9DDEA','#4F9EC4','#2B5873']),light:P4(['#E4ECFF','#8FB8FF','#5E7FD6','#6B4FA0']),summon:P4(['#D6F0DE','#6FBF8E','#2F6B4F','#F2F2EE']),
  arcane:P4(['#EADCFF','#A47AE0','#6B4FA0','#3A2E4A']),gun:P4(['#F4EBDD','#FF7A3D','#8A8F94','#5C6166']),rail:P4(['#EEF7FA','#A9DDEA','#4F9EC4','#2B5873']),smoke:P4(['#8A8F94','#5C6166']),steam:P4(['#E8EEF2','#AEB8C0']),
  rock:P4(['#9a9084','#7e756b','#5c554d']),wood:P4(['#c8a070','#8a6a48','#d8d0c0']),red:P4(['#FF5A4E','#B83A32']),brass:P4(['#C9A45A','#8A6E3A']),iron:P4(['#4a4a52','#2a2a2e']),wind:P4(['#D9DEE2','#AEB4BA']),ash:P4(['#5a4a40','#3A2E2A']),missile:P4(['#CFCFCF','#8A8F94','#5C6166']),cloud:P4(['#3A3F5C'])};
PAL.fireT=[PAL.fire[1],PAL.fire[2],PAL.fire[3]];PAL.iceT=[PAL.ice[1],PAL.ice[2]];PAL.arcT=[PAL.arcane[1],PAL.arcane[2]];PAL.sumT=[PAL.summon[1],PAL.summon[2]];PAL.railT=[PAL.rail[1],PAL.rail[2]];PAL.wet=[PAL.ice[3],PAL.ice[2]];
const PALE={fire:PAL.fire,fireball:PAL.fire,ice:PAL.ice,light:PAL.light,life:PAL.summon,summon:PAL.summon,arcane:PAL.arcane,magic:PAL.arcane,mbolt:PAL.arcane,shell:PAL.rail,rail:PAL.rail};
const palOf=el=>PALE[el]||PAL.arcane;
function colPal(col){const c=String(col).toLowerCase();return c==='#ff7a30'?PAL.fire:c==='#9ae8ff'||c==='#8fd8ff'||c==='#40f0d0'?PAL.ice:c==='#a868ff'?PAL.arcane:c==='#6ae07c'?PAL.summon:PAL.light;}
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
const easeOB=(u,s)=>{s=s||1.70158;const v=u-1;return 1+v*v*((s+1)*v+s);};
/* 입자 풀 (프레임마다 할당 없음). o: g 중력 · dr 공기저항 · cv 크기곡선(0 끝 25% 축소 · 1 easeIn 축소 · 2 gr배로 커짐 · 3 튀었다 줄어듦) · sx/sy/sz 모양 · ori 진행 방향 정렬 · fl 바닥 높이 · bn 튕김 횟수 */
const PA=[],PF=[],PO0={},PO_SHRK={cv:1},PO_SMK={dr:1.2,cv:2,gr:1.8},PO_SPK={cv:1,dr:3},PO_POP={cv:3};
function pt(x,y,z,vx,vy,vz,s,life,pal,o){if(PA.length>=PCAP)return null;const m=W.fxMul;if(m<=0||(m<1&&Math.random()>m))return null;o=o||PO0;const q=PF.pop()||{};
  q.x=x;q.y=y;q.z=z;q.vx=vx;q.vy=vy;q.vz=vz;q.s=s;q.t=0;q.life=life;q.p=pal;q.g=o.g||0;q.dr=o.dr||0;q.cv=o.cv||0;q.gr=o.gr||1.6;q.sx=o.sx||1;q.sy=o.sy||1;q.sz=o.sz||1;q.ori=!!o.ori;q.fl=o.fl!=null?o.fl:-1e9;q.bn=o.bn||0;PA.push(q);return q;}
function updPt(dt){for(let i=PA.length;i--;){const q=PA[i];q.t+=dt;if(q.t>=q.life){PF.push(q);PA[i]=PA[PA.length-1];PA.pop();continue;}
    q.vy-=q.g*dt;if(q.dr){const k=Math.max(0,1-q.dr*dt);q.vx*=k;q.vy*=k;q.vz*=k;}q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
    if(q.y<q.fl){q.y=q.fl;if(q.bn>0&&q.vy<0){q.bn--;q.vy*=-.35;q.vx*=.6;q.vz*=.6;}else{q.vy=0;q.vx*=.7;q.vz*=.7;}}
    const k=q.t/q.life,s=q.s*(q.cv===1?1-k*k:q.cv===2?1+(q.gr-1)*k:q.cv===3?(k<.25?k*4:1-(k-.25)/.75):k>.75?(1-k)*4:1);ramp(q.p,k,CR);
    if(q.ori){const sp=Math.sqrt(q.vx*q.vx+q.vy*q.vy+q.vz*q.vz);if(sp>.3){_v.set(q.vx/sp,q.vy/sp,q.vz/sp);_q.setFromUnitVectors(ZAX,_v);xq(q.x,q.y,q.z,s*q.sx,s*q.sy,s*q.sz,_q,CR);continue;}}
    xbox(q.x,q.y,q.z,s*q.sx,s*q.sy,s*q.sz,CR);}}
/* 시간 효과: fn(o, 진행 0~1, dt)를 매 프레임 부름. end = 끝날 때 */
const FXO=[];function fxo(life,fn,o){o=o||{};o.t=0;o.life=life;o.fn=fn;FXO.push(o);return o;}
function later(t,fn){fxo(t,()=>{},{end:fn});}
function updFxo(dt){for(let i=FXO.length;i--;){const o=FXO[i];o.t+=dt;if(o.t>=o.life||o.kill){FXO.splice(i,1);if(o.end)o.end(o);continue;}o.fn(o,o.t/o.life,dt);}}
function polyPt(u,m,rot,out){if(!m){const a=u*6.2832+rot;return out.set(Math.cos(a),0,Math.sin(a));}const f=u*m,i=f|0,w=f-i,a0=i/m*6.2832+rot,a1=(i+1)/m*6.2832+rot,c0=Math.cos(a0),s0=Math.sin(a0);return out.set(c0+(Math.cos(a1)-c0)*w,0,s0+(Math.sin(a1)-s0)*w);}
/* 고리: r0→r1 (ta초 easeOutCubic) 뒤 큐브 크기 1→0. o: m 각(0 원 · 4 사각 · 6 육각, Minecraft Dungeons) · rot · n 법선(기본 위) · rise 솟는 높이 · h 높이 배율 */
function ring(p,r0,r1,life,n,cs,pal,o){o=o||PO0;const x=p.x,y=p.y,z=p.z,ta=o.ta||life*.36,m=o.m||0,rot=o.rot||0,hh=o.h||1,rise=o.rise||0,U1=new V3(1,0,0),U2=new V3(0,0,1);if(o.n)perp(o.n,U1,U2);
  return fxo(life,f=>{const t=f.t,u=Math.min(1,t/ta),e=1-(1-u)*(1-u)*(1-u),r=r0+(r1-r0)*e,sk=t<ta?1:Math.max(0,1-(t-ta)/(life-ta)),s=cs*sk;if(s<.003)return;ramp(pal,t<ta?u*.34:.34+(1-sk)*.66,CR);const ry=rise?rise*Math.sin(Math.PI*Math.min(1,t/life)):0;
    for(let i=0;i<n;i++){polyPt(i/n,m,rot,_v2);const a=_v2.x*r,b=_v2.z*r;xbox(x+U1.x*a+U2.x*b,y+U1.y*a+U2.y*b+ry,z+U1.z*a+U2.z*b,s,s*hh,s,CR);}});}
/* 바닥 타일: 반경 R 안 ts 격자, fillR까지 채움(예고 채움), cov = 덮는 비율(해시), sq = 사각 */
function drawTiles(x,y,z,R,ts,fillR,cov,c,c2,sq,h,sd){const n=Math.ceil(R/ts);sd=sd||0;for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const cx=i*ts,cz=j*ts,d=sq?Math.max(Math.abs(cx),Math.abs(cz)):Math.sqrt(cx*cx+cz*cz);if(d>R||d>fillR)continue;const hv=hash(i+sd,j-sd);if(hv>cov)continue;xbox(x+cx,y,z+cz,ts*.86,h||.03,ts*.86,c2&&hv<cov*.3?c2:c);}}
/* 바닥 자국(그을음·서리·크레이터): 타일 원판, 마지막 25%에 줄어듦 */
const DEC=[],DECMAX=TOUCH?10:28;
function decal(x,y,z,r,life,c,c2){if(DEC.length>=DECMAX)DEC.shift();DEC.push({x,y:y+.02,z,r,life,t:0,c:cc(c),c2:c2?cc(c2):null,sd:(Math.random()*90)|0,ts:Math.max(.18,r/4)});}
function updDec(dt){for(let i=DEC.length;i--;){const d=DEC[i];d.t+=dt;if(d.t>=d.life){DEC.splice(i,1);continue;}const k=d.t/d.life,R=d.r*(k>.75?(1-k)*4:1);drawTiles(d.x,d.y,d.z,R,d.ts,R,.72,d.c,d.c2,false,.025,d.sd);}}
/* 충돌 프레임 팝: 가운데 큐브 + 6방향 픽셀 별 가시 (빛번짐 스프라이트 대신) */
const LITE=hx('#F6F2EA');
function popFx(x,y,z,c,s,life){c=cc(c);fxo(life||.12,(f,k)=>{const e=1-k,cs=s*.26*(k<.15?.7+2*k:e),sp=s*.42*e,th=Math.max(.02,s*.07*e);mixc(c,LITE,k<.2?.45:0,CR);xbox(x,y,z,cs,cs,cs,CR);if(sp>.02){xbox(x,y,z,sp*2,th,th,CR);xbox(x,y,z,th,sp*2,th,CR);xbox(x,y,z,th,th,sp*2,CR);}});}
/* 번개 줄기: 중점 변위 4단계(첫 변위 = 길이×0.1, 단계마다 ×0.52) · 0.13m 간격 큐브, 굵기 2→1 · 55ms마다 다시 그림(18Hz), 이전 모양은 어두운 색으로 1번 · 가지 50% (REEBOO·Minecraft) · 끝나면 출발 쪽부터 60ms 동안 걷힘 */
function drawPoly(A,i0,n,cs,sp,c,th){let acc=0;const half=(n-1)*.5;for(let i=i0;i<n-1;i++){const ax=A[i*3],ay=A[i*3+1],az=A[i*3+2],bx=A[i*3+3],by=A[i*3+4],bz=A[i*3+5],L=Math.sqrt((bx-ax)*(bx-ax)+(by-ay)*(by-ay)+(bz-az)*(bz-az))||1e-4;let d=acc;for(;d<L;d+=sp){const u=d/L,x=ax+(bx-ax)*u,y=ay+(by-ay)*u,z=az+(bz-az)*u;xbox(x,y,z,cs,cs,cs,c);if(th>1&&i<half)xbox(x,y+cs*.8,z,cs,cs,cs,c);}acc=d-L;}}
function vbolt(a,b,o){o=o||PO0;const N=17,P=new Float32Array(N*3),Q=new Float32Array(N*3),BR=new Float32Array(9),pal=o.pal||PAL.light,cs=o.cs||.075,sp=o.sp||.07,life=o.life||.22,ret=.06,th=o.th||2,ax=a.x,ay=a.y,az=a.z,dx=b.x-ax,dy=b.y-ay,dz=b.z-az,L=Math.sqrt(dx*dx+dy*dy+dz*dz)||.001,D=new V3(dx/L,dy/L,dz/L),u1=new V3(),u2=new V3();perp(D,u1,u2);let rt=o.re||.055,ghost=0,nb=0;
  const U=[u1.x,u1.y,u1.z],V=[u2.x,u2.y,u2.z],DD=[D.x,D.y,D.z];
  const roll=()=>{Q.set(P);ghost=1;for(let i=0;i<N;i++){const f=i/(N-1);P[i*3]=ax+dx*f;P[i*3+1]=ay+dy*f;P[i*3+2]=az+dz*f;}let d=L*(o.disp||.1);
    for(let st=8;st>=1;st>>=1){for(let i=st;i<N-1;i+=st*2){const r1=(Math.random()*2-1)*d,r2=(Math.random()*2-1)*d,a0=(i-st)*3,b0=(i+st)*3;for(let c=0;c<3;c++)P[i*3+c]=(P[a0+c]+P[b0+c])/2+U[c]*r1+V[c]*r2;}d*=.52;}
    nb=Math.random()<(o.br==null?.5:o.br)?1:0;if(nb){const s=2+((Math.random()*11)|0),bl=L*(.1+Math.random()*.18),r1=Math.random()*2-1,r2=Math.random()*2-1;for(let c=0;c<3;c++){const g=DD[c]*.6+(U[c]*r1+V[c]*r2)*.7;BR[c]=P[s*3+c];BR[3+c]=P[s*3+c]+g*bl*.5+(Math.random()-.5)*bl*.25;BR[6+c]=P[s*3+c]+g*bl;}}};
  roll();Q.set(P);ghost=0;
  return fxo(life+ret,(f,k,dt)=>{rt-=dt;if(rt<=0&&f.t<life){roll();rt=o.re||.055;}const cut=f.t>life?(f.t-life)/ret:0,i0=Math.min(N-1,Math.floor(cut*(N-1)));
    if(ghost)drawPoly(Q,0,N,cs*.75,sp,pal[2],1);ghost=0;drawPoly(P,i0,N,cs,sp,f.t<.034?pal[0]:pal[1],th);if(nb&&!cut)drawPoly(BR,0,3,cs*.75,sp,pal[2],1);});}
/* 낙뢰: 가닥 3 × 마디 8 (Minecraft), 마디마다 최대 off 옆으로 · 주 가닥 2배 굵기 · 보이는 동안 55ms마다 다시 그림 */
function drawStr(A,NS,NG,w,c0,c1){for(let s=0;s<NS;s++)for(let g=0;g<NG;g++){const i=(s*(NG+1)+g)*3;xseg(A[i],A[i+1],A[i+2],A[i+3],A[i+4],A[i+5],s?w:w*2,s?c1:c0);}}
function strike(top,bot,o){o=o||PO0;const NS=3,NG=8,M=NS*(NG+1)*3,P=new Float32Array(M),Q=new Float32Array(M),pal=o.pal||PAL.light,life=o.life||.15,w=o.w||.12,off=o.off||1.2,tx=top.x,ty=top.y,tz=top.z,bx=bot.x,by=bot.y,bz=bot.z;let rt=.055,ghost=0;
  const roll=()=>{Q.set(P);ghost=1;for(let s=0;s<NS;s++){let ox=s?(Math.random()-.5)*3:0,oz=s?(Math.random()-.5)*3:0;const ex=s?(Math.random()-.5)*1.6:0,ez=s?(Math.random()-.5)*1.6:0;
      for(let g=0;g<=NG;g++){const f=g/NG,i=(s*(NG+1)+g)*3;if(g>0){ox=(ox+(Math.random()*2-1)*off)*.85;oz=(oz+(Math.random()*2-1)*off)*.85;}const pin=g===NG?0:Math.pow(Math.sin(Math.PI*Math.max(f,.08)),.6);
        P[i]=tx+(bx-tx)*f+ox*pin+ex*f;P[i+1]=ty+(by-ty)*f;P[i+2]=tz+(bz-tz)*f+oz*pin+ez*f;}}};
  roll();Q.set(P);ghost=0;
  return fxo(life,(f,k,dt)=>{rt-=dt;if(rt<=0){roll();rt=.055;}if(ghost)drawStr(Q,NS,NG,w*.8,pal[2],pal[2]);ghost=0;drawStr(P,NS,NG,w,f.t<.034?pal[0]:pal[1],pal[2]);});}
/* 트레이서: 길쭉한 큐브가 총구→착탄으로 날아감 (120m/s 이상 · 최대 150ms) · 앞 끝 #FF7A3D · 몸통 #F4EBDD (팁8: 앞쪽 끝이 가장 밝고 날카롭게) */
function tracerFx(a,b,w,len,spd,pal){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,D=Math.sqrt(dx*dx+dy*dy+dz*dz);if(D<.4)return;const T=Math.min(.15,D/(spd||150)),ux=dx/D,uy=dy/D,uz=dz/D,ax=a.x,ay=a.y,az=a.z,L=Math.min(len||.7,D),P=pal||PAL.gun;w=w||.03;
  fxo(T+.017,f=>{const h=Math.min(D,D*f.t/T),t0=Math.max(0,h-L),hl=Math.min(.14,h-t0);if(h-t0<.01)return;xseg(ax+ux*t0,ay+uy*t0,az+uz*t0,ax+ux*(h-hl),ay+uy*(h-hl),az+uz*(h-hl),w,P[0]);xseg(ax+ux*(h-hl),ay+uy*(h-hl),az+uz*(h-hl),ax+ux*h,ay+uy*h,az+uz*h,w*1.2,P[1]);});}
/* 충돌 (§3): 0~90ms 바닥 고리 0→1m · 원소별 파편 · 연기 · 자국. m = 맞은 칸 재료(총탄 조각 색) · sm = 총탄(작게) */
const shardO=fl=>({g:9.8,ori:1,sx:.42,sy:.42,sz:1.2,fl,bn:1});
function impact(p,el,m,sm){const x=p.x,y=p.y,z=p.z,gr=y<.6,k=sm?.45:1;
  if(!el||el==='phys'||el==='exp'){for(let i=0;i<2;i++)pt(x,y,z,rnd(-4,4),rnd(1,5),rnd(-4,4),.04,.15,PAL.gun,PO_SPK);pt(x,y,z,rnd(-.4,.4),rnd(.2,.8),rnd(-.4,.4),.09,.32,PAL.smoke,PO_SMK);// 총탄: 스파크 2 · 먼지 1 · 벽이면 재료 조각
    if(m&&W.debrisCell)for(let i=0;i<2;i++)W.debrisCell(p,m,new V3(rnd(-1.6,1.6),rnd(1,3),rnd(-1.6,1.6)),rnd(.04,.07));return;}
  const P=palOf(el);popFx(x,y,z,P[0],sm?.35:.6,.07);if(!sm)ring(_v3.set(x,gr?.04:y,z),0,1,.25,14,.06,P,{ta:.09});
  if(el==='fire'||el==='fireball'){for(let i=0;i<12*k;i++)pt(x,y,z,rnd(-3,3),rnd(1.5,5),rnd(-3,3),rnd(.06,.12),.35,PAL.fire,{g:3,cv:1});for(let i=0;i<3*k;i++)pt(x+rnd(-.2,.2),y,z+rnd(-.2,.2),rnd(-.2,.2),.8,rnd(-.2,.2),.2,.7,PAL.smoke,PO_SMK);if(gr&&!sm)decal(x,0,z,.8,4,'#3A2E2A');}
  else if(el==='ice'){const po=shardO(gr?.03:y-1.5);for(let i=0;i<8*k;i++){const a=Math.random()*6.283,s=rnd(4,6);pt(x,y,z,Math.cos(a)*s,rnd(1,4),Math.sin(a)*s,.1,.6,PAL.ice,po);}if(gr&&!sm)decal(x,0,z,1.2,3,'#A9DDEA','#EEF7FA');}
  else if(el==='light'){for(let i=0;i<6*k;i++)pt(x,y,z,rnd(-8,8),rnd(-3,8),rnd(-8,8),.03,.1,PAL.light,PO_SPK);if(!sm){for(let i=0;i<3;i++){_v.set(rnd(-1,1),rnd(-.3,1),rnd(-1,1)).normalize().multiplyScalar(.4).add(p);vbolt(p,_v,{life:.11,cs:.04,sp:.06,th:1,br:0});}const c=PAL.light[3];fxo(.14,f=>{const s=f.t<.06?.2+.3*f.t/.06:.5*Math.max(0,1-(f.t-.06)/.08);xbox(x,y,z,s,s,s,c);});}}
  else{for(let i=0;i<6*k;i++)pt(x,y,z,rnd(-3,3),rnd(.5,4),rnd(-3,3),rnd(.05,.09),.35,P,{g:4,cv:1});}}
/* 폭발 (§3·§11): 충돌 팝 → 바닥 충격파 고리 → 불 큐브 → 돌 파편(1번 튕김) → 연기 → 그을음 */
function explodeFx(p,rr,quiet,el){const P=el==='rail'?PAL.rail:PAL.fire,x=p.x,y=p.y,z=p.z,gr=y<1.3,n=quiet?.4:1;
  popFx(x,y,z,P[0],rr*.9,.1);ring(_v3.set(x,gr?.06:y-.2,z),.2,rr*1.15,.34,quiet?12:Math.min(30,14+rr*4|0),.12+rr*.025,P,{ta:.14});
  for(let i=0;i<(quiet?2:6);i++)pt(x+rnd(-.4,.4)*rr*.4,y+rnd(0,.4),z+rnd(-.4,.4)*rr*.4,rnd(-1,1),rnd(.5,1.6),rnd(-1,1),rnd(.35,.6)*Math.min(1.4,rr/2),.32,P,PO_POP);// 불덩이 몸통: 큰 큐브가 튀어나왔다 줄어듦 (최고조 ≤25%)
  for(let i=0;i<(6+rr*2)*n;i++){_v.set(rnd(-1,1),rnd(-.1,1),rnd(-1,1)).normalize().multiplyScalar(rr*rnd(2.4,4.2));pt(x,y,z,_v.x,_v.y,_v.z,rnd(.16,.28)*Math.min(1.4,rr/2),.3,P,{dr:5,cv:1});}
  for(let i=0;i<(5+rr*2)*n;i++){const a=Math.random()*6.283,e=rnd(.8,1.2),s=rnd(3,7);pt(x,y+.1,z,Math.cos(a)*Math.cos(e)*s,Math.sin(e)*s,Math.sin(a)*Math.cos(e)*s,rnd(.08,.16),rnd(.7,1.1),PAL.rock,{g:9.8,fl:gr?.04:-1e9,bn:1});}
  for(let i=0;i<(2+rr)*n;i++)pt(x+rnd(-.4,.4)*rr,y+rnd(0,.5),z+rnd(-.4,.4)*rr,rnd(-.3,.3),rnd(.6,1),rnd(-.3,.3),rnd(.3,.45),rnd(1,1.4),PAL.smoke,PO_SMK);
  if(gr&&!quiet)decal(x,0,z,rr*.55,6,'#3A2E2A','#2a2220');}
/* 빙결 파쇄 (§10): 조각 12~16 · 3~6m/s · 중력 · 바닥에서 1번 튕김 · 600ms (Godot Ice) */
function iceShatter(e){if(e._shd)return;e._shd=1;const x=e.p.x,y=e.y,z=e.p.z,h=enBox(e).h,po=shardO(y+.04);for(let i=0;i<14;i++){const a=Math.random()*6.283,s=rnd(3,6);pt(x+Math.cos(a)*.2,y+rnd(.2,h),z+Math.sin(a)*.2,Math.cos(a)*s*.8,rnd(1,4.5),Math.sin(a)*s*.8,rnd(.08,.13),.6,PAL.ice,po);}
  ring(_v3.set(x,y+.05,z),.2,1.2,.3,12,.08,PAL.ice,{ta:.1});popFx(x,y+h*.5,z,PAL.ice[0],.8,.08);}
function steamFx(c){for(let i=0;i<12;i++)pt(c.x+rnd(-.4,.4),c.y+rnd(-.3,.6),c.z+rnd(-.4,.4),rnd(-.6,.6),rnd(.8,1.8),rnd(-.6,.6),rnd(.18,.3),rnd(.7,1),PAL.steam,PO_SMK);ring(_v3.set(c.x,.05,c.z),.2,2.2,.4,16,.1,PAL.ice,{ta:.15});popFx(c.x,c.y,c.z,PAL.steam[0],1.2,.1);}
function ashFx(e){const x=e.p.x,y=e.y,z=e.p.z,h=enBox(e).h;for(let i=0;i<6;i++)pt(x+rnd(-.2,.2),y+rnd(.3,h),z+rnd(-.2,.2),rnd(-.6,.6),rnd(0,1),rnd(-.6,.6),rnd(.08,.13),1.2,PAL.ash,{g:9.8,fl:y+.04});}
/* 탄 몸통: 원소별 모양 (§2) — 불 0.2m 큐브 + 0.08m 4개 720°/s 공전, 앞면 밝게 · 얼음 0.08×0.3 샤드 540°/s · 번개 큐브 3개 지그재그 55ms마다 · 끝 80ms 축소 */
function drawProj(o,dt){const v=o.v,sp=Math.sqrt(v.x*v.x+v.y*v.y+v.z*v.z)||1,dx=v.x/sp,dy=v.y/sp,dz=v.z/sp,x=o.p.x,y=o.p.y,z=o.p.z,t=o.t,K=o.kind,el=K==='fireball'?'fire':K==='mbolt'?'arcane':o.elem,s=(o.sc||1)*(o.t>o.life-.08?Math.max(.05,(o.life-o.t)/.08):1);
  _v3.set(dx,dy,dz);_q.setFromUnitVectors(ZAX,_v3);
  if(K==='bolt'||K==='fireball'||K==='mbolt'){
    if(el==='fire'){perp(_v3,_v,_v2);const S2=(K==='fireball'?1.35:1)*s,wb=Math.sin(t*37.7)*.05,cx=x+_v.x*wb,cy=y+_v.y*wb,cz=z+_v.z*wb;xq(cx,cy,cz,.2*S2,.2*S2,.2*S2,_q,PAL.fire[1]);xq(cx+dx*.07*S2,cy+dy*.07*S2,cz+dz*.07*S2,.14*S2,.14*S2,.08*S2,_q,PAL.fire[0]);
      for(let i=0;i<4;i++){const a=t*12.57+i*1.5708,ca=Math.cos(a)*.12*S2,sa=Math.sin(a)*.12*S2,q=.08*S2;xbox(cx+_v.x*ca+_v2.x*sa,cy+_v.y*ca+_v2.y*sa,cz+_v.z*ca+_v2.z*sa,q,q,q,PAL.fire[2]);}return;}
    if(el==='ice'){_q2.setFromAxisAngle(ZAX,t*9.42);_q.multiply(_q2);xq(x,y,z,.08*s,.08*s,.3*s,_q,PAL.ice[1]);xq(x+dx*.17*s,y+dy*.17*s,z+dz*.17*s,.055*s,.055*s,.06*s,_q,PAL.ice[0]);return;}
    if(el==='light'){if(!o.zz){o.zz=new Float32Array(6);o.zt=-1;}if(t-o.zt>.055){o.zt=t;o.zg=1;for(let i=0;i<6;i++)o.zz[i]=(Math.random()*2-1)*.06;}perp(_v3,_v,_v2);
      for(let i=0;i<3;i++){const b=i*.11*s,ox=o.zz[i*2]*s,oy=o.zz[i*2+1]*s,q=.1*s;xbox(x-dx*b+_v.x*ox+_v2.x*oy,y-dy*b+_v.y*ox+_v2.y*oy,z-dz*b+_v.z*ox+_v2.z*oy,q,q,q,i?PAL.light[1]:PAL.light[0]);}
      if(o.zg){o.zg=0;for(let i=3;i<6;i++){const b=i*.11*s;xbox(x-dx*b,y-dy*b,z-dz*b,.07*s,.07*s,.07*s,PAL.light[2]);}}return;}
    if(el==='shell'||el==='rail'){xq(x,y,z,.06*s,.06*s,.28*s,_q,PAL.rail[1]);xq(x+dx*.15*s,y+dy*.15*s,z+dz*.15*s,.05*s,.05*s,.05*s,_q,PAL.rail[0]);return;}
    {const P=palOf(el);_q2.setFromEuler(_eu.set(t*6,t*8,.785));xq(x,y,z,.13*s,.13*s,.13*s,_q2,P[1]);perp(_v3,_v,_v2);for(let i=0;i<2;i++){const a=t*10+i*3.1416,ca=Math.cos(a)*.15*s,sa=Math.sin(a)*.15*s;xbox(x+_v.x*ca+_v2.x*sa,y+_v.y*ca+_v2.y*sa,z+_v.z*ca+_v2.z*sa,.05*s,.05*s,.05*s,P[0]);}return;}}
  if(K==='grenade'){const P=el?palOf(el):PAL.gun;_q2.setFromEuler(_eu.set(t*9.4,t*5.2,0));xq(x,y,z,.12,.12,.12,_q2,PAL.iron[0]);xq(x,y,z,.13,.045,.13,_q2,P[1]);xbox(x,y+.08,z,.035,.035,.035,((t*16)|0)%2?PAL.gun[1]:PAL.fire[3]);return;}// 유탄: 원소 띠 색 (흰색 버그 수정) · 신관 깜빡임 8Hz
  if(K==='missile'){xq(x,y,z,.07,.07,.32,_q,PAL.missile[0]);xq(x+dx*.18,y+dy*.18,z+dz*.18,.055,.055,.06,_q,PAL.missile[1]);xq(x-dx*.13,y-dy*.13,z-dz*.13,.2,.012,.07,_q,PAL.missile[2]);xq(x-dx*.13,y-dy*.13,z-dz*.13,.012,.2,.07,_q,PAL.missile[2]);
    if(o.lit){const f=.05+Math.random()*.04;xq(x-dx*.22,y-dy*.22,z-dz*.22,f,f,f*1.6,_q,PAL.gun[1]);}return;}
  if(K==='arrow'){xq(x,y,z,.025,.025,.6,_q,PAL.wood[1]);xq(x+dx*.31,y+dy*.31,z+dz*.31,.05,.05,.07,_q,PAL.smoke[1]);xq(x-dx*.24,y-dy*.24,z-dz*.24,.1,.01,.12,_q,PAL.wood[2]);xq(x-dx*.24,y-dy*.24,z-dz*.24,.01,.1,.12,_q,PAL.wood[2]);return;}
  if(K==='rock'||K==='cball'){if(!o.rq){o.rq=new THREE.Quaternion();o.ra=new V3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();}_q2.setFromAxisAngle(o.ra,Math.PI*(K==='rock'?1:2.5)*dt);o.rq.multiply(_q2);// 돌 180°/s 회전
    if(K==='cball'){xq(x,y,z,.2,.2,.2,o.rq,PAL.iron[1]);xq(x,y,z,.215,.06,.215,o.rq,PAL.iron[0]);return;}
    const R=PAL.rock;xq(x,y,z,.3,.3,.3,o.rq,R[1]);for(let i=0;i<6;i++){const ax=i>>1,sg=i&1?1:-1;_v.set(ax===0?sg*.17:0,ax===1?sg*.17:0,ax===2?sg*.17:0).applyQuaternion(o.rq);xq(x+_v.x,y+_v.y,z+_v.z,.15,.15,.15,o.rq,R[i%3]);}return;}
  xq(x,y,z,.12,.12,.12,_q,cc(PCOL[el||K]||'#cccccc'));}
/* 꼬리: 시간이 아니라 이동 거리마다 큐브 1개 (§2: 0.25m) */
function trailP(o,L){const K=o.kind,el=K==='fireball'?'fire':K==='mbolt'?'arcane':o.elem;let sp;
  if(K==='grenade'||K==='cball')sp=.35;else if(K==='rock')sp=.4;else if(K==='bolt'||K==='fireball'||K==='mbolt'){if(el==='light')return;sp=el==='fire'||el==='ice'?.25:.3;}else return;
  o.tr=(o.tr||0)+L;if(o.tr<sp)return;const v=o.v,vl=v.length()||1,sc=o.sc||1;let n=0;
  while(o.tr>=sp&&n<6){o.tr-=sp;n++;const b=o.tr,x=o.p.x-v.x/vl*b,y=o.p.y-v.y/vl*b,z=o.p.z-v.z/vl*b;
    if(K==='grenade'||K==='cball')pt(x,y,z,rnd(-.1,.1),.3,rnd(-.1,.1),.07,.5,PAL.smoke,PO_SMK);
    else if(K==='rock')pt(x,y,z,rnd(-.2,.2),.2,rnd(-.2,.2),.12,.5,PAL.rock,PO_SMK);
    else if(el==='fire')pt(x,y,z,rnd(-.2,.2),.6,rnd(-.2,.2),.07*sc*(K==='fireball'?1.4:1),.22,PAL.fireT,PO_SHRK);
    else if(el==='ice')pt(x,y,z,0,-2,0,.05*sc,.3,PAL.iceT,PO_SHRK);
    else pt(x,y,z,0,0,0,.05*sc,.25,el==='shell'?PAL.railT:el==='life'?PAL.sumT:PAL.arcT,PO_SHRK);}}
/* 유도 (§7): 0~250ms 탄도 + 공기저항(멈칫) → 2차 베지어 [현재 → 제어점(진행 3m + 옆 ±1.5m) → 목표 현재 위치], t에 easeInQuad (끝으로 갈수록 빨라짐) · 대상이 죽으면 6m 안 다른 적, 없으면 300ms 뒤 축소 */
function homeP(o,dt){if(o.t<.25){o.v.multiplyScalar(Math.max(0,1-.6*dt));return;}
  if(o.home>=2){let H=o.hz;if(H&&(H.e.dead||H.e.st==='tunnel'||o.hit.has(H.e))){if(!o.hit.has(H.e)){o.hzNo=0;o.hzLost=1;}else o.hzNo=1;H=o.hz=null;}
    if(!H&&!o.hzNo){let best=null,bd=o.hzLost?6:8;for(const e of EN){if(e.dead||e.st==='tunnel'||o.hit.has(e))continue;const d=Math.hypot(e.p.x-o.p.x,e.y+1-o.p.y,e.p.z-o.p.z);if(d<bd){bd=d;best=e;}}o.hzNo=1;
      if(best){const sp=o.v0||o.v.length()||20;_v.copy(o.v).normalize();H=o.hz={e:best,p0:o.p.clone(),p1:o.p.clone().addScaledVector(_v,Math.min(3,bd*.6)).add(new V3(rnd(-1.5,1.5),rnd(-.5,1),rnd(-1.5,1.5))),u:0,T:Math.max(.45,bd/Math.max(8,sp))};}else if(o.hzLost)o.life=Math.min(o.life,o.t+.3);}
    if(H){H.u=Math.min(1,H.u+dt/H.T);const u=H.u*H.u,a=1-u,tx=H.e.p.x,ty=H.e.y+1,tz=H.e.p.z;_v.set(a*a*H.p0.x+2*a*u*H.p1.x+u*u*tx,a*a*H.p0.y+2*a*u*H.p1.y+u*u*ty,a*a*H.p0.z+2*a*u*H.p1.z+u*u*tz);o.v.copy(_v).sub(o.p).divideScalar(Math.max(dt,1e-4));}return;}
  let best=null,bd=8;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const d=Math.hypot(e.p.x-o.p.x,e.y+1-o.p.y,e.p.z-o.p.z);if(d<bd){bd=d;best=e;}}if(best){const L0=o.v.length();_v.set(best.p.x-o.p.x,best.y+1-o.p.y,best.p.z-o.p.z).normalize().multiplyScalar(L0);o.v.lerp(_v,Math.min(1,dt*o.home));}}
/* 미사일 (§14): 사출 12m/s · 200ms 미끄러짐 → 점화 → 베지어(제어점 옆 ±3m · 위 2~4m) · 명중 T 0.7~0.9초 · t에 easeInQuad · 나선 연기(반경 0.12m, 초당 4바퀴, 0.06m → 1.6배, 600ms) (Itano·Kai'Sa·Salvo) */
function missileP(o,dt){const tg=o.missile;
  if(o.t<.2){o.v.multiplyScalar(Math.max(0,1-2.5*dt));return;}
  if(!o.bz){o.lit=1;_v.copy(o.v).normalize();o.bz={p0:o.p.clone(),p1:o.p.clone().addScaledVector(_v,3).add(new V3(rnd(-3,3),rnd(2,4),rnd(-3,3))),u:0,T:rnd(.7,.9),tp:o.aim?o.aim.clone():o.p.clone().addScaledVector(_v,20)};}
  const B=o.bz;if(tg&&!tg.dead)B.tp.set(tg.p.x,tg.y+.8,tg.p.z);B.u=Math.min(1,B.u+dt/B.T);const u=B.u*B.u,a=1-u;
  _v.set(a*a*B.p0.x+2*a*u*B.p1.x+u*u*B.tp.x,a*a*B.p0.y+2*a*u*B.p1.y+u*u*B.tp.y,a*a*B.p0.z+2*a*u*B.p1.z+u*u*B.tp.z);o.v.copy(_v).sub(o.p).divideScalar(Math.max(dt,1e-4));if(B.u>=1)o.life=Math.min(o.life,o.t+dt*1.5);
  o.ms=(o.ms||0)+dt;const rate=TOUCH?30:60;const vl=o.v.length()||1;_v3.set(o.v.x/vl,o.v.y/vl,o.v.z/vl);perp(_v3,_v,_v2);
  while(o.ms>1/rate){o.ms-=1/rate;const an=o.t*25.13+o.ms*25.13,ca=Math.cos(an)*.12,sa=Math.sin(an)*.12;pt(o.p.x-_v3.x*.2+_v.x*ca+_v2.x*sa,o.p.y-_v3.y*.2+_v.y*ca+_v2.y*sa,o.p.z-_v3.z*.2+_v.z*ca+_v2.z*sa,0,.15,0,.06,.6,PAL.smoke,{cv:2,gr:1.6,dr:1.5});}}
/* 연쇄 번개 (§6): 150ms 간격으로 한 명씩 튐 · 같은 적 다시 안 노림 · 대상이 없으면 앞으로 2m 헛방 (Brand·Noita) */
const CHN=[];
function chainFrom(e,d,n,ty,col,w,o){if(!(n>0)||!e)return;CHN.push({cur:e,hit:new Set([e]),n,d,ty,pal:col?colPal(col):palOf(ty==='magic'?'arcane':ty||'light'),w,t:0,dt:(o&&o.dt)||.15,r:(o&&o.r)||5});}
function updChain(dt){for(let i=CHN.length;i--;){const c=CHN[i];c.t-=dt;if(c.t>0)continue;const cur=c.cur;let best=null,bd=c.r;for(const o of EN){if(o.dead||c.hit.has(o)||o.st==='tunnel')continue;const dd=o.p.distanceTo(cur.p);if(dd<bd){bd=dd;best=o;}}
    const a=new V3(cur.p.x,cur.y+1.2,cur.p.z);
    if(!best){_v.set(rnd(-1,1),rnd(-.2,.4),rnd(-1,1)).normalize().multiplyScalar(2).add(a);vbolt(a,_v,{life:.12,pal:c.pal,br:0});CHN.splice(i,1);continue;}
    const b=new V3(best.p.x,best.y+1.2,best.p.z);vbolt(a,b,{pal:c.pal});for(let k=0;k<4;k++)pt(b.x,b.y,b.z,rnd(-6,6),rnd(-2,6),rnd(-6,6),.03,.1,c.pal,PO_SPK);best._zt=G.time+.6;
    dmgEnemy(best,c.d,{type:c.ty||'light',chained:1});const w=c.w;if(w){pxHit(w,best,{chain:1});if(w.px&&w.px.chainElem&&!best.dead){const el=w.am.elem;if(el==='fire'){best.burn=Math.max(best.burn||0,3);best.burnD=Math.max(best.burnD||0,c.d*.2);}else if(el==='ice'){best.iceN=(best.iceN||0)+1;if(best.iceN>=3){best.iceN=0;best.frozen=1;}}else best.rootT=Math.max(best.rootT||0,.2);}pxKill(w,best);}
    c.hit.add(best);c.cur=best;c.n--;c.t=c.dt;if(c.n<=0)CHN.splice(i,1);}}
/* 빔 무기 채널 (§4): 시작 80ms 굵기 0→W easeOutBack + 길이 뻗음 · 유지 ±12% 20Hz · 껍질 큐브 0.3m 간격 12m/s · 양 끝 0.5m 크기 1→0.3 · 100ms마다 끝점 큐브 3개 · 끝 120ms easeInQuad */
const CHB={on:0,a:new V3(),b:new V3(),last:-9,t:0,cl:0,P:PAL.arcane,tk:0};
function chanBeam(a,b,el){if(!CHB.on){CHB.on=1;CHB.t=0;CHB.a.copy(a);}CHB.cl=0;CHB.b.copy(b);CHB.last=G.time;CHB.P=palOf(el||'arcane');}
/* 뷰모델 총구 → 화면에서 같은 자리의 월드 점 (로컬 행렬 + 두 카메라 시야각 보정, feel.js vs2w와 같은 방식) */
const _mzv=new V3();function muzzleFx(){const w=G.weapons[G.cur];if(pl.tp)return tpMuzzle();if(!VM||!w||!w.tip)return muzzleWorld();VM.g.updateMatrix();VM.root.updateMatrix();vmG.updateMatrix();_mzv.copy(w.tip).applyMatrix4(VM.g.matrix).applyMatrix4(VM.root.matrix).applyMatrix4(vmG.matrix);const k=Math.tan(cam.fov*Math.PI/360)/Math.tan(vmCam.fov*Math.PI/360);cam.updateMatrixWorld();return new V3(_mzv.x*k,_mzv.y*k,_mzv.z).applyMatrix4(cam.matrixWorld);}
function drawChan(dt){if(!CHB.on)return;CHB.t+=dt;const w=G.weapons[G.cur];if(w&&w.style==='beam')CHB.a.copy(muzzleFx());
  const a=CHB.a,b=CHB.b,L=a.distanceTo(b),P=CHB.P;let W0=.1;const idle=G.time-CHB.last;
  if(idle>.15||!w||w.style!=='beam'){CHB.cl+=dt;if(CHB.cl>=.12||L<.05){CHB.on=0;for(let i=0;i<8;i++){const u=Math.random();pt(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u,rnd(-.3,.3),rnd(0,.5),rnd(-.3,.3),.05,.3,PAL.arcT,{g:9.8});}return;}W0*=1-(CHB.cl/.12)*(CHB.cl/.12);}
  else W0*=easeOB(Math.min(1,CHB.t/.08),1.3)*(1+.12*Math.sin(CHB.t*125.7));
  if(L<.05)return;const ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,uz=(b.z-a.z)/L,Le=L*Math.min(1,CHB.t/.08),L0=Math.min(.7,Le);xseg(a.x,a.y,a.z,a.x+ux*L0,a.y+uy*L0,a.z+uz*L0,W0*.35,P[1]);if(Le>L0)xseg(a.x+ux*L0,a.y+uy*L0,a.z+uz*L0,a.x+ux*Le,a.y+uy*Le,a.z+uz*Le,W0,P[1]);// 총구 쪽 0.7m는 가늘게 (화면 가림 방지)
  _v3.set(ux,uy,uz);perp(_v3,_v,_v2);const off=(CHB.t*12)%.3;for(let d=off+.6;d<Le;d+=.3){const tp=Math.min(1,(d-.6)/.5,(Le-d)/.5),s=.05*(.3+.7*Math.max(0,tp)),an=d*4+CHB.t*6,r=W0*.9,ca=Math.cos(an)*r,sa=Math.sin(an)*r;xbox(a.x+ux*d+_v.x*ca+_v2.x*sa,a.y+uy*d+_v.y*ca+_v2.y*sa,a.z+uz*d+_v.z*ca+_v2.z*sa,s,s,s,P[2]);}
  if(Le>=L){xbox(b.x,b.y,b.z,W0*1.6,W0*1.6,W0*1.6,P[0]);CHB.tk+=dt;if(CHB.tk>.1){CHB.tk=0;for(let i=0;i<3;i++)pt(b.x,b.y,b.z,-ux*2+rnd(-.8,.8),-uy*2+rnd(0,1.2),-uz*2+rnd(-.8,.8),.05,.3,P,{g:6,cv:1});}}
  if(G.opts.shake&&'tr' in shake&&shake.tr<.08)shake.tr=.08;}
/* 상태이상 (§10): 화상 불꽃·불씨 / 빙결 껍질(아래→위 250ms, 마지막 0.5초 금) / 냉기 발밑 얼음 / 둔화 / 젖음 물방울 / 속박 덩굴 / 표식 조준틀 / 감전 떨림·스파크 / 넉백 바람 호 */
function drawStatus(dt){const cx=cam.position.x,cz=cam.position.z,rx=Math.cos(pl.yaw),rz=-Math.sin(pl.yaw),T=G.time;
  for(const e of EN){if(e.dead||e.st==='tunnel')continue;const ex=e.p.x-cx,ez=e.p.z-cz;if(ex*ex+ez*ez>1600)continue;const bb=enBox(e),x=e.p.x,y=e.y,z=e.p.z,w=bb.w,h=bb.h,sd=(e.ph*13)|0;
    if(e.burn>0){for(let i=0;i<5;i++){const fh=.12+.08*Math.sin(T*20+i*2.1+sd),ox=(hash(sd,i)-.5)*w*1.8,oz=(hash(i,sd)-.5)*w*1.8;xbox(x+ox,y+h*(.45+.13*i)+fh*.5,z+oz,.15,.12+fh,.15,PAL.fire[((T*12+i)|0)%3]);}// 몸 위로 혀처럼 날름거리는 불 큐브 5
      e._bt=(e._bt||0)-dt;if(e._bt<=0){e._bt=.25;pt(x+rnd(-w,w),y+rnd(.4,h),z+rnd(-w,w),rnd(-.2,.2),1,rnd(-.2,.2),.05,.4,PAL.fireT,PO_SHRK);}}
    if(e.frozen>0){if(!e._fz){e._fz=T;e._shd=0;}const gw=Math.min(1,(T-e._fz)/.25),R=Math.max(3,Math.round(h/.26)),rh=h/R,ww=w+.13,cr=e.frozen<.5;
      for(let r=0;r<R;r++){if((r+1)/R>gw+.001)break;const yy=y+rh*(r+.5);for(let s=0;s<4;s++){const hv=hash(r+sd,s);const c=cr&&hv<.25?PAL.ice[2]:hv<.35?PAL.ice[0]:PAL.ice[1];if(s<2)xbox(x+(s?ww:-ww),yy,z,.07,rh*.94,ww*2,c);else xbox(x,yy,z+(s===2?ww:-ww),ww*2,rh*.94,.07,c);}}
      if(gw>=1){xbox(x,y+h+.03,z,ww*2,.06,ww*2,PAL.ice[0]);for(const sg of [-1,1]){_q2.setFromEuler(_eu.set(0,0,-sg*.5));xq(x+sg*ww*.8,y+h*.85,z,.1,.42,.1,_q2,PAL.ice[0]);}}}
    else if(e._fz){e._fz=0;if(!e._shd)for(let i=0;i<6;i++)pt(x+rnd(-w,w),y+rnd(.3,h),z+rnd(-w,w),0,-1,0,.05,.5,PAL.wet,{g:9.8,fl:y+.02});}
    else if(e.chill>0||e.iceN>0){const st=Math.max(1,Math.min(2,e.iceN||0)),hh=h*.15*st;for(let i=0;i<4;i++){const sx=i&1?1:-1,sz=i&2?1:-1;xbox(x+sx*(w+.02),y+hh*.5,z+sz*(w+.02),.13,hh,.13,i===1?PAL.ice[0]:PAL.ice[1]);}}
    if(e.slowT>0&&e.slowK>0){for(let i=0;i<3;i++){const a=T*1.57+i*2.094;xbox(x+Math.cos(a)*(w+.18),y+.3,z+Math.sin(a)*(w+.18),.07,.07,.07,PAL.arcane[2]);}}
    if(e.wet>0){e._wd=(e._wd||0)-dt;if(e._wd<=0){e._wd=.3;pt(x+rnd(-w,w),y+rnd(.4,h),z+rnd(-w,w),0,0,0,.04,.5,PAL.wet,{g:9.8,fl:y+.02});}}
    if(e.rootT>0){if(!e._rt0)e._rt0=T;const g=Math.min(1,(T-e._rt0)/.2);for(let i=0;i<4;i++){const a=.785+i*1.5708,vx=x+Math.cos(a)*(w+.06),vz=z+Math.sin(a)*(w+.06);for(let k=0;k<3;k++){const hy=k*.15;if(hy>.45*g)break;xbox(vx+Math.cos(a+k)*.03,y+hy+.06,vz+Math.sin(a+k)*.03,.08,.12,.08,k===2?PAL.summon[1]:PAL.summon[2]);}}}else e._rt0=0;
    if(e.markU>T||e.vulnT>T){const c=e.markU>T?PAL.red[0]:PAL.arcane[1],yc=y+h*.62,hs=(w+.22)*(1+.08*Math.sin(T*8));for(let i=0;i<4;i++){const sx=i&1?1:-1,sy=i&2?1:-1,px=x+rx*sx*hs,py=yc+sy*hs,pz=z+rz*sx*hs;xbox(px,py,pz,.05,.05,.05,c);xbox(px-rx*sx*.08,py,pz-rz*sx*.08,.05,.05,.05,c);xbox(px,py-sy*.08,pz,.05,.05,.05,c);}}
    if(e._zt>T){const r=e.mdl.root;r.position.x+=rnd(-.02,.02);r.position.z+=rnd(-.02,.02);e._zs=(e._zs||0)-dt;if(e._zs<=0){e._zs=.2;for(let k=0;k<2;k++)pt(x+rnd(-w,w),y+rnd(.3,h),z+rnd(-w,w),rnd(-3,3),rnd(-1,3),rnd(-3,3),.03,.1,PAL.light,PO_SPK);}}
    if(e.kb&&e.kb.lengthSq()>9&&!(e._wt>T))e._wt=T+.6;
    if(e._wt>T){const u=1-(e._wt-T)/.6;e.mdl.root.position.y+=.5*Math.sin(Math.PI*u)*(e.def.noKB?0:1);for(let i=0;i<3;i++)for(let k=0;k<3;k++){const a=T*6.283+i*2.094+k*.22,rr=w+.35;xbox(x+Math.cos(a)*rr,y+.3+.25*i+.5*Math.sin(Math.PI*u),z+Math.sin(a)*rr,.06,.06,.06,PAL.wind[k?1:0]);}}}
  for(const q of DYING){const e=q.e;if(e._fxd)continue;e._fxd=1;if(e.frozen>0)iceShatter(e);else if(e.burn>0)ashFx(e);}}
/* 장판 (§5): 예고(외곽 큐브 0→0.12m 100ms · 안쪽 타일 중심→바깥 채움) → 550ms 뒤 발동(불 기둥 · 얼음 송곳 · 바닥 번개) → 0.5초마다 맥동 1→1.05 → 소멸 400ms (Veigar·Brand·Xerath·Anivia·MCD 육각) */
function zoneBurst(z,P){const x=z.p.x,y=z.p.y,zz=z.p.z,R=z.r,el=z.kind==='fire'?'fire':z.elem;
  if(el==='fire'){fxo(.34,f=>{const t=f.t,H=t<.09?2*t/.09:2*Math.max(0,1-(t-.09)/.25);for(let hy=0;hy<H;hy+=.3)xbox(x,y+hy+.15,zz,.3,.3,.3,hy>H-.35?PAL.fire[t<.05?0:1]:PAL.fire[2]);for(let i=0;i<6;i++){const a=i*1.047,h2=H*.55;for(let hy=0;hy<h2;hy+=.25)xbox(x+Math.cos(a)*R*.5,y+hy+.12,zz+Math.sin(a)*R*.5,.2,.25,.2,PAL.fire[1]);}});}
  else if(el==='ice'){const sp=[];for(let i=0;i<9;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*R*.8;sp.push([x+Math.cos(a)*r,zz+Math.sin(a)*r,rnd(-.4,.4),rnd(-.4,.4)]);}fxo(.6,f=>{const t=f.t,g=t<.08?t/.08:t>.45?Math.max(0,1-(t-.45)/.15):1;for(const s of sp){_q2.setFromEuler(_eu.set(s[2],0,s[3]));xq(s[0],y+.3*g,s[1],.12,.6*g,.12,_q2,t<.04?PAL.ice[0]:PAL.ice[1]);}});}
  else if(el==='light'){for(let i=0;i<4;i++){const a=i*1.5708+rnd(-.4,.4);vbolt(_v.set(x,y+.08,zz),_v2.set(x+Math.cos(a)*R*.9,y+.08,zz+Math.sin(a)*R*.9),{life:.3,cs:.06,pal:PAL.light});}}
  else ring(_v3.set(x,y+.1,zz),.2,R*1.1,.3,18,.09,P,{ta:.12,m:6});}
function drawZone(z,dt){const P=z.kind==='fire'?PAL.fire:z.kind==='ice'?PAL.ice:z.kind==='field'?palOf(z.elem||'arcane'):PAL.summon,x=z.p.x,y=z.p.y+.03,zz=z.p.z,R=z.r,D0=z.kind==='field'?.55:0,t=z.t,left=z.life-t,fo=left<.4?Math.max(0,left/.4):1,heal=z.kind!=='fire'&&z.kind!=='field'&&z.kind!=='ice';
  if(t<D0){const hh=Math.min(1,t/.1)*.12,n=Math.max(16,Math.round(R*10));for(let k=0;k<n;k++){polyPt(k/n,4,.785,_v);xbox(x+_v.x*R*1.27,y+hh*.5,zz+_v.z*R*1.27,.08,Math.max(.02,hh),.08,P[1]);}drawTiles(x,y,zz,R*.9,.4,R*.9*t/D0,.6,P[2],P[3]||P[2],true,.025,7);return;}
  if(!z.burst){z.burst=1;zoneBurst(z,P);}
  const ph=(t-D0)%(heal?1.2:.5),pr=ph<.18?1+.05*Math.sin(ph/.18*Math.PI):1,n=Math.max(16,Math.round(R*10)),sink=.15*(1-fo);
  for(let k=0;k<n;k++){polyPt(k/n,z.kind==='ice'||z.kind==='field'?6:4,z.kind==='field'?0:.785,_v);const s=.1*fo;if(s<.01)continue;xbox(x+_v.x*R*pr*1.15,y+.06-sink,zz+_v.z*R*pr*1.15,s,.12*fo,s,k%3?P[1]:P[2]);}
  drawTiles(x,y,zz,R*fo,R>5?1:.5,R*fo,z.kind==='fire'?.5:.3,P[2],P[3]||P[2],false,.025,z.kind==='fire'?3:9);
  if(z.kind==='fire'){for(let i=0;i<8;i++){const a=hash(i,3)*6.283,r=hash(3,i)*R*.85,fh=(.15+.25*Math.abs(Math.sin(T2()*9+i*1.7)))*fo;xbox(x+Math.cos(a)*r,y+fh*.5,zz+Math.sin(a)*r,.16,fh,.16,PAL.fire[(i+((T2()*10)|0))%3]);}}
  z.mt=(z.mt||0)+dt;const rate=z.kind==='fire'?20:heal?10:z.kind==='ice'?8:14;while(z.mt>1/rate){z.mt-=1/rate;const a=Math.random()*6.283,r=Math.sqrt(Math.random())*R;pt(x+Math.cos(a)*r,y+.05,zz+Math.sin(a)*r,0,heal?rnd(.4,.8):rnd(.6,1.6),0,z.kind==='fire'?.08:.06,heal?1.1:.6,z.kind==='fire'?PAL.fireT:[P[1],P[2]],PO_SHRK);}}
const T2=()=>G.time;
/* 정령 얼음 조각: 정령 → 적으로 날아감 (전에는 연결 없음) */
function shardFly(a,b){const ax=a.x,ay=a.y,az=a.z,bx=b.x,by=b.y,bz=b.z,D=new V3(bx-ax,by-ay,bz-az).normalize(),Q=new THREE.Quaternion().setFromUnitVectors(ZAX,D);fxo(.12,f=>{const u=f.t/.12;xq(ax+(bx-ax)*u,ay+(by-ay)*u,az+(bz-az)*u,.06,.06,.22,Q,PAL.ice[1]);},{end:()=>impact(b,'ice',null,1)});}
/* 꽂힌 화살 (벽에 3초) */
function stickArrow(p,v){const D=v.clone().normalize(),Q=new THREE.Quaternion().setFromUnitVectors(ZAX,D),x=p.x-D.x*.18,y=p.y-D.y*.18,z=p.z-D.z*.18;fxo(3,f=>{const s=f.t>2.6?(3-f.t)/.4:1;xq(x,y,z,.025*s,.025*s,.6*s,Q,PAL.wood[1]);xq(x-D.x*.24,y-D.y*.24,z-D.z*.24,.1*s,.01,.12*s,Q,PAL.wood[2]);});for(let i=0;i<3;i++)pt(p.x,p.y,p.z,rnd(-1,1),rnd(.5,2),rnd(-1,1),.04,.3,PAL.rock,{g:9.8});}
/* 궁극기 그림 도우미 (sys.js) */
function teleSq(x,y,z,r,k,P){const n=12;for(let i=0;i<n;i++){polyPt(i/n,4,.785,_v);xbox(x+_v.x*r*1.414,y+.05+(k>.8?.08*(k-.8)/.2:0),z+_v.z*r*1.414,.08,.08,.08,P[1]);}drawTiles(x,y+.03,z,r,.3,r*k,.8,P[2],P[3],true,.025,4);}
function reticle(e,k){const bb=enBox(e),e3=1-Math.pow(1-k,3),hs=1.2-(1.2-.45)*e3,yc=e.y+bb.h*.6,rx=Math.cos(pl.yaw),rz=-Math.sin(pl.yaw),c=PAL.red[0];for(let i=0;i<4;i++){const sx=i&1?1:-1,sy=i&2?1:-1,px=e.p.x+rx*sx*hs,py=yc+sy*hs,pz=e.p.z+rz*sx*hs;xbox(px,py,pz,.06,.06,.06,c);xbox(px-rx*sx*.1,py,pz-rz*sx*.1,.06,.06,.06,c);xbox(px,py-sy*.1,pz,.06,.06,.06,c);}}
function cloudFx(c,T){const n=12,sp=2.2,grow=Math.min(1,T),fade=T>4.6?Math.max(0,(5.2-T)/.6):1,fl=(T*10)|0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const ox=(i-n/2+.5)*sp,oz=(j-n/2+.5)*sp,d=Math.sqrt(ox*ox+oz*oz)/(n*sp*.5);if(d>grow||d>1)continue;const h=hash(i,j);if(h>.7)continue;const s=(1.6+h*.8)*fade;if(s<.05)continue;xbox(c.x+ox,18+(h-.35)*1.2,c.z+oz,s,s*.7,s,hash(i+fl,j-fl)<.06?PAL.light[2]:PAL.cloud[0]);}}
function meteorFx(m,T,dt){const lt=T-m.t0;if(lt<0||m.hit)return;const x=m.p.x,z=m.p.z,F=PAL.fire;
  if(lt<1.2){const fr=Math.min(1,lt/1.2)*2,rise=lt>.9?.1*Math.min(1,(lt-.9)/.1):0;drawTiles(x,.03,z,2,.4,fr,.75,F[2],F[3],true,.03,11);for(let i=0;i<24;i++){polyPt(i/24,4,.785,_v);xbox(x+_v.x*2.83,.06+rise,z+_v.z*2.83,.1,.1,.1,F[2]);}}
  if(lt>=.6&&lt<1.2){const u=(lt-.6)/.6,e=u*u,px=x+m.from.x*(1-e),py=.5+m.from.y*(1-e),pz=z+m.from.z*(1-e);_q2.setFromAxisAngle(m.ax,Math.PI*dt);m.rq.multiply(_q2);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){_v.set(a*.33,b*.33,c*.33).applyQuaternion(m.rq);const h=hash(a*3+b,c+m.t0*7);xq(px+_v.x,py+_v.y,pz+_v.z,.33,.33,.33,m.rq,h<.3?PAL.rock[2]:h<.65?F[2]:PAL.rock[1]);}
    if(m.lp){const dd=Math.sqrt((px-m.lp.x)**2+(py-m.lp.y)**2+(pz-m.lp.z)**2)||1e-3;m.tr+=dd;while(m.tr>.3){m.tr-=.3;const k=m.tr/dd;pt(px+(m.lp.x-px)*k,py+(m.lp.y-py)*k,pz+(m.lp.z-pz)*k,rnd(-.3,.3),rnd(.2,.8),rnd(-.3,.3),rnd(.18,.3),.8,PAL.fireT,PO_SHRK);}}else m.lp=new V3();m.lp.set(px,py,pz);}}
function meteorHit(c){const x=c.x,z=c.z,F=PAL.fire;popFx(x,.6,z,F[0],2.4,.12);ring(_v3.set(x,.08,z),.3,4,.4,28,.2,F,{ta:.15});for(let i=0;i<24;i++){const a=Math.random()*6.283,e=rnd(.78,1.22),s=rnd(6,10);pt(x,.4,z,Math.cos(a)*Math.cos(e)*s,Math.sin(e)*s,Math.sin(a)*Math.cos(e)*s,rnd(.15,.3),rnd(1,1.4),i%3?PAL.rock:F,{g:9.8,fl:.06,bn:1});}
  for(let i=0;i<10;i++){_v.set(rnd(-1,1),rnd(0,1),rnd(-1,1)).normalize().multiplyScalar(rnd(5,9));pt(x,.5,z,_v.x,_v.y,_v.z,rnd(.3,.45),.35,F,{dr:5,cv:1});}for(let i=0;i<4;i++)pt(x+rnd(-1,1),.4,z+rnd(-1,1),rnd(-.3,.3),rnd(.5,.9),rnd(-.3,.3),rnd(.45,.6),2,PAL.smoke,PO_SMK);decal(x,0,z,2,8,'#3A2E2A','#2a2220');}
function thunderHit(q,big){const x=q.x,y=q.y,z=q.z;for(let i=0;i<8;i++)pt(x,y+.2,z,rnd(-8,8),rnd(1,8),rnd(-8,8),.03,.1,PAL.light,PO_SPK);fxo(.2,f=>{const s=(big?1.2:.6)*(f.t<.06?.4+.6*f.t/.06:Math.max(0,1-(f.t-.06)/.14));xbox(x,y+.4,z,s,s,s,PAL.light[3]);});ring(_v3.set(x,y+.05,z),.2,3,.3,18,.1,PAL.light,{ta:.1});decal(x,y,z,1.5,6,'#3A2E2A','#2B2F44');}
function rayEnemy(o,d,R){let best=null,bt=R;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const bb=enBox(e);_v.set(e.p.x-bb.w,e.y,e.p.z-bb.w);_v2.set(e.p.x+bb.w,e.y+bb.h,e.p.z+bb.w);const t=rayBox(o,d,_v,_v2,bt);if(t>=0&&t<bt){bt=t;best=e;}}return best?{e:best,t:bt}:null;}
/* 뷰모델 부착물 (궁극기): 개틀링 회전 총열 · 레일캐논 코일 고리·방열판 · 미사일 포드 */
const vmMat=[new THREE.MeshBasicMaterial({color:0x5C6166,vertexColors:true}),new THREE.MeshBasicMaterial({color:0x8A8F94,vertexColors:true}),new THREE.MeshBasicMaterial({color:0xA9DDEA,vertexColors:true}),new THREE.MeshBasicMaterial({color:0xCFCFCF,vertexColors:true}),new THREE.MeshBasicMaterial({color:0xFF5A4E,vertexColors:true})];
function vmBox(par,m,sx,sy,sz,x,y,z){const b=new THREE.Mesh(xGeo,vmMat[m]);b.scale.set(sx,sy,sz);b.position.set(x,y,z);par.add(b);return b;}
function vmMount(VM){const w=G.weapons[G.cur];if(!VM||!w||!w.tip)return null;const k=1/(VM.root.scale.x||1),grp=new THREE.Group(),ax=w.tip.clone().normalize();grp.position.copy(w.tip);grp.quaternion.setFromUnitVectors(XAX,ax);VM.g.add(grp);return {grp,k,a:0};}
function vmBarrel(VM){const B=vmMount(VM);if(!B)return null;const k=B.k;B.inner=new THREE.Group();B.inner.position.x=-.07*k;B.grp.add(B.inner);for(let i=0;i<6;i++){const a=i/6*6.283;vmBox(B.inner,i%2,.17*k,.012*k,.012*k,0,Math.cos(a)*.024*k,Math.sin(a)*.024*k);}vmBox(B.inner,0,.03*k,.06*k,.06*k,-.06*k,0,0);vmBox(B.inner,1,.02*k,.058*k,.058*k,.07*k,0,0);return B;}
function vmSpin(B,rps,dt){if(!B||!B.inner)return;B.a+=rps*6.283*dt;B.inner.rotation.x=B.a;}
function vmRings(VM){const B=vmMount(VM);if(!B)return null;const k=B.k;B.rings=[];for(let r=0;r<3;r++){const g=new THREE.Group();g.position.x=-(.03+.035*r)*k;g.scale.setScalar(.001);B.grp.add(g);for(let i=0;i<8;i++){polyPt(i/8,4,.785,_v);vmBox(g,2,.012*k,.012*k,.012*k,0,_v.x*.026*k,_v.z*.026*k);}B.rings.push(g);}// 뷰모델 크기: 포신 둘레 사각 고리
  B.sinks=[];for(let i=0;i<4;i++){const a=i*1.5708+.785,s=vmBox(B.grp,0,.035*k,.008*k,.008*k,-.15*k,Math.cos(a)*.022*k,Math.sin(a)*.022*k);s.userData.a=a;B.sinks.push(s);}return B;}
function vmOff(B){if(B&&B.grp&&B.grp.parent)B.grp.parent.remove(B.grp);}
function vmPods(){const pods=[];for(const s of [-1,1]){const g=new THREE.Group();vmBox(g,0,.1,.075,.13,0,0,0);vmBox(g,1,.104,.012,.134,0,.038,0);g.userData.tb=[];for(let i=0;i<6;i++)g.userData.tb.push(vmBox(g,i%2?1:0,.022,.022,.012,(i%3-1)*.03,((i/3)|0)*.028-.014,.066));g.position.set(s*.36,-.45,-.6);g.userData.s=s;VS_.add(g);pods.push(g);}return pods;}// 어깨 포드: 뒷면에 발사관 6개
function vmPodsPose(pods,t,kick){if(!pods)return;for(const g of pods){const s=g.userData.s,up=t<.2?0:t<.4?easeOB((t-.2)/.2,1.4):t<1.05?1:Math.max(0,1-(t-1.05)/.2),k=kick===s;g.position.set(s*.36,-.45+.56*up,-.6+(k?.025:0));g.rotation.set(.12*up,-s*.22,0);for(const b of g.userData.tb)b.material=vmMat[k&&Math.random()<.5?4:0];}}
function vmPodsOff(pods){if(pods)for(const g of pods)g.parent&&g.parent.remove(g);}
/* 매 프레임: 입자 · 시간효과 · 빔 · 트레이서 · 탄 몸통 · 상태 · 장판 · 연쇄 → 인스턴스 1번 업로드 */
function drawFx(dt){xn=0;updChain(dt);updPt(dt);updFxo(dt);updDec(dt);
  for(let i=BEAMS.length;i--;){const b=BEAMS[i];b.t+=dt;const k=b.t/b.life;if(k>=1){BEAMS.splice(i,1);continue;}xseg(b.ax,b.ay,b.az,b.bx,b.by,b.bz,b.w*(1-k*k),k<.25?mixc(b.c,LITE,.35,CR):b.c);}
  for(const o of PR)drawProj(o,dt);drawChan(dt);drawStatus(dt);for(const z of ZONES)drawZone(z,dt);
  XM.count=xn;XM.instanceMatrix.needsUpdate=true;XM.instanceColor.needsUpdate=true;}
const MFX={pt,ring,fxo,later,xbox,xq,xseg,tiles:drawTiles,decal,vbolt,strike,tracer:tracerFx,impact,explodeFx,popFx,iceShatter,teleSq,reticle,cloudFx,meteorFx,meteorHit,thunderHit,rayEnemy,chain:chainFrom,vmBarrel,vmSpin,vmRings,vmOff,vmPods,vmPodsPose,vmPodsOff,PAL,PO:{shrink:PO_SHRK,smoke:PO_SMK,spark:PO_SPK,pop:PO_POP},tn:(f,d,v,ty)=>tn(f,d,v,ty),palOf,polyPt,easeOB,muzzle:muzzleFx,stats:()=>({inst:xn,parts:PA.length,fxo:FXO.length,beam:CHB.on?CHB.a.toArray().map(v=>v.toFixed(2)).join(',')+'>'+CHB.b.toArray().map(v=>v.toFixed(1)).join(','):0})};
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
  const e={type,def,mdl,p,yaw:Math.atan2(-p.x,-p.z),hp:def.hp*hpm,max:def.hp*hpm,elite,boss,t,st:'walk',ph:rnd(0,6),atk:rnd(0,1),fl:0,burn:0,burnD:0,chill:0,frozen:0,wet:0,slowT:0,trapT:0,y:0,climb:null,cd:rnd(1,3),abil:rnd(3,6),phase2:false,sc,dead:false,kb:new V3(),spawnT:boss?2.5:.4};// 등장: 균열에서 0.4초 (보스 2.5초 제자리) — eanim.js
  if(def.tunnel){e.st='tunnel';e.target=pickTunnelTarget();e.digT=.7;e.spawnT=0;}// 땅굴: 0.7초 파고든 뒤 땅속
  if(elite)e.aura=EA.crown(mdl.root);// 정예 표식: 무광 조각 5개가 머리 위에서 돎 (빛 번짐 없음)
  if(boss)UI().bossBar(e,true);EN.push(e);G.meta.codex.en[type]=1;return e;}
function pickTunnelTarget(){const C=[];for(let z=0;z<NZ;z+=1)for(let x=0;x<NX;x+=1){const i=W.ci(x,0,z),m=W.CMAT[i];if(m&&W.CMATS[m]!=='core'){const d=Math.hypot(x-28,z-28);if(d<12)C.push([x,z]);}}return C.length?C[(Math.random()*C.length)|0]:null;}
const enBox=e=>{const h=e.type==='catapult'?2.2:e.type==='tower'?6.4:e.type==='dwarf'?1.3:1.85,w=e.type==='catapult'?1.1:e.type==='tower'?1:.32;return {h:h*e.sc,w:w*e.sc};};
function wardNear(e){for(const o of EN)if(!o.dead&&o.type==='mage'&&o!==e&&o.p.distanceTo(e.p)<4)return o;return null;}// 결계를 친 술사 (막이 맞으면 손이 밀림 — eanim.js)
/* 피해: 정면 −50% (기사) · 결계 −50% (마법) · 원소 연계 · 치명타 · 숫자 */
function dmgEnemy(e,amt,o){if(e.dead||e.st==='tunnel')return 0;if(e.guard&&G.phase!=='raid'){if(!(e.gTip>G.time)){e.gTip=G.time+1;UI().num(e.p.clone().setY(e.y+2.2),'무적','ar');}HFX.blocked(o);return 0;}/* 경비: 준비 시간엔 무적 */if(e.guard&&e.guard.n)provoke(e.guard.n);o=o||{};let a=amt;const ty=o.type||'phys';
  if(e.markU>G.time)a*=1.1;// 레이저 표식: 받는 피해 +10%
  if(e.def.front&&o.dir&&!o.ignFront){const f=new V3(Math.sin(e.yaw),0,Math.cos(e.yaw)),d=o.dir.clone().setY(0).normalize();if(f.dot(d)<-.5)a*=e.def.front;}
  if(['magic','fire','ice','light'].includes(ty)){const wm=e.type==='mage'?e:wardNear(e);if(wm){a*=.5;wm.wardK=.12;}}
  if(ty==='fire'){if(e.frozen>0||e.chill>0){steam(e);}e.burn=3;e.burnD=Math.max(e.burnD,amt*.15);}
  if(ty==='ice'){e.chill=2+.5*card('frost');}
  if(ty==='light'&&e.wet>0&&!o.chained){for(const n of EN)if(n!==e&&!n.dead&&n.wet>0&&n.p.distanceTo(e.p)<6){bolt(e.p.clone().setY(1.2),n.p.clone().setY(1.2),'#c890ff',4);dmgEnemy(n,amt*.6*(1+.25*card('combo')),{type:'light',chained:1});}}
  e.hp-=a;e.hk=Math.min(1,Math.max(e.hk||0,.5+a/e.max*4));e.hd=o.dir?o.dir.clone().setY(0).normalize():(e.hd||new V3(0,0,1));if(!e.def.noKB&&o.kb){e.kb.addScaledVector(o.kb,1/(e.boss?4:1));}
  HFX.hitE(e,a,o,ty);// 흰 번쩍임 · 맞은 적만 정지 · 숫자 · 히트마커 · 히트음 (hitfx.js)
  if(e.boss&&!e.phase2&&e.hp<e.max*.5){e.phase2=true;e.rageT=.9;HFX.freezeE(e,.1);UI().banner(e.def.n+' — 분노','#ff5470');}
  if(window.COOP&&COOP.cli){COOP.hit(e,a);return a;}if(e.hp<=0)kill(e,o.dir||new V3(0,0,1),o);return a;}
function steam(e){e.frozen=0;e.chill=0;e._shd=1;const c=e.p.clone().setY(e.y+1);steamFx(c);// 증기: 김 큐브가 커지며 오름 + 얼음 고리 2.2m (녹아서 파쇄 아님)
  for(const n of EN)if(!n.dead&&n.p.distanceTo(e.p)<3){n.wet=3;if(n!==e)dmgEnemy(n,60*(1+.25*card('combo')),{type:'magic'});}e.wet=3;}
function kill(e,d,o){if(e.dead)return;e.dead=true;G.stats.kills++;
  {const dd=d.clone().setY(0);if(dd.lengthSq()<1e-4)dd.set(0,0,1);dd.normalize();DYING.push(EA.die(e,dd,o));}// 쓰러짐 → 팔다리 분리 → 복셀 (eanim.js)if(e.boss){UI().bossBar(e,false);G.stats.bossKills++;HFX.bossKill(e);}
  const xpg=(e.def.xp||e.def.cost||1)+(e.elite?10:0)+(e.boss?50:0);if(e.beam){S.remove(e.beam);e.beam=null;}if(e.def.runner)supplyDrop(e);if(e.def.guardOnly)dropMat(e.p,2,e.def.drop);gainXP(xpg);G.ultG=Math.min(1,G.ultG+(e.elite||e.boss?.1:.02));SND.kill();
  if(e.elite||e.def.siege)HFX.trauma(.08,'kill');// 대형 처치만 흔들림 (일반 처치 정지는 hitE에서 맞은 적만)
  const pc=.30+.05*card('magnet');if(!e.def.runner&&(Math.random()<pc||e.elite))dropMat(e.p,e.elite?3:1,e.def.drop);// 적 특성별 재료 1개
  if(e.elite||e.boss)PICK.push(mkChest(e.p,e.boss?5:Math.random()<.08?4:2));}
const DYING=[];
// 복셀 터짐: 층마다 제 위치(떨어져 나간 팔다리 포함)에서 반구 방향 2~5m/s · 0.4~0.8초 · 원래 색, 최대 40개 (refs (14))
function shatter(e,d){const o=e.mdl,pr=o.pr,cl=pr.cells,tot=cl.length/6,n=Math.min(e.boss?40:28,tot|0);o.root.updateMatrixWorld(true);const v=new V3();
  for(const l of pr.L){const h=(l.anim&&l.anim.limb&&o.limbIn&&o.limbIn[l.anim.limb])||o.g,c0=l.c0||0,c1=l.c1==null?cl.length:l.c1,k=Math.round(n*(c1-c0)/6/Math.max(1,tot));if(!k)continue;h.updateMatrixWorld(true);
    for(let i=0;i<k;i++){const j=c0+((Math.random()*(c1-c0)/6)|0)*6;v.set(cl[j],cl[j+1],cl[j+2]).applyMatrix4(h.matrixWorld);const sp=rnd(2,5),a=Math.random()*6.283,u=Math.random(),hz=Math.sqrt(1-u*u)*sp;
      W.debris(v,new V3(Math.cos(a)*hz+d.x*1.2,u*sp,Math.sin(a)*hz+d.z*1.2),Math.max(.05,pr.c*1.6)*e.sc,[cl[j+3],cl[j+4],cl[j+5]],rnd(.4,.8));}}
  if(pr.key.startsWith('c:rift'))burst(o.root.position.clone().setY(e.y+.9*e.sc),['#38a59e','#276769','#7e4cc4'],e.boss?24:10,3,.06,.6);VX.free(o);}
function updDying(dt){EA.fx(dt,LADDERS);for(let i=DYING.length;i--;){const q=DYING[i];if(HFX.dyingHold(q.e,dt))continue;if(EA.dying(q,dt)){shatter(q.e,q.d);DYING.splice(i,1);}}}
function gainXP(x){G.xp+=x*(1+.1*card('sense'));while(G.xp>=xpNeed()){G.xp-=xpNeed();G.lv++;UI().queueLevel();if(heroTier()!==UI().lastTier){handMat.color.setHex(SLEEVE[heroTier()]);}}}
/* 재료 드랍: 공용 65% · 트리 35% (성향) — 레이드 끝에 코어로 빨려 들어감 */
function pickMatType(){const r=Math.random();if(r<.62)return r<.28?'wood':r<.5?'stone':'iron';const g=leanCount('gun'),m=leanCount('magic'),hi=Math.random()<.12+Math.min(.13,D.waveP(G.wave)*.01);
  if(Math.random()<(g+5)/(g+m+10))return hi?(Math.random()<.5?'titan':'tung'):(Math.random()<.55?'steel':'copper');return hi?'starw':(Math.random()<.34?'mana':Math.random()<.5?'rune':'oak');}
/* 줍기 (모션 C1: 마인크래프트 아이템 π초 둥실·1rad/s · 퀘이크3 엔티티마다 다른 주기·ITEM_SCALEUP · 마인크래프트 경험치 구슬 자석·초당 10개):
   위 3.5m/s + 옆 0.8~1.5m/s 튐(g15, 0.35 반발 1번, 닿으면 1.15/0.85 → 0.97/1.03 각 70ms) → 바닥 0.15m 위 ±0.05m·2초(+0~15%) 둥실 · 90°/s,
   0.35초 뒤 3m 안이면 25m/s²로 최대 10m/s(0.3m 위로 휨), 0.6m 안에서 100ms 줄며 HUD로 날아감. 무광 그림자 원판은 높이 따라 작아짐 */
const pickG=new THREE.BoxGeometry(.16,.16,.16),PSH=new THREE.InstancedMesh(new THREE.CircleGeometry(.12,10).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x140c14,transparent:true,opacity:.3,depthWrite:false}),96),PO=new THREE.Object3D();
PSH.count=0;PSH.frustumCulled=false;PSH.renderOrder=-1;S.add(PSH);let colT=0;
/* 적 특성별 재료: 특성 목록에서 하나, 강철·구리·마정석·룬은 웨이브 따라 상위 재료로 오를 확률 (기존 고급 확률과 같음) */
function traitMat(pool){const m=pool[(Math.random()*pool.length)|0],hi=Math.random()<.12+Math.min(.13,D.waveP(G.wave)*.01);if(!hi)return m;if(m==='steel'||m==='copper')return Math.random()<.5?'titan':'tung';if(m==='mana'||m==='rune')return 'starw';return m;}
function dropMat(p,n,pool){for(let i=0;i<n;i++){const m=pool&&pool.length?traitMat(pool):pickMatType();dropOne(p,m,pool?1:1+(Math.random()<.3?1:0));}}
function dropOne(p,m,amt,keep){const c=new THREE.Color(D.MAT[m].p[2]),mesh=new THREE.Mesh(pickG,new THREE.MeshBasicMaterial({color:c}));mesh.position.set(p.x,Math.max(.3,p.y+.4),p.z);S.add(mesh);
  const a=Math.random()*6.283,h=rnd(.8,1.5)*(keep?1.4:1);PICK.push({kind:'mat',m,mesh,amt,t:0,v:new V3(Math.cos(a)*h,3.5,Math.sin(a)*h),st:0,bn:0,sq:0,f:1+Math.random()*.15,c:0,keep:keep?1:0});}
/* 보급병 보상: 보스 웨이브 전엔 철 상자, 그 뒤엔 황금 상자 보상의 절반 (상자는 2배라 기본량 그대로). 바닥에 떨어지고 레이드가 끝나도 코어로 안 빨려 감 */
function supplyDrop(e){const k=G.wave>=D.BOSS_W?2:1,got=lootOf(k,e.p.x,e.p.z,0);for(const m in got){let a=got[m];while(a>0){const s=Math.min(3,a);dropOne(e.p,m,s,1);a-=s;}}UI().banner('보급병 처치! 떨어진 재료를 직접 주워요','#7fe0a0');}
// 떨어진 상자: 400ms 뒤로-감속으로 커지고 1.6초 숨쉬기, 가까이 가면 상자 박자(C2)로 뚜껑이 열린 뒤 보상 창
function mkChest(p,t){const mdl=VX.prop('chest',t);mdl.root.position.copy(p).setY(0);mdl.root.rotation.y=Math.random()*6.28;mdl.root.scale.setScalar(.01);S.add(mdl.root);return {kind:'chest',t,mdl,mesh:mdl.root,amt:t,age:0,op:-1};}
/* ---------- 보급 상자: 준비 시간마다 성 밖에 다시 생김. 멀수록 좋은 보상 · 센 경비 · 여는 데 오래 걸림 (하이리스크 하이리턴) ---------- */
const NESTS=[],NT=[{n:'나무 보급 상자',t:2,r:[36,46],guards:['warden','warden'],need:2,col:'#d8a868',cnt:2},{n:'철 보급 상자',t:4,r:[50,60],guards:['warden','warden','wardenH'],need:3,col:'#8fd8ff',cnt:1},{n:'황금 보급 상자',t:5,r:[62,72],guards:['wardenH','warden','warden','warden','wardenH'],need:4,col:'#ffd23a',cnt:1}];// 거리 2배 (기존 18~36m)
let chan=null;
function spawnNests(){for(let k=0;k<3;k++){const have=NESTS.filter(n=>!n.done&&n.k===k).length;for(let i=have;i<NT[k].cnt;i++)mkNest(k);}}
function mkNest(k){const T=NT[k];let x=0,z=T.r[0];for(let tries=0;tries<30;tries++){const a=Math.random()*Math.PI*2,r=rnd(T.r[0],T.r[1]);x=Math.sin(a)*r;z=Math.cos(a)*r;if(!NESTS.some(n=>!n.done&&Math.hypot(n.x-x,n.z-z)<9)&&!blockedAt(x,z))break;}
  const mdl=VX.prop('chest',T.t);mdl.root.position.set(x,0,z);mdl.root.rotation.y=Math.atan2(-x,-z);mdl.root.scale.setScalar(1.3+k*.3);S.add(mdl.root);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.16,.4,12,6,1,true),new THREE.MeshBasicMaterial({color:T.col,transparent:true,opacity:.2,depthWrite:false}));beam.position.set(x,6,z);S.add(beam);
  const n={k,x,z,mdl,beam,done:false,guards:[],born:G.time};
  const GN=T.guards.length;// 상자 전용 경비 (보급창 경비병·중갑병), 황금 상자 첫 경비는 정예
  for(let i=0;i<GN;i++){const t=T.guards[i],e=spawnEnemy(t,0,k===2&&i===0),a=i/GN*Math.PI*2;e.p.set(x+Math.cos(a)*1.9,0,z+Math.sin(a)*1.9);e.max=e.hp;e.guard={x:e.p.x,z:e.p.z,n};/* 전용 경비는 기본 체력이 높아 등급 배율 뺌 */e.yaw=Math.random()*6.28;e.spawnT=0;n.guards.push(e);}
  NESTS.push(n);}
const SUPB_G=new THREE.CylinderGeometry(.1,.3,10,6,1,true),SUPB_M=new THREE.MeshBasicMaterial({color:'#7fe0a0',transparent:true,opacity:.25,depthWrite:false});
function runE(e,dt){const def=e.def;if(e.runT==null){e.runT=0;e.runDir=Math.random()<.5?1:-1;e.beam=new THREE.Mesh(SUPB_G,SUPB_M);S.add(e.beam);UI().banner('보급병 출현! 잡으면 재료를 떨궈요 ('+def.life+'초 뒤 도망)','#7fe0a0');}
  e.runT+=dt;const r=Math.hypot(e.p.x,e.p.z)||1,ux=e.p.x/r,uz=e.p.z/r,dx=e.p.x-pl.p.x,dz=e.p.z-pl.p.z,pd=Math.hypot(dx,dz)||1,esc=e.runT>def.life,scared=!esc&&pd<12;
  let vx,vz;if(esc){vx=ux;vz=uz;}else{vx=-uz*e.runDir+(42-r)*.12*ux;vz=ux*e.runDir+(42-r)*.12*uz;if(scared){vx+=dx/pd*1.3;vz+=dz/pd*1.3;}}
  const L=Math.hypot(vx,vz)||1,sp=def.spd*(scared||esc?1.5:1)*(e.slowT>0?1-(e.slowK||0):1)*(e.rootT>0?0:1);e.p.x+=vx/L*sp*dt;e.p.z+=vz/L*sp*dt;
  {const rr=Math.hypot(e.p.x,e.p.z);if(!esc&&rr>58){e.p.x*=58/rr;e.p.z*=58/rr;}}
  e.yaw=Math.atan2(vx,vz);e.beam.position.set(e.p.x,e.y+5.5,e.p.z);
  if(esc&&r>66){e.dead=true;VX.free(e.mdl);S.remove(e.beam);e.beam=null;UI().toast('보급병이 빠져나갔어요');return;}
  animE(e,sp>0,dt);}
function provoke(n){for(const g of n.guards){if(g.dead||!g.guard)continue;g.prov=G.time+10;if(!g.aggro){g.aggro=true;g.windT=AG.windT;g.chargeT=AG.chargeT;UI().num(g.p.clone().setY(g.y+enBox(g).h+.4),'!','rush');}}}
function nestNear(){if(pl.p.y>1||pl.down>0)return null;for(const n of NESTS)if(!n.done&&Math.hypot(pl.p.x-n.x,pl.p.z-n.z)<3.3)return n;return null;}
function useNest(){const n=nestNear();if(!n)return false;if(G.phase!=='raid'){UI().toast('준비 시간엔 못 열어요 — 레이드 중에만 열 수 있어요');SND.no();return true;}if(chan)return true;chan={n,t:0,need:NT[n.k].need};
  for(const e of n.guards)if(!e.dead&&e.guard&&!e.aggro&&Math.hypot(e.p.x-pl.p.x,e.p.z-pl.p.z)<16){e.aggro=true;e.windT=AG.windT;e.chargeT=AG.chargeT;}
  UI().toast(NT[n.k].n+' 여는 중 — 맞거나 멀어지면 처음부터');SND.mag();return true;}
function lootOf(k,x,z,chest){const n={k,x,z},got={},add=(m,a)=>{if(a>0)got[m]=(got[m]||0)+a;},ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),gun=leanCount('gun')>=leanCount('magic');
  if(n.k===0){add('wood',ri(3,5));add('stone',ri(2,4));add('iron',ri(2,3));}
  else if(n.k===1){add('iron',ri(3,5));if(gun){add('steel',ri(3,5));add('copper',ri(2,3));add(Math.random()<.5?'titan':'tung',ri(1,2));}else{add('mana',ri(3,5));add('rune',ri(2,4));add('oak',ri(2,4));add('starw',ri(1,2));}}
  else{if(G.hyb)add('alloy',ri(2,4));const ex=G.hyb?0:2;if(gun){add('titan',ri(2,3)+ex);add('tung',ri(2,3)+ex);add('du',ri(1,2));}else{add('starw',ri(3,4)+ex*2);add('rune',ri(2,3));add(Math.random()<.5?'star':'wtree',ri(1,2));}add(D.SPECIALS[(Math.random()*D.SPECIALS.length)|0],1);if(chest&&Math.random()<.6)PICK.push(mkChest(new V3(n.x,0,n.z+1.5),4));}
  return got;}
function openNest(n){n.done=true;n.op=0;n.y0=n.mdl.root.rotation.y;OPENING.push(n);const T=NT[n.k],got=lootOf(n.k,n.x,n.z,1),gun=leanCount('gun')>=leanCount('magic');for(const m in got)got[m]*=2;// 보상 2배 (거리 2배 · 전용 경비)
  for(const m in got){G.inv[m]=(G.inv[m]||0)+got[m];G.meta.codex.mat[m]=1;}
  {const ch=n.k===1?.5:n.k===2?.8:0;if(Math.random()<ch){const br=gun?'gun':'magic',lv=n.k===1?[3]:[4,5],pool=[];for(const l of lv)pool.push(...((D.DEF_DROP[br]||{})[l]||[]));if(n.k===2&&G.hyb)pool.push(...D.DEF_DROP.hybrid[5]);const nw=pool.filter(id=>!G.bpBlank.has(id+'@1'));if(nw.length){const id=nw[(Math.random()*nw.length)|0];G.bpBlank.add(id+'@1');setTimeout(()=>UI().toast('방어시설 도면 획득: '+D.BPI[id].n+' — 작업대에서 만들어요'),1200);}}}
  for(const e of n.guards)if(!e.dead)e.guard=null;// 경비는 남아서 성을 치러 감
  const c=new V3(n.x,1,n.z);if(window.FX&&FX.gain)for(const m in got)FX.gain(c,m,got[m]);SND.kill();// 파편·뚜껑은 stepOpen(상자 박자), 재료는 HUD로 날아감(D5)
  UI().banner(T.n+' 획득!',T.col);UI().toast(Object.entries(got).map(([m,a])=>D.MAT[m].n+' +'+a).join(' · '));}
/* 보급 상자 둥지 (C3·C4·C2): 숨 1.00→1.04 · 1.6초(여는 동안 0.5초까지 빨라짐 = 마인크래프트 스포너, 마지막 0.3초 12Hz 0.02m 떨림) · 포자 2개/s 0.2m/s ·
   표지 기둥 0.5Hz · 생길 때 400ms 커짐. 열면 예비동작 180ms → 등급 틈 0/200/300ms → 뚜껑 160ms 112° → 105° → 무광 조각 4/8/16 */
const OPENING=[],NCOL=['#9A9A94','#4F7FB0','#C27A3A'];
const lidAt=q=>q<.16?.14+1.815*(1-(1-q/.16)**3):1.955-.122*Math.min(1,(q-.16)/.12);
function idleGuard(e,dt){if(e.dead||!e.guard||e.aggro||Math.hypot(e.guard.x-e.p.x,e.guard.z-e.p.z)>.6)return;// 경비 대기: 1.5~4초마다 ±35° 둘러보기 250ms (퀘이크3 머리) + 0.7초 2프레임 숨 (둠 STND)
  if(e.gy0==null){e.gy0=e.gyA=e.gyB=e.yaw;e.gyT=0;e.gyN=1.5+Math.random()*2.5;}e.gyT+=dt;if(e.gyT>=e.gyN){e.gyA=e.yaw;e.gyB=e.gy0+(Math.random()*2-1)*.61;e.gyT=0;e.gyN=1.5+Math.random()*2.5;}
  const q=Math.min(1,e.gyT/.25);e.yaw=e.gyA+(e.gyB-e.gyA)*q*q*(3-2*q);e.mdl.root.rotation.y=e.yaw;if(((G.time/.35)|0)%2)e.mdl.root.scale.y*=1.02;}
function stepOpen(n,dt){n.op+=dt;const r=n.mdl.root,lid=n.mdl.limbs&&n.mdl.limbs.lid,s0=1.3+n.k*.3,hold=[0,.2,.3][n.k],o=n.op;n.beam.material.opacity=Math.max(0,.2*(1-o/.3));r.position.x=n.x;
  if(o<.18){const q=o/.18;r.scale.set(s0,s0*(1-.06*Math.sin(q*Math.PI)),s0);r.rotation.y=n.y0+.035*Math.sin(q*Math.PI*4);return false;}
  r.rotation.y=n.y0;if(o<.18+hold){r.scale.setScalar(s0);if(lid)lid.rotation.x=-.14;return false;}
  const q=o-.18-hold;if(lid)lid.rotation.x=-lidAt(q);r.scale.setScalar(s0);
  if(!n.bu){n.bu=1;const c=new V3(n.x,.55*s0,n.z),col=NCOL[n.k];burst(c,[col,col,'#8a5a34','#5c4632'],[4,8,16][n.k],3,.1,.6,15);for(let j=0;j<4;j++)W.debris(new V3(n.x+rnd(-.3,.3),.5*s0,n.z+rnd(-.3,.3)),new V3(rnd(-.4,.4),rnd(.3,.8),rnd(-.4,.4)),.04,[.5,.48,.46],.6,6);}
  if(q>.7){const u=Math.min(1,(q-.7)/.2);r.scale.setScalar(s0*Math.max(.01,1-u*u));if(u>=1){VX.free(n.mdl);S.remove(n.beam);return true;}}return false;}
function updNests(dt){for(const n of NESTS){if(n.done)continue;const r=n.mdl.root,s0=1.3+n.k*.3,ch=chan&&chan.n===n?Math.min(1,chan.t/chan.need):0;n.ph=((n.ph||0)+dt*6.2832/(1.6-1.1*ch))%6.2832;
    const ap=Math.min(1,(G.time-(n.born||0))/.4),ae=ap<1?1+2.7*(ap-1)**3+1.7*(ap-1)**2:1;r.scale.setScalar(Math.max(.01,s0*ae*(1+.02*(1-Math.cos(n.ph)))));
    r.position.x=n.x+(ch>0&&chan.need-chan.t<.3?Math.sin(G.time*75.4)*.02:0);n.beam.material.opacity=(.14+.06*Math.sin(G.time*3.1416+n.k))*(1+ch);
    if((n.sp=(n.sp||0)+dt*2)>=1){n.sp--;W.debris(new V3(n.x+rnd(-.5,.5),.5,n.z+rnd(-.5,.5)),new V3(rnd(-.05,.05),.2,rnd(-.05,.05)),.05,[.42,.35,.31],2,0);}
    for(const e of n.guards)idleGuard(e,dt);}
  for(let i=OPENING.length;i--;)if(stepOpen(OPENING[i],dt))OPENING.splice(i,1);
  if(chan){const n=chan.n;if(n.done||pl.down>0||Math.hypot(pl.p.x-n.x,pl.p.z-n.z)>3.9){chan=null;UI().toast('상자 열기 취소 — 너무 멀어졌어요');}else{chan.t+=dt;if(chan.t>=chan.need){chan=null;openNest(n);}}}}
function clearNests(){for(const n of NESTS)if(!n.done){VX.free(n.mdl);S.remove(n.beam);}for(const n of OPENING){VX.free(n.mdl);S.remove(n.beam);}OPENING.length=0;NESTS.length=0;chan=null;}
/* ---------- 적 행동 ---------- */
// 때릴 칸: 적 가슴 높이(맞는 부위)에서 가까운 칸부터. 기둥이 비었으면(1칸 틈) 옆 벽 기둥을 때려 틈을 넓힘
const HIT_Y=[2,3,1,0];
function ensureCell(x,z){for(const [a,b] of [[x,z],[x+1,z],[x-1,z],[x,z+1],[x,z-1]])for(const y of HIT_Y){if(!W.inC(a,y,b))continue;const i=W.ci(a,y,b);if(W.CMAT[i]&&W.CMATS[W.CMAT[i]]!=='core')return [a,y,b];}return null;}
function hitStruct(x,y,z,dmg,type,att,src){const i=W.ci(x,y,z),m=W.CMATS[W.CMAT[i]];if(!m)return;const sid=W.CSID[i];
  const ri={phys:0,fire:1,exp:2,magic:1}[type]||0;let res=D.MAT[m]?D.MAT[m].res[ri]:1;if(W.CFL[i]&FL.feStone&&ri===0)res-=.1;if(W.CFL[i]&FL.magma&&ri===1)res=0;
  let d=dmg*res;if(W.CFL[i]&FL.guard)d*=.9;d*=barrierMul(x,z);
  if(att){if(W.CFL[i]&FL.thorn)dmgEnemy(att,5,{type:'phys'});if((W.CFL[i]&FL.magma)||m==='lava'){att.burn=3;att.burnD=Math.max(att.burnD,3);}}
  if(sid&&TUR.has(sid)){hurtTurret(TUR.get(sid),d);return;}
  // 월드 모션: 맞은 방향(근접은 공격자 → 칸, 폭발·탄은 터진 곳 → 칸)으로 칸이 흔들림 · 근접은 재질별 파편 · 폭탄 블록은 300ms 심지 (wfx.js)
  const sp=src||(att&&att.p?att.p.clone().setY((att.y||0)+1.1):null),dv=sp?W.cellCenter(x,y,z).sub(sp).normalize():null;if(att&&dv&&W.matImpact)W.matImpact(W.cellCenter(x,y,z).addScaledVector(dv,-CS*.5),dv,null,m,false);
  const r=W.hurtCell(x,y,z,d,dv);if(r===2&&m==='bomb'){const go=c=>explode(c,2.4,40,{struct:true,player:true,enemies:true});if(window.WFX)WFX.bomb(x,y,z,go);else go(W.cellCenter(x,y,z));}}
function meleeTarget(e){// 플레이어가 가까우면 플레이어
  const dy=Math.abs(TP.p.y-e.y);if(TP.down<=0&&dy<1.4&&Math.hypot(TP.p.x-e.p.x,TP.p.z-e.p.z)<1.25)return 'pl';
  for(const g of SUMMONS)if(!g.dead&&g.p.distanceTo(e.p)<1.2)return g;return null;}
/* 협동: TP = 이 적이 노리는 플레이어 (혼자면 늘 pl) */
let TP=null;const hurtTP=(d,src,k)=>TP===pl?hurtPlayer(d,src,k):COOP.hurt(TP,d,src,k);
/* 근접: 예고 → 멈춤 → 타격(이때 피해) → 끝 자세 → 복귀. 단계 시간은 eanim.js 표 (refs: DS3 예고+공격 ≥340ms), 공격 간격보다 길면 줄임 */
function meleeStart(e,w,rate){e.cd=rate;e.atkT=1e-4;e.atkW=w;e.atkHit=0;e.atkK=EA.atkK(e,rate);}
function meleeTick(e,dt){if(!(e.atkT>0))return;e.atkT+=dt;if(!e.atkHit&&e.atkT>=EA.hitT(e)){e.atkHit=1;e.swing=.35;meleeHit(e,e.atkW);}if(e.atkT>=EA.atkEnd(e))e.atkT=0;}
function meleeHit(e,w){const dm=e.def.dmg*(e.elite?1.5:1);if(w==='pl'){if(meleeTarget(e)==='pl')hurtTP(dm,e.p,'m');}else if(w==='core'){G.core.hp-=dm;UI().coreHit(dm);}
  else if(w&&w.p){if(!w.dead&&w.p.distanceTo(e.p)<1.6)w.hp-=dm;}else if(w&&w.block){const c=ensureCell(w.block[0],w.block[1]);if(c)hitStruct(c[0],c[1],c[2],dm*(e.def.wallX||1),'phys',e);}}
function thinkE(e,dt){if(HFX.holdE(e,dt))return;TP=window.COOP&&COOP.on?COOP.tgt(e):pl;const def=e.def;let mv=false,want=null;e.cd-=dt;e.abil-=dt;
  if(e.burn>0){e.burn-=dt;e.hp-=e.burnD*dt;/* 불꽃·불씨는 drawStatus (§10) */if(e.hp<=0){kill(e,new V3());return;}}
  e.chill-=dt;e.frozen-=dt;e.wet-=dt;e.slowT-=dt;e.trapT-=dt;if(e.rootT>0)e.rootT-=dt;if(e.slowT<=0)e.slowK=0;
  if(e.frozen>0){if(e.kb.lengthSq()>.001){e.p.addScaledVector(e.kb,dt);e.kb.multiplyScalar(Math.exp(-dt*1.5));}animE(e,false,dt);return;}// 얼면 넉백은 받되 얼음판처럼 미끄러짐
  if(e.kb.lengthSq()>.001){const s=e.boss?1:2;e.p.addScaledVector(e.kb,dt*s);e.kb.multiplyScalar(Math.exp(-dt*6*s));}// 넉백 미끄럼 τ 83ms (MC 지면 마찰), 밀리는 거리는 그대로 · 보스 돌진은 예전 속도
  // 함정 칸
  if(e.y<.1){const [cx,,cz]=W.toCell(e.p);if(W.inC(cx,0,cz)&&(W.CFL[W.ci(cx,0,cz)]&FL.trap)){const tk=W.CDIR[W.ci(cx,0,cz)];// 0 가시 · 1 철조망 · 2 가시덩굴 · 3 클레이모어
    if(tk===3){const c=W.cellCenter(cx,0,cz);W.setCell(cx,0,cz,null);explode(c.clone().setY(.4),2.6,110,{enemies:true});if(window.WFX)WFX.claymore(c);else flashAt(c.clone().setY(.6),'#ffb050',2.4,.18);SND.boom();if(e.dead)return;}
    else{e.hp-=(tk===1?8:tk===2?6:20)*dt;e.trapT=.3;if(window.WFX)WFX.trap(tk,cx,cz,e);if(tk===1){e.slowT=Math.max(e.slowT||0,.5);e.slowK=Math.max(e.slowK||0,.45);}if(tk===2&&!(e.vineCD>G.time)){e.vineCD=G.time+4;e.rootT=Math.max(e.rootT||0,1.2);if(window.WFX)WFX.vines(e.p.clone().setY(0));else burst(e.p.clone().setY(.3),['#466333','#6ae07c'],8,2,.08,.6);}if(e.hp<=0){kill(e,new V3());return;}}}}
  if(def.heal){e.healT=(e.healT||0)-dt;if(e.healT<=0){e.healT=1;let n=0;for(const o of EN)if(!o.dead&&o!==e&&o.p.distanceTo(e.p)<def.healR&&o.hp<o.max){o.hp=Math.min(o.max,o.hp+def.heal);EA.healFx(e,o);n++;}e.chanOn=n>0;}// 치유 틱 1초 (초당 회복량 그대로)
    if(e.chanOn&&!(e.chCD>0)&&e.st==='walk'&&e.y<.1){e.chan=(e.chan||0)+dt;if(e.chan>3){e.chan=0;e.chCD=1;}}else{e.chan=0;if(e.chCD>0)e.chCD-=dt;}}// 채널: 서서 최대 3초 → 1초 걷기
  if(e.spawnT>0||e.stunT>0||e.rageT>0||(!e.boss&&e.kb.lengthSq()>1&&e.y<.1&&e.st==='walk')){if(e.stunT>0)e.stunT-=dt;if(e.rageT>0)e.rageT-=dt;e.atkT=0;animE(e,false,dt);return;}// 등장 · 스태거 · 분노 포효 · 넉백 미끄럼 중엔 행동 못 함 (공격 끊김)
  if(def.runner){runE(e,dt);return;}
  meleeTick(e,dt);if(e.placeT<1.15){e.placeT+=dt;animE(e,false,dt);return;}// 사다리 세우는 동안 제자리 (밀어 올리기)
  if(e.chan>0&&!(e.atkT>0)&&!e.aggro&&!e.guard){animE(e,false,dt);return;}// 치유 채널: 서서 시전 (이동하면 끊김 — WoW 채널링)
  if(e.st==='tunnel'){// 땅굴: 파고들기 0.7초 → 땅속(흙더미만 보임, 못 맞힘) → 솟아오르기 0.6초(끝날 때까지 무적) — 모양은 eanim.js
    if(e.digT>0){e.digT-=dt;animE(e,false,dt);return;}if(e.emT>0){e.emT-=dt;if(e.emT<=0)e.st='walk';animE(e,false,dt);return;}
    const tg=e.target;if(!tg){e.st='walk';return;}const tp=W.cellCenter(tg[0],0,tg[1]);tp.y=0;const d=tp.clone().sub(e.p);d.y=0;const L=d.length();
    if(L<1.1){e.emT=.6;burst(e.p.clone().setY(.1),['#655038','#55422f','#463627'],20,3,.1,1);SND.boom();animE(e,false,dt);return;}
    e.yaw=Math.atan2(d.x,d.z);e.p.addScaledVector(d.normalize(),def.spd*1.3*dt);if(Math.random()<dt*10)W.debris(e.p.clone().setY(.05),new V3(rnd(-.6,.6),rnd(1,2.2),rnd(-.6,.6)),.07,W.litUp(W.ALB[W.MI.dirt][1]),.6);animE(e,false,dt);return;}
  if(e.st==='climb'){const c=e.climb;c.t+=dt;// 사다리·공성탑 오르기 → 위에서 넘어가 안쪽으로 뛰어내림
    if(c.ph===0){if(c.jmp){if(c.t>=.12){if(c.v0==null){const h=Math.max(.5,c.top),ta=.3+h*.04;c.g=2*h/(ta*ta);c.v0=2*h/ta;e.vy=c.v0;}e.vy-=c.g*dt;e.y+=e.vy*dt;if(e.vy<=0||e.y>=c.top){e.y=c.top;e.vy=0;c.ph=1;c.t=0;}}}// 점프: 예비 0.12초 → 포물선 g=2h/t², v0=2h/t
      else{e.y=Math.min(c.top,e.y+1.3*dt);const l=c.l;if(l&&l.p&&l.th!=null){const k=Math.min(1,dt*5),h=e.y*Math.tan(l.th);e.p.x+=(l.p.x+c.dir.x*h-e.p.x)*k;e.p.z+=(l.p.z+c.dir.z*h-e.p.z)*k;}if(e.y>=c.top){c.ph=1;c.t=0;}}}// 사다리 기울기 따라 붙어서 오름
    else if(c.ph===1){e.p.addScaledVector(c.dir,1.2*dt);const tg=meleeTarget(e);if(tg==='pl'&&e.cd<=0&&!(e.atkT>0))meleeStart(e,'pl',def.rate);if(c.t>1.4){c.ph=2;e.vy=1;}}
    else{e.vy-=14*dt;e.y+=e.vy*dt;e.p.addScaledVector(c.dir,1*dt);if(e.y<=0){e.y=0;e.st='walk';e.climb=null;e.landT=.18;EA.land(e);}}
    animE(e,true,dt);return;}
  // 원거리: 궁수 · 마법사 · 투석기 · 용사 마법사
  if(def.range){const tgt=rangedTarget(e);if(tgt){const d=tgt.p.distanceTo(e.p);if(d<def.range){if(!tgt.pl)e.stT=(e.stT||0)+dt;const ty=Math.atan2(tgt.p.x-e.p.x,tgt.p.z-e.p.z);e.yaw+=Math.atan2(Math.sin(ty-e.yaw),Math.cos(ty-e.yaw))*Math.min(1,dt*(e.type==='catapult'?1.5:7));
      const tl=EA.tel(e);if(e.cd<tl)e.aimT=(e.aimT||0)+dt;if(e.cd<=0&&e.aimT>=tl){e.cd=def.rate*(e.elite?.8:1);e.aimT=0;shootE(e,tgt);}animE(e,false,dt);return;}}e.aimT=0;}// 조준·당김·차징·감기를 끝까지 보여준 뒤에만 쏨 (예고 ≥340ms)
  if(e.type==='tower'&&e.deployed){animE(e,false,dt);return;}
  // 보스 기술
  if(e.boss){bossAbil(e,dt);if(e.cast&&(e.cast.k==='slam'||e.cast.t<e.cast.hit)){animE(e,false,dt);return;}}// 내려찍기 · 돌진 예고 중엔 제자리
  if(!def.range&&!def.siege&&e.y<.1){const pd=Math.hypot(TP.p.x-e.p.x,TP.p.z-e.p.z),out=TP.out&&TP.down<=0&&G.phase==='raid';
    if(e.aggro&&(!out||pd>AG.lose)&&!(e.prov>G.time))e.aggro=false;/* 맞은 경비는 10초 동안 끝까지 쫓아옴 */
    if(!e.aggro&&out&&pd<AG.see&&EN.reduce((n,o)=>n+(o.aggro&&!o.dead?1:0),0)<AG.max&&seeP(e)){e.aggro=true;e.windT=AG.windT;e.chargeT=AG.chargeT;UI().num(e.p.clone().setY(e.y+enBox(e).h+.4),'!','rush');tn(150,.28,.16,'sawtooth');tn(95,.4,.12,'square');}
    if(e.aggro){const dx=TP.p.x-e.p.x,dz=TP.p.z-e.p.z,d=Math.hypot(dx,dz);e.yaw=Math.atan2(dx,dz);
      if(e.windT>0)e.windT-=dt;else{e.chargeT-=dt;if(e.chargeT>0){e.ph+=dt*9;if(Math.random()<dt*40){W.debris(new V3(e.p.x+rnd(-.2,.2),.06,e.p.z+rnd(-.2,.2)),new V3(rnd(-.9,.9)-dx/d*1.5,rnd(.6,1.6),rnd(-.9,.9)-dz/d*1.5),.09,[.6,.5,.38],.5);if(Math.random()<.45)W.debris(new V3(e.p.x,e.y+rnd(.6,1.5),e.p.z),new V3(-dx/d*2,rnd(.1,.5),-dz/d*2),.05,[1,.25,.1],.3,-1,1);}}}
      if(e.windT<=0&&d>1.05){const sp=(e.chargeT>0?AG.charge:AG.chase)*(navSpd(e)/def.spd),nx=e.p.x+dx/d*sp*dt,nz=e.p.z+dz/d*sp*dt;if(blockedAt(nx,nz))e.aggro=false;else{e.p.x=nx;e.p.z=nz;mv=true;}}
      if(e.aggro){if(meleeTarget(e)==='pl'&&e.cd<=0&&!(e.atkT>0))meleeStart(e,'pl',def.rate*(e.elite?.8:1));
        for(const o of EN)if(o!==e&&!o.dead&&o.st!=='tunnel'&&Math.abs(o.y-e.y)<.5){const ox=e.p.x-o.p.x,oz=e.p.z-o.p.z,od=Math.hypot(ox,oz);if(od<.45&&od>0){e.p.x+=ox/od*(.45-od)*.5;e.p.z+=oz/od*(.45-od)*.5;}}
        animE(e,mv,dt);return;}}}
  if(e.guard){const gx=e.guard.x-e.p.x,gz=e.guard.z-e.p.z,gd=Math.hypot(gx,gz);if(gd>.6){const sp=navSpd(e);e.p.x+=gx/gd*sp*dt;e.p.z+=gz/gd*sp*dt;e.yaw=Math.atan2(gx,gz);animE(e,true,dt);}else animE(e,false,dt);return;}// 경비: 자리로 돌아가 대기
  const tg=meleeTarget(e);if(tg){want=tg;}
  const st=W.navStep(e.p);
  if(!want&&st.core&&Math.hypot(e.p.x,e.p.z)<2.6)want='core';
  if(!want&&st.block){const [bx,bz]=st.block;// 사다리 있으면 오르고, 없으면 부숨
    const ld=LADDERS.find(l=>!l.dead&&Math.abs(l.x-bx)<=1&&Math.abs(l.z-bz)<=1);
    if(ld&&!def.siege&&!e.boss){e.st='climb';e.yaw=Math.atan2(st.dir.x,st.dir.z);e.atkT=0;e.climb={ph:0,t:0,top:ld.top*CS,dir:st.dir.clone(),l:ld};return;}
    if(def.jump&&e.cd<=0){const top=W.colTop(bx,bz);e.st='climb';e.yaw=Math.atan2(st.dir.x,st.dir.z);e.atkT=0;e.climb={ph:0,t:0,top:top*CS,dir:st.dir.clone(),jmp:1};e.y=0;return;}
    if(def.ladder&&!e.placed&&W.colTop(bx,bz)>=2){e.placed=1;e.placeT=0;e.yaw=Math.atan2(st.dir.x,st.dir.z);placeLadder(bx,bz,st.dir,e);return;}
    if(e.type==='tower'){e.deployed=1;const top=W.colTop(bx,bz),ent={x:bx,z:bz,top:top+1,hp:e.hp,tower:e,dead:false};if(window.WFX)WFX.tower(e,ent);else LADDERS.push(ent);/* 다리 내려온 뒤 250ms에 오르기 시작 */UI().banner('공성탑이 성벽에 붙었어요','#ffc040');return;}
    want={block:[bx,bz]};}
  e.engaged=!!want;if(want){e.yaw=Math.atan2((want==='pl'?TP.p.x:want==='core'?0:want.p?want.p.x:W.cellCenter(want.block[0],0,want.block[1]).x)-e.p.x,(want==='pl'?TP.p.z:want==='core'?0:want.p?want.p.z:W.cellCenter(want.block[0],0,want.block[1]).z)-e.p.z);
    if(e.cd<=0&&!(e.atkT>0))meleeStart(e,want,def.rate*(e.elite?.8:1));}// 피해는 타격 순간 (meleeTick)
  else{let sp=navSpd(e)*(e.boss&&e.phase2?1.25:1);if(def.back){const ahead=EN.some(o=>!o.dead&&o!==e&&!o.def.back&&Math.hypot(o.p.x,o.p.z)<Math.hypot(e.p.x,e.p.z)-3);if(!ahead)sp*=.4;}
    if(def.siege&&e.type==='catapult'&&(e.stT||0)<=STRUCT_T*3){const r=Math.hypot(e.p.x,e.p.z);if(r<34){e.stT=(e.stT||0)+dt;animE(e,false,dt);return;}}
    e.p.addScaledVector(st.dir,sp*dt);e.yaw+=Math.atan2(Math.sin(Math.atan2(st.dir.x,st.dir.z)-e.yaw),Math.cos(Math.atan2(st.dir.x,st.dir.z)-e.yaw))*Math.min(1,dt*8);mv=true;}
  for(const o of EN)if(o!==e&&!o.dead&&o.st!=='tunnel'&&Math.abs(o.y-e.y)<.5){const dx=e.p.x-o.p.x,dz=e.p.z-o.p.z,d=Math.hypot(dx,dz),r=(e.def.siege||o.def.siege)?1.2:.45;if(d<r&&d>0){e.p.x+=dx/d*(r-d)*.5;e.p.z+=dz/d*(r-d)*.5;}}
  animE(e,mv,dt);}
// 적 자세(걷기·공격·조준·피격·넉백·빙결·등장·땅굴·공성 병기)는 eanim.js. 여기선 번쩍임(hitfx.js) · 떠다니는 장식 · 자세 호출만
function animE(e,mv,dt){const rw=e.windT>0&&((e.windT*14)|0)%2===0;HFX.flashE(e,e.frozen>0?iceMat:rw?rushMat:e.an&&e.an.tint?EA.riftMat:null);// 피격 번쩍임 4단계 (hitfx.js) · 보스 등장 색 교대
  VX.tick(e.mdl,G.time);EA.pose(e,mv,dt,AG);e.fl-=dt;}
const iceMat=new THREE.MeshBasicMaterial({color:0x9fdcff});
function placeLadder(bx,bz,dir,e){const top=W.colTop(bx,bz),mdl=VX.prop('ladder',tierOfWave(G.wave)),c=W.cellCenter(bx,0,bz);c.y=0;c.addScaledVector(dir,-.4);mdl.root.position.copy(c);mdl.root.rotation.y=Math.atan2(dir.x,dir.z);mdl.root.rotation.x=-.16;
  mdl.root.scale.y=Math.max(.4,top*CS/3.1);S.add(mdl.root);{const l={x:bx,z:bz,top,hp:50,mdl,dead:false,p:c};if(window.WFX)WFX.ladder(l,dir);else LADDERS.push(l);}/* 세우기 1.3초 뒤부터 오름 */UI().banner('사다리! 쏴서 부숴요','#ffc040');}
/* 원거리 표적: 고층 구조물 · 플레이어 (기획서 10장) */
function highestStruct(e,range){let best=null,bh=1;for(let z=0;z<NZ;z+=2)for(let x=0;x<NX;x+=2){const h=W.colTop(x,z);if(h>bh){const c=W.cellCenter(x,h-1,z);if(c.distanceTo(e.p)<range){bh=h;best={p:c,cell:[x,h-1,z]};}}}return best;}
function rangedTarget(e){const def=e.def;if(e.type==='catapult'){if((e.stT||0)>STRUCT_T*3)return null;/* 투석기도 60초 쏘면 다가옴 */const h=highestStruct(e,def.range);if(h)return h;return null;}
  const pd=Math.hypot(TP.p.x-e.p.x,TP.p.z-e.p.z);if(TP.down<=0&&pd<def.range&&(e.type==='archer'||floorOf(TP.p.y)>0||e.boss)){return {p:TP.p.clone().setY(TP.p.y+1.2),pl:true};}
  if((e.stT||0)>STRUCT_T)return null;/* 구조물만 쏘며 버티는 시간 제한: 넘으면 다가와 싸움 (안 그러면 웨이브가 안 끝남) */
  if(e.type==='archer'||e.type==='mage'){const h=highestStruct(e,def.range);if(h&&h.cell[1]>=5)return h;}if(e.type==='hmage'){const h=highestStruct(e,def.range);if(h)return h;}return null;}
const STRUCT_T=20;
function shootE(e,tg){EA.shot(e);const o=e.p.clone().setY(e.y+(e.type==='catapult'?2:1.5)),kind=e.type==='archer'?'arrow':e.type==='catapult'?'rock':e.type==='hmage'?'fireball':'mbolt';
  const t=tg.p.clone(),d=t.clone().sub(o),dist=d.length(),spd=kind==='rock'?16:kind==='arrow'?26:18,T=dist/spd;const v=d.multiplyScalar(1/T);const grav=kind==='rock'?9:kind==='arrow'?4:0;v.y+=grav*T*.5;
  spawnProj({p:o,v,kind,owner:'en',dmg:e.def.dmg*(e.elite?1.5:1),grav,life:T+2,src:e,r:kind==='rock'?.35:.18,expl:kind==='rock'?1.6:kind==='fireball'?2.2:0});}
function bossAbil(e,dt){if(e.cast){const c=e.cast;c.t+=dt;if(!c.done&&c.t>=c.hit){c.done=1;if(!e.dead)c.fn();}if(c.t>=c.end)e.cast=null;return;}if(e.abil>0)return;const d=e.p.length();// 기술 = 예고 자세(eanim.js) 뒤 c.hit초에 발동
  if(e.type==='paladin'){if(Math.random()<.5){e.abil=e.phase2?5:8;// 돌진: 벽을 크게 부수며 코어 쪽으로
      UI().banner('성기사단장 돌진!','#ff5470');e.cast={k:'charge',t:0,hit:.6,end:1.6,fn:()=>{const dir=W.navStep(e.p).dir;e.kb.addScaledVector(dir,9);for(let k=0;k<8;k++)setTimeout(()=>{if(e.dead)return;const [cx,,cz]=W.toCell(e.p.clone().addScaledVector(dir,1));for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let y=0;y<3;y++)if(W.inC(cx+dx,y,cz+dz))hitStruct(cx+dx,y,cz+dz,60,'phys',e);},k*120);}};}
    else{e.abil=e.phase2?6:10;// 방패 충격파: 들기 0.7 → 멈춤 0.5(바닥 고리) → 내려찍기 0.12 → 발동(1.32초) → 박힘 0.9 → 복귀 0.5
      e.cast={k:'slam',t:0,hit:1.32,end:2.72,fn:()=>{const c=e.p.clone().setY(.4);burst(c,ECOL.holy,40,7,.12,.7,0);EA.shock(e,6);HFX.boom(c,6);
      if(pl.p.distanceTo(e.p)<6){hurtPlayer(25,e.p,'m');const k=pl.p.clone().sub(e.p).setY(0).normalize();pl.vel.addScaledVector(k,8);pl.vy=4;}if(window.COOP&&COOP.on)for(const r of COOP.rem)if(!r.down&&r.p.distanceTo(e.p)<6)COOP.hurt(r,25,e.p,'m');
      const [cx,,cz]=W.toCell(e.p);for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++)if(dx*dx+dz*dz<=36)for(let y=0;y<3;y++)if(W.inC(cx+dx,y,cz+dz)&&W.CMAT[W.ci(cx+dx,y,cz+dz)])hitStruct(cx+dx,y,cz+dz,80,'exp',e);}};}}
  else if(e.type==='warrior'){e.abil=e.phase2?5:7;e.cast={k:'charge',t:0,hit:.45,end:1.4,fn:()=>{const dir=W.navStep(e.p).dir;e.kb.addScaledVector(dir,8);for(let k=0;k<6;k++)setTimeout(()=>{if(e.dead)return;const [cx,,cz]=W.toCell(e.p.clone().addScaledVector(dir,1));
      burst(e.p.clone().setY(1),ECOL.fire,10,3,.1,.5,-1);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let y=0;y<3;y++)if(W.inC(cx+dx,y,cz+dz))hitStruct(cx+dx,y,cz+dz,50,'fire',e);},k*130);}};}
  else e.abil=9;}
/* ---------- 탄: 플레이어 마법 · 적 화살/돌/화염구 · 포탑 포탄 ---------- */
const PR=[],projG=new THREE.BoxGeometry(1,1,1);
const PCOL={bolt:'#c890ff',fire:'#ff7a30',ice:'#8fd8ff',light:'#c890ff',life:'#6ae07c',arcane:'#a868ff',arrow:'#c8a070',rock:'#7e756b',fireball:'#ff7a30',mbolt:'#a868ff',cball:'#2a2a2e',shell:'#40f0d0',missile:'#ffc060'};
// 탄 몸통은 메쉬를 만들지 않고 drawProj()가 인스턴스 큐브로 그림 (탄마다 메쉬·재질 할당 없음)
function spawnProj(o){o.t=0;o.hit=new Set();PR.push(o);if(o.owner!=='pl'&&!o.vis&&window.COOP&&COOP.on&&!COOP.cli)COOP.prj(o);return o;}
function killProj(i){const o=PR[i];if(o.last)hitstop(40);PR.splice(i,1);}// 스웜 마지막 발만 히트스톱 40ms
function updProj(dt){for(let i=PR.length;i--;){const o=PR[i];o.t+=dt;if(o.t>o.life){if(o.field)spawnField(o.p.clone(),o);if(o.bz&&o.expl&&o.bz.u>=1)explode(o.p.clone(),o.expl,o.dmg,{enemies:true,kb:o.kb,elem:'missile',pl:o.pl});killProj(i);continue;}
    if(o.vis){o.v.y-=(o.grav||0)*dt;const st=o.v.clone().multiplyScalar(dt);if(o.p.y<0||W.rayGrid(o.p,st.clone().normalize(),st.length()+.05)||pl.p.clone().setY(pl.p.y+1).distanceTo(o.p)<.6){killProj(i);continue;}o.p.add(st);trailP(o,st.length());continue;}
    if(o.home&&o.owner==='pl')homeP(o,dt);
    if(o.missile!==undefined&&o.kind==='missile')missileP(o,dt);
    o.v.y-=(o.grav||0)*dt;const sf=o.ramp&&o.t<.12?.4+.6*(o.t/.12)*(o.t/.12):1,step=o.v.clone().multiplyScalar(dt*sf),L=step.length(),dir=step.clone().normalize();// 출발 40%→120ms 동안 100% (easeInQuad, 뒤처졌다 빨라짐)
    const wh=W.rayGrid(o.p,dir,L+.05);
    if(o.owner==='pl'||o.owner==='tur'){let done=false;for(const e of EN){if(e.dead||e.st==='tunnel'||o.hit.has(e))continue;const b=enBox(e),c=e.p.clone().setY(e.y+b.h/2);const pr=o.p.clone().addScaledVector(dir,clamp(c.clone().sub(o.p).dot(dir),0,L));
        if(Math.hypot(pr.x-c.x,pr.z-c.z)<b.w+o.r&&Math.abs(pr.y-c.y)<b.h/2+o.r){o.hit.add(e);if(o.expl){explode(pr,o.expl,o.dmg,{enemies:true,kb:o.kb,fire:o.fire,elem:o.elem,w:o.w,pl:o.pl});done=true;break;}
          if(o.field){spawnField(pr,o);done=true;break;}const ty=o.elem==='shell'?'phys':o.elem||'magic';const pd=o.w?pxDmg(o.w,e,o.dmg,{first:true}):o.dmg,pk=o.kb||(o.w&&o.w.px&&o.w.px.kb)||0;dmgEnemy(e,pd,{type:ty,dir,crit:o.crit,kb:pk?dir.clone().multiplyScalar(pk):null,mine:o.owner==='pl'&&!!(o.w||o.pl),hs:o.w?HFX.cls(o.w):null,at:pr});impact(pr,o.elem||'arcane');if(o.elem==='light')e._zt=G.time+.6;if(o.w){applyAmmo(e,pd,o.w,pr);pxHit(o.w,e,{});pxKill(o.w,e);}else if(o.elem==='light')chainFrom(e,o.dmg*.6,2+card('chain'));
          if(!o.pierce||o.hit.size>o.pierce){done=true;break;}}}
      for(const l of LADDERS)if(!done&&!l.dead&&!l.tower&&l.p&&o.p.distanceTo(l.p.clone().setY(1))<1.2){hurtLadder(l,o.dmg);done=true;}
      if(done){killProj(i);continue;}if(wh){const hp=o.p.clone().addScaledVector(dir,wh.t);if(o.expl)explode(hp,o.expl,o.dmg,{enemies:true,kb:o.kb,fire:o.fire,elem:o.elem,w:o.w,pl:o.pl});else if(o.field)spawnField(hp,o);else impact(hp,o.elem||'arcane');killProj(i);continue;}}
    else{// 적 탄: 플레이어 · 구조물 · 소환수
      const pc=pl.p.clone().setY(pl.p.y+1),rp=window.COOP&&COOP.on?COOP.rem.find(r=>!r.down&&r.p.clone().setY(r.p.y+1).distanceTo(o.p)<.55+o.r):null;if(rp&&!o.expl){COOP.hurt(rp,o.dmg,o.src?o.src.p:null);killProj(i);continue;}if(pl.down<=0&&pc.distanceTo(o.p)<.55+o.r){if(o.expl)explode(o.p,o.expl,o.dmg,{struct:true,player:true});else hurtPlayer(o.dmg,o.src?o.src.p:null);killProj(i);continue;}
      for(const g of SUMMONS)if(!g.dead&&g.p.clone().setY(1).distanceTo(o.p)<.7){g.hp-=o.dmg;killProj(i);o.gone=1;break;}if(o.gone)continue;
      if(wh&&!wh.ground&&W.inC(wh.cx,wh.cy,wh.cz)){const ci=W.ci(wh.cx,wh.cy,wh.cz),m=W.CMATS[W.CMAT[ci]];
        if(m==='mirror'&&Math.random()<.3+((W.CFL[ci]&FL.mirFe)?.1:0)){o.v.multiplyScalar(-1);o.owner='tur';o.hit=new Set();o.dmg*=2;ring(o.p,.08,.6,.18,12,.06,PAL.ice,{ta:.08,m:6,n:o.v.clone().normalize()});popFx(o.p.x,o.p.y,o.p.z,PAL.ice[0],.5,.06);continue;}// 거울 반사: 육각 막기 고리 (MCD 육각 방어막)
        const hp=o.p.clone().addScaledVector(dir,wh.t);if(o.expl)explode(hp,o.expl,o.dmg,{struct:true,player:true});else{hitStruct(wh.cx,wh.cy,wh.cz,o.dmg,o.kind==='fireball'||o.kind==='mbolt'?'fire':'phys',null,o.p);if(o.kind==='arrow')stickArrow(hp,o.v);else impact(hp,o.kind==='mbolt'?'arcane':o.kind==='fireball'?'fire':null,m);}killProj(i);continue;}
      if(wh&&wh.ground){if(o.expl)explode(o.p.clone().addScaledVector(dir,wh.t),o.expl,o.dmg,{struct:true,player:true});killProj(i);continue;}}
    o.p.add(step);trailP(o,L);}}
/* 착탄 impact()·연쇄 chainFrom()은 위 VFX 엔진 (§3·§6) */
/* 폭발: 적 · 구조물 · 플레이어 (기획서 12장: 흔들림 강 0.3초) */
function explode(p,r,dmg,o){o=o||{};if(o.w&&o.w.pairs&&o.w.pairs.includes('cluster')&&!o.sub&&!o.noAmmo&&o.enemies)for(let k=0;k<3;k++)explode(p.clone().add(new V3(rnd(-1.6,1.6),0,rnd(-1.6,1.6))),.8,dmg*.3,{enemies:true,sub:1,quiet:1,pl:o.pl});// 집속: 작은 폭탄 3개
const rr=r*(o.turret||o.pl?1+.15*card('he'):1);const msl=o.elem==='missile';if(!o.quiet)SND.boom();explodeFx(p,msl?1.2:rr,o.quiet||msl,o.elem);// 폭발 VFX (§3·§11) · 미사일은 작은 폭발(고리 1.2m)
  const dist=pl.p.distanceTo(p);if(msl){if(shake.tr<.4)HFX.trauma(.05,'m'+PR.length,p,40);}else if(!o.quiet)HFX.boom(p,rr);// 트라우마 .5×(1−d/2R) + 반경 안 흰 점멸 .15 (refs_hit 4)
  if(o.enemies)for(const e of EN){if(e.dead||e.st==='tunnel')continue;const d=e.p.clone().setY(e.y+.9).distanceTo(p);if(d<rr+.4){const k=e.p.clone().sub(p).setY(0).normalize().multiplyScalar(4*(o.kb||1)*(1+.2*card('kb')));
    {const fz=e.frozen>0,dd=dmg*(1-.4*d/(rr+.4))*(o.w&&o.w.mz&&o.w.mz.siege&&e.def.siege?o.w.mz.siege:1);dmgEnemy(e,dd,{type:o.w&&o.w.am.elem||'exp',kb:k,dir:k,mine:!!o.pl,hs:'exp'});if(fz&&!e.dead){iceShatter(e);}/* 빙결 중 폭발 = 얼음 파쇄 모습만 (피해 보너스 없음 · 피해 계산 뒤에 풀어서 '파쇄' 카드 그대로) */if(o.w&&!o.noAmmo){applyAmmo(e,dd,o.w,e.p.clone().setY(e.y+.9),{noExpl:1,noChain:1});pxHit(o.w,e,{expl:1});pxKill(o.w,e,{expl:1});}}if(o.fire||card('incen')){e.burn=3;e.burnD=Math.max(e.burnD,6*Math.max(1,card('incen')));}}}
  if((o.fire||card('incen'))&&G.evos.napalm&&o.enemies)ZONES.push({p:p.clone().setY(0),r:rr,t:0,life:3,kind:'fire'});
  if(o.struct){const [cx,cy,cz]=W.toCell(p),R0=Math.ceil(r/CS);for(let y=cy-R0;y<=cy+R0;y++)for(let z=cz-R0;z<=cz+R0;z++)for(let x=cx-R0;x<=cx+R0;x++){if(!W.inC(x,y,z)||!W.CMAT[W.ci(x,y,z)])continue;const d=W.cellCenter(x,y,z).distanceTo(p);if(d<r)hitStruct(x,y,z,dmg*(1-.5*d/r),'exp',null,p);}}if(window.WFX)WFX.blast(p,r,o);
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
  if(w.kind==='gun'){if(pl.reload>0){const sh=w.act&&w.act.shell,n=sh&&w.rl0?Math.floor((w.rl0-pl.reload-.12)/sh):0;if(n<1)return;w.ammo=Math.min(w.base.mag,w.ammo+n);pl.reload=0;}// 한 발씩 장전(산탄·유탄)은 쏘면 끊고 넣은 만큼만 (refs_guns 13)
    if(gun&&w.over>0){pl.cd=.2;return;}if(w.ammo<=0){Feel.dry(w);if(G.time-(w.dryT||-9)<.6)reload();else{w.dryT=G.time;pl.cd=.3;}return;}w.ammo--;}// 빈 탄창: 딸깍 → 0.3초 뒤 또는 두 번째 당김에 재장전 (refs_guns 22)
  else{const cost=b.mana;if(pl.mana<cost){SND.no();Feel.dry(w);pl.cd=.25;return;}pl.mana-=cost;}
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
  else{// 원소별 탄속 (§2, LoL 속도 비율): 얼음 CC 18 · 불 24 · 번개 40 · 그 외 28, 홀 ×1.4 · 완드는 ±10° 흩뿌린 뒤 유도로 휘어 들어감 (§7)
    const {o,d}=aimRay(sp,1),eS=el==='ice'?18:el==='fire'?24:el==='light'?40:28,spd=eS*(w.body==='scepter'?1.4:1),target=o.clone().addScaledVector(d,40),v=target.sub(mz).normalize();if(w.body==='wand'){v.x+=rnd(-.17,.17);v.y+=rnd(-.06,.12);v.z+=rnd(-.17,.17);v.normalize();}v.multiplyScalar(spd);
    spawnProj({p:mz.clone(),v,kind:'bolt',elem:el||(w.kind==='gun'?'shell':'arcane'),owner:'pl',dmg:w.mz.field?0:dmg,crit,pierce:w.pierce+card('pierce'),home:w.body==='wand'?2.5:1.2,life:2.2*w.range*(1+[0,.1,.25][floorOf(pl.p.y)]),r:.22,w,field:w.mz.field?dmg:0,ramp:1,v0:spd});
    flashAt(mz,PCOL[el]||w.col,.4,.08);ring(mz,.06,.45,.16,10,.04,palOf(el||(w.kind==='gun'?'shell':'arcane')),{ta:.08,n:d});SND.mag();}// 발사 순간 링 0.06→0.45m 80ms (Zelda 역충격파 → 방출)
  if(gun){w.heat+=w.heatPer;w.lastShot=G.time;if(w.perfN>0)w.perfN--;if(w.heat>=w.cap){w.heat=w.cap;w.over=H.over;Feel.overheat(w);UI().toast('과열 — 1.5초 식혀요');}}// 과열: 1.5초 못 쏨 · 총열에서 김
  const a=(pl.ads>.5?.6*(b.adsRec||1):1)*rec*(w.kind==='magic'?.5:1)*(gun?w.rec:(w.mz.lob?1.6:1)*(w.mz.pellets?1.5:1));HFX.recoil(.011*a,rnd(-.4,.4)*.007*a);Feel.kick(w,a);}// 조준 반동: 120ms 쉬면 쏘기 전 각도로 복귀 (hitfx.js)
/* 즉발 사격 한 줄 (총열 · 산탄 한 알 · 저격 · 빔) */
function hitscan(o,d,mz,dmg,crit,w,tracer){const R=w.rng?Math.max(90,w.rng*2):90*w.range,isBeam=w.style==='beam',wh=W.rayGrid(o,d,R),maxT=wh?wh.t:R,hits=[];
  for(const e of EN){if(e.dead||e.st==='tunnel')continue;const bb=enBox(e),x=e.p.x,z=e.p.z,y=e.y;const t1=rayBox(o,d,new V3(x-bb.w,y,z-bb.w),new V3(x+bb.w,y+bb.h*.8,z+bb.w),maxT);const t2=rayBox(o,d,new V3(x-bb.w*.8,y+bb.h*.8,z-bb.w*.8),new V3(x+bb.w*.8,y+bb.h,z+bb.w*.8),maxT);
    const t=t1>=0&&t2>=0?Math.min(t1,t2):t1>=0?t1:t2;if(t>=0)hits.push({e,t,head:t2>=0&&(t1<0||t2<=t1)});}
  hits.sort((a,b2)=>a.t-b2.t);const pierce=isBeam?99:w.pierce+card('pierce');let endT=maxT;const ty=w.am.elem||(w.kind==='magic'?'magic':'phys');
  const pairs=w.pairs||[],kbK=.6*(w.mz.kb?1.6:1)*(pairs.includes('storm')?1.5:1);
  for(let k=0;k<hits.length&&k<=pierce;k++){const h=hits[k],hp=o.clone().addScaledVector(d,h.t);const hk=w.px&&w.px.noHead?1:(w.px&&w.px.headK)||1.5;let dd=pxDmg(w,h.e,dmg*(h.head?hk:1)*rangeK(w,h.t),{first:k===0,idx:k,t:h.t}),cr=crit;
    if(!cr&&pairs.includes('hunter')&&h.e.markU>G.time&&Math.random()<.15){cr=true;dd*=w.crit||2;}if(w.sg&&w.sg.mark)h.e.markU=G.time+w.sg.mark;
    dmgEnemy(h.e,dd,{type:ty,dir:d,crit:cr||h.head,kb:d.clone().multiplyScalar((h.head||w.mz.kb||pairs.includes('storm'))?kbK:.15),/* 기본 넉백: 머리 0.6, 몸 0.15 (장비 넉백은 몸도 그대로) */ignFront:w.am.ignFront,mine:1,hs:HFX.cls(w),at:hp});
    applyAmmo(h.e,dd,w,hp);pxHit(w,h.e,{t:h.t});pxKill(w,h.e);if(tracer||k===0){impact(hp,w.am.elem||null,null,1);burst(hp,h.e.mdl.pr.key.startsWith('c:rift')?['#70826a','#38a59e','#53604e']:['#b8b0a0','#7a7468'],h.e.dead?8:4,2.4,.045,.35);}endT=h.t;
    if(G.evos.thunder&&pl.shots%5===0)chainFrom(h.e,dd*.6,2+card('chain'));}
  for(const l of LADDERS)if(!l.dead&&!l.tower&&l.p){const t=rayBox(o,d,l.p.clone().add(new V3(-.35,0,-.35)),l.p.clone().add(new V3(.35,l.top*CS,.35)),endT);if(t>=0){hurtLadder(l,dmg);endT=t;}}
  if(!hits.length&&wh&&!wh.ground&&tracer)impact(o.clone().addScaledVector(d,wh.t),w.am.elem||null,W.CMATS[W.CMAT[W.ci(wh.cx,wh.cy,wh.cz)]],1);// 벽: 그 칸 재료 색 조각
  const hp=o.clone().addScaledVector(d,Math.min(endT,maxT));if(isBeam)chanBeam(mz,hp,w.am.elem);else if(w.kind==='gun'){if(tracer)Feel.tracer(hp,w,mz);}/* 총 예광: 종류별 굵기·속도·간격 (기관총 4:1, 산탄 없음), 화면 총구에서 출발 (feel.js) */else if(mz.distanceTo(hp)>.6&&(tracer||Math.random()<.5))tracerFx(mz,hp,w.spread0?.045:w.mz.pellets?.022:.03,w.mz.pellets?.35:.7,150,palOf(w.am.elem||'arcane'));}// 마법 즉발 = 원소색 트레이서 · 빔 = 지속 채널 (§4) · 총 = 날아가는 트레이서 (§16)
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
  if(w.cap){const H=D.HEAT;if(w.heat>=w.cap*H.perfect){w.heat=0;w.over=0;w.perfN=H.perfN;UI().toast('완벽 냉각 — 다음 5발 치명 +20%');Feel.vent(1);}else{if(w.heat>w.cap*.3)Feel.vent(.4);w.heat=Math.max(0,w.heat-w.cap*H.reload);}}// 재장전 열 −40% · 90%↑면 완벽 냉각 (김 분출)
  w.rl0=pl.reload;w.dryT=0;SND.reload();}
/* 매 프레임: 열 식힘 · 과열 · 총열 열 색 · 정령 */
function tickWeapon(dt){const H=D.HEAT;for(const w of G.weapons)if(w&&w.cap){if(w.over>0)w.over=Math.max(0,w.over-dt);if(G.time-w.lastShot>H.delay)w.heat=Math.max(0,w.heat-w.cool*dt);}
  const w=G.weapons[G.cur];pl.adsHold=pl.ads>.6?(pl.adsHold||0)+dt:0;
  if(w&&w.dryT&&w.ammo<=0&&pl.reload<=0&&G.time-w.dryT>.3)reload();// 빈 탄창 딸깍 0.3초 뒤 자동 재장전 · 총열 열 색은 feel.js (연속 색 변화, 예전 3단계 모델 교체 없앰)
  tickSpirit(dt,w);}
/* 정령 (마법 4번째 파츠): 장착한 무기를 들고 있을 때만 1마리. 1인칭 = 화면 오른쪽 위 어깨 근처, 3인칭 = 오른쪽 어깨 위. 효과는 기존 원소·소환 규칙 그대로 */
const SPR={o:null,key:'',cd:1,t:0,n:0};
function spiritPos(){const o=SPR.o;if(pl.tp||!vmG.visible)return o&&pl.tp?o.root.position.clone():pl.p.clone().setY(pl.p.y+1.5);cam.updateMatrixWorld();return cam.localToWorld(o?o.root.position.clone():new V3(.34,.12,-.75));}
function tickSpirit(dt,w){const sp=w&&w.spirit,key=sp?sp.id+':'+sp.g:'';SPR.t+=dt;
  if(key!==SPR.key){if(SPR.o){VX.free(SPR.o);SPR.o=null;}SPR.key=key;SPR.cd=.4;SPR.n0=SPR.n;SPR.yw=null;if(sp)SPR.o=VX.spirit(sp.id,sp.g);}
  if(!SPR.o)return;const o=SPR.o,par=pl.tp?S:VS_;if(o.root.parent!==par){o.root.parent&&o.root.parent.remove(o.root);par.add(o.root);}
  // 대기: 시계방향 공전 100°/s · 위아래 ±6cm 0.5Hz (Ahri W·Isaac·Vampire Survivors) / 공격: 예비 120ms 찌그러짐(1.1,0.9,1.1)+뒤로 5cm → 발사 → 10cm 반동 후 200ms easeOutBack 복귀 / 대상이 있으면 대상을 봄 (lerp 10/s)
  if(SPR.n!==SPR.n0){SPR.n0=SPR.n;SPR.rk=.2;}SPR.rk=Math.max(0,(SPR.rk||0)-dt);const tg=G.phase==='raid'&&sp?nearestEnemy(pl.p,sp.r):null,wu=tg&&SPR.cd>0&&SPR.cd<.12?1-SPR.cd/.12:0,back=(SPR.rk>0?.1*(1-easeOB(1-SPR.rk/.2,1.7)):0)+.05*wu;
  const a=-SPR.t*1.745,bob=Math.sin(SPR.t*3.1416)*.06,bs=pl.tp?1.6:.55,rp=o.root.position;let want;
  if(pl.tp){const c=pl.p;rp.set(c.x+Math.cos(a)*1.1,c.y+1.5+bob,c.z+Math.sin(a)*1.1);want=tg?Math.atan2(tg.p.x-rp.x,tg.p.z-rp.z):pl.yaw+Math.PI;}
  else{rp.set(.36+Math.cos(a)*.08,.17+bob*.2,-.78+Math.sin(a)*.06);if(tg){cam.updateMatrixWorld();const q=cam.worldToLocal(tg.p.clone().setY(tg.y+1));want=Math.atan2(q.x-rp.x,q.z-rp.z);}else want=Math.PI+.6;}
  SPR.yw=SPR.yw==null?want:SPR.yw+Math.atan2(Math.sin(want-SPR.yw),Math.cos(want-SPR.yw))*Math.min(1,dt*10);o.root.rotation.set(0,SPR.yw,0);
  const bk=back*(pl.tp?1:.6);rp.x-=Math.sin(SPR.yw)*bk;rp.z-=Math.cos(SPR.yw)*bk;o.root.scale.set(bs*(1+.1*wu),bs*(1-.1*wu),bs*(1+.1*wu));
  o.root.visible=pl.down<=0&&!BUILD.on;VX.tick(o,G.time);
  if(G.phase!=='raid'||pl.down>0)return;SPR.cd-=dt;if(SPR.cd>0)return;
  const k=sp.k,dmg=(w.dmg||20)*(sp.dmg||0)*k,from=spiritPos(),me=pl.p.clone().setY(pl.p.y+1);SPR.cd=sp.cd;
  if(sp.el==='fire'){// 조준한 적에게 불탄 (화염 원소: 화상 · 빙결 적에 증기 폭발 — dmgEnemy 규칙 그대로)
    const {o:ro,d}=aimRay(0);let best=null,bd=1.6;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const c=e.p.clone().setY(e.y+1),t=c.clone().sub(ro).dot(d);if(t<0||t>sp.r)continue;const off=c.distanceTo(ro.clone().addScaledVector(d,t));if(off<bd){bd=off;best=c;}}
    if(!best){SPR.cd=.2;return;}spawnProj({p:from,v:best.sub(from).normalize().multiplyScalar(26),kind:'bolt',elem:'fire',owner:'pl',dmg,pierce:0,home:2,life:1.6,r:.14,sc:.6});popFx(from.x,from.y,from.z,PAL.fire[0],.3,.06);SPR.n++;return;}// 정령 탄 = 일반 탄의 0.6배 크기 (§9)
  if(sp.el==='ice'){let n=0;for(const e of EN){if(e.dead||e.st==='tunnel'||e.p.distanceTo(pl.p)>sp.r)continue;n++;// 빙결: 둔화 30% · 3타 빙결 (빙결 코어와 같은 규칙)
      dmgEnemy(e,dmg,{type:'ice'});e.slowT=Math.max(e.slowT||0,1.5);e.slowK=Math.max(e.slowK||0,.3);e.iceN=(e.iceN||0)+1;if(e.iceN>=3){e.iceN=0;e.frozen=1+.5*card('frost');}if(n<=8)shardFly(from,e.p.clone().setY(e.y+1));}
    if(n){ring(me.setY(pl.p.y+.08),.3,sp.r,.4,24,.08,PAL.ice,{ta:.25,m:6});SPR.n++;}else SPR.cd=.3;return;}// 서리 육각 파동 + 정령 → 적마다 얼음 조각
  if(sp.el==='light'){let best=null,bd=sp.r;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const dd=e.p.distanceTo(pl.p);if(dd<bd){bd=dd;best=e;}}
    if(!best){SPR.cd=.3;return;}bolt(from,best.p.clone().setY(best.y+1.2),'#c890ff',4);impact(best.p.clone().setY(best.y+1.2),'light',null,1);best._zt=G.time+.6;dmgEnemy(best,dmg,{type:'light'});chainFrom(best,dmg*.6,1+card('chain'),'light');SPR.n++;return;}
  if(sp.el==='summon'){// 소환 코어와 같은 규칙: 나무 소환수, 최대 2 + 소환수 카드
    if(SUMMONS.filter(s=>s.kind==='treant'&&!s.dead).length<2+card('smore')){addSummon('treant',pl.p.clone().add(new V3(rnd(-1.5,1.5),0,rnd(-1.5,1.5))).setY(0),160*k,18*k,null);SPR.n++;}
    SPR.cd=sp.cd*(1-.15*card('scd'));}}
function hurtLadder(l,d){l.hp-=d;if(l.hp<=0&&!l.dead){l.dead=true;if(l.mdl){if(window.WFX)WFX.ladderDie(l);else{l.mdl.root.updateMatrixWorld(true);burst(l.p.clone().setY(1),['#5d3f29','#4b3321','#704c32'],18,3,.08,1.2,14);VX.free(l.mdl);}}}}// 밀려 넘어짐 0.9초 + 오르던 적 떨어짐
/* ---------- 장판 (재생 · 불) ---------- */
const ZONES=[],ringTex=VXB.ringtex;
function spawnField(p,o){const w=o.w;p=p.clone();p.y=Math.max(0,p.y-.9);ZONES.push({p,r:w.mz.field,t:0,life:w.mz.fieldT+.55,kind:'field',dps:o.field*w.mz.dmg,slow:w.mz.slow,elem:w.am.elem,col:PCOL[w.am.elem]||'#a868ff',w});}// 예고 550ms 뒤 발동 → 피해 시간은 그대로(수명 +0.55)
function updZones(dt){for(let i=ZONES.length;i--;){const z=ZONES[i];z.t+=dt;// 모양은 drawZone (사각·육각 타일 고리, §5)
    if(z.kind==='fire'){for(const e of EN)if(!e.dead&&e.p.distanceTo(z.p)<z.r){e.burn=1;e.burnD=Math.max(e.burnD,15);}}
    else if(z.kind==='field'){if(z.t>=.55){z.acc=(z.acc||0)+dt;if(z.acc>=.25){z.acc-=.25;for(const e of EN)if(!e.dead&&e.st!=='tunnel'&&Math.hypot(e.p.x-z.p.x,e.p.z-z.p.z)<z.r){e.slowT=Math.max(e.slowT,.5);e.slowK=Math.max(e.slowK||0,z.slow+(z.w.slowK||0));if(z.w.px&&z.w.px.vuln)e.vulnT=G.time+.6;dmgEnemy(e,z.dps*.25,{type:z.elem||'magic'});if(z.w.px)pxKill(z.w,e);}}}}// 둔화 0.25초마다 갱신 · 나가도 1초 유지 (Lux E·Lissandra R)
    else if(z.kind==='ice'){}/* 얼음 장판은 그림만 (둔화 없음, 원래 규칙) */// 빙결 궁 여운: 둔화 30% 얼음 장판 3초
    else{if(!pl.out&&pl.p.distanceTo(z.p)<z.r)pl.hp=Math.min(pl.max,pl.hp+5*dt);z.acc=(z.acc||0)+dt;if(z.acc>.5){z.acc=0;const [cx,cy,cz]=W.toCell(z.p);for(let y=Math.max(0,cy-3);y<cy+5;y++)for(let zz=cz-6;zz<=cz+6;zz++)for(let x=cx-6;x<=cx+6;x++)if(W.inC(x,y,zz)){const i=W.ci(x,y,zz);if(W.CMAT[i]&&W.CHP[i]<W.CMAX[i])W.CHP[i]=Math.min(W.CMAX[i],W.CHP[i]+5);}}}
    if(z.t>z.life){if(z.m){S.remove(z.m);z.m.material.dispose();}ZONES.splice(i,1);}}}
/* ---------- 포탑 · 소환수 ---------- */
const TUR=new Map();let sidN=1;const SUMMONS=[];
function addTurret(type,x,y,z,hp,mult){const sid=sidN++;const cells=[];for(let dz=0;dz<2;dz++)for(let dx=0;dx<2;dx++){W.setCell(x+dx,y,z+dz,'tbase',hp/4,0,0,sid);cells.push([x+dx,y,z+dz]);}
  const t=Math.min(5,mult>=1.25?3:mult>=1.12?2:1)+(type==='rail'?2:0),mdl=VX.prop(type,t),c=W.cellCenter(x,y,z).add(new V3(CS*.5,CS*.5,CS*.5));mdl.root.position.copy(c);S.add(mdl.root);
  const tu={sid,type,x,y,z,cells,hp,max:hp,mult,mdl,cd:1,p:c.clone().setY(c.y+.6),golems:[],t};TUR.set(sid,tu);return tu;}
function hurtTurret(tu,d){tu.hp-=d;if(tu.hp<=0)removeTurret(tu);}
function removeTurret(tu){if(!TUR.has(tu.sid))return;TUR.delete(tu.sid);if(W.scatter){W.scatter(tu.p,'iron',null,{nC:8,nH:12,nD:8});for(let k=0;k<6;k++)W.debris(tu.p.clone().add(new V3(rnd(-.3,.3),rnd(0,.4),rnd(-.3,.3))),new V3(rnd(-.3,.3),.6,rnd(-.3,.3)),rnd(.2,.32),W.hx('#4A4642'),rnd(1.4,2),0,null,{k:1,dr:.8,gr:1.8,ramp:'smoke'});}else burst(tu.p,['#5c5c66','#3a3a40','#ffd080'],24,4,.1,1.2,14);SND.boom();VX.free(tu.mdl);for(const [x,y,z] of tu.cells)if(W.CSID[W.ci(x,y,z)]===tu.sid)W.breakCell(x,y,z,true);for(const g of tu.golems)g.hp=0;}
W.listeners.broken.push((x,y,z,m,sid)=>{if(sid&&TUR.has(sid))removeTurret(TUR.get(sid));});
function barrierMul(x,z){let k=1;const p=W.cellCenter(x,0,z);for(const tu of TUR.values())if(tu.type==='barrier'&&tu.p.distanceTo(p.setY(tu.p.y))<6)k=Math.min(k,1-.2*(1+.15*card('shield')));return k;}
function nearestEnemy(p,r){let best=null,bd=r;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const d=e.p.distanceTo(p);if(d<bd){bd=d;best=e;}}return best;}
/* ---------- 신규 방어시설 동작 (2026-12-09). 처리하면 true ---------- */
function aimT(tu,e){if(window.WFX)return WFX.aim(tu,e);tu.mdl.root.rotation.y=Math.atan2(e.p.x-tu.p.x,e.p.z-tu.p.z)-Math.PI/2;return true;}// 돌리는 속도·가속 제한 + 조준 끝나야 쏨 (wfx.js)
function lob(tu,e,spd,grav,dmg,ex,o){const mz=tu.p.clone().setY(tu.p.y+.7),tg=e.p.clone().setY(e.y+.4),d=tg.clone().sub(mz),T=Math.max(.4,d.length()/spd),v=d.multiplyScalar(1/T);v.y+=grav*T*.5;spawnProj(Object.assign({p:mz,v,kind:'cball',owner:'tur',dmg,grav,life:T+1,r:.22,expl:ex,turret:true,kb:1.6},o||{}));if(window.WFX)WFX.shot(tu,tg);else flashAt(mz,'#ffc070',.8,.1);SND.boom();}
function defTick(tu,dt,rng){const m=tu.mult,raid=G.phase==='raid',ty=tu.type;
  if(ty==='watch'){if(!window.WFX)tu.mdl.root.rotation.y+=dt*.2;return true;}// 망루는 안 돌고 깃발만 (wfx.js)
  if(ty==='mg'||ty==='sentry'){const e=nearestEnemy(tu.p,(ty==='mg'?24:30)*rng);if(!e)return true;if(!aimT(tu,e)||tu.cd>0||!raid)return true;const iv=!window.WFX?(ty==='mg'?.35:.18):ty==='mg'?.133:(tu.t||1)>=2?.135:.225;tu.cd=iv;// 연사: 기관총 450rpm(M2HB) · 센트리 1단 225ms/2단+ 135ms(TF2), 초당 피해는 그대로
    const a=tu.p.clone().setY(tu.p.y+.55),b=e.p.clone().setY(e.y+.9);if(window.WFX)WFX.shot(tu,b);else beam(a,b,ty==='mg'?'#ffd890':'#9ae0ff',.03,.05);dmgEnemy(e,(ty==='mg'?9*iv/.35:8*iv/.18)*m,{type:'phys',dir:b.clone().sub(a).normalize()});if(Math.random()<.3)SND.shot&&SND.shot();return true;}
  if(ty==='mortar'){const e=nearestEnemy(tu.p,32*rng);if(!e||e.p.distanceTo(tu.p)<4)return true;if(!aimT(tu,e)||tu.cd>0||!raid)return true;tu.cd=3.2;lob(tu,e,14,14,70*m,3);return true;}
  if(ty==='battery'){const e=nearestEnemy(tu.p,34*rng);if(!e)return true;if(!aimT(tu,e)||tu.cd>0||!raid)return true;tu.cd=4.5;lob(tu,e,24,6,200*m,3.5,{r:.3,kb:2.4});return true;}
  if(ty==='firetower'){const e=nearestEnemy(tu.p,24*rng);if(!e||tu.cd>0||!raid)return true;tu.cd=1.6;const a=tu.p.clone().setY(tu.p.y+1.6),dir=e.p.clone().setY(e.y+.9).sub(a).normalize();if(window.WFX)WFX.fireShot(tu,dir.clone());
    spawnProj({p:a,v:dir.multiplyScalar(24),kind:'bolt',elem:'fire',owner:'pl',dmg:28*m,pierce:0,home:2,life:1.6,r:.16});for(const o of EN)if(!o.dead&&o.p.distanceTo(e.p)<2){o.burn=Math.max(o.burn||0,3);o.burnD=Math.max(o.burnD||0,6*m);}return true;}
  if(ty==='frost'){tu.acc=(tu.acc||0)+dt;if(tu.acc<.5)return true;tu.acc=0;for(const e of EN){if(e.dead||e.p.distanceTo(tu.p)>8*rng)continue;e.slowT=Math.max(e.slowT||0,.7);e.slowK=Math.max(e.slowK||0,.45);e.chill=Math.max(e.chill||0,.6);if(raid)dmgEnemy(e,2*m,{type:'magic'});tu.hitN=1;}if(tu.hitN&&window.WFX)WFX.frost(tu,8*rng);tu.hitN=0;return true;}
  if(ty==='spire'){if(tu.cd>0||!raid)return true;let e=nearestEnemy(tu.p,20*rng);if(!e)return true;tu.cd=1.4;if(window.WFX)WFX.gemPop(tu);let a=tu.p.clone().setY(tu.p.y+2.2);const hit=new Set();
    for(let k=0;k<4&&e;k++){hit.add(e);const b=e.p.clone().setY(e.y+.9);bolt(a,b,'#9ae8ff');dmgEnemy(e,45*m*(1-k*.15),{type:'magic'});a=b;let best=null,bd=6;for(const o of EN){if(o.dead||hit.has(o))continue;const d=o.p.distanceTo(e.p);if(d<bd){bd=d;best=o;}}e=best;}SND.zap();return true;}
  if(ty==='meteor'){if(tu.pend){tu.pend.t-=dt;if(tu.pend.t<=0){const c=tu.pend.p;explode(c,3,180*m,{enemies:true});if(!window.WFX)flashAt(c.clone().setY(1),'#fff0a0',4,.25);SND.boom();tu.pend=null;}return true;}
    if(tu.cd>0||!raid)return true;const e=nearestEnemy(tu.p,30*rng);if(!e)return true;tu.cd=6;const c=e.p.clone().setY(.3);tu.pend={p:c,t:.9};if(window.WFX){WFX.meteor(c,.9);WFX.gemPop(tu);}else{beam(c.clone().setY(24),c,'#e8dcff',.2,.9);flashAt(c,'#b8a0ff',1.6,.9);}return true;}
  if(ty==='sapling'){tu.acc=(tu.acc||0)+dt;tu.rt=(tu.rt||0)-dt;if(tu.acc>1){tu.acc=0;const [cx,,cz]=[tu.x,tu.y,tu.z];for(let y=0;y<NY;y++)for(let z=cz-8;z<=cz+8;z++)for(let x=cx-8;x<=cx+8;x++)if(W.inC(x,y,z)){const i=W.ci(x,y,z);if(W.CMAT[i]&&W.CHP[i]<W.CMAX[i])W.CHP[i]=Math.min(W.CMAX[i],W.CHP[i]+W.CMAX[i]*.03);}}
    if(raid&&tu.rt<=0){tu.rt=5;for(const e of EN)if(!e.dead&&e.p.distanceTo(tu.p)<6*rng){e.rootT=Math.max(e.rootT||0,1.2);if(window.WFX)WFX.vines(e.p.clone().setY(0));else burst(e.p.clone().setY(.3),['#466333','#6ae07c'],6,2,.08,.6);}}return true;}
  if(ty==='sky'){if(tu.cd>0||!raid)return true;const e=nearestEnemy(tu.p,40*rng);if(!e)return true;tu.cd=5;const c=e.p.clone().setY(e.y+.5);if(window.WFX){const g0=c.clone().setY(e.y);WFX.skyMark(g0,.4);WFX.gemPop(tu);WFX.later(.4,()=>{WFX.strike(g0);explode(c,2.5,260*m,{enemies:true});SND.zap();});return true;}beam(c.clone().setY(30),c,'#80f0ff',.35,.35);beam(c.clone().setY(30),c,'#ffffff',.12,.3);explode(c,2.5,260*m,{enemies:true});flashAt(c,'#80f0ff',3,.2);SND.zap();return true;}
  return false;}
function watchK(tu){for(const w of TUR.values())if(w!==tu&&w.type==='watch'&&w.p.distanceTo(tu.p)<6)return 1.2;return 1;}
function updTurrets(dt){for(const tu of TUR.values()){VX.tick(tu.mdl,G.time);if(window.WFX)WFX.turret(tu,dt);tu.cd-=dt;const fl=floorOf(tu.y*CS),rng=(1+[0,.1,.25][fl])*watchK(tu);if(defTick(tu,dt,rng))continue;
    if(tu.type==='cannon'){const e=nearestEnemy(tu.p,22*rng);if(e){if(aimT(tu,e)&&tu.cd<=0&&G.phase==='raid'){tu.cd=2;const acc=fl===0?.6:1,tg=e.p.clone().setY(e.y+.6).add(new V3(rnd(-acc,acc),0,rnd(-acc,acc))),mz=tu.p.clone();
        const d=tg.clone().sub(mz),T=d.length()/22,v=d.multiplyScalar(1/T);v.y+=6*T*.5;spawnProj({p:mz,v,kind:'cball',owner:'tur',dmg:60*tu.mult,grav:6,life:T+1,r:.2,expl:2,turret:true,kb:1.4,fire:card('incen')>0});if(window.WFX)WFX.shot(tu,tg);else flashAt(mz,'#ffc070',.8,.1);SND.boom();}}}
    else if(tu.type==='rail'){const e=nearestEnemy(tu.p,30*rng);if(e){if(aimT(tu,e)&&tu.cd<=0&&G.phase==='raid'){tu.cd=1.5;const a=tu.p.clone(),d=e.p.clone().setY(e.y+.9).sub(a).normalize(),b=a.clone().addScaledVector(d,30*rng);
        beam(a,b,'#40f0d0',.12,.18);if(window.WFX)WFX.shot(tu,b);for(const o of EN){if(o.dead)continue;const c=o.p.clone().setY(o.y+.9),t=c.clone().sub(a).dot(d);if(t>0&&c.distanceTo(a.clone().addScaledVector(d,t))<.8)dmgEnemy(o,120*tu.mult,{type:'magic',dir:d});}SND.zap();}}}
    else if(tu.type==='barrier'){tu.acc=(tu.acc||0)+dt;for(const e of EN)if(!e.dead&&e.p.distanceTo(tu.p)<6)e.slowT=.3;if(tu.acc>1){tu.acc=0;const [cx,cy,cz]=[tu.x,tu.y,tu.z];for(let y=0;y<NY;y++)for(let z=cz-12;z<=cz+12;z++)for(let x=cx-12;x<=cx+12;x++)if(W.inC(x,y,z)){const i=W.ci(x,y,z);if(W.CMAT[i]&&W.CHP[i]<W.CMAX[i]&&Math.hypot(x-cx,z-cz)<12)W.CHP[i]=Math.min(W.CMAX[i],W.CHP[i]+2*(1+.15*card('shield')));}}}
    else if(tu.type==='summon'){tu.golems=tu.golems.filter(g=>!g.dead);const want=2+card('smore');tu.rc=(tu.rc||0)-dt;if(tu.golems.length<want&&tu.rc<=0){tu.rc=20*(1-.15*card('scd'));{const sp=()=>{if(TUR.has(tu.sid))tu.golems.push(addSummon('golem',tu.p.clone().setY(0).add(new V3(rnd(-1,1),0,rnd(-1,1))),300*tu.mult,15,tu.p));};if(window.WFX)WFX.circle(tu.p.clone().setY(tu.p.y-.55),sp);else sp();}}}}
  for(let i=SUMMONS.length;i--;){const s=SUMMONS[i];if(s.hp<=0&&!s.dead){s.dead=true;summonOut(s);}
    if(s.dead){SUMMONS.splice(i,1);continue;}const r=s.mdl.root;
    if(s.spawnT>0){s.spawnT-=dt;const u=1-s.spawnT;if(u<.6){r.scale.setScalar(.001);continue;}// 예고 0.6초 → 조립 0.4초(아래부터 easeOutBack 1.15) → 착지 (§8)
      if(!s.asm){s.asm=1;summonAsm(s);}const q=Math.min(1,(u-.6)/.4);r.scale.set(.7+.3*q,Math.max(.001,easeOB(q,1.15)),.7+.3*q);r.position.set(s.p.x,0,s.p.z);r.rotation.set(0,s.yaw,0);if(s.spawnT<=0)summonLand(s);VX.tick(s.mdl,G.time);continue;}
    const home=s.home||pl.p,e=nearestEnemy(s.p,10);let mv=false;
    if(e){const d=e.p.clone().sub(s.p).setY(0),L=d.length();s.yaw=Math.atan2(d.x,d.z);if(L>1.1){s.p.addScaledVector(d.normalize(),1.8*dt);mv=true;}else{s.cd-=dt;if(s.cd<=0){s.cd=1;dmgEnemy(e,s.dmg,{type:'phys',dir:d});s.sw=.3;s.hitP=e.p.clone();s.hitD=0;}}}
    else{const d=home.clone().sub(s.p).setY(0),L=d.length();if(L>2.5){s.p.addScaledVector(d.normalize(),2*dt);s.yaw=Math.atan2(d.x,d.z);mv=true;}}
    // 걷기: 뒤뚱(통통 .07 · 기울임 .09 · 디딜 때 찌그러짐) / 공격 0.3초: 젖힘 → 40%에 내려침 → 복귀, 내려칠 때 고리 0.6m + 큐브 6개 (§3 소환수 공격)
    s.ph+=dt*(mv?7:0);const u=s.sw>0?1-s.sw/.3:1,sm=x=>x*x*(3-2*x),lean=s.sw>0?(u<.3?-.3*sm(u/.3):u<.45?-.3+.85*sm((u-.3)/.15):.55*(1-sm((u-.45)/.55))):0;
    if(s.sw>0&&u>=.45&&!s.hitD&&s.hitP){s.hitD=1;const P=s.kind==='golem'?PAL.arcane:PAL.summon;ring(_v3.set(s.hitP.x,.05,s.hitP.z),.1,.6,.25,10,.07,P,{ta:.08});for(let k=0;k<6;k++)pt(s.hitP.x,.3,s.hitP.z,rnd(-2,2),rnd(1,3),rnd(-2,2),.07,.35,[P[1],P[2]],{g:9.8,cv:1});}
    const sq=mv?1-.06*Math.abs(Math.cos(s.ph)):s.sw>0&&u>.4&&u<.6?.92:1,sw2=1/Math.sqrt(sq);r.scale.set(sw2,sq,sw2);
    r.position.set(s.p.x,mv?Math.abs(Math.sin(s.ph))*.07:0,s.p.z);r.rotation.set(lean,s.yaw,mv?Math.sin(s.ph)*.09:0);s.sw-=dt;VX.tick(s.mdl,G.time);}}
/* 소환 등장·퇴장 (§8): 바닥 1.5m 사각 고리 + 큐브 12개 상승(600ms) → 큐브가 고리에서 몸으로 모여 조립(400ms) → 착지 고리 0→2m · 작은 범위 피해 · 1프레임 밝은 팝 / 퇴장 350ms: 0.2m 가라앉으며 위부터 줄어듦 → 연기 고리 0.6m */
function summonTele(s){const P=s.kind==='golem'?PAL.arcane:PAL.summon,x=s.p.x,y=s.p.y,z=s.p.z;fxo(.6,(f,k)=>teleSq(x,y,z,.75,k,P));for(let i=0;i<12;i++){polyPt(i/12,4,.785,_v);pt(x+_v.x*1.06,y+.05,z+_v.z*1.06,0,.6,0,.08,.6,[P[1],P[2]],PO_SHRK);}}
function summonAsm(s){const P=s.kind==='golem'?PAL.arcane:PAL.summon,x=s.p.x,z=s.p.z;for(let i=0;i<14;i++){polyPt(i/14,4,.785,_v);const sx=x+_v.x*1.06,sz=z+_v.z*1.06,ty=.3+Math.random()*1.1;pt(sx,.1,sz,(x-sx)/.35,(ty-.1)/.35,(z-sz)/.35,.09,.35,[P[1],P[0]],PO_SHRK);}}
function summonLand(s){const P=s.kind==='golem'?PAL.arcane:PAL.summon;ring(_v3.set(s.p.x,.05,s.p.z),.2,2,.3,18,.09,P,{ta:.12});popFx(s.p.x,.8,s.p.z,PAL.summon[0],1,.05);for(const e of EN)if(!e.dead&&e.st!=='tunnel'&&e.p.distanceTo(s.p)<2)dmgEnemy(e,s.dmg,{type:'phys'});s.mdl.root.scale.setScalar(1);}
function summonOut(s){const r=s.mdl.root,y0=r.position.y;fxo(.35,(f,k)=>{r.position.y=y0-.2*k;r.scale.set(1-.3*k,Math.max(.001,1-k*k),1-.3*k);},{end:()=>{VX.free(s.mdl);ring(_v3.set(s.p.x,.05,s.p.z),.1,.6,.35,10,.12,[PAL.summon[2],PAL.smoke[1]],{ta:.15});for(let i=0;i<6;i++)pt(s.p.x+rnd(-.3,.3),.2,s.p.z+rnd(-.3,.3),rnd(-.4,.4),rnd(.4,.9),rnd(-.4,.4),.18,.6,PAL.smoke,PO_SMK);}});}
function addSummon(kind,p,hp,dmg,home){const mdl=VX.prop(kind,2);mdl.root.position.copy(p);mdl.root.scale.setScalar(.001);S.add(mdl.root);const s={kind,p:p.clone(),hp:hp*(1+.2*card('shp')),dmg,mdl,yaw:0,ph:0,cd:1,home,dead:false,spawnT:1};SUMMONS.push(s);summonTele(s);return s;}
/* ---------- 건설 (B): 미리보기 → 설치. 받침 없으면 못 놓음 ---------- */
const BUILD={on:false,sel:0,rot:0,tool:'place',ghost:null,cells:null,ok:false,why:''};
const ghostMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(CS*1.01,CS*1.01,CS*1.01),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false}),200);ghostMesh.count=0;ghostMesh.frustumCulled=false;S.add(ghostMesh);
/* 미리보기 움직임 (refs_world 17: Valheim 유령·빨강 · Townscaper): 칸을 옮기면 임계 감쇠 스프링으로 60ms에 따라붙음 · 회전 90°는 80ms ease-out · 못 놓는데 누르면 ±0.03m 3번/150ms · 1px 어두운 테두리 */
const GH={off:new V3(),v:new V3(),anc:null,rot:0,rt:9,ra:0,sh:9,t:0,m4:new THREE.Matrix4(),p:new V3()};
GH.edge=new THREE.InstancedMesh(new THREE.BoxGeometry(CS*1.07,CS*1.07,CS*1.07),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false,side:THREE.BackSide}),200);GH.edge.count=0;GH.edge.frustumCulled=false;S.add(GH.edge);
function ghostPut(cs,col,dk){const now=performance.now(),dt=Math.min(.05,GH.t?(now-GH.t)/1000:0);GH.t=now;const a=cs[0];if(GH.anc&&!GH.anc.equals(a))GH.off.add(GH.anc).sub(a);GH.anc=(GH.anc||new V3()).copy(a);
  const w=90,e=Math.exp(-w*dt);for(const k of ['x','y','z']){const x=GH.off[k],v=GH.v[k];GH.off[k]=(x+(v+w*x)*dt)*e;GH.v[k]=(v-w*(v+w*x)*dt)*e;}
  if(GH.rot!==BUILD.rot){GH.ra=((BUILD.rot-GH.rot+4)%4===1?-1:1)*Math.PI/2;GH.rot=BUILD.rot;GH.rt=0;}GH.rt+=dt;GH.sh+=dt;
  const ang=GH.rt<.08?GH.ra*Math.pow(1-GH.rt/.08,2):0,sx=GH.sh<.15?.03*Math.sin(GH.sh/.15*Math.PI*6):0,rx=Math.cos(pl.yaw),rz=-Math.sin(pl.yaw),ca=Math.cos(ang),sa=Math.sin(ang),m4=GH.m4,p=GH.p;
  cs.forEach((c,k)=>{const dx=c.x-a.x,dz=c.z-a.z;p.set(a.x+dx*ca+dz*sa+GH.off.x+rx*sx,c.y+GH.off.y,a.z-dx*sa+dz*ca+GH.off.z+rz*sx);m4.makeRotationY(ang).setPosition(p);ghostMesh.setMatrixAt(k,m4);GH.edge.setMatrixAt(k,m4);});
  ghostMesh.count=GH.edge.count=cs.length;ghostMesh.instanceMatrix.needsUpdate=GH.edge.instanceMatrix.needsUpdate=true;ghostMesh.material.color.set(col);GH.edge.material.color.set(dk);}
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
function doPlace(){const it=buildItems()[BUILD.sel];if(!it||!BUILD.ok){GH.sh=0;return SND.no();}const cells=BUILD.cells;
  if(it.kind==='block'){const [x,y,z,m]=cells[0];G.inv[m]-=y>=18?2:1;W.setCell(x,y,z,m,cellHP(m,1),y>=18?FL.high:0,0,0);}
  else{const s=it.s,bp=s.bp;if(cells.some(c=>c[1]>=18))G.inv.wood-=Math.ceil(cells.length*.5);{const c=stampCost(s);for(const m in c)G.inv[m]-=c[m];}
    if(bp.place==='turret'){const [x,y,z]=cells[0],tot=s.cells.reduce((a,c)=>a+(D.MAT[c[3]]?D.MAT[c[3]].hp:30),0)*s.mult;addTurret(bp.place==='turret'?bp.tur:'cannon',x,y,z,tot,s.mult);}
    else{const at={};s.cells.forEach(([r,c,sym,m])=>at[r+','+c]=m);
      cells.forEach((q,k)=>{const [r,c,sym,m]=s.cells[k],nb=[[r+1,c],[r-1,c],[r,c+1],[r,c-1]].map(([a,b])=>at[a+','+b]).filter(Boolean);let fl=q[4]||0,bonus=0;
        if(m==='stone')bonus+=Math.min(.2,nb.filter(x=>x==='stone').length*.05);if((m==='iron'||m==='steel')&&nb.includes('stone'))fl|=FL.feStone;if(m==='wood'&&nb.includes('lava'))fl|=FL.burn;if(m==='mirror'&&nb.some(x=>x==='iron'||x==='steel'))fl|=FL.mirFe;
        if(m==='wood'&&s.woodBlob>=3)fl|=FL.cheap;if(s.trait)fl|=FL[s.trait.id];if(G.evos.magma&&(m==='iron'||m==='steel'))fl|=FL.magma;if(G.evos.living&&m==='wood')fl|=FL.living;if(q[1]>=18)fl|=FL.high;
        W.setCell(q[0],q[1],q[2],m,cellHP(m,s.mult,bonus),fl,q[5],0);});}
    s.placed=(s.placed||0)+1;}
  if(W.pop)W.pop(cells);SND.place();UI().refreshBuild();}// 놓기 팝: 떨어짐 90ms → 찌그러짐 60ms → 되튐 120ms, 줄마다 40ms (world.js)
FL.mirFe=2048;FL.door=4096;
function doRemove(hit){if(!hit||hit.ground||!W.inC(hit.cx,hit.cy,hit.cz))return;const i=W.ci(hit.cx,hit.cy,hit.cz),m=W.CMATS[W.CMAT[i]];if(!m||m==='core')return;const sid=W.CSID[i];if(W.CFL[i]&FL.fort){UI().toast('요새 칸은 철거할 수 없어요');SND.no();return;}
  if(sid&&TUR.has(sid)){removeTurret(TUR.get(sid));return;}if(D.MAT[m]&&Math.random()<.5)G.inv[m]=(G.inv[m]||0)+1;if(W.removeCell)W.removeCell(hit.cx,hit.cy,hit.cz,new V3(pl.p.x,pl.p.y+1,pl.p.z).sub(W.cellCenter(hit.cx,hit.cy,hit.cz)).normalize());else W.breakCell(hit.cx,hit.cy,hit.cz,true);SND.place();}
function doRepair(){const {o,d}=aimRay(0),hit=W.rayGrid(o,d,4.5);if(!hit||hit.ground||!W.inC(hit.cx,hit.cy,hit.cz))return false;const i=W.ci(hit.cx,hit.cy,hit.cz),m=W.CMATS[W.CMAT[i]];if(!m||m==='core')return false;
  const sid=W.CSID[i];if(sid&&TUR.has(sid)){const tu=TUR.get(sid);if(tu.hp>=tu.max)return false;if((G.inv.iron||0)<2){UI().toast('철 2개 필요');return false;}G.inv.iron-=2;tu.hp=tu.max;SND.place();UI().toast('포탑 수리');return true;}
  if(W.CHP[i]>=W.CMAX[i])return false;
  const pay=D.MAT[m]&&!D.MAT[m].special?m:'wood',free=(W.CFL[i]&FL.cheap)&&Math.random()<.5;
  if(!free){if((G.inv[pay]||0)<1){UI().toast(D.MAT[pay].n+' 1개 필요');SND.no();return false;}G.inv[pay]--;}W.repairCell(hit.cx,hit.cy,hit.cz,true);if(W.DUSTC){const c0=W.cellCenter(hit.cx,hit.cy,hit.cz).addScaledVector(d,-.3),dc=W.DUSTC[W.matCls(m)];for(let k=0;k<3;k++)W.debris(c0,new V3(rnd(-.5,.5),.3,rnd(-.5,.5)),F*.5,dc,.7,0,null,{k:1,dr:3,gr:1.6});}/* 망치질 먼지 3 (금빛 반짝이 없앰) */SND.place();UI().toast('수리'+(free?' (나무 덩어리: 무료)':''));return true;}
function updGhost(){if(!BUILD.on||G.phase==='menu'){ghostMesh.count=GH.edge.count=0;GH.anc=null;GH.t=0;return;}const {o,d}=aimRay(0);let hit=W.rayGrid(o,d,8);if(hit&&hit.ground)hit.p=o.clone().addScaledVector(d,hit.t);
  if(BUILD.tool==='remove'){ghostMesh.count=GH.edge.count=0;if(hit&&!hit.ground&&W.inC(hit.cx,hit.cy,hit.cz))ghostPut([W.cellCenter(hit.cx,hit.cy,hit.cz)],'#C0504D','#602824');BUILD.hit=hit;return;}
  const it=buildItems()[BUILD.sel];const cells=placementCells(it,hit);BUILD.cells=cells;const [ok,why]=it?validate(cells,it):[false,'고를 것 없음'];BUILD.ok=ok&&G.phase==='build';BUILD.why=G.phase!=='build'&&ok?'설치는 빌드 시간에만':why;
  ghostMesh.count=GH.edge.count=0;if(cells&&cells.length)ghostPut(cells.slice(0,200).map(c=>W.cellCenter(c[0],c[1],c[2])),BUILD.ok?'#7FAF7F':'#C0504D',BUILD.ok?'#3F5A3F':'#602824');}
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
function beginRaid(){if(G.phase!=='build')return;G.phase='raid';raidT=0;ambT=14+Math.random()*8;ambN=0;G.amb=null;spawnQ=G.plan.list.slice();{const n=1+(D.waveP(G.wave)>=8?1:0);for(let i=0;i<n;i++)spawnQ.push({type:'supply',t:6+i*14+Math.random()*8,dir:(Math.random()*9)|0});spawnQ.sort((a,b)=>a.t-b.t);}UI().phase();UI().banner(G.wave+'웨이브 — '+G.plan.themeN,'#ffc040');if(Bench.isOpen())Bench.close();BUILD.on=false;UI().refreshBuild();}
function ambush(){const pool=G.plan.list.map(x=>x.type).filter(t=>!D.EN[t].boss&&!D.EN[t].siege&&!D.EN[t].tunnel&&!D.EN[t].back),k=Math.min(5,2+Math.floor(D.waveP(G.wave)/5)),a=Math.random()*Math.PI*2,R=35;
  for(let i=0;i<k;i++){const t=pool.length?pool[(Math.random()*pool.length)|0]:'adv',e=spawnEnemy(t,0,false),aa=a+rnd(-.12,.12),rr=R+rnd(0,3);e.p.set(Math.sin(aa)*rr,0,Math.cos(aa)*rr);e.yaw=Math.atan2(-e.p.x,-e.p.z);e.amb=1;}
  const deg=((Math.atan2(Math.sin(a),-Math.cos(a))*180/Math.PI)+360)%360,nm=['북','북동','동','남동','남','남서','서','북서'][Math.round(deg/45)%8];
  G.amb={x:Math.sin(a)*R,z:Math.cos(a)*R,t:7,nm,k};UI().banner('기습! '+nm+'쪽에서 '+k+'마리','#ff7050');tn(330,.2,.14,'square');setTimeout(()=>tn(250,.3,.14,'square'),220);}
let ambT=0,ambN=0;
function updRaid(dt){raidT+=dt;while(spawnQ.length&&spawnQ[0].t<=raidT){const q=spawnQ.shift();spawnEnemy(q.type,q.dir,q.elite);}
  ambT-=dt;if(ambT<=0&&ambN<Math.min(4,1+Math.floor(D.waveP(G.wave)/4))&&(spawnQ.length||EN.filter(e=>!e.dead).length>2)){ambT=20+Math.random()*14;ambN++;ambush();}
  if(!spawnQ.length&&!EN.some(e=>!e.dead&&!e.guard))endRaid();}
function endRaid(){chan=null;G.phase='settle';G.timer=1.6;UI().phase();// 바닥 재료가 코어로 빨려 들어감
  for(const p of PICK)if(!p.keep)p.fly=true;const qw=D.waveP(G.wave),inc={wood:Math.round(6+qw),stone:4+Math.floor(qw/2),iron:2+Math.floor(qw/3)};for(const k in inc)G.inv[k]=(G.inv[k]||0)+inc[k];UI().toast(`정산: 나무 +${inc.wood} · 돌 +${inc.stone} · 철 +${inc.iron}`);
  for(const l of LADDERS){if(l.mdl&&!l.dead)VX.free(l.mdl);}LADDERS.length=0;}
function updPicks(dt){let k=0;colT-=dt;const pp=pl.p;
  for(let i=PICK.length;i--;){const p=PICK[i],o=p.mesh;
    if(p.kind==='chest'){if(updChest(p,dt))PICK.splice(i,1);continue;}
    p.t+=dt;o.rotation.y+=1.571*dt;
    if(p.st===3){p.c-=dt;o.scale.setScalar(Math.max(.01,p.c/.1));if(p.c<=0){collect(p);PICK.splice(i,1);}continue;}
    const tx=p.fly?0:pp.x,ty=p.fly?1.5:pp.y+1,tz=p.fly?0:pp.z,dx=tx-o.position.x,dy=ty-o.position.y,dz=tz-o.position.z,d=Math.hypot(dx,dy,dz);
    if(p.t>.35&&(p.fly||d<3)){p.st=2;const a=25*dt/Math.max(d,.01),vm=p.fly?14:10;p.v.x+=dx*a;p.v.y+=(dy+.3*Math.min(1,d/2))*a;p.v.z+=dz*a;const sp=p.v.length();if(sp>vm)p.v.multiplyScalar(vm/sp);
      const kk=Math.min(1,dt*6),sv=Math.min(vm,sp);p.v.x+=(dx/Math.max(d,.01)*sv-p.v.x)*kk;p.v.z+=(dz/Math.max(d,.01)*sv-p.v.z)*kk;o.position.addScaledVector(p.v,dt);
      if(d<.6&&colT<=0){colT=.1;p.st=3;p.c=.1;if(window.FX&&FX.gain)FX.gain(o.position.clone(),p.m,p.amt);}}
    else if(p.st===0||p.st===2){p.v.y-=15*dt;o.position.addScaledVector(p.v,dt);if(o.position.y<=.08){o.position.y=.08;if(p.bn++<1&&p.v.y<-1){p.v.set(p.v.x*.6,-p.v.y*.35,p.v.z*.6);p.sq=.14;}else{p.st=1;p.v.set(0,0,0);p.t0=p.t;}}}
    else{const u=Math.min(1,(p.t-p.t0)/.3);o.position.y=.08+.15*u*u*(3-2*u)+Math.sin((p.t-p.t0)*3.1416*p.f)*.05*u;}
    if(p.sq>0){p.sq-=dt;const e=p.sq>.07;o.scale.set(e?1.15:.97,e?.85:1.03,e?1.15:.97);}else if(p.st!==3)o.scale.setScalar(1);
    if(k<96){PO.position.set(o.position.x,.012,o.position.z);PO.scale.setScalar(1-.6*Math.min(1,Math.max(0,o.position.y-.08)/1.2));PO.updateMatrix();PSH.setMatrixAt(k++,PO.matrix);}}
  PSH.count=k;PSH.instanceMatrix.needsUpdate=true;}
const CHC=['#9A9A94','#9A9A94','#6E9C5A','#4F7FB0','#8A64A8','#C27A3A'];// 상자 등급 무광 사다리 (C2)
function updChest(p,dt){const r=p.mdl.root,lid=p.mdl.limbs&&p.mdl.limbs.lid,T=p.amt;p.age+=dt;p.t+=dt;// 원래 규칙: 바닥에 둔 시간만큼 등급이 오름 (오래 두면 카드 5장 상자)
  if(p.op<0){const u=Math.min(1,p.age/.4),e=u<1?1+2.7*(u-1)**3+1.7*(u-1)**2:1+.02*(1-Math.cos(p.age*3.927));r.scale.setScalar(Math.max(.01,e));
    if(p.fly||(p.age>.4&&Math.hypot(pl.p.x-r.position.x,pl.p.z-r.position.z)<1.3&&Math.abs(pl.p.y-r.position.y)<1.6)){p.op=0;p.y0=r.rotation.y;}return false;}
  p.op+=dt;const hold=T>=5?.3:T>=4?.2:.12,o=p.op;
  if(o<.18){const q=o/.18;r.scale.set(1,1-.06*Math.sin(q*Math.PI),1);r.rotation.y=p.y0+.035*Math.sin(q*Math.PI*4);return false;}
  r.scale.setScalar(1);r.rotation.y=p.y0;if(o<.18+hold){if(lid)lid.rotation.x=-.14;return false;}
  const q=o-.18-hold;if(lid)lid.rotation.x=-lidAt(q);
  if(!p.bu){p.bu=1;const c=r.position.clone().setY(.45),col=CHC[Math.min(5,T)];burst(c,[col,col,'#8a5a34','#5c4632'],T>=5?16:T>=4?12:8,3,.08,.6,15);for(let j=0;j<4;j++)W.debris(c.clone().add(new V3(rnd(-.25,.25),0,rnd(-.25,.25))),new V3(rnd(-.4,.4),rnd(.3,.8),rnd(-.4,.4)),.035,[.5,.48,.46],.6,6);}
  if(q>=.38){collect(p);return true;}return false;}
function collect(p){if(p.kind==='mat'){G.inv[p.m]=(G.inv[p.m]||0)+p.amt;G.meta.codex.mat[p.m]=1;S.remove(p.mesh);p.mesh.material.dispose();}else{VX.free(p.mdl);G.stats.chests++;UI().chest(p.t);}}
let autoT=null;// 3인칭 자동 사격 목표
const DOOR={open:false,cells:[]};// 성문: 열면 칸을 비우고 체력 기억, 닫으면 되돌림 (부서진 칸은 안 돌아옴)
function doorNear(){if(!DOOR.cells.length||pl.p.y>1)return false;const [cx,,cz]=W.toCell(pl.p);return DOOR.cells.some(c=>Math.abs(c.x-cx)<=3&&Math.abs(c.z-cz)<=4);}
function useDoor(force){if(!force&&!doorNear())return false;const C=W.CMAT;
  // 열 때 칸의 재료·최대 체력·플래그·틀을 기억 → 닫을 때 그대로 되돌림 (부서진 칸은 안 돌아옴)
  if(!DOOR.open){if(window.WFX)WFX.gate(true);for(const c of DOOR.cells){const i=W.ci(c.x,c.y,c.z);c.hp=C[i]&&(W.CFL[i]&FL.door)?W.CHP[i]:0;if(c.hp){c.m=C[i];c.max=W.CMAX[i];c.fl=W.CFL[i];c.tp=W.CVOX.get(i)||null;W.setCell(c.x,c.y,c.z,null);}}}
  else{for(const c of DOOR.cells){const i=W.ci(c.x,c.y,c.z);if(c.hp&&!C[i]){W.setCell(c.x,c.y,c.z,W.CMATS[c.m],c.max,c.fl,0,0);W.CHP[i]=c.hp;if(c.tp){W.CVOX.set(i,c.tp);W.restamp(c.x,c.y,c.z);}}}if(window.WFX)WFX.gate(false);unstick(pl.p);}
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
function newRun(){runSeed=(Date.now()%2147483646)+1;clearNests();for(const e of EN){if(!e.dead)VX.free(e.mdl);if(e.beam)S.remove(e.beam);}EN.length=0;for(const q of DYING)VX.free(q.e.mdl);DYING.length=0;for(const t of [...TUR.values()])removeTurret(t);for(const s of SUMMONS)VX.free(s.mdl);SUMMONS.length=0;
  for(const p of PICK){if(p.mdl)VX.free(p.mdl);else S.remove(p.mesh);}PICK.length=0;for(let i=PR.length;i--;)killProj(i);
  const m=G.meta;Object.assign(G,{phase:'build',wave:1,lean:[],lv:1,xp:0,cards:{},evos:{},cardRerolls:1+(m.u.reroll||0),ult:null,ultG:0,weapons:[],cur:0,bpBlank:new Set([...D.START_PARTS.map(id=>id+'@1'),'wall@1','pillar@1','floor@1','stairs@1']),bpItems:D.START_ITEMS.map(x=>Object.assign({},x)),legSheets:{},hold:[],structs:[],stats:{kills:0,perfects:0,bossKills:0,chests:0},won:false});
  for(const k of D.META)if(k.bp&&m.u[k.id])G.bpBlank.add(k.bp.includes('@')?k.bp:k.bp+'@1');for(const id of D.DEF_START||[])G.bpBlank.add(id+'@1');starterParts();
  G.hyb=false;G.inv=Object.assign({},D.START_INV);const sm=1+.5*(m.u.startmat||0);for(const k in G.inv)G.inv[k]=Math.round(G.inv[k]*sm);
  G.core.max=Math.round(500*(1+.15*(m.u.corehp||0)));G.core.hp=G.core.max;starterFort();{const s=window.FORT?FORT.spawn():[0,0,2.6];pl.p.set(s[0],s[1],s[2]);}pl.yaw=Math.PI;pl.pitch=-.05;pl.hp=pl.max;pl.down=0;equip(0);beginBuild();}
return {useNest,nestNear,updNests,NESTS,NT,get chan(){return chan;},G,pl,EN,PR,TUR,SUMMONS,LADDERS,PICK,ZONES,BUILD,ELEMS,MAGIC,keys,SND,audio,equip,makeWeapon,rebuildWeapons,tickWeapon,SPR,rangeK,newPart,partBy,bodyModel,applyAmmo,stampCost,fire,reload,hurtPlayer,dmgEnemy,explode,kill,spawnEnemy,spawnProj,beam,bolt,burst,flashAt,MFX,doShake,hitstop,ECOL,
 thinkE,animE,updProj,updTurrets,updZones,updPicks,updFx,FX_N:()=>BEAMS.length+FLASH.length,updRaid,updGhost,beginBuild,beginRaid,endRaid,planWave,newRun,starterFort,doPlace,doRemove,doRepair,buildItems,addTurret,removeTurret,addSummon,cellHP,floorOf,heroTier,
 aimRay,muzzleWorld,vk,flash,useDoor,doorNear,DOOR,get autoT(){return autoT;},set autoT(v){autoT=v;},get flT(){return flT;},set flT(v){flT=v;},get VM(){return VM;},vmG,handG,sparkle,moveP,hitP,card,leanCount,xpNeed,gainXP,
 get mL(){return mL;},set mL(v){mL=v;},get mR(){return mR;},set mR(v){mR=v;},get adsT(){return adsT;},set adsT(v){adsT=v;},get jumpQ(){return jumpQ;},set jumpQ(v){jumpQ=v;},
 get mdx(){return mdx;},set mdx(v){mdx=v;},get mdy(){return mdy;},set mdy(v){mdy=v;},get freeLook(){return freeLook;},set freeLook(v){freeLook=v;},get mx(){return mx;},set mx(v){mx=v;},
 shake,tierOfWave,get raidT(){return raidT;},get spawnQ(){return spawnQ;},set spawnQ(v){spawnQ=v;},setRunSeed:v=>{runSeed=v;},getRunSeed:()=>runSeed,TURmap:TUR,sidNext:()=>sidN,setSid:v=>{sidN=v;}};})();
