/* 시스템: 입력 · HUD · 카드/레벨업 · 진화 · 상자 · 궁극기 6종 · 메타(잉크·해금·도감·보관함) · 저장 · 메인 루프 · 시험 */
window.UI=(function(){'use strict';
const D=window.D,{V3,clamp,lerp,rnd,TOUCH,HS,R,S,cam,VS_,vmCam,CS,F}=W,{G,pl,EN,BUILD,SND}=GM;
const $=id=>document.getElementById(id);const LS=(()=>{const mem={};try{const k='__t';localStorage.setItem(k,'1');localStorage.removeItem(k);return localStorage;}catch(e){return {getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}};}})();if(TOUCH)document.body.classList.add('touch');
/* ---------- 메타 (기기 저장) ---------- */
function loadMeta(){let m=null;try{m=JSON.parse(LS.getItem('bf_meta')||'null');}catch(e){}m=m||{};m.ink=m.ink||0;m.u=m.u||{};m.vault=Array.isArray(m.vault)?m.vault:[];m.recs=m.recs||{};m.tips=m.tips||{};m.codex=m.codex||{};for(const k of ['en','bp','card','evo','mat','set'])m.codex[k]=m.codex[k]||{};m.paid=m.paid||{};m.custom=m.custom||[];m.best=m.best||0;m.runs=m.runs||0;return m;}
function saveMeta(){try{LS.setItem('bf_meta',JSON.stringify(G.meta));}catch(e){}}
G.meta=loadMeta();
/* ---------- 작은 UI 도구 ---------- */
let toastT=0;function toast(t){const el=$('toast');el.textContent=t;el.style.opacity=1;toastT=2.2;}
let banT=0;function banner(t,c){const el=$('banner');el.textContent=t;el.style.color=c||'#fff';el.classList.remove('go');void el.offsetWidth;el.classList.add('go');}
const NUMS=[];function num(p,t,cls){const v=p.clone().project(cam);if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return;if(NUMS.length>40){NUMS.shift().el.remove();}const d=document.createElement('div');d.textContent=t;d.className=cls||'';
  d.style.left=(v.x+1)/2*innerWidth+'px';d.style.top=(1-v.y)/2*innerHeight+'px';$('dn').appendChild(d);NUMS.push({el:d,t:0});}
let hmT=0;const hitMark=k=>{const h=$('hm');h.setAttribute('class','ov'+(k?' '+k:''));h.style.opacity=1;hmT=k==='kill'?.22:.1;};
let hurtT=0;const flashHurt=()=>{hurtT=.35;SND.hurt();window.FACE&&FACE.hurt();};
function dirHurt(src){const a=Math.atan2(src.x-pl.p.x,src.z-pl.p.z)-pl.yaw+Math.PI,el=$('hdir');el.style.transform=`translate(-50%,-50%) rotate(${-a}rad)`;el.style.opacity=1;setTimeout(()=>el.style.opacity=0,500);window.FACE&&FACE.look(a);}
let coreHitT=0;const coreHit=()=>{coreHitT=.3;};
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
let hudAcc=0,lastTier=1;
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
  $('ultF').style.height=G.ultG*100+'%';{const st=w&&w.set;$('ult').classList.toggle('ready',G.ultG>=1&&!!st);$('ult').classList.toggle('noset',!st);if(TOUCH){const bu=$('bUlt');bu.style.setProperty('--u',G.ultG.toFixed(3));bu.classList.toggle('ready',G.ultG>=1&&!!st);bu.classList.toggle('noset',!st);}$('ultN').textContent=st?D.ULTS.find(u=>u.id===st.ult).n.split(' · ')[0]+' '+Math.round(w.setPow*100)+'%':'세트 무기 필요';}
  {const on=!!(w&&w.cap)&&(w.heat>0||w.over>0);$('htB').style.display=on?'':'none';if(on){const h=w.heat/w.cap;$('htF').style.width=h*100+'%';$('htF').style.background=w.over>0?'#d0402e':h>=.7?'#d8702a':'#b8945a';$('htT').textContent=w.over>0?'과열':'열 '+Math.round(h*100)+'%';}}
  if(w){const el=$('am'+G.cur);if(el)el.textContent=w.kind==='gun'?(pl.reload>0?'장전…':`${w.ammo}/${w.base.mag}`):(w.am&&w.am.elem?GM.ELEMS.find(e=>e.id===w.am.elem).n:'마나');}
  $('inv').innerHTML=['wood','stone','iron','copper','steel','titan','tung','du','oak','starw','wtree','mana','rune','star','alloy','lava','mirror','seed','bomb'].filter(m=>G.inv[m]||D.MAT[m].basic).map(m=>`<span title="${D.MAT[m].n}">${MATICON(m)}${G.inv[m]||0}</span>`).join('');
  const fl=GM.floorOf(pl.p.y);$('floor').textContent=D.FLOORS[fl].n;$('floor').title=D.FLOORS[fl].eff;$('floor').className='f'+fl;
  $('lean').textContent=`성향 현대 ${GM.leanCount('gun')} · 마법 ${GM.leanCount('magic')}`;
  if(BUILD.on)$('bWhy').textContent=BUILD.tool==='remove'?'철거: 클릭하면 칸을 뜯어요 (재료 50% 돌려받음)':BUILD.why||(BUILD.ok?'클릭(설치) · R 회전 · E 수리':'');
  if(GM.heroTier()!==lastTier){lastTier=GM.heroTier();GM.handG.children.forEach(a=>a.material.color&&a.material.color.setHex([0,0x353a46,0x43482f,0x30333a,0x424c5a,0x202438][lastTier]));banner('주인공 '+lastTier+'단계 — '+['','후드티','조끼·모자','전술 장비','도면 외골격','도면 기사'][lastTier],D.GC[lastTier]);}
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
function procLevels(dt){if(G.pause||lvQ<=0)return;if(slowT<=0&&!G.levelSlow){G.levelSlow=1;slowT=.4;return;}
  if(slowT>0){slowT-=dt/Math.max(.01,G.ts);G.ts=.25;if(slowT>0)return;}G.ts=1;G.levelSlow=0;lvQ--;window.FX&&FX.levelUp();
  showCards(pick3(),'레벨 업! Lv '+G.lv,applyCard,true);}
/* ---------- 상자 (엘리트·보스): 룰렛 1.5초 → 카드 강화 1/3/5장 ---------- */
function chest(t){G.pause++;const el=$('chest');el.style.display='flex';const r=Math.random(),n=t>=5?5:r<.7?1:r<.95?3:5,box=$('chRoll');let k=0;const opts=[1,3,5];
  $('chTitle').textContent=t>=5?'보스 상자':t>=4?'전설 상자':'정예 상자';const iv=setInterval(()=>{box.textContent='카드 강화 ×'+opts[k++%3];},90);
  setTimeout(()=>{clearInterval(iv);box.textContent='카드 강화 ×'+n;const got=[];for(let i=0;i<n;i++){const own=Object.keys(G.cards).filter(id=>G.cards[id]<D.CARDS.find(c=>c.id===id).max);const pool=own.length?own:D.CARDS.filter(c=>c.r===0).map(c=>c.id);
      const id=pool[Math.floor(Math.random()*pool.length)],c=D.CARDS.find(x=>x.id===id);applyCard({c,kind:'card'});got.push(c.n);}
    let extra='';{const id=randPart(),g=waveGrade(),stg=Math.random()<.3?'done':'part';G.bpItems.push({id,g,stage:stg});extra+=`<br>${D.GRADE[g].n} ${D.PI[id].n} ${stg==='done'?'완성':'미완'} 도면`;}
    if(t>=4){if(t>=5||Math.random()<.5){const n=giveMythic();if(n)extra+='<br>신화 미완 도면: '+n;}else{giveLegItem();extra+='<br>전설 미완 도면 1';}}if(t>=5){const id=randPart();G.bpItems.push({id,g:3,stage:'done'});extra+='<br>영웅 완성 도면: '+D.PI[id].n;}
    $('chGot').innerHTML=got.join(' · ')+extra;$('chOk').style.display='';window.FX&&FX.chest($('chGot'),$('chRoll'),n);},1500);
  $('chGot').innerHTML='';$('chOk').style.display='none';$('chOk').onclick=()=>{el.style.display='none';G.pause--;};}
/* ---------- 궁극기 6종 (기획서 8장) ---------- */
let ULT=null;const vig=$('vig'),fl=$('flash');
function ultFlash(col){fl.style.background=col||'#fff';fl.style.opacity=.85;setTimeout(()=>fl.style.opacity=0,60);}
function useUlt(force){const w=G.weapons[G.cur],st=w&&w.set,id=force||(st&&st.ult);if(!id||(!force&&G.ultG<1)||ULT||G.phase!=='raid'){if(!st&&!force&&G.phase==='raid')toast('세트 무기여야 궁극기 (작업대 → 무기 조립)');return;}G.ultG=0;const u=D.ULTS.find(x=>x.id===id);ULT={u,pow:force?1:w.setPow,t:0,fired:{},marks:[],data:{}};vig.style.boxShadow=`inset 0 0 160px 40px ${u.col}`;vig.style.opacity=1;banner(u.n,u.col);GM.doShake(.1,.3);}
const R2=a=>rnd(a[0],a[1])*(ULT?ULT.pow:1),inRange=(p,r)=>EN.filter(e=>!e.dead&&e.st!=='tunnel'&&e.p.distanceTo(p)<r);
function updUlt(dt){if(!ULT)return;const U=ULT,u=U.u;U.t+=dt;const t=U.t,once=k=>U.fired[k]?false:(U.fired[k]=1,true),C=GM.ECOL;
  const {o,d}=GM.aimRay(0),P=pl.p.clone();
  if(u.id==='frost'){if(t<.45&&Math.random()<.8)W.debris(GM.muzzleWorld().add(new V3(rnd(-1,1),rnd(-1,1),rnd(-1,1))),new V3(0,0,0),.06,[.8,.95,1],.3,0);
    if(t>.45&&t<.9){const r=(t-.45)/.45*14;for(let k=0;k<10;k++){const a=Math.random()*6.283;W.debris(P.clone().add(new V3(Math.cos(a)*r,.05,Math.sin(a)*r)),new V3(0,rnd(.2,1),0),.12,[.75,.92,1],1.2,0);}}
    if(t>=.9&&once('freeze')){U.data.list=inRange(P,14);for(const e of U.data.list){e.frozen=1.2;GM.burst(e.p.clone().setY(1),C.ice,14,2,.14,1.1,0);}GM.doShake(.15,.2);}
    if(t>=1.9&&once('shatter')){ultFlash('#d8f4ff');for(const e of U.data.list||[]){GM.burst(e.p.clone().setY(1),C.ice,30,6,.12,1,10);GM.dmgEnemy(e,R2(u.dmg),{type:'ice'});}GM.doShake(.3,.3);end();}}
  else if(u.id==='meteor'){if(once('aim')){const wh=W.rayGrid(o,d,40);U.data.at=(wh?o.clone().addScaledVector(d,wh.t):o.clone().addScaledVector(d,25)).setY(0);U.data.ring=W.glow(U.data.at.clone().setY(.2),'#ff5020',.1);}
    const at=U.data.at;if(t<.5)U.data.ring.scale.setScalar(t/.5*12);
    if(t>=.5&&t<.95){if(!U.data.m){U.data.m=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.6),new THREE.MeshBasicMaterial({color:0xff7a30}));S.add(U.data.m);U.data.g=W.glow(at,'#ffb060',5);}const k=(t-.5)/.45;U.data.m.position.copy(at).add(new V3(-8*(1-k),40*(1-k),-6*(1-k)));U.data.m.rotation.x+=dt*6;U.data.g.position.copy(U.data.m.position);
      W.debris(U.data.m.position,new V3(rnd(-1,1),rnd(1,3),rnd(-1,1)),.2,[1,.6,.2],.6,-1);}
    if(t>=.95&&once('hit')){GM.hitstop(90);S.remove(U.data.m);S.remove(U.data.g);S.remove(U.data.ring);ultFlash('#ffe0b0');GM.burst(at.clone().setY(.5),C.fire,90,14,.25,1.6,8);GM.doShake(.5,.4);
      for(const e of inRange(at,6)){const k=e.p.clone().sub(at).setY(0).normalize().multiplyScalar(10);GM.dmgEnemy(e,R2(u.dmg)*(1-.4*e.p.distanceTo(at)/6),{type:'fire',kb:k});e.burn=4;e.burnD=40;}
      const sc=new THREE.Mesh(new THREE.CircleGeometry(4,24),new THREE.MeshBasicMaterial({color:0x140c08,transparent:true,opacity:.7,depthWrite:false}));sc.rotation.x=-Math.PI/2;sc.position.copy(at).setY(.02);S.add(sc);setTimeout(()=>S.remove(sc),10000);end();}}
  else if(u.id==='thunder'){if(once('cloud')){U.data.list=inRange(P,30).sort((a,b)=>a.p.distanceTo(P)-b.p.distanceTo(P)).slice(0,24);U.data.i=0;U.data.cl=[];for(let k=0;k<14;k++){const c=W.glow(P.clone().add(new V3(rnd(-14,14),14,rnd(-14,14))),'#1a1428',rnd(6,10));c.material.blending=THREE.NormalBlending;c.material.opacity=.8;U.data.cl.push(c);}}
    if(t>=.5){const want=Math.floor((t-.5)/.09);while(U.data.i<=want&&U.data.i<U.data.list.length){const e=U.data.list[U.data.i++];if(e.dead)continue;const top=e.p.clone().setY(16);GM.bolt(top,e.p.clone().setY(e.y+1),'#d8b8ff',8);ultFlash('rgba(200,150,255,.5)');GM.dmgEnemy(e,R2(u.dmg)*(GM.floorOf(pl.p.y)===2?1.2:1),{type:'light'});GM.SND.zap();}}
    if(t>=1.15&&once('big')){const alive=inRange(P,30);if(alive.length){const c=alive[0];GM.bolt(c.p.clone().setY(18),c.p.clone().setY(1),'#ffffff',10);GM.beam(c.p.clone().setY(18),c.p.clone().setY(0),'#c890ff',.5,.25);ultFlash('#e8d0ff');GM.doShake(.35,.3);
        GM.dmgEnemy(c,rnd(3000,4000),{type:'light'});for(let k=1;k<Math.min(10,alive.length);k++){GM.bolt(alive[k-1].p.clone().setY(1.2),alive[k].p.clone().setY(1.2),'#c890ff',5);GM.dmgEnemy(alive[k],rnd(600,900),{type:'light',chained:1});}}}
    if(t>1.6){for(const c of U.data.cl)S.remove(c);end();}}
  else if(u.id==='gatling'){GM.vk.vrx+=dt*8;if(t>.35&&t<1.9){U.data.acc=(U.data.acc||0)+dt;const tg=inRange(P,40).sort((a,b)=>a.p.distanceTo(P)-b.p.distanceTo(P));while(U.data.acc>1/60){U.data.acc-=1/60;U.data.n=(U.data.n||0)+1;const e=tg[Math.floor(U.data.n/5)%Math.max(1,tg.length)];if(!e)break;
      const mz=GM.muzzleWorld(),hp=e.p.clone().setY(e.y+1+rnd(-.3,.3));GM.beam(mz,hp,'#40f0d0',.04,.04);GM.dmgEnemy(e,R2(u.dmg),{type:'magic',dir:hp.clone().sub(mz).normalize()});if(U.data.n%3===0)GM.SND.shot();GM.vk.vz+=.4;}}
    if(t>1.9&&once('heat')){GM.burst(GM.muzzleWorld(),['#ffffff','#d0d8e0','#a0a8b0'],30,1.5,.1,1.4,-1);}if(t>2.4)end();}
  else if(u.id==='swarm'){if(once('mark')){U.data.list=inRange(P,40*(GM.floorOf(pl.p.y)===2?1.3:1)).sort((a,b)=>a.p.distanceTo(P)-b.p.distanceTo(P)).slice(0,14);U.data.mk=U.data.list.map(e=>{const s=W.glow(e.p.clone().setY(2.3),'#ff4040',.5);return s;});}
    U.data.mk.forEach((s,k)=>{const e=U.data.list[k];if(e)s.position.copy(e.p).setY(e.y+2.3);s.scale.setScalar(.5+Math.sin(t*20)*.1);});
    if(t>=.6&&once('launch')){for(const s of U.data.mk)S.remove(s);const L=U.data.list;for(let k=0;k<14&&L.length;k++){const e=L[k%L.length],p0=pl.p.clone().setY(pl.p.y+2.2);
      const v=new V3(rnd(-6,6),rnd(8,12),rnd(-6,6));GM.spawnProj({p:p0,v,kind:'missile',owner:'pl',dmg:R2(u.dmg),expl:2.4,life:4,r:.2,missile:e,kb:2,pl:true});}GM.SND.boom();end();}}
  else if(u.id==='railcannon'){const mz=GM.muzzleWorld();if(t<.9){const st=Math.floor(t/.225);if(!U.fired['c'+st]){U.fired['c'+st]=1;GM.flashAt(mz,'#40f0d0',.4+st*.3,.2);GM.SND.zap();}if(Math.random()<.7)W.debris(mz.clone().add(new V3(rnd(-.5,.5),rnd(-.5,.5),rnd(-.5,.5))),new V3(0,0,0),.04,[.5,1,.9],.25,0);}
    if(t>=.9&&once('fire')){GM.hitstop(100);ultFlash('#c0fff4');const a=o.clone(),b=o.clone().addScaledVector(d,60);GM.beam(mz,b,'#40f0d0',.65,.4);GM.beam(mz,b,'#ffffff',.25,.4);GM.doShake(.45,.4);GM.vk.vz+=8;GM.vk.vrx+=14;
      for(const e of EN){if(e.dead||e.st==='tunnel')continue;const c=e.p.clone().setY(e.y+.9),tt=c.clone().sub(a).dot(d);if(tt<0||tt>60)continue;const dist=c.distanceTo(a.clone().addScaledVector(d,tt));
        if(dist<.65)GM.dmgEnemy(e,R2(u.dmg),{type:'magic',dir:d});else if(dist<3)GM.dmgEnemy(e,rnd(400,700),{type:'magic',dir:d,kb:c.clone().sub(a.clone().addScaledVector(d,tt)).setY(0).normalize().multiplyScalar(6)});}end();}}
  function end(){ULT=null;vig.style.opacity=0;}}
/* ---------- 입력 ---------- */
const cv=$('c');let started=false;
let lockFail=0;const lockErr=()=>{if(++lockFail>=3)GM.freeLook=true;else toast('화면을 한 번 더 클릭하면 마우스가 잡혀요');};/* 잠금 실패 1~2번은 다시 시도 (Esc 직후 1초는 크롬이 거부) */function lock(){if(HS.includes('shot')||TOUCH||GM.freeLook)return;if(!cv.requestPointerLock){GM.freeLook=true;return;}try{const r=cv.requestPointerLock({unadjustedMovement:true});if(r&&r.catch)r.catch(e=>{if(e&&e.name==='NotSupportedError'){try{const r2=cv.requestPointerLock();if(r2&&r2.catch)r2.catch(lockErr);}catch(e2){lockErr();}}else lockErr();});}catch(e){lockErr();}}document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===cv)lockFail=0;});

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
function openPan(id){document.querySelectorAll('.pan').forEach(p=>p.classList.remove('open'));if(id)$(id).classList.add('open');document.exitPointerLock&&document.exitPointerLock();}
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
function optPanel(){const o=G.opts;$('oBody').innerHTML=`<label><input type="checkbox" id="oShake" ${o.shake?'checked':''}> 화면 흔들림</label><label><input type="checkbox" id="oNums" ${o.nums?'checked':''}> 피해 숫자</label>
  <label>이펙트 강도 <select id="oFx"><option value="1">100%</option><option value=".5">50%</option><option value="0">0%</option></select></label>
  <label>화질 <select id="oQ"><option value="auto">자동</option>${W.QS.map((q,i)=>`<option value="${i}">${q[0]}</option>`).join('')}</select></label>
  <label>감도 <input type="range" id="oSens" min=".4" max="2" step=".1" value="${o.sens||1}"></label>${TOUCH?`<label><input type="checkbox" id="oAuto" ${o.autofire?'checked':''}> 자동 사격 (조준선에 적이 있으면)</label>`:''}`;
  $('oFx').value=String(o.fx);$('oQ').value=W.qMode==='auto'?'auto':String(W.qLv);
  $('oShake').onchange=e=>o.shake=e.target.checked?1:0;$('oNums').onchange=e=>o.nums=e.target.checked?1:0;$('oFx').onchange=e=>{o.fx=+e.target.value;W.fxMul=o.fx;};$('oSens').oninput=e=>o.sens=+e.target.value;
  $('oQ').onchange=e=>{if(e.target.value==='auto'){W.qMode='auto';}else{W.qMode='man';W.qLv=+e.target.value;}};if($('oAuto'))$('oAuto').onchange=e=>o.autofire=e.target.checked?1:0;}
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
  if(!cli&&G.core.hp<=0&&G.phase!=='over'){gameOver(false);return;}
  // 성 안 / 성 밖 (성벽 위는 성 안으로 침)
  {const ins=window.FORT&&FORT.inside?FORT.inside(pl.p.x,pl.p.z,.3):null,o=pl.p.y<1.5&&(ins===null?Math.hypot(pl.p.x,pl.p.z)>14:!ins);
    if(o!==pl.out){pl.out=o;document.body.classList.toggle('outside',o);if(G.phase==='raid'||G.phase==='build')toast(o?'성 밖 — 근접 적이 보면 돌격해요 (최대 3마리)':'성 안 — 성벽 뒤에선 피해 절반을 성벽이 받아요');}}
  // 플레이어
  const bo=Bench.isOpen(),f=[-Math.sin(pl.yaw),-Math.cos(pl.yaw)],r=[Math.cos(pl.yaw),-Math.sin(pl.yaw)],K=GM.keys;
  let ix=bo?0:clamp((K.KeyD?1:0)-(K.KeyA?1:0)+stick.x,-1,1),iz=bo?0:clamp((K.KeyW?1:0)-(K.KeyS?1:0)-stick.y,-1,1);if(pl.down>0){ix=iz=0;}
  const wc=!!K.KeyC&&!bo&&pl.down<=0,stuck=!wc&&pl.crouch>0&&GM.hitP(pl.p,1.62);pl.crouch=wc||stuck?Math.min(1,pl.crouch+dt*8):Math.max(0,pl.crouch-dt*6);pl.hgt=1.62-.62*pl.crouch;pl.eye=1.55-.6*pl.crouch;
  const ads=(GM.mR||GM.adsT)&&!BUILD.on&&!pl.tp,run=(K.ShiftLeft||(stick.id!=null&&-stick.y>.92))&&iz>0&&pl.ads<.3&&pl.crouch<.3,cw=G.weapons[G.cur]||{base:{}},cpx=cw.px||{},spd=(1-.45*pl.crouch)*(pl.ads>.5&&!cw.base.adsFree?2.2*(cpx.adsMove||1):run?5.8:3.8)*(1-(cw.base.slowMove||0))*(cpx.castSlow&&G.time-(cw.lastCast||-9)<.35?1-cpx.castSlow:1)*(stick.id!=null?Math.min(1,Math.hypot(ix,iz)):1);
  let wx=f[0]*iz+r[0]*ix,wz=f[1]*iz+r[1]*ix;const Ln=Math.hypot(wx,wz);if(Ln){wx=wx/Ln*spd;wz=wz/Ln*spd;}const k=pl.gr?12:2.5;pl.vel.x+=(wx-pl.vel.x)*Math.min(1,k*dt);pl.vel.z+=(wz-pl.vel.z)*Math.min(1,k*dt);
  if((K.Space||GM.jumpQ)&&pl.gr&&!bo)pl.vy=5.2;GM.jumpQ=false;pl.vy-=16*dt;GM.moveP(pl.vel.x*dt,pl.vy*dt,pl.vel.z*dt);{const nd=GM.doorNear();if(nd&&!doorWas)toast((GM.DOOR.open?'문 닫기':'문 열기')+(TOUCH?' — 오른쪽 빛나는 버튼':' — E'));doorWas=nd;}{const nn=GM.nestNear();if(nn&&nn!==nestWas&&!GM.chan)toast(G.phase==='raid'?GM.NT[nn.k].n+' — '+(TOUCH?'빛나는 버튼':'E')+'로 열기 ('+GM.NT[nn.k].need+'초, 경비 주의)':GM.NT[nn.k].n+' — 레이드 중에만 열 수 있어요 (지금은 경비도 무적)');nestWas=nn;if(GM.chan&&!TOUCH)toast('상자 여는 중 '+Math.floor(GM.chan.t/GM.chan.need*100)+'%');}
  if(GM.freeLook&&inGame()&&!TOUCH){const ee=GM.mx/innerWidth;if(ee<.05)pl.yaw+=dt*1.6;else if(ee>.95)pl.yaw-=dt*1.6;}
  pl.bob+=pl.gr?Math.hypot(pl.vel.x,pl.vel.z)*dt*1.8:0;pl.bloom=Math.max(0,pl.bloom-dt*(GM.mL?.04:.12));pl.ads=ads&&!run?Math.min(1,pl.ads+dt*7):Math.max(0,pl.ads-dt*8);
  pl.hurtT+=dt;if(pl.hurtT>7&&pl.down<=0)pl.hp=Math.min(pl.max,pl.hp+Math.min(12,2+(pl.hurtT-7)*3)*dt);pl.mana=Math.min(pl.manaMax,pl.mana+22*dt);
  if(pl.down>0){pl.down-=dt;if(pl.down<=0){pl.hp=pl.max;{const s=window.FORT?FORT.spawn():[0,0,2.6];pl.p.set(s[0],s[1],s[2]);}pl.vy=0;}}
  const w=G.weapons[G.cur];if(pl.reload>0){pl.reload-=dt;if(pl.reload<=0&&w&&w.kind==='gun')w.ammo=w.base.mag;}GM.tickWeapon(dt);
  let trig=GM.mL&&inGame()&&!run&&pl.down<=0&&!BUILD.on;GM.autoT=null;
  if(pl.tp&&w&&!BUILD.on&&pl.down<=0&&!bo){const o=new V3(pl.p.x,pl.p.y+pl.eye,pl.p.z);let bd=36;for(const e of EN){if(e.dead)continue;const c=e.p.clone().setY(e.y+1),v=c.clone().sub(o),ds=v.length();if(ds>=bd)continue;v.divideScalar(ds);if(v.x*f[0]+v.z*f[1]<.5)continue;const wh=W.rayGrid(o,v,ds);if(wh&&wh.t<ds-.6)continue;bd=ds;GM.autoT=c;}if(GM.autoT)trig=true;}
  if(TOUCH&&G.opts.autofire&&!BUILD.on&&pl.down<=0&&G.phase==='raid'){const {o,d}=GM.aimRay(0);for(const e of EN){if(e.dead)continue;const c=e.p.clone().setY(e.y+1),t=c.clone().sub(o).dot(d);if(t>0&&t<40&&c.distanceTo(o.clone().addScaledVector(d,t))<.6){trig=true;break;}}}
  if(w&&w.id==='rotary'){pl.spin=trig?Math.min(1,pl.spin+dt/w.base.spin):Math.max(0,pl.spin-dt);if(GM.VM)for(const s of GM.VM.spins)s.spd=3.2+pl.spin*30;}
  pl.cd-=dt;if(trig&&pl.cd<=0&&(!w||w.id!=='rotary'||pl.spin>=1))GM.fire();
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
function render(dt){R.info.reset();const sh=GM.shake;let ox=0,oy=0;if(sh.t>0){sh.t-=dt;ox=rnd(-1,1)*sh.a*.15;oy=rnd(-1,1)*sh.a*.15;if(sh.t<=0)sh.a=0;}
  cam.position.set(pl.p.x+ox,pl.p.y+pl.eye+oy+(pl.down>0?-1.1:0),pl.p.z);cam.position.y+=Math.sin(pl.bob*2)*.025*Math.min(1,Math.hypot(pl.vel.x,pl.vel.z)/4);cam.rotation.set(pl.pitch,pl.yaw,pl.down>0?.5:0);Feel.cam(cam);tpCam();
  if(camFix){cam.position.copy(camFix.p);cam.lookAt(camFix.t);}
  const w=G.weapons[G.cur],scope=w&&w.base.scope;const fov=lerp(72,scope?36:50,pl.ads);if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*Math.min(1,dt*14);cam.updateProjectionMatrix();}
  Feel.apply(dt);GM.vmG.visible=!camFix&&pl.down<=0&&!BUILD.on&&!pl.tp;
  if(GM.VM)VX.tick(GM.VM,G.time);GM.sparkle.forEach(s=>{const u=(G.time*.6+s.userData.ph)%1;s.position.set(rnd(-.02,.02),-.05+u*.15,-.1-u*.3);s.material.opacity=Math.sin(u*Math.PI);});
  if(GM.flT>0){GM.flT-=dt;GM.flash.visible=GM.flT>0&&!pl.tp;Feel.flashPos(GM.flash.position);}
  R.autoClear=true;R.render(S,cam);R.autoClear=false;R.clearDepth();R.render(VS_,vmCam);R.autoClear=true;
  $('xh').style.opacity=pl.ads>.6||(!GM.vmG.visible&&!pl.tp)?0:1;$('xh').classList.toggle('build',BUILD.on);}
let camFix=null,doorWas=false,nestWas=null,PB=null;
// 3인칭: 어깨 너머 카메라(벽에 막히면 당김) + 내 몸(무기 등급 따라 1→5 성장)
function tpCam(){const t=GM.heroTier();
  if(pl.tp&&(!PB||PB.t!==t)){if(PB)VX.free(PB.o);PB={o:VX.char('hero',t),t};S.add(PB.o.root);}
  if(PB)PB.o.root.visible=pl.tp&&pl.down<=0;if(!pl.tp||camFix)return;
  const r=PB.o.root,lb=PB.o.limbs||{},sp=Math.min(1,Math.hypot(pl.vel.x,pl.vel.z)/3.8),ph=pl.bob*1.6,a=Math.sin(ph)*.6*sp,kc=Math.cos(ph),cr=pl.crouch;
  r.position.copy(pl.p);r.position.y-=.34*cr;const at=GM.autoT;r.rotation.y=at?Math.atan2(at.x-pl.p.x,at.z-pl.p.z):pl.yaw+Math.PI-.4;// 평소엔 살짝 오른쪽으로 틀어 총이 보이게, 쏠 땐 목표 정면
  if(lb.legL)lb.legL.rotation.x=a-1.1*cr;if(lb.legR)lb.legR.rotation.x=-a-1.1*cr;if(lb.shinL)lb.shinL.rotation.x=(.08+Math.max(0,-kc)*1.1)*sp+1.9*cr;if(lb.shinR)lb.shinR.rotation.x=(.08+Math.max(0,kc)*1.1)*sp+1.9*cr;// 앉으면 무릎 굽힘
  cam.updateMatrixWorld();const h=cam.position.clone(),d=new V3();cam.getWorldDirection(d);
  const off=d.multiplyScalar(-2.9).add(new V3(Math.cos(pl.yaw)*.75,.5,-Math.sin(pl.yaw)*.75)),L=off.length();off.divideScalar(L);
  const hit=W.rayGrid(h,off,L+.3),q=new V3(),bl=p=>{for(const dy of [-.2,.3])for(const dx of [-.2,.2])for(const dz of [-.2,.2])if(W.solid(Math.floor((p.x+dx)/F)+W.OX,Math.floor((p.y+dy)/F),Math.floor((p.z+dz)/F)+W.OZ))return true;return false;};
  let d2=hit?Math.max(.3,Math.min(L,hit.t-.3)):L;while(d2>.4&&bl(q.copy(h).addScaledVector(off,d2)))d2-=.15;cam.position.copy(h).addScaledVector(off,d2);r.visible=d2>.7;}
function frame(now){requestAnimationFrame(frame);window.ENV&&ENV.tick(Math.min(.05,(now-last)/1000),now/1000);document.body.classList.toggle('inmenu',G.phase==='menu'||G.phase==='over');let dt=Math.min(.05,(now-last)/1000);last=now;fc++;ft+=dt;
  if(ft>.5){fpsNow=Math.round(fc/ft);const ri=R.info.render;$('perf').textContent=`${fpsNow} FPS · ${(ri.triangles/1000).toFixed(0)}k · ${ri.calls}`;fc=0;ft=0;if(W.qMode==='auto'&&G.phase!=='menu'){if(fpsNow<40){if((lowT+=.5)>=2&&W.qLv<3){W.qLv=W.qLv+1;lowT=0;}}else lowT=0;}}
  tickUI(dt);if(G.phase==='menu'||G.phase==='over'){menuCam(dt);render(dt);return;}camFix=null;
  procLevels(dt);G.hsCool-=dt;let sdt=dt;if(G.hitstop>0){G.hitstop-=dt;sdt=0;}
  {const co=window.COOP&&COOP.on;if((!G.pause||co)&&sdt>0)update(sdt*(co?1:G.ts));if(co)COOP.tick(dt);}
  W.flush(TOUCH?5:8);navT-=dt;if(W.navDirty&&navT<=0){navT=.25;W.rebuildNav();}if(W.supDirty){W.supDirty=false;const f=W.recomputeSupport();if(f.length){W.collapse(f);GM.doShake(.15,.3);}}
  hud(dt);render(sdt*(G.pause?0:1));}
function tickUI(dt){if(toastT>0&&(toastT-=dt)<=0)$('toast').style.opacity=0;if(hmT>0&&(hmT-=dt)<=0)$('hm').style.opacity=0;if(coreHitT>0)coreHitT-=dt;
  if(hurtT>0){hurtT-=dt;$('hurt').style.opacity=Math.max(0,hurtT/.35)*.6;}
  for(let i=NUMS.length;i--;){const n=NUMS[i];n.t+=dt;n.el.style.transform=`translate(-50%,${-50-n.t*60}%)`;n.el.style.opacity=1-n.t/.8;if(n.t>.8){n.el.remove();NUMS.splice(i,1);}}}
let mcT=0;function menuCam(dt){mcT+=dt*.08;camFix={p:new V3(Math.sin(mcT)*24,9,Math.cos(mcT)*24),t:new V3(0,1.2,0)};W.updDebris(dt);for(const e of EN)if(!e.dead)GM.thinkE(e,dt);W.flush(6);}
/* ---------- 시작 ---------- */
window.onerror=(m,u,l,c)=>{console.log('ERR '+m+' @'+(u||'').split('/').pop()+':'+l+':'+c);};
W.fxMul=G.opts.fx;
function boot(){GM.starterFort();const ms=window.FORT?FORT.last.bake:W.bakeAll();console.log('R bake '+ms+'ms');W.rebuildNav();GM.equip;menu();requestAnimationFrame(frame);}
return {randPart,waveGrade,giveMythic,boot,toast,banner,num,hitMark,flashHurt,dirHurt,coreHit,phase,refreshSlots,refreshBuild,bossBar,queueLevel,chest,save,restore,menu,gameOver,useUlt,showCards,pick3,applyCard,update,render,
 get camFix(){return camFix;},set camFix(v){camFix=v;},get lastTier(){return lastTier;},openPan,saveMeta,benchHooks,toggleBench,setStarted:v=>{started=v;},cardPool,giveLegItem,codexPay,get ULT(){return ULT;}};})();
