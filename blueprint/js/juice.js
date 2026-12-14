/* 연출 (fx_lab 시안 1~17번): 카드 · 도면 작업대 · 상자 강화 · 레벨 업. 게임 규칙은 안 건드리고 움직임만 얹는다.
   반짝임·빛 번짐 없이 움직임 · 도장 · 무광 파편. 끝 신호는 setTimeout (animation.finished는 헤드리스·백그라운드 탭에서 안 옴). */
window.FX=(function(){'use strict';
const $=id=>document.getElementById(id),R=Math.random,pick=a=>a[Math.floor(R()*a.length)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,SPD=RM?.05:1;
const css=document.createElement('style');css.textContent=`
#fxL{position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden}
#fxL>*{position:absolute}
.fxfl{font:700 18px Galmuri11,system-ui;color:#ffd23a;text-shadow:2px 2px 0 #000;white-space:nowrap;transform:translate(-50%,-50%)}
.fxst{padding:4px 14px;border:4px solid #c8413a;color:#c8413a;font:700 26px Galmuri11,system-ui;letter-spacing:4px;background:rgba(20,14,24,.35);white-space:nowrap}
.fxsl{left:0;right:0;text-align:center;font:700 44px Galmuri11,system-ui;text-shadow:3px 3px 0 #000;white-space:nowrap}.fxsl span{display:inline-block}
#cList{perspective:900px}
.card{animation:none!important;position:relative;transition:transform .16s ease-out;transform-style:preserve-3d}
.fxback{position:absolute;inset:-3px;border:3px solid var(--c);background:#16305a;background-image:linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px);background-size:16px 16px;display:grid;place-items:center;pointer-events:none}
.fxback i{width:60px;height:60px;border:3px solid rgba(239,230,216,.5);transform:rotate(45deg)}
#kBoardWrap{isolation:isolate}
.fxhz{position:absolute;z-index:-1;pointer-events:none;background:repeating-linear-gradient(45deg,#d8a84a 0 8px,#140e18 8px 16px);animation:fxhz 1s steps(8,end) infinite}
@keyframes fxhz{to{background-position:22.6px 0}}
#kMeter .cb{display:inline-block}#kMeter .bar i{transition:width .3s steps(4,end)}
.fxchips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.fxchips span{display:inline-block;background:#2c2420;border:2px solid #4a3e34;padding:2px 8px}
.fxchips b{display:inline-block;color:#ffd23a;font-weight:400;margin-right:4px}
.fxline{position:relative;display:block;margin-top:6px;padding:2px 8px;overflow:hidden}.fxline i{position:absolute;inset:0;transform-origin:left center;pointer-events:none}
@media(prefers-reduced-motion:reduce){.fxhz{animation:none}.card{transition:none}}
/* 모션 개편 (I03·I04·I13): 막대는 M3 짧은 시간으로 이어서 움직이고, 깜빡임은 모두 3Hz 아래 (WCAG 2.3.1) */
.card{transition:transform .12s cubic-bezier(.2,0,0,1),filter .12s linear}
#ultF{transition:height .2s cubic-bezier(.2,0,0,1)}#htF{transition:width .1s linear}
#ult.ready{animation:fxUlt 1.25s ease-in-out infinite}@keyframes fxUlt{50%{box-shadow:0 0 0 4px #ffd23a55}}
#amb i{animation:fxAmb .4s ease-in-out infinite alternate}@keyframes fxAmb{from{transform:none}to{transform:translateY(-6px)}}
#vig{transition:opacity .3s cubic-bezier(.05,.7,.1,1)}
.fxgi{width:10px;height:10px;box-shadow:inset -2px -2px 0 rgba(0,0,0,.35);left:0;top:0}
@media(prefers-reduced-motion:reduce){#ult.ready,#amb i{animation:none}}`;
document.head.appendChild(css);
const L=document.createElement('div');L.id='fxL';document.body.appendChild(L);
/* ---------- 공통 부품 ---------- */
function an(el,k,o){const d=Math.max(1,o.duration*SPD),dl=(o.delay||0)*SPD,it=o.iterations||1;try{el.animate(k,Object.assign({fill:'both',easing:'ease-out'},o,{duration:d,delay:dl}));}catch(e){}
  return new Promise(r=>setTimeout(r,dl+d*it+16));}
const wait=ms=>new Promise(r=>setTimeout(r,ms*SPD));
const mk=(cls,html)=>{const e=document.createElement('div');if(cls)e.className=cls;if(html!=null)e.innerHTML=html;L.appendChild(e);return e;};
const ctr=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r];};
function shake(el,p=4,ms=180){return an(el,[{transform:'none'},{transform:`translate(${p}px,${-p/2}px)`},{transform:`translate(${-p}px,${p/2}px)`},{transform:`translate(${p/2}px,0)`},{transform:'none'}],{duration:ms,easing:'linear',fill:'none'});}
function burst(x,y,cols,n=12,sp=70,sz=6){for(let i=0;i<n;i++){const p=mk('');p.style.cssText=`left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${pick(cols)}`;
  const a=R()*Math.PI*2,d=sp*(.5+R()*.7),dx=Math.cos(a)*d,dy=Math.sin(a)*d*.8-sp*.4,rt=(R()-.5)*540;
  an(p,[{transform:'translate(-50%,-50%)',opacity:1},{transform:`translate(${dx*.6}px,${dy*.6}px) rotate(${rt*.5}deg)`,opacity:1,offset:.45},{transform:`translate(${dx}px,${dy+sp*.7}px) rotate(${rt}deg)`,opacity:0}],{duration:620+R()*200,easing:'cubic-bezier(.2,.6,.4,1)'}).then(()=>p.remove());}}
function floatTxt(x,y,t,col){const f=mk('fxfl');f.textContent=t;f.style.left=x+'px';f.style.top=y+'px';f.style.color=col||'#ffd23a';
  an(f,[{transform:'translate(-50%,-50%) scale(1.6)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1,offset:.15},{transform:'translate(-50%,-50%)',opacity:1,offset:.7},{transform:'translate(-50%,-140%)',opacity:0}],{duration:1100}).then(()=>f.remove());}
function stamp(x,y,t,rot=-12){const s=mk('fxst');s.textContent=t;s.style.left=x+'px';s.style.top=y+'px';
  an(s,[{transform:`translate(-50%,-50%) rotate(${rot}deg) scale(2.8)`,opacity:0},{transform:`translate(-50%,-50%) rotate(${rot}deg) scale(.9)`,opacity:1,offset:.55},{transform:`translate(-50%,-50%) rotate(${rot}deg)`,opacity:1}],{duration:260,easing:'cubic-bezier(.5,0,.8,.6)'});
  setTimeout(()=>an(s,[{opacity:1},{opacity:0}],{duration:250}).then(()=>s.remove()),1300*SPD);return s;}
function slam(t,col,yFrac){const d=mk('fxsl');d.style.top=Math.round(innerHeight*yFrac)+'px';d.style.color=col||'#efe6d8';if(innerWidth<600)d.style.fontSize='30px';
  [...t].forEach((ch,i)=>{const s=document.createElement('span');s.textContent=ch===' '?' ':ch;d.appendChild(s);an(s,[{transform:'translateY(-40px) scale(1.3)',opacity:0},{transform:'translateY(4px) scaleY(.88)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:280,delay:i*40,easing:EDEC});});
  setTimeout(()=>an(d,[{opacity:1},{opacity:0,transform:'translateY(-10px)'}],{duration:200,easing:EACC}).then(()=>d.remove()),(t.length*40+1000)*SPD);}
function roll(el,to,ms,dec,pre){if(!el)return;const t0=performance.now(),from=1;let done=false;const f=k=>(pre||'')+(from+(to-from)*(1-Math.pow(1-k,3))).toFixed(dec);
  const tick=()=>{if(done)return;const k=Math.min(1,(performance.now()-t0)/(ms*SPD));el.textContent=f(k);if(k<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);setTimeout(()=>{done=true;el.textContent=f(1);},ms*SPD+20);}
const GRC={일반:'#9A9A94',희귀:'#4F7FB0',영웅:'#8A64A8',전설:'#C27A3A',신화:'#B0505E'};// 무광 등급 사다리 (WoW 품질색을 낮춘 것, 전설 = 탄 주황, 금색 아님)
const EDEC='cubic-bezier(.05,.7,.1,1)',EACC='cubic-bezier(.3,0,.8,.15)',ESTD='cubic-bezier(.2,0,0,1)';// 머티리얼3 강조 감속 · 강조 가속 · 표준

/* ---------- 1~5 카드 ---------- */
let busy=false;
/* 카드 (I06~I08, D1: M3 토큰 · M2 들어옴 225/나감 195 · 컴포즈 스프링 400): 화면 150ms 어둡게 → 아래 40px·0.92에서 280ms 강조 감속, 60ms 차례.
   희귀(3)는 뒷면으로 들어와 180ms 흔들림(예비동작) → 120ms+120ms 뒤집기로 한 번만 등급을 보여줌. 올리면 1.04·4px 들림 120ms, 나머지 85% */
function hover(el,els){el.onpointerenter=e=>{if(busy||e.pointerType==='touch')return;el.style.transform='translateY(-4px) scale(1.04)';els.forEach(o=>{if(o!==el)o.style.filter='brightness(.85)';});};
  el.onpointerleave=()=>{el.style.transform='';els.forEach(o=>o.style.filter='');};}
function cards(box,rs){const els=[...box.children].filter(e=>e.classList.contains('card'));if(!els.length)return;busy=true;const pan=box.closest('#cards')||box.parentNode;
  if(pan)an(pan,[{backgroundColor:'rgba(8,8,14,0)'},{backgroundColor:getComputedStyle(pan).backgroundColor}],{duration:150,easing:'linear',fill:'none'});
  const jobs=els.map((el,i)=>{const r=rs[i]|0;el.style.filter='';const p=an(el,[{transform:'translateY(40px) scale(.92)',opacity:0},{transform:'none',opacity:1}],{duration:280,delay:150+i*60,easing:EDEC});
    if(r<3)return p;const b=document.createElement('div');b.className='fxback';b.innerHTML='<i></i>';el.appendChild(b);
    return p.then(()=>wait(60+i*60)).then(()=>an(el,[{transform:'none'},{transform:'scaleY(.97) rotate(-2deg)',offset:.25},{transform:'rotate(2deg)',offset:.5},{transform:'rotate(-2deg)',offset:.75},{transform:'none'}],{duration:180,easing:'linear'}))
     .then(()=>an(el,[{transform:'rotateY(0)'},{transform:'rotateY(90deg) scale(1.06)'}],{duration:120,easing:EACC})).then(()=>{b.remove();return an(el,[{transform:'rotateY(-90deg) scale(1.06)'},{transform:'none'}],{duration:120,easing:EDEC});})
     .then(()=>{const [cx,cy]=ctr(el),c=getComputedStyle(el).getPropertyValue('--c')||'#C27A3A';burst(cx,cy,[c,'#efe6d8','#2a1e32'],12,80);});});
  Promise.all(jobs).then(()=>{els.forEach(el=>{el.getAnimations().forEach(a=>a.cancel());hover(el,els);});busy=false;});}
// 고르기: 80ms 0.97 눌림 → 220ms 가운데로 1.08 (나머지는 150ms 가속으로 떨어지며 사라짐) → '채택' 도장 → 200ms 닫힘
async function pickCard(el,box){busy=true;el.style.transform='';const els=[...box.children].filter(e=>e.classList.contains('card')),i=els.indexOf(el),[bx]=ctr(box),[x,y]=ctr(el),dx=Math.round(bx-x);els.forEach(o=>o.style.filter='');
  await an(el,[{transform:'none'},{transform:'scale(.97)'}],{duration:80,easing:ESTD});
  els.forEach((o,j)=>{if(o!==el)an(o,[{transform:'none',opacity:1},{transform:`translate(${(j-i)*12}px,60px)`,opacity:0}],{duration:150,easing:EACC});});
  await an(el,[{transform:'scale(.97)'},{transform:`translate(${dx}px,-12px) scale(1.08)`}],{duration:220,easing:EDEC});
  stamp(bx,y-20,'채택');burst(bx,y+40,['#efe6d8','#c8413a','#3a2a44'],10,80);await wait(320);
  await an(el,[{transform:`translate(${dx}px,-12px) scale(1.08)`,opacity:1},{transform:`translate(${Math.round(20-x)}px,${Math.round(20-y)}px) scale(.18)`,opacity:0}],{duration:200,easing:EACC});
  busy=false;}
// 리롤: M2 나감 195ms 가속, 40ms 차례로 오른쪽 퇴장
async function rerollOut(box){busy=true;const els=[...box.children].filter(e=>e.classList.contains('card'));els.forEach(e=>{e.style.transform='';e.style.filter='';});
  await Promise.all(els.map((el,i)=>an(el,[{transform:'none',opacity:1},{transform:`translateX(${Math.round(innerWidth*.3)}px) rotate(${6+i*2}deg)`,opacity:0}],{duration:195,delay:i*40,easing:EACC})));busy=false;}

/* ---------- 17 레벨 업 ---------- */
// 레벨 업 (I05): 퀘이크3 PULSE_SCALE 1.5 · PULSE_TIME 200ms 로 막대·숫자 튐, 무광 조각, 글자는 280ms 강조 감속 40ms 차례
function levelUp(){const f=$('xpF'),t=$('lvT');if(f&&f.parentNode)an(f.parentNode,[{transform:'scaleY(1.5)'},{transform:'none'}],{duration:200,easing:EDEC,fill:'none'});
  if(t){an(t,[{transform:'scale(1.5)'},{transform:'none'}],{duration:200,easing:EDEC,fill:'none'});const [x,y]=ctr(t);burst(x,y,['#efe6d8','#4f8fa0','#2a1e32'],10,50);}
  slam('레벨 업!','#ffd890',.16);}

/* ---------- 6~13 · 16 도면 작업대 ---------- */
const MC=m=>(window.D&&D.MAT[m]&&D.MAT[m].p)||['#555','#888','#aaa','#ddd'];
function geo(){const bc=$('kBoard'),S=window.Bench&&Bench.S;if(!bc||!S||!S.bp)return null;const r=bc.getBoundingClientRect(),cs=r.width/S.bp.Wd;return {bc,S,r,cs,at:(rr,cc)=>[r.left+cc*cs,r.top+rr*cs]};}
function cellBox(g,rr,cc,bg,bd){const [x,y]=g.at(rr,cc),o=mk('');o.style.cssText=`left:${x}px;top:${y}px;width:${g.cs}px;height:${g.cs}px;background:${bg};border:2px solid ${bd||'rgba(0,0,0,.45)'};box-shadow:inset 2px 2px 0 rgba(255,255,255,.15)`;return o;}
/* 조각 (I10, D6: NN/g 직접 반응 100ms · react-spring stiff 210/20 · default 170/26): 집기 100ms 1.06·2°·그림자 4px,
   놓기 90ms 감속으로 칸에 들어가 1px 넘쳤다 자리 잡기, 못 놓으면 ±4px 두 번 160ms 흔들고 300ms에 제자리 */
function grab(d){an(d,[{transform:'none',boxShadow:'0 0 0 rgba(0,0,0,0)'},{transform:'translateY(-4px) rotate(2deg) scale(1.06)',boxShadow:'0 4px 0 rgba(0,0,0,.45)'}],{duration:100,easing:ESTD});}
function release(d){if(!d||!d.isConnected)return;d.getAnimations().forEach(a=>a.cancel());an(d,[{transform:'translateY(-4px) rotate(2deg) scale(1.06)',boxShadow:'0 4px 0 rgba(0,0,0,.45)'},{transform:'translateY(1px)',boxShadow:'0 0 0 rgba(0,0,0,0)',offset:.55},{transform:'none',boxShadow:'0 0 0 rgba(0,0,0,0)'}],{duration:300,easing:ESTD,fill:'none'});}
function deny(d){if(!d||!d.isConnected)return;d.getAnimations().forEach(a=>a.cancel());an(d,[{transform:'none'},{transform:'translateX(4px)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(-4px)'},{transform:'none'}],{duration:160,easing:'linear',fill:'none'});}
/* 타격감 (테트리스 하드드롭ㆍ애니팡 연쇄 팡): 조각은 0.8칸 위에서 떨어져 눌렸다 펴지고, 닿는 순간 판이 칸 수만큼 덜컹 + 바닥 먼지 + 쿵 소리.
   줄이 차면 60ms 멈춘 듯 판이 하얗게 번쩍 → 칸이 차례로 부풀어 터지며 조각이 튐(소리는 칸마다 반음씩 올라감) → 콤보 수를 판 가운데 크게. 폰은 진동 */
const VIB=a=>{try{if(!RM&&navigator.vibrate)navigator.vibrate(a);}catch(e){}};
const SND=(k,a)=>{try{window.Bench&&Bench.snd&&Bench.snd(k,a);}catch(e){}};
const CC=[[12,'#ff5470'],[8,'#ffd23a'],[5,'#b77cff'],[3,'#4aa3ff'],[0,'#e8e8e8']];
function jolt(el,p,ms){if(RM||!el)return;const q=()=>(R()-.5)*p;an(el,[{transform:'none'},{transform:`translate(${q()}px,${p}px)`,offset:.12},{transform:`translate(${q()}px,${-p*.55}px)`,offset:.35},{transform:`translate(${q()*.5}px,${p*.3}px)`,offset:.6},{transform:`translate(0,${-p*.1}px)`,offset:.8},{transform:'none'}],{duration:ms,easing:'linear',fill:'none'});}
function big(g,t,col,fs,yk){const d=mk('fxfl');d.textContent=t;d.style.left=(g.r.left+g.r.width/2)+'px';d.style.top=(g.r.top+g.r.height*(yk||.45))+'px';d.style.fontSize=Math.round(fs)+'px';d.style.color=col;d.style.textShadow='3px 3px 0 #000,-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000';
  an(d,[{transform:`translate(-50%,-50%) scale(2.6) rotate(${(R()-.5)*16}deg)`,opacity:0},{transform:'translate(-50%,-50%) scale(.88)',opacity:1,offset:.22},{transform:'translate(-50%,-50%) scale(1.08)',offset:.36},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.75},{transform:'translate(-50%,-95%) scale(1)',opacity:0}],{duration:950,easing:'linear'}).then(()=>d.remove());}
function dust(x,y,cs){const sz=Math.max(4,cs*.16);for(const s of [-1,1]){const d=mk('');d.style.cssText=`left:${x}px;top:${y-sz}px;width:${sz}px;height:${sz}px;background:#b8b0a4`;
  an(d,[{transform:'translate(-50%,0) scale(1)',opacity:.85},{transform:`translate(${s*cs*.6-sz/2}px,${-cs*.28}px) scale(.35)`,opacity:0}],{duration:320,easing:EDEC}).then(()=>d.remove());}}
function popCell(g,r,c,n,few){const cl=g.S.cells[r+','+c],p=MC(cl&&cl.mat),[x,y]=g.at(r+.5,c+.5),o=cellBox(g,r,c,'#fff',p[0]);
  an(o,[{transform:'scale(1)',opacity:1},{transform:'scale(1.38)',opacity:.95,offset:.4},{transform:'scale(.15)',opacity:0}],{duration:250,easing:EDEC}).then(()=>o.remove());
  burst(x,y,[p[0],p[1],p[2]||p[1],'#fff'],few?3:6,g.cs*1.3,Math.max(4,g.cs*.16));SND('pop',n);}
function comboFx(g,c){const col=CC.find(q=>c>=q[0])[1];big(g,'콤보 '+c,col,Math.min(58,26+c*3),.6);SND('combo',c);}
function clearFx(g,lines,combo){const L=lines.length,mid=g.bc.closest('#kMid')||g.bc;
  an(g.bc,[{filter:'brightness(2.3)'},{filter:'brightness(2.3)',offset:.4},{filter:'none'}],{duration:150,easing:'linear',fill:'none'});
  jolt(mid,Math.min(16,5+L*4+(combo||0)*.6),260+L*60);VIB(L>=2?[30,30,60]:40);SND('boom',L);
  const seen=new Set();let k=0;
  lines.forEach(([ax,i])=>{lineFx(ax,i);
    Object.keys(g.S.cells).map(q=>q.split(',').map(Number)).filter(([r,c])=>(ax==='r'?r:c)===i).sort((a,b)=>ax==='r'?a[1]-b[1]:a[0]-b[0])
      .forEach(([r,c])=>{const id=r+','+c;if(seen.has(id))return;seen.add(id);const n=k++;setTimeout(()=>popCell(g,r,c,n),(150+n*30)*SPD);});});
  if(L>=2)setTimeout(()=>big(g,['','','더블!','트리플!'][L]||L+'줄 동시!','#ffd23a',Math.min(66,g.r.width*.15),.34),110*SPD);
  if(combo>1)setTimeout(()=>comboFx(g,combo),(230+k*30)*SPD);}
function drop(abs,mat,lines,combo,mine){const g=geo();if(!g)return;const p=MC(mat),n=abs.length,has=(r,c)=>abs.some(q=>q[0]===r&&q[1]===c);
  abs.forEach(([rr,cc],i)=>{const o=cellBox(g,rr,cc,p[1],p[0]);an(o,[{transform:`translateY(${-g.cs*.8}px) scale(1.15)`,opacity:.55},{transform:'translateY(0) scale(1.07,.84)',opacity:1,offset:.38},{transform:'translateY(1px) scale(.98,1.04)',offset:.64},{transform:'none'}],{duration:240,delay:i*12,easing:EACC}).then(()=>an(o,[{opacity:1},{opacity:0}],{duration:120})).then(()=>o.remove());});
  const hit=(92+n*12)*SPD;
  setTimeout(()=>{SND('thud',n);VIB(n>=4?25:12);jolt(g.bc,Math.min(9,2+n*1.2),170);
    abs.filter(([r,c])=>!has(r+1,c)).forEach(([r,c])=>{const [x,y]=g.at(r+1,c+.5);dust(x,y,g.cs);});},hit);
  if(lines&&lines.length)setTimeout(()=>clearFx(g,lines,combo),hit+60*SPD);
  else if(combo>1)setTimeout(()=>comboFx(g,combo),hit);
  if(combo){const cb=document.querySelector('#kMeter .cb');if(cb)an(cb,[{transform:`scale(${Math.min(2.4,1.4+combo*.12)}) rotate(${(R()-.5)*16}deg)`},{transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)',fill:'none'});}
  if(mine)setTimeout(()=>mergeFx(mine),hit);}
/* 칠하기 톡톡: 칸이 1.32배로 번쩍 튀었다 눌렸다 자리 잡고(200ms), 물감 방울 6개(재료 밝은색 4 + 흰색 2)가 사방으로 튐. 자동 채우기는 왼쪽 위부터 물결 */
function splat(x,y,p,cs){for(let k=0;k<6;k++){const sz=Math.max(4,cs*(.13+R()*.07)),a=k*Math.PI/3+R()*.7,d=cs*(.5+R()*.3),dot=mk('');dot.style.cssText=`left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${k%3?p[3]||p[2]:'#fff'};box-shadow:0 0 0 1px rgba(0,0,0,.5)`;
  an(dot,[{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(${Math.cos(a)*d-sz/2}px,${Math.sin(a)*d-sz/2}px) scale(.4)`,opacity:0}],{duration:300+R()*100,easing:EDEC}).then(()=>dot.remove());}}
function tok(list,n0,wave){const g=geo();if(!g||!list.length)return;const L=wave?list.slice().sort((a,b)=>(a[0]+a[1])-(b[0]+b[1])||a[0]-b[0]):list,st=wave?Math.min(28,700/L.length):0;
  L.forEach(([r,c,m],i)=>setTimeout(()=>{const p=MC(m),o=cellBox(g,r,c,p[1],p[0]),[x,y]=g.at(r+.5,c+.5);
    an(o,[{transform:'scale(1.32)',filter:'brightness(1.6)'},{transform:'scale(.86)',filter:'brightness(1.15)',offset:.35},{transform:'scale(1.05)',filter:'none',offset:.65},{transform:'none',filter:'none'}],{duration:200,easing:'linear'}).then(()=>an(o,[{opacity:1},{opacity:0}],{duration:90})).then(()=>o.remove());
    splat(x,y,p,g.cs);SND('tok',(n0||0)+(wave?i%15:0));if(!wave||i%4===0)VIB(6);},i*st*SPD));}
/* 도면을 다 채우면 왼쪽 위부터 대각선으로 칸이 연달아 터지고 마지막에 크게 덜컹 */
function full(){const g=geo();if(!g)return;const ks=Object.keys(g.S.cells).filter(q=>g.S.cells[q].mat).map(q=>q.split(',').map(Number)).sort((a,b)=>(a[0]+a[1])-(b[0]+b[1])||a[0]-b[0]),st=Math.min(22,700/Math.max(1,ks.length));
  setTimeout(()=>{ks.forEach(([r,c],i)=>setTimeout(()=>popCell(g,r,c,i%25,1),i*st*SPD));setTimeout(()=>{jolt(g.bc.closest('#kMid')||g.bc,12,360);VIB([40,40,90]);SND('boom',3);},(ks.length*st+120)*SPD);},480*SPD);}
function lineFx(ax,i){const g=geo();if(!g)return;const ks=Object.keys(g.S.cells).map(k=>k.split(',').map(Number)).filter(([r,c])=>(ax==='r'?r:c)===i).sort((a,b)=>ax==='r'?a[1]-b[1]:a[0]-b[0]);if(!ks.length)return;
  const a=ks[0],b=ks[ks.length-1],[x0,y0]=g.at(a[0],a[1]),ru=mk('');
  ru.style.cssText=ax==='r'?`left:${x0}px;top:${y0+g.cs/2-2}px;height:4px;width:${(b[1]-a[1]+1)*g.cs}px;background:#efe6d8;transform-origin:left center`:`left:${x0+g.cs/2-2}px;top:${y0}px;width:4px;height:${(b[0]-a[0]+1)*g.cs}px;background:#efe6d8;transform-origin:center top`;
  an(ru,[{transform:ax==='r'?'scaleX(0)':'scaleY(0)'},{transform:'none'}],{duration:200,easing:'cubic-bezier(.3,0,.2,1)'}).then(()=>{an(ru,[{opacity:1},{opacity:0}],{duration:300,delay:120}).then(()=>ru.remove());
    ks.forEach(([r,c],j)=>{const cl=g.S.cells[r+','+c];if(!cl||!cl.mat)return;const p=MC(cl.mat),o=cellBox(g,r,c,p[1],p[0]);
      an(o,[{transform:'none',filter:'brightness(1)'},{transform:`translateY(${-g.cs*.22}px) scale(1.08)`,filter:'brightness(1.25)',offset:.4},{transform:'none',filter:'brightness(1)'}],{duration:300,delay:j*30,easing:ESTD}).then(()=>o.remove());});});}
function mergeFx(mine){const g=geo();if(!g||!mine||!mine.ps)return;const ks=mine.ps.flatMap(p=>p.keys).map(k=>k.split(',').map(Number));if(ks.length<2)return;
  const cy=ks.reduce((s,q)=>s+q[0],0)/ks.length,cx=ks.reduce((s,q)=>s+q[1],0)/ks.length,mat=(g.S.cells[ks[0].join(',')]||{}).mat,p=MC(mat);
  ks.forEach(([r,c],j)=>{const o=cellBox(g,r,c,p[1],p[0]),dx=(cx-c)*g.cs*.3,dy=(cy-r)*g.cs*.3;
    an(o,[{transform:'none'},{transform:`translate(${dx}px,${dy}px) scale(.82)`,offset:.45},{transform:'scale(1.12)',offset:.75},{transform:'none'}],{duration:350,delay:j*12,easing:'cubic-bezier(.6,0,.4,1)'}).then(()=>an(o,[{opacity:1},{opacity:0}],{duration:120})).then(()=>o.remove());});
  setTimeout(()=>{const [x,y]=g.at(cy+.5,cx+.5);burst(x,y,[p[0],p[1],p[2],'#2a1e32'],16,g.cs*1.6,Math.max(5,g.cs*.14));},170*SPD);}
function hazard(on){const w=$('kBoardWrap'),bc=$('kBoard');if(!w||!bc)return;let hz=w.querySelector('.fxhz');if(!on){if(hz)hz.remove();return;}
  if(!hz){hz=document.createElement('div');hz.className='fxhz';w.prepend(hz);}const rb=bc.getBoundingClientRect(),rw=w.getBoundingClientRect();
  Object.assign(hz.style,{left:(rb.left-rw.left-9)+'px',top:(rb.top-rw.top-9)+'px',width:(rb.width+18)+'px',height:(rb.height+18)+'px'});}
function pull(res,tray){const tr=$('kTray');if(!tr||!res)return;let k=0;
  for(const p of res){const i=tray.indexOf(p);if(i<0)continue;const s=tr.children[i];if(!s)continue;const cv=s.querySelector('canvas'),rare=p.gold||p.size>=4,dl=k++*90;
    if(rare&&cv)cv.style.filter='brightness(0)';
    an(s,[{transform:'translateY(-160px) rotate(-10deg)',opacity:0},{transform:'translateY(4px) scaleY(.88)',opacity:1,offset:.72},{transform:'none',opacity:1}],{duration:350,delay:dl,easing:EDEC}).then(()=>{
      s.getAnimations().forEach(a=>a.cancel());const [x,y,r]=ctr(s);burst(x,r.bottom,['#4e3a5a','#2a1e32'],5,30,4);if(!rare||!cv)return;
      const col=p.gold?'#C27A3A':p.size>=5?'#8A64A8':'#4F7FB0';
      return an(s,[{transform:'none'},{transform:'scaleY(.94) rotate(-2deg)'},{transform:'rotate(2deg)'},{transform:'rotate(-2deg)'},{transform:'none'}],{duration:180,iterations:p.size>=5||p.gold?2:1,easing:'linear',fill:'none'}).then(()=>{
        cv.style.filter='';an(cv,[{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:300,easing:'steps(6,end)',fill:'none'});burst(x,y,[col,'#efe6d8'],10,60);floatTxt(x,y-44,p.gold?'황금!':p.size>=5?'희귀 5칸!':'4칸!',col);});});}}
async function craft(){const g=geo(),pv=$('kPv'),d=$('kDone');if(!g||!pv||!d)return;const [px,py]=ctr(pv),cells=Object.entries(g.S.cells).filter(([,v])=>v.mat),st=Math.min(28,700/Math.max(1,cells.length));
  d.style.visibility='hidden';const mu=$('kMu');
  cells.forEach(([k,v],i)=>{const [r,c]=k.split(',').map(Number),p=MC(v.mat),o=cellBox(g,r,c,p[1],p[0]),[x0,y0]=g.at(r+.5,c+.5),dx=px-x0,dy=py-y0;
    an(o,[{transform:'none'},{transform:`translate(${dx*.45}px,${dy*.45-90}px) scale(.6) rotate(90deg)`,offset:.5},{transform:`translate(${dx}px,${dy}px) scale(.12) rotate(200deg)`,opacity:.6}],{duration:500,delay:i*st,easing:EACC})
     .then(()=>{o.remove();an(pv,[{transform:'scale(1.04)'},{transform:'none'}],{duration:90,fill:'none'});});});
  await wait(500+cells.length*st);shake(pv,4,160);burst(px,py+20,['#5c636c','#7e8c9a','#2a1e32'],14,90);
  const target=mu?parseFloat(mu.textContent)||1:1;d.style.visibility='';const wr=$('kBoardWrap').getBoundingClientRect();stamp(wr.right-Math.min(110,wr.width*.2),wr.top+Math.min(70,wr.height*.14),'승인',10);shake(d,6,220);
  const stars=[...d.querySelectorAll('.st i.on')];stars.forEach(s=>{s.style.animation='none';s.style.opacity=0;});
  if(mu){mu.textContent='1.00';roll(mu,target,700,2);}
  for(const s of stars){await wait(90);s.style.opacity='';an(s,[{transform:'translateY(-40px) scale(3) rotate(-90deg)',opacity:0},{transform:'scale(.85)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:280,easing:EDEC});await wait(150);shake(d,3,120);}}

/* ---------- 14 · 15 상자: 카드 강화 별 · 등급 도면 ---------- */
function chest(got,rollEl,n){if(rollEl)an(rollEl,[{transform:'scale(1.5)'},{transform:'none'}],{duration:200,easing:EDEC,fill:'none'});if(!got)return;
  const parts=got.innerHTML.split('<br>'),names=parts[0]?parts[0].split(' · '):[];got.innerHTML='';
  const ch=document.createElement('div');ch.className='fxchips';names.forEach(t=>{const s=document.createElement('span');s.innerHTML='<b>★</b>';s.appendChild(document.createTextNode(t));ch.appendChild(s);});got.appendChild(ch);
  [...ch.children].forEach((s,i)=>{an(s,[{transform:'translateY(-30px)',opacity:0},{transform:'translateY(3px)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:300,delay:i*90,easing:EDEC});
    an(s.querySelector('b'),[{transform:'translateY(-40px) rotate(-200deg) scale(2.4)',opacity:0},{transform:'scale(.85)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:300,delay:i*90+120,easing:EDEC});});
  parts.slice(1).forEach((h,j)=>{const ln=document.createElement('span');ln.className='fxline';const tmp=document.createElement('span');tmp.innerHTML=h;ln.appendChild(tmp);got.appendChild(ln);
    const gname=Object.keys(GRC).find(k=>h.includes(k)),col=gname?GRC[gname]:'#efe6d8',strip=document.createElement('i');strip.style.background=col;ln.appendChild(strip);const dl=names.length*90+200+j*200;
    an(ln,[{opacity:0},{opacity:1}],{duration:120,delay:dl});
    an(strip,[{transform:'scaleX(0)',opacity:.85},{transform:'scaleX(1)',opacity:.85,offset:.5},{transform:'scaleX(1)',opacity:0}],{duration:300,delay:dl,easing:ESTD}).then(()=>{strip.remove();tmp.style.color=col;const [x,y]=ctr(ln);if(gname&&gname!=='일반')burst(x,y,[col,'#efe6d8','#2a1e32'],12,80);});});}

/* ---------- 재료 얻기 (D5: 마인크래프트 경험치 구슬 = 가까울수록 빨라짐, 초당 10개 · 퀘이크3 ITEM_BLOB 200ms) ----------
   아이콘 수 min(8, ceil(log2(n+1)·2)), 2차 베지어로 450~650ms 강조 가속, 35ms 차례. 도착마다 칸 1.15→1 120ms. 초당 10개 넘으면 남는 건 마지막 아이콘에 합침 */
let arrT=0,pend=0;const BZ=8;
function gain(at,mat,n){if(!mat||!(n>0))return;const inv=$('inv');if(!inv||inv.offsetParent===null)return;let x0,y0;
  if(at&&at.isVector3){if(!window.W||!W.cam)return;const v=at.clone().project(W.cam);if(v.z>1)return;x0=(v.x+1)/2*innerWidth;y0=(1-v.y)/2*innerHeight;}else if(at){x0=at[0];y0=at[1];}else return;
  const cnt=Math.min(8,Math.ceil(Math.log2(n+1)*2),Math.max(1,12-pend)),now=performance.now(),p=MC(mat);
  for(let i=0;i<cnt;i++){const tg=inv.querySelector(`[data-m="${mat}"]`)||inv,[x1,y1]=ctr(tg),dur=450+R()*200,arr=Math.max(now+i*35+dur,arrT+100);arrT=arr;const dl=arr-now-dur;
    const cx=(x0+x1)/2+(R()-.5)*160,cy=Math.min(y0,y1)-60-R()*80,e=document.createElement('div');e.className='fxgi';e.style.background=p[2];L.appendChild(e);pend++;
    const k=[];for(let j=0;j<=BZ;j++){const u=j/BZ,t=u*u*u,a=(1-t)*(1-t),b=2*(1-t)*t,c=t*t;k.push({transform:`translate(${Math.round(a*x0+b*cx+c*x1-5)}px,${Math.round(a*y0+b*cy+c*y1-5)}px) scale(${1-.4*t})`,offset:u});}
    an(e,k,{duration:dur,delay:dl/SPD,easing:'linear',fill:'both'}).then(()=>{e.remove();pend--;const t2=inv.querySelector(`[data-m="${mat}"]`)||inv;an(t2,[{transform:'scale(1.15)'},{transform:'none'}],{duration:120,easing:EDEC,fill:'none'});});}}
return {cards,pick:pickCard,rerollOut,busy:()=>busy,levelUp,grab,release,deny,drop,full,tok,hazard,pull,craft,chest,gain,slam:(t,c)=>slam(t,c,.3),_burst:burst};})();
