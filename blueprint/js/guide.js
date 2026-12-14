/* 처음 하는 법 — 메뉴 · 작업대 ? 버튼 · 첫 판 시작 때 한 번. 그림은 실제 게임 화면(guide/*.jpg) */
window.GUIDE=(function(){'use strict';
const P=[
 {t:'요새를 지키는 게임',img:'fort',l:[
  '적이 길을 따라 몰려와 성 안의 <b>코어</b>를 부수려고 해요. 코어 체력이 0이 되면 끝이에요.',
  '웨이브는 <b>준비 → 레이드</b>를 반복해요. <b>50웨이브</b>까지 버티면 이겨요.',
  '25웨이브에 성기사, 50웨이브에 용사 파티가 와요.']},
 {t:'준비 시간',img:'build',l:[
  '웨이브 사이에 <b>90초</b>가 주어져요. 이때 무기를 만들고 요새를 손봐요.',
  '왼쪽 위에 <b>다음에 올 적</b>과 <b>방향</b>이 떠요. 그쪽 벽을 먼저 챙기세요.',
  '준비가 끝났으면 <b>레이드 시작</b>을 눌러 바로 시작해도 돼요.']},
 {t:'레이드',img:'raid',l:[
  '성벽 <b>총안</b> 뒤에서 쏘면 받는 피해 절반을 성벽이 대신 받아요.',
  '적은 벽을 부수고 들어와요. 부서진 벽은 다음 준비 시간에 <b>E</b>로 고쳐요.',
  '레벨이 오르면 카드 3장 중 하나를 골라요. 클릭하거나 <b>1·2·3</b> 키.']},
 {t:'도면 제작',img:'make',l:[
  '<b>작업대</b>에서 만들 파츠의 도면을 고르고 <b>뽑기</b>로 조각을 받아요.',
  '조각을 판에 놓아 칸을 다 채우면 <b>제작</b>. 조각으로 많이 채울수록 별이 올라가요.',
  '같은 색 조각을 붙이면 <b>합체 특성</b>이 생겨요. 어두운 칸은 아직 없는 도면이에요.']},
 {t:'무기 조립',img:'asm',l:[
  '무기 하나에 파츠 4개 — 총은 <b>몸통 · 총열 · 탄창 · 조준점</b>, 마법은 자루 · 헤드 · 코어 · 정령.',
  '<b>소켓</b>을 누르면 거기 맞는 파츠만 떠요. 고르면 바뀌는 수치가 바로 보여요.',
  '몸통 · 총열 · 탄창이 같은 세트면 궁극기(<b>Q</b>)가 생겨요.']},
 {t:'요새 손보기',img:'fort',l:[
  '<b>기지 도면</b>(H)에서 넓이(한 변 6 · 7 · 8m), 층수(2층 · 3층), 모서리 탑, 안뜰 시설을 바꿔요.',
  '층을 올리면 성 안 경사로로 위층 총안까지 올라가요. 높을수록 치명타가 잘 터져요.',
  '<b>건설</b>로 벽 · 기둥 · 계단 같은 블록을 직접 놓을 수도 있어요.'],btn:'건설 따라 하기'},
 {t:'조작',img:null,keys:true}];
const KEYS=[['WASD','이동'],['마우스','조준'],['좌클릭','사격'],['우클릭','정밀 조준'],['R','장전'],['Q','궁극기'],['1~4','무기 바꾸기'],['Tab','작업대'],['H','기지 도면'],['B','건설'],['E','수리 · 문 · 시설'],['G','레이드 시작'],['C','앉기'],['V','3인칭'],['F','원소']];
const PAD=[['왼쪽 아래 원','이동'],['화면 끌기','조준'],['사격 버튼','사격'],['위쪽 버튼','건설 · 작업대 · 기지 · 메뉴'],['빛나는 버튼','문 · 수리 · 시설']];
let el=null,i=0,held=false;
function css(){const s=document.createElement('style');s.textContent=`
#guide{z-index:40}#guide .box{max-width:880px;padding:0;display:flex;flex-direction:column}
#guide .gh{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:2px solid #3a2a44}#guide .gh h1{margin:0;font-size:18px}#guide .gh span{margin-left:auto;color:#9a8ca6;font-size:13px}
#guide .gb{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;padding:14px;align-items:start}
#guide .gb img{width:100%;display:block;border:2px solid #3a2a44;image-rendering:auto}
#guide ol{margin:0;padding:0;list-style:none;counter-reset:n}#guide li{counter-increment:n;position:relative;padding:0 0 12px 30px;font-size:14px;line-height:1.6;color:#d8cfdc}
#guide li::before{content:counter(n);position:absolute;left:0;top:1px;width:20px;height:20px;line-height:20px;text-align:center;font-size:12px;background:#2a1e32;border:2px solid #4e3a5a;color:#e8e0ea}
#guide li b{color:#fff;font-weight:400;border-bottom:2px solid #6a5478}
#guide .gk{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;grid-column:1/-1}#guide .gk div{display:flex;gap:8px;align-items:center;font-size:13px;color:#cfc6d4}
#guide kbd{font:inherit;font-size:12px;min-width:44px;text-align:center;padding:3px 6px;background:#120d16;border:2px solid #4e3a5a;border-bottom-width:4px;color:#fff}
#guide .gf{display:flex;align-items:center;gap:6px;padding:10px 14px;border-top:2px solid #3a2a44}#guide .gd{display:flex;gap:4px;margin-right:auto}
#guide .gd button{width:28px;height:28px;font:inherit;font-size:12px;background:#1a1220;color:#9a8ca6;border:2px solid #3a2a44}#guide .gd button.on{color:#fff;border-color:#c89a5a}
#guide .gf .mb{width:auto;margin:0;padding:6px 16px;min-height:36px}#gTut{width:auto;margin:2px 0 0 30px;padding:6px 16px;min-height:36px}#guide .gts{display:block;margin:6px 0 0 30px;font-size:12.5px;color:#ffd890}
@media (max-height:460px),(max-width:700px){#guide .gb{grid-template-columns:1fr 1.1fr;gap:10px;padding:10px}#guide li{font-size:12.5px;padding-bottom:7px}#guide .gh{padding:6px 12px}#guide .gh h1{font-size:15px}#guide .gf{padding:6px 12px}#guide .gk{grid-template-columns:repeat(2,1fr)}}`;document.head.appendChild(s);}
function draw(){const p=P[i],T=window.W&&W.TOUCH;
  el.querySelector('.gh h1').textContent=p.t;el.querySelector('.gh span').textContent=(i+1)+' / '+P.length;
  el.querySelector('.gb').innerHTML=p.keys?`<div class="gk">${(T?PAD:KEYS).map(([k,v])=>`<div><kbd>${k}</kbd>${v}</div>`).join('')}</div>`:
    `<img src="guide/${p.img}.jpg" alt=""><div><ol>${p.l.map(x=>`<li>${x}</li>`).join('')}</ol>${p.btn&&window.BTUT?`<button class="mb go" id="gTut">${p.btn}</button><small class="gts"></small>`:''}</div>`;
  {const b=el.querySelector('#gTut');if(b)b.onclick=()=>{const g=window.GM&&GM.G;if(g&&g.phase==='build'){close();BTUT.start();}else{try{localStorage.removeItem('bf_btut');}catch(_){}el.querySelector('.gts').textContent=T?'준비 시간에 건설 버튼을 누르면 시작해요':'준비 시간에 B를 누르면 시작해요';}};}
  el.querySelector('.gd').innerHTML=P.map((_,k)=>`<button class="${k===i?'on':''}" data-k="${k}">${k+1}</button>`).join('');
  el.querySelectorAll('.gd button').forEach(b=>b.onclick=()=>{i=+b.dataset.k;draw();});
  el.querySelector('#gPrev').style.visibility=i?'visible':'hidden';el.querySelector('#gNext').textContent=i<P.length-1?'다음':'시작하기';}
function open(k){if(!el){css();el=document.createElement('div');el.className='pan';el.id='guide';
  el.innerHTML='<div class="box"><div class="gh"><h1></h1><span></span></div><div class="gb"></div><div class="gf"><div class="gd"></div><button class="mb" id="gPrev">이전</button><button class="mb go" id="gNext">다음</button><button class="mb" id="gX">닫기</button></div></div>';
  document.body.appendChild(el);el.querySelector('#gPrev').onclick=()=>{if(i>0){i--;draw();}};el.querySelector('#gNext').onclick=()=>{if(i<P.length-1){i++;draw();}else close();};el.querySelector('#gX').onclick=close;
  addEventListener('keydown',e=>{if(!el.classList.contains('open'))return;if(e.code==='ArrowRight'){e.preventDefault();el.querySelector('#gNext').click();}if(e.code==='ArrowLeft'){e.preventDefault();el.querySelector('#gPrev').click();}if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}},true);}
  i=k|0;draw();if(document.pointerLockElement)document.exitPointerLock();el.classList.add('open');if(!held&&window.GM&&GM.G&&GM.G.phase!=='menu'){GM.G.pause++;held=true;}try{localStorage.setItem('bf_guide','1');}catch(_){}}
function close(){if(el)el.classList.remove('open');if(held){GM.G.pause=Math.max(0,GM.G.pause-1);held=false;}}
const seen=()=>{try{return !!localStorage.getItem('bf_guide');}catch(_){return true;}};
return {open,close,seen,get isOpen(){return !!el&&el.classList.contains('open');}};})();
