/* 건설 따라 하기: 준비 시간에 처음 건설 모드를 열 때 한 번, 처음 하는 법 6쪽의 '건설 따라 하기' 단추.
   단계마다 실제로 해 보면 다음으로 넘어감 (GM.doPlace, GM.doRemove 를 감싸서 알아챔). 게임 규칙은 안 건드림 */
window.BTUT=(function(){'use strict';
const LSK='bf_btut',T=()=>!!(window.W&&W.TOUCH),B=()=>GM.BUILD,G=()=>GM.G,$=id=>document.getElementById(id);
let el=null,on=false,i=0,ev={},rot0=0,hiEl=null,endT=0;
const K=(pc,touch)=>T()?`<b>${touch}</b>`:`<kbd>${pc}</kbd>`,
  KR=(pc,touch)=>T()?`<b>${touch}</b> 버튼으로`:`<kbd>${pc}</kbd> 키로`,KL=(pc,touch)=>T()?`<b>${touch}</b> 버튼을`:`<kbd>${pc}</kbd> 키를`;
const STEPS=[
 {t:'건설 모드 열기',d:()=>`${KL('B','건설')} 눌러요.`,ok:()=>B().on},
 {t:'돌 블록 고르기',d:()=>T()?'아래 목록에서 <b>돌 블록</b>을 눌러요.':'<kbd>2</kbd> 키나 마우스 휠, 또는 아래 목록에서 <b>돌 블록</b>을 골라요.',hi:()=>document.querySelector('#bList [data-i="1"]'),ok:()=>B().on&&B().sel===1&&B().tool==='place'},
 {t:'땅에 놓기',d:()=>`땅을 보면 <b>초록 미리보기</b>가 떠요. ${T()?'<b>설치</b> 버튼으로':'<kbd>좌클릭</kbd>으로'} 놓아요. 빨강은 못 놓는 곳이고 아래에 까닭이 떠요.`,ok:()=>ev.block},
 {t:'위에 쌓기',d:()=>'방금 놓은 블록 <b>윗면</b>을 보고 한 번 더 놓아요. 받침 없는 허공에는 못 놓아요.',ok:()=>ev.stack},
 {t:'철거',d:()=>`${T()?'목록 끝 <b>철거</b>를 누르고':'<kbd>X</kbd> 키를 누르고'} 블록을 ${T()?'<b>철거</b> 버튼으로':'<kbd>좌클릭</kbd>으로'} 뜯어요. 재료 절반을 돌려받아요.`,hi:()=>$('bRemove'),ok:()=>ev.remove},
 {t:'건물 도면 만들기',d:()=>`${KR('Tab','작업대')} 작업대를 열고 위 칩 <b>건물</b>에서 <b>벽</b>을 골라 칸을 다 채운 뒤 <b>제작</b>. 완성한 건물은 건설 목록 끝에 붙어요.`,hi:()=>Bench.isOpen()&&Bench.S.cat!=='struct'?document.querySelector('#kBps .kchips button[data-c="struct"]'):null,skip:()=>G().structs.length>0,ok:()=>G().structs.length>0},
 {t:'건물 놓기',d:()=>`건설 모드(${K('B','건설')})에서 ${T()?'':'철거 중이면 <kbd>X</kbd>로 끄고 '}목록의 <b>건물</b>을 고르고 ${KR('R','회전')} 방향을 한 번 돌린 뒤 놓아요.`,hi:()=>document.querySelector('#bList [data-i="3"]'),ok:()=>ev.stamp&&ev.rot},
 {t:'건설 모드 닫기',d:()=>`${KL('B','건설')} 다시 누르면 무기로 돌아가요.`,ok:()=>!B().on}];
function css(){const s=document.createElement('style');s.textContent=`
#btut{position:fixed;top:64px;left:50%;transform:translateX(-50%);width:min(440px,92vw);z-index:45;background:rgba(20,14,26,.94);border:2px solid #4e3a5a;color:#e8e0ea;padding:10px 14px 10px;box-shadow:0 4px 0 rgba(0,0,0,.4);display:none}
#btut.on{display:block}#btut .bh{display:flex;align-items:center;gap:8px;font-size:12px;color:#9a8ca6}#btut .bh span{margin-left:auto}
#btut h3{margin:4px 0 4px;font-size:17px;font-weight:400;color:#fff}#btut p{margin:0 0 8px;font-size:13.5px;line-height:1.6}#btut p b{font-weight:400;color:#ffd890;border-bottom:2px solid #6a5478}
#btut kbd{font:inherit;font-size:12px;padding:1px 6px;background:#120d16;border:2px solid #4e3a5a;border-bottom-width:4px;color:#fff}
#btut .bd{display:flex;gap:4px;margin-bottom:8px}#btut .bd i{flex:1;height:5px;background:#2a1e32}#btut .bd i.ok{background:#c89a5a}#btut .bd i.now{background:#6a5478}
#btut .bf{display:flex;gap:6px;justify-content:flex-end}#btut .bf button{font:inherit;font-size:12px;padding:4px 10px;background:#1a1220;color:#cfc6d4;border:2px solid #3a2a44;cursor:pointer}
#btut.pass{border-color:#c89a5a}#btut.low{top:auto;bottom:10px;left:auto;right:10px;transform:none;width:min(330px,92vw)}#btut .tip{font-size:12.5px;color:#cfc6d4;margin:0 0 4px}
.btHi{border-color:#ffd23a!important;box-shadow:inset 0 0 0 2px #ffd23a,0 0 10px #ffd23a88!important;animation:btHi 1s ease-in-out infinite}@keyframes btHi{50%{box-shadow:inset 0 0 0 2px #ffd23a44,0 0 0 #0000}}
@media (max-width:700px),(max-height:460px){#btut{top:54px;width:min(380px,48vw);padding:5px 9px}#btut .bh{font-size:10.5px}#btut h3{font-size:14px;margin:1px 0 2px}#btut p{font-size:12px;line-height:1.45;margin-bottom:4px}#btut .bd{margin-bottom:5px}#btut .bf button{font-size:11px;padding:2px 7px}}
@media(prefers-reduced-motion:reduce){.btHi{animation:none}}`;document.head.appendChild(s);}
function mk(){if(el)return;css();el=document.createElement('div');el.id='btut';document.body.appendChild(el);}
function hook(){if(GM._btut)return;GM._btut=1;const P=GM.doPlace,R=GM.doRemove;
  GM.doPlace=function(){const b=B(),ok=b.ok,it=GM.buildItems()[b.sel],c0=b.cells&&b.cells[0]&&b.cells[0].slice();const r=P.apply(this,arguments);
    if(on&&ok&&it){if(it.kind==='block'){ev.block=1;if(i===3&&c0&&c0[1]>=1&&W.inC(c0[0],c0[1]-1,c0[2])&&W.CMAT[W.ci(c0[0],c0[1]-1,c0[2])])ev.stack=1;}else if(i===6)ev.stamp=1;}return r;};
  GM.doRemove=function(hit){const k=hit&&!hit.ground&&W.inC(hit.cx,hit.cy,hit.cz)?W.ci(hit.cx,hit.cy,hit.cz):-1,had=k>=0&&W.CMAT[k];const r=R.apply(this,arguments);if(on&&had&&!W.CMAT[k])ev.remove=1;return r;};}
function hi(e){if(hiEl&&hiEl!==e)hiEl.classList.remove('btHi');hiEl=e||null;if(hiEl)hiEl.classList.add('btHi');}
function draw(){const s=STEPS[i];el.innerHTML=`<div class="bh">건설 따라 하기<span>${i+1} / ${STEPS.length}</span></div><h3>${s.t}</h3><p>${s.d()}</p>
  <div class="bd">${STEPS.map((_,k)=>`<i class="${k<i?'ok':k===i?'now':''}"></i>`).join('')}</div><div class="bf"><button id="btSkip">이 단계 넘기기</button><button id="btX">그만하기</button></div>`;
  $('btSkip').onclick=()=>next(true);$('btX').onclick=()=>stop(true);}
function next(skipped){if(!skipped){try{window.Bench&&Bench.snd&&Bench.snd('combo',i+2);}catch(e){}el.classList.add('pass');if(!el.classList.contains('low'))try{el.animate([{transform:'translateX(-50%) scale(1.05)'},{transform:'translateX(-50%)'}],{duration:220,easing:'cubic-bezier(.05,.7,.1,1)'});}catch(e){}setTimeout(()=>el&&el.classList.remove('pass'),400);}
  i++;while(i<STEPS.length&&STEPS[i].skip&&STEPS[i].skip())i++;if(i===6)rot0=B().rot;if(i>=STEPS.length)return finish();draw();}
function finish(){hi(null);on=false;try{localStorage.setItem(LSK,'1');}catch(e){}window.FX&&FX.slam&&FX.slam('건설 따라 하기 완료','#ffd23a');try{window.Bench&&Bench.snd&&Bench.snd('perfect');}catch(e){}
  el.innerHTML=`<div class="bh">건설 따라 하기<span>완료</span></div><h3>이제 요새를 직접 손봐요</h3>
  <p class="tip">부서진 칸은 준비 시간에 ${KR('E','빛나는')} 고쳐요.</p><p class="tip">높이 12칸부터는 나무가 더 들고, 18칸부터는 블록 값이 2배예요.</p><p class="tip">벽 앞에 계단을 놓으면 위층 총안까지 올라갈 수 있어요.</p>
  <div class="bf"><button id="btX">닫기</button></div>`;$('btX').onclick=()=>stop(false);endT=setTimeout(()=>stop(false),9000);}
function stop(user){clearTimeout(endT);on=false;hi(null);if(el)el.classList.remove('on');if(user){try{localStorage.setItem(LSK,'1');}catch(e){}}}
function start(){mk();hook();clearTimeout(endT);on=true;i=0;ev={};rot0=B().rot;el.classList.add('on');while(STEPS[i].skip&&STEPS[i].skip())i++;draw();}
const seen=()=>{try{return !!localStorage.getItem(LSK);}catch(e){return true;}};
setInterval(()=>{if(!window.GM||!GM.G||!GM.BUILD)return;
  if(!on){if(!el||!el.classList.contains('on')){if(B().on&&G().phase==='build'&&!seen()&&!(window.COOP&&COOP.on))start();}return;}
  if(G().phase==='menu'||G().phase==='over'){stop(false);return;}
  const bo=!!(window.Bench&&Bench.isOpen&&Bench.isOpen());el.classList.toggle('low',bo);
  if(i===6&&B().rot!==rot0)ev.rot=1;
  const s=STEPS[i];hi(s.hi?s.hi():null);if(s.ok())next(false);},200);
return {start,stop,seen,get on(){return on;},get step(){return i;}};})();
