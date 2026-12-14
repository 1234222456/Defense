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
.kpart.on{border-color:var(--kg);border-left-color:var(--gc)}.kpart small{display:block;color:var(--km);font-size:10px}
.kpic{display:block;width:72px;height:48px;image-rendering:pixelated;margin:1px auto 2px;background:#0b0810}
.ksk .kpic{width:100%;max-width:96px;height:auto;aspect-ratio:3/2}
.kchips{display:flex;gap:3px;margin-bottom:4px}.kchips button{flex:1;background:var(--k2);color:var(--km);border:2px solid var(--k3);font:inherit;font-size:12px;padding:3px 0;cursor:pointer}.kchips button.on{color:var(--kt);border-color:var(--kg)}
.krl{font-size:10.5px;color:var(--km);margin:5px 0 2px}.kg4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}.kg4.k3{grid-template-columns:repeat(3,minmax(0,1fr))}
.kti{position:relative;background:var(--k2);border:2px solid transparent;border-bottom:3px solid var(--gc);color:var(--kt);font:inherit;font-size:10px;padding:2px 1px 3px;cursor:pointer;display:flex;flex-direction:column;align-items:center;min-width:0}
.kti img{width:100%;max-width:60px;aspect-ratio:3/2;image-rendering:pixelated;display:block}.kti span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.kti.on{border-color:var(--kg);border-bottom-color:var(--gc)}.kti.no{border-bottom-color:transparent}.kti.no img{filter:brightness(0) opacity(.35)}.kti.no span{color:#5e5268}
.kti em{position:absolute;top:1px;right:2px;font-style:normal;font-size:9px;background:var(--k0);border:1px solid var(--k3);padding:0 3px;line-height:1.3}.kti i{position:absolute;left:3px;right:3px;bottom:1px;height:3px;background:var(--kg)}
.kleg{font-size:10px;color:var(--km);margin-top:6px;line-height:1.5}
.kgr{display:flex;gap:2px;margin:4px 0 0}.kgr button{flex:1;min-width:0;background:var(--k2);border:2px solid var(--k3);color:var(--km);font:inherit;font-size:10px;padding:2px 0;cursor:pointer;white-space:nowrap;overflow:hidden}.kgr button.on{border-color:var(--gc);color:var(--kt)}.kgr button:disabled{opacity:.3;cursor:default}
.kmore{display:block;background:none;border:0;border-top:2px solid var(--k3);color:var(--km);font:inherit;font-size:11.5px;text-align:left;width:100%;padding:4px 0;margin-top:4px;cursor:pointer}
.ksk button.on{border-color:var(--kg)}.kcur{display:flex;align-items:center;gap:8px;background:var(--k2);padding:4px 6px;margin-bottom:6px;font-size:12px}.kcur .kpic{width:60px;height:40px;margin:0}.kcur .kb{margin-left:auto}
#bench .kw.asm #kLeft{display:none}#bench .kw.asm #kAsm{grid-column:1/-1}.kdiff{font-size:12px}.kdiff .up{color:#6ae07c}.kdiff .dn{color:#e05a48}
@media (max-height:460px) and (min-width:600px){#bench .kw{grid-template-columns:172px minmax(0,1fr) 184px}.kti{font-size:9px}.kti img{max-width:46px}.krl{margin:3px 0 1px}.kgr small{display:none}#kTop{padding:2px 8px;gap:6px}#kTop h1{font-size:14px}.ktab{padding:2px 8px;font-size:12px}
 .kb{min-height:30px;padding:2px 7px;font-size:11.5px}#kLeft,#kRight{padding:5px}#kMid{padding:4px;gap:3px}.kpc{width:46px;height:46px}.kpc canvas{max-width:42px;max-height:42px}#kHead{font-size:12px}
 #kMid{display:grid;grid-template-columns:minmax(0,1fr) 236px;grid-template-rows:auto auto minmax(0,1fr)}#kHead,#kMeter{grid-column:1/-1}#kBoardWrap{grid-row:3}
 #kCtl{grid-row:3;flex-direction:column;align-items:stretch;justify-content:flex-start;overflow:auto;gap:4px}#kTray{flex-wrap:wrap;justify-content:center}#kBtns .kb{flex:1 1 30%}#kHead .rec{display:none}
 #kPv{aspect-ratio:16/8}.kst{font-size:11px}#bCraft{min-height:36px;font-size:13px}#kOdds{font-size:9.5px}.kbp{padding:2px 5px;font-size:11px}.kbp small{font-size:9.5px}#kAsm{grid-template-columns:1fr 1fr;padding:6px;gap:6px}#kBtns{max-width:none}}
@media (max-width:600px){#bench{overflow:auto}.kw.asm #kLeft{display:none}#kTop{flex-wrap:wrap;gap:6px}#kTop h1{white-space:nowrap;font-size:15px}.ktab{white-space:nowrap;padding:3px 8px}#kTimer{order:5;width:100%;text-align:center}#kXp{display:none}#kClose{min-height:30px}#bench .kw{display:block;height:auto}#kLeft{max-height:30vh}#kMid{min-height:70vh}#kBoardWrap{min-height:40vh}#kRight{border:0;border-top:2px solid var(--k3)}#kAsm{display:block}}
#kTop{gap:10px;padding:6px 12px}#kTop h1{margin-right:6px}
.ktab{display:grid;grid-template-columns:auto auto;grid-template-rows:auto auto;column-gap:9px;align-items:center;text-align:left;padding:5px 16px 5px 8px;background:#1a1220;color:#b9aec2;border:2px solid #3a2a44;border-bottom:3px solid #3a2a44;min-width:178px;white-space:nowrap}
.ktab i{grid-row:1/3;font-style:normal;width:26px;height:26px;line-height:22px;text-align:center;border:2px solid #4e3a5a;font-size:14px;color:#9a8ca6}
.ktab b{font-weight:400;font-size:15px;color:#e8e0ea;line-height:1.25}.ktab small{font-size:10.5px;color:#8a7c96;line-height:1.2}
.ktab.on{background:#2e2238;color:#fff;border-color:#6a5478;border-bottom-color:var(--kg)}.ktab.on i{background:var(--kg);color:#1a1006;border-color:var(--kg)}.ktab.on small{color:#b9aec2}
.karr{color:#5e5268;font-size:20px;margin:0 -4px}#kHelp{margin-left:auto;min-width:34px;font-size:15px}#kHelp+#kClose{margin-left:0}
@media (max-height:460px){.ktab{min-width:0;padding:3px 10px 3px 6px;grid-template-rows:auto}.ktab small{display:none}.ktab i{grid-row:auto;width:20px;height:20px;line-height:16px;font-size:12px}.ktab b{font-size:13px}#kTop{gap:6px;padding:3px 8px}}
`;document.head.appendChild(css);
root.innerHTML=`<div class="kw" id="kW">
<div id="kTop"><h1>작업대</h1><button class="ktab on" data-t="make"><i>1</i><b>도면 제작</b><small>조각으로 파츠 만들기</small></button><span class="karr">›</span><button class="ktab" data-t="asm"><i>2</i><b>무기 조립</b><small>파츠 끼워 무기 완성</small></button><span id="kTimer"></span><span id="kXp"></span><button id="kHelp" class="kb" title="처음 하는 법">?</button><button id="kClose" class="kb">닫기<span class="only-pc"> (Tab)</span></button></div>
<div id="kLeft"><div id="kBps"></div></div>
<div id="kMid"><div id="kStore"><span class="sl">재료</span><div class="kinv" id="kInv"></div><button class="kb" id="kStashB"></button><button class="kb" id="kPartsB"></button></div><div id="kHead"></div><div id="kMeter"><span class="cb"></span><div class="bar"><i></i></div><span class="fv">FEVER ×2 · 무료 황금 뽑기</span></div>
 <div id="kBoardWrap"><canvas id="kBoard"></canvas><div id="kTag"></div><div id="kCap"></div><div id="kDone"></div><div id="kTip"></div></div>
 <div id="kCtl"><div id="kTray"></div><span id="kQ"></span><div id="kBtns">
  <button class="kb gold" id="kPull"></button><button class="kb" id="kDraw">✎ 그리기</button><button class="kb" id="kRot" title="회전 (R 키 · 오른쪽 클릭)">⟳ 회전</button><button class="kb" id="kUndo" title="되돌리기 (Ctrl+Z)">↶ 되돌리기</button><button class="kb" id="kHint">💡 힌트</button><button class="kb" id="kAuto">자동 채우기</button><button class="kb" id="kRec">기록으로 제작</button></div>
  <div id="kOdds"></div></div></div>
<div id="kRight"><div id="kPvWrap"><canvas id="kPv"></canvas><div id="kBan"></div></div><div class="kgr" id="kGr"></div><h3 id="kName"></h3><div id="kBig"></div><div class="kst" id="kStat"></div><button class="kmore" id="kMore"></button><h3 id="kTrH">합체 특성</h3><div id="kTraits"></div><button id="bCraft" disabled></button></div>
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
  const b=D.BPI[e.id];return mk({id:e.id,n:b.n,g:1,tg:b.g,kind:'struct',rows:b.rows,place:b.place,src:b,req:b.req,d:b.d});}
function mk(bp){bp.cells=[];bp.rows.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch!=='.')bp.cells.push([r,c,ch]);}));bp.N=bp.cells.length;bp.H=bp.rows.length;bp.Wd=Math.max(...bp.rows.map(r=>r.length));return bp;}
const slotName=bp=>bp.kind==='struct'?'건물':(bp.line==='magic'?D.SLOTM:D.SLOTN)[bp.slot];
function okMat(m,bp){bp=bp||S.bp;if(!M[m]||m==='myth')return false;if(bp&&bp.kind==='struct')return D.COMMON.includes(m)||(M[m].special&&m!=='gold')||m==='gold'||!!(bp.useM&&bp.useM.has(m));if(m==='gold')return true;if(bp&&bp.useM)return bp.useM.has(m);return !M[m].special;}
/* 칸 규칙 (D.REQ): 기관부·총열·탄두·룬 같은 칸은 정해진 재료만. 신화 칸 = 열화우라늄 / 별핵 */
function cellReq(cl){return S.bp&&cl?D.REQ(S.bp,cl.sym,cl.myth):null;}
function cellOk(m,cl){if(!okMat(m))return false;if(m==='gold')return !cl.myth;const L=cellReq(cl);return !L||L.includes(m);}
const reqTxt=cl=>{const L=cellReq(cl);return (D.SYMN[cl.myth?'myth':cl.sym]||'이 칸')+': '+(L?L.filter(x=>x!=='alloy'||G.hyb).map(x=>M[x].n).join('·'):'');};
const PRE={gun:['iron','steel','copper','wood'],magic:['mana','rune','wood','oak'],struct:['wood','stone','iron']};
function load(e){const bp=bpOf(e);S.cat=null;/* 칩은 고른 도면의 분류를 따라감 */Object.assign(S,{e,bp,cells:{},pieces:[],hist:[],done:false,crafted:false,hinted:false,combo:0,miss:0,fx:0,fxTotal:0,score:0,lines:0,sel:null,custom:null,idle:0,hint:null,res:null});
  for(const [r,c,ch] of bp.cells)S.cells[key(r,c)]={sym:ch,mat:null,src:null,pid:0};
  if(bp.kind==='part'){if(e.g>=5)for(const [r,c] of D.mythCells(bp.rows,bp.id)){const cl=S.cells[key(r,c)];if(cl)cl.myth=true;}bp.useM=new Set();for(const cl of Object.values(S.cells))(D.REQ(bp,cl.sym,cl.myth)||[]).forEach(m=>bp.useM.add(m));}
  else if(bp.req){bp.useM=new Set();for(const L of Object.keys(bp.req).map(s=>D.REQ(bp,s)))L.forEach(m=>bp.useM.add(m));}
  if(e.stage==='done'||e.stage==='part'||e.stage==='myth'){const pool=PRE[bp.kind==='struct'?'struct':bp.line],all=bp.cells,want=e.stage==='done'?all.length:Math.round(all.length*.4);let n=0;
    const st=all[Math.floor(R()*all.length)],q=[[st[0],st[1]]],seen={};
    while(q.length&&n<want){const [r,c]=q.splice(Math.floor(R()*q.length),1)[0],k=key(r,c);if(seen[k]||!S.cells[k])continue;seen[k]=1;const cl=S.cells[k];if(!cl.mat&&(!cl.myth||e.stage==='done')){const L=cellReq(cl),pp=L?pool.filter(m=>L.includes(m)):pool;cl.mat=pp.length?pp[Math.floor(R()*pp.length)]:L[0];cl.src='pre';}n++;
      for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([r+dr,c+dc]);}}
  if(!okMat(S.mat))S.mat=bp.kind==='struct'?'wood':[...bp.useM].filter(m=>m!=='alloy').sort((a,b)=>(D.MTIER[a]||0)-(D.MTIER[b]||0)||(G.inv[b]||0)-(G.inv[a]||0))[0]||'iron';if(PV)PV.key=null;$('kDone').classList.remove('on');draw();tip('open','조각을 뽑아 도면에 끌어 놓아요. 오른쪽 위에 색 점이 있는 칸은 그 재료만 들어가요. 같은 색끼리 붙이면 합체 → 특성!');if(isFull())showDone(false);}
/* ---------- 조각 뽑기 (6장) ---------- */
const SH={1:[[[0,0]]],2:[[[0,0],[0,1]]],3:[[[0,0],[0,1],[0,2]],[[0,0],[1,0],[1,1]]],4:D.SHAPES[4],
 5:[[[0,0],[0,1],[1,0],[1,1],[2,0]],[[0,0],[0,2],[1,0],[1,1],[1,2]],[[0,0],[1,0],[2,0],[2,1],[2,2]],[[0,0],[0,1],[0,2],[1,1],[2,1]],[[0,1],[1,0],[1,1],[1,2],[2,1]]]};
const STASH=40,trayCap=()=>5+(G.cards.bench||0)+(G.meta.u.tray?1:0),holdCap=()=>1+(G.meta.u.hold?1:0);
const FULLP=[0,.03,.02,.015,.007,.0035];
/* 재료 등급별 뽑기: 기본 3개 → 3·4칸 / 중급 2개 → 2·3칸 / 상급 1개 → 1·2칸 / 최상급(열화우라늄·별핵·마도합금)은 뽑기 없음 */
const mTier=m=>D.MTIER[m]||0,gT=m=>D.GTIER[Math.min(2,mTier(m||S.mat))],canPull=m=>mTier(m||S.mat)<3;
function odds(){const L=G.cards.luck||0,fp=FULLP[(S.bp&&S.bp.g)||1]||.03,f=.35-.03*L,q4=.20+.03*L,k=gT().k;return [{k:0,p:f,fail:1,n:'실패'},{k:k[0],p:1-f-q4-fp,n:k[0]+'칸'},{k:k[1],p:q4,big:1,n:k[1]+'칸'},{k:0,p:fp,full:1,n:'완성형 파츠'}];}
function shape(k){const l=SH[k];let c=l[Math.floor(R()*l.length)];for(let i=Math.floor(R()*4);i--;)c=rot(c);return norm(c);}
function special(){if(!S.bp||S.bp.kind!=='struct')return null;for(const s of D.SPECIALS){const lv=G.cards['p_'+s]||0;if(lv&&R()<[0,.1,.15,.2][lv])return s;}return null;}
function roll(fever){let o;if((G.pity||0)>=3)o={k:gT().k[1],big:1,n:'천장'};else{let x=R();for(const q of odds()){if((x-=q.p)<0){o=q;break;}}o=o||odds()[1];}
  if(o.fail)G.pity=(G.pity||0)+1;else G.pity=0;
  if(o.fail)return {id:S.pid++,cells:[],size:0,fail:true,mat:S.mat,paid:S.mat};
  if(o.full)return {id:S.pid++,cells:S.bp.cells.map(c=>[c[0],c[1]]),size:S.bp.cells.length,full:true,gold:true,mat:S.mat,paid:S.mat};
  const gold=!!fever;return {id:S.pid++,cells:shape(o.k),size:o.k,big:!!o.big,gold,mat:gold?'gold':special()||S.mat,paid:S.mat};}
/* 완성형 파츠: 지금 고른 도면을 바로 완성품으로 (퍼즐 배율 ×1.2 · 별 2개, 도면은 안 씀) */
function giveFull(){const bp=S.bp,m=S.mat,hi=(bp.g||1)>=4,fm=hi?1.4:1.2,fs=hi?3:2;if(bp.kind==='part'){const mats={};for(const c of bp.cells){const L=D.REQ(bp,c[2],false);mats[c[2]]=!L||L.includes(m)?m:L[0];}if(!mats['#'])mats['#']=m;hooks.onCraftPart(bp.id,bp.g,{mult:fm,stars:fs,traits:{},mats,cost:{}});}
  else{const cells=bp.cells.map(c=>{const L=D.REQ(bp,c[2]);return [c[0],c[1],c[2],!L||L.includes(m)?(L||okMat(m)?m:'wood'):L[0]];});hooks.onCraftStruct({bp:bp.src,cells,mult:fm,stars:fs,woodBlob:m==='wood'?3:0,trait:null});}}
function pull(n,quiet){if((S.done&&!quiet)||!S.bp||S.custom)return;const fever=(G.fever||0)>0;if(fever&&n>1)return;const cost=n===10?gT().c10:gT().c1,say=(t)=>quiet?gMsg(t):float(t,null,'#e05a48');
  if(G.tray.length+G.pq.length+n>STASH){snd('no');say('조각 보관함이 가득 ('+STASH+') — 놓거나 분해해요');return;}
  if(!okMat(S.mat)){snd('no');say(M[S.mat].n+'은(는) 이 도면에 못 써요');return;}
  if(!canPull()){snd('no');say(M[S.mat].n+'은(는) 뽑기 없이 그리기로만 써요');return;}
  if(!fever&&(G.inv[S.mat]||0)<cost){snd('no');say(M[S.mat].n+' 부족 (필요 '+cost+' · 보유 '+(G.inv[S.mat]||0)+')');return;}
  if(fever)G.fever--;else G.inv[S.mat]-=cost;const res=[];for(let i=0;i<n;i++)res.push(roll(fever));
  if(n===10&&!res.some(p=>p.big||p.full)){const p=res[9],k=gT().k[1];Object.assign(p,{size:k,big:true,fail:false,full:false,gold:!!fever,mat:fever?'gold':S.mat,cells:shape(k)});}
  G.pq.push(...res.filter(p=>!p.fail&&!p.full));res.filter(p=>p.full).forEach(giveFull);fillTray();if(!quiet){capsule(res);snd(res.some(p=>p.gold)?'gold':res.some(p=>p.big)?'pull4':'pull');}S.idle=0;draw();if(!quiet)window.FX&&FX.pull(res,G.tray);return res;}
function fillTray(){while(G.pq.length&&G.tray.length<trayCap())G.tray.push(G.pq.shift());}
const capCol=p=>p.gold||p.full?'#ffd23a':p.fail?'#8a8290':p.size===3?'#4aa3ff':'#b77cff';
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
function evalPlace(p,ar,ac){const abs=p.cells.map(([r,c])=>[ar+r,ac+c]),keys=abs.map(([r,c])=>key(r,c));for(const k of keys){const cl=S.cells[k];if(!cl||cl.mat||!cellOk(p.mat,cl))return {ok:false};}if(!okMat(p.mat))return {ok:false};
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
  const [cr,cc]=ev.abs[0];if(ev.lines.length){sweep(ev.lines);if(!window.FX)snd('line');float((ev.tag.split(' · ')[0])+' +'+refund+' '+M[p.paid].n,[cr,cc],'#ffd23a');tip('line','줄 하나를 조각으로 꽉 채우면 재료 1개 환급 + 점수!');}
  if(ev.merge){mergeFx(ev.mine,ev.big);snd(ev.big?'big':'merge');tip('merge','같은 색 조각이 닿으면 합체! Lv이 오를수록 그 색 특성이 세져요.');}
  if(!ev.effects&&!window.FX)snd('place');if(ev.score)float('+'+ev.score,[cr+1,cc],ev.effects?'#ffd23a':'#fff',ev.effects?Math.min(34,14+Math.log10(ev.score)*5):0);praise(prev.combo,S.combo);
  if(fev){window.FX?FX.slam('피버!','#ffd23a'):praiseTxt('FEVER!','#ffd23a');snd('fever');tip('fever','피버! 다음 뽑기 3번 무료 · 전부 황금 조각 · 점수 ×2');}
  window.FX&&FX.drop(ev.abs,p.mat,ev.lines,ev.effects?S.combo:0,ev.merge?ev.mine:null);draw();if(isFull()){window.FX&&FX.full&&FX.full();showDone(true);}return true;}
function paint(r,c){const cl=S.cells[key(r,c)],m=S.mat;if(!cl||cl.mat||S.done)return;if(!cellOk(m,cl)){snd('no');float(reqTxt(cl),[r,c],'#e05a48');return;}if((G.inv[m]||0)<1){float(M[m].n+' 부족',[r,c],'#e05a48');snd('no');return;}
  G.inv[m]--;cl.mat=m;cl.src='draw';S.hist.push({t:'draw',keys:[key(r,c)],mats:[m]});S.idle=0;if(window.FX&&FX.tok)FX.tok([[r,c,m]],streak());else snd('draw');draw();if(isFull()){window.FX&&FX.full&&FX.full();showDone(true);}}
/* 연달아 칠한 칸 수 (0.6초 쉬면 처음부터): 톡 소리가 칸마다 반음씩 올라감 */
const PK={n:0,t:0};function streak(){const t=performance.now();PK.n=t-PK.t<600?PK.n+1:0;PK.t=t;return PK.n;}
let autoArm=0;
function autoFill(){if(S.done)return;const empty=Object.entries(S.cells).filter(([,v])=>!v.mat);if(!empty.length)return;
  const stock=Object.assign({},G.inv),plan=[],miss={};let sub=0;
  for(const [k,cl] of empty){const L=(cellReq(cl)||Object.keys(M).filter(x=>okMat(x))).filter(x=>x!=='gold');let m=null;
    if(L.includes(S.mat)&&(stock[S.mat]||0)>0)m=S.mat;else{m=L.filter(x=>(stock[x]||0)>0).sort((a,b)=>(D.MTIER[a]||0)-(D.MTIER[b]||0)||(stock[b]||0)-(stock[a]||0))[0]||null;if(m&&L.includes(S.mat))sub++;}
    if(!m){const nm=L.filter(x=>x!=='alloy')[0]||L[0];miss[nm]=(miss[nm]||0)+1;continue;}stock[m]--;plan.push([k,cl,m]);}
  const missT=Object.entries(miss).map(([m,n])=>M[m].n+' '+n).join(' · ');
  if(sub&&Date.now()-autoArm>4000){autoArm=Date.now();snd('no');float(M[S.mat].n+' 부족 — '+sub+'칸은 다른 재료가 들어가요',null,'#e05a48');setTimeout(()=>float('한 번 더 누르면 채워요',null,'#ffd23a'),650);return;}autoArm=0;
  if(!plan.length){snd('no');float(missT?missT+' 부족':'재료가 없어요',null,'#e05a48');return;}
  const h={t:'draw',keys:[],mats:[]};for(const [k,cl,m] of plan){G.inv[m]--;cl.mat=m;cl.src='draw';h.keys.push(k);h.mats.push(m);}
  S.hist.push(h);if(window.FX&&FX.tok)FX.tok(h.keys.map((k,j)=>{const [r,c]=k.split(',').map(Number);return [r,c,h.mats[j]];}),0,1);else snd('draw');{const u={};h.mats.forEach(m=>u[m]=(u[m]||0)+1);float('사용: '+Object.entries(u).map(([m,n])=>M[m].n+' '+n).join(' · '),null,'#8fd8ff');}if(missT)setTimeout(()=>float('못 채움: '+missT+' 부족',null,'#e05a48'),700);draw();if(isFull()){window.FX&&FX.full&&FX.full();showDone(true);}}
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
  if(m==='wood'||m==='oak'||m==='starw'){for(const y of (m==='oak'?[3,6,9,12]:[4,9,13]))for(let i=2;i<s-2;i++)if(h(i,y)>.3)px(i,y,p[0]);px(Math.floor(h(1,1)*8)+4,6,p[3]);if(m==='oak')for(const [i,j] of [[5,8],[6,8],[5,9]])px(i,j,p[0]);if(m==='starw'){for(const [i,j] of [[4,4],[11,6],[6,11],[12,12]]){px(i,j,'#fff');px(i+1,j,p[3]);px(i-1,j,p[3]);px(i,j+1,p[3]);px(i,j-1,p[3]);}}}
  else if(m==='stone'){for(let i=2;i<s-2;i++)for(let j=2;j<s-2;j++){const v=h(i,j);if(v>.9)px(i,j,p[2]);else if(v<.07)px(i,j,p[0]);}for(let k=0;k<5;k++)px(5+k,8+(k%2),p[0]);}
  else if(m==='iron'||m==='bomb'){for(const [i,j] of [[3,3],[s-4,3],[3,s-4],[s-4,s-4]]){px(i,j,p[3]);px(i+1,j+1,p[0]);}if(m==='bomb')for(let i=2;i<s-2;i++){px(i,7,p[3]);px(i,8,p[3]);}}
  else if(m==='steel'||m==='mirror'||m==='gold'){for(let k=0;k<8;k++)px(4+k,11-k,p[3]);for(let k=0;k<5;k++)px(8+k,12-k,p[2]);if(m==='gold'){px(4,4,'#fff');px(3,4,p[3]);px(5,4,p[3]);px(4,3,p[3]);px(4,5,p[3]);}}
  else if(m==='copper'){for(const y of [4,7,10,13])for(let i=2;i<s-2;i++)px(i,y,(i+y)%3?p[2]:p[3]);}
  else if(m==='mana'||m==='alloy'||m==='myth'){const c=s/2;for(let j=3;j<s-3;j++){const w=Math.max(0,4-Math.abs(j-c+.5)|0);for(let i=-w;i<=w;i++)px(c+i,j,Math.abs(i)<w-1?p[2]:p[0]);}px(c-1,c-2,p[3]);px(c,c-3,p[3]);}
  else if(m==='rune'){for(let j=3;j<13;j++)px(7,j,p[3]);for(let k=0;k<3;k++){px(8+k,4+k,p[3]);px(6-k,9+k,p[3]);}}
  else if(m==='wtree'||m==='seed'){for(const i of [4,8,12])for(let j=2;j<s-2;j++)if(h(i,j)>.25)px(i,j,p[0]);px(3,3,p[3]);px(4,3,p[3]);px(3,4,p[2]);}
  else if(m==='lava'){for(let i=2;i<s-2;i++)for(let j=2;j<s-2;j++){const v=h(i,j);if(v>.75)px(i,j,p[3]);else if(v<.25)px(i,j,p[0]);}}
  else if(m==='titan'){for(let j=3;j<s-3;j+=2)for(let i=2;i<s-2;i++)if(h(i,j)>.2)px(i,j,j%4?p[2]:p[3]);}
  else if(m==='tung'){for(let i=2;i<s-2;i++)for(let j=2;j<s-2;j++)if((i+j)%4===0)px(i,j,p[2]);px(3,3,p[3]);px(4,4,p[3]);}
  else if(m==='du'){const c=s/2;for(let a=0;a<3;a++){const an=a*2.094-1.57;for(let r=2;r<6;r++)for(let d=-1;d<=1;d++)px(Math.round(c-.5+Math.cos(an+d*.25)*r),Math.round(c-.5+Math.sin(an+d*.25)*r),p[3]);}px(c-1,c-1,p[3]);px(c,c-1,p[3]);px(c-1,c,p[3]);px(c,c,p[3]);}
  else if(m==='star'){const c=s/2-.5;for(let k=-5;k<=5;k++){px(Math.round(c+k),Math.round(c),Math.abs(k)<2?p[3]:p[2]);px(Math.round(c),Math.round(c+k),Math.abs(k)<2?p[3]:p[2]);}for(let k=-2;k<=2;k++){px(Math.round(c+k),Math.round(c+k),p[2]);px(Math.round(c+k),Math.round(c-k),p[2]);}px(3,s-4,p[3]);px(s-4,3,p[3]);}}
function emptyTile(x,ox,oy,ch,s){x.fillStyle='#1f3f72';x.fillRect(ox,oy,s,s);x.fillStyle='#2d5592';x.fillRect(ox,oy,s,1);x.fillRect(ox,oy,1,s);x.fillStyle='#183462';x.fillRect(ox,oy+s-1,s,1);x.fillRect(ox+s-1,oy,1,s);
  const g=GLY[ch]||GLY['#'];x.fillStyle='#5f8fd0';for(let i=0;i<25;i++)if(g[i]==='1')x.fillRect(ox+5+(i%5),oy+5+Math.floor(i/5),1,1);}
/* ---------- 판 그리기 ---------- */
const T=16,bc=$('kBoard'),bx=bc.getContext('2d');let scale=3,ghost=null,fxs=[],fxLoop=false;const GS={r:0,c:0,vr:0,vc:0,p:null,t:0,sh:0};// 고스트 스프링 상태 (D6)
function layout(){const w=$('kBoardWrap'),{H,Wd}=S.bp,Wp=w.clientWidth-14,Hp=w.clientHeight-14;scale=Math.max(1,Math.floor(Math.min(Wp/(Wd*T),Hp/(H*T))*4)/4);scale=Math.min(scale,6);bc.width=Wd*T;bc.height=H*T;bc.style.width=Wd*T*scale+'px';bc.style.height=H*T*scale+'px';}
function drawBoard(){if(!S.bp)return;const {H,Wd}=S.bp,now=performance.now();bx.fillStyle=G&&G.fever>0?'#2a2410':'#12284c';bx.fillRect(0,0,Wd*T,H*T);
  bx.fillStyle=G&&G.fever>0?'#4a3a14':'#1a3560';for(let r=0;r<=H;r++)for(let c=0;c<=Wd;c++)bx.fillRect(c*T-1,r*T-1,2,2);
  const pid={};for(const p of S.pieces)for(const k of p.keys)pid[k]=p.id;const gs=groups(S.pieces),gid={};gs.forEach((g,i)=>{for(const p of g.ps)for(const k of p.keys)gid[k]=i;});
  for(let r=0;r<H;r++)for(let c=0;c<Wd;c++){const cl=S.cells[key(r,c)];if(S.custom){bx.fillStyle=S.custom[r][c]==='#'?'#6f9fe0':'#1b3a6a';bx.fillRect(c*T+1,r*T+1,T-2,T-2);continue;}if(!cl)continue;
    if(cl.mat){tile(bx,c*T,r*T,cl.mat,T,r*9+c);if(cl.src==='draw'){bx.fillStyle='rgba(255,255,255,.22)';for(let k=2;k<T-2;k+=4)bx.fillRect(c*T+k,r*T+T-3,2,1);}
      if(cl.src==='pre'){bx.fillStyle='rgba(20,30,60,.28)';bx.fillRect(c*T,r*T,T,T);}if(cl.src==='myth'){bx.fillStyle='rgba(255,84,112,'+(.25+.15*Math.sin(now/300))+')';bx.fillRect(c*T,r*T,T,T);}}
    else{emptyTile(bx,c*T,r*T,cl.sym,T);const L=cellReq(cl);if(L){let need=L.filter(x=>x!=='alloy');if(!need.length)need=L;if(!need.includes('wood')||cl.myth){const q=M[need[0]].p;bx.globalAlpha=.35;bx.fillStyle=q[3];bx.fillRect(c*T+1,r*T+1,T-2,T-2);bx.globalAlpha=1;bx.fillStyle='#000';bx.fillRect(c*T+T-8,r*T+1,7,7);bx.fillStyle=q[3];bx.fillRect(c*T+T-7,r*T+2,5,5);bx.fillStyle=q[1];bx.fillRect(c*T+T-5,r*T+4,3,3);}
      if(cl.myth){bx.strokeStyle='rgba(255,84,112,'+(.55+.3*Math.sin(now/300))+')';bx.lineWidth=2;bx.strokeRect(c*T+1.5,r*T+1.5,T-3,T-3);}
      if(!S.custom&&!cellOk(S.mat,cl)){bx.fillStyle='rgba(8,4,12,.45)';bx.fillRect(c*T,r*T,T,T);}}}}
  // 그룹 테두리: 합체 덩어리 바깥선
  for(const k in gid){const [r,c]=k.split(',').map(Number),g=gs[gid[k]];if(g.lv<1)continue;bx.fillStyle=g.mat==='gold'?'#fff4c0':'#ffe8a0';const o=(a,b)=>gid[key(a,b)]!==gid[k];
    if(o(r-1,c))bx.fillRect(c*T,r*T,T,1);if(o(r+1,c))bx.fillRect(c*T,r*T+T-1,T,1);if(o(r,c-1))bx.fillRect(c*T,r*T,1,T);if(o(r,c+1))bx.fillRect(c*T+T-1,r*T,1,T);}
  // 미리보기: 떨어질 자리 · 완성될 줄 · 합쳐질 그룹
  const tg=$('kTag');tg.style.display='none';const gh=ghost||S.hint;
  if(gh&&!S.custom){const p=gh.p||pieceOf(gh.sel);if(p){const ev=evalPlace(p,gh.r,gh.c),blink=.5+.5*Math.sin(now/90);
    if(ev.ok){bx.fillStyle=`rgba(255,232,120,${.25+.2*blink})`;for(const [a,i] of ev.lines)for(const kk in S.cells){const [r,c]=kk.split(',').map(Number);if((a==='r'?r:c)===i)bx.fillRect(c*T,r*T,T,T);}
      for(const q of ev.joinedPs)for(const k of q.keys){const [r,c]=k.split(',').map(Number);bx.strokeStyle=`rgba(255,255,255,${.5+.5*blink})`;bx.lineWidth=1;bx.strokeRect(c*T+1.5,r*T+1.5,T-3,T-3);}}
    {const sp=GS,dtg=Math.min(.05,(now-(sp.t||now))/1000);sp.t=now;if(sp.p!==p||Math.abs(sp.r-gh.r)>3||Math.abs(sp.c-gh.c)>3){sp.p=p;sp.r=gh.r;sp.c=gh.c;sp.vr=sp.vc=0;}
      for(let n=0;n<4;n++){const h=dtg/4;sp.vr+=(-600*(sp.r-gh.r)-49*sp.vr)*h;sp.vc+=(-600*(sp.c-gh.c)-49*sp.vc)*h;sp.r+=sp.vr*h;sp.c+=sp.vc*h;}}
    const oy=(GS.r-gh.r)*T,ox=(GS.c-gh.c)*T+(GS.sh>now?Math.round(Math.sin((GS.sh-now)/160*Math.PI*4)*1.5):0);
    for(const [r,c] of p.cells){const R0=gh.r+r,C0=gh.c+c;if(R0<0||C0<0||R0>=H||C0>=Wd)continue;const X=C0*T+ox,Y=R0*T+oy;bx.globalAlpha=.72;tile(bx,X,Y,p.mat,T,R0*9+C0);bx.globalAlpha=1;bx.fillStyle=ev.ok?(gh===S.hint?'rgba(120,200,255,.35)':'rgba(122,208,106,.3)'):'rgba(224,90,72,.5)';bx.fillRect(X,Y,T,T);
      {bx.save();bx.setLineDash([3,2]);bx.lineDashOffset=-now/60;bx.strokeStyle=ev.ok?'#efe6d8':'#ff6a5a';bx.lineWidth=1;bx.strokeRect(X+1.5,Y+1.5,T-3,T-3);bx.restore();}}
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
function float(t,rc,col,fs){const w=$('kBoardWrap'),b=bc.getBoundingClientRect(),wb=w.getBoundingClientRect(),d=document.createElement('div');d.className='kfloat';d.textContent=t;d.style.color=col||'#ffd23a';if(fs){d.style.fontSize=Math.round(fs)+'px';d.style.fontWeight='700';}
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
    const sm=document.createElement('small');sm.textContent=(from==='hold'?'홀드 · ':'')+p.size+'칸';d.appendChild(sm);
    const x=document.createElement('button');x.className='x';x.textContent='✕';x.title='분해 +1';x.onpointerdown=ev=>{ev.stopPropagation();scrap(from,i);};d.appendChild(x);
    if(from==='tray'){const h=document.createElement('button');h.className='h';h.textContent='H';h.title='홀드로';h.onpointerdown=ev=>{ev.stopPropagation();hold(i);};d.appendChild(h);}
    d.addEventListener('pointerdown',ev=>{if(S.done||S.custom)return;ev.preventDefault();drag={from,i,sx:ev.clientX,sy:ev.clientY,moved:false};S.sel={from,i};S.draw=false;d.setPointerCapture(ev.pointerId);syncBtns();
      [...tr.children].forEach(e=>e.classList.remove('on'));d.classList.add('on');window.FX&&FX.grab(d);});
    d.addEventListener('pointermove',ev=>{if(!drag||drag.from!==from||drag.i!==i)return;if(Math.hypot(ev.clientX-drag.sx,ev.clientY-drag.sy)>6)drag.moved=true;if(drag.moved)moveGhost(ev);});
    d.addEventListener('pointerup',ev=>{if(!drag||drag.from!==from||drag.i!==i)return;const m=drag.moved;drag=null;if(m&&ghost){const g=ghost;ghost=null;if(!place(g.sel,g.r,g.c)){drawBoard();window.FX&&FX.deny&&FX.deny(d);}}else{ghost=null;drawBoard();if(m&&window.FX&&FX.release)FX.release(d);}});
    tr.appendChild(d);};
  for(let i=0;i<cap;i++)slot(G.tray[i],'tray',i);for(let i=0;i<hc;i++)slot(G.hold[i],'hold',i);$('kQ').textContent=G.pq.length?'보관 +'+G.pq.length:'';}
function anchorAt(p,ev){const b=bc.getBoundingClientRect(),cs=b.width/S.bp.Wd,x=(ev.clientX-b.left)/cs,y=(ev.clientY-b.top)/cs,h=Math.max(...p.cells.map(q=>q[0]))+1,w=Math.max(...p.cells.map(q=>q[1]))+1;
  return {r:Math.round(y-.5-(h-1)/2),c:Math.round(x-.5-(w-1)/2),in:x>-1&&y>-1&&x<S.bp.Wd+1&&y<S.bp.H+1};}
function moveGhost(ev){const p=pieceOf(S.sel);if(!p)return;const a=anchorAt(p,ev);if(!a.in){ghost=null;drawBoard();return;}const m=magnet(p,a.r,a.c);ghost=m?{sel:S.sel,r:m[0],c:m[1]}:{sel:S.sel,r:a.r,c:a.c};S.hint=null;runFx();}
bc.addEventListener('pointermove',ev=>{lastEv=ev;if(S.sel&&!drag&&!S.draw)moveGhost(ev);if(S.draw&&ev.buttons===1){const a=cellOf(ev);paint(a[0],a[1]);}});
bc.addEventListener('pointerleave',()=>{if(!drag){ghost=null;drawBoard();}});
const cellOf=ev=>{const b=bc.getBoundingClientRect(),cs=b.width/S.bp.Wd;return [Math.floor((ev.clientY-b.top)/cs),Math.floor((ev.clientX-b.left)/cs)];};
bc.addEventListener('pointerdown',ev=>{if(ev.button===2||!S.bp)return;if(S.custom){const [r,c]=cellOf(ev);if(S.custom[r]){const row=[...S.custom[r]];row[c]=row[c]==='#'?'.':'#';S.custom[r]=row.join('');drawBoard();}return;}
  if(S.draw){const [r,c]=cellOf(ev);paint(r,c);return;}if(S.sel){const p=pieceOf(S.sel);if(!p)return;const a=anchorAt(p,ev),m=magnet(p,a.r,a.c)||[a.r,a.c];const gh0=ghost;ghost=null;if(!place(S.sel,m[0],m[1])&&gh0){ghost=gh0;GS.sh=performance.now()+160;runFx();}}});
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
    const ac=(D.ACT||{})[p.id],ar=ac?[['작동',ac.n],['연사','초당 '+ac.rps+'발'],['장탄',ac.mag+'발'],['장전',ac.shell?'한 발씩 '+ac.shell+'초':ac.rl+'초']]:[];
    const r=p.slot==='body'?[...ar,['반동',`${a.rec} → <b>${f(a.rec/mul)}</b>`],['열 용량',`${a.cap} → <b>${Math.round(a.cap*mul)}</b>`],['냉각','초당 '+a.cool],['손',p.st.hand===1?'한 손':'두 손']]
     :p.slot==='muzzle'?[...ar,['피해',`${a.dmg} → <b>${f(a.dmg*mul)}</b>${a.pel>1?' ×'+a.pel+'발':''}`],['치명','×'+a.crit],['발당 열',a.heat]]
     :p.slot==='ammo'?[['탄 종류','장탄·연사·장전은 몸통과 총열의 작동 방식이 정해요']]
     :[['퍼짐',`허리 ${f(a.hip/mul)}° · 조준 ${f(a.ads/mul)}°`],['사거리',`${a.rng} → <b>${Math.round(a.rng*mul)}m</b>`],['조준',a.adsT+'초']];
    return r.concat([['특징',p.f]]);}
  if(p.sp)return [['효과',p.f],['효과 배율','<b>×'+mul.toFixed(2)+'</b>']];
  if(p.st&&p.st.dmg){const s=p.st;return [['피해',`${s.dmg} → <b>${(s.dmg*mul).toFixed(1)}</b>`],['초당',s.rps],[s.mana?'마나':'탄창',s.mana||s.mag],['손',s.hand===1?'한 손':'두 손']];}
  if(p.mz){const z=p.mz,o=[];if(z.pellets)o.push(z.pellets+'알 × '+z.dmg);else if(z.dmg)o.push('피해 ×'+z.dmg);if(z.rps)o.push('연사 ×'+z.rps);if(z.range)o.push('사거리 ×'+z.range);if(z.lob)o.push('곡사 '+z.expl+'m 폭발');if(z.beam)o.push('관통 빔 (누르는 동안)');if(z.field)o.push(z.field+'m 장판 '+z.fieldT+'초 · 둔화 '+pct(z.slow));if(z.bounce)o.push(z.bounce+'명 튕김 ×'+z.bounceDmg);
    return [['효과',o.join(' · ')||'기본 (변화 없음)'],['수치 배율','<b>×'+mul.toFixed(2)+'</b>']];}
  const a=p.am,o=[];if(a.pierce)o.push('관통 +'+a.pierce);if(a.burn)o.push('화상 '+a.burn+'초 (초당 20%)');if(a.expl)o.push(a.expl+'m 폭발 ×'+a.explDmg);if(a.chain)o.push('전이 '+a.chain+'명');if(a.elem)o.push({fire:'화염 · 빙결 적에 증기 폭발',ice:'둔화 30% · 3타 빙결',light:'젖은 적에게 번짐'}[a.elem]);if(a.summon)o.push('처치 시 '+pct(a.summon)+' 소환 (최대 2)');
  return [['효과',o.join(' · ')],['효과 배율','<b>×'+mul.toFixed(2)+'</b>']];}
function reqSum(){if(!S.bp)return '없음';const g={};for(const cl of Object.values(S.cells)){const L=cellReq(cl);if(!L)continue;let need=L.filter(x=>x!=='alloy');if(!need.length)need=L;if(need.includes('wood')&&!cl.myth)continue;
  const k=D.SYMN[cl.myth?'myth':cl.sym]+' · '+need.map(x=>`<span style="color:${M[x].p[3]}">${M[x].n}</span>`).join('/');g[k]=g[k]||[0,0];g[k][0]++;if(!cl.mat)g[k][1]++;}
  return Object.entries(g).map(([k,[n,e]])=>`${k} ${e?`<b>${e}</b>칸 남음`:'✓'}`).join('<br>')||'없음';}
// 큰 숫자 4칸: 핵심 수치 3개 + 칸 채움 막대, 그 아래 별
function bigBox(bp,mul,k){const p=bp.part,f=v=>Math.round(v*10)/10,o=[];
  if(!p){const hp=Object.values(S.cells).filter(v=>v.mat).reduce((a,v)=>a+(M[v.mat].hp||30),0);o.push(['체력',Math.round(hp*k.mult)]);}
  else if(p.a){const a=p.a,ac=(D.ACT||{})[p.id];if(p.slot==='muzzle')o.push(['피해',f(a.dmg*mul)+(a.pel>1?'×'+a.pel:'')]);if(p.slot==='sight')o.push(['사거리',Math.round(a.rng*mul)+'m'],['조준',a.adsT+'초']);if(ac)o.push(['초당',ac.rps],['탄창',ac.mag]);if(p.slot==='body')o.push(['반동',f(a.rec/mul)]);}
  else if(p.st&&p.st.dmg){const s=p.st;o.push(['피해',f(s.dmg*mul)],['초당',s.rps],[s.mana?'마나':'탄창',s.mana||s.mag]);}
  o.push(['배율','×'+mul.toFixed(2)],['점수',S.score]);const n=k.N-k.E,st=k.stars;
  return `<div class="kbig">${o.slice(0,3).map(([l,v])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}<div><b>${n}/${k.N}</b><span class="pb"><i style="width:${Math.round(n/k.N*100)}%"></i></span><small>칸</small></div></div>
  <div class="kstar" title="★1 다 채우기 · ★2 조각 80% 이상 · ★3 그림 10% 이하 + 힌트 안 씀">${'★'.repeat(st)}<s>${'★'.repeat(3-st)}</s><small>${k.full?'퍼즐 ×'+k.mult.toFixed(2):'조각 '+pct(k.ratio)+' / 80%'}</small></div>`;}
function drawSide(){const k=calc(),bp=S.bp,gr=D.GRADE[bp.g]||D.GRADE[1],st=S.e.stage,stg={blank:'빈 도면 · 무제한',part:'미완 · 1회',done:'완성 · 1회',myth:'신화 미완 · 보관함'}[st];
  $('kName').innerHTML=`<span style="color:${gr.c}">${gr.n}</span> ${bp.n} <small style="color:var(--km)">${slotName(bp)}</small>`;
  const mul=gr.mul*k.mult,rows=[['도면',stg],['칸',`조각 ${k.K+k.P+k.My} · 그림 ${k.D} · 빈 ${k.E} / ${k.N}`],['특수 칸',reqSum()],['등급 배율','×'+gr.mul],['퍼즐 배율',`<b style="font-size:14px">×${k.mult.toFixed(2)}</b>`],['별',k.full?'★'.repeat(k.stars)+'☆'.repeat(3-k.stars):`☆☆☆ (조각 ${pct(k.ratio)} / 80%)`],['점수',`${S.score} → 경험치 ${Math.floor(S.score/100)}`]];
  if(bp.kind==='part'){rows.push(...partStats(bp,mul));const px=D.PX&&D.PX[bp.id];if(px)rows.push(['장점','<span style="color:#8fe08a">▲ '+px.up+'</span>'],['단점','<span style="color:#f08a7a">▼ '+px.dn+'</span>']);}else{const hp=Object.values(S.cells).filter(v=>v.mat).reduce((a,v)=>a+(M[v.mat].hp||30),0);if(bp.d)rows.push(['하는 일',bp.d]);rows.push(['칸 HP 합',`${hp} × ${k.mult.toFixed(2)} = <b>${Math.round(hp*k.mult)}</b>`],['설치','제작 후 도장 — 놓을 때마다 재료만']);}
  if(S.hinted)rows.push(['힌트','사용함 — ★3 불가']);
  $('kBig').innerHTML=bigBox(bp,mul,k);
  $('kStat').innerHTML=S.more?rows.map(([a,b])=>`<span>${a}</span><span>${b}</span>`).join(''):'';$('kMore').textContent=S.more?'접기 ▴':'자세히 ▾';$('kMore').onclick=()=>{S.more=!S.more;drawSide();};drawGr();
  const tr=traitsNow(),trOn=S.more||Object.keys(tr).length>0;$('kTrH').style.display=$('kTraits').style.display=trOn?'':'none';$('kTraits').innerHTML=Object.keys(tr).length?Object.entries(tr).map(([m,lv])=>`<div class="ktr" style="--tc:${M[m].p[2]}">${M[m].n} · <b>${D.TRAIT[m].n} Lv${lv}</b> — ${D.TRAIT[m].d}</div>`).join(''):'<div class="ktr">같은 색 조각을 붙이면 합체 특성이 생겨요</div>';
  const b=$('bCraft');b.disabled=S.custom?false:(!k.full||S.crafted);b.textContent=S.custom?'모양 저장':S.crafted?'제작 완료!':k.full?`제작하기 ★${k.stars} ×${k.mult.toFixed(2)}`:`${k.E}칸 더 채우면 제작`;}
function drawInv(){const box=$('kInv');box.innerHTML='';for(const m in M){if(m==='myth'||(!G.inv[m]&&m!==S.mat))continue;/* 0개는 숨김 (고른 재료만 남김) */const b=document.createElement('button'),cv=document.createElement('canvas');cv.width=cv.height=T;tile(cv.getContext('2d'),0,0,m,T,3);
  b.appendChild(cv);b.insertAdjacentHTML('beforeend',`<span>${M[m].n}</span><b>${G.inv[m]||0}</b>`);b.className=S.mat===m?'on':'';b.title=M[m].n+' '+(G.inv[m]||0);b.disabled=S.bp&&!okMat(m);b.onclick=()=>{S.mat=m;draw();};box.appendChild(b);}}
const SL4=['body','muzzle','ammo','sight'],STG={blank:'∞',part:'미완',done:'완성',myth:'미완'};
const short=n=>n.replace(/ (총열|탄창|코어|정령|사이트|스코프|표적기)$/,''),sameE=(a,b)=>!!a&&!!b&&a.k===b.k&&a.stage===b.stage&&a.ii===b.ii&&a.vi===b.vi&&a.custom===b.custom;
const catOf=e=>isPart(e.id)?D.PI[e.id].line:'struct',shapeIco=new Map();
// 건물 그림 = 도면 모양 (칸 = 파랑, 특수 칸 = 금색). shortcut: 3D 미리보기 대신 모양 그림, 건물 모델 썸네일이 필요하면 PICON에 추가
function shapeUrl(bp){let u=shapeIco.get(bp.id);if(u)return u;const rows=bp.rows,H=rows.length,Wd=Math.max(...rows.map(r=>r.length)),c=Math.max(2,Math.floor(Math.min(44/Wd,28/H))),cv=document.createElement('canvas');cv.width=48;cv.height=32;const x=cv.getContext('2d'),ox=(48-Wd*c)>>1,oy=(32-H*c)>>1;
  rows.forEach((r,i)=>[...r].forEach((ch,j)=>{if(ch==='.')return;x.fillStyle=ch==='#'?'#7d97b8':'#d8a84a';x.fillRect(ox+j*c,oy+i*c,c-1,c-1);}));u=cv.toDataURL();shapeIco.set(bp.id,u);return u;}
const LEG='밑줄 색 = 가진 도면 중 가장 높은 등급 · 숫자 = 도면 개수 · 금색 줄 = 만드는 중 · 어두움 = 아직 없음';
function drawList(){const es=entries();if(!S.cat)S.cat=S.e?catOf(S.e):'gun';
  const tile=(id,name,img,ents)=>{const best=ents.reduce((b,e)=>!b||e.g>b.g?e:b,null),prog=ents.some(e=>e.stage==='part'||e.stage==='myth');
    return `<button class="kti${ents.length?'':' no'}${ents.some(e=>sameE(e,S.e))?' on':''}" data-id="${id}" title="${name}" style="--gc:${best?(D.GRADE[best.g]||D.GRADE[1]).c:'transparent'}">${ents.length>1?`<em>${ents.length}</em>`:''}<img src="${img}" alt=""><span>${name}</span>${prog?'<i></i>':''}</button>`;};
  let h=`<div class="kchips">${[['gun','총'],['magic','마법'],['struct','건물']].map(([c,n])=>`<button data-c="${c}" class="${S.cat===c?'on':''}" title="${LEG}">${n}</button>`).join('')}</div>`;
  if(S.cat!=='struct'){for(const sl of SL4){const ps=D.PARTS.filter(p=>p.line===S.cat&&p.slot===sl);if(!ps.length)continue;
      h+=`<div class="krl">${(S.cat==='magic'?D.SLOTM:D.SLOTN)[sl]}</div><div class="kg4">${ps.map(p=>{const en=es.filter(e=>e.id===p.id),bg=en.reduce((g,e)=>Math.max(g,e.g),1);return tile(p.id,short(p.n),window.PICON?PICON.url({id:p.id,g:bg}):'',en);}).join('')}</div>`;}
    }
  else{const own=[...new Set(es.filter(e=>catOf(e)==='struct').map(e=>e.id))],rest=Object.keys(D.BPI).filter(id=>!isPart(id)&&!own.includes(id)&&!id.startsWith('fwall'));
    h+=`<div class="kg4 k3">${own.concat(rest).map(id=>{const en=es.filter(e=>e.id===id),bp=en.length?bpOf(en[0]):bpOf({id,g:1,stage:'blank',k:id+'@1'});return tile(id,bp.n,shapeUrl(bp),en);}).join('')}</div>`;}
  $('kBps').innerHTML=h;
  $('kBps').querySelectorAll('.kchips button').forEach(b=>b.onclick=()=>{S.cat=b.dataset.c;drawList();});
  $('kBps').querySelectorAll('.kti').forEach(b=>b.onclick=()=>{const en=es.filter(e=>e.id===b.dataset.id);if(!en.length){snd('no');tip2('아직 없는 도면 — 뽑기·상자·카드로 얻어요');return;}
    if(en.some(e=>sameE(e,S.e)))return;load(en.reduce((x,e)=>e.g>x.g?e:x,en[0]));});}
// 같은 파츠의 등급별 도면 고르기 (없는 등급은 흐리게)
function drawGr(){const el=$('kGr');if(!S.e||S.e.custom!=null||!isPart(S.e.id)){el.style.display='none';return;}el.style.display='';const en=entries().filter(e=>e.id===S.e.id);
  el.innerHTML=[1,2,3,4,5].map(g=>{const L=en.filter(e=>e.g===g),gr=D.GRADE[g];return `<button data-g="${g}" style="--gc:${gr.c}"${L.length?'':' disabled'} class="${S.e.g===g?'on':''}">${gr.n}${L.length?'<small> '+STG[L[0].stage]+(L.length>1?'×'+L.length:'')+'</small>':''}</button>`;}).join('');
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>{const L=en.filter(e=>e.g===+b.dataset.g);if(!L.length)return;const i=L.findIndex(e=>sameE(e,S.e));load(L[(i+1)%L.length]);});}
function drawHead(){const bp=S.bp,gr=bp.tg?Object.assign({},D.GRADE[bp.tg],{mul:(D.GRADE[bp.g]||D.GRADE[1]).mul}):D.GRADE[bp.g]||D.GRADE[1],r=(G.meta.recs||{})[S.e.k];$('kHead').innerHTML=`<b class="nm" style="color:${gr.c}" title="${gr.n} ×${gr.mul} · ${bp.H}×${bp.Wd} · ${bp.N}칸">${bp.n}</b><span class="sw">${slotName(bp)}</span>${r?`<span class="rec" title="최고 기록">최고 ${'★'.repeat(r.stars)} ×${r.mult.toFixed(2)}</span>`:''}`;}
function syncBtns(){const fever=(G.fever||0)>0,full=G.tray.length>=trayCap()||G.pq.length>0;
  $('kPull').innerHTML=fever?`◈ 뽑기 <small>무료 ${G.fever}</small>`:`◈ 뽑기`;$('kPull').title='조각 뽑기 (Space)';$('kPull').disabled=!!S.custom;
  {const n=G.tray.length+G.pq.length;$('kStashB').innerHTML=`▦<span class="w"> 보관</span> <b>${n}</b>`;$('kStashB').title=`조각 보관함 ${n}/${STASH}`;const un=(G.parts||[]).length;$('kPartsB').innerHTML=`⚙<span class="w"> 파츠</span> <b>${un}</b><span class="w"> ▸</span>`;$('kPartsB').title=`완성 파츠 ${un}개 → 무기 조립`;
   const em=Object.values(S.cells).filter(v=>!v.mat),need=em.filter(v=>cellOk(S.mat,v)).length,oth=em.length-need;$('kAuto').textContent='▤ 채우기';$('kAuto').title=em.length?`자동 채우기 · ${M[S.mat].n} ${Math.min(need,G.inv[S.mat]||0)}/${need}`+(oth?` +특수 ${oth}`:''):'자동 채우기';}$('kDraw').classList.toggle('on',S.draw);$('kDraw').textContent='✎ 그리기';$('kDraw').title=`그리기 — 한 칸에 ${M[S.mat].n} 1개`;$('kDraw').disabled=S.done;
  $('kRot').disabled=!S.sel||S.done;$('kUndo').disabled=!S.hist.length||S.crafted;$('kHint').disabled=S.done;$('kAuto').disabled=S.done;
  const r=(G.meta.recs||{})[S.e.k];$('kRec').style.display=r&&S.e.stage==='blank'&&S.bp.kind==='part'?'':'none';if(r){$('kRec').textContent=`↻ 기록 ★${r.stars}`;$('kRec').title=`기록으로 제작 ★${r.stars} ×${r.mult.toFixed(2)} · 재료 ${S.bp.N}`;}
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
function partFromBoard(k,trOverride){const cnt={},bySym={};for(const v of Object.values(S.cells)){if(!v.mat||v.mat==='myth')continue;if(v.src!=='pre')cnt[v.mat]=(cnt[v.mat]||0)+1;if(v.myth)continue;(bySym[v.sym]=bySym[v.sym]||{})[v.mat]=(bySym[v.sym][v.mat]||0)+1;}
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
function recCraft(){const r=(G.meta.recs||{})[S.e.k];if(!r||S.crafted)return;const stock=Object.assign({},G.inv),plan=[],miss={};
  for(const v of Object.values(S.cells)){if(v.mat)continue;const L=(cellReq(v)||Object.keys(M).filter(x=>okMat(x))).filter(x=>x!=='gold');const m=L.includes(S.mat)&&(stock[S.mat]||0)>0?S.mat:L.filter(x=>(stock[x]||0)>0).sort((a,b)=>(D.MTIER[a]||0)-(D.MTIER[b]||0)||(stock[b]||0)-(stock[a]||0))[0];
    if(!m){const nm=L.filter(x=>x!=='alloy')[0]||L[0];miss[nm]=(miss[nm]||0)+1;continue;}stock[m]--;plan.push([v,m]);}
  if(Object.keys(miss).length){snd('no');float(Object.entries(miss).map(([m,n])=>M[m].n+' '+n).join(' · ')+' 부족',null,'#e05a48');return;}
  const cost={};for(const [v,m] of plan){G.inv[m]--;cost[m]=(cost[m]||0)+1;v.mat=m;v.src='pre';}S.crafted=true;S.done=true;const pm=partFromBoard(calc()).mats;
  hooks.onCraftPart(S.bp.id,S.bp.g,{mult:r.mult,stars:r.stars,traits:{},mats:pm,cost});craftFx(S.bp,{'#':pm['#']});snd('craft');float('기록 ×'+r.mult.toFixed(2)+'로 제작',null,'#ffd23a');showDone(false);draw();}
/* ---------- 조립 탭: 무기 4칸 × 소켓 3 ---------- */
const SI={body:0,muzzle:1,ammo:2,sight:3};
function equipped(){const s=new Set();for(const l of G.loadout)if(l)for(const u of l)if(u)s.add(u);return s;}
function pName(p){const d=D.PI[p.id],gr=D.GRADE[p.g];return {d,gr,t:`${d.n}`,sub:`${gr.n} ${(d.line==='magic'?D.SLOTM:D.SLOTN)[d.slot]} · ★${p.stars} ×${p.mult.toFixed(2)}`};}
function drawer(inv){if(S.ssel==null)return `<h3 title="소켓을 누르면 그 칸에 맞는 파츠만 보여요">보유 파츠 ${inv.length}</h3>`;
  const w=G.weapons[S.asel],sl=D.SLOTS[S.ssel],lab=(w&&w.line==='magic'?D.SLOTM:D.SLOTN)[sl],l=G.loadout[S.asel],cur=l&&l[S.ssel]?GM.partBy(l[S.ssel]):null;
  return `<h3>${S.asel+1}번 ${lab} <button class="kb" id="kAll" style="margin-left:auto;min-height:24px;font-size:11px;padding:1px 8px">전체</button></h3>${cur?`<div class="kcur">${window.PICON?PICON.img(cur):''}<span style="color:${D.GRADE[cur.g].c}">${D.PI[cur.id].n}</span><button class="kb" id="kOut">빼기</button></div>`:''}`;}
function wStats(w){if(!w)return null;return {dmg:w.dmg*(w.mz.pellets||1),rps:w.base.rps,dps:w.dmg*(w.mz.pellets||1)*w.base.rps,res:w.kind==='gun'?w.base.mag:w.base.mana,pierce:w.pierce,chain:w.chain,
  rng:w.rng||0,tOver:w.cap?w.cap/(w.heatPer*w.base.rps):0};}
function drawAsm(){const box=$('kAsm'),eq=equipped(),inv=G.parts.filter(p=>!eq.has(p.uid)),sel=S.psel&&G.parts.find(p=>p.uid===S.psel);
  const at=s=>String(s).replace(/"/g,'&quot;'),star=p=>p.stars?`<em>★${p.stars}</em>`:'';
  const wcard=(l,i)=>{const w=G.weapons[i],parts=[0,1,2,3].map(j=>l&&l[j]?GM.partBy(l[j]):null),set=w&&w.set,cand=D.SETS.find(s=>parts[0]&&s.parts[0]===parts[0].id),ch=[];
    if(set)ch.push(['set','세트 '+set.n,`세트 「${set.n}」 궁극기 ${D.ULTS.find(u=>u.id===set.ult).n} · 위력 ${pct(w.setPow)}`]);else if(cand)ch.push(['off','세트 후보 '+cand.n,`세트 후보 「${cand.n}」: ${cand.parts.map(id=>D.PI[id].n).join(' + ')}`]);
    if(w&&w.pairs)for(const id of w.pairs){const q=D.PAIRS.find(x=>x.id===id);ch.push(['set','궁합 '+q.n,'궁합 「'+q.n+'」 '+q.d]);}
    if(w&&w.spirit)ch.push(['','정령 '+short(w.spirit.n),`정령: ${w.spirit.n} — ${D.PI[w.spirit.id].f}`,w.spirit.col]);
    return `<div class="kwpn${S.asel===i?' on':''}" data-w="${i}"><div class="hd"><b>${i+1}</b><span class="wn" title="${w?at(w.n):''}">${w?w.short:'비어 있음'}</span>${w?`<span class="kchip" style="margin-left:auto">${w.kind==='gun'?'탄창 '+w.base.mag:'마나 '+w.base.mana.toFixed(1)}</span><span class="kchip">초당 ${w.base.rps.toFixed(1)}</span>`:''}</div>
    <div class="ksk">${D.SLOTS.map((s,j)=>{const p=parts[j],lab=(w&&w.line==='magic'?D.SLOTM:D.SLOTN)[s],so=S.asel===i&&S.ssel===j?' on':'';return p?`<button class="full${so}" data-w="${i}" data-s="${j}" style="--gc:${D.GRADE[p.g].c}" title="${lab} · ${D.GRADE[p.g].n} ★${p.stars} ×${p.mult.toFixed(2)}">${window.PICON?PICON.img(p):''}<span class="n">${D.PI[p.id].n}</span>${star(p)}</button>`:`<button class="emp${so}" data-w="${i}" data-s="${j}" title="${lab} 비었음"><span class="pl">+</span><span class="n">${lab}</span></button>`;}).join('')}</div>
    ${ch.length?`<div class="ft">${ch.map(([c,t,ti,col])=>`<span class="kchip ${c}" title="${at(ti)}"${col?` style="color:${col}"`:''}>${t}</span>`).join('')}</div>`:''}</div>`;};
  let diff='';if(sel){const cur=G.weapons[S.asel],slots=(G.loadout[S.asel]||[null,null,null,null]).slice();while(slots.length<4)slots.push(null);slots[SI[D.PI[sel.id].slot]]=sel.uid;const nw=GM.makeWeapon(slots),a=wStats(cur),b=wStats(nw);
    const rows=[],row=(n,x,y,f)=>{const d=y-(x||0),c=d>1e-6?'up':d<-1e-6?'dn':'';rows.push({c,h:`<span>${n}</span><s>${x!=null?f(x):'—'} →</s><b class="${c}">${f(y)}${c==='up'?' ▲':c==='dn'?' ▼':''}</b>`});};
    if(b){row('피해',a&&a.dmg,b.dmg,v=>v.toFixed(1));row('초당',a&&a.rps,b.rps,v=>v.toFixed(1));row('초당 피해',a&&a.dps,b.dps,v=>Math.round(v));row(cur&&cur.kind!==nw.kind?'탄창·마나':nw.kind==='gun'?'탄창':'마나',a&&a.res,b.res,v=>Math.round(v*10)/10);row('관통',a&&a.pierce,b.pierce,v=>v);
      if(nw.kind==='gun'){row('사거리',a&&a.rng,b.rng,v=>Math.round(v)+'m');row('과열까지',a&&a.tOver,b.tOver,v=>v.toFixed(1)+'초');}}
    const top=new Set(rows.filter(r=>r.c).concat(rows.filter(r=>!r.c)).slice(0,5)),pn=pName(sel);// 바뀌는 줄 먼저, 최대 5줄
    diff=`<h3 class="ksel" title="${pn.sub}"><span style="color:${pn.gr.c}">${pn.t}</span>${sel.stars?`<small>★${sel.stars}</small>`:''}</h3>
      <div class="krl">${S.asel+1}번 무기에 끼우면</div><div class="kdf">${b?rows.filter(r=>top.has(r)).map(r=>r.h).join(''):'<span style="grid-column:1/-1">몸통이 없어 못 쏴요</span>'}</div>${b&&nw.set?`<span class="kchip set">세트 ${nw.set.n} · ${pct(nw.setPow)}</span>`:''}
      <div class="kact"><button class="kb gold" id="kEq">${S.asel+1}번에 장착</button><button class="kb" id="kDis" title="분해 — 재료 절반을 돌려받아요">분해</button></div>
      <button class="kmore" id="kAMore">${S.amore?'접기 ▴':'자세히 ▾'}</button>${S.amore?`<div class="kst">${partStats({part:pn.d},pn.gr.mul*sel.mult).map(([a2,b2])=>`<span>${a2}</span><span>${b2}</span>`).join('')}${Object.entries(sel.traits).map(([m,lv])=>`<span>특성</span><span>${D.TRAIT[m]?D.TRAIT[m].n:m} Lv${lv}</span>`).join('')}</div>`:''}`;}
  box.innerHTML=`<div><h3 title="한 파츠는 한 무기에만. 몸통 · 총열 · 탄창(마법은 자루 · 헤드 · 코어)이 세트와 같으면 궁극기(Q). 조준점 · 정령은 세트와 상관없어요. 위력 = 세 파츠 중 가장 낮은 등급.">무기</h3>${G.loadout.map((l,i)=>wcard(l,i)).join('')}</div>
   <div>${drawer(inv)}<div class="kparts">${(S.ssel!=null?inv.filter(p=>D.PI[p.id].slot===D.SLOTS[S.ssel]).sort((a,b)=>b.g-a.g||b.mult-a.mult):inv).map(p=>{const n=pName(p);return `<button class="kpart${S.psel===p.uid?' on':''}" data-u="${p.uid}" style="--gc:${n.gr.c}" title="${n.sub}">${window.PICON?PICON.img(p):''}<span class="n">${n.t}</span>${star(p)}</button>`;}).join('')||`<span style="color:var(--km);font-size:12px">${S.ssel!=null?'이 칸에 맞는 파츠가 없어요 — 도면 제작 탭에서 만들어요':'없음 — 도면 제작 탭에서 만들어요'}</span>`}</div>${diff}</div>`;
  box.querySelectorAll('.kwpn').forEach(e=>e.onclick=()=>{S.asel=+e.dataset.w;drawAsm();});
  box.querySelectorAll('.ksk button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const i=+b.dataset.w,j=+b.dataset.s;const same=S.asel===i&&S.ssel===j;S.asel=i;S.ssel=same?null:j;S.psel=null;drawAsm();});
  {const o=$('kOut'),oa=$('kAll');if(oa)oa.onclick=()=>{S.ssel=null;drawAsm();};if(o)o.onclick=()=>{const i=S.asel,j=S.ssel,l=G.loadout[i];if(!l||!l[j])return;
    if(j===0&&G.loadout.filter(x=>x&&x[0]).length<=1){snd('no');tip2('마지막 몸통은 못 빼요 — 무기가 하나는 있어야 해요');return;}l[j]=null;if(!l.some(Boolean))G.loadout[i]=null;applyLoadout();snd('undo');};}
  box.querySelectorAll('.kpart').forEach(b=>b.onclick=()=>{S.psel=S.psel===b.dataset.u?null:b.dataset.u;drawAsm();});
  {const am=$('kAMore');if(am)am.onclick=()=>{S.amore=!S.amore;drawAsm();};}
  if(sel){$('kEq').onclick=()=>{const l=G.loadout[S.asel]=G.loadout[S.asel]||[null,null,null,null],sd=D.PI[sel.id],CP=D.COMPAT||{},nm=id=>D.PI[id].n;
    if(sd.slot==='muzzle'&&l[0]){const bd=GM.partBy(l[0]);if(bd&&CP[bd.id]&&!CP[bd.id].includes(sel.id)){snd('no');tip2(nm(bd.id)+'에는 '+nm(sel.id)+'을(를) 못 달아요 — '+CP[bd.id].map(nm).join('·')+'만');return;}}
    if(sd.slot==='body'&&l[1]&&CP[sel.id]){const mz=GM.partBy(l[1]);if(mz&&!CP[sel.id].includes(mz.id)){l[1]=null;tip2(nm(mz.id)+'은(는) '+nm(sel.id)+'에 안 맞아서 뺐어요');}}
    l[SI[D.PI[sel.id].slot]]=sel.uid;S.psel=null;applyLoadout();snd('merge');tip('asm','몸통 · 총열 · 탄창을 세트대로 맞추면 Q 궁극기가 열려요.');};
    $('kDis').onclick=()=>{const back={};for(const m in sel.cost){const n=Math.floor(sel.cost[m]/2);if(n>0){G.inv[m]=(G.inv[m]||0)+n;back[m]=n;}}G.parts=G.parts.filter(p=>p!==sel);S.psel=null;snd('undo');tip2('분해: '+(Object.entries(back).map(([m,n])=>M[m].n+' '+n).join(', ')||'돌려받을 재료 없음'));draw();};}}
function tip2(t){const e=$('kTip');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',2600);if(S.tab==='asm'){$('kAsm').prepend(Object.assign(document.createElement('div'),{className:'ktr',textContent:t}));}}
function applyLoadout(){GM.rebuildWeapons();let c=G.cur;if(!G.weapons[c])c=G.weapons.findIndex(Boolean);if(c>=0)GM.equip(c);hooks.onAssemble&&hooks.onAssemble();draw();}
/* ---------- 미리보기 (작업대 무대) ---------- */
let PV=null;
function initPV(){const cv=$('kPv');const st=VXB.Stage(cv,{yaws:[-.35,0,.35]});PV={st,last:performance.now()};const loop=()=>{requestAnimationFrame(loop);if(!isOpen()||S.tab!=='make')return;const n=performance.now(),dt=Math.min(.05,(n-PV.last)/1000);PV.last=n;st.yaw=Math.sin(n*.0006)*.4+Math.sin(n*.00023)*.12;st.tick(dt);};loop();}
const PVM={wood:'wood',stone:'stone',iron:'iron',steel:'steel',copper:'copper',mana:'mana',rune:'rune',wtree:'leaf2',alloy:'alloy',oak:'walnut',starw:'onyx',titan:'silver',tung:'onyx',du:'blued',star:'arcane',lava:'lava',mirror:'mirror',seed:'seed',bomb:'dark',gold:'gold',myth:'gemR'};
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
let NZ=null;const noise=(d,v,f,when)=>{if(!AC)return;if(!NZ){NZ=AC.createBuffer(1,AC.sampleRate*.4|0,AC.sampleRate);const a=NZ.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}const s=AC.createBufferSource(),bf=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime+(when||0);s.buffer=NZ;bf.type='lowpass';bf.frequency.value=f||1200;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(bf);bf.connect(g);g.connect(AC.destination);s.start(t);s.stop(t+d);};
const swp=(f0,f1,d,v,type,when)=>{if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+(when||0);o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);};
/* 타격음: thud = 조각 박힘(칸 수만큼 묵직), boom = 줄 터짐, pop = 칸 하나 터짐(차례마다 반음씩 올라감), combo = 콤보 수만큼 높아짐 */
function snd(k,a){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}}
  ({thud:()=>{const n=a||1;swp(150+n*6,45,.14+n*.012,.22,'sine');noise(.06,.14,700+n*90);if(n>=4)swp(90,35,.22,.14,'triangle',.01);},boom:()=>{const L=a||1;swp(240,50,.32,.2,'sine');noise(.28,.12+L*.03,2200);[523,659,784,1046].slice(0,2+Math.min(2,L)).forEach((f,i)=>tone(f,.1,.05,'square',.04+i*.05));},tok:()=>{const f=520*Math.pow(2,Math.min(a||0,14)/12);tone(f,.045,.05,'triangle');tone(f*2,.02,.02,'sine');noise(.02,.05,3500);},pop:()=>{const f=660*Math.pow(2,Math.min(a||0,24)/12);tone(f,.07,.05,'triangle');noise(.025,.06,5000);},combo:()=>{const f=392*Math.pow(2,Math.min(a||1,16)/12);tone(f,.09,.06,'square');tone(f*1.5,.12,.05,'square',.07);},
   place:()=>{tone(330,.06,.06);tone(495,.08,.05,'square',.05);},draw:()=>tone(260,.05,.04),no:()=>tone(110,.12,.06,'sawtooth'),rot:()=>tone(620,.03,.03),
   pull:()=>[0,1].forEach(i=>tone(500+i*120,.05,.04,'square',i*.05)),pull4:()=>[0,1,2,3].forEach(i=>tone(520+i*130,.06,.05,'square',i*.05)),gold:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.12,.06,'triangle',i*.06)),
   line:()=>[523,659,784].forEach((f,i)=>tone(f,.1,.06,'square',i*.06)),merge:()=>{tone(220,.12,.08,'triangle');tone(440,.1,.05,'square',.07);},big:()=>{tone(165,.2,.1,'triangle');[440,554,659].forEach((f,i)=>tone(f,.1,.05,'square',.11+i*.05));},
   fever:()=>[523,659,784,1046,784,1046].forEach((f,i)=>tone(f,.09,.05,'square',i*.07)),done:()=>[392,523].forEach((f,i)=>tone(f,.14,.06,'square',i*.1)),
   perfect:()=>[523,659,784,1046,1318].forEach((f,i)=>tone(f,.16,.06,'square',i*.08)),craft:()=>tone(196,.25,.07,'triangle'),undo:()=>tone(300,.05,.03,'triangle')}[k]||(()=>{}))();}
/* ---------- 연결 ---------- */
{const hb=document.getElementById('kHelp');if(hb)hb.onclick=()=>{if(window.GUIDE)GUIDE.open(S.tab==='asm'?4:3);};}
document.querySelectorAll('#kTop .ktab').forEach(b=>b.onclick=()=>{S.tab=b.dataset.t;if(S.tab==='asm')tip('asm','파츠를 눌러 고르고 장착 — 바뀌는 수치가 바로 보여요.');draw();});
$('kPull').onclick=()=>gOpen();$('kStashB').onclick=()=>stashOpen();$('kPartsB').onclick=()=>{S.tab='asm';draw();};$('kDraw').onclick=()=>{S.draw=!S.draw;S.sel=null;draw();};$('kRot').onclick=rotSel;$('kUndo').onclick=undo;$('kHint').onclick=()=>hint(true);$('kAuto').onclick=autoFill;$('kRec').onclick=recCraft;
$('bCraft').onclick=()=>{if(S.custom)return craft();if(!S.crafted&&calc().full)craft();};$('kClose').onclick=()=>close();
addEventListener('resize',()=>{if(isOpen()&&S.tab==='make'&&S.bp){layout();drawBoard();drawTray();PV&&PV.st.size();}});
function isOpen(){return root.classList.contains('on');}
function open(g,h){G=g;hooks=h;G.tray=G.tray||[];G.hold=G.hold||[];G.pq=G.pq||[];G.fever=G.fever||0;root.classList.add('on');if(!PV)initPV();PV.st.size();const es=entries();
  if(!S.e||!es.some(e=>e.k===S.e.k&&e.stage===S.e.stage&&e.ii===S.e.ii&&e.vi===S.e.vi)){if(es[0])load(es[0]);}else draw();}
function close(){gEl.classList.remove('on');stashEl.classList.remove('on');root.classList.remove('on');ghost=null;S.hint=null;hooks&&hooks.onClose&&hooks.onClose();}
function editCustom(){if(S.e&&S.e.custom!=null){S.custom=S.bp.rows.map(r=>r.padEnd(7,'.').slice(0,7));while(S.custom.length<7)S.custom.push('.......');draw();}}
/* 시험용: 1칸 조각으로 끝까지 채우기 (뽑기 비용 없이) */
function solve(useDraw){for(const [k,cl] of Object.entries(S.cells)){if(cl.mat)continue;const [r,c]=k.split(',').map(Number),m=cellOk(S.mat,cl)&&(G.inv[S.mat]||0)>0?S.mat:Object.keys(M).find(x=>cellOk(x,cl)&&x!=='gold'&&(G.inv[x]||0)>0);if(!m)continue;
  if(useDraw){S.mat=m;paint(r,c);}else{G.tray.unshift({id:S.pid++,cells:[[0,0]],size:1,mat:m,paid:m});place({from:'tray',i:0},r,c);}}return calc();}

/* ---------- 조각 뽑기 화면 (따로 열림, 3D 복셀 뽑기 기계는 gacha3d.js) · 조각 보관함 ----------
   흐름(레퍼런스: 카드팩 개봉 UX 6단계): 재료 고르고 → 손잡이(1회/10연) → 캡슐을 하나씩 무대 가운데서 열기(화면 누르면 빨리) → 결과 카드 → 한 번 더 */
{const st=document.createElement('style');st.textContent="\n#kStore{display:flex;align-items:center;gap:6px;overflow-x:auto;padding:3px 4px;background:rgba(10,6,14,.55);border:1px solid var(--k3);flex:none}\n#kStore .sl{font-size:11px;color:var(--kg);flex:none}#kStore .kinv{display:flex;gap:3px;flex:none}#kStore .kinv button{min-height:30px;padding:1px 6px;flex:none}#kStore .kinv span{display:none}#kStore .kinv b{font-size:13px;margin-left:2px}\n#kStore .kb{flex:none;min-height:30px;font-size:11.5px;padding:0 8px;white-space:nowrap}#kStore .kb b{color:#ffd23a;font-weight:400}#kOdds{display:none}\n#kStashP{position:absolute;inset:0;z-index:25;display:none;background:rgba(8,5,12,.92);padding:12px;overflow:auto}#kStashP.on{display:block}\n#kStashP .sh{display:flex;align-items:center;gap:8px;margin-bottom:8px}#kStashP .sh b{color:var(--kg);font-weight:400;font-size:15px}#kStashP .sh small{color:var(--km);font-size:11px;flex:1}\n#kStashP .sg{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px}.sp{background:#0e0a12;border:2px solid #4e3a5a;min-height:74px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;color:var(--kt);font:inherit;font-size:10.5px;position:relative}\n.sp canvas{image-rendering:pixelated}.sp.tr{border-color:var(--kg)}.sp.no{opacity:.4}.sp em{position:absolute;left:3px;top:1px;font-style:normal;font-size:9px;color:var(--kg)}\n#kGacha{position:absolute;inset:0;z-index:24;display:none;flex-direction:column;background:radial-gradient(ellipse at 50% 70%,#3a2248 0,#170d20 55%,#090510);overflow:hidden}#kGacha.on{display:flex}\n#kGacha .gh{display:flex;align-items:center;gap:10px;padding:6px 12px;position:relative;z-index:3}#kGacha .gh>b{font-size:17px;color:#ffd890;text-shadow:2px 2px 0 #6a3a00}#gPity{font-size:11.5px;color:var(--km);flex:1}#gPity i{font-style:normal;color:#ffd23a}\n.g3{position:relative;flex:1;min-height:0}#g3c{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}\n.gbar{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:flex;align-items:flex-end;gap:10px;z-index:2;transition:opacity .25s}\n.gmat{display:flex;align-items:center;gap:6px;background:rgba(14,8,20,.8);border:2px solid #4e3a5a;padding:3px 6px}.gmat button{background:none;border:0;color:var(--kt);font:inherit;font-size:16px;cursor:pointer;padding:0 6px;min-height:40px}\n.gmat .cur{display:flex;align-items:center;gap:6px;font-size:13px;min-width:110px;justify-content:center}.gmat canvas{width:22px;height:22px;image-rendering:pixelated}.gmat .cur b{color:#ffd23a;font-weight:400}\n.gbig{min-height:52px!important;font-size:15px!important;padding:0 20px!important;box-shadow:0 4px 0 #000}.gbig small{display:block;font-size:11px;opacity:.8}\n.godds{position:absolute;left:12px;bottom:12px;font-size:10.5px;color:var(--km);text-shadow:1px 1px 0 #000;line-height:1.5;z-index:2}.godds b{color:var(--kt);font-weight:400}\n.gnow{position:absolute;left:50%;bottom:16%;transform:translateX(-50%);text-align:center;pointer-events:none;z-index:2;opacity:0}.gnow.on{animation:gnw .35s steps(5) forwards}\n.gnow b{display:block;font-size:30px;font-weight:400;text-shadow:3px 3px 0 #000}.gnow small{font-size:12px;color:var(--km);text-shadow:1px 1px 0 #000}@keyframes gnw{0%{opacity:0;transform:translate(-50%,10px) scale(1.4)}100%{opacity:1;transform:translateX(-50%)}}\n.gtap{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);font-size:11px;color:var(--km);z-index:2;pointer-events:none}\n.gskip{position:absolute;right:12px;top:6px;z-index:4}\n.gsumm{position:absolute;inset:0;z-index:5;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(9,5,14,.86);padding:10px}.gsumm.on{display:flex}\n.gsumm h2{margin:0;font-size:18px;font-weight:400;color:#ffd890;text-shadow:2px 2px 0 #000}.gcards{display:grid;grid-template-columns:repeat(5,minmax(0,96px));gap:8px}.gcards.one{grid-template-columns:minmax(0,150px)}\n.gcard{aspect-ratio:.82;background:linear-gradient(#241830,#140c1c);border:3px solid var(--tc);box-shadow:0 0 0 2px #000,inset 0 0 18px var(--tg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;position:relative;animation:gci .3s steps(5) both}\n.gcard canvas{image-rendering:pixelated;max-width:76%;max-height:56%}.gcard b{font-weight:400;font-size:12px;color:var(--tc);text-shadow:1px 1px 0 #000}.gcard small{font-size:10px;color:var(--km)}.gcard .x{font-size:30px;color:#6a6270}\n.gcard.t2{box-shadow:0 0 0 2px #000,0 0 16px var(--tg),inset 0 0 22px var(--tg)}.gcard.t2::before{content:'\u2605';position:absolute;top:2px;right:5px;color:#ffd23a;font-size:13px}@keyframes gci{0%{opacity:0;transform:translateY(12px)}100%{opacity:1;transform:none}}\n.gsumm .gbt{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.gsumm .info{font-size:12px;color:var(--kt);text-align:center}\n.gflash{position:absolute;inset:0;pointer-events:none;opacity:0;background:var(--fc,#fff);z-index:4}.gflash.on{animation:gfl .55s ease-out}@keyframes gfl{0%{opacity:.75}100%{opacity:0}}\n@media (max-height:460px){#kGacha .gh{padding:3px 10px}#kGacha .gh>b{font-size:14px}.gbig{min-height:42px!important;font-size:13px!important;padding:0 14px!important}.gmat button{min-height:34px}.gcards{grid-template-columns:repeat(5,minmax(0,74px));gap:5px}.gnow b{font-size:24px}.godds{font-size:9px}}\n@media (max-height:460px) and (min-width:600px){#kStore{grid-column:1/-1}#kMid{grid-template-rows:auto auto auto minmax(0,1fr)!important}#kBoardWrap,#kCtl{grid-row:4!important}}\n";document.head.appendChild(st);}
const RAR=p=>p.fail?{c:'#8a8290',n:'실패',lv:0}:p.full?{c:'#ffd23a',n:'완성형 파츠',lv:4}:p.gold?{c:'#ffd23a',n:'황금 '+p.size+'칸',lv:4}:p.big?{c:'#c08cff',n:'큰 '+p.size+'칸',lv:3}:{c:'#9fd0ff',n:p.size+'칸',lv:1};
const TCOL=[['#9fd0ff','#9fd0ff33'],['#c08cff','#c08cff55'],['#ffd23a','#ffd23a66']];
const PAL=p=>p.gold||p.full?['#8a5a10','#d8a020','#ffd23a','#fff0a0']:p.fail?['#3a3440','#4a4450','#5a5460','#6a6470']:(M[p.mat]&&M[p.mat].p)||['#555','#777','#999','#bbb'];
const gEl=document.createElement('div');gEl.id='kGacha';
gEl.innerHTML=`<div class="gh"><b>조각 뽑기</b><span id="gPity"></span><button class="kb" id="gOddsB">확률</button><button class="kb" id="gStash"></button><button class="kb" id="gClose">← 도면으로</button></div>
<div class="g3"><canvas id="g3c"></canvas>
 <div class="gnow" id="gNow"><b></b><small></small></div><div class="gtap" id="gTap">화면을 누르면 빨리 열려요</div><button class="kb gskip" id="gSkip">건너뛰기 ▶▶</button>
 <div class="godds" id="gOdds"></div>
 <div class="gbar" id="gBar"><div class="gmat"><button id="gMp">◀</button><div class="cur" id="gMc"></div><button id="gMn">▶</button></div><button class="kb gold gbig" id="g1"></button><button class="kb gbig" id="g10"></button></div>
 <div class="gsumm" id="gSumm"><h2 id="gSh"></h2><div class="gcards" id="gCards"></div><div class="info" id="gInfo"></div><div class="gbt"><button class="kb gbig" id="gA1"></button><button class="kb gbig" id="gA10"></button><button class="kb gold gbig" id="gGo">도면에 놓으러 가기 →</button></div></div>
</div><div class="gflash" id="gFlash"></div>`;
root.appendChild(gEl);
{const st2=document.createElement('style');st2.textContent=`
#kGacha{background:radial-gradient(ellipse 70% 60% at 50% 42%,#4a2a5e 0,#24142f 45%,#0c0612 100%)}
#kGacha .gh{background:linear-gradient(rgba(0,0,0,.45),transparent);border:0}#kGacha .gh>b{font-size:19px;letter-spacing:1px;color:#ffe2a0;text-shadow:0 2px 0 #7a4a00,0 0 12px #ffb02066}
#kGacha .gh .kb{border-radius:999px;padding:0 14px;min-height:32px;background:rgba(30,18,40,.75);border:2px solid #6a4a82}
.pg{display:inline-flex;gap:4px;vertical-align:middle}.pg i{width:11px;height:11px;transform:rotate(45deg);background:#2a1e34;border:2px solid #8a6aa0}.pg i.on{background:#ffd23a;border-color:#fff0a0;box-shadow:0 0 8px #ffd23a}#gPity small{color:var(--km);font-size:11px;margin-left:4px}
.godds{display:none;left:50%!important;bottom:auto!important;top:52px;transform:translateX(-50%);background:rgba(20,12,28,.94);border:2px solid #8a6aa0;border-radius:10px;padding:10px 16px;font-size:12.5px!important;color:var(--kt)!important;z-index:6!important;text-shadow:none}.godds.on{display:block}
.gbar{gap:12px;bottom:14px}.gmat{border-radius:999px;border:2px solid #8a6aa0;background:rgba(20,12,28,.85);padding:2px 10px;box-shadow:0 4px 0 #000}
.gbig{border-radius:14px!important;border:2px solid #ffe8a8!important;box-shadow:0 4px 0 #6a3a00,0 0 18px #ffb02044!important}#g10{background:linear-gradient(#b070ff,#6a2ac0)!important;color:#fff!important;border-color:#e0c8ff!important;box-shadow:0 4px 0 #3a1470,0 0 18px #b070ff55!important}
#gA10{background:linear-gradient(#b070ff,#6a2ac0)!important;color:#fff!important;border-color:#e0c8ff!important}.gbig{white-space:nowrap;min-width:112px}#g10,#gA10{min-width:190px}
#g1::before,#gA1::before{content:'◓ '}#g10::before,#gA10::before{content:'✦ '}
.gsumm{background:radial-gradient(ellipse at 50% 40%,rgba(40,22,52,.92),rgba(8,4,12,.95))}.gsumm h2{font-size:22px;color:#ffe2a0;text-shadow:0 2px 0 #7a4a00,0 0 14px #ffb02066}
.gcard{border-radius:10px;background:linear-gradient(160deg,#2e1e3c,#140c1c)}.gcard.t1{background:linear-gradient(160deg,#3a2056,#160c22)}.gcard.t2{background:linear-gradient(160deg,#5a3a10,#1c1008)}
`;document.head.appendChild(st2);}
/* ui2: 글 줄이고 큰 숫자 · 그림 + 이름 (긴 설명은 title 툴팁) */
{const st3=document.createElement('style');st3.textContent=`
#kStore{gap:5px}#kStore .kinv button{min-height:34px;padding:1px 7px 1px 4px;gap:4px}#kStore .kinv canvas{width:24px;height:24px}#kStore .kinv b{font-size:15px;margin-left:1px}
#kStore .kb{font-size:12px;padding:0 9px}#kStore .kb b{font-size:14px;margin-left:2px}
#bench #kName{display:none}
#kHead{flex-wrap:nowrap;align-items:baseline;gap:8px;min-width:0}#kHead .nm{font-size:20px;font-weight:400;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;text-shadow:1px 1px 0 #000}#kHead .sw{font-size:12px;color:var(--km);white-space:nowrap}
.kbig{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:6px 0 4px}.kbig>div{background:var(--k2);padding:5px 4px 4px;text-align:center;min-width:0;display:flex;flex-direction:column;justify-content:flex-end}
.kbig b{font-size:21px;font-weight:400;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kbig small{font-size:10.5px;color:var(--km);margin-top:1px}
.kbig .pb{display:block;height:7px;background:#0e0a12;border:1px solid var(--k3);margin:4px 6px 0;position:relative}.kbig .pb i{position:absolute;left:0;top:0;bottom:0;background:var(--kg)}
.kstar{display:flex;align-items:baseline;gap:2px;font-size:19px;color:#ffd23a;line-height:1.2;margin:2px 0}.kstar s{text-decoration:none;color:var(--k3)}.kstar small{margin-left:auto;font-size:11px;color:var(--km)}
#kStat:empty{display:none}#kStat{margin-top:4px}
#kBtns{flex-wrap:nowrap;max-width:none}#kBtns .kb{white-space:nowrap;padding:4px 10px}
.kchip{font-size:11px;padding:1px 6px;background:var(--k1);border:1px solid var(--k3);color:var(--kt);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.kchip.set{color:#ffd23a;border-color:#5a4620}.kchip.off{color:var(--km)}
.kwpn .hd{font-size:14px;gap:6px;min-width:0}.kwpn .hd b{font-size:15px}.kwpn .hd .wn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.kwpn .ft{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px}
.ksk button,.kpart{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;font-size:12px;padding:3px 3px 4px;min-width:0;border:2px solid #4e3a5a;border-bottom:3px solid var(--gc,#4e3a5a)}
.ksk button{min-height:72px}.ksk button.full{border-left:2px solid #4e3a5a}.ksk button.on,.kpart.on{border-color:var(--kg);border-bottom-color:var(--gc,var(--kg))}
.ksk .n,.kpart .n{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ksk em,.kpart em{position:absolute;top:2px;right:3px;font-style:normal;font-size:10.5px;color:#ffd23a;background:rgba(10,6,14,.8);padding:0 3px;line-height:1.35}
.ksk button.emp{border-style:dashed;border-color:var(--k3);color:var(--km);background:rgba(14,10,18,.6)}.ksk button.emp .pl{font-size:24px;line-height:1;color:#5a4a66}
.kparts{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))}.kpart{background:var(--k2);border-color:transparent;border-bottom-color:var(--gc)}.kpart .kpic{margin:0 auto}
#bench h3.ksel{font-size:16px;margin-top:10px}.ksel small{color:#ffd23a;font-size:12px}
.kdf{display:grid;grid-template-columns:auto auto 1fr;align-items:baseline;gap:3px 10px;margin:2px 0 4px}.kdf span{font-size:12px;color:var(--km)}.kdf s{text-decoration:none;font-size:12px;color:var(--km);text-align:right}.kdf b{font-size:19px;font-weight:400}.kdf .up{color:#6ae07c}.kdf .dn{color:#e05a48}
.kact{display:flex;gap:6px;margin-top:8px;align-items:center}.kact #kEq{flex:1;min-height:44px;font-size:15px}.kact #kDis{font-size:11px;min-height:30px;flex:none}
@media (max-height:460px) and (min-width:600px){#kStore .kinv canvas{width:20px;height:20px}#kStore .kinv button,#kStore .kb{min-height:28px;padding:0 5px 0 3px}#kStore .kinv b{font-size:13px}
 #kStore .sl,#kStore .w,#kStore .kinv button:disabled{display:none}#kStore .kinv button.on{display:flex}#kHead .nm{font-size:16px}
 .kbig b{font-size:16px}.kbig small{font-size:9.5px}.kbig>div{padding:3px 2px}.kstar{font-size:15px}#kBtns{flex-wrap:wrap}#kBtns .kb{padding:2px 4px}
 .ksk button{min-height:56px;font-size:11px}.kpart{font-size:11px}.kparts{grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}.kdf b{font-size:16px}.kact #kEq{min-height:36px;font-size:13px}.kwpn .hd{font-size:12.5px}}
@media (max-width:600px){#kBtns{flex-wrap:wrap}}
`;document.head.appendChild(st3);}
const stashEl=document.createElement('div');stashEl.id='kStashP';root.appendChild(stashEl);
let gBusy=false,gRes=null;
const gMats=()=>Object.keys(M).filter(m=>m!=='myth'&&m!=='gold'&&okMat(m)&&canPull(m));
function gMsg(t){$('gInfo').textContent=t;$('gSumm').classList.remove('on');$('gSh').textContent='';$('gCards').innerHTML='';$('gSumm').classList.add('on');}
function gSync(){const fever=(G.fever||0)>0,ok=okMat(S.mat),have=G.inv[S.mat]||0,n=G.tray.length+G.pq.length;
  const mc=$('gMc');mc.innerHTML='';const cv=document.createElement('canvas');cv.width=cv.height=T;tile(cv.getContext('2d'),0,0,S.mat,T,3);mc.appendChild(cv);mc.insertAdjacentHTML('beforeend',`${M[S.mat].n} <b>${have}</b>`);
  const gt=gT();$('g1').innerHTML=fever?`★ 무료 뽑기<small>남은 ${G.fever}회</small>`:`1회<small>${M[S.mat].n} ${gt.c1}</small>`;$('g1').disabled=gBusy||!ok||!canPull()||(!fever&&have<gt.c1)||n>=STASH;
  $('g10').innerHTML=`10연<small>${M[S.mat].n} ${gt.c10} · 큰 조각 보장</small>`;$('g10').disabled=gBusy||fever||!ok||!canPull()||have<gt.c10||n+10>STASH;
  $('gA1').innerHTML=$('g1').innerHTML;$('gA1').disabled=$('g1').disabled;$('gA10').innerHTML=$('g10').innerHTML;$('gA10').disabled=$('g10').disabled;
  const pi=G.pity||0;$('gPity').innerHTML=`<span class="pg">${[0,1,2].map(i=>`<i class="${i<pi?'on':''}"></i>`).join('')}</span> <small>천장 · 실패 3번이면 다음은 큰 조각</small>`;
  $('gStash').innerHTML=`조각 보관함 ${n}/${STASH}`;$('gOdds').innerHTML='<b style="color:#ffe2a0">뽑기 확률</b><br>'+odds().map(q=>`${q.n} <b>${+(q.p*100).toFixed(q.p<.05?2:0)}%</b>`).join('<br>')+`<br><small>${gt.n} 재료: 1회 ${gt.c1} · 10연 ${gt.c10} (큰 조각 1개 보장)</small>`;
  $('gBar').style.opacity=gBusy?0:1;$('gBar').style.pointerEvents=gBusy?'none':'';if(gBusy)$('gOdds').classList.remove('on');$('gSkip').style.display=gBusy?'':'none';$('gTap').style.display=gBusy?'':'none';}
function gStepMat(d){if(gBusy)return;const L=gMats();if(!L.length)return;let i=L.indexOf(S.mat);i=(i+d+L.length)%L.length;S.mat=L[i];gSync();draw();}
function gOpen(){if(!S.bp)return;stashEl.classList.remove('on');gEl.classList.add('on');$('gSumm').classList.remove('on');$('gNow').classList.remove('on');
  if(window.G3D){if(!G3D.ready)G3D.init($('g3c'));G3D.size();G3D.loop();}if(!okMat(S.mat)){const L=gMats();if(L.length)S.mat=L[0];}gSync();}
function gClose(){if(gBusy&&window.G3D)G3D.skip();gEl.classList.remove('on');window.G3D&&G3D.stop();draw();}
function gFlash(c){const f=$('gFlash');f.style.setProperty('--fc',c);f.classList.remove('on');void f.offsetWidth;f.classList.add('on');}
function gSummary(){const res=gRes;gRes=null;gBusy=false;$('gNow').classList.remove('on');if(!res){gSync();return;}
  const box=$('gCards');box.className='gcards'+(res.length===1?' one':'');box.innerHTML='';
  res.forEach((p,i)=>{const r=RAR(p),t=window.G3D?G3D.tierOf(r):0,d=document.createElement('div');d.className='gcard t'+t;d.style.setProperty('--tc',TCOL[t][0]);d.style.setProperty('--tg',TCOL[t][1]);d.style.animationDelay=(i*40)+'ms';
    if(p.fail)d.innerHTML='<span class="x">✕</span>';else{const cv=document.createElement('canvas');pieceCanvas(p.full?Object.assign({},p,{mat:'gold'}):p,cv);d.appendChild(cv);}
    d.insertAdjacentHTML('beforeend',`<b>${r.n}</b><small>${p.full?S.bp.n:p.fail?'재료만 사라짐':M[p.mat].n}</small>`);box.appendChild(d);});
  const got=res.filter(p=>!p.fail&&!p.full).length,full=res.filter(p=>p.full).length,fail=res.filter(p=>p.fail).length;
  $('gSh').textContent=full?'★ 완성형 파츠!':res.some(p=>p.big)?'좋은 조각!':'뽑기 결과';
  $('gInfo').textContent=`보관함 +${got}`+(full?` · 완성 ${S.bp.n} ${full}개 → ${S.bp.kind==='part'?'무기 조립':'건설'}에서 써요`:'')+(fail?` · 실패 ${fail}`:'')+` · 지금 ${G.tray.length+G.pq.length}/${STASH}`;
  $('gSumm').classList.add('on');gSync();}
function gPull(n){if(gBusy)return;$('gSumm').classList.remove('on');const res=pull(n,true);if(!res){$('gSumm').classList.add('on');return;}gBusy=true;gRes=res;gSync();snd('pull');
  if(!window.G3D||!G3D.ready){gSummary();return;}
  G3D.pull(res,{rar:RAR,pal:PAL,onStep:(i,p,r,ph)=>{const t=G3D.tierOf(r);
      if(ph==='drop'){snd('rot');$('gNow').classList.remove('on');}
      if(ph==='open'){const nw=$('gNow');nw.querySelector('b').textContent=r.n+(p.full?'!':'');nw.querySelector('b').style.color=r.c;nw.querySelector('small').textContent=p.fail?'아무것도 안 나왔어요':p.full?S.bp.n+' 완성품':M[p.mat].n+(res.length>1?` · ${i+1}/${res.length}`:'');nw.classList.remove('on');void nw.offsetWidth;nw.classList.add('on');
        if(t===2){gFlash('#ffd23a');snd('gold');}else if(t===1){gFlash('#c08cff');snd('pull4');}else snd(p.fail?'no':'draw');}},onDone:gSummary});}
$('g3c').addEventListener('pointerdown',()=>{if(gBusy&&window.G3D)G3D.tap();});
$('gOddsB').onclick=()=>$('gOdds').classList.toggle('on');$('gMp').onclick=()=>gStepMat(-1);$('gMn').onclick=()=>gStepMat(1);
$('g1').onclick=$('gA1').onclick=()=>gPull(1);$('g10').onclick=$('gA10').onclick=()=>gPull(10);$('gClose').onclick=gClose;$('gGo').onclick=gClose;$('gSkip').onclick=()=>{window.G3D&&G3D.skip();};$('gStash').onclick=()=>{gClose();stashOpen();};
addEventListener('resize',()=>{if(gEl.classList.contains('on')&&window.G3D&&G3D.ready)G3D.size();});
/* 조각 보관함: 트레이 + 대기 조각 전부 보기, 눌러서 트레이 맨 앞으로 */
function stashOpen(){const L=[...G.tray.map((p,i)=>({p,from:'tray',i})),...G.pq.map((p,i)=>({p,from:'pq',i}))];
  stashEl.innerHTML=`<div class="sh"><b>조각 보관함 ${L.length}/${STASH}</b><small>트레이(금테)에 있는 조각을 도면에 끌어 놓아요. 보관 중인 조각을 누르면 트레이로 꺼내요.</small><button class="kb" id="sClose">닫기</button></div><div class="sg"></div>`;
  const g=stashEl.querySelector('.sg');if(!L.length)g.innerHTML='<div style="grid-column:1/-1;color:var(--km);text-align:center;padding:20px">비어 있어요 — 조각 뽑기에서 뽑아요</div>';
  L.forEach(({p,from,i})=>{const b=document.createElement('button'),r=RAR(p);b.className='sp'+(from==='tray'?' tr':'')+(okMat(p.mat)?'':' no');const cv=document.createElement('canvas');pieceCanvas(p,cv);cv.style.width=Math.min(52,cv.width*2.2)+'px';b.appendChild(cv);
    b.insertAdjacentHTML('beforeend',`<em>${from==='tray'?'트레이':'보관'}</em><span style="color:${r.rb?'#fff':r.c}">${r.n}</span><span style="color:var(--km)">${M[p.mat].n}</span>`);
    b.onclick=()=>{if(from==='pq'){const q=G.pq.splice(i,1)[0];if(G.tray.length>=trayCap())G.pq.unshift(G.tray.pop());G.tray.unshift(q);snd('rot');draw();}stashOpen();};g.appendChild(b);});
  stashEl.querySelector('#sClose').onclick=()=>{stashEl.classList.remove('on');draw();};stashEl.classList.add('on');}
return {snd,open,close,isOpen,load,entries,calc,solve,S,gOpen,gPull,editCustom,pull,place,evalPlace,groups,undo,hint,autoFill,recCraft,setTab:t=>{S.tab=t;draw();},setTimer:t=>{$('kTimer').textContent=t;}};})();
