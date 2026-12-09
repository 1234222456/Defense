/* 작업대 v2 (기획서 v2 5~7·12장): 도면 = 파츠·건물. 조각 뽑기 → 끌어 놓기 → 합체·줄·콤보·피버 → 별·퍼즐 배율 → 제작.
   조립 탭: 무기 4칸 × (몸통·총열·탄창·조준점 / 자루·헤드·코어·정령). 분해 = 재료 절반. */
window.Bench=(function(){'use strict';
const D=window.D,M=D.MAT,$=id=>document.getElementById(id),R=()=>Math.random(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const root=$('bench');
const css=document.createElement('style');css.textContent=`
#bench{--k0:#140e18;--k1:#1e1524;--k2:#2a1e32;--k3:#3a2a44;--kg:#d8a84a;--kg2:#8a6424;--kt:#efe6d8;--km:#a898ac;--kb:#16305a;color:var(--kt)}
#bench .kw{display:grid;height:100%;grid-template-columns:214px minmax(0,1fr) 286px;grid-template-rows:auto minmax(0,1fr);background:var(--k0)}
#bench .kw.asm #kMid,#bench .kw.asm #kRight{display:none}#bench .kw:not(.asm) #kAsm{display:none}
#kTop{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:5px 12px;background:linear-gradient(#2e2036,#1e1524);border-bottom:2px solid var(--kg2);box-shadow:inset 0 -1px 0 #000}
#kTop h1{font-size:17px;margin:0;color:var(--kg);text-shadow:2px 2px 0 #000;letter-spacing:1px}
.ktab{background:var(--k1);color:var(--km);border:2px solid var(--k3);padding:4px 12px;font:inherit;font-size:13px;cursor:pointer}.ktab.on{color:#1a1006;background:var(--kg);border-color:#ffe2a0}
#kTimer{font-size:12px;color:#8fd8ff;background:#0e1a2a;padding:2px 8px;border:1px solid #2d5592}#kXp{font-size:12px;color:var(--kg)}#kClose{margin-left:auto}
.kb{background:linear-gradient(#3a2a44,#2a1e32);color:var(--kt);border:2px solid #4e3a5a;border-bottom-color:#160f1a;border-right-color:#160f1a;font:inherit;font-size:12.5px;padding:5px 10px;cursor:pointer;min-height:34px;touch-action:manipulation}
.kb:hover:not(:disabled){border-color:var(--kg)}.kb:disabled{opacity:.42;cursor:default}.kb.on{background:var(--kg);color:#1a1006;border-color:#ffe2a0}.kb.gold{background:linear-gradient(#f0c060,#b07a20);color:#1a1006;border-color:#ffe8a8}
#kLeft,#kRight{overflow:auto;padding:8px;background:var(--k1)}#kLeft{border-right:2px solid var(--k3)}#kRight{border-left:2px solid var(--k3)}
#bench h3{font-size:12.5px;margin:10px 0 5px;color:var(--kg);font-weight:400;display:flex;align-items:center;gap:6px}#bench h3:first-child{margin-top:0}#bench h3::before{content:'';width:6px;height:6px;background:var(--kg);transform:rotate(45deg)}
.kbp{display:block;width:100%;text-align:left;background:var(--k2);border:2px solid transparent;border-left:4px solid var(--gc);color:var(--kt);font:inherit;font-size:12px;padding:4px 6px;margin-bottom:3px;cursor:pointer}
.kbp.on{border-color:var(--kg);border-left-color:var(--gc);background:#3a2a44}.kbp b{font-weight:400}.kbp small{display:block;color:var(--km);font-size:10.5px}.kbp i{font-style:normal;color:#ffd23a;float:right;font-size:11px}
.kinv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px}
.kinv button{display:flex;align-items:center;gap:5px;padding:2px 5px;background:var(--k2);border:2px solid transparent;color:var(--kt);font:inherit;font-size:11.5px;cursor:pointer;min-height:26px}
.kinv button.on{border-color:var(--kg);background:#3a2a44}.kinv button:disabled{opacity:.35}.kinv canvas{width:18px;height:18px;image-rendering:pixelated;flex:none}.kinv b{margin-left:auto;font-weight:400}
#kMid{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:8px;min-width:0;min-height:0;position:relative;background:radial-gradient(ellipse at 50% 40%,#22182a,#120c16)}
#kHead{display:flex;align-items:center;gap:8px;font-size:13px;flex-wrap:wrap}#kHead .g{padding:1px 6px;color:#1a1006;font-size:11px}#kHead .rec{color:var(--km);font-size:11px;margin-left:auto}
#kMeter{display:flex;align-items:center;gap:8px;font-size:12px}#kMeter .bar{flex:1;height:10px;background:#0e0a12;border:1px solid #4e3a5a;position:relative;overflow:hidden}
#kMeter .bar i{position:absolute;left:0;top:0;bottom:0;background:var(--mc,#c8c8c8);box-shadow:inset 0 2px 0 rgba(255,255,255,.35)}#kMeter.blink .bar{animation:kbl .35s steps(2) infinite}@keyframes kbl{50%{border-color:#e05a48}}
#kMeter .cb{min-width:74px;color:var(--mc,#fff);text-shadow:1px 1px 0 #000}#kMeter .fv{color:#ffd23a;display:none}#kMeter.fever .fv{display:inline}
#kBoardWrap{position:relative;flex:1 1 auto;display:flex;align-items:center;justify-content:center;min-height:0}
#kBoardWrap.fever #kBoard{box-shadow:0 0 0 3px #ffd23a,0 0 24px #ffb020}#kBoardWrap.shake{animation:ksh .12s steps(2) 2}@keyframes ksh{50%{transform:translate(3px,-2px)}}
#kBoard{image-rendering:pixelated;touch-action:none;box-shadow:0 0 0 3px #0c1830,0 0 0 5px var(--kg2),6px 8px 0 5px #000}
.kbadge{position:absolute;pointer-events:none;background:#ffd23a;color:#1a1006;font-size:10px;padding:0 3px;border:1px solid #fff4c0;transform:translate(-50%,-50%);white-space:nowrap}
.kbadge.pop{animation:kpop .35s steps(4)}@keyframes kpop{0%{transform:translate(-50%,-50%) scale(2.2)}100%{transform:translate(-50%,-50%)}}
#kTag{position:absolute;pointer-events:none;font-size:13px;color:#fff;text-shadow:2px 2px 0 #000;white-space:nowrap;transform:translate(-50%,-120%);display:none}
.kfloat{position:absolute;pointer-events:none;font-size:15px;color:#ffd23a;text-shadow:2px 2px 0 #000;transition:transform .9s steps(9),opacity .9s steps(9);white-space:nowrap;z-index:3}
.kpraise{position:absolute;left:50%;top:18%;transform:translate(-50%,0);font-size:28px;pointer-events:none;text-shadow:3px 3px 0 #000;animation:kpr 1s steps(8) forwards;z-index:4;white-space:nowrap}
@keyframes kpr{0%{transform:translate(-50%,10px) scale(1.6);opacity:0}20%{transform:translate(-50%,0);opacity:1}80%{opacity:1}100%{transform:translate(-50%,-24px);opacity:0}}
#kTip{position:absolute;left:50%;top:6px;transform:translateX(-50%);background:#0e1a2a;border:2px solid #4aa3ff;padding:5px 10px;font-size:12px;max-width:90%;z-index:5;display:none}
#kCtl{display:flex;gap:8px;align-items:stretch;justify-content:center;flex-wrap:wrap}
#kTray{display:flex;gap:5px;align-items:stretch}
.kpc{width:62px;height:62px;background:#0e0a12;border:2px solid #4e3a5a;display:flex;align-items:center;justify-content:center;position:relative;cursor:grab;touch-action:none}
.kpc.on{border-color:var(--kg);background:#2a1e32}.kpc.hold{border-style:dashed;border-color:#8a7a96}.kpc.empty{cursor:default;opacity:.5}.kpc canvas{image-rendering:pixelated;max-width:56px;max-height:56px}
.kpc small{position:absolute;left:2px;bottom:0;font-size:9.5px;color:var(--km)}.kpc .x{position:absolute;right:-2px;top:-2px;font-size:10px;background:#5a2030;color:#fff;border:0;width:16px;height:16px;padding:0;cursor:pointer;line-height:16px}
.kpc .h{position:absolute;right:-2px;bottom:-2px;font-size:9px;background:#2d5592;color:#fff;border:0;width:16px;height:16px;padding:0;cursor:pointer;line-height:16px}
.kpc.gold{border-color:#ffd23a;box-shadow:0 0 8px #ffb02080}#kQ{font-size:11px;color:var(--km);align-self:center}
#kBtns{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;align-items:center;max-width:520px}
#kOdds{font-size:10.5px;color:var(--km);text-align:center;width:100%}#kOdds b{color:var(--kt);font-weight:400}
#kCap{position:absolute;inset:0;display:none;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;pointer-events:none;z-index:6;padding:20% 15%}
#kCap.on{display:flex}.kcap{width:34px;height:50px;border:3px solid #000;border-radius:17px;background:linear-gradient(var(--cc) 50%,#e8e0d8 50%);box-shadow:0 0 18px var(--cc);animation:kcp .45s steps(5) both}
.kcap.rb{background:linear-gradient(90deg,#ff5470,#ffd23a,#6ae07c,#4aa3ff,#b77cff)}@keyframes kcp{0%{transform:translateY(-40px) scale(.4);opacity:0}60%{transform:rotate(-12deg)}100%{transform:none;opacity:1}}
#kDone{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(10,6,14,.82);z-index:7;text-align:center;gap:6px}
#kDone.on{display:flex}#kDone .t{font-size:30px;color:#fff;text-shadow:3px 3px 0 #000}#kDone .st{font-size:34px;letter-spacing:6px}#kDone .st i{font-style:normal;color:#3a2a44;display:inline-block}
#kDone .st i.on{color:#ffd23a;text-shadow:0 0 10px #ffb020;animation:kpop2 .4s steps(4) both}@keyframes kpop2{0%{transform:scale(2.4)}}#kDone .mu{font-size:22px;color:#f0a030}
#kDone .tc{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:460px}#kDone .tc div{background:var(--k2);border:2px solid var(--kg2);padding:4px 8px;font-size:12px}#kDone .tc b{color:var(--kg);font-weight:400;display:block}
#kDone .sw{position:absolute;inset:0;background:linear-gradient(100deg,transparent 40%,rgba(255,240,180,.35) 50%,transparent 60%);background-size:300% 100%;animation:ksw 1s steps(10) forwards;pointer-events:none}@keyframes ksw{0%{background-position:100% 0}100%{background-position:-50% 0}}
#kPvWrap{position:relative}#kPv{width:100%;aspect-ratio:16/10;image-rendering:pixelated;display:block;border:2px solid var(--k3)}
#kBan{position:absolute;left:0;right:0;bottom:6px;text-align:center;opacity:0;pointer-events:none;font-size:14px;text-shadow:2px 2px 0 #000}#kBan.go{animation:kbn 2.4s steps(10) forwards}@keyframes kbn{0%{opacity:0;transform:scale(1.5)}15%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0}}
.kst{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;font-size:12px}.kst span:nth-child(odd){color:var(--km)}.kst b{color:#f0a030;font-weight:400}
.ktr{font-size:11.5px;margin:2px 0;padding:2px 6px;background:var(--k2);border-left:3px solid var(--tc,#888)}
#bCraft{width:100%;min-height:46px;margin-top:8px;background:linear-gradient(#f0c060,#b07a20);color:#1a1006;border:2px solid #ffe8a8;font:inherit;font-size:15px;cursor:pointer}#bCraft:disabled{background:#3a2a44;color:#8a7a96;border-color:#4e3a5a;cursor:default}
#kAsm{grid-column:2/-1;overflow:auto;padding:10px;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:10px;align-content:start}
.kwpn{background:var(--k2);border:2px solid var(--k3);padding:6px;margin-bottom:6px;cursor:pointer}.kwpn.on{border-color:var(--kg)}.kwpn .hd{display:flex;gap:6px;align-items:center;font-size:12.5px;margin-bottom:4px}.kwpn .hd b{color:var(--kg);font-weight:400}
.ksk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.ksk button{background:#0e0a12;border:2px solid #4e3a5a;color:var(--kt);font:inherit;font-size:11px;min-height:40px;text-align:left;padding:2px 5px;cursor:pointer}
.ksk button small{display:block;color:var(--km);font-size:9.5px}.ksk button.full{border-left:4px solid var(--gc)}.kset{font-size:11px;color:#ffd23a;margin-top:3px}.kset.off{color:var(--km)}
.kparts{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:4px}.kpart{background:var(--k2);border:2px solid transparent;border-left:4px solid var(--gc);color:var(--kt);font:inherit;font-size:11.5px;text-align:left;padding:3px 6px;cursor:pointer}
.kpart.on{border-color:var(--kg);border-left-color:var(--gc)}.kpart small{display:block;color:var(--km);font-size:10px}.kdiff{font-size:12px}.kdiff .up{color:#6ae07c}.kdiff .dn{color:#e05a48}
@media (max-height:460px) and (min-width:600px){#bench .kw{grid-template-columns:150px minmax(0,1fr) 196px}#kTop{padding:2px 8px;gap:6px}#kTop h1{font-size:14px}.ktab{padding:2px 8px;font-size:12px}
 .kb{min-height:30px;padding:2px 7px;font-size:11.5px}#kLeft,#kRight{padding:5px}#kMid{padding:4px;gap:3px}.kpc{width:46px;height:46px}.kpc canvas{max-width:42px;max-height:42px}#kHead{font-size:12px}
 #kMid{display:grid;grid-template-columns:minmax(0,1fr) 236px;grid-template-rows:auto auto minmax(0,1fr)}#kHead,#kMeter{grid-column:1/-1}#kBoardWrap{grid-row:3}
 #kCtl{grid-row:3;flex-direction:column;align-items:stretch;justify-content:flex-start;overflow:auto;gap:4px}#kTray{flex-wrap:wrap;justify-content:center}#kBtns .kb{flex:1 1 30%}#kHead .rec{display:none}
 #kPv{aspect-ratio:16/8}.kst{font-size:11px}#bCraft{min-height:36px;font-size:13px}#kOdds{font-size:9.5px}.kbp{padding:2px 5px;font-size:11px}.kbp small{font-size:9.5px}#kAsm{grid-template-columns:1fr 1fr;padding:6px;gap:6px}#kBtns{max-width:none}}
@media (max-width:600px){#bench{overflow:auto}.kw.asm #kLeft{display:none}#kTop{flex-wrap:wrap;gap:6px}#kTop h1{white-space:nowrap;font-size:15px}.ktab{white-space:nowrap;padding:3px 8px}#kTimer{order:5;width:100%;text-align:center}#kXp{display:none}#kClose{min-height:30px}#bench .kw{display:block;height:auto}#kLeft{max-height:30vh}#kMid{min-height:70vh}#kBoardWrap{min-height:40vh}#kRight{border:0;border-top:2px solid var(--k3)}#kAsm{display:block}}
`;document.head.appendChild(css);
root.innerHTML=`<div class="kw" id="kW">
<div id="kTop"><h1>작업대</h1><button class="ktab on" data-t="make">도면 제작</button><button class="ktab" data-t="asm">무기 조립</button><span id="kTimer"></span><span id="kXp"></span><button id="kClose" class="kb">닫기<span class="only-pc"> (Tab)</span></button></div>
<div id="kLeft"><h3>도면</h3><div id="kBps"></div><h3>재료 <small style="color:var(--km);font-size:10.5px">눌러서 뽑기·그리기 색 고르기</small></h3><div class="kinv" id="kInv"></div></div>
<div id="kMid"><div id="kHead"></div><div id="kMeter"><span class="cb"></span><div class="bar"><i></i></div><span class="fv">FEVER ×2 · 무료 황금 뽑기</span></div>
 <div id="kBoardWrap"><canvas id="kBoard"></canvas><div id="kTag"></div><div id="kCap"></div><div id="kDone"></div><div id="kTip"></div></div>
 <div id="kCtl"><div id="kTray"></div><span id="kQ"></span><div id="kBtns">
  <button class="kb gold" id="kPull"></button><button class="kb" id="kPull10"></button><button class="kb" id="kDraw">✎ 그리기</button><button class="kb" id="kRot">⟳ 회전</button><button class="kb" id="kUndo">↶ 되돌리기</button><button class="kb" id="kHint">💡 힌트</button><button class="kb" id="kAuto">자동 채우기</button><button class="kb" id="kRec">기록으로 제작</button></div>
  <div id="kOdds"></div></div></div>
<div id="kRight"><div id="kPvWrap"><canvas id="kPv"></canvas><div id="kBan"></div></div><h3 id="kName"></h3><div class="kst" id="kStat"></div><h3>합체 특성</h3><div id="kTraits"></div><button id="bCraft" disabled></button></div>
<div id="kAsm"></div></div>`;
let G=null,hooks=null;
const S={e:null,bp:null,cells:{},pieces:[],pid:1,hist:[],done:false,crafted:false,hinted:false,combo:0,miss:0,fx:0,fxTotal:0,score:0,lines:0,sel:null,mat:'iron',draw:false,custom:null,tab:'make',asel:0,psel:null,idle:0,hint:null};
const key=(r,c)=>r+','+c,norm=c=>{const r0=Math.min(...c.map(q=>q[0])),c0=Math.min(...c.map(q=>q[1]));return c.map(([r,k])=>[r-r0,k-c0]);},rot=c=>norm(c.map(([r,k])=>[k,-r]));
const parseKey=k=>{const [id,g]=k.split('@');return {id,g:+(g||1)};};
const isPart=id=>!!D.PI[id];
/* ---------- 도면 목록 ---------- */
function entries(){const out=[];if(!G)return out;for(const k of G.bpBlank){const {id,g}=parseKey(k);if(isPart(id)||D.BPI[id])out.push({id,g,stage:'blank',k});}
  G.bpItems.forEach((it,i)=>out.push({id:it.id,g:it.g||1,stage:it.stage,ii:i,k:it.id+'@'+(it.g||1)}));
  (G.meta.vault||[]).forEach((v,i)=>{if(v&&v.id)out.push({id:v.id,g:5,stage:'myth',vi:i,k:v.id+'@5'});});
  if(G.meta.u.custom)for(let s=0;s<3;s++)out.push({id:'custom'+s,g:1,stage:'blank',custom:s,k:'custom'+s});
  return out;}
function bpOf(e){if(e.custom!=null){const rows=(G.meta.custom||[])[e.custom]||['.......','.......','..###..','..###..','..###..','.......','.......'];return mk({id:'custom'+e.custom,n:'커스텀 '+(e.custom+1),g:1,kind:'struct',rows,place:'wall',src:{id:'custom'+e.custom,n:'커스텀',place:'wall',kind:'struct',g:1}});}
  if(isPart(e.id)){const p=D.PI[e.id];return mk({id:e.id,n:p.n,g:e.g,kind:'part',rows:D.rowsFor(e.id,e.g),slot:p.slot,line:p.line,part:p});}
  const b=D.BPI[e.id];return mk({id:e.id,n:b.n,g:1,kind:'struct',rows:b.rows,place:b.place,src:b});}
function mk(bp){bp.cells=[];bp.rows.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch!=='.')bp.cells.push([r,c,ch]);}));bp.N=bp.cells.length;bp.H=bp.rows.length;bp.Wd=Math.max(...bp.rows.map(r=>r.length));return bp;}
const slotName=bp=>bp.kind==='struct'?'건물':(bp.line==='magic'?D.SLOTM:D.SLOTN)[bp.slot];
function okMat(m,bp){bp=bp||S.bp;if(!M[m]||m==='myth')return false;if(bp&&bp.kind==='struct')return D.COMMON.includes(m)||(M[m].special&&m!=='gold')||m==='gold';return !M[m].special||m==='gold';}
const PRE={gun:['iron','steel','copper','wood'],magic:['mana','rune','wood','wtree'],struct:['wood','stone','iron']};
function load(e){const bp=bpOf(e);Object.assign(S,{e,bp,cells:{},pieces:[],hist:[],done:false,crafted:false,hinted:false,combo:0,miss:0,fx:0,fxTotal:0,score:0,lines:0,sel:null,custom:null,idle:0,hint:null,res:null});
  for(const [r,c,ch] of bp.cells)S.cells[key(r,c)]={sym:ch,mat:null,src:null,pid:0};
  if(bp.kind==='part'&&e.g>=5)for(const [r,c] of D.mythCells(bp.rows,bp.id)){const cl=S.cells[key(r,c)];if(cl){cl.mat='myth';cl.src='myth';}}
  if(e.stage==='done'||e.stage==='part'||e.stage==='myth'){const pool=PRE[bp.kind==='struct'?'struct':bp.line],all=bp.cells,want=e.stage==='done'?all.length:Math.round(all.length*.4);let n=0;
    const st=all[Math.floor(R()*all.length)],q=[[st[0],st[1]]],seen={};
    while(q.length&&n<want){const [r,c]=q.splice(Math.floor(R()*q.length),1)[0],k=key(r,c);if(seen[k]||!S.cells[k])continue;seen[k]=1;const cl=S.cells[k];if(!cl.mat){cl.mat=pool[Math.floor(R()*pool.length)];cl.src='pre';}n++;
      for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([r+dr,c+dc]);}}
  if(!okMat(S.mat))S.mat=bp.kind==='struct'?'wood':'iron';if(PV)PV.key=null;$('kDone').classList.remove('on');draw();tip('open','조각을 뽑아(재료 2개) 도면에 끌어 놓아요. 같은 색끼리 붙이면 합체 → 특성! 줄을 조각으로 채우면 재료 1개 환급.');if(isFull())showDone(false);}
/* ---------- 조각 뽑기 (6장) ---------- */
const SH={1:[[[0,0]]],2:[[[0,0],[0,1]]],3:[[[0,0],[0,1],[0,2]],[[0,0],[1,0],[1,1]]],4:D.SHAPES[4],
 5:[[[0,0],[0,1],[1,0],[1,1],[2,0]],[[0,0],[0,2],[1,0],[1,1],[1,2]],[[0,0],[1,0],[2,0],[2,1],[2,2]],[[0,0],[0,1],[0,2],[1,1],[2,1]],[[0,1],[1,0],[1,1],[1,2],[2,1]]]};
const trayCap=()=>5+(G.cards.bench||0)+(G.meta.u.tray?1:0),holdCap=()=>1+(G.meta.u.hold?1:0);
function odds(){const L=G.cards.luck||0;return [{k:1,p:.15-.025*L,dud:1,n:'꽝'},{k:2,p:.30-.025*L,n:'2칸'},{k:3,p:.30+.05*L,n:'3칸'},{k:4,p:.20,n:'4칸'},{k:5,p:.04,n:'희귀 5칸'},{k:4,p:.01,gold:1,n:'황금 4칸'}];}
function shape(k){const l=SH[k];let c=l[Math.floor(R()*l.length)];for(let i=Math.floor(R()*4);i--;)c=rot(c);return norm(c);}
function special(){if(!S.bp||S.bp.kind!=='struct')return null;for(const s of D.SPECIALS){const lv=G.cards['p_'+s]||0;if(lv&&R()<[0,.1,.15,.2][lv])return s;}return null;}
function roll(fever){let o;if((G.pity||0)>=3)o={k:R()<.8?4:5,n:'천장'};else{let x=R();for(const q of odds()){if((x-=q.p)<0){o=q;break;}}o=o||odds()[1];}
  if(o.dud)G.pity=(G.pity||0)+1;else G.pity=0;const gold=!!(o.gold||fever);return {id:S.pid++,cells:shape(o.k),size:o.k,dud:!!o.dud,gold,mat:gold?'gold':special()||S.mat,paid:S.mat};}
function pull(n){if(S.done||!S.bp||S.custom)return;const fever=(G.fever||0)>0;if(fever&&n>1)return;const cost=n===10?18:2;
  if(G.tray.length>=trayCap()||G.pq.length){snd('no');float('트레이가 가득 — 놓거나 홀드·분해',null,'#e05a48');return;}
  if(!okMat(S.mat)){snd('no');float(M[S.mat].n+'은(는) 이 도면에 못 써요',null,'#e05a48');return;}
  if(!fever&&(G.inv[S.mat]||0)<cost){snd('no');float(M[S.mat].n+' 부족 ('+cost+')',null,'#e05a48');return;}
  if(fever)G.fever--;else G.inv[S.mat]-=cost;const res=[];for(let i=0;i<n;i++)res.push(roll(fever));
  if(n===10&&!res.some(p=>p.size>=4)){const p=res[9];p.size=4;p.dud=false;p.cells=shape(4);}
  G.pq.push(...res);fillTray();capsule(res);snd(res.some(p=>p.gold)?'gold':res.some(p=>p.size>=4)?'pull4':'pull');S.idle=0;draw();window.FX&&FX.pull(res,G.tray);}
function fillTray(){while(G.pq.length&&G.tray.length<trayCap())G.tray.push(G.pq.shift());}
const capCol=p=>p.gold?'#ffd23a':p.dud?'#f4f4f4':p.size===2?'#4aa3ff':p.size===3?'#b77cff':'rb';
function capsule(res){const c=$('kCap');c.innerHTML=res.map((p,i)=>{const cc=capCol(p);return `<div class="kcap${cc==='rb'?' rb':''}" style="--cc:${cc==='rb'?'#fff':cc};animation-delay:${i*60}ms"></div>`;}).join('');c.classList.add('on');clearTimeout(c._t);c._t=setTimeout(()=>c.classList.remove('on'),450+res.length*60);}
function hold(i){if(S.done)return;const p=G.tray[i];if(!p)return;if(G.hold.length>=holdCap()){snd('no');float('홀드가 차 있어요',null,'#e05a48');return;}G.tray.splice(i,1);G.hold.push(p);S.sel=null;fillTray();snd('rot');draw();}
function scrap(from,i){const L=from==='hold'?G.hold:G.tray,p=L[i];if(!p)return;L.splice(i,1);G.inv[p.paid]=(G.inv[p.paid]||0)+1;S.sel=null;fillTray();float('분해 +1 '+M[p.paid].n,null,'#8fd8ff');snd('undo');draw();}
const pieceOf=sel=>sel?(sel.from==='hold'?G.hold:G.tray)[sel.i]:null;
/* ---------- 합체 그룹 ---------- */
const compat=(a,b)=>a===b||a==='gold'||b==='gold';
function groups(pieces){const at={};for(const p of pieces)for(const k of p.keys)at[k]=p;const par={};pieces.forEach(p=>par[p.id]=p.id);const f=x=>par[x]===x?x:(par[x]=f(par[x]));
  for(const p of pieces)for(const k of p.keys){const [r,c]=k.split(',').map(Number);for(const [a,b] of [[r+1,c],[r,c+1]]){const q=at[key(a,b)];if(q&&q!==p&&compat(q.mat,p.mat))par[f(q.id)]=f(p.id);}}
  const g={};for(const p of pieces){const r=f(p.id);(g[r]=g[r]||[]).push(p);}return Object.values(g).map(ps=>{const cnt={};for(const p of ps)if(p.mat!=='gold')cnt[p.mat]=(cnt[p.mat]||0)+p.keys.length;
    const mat=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]||'gold';return {ps,mat,lv:Math.min(5,ps.length-1)};});}
function traitsNow(){const t={};for(const g of groups(S.pieces))if(g.lv>0&&D.TRAIT[g.mat])t[g.mat]=(t[g.mat]||0)+g.lv;return t;}
/* ---------- 놓기 평가: 자리 · 줄 · 합체 · 점수 ---------- */
const PCS=new Set(['piece','myth']);
function evalPlace(p,ar,ac){const abs=p.cells.map(([r,c])=>[ar+r,ac+c]),keys=abs.map(([r,c])=>key(r,c));for(const k of keys){const cl=S.cells[k];if(!cl||cl.mat)return {ok:false};}if(!okMat(p.mat))return {ok:false};
  const set=new Set(keys),lines=[];const full=(sel)=>{const ks=Object.keys(S.cells).filter(sel);if(ks.length<3)return false;let mine=false;for(const k of ks){if(set.has(k)){mine=true;continue;}if(!PCS.has(S.cells[k].src))return false;}return mine;};
  for(const r of new Set(abs.map(q=>q[0])))if(full(k=>+k.split(',')[0]===r))lines.push(['r',r]);for(const c of new Set(abs.map(q=>q[1])))if(full(k=>+k.split(',')[1]===c))lines.push(['c',c]);
  const before=groups(S.pieces),np={id:-1,keys,mat:p.mat},after=groups(S.pieces.concat([np])),mine=after.find(g=>g.ps.includes(np)),joined=before.filter(g=>g.ps.some(q=>mine.ps.includes(q))).length;
  const merge=joined>0,big=joined>=2,lv=mine.lv,L=lines.length,effects=L+(merge?1:0),combo=effects?S.combo+effects:S.combo;
  const base=keys.length*10+(L?100*L*(L>=2?L:1):0)+(merge?60*lv*lv*(big?1.5:1):0),score=Math.round(base*Math.max(1,effects)*(1+.25*Math.max(0,combo-1))*((G.fever>0||S.feverOn)?2:1)*(p.gold?2:1));
  const tag=[L>=4?'테트라 라인!':L===3?'트리플 라인!':L===2?'더블 라인!':L===1?'라인!':'',big?'대합체 Lv'+lv+'!':merge?'합체 Lv'+lv:''].filter(Boolean).join(' · ');
  return {ok:true,abs,keys,lines,merge,big,lv,effects,score,tag,mine,joinedPs:merge?mine.ps.filter(q=>q!==np):[]};}
function magnet(p,ar,ac){let best=null,bd=9;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const d=Math.abs(dr)+Math.abs(dc);if(d>=bd)continue;if(evalPlace(p,ar+dr,ac+dc).ok){bd=d;best=[ar+dr,ac+dc];}}return best;}
function place(sel,ar,ac){const p=pieceOf(sel);if(!p||S.done)return false;const ev=evalPlace(p,ar,ac);if(!ev.ok){snd('no');return false;}
  const prev={combo:S.combo,miss:S.miss,fx:S.fx,fxTotal:S.fxTotal,score:S.score,lines:S.lines};
  ev.keys.forEach(k=>{const cl=S.cells[k];cl.mat=p.mat;cl.src='piece';cl.pid=p.id;});S.pieces.push({id:p.id,keys:ev.keys,mat:p.mat,gold:p.gold});
  (sel.from==='hold'?G.hold:G.tray).splice(sel.i,1);const refund=ev.lines.length;if(refund)G.inv[p.paid]=(G.inv[p.paid]||0)+refund;
  if(ev.effects){S.combo+=ev.effects;S.miss=0;S.fx+=ev.effects;S.fxTotal+=ev.effects;}else{S.miss++;if(S.miss>=2){S.combo=0;S.miss=0;}}
  S.score+=ev.score;S.lines+=ev.lines.length;let fev=false;if(S.fx>=6){S.fx-=6;G.fever=3;fev=true;}
  S.hist.push({t:'place',from:sel.from,i:sel.i,p,keys:ev.keys,refund,prev});S.sel=null;S.idle=0;S.hint=null;fillTray();
  // 연출 (12장)
  const [cr,cc]=ev.abs[0];if(ev.lines.length){sweep(ev.lines);snd('line');float((ev.tag.split(' · ')[0])+' +'+refund+' '+M[p.paid].n,[cr,cc],'#ffd23a');tip('line','줄 하나를 조각으로 꽉 채우면 재료 1개 환급 + 점수!');}
  if(ev.merge){mergeFx(ev.mine,ev.big);snd(ev.big?'big':'merge');tip('merge','같은 색 조각이 닿으면 합체! Lv이 오를수록 그 색 특성이 세져요.');}
  if(!ev.effects)snd('place');if(ev.score)float('+'+ev.score,[cr+1,cc],'#fff');praise(prev.combo,S.combo);
  if(fev){window.FX?FX.slam('피버!','#ffd23a'):praiseTxt('FEVER!','#ffd23a');snd('fever');tip('fever','피버! 다음 뽑기 3번 무료 · 전부 황금 조각 · 점수 ×2');}
  window.FX&&FX.drop(ev.abs,p.mat,ev.lines,ev.effects?S.combo:0,ev.merge?ev.mine:null);draw();if(isFull())showDone(true);return true;}
function paint(r,c){const cl=S.cells[key(r,c)],m=S.mat;if(!cl||cl.mat||S.done)return;if(!okMat(m)){snd('no');return;}if((G.inv[m]||0)<1){float(M[m].n+' 부족',[r,c],'#e05a48');snd('no');return;}
  G.inv[m]--;cl.mat=m;cl.src='draw';S.hist.push({t:'draw',keys:[key(r,c)],mats:[m]});S.idle=0;snd('draw');draw();if(isFull())showDone(true);}
function autoFill(){if(S.done)return;const empty=Object.entries(S.cells).filter(([,v])=>!v.mat);const mats=[S.mat,...Object.keys(M).filter(m=>okMat(m)&&m!=='gold').sort((a,b)=>(G.inv[b]||0)-(G.inv[a]||0))];
  const h={t:'draw',keys:[],mats:[]};for(const [k,cl] of empty){const m=mats.find(x=>okMat(x)&&(G.inv[x]||0)>0);if(!m)break;G.inv[m]--;cl.mat=m;cl.src='draw';h.keys.push(k);h.mats.push(m);}
  if(!h.keys.length){snd('no');float('재료가 없어요',null,'#e05a48');return;}S.hist.push(h);snd('draw');draw();if(isFull())showDone(true);}
function undo(){if(S.crafted)return;const h=S.hist.pop();if(!h)return;S.done=false;$('kDone').classList.remove('on');
  if(h.t==='draw'){h.keys.forEach((k,j)=>{const cl=S.cells[k];cl.mat=null;cl.src=null;G.inv[h.mats[j]]=(G.inv[h.mats[j]]||0)+1;});}
  else{h.keys.forEach(k=>{const cl=S.cells[k];cl.mat=null;cl.src=null;cl.pid=0;});S.pieces=S.pieces.filter(q=>q.id!==h.p.id);if(h.refund)G.inv[h.p.paid]=Math.max(0,(G.inv[h.p.paid]||0)-h.refund);
    Object.assign(S,h.prev);// shortcut: 피버는 되돌리지 않음 (이미 받은 무료 뽑기 유지), 엄격히 하려면 피버 횟수도 기록
    const L=h.from==='hold'?G.hold:G.tray;L.splice(Math.min(h.i,L.length),0,h.p);}
  snd('undo');draw();}
/* ---------- 계산: 퍼즐 배율 · 별 (7장) ---------- */
function isFull(){return Object.values(S.cells).every(v=>v.mat);}
function calc(){const all=Object.values(S.cells),N=all.length;let K=0,P=0,Dn=0,E=0,My=0;for(const v of all){if(!v.mat)E++;else if(v.src==='piece')K++;else if(v.src==='pre')P++;else if(v.src==='myth')My++;else Dn++;}
  const full=E===0,ratio=(K+P+My)/N,s2=full&&ratio>=.8,s3=s2&&Dn/N<=.1&&!S.hinted&&S.e&&S.e.stage!=='done',stars=full?(s3?3:s2?2:1):0;
  const mult=Math.min(1.4,1+.2*ratio+(s3?.1:0)+Math.min(.1,.01*S.fxTotal));return {N,K,P,D:Dn,E,My,full,ratio,stars,mult,perfect:s3};}
/* ---------- 도트 타일 ---------- */
const GLY={'#':'0101011111010101111101010',C:'0111010000100001000001110',B:'1111010001111101000111110',G:'0111010000101111000101110',R:'1111010001111101010010010',M:'1000111011101011000110001',T:'1111100100001000010000100',L:'0111010001101011000101110'};
function hash(a,b){const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s);}
function tile(x,ox,oy,m,s,vr){const p=M[m].p,px=(i,j,c)=>{x.fillStyle=c;x.fillRect(ox+i,oy+j,1,1);};x.fillStyle=p[1];x.fillRect(ox,oy,s,s);
  for(let i=0;i<s;i++){px(i,0,p[2]);px(0,i,p[2]);px(i,s-1,p[0]);px(s-1,i,p[0]);}px(0,0,p[3]);px(1,1,p[2]);const h=(i,j)=>hash(i+vr*7,j+vr*3);
  if(m==='wood'){for(const y of [4,9,13])for(let i=2;i<s-2;i++)if(h(i,y)>.3)px(i,y,p[0]);px(Math.floor(h(1,1)*8)+4,6,p[3]);}
  else if(m==='stone'){for(let i=2;i<s-2;i++)for(let j=2;j<s-2;j++){const v=h(i,j);if(v>.9)px(i,j,p[2]);else if(v<.07)px(i,j,p[0]);}for(let k=0;k<5;k++)px(5+k,8+(k%2),p[0]);}
  else if(m==='iron'||m==='bomb'){for(const [i,j] of [[3,3],[s-4,3],[3,s-4],[s-4,s-4]]){px(i,j,p[3]);px(i+1,j+1,p[0]);}if(m==='bomb')for(let i=2;i<s-2;i++){px(i,7,p[3]);px(i,8,p[3]);}}
  else if(m==='steel'||m==='mirror'||m==='gold'){for(let k=0;k<8;k++)px(4+k,11-k,p[3]);for(let k=0;k<5;k++)px(8+k,12-k,p[2]);if(m==='gold'){px(4,4,'#fff');px(3,4,p[3]);px(5,4,p[3]);px(4,3,p[3]);px(4,5,p[3]);}}
  else if(m==='copper'){for(const y of [4,7,10,13])for(let i=2;i<s-2;i++)px(i,y,(i+y)%3?p[2]:p[3]);}
  else if(m==='mana'||m==='alloy'||m==='myth'){const c=s/2;for(let j=3;j<s-3;j++){const w=Math.max(0,4-Math.abs(j-c+.5)|0);for(let i=-w;i<=w;i++)px(c+i,j,Math.abs(i)<w-1?p[2]:p[0]);}px(c-1,c-2,p[3]);px(c,c-3,p[3]);}
  else if(m==='rune'){for(let j=3;j<13;j++)px(7,j,p[3]);for(let k=0;k<3;k++){px(8+k,4+k,p[3]);px(6-k,9+k,p[3]);}}
  else if(m==='wtree'||m==='seed'){for(const i of [4,8,12])for(let j=2;j<s-2;j++)if(h(i,j)>.25)px(i,j,p[0]);px(3,3,p[3]);px(4,3,p[3]);px(3,4,p[2]);}
  else if(m==='lava'){for(let i=2;i<s-2;i++)for(let j=2;j<s-2;j++){const v=h(i,j);if(v>.75)px(i,j,p[3]);else if(v<.25)px(i,j,p[0]);}}}
function emptyTile(x,ox,oy,ch,s){x.fillStyle='#1f3f72';x.fillRect(ox,oy,s,s);x.fillStyle='#2d5592';x.fillRect(ox,oy,s,1);x.fillRect(ox,oy,1,s);x.fillStyle='#183462';x.fillRect(ox,oy+s-1,s,1);x.fillRect(ox+s-1,oy,1,s);
  const g=GLY[ch]||GLY['#'];x.fillStyle='#5f8fd0';for(let i=0;i<25;i++)if(g[i]==='1')x.fillRect(ox+5+(i%5),oy+5+Math.floor(i/5),1,1);}
/* ---------- 판 그리기 ---------- */
const T=16,bc=$('kBoard'),bx=bc.getContext('2d');let scale=3,ghost=null,fxs=[],fxLoop=false;
function layout(){const w=$('kBoardWrap'),{H,Wd}=S.bp,Wp=w.clientWidth-14,Hp=w.clientHeight-14;scale=Math.max(1,Math.floor(Math.min(Wp/(Wd*T),Hp/(H*T))*4)/4);scale=Math.min(scale,6);bc.width=Wd*T;bc.height=H*T;bc.style.width=Wd*T*scale+'px';bc.style.height=H*T*scale+'px';}
function drawBoard(){if(!S.bp)return;const {H,Wd}=S.bp,now=performance.now();bx.fillStyle=G&&G.fever>0?'#2a2410':'#12284c';bx.fillRect(0,0,Wd*T,H*T);
  bx.fillStyle=G&&G.fever>0?'#4a3a14':'#1a3560';for(let r=0;r<=H;r++)for(let c=0;c<=Wd;c++)bx.fillRect(c*T-1,r*T-1,2,2);
  const pid={};for(const p of S.pieces)for(const k of p.keys)pid[k]=p.id;const gs=groups(S.pieces),gid={};gs.forEach((g,i)=>{for(const p of g.ps)for(const k of p.keys)gid[k]=i;});
  for(let r=0;r<H;r++)for(let c=0;c<Wd;c++){const cl=S.cells[key(r,c)];if(S.custom){bx.fillStyle=S.custom[r][c]==='#'?'#6f9fe0':'#1b3a6a';bx.fillRect(c*T+1,r*T+1,T-2,T-2);continue;}if(!cl)continue;
    if(cl.mat){tile(bx,c*T,r*T,cl.mat,T,r*9+c);if(cl.src==='draw'){bx.fillStyle='rgba(255,255,255,.22)';for(let k=2;k<T-2;k+=4)bx.fillRect(c*T+k,r*T+T-3,2,1);}
      if(cl.src==='pre'){bx.fillStyle='rgba(20,30,60,.28)';bx.fillRect(c*T,r*T,T,T);}if(cl.src==='myth'){bx.fillStyle='rgba(255,84,112,'+(.25+.15*Math.sin(now/300))+')';bx.fillRect(c*T,r*T,T,T);}}
    else emptyTile(bx,c*T,r*T,cl.sym,T);}
  // 그룹 테두리: 합체 덩어리 바깥선
  for(const k in gid){const [r,c]=k.split(',').map(Number),g=gs[gid[k]];if(g.lv<1)continue;bx.fillStyle=g.mat==='gold'?'#fff4c0':'#ffe8a0';const o=(a,b)=>gid[key(a,b)]!==gid[k];
    if(o(r-1,c))bx.fillRect(c*T,r*T,T,1);if(o(r+1,c))bx.fillRect(c*T,r*T+T-1,T,1);if(o(r,c-1))bx.fillRect(c*T,r*T,1,T);if(o(r,c+1))bx.fillRect(c*T+T-1,r*T,1,T);}
  // 미리보기: 떨어질 자리 · 완성될 줄 · 합쳐질 그룹
  const tg=$('kTag');tg.style.display='none';const gh=ghost||S.hint;
  if(gh&&!S.custom){const p=gh.p||pieceOf(gh.sel);if(p){const ev=evalPlace(p,gh.r,gh.c),blink=.5+.5*Math.sin(now/90);
    if(ev.ok){bx.fillStyle=`rgba(255,232,120,${.25+.2*blink})`;for(const [a,i] of ev.lines)for(const kk in S.cells){const [r,c]=kk.split(',').map(Number);if((a==='r'?r:c)===i)bx.fillRect(c*T,r*T,T,T);}
      for(const q of ev.joinedPs)for(const k of q.keys){const [r,c]=k.split(',').map(Number);bx.strokeStyle=`rgba(255,255,255,${.5+.5*blink})`;bx.lineWidth=1;bx.strokeRect(c*T+1.5,r*T+1.5,T-3,T-3);}}
    for(const [r,c] of p.cells){const R0=gh.r+r,C0=gh.c+c;if(R0<0||C0<0||R0>=H||C0>=Wd)continue;bx.globalAlpha=.72;tile(bx,C0*T,R0*T,p.mat,T,R0*9+C0);bx.globalAlpha=1;bx.fillStyle=ev.ok?(gh===S.hint?'rgba(120,200,255,.35)':'rgba(122,208,106,.3)'):'rgba(224,90,72,.5)';bx.fillRect(C0*T,R0*T,T,T);
      {const j=ev.ok?0:Math.round(Math.sin(now/30));bx.save();bx.setLineDash([3,2]);bx.lineDashOffset=-now/60;bx.strokeStyle=ev.ok?'#efe6d8':'#ff6a5a';bx.lineWidth=1;bx.strokeRect(C0*T+1.5+j,R0*T+1.5,T-3,T-3);bx.restore();}}
    if(ev.ok&&(ev.tag||gh===S.hint)){const b=bc.getBoundingClientRect(),wb=$('kBoardWrap').getBoundingClientRect(),cs=b.width/Wd;tg.textContent=(gh===S.hint?'💡 ':'')+(ev.tag||'여기')+(ev.score?'  +'+ev.score:'');tg.style.color=ev.big?'#ffd23a':ev.lines.length?'#ffe8a0':'#fff';
      tg.style.left=(b.left-wb.left+(gh.c+p.cells[0][1]+.5)*cs)+'px';tg.style.top=(b.top-wb.top+(gh.r+Math.min(...p.cells.map(q=>q[0])))*cs)+'px';tg.style.display='block';}}}
  // 연출: 줄 빛 쓸기 · 합체 섬광 · 충격파
  fxs=fxs.filter(f=>now-f.t<f.d);for(const f of fxs){const k=(now-f.t)/f.d;if(k<0)continue;
    if(f.a==='sweep'){const pos=k*(f.ax==='r'?Wd:H)*T;for(const kk in S.cells){const [r,c]=kk.split(',').map(Number);if((f.ax==='r'?r:c)!==f.i)continue;const d=f.ax==='r'?c*T+T/2:r*T+T/2;bx.fillStyle=Math.abs(d-pos)<T*.6?'rgba(255,255,255,.95)':`rgba(255,250,210,${.75*(1-k)})`;bx.fillRect(c*T,r*T,T,T);}}
    else if(f.a==='flash'){bx.fillStyle=`rgba(255,255,255,${.85*(1-k)})`;for(const kk of f.keys){const [r,c]=kk.split(',').map(Number);bx.fillRect(c*T,r*T,T,T);}}
    else if(f.a==='ring'){bx.strokeStyle=`rgba(255,226,140,${1-k})`;bx.lineWidth=2;bx.beginPath();bx.arc(f.x,f.y,4+k*f.R,0,7);bx.stroke();}}
  badges(gs);}
function badges(gs){const w=$('kBoardWrap');w.querySelectorAll('.kbadge').forEach(e=>e.remove());if(!S.bp||S.custom)return;const b=bc.getBoundingClientRect(),wb=w.getBoundingClientRect(),cs=b.width/S.bp.Wd;
  for(const g of gs){if(g.lv<1)continue;const ks=g.ps.flatMap(p=>p.keys).map(k=>k.split(',').map(Number)),top=ks.sort((a,b2)=>a[0]-b2[0]||b2[1]-a[1])[0],d=document.createElement('div');d.className='kbadge'+(g.pop?' pop':'');
    d.textContent='Lv'+g.lv+(D.TRAIT[g.mat]?' '+D.TRAIT[g.mat].n:'');d.style.left=(b.left-wb.left+(top[1]+.85)*cs)+'px';d.style.top=(b.top-wb.top+(top[0]+.1)*cs)+'px';if(g.mat==='gold')d.style.background='#fff4c0';w.appendChild(d);}}
function runFx(){if(fxLoop)return;fxLoop=true;const tick=()=>{if(!isOpen()){fxs=[];}drawBoard();if(fxs.length||ghost||S.hint)requestAnimationFrame(tick);else{fxLoop=false;drawBoard();}};tick();}
function sweep(lines){const t=performance.now();lines.forEach(([ax,i],j)=>fxs.push({a:'sweep',ax,i,t:t+j*80,d:380}));runFx();}
function mergeFx(g,big){const t=performance.now(),hs=big?110:70,keys=g.ps.flatMap(p=>p.keys),[r,c]=keys[0].split(',').map(Number);fxs.push({a:'flash',keys,t:t+hs,d:300});fxs.push({a:'ring',x:(c+.5)*T,y:(r+.5)*T,R:big?60:34,t:t+hs,d:420});
  const w=$('kBoardWrap');w.classList.remove('shake');void w.offsetWidth;w.classList.add('shake');runFx();}
/* ---------- 콤보 미터 · 칭찬 (12장) ---------- */
const MC=[[12,'#ff5470'],[8,'#ffd23a'],[5,'#b77cff'],[3,'#4aa3ff'],[0,'#e8e8e8']];
function meter(){const m=$('kMeter'),c=S.combo,col=MC.find(q=>c>=q[0])[1];m.style.setProperty('--mc',col);m.querySelector('.cb').textContent=c?'콤보 '+c:'콤보 —';m.querySelector('.bar i').style.width=Math.min(100,(S.fx/6)*100)+'%';
  m.classList.toggle('blink',S.miss===1&&c>0);m.classList.toggle('fever',(G.fever||0)>0);$('kBoardWrap').classList.toggle('fever',(G.fever||0)>0);window.FX&&FX.hazard((G.fever||0)>0);}
function praise(a,b){for(const [n,t,c] of [[12,'전설적!','#ff5470'],[8,'굉장해!','#ffd23a'],[5,'멋져!','#b77cff'],[3,'좋아!','#4aa3ff']])if(a<n&&b>=n){praiseTxt(t+' 콤보 '+b,c);break;}}
function praiseTxt(t,c){const d=document.createElement('div');d.className='kpraise';d.textContent=t;d.style.color=c;$('kBoardWrap').appendChild(d);setTimeout(()=>d.remove(),1000);}
function float(t,rc,col){const w=$('kBoardWrap'),b=bc.getBoundingClientRect(),wb=w.getBoundingClientRect(),d=document.createElement('div');d.className='kfloat';d.textContent=t;d.style.color=col||'#ffd23a';
  if(rc&&S.bp){const cs=b.width/S.bp.Wd;d.style.left=(b.left-wb.left+(rc[1]+.5)*cs)+'px';d.style.top=(b.top-wb.top+rc[0]*cs)+'px';}else{d.style.left='50%';d.style.top='45%';}d.style.transform='translate(-50%,0)';
  w.appendChild(d);requestAnimationFrame(()=>{d.style.transform='translate(-50%,-44px)';d.style.opacity=0;});setTimeout(()=>d.remove(),950);}
function tip(id,t){const tp=G.meta.tips=G.meta.tips||{};if(tp[id])return;tp[id]=1;hooks&&hooks.saveMeta&&hooks.saveMeta();const e=$('kTip');e.textContent='TIP · '+t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',5200);}
/* ---------- 트레이 · 끌어 놓기 (자석 1칸) ---------- */
let drag=null,lastEv=null;
function pieceCanvas(p,cv,px){const h=Math.max(...p.cells.map(q=>q[0]))+1,w=Math.max(...p.cells.map(q=>q[1]))+1;cv.width=w*T;cv.height=h*T;const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);
  p.cells.forEach(([r,c])=>tile(x,c*T,r*T,p.mat,T,r*5+c+p.size));if(px){cv.style.width=w*T*px+'px';cv.style.height=h*T*px+'px';}}
function drawTray(){const tr=$('kTray');tr.innerHTML='';const cap=trayCap(),hc=holdCap(),mob=innerHeight<=460;const slot=(p,from,i)=>{const d=document.createElement('div');
    d.className='kpc'+(from==='hold'?' hold':'')+(p?'':' empty')+(p&&p.gold?' gold':'')+(S.sel&&S.sel.from===from&&S.sel.i===i?' on':'');
    if(!p){d.innerHTML=from==='hold'?'<small>홀드</small>':'';tr.appendChild(d);return;}const cv=document.createElement('canvas');pieceCanvas(p,cv);const big=Math.max(cv.width,cv.height)/T;cv.style.width=cv.width/T*Math.min(mob?13:17,(mob?40:54)/big)+'px';d.appendChild(cv);
    const sm=document.createElement('small');sm.textContent=(from==='hold'?'홀드 · ':'')+(p.dud?'꽝 ':'')+p.size+'칸';d.appendChild(sm);
    const x=document.createElement('button');x.className='x';x.textContent='✕';x.title='분해 +1';x.onpointerdown=ev=>{ev.stopPropagation();scrap(from,i);};d.appendChild(x);
    if(from==='tray'){const h=document.createElement('button');h.className='h';h.textContent='H';h.title='홀드로';h.onpointerdown=ev=>{ev.stopPropagation();hold(i);};d.appendChild(h);}
    d.addEventListener('pointerdown',ev=>{if(S.done||S.custom)return;ev.preventDefault();drag={from,i,sx:ev.clientX,sy:ev.clientY,moved:false};S.sel={from,i};S.draw=false;d.setPointerCapture(ev.pointerId);syncBtns();
      [...tr.children].forEach(e=>e.classList.remove('on'));d.classList.add('on');window.FX&&FX.grab(d);});
    d.addEventListener('pointermove',ev=>{if(!drag||drag.from!==from||drag.i!==i)return;if(Math.hypot(ev.clientX-drag.sx,ev.clientY-drag.sy)>6)drag.moved=true;if(drag.moved)moveGhost(ev);});
    d.addEventListener('pointerup',ev=>{if(!drag||drag.from!==from||drag.i!==i)return;const m=drag.moved;drag=null;if(m&&ghost){const g=ghost;ghost=null;if(!place(g.sel,g.r,g.c))drawBoard();}else{ghost=null;drawBoard();}});
    tr.appendChild(d);};
  for(let i=0;i<cap;i++)slot(G.tray[i],'tray',i);for(let i=0;i<hc;i++)slot(G.hold[i],'hold',i);$('kQ').textContent=G.pq.length?'+'+G.pq.length+' 대기':'';}
function anchorAt(p,ev){const b=bc.getBoundingClientRect(),cs=b.width/S.bp.Wd,x=(ev.clientX-b.left)/cs,y=(ev.clientY-b.top)/cs,h=Math.max(...p.cells.map(q=>q[0]))+1,w=Math.max(...p.cells.map(q=>q[1]))+1;
  return {r:Math.round(y-.5-(h-1)/2),c:Math.round(x-.5-(w-1)/2),in:x>-1&&y>-1&&x<S.bp.Wd+1&&y<S.bp.H+1};}
function moveGhost(ev){const p=pieceOf(S.sel);if(!p)return;const a=anchorAt(p,ev);if(!a.in){ghost=null;drawBoard();return;}const m=magnet(p,a.r,a.c);ghost=m?{sel:S.sel,r:m[0],c:m[1]}:{sel:S.sel,r:a.r,c:a.c};S.hint=null;runFx();}
bc.addEventListener('pointermove',ev=>{lastEv=ev;if(S.sel&&!drag&&!S.draw)moveGhost(ev);if(S.draw&&ev.buttons===1){const a=cellOf(ev);paint(a[0],a[1]);}});
bc.addEventListener('pointerleave',()=>{if(!drag){ghost=null;drawBoard();}});
const cellOf=ev=>{const b=bc.getBoundingClientRect(),cs=b.width/S.bp.Wd;return [Math.floor((ev.clientY-b.top)/cs),Math.floor((ev.clientX-b.left)/cs)];};
bc.addEventListener('pointerdown',ev=>{if(ev.button===2||!S.bp)return;if(S.custom){const [r,c]=cellOf(ev);if(S.custom[r]){const row=[...S.custom[r]];row[c]=row[c]==='#'?'.':'#';S.custom[r]=row.join('');drawBoard();}return;}
  if(S.draw){const [r,c]=cellOf(ev);paint(r,c);return;}if(S.sel){const p=pieceOf(S.sel);if(!p)return;const a=anchorAt(p,ev),m=magnet(p,a.r,a.c)||[a.r,a.c];ghost=null;place(S.sel,m[0],m[1]);}});
bc.addEventListener('contextmenu',ev=>{ev.preventDefault();rotSel();});
function rotSel(){const p=pieceOf(S.sel);if(!p||S.done)return;p.cells=rot(p.cells);snd('rot');drawTray();if(lastEv&&(drag||ghost))moveGhost(lastEv);else drawBoard();}
addEventListener('pointermove',ev=>{lastEv=ev;if(drag&&drag.moved)moveGhost(ev);});
addEventListener('keydown',ev=>{if(!isOpen()||S.tab!=='make')return;if(ev.code==='KeyR')rotSel();if(ev.code==='KeyZ'&&(ev.ctrlKey||ev.metaKey)){ev.preventDefault();undo();}if(ev.code==='Space'){ev.preventDefault();pull(1);}
  if(ev.key>='1'&&ev.key<='7'){const i=+ev.key-1;if(G.tray[i]){S.sel={from:'tray',i};S.draw=false;draw();}}if(ev.code==='Escape'){S.sel=null;S.draw=false;ghost=null;draw();}});
/* ---------- 힌트 (누르면 ★3 막힘 · 10초 가만히 있으면 자동, 감점 없음) ---------- */
function findHint(){let best=null;const L=[...G.tray.map((p,i)=>({from:'tray',i,p})),...G.hold.map((p,i)=>({from:'hold',i,p}))];
  for(const it of L){let cells=it.p.cells;for(let k=0;k<4;k++){const q=Object.assign({},it.p,{cells});for(let r=-4;r<S.bp.H;r++)for(let c=-4;c<S.bp.Wd;c++){const ev=evalPlace(q,r,c);if(!ev.ok)continue;const sc=ev.effects*1000+ev.score;if(!best||sc>best.sc)best={sc,sel:{from:it.from,i:it.i},p:q,r,c,rot:k};}cells=rot(cells);}}return best;}
function hint(manual){if(S.done)return;const h=findHint();if(!h){float(G.tray.length?'놓을 자리가 없어요 — 홀드·분해':'먼저 조각을 뽑아요',null,'#8fd8ff');return;}if(manual){S.hinted=true;}
  S.hint={p:h.p,r:h.r,c:h.c,sel:h.sel};const p=pieceOf(h.sel);if(p&&h.rot){p.cells=h.p.cells;}S.sel=h.sel;drawTray();runFx();drawSide();}
setInterval(()=>{if(!isOpen()||S.tab!=='make'||S.done||S.hint||drag||ghost)return;S.idle+=1;if(S.idle>=10&&G.tray.length){S.idle=0;hint(false);}},1000);
/* ---------- 오른쪽: 수치 · 특성 ---------- */
const pct=v=>Math.round(v*100)+'%';
function partStats(bp,mul){const p=bp.part;if(!p)return [];
  if(p.a){const a=p.a,f=v=>Math.round(v*10)/10;// 화기 4파츠 (설계 수치 × 등급·퍼즐 배율)
    const r=p.slot==='body'?[['반동',`${a.rec} → <b>${f(a.rec/mul)}</b>`],['열 용량',`${a.cap} → <b>${Math.round(a.cap*mul)}</b>`],['냉각','초당 '+a.cool],['손',p.st.hand===1?'한 손':'두 손']]
     :p.slot==='muzzle'?[['피해',`${a.dmg} → <b>${f(a.dmg*mul)}</b>${a.pel>1?' ×'+a.pel+'발':''}`],['치명','×'+a.crit],['발당 열',a.heat]]
     :p.slot==='ammo'?[['장탄',`${a.mag} → <b>${Math.round(a.mag*mul)}</b>발`],['초당',a.rps+'발'],['재장전',a.rl+'초']]
     :[['퍼짐',`허리 ${f(a.hip/mul)}° · 조준 ${f(a.ads/mul)}°`],['사거리',`${a.rng} → <b>${Math.round(a.rng*mul)}m</b>`],['조준',a.adsT+'초']];
    return r.concat([['특징',p.f]]);}
  if(p.sp)return [['효과',p.f],['효과 배율','<b>×'+mul.toFixed(2)+'</b>']];
  if(p.st&&p.st.dmg){const s=p.st;return [['피해',`${s.dmg} → <b>${(s.dmg*mul).toFixed(1)}</b>`],['초당',s.rps],[s.mana?'마나':'탄창',s.mana||s.mag],['손',s.hand===1?'한 손':'두 손']];}
  if(p.mz){const z=p.mz,o=[];if(z.pellets)o.push(z.pellets+'알 × '+z.dmg);else if(z.dmg)o.push('피해 ×'+z.dmg);if(z.rps)o.push('연사 ×'+z.rps);if(z.range)o.push('사거리 ×'+z.range);if(z.lob)o.push('곡사 '+z.expl+'m 폭발');if(z.beam)o.push('관통 빔 (누르는 동안)');if(z.field)o.push(z.field+'m 장판 '+z.fieldT+'초 · 둔화 '+pct(z.slow));if(z.bounce)o.push(z.bounce+'명 튕김 ×'+z.bounceDmg);
    return [['효과',o.join(' · ')||'기본 (변화 없음)'],['수치 배율','<b>×'+mul.toFixed(2)+'</b>']];}
  const a=p.am,o=[];if(a.pierce)o.push('관통 +'+a.pierce);if(a.burn)o.push('화상 '+a.burn+'초 (초당 20%)');if(a.expl)o.push(a.expl+'m 폭발 ×'+a.explDmg);if(a.chain)o.push('전이 '+a.chain+'명');if(a.elem)o.push({fire:'화염 · 빙결 적에 증기 폭발',ice:'둔화 30% · 3타 빙결',light:'젖은 적에게 번짐'}[a.elem]);if(a.summon)o.push('처치 시 '+pct(a.summon)+' 소환 (최대 2)');
  return [['효과',o.join(' · ')],['효과 배율','<b>×'+mul.toFixed(2)+'</b>']];}
function drawSide(){const k=calc(),bp=S.bp,gr=D.GRADE[bp.g]||D.GRADE[1],st=S.e.stage,stg={blank:'빈 도면 · 무제한',part:'미완 · 1회',done:'완성 · 1회',myth:'신화 미완 · 보관함'}[st];
  $('kName').innerHTML=`<span style="color:${gr.c}">${gr.n}</span> ${bp.n} <small style="color:var(--km)">${slotName(bp)}</small>`;
  const mul=gr.mul*k.mult,rows=[['도면',stg],['칸',`조각 ${k.K+k.P+k.My} · 그림 ${k.D} · 빈 ${k.E} / ${k.N}`],['등급 배율','×'+gr.mul],['퍼즐 배율',`<b style="font-size:14px">×${k.mult.toFixed(2)}</b>`],['별',k.full?'★'.repeat(k.stars)+'☆'.repeat(3-k.stars):`☆☆☆ (조각 ${pct(k.ratio)} / 80%)`],['점수',`${S.score} → 경험치 ${Math.floor(S.score/100)}`]];
  if(bp.kind==='part')rows.push(...partStats(bp,mul));else{const hp=Object.values(S.cells).filter(v=>v.mat).reduce((a,v)=>a+(M[v.mat].hp||30),0);rows.push(['칸 HP 합',`${hp} × ${k.mult.toFixed(2)} = <b>${Math.round(hp*k.mult)}</b>`],['설치','제작 후 도장 — 놓을 때마다 재료만']);}
  if(S.hinted)rows.push(['힌트','사용함 — ★3 불가']);$('kStat').innerHTML=rows.map(([a,b])=>`<span>${a}</span><span>${b}</span>`).join('');
  const tr=traitsNow();$('kTraits').innerHTML=Object.keys(tr).length?Object.entries(tr).map(([m,lv])=>`<div class="ktr" style="--tc:${M[m].p[2]}">${M[m].n} · <b>${D.TRAIT[m].n} Lv${lv}</b> — ${D.TRAIT[m].d}</div>`).join(''):'<div class="ktr">같은 색 조각을 붙이면 합체 특성이 생겨요</div>';
  const b=$('bCraft');b.disabled=S.custom?false:(!k.full||S.crafted);b.textContent=S.custom?'모양 저장':S.crafted?'제작 완료!':k.full?`제작하기 ★${k.stars} ×${k.mult.toFixed(2)}`:`${k.E}칸 더 채우면 제작`;}
function drawInv(){const box=$('kInv');box.innerHTML='';for(const m in M){if(m==='myth'||(M[m].special&&!G.inv[m]&&m!=='gold'))continue;if(m==='gold'&&!G.inv.gold)continue;const b=document.createElement('button'),cv=document.createElement('canvas');cv.width=cv.height=T;tile(cv.getContext('2d'),0,0,m,T,3);
  b.appendChild(cv);b.insertAdjacentHTML('beforeend',`<span>${M[m].n}</span><b>${G.inv[m]||0}</b>`);b.className=S.mat===m?'on':'';b.disabled=S.bp&&!okMat(m);b.onclick=()=>{S.mat=m;draw();};box.appendChild(b);}}
function drawList(){const es=entries(),rec=G.meta.recs||{};$('kBps').innerHTML=es.map((e,i)=>{const bp=bpOf(e),gr=D.GRADE[bp.g]||D.GRADE[1],r=rec[e.k];
  const tag=e.custom!=null?'커스텀':{blank:'빈 도면',part:'미완 1회',done:'완성 1회',myth:'신화 · 보관함'}[e.stage];const on=S.e&&S.e.k===e.k&&S.e.stage===e.stage&&S.e.ii===e.ii&&S.e.vi===e.vi;
  return `<button class="kbp${on?' on':''}" data-i="${i}" style="--gc:${gr.c}">${r?`<i>${'★'.repeat(r.stars)} ×${r.mult.toFixed(2)}</i>`:''}<b>${bp.n}</b><small>${gr.n} ${slotName(bp)} · ${tag} · ${bp.H}×${bp.Wd}</small></button>`;}).join('');
  [...$('kBps').children].forEach(b=>b.onclick=()=>{load(es[+b.dataset.i]);});}
function drawHead(){const bp=S.bp,gr=D.GRADE[bp.g]||D.GRADE[1],r=(G.meta.recs||{})[S.e.k];$('kHead').innerHTML=`<span class="g" style="background:${gr.c}">${gr.n} ×${gr.mul}</span><b style="font-weight:400">${bp.n}</b><span style="color:var(--km)">${slotName(bp)} · ${bp.H}×${bp.Wd} · ${bp.N}칸</span><span class="rec">${r?'최고 기록 '+'★'.repeat(r.stars)+' ×'+r.mult.toFixed(2):'기록 없음'}</span>`;}
function syncBtns(){const fever=(G.fever||0)>0,full=G.tray.length>=trayCap()||G.pq.length>0;
  $('kPull').innerHTML=fever?`★ 무료 황금 뽑기 (${G.fever})`:`뽑기 · ${M[S.mat].n} 2`;$('kPull').disabled=S.done||full||!okMat(S.mat)||(!fever&&(G.inv[S.mat]||0)<2);
  $('kPull10').innerHTML=`10연 · 18`;$('kPull10').disabled=S.done||fever||full||!okMat(S.mat)||(G.inv[S.mat]||0)<18;$('kDraw').classList.toggle('on',S.draw);$('kDraw').textContent=`✎ 그리기 (${M[S.mat].n} 1)`;$('kDraw').disabled=S.done;
  $('kRot').disabled=!S.sel||S.done;$('kUndo').disabled=!S.hist.length||S.crafted;$('kHint').disabled=S.done;$('kAuto').disabled=S.done;
  const r=(G.meta.recs||{})[S.e.k];$('kRec').style.display=r&&S.e.stage==='blank'&&S.bp.kind==='part'?'':'none';if(r)$('kRec').textContent=`기록으로 제작 ★${r.stars} ×${r.mult.toFixed(2)} · 재료 ${S.bp.N}`;
  const o=odds(),pi=G.pity||0;$('kOdds').innerHTML='확률 '+o.map(q=>`${q.n} <b>${(q.p*100).toFixed(q.p<.05?0:1).replace('.0','')}%</b>`).join(' · ')+` · 10연: 4칸↑ 1개 보장 · 꽝 3연속 → 다음은 4칸↑ (${pi}/3)`;}
function draw(){if(!isOpen()||!G)return;$('kW').classList.toggle('asm',S.tab==='asm');document.querySelectorAll('#kTop .ktab').forEach(b=>b.classList.toggle('on',b.dataset.t===S.tab));drawInv();drawList();
  $('kXp').textContent=`Lv ${G.lv}`;if(S.tab==='asm'){drawAsm();return;}if(!S.bp)return;layout();drawHead();drawBoard();drawTray();drawSide();syncBtns();meter();pvBlue();}
/* ---------- 완성 · 제작 ---------- */
function showDone(anim){const k=calc(),d=$('kDone'),tr=traitsNow();S.done=true;d.innerHTML=`${anim?'<div class="sw"></div>':''}<div class="t">${S.crafted?'제작 완료!':'완성!'}</div><div class="st">${[1,2,3].map(i=>`<i class="${i<=k.stars?'on':''}" style="animation-delay:${i*180}ms">★</i>`).join('')}</div>
  <div class="mu">퍼즐 배율 ×<span id="kMu">1.00</span></div><div class="tc">${Object.entries(tr).map(([m,lv])=>`<div><b>${D.TRAIT[m].n} Lv${lv}</b>${D.TRAIT[m].d}</div>`).join('')||'<div>합체 특성 없음</div>'}</div><div id="kDoneBtns" style="display:flex;gap:6px;margin-top:6px"></div>`;
  d.classList.add('on');const bt=$('kDoneBtns');
  if(!S.crafted){const c=document.createElement('button');c.className='kb gold';c.textContent='제작하기';c.onclick=craft;bt.appendChild(c);const u=document.createElement('button');u.className='kb';u.textContent='↶ 계속 고치기';u.onclick=undo;bt.appendChild(u);}
  else{const a=document.createElement('button');a.className='kb gold';a.textContent=S.e.stage==='blank'?'같은 도면 다시':'다른 도면';a.onclick=()=>{const es=entries();load(es.find(x=>x.k===S.e.k&&x.stage===S.e.stage)||es[0]);};bt.appendChild(a);
    if(S.bp.kind==='part'){const b=document.createElement('button');b.className='kb';b.textContent='무기 조립 →';b.onclick=()=>{S.tab='asm';draw();};bt.appendChild(b);}}
  const t0=performance.now(),go=()=>{const e=$('kMu');if(!e)return;const q=Math.min(1,(performance.now()-t0)/700);e.textContent=(1+(k.mult-1)*q).toFixed(2);if(q<1)requestAnimationFrame(go);};go();
  if(anim){snd(k.stars>=3?'perfect':'done');}drawSide();syncBtns();}
function partFromBoard(k,trOverride){const cnt={},bySym={};for(const v of Object.values(S.cells)){if(!v.mat||v.mat==='myth')continue;if(v.src!=='pre')cnt[v.mat]=(cnt[v.mat]||0)+1;(bySym[v.sym]=bySym[v.sym]||{})[v.mat]=(bySym[v.sym][v.mat]||0)+1;}
  const mats={};for(const s in bySym)mats[s]=Object.entries(bySym[s]).sort((a,b)=>b[1]-a[1])[0][0];if(!mats['#'])mats['#']=mats.G||mats.C||Object.values(mats)[0];
  return {mult:k.mult,stars:k.stars,traits:trOverride||traitsNow(),mats,cost:cnt};}
function consume(){const e=S.e;if(e.ii!=null)G.bpItems.splice(e.ii,1);if(e.vi!=null){G.meta.vault.splice(e.vi,1);hooks.saveMeta();}}
function record(k){if(S.e.stage!=='blank'||S.e.custom!=null)return;const R0=G.meta.recs=G.meta.recs||{},o=R0[S.e.k];if(!o||k.mult>o.mult||k.stars>o.stars){R0[S.e.k]={mult:Math.max(k.mult,o?o.mult:0),stars:Math.max(k.stars,o?o.stars:0)};hooks.saveMeta();}}
function craft(){if(S.custom){G.meta.custom=G.meta.custom||[];G.meta.custom[S.e.custom]=S.custom.slice();hooks.saveMeta();S.custom=null;load(S.e);return;}
  const k=calc();if(!k.full||S.crafted)return;S.crafted=true;const bp=S.bp;record(k);consume();if(k.stars>=3)G.stats.star3=(G.stats.star3||0)+1;
  if(bp.kind==='part'){const info=partFromBoard(k);hooks.onCraftPart(bp.id,bp.g,info);craftFx(bp,info.mats);}
  else{const cells=Object.entries(S.cells).map(([kk,v])=>{const [r,c]=kk.split(',').map(Number);return [r,c,v.sym,v.mat];}),tr=traitsNow();
    const res={bp:bp.src,cells,mult:k.mult*(1+.15*((tr.iron||0)+(tr.stone||0))),stars:k.stars,woodBlob:tr.wood?3:woodBlob(),trait:null};hooks.onCraftStruct(res);}
  hooks.gainXP(S.score/100);snd('craft');showDone(true);draw();window.FX&&FX.craft();}
function woodBlob(){let best=0;const seen={};for(const [k,v] of Object.entries(S.cells)){if(v.mat!=='wood'||seen[k])continue;let n=0;const st=[k];seen[k]=1;while(st.length){const [r,c]=st.pop().split(',').map(Number);n++;for(const [a,b] of [[r+1,c],[r-1,c],[r,c+1],[r,c-1]]){const kk=key(a,b);if(!seen[kk]&&S.cells[kk]&&S.cells[kk].mat==='wood'){seen[kk]=1;st.push(kk);}}}best=Math.max(best,n);}return best;}
function recCraft(){const r=(G.meta.recs||{})[S.e.k];if(!r||S.crafted)return;const N=S.bp.N,mats=[S.mat,...Object.keys(M).filter(m=>okMat(m)&&m!=='gold').sort((a,b)=>(G.inv[b]||0)-(G.inv[a]||0))];
  const have=mats.filter((m,i)=>mats.indexOf(m)===i).reduce((a,m)=>a+(G.inv[m]||0),0);if(have<N){snd('no');float('재료 '+N+'개 필요',null,'#e05a48');return;}
  let need=N;const cost={};for(const m of mats){if(!need)break;const t=Math.min(need,G.inv[m]||0);if(t>0){G.inv[m]-=t;cost[m]=(cost[m]||0)+t;need-=t;}}
  for(const v of Object.values(S.cells))if(!v.mat){v.mat=S.mat;v.src='pre';}S.crafted=true;S.done=true;const main=Object.keys(cost)[0];
  hooks.onCraftPart(S.bp.id,S.bp.g,{mult:r.mult,stars:r.stars,traits:{},mats:{'#':main,B:main,C:main,G:main},cost});craftFx(S.bp,{'#':main});snd('craft');float('기록 ×'+r.mult.toFixed(2)+'로 제작',null,'#ffd23a');showDone(false);draw();}
/* ---------- 조립 탭: 무기 4칸 × 소켓 3 ---------- */
const SI={body:0,muzzle:1,ammo:2,sight:3};
function equipped(){const s=new Set();for(const l of G.loadout)if(l)for(const u of l)if(u)s.add(u);return s;}
function pName(p){const d=D.PI[p.id],gr=D.GRADE[p.g];return {d,gr,t:`${d.n}`,sub:`${gr.n} ${(d.line==='magic'?D.SLOTM:D.SLOTN)[d.slot]} · ★${p.stars} ×${p.mult.toFixed(2)}`};}
function wStats(w){if(!w)return null;return {dmg:w.dmg*(w.mz.pellets||1),rps:w.base.rps,dps:w.dmg*(w.mz.pellets||1)*w.base.rps,res:w.kind==='gun'?w.base.mag:w.base.mana,pierce:w.pierce,chain:w.chain,
  rng:w.rng||0,tOver:w.cap?w.cap/(w.heatPer*w.base.rps):0};}
function drawAsm(){const box=$('kAsm'),eq=equipped(),inv=G.parts.filter(p=>!eq.has(p.uid)),sel=S.psel&&G.parts.find(p=>p.uid===S.psel);
  const wcard=(l,i)=>{const w=G.weapons[i],parts=[0,1,2,3].map(j=>l&&l[j]?GM.partBy(l[j]):null),set=w&&w.set,cand=D.SETS.find(s=>parts[0]&&s.parts[0]===parts[0].id);
    return `<div class="kwpn${S.asel===i?' on':''}" data-w="${i}"><div class="hd"><b>${i+1}</b>${w?w.n:'비어 있음'}${w?` <span style="color:var(--km);margin-left:auto">${w.kind==='gun'?'탄창 '+w.base.mag:'마나 '+w.base.mana.toFixed(1)} · 초당 ${w.base.rps.toFixed(1)}</span>`:''}</div>
    <div class="ksk">${D.SLOTS.map((s,j)=>{const p=parts[j];const lab=(w&&w.line==='magic'?D.SLOTM:D.SLOTN)[s];return p?`<button class="full" data-w="${i}" data-s="${j}" style="--gc:${D.GRADE[p.g].c}">${D.PI[p.id].n}<small>${lab} · ${D.GRADE[p.g].n} ★${p.stars}</small></button>`:`<button data-w="${i}" data-s="${j}">—<small>${lab} 비었음</small></button>`;}).join('')}</div>
    <div class="kset${set?'':' off'}">${set?`세트 「${set.n}」 궁극기 ${D.ULTS.find(u=>u.id===set.ult).n} · 위력 ${pct(w.setPow)}`:cand?`세트 후보 「${cand.n}」: ${cand.parts.map(id=>D.PI[id].n).join(' + ')}`:'세트 없음'}</div>${w&&w.pairs&&w.pairs.length?`<div class="kset">${w.pairs.map(id=>{const q=D.PAIRS.find(x=>x.id===id);return '궁합 「'+q.n+'」 '+q.d;}).join(' · ')}</div>`:''}${w&&w.spirit?`<div class="kset" style="color:${w.spirit.col}">정령: ${w.spirit.n} — ${D.PI[w.spirit.id].f}</div>`:''}</div>`;};
  let diff='';if(sel){const cur=G.weapons[S.asel],slots=(G.loadout[S.asel]||[null,null,null,null]).slice();while(slots.length<4)slots.push(null);slots[SI[D.PI[sel.id].slot]]=sel.uid;const nw=GM.makeWeapon(slots),a=wStats(cur),b=wStats(nw);
    const row=(n,x,y,f)=>{const d=y-(x||0),c=d>1e-6?'up':d<-1e-6?'dn':'';return `<span>${n}</span><span>${x!=null?f(x):'—'} → <b class="${c}">${f(y)}</b></span>`;};
    const pn=pName(sel);diff=`<h3>선택: <span style="color:${pn.gr.c}">${pn.gr.n}</span> ${pn.t}</h3><div class="kst">${partStats({part:pn.d},(pn.d.st?pn.gr.mul*sel.mult:pn.gr.mul*sel.mult)).map(([a2,b2])=>`<span>${a2}</span><span>${b2}</span>`).join('')}
      ${Object.entries(sel.traits).map(([m,lv])=>`<span>특성</span><span>${D.TRAIT[m]?D.TRAIT[m].n:m} Lv${lv}</span>`).join('')}</div>
      <h3>${S.asel+1}번 무기에 끼우면</h3><div class="kst kdiff">${b?row('피해',a&&a.dmg,b.dmg,v=>v.toFixed(1))+row('초당',a&&a.rps,b.rps,v=>v.toFixed(1))+row('초당 피해',a&&a.dps,b.dps,v=>Math.round(v))+row(cur&&cur.kind!==nw.kind?'탄창·마나':nw.kind==='gun'?'탄창':'마나',a&&a.res,b.res,v=>Math.round(v*10)/10)+row('관통',a&&a.pierce,b.pierce,v=>v)+(nw.kind==='gun'?row('사거리',a&&a.rng,b.rng,v=>Math.round(v)+'m')+row('과열까지',a&&a.tOver,b.tOver,v=>v.toFixed(1)+'초'):'')+(nw.set?`<span>세트</span><span style="color:#ffd23a">${nw.set.n} · ${pct(nw.setPow)}</span>`:''):'<span>몸통이 없어 못 쏴요</span><span></span>'}</div>
      <div style="display:flex;gap:6px;margin-top:6px"><button class="kb gold" id="kEq">${S.asel+1}번에 장착</button><button class="kb" id="kDis">분해 (재료 절반)</button></div>`;}
  box.innerHTML=`<div><h3>무기 칸 — 눌러서 고르기 · 소켓 누르면 빼기</h3>${G.loadout.map((l,i)=>wcard(l,i)).join('')}<p style="font-size:11px;color:var(--km)">한 파츠는 한 무기에만. 몸통 · 총열 · 탄창(마법은 자루 · 헤드 · 코어)이 세트와 같으면 궁극기(Q). 조준점 · 정령은 세트와 상관없어요. 위력 = 세 파츠 중 가장 낮은 등급.</p></div>
   <div><h3>보유 파츠 ${inv.length}</h3><div class="kparts">${inv.map(p=>{const n=pName(p);return `<button class="kpart${S.psel===p.uid?' on':''}" data-u="${p.uid}" style="--gc:${n.gr.c}">${n.t}<small>${n.sub}</small></button>`;}).join('')||'<span style="color:var(--km);font-size:12px">없음 — 도면 제작 탭에서 만들어요</span>'}</div>${diff}</div>`;
  box.querySelectorAll('.kwpn').forEach(e=>e.onclick=()=>{S.asel=+e.dataset.w;drawAsm();});
  box.querySelectorAll('.ksk button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const i=+b.dataset.w,j=+b.dataset.s;S.asel=i;const l=G.loadout[i];if(!l||!l[j]){drawAsm();return;}
    if(j===0&&G.loadout.filter(x=>x&&x[0]).length<=1){snd('no');tip2('마지막 몸통은 못 빼요 — 무기가 하나는 있어야 해요');return;}l[j]=null;if(!l.some(Boolean))G.loadout[i]=null;applyLoadout();snd('undo');});
  box.querySelectorAll('.kpart').forEach(b=>b.onclick=()=>{S.psel=S.psel===b.dataset.u?null:b.dataset.u;drawAsm();});
  if(sel){$('kEq').onclick=()=>{const l=G.loadout[S.asel]=G.loadout[S.asel]||[null,null,null,null];l[SI[D.PI[sel.id].slot]]=sel.uid;S.psel=null;applyLoadout();snd('merge');tip('asm','몸통 · 총열 · 탄창을 세트대로 맞추면 Q 궁극기가 열려요.');};
    $('kDis').onclick=()=>{const back={};for(const m in sel.cost){const n=Math.floor(sel.cost[m]/2);if(n>0){G.inv[m]=(G.inv[m]||0)+n;back[m]=n;}}G.parts=G.parts.filter(p=>p!==sel);S.psel=null;snd('undo');tip2('분해: '+(Object.entries(back).map(([m,n])=>M[m].n+' '+n).join(', ')||'돌려받을 재료 없음'));draw();};}}
function tip2(t){const e=$('kTip');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',2600);if(S.tab==='asm'){$('kAsm').prepend(Object.assign(document.createElement('div'),{className:'ktr',textContent:t}));}}
function applyLoadout(){GM.rebuildWeapons();let c=G.cur;if(!G.weapons[c])c=G.weapons.findIndex(Boolean);if(c>=0)GM.equip(c);hooks.onAssemble&&hooks.onAssemble();draw();}
/* ---------- 미리보기 (작업대 무대) ---------- */
let PV=null;
function initPV(){const cv=$('kPv');const st=VXB.Stage(cv,{yaws:[-.35,0,.35]});PV={st,last:performance.now()};const loop=()=>{requestAnimationFrame(loop);if(!isOpen()||S.tab!=='make')return;const n=performance.now(),dt=Math.min(.05,(n-PV.last)/1000);PV.last=n;st.yaw=Math.sin(n*.0006)*.5;st.tick(dt);};loop();}
const PVM={wood:'wood',stone:'stone',iron:'iron',steel:'steel',copper:'copper',mana:'mana',rune:'rune',wtree:'leaf2',alloy:'alloy',lava:'lava',mirror:'mirror',seed:'seed',bomb:'dark',gold:'gold',myth:'gemR'};
function pvBlue(){if(!PV||S.crafted||!S.bp)return;const key=S.e.k+':'+Object.values(S.cells).map(c=>c.mat||'').join(',');if(PV.key===key)return;PV.key=key;const nr=S.bp.H;
  const m={id:'bp',t:Math.min(4,S.bp.g),len:S.bp.Wd/16,kind:'gun',b:P=>{const c=P.c;for(const [kk,cl] of Object.entries(S.cells)){const [r,cc]=kk.split(',').map(Number),D2='BRTL'.includes(cl.sym)?.6:1;
    P.box(cc*c,(nr-1-r)*c,-c*.5*D2,(cc+1)*c,(nr-r)*c,c*.5*D2,cl.mat?PVM[cl.mat]||'iron':'gemB',cl.mat?null:0);}}};PV.st.show(m);}
// 화기 파츠: 지금 든 총(없으면 기본 소총)에 그 파츠를 끼운 설계 3D · 정령: 정령 모델
function gunIds(p){const cw=G.weapons[G.cur],o={body:'rifle',muzzle:'barrel',ammo:'ap',sight:'iron'};if(cw&&cw.vm)for(const k in cw.vm)if(cw.vm[k])o[k]=cw.vm[k];o[p.slot]=p.id;return o;}
function craftFx(bp,mats){if(!PV)return;let sm=null;if(bp.part&&bp.part.line==='gun'&&window.GUN3D)sm=VX.gunStage(gunIds(bp.part),bp.g);else if(bp.part&&bp.part.sp)sm=VX.spiritStage(bp.id,bp.g);else if(bp.part&&bp.part.st)sm=VX.stageModel(GM.bodyModel(bp.id,bp.g),Math.min(5,bp.g),mats);
  else if(bp.part){const a=VX.ATT[bp.id],u=.6;sm=a?{id:'att',t:Math.min(5,bp.g),len:u*.6,kind:a[2]==='gun'?'gun':'staff',b:P=>a[0](P,u)}:{id:'core',t:Math.min(5,bp.g),len:.2,kind:'staff',b:P=>{const mm={ap:'silver',incend:'fire',explo:'gemR',shock:'tritium',fire:'fire',ice:'gemB',bolt:'amethyst',summonc:'life'}[bp.id]||'gemB';P.ell(0,.1,0,.06,.08,.06,mm);P.glow(0,.1,0,mm,.2);}};}
  if(sm)PV.st.upgrade(sm);const gr=D.GRADE[bp.g]||D.GRADE[1],ban=$('kBan');ban.textContent=gr.n+' '+bp.n+' 제작!';ban.style.color=gr.c;ban.classList.remove('go');void ban.offsetWidth;ban.classList.add('go');}
/* ---------- 소리 ---------- */
let AC=null;const tone=(f,d,v,type,when)=>{if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+(when||0);o.type=type||'square';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);};
function snd(k){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}}
  ({place:()=>{tone(330,.06,.06);tone(495,.08,.05,'square',.05);},draw:()=>tone(260,.05,.04),no:()=>tone(110,.12,.06,'sawtooth'),rot:()=>tone(620,.03,.03),
   pull:()=>[0,1].forEach(i=>tone(500+i*120,.05,.04,'square',i*.05)),pull4:()=>[0,1,2,3].forEach(i=>tone(520+i*130,.06,.05,'square',i*.05)),gold:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.12,.06,'triangle',i*.06)),
   line:()=>[523,659,784].forEach((f,i)=>tone(f,.1,.06,'square',i*.06)),merge:()=>{tone(220,.12,.08,'triangle');tone(440,.1,.05,'square',.07);},big:()=>{tone(165,.2,.1,'triangle');[440,554,659].forEach((f,i)=>tone(f,.1,.05,'square',.11+i*.05));},
   fever:()=>[523,659,784,1046,784,1046].forEach((f,i)=>tone(f,.09,.05,'square',i*.07)),done:()=>[392,523].forEach((f,i)=>tone(f,.14,.06,'square',i*.1)),
   perfect:()=>[523,659,784,1046,1318].forEach((f,i)=>tone(f,.16,.06,'square',i*.08)),craft:()=>tone(196,.25,.07,'triangle'),undo:()=>tone(300,.05,.03,'triangle')}[k]||(()=>{}))();}
/* ---------- 연결 ---------- */
document.querySelectorAll('#kTop .ktab').forEach(b=>b.onclick=()=>{S.tab=b.dataset.t;if(S.tab==='asm')tip('asm','파츠를 눌러 고르고 장착 — 바뀌는 수치가 바로 보여요.');draw();});
$('kPull').onclick=()=>pull(1);$('kPull10').onclick=()=>pull(10);$('kDraw').onclick=()=>{S.draw=!S.draw;S.sel=null;draw();};$('kRot').onclick=rotSel;$('kUndo').onclick=undo;$('kHint').onclick=()=>hint(true);$('kAuto').onclick=autoFill;$('kRec').onclick=recCraft;
$('bCraft').onclick=()=>{if(S.custom)return craft();if(!S.crafted&&calc().full)craft();};$('kClose').onclick=()=>close();
addEventListener('resize',()=>{if(isOpen()&&S.tab==='make'&&S.bp){layout();drawBoard();drawTray();PV&&PV.st.size();}});
function isOpen(){return root.classList.contains('on');}
function open(g,h){G=g;hooks=h;G.tray=G.tray||[];G.hold=G.hold||[];G.pq=G.pq||[];G.fever=G.fever||0;root.classList.add('on');if(!PV)initPV();PV.st.size();const es=entries();
  if(!S.e||!es.some(e=>e.k===S.e.k&&e.stage===S.e.stage&&e.ii===S.e.ii&&e.vi===S.e.vi)){if(es[0])load(es[0]);}else draw();}
function close(){root.classList.remove('on');ghost=null;S.hint=null;hooks&&hooks.onClose&&hooks.onClose();}
function editCustom(){if(S.e&&S.e.custom!=null){S.custom=S.bp.rows.map(r=>r.padEnd(7,'.').slice(0,7));while(S.custom.length<7)S.custom.push('.......');draw();}}
/* 시험용: 1칸 조각으로 끝까지 채우기 (뽑기 비용 없이) */
function solve(useDraw){for(const [k,cl] of Object.entries(S.cells)){if(cl.mat)continue;const [r,c]=k.split(',').map(Number),m=okMat(S.mat)&&(G.inv[S.mat]||0)>0?S.mat:Object.keys(M).find(x=>okMat(x)&&x!=='gold'&&(G.inv[x]||0)>0);if(!m)continue;
  if(useDraw){S.mat=m;paint(r,c);}else{G.tray.unshift({id:S.pid++,cells:[[0,0]],size:1,mat:m,paid:m});place({from:'tray',i:0},r,c);}}return calc();}
return {open,close,isOpen,load,entries,calc,solve,S,editCustom,pull,place,evalPlace,groups,undo,hint,autoFill,recCraft,setTab:t=>{S.tab=t;draw();},setTimer:t=>{$('kTimer').textContent=t;}};})();
