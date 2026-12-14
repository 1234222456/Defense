/* 시스템: 입력 · HUD · 카드/레벨업 · 진화 · 상자 · 궁극기 6종 · 메타(잉크·해금·도감·보관함) · 저장 · 메인 루프 · 시험 */
window.UI=(function(){'use strict';
const D=window.D,{V3,clamp,lerp,rnd,TOUCH,HS,R,S,cam,VS_,vmCam,CS,F}=W,{G,pl,EN,BUILD,SND}=GM;
const $=id=>document.getElementById(id);const LS=(()=>{const mem={};try{const k='__t';localStorage.setItem(k,'1');localStorage.removeItem(k);return localStorage;}catch(e){return {getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}};}})();if(TOUCH)document.body.classList.add('touch');
/* ---------- 메타 (기기 저장) ---------- */
function loadMeta(){let m=null;try{m=JSON.parse(LS.getItem('bf_meta')||'null');}catch(e){}m=m||{};m.ink=m.ink||0;m.u=m.u||{};m.vault=Array.isArray(m.vault)?m.vault:[];m.recs=m.recs||{};m.tips=m.tips||{};m.codex=m.codex||{};for(const k of ['en','bp','card','evo','mat','set'])m.codex[k]=m.codex[k]||{};m.paid=m.paid||{};m.custom=m.custom||[];m.best=m.best||0;m.runs=m.runs||0;return m;}
function saveMeta(){try{LS.setItem('bf_meta',JSON.stringify(G.meta));}catch(e){}}
G.meta=loadMeta();
/* ---------- 작은 UI 도구 ---------- */
/* 토스트 (I02, 머티리얼 스낵바): 들어옴 180ms(아래 12px·감속) · 2.5초 · 나감 120ms(가속). 같은 말이 또 오면 쌓지 않고 ×N + 1.1→1 120ms */
const EDEC='cubic-bezier(.05,.7,.1,1)',EACC='cubic-bezier(.3,0,.8,.15)',TX='translateX(-50%)';
let toastT=0,toastS='',toastN=1;$('toast').style.transition='none';
function toast(t){const el=$('toast'),same=t===toastS&&toastT>0,on=toastT>0;toastN=same?toastN+1:1;toastS=t;el.textContent=toastN>1?t+' ×'+toastN:t;el.style.opacity=1;toastT=2.5;
  if(same)el.animate([{transform:TX+' scale(1.1)'},{transform:TX}],{duration:120,easing:'cubic-bezier(.2,0,0,1)'});
  else el.animate(on?[{opacity:.35},{opacity:1}]:[{transform:TX+' translateY(12px)',opacity:0},{transform:TX,opacity:1}],{duration:on?120:180,easing:EDEC});}
/* 배너 (I01, 퀘이크3 가운데 글 3초 + M3 강조 감속): 위 24px에서 300ms 미끄러져 들어옴 → 1.6초(보스 2.4초, 150ms 자간 조임 예비동작) → 200ms 위로 가속 퇴장. 웨이브 숫자는 350ms 동안 올라감 */
let banA=null;function banner(t,c){const el=$('banner');el.classList.remove('go');el.style.color=c||'#fff';el.style.opacity=0;if(banA)banA.cancel();el.textContent=t;
  const boss=c==='#ff5470'||(/웨이브/.test(t)&&G.phase==='raid'&&!!G.plan&&Object.keys(G.plan.counts||{}).some(k=>D.EN[k]&&D.EN[k].boss)),pre=boss?150:0,hold=boss?2400:1600,T=pre+300+hold+200,up=TX+' translateY(-24px)';
  const k=[{offset:0,opacity:0,transform:up,letterSpacing:boss?'-4px':'0px',easing:boss?'linear':EDEC}];if(boss)k.push({offset:pre/T,opacity:.5,transform:TX+' translateY(-14px)',letterSpacing:'-4px',easing:EDEC});
  k.push({offset:(pre+300)/T,opacity:1,transform:TX,letterSpacing:'0px'},{offset:(pre+300+hold)/T,opacity:1,transform:TX,letterSpacing:'0px',easing:EACC},{offset:1,opacity:0,transform:up,letterSpacing:'0px'});
  try{banA=el.animate(k,{duration:T,fill:'forwards'});}catch(e){}
  const m=/^(\d+)(웨이브.*)$/.exec(t);if(m){const n=+m[1],t0=performance.now(),f=()=>{if(el.textContent.slice(-m[2].length)!==m[2])return;const q=Math.min(1,(performance.now()-t0)/350);el.textContent=Math.round(n*(1-(1-q)**3))+m[2];if(q<1)requestAnimationFrame(f);};f();}}
const num=(p,t,cls)=>HFX.num(null,t,cls,p);// 숫자·히트마커 모션은 hitfx.js (팝 · 감속 상승 · 묶기 · 45° 틱)
const hitMark=k=>HFX.mark(k);
/* 피격 테두리 (D2: 둠 붉은 팔레트 = 피해 비례 · 퀘이크3 DAMAGE 100/400ms): 세기 0.15+2·피해/최대(0.15~0.55), 60ms 차오름 → 450ms 감속 사라짐, 대표 강조색 #C8413A (가장자리는 #2A1E32와 반반 섞은 #792F36) */
let hurtT=0,hurtA=0,hpSeen=0;$('hurt').style.boxShadow='inset 0 0 40px 10px rgba(121,47,54,.95),inset 0 0 120px 30px rgba(200,65,58,.85)';
const flashHurt=()=>{const d=Math.max(0,hpSeen-pl.hp);hurtA=Math.max(hurtT>0?hurtA*.6:0,clamp(.15+2*d/pl.max,.15,.55));hurtT=.51;SND.hurt();window.FACE&&FACE.hurt();};
function dirHurt(src){HFX.arc(src);window.FACE&&FACE.look(Math.atan2(src.x-pl.p.x,src.z-pl.p.z)-pl.yaw+Math.PI);}// 화면 가장자리 60° 원호 1초 (hitfx.js)
let coreHitT=0;const coreHit=dm=>{if(coreHitT<=0)try{$('coreBar').animate([{transform:'translateX(2px)'},{transform:'translateX(-2px)'},{transform:'none'}],{duration:120,easing:'linear'});}catch(e){}coreHitT=.3;window.ENV&&ENV.coreHit&&ENV.coreHit();HFX.coreHit(dm);};// + 잃은 몫 빨강 · 경고 글자/소리 · 화면 밖 방향 · 칩 (hitfx.js)// 코어 바 120ms 떨림 + 3D 코어 펀치 (C5)
const fmt=n=>n>=10000?(n/1000).toFixed(0)+'k':Math.round(n);
/* ---------- HUD ---------- */
const MATICON=m=>`<i style="background:${D.MAT[m].p[2]};box-shadow:inset -2px -2px 0 ${D.MAT[m].p[0]}"></i>`;
function phase(){const ph=G.phase,w=G.wave;$('ready').style.display=ph==='build'?'':'none';
  if(ph==='build'&&G.plan){const P=G.plan,dn=['남','동','서'];$('preview').innerHTML=`<b>다음 레이드</b> ${w}웨이브 · ${P.themeN} · ${P.dirs.map(d=>dn[d]).join('·')}쪽<br>`+Object.entries(P.counts).map(([t,n])=>`<span class="ec${D.EN[t].boss?' boss':''}">${D.EN[t].n} ${n}</span>`).join(' ')+(P.elites?` <span class="ec el">정예 ${P.elites}</span>`:'');$('preview').style.display='';
    for(let i=0;i<3;i++)$('lane'+i).style.display=P.dirs.includes(i)?'':'none';}
  else{$('preview').style.display='none';for(let i=0;i<3;i++)$('lane'+i).style.display='none';}refreshSlots();refreshBuild();}
function refreshSlots(){$('slots').innerHTML=G.weapons.map((w,i)=>w?`<div class="slot${i===G.cur?' on':''}" data-i="${i}"><b>${i+1}</b><span style="color:${D.GRADE[w.t].c}">${w.short||w.n}</span><small id="am${i}"></small>${w.perfect?'<em>★</em>':''}</div>`:`<div class="slot empty" data-i="${i}"><b>${i+1}</b><span>빈 칸</span></div>`).join('');
  [...$('slots').children].forEach(el=>el.onpointerdown=e=>{e.stopPropagation();const i=+el.dataset.i;if(G.weapons[i])GM.equip(i);});}
function refreshBuild(){const on=BUILD.on;$('build').style.display=on?'':'none';document.body.classList.toggle('building',on);if(!on)return;const its=GM.buildItems();
  $('bList').innerHTML=its.map((it,i)=>{const lab=it.kind==='block'?`${MATICON(it.m)}${it.n}<small>${G.inv[it.m]||0}개</small>`:`<span style="color:${D.GC[it.s.bp.g]||'#ddd'}">${it.n}</span><small>×${it.s.mult.toFixed(2)} · 도장 ${Object.entries(GM.stampCost(it.s)).map(([m,n])=>D.MAT[m].n+n).join(' ')}</small>`;
    return `<button class="bi${i===BUILD.sel&&BUILD.tool==='place'?' on':''}" data-i="${i}">${lab}</button>`;}).join('')+`<button class="bi${BUILD.tool==='remove'?' on':''}" id="bRemove">✖ 철거 (X)</button>`;
  [...$('bList').querySelectorAll('[data-i]')].forEach(b=>b.onpointerdown=e=>{e.stopPropagation();BUILD.sel=+b.dataset.i;BUILD.tool='place';refreshBuild();});$('bRemove').onpointerdown=e=>{e.stopPropagation();BUILD.tool=BUILD.tool==='remove'?'place':'remove';refreshBuild();};}
let hudAcc=0,lastTier=1,invH='',ultWas=false;
function hud(dt){hudAcc+=dt;if(hudAcc<.1)return;const hdt=hudAcc;hudAcc=0;const w=G.weapons[G.cur];
  $('wave').textContent=G.phase==='build'?`${G.wave}웨이브 준비 · ${Math.ceil(G.timer)}초`:G.phase==='raid'?`${G.wave}웨이브 레이드 · 남은 적 ${EN.filter(e=>!e.dead&&!e.guard).length+GM.spawnQ.length}`:G.phase==='settle'?'정산':'';
  $('coreF').style.width=clamp(G.core.hp/G.core.max,0,1)*100+'%';$('coreT').textContent=`코어 ${Math.max(0,Math.round(G.core.hp))} / ${G.core.max}`;$('coreBar').classList.toggle('hit',coreHitT>0);
  {const A=125.7,h=clamp(pl.hp/pl.max,0,1)*A,m=clamp(pl.mana/pl.manaMax,0,1)*A;$('hpA').style.strokeDasharray=h.toFixed(1)+' 283';$('mnA').style.strokeDasharray=m.toFixed(1)+' 283';}
  if(TOUCH){/* 상황에 따라 바뀌는 상호작용 버튼 (문 · 편의시설 · 수리) + 건설 중엔 사격=설치 · 조준=회전 */
    const bu=$('bUse');let lab='수리',ic='✚',hot=false;const ch=GM.chan,nn=GM.nestNear();if(ch){lab='여는 중 '+Math.floor(ch.t/ch.need*100)+'%';ic='◈';hot=true;}else if(nn){const ok=G.phase==='raid';lab=ok?'상자 열기':'레이드 때 열기';ic='◈';hot=ok;}else if(GM.doorNear()){lab=GM.DOOR.open?'문 닫기':'문 열기';ic='◫';hot=true;}else if(window.FORT&&FORT.near){lab=FORT.near;ic='◆';hot=true;}
    const set=(el,i,t)=>{const k=i+t;if(el._k!==k){el._k=k;el.innerHTML='<i>'+i+'</i>'+t;}};set(bu,ic,lab);bu.classList.toggle('hot',hot);
    const bo=BUILD.on,rm=BUILD.tool==='remove';set($('bFire'),bo?(rm?'✖':'▦'):'✹',bo?(rm?'철거':'설치'):'사격');set($('bFireL'),bo?(rm?'✖':'▦'):'✹',bo?(rm?'철거':'설치'):'사격');set($('bAds'),bo?'⟳':'◎',bo?'회전':'조준');}
  {const el=$('amb'),A=G.amb;if(A&&A.t>0&&G.phase==='raid'){A.t-=hdt;const a=Math.atan2(A.x-pl.p.x,A.z-pl.p.z)-pl.yaw+Math.PI;el.style.transform=`rotate(${-a}rad)`;el.style.opacity=1;$('ambT').textContent='기습 '+A.k;}else el.style.opacity=0;}
  window.FACE&&FACE.tick(hdt,clamp(pl.hp/pl.max,0,1),pl.down>0,G.stats.kills,'Lv '+G.lv,clamp(G.xp/GM.xpNeed(),0,1),clamp(pl.mana/pl.manaMax,0,1),pl.down);
  $('ultF').style.height=G.ultG*100+'%';{const st=w&&w.set,rd=G.ultG>=1&&!!st;if(rd&&!ultWas)try{$('ult').animate([{transform:'scale(1.5)'},{transform:'none'}],{duration:200,easing:EDEC});}catch(e){}ultWas=rd;/* 준비되는 순간 퀘이크3 PULSE 1.5배 200ms */$('ult').classList.toggle('ready',rd);$('ult').classList.toggle('noset',!st);if(TOUCH){const bu=$('bUlt');bu.style.setProperty('--u',G.ultG.toFixed(3));bu.classList.toggle('ready',G.ultG>=1&&!!st);bu.classList.toggle('noset',!st);}$('ultN').textContent=st?D.ULTS.find(u=>u.id===st.ult).n.split(' · ')[0]+' '+Math.round(w.setPow*100)+'%':'세트 무기 필요';}
  {const on=!!(w&&w.cap)&&(w.heat>0||w.over>0);$('htB').style.display=on?'':'none';if(on){const h=w.heat/w.cap;$('htF').style.width=h*100+'%';$('htF').style.background=w.over>0?'#d0402e':h>=.7?'#d8702a':'#b8945a';$('htT').textContent=w.over>0?'과열':'열 '+Math.round(h*100)+'%';}}
  if(w){const el=$('am'+G.cur);if(el)el.textContent=w.kind==='gun'?(pl.reload>0?'장전…':`${w.ammo}/${w.base.mag}`):(w.am&&w.am.elem?GM.ELEMS.find(e=>e.id===w.am.elem).n:'마나');}
  {const ih=['wood','stone','iron','copper','steel','titan','tung','du','oak','starw','wtree','mana','rune','star','alloy','lava','mirror','seed','bomb'].filter(m=>G.inv[m]||D.MAT[m].basic).map(m=>`<span title="${D.MAT[m].n}" data-m="${m}">${MATICON(m)}${G.inv[m]||0}</span>`).join('');if(ih!==invH){invH=ih;$('inv').innerHTML=ih;}}// 바뀔 때만 다시 그림: 재료 도착 튐(D5)이 안 끊김
  const fl=GM.floorOf(pl.p.y);$('floor').textContent=D.FLOORS[fl].n;$('floor').title=D.FLOORS[fl].eff;$('floor').className='f'+fl;
  $('lean').textContent=`성향 현대 ${GM.leanCount('gun')} · 마법 ${GM.leanCount('magic')}`;
  if(BUILD.on)$('bWhy').textContent=BUILD.tool==='remove'?'철거: 클릭하면 칸을 뜯어요 (재료 50% 돌려받음)':BUILD.why||(BUILD.ok?'클릭(설치) · R 회전 · E 수리':'');
  if(GM.heroTier()!==lastTier){lastTier=GM.heroTier();try{$('faceI').animate([{transform:'scale(1)'},{transform:'scale(1.25)',offset:.3},{transform:'scale(.96)',offset:.65},{transform:'scale(1)'}],{duration:360,easing:EDEC});}catch(e){}/* I14: 얼굴 1.25 튐(스프링 k400 ζ.5 근사) + 3인칭 몸 1.15 펀치(tpCam) */GM.handG.children.forEach(a=>a.material.color&&a.material.color.setHex([0,0x353a46,0x43482f,0x30333a,0x424c5a,0x202438][lastTier]));banner('주인공 '+lastTier+'단계 — '+['','후드티','조끼·모자','전술 장비','도면 외골격','도면 기사'][lastTier],D.GC[lastTier]);}
  for(const b of BOSSB){const pct=Math.max(0,b.e.hp/b.e.max);b.f.style.width=pct*100+'%';}}
const BOSSB=[];function bossBar(e,on){if(on){const d=document.createElement('div');d.className='boss';d.innerHTML=`<span>${e.def.n}</span><div><i></i></div>`;$('bosses').appendChild(d);BOSSB.push({e,el:d,f:d.querySelector('i')});}
  else{const i=BOSSB.findIndex(b=>b.e===e);if(i>=0){BOSSB[i].el.remove();BOSSB.splice(i,1);}}}
/* ---------- 카드 · 레벨업 (기획서 11장) ---------- */
let lvQ=0,slowT=0;const queueLevel=()=>{lvQ++;SND.lvl();};
function cardPool(){const lg={gun:GM.leanCount('gun'),magic:GM.leanCount('magic')},pool=[];
  for(const c of D.CARDS){const lv=G.cards[c.id]||0;if(lv>=c.max)continue;if(c.id==='magitech'&&!G.hyb)continue;let w=[60,28,10,2][c.r];const tr=D.CARD_TREE[c.t];if(tr)w*=1+lg[tr]/Math.max(4,lg.gun+lg.magic)*2;pool.push({c,w,kind:'card'});}
  for(const e of D.EVOS)if(!G.evos[e.id]&&(G.cards[e.a]||0)>=D.CARDS.find(c=>c.id===e.a).max&&(G.cards[e.b]||0)>=D.CARDS.find(c=>c.id===e.b).max)pool.push({c:{id:e.id,n:e.n,d:e.d,r:3,t:'evo'},w:30,kind:'evo'});return pool;}
function pick3(){const pool=cardPool(),out=[];for(let k=0;k<3&&pool.length;k++){let r=Math.random()*pool.reduce((a,p)=>a+p.w,0),i=0;for(;i<pool.length-1;i++){r-=pool[i].w;if(r<=0)break;}out.push(pool.splice(i,1)[0]);}return out;}
const TN={base:'기지',gun:'총',cannon:'화포',elem:'원소',summon:'소환',barrier:'결계',common:'공용',paint:'특수 물감',bp:'도면',evo:'진화'};
function showCards(list,title,onPick,allowReroll){G.pause++;if(TOUCH_FREE)TOUCH_FREE();if(document.pointerLockElement)document.exitPointerLock();GM.mL=false;const el=$('cards');el.style.display='flex';$('cTitle').textContent=title+(TOUCH?'':' — 클릭 또는 '+list.map((_,i)=>i+1).join('·')+' 키');const box=$('cList');box.innerHTML='';
  list.forEach((p,i)=>{const c=p.c,r=D.RARITY[c.r]||D.RARITY[0],lv=G.cards[c.id]||0,d=document.createElement('button');d.className='card r'+c.r;d.style.setProperty('--c',p.kind==='ult'?p.col:r.c);d.style.animationDelay=(i*.18)+'s';
    d.innerHTML=`<em>${p.kind==='ult'?'궁극기':TN[c.t]||''} · ${p.kind==='ult'?'':r.n}</em><b>${c.n}</b><p>${c.d}</p>${p.kind==='card'&&c.max<99?`<small>Lv ${lv} → ${lv+1} / ${c.max}</small>`:''}`;
    d.onclick=()=>{if(window.FX&&FX.busy())return;(window.FX?FX.pick(d,box):Promise.resolve()).then(()=>{el.style.display='none';G.pause--;onPick(p);if(!G.pause&&el.style.display==='none'&&!document.querySelector('.pan.open'))lock();});};box.appendChild(d);});window.FX&&FX.cards(box,list.map(p=>p.kind==='ult'?3:(p.c.r|0)));
  $('cReroll').style.display=allowReroll?'':'none';$('cReroll').textContent=`↻ 리롤 (${G.cardRerolls})`;$('cReroll').disabled=G.cardRerolls<=0;$('cReroll').onclick=()=>{if(G.cardRerolls<=0||(window.FX&&FX.busy()))return;G.cardRerolls--;(window.FX?FX.rerollOut(box):Promise.resolve()).then(()=>{el.style.display='none';G.pause--;showCards(pick3(),title,onPick,true);});};}
addEventListener('keydown',e=>{if($('cards').style.display!=='flex')return;const n=/^Digit([1-9])$/.exec(e.code);if(!n)return;const b=$('cList').querySelectorAll('.card')[n[1]-1];if(!b)return;e.preventDefault();e.stopImmediatePropagation();b.click();},true);
function applyCard(p){const c=p.c;if(p.kind==='evo'){G.evos[c.id]=1;G.meta.codex.evo[c.id]=1;banner('진화! '+c.n,'#ffb020');return;}
  G.cards[c.id]=(G.cards[c.id]||0)+1;G.meta.codex.card[c.id]=1;
  if(c.id==='corearm'){const add=Math.round(500*.1);G.core.max+=add;G.core.hp+=add;}
  if(['mason','smith','bind'].includes(c.id)){const m={mason:['stone'],smith:['iron','steel'],bind:['wood']}[c.id],k=c.id==='smith'?1.1/1:1.12;const mul=(1+(c.id==='smith'?.1:.12)*G.cards[c.id])/(1+(c.id==='smith'?.1:.12)*(G.cards[c.id]-1));
    for(let i=0;i<W.CMAT.length;i++)if(W.CMAT[i]&&m.includes(W.CMATS[W.CMAT[i]])){W.CMAX[i]*=mul;W.CHP[i]*=mul;}}
  if(c.id==='supply'){const id=randPart(),g=waveGrade();G.bpItems.push({id,g,stage:'done'});toast(`완성 도면: ${D.GRADE[g].n} ${D.PI[id].n}`);}
  if(c.id==='legbp'){const id=randPart();G.bpBlank.add(id+'@4');toast('전설 빈 도면: '+D.PI[id].n+' (무제한)');}if(c.id==='magitech'){G.bpItems.push({id:'railtur',g:1,stage:'done'});toast('완성 도면: 마도포');}}
function randPart(slot){const g=GM.leanCount('gun'),m=GM.leanCount('magic'),line=Math.random()<(g+5)/(g+m+10)?'gun':'magic',pool=D.PARTS.filter(p=>p.line===line&&(!slot||p.slot===slot));return pool[Math.floor(Math.random()*pool.length)].id;}
function waveGrade(){const w=D.waveP(G.wave),r=Math.random();return w>=15?(r<.35?4:3):w>=10?(r<.3?3:2):w>=5?(r<.3?2:1):1;}
function giveLegItem(){const id=randPart();G.bpItems.push({id,g:4,stage:'part'});toast('전설 미완 도면: '+D.PI[id].n);}
function giveMythic(){const V=G.meta.vault,g=GM.leanCount('gun'),m=GM.leanCount('magic');const sets=D.SETS.map(st=>({st,free:st.parts.filter(id=>!V.some(v=>v.set===st.id&&v.id===id))})).filter(x=>x.free.length);if(!sets.length)return '';
  const w=x=>{const l=D.PI[x.st.parts[0]].line;return (l==='gun'?g:m)+3+Math.random()*4;};sets.sort((a,b)=>w(b)-w(a));const pk=sets[0],id=pk.free[Math.floor(Math.random()*pk.free.length)];V.push({id,set:pk.st.id});saveMeta();
  const n=V.filter(v=>v.set===pk.st.id).length;toast(`신화 미완 도면: ${D.PI[id].n} — 「${pk.st.n}」 ${n}/3 (영구 보관함)`);return D.PI[id].n;}
function procLevels(dt){if(G.pause||lvQ<=0)return;if(slowT<=0&&!G.levelSlow){G.levelSlow=1;slowT=.35;return;}
  if(slowT>0){slowT-=dt;HFX.lv(1-slowT/.35);if(slowT>0)return;}HFX.lv(-1);G.levelSlow=0;// 시간 1→0.1 감속 램프 0.35초 (실제 시간) → 카드 멈춤
  lvQ--;window.FX&&FX.levelUp();
  showCards(pick3(),'레벨 업! Lv '+G.lv,applyCard,true);}
/* ---------- 상자 (엘리트·보스): 룰렛 1.5초 → 카드 강화 1/3/5장 ---------- */
function chest(t){G.pause++;const el=$('chest');el.style.display='flex';const r=Math.random(),n=t>=5?5:r<.7?1:r<.95?3:5,box=$('chRoll');let k=0;const opts=[1,3,5];
  /* 상자 박자 (I09·C2: 오버워치 기대감 · 명조 등급 신호 한 번 고정 · 헤일로5 연속 개봉은 짧게): 예비동작 180ms(0.94 눌림 ±2° 두 번) → 등급 색 한 번 →
     룰렛이 50ms→200ms로 느려지며 멈춤, 합계 희귀 1.0 · 전설 1.3 · 보스 1.7초. 200ms 뒤부터 누르면 바로 결과 */
  const ttl=$('chTitle'),dur=t>=5?1700:t>=4?1300:1000,T0=performance.now();let iv=0,fin=false;ttl.textContent=t>=5?'보스 상자':t>=4?'전설 상자':'정예 상자';ttl.style.color='';
  try{box.animate([{transform:'none'},{transform:'scaleY(.94) rotate(-2deg)',offset:.25},{transform:'scaleY(.94) rotate(2deg)',offset:.5},{transform:'scaleY(.97) rotate(-2deg)',offset:.75},{transform:'none'}],{duration:180,easing:'linear'});}catch(e){}
  box.textContent='카드 강화 ×?';const spin=()=>{if(fin)return;const q=Math.min(1,(performance.now()-T0-180)/(dur-180));box.textContent='카드 강화 ×'+opts[k++%3];iv=setTimeout(spin,50+150*q*q);};
  setTimeout(()=>{if(fin)return;ttl.style.color=t>=5?'#C27A3A':t>=4?'#8A64A8':'#4F7FB0';spin();},180);
  el.onpointerdown=()=>{if(performance.now()-T0>=200)finish();};
  const finish=()=>{if(fin)return;fin=true;clearTimeout(iv);el.onpointerdown=null;box.textContent='카드 강화 ×'+n;const got=[];for(let i=0;i<n;i++){const own=Object.keys(G.cards).filter(id=>G.cards[id]<D.CARDS.find(c=>c.id===id).max);const pool=own.length?own:D.CARDS.filter(c=>c.r===0).map(c=>c.id);
      const id=pool[Math.floor(Math.random()*pool.length)],c=D.CARDS.find(x=>x.id===id);applyCard({c,kind:'card'});got.push(c.n);}
    let extra='';{const id=randPart(),g=waveGrade(),stg=Math.random()<.3?'done':'part';G.bpItems.push({id,g,stage:stg});extra+=`<br>${D.GRADE[g].n} ${D.PI[id].n} ${stg==='done'?'완성':'미완'} 도면`;}
    if(t>=4){if(t>=5||Math.random()<.5){const n=giveMythic();if(n)extra+='<br>신화 미완 도면: '+n;}else{giveLegItem();extra+='<br>전설 미완 도면 1';}}if(t>=5){const id=randPart();G.bpItems.push({id,g:3,stage:'done'});extra+='<br>영웅 완성 도면: '+D.PI[id].n;}
    $('chGot').innerHTML=got.join(' · ')+extra;$('chOk').style.display='';window.FX&&FX.chest($('chGot'),$('chRoll'),n);};setTimeout(finish,dur);
  $('chGot').innerHTML='';$('chOk').style.display='none';$('chOk').onclick=()=>{el.style.display='none';G.pause--;};}
/* ---------- 궁극기 6종 (기획서 8장) — 2026-12-10 모션 개편: refs_magic.md §1·§11~16 단계별. 화면 번쩍임은 연한 색 · 1초에 3번까지 (WCAG 2.3.1) ---------- */
let ULT=null;const vig=$('vig'),fl=$('flash');
let ufT=0;function ultFlash(col,a){const n=performance.now();if(n-ufT<334)return;ufT=n;fl.style.background=col||'#ccccff';fl.style.opacity=a||.16;setTimeout(()=>fl.style.opacity=0,60);}// I13: 1초에 3번까지 · 연하게(하늘 번쩍임 +15% 정도, Minecraft 낙뢰)
const ULN=[];function ultLines(k,col){// 궁극기 충전: 화면 네 모서리에서 조준점으로 모이는 선 4개, easeInCubic (Titanfall Laser Core)
  if(!ULN.length)for(let i=0;i<4;i++){const d=document.createElement('div');d.style.cssText='position:fixed;left:0;top:0;height:2px;pointer-events:none;z-index:4;transform-origin:0 50%;display:none';document.body.appendChild(d);ULN.push(d);}
  for(let i=0;i<4;i++){const d=ULN[i];if(k==null||k<=0||k>=1){d.style.display='none';continue;}const W0=innerWidth,H0=innerHeight,cx=W0/2,cy=H0/2,sx=i&1?W0:0,sy=i&2?H0:0,e=k*k*k,px=sx+(cx-sx)*e,py=sy+(cy-sy)*e,L=Math.min(Math.hypot(cx-sx,cy-sy)*.22,Math.hypot(px-sx,py-sy)+8);
    d.style.display='block';d.style.background=col;d.style.width=L+'px';d.style.transform=`translate(${px}px,${py}px) rotate(${Math.atan2(sy-py,sx-px)}rad)`;}}
const TR=(v,k)=>window.HFX&&HFX.trauma(v,k||'ult');// 카메라 트라우마 (회전 흔들림, hitfx.js)
function useUlt(force){const w=G.weapons[G.cur],st=w&&w.set,id=force||(st&&st.ult);if(!id||(!force&&G.ultG<1)||ULT||G.phase!=='raid'){if(!st&&!force&&G.phase==='raid')toast('세트 무기여야 궁극기 (작업대 → 무기 조립)');return;}G.ultG=0;const u=D.ULTS.find(x=>x.id===id);ULT={u,pow:force?1:w.setPow,t:0,fired:{},marks:[],data:{}};vig.style.boxShadow=`inset 0 0 120px 24px ${u.col}`;vig.style.opacity=.75;banner(u.n,u.col);TR(.08,'ults');}
const R2=a=>rnd(a[0],a[1])*(ULT?ULT.pow:1),inRange=(p,r)=>EN.filter(e=>!e.dead&&e.st!=='tunnel'&&e.p.distanceTo(p)<r);
function updUlt(dt){if(!ULT)return;const U=ULT,u=U.u,X=GM.MFX,D_=U.data;U.t+=dt;const t=U.t,once=k=>U.fired[k]?false:(U.fired[k]=1,true),FE=typeof Feel!=='undefined'?Feel:null,DR=Math.PI/180;
  const vk=(k,pk)=>{const s=FE&&FE.R&&FE.R[k];if(s&&'v' in s)s.v+=s.w&&s.p?pk*s.w/s.p:pk*10;};// 뷰모델 반동 스프링 (feel.js R: px·py·pz m, rx·ry·rz rad — 최고 변위로 줌). 예전 GM.vk는 아무도 안 읽었음
  const {o,d}=GM.aimRay(0),P=pl.p.clone();
  if(u.id==='frost'){// §12: 충전 1.5초(발밑 서리 3→6m · 둔화 0→60%, Anivia R·Nunu R) → 파동 0.6초(0→14m easeOutCubic) → 닿는 순간 빙결 1.2초(원래 수치) → 빙결이 풀릴 때 가까운 적부터 0.3초에 걸쳐 파쇄 → 얼음 장판 3초
    if(once('init')){D_.c=P.clone();D_.list=inRange(P,14);D_.r=0;const I=X.PAL.ice,TC=TOUCH;
      X.fxo(5.5,f=>{const T=f.t,c=D_.c;if(T<1.5){const r=3+3*T/1.5;X.tiles(c.x,.03,c.z,r,.5,r,.5,I[1],I[0],0,.03,3);return;}
        const r=Math.max(6,D_.r),wv=T<2.1,fade=T>5.2?Math.max(0,(5.5-T)/.3):1;X.tiles(c.x,.025,c.z,r*fade,1,r*fade,TC?.16:.26,T<3.1?I[0]:I[1],T<3.1?I[1]:I[2],0,.02,5);
        if(wv){const R=D_.r,n=Math.min(TC?80:180,Math.round(R*6.283/.3));for(let i=0;i<n;i++){const a=i/n*6.283,ca=Math.cos(a),sa=Math.sin(a);X.xbox(c.x+ca*R,.19,c.z+sa*R,.12,.37,.12,I[0]);X.xbox(c.x+ca*(R-.18),.1,c.z+sa*(R-.18),.12,.2,.12,I[1]);}}});}
    if(t<1.5){ultLines(t/1.5,u.col);const k=t/1.5;/* 충전 중 둔화 없음 (원래 규칙) */
      D_.acc=(D_.acc||0)+dt;const mz=X.muzzle();while(D_.acc>1/30){D_.acc-=1/30;const a=Math.random()*6.283,b=rnd(-1.4,1.4),r=.35,ux=Math.cos(a)*Math.cos(b),uy=Math.sin(b),uz=Math.sin(a)*Math.cos(b);X.pt(mz.x+ux*r,mz.y+uy*r,mz.z+uz*r,-ux*r/.14,-uy*r/.14,-uz*r/.14,.04,.14,X.PAL.ice,X.PO.shrink);}}// 지팡이 끝으로 모이는 큐브 (음수 방사, Yarsa)
    else ultLines(null);
    if(t>=1.5&&once('wave')){TR(.3);GM.SND.zap();ultFlash('#d8f4ff',.12);}
    if(t>=1.5&&t<2.1){const k=(t-1.5)/.6;D_.r=14*(1-Math.pow(1-k,3));for(const e of D_.list){if(e.dead||e._uf)continue;if(e.p.distanceTo(D_.c)<=D_.r){e._uf=1;e.frozen=1.2;}}}// 고리가 닿는 순간 빙결 (지연 = 거리/속도)
    if(t>=2.1&&once('wend')){for(const e of D_.list)if(!e.dead&&!e._uf){e._uf=1;e.frozen=1.2;}D_.list.sort((a,b)=>a.p.distanceTo(D_.c)-b.p.distanceTo(D_.c));D_.si=0;}
    if(t>=2.7){if(once('shat')){TR(.45);ultFlash('#d8f4ff',.14);GM.SND.boom();GM.ZONES.push({p:D_.c.clone().setY(0),r:10,t:0,life:3,kind:'ice'});}
      const k=Math.min(1,(t-2.7)/.3),want=Math.ceil(k*D_.list.length);while(D_.si<want){const e=D_.list[D_.si++];e._uf=0;if(e.dead)continue;X.iceShatter(e);e.frozen=0;if(window.HFX)HFX.freezeE(e,.06);GM.dmgEnemy(e,R2(u.dmg),{type:'ice'});}
      if(k>=1)end();}}
  else if(u.id==='meteor'){// §11: 8발 · 0.25초 간격 · 8m 안 2.5m 이상 떨어지게 · 발마다 예고 1.2초(사각 고리 + 채움, Veigar W) · 예고 0.6초부터 0.6초 낙하(easeInQuad, 30m 위 20° 기울기, Terraria) · 충돌 고리 0→4m · 안 1.9m 전체 / 4m 65% (Ziggs)
    if(once('aim')){const wh=W.rayGrid(o,d,40),at=(wh?o.clone().addScaledVector(d,wh.t):o.clone().addScaledVector(d,25)).setY(0);D_.at=at;D_.m=[];D_.cap=R2(u.dmg);D_.got=new Map();const az=pl.yaw+Math.PI*.8;
      for(let i=0;i<8;i++){let q=at.clone();if(i)for(let k=0;k<24;k++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*8;q=at.clone().add(new V3(Math.cos(a)*r,0,Math.sin(a)*r));if(D_.m.every(m=>m.p.distanceTo(q)>=2.5))break;}
        D_.m.push({p:q,t0:i*.25,hit:false,from:new V3(Math.sin(az)*Math.sin(.35)*30,30*Math.cos(.35),Math.cos(az)*Math.sin(.35)*30),rq:new THREE.Quaternion(),ax:new V3(rnd(-1,1),rnd(-.3,.3),rnd(-1,1)).normalize(),tr:0});}
      X.fxo(3.3,(f,k,dt2)=>{for(const m of D_.m)X.meteorFx(m,f.t,dt2);});}
    for(const m of D_.m){if(m.hit||t<m.t0+1.2)continue;m.hit=true;const c=m.p;X.meteorHit(c);GM.SND.boom();const dl=pl.p.distanceTo(c);TR(dl>=10?.15:.35,'met'+m.t0);if(m.t0===0)ultFlash('#ffe0b0',.12);
      for(const e of inRange(c,4)){const dd=e.p.distanceTo(c),kb=e.p.clone().sub(c).setY(0).normalize().multiplyScalar(6);const g0=D_.got.get(e)||0,dm=Math.min(R2(u.dmg)*.42*(dd<1.9?1:.65),D_.cap-g0);if(dm>0){D_.got.set(e,g0+dm);if(window.HFX)HFX.freezeE(e,.08);GM.dmgEnemy(e,dm,{type:'fire',kb});}e.burn=4;e.burnD=40;}// 적마다 합계 상한 = 원래 한 방
      GM.ZONES.push({p:c.clone(),r:2.2,t:0,life:2,kind:'fire'});}
    if(D_.m.every(m=>m.hit)&&t>3.1)end();}
  else if(u.id==='thunder'){// §13: 충전 1초 구름판(18m) → 3초 동안 0.5초마다 낙뢰 6번(Kennen R), 발마다 0.5초 전 바닥 예고(Royal Capacitor) · 가닥 3×마디 8(Minecraft) · 반경 3m · 기절 1.25초 · 마지막은 큰 낙뢰 + 연쇄 9
    if(once('init')){D_.c=P.clone();D_.list=inRange(P,30).sort((a,b)=>a.p.distanceTo(P)-b.p.distanceTo(P)).slice(0,24);D_.hit=new Set();D_.v=[];for(let i=0;i<6;i++)D_.v.push({t:1.5+i*.5});X.fxo(5.2,f=>X.cloudFx(D_.c,f.t));}
    if(t<1)ultLines(t,u.col);else ultLines(null);
    for(let i=0;i<6;i++){const V=D_.v[i];
      if(t>=V.t-.5&&!V.as){V.as=1;V.tg=D_.list.filter(e=>!e.dead&&!e._ut).slice(0,4);for(const e of V.tg)e._ut=1;if(!V.tg.length)V.tg=inRange(D_.c,30).slice(0,2);V.pts=V.tg.length?null:[D_.c.clone().add(new V3(rnd(-6,6),0,rnd(-6,6))).setY(0)];
        X.fxo(.5,f=>{const k=f.t/.5;for(const e of V.tg)if(!e.dead)X.teleSq(e.p.x,e.y,e.p.z,.9,k,X.PAL.light);if(V.pts)for(const q of V.pts)X.teleSq(q.x,0,q.z,.9,k,X.PAL.light);});}
      if(t>=V.t&&!V.done){V.done=1;const big=i===5,tg=V.tg.filter(e=>!e.dead),spots=tg.length?tg.map(e=>e.p.clone().setY(e.y)):V.pts||[];ultFlash('#ccccff',.15);GM.SND.zap();TR(Math.min(.2,Math.max(0,.5-GM.shake.tr)),'thn'+i);
        spots.forEach((q,j)=>{X.strike(q.clone().setY(18),q.clone().setY(q.y+.05),{w:big&&!j?.2:.12,life:.15});X.thunderHit(q,big&&!j);});
        const fl=GM.floorOf(pl.p.y)===2?1.2:1;for(const e of tg){if(window.HFX)HFX.freezeE(e,.06);const dm=(D_.hit.has(e)?0:R2(u.dmg)*fl)+(big&&e===tg[0]?rnd(3000,4000):0);D_.hit.add(e);if(dm>0)GM.dmgEnemy(e,dm,{type:'light'});e._zt=G.time+1.25;}// 같은 적은 R2 한 번만 (_ut는 끝날 때 풀어서 6번이 목록을 차례로 돎)
        for(const q of spots)for(const e of inRange(q,3))if(!tg.includes(e)){if(!D_.hit.has(e)&&D_.list.includes(e)){D_.hit.add(e);GM.dmgEnemy(e,R2(u.dmg)*fl,{type:'light'});}e._zt=G.time+1.25;}
        if(big&&tg[0])X.chain(tg[0],rnd(600,900),9,'light',null,null,{dt:.1,r:14});}}
    if(t>=5.1)end();}
  else if(u.id==='gatling'){// §16: 예열 0.7초(총열 0→20회/s easeInQuad · 떨림 점점, DRG·TF2) → 3초 동안 0.16초마다 6발 부채꼴(6° 간격 30°, 첫 파 66ms, Miss Fortune R) · 퍼짐 3°→1° · 2발마다 트레이서 · 탄피 → 감속 2초 + 연기
    if(once('init')){D_.bar=X.vmBarrel(GM.VM);D_.wv=0;D_.rk=0;D_.rn=0;D_.sm=0;}
    let sp=0;
    if(t<.7){const k=t/.7;sp=20*k*k;vk('py',rnd(-1,1)*.01*k);vk('rz',rnd(-1,1)*1.2*DR*k);D_.ft=(D_.ft||0)-dt;if(D_.ft<=0){D_.ft=.08;X.tn(120+400*k,.09,.035,'sawtooth');}}
    else if(t<3.7){sp=20;const n=Math.min(18,Math.floor((t-.766)/.16)+1);while(D_.wv<n){D_.wv++;const mz=X.muzzle();let cd=d.clone(),bc=Math.cos(.44);
        for(const e of EN){if(e.dead||e.st==='tunnel')continue;const v=e.p.clone().setY(e.y+1).sub(o),L=v.length();if(L>45)continue;v.divideScalar(L);const c=v.dot(d);if(c>bc){bc=c;cd=v;}}// 조준 보조: 조준선 25° 안 가장 가까운 적 쪽 (Smart Core)
        const spr=(3-2*Math.min(1,(t-.7)))*Math.PI/180,rt=new V3().crossVectors(cd,new V3(0,1,0)).normalize(),up=new V3().crossVectors(rt,cd);
        for(let j=0;j<6;j++){const dir=cd.clone().applyAxisAngle(up,(-15+6*j)*Math.PI/180).addScaledVector(rt,rnd(-spr,spr)).addScaledVector(up,rnd(-spr,spr)).normalize(),h=X.rayEnemy(o,dir,60),wh=W.rayGrid(o,dir,60),he=h&&(!wh||h.t<wh.t),tE=he?h.t:wh?wh.t:60,hp=o.clone().addScaledVector(dir,tE);
          if(he){GM.dmgEnemy(h.e,R2(u.dmg),{type:'magic',dir});X.impact(hp,null,null,1);}else if(wh)X.impact(hp,null,wh.ground?null:W.CMATS[W.CMAT[W.ci(wh.cx,wh.cy,wh.cz)]],1);
          if(++D_.rn%2===0)X.tracer(mz,hp,.03,.6,120);if(j%2===0)X.pt(mz.x,mz.y-.05,mz.z,rt.x*2-d.x*.6+rnd(-.3,.3),1.5+rnd(0,.6),rt.z*2-d.z*.6+rnd(-.3,.3),.018,.4,X.PAL.brass,{g:9.8});D_.rk+=.00524;pl.pitch+=.00524;}// 탄피 · 반동 −0.3°/발
        TR(.09,'gat'+D_.wv);if(GM.shake&&'tr' in GM.shake)GM.shake.tr=Math.min(.3,Math.max(.1,GM.shake.tr));vk('pz',.012);vk('rx',.8*DR);vk('py',rnd(-1,1)*.01);GM.flash.visible=true;GM.flT=.04;X.popFx(mz.x,mz.y,mz.z,X.PAL.gun[1],.32,.045);GM.SND.shot();}}// 총구: 무광 픽셀 별 (발광 없음)
    else{const k=Math.min(1,(t-3.7)/2);sp=20*(1-k)*(1-k);while(D_.sm<5&&t>=3.7+D_.sm*.14){D_.sm++;const mz=X.muzzle();X.pt(mz.x,mz.y,mz.z,rnd(-.2,.2),rnd(.5,.9),rnd(-.2,.2),.1,1.2,X.PAL.smoke,X.PO.smoke);}}
    X.vmSpin(D_.bar,sp,dt);if(D_.rk>0){const r=Math.min(D_.rk,.1745*dt);D_.rk-=r;pl.pitch-=r;}// 반동 복귀 10°/s
    if(t>=5.7)end();}
  else if(u.id==='swarm'){// §14: 조준 0.4초(적마다 모서리 조준틀이 줄어듦) → 포드 들어올림 0.2초(Titanfall Salvo) → 좌우 번갈아 50ms 간격 14발(원래 수치, RoR2 DML) · 사출 12m/s → 0.2초 미끄러짐 → 점화 → 베지어 0.7~0.9초 · 나선 연기(Itano)
    if(once('mark')){D_.list=inRange(P,40*(GM.floorOf(pl.p.y)===2?1.3:1)).sort((a,b)=>a.p.distanceTo(P)-b.p.distanceTo(P)).slice(0,14);D_.n=0;D_.pods=X.vmPods();const wh=W.rayGrid(o,d,40);D_.aim=wh?o.clone().addScaledVector(d,wh.t):o.clone().addScaledVector(d,30);
      X.fxo(2.4,f=>{for(const e of D_.list)if(!e.dead)X.reticle(e,Math.min(1,f.t/.4));});D_.list.forEach((e,i)=>X.later(i*.03,()=>X.tn(1100+i*40,.05,.04,'square')));}
    X.vmPodsPose(D_.pods,t,D_.kick);D_.kick=0;
    if(t>=.4){const want=Math.min(14,Math.floor((t-.4)/.05)+1);while(D_.n<want){const k=D_.n++,L=D_.list,e=L.length?L[k%L.length]:null,side=k%2?1:-1,r=new V3(Math.cos(pl.yaw),0,-Math.sin(pl.yaw)),fw=new V3(-Math.sin(pl.yaw),0,-Math.cos(pl.yaw)),el=rnd(35,60)*Math.PI/180;
        const p0=pl.p.clone().setY(pl.p.y+pl.eye+.15).addScaledVector(r,side*.55),v=fw.clone().multiplyScalar(Math.cos(el)*.6).addScaledVector(r,side*Math.cos(el)*.8).setY(Math.sin(el)).normalize().multiplyScalar(12);
        GM.spawnProj({p:p0,v,kind:'missile',owner:'pl',dmg:R2(u.dmg),expl:2.4,life:3,r:.2,missile:e,aim:D_.aim,kb:2,pl:true,last:k===13});D_.kick=side;X.tn(220,.08,.05,'sawtooth');}}
    if(t>=2.4)end();}
  else if(u.id==='railcannon'){// §15: 충전 3단 × 500ms(Titanfall Plasma Railgun) · 코일 고리가 단마다 딸깍 · 조준 레이저 0.012m(+0.006/단, Halo Spartan Laser) · 소리 +3반음/단 → 발사: 코어 0.30m + 나선 껍질, 120ms 유지 → 250ms 축소 → 반동(pitch 4° 40ms → 300ms easeOutCubic) → 방열 2초
    if(once('init')){D_.rg=X.vmRings(GM.VM);D_.rp=0;X.fxo(1.5,f=>{const a=GM.aimRay(0),wh=W.rayGrid(a.o,a.d,60),b=a.o.clone().addScaledVector(a.d,wh?wh.t:60),m=X.muzzle(),st=Math.min(2,Math.floor(f.t/.5));X.xseg(m.x,m.y,m.z,b.x,b.y,b.z,.012+.006*st,X.PAL.red[0]);X.xbox(b.x,b.y,b.z,.06,.06,.06,X.PAL.red[0]);});}
    if(t<1.5){ultLines(t/1.5,u.col);const st=Math.floor(t/.5);if(once('c'+st)){X.tn(440*Math.pow(2,3*st/12),.18,.06,'triangle');GM.SND.zap();}if(D_.rg)D_.rg.rings.forEach((g,i)=>{const q=t-i*.5;g.scale.setScalar(q<0?.001:X.easeOB(Math.min(1,q/.06),1.7));});}
    else ultLines(null);
    if(t>=1.5&&once('fire')){const mz=X.muzzle(),a=o.clone(),b=o.clone().addScaledVector(d,60),L=60;ultFlash('#c0fff4',.14);TR(.45);vk('pz',.15);vk('rx',6*DR);W.cam.fov-=3;W.cam.updateProjectionMatrix();GM.SND.boom();GM.SND.zap();
      const ux=d.x,uy=d.y,uz=d.z,mx=mz.x,my=mz.y,mzz=mz.z,P=X.PAL.rail,p1=new V3().crossVectors(d,new V3(0,1,0)).normalize(),p2=new V3().crossVectors(p1,d);X.fxo(.37,f=>{const T=f.t,w=T<.12?.3:.3*Math.max(0,1-Math.pow((T-.12)/.25,2));if(w<.005)return;const c0=T<.034?P[0]:P[1];X.xseg(mx,my,mzz,mx+ux*.8,my+uy*.8,mzz+uz*.8,w*.15,c0);X.xseg(mx+ux*.8,my+uy*.8,mzz+uz*.8,mx+ux*2,my+uy*2,mzz+uz*2,w*.45,c0);X.xseg(mx+ux*2,my+uy*2,mzz+uz*2,mx+ux*L,my+uy*L,mzz+uz*L,w,c0);// 총구 쪽은 가늘게 (화면 가림 방지)
        const n=Math.round(L/.5),s2=.1*w/.3,rr=.22*w/.3;for(let i=4;i<n;i++){const dd=i*.5,an=dd*1.4+T*20,ca=Math.cos(an)*rr,sa=Math.sin(an)*rr;X.xbox(mx+ux*dd+p1.x*ca+p2.x*sa,my+uy*dd+p1.y*ca+p2.y*sa,mzz+uz*dd+p1.z*ca+p2.z*sa,s2,s2,s2,P[2]);}});// 나선 껍질 0.1m 큐브
      for(let dd=1;dd<L;dd+=.5)X.pt(mx+ux*dd,my+uy*dd,mzz+uz*dd,rnd(-.2,.2),rnd(-.1,.4),rnd(-.2,.2),.1,.6,[P[1],P[2]],{g:9.8});// 빔 자리에 0.5m마다 큐브가 남아 떨어짐
      let hit=0;for(const e of EN){if(e.dead||e.st==='tunnel')continue;const c=e.p.clone().setY(e.y+.9),tt=c.clone().sub(a).dot(d);if(tt<0||tt>60)continue;const dist=c.distanceTo(a.clone().addScaledVector(d,tt));
        const fz=e.frozen>0;if(dist<3){hit++;if(window.HFX)HFX.freezeE(e,.05);}
        if(dist<.65)GM.dmgEnemy(e,R2(u.dmg),{type:'magic',dir:d});else if(dist<3)GM.dmgEnemy(e,rnd(400,700),{type:'magic',dir:d,kb:c.clone().sub(a.clone().addScaledVector(d,tt)).setY(0).normalize().multiplyScalar(6)});if(fz&&dist<3&&!e.dead){X.iceShatter(e);e.frozen=0;}}}// 파쇄 모습은 피해 뒤 (원래 피해 그대로)
    if(t>=1.5){const tr=t-1.5,cv=x=>x<.04?x/.04:x<.34?1-(1-Math.pow(1-(x-.04)/.3,3)):0,want=.0698*cv(tr);pl.pitch+=want-D_.rp;D_.rp=want;// 반동: 카메라 4° (40ms) → 300ms 복귀 easeOutCubic
      if(D_.rg&&tr>.4){const q=Math.min(1,(tr-.4)/1.6),rr=(.022+.014*Math.sin(Math.PI*q))*D_.rg.k;D_.rg.sinks.forEach(s=>{const a2=s.userData.a;s.position.y=Math.cos(a2)*rr;s.position.z=Math.sin(a2)*rr;});}// 방열판 4개 열림·닫힘
      while((D_.sm||0)<6&&tr>=.4+(D_.sm||0)*.3){D_.sm=(D_.sm||0)+1;const mz=X.muzzle();X.pt(mz.x,mz.y,mz.z,rnd(-.2,.2),rnd(.4,.8),rnd(-.2,.2),.1,1.4,X.PAL.smoke,X.PO.smoke);}}
    if(t>=3.6)end();}
  function end(){if(D_.bar)X.vmOff(D_.bar);if(D_.rg)X.vmOff(D_.rg);if(D_.pods)X.vmPodsOff(D_.pods);if(D_.list)for(const e of D_.list){e._ut=0;e._uf=0;}ultLines(null);ULT=null;vig.style.opacity=0;}}
/* ---------- 입력 ---------- */
const cv=$('c');let started=false;
let lockFail=0;const lockErr=()=>{if(++lockFail>=3)GM.freeLook=true;else toast('화면을 한 번 더 클릭하면 마우스가 잡혀요');};/* 잠금 실패 1~2번은 다시 시도 (Esc 직후 1초는 크롬이 거부) */function lock(){if(HS.includes('shot')||TOUCH)return;if(!G.opts.lock||lockFail>=3){GM.freeLook=true;return;}GM.freeLook=false;if(!cv.requestPointerLock){GM.freeLook=true;return;}try{const r=cv.requestPointerLock({unadjustedMovement:true});if(r&&r.catch)r.catch(e=>{if(e&&e.name==='NotSupportedError'){try{const r2=cv.requestPointerLock();if(r2&&r2.catch)r2.catch(lockErr);}catch(e2){lockErr();}}else lockErr();});}catch(e){lockErr();}}document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===cv)lockFail=0;});

const inGame=()=>started&&G.phase!=='menu'&&G.phase!=='over'&&!G.pause&&!Bench.isOpen()&&!document.querySelector('.pan.open');
cv.addEventListener('click',()=>{if(inGame()&&document.pointerLockElement!==cv)lock();});
document.addEventListener('mousemove',e=>{GM.mx=e.clientX;if(TOUCH||!inGame()||(document.pointerLockElement!==cv&&!GM.freeLook))return;if(Math.abs(e.movementX)>innerWidth*.3||Math.abs(e.movementY)>innerHeight*.3)return;const s=.0022*(pl.ads>.5?.6:1)*(opts().sens||1);pl.yaw-=e.movementX*s;pl.pitch=clamp(pl.pitch-e.movementY*s,-1.5,1.5);GM.mdx+=e.movementX;GM.mdy+=e.movementY;});
addEventListener('mousedown',e=>{if(TOUCH||!inGame())return;if(e.button===0){if(BUILD.on){BUILD.tool==='remove'?GM.doRemove(BUILD.hit):GM.doPlace();}else GM.mL=true;}if(e.button===2)GM.mR=true;});
addEventListener('mouseup',e=>{if(e.button===0)GM.mL=false;if(e.button===2)GM.mR=false;});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(!inGame())return;if(BUILD.on){const n=GM.buildItems().length;BUILD.sel=(BUILD.sel+(e.deltaY>0?1:-1)+n)%n;BUILD.tool='place';refreshBuild();}else{let i=G.cur;for(let k=0;k<4;k++){i=(i+(e.deltaY>0?1:3))%4;if(G.weapons[i]){GM.equip(i);break;}}}});
function toggleBench(){if(Bench.isOpen()){Bench.close();return;}if(G.phase==='raid'){toast('작업대는 빌드 시간에만');return;}if(G.phase!=='build')return;document.exitPointerLock&&document.exitPointerLock();GM.mL=false;Bench.open(G,benchHooks);}
function toggleBuild(){BUILD.on=!BUILD.on;BUILD.tool='place';GM.mL=false;refreshBuild();}
addEventListener('keydown',e=>{GM.keys[e.code]=true;if(e.code==='Space'||e.code==='Tab')e.preventDefault();if(G.phase==='menu'||G.phase==='over')return;
  if(e.code==='Tab'){toggleBench();return;}if(Bench.isOpen()||G.pause)return;
  if(e.code==='Escape'){openPause();return;}
  if(e.code==='KeyB')toggleBuild();if(e.code==='KeyX'&&BUILD.on){BUILD.tool=BUILD.tool==='remove'?'place':'remove';refreshBuild();}
  if(e.code==='KeyR'){if(BUILD.on){BUILD.rot=(BUILD.rot+1)%4;}else GM.reload();}if(e.code==='KeyQ')useUlt();if(e.code==='KeyE'&&!GM.useNest()&&!GM.useDoor()&&!(window.FORT&&FORT.use()))GM.doRepair();if(e.code==='KeyV'){pl.tp=!pl.tp;toast(pl.tp?'3인칭 — 자동 사격 (피해 −40% · 명중 ↓)':'1인칭');}
  if(e.code==='KeyF'){pl.elem=(pl.elem+1)%3;toast('원소: '+GM.ELEMS[pl.elem].n);}if(e.code==='KeyG'||e.code==='Enter')GM.beginRaid();
  if(e.key>='1'&&e.key<='4'){const i=+e.key-1;if(BUILD.on){BUILD.sel=Math.min(i,GM.buildItems().length-1);refreshBuild();}else if(G.weapons[i])GM.equip(i);}});
addEventListener('keyup',e=>{GM.keys[e.code]=false;});addEventListener('blur',()=>{for(const k in GM.keys)GM.keys[k]=false;GM.mL=GM.mR=false;});
/* 터치: 왼쪽 가상 스틱 · 오른쪽 드래그 시점 · 버튼 (기획서 3장) */
const stick={id:null,ox:0,oy:0,x:0,y:0};let TOUCH_FREE=null;let lookId=null,lx=0,ly=0;const look=(dx,dy)=>{const s=.0065*(pl.ads>.5?.55:1)*(opts().sens||1);pl.yaw-=dx*s;pl.pitch=clamp(pl.pitch-dy*s,-1.5,1.5);GM.mdx+=dx*.6;GM.mdy+=dy*.6;};
if(TOUCH){const tc=$('tc'),sb=$('stkB'),sk=$('stkK');
  tc.addEventListener('pointerdown',e=>{if(e.target.closest('.tb'))return;e.preventDefault();GM.audio();if(e.clientX<innerWidth*.42&&e.clientY>innerHeight*.3&&stick.id==null){Object.assign(stick,{id:e.pointerId,ox:e.clientX,oy:e.clientY,x:0,y:0});tc.classList.add('stk');sb.style.display='block';sb.style.left=e.clientX+'px';sb.style.top=e.clientY+'px';sk.style.transform='';}else if(lookId==null){lookId=e.pointerId;lx=e.clientX;ly=e.clientY;}tc.setPointerCapture(e.pointerId);});
  tc.addEventListener('pointermove',e=>{if(e.pointerId===stick.id){let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const Ln=Math.hypot(dx,dy);if(Ln>48){dx*=48/Ln;dy*=48/Ln;}stick.x=Ln<6?0:dx/48;stick.y=Ln<6?0:dy/48;sk.style.transform=`translate(${dx}px,${dy}px)`;}else if(e.pointerId===lookId){look(e.clientX-lx,e.clientY-ly);lx=e.clientX;ly=e.clientY;}});
  const up=e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;sb.style.display='none';tc.classList.remove('stk');}if(e.pointerId===lookId)lookId=null;};tc.addEventListener('pointerup',up);tc.addEventListener('pointercancel',up);tc.addEventListener('lostpointercapture',up);
  const freeAll=()=>{if(stick.id!=null)up({pointerId:stick.id});lookId=null;};document.addEventListener('touchend',e=>{if(!e.touches.length)freeAll();},{passive:true});document.addEventListener('touchcancel',e=>{if(!e.touches.length)freeAll();},{passive:true});
  addEventListener('blur',freeAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)freeAll();});TOUCH_FREE=freeAll;
  const btn=(id,down,upf,move)=>{const el=$(id);let px=0,py=0;el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();GM.audio();el.setPointerCapture(e.pointerId);px=e.clientX;py=e.clientY;el.classList.add('pr');if(navigator.vibrate&&G.opts.shake)try{navigator.vibrate(8);}catch(_){}down(el);});
    el.addEventListener('pointermove',e=>{if(move&&el.hasPointerCapture(e.pointerId)){move(e.clientX-px,e.clientY-py);px=e.clientX;py=e.clientY;}});const u=()=>{el.classList.remove('pr');upf&&upf(el);};el.addEventListener('pointerup',u);el.addEventListener('pointercancel',u);};
  btn('bFire',el=>{if(BUILD.on){BUILD.tool==='remove'?GM.doRemove(BUILD.hit):GM.doPlace();return;}GM.mL=true;el.classList.add('on');},el=>{GM.mL=false;el.classList.remove('on');},look);
  {const fd=el=>{if(BUILD.on){BUILD.tool==='remove'?GM.doRemove(BUILD.hit):GM.doPlace();return;}GM.mL=true;el.classList.add('on');},fu=el=>{GM.mL=false;el.classList.remove('on');};btn('bFireL',fd,fu,look);}
  btn('bAds',el=>{if(BUILD.on){BUILD.rot=(BUILD.rot+1)%4;return;}GM.adsT=!GM.adsT;el.classList.toggle('on',GM.adsT);});btn('bJmp',()=>{GM.jumpQ=true;});btn('bRel',()=>GM.reload());btn('bUlt',()=>useUlt());
  btn('bBuild',()=>toggleBuild());btn('bBench',()=>toggleBench());btn('bUse',()=>{if(!GM.useNest()&&!GM.useDoor()&&!(window.FORT&&FORT.use()))GM.doRepair();});btn('bElem',()=>{if(BUILD.on){BUILD.tool=BUILD.tool==='remove'?'place':'remove';refreshBuild();return;}pl.elem=(pl.elem+1)%3;toast('원소: '+GM.ELEMS[pl.elem].n);});
  btn('bPause',()=>openPause());btn('bCrouch',el=>{GM.keys.KeyC=!GM.keys.KeyC;el.classList.toggle('on',GM.keys.KeyC);});btn('bTp',el=>{pl.tp=!pl.tp;el.classList.toggle('on',pl.tp);toast(pl.tp?'3인칭 — 자동 사격 (피해 −40% · 명중 ↓)':'1인칭');});}
/* ---------- 작업대 연결: 제작 → 무기 장착 / 건물 목록 · 성향 +1 · 경험치 ---------- */
const SI={body:0,muzzle:1,ammo:2,sight:3};
const benchHooks={saveMeta,onClose:()=>{refreshSlots();refreshBuild();if(!TOUCH)lock();},gainXP:x=>GM.gainXP(x),onAssemble:()=>refreshSlots(),
  onCraftPart:(id,g,info)=>{const d=D.PI[id],p=GM.newPart(id,g,info);G.parts.push(p);G.meta.codex.bp[id]=1;G.lean.push(d.line);while(G.lean.length>20)G.lean.shift();if(!G.hyb&&GM.leanCount('gun')>=3&&GM.leanCount('magic')>=3){G.hyb=true;setTimeout(()=>{banner('마도공학 해금!','#c8b8f8');toast('총·마법을 둘 다 키웠어요 — 이제 황금 보급 상자에서 마도합금이 나와요 (신화 칸 빼고 어디든 들어가는 만능 재료)');},900);}
    const j=SI[d.slot];let slot=-1;const L=G.loadout;
    if(j===0){slot=L.findIndex(l=>!l||!l[0]);if(slot>=0){L[slot]=L[slot]||[null,null,null,null];L[slot][0]=p.uid;}}
    else{const order=[G.cur,0,1,2,3];slot=order.find(i=>L[i]&&L[i][0]&&!L[i][j]);if(slot==null)slot=-1;if(slot>=0)L[slot][j]=p.uid;}
    GM.rebuildWeapons();for(let i=0;i<4;i++){const w=G.weapons[i];if(w&&w.set)G.meta.codex.set[w.set.id]=1;}
    if(slot>=0){GM.equip(slot);toast(`${D.GRADE[g].n} ${d.n} → ${slot+1}번 무기`);}else toast(`${D.GRADE[g].n} ${d.n} → 보유 파츠 (무기 조립 탭)`);refreshSlots();},
  onCraftStruct:res=>{G.meta.codex.bp[res.bp.id]=1;G.structs.push(res);toast(`${res.bp.n} 도장 완성 — B로 설치 (놓을 때마다 재료만)`);refreshSlots();}};
/* ---------- 화면: 메뉴 · 일시정지 · 결과 · 해금 · 도감 · 보관함 · 설정 ---------- */
function opts(){return G.opts;}
function openPan(id){document.querySelectorAll('.pan').forEach(p=>p.classList.remove('open'));if(id){const p=$(id),b=p.querySelector('.box')||p;p.classList.add('open');// 메뉴·패널: 머티리얼 들어옴 225ms 감속, 버튼 30ms 차례
    try{b.animate([{transform:'translateY(12px) scale(.98)',opacity:0},{transform:'none',opacity:1}],{duration:225,easing:EDEC});[...b.querySelectorAll('button')].slice(0,10).forEach((e,i)=>e.animate([{transform:'translateY(8px)',opacity:0},{transform:'none',opacity:1}],{duration:225,delay:60+i*30,easing:EDEC,fill:'backwards'}));}catch(e){}}document.exitPointerLock&&document.exitPointerLock();}
function menu(){G.phase='menu';portP=false;openPan('menu');const has=!!LS.getItem('bf_run');$('mCont').style.display=has?'':'none';$('mInk').textContent=`잉크 ${G.meta.ink} · 최고 ${G.meta.best}웨이브 · ${G.meta.runs}판`;}
function openPause(){if(G.phase==='menu'||G.phase==='over')return;G.pause++;openPan('pause');}
$('pResume').onclick=()=>{goFull();openPan(null);G.pause=Math.max(0,G.pause-1);lock();};$('pMenu').onclick=()=>{G.pause=0;save();menu();};
function iosHint(){if(navigator.standalone||sessionStorage.getItem('bf_ios'))return;sessionStorage.setItem('bf_ios','1');const d=document.createElement('div');
  d.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:60;max-width:92vw;background:#1e1524;border:2px solid #4e3a5a;color:#e8e0ea;font-size:13px;line-height:1.5;padding:10px 14px;display:flex;gap:10px;align-items:center';
  d.innerHTML='<span>아이폰은 웹 전체화면이 막혀 있어요. 사파리 <b>공유 버튼</b> → <b>「홈 화면에 추가」</b> 후 홈 화면 아이콘으로 열면 꽉 찬 화면이 돼요.</span><button style="font:inherit;background:#2a1e32;color:inherit;border:2px solid #4e3a5a;padding:4px 10px;min-height:34px;white-space:nowrap;flex:none">닫기</button>';
  d.querySelector('button').onclick=()=>d.remove();document.body.appendChild(d);setTimeout(()=>d.remove(),15000);}
addEventListener('load',()=>{if(isIOS()&&!navigator.standalone)setTimeout(iosHint,800);});/* 아이폰: 열자마자 홈 화면 추가 안내 */
if(TOUCH)addEventListener('touchend',()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement&&!isIOS())goFull();},{passive:true});
const isIOS=()=>/iP(hone|od|ad)/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
function goFull(){if(!TOUCH)return;/* PC는 자동 전체화면 안 함 (폰만) */try{const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!f&&isIOS()){iosHint();return;}if(f&&!document.fullscreenElement){const r=f.call(d,{navigationUI:'hide'});r&&r.then&&r.then(()=>{if(TOUCH)try{screen.orientation.lock('landscape').catch(()=>{});}catch(_){}}).catch(()=>{});}}catch(_){}
  setTimeout(portCheck,50);}
/* 세로로 들면 게임을 멈추고 '가로로 돌려주세요' 안내 */
let portP=false;function portCheck(){const p=TOUCH&&innerHeight>innerWidth;document.body.classList.toggle('portrait',p);const want=p&&G.phase!=='menu'&&G.phase!=='over';if(want!==portP){portP=want;G.pause=Math.max(0,(G.pause||0)+(want?1:-1));}}
addEventListener('resize',portCheck);addEventListener('orientationchange',()=>setTimeout(portCheck,200));
$('mNew').onclick=()=>{GM.audio();goFull();openPan(null);LS.removeItem('bf_run');GM.newRun();started=true;lock();banner('1웨이브 준비 — 90초','#ffc040');if(window.GUIDE&&!GUIDE.seen())setTimeout(()=>GUIDE.open(0),700);/* 첫 판에만 */};
$('mCont').onclick=()=>{GM.audio();goFull();if(restore()){openPan(null);started=true;lock();}else toast('저장을 못 불러왔어요');};
$('mShop').onclick=()=>{shop();openPan('shop');};$('mCodex').onclick=()=>{codex();openPan('codex');};$('mVault').onclick=()=>{vault();openPan('vault');};$('mGuide').onclick=()=>{if(window.GUIDE)GUIDE.open(0);};$('mOpt').onclick=()=>{optPanel();openPan('opt');};
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>{if(G.phase==='menu')menu();else{openPan('pause');}});
$('pOpt').onclick=()=>{optPanel();openPan('opt');};
function shop(){$('shopInk').textContent='잉크 '+G.meta.ink;$('shopList').innerHTML=D.META.map(m=>{const lv=G.meta.u[m.id]||0,max=m.max||1,cost=m.cost*(lv+1);return `<button class="shopI" data-id="${m.id}" ${lv>=max?'disabled':''}><b>${m.n}</b><small>${lv>=max?'해금됨':`${cost} 잉크`}${max>1?` · ${lv}/${max}`:''}</small></button>`;}).join('');
  [...$('shopList').children].forEach(b=>b.onclick=()=>{const m=D.META.find(x=>x.id===b.dataset.id),lv=G.meta.u[m.id]||0,cost=m.cost*(lv+1);if(G.meta.ink<cost){toast('잉크 부족');return;}G.meta.ink-=cost;G.meta.u[m.id]=lv+1;saveMeta();shop();});}
const STRUCTS=()=>D.BP.filter(b=>b.kind==='struct');const CODEX_N=()=>Object.keys(D.EN).length+Object.keys(D.MAT).length+D.PARTS.length+STRUCTS().length+D.SETS.length+D.CARDS.length+D.EVOS.length;
const codexHave=()=>{const c=G.meta.codex;return Object.keys(c.en).length+Object.keys(c.mat).length+Object.keys(c.bp).length+Object.keys(c.set||{}).length+Object.keys(c.card).length+Object.keys(c.evo).length;};
function codex(){const c=G.meta.codex,pct=Math.floor(codexHave()/CODEX_N()*100);$('cxPct').textContent=`${pct}% — 25·50·75·100%마다 잉크 50`;
  const sec=(t,list,have)=>`<h3>${t}</h3><div class="cx">${list.map(([id,n])=>`<span class="${have[id]?'on':''}">${have[id]?n:'???'}</span>`).join('')}</div>`;
  $('cxBody').innerHTML=sec('적',Object.entries(D.EN).map(([k,v])=>[k,v.n]),c.en)+sec('재료',Object.entries(D.MAT).map(([k,v])=>[k,v.n]),c.mat)+sec('파츠 도면',D.PARTS.map(b=>[b.id,b.n+' ('+(b.line==='magic'?D.SLOTM:D.SLOTN)[b.slot]+')']),c.bp)+sec('건물 도면',STRUCTS().map(b=>[b.id,b.n]),c.bp)+sec('세트',D.SETS.map(x=>[x.id,x.n+' ('+x.parts.map(id=>D.PI[id].n).join('+')+')']),c.set)+sec('카드',D.CARDS.map(x=>[x.id,x.n]),c.card)+sec('진화 조합',D.EVOS.map(x=>[x.id,x.n+' ('+D.CARDS.find(c2=>c2.id===x.a).n+'+'+D.CARDS.find(c2=>c2.id===x.b).n+')']),c.evo);}
function codexPay(){const pct=codexHave()/CODEX_N()*100;let got=0;for(const th of [25,50,75,100])if(pct>=th&&!G.meta.paid[th]){G.meta.paid[th]=1;G.meta.ink+=50;got+=50;}return got;}
function vault(){const V=G.meta.vault;$('vBody').innerHTML=D.SETS.map(st=>`<div class="vault"><b style="color:${D.GRADE[5].c}">${st.n}</b><div class="v4">${st.parts.map(id=>`<i class="${V.some(v=>v.set===st.id&&v.id===id)?'on':''}" title="${D.PI[id].n}"></i>`).join('')}</div><small>${st.parts.map(id=>D.PI[id].n).join(' · ')} — 보스·전설 상자에서 신화 미완 도면</small></div>`).join('');}
function optPanel(){const o=G.opts;$('oBody').innerHTML=`<label>화면 흔들림 <input type="range" id="oShake" min="0" max="1" step=".1" value="${+o.shake||0}"></label><label><input type="checkbox" id="oCalm" ${o.calm?'checked':''}> 움직임 줄이기 (흔들림·킥·기울임·시야각 펀치 끔)</label><label>피해 숫자 <select id="oNums"><option value="0">끄기</option><option value="1">떠오름</option><option value="2">누적</option></select></label>
  <label>이펙트 강도 <select id="oFx"><option value="1">100%</option><option value=".5">50%</option><option value="0">0%</option></select></label>
  <label>화질 <select id="oQ"><option value="auto">자동</option>${W.QS.map((q,i)=>`<option value="${i}">${q[0]}</option>`).join('')}</select></label>
  <label>감도 <input type="range" id="oSens" min=".4" max="2" step=".1" value="${o.sens||1}"></label>${TOUCH?'':`<label><input type="checkbox" id="oLock" ${o.lock?'checked':''}> 마우스를 게임 화면에 잡기 (Esc로 풂)</label>`}${TOUCH?`<label><input type="checkbox" id="oAuto" ${o.autofire?'checked':''}> 자동 사격 (조준선에 적이 있으면)</label>`:''}`;
  $('oFx').value=String(o.fx);$('oQ').value=W.qMode==='auto'?'auto':String(W.qLv);
  $('oShake').oninput=e=>o.shake=+e.target.value;$('oCalm').onchange=e=>o.calm=e.target.checked?1:0;$('oNums').value=String(o.nums|0);$('oNums').onchange=e=>o.nums=+e.target.value;$('oFx').onchange=e=>{o.fx=+e.target.value;W.fxMul=o.fx;};$('oSens').oninput=e=>o.sens=+e.target.value;
  $('oQ').onchange=e=>{if(e.target.value==='auto'){W.qMode='auto';}else{W.qMode='man';W.qLv=+e.target.value;}};if($('oAuto'))$('oAuto').onchange=e=>o.autofire=e.target.checked?1:0;if($('oLock'))$('oLock').onchange=e=>{o.lock=e.target.checked?1:0;GM.freeLook=!o.lock;if(!o.lock&&document.pointerLockElement)document.exitPointerLock();};}
/* 판 끝: 잉크 = 도달 웨이브×5 + 보스 50 + 퍼펙트 2, 승리 ×1.5 (기획서 13장) */
function gameOver(win){if(G.phase==='over')return;G.phase='over';G.won=win;LS.removeItem('bf_run');let ink=G.wave*5+G.stats.bossKills*50+(G.stats.star3||0)*2;if(win)ink=Math.round(ink*1.5);
  const cx=codexPay();G.meta.ink+=ink;G.meta.best=Math.max(G.meta.best,G.wave);G.meta.runs++;saveMeta();openPan('over');
  $('oTitle').textContent=win?'승리! 용사 파티를 물리쳤어요':'요새 함락';$('oTitle').style.color=win?'#ffd23a':'#e05a48';
  $('oBody2').innerHTML=`도달 ${G.wave}웨이브 · 처치 ${G.stats.kills} · 보스 ${G.stats.bossKills} · ★3 ${G.stats.star3||0} · Lv ${G.lv}<br><b class="k">잉크 +${ink}</b>${win?' (승리 ×1.5)':''}${cx?` · 도감 보너스 +${cx}`:''} → 보유 ${G.meta.ink}`;}
$('oMenu').onclick=()=>menu();$('ready').onclick=e=>{e.stopPropagation();GM.beginRaid();};
/* ---------- 저장 (빌드 시작마다) ---------- */
function save(){if(G.phase!=='build')return;try{const cells=[];for(let i=0;i<W.CMAT.length;i++){const m=W.CMAT[i];if(m&&W.CMATS[m]!=='core')cells.push([i,m,Math.round(W.CHP[i]),Math.round(W.CMAX[i]),W.CFL[i],W.CDIR[i],W.CSID[i]]);}
  if(GM.DOOR.open)for(const c of GM.DOOR.cells)if(c.hp)cells.push([W.ci(c.x,c.y,c.z),c.m,Math.round(c.hp),Math.round(c.max),c.fl,0,0]);// 문이 열린 채 저장해도 문 칸은 닫힌 상태로 남김
  const tur=[...GM.TURmap.values()].map(t=>({type:t.type,x:t.x,y:t.y,z:t.z,hp:t.hp,max:t.max,mult:t.mult}));
  const g={wave:G.wave,inv:G.inv,lean:G.lean,lv:G.lv,xp:G.xp,cards:G.cards,evos:G.evos,cardRerolls:G.cardRerolls,ult:G.ult,ultG:G.ultG,cur:G.cur,core:G.core,bpBlank:[...G.bpBlank],bpItems:G.bpItems,legSheets:G.legSheets,stats:G.stats,
    parts:G.parts,loadout:G.loadout,tray:G.tray||[],hold:G.hold||[],pq:G.pq||[],fever:G.fever||0,pity:G.pity||0,hyb:!!G.hyb,structs:G.structs.map(s=>Object.assign({},s,{bp:s.bp.id})),seed:GM.getRunSeed()};
  LS.setItem('bf_run',JSON.stringify({v:3,g,cells,tur,base:G.base||null,p:[pl.p.x,pl.p.y,pl.p.z]}));}catch(e){console.log('ERR save '+e.message);}}
function restore(){let s=null;try{s=JSON.parse(LS.getItem('bf_run'));}catch(e){}if(!s||(s.v!==2&&s.v!==3))return false;// v2 = 무기 칸 3개(옛 세이브) → 아래에서 4칸으로
  GM.newRun();const g=s.g;W.clearAll();W.placeCore();for(const t of [...GM.TURmap.values()])GM.removeTurret(t);
  for(const [i,m,hp,max,fl,dir] of s.cells){W.CMAT[i]=m;W.CHP[i]=hp;W.CMAX[i]=max;W.CFL[i]=fl;W.CDIR[i]=dir;}
  if(window.FORT&&s.base)FORT.restore(s.base);// 요새 틀·문·방어시설 (칸 값은 위에서 저장본 그대로)
  for(let y=0;y<W.NY;y++)for(let z=0;z<W.NZ;z++)for(let x=0;x<W.NX;x++)W.stamp(x,y,z);
  for(const t of s.tur){for(let dz=0;dz<2;dz++)for(let dx=0;dx<2;dx++){const i=W.ci(t.x+dx,t.y,t.z+dz);W.CMAT[i]=0;}GM.addTurret(t.type,t.x,t.y,t.z,t.max,t.mult).hp=t.hp;}
  W.bakeAll();W.recomputeSupport();W.navDirty=true;
  Object.assign(G,{wave:g.wave,inv:g.inv,lean:g.lean,lv:g.lv,xp:g.xp,cards:g.cards,evos:g.evos,cardRerolls:g.cardRerolls,ult:g.ult,ultG:g.ultG,core:g.core,bpBlank:new Set(g.bpBlank),bpItems:g.bpItems,legSheets:g.legSheets,stats:g.stats});
  const lo=(g.loadout||[]).map(l=>l?[0,1,2,3].map(i=>l[i]||null):null);while(lo.length<4)lo.push(null);
  Object.assign(G,{parts:g.parts,loadout:lo,tray:g.tray,hold:g.hold,pq:g.pq,fever:g.fever,pity:g.pity,hyb:!!g.hyb});GM.rebuildWeapons();G.structs=g.structs.map(x=>Object.assign({},x,{bp:D.BPI[x.bp]}));
  GM.setRunSeed(g.seed);pl.p.set(s.p[0],s.p[1],s.p[2]);GM.equip(G.weapons[g.cur]?g.cur:Math.max(0,G.weapons.findIndex(Boolean)));GM.beginBuild();return true;}
/* ---------- 메인 루프 ---------- */
let last=performance.now(),fc=0,ft=0,lowT=0,fpsNow=60,supT=0,navT=0;
function update(dt){G.time+=dt;const cli=window.COOP&&COOP.cli;
  if(cli){}else if(G.phase==='build'){if(!Bench.isOpen())G.timer-=dt;else Bench.setTimer(`⏸ 빌드 타이머 정지 · ${Math.ceil(G.timer)}초`);if(G.timer<=0)GM.beginRaid();}
  else if(G.phase==='raid'){GM.updRaid(dt);}
  else if(G.phase==='settle'){G.timer-=dt;if(G.timer<=0){if(G.wave>=D.MAXW&&G.stats.bossKills>0){gameOver(true);return;}G.wave++;window.FORT&&FORT.onWave(G.wave);GM.beginBuild();banner(G.wave+'웨이브 준비 — 45초','#ffc040');}}
  if(!cli&&G.core.hp<=0&&G.phase!=='over'&&HFX.coreDown()){gameOver(false);return;}// 코어 파괴: 정지 80ms → 슬로 → 1.1초 뒤 결과
  // 성 안 / 성 밖 (성벽 위는 성 안으로 침)
  {const ins=window.FORT&&FORT.inside?FORT.inside(pl.p.x,pl.p.z,.3):null,o=pl.p.y<1.5&&(ins===null?Math.hypot(pl.p.x,pl.p.z)>14:!ins);
    if(o!==pl.out){pl.out=o;document.body.classList.toggle('outside',o);if(G.phase==='raid'||G.phase==='build')toast(o?'성 밖 — 공기가 나빠요: 회복 안 됨 · 근접 피해 1.5배 · 원거리 피해 2배 · 체력이 점점 빨리 닳아요':'성 안 — 성벽 뒤에선 피해 절반을 성벽이 받아요');}}
  // 플레이어
  const bo=Bench.isOpen(),f=[-Math.sin(pl.yaw),-Math.cos(pl.yaw)],r=[Math.cos(pl.yaw),-Math.sin(pl.yaw)],K=GM.keys;
  let ix=bo?0:clamp((K.KeyD?1:0)-(K.KeyA?1:0)+stick.x,-1,1),iz=bo?0:clamp((K.KeyW?1:0)-(K.KeyS?1:0)-stick.y,-1,1);if(pl.down>0){ix=iz=0;}
  const wc=!!K.KeyC&&!bo&&pl.down<=0,stuck=!wc&&pl.crouch>0&&GM.hitP(pl.p,1.62);pl.crouch=wc||stuck?Math.min(1,pl.crouch+dt/.16):Math.max(0,pl.crouch-dt/.2);pl.hgt=1.62-.62*pl.crouch;pl.eye=1.55-.6*pl.crouch*pl.crouch*(3-2*pl.crouch);// 앉기 160ms·일어남 200ms, 눈높이 smoothstep (Source SimpleSpline, A4)
  const ads=(GM.mR||GM.adsT)&&!BUILD.on&&!pl.tp,run=(K.ShiftLeft||(stick.id!=null&&-stick.y>.92))&&iz>0&&pl.ads<.3&&pl.crouch<.3,cw=G.weapons[G.cur]||{base:{}},cpx=cw.px||{},spd=(1-.45*pl.crouch)*(pl.ads>.5&&!cw.base.adsFree?2.2*(cpx.adsMove||1):run?5.8:3.8)*(1-(cw.base.slowMove||0))*(cpx.castSlow&&G.time-(cw.lastCast||-9)<.35?1-cpx.castSlow:1)*(stick.id!=null?Math.min(1,Math.hypot(ix,iz)):1);
  let wx=f[0]*iz+r[0]*ix,wz=f[1]*iz+r[1]*ix;const Ln=Math.hypot(wx,wz);if(Ln){wx=wx/Ln*spd;wz=wz/Ln*spd;}const k=pl.gr?12:2.5;pl.vel.x+=(wx-pl.vel.x)*Math.min(1,k*dt);pl.vel.z+=(wz-pl.vel.z)*Math.min(1,k*dt);
  if((K.Space||GM.jumpQ)&&pl.gr&&!bo)pl.vy=5.2;GM.jumpQ=false;pl.vy-=16*dt;GM.moveP(pl.vel.x*dt,pl.vy*dt,pl.vel.z*dt);{const nd=GM.doorNear();if(nd&&!doorWas)toast((GM.DOOR.open?'문 닫기':'문 열기')+(TOUCH?' — 오른쪽 빛나는 버튼':' — E'));doorWas=nd;}{const nn=GM.nestNear();if(nn&&nn!==nestWas&&!GM.chan)toast(G.phase==='raid'?GM.NT[nn.k].n+' — '+(TOUCH?'빛나는 버튼':'E')+'로 열기 ('+GM.NT[nn.k].need+'초, 경비 주의)':GM.NT[nn.k].n+' — 레이드 중에만 열 수 있어요 (지금은 경비도 무적)');nestWas=nn;if(GM.chan&&!TOUCH)toast('상자 여는 중 '+Math.floor(GM.chan.t/GM.chan.need*100)+'%');}
  if(GM.freeLook&&inGame()&&!TOUCH){const ee=GM.mx/innerWidth;if(ee<.05)pl.yaw+=dt*1.6;else if(ee>.95)pl.yaw-=dt*1.6;}
  pl.bob+=pl.gr?Math.hypot(pl.vel.x,pl.vel.z)*dt*1.8:0;pl.bloom=Math.max(0,pl.bloom-dt*(GM.mL?.04:.12));pl.ads=ads&&!run?Math.min(1,pl.ads+dt*Feel.adsRate(1)):Math.max(0,pl.ads-dt*Feel.adsRate(0));// 정조준 시간 = 130+45·무게kg ms, 풀기 ×0.75 (refs_guns 14, feel.js)
  pl.hurtT+=dt;airTick(dt);if(pl.hurtT>7&&pl.down<=0&&!pl.out)pl.hp=Math.min(pl.max,pl.hp+Math.min(12,2+(pl.hurtT-7)*3)*dt);pl.mana=Math.min(pl.manaMax,pl.mana+22*dt);
  if(pl.down>0){pl.down-=dt;if(pl.down<=0){pl.hp=pl.max;{const s=window.FORT?FORT.spawn():[0,0,2.6];pl.p.set(s[0],s[1],s[2]);}pl.vy=0;}}
  const w=G.weapons[G.cur];if(pl.reload>0){pl.reload-=dt;if(pl.reload<=0&&w&&w.kind==='gun')w.ammo=w.base.mag;}GM.tickWeapon(dt);
  let trig=GM.mL&&inGame()&&!run&&pl.down<=0&&!BUILD.on;GM.autoT=null;
  if(pl.tp&&w&&!BUILD.on&&pl.down<=0&&!bo){const o=new V3(pl.p.x,pl.p.y+pl.eye,pl.p.z);let bd=36;for(const e of EN){if(e.dead)continue;const c=e.p.clone().setY(e.y+1),v=c.clone().sub(o),ds=v.length();if(ds>=bd)continue;v.divideScalar(ds);if(v.x*f[0]+v.z*f[1]<.5)continue;const wh=W.rayGrid(o,v,ds);if(wh&&wh.t<ds-.6)continue;bd=ds;GM.autoT=c;}if(GM.autoT)trig=true;}
  if(TOUCH&&G.opts.autofire&&!BUILD.on&&pl.down<=0&&G.phase==='raid'){const {o,d}=GM.aimRay(0);for(const e of EN){if(e.dead)continue;const c=e.p.clone().setY(e.y+1),t=c.clone().sub(o).dot(d);if(t>0&&t<40&&c.distanceTo(o.clone().addScaledVector(d,t))<.6){trig=true;break;}}}
  if(w&&w.id==='rotary'){pl.spin=trig?Math.min(1,pl.spin+dt/w.base.spin):Math.max(0,pl.spin-dt);if(GM.VM)for(const s of GM.VM.spins)s.spd=3.2+pl.spin*30;}
  pl.cd-=dt;if(trig&&pl.cd<=0&&Feel.ready()&&(!w||w.id!=='rotary'||pl.spin>=1))GM.fire();// Feel.ready: 무기 올리는 중(85% 전)엔 못 쏨 (refs_guns 15)
  for(const e of EN)if(!e.dead)(cli?COOP.ghost(e,dt):GM.thinkE(e,dt));for(let i=EN.length;i--;)if(EN[i].dead)EN.splice(i,1);
  if(!cli)GM.updNests(dt);GM.updProj(dt);if(!cli)GM.updTurrets(dt);window.FORT&&FORT.tick(dt);GM.updZones(dt);GM.updPicks(dt);GM.updFx(dt);updUlt(dt);GM.updGhost();
  // 구조물 특수: 용암 옆 나무는 탐 · 재생 · 살아있는 성벽 · 증식 씨앗 (초당 한 번 훑기)
  supT+=dt;if(supT>1&&!cli){supT=0;cellTick();}
  W.updDebris(dt);
  for(let i=FLASHQ.length;i--;)FLASHQ.splice(i,1);}
const FLASHQ=[];
function cellTick(){const C=W.CMAT,N=C.length,FLb=W.FL;for(let i=0;i<N;i++){if(!C[i])continue;const f=W.CFL[i],m=W.CMATS[C[i]];
  if(f&FLb.burn){W.CHP[i]-=1;if(W.CHP[i]<=0){const x=i%W.NX,z=Math.floor(i/W.NX)%W.NZ,y=Math.floor(i/(W.NX*W.NZ));W.breakCell(x,y,z,true);continue;}}
  if((f&FLb.regen)&&W.CHP[i]<W.CMAX[i])W.CHP[i]=Math.min(W.CMAX[i],W.CHP[i]+1);
  if((m==='seed'&&G.time%5<1.01)||((f&FLb.living)&&G.time%2<1.01)){const x=i%W.NX,z=Math.floor(i/W.NX)%W.NZ,y=Math.floor(i/(W.NX*W.NZ));for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){if(!W.inC(x+dx,y+dy,z+dz))continue;const j=W.ci(x+dx,y+dy,z+dz);if(C[j]&&W.CHP[j]<W.CMAX[j])W.CHP[j]=Math.min(W.CMAX[j],W.CHP[j]+W.CMAX[j]*.1);}}}}
function render(dt){R.info.reset();// 카메라 모션(흔들림·걷기·착지·계단·킥·쓰러짐·시야각)은 hitfx.js
  cam.position.set(pl.p.x,pl.p.y+pl.eye,pl.p.z);cam.rotation.set(pl.pitch,pl.yaw,0);HFX.cam(cam);tpCam();HFX.post(cam);
  if(camFix){cam.position.copy(camFix.p);cam.lookAt(camFix.t);}
  const w=G.weapons[G.cur];HFX.fov(cam,w);
  Feel.apply(dt);GM.vmG.visible=!camFix&&pl.down<=0&&!BUILD.on&&!pl.tp;
  if(GM.VM)VX.tick(GM.VM,G.time);GM.sparkle.forEach(s=>{const u=(G.time*.6+s.userData.ph)%1;s.position.set(rnd(-.02,.02),-.05+u*.15,-.1-u*.3);s.material.opacity=Math.sin(u*Math.PI);});
  if(GM.flT>0){GM.flT-=dt;GM.flash.visible=GM.flT>0&&!pl.tp;Feel.flashPos(GM.flash.position);}
  R.autoClear=true;R.render(S,cam);R.autoClear=false;R.clearDepth();R.render(VS_,vmCam);R.autoClear=true;
  $('xh').style.opacity=pl.ads>.6||(!GM.vmG.visible&&!pl.tp)?0:1;$('xh').classList.toggle('build',BUILD.on);}
let camFix=null,doorWas=false,nestWas=null,PB=null;
/* 성 밖 나쁜 공기: 나가 있는 시간(outT)이 길수록 초당 손실이 커짐. 성 안에 들어오면 outT가 3배 빠르게 줄어듦 */
let airEl=null;
function airTick(dt){const A=D.AIR,live=(G.phase==='raid'||G.phase==='build'||G.phase==='settle')&&pl.down<=0;
  if(!airEl){airEl=document.createElement('div');airEl.id='air';$('bl').appendChild(airEl);}
  if(pl.out&&live){pl.outT=(pl.outT||0)+dt;const r=A.base+A.k*pl.outT;pl.hp-=r*dt;
    if(pl.hp<=0){pl.hp=.001;GM.hurtPlayer(1,null);}
    airEl.textContent='나쁜 공기 −'+r.toFixed(1)+'/초';airEl.style.display='block';}
  else{pl.outT=Math.max(0,(pl.outT||0)-dt*A.rec);airEl.style.display='none';}}
// 3인칭: 어깨 너머 카메라(벽에 막히면 당김) + 내 몸(무기 등급 따라 1→5 성장)
/* 3인칭 몸 (모션 A8): 둠 상태표(달리기 4프레임·고통 229ms) · 애니메이션 12원칙(찌그러짐 부피 유지·예비동작) · 보행 주기(접지/내려감/지나감/올라감)
   보폭 재생 = 속도/보폭이라 발이 안 미끄러짐: 걷기 0.50초(8프레임)·달리기 0.375초(6프레임)를 16fps로 끊음 → 보폭 0.95m·1.09m.
   숨쉬기 2.4초 · 둘러보기 8~12초 · 쏘기 60ms 젖힘(몸 6°·팔 8°)→150ms 복귀 · 맞으면 50ms 옅은 색 → 12° 젖힘 230ms · 쓰러짐 450ms 중력 + 3cm 튐 */
const TPM=new THREE.MeshBasicMaterial({color:0xe8e2d6}),sst1=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
function tpCam(){const t=GM.heroTier();
  if(pl.tp&&(!PB||PB.t!==t)){const up=!!PB;if(PB)VX.free(PB.o);PB={o:VX.char('hero',t),t,ph:0,lw:0,rw:0,air:0,aim:0,yaw:pl.yaw+Math.PI,fl:GM.flT,sh:0,hT:pl.hurtT,hu:9,ps:up?.15:0,pv:0,lk:0,lkT:8,lkD:0,lko:0,tint:false,lt:G.time};PB.o.root.rotation.order='YXZ';S.add(PB.o.root);}
  if(PB)PB.o.root.visible=pl.tp;if(!pl.tp||camFix)return;
  const o=PB.o,r=o.root,lb=o.limbs||{},dt=clamp(G.time-PB.lt,0,.05),spd=Math.hypot(pl.vel.x,pl.vel.z),mv=pl.gr&&spd>.3&&pl.down<=0,run=spd>4.6,cr=sst1(pl.crouch),at=GM.autoT;PB.lt=G.time;
  PB.ph+=mv?spd*dt/(run?1.09:.95)*Math.PI:0;const k10=Math.min(1,dt*10);PB.lw+=((mv?1:0)-PB.lw)*k10;PB.rw+=((mv&&run?1:0)-PB.rw)*Math.min(1,dt*8);PB.air+=((pl.gr?0:1)-PB.air)*k10;
  const nf=run?6:8,phq=Math.floor(PB.ph/6.2832*nf)/nf*6.2832,s=Math.sin(phq),c2=Math.cos(2*phq),kc=Math.cos(phq),lw=PB.lw,rw=PB.rw;
  if(GM.flT>PB.fl+1e-4)PB.sh=.21;PB.fl=GM.flT;PB.sh=Math.max(0,PB.sh-dt);const shot=PB.sh>.15?(.21-PB.sh)/.06:(PB.sh/.15)**2;
  PB.aim+=(((at||PB.sh>0)?1:0)-PB.aim)*Math.min(1,dt*(at?14:2));
  if(pl.hurtT<PB.hT)PB.hu=0;PB.hT=pl.hurtT;PB.hu+=dt;const hu=PB.hu,hl=hu<.05?0:hu<.11?(hu-.05)/.06:hu<.23?1-(hu-.11)/.12:0,tint=hu<.05;
  if(tint!==PB.tint){PB.tint=tint;for(const m of o.meshes)m.material=tint?TPM:(m.userData.om||(m.userData.om=m.material));}
  PB.pv+=(-400*PB.ps-20*PB.pv)*dt;PB.ps+=PB.pv*dt;// 단계 올라감: 1.15 → 1 (k400 ζ.5)
  const idle=!mv&&PB.aim<.1&&pl.down<=0;if(idle){if((PB.lkT-=dt)<=0){PB.lkT=8+Math.random()*4;PB.lk=1.6;PB.lkD=(Math.random()<.5?-1:1)*.35;}}PB.lk-=dt;PB.lko+=((idle&&PB.lk>0?PB.lkD:0)-PB.lko)*Math.min(1,dt*4);
  const tg=at?Math.atan2(at.x-pl.p.x,at.z-pl.p.z):pl.yaw+Math.PI-.4;PB.yaw+=(((tg-PB.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI)*Math.min(1,dt*(at?18:10));// 평소엔 살짝 오른쪽으로 틀어 총이 보이게, 쏠 땐 목표 정면
  const br=.012*(.5+.5*Math.sin(G.time*2.618))*(1-lw),sy=1+(.06*Math.max(0,c2)-.08*Math.max(0,-c2))*rw+br,sc=1+PB.ps;
  r.scale.set(sc/Math.sqrt(sy),sc*sy,sc/Math.sqrt(sy));r.position.copy(pl.p);r.position.y+=-.34*cr+(.02+.02*rw)*c2*lw;r.rotation.y=PB.yaw+PB.lko;r.rotation.z=0;
  r.rotation.x=.175*rw*lw-.105*shot-.21*hl;
  if(pl.down>0){const de=5-pl.down,f=Math.min(1,de/.45);r.rotation.x=-1.45*f*f;if(de>.45&&de<.57)r.position.y+=.03*Math.sin((de-.45)/.12*Math.PI);}
  const a=s*(.6+.3*rw)*lw,air=PB.air;
  if(lb.legL)lb.legL.rotation.x=a*(1-air)+.5*air-1.1*cr;if(lb.legR)lb.legR.rotation.x=-a*(1-air)-.25*air-1.1*cr;
  if(lb.shinL)lb.shinL.rotation.x=(.08+Math.max(0,-kc)*(1.1+.3*rw))*lw*(1-air)+.7*air+1.9*cr;if(lb.shinR)lb.shinR.rotation.x=(.08+Math.max(0,kc)*(1.1+.3*rw))*lw*(1-air)+.4*air+1.9*cr;// 앉으면 무릎 굽힘
  if(lb.armR)lb.armR.rotation.x=.44*s*lw*(1-PB.aim)-pl.pitch*.8*PB.aim-.14*shot;if(lb.foreR)lb.foreR.rotation.x=-.12*lw*Math.max(0,s)*(1-PB.aim);Feel.tp(o);// 손에 든 총 + 블록 섬광 (feel.js)
  cam.updateMatrixWorld();const h=cam.position.clone(),d=new V3();cam.getWorldDirection(d);
  const off=d.multiplyScalar(-2.9).add(new V3(Math.cos(pl.yaw)*.75,.5,-Math.sin(pl.yaw)*.75)),L=off.length();off.divideScalar(L);
  const hit=W.rayGrid(h,off,L+.3),q=new V3(),bl=p=>{for(const dy of [-.2,.3])for(const dx of [-.2,.2])for(const dz of [-.2,.2])if(W.solid(Math.floor((p.x+dx)/F)+W.OX,Math.floor((p.y+dy)/F),Math.floor((p.z+dz)/F)+W.OZ))return true;return false;};
  let d2=hit?Math.max(.3,Math.min(L,hit.t-.3)):L;while(d2>.4&&bl(q.copy(h).addScaledVector(off,d2)))d2-=.15;d2=HFX.tpDist(d2);cam.position.copy(h).addScaledVector(off,d2);r.visible=d2>.7;}// 거리: 벽엔 즉시, 풀릴 땐 스프링
function frame(now){requestAnimationFrame(frame);window.ENV&&ENV.tick(Math.min(.05,(now-last)/1000),now/1000);document.body.classList.toggle('inmenu',G.phase==='menu'||G.phase==='over');let dt=Math.min(.05,(now-last)/1000);last=now;fc++;ft+=dt;
  if(ft>.5){fpsNow=Math.round(fc/ft);const ri=R.info.render;$('perf').textContent=`${fpsNow} FPS · ${(ri.triangles/1000).toFixed(0)}k · ${ri.calls}`;fc=0;ft=0;if(W.qMode==='auto'&&G.phase!=='menu'){if(fpsNow<40){if((lowT+=.5)>=2&&W.qLv<3){W.qLv=W.qLv+1;lowT=0;}}else lowT=0;}}
  tickUI(dt);if(G.phase==='menu'||G.phase==='over'){menuCam(dt);render(dt);return;}camFix=null;
  procLevels(dt);G.hsCool-=dt;let sdt=dt;if(G.hitstop>0){G.hitstop-=dt;sdt=0;}
  {const co=window.COOP&&COOP.on;if((!G.pause||co)&&sdt>0)update(sdt*(co?1:G.ts));if(co)COOP.tick(dt);}
  W.flush(TOUCH?5:8);navT-=dt;if(W.navDirty&&navT<=0){navT=.25;W.rebuildNav();}if(W.supDirty){W.supDirty=false;const f=W.recomputeSupport();if(f.length){W.collapse(f);}}// 무너짐 흔들림은 hitfx.js (8m 안 구조물 파괴 0.12)
  hud(dt);render(sdt*(G.pause?0:1));}
function tickUI(dt){if(toastT>0&&(toastT-=dt)<=0){const el=$('toast');el.style.opacity=0;el.animate([{opacity:1},{opacity:0}],{duration:120,easing:EACC});}if(coreHitT>0)coreHitT-=dt;
  if(hurtT>0){hurtT-=dt;const e=.51-hurtT,q=clamp((e-.06)/.45,0,1);$('hurt').style.opacity=Math.max(0,hurtA*(e<.06?e/.06:(1-q)*(1-q)));}hpSeen=pl.hp;
  HFX.tick(dt);}
/* 메뉴 궤도: 반경·높이·시선이 서로 안 맞는 주기(23·17·29·13초)로 숨쉬어 반복이 안 보임 (퀘이크 idle 주기 · Q3 표류) */
let mcT=0;function menuCam(dt){mcT+=dt;const a=mcT*.07,P=2*Math.PI,r=24+1.6*Math.sin(mcT*P/23),h=9+1.1*Math.sin(mcT*P/17+1);camFix={p:new V3(Math.sin(a)*r,h,Math.cos(a)*r),t:new V3(.6*Math.sin(mcT*P/29),1.2+.35*Math.sin(mcT*P/13),0)};W.updDebris(dt);for(const e of EN)if(!e.dead)GM.thinkE(e,dt);W.flush(6);}
/* ---------- 시작 ---------- */
window.onerror=(m,u,l,c)=>{console.log('ERR '+m+' @'+(u||'').split('/').pop()+':'+l+':'+c);};
W.fxMul=G.opts.fx;
function boot(){GM.starterFort();const ms=window.FORT?FORT.last.bake:W.bakeAll();console.log('R bake '+ms+'ms');W.rebuildNav();GM.equip;menu();requestAnimationFrame(frame);}
return {randPart,waveGrade,giveMythic,boot,toast,banner,num,hitMark,flashHurt,dirHurt,coreHit,phase,refreshSlots,refreshBuild,bossBar,queueLevel,chest,save,restore,menu,gameOver,useUlt,showCards,pick3,applyCard,update,render,
 get camFix(){return camFix;},set camFix(v){camFix=v;},get lastTier(){return lastTier;},openPan,saveMeta,benchHooks,toggleBench,setStarted:v=>{started=v;},cardPool,giveLegItem,codexPay,get ULT(){return ULT;}};})();
