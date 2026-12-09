// 내 체력 = 도트 얼굴 (둠의 상태바 얼굴 + RE7 심장박동 + 콜 오브 듀티 붉은 테두리). 막대·숫자 없음.
// 체력이 줄수록 상처·피가 늘고, 맞으면 찡그리며 맞은 쪽을 봄, 적을 잡으면 씩 웃음, 쓰러지면 눈을 감음.
window.FACE=(function(){'use strict';
const MAP=[
'....HHHHHHHH....',
'..HHHHHHHHHHHH..',
'.HHHHHHHHHHHHHH.',
'.HHSSHHSSSSHSHH.',
'.HSSSSSSSSSSSSH.',
'.HSSSSSSSSSSSDH.',
'.SSBBSSSSSSBBSD.',
'.SSEESSSSSSEESD.',
'.SSSSSSNNSSSSSD.',
'.SSSSSSNNSSSSDD.',
'..SSSSSSSSSSSD..',
'..SSSSSSSSSSSD..',
'...SSSSSSSSSD...',
'....SSSSSSDD....',
'..AAAAAAAAAAAA..',
'.AAGAAAAAAAAGAA.'];
const C={H:'#4a2e22',S:'#e8b48a',D:'#c48a68',B:'#3a2218',N:'#c48a68',A:'#d8a84a',G:'#fff0b0'};
const R='#c0201a',RD='#7a1010',BR='#8a5a9a';
const BLOOD=[[],
 [[12,4,R],[13,5,RD]],
 [[2,8,R],[3,9,RD],[10,9,BR],[11,9,BR]],
 [[6,3,R],[7,4,R],[7,5,RD],[12,9,R],[12,10,R],[12,11,RD],[3,4,BR]],
 [[8,3,R],[8,4,RD],[4,10,R],[4,11,RD],[5,12,R],[10,12,R],[11,11,RD],[2,6,R],[6,9,RD]]];
let cv,cx,st={look:0,hurt:0,grin:0,kills:-1,tier:-1,key:''};
function px(x,y,c){cx.fillStyle=c;cx.fillRect(x,y,1,1);}
function draw(tier,down){cx.clearRect(0,0,16,16);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){const k=MAP[y][x];if(k==='.'||k==='E')continue;px(x,y,C[k]);}
  for(let t=1;t<=tier;t++)for(const [x,y,c] of BLOOD[t])px(x,y,c);
  // 눈
  const shut=down||(st.hurt>0&&!(st.ouch>0)),low=tier>=4&&!(st.ouch>0);// 큰 피해(아야)는 눈을 크게 뜸 (둠 ST_MUCHPAIN)
  if(shut){for(const x of [3,4,11,12])px(x,7,'#2a1410');}
  else{const lk=st.look;for(const [a,b] of [[3,4],[11,12]]){px(a,7,'#fff');px(b,7,'#fff');px(lk<0?a:lk>0?b:(a===3?b:a),7,'#1a1a2a');}
    if(low){px(3,7,C.S);px(12,7,C.S);}}// 많이 다치면 눈이 반쯤 감김
  if(tier>=3&&!down){px(3,6,C.S);px(12,6,C.S);px(3,7,'#2a1410');}// 찡그린 눈썹
  // 입
  if(down){for(let x=6;x<10;x++)px(x,11,'#2a1410');px(5,12,RD);}
  else if(st.ouch>0){for(let x=6;x<10;x++){px(x,10,'#2a1410');px(x,13,'#2a1410');}for(let y=11;y<13;y++){px(6,y,'#2a1410');px(9,y,'#2a1410');px(7,y,'#5a1a14');px(8,y,'#5a1a14');}px(3,5,C.H);px(12,5,C.H);}// 아야: 벌린 입 + 치켜뜬 눈썹 1초
  else if(st.grin>0){for(let x=5;x<11;x++)px(x,11,'#fff');px(5,10,'#2a1410');px(10,10,'#2a1410');px(4,10,'#2a1410');px(11,10,'#2a1410');}
  else if(st.hurt>0||tier>=4){for(let x=6;x<10;x++)px(x,11,'#2a1410');for(let x=7;x<9;x++)px(x,12,'#2a1410');}
  else if(tier>=2){for(let x=6;x<10;x++)px(x,11,'#7a4030');px(5,12,'#7a4030');px(10,12,'#7a4030');}
  else{for(let x=6;x<10;x++)px(x,11,'#7a4030');}}
function init(){cv=document.getElementById('faceC');if(!cv)return false;cx=cv.getContext('2d');return true;}
let idleT=0;
return {
  hurt(k,sx){st.hurt=.2;if(k>=.2)st.ouch=1;const b=document.getElementById('bl');if(b){if(sx!=null)b.style.setProperty('--fx',(sx>0?-2:2)+'px');b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');}},// 눈 감기 200ms (Q3 PAIN_TWITCH) · 최대체력 20% 넘게 맞으면 아야 1초 (둠) · 맞은 반대쪽으로 2px
  grin(){st.grin=.7;},// 내가 잡았을 때만 (hitfx.js)
  look(a){// a: 화면 기준 맞은 방향(라디안). 오른쪽에서 맞으면 오른쪽을 봄
    const s=Math.sin(a);st.look=s>.35?-1:s<-.35?1:0;st.lookT=1.2;},
  tick(dt,r,down,kills,lvTxt,xpR,manaR,downT){if(!cv&&!init())return;
    st.hurt-=dt;st.grin-=dt;st.ouch=(st.ouch||0)-dt;if(st.lookT>0){st.lookT-=dt;if(st.lookT<=0)st.look=0;}
    else{idleT-=dt;if(idleT<=0){idleT=1.5+Math.random()*2.5;st.look=Math.random()<.5?0:Math.random()<.5?-1:1;st.lookT=.6;}}// 가끔 두리번
    const tier=down?4:r>.8?0:r>.6?1:r>.4?2:r>.2?3:4,key=[tier,down,st.hurt>0,st.grin>0,st.ouch>0,st.look].join();
    if(key!==st.key){st.key=key;draw(tier,down);}
    document.getElementById('lvT').style.setProperty('--x',xpR.toFixed(3));// 저체력 테두리·맥박은 hitfx.js (≤30%·≤15% 2단계)
    document.getElementById('lvT').textContent=down?Math.ceil(downT)+'초':lvTxt;}};})();
