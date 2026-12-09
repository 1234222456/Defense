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
.fxhz{position:absolute;z-index:-1;pointer-events:none;background:repeating-linear-gradient(45deg,#d8a84a 0 8px,#140e18 8px 16px);animation:fxhz .5s linear infinite}
@keyframes fxhz{to{background-position:22.6px 0}}
#kMeter .cb{display:inline-block}#kMeter .bar i{transition:width .3s steps(4,end)}
.fxchips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.fxchips span{display:inline-block;background:#2c2420;border:2px solid #4a3e34;padding:2px 8px}
.fxchips b{display:inline-block;color:#ffd23a;font-weight:400;margin-right:4px}
.fxline{position:relative;display:block;margin-top:6px;padding:2px 8px;overflow:hidden}.fxline i{position:absolute;inset:0;transform-origin:left center;pointer-events:none}
@media(prefers-reduced-motion:reduce){.fxhz{animation:none}.card{transition:none}}`;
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
  [...t].forEach((ch,i)=>{const s=document.createElement('span');s.textContent=ch===' '?' ':ch;d.appendChild(s);an(s,[{transform:'translateY(-60px) scale(1.4)',opacity:0},{transform:'translateY(6px) scaleY(.8)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:300,delay:i*55,easing:'cubic-bezier(.4,0,.7,1)'});});
  setTimeout(()=>an(d,[{opacity:1},{opacity:0,transform:'translateY(-10px)'}],{duration:260}).then(()=>d.remove()),(t.length*55+1000)*SPD);}
function roll(el,to,ms,dec,pre){if(!el)return;const t0=performance.now(),from=1;let done=false;const f=k=>(pre||'')+(from+(to-from)*(1-Math.pow(1-k,3))).toFixed(dec);
  const tick=()=>{if(done)return;const k=Math.min(1,(performance.now()-t0)/(ms*SPD));el.textContent=f(k);if(k<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);setTimeout(()=>{done=true;el.textContent=f(1);},ms*SPD+20);}
const GRC={일반:'#c8c8c8',희귀:'#4aa3ff',영웅:'#b77cff',전설:'#ffb020',신화:'#ff5470'};

/* ---------- 1~5 카드 ---------- */
let busy=false;
function tilt(el){el.onpointermove=e=>{if(busy||e.pointerType==='touch')return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform=`translateY(-10px) rotateY(${x*18}deg) rotateX(${-y*14}deg)`;};
  el.onpointerleave=()=>{el.style.transform='';};}
function cards(box,rs){const els=[...box.children].filter(e=>e.classList.contains('card'));if(!els.length)return;busy=true;const [bx]=ctr(box);
  const jobs=els.map((el,i)=>{const [x]=ctr(el),r=rs[i]|0,n=els.length;const p=an(el,[{transform:`translate(${bx-x}px,${innerHeight*.6}px) rotate(${(i-(n-1)/2)*24}deg) scale(.55)`,opacity:0},{transform:`translateY(-14px) rotate(${(i-(n-1)/2)*-3}deg)`,opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:520,delay:i*110,easing:'cubic-bezier(.2,.8,.3,1)'});
    if(r<3)return p;const b=document.createElement('div');b.className='fxback';b.innerHTML='<i></i>';el.appendChild(b);
    return p.then(()=>wait(120+i*60)).then(()=>an(el,[{transform:'none'},{transform:'rotate(-3deg)'},{transform:'rotate(3deg)'},{transform:'rotate(-2deg)'},{transform:'none'}],{duration:340,easing:'linear'}))
     .then(()=>an(el,[{transform:'rotateY(0)'},{transform:'rotateY(90deg) scale(1.1)'}],{duration:180,easing:'ease-in'})).then(()=>{b.remove();return an(el,[{transform:'rotateY(-90deg) scale(1.1)'},{transform:'none'}],{duration:200});})
     .then(()=>{const [cx,cy]=ctr(el),c=getComputedStyle(el).getPropertyValue('--c')||'#ffb020';burst(cx,cy,[c,'#efe6d8','#2a1e32'],14,90);});});
  Promise.all(jobs).then(()=>{els.forEach(el=>{el.getAnimations().forEach(a=>a.cancel());tilt(el);});busy=false;});}
async function pickCard(el,box){busy=true;el.style.transform='';const els=[...box.children].filter(e=>e.classList.contains('card')),i=els.indexOf(el),[bx]=ctr(box),[x,y]=ctr(el),dx=bx-x;
  els.forEach((o,j)=>{if(o!==el)an(o,[{transform:'none',opacity:1},{transform:`translate(${(j-i)*30}px,${innerHeight*.6}px) rotate(${(j-i)*22}deg)`,opacity:0}],{duration:480,delay:Math.abs(j-i)*60,easing:'cubic-bezier(.5,0,.9,.5)'});});
  await an(el,[{transform:'none'},{transform:`translate(${dx}px,-26px) scale(1.18)`,offset:.7},{transform:`translate(${dx}px,-14px) scale(1.12)`}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)'});
  stamp(bx,y-20,'채택');shake(box,5,200);burst(bx,y+40,['#efe6d8','#c8413a','#3a2a44'],10,80);await wait(560);
  await an(el,[{transform:`translate(${dx}px,-14px) scale(1.12)`,opacity:1},{transform:`translate(${20-x}px,${20-y}px) scale(.18)`,opacity:.15}],{duration:380,easing:'cubic-bezier(.6,0,.8,.6)'});
  busy=false;}
async function rerollOut(box){busy=true;const els=[...box.children].filter(e=>e.classList.contains('card'));els.forEach(e=>e.style.transform='');
  await Promise.all(els.map((el,i)=>an(el,[{transform:'none',opacity:1},{transform:'rotateY(90deg)',opacity:1,offset:.45},{transform:`translateX(${innerWidth*.5}px) rotate(${14+i*4}deg)`,opacity:0}],{duration:520,delay:i*60,easing:'cubic-bezier(.5,0,.9,.5)'})));busy=false;}

/* ---------- 17 레벨 업 ---------- */
function levelUp(){const f=$('xpF'),t=$('lvT');if(f&&f.parentNode)an(f.parentNode,[{transform:'scaleY(1.8)'},{transform:'none'}],{duration:240,fill:'none'});
  if(t){an(t,[{transform:'rotateX(90deg) scale(1.6)'},{transform:'none'}],{duration:260,fill:'none'});const [x,y]=ctr(t);burst(x,y,['#fff0a0','#e0b030','#2a1e32'],10,50);}
  slam('레벨 업!','#ffd890',.16);}

/* ---------- 6~13 · 16 도면 작업대 ---------- */
const MC=m=>(window.D&&D.MAT[m]&&D.MAT[m].p)||['#555','#888','#aaa','#ddd'];
function geo(){const bc=$('kBoard'),S=window.Bench&&Bench.S;if(!bc||!S||!S.bp)return null;const r=bc.getBoundingClientRect(),cs=r.width/S.bp.Wd;return {bc,S,r,cs,at:(rr,cc)=>[r.left+cc*cs,r.top+rr*cs]};}
function cellBox(g,rr,cc,bg,bd){const [x,y]=g.at(rr,cc),o=mk('');o.style.cssText=`left:${x}px;top:${y}px;width:${g.cs}px;height:${g.cs}px;background:${bg};border:2px solid ${bd||'rgba(0,0,0,.45)'};box-shadow:inset 2px 2px 0 rgba(255,255,255,.15)`;return o;}
function grab(d){an(d,[{transform:'none'},{transform:'translateY(-8px) rotate(-4deg) scale(1.08)',offset:.6},{transform:'translateY(-4px) rotate(-2deg) scale(1.04)'}],{duration:180,easing:'cubic-bezier(.3,1.6,.6,1)'});}
function drop(abs,mat,lines,combo,mine){const g=geo();if(!g)return;const p=MC(mat);
  abs.forEach(([rr,cc],i)=>{const o=cellBox(g,rr,cc,p[1],p[0]);an(o,[{transform:'scale(1.32) translateY(-6px)'},{transform:'scale(.9)',offset:.6},{transform:'none'}],{duration:240,delay:i*45,easing:'cubic-bezier(.4,0,.6,1)'}).then(()=>an(o,[{opacity:1},{opacity:0}],{duration:120})).then(()=>o.remove());});
  setTimeout(()=>{const xs=abs.map(q=>q[1]),ys=abs.map(q=>q[0]);const [x,y]=g.at((Math.min(...ys)+Math.max(...ys))/2+.5,(Math.min(...xs)+Math.max(...xs))/2+.5);
    burst(x,y+g.cs*.4,[p[0],p[1],'#2a1e32'],8,g.cs*.9,Math.max(4,g.cs*.12));an(g.bc,[{transform:'none'},{transform:'translateY(3px)'},{transform:'none'}],{duration:140,fill:'none'});},(abs.length*45+120)*SPD);
  (lines||[]).forEach(([ax,i],j)=>setTimeout(()=>lineFx(ax,i),(abs.length*45+160+j*260)*SPD));
  if(combo){const cb=document.querySelector('#kMeter .cb');if(cb)an(cb,[{transform:`scale(${Math.min(2.4,1.4+combo*.12)}) rotate(${(R()-.5)*16}deg)`},{transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)',fill:'none'});}
  if(mine)setTimeout(()=>mergeFx(mine),(abs.length*45+80)*SPD);}
function lineFx(ax,i){const g=geo();if(!g)return;const ks=Object.keys(g.S.cells).map(k=>k.split(',').map(Number)).filter(([r,c])=>(ax==='r'?r:c)===i).sort((a,b)=>ax==='r'?a[1]-b[1]:a[0]-b[0]);if(!ks.length)return;
  const a=ks[0],b=ks[ks.length-1],[x0,y0]=g.at(a[0],a[1]),ru=mk('');
  ru.style.cssText=ax==='r'?`left:${x0}px;top:${y0+g.cs/2-2}px;height:4px;width:${(b[1]-a[1]+1)*g.cs}px;background:#efe6d8;transform-origin:left center`:`left:${x0+g.cs/2-2}px;top:${y0}px;width:4px;height:${(b[0]-a[0]+1)*g.cs}px;background:#efe6d8;transform-origin:center top`;
  an(ru,[{transform:ax==='r'?'scaleX(0)':'scaleY(0)'},{transform:'none'}],{duration:200,easing:'cubic-bezier(.3,0,.2,1)'}).then(()=>{an(ru,[{opacity:1},{opacity:0}],{duration:300,delay:120}).then(()=>ru.remove());
    ks.forEach(([r,c],j)=>{const cl=g.S.cells[r+','+c];if(!cl||!cl.mat)return;const p=MC(cl.mat),o=cellBox(g,r,c,p[1],p[0]);
      an(o,[{transform:'none',filter:'brightness(1)'},{transform:`translateY(${-g.cs*.22}px) scale(1.08)`,filter:'brightness(1.6)',offset:.4},{transform:'none',filter:'brightness(1)'}],{duration:320,delay:j*40,easing:'cubic-bezier(.3,0,.5,1)'}).then(()=>o.remove());});});}
function mergeFx(mine){const g=geo();if(!g||!mine||!mine.ps)return;const ks=mine.ps.flatMap(p=>p.keys).map(k=>k.split(',').map(Number));if(ks.length<2)return;
  const cy=ks.reduce((s,q)=>s+q[0],0)/ks.length,cx=ks.reduce((s,q)=>s+q[1],0)/ks.length,mat=(g.S.cells[ks[0].join(',')]||{}).mat,p=MC(mat);
  ks.forEach(([r,c],j)=>{const o=cellBox(g,r,c,p[1],p[0]),dx=(cx-c)*g.cs*.3,dy=(cy-r)*g.cs*.3;
    an(o,[{transform:'none'},{transform:`translate(${dx}px,${dy}px) scale(.82)`,offset:.45},{transform:'scale(1.12)',offset:.75},{transform:'none'}],{duration:380,delay:j*12,easing:'cubic-bezier(.6,0,.4,1)'}).then(()=>an(o,[{opacity:1},{opacity:0}],{duration:120})).then(()=>o.remove());});
  setTimeout(()=>{const [x,y]=g.at(cy+.5,cx+.5);burst(x,y,[p[0],p[1],p[2],'#2a1e32'],16,g.cs*1.6,Math.max(5,g.cs*.14));},170*SPD);}
function hazard(on){const w=$('kBoardWrap'),bc=$('kBoard');if(!w||!bc)return;let hz=w.querySelector('.fxhz');if(!on){if(hz)hz.remove();return;}
  if(!hz){hz=document.createElement('div');hz.className='fxhz';w.prepend(hz);}const rb=bc.getBoundingClientRect(),rw=w.getBoundingClientRect();
  Object.assign(hz.style,{left:(rb.left-rw.left-9)+'px',top:(rb.top-rw.top-9)+'px',width:(rb.width+18)+'px',height:(rb.height+18)+'px'});}
function pull(res,tray){const tr=$('kTray');if(!tr||!res)return;let k=0;
  for(const p of res){const i=tray.indexOf(p);if(i<0)continue;const s=tr.children[i];if(!s)continue;const cv=s.querySelector('canvas'),rare=p.gold||p.size>=4,dl=k++*110;
    if(rare&&cv)cv.style.filter='brightness(0)';
    an(s,[{transform:'translateY(-160px) rotate(-10deg)',opacity:0},{transform:'translateY(6px) scaleY(.82)',opacity:1,offset:.72},{transform:'none',opacity:1}],{duration:420,delay:dl,easing:'cubic-bezier(.5,0,.8,1)'}).then(()=>{
      s.getAnimations().forEach(a=>a.cancel());const [x,y,r]=ctr(s);burst(x,r.bottom,['#4e3a5a','#2a1e32'],5,30,4);if(!rare||!cv)return;
      const col=p.gold?'#ffd23a':p.size>=5?'#b77cff':'#4aa3ff';
      return an(s,[{transform:'none'},{transform:'rotate(-6deg)'},{transform:'rotate(6deg)'},{transform:'rotate(-4deg)'},{transform:'none'}],{duration:280,iterations:p.size>=5||p.gold?2:1,easing:'linear',fill:'none'}).then(()=>{
        cv.style.filter='';an(cv,[{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:300,easing:'steps(6,end)',fill:'none'});burst(x,y,[col,'#efe6d8'],10,60);floatTxt(x,y-44,p.gold?'황금!':p.size>=5?'희귀 5칸!':'4칸!',col);});});}}
async function craft(){const g=geo(),pv=$('kPv'),d=$('kDone');if(!g||!pv||!d)return;const [px,py]=ctr(pv),cells=Object.entries(g.S.cells).filter(([,v])=>v.mat),st=Math.min(28,700/Math.max(1,cells.length));
  d.style.visibility='hidden';const mu=$('kMu');
  cells.forEach(([k,v],i)=>{const [r,c]=k.split(',').map(Number),p=MC(v.mat),o=cellBox(g,r,c,p[1],p[0]),[x0,y0]=g.at(r+.5,c+.5),dx=px-x0,dy=py-y0;
    an(o,[{transform:'none'},{transform:`translate(${dx*.45}px,${dy*.45-90}px) scale(.6) rotate(90deg)`,offset:.5},{transform:`translate(${dx}px,${dy}px) scale(.12) rotate(200deg)`,opacity:.6}],{duration:520,delay:i*st,easing:'cubic-bezier(.4,0,.7,1)'})
     .then(()=>{o.remove();an(pv,[{transform:'scale(1.04)'},{transform:'none'}],{duration:90,fill:'none'});});});
  await wait(520+cells.length*st);shake(pv,4,160);burst(px,py+20,['#5c636c','#7e8c9a','#2a1e32'],14,90);
  const target=mu?parseFloat(mu.textContent)||1:1;d.style.visibility='';const wr=$('kBoardWrap').getBoundingClientRect();stamp(wr.right-Math.min(110,wr.width*.2),wr.top+Math.min(70,wr.height*.14),'승인',10);shake(d,6,220);
  const stars=[...d.querySelectorAll('.st i.on')];stars.forEach(s=>{s.style.animation='none';s.style.opacity=0;});
  if(mu){mu.textContent='1.00';roll(mu,target,700,2);}
  for(const s of stars){await wait(170);s.style.opacity='';an(s,[{transform:'translateY(-40px) scale(3) rotate(-90deg)',opacity:0},{transform:'scale(.85)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:280,easing:'cubic-bezier(.5,0,.8,1)'});await wait(240);shake(d,3,120);}}

/* ---------- 14 · 15 상자: 카드 강화 별 · 등급 도면 ---------- */
function chest(got,rollEl,n){if(rollEl)an(rollEl,[{transform:'scale(1.8)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.8,.3,1)',fill:'none'});if(!got)return;
  const parts=got.innerHTML.split('<br>'),names=parts[0]?parts[0].split(' · '):[];got.innerHTML='';
  const ch=document.createElement('div');ch.className='fxchips';names.forEach(t=>{const s=document.createElement('span');s.innerHTML='<b>★</b>';s.appendChild(document.createTextNode(t));ch.appendChild(s);});got.appendChild(ch);
  [...ch.children].forEach((s,i)=>{an(s,[{transform:'translateY(-30px)',opacity:0},{transform:'translateY(3px)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:300,delay:i*120});
    an(s.querySelector('b'),[{transform:'translateY(-40px) rotate(-200deg) scale(2.4)',opacity:0},{transform:'scale(.85)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:360,delay:i*120+160,easing:'cubic-bezier(.5,0,.8,1)'});});
  parts.slice(1).forEach((h,j)=>{const ln=document.createElement('span');ln.className='fxline';const tmp=document.createElement('span');tmp.innerHTML=h;ln.appendChild(tmp);got.appendChild(ln);
    const gname=Object.keys(GRC).find(k=>h.includes(k)),col=gname?GRC[gname]:'#efe6d8',strip=document.createElement('i');strip.style.background=col;ln.appendChild(strip);const dl=names.length*120+300+j*260;
    an(ln,[{opacity:0},{opacity:1}],{duration:120,delay:dl});
    an(strip,[{transform:'scaleX(0)',opacity:.85},{transform:'scaleX(1)',opacity:.85,offset:.5},{transform:'scaleX(1)',opacity:0}],{duration:520,delay:dl,easing:'steps(6,end)'}).then(()=>{strip.remove();tmp.style.color=col;const [x,y]=ctr(ln);if(gname&&gname!=='일반')burst(x,y,[col,'#efe6d8','#2a1e32'],12,80);});});}

return {cards,pick:pickCard,rerollOut,busy:()=>busy,levelUp,grab,drop,hazard,pull,craft,chest,slam:(t,c)=>slam(t,c,.3),_burst:burst};})();
